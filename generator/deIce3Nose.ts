// The nose of the ICE 3 (DB classes 403 and 406), from its tip to the joint with the car's own section just
// ahead of the passenger door (docs/models/germany-trains.md). Measured with cameras fitted together to nine
// photographs (assets/db-ice3/SOURCES.md): 30 corners seen in two to eight of them agree within about 1.5 px
// (1 - 2 cm); the outlines below are traced in them and laid on the surface.
//
// The CRH3C (cnCrh3cNose.ts) is its descendant: the centre line is the same within 2 cm, but the ICE 3 is
// 2.95 m wide to the Velaro CN's 3.265 m, a tenth narrower at the lamps, its belly rounder; its glass, lamps,
// stripe, lounge window and coupler cover are its own. The chart is the CRH3C's: d metres behind the tip, u
// round the section: 0 the crown, 1 the shoulder, 2 the widest height, 3 the ledge over the skirt, 4 the
// skirt's lower edge. Nothing is narrowed in the gauge.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { curve, cutSkin, HOLE, putSkin, smooth, triangles, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor, placed, rule } from "./cnCrh380clNose.ts";
import { BODY as VELARO_CN, lip, type LipLine } from "./cnCrh3cNose.ts";

/** The cars' section behind the nose: the Velaro CN's drawn in to 2.95 m. */
export const BODY = { ...VELARO_CN, W: 1.475 } as const;
/** How much narrower this body is than the CRH3C's drawn one. */
export const NARROW = BODY.W / VELARO_CN.W;
/** Where the nose ends: just ahead of the first door. */
export const JOIN = 7.75;
/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 4.82;

const TIP = 0.93, W = BODY.W;
/** By d: the top line, the lower one, the half width, the lower edge's, the ledge, the widest height, the shoulder. */
const TOP = smooth([[0, TIP], [0.005, 1.0], [0.037, 1.06], [0.11, 1.155], [0.216, 1.27], [0.31, 1.365], [0.5, 1.53], [0.637, 1.65], [0.8, 1.785], [0.955, 1.918], [1.11, 2.09], [1.27, 2.27], [1.434, 2.355], [1.7, 2.5], [2.13, 2.73], [2.57, 2.925], [3.0, 3.11], [3.44, 3.28], [3.9, 3.438], [4.4, 3.585], [4.85, 3.69], [5.3, 3.768], [5.8, 3.83], [6.4, 3.87], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.005, 0.875], [0.026, 0.82], [0.075, 0.77], [0.16, 0.72], [0.3, 0.65], [0.45, 0.595], [0.63, 0.545], [0.81, 0.5], [1.06, 0.455], [1.32, 0.425], [1.68, 0.4], [2.6, 0.39], [5, 0.35], [7, 0.3], [JOIN, 0.3]]);
const HALF = smooth([[0, 0], [0.01, 0.13], [0.04, 0.25], [0.1, 0.36], [0.25, 0.5], [0.45, 0.65], [0.7, 0.79], [1.0, 0.95], [1.25, 1.045], [1.8, 1.2], [2.4, 1.32], [3.2, 1.405], [4.2, 1.45], [5.4, 1.47], [6.6, W - 0.001], [JOIN, W]]);
const KEEL = smooth([[0, 0], [0.96, 0], [1.12, 0.14], [1.4, 0.4], [2.0, 0.65], [2.8, 0.8], [JOIN, 0.95]]);
const LEDGE = smooth([[0, 0.8], [0.6, 0.83], [1.2, BODY.A], [JOIN, BODY.A]]);
const WAIST = smooth([[0, TIP], [0.5, 0.96], [1.25, 1.06], [2.4, 1.2], [4, 1.3], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.4, 1.05], [1.0, 1.23], [2.1, 1.45], [3.2, 1.75], [4.5, 2.1], [6, 2.5], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 1], [2, 0.985], [JOIN, BODY.lean]]);
/** The section's powers: over the shoulder, under the widest height. */
const CREST = smooth([[0, 2], [0.35, 3.4], [1, 2.5], [2.4, 2.5], [5, 2.55], [JOIN, BODY.roofPower]]);
const BELLY = smooth([[0, 2], [0.5, 2.0], [1.25, 2.05], [2.6, 2.2], [5, 2.8], [JOIN, 3.5]]);

/** The hull at (u, d): the height and the half width. */
function hull(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), yw = WAIST(d);
  if (u < 0) { const p = hull(-u, d); return [p[0], -p[1]]; }
  if (u > 4) return hull(4, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) {
    // round on the nose, straight like the cars' sides at the joint
    const y0 = SHOULDER(d), k = u - 1, t = (d / JOIN) ** 2, r = Math.sin((k * Math.PI) / 2) * (1 - t) + k * t;
    return [y0 + (yw - y0) * k, w * (lean + (1 - lean) * r)];
  }
  const yk = LOW(d), zk = KEEL(d), n = 2 / BELLY(d), s = Math.max(0, Math.min(1, (yw - LEDGE(d)) / Math.max(1e-6, yw - yk)));
  const aL = Math.asin(s ** (1 / n)), a = u <= 3 ? aL * (u - 2) : aL + (Math.PI / 2 - aL) * (u - 3);
  return [yw - (yw - yk) * Math.sin(a) ** n, zk + (w - zk) * Math.max(0, Math.cos(a)) ** n];
}
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(u, d); return [d, p[0], p[1]]; };
/** The skirt alone, v 0 at the ledge and 2 at its lower edge, as the bays want it. */
export const skirtAt = (v: number, d: number): Vec3 => hullAt(3 + v / 2, d);

const ROWS: readonly number[] = [0, 0.01, 0.035, 0.08, 0.14, 0.22, 0.32, 0.45, 0.6, 0.78, 0.96, 1.12, 1.27, 1.45, 1.7, 2.0, 2.35, 2.7, 3.05, 3.5, 4.0, 4.5, 5.1, 5.7, 6.4, 7.1, JOIN];
const COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.33, 1.66, 2, 2.5, 3, 3.25, 3.5, 3.75, 4];

/** The hull as its flat facets stand between two rows. */
function facetY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < u) j++;
  const [d0, d1, u0, u1] = [ROWS[i]!, ROWS[i + 1]!, COLS[j]!, COLS[j + 1]!], a = (d - d0) / (d1 - d0), b = (u - u0) / (u1 - u0);
  const [p, q, v, w] = [hull(u0, d0)[0], hull(u1, d0)[0], hull(u1, d1)[0], hull(u0, d1)[0]];
  return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
}
/** u at height y on the side at d. */
export function uAt(y: number, d: number): number {
  let [a, b] = [0.02, 4];
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facetY(c, d) > y) a = c; else b = c; }
  return (a + b) / 2;
}
/** The skirt's place v at height y. */
const bayAt = (y: number, d: number): number => (uAt(y, d) - 3) * 2;
/** A line given by height, in chart points at every row and thirds between, closer together where the snout is blunt. */
export const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0, ...ROWS.flatMap((d, i) => (i + 1 < ROWS.length ? (d < 0.2 ? [0, 1 / 8, 1 / 4, 3 / 8, 1 / 2, 5 / 8, 3 / 4, 7 / 8] : [0, 1 / 3, 2 / 3]).map((k) => d + (ROWS[i + 1]! - d) * k) : [d])).filter((d) => d > d0 + (d0 < 0.05 ? 0.0015 : 0.03) && d < d1 - 0.03), d1];
  return ds.map((d): Pt => [uAt(y(d), d), d]);
};
const between = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------------------------------------------------------------------------
// the paint on the hull [u, d], traced in the photographs

/** The windscreen's wide oval: from the crown over the cab round its side to its bowed foot. */
const OVAL: readonly Pt[] = [[-0.01, 3.7], [0.06, 3.7], [0.14, 3.7], [0.215, 3.695], [0.295, 3.67], [0.365, 3.585], [0.415, 3.45], [0.445, 3.25], [0.457, 3.0], [0.459, 2.65], [0.446, 2.25], [0.41, 1.94], [0.35, 1.69], [0.265, 1.49], [0.17, 1.355], [0.08, 1.29], [-0.01, 1.278]];
/** The clear lower pane: its bowed top under the thin divider, then the oval's foot in a dark rim. */
const PANE: readonly Pt[] = [[-0.01, 2.49], [0.09, 2.495], [0.18, 2.51], [0.28, 2.54], [0.365, 2.57], [0.42, 2.555], [0.434, 2.4], [0.424, 2.22], [0.385, 1.97], [0.325, 1.735], [0.245, 1.55], [0.155, 1.435], [0.07, 1.375], [-0.01, 1.365]];
/** All of the glass under the divider. */
const RIM: readonly Pt[] = [[-0.01, 2.525], [0.09, 2.53], [0.18, 2.545], [0.28, 2.58], [0.37, 2.615], [0.459, 2.65], ...OVAL.slice(10)];
/** The dashboard's top behind the pane, bowed across the cab. */
const DASH: readonly Pt[] = [[-0.01, 1.81], [0.09, 1.82], [0.18, 1.82], [0.27, 1.74], [0.325, 1.735], [0.245, 1.55], [0.155, 1.435], [0.07, 1.375], [-0.01, 1.365]];
/** The folded sun shades under the divider, white against the dark cab. */
const SHADE: readonly Pt[] = [[0.17, 2.4], [0.3, 2.44], [0.33, 2.36], [0.31, 2.31], [0.17, 2.3]];
/** The white collar's seam under the glass, from beside the glass round to the centre line. */
export const COLLAR: readonly Pt[] = curve([[0.459, 2.39], [0.482, 2.37], [0.496, 2.3], [0.497, 2.1], [0.493, 1.88], [0.485, 1.6], [0.465, 1.36], [0.4, 1.165], [0.3, 1.065], [0.2, 1.005], [0.1, 0.968], [0.056, 0.962]], 2);
/** The grey panel under the wiper's foot with the upper lamp. */
export const PANEL: readonly Pt[] = [[-0.01, 1.276], [0.056, 1.284], [0.056, 0.962], [-0.01, 0.96]];
/** The lounge's window by height [d, y]: its arched top falling in one curve to the low front point, its foot. */
const LOUNGE_ARC = smooth([[2.093, 2.091], [2.3, 2.185], [2.57, 2.283], [2.9, 2.385], [3.2, 2.465], [3.62, 2.555], [4.02, 2.625], [4.4, 2.69], [4.75, 2.73], [5.24, 2.77], [5.86, 2.797], [6.5, 2.8], [7.6, 2.8]]);
const LOUNGE_FOOT = smooth([[2.363, 1.727], [2.8, 1.79], [3.19, 1.835], [3.8, 1.885], [4.35, 1.917], [4.6, 1.932], [5.1, 1.943], [5.8, 1.95], [7.6, 1.957]]);
const LOUNGE: readonly number[] = [2.093, 2.363, 7.495];
/** Its panes: the d of their front and rear edges along the top and along the foot. The second is the driver's framed side window. */
type Pane = readonly [number, number, number, number];
const PANES: readonly Pane[] = [[2.13, 2.8, 2.405, 3.135], [2.845, 2.985, 3.18, 3.315], [3.05, 3.88, 3.375, 3.9], [3.99, 4.37, 3.99, 4.37], [4.41, 5.82, 4.41, 5.82], [5.86, 6.16, 5.86, 6.16], [6.2, 6.5, 6.2, 6.5], [6.54, 7.46, 6.54, 7.46]];
const paneAt = ([t0, t1, f0, f1]: Pane, high: readonly Pt[], low: readonly Pt[]): Pt[] => {
  const topAt = (d: number): number => edgeAt(high.map((p): Pt => [p[1], p[0]]), d);
  const top = high.map((p) => p[1]).filter((d) => d > t0 + 0.06 && d < t1 - 0.06), foot = low.map((p) => p[1]).filter((d) => d > f0 + 0.06 && d < f1 - 0.06);
  return [...[t0, ...top, t1].map((d): Pt => [topAt(d) + 0.018, d]), ...[f1, ...foot, f0].map((d): Pt => [uAt(LOUNGE_FOOT(d) + 0.03, d), d])];
};
/** The stripe's edges by height [d, y]: level across the coupler cover, up the flank to the cars' own band. */
export const BAND: Pt = [1.495, 1.752];
const STRIPE_TOP = smooth([[0.03, 1.046], [0.15, 1.055], [0.45, 1.115], [0.75, 1.205], [1.07, 1.305], [1.34, 1.372], [1.6, 1.425], [2.07, 1.5], [2.35, 1.545], [2.65, 1.583], [3.27, 1.655], [3.9, 1.702], [4.2, 1.715], [5.5, 1.745], [JOIN, BAND[1]]]);
const STRIPE_FOOT = smooth([[0.004, 0.94], [0.16, 0.94], [0.45, 0.983], [0.75, 1.065], [1.06, 1.142], [1.33, 1.192], [1.6, 1.236], [2.1, 1.31], [2.35, 1.342], [2.6, 1.366], [3.2, 1.418], [3.94, 1.467], [4.2, 1.475], [5.5, 1.487], [JOIN, BAND[0]]]);
/** It is broken for the letters between these, on the train's right side; on its left all this stands LEFT_BACK further back. */
const GAP: Pt = [3.94, 5.5], LEFT_BACK = 0.14;
/** The letters ICE: from the side the reader's x along the foot, y over it; each leans forward by its height. */
const ICE: ReadonlyArray<readonly Pt[]> = [
  [[0, 0], [0.16, 0], [0.16, 0.61], [0, 0.61]],
  [[0.76, 0.02], [0.76, 0.17], [0.68, 0.135], [0.58, 0.14], [0.48, 0.19], [0.435, 0.3], [0.45, 0.4], [0.5, 0.465], [0.59, 0.49], [0.68, 0.475], [0.75, 0.44], [0.75, 0.585], [0.66, 0.615], [0.54, 0.615], [0.4, 0.56], [0.3, 0.44], [0.275, 0.3], [0.3, 0.16], [0.385, 0.05], [0.53, -0.005], [0.66, -0.005]],
  [[0.84, 0], [1.3, 0], [1.3, 0.13], [0.99, 0.13], [0.99, 0.25], [1.26, 0.25], [1.26, 0.37], [0.99, 0.37], [0.99, 0.48], [1.29, 0.48], [1.29, 0.61], [0.84, 0.61]],
];
const ICE_FOOT = 1.172, ICE_FRONT = 4.0, ICE_REAR = 5.42, LEAN_ICE = 0.21;
/** The letters on one side: the reader's right is forward on the train's right side, back on its left. */
const iceField = (letter: readonly Pt[], forward: boolean): Field => ({ mat: "grey", outline: letter.flatMap((p, i): Pt[] => {
  // long edges get a point in between, for the chart is not the plane they were read in
  const q = letter[(i + 1) % letter.length]!, n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.21));
  return Array.from({ length: n }, (_, k): Pt => { const [x, y] = between(p, q, k / n), r = x + y * LEAN_ICE, d = forward ? ICE_REAR - r : ICE_FRONT + LEFT_BACK + r; return [uAt(ICE_FOOT + y, d), d]; });
}) });

/** A lamp unit's corners [u, d]: top outer, foot outer, foot inner, top inner of the lens, then the louvres' inner edge. */
const LENS: readonly Pt[] = [[0.509, 1.012], [0.558, 0.438], [0.262, 0.363], [0.335, 0.882]];
const LOUVRE: readonly Pt[] = [[0.162, 0.362], [0.268, 0.838]];
/** A place in the unit: x 0 at the lens's outer edge, 1 at its inner one, 2 at the louvres' inner edge; y 0 at the top, 1 at the foot. */
export const inUnit = (x: number, y: number): Pt => {
  const o = between(LENS[0]!, LENS[1]!, y), s = between(LENS[3]!, LENS[2]!, y), i = between(LOUVRE[1]!, LOUVRE[0]!, y);
  return x <= 1 ? between(o, s, x) : between(s, i, x - 1);
};
export const cell = (x0: number, x1: number, y0: number, y1: number): Pt[] => [inUnit(x0, y0), inUnit(x1, y0), inUnit(x1, y1), inUnit(x0, y1)];
/** A round lamp on the hull: r metres round [u, d], `long` times as much down the slope. */
export const disc = (u: number, d: number, r: number, n = 12, long = 1): Pt[] => {
  const per = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.04;
  const pu = per(hullAt(u - 0.02, d), hullAt(u + 0.02, d)), pd = per(hullAt(u, d - 0.02), hullAt(u, d + 0.02));
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / pu, d + (Math.sin(t) * r * long) / pd]; });
};

/** The opening round the leading bogie [v, d]: the front skirt slants forward to its foot, the rear one a little too; between them the ledge's white beam. */
const BEAM = 0.725;
const CUT: readonly Pt[] = [[2.06, 2.36], [2, 2.38], [bayAt(0.46, 2.47), 2.47], [bayAt(0.55, 2.58), 2.58], [bayAt(0.64, 2.69), 2.69], [bayAt(BEAM, 2.79), 2.79], ...[3.2, 3.8, 4.5, 5.3, 6.1, 6.8].map((d): Pt => [bayAt(BEAM, d), d]), [bayAt(BEAM, 7.3), 7.3], [bayAt(0.6, 7.22), 7.22], [bayAt(0.47, 7.1), 7.1], [2, 6.95], [2.06, 6.93]];
const BAY: Pt = [2.3, 7.36];

/** What every nose of this shell shows, on any owner's paint: the cab's glass, the louvres beside the lens, the lounge's window, the bogie's opening with the belly behind it. */
export const GLASS: readonly Field[] = [
  { mat: "sunShade", outline: SHADE },
  { mat: "dash", outline: DASH },
  { mat: "screen", outline: PANE },
  { mat: "cabMask", outline: RIM },
  { mat: "canopy", outline: OVAL },
];
export const louvres = (): Field[] => Array.from({ length: 8 }, (_, i): Field => ({ mat: "louvreDark", outline: cell(1.12, 1.88, 0.06 + i * 0.113, 0.06 + i * 0.113 + 0.085) }));
export function lounge(): Field[] {
  const high = level(LOUNGE_ARC, LOUNGE[0]!, LOUNGE[2]!), low = level(LOUNGE_FOOT, LOUNGE[1]!, LOUNGE[2]!).reverse();
  return [...PANES.map((p): Field => ({ mat: "cabGlass", outline: paneAt(p, high, low) })), { mat: "darkField", outline: [...high, ...low] }];
}
export const openings = (): Field[] => [
  { mat: HOLE, outline: CUT.map(([v, d]): Pt => [3 + v / 2, d]) },
  // the belly behind the bogie is grey like the cars'
  { mat: "belly", outline: [[3 + bayAt(BEAM - 0.005, 7.3) / 2, 6.9], [3 + bayAt(BEAM - 0.005, JOIN) / 2, JOIN + 0.01], [4.01, JOIN + 0.01], [4.01, 6.9]] },
];
/** The paint in the order it lies on one side: the first field over the ones after it. */
function fieldsOf(right: boolean): Field[] {
  const lamp = inUnit(0.5, 0.6), back = right ? 0 : LEFT_BACK;
  return [
    ...GLASS,
    { mat: "lampHead", outline: disc(0, 1.065, 0.074, 14, 1.2) },
    { mat: "panel", outline: PANEL },
    { mat: "lampHead", outline: disc(lamp[0], lamp[1], 0.074, 12, 1.3) },
    { mat: "lampRed", outline: cell(0.2, 0.8, 0.785, 0.85) },
    { mat: "lens", outline: cell(0.1, 0.9, 0.05, 0.92) },
    { mat: "lampRim", outline: cell(0, 1, 0, 1) },
    ...louvres(),
    ...lounge(),
    ...ICE.map((l) => iceField(l, right)),
    { mat: "red", outline: [[-0.01, 0.031], ...level(STRIPE_TOP, 0.034, GAP[0] + back), ...level(STRIPE_FOOT, 0.004, GAP[0] + back).reverse(), [-0.01, 0.0009]] },
    { mat: "red", outline: [...level(STRIPE_TOP, GAP[1] + back, JOIN), ...level(STRIPE_FOOT, GAP[1] + back, JOIN).reverse()] },
    ...openings(),
  ];
}

// ---------------------------------------------------------------------------
// the lip, the lines, the mark and the lettering

/** The lip under the coupler cover by its plan: [t, d, half width, height] of its foot (photo-j42-076-..., photo-ice-3-gekuppelt). */
const LIP: LipLine = [[0, 1.02, 0, 0.275], [0.25, 1.025, 0.25, 0.274], [0.5, 1.05, 0.46, 0.27], [0.75, 1.13, 0.63, 0.264], [1, 1.3, 0.77, 0.257], [1.3, 1.57, 0.875, 0.249], [1.6, 1.9, 0.935, 0.241], [2, 2.455, 0.97, 0.234]];

/** The coupler cover's seam: level across the top, a wide round corner, down the side and under the nose. */
const COVER: readonly Pt[] = curve([[0, 0.32], [0.19, 0.333], [0.55, 0.425], [0.79, 0.545], [0.93, 0.675]], 2).concat(curve([[0.7, 1.225], [0.755, 1.15], [0.785, 1.07], [0.8, 0.98], [0.805, 0.88], [0.79, 0.78], [0.765, 0.7], [0.72, 0.625], [0.66, 0.565]], 2).map(([d, y]): Pt => [uAt(y, d), d]), [[4, 0.63]]);
/** The joint between the front module and the body, from the collar down to the skirt's foot. */
const MODULE: readonly Pt[] = curve([[0.41, 1.17], [0.53, 1.185], [0.68, 1.208], [0.83, 1.235], [1, 1.262], [1.5, 1.265], [2, 1.265], [2.7, 1.265], [3.1, 1.267], [3.4, 1.3], [3.7, 1.37], [3.98, 1.44]], 2);
const LEDGE_LINE: readonly Pt[] = level(() => BODY.A, 1.12, JOIN);

/** u where the hull is z wide at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(c, d)[1] < z) a = c; else b = c; }
  return (a + b) / 2;
}
/** The place on the hull's upper half that a viewer straight ahead sees at (z, y). */
export function facing(z: number, y: number): Pt {
  let [a, b] = [0.05, 1.6];
  for (let i = 0; i < 30; i++) { const d = (a + b) / 2, u = hull(1, d)[1] < z ? 1 : uAcross(d, z); if (u >= 1 || hull(u, d)[0] < y) a = d; else b = d; }
  const d = (a + b) / 2;
  return [uAcross(d, z), d];
}

const roundedBox = (w: number, h: number, r: number): Pt[] => [[w, h - r], [w - r, h], [-w + r, h], [-w, h - r], [-w, -h + r], [-w + r, -h], [w - r, -h], [w, -h + r]];
/** The DB mark's letters in a box 1 high about their middle, as outlines with their counters cut to pieces. */
const ring = (outer: readonly Pt[], inner: readonly Pt[]): Pt[][] => outer.map((p, i): Pt[] => { const j = (i + 1) % outer.length; return [p, outer[j]!, inner[j]!, inner[i]!]; });
const DB_D = ring([[-0.86, -0.5], [-0.42, -0.5], [-0.18, -0.36], [-0.08, 0], [-0.18, 0.36], [-0.42, 0.5], [-0.86, 0.5]], [[-0.64, -0.32], [-0.47, -0.32], [-0.35, -0.22], [-0.3, 0], [-0.35, 0.22], [-0.47, 0.32], [-0.64, 0.32]]);
const DB_B = [
  ...ring([[0.04, 0], [0.55, 0], [0.76, 0.12], [0.76, 0.38], [0.58, 0.5], [0.04, 0.5]], [[0.25, 0.09], [0.46, 0.09], [0.54, 0.15], [0.54, 0.27], [0.46, 0.33], [0.25, 0.33]]),
  ...ring([[0.04, -0.5], [0.62, -0.5], [0.82, -0.36], [0.82, -0.1], [0.62, 0], [0.04, 0]], [[0.25, -0.33], [0.5, -0.33], [0.6, -0.27], [0.6, -0.16], [0.5, -0.1], [0.25, -0.1]]),
];
/** The DB mark's pieces [x right, y up], half a height of 1: its frame and its letters. */
export const DB_MARK: ReadonlyArray<readonly Pt[]> = [...ring(roundedBox(1.02, 0.7, 0.16), roundedBox(0.93, 0.61, 0.1)), ...[...DB_D, ...DB_B].map((q) => q.map(([x, y]): Pt => [x * 0.9, y * 0.82]))];
/** The NS mark: two arrows, each turning back into the other. */
const NS_MARK: ReadonlyArray<readonly Pt[]> = [
  [[-1, 0.02], [-0.5, 0.42], [-0.5, 0.2], [0.02, 0.2], [0.42, -0.2], [0.2, -0.2], [-0.12, 0.04], [-0.5, 0.04], [-0.5, -0.32]],
  [[1, -0.02], [0.5, -0.42], [0.5, -0.2], [-0.02, -0.2], [-0.42, 0.2], [-0.2, 0.2], [0.12, -0.04], [0.5, -0.04], [0.5, 0.32]],
];
/** The mark between the lamps, just over the coupler cover: the viewer's x to the right, over a middle 1.472 m up. */
function mark(m: MeshBuilder, X: At, ns: boolean): void {
  const put = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  const at = ([x, y]: Pt): Vec3 => { const z = -e * x; return put(facing(Math.abs(z), 1.474 + y), z < 0 ? -1 : 1, 0.005); };
  m.scope("mark", () => {
    for (const p of ns ? NS_MARK.flatMap((q) => triangles(q)) : DB_MARK.map((q) => [...q])) {
      const c = p.map(([x, y]) => at(ns ? [x * 0.15, y * 0.13] : [x * 0.132, y * 0.096]));
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < c.length; i++) tris.push(c[0]!, c[i]!, c[i + 1]!);
      m.facets(ns ? "nsBlue" : "red", tris, [e, 0.6, 0]);
    }
  });
}

/** The unit's number on the 406's flanks, behind the ICE and under the lounge. */
function flankNumber(m: MeshBuilder, X: At, text: string): void {
  const put = placed(X, hullAt), e = Math.sign(X(0) - X(1)), h = 0.13, w = 0.07, gap = 0.034, width = strokeWidth(text, w, gap);
  m.scope("flank number", () => {
    for (const s of [1, -1]) {
      const tris = strokeText(text, -width / 2, 1.185, h, w, gap, false, 0.02).map(([u, y]): Vec3 => { const d = 6.26 - e * s * u; return put([uAt(y, d), d], s, 0.006); });
      m.facets("grey", tris, [0, 0, s]);
    }
  });
}

function lines(m: MeshBuilder, X: At, collar: boolean): void {
  const on = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "hatchSeam", COVER, 0.014, 0.006);
    rule(m, on, "seam", MODULE, 0.01, 0.006);
    if (collar) rule(m, on, "seam", COLLAR, 0.012, 0.012);
    rule(m, on, "hatchSeam", LEDGE_LINE, 0.014, 0.006);
    // the panel's edge, the dark divider's lower hairline
    rule(m, on, "hatchSeam", [[0.056, 1.27], [0.056, 1.12], [0.056, 0.962]], 0.012, 0.007);
    rule(m, on, "hatchSeam", [[0.056, 0.962], [0.028, 0.96], [0, 0.96]], 0.012, 0.007);
    // the cover's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.32, 0.22, 0.14, 0.08, 0.035, 0.01, 0]) mid.push([d, TOP(d), 0]);
    for (const d of [0.01, 0.035, 0.08, 0.14, 0.22, 0.32, 0.45, 0.6, 0.68]) mid.push([d, LOW(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const [a, b] = [mid[i]!, mid[i + 1]!], top = i < 6;
      const off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + (top ? 0.003 : -0.003), z];
      m.facets("hatchSeam", [off(a, 0.005), off(b, 0.005), off(b, -0.005), off(a, 0.005), off(b, -0.005), off(a, -0.005)], [e * Math.abs(b[1] - a[1]), top ? Math.abs(b[0] - a[0]) : -Math.abs(b[0] - a[0]), 0]);
    }
    // the lamp unit's black outline round its white rim, the lens's dark ribs
    rule(m, on, "hatchSeam", [inUnit(0, 1), inUnit(0, 0.5), inUnit(0, 0), inUnit(1, -0.005), inUnit(2, 0), inUnit(2, 0.5), inUnit(2, 1), inUnit(1, 1.004), inUnit(0, 1)], 0.014, 0.006);
    rule(m, on, "hatchSeam", [inUnit(1.06, 0.01), inUnit(1.06, 0.5), inUnit(1.06, 0.99)], 0.01, 0.006);
    for (let i = 0; i < 11; i++) rule(m, on, "lensRib", [inUnit(0.12, 0.1 + i * 0.074), inUnit(0.88, 0.1 + i * 0.074)], 0.011, 0.007);
  });
  const quad = (u0: number, u1: number, d0: number, d1: number): Pt[] => [[u0, d0], [u0, d1], [u1, d1], [u1, d0], [u0, d0]];
  // the two brake cocks' flaps ahead of the bogie with their dark grips, the panels' joints and their fasteners
  m.scope("flaps", () => {
    for (const d of [1.55, 2.05]) { rule(m, on, "hatchSeam", quad(uAt(0.945, d), uAt(0.765, d), d, d + 0.17), 0.009, 0.006); rule(m, on, "hatchSeam", [[uAt(0.935, d + 0.085), d + 0.04], [uAt(0.935, d + 0.085), d + 0.13]], 0.026, 0.009); }
    for (const [d, y] of [[1.1, 0.735], [1.38, 0.85], [1.97, 0.85], [2.67, 0.85], [3.1, 0.85], [3.9, 0.85], [4.5, 0.85], [5.2, 0.85], [6.3, 0.85], [6.9, 0.85], [1.4, 0.46], [1.8, 0.47], [2.33, 0.47]] as const) rule(m, on, "hatchSeam", [[uAt(y, d), d - 0.015], [uAt(y, d), d + 0.015]], 0.03, 0.006);
    for (const d of [2.9, 5.81, 7.02]) rule(m, on, "seam", [0.95, 0.88, 0.8, BEAM + 0.004].map((y): Pt => [uAt(y, d), d]), 0.009, 0.006);
  });
  // the coupler's rod out of its dark opening beside the cover's joint, on the train's left
  m.scope("coupler rod", () => {
    const at = (y: number): number => { let [a, b] = [0, 0.4]; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (LOW(c) > y) a = c; else b = c; } return (a + b) / 2; };
    const p = Array.from({ length: 10 }, (_, i): Vec3 => { const a = (i / 10) * 2 * Math.PI, y = 0.735 + Math.sin(a) * 0.045; return [X(at(y)) + e * 0.014, y - 0.006, e * (-0.085 + Math.cos(a) * 0.075)]; }), out: Vec3[] = [];
    for (let i = 1; i + 1 < 10; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets("louvreDark", out, [e, -0.6, 0]);
    m.rod("rodGrey", [X(0.26), 0.745, e * -0.08], [X(0.02), 0.655, e * -0.115], 0.019, 6);
  });
}

/** The yaw damper on the outside of a bogie centred at d, slung under the ledge: its thick pale cylinder toward the front, its rod, the brackets. */
export function yawDamper(m: MeshBuilder, X: At, d: number): void {
  m.scope("outer damper", () => {
    for (const s of [1, -1]) {
      const z = s * 1.3, y = 0.6;
      m.rod("damper", [X(d + 0.72), y, z], [X(d - 0.08), y, z], 0.085, 8);
      m.rod("axleBox", [X(d + 0.76), y, z], [X(d + 0.7), y, z], 0.1, 8);
      m.rod("steel", [X(d - 0.08), y, z], [X(d - 0.7), y, z], 0.045, 6);
      for (const q of [0.78, -0.72]) m.rod("bogieFrame", [X(d + q), 0.8, s * 1.26], [X(d + q), 0.52, s * 1.26], 0.055, 6);
    }
  });
}

/** The jointed wiper: its foot on the grey panel, its arm up the pane, the blade upright beside the centre line. */
function wiper(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.45), p[1] + lift, e * z]; };
  m.scope("wiper", () => {
    m.rod("wiperArm", on(1.25, 0.03, 0.03), on(1.62, 0.09, 0.07), 0.018, 5);
    m.rod("wiperArm", on(1.25, -0.03, 0.03), on(1.62, 0.05, 0.07), 0.014, 5);
    m.rod("wiperArm", on(1.62, 0.07, 0.07), on(2.0, -0.09, 0.04), 0.016, 5);
    m.rod("wiperArm", on(1.55, -0.02, 0.018), on(2.42, -0.12, 0.018), 0.014, 4);
    const f = on(1.25, 0, 0);
    m.prism("wiperArm", ngon(8, 0.085, 0, f[0], 0), f[1] - 0.04, f[1] + 0.035);
  });
}

/** Another railway's nose on this shell (the AVE S-103's, esS103Nose.ts): its paint, the same on both sides, and its marks. */
export interface NoseOwner { readonly fields: () => Field[]; readonly marks: (m: MeshBuilder, X: At) => void }

/** The nose from its tip to the join, X the place of d behind the tip; `ns` with the NS mark and a unit number on the flanks in place of the DB mark; `own` another owner's paint and marks in place of the ICE 3's. */
export function drawIce3Nose(m: MeshBuilder, X: At, ns: string | null = null, own?: NoseOwner): void {
  m.scope("nose", () => {
    const e = Math.sign(X(0) - X(1)), chart = { rows: ROWS, cols: () => COLS, at: hullAt };
    // the letters read forward on the train's right side, back on its left: each side is cut on its own
    m.scope("hull", () => { for (const s of [1, -1]) putSkin(m, X, cutSkin(chart, "white", own ? own.fields() : fieldsOf(s * e > 0)), WAIST, [s]); });
    drawBay(m, X, skirtAt, ROWS, CUT, BAY);
    drawFloor(m, X, skirtAt, [...ROWS.filter((d) => d > 0.9 && d < BAY[0]), BAY[0]]);
    drawFloor(m, X, skirtAt, [BAY[1], JOIN]);
    lip(m, X, LIP, 1, (d) => LOW(d) + 0.03);
    lines(m, X, own === undefined);
    if (own) own.marks(m, X);
    else mark(m, X, ns !== null);
    if (ns !== null) flankNumber(m, X, ns);
    wiper(m, X);
    yawDamper(m, X, NOSE_BOGIE);
  });
}
