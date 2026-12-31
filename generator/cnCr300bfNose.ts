// The Fuxing CR300BF's nose, painted and fitted (docs/models/china-units-2.md, "The CR300BF's body"),
// on the hull of cnCr300bfHull.ts: outlines traced in the photographs of 5038 (from above, and side-on
// at Jiaozuo) and 5020 (from above on the other side) with the cameras fitted to them, and laid on the
// surface as [u round the section, d behind the tip]. The three agree within 0.03 in u and 0.1 m in d.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { curve, cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor, placed, rule } from "./cnCrh380clNose.ts";
import { BODY, hull, hullAt, JOIN, KZ, lowAt, skirtAt, topAt } from "./cnCr300bfHull.ts";

/** The leading bogie's centre (d): the opening stands round it, 3.85 to 7.55 m behind the tip. */
export const NOSE_BOGIE = 5.75;
/** The livery's heights along the cars: the lower line, the upper one straight under the dark band, the band, the foot of the blue. */
export const LINE2: Pt = [1.61, 1.685];
export const LINE1: Pt = [1.785, 1.89];
export const BAND: Pt = [1.89, 2.82];
export const FOOT = BODY.A;
/** The saloon's panes in the band. */
export const PANE_Y: Pt = [2.0, 2.72];

const ROWS: readonly number[] = [0, 0.008, 0.028, 0.065, 0.12, 0.2, 0.3, 0.41, 0.53, 0.66, 0.85, 1.08, 1.26, 1.36, 1.47, 1.68, 1.9, 2.2, 2.6, 3.05, 3.55, 4.1, 4.7, 5.3, 5.9, 6.5, 7.1, 7.7, JOIN];
const COLS: readonly number[] = [0, 0.12, 0.24, 0.36, 0.46, 0.53, 0.6, 0.72, 0.84, 1, 1.35, 1 + (BODY.S - BODY.Y) / (BODY.S - BODY.A), 2, 2.2, 2.4, 2.6, 2.8, 3];
/** The columns of a row: toward the join they close up on the coach body's own points round its roof, so that the two meet without a gap. */
const colsAt = (d: number): readonly number[] => { const k = Math.max(0, (d - 5.3) / (JOIN - 5.3)); return COLS.map((u, j) => (u < 1 ? u + (j / BODY.arc - u) * k : u)); };

// ---------------------------------------------------------------------------
// the paint, [u, d]

/** The canopy's charcoal, from the crown over the cab down along the windscreen to the broad U on the hatch. */
const CANOPY: readonly Pt[] = [[-0.01, 7.6], [0.1, 7.57], [0.2, 7.47], [0.298, 7.3], [0.38, 7.1], [0.44, 6.87], [0.48, 6.6], [0.498, 6.14], [0.507, 5.6], [0.512, 5.1], [0.517, 4.6], [0.52, 4.1], [0.524, 3.7], [0.532, 3.3], [0.54, 2.96], [0.545, 2.43], [0.552, 1.9], [0.557, 1.5], [0.553, 1.2], [0.56, 0.84], [0.571, 0.58], [0.556, 0.41], [0.5, 0.265], [0.4, 0.155], [0.28, 0.09], [0.14, 0.063], [-0.01, 0.055]];
/** Its border in the livery's gold: a hand wide over the cab, thin beside the bonnet and round the U. */
const BORDER: readonly Pt[] = [[-0.01, 7.8], [0.12, 7.77], [0.235, 7.68], [0.325, 7.53], [0.411, 7.33], [0.485, 7.08], [0.55, 6.8], [0.588, 6.45], [0.6, 6], [0.602, 5.5], [0.602, 5], [0.6, 4.4], [0.598, 3.8], [0.598, 3.2], [0.597, 2.7], [0.597, 2.2], [0.597, 1.8], [0.597, 1.4], [0.597, 1.15], [0.6, 0.84], [0.615, 0.62], [0.618, 0.44], [0.59, 0.285], [0.525, 0.175], [0.42, 0.095], [0.28, 0.052], [0.14, 0.036], [-0.01, 0.03]];
/** The windscreen in its dark frame, a broad low trapezoid with an arched top, and the clear glass in it. */
const SCREEN: readonly Pt[] = [[-0.01, 1.65], [0.12, 1.69], [0.23, 1.79], [0.3, 1.87], [0.4, 1.905], [0.475, 1.935], [0.486, 2], [0.486, 2.4], [0.488, 2.9], [0.491, 3.3], [0.486, 3.53], [0.445, 3.62], [0.34, 3.65], [0.2, 3.66], [0.1, 3.66], [-0.01, 3.66]];
const CLEAR: readonly Pt[] = [[-0.01, 1.98], [0.18, 1.995], [0.33, 2.01], [0.415, 2.02], [0.437, 2.1], [0.442, 2.5], [0.447, 2.9], [0.442, 3.13], [0.405, 3.23], [0.3, 3.25], [0.15, 3.225], [-0.01, 3.21]];
/** The raised cowl at the glass's foot: its front edge a flat crescent, the glass's foot over it. */
const COWL_FRONT: readonly Pt[] = [[-0.01, 1.325], [0.1, 1.33], [0.2, 1.345], [0.3, 1.385], [0.435, 1.52], [0.5, 1.72], [0.517, 1.895]];
const COWL_BACK: readonly Pt[] = [[-0.01, 1.65], [0.12, 1.69], [0.23, 1.79], [0.3, 1.87], [0.4, 1.905], [0.475, 1.935]];
/** The lamps in each lower corner of the canopy: a white cluster, narrow and square below, wide and leaning out above, the red tail light along its outer top. */
const LAMP: readonly Pt[] = [[0.36, 0.625], [0.358, 0.8], [0.382, 1.05], [0.405, 1.25], [0.44, 1.345], [0.5, 1.435], [0.537, 1.49], [0.535, 1.42], [0.518, 1.25], [0.512, 1.03], [0.508, 0.84], [0.484, 0.73], [0.42, 0.655]];
const TAIL: readonly Pt[] = [[0.534, 1.47], [0.518, 1.25], [0.512, 1.03], [0.509, 0.88], [0.494, 0.88], [0.497, 1.03], [0.503, 1.25], [0.518, 1.435]];
/** The roof light's bar over the windscreen. */
const ROOF_LIGHT: readonly Pt[] = [[-0.01, 3.955], [0.08, 3.96], [0.163, 3.99], [0.238, 4.43], [0.08, 4.435], [-0.01, 4.435]];
/** The wing round the cab window: its point low at the front, its foot nearly level, a slim arm up to the tip behind. */
const WING: readonly Pt[] = [[0.854, 1.37], [0.832, 1.6], [0.805, 1.8], [0.784, 2.1], [0.762, 2.4], [0.746, 2.8], [0.743, 3.2], [0.744, 3.5], [0.75, 3.9], [0.757, 4.3], [0.764, 4.7], [0.772, 5.2], [0.777, 5.7], [0.786, 6.3], [0.823, 5.9], [0.858, 5.6], [0.9, 5.3], [0.945, 5.03], [1.01, 4.8], [1.13, 4.52], [1.215, 4.34], [1.242, 4.16], [1.215, 3.85], [1.1, 3.42], [1.0, 3.02], [0.958, 2.68], [0.916, 2.14], [0.88, 1.7]];
/** The cab side window's black surround, a drop lying on its side that all but fills the wing, and the pane in it. */
const CAB_FRAME: readonly Pt[] = [[0.802, 5.12], [0.794, 4.92], [0.785, 4.55], [0.779, 4], [0.774, 3.5], [0.774, 3.05], [0.79, 2.82], [0.81, 2.72], [0.845, 2.7], [0.882, 2.78], [0.915, 2.94], [0.95, 3.22], [0.985, 3.57], [1.035, 3.94], [1.035, 4.22], [1.0, 4.4], [0.945, 4.62], [0.88, 4.86], [0.83, 5.07]];
const CAB_PANE: readonly Pt[] = [[0.814, 4.62], [0.803, 4.52], [0.79, 4], [0.782, 3.55], [0.782, 3.2], [0.8, 3.04], [0.85, 3.08], [0.945, 3.48], [0.968, 3.74], [0.968, 4.22], [0.935, 4.38], [0.86, 4.56]];
/** The band's front edge by height [d, y], slanting back to a round upper corner; the upper gold line runs out to its foot. */
const BAND_FRONT: readonly Pt[] = [[4.72, LINE1[0]], [4.84, LINE1[1]], [5.09, 2.14], [5.4, 2.42], [5.58, 2.58], [5.72, 2.69], [5.88, 2.765], [6.08, 2.8], [6.35, BAND[1]]];
/** Where the blue ends and the skirt's grey begins, sweeping down from the sides to the hatch's foot. */
const GREY: readonly Pt[] = [[2.995, 0.69], [2.9, 0.69], [2.715, 0.8], [2.535, 1.08], [2.43, 1.47], [2.35, 1.82], [2.25, 2.25], [2.15, 2.75], [2.06, 3.35], [2.01, 3.8], [1.998, 4.15]];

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
/** Points given by [d, height] in chart points. */
const high = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => [uAt(y, d), d]);
/** A line given by height, in chart points at every row and thirds between. */
const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0, ...ROWS.flatMap((d, i) => (i + 1 < ROWS.length ? [0, 1 / 3, 2 / 3].map((k) => d + (ROWS[i + 1]! - d) * k) : [d])).filter((d) => d > d0 + 0.05 && d < d1 - 0.05), d1];
  return high(ds.map((d): Pt => [d, y(d)]));
};
/** u where the hull is z wide (drawn) at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(c, d)[1] * KZ < z) a = c; else b = c; }
  return (a + b) / 2;
}
/** A round lamp on the hull: r metres round [u, d]. */
const disc = (u: number, d: number, r: number, n = 10): Pt[] => {
  const a = hull(u - 0.02, d), b = hull(u + 0.02, d), per = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.04;
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / per, d + Math.sin(t) * r * 1.1]; });
};
/** The lower line, run out to a point under the wing's. */
const LOW_LINE: readonly Pt[] = [...high([[1.2, 1.553], [1.6, 1.592], [2, 1.622], [2.5, 1.65], [3, 1.668]]), ...level(() => LINE2[1], 3.6, JOIN), ...level(() => LINE2[0], 3.6, JOIN).reverse(), ...high([[3, 1.606], [2.5, 1.597], [2, 1.58], [1.6, 1.566]])];

// the opening round the leading bogie, [d, height]: a long slant ahead, its rear corner round
const CUT: readonly Pt[] = ([[3.75, 0.2], [3.85, 0.33], [4.05, 0.42], [4.25, 0.5], [4.45, 0.56], [4.7, 0.59], [5.5, 0.6], [6.4, 0.6], [6.95, 0.6], [7.2, 0.575], [7.38, 0.52], [7.48, 0.44], [7.54, 0.35], [7.56, 0.2]] as Pt[]).map(([d, y]): Pt => {
  if (y < 0.25) return [2.08, d];
  let a = 0, b = 2;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(2 + c / 2, d)[0] > y) a = c; else b = c; }
  return [(a + b) / 2, d];
});
const BAY: Pt = [3.7, 7.6];

const FIELDS: readonly Field[] = [
  { mat: HOLE, outline: CUT.map(([v, d]): Pt => [2 + v / 2, d]) },
  { mat: "lampHead", outline: ROOF_LIGHT },
  { mat: "bfGlass", outline: CLEAR },
  { mat: "screenBlack", outline: SCREEN },
  { mat: "cowl", outline: [...COWL_FRONT, ...[...COWL_BACK].reverse()] },
  { mat: "lampRed", outline: TAIL },
  { mat: "lampHead", outline: disc(0.425, 0.775, 0.058) },
  { mat: "lampHead", outline: disc(0.442, 0.93, 0.058) },
  { mat: "lampHead", outline: [[0.42, 1.08], [0.485, 1.06], [0.49, 1.14], [0.427, 1.16]] },
  { mat: "lampWhite", outline: LAMP },
  { mat: "cabMask", outline: CANOPY },
  { mat: "border", outline: BORDER },
  { mat: "cabGlass", outline: curve(CAB_PANE, 2, true) },
  { mat: "cabMask", outline: curve(CAB_FRAME, 2, true) },
  { mat: "line", outline: WING },
  { mat: "line", outline: [...level(() => LINE1[1], 4.84, JOIN), ...level(() => LINE1[0], 4.72, JOIN).reverse()] },
  { mat: "band", outline: [...high(BAND_FRONT.slice(1)), ...level(() => BAND[1], 6.7, JOIN), ...level(() => BAND[0], 4.84, JOIN).reverse()] },
  { mat: "line2", outline: LOW_LINE },
  { mat: "skirtG", outline: [[3.01, 0.68], ...GREY.slice(1), [1.995, 4.7], [1.995, JOIN + 0.01], [3.01, JOIN + 0.01]] },
];

// ---------------------------------------------------------------------------
// seams and small parts

/** The coupler hatch, one surface with the nose: its seam from the middle of the top round the side to the middle of the foot. */
const HATCH: readonly Pt[] = curve([[0, 0.385], [0.2, 0.425], [0.42, 0.505], [0.6, 0.562], [0.72, 0.59], [0.83, 0.62], [0.95, 0.61], [1.4, 0.605], [2.05, 0.6], [2.25, 0.6], [2.42, 0.6], [2.57, 0.575], [2.72, 0.51], [2.86, 0.43], [2.98, 0.4]], 2).map(([u, d]): Pt => [Math.max(0, u), d]);
/** The joint between the front module and the body: from the border down the cheek to the grey. */
const MODULE: readonly Pt[] = curve([[0.602, 1.68], [0.7, 1.655], [0.8, 1.64], [0.92, 1.635], [1.4, 1.65], [2, 1.65], [2.2, 1.645], [2.38, 1.62]], 2);
const box = (y0: number, y1: number, d0: number, d1: number): Pt[] => high([[d0, y0], [d1, y0], [d1, y1], [d0, y1], [d0, y0]]);

/** China Railway's emblem on the bonnet: a ring open at the foot, the rail's head, web and base in it. */
function emblem(m: MeshBuilder, X: At): void {
  const put = placed(X, hullAt), C = 0.885, R: Pt = [0.165, 0.145], T = 0.02;
  // [across, up the bonnet] about the emblem's middle
  const on = (p: Pt): Vec3 => { const d = C + p[1]; return put([uAcross(d, Math.abs(p[0])), d], p[0] < 0 ? -1 : 1, 0.005); };
  const quads: Pt[][] = [];
  const n = 18, ring = (k: number, r: number): Pt => { const a = (-0.5 + 0.09 + (0.82 * k) / n) * 2 * Math.PI + Math.PI; return [(R[0] + r) * Math.sin(a) * -1, (R[1] + r) * Math.cos(a) * -1]; };
  for (let k = 0; k < n; k++) quads.push([ring(k, -T), ring(k + 1, -T), ring(k + 1, T), ring(k, T)]);
  const rect = (z0: number, z1: number, a: number, b: number): void => { quads.push([[z0, a], [0, a], [0, b], [z0, b]], [[0, a], [z1, a], [z1, b], [0, b]]); };
  rect(-0.07, 0.07, 0.03, 0.07);
  rect(-0.019, 0.019, -0.13, 0.03);
  rect(-0.115, 0.115, -0.17, -0.13);
  m.scope("emblem", () => {
    for (const q of quads) { const a = on(q[0]!), b = on(q[1]!), c = on(q[2]!), d = on(q[3]!); m.facets("emblem", [a, b, c, a, c, d], [0, 1, 0]); }
  });
}

/** The pale plough plate bolted under the nose, its rear end cut slanting ahead of the wheels: [d, half width]. */
const LIP: readonly Pt[] = [[1.39, 0], [1.42, 0.2], [1.55, 0.38], [1.78, 0.64], [2.28, 0.87], [2.68, 1.11], [3.2, 1.19], [3.95, 1.25]];
const LIP_Y: Pt = [0.185, 0.3];
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), y0 = LIP_Y[0], y1 = LIP_Y[1];
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < LIP.length; i++) {
      const d0 = LIP[i]![0], z0 = LIP[i]![1], d1 = LIP[i + 1]![0], z1 = LIP[i + 1]![1], last = i + 2 === LIP.length;
      const at = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z * KZ];
      const end = last ? d1 - 0.22 : d1, n: Vec3 = [e * (z1 - z0), 0, s * (d1 - d0)];
      m.facets("lip", [at(d0, y0, z0), at(end, y0, z1), at(d1, y1, z1), at(d0, y0, z0), at(d1, y1, z1), at(d0, y1, z0)], n);
      // its top ledge, the dark web up to the nose's floor behind it
      const zi0 = Math.max(0, z0 - 0.07), zi1 = z1 - 0.07, di0 = d0 + (i ? 0.03 : 0.07), di1 = d1 + 0.03, f = lowAt(1.45) + 0.03;
      m.facets("lip", [at(d0, y1, z0), at(d1, y1, z1), at(di1, y1, zi1), at(d0, y1, z0), at(di1, y1, zi1), at(di0, y1, zi0)], [0, 1, 0]);
      m.facets("skirtG", [at(di0, y1, zi0), at(di1, y1, zi1), at(di1, f, zi1), at(di0, y1, zi0), at(di1, f, zi1), at(di0, f, zi0)], n);
      m.facets("under", [at(d0, y0, z0), at(end, y0, z1), at(end, y0, 0), ...(z0 > 0 ? [at(d0, y0, z0), at(end, y0, 0), at(d0, y0, 0)] : [])], [0, -1, 0]);
      if (last) m.facets("under", [at(end, y0, z1), at(d1, y1, z1), at(d1, y1, 0), at(end, y0, z1), at(d1, y1, 0), at(end, y0, 0)], [-e, 0, 0]);
      // the bolts along it
      const zb = (z0 + z1) / 2, db = (d0 + d1) / 2, l = Math.hypot(d1 - d0, z1 - z0), td = (d1 - d0) / l, tz = (z1 - z0) / l;
      const b = (k: number, y: number): Vec3 => { const p = at(db + td * k, y, zb + tz * k); return [p[0] + e * tz * 0.004, p[1], p[2] + s * td * 0.004]; };
      m.facets("rubber", [b(-0.015, 0.228), b(0.015, 0.228), b(0.015, 0.258), b(-0.015, 0.228), b(0.015, 0.258), b(-0.015, 0.258)], n);
    }
  });
}

function lines(m: MeshBuilder, X: At, number: string): void {
  const on = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "hatchSeam", HATCH, 0.024, 0.014);
    rule(m, on, "seam", MODULE, 0.014);
    // the panel's joint from the module back to the grey
    rule(m, on, "hatchSeam", level(() => 1.022, 1.68, 4.1), 0.012);
    rule(m, on, "hatchSeam", [...SCREEN.slice(10)].map((p): Pt => [Math.max(0, p[0]), p[1] + 0.012]), 0.012);
    // the cowl's shadow on the bonnet, the bolts on it
    rule(m, on, "rubber", COWL_FRONT.map((p): Pt => [Math.max(0, p[0]), p[1]]), 0.02, 0.005);
    for (const [u, d] of [[0.06, 1.5], [0.19, 1.54], [0.32, 1.63], [0.43, 1.75]] as Pt[]) rule(m, on, "rubber", [[u, d - 0.018], [u, d + 0.018]], 0.036, 0.005);
    // the hatch's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.385, 0.3, 0.2, 0.12, 0.065, 0.028, 0.008, 0]) mid.push([d, topAt(d), 0]);
    const over = mid.length - 1;
    for (const d of [0.008, 0.028, 0.065, 0.12, 0.2, 0.3, 0.38]) mid.push([d, lowAt(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const a = mid[i]!, b = mid[i + 1]!, up = i < over ? 1 : -1, off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + up * 0.003, z];
      m.facets("hatchSeam", [off(a, 0.007), off(b, 0.007), off(b, -0.007), off(a, 0.007), off(b, -0.007), off(a, -0.007)], [e * Math.abs(b[1] - a[1]), up * Math.abs(b[0] - a[0]), 0]);
    }
    // the skirt: the pale line along its top, its panels' joints
    rule(m, on, "skirtPale", level(() => 0.945, 3.9, JOIN), 0.022, 0.004);
    for (const [d, y] of [[3.6, 0.36], [5.2, 0.62], [6.6, 0.62], [7.92, 0.32]] as Pt[]) rule(m, on, "skirtSeam", high([0.92, 0.82, 0.7, 0.55, 0.42, 0.32].filter((h) => h >= y).map((h): Pt => [d, h])), 0.012);
  });
  // ahead of the bogie: the two flaps over the couplings with their latches, the square hatches
  m.scope("flaps", () => {
    for (const d of [2.72, 3.12]) {
      rule(m, on, "skirtSeam", box(0.56, 0.76, d, d + 0.26), 0.012);
      rule(m, on, "skirtSeam", high([[d + 0.1, 0.66], [d + 0.16, 0.66]]), 0.05);
    }
    for (const [d, y] of [[2.05, 0.93], [2.6, 0.93], [3.4, 0.87], [4.6, 0.83], [5.3, 0.83], [6, 0.83], [6.7, 0.83], [7.4, 0.83], [8.1, 0.83]] as Pt[]) rule(m, on, "hatchSeam", high([[d - 0.014, y], [d + 0.014, y]]), 0.028);
    rule(m, on, "hatchSeam", high([[2.5, 1.09], [2.72, 1.09]]), 0.022);
    rule(m, on, "hatchSeam", high([[3.45, 1.09], [3.57, 1.09]]), 0.022);
  });
  // the number under the lower line, ahead of the band
  m.scope("number", () => {
    const w = 0.066, gap = 0.029, h = 0.12, L = number.length * (w + gap) - gap, d0 = 3.46;
    const tris = strokeText(number, 0, 0, h, w, gap, false, 0.018);
    // it reads toward the nose on the right side (+z), away from it on the left
    for (const s of [1, -1]) m.facets("lettering", tris.map((p): Vec3 => { const d = s * e > 0 ? d0 + L - p[0] : d0 + p[0]; return on([uAt(1.35 + p[1], d), d], s, 0.006); }), [0, 0, s]);
  });
}

/** The wiper, standing half raised from the middle of the cowl toward the left side. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.5), p[1] + lift, z]; };
  m.scope("wiper", () => {
    const a = on(1.55, 0.05, 0.05), b = on(1.85, -0.3, 0.08), c = on(2.3, -0.42, 0.06);
    m.rod("wiperArm", a, b, 0.018, 5);
    m.rod("wiperArm", b, c, 0.015, 5);
    m.rod("wiperArm", on(1.8, -0.5, 0.025), on(2.75, -0.34, 0.03), 0.015, 4);
    m.prism("wiperArm", ngon(8, 0.05, 0, a[0], 0.05), a[1] - 0.08, a[1] + 0.03);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCr300bfNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("hull", () => putSkin(m, X, cutSkin({ rows: ROWS, cols: colsAt, at: hullAt }, "body", FIELDS), (d) => (d < 0.6 ? 1.1 : 1.6)));
    m.scope("skirt", () => {
      drawBay(m, X, skirtAt, ROWS, CUT, BAY);
      // ahead of the bogie the grey runs on under the nose, down to the plough plate
      const e = Math.sign(X(0) - X(1)), front = [...ROWS.filter((d) => d > 0.5 && d < BAY[0]), BAY[0]];
      for (let i = 0; i + 1 < front.length; i++) {
        const a = skirtAt(2, front[i]!), b = skirtAt(2, front[i + 1]!), at = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
        m.facets("skirtG", [at(a, 1), at(b, 1), at(b, -1), ...(a[2] > 0 ? [at(a, 1), at(b, -1), at(a, -1)] : [])], [e * 0.3, -1, 0]);
      }
      drawFloor(m, X, skirtAt, [BAY[1], ...ROWS.filter((d) => d > BAY[1])]);
    });
    plough(m, X);
    lines(m, X, number);
    emblem(m, X);
    wiper(m, X);
  });
}
