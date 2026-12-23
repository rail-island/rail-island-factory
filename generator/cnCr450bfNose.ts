// The nose of the CR450BF (CRRC Changchun's prototype CR450BF-0501), from its tip to the joint with
// the car's own section behind the crew door (docs/models/china-units-2.md). Measured with cameras
// fitted to four photographs (assets/cr-cr450bf/SOURCES.md) and curves followed in two of them, one
// from each bridge view, its real 3.36 m narrowed to 3.24 m in the gauge.
//
// The surface is a chart: d metres behind the tip and u round the section - 0 the crown, 1 the
// shoulder, 2 the widest height, 3 the skirt's edge, 4 the centre line below. The paint is a list of
// convex fields in that chart cut into the skin's own triangles, so no paint lies on paint; the
// skin's columns follow the canopy's edge, where the windscreen's bubble stands proud of the silver.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";

type At = (d: number) => number;

/**
 * The cars' section behind the nose. The kit's body ends at the ledge 0.97 m up (B, A); the deep
 * skirts under it, down to 0.22 m over the rail, are the model's own (HEM, cnCr450bfCar.ts).
 */
export const BODY = { W: 1.62, Y: 1.5, S: 3.0, C: 3.85, lean: 0.975, B: 0.96, A: 1.0, wa: 0.995, wl: 0.98, roofPower: 2.15, arc: 8 } as const;
/** The skirt's section [y, half width] from the ledge down to its edge. */
export const HEM: readonly Pt[] = [[0.985, 1.612], [0.55, 1.545], [0.3, 1.37], [0.22, 1.3]];
/** Where the nose ends: behind the crew door, ahead of the first window. */
export const JOIN = 9.75;
/** The leading bogie's bay under the nose, and its centre (d). */
const NOSE_BAY: Pt = [5.1, 8.9];
export const NOSE_BOGIE = 7.0;

/** A smooth (monotone cubic) curve through a table [x, v], held past its ends. */
function smooth(t: readonly Pt[]): (x: number) => number {
  const n = t.length, xs = t.map((p) => p[0]), vs = t.map((p) => p[1]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const [a, b] = [dl[i - 1]!, dl[i]!];
    if (a * b <= 0) return 0;
    const [h0, h1] = [xs[i]! - xs[i - 1]!, xs[i + 1]! - xs[i]!];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return (x) => {
    if (x <= xs[0]!) return vs[0]!;
    if (x >= xs[n - 1]!) return vs[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i]! + (s3 - 2 * s2 + s) * h * m[i]! + (3 * s2 - 2 * s3) * vs[i + 1]! + (s3 - s2) * h * m[i + 1]!;
  };
}

/** The tip's height, and by d: the top line (steeper again up the windscreen 3 m back), the bottom line, the half width. */
const TIP = 0.99;
const TOP = smooth([[0, TIP], [0.012, 1.05], [0.04, 1.1], [0.12, 1.18], [0.3, 1.285], [0.7, 1.468], [1.2, 1.672], [2, 1.955], [3, 2.25], [4, 2.57], [5, 2.91], [6, 3.23], [7, 3.49], [8, 3.67], [9, 3.8], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, TIP], [0.012, 0.927], [0.04, 0.875], [0.12, 0.785], [0.3, 0.665], [0.7, 0.5], [1.2, 0.375], [2, 0.265], [3, 0.22], [JOIN, 0.22]]);
const HALF = smooth([[0, 0], [0.012, 0.09], [0.04, 0.165], [0.12, 0.285], [0.3, 0.46], [0.7, 0.7], [1.2, 0.88], [2, 1.065], [3, 1.225], [4, 1.37], [5, 1.495], [6, 1.576], [7, 1.614], [8, BODY.W], [JOIN, BODY.W]]);
/** The widest height and the shoulder over it. */
const WAIST = smooth([[0, TIP], [0.3, 1.03], [0.8, 1.13], [1.2, 1.18], [2, 1.22], [3, 1.27], [5, 1.3], [7, 1.36], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.3, 1.06], [0.8, 1.2], [1.2, 1.28], [2, 1.42], [3, 1.58], [4, 1.74], [5, 1.95], [6, 2.2], [7, 2.45], [8, 2.65], [9, 2.86], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder (sharper at the cover, whose chine runs on into the dark band) and below the waist. */
const CREST: readonly Pt[] = [[0, 2], [0.3, 1.65], [1.3, 1.65], [3, BODY.roofPower], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[0, 2], [1.2, 2.1], [3, 3.2], [6, 4.6], [JOIN, 5]];
const LEAN: readonly Pt[] = [[0, 1], [1.2, 0.98], [JOIN, BODY.lean]];
/** Below the waist: the share of the quarter turn at u, and the body's own section [y, half width] there. */
const TURN: readonly Pt[] = [[2, 0], [2.3, 0.2], [2.6, 0.45], [2.85, 0.68], [3, 0.8], [4, 1]];
const FOOT_Y: readonly Pt[] = [[2, BODY.Y], [2.3, HEM[0]![0]], [2.6, HEM[1]![0]], [2.85, HEM[2]![0]], [3, HEM[3]![0]], [4, HEM[3]![0]]];
const FOOT_Z: readonly Pt[] = [[2, BODY.W], [2.3, HEM[0]![1]], [2.6, HEM[1]![1]], [2.85, HEM[2]![1]], [3, HEM[3]![1]], [4, 0]];

/** The canopy's edge (u by d) as the skin's column: 1.46 m up at its point, 3.3 m at 8 m back, closing over the crown behind the join. */
const EDGE = smooth([[0, 0.3], [1.1, 0.3], [1.49, 0.37], [2.13, 0.43], [2.76, 0.475], [3.71, 0.51], [5, 0.545], [6, 0.575], [7.05, 0.59], [8, 0.575], [8.9, 0.545], [JOIN, 0.5]]);
/** How far the canopy's glass stands proud of the silver behind the windscreen's foot. */
const BUBBLE: readonly Pt[] = [[2.9, 0], [3.6, 0.022], [5, 0.032], [7.6, 0.032], [9.2, 0]];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = edgeAt(LEAN, d), q = 2 / edgeAt(CREST, d);
  if (u <= 1) {
    const a = u * Math.PI / 2, c = Math.max(0, Math.cos(a)), s = Math.sin(a), y0 = SHOULDER(d);
    const edge = EDGE(d), k = u < edge ? edgeAt(BUBBLE, d) * Math.min(1, (edge - u) / (0.25 * edge)) : 0;
    return [y0 + (TOP(d) - y0) * c ** q + k * c, w * lean * s ** q + k * s];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const a = edgeAt(TURN, u) * Math.PI / 2, n = 2 / edgeAt(BELLY, d), y = WAIST(d);
  const p: Pt = [y - (y - BOTTOM(d)) * Math.sin(a) ** n, w * Math.max(0, Math.cos(a)) ** n];
  const t = Math.max(0, Math.min(1, (d - 4.5) / (JOIN - 0.6 - 4.5))), k = t * t * (3 - 2 * t);
  return [p[0] + (edgeAt(FOOT_Y, u) - p[0]) * k, p[1] + (edgeAt(FOOT_Z, u) - p[1]) * k];
}
function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

/** u where the surface d back stands at height y (it falls all the way round). */
function uAtY(d: number, y: number): number {
  let [a, b] = [0, 4];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (section(m, d)[0] > y) a = m; else b = m; }
  return (a + b) / 2;
}
/** u over the shoulder where the surface d back stands z from the centre. */
function uAtZ(d: number, z: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (section(m, d)[1] < z) a = m; else b = m; }
  return (a + b) / 2;
}
/** The chart place [u, d] of a point of the front seen from ahead: z across, height y. */
function ofFront(z: number, y: number): Pt {
  let [a, b] = [0.02, 4];
  for (let i = 0; i < 24; i++) {
    const m = (a + b) / 2;
    if (y > TOP(m) || y < BOTTOM(m) || section(uAtY(m, y), m)[1] < z) a = m; else b = m;
  }
  return [uAtY((a + b) / 2, y), (a + b) / 2];
}
/** The height of the skin's flat facets at (u, d), between its rows and columns. */
function skinY(u: number, d: number): number {
  let i = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  const at = (row: number): number => {
    let j = 0;
    while (j + 2 < COLS && column(row, j + 1) < u) j++;
    const [a, b] = [column(row, j), column(row, j + 1)], y = section(a, row)[0];
    return y + ((section(b, row)[0] - y) * (u - a)) / (b - a);
  };
  const [a, b] = [ROWS[i]!, ROWS[i + 1]!], y = at(a);
  return y + ((at(b) - y) * (d - a)) / (b - a);
}
/** The chart places of points [d, y] on the flat facets, so a straight line stays straight. */
const sides = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => {
  let [a, b] = [0, 4];
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (skinY(m, d) > y) a = m; else b = m; }
  return [(a + b) / 2, d];
});

// ---------------------------------------------------------------------------
// the paint's outlines

/** Points between the given ones on a smooth curve through them. */
function curve(pts: readonly Pt[], n = 2): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, a, b, q] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (j: 0 | 1): number => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
/** `n` points evenly along a line. */
function spread(pts: readonly Pt[], n: number): Pt[] {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const all = len[len.length - 1]!, out: Pt[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = (all * i) / (n - 1);
    while (j + 2 < pts.length && len[j + 1]! < s) j++;
    const k = Math.min(1, Math.max(0, (s - len[j]!) / (len[j + 1]! - len[j]! || 1))), [a, b] = [pts[j]!, pts[j + 1]!];
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }
  return out;
}
/** The area between two lines, as triangles. */
function between(a: readonly Pt[], b: readonly Pt[]): Pt[][] {
  const n = Math.max(a.length, b.length), [p, q] = [a.length === n ? a : spread(a, n), b.length === n ? b : spread(b, n)];
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < n; i++) out.push([p[i]!, p[i + 1]!, q[i + 1]!], [p[i]!, q[i + 1]!, q[i]!]);
  return out;
}
/** A line of width w metres: across, a chart's u spans about `k` metres. */
function line(pts: readonly Pt[], w: number, k = 1.6): Pt[][] {
  const off = (i: number, s: number): Pt => {
    const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!], [du, dd] = [(q[0] - p[0]) * k, q[1] - p[1]], l = Math.hypot(du, dd) || 1;
    return [pts[i]![0] - (dd / l) * (s / k), pts[i]![1] + (du / l) * s];
  };
  return between(pts.map((_, i) => off(i, w / 2)), pts.map((_, i) => off(i, -w / 2)));
}
/** Points moved toward the middle of their outline by a share. */
const shrunk = (pts: readonly Pt[], k: number): Pt[] => {
  const [u, d] = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  return pts.map((p): Pt => [u + (p[0] - u) * k, d + (p[1] - d) * k]);
};

/** The canopy's outline [u, d] from its point over the coupler cover back; the red edge inside it runs out beside the lamps. */
const CANOPY: readonly Pt[] = curve([[0, 0.69], [0.13, 0.72], [0.22, 0.85], [0.3, 1.1], [0.37, 1.49], [0.43, 2.13], [0.475, 2.76], [0.505, 3.6], [0.525, 4.3]]);
const RED_IN: readonly Pt[] = curve([[0, 0.79], [0.11, 0.815], [0.187, 0.92], [0.262, 1.16], [0.335, 1.53], [0.402, 2.15], [0.455, 2.78], [0.496, 3.6], [0.525, 4.3]]);
/** The windscreen: its rim's top arc and lower edge from the rear corner to the centre, the clear pane's in it [u, d]. */
const SCREEN_TOP: readonly Pt[] = curve([[0.545, 5.62], [0.45, 5.75], [0.33, 5.8], [0.18, 5.86], [0, 5.88]]);
const SCREEN_LOW: readonly Pt[] = curve([[0.545, 5.62], [0.51, 4.75], [0.455, 3.95], [0.385, 3.52], [0.27, 3.24], [0.12, 3.13], [0, 3.1]]);
const RIM_TOP: readonly Pt[] = curve([[0.527, 5.565], [0.444, 5.7], [0.33, 5.755], [0.18, 5.815], [0, 5.835]]);
const RIM_LOW: readonly Pt[] = curve([[0.527, 5.565], [0.497, 4.75], [0.443, 3.975], [0.375, 3.56], [0.264, 3.28], [0.118, 3.17], [0, 3.14]]);
const PANE_TOP: readonly Pt[] = curve([[0.455, 4.95], [0.4, 5.2], [0.31, 5.3], [0.16, 5.36], [0, 5.38]]);
const PANE_LOW: readonly Pt[] = curve([[0.455, 4.95], [0.43, 4.4], [0.37, 3.9], [0.26, 3.52], [0.12, 3.39], [0, 3.36]]);
/** The headlamp at the screen's lower corner: a long leaf along the canopy's edge, pointed at both ends, 1.5 m long. */
const LAMP_IN: readonly Pt[] = curve([[0.482, 3.76], [0.435, 3.45], [0.374, 3.08], [0.35, 2.76], [0.344, 2.46], [0.36, 2.16]]);
const LAMP_OUT: readonly Pt[] = curve([[0.482, 3.76], [0.476, 3.4], [0.458, 3.08], [0.434, 2.76], [0.403, 2.42], [0.36, 2.16]]);
/** The lamp window on the crown behind the screen. */
const CROWN: readonly Pt[] = [[0, 6.42], [0.16, 6.5], [0.195, 6.75], [0.125, 7.92], [0, 7.92]];

/** The dark band's top [d, y]: a crease from the coupler cover up beside the windscreen into the window band. */
const BAND_TOP: readonly Pt[] = [[1.1, 1.215], [1.55, 1.315], [1.96, 1.405], [2.24, 1.475], [2.62, 1.57], [3.2, 1.7], [4.18, 1.95], [5.06, 2.14], [5.69, 2.27], [6.42, 2.4], [7.07, 2.495], [7.68, 2.575], [8.3, 2.66], [8.84, 2.71], [JOIN, 2.76]];
/** Its lower edge: up to a shoulder 5.2 m back, down to the red stripe's point, level behind. */
const BAND_LOW: readonly Pt[] = [[1.1, 1.215], [1.35, 1.215], [1.64, 1.262], [2.0, 1.335], [2.85, 1.535], [3.94, 1.785], [4.61, 1.955], [5.0, 2.025], [5.2, 2.03], [5.37, 2.0], [5.6, 1.87], [5.82, 1.755], [6.05, 1.675], [6.25, 1.625], [6.6, 1.605], [8, 1.6], [JOIN, 1.6]];
const RED: readonly [readonly Pt[], readonly Pt[]] = [[[6.25, 1.64], [6.7, 1.7], [7.3, 1.745], [8.1, 1.765], [9.0, 1.76], [JOIN, 1.755]], [[6.25, 1.64], [6.7, 1.632], [7.3, 1.63], [8.1, 1.63], [9.0, 1.63], [JOIN, 1.63]]];
/** The driver's side window, its rear edge raked forward. */
const CAB: readonly Pt[] = [[5.22, 2.11], [5.62, 2.225], [6.1, 2.31], [6.62, 2.385], [6.85, 2.36], [7.2, 1.98], [7.14, 1.93], [6.6, 1.85], [6.0, 1.86], [5.55, 1.97]];
/** The gunmetal lower body's top edge: from under the coupler cover up to a shoulder 4.9 m back, then along the ledge. */
const GUN: readonly Pt[] = [[1.08, 0.7], [1.58, 0.765], [2.15, 0.84], [2.92, 0.93], [4.13, 1.08], [4.75, 1.16], [4.94, 1.175], [5.15, 1.14], [5.33, 1.06], [5.53, 0.985], [JOIN, 0.985]];
/** The silver's crease from that shoulder back to the red stripe: darker under it. */
const WING: readonly Pt[] = [[4.94, 1.175], [5.75, 1.28], [6.68, 1.39], [7.93, 1.52], [8.95, 1.6], [JOIN, 1.6]];
/** The coupler cover's seam round the tip, from ahead [z, y], from the top's middle to the foot's. */
const COVER: readonly Pt[] = curve([[0, 1.425], [0.24, 1.41], [0.45, 1.375], [0.6, 1.33], [0.71, 1.26], [0.775, 1.17], [0.8, 1.04], [0.785, 0.9], [0.72, 0.755], [0.63, 0.65], [0.5, 0.57], [0.32, 0.515], [0.12, 0.495], [0, 0.49]]);
/** The crew door [d], sill and head. */
const CREW: Pt = [8.09, 8.63];
const CREW_Y: Pt = [1.29, 2.93];

interface Field { mat: string; parts: Pt[][] }

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const zero = (p: Pt): Pt => [0, p[1]];
  const foot = (pts: readonly Pt[]): Pt[] => pts.map((p): Pt => [4, p[1]]);
  // the gunmetal's edge runs on over the cover's foot, seen from ahead [z, y]
  const gun = [...[[0, 0.6], [0.27, 0.62], [0.52, 0.655]].map(([z, y]) => ofFront(z!, y!)), ...sides(dense(GUN))], back: readonly Pt[] = curve([...CANOPY.slice(-1), [0.545, 5], [0.575, 6], [0.59, 7.05], [0.575, 8], [0.545, 8.9], [0.5, JOIN]]);
  const [cab, crown] = [sides(CAB), CROWN];
  const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
  // the crown window's rim follows it, open at the centre line
  const inCrown: Pt[] = [[0, 6.465], [0.152, 6.54], [0.184, 6.77], [0.117, 7.88], [0, 7.88]];
  const level = (y: number): Pt[] => sides(dense([[2.35, y], [JOIN, y]]));
  return [
    { mat: "lampHead", parts: between(LAMP_IN, LAMP_OUT) },
    { mat: "clearPane", parts: between(PANE_TOP, PANE_LOW) },
    { mat: "screenGlass", parts: between(RIM_TOP, RIM_LOW) },
    { mat: "screenRim", parts: between(SCREEN_TOP, SCREEN_LOW) },
    { mat: "crownLamp", parts: fan(inCrown) },
    { mat: "screenRim", parts: fan(crown) },
    { mat: "red", parts: between(CANOPY, RED_IN) },
    { mat: "canopy", parts: [...between(RED_IN, RED_IN.map(zero)), ...between(back, back.map(zero))] },
    { mat: "seam", parts: [...line(COVER.map(([z, y]) => ofFront(z, y)), 0.014, 1.2)] },
    { mat: "cabGlass", parts: fan(shrunk(cab, 0.965)) },
    { mat: "paneRim", parts: fan(cab) },
    { mat: "red", parts: between(sides(dense(RED[0])), sides(dense(RED[1]))) },
    { mat: "band", parts: between(sides(dense(BAND_TOP, BAND_LOW)), sides(dense(BAND_LOW, BAND_TOP))) },
    { mat: "ledge", parts: between(level(0.945), level(0.965)) },
    { mat: "gunmetal", parts: between(gun, foot(gun)) },
    { mat: "silverLow", parts: between(sides(dense(WING)), sides(dense(WING).map(([d]): Pt => [d, edgeAt(GUN, d)]))) },
  ];
}
/** A line [d, y] at the skin's rows and at its own corners (and another line's), so it stays straight on the curving chart. */
function dense(t: readonly Pt[], other: readonly Pt[] = []): Pt[] {
  const [a, b] = [t[0]![0], t[t.length - 1]![0]];
  const ds = [...t.map((p) => p[0]), ...other.map((p) => p[0]), ...ROWS].filter((d) => d >= a && d <= b).sort((p, q) => p - q);
  return ds.filter((d, i) => i === 0 || d - ds[i - 1]! > 1e-6).map((d): Pt => [d, edgeAt(t, d)]);
}

// ---------------------------------------------------------------------------
// the skin

/** The parts of a convex polygon left (kept in it) and right of the line a -> b. */
function split(poly: readonly Pt[], a: Pt, b: Pt): [Pt[], Pt[]] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const side = poly.map((p) => dx * (p[1] - a[1]) - dy * (p[0] - a[0]));
  const eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const [left, right]: [Pt[], Pt[]] = [[], []];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, [p, q, s, t] = [poly[i]!, poly[j]!, side[i]!, side[j]!];
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Pt = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}
const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Convex pieces joined along their shared edges while they stay convex. */
function joined(pieces: readonly Pt[][]): Pt[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Pt, b: Pt): boolean => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const join = (p: readonly Pt[], q: readonly Pt[]): Pt[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Pt[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turn = (k: number): number => {
        const [a, b, c] = [ring[(k + ring.length - 1) % ring.length]!, ring[k]!, ring[(k + 1) % ring.length]!];
        return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]) + 1e-12);
      };
      if (ring.some((_, k) => turn(k) < -0.004)) return null;
      const lean = ring.filter((_, k) => turn(k) > 0.0008);
      return lean.length > 2 ? lean : ring;
    }
    return null;
  };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const r = join(out[i]!, out[j]!);
      if (r) { out[i] = r; out.splice(j, 1); again = true; }
    }
  }
  return out;
}

/** The skin's rows (d) and its columns below the shoulder (u); over it they follow the canopy's edge. */
const ROWS: readonly number[] = [0, 0.012, 0.04, 0.08, 0.14, 0.21, 0.3, 0.5, 0.72, 0.98, 1.28, 1.65, 2.05, 2.5, 2.95, 3.4, 3.9, 4.45, NOSE_BAY[0], 5.7, 6.3, 6.95, 7.6, 8.25, NOSE_BAY[1], JOIN];
const LOWER: readonly number[] = [1.5, 2, 2.15, 2.3, 2.45, 2.6, 2.73, 2.85, 3, 3.5, 4];
const COLS = 9 + LOWER.length;
function column(d: number, j: number): number {
  const e = EDGE(d);
  return j <= 4 ? (e * j) / 4 : j <= 8 ? e + ((1 - e) * (j - 4)) / 4 : LOWER[j - 9]!;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function skin(m: MeshBuilder, X: At): void {
  const fields = fieldsOf().map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => {
      const poly = areaOf(p) < 0 ? [...p].reverse() : p, [us, ds] = [poly.map((q) => q[0]), poly.map((q) => q[1])];
      return { poly, u0: Math.min(...us), u1: Math.max(...us), d0: Math.min(...ds), d1: Math.max(...ds) };
    }).filter((p) => areaOf(p.poly) > 1e-7),
  }));
  const found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLS; j++) {
    const [d0, d1] = [ROWS[i]!, ROWS[i + 1]!];
    // the bogie's bay is open below
    if (j >= 8 + LOWER.length - 2 && d0 >= NOSE_BAY[0] - 1e-6 && d1 <= NOSE_BAY[1] + 1e-6) continue;
    const [a, b, c, e]: [Pt, Pt, Pt, Pt] = [[column(d0, j), d0], [column(d0, j + 1), d0], [column(d1, j + 1), d1], [column(d1, j), d1]];
    for (const t of [[a, b, c], [a, c, e]] as const) {
      const area = areaOf(t);
      if (area < 1e-7) continue;
      const P = t.map((q) => nosePoint(q[0], q[1]));
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0], q, t[2]]) / area, k2 = areaOf([t[0], t[1], q]) / area, k0 = 1 - k1 - k2;
        return [0, 1, 2].map((n) => P[0]![n]! * k0 + P[1]![n]! * k1 + P[2]![n]! * k2) as unknown as Vec3;
      };
      const put = (mat: string, poly: readonly Pt[]): void => {
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      };
      const [u0, u1] = [Math.min(t[0][0], t[1][0], t[2][0]), Math.max(t[0][0], t[1][0], t[2][0])];
      let rest: Pt[][] = [[...t]];
      for (const f of fields) {
        const near = f.parts.filter((p) => p.u0 < u1 && p.u1 > u0 && p.d0 < d1 && p.d1 > d0);
        if (!near.length || !rest.length) continue;
        const next: Pt[][] = [];
        for (const piece of rest) {
          const inside: Pt[][] = [];
          let left: Pt[][] = [piece];
          for (const { poly } of near) {
            const kept: Pt[][] = [];
            for (const q of left) {
              // is any of it inside at all? (else it stays whole)
              let cut: Pt[] = q;
              for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, poly[k]!, poly[(k + 1) % poly.length]!)[0];
              if (cut.length < 3 || areaOf(cut) < 1e-7) { kept.push(q); continue; }
              inside.push(cut);
              let l: Pt[] = q;
              for (let k = 0; k < poly.length && l.length > 2; k++) {
                const [a1, r1] = split(l, poly[k]!, poly[(k + 1) % poly.length]!);
                if (r1.length > 2 && areaOf(r1) > 1e-7) kept.push(r1);
                l = a1;
              }
            }
            left = kept;
          }
          const gone = inside.reduce((sum, q) => sum + areaOf(q), 0);
          if (gone > areaOf(piece) - 2e-6) put(f.mat, piece);
          else { for (const q of joined(inside)) put(f.mat, q); next.push(...joined(left)); }
        }
        rest = next;
      }
      for (const piece of rest) put("silver", piece);
    }
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; }) as [Vec3, Vec3, Vec3];
      const n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - WAIST(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** The leading bogie's bay: its ceiling, end walls and the skirts' inner faces, a lip between the two. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), rows = ROWS.filter((d) => d >= NOSE_BAY[0] - 1e-6 && d <= NOSE_BAY[1] + 1e-6), us = [2.3, 2.6, 2.85, 3];
  const T = 0.045;
  const inner = (u: number, d: number, s: number): Vec3 => { const [y, z] = section(u, d); return [X(d), y, s * (z - T)]; };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      quad(inner(2.3, a, 1), inner(2.3, b, 1), inner(2.3, b, -1), inner(2.3, a, -1), [0, -1, 0]);
      for (const s of [1, -1]) {
        for (let k = 0; k + 1 < us.length; k++) quad(inner(us[k]!, a, s), inner(us[k]!, b, s), inner(us[k + 1]!, b, s), inner(us[k + 1]!, a, s), [0, 0, -s]);
        const lip = (d: number): Vec3 => { const [y, z] = section(3, d); return [X(d), y, s * z]; };
        quad(inner(3, a, s), inner(3, b, s), lip(b), lip(a), [0, -1, 0]);
      }
    }
    for (const [d, w] of [[NOSE_BAY[0], -1], [NOSE_BAY[1], 1]] as const) {
      for (let k = 0; k + 1 < us.length; k++) quad(inner(us[k]!, d, 1), inner(us[k]!, d, -1), inner(us[k + 1]!, d, -1), inner(us[k + 1]!, d, 1), [w * e, 0, 0]);
      // down to the belly's floor, which hangs a little lower on the centre line
      const low = [3, 3.5, 4].map((u): Vec3 => { const [y, z] = section(u, d); return [X(d), y, z]; }), rim: Vec3[] = [...low, ...low.slice(0, 2).reverse().map(([x, y, z]): Vec3 => [x, y, -z])];
      m.facets("under", [1, 2, 3].flatMap((k) => [rim[0]!, rim[k]!, rim[k + 1]!]), [w * e, 0, 0]);
    }
  });
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** A place `proud` off the surface on side s (u below 0: over the centre line, on the other side). */
function off(X: At, u: number, d: number, s: number, proud: number): Vec3 {
  const [q, side] = u < 0 ? [-u, -s] : [u, s];
  const h = 0.02, p = nosePoint(q, d), a = nosePoint(Math.max(0, q - h), d), b = nosePoint(q + h, d), c = nosePoint(q, Math.max(0.01, d - h)), f = nosePoint(q, Math.min(JOIN, d + h));
  let n = cross(sub(b, a), sub(f, c));
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  const k = (n[0] * -0.5 + n[1] * (p[1] - WAIST(d)) + n[2] * p[2] < 0 ? -1 : 1) / l;
  n = [n[0] * k, n[1] * k, n[2] * k];
  return [X(p[0] + n[0] * proud), p[1] + n[1] * proud, side * (p[2] + n[2] * proud)];
}

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** Loose triangles over the front's top, [z, d]. */
  const topDecal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([z, d]) => { const u = uAtZ(d, Math.abs(z)); return off(X, u, d, z < 0 ? -1 : 1, proud); }), [e * 0.5, 1, 0]);
  /** A convex panel [d, y] on side s. */
  const panel = (mat: string, s: number, pts: readonly Pt[], proud: number): void => {
    const at = sides(pts).map((q) => off(X, q[0], q[1], s, proud)), tris: Vec3[] = [];
    for (let k = 1; k + 1 < at.length; k++) tris.push(at[0]!, at[k]!, at[k + 1]!);
    m.facets(mat, tris, [0, 0, s]);
  };
  const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
  // the railway's emblem in gold on the canopy's point: the open ring, the rail's head, web and foot in it
  m.scope("emblem", () => {
    const [d0, a, b, t] = [1.13, 0.175, 0.15, 0.032], ring: Pt[] = [], n = 18;
    const at = (r: number, i: number): Pt => { const w = -0.62 + (i / n) * (Math.PI + 1.24); return [(a - r) * Math.cos(w), d0 + (b - r) * Math.sin(w)]; };
    for (let i = 0; i < n; i++) ring.push(at(0, i), at(t, i), at(t, i + 1), at(0, i), at(t, i + 1), at(0, i + 1));
    // in short lengths across the crown's curve
    const bar = (hw: number, a0: number, a1: number, n: number): void => { for (let i = -n; i < n; i++) { const [p, q] = [(hw * i) / n, (hw * (i + 1)) / n]; ring.push([p, a0], [q, a0], [q, a1], [p, a0], [q, a1], [p, a1]); } };
    bar(0.075, d0 + 0.015, d0 + 0.045, 2);
    bar(0.018, d0 - 0.13, d0 + 0.015, 1);
    bar(0.12, d0 - 0.165, d0 - 0.13, 3);
    topDecal("gold", ring, 0.006);
  });
  // the cover's halves meet on the centre line
  m.scope("cover seam", () => {
    const pts: Pt[] = [];
    for (const [a, b] of [[0.24, 0.34], [0.34, 0.45], [0.45, 0.58]] as const) pts.push([-0.004, a], [0.004, a], [0.004, b], [-0.004, a], [0.004, b], [-0.004, b]);
    topDecal("seam", pts, 0.004);
  });
  // two projectors behind each headlamp's lens
  m.scope("projectors", () => {
    for (const s of [1, -1]) for (const [u, d, r] of [[0.42, 3.02, 0.055], [0.392, 2.66, 0.05]] as const) {
      const k = 10, at = (q: number, i: number): Vec3 => { const w = (i / k) * 2 * Math.PI; return off(X, u + (q * Math.sin(w)) / 1.75, d + q * 1.5 * Math.cos(w), s, 0.006); };
      const tris: Vec3[] = [];
      for (let i = 1; i + 1 < k; i++) tris.push(at(r, 0), at(r, i), at(r, i + 1));
      m.facets("lampCore", tris, [e, 1, 0]);
    }
  });
  // the wiper parked across the driver's half (the left side in both bridge views): twin posts, twin arms, one blade
  m.scope("wiper", () => {
    const at = (z: number, d: number, proud: number): Vec3 => off(X, uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
    const [k0, k1] = [at(-0.4, 4.28, 0.1), at(-0.47, 4.22, 0.1)];
    for (const [z, k] of [[-0.03, k0], [-0.13, k1]] as const) {
      m.rod("wiperArm", at(z, 3.12, -0.01), at(z, 3.12, 0.07), 0.034, 8);
      m.rod("gold", at(z, 3.12, 0.07), at(z, 3.12, 0.1), 0.026, 8);
      m.rod("wiperArm", at(z, 3.12, 0.085), k, 0.015, 5);
    }
    m.rod("wiperArm", k0, k1, 0.02, 5);
    m.rod("wiperArm", at(-0.44, 4.25, 0.1), at(-0.47, 4.25, 0.03), 0.018, 5);
    const run: Pt[] = [[-0.36, 3.55], [-0.42, 3.95], [-0.48, 4.35], [-0.54, 4.8]];
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", at(run[i]![0], run[i]![1], 0.025), at(run[i + 1]![0], run[i + 1]![1], 0.025), 0.016, 4);
  });
  // the crew door on each side: its joint, the oval window, the handle's recess, the step's flap, the gutter over it
  m.scope("crew door", () => {
    const [a, b] = CREW, [y0, y1] = CREW_Y, t = 0.014;
    for (const s of [1, -1]) {
      for (const r of [rect(a, a + t, y0, 1.6), rect(a, a + t, 1.6, 2.1), rect(a, a + t, 2.1, 2.6), rect(a, a + t, 2.6, y1), rect(b - t, b, y0, 1.6), rect(b - t, b, 1.6, 2.1), rect(b - t, b, 2.1, 2.6), rect(b - t, b, 2.6, y1), rect(a, b, y1, y1 + t), rect(a, b, y0 - t, y0)]) panel("paneRim", s, r, 0.005);
      const oval = (rx: number, ry: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => { const w = (i / 12) * 2 * Math.PI, c = Math.cos(w), q = Math.sin(w); return [8.38 + rx * Math.sign(c) * Math.abs(c) ** 0.7, 2.52 + ry * Math.sign(q) * Math.abs(q) ** 0.7]; });
      panel("paneRim", s, oval(0.085, 0.215), 0.006);
      panel("glass", s, oval(0.068, 0.195), 0.01);
      panel("slot", s, rect(8.43, 8.55, 1.98, 2.24), 0.006);
      panel("paneRim", s, rect(8.46, 8.52, 2.02, 2.2), 0.009);
      panel("paneRim", s, rect(8.21, 8.35, 1.33, 1.58), 0.006);
      panel("silverLow", s, rect(8.225, 8.335, 1.345, 1.565), 0.009);
      panel("slot", s, rect(8.0, 8.7, 3.035, 3.075), 0.012);
      // the hand rails' slits ahead of the door
      for (const d of [6.75, 7.75]) panel("slot", s, rect(d, d + 0.018, 1.06, 1.2), 0.005);
    }
  });
  // the seams of the skirt's flaps and the row of marks under the ledge
  m.scope("skirt marks", () => {
    for (const s of [1, -1]) {
      for (const d of [2.2, 3.55, 5.0, 6.5, 8.0, 9.35]) for (const [q0, q1] of [[0.94, 0.78], [0.78, 0.6], [0.6, 0.45], [0.45, 0.32]] as const) {
        const f = d < 3 ? 0.3 : d < 5.5 ? 0.12 : 0.02, x = (y: number): number => d + (0.94 - y) * f;
        const top = d < 3 ? 0.83 : 0.94;
        if (q0 <= top + 0.12) panel("skirtSeam", s, [[x(q1), q1], [x(q1) + 0.012, q1], [x(Math.min(q0, top)) + 0.012, Math.min(q0, top)], [x(Math.min(q0, top)), Math.min(q0, top)]], 0.004);
      }
      for (const [d, mat] of [[5.75, "markRed"], [6.9, "markRed"], [7.8, "markYellow"], [8.9, "markYellow"]] as const) panel(mat, s, rect(d, d + 0.13, 0.9, 0.93), 0.005);
      panel("slot", s, rect(3.9, 4.35, 0.5, 0.505), 0.004);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCr450bfNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    details(m, X);
  });
}
