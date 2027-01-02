// The CRH2G's hull (docs/models/china-units-3.md, "The CRH2G's body"): the long nose from its tip to the seam
// ahead of the passenger door, and the cars' section with the grey skirts behind it. Measured with cameras
// fitted together to five photographs of CRH2G-0001, 2422 and 4072 (assets/cr-crh2g/SOURCES.md; 38 points on
// the train, 1 - 8 px off): heights from the 3.7 m roof and the rail, lengths from the 2.5 m wheelbase and
// the 25.7 m end car. The body itself is the CRH2A's (cnCrh2aNose.ts `BODY`); widths are real, drawn times K.
//
// The surface is a chart of d (metres behind the tip) and u round the section: 0 the crown, 2 the edge of the
// grey mask, 3 the shoulder, 4 the crease that runs from the coupler hatch to the cab's window, 5 the stripe,
// 6 the widest height, 7 the foot - the centre line under the snout, the neck over the lip, the skirt's edge.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { BODY, JOIN, K } from "./cnCrh2aNose.ts";
import { smooth, type Chart } from "./cnCrh380clSkin.ts";

export { BODY, JOIN, K };
/** The leading bogie's centre behind the tip. */
export const NOSE_BOGIE = 4.53;
/** The body's foot as a share of its half width: the most the carbody kit gives (carbodyKit.ts `wl`), so that the skirts meet it. */
export const FOOT_SHARE = 0.98;
/** The skirts' section [y, half width drawn] from the joint line down to their foot, well over the wheels' middle. */
export const HEM: readonly Pt[] = [[BODY.B, BODY.W * FOOT_SHARE], [0.79, 1.592], [0.6, 1.565], [0.4, 1.475], [0.28, 1.37], [0.2, 1.27]];
export const FOOT_Y = 0.2;
/** The grey lower body's top is a fold of the cars' section, on the straight line of the CRH2A's side [height, share of the half width]. */
export const GREY_FOLD: Pt = [0.99, BODY.wa + (1 - BODY.wa) * ((0.99 - BODY.A) / (BODY.Y - BODY.A))];

/** By d: the centre line over the nose, the widest height and the half width there, the foot and its half width. */
const TOP = smooth([[0, 0.845], [0.012, 0.93], [0.04, 1.01], [0.1, 1.095], [0.2, 1.19], [0.42, 1.365], [0.69, 1.53], [0.96, 1.66], [1.23, 1.79], [1.76, 2.055], [2.29, 2.325], [2.56, 2.455], [3.09, 2.705], [3.63, 2.945], [4.16, 3.18], [4.43, 3.295], [4.69, 3.395], [4.96, 3.47], [5.22, 3.525], [5.48, 3.565], [5.75, 3.6], [6.28, 3.655], [7.07, 3.69], [JOIN, BODY.C]]);
const WAIST = smooth([[0, 0.845], [0.1, 0.86], [0.85, 0.92], [1.4, 0.96], [2.2, 1.1], [3, 1.2], [4, 1.3], [JOIN, BODY.Y]]);
const HALF = smooth([[0, 0], [0.012, 0.09], [0.04, 0.17], [0.1, 0.275], [0.2, 0.395], [0.35, 0.525], [0.55, 0.65], [0.83, 0.785], [1.1, 0.93], [1.4, 1.07], [1.8, 1.245], [2.24, 1.395], [2.57, 1.48], [3.04, 1.565], [3.6, 1.64], [4.2, 1.672], [5, 1.685], [6, 1.69], [JOIN, 1.69]]);
const FOOT = smooth([[0, 0.845], [0.012, 0.76], [0.04, 0.68], [0.07, 0.63], [0.12, 0.575], [0.18, 0.535], [0.3, 0.495], [0.5, 0.465], [0.93, 0.42], [1.25, 0.33], [1.6, 0.31], [2.4, 0.295], [2.9, 0.28], [3.4, 0.24], [4.2, FOOT_Y], [JOIN, FOOT_Y]]);
const FOOT_HALF = smooth([[0, 0], [1.25, 0], [1.3, 0.16], [1.4, 0.34], [1.6, 0.58], [2, 0.85], [2.4, 1.0], [2.9, 1.12], [3.4, 1.21], [4.2, 1.3], [JOIN, 1.27 / K]]);
/** The lines along the nose between the crown and the widest height, by d [half width] and [height]. */
const LINES: ReadonlyArray<readonly [readonly Pt[], readonly Pt[]]> = [
  // halfway out over the mask
  [[[0.85, 0.22], [1.3, 0.33], [2.42, 0.45], [2.95, 0.5], [3.47, 0.55], [3.98, 0.58], [4.47, 0.62], [5.32, 0.65], [6.5, 0.62], [JOIN, 0.62]], [[0.85, 1.575], [1.3, 1.77], [2.42, 2.335], [2.95, 2.57], [3.47, 2.8], [3.98, 3.01], [4.47, 3.21], [5.32, 3.455], [5.92, 3.55], [6.5, 3.605], [7.1, 3.635], [JOIN, 3.647]]],
  // the mask's edge
  [[[0.85, 0.43], [1.3, 0.56], [2.42, 0.835], [2.95, 0.92], [3.47, 1.01], [3.98, 1.095], [4.72, 1.13], [5.32, 1.165], [5.92, 1.15], [6.5, 1.09], [7.1, 1.02], [JOIN, 0.9]], [[0.85, 1.48], [1.3, 1.68], [2.42, 2.2], [2.95, 2.385], [3.47, 2.575], [3.98, 2.76], [4.47, 2.9], [5.32, 3.14], [5.92, 3.265], [6.5, 3.37], [7.1, 3.47], [JOIN, 3.582]]],
  // the shoulder, through the cab's window
  [[[0.85, 0.585], [1.75, 0.87], [2.58, 1.09], [3.6, 1.27], [4.53, 1.37], [5.52, 1.42], [7, 1.47], [JOIN, 1.5]], [[0.85, 1.41], [1.75, 1.74], [2.58, 2.05], [3.6, 2.42], [4.53, 2.705], [5.52, 2.975], [7, 3.2], [JOIN, 3.268]]],
  // the crease
  [[[0.85, 0.68], [1.3, 0.85], [1.75, 1.0], [2.58, 1.21], [3.6, 1.385], [4.6, 1.49], [5.34, 1.54], [6.05, 1.585], [7, 1.61], [JOIN, 1.622]], [[0.85, 1.28], [1.3, 1.4], [1.75, 1.515], [2.58, 1.78], [3.6, 2.08], [4.6, 2.3], [5.34, 2.49], [6.05, 2.65], [7, 2.85], [JOIN, 3.0]]],
  // the stripe
  [[[0.85, 0.765], [1.4, 1.035], [2.2, 1.36], [3, 1.53], [3.6, 1.615], [4.7, 1.668], [5.5, 1.678], [JOIN, 1.675]], [[0.85, 1.1], [1.4, 1.13], [2.2, 1.38], [3, 1.55], [3.6, 1.68], [4.7, 1.83], [5.5, 1.86], [6.7, 1.83], [JOIN, 1.8]]],
];
const TRACKS = LINES.map(([z, y]) => ({ z: smooth(z), y: smooth(y) }));
const ANGLES: readonly number[] = [70, 52, 38, 24, 12];

const roof = (k: number): Pt => { const a = ((BODY.arc - k) / BODY.arc) * (Math.PI / 2); return [BODY.S + (BODY.C - BODY.S) * Math.sin(a), (BODY.W * BODY.lean * Math.max(0, Math.cos(a))) / K]; };
/** The cars' section by column [u, height, half width]: the kit's own folds down to the skirt's joint, then the skirt's. */
const CAR: ReadonlyArray<readonly [number, number, number]> = [
  ...[0, 0.5, 1, 2, 2.33, 2.67, 3, 3.5, 4].map((u, k): readonly [number, number, number] => { const [y, z] = roof(k); return [u, y, z]; }),
  [5, 1.8, (BODY.W * (1 - ((1 - BODY.lean) * (1.8 - BODY.Y)) / (BODY.S - BODY.Y))) / K], [6, BODY.Y, BODY.W / K], [6.2, GREY_FOLD[0], (BODY.W * GREY_FOLD[1]) / K],
  ...HEM.map(([y, z], k): readonly [number, number, number] => [[6.22, 6.3, 6.5, 6.7, 6.85, 7][k]!, y, z / K]),
];
function carAt(u: number): Pt {
  let i = 0;
  while (i + 2 < CAR.length && CAR[i + 1]![0] < u) i++;
  const a = CAR[i]!, b = CAR[i + 1]!, k = (u - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** The seven places of the section d back that its upper curve runs through [height, half width]. */
function knots(d: number): Pt[] {
  const top = TOP(d), w = HALF(d), y = WAIST(d), blend = ease((d - 0.25) / 1.0), s = Math.max(d, 0.85);
  const out: Pt[] = [[top, 0]];
  TRACKS.forEach((t, i) => {
    const a = (ANGLES[i]! * Math.PI) / 180, q = 2 / 2.2, oval: Pt = [y + (top - y) * Math.sin(a) ** q, w * Math.cos(a) ** q];
    // ahead of the first measured section the lines keep their share of the width and the height
    const line: Pt = [y + ((t.y(s) - WAIST(s)) / (TOP(s) - WAIST(s))) * (top - y), (t.z(s) / HALF(s)) * w];
    out.push([oval[0] + (line[0] - oval[0]) * blend, oval[1] + (line[1] - oval[1]) * blend]);
  });
  out.push([y, w]);
  return out;
}
/** The surface at (u, d): the height and the half width (real). */
function section(u: number, d: number): Pt {
  let p: Pt;
  if (u <= 6) {
    const k = knots(d), i = Math.min(5, Math.floor(u)), t = u - i, at = (j: number): Pt => (j < 0 ? [k[1]![0], -k[1]![1]] : j > 6 ? [2 * k[6]![0] - k[5]![0], k[5]![1]] : k[j]!);
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    const f = (n: 0 | 1): number => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t * t * t);
    p = [f(0), Math.max(0, f(1))];
  } else {
    const a = ((u - 6) * Math.PI) / 2, y = WAIST(d), w = HALF(d), zf = FOOT_HALF(d), q = 2 / 2.5;
    p = [y - (y - FOOT(d)) * Math.sin(a) ** q, zf + (w - zf) * Math.max(0, Math.cos(a)) ** q];
  }
  // the lower half takes the skirt's section sooner: the skirts run straight behind the bogie
  const from = u <= 6 ? 6.3 : 4.0, own = ease((d - from) / (u <= 6 ? JOIN - from : 2.6));
  if (own === 0) return p;
  const c = carAt(u);
  return [p[0] + (c[0] - p[0]) * own, p[1] + (c[1] - p[1]) * own];
}
/** The smooth surface [d, height, half width as drawn]. */
export function nosePoint(u: number, d: number): Vec3 { const p = section(u, d); return [d, p[0], p[1] * K]; }

/** The skin's rows (d) and columns (u): its last row's corners are the car section's own. */
export const ROWS: readonly number[] = [0, 0.012, 0.04, 0.09, 0.16, 0.26, 0.38, 0.52, 0.68, 0.85, 1.05, 1.25, 1.35, 1.55, 1.8, 2.05, 2.3, 2.6, 2.9, 3.2, 3.55, 3.9, 4.25, 4.6, 4.95, 5.3, 5.7, 6.1, 6.55, 7.05, 7.6, JOIN];
export const COLUMNS: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.33, 2.67, 3, 3.25, 3.5, 3.75, 4, 4.33, 4.67, 5, 5.5, 6, 6.2, 6.3, 6.5, 6.7, 6.85, 7];
export const GRID: readonly Vec3[][] = ROWS.map((d) => COLUMNS.map((u) => nosePoint(u, d)));
/** The flat-faceted chart the skin is cut from. */
export const CHART: Chart = { rows: ROWS, cols: () => COLUMNS, at: nosePoint };

/** The place at (u, d) on the skin's flat facets. */
export function flat(u: number, d: number): Vec3 {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLUMNS.length && COLUMNS[j + 1]! < u) j++;
  const k = (d - ROWS[i]!) / (ROWS[i + 1]! - ROWS[i]!), t = (u - COLUMNS[j]!) / (COLUMNS[j + 1]! - COLUMNS[j]!);
  const a = GRID[i]![j]!, b = GRID[i]![j + 1]!, c = GRID[i + 1]![j + 1]!, e = GRID[i + 1]![j]!;
  const f = (n: 0 | 1 | 2): number => (t >= k ? a[n] + (b[n] - a[n]) * t + (c[n] - b[n]) * k : a[n] + (c[n] - e[n]) * t + (e[n] - a[n]) * k);
  return [f(0), f(1), f(2)];
}
/** The chart place at height y on the row d. */
export function flankAt(d: number, y: number): Pt {
  let a = 0, b = 7;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (flat(m, d)[1] > y) a = m; else b = m; }
  return [(a + b) / 2, d];
}
/** The chart place over the widest height on the row d, `z` metres (real) out from the middle. */
export function overAt(d: number, z: number): Pt {
  let a = 0, b = 6;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (flat(m, d)[2] / K < z) a = m; else b = m; }
  return [(a + b) / 2, d];
}
/** The bends of the faceted hull along the chart's straight line from p to q ([u, d], ends included): where it crosses a row, a column or a cell's diagonal. */
export function bends(p: Pt, q: Pt): Vec3[] {
  const at = (t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], cuts: number[] = [0, 1];
  const cross = (a: number, b: number, lines: readonly number[]): void => { for (const l of lines) if ((l - a) * (l - b) < 0) cuts.push((l - a) / (b - a)); };
  cross(p[0], q[0], COLUMNS); cross(p[1], q[1], ROWS); cuts.sort((a, b) => a - b);
  const diagonals: number[] = [];
  for (let n = 0; n + 1 < cuts.length; n++) {
    const a = at(cuts[n]!), b = at(cuts[n + 1]!), c = at((cuts[n]! + cuts[n + 1]!) / 2);
    let i = 0, j = 0;
    while (i + 2 < ROWS.length && ROWS[i + 1]! < c[1]) i++;
    while (j + 2 < COLUMNS.length && COLUMNS[j + 1]! < c[0]) j++;
    const off = (r: Pt): number => (r[0] - COLUMNS[j]!) / (COLUMNS[j + 1]! - COLUMNS[j]!) - (r[1] - ROWS[i]!) / (ROWS[i + 1]! - ROWS[i]!), f = off(a), g = off(b);
    if (f * g < -1e-12) diagonals.push(cuts[n]! + ((cuts[n + 1]! - cuts[n]!) * f) / (f - g));
  }
  for (const t of diagonals) cuts.push(t);
  cuts.sort((a, b) => a - b);
  return cuts.map((t): Vec3 => { const r = at(t); return flat(r[0], r[1]); });
}
