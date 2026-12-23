// The nose of the SBB's RABDe 500 "ICN", from its tip to just ahead of the first door: the round white
// bumper over the dark chin and its lip, the red front with the two tall lamp housings, the black
// U-shaped mask round the raked windscreen, the even red band running up beside it on to the roof's
// edge, the slim triangular cab side window. See docs/models/switzerland-trains.md, "ICN".
//
// Measured with cameras fitted together to eight photographs (assets/sbb-icn/SOURCES.md): 30 points,
// half of them within 1 px of 1280 px pictures; the red band's edges followed in five of them. The face
// is narrower than the body: its corners sweep back over 2 m. d metres run back from the coupling
// plane (the bumper's front stands at 0.08), y up from the rail, z out from the centre line.
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { edgeAt } from "./seriesCab.ts";

type At = (d: number) => number;

/** The cars' section: half width, the widest height, the gutter over the doors, the white side's foot, the skirt's foot. */
export const BODY = { W: 1.415, Y: 1.55, S: 3.17, lean: 0.933, A: 1.015, B: 0.42, wa: 0.997, wl: 0.965 } as const;
/** The roof over the gutter, [height, half width]: the white slope with its crease, the red strip, the flat grey roof. */
export const ROOF: readonly Pt[] = [[BODY.S, BODY.W * BODY.lean], [3.48, 1.14], [3.7, 0.99], [3.79, 0.9], [3.825, 0.5], [3.84, 0]];
/** Where the nose ends: just ahead of the red field at the first door. */
export const JOIN = 5.2;
/** The leading bogie's centre. */
export const NOSE_BOGIE = 3.81;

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
// the surface: d, u round the section - 0 the crown, 1 the shoulder, 2 the widest height, 3 the lower
// edge, 4 the centre line below

const TIP = 1.03, START = 0.08;
/** The centre line's top: the bumper, the red front, the mask and the windscreen in one rake of 36 degrees, the roof's long curve. */
const TOP = smooth([[START, TIP], [0.09, 1.12], [0.12, 1.22], [0.174, 1.308], [0.235, 1.43], [0.305, 1.57], [0.432, 1.762], [0.655, 1.955], [0.964, 2.245], [1.45, 2.645], [2.0, 3.02], [2.7, 3.295], [3.25, 3.47], [4.0, 3.655], [4.7, 3.78], [JOIN, 3.84]]);
const BOTTOM = smooth([[START, TIP], [0.09, 0.95], [0.12, 0.86], [0.19, 0.73], [0.3, 0.62], [0.41, 0.545], [0.49, 0.47], [0.53, 0.37], [0.6, 0.29], [0.8, 0.27], [JOIN, 0.27]]);
const HALF = smooth([[START, 0], [0.09, 0.42], [0.12, 0.66], [0.174, 0.83], [0.25, 0.945], [0.4, 1.06], [0.6, 1.15], [0.85, 1.235], [1.26, 1.325], [1.7, 1.372], [2.2, 1.4], [2.9, 1.41], [3.8, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[START, TIP], [0.4, 1.12], [1.2, 1.22], [2.5, 1.4], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[START, TIP], [0.174, 1.1], [0.5, 1.3], [1.1, 1.6], [1.6, 1.93], [2.1, 2.27], [2.7, 2.58], [3.25, 2.79], [4, 2.98], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder (the front and the windscreen nearly flat across) and below the waist. */
const CREST = smooth([[START, 3], [0.174, 4.4], [0.5, 3.6], [1.1, 3.4], [2.1, 3.1], [3.25, 3.4], [JOIN, 3.2]]);
const BELLY = smooth([[START, 3], [0.2, 3.4], [0.5, 2.8], [1.0, 2.9], [1.6, 3.2], [JOIN, 3.4]]);
const LEAN = smooth([[START, 1], [1, 0.99], [1.5, 0.965], [2.9, 0.925], [JOIN, BODY.lean]]);
/** How far the round nose's section has turned into the cars' folded one. */
const FOLD = (d: number): number => { const t = Math.max(0, Math.min(1, (d - 3.1) / (JOIN - 3.1))); return t * t * (3 - 2 * t); };
/** The columns of the roof's folds: u of each point of ROOF. */
const FOLD_U: readonly number[] = [1, 0.8, 0.65, 0.55, 0.3, 0];
/** Behind the chin the sides end at the white's foot. */
const FOOT = 0.94;

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    const p: Pt = [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q], k = FOLD(d);
    if (k <= 0) return p;
    let i = 0;
    while (i + 2 < FOLD_U.length && u < FOLD_U[i + 1]!) i++;
    const r0 = ROOF[i]!, r1 = ROOF[i + 1]!, t = (FOLD_U[i]! - u) / (FOLD_U[i]! - FOLD_U[i + 1]!);
    const y = r0[0] + (r1[0] - r0[0]) * t, z = r0[1] + (r1[1] - r0[1]) * t;
    return [p[0] + (y - p[0]) * k, p[1] + (z - p[1]) * k];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const n = 2 / BELLY(d), y = WAIST(d), y0 = BOTTOM(d);
  // round the chin to the centre line at the front, straight down to the foot of the white behind it
  const t = Math.max(0, Math.min(1, (d - 1.75) / 0.6)), k = t * t * (3 - 2 * t);
  const b = ((u - 2) * Math.PI) / 4;
  const round: Pt = [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
  const v = Math.min(1, u - 2), open: Pt = [y + (FOOT - y) * v, u <= 3 ? w * (1 + (BODY.wa - 1) * v) : w * BODY.wa * (4 - u)];
  return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

const ROWS: readonly number[] = [START, 0.09, 0.12, 0.174, 0.24, 0.31, 0.38, 0.43, 0.48, 0.56, 0.68, 0.82, 0.97, 1.15, 1.35, 1.6, 1.85, 2.15, 2.5, 2.9, 3.35, 3.85, 4.5, JOIN];
const COLUMNS: readonly number[] = [0, 0.15, 0.3, 0.43, 0.55, 0.65, 0.8, 0.9, 1, 1.5, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.2, 3.5, 4];

// ---------------------------------------------------------------------------
// the paint's outlines

/** What a field is seen from: the side [d, y], above [z, d] or ahead [z, y]. */
type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
interface Part { view: View; poly: Pt[] }
interface Field { mat: string; parts: Part[] }
/** Where the skin is left open. */
const OPEN = "__open__";

/** The red's lower edge [d, y], level over the bumper and round the lamps' outer corners; from there up its outer edge from above [z, d], an even band beside the mask on to the strip along the roof's edge. */
export const RED_EDGE: readonly Pt[] = [[0, 1.3], [0.174, 1.308], [0.25, 1.32], [0.32, 1.358], [0.38, 1.43], [0.415, 1.52], [0.43, 1.62]];
export const RED_OUT: readonly Pt[] = [[0.985, 0.3], [1.02, 0.4], [1.037, 0.5], [1.06, 0.75], [1.075, 1.2], [1.08, 1.7], [1.078, 2.3], [1.07, 3.0], [1.05, 3.8], [1.02, 4.6], [0.99, JOIN]];
/** The mask's and the dark roof's edge inside the red band, from above [z, d]: a U round the windscreen's foot, then along the roof. */
export const MASK: readonly Pt[] = [[0, 0.655], [0.15, 0.662], [0.3, 0.69], [0.44, 0.745], [0.56, 0.83], [0.645, 0.94], [0.695, 1.08], [0.72, 1.3], [0.735, 1.7], [0.75, 2.1], [0.77, 2.6], [0.8, 3.2], [0.84, 3.8], [0.875, 4.4], [0.9, JOIN]];
/** The windscreen, from above [z, d] (the half), and the sun blind behind its upper part. */
export const PANE: readonly Pt[] = [[0, 0.965], [0.4, 0.975], [0.56, 0.99], [0.635, 1.04], [0.66, 1.13], [0.685, 1.6], [0.7, 2.06], [0.675, 2.12], [0.61, 2.125], [0.3, 2.06], [0, 2.03]];
const BLIND: readonly Pt[] = [[0, 1.52], [0.6, 1.54], [0.615, 2.08], [0.3, 2.02], [0, 1.99]];
/** Where the black mask gives way to the dark grey roof. */
const SCREEN_TOP = 2.17;
/** A lamp housing [z, y], seen from ahead: upright, its top rounded. */
export const LAMP: readonly Pt[] = [[0.655, 1.6], [0.87, 1.6], [0.9, 1.7], [0.91, 1.85], [0.903, 1.97], [0.873, 2.045], [0.82, 2.08], [0.76, 2.07], [0.71, 2.015], [0.68, 1.9]];
/** The cab's side window [d, y]: a slim triangle, its point ahead, its rear edge upright. */
export const CAB_WINDOW: readonly Pt[] = [[1.44, 2.12], [1.49, 2.195], [1.75, 2.4], [2.1, 2.615], [2.45, 2.775], [2.8, 2.885], [2.88, 2.89], [2.935, 2.85], [2.955, 2.78], [2.975, 2.33], [2.955, 2.255], [2.89, 2.225], [2.3, 2.17], [1.52, 2.085], [1.46, 2.09]];
const CAB_REAR_PANE: readonly Pt[] = [[2.42, 2.225], [2.42, 2.71], [2.8, 2.835], [2.885, 2.82], [2.92, 2.34], [2.86, 2.265]];
const CAB_FRONT_PANE: readonly Pt[] = [[1.52, 2.13], [1.78, 2.365], [2.1, 2.565], [2.33, 2.675], [2.33, 2.215]];
/** The cab's joint [d, y]: slanting back from the first bogie to the roof ahead of the door. */
const CAB_JOINT: readonly Pt[] = [[2.24, 0.9], [2.2, 1.23], [4.88, 3.4], [5.02, 3.6], [5.06, 3.83]];
/** The louvred box behind it. */
const VENT = { d: [3.52, 4.12], y: [1.24, 1.93] } as const;
/** The rear edge of the chin [d, y], slanting down and forward ahead of the first wheel. */
const CHIN_REAR: readonly Pt[] = [[1.88, BODY.A], [1.14, 0.47], [0.98, 0.2]];
/** The roof lamp's window [z, d] and the slatted panels beside and behind it. */
const ROOF_LAMP: readonly Pt[] = [[0, 2.68], [0.27, 2.7], [0.175, 3.22], [0, 3.22]];
const SLATS: ReadonlyArray<readonly [number, number, number, number]> = [[2.8, 3.0, 0.34, 0.66], [3.07, 3.27, 0.295, 0.63], [3.34, 3.54, 0.26, 0.6], [4.05, 4.35, 0.22, 0.6]];

const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const convex = (view: View, p: readonly Pt[]): Part => ({ view, poly: areaOf(p) < 0 ? [...p].reverse() : [...p] });
/** Any outline cut into triangles from its middle (all of these are seen whole from there). */
const star = (view: View, p: readonly Pt[], c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]): Part[] => p.map((a, i) => convex(view, [c, a, p[(i + 1) % p.length]!])).filter((q) => areaOf(q.poly) > 1e-6);
/** Everything over (or under) a line that runs back. */
const beyond = (line: readonly Pt[], limit: number): Part[] => line.slice(1).map((b, i) => { const a = line[i]!; return convex("side", [a, b, [b[0], limit], [a[0], limit]]); });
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
/** SBB's arrows on their cross bar and upright [z, y], half of the mark; 0.3 m wide on the front. */
export const ARROWS: ReadonlyArray<readonly Pt[]> = [
  [[0, -0.02], [0.125, -0.02], [0.125, 0.02], [0, 0.02]], [[0, 0.02], [0.021, 0.02], [0.021, 0.092], [0, 0.092]], [[0, -0.092], [0.021, -0.092], [0.021, -0.02], [0, -0.02]],
  [[0.052, 0.092], [0.1, 0.092], [0.19, 0], [0.138, 0]], [[0.052, -0.092], [0.138, 0], [0.19, 0], [0.1, -0.092]],
];
const EMBLEM_Y = 1.765;
/** The straight line [d, y] of the lid over the bumper, running into the bumper's upright joint. */
const LID: readonly Pt[] = [[0.2, 1.585], [0.5, 1.59], [0.8, 1.565], [1.08, 1.5], [1.255, 1.42], [1.3, 1.2], [1.33, 1.0]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
  const slats = Array.from({ length: 9 }, (_, i): Part => { const d = VENT.d[0] + 0.105 + i * 0.049; return convex("side", rect(d - 0.011, d + 0.011, VENT.y[0] + 0.07, VENT.y[1] - 0.07)); });
  const c = 0.07, [v0, v1] = VENT.d, [w0, w1] = VENT.y;
  return [
    { mat: OPEN, parts: [convex("side", [CHIN_REAR[0]!, CHIN_REAR[1]!, [9, CHIN_REAR[1]![1]], [9, BODY.A]]), convex("side", [CHIN_REAR[1]!, CHIN_REAR[2]!, [9, CHIN_REAR[2]![1]], [9, CHIN_REAR[1]![1]]])] },
    { mat: "blindGlass", parts: star("top", BLIND, [0.3, 1.8]) },
    { mat: "screenGlass", parts: star("top", PANE, [0.3, 1.5]) },
    { mat: "maskSeam", parts: [...line("top", PANE, 0.022), convex("top", [[0, SCREEN_TOP], [0.76, SCREEN_TOP + 0.02], [0.76, SCREEN_TOP + 0.04], [0, SCREEN_TOP + 0.02]])] },
    { mat: "roofLampGlass", parts: star("top", ROOF_LAMP, [0.1, 2.95]) },
    { mat: "lampRim", parts: line("top", ROOF_LAMP.slice(0, 3), 0.03) },
    { mat: "slotDark", parts: SLATS.flatMap(([d0, d1, z0, z1]) => Array.from({ length: 4 }, (_, i): Part => { const p = (d1 - d0) / 4, d = d0 + i * p, k = i * 0.008; return convex("top", [[z0 - k, d], [z1 - k, d], [z1 - k - 0.006, d + p * 0.62], [z0 - k - 0.006, d + p * 0.62]]); })) },
    { mat: "mask", parts: MASK.slice(1).map((b, i): Part => { const a = MASK[i]!; return convex("top", [[0, a[1]], a, b, [0, b[1]]].map((q): Pt => [q[0]!, Math.min(q[1]!, SCREEN_TOP + 0.01)])); }).filter((q) => Math.abs(areaOf(q.poly)) > 1e-6) },
    { mat: "roofCap", parts: MASK.slice(1).map((b, i): Part => { const a = MASK[i]!; return convex("top", [[0, a[1]], a, b, [0, b[1] + 1e-3]]); }) },
    { mat: "white", parts: ARROWS.map((p) => convex("front", p.map((q): Pt => [q[0] * 0.82, q[1] * 0.76 + EMBLEM_Y]))) },
    { mat: "lampPod", parts: star("front", LAMP) },
    { mat: "redSeam", parts: [convex("front", [[0.594, 1.308], [0.606, 1.308], [0.606, 1.582], [0.594, 1.582]]), convex("front", [[0, 1.58], [0.98, 1.585], [0.98, 1.597], [0, 1.592]])] },
    { mat: "red", parts: [...beyond(RED_EDGE, 9), ...RED_OUT.slice(1).map((b, i): Part => { const a = RED_OUT[i]!; return convex("top", [[0, a[1]], a, b, [0, b[1]]]); })] },
    { mat: "seam", parts: [...line("side", LID.slice(1), 0.013), convex("front", [[0.594, 1.0], [0.606, 1.0], [0.606, 1.308], [0.594, 1.308]])] },
    { mat: "jointDark", parts: line("side", CAB_JOINT, 0.02) },
    { mat: "cabPaneGlass", parts: star("side", CAB_REAR_PANE) },
    { mat: "cabGlass", parts: star("side", CAB_FRONT_PANE) },
    { mat: "frameBlack", parts: star("side", CAB_WINDOW, [2.4, 2.45]) },
    { mat: "slotDark", parts: slats },
    { mat: "seamPale", parts: line("side", [[v0 + c, w0], [v1 - c, w0], [v1, w0 + c], [v1, w1 - c], [v1 - c, w1], [v0 + c, w1], [v0, w1 - c], [v0, w0 + c]], 0.02, true) },
    { mat: "lip", parts: [convex("side", [[0, 0.1], [2, 0.1], [2, 0.47], [0.9, 0.47], [0, 0.5]])] },
    { mat: "chinDark", parts: [convex("side", [[0, 0.5], [0.9, 0.47], [2, 0.47], [2, 0.49], [0.9, 0.5], [0, 0.545]]), convex("front", [[0.594, 0.5], [0.606, 0.5], [0.606, 1.0], [0.594, 1.0]])] },
    { mat: "chin", parts: [convex("side", [[0, 0.1], [9, 0.1], [9, BODY.A], [1.88, BODY.A], [1.3, 0.995], [0, 0.99]])] },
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

/** The skin's own triangles on the +Z half. */
function halfSkin(): Array<[Vec3, Vec3, Vec3]> {
  const out: Array<[Vec3, Vec3, Vec3]> = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!;
    // over the leading bogie the sides stand open below
    if (u0 >= 3 && d0 >= 1.85 - 1e-6) continue;
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  return out;
}

/** The rearmost d a field seen from ahead reaches. */
const FRONT_END = 0.95;
function skin(m: MeshBuilder, X: At): void {
  const fields = fieldsOf().map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }),
  }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) list.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, list);
  };
  for (const t of halfSkin()) {
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [t];
    for (const f of fields) {
      // what is seen from ahead ends with the lamps (the flanks behind them lie at the same heights), what is seen from above over the bumper's edge
      const near = f.parts.filter((p) => {
        if ((p.view === "front" && Math.min(t[0][0], t[1][0], t[2][0]) > FRONT_END) || (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < 1.25)) return false;
        const q = t.map((v) => seen(v, p.view));
        return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0;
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
    for (const piece of rest) put("white", piece);
  }
  for (const [mat, list] of found) if (mat !== OPEN) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - WAIST(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** Places on the skin's flat facets: seen from the side at (d, y), from above at (z, d) or from ahead at (z, y), `proud` off them. */
function placer(X: At): (view: View, p: Pt, s: number, proud: number) => Vec3 {
  const tris = halfSkin();
  // each triangle as a view sees it, with its box: nearly every one is passed over by its box alone
  const boxed = (view: View) => tris.map((t) => {
    const A = seen(t[0], view), B = seen(t[1], view), C = seen(t[2], view), e = 1e-3;
    return {
      t, A, B, C, all: areaOf([A, B, C]),
      a0: Math.min(A[0], B[0], C[0]) - e, a1: Math.max(A[0], B[0], C[0]) + e, b0: Math.min(A[1], B[1], C[1]) - e, b1: Math.max(A[1], B[1], C[1]) + e,
    };
  }).filter((q) => Math.abs(q.all) >= 1e-9);
  const fromSide = boxed("side"), fromTop = boxed("top"), fromFront = boxed("front");
  return (view, p, s, proud) => {
    // from above and from ahead the other half is the mirror of this one
    const flip = view !== "side" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, side = flip ? -s : s;
    const axis: 0 | 1 | 2 = view === "top" ? 1 : view === "side" ? 2 : 0, out = view === "front" ? -1 : 1;
    let best: Vec3 = [0, 0, 0], n: Vec3 = [0, 1, 0], top = -99;
    for (const { t: [a, b, c], A, B, C, all, a0, a1, b0, b1 } of view === "top" ? fromTop : view === "side" ? fromSide : fromFront) {
      if (q[0] < a0 || q[0] > a1 || q[1] < b0 || q[1] > b1) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
      if (at[axis] * out <= top) continue;
      top = at[axis] * out;
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * (g[axis] * out < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, side * (best[2] + n[2] * proud)];
  };
}

/** The half width of the skin where it stands y high at d, below its widest height. */
const lowHalf = (d: number, y: number): number => { for (let u = 2; u < 4; u += 0.004) { const p = section(u, d); if (p[0] <= y) return p[1]; } return 0; };

/** The leading bogie's bay under the cab: its ceiling, and the wall closing the chin ahead of it; the car's floor carries it on. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), top = BODY.A - 0.004;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("bogie bay", () => {
    const ds = [1.83, 2.1, 2.7, 3.9, JOIN + 0.02];
    for (let i = 0; i + 1 < ds.length; i++) {
      const a = ds[i]!, b = ds[i + 1]!, za = lowHalf(Math.min(a, JOIN), top) - 0.003, zb = lowHalf(Math.min(b, JOIN), top) - 0.003;
      quad("under", [X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, -za], [0, -1, 0]);
    }
    const wall: Array<readonly [number, number, number]> = [];
    for (let i = 0; i + 1 < CHIN_REAR.length; i++) for (let k = 0; k < 4; k++) {
      const p = CHIN_REAR[i]!, q = CHIN_REAR[i + 1]!, d = p[0] + ((q[0] - p[0]) * k) / 4, y = p[1] + ((q[1] - p[1]) * k) / 4;
      if (y > BOTTOM(d) + 0.01) wall.push([d, y, lowHalf(d, y)]);
    }
    for (let i = 0; i + 1 < wall.length; i++) {
      const a = wall[i]!, b = wall[i + 1]!;
      quad("under", [X(a[0]), a[1], a[2]], [X(b[0]), b[1], b[2]], [X(b[0]), b[1], -b[2]], [X(a[0]), a[1], -a[2]], [-e, -0.6, 0]);
    }
  });
}

/** What stands on the skin: the lamps' lights, the mask's screws, the wiper, the set's name and its makers. */
function details(m: MeshBuilder, X: At, name: string): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X);
  const normal = (view: View, s: number): Vec3 => (view === "top" ? [e * 0.4, 1, 0] : view === "side" ? [0, 0, s] : [e, 0.4, 0]);
  const disc = (view: View, mat: string, s: number, c: Pt, r: number, proud: number, n = 10): void => {
    const at = (i: number): Vec3 => on(view, [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)], s, proud), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(at(0), at(i), at(i + 1));
    m.facets(mat, tris, normal(view, s));
  };
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      for (const [z, y] of [[0.795, 1.685], [0.782, 1.835]] as const) { disc("front", "lampRim", s, [z, y], 0.069, 0.006, 12); disc("front", "lampHead", s, [z, y], 0.056, 0.011, 12); }
      disc("front", "lampRim", s, [0.798, 1.985], 0.062, 0.006, 12); disc("front", "lampRed", s, [0.798, 1.985], 0.053, 0.011, 12);
    }
    disc("top", "lampHead", 1, [0, 2.92], 0.06, 0.009);
  });
  m.scope("mask screws", () => {
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
      const a = MASK[i]!, z = a[0] - (a[0] / 0.75) * 0.03, d = a[1] + 0.028 * (1 - a[0] / 1.2);
      if (i > 0 || s > 0) disc("top", "screw", s, [z, d], 0.011, 0.004, 5);
    }
  });
  m.scope("wiper", () => {
    const at = (z: number, d: number, h: number): Vec3 => on("top", [z, d], 1, h);
    m.rod("wiper", at(0.14, 1.0, 0.0), at(0.4, 1.09, 0.04), 0.012, 5);
    m.rod("wiper", at(0.4, 1.09, 0.04), at(0.56, 1.24, 0.05), 0.012, 5);
    m.rod("wiper", at(0.56, 1.24, 0.05), at(0.61, 1.62, 0.045), 0.012, 5);
    m.rod("wiper", at(0.6, 1.28, 0.024), at(0.625, 2.03, 0.024), 0.016, 5);
  });
  // read from the left on each side: the set's name under the window, the makers low ahead of the first bogie
  const write = (text: string, mat: string, d0: number, d1: number, y: number, h: number, stroke: number): void => {
    const n = text.length, w = ((d1 - d0) / n) * 0.76, gap = ((d1 - d0) / n) * 0.24;
    for (const s of [1, -1]) {
      const back = s * e > 0, tris = strokeText(text, 0, y, h, w, gap, false, stroke).map((q): Vec3 => on("side", [back ? d1 - q[0]! : d0 + q[0]!, q[1]!], s, 0.004));
      m.facets(mat, tris, [0, 0, s]);
    }
  };
  m.scope("name", () => write(name, "lettering", 1.4, 1.86, 1.985, 0.078, 0.012));
  m.scope("makers", () => { write("BOMBARDIER", "lettering", 1.76, 2.11, 1.15, 0.036, 0.008); write("ALSTOM", "lettering", 1.38, 1.62, 1.15, 0.036, 0.008); });
}

/** Draws the nose; X the place of d metres behind the coupling plane. */
export function drawIcnNose(m: MeshBuilder, X: At, name: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    details(m, X, name);
  });
}
/** The body's half width on the flat side at height y. */
export const sideZ = (y: number): number => edgeAt([[BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean]], y);
