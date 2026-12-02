// Skoda 36BB E'City 12 (docs/models/prague-fleet.md): the 12 m low-floor battery bus
// Skoda Electric (Plzen) has built since 2021 on the body of the Turkish Temsa Avenue
// Electron (not a Solaris), with the Temsa face; DPP Prague took 14 in 2021-2022, in
// the PID livery. The Skoda 36Tr T'City 12 is the trolleybus on the same body (poles
// and their base in a gap of the roof covers, a pole rack over the tail); DPP bought
// the prototype (fleet number 509) in 2024, now in the PID livery too.
//
// A refined world bus (worldBusKit.ts, `detail: true`) at the published size (cs.wikipedia
// "Skoda 36BB" and "Skoda 36Tr" infoboxes): 12.02 m long, 2.55 m wide, wheelbase 5.805 m,
// overhangs 2.757 / 3.433 m, 3.30 m high over the battery covers (36Tr 3.42 m over the
// poles' base). Doors, paint and heights measured with 1-D projective fits of the
// photographs in assets/skoda-36bb/ (DPP 3005, 3008 and 509) over the published axles.
// The id is stored in the game's saved maps: never rename it.

import type { MeshBuilder } from "../meshBuilder.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "../design.ts";
import { endBar, endLamp, endLettering, endShape, endSlab, sideSlab, type BusFrame } from "../busKit.ts";
import type { CityCtx } from "../cityBuses.ts";
import { block } from "../vehicleParts.ts";
import { worldBus, worldBusLod, type Band, type WorldBusSpec } from "../worldBusKit.ts";
import { g, lowFloor, type WorldBus } from "../worldBuses.ts";

export const SKODA36BB_PARAMS: readonly ParamSpec[] = [
  { name: "variant", title: "Variant", default: "bus", values: [{ value: "bus", title: "36BB" }, { value: "trolleybus", title: "36Tr" }] },
];

/** The published size: length, wheelbase from the front overhang. */
const E_LENGTH = 12.02;
const E_AXLES = [2.757, 8.562] as const;
/** The body's crown over the front dome (the roof covers stand above it), the eave. */
const E_HEIGHT = 2.98;
/** The three double doors on the right (photo 3005: projective fit over the axles). */
const E_DOORS: Array<[number, number]> = [[0.3, 1.55], [5.25, 6.6], [9.95, 11.2]];

/** PID: the silver lower body and roof covers, PID red, the black glazing band. */
const E_SILVER = "#d3d6d9";
const E_RED = "#e2141c";
const E_BLACK = "#16181b";

/** The black glazing band along the sides (photo 509 side-on: 1.13-2.82 m), the panes in it. */
const E_SILL = 1.13;
const E_GLASS: [number, number] = [1.2, 2.6];
/** PID's red blocks round the wheels, metres from the nose (both sides, photos 3005 and 3008). */
const E_BLOCKS: Array<[number, number]> = [[1.62, 3.9], [8.0, 9.9]];

/** The face (photo 3005 head-on, heights scaled between the windscreen's foot and the dome). */
const E_SCREEN_FOOT = 1.12;
const E_SIGN: [number, number] = [2.44, 2.7];
/** The windscreen's clear glass ends here; black over it to the dome. */
const E_SCREEN_HEAD = 2.28;

/** The roof covers: the batteries' (36BB) or the converter's (36Tr), their tops. */
const BATTERY_TOP = 3.3;
const TROLLEY_TOP = 3.1;
/** The trolley poles' hinge (photo 509 side-on), the lowered poles' rack over the tail. */
const POLE_AT = 6.15;

function sidePaint(): Band[] {
  const out: Band[] = [];
  for (const [u0, u1] of E_BLOCKS) out.push([u0, u1, 0.24, E_SILL + 0.01, "red"]);
  // the dark band along the sides only, from behind the nose's rounded corners: the face
  // draws its own black under the windscreen (extras)
  out.push([0.32, E_LENGTH - 0.28, E_SILL, E_HEIGHT - 0.14, "band"]);
  // the black dome over the cab, to behind the front door
  out.push([-1, 1.5, E_HEIGHT - 0.15, E_HEIGHT + 0.3, "band"]);
  return out;
}

export function skoda36bbSpec(p?: ParamValues): WorldBusSpec {
  const tr = resolveParams(SKODA36BB_PARAMS, p).variant === "trolleybus";
  const base = lowFloor({
    length: E_LENGTH, height: E_HEIGHT,
    axles: [{ at: E_AXLES[0] }, { at: E_AXLES[1], drive: true }],
    doors: E_DOORS,
    rake: 0.12,
    livery: { body: E_SILVER, red: E_RED, skirt: E_SILVER, band: E_BLACK, pod: E_SILVER, bumper: "#25272a", mesh: "#3a3d41", pict: "#1f5fb4" },
    ...(tr ? { trolley: POLE_AT } : {}),
  });
  const eave = base.eave;
  return {
    ...base,
    // the face's plan: corners rounded 0.42 m back and 0.3 m across (photos 3005, 3758)
    front: { ...base.front, from: E_SCREEN_FOOT - 0.02, chamfer: [0.42, 0.3] },
    rear: { ...base.rear, chamfer: [0.3, 0.16] },
    paint: sidePaint(),
    pane: { glass: E_GLASS, inset: 0.02, glassMat: "glassDark" },
    // the glazing from the cab's side window to the last bay (a blank panel over the tail's corner)
    windows: [[0.4, 10.95]],
    pitch: 1.3,
    // the deep windscreen, the black panel with the display over it up to the dome
    screen: { y0: E_SCREEN_FOOT, y1: eave - 0.04, half: 1.275 - 0.09, sign: E_SIGN },
    // the slit lamps' outer ends (their lower inner halves are the extras')
    lamps: { kind: "corner", y0: 0.8, y1: 0.91, w: 0.42 },
    grille: undefined,
    // the tail: the black glazed upper part with the rear window and its route number, lamps low
    back: { window: [1.86, eave - 0.14, 1.275 - 0.3], lamps: 0.42 },
    finish: { badge: { y: 0.77, r: 0.075 }, bumper: null, name: null, wipers: [[-1.05, 0.95, 4], [0.05, 0.95, 4]] },
    detail: true,
    extras: (c, s) => skoda36bbExtras(c, s, tr),
  };
}

/** Clips a convex (z, y) polygon to one side of the line `axis` = `at` (keep: +1 the larger side). */
function clip(pts: Array<[number, number]>, axis: 0 | 1, at: number, keep: 1 | -1): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const inside = (p: [number, number]): boolean => keep * (p[axis] - at) >= -1e-9;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) {
      const t = (at - a[axis]) / (b[axis] - a[axis]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/**
 * A convex (z, y) polygon on an end, cut along the plan's corners and the side outline's
 * kinks so that every piece lies on one flat piece of the end (busKit.ts endShape).
 */
function faceShape(m: MeshBuilder, mat: string, f: BusFrame, end: 1 | -1, pts: Array<[number, number]>, proud: number): void {
  const zs = pts.map(([z]) => z);
  const ys = pts.map(([, y]) => y);
  const [z0, z1, y0, y1] = [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)];
  const xs = (f.plan ?? []).map(([x]) => x);
  const tip = end > 0 ? Math.max(...xs) : Math.min(...xs);
  const cutZ = [...new Set((f.plan ?? []).filter(([x]) => Math.abs(x - tip) < 2).map(([, z]) => z))].filter((z) => z > z0 + 1e-6 && z < z1 - 1e-6).sort((a, b) => a - b);
  const cutY = [...new Set(f.side.map(([, y]) => y))].filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6).sort((a, b) => a - b);
  const bz = [z0, ...cutZ, z1];
  const by = [y0, ...cutY, y1];
  for (let i = 0; i + 1 < bz.length; i++) for (let j = 0; j + 1 < by.length; j++) {
    let piece = clip(clip(pts, 0, bz[i]!, 1), 0, bz[i + 1]!, -1);
    piece = clip(clip(piece, 1, by[j]!, 1), 1, by[j + 1]!, -1);
    if (piece.length >= 3) endShape(m, mat, f, end, piece, proud);
  }
}

/** The face: the black V under the windscreen, the slit lamps, PID's red half, the lettering. */
function face(c: CityCtx): void {
  const hw = c.hw;
  c.d.fit("36bb nose", c.nose, () => {
    const m = c.m();
    const f = c.frame;
    // the windscreen: the lit saloon behind its lower part, the black panel over its head round the display
    const sh = 1.275 - 0.09;
    endSlab(m, "glassLight", f, 1, -sh + 0.03, sh - 0.03, E_SCREEN_FOOT + 0.05, E_SCREEN_HEAD - 0.02, 0.023);
    endSlab(m, "band", f, 1, -sh + 0.01, sh - 0.01, E_SCREEN_HEAD, E_HEIGHT - 0.18, 0.024);
    // PID's red on the bus's left half: from the badge to 0.24 m short of the corner, up to the black
    faceShape(m, "red", f, 1, [[-0.02, 0.33], [-hw + 0.26, 0.33], [-hw + 0.26, 0.905], [-0.47, 0.875], [-0.02, 0.76]], 0.004);
    // the black under the windscreen, dipping in a V to the badge (convex pieces)
    for (const sd of [-1, 1]) {
      const top = E_SCREEN_FOOT - 0.03;
      faceShape(m, "band", f, 1, [[0, top], [0, 0.74], [sd * 0.47, 0.88], [sd * 0.47, top]], 0.007);
      faceShape(m, "band", f, 1, [[sd * 0.47, top], [sd * 0.47, 0.88], [sd * (hw - 0.06), 0.93], [sd * (hw - 0.06), top]], 0.007);
    }
    // the slit lamps' lower inner halves, sloping down to the middle under the V
    for (const sd of [-1, 1]) {
      const zo = sd * (hw - 0.43);
      const zi = sd * 0.56;
      faceShape(m, "frame", f, 1, [[zo, 0.79], [zo, 0.94], [zi, 0.73], [zi, 0.65]], 0.009);
      // the daytime LED dot and the small lens in it
      endLamp(m, "lampHead", f, 1, sd * 0.68, 0.73, 0.03, 0.02, undefined, 8);
      // the fog lamps low in the corners
      endLamp(m, "lampHead", f, 1, sd * (hw - 0.22), 0.47, 0.04, 0.016, "frame", 10);
    }
    // the fleet number in white on the black (left of the badge), the pictograms right of it
    endLettering(m, f, 1, -0.75, -0.36, 1.0, 0.08, 0.012, "chrome");
    for (const z of [0.3, 0.44, 0.58]) endLamp(m, "pict", f, 1, z, 1.0, 0.05, 0.012, undefined, 10);
    // "pid" in red on the silver, the PID emblem in white on the red
    endLettering(m, f, 1, 0.3, 0.62, 0.62, 0.09, 0.008, "red");
    endLamp(m, "chrome", f, 1, -0.35, 0.62, 0.055, 0.008, undefined, 10);
    // the seam where the bumper's corner pieces meet the middle, leaning out at the foot
    for (const sd of [-1, 1]) endBar(m, "frame", f, 1, [sd * 0.55, 0.62], [sd * 0.7, 0.31], 0.012, 0.009);
  });
}

/** The tail: the black upper part round the rear window, the black edges down the corners, the lamps. */
function tail(c: CityCtx, s: WorldBusSpec): void {
  const hw = c.hw;
  c.d.fit("36bb tail", c.tail, () => {
    const m = c.m();
    const f = c.frame;
    // the black upper part, narrowing at its foot over the silver lower tail
    faceShape(m, "band", f, -1, [[-hw + 0.05, s.eave - 0.02], [hw - 0.05, s.eave - 0.02], [hw - 0.05, 1.7], [-hw + 0.05, 1.7]], 0.004);
    faceShape(m, "band", f, -1, [[-hw + 0.2, 1.7], [hw - 0.2, 1.7], [hw - 0.35, 1.6], [-hw + 0.35, 1.6]], 0.004);
    // the black edges sweeping down the corners to the lamps
    for (const sd of [-1, 1]) endBar(m, "band", f, -1, [sd * (hw - 0.16), 1.64], [sd * (hw - 0.08), 0.95], 0.13, 0.004);
    // the maker's badge over the rear window
    endLamp(m, "chrome", f, -1, 0, s.eave - 0.08, 0.04, 0.012, undefined, 10);
    // the slim red lamp bars across the lower corners
    for (const sd of [-1, 1]) {
      const [za, zb] = sd > 0 ? [hw - 0.5, hw - 0.12] : [-hw + 0.12, -hw + 0.5];
      endSlab(m, "frame", f, -1, za - 0.02, zb + 0.02, 0.4, 0.5, 0.008);
      endSlab(m, "lampRed", f, -1, za, zb, 0.42, 0.48, 0.016);
    }
    // the service flap in the middle of the lower tail, its seam round it
    endSlab(m, "frame", f, -1, -0.3, 0.3, 1.02, 1.3, 0.006);
    endSlab(m, "pod", f, -1, -0.28, 0.28, 1.04, 1.28, 0.02);
  });
}

/**
 * A roof cover: a section rounded over its top corners swept from `u0` to `u1`, its
 * ends sloping down over `ramp` metres; the base sunk in the roof.
 */
function roofCover(c: CityCtx, group: string, u0: number, u1: number, half: number, top: number, ramp: number, base: number): void {
  const sec = (h: number, t: number): Array<[number, number]> => [[-h, base], [h, base], [h, t - 0.09], [h - 0.09, t], [-h + 0.09, t], [-h, t - 0.09]];
  const low = base + 0.12;
  const [xa, xb, xc, xd] = [c.x(u1), c.x(u1 - ramp), c.x(u0 + ramp), c.x(u0)];
  c.d.roofItem(xa, xd, -half, half, base, top, "pod");
  c.d.fit(group, (xa + xd) / 2, () => {
    const m = c.m();
    m.sweep("pod", "x", sec(half - 0.04, low), xa, sec(half, top), xb);
    m.sweep("pod", "x", sec(half, top), xb, sec(half, top), xc);
    m.sweep("pod", "x", sec(half, top), xc, sec(half - 0.04, low), xd);
  });
}

/** The PID red on the roof covers' sides over the red blocks, slightly ahead of them (photos 3005, 3008). */
function coverStripes(c: CityCtx, half: number, top: number, base: number, spans: Array<[number, number]>): void {
  for (const [u0, u1] of spans) {
    const [x0, x1] = [c.x(u1), c.x(u0)];
    c.d.fit("roof stripes", (x0 + x1) / 2, () => {
      for (const sd of [-1, 1]) {
        const [z0, z1] = sd > 0 ? [half - 0.01, half + 0.008] : [-half - 0.008, -half + 0.01];
        block(c.m(), "red", x0, x1, base + 0.06, top - 0.1, z0, z1);
      }
    });
  }
}

/** The 36BB's battery covers, or the 36Tr's covers either side of the poles' base and the poles' rack. */
function roof(c: CityCtx, s: WorldBusSpec, tr: boolean): void {
  const base = s.height - 0.1;
  const half = 1.13;
  const stripes: Array<[number, number]> = E_BLOCKS.map(([u0, u1]) => [u0 - 0.1, u1 - 0.2]);
  if (!tr) {
    // the batteries under one long cover from behind the dome to over the rear door
    roofCover(c, "battery covers", 1.5, 11.5, half, BATTERY_TOP, 0.5, base);
    coverStripes(c, half, BATTERY_TOP, base, stripes);
    // the air conditioner's grilles on the cover's top over the middle door
    const [x0, x1] = [c.x(6.6), c.x(5.0)];
    c.d.fit("roof grilles", (x0 + x1) / 2, () => {
      for (const z of [-0.55, 0.35]) block(c.m(), "mesh", x0, x1, BATTERY_TOP - 0.01, BATTERY_TOP + 0.012, z, z + 0.2);
    });
    return;
  }
  // the converter's covers either side of the poles' base (the base stands in the gap)
  roofCover(c, "trolley covers", 1.5, POLE_AT - 0.55, half, TROLLEY_TOP, 0.45, base);
  roofCover(c, "trolley covers", POLE_AT + 0.75, 11.5, half, TROLLEY_TOP, 0.45, base);
  coverStripes(c, half, TROLLEY_TOP, base, [stripes[0]!, [stripes[1]![0], Math.min(stripes[1]![1], 11.2)]]);
  // the rack the lowered poles rest in, over the tail: two posts and a bar with two hooks
  const xr = c.x(11.55);
  c.d.roofItem(xr - 0.06, xr + 0.06, -0.9, 0.9, base, TROLLEY_TOP + 0.22, "frame");
  c.d.fit("pole rack", xr, () => {
    const m = c.m();
    for (const z of [-0.85, 0.85]) block(m, "frame", xr - 0.04, xr + 0.04, base, TROLLEY_TOP + 0.2, z - 0.03, z + 0.03);
    block(m, "frame", xr - 0.04, xr + 0.04, TROLLEY_TOP + 0.16, TROLLEY_TOP + 0.2, -0.85, 0.85);
    for (const z of [-0.3, 0.3]) {
      block(m, "frame", xr - 0.035, xr + 0.035, TROLLEY_TOP + 0.2, TROLLEY_TOP + 0.32, z - 0.08, z - 0.06);
      block(m, "frame", xr - 0.035, xr + 0.035, TROLLEY_TOP + 0.2, TROLLEY_TOP + 0.32, z + 0.06, z + 0.08);
    }
  });
}

function skoda36bbExtras(c: CityCtx, s: WorldBusSpec, tr: boolean): void {
  face(c);
  tail(c, s);
  roof(c, s, tr);
  // the fleet number and the operator's emblem in white high in the band behind the front door
  const xn = c.x(2.3);
  c.d.fit("names", xn, () => {
    for (const sd of [-1, 1]) sideSlab(c.m(), "chrome", c.frame, sd, xn - 0.2, xn + 0.2, E_SILL + 0.1, E_SILL + 0.16, 0.024);
  });
}

export function skoda36bb(p?: ParamValues): MeshBuilder { return worldBus(skoda36bbSpec(p)); }
export function skoda36bbLod(p?: ParamValues): MeshBuilder { return worldBusLod(skoda36bbSpec(p)); }

export const SKODA_36BB: WorldBus = {
  id: "veh-skoda-36bb", title: "Skoda 36BB E'City", spec: skoda36bbSpec, build: skoda36bb, buildLod: skoda36bbLod,
  params: SKODA36BB_PARAMS,
  // 36BB: about 13 t empty (approx.), the 160 kW asynchronous Skoda motor, 80 km/h;
  // 36Tr: about 12.5 t (approx.), 160 kW (approx.), 65 km/h (cs.wikipedia)
  game: g(13.0, 160, 80, [{ params: { variant: "trolleybus" }, weight: 12.5, maxspeed: 65 }]),
  references: "skoda-36bb",
};
