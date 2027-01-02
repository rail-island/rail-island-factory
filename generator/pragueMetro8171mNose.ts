// The Prague Metro 81-71M's cab (pragueMetro8171m.ts): the new glass-fibre front as one painted surface
// (seriesCab.ts, cabNose.ts), the raised dark hood and emblem panel on it, the lamps, displays and wiper, the
// bumper's two corner blocks under it, the coupler's barrel hood, the mirrors and the cab door.
//
// Measured in one adjustment of four cameras on assets/prague-metro-81-71m/ (3101 at Hradcanska, 3189 from above,
// 3315, the test track at Zlicin): 101 points, 1.3 px mean error, the scale from the 2.712 m width and the 3.662 m
// height. d behind the emblem's plane, y over the rail, lat across:
//   the moulding's joint with the body d 0.56, its seams y 3.205 and 1.69, and 1.165 in the white;
//   the bow 0.12 lat^2 out to the pillars at lat 1.12, then round to the joint;
//   the hood's arched lip y 3.385 at the middle, 3.28 at lat 1.1; the black bar y 3.0 - 3.035; the glass's foot 1.945;
//   the emblem's panel y 1.695 - 1.885, 0.045 m ahead of the glass; the dark panel's foot y 1.41 (middle) - 1.53;
//   the silver's foot y 1.20 (middle), 1.31 at lat 1.2, 1.50 at the joint;
//   the lamps y 1.595, white lat 0.74, red 0.92; the emblem 0.27 m wide, y 1.71 - 1.865; the order number lat 0.84, y 2.07;
//   the wiper from lat -0.05, y 1.90 to lat -0.93, y 2.46; the cocks lat 0.52, y 1.0;
//   the corner blocks from lat 0.80 round to d 1.0, y 0.61 - 0.905; the rod behind them y 0.70, d 0.42;
//   the barrel's rim y 1.03, d -0.29 on top, half width 0.27; the mirrors lat 1.43, y 2.34 - 2.96, d -0.2,
//   their arms from lat 1.21, y 3.055, d 0.27.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { edgeAt, type FacePaint, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { emblem } from "./pragueMetroM1Nose.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";

export type At = (d: number) => number;

/** The body's section, shared with the cars (pragueMetro8171mCar.ts): half width, bottom, skirt, belly, shoulder, crown, the roof arc. */
export const SHELL = { W: 1.356, lean: 0.996, B: 0.95, A: 0.98, Y: 1.02, S: 3.33, C: 3.662, foot: 1.316, arc: 6, arcPower: 2.6 } as const;
/** The cab moulding's joint behind the emblem's plane, and the coupling plane's reach ahead of it. */
export const JOIN = 0.56;
export const REACH = 0.32;
/** The glass's plane behind the emblem's panel. */
export const PANEL_PROUD = 0.045;
/** The pillars' inner edge: the dark mask's half width. */
export const MASK_HW = 1.12;

const DOME_FROM = 3.3;
/** The centre line's depth at height y: upright to 3.30 m, then a quarter ellipse back to the joint at the crown. */
export function faceDepth(y: number): number {
  const t = Math.min(1, Math.max(0, (y - DOME_FROM) / (SHELL.C - DOME_FROM)));
  return PANEL_PROUD + (JOIN - PANEL_PROUD) * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
}

const BOW = 0.12;
const CORNER = SHELL.W - MASK_HW;
/** How far the face falls back from its centre line at lateral distance l of the full-width plan: the bow, then the rounded pillar to the joint. */
export function planDepth(l: number): number {
  if (l <= MASK_HW) return BOW * l * l;
  const t = Math.min(1, (l - MASK_HW) / CORNER);
  const b = BOW * MASK_HW * MASK_HW;
  return b + (JOIN - PANEL_PROUD - b) * (1 - Math.sqrt(Math.max(0, 1 - t * t)) + 0.174 * t * (1 - t));
}

/** The roof arc's points [half width, y] from the shoulder to the crown, as the body lofts them (sliceBody.ts). */
const ARC: Pt[] = Array.from({ length: SHELL.arc + 1 }, (_, i): Pt => {
  const t = (i / SHELL.arc) * (Math.PI / 2), q = 2 / SHELL.arcPower;
  return [i === SHELL.arc ? 0 : SHELL.W * SHELL.lean * Math.cos(t) ** q, SHELL.S + (SHELL.C - SHELL.S) * Math.sin(t) ** q];
});
/** The body's half width at height y. */
export function halfAt(y: number): number {
  if (y <= SHELL.S) return SHELL.W * (1 - ((1 - SHELL.lean) * (Math.max(y, SHELL.Y) - SHELL.Y)) / (SHELL.S - SHELL.Y));
  for (let i = 1; i < ARC.length; i++) {
    const a = ARC[i - 1]!, b = ARC[i]!;
    if (y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  }
  return 0;
}
/** The roof's height at half width z. */
export function roofAt(z: number): number {
  const a = Math.abs(z);
  for (let i = 1; i < ARC.length; i++) {
    const p = ARC[i - 1]!, q = ARC[i]!;
    if (a >= q[0]) return p[1] + ((q[1] - p[1]) * Math.max(0, p[0] - a)) / (p[0] - q[0]);
  }
  return SHELL.C;
}

/** The face's depth at (lat, y): the plan's fall drawn in with the dome, so that every height reaches the joint at the body's own width. */
function reshape(lat: number, y: number): number {
  const hw = Math.max(1e-6, halfAt(y)), p = faceDepth(y);
  return Math.min(JOIN, p + planDepth(Math.min(SHELL.W, (lat * SHELL.W) / hw)) * ((JOIN - p) / (JOIN - PANEL_PROUD)));
}

/** The paint's curved edges by lateral distance: the silver's foot, the dark panel's foot, the hood's arched lip. */
export const SILVER_FOOT: Pt[] = [[0, 1.2], [0.47, 1.212], [0.8, 1.238], [1.05, 1.272], [1.2, 1.312], [1.28, 1.37], [1.325, 1.43], [SHELL.W * 0.999, 1.5]];
export const MASK_FOOT: Pt[] = [[0, 1.41], [0.47, 1.425], [0.8, 1.457], [1.03, 1.492], [1.09, 1.512], [1.12, 1.545]];
export const HOOD_LIP: Pt[] = [[0, 3.385], [0.44, 3.373], [0.77, 3.345], [1.13, 3.277]];
/** The emblem panel's foot and head. */
export const PANEL_Y: Pt = [1.695, 1.885];
const SEAM_TOP = 3.205;
/** The glass between the panel and the black bar, the display's glass over it. */
export const GLASS_Y: Pt = [1.945, 3.0];
const DISPLAY_FOOT = 3.035;
const GLASS_HW = 1.092;

const lat = (q: NoseQuery): number => Math.abs(q.lat);
const LAYERS: NoseLayer[] = [
  { mat: "silver", name: "silver pillars", where: { y: [1.19, SHELL.C] }, inside: (q) => q.y >= edgeAt(SILVER_FOOT, lat(q)) },
  { mat: "silverLow", name: "silver band", where: { y: [1.19, PANEL_Y[0]] }, inside: (q) => q.y >= edgeAt(SILVER_FOOT, lat(q)) && q.y < PANEL_Y[0] },
  { mat: "lampPanel", name: "lamp panel", where: { face: true, y: [1.4, PANEL_Y[1]] }, inside: (q) => lat(q) <= MASK_HW + 1e-4 && q.y >= edgeAt(MASK_FOOT, lat(q)) && q.y < PANEL_Y[1] },
  { mat: "black", name: "screen surround", where: { face: true, y: [PANEL_Y[1], 3.4] }, inside: (q) => lat(q) <= MASK_HW + 1e-4 && q.y >= PANEL_Y[1] && q.y < edgeAt(HOOD_LIP, lat(q)) },
  { mat: "hoodShade", name: "under the hood", where: { face: true, y: [3.27, SHELL.C] }, inside: (q) => lat(q) <= MASK_HW + 1e-4 && q.y >= edgeAt(HOOD_LIP, lat(q)) },
  // the hood stands over the rest of the dome: nothing drawn behind it
  { mat: NOSE_HOLE, name: "behind the hood", where: { face: true, y: [3.27, SHELL.C] }, inside: (q) => lat(q) <= 1.09 && q.y >= edgeAt(HOOD_LIP, lat(q)) + 0.03 },
  { mat: "cabGlass", name: "front glass", where: { face: true, y: GLASS_Y }, inside: (q) => lat(q) <= GLASS_HW },
  { mat: "displayGlass", name: "display glass", where: { face: true, y: [DISPLAY_FOOT, 3.4] }, inside: (q) => lat(q) <= GLASS_HW && q.y < edgeAt(HOOD_LIP, lat(q)) - 0.018 },
];

const DOME_ROWS: number[] = [...ARC.slice(0, -1).map((p) => p[1]), 3.38, 3.49, 3.56, 3.645];
const PROFILE: Pt[] = [...new Set([SHELL.B, DOME_FROM, ...DOME_ROWS, SHELL.C])].sort((a, b) => a - b).map((y): Pt => [y, faceDepth(y)]);
export const M8171_FACE_PROFILE: Pt[] = PROFILE;

export const M8171_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN, reach: REACH, roofFrom: 9,
  cols: [5, 6, 1, 1], tolerance: 0.008, rowCrossings: true,
  profile: PROFILE,
  corner: [[SHELL.B, CORNER], [SHELL.S, CORNER], [SHELL.C, 0.2]],
  reshape: (l, y) => reshape(l, y),
  rows: [...new Set([SHELL.B, SHELL.A, SHELL.Y, 1.5, PANEL_Y[0], PANEL_Y[1], 2.5, DOME_FROM, ...DOME_ROWS, SHELL.C])].sort((a, b) => a - b),
  panes: [],
  layers: LAYERS,
  fittings: faceFittings,
};

export const facePaint = (number: string): FacePaint => ({
  sides: [[SHELL.B, SHELL.C, "white"]], face: [[SHELL.B, SHELL.C, "white"]], roof: "roof", skirt: "white", S: SHELL.S, A: SHELL.A, number,
});

// ---------------------------------------------------------------------------
// On the face

const off = (p: Vec3, n: Vec3, k: number): Vec3 => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k];
const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
/** A point `proud` off the face at (lat, y). */
const on = (n: CabNose, l: number, y: number, proud: number): Vec3 => { const u = n.uAt(l, y); return off(n.at(u, y).p, n.normal(u, y), proud); };

/** A line on the face through (lat, y) points, h high. */
function ribbon(m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], h: number, proud: number): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!;
    quad(m, mat, on(n, a[0], a[1] - h / 2, proud), on(n, b[0], b[1] - h / 2, proud), on(n, b[0], b[1] + h / 2, proud), on(n, a[0], a[1] + h / 2, proud), n.normal(n.uAt((a[0] + b[0]) / 2, a[1]), a[1]));
  }
}

const mirrorPts = (half: readonly number[]): number[] => [...half.slice(1).map((v) => -v).reverse(), ...half];
const box = (l0: number, l1: number, y0: number, y1: number): Pt[] => [[l0, y0], [l1, y0], [l1, y1], [l0, y1]];

/** The dark hood over the display: a shell standing 28 mm off the face from its arched lip up over the dome to the joint, its underside in shade. */
export const HOOD_PROUD = 0.028;
function hood(m: MeshBuilder, n: CabNose): void {
  const lats = mirrorPts([0, 0.25, 0.5, 0.75, 0.95, 1.118]), rows = 7;
  const grid: Vec3[][] = [], skin: Vec3[] = [], sunk: Vec3[][] = [];
  for (const l of lats) {
    const a = edgeAt(HOOD_LIP, Math.abs(l)), b = roofAt(l), col: Vec3[] = [], deep: Vec3[] = [];
    for (let j = 0; j <= rows; j++) {
      // closer rows toward the crown, where the dome turns
      const t = j / rows, y = a + (b - a) * (1 - (1 - t) ** 1.7), u = n.uAt(l, y);
      const nn: Vec3 = j === rows ? [0, 1, 0] : n.normal(u, y);
      col.push(off(n.at(u, y).p, nn, HOOD_PROUD));
      deep.push(off(n.at(u, y).p, nn, -0.022));
      if (j === 0) skin.push(off(n.at(u, y).p, nn, -0.004));
    }
    grid.push(col);
    sunk.push(deep);
  }
  const out: Vec3 = [1, 0.8, 0];
  for (let i = 0; i + 1 < lats.length; i++) {
    const p = grid[i]!, q = grid[i + 1]!;
    for (let j = 0; j < rows; j++) quad(m, "hoodDark", p[j]!, q[j]!, q[j + 1]!, p[j + 1]!, out);
    quad(m, "hoodShade", skin[i]!, skin[i + 1]!, q[0]!, p[0]!, [0.2, -1, 0]);
    // the rear edge, a step down onto the roof
    const a = p[rows]!, b = q[rows]!;
    quad(m, "hoodDark", a, b, [b[0], b[1] - 0.05, b[2]], [a[0], a[1] - 0.05, a[2]], [-1, 0, 0]);
  }
  // the edges beside the pillars, sunk into the skin under them
  for (const i of [0, lats.length - 1]) for (let j = 0; j < rows; j++) quad(m, "hoodShade", grid[i]![j]!, grid[i]![j + 1]!, sunk[i]![j + 1]!, sunk[i]![j]!, [0, 0, -lats[i]!]);
}

/** The panel with the emblem, a curved board standing ahead of the glass and the lamps. */
function emblemPanel(m: MeshBuilder, n: CabNose): void {
  const lats = mirrorPts([0, 0.28, 0.56, 0.84, 1.06, 1.125]);
  const y0 = PANEL_Y[0], y1 = PANEL_Y[1];
  const proud = (l: number): number => (Math.abs(l) > 1.1 ? PANEL_PROUD * 0.55 : PANEL_PROUD);
  for (let i = 0; i + 1 < lats.length; i++) {
    const a = lats[i]!, b = lats[i + 1]!, pa = proud(a), pb = proud(b);
    const nn = n.normal(n.uAt((a + b) / 2, y0), y0);
    const A = on(n, a, y0 + 0.008, pa), B = on(n, b, y0 + 0.008, pb), C = on(n, b, y1 - 0.01, pb), D = on(n, a, y1 - 0.01, pa);
    quad(m, "facePanel", A, B, C, D, nn);
    quad(m, "panelLip", D, C, on(n, b, y1, -0.004), on(n, a, y1, -0.004), [0.3, 1, 0]);
    quad(m, "hoodShade", A, B, on(n, b, y0, -0.004), on(n, a, y0, -0.004), [0.3, -1, 0]);
  }
  for (const l of [lats[0]!, lats[lats.length - 1]!]) quad(m, "facePanel", on(n, l, y0 + 0.008, proud(l)), on(n, l, y1 - 0.01, proud(l)), on(n, l, y1, -0.004), on(n, l, y0, -0.004), [0.2, 0, -l]);
}

/** A rounded rectangle about its centre, counter-clockwise. */
function roundRing(w: number, h: number, r: number, k = 2): Pt[] {
  const out: Pt[] = [];
  const c: ReadonlyArray<readonly [number, number]> = [[w / 2 - r, h / 2 - r], [r - w / 2, h / 2 - r], [r - w / 2, r - h / 2], [w / 2 - r, r - h / 2]];
  for (let q = 0; q < 4; q++) for (let j = 0; j <= k; j++) { const a = (q + j / k) * (Math.PI / 2); out.push([c[q]![0] + r * Math.cos(a), c[q]![1] + r * Math.sin(a)]); }
  return out;
}

/** The lamp pairs' places: [lat of the unit, of the white lamp, of the red one], y. */
export const LAMPS = { unit: 0.835, head: 0.74, tail: 0.922, y: 1.595 } as const;

const words = (text: string, u: number, y: number, h: number, w: number, gap: number, t: number): Pt[] => strokeText(text, u - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, t);

function faceFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("hood", () => hood(m, n));
  m.scope("emblem panel", () => emblemPanel(m, n));
  m.scope("emblem", () => n.decal("emblemWhite", emblem(1.866, 0.136), PANEL_PROUD + 0.006));
  m.scope("lamps", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right unit" : "left unit", () => {
      const at = { lat: s * LAMPS.unit, y: LAMPS.y };
      // the recess's pale lip, the black unit, the two square lamps in their bezels
      n.plate("panelLip", at.lat, at.y - 0.004, roundRing(0.42, 0.182, 0.03), 0.014, 0.03, at);
      n.plate("black", at.lat, at.y, roundRing(0.4, 0.166, 0.025), 0.019, 0.02, at);
      m.scope("head", () => {
        n.plate("lampRim", s * LAMPS.head, at.y, roundRing(0.136, 0.136, 0.022), 0.03, 0.02, at);
        n.plate("lampHead", s * LAMPS.head, at.y, roundRing(0.112, 0.112, 0.018), 0.035, 0.01, at);
      });
      m.scope("tail", () => {
        n.plate("redRim", s * LAMPS.tail, at.y, roundRing(0.15, 0.15, 0.022), 0.03, 0.02, at);
        n.plate("lampRed", s * LAMPS.tail, at.y, roundRing(0.122, 0.122, 0.018), 0.035, 0.01, at);
      });
    });
  });
  m.scope("displays", () => {
    n.decal("led", words("Nemocnice Motol", 0.03, 3.085, 0.13, 0.066, 0.0233, 0.018), 0.005);
    const b = box(0.7, 0.98, 1.965, 2.16);
    n.decal("black", [b[0]!, b[1]!, b[2]!, b[0]!, b[2]!, b[3]!], 0.004);
    n.decal("led", words("6", 0.84, 2.0, 0.13, 0.085, 0, 0.022), 0.007);
  });
  m.scope("wiper", () => {
    n.decal("wiper", [[-0.055, 1.89], [-0.03, 1.92], [-0.59, 2.265], [-0.055, 1.89], [-0.59, 2.265], [-0.605, 2.24]], 0.05);
    n.decal("wiper", [[-0.5, 2.18], [-0.485, 2.215], [-0.925, 2.47], [-0.5, 2.18], [-0.925, 2.47], [-0.94, 2.445]], 0.04);
    n.plate("wiper", -0.045, 1.905, box(-0.035, 0.035, -0.022, 0.022), 0.055, 0.06);
  });
  m.scope("seams", () => {
    for (const s of [-1, 1]) {
      const run = (y: number): Pt[] => [1.128, 1.165, 1.2, 1.235, 1.27, 1.295, 1.32, 1.337, 1.3499].map((l): Pt => [s * l, y]);
      ribbon(m, n, "gap", run(SEAM_TOP), 0.01, 0.005);
      ribbon(m, n, "gap", run(PANEL_Y[0]), 0.008, 0.005);
    }
    ribbon(m, n, "gap", mirrorPts([0, 0.28, 0.56, 0.84, 1.12, 1.165, 1.2, 1.235, 1.27, 1.295, 1.32, 1.337, 1.352]).map((l): Pt => [l, 1.167 - 0.02 * (l / SHELL.W) ** 2]), 0.009, 0.005);
  });
  m.scope("cocks", () => {
    // the red and the blue cock's handles out of the bumper's foot
    for (const s of [-1, 1]) {
      const a = on(n, s * (s < 0 ? 0.565 : 0.63), 0.955, 0.02), b = on(n, s * (s < 0 ? 0.455 : 0.52), 1.05, 0.045);
      m.rod(s < 0 ? "cockRed" : "cockBlue", a, b, 0.014, 5);
      m.rod(s < 0 ? "cockRed" : "cockBlue", a, [a[0] - 0.05, a[1] + 0.01, a[2]], 0.012, 5);
    }
  });
}

// ---------------------------------------------------------------------------
// Under and beside the face

/** The bumper's corner blocks: lat of the inner edge, foot, head, and how far they run back along the side. */
export const BLOCK = { lat: 0.8, y0: 0.61, y1: 0.905, rear: 1.0 } as const;
const BLOCK_BACK = 0.02;

/** A block's outline from its inner edge round the corner to the side's rear, [lat, d] and the outward direction there. */
const BLOCK_PATH: ReadonlyArray<readonly [number, number, number, number]> = (() => {
  const pts: Pt[] = [0.8, 0.96, 1.12, 1.19, 1.25, 1.3, 1.335, 1.3515].map((l): Pt => [l, PANEL_PROUD + BLOCK_BACK + planDepth(l) * ((JOIN - PANEL_PROUD - BLOCK_BACK) / (JOIN - PANEL_PROUD))]);
  pts.push([SHELL.W, JOIN], [SHELL.W, BLOCK.rear]);
  return pts.map((p, i): readonly [number, number, number, number] => {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!;
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0], p[1], (b[1] - a[1]) / k, -(b[0] - a[0]) / k];
  });
})();

function cornerBlock(m: MeshBuilder, X: At, s: number, number: string): void {
  // heights with the foot tucked in under the block
  const rows: ReadonlyArray<readonly [number, number]> = [[BLOCK.y0, 0.075], [0.625, 0.035], [0.66, 0.008], [0.7, 0], [BLOCK.y1, 0]];
  const P = (i: number, j: number): Vec3 => { const q = BLOCK_PATH[i]!, r = rows[j]!; return [X(q[1] - q[3] * r[1]), r[0], s * (q[0] - q[2] * r[1])]; };
  const N = (i: number): Vec3 => { const q = BLOCK_PATH[i]!; return [-q[3], 0, s * q[2]]; };
  const last = BLOCK_PATH.length - 1, top = rows.length - 1;
  const inner = (y: number, d: number): Vec3 => [X(d), y, s * BLOCK.lat];
  m.scope("skin", () => {
    for (let i = 0; i < last; i++) {
      const a = N(i), b = N(i + 1), n: Vec3 = [a[0] + b[0], 0, a[2] + b[2]];
      for (let j = 0; j < top; j++) quad(m, "white", P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), j < 2 ? [n[0], -1, n[2]] : n);
      // the head and the foot closed across to the inner rear corner
      m.facets("white", [P(i, top), P(i + 1, top), inner(BLOCK.y1, BLOCK.rear)], [0, 1, 0]);
      m.facets("under", [P(i, 0), P(i + 1, 0), inner(BLOCK.y0, BLOCK.rear)], [0, -1, 0]);
    }
    const back = (y: number): Vec3 => inner(y, BLOCK.rear);
    for (let j = 0; j < top; j++) {
      quad(m, "white", P(0, j), P(0, j + 1), back(rows[j + 1]![0]), back(rows[j]![0]), [0, 0, -s]);
      quad(m, "under", P(last, j), P(last, j + 1), back(rows[j + 1]![0]), back(rows[j]![0]), [-1, 0, 0]);
    }
  });
  // in the slit over the block: the dark joint set in under the bumper
  m.scope("slit", () => {
    const S = (i: number, y: number): Vec3 => { const q = BLOCK_PATH[i]!; return [X(q[1] - q[3] * 0.05), y, s * (q[0] - q[2] * 0.05)]; };
    for (let i = 0; i < last; i++) { const a = N(i), b = N(i + 1); quad(m, "gap", S(i, 0.89), S(i + 1, 0.89), S(i + 1, 0.962), S(i, 0.962), [a[0] + b[0], 0, a[2] + b[2]]); }
  });
  if (s < 0) return;
  m.scope("running number", () => blockNumber(m, X, number));
}

/** The running number on the viewer's left block. */
function blockNumber(m: MeshBuilder, X: At, number: string): void {
  const tris = words(number, -1.045, 0.787, 0.088, 0.05, 0.0165, 0.014);
  const at = (l: number): number => {
    const a = Math.abs(l);
    for (let i = 1; i < BLOCK_PATH.length; i++) { const p = BLOCK_PATH[i - 1]!, q = BLOCK_PATH[i]!; if (a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); }
    return JOIN;
  };
  m.facets("ink", tris.map((t): Vec3 => [X(at(t[0]) - 0.005), t[1], -t[0]]), [1, 0, 0]);
}

/** The coupler's hood: a half barrel out of the bumper, its rim cut back toward its feet, dark inside. */
export const BARREL = { hw: 0.27, top: 1.17, rim: -0.29 } as const;
function barrel(m: MeshBuilder, X: At): void {
  const n = 12, foot = 0.68;
  // the section [lat, y] at its root and at its rim: two upright cheeks under an arch
  const ring = (top: number, hw: number, k: number): Pt[] => {
    const c = top - hw, out: Pt[] = [[hw, foot]];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; out.push([hw * Math.cos(a), c + hw * Math.sin(a)]); }
    out.push([-hw, foot]);
    return out.map((p): Pt => [p[0] * k, p[1]]);
  };
  const back = ring(BARREL.top, BARREL.hw, 1), mid = ring(1.13, 0.268, 1), front = ring(1.035, 0.255, 1);
  const inB = ring(1.1, 0.235, 1), inF = ring(1.008, 0.232, 1);
  // the rim leans: forward on top, back at the feet
  const rim = (y: number): number => BARREL.rim + Math.max(0, 1.035 - y) * 0.55;
  const cut = (p: Pt, d: number): Vec3 => [X(d), p[1], -p[0]];
  const C = 0.86;
  for (let i = 0; i + 1 < back.length; i++) {
    const a0 = back[i]!, b0 = back[i + 1]!, a1 = mid[i]!, b1 = mid[i + 1]!, a2 = front[i]!, b2 = front[i + 1]!;
    const o: Vec3 = [0.15, (a1[1] + b1[1]) / 2 - C + (i === 0 || i === back.length - 2 ? -((a1[1] + b1[1]) / 2 - C) : 0), -(a1[0] + b1[0]) / 2];
    quad(m, "barrel", cut(a0, 0.16), cut(b0, 0.16), cut(b1, -0.1), cut(a1, -0.1), o);
    quad(m, "barrel", cut(a1, -0.1), cut(b1, -0.1), cut(b2, rim(b2[1])), cut(a2, rim(a2[1])), o);
    const p = inF[i]!, q = inF[i + 1]!, r = inB[i]!, t = inB[i + 1]!;
    quad(m, "gap", cut(a2, rim(a2[1])), cut(b2, rim(b2[1])), cut(q, rim(q[1]) + 0.004), cut(p, rim(p[1]) + 0.004), [1, 0, 0]);
    quad(m, "under", cut(p, rim(p[1]) + 0.004), cut(q, rim(q[1]) + 0.004), cut(t, 0.16), cut(r, 0.16), [-o[0], -o[1], -o[2]]);
  }
  // the ring at its root, the cheeks' feet
  for (let i = 0; i + 1 < back.length; i++) quad(m, "under", cut(back[i]!, 0.16), cut(back[i + 1]!, 0.16), cut(inB[i + 1]!, 0.16), cut(inB[i]!, 0.16), [-1, 0, 0]);
  for (const i of [0, back.length - 1]) {
    const a = back[i]!, f = front[i]!, g = inF[i]!, h = inB[i]!;
    m.facets("barrel", [cut(a, 0.16), cut(mid[i]!, -0.1), cut(f, rim(f[1])), cut(a, 0.16), cut(f, rim(f[1])), cut(g, rim(g[1]) + 0.004), cut(a, 0.16), cut(g, rim(g[1]) + 0.004), cut(h, 0.16)], [0, -1, 0]);
  }
}

/** The bumper's blocks, the dark opening between them with its rod and plate, and the coupler's hood. */
export function bumper(m: MeshBuilder, X: At, number: string): void {
  // model +Z is the viewer's left
  m.scope("corner blocks", () => { for (const s of [1, -1]) m.scope(s > 0 ? "left" : "right", () => { cornerBlock(m, X, s, number); }); });
  m.scope("opening", () => {
    const x0 = X(0.95), x1 = X(0.5);
    block(m, "under", Math.min(x0, x1), Math.max(x0, x1), 0.6, 0.97, -0.79, 0.79);
    // over the corner blocks, under the floor
    block(m, "under", X(0.998), X(0.6), 0.893, 0.972, -1.303, 1.303);
    m.rod("rodSteel", [X(0.4), 0.7, 0.8], [X(0.4), 0.7, 0], 0.018, 6);
    // the grey plate beside the block on the viewer's right
    const a = X(0.5), b = X(0.22);
    block(m, "recessPlate", Math.min(a, b), Math.max(a, b), 0.6, 0.925, -0.805, -0.655);
  });
  m.scope("coupler hood", () => barrel(m, X));
}

/** The mirrors: a ribbed foot on the pillar, the arm forward and out, the long housing hanging from it. */
export function mirrors(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
    m.rod("mirror", p(0.33, 3.055, 1.2), p(0.2, 3.055, 1.265), 0.07, 8);
    m.rod("mirror", p(0.21, 3.055, 1.26), p(-0.12, 3.045, 1.425), 0.043, 6);
    m.rod("mirror", p(-0.11, 3.06, 1.42), p(-0.18, 2.94, 1.43), 0.043, 6);
    const ring = (k: number, d: number): Ring => {
      const q: Pt[] = [[-0.05, -0.07], [-0.03, -0.095], [0.03, -0.095], [0.05, -0.07], [0.05, 0.07], [0.03, 0.095], [-0.03, 0.095], [-0.05, 0.07]];
      const r = q.map((t): [number, number] => [X(d) - e * t[0] * k, s * (1.43 + t[1] * k)]);
      return s * e < 0 ? r.map((_, i) => r[r.length - 1 - i]!) : r;
    };
    const low = ring(0.8, -0.185), feet: Vec3[] = [];
    for (let i = 1; i + 1 < low.length; i++) for (const q of [low[0]!, low[i]!, low[i + 1]!]) feet.push([q[0], 2.335, q[1]]);
    m.facets("mirror", feet, [0, -1, 0]);
    m.loft("mirror", low, 2.335, ring(1, -0.185), 2.38, false);
    m.loft("mirror", ring(1, -0.185), 2.38, ring(1, -0.2), 2.93, false);
    m.loft("mirror", ring(1, -0.2), 2.93, ring(0.75, -0.19), 2.98);
    // the glass looks back along the car
    const g = (z: number, y: number): Vec3 => [X(-0.143 - 0.015 * ((y - 2.38) / 0.55)), y, s * z];
    quad(m, "mirrorFace", g(1.36, 2.42), g(1.5, 2.42), g(1.5, 2.9), g(1.36, 2.9), [-e, 0, 0]);
  });
}

/** The coupler's face in its hood: a round flange with a cone and a socket, its shank back into the opening. */
export function cabCoupler(m: MeshBuilder, X: At, y: number): void {
  const drum = (mat: string, r0: number, d0: number, r1: number, d1: number, n: number, z: number, yy: number): void => {
    const a = ngon(n, r0, Math.PI / n, z, yy), b = ngon(n, r1, Math.PI / n, z, yy), xa = X(d0), xb = X(d1);
    if (xa < xb) m.sweep(mat, "x", a, xa, b, xb); else m.sweep(mat, "x", b, xb, a, xa);
  };
  drum("couplerSteel", 0.1, 0.5, 0.12, -0.16, 10, 0, y);
  drum("coupler", 0.2, -0.16, 0.2, -0.265, 14, 0, y);
  // the cone to the viewer's left, the socket to the right
  drum("couplerSteel", 0.095, -0.26, 0.035, -REACH, 10, 0.085, y);
  drum("couplerSteel", 0.092, -0.255, 0.092, -0.272, 10, -0.085, y);
  drum("under", 0.07, -0.26, 0.07, -0.277, 10, -0.085, y);
  for (const q of [-0.155, 0.155]) drum("couplerSteel", 0.026, -0.25, 0.026, -0.282, 6, 0, y + q);
  const a = X(-0.02), b = X(-0.2);
  block(m, "under", Math.min(a, b), Math.max(a, b), y - 0.29, y - 0.15, -0.15, 0.15);
  for (const z of [-0.5, 0.5]) {
    // the two cylinders hanging beside it (the test track)
    m.rod("coupler", [X(0.3), 0.3, z], [X(0.3), 0.62, z], 0.05, 8);
    m.rod("under", [X(0.3), 0.22, z], [X(0.3), 0.3, z], 0.028, 6);
  }
  const c = X(0.34), d = X(0.26);
  block(m, "under", Math.min(c, d), Math.max(c, d), 0.6, 0.64, ...side(1, -0.62, 0.62));
}
