// The nose of the Talgo 350, Renfe class 102 and its sister 112 ("Pato", the duck), from its tip to the
// joint across the roof ahead of the crew's door (docs/models/spain-trains.md). Measured with cameras
// fitted together to five photographs and a line scan of set 01 (assets/renfe-s102/SOURCES.md), about 2 px
// of error over the shared points. d metres run back from the tip, y up from the rail, z out from the
// centre line.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the foot of the cab's
// canopy, 4/3 the edge of its grey, 2 the fold along the side (the black line), 3 the widest height,
// 4 the skirt's foot, 5 the centre line below. Ahead of the windscreen u only divides the bill's arch.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";
import { between, cross, curve, dot, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";
import { stroke } from "./esS106Nose.ts";

type At = (d: number) => number;

/** The power car's section behind the nose (the kit's sliceBody): half width, widest height, shoulder, crown, the side's lean, the skirt's foot and top, their widths over W. */
export const BODY = { W: 1.471, Y: 1.2, S: 3.12, C: 3.9, lean: 0.995, B: 0.712, A: 0.925, wa: 0.995, wl: 0.975, roofPower: 1.9, arc: 9 } as const;
/** Where the nose ends: just behind the black joint across the roof. */
export const JOIN = 7.0;
/** The leading bogie's centre. */
export const NOSE_BOGIE = 5.76;
/** The dark shield under the white, its foot. */
export const SHIELD = 0.38;

// ---------------------------------------------------------------------------
// the surface

const TIP = 1.04;
/** The centre line over and under the tip. */
const TOP = smooth([[0, TIP], [0.004, 1.075], [0.018, 1.125], [0.055, 1.204], [0.119, 1.265], [0.2, 1.307], [0.458, 1.4], [0.824, 1.532], [1.374, 1.748], [1.743, 1.877], [2.29, 2.057], [2.656, 2.154], [2.97, 2.206], [3.15, 2.25], [3.4, 2.485], [3.75, 2.8], [4.12, 3.085], [4.486, 3.34], [4.67, 3.455], [4.945, 3.565], [5.22, 3.65], [5.587, 3.745], [5.954, 3.82], [6.32, 3.87], [6.7, 3.895], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, TIP], [0.004, 0.87], [0.018, 0.74], [0.05, 0.66], [0.1, 0.635], [0.2, 0.62], [0.45, 0.6], [0.7, 0.53], [1, 0.45], [1.5, 0.395], [2, SHIELD], [JOIN, SHIELD]]);
/** The fold along the side: its height and half width. */
const FOLD_Y = smooth([[0, TIP], [0.018, 1.055], [0.055, 1.08], [0.145, 1.13], [0.3, 1.18], [0.45, 1.225], [0.72, 1.285], [0.985, 1.342], [1.5, 1.435], [2.048, 1.561], [2.954, 1.7], [3.7, 1.813], [4.37, 1.94], [4.95, 2.075], [5.37, 2.217], [6.05, 2.53], [6.5, 2.82], [6.95, 3.118], [JOIN, BODY.S]]);
const FOLD_Z = smooth([[0, 0], [0.004, 0.17], [0.018, 0.34], [0.045, 0.52], [0.08, 0.665], [0.145, 0.825], [0.25, 0.96], [0.4, 1.07], [0.55, 1.135], [0.72, 1.18], [0.985, 1.235], [1.5, 1.32], [2.048, 1.375], [2.954, 1.435], [4.37, 1.445], [6.05, 1.455], [JOIN, BODY.W * BODY.lean]]);
/** The widest height and how much wider than the fold it is. */
const WAIST = smooth([[0, TIP], [0.03, 0.96], [0.1, 0.95], [0.5, 1.0], [1, 1.05], [2, 1.14], [3, BODY.Y], [JOIN, BODY.Y]]);
const OUT = smooth([[0, 0], [0.1, 0.008], [1, 0.012], [2, 0.012], [3, 0.012], [JOIN, BODY.W * (1 - BODY.lean)]]);
/** The canopy's foot: [d, y] and [d, z]; the edge of its grey on the shoulder. */
const FOOT_Y = smooth([[3.15, 2.215], [3.4, 2.276], [3.77, 2.338], [4.2, 2.42], [4.4, 2.456], [4.72, 2.59], [5.05, 2.815], [5.28, 3.016], [5.8, 3.29], [6.4, 3.46], [JOIN, 3.496]]);
const FOOT_Z = smooth([[3.15, 0.5], [3.4, 0.67], [3.77, 0.845], [4.2, 0.96], [4.4, 0.985], [4.72, 1.05], [5.05, 1.085], [5.28, 1.09], [5.8, 1.15], [6.4, 1.21], [JOIN, 1.258]]);
const RIM_Y = smooth([[2.97, 2.108], [3.23, 2.161], [3.6, 2.235], [4.06, 2.318], [4.4, 2.383], [4.6, 2.44], [5.0, 2.62], [5.4, 2.84], [5.75, 3.06], [6.04, 3.24], [6.4, 3.4], [JOIN, 3.43]]);
const RIM_Z = smooth([[2.97, 0.83], [3.23, 0.86], [3.6, 1.05], [4.06, 1.23], [4.4, 1.28], [4.6, 1.3], [5.0, 1.31], [5.75, 1.29], [6.04, 1.295], [6.4, 1.3], [JOIN, 1.3322]]);
/** The arch's power on the bill and on the canopy. */
const BILL: readonly Pt[] = [[0, 2.5], [0.2, 2.7], [0.45, 2.6], [0.7, 2.2], [1.5, 1.95], [3.4, 2]];
const CANOPY: readonly Pt[] = [[3.1, 2], [3.7, 2.3], [4.3, 2.7], [5.5, 2.7], [6.3, 2.2], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[0, 3.6], [0.3, 4], [1, 4], [2, 5], [JOIN, 5]];
/** The angle of the bill's arch at u = 1. */
const PART: readonly Pt[] = [[0, 0.5], [0.3, 0.52], [2, 0.5], [3.1, 0.43], [3.4, 0.46]];

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const ease = (d: number, a: number, b: number): number => { const t = Math.max(0, Math.min(1, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The kit's own roof arch at 0 the crown to 9 the shoulder, straight between its ten corners. */
function roofAt(k: number, S: number, C: number, w: number): Pt {
  const i = Math.min(8, Math.floor(k + 1e-9)), q = 2 / BODY.roofPower;
  const at = (j: number): Pt => { const a = (j / 9) * (Math.PI / 2); return [S + (C - S) * Math.max(0, Math.cos(a)) ** q, w * Math.sin(a) ** q]; };
  const [a, b] = [at(i), at(i + 1)];
  return [mix(a[0], b[0], k - i), mix(a[1], b[1], k - i)];
}
/** The canopy, the ledge round its foot and the shoulder down to the fold. */
function canopy(u: number, d: number): Pt {
  const fy = FOOT_Y(d), fz = FOOT_Z(d), ry = RIM_Y(d), rz = RIM_Z(d);
  if (u <= 1) {
    const q = 2 / edgeAt(CANOPY, d), a = (u * Math.PI) / 2;
    return [fy + (TOP(d) - fy) * Math.max(0, Math.cos(a)) ** q, fz * Math.sin(a) ** q];
  }
  if (u <= 4 / 3) { const t = (u - 1) * 3; return [mix(fy, ry, t) - 0.05 * t * (1 - t), mix(fz, rz, t)]; }
  const t = ((u - 4 / 3) * 1.5 * Math.PI) / 2, y = FOLD_Y(d), z = FOLD_Z(d);
  return [y + (ry - y) * Math.max(0, Math.cos(t)) ** 0.92, rz + (z - rz) * Math.sin(t) ** 0.92];
}
/** The bill's arch from the crown to the fold. */
function bill(u: number, d: number): Pt {
  const a0 = edgeAt(PART, d), a = u <= 1 ? u * a0 : a0 + (u - 1) * (Math.PI / 2 - a0), q = 2 / edgeAt(BILL, d), y = FOLD_Y(d);
  return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, FOLD_Z(d) * Math.sin(a) ** q];
}
/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  if (u <= 2) {
    const k = ease(d, 3.12, 3.4), p = k < 1 ? bill(u, d) : canopy(u, d);
    if (k === 0 || (k === 1 && d < 5.9)) return p;
    if (k < 1) { const q = canopy(u, d); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; }
    const t = ease(d, 5.9, JOIN), r = roofAt(u <= 1 ? u * 6 : 6 + (u - 1) * 3, FOLD_Y(d), TOP(d), FOLD_Z(d));
    return [mix(p[0], r[0], t), mix(p[1], r[1], t)];
  }
  const y = WAIST(d), z = FOLD_Z(d) + OUT(d);
  if (u <= 3) return [mix(FOLD_Y(d), y, u - 2), mix(FOLD_Z(d), z, u - 2)];
  // below the widest height: a round chin at the front, the skirt's straight sides behind
  const a = (Math.min(1, (u - 3) * (u <= 4 ? 0.7 : 0) + (u > 4 ? 0.7 + (u - 4) * 0.3 : 0)) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), low = BOTTOM(d);
  const p: Pt = [y - (y - low) * Math.sin(a) ** n, z * Math.max(0, Math.cos(a)) ** n], k = ease(d, 0.9, 2.4);
  if (k === 0) return p;
  const side: Pt = u <= 4 ? [edgeAt([[3, BODY.Y], [3.3, BODY.A], [3.6, BODY.B], [4, SHIELD]], u), z * edgeAt([[3, 1], [3.3, BODY.wa], [3.6, BODY.wl], [4, 0.95]], u)] : [SHIELD, z * 0.95 * (5 - u)];
  return [mix(p[0], side[0], k), mix(p[1], side[1], k)];
}
const ROWS: readonly number[] = [0, 0.004, 0.018, 0.045, 0.09, 0.15, 0.24, 0.36, 0.5, 0.7, 0.98, 1.3, 1.65, 2.05, 2.5, 2.96, 3.14, 3.27, 3.4, 3.6, 3.85, 4.12, 4.42, 4.67, 4.95, 5.28, 5.65, 6.05, 6.5, JOIN];
const COLS: readonly number[] = [0, 1 / 6, 1 / 3, 0.5, 2 / 3, 5 / 6, 1, 7 / 6, 4 / 3, 1.5, 5 / 3, 11 / 6, 2, 3, 3.3, 3.6, 4, 5];
export const CHART = new NoseChart({ section, uMax: 5, rows: ROWS, cols: COLS, core: (d) => mix(1.0, 1.9, ease(d, 0.4, 4)) });

/** u where the surface d back stands z from the centre, above the fold. */
function uAtZ(d: number, z: number): number {
  let a = 0, b = 2;
  for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (section(m, d)[1] < z) a = m; else b = m; }
  return (a + b) / 2;
}

/** The height and half width on the skin's flat facets at (u, d): each cell is cut in two along its diagonal. */
function facetAt(u: number, d: number): Pt {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < u) j++;
  const [u0, u1, d0, d1] = [COLS[j]!, COLS[j + 1]!, ROWS[i]!, ROWS[i + 1]!], ku = (u - u0) / (u1 - u0), kd = (d - d0) / (d1 - d0);
  const a = section(u0, d0), c = section(u1, d1), b = ku >= kd ? section(u1, d0) : section(u0, d1);
  const at = (k: 0 | 1): number => (ku >= kd ? a[k] + (b[k] - a[k]) * ku + (c[k] - b[k]) * kd : a[k] + (c[k] - b[k]) * ku + (b[k] - a[k]) * kd);
  return [at(0), at(1)];
}
/** The chart place of a point (z, y) of the front seen from ahead, on the flat facets: a line across the front stays level. */
function onFront(z: number, y: number): Pt {
  let [u, d] = CHART.ofFront(z, y);
  const miss = (uu: number, dd: number): number => { const p = facetAt(uu, dd); return Math.hypot(p[0] - y, p[1] - z); };
  let e = miss(u, d);
  for (let i = 0; i < 30 && e > 2e-4; i++) {
    const h = 1e-5, p = facetAt(u, d), pu = facetAt(u + h, d), pd = facetAt(u, d + h);
    const [a, b, c, f] = [(pu[0] - p[0]) / h, (pd[0] - p[0]) / h, (pu[1] - p[1]) / h, (pd[1] - p[1]) / h], det = a * f - b * c;
    if (Math.abs(det) < 1e-9) break;
    const ey = y - p[0], ez = z - p[1], su = (ey * f - b * ez) / det, sd = (a * ez - c * ey) / det;
    let k = 1;
    for (; k > 0.01; k /= 2) {
      const uu = Math.min(5, Math.max(0, u + su * k)), dd = Math.max(1e-4, d + sd * k), q = miss(uu, dd);
      if (q < e) { u = uu; d = dd; e = q; break; }
    }
    if (k <= 0.01) break;
  }
  return [u, d];
}
/** The level line at height y across the front from the middle out to half width z1: only the points a straight line between its neighbours would miss by over two millimetres. */
function level(y: number, z1: number): Pt[] {
  const n = Math.round(z1 / 0.01), all: Pt[] = [];
  for (let i = 0; i <= n; i++) all.push(onFront((z1 * i) / n, y));
  const out: Pt[] = [all[0]!];
  let from = 0;
  for (let i = 2; i <= n; i++) {
    const a = all[from]!, b = all[i]!;
    let off = 0;
    for (let k = 1; k < 8; k++) off = Math.max(off, Math.abs(facetAt(a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8)[0] - y));
    if (off > 0.0022) { out.push(all[i - 1]!); from = i - 1; }
  }
  out.push(all[n]!);
  return out;
}

// ---------------------------------------------------------------------------
// outlines. [z, d] seen from above, [d, y] from the side, [z, y] from ahead

/** The coupler cover: the seam across its top, on round the corner of the bill down to the shield's edge; its halves' outer seams. */
const LID: readonly Pt[] = [[0, 0.178], [0.25, 0.195], [0.5, 0.25], [0.72, 0.33], [0.906, 0.426]];
const CORNER: readonly Pt[] = [[0.98, 0.45], [1.07, 0.52], [1.13, 0.6]];
const CORNER_SIDE: readonly Pt[] = [[0.72, 1.18], [0.82, 1.02], [0.9, 0.87], [0.985, 0.72]];
/** The headlamp under its clear cover: the outline from the inner front corner along the fold to the rear, back over the top. */
const LAMP_LOW: readonly Pt[] = [[0.825, 0.672], [1.0, 0.775], [1.15, 0.89], [1.21, 0.95], [1.245, 1.03], [1.33, 1.58], [1.372, 2.03]];
const LAMP_TOP: readonly Pt[] = [[0.825, 0.672], [0.862, 1.05], [0.879, 1.35], [0.905, 1.49], [1.09, 1.645], [1.24, 1.83], [1.372, 2.03]];
/** The grey apron ahead of the windscreen; the grey's edge on the shoulder where it climbs to the roof. */
const APRON: readonly Pt[] = [[0, 1.86], [0.2, 1.865], [0.36, 1.91], [0.5, 2.02], [0.65, 2.22], [0.75, 2.43], [0.8, 2.7], [0.83, 2.96]];
const HOOD_RISE: readonly Pt[] = [[5.28, 2.77], [5.65, 3.0], [6.05, 3.245], [6.4, 3.42], [6.7, 3.485], [JOIN - 1e-6, 3.496]];
/** The windscreen: the dark field, the glass, the edge of the lamp panel over it. */
const SCREEN: readonly Pt[] = [[0, 3.17], [0.3, 3.215], [0.5, 3.325], [0.535, 3.4], [0.56, 3.62], [0.6, 4.2], [0.625, 4.7], [0.64, 5.1], [0.645, 5.4], [0.61, 5.5], [0.35, 5.47], [0, 5.46]];
const PANE: readonly Pt[] = [[0, 3.49], [0.3, 3.52], [0.53, 3.6], [0.565, 4.0], [0.595, 4.4], [0.605, 4.67], [0.3, 4.62], [0, 4.61]];
/** The cab's side window, its dark field and its glass: a long triangle pointing down along the windscreen's foot. */
export const MASK: readonly [readonly Pt[], readonly Pt[]] = [[[3.4, 2.3], [3.75, 2.555], [4.2, 2.885], [4.7, 3.23], [4.82, 3.3], [4.88, 3.295], [5.15, 3.12], [5.255, 3.06]], [[3.4, 2.3], [3.62, 2.33], [3.85, 2.375], [4.2, 2.45], [4.42, 2.5], [4.7, 2.62], [5.0, 2.825], [5.2, 2.985], [5.255, 3.06]]];
export const CAB_PANE: readonly [readonly Pt[], readonly Pt[]] = [[[3.74, 2.5], [4.2, 2.86], [4.66, 3.17], [4.74, 3.185], [4.99, 3.045], [5.02, 3.0]], [[3.74, 2.5], [4.0, 2.485], [4.25, 2.52], [4.5, 2.6], [4.72, 2.73], [4.95, 2.92], [5.02, 3.0]]];
/** The black line along the fold, its half height from the lamp to the kink at the roof's joint. */
const FOLD: readonly Pt[] = [[2.97, 0.014], [4.4, 0.02], [6.95, 0.026]];
/** The shunting flap low behind the lamp and the panel's seams on the side. */
const FLAP: readonly Pt[] = [[1.506, 1.28], [1.632, 1.05], [2.44, 1.19], [2.439, 1.425], [1.506, 1.28]];
/** The stripes: [d, top, bottom]. */
const GREY: ReadonlyArray<readonly [number, number, number]> = [[0.25, 1.018, 0.972], [0.8, 1.065, 1.008], [1.37, 1.12, 1.05], [1.74, 1.19, 1.115], [2.1, 1.255, 1.17], [2.43, 1.286, 1.2], [2.95, 1.293, 1.207], [JOIN, 1.293, 1.207]];
const PURPLE: ReadonlyArray<readonly [number, number, number]> = [[0.25, 0.938, 0.865], [0.8, 0.97, 0.87], [1.37, 1.01, 0.9], [1.74, 1.055, 0.925], [2.1, 1.1, 0.935], [2.43, 1.135, 0.935], [2.95, 1.14, 0.93], [JOIN, 1.14, 0.93]];
/** Avlo's stripes [d, y], each a top and a lower edge; they run on over the power car's side. */
export const ORANGE: readonly [readonly Pt[], readonly Pt[]] = [[[5.3, 3.1], [5.73, 3.07], [6.14, 3.02], [6.4, 2.94], [6.69, 2.78], [7.06, 2.62], [7.52, 2.45], [8.09, 2.25], [8.82, 2.01], [9.79, 1.73], [11.12, 1.4], [12.18, 1.17], [13.4, 0.95]], [[5.2, 2.92], [5.47, 2.88], [5.84, 2.82], [6.03, 2.73], [6.32, 2.6], [6.65, 2.48], [7.03, 2.34], [7.6, 2.13], [8.42, 1.85], [9.79, 1.47], [11.13, 1.18], [12.55, 0.95]]];
export const TURQUOISE: readonly [readonly Pt[], readonly Pt[]] = [[[4.45, 2.44], [4.8, 2.42], [5.02, 2.39], [5.31, 2.29], [5.53, 2.17], [5.94, 1.97], [6.24, 1.88], [6.56, 1.74], [6.95, 1.6], [7.54, 1.38], [8.16, 1.2], [9.05, 0.95]], [[4.1, 2.36], [4.38, 2.3], [4.63, 2.22], [4.93, 2.14], [5.18, 2.05], [5.55, 1.86], [5.93, 1.68], [6.29, 1.54], [6.92, 1.3], [7.69, 1.08], [8.35, 0.95]]];
export const SLIVER: readonly [readonly Pt[], readonly Pt[]] = [[[6.52, 2.022], [6.98, 1.9], [7.62, 1.74], [8.4, 1.53], [9.26, 1.33], [10.0, 1.17], [11.05, 0.95]], [[6.52, 2.018], [6.98, 1.85], [7.61, 1.64], [8.39, 1.38], [9.25, 1.15], [10.15, 0.95]]];
/** The equipment hatch over the leading bogie. */
const HATCH: readonly Pt[] = [[5.85, 1.68], [5.89, 1.64], [6.34, 1.64], [6.38, 1.68], [6.38, 2.37], [6.33, 2.4], [5.9, 2.17], [5.85, 2.1], [5.85, 1.68]];
/** The bogie's opening: its top, where the skirt ends ahead of it, the shield's arc down to its foot. */
export const BAY = { y: BODY.A, d: 4.46, arc: [[4.46, 0.72], [4.3, 0.62], [4.0, 0.52], [3.6, 0.44], [3.05, SHIELD]] as readonly Pt[] } as const;
/** The air intakes ahead of the windscreen: the tip, then the flared sides back to the straight rear edge. */
const INTAKE: readonly Pt[] = [[0, 2.0], [0.035, 2.18], [0.065, 2.38], [0.1, 2.55], [0.148, 2.66]];
const INTAKE_Z = 0.195;

/** "renfe" as this train wears it: leaning forward, `w` its strokes' width, `k` the f's reach. */
export const renfe = (w: number, k: number): Pt[] => renfeLetters(w, k).map((q): Pt => [q[0] + 0.2 * q[1] - 0.04, q[1]]);
/** What a livery paints on the nose. */
export interface NosePaint { livery: "ave" | "avlo"; body: string }

const HOLE = "hole";
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [uAtZ(d, Math.max(0, z)), d]);
const beside = (t: readonly Pt[]): Pt[] => t.map((p): Pt => CHART.ofSide(p));
const zero = (p: Pt): Pt => [0, p[1]];
/** A line on the side with points close enough to follow the surface. */
const dense = (t: readonly Pt[], step = 0.3): Pt[] => t.flatMap((a, i): Pt[] => {
  if (i + 1 === t.length) return [a];
  const b = t[i + 1]!, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, k): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});
/** A stripe that starts on the front: its two edges in the chart. */
function around(t: ReadonlyArray<readonly [number, number, number]>, k: 1 | 2, y0: number): Pt[] {
  const front = level(y0, 0.86);
  return [...front, ...CHART.side(t.map((r): Pt => [r[0], r[k]]))];
}

/** The nose's paint, the first field over the later ones. */
function fieldsOf(p: NosePaint): PaintField[] {
  const lampLow = above(curve(LAMP_LOW)), lampTop = above(curve(LAMP_TOP, 1));
  const screen = above(SCREEN), pane = above(PANE), apron = above(curve(APRON));
  const lid = [...above(curve(LID)), ...above(CORNER), ...beside(CORNER_SIDE)];
  const bayTop = CHART.side([[BAY.d, BAY.y], [JOIN, BAY.y]]), arc = dense(BAY.arc, 0.2).map((q): Pt => CHART.ofSide(q));
  const edge = [...level(0.73, 1), ...CHART.side([[0.5, 0.728], [1.2, 0.724], [2.4, 0.72], [BAY.d, 0.72]])];
  const intake = (s: 1 | -1): Pt[] => above(INTAKE.map(([z, d]): Pt => [INTAKE_Z + s * z, d]));
  const rim = [...ROWS.filter((d) => d > 2.965 && d < 5.2).map((d): Pt => [d < 3.4 ? uAtZ(d, RIM_Z(d)) : 4 / 3, d]), ...CHART.side(HOOD_RISE)];
  const fold = FOLD.flatMap((a, i): Pt[] => (i + 1 === FOLD.length ? [a] : [a, [(a[0] + FOLD[i + 1]![0]) / 2, (a[1] + FOLD[i + 1]![1]) / 2]]));
  const down = (d: number, w: number): number => w / Math.max(0.05, FOLD_Y(d) - WAIST(d)), up = (d: number, w: number): number => { const q = section(1.9, d), r = section(2, d); return (0.1 * w) / Math.hypot(q[0] - r[0], q[1] - r[1]); };
  const out: PaintField[] = [
    { mat: HOLE, parts: [...between(bayTop, bayTop.map((q): Pt => [5, q[1]])), ...between(arc, arc.map((q): Pt => [5, q[1]]))] },
    { mat: HOLE, parts: between(intake(-1), intake(1)) },
    // the joint across the roof, on along the fold: one black rubber
    { mat: "rubber", parts: between(COLS.filter((u) => u <= 2).map((u): Pt => [u, 6.915]), COLS.filter((u) => u <= 2).map((u): Pt => [u, 6.96])) },
    { mat: "rubber", parts: between(fold.map((q): Pt => [2 - up(q[0], q[1]), q[0]]), fold.map((q): Pt => [2 + down(q[0], q[1]), q[0]])) },
    { mat: "screenGlass", parts: between(pane, pane.map(zero)) },
    { mat: "screenFrame", parts: between(screen, screen.map(zero)) },
    { mat: "mask", parts: line(beside([[4.2, 2.86], [4.29, 2.76], [4.38, 2.67], [4.47, 2.59]]), 0.05, 1.1) },
    { mat: "sideGlass", parts: strip(CHART.side(CAB_PANE[0]), CHART.side(CAB_PANE[1])) },
    { mat: "mask", parts: strip(CHART.side(MASK[0]), CHART.side(MASK[1])) },
    { mat: "rim", parts: [...line(lampLow, 0.022, 1.2), ...line(lampTop, 0.018, 1.2)] },
    { mat: "lampPane", parts: between(lampLow, lampTop) },
    { mat: "seam", parts: line(lid, 0.016, 1.1) },
    { mat: "seam", parts: line([[uAtZ(0.426, 0.906), 0.426], ...[1.26, 1.22, 1.17, 1.12, 1.07, 1.02, 0.97, 0.92, 0.87, 0.82, 0.77, 0.72, 0.67].map((y) => onFront(0.9, y))], 0.014, 1.1) },
    { mat: "seam", parts: [[[0, 2.958], [4, 2.958], [4, 2.972], [0, 2.972]]] },
    { mat: "seam", parts: line(beside(dense(FLAP)), 0.01, 1.2) },
    { mat: "seam", parts: line(beside(dense(HATCH)), 0.012, 1.2) },
    { mat: "hood", parts: [...between(apron, apron.map(zero)), ...between([apron[apron.length - 1]!, ...rim], [apron[apron.length - 1]!, ...rim].map(zero))] },
  ];
  const upTo = (t: readonly Pt[]): Pt[] => [...t.filter((q) => q[0] < JOIN - 1e-6), [JOIN, edgeAt(t, JOIN)]];
  const sweep = (t: readonly [readonly Pt[], readonly Pt[]]): Pt[][] => strip(CHART.side(upTo(t[0])), CHART.side(upTo(t[1])));
  if (p.livery === "avlo") out.push({ mat: "orange", parts: sweep(ORANGE) }, { mat: "turquoise", parts: sweep(TURQUOISE) }, { mat: "white", parts: sweep(SLIVER) });
  else out.push(
    { mat: "stripeGrey", parts: strip(around(GREY, 1, 0.98), around(GREY, 2, 0.94)) },
    { mat: "purple", parts: strip(around(PURPLE, 1, 0.918), around(PURPLE, 2, 0.85)) },
  );
  out.push({ mat: "shield", parts: between(edge, edge.map((q): Pt => [5, q[1]])) });
  return out;
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The opening round the leading bogie: the shield's rear wall under its arc, the ceiling, the inner faces of the sides. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.05, top = 1.18;
  const half = (p: Pt): number => CHART.point(CHART.ofSide(p)[0], p[0])[2];
  const quad = (mat: string, p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets(mat, [p, q, r, p, r, t], n);
  m.scope("bogie bay", () => {
    const arc: Pt[] = [[BAY.d, top], [BAY.d, BAY.y], ...BAY.arc];
    for (let i = 0; i + 1 < arc.length; i++) {
      const [p, q] = [arc[i]!, arc[i + 1]!], [zp, zq] = [half(p) - (i === 0 ? T : 0), half(q) - (i === 0 ? T : 0)];
      quad("under", [X(p[0]), p[1], zp], [X(p[0]), p[1], -zp], [X(q[0]), q[1], -zq], [X(q[0]), q[1], zq], [-e, -0.2, 0]);
    }
    const ds = [BAY.d, ...ROWS.filter((d) => d > BAY.d + 1e-6)];
    for (let i = 0; i + 1 < ds.length; i++) {
      const [p, q] = [ds[i]!, ds[i + 1]!], z = (d: number, y: number): number => half([d, y]) - T;
      quad("under", [X(p), top, z(p, top)], [X(q), top, z(q, top)], [X(q), top, -z(q, top)], [X(p), top, -z(p, top)], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(p), top, s * z(p, top)], [X(q), top, s * z(q, top)], [X(q), BAY.y, s * z(q, BAY.y)], [X(p), BAY.y, s * z(p, BAY.y)], [0, 0, -s]);
        quad("under", [X(p), BAY.y, s * half([p, BAY.y])], [X(q), BAY.y, s * half([q, BAY.y])], [X(q), BAY.y, s * z(q, BAY.y)], [X(p), BAY.y, s * z(p, BAY.y)], [0, -1, 0]);
      }
    }
  });
}

/** The two air intakes: a floor falling from the tip to the straight rear wall. */
function intakes(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), D = 0.13, d0 = INTAKE[0]![1], d1 = INTAKE[INTAKE.length - 1]![1];
  m.scope("intakes", () => {
    for (const s of [1, -1]) {
      const rim = (k: 1 | -1, i: number): Vec3 => { const p = INTAKE[i]!, z = INTAKE_Z + k * p[0], q = CHART.point(uAtZ(p[1], z), p[1]); return [X(q[0]), q[1], s * z]; };
      const low = (p: Vec3, i: number): Vec3 => [p[0], p[1] - (D * (INTAKE[i]![1] - d0)) / (d1 - d0), p[2]];
      const n = INTAKE.length;
      for (let i = 0; i + 1 < n; i++) {
        const [a, b, c, d] = [rim(-1, i), rim(-1, i + 1), rim(1, i + 1), rim(1, i)], [la, lb, lc, ld] = [low(a, i), low(b, i + 1), low(c, i + 1), low(d, i)];
        m.facets("intake", i === 0 ? [la, lb, lc] : [la, lb, lc, la, lc, ld], [0, 1, 0]);
        m.facets("intake", i === 0 ? [a, b, lb] : [a, b, lb, a, lb, la], [0, 0, s]);
        m.facets("intake", i === 0 ? [d, c, lc] : [d, c, lc, d, lc, ld], [0, 0, -s]);
      }
      const [b, c] = [rim(-1, n - 1), rim(1, n - 1)], [lb, lc] = [low(b, n - 1), low(c, n - 1)];
      m.facets("slot", [b, c, lc, b, lc, lb], [e, 0, 0]);
    }
  });
}

/** The grey plough under the bill, flaring out toward its foot: [d, z] of the foot and of the top. */
const PLOUGH: readonly Pt[] = [[0.42, 0], [0.44, 0.3], [0.52, 0.55], [0.6, 0.75], [0.74, 0.88], [0.98, 0.95], [1.5, 1.02], [2.6, 1.1]];
const PLOUGH_TOP: readonly Pt[] = [[0.56, 0], [0.575, 0.27], [0.64, 0.49], [0.71, 0.66], [0.84, 0.78], [1.06, 0.86], [1.55, 0.95], [2.6, 1.04]];
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), lo = 0.27, hi = 0.6, n = PLOUGH.length;
  const at = (k: number, y: number, s: number, out = 0): Vec3 => { const t = (y - lo) / (hi - lo), i = Math.min(n - 2, Math.floor(k)), g = (p: readonly Pt[], j: 0 | 1): number => mix(p[i]![j], p[i + 1]![j], k - i); return [X(mix(g(PLOUGH, 0), g(PLOUGH_TOP, 0), t)) + e * out, y, s * mix(g(PLOUGH, 1), g(PLOUGH_TOP, 1), t)]; };
  m.scope("plough", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < n; i++) {
        const [a, b, c, d] = [at(i, hi, s), at(i + 1, hi, s), at(i + 1, lo, s), at(i, lo, s)], v = cross(sub(b, a), sub(d, a)), k = dot(v, [e, 0, s * 0.6]) < 0 ? -1 : 1;
        m.facets("plough", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
        m.facets("under", [d, c, [X(2.6), lo, 0]], [0, -1, 0]);
      }
      const p = at(n - 1, lo, s), q = at(n - 1, hi, s);
      m.facets("under", [p, q, [q[0], hi, 0], p, [q[0], hi, 0], [p[0], lo, 0]], [-e, 0, 0]);
      // four slots a side
      for (let k = 0; k < 4; k++) for (const [t0, t1] of [[1.55, 2], [2, 2.6]] as const) {
        const y = 0.375 + k * 0.045, f = (t: number, v: number): Vec3 => at(t, v, s, 0.006);
        m.facets("slot", [f(t0, y), f(t1, y), f(t1, y + 0.026), f(t0, y), f(t1, y + 0.026), f(t0, y + 0.026)], [e, 0, s * 0.3]);
      }
    }
  });
}

/** "avlo" in round strokes, 1 high at the l's top and about 3.05 long: loose triangles [u, v]. */
export function avloLetters(): Pt[] {
  const arc = (cu: number, cv: number, r: number, a0: number, a1: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = a0 + ((a1 - a0) * i) / n; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });
  const w = 0.17, T = 2 * Math.PI;
  return [
    ...stroke(arc(0.38, 0.38, 0.295, 0, (T * 11) / 12, 11).concat([[0.675, 0.38]]), w), ...stroke([[0.7, 0.76], [0.7, 0]], w),
    ...stroke([[0.97, 0.76], [1.27, 0.08], [1.57, 0.76]], w),
    ...stroke([[1.85, 1.02], [1.85, 0]], w),
    ...stroke(arc(2.4, 0.38, 0.295, 0, (T * 11) / 12, 11), w, true),
  ];
}
/** The smile under the o. */
export function avloSmile(): Pt[] {
  return stroke(Array.from({ length: 7 }, (_, i): Pt => { const a = Math.PI * (1.2 + (0.72 * i) / 6); return [2.45 + 0.42 * Math.cos(a), 0.12 + 0.42 * Math.sin(a)]; }), 0.055);
}
/** "AVE" in wide capitals, 1 high and 3.6 long. */
export const AVE_LETTERS: readonly Pt[] = [...stroke([[0.1, 0], [0.75, 0.9], [1.05, 0]], 0.2), ...stroke([[0.45, 0.28], [0.95, 0.28]], 0.16), ...stroke([[1.4, 0.95], [1.85, 0.1], [2.3, 0.95]], 0.2), ...stroke([[3.6, 0.9], [2.75, 0.9], [2.75, 0.1], [3.6, 0.1]], 0.2), ...stroke([[2.8, 0.5], [3.45, 0.5]], 0.17)];

function details(m: MeshBuilder, X: At, paint: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  const onSide = (s: number, p: Pt, proud: number): Vec3 => { const q = CHART.ofSide(p); return CHART.off(X, q[0], q[1], s, proud); };
  const panel = (mat: string, s: number, pts: readonly Pt[], proud: number): void => {
    const at = pts.map((p) => onSide(s, p, proud)), tris: Vec3[] = [];
    for (let k = 1; k + 1 < at.length; k++) tris.push(at[0]!, at[k]!, at[k + 1]!);
    m.facets(mat, tris, [0, 0.01, s]);
  };
  // the cover's two leaves meet on the centre line; the emergency coupler's eye and its pin
  m.scope("cover joint", () => {
    const run: Vec3[] = [], w = 0.007;
    for (const d of [0.176, 0.15, 0.09, 0.045, 0.018, 0.004, 0]) { const p = CHART.point(0, d); run.push([X(p[0]) + e * 0.004, p[1] + 0.003, 0]); }
    for (const d of [0.004, 0.018, 0.045, 0.09]) { const p = CHART.point(5, d); run.push([X(p[0]) + e * 0.004, p[1] - 0.003, 0]); }
    const tris: Vec3[] = [];
    for (let i = 0; i + 1 < run.length; i++) { const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w]; tris.push(a, b, c, a, c, d); }
    m.facets("seam", tris, [e, 0.2, 0]);
    const eye = Array.from({ length: 10 }, (_, i): Pt => { const a = (i / 10) * 2 * Math.PI; return [0.115 * Math.cos(a) * e, 0.845 + 0.036 * Math.sin(a)]; }), f: Vec3[] = [];
    const at = (p: Pt): Vec3 => { const q = CHART.ofFront(Math.abs(p[0]), p[1]), c = CHART.point(q[0], q[1]); return [X(c[0]) + e * 0.007, p[1], p[0]]; };
    for (let i = 1; i + 1 < eye.length; i++) f.push(at(eye[0]!), at(eye[i]!), at(eye[i + 1]!));
    m.facets("slot", f, [e, 0, 0]);
    m.rod("rail", [X(0.05), 0.85, -0.02 * e], [X(-0.047), 0.758, -0.09 * e], 0.022, 6);
  });
  // the names on the bonnet between the lamps, read from ahead
  m.scope("bonnet name", () => {
    const put = (mat: string, tris: readonly Pt[], left: number, base: number, k: number, slope: number, rise = 1.06): void => m.facets(mat, tris.map(([u, v]): Vec3 => onTop(-(left + u * k) * e, base + slope * u * k + v * k * rise, 0.004)), [e * 0.5, 1, 0]);
    if (paint.livery === "ave") {
      put("purple", renfe(0.26, 0.55), -0.72, 0.78, 1.17 / RENFE_WIDTH, 0.03);
      put("aveBlue", AVE_LETTERS, 0.1, 0.45, 0.67 / 3.7, 0.04);
      const bird = (mat: string, p: readonly Pt[], up: number): void => m.facets(mat, p.map(([z, d]): Vec3 => onTop(-z * e, d, up)), [e * 0.5, 1, 0]);
      bird("aveBlue", [[0.27, 0.69], [0.43, 0.61], [0.43, 0.65], [0.43, 0.61], [0.6, 0.72], [0.43, 0.65]], 0.006);
      bird("aveGold", [[0.33, 0.62], [0.43, 0.545], [0.43, 0.6], [0.43, 0.545], [0.54, 0.64], [0.43, 0.6]], 0.008);
    } else {
      put("white", renfe(0.26, 0.6), -0.6, 1.27, 0.4 / RENFE_WIDTH, 0);
      put("turquoise", avloLetters(), -0.61, 0.94, 0.42, 0, 0.85);
      put("white", avloSmile(), -0.61, 0.94, 0.42, 0, 0.85);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // two round lamps behind the clear cover: the red or low one inside, the main beam outside
    m.scope("lamps", () => {
      const lens = (mat: string, z: number, d: number, r: number, proud: number): void => {
        const at = (zz: number, dd: number): Vec3 => CHART.off(X, uAtZ(dd, zz), dd, s, proud), c = at(z, d);
        const p1 = at(z + 0.03, d), p2 = at(z, d + 0.03), t1 = sub(p1, c), n = cross(t1, sub(p2, c)), l1 = Math.hypot(t1[0], t1[1], t1[2]), t2 = cross(n, t1), l2 = Math.hypot(t2[0], t2[1], t2[2]);
        const ring = Array.from({ length: 12 }, (_, i): Vec3 => { const a = (i / 12) * 2 * Math.PI, [x, y] = [(r * Math.cos(a)) / l1, (r * Math.sin(a)) / l2]; return [c[0] + t1[0] * x + t2[0] * y, c[1] + t1[1] * x + t2[1] * y, c[2] + t1[2] * x + t2[2] * y]; });
        const f: Vec3[] = [];
        for (let i = 1; i + 1 < ring.length; i++) f.push(ring[0]!, ring[i]!, ring[i + 1]!);
        m.facets(mat, f, [e, 1, s]);
      };
      for (const [z, d, k] of [[1.055, 1.135, 0], [1.21, 1.345, 1]] as const) {
        lens("lampBed", z, d, 0.108, 0.006);
        lens("lampRing", z, d, 0.094, 0.012);
        lens(k ? "lampHead" : "lampTail", z, d, 0.08, 0.018);
      }
    });
    m.scope("side fittings", () => {
      // the set's number under the equipment hatch
      if (paint.livery === "ave") m.facets("aveBird", strokeText("01", 0, 0, 0.11, 0.07, 0.025, false, 0.02).map(([u, v]): Vec3 => onSide(s, [s === -e ? 6.03 + u : 6.2 - u, 1.46 + v], 0.006)), [0, 0, s]);
      // the flap's lock, the jacking mark, on the left side the triangular air opening
      if (s === -e) panel("slot", s, [[3.27, 1.45], [3.78, 1.36], [3.72, 1.45], [3.78, 1.54]], 0.006);
      for (const [d, y] of [[1.7, 1.12], [2.35, 1.36], [3.1, 1.35], [3.1, 0.82]] as const) panel("seam", s, [[d - 0.014, y], [d, y - 0.014], [d + 0.014, y], [d, y + 0.014]], 0.005);
    });
  });
  // two marker lamps in their pale box behind the top of the windscreen
  m.scope("upper lamps", () => {
    const box = (mat: string, z0: number, z1: number, d0: number, d1: number, up: number): void => {
      const n = 4, f: Vec3[] = [];
      for (let i = 0; i < n; i++) { const a = mix(z0, z1, i / n), b = mix(z0, z1, (i + 1) / n), [p, q, r, t] = [onTop(a, d0, up), onTop(b, d0, up), onTop(b, d1, up), onTop(a, d1, up)]; f.push(p, q, r, p, r, t); }
      m.facets(mat, f, [e, 1, 0]);
    };
    box("lampBox", -0.24, 0.24, 4.84, 5.2, 0.006);
    for (const s of [1, -1]) {
      const disc = (mat: string, r: number, up: number): void => { const p = Array.from({ length: 12 }, (_, i): Vec3 => { const a = (i / 12) * 2 * Math.PI; return onTop(s * 0.125 + r * Math.cos(a), 5.02 + 1.55 * r * Math.sin(a), up); }), f: Vec3[] = []; for (let i = 1; i + 1 < p.length; i++) f.push(p[0]!, p[i]!, p[i + 1]!); m.facets(mat, f, [e, 1, 0]); };
      disc("lampRing", 0.088, 0.012);
      disc("lampHead", 0.068, 0.018);
    }
  });
  // one wiper on two arms, parked to the left of the driver
  m.scope("wiper", () => {
    const at = (z: number, d: number, up: number): Vec3 => onTop(-z * e, d, up);
    m.rod("rubber", at(-0.03, 3.36, -0.01), at(-0.03, 3.36, 0.06), 0.045, 8);
    m.rod("rubber", at(0.05, 3.37, -0.01), at(0.05, 3.37, 0.06), 0.035, 8);
    for (const [z, d] of [[-0.03, 3.36], [0.05, 3.37]] as const) for (let i = 0; i < 2; i++) {
      const p = (t: number): Vec3 => at(mix(z, 0.5, t), mix(d, 3.88, t), 0.05);
      m.rod("rubber", p(i / 2), p((i + 1) / 2), 0.016, 5);
    }
    const blade: Pt[] = [[0.5, 3.6], [0.505, 3.8], [0.505, 4.0], [0.5, 4.18]];
    for (let i = 0; i + 1 < blade.length; i++) m.rod("rubber", at(blade[i]![0], blade[i]![1], 0.022), at(blade[i + 1]![0], blade[i + 1]![1], 0.022), 0.016, 4);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawS102Nose(m: MeshBuilder, X: At, paint: NosePaint): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(paint), paint.body, HOLE));
    bay(m, X);
    intakes(m, X);
    plough(m, X);
    details(m, X, paint);
  });
}
