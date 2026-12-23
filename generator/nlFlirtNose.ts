// The cab of NS's FLIRT 3 (nlFlirt.ts, assets/ns-flirt/SOURCES.md): measured with the cameras of five
// photographs (2504, 2203, 2220, 2211 and the InnoTrans unit) fitted together over 90 points, most of them
// within 2 px of 1600. Heights above the rail, d metres behind the crash absorbers' front, z out from the
// centre line; the coupler's face stands 0.5 m ahead. The glass-fibre cab ends at a slanting joint 1.65 m
// (sill) to 2.2 m (roof) behind, the surface runs on to the kit's body at JOIN.
//
// The front stands upright to 2.1 m, then leans back 38 degrees in the windscreen, whose foot comes to a
// shallow point; the yellow hangs under it in a wider bow and climbs both pillars to the roof. Under the
// white panel the corners are dark grey: slanting lamp units, a ledge, the bumper with its ribbed absorbers
// either side of the open coupler pocket, the plough hanging below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";
import { along, between, carve, cells, disc, lay, mix, put, rect, ribbon, type At, type Grid, type Tri } from "./leoExpressSkin.ts";

/** The coach body: half width, hem, the grey's top over the bogie, the side's top edge. */
export const BODY = { W: 1.41, B: 0.575, A: 1.04, S: 3.435 } as const;
/** The roof's section over the side, [y, z]: the fairing's slope, its edge on the low cars (3.73 m), the crown behind the cab. */
export const ROOF: readonly Pt[] = [[3.435, 1.41], [3.64, 1.265], [3.73, 1.17], [3.825, 1.07], [4.02, 0.86], [4.065, 0.62], [4.085, 0.345], [4.1, 0]];
/** Where the kit's body begins. */
export const JOIN = 2.25;
/** The coupler's face ahead of the absorbers. */
export const REACH = 0.5;
/** The unit of photo-hulten-ns-2203. */
export const NUMBER = "2203";

// ---------------------------------------------------------------------------
// tables

/** The windscreen's edge and the yellow's outer edge from the foot to the joint; the last four of the first are the dome's edge over the yellow. */
const EDGE: readonly Vec3[] = [
  [0.3, 2.28, 0.956], [0.4, 2.43, 0.959], [0.495, 2.6, 0.959], [0.615, 2.8, 0.956], [0.725, 2.98, 0.952], [0.835, 3.15, 0.947],
  [1.02, 3.42, 0.935], [1.29, 3.723, 0.888], [1.53, 3.805, 0.99], [1.83, 3.825, 1.055], [JOIN, 3.825, 1.07],
];
const YELLOW: readonly Vec3[] = [
  [0.57, 2.28, 1.108], [0.62, 2.42, 1.125], [0.69, 2.56, 1.135], [0.8, 2.71, 1.143], [0.95, 2.875, 1.157], [1.08, 3.03, 1.18],
  [1.2, 3.165, 1.212], [1.4, 3.3, 1.25], [1.7, 3.395, 1.31], [2.0, 3.435, 1.385], [JOIN, 3.435, 1.41],
];
/** The side's foot under each of them, z at 2.28 m. */
const FOOT_Z: readonly number[] = [1.108, 1.13, 1.165, 1.215, 1.265, 1.305, 1.33, 1.362, 1.392, 1.41, 1.41];
/** The windscreen's middle, d by height. */
const MIDDLE: readonly Pt[] = [[2.28, 0.135], [2.43, 0.225], [2.8, 0.5], [3.15, 0.74], [3.42, 0.955], [3.723, 1.262]];
/** The windscreen's and dome's columns by share of the half width. */
const SHARES: readonly number[] = [0, 0.35, 0.7, 0.88, 1];
/** Rows of the windscreen by the stations of its edge. */
const SCREEN_END = 7;

/** The skin under the foot, column by column (the windscreen's five, the pillar's two, the side's stations): z and d at the lamps' height, d of the bumper, d of its hem. */
const PLAN: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0.08, 0.08, 0.12], [0.335, 0.082, 0.082, 0.13], [0.669, 0.122, 0.12, 0.17], [0.841, 0.2, 0.15, 0.23], [0.956, 0.285, 0.185, 0.29],
  [1.04, 0.33, 0.225, 0.34], [1.1, 0.372, 0.26, 0.385],
  [1.17, 0.425, 0.32, 0.45], [1.215, 0.475, 0.39, 0.53], [1.25, 0.58, 0.48, 0.63], [1.28, 0.73, 0.62, 0.77], [1.305, 0.9, 0.79, 0.94],
  [1.325, 1.04, 0.94, 1.08], [1.342, 1.2, 1.1, 1.22], [1.365, 1.42, 1.35, 1.42], [1.392, 1.72, 1.69, 1.7], [1.41, 2.0, 2.0, 2.0], [1.41, JOIN, JOIN, JOIN],
];
/** Columns inside the coupler's pocket carry no bumper. */
const POCKET = 2;
const POCKET_Z = PLAN[POCKET]![0];
const SEAM = 1.43, LEDGE = 1.375, WHITE_FOOT = 1.472;
/** The bumper's hem by d, rising to the front. */
const HEM: readonly Pt[] = [[0.1, 0.71], [0.5, 0.685], [1.0, 0.655], [1.75, 0.6], [JOIN, BODY.B]];

// ---------------------------------------------------------------------------
// the surfaces

/** The windscreen's row on station k; the first is the crease pressed into the yellow, falling to a point in the middle, where the front begins to lean back. */
const screenRow = (k: number): Vec3[] => {
  if (k === 0) return SHARES.map((f): Vec3 => [0.078 + 0.222 * Math.pow(f, 2.2), 2.09 + 0.19 * f, EDGE[0]![2] * f]);
  const e = EDGE[k]!, d = along(MIDDLE, e[1]);
  return SHARES.map((f): Vec3 => [d + (e[0] - d) * Math.pow(f, 2.2), e[1], e[2] * f]);
};
const SCREEN: Grid = Array.from({ length: SCREEN_END + 1 }, (_, k) => screenRow(k));
/** The pillar between them, rounded: a share of the chord out of it, square to the skin. */
const PILLAR: Grid = EDGE.map((a, k): Vec3[] => {
  const b = YELLOW[k]!, u = k / (EDGE.length - 1), out: Vec3 = [-0.72 * (1 - u), 0.12 + 0.55 * u, 0.72], h = 0.05 - 0.015 * u;
  const at = (t: number): Vec3 => { const q = mix(a, b, t), s = 4 * t * (1 - t) * h; return [q[0] + out[0] * s, q[1] + out[1] * s, q[2] + out[2] * s]; };
  return k === 0 ? [a, [0.36, 2.28, 1.032], [0.45, 2.28, 1.08], b] : [a, at(0.36), at(0.7), b];
});
/** The dome from the windscreen's head to the joint. */
const DOME: Grid = [
  SCREEN[SCREEN_END]!,
  [[1.36, 3.77, 0], [1.36, 3.768, 0.36], [1.385, 3.765, 0.62], [1.43, 3.768, 0.82], EDGE[8]!],
  [[1.68, 4.02, 0], [1.69, 4.01, 0.345], [1.715, 3.99, 0.62], [1.76, 3.945, 0.87], EDGE[9]!],
  [[JOIN, 4.1, 0], [JOIN, 4.085, 0.345], [JOIN, 4.065, 0.62], [JOIN, 4.02, 0.86], EDGE[10]!],
];
/** Under the foot: the hem's turned edge, the hem, the bumper, the ledge, the seam, the lamps, two rows more, the foot. */
const LOWER: Grid = PLAN.map((p, i): Vec3[] => {
  const top: Vec3 = i < 5 ? SCREEN[0]![i]! : i < 7 ? PILLAR[0]![i - 4]! : [YELLOW[i - 7]![0], 2.28, FOOT_Z[i - 7]!];
  const last = i >= PLAN.length - 1, hem = along(HEM, p[3]), z = p[0];
  const at = (y: number, t: number): Vec3 => [p[1] + (top[0] - p[1]) * t, y, z + (top[2] - z) * t];
  return [[p[3] + (last ? 0 : 0.09), hem - (last ? 0 : 0.045), z], [p[3], hem, z], [p[2], 1.02, z], [p[2], LEDGE, z], [p[1], i < POCKET ? WHITE_FOOT : SEAM, z], [p[1], 1.7, z], at(1.93, 0.36), top];
});
/** The white side round the driver's window: the yellow's edge, a shoulder close under it, the foot. */
const SIDE: Grid = YELLOW.map((a, k): Vec3[] => {
  const foot: Vec3 = [a[0], 2.28, FOOT_Z[k]!], h = a[1] - foot[1], y = a[1] - Math.min(0.2, 0.45 * h);
  return [a, [a[0], y, foot[2] - 0.03 * Math.min(1, h) * (k >= 10 ? 0 : k >= 9 ? 0.4 : 1)], foot];
});

/** The cab's joint with the coach, [d, y]. */
const JOINT: readonly Pt[] = [[1.76, 0.6], [1.62, 1.05], [1.575, 1.47], [1.66, 2.341], [1.956, 3.144], [2.03, 3.435], [2.207, 3.823]];
/** The dark grey's upper edge on the side: round the lamp unit's end, dropping to the coach's grey. */
const GREY_TOP: readonly Pt[] = [[0.44, 1.855], [0.53, 1.85], [0.6, 1.808], [0.753, 1.645], [0.92, 1.51], [1.06, 1.432], [1.3, 1.256], [1.55, 1.132], [1.83, 1.065], [JOIN, 1.042]];

const front = (skin: readonly Tri[], mat: string, poly: readonly Pt[]): Tri[] => carve(skin, 2, mat, [poly]);
/** The yellow's bow under the windscreen, [z, y]. */
const BOW: readonly Pt[] = [[0, 1.79], [0.395, 1.802], [0.785, 1.85], [0.99, 1.902], [1.07, 1.965], [1.1, 2.08], [1.108, 2.29], [0, 2.29]];
/** The lamp unit's grey corner and its black cover. */
const CORNER: readonly Pt[] = [[0.44, 1.4], [0.452, 1.482], [0.527, 1.718], [1.094, 1.838], [1.216, 1.856], [1.216, 1.4]];
const COVER: readonly Pt[] = [[0.505, 1.56], [0.985, 1.572], [1.055, 1.6], [1.115, 1.78], [1.09, 1.826], [0.58, 1.716], [0.552, 1.695]];

let skin = cells(LOWER, 1, (i, j) => (j < 4 ? (i < POCKET ? "" : "grey") : "white"));
skin = front(skin, "yellow", BOW);
skin = front(skin, "grey", CORNER);
skin = front(skin, "lampPod", COVER);
// above the ledge's seam the grey runs back under its falling edge, below it the white comes down over the bumper
const FALL = GREY_TOP.filter((p) => p[0] <= 1.06), SAG = GREY_TOP.filter((p) => p[0] > 1.06);
skin = carve(skin, 0, "grey", [[[0.476, 1.4], [0.6, 1.4], [0.6, 1.808], [0.53, 1.85], [0.476, 1.853]], ...between(FALL.filter((p) => p[0] >= 0.6), [[0.6, SEAM], [1.06, SEAM]])]);
skin = carve(skin, 0, "white", [[[1.06, SEAM + 0.002], ...SAG, [JOIN, SEAM + 0.002]]]);
const LOWER_SKIN: readonly Tri[] = skin;

/** Behind the joint the pillar's skin is the coach's roof fairing. */
const PILLAR_SKIN: readonly Tri[] = carve(cells(PILLAR, -1, () => "yellow"), 0, "roofBlue", [[[1.956, 3.144], [2.4, 3.144], [2.4, 3.9], [2.242, 3.9], [2.207, 3.823], [2.03, 3.435]]]);

/** The driver's window: its black rim, its glass. */
const WINDOW: readonly Pt[] = [[0.865, 2.455], [0.95, 2.335], [1.0, 2.318], [1.63, 2.33], [1.675, 2.36], [1.955, 3.1], [1.93, 3.145], [1.37, 3.12], [1.325, 3.095]];
const PANE: readonly Pt[] = [[0.92, 2.465], [0.985, 2.372], [1.61, 2.383], [1.635, 2.4], [1.888, 3.075], [1.875, 3.092], [1.392, 3.07], [1.36, 3.052]];
const SIDE_SKIN: readonly Tri[] = carve(carve(cells(SIDE, -1, () => "white"), 0, "maskBlack", [WINDOW]), 0, "cabSideGlass", [PANE]);

/** The windscreen: its black frame coming to a point under the glass, the glass, the pane before the destination display. */
const FRAME: readonly Pt[] = [[0, 2.333], [0.975, 2.425], [0.98, 3.0], [0.96, 3.45], [0.9, 3.73], [0, 3.73]];
const GLASS: readonly Pt[] = [[0, 2.392], [0.9, 2.478], [0.918, 2.52], [0.92, 2.95], [0.9, 3.385], [0, 3.385]];
const UPPER_GLASS: readonly Pt[] = [[0, 3.43], [0.893, 3.43], [0.85, 3.69], [0, 3.69]];
let screen = front(cells(SCREEN, -1, () => "yellow"), "maskBlack", FRAME);
screen = front(screen, "cabGlass", GLASS);
screen = front(screen, "displayGlass", UPPER_GLASS);
const SCREEN_SKIN: readonly Tri[] = screen;
const DOME_SKIN: readonly Tri[] = cells(DOME, -1, (k) => (k === 0 ? "maskBlack" : "roofDark"));

// ---------------------------------------------------------------------------
// what is laid on them

/** NS's two arrows, [u, v] with a half width of 1 and a half height of 0.54, as convex pieces k times that size. */
export function nsLogo(u: number, v: number, k: number): Pt[][] {
  const out: Pt[][] = [];
  for (const s of [1, -1]) {
    const line = ([[-0.5, -0.47], [-0.93, -0.04], [-0.63, 0.33], [-0.17, 0.335], [0.19, 0.035], [0.775, 0.035]] as Pt[]).map((p): Pt => [u + s * k * p[0], v + s * k * p[1]]);
    for (const q of ribbon(line, 0.145 * k)) out.push(q);
  }
  return out;
}

/** The parts of outlines [u, y] seen from ahead, u toward the viewer's right, that lie on side s. */
function half(polys: ReadonlyArray<readonly Pt[]>, k: number): Pt[][] {
  // the viewer's right is the -Z side of a car facing +X
  return polys.map((q) => q.map((p): Pt => [-k * p[0], p[1]])).filter((q) => q.some((p) => p[0] > 1e-6));
}

function paint(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, LOWER_SKIN, 2, mat, polys, proud);
    const flank = (skinOf: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, skinOf, 0, mat, polys, proud);
    m.scope("front seam", () => {
      // the panel's joint: a point under the windscreen's, round the corners to the pillars
      const line = ribbon([[-0.08, 2.105], [0, 2.09], [0.885, 2.256], [0.96, 2.283]], 0.012);
      on("seamYellow", line.slice(1), 0.003);
      m.scope("ns logo", () => on("blue", half(nsLogo(0, 1.945, 0.1), s * e).map((q) => clipHalf(q)).filter((q) => q.length > 2), 0.004));
    });
    m.scope(s > 0 ? "lamp right" : "lamp left", () => {
      // the round headlight outside, its lenses; the slanted field of LEDs inside, red at the tail
      on("lampRing", [disc(0.955, 1.695, 0.083, 0.083, 16)], 0.004);
      on("lampPod", [disc(0.955, 1.695, 0.072, 0.072, 14)], 0.007);
      on("lampHead", [disc(0.955, 1.695, 0.024, 0.024, 8), ...[0, 1, 2, 3, 4, 5].map((i) => disc(0.955 + 0.048 * Math.cos(i * 1.0472), 1.695 + 0.048 * Math.sin(i * 1.0472), 0.021, 0.021, 6))], 0.01);
      on("lampRed", [[[0.575, 1.596], [0.79, 1.596], [0.815, 1.7], [0.8, 1.722], [0.62, 1.69]]], 0.005);
      for (let i = 0; i < 5; i++) on("lampPod", [[[0.587 + i * 0.045, 1.59], [0.593 + i * 0.045, 1.59], [0.647 + i * 0.045, 1.72], [0.641 + i * 0.045, 1.72]]], 0.009);
    });
    m.scope("cab joint", () => {
      const line = ribbon(JOINT, 0.016);
      flank(LOWER_SKIN, "seamDark", line.slice(0, 3), 0.003);
      flank(SIDE_SKIN, "seamDark", line.slice(3, 5), 0.004);
      flank(PILLAR_SKIN, "seamDark", line.slice(5), 0.004);
      // the ledge's joint along the white, the lamp unit's upright one with its two bolts
      flank(LOWER_SKIN, "seamPale", [rect(1.075, 1.57, SEAM - 0.002, SEAM + 0.008)], 0.003);
      flank(LOWER_SKIN, "seamDark", [rect(0.482, 0.496, 1.44, 1.838)], 0.004);
      for (const y of [1.5, 1.79]) flank(LOWER_SKIN, "seamDark", [disc(0.55, y, 0.014, 0.014, 6)], 0.004);
    });
    m.scope("cab marks", () => {
      // the unit's number and its arrow on the grey behind the joint, the lifting line under it, the lid by the door
      const w = strokeWidth(NUMBER, 0.046, 0.016), tris = strokeText(NUMBER, -w / 2, 0, 0.095, 0.046, 0.016, false, 0.017), q: Pt[][] = [];
      for (let i = 0; i + 2 < tris.length; i += 3) q.push([tris[i]!, tris[i + 1]!, tris[i + 2]!].map((p): Pt => [1.84 - s * e * p[0], 0.82 + p[1]]));
      flank(LOWER_SKIN, "lettering", q, 0.004);
      flank(LOWER_SKIN, "lettering", [[[2.08, 0.83], [2.14, 0.83], [2.17, 0.885]]], 0.004);
      flank(LOWER_SKIN, "seamDark", [rect(1.7, JOIN - 0.002, 0.772, 0.782)], 0.003);
      flank(LOWER_SKIN, "seamPale", [ribbon(disc(1.99, 2.0, 0.045, 0.105, 8), 0.01, true)].flat(), 0.003);
      flank(LOWER_SKIN, "seamDark", [disc(1.985, 1.99, 0.018, 0.03, 6)], 0.003);
    });
  }
}
/** The part of a convex outline [z, y] at z >= 0. */
function clipHalf(q: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    if (a[0] >= 0) out.push(a);
    if (a[0] * b[0] < 0) out.push([0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0])]);
  }
  return out;
}

function glazing(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) {
    m.scope("windscreen", () => put(m, X, e, SCREEN_SKIN, s));
    m.scope("pillar", () => put(m, X, e, PILLAR_SKIN, s));
    m.scope("cab side window", () => {
      put(m, X, e, SIDE_SKIN, s);
      lay(m, X, e, s, SIDE_SKIN, 0, "maskBlack", [[[1.51, 2.36], [1.545, 2.36], [1.735, 3.1], [1.7, 3.1]]], 0.005);
    });
    m.scope("dome", () => {
      put(m, X, e, DOME_SKIN, s);
      const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, DOME_SKIN, 2, mat, polys, proud);
      // the black joint over the windscreen, the number display's pane set in the dome
      on("displayPane", [[[0, 3.785], [0.352, 3.783], [0.335, 4.0], [0, 4.005]]], 0.004);
      on("seamDark", [[[0.352, 3.783], [0.37, 3.783], [0.352, 4.0], [0.335, 4.0]]], 0.004);
      const k = s * e;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const u = -0.1 + i * 0.034, y = 3.835 + j * 0.033, z = -k * u;
        if (z > 0.0001) on("displayPale", [rect(z - 0.011, z + 0.011, y, y + 0.02)], 0.008);
      }
    });
  }
  m.scope("destination display", () => {
    // the unlit display behind the upper pane, paler than the glass
    for (const s of [1, -1]) lay(m, X, e, s, SCREEN_SKIN, 2, "displayFar", [[[0, 3.49], [0.62, 3.49], [0.6, 3.6], [0, 3.6]]], 0.004);
  });
  m.scope("wiper", () => {
    // parked upright at the viewer's right: the blade, the two rods from the foot of the windscreen
    const at = (u: number, y: number, proud: number): Vec3 => {
      let i = 0;
      while (i + 2 < SCREEN.length && SCREEN[i + 1]![0]![1] < y) i++;
      const a = SCREEN[i]!, b = SCREEN[i + 1]!, t = (y - a[0]![1]) / (b[0]![1] - a[0]![1]);
      const f = u / mix(a[4]!, b[4]!, t)[2];
      let j = 0;
      while (j + 2 < SHARES.length && SHARES[j + 1]! < f) j++;
      const g = (f - SHARES[j]!) / (SHARES[j + 1]! - SHARES[j]!), p = mix(mix(a[j]!, a[j + 1]!, g), mix(b[j]!, b[j + 1]!, g), t);
      return [X(p[0] - proud * 0.8), p[1] + proud * 0.6, -e * u];
    };
    m.rod("rubber", at(0.6, 2.47, 0.03), at(0.66, 3.22, 0.03), 0.022, 5);
    m.rod("rubber", at(0.3, 2.42, 0.035), at(0.55, 2.7, 0.06), 0.017, 5);
    m.rod("rubber", at(0.55, 2.7, 0.06), at(0.63, 2.95, 0.06), 0.018, 5);
    m.rod("rubber", at(0.4, 2.42, 0.035), at(0.62, 2.8, 0.06), 0.015, 5);
    m.rod("rubber", at(0.63, 2.95, 0.02), at(0.63, 2.95, 0.08), 0.032, 6);
  });
}

// ---------------------------------------------------------------------------
// under the lamps: absorbers, pocket, coupler, plough

function absorber(m: MeshBuilder, X: At, e: number, s: number): void {
  const z0 = 0.735, z1 = 1.055, y0 = 0.84, y1 = 1.265, c = 0.045;
  const ring: Ring = [[z0, y0], [z1 - c, y0], [z1, y0 + c], [z1, y1 - c], [z1 - c, y1], [z0, y1]];
  const r: Ring = s > 0 ? ring : ring.map((_, i): [number, number] => { const q = ring[ring.length - 1 - i]!; return [-q[0], q[1]]; });
  m.scope("crash absorber", () => {
    const a = X(0.42), b = X(0.075);
    m.sweep("absorber", "x", r, Math.min(a, b), r, Math.max(a, b));
    // the dark recess's edge round it on the bumper, five ribs with a slanting top and an undercut foot
    lay(m, X, e, s, LOWER_SKIN, 2, "seamDark", [[[z0 - 0.03, y0 - 0.035], [z1 - 0.01, y0 - 0.035], [z1 + 0.035, y0 + 0.02], [z1 + 0.035, y1 - 0.01], [z1 - 0.01, y1 + 0.035], [z0 - 0.03, y1 + 0.035]]], 0.004);
    for (let i = 0; i < 5; i++) {
      const y = 0.862 + i * 0.079, k0 = z0 + 0.012, k1 = z1 - 0.012;
      const P = (d: number, h: number, z: number): Vec3 => [X(d), y + h, s * z];
      const quad = (p: Vec3, q: Vec3, t: Vec3, u: Vec3, n: Vec3): void => m.facets("absorber", [p, q, t, p, t, u], n);
      quad(P(0.0, 0.022, k0 + 0.02), P(0.0, 0.022, k1 - 0.02), P(0.072, 0.064, k1), P(0.072, 0.064, k0), [e, 1.4, 0]);
      quad(P(0.0, 0.022, k0 + 0.02), P(0.0, 0.022, k1 - 0.02), P(0.072, 0, k1), P(0.072, 0, k0), [e * 0.4, -1, 0]);
      m.facets("absorber", [P(0.0, 0.022, k1 - 0.02), P(0.072, 0, k1), P(0.072, 0.064, k1)], [e * 0.3, 0, s]);
      m.facets("absorber", [P(0.0, 0.022, k0 + 0.02), P(0.072, 0, k0), P(0.072, 0.064, k0)], [e * 0.3, 0, -s]);
    }
  });
}

/** The plough's half outline seen from ahead at its foot and its top, d by z. */
const BLADE_FOOT: readonly Pt[] = [[0, 1.33], [0.55, 1.36], [0.98, 1.48], [1.04, 1.95]];
const BLADE_TOP: readonly Pt[] = [[0, 1.12], [0.7, 1.16], [1.24, 1.36], [1.3, 1.95]];
const BLADE_Y: Pt = [0.2, 0.7];

function frontGear(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  for (const s of [1, -1]) {
    absorber(m, X, e, s);
    m.scope("pocket", () => {
      // the cheek inside the bumper, its outer face against the hem, the floor of the cab from the hem's edge inwards
      const c = LOWER[POCKET]!, P = (d: number, y: number): Vec3 => [X(d), y, s * POCKET_Z];
      const ring: Vec3[] = [P(c[1]![0], c[1]![1]), P(c[2]![0], c[2]![1]), P(c[3]![0], c[3]![1]), P(c[4]![0], c[4]![1]), P(0.95, SEAM), P(0.95, c[1]![1])], cheek: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) cheek.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets("pocketDark", cheek, [0, 0, -s]);
      const fan: Vec3[] = [];
      for (let i = POCKET; i + 1 < LOWER.length; i++) { const a = LOWER[i]![0]!, b = LOWER[i + 1]![0]!; fan.push([X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(JOIN), BODY.B, s * POCKET_Z]); }
      const y = LOWER[POCKET]![0]![1];
      fan.push([X(0.95), y, 0], [X(0.95), y, s * POCKET_Z], [X(JOIN), BODY.B, s * POCKET_Z], [X(0.95), y, 0], [X(JOIN), BODY.B, s * POCKET_Z], [X(JOIN), BODY.B, 0]);
      m.facets("under", fan, [0, -1, 0]);
      // its ceiling out to the white panel's foot
      for (let i = 0; i < POCKET; i++) {
        const a = LOWER[i]![4]!, b = LOWER[i + 1]![4]!;
        m.facets("pocketDark", [[X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(0.95), SEAM, s * b[2]], [X(a[0]), a[1], s * a[2]], [X(0.95), SEAM, s * b[2]], [X(0.95), SEAM, s * a[2]]], [0, -1, 0]);
      }
    });
    m.scope("plough", () => {
      const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
      const at = (i: number, k: number, back: number): Vec3 => { const p = BLADE_FOOT[i]!, q = BLADE_TOP[i]!; return [X(p[1] + (q[1] - p[1]) * k + back), BLADE_Y[0] + (BLADE_Y[1] - BLADE_Y[0]) * k, s * (p[0] + (q[0] - p[0]) * k - (i === 3 ? back : 0))]; };
      for (let i = 0; i + 1 < BLADE_FOOT.length; i++) {
        const n: Vec3 = i === 2 ? [e * 0.3, -0.4, s] : [e, -0.45, s * 0.12 * i];
        for (const k of [[0, 0.1], [0.1, 1]] as Pt[]) quad(k[0] === 0 ? "ploughEdge" : "plough", at(i, k[0], 0), at(i + 1, k[0], 0), at(i + 1, k[1], 0), at(i, k[1], 0), n);
        quad("plough", at(i, 0, 0.04), at(i + 1, 0, 0.04), at(i + 1, 1, 0.04), at(i, 1, 0.04), [-n[0], -n[1], -n[2]]);
        quad("plough", at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, 0.04), at(i, 0, 0.04), [0, -1, 0]);
        quad("plough", at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1, 0.04), at(i, 1, 0.04), [0, 1, 0]);
      }
      // its arms up to the frame
      cube("under", 1.4, 2.2, 0.4, 0.56, s * 0.5, s * 0.66);
      cube("under", 1.3, 1.5, 0.45, 0.74, s * 0.72, s * 0.95);
    });
  }
  m.scope("bulkhead", () => cube("under", JOIN - 0.03, JOIN - 0.01, BODY.B + 0.01, 2.2, -1.38, 1.38));
  m.scope("pocket", () => cube("pocketDark", 0.95, 1.05, 0.5, SEAM + 0.02, -POCKET_Z, POCKET_Z));
  m.scope("coupler", () => coupler(m, X, e));
}

/** The Scharfenberg coupler: the bellows, the head with cone and cup, the contacts' box over it, hoses and the uncoupling lever. */
function coupler(m: MeshBuilder, X: At, e: number): void {
  // u toward the viewer's right
  const at = (d: number, y: number, u: number): Vec3 => [X(d), y, -e * u];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, u0: number, u1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(-e * u0, -e * u1), Math.max(-e * u0, -e * u1));
  const y = 1.02, FACE = -REACH + 0.045;
  m.rod("couplerDark", at(0.96, y, 0), at(-0.2, y, 0), 0.1, 10);
  for (let i = 0; i < 6; i++) m.rod("bellows", at(0.78 - i * 0.113, y, 0), at(0.7 - i * 0.113, y, 0), 0.19 - 0.009 * i, 9);
  cube("couplerDark", -0.4, -0.12, 0.88, 1.155, -0.2, 0.2);
  cube("couplerPlate", FACE, -0.4, 0.868, 1.165, -0.25, 0.225);
  m.rod("couplerSteel", at(FACE - 0.001, 1.02, -0.1), at(-REACH, 1.02, -0.1), 0.085, 12);
  m.rod("slotDark", at(FACE - 0.001, 1.02, 0.105), at(FACE - 0.006, 1.02, 0.105), 0.092, 14);
  for (const p of [[-0.215, 0.905], [-0.215, 1.125], [0.2, 0.905], [0.2, 1.125], [0, 1.135], [0, 0.9]] as Pt[]) m.rod("slotDark", at(FACE - 0.001, p[1], p[0]), at(FACE - 0.008, p[1], p[0]), 0.016, 6);
  // the contacts' box, its two warning signs
  cube("couplerDark", -0.42, -0.18, 1.185, 1.31, -0.235, 0.22);
  cube("contactLid", -0.44, -0.42, 1.19, 1.305, -0.225, 0.21);
  for (const u of [-0.15, 0.13]) m.facets("plugYellow", [at(-0.444, 1.215, u - 0.035), at(-0.444, 1.215, u + 0.035), at(-0.444, 1.275, u)], [e, 0, 0]);
  for (const k of [1, -1]) m.facets("displayPale", [at(-0.444, 1.245, 0), at(-0.444, 1.215, k * 0.035), at(-0.444, 1.275, k * 0.035)], [e, 0, 0]);
  const hoses: ReadonlyArray<readonly [number, number]> = [[-0.32, 0.84], [-0.4, 0.78], [0.33, 0.82]];
  for (const h of hoses) {
    const run: Vec3[] = [at(0.6, 1.0, h[0] * 1.1), at(0.2, 0.92, h[0] * 1.15), at(-0.05, h[1], h[0]), at(-0.2, h[1] + 0.08, h[0] * 0.75), at(-0.25, 1.0, h[0] * 0.62)];
    for (let j = 0; j + 1 < run.length; j++) m.rod("hoseBlack", run[j]!, run[j + 1]!, 0.026, 6);
  }
  m.rod("couplerSteel", at(-0.42, 0.86, 0.03), at(-0.44, 0.66, 0.24), 0.02, 6);
}

/** The cab from the coupler's face to the body, X the place of d behind the absorbers' front. */
export function drawNsFlirtNose(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) put(m, X, e, LOWER_SKIN, s); });
    paint(m, X, e);
    glazing(m, X, e);
    frontGear(m, X, e);
  });
}
