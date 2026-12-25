// The nose of the CRH5A (Alstom / CNR Changchun, from the Pendolino family), from its tip to the joint
// with the car's own section (docs/models/china-units.md, "The CRH5A's body"). Measured with cameras
// fitted together to six photographs (5036, 5034, 5043, 5061, 5081 and 5087; assets/cr-crh5a/SOURCES.md),
// the outlines traced in them and laid on the surface; the photographs agree within about 5 cm.
//
// Two surfaces, both charts for cutSkin, as the CRH5G's (cnCrh5gNose.ts). The hull by d (metres behind
// the tip) and u round the section: 0 the crown, 1 the shoulder, 2 the widest height, 3 the crease where
// the skirt starts (under the coupler cover the centre line). The skirt by t along its plan - 0 the
// middle of its front under the cover, from 1.3 m back t is d - and v down it: 0 the crease, 1 its fold,
// 2 its lower edge.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { curve, cutSkin, HOLE, putSkin, smooth, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { placed, rule, type Place } from "./cnCrh5gNose.ts";
import { BLADES, LETTERS, type Strip } from "./cnCrh5gCar.ts";

/** The cars' section behind the nose: 3.2 m wide, the sides up to the roof fairings' ledge 3.58 m up; 4.27 m over the fairings, 3.95 m on the roof between them. */
export const BODY = { W: 1.6, Y: 1.55, S: 3.58, C: 3.95, top: 4.27, lean: 0.905, B: 1.02, A: 1.05, wa: 0.963, wl: 0.95, roofPower: 3.6, arc: 8 } as const;
/** Where the nose ends; its own skirt goes on to SKIRT_END, behind the leading bogie's bay. */
export const JOIN = 7.4;
export const SKIRT_END = 8.0;

/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 5.3;

const TIP = 1.1;
/** By d: the top line, the hull's lower line, the half width, the widest height, the powers of the section's upper and lower curve. */
const TOP = smooth([[0, TIP], [0.02, 1.17], [0.05, 1.215], [0.15, 1.315], [0.35, 1.435], [0.6, 1.56], [1.1, 1.8], [1.6, 2.095], [2.2, 2.43], [3, 2.875], [4, 3.405], [5, 3.855], [6, 4.17], [6.8, 4.26], [JOIN, BODY.top]]);
const LOW = smooth([[0, TIP], [0.02, 1.0], [0.06, 0.91], [0.15, 0.78], [0.3, 0.655], [0.6, 0.53], [1.0, 0.46], [JOIN, 0.42]]);
const HALF = smooth([[0, 0], [0.01, 0.13], [0.03, 0.22], [0.1, 0.38], [0.25, 0.57], [0.5, 0.785], [1, 1.04], [1.6, 1.225], [2.3, 1.345], [3.2, 1.475], [4.2, 1.57], [5.4, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.3, 1.16], [1, 1.27], [3, 1.32], [4.5, 1.4], [JOIN, BODY.Y]]);
const CREST = smooth([[0, 2], [1, 2.2], [2, 2.5], [3, 2.45], [4.5, 2.7], [JOIN, 3.8]]);
const BELLY = smooth([[0, 2], [1, 2.4], [3, 2.75], [JOIN, 3]]);
/** The crease the skirt starts at, by d: under the coupler cover the hull's bottom, then rising to the cars' foot. */
const CREASE = smooth([[0.7, 0.5], [0.85, 0.565], [1.08, 0.63], [1.6, 0.745], [2.37, 0.86], [3.18, 0.95], [4.14, 1.0], [5, 1.03], [JOIN, BODY.A]]);
/**
 * The hollow between the canopy's pillars, by d: the height of its floor on the centre line, how far out
 * it reaches, how wide its side is and how much its floor sinks outward (over the square of the half
 * width). From the coupler cover back the nose is flat on top; the grille's shelf, the cowl and the
 * windscreen's foot lie up to 0.45 m under the line of the pillars (the pane 2.52 m up at 3.19 m, 3.41 m at 4.55 m).
 */
const FLOOR = smooth([[0.1, 1.27], [0.4, 1.42], [0.66, 1.53], [1.28, 1.835], [1.65, 2.035], [2.23, 2.128], [2.68, 2.24], [3.02, 2.33], [3.19, 2.517], [3.9, 2.99], [4.55, 3.415], [5.04, 3.665], [5.46, 3.945], [6.1, 4.18], [JOIN, BODY.top]]);
const REACH = smooth([[0.1, 0.15], [0.66, 0.4], [1.28, 0.45], [1.65, 0.42], [2.2, 0.5], [2.7, 0.72], [3.1, 0.96], [3.8, 0.92], [4.57, 0.82], [5.4, 0.6], [6.1, 0.4]]);
const SIDE = smooth([[1.3, 0.4], [2.2, 0.32], [2.8, 0.22], [3.15, 0.12], [4.6, 0.16], [5.4, 0.35], [6.1, 0.6]]);
const SINK = smooth([[3.2, 0], [4.55, 0.13], [6, 0.2]]);
/** The share of the upper quarter turn u 0 - 1 takes. */
const SHOULDER = 0.72;

const spow = (c: number, n: number): number => Math.max(0, c) ** (2 / n);
/** The cars' own section by u, the fairings' arc over the ledge. */
function section(u: number): Pt {
  if (u <= 1) { const a = ((1 - u) * Math.PI) / 2; return [BODY.S + (BODY.top - BODY.S) * spow(Math.sin(a), BODY.roofPower), BODY.W * BODY.lean * spow(Math.cos(a), BODY.roofPower)]; }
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
    const n = BELLY(d), low = LOW(d), end = d <= 0.7 ? 1 : Math.asin(Math.min(1, ((y0 - Math.max(low, CREASE(d))) / (y0 - low)) ** (n / 2))) / (Math.PI / 2);
    const a = ((u - 2) * end * Math.PI) / 2;
    p = [y0 - (y0 - low) * spow(Math.sin(a), n), w * spow(Math.cos(a), n)];
  }
  if (u < 1.2 && d > 0.1 && d < 6.1) {
    const k = Math.min(1, Math.max(0, (p[1] - REACH(d)) / SIDE(d))), deep = p[0] - (FLOOR(d) - SINK(d) * p[1] * p[1]);
    if (deep > 0) p = [p[0] - deep * (1 - k * k * (3 - 2 * k)), p[1]];
  }
  if (d <= 5) return p;
  const t = Math.min(1, (d - 5) / (JOIN - 5)), k = t * t * (3 - 2 * t), q = section(u);
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
}
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(u, d); return [d, p[0], p[1]]; };

type Row = readonly [number, number, number, number];
/** The skirt's lines by t: [t, d, y, half width]; its front stands under the coupler cover, from 1.3 on t is d. */
const FRONT: readonly Row[] = [[0, 0.62, 0.52, 0], [0.3, 0.64, 0.52, 0.28], [0.6, 0.74, 0.54, 0.5], [0.95, 0.95, 0.6, 0.67]];
const FOLD_T: readonly Row[] = [...FRONT, ...[1.3, 1.7, 2.2, 3, 3.8, 5, JOIN, 30].map((d): Row => { const p = hull(3, Math.min(d, JOIN)); return [d, d, p[0], p[1]]; })];
const CHINE_T: readonly Row[] = [[0, 0.7, 0.42, 0], [0.3, 0.72, 0.42, 0.29], [0.6, 0.8, 0.42, 0.5], [0.95, 0.96, 0.43, 0.67], [1.3, 1.3, 0.44, 0.82], [1.7, 1.7, 0.45, 0.97], [2.2, 2.2, 0.46, 1.09], [3, 3, 0.47, 1.2], [3.8, 3.8, 0.48, 1.25], [7.2, 7.2, 0.7, 1.365], [30, 30, 0.7, 1.365]];
const EDGE_T: readonly Row[] = [[0, 0.7, 0.3, 0], [0.3, 0.72, 0.3, 0.32], [0.6, 0.8, 0.3, 0.55], [0.95, 0.97, 0.3, 0.71], [1.3, 1.3, 0.3, 0.85], [1.7, 1.7, 0.305, 0.985], [2.2, 2.2, 0.31, 1.1], [3, 3, 0.32, 1.205], [3.8, 3.8, 0.325, 1.25], [7.2, 7.2, 0.41, 1.24], [30, 30, 0.41, 1.24]];
const lineOf = (t: readonly Row[]): ((x: number) => Vec3) => {
  const d = smooth(t.map((p): Pt => [p[0], p[1]])), y = smooth(t.map((p): Pt => [p[0], p[2]])), z = smooth(t.map((p): Pt => [p[0], p[3]]));
  return (x) => [d(x), y(x), z(x)];
};
const FRONT_LINE = lineOf(FOLD_T), L = lineOf(CHINE_T), E = lineOf(EDGE_T);
/** The skirt starts on the hull's own crease, row by row, so that the two close on one another. */
const F = (t: number): Vec3 => (t < 1.3 ? FRONT_LINE(t) : [t, ...hull(3, Math.min(t, JOIN))]);
/** The skirt at (v, t): d, height, half width; v 0 the crease, 1 its fold, 2 the lower edge. */
export function skirtAt(v: number, t: number): Vec3 {
  const a = v <= 1 ? F(t) : L(t), b = v <= 1 ? L(t) : E(t), k = v <= 1 ? v : v - 1;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

const HULL_ROWS: readonly number[] = [0, 0.012, 0.04, 0.09, 0.16, 0.26, 0.4, 0.57, 0.78, 1.02, 1.3, 1.6, 1.95, 2.35, 2.7, 3.02, 3.19, 3.55, 3.9, 4.25, 4.55, 4.95, 5.46, 5.9, 6.4, 6.9, JOIN];
const HULL_COLS: readonly number[] = [0, 0.125, 0.25, 0.3125, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.6875, 0.75, 0.875, 1, 1.5, 1.75, 2, 2.3, 2.6, 3];
const SKIRT_ROWS: readonly number[] = [0, 0.3, 0.6, 0.95, 1.3, 1.6, 1.95, 2.35, 2.8, 3.25, 3.7, 4.2, 5.2, 6.4, JOIN, SKIRT_END];
const SKIRT_COLS: readonly number[] = [0, 0.5, 1, 1.5, 2];

// ---------------------------------------------------------------------------
// places on the hull

/** u where the hull is z wide at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let [a, b] = [0, 1.6];
  for (let i = 0; i < 30; i++) { const k = (a + b) / 2; if (hull(k, d)[1] < z) a = k; else b = k; }
  return (a + b) / 2;
}
/** Outlines on the nose's top are given by half width: [z, d]. */
const top = (pts: readonly Pt[]): Pt[] => pts.map((p): Pt => [p[0] <= 0 ? -0.01 : uAcross(p[1], p[0]), p[1]]);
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
  let [a, b] = [0.45, 3];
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

// ---------------------------------------------------------------------------
// the paint on the hull

/** The canopy [z, d]: its round foot over the name, up the sides over the cab window, its rear corners 7.3 m back beside the roof's joint. */
const CANOPY: readonly Pt[] = [[0, 1.69], [0.2, 1.71], [0.4, 1.78], [0.6, 1.9], [0.77, 2.05], [0.9, 2.32], [0.985, 2.62], [1.06, 2.9], [1.11, 3.2], [1.14, 3.7], [1.18, 4.3], [1.205, 4.8], [1.235, 5.5], [1.25, 6.1], [1.18, 6.42], [1.1, 6.66], [1.03, 6.85], [0.94, 7.1], [0.87, 7.26], [0.76, 7.33], [0.4, 7.34], [0, 7.34]];
/** The windscreen's rubber and the clear pane in it, [z, d]. */
const SCREEN: readonly Pt[] = [[0, 3.16], [0.55, 3.17], [0.96, 3.18], [1.05, 3.2], [1.08, 3.27], [1.06, 3.55], [0.93, 4.12], [0.85, 4.5], [0.8, 4.57], [0.7, 4.59], [0.4, 4.585], [0, 4.56]];
const PANE: readonly Pt[] = [[0, 3.23], [0.5, 3.235], [0.93, 3.26], [0.96, 3.32], [0.88, 3.8], [0.76, 4.36], [0.72, 4.39], [0.4, 4.385], [0, 4.34]];
/** The third headlight behind its pane in the canopy over the windscreen, [z, d]. */
const TOP_LAMP: readonly Pt[] = [[0, 5.42], [0.3, 5.42], [0.36, 5.4], [0.37, 5.34], [0.28, 5.15], [0.22, 5.06], [0.15, 5.035], [0, 5.035]];
const TOP_LENS: readonly Pt[] = [[0, 5.39], [0.29, 5.39], [0.33, 5.36], [0.25, 5.16], [0.2, 5.085], [0.14, 5.065], [0, 5.065]];
/** A lamp [u, d]: broad, pointed at its outer top, round at its inner foot by the coupler cover. */
const LAMP: readonly Pt[] = [[0.805, 2.14], [0.755, 2.11], [0.66, 1.87], [0.6, 1.62], [0.585, 1.42], [0.62, 1.2], [0.685, 1.02], [0.755, 0.9], [0.8, 0.875], [0.848, 0.885], [0.9, 0.99], [0.91, 1.2], [0.885, 1.5], [0.858, 1.76], [0.825, 2.05]];
/** The cab's side window [u, d], a tear pointing forward and down. */
const EYE: readonly Pt[] = [[0.965, 3.44], [0.92, 3.43], [0.9, 3.54], [0.874, 4.15], [0.868, 4.8], [0.872, 5.3], [0.88, 5.62], [0.925, 5.98], [0.985, 6.18], [1.05, 6.27], [1.12, 6.25], [1.19, 6.1], [1.25, 5.88], [1.283, 5.62], [1.272, 5.4], [1.2, 5.02], [1.1, 4.35], [1.01, 3.68]];
/** The stripe's two edges by height, from its slanted point to the cars' own level. */
export const STRIPE: Pt = [1.84, 1.967];
const STRIPE_HIGH = smooth([[2.46, 1.7], [3.18, 1.787], [3.9, 1.862], [4.4, 1.908], [5.37, 1.944], [6.3, 1.962], [JOIN, STRIPE[1]]]);
const STRIPE_LOW = smooth([[2.34, 1.63], [2.92, 1.672], [3.3, 1.713], [4.1, 1.773], [5.2, 1.815], [6.3, 1.835], [JOIN, STRIPE[0]]]);
const END = JOIN + 0.01, LAMP_AT: Pt = [0.752, 1.51];
const HULL_FIELDS: readonly Field[] = [
  { mat: "screen", outline: top(PANE) },
  { mat: "rubber", outline: top(SCREEN) },
  { mat: "roofLight", outline: top(TOP_LENS) },
  { mat: "rubber", outline: top(TOP_LAMP) },
  { mat: "cabMask", outline: top(CANOPY) },
  { mat: "lampHead", outline: disc(LAMP_AT[0], LAMP_AT[1], 0.08) },
  { mat: "lampBowl", outline: disc(LAMP_AT[0], LAMP_AT[1], 0.125) },
  { mat: "lampRed", outline: disc(0.765, 1.14, 0.045) },
  { mat: "lens", outline: inset(LAMP, 0.04) },
  { mat: "lampRim", outline: LAMP },
  { mat: "cabGlass", outline: inset(curve(EYE, 2, true), 0.035) },
  { mat: "cabMask", outline: curve(EYE, 2, true) },
  { mat: "blue", outline: [...level(STRIPE_HIGH, 2.46, END), ...level(STRIPE_LOW, 2.34, END).reverse()] },
];

// ---------------------------------------------------------------------------
// the leading bogie's bay

/** The opening [v, t] right under the body's foot: its front edge curving forward to the skirt's lower corner 3.57 m back, its rear edge nearly upright. */
const CUT: readonly Pt[] = [[2.06, 3.55], [1.6, 3.62], [1, 3.75], [0.55, 3.93], [0.03, 4.12], [0.03, 5.2], [0.03, 6.4], [0.03, JOIN], [0.03, 7.68], [1, 7.6], [2.06, 7.5]];
const BAY: Pt = [3.52, 7.72];

// ---------------------------------------------------------------------------
// lines and characters on the skin

/** The coupler cover's seam: level over the top under the lamps, round the flank and under the snout. */
const COVER: readonly Pt[] = curve([[0, 0.655], [0.15, 0.65], [0.4, 0.635], [0.6, 0.645], [0.78, 0.67], [1.05, 0.74], [1.45, 0.778], [1.57, 0.79], [2.02, 0.83], [2.17, 0.846], [2.34, 0.856], [2.5, 0.856], [2.64, 0.852], [2.79, 0.83], [2.86, 0.766], [2.89, 0.69], [2.94, 0.6], [3, 0.57]], 2);
/** The joint of the front module: from the canopy's edge over the round corner, down between the eye and the hatches. */
const MODULE: readonly Pt[] = curve([[0.7, 3.2], [0.725, 3.32], [0.78, 3.4], [0.85, 3.4], [1, 3.37], [1.13, 3.33], [1.32, 3.32], [1.67, 3.31], [2, 3.32], [2.4, 3.33], [3, 3.29]], 2);
/** The nose's joint with the body by height [y, d], leaning back as it rises, over the roof's edge up to the cars' roof. */
const JOINT: readonly Pt[] = curve([[4.17, 7.385], [4.05, 7.38], [3.9, 7.33], [3.76, 7.21], [3.57, 7.04], [3.29, 6.78], [2.906, 6.35], [2.6, 6.05], [2.256, 5.69], [1.9, 5.35], [1.613, 5.07], [1.3, 4.74], [1.045, 4.46]], 2).map(([y, d]): Pt => [uAt(y, d), d]);
const HATCHES: ReadonlyArray<readonly Pt[]> = [[[1.745, 1.56], [1.765, 2.12], [2.85, 2.12], [2.72, 1.56]], [[1.79, 2.32], [1.82, 3.235], [2.92, 3.225], [2.73, 2.32]]];
/** The cab window's sliding pane, two frames side by side. */
const SLIDES: ReadonlyArray<readonly Pt[]> = [[[0.915, 5.02], [0.935, 5.34], [1.16, 5.34], [1.125, 5.05]], [[0.9, 4.78], [0.912, 4.97], [1.115, 5.0], [1.09, 4.77]]];
const loop = (f: readonly Pt[], n = 3): Pt[] => [...f, f[0]!].flatMap((p, i, all): Pt[] => { if (i + 1 >= all.length) return [p]; const q = all[i + 1]!; return Array.from({ length: n }, (_, k): Pt => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
/** A line across the nose from half width z0 at d0 to z1 at d1. */
const across = (z0: number, d0: number, z1: number, d1: number, n = 5): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const k = i / n, d = d0 + (d1 - d0) * k; return [uAcross(d, z0 + (z1 - z0) * k), d]; });

/** The name between the lamps, seen from ahead from the train's right side to its left. */
function characters(m: MeshBuilder, put: Place): void {
  HEXIE.forEach((glyph, i) => {
    const at = ([x, y]: Pt): Vec3 => { const z = (1 - i) * 0.51 - (x - 0.5) * 0.37, d = 1.1 + Math.abs(z) * 0.1 + y * 0.2; return put([uAcross(d, Math.abs(z)), d], z < 0 ? -1 : 1, 0.008); };
    for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) for (let half = 0, parts = Math.hypot(stroke[k + 1]![0] - stroke[k]![0], stroke[k + 1]![1] - stroke[k]![1]) > 0.7 ? 3 : 1; half < parts; half++) {
      const [v, w] = [stroke[k]!, stroke[k + 1]!], on = (t: number): Pt => [v[0] + ((w[0] - v[0]) * t) / parts, v[1] + ((w[1] - v[1]) * t) / parts];
      const [p, q] = [on(half), on(half + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(-(q[1] - p[1]) / l) * 0.05, ((q[0] - p[0]) / l) * 0.05];
      const e = ([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]] as Pt[]).map(at);
      m.facets("lettering", [e[0]!, e[1]!, e[2]!, e[0]!, e[2]!, e[3]!], [0, 1, 0]);
    }
  });
}

/** On both sides ahead of the first door: the CRH mark, blue with dark letters, and the unit's number low under the stripe. */
function sideMarks(m: MeshBuilder, X: At, put: Place, text: string): void {
  for (const s of [1, -1]) {
    // the word reads away from the nose on the left side, toward it on the right
    const run = s * Math.sign(X(0) - X(1)) < 0;
    const quad = (mat: string, pts: readonly Pt[]): void => { const q = pts.map(([d, y]) => put([uAt(y, Math.min(d, JOIN)), d], s, 0.006)); for (let i = 1; i + 1 < q.length; i++) m.facets(mat, [q[0]!, q[i]!, q[i + 1]!], [0, 0, s]); };
    const strip = (mat: string, t: Strip, at: (d: number, y: number) => Pt): void => { for (let i = 0; i + 1 < t.length; i++) { const [a, b] = [t[i]!, t[i + 1]!]; quad(mat, [at(a[0], a[1]), at(a[2], a[3]), at(b[2], b[3]), at(b[0], b[1])]); } };
    m.scope("CRH mark", () => {
      for (const b of BLADES) strip("blue", b, (d, y) => [6.13 + (d - 6.285) * 0.837, 1.985 + (y - 2.231) * 0.874]);
      for (const l of LETTERS) for (const p of l) strip("lettering", p, (d, y) => [6.76 + ((run ? d : 7.02 + 8.014 - d) - 7.02) * 0.855, 2.065 + (y - 2.358) * 0.89]);
    });
    m.scope("number", () => {
      const h = 0.13, w = 0.056, gap = 0.0185, long = text.length * (w + gap) - gap, t = strokeText(text, 0, 0, h, w, gap, false, 0.016);
      for (let i = 0; i < t.length; i += 3) quad("lettering", [t[i]!, t[i + 1]!, t[i + 2]!].map(([u, v]): Pt => [run ? 6.6 + u : 6.6 + long - u, 1.34 + v]));
    });
  }
}

function lines(m: MeshBuilder, X: At, text: string): void {
  const on = placed(X, hullAt), sk = placed(X, skirtAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "darkSeam", COVER, 0.022, 0.008);
    rule(m, on, "seam", MODULE, 0.01, 0.007);
    rule(m, on, "darkSeam", JOINT, 0.014, 0.008);
    for (const f of HATCHES) rule(m, on, "seam", loop(f), 0.012, 0.007);
    for (const f of SLIDES) rule(m, on, "darkSeam", loop(f), 0.018, 0.007);
    // the cover's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.65, 0.57, 0.4, 0.26, 0.16, 0.09, 0.04, 0.012, 0]) mid.push([d, hull(0, d)[0], 0]);
    for (const d of [0.012, 0.04, 0.09, 0.16, 0.26, 0.4, 0.57]) mid.push([d, LOW(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const [a, b] = [mid[i]!, mid[i + 1]!], up = i < 8 ? 1 : -1, off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + up * 0.004, z];
      m.facets("darkSeam", [off(a, 0.008), off(b, 0.008), off(b, -0.008), off(a, 0.008), off(b, -0.008), off(a, -0.008)], [e * Math.abs(b[1] - a[1]), up * Math.abs(b[0] - a[0]), 0]);
    }
    // the skirt's joint under the lamps, the small coupler opening low beside the cover's joint, on the train's left
    rule(m, sk, "darkSeam", [[0.04, 1.03], [0.5, 1.02], [1, 1], [1.5, 0.985], [1.96, 0.98]], 0.012, 0.006);
    const hole = ([[2.97, 0.12], [2.8, 0.115], [2.74, 0.18], [2.8, 0.215], [2.975, 0.17]] as Pt[]).map((p) => on(p, -1, 0.006));
    for (let i = 1; i + 1 < hole.length; i++) m.facets("hollow", [hole[0]!, hole[i]!, hole[i + 1]!], [e, -0.3, 0]);
  });
  // the cowl's edge under the windscreen, the ventilation grille in the canopy's foot
  m.scope("grille", () => {
    rule(m, on, "slot", across(0, 3.03, 0.84, 3.02, 6), 0.014, 0.006);
    rule(m, on, "slot", [...across(0, 2.74, 0.3, 2.75, 3), ...across(0.31, 2.72, 0.29, 2.28, 3), ...across(0.27, 2.25, 0, 2.24, 3)], 0.012, 0.006);
    for (const d of [2.38, 2.45, 2.52, 2.59]) rule(m, on, "slot", across(0, d, 0.22, d, 2), 0.036, 0.007);
  });
  m.scope("characters", () => characters(m, on));
  sideMarks(m, X, on, text);
}

/** The single wiper: its two arms from the middle of the cowl toward the left side, the blade standing across them. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.5), p[1] + lift, z]; };
  m.scope("wiper", () => {
    m.rod("wiperArm", on(3.09, 0.05, 0.04), on(3.78, -0.66, 0.06), 0.018, 5);
    m.rod("wiperArm", on(3.09, -0.05, 0.04), on(3.7, -0.7, 0.06), 0.014, 4);
    m.rod("wiperArm", on(3.27, -0.67, 0.035), on(3.74, -0.68, 0.04), 0.017, 4);
    m.rod("wiperArm", on(3.74, -0.68, 0.04), on(4.14, -0.66, 0.035), 0.017, 4);
    for (const z of [0.05, -0.05]) m.rod("wiperArm", on(3.09, z, -0.01), on(3.09, z, 0.06), 0.036, 7);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip, `text` the unit's number. */
export function drawCrh5aNose(m: MeshBuilder, X: At, text: string): void {
  m.scope("nose", () => {
    m.scope("hull", () => {
      // over the widest line every facet looks up, the pillars' inner sides too: they are turned from far below
      const upper = new Map<string, Vec3[]>(), lower = new Map<string, Vec3[]>();
      for (const [mat, list] of cutSkin({ rows: HULL_ROWS, cols: () => HULL_COLS, at: hullAt }, "white", HULL_FIELDS)) {
        const a: Vec3[] = [], b: Vec3[] = [];
        for (let i = 0; i < list.length; i += 3) {
          const t = [list[i]!, list[i + 1]!, list[i + 2]!], d = (t[0]![0] + t[1]![0] + t[2]![0]) / 3, y = (t[0]![1] + t[1]![1] + t[2]![1]) / 3;
          (y > WAIST(d) + 0.03 ? a : b).push(...t);
        }
        if (a.length) upper.set(mat, a);
        if (b.length) lower.set(mat, b);
      }
      putSkin(m, X, upper, () => -100);
      putSkin(m, X, lower, WAIST);
    });
    m.scope("skirt", () => {
      putSkin(m, X, cutSkin({ rows: SKIRT_ROWS, cols: () => SKIRT_COLS, at: skirtAt }, "white", [{ mat: HOLE, outline: CUT }]), () => 0.75);
      drawBay(m, X, skirtAt, SKIRT_ROWS, CUT, BAY);
      block(m, "under", Math.min(X(4.2), X(7.6)), Math.max(X(4.2), X(7.6)), 0.87, BODY.B - 0.02, -0.3, 0.3);
      drawFloor(m, X, skirtAt, [...SKIRT_ROWS.filter((t) => t < BAY[0]), BAY[0]]);
      drawFloor(m, X, skirtAt, [BAY[1], SKIRT_END]);
      // the hull's underside closes over the skirt's front
      const under = HULL_ROWS.filter((d) => d > 0.5 && d < 1.7).map((d) => hullAt(3, d));
      for (let i = 0; i + 1 < under.length; i++) {
        const [a, b] = [under[i]!, under[i + 1]!], on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
        m.facets("white", [on(a, 1), on(b, 1), on(b, -1), ...(a[2] > 1e-6 ? [on(a, 1), on(b, -1), on(a, -1)] : [])], [0, -1, 0]);
      }
    });
    lines(m, X, text);
    wiper(m, X);
  });
}
