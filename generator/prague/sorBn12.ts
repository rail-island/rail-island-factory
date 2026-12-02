// SOR BN 12 (docs/models/prague-fleet.md): the low-entry 12 m city and suburban bus
// SOR Libchavy built 2003-2022 on its B-series body, low-floored (0.36 m) from the nose
// to the centre door and raised (0.8 m) over the rear axle and the underfloor engine.
// The raised rear stands taller than the low front - the "hump" (hrb) the type is known
// by: its roof steps up over the centre door in a rounded cap, and its window band rises
// with it. DPP Prague runs 51 (2012, 2018-2019) on its lower-demand and suburban lines,
// two-door cars (a single-leaf front door, a double door ahead of the rear axle) in the
// PID livery. A refined world bus (worldBusKit.ts, `detail: true`) at the published size
// (cs/pl.wikipedia: 11.79 m long, 2.525 m wide, 2.95 m high over the raised rear,
// wheelbase 6.18 m, overhangs 2.35 / 3.26 m), the rest measured on the photographs in
// assets/sor-bn12/; the raised rear is a shell of its own over the low body's roof
// (`hump`). The id is stored in the game's saved maps: never rename it.
//
// PID livery (DPP 4511, 4539): white, the red skirt to 1.1 m with a dark line on top, the
// windows in a black band from 1.62 m, the roof and the side over the black band blue;
// the nose white with the red rising round the corners to 1.1 m and dipping in a curve
// between the head lamps, the DPP emblem, "pid" and the fleet number on the white.

import type { MeshBuilder } from "../meshBuilder.ts";
import type { DoorStyle, PaneStyle } from "../busAssembly.ts";
import { drawShell, type Paint } from "../busBody.ts";
import { endBar, endLamp, endLettering, endShape, endSlab, sidePoint, sideSlab, type BusFrame } from "../busKit.ts";
import { roofBox, type CityCtx } from "../cityBuses.ts";
import type { Ring } from "../meshCore.ts";
import { block } from "../vehicleParts.ts";
import { sectionOf, worldBus, worldBusLod, type WorldBusSpec } from "../worldBusKit.ts";
import { g, lowFloor, type WorldBus } from "../worldBuses.ts";

/** The published size and axles (cs.wikipedia "SOR BN 12", infobox); the height is the raised rear's. */
const LENGTH = 11.79;
const WIDTH = 2.525;
const HEIGHT = 2.95;
/** The low front's roof (photos of 4539 and 4511: about 0.15 m under the raised rear's). */
const LOW_ROOF = 2.8;
const AXLES = [{ at: 2.35 }, { at: 8.53, drive: true }] as const;
/** The two doors on the right: the 810 mm front door ahead of the front axle, the 1210 mm double door ahead of the rear (photos of 4539, 4511). */
const DOORS: Array<[number, number]> = [[0.3, 1.2], [6.35, 7.62]];

/** PID: white, red skirt, black window band, blue roof (photos of 4511 and 4539). */
const PID = { body: "#eef0f0", skirt: "#d61b22", band: "#15181c", pod: "#2b63b9", pidBlue: "#2b63b9", rub: "#2a2c30", seam: "#c6cacd" };

/** The livery's heights (m above the road; the head-on photo of 4511 at about 190 px/m, the sides of 4539). */
const RED_TOP = 1.08;
const LINE_TOP = 1.12;
const BLACK_FOOT = 1.62;
/** The black band's top (the blue's foot): over the low front, and over the raised rear. */
const BLACK_TOP_FRONT = 2.6;
const BLACK_TOP_REAR = 2.74;
/** The raised rear: from over the centre door's front to the tail, its foot on the low body's side, its eave and crown. */
const HUMP_FROM = 6.3;
const HUMP_FOOT = 2.5;
const HUMP_EAVE = 2.84;
/** Where the window band runs at its raised height: behind the left side's slanted pane. */
const REAR_FROM = 7.65;
/** The glass: the front's, the raised rear's (its head behind the black of the raised rear's side). */
const GLASS_FRONT: [number, number] = [1.66, 2.54];
const GLASS_REAR: [number, number] = [1.8, 2.46];
/** Where the black band ends at the tail: the rear corner pillars stay white. */
const BAND_END = LENGTH - 0.3;
/** The destination display behind the windscreen's top. */
const SIGN: [number, number] = [2.46, 2.65];

/** The front door: one glazed leaf, a lower and an upper pane. */
const FRONT_DOOR: DoorStyle = { bottom: 0.3, top: 2.56, leafMat: "frame", panes: [[0.45, 1.2], [1.28, 2.48]], leaves: 1 };
/** The centre door: two white leaves, glazed above 1.22 m; its head under the raised rear's foot. */
const CENTRE_DOOR: DoorStyle = { bottom: 0.3, top: 2.44, leafMat: "body", panes: [[1.22, 2.36]], leaves: 2 };

export function bn12Spec(): WorldBusSpec {
  const s = lowFloor({
    length: LENGTH, width: WIDTH, height: LOW_ROOF,
    axles: AXLES.map((a) => ({ ...a })),
    doors: DOORS,
    livery: PID,
    rake: 0.14,
    mirrors: "ear",
    paint: [
      [-1, LENGTH + 1, 0.27, RED_TOP, "skirt"],
      [0.25, LENGTH - 0.25, RED_TOP, LINE_TOP, "rub"],
      // the black band (the raised rear's own paints its upper part), the blue over it
      [-1, BAND_END, BLACK_FOOT, BLACK_TOP_FRONT, "band"],
      [-1, LENGTH + 1, BLACK_TOP_FRONT, HEIGHT + 0.4, "pidBlue"],
    ],
    // the air-conditioning unit over the low front
    roof: [[3.7, 5.9, 0.78, 3.05, "pod"]],
  });
  return {
    ...s,
    // the B-series face: upright to 1.2 m, then raked; corners rounded 0.35 m back
    front: { from: 1.2, rake: 0.14, chamfer: [0.35, 0.16] },
    // the tail upright to the eave, under the raised rear's own
    rear: { from: s.eave - 0.01, rake: 0.01 },
    pane: { glass: GLASS_FRONT, inset: 0.02, glassMat: "glassDark", vent: 2.3 },
    // the front's panes (the pillars measured on the left side), the rear's in the extras
    windows: [[0.4, 2.02], [2.02, 3.46], [3.46, 4.86], [4.86, 6.25]],
    pitch: 1.45,
    perDoorStyle: [FRONT_DOOR, CENTRE_DOOR],
    // the display (dark, amber dot-matrix strokes) is drawn by the extras
    screen: { y0: 1.3, y1: 2.68, half: WIDTH / 2 - 0.1 },
    lamps: { kind: "corner", y0: 0.55, y1: 0.73, w: 0.42 },
    grille: undefined,
    // the rear window is drawn by the extras: its lower part on the low body, its upper part on the raised rear
    back: { lamps: 1.06 },
    detail: true,
    finish: {
      // the wipers parked rising toward the left, as on 4511
      wipers: [[0.98, 1.0, -20], [-0.02, 1.0, -20]],
      badge: { y: 0.93, r: 0.055 }, bumper: null, fog: false, name: null, frontPlateAt: 0.6, rearPlateOnLid: 0.72,
    },
    extras: bn12Extras,
  };
}

/** A flat convex outline (x, y points) on side `sd`, `proud` of the shell: between the belt and the eave, where the side is one plane. */
function sidePoly(m: MeshBuilder, mat: string, f: BusFrame, sd: number, pts: Array<[number, number]>, proud: number): void {
  m.slab(mat, pts.map(([x, y]) => sidePoint(f, sd, x, y, proud)), [0, 0, -sd * (2 * proud + 0.02)]);
}

/** Strokes `pitch` apart read as lettering from afar along side `sd` over x0..x1 (factory x), `h` high from y. */
function sideLetters(m: MeshBuilder, f: BusFrame, sd: number, x0: number, x1: number, y: number, h: number, mat: string, pitch = 0.07): void {
  const n = Math.max(3, Math.round((x1 - x0) / pitch));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const tall = i % 3 !== 1;
    sideSlab(m, mat, f, sd, x0 + i * w + w * 0.2, x0 + (i + 1) * w - w * 0.2, tall ? y : y + h * 0.3, tall ? y + h : y + h * 0.7, 0.012);
  }
}

/** The DPP emblem on an end: a red ring round a white disc with the red loop across it. */
function endEmblem(m: MeshBuilder, f: BusFrame, end: 1 | -1, z: number, y: number, r: number, proud: number): void {
  endLamp(m, "skirt", f, end, z, y, r, proud, undefined, 14);
  endLamp(m, "body", f, end, z, y, r * 0.72, proud + 0.004, undefined, 14);
  endBar(m, "skirt", f, end, [z - r * 0.5, y - r * 0.35], [z + r * 0.5, y + r * 0.35], r * 0.28, proud + 0.008);
}

/** A 12-gon about (x, y) of radius r, in (x, y) points. */
function ring(x: number, y: number, r: number): Array<[number, number]> {
  return Array.from({ length: 12 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6)] as [number, number]);
}

/** Louvres on side `sd` over u0..u1, y0..y1: a white panel with dark slots (the engine's air). */
function louvres(c: CityCtx, sd: number, u0: number, u1: number, y0: number, y1: number): void {
  const [x0, x1] = [c.x(u1), c.x(u0)];
  c.d.fit("louvres", (x0 + x1) / 2, () => {
    const m = c.m();
    sideSlab(m, "seam", c.frame, sd, x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, 0.008);
    const n = Math.max(2, Math.floor((y1 - y0) / 0.06));
    const p = (y1 - y0) / n;
    for (let i = 0; i < n; i++) sideSlab(m, "grille", c.frame, sd, x0 + 0.02, x1 - 0.02, y0 + i * p + p * 0.35, y0 + (i + 1) * p - p * 0.35, 0.014);
  });
}

/**
 * The raised rear: a shell of its own over the low body from over the centre door to the
 * tail, its sides 1 cm proud of the low body's from its foot (HUMP_FOOT, under the low
 * body's eave) to its eave, a rounded cap at its front, its tail 1 cm behind the low body's
 * and its rear corners rounded round the low body's; black to BLACK_TOP_REAR on the sides
 * (the cap's slope carries the band's climb), white on the tail's corners, blue above.
 * Returns its frame, for what stands on it.
 */
function hump(c: CityCtx): BusFrame {
  const hw = c.hw - 0.006;
  const xr = c.tail - 0.008;
  const x1 = c.x(HUMP_FROM);
  const section = sectionOf(hw, HUMP_FOOT, HUMP_FOOT + 0.05, HUMP_EAVE, HEIGHT);
  const side: Ring = [[xr, HUMP_FOOT], [x1, HUMP_FOOT], [x1, HUMP_FOOT + 0.1], [x1 - 0.45, HUMP_EAVE], [x1 - 0.7, HEIGHT], [xr + 0.12, HEIGHT], [xr, HUMP_EAVE]];
  // the low body's rear corner (worldBusKit's default chamfer, 0.22 m back and 0.1 m across) grown 8 mm
  const [ca, cb] = [0.22, 0.1];
  const corner = (sz: number): Array<[number, number]> => Array.from({ length: 6 }, (_, i) => {
    const t = (i / 5) * (Math.PI / 2);
    const n = [-cb * Math.cos(t), ca * Math.sin(t)];
    const l = Math.hypot(n[0]!, n[1]!);
    return [c.tail + ca - ca * Math.cos(t) + (0.008 * n[0]!) / l, sz * (c.hw - cb + cb * Math.sin(t) + (0.008 * n[1]!) / l)] as [number, number];
  }).map(([x, z]) => [x, Math.max(-hw, Math.min(hw, z))] as [number, number]);
  const plan: Ring = [...corner(-1), [x1, -hw], [x1, hw], ...corner(1).reverse()];
  const paint: Paint[] = [
    { x0: c.x(BAND_END), x1: x1 + 1, y0: HUMP_FOOT - 0.1, y1: BLACK_TOP_REAR, mat: "band" },
    { x0: xr - 1, x1: x1 + 1, y0: BLACK_TOP_REAR, y1: HEIGHT + 0.4, mat: "pidBlue" },
  ];
  c.d.roofItem(xr, x1, -hw, hw, HUMP_FOOT, BLACK_TOP_REAR, "band");
  c.d.roofItem(xr, x1 - 0.45, -hw, hw, BLACK_TOP_REAR, HEIGHT, "pidBlue");
  c.d.fit("raised rear", (xr + x1) / 2, () => drawShell(c.m(), { section, side, plan, base: "body", paint, arches: [], under: "under" }, "raised rear"));
  return { section, side, plan };
}

/** The BN 12's own fittings: the raised rear, the PID nose and tail, the rear's panes, logos, louvres, roof. */
function bn12Extras(c: CityCtx, s: WorldBusSpec): void {
  const hw = c.hw;
  const f = c.frame;
  const hf = hump(c);
  c.d.fit("pid nose", c.nose, () => {
    const m = c.m();
    // the white face over the red: square across under the corners' red (1.1 m), dipping
    // between the head lamps to 0.74 m over the plate
    endShape(m, "body", f, 1, [[-1.1, LINE_TOP], [1.1, LINE_TOP], [1.02, 0.98], [0.8, 0.8], [0.52, 0.74], [-0.52, 0.74], [-0.8, 0.8], [-1.02, 0.98]], 0.004);
    // the service flap's seam under the windscreen
    for (const [a, b] of [[[-0.62, 0.84], [0.62, 0.84]], [[-0.62, 1.16], [0.62, 1.16]], [[-0.62, 0.84], [-0.62, 1.16]], [[0.62, 0.84], [0.62, 1.16]]] as Array<[[number, number], [number, number]]>) {
      endBar(m, "seam", f, 1, a, b, 0.01, 0.008);
    }
    // the destination display behind the windscreen's top: dark, the route number and the destination in amber
    endSlab(m, "sign", f, 1, -1.05, 1.05, SIGN[0], SIGN[1], 0.026);
    endLettering(m, f, 1, -0.95, -0.7, SIGN[0] + 0.04, 0.11, 0.03, "signText");
    endLettering(m, f, 1, -0.5, 0.75, SIGN[0] + 0.05, 0.09, 0.03, "signText");
    // the DPP emblem, "pid" on the right (the bus's), the fleet number on the left
    endEmblem(m, f, 1, 0, 1.06, 0.065, 0.012);
    endLettering(m, f, 1, 0.38, 0.62, 1.0, 0.08, 0.012, "skirt");
    endLettering(m, f, 1, -0.95, -0.68, 1.01, 0.07, 0.012, "frame");
    // the indicators and fog lamps low on the red, under the head lamps
    for (const sd of [-1, 1]) {
      const zc = sd * (hw - 0.32);
      endSlab(m, "frame", f, 1, zc - 0.09, zc + 0.09, 0.35, 0.42, 0.008);
      endSlab(m, "lampHead", f, 1, zc - 0.075, zc + 0.075, 0.36, 0.41, 0.016);
    }
  });
  c.d.glaze(-1, -1.05, 1.05, 2.0, BLACK_TOP_REAR);
  c.d.fit("pid tail", c.tail, () => {
    const m = c.m();
    // the rear window: its lower part on the low body's tail (kept under the raised rear's
    // underside), its upper part on the raised rear's, the route number behind it on the right (the bus's)
    endSlab(m, "frame", f, -1, -1.1, 1.1, 1.97, HUMP_FOOT - 0.003, 0.01);
    endSlab(m, "glassDark", f, -1, -1.05, 1.05, 2.0, HUMP_FOOT - 0.03, 0.02);
    endSlab(m, "frame", hf, -1, -1.1, 1.1, HUMP_FOOT + 0.003, BLACK_TOP_REAR + 0.04, 0.01);
    endSlab(m, "glassDark", hf, -1, -1.05, 1.05, HUMP_FOOT + 0.01, BLACK_TOP_REAR, 0.02);
    endSlab(m, "sign", hf, -1, 0.45, 0.95, 2.55, 2.72, 0.024);
    endLettering(m, hf, -1, 0.55, 0.85, 2.58, 0.11, 0.028, "signText");
    // the red marker lamps on the raised rear's corners
    for (const sd of [-1, 1]) endLamp(m, "lampRed", hf, -1, sd * (hw - 0.22), 2.8, 0.035, 0.02, "frame", 10);
    // the louvre band under the rear window: five slats in a surround, the SOR badge on it
    endSlab(m, "frame", f, -1, -hw + 0.28, hw - 0.28, 1.78, 1.96, 0.008);
    for (let i = 0; i < 5; i++) {
      const y = 1.8 + i * 0.032;
      endSlab(m, "grille", f, -1, -hw + 0.32, hw - 0.32, y, y + 0.016, 0.014);
    }
    endLamp(m, "chrome", f, -1, 0, 1.87, 0.05, 0.022, "frame", 10);
    // the engine lid's seam, its latch, the maker's name on its right (the bus's), the emissions badge
    const [z0, z1, y0, y1] = [-0.97, 0.97, 1.0, 1.74];
    for (const [a, b] of [[[z0, y0], [z1, y0]], [[z0, y1], [z1, y1]], [[z0, y0], [z0, y1]], [[z1, y0], [z1, y1]]] as Array<[[number, number], [number, number]]>) {
      endBar(m, "seam", f, -1, a, b, 0.012, 0.008);
    }
    endSlab(m, "frame", f, -1, -0.05, 0.05, 1.18, 1.3, 0.014);
    endLettering(m, f, -1, 0.4, 0.88, 1.63, 0.05, 0.012, "frame");
    endLettering(m, f, -1, 0.68, 0.88, 1.12, 0.035, 0.012, "frame");
    // the dark recess across the bumper round the plate, the reflectors
    endSlab(m, "frame", f, -1, -0.8, 0.8, 0.63, 0.81, 0.004);
    for (const sd of [-1, 1]) endLamp(m, "reflector", f, -1, sd * (hw - 0.2), 0.5, 0.04, 0.012, undefined, 8);
  });
  // the left side's slanted pane under the raised rear's front, its sill climbing to the rear's
  const [xs0, xs1] = [c.x(HUMP_FROM), c.x(REAR_FROM)];
  const slant: Array<[number, number]> = [[xs1 + 0.05, GLASS_REAR[0]], [xs0 - 0.05, GLASS_FRONT[0]], [xs0 - 0.05, GLASS_REAR[1]], [xs1 + 0.05, GLASS_REAR[1]]];
  c.d.sideShape(-1, "glassDark", slant);
  c.d.fit("slanted pane", (xs0 + xs1) / 2, () => sidePoly(c.m(), "glassDark", f, -1, slant, 0.022));
  // the raised rear's panes, their sills higher than the front's, with top-hung vents
  const rear: PaneStyle = { glass: GLASS_REAR, inset: 0.02, glassMat: "glassDark", vent: 2.3 };
  for (const sd of [-1, 1]) for (const [u0, u1] of [[REAR_FROM, 9.02], [9.02, 10.32], [10.32, 11.42]] as const) c.d.pane(sd, c.x(u1) + 0.05, c.x(u0) - 0.05, rear);
  // the white band's logos: the DPP emblem with its name, PID's "pid" ahead of the centre door; the fleet number behind the front door
  c.d.fit("side logos", c.x(4.5), () => {
    const m = c.m();
    for (const sd of [-1, 1]) {
      const xe = c.x(3.3);
      sidePoly(m, "skirt", f, sd, ring(xe, 1.42, 0.09), 0.006);
      sidePoly(m, "body", f, sd, ring(xe, 1.42, 0.065), 0.01);
      sideSlab(m, "skirt", f, sd, xe - 0.05, xe + 0.05, 1.39, 1.45, 0.014);
      sideLetters(m, f, sd, c.x(3.6), c.x(2.95), 1.23, 0.04, "frame");
      const xp = c.x(5.3);
      sidePoly(m, "skirt", f, sd, ring(xp, 1.4, 0.09), 0.006);
      sideLetters(m, f, sd, c.x(5.95), c.x(5.45), 1.33, 0.12, "skirt");
    }
    sideLetters(m, f, 1, c.x(1.75), c.x(1.35), 1.45, 0.08, "frame");
  });
  // the engine's louvres behind the rear axle, both sides
  louvres(c, 1, 10.85, 11.3, 0.5, 1.35);
  louvres(c, -1, 10.85, 11.45, 0.65, 1.25);
  // the air-conditioning unit's grilles; a hatch on the low roof and one on the raised rear
  const [a0, a1, ah, at] = s.roof![0]!;
  c.d.fit("air conditioning", (c.x(a0) + c.x(a1)) / 2, () => {
    for (const sd of [-1, 1]) block(c.m(), "grille", c.x(a1) + 0.25, c.x(a0) - 0.25, at - 0.004, at + 0.012, sd > 0 ? ah * 0.2 : -ah * 0.85, sd > 0 ? ah * 0.85 : -ah * 0.2);
  });
  for (const [u, top] of [[1.7, s.height], [9.8, HEIGHT]] as const) {
    const [x0, x1] = [c.x(u + 0.36), c.x(u - 0.36)];
    roofBox(c, "roof hatches", x0, x1, -0.42, 0.42, top + 0.035, "frame", top - 0.06);
    c.d.fit("roof hatches", (x0 + x1) / 2, () => block(c.m(), "pod", x0 + 0.04, x1 - 0.04, top + 0.03, top + 0.065, -0.38, 0.38));
  }
}

export function sorBn12(): MeshBuilder { return worldBus(bn12Spec()); }
export function sorBn12Lod(): MeshBuilder { return worldBusLod(bn12Spec()); }

/** The design: 8.8 t empty, 194 kW (Iveco Tector), 80 km/h (approx.). */
export const SOR_BN12: WorldBus = {
  id: "veh-sor-bn12", title: "SOR BN 12", spec: bn12Spec, build: sorBn12, buildLod: sorBn12Lod,
  game: g(8.8, 194, 80), references: "sor-bn12",
};
