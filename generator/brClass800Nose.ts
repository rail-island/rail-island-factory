// The nose of the Class 800 (Hitachi AT300: the 800, 801 and 802 share it), from the coupler cover's
// front to the joint ahead of the cab door: the tall blunt cover on its low foot, one line rising through
// the yellow panel and the windscreen into the crown, the slanted lamp units, the grey valance, and
// both liveries' paint. See docs/models/uk-trains.md.
//
// Measured with cameras fitted together to seven photographs (assets/br-class-800/SOURCES.md): the
// Azumas at Leeds (two), Northallerton, Edinburgh and Hornsey, GWR's sets at Bath Spa and Kentish Town;
// 38 points, mostly within 3 px of 1280 px pictures. The paint's edges were followed in two to four of
// them. d metres run back from the tip, y up from the rail, z out from the centre line.
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type At = (d: number) => number;
export type C800Paint = "gwr" | "azuma";

/** The cars' section behind the nose: half width, its height, the shoulder, the crown, the lower edge and the sole bar's foot, their half widths over W. */
export const BODY = { W: 1.35, Y: 1.75, S: 3.05, C: 3.65, lean: 0.918, A: 0.985, B: 0.9, wa: 0.904, wl: 0.889, roofPower: 1.65, arc: 8 } as const;
/** Where the nose ends: between the cab's side window and the cab door. */
export const JOIN = 3.4;
/** The crown still rises behind the joint: [d behind the joint, height]. */
export const CROWN_RISE: Pt[] = [[0, 3.565], [0.3, 3.62], [0.6, BODY.C]];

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

// ---------------------------------------------------------------------------
// the surface: d behind the tip, u round the section - 0 the crown, 1 the shoulder, 2 the widest
// height, 3 the lower edge, 4 the centre line below

const TIP = 1.0;
/** Behind this the section stands open below: the edge the grey valance hangs from. */
const COVER_END = 0.64;
/** The centre line's top: the cover's blunt front, the yellow panel, the screen raked at 37 degrees, the crown. */
const TOP = smooth([[0, TIP], [0.01, 1.07], [0.04, 1.135], [0.1, 1.215], [0.2, 1.325], [0.33, 1.465], [0.45, 1.6], [0.53, 1.68], [0.8, 1.87], [1.05, 2.045], [1.24, 2.185], [1.4, 2.31], [1.64, 2.5], [1.92, 2.725], [2.19, 2.92], [2.36, 3.035], [2.62, 3.205], [2.855, 3.34], [3.09, 3.455], [3.25, 3.52], [JOIN, CROWN_RISE[0]![1]]]);
const BOTTOM = smooth([[0, TIP], [0.01, 0.9], [0.04, 0.805], [0.1, 0.71], [0.2, 0.625], [0.35, 0.54], [0.5, 0.48], [COVER_END, 0.435]]);
const HALF = smooth([[0, 0], [0.012, 0.21], [0.04, 0.35], [0.08, 0.46], [0.14, 0.56], [0.24, 0.655], [0.4, 0.745], [0.62, 0.84], [0.72, 0.9], [0.85, 0.955], [1, 0.995], [1.2, 1.045], [1.6, 1.135], [2.1, 1.205], [2.6, 1.27], [3, 1.32], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.6, 1.08], [1, 1.25], [1.6, 1.45], [2.4, 1.62], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.3, 1.06], [0.6, 1.16], [0.8, 1.4], [1.03, 1.7], [1.2, 1.87], [1.5, 2.05], [2, 2.35], [2.4, 2.6], [2.9, 2.85], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder: round over the cover, nearly flat across at the screen's foot, falling to the roof's own. */
const CREST = smooth([[0, 2.2], [0.3, 2.4], [0.6, 2], [0.8, 2.3], [1.03, 2.7], [1.2, 3.4], [1.5, 4.8], [2, 3.8], [2.4, 2.8], [2.9, 2], [JOIN, BODY.roofPower]]);
const LEAN = smooth([[0, 1], [0.6, 1], [1.03, 0.945], [1.5, 0.925], [2.4, 0.925], [JOIN, BODY.lean]]);
/** The body's lower edge behind the cover, over the valance: its height and half width. */
const EDGE_Y = smooth([[COVER_END, 0.487], [0.72, 0.55], [0.79, 0.59], [0.91, 0.65], [1.04, 0.72], [1.17, 0.8], [1.31, 0.87], [1.44, 0.93], [1.6, 0.972], [1.75, BODY.A], [JOIN, BODY.A]]);
const EDGE_Z = smooth([[COVER_END, 0.42], [0.72, 0.58], [0.79, 0.66], [0.91, 0.75], [1.04, 0.835], [1.17, 0.915], [1.31, 0.99], [1.44, 1.055], [1.6, 1.11], [1.75, 1.14], [2.4, 1.19], [JOIN, BODY.W * BODY.wa]]);

/** How the side curves in to that edge; straight at the joint, as the body's. */
const BEND = smooth([[1.4, 2.2], [2.2, 1.6], [JOIN, 1]]);

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const y = WAIST(d), v = Math.min(1, u - 2);
  // the cover's belly closes round to the centre line; behind it the side curves in to its open edge
  const b = ((u <= 3 ? (u - 2) * 0.66 : 0.66 + 0.34 * (u - 3)) * Math.PI) / 2, y0 = BOTTOM(d);
  const round: Pt = [y - (y - y0) * Math.sin(b), w * Math.max(0, Math.cos(b)) ** 0.85];
  const ye = EDGE_Y(d), ze = EDGE_Z(d), open: Pt = [y + (ye - y) * v, u <= 3 ? ze + (w - ze) * (1 - v ** BEND(d)) : ze * (4 - u)];
  const t = Math.max(0, Math.min(1, (d - 0.5) / 0.22)), k = t * t * (3 - 2 * t);
  return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

const ROWS: readonly number[] = [0, 0.012, 0.035, 0.07, 0.12, 0.19, 0.28, 0.39, 0.5, 0.61, 0.72, 0.85, 1, 1.15, 1.32, 1.5, 1.75, 2, 2.3, 2.6, 2.9, 3.15, JOIN];
/** Over the shoulder in the roof arc's own steps, so that the joint closes on the body. */
const COLUMNS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 2, 2.22, 2.44, 2.66, 2.85, 3, 3.5, 4];

// ---------------------------------------------------------------------------
// the paint's outlines

/** What a field is seen from: the side [d, y], above [z, d] or ahead [z, y]. */
type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
interface Part { view: View; poly: Pt[] }
/** `d`: the only stretch of the nose the field may paint (what is seen from ahead ends with the face). */
interface Field { mat: string; parts: Part[]; d?: Pt }

/** The windscreen's black surround and the glass in it, from ahead (the half). */
const SURROUND: readonly Pt[] = [[0, 2.008], [0.245, 2.013], [0.467, 2.028], [0.68, 2.063], [0.697, 2.27], [0.727, 2.55], [0.76, 2.835], [0.774, 2.972], [0.695, 3.0], [0.5, 3.06], [0.28, 3.1], [0, 3.115]];
const GLASS: readonly Pt[] = [[0, 2.163], [0.32, 2.168], [0.6, 2.18], [0.64, 2.21], [0.658, 2.42], [0.683, 2.69], [0.702, 2.93], [0.62, 2.98], [0.42, 3.034], [0.14, 3.064], [0, 3.066]];
/** The edge of the yellow panel and cover, from the cover's foot up to the screen's corner, from ahead. */
const YELLOW: readonly Pt[] = [[0.42, 0.46], [0.447, 0.65], [0.478, 0.9], [0.532, 1.2], [0.6, 1.53], [0.645, 1.81], [0.68, 2.063]];
/** The Azuma's white line outside it. */
const WHITE_LINE: readonly Pt[] = [[0.462, 0.46], [0.485, 0.65], [0.52, 0.9], [0.58, 1.2], [0.625, 1.44], [0.66, 1.6], [0.7, 1.85], [0.72, 2.06]];
/** A lamp's dark pane from ahead, and its border. */
const LAMP: readonly Pt[] = [[1.015, 2.032], [0.727, 1.977], [0.664, 1.548], [0.885, 1.612], [0.93, 1.71]];
const LAMP_RIM: readonly Pt[] = [[1.075, 2.06], [1.035, 2.088], [0.69, 2.02], [0.615, 1.56], [0.64, 1.475], [0.93, 1.578], [0.995, 1.69]];
/** The coupler cover's seam: over its top from ahead (the half), down its side [d, y], round its foot from ahead. */
const SEAM_TOP: readonly Pt[] = [[0, 1.69], [0.15, 1.677], [0.28, 1.645], [0.42, 1.595], [0.55, 1.54], [0.615, 1.505]];
const SEAM_SIDE: readonly Pt[] = [[0.585, 1.51], [0.61, 1.38], [0.628, 1.2], [0.636, 1.0], [0.638, 0.8], [0.634, 0.6]];
const SEAM_FOOT: readonly Pt[] = [[0.64, 0.6], [0.5, 0.505], [0.41, 0.482]];
/** The cab's side window [d, y]: the Azuma's black field and its pane; the GWR's darker field, the rubber and the pane. */
const BLACK_TOP: readonly Pt[] = [[1.71, 2.155], [1.84, 2.26], [1.98, 2.37], [2.12, 2.47], [2.28, 2.565], [2.46, 2.66], [2.63, 2.745], [2.8, 2.82], [2.97, 2.888], [3.1, 2.933], [3.19, 2.95], [3.25, 2.935], [3.285, 2.89], [3.3, 2.8]];
const BLACK_LOW: readonly Pt[] = [[1.71, 2.155], [1.84, 2.21], [1.98, 2.255], [2.12, 2.285], [2.28, 2.305], [2.46, 2.323], [2.63, 2.33], [2.8, 2.336], [2.97, 2.37], [3.1, 2.42], [3.19, 2.49], [3.25, 2.59], [3.285, 2.69], [3.3, 2.8]];
const PANE_AZUMA: readonly Pt[] = [[2.36, 2.485], [2.42, 2.57], [2.68, 2.7], [3.0, 2.83], [3.12, 2.85], [3.18, 2.78], [3.17, 2.66], [3.1, 2.53], [2.99, 2.475], [2.7, 2.462], [2.42, 2.462]];
const SHAPE_GWR: readonly Pt[] = [[3.4, 2.985], [3.36, 2.77], [3.24, 2.58], [3.05, 2.46], [2.73, 2.385], [2.33, 2.315], [2.03, 2.25], [1.77, 2.225], [2.05, 2.41], [2.33, 2.575], [2.73, 2.74], [3.21, 2.925]];
const GASKET: readonly Pt[] = [[3.27, 2.875], [3.23, 2.9], [3.0, 2.83], [2.76, 2.74], [2.52, 2.645], [2.34, 2.565], [2.315, 2.5], [2.41, 2.445], [2.95, 2.42], [3.05, 2.45], [3.16, 2.57], [3.25, 2.77]];
const PANE_GWR: readonly Pt[] = [[3.21, 2.85], [3.0, 2.785], [2.76, 2.695], [2.52, 2.6], [2.395, 2.545], [2.38, 2.51], [2.43, 2.48], [2.68, 2.47], [2.95, 2.46], [3.03, 2.49], [3.12, 2.6], [3.19, 2.74]];
/** The Azuma's sweep [d, y]: the red's upper edge, its lower edge with the white line under it, the grey line's two edges; on behind the joint in brClass800Car.ts. */
export const RED_TOP: readonly Pt[] = [[1.1, 2.0], [1.22, 2.1], [1.35, 2.215], [1.47, 2.3], [1.61, 2.4], [1.77, 2.505], [1.93, 2.605], [2.09, 2.695], [2.26, 2.775], [2.43, 2.84], [2.61, 2.895], [2.78, 2.945], [2.96, 2.985], [3.13, 3.013], [3.3, 3.025], [JOIN, 3.027]];
const RED_LOW: readonly Pt[] = [[1.1, 1.9], [1.3, 1.95], [1.47, 2.0], [1.58, 2.04], [1.65, 2.08], [1.73, 2.125], [1.84, 2.18], [1.95, 2.22], [2.08, 2.25], [2.2, 2.27], [2.4, 2.282], [2.62, 2.274], [2.79, 2.258], [2.96, 2.232], [3.13, 2.2], [3.31, 2.168], [JOIN, 2.15]];
const GREY_TOP: readonly Pt[] = [[1.2, 1.63], [1.33, 1.79], [1.47, 1.92], [1.58, 1.98], [1.73, 2.055], [1.84, 2.11], [1.95, 2.155], [2.08, 2.185], [2.2, 2.202], [2.4, 2.212], [2.62, 2.205], [2.79, 2.188], [2.96, 2.163], [3.13, 2.132], [3.31, 2.1], [JOIN, 2.085]];
const GREY_LOW: readonly Pt[] = [[1.2, 1.62], [1.33, 1.735], [1.49, 1.85], [1.59, 1.9], [1.7, 1.945], [1.81, 1.98], [1.91, 2.0], [2.03, 2.014], [2.2, 2.02], [2.5, 2.02], [2.85, 2.01], [3.02, 2.0], [3.2, 1.98], [JOIN, 1.958]];
export const SWEEP_AT_JOIN = { red: [2.15, 3.027], grey: [1.958, 2.085] } as const;
/** The front of the white flank [d, y]: the red cover's side ends on it, and runs on thin along the foot. */
const WHITE_FRONT: readonly Pt[] = [[1.09, 1.68], [0.98, 1.55], [0.9, 1.46], [0.82, 1.36], [0.76, 1.27], [0.72, 1.18], [0.712, 1.12], [0.725, 1.06], [0.76, 1.005], [0.83, 0.97], [0.94, 0.947], [1.09, 0.938], [1.3, 0.942], [1.5, 0.958], [1.68, 0.985]];
/** The orange line [d, y] from the screen's corner to the joint, and from ahead over the screen, looping round the roof lamp (the Azuma) or ending beside it (GWR). */
const ORANGE_SIDE: readonly Pt[] = [[2.32, 2.965], [2.45, 2.98], [2.67, 3.012], [2.88, 3.045], [3.15, 3.075], [JOIN, 3.09]];
const ORANGE_AZUMA: readonly Pt[] = [[0.776, 2.985], [0.59, 3.045], [0.39, 3.098], [0.24, 3.134], [0.24, 3.32], [0.2, 3.405], [0.11, 3.436], [0, 3.44]];
const ORANGE_GWR: readonly Pt[] = [[0.776, 2.985], [0.59, 3.045], [0.39, 3.098], [0.26, 3.124]];
export const ORANGE_AT_JOIN = 3.09;
/** The Azuma's dark cap over the screen, from above [z, d]: it runs back over the crown, narrowing. */
const CAP: readonly Pt[] = [[0.774, 2.28], [0.785, 2.55], [0.793, 2.83], [0.795, 3.05], [0.79, 3.25], [0.785, JOIN]];
export const CAP_AT_JOIN = 0.785;
/** The roof lamp's box over the screen, from ahead. */
const ROOF_BOX: readonly Pt[] = [[0, 3.165], [0.13, 3.165], [0.158, 3.2], [0.158, 3.35], [0.13, 3.39], [0, 3.392]];
/** The hatch behind the lamp and the seam down the flank [d, y]. */
const HATCH: readonly Pt[] = [[1.615, 1.815], [1.625, 1.51], [1.2, 1.515], [1.565, 1.84]];
const FLANK_SEAM: readonly Pt[] = [[1.67, 0.96], [1.66, 1.5], [1.645, 2.05]];

const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const convex = (view: View, q: readonly Pt[]): Part => {
  const p = q.filter((a, i) => { const b = q[(i + 1) % q.length]!; return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 1e-6; });
  return { view, poly: areaOf(p) < 0 ? [...p].reverse() : [...p] };
};
/** Any outline cut into triangles from its middle (all of these are seen whole from there). */
const star = (view: View, p: readonly Pt[], c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]): Part[] => p.map((a, i) => convex(view, [c, a, p[(i + 1) % p.length]!])).filter((q) => areaOf(q.poly) > 1e-6);
/** A line `w` wide, mitred at its corners. */
function line(view: View, p: readonly Pt[], w: number, closed = false): Part[] {
  const n = p.length, off = (i: number): Pt => {
    const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = p[i]!, c = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const unit = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const u = i === 0 && !closed ? unit(b, c) : unit(a, b), v = i === n - 1 && !closed ? unit(a, b) : unit(b, c), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [((u[0] + v[0]) / k) * (w / 2), ((u[1] + v[1]) / k) * (w / 2)];
  };
  const out: Part[] = [];
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
    const [a, b, s, t] = [p[i]!, p[(i + 1) % n]!, off(i), off((i + 1) % n)];
    out.push(convex(view, [[a[0] + s[0], a[1] + s[1]], [b[0] + t[0], b[1] + t[1]], [b[0] - t[0], b[1] - t[1]], [a[0] - s[0], a[1] - s[1]]]));
  }
  return out;
}
/** Between two lines over the same stretch of d: upright strips. */
const between = (hi: readonly Pt[], lo: readonly Pt[]): Part[] => {
  const at = (l: readonly Pt[], d: number): number => { for (let i = 1; i < l.length; i++) if (d <= l[i]![0]) { const [a, b] = [l[i - 1]!, l[i]!]; return a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return l[l.length - 1]![1]; };
  const from = Math.max(hi[0]![0], lo[0]![0]), ds = [...new Set([...hi, ...lo].map((q) => q[0]))].filter((d) => d >= from).sort((a, b) => a - b);
  return ds.slice(1).map((b, i) => { const a = ds[i]!; return convex("side", [[a, at(lo, a)], [b, at(lo, b)], [b, at(hi, b)], [a, at(hi, a)]]); }).filter((q) => areaOf(q.poly) > 1e-6);
};
/** Between the centre line and an edge seen from ahead. */
const inward = (p: readonly Pt[]): Part[] => p.slice(1).map((b, i) => { const a = p[i]!; return convex("front", [[0, a[1]], a, b, [0, b[1]]]); });

/** The nose's paint, the first field over the later ones. */
function fieldsOf(paint: C800Paint): Field[] {
  const FACE: Pt = [-1, 1.62], SCREEN: Pt = [0.9, 3.3], azuma = paint === "azuma";
  const screen: Field[] = [
    { mat: "cabGlass", parts: star("front", GLASS, [0.2, 2.6]), d: SCREEN },
    { mat: "screenLine", parts: line("front", GLASS.slice(1, -1), 0.02), d: SCREEN },
    { mat: "cabMask", parts: star("front", SURROUND, [0.2, 2.6]), d: SCREEN },
    { mat: "orange", parts: line("front", azuma ? ORANGE_AZUMA : ORANGE_GWR, 0.022), d: SCREEN },
    { mat: "roofLampBox", parts: star("front", ROOF_BOX, [0.05, 3.28]), d: SCREEN },
    { mat: "seam", parts: line("front", ROOF_BOX, 0.014), d: SCREEN },
    { mat: "orange", parts: line("side", ORANGE_SIDE, 0.022) },
  ];
  const lamps: Field[] = [
    { mat: "lampPane", parts: star("front", LAMP), d: FACE },
    { mat: "seam", parts: line("front", LAMP, 0.014, true), d: FACE },
  ];
  const seams: Field = { mat: "seam", parts: [...line("front", SEAM_TOP, 0.018), ...line("side", SEAM_SIDE, 0.016), ...line("front", SEAM_FOOT, 0.016), convex("front", [[0, 0.43], [0.005, 0.43], [0.005, 1.69], [0, 1.69]])], d: [-1, 0.74] };
  const flank: Field = { mat: azuma ? "hairline" : "seamDark", parts: [...line("side", HATCH, 0.012, true), ...line("side", FLANK_SEAM, 0.01)] };
  const yellow: Field = { mat: "noseYellow", parts: inward(YELLOW), d: [-1, 1.15] };
  if (!azuma) return [
    ...screen, ...lamps, seams, yellow, flank,
    { mat: "cabPane", parts: star("side", PANE_GWR) },
    { mat: "rubber", parts: star("side", GASKET) },
    { mat: "winShape", parts: star("side", SHAPE_GWR, [2.9, 2.6]) },
    { mat: "rubber", parts: line("top", CAP, 0.01), d: [2.25, 9] },
  ];
  // the red round the cover's side to the white flank's rounded front, thin along the foot
  const cheek: Part[] = [];
  for (let i = 1; i < WHITE_FRONT.length; i++) {
    const a = WHITE_FRONT[i - 1]!, b = WHITE_FRONT[i]!;
    if (i <= 9) cheek.push(convex("side", [[-0.1, a[1]], a, b, [-0.1, b[1]]]));
    else cheek.push(convex("side", [a, b, [b[0], 0.2], [a[0], 0.2]]));
  }
  cheek.push(convex("side", [[-0.1, 0.97], [0.83, 0.97], [0.83, 0.2], [-0.1, 0.2]]));
  return [
    ...screen, ...lamps, seams, yellow,
    { mat: "body", parts: [...star("front", LAMP_RIM), ...YELLOW.slice(1).map((b, i) => { const a = YELLOW[i]!, at = (y: number): number => { for (let k = 1; k < WHITE_LINE.length; k++) if (y <= WHITE_LINE[k]![1]) { const [p, q] = [WHITE_LINE[k - 1]!, WHITE_LINE[k]!]; return p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); } return 0.72; }; return convex("front", [a, [at(a[1]), a[1]], [at(b[1]), b[1]], b]); })], d: FACE },
    flank,
    { mat: "cabPane", parts: star("side", PANE_AZUMA) },
    { mat: "rubber", parts: line("side", PANE_AZUMA, 0.02, true) },
    { mat: "sideBlack", parts: between(BLACK_TOP, BLACK_LOW) },
    { mat: "capDark", parts: CAP.slice(1).map((b, i) => { const a = CAP[i]!; return convex("top", [[0, a[1]], a, b, [0, b[1]]]); }), d: [2.25, 9] },
    { mat: "red", parts: [...between(RED_TOP, RED_LOW), ...cheek] },
    { mat: "grey", parts: between(GREY_TOP, GREY_LOW) },
  ];
}

// ---------------------------------------------------------------------------
// the skin

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const seen = (p: Vec3, view: View): Pt => { const [i, j] = AXES[view]; return [p[i], p[j]]; };
const seenArea = (p: readonly Vec3[], view: View): number => Math.abs(areaOf(p.map((q) => seen(q, view))));
const size = (p: readonly Vec3[]): number => { let s: Vec3 = [0, 0, 0]; for (let k = 1; k + 1 < p.length; k++) { const c = cross(sub(p[k]!, p[0]!), sub(p[k + 1]!, p[0]!)); s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]]; } return Math.hypot(s[0], s[1], s[2]) / 2; };

/** A flat polygon's parts left and right of the line a -> b as seen in a view. */
function split(poly: readonly Vec3[], view: View, a: Pt, b: Pt): [Vec3[], Vec3[]] {
  const dx = b[0] - a[0], dy = b[1] - a[1], eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const side = poly.map((p) => { const q = seen(p, view); return dx * (q[1] - a[1]) - dy * (q[0] - a[0]); });
  const left: Vec3[] = [], right: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, p = poly[i]!, q = poly[j]!, s = side[i]!, t = side[j]!;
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

/** The skin's own triangles on the +Z half: behind the cover the underside is dark. */
function halfSkin(): Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> {
  const out: Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!, under = u0 >= 3 && d0 >= 0.6;
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push({ t: [a, b, c], under });
    if (size([a, c, e]) > 1e-7) out.push({ t: [a, c, e], under });
  }
  return out;
}

function skin(m: MeshBuilder, X: At, paint: C800Paint): void {
  const fields = fieldsOf(paint).map((f) => ({
    mat: f.mat, d: f.d ?? [-1, 9] as Pt,
    parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }),
  }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) list.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, list);
  };
  for (const { t, under } of halfSkin()) {
    if (under) { put("under", t); continue; }
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [t];
    for (const f of fields) {
      const mean = (t[0][0] + t[1][0] + t[2][0]) / 3;
      if (mean < f.d[0] || mean > f.d[1]) continue;
      const near = f.parts.filter((p) => { if (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < 1.1) return false; const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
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
            if (cut.length < 3 || size(cut) < 1e-7 || seenArea(cut, view) < 1e-8) { kept.push(q); continue; }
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
        const gone = inside.reduce((sum, q) => sum + size(q), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece);
        else { for (const q of joined(inside, n)) put(f.mat, q); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put("body", piece);
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - WAIST(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}


/** Places on the skin's flat facets: seen from the side at (d, y) or from ahead at (z, y), `proud` off them. */
function placer(X: At): (view: "side" | "front", p: Pt, s: number, proud: number) => Vec3 {
  const boxed = (view: View, tris: ReadonlyArray<[Vec3, Vec3, Vec3]>) => tris.map((t) => {
    const A = seen(t[0], view), B = seen(t[1], view), C = seen(t[2], view), e = 1e-3;
    return {
      t, A, B, C, all: areaOf([A, B, C]),
      a0: Math.min(A[0], B[0], C[0]) - e, a1: Math.max(A[0], B[0], C[0]) + e, b0: Math.min(A[1], B[1], C[1]) - e, b1: Math.max(A[1], B[1], C[1]) + e,
    };
  }).filter((q) => Math.abs(q.all) >= 1e-9);
  const tris = halfSkin().filter((q) => !q.under).map((q) => q.t), fromSide = boxed("side", tris), fromFront = boxed("front", tris);
  return (view, p, s, proud) => {
    // from ahead the other half is the mirror of this one
    const flip = view === "front" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, sd = flip ? -s : s, ax: 0 | 2 = view === "front" ? 0 : 2, dir = view === "front" ? -1 : 1;
    let best: Vec3 = view === "front" ? [0, q[1], q[0]] : [q[0], q[1], 0], n: Vec3 = view === "front" ? [-1, 0, 0] : [0, 0, 1], top = -9;
    for (const { t: [a, b, c], A, B, C, all, a0, a1, b0, b1 } of view === "front" ? fromFront : fromSide) {
      if (q[0] < a0 || q[0] > a1 || q[1] < b0 || q[1] > b1) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
      if (at[ax] * dir <= top) continue;
      top = at[ax] * dir;
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * (g[ax] * dir < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, sd * (best[2] + n[2] * proud)];
  };
}

/** Under the cover: the grey valance, from its low front round and back up to the body's edge ahead of the leading bogie. */
function valance(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.03;
  // the half's ring from the middle to its rear edge: [d, z, y] at the top, tucked behind the body's edge, and at the foot
  const edge = (d: number, under = 0.012): Vec3 => [d, EDGE_Y(d) + under, EDGE_Z(d) - 0.012];
  const hi: Vec3[] = [[0.53, 0.5, 0], [0.54, 0.505, 0.24], edge(0.67), edge(0.84), edge(1.04), edge(1.27), edge(1.5), edge(1.68, 0.004), [1.8, BODY.A + 0.002, 1.13]];
  const lo: Vec3[] = [[0.62, 0.21, 0], [0.64, 0.216, 0.27], [0.71, 0.235, 0.5], [0.83, 0.255, 0.69], [1.0, 0.275, 0.82], [1.19, 0.29, 0.905], [1.39, 0.3, 0.955], [1.55, 0.32, 0.98], [1.64, 0.42, 1.0]];
  const n = hi.length, put = (p: Vec3, s: number, t = 0): Vec3 => { const w = Math.hypot(p[2], 0.55) || 1; return [X(p[0] + (t * 0.55) / w), p[1], s * Math.max(0, p[2] - (t * p[2]) / w)]; };
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, to: Vec3): void => m.facets(mat, [a, b, c, a, c, d], to);
  m.scope("valance", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const a = hi[i]!, b = hi[i + 1]!, c = lo[i + 1]!, d = lo[i]!, out: Vec3 = [e * 0.5, -0.05, s * (a[2] + b[2])];
      quad("valance", put(a, s), put(b, s), put(c, s), put(d, s), out);
      quad("under", put(a, s, T), put(b, s, T), put(c, s, T), put(d, s, T), [-out[0], -out[1], -out[2]]);
      quad("valance", put(d, s), put(c, s), put(c, s, T), put(d, s, T), [0, -1, 0]);
    }
    for (const s of [1, -1]) quad("valance", put(hi[n - 1]!, s), put(lo[n - 1]!, s), put(lo[n - 1]!, s, T), put(hi[n - 1]!, s, T), [-e, 0, 0]);
    // the slot under the cover, the bolts along the upper edge
    const face = (z: number, y: number): Vec3 => { const k = (y - 0.21) / 0.29; return [X(0.62 - 0.09 * k - 0.012), y, z]; };
    quad("slot", face(-0.165, 0.27), face(0.165, 0.27), face(0.165, 0.337), face(-0.165, 0.337), [e, 0, 0]);
    for (const s of [1, -1]) for (const [i, k] of [[4, 0.2], [5, 0.1], [5, 0.9], [6, 0.6], [7, 0.5]] as const) {
      const a = hi[i]!, b = hi[i + 1]!, g = 0.05, z = s * (a[2] + (b[2] - a[2]) * k + 0.004), x = X(a[0] + (b[0] - a[0]) * k), y = a[1] + (b[1] - a[1]) * k - g;
      m.facets("bolt", [[x - 0.016, y - 0.016, z], [x + 0.016, y - 0.016, z], [x + 0.016, y + 0.016, z], [x - 0.016, y - 0.016, z], [x + 0.016, y + 0.016, z], [x - 0.016, y + 0.016, z]], [0, 0, s]);
    }
  });
}

/** What stands on the skin: the lamps' lights, the wiper, the coupler hole and its rod, the flap, handles, the names. */
function details(m: MeshBuilder, X: At, paint: C800Paint): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X), azuma = paint === "azuma";
  const fan = (view: "side" | "front", mat: string, s: number, p: readonly Pt[], proud: number): void => {
    const q = p.map((v) => on(view, v, s, proud)), tris: Vec3[] = [];
    for (let k = 1; k + 1 < q.length; k++) tris.push(q[0]!, q[k]!, q[k + 1]!);
    m.facets(mat, tris, view === "front" ? [e, p[0]![1] > 1 ? 0.5 : -0.5, 0] : [0, 0, s]);
  };
  const oval = (c: Pt, rx: number, ry: number, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * 2 * Math.PI; return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)]; });
  /** A flat disc tangent to the skin, clear of all it covers. */
  const disc = (mat: string, s: number, c: Pt, rx: number, ry: number, proud: number, n = 10): void => {
    const p = oval(c, rx, ry, n).map((v) => on("front", v, s, 0)), o = on("front", c, s, 0);
    let g: Vec3 = [0, 0, 0];
    for (let k = 0; k < n; k++) { const q = cross(sub(p[k]!, o), sub(p[(k + 1) % n]!, o)); g = [g[0] + q[0], g[1] + q[1], g[2] + q[2]]; }
    const l = Math.hypot(g[0], g[1], g[2]) * (g[0] * e < 0 ? -1 : 1), u: Vec3 = [g[0] / l, g[1] / l, g[2] / l];
    const lift = Math.max(0, ...p.map((q) => dot(sub(q, o), u))) + proud, tris: Vec3[] = [];
    const flat = p.map((q): Vec3 => { const h = lift - dot(sub(q, o), u); return [q[0] + u[0] * h, q[1] + u[1] * h, q[2] + u[2] * h]; });
    for (let k = 1; k + 1 < n; k++) tris.push(flat[0]!, flat[k]!, flat[k + 1]!);
    m.facets(mat, tris, u);
    // a bowl's rim down to the skin
    if (mat === "lampBowl") for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, a = flat[k]!, b = flat[j]!, c = p[j]!, f = p[k]!, w = sub(a, [o[0] + u[0] * lift, o[1] + u[1] * lift, o[2] + u[2] * lift]);
      m.facets(mat, [a, b, c, a, c, f], w);
    }
  };
  m.scope("headlights", () => {
    // the bright upper lamp in its bowl, the round cluster of white and red lights under it
    for (const s of [1, -1]) {
      disc("lampBowl", s, [0.878, 1.878], 0.085, 0.1, 0.003);
      disc("lampHead", s, [0.878, 1.878], 0.062, 0.075, 0.009);
      disc("lampBowl", s, [0.78, 1.703], 0.085, 0.085, 0.003);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * Math.PI; disc("lampHead", s, [0.78 + 0.052 * Math.cos(a), 1.703 + 0.052 * Math.sin(a)], 0.02, 0.02, 0.008, 4); }
      disc("lampRed", s, [0.78, 1.703], 0.026, 0.026, 0.008, 6);
    }
    disc("lampBowl", 1, [0, 3.28], 0.085, 0.058, 0.003);
    disc("lampHead", 1, [0, 3.28], 0.068, 0.046, 0.009);
  });
  m.scope("wiper", () => {
    // from ahead the viewer's left is +Z: the pivots at the middle of the screen's foot, both arms to the blade parked upright at the left
    const at = (p: Pt, h: number): Vec3 => on("front", p, 1, h), bar = (a: Pt, b: Pt, h0: number, h1: number, r: number): void => m.rod("rubber", at(a, h0), at(b, h1), r, 5);
    for (const z of [-0.02, 0.09]) bar([z, 2.105], [z, 2.108], -0.01, 0.07, 0.035);
    bar([-0.02, 2.11], [0.56, 2.47], 0.05, 0.06, 0.012);
    bar([0.09, 2.11], [0.58, 2.58], 0.05, 0.06, 0.012);
    bar([0.56, 2.47], [0.585, 2.6], 0.06, 0.06, 0.012);
    bar([0.545, 2.23], [0.57, 2.55], 0.022, 0.03, 0.011);
    bar([0.57, 2.55], [0.6, 2.87], 0.03, 0.022, 0.011);
  });
  m.scope("coupler hole", () => {
    fan("front", "slot", 1, [[0.005, 0.68], [0.005, 0.777], [-0.12, 0.777], [-0.158, 0.735], [-0.158, 0.692]], 0.004);
    m.rod("rubber", on("front", [-0.07, 0.745], 1, -0.005), on("front", [-0.215, 0.6], 1, 0.09), 0.014, 5);
    fan("front", "slot", 1, [[0.05, 0.5], [0.185, 0.5], [0.185, 0.555], [0.05, 0.555]], 0.004);
    fan("front", "slot", 1, oval([-0.455, 1.742], 0.028, 0.045, 8), 0.004);
  });
  m.scope("handles", () => {
    for (const s of [1, -1]) {
      fan("side", "rubber", s, oval([1.55, 1.765], 0.035, 0.035, 8), 0.004);
      fan("side", "steel", s, oval([1.55, 1.765], 0.02, 0.02, 6), 0.007);
      // the jacking marks and the socket low on the flank
      fan("side", azuma ? "slot" : "logo", s, [[3.0, 1.09], [3.16, 1.09], [3.16, 1.12], [3.0, 1.12]], 0.004);
      fan("side", "slot", s, [[2.72, 1.06], [2.78, 1.06], [2.78, 1.12], [2.72, 1.12]], 0.004);
    }
    // the gutters' ends at the screen's upper corners
    for (const s of [1, -1]) fan("front", "steel", s, [[0.79, 2.95], [0.84, 2.95], [0.84, 3.0], [0.79, 3.0]], 0.006);
  });
  m.scope("name", () => {
    // read from ahead, the viewer's left +Z
    const word = (text: string, mat: string, z0: number, w: number, y: number, h: number, t: number): void => m.facets(mat, strokeText(text, 0, 0, h, w, w * 0.35, false, t).map(([u, v]) => on("front", [z0 - u, y + v], 1, 0.005)), [e, 0.5, 0]);
    if (azuma) {
      const w = 0.09, step = w * 1.35, z0 = strokeWidth("AZUMA", w, w * 0.35) / 2;
      word("A", "nameDark", z0, w, 1.84, 0.07, 0.013);
      word("Z", "red", z0 - step, w, 1.835, 0.085, 0.022);
      word("UMA", "nameDark", z0 - 2 * step, w, 1.84, 0.07, 0.013);
    } else word("GWR", "body", 0.165, 0.09, 1.84, 0.085, 0.013);
  });
}

/** The nose from its tip to the joint, X the place of d behind the tip. */
export function drawC800Nose(m: MeshBuilder, X: At, paint: C800Paint): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X, paint));
    valance(m, X);
    details(m, X, paint);
  });
}
