// The American truck: a red long-nose conventional 6x4 tractor of the Peterbilt 379 type with a high-roof
// sleeper (its cab in americanTruckCab.ts) and a 53 ft dry van (docs/models/vehicles.md). Two parts, "truck"
// and "trailer", divided at the king pin (PIVOT), which the trailer's node turns about.
//
// Metres, +X forward, +Z right. The tractor is drawn from its front axle (X), the trailer in the model's own x.
// Measured on assets/american-truck/ (SOURCES.md; the cameras in americanTruckCab.ts):
// - drive axles 5.68 and 7.0 m behind the front one (52 in spread); chrome guards 1.1 m high dipping
//   between them; tank x -2.3 to -3.95, 0.34 to 1.0 m; step box -1.05 to -1.9, 0.43 to 0.8 m, its lower
//   tread standing out; tail beam 0.83 to 0.97 m with three round lamps a side, long flaps;
// - van (53 ft, 16.15 m, 13 ft 6 in): panels 1.23 m wide between riveted joints, rounded front posts, rails
//   of 0.17 and 0.125 m, landing gear with cross braces, tandem 49 in; two doors with a lock rod each beside
//   the joint, five hinges a side, two round lamps a side in the sill, the rear guard 0.5 m up.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { ParamValues } from "./design.ts";
import type { Vec3 } from "./meshCore.ts";
import { across, batten, box, fan, SLEEPER_BACK, strip, truckCab, X } from "./americanTruckCab.ts";
import { lodPanels, lodSweep } from "./lodClassic.ts";
import { fitLod, LOD_GLASS, lodBlock, lodPolygon, lodWheel, type LodPart } from "./lodKit.ts";
import { rollWheels } from "./rolling.ts";
import { arc, block, plate, side, steeredWheels } from "./vehicleParts.ts";

type P2 = [number, number];

// Chrome is only mildly metallic: the game and the site light models without an
// environment map, so a fully metallic surface would render nearly black.
const PALETTE: Record<string, MaterialSpec> = {
  paint: { color: "#a31c2b", metallic: 0.2, roughness: 0.35 },
  paintDark: { color: "#4f0f17", roughness: 0.6 },
  chrome: { color: "#d9dee4", metallic: 0.45, roughness: 0.25 },
  steel: { color: "#9ea5ad", metallic: 0.35, roughness: 0.4 },
  perforated: { color: "#a4aab1", metallic: 0.3, roughness: 0.6 },
  mesh: { color: "#33363a", roughness: 0.8 },
  darkMetal: { color: "#2e3136" },
  seam: { color: "#17181a", roughness: 0.8 },
  rubber: { color: "#1c1c1e", roughness: 0.95 },
  grease: { color: "#3a3a3a", roughness: 0.6 },
  glass: { color: "#26323f", metallic: 0.2, roughness: 0.15, glass: true },
  lens: { color: "#e9edf0", roughness: 0.2 },
  lampHead: { color: "#f3f5f6", roughness: 0.2, lamp: { role: "head" } },
  lampAmber: { color: "#ff9a2e", roughness: 0.3, lamp: { role: "indicator" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
  // roof and side marker lamps: amber, but never blinking
  marker: { color: "#ff9a2e", roughness: 0.3 },
  reflector: { color: "#c2352b", roughness: 0.4 },
  plate: { color: "#eceef0", roughness: 0.4 },
  aluminum: { color: "#d9dde2", metallic: 0.25, roughness: 0.45 },
  aluminumDark: { color: "#b3bac2", metallic: 0.25, roughness: 0.45 },
  wheelWhite: { color: "#dcdcd6", roughness: 0.5 },
};

const WHEEL_R = 0.52;
/** The axle height: a tyre is a 16-gon with a flat side, not a vertex, on the road. */
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / 16);
/** The drive axles, behind the front one. */
const DRIVE: P2 = [-7.0, -5.68];
/** The rotation point: the king pin, on the fifth wheel's top, on the centre line. */
const PIVOT: Vec3 = [1.05, 1.18, 0];
const FRAME_TOP = 1.0;
/** The steered front wheels' tyres, and a twin pair's inner and outer ones, either side of the centre line. */
const FRONT_TYRE: P2 = [0.86, 1.16];
const TWIN: [P2, P2] = [[0.56, 0.84], [0.9, 1.18]];

// --- the wheels -------------------------------------------------------------------------------

/** Surfaces of revolution about the axle at x: rows of [out from the inner face, radius, material], row i's filling i-1 to i. */
function lathe(m: MeshBuilder, x: number, zi: number, s: number, rows: ReadonlyArray<readonly [number, number, string]>, n: number): void {
  const P = (d: number, r: number, a: number): Vec3 => [x + r * Math.cos(a), AXLE_Y + r * Math.sin(a), zi + s * d];
  for (let i = 1; i < rows.length; i++) {
    const [d0, r0] = rows[i - 1]!;
    const [d1, r1, mat] = rows[i]!;
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const h = (a + b) / 2;
      const out: Vec3 = [(d1 - d0) * Math.cos(h), (d1 - d0) * Math.sin(h), s * (r0 - r1)];
      if (r0 > 0) m.facets(mat, [P(d0, r0, a), P(d0, r0, b), P(d1, r1, b)], out);
      if (r1 > 0) m.facets(mat, [P(d0, r0, a), P(d1, r1, b), P(d1, r1, a)], out);
    }
  }
}

type WheelKind = "steer" | "drive" | "trailer";
/**
 * A wheel at x between z0 and z1: the tyre and, as a rolling part (`spin`), its rim. The steered one bulges
 * out in polished metal with ten hand holes and ten nuts round its cap; a drive wheel's outer twin is a deep polished
 * dish, a trailer's a deep white one, the hub standing in it. An inner twin (no `spin`) is a plain tyre.
 */
function wheel(m: MeshBuilder, x: number, z0: number, z1: number, s: number, spin: string | null, kind: WheelKind): void {
  const W = z1 - z0;
  const zi = s > 0 ? z0 : z1;
  const r = WHEEL_R;
  if (spin === null) {
    lathe(m, x, zi, s, [[0, 0, "rubber"], [0, r, "rubber"], [W, r, "rubber"], [W, 0, "rubber"]], 16);
    return;
  }
  if (kind === "steer") lathe(m, x, zi, s, [[0, 0, "rubber"], [0, r, "rubber"], [W - 0.035, r, "rubber"], [W, r * 0.93, "rubber"], [W - 0.004, 0.3, "rubber"]], 16);
  else lathe(m, x, zi, s, [[0, 0, "rubber"], [0, r, "rubber"], [W - 0.01, r, "rubber"], [W - 0.004, 0.3, "rubber"]], 16);
  const A = (rad: number, a: number, d: number): Vec3 => [x + rad * Math.cos(a), AXLE_Y + rad * Math.sin(a), zi + s * d];
  m.spin(spin, [x, AXLE_Y, (z0 + z1) / 2], () => {
    const rim = kind === "trailer" ? "wheelWhite" : "chrome";
    const rows: Array<readonly [number, number, string]> = kind === "steer"
      ? [[W - 0.008, 0.31, rim], [W + 0.006, 0.298, rim], [W - 0.03, 0.272, rim], [W + 0.004, 0.205, rim], [W + 0.014, 0.18, rim], [W + 0.014, 0.1, "steel"], [W + 0.065, 0.085, rim], [W + 0.075, 0, rim]]
      : kind === "drive"
        ? [[W - 0.008, 0.318, rim], [W + 0.004, 0.298, rim], [W - 0.17, 0.26, "steel"], [W - 0.15, 0.115, rim], [W - 0.03, 0.1, "steel"], [W - 0.02, 0, rim]]
        : [[W - 0.008, 0.318, rim], [W + 0.002, 0.298, rim], [W - 0.16, 0.255, "aluminumDark"], [W - 0.145, 0.115, rim], [W - 0.05, 0.085, "steel"], [W - 0.045, 0, "darkMetal"]];
    lathe(m, x, zi, s, rows, 12);
    /** The dish between radii r0 and r1 at depths d0 and d1, where its holes are. */
    const [r0, d0, r1, d1, holes, half] = kind === "steer" ? [0.268, W - 0.028, 0.209, W + 0.002, 10, 0.17] : kind === "drive" ? [0.25, W - 0.168, 0.19, W - 0.161, 10, 0.17] : [0.24, W - 0.158, 0.175, W - 0.151, 5, 0.2];
    for (let i = 0; i < holes; i++) {
      const a = ((i + 0.5) * 2 * Math.PI) / holes;
      const rm = (r0 + r1) / 2;
      const dm = (d0 + d1) / 2 + 0.004;
      const ring = [A(r0, a - half * 0.5, d0 + 0.004), A(r0, a + half * 0.5, d0 + 0.004), A(rm, a + half, dm), A(r1, a + half * 0.5, d1 + 0.004), A(r1, a - half * 0.5, d1 + 0.004), A(rm, a - half, dm)];
      fan(m, "seam", ring, [0, 0, s]);
    }
    // the nuts round the hub (a trailer's are lost in its dish)
    if (kind === "trailer") return;
    const dn = kind === "steer" ? W + 0.014 : W - 0.153;
    const h = kind === "steer" ? 0.04 : 0.03;
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const [cx, cy] = [x + 0.143 * Math.cos(a), AXLE_Y + 0.143 * Math.sin(a)];
      const foot = Array.from({ length: 3 }, (_, j): Vec3 => {
        const f = a + (j * 2 * Math.PI) / 3;
        return [cx + 0.02 * Math.cos(f), cy + 0.02 * Math.sin(f), zi + s * (dn - 0.004)];
      });
      for (let j = 0; j < 3; j++) {
        const [p, q] = [foot[j]!, foot[(j + 1) % 3]!];
        m.facets("steel", [p, q, [cx, cy, zi + s * (dn + h)]], [(p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy, s * 0.01]);
      }
    }
  });
}
/** A twin pair on side s: the inner tyre plain, the outer one rolling as `wheel-rear-<nth>-<side>`. */
function twins(m: MeshBuilder, x: number, s: number, nth: number, kind: WheelKind): void {
  m.scope(s > 0 ? "right duals" : "left duals", () => {
    wheel(m, x, ...side(s, TWIN[0][0], TWIN[0][1]), s, null, kind);
    wheel(m, x, ...side(s, TWIN[1][0], TWIN[1][1]), s, `wheel-rear-${nth}-${s < 0 ? "left" : "right"}`, kind);
  });
}

// --- the tractor ------------------------------------------------------------------------------

/** A cylinder along x between the drawn x0 and x1, its ends eased by `e`. */
function drum(m: MeshBuilder, mat: string, x0: number, x1: number, y: number, z: number, r: number, n: number, e: number): void {
  const ring = (f: number): Ring => ngon(n, r * f, Math.PI / n, z, y);
  m.sweep(mat, "x", ring(0.8), X(x0), ring(1), X(x0 + e), true);
  m.sweep(mat, "x", ring(1), X(x0 + e), ring(1), X(x1 - e), false);
  m.sweep(mat, "x", ring(1), X(x1 - e), ring(0.8), X(x1), true);
}

/** A round lamp on a wall at x that looks back. */
function roundLamp(m: MeshBuilder, mat: string, x: number, y: number, z: number): void {
  const lens = ngon(8, 0.052, Math.PI / 8, z, y);
  fan(m, mat, lens.map(([a, b]): Vec3 => [x - 0.022, b, a]), [-1, 0, 0]);
  m.sweep(mat, "x", lens, x - 0.022, ngon(8, 0.058, Math.PI / 8, z, y), x, false);
}

function chassis(m: MeshBuilder): void {
  const END = -7.72;
  m.scope("chassis", () => {
    m.scope("frame rails", () => {
      for (const s of [-1, 1]) {
        across(m, "darkMetal", s, END, 0.6, 0.72, FRAME_TOP, 0.37, 0.4);
        across(m, "darkMetal", s, END + 0.002, 0.598, 0.972, 0.998, 0.39, 0.47);
      }
    });
    m.scope("crossmembers", () => {
      for (const x of [-5.1, -6.34]) box(m, "darkMetal", x - 0.05, x + 0.05, 0.75, 0.96, -0.375, 0.375);
      box(m, "darkMetal", END - 0.03, END + 0.02, 0.7, 0.99, -0.48, 0.48);
      box(m, "steel", -5.0, -4.33, 1.002, 1.022, -0.5, 0.5); // the tread plate behind the sleeper
    });
    m.scope("fifth wheel", () => {
      const [x, y] = PIVOT;
      for (const s of [-1, 1]) block(m, "darkMetal", x - 0.3, x + 0.3, FRAME_TOP - 0.03, 1.1, ...side(s, 0.4, 0.48));
      block(m, "darkMetal", x - 0.5, x + 0.5, FRAME_TOP, 1.03, -0.46, 0.46);
      m.prism("grease", ngon(16, 0.47, Math.PI / 16, x, 0), 1.09, y);
      m.cap("grease", ngon(16, 0.47, Math.PI / 16, x, 0), 1.09, false);
      const ramp: Ring = [[x - 0.4, 1.1], [x - 0.4, y - 0.005], [x - 0.68, 1.07], [x - 0.68, 1.04]];
      for (const s of [-1, 1]) m.sweep("grease", "z", ramp, s * 0.08, ramp, s * 0.34);
      block(m, "rubber", x - 0.45, x, y - 0.01, y + 0.01, -0.06, 0.06); // the slot the king pin rides in
    });
    m.scope("rear light bar", () => {
      const x = END - 0.03;
      for (const s of [-1, 1]) {
        across(m, "chrome", s, x - 0.03, x + 0.02, 0.82, 0.985, 0.485, 1.2);
        // two red lamps, the amber one outside
        for (let i = 0; i < 3; i++) roundLamp(m, i === 2 ? "lampAmber" : "lampRed", X(x - 0.028), 0.905, s * (0.66 + i * 0.18));
      }
      box(m, "plate", x - 0.012, x + 0.01, 0.77, 0.92, -0.15, 0.15);
    });
    m.scope("mudflaps", () => {
      for (const s of [-1, 1]) {
        across(m, "rubber", s, END - 0.045, END - 0.02, 0.17, 0.84, 0.56, 1.18);
        across(m, "steel", s, END - 0.052, END - 0.014, 0.18, 0.21, 0.58, 1.16);
      }
    });
    m.scope("springs", () => {
      for (const s of [-1, 1]) {
        across(m, "darkMetal", s, -0.68, 0.6, 0.62, 0.68, 0.39, 0.46);
        for (const x of DRIVE) {
          // the trailing arm and the air spring on it
          m.slab("darkMetal", [[X(x + 0.62), 0.72, s * 0.4], [X(x + 0.62), 0.62, s * 0.4], [X(x - 0.1), 0.4, s * 0.4], [X(x - 0.42), 0.4, s * 0.4], [X(x - 0.42), 0.47, s * 0.4], [X(x), 0.52, s * 0.4]], [0, 0, s * 0.09]);
          m.prism("rubber", ngon(6, 0.12, 0, X(x - 0.3), s * 0.44), 0.47, 0.73);
        }
      }
      m.rod("steel", [X(-0.85), 0.78, 0], [X(DRIVE[1] + 0.25), AXLE_Y + 0.03, 0], 0.055, 8);
      m.rod("steel", [X(DRIVE[1] - 0.2), AXLE_Y, 0], [X(DRIVE[0] + 0.25), AXLE_Y, 0], 0.045, 6);
    });
    m.scope("air lines", () => {
      const mats = ["lampAmber", "rubber", "reflector"];
      for (let i = 0; i < 3; i++) {
        const z = -0.16 + i * 0.16;
        const mat = i === 0 ? "steel" : mats[i]!;
        m.rod(mat, [X(SLEEPER_BACK), 1.62, z], [X(SLEEPER_BACK - 0.22), 1.36, z], 0.018, 4, false);
        m.rod(mat, [X(SLEEPER_BACK - 0.22), 1.37, z], [X(SLEEPER_BACK - 0.34), 1.02, z], 0.018, 4, false);
      }
    });
  });

  // the front wheels steer: each is its own part (americanTruck), only the beam is here
  m.scope("front axle", () => {
    const beam = ngon(8, 0.07, Math.PI / 8, X(0), AXLE_Y);
    m.sweep("darkMetal", "z", beam, -0.9, beam, 0.9, false);
  });
  DRIVE.forEach((x, i) => m.scope(`drive axle ${i + 1}`, () => {
    const beam = ngon(8, 0.09, Math.PI / 8, X(x), AXLE_Y);
    m.sweep("darkMetal", "z", beam, -0.9, beam, 0.9, false);
    const diff = (r: number): Ring => ngon(8, r, 0, X(x), AXLE_Y);
    for (const s of [-1, 1]) m.sweep("darkMetal", "z", diff(0.24), 0, diff(0.1), s * 0.26, false);
    m.rod("darkMetal", [X(x), AXLE_Y, 0], [X(x + 0.32), AXLE_Y + 0.02, 0], 0.13, 6);
    for (const s of [-1, 1]) twins(m, X(x), s, 2 - i, "drive");
  }));

  m.scope("fuel tanks", () => {
    for (const s of [-1, 1]) {
      drum(m, "chrome", -3.98, -2.36, 0.665, s * 0.85, 0.33, 16, 0.07);
      for (const x of [-3.62, -2.75]) {
        const strap = ngon(16, 0.337, Math.PI / 16, s * 0.85, 0.665);
        m.sweep("steel", "x", strap, X(x - 0.03), strap, X(x + 0.03), false);
      }
      m.prism("steel", ngon(8, 0.055, 0, X(-3.2), s * 1.02), 0.9, 0.975);
      // the battery box behind the tank, its straps
      across(m, "steel", s, -4.62, -4.14, 0.45, 0.98, 0.5, 1.1);
      for (const x of [-4.52, -4.24]) across(m, "chrome", s, x - 0.025, x + 0.025, 0.452, 0.99, 0.98, 1.112);
    }
  });

  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      // the tread-plate box, its lid and lock, the lower step standing out, the air tank over it
      across(m, "steel", s, -1.9, -1.05, 0.43, 0.77, 0.51, 1.09);
      across(m, "chrome", s, -1.915, -1.035, 0.765, 0.805, 0.5, 1.115);
      across(m, "chrome", s, -1.84, -1.11, 0.475, 0.735, 1.08, 1.1);
      batten(m, "seam", 2, s, s * 1.1, s * 1.108, X(-1.48), 0.02, 0.57, 0.63);
      across(m, "chrome", s, -2.12, -1.18, 0.39, 0.435, 0.95, 1.24);
      for (const y of [0.808, 0.438]) {
        const [z0, z1, x0, x1] = y > 0.5 ? [0.72, 1.08, -1.87, -1.08] : [1.115, 1.22, -2.09, -1.21];
        for (let i = 0; i < 3; i++) {
          const z = z0 + ((z1 - z0) * (i + 0.5)) / 3;
          const w = (z1 - z0) / 9;
          m.facets("perforated", [[X(x0), y, s * (z - w)], [X(x1), y, s * (z - w)], [X(x1), y, s * (z + w)], [X(x0), y, s * (z - w)], [X(x1), y, s * (z + w)], [X(x0), y, s * (z + w)]], [0, 1, 0]);
        }
      }
      m.rod("chrome", [X(-1.95), 0.885, s * 0.82], [X(-1.0), 0.885, s * 0.82], 0.078, 10);
    }
  });

  m.scope("rear fenders", () => {
    for (const s of [-1, 1]) {
      const D = Math.PI / 180;
      /** One guard over both wheels, its top dipping between them, `r` from the axles. */
      const line = (r: number): Ring => arc(X(DRIVE[1]), AXLE_Y, r, -8 * D, 128 * D, 6).concat(arc(X(DRIVE[0]), AXLE_Y, r, 52 * D, 176 * D, 5));
      const [o, i] = [line(0.605), line(0.58)];
      plate(m, "chrome", o, i, ...side(s, 0.53, 1.215));
      across(m, "darkMetal", s, -6.4, -6.28, 0.9, 0.95, 0.42, 1.0);
    }
  });
}

// --- the trailer: a 53 ft dry van ---------------------------------------------------------------

const TRAILER_FRONT = PIVOT[0] + 0.6; // the king pin sits 0.6 m behind the front
const TRAILER_REAR = TRAILER_FRONT - 16.15;
const TRAILER_FLOOR = 1.19; // a centimetre above the fifth wheel
const TRAILER_TOP = 4.11; // 13 ft 6 in
const TRAILER_AXLES: P2 = [TRAILER_REAR + 2.3, TRAILER_REAR + 1.05];
const RAIL_TOP = 1.36;
const ROOF_RAIL = 3.985;
/** The van's plan, `hw` wide, its front corners rounded, the sides ending at x0 behind. */
function vanPlan(x0: number, hw: number, front: number): Ring {
  const r = 0.17;
  const ring: Ring = [[x0, -hw]];
  for (let i = 0; i <= 4; i++) {
    const a = ((-90 + 22.5 * i) * Math.PI) / 180;
    ring.push([front - r + r * Math.cos(a), -hw + r + r * Math.sin(a)]);
  }
  for (let i = 0; i <= 4; i++) {
    const a = ((22.5 * i) * Math.PI) / 180;
    ring.push([front - r + r * Math.cos(a), hw - r + r * Math.sin(a)]);
  }
  ring.push([x0, hw]);
  return ring.reverse();
}

function van(m: MeshBuilder): void {
  const back = TRAILER_REAR + 0.1; // the body ends inside the rear frame
  m.scope("body", () => {
    m.prism("aluminum", vanPlan(back + 0.01, 1.285, TRAILER_FRONT - 0.015), 1.3, 4.05, false);
    for (const [y0, y1, mat] of [[TRAILER_FLOOR, RAIL_TOP, "aluminumDark"], [ROOF_RAIL, TRAILER_TOP, "aluminumDark"]] as Array<[number, number, string]>) {
      const ring = vanPlan(back, 1.3, TRAILER_FRONT);
      m.prism(mat, ring, y0, y1);
      m.cap(y0 < 2 ? "darkMetal" : mat, ring, y0, false);
    }
    // the polished corner posts
    const outer = vanPlan(back, 1.296, TRAILER_FRONT - 0.004);
    for (const from of [1, 6]) {
      const arcPts = outer.slice(from, from + 5);
      const at = (y: number): Vec3[] => arcPts.map(([x, z]): Vec3 => [x, y, z]);
      strip(m, "steel", at(RAIL_TOP), at(ROOF_RAIL), (p) => [TRAILER_FRONT - 0.6, p[1], p[2] * 0.6]);
    }
  });
  const sideFace = (mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void =>
    m.facets(mat, [[x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y0, s * z], [x1, y1, s * z], [x0, y1, s * z]], [0, 0, s]);
  m.scope("side posts", () => {
    // the joints of the panels, each with its strap and the line of its lap
    for (let i = 1; i < 13; i++) for (const s of [-1, 1]) {
      const x = back + (i * (TRAILER_FRONT - 0.18 - back)) / 13;
      batten(m, "aluminumDark", 2, s, s * 1.285, s * 1.293, x, 0.028, RAIL_TOP, ROOF_RAIL);
    }
  });
  m.scope("reflective tape", () => {
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
      const x = TRAILER_FRONT - 0.95 - i * 1.44;
      sideFace("reflector", s, x, x + 0.3, 1.285, 1.335, 1.303);
      sideFace("plate", s, x - 0.2, x, 1.285, 1.335, 1.303);
    }
  });
  m.scope("side markers", () => {
    for (const [x, mat] of [[TRAILER_FRONT - 0.4, "marker"], [(TRAILER_FRONT + TRAILER_REAR) / 2, "marker"], [TRAILER_REAR + 0.4, "reflector"]] as Array<[number, string]>) for (const s of [-1, 1]) {
      batten(m, mat, 2, s, s * 1.3, s * 1.318, x, 0.05, 1.205, 1.26);
      if (mat === "marker") batten(m, mat, 2, s, s * 1.3, s * 1.318, x, 0.04, 4.03, 4.075);
    }
  });
  m.scope("front wall", () => {
    const x = TRAILER_FRONT - 0.015;
    for (let i = 0; i < 7; i++) {
      const z = -0.93 + i * 0.31;
      batten(m, "aluminumDark", 0, 1, x, x + 0.008, z, 0.025, RAIL_TOP, ROOF_RAIL);
    }
    // the connections' box, the lamps over it
    block(m, "darkMetal", x - 0.01, x + 0.035, 1.62, 1.92, -0.14, 0.14);
    for (const z of [-0.07, 0.07]) batten(m, "reflector", 0, 1, x + 0.035, x + 0.055, z, 0.035, 1.72, 1.79);
    for (const s of [-1, 1]) batten(m, "marker", 0, 1, TRAILER_FRONT, TRAILER_FRONT + 0.012, s * 1.03, 0.05, 4.03, 4.075);
  });
}

function rear(m: MeshBuilder): void {
  const x0 = TRAILER_REAR;
  const x1 = x0 + 0.14;
  const SILL = 1.31;
  const HEAD = 3.955;
  m.scope("rear", () => {
    m.scope("frame", () => {
      for (const s of [-1, 1]) block(m, "aluminumDark", x0, x1, 1.0, TRAILER_TOP + 0.002, ...side(s, 1.2, 1.302));
      block(m, "aluminumDark", x0 + 0.002, x1, HEAD, TRAILER_TOP + 0.002, -1.2, 1.2);
      block(m, "aluminumDark", x0 + 0.002, x1, 1.03, SILL, -1.2, 1.2);
    });
    m.scope("doors", () => {
      for (const s of [-1, 1]) block(m, "aluminum", x0 + 0.028, x1 - 0.01, SILL, HEAD, ...side(s, 0.012, 1.2));
      block(m, "seam", x0 + 0.05, x1 - 0.012, SILL, HEAD, -0.012, 0.012);
      for (const s of [-1, 1]) for (const y of [1.45, 2.05, 2.65, 3.25, 3.82]) batten(m, "steel", 0, -1, x0 + 0.028, x0 - 0.014, s * 1.165, 0.105, y - 0.05, y + 0.05);
    });
    m.scope("lock bars", () => {
      for (const s of [-1, 1]) {
        const z = s * 0.13;
        m.rod("chrome", [x0 - 0.012, 1.13, z], [x0 - 0.012, 4.04, z], 0.019, 6);
        for (const y of [1.17, 1.6, 2.65, 4.0]) batten(m, "steel", 0, -1, x0 + 0.028, x0 - 0.036, z, 0.045, y - 0.03, y + 0.03);
        block(m, "chrome", x0 - 0.05, x0 - 0.03, 1.72, 1.76, ...side(s, 0.1, 0.62));
        block(m, "steel", x0 - 0.045, x0 + 0.03, 1.69, 1.79, ...side(s, 0.5, 0.58));
      }
    });
    m.scope("tail lights", () => {
      // two round red lamps a side in the sill, the three between the header's ends
      for (const s of [-1, 1]) for (const z of [1.08, 0.94]) roundLamp(m, "lampRed", x0 + 0.002, 1.16, s * z);
      for (const z of [-1.15, -0.2, 0, 0.2, 1.15]) batten(m, "lampRed", 0, -1, x0 + 0.002, x0 - 0.02, z, 0.05, 4.045, 4.085);
    });
    const tape = (mat: string, z0: number, z1: number, y0: number, y1: number, x: number): void =>
      m.facets(mat, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]], [-1, 0, 0]);
    m.scope("tape", () => {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const z = 0.24 + i * 0.2;
        tape(i % 2 ? "plate" : "reflector", ...side(s, z, z + 0.2), 1.335, 1.385, x0 + 0.025);
        const g = 0.02 + i * 0.29;
        tape(i % 2 ? "plate" : "reflector", ...side(s, g, g + 0.29), 0.52, 0.575, x0 + 0.017);
      }
    });
    m.scope("underride guard", () => {
      block(m, "aluminumDark", x0 + 0.02, x0 + 0.13, 0.49, 0.605, -1.22, 1.22);
      for (const s of [-1, 1]) {
        block(m, "aluminumDark", x0 + 0.03, x0 + 0.12, 0.6, 1.04, ...side(s, 0.44, 0.56));
        block(m, "aluminumDark", x0 + 0.04, x0 + 0.1, 0.6, 1.01, ...side(s, 1.14, 1.2));
        block(m, "rubber", x0 - 0.02, x0 + 0.03, 1.04, 1.24, ...side(s, 0.66, 0.78));
      }
      block(m, "aluminumDark", x0 + 0.05, x0 + 0.1, 0.8, 0.84, 0.555, 1.145); // the step on the right
      block(m, "plate", x0 - 0.012, x0 + 0.01, 1.08, 1.23, -0.15, 0.15);
    });
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("king pin", () => m.prism("steel", ngon(8, 0.045, 0, PIVOT[0], 0), 1.11, 1.195));
  m.scope("floor beams", () => {
    // outside the circle the tractor's tail sweeps about the king pin
    for (let i = 0; i < 7; i++) {
      const x = -0.95 - i * 1.4;
      block(m, "darkMetal", x - 0.035, x + 0.035, 1.09, TRAILER_FLOOR - 0.001, -1.24, 1.24);
    }
  });
  m.scope("landing gear", () => {
    const x = -1.65;
    for (const s of [-1, 1]) {
      block(m, "darkMetal", x - 0.075, x + 0.075, 0.5, 1.13, ...side(s, 0.86, 1.01));
      block(m, "steel", x - 0.055, x + 0.055, 0.2, 0.52, ...side(s, 0.88, 0.99));
      block(m, "darkMetal", x - 0.13, x + 0.13, 0.14, 0.2, ...side(s, 0.81, 1.06));
      block(m, "darkMetal", x - 0.16, x + 0.16, 1.0, 1.1, ...side(s, 0.83, 1.04));
      // the stay behind, the braces across
      m.rod("darkMetal", [x, 0.62, s * 0.935], [x - 0.75, 1.1, s * 0.6], 0.032, 5, false);
      m.rod("darkMetal", [x, 1.02, s * 0.88], [x, 0.66, 0], 0.028, 5, false);
    }
    m.rod("darkMetal", [x, 0.62, -0.88], [x, 0.62, 0.88], 0.032, 5, false);
    m.rod("steel", [x, 0.98, 1.0], [x, 0.98, 1.2], 0.018, 5);
    m.rod("steel", [x, 0.99, 1.19], [x, 0.68, 1.19], 0.016, 5);
  });
  m.scope("slider", () => {
    const [front, back] = TRAILER_AXLES;
    const mid = (front + back) / 2;
    for (const s of [-1, 1]) {
      // the rails under the floor, the bogie's own frame pinned below them
      block(m, "darkMetal", TRAILER_REAR + 0.16, front + 2.6, 1.04, TRAILER_FLOOR - 0.002, ...side(s, 0.4, 0.5));
      block(m, "darkMetal", back - 0.62, front + 0.72, 0.88, 1.042, ...side(s, 0.39, 0.53));
      // three hangers, a leaf spring over each axle, its radius rod
      for (const x of [back - 0.6, mid, front + 0.6]) m.slab("darkMetal", [[x - 0.13, 0.89, s * 0.4], [x + 0.13, 0.89, s * 0.4], [x + 0.06, 0.6, s * 0.4], [x - 0.06, 0.6, s * 0.4]], [0, 0, s * 0.11]);
      for (const x of TRAILER_AXLES) {
        m.slab("darkMetal", [[x - 0.56, 0.68, s * 0.42], [x - 0.15, 0.58, s * 0.42], [x + 0.15, 0.58, s * 0.42], [x + 0.56, 0.68, s * 0.42], [x + 0.56, 0.72, s * 0.42], [x - 0.56, 0.72, s * 0.42]], [0, 0, s * 0.08]);
      }
    }
    for (const x of [back - 0.5, mid, front + 0.55]) block(m, "darkMetal", x - 0.05, x + 0.05, 0.9, 1.02, -0.395, 0.395);
    m.rod("darkMetal", [mid - 0.32, 0.8, 0], [mid + 0.32, 0.8, 0], 0.13, 10);
  });
  TRAILER_AXLES.forEach((x, i) => m.scope(`axle ${i + 1}`, () => {
    const beam = ngon(8, 0.065, Math.PI / 8, x, AXLE_Y);
    m.sweep("darkMetal", "z", beam, -0.9, beam, 0.9, false);
    for (const s of [-1, 1]) twins(m, x, s, 3 + i, "trailer");
  }));
  m.scope("mudflaps", () => {
    const x = TRAILER_AXLES[1] - 0.7;
    for (const s of [-1, 1]) block(m, "rubber", x - 0.025, x, 0.18, 1.1, ...side(s, 0.56, 1.2));
  });
}

/** The American truck: the tractor and its van about the king pin, two steered wheels, every outer wheel rolling. */
export function americanTruck(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.part("truck", [0, 0, 0], () => {
    truckCab(m);
    chassis(m);
  });
  const nodes = steeredWheels(m, "truck", X(0), AXLE_Y, (s, z0, z1) => wheel(m, X(0), z0, z1, s, `wheel-front-${s < 0 ? "left" : "right"}-spin`, "steer"), FRONT_TYRE);
  m.part("trailer", PIVOT, () => {
    van(m);
    rear(m);
    underframe(m);
  });
  m.rig = {
    steer: {
      // the tractor turns about the middle of its tandem
      axles: [{ nodes, wheelbase: -(DRIVE[0] + DRIVE[1]) / 2 }],
      maxAngleDeg: 40,
      track: FRONT_TYRE[0] + FRONT_TYRE[1],
    },
    sections: [{ node: "truck", pivot: [0, 0, 0] }, { node: "trailer", pivot: PIVOT }],
    maxBendDeg: 75,
  };
  const spins = ["wheel-front-left-spin", "wheel-front-right-spin"];
  for (const n of [1, 2, 3, 4]) spins.push(`wheel-rear-${n}-left`, `wheel-rear-${n}-right`);
  rollWheels(m, spins, 2 * WHEEL_R);
  return m;
}

// --- the low level of detail ----------------------------------------------------------------------

/** The LOD's tyres: a dark material whose name the LOD rules allow (rubber is a detail material). */
const LOD_PALETTE: Record<string, MaterialSpec> = { ...PALETTE, tread: { color: "#1c1c1e", roughness: 0.95 } };

/**
 * The American truck for distant views (lodClassic.ts helpers on the shared kit): two sections like the
 * full rig. The tractor: frame, the long hood, the chrome shell and bumper, the fenders, the cab with its
 * screen and windows, the sleeper under the high roof falling to the cab, the stacks (their outer and
 * forward faces) and tanks (optional), its wheels; the trailer: the van between its rails, its wheels and
 * the landing gear (optional). Static wheels, the front ones straight.
 */
export function americanTruckLod(_params?: ParamValues, budget = 200): MeshBuilder {
  const at = (r: Ring): Ring => r.map(([x, y]): P2 => [X(x), y]);
  const cab = at([[-2.46, 1.0], [-0.95, 1.0], [-0.95, 1.95], [-1.15, 1.99], [-1.33, 2.5], [-1.6, 2.77], [-2.46, 2.77]]);
  const box = at([[SLEEPER_BACK, 1.0], [-2.46, 1.0], [-2.46, 2.8], [-2.8, 3.08], [SLEEPER_BACK, 3.08]]);
  const roof = at([[SLEEPER_BACK, 3.0], [-2.46, 2.76], [-1.52, 2.76], [-1.76, 3.08], [-2.45, 3.42], [SLEEPER_BACK, 3.84]]);
  const hood: Ring = [[-0.7, 1.0], [0.7, 1.0], [0.68, 1.86], [0.56, 1.93], [-0.56, 1.93], [-0.68, 1.86]];
  const fender = at([[-0.68, 0.6], [-0.4, 1.2], [0.35, 1.24], [0.7, 0.8]]);
  const R = 0.56;
  const tractor: LodPart[] = [
    { draw: (m) => m.scope("frame rails", () => lodBlock(m, X(-7.72), X(-0.9), 0.72, 1.05, -0.48, 0.48, { side: "darkMetal", end: false, top: "darkMetal" })) },
    { draw: (m) => m.scope("hood", () => lodSweep(m, "x", hood, X(-0.95), X(0.62), "paint", null, true)) },
    { draw: (m) => m.scope("grille", () => {
      lodBlock(m, X(0.62), X(0.76), 0.78, 1.9, -0.625, 0.625, { side: "chrome", end: false, top: "chrome" });
      lodPolygon(m, "chrome", [[X(0.76), 0.78, -0.625], [X(0.76), 0.78, 0.625], [X(0.76), 1.9, 0.625], [X(0.76), 1.9, -0.625]], [1, 0, 0]);
      lodPolygon(m, "mesh", [[X(0.775), 0.86, -0.5], [X(0.775), 0.86, 0.5], [X(0.775), 1.74, 0.5], [X(0.775), 1.74, -0.5]], [1, 0, 0]);
    }) },
    { draw: (m) => m.scope("bumper", () => lodBlock(m, X(0.57), X(0.75), 0.36, 0.76, -1.22, 1.22, { side: "chrome" })) },
    { draw: (m) => m.scope("front fenders", () => { for (const s of [-1, 1]) lodSweep(m, "z", fender, ...side(s, 0.6, 1.23), "paint", s > 0 ? [null, "paint"] : ["paint", null], true); }) },
    { draw: (m) => m.scope("cab", () => {
      // the raked edge is the windscreen
      lodSweep(m, "z", cab, -0.87, 0.87, (x, y) => {
        if (x < X(-1.9) || (x > X(-1.0) && y < 1.6)) return null; // its back and roof under the sleeper's, its foot behind the hood
        return x > X(-1.4) && y > 2.1 && y < 2.5 ? LOD_GLASS : "paint";
      }, "paint", true);
      lodPanels(m, LOD_GLASS, [[X(-2.05), X(-1.45), 1.98, 2.42]], 0.885);
    }) },
    { draw: (m) => m.scope("sleeper", () => {
      lodSweep(m, "z", box, -1.165, 1.165, "paint", "paint", true);
      lodSweep(m, "z", roof, -0.9, 0.9, (_x, y) => (y < 2.9 ? null : "paint"), "paint");
    }) },
    // each stack as its outer and forward faces: a chrome post from afar
    { optional: 10, draw: (m) => m.scope("exhaust stacks", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = side(s, 0.95, 1.19);
        lodPolygon(m, "chrome", [[X(-2.45), 1.0, s * 1.19], [X(-2.2), 1.0, s * 1.19], [X(-2.24), 3.9, s * 1.19], [X(-2.42), 3.9, s * 1.19]], [0, 0, s]);
        lodPolygon(m, "chrome", [[X(-2.2), 1.0, z0], [X(-2.2), 1.0, z1], [X(-2.2), 3.9, z1], [X(-2.2), 3.9, z0]], [1, 0, 0]);
      }
    }) },
    { optional: 5, draw: (m) => m.scope("fuel tanks", () => { for (const s of [-1, 1]) lodBlock(m, X(-3.95), X(-1.05), 0.4, 0.98, ...side(s, 0.55, 1.15), { side: "chrome" }); }) },
    { draw: (m) => m.scope("wheels", () => {
      for (const s of [-1, 1]) {
        lodWheel(m, "tread", X(0), R, ...side(s, FRONT_TYRE[0], FRONT_TYRE[1]), 6, "lower");
        for (const x of DRIVE) lodWheel(m, "tread", X(x), R, ...side(s, 0.56, 1.18), 6, "lower");
      }
    }) },
  ];
  const trailer: LodPart[] = [
    { draw: (m) => m.scope("van", () => lodSweep(m, "x", [[-1.3, TRAILER_FLOOR], [1.3, TRAILER_FLOOR], [1.3, TRAILER_TOP], [-1.3, TRAILER_TOP]], TRAILER_REAR, TRAILER_FRONT,
      [[0, RAIL_TOP, "aluminumDark"], [RAIL_TOP, TRAILER_TOP, "aluminum"]], "aluminum", true)) },
    { draw: (m) => m.scope("wheels", () => { for (const s of [-1, 1]) for (const x of TRAILER_AXLES) lodWheel(m, "tread", x, R, ...side(s, 0.56, 1.18), 6, "lower"); }) },
    { optional: 8, draw: (m) => m.scope("landing gear", () => lodBlock(m, -1.72, -1.58, 0.14, TRAILER_FLOOR, -1.0, 1.0, { side: "darkMetal", top: false })) },
  ];
  return fitLod({
    palette: LOD_PALETTE,
    shells: [],
    parts: [...tractor.map((p) => ({ ...p, section: 0 })), ...trailer.map((p) => ({ ...p, section: 1 }))],
    sections: { pivots: [[0, 0, 0], PIVOT], joints: [], maxBendDeg: 75 },
  }, budget);
}

