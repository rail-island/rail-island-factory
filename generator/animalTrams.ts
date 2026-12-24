// The animal-drawn trams (docs/models/animal-drawn-vehicles.md): the cars drawn here,
// the team ahead of them the kit's (animalVehicleKit.ts, draftAnimals.ts).
//
//   veh-animal-tram-double-deck  a double-deck car after the Victor Harbor cars
//                                (assets/animal-tram-double-deck): the saloon with its
//                                panelled sides, curtained windows and end bulkheads,
//                                an open platform at each end under the top deck (bowed
//                                dash, emblem, lamp, brake staff, gate, step and a steep
//                                stair), the open top deck with its railings, decency
//                                boards, knifeboard and end benches, the single truck on
//                                spoked wheelsets that roll.
//   veh-animal-tram-closed       a closed European car of the 1870s-1890s (Prague 1875,
//                                the Doebeln car; assets/animal-tram-closed): a saloon of
//                                five windows a side with longitudinal benches, an arched
//                                roof over both open platforms, a lantern clerestory,
//                                chamfered dashes, side steps.
//   veh-animal-tram-toastrack    the Douglas Bay open summer car (assets/animal-tram-
//                                toastrack): eight reversible cross benches between posts,
//                                a canopy with a clerestory and scalloped valance, running
//                                boards, a solid red dash at each end.
//   veh-animal-tram-bobtail      the American one-man bobtail (assets/animal-tram-bobtail):
//                                a short clerestoried body closed at the front with the
//                                fare box inside, the driver's dash platform, a rear door,
//                                platform and step; not the same at both ends.
//
// Axes as every rail vehicle's: metres, +X forward (the team's end), +Y up, +Z to
// the right, the car centred on x 0, the treads on y 0. The car is the same at both
// ends turned about the vertical axis (`turned`).

import { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Ring, type Vec3 } from "./meshCore.ts";
import { TRAM_PALETTE } from "./tramKit.ts";
import { TRAM_CATALOG } from "./trams.ts";
import { block, side } from "./vehicleParts.ts";
import { TAU } from "./characterKit.ts";
import { LOD_GLASS, lodBlock, lodPolygon, lodRoofBox, lodSideBox } from "./lodKit.ts";
import { arcWord, curvedPanel, dashPlan, discTris, hood, liningOn, offsetPlan, onPlan, onSide, rectTris, roofShell, roundRect, strip, wall, word, type RoofStation } from "./horsecarParts.ts";
import type { CatalogFields, ParamValues, ProceduralDesign } from "./design.ts";
import { animalVehicleDesign, buildAnimalVehicle, buildAnimalVehicleLod, type AnimalVehicleSpec } from "./animalVehicleKit.ts";

/** The horsecars: trams drawn by their team (the Animal chip and pill). */
const HORSECAR_CATALOG: CatalogFields = { ...TRAM_CATALOG, traction: "animal" };

// ---------------------------------------------------------------------------
// the palette

const PALETTE = {
  ...TRAM_PALETTE,
  green: { color: "#1f4a33", roughness: 0.45 },
  cream: { color: "#ebdfbd", roughness: 0.5 },
  varnish: { color: "#8f5a2c", roughness: 0.4 },
  timber: { color: "#7b5434", roughness: 0.8 },
  seatWood: { color: "#a8763f", roughness: 0.6 },
  brass: { color: "#e2bd2c", metallic: 0.4, roughness: 0.35 },
  lining: { color: "#c9a23c", metallic: 0.3, roughness: 0.4 },
  curtain: { color: "#c86f24", roughness: 0.85 },
  iron: { color: "#2a2b2d", roughness: 0.7 },
};

/** The double-deck car: Victor Harbor's green with yellow tubes, bands and rocker panels. */
const PALETTE_DOUBLE = {
  ...PALETTE,
  green: { color: "#164232", roughness: 0.4 },
  varnish: { color: "#9a5526", roughness: 0.4 },
  tube: { color: "#e9bf1f", roughness: 0.45 },
  ribbon: { color: "#3f7fb5", roughness: 0.5 },
  tread: { color: "#d9d2ba", roughness: 0.7 },
};

// ---------------------------------------------------------------------------
// shared drawing helpers


/** A round rod along a polyline, a joint ring at each bend. */
function rods(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6, ends = true): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n, ends);
}

/** The ring (x, z) wound as `ngon` winds it, the way `prism` and `cap` take it (counter-clockwise seen from above, +Y up and +Z toward the viewer's bottom). */
function ccw(r: Ring): Ring {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const [x0, z0] = r[i]!;
    const [x1, z1] = r[(i + 1) % r.length]!;
    a += x0 * z1 - x1 * z0;
  }
  return a < 0 ? r : [...r].reverse();
}

/** A flat plate in the y-z plane (facing +x) at x, from a (z, y) outline, `t` thick behind it. */
function plateX(m: MeshBuilder, mat: string, x: number, outline: ReadonlyArray<readonly [number, number]>, t: number): void {
  m.slab(mat, outline.map(([z, y]) => [x, y, z] as Vec3), [-t, 0, 0]);
}

// ---------------------------------------------------------------------------
// the car's dimensions

const HALF = 3.2; // half the car's length over the dashes
const SAL = 2.2; // the saloon's half length
const HW = 1.0; // half width over the panels
const WHEEL_R = 0.38;
const TYRE_SIDES = 20;
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / TYRE_SIDES);
const AXLE_X = 0.8;
const PLAT = 0.93; // the platforms' floor
const WAIST = 1.47; // the window sill
const LETTER = 2.06; // the window head
const DECK0 = 2.52; // the top deck's underside
const DECK = 2.6; // the top deck's floor
const RAIL_MID = 3.07;
const RAIL_TOP = 3.48;

/** The dash: bowed, with round corners turned back along the platform; the deck over it follows its bow. */
const DD_DASH = dashPlan({ x: 3.16, hw: 0.98, bow: 0.12, r: 0.2, back: 2.86 });
const dashX = (z: number): number => 3.0 + 0.16 * (1 - (z / HW) ** 2);
/** The deck's front edge from z0 to z1, n segments, `inset` behind the bow. */
const dashPts = (n: number, inset = 0, z0 = -HW, z1 = HW): Array<[number, number]> =>
  Array.from({ length: n + 1 }, (_, i) => {
    const z = z0 + ((z1 - z0) * i) / n;
    return [dashX(z) - inset, z];
  });

// ---------------------------------------------------------------------------
// the running gear

/** A spoked wheelset (a rolling part) at x: axle, two tyres, hubs and eight spokes each. */
function wheelset(m: MeshBuilder, name: string, x: number): void {
  m.spin(name, [x, AXLE_Y, 0], () => m.scope("wheelset", () => {
    const axle = ngon(10, 0.065, 0, x, AXLE_Y);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      const [t0, t1] = side(s, 0.665, 0.8); // the standard tread: both rail heads under it
      m.tube("steel", "z", x, AXLE_Y, WHEEL_R, 0.31, t0, t1, TYRE_SIDES, Math.PI / TYRE_SIDES);
      const hub = ngon(10, 0.1, 0, x, AXLE_Y);
      const [h0, h1] = side(s, 0.67, 0.8);
      m.sweep("wheel", "z", hub, h0, hub, h1);
      const zc = s * 0.725;
      for (let k = 0; k < 8; k++) {
        const a = (TAU * (k + 0.5)) / 8;
        const [c, sn] = [Math.cos(a), Math.sin(a)];
        m.rod("wheel", [x + 0.09 * c, AXLE_Y + 0.09 * sn, zc], [x + 0.315 * c, AXLE_Y + 0.315 * sn, zc], 0.022, 4, false);
      }
    }
  }));
}

/** The truck: two rolling wheelsets in an outside frame, axle boxes, leaf springs, brakes. */
function runningGear(m: MeshBuilder): void {
  m.scope("truck", () => {
    wheelset(m, "wheelset-1", AXLE_X);
    wheelset(m, "wheelset-2", -AXLE_X);
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        block(m, "bogie", -1.25, 1.25, AXLE_Y + 0.08, AXLE_Y + 0.2, ...side(s, 0.86, 0.93));
        for (const x of [-AXLE_X, AXLE_X]) {
          // the axle box in its guards, the keep under it
          block(m, "iron", x - 0.15, x + 0.15, AXLE_Y - 0.13, AXLE_Y + 0.1, ...side(s, 0.84, 0.97));
          block(m, "bogie", x - 0.16, x + 0.16, AXLE_Y - 0.19, AXLE_Y - 0.15, ...side(s, 0.86, 0.93));
          // the leaf spring over the box and its hangers to the sole bar
          for (let k = 0; k < 3; k++) {
            const half = 0.34 - k * 0.085;
            block(m, "spring", x - half, x + half, AXLE_Y + 0.29 - k * 0.022, AXLE_Y + 0.31 - k * 0.022, ...side(s, 0.865, 0.925));
          }
          for (const d of [-0.33, 0.33]) m.rod("iron", [x + d, AXLE_Y + 0.3, s * 0.895], [x + d, 0.79, s * 0.895], 0.016, 4);
        }
      }
      // the transoms between the side frames
      for (const x of [-1.22, 0, 1.22]) block(m, "bogie", x - 0.03, x + 0.03, AXLE_Y + 0.1, AXLE_Y + 0.18, -0.86, 0.86);
    });
    m.scope("brakes", () => {
      for (const x of [-AXLE_X, AXLE_X]) {
        const e = Math.sign(x);
        // the wooden blocks inside the wheels, on a beam across
        const xb = x - e * (WHEEL_R + 0.045);
        for (const s of [-1, 1]) block(m, "timber", xb - 0.035, xb + 0.035, AXLE_Y - 0.13, AXLE_Y + 0.13, ...side(s, 0.67, 0.78));
        m.rod("iron", [xb, AXLE_Y, -0.82], [xb, AXLE_Y, 0.82], 0.025, 6);
      }
      m.rod("iron", [-AXLE_X + WHEEL_R + 0.045, AXLE_Y, 0.2], [AXLE_X - WHEEL_R - 0.045, AXLE_Y, 0.2], 0.018, 5);
    });
  });
}

// ---------------------------------------------------------------------------
// the saloon

const WINDOWS = 8;
/** The rocker panel under the green side, [y, z]. */
const DD_ROCKER = [[0.74, 0.95], [0.86, 0.985], [1.0, HW]] as const;

/** The scrolled wedge at a panel's end: a cream triangle pointing to the panel's middle, its heart cut out. */
function scrollWedge(m: MeshBuilder, s: number, e: number, u: number, y: number, h: number, z: number): void {
  const w = h * 0.95;
  onSide(m, "cream", s, 0, z, [[e * u, y - h / 2], [e * u, y + h / 2], [e * (u - w), y]]);
  onSide(m, "green", s, 0, z, discTris(e * (u - w * 0.3), y, h * 0.15, 8), 0.008);
}

function saloon(m: MeshBuilder): void {
  m.scope("saloon", () => {
    m.scope("underframe", () => {
      for (const s of [-1, 1]) block(m, "underframe", -2.98, 2.98, 0.78, 0.885, ...side(s, 0.62, 0.74));
      block(m, "underframe", -SAL + 0.05, SAL - 0.05, 0.775, 0.81, -0.92, 0.92);
    });
    m.scope("lower panels", () => {
      block(m, "green", -SAL, SAL, 1.0, WAIST, -HW, HW);
      block(m, "green", -SAL + 0.02, SAL - 0.02, 0.81, 1.0, -0.94, 0.94);
      for (const s of [-1, 1]) {
        // the yellow rocker panel with the line's name
        curvedPanel(m, "tube", s, -SAL, SAL, DD_ROCKER);
        onSide(m, "green", s, 0, DD_ROCKER, word("VICTOR HARBOR TRAMWAY", 0, 0.81, 0.13, { width: 0.88, weight: 0.2, gap: 0.24 }), 0.01);
        // four lined panels, a scrolled wedge at the outer ends
        for (const v of [-1.5, -0.5, 0.5, 1.5]) onSide(m, "cream", s, 0, HW, rectTris(v * 1.08 - 0.5, v * 1.08 + 0.5, 1.06, 1.4, 0.008));
        for (const v of [-0.5, 0.5]) onSide(m, "cream", s, 0, HW, rectTris(v * 1.08 - 0.4, v * 1.08 + 0.4, 1.226, 1.236));
        for (const e of [-1, 1]) {
          onSide(m, "cream", s, 0, HW, e > 0 ? rectTris(1.22, 1.84, 1.226, 1.236) : rectTris(-1.84, -1.22, 1.226, 1.236));
          scrollWedge(m, s, e, 2.08, 1.231, 0.22, HW);
        }
      }
    });
    m.scope("windows", () => {
      const pitch = (2 * SAL) / WINDOWS;
      for (const s of [-1, 1]) {
        m.scope(s > 0 ? "right" : "left", () => {
          // varnished frames: a post each side of every window, a rail over and under
          block(m, "glass", -SAL + 0.05, SAL - 0.05, WAIST + 0.01, LETTER - 0.01, ...side(s, 0.955, 0.961));
          for (let i = 0; i <= WINDOWS; i++) {
            const x = -SAL + i * pitch;
            const [a, b] = i === 0 ? [x, x + 0.1] : i === WINDOWS ? [x - 0.1, x] : [x - 0.075, x + 0.075];
            block(m, "varnish", a, b, WAIST, LETTER, ...side(s, 0.945, HW - 0.012));
            if (i && i < WINDOWS) block(m, "timber", x - 0.012, x + 0.012, WAIST, LETTER, ...side(s, 0.98, HW - 0.004));
          }
          block(m, "varnish", -SAL, SAL, WAIST, WAIST + 0.06, ...side(s, 0.94, HW + 0.006));
          block(m, "varnish", -SAL, SAL, LETTER - 0.05, LETTER, ...side(s, 0.94, HW - 0.002));
        });
      }
    });
    m.scope("letterboard", () => {
      block(m, "green", -SAL, SAL, LETTER, 2.4, -HW, HW);
      for (const s of [-1, 1]) for (const v of [-1.5, -0.5, 0.5, 1.5]) {
        onSide(m, "cream", s, 0, HW, rectTris(v * 1.08 - 0.49, v * 1.08 + 0.49, 2.1, 2.29, 0.007));
        onSide(m, "cream", s, 0, HW, [...rectTris(v * 1.08 - 0.4, v * 1.08 + 0.4, 2.191, 2.199), ...discTris(v * 1.08, 2.195, 0.028, 6)], 0.006);
      }
    });
    m.scope("cornice", () => {
      const r: Ring = [[-HW, 2.39], [HW, 2.39], [HW + 0.04, 2.43], [HW + 0.04, DECK0], [-HW - 0.04, DECK0], [-HW - 0.04, 2.43]];
      m.sweep("tube", "x", r, -SAL - 0.03, r, SAL + 0.03);
    });
  });
}

// ---------------------------------------------------------------------------
// one end: the bulkhead, the platform, the dash, the stair (drawn at +x; the
// other end is the same turned about the vertical axis)

/** The stair climbs across the platform behind the dash, from its middle up to the left corner (at the front end): its width along the car, its foot and head across it. */
const STAIR_X: readonly [number, number] = [2.42, 2.94];
const STAIR_FOOT = 0.14;
const STAIR_HEAD = -0.9;
/** The left edge of the deck over the platform: the stair's well beyond it. */
const WELL_Z = -0.5;
const STAIR_STEPS = 6;
const stairY = (k: number): number => PLAT + ((DECK - PLAT) * (k + 1)) / (STAIR_STEPS + 1);
const stairZ = (k: number): number => STAIR_FOOT - 0.09 + ((STAIR_HEAD - STAIR_FOOT) * k) / STAIR_STEPS;
/** The post at the stair's corner leans in as it rises, as the end rails do. */
const cornerX = (y: number): number => 2.99 - 0.2 * Math.max(0, (y - 2.0) / 1.5) ** 1.6;

function bulkhead(m: MeshBuilder): void {
  m.scope("bulkhead", () => {
    const x = SAL;
    block(m, "glass", x - 0.008, x - 0.002, WAIST, LETTER, -0.95, 0.95);
    for (const [a, b] of [[-HW, -0.92], [-0.42, -0.32], [0.32, 0.42], [0.92, HW]] as const) block(m, "varnish", x - 0.03, x + 0.012, WAIST, LETTER, a, b);
    for (const s of [-1, 1]) block(m, "varnish", x - 0.03, x + 0.025, WAIST - 0.06, WAIST + 0.008, ...side(s, 0.32, HW + 0.025));
    m.scope("door", () => {
      block(m, "varnish", x, x + 0.02, PLAT, LETTER, -0.32, 0.32);
      block(m, "glass", x + 0.02, x + 0.024, 1.4, 1.98, -0.24, 0.24);
      for (const y of [1.0, 1.2]) block(m, "lining", x + 0.02, x + 0.024, y, y + 0.012, -0.24, 0.24);
      block(m, "brass", x + 0.02, x + 0.06, 1.22, 1.26, 0.2, 0.26);
    });
    // the end's lower panels below the end windows, lined
    for (const s of [-1, 1]) block(m, "lining", x, x + 0.004, 1.0, 1.36, ...side(s, 0.5, 0.515));
  });
}

function platform(m: MeshBuilder): void {
  m.scope("platform", () => {
    // the floor, its front edge following the dash
    const ringXZ = ccw([[SAL - 0.02, -0.96], ...offsetPlan(DD_DASH, -0.02), [SAL - 0.02, 0.96]]);
    m.prism("timber", ringXZ, 0.88, PLAT);
    m.cap("timber", ringXZ, 0.88, false);
    block(m, "underframe", 2.94, 3.06, 0.7, 0.885, -0.75, 0.75);
    // the draw hook
    block(m, "iron", 3.06, 3.24, 0.76, 0.81, -0.035, 0.035);
    m.rod("iron", [3.24, 0.785, 0], [3.24, 0.72, 0], 0.025, 6);
    // the steel box step on the boarding side
    block(m, "steel", 2.28, 2.82, 0.56, 0.7, 0.8, 1.03);
    for (const x of [2.34, 2.76]) m.rod("iron", [x, 0.69, 0.9], [x, 0.88, 0.8], 0.018, 4);
  });
}

function dash(m: MeshBuilder): void {
  const [y0, y1] = [0.72, 1.52];
  m.scope("dash", () => {
    wall(m, "green", DD_DASH, y0, y1, 0.03);
    wall(m, "varnish", DD_DASH, y1, y1 + 0.02, 0.05, 0.008);
    liningOn(m, "cream", DD_DASH, -0.95, 0.95, y0 + 0.07, y1 - 0.05, 0.01, 0.03);
    // the emblem: the car's number in a horseshoe and a gold ring, the line's name round it, TRAMWAY on a blue ribbon
    m.scope("emblem", () => {
      const y = 1.15, st = { width: 0.72, weight: 0.17, gap: 0.2 };
      onPlan(m, "lining", DD_DASH, discTris(0, y, 0.205, 14, 0.165), 0.004);
      onPlan(m, "varnish", DD_DASH, discTris(0, y, 0.165, 14), 0.004);
      // the horseshoe, open at the top
      const shoe = Array.from({ length: 10 }, (_, i) => (0.13 + (0.74 * i) / 9) * TAU);
      const at = (a: number, r: number): [number, number] => [r * Math.sin(a), y + r * 1.08 * Math.cos(a)];
      onPlan(m, "cream", DD_DASH, shoe.slice(1).flatMap((b, i) => { const a = shoe[i]!; return [at(a, 0.145), at(b, 0.145), at(b, 0.1), at(a, 0.145), at(b, 0.1), at(a, 0.1)]; }), 0.007);
      onPlan(m, "cream", DD_DASH, word("4", 0, y - 0.07, 0.15, { width: 0.75, weight: 0.2 }), 0.01);
      onPlan(m, "cream", DD_DASH, arcWord("VICTOR HARBOR HORSE DRAWN", 0, y, 0.24, 0.056, 0, { width: 0.72, weight: 0.17, gap: 0.16 }), 0.004);
      onPlan(m, "ribbon", DD_DASH, [...rectTris(-0.27, 0.27, 0.82, 0.925), [-0.27, 0.9], [-0.27, 0.8], [-0.36, 0.86], [0.27, 0.9], [0.27, 0.8], [0.36, 0.86]], 0.007);
      onPlan(m, "cream", DD_DASH, word("TRAMWAY", 0, 0.84, 0.065, st), 0.01);
    });
    // the yellow tube over the dash, turned down at the boarding side
    const plan = offsetPlan(DD_DASH, -0.012);
    const rail = plan.map(([x, z]) => [x, 1.61, z] as Vec3);
    const end = rail[rail.length - 1]!;
    rods(m, "tube", [...rail, [end[0] - 0.05, 1.57, end[2]], [end[0] - 0.06, 1.5, end[2]], [end[0] - 0.06, 0.8, end[2]]], 0.019, 4);
    for (const k of [0, 5, 9]) m.rod("tube", [rail[k]![0], y1, rail[k]![2]], rail[k]!, 0.015, 4);
    // the stanchion at the boarding corner up to the top deck
    m.rod("tube", [2.8, PLAT, 0.94], [2.8, DECK0, 0.94], 0.02, 4);
    // the brake staff, its handle and ratchet
    m.scope("brake", () => {
      m.rod("steel", [3.03, 0.6, 0.45], [3.03, 1.85, 0.45], 0.02, 4);
      m.rod("steel", [3.03, 1.85, 0.45], [2.8, 1.85, 0.45], 0.018, 4);
      m.rod("iron", [2.8, 1.83, 0.45], [2.8, 1.96, 0.45], 0.025, 6);
      m.prism("iron", ngon(10, 0.07, 0, 3.03, 0.45), PLAT, PLAT + 0.04);
    });
  });
}

/** The boarding side's gate: yellow hairpins on a foot rail. */
function gate(m: MeshBuilder): void {
  m.scope("gate", () => {
    const z = 0.975, [x0, x1] = [SAL + 0.07, 2.76];
    m.rod("tube", [x0, 0.98, z], [x1, 0.98, z], 0.013, 4);
    const n = 5, p = (x1 - x0) / n, w = p * 0.5;
    for (let k = 0; k < n; k++) {
      const x = x0 + (k + 0.25) * p;
      rods(m, "tube", [[x, 0.98, z], [x, 1.5, z], [x + w * 0.5, 1.56, z], [x + w, 1.5, z], [x + w, 0.98, z]], 0.011, 4, false);
    }
  });
}

function stair(m: MeshBuilder): void {
  m.scope("stair", () => {
    const [xa, xb] = STAIR_X;
    for (let k = 0; k < STAIR_STEPS; k++) {
      const [y, z] = [stairY(k), stairZ(k)];
      block(m, "tread", xa, xb, y - 0.03, y, z - 0.1, z + 0.08);
      // the riser under the tread's nosing
      block(m, "tread", xa, xb, y - (DECK - PLAT) / (STAIR_STEPS + 1), y - 0.03, z + 0.045, z + 0.06);
    }
    // the stringers either side and the soffit between them, green; on the outer face the cream mesh over it, a green line and black scrollwork across it
    const top = -HW + 0.02;
    const outline = (x: number): Vec3[] => [[x, PLAT, STAIR_FOOT + 0.07], [x, PLAT, STAIR_FOOT - 0.2], [x, 2.36, top], [x, DECK, top], [x, DECK, top + 0.18]];
    m.slab("green", outline(xb + 0.025), [-0.025, 0, 0]);
    m.slab("green", outline(xa), [-0.025, 0, 0]);
    m.slab("green", [[xa, PLAT + 0.01, STAIR_FOOT - 0.19], [xb, PLAT + 0.01, STAIR_FOOT - 0.19], [xb, 2.37, top + 0.01], [xa, 2.37, top + 0.01]], [0, 0.02, 0.012]);
    // a point f up the stair, h over its outer edge
    const rise = DECK - PLAT, run = top + 0.18 - STAIR_FOOT - 0.07;
    const up = (f: number, h: number, x: number): Vec3 => [x, PLAT + rise * f + h, STAIR_FOOT + 0.07 + run * f];
    const face = xb + 0.025;
    m.slab("tread", [up(0.08, -0.1, face + 0.006), up(0.86, -0.1, face + 0.006), up(0.86, 0.2, face + 0.006), up(0.08, 0.2, face + 0.006)], [-0.02, 0, 0]);
    m.facets("green", [up(0.08, 0.02, face + 0.01), up(0.86, 0.02, face + 0.01), up(0.86, 0.045, face + 0.01), up(0.08, 0.02, face + 0.01), up(0.86, 0.045, face + 0.01), up(0.08, 0.045, face + 0.01)], [1, 0, 0]);
    for (const f of [0.2, 0.27, 0.34, 0.6, 0.67, 0.74]) {
      const [, y, z] = up(f, -0.035, 0);
      m.facets("iron", discTris(0, 0, 0.045, 8, 0.029).map(([u, v]): Vec3 => [face + 0.01, y + v, z - u]), [1, 0, 0]);
    }
    // the yellow handrails: two up the outside to the corner post, one inside
    const post = [1.61, 2.1, 2.6, 3.05, RAIL_TOP].map((y): Vec3 => [cornerX(y), y, -0.95]);
    rods(m, "tube", post, 0.02, 4);
    const foot = STAIR_FOOT + 0.03;
    rods(m, "tube", [[2.97, 1.6, foot], [2.97, 2.0, foot], [cornerX(RAIL_TOP), RAIL_TOP, -0.95]], 0.017, 4);
    m.rod("tube", [2.97, 1.62, foot - 0.02], [cornerX(3.0), 3.0, -0.95], 0.015, 4);
    rods(m, "tube", [[xa - 0.03, PLAT, foot], [xa - 0.03, 1.85, foot], [xa - 0.03, DECK0, foot - 0.46]], 0.016, 4);
  });
}

// ---------------------------------------------------------------------------
// the top deck

/** The deck's plan at one end, from the middle (x 0) out over the platform, the stair's well left open. */
function deckEnd(m: MeshBuilder): void {
  // over the saloon's half and the stair's landing: the whole width
  const full: Ring = ccw([[0, -HW - 0.04], [STAIR_X[0] - 0.03, -HW - 0.04], [STAIR_X[0] - 0.03, HW + 0.04], [0, HW + 0.04]]);
  // over the platform: the bow of the dash, less the stair's well
  const edge = dashPts(6, 0.02, WELL_Z, HW + 0.04);
  const over: Ring = ccw([[STAIR_X[0] - 0.03, WELL_Z], [STAIR_X[0] - 0.03, HW + 0.04], ...[...edge].reverse()]);
  for (const r of [full, over]) {
    m.prism("timber", r, DECK0 + 0.005, DECK);
    m.cap("timber", r, DECK0 + 0.005, false);
  }
  // the yellow edge board round it and the green canopy board under it, its white arch
  const x = STAIR_X[0] - 0.02;
  wall(m, "tube", [...edge, [SAL + 0.04, HW + 0.04]], DECK0 - 0.01, DECK + 0.035, 0.03, 0.02);
  m.rod("tube", [x, DECK + 0.01, WELL_Z - 0.02], [edge[0]![0], DECK + 0.01, WELL_Z - 0.02], 0.02, 4);
  const hang = offsetPlan(edge, -0.06);
  for (let i = 0; i + 1 < hang.length; i++) {
    const [a, b] = [hang[i]!, hang[i + 1]!];
    const arch = (z: number): number => 2.36 + 0.11 * (1 - ((z - 0.27) / 0.77) ** 2);
    m.slab("green", [[a[0], 2.33, a[1]], [b[0], 2.33, b[1]], [b[0], DECK0 + 0.005, b[1]], [a[0], DECK0 + 0.005, a[1]]], [-0.02, 0, 0]);
    m.facets("cream", [[a[0] + 0.003, 2.335, a[1]], [b[0] + 0.003, 2.335, b[1]], [b[0] + 0.003, arch(b[1]), b[1]], [a[0] + 0.003, 2.335, a[1]], [b[0] + 0.003, arch(b[1]), b[1]], [a[0] + 0.003, arch(a[1]), a[1]]], [1, 0, 0]);
  }
}

/** The railing round one end's half of the deck: posts, a mid and a top rail, the decency board. */
function railingEnd(m: MeshBuilder): void {
  const zs = HW - 0.02;
  // along the right side from the middle to the canopy, round the bow, back along the stair's well
  const well = WELL_Z + 0.03;
  const bow = dashPts(5, 0.06, well, zs).reverse().map(([x, z]) => [x, z] as [number, number]);
  const xw = STAIR_X[0];
  const path: Array<[number, number]> = [[0, zs], [1.1, zs], [SAL, zs], ...bow];
  const posts: Array<[number, number]> = [[1.1, zs], [SAL, zs], bow[0]!, bow[3]!, bow[5]!, [xw, well]];
  // the left side, from the middle to the stair's head, then out to its corner post
  const left: Array<[number, number]> = [[0, -zs], [1.1, -zs], [SAL, -zs], [xw, -zs]];
  for (const [x, z] of [...posts, ...left.slice(1)]) m.rod("tube", [x, DECK, z], [x, RAIL_TOP, z], 0.02, 4);
  for (const y of [RAIL_MID, RAIL_TOP]) {
    rods(m, "tube", path.map(([x, z]) => [x, y, z] as Vec3), 0.018, 4, false);
    m.rod("tube", [bow[5]![0], y, well], [xw, y, well], 0.018, 4);
    if (y === RAIL_MID) rods(m, "tube", bow.map(([x, z]) => [x, DECK + 0.24, z] as Vec3), 0.016, 4, false);
    rods(m, "tube", [...left.map(([x, z]) => [x, y, z] as Vec3), [cornerX(y), y, -0.95]], 0.018, 4, false);
  }
  // the low hooked tube round the deck's front corner
  rods(m, "tube", [[SAL + 0.1, DECK + 0.3, HW + 0.03], [SAL + 0.12, DECK + 0.12, HW + 0.05], [SAL + 0.3, DECK + 0.08, HW + 0.05], [dashX(0.9) - 0.02, DECK + 0.08, 0.97]], 0.016, 4);
  // the bell on its scrolled bracket at the front rail
  m.scope("bell", () => {
    const [x, z] = [dashX(0.45) + 0.0, 0.45];
    rods(m, "tube", [[x - 0.06, RAIL_MID, z - 0.25], [x + 0.04, RAIL_MID + 0.1, z - 0.18], [x + 0.08, RAIL_MID + 0.1, z - 0.05], [x + 0.08, RAIL_MID - 0.02, z]], 0.014, 4);
    m.loft("steel", ngon(10, 0.06, 0, x + 0.08, z), RAIL_MID - 0.16, ngon(10, 0.03, 0, x + 0.08, z), RAIL_MID - 0.02);
    m.loft("steel", ngon(10, 0.1, 0, x + 0.08, z), RAIL_MID - 0.22, ngon(10, 0.06, 0, x + 0.08, z), RAIL_MID - 0.16, false);
    m.cap("steel", ngon(10, 0.1, 0, x + 0.08, z), RAIL_MID - 0.22, false);
  });
}

/** A slatted bench across the deck from z0 to z1, facing +x, its slatted back at x0 on cast-iron ends. */
function bench(m: MeshBuilder, x0: number, z0: number, z1: number): void {
  const y = DECK + 0.42;
  for (let k = 0; k < 3; k++) block(m, "seatWood", x0 + 0.04 + k * 0.12, x0 + 0.14 + k * 0.12, y - 0.035, y, z0, z1);
  for (const h of [0.12, 0.26, 0.4]) block(m, "seatWood", x0, x0 + 0.03, y + h, y + h + 0.08, z0, z1);
  for (const z of [z0 + 0.04, z1 - 0.04]) {
    block(m, "iron", x0 + 0.02, x0 + 0.36, DECK, y - 0.035, z - 0.02, z + 0.02);
    block(m, "iron", x0 - 0.01, x0 + 0.002, y - 0.035, y + 0.5, z - 0.02, z + 0.02);
  }
}

function topDeck(m: MeshBuilder): void {
  m.scope("top deck", () => {
    m.scope("knifeboard", () => {
      // two seats back to back along the middle, sharing one slatted back
      for (const s of [-1, 1]) {
        const y = DECK + 0.42;
        for (let k = 0; k < 3; k++) block(m, "seatWood", -2.0, 2.0, y - 0.035, y, ...side(s, 0.07 + k * 0.12, 0.17 + k * 0.12));
      }
      for (const h of [0.12, 0.26, 0.4]) block(m, "seatWood", -2.0, 2.0, DECK + 0.42 + h, DECK + 0.5 + h, -0.025, 0.025);
      for (const x of [-1.95, -0.98, 0, 0.98, 1.95]) {
        for (const s of [-1, 1]) block(m, "iron", x - 0.025, x + 0.025, DECK, DECK + 0.385, ...side(s, 0.34, 0.39));
        block(m, "iron", x - 0.02, x + 0.02, DECK + 0.385, DECK + 0.95, -0.04, 0.04);
      }
    });
    // the railing's middle posts, where the two ends' halves meet
    m.scope("railing", () => { for (const s of [-1, 1]) m.rod("tube", [0, DECK, s * (HW - 0.02)], [0, RAIL_TOP, s * (HW - 0.02)], 0.02, 4); });
    m.scope("decency boards", () => {
      // the length of the saloon, lined, a scrolled wedge at each end, the car's number on yellow in the middle
      for (const s of [-1, 1]) {
        const z = HW + 0.03, y = 2.79;
        block(m, "green", -SAL - 0.02, SAL + 0.02, DECK - 0.03, 3.02, ...side(s, z - 0.03, z));
        onSide(m, "cream", s, 0, z, [...rectTris(-1.82, -0.18, y - 0.005, y + 0.005), ...rectTris(0.18, 1.82, y - 0.005, y + 0.005)]);
        for (const e of [-1, 1]) scrollWedge(m, s, e, 2.12, y, 0.24, z);
        onSide(m, "tube", s, 0, z, rectTris(-0.14, 0.14, y - 0.14, y + 0.14));
        onSide(m, "green", s, 0, z, word("4", 0, y - 0.1, 0.2, { width: 0.8, weight: 0.2 }), 0.008);
      }
    });
  });
}

/** The parts of the car at one end, drawn at +x. */
function carEnd(m: MeshBuilder): void {
  bulkhead(m);
  platform(m);
  dash(m);
  gate(m);
  stair(m);
  m.scope("top deck", () => {
    m.scope("floor", () => deckEnd(m));
    m.scope("railing", () => railingEnd(m));
    m.scope("end bench", () => bench(m, 2.46, WELL_Z + 0.12, HW - 0.12));
  });
}


// ---------------------------------------------------------------------------
// the design

/** The car's distant model: the saloon and platforms, the top deck's railing, the truck. */
function doubleDeckLod(m: MeshBuilder): void {
  lodBlock(m, -SAL, SAL, 0.74, 1.0, -HW, HW, { side: "tube", top: false });
  lodBlock(m, -SAL, SAL, 1.0, WAIST, -HW, HW, { side: "green", top: false });
  lodBlock(m, -SAL, SAL, WAIST, LETTER, -HW, HW, { side: "varnish", top: false });
  lodBlock(m, -SAL, SAL, LETTER, 2.33, -HW, HW, { side: "green", top: false });
  lodBlock(m, -HALF + 0.05, HALF - 0.05, 2.33, DECK, -HW, HW, { side: "tube", top: "timber", bottom: "timber" });
  for (const e of [-1, 1]) lodBlock(m, e > 0 ? SAL : -HALF, e > 0 ? HALF : -SAL, 0.72, 1.55, -HW + 0.03, HW - 0.03, { side: "green", top: "timber" });
  for (const s of [-1, 1]) lodBlock(m, -SAL, SAL, DECK, 3.02, s > 0 ? HW - 0.02 : -HW - 0.02, s > 0 ? HW + 0.02 : -HW + 0.02, { side: "green", top: "green" });
  lodBlock(m, -2.0, 2.0, DECK, 3.4, -0.2, 0.2, { side: "seatWood", top: "seatWood" });
  lodSideBox(m, "bogie", [[-1.2, 0.0], [1.2, 0.0], [1.2, 0.75], [-1.2, 0.75]], -0.8, 0.8);
}

const DOUBLE_DECK: AnimalVehicleSpec = {
  id: "veh-animal-tram-double-deck",
  title: "Double-Deck Horsecar",
  kind: "tram",
  catalog: HORSECAR_CATALOG,
  palette: PALETTE_DOUBLE,
  weight: 2.0,
  maxspeed: 15,
  hitch: [3.24, 0.75, 0],
  reins: [3.14, 1.62, 0],
  body: (m) => {
    saloon(m);
    for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => (e > 0 ? carEnd(m) : m.turned(0, () => carEnd(m))));
    topDeck(m);
    m.scope("running gear", () => runningGear(m));
  },
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: 2 * WHEEL_R }],
  lod: doubleDeckLod,
  references: "animal-tram-double-deck",
};

export const animalTramDoubleDeck = (p?: ParamValues) => buildAnimalVehicle(DOUBLE_DECK, p);
export const animalTramDoubleDeckLod = (p?: ParamValues) => buildAnimalVehicleLod(DOUBLE_DECK, p);

// ===========================================================================
// the single-deck cars: shared parts
//
// Drawn like the double-deck car (the same frame, the same standard-gauge treads), but
// from parameters: a spoked wheelset of any radius, a truck of any wheelbase, an arched
// roof, a clerestory with hooded ends, a straight dash with chamfered corners.

/** The truck of a single-deck car: its wheel radius, half wheelbase, half frame length, centre and the sole bars' underside. */
interface Gear {
  r: number;
  ax: number;
  frame: number;
  x?: number;
  sole: number;
}

const axleY = (r: number): number => r * Math.cos(Math.PI / TYRE_SIDES);

/** A spoked wheelset of radius r (a rolling part) at x: axle, two tyres on the standard tread, hubs, `spokes` spokes each. */
function spokedWheelset(m: MeshBuilder, name: string, x: number, r: number, spokes = 8): void {
  const ay = axleY(r);
  m.spin(name, [x, ay, 0], () => m.scope("wheelset", () => {
    const axle = ngon(10, 0.06, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      const [t0, t1] = side(s, 0.665, 0.8);
      m.tube("steel", "z", x, ay, r, r - 0.065, t0, t1, TYRE_SIDES, Math.PI / TYRE_SIDES);
      const hub = ngon(10, 0.09, 0, x, ay);
      const [h0, h1] = side(s, 0.67, 0.8);
      m.sweep("wheel", "z", hub, h0, hub, h1);
      const zc = s * 0.725;
      for (let k = 0; k < spokes; k++) {
        const a = (TAU * (k + 0.5)) / spokes;
        const [c, sn] = [Math.cos(a), Math.sin(a)];
        m.rod("wheel", [x + 0.08 * c, ay + 0.08 * sn, zc], [x + (r - 0.06) * c, ay + (r - 0.06) * sn, zc], 0.02, 4, false);
      }
    }
  }));
}

/** The truck: two rolling wheelsets in an outside frame, axle boxes, leaf springs and hangers, wooden brake blocks. */
function truckGear(m: MeshBuilder, g: Gear): void {
  const ay = axleY(g.r);
  const xc = g.x ?? 0;
  m.scope("truck", () => {
    spokedWheelset(m, "wheelset-1", xc + g.ax, g.r);
    spokedWheelset(m, "wheelset-2", xc - g.ax, g.r);
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        block(m, "bogie", xc - g.frame, xc + g.frame, ay + 0.08, ay + 0.19, ...side(s, 0.86, 0.93));
        for (const x of [xc - g.ax, xc + g.ax]) {
          block(m, "iron", x - 0.14, x + 0.14, ay - 0.12, ay + 0.1, ...side(s, 0.84, 0.96));
          for (let k = 0; k < 3; k++) {
            const half = 0.32 - k * 0.08;
            const y = Math.min(ay + 0.28, g.sole - 0.06) - k * 0.022;
            block(m, "spring", x - half, x + half, y, y + 0.02, ...side(s, 0.865, 0.925));
          }
          for (const d of [-0.31, 0.31]) m.rod("iron", [x + d, Math.min(ay + 0.28, g.sole - 0.06) + 0.01, s * 0.895], [x + d, g.sole + 0.01, s * 0.895], 0.015, 4);
        }
      }
      for (const x of [xc - g.frame + 0.03, xc + g.frame - 0.03]) block(m, "bogie", x - 0.03, x + 0.03, ay + 0.09, ay + 0.17, -0.86, 0.86);
    });
    m.scope("brakes", () => {
      for (const e of [-1, 1]) {
        const xb = xc + e * g.ax - e * (g.r + 0.04);
        for (const s of [-1, 1]) block(m, "timber", xb - 0.035, xb + 0.035, ay - 0.12, ay + 0.12, ...side(s, 0.67, 0.78));
        m.rod("iron", [xb, ay, -0.8], [xb, ay, 0.8], 0.022, 6);
      }
      m.rod("iron", [xc - g.ax + g.r + 0.04, ay, 0.2], [xc + g.ax - g.r - 0.04, ay, 0.2], 0.016, 5);
    });
  });
}

/** An arched roof sheet from x0 to x1: half width hw, eaves at y0, rising `rise` at the middle, `t` thick, in n strips. */
function archRoof(m: MeshBuilder, mat: string, x0: number, x1: number, hw: number, y0: number, rise: number, t: number, n = 8): void {
  const y = (z: number): number => y0 + rise * (1 - (z / hw) ** 2);
  for (let i = 0; i < n; i++) {
    const za = -hw + (2 * hw * i) / n;
    const zb = -hw + (2 * hw * (i + 1)) / n;
    const r: Ring = [[za, y(za)], [zb, y(zb)], [zb, y(zb) + t], [za, y(za) + t]];
    m.sweep(mat, "x", r, x0, r, x1);
  }
}

/** The arch's outline across the car at x (z, y), from y0 up to the arch's underside: an end's gable or a fascia board. */
function archOutline(hw: number, y0: number, yEave: number, rise: number, n = 8): Array<readonly [number, number]> {
  const top = Array.from({ length: n + 1 }, (_, i) => {
    const z = hw - (2 * hw * i) / n;
    return [z, yEave + rise * (1 - (z / hw) ** 2)] as const;
  });
  return [[-hw, y0], [hw, y0], ...top];
}

/** A lamp-lit deck roof (clerestory) from x0 to x1, cw half wide on `base`, h high: dark lights between pillars, a thin roof over it. */
function deckRoof(m: MeshBuilder, o: { x0: number; x1: number; cw: number; base: number; h: number; lights: number; wall: string; roof: string; over: number }): void {
  const { x0, x1, cw, base, h } = o;
  block(m, o.wall, x0, x1, base, base + h, -cw, cw);
  archRoof(m, o.roof, x0 - o.over, x1 + o.over, cw + 0.05, base + h - 0.005, 0.03, 0.025, 4);
  const pitch = (x1 - x0) / o.lights;
  for (const s of [-1, 1]) for (let i = 0; i < o.lights; i++) block(m, "glass", x0 + i * pitch + 0.03, x0 + (i + 1) * pitch - 0.03, base + h * 0.36, base + h - 0.03, ...side(s, cw, cw + 0.006));
}

/** A roof's stations from its front half, the rear the same turned round. */
const mirrored = (front: readonly RoofStation[]): RoofStation[] => [...front.map((s) => ({ ...s, x: -s.x, bow: -(s.bow ?? 0) })).reverse(), ...front];

/** The draw hook at the front end, its pin at (x, y). */
function drawHook(m: MeshBuilder, x0: number, x: number, y: number): void {
  block(m, "iron", x0, x, y + 0.01, y + 0.06, -0.035, 0.035);
  m.rod("iron", [x, y + 0.035, 0], [x, y - 0.03, 0], 0.025, 6);
}

/** A brake staff standing on the platform at (x, z): its ratchet, the staff, the crank handle. */
function brakeStaff(m: MeshBuilder, x: number, z: number, floor: number, top: number): void {
  m.scope("brake", () => {
    m.prism("iron", ngon(10, 0.07, 0, x, z), floor, floor + 0.04);
    m.rod("steel", [x, 0.6, z], [x, top, z], 0.02, 6);
    m.rod("steel", [x, top, z], [x - 0.22, top, z], 0.017, 5);
    m.rod("varnish", [x - 0.22, top - 0.04, z], [x - 0.22, top + 0.1, z], 0.024, 6);
  });
}

// ===========================================================================
// veh-animal-tram-closed: a closed European horsecar of the 1870s-1890s, as the Doebeln museum's
// car 1 (assets/animal-tram-closed): a saloon of three wide windows a side between slim cream
// pillars, claret panels lined in cream with the town's crest and the line's name on the lower
// panel curved in to the sole bar, an olive roof bowed out over both platforms, a louvred lantern
// over the saloon, a claret dash with round corners and a gold 1 at each end, a black guard
// board along the truck. Longitudinal benches inside.

const PALETTE_CLOSED = {
  ...PALETTE,
  claret: { color: "#6b1a26", roughness: 0.45 },
  cream: { color: "#e6d9b2", roughness: 0.5 },
  olive: { color: "#6d6c5c", roughness: 0.85 },
  oliveDark: { color: "#3b3d35", roughness: 0.8 },
  seatCane: { color: "#b98a4b", roughness: 0.7 },
};

const C = {
  half: 2.98, // over the dashes
  sal: 2.0, // the saloon's half length
  hw: 1.0,
  floor: 0.88,
  panel: 1.11, // the lower panel's top
  waist: 1.47,
  head: 2.2,
  eave: 2.36,
  windows: 3,
  dash0: 0.68,
  dash1: 1.5,
};
const C_GEAR: Gear = { r: WHEEL_R, ax: 0.85, frame: 1.3, sole: 0.74 };
const C_DASH = dashPlan({ x: C.half - 0.02, hw: C.hw - 0.01, bow: 0.05, r: 0.17, back: C.half - 0.36 });
/** The lower panel's curve in to the sole bar, [y, z]. */
const C_ROCKER = [[0.76, 0.87], [0.87, 0.945], [0.98, 0.985], [C.panel, C.hw]] as const;

function closedSaloon(m: MeshBuilder): void {
  const { sal, hw, floor, panel, waist, head, eave } = C;
  m.scope("saloon", () => {
    m.scope("underframe", () => {
      for (const s of [-1, 1]) {
        block(m, "underframe", -C.half + 0.2, C.half - 0.2, C_GEAR.sole, 0.84, ...side(s, 0.6, 0.72));
        // the black guard board before the wheels
        block(m, "iron", -1.55, 1.55, 0.2, 0.66, ...side(s, 0.975, 1.0));
        for (const x of [-1.45, 0, 1.45]) m.rod("iron", [x, 0.62, s * 0.98], [x, 0.79, s * 0.7], 0.016, 4);
      }
      block(m, "timber", -sal + 0.04, sal - 0.04, 0.8, floor, -0.88, 0.88);
    });
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right side" : "left side", () => {
        // the lower panel with the line's name, the belt panel with the crest
        curvedPanel(m, "claret", s, -sal, sal, C_ROCKER);
        for (const [a, b] of [[0.785, 0.797], [1.07, 1.082]] as const) onSide(m, "cream", s, 0, C_ROCKER, rectTris(-sal + 0.05, sal - 0.05, a, b));
        for (const e of [-1, 1]) onSide(m, "cream", s, 0, C_ROCKER, [0.797, 0.87, 0.98].flatMap((y, i) => rectTris(e * (sal - 0.056) - 0.006, e * (sal - 0.056) + 0.006, y, [0.87, 0.98, 1.07][i]!)));
        const name = "DOBELNER STRASSENBAHN", style = { width: 0.8, weight: 0.15, gap: 0.22 };
        const name3 = word(name, 0, 0.865, 0.13, style);
        onSide(m, "cream", s, 0, C_ROCKER, name3, 0.012);
        // the two dots of the O
        const u0 = Math.min(...name3.map((q) => q[0])) + 0.13 * (0.95 * 0.8 + 0.22);
        for (const d of [0.02, 0.062]) onSide(m, "cream", s, 0, C_ROCKER, rectTris(u0 + d, u0 + d + 0.02, 1.012, 1.034), 0.012);
        block(m, "claret", -sal, sal, panel, waist, ...side(s, hw - 0.04, hw));
        block(m, "cream", -sal - 0.005, sal + 0.005, panel - 0.005, panel + 0.012, ...side(s, hw - 0.02, hw + 0.012));
        const y = panel + 0.09;
        onSide(m, "lining", s, 0, hw, rectTris(-0.085, 0.085, y + 0.06, y + 0.2));
        onSide(m, "lining", s, 0, hw, [[-0.085, y + 0.06], [0.085, y + 0.06], [0, y - 0.01]]);
        onSide(m, "claret", s, 0, hw, [...rectTris(-0.06, -0.01, y + 0.07, y + 0.17), ...rectTris(0.01, 0.06, y + 0.07, y + 0.17)], 0.008);
        // the wide windows: glass behind slim cream pillars, a cream rail over them
        const pitch = (2 * sal) / C.windows;
        block(m, "glass", -sal + 0.05, sal - 0.05, waist, head, ...side(s, hw - 0.03, hw - 0.024));
        for (let i = 0; i <= C.windows; i++) {
          const x = -sal + i * pitch;
          const [a, b] = i === 0 ? [x, x + 0.08] : i === C.windows ? [x - 0.08, x] : [x - 0.03, x + 0.03];
          block(m, "cream", a, b, waist, head, ...side(s, hw - 0.04, hw));
        }
        block(m, "varnish", -sal, sal, waist - 0.012, waist + 0.02, ...side(s, hw - 0.035, hw + 0.012));
        block(m, "cream", -sal, sal, head, eave, ...side(s, hw - 0.04, hw));
        // the longitudinal bench: cane seat, front board, back up to the sill
        const yb = floor + 0.42;
        block(m, "seatCane", -sal + 0.08, sal - 0.08, yb - 0.05, yb, ...side(s, 0.5, hw - 0.05));
        block(m, "varnish", -sal + 0.08, sal - 0.08, floor, yb - 0.05, ...side(s, 0.5, 0.54));
        block(m, "seatCane", -sal + 0.08, sal - 0.08, yb, waist + 0.2, ...side(s, hw - 0.1, hw - 0.05));
      });
    }
    m.scope("interior", () => {
      // the hand straps' rails along the ceiling
      for (const s of [-1, 1]) m.rod("brass", [-sal + 0.1, eave - 0.05, s * 0.45], [sal - 0.1, eave - 0.05, s * 0.45], 0.012, 4);
    });
  });
}

/** One end of the closed car, drawn at +x: the bulkhead and its sliding door, the platform, the dash, the gate, steps, brake, hook. */
function closedEnd(m: MeshBuilder): void {
  const { sal, hw, floor, panel, waist, head, eave, dash0, dash1 } = C;
  m.scope("bulkhead", () => {
    const x = sal, h1 = hw - 0.043;
    for (const s of [-1, 1]) {
      block(m, "claret", x - 0.04, x, panel, waist, ...side(s, 0.34, h1));
      block(m, "claret", x - 0.04, x, 0.8, panel, ...side(s, 0.34, 0.9));
      block(m, "cream", x - 0.045, x + 0.01, waist, head, ...side(s, 0.9, h1));
      block(m, "cream", x - 0.045, x + 0.01, waist, head, ...side(s, 0.32, 0.4));
      block(m, "glass", x - 0.03, x - 0.024, waist, head, ...side(s, 0.4, 0.9));
      block(m, "cream", x - 0.045, x + 0.01, waist - 0.05, waist + 0.01, ...side(s, 0.33, h1 - 0.003));
      // the grab rail at the corner
      m.rod("brass", [x + 0.05, 1.0, s * (hw + 0.02)], [x + 0.05, 2.0, s * (hw + 0.02)], 0.014, 5);
    }
    block(m, "cream", x - 0.04, x, head, eave, -h1, h1);
    plateX(m, "cream", x, archOutline(hw, eave - 0.01, eave, 0.1), 0.04);
    m.scope("door", () => {
      block(m, "varnish", x - 0.02, x, floor, head, -0.32, 0.32);
      block(m, "glass", x, x + 0.004, 1.38, 2.06, -0.24, 0.24);
      block(m, "lining", x, x + 0.004, 1.05, 1.06, -0.24, 0.24);
      block(m, "brass", x, x + 0.04, 1.3, 1.34, 0.2, 0.26);
    });
  });
  m.scope("platform", () => {
    // the floor stops inside the dash and the saloon's sides
    const p = offsetPlan(C_DASH, -0.02);
    const ring = ccw([[sal - 0.02, -hw + 0.03], ...p, [sal - 0.02, hw - 0.03]]);
    m.prism("timber", ring, 0.82, floor);
    m.cap("timber", ring, 0.82, false);
    block(m, "underframe", C.half - 0.2, C.half - 0.1, 0.7, 0.82, -0.8, 0.8);
    drawHook(m, C.half - 0.1, C.half + 0.14, 0.75);
    // a step each side, on two brackets
    for (const s of [-1, 1]) {
      block(m, "iron", sal + 0.08, C.half - 0.38, 0.46, 0.5, ...side(s, 0.86, 1.1));
      for (const x of [sal + 0.14, C.half - 0.44]) m.rod("iron", [x, 0.48, s * 0.98], [x, 0.82, s * 0.8], 0.016, 4);
    }
    m.scope("gate", () => {
      // the low iron gate across the off-side entrance
      const z = -(hw - 0.02), [x0, x1] = [sal + 0.08, C.half - 0.38];
      for (const y of [0.98, 1.36]) m.rod("iron", [x0, y, z], [x1, y, z], 0.013, 4);
      for (let k = 0; k <= 5; k++) m.rod("iron", [x0 + ((x1 - x0) * k) / 5, 0.98, z], [x0 + ((x1 - x0) * k) / 5, 1.36, z], 0.009, 4, false);
    });
  });
  m.scope("dash", () => {
    wall(m, "claret", C_DASH, dash0, dash1, 0.03);
    wall(m, "claret", C_DASH, dash0, dash0 + 0.03, 0.03, 0.012);
    wall(m, "varnish", C_DASH, dash1, dash1 + 0.035, 0.07, 0.018);
    // the lined panel and the car's number
    liningOn(m, "lining", C_DASH, -0.9, 0.9, dash0 + 0.12, dash1 - 0.07, 0.013);
    onPlan(m, "lining", C_DASH, [...word("1", 0, dash0 + 0.24, 0.4, { width: 0.7, weight: 0.16 }), ...rectTris(-0.1, 0.16, dash0 + 0.24, dash0 + 0.275)], 0.005);
    // the posts carrying the platform's roof
    for (const s of [-1, 1]) for (const [x, z] of [[C.half - 0.12, 0.74], [C.half - 0.35, 0.95]] as const) m.rod("varnish", [x, floor, s * z], [x, eave + 0.02, s * z], 0.018, 5);
  });
  brakeStaff(m, C.half - 0.2, 0.42, floor, 1.86);
}

function closedRoof(m: MeshBuilder): void {
  const { half, sal, hw, eave } = C;
  m.scope("roof", () => {
    const w = hw + 0.06;
    roofShell(m, "olive", "cream", mirrored([{ x: sal, eave, rise: 0.12 }, { x: half - 0.35, bow: 0.05, eave, rise: 0.1 }, { x: half + 0.05, bow: 0.22, eave: eave - 0.02, rise: 0.05 }]), w, 0.035, 10, 4);
    for (const s of [-1, 1]) block(m, "oliveDark", -sal, sal, eave - 0.03, eave + 0.012, ...side(s, hw + 0.005, hw + 0.045));
    // the lantern over the saloon, a louvre in each end
    const cw = 0.46, base = eave + 0.12 * (1 - (cw / w) ** 2) + 0.02, h = 0.262;
    m.scope("deck", () => {
      deckRoof(m, { x0: -sal + 0.08, x1: sal - 0.08, cw, base, h, lights: 6, wall: "oliveDark", roof: "olive", over: 0.08 });
      for (const e of [-1, 1]) for (let k = 0; k < 4; k++) block(m, "olive", ...(e > 0 ? [sal - 0.08, sal - 0.06] : [-sal + 0.06, -sal + 0.08]) as [number, number], base + 0.075 + k * 0.05, base + 0.1 + k * 0.05, -cw + 0.06, cw - 0.06);
    });
  });
}

function closedLod(m: MeshBuilder): void {
  const top = C.eave + 0.13;
  lodBlock(m, -C.sal, C.sal, 0.76, C.waist, -C.hw, C.hw, { side: "claret", top: false });
  for (const e of [-1, 1]) lodBlock(m, e > 0 ? C.sal : -C.half, e > 0 ? C.half : -C.sal, 0.68, 1.53, -C.hw + 0.02, C.hw - 0.02, { side: "claret", top: "timber" });
  lodBlock(m, -C.sal, C.sal, C.waist, C.head, -C.hw, C.hw, { side: LOD_GLASS, top: false });
  lodBlock(m, -C.sal, C.sal, C.head, C.eave, -C.hw, C.hw, { side: "cream", top: false });
  lodRoofBox(m, "olive", -C.half, C.half, C.hw + 0.05, 0.6, C.eave, top);
  lodPolygon(m, "olive", [[-C.half, C.eave, -C.hw], [C.half, C.eave, -C.hw], [C.half, C.eave, C.hw], [-C.half, C.eave, C.hw]], [0, -1, 0]);
  lodRoofBox(m, "oliveDark", -C.sal + 0.08, C.sal - 0.08, 0.46, 0.46, top - 0.02, 2.79);
  lodBlock(m, -1.5, 1.5, 0.0, 0.76, -0.8, 0.8, { side: "bogie", top: false });
}

const CLOSED: AnimalVehicleSpec = {
  id: "veh-animal-tram-closed",
  title: "Closed Horsecar",
  kind: "tram",
  catalog: HORSECAR_CATALOG,
  palette: PALETTE_CLOSED,
  weight: 2.6,
  maxspeed: 15,
  hitch: [C.half + 0.14, 0.72, 0],
  reins: [C.half - 0.05, 1.54, 0],
  body: (m) => {
    closedSaloon(m);
    for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => (e > 0 ? closedEnd(m) : m.turned(0, () => closedEnd(m))));
    closedRoof(m);
    m.scope("running gear", () => truckGear(m, C_GEAR));
  },
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: 2 * C_GEAR.r }],
  lod: closedLod,
  references: "animal-tram-closed",
};

export const animalTramClosed = (p?: ParamValues) => buildAnimalVehicle(CLOSED, p);
export const animalTramClosedLod = (p?: ParamValues) => buildAnimalVehicleLod(CLOSED, p);


// ===========================================================================
// veh-animal-tram-toastrack: the open summer car of the Douglas Bay Horse Tramway, as its car 45
// (assets/animal-tram-toastrack; 3 ft gauge, drawn on the standard-gauge treads as every tram):
// eight slatted cross benches with reversible backs between white posts that curve out round the
// bench ends, no sides, a white canopy with round corners and a scalloped edge under two plain
// roof boards with scrolled ends, a grey skirt over the truck down to a full-length step, at
// each end a low red dash with the gold number, its red iron rail and the slatted bulkhead behind.

const PALETTE_TOASTRACK = {
  ...PALETTE,
  red: { color: "#a3202a", roughness: 0.45 },
  white: { color: "#f1efe8", roughness: 0.55 },
  board: { color: "#a4aaae", roughness: 0.7 },
  slat: { color: "#8a4a2a", roughness: 0.55 },
  gold: { color: "#e3b32e", roughness: 0.45 },
};

const T = {
  half: 3.8, // over the dashes
  body: 3.25, // the benches' half length
  hw: 1.0,
  floor: 0.86,
  eave: 2.5,
  benches: 8,
};
const T_GEAR: Gear = { r: 0.36, ax: 1.0, frame: 1.5, sole: 0.64 };
const T_DASH = dashPlan({ x: T.half - 0.01, hw: T.hw - 0.02, bow: 0.05, r: 0.06, back: T.half - 0.13, front: 4, corner: 2 });
const T_PITCH = (2 * T.body) / T.benches;
const T_CANOPY = { x: T.half + 0.06, bow: 0.34, hw: T.hw + 0.1, pow: 4 };

/** Planks between z0 and z1 from y0 up, `n` of them `h` high with a gap, their foot at x, leaning back by `lean` a metre. */
function planks(m: MeshBuilder, mat: string, x: number, y0: number, n: number, h: number, zs: number, lean: number, t = 0.025): void {
  for (let k = 0; k < n; k++) {
    const [a, b] = [y0 + k * h, y0 + (k + 1) * h - 0.018];
    m.slab(mat, [[x - lean * (a - y0), a, -zs], [x - lean * (a - y0), a, zs], [x - lean * (b - y0), b, zs], [x - lean * (b - y0), b, -zs]], [-t, 0, 0]);
  }
}

/** A cross bench centred at xc, its seat facing +x, its slatted back flipped over to the rear. */
function crossBench(m: MeshBuilder, xc: number): void {
  const { floor, hw } = T;
  const y = floor + 0.42;
  const zs = hw - 0.08;
  for (let k = 0; k < 3; k++) block(m, "slat", xc - 0.2 + k * 0.13, xc - 0.085 + k * 0.13, y - 0.035, y, -zs, zs);
  planks(m, "slat", xc - 0.2, y + 0.1, 3, 0.125, zs, 0.22);
  for (const s of [-1, 1]) {
    // the red iron end: the seat's bracket, the back's curved arm rolled over at the top
    const z = s * (zs + 0.012);
    m.slab("red", [[xc - 0.2, floor, z], [xc + 0.12, floor, z], [xc + 0.2, y - 0.036, z], [xc - 0.2, y - 0.036, z]], [0, 0, -s * 0.024]);
    rods(m, "red", [[xc + 0.17, y - 0.03, z], [xc + 0.2, y + 0.14, z], [xc - 0.02, y + 0.16, z], [xc - 0.2, y + 0.1, z], [xc - 0.3, y + 0.5, z], [xc - 0.36, y + 0.49, z]], 0.014, 4);
  }
}

/** A white post at x on side s: straight from the eave to the bench back, then curved out round the bench end to the floor. */
function toastPost(m: MeshBuilder, x: number, s: number): void {
  const z = s * (T.hw - 0.035);
  const line: Array<[number, number]> = [[T.eave + 0.06, 0], [1.78, 0], [1.45, 0.02], [1.12, 0.055], [T.floor, 0.02]];
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ya, a], [yb, b]] = [line[i]!, line[i + 1]!];
    m.slab("white", [[x + a - 0.035, ya, z], [x + a + 0.035, ya, z], [x + b + 0.035, yb, z], [x + b - 0.035, yb, z]], [0, 0, s * 0.035]);
  }
}

function toastrackBody(m: MeshBuilder): void {
  const { half, body, hw, floor } = T;
  m.scope("floor", () => {
    const plan = offsetPlan(T_DASH, -0.02);
    const ring = ccw([...plan, ...plan.map(([x, z]) => [-x, -z] as [number, number])]);
    m.prism("timber", ring, 0.82, floor);
    m.cap("timber", ring, 0.82, false);
    for (const s of [-1, 1]) block(m, "underframe", -half + 0.15, half - 0.15, T_GEAR.sole, 0.82, ...side(s, 0.6, 0.72));
  });
  m.scope("skirt", () => {
    // the grey board over the truck, the step along its foot, the line's nameplate
    const xs = body + 0.35;
    for (const s of [-1, 1]) {
      block(m, "board", -xs, xs, 0.4, 0.84, ...side(s, hw - 0.022, hw + 0.004));
      block(m, "board", -xs, xs, 0.84, 0.88, ...side(s, hw - 0.022, hw + 0.03));
      block(m, "board", -xs, xs, 0.36, 0.4, ...side(s, hw - 0.022, hw + 0.285));
      block(m, "white", -xs, xs, 0.355, 0.405, ...side(s, hw + 0.285, hw + 0.3));
      onSide(m, "red", s, 0, hw + 0.004, rectTris(-xs + 0.02, xs - 0.02, 0.47, 0.485), 0.003);
      for (const x of [-xs + 0.02, -1.8, 0, 1.8, xs - 0.045]) m.slab("board", [[x, 0.4, s * (hw - 0.01)], [x, 0.4, s * (hw + 0.24)], [x, 0.6, s * (hw - 0.01)]], [0.025, 0, 0]);
      block(m, "white", -0.52, 0.52, 0.55, 0.79, ...side(s, hw - 0.012, hw + 0.016));
      onSide(m, "red", s, 0, hw + 0.016, [...word("DOUGLAS BAY", 0, 0.685, 0.07, { gap: 0.22 }), ...word("HORSE TRAMWAY", 0, 0.585, 0.07, { gap: 0.22 }), ...rectTris(-0.5, 0.5, 0.565, 0.775, 0.006)], 0.003);
    }
  });
  m.scope("benches", () => {
    for (let i = 0; i < T.benches; i++) crossBench(m, -body + (i + 0.5) * T_PITCH);
  });
  m.scope("posts", () => {
    for (let i = 0; i <= T.benches; i++) for (const s of [-1, 1]) toastPost(m, -body + i * T_PITCH, s);
  });
}

/** One end of the toastrack, drawn at +x: the slatted bulkhead, the platform's dash and its rail, the brake, the hook. */
function toastrackEnd(m: MeshBuilder): void {
  const { half, body, hw, floor, eave } = T;
  m.scope("bulkhead", () => {
    planks(m, "slat", body + 0.075, floor + 0.02, 7, 0.125, hw - 0.075, 0);
    block(m, "varnish", body + 0.04, body + 0.09, floor + 0.89, floor + 0.925, -hw + 0.075, hw - 0.075);
    // the slim posts between the corner posts, the timber arch under the canopy
    for (const z of [-0.32, 0.32]) block(m, "white", body + 0.045, body + 0.08, floor + 0.925, eave - 0.04, z - 0.018, z + 0.018);
    plateX(m, "slat", body + 0.02, archOutline(hw - 0.05, eave - 0.1, eave + 0.02, 0.16), 0.03);
  });
  m.scope("dash", () => {
    wall(m, "red", T_DASH, 0.72, 1.5, 0.03);
    // the gold-lined panel, a leaf in each corner, the number
    liningOn(m, "gold", T_DASH, -0.9, 0.9, 0.79, 1.43, 0.014);
    for (const e of [-1, 1]) for (const [y, d] of [[0.82, 1], [1.4, -1]] as const) {
      onPlan(m, "gold", T_DASH, [[e * 0.87, y], [e * 0.77, y], [e * 0.83, y + d * 0.03], [e * 0.87, y], [e * 0.87, y + d * 0.1], [e * 0.84, y + d * 0.04]], 0.005);
    }
    onPlan(m, "gold", T_DASH, word("45", 0, 0.98, 0.3, { width: 0.8, weight: 0.17, gap: 0.24 }), 0.005);
    // the red iron rail over the dash, back to the bulkhead at the sides
    const plan = offsetPlan(T_DASH, -0.015);
    const at = (y: number): Vec3[] => [[body + 0.1, y, plan[0]![1]], ...plan.map(([x, z]) => [x, y, z] as Vec3), [body + 0.1, y, plan[plan.length - 1]![1]]];
    rods(m, "red", at(1.6), 0.016, 5);
    for (const [x, z] of [plan[1]!, [half - 0.03, -0.35], [half - 0.03, 0.35], plan[plan.length - 2]!]) m.rod("red", [x, 1.5, z], [x, 1.6, z], 0.012, 4);
    for (const s of [-1, 1]) {
      const z = s * (hw - 0.035);
      for (const x of [body + 0.11, body + 0.23, half - 0.17]) m.rod("red", [x, floor, z], [x, 1.6, z], 0.014, 4);
      m.rod("red", [body + 0.11, 1.4, z], [half - 0.17, 1.4, z], 0.012, 4);
    }
  });
  brakeStaff(m, half - 0.09, 0.0, floor, 1.86);
  block(m, "underframe", half - 0.16, half - 0.06, 0.62, 0.82, -0.85, 0.85);
  drawHook(m, half - 0.06, half + 0.14, 0.72);
}

/** The canopy: an arched white sheet, its corners round in plan, the scalloped edge round it, the plain boards along its sides. */
function toastrackCanopy(m: MeshBuilder): void {
  const { eave } = T;
  const { x, bow, hw, pow } = T_CANOPY;
  m.scope("canopy", () => {
    roofShell(m, "white", "white", mirrored([{ x: T.body - 0.2, eave, rise: 0.2 }, { x: T.body + 0.3, bow: 0.1, eave, rise: 0.17 }, { x, bow, eave, rise: 0.08 }]), hw, 0.03, 12, pow);
    // the edge: a fascia and its scallops, round the whole canopy
    const rim = [-1, -0.9, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 0.9, 1].map((k): [number, number] => [x - 0.012 - bow * Math.abs(k) ** pow, k * (hw - 0.012)]);
    m.scope("valance", () => {
      const xs = rim[0]![0], nx = 34;
      const scallop = (a: readonly [number, number], b: readonly [number, number]): void => {
        const n: Vec3 = [b[1] - a[1], 0, a[0] - b[0]];
        const p = ([k, y]: readonly [number, number]): Vec3 => [a[0] + k * (b[0] - a[0]), y, a[1] + k * (b[1] - a[1])];
        const o = ([[0, eave + 0.01], [0, eave - 0.07], [0.22, eave - 0.115], [0.5, eave - 0.13], [0.78, eave - 0.115], [1, eave - 0.07], [1, eave + 0.01]] as const).map(p);
        const tris = o.slice(2).flatMap((q, i) => [o[0]!, o[i + 1]!, q]);
        m.facets("white", tris, n);
        m.facets("white", tris, [-n[0], 0, -n[2]]);
      };
      for (const e of [1, -1]) {
        for (let i = 0; i + 1 < rim.length; i++) {
          const [a, b] = [rim[i]!, rim[i + 1]!];
          const k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2));
          for (let j = 0; j < k; j++) {
            const q = (f: number): [number, number] => [e * (a[0] + f * (b[0] - a[0])), e * (a[1] + f * (b[1] - a[1]))];
            scallop(q(j / k), q((j + 1) / k));
          }
        }
        // the sides, from the rear to the front seen from outside
        for (let i = 0; i < nx; i++) scallop([e * (xs - (2 * xs * i) / nx), e * (hw - 0.012)], [e * (xs - (2 * xs * (i + 1)) / nx), e * (hw - 0.012)]);
      }
    });
    m.scope("roof boards", () => {
      // the boards standing along the roof's edges, blank, their ends scrolled down to the roof
      const y0 = eave + 0.05, y1 = 2.909, L = 2.95;
      for (const s of [-1, 1]) {
        const z = s * (hw - 0.08);
        const top: Array<[number, number]> = [[L, y1], [L + 0.12, y1 - 0.03], [L + 0.17, y1 - 0.12], [L + 0.3, y1 - 0.2], [L + 0.4, y0]];
        m.slab("white", [[-L, y0, z], [L, y0, z], [L, y1, z], [-L, y1, z]], [0, 0, -s * 0.03]);
        for (const e of [-1, 1]) for (let i = 0; i + 1 < top.length; i++) {
          const [[xa, ya], [xb, yb]] = [top[i]!, top[i + 1]!];
          m.slab("white", yb > y0 ? [[e * xa, y0, z], [e * xb, y0, z], [e * xb, yb, z], [e * xa, ya, z]] : [[e * xa, y0, z], [e * xb, y0, z], [e * xa, ya, z]], [0, 0, -s * 0.03]);
        }
      }
    });
  });
}

function toastrackLod(m: MeshBuilder): void {
  const { half, body, hw, eave } = T;
  lodBlock(m, -half, half, 0.62, 0.88, -hw + 0.03, hw - 0.03, { side: "red", top: "timber" });
  for (const s of [-1, 1]) lodBlock(m, -body - 0.35, body + 0.35, 0.36, 0.88, s > 0 ? hw - 0.02 : -hw - 0.004, s > 0 ? hw + 0.004 : -hw + 0.02, { side: "board" });
  for (const e of [-1, 1]) lodBlock(m, e > 0 ? half - 0.06 : -half, e > 0 ? half : -half + 0.06, 0.88, 1.52, -hw, hw, { side: "red" });
  lodBlock(m, -body, body, 0.88, 1.6, -hw + 0.08, hw - 0.08, { side: "slat" });
  lodBlock(m, -half - 0.02, half + 0.02, eave - 0.1, eave + 0.03, -hw - 0.1, hw + 0.1, { side: "white", bottom: "white" });
  lodRoofBox(m, "white", -half - 0.02, half + 0.02, hw + 0.1, 0.55, eave + 0.03, eave + 0.22);
  for (const s of [-1, 1]) lodBlock(m, -body, body, eave + 0.03, 2.9, s > 0 ? 0.98 : -1.02, s > 0 ? 1.02 : -0.98, { side: "white", top: "white" });
  lodBlock(m, -body - 0.35, body + 0.35, 0.36, 0.4, -hw - 0.3, hw + 0.3, { side: "board", top: "board" });
  lodBlock(m, -1.3, 1.3, 0.0, 0.36, -0.8, 0.8, { side: "bogie", top: false });
}

const TOASTRACK: AnimalVehicleSpec = {
  id: "veh-animal-tram-toastrack",
  title: "Toastrack Horsecar",
  kind: "tram",
  catalog: HORSECAR_CATALOG,
  palette: PALETTE_TOASTRACK,
  weight: 2.2,
  maxspeed: 15,
  hitch: [T.half + 0.14, 0.69, 0],
  reins: [T.half - 0.02, 1.6, 0],
  body: (m) => {
    toastrackBody(m);
    for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => (e > 0 ? toastrackEnd(m) : m.turned(0, () => toastrackEnd(m))));
    toastrackCanopy(m);
    m.scope("running gear", () => truckGear(m, T_GEAR));
  },
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: 2 * T_GEAR.r }],
  lod: toastrackLod,
  references: "animal-tram-toastrack",
};

export const animalTramToastrack = (p?: ParamValues) => buildAnimalVehicle(TOASTRACK, p);
export const animalTramToastrackLod = (p?: ParamValues) => buildAnimalVehicleLod(TOASTRACK, p);


// ===========================================================================
// veh-animal-tram-bobtail: an American one-man "bobtail" horsecar, painted and lettered as the
// first car of Manchester, New Hampshire (1877; assets/animal-tram-bobtail; John Stephenson and
// J.G. Brill built such cars): a short straw-yellow body of five windows a side on a rocker panel
// curved in to the sole bars, red panels, the route on the letterboard, a bonnet roof drooping over
// both platforms round a short dark deck roof; the front platform closed by a round yellow dash
// that turns back to the body, the fare box inside the front bulkhead; at the rear a centre door
// onto a small platform behind its own low dash, a step each side. Drawn whole, both ends differ.

const PALETTE_BOBTAIL = {
  ...PALETTE,
  yellow: { color: "#e0c263", roughness: 0.45 },
  vermilion: { color: "#a93a24", roughness: 0.45 },
  canvas: { color: "#a9aba6", roughness: 0.85 },
  dark: { color: "#33271c", roughness: 0.6 },
  sash: { color: "#8b7a43", roughness: 0.55 },
};

const B = {
  rear: -1.75, // the body's rear bulkhead
  front: 1.65, // its front bulkhead
  dash: 2.22, // the front dash's middle
  tail: -2.33, // the rear dash's middle
  hw: 0.95,
  floor: 0.84,
  rocker: 1.03, // the rocker panel's top
  waist: 1.4,
  head: 2.0,
  eave: 2.2,
  windows: 5,
};
const B_GEAR: Gear = { r: 0.36, ax: 0.72, frame: 1.15, x: -0.05, sole: 0.7 };
/** The front dash, turned back to the body; the rear one, drawn at +x. */
const B_DASH = dashPlan({ x: B.dash, hw: B.hw - 0.01, bow: 0.1, r: 0.34, back: B.front + 0.005 });
const B_TAIL = dashPlan({ x: -B.tail, hw: 0.86, bow: 0.05, r: 0.2, back: -B.tail - 0.27, front: 4, corner: 3 });
/** The rocker panel's curve in to the sole bars, [y, z]. */
const B_ROCKER = [[0.74, 0.79], [0.82, 0.87], [0.92, 0.925], [B.rocker, B.hw]] as const;

function bobtailBody(m: MeshBuilder): void {
  const { rear, front, hw, floor, rocker, waist, head, eave } = B;
  const len = front - rear, xc = (front + rear) / 2;
  const pitch = len / B.windows;
  m.scope("saloon", () => {
    m.scope("underframe", () => {
      for (const s of [-1, 1]) block(m, "underframe", B.tail + 0.12, B.dash - 0.12, B_GEAR.sole, 0.8, ...side(s, 0.58, 0.7));
      block(m, "timber", rear + 0.04, front - 0.04, 0.78, floor, -0.82, 0.82);
    });
    for (const s of [-1, 1]) {
      m.scope(s > 0 ? "right side" : "left side", () => {
        // the rocker panel: the company's name in a lined field
        curvedPanel(m, "yellow", s, rear, front, B_ROCKER);
        onSide(m, "dark", s, xc, B_ROCKER, rectTris(-len / 2 + 0.05, len / 2 - 0.05, 0.775, 0.785));
        onSide(m, "dark", s, xc, B_ROCKER, rectTris(-len / 2 + 0.05, len / 2 - 0.05, 1.0, 1.01));
        onSide(m, "dark", s, xc, B_ROCKER, word("MANCHESTER H.R.R.", 0, 0.815, 0.15, { width: 0.86, weight: 0.2, gap: 0.24 }), 0.012);
        block(m, "yellow", rear - 0.005, front + 0.005, rocker, rocker + 0.03, ...side(s, hw - 0.03, hw + 0.018));
        // the red panels: one under each end window, three joined between them with the car's number
        block(m, "yellow", rear, front, rocker, waist, ...side(s, hw - 0.04, hw));
        const [y0, y1] = [rocker + 0.07, waist - 0.07];
        const field = (a: number, b: number, r: number): void => {
          onSide(m, "dark", s, xc, hw, roundRect(a - 0.012, b + 0.012, y0 - 0.012, y1 + 0.012, r + 0.012), 0.002);
          onSide(m, "vermilion", s, xc, hw, roundRect(a, b, y0, y1, r), 0.005);
        };
        for (const e of [-1, 1]) field(e * 2 * pitch - pitch / 2 + 0.07, e * 2 * pitch + pitch / 2 - 0.07, 0.05);
        field(-1.5 * pitch + 0.05, 1.5 * pitch - 0.05, 0.02);
        for (const e of [-1, 1]) {
          onSide(m, "lining", s, xc, hw, rectTris(e * pitch / 2 - 0.008, e * pitch / 2 + 0.008, y0, y1), 0.009);
          // the scrollwork on the outer thirds
          onSide(m, "dark", s, xc, hw, discTris(e * pitch, (y0 + y1) / 2, 0.07, 10, 0.05), 0.009);
          for (const d of [-1, 1]) onSide(m, "dark", s, xc, hw, discTris(e * pitch + d * 0.12, (y0 + y1) / 2, 0.045, 8, 0.027), 0.009);
        }
        onSide(m, "dark", s, xc, hw, word("1", 0, y0 + 0.02, y1 - y0 - 0.04, { width: 0.8, weight: 0.22 }), 0.009);
        // the sill, the windows between their yellow pillars, each in an olive sash
        block(m, "yellow", rear - 0.01, front + 0.01, waist - 0.03, waist + 0.02, ...side(s, hw - 0.01, hw + 0.022));
        block(m, "glass", rear + 0.05, front - 0.05, waist, head, ...side(s, hw - 0.03, hw - 0.024));
        for (let i = 0; i <= B.windows; i++) {
          const x = rear + i * pitch;
          const [a, b] = i === 0 ? [x, x + 0.1] : i === B.windows ? [x - 0.1, x] : [x - 0.055, x + 0.055];
          block(m, "yellow", a, b, waist, head, ...side(s, hw - 0.04, hw));
        }
        block(m, "sash", rear + 0.05, front - 0.05, waist, waist + 0.09, ...side(s, hw - 0.024, hw - 0.016));
        block(m, "sash", rear + 0.05, front - 0.05, head - 0.045, head, ...side(s, hw - 0.024, hw - 0.016));
        // the letterboard with the car's route
        block(m, "yellow", rear, front, head, eave, ...side(s, hw - 0.04, hw));
        onSide(m, "dark", s, xc, hw, word("ELM ST. HOTELS DEPOT SQUARE", 0, head + 0.05, 0.1, { width: 0.82, weight: 0.19, gap: 0.24 }));
        onSide(m, "dark", s, xc, hw, rectTris(-len / 2 + 0.06, len / 2 - 0.06, head + 0.015, eave - 0.025, 0.008));
        // the longitudinal bench
        const y = floor + 0.42;
        block(m, "seatWood", rear + 0.06, front - 0.06, y - 0.05, y, ...side(s, 0.52, hw - 0.05));
        block(m, "varnish", rear + 0.06, front - 0.06, floor, y - 0.05, ...side(s, 0.52, 0.56));
        block(m, "seatWood", rear + 0.06, front - 0.06, y, waist + 0.2, ...side(s, hw - 0.09, hw - 0.05));
      });
    }
  });
  m.scope("front end", () => {
    const x = front;
    m.scope("bulkhead", () => {
      block(m, "vermilion", x - 0.04, x, rocker, waist, -hw + 0.042, hw - 0.042);
      block(m, "vermilion", x - 0.04, x, 0.8, rocker, -0.84, 0.84);
      for (const s of [-1, 1]) block(m, "yellow", x + 0.001, x + 0.005, 1.0, waist - 0.12, ...side(s, 0.4, 0.8));
      block(m, "glass", x - 0.03, x - 0.024, waist, head, -hw + 0.04, hw - 0.04);
      for (const [a, b] of [[-hw + 0.042, -0.84], [-0.4, -0.28], [0.28, 0.4], [0.84, hw - 0.042]] as const) block(m, "vermilion", x - 0.045, x + 0.01, waist, head, a, b);
      block(m, "yellow", x - 0.048, x + 0.014, waist - 0.05, waist + 0.01, -hw + 0.045, hw - 0.045);
      block(m, "vermilion", x - 0.04, x, head, eave - 0.012, -hw + 0.042, hw - 0.042);
      plateX(m, "yellow", x, archOutline(hw, eave - 0.01, eave, 0.1), 0.04);
    });
    m.scope("fare box", () => {
      // inside, on the bulkhead beside the middle window: a box with a glass front on a bracket
      const zc = 0.55;
      block(m, "dark", x - 0.2, x - 0.045, 1.25, 1.62, zc - 0.13, zc + 0.13);
      block(m, "glass", x - 0.205, x - 0.2, 1.32, 1.56, zc - 0.1, zc + 0.1);
      block(m, "brass", x - 0.21, x - 0.045, 1.62, 1.65, zc - 0.14, zc + 0.14);
      block(m, "brass", x - 0.17, x - 0.06, 1.65, 1.68, zc - 0.03, zc + 0.03);
      block(m, "iron", x - 0.16, x - 0.045, 1.18, 1.25, zc - 0.04, zc + 0.04);
    });
    m.scope("platform", () => {
      const ring = ccw([...offsetPlan(B_DASH, -0.02)]);
      m.prism("timber", ring, 0.78, floor);
      m.cap("timber", ring, 0.78, false);
      block(m, "underframe", B.dash - 0.24, B.dash - 0.14, 0.66, 0.78, -0.7, 0.7);
      drawHook(m, B.dash - 0.14, B.dash + 0.12, 0.72);
    });
    m.scope("dash", () => {
      wall(m, "yellow", B_DASH, 0.7, 1.48, 0.03);
      wall(m, "dark", B_DASH, 1.48, 1.505, 0.045, 0.008);
      strip(m, "dark", B_DASH, -1.35, 1.35, 0.76, 0.768);
      strip(m, "dark", B_DASH, -1.35, 1.35, 1.43, 1.438);
      // the iron rail the reins are laid over
      const rail = offsetPlan(B_DASH, -0.02).map(([px, z]) => [px, 1.6, z] as Vec3);
      rods(m, "iron", rail, 0.014, 5);
      for (const k of [0, 3, 7, 11, rail.length - 1]) if (k < rail.length) m.rod("iron", [rail[k]![0], 1.5, rail[k]![2]], rail[k]!, 0.012, 4);
    });
    brakeStaff(m, B.dash - 0.12, 0.5, floor, 1.8);
  });
  m.scope("rear end", () => {
    const x = rear;
    m.scope("bulkhead", () => {
      for (const s of [-1, 1]) {
        block(m, "vermilion", x, x + 0.04, rocker, waist, ...side(s, 0.32, hw - 0.042));
        block(m, "vermilion", x, x + 0.04, 0.8, rocker, ...side(s, 0.32, 0.84));
        block(m, "yellow", x - 0.005, x - 0.001, 1.0, waist - 0.12, ...side(s, 0.44, 0.82));
        block(m, "glass", x + 0.024, x + 0.03, waist, head, ...side(s, 0.4, 0.88));
        block(m, "vermilion", x - 0.01, x + 0.045, waist, head, ...side(s, 0.84, hw - 0.042));
        block(m, "vermilion", x - 0.01, x + 0.045, waist, head, ...side(s, 0.3, 0.42));
        block(m, "yellow", x - 0.014, x + 0.048, waist - 0.05, waist + 0.01, ...side(s, 0.33, hw - 0.045));
        m.rod("brass", [x - 0.05, 0.9, s * 0.42], [x - 0.05, 1.95, s * 0.42], 0.014, 5);
      }
      block(m, "yellow", x, x + 0.04, head, eave, -hw + 0.042, hw - 0.042);
      plateX(m, "yellow", x + 0.04, archOutline(hw, eave - 0.01, eave, 0.1), 0.04);
      m.scope("door", () => {
        block(m, "varnish", x, x + 0.02, floor, head, -0.3, 0.3);
        block(m, "glass", x - 0.004, x, 1.36, 1.92, -0.22, 0.22);
        block(m, "brass", x - 0.04, x, 1.3, 1.34, -0.26, -0.2);
      });
    });
    m.scope("platform", () => m.turned(0, () => {
      // the low dash, a step each side between it and the body
      const p = offsetPlan(B_TAIL, -0.02), xb = -rear + 0.003;
      const ring = ccw([[xb, -0.78], [p[0]![0], -0.78], ...p.slice(1, -1), [p[0]![0], 0.78], [xb, 0.78]]);
      m.prism("timber", ring, 0.78, floor);
      m.cap("timber", ring, 0.78, false);
      wall(m, "yellow", B_TAIL, 0.74, 1.42, 0.03);
      wall(m, "dark", B_TAIL, 1.42, 1.445, 0.045, 0.008);
      // its dark field within a yellow border
      const run = B_TAIL.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - B_TAIL[i]![0], q[1] - B_TAIL[i]![1]), 0) / 2;
      strip(m, "dark", B_TAIL, -run + 0.04, run - 0.04, 0.81, 1.37);
      for (const s of [-1, 1]) {
        block(m, "iron", xb + 0.02, xb + 0.34, 0.45, 0.48, ...side(s, 0.74, 1.0));
        for (const d of [0.05, 0.31]) m.rod("iron", [xb + d, 0.47, s * 0.87], [xb + d, 0.78, s * 0.72], 0.015, 4);
        // the post at the platform's edge up to the bonnet
        m.rod("iron", [-B.tail - 0.26, floor, s * 0.83], [-B.tail - 0.26, eave, s * 0.83], 0.014, 5);
      }
    }));
  });
}

function bobtailRoof(m: MeshBuilder): void {
  const { hw, eave } = B;
  m.scope("roof", () => {
    roofShell(m, "canvas", "yellow", [
      { x: B.tail - 0.01, bow: -0.2, eave: eave - 0.02, rise: 0.02 }, { x: B.tail + 0.2, bow: -0.12, eave, rise: 0.08 }, { x: B.rear + 0.1, eave, rise: 0.14 },
      { x: B.front - 0.1, eave, rise: 0.14 }, { x: 2.0, bow: 0.12, eave, rise: 0.08 }, { x: 2.27, bow: 0.24, eave: eave - 0.02, rise: 0.02 },
    ], hw + 0.06, 0.03, 10, 3);
    for (const s of [-1, 1]) block(m, "yellow", B.rear + 0.1, B.front - 0.1, eave - 0.03, eave + 0.012, ...side(s, hw + 0.005, hw + 0.03));
    // the short deck roof, its long ogee hoods running out over the ends
    const cw = 0.42, base = eave + 0.14 * (1 - (cw / (hw + 0.06)) ** 2) + 0.02, h = 0.185, xc = (B.rear + B.front) / 2;
    m.scope("deck", () => {
      deckRoof(m, { x0: xc - 0.88, x1: xc + 0.88, cw, base, h, lights: 5, wall: "dark", roof: "canvas", over: 0 });
      for (const e of [-1, 1]) hood(m, "canvas", e, xc + e * 0.88, 0.85, cw, base, h);
    });
  });
}

function bobtailLod(m: MeshBuilder): void {
  const top = B.eave + 0.15;
  lodBlock(m, B.rear, B.front, 0.74, B.rocker + 0.05, -B.hw, B.hw, { side: "yellow", top: false });
  lodBlock(m, B.rear, B.front, B.rocker + 0.05, B.waist - 0.05, -B.hw, B.hw, { side: "vermilion", top: false });
  lodBlock(m, B.rear, B.front, B.waist - 0.05, B.eave, -B.hw, B.hw, { side: "yellow", top: false });
  lodBlock(m, B.front, B.dash, 0.7, 1.5, -B.hw + 0.05, B.hw - 0.05, { side: "yellow", top: "timber" });
  lodBlock(m, B.tail, B.rear, 0.74, 1.44, -0.82, 0.82, { side: "yellow", top: "timber" });
  lodRoofBox(m, "canvas", B.tail, B.dash, B.hw + 0.05, 0.6, B.eave, top);
  lodPolygon(m, "canvas", [[B.tail, B.eave, -B.hw], [B.dash, B.eave, -B.hw], [B.dash, B.eave, B.hw], [B.tail, B.eave, B.hw]], [0, -1, 0]);
  lodRoofBox(m, "dark", -0.95, 0.85, 0.42, 0.42, top - 0.02, top + 0.18);
  lodBlock(m, -1.1, 1.0, 0.0, 0.74, -0.8, 0.8, { side: "bogie", top: false });
}

const BOBTAIL: AnimalVehicleSpec = {
  id: "veh-animal-tram-bobtail",
  title: "Bobtail Horsecar",
  kind: "tram",
  catalog: HORSECAR_CATALOG,
  palette: PALETTE_BOBTAIL,
  weight: 1.6,
  maxspeed: 12,
  hitch: [B.dash + 0.12, 0.69, 0],
  reins: [B.dash - 0.02, 1.6, 0],
  body: (m) => {
    bobtailBody(m);
    bobtailRoof(m);
    m.scope("running gear", () => truckGear(m, B_GEAR));
  },
  rolling: [{ nodes: ["wheelset-1", "wheelset-2"], diameter: 2 * B_GEAR.r }],
  lod: bobtailLod,
  references: "animal-tram-bobtail",
};

export const animalTramBobtail = (p?: ParamValues) => buildAnimalVehicle(BOBTAIL, p);
export const animalTramBobtailLod = (p?: ParamValues) => buildAnimalVehicleLod(BOBTAIL, p);

/** The animal-drawn trams. */
export const ANIMAL_TRAMS: readonly ProceduralDesign[] = [
  animalVehicleDesign(DOUBLE_DECK, { build: animalTramDoubleDeck, buildLod: animalTramDoubleDeckLod }),
  animalVehicleDesign(CLOSED, { build: animalTramClosed, buildLod: animalTramClosedLod }),
  animalVehicleDesign(TOASTRACK, { build: animalTramToastrack, buildLod: animalTramToastrackLod }),
  animalVehicleDesign(BOBTAIL, { build: animalTramBobtail, buildLod: animalTramBobtailLod }),
];
