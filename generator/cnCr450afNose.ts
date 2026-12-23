// The nose of the CR450AF (CRRC Qingdao Sifang, prototype 0201), from its tip to the joint behind the
// crew door (docs/models/china-units-2.md). Measured with cameras fitted together to five photographs
// of the train (assets/cr-cr450af/SOURCES.md): some seventy points and the edges of the paint and of
// the folds, each followed in two to five of the pictures, agree within about 5 cm. d metres run back
// from the tip, y up from the rail, z out from the centre line; the tables' half widths are the real
// ones, the section narrows them from the real 3.36 m to 3.24 m in the gauge.
//
// The surface is a chart (noseChart.ts) whose columns run along the train's own folds. u round the
// section is 0 the crown, 1 the canopy's edge (the red line), 2 the lamp panel's lower edge, 3 the
// sharp crease under the bright band, 4 and 5 the arrow's upper and lower edge (the lower one runs
// on as the body's widest line), 6 the dark skirt's top, 7 the hem, 8 the centre line below.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, dot, line, NoseChart, shrunk, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The real half width into the model's. */
export const NARROW = 0.964;
/**
 * The cars' section behind the nose. The kit's body ends at 0.96 m (B, A); the sides' foot and the
 * closed skirts under it, down to 0.2 m over the rail, are the model's own (HEM, cnCr450afCar.ts).
 */
export const BODY = { W: 1.62, Y: 1.3, S: 2.95, C: 3.85, lean: 0.973, B: 0.96, A: 1.0, wa: 0.988, wl: 0.985, roofPower: 2.2, arc: 8 } as const;
/** The section [y, half width] from there down to the skirt's edge; its second point is the dark skirt's top. */
export const HEM: readonly Pt[] = [[0.985, 1.599], [0.75, 1.535], [0.45, 1.425], [0.2, 1.21]];
/** Where the nose ends: behind the crew door, ahead of the first window. */
export const JOIN = 9.1;
/** The leading bogie's centre, and its bay behind the closed skirts. */
export const NOSE_BOGIE = 7;
const NOSE_BAY: Pt = [5.2, 8.85];
/** The paint along the sides: the red line, the orange one, the white hairline, the window band. */
export const SIDES = { red: [1.62, 1.73], orange: [1.73, 1.79], white: [1.79, 1.81], band: [1.81, 2.78] } as const;

type Row = readonly [number, number, number];
/** A fold: its height and real half width by d. */
const fold = (t: readonly Row[]): { y: (d: number) => number; z: (d: number) => number } => ({ y: smooth(t.map((r): Pt => [r[0], r[1]])), z: smooth(t.map((r): Pt => [r[0], r[2]])) });
const TIP = 1.05;
const FOLDS = [
  // the crown
  fold([[0, TIP, 0], [0.008, 1.1, 0], [0.03, 1.137, 0], [0.09, 1.183, 0], [0.22, 1.255, 0], [0.4, 1.352, 0], [0.66, 1.482, 0], [1.1, 1.705, 0], [1.57, 1.935, 0], [2.03, 2.145, 0], [2.5, 2.35, 0], [3, 2.56, 0], [3.5, 2.755, 0], [4, 2.96, 0], [4.5, 3.135, 0], [4.95, 3.27, 0], [5.55, 3.42, 0], [6.1, 3.53, 0], [6.7, 3.62, 0], [7.4, 3.71, 0], [8.3, 3.8, 0], [JOIN, BODY.C, 0]]),
  // the canopy's edge, the red line's foot
  fold([[0, TIP, 0], [0.008, 1.09, 0.05], [0.03, 1.12, 0.09], [0.09, 1.155, 0.135], [0.22, 1.21, 0.2], [0.44, 1.31, 0.285], [0.85, 1.475, 0.4], [1.4, 1.61, 0.49], [1.8, 1.72, 0.545], [2.34, 1.89, 0.6], [2.9, 2.075, 0.65], [3.52, 2.29, 0.72], [4.04, 2.475, 0.81], [4.58, 2.67, 0.93], [5.1, 2.845, 1.05], [5.5, 2.96, 1.115], [6.5, 3.15, 1.18], [7.6, 3.32, 1.2], [8.5, 3.44, 1.27], [JOIN, 3.5, 1.35]]),
  // the lamp panel's lower edge
  fold([[0, TIP, 0], [0.008, 1.08, 0.085], [0.03, 1.1, 0.145], [0.09, 1.125, 0.21], [0.22, 1.16, 0.3], [0.44, 1.22, 0.4], [0.85, 1.375, 0.56], [1.4, 1.54, 0.65], [1.7, 1.63, 0.69], [2.06, 1.735, 0.83], [2.5, 1.825, 0.945], [3.17, 1.965, 1.06], [3.96, 2.155, 1.15], [4.75, 2.34, 1.215], [5.54, 2.52, 1.26], [6.53, 2.71, 1.3], [7.42, 2.915, 1.345], [8.3, 3.13, 1.43], [JOIN, 3.3, 1.505]]),
  // the crease under the bright band, running into the window band's top
  fold([[0, TIP, 0], [0.008, 1.065, 0.115], [0.03, 1.07, 0.19], [0.09, 1.08, 0.275], [0.22, 1.09, 0.385], [0.44, 1.12, 0.505], [0.85, 1.21, 0.665], [1.2, 1.275, 0.76], [1.68, 1.415, 0.85], [2.07, 1.545, 0.98], [2.64, 1.75, 1.17], [3, 1.865, 1.27], [3.6, 2.02, 1.37], [4.2, 2.155, 1.43], [5, 2.3, 1.465], [6.1, 2.43, 1.47], [6.8, 2.505, 1.51], [7.6, 2.6, 1.56], [8.3, 2.65, 1.61], [JOIN, 2.67, 1.65]]),
  // the arrow's upper edge, springing from its point 2.07 m back
  fold([[0, TIP, 0], [0.008, 1.048, 0.122], [0.03, 1.045, 0.2], [0.09, 1.04, 0.29], [0.22, 1.035, 0.4], [0.44, 1.03, 0.52], [0.85, 1.05, 0.675], [1.4, 1.08, 0.805], [2.07, 1.1, 0.95], [2.5, 1.23, 1.02], [3, 1.39, 1.11], [3.42, 1.55, 1.2], [3.86, 1.7, 1.285], [4.28, 1.82, 1.345], [4.7, 1.93, 1.4], [5.5, 2.02, 1.47], [6.5, 2.05, 1.55], [8, 1.95, 1.64], [JOIN, 1.9, 1.67]]),
  // its lower edge, on back along the body's widest line
  fold([[0, TIP, 0], [0.008, 1.035, 0.122], [0.03, 1.025, 0.2], [0.09, 1.015, 0.29], [0.22, 1.01, 0.4], [0.44, 1.01, 0.52], [0.85, 1.035, 0.675], [1.4, 1.068, 0.805], [2.07, 1.088, 0.952], [2.6, 1.108, 1.1], [3.35, 1.135, 1.285], [4.2, 1.166, 1.4], [5.15, 1.19, 1.475], [6.25, 1.222, 1.55], [7.4, 1.245, 1.61], [8.4, 1.27, 1.66], [JOIN, BODY.Y, 1.68]]),
  // the dark skirt's top
  fold([[0, TIP, 0], [0.008, 1.02, 0.1], [0.03, 0.995, 0.165], [0.09, 0.95, 0.235], [0.22, 0.89, 0.315], [0.44, 0.83, 0.425], [0.85, 0.8, 0.565], [1.4, 0.785, 0.68], [2.07, 0.77, 0.8], [2.6, 0.76, 0.95], [3.12, 0.755, 1.11], [3.7, 0.755, 1.26], [4.26, 0.755, 1.355], [4.95, 0.75, 1.43], [5.94, 0.75, 1.5], [7, 0.75, 1.55], [8.4, 0.75, 1.585], [JOIN, HEM[1]![0], 1.592]]),
  // the hem: the belly's corner, a step down behind the plough, the skirt's edge
  fold([[0, TIP, 0], [0.008, 1.005, 0.06], [0.03, 0.968, 0.1], [0.09, 0.905, 0.145], [0.22, 0.81, 0.21], [0.44, 0.69, 0.28], [0.85, 0.56, 0.4], [1.4, 0.49, 0.53], [2.07, 0.455, 0.66], [2.9, 0.445, 0.88], [3.1, 0.2, 0.93], [4, 0.2, 1.12], [4.83, 0.2, 1.235], [5.5, 0.2, 1.25], [7, 0.2, 1.255], [JOIN, HEM[3]![0], 1.255]]),
  fold([[0, TIP, 0], [0.008, 1.002, 0], [0.03, 0.962, 0], [0.09, 0.895, 0], [0.22, 0.795, 0], [0.44, 0.675, 0], [0.85, 0.54, 0], [1.4, 0.468, 0], [2.07, 0.44, 0], [2.9, 0.44, 0], [3.1, 0.2, 0], [JOIN, HEM[3]![0], 0]]),
];
const LAST = FOLDS.length - 1;

/** The body's own section at u: every fold of the car's outline stands on one of the chart's columns. */
const ARC_AT = (a: number): Pt => { const q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.max(0, Math.sin(a)) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
const EIGHTH = Math.PI / 16;
const CAR_Y: readonly Pt[] = [[2.75, BODY.S], [3, 2.67], [4, 1.9], [5, BODY.Y], [5.5, HEM[0]![0]], [6, HEM[1]![0]], [6.5, HEM[2]![0]], [7, HEM[3]![0]], [8, HEM[3]![0]]];
const CAR_Z: readonly Pt[] = [[BODY.S, BODY.W * BODY.lean], [BODY.Y, BODY.W], ...HEM].map((p): Pt => [p[0], p[1]]).reverse();
function carAt(u: number): Pt {
  // five of the arc's facets over the canopy's edge, one across the lamp panel, two down to the shoulder
  if (u < 2.75) return ARC_AT(EIGHTH * (u <= 1 ? 8 - 5 * u : u <= 2 ? 4 - u : u <= 2.5 ? 2 - 2 * (u - 2) : 1 - 4 * (u - 2.5)));
  const y = edgeAt(CAR_Y, u);
  return [y, u <= 7 ? edgeAt(CAR_Z, y) : HEM[3]![1] * (8 - u)];
}

/** How round the section between the folds is: 1 on the blunt front, 0 where the folds stand sharp. */
const ROUND: readonly Pt[] = [[0.85, 1], [2, 0.25], [3, 0]];
/** The canopy's bow over its edge. */
const BOW = 2.1;

/** The hull drawn over its folds. */
function hull(u: number, d: number): Pt {
  const i = Math.min(LAST - 1, Math.floor(u)), t = u - i;
  const at = (k: number): Pt => { const f = FOLDS[Math.abs(k)]!, z = f.z(d); return [f.y(d), k < 0 ? -z : z]; };
  const [p, q] = [at(i), at(i + 1)];
  let y = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
  const r = edgeAt(ROUND, d);
  if (i === 0) {
    const b: Pt = [q[0] + (p[0] - q[0]) * (1 - t ** BOW), q[1] * t];
    y = b[0]; z = b[1];
  } else if (r > 0) {
    const [a, b]: [Pt, Pt] = [at(i - 1), i + 2 > LAST ? [q[0], -p[1]] : at(i + 2)], t2 = t * t, t3 = t2 * t;
    const c = (k: 0 | 1): number => 0.5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - b[k]) * t2 + (3 * p[k] - a[k] - 3 * q[k] + b[k]) * t3);
    y += (c(0) - y) * r; z += (c(1) - z) * r;
  }
  return [y, Math.max(0, z * NARROW)];
}
/** The surface at (u, d): the height and the half width; over the crew door it settles into the car's own outline. */
function section(u: number, d: number): Pt {
  const p = hull(u, d), s = Math.max(0, Math.min(1, (d - 6) / (JOIN - 6))), k = s * s * (3 - 2 * s);
  if (k === 0) return p;
  const [end, car] = [hull(u, JOIN), carAt(u)];
  return [p[0] + (car[0] - end[0]) * k, Math.max(0, p[1] + (car[1] - end[1]) * k)];
}

const ROWS: readonly number[] = [0, 0.008, 0.03, 0.09, 0.2, 0.36, 0.56, 0.8, 1.1, 1.45, 1.75, 2.07, 2.5, 2.95, 3.1, 3.55, 4.1, 4.7, 5.35, 6.05, 6.8, 7.6, 8.35, JOIN];
const COLS: readonly number[] = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.5, 2, 2.5, 2.75, 3, 4, 5, 5.5, 6, 6.5, 7, 8];
/** A height inside the nose at d. */
const core = (d: number): number => FOLDS[5]!.y(d);
export const CHART = new NoseChart({ section, uMax: LAST, rows: ROWS, cols: COLS, core });

// ---------------------------------------------------------------------------
// the paint. Over the panel's lower edge the outlines are places [u, d] in the chart, read off the
// photographs by casting their pixels on this surface; on the sides [d, y].

/** The canopy's front edge over the coupler cover, and the red line's upper edge from there to where it runs out over the crew door. */
const CANOPY: readonly Pt[] = [[0, 0.77], [0.3, 0.785], [0.6, 0.84], [0.82, 1.0], [0.93, 1.2], [0.975, 1.4], [0.9, 1.95], [0.885, 2.6], [0.89, 3.7], [0.895, 5], [0.9, 6.8], [0.92, 7.8], [0.95, 8.7], [0.95, JOIN]];
/** The red line's foot, and the lamp panel's upper edge a white hairline under it. */
const RED_LOW: readonly Pt[] = [[0.975, 1.4], [0.95, 1.95], [0.945, 2.6], [0.945, 3.7], [0.945, 5], [0.945, 6.8], [0.95, 7.8], [0.95, 8.7], [0.95, JOIN]];
const PANEL_TOP: readonly Pt[] = [[1.6, 1.62], [1.2, 1.8], [1.07, 2.1], [1.02, 2.8], [1, 4], [1, 5.4], [1.01, 7], [1.03, JOIN]];
const PANEL_LOW: readonly Pt[] = [[1.6, 1.62], [1.93, 1.86], [2, 2.4], [1.95, 3], [1.92, 4], [1.94, 5], [1.96, 6.5], [2, 7.6], [2.05, 8.35], [2.14, JOIN]];
/** The windscreen: its lower edge from the centre round the corner, its rear end, its upper edge. */
const SCREEN: readonly Pt[] = [[0, 2.24], [0.25, 2.27], [0.5, 2.43], [0.66, 2.69], [0.76, 2.97], [0.795, 3.3], [0.8, 3.65], [0.79, 3.98], [0.782, 4.35], [0.765, 4.72], [0.7, 4.87], [0.54, 4.93], [0.3, 4.96], [0, 4.97]];
/** The headlamp in the panel: a long triangle from its point at the front to two corners at the rear. */
const LAMP_TOP: readonly Pt[] = [[1.76, 2.17], [1.41, 2.56], [1.33, 2.93], [1.25, 3.32], [1.21, 3.72], [1.2, 4.02], [1.28, 4.25]];
const LAMP_LOW: readonly Pt[] = [[1.76, 2.17], [1.87, 2.48], [1.9, 2.8], [1.9, 3.15], [1.89, 3.52], [1.88, 3.95], [1.87, 4.29], [1.85, 4.62]];
/** The dark window behind the lamp and the louvred one behind that. */
const UPPER: readonly Pt[] = [[1.24, 4.64], [1.19, 4.92], [1.18, 5.27], [1.2, 5.68], [1.22, 6.04], [1.28, 6.13], [1.58, 6.02], [1.84, 5.86], [1.92, 5.5], [1.89, 5.17], [1.62, 4.88]];
const GRILLE: readonly Pt[] = [[1.29, 7.26], [1.22, 6.95], [1.27, 6.58], [1.35, 6.32], [1.46, 6.23], [1.86, 6.22], [1.85, 6.5], [1.77, 6.88], [1.63, 7.09], [1.42, 7.22]];
/** The marker lamps' window on the crown behind the windscreen, half of it. */
const CROWN_LAMP: readonly Pt[] = [[0, 5.2], [0.22, 5.22], [0.36, 5.36], [0.41, 5.55], [0.38, 5.97], [0.29, 6.58], [0, 6.66]];
/** The closed coupler cover's seam from the middle of its top to the middle of its foot. */
const COVER: readonly Pt[] = [[0, 0.6], [0.65, 0.63], [1.3, 0.69], [2, 0.765], [2.86, 0.855], [3.5, 0.87], [4.5, 0.87], [5.5, 0.845], [6.3, 0.775], [6.7, 0.66], [7.2, 0.605], [8, 0.6]];

/** The red chevron: from its point 4.2 m back up to the window band's top corner, thinning along it to the crew door. */
const CHEVRON: readonly Pt[] = [[4.2, 1.46], [6.08, 2.35], [6.73, 2.458], [7.52, 2.567], [8.5, 2.65], [JOIN, 2.705]];
const RED_FOOT: readonly Pt[] = [[4.2, 1.46], [4.95, 1.507], [5.94, 1.545], [6.93, 1.58], [8.4, 1.61], [JOIN, SIDES.red[0]]];
/** The window band inside it: its leaning front and its top; the lines under it start on the same slant. */
const BAND_TOP: readonly Pt[] = [[5.57, SIDES.band[0]], [6.4, 2.29], [6.95, 2.42], [7.6, 2.54], [8.5, 2.64], [JOIN, 2.705]];
const level = (d: number, y: number): Pt[] => [[d, y], [JOIN, y]];
/** The cab side window, a trapezoid pointing down and forward: its upper and its lower edge. */
const CAB_TOP: readonly Pt[] = [[6.3, 2.2], [6.36, 2.26], [6.75, 2.365], [7.36, 2.375], [7.44, 2.33]];
const CAB_LOW: readonly Pt[] = [[6.3, 2.2], [6.36, 2.12], [6.7, 1.885], [6.78, 1.86], [7.16, 1.86], [7.24, 1.9], [7.44, 2.33]];
/** The dark skirt's raked front edge. */
const NIB: readonly Pt[] = [[4.26, 0.75], [4.55, 0.565], [4.85, 0.377], [5.13, 0.2]];
/** The crew door [d, y]: its front edge leaning back over the band, rounded over the rear corner. */
const DOOR: readonly Pt[] = [[7.72, 1.36], [7.72, 1.6], [7.72, 2], [7.72, 2.35], [7.735, 2.65], [7.77, 2.86], [7.83, 2.945], [7.98, 2.99], [8.14, 2.985], [8.25, 2.92], [8.31, 2.75], [8.33, 2.4], [8.33, 2], [8.33, 1.6], [8.33, 1.36], [8.27, 1.29], [7.78, 1.29], [7.72, 1.36]];

const HOLE = "hole";
const zero = (p: Pt): Pt => [0, p[1]];
/** A ring's pieces about its middle. */
const fan = (ring: readonly Pt[]): Pt[][] => { const [c] = shrunk(ring, 0) as [Pt]; return ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]); };
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** The flanks that lie in shade behind the coupler cover: under the crease down to the arrow, and the undercut face below the arrow, up to where the hull stands upright again. */
function shade(): Pt[][] {
  const front = COVER.filter((p) => p[0] >= 5.5);
  return [
    [[3, 0.857], [5, 0.86], [5, 2.07], [4, 2.07], [3, 2.07]], [[3, 2.07], [4, 2.07], [4, 4.2], [3, 5.9]],
    ...between([[5, 0.86], ...front], [[5, 3.35], [6, 3.97], [6.5, 4.45], [7, 4.83], [8, 4.83]]),
  ];
}

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): PaintField[] {
  const [a, b] = NOSE_BAY;
  // the lamp: its lens inside a silver line, a white and a red strip along the upper edge, three projectors along the lower
  const lampRing = [...curve(LAMP_TOP), ...curve(LAMP_LOW).slice(1).reverse()], n = 9;
  const along = (t: readonly Pt[], k: number): Pt => { const d = t[0]![1] + (t[t.length - 1]![1] - t[0]![1]) * k; return [edgeAt(t.map((p): Pt => [p[1], p[0]]), d), d]; };
  const [hi, lo] = [Array.from({ length: n }, (_, i) => along(LAMP_TOP, 0.16 + (0.76 * i) / (n - 1))), Array.from({ length: n }, (_, i) => { const p = along(LAMP_TOP, 0.16 + (0.76 * i) / (n - 1)); return along(LAMP_LOW, (p[1] - LAMP_LOW[0]![1]) / (LAMP_LOW[LAMP_LOW.length - 1]![1] - LAMP_LOW[0]![1])); })];
  const bar = (k0: number, k1: number): Pt[][] => between(hi.map((p, i) => mix(p, lo[i]!, k0)), hi.map((p, i) => mix(p, lo[i]!, k1)));
  const eye = (u: number, d: number, r: number): Pt[] => Array.from({ length: 10 }, (_, i): Pt => { const w = (i / 10) * 2 * Math.PI; return [u + r * 1.5 * Math.sin(w), d + r * (1.9 * Math.cos(w) + 0.9 * Math.sin(w))]; });
  const eyes: readonly Pt[] = [[1.68, 4.1], [1.68, 3.66], [1.69, 3.24]];
  const screen = curve(SCREEN), rim = curve(SCREEN.map(([u, d]): Pt => [u * 1.075, 3.6 + (d - 3.6) * 1.055]));
  const lamp = curve(CROWN_LAMP), lampRim = CROWN_LAMP.map(([u, d]): Pt => [u * 1.08, 5.93 + (d - 5.93) * 1.04]);
  const [upper, grille] = [curve([...UPPER, UPPER[0]!]).slice(0, -1), curve([...GRILLE, GRILLE[0]!]).slice(0, -1)];
  // the louvred window's level slats, from its front edge to its rear one
  const slats = [1.4, 1.5, 1.6, 1.7, 1.79].map((u): Pt[] => { const back = 7.2 - (u - 1.4) * 1.05; return [[u - 0.02, 6.33], [u + 0.02, 6.33], [u - 0.03, back - 0.03], [u - 0.07, back]]; });
  const canopy = curve(CANOPY), redLow = curve(RED_LOW), [panelTop, panelLow] = [curve(PANEL_TOP), curve(PANEL_LOW)];
  const cabRing = (k: number): Pt[][] => { const at = (t: readonly Pt[]): Pt[] => t.map(([d, y]): Pt => [6.87 + (d - 6.87) * k, 2.12 + (y - 2.12) * k]); return strip(CHART.side(at(CAB_TOP), at(CAB_LOW)), CHART.side(at(CAB_LOW), at(CAB_TOP))); };
  const nib = NIB.map((p) => CHART.ofSide(p));
  const tail = canopy.filter((p) => p[1] >= 1.4);
  return [
    { mat: HOLE, parts: [[[7, a], [8, a], [8, b], [7, b]]] },
    { mat: "slot", parts: line(DOOR.map((p) => CHART.ofSide(p)), 0.02, 0.75) },
    { mat: "lampTail", parts: bar(0.26, 0.32) },
    { mat: "lampHead", parts: [...bar(0.08, 0.16), ...eyes.map(([u, d]) => eye(u, d, 0.036))] },
    { mat: "lampBed", parts: eyes.map(([u, d]) => eye(u, d, 0.066)) },
    { mat: "lampLens", parts: fan(shrunk(lampRing, 0.965)) },
    { mat: "frameSilver", parts: fan(lampRing) },
    { mat: "cabGlass", parts: fan(shrunk(upper, 0.955)) },
    { mat: "paneRim", parts: fan(upper) },
    { mat: "slat", parts: slats },
    { mat: "grille", parts: fan(shrunk(grille, 0.9)) },
    { mat: "frameSilver", parts: fan(grille) },
    { mat: "screenGlass", parts: between(screen, screen.map(zero)) },
    { mat: "screenRim", parts: between(rim, rim.map(zero)) },
    { mat: "crownLamp", parts: between(lamp, lamp.map(zero)) },
    { mat: "paneRim", parts: between(lampRim, lampRim.map(zero)) },
    { mat: "seam", parts: line(COVER, 0.018, 0.5) },
    { mat: "canopy", parts: between(canopy, canopy.map(zero)) },
    { mat: "red", parts: strip(tail, redLow) },
    { mat: "canopy", parts: strip(panelTop, panelLow) },
    { mat: "cabGlass", parts: cabRing(0.95) },
    { mat: "paneRim", parts: cabRing(1) },
    { mat: "band", parts: strip(CHART.side(BAND_TOP), CHART.side(level(BAND_TOP[0]![0], SIDES.band[0]))) },
    { mat: "white", parts: strip(CHART.side(level(5.56, SIDES.white[1])), CHART.side(level(5.56, SIDES.white[0]))) },
    { mat: "orange", parts: strip(CHART.side(level(5.51, SIDES.orange[1])), CHART.side(level(5.51, SIDES.orange[0]))) },
    { mat: "red", parts: strip(CHART.side(CHEVRON, RED_FOOT), CHART.side(RED_FOOT, CHEVRON)) },
    { mat: "skirtG", parts: [[[7, NIB[3]![0]], [8, NIB[3]![0]], [8, JOIN], [7, JOIN]], ...strip(CHART.side(level(NIB[0]![0], 0.75)), nib.concat([[7, JOIN]]))] },
    { mat: "silverShade", parts: shade() },
  ];
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The leading bogie's bay behind the whole skirts: their inner faces, a ceiling, an end wall each way. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, us: readonly number[] = [5.5, 6, 6.5, 7];
  const rows = [NOSE_BAY[0], ...ROWS.filter((d) => d > NOSE_BAY[0] && d < NOSE_BAY[1]), NOSE_BAY[1]];
  const at = (u: number, d: number, s: number, t: number): Vec3 => { const [, y, z] = CHART.point(u, d); return [X(d), y, s * (z - t)]; };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      quad(at(5.5, a, 1, T), at(5.5, b, 1, T), at(5.5, b, -1, T), at(5.5, a, -1, T), [0, -1, 0]);
      for (const s of [1, -1]) {
        for (let k = 0; k + 1 < us.length; k++) quad(at(us[k]!, a, s, T), at(us[k]!, b, s, T), at(us[k + 1]!, b, s, T), at(us[k + 1]!, a, s, T), [0, 0, -s]);
        quad(at(7, a, s, T), at(7, b, s, T), at(7, b, s, 0), at(7, a, s, 0), [0, -1, 0]);
      }
    }
    for (const [d, w] of [[NOSE_BAY[0], -1], [NOSE_BAY[1], 1]] as const) for (let k = 0; k + 1 < us.length; k++) quad(at(us[k]!, d, 1, T), at(us[k]!, d, -1, T), at(us[k + 1]!, d, -1, T), at(us[k + 1]!, d, 1, T), [w * e, 0, 0]);
  });
}

/** The silver snowplough under the chin: a shallow vee low over the rail, its cheeks running back flush into the skirts' step. [d, z] of its lip. */
const LIP: readonly Pt[] = [[1.82, 0], [1.96, 0.26], [2.17, 0.47], [2.47, 0.735], [2.6, 0.79], [3.11, 0.9]];
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), n = LIP.length, [low, high] = [0.155, 0.415];
  // the face leans back to its top; behind that a dark neck up into the belly
  const back: readonly number[] = [0.22, 0.22, 0.22, 0.22, 0.16, 0], neck: readonly number[] = [0.34, 0.34, 0.32, 0.3, 0.2, 0];
  const inward = (k: number, t: number): number => LIP[k]![1] * (1 - t);
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const row = (k: number): Vec3[] => {
        const [d] = LIP[k]!, [dn, zn] = [d + neck[k]!, inward(k, k === n - 1 ? 0.03 : 0.12)];
        return [[X(d), low, s * LIP[k]![1]], [X(d + back[k]!), high, s * inward(k, 0.02)], [X(dn), high + 0.003, s * zn], [X(dn), CHART.belowY(Math.min(dn, 2.88), zn) + 0.03, s * zn]];
      };
      const [p, q] = [row(i), row(i + 1)];
      for (let j = 0; j < 3; j++) {
        const [a, b, c, d] = [p[j]!, q[j]!, q[j + 1]!, p[j + 1]!], v = cross(sub(b, a), sub(d, a)), l = Math.hypot(v[0], v[1], v[2]);
        if (l < 1e-7) continue;
        const k = (j === 1 ? v[1] : dot(v, [e * 0.8, 0, s])) < 0 ? -1 : 1;
        m.facets(j < 2 ? "plough" : "under", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
      }
      const [a, b] = [p[0]!, q[0]!];
      m.facets("under", i ? [a, b, [b[0], low, 0], a, [b[0], low, 0], [a[0], low, 0]] : [a, b, [b[0], low, 0]], [0, -1, 0]);
    }
    // its back edge, a little under the skirts' floor
    const [d, z] = LIP[n - 1]!;
    m.facets("under", [[X(d), low, z], [X(d), low, -z], [X(d), 0.21, -z], [X(d), low, z], [X(d), 0.21, -z], [X(d), 0.21, z]], [-e, 0, 0]);
    // two bolts on each half
    for (const s of [1, -1]) for (const [d, z] of [[2.335, 0.525], [2.475, 0.655]] as Pt[]) {
      const v: Vec3 = [e * 0.6, 0.45, s * 0.66], c: Vec3 = [X(d), 0.27, s * z];
      m.rod("slot", [c[0] - v[0] * 0.02, c[1] - v[1] * 0.02, c[2] - v[2] * 0.02], [c[0] + v[0] * 0.012, c[1] + v[1] * 0.012, c[2] + v[2] * 0.012], 0.022, 6);
    }
  });
}

function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  const topDecal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([z, d]) => onTop(z, d, proud)), [e * 0.5, 1, 0]);
  /** A place [d, y] on side s, also a little behind the join. */
  const onSide = ([d, y]: Pt, s: number, proud: number): Vec3 => { const k = Math.min(d, JOIN), q = CHART.ofSide([k, y]), p = CHART.off(X, q[0], k, s, proud); return [p[0] + X(d) - X(k), p[1], p[2]]; };
  /** A band [d, y] between two lines of as many points on side s. */
  const ribbon = (mat: string, s: number, a: readonly Pt[], b: readonly Pt[], proud: number): void => {
    const tris: Vec3[] = [];
    for (let i = 0; i + 1 < a.length; i++) { const [p, q, r, t] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!].map((x) => onSide(x, s, proud)) as [Vec3, Vec3, Vec3, Vec3]; tris.push(p, q, r, p, r, t); }
    m.facets(mat, tris, [0, 0, s]);
  };
  const rect = (mat: string, s: number, d0: number, d1: number, y0: number, y1: number, proud = 0.005): void => ribbon(mat, s, [[d0, y0], [d1, y0]], [[d0, y1], [d1, y1]], proud);
  // the railway's emblem in gold on the canopy: the open ring, the rail's head, web and foot in it
  m.scope("emblem", () => {
    const [d0, a, b, t] = [1.2, 0.185, 0.16, 0.036], ring: Pt[] = [], n = 18;
    const at = (r: number, i: number): Pt => { const w = -0.62 + (i / n) * (Math.PI + 1.24); return [(a - r) * Math.cos(w), d0 + (b - r) * Math.sin(w)]; };
    for (let i = 0; i < n; i++) ring.push(at(0, i), at(t, i), at(t, i + 1), at(0, i), at(t, i + 1), at(0, i + 1));
    const bar = (hw: number, a0: number, a1: number, k: number): void => { for (let i = -k; i < k; i++) { const [p, q] = [(hw * i) / k, (hw * (i + 1)) / k]; ring.push([p, a0], [q, a0], [q, a1], [p, a0], [q, a1], [p, a1]); } };
    bar(0.078, d0 + 0.015, d0 + 0.05, 2);
    bar(0.022, d0 - 0.13, d0 + 0.015, 1);
    bar(0.13, d0 - 0.175, d0 - 0.13, 3);
    topDecal("gold", ring, 0.006);
  });
  // the cover's halves meet on the centre line, over its top, down the front and under it to the camera
  m.scope("cover joint", () => {
    const run: Vec3[] = [], w = 0.005;
    const lines: ReadonlyArray<readonly [number, readonly number[]]> = [[0, [0.6, 0.56, 0.36, 0.2, 0.09, 0.03, 0.008]], [8, [0, 0.008, 0.03, 0.09, 0.2, 0.36, 0.56, 0.6]]];
    for (const [u, ds] of lines) for (const d of ds) { const p = CHART.point(u, d); run.push([X(p[0]) + e * 0.004, p[1] + (u ? -0.003 : 0.003), 0]); }
    for (let i = 0; i + 1 < run.length; i++) {
      const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
      m.facets("seam", [a, b, c, a, c, d], [e, i < 6 ? 0.5 : -0.5, 0]);
    }
    const y = CHART.point(8, 0.92)[1];
    m.rod("seam", [X(0.92), y + 0.02, 0], [X(0.92), y - 0.022, 0], 0.026, 8);
  });
  // the wiper: twin arms from one thick post at the screen's foot, folded together up the glass
  m.scope("wiper", () => {
    m.prism("wiperArm", ngon(8, 0.06, 0, X(2.2), 0), CHART.point(0, 2.2)[1] - 0.03, CHART.point(0, 2.2)[1] + 0.09);
    for (const z of [0.05, -0.05]) m.rod("wiperArm", onTop(z, 2.2, 0.08), onTop(-0.2 + z, 3.42, 0.075), 0.017, 5);
    m.rod("wiperArm", onTop(-0.15, 3.42, 0.075), onTop(-0.25, 3.42, 0.075), 0.02, 5);
    m.rod("wiperArm", onTop(-0.2, 3.42, 0.075), onTop(-0.2, 3.2, 0.025), 0.016, 5);
    const run: readonly Pt[] = [[-0.09, 2.5], [-0.13, 2.85], [-0.18, 3.2], [-0.25, 3.6], [-0.33, 4.0]];
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], 0.026), onTop(run[i + 1]![0], run[i + 1]![1], 0.026), 0.02, 4);
  });
  // what lights and looks out through the crown's window
  m.scope("marker lamps", () => {
    for (const s of [1, -1]) for (const [d, r] of [[6.25, 0.05], [6.42, 0.05], [5.5, 0.035]] as Pt[]) {
      const disc: Pt[] = [], c: Pt = [s * (d > 6 ? 0.12 + (d - 6.25) * 0.2 : 0.24), d];
      for (let i = 0; i < 8; i++) { const w = (k: number): Pt => [c[0] + r * Math.cos((k * Math.PI) / 4), c[1] + r * Math.sin((k * Math.PI) / 4)]; disc.push(c, w(i), w(i + 1)); }
      topDecal(d > 6 ? "lampHead" : "lampBed", disc, 0.006);
    }
  });
  // the running number runs on over the join
  m.scope("running number", () => {
    const [d0, w, h] = [8.64, 1.08, 0.13], pts = strokeText(number, 0, 0, h, 0.073, 0.0187, false, 0.021);
    for (const s of [1, -1]) {
      const run = s * e < 0;
      m.facets("lettering", pts.map(([u, v]): Vec3 => onSide([run ? d0 + u : d0 + w - u, 1.335 + v], s, 0.006)), [0, 0, s]);
    }
  });
  for (const s of [1, -1]) m.scope("crew door", () => {
    ribbon("slot", s, [[7.62, 2.99], [7.95, 3.07], [8.36, 3.09]], [[7.62, 3.02], [7.95, 3.1], [8.36, 3.12]], 0.02);
    // its tall oval window, half over the band
    const oval = (k: number): [Pt[], Pt[]] => { const at = (q: number): Pt[] => [-1, -0.88, -0.6, 0, 0.6, 0.88, 1].map((v): Pt => [8.0 + q * (0.09 * k) * Math.sqrt(1 - v * v), 2.52 + v * 0.215 * (0.75 + 0.25 * k)]); return [at(-1), at(1)]; };
    const [o, i] = [oval(1.25), oval(0.95)];
    ribbon("paneRim", s, o[0], o[1], 0.006);
    ribbon("cabGlass", s, i[0], i[1], 0.01);
    // the lock and the foothold under it
    rect("slot", s, 7.9, 8.02, 1.1, 1.18);
    rect("slot", s, 8.1, 8.14, 1.08, 1.2);
  });
  // the hatch on the flank under the chevron, the yellow marks along the skirt
  m.scope("side marks", () => {
    for (const s of [1, -1]) {
      for (const [d0, d1, y0, y1] of [[4.6, 5.08, 1.028, 1.04], [4.6, 5.08, 0.79, 0.802], [4.6, 4.612, 0.802, 1.028], [5.068, 5.08, 0.802, 1.028], [4.7, 4.98, 0.9, 0.925], [4.76, 4.92, 0.86, 0.878]] as const) rect("seam", s, d0, d1, y0, y1);
      for (const d of [5.62, 6.87, 8.17]) rect("markYellow", s, d, d + 0.12, 0.42, 0.45);
      for (const d of [6.0, 7.5]) rect("markYellow", s, d, d + 0.12, 0.69, 0.715);
      rect("seam", s, NIB[0]![0] + 0.12, JOIN, 0.752, 0.764, 0.003);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip; `number` on both sides behind the crew door. */
export function drawCr450afNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "silver", HOLE));
    bay(m, X);
    plough(m, X);
    details(m, X, number);
  });
}
