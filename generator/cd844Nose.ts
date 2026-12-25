// The nose of the CD class 844 "RegioShark" (PESA Link II), from its lip to the seam behind the cab:
// the navy hood, one egg-round curve from the lip over the lamps up to the roof with the ring groove in
// it, the sky blue panel and the windscreen set into the ring, the white cheeks under the hood's edge
// with the swept lamp glasses, the slatted bumpers rounding into the cheeks beside the open coupler
// recess, the navy skirt and its yellow foot. See docs/models/cd-844.md.
//
// Measured with cameras fitted together to six photographs (assets/cd-844/SOURCES.md): 844 001 twice at
// Cerhenice, 844 003 at Brno and at Hulin, 844 010 at Plasy, 844 029 at Rumburk; mostly within 2 px of
// 1280 px pictures, scaled to the 2.88 m body and 43.73 m over the couplers. d metres run back from half
// a metre behind the coupling plane, y up from the rail, z out from the centre line.
//
// The surface is a net of curves that run from the centre line round the front to the seam, each a table
// [t, d, y, z] over the same stations t: a curve's points with one t make a line up over the nose. The
// net's own lines are the paint's edges wherever they can be; the rest of the paint (the cab side
// window, the lamps, the swoosh) is cut into the net's triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { facetMisses } from "./facetMiss.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

type At = (d: number) => number;

/** The body behind the nose: half width, belly, shoulder (the hood's edge), crown, the sides' lean, the skirts' foot. */
export const BODY = { W: 1.44, Y: 1.02, S: 3.12, C: 4.06, lean: 0.98, B: 0.5 } as const;
/** The seam where the nose ends, and how far the coupling plane lies ahead of d 0. */
export const JOIN = 3.79;
export const REACH = 0.5;
/** The running number: 844 003-4, the unit at the Brno and Hulin photographs (2012). */
export const NUMBER = "844 003-4";

export type Row = readonly [t: number, d: number, y: number, z: number];

/** A smooth (monotone cubic) curve through a table's column c, held past its ends. */
function smooth(k: readonly Row[], c: 1 | 2 | 3): (t: number) => number {
  const n = k.length, xs = k.map((p) => p[0]), vs = k.map((p) => p[c]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const a = dl[i - 1]!, b = dl[i]!;
    if (a * b <= 0) return 0;
    const h0 = xs[i]! - xs[i - 1]!, h1 = xs[i + 1]! - xs[i]!;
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
export const curve = (k: readonly Row[]): ((t: number) => Vec3) => { const d = smooth(k, 1), y = smooth(k, 2), z = smooth(k, 3); return (t) => [d(t), y(t), z(t)]; };

/** The hood's lower edge, the silver line: over the lamps, up the cheek, along under the roof. */
export const EDGE: readonly Row[] = [[0, -0.05, 1.55, 0], [1, -0.02, 1.57, 0.4], [2, 0.08, 1.69, 0.82], [3, 0.29, 1.86, 1.1], [4, 0.63, 2.13, 1.235], [5, 1.17, 2.46, 1.33], [6, 1.7, 2.72, 1.37], [7, 2.32, 2.93, 1.39], [8, 3.05, 3.05, 1.405], [9, JOIN, BODY.S, BODY.W * BODY.lean]];
/** The groove ringing the windscreen and its panel. */
const GROOVE: readonly Row[] = [[0, 0.0, 1.74, 0], [1, 0.05, 1.77, 0.31], [2, 0.13, 1.914, 0.61], [3, 0.318, 2.195, 0.845], [4, 0.624, 2.505, 0.97], [5, 1.105, 2.91, 1.047], [6, 1.75, 3.345, 1.086], [7, 2.35, 3.61, 1.085], [8, 3.03, 3.72, 1.085], [9, JOIN, 3.72, 1.09]];
/** The windscreen's and the sky panel's side edge, then on up the roof. */
export const PANEL_EDGE: readonly Row[] = [[0, 0.095, 1.92, 0], [1, 0.135, 1.985, 0.37], [2, 0.31, 2.197, 0.63], [3, 0.625, 2.505, 0.77], [4, 0.98, 2.845, 0.79], [5, 1.48, 3.232, 0.78], [6, 1.925, 3.52, 0.705], [7, 2.475, 3.76, 0.7], [8, 3.11, 3.875, 0.735], [9, JOIN, 3.9, 0.784]];
/** The centre line over the panel, the windscreen and the roof. */
export const CENTRE: readonly Row[] = [[0, 0.095, 1.92, 0], [1, 0.14, 2.0, 0], [2, 0.28, 2.2, 0], [3, 0.545, 2.475, 0], [4, 0.88, 2.79, 0], [5, 1.4, 3.18, 0], [6, 1.9, 3.49, 0], [7, 2.45, 3.768, 0], [8, 3.09, 3.955, 0], [9, JOIN, BODY.C, 0]];
/** The cheek at the lamps' middle, then halfway down the cab's side. */
const CHEEK: readonly Row[] = [[0, 0.0, 1.5, 0], [1, 0.02, 1.505, 0.45], [2, 0.16, 1.56, 0.86], [3, 0.4, 1.69, 1.13], [4, 0.7, 1.85, 1.262], [5, 1.17, 2.0, 1.355], [6, 1.7, 2.15, 1.4], [7, 2.32, 2.25, 1.418], [8, 3.05, 2.3, 1.423], [9, JOIN, 2.3, 1.4225]];
/** The lamps' lower edge and the ledge over the bumper. */
const LEDGE: readonly Row[] = [[0, 0.06, 1.44, 0], [1, 0.07, 1.43, 0.5], [2, 0.28, 1.41, 0.82], [3, 0.47, 1.5, 1.1], [4, 0.76, 1.52, 1.283], [5, 1.17, 1.58, 1.372], [6, 1.7, 1.6, 1.415], [7, 2.32, 1.6, 1.429], [8, 3.05, 1.6, 1.432], [9, JOIN, 1.6, 1.432]];
/** The bumper's face: its upper edge and its lower one, rounding into the cheek. */
const BUMPER_TOP: readonly Row[] = [[0, 0.17, 1.34, 0], [1, 0.17, 1.33, 0.56], [2, 0.175, 1.325, 0.98], [2.5, 0.22, 1.32, 1.13], [3, 0.36, 1.31, 1.235], [3.5, 0.56, 1.31, 1.29], [4, 0.78, 1.31, 1.318], [5, 1.17, 1.32, 1.385], [6, 1.7, 1.33, 1.422], [7, 2.32, 1.34, 1.434], [8, 3.05, 1.34, 1.436], [9, JOIN, 1.34, 1.4356]];
const BUMPER_FOOT: readonly Row[] = [[0, 0.17, 0.665, 0], [1, 0.17, 0.665, 0.56], [2, 0.185, 0.67, 0.98], [2.5, 0.23, 0.68, 1.12], [3, 0.38, 0.695, 1.225], [3.5, 0.57, 0.72, 1.285], [4, 0.78, 0.78, 1.32], [5, 1.17, 0.92, 1.386], [6, 1.7, 1.01, 1.422], [7, 2.42, 1.08, 1.434], [8, 3.05, 1.1, 1.437], [9, JOIN, 1.1, 1.4389]];
/** The bumper's edges are rounded: its corner rows stand back from its face's, less and less as they run into the cheek. */
const corner = (k: readonly Row[]): Row[] => k.map((p): Row => { const q = p[0] <= 3 ? 1 : Math.max(0, (4.5 - p[0]) / 1.5); return [p[0], p[1] + 0.05 * q, p[2], p[3] - (p[0] > 1 ? 0.02 * q : 0)]; });
const inward = (k: readonly Row[], to: readonly Row[], f: number): Row[] => k.map((p, i): Row => { const o = to[i]!; return [p[0], p[1] + (o[1] - p[1]) * f, p[2] + (o[2] - p[2]) * f, p[3] + (o[3] - p[3]) * f]; });
/** The white's lower edge over the navy skirt, then over the bogie. */
export const WHITE_FOOT: readonly Row[] = [[0, 0.42, 0.54, 0], [1, 0.45, 0.545, 0.56], [2, 0.5, 0.56, 0.86], [3, 0.6, 0.62, 1.15], [4, 0.82, 0.71, 1.3], [5, 1.17, 0.805, 1.38], [6, 1.7, 0.89, 1.42], [7, 2.42, 0.965, 1.432], [8, 3.05, 1.0, 1.437], [9, JOIN, BODY.Y, BODY.W]];
/** The yellow foot's upper and lower edge: they end with the skirt ahead of the first wheels. */
const YELLOW_TOP: readonly Row[] = [[0, 0.5, 0.3, 0], [1, 0.53, 0.295, 0.5], [2, 0.61, 0.295, 0.82], [3, 0.72, 0.31, 1.14], [4, 0.92, 0.345, 1.3], [5, 1.2, 0.375, 1.352], [6, 1.6, 0.42, 1.37], [7, 2.08, 0.465, 1.372]];
const YELLOW_FOOT: readonly Row[] = [[0, 0.48, 0.15, 0], [1, 0.52, 0.15, 0.5], [2, 0.6, 0.16, 0.8], [3, 0.71, 0.19, 1.11], [4, 0.91, 0.24, 1.28], [5, 1.19, 0.275, 1.335], [6, 1.58, 0.325, 1.352], [7, 2.03, 0.395, 1.354]];

/** The stations; the paint over the windscreen ends on them: 3 its foot, 5 the bar over it, 5.2 - 5.85 the display. */
const STATIONS: readonly number[] = [0, 0.35, 0.7, 1, 1.35, 1.7, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.2, 5.5, 5.85, 6, 6.5, 7, 7.65, 8.3, 9];
/** The skirt's last station: its slanted rear edge. */
const SKIRT_END = 7;

const edge = curve(EDGE), groove = curve(GROOVE), panelEdge = curve(PANEL_EDGE), centre = curve(CENTRE);
/** Where the groove and the panel's edge lie between the hood's edge (0) and the centre line (1): the roof arc's angle at the seam. */
const V_SILVER = 0.022, V_GROOVE = 0.4375, V_PANEL = 0.625;
/** The hood at station t, v from its edge up to the centre line. */
export function hood(t: number, v: number): Vec3 {
  if (t >= 9) {
    // the kit body's roof arc, point on point (its eighths; the groove's row on the chord between two)
    const arc = (q: number): Vec3 => { const a = (q * Math.PI) / 2; return [JOIN, BODY.S + (BODY.C - BODY.S) * Math.sin(a), BODY.W * BODY.lean * Math.cos(a)]; };
    const lo = Math.floor(v * 8 + 1e-9) / 8, f = (v - lo) * 8, a = arc(lo);
    if (f < 1e-6) return a;
    const b = arc(lo + 0.125);
    return [JOIN, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  const s = panelEdge(t);
  if (v >= V_PANEL) {
    const c = centre(t), w = (1 - v) / (1 - V_PANEL);
    return [c[0] + (s[0] - c[0]) * w * w, c[1] + (s[1] - c[1]) * w * w, s[2] * w];
  }
  // one parabola a coordinate through the edge, the groove and the panel's edge
  const e = edge(t), g = groove(t), a = V_GROOVE, b = V_PANEL;
  const k0 = ((v - a) * (v - b)) / (a * b), k1 = (v * (v - b)) / (a * (a - b)), k2 = (v * (v - a)) / (b * (b - a));
  return [e[0] * k0 + g[0] * k1 + s[0] * k2, e[1] * k0 + g[1] * k1 + s[1] * k2, e[2] * k0 + g[2] * k1 + s[2] * k2];
}
const HOOD_ROWS: readonly number[] = [0, V_SILVER, 0.125, 0.25, 0.375, V_GROOVE, V_GROOVE + 0.018, 0.53, V_PANEL, 0.65, 0.75, 0.875, 1];

/** The paint of the hood's cell from station t and row v on: the panel, the windscreen in its black rim, the display. */
function hoodPaint(t: number, v: number): string {
  if (v < V_SILVER) return "silver";
  if (v === V_GROOVE) return "groove";
  if (v < V_PANEL || t >= 6) return "navy";
  if (t < 3) return "sky";
  if (v < 0.65 || (t >= 5 && t < 5.2) || t >= 5.85) return "frameBlack";
  return t < 5 ? "screen" : "display";
}

// ---------------------------------------------------------------------------
// the paint cut into the cheeks

/** What a field is seen from: the side [d, y] or ahead [z, y]. */
export type View = "side" | "front";
export interface Part { view: View; poly: Pt[] }
export interface Field { mat: string; parts: Part[] }
const seen = (p: Vec3, view: View): Pt => (view === "side" ? [p[0], p[1]] : [p[2], p[1]]);

/** The cab side window's glass: long, raked, its lower edge a curve (Cerhenice, from the side), and the vent in it. */
export const CAB_WINDOW: readonly Pt[] = [[2.28, 2.81], [2.1, 2.81], [1.93, 2.78], [1.68, 2.675], [1.36, 2.525], [1.31, 2.47], [1.32, 2.33], [1.44, 2.12], [1.49, 2.055], [1.56, 2.03], [1.66, 2.04], [1.99, 2.115], [2.31, 2.175], [2.41, 2.23], [2.44, 2.35], [2.39, 2.6], [2.35, 2.76]];
const VENT: Pt[] = [[1.8, 2.24], [2.3, 2.24], [2.3, 2.7], [1.8, 2.7]];
/** The swoosh's lower edge, navy over white: down from the hood's edge ahead of the window, back to the line along the train. */
const SWOOSH: readonly Pt[] = [[1.12, 2.5], [1.24, 2.4], [1.35, 2.26], [1.52, 1.98], [1.66, 1.74], [1.76, 1.63], [1.9, 1.56], [2.15, 1.53], [2.55, 1.575], [3.03, 1.63], [3.45, 1.655], [JOIN + 0.01, 1.66]];
/** The sky blue's rounded front end and its foot on the navy line. */
const SKY: readonly Pt[] = [[2.33, 3.0], [2.39, 2.66], [2.46, 2.3], [2.5, 2.1], [2.6, 1.95], [2.76, 1.85], [3.0, 1.795], [3.3, 1.785], [JOIN + 0.01, 1.8]];
/** The lamp's glass seen from ahead [z, y]: an almond rising outward under the hood's edge. */
export const LAMP: readonly Pt[] = [[0.35, 1.56], [0.41, 1.455], [0.52, 1.425], [0.76, 1.415], [0.95, 1.45], [1.08, 1.52], [1.15, 1.63], [1.165, 1.72], [1.14, 1.92], [0.95, 1.85], [0.7, 1.72]];
/** The lamps in it: centre [z, y], radii, lens. */
export const LENSES: ReadonlyArray<readonly [Pt, Pt, string]> = [[[1.0, 1.635], [0.105, 0.112], "lampTail"], [[0.79, 1.545], [0.098, 0.1], "lampHead"], [[0.62, 1.525], [0.06, 0.062], "lampSmall"]];
/** The bumper module's joint: over it from ahead [z, y], down behind it from the side [d, y]. */
const SEAM_FRONT: readonly Pt[] = [[0.56, 1.355], [0.72, 1.365], [0.9, 1.385], [1.1, 1.425], [1.2, 1.45], [1.272, 1.45]];
const SEAM_SIDE: readonly Pt[] = [[0.69, 1.455], [0.77, 1.42], [0.84, 1.34], [0.88, 1.24], [0.92, 1.08], [0.945, 0.9], [0.945, 0.74]];
/** The pressed crease round the cheek. */
const CREASE: readonly Pt[] = [[1.26, 1.92], [1.13, 1.84], [0.94, 1.77], [0.87, 1.73], [0.91, 1.64], [0.99, 1.42], [1.05, 1.21], [1.1, 1.08], [1.2, 1.01], [1.31, 0.995], [1.47, 1.01], [1.85, 1.07], [2.24, 1.11]];

const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const convex = (view: View, p: readonly Pt[]): Part => ({ view, poly: areaOf(p) < 0 ? p.map((_, i) => p[p.length - 1 - i]!) : [...p] });
/** An outline cut into triangles from a middle point it is all seen from. */
export const star = (view: View, p: readonly Pt[], c: Pt): Part[] => p.map((a, i) => convex(view, [c, a, p[(i + 1) % p.length]!])).filter((q) => areaOf(q.poly) > 1e-6);
/** Everything over a line that runs back, up to a height. */
export const above = (l: readonly Pt[], top: number): Part[] => l.slice(1).map((b, i) => { const a = l[i]!; return convex("side", [a, b, [b[0], top], [a[0], top]]); });
/** A line `w` wide, mitred at its corners. */
export function line(view: View, p: readonly Pt[], w: number, closed = false): Part[] {
  const n = p.length;
  const off = (i: number): Pt => {
    const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = p[i]!, c = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const unit = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const u = i === 0 && !closed ? unit(b, c) : unit(a, b), v = i === n - 1 && !closed ? unit(a, b) : unit(b, c), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [((u[0] + v[0]) / k) * (w / 2), ((u[1] + v[1]) / k) * (w / 2)];
  };
  const out: Part[] = [];
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
    const a = p[i]!, b = p[(i + 1) % n]!, s = off(i), t = off((i + 1) % n);
    out.push(convex(view, [[a[0] + s[0], a[1] + s[1]], [b[0] + t[0], b[1] + t[1]], [b[0] - t[0], b[1] - t[1]], [a[0] - s[0], a[1] - s[1]]]));
  }
  return out;
}
export const ellipse = (c: Pt, r: Pt, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = ((i + 0.5) / n) * 2 * Math.PI; return [c[0] + r[0] * Math.cos(a), c[1] + r[1] * Math.sin(a)]; });

/** The white cant line's lower edge under the hood's. */
const CANT: readonly Pt[] = [[2.31, 2.86], [2.7, 2.93], [3.05, 2.98], [3.45, 3.025], [JOIN + 0.01, 3.05]];

/** The cheeks' paint, the first field over the later ones; the rest is white. */
function fieldsOf(): Field[] {
  return [
    ...LENSES.map((l): Field => ({ mat: l[2], parts: [convex("front", ellipse(l[0], [l[1][0] - 0.016, l[1][1] - 0.016], 12))] })),
    { mat: "lampRing", parts: LENSES.map((l) => convex("front", ellipse(l[0], l[1], 12))) },
    { mat: "lampRib", parts: [0, 1, 2].map((k) => convex("front", [[0.41 + k * 0.045, 1.475], [0.43 + k * 0.045, 1.475], [0.43 + k * 0.045, 1.545], [0.41 + k * 0.045, 1.535]])) },
    { mat: "lampGlass", parts: star("front", LAMP, [0.8, 1.58]) },
    { mat: "seam", parts: [...line("front", SEAM_FRONT, 0.014), ...line("side", SEAM_SIDE, 0.014)] },
    { mat: "frameBlack", parts: line("side", VENT, 0.05, true) },
    { mat: "cabGlass", parts: star("side", CAB_WINDOW, [1.95, 2.4]) },
    { mat: "frameBlack", parts: [...line("side", CAB_WINDOW, 0.05, true), ...star("side", [[2.33, 2.99], [2.0, 2.92], [1.5, 2.72], [1.12, 2.5], [1.3, 2.3], [1.95, 2.4], [2.42, 2.5]], [1.95, 2.5])] },
    { mat: "white", parts: above(CANT, 3.3) },
    { mat: "sky", parts: above(SKY, 3.3) },
    { mat: "crease", parts: line("side", CREASE, 0.016) },
    { mat: "navy", parts: above(SWOOSH, 3.3) },
  ];
}

// ---------------------------------------------------------------------------
// the net's triangles

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const size = (p: readonly Vec3[]): number => { let s: Vec3 = [0, 0, 0]; for (let k = 1; k + 1 < p.length; k++) { const c = cross(sub(p[k]!, p[0]!), sub(p[k + 1]!, p[0]!)); s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]]; } return Math.hypot(s[0], s[1], s[2]) / 2; };

/** A triangle of the +Z half in (d, y, z) with its paint; `out` its outward normal. */
export interface Tri { p: readonly [Vec3, Vec3, Vec3]; mat: string; out: Vec3; cut: boolean }
/** A net's cells between stations and rows as triangles; `up` when the rows climb. */
export function net(ts: readonly number[], rows: number, at: (t: number, r: number) => Vec3, up: boolean, paint: (t: number, r: number) => string | null, cut: boolean): Tri[] {
  const out: Tri[] = [];
  const add = (a: Vec3, b: Vec3, c: Vec3, mat: string): void => {
    if (size([a, b, c]) < 2e-6) return;
    // in (d, y, z) the outside lies to the left of "back, then up"
    const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(n[0], n[1], n[2]) * (up ? 1 : -1);
    out.push({ p: [a, b, c], mat, out: [n[0] / l, n[1] / l, n[2] / l], cut });
  };
  for (let i = 0; i + 1 < ts.length; i++) for (let r = 0; r + 1 < rows; r++) {
    const mat = paint(ts[i]!, r);
    if (mat === null) continue;
    const a = at(ts[i]!, r), b = at(ts[i + 1]!, r), c = at(ts[i + 1]!, r + 1), e = at(ts[i]!, r + 1);
    // the shorter diagonal bends the quad the least
    const p = sub(c, a), q = sub(e, b);
    if (dot(p, p) <= dot(q, q)) { add(a, b, c, mat); add(a, c, e, mat); } else { add(a, b, e, mat); add(b, c, e, mat); }
  }
  return out;
}
const CHEEK_ROWS = [EDGE, CHEEK, LEDGE, corner(BUMPER_TOP), inward(BUMPER_TOP, BUMPER_FOOT, 0.12), inward(BUMPER_FOOT, BUMPER_TOP, 0.12), corner(BUMPER_FOOT), WHITE_FOOT].map((k) => curve(k));
const SKIRT_ROWS = [WHITE_FOOT, YELLOW_TOP, YELLOW_FOOT].map((k) => curve(k));
/** The coupler recess's half width: the net's first cells there stay open. */
const RECESS_T = 1;
const hoodTris = (): Tri[] => net(STATIONS, HOOD_ROWS.length, (t, r) => hood(t, HOOD_ROWS[r]!), true, (t, r) => hoodPaint(t, HOOD_ROWS[r]!), false);
const cheekTris = (): Tri[] => [
  ...net(STATIONS, CHEEK_ROWS.length, (t, r) => CHEEK_ROWS[r]!(t), false, (t, r) => (t < RECESS_T && r >= 2 ? null : "white"), true),
  ...net(STATIONS.filter((t) => t <= SKIRT_END), SKIRT_ROWS.length, (t, r) => SKIRT_ROWS[r]!(t), false, (_t, r) => (r === 0 ? "navy" : "yellow"), false),
];

/** A flat polygon's parts left and right of the line a -> b as seen in a view. */
function split(poly: readonly Vec3[], view: View, a: Pt, b: Pt): [Vec3[], Vec3[]] {
  const dx = b[0] - a[0], dy = b[1] - a[1], eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const at = poly.map((p) => { const q = seen(p, view); return dx * (q[1] - a[1]) - dy * (q[0] - a[0]); });
  const left: Vec3[] = [], right: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, p = poly[i]!, q = poly[j]!, s = at[i]!, t = at[j]!;
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Vec3 = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}
/** Flat convex pieces of one triangle joined along their shared edges while they stay convex (n the triangle's normal). */
function joined(pieces: readonly Vec3[][], n: Vec3): Vec3[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 2e-6;
  const join = (p: readonly Vec3[], q: readonly Vec3[]): Vec3[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Vec3[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turns = ring.map((b, k): number => {
        const u = sub(b, ring[(k + ring.length - 1) % ring.length]!), v = sub(ring[(k + 1) % ring.length]!, b);
        return dot(cross(u, v), n) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]) + 1e-12);
      });
      if (turns.some((t) => t < -0.004)) return null;
      const lean = ring.filter((_, k) => turns[k]! > 0.0008);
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

/** Up to here back a triangle takes the paint seen from ahead, from here back the paint seen from the side. */
const FRONT_END = 0.62;

/** A field of this paint is left open: a hole through the net. */
export const OPEN = "";
/** A net painted with fields cut into its `cut` triangles, the first field over the later ones: one-sided triangles on both halves. `frontEnd`: how far back a triangle takes the paint seen from ahead, from there on the paint seen from the side. */
export function paintNet(m: MeshBuilder, X: At, tris: readonly Tri[], paint: readonly Field[], frontEnd: number): void {
  const e = Math.sign(X(0) - X(1));
  const fields = paint.map((f) => ({ mat: f.mat, parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }) }));
  const found = new Map<string, Array<{ p: readonly [Vec3, Vec3, Vec3]; out: Vec3 }>>();
  const put = (mat: string, poly: readonly Vec3[], out: Vec3): void => {
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) list.push({ p: [poly[0]!, poly[k]!, poly[k + 1]!], out });
    found.set(mat, list);
  };
  for (const t of tris) {
    if (!t.cut) { put(t.mat, t.p, t.out); continue; }
    const n0 = cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    const back = Math.min(t.p[0][0], t.p[1][0], t.p[2][0]), last = Math.max(t.p[0][0], t.p[1][0], t.p[2][0]);
    let rest: Vec3[][] = [[...t.p]];
    for (const f of fields) {
      const near = f.parts.filter((p) => {
        if (p.view === "front" ? back > frontEnd : last < frontEnd) return false;
        const q = t.p.map((v) => seen(v, p.view)), u = q.map((v) => v[0]), w = q.map((v) => v[1]);
        return Math.min(...u) < p.a1 && Math.max(...u) > p.a0 && Math.min(...w) < p.b1 && Math.max(...w) > p.b0;
      });
      if (!near.length || !rest.length) continue;
      const next: Vec3[][] = [];
      for (const piece of rest) {
        const inside: Vec3[][] = [];
        let left: Vec3[][] = [piece];
        for (const { view, poly } of near) {
          const kept: Vec3[][] = [];
          for (const q of left) {
            let cut: Vec3[] = q;
            for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, view, poly[k]!, poly[(k + 1) % poly.length]!)[0];
            if (cut.length < 3 || size(cut) < 1e-7 || Math.abs(areaOf(cut.map((v) => seen(v, view)))) < 1e-8) { kept.push(q); continue; }
            inside.push(cut);
            let g: Vec3[] = q;
            for (let k = 0; k < poly.length && g.length > 2; k++) {
              const [a1, r1] = split(g, view, poly[k]!, poly[(k + 1) % poly.length]!);
              if (r1.length > 2 && size(r1) > 1e-7) kept.push(r1);
              g = a1;
            }
          }
          left = kept;
        }
        if (!inside.length) { next.push(piece); continue; }
        const gone = inside.reduce((s, q) => s + size(q), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece, t.out);
        else { for (const q of joined(inside, n)) put(f.mat, q, t.out); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put(t.mat, piece, t.out);
  }
  for (const [mat, list] of found) if (mat !== OPEN) m.scope(mat, () => {
    for (const s of [1, -1]) for (const t of list) m.facets(mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.out[0], t.out[1], s * t.out[2]]);
  });
}

/** Places on the net seen from the side at (d, y) or from ahead at (z, y), `proud` off its facet, on side s (from ahead z carries its sign). */
export type Place = (view: View, p: Pt, s: number, proud: number) => Vec3;
export function placer(X: At, tris: readonly Tri[]): Place {
  const e = Math.sign(X(0) - X(1));
  return (view, p, s, proud) => {
    const front = view === "front", q: Pt = front ? [Math.abs(p[0]), p[1]] : p, sd = front ? (p[0] < 0 ? -1 : 1) : s;
    let best: Vec3 = front ? [0, q[1], q[0]] : [q[0], q[1], BODY.W], n: Vec3 = [0, 0, 1], score = -99;
    for (const t of tris) {
      const [a, b, c] = t.p, i = front ? 2 : 0;
      if (facetMisses(q[0], q[1], a[i], a[1], b[i], b[1], c[i], c[1])) continue;
      const A = seen(t.p[0], view), B = seen(t.p[1], view), C = seen(t.p[2], view), all = areaOf([A, B, C]);
      if (Math.abs(all) < 1e-9) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at = [0, 1, 2].map((i) => t.p[0][i]! * k0 + t.p[1][i]! * k1 + t.p[2][i]! * k2);
      const near = front ? -at[0]! : at[2]!;
      if (near <= score) continue;
      score = near;
      best = [at[0]!, at[1]!, at[2]!];
      n = t.out;
    }
    // d runs back, x ahead
    return [X(best[0] + n[0] * proud) + 0 * e, best[1] + n[1] * proud, sd * (best[2] + n[2] * proud)];
  };
}

/** Polylines as bars `w` wide, triangles in (u, v). */
export function bars(paths: ReadonlyArray<readonly Pt[]>, w: number, closed = false): Pt[] {
  const out: Pt[] = [];
  for (const p of paths) for (const q of line("side", p, w, closed)) for (let i = 1; i + 1 < q.poly.length; i++) out.push(q.poly[0]!, q.poly[i]!, q.poly[i + 1]!);
  return out;
}
/** The Ceske drahy mark, C and D of two parallel lines each (traced from the Hulin photograph, 4.8 mm a pixel): paths centred on (0, 0), 0.5 by 0.285 m. */
export const CD_MARK: ReadonlyArray<readonly Pt[]> = [
  [[-0.215, 0.125], [-0.055, 0.125]],
  [[-0.05, 0.075], [-0.165, 0.075], [-0.205, 0.055], [-0.232, 0.005], [-0.225, -0.05], [-0.195, -0.095], [-0.14, -0.125], [0.155, -0.125], [0.2, -0.1], [0.228, -0.055], [0.232, 0.0], [0.21, 0.055], [0.175, 0.095], [0.13, 0.12], [0.085, 0.125], [-0.008, 0.125], [-0.008, -0.055]],
  [[-0.05, 0.03], [-0.15, 0.03], [-0.175, 0.005], [-0.178, -0.04], [-0.155, -0.07], [-0.125, -0.082], [0.12, -0.082], [0.155, -0.06], [0.175, -0.01], [0.16, 0.04], [0.13, 0.075], [0.1, 0.08], [0.04, 0.08], [0.04, -0.055]],
];
export const CD_STROKE = 0.034;

function details(m: MeshBuilder, X: At): void {
  const on = placer(X, [...hoodTris(), ...cheekTris()]), e = Math.sign(X(0) - X(1));
  /** Triangles seen from ahead [z, y], or from the side s [d, y], laid on the net. */
  const lay = (mat: string, view: View, tris: readonly Pt[], s: number, proud: number): void => {
    m.facets(mat, tris.map((p) => on(view, p, s, proud)), view === "front" ? [e, 0.4, 0] : [0, 0, s]);
  };
  const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
  const box = (a: number, b: number, c: number, d: number): Pt[] => [[a, c], [b, c], [b, d], [a, d]];
  m.scope("emblem", () => {
    // read from ahead: the viewer's left is +Z where the car looks along +X
    lay("logoWhite", "front", bars(CD_MARK, CD_STROKE).map((p): Pt => [e * (0.0 - p[0]), 2.3 + p[1]]), 1, 0.009);
    lay("logoWhite", "front", strokeText(NUMBER, 0, 0, 0.084, 0.055, 0.0165, false, 0.018).map((t): Pt => [e * (0.305 - t[0]), 1.99 + t[1]]), 1, 0.009);
    // the maker's sail over the lip
    lay("logoWhite", "front", bars([[[-0.075, 0], [0.075, 0], [0.04, 0.035], [-0.02, 0.05], [-0.07, 0.05], [-0.075, 0]]], 0.009).map((p): Pt => [-e * p[0], 1.78 + p[1]]), 1, 0.009);
    lay("logoWhite", "front", fan([[-0.05, 1.79], [0.03, 1.79], [0.0, 1.808], [-0.05, 1.808]].map((p): Pt => [-e * p[0]!, p[1]!])), 1, 0.009);
  });
  m.scope("panel vents", () => {
    for (const s of [1, -1]) {
      for (let k = 0; k < 4; k++) { const z = 0.32 + k * 0.055; lay("slot", "front", fan([[z, 2.155], [z + 0.03, 2.155], [z + 0.137, 2.305], [z + 0.107, 2.305]].map((p): Pt => [s * p[0]!, p[1]!])), 1, 0.008); }
      lay("groove", "front", fan(box(0.44, 0.66, 2.455, 2.478).map((p): Pt => [s * p[0], p[1]])), 1, 0.01);
    }
  });
  m.scope("display text", () => {
    // the destination's amber dots behind the glass, a row of short words
    const row: ReadonlyArray<readonly [number, number]> = [[0.42, 0.13], [0.24, 0.06], [0.13, 0.42]];
    for (const [z, w] of row) lay("displayLit", "front", fan(box(z - w, z, 3.36, 3.405).map((p): Pt => [e * p[0], p[1]])), 1, 0.006);
  });
  m.scope("roof lamp", () => {
    const c = hood(6.75, 1);
    const ring = ngon(12, 0.11, 0, 0, 0).map((p): Pt => [p[0], p[1] * 0.75]);
    const slope = (hood(6.9, 1)[1] - hood(6.6, 1)[1]) / (hood(6.9, 1)[0] - hood(6.6, 1)[0]);
    const pts: Vec3[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!, at = (p: Pt): Vec3 => [X(c[0] + p[1]), c[1] + slope * p[1] + 0.012, p[0]];
      pts.push([X(c[0]), c[1] + 0.03, 0], at(a), at(b));
    }
    m.facets("lampHead", pts, [0, 1, 0]);
  });
  m.scope("wiper", () => {
    // the one big wiper from the viewer's right
    const p = (z: number, y: number, o: number): Vec3 => on("front", [-e * z, y], 1, o);
    m.rod("rubber", p(0.46, 2.52, 0.03), p(0.47, 2.82, 0.035), 0.014, 4);
    m.rod("rubber", p(0.47, 2.82, 0.035), p(0.45, 3.12, 0.03), 0.014, 4);
    m.rod("rubber", p(0.15, 2.5, 0.03), p(0.465, 2.8, 0.06), 0.013, 6);
    m.rod("rubber", p(0.24, 2.5, 0.03), p(0.47, 2.76, 0.055), 0.008, 4);
    m.rod("rubber", p(0.15, 2.49, 0.0), p(0.15, 2.49, 0.05), 0.026, 8);
  });
  m.scope("hood handrails", () => {
    for (const s of [1, -1]) {
      const p = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
      const r: Vec3[] = [p(0.5, 2.06, 1.16), p(0.47, 2.09, 1.245), p(0.3, 1.965, 1.2), p(0.12, 1.83, 1.07), p(0.08, 1.77, 0.98), p(0.12, 1.77, 0.88)];
      for (let i = 0; i + 1 < r.length; i++) m.rod("navy", r[i]!, r[i + 1]!, 0.014, 6);
    }
  });
  m.scope("cameras", () => {
    for (const s of [1, -1]) {
      const at = (r: number): Array<[number, number]> => ngon(8, r, 0, s * 1.42, 2.965).map((q): [number, number] => [q[0], q[1]]);
      m.sweep("cameraBlue", "x", at(0.028), X(3.66), at(0.058), X(3.6));
      m.sweep("cameraBlue", "x", at(0.058), X(3.6), at(0.05), X(3.47));
      block(m, "navy", Math.min(X(3.5), X(3.64)), Math.max(X(3.5), X(3.64)), 2.945, 2.985, ...side(s, 1.39, 1.43));
    }
  });
  m.scope("cab plates", () => {
    for (const s of [1, -1]) {
      lay("logoWhite", "side", fan(box(2.0, 2.09, 1.91, 2.05)), s, 0.006);
      lay("navy", "side", strokeText("2", 0, 0, 0.1, 0.052, 0.01, false, 0.018).map((t): Pt => [2.045 - s * e * (t[0] - 0.028), 1.93 + t[1]]), s, 0.01);
      lay("signGreen", "side", fan(box(2.0, 2.09, 1.76, 1.88)), s, 0.006);
      lay("logoWhite", "side", [...fan(box(2.036, 2.054, 1.78, 1.86)), ...fan(box(2.013, 2.077, 1.81, 1.83))], s, 0.01);
      // the maker's mark by the seam, the plug's plate over the skirt
      lay("navy", "side", bars([[[0, 0.06], [0, 0.125], [0.2, 0.115], [0.33, 0.075], [0.37, 0.045]]], 0.012).map((p): Pt => [3.68 - p[0], 1.14 + p[1]]), s, 0.005);
      lay("navy", "side", strokeText("Pesa", 0, 0, 0.07, 0.058, 0.02, false, 0.013).map((t): Pt => [(s * e > 0 ? 3.68 : 3.38) - s * e * t[0], 1.14 + t[1]]), s, 0.005);
      lay("logoWhite", "side", fan(box(2.22, 2.36, 1.06, 1.12)), s, 0.005);
      // the flap in the skirt with its sockets
      lay("seam", "side", bars([box(1.6, 1.96, 0.5, 0.77)], 0.01, true), s, 0.004);
      lay("slot", "side", fan(box(1.65, 1.9, 0.61, 0.7)), s, 0.005);
      lay("signGreen", "side", fan(box(1.7, 1.85, 0.625, 0.685)), s, 0.009);
      for (let k = 0; k < 3; k++) lay("logoWhite", "side", fan(box(1.655 + k * 0.09, 1.705 + k * 0.09, 0.535, 0.57)), s, 0.005);
    }
  });
}

/** The bumpers' slats, the open recess between them and the coupler in it under its red cover, the skirt's inside. */
function front(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const e = Math.sign(X(0) - X(1));
  m.scope("bumper slats", () => {
    for (const s of [1, -1]) for (let k = 0; k < 9; k++) {
      // a rib with a sloping upper face, casting its line across the bumper and round its corner
      const y = 0.765 + k * 0.055;
      const rib = (d: number, y0: number): Vec3[] => [[0.6, 0], [0.96, 0.004], [1.09, 0.036]].map((q): Vec3 => [X(q[1]! + d), y0, s * q[0]!]);
      const a = rib(0.168, y), b = rib(0.146, y + 0.004), c = rib(0.168, y + 0.032);
      for (const i of [0, 1]) {
        m.facets("rib", [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!], [0, -1, 0]);
        m.facets("white", [b[i]!, b[i + 1]!, c[i + 1]!, b[i]!, c[i + 1]!, c[i]!], [e, 0.5, 0]);
      }
    }
  });
  m.scope("recess", () => {
    const z = 0.555, d1 = 0.95, y0 = 0.72, y1 = 1.42;
    const q = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, mat: string, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d].map((p): Vec3 => [X(p[0]), p[1], p[2]]), n);
    q([d1, y0, -z], [d1, y0, z], [d1, y1, z], [d1, y1, -z], "recess", [e, 0, 0]);
    q([0.17, 0.745, -z], [0.17, 0.745, z], [d1, y0, z], [d1, y0, -z], "recess", [0, 1, 0]);
    q([0.06, 1.435, -z], [0.06, 1.435, z], [d1, y1, z], [d1, y1, -z], "recess", [0, -1, 0]);
    for (const s of [1, -1]) {
      q([0.17, y0, s * z], [0.42, y0, s * z], [0.42, 1.42, s * z], [0.17, 1.34, s * z], "white", [0, 0, -s]);
      q([0.42, y0, s * z], [d1, y0, s * z], [d1, y1, s * z], [0.42, y1, s * z], "recess", [0, 0, -s]);
    }
    for (const s of [1, -1]) q([0.17, y0, s * z], [0.21, 0.665, s * z], [0.45, 0.545, s * z], [0.45, y0, s * z], "white", [0, 0, -s]);
    // the white beam under it with its load plate and the flap's joint
    cube("white", 0.37, 0.5, 0.543, 0.745, -0.553, 0.553);
    const plate = ellipse([e * 0.33, 0.65], [0.1, 0.045], 14), pts: Vec3[] = [], ring: Vec3[] = [];
    for (let i = 1; i + 1 < plate.length; i++) for (const p of [plate[0]!, plate[i]!, plate[i + 1]!]) { ring.push([X(0.366), p[1], p[0]]); pts.push([X(0.362), 0.65 + (p[1] - 0.65) * 0.82, e * 0.33 + (p[0] - e * 0.33) * 0.9]); }
    m.facets("navy", ring, [e, 0, 0]);
    m.facets("white", pts, [e, 0, 0]);
    m.facets("navy", strokeText("1500", 0, 0, 0.036, 0.022, 0.012, false, 0.007).map((t): Vec3 => [X(0.358), 0.632 + t[1], e * (0.395 - t[0])]), [e, 0, 0]);
    cube("seam", 0.366, 0.38, 0.57, 0.735, -0.004, 0.004);
    // the hoses and the cocks, red and yellow, over the coupler
    for (const [mat, w] of [["couplerRed", 0.1], ["cockYellow", -0.2]] as const) { cube(mat, 0.2, 0.24, 1.27, 1.4, e * w - 0.025, e * w + 0.025); m.rod("couplerSteel", [X(0.22), 1.39, e * w], [X(0.5), 1.39, e * w], 0.02, 6); }
    m.rod("couplerSteel", [X(0.35), 1.38, -0.5], [X(0.35), 1.38, 0.5], 0.018, 6);
    for (const s of [1, -1]) {
      const h: Vec3[] = [[X(0.35), 1.36, s * 0.42], [X(0.25), 1.1, s * 0.47], [X(0.2), 0.92, s * 0.38], [X(0.05), 0.9, s * 0.24]];
      for (let i = 0; i + 1 < h.length; i++) m.rod("rubber", h[i]!, h[i + 1]!, 0.022, 6);
    }
  });
  m.scope("coupler", () => {
    // the shank, the head's housing, its electric contacts' silver box, the red cover hooked over it
    const c = ngon(10, 0.1, 0, 0, 1.0).map((p): [number, number] => [p[0], p[1]]);
    m.sweep("couplerDark", "x", c, X(-0.1), c, X(0.95));
    cube("caseGrey", -0.26, 0.1, 0.89, 1.12, -0.17, 0.2);
    cube("couplerDark", -0.2, 0.02, 0.8, 0.86, -0.12, 0.16); cube("couplerDark", 0.12, 0.3, 0.88, 1.12, -0.16, 0.18);
    cube("couplerSteel", -0.3, -0.04, 1.2, 1.25, -0.18, 0.18);
    // the cover: a sloped face under a straight head, open behind
    const zc: readonly [number, number] = e > 0 ? [-0.28, 0.22] : [-0.22, 0.28];
    const side0: Array<[number, number]> = [[X(-0.22), 0.78], [X(-0.5), 0.79], [X(-0.5), 0.86], [X(-0.44), 1.03], [X(-0.44), 1.19], [X(-0.42), 1.21], [X(-0.22), 1.21]];
    m.sweep("couplerRed", "z", side0, zc[0], side0, zc[1]);
    m.rod("couplerSteel", [X(-0.38), 0.76, e * -0.1], [X(-0.46), 0.62, e * -0.3], 0.018, 6);
    m.rod("couplerDark", [X(-0.488), 0.815, -0.12], [X(-0.488), 0.815, 0.1], 0.011, 4);
  });
  m.scope("skirt inside", () => {
    // the skirt's own thickness along its slanted rear edge, its back and the floor over it: no daylight under the cab
    const last = SKIRT_ROWS.map((k) => k(SKIRT_END));
    for (const s of [1, -1]) for (let i = 0; i + 1 < last.length; i++) {
      const a = last[i]!, b = last[i + 1]!, at = (p: Vec3, z: number): Vec3 => [X(p[0]), p[1], s * z];
      m.facets(i === 0 ? "navy" : "yellow", [at(a, a[2]), at(b, b[2]), at(b, 1.2), at(a, a[2]), at(b, 1.2), at(a, 1.2)], [-e, 0, 0]);
    }
    const foot: Vec3[] = [], ts = STATIONS.filter((t) => t <= SKIRT_END), y = 0.33;
    const c: Vec3 = [X(1.6), y, 0];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) {
      const p = SKIRT_ROWS[1]!(ts[i]!), q = SKIRT_ROWS[1]!(ts[i + 1]!);
      foot.push(c, [X(p[0] + 0.03), y, s * Math.max(0, p[2] - 0.03)], [X(q[0] + 0.03), y, s * (q[2] - 0.03)]);
    }
    m.facets("under", foot, [0, -1, 0]);
    // the bulkhead behind it and the ceiling over the wheels
    cube("under", 2.02, 2.1, 0.44, 1.0, -1.34, 1.34);
    cube("under", 2.1, JOIN - 0.02, 1.03, 1.08, -1.4, 1.4);
    for (const s of [1, -1]) cube("under", 2.1, JOIN - 0.02, 0.99, 1.04, ...side(s, 1.36, 1.405));
  });
}

/** The nose from its lip to the seam behind the cab, X the place of d. */
export function drawSharkNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => paintNet(m, X, [...hoodTris(), ...cheekTris()], fieldsOf(), FRONT_END));
    front(m, X);
    details(m, X);
  });
}
