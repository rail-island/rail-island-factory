// The Fuxing CR400BF's nose, painted and fitted (docs/models/china-units.md, "The CR400BF's body"), on
// the hull of cnCr400bfHull.ts: outlines traced in photo-cr400bf-a-3033 (the paint, the hatch, the
// skirt), -5001 (head-on: the glass, the lamps) and -5017 (the wing, the cab window) with the cameras
// fitted to them, and laid on the surface as [u round the section, d behind the tip]. The three agree
// within 0.03 in u and 0.1 m in d.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { curve, cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor, placed, rule } from "./cnCrh380clNose.ts";
import { BODY, hull, hullAt, JOIN, KZ, lowAt, skirtAt, topAt } from "./cnCr400bfHull.ts";

/** The leading bogie's centre (d): the opening stands round it, 3.9 to 8.0 m behind the tip. */
export const NOSE_BOGIE = 5.9;
/** The livery's heights along the cars: the lower line, the upper one straight under the dark band, the band. */
export const LINE2: Pt = [1.652, 1.735];
export const LINE1: Pt = [1.855, 1.95];
export const BAND: Pt = [1.95, BODY.S];
/** The saloon's panes in the band. */
export const PANE_Y: Pt = [2.06, 2.83];

const ROWS: readonly number[] = [0, 0.008, 0.028, 0.065, 0.12, 0.2, 0.3, 0.39, 0.57, 0.75, 0.95, 1.18, 1.42, 1.68, 2, 2.35, 2.75, 3.2, 3.7, 4.25, 4.85, 5.5, 6.15, 6.8, 7.5, 8.3, 9.2, JOIN];
const COLS: readonly number[] = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 1, 1.35, 1 + (BODY.S - BODY.Y) / (BODY.S - BODY.A), 2, 2.25, 2.5, 2.75, 3];

// ---------------------------------------------------------------------------
// the paint, [u, d]

/** The canopy's black, from the crown over the cab down along the windscreen to the point of the bonnet. */
const CANOPY: readonly Pt[] = [[-0.01, 8.62], [0.04, 8.52], [0.1, 8.28], [0.17, 7.97], [0.245, 7.66], [0.33, 7.33], [0.42, 6.96], [0.5, 6.58], [0.55, 6.16], [0.583, 5.6], [0.587, 5.1], [0.588, 4.6], [0.584, 4.2], [0.576, 3.85], [0.567, 3.5], [0.562, 3.1], [0.56, 2.8], [0.556, 2.5], [0.547, 2.25], [0.543, 2], [0.541, 1.8], [0.545, 1.55], [0.545, 1.3], [0.535, 1.1], [0.52, 0.95], [0.49, 0.75], [0.41, 0.63], [0.25, 0.58], [0.1, 0.555], [-0.01, 0.55]];
/** Its border in the livery's colour: broadest beside the bonnet, narrow over the cab, run out at the point. */
const BORDER: readonly Pt[] = [[-0.01, 8.73], [0.04, 8.63], [0.1, 8.39], [0.17, 8.08], [0.245, 7.78], [0.33, 7.46], [0.42, 7.12], [0.5, 6.78], [0.565, 6.43], [0.635, 5.95], [0.662, 5.45], [0.664, 5], [0.666, 4.5], [0.674, 4.05], [0.68, 3.6], [0.682, 3.2], [0.68, 2.9], [0.68, 2.6], [0.68, 2.35], [0.677, 2.1], [0.668, 1.87], [0.659, 1.6], [0.653, 1.42], [0.645, 1.2], [0.642, 1], [0.642, 0.8], [0.625, 0.66], [0.54, 0.575], [0.35, 0.55], [0.18, 0.54], [-0.01, 0.535]];
/** The windscreen's clear glass in the canopy: level at its foot, its top a flat arch. */
const SCREEN: readonly Pt[] = [[-0.01, 1.74], [0.12, 1.76], [0.22, 1.84], [0.305, 1.95], [0.38, 2.06], [0.425, 2.16], [0.4, 2.45], [0.386, 2.85], [0.383, 3.15], [0.39, 3.42], [0.29, 3.41], [0.17, 3.3], [0.08, 3.24], [-0.01, 3.22]];
/** The joint between the windscreen's laminated part and the canopy over it. */
const ARCH: readonly Pt[] = [[0.505, 4], [0.47, 4.09], [0.39, 4.14], [0.3, 4.16], [0.2, 4.15], [0.1, 4.14], [0, 4.13]];
/** The laminated part itself, a deeper black than the canopy: up to the joint, down beside the lamps to the ledge. */
const SCREEN_TOP: readonly Pt[] = [[-0.01, 4.13], ...[...ARCH].reverse().slice(1), [0.507, 3.9], [0.497, 3.6], [0.468, 3.3], [0.459, 3], [0.465, 2.7], [0.49, 2.42], [0.525, 2.26], [0.546, 2.23]];
/** The raised ledge at the glass's foot: its front edge and its back one, both running into the border. */
const LEDGE_FRONT: readonly Pt[] = [[-0.01, 1.19], [0.07, 1.2], [0.24, 1.24], [0.38, 1.31], [0.48, 1.42], [0.543, 1.54]];
const LEDGE_BACK: readonly Pt[] = [[-0.01, 1.46], [0.08, 1.49], [0.207, 1.57], [0.304, 1.68], [0.386, 1.81], [0.462, 1.94], [0.511, 2.1], [0.546, 2.23]];
/** The lamps' white housing along the canopy's edge, pointed below, square where the red tail light begins. */
const HOUSING: readonly Pt[] = [[0.522, 2.29], [0.545, 2.55], [0.553, 2.8], [0.555, 3.1], [0.56, 3.35], [0.565, 3.6], [0.567, 3.74], [0.535, 3.62], [0.505, 3.5], [0.48, 3.28], [0.472, 3], [0.475, 2.7], [0.502, 2.39]];
/** The tail light: a red wedge behind the housing, running out thin along the border. */
const TAIL: readonly Pt[] = [[0.569, 3.82], [0.577, 4.05], [0.58, 4.25], [0.579, 4.66], [0.578, 5.15], [0.573, 5.66], [0.566, 5.66], [0.57, 5.15], [0.567, 4.68], [0.56, 4.27], [0.545, 4], [0.512, 3.72]];
/** The wing round the cab window, from its low point at the front to the tip behind the canopy's shoulder. */
const WING: readonly Pt[] = [[0.908, 2.2], [0.876, 2.42], [0.847, 2.73], [0.818, 3.06], [0.795, 3.4], [0.78, 3.75], [0.772, 4.12], [0.771, 4.52], [0.772, 4.95], [0.779, 5.42], [0.79, 5.92], [0.798, 6.44], [0.797, 6.9], [0.846, 6.5], [0.884, 6.17], [0.913, 5.9], [0.95, 5.65], [1.006, 5.43], [1.129, 5.15], [1.2, 4.88], [1.242, 4.47], [1.225, 4.06], [1.143, 3.68], [1.0, 3.32], [0.955, 2.98], [0.933, 2.68], [0.917, 2.39]];
/** The cab side window's black surround, a drop lying on its side, and the pane in it. */
const CAB_FRAME: readonly Pt[] = [[0.895, 3.16], [0.872, 3.22], [0.858, 3.4], [0.844, 3.72], [0.829, 4.1], [0.824, 4.5], [0.824, 4.86], [0.83, 5.14], [0.843, 5.33], [0.866, 5.44], [0.9, 5.45], [0.944, 5.37], [0.993, 5.24], [1.077, 5.08], [1.151, 4.9], [1.182, 4.64], [1.182, 4.3], [1.125, 3.95], [1.022, 3.64], [0.96, 3.37], [0.923, 3.22]];
const CAB_PANE: readonly Pt[] = [[0.884, 3.72], [0.862, 3.86], [0.85, 4.15], [0.845, 4.6], [0.846, 5.02], [0.858, 5.22], [0.88, 5.28], [0.934, 5.2], [1, 5.05], [1.085, 4.8], [1.115, 4.5], [1.075, 4.18], [0.96, 3.9], [0.915, 3.76]];
/** The band's front edge by height [y, d], its upper corner round. */
const BAND_FRONT: readonly Pt[] = [[LINE1[0], 5.6], [1.98, 5.74], [2.1, 5.87], [2.4, 6.18], [2.67, 6.47], [2.83, 6.7], [2.905, 6.9], [2.94, 7.15]];

/** u at height y on the side at d, on the drawn facets between two rows. */
function facetY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < u) j++;
  const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLS[j]!, u1 = COLS[j + 1]!, a = (d - d0) / (d1 - d0), b = (u - u0) / (u1 - u0);
  const p = hull(u0, d0)[0], q = hull(u1, d0)[0], v = hull(u1, d1)[0], w = hull(u0, d1)[0];
  return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
}
function uAt(y: number, d: number): number {
  let a = 0.3, b = 3;
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facetY(c, d) > y) a = c; else b = c; }
  return (a + b) / 2;
}
/** A line given by height, in chart points at every row and thirds between. */
const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0, ...ROWS.flatMap((d, i) => (i + 1 < ROWS.length ? [0, 1 / 3, 2 / 3].map((k) => d + (ROWS[i + 1]! - d) * k) : [d])).filter((d) => d > d0 + 0.05 && d < d1 - 0.05), d1];
  return ds.map((d): Pt => [uAt(y(d), d), d]);
};
/** u where the hull is z wide (drawn) at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(c, d)[1] * KZ < z) a = c; else b = c; }
  return (a + b) / 2;
}
/** A round lamp on the hull: r metres round [u, d], drawn out along the housing. */
const disc = (u: number, d: number, r: number, long = 1.3, n = 12): Pt[] => {
  const a = hull(u - 0.02, d), b = hull(u + 0.02, d), per = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.04;
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / per, d + Math.sin(t) * r * long]; });
};
/** A pane in the band, its corners cut. */
const pane = (d0: number, d1: number): Pt[] => {
  const [y0, y1] = PANE_Y, r = 0.06;
  return [...([[d0 + r, y1], [(2 * d0 + d1) / 3, y1], [(d0 + 2 * d1) / 3, y1], [d1 - r, y1], [d1, y1 - r], [d1, y0 + r], [d1 - r, y0], [(d0 + 2 * d1) / 3, y0], [(2 * d0 + d1) / 3, y0], [d0 + r, y0], [d0, y0 + r], [d0, y1 - r]] as Pt[])].map(([d, y]): Pt => [uAt(y, d), d]);
};
const LOW_LINE: readonly Pt[] = [...[[2.2, 1.6], [2.4, 1.645], [2.67, 1.69], [2.98, 1.71], [3.68, 1.728]].map(([d, y]): Pt => [uAt(y!, d!), d!]), ...level(() => LINE2[1], 4.4, JOIN), ...level(() => LINE2[0], 4.4, JOIN).reverse(), ...[[3.68, 1.645], [2.98, 1.63], [2.67, 1.615]].map(([d, y]): Pt => [uAt(y!, d!), d!])];

// the opening round the leading bogie, [v down the skirt, d]: slanting to the front, its rear corner round
const CUT: readonly Pt[] = ([[3.86, 0.2], [3.9, 0.33], [4.15, 0.43], [4.3, 0.49], [4.55, 0.555], [4.85, 0.585], [5.6, 0.6], [6.4, 0.6], [7, 0.605], [7.3, 0.585], [7.52, 0.53], [7.68, 0.45], [7.78, 0.36], [7.8, 0.2]] as Pt[]).map(([d, y]): Pt => {
  if (y < 0.25) return [2.08, d];
  let a = 0, b = 2;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(2 + c / 2, d)[0] > y) a = c; else b = c; }
  return [(a + b) / 2, d];
});
const BAY: Pt = [3.8, 7.84];

const FIELDS: readonly Field[] = [
  { mat: HOLE, outline: CUT.map(([v, d]): Pt => [2 + v / 2, d]) },
  { mat: "lampHead", outline: [[-0.01, 4.52], [0.05, 4.52], [0.07, 5.08], [-0.01, 5.1]] },
  { mat: "bfGlass", outline: SCREEN },
  { mat: "lampRound", outline: disc(0.519, 2.73, 0.07) },
  { mat: "lampHead", outline: disc(0.524, 3.13, 0.07, 1.9) },
  { mat: "lampRim", outline: disc(0.521, 3.0, 0.108, 3) },
  { mat: "lampWhite", outline: HOUSING },
  { mat: "lampRed", outline: TAIL },
  { mat: "ledge", outline: [...LEDGE_FRONT, ...[...LEDGE_BACK].reverse()] },
  { mat: "screenBlack", outline: [...SCREEN_TOP, ...[...LEDGE_BACK].reverse()] },
  { mat: "cabMask", outline: CANOPY },
  { mat: "line", outline: BORDER },
  { mat: "cabGlass", outline: curve(CAB_PANE, 2, true) },
  { mat: "cabMask", outline: curve(CAB_FRAME, 2, true) },
  { mat: "line", outline: WING },
  { mat: "glass", outline: pane(6.86, 8.3) },
  { mat: "glass", outline: pane(8.86, 10.28) },
  { mat: "line", outline: [...level(() => LINE1[1], 5.71, JOIN), ...level(() => LINE1[0], 5.6, JOIN).reverse()] },
  { mat: "band", outline: [...BAND_FRONT.slice(1).map(([y, d]): Pt => [uAt(y, d), d]), ...level(() => BAND[1], 7.5, JOIN), ...level(() => BAND[0], 5.71, JOIN).reverse()] },
  { mat: "line2", outline: LOW_LINE },
];

// ---------------------------------------------------------------------------
// seams and small parts

/** The coupler hatch, one surface with the nose: its seam from the middle of the top round the side to the middle of the foot. */
const HATCH: readonly Pt[] = curve([[0, 0.375], [0.2, 0.385], [0.42, 0.42], [0.6, 0.46], [0.73, 0.5], [0.83, 0.525], [0.93, 0.53], [1.36, 0.535], [2.06, 0.555], [2.3, 0.56], [2.5, 0.55], [2.66, 0.525], [2.8, 0.48], [2.9, 0.44], [2.97, 0.41]], 2).map(([u, d]): Pt => [Math.max(0, u), d]);
/** The joint between the front module and the body: over the border's foot, down the cheek to the skirt's edge. */
const MODULE: readonly Pt[] = curve([[0.545, 1.58], [0.6, 1.59], [0.66, 1.605], [0.74, 1.63], [0.81, 1.65], [0.91, 1.655], [1.04, 1.66], [2, 1.68], [2.3, 1.7], [2.6, 1.71], [2.95, 1.72]], 2);
const box = (y0: number, y1: number, d0: number, d1: number): Pt[] => [[uAt(y0, d0), d0], [uAt(y0, d1), d1], [uAt(y1, d1), d1], [uAt(y1, d0), d0], [uAt(y0, d0), d0]];

/** China Railway's emblem on the bonnet: a ring open at the foot, the rail's head, web and base in it. */
function emblem(m: MeshBuilder, X: At): void {
  const put = placed(X, hullAt), C = 0.945, R: Pt = [0.185, 0.125], T = 0.022;
  // [across, up the bonnet] about the emblem's middle
  const on = (p: Pt): Vec3 => { const d = C + p[1]; return put([uAcross(d, Math.abs(p[0])), d], p[0] < 0 ? -1 : 1, 0.005); };
  const quads: Pt[][] = [];
  const n = 18, ring = (k: number, r: number): Pt => { const a = (-0.5 + 0.09 + (0.82 * k) / n) * 2 * Math.PI + Math.PI; return [(R[0] + r) * Math.sin(a) * -1, (R[1] + r) * Math.cos(a) * -1]; };
  for (let k = 0; k < n; k++) quads.push([ring(k, -T), ring(k + 1, -T), ring(k + 1, T), ring(k, T)]);
  const rect = (z0: number, z1: number, a: number, b: number): void => { quads.push([[z0, a], [0, a], [0, b], [z0, b]], [[0, a], [z1, a], [z1, b], [0, b]]); };
  rect(-0.075, 0.075, 0.02, 0.055);
  rect(-0.02, 0.02, -0.115, 0.02);
  rect(-0.125, 0.125, -0.15, -0.115);
  m.scope("emblem", () => {
    for (const q of quads) { const [a, b, c, d] = [on(q[0]!), on(q[1]!), on(q[2]!), on(q[3]!)]; m.facets("line", [a, b, c, a, c, d], [0, 1, 0]); }
  });
}

/** The narrow spoiler under the nose, standing inside the skirts' foot: [d, half width]. */
const LIP: readonly Pt[] = [[0.95, 0], [0.97, 0.24], [1.08, 0.42], [1.45, 0.6], [1.95, 0.78], [2.45, 0.93], [3, 1.06], [3.78, 1.15]];
function lip(m: MeshBuilder, X: At): void {
  const y0 = 0.185, e = Math.sign(X(0) - X(1));
  m.scope("spoiler", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < LIP.length; i++) {
      const [d0, z0] = LIP[i]!, [d1, z1] = LIP[i + 1]!, last = i + 2 === LIP.length;
      const at = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z * KZ];
      const f0 = lowAt(d0) + 0.02, f1 = lowAt(d1) + 0.02, end = last ? d1 - 0.12 : d1;
      m.facets("white", [at(d0, y0, z0), at(end, y0, z1), at(d1, f1, z1), at(d0, y0, z0), at(d1, f1, z1), at(d0, f0, z0)], [e * (z1 - z0), 0, s * (d1 - d0)]);
      m.facets("under", [at(d0, y0, z0), at(end, y0, z1), at(end, y0, 0), ...(z0 > 0 ? [at(d0, y0, z0), at(end, y0, 0), at(d0, y0, 0)] : [])], [0, -1, 0]);
      if (last) m.facets("under", [at(end, y0, z1), at(d1, f1, z1), at(d1, f1, 0), at(end, y0, z1), at(d1, f1, 0), at(end, y0, 0)], [-e, 0, 0]);
    }
  });
}

function lines(m: MeshBuilder, X: At, number: string): void {
  const on = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "hatchSeam", HATCH, 0.02, 0.006);
    rule(m, on, "seam", MODULE, 0.013);
    rule(m, on, "hatchSeam", level(() => BODY.A - 0.006, 1.68, JOIN), 0.014);
    rule(m, on, "seam", ARCH, 0.014);
    // the ledge's shadow on the bonnet
    rule(m, on, "rubber", LEDGE_FRONT.slice(1), 0.026, 0.005);
    rule(m, on, "rubber", [[0, 1.19], [0.07, 1.2]], 0.026, 0.005);
    // the hatch's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.37, 0.3, 0.22, 0.15, 0.09, 0.045, 0.015, 0]) mid.push([d, topAt(d), 0]);
    for (const d of [0.012, 0.04, 0.09, 0.16, 0.26, 0.38]) mid.push([d, lowAt(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const a = mid[i]!, b = mid[i + 1]!, up = i < 7 ? 1 : -1, off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + up * 0.003, z];
      m.facets("hatchSeam", [off(a, 0.007), off(b, 0.007), off(b, -0.007), off(a, 0.007), off(b, -0.007), off(a, -0.007)], [e * Math.abs(b[1] - a[1]), up * Math.abs(b[0] - a[0]), 0]);
    }
    // the skirt's panels
    for (const [d, y] of [[3.83, 0.36], [5.3, 0.62], [6.9, 0.62], [8.02, 0.32], [9.75, 0.32]] as Pt[]) rule(m, on, "seam", [0.98, 0.84, 0.7, 0.55, 0.42, 0.32].filter((h) => h >= y).map((h): Pt => [uAt(h, d), d]), 0.011);
  });
  // ahead of the bogie: the square hatch, the two flaps over the couplings with their latches
  m.scope("flaps", () => {
    rule(m, on, "louvreDark", [[uAt(0.89, 2.2), 2.2], [uAt(0.75, 2.2), 2.2]], 0.13);
    for (const d of [2.56, 3.2]) {
      rule(m, on, "seam", box(0.65, 0.94, d, d + 0.24), 0.011);
      for (const [q, y] of [[0.08, 0.76], [0.16, 0.76], [0.08, 0.7], [0.16, 0.7]] as Pt[]) rule(m, on, "hatchSeam", [[uAt(y, d + q - 0.014), d + q - 0.014], [uAt(y, d + q + 0.014), d + q + 0.014]], 0.028);
    }
    for (const [d, y] of [[1.95, 0.93], [2.6, 0.42], [2.05, 0.45], [3.05, 0.9], [3.2, 0.42], [3.7, 0.93], [4, 0.93], [4.6, 0.9], [5.15, 0.9], [5.45, 0.93], [6.05, 0.93], [6.75, 0.93], [7.05, 0.93], [7.5, 0.93], [7.9, 0.93], [8.3, 0.93], [9.6, 0.93]] as Pt[]) rule(m, on, "hatchSeam", [[uAt(y, d - 0.014), d - 0.014], [uAt(y, d + 0.014), d + 0.014]], 0.028);
  });
  // a brown louvre behind the bogie
  m.scope("louvre", () => {
    rule(m, on, "louvre", [0.72, 0.6, 0.48, 0.37].map((y): Pt => [uAt(y, 8.85 - (0.72 - y) * 0.2), 8.85 - (0.72 - y) * 0.2]), 0.6, 0.007);
    for (let k = 0; k < 9; k++) rule(m, on, "louvreRib", [0.715, 0.6, 0.48, 0.375].map((y): Pt => { const d = 8.59 + k * 0.065 - (0.72 - y) * 0.2; return [uAt(y, d), d]; }), 0.016, 0.011);
  });
  m.scope("number", () => {
    const w = 0.072, gap = 0.03, h = 0.145, L = number.length * (w + gap) - gap, d0 = 8.68;
    const tris = strokeText(number, 0, 0, h, w, gap, false, 0.019);
    // it reads toward the nose on the right side (+z), away from it on the left
    for (const s of [1, -1]) m.facets("lettering", tris.map(([a, v]): Vec3 => { const d = s * e > 0 ? d0 + L - a : d0 + a; return on([uAt(1.4 + v, d), d], s, 0.006); }), [0, 0, s]);
  });
}

/** The wiper, standing half raised from the middle of the ledge toward the left side. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.5), p[1] + lift, z]; };
  m.scope("wiper", () => {
    const a = on(1.6, 0.03, 0.04), b = on(1.95, -0.22, 0.07), c = on(2.35, -0.42, 0.06);
    m.rod("wiperArm", a, b, 0.018, 5);
    m.rod("wiperArm", b, c, 0.015, 5);
    m.rod("wiperArm", on(1.95, -0.36, 0.02), on(2.95, -0.42, 0.025), 0.015, 4);
    m.prism("wiperArm", ngon(8, 0.055, 0, a[0], 0.03), a[1] - 0.06, a[1] + 0.03);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCr400bfNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("hull", () => putSkin(m, X, cutSkin({ rows: ROWS, cols: () => COLS, at: hullAt }, "white", FIELDS), (d) => (d < 0.6 ? 0.9 : 1.6)));
    m.scope("skirt", () => {
      drawBay(m, X, skirtAt, ROWS, CUT, BAY);
      drawFloor(m, X, skirtAt, [...ROWS.filter((d) => d >= 0.39 && d < BAY[0]), BAY[0]]);
      drawFloor(m, X, skirtAt, [BAY[1], ...ROWS.filter((d) => d > BAY[1])]);
    });
    lip(m, X);
    lines(m, X, number);
    emblem(m, X);
    wiper(m, X);
  });
}
