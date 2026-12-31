// The cab of the X 73500 (assets/sncf-x73500/SOURCES.md), measured with cameras fitted jointly to six
// photographs - X 73595 (Moreuil), a Pays de la Loire unit (Nantes), X 73547 (Mulhouse), X 73902
// (Muellheim), X 73908 and an Offenburg pair: 46 landmarks agree within 1 - 4 px, 1 - 3 cm. Heights
// above the rail, d metres behind the tip, z across. The X 73900 has the same moulding.
//
// Its surfaces: one front running from the blue lip over the coupler through the lamp panel, the grey
// strip and the windscreen into the dome, its corners turned back to the blue band's rear edge; the
// flank behind that edge, dark glazing between silver, up to the joint with the body 3.5 m behind the
// tip; the engine housing under it, its top line sweeping down from the lip's corner; the bumper round
// the coupler's opening, falling back to the plough.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { laid, painted, put, rect, ribbon, word, type Face, type Field, type Poly } from "./frRegiolisNose.ts";

type At = (d: number) => number;
/** The joint between the cab's moulding and the body; the coupling plane ahead of the tip. */
export const JOIN = 3.5;
export const REACH = 0.5;
/** The dark glazing's sill and head on the cab's flank and the body behind it. */
export const BAND: Pt = [1.82, 2.905];
/** The roof's section from the side's top edge to the crown, [z, y], which the dome runs into. */
export const ROOF: Pt[] = [[1.385, 3.1], [1.323, 3.44], [1.2, 3.55], [1.1, 3.595], [1.0, 3.63], [0.72, 3.69], [0.35, 3.725], [0, 3.73]];

// ---------------------------------------------------------------------------
// the front, row by row from the lip up to the joint: the middle's [d, y], the screen's side edge, the
// blue band's rear edge; the rows over the screen name every point across

const FRONT: ReadonlyArray<readonly [Pt, Vec3, Vec3]> = [
  [[0.045, 1.47], [0.169, 1.47, 0.89], [0.668, 1.467, 1.19]],
  [[0.12, 1.593], [0.241, 1.593, 0.885], [0.69, 1.62, 1.2]],
  [[0.25, 1.79], [0.36, 1.79, 0.878], [0.75, 1.83, 1.205]],
  [[0.37, 1.984], [0.472, 1.984, 0.872], [0.835, 2.0, 1.21]],
  [[0.57, 2.195], [0.674, 2.195, 0.85], [0.95, 2.2, 1.214]],
  [[1.0, 2.6], [1.1, 2.6, 0.84], [1.29, 2.6, 1.225]],
  [[1.45, 3.0], [1.55, 3.0, 0.829], [1.7, 2.9, 1.24]],
];
const DOME: Vec3[][] = [
  [[1.93, 3.388, 0], [1.945, 3.388, 0.41], [1.99, 3.388, 0.819], [2.02, 3.365, 0.92], [2.02, 3.32, 1.02], [2.0, 3.235, 1.14], [1.95, 3.1, 1.24]],
  [[2.3, 3.585, 0], [2.305, 3.575, 0.4], [2.32, 3.535, 0.79], [2.33, 3.5, 0.91], [2.33, 3.44, 1.01], [2.31, 3.37, 1.13], [2.27, 3.26, 1.24]],
  [[2.65, 3.672, 0], [2.65, 3.662, 0.38], [2.65, 3.622, 0.77], [2.65, 3.575, 0.94], [2.65, 3.52, 1.04], [2.63, 3.45, 1.15], [2.6, 3.33, 1.265]],
  [[3.05, 3.715, 0], [3.05, 3.706, 0.36], [3.05, 3.668, 0.74], [3.05, 3.615, 0.97], [3.05, 3.57, 1.08], [3.04, 3.505, 1.18], [3.0, 3.39, 1.298]],
  [[JOIN, 3.73, 0], [JOIN, 3.725, 0.35], [JOIN, 3.69, 0.72], [JOIN, 3.63, 1.0], [JOIN, 3.595, 1.1], [JOIN, 3.55, 1.2], [JOIN, 3.44, 1.323]],
];

/** The body's half width at height y, at the joint and all along behind it. */
export const HALF = 1.456;
export const CREASE = 0.9;
export const bodyHalf = (y: number): number => HALF * (1 - (0.031 * (y - CREASE)) / 2.05);
/** The flank's level lines from the blue edge back to the joint: the place on the edge, the height at the joint. */
const FLANK_LINES: ReadonlyArray<readonly [Vec3, number]> = [
  [[1.7, 2.9, 1.24], BAND[1]], [[1.29, 2.6, 1.225], 2.6], [[0.95, 2.2, 1.214], 2.2], [[0.835, 2.0, 1.21], 2.0],
  [[0.75, 1.83, 1.205], BAND[0]], [[0.69, 1.62, 1.2], 1.55], [[0.668, 1.467, 1.19], 1.25],
];
/** The columns along the flank: shares of the way from the blue edge to the joint, the cap's rows over them. */
const SHARES: readonly number[] = [0, 0.139, 0.317, 0.5, 0.722, 1];
/** The housing's top line behind the lip's corner, [d, y]: silver over it, grey under it. */
export const HOUSING: Pt[] = [[0.668, 1.467], [1.06, 1.287], [1.57, 1.165], [2.08, 1.08], [2.71, 0.998], [JOIN, 0.96]];
/** The bumper and the housing's vertical seam, from the lip's corner down to the hem: [middle d, the opening's edge, the seam]. */
const BUMPER: ReadonlyArray<readonly [number, Vec3, Vec3]> = [
  [0.045, [0.169, 1.47, 0.89], [0.668, 1.467, 1.19]],
  [0.09, [0.19, 1.133, 0.87], [0.71, 1.133, 1.18]],
  [0.17, [0.27, 0.8, 0.84], [0.72, 0.8, 1.145]],
  [0.3, [0.4, 0.62, 0.82], [0.7, 0.62, 1.085]],
  [0.45, [0.55, 0.47, 0.8], [0.74, 0.47, 1.0]],
];
/** The coupler's opening: its half width and foot. */
const OPEN = { z: 0.84, foot: 0.8 } as const;

const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** A triangle facing away from a place inside the cab. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Face[]): void {
  const u = minus(b, a), v = minus(c, a);
  const q: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(q[0], q[1], q[2]);
  if (l < 1e-6) return;
  const d = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3;
  const k = q[0] * (d - Math.max(2.4, d)) + q[1] * (y - Math.min(2.3, Math.max(1.1, y))) + q[2] * z < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The cells between the rows of a grid; `paint` names a cell's colour ("" leaves it open). */
function cells(g: ReadonlyArray<readonly Vec3[]>, paint: (row: number, column: number) => string): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!, ac = minus(a, c), bd = minus(b, d);
    if (Math.hypot(ac[0], ac[1], ac[2]) <= Math.hypot(bd[0], bd[1], bd[2])) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
  }
  return out;
}
/** The rounded corner from the front's edge a to the flank's b, three points between them. */
function corner(a: Vec3, b: Vec3): Vec3[] {
  const c: Vec3 = [a[0] + (b[0] - a[0]) * 0.2, (a[1] + b[1]) / 2, a[2] + (b[2] - a[2]) * 0.92];
  return [0.3, 0.55, 0.8].map((t): Vec3 => mix(mix(a, c, t), mix(c, b, t), t));
}

/** The front's rows: the middle, half way, the screen's edge, the corner, the blue band's rear edge. */
const SKIN: Vec3[][] = [
  ...FRONT.map((r): Vec3[] => { const m = r[0], a = r[1]; return [[m[0], m[1], 0], [m[0] + (a[0] - m[0]) * 0.22, a[1], a[2] / 2], a, ...corner(a, r[2]), r[2]]; }),
  ...DOME,
];
const TOP = FRONT.length;
const FRONT_FACES = cells(SKIN, (r, j) => (j > 1 || r === 0 || r >= TOP ? "blue" : r < 3 ? "lampPanel" : r === 3 ? "strip" : "screenGlass"));
/** The lip hanging under the front between the notches. */
const LIP: Vec3[][] = [[[0, 1.38, 0], [0.03, 1.38, 0.445], [0.136, 1.385, 0.888]], [SKIN[0]![0]!, SKIN[0]![1]!, SKIN[0]![2]!]];
const LIP_FACES = cells(LIP, () => "blue");
const FACE = [...FRONT_FACES, ...LIP_FACES];

/** A place on the flank's level line, the half width swelling back to the joint's. */
function flankPoint(a: Vec3, y: number, z: number, t: number): Vec3 {
  const q = (1 - t) * (1 - t);
  return [a[0] + (JOIN - a[0]) * t, a[1] + (y - a[1]) * t, z - (z - a[2]) * q];
}
const FLANK: Vec3[][] = [
  [FRONT[6]![2], ...DOME.map((r) => r[6]!)],
  ...FLANK_LINES.map((l): Vec3[] => SHARES.map((t) => flankPoint(l[0], l[1], bodyHalf(l[1]), t))),
  // the housing's top line; the flank stands on it
  HOUSING.map((p, i): Vec3 => [p[0], p[1], 1.45 - (1.45 - 1.19) * (1 - SHARES[i]!) ** 2]),
];
const FLANK_FACES = cells(FLANK, (r) => (r > 0 && r < 5 ? "panel" : "silver"));

/** The housing: each column of its top line down to the hem, the last one rounding under behind the grilles. */
const HOUSING_GRID: Vec3[][] = FLANK[FLANK.length - 1]!.map((p, i): Vec3[] => {
  if (i === 0) return BUMPER.map((r) => r[2]);
  const last = i === HOUSING.length - 1;
  const y = last ? [p[1], 0.87, 0.78, 0.64, 0.52] : [p[1], (p[1] + 0.8) / 2, 0.8, 0.62, 0.47 - 0.01 * i];
  const d = last ? [0, 0, 0, -0.08, -0.4] : [0, 0, 0, 0, 0], k = 1 - (1 - SHARES[i]!) ** 2 * 0.2;
  return y.map((v, r): Vec3 => [p[0] + d[r]!, v, p[2] - [0, 0.005, 0.03, 0.09, 0.19][r]! * k]);
});
const HOUSING_FACES = cells(HOUSING_GRID, () => "housing");
/** The bumper: closed under the opening, open over it as far as the opening's edge. */
const BUMPER_GRID: Vec3[][] = BUMPER.map((r): Vec3[] => { const a = r[1]; return [[r[0], a[1], 0], [r[0] + (a[0] - r[0]) * 0.22, a[1], a[2] / 2], a, ...corner(a, r[2]), r[2]]; });
const BUMPER_FACES = cells(BUMPER_GRID, (r, j) => (r < 2 && j < 2 ? "" : "housing"));

// ---------------------------------------------------------------------------
// what a livery paints

/** Lays outlines on the cab: `front` in [u toward the viewer's right, y], `flank` in [u read from the left, y] about d. */
export interface NoseLayer {
  /** The side: +1 the vehicle's right seen from its driver, -1 its left. */
  side: number;
  front: (mat: string, polys: readonly Poly[]) => void;
  flank: (mat: string, polys: readonly Poly[], d: number, proud?: number) => void;
}
export interface NosePaint {
  /** Fields over the flank's silver and panel, seen from the side in [d, y]; the first holding a place names its colour. */
  fields: readonly Field[];
  /** The marks on one side of the cab, and those on the front's own half. */
  marks: (lay: NoseLayer) => void;
}

// ---------------------------------------------------------------------------
// the marks every livery shares

/** The "ter" wordmark's brush strokes, u from its left, heights over its foot, for a mark 0.96 long and 0.53 high (read off X 73547's at Thann). */
const TER_T: Pt[] = [[0.222, 0.525], [0.16, 0.36], [0.1, 0.17], [0.098, 0.06], [0.15, 0.02], [0.225, 0.075]];
const TER_BAR: Pt[] = [[0.0, 0.265], [0.12, 0.33], [0.365, 0.375]];
const TER_E: Pt[] = [[0.235, 0.115], [0.4, 0.16], [0.455, 0.235], [0.375, 0.275], [0.285, 0.18], [0.29, 0.05], [0.4, 0.005], [0.52, 0.06], [0.63, 0.23]];
const TER_R: Pt[] = [[0.63, 0.23], [0.67, 0.12], [0.76, 0.045], [0.96, 0.025]];
const TER_YELLOW: Pt[] = [[0.64, 0.115], [0.71, 0.01], [0.85, -0.015]];
/** The wordmark `w` long, its left end at u and its foot at y: the letters, then the stroke under the r. */
export function terMark(u: number, y: number, w: number): [Poly[], Poly[]] {
  const k = w / 0.96, at = (l: readonly Pt[]): Pt[] => l.map((p): Pt => [u + p[0] * k, y + p[1] * k]);
  const letters: Poly[] = [];
  for (const l of [TER_T, TER_BAR, TER_E, TER_R]) for (const q of ribbon(at(l), 0.062 * k)) letters.push(q);
  return [letters, ribbon(at(TER_YELLOW), 0.03 * k)];
}
/** The SNCF badge's outline between u0 and u1 over y, and its letters. */
export function sncfBadge(u: number, y: number, w: number): [Poly[], Poly[]] {
  const h = w * 0.54;
  return [
    [[[u - w / 2, y], [u + w * 0.44, y], [u + w / 2, y + h * 0.62], [u + w * 0.3, y + h * 0.85], [u - w * 0.05, y + h * 0.98], [u - w / 2, y + h]]],
    word("SNCF", u, y + h * 0.2, h * 0.42, w * 0.165, w * 0.035, w * 0.04, 0.2),
  ];
}
/** The region's star. */
export function star(u: number, y: number, r: number): Poly[] {
  const at = (k: number, q: number): Pt => { const a = Math.PI / 2 + (k * Math.PI) / 5; return [u + q * Math.cos(a), y + q * Math.sin(a)]; };
  return [0, 1, 2, 3, 4].map((i): Poly => [[u, y], at(2 * i - 1, r * 0.42), at(2 * i, r), at(2 * i + 1, r * 0.42)]);
}
export { word };

// ---------------------------------------------------------------------------
// drawing

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
const disc = (u: number, v: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)]);
const leftward = (p: Poly): Poly => {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const u = p[i]!, v = p[(i + 1) % p.length]!; a += u[0] * v[1] - v[0] * u[1]; }
  return a >= 0 ? p : p.map((_, i): Pt => p[p.length - 1 - i]!);
};
/** The front's place at height y and half width z, on the glass between the screen's edges. */
function onFront(z: number, y: number): Vec3 {
  let i = 0;
  while (i < TOP - 1 && SKIN[i + 1]![0]![1] < y) i++;
  const a = SKIN[i]!, b = SKIN[i + 1]!, t = (y - a[0]![1]) / (b[0]![1] - a[0]![1]);
  const p = mix(a[0]!, b[0]!, t), q = mix(a[1]!, b[1]!, t), r = mix(a[2]!, b[2]!, t), w = Math.abs(z);
  const g = w < q[2] ? mix(p, q, w / q[2]) : mix(q, r, Math.min(1, (w - q[2]) / (r[2] - q[2])));
  return [g[0], y, z];
}

/** The housing's two grilles: their outlines and the slats' heights at the front and the rear edge. */
const GRILLES: ReadonlyArray<{ front: readonly [Pt, Pt]; rear: readonly [Pt, Pt]; slats: number }> = [
  { front: [[1.2, 1.085], [1.42, 0.5]], rear: [[2.24, 0.9], [2.1, 0.5]], slats: 9 },
  { front: [[2.32, 0.885], [2.24, 0.51]], rear: [[2.92, 0.835], [2.78, 0.56]], slats: 7 },
];
const along = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function side(m: MeshBuilder, X: At, e: number, s: number, paint: NosePaint): void {
  const flank = painted(FLANK_FACES, "side", paint.fields);
  m.scope("flank", () => put(m, X, e, flank, s));
  m.scope("housing", () => { put(m, X, e, HOUSING_FACES, s); put(m, X, e, BUMPER_FACES, s); });
  const on = (faces: readonly Face[], view: "side" | "front", mat: string, polys: readonly Poly[], proud: number): void => put(m, X, e, laid(faces, view, mat, polys.map(leftward), proud), s);
  m.scope("seams", () => {
    on(HOUSING_FACES, "side", "seamDark", ribbon([[0.735, 1.44], [0.735, 0.47]], 0.012), 0.004);
    on(HOUSING_FACES, "side", "seamDark", ribbon(HOUSING.map((p): Pt => [p[0], p[1] - 0.012]), 0.016), 0.004);
    on(FLANK_FACES, "side", "seamDark", [rect(JOIN - 0.018, JOIN, 0.9, 3.45)], 0.004);
    on(HOUSING_FACES, "side", "seamDark", [rect(0.98, 1.09, 1.03, 1.05), rect(1.0, 1.02, 0.84, 0.9)], 0.005);
    on(BUMPER_FACES, "side", "seamDark", [rect(0.42, 0.45, 1.2, 1.31)], 0.005);
    on(BUMPER_FACES, "side", "print", [rect(0.52, 0.66, 1.392, 1.408)], 0.005);
  });
  m.scope("cooling grilles", () => {
    for (const g of GRILLES) {
      on(HOUSING_FACES, "side", "grille", [[g.front[1], g.rear[1], g.rear[0], g.front[0]]], 0.004);
      for (let i = 0; i < g.slats; i++) {
        const t0 = (i + 0.42) / g.slats, t1 = (i + 1) / g.slats;
        on(HOUSING_FACES, "side", "housingSlat", [[along(g.front[0], g.front[1], t1), along(g.rear[0], g.rear[1], t1), along(g.rear[0], g.rear[1], t0), along(g.front[0], g.front[1], t0)]], 0.014);
      }
    }
  });
  m.scope("cab side window", () => {
    // a thin bright edge round the pane, flush in the dark panel
    on(FLANK_FACES, "side", "paneEdge", [rect(2.105, 2.615, 2.45, 2.915)], 0.004);
    on(FLANK_FACES, "side", "maskBlack", [rect(2.117, 2.603, 2.462, 2.903)], 0.007);
    on(FLANK_FACES, "side", "cabGlass", [rect(2.135, 2.585, 2.48, 2.888)], 0.011);
  });
  // the louvred intake on the driver's right, a hatch on the left
  if (s === e) m.scope("intake", () => {
    on(FLANK_FACES, "side", "hatchEdge", [rect(1.63, 2.07, 1.15, 1.6)], 0.004);
    on(FLANK_FACES, "side", "grille", [rect(1.665, 2.035, 1.185, 1.565)], 0.008);
    for (let i = 0; i < 9; i++) on(FLANK_FACES, "side", "hatchEdge", [rect(1.665, 2.035, 1.195 + i * 0.0415, 1.219 + i * 0.0415)], 0.015);
  });
  else m.scope("hatch", () => on(FLANK_FACES, "side", "seamDark", ribbon([[3.1, 1.25], [3.4, 1.25], [3.4, 1.5], [3.1, 1.5], [3.1, 1.25]], 0.01), 0.004));
  m.scope("horn", () => {
    // the horn's cowl on the silver wedge, a teardrop open to the rear
    const c: Vec3 = [3.0, 3.1, 1.33], ring = (d: number, r: number, h: number): Vec3[] => ngon(10, 1, 0, 0, 0).map((p): Vec3 => [X(d), c[1] + p[1] * h, s * (c[2] + p[0] * r)]);
    const rings = [ring(2.64, 0.015, 0.02), ring(2.74, 0.06, 0.085), ring(2.94, 0.11, 0.135), ring(3.12, 0.125, 0.12), ring(3.3, 0.06, 0.06), ring(3.34, 0.02, 0.025)];
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 10; k++) {
      const a = rings[i]![k]!, b = rings[i + 1]![k]!, q = rings[i + 1]![(k + 1) % 10]!, f = rings[i]![(k + 1) % 10]!;
      if (s * a[2] < c[2] - 0.05 && s * b[2] < c[2] - 0.05) continue;
      const n: Vec3 = [i > 3 ? -e : i < 2 ? e * 0.4 : 0, (a[1] + b[1] + q[1] + f[1]) / 4 - c[1], (a[2] + b[2] + q[2] + f[2]) / 4 - s * c[2]];
      quad(m, "cowl", a, b, q, f, n);
    }
  });
  m.scope("marks", () => paint.marks({
    side: s * e,
    front: (mat, polys) => on(FACE, "front", mat, polys.map((p) => p.map((q): Pt => [-e * s * q[0], q[1]])), 0.005),
    flank: (mat, polys, d, proud = 0.005) => on(FLANK_FACES, "side", mat, polys.map((p) => p.map((q): Pt => [d - s * e * q[0], q[1]])), proud),
  }));
}

function lamps(m: MeshBuilder, X: At, e: number, s: number): void {
  const on = (mat: string, p: Poly, proud: number): void => put(m, X, e, laid(FRONT_FACES, "front", mat, [leftward(p)], proud), s);
  // a pale field at the panel's outer end, the big headlight outside, the tail lamp's diodes inside
  on("lampField", [[0.41, 1.612], [0.855, 1.612], [0.848, 1.822], [0.41, 1.822]], 0.004);
  on("lampRing", disc(0.752, 1.717, 0.086, 16), 0.007); on("lampHead", disc(0.752, 1.717, 0.07, 14), 0.011);
  on("lampRing", disc(0.52, 1.717, 0.074, 14), 0.007); on("lampRed", disc(0.52, 1.717, 0.062, 12), 0.011);
}

function screen(m: MeshBuilder, X: At, e: number): void {
  // u toward the viewer's right
  const strip = (mat: string, u0: number, u1: number, y0: number, y1: number): void => {
    for (const s of [1, -1]) put(m, X, e, laid(FRONT_FACES, "front", mat, [leftward([[-e * s * u0, y0], [-e * s * u1, y0], [-e * s * u1, y1], [-e * s * u0, y1]])], 0.004), s);
  };
  m.scope("screen edges", () => {
    // the glass is printed dark round its edge, deep at its foot; the blind's pale foot behind its top
    strip("maskBlack", -0.86, 0.86, 2.198, 2.5);
    strip("maskBlack", -0.82, 0.82, 3.33, 3.386);
    for (const k of [-1, 1]) {
      const p: Poly = [[k * 0.79, 2.5], [k * 0.845, 2.5], [k * 0.822, 3.33], [k * 0.765, 3.33]];
      for (const s of [1, -1]) put(m, X, e, laid(FRONT_FACES, "front", "maskBlack", [leftward(p.map((q): Pt => [-e * s * q[0], q[1]]))], 0.004), s);
    }
    strip("blind", -0.76, 0.76, 3.03, 3.33);
    strip("seamDark", -0.87, 0.87, 1.976, 1.99);
  });
  m.scope("wiper", () => {
    const at = (u: number, y: number, out: number): Vec3 => { const p = onFront(-e * u, y); return [X(p[0] - 0.7 * out), p[1] + 0.7 * out, p[2]]; };
    m.rod("wiper", at(0.1, 2.17, 0), at(0.1, 2.17, 0.08), 0.045, 8);
    m.rod("wiper", at(0.1, 2.17, 0.06), at(-0.52, 2.8, 0.05), 0.013, 4);
    m.rod("wiper", at(0.03, 2.15, 0.06), at(-0.56, 2.72, 0.05), 0.011, 4);
    m.rod("wiper", at(-0.62, 2.42, 0.03), at(-0.5, 3.14, 0.03), 0.016, 4);
  });
}

/** The dome's lamp behind its slanted cover, dark at its viewer's left. */
function domeLamp(m: MeshBuilder, X: At, e: number): void {
  const on = (mat: string, p: Poly, proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(FRONT_FACES, "front", mat, [leftward(p.map((q): Pt => [-e * s * q[0], q[1]]))], proud), s); };
  on("hatchDark", [[-0.3, 3.47], [-0.2, 3.47], [-0.1, 3.665], [-0.18, 3.665]], 0.005);
  on("domeGlass", [[-0.2, 3.47], [0.2, 3.47], [0.18, 3.665], [-0.1, 3.665]], 0.005);
  on("lampRing", disc(0.06, 3.555, 0.062, 12), 0.009); on("lampHead", disc(0.06, 3.555, 0.05, 12), 0.013);
}

/** The coupler's opening, its light cheek plates, the dark space, the floor behind the bumper. */
function opening(m: MeshBuilder, X: At, e: number): void {
  const v = (d: number, y: number, z: number): Vec3 => [X(d), y, z], back = 1.35, y0 = OPEN.foot;
  m.scope("recess", () => {
    quad(m, "recessDark", v(back, 0.62, -OPEN.z), v(back, 0.62, OPEN.z), v(back, 1.5, OPEN.z), v(back, 1.5, -OPEN.z), [e, 0, 0]);
    for (const s of [1, -1]) {
      const z = s * OPEN.z;
      quad(m, "recessDark", v(0.27, y0, z), v(back, y0, z), v(back, 1.133, z), v(0.19, 1.133, s * 0.87), [0, 0, -s]);
      quad(m, "recessDark", v(0.19, 1.133, s * 0.87), v(back, 1.133, z), v(back, 1.5, z), v(0.169, 1.47, s * 0.89), [0, 0, -s]);
      // the lip's own end over the notch
      quad(m, "blue", v(0.136, 1.385, s * 0.888), v(0.169, 1.47, s * 0.89), v(0.4, 1.47, s * 0.885), v(0.4, 1.4, s * 0.885), [0, 0, s]);
      quad(m, "recessDark", v(0.0, 1.38, 0), v(0.03, 1.38, s * 0.445), v(back, 1.5, s * 0.445), v(back, 1.5, 0), [0, -1, 0]);
      quad(m, "recessDark", v(0.03, 1.38, s * 0.445), v(0.136, 1.385, s * 0.888), v(back, 1.5, s * 0.888), v(back, 1.5, s * 0.445), [0, -1, 0]);
      // the lower rim, broad and rounded over
      quad(m, "rim", v(0.17, y0, 0), v(0.192, y0, s * 0.42), v(0.42, y0 - 0.01, s * 0.42), v(0.42, y0 - 0.01, 0), [0, 1, 0]);
      quad(m, "rim", v(0.192, y0, s * 0.42), v(0.27, y0, z), v(0.5, y0 - 0.01, z), v(0.42, y0 - 0.01, s * 0.42), [0, 1, 0]);
      quad(m, "recessDark", v(0.42, y0 - 0.01, 0), v(0.5, y0 - 0.01, z), v(back, 0.62, z), v(back, 0.62, 0), [0, 1, 0]);
      // the cheek plate with its bolts, standing a little inside
      block(m, "cheek", Math.min(X(0.33), X(0.36)), Math.max(X(0.33), X(0.36)), 0.84, 1.36, Math.min(s * 0.6, s * 0.825), Math.max(s * 0.6, s * 0.825));
      for (const y of [0.93, 1.1, 1.27]) block(m, "seamDark", Math.min(X(0.322), X(0.33)), Math.max(X(0.322), X(0.33)), y - 0.012, y + 0.012, s * 0.71 - 0.012, s * 0.71 + 0.012);
    }
  });
  m.scope("coupler", () => {
    const cube = (mat: string, d0: number, d1: number, ya: number, yb: number, u0: number, u1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), ya, yb, Math.min(-e * u0, -e * u1), Math.max(-e * u0, -e * u1));
    const at = (d: number, y: number, u: number): Vec3 => [X(d), y, -e * u];
    const face = -REACH + 0.06;
    // the head's face plate with the cone (viewer's left) and the cup, the contact boxes at its sides
    cube("couplerSteel", face, -0.12, 0.91, 1.23, -0.27, 0.22);
    cube("couplerDark", -0.12, 1.2, 0.94, 1.12, -0.12, 0.12);
    const ring = (r: number, u: number): Array<[number, number]> => ngon(12, r, 0, -e * u, 1.05);
    const x = [X(face), X(face - 0.05)];
    m.sweep("couplerPale", "x", ring(0.1, -0.13), Math.min(x[0]!, x[1]!), ring(0.1, -0.13), Math.max(x[0]!, x[1]!));
    m.sweep("couplerDark", "x", ring(0.095, 0.09), Math.min(X(face), X(face - 0.012)), ring(0.095, 0.09), Math.max(X(face), X(face - 0.012)));
    cube("contactBox", -0.38, -0.08, 0.93, 1.22, -0.44, -0.29); cube("contactBox", -0.38, -0.08, 0.93, 1.22, 0.24, 0.42);
    for (const u of [-0.365, 0.33]) cube("plateYellow", -0.384, -0.38, 0.98, 1.05, u - 0.035, u + 0.035);
    cube("couplerDark", -0.36, 0.1, 1.23, 1.265, -0.46, 0.44);
    // the uncoupling handle hanging at the viewer's right, hoses behind the head
    m.rod("couplerPale", at(-0.36, 0.95, -0.02), at(-0.4, 0.86, 0.02), 0.02, 6); m.rod("couplerPale", at(-0.4, 0.86, 0.02), at(-0.46, 0.68, 0.16), 0.022, 6);
    for (const u of [-0.32, -0.1, 0.12, 0.34]) { m.rod("hose", at(-0.05, 1.23, u), at(0.2, 1.33, u * 1.15), 0.024, 6); m.rod("hose", at(0.2, 1.33, u * 1.15), at(0.6, 1.3, u * 1.2), 0.024, 6); }
    m.rod("hose", at(-0.1, 1.0, 0.5), at(0.1, 0.84, 0.56), 0.02, 6); m.rod("hose", at(0.1, 0.84, 0.56), at(0.5, 1.0, 0.5), 0.02, 6);
  });
}

/** The skirt under the hem, flared forward to the plough's foot, and the cab's floor. */
function underside(m: MeshBuilder, X: At, e: number): void {
  const hem = [...BUMPER_GRID[4]!, ...HOUSING_GRID.slice(1).map((c) => c[4]!)];
  const foot: Vec3[] = [[0.43, 0.33, 0], [0.45, 0.33, 0.42], [0.56, 0.33, 0.86], [0.6, 0.33, 0.93], [0.68, 0.33, 0.98], [0.8, 0.34, 1.01], [1.0, 0.36, 1.03], [1.3, 0.42, 1.07]];
  const top: Vec3[] = hem.slice(0, 7).map((p, i): Vec3 => (i < 6 ? p : mix(p, hem[7]!, 0.5)));
  top.push(mix(hem[7]!, hem[8]!, 0.4));
  const inner = foot.map((p): Vec3 => [p[0] + 0.1, p[1] + 0.005, p[2] * 0.93]), up = top.map((p): Vec3 => [p[0] + 0.08, p[1] + 0.02, p[2] * 0.95]);
  const v = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  for (const s of [1, -1]) {
    m.scope("plough", () => {
      for (let i = 0; i + 1 < foot.length; i++) {
        const n: Vec3 = [e * (i < 4 ? 1 : 0.5), 0.3, s * (i < 2 ? 0.1 : i < 5 ? 0.6 : 1.5)];
        quad(m, "ploughGrey", v(top[i]!, s), v(top[i + 1]!, s), v(foot[i + 1]!, s), v(foot[i]!, s), n);
        quad(m, "under", v(foot[i]!, s), v(foot[i + 1]!, s), v(inner[i + 1]!, s), v(inner[i]!, s), [0, -1, 0]);
        quad(m, "under", v(up[i]!, s), v(up[i + 1]!, s), v(inner[i + 1]!, s), v(inner[i]!, s), [-n[0], -n[1], -n[2]]);
      }
      const z = foot.length - 1;
      quad(m, "under", v(top[z]!, s), v(foot[z]!, s), v(inner[z]!, s), v(up[z]!, s), [-e, 0, 0]);
    });
    m.scope("cab floor", () => {
      for (let i = 0; i + 1 < hem.length; i++) {
        const a = hem[i]!, b = hem[i + 1]!;
        quad(m, "under", v(a, s), v(b, s), [X(b[0]), b[1], 0], [X(a[0]), a[1], 0], [0, -1, 0]);
      }
      // the housing's rounded rear end closes against the bogie's space
      const c = HOUSING_GRID[HOUSING_GRID.length - 1]!;
      for (let i = 0; i + 1 < c.length; i++) { const a = c[i]!, b = c[i + 1]!; quad(m, "under", v(a, s), v(b, s), [X(b[0]), b[1], 0], [X(a[0]), a[1], 0], [-e, i === 3 ? -1 : 0, 0]); }
    });
  }
}

/** The cab from its tip to the joint, X the place of d behind the tip. */
export function drawX73500Nose(m: MeshBuilder, X: At, paint: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    for (const s of [1, -1]) {
      m.scope("front skin", () => put(m, X, e, FACE.filter((t) => t.mat !== "screenGlass"), s));
      m.scope("windscreen", () => put(m, X, e, FACE.filter((t) => t.mat === "screenGlass"), s));
      m.scope("lamps", () => lamps(m, X, e, s));
      m.scope(s === e ? "right side" : "left side", () => side(m, X, e, s, paint));
    }
    screen(m, X, e);
    m.scope("dome lamp", () => domeLamp(m, X, e));
    opening(m, X, e);
    underside(m, X, e);
  });
}
