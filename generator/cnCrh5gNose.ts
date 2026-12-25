// The nose of the enhanced CRH5G (CRRC Changchun, sets 5218 - 5229), from its tip to the joint with the
// car's own section (docs/models/china-units-3.md). Measured with cameras fitted together to three
// photographs (5228 at Beijing and at Jiayuguan South, 5224 at Xianyang West; assets/cr-crh5g/SOURCES.md),
// the outlines traced in them and laid on the surface; the three agree within about 3 cm.
//
// Two surfaces, both charts for cutSkin. The hull by d (metres behind the tip) and u round the section:
// 0 the crown, 1 the shoulder, 2 the widest height, 3 the crease where the skirt springs out (under the
// coupler cover the centre line). The skirt by t along its plan - 0 the middle of its front under the
// cover, from 1.3 m back t is d - and v down it: 0 the crease, 1 its fold, 2 its lower edge.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { cross, curve, cutSkin, HOLE, putSkin, smooth, sub, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";

/** The cars' section behind the nose: 3.2 m wide, 3.955 m high, its sides leaning in over the waist; the skirts under it are the model's own. */
export const BODY = { W: 1.6, Y: 1.28, S: 3.1, C: 3.955, lean: 0.948, B: 1.12, A: 1.15, wa: 0.963, wl: 0.95, roofPower: 2.5, arc: 8 } as const;
/** Where the nose ends; its own skirt goes on to SKIRT_END, behind the leading bogie's bay. */
export const JOIN = 6.3;
export const SKIRT_END = 8.0;
/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 5.65;

const TIP = 1.12;
/** By d: the top line, the hull's lower line, the half width, the widest height, the powers of the section's upper and lower curve. */
const TOP = smooth([[0, TIP], [0.02, 1.21], [0.05, 1.27], [0.15, 1.395], [0.35, 1.577], [0.6, 1.74], [1.1, 2.08], [1.6, 2.455], [2.2, 2.775], [3, 3.155], [4, 3.465], [5, 3.725], [5.7, 3.865], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.02, 1.0], [0.06, 0.91], [0.15, 0.78], [0.3, 0.645], [0.6, 0.555], [1.0, 0.525], [JOIN, 0.5]]);
const HALF = smooth([[0, 0], [0.01, 0.12], [0.03, 0.21], [0.1, 0.414], [0.25, 0.638], [0.5, 0.835], [1, 1.086], [1.6, 1.255], [2.3, 1.37], [3.2, 1.485], [4.2, 1.57], [5.2, 1.597], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.3, 1.2], [1, 1.26], [3, 1.37], [4.5, 1.34], [JOIN, BODY.Y]]);
const CREST = smooth([[0, 2.2], [1, 2.75], [2, 2.78], [3, 2.94], [4.5, 3.37], [JOIN, 3.8]]);
const BELLY = smooth([[0, 2], [1, 2.5], [3, 2.8], [JOIN, 3]]);
/** The crease the skirt starts at, by d: under the coupler cover the hull's bottom, then rising to the cars' foot. */
const CREASE = smooth([[0.9, 0.5], [1.05, 0.555], [1.2, 0.59], [1.5, 0.665], [1.9, 0.74], [2.4, 0.855], [3, 0.92], [3.8, 0.99], [4.3, 1.06], [5, 1.12], [JOIN, BODY.A]]);
/** The share of the upper quarter turn u 0 - 1 takes. */
const SHOULDER = 0.72;

const spow = (c: number, n: number): number => Math.max(0, c) ** (2 / n);
/** The cars' own section by u. */
function section(u: number): Pt {
  if (u <= 1) { const a = ((1 - u) * Math.PI) / 2; return [BODY.S + (BODY.C - BODY.S) * spow(Math.sin(a), BODY.roofPower), BODY.W * BODY.lean * spow(Math.cos(a), BODY.roofPower)]; }
  if (u <= 2) return [BODY.S + (BODY.Y - BODY.S) * (u - 1), BODY.W * (BODY.lean + (1 - BODY.lean) * (u - 1))];
  return [BODY.Y + (BODY.A - BODY.Y) * (u - 2), BODY.W * (1 + (BODY.wa - 1) * (u - 2))];
}
/** The hull at (u, d): the height and the half width. */
export function hull(u: number, d: number): Pt {
  const w = HALF(d), y0 = WAIST(d);
  let p: Pt;
  if (u <= 2) {
    const a = ((u <= 1 ? u * SHOULDER : SHOULDER + (u - 1) * (1 - SHOULDER)) * Math.PI) / 2, n = CREST(d);
    p = [y0 + (TOP(d) - y0) * spow(Math.cos(a), n), w * spow(Math.sin(a), n)];
  } else {
    const n = BELLY(d), low = LOW(d), end = d <= 0.9 ? 1 : Math.asin(Math.min(1, ((y0 - Math.max(low, CREASE(d))) / (y0 - low)) ** (n / 2))) / (Math.PI / 2);
    const a = ((u - 2) * end * Math.PI) / 2;
    p = [y0 - (y0 - low) * spow(Math.sin(a), n), w * spow(Math.cos(a), n)];
  }
  if (d <= 4.4) return p;
  const t = Math.min(1, (d - 4.4) / (JOIN - 4.4)), k = t * t * (3 - 2 * t), q = section(u);
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
}
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(u, d); return [d, p[0], p[1]]; };

type Row = readonly [number, number, number, number];
/** The skirt's lower lines by t: [t, d, y, half width]; its front stands under the coupler cover, from 1.3 on t is d. */
const FRONT: readonly Row[] = [[0, 0.93, 0.54, 0], [0.3, 0.95, 0.54, 0.28], [0.6, 1.0, 0.55, 0.45], [0.95, 1.12, 0.575, 0.565]];
const FOLD_T: readonly Row[] = [...FRONT, ...[1.3, 1.7, 2.2, 3, 3.8, 5, JOIN, 30].map((d): Row => { const p = hull(3, Math.min(d, JOIN)); return [d, d, p[0], p[1]]; })];
const CHINE_T: readonly Row[] = [[0, 0.94, 0.42, 0], [0.3, 0.96, 0.42, 0.29], [0.6, 1.02, 0.43, 0.5], [0.95, 1.14, 0.445, 0.67], [1.3, 1.33, 0.47, 0.8], [1.7, 1.7, 0.54, 0.96], [2.2, 2.2, 0.63, 1.12], [3, 3, 0.72, 1.28], [3.8, 3.8, 0.77, 1.345], [5, 5, 0.8, 1.365], [30, 30, 0.8, 1.365]];
const EDGE_T: readonly Row[] = [[0, 1.0, 0.28, 0], [0.3, 1.02, 0.28, 0.27], [0.6, 1.08, 0.285, 0.46], [0.95, 1.2, 0.29, 0.62], [1.3, 1.37, 0.3, 0.75], [1.7, 1.7, 0.31, 0.88], [2.2, 2.2, 0.32, 1.02], [3, 3, 0.33, 1.15], [3.8, 3.8, 0.34, 1.21], [5, 5, 0.35, 1.23], [30, 30, 0.35, 1.23]];
const lineOf = (t: readonly Row[]): ((x: number) => Vec3) => {
  const d = smooth(t.map((p): Pt => [p[0], p[1]])), y = smooth(t.map((p): Pt => [p[0], p[2]])), z = smooth(t.map((p): Pt => [p[0], p[3]]));
  return (x) => [d(x), y(x), z(x)];
};
/** The skirt starts on the hull's own crease, row by row, so that the two close on one another. */
const F = (t: number): Vec3 => (t < 1.3 ? FRONT_LINE(t) : [t, ...hull(3, Math.min(t, JOIN))]);
const FRONT_LINE = lineOf(FOLD_T), L = lineOf(CHINE_T), E = lineOf(EDGE_T);
/** The skirt at (v, t): d, height, half width; v 0 the crease, 1 its middle, 2 the lower edge. */
export function skirtAt(v: number, t: number): Vec3 {
  const a = v <= 1 ? F(t) : L(t), b = v <= 1 ? L(t) : E(t), k = v <= 1 ? v : v - 1;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

const HULL_ROWS: readonly number[] = [0, 0.012, 0.04, 0.09, 0.16, 0.26, 0.4, 0.57, 0.78, 1.02, 1.3, 1.6, 1.95, 2.35, 2.8, 3.25, 3.7, 4.2, 4.7, 5.2, 5.7, JOIN];
const HULL_COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.25, 1.5, 1.75, 2, 2.2, 2.4, 2.6, 2.8, 3];
const SKIRT_ROWS: readonly number[] = [0, 0.3, 0.6, 0.95, 1.3, 1.6, 1.95, 2.35, 2.8, 3.25, 3.7, 4.2, 4.7, 5.2, 5.7, JOIN, SKIRT_END];
export const SKIRT_COLS: readonly number[] = [0, 0.5, 1, 1.5, 2];

// ---------------------------------------------------------------------------
// the paint on the hull [u, d]

/** The compact windscreen: its nearly level foot 1.8 - 2.1 m back, its round lower corner, the side up to the top corner. */
const SCREEN: readonly Pt[] = [[-0.01, 1.79], [0.157, 1.855], [0.35, 1.95], [0.465, 2.075], [0.505, 2.17], [0.513, 2.295], [0.49, 2.55], [0.462, 2.8], [0.425, 3.15], [0.39, 3.5], [0.355, 3.9], [0.337, 4.05], [0.31, 4.11], [0.22, 4.13], [0.1, 4.14], [-0.01, 4.14]];
/** The clear glass inside its black rim, which is deepest along the top. */
const PANE: readonly Pt[] = [[-0.01, 1.84], [0.157, 1.905], [0.34, 2.0], [0.435, 2.11], [0.468, 2.2], [0.473, 2.32], [0.45, 2.57], [0.422, 2.83], [0.387, 3.17], [0.35, 3.52], [0.32, 3.78], [0.285, 3.86], [0.15, 3.88], [-0.01, 3.88]];
/** A lamp: the tall angular cluster, wide at its outer top, its foot low by the coupler cover. */
const LAMP: readonly Pt[] = [[0.645, 1.835], [0.68, 1.66], [0.712, 1.455], [0.69, 1.17], [0.642, 0.832], [0.478, 0.72], [0.42, 1.03], [0.392, 1.3], [0.52, 1.56]];
const LENS: readonly Pt[] = [[0.632, 1.745], [0.68, 1.45], [0.66, 1.17], [0.618, 0.885], [0.503, 0.8], [0.455, 1.06], [0.43, 1.28], [0.545, 1.53]];
/** The two chevrons ahead of the dark band, a triangle and a parallelogram, by height [y, d]: their edges are straight seen from the side. */
const CHEVRON_1: readonly Pt[] = [[1.797, 1.397], [2.183, 2.095], [1.915, 2.36], [1.857, 1.86]];
const CHEVRON_2: readonly Pt[] = [[2.235, 2.195], [2.39, 2.495], [1.966, 2.9], [1.927, 2.495]];
/** The band's head: from its front corner up in an arch over the cab window, down to the cars' own height. */
const BAND_TOP: readonly Pt[] = [[0.866, 2.615], [0.838, 2.87], [0.808, 3.14], [0.776, 3.45], [0.75, 3.68], [0.722, 3.95], [0.711, 4.18], [0.72, 4.54], [0.786, 4.87], [0.887, 5.26], [0.966, 5.68], [0.998, 6.18], [1, JOIN + 0.01]];
const BAND_LOW = smooth([[3.03, 1.972], [3.5, 2.014], [4.1, 2.042], [4.8, 2.05], [5.5, 2.045], [JOIN, 2.04]]);
/** The cab's side window in the band, an upright rounded pane leaning back. */
const CAB_WINDOW: readonly Pt[] = [[0.87, 4.665], [0.782, 4.655], [0.738, 4.53], [0.738, 4.2], [0.752, 3.87], [0.788, 3.715], [0.86, 3.64], [0.955, 3.575], [1.27, 3.615], [1.36, 3.69], [1.385, 3.79], [1.37, 4.1], [1.345, 4.45], [1.23, 4.58]];
/** The stripe's two edges by height, from its point to the cars' own level. */
export const STRIPE: Pt = [1.82, 1.93];
const STRIPE_HIGH = smooth([[1.235, 1.7], [1.83, 1.754], [2.65, 1.816], [3.53, 1.882], [4.14, 1.916], [4.8, 1.933], [JOIN, STRIPE[1]]]);
const STRIPE_LOW = smooth([[0.96, 1.552], [1.55, 1.603], [2.37, 1.672], [3.23, 1.746], [3.83, 1.79], [4.46, 1.813], [JOIN, STRIPE[0]]]);

/** The hull as its flat facets stand between two rows. */
function facetY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < HULL_ROWS.length && HULL_ROWS[i + 1]! < d) i++;
  while (j + 2 < HULL_COLS.length && HULL_COLS[j + 1]! < u) j++;
  const [d0, d1, u0, u1] = [HULL_ROWS[i]!, HULL_ROWS[i + 1]!, HULL_COLS[j]!, HULL_COLS[j + 1]!], a = (d - d0) / (d1 - d0), b = (u - u0) / (u1 - u0);
  const [p, q, v, w] = [hull(u0, d0)[0], hull(u1, d0)[0], hull(u1, d1)[0], hull(u0, d1)[0]];
  return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
}
/** u at height y on the side at d. */
function uAt(y: number, d: number): number {
  let [a, b] = [0.3, 3];
  for (let i = 0; i < 40; i++) { const k = (a + b) / 2; if (facetY(k, d) > y) a = k; else b = k; }
  return (a + b) / 2;
}
/** A line given by height, in chart points at every row and between. */
const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0, ...HULL_ROWS.flatMap((d, i) => (i + 1 < HULL_ROWS.length ? [0, 1 / 3, 2 / 3].map((k) => d + (HULL_ROWS[i + 1]! - d) * k) : [d])).filter((d) => d > d0 + 0.06 && d < d1 - 0.06), d1];
  return ds.map((d): Pt => [uAt(y(Math.min(d, JOIN)), Math.min(d, JOIN)), d]);
};
/** An outline drawn in by w metres on the surface, corner by corner. */
function inset(pts: readonly Pt[], w: number): Pt[] {
  const u = pts.reduce((s, p) => s + p[0], 0) / pts.length, d = pts.reduce((s, p) => s + p[1], 0) / pts.length, mid = hullAt(u, d);
  return pts.map((p): Pt => { const q = hullAt(p[0], p[1]), l = Math.hypot(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]), k = Math.max(0, 1 - w / l); return [u + (p[0] - u) * k, d + (p[1] - d) * k]; });
}
/** A round lamp on the hull: r metres round [u, d]. */
const disc = (u: number, d: number, r: number, n = 12): Pt[] => {
  const a = hullAt(u - 0.02, d), b = hullAt(u + 0.02, d), e = hullAt(u, d - 0.05), f = hullAt(u, d + 0.05);
  const per = Math.hypot(a[1] - b[1], a[2] - b[2]) / 0.04, along = Math.hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2]) / 0.1;
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / per, d + (Math.sin(t) * r) / along]; });
};
/** An outline given by height, its edges straight seen from the side. */
const upright = (pts: readonly Pt[], n = 5): Pt[] => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]!; return Array.from({ length: n }, (_, k): Pt => { const d = p[1] + ((q[1] - p[1]) * k) / n; return [uAt(p[0] + ((q[0] - p[0]) * k) / n, d), d]; }); });
const END = JOIN + 0.01;
const HULL_FIELDS: readonly Field[] = [
  { mat: "screen", outline: PANE },
  { mat: "cabMask", outline: SCREEN },
  { mat: "lampHead", outline: disc(0.59, 1.35, 0.07) },
  { mat: "lampBowl", outline: disc(0.59, 1.35, 0.115) },
  { mat: "lampRed", outline: disc(0.558, 1.0, 0.035) },
  { mat: "lampRim", outline: disc(0.558, 1.0, 0.085) },
  { mat: "lens", outline: LENS },
  { mat: "lampRim", outline: LAMP },
  { mat: "cabGlass", outline: inset(CAB_WINDOW, 0.035) },
  { mat: "cabMask", outline: CAB_WINDOW },
  { mat: "band", outline: upright(CHEVRON_1) },
  { mat: "band", outline: upright(CHEVRON_2) },
  { mat: "band", outline: [...BAND_TOP, ...level(BAND_LOW, 3.03, END).reverse(), ...upright([[1.972, 3.03], [2.445, 2.615]]).slice(1, 5)] },
  { mat: "blue", outline: [...level(STRIPE_HIGH, 1.235, END), ...level(STRIPE_LOW, 0.96, END).reverse()] },
];

// ---------------------------------------------------------------------------
// the leading bogie's bay

/** The opening [v, t]: its front edge slanting forward to the skirt's foot, its rear edge upright. */
const CUT: readonly Pt[] = [[2.06, 3.62], [1, 3.97], [0.42, 4.1], [0.3, 4.2], [0.3, 4.7], [0.3, 5.2], [0.3, 5.7], [0.3, JOIN], [0.3, 7.7], [0.42, 7.74], [2.06, 7.74]];
const BAY: Pt = [3.6, 7.76];
/** The dark slot in the skirt ahead of the bay. */
const SLOT: readonly Pt[] = [[0.42, 3.1], [0.42, 3.22], [1, 3.13], [1.5, 3.06], [1.5, 2.94], [1, 3.01]];

// ---------------------------------------------------------------------------
// lines and characters on the skin

export type Place = (q: Pt, s: number, lift: number) => Vec3;
/** A chart's place on side s, lifted off the surface. */
export function placed(X: At, at: (u: number, d: number) => Vec3): Place {
  return (q, s, lift) => {
    const h = 0.01, p = at(q[0], q[1]), a = sub(at(q[0] + h, q[1]), at(q[0] - h, q[1])), b = sub(at(q[0], q[1] + h), at(q[0], Math.max(0, q[1] - h)));
    let n = cross(a, b);
    const l = Math.hypot(n[0], n[1], n[2]) || 1, f = n[2] * p[2] + n[1] * (p[1] - 1) - n[0] * 0.2 < 0 ? -1 : 1;
    n = [(n[0] / l) * f, (n[1] / l) * f, (n[2] / l) * f];
    return [X(p[0] + n[0] * lift), p[1] + n[1] * lift, s * (p[2] + n[2] * lift)];
  };
}
/** A line of chart points drawn w wide on both sides. */
export function rule(m: MeshBuilder, put: Place, mat: string, pts: readonly Pt[], w: number, lift = 0.005, sides: readonly number[] = [1, -1]): void {
  for (const s of sides) {
    const at = pts.map((p) => put(p, s, lift)), up = pts.map((p, i): Vec3 => sub(put(p, s, lift + 0.05), at[i]!));
    const edge = at.map((p, i): [Vec3, Vec3] => {
      const t = sub(at[Math.min(at.length - 1, i + 1)]!, at[Math.max(0, i - 1)]!), n = cross(t, up[i]!), l = (Math.hypot(n[0], n[1], n[2]) || 1) / (w / 2);
      return [[p[0] + n[0] / l, p[1] + n[1] / l, p[2] + n[2] / l], [p[0] - n[0] / l, p[1] - n[1] / l, p[2] - n[2] / l]];
    });
    for (let i = 0; i + 1 < at.length; i++) { const [a, b] = edge[i]!, [e, f] = edge[i + 1]!; m.facets(mat, [a, b, f, a, f, e], up[i]!); }
  }
}
/** u where the hull is z wide at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let [a, b] = [0, 1.2];
  for (let i = 0; i < 30; i++) { const k = (a + b) / 2; if (hull(k, d)[1] < z) a = k; else b = k; }
  return (a + b) / 2;
}
/** A line across the nose from half width z0 at d0 to z1 at d1. */
const across = (z0: number, d0: number, z1: number, d1: number, n = 5): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const k = i / n, d = d0 + (d1 - d0) * k; return [uAcross(d, z0 + (z1 - z0) * k), d]; });

/** The coupler cover's seam: level over the top under the lamps, down behind the round flank and under the snout. */
const COVER: readonly Pt[] = curve([[0, 0.545], [0.25, 0.573], [0.5, 0.628], [0.74, 0.69], [0.95, 0.735], [1.2, 0.766], [1.7, 0.78], [2.04, 0.787], [2.17, 0.803], [2.32, 0.83], [2.466, 0.82], [2.604, 0.795], [2.746, 0.73], [2.88, 0.68], [3, 0.66]], 2);
/** The joint of the front module, from the windscreen's lower corner down between the two flaps. */
const MODULE: readonly Pt[] = curve([[0.42, 1.99], [0.53, 2.02], [0.69, 2.022], [0.87, 2.035], [0.97, 2.05], [1.33, 2.063], [1.77, 2.087], [2.06, 2.12], [2.4, 2.165], [2.65, 2.2], [3, 2.25]], 2);
/** The nose's joint with the body on its side, leaning back as it rises; roofSeam in cnCrh5gCar.ts takes it over the roof. */
const JOINT: readonly Pt[] = curve([[3.1, 6.21], [2.9, 6.0], [2.64, 5.755], [2.4, 5.54], [2.11, 5.31], [1.95, 5.185], [1.72, 5.0], [1.5, 4.82], [1.25, 4.58], [1.08, 4.38]], 2).map(([y, d]): Pt => [uAt(y, d), d]);
const FLAPS: ReadonlyArray<readonly Pt[]> = [[[1.567, 1.296], [1.778, 1.95], [2.33, 2.008], [2.19, 1.32]], [[1.824, 2.24], [1.903, 2.89], [2.534, 2.963], [2.37, 2.283]]];

/** The name between the lamps, seen from ahead from the train's right side to its left. */
function characters(m: MeshBuilder, X: At): void {
  const put = placed(X, hullAt);
  HEXIE.forEach((glyph, i) => {
    const at = ([x, y]: Pt): Vec3 => { const z = 0.03 + (1 - i) * 0.43 - (x - 0.5) * 0.21, d = 0.785 + y * 0.17; return put([uAcross(d, Math.abs(z)), d], z < 0 ? -1 : 1, 0.006); };
    for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) {
      const [p, q] = [stroke[k]!, stroke[k + 1]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(-(q[1] - p[1]) / l) * 0.06, ((q[0] - p[0]) / l) * 0.06];
      const e = ([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]] as Pt[]).map(at);
      m.facets("lettering", [e[0]!, e[1]!, e[2]!, e[0]!, e[2]!, e[3]!], [0, 1, 0]);
    }
  });
}

function lines(m: MeshBuilder, X: At): void {
  const on = placed(X, hullAt), sk = placed(X, skirtAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "darkSeam", COVER, 0.02, 0.008);
    rule(m, on, "seam", MODULE, 0.009, 0.007);
    rule(m, on, "darkSeam", JOINT, 0.014, 0.008);
    for (const f of FLAPS) rule(m, on, "seam", [...f, f[0]!].flatMap((p, i, all): Pt[] => { if (i + 1 >= all.length) return [p]; const q = all[i + 1]!; return [0, 1 / 3, 2 / 3].map((k): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }), 0.012, 0.007);
    // the cover's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.55, 0.4, 0.26, 0.16, 0.09, 0.04, 0.012, 0]) mid.push([d, TOP(d), 0]);
    for (const d of [0.012, 0.04, 0.09, 0.16, 0.26, 0.4, 0.57, 0.66]) mid.push([d, LOW(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const [a, b] = [mid[i]!, mid[i + 1]!], up = i < 7 ? 1 : -1, off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + up * 0.004, z];
      m.facets("darkSeam", [off(a, 0.008), off(b, 0.008), off(b, -0.008), off(a, 0.008), off(b, -0.008), off(a, -0.008)], [e * Math.abs(b[1] - a[1]), up * Math.abs(b[0] - a[0]), 0]);
    }
    // the skirt's joint ahead of the bay, its slot and small hatch
    rule(m, sk, "seam", [[0.42, 3.34], [0.42, 3.58], [1, 3.5], [1.4, 3.43], [1.4, 3.2], [1, 3.26], [0.42, 3.34]], 0.009, 0.006);
    // the ledge over the skirt
    rule(m, on, "darkSeam", [1.35, 1.7, 2.1, 2.5, 2.8, 3.25, 3.7, 4.1].map((d): Pt => [2.985, d]), 0.012, 0.004);
  });
  // under the windscreen: the flap with the wiper's pivot, the ventilation grille with its two slots
  m.scope("grille", () => {
    rule(m, on, "seam", across(0, 1.52, 0.44, 1.52), 0.008, 0.006);
    rule(m, on, "seam", across(0.44, 1.52, 0.57, 1.8), 0.008, 0.006);
    rule(m, on, "seam", [...across(0, 1.115, 0.2, 1.115, 3), ...across(0.25, 1.15, 0.33, 1.29, 2), ...across(0.31, 1.345, 0, 1.345, 3)], 0.01, 0.006);
    rule(m, on, "slot", across(0, 1.265, 0.27, 1.265, 4), 0.048, 0.007);
    rule(m, on, "slot", across(0, 1.175, 0.21, 1.175, 4), 0.048, 0.007);
  });
  m.scope("characters", () => characters(m, X));
  // the clear panel in the cab's roof
  m.scope("roof light", () => {
    const strip = (mat: string, z0: number, z1: number, d0: number, d1: number, lift: number): void => {
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const q = (a: number, b: number): Vec3 => { const d = d0 + ((d1 - d0) * b) / 2; return on([uAcross(d, ((z0 + (z1 - z0) * b / 2) * a) / 4), d], s, lift); };
        const [a, b, k, l] = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)];
        m.facets(mat, [a, b, k, a, k, l], [0, 1, 0]);
      }
    };
    strip("darkSeam", 0.29, 0.4, 4.58, 5.6, 0.006);
    strip("roofLight", 0.275, 0.385, 4.6, 5.58, 0.011);
  });
}

/** The single wiper: its two arms from the foot of the glass toward the left side, the blade standing across them. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.5), p[1] + lift, z]; };
  m.scope("wiper", () => {
    m.rod("wiperArm", on(1.7, 0.04, 0.03), on(2.55, -0.62, 0.055), 0.018, 5);
    m.rod("wiperArm", on(1.7, -0.04, 0.03), on(2.44, -0.68, 0.055), 0.013, 4);
    m.rod("wiperArm", on(2.15, -0.72, 0.03), on(2.55, -0.7, 0.035), 0.017, 4);
    m.rod("wiperArm", on(2.55, -0.7, 0.035), on(2.95, -0.67, 0.03), 0.017, 4);
    for (const z of [0.04, -0.04]) m.rod("wiperArm", on(1.7, z, -0.01), on(1.7, z, 0.05), 0.036, 7);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCrh5gNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("hull", () => putSkin(m, X, cutSkin({ rows: HULL_ROWS, cols: () => HULL_COLS, at: hullAt }, "white", HULL_FIELDS), WAIST));
    m.scope("skirt", () => {
      putSkin(m, X, cutSkin({ rows: SKIRT_ROWS, cols: () => SKIRT_COLS, at: skirtAt }, "white", [{ mat: HOLE, outline: CUT }, { mat: "hollow", outline: SLOT }]), () => 0.75);
      drawBay(m, X, skirtAt, SKIRT_ROWS, CUT, BAY);
      block(m, "under", Math.min(X(4.35), X(7.7)), Math.max(X(4.35), X(7.7)), 0.87, 1.05, -0.3, 0.3);
      drawFloor(m, X, skirtAt, [...SKIRT_ROWS.filter((t) => t < BAY[0]), BAY[0]]);
      drawFloor(m, X, skirtAt, [BAY[1], SKIRT_END]);
      // the hull's underside closes over the skirt's front
      const under = HULL_ROWS.filter((d) => d > 0.7 && d < 1.7).map((d) => hullAt(3, d));
      for (let i = 0; i + 1 < under.length; i++) {
        const [a, b] = [under[i]!, under[i + 1]!], on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
        m.facets("white", [on(a, 1), on(b, 1), on(b, -1), ...(a[2] > 1e-6 ? [on(a, 1), on(b, -1), on(a, -1)] : [])], [0, -1, 0]);
      }
    });
    lines(m, X);
    wiper(m, X);
  });
}
