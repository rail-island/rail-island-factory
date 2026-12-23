// The nose of the TGV M (Alstom Avelia Horizon), from its tip to the joint ahead of the cab door:
// the deep blunt coupler cover, the hood rising in one line through the windscreen into the crown,
// the black mask holding the headlamps, the grey skirt arching over the leading bogie. See
// docs/models/france-trains.md.
//
// Measured with cameras fitted together to six photographs (assets/sncf-tgv-m/SOURCES.md): four of
// set 1402 at Tournai, 997 at the Gare de Lyon and at Plouaret; 34 points, mostly within 3 px of
// 1280 px pictures. The paint's edges were followed in two to four of them each and agree within
// 5 cm. d metres run back from the tip, y up from the rail, z out from the centre line.
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { edgeAt } from "./seriesCab.ts";

type At = (d: number) => number;

/** The cars' section behind the nose: half width, belly, shoulder, crown, the skirt's top and bottom behind the panels (frTgvMCar.ts). */
export const BODY = { W: 1.452, Y: 0.98, S: 3.66, C: 4.318, lean: 0.97, B: 0.58, A: 0.8, roofPower: 2.5, arc: 10 } as const;
/** Where the nose ends: the joint ahead of the cab door. */
export const JOIN = 6.02;
/** The leading bogie's centre behind the tip, and the front wall of its bay. */
export const NOSE_BOGIE = 5.72;
const BAY = 3.45;
/** The skirts' lower edge along the whole power car: the wheels show under it. */
export const SKIRT_FOOT = 0.55;
/** The crown still rises behind the joint: [d behind the joint, height]. */
export const CROWN_RISE: Pt[] = [[0, 4.285], [0.25, 4.305], [0.6, BODY.C]];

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

const TIP = 1.05;
/** The centre line's top: a deep round tip, then one long line rising at 27 degrees over the hood and the windscreen into the crown. */
const TOP = smooth([[0, TIP], [0.012, 1.15], [0.045, 1.235], [0.11, 1.315], [0.2, 1.385], [0.35, 1.465], [0.6, 1.57], [0.85, 1.68], [1.1, 1.795], [1.5, 2.01], [2, 2.255], [2.4, 2.455], [2.87, 2.69], [3.25, 2.895], [3.65, 3.135], [4.1, 3.42], [4.5, 3.69], [4.75, 3.845], [5.1, 4.02], [5.6, 4.195], [JOIN, CROWN_RISE[0]![1]]]);
const BOTTOM = smooth([[0, TIP], [0.012, 0.89], [0.045, 0.775], [0.11, 0.68], [0.2, 0.605], [0.35, 0.525], [0.55, 0.455], [0.8, 0.41], [1.2, 0.39], [2, 0.44], [2.6, SKIRT_FOOT], [JOIN, SKIRT_FOOT]]);
const HALF = smooth([[0, 0], [0.012, 0.21], [0.045, 0.365], [0.11, 0.495], [0.2, 0.595], [0.35, 0.69], [0.55, 0.77], [0.8, 0.845], [1.1, 0.935], [1.4, 1.04], [1.95, 1.205], [2.4, 1.31], [2.9, 1.39], [3.5, 1.44], [4.2, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.35, 1.06], [0.8, 1.08], [2, 1.12], [3.5, 1.15], [5, 1.05], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.35, 1.13], [0.8, 1.2], [1.4, 1.36], [2, 1.52], [2.4, 1.68], [2.8, 1.85], [3.25, 2.1], [4.3, 2.65], [5, 3.1], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder (the hood nearly flat across, the cab round) and below the waist. */
const CREST = smooth([[0, 2.4], [0.2, 3], [0.8, 4.4], [1.4, 4.8], [1.95, 4.4], [2.4, 3.5], [2.8, 3], [3.25, 2.6], [4.3, 2.25], [5, BODY.roofPower], [JOIN, BODY.roofPower]]);
const BELLY = smooth([[0, 2.6], [0.3, 2.9], [0.9, 3], [JOIN, 3]]);
const LEAN = smooth([[0, 1], [0.8, 0.99], [JOIN, BODY.lean]]);
/** The skirts' lower edge, half width: behind the front bib the section stands open below. */
const EDGE_Z = smooth([[1, 0.86], [1.6, 1.08], [2.2, 1.27], [2.9, 1.38], [3.6, 1.425], [JOIN, 1.435]]);

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const n = 2 / BELLY(d), y = WAIST(d), y0 = BOTTOM(d);
  // round the belly to the centre line at the front; straight down the skirt to its open edge behind it
  const t = Math.max(0, Math.min(1, (d - 1) / 1.5)), k = t * t * (3 - 2 * t);
  const b = ((u <= 3 ? (u - 2) * 0.62 : 0.62 + 0.38 * (u - 3)) * Math.PI) / 2;
  const round: Pt = [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
  const v = Math.min(1, u - 2), open: Pt = [y + (y0 - y) * v, u <= 3 ? w + (EDGE_Z(d) - w) * v ** 1.6 : EDGE_Z(d) * (4 - u)];
  return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

const ROWS: readonly number[] = [0, 0.012, 0.03, 0.06, 0.11, 0.17, 0.24, 0.33, 0.43, 0.54, 0.66, 0.8, 0.95, 1.12, 1.35, 1.6, 1.9, 2.2, 2.5, 2.8, 3.1, BAY, 3.8, 4.1, 4.4, 4.7, 5, 5.3, 5.65, JOIN];
const COLUMNS: readonly number[] = [0, 0.15, 0.3, 0.43, 0.55, 0.66, 0.77, 0.88, 1, 1.35, 1.7, 2, 2.17, 2.34, 2.51, 2.68, 2.85, 3, 3.3, 3.65, 4];

// ---------------------------------------------------------------------------
// the paint's outlines

/** What a field is seen from: the side [d, y], above [z, d] or ahead [z, y]. */
type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
interface Part { view: View; poly: Pt[] }
interface Field { mat: string; parts: Part[] }

/** The mask's lower edge [d, y]: across the tip, up the flanks beside the lamps and the windscreen, closing over the crown behind the roof lamp. */
export const MASK: readonly Pt[] = [[-0.02, 1.12], [0.012, 1.13], [0.05, 1.165], [0.14, 1.235], [0.34, 1.32], [0.58, 1.405], [0.8, 1.475], [1.08, 1.6], [1.45, 1.795], [1.88, 2.015], [2.37, 2.225], [2.85, 2.445], [3.2, 2.63], [3.6, 2.89], [4.11, 3.23], [4.4, 3.455]];
/** Its end over the crown behind the roof lamp, from above [z, d]. */
const MASK_END: readonly Pt[] = [[0, 5.53], [0.16, 5.52], [0.3, 5.46], [0.43, 5.37], [0.56, 5.23], [0.69, 5.05], [0.8, 4.84], [0.88, 4.62]];
/** The skirt's upper edge [d, y]: from the cover's lower corner up over the leading bogie and down to the car's own skirt. */
export const SKIRT_TOP: readonly Pt[] = [[0.95, 0.485], [1.15, 0.56], [1.5, 0.672], [1.84, 0.765], [2.1, 0.815], [2.44, 0.915], [2.88, 1.025], [3.24, 1.09], [3.56, 1.14], [4.05, 1.19], [4.35, 1.2], [4.66, 1.17], [5.39, 1.08], [JOIN, 0.985]];
/** The windscreen in its frame, from above [z, d] (the half): the frame's outline, the glass's foot, the clear pane. */
const FRAME: readonly Pt[] = [[0, 4.42], [0.38, 4.43], [0.66, 4.49], [0.78, 3.85], [0.9, 3.21], [0.72, 3.05], [0.5, 2.95], [0.25, 2.905], [0, 2.89]];
const PANE: readonly Pt[] = [[0, 4.2], [0.36, 4.19], [0.55, 4.23], [0.66, 3.75], [0.755, 3.3], [0.62, 3.2], [0.45, 3.11], [0.22, 3.06], [0, 3.05]];
/** The black apron under the glass, its grilles beside the middle panel. */
const APRON: readonly Pt[] = [[0, 2.89], [0.25, 2.905], [0.5, 2.95], [0.72, 3.05], [0.9, 3.21], [1.0, 2.79], [0.68, 2.29], [0.33, 1.91], [0, 1.82]];
const GRILLE: readonly Pt[] = [[0.62, 2.27], [0.26, 2.37], [0.345, 2.0]];
/** A headlamp [z, d]: its clear lens, the black glass running on behind it. */
const LENS: readonly Pt[] = [[0.735, 1.55], [0.56, 1.395], [0.43, 1.21], [0.39, 1.06], [0.44, 0.93], [0.58, 0.86], [0.71, 0.94], [0.82, 1.15], [0.905, 1.42], [0.86, 1.5]];
const LAMP_TAIL: readonly Pt[] = [[0.755, 1.575], [0.875, 1.525], [0.93, 1.44], [1.005, 1.72], [1.05, 1.97], [1.0, 1.95], [0.89, 1.72]];
/** The roof lamp's half-moon window over the windscreen. */
const ROOF_LAMP: readonly Pt[] = [[0, 5.22], [0.18, 5.2], [0.34, 5.14], [0.48, 5.02], [0.58, 4.86], [0.6, 4.76], [0.3, 4.7], [0, 4.69]];
/** The cab's side window [d, y]: the black surround, the pane in it. */
export const CAB_WINDOW: readonly Pt[] = [[4.28, 2.88], [4.34, 3.03], [4.56, 3.14], [4.99, 3.26], [5.35, 3.3], [5.53, 3.25], [5.66, 3.1], [5.7, 2.92], [5.64, 2.75], [5.5, 2.59], [5.22, 2.5], [5.0, 2.515], [4.67, 2.58], [4.38, 2.695]];
const CAB_PANE: readonly Pt[] = [[4.48, 2.86], [4.55, 2.96], [4.95, 3.09], [5.38, 3.17], [5.4, 2.72], [5.2, 2.67], [4.85, 2.72]];
/** The coupler cover's seam, from above, from the side and from ahead, and the seams and flaps behind it from the side. */
const COVER_TOP: readonly Pt[] = [[0, 0.63], [0.3, 0.64], [0.55, 0.675], [0.7, 0.72], [0.79, 0.78]];
const COVER_SIDE: readonly Pt[] = [[0.77, 1.495], [0.835, 1.4], [0.85, 1.22], [0.845, 1], [0.815, 0.8], [0.8, 0.67], [0.775, 0.6], [0.735, 0.555], [0.695, 0.535]];
/** The cover's rearmost d. */
const COVER_END = 0.83;
const COVER_LOW: readonly Pt[] = [[0.615, 0.553], [0.52, 0.54], [0.4, 0.528], [0.2, 0.52], [0, 0.515]];
const BELT: readonly Pt[] = [[0.82, 0.815], [1.5, 0.81], [2.08, 0.815]];
const NOSE_SEAM: readonly Pt[] = [[2.4, 2.22], [2.44, 2.08], [2.53, 1.88], [2.68, 1.55], [2.89, 1.03]];
const HATCH: readonly Pt[] = [[2.53, 1.88], [1.93, 1.695], [1.83, 1.64], [1.8, 1.55], [1.88, 1.33], [1.97, 1.09], [2.02, 1.025], [2.1, 1.015], [2.82, 1.21]];
const FLAP: readonly Pt[] = [[2.8, 1.82], [3.14, 1.89], [3.21, 1.84], [3.23, 1.74], [3.19, 1.68], [2.9, 1.6]];
const LOW_FLAP: readonly Pt[] = [[4.65, 1.18], [4.68, 1.41], [4.75, 1.455], [5.1, 1.43], [5.17, 1.37], [5.2, 1.12]];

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
const grown = (p: readonly Pt[], by: number): Pt[] => {
  const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return p.map((q): Pt => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [c[0] + ((q[0] - c[0]) * (l + by)) / l, c[1] + ((q[1] - c[1]) * (l + by)) / l]; });
};

/** The half width where the surface over the waist stands y high at d. */
const atHeight = (d: number, y: number): number => { for (let u = 0; u < 2; u += 0.002) { const p = section(u, d); if (p[0] <= y) return p[1]; } return HALF(d); };

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  return [
    { mat: "clearPane", parts: star("top", PANE, [0.3, 3.6]) },
    { mat: "cabGlass", parts: star("top", FRAME, [0.3, 3.5]) },
    { mat: "intake", parts: star("top", GRILLE) },
    { mat: "maskSeam", parts: [...line("top", APRON.slice(4), 0.016), ...line("top", FRAME, 0.016)] },
    { mat: "apron", parts: star("top", APRON, [0.35, 2.5]) },
    { mat: "lampLens", parts: star("top", LENS) },
    { mat: "lampRim", parts: star("top", grown(LENS, 0.02)) },
    { mat: "lampTail", parts: star("top", LAMP_TAIL) },
    { mat: "roofLamp", parts: star("top", ROOF_LAMP, [0.2, 4.92]) },
    { mat: "lampRim", parts: line("top", ROOF_LAMP, 0.035) },
    { mat: "maskSeam", parts: [...line("top", COVER_TOP, 0.018), convex("front", [[0, 1.12], [0.007, 1.12], [0.007, 1.58], [0, 1.58]])] },
    { mat: "mask", parts: [...beyond(MASK, 9), ...star("top", [[0, 4.4], ...MASK_END, [atHeight(4.4, 3.455), 4.4]], [0.35, 4.75])] },
    { mat: "seam", parts: [...line("side", COVER_SIDE, 0.018), ...line("front", COVER_LOW, 0.016), convex("front", [[0, 0.5], [0.006, 0.5], [0.006, 1.12], [0, 1.12]]), ...line("side", BELT, 0.013), ...line("side", NOSE_SEAM, 0.014), ...line("side", HATCH, 0.013), ...line("side", FLAP, 0.013, true), ...line("side", LOW_FLAP, 0.013)] },
    { mat: "cabPane", parts: star("side", CAB_PANE) },
    { mat: "rubber", parts: star("side", CAB_WINDOW, [5.1, 2.9]) },
    { mat: "skirtSeam", parts: [...line("side", SKIRT_TOP, 0.022), ...line("side", [[2.1, 0.815], [2.25, 0.5]], 0.014), ...line("side", [[3.56, 1.14], [3.7, 0.5]], 0.014), ...line("side", [[5.39, 1.08], [5.4, 0.5]], 0.014)] },
    { mat: "skirtG", parts: beyond(SKIRT_TOP, -9) },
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

/** The skin's own triangles on the +Z half: behind the front bib the belly is dark, over the bogie it is open. */
function halfSkin(): Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> {
  const out: Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!, below = u0 >= 3 && d0 >= 2;
    if (below && d0 >= BAY - 1e-6) continue;
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push({ t: [a, b, c], under: below });
    if (size([a, c, e]) > 1e-7) out.push({ t: [a, c, e], under: below });
  }
  return out;
}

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
  for (const { t, under } of halfSkin()) {
    if (under) { put("under", t); continue; }
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [t];
    for (const f of fields) {
      // what is seen from ahead ends with the cover (the flanks behind it lie at the same heights), what is seen from above over the belly
      const near = f.parts.filter((p) => { if ((p.view === "front" && Math.min(t[0][0], t[1][0], t[2][0]) > COVER_END) || (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < 1.1)) return false; const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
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

/** Places on the skin's flat facets: seen from the side at (d, y) or from above at (z, d), `proud` off them. */
function placer(X: At): (view: "side" | "top", p: Pt, s: number, proud: number) => Vec3 {
  const tris = halfSkin().filter((q) => !q.under).map((q) => q.t);
  // each triangle as a view sees it, with its box (a little over the edge tolerance below): 2,000 places are
  // looked up among 1,000 triangles, and nearly every one is passed over by its box alone
  const boxed = (view: View) => tris.map((t) => {
    const A = seen(t[0], view), B = seen(t[1], view), C = seen(t[2], view), e = 1e-3;
    return {
      t, A, B, C, all: areaOf([A, B, C]),
      a0: Math.min(A[0], B[0], C[0]) - e, a1: Math.max(A[0], B[0], C[0]) + e, b0: Math.min(A[1], B[1], C[1]) - e, b1: Math.max(A[1], B[1], C[1]) + e,
    };
  }).filter((q) => Math.abs(q.all) >= 1e-9);
  const fromSide = boxed("side"), fromTop = boxed("top");
  return (view, p, s, proud) => {
    // from above the other half is the mirror of this one
    const flip = view === "top" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, side = flip ? -s : s, height: 1 | 2 = view === "top" ? 1 : 2;
    let best: Vec3 = [view === "top" ? q[1] : q[0], 0, 0], n: Vec3 = [0, 1, 0], top = -9;
    for (const { t: [a, b, c], A, B, C, all, a0, a1, b0, b1 } of view === "top" ? fromTop : fromSide) {
      if (q[0] < a0 || q[0] > a1 || q[1] < b0 || q[1] > b1) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
      if (at[height] <= top) continue;
      top = at[height];
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * (g[height] < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, side * (best[2] + n[2] * proud)];
  };
}

/** The leading bogie's bay: its ceiling, front wall and the skirts' inner faces; the car's floor carries it on. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), rows = ROWS.filter((d) => d >= BAY - 1e-6), T = 0.05, top = 0.94;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!, za = EDGE_Z(a) - T, zb = EDGE_Z(b) - T;
      quad("under", [X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, -za], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(a), top, s * za], [X(b), top, s * zb], [X(b), SKIRT_FOOT, s * zb], [X(a), SKIRT_FOOT, s * za], [0, 0, -s]);
        quad("skirtG", [X(a), SKIRT_FOOT, s * za], [X(b), SKIRT_FOOT, s * zb], [X(b), SKIRT_FOOT, s * EDGE_Z(b)], [X(a), SKIRT_FOOT, s * EDGE_Z(a)], [0, -1, 0]);
      }
    }
    const z = EDGE_Z(BAY);
    quad("under", [X(BAY), top, z - T], [X(BAY), top, T - z], [X(BAY), SKIRT_FOOT, T - z], [X(BAY), SKIRT_FOOT, z - T], [-e, 0, 0]);
  });
}

/** Under the cover: the dark grey fairing round the front, running back inside the skirts to the leading bogie. */
function bib(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  // half its plan [d, z] and its lower edge; the upper edge stands a little inside the skin
  const plan: readonly Pt[] = [[0.42, 0], [0.45, 0.24], [0.54, 0.45], [0.7, 0.6], [0.95, 0.73], [1.3, 0.88], [1.75, 1.04], [2.25, 1.17], [2.8, 1.29], [3.4, 1.35]];
  const foot: readonly Pt[] = [[0.42, 0.29], [1.3, 0.26], [2.25, 0.27], [2.8, 0.31], [3.4, 0.4]];
  const inside = (d: number, z: number): number => {
    for (let u = 2.2; u <= 4; u += 0.02) { const [y, w] = section(u, d); if (w <= z) return y + 0.035; }
    return BOTTOM(d) + 0.03;
  };
  const ring = [...plan.slice(1).reverse().map(([d, z]): Pt => [d, -z]), ...plan];
  const hi = ring.map(([d, z]): Vec3 => [X(d), inside(d, Math.abs(z) * 0.95), z * 0.95]), lo = ring.map(([d, z]): Vec3 => [X(d + 0.05), edgeAt(foot, d), z * 0.93]);
  m.scope("bib", () => {
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = hi[i]!, b = hi[i + 1]!, c = lo[i + 1]!, d = lo[i]!, mid = (ring[i]![1] + ring[i + 1]![1]) / 2;
      m.facets("bib", [a, b, c, a, c, d], [e * 0.6, -0.1, mid]);
    }
    const cap: Vec3[] = [], k = plan.length - 1;
    for (let i = 0; i < k; i++) {
      const a = lo[k + i]!, b = lo[k + i + 1]!, c: Vec3 = [b[0], b[1], -b[2]], d: Vec3 = [a[0], a[1], -a[2]];
      cap.push(a, b, c);
      if (i > 0) cap.push(a, c, d);
    }
    m.facets("under", cap, [0, -1, 0]);
    // its rear wall ahead of the bogie's bay
    const p = hi[2 * k]!, q = lo[2 * k]!, p2: Vec3 = [p[0], p[1], -p[2]], q2: Vec3 = [q[0], q[1], -q[2]];
    m.facets("under", [p, p2, q2, p, q2, q], [-e, 0, 0]);
  });
}

/** What stands on the skin: the lamps' lights, the wiper, handles and locks, the number, SNCF's emblem. */
function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X);
  const disc = (view: "side" | "top", mat: string, s: number, c: Pt, r: Pt, proud: number, n = 10): void => {
    const at = (i: number): Vec3 => on(view, [c[0] + r[0] * Math.cos((i / n) * 2 * Math.PI), c[1] + r[1] * Math.sin((i / n) * 2 * Math.PI)], s, proud), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(at(0), at(i), at(i + 1));
    m.facets(mat, tris, view === "top" ? [e * 0.4, 1, 0] : [0, 0, s]);
  };
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      disc("top", "lampCore", s, [0.735, 1.3], [0.085, 0.1], 0.004);
      disc("top", "lampHead", s, [0.735, 1.3], [0.06, 0.07], 0.008);
      disc("top", "lampCore", s, [0.57, 1.08], [0.06, 0.075], 0.004);
    }
    disc("top", "lampHead", 1, [0, 4.96], [0.065, 0.075], 0.008);
  });
  m.scope("grille bars", () => {
    // across the triangle's long side, from its foot up
    for (const s of [1, -1]) for (let k = 1; k <= 4; k++) {
      const t = k / 5, mix = (a: Pt, b: Pt, w: number): Pt => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
      const g = GRILLE, a = mix(g[2]!, g[0]!, t), b = mix(g[2]!, g[1]!, t), w = 0.014;
      const tris = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] + w], [a[0], a[1]], [b[0], b[1] + w], [a[0], a[1] + w]].map(([z, d]) => on("top", [z!, d!], s, 0.004));
      m.facets("mask", tris, [e * 0.4, 1, 0]);
    }
  });
  m.scope("wiper", () => {
    const pivot: Pt = [-0.16, 2.68], tip: Pt = [0.55, 3.93], mid: Pt = [0.3, 3.45];
    const at = (p: Pt, h: number): Vec3 => on("top", p, 1, h);
    for (const dz of [-0.05, 0.05]) m.rod("rubber", at([pivot[0] + dz, pivot[1]], -0.01), at([pivot[0] + dz, pivot[1]], 0.06), 0.03, 6);
    m.rod("rubber", at([pivot[0] - 0.05, pivot[1]], 0.05), at(mid, 0.055), 0.012, 4);
    m.rod("rubber", at([pivot[0] + 0.05, pivot[1]], 0.05), at([mid[0] + 0.06, mid[1] - 0.02], 0.055), 0.012, 4);
    m.rod("rubber", at([0.08, 3.05], 0.03), at(mid, 0.03), 0.01, 4);
    m.rod("rubber", at(mid, 0.03), at(tip, 0.03), 0.01, 4);
  });
  m.scope("handles", () => {
    for (const s of [1, -1]) {
      disc("side", "brass", s, [2.63, 1.735], [0.038, 0.05], 0.004, 8);
      for (const [d, y] of [[2.41, 1.73], [1.74, 1.4]] as const) disc("side", "brass", s, [d, y], [0.026, 0.072], 0.004, 8);
      disc("side", "slot", s, [2.41, 1.75], [0.018, 0.04], 0.007, 6);
      for (const [d, y] of [[1.9, 1.6], [2.55, 1.81], [2.07, 1.07], [2.73, 1.24], [3.13, 1.78], [2.23, 0.76], [3.45, 0.95], [3.75, 0.95], [5.25, 0.93], [4.75, 1.25], [4.9, 1.38], [5.85, 3.28], [5.86, 2.72], [5.87, 2.02], [5.87, 1.5]] as const) disc("side", "slot", s, [d, y], [0.018, 0.018], 0.004, 6);
      // the slot with its light over the side window
      const box = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void => { const p = [[d0, y0], [d1, y0 + 0.07], [d1, y1 + 0.07], [d0, y1]].map((q) => on("side", q as unknown as Pt, s, proud)); m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [0, 0.3, s]); };
      box("slot", 4.98, 5.1, 3.46, 3.49, 0.005);
    }
  });
  // the set's number and the power car's class under it, reading toward the nose on the right side
  const text = (mat: string, what: string, d0: number, d1: number, y: number, h: number, t: number, proud: number): void => {
    const n = what.length, w = (d1 - d0) / (n + (n - 1) * 0.22), raw = strokeText(what, 0, 0, h, w, w * 0.22, false, t);
    for (const s of [1, -1]) m.facets(mat, raw.map(([u, v]) => on("side", [s * e > 0 ? d1 - u : d0 + u, y + v], s, proud)), [0, 0, s]);
  };
  m.scope("number", () => {
    text("lettering", number, 1.12, 1.54, 1.235, 0.175, 0.034, 0.005);
    text("lettering", `TGV ${CLASS_NUMBER[number] ?? "22009"}`, 1.14, 1.56, 1.04, 0.07, 0.011, 0.005);
  });
  m.scope("emblem", () => {
    const flat = (mat: string, s: number, view: "side" | "top", p: readonly Pt[], proud: number): void => { const q = p.map((v) => on(view, v, s, proud)), tris: Vec3[] = []; for (let k = 1; k + 1 < q.length; k++) tris.push(q[0]!, q[k]!, q[k + 1]!); m.facets(mat, tris, view === "top" ? [e * 0.4, 1, 0] : [0, 0, s]); };
    // on the apron's middle panel, read from ahead: the viewer's left is +Z
    flat("carmine", 1, "top", [[0, 2.09], [0.15, 2.1], [0.17, 2.21], [0, 2.2]], 0.005);
    flat("carmine", 1, "top", [[0, 2.09], [0, 2.2], [-0.15, 2.2], [-0.17, 2.1]], 0.005);
    m.facets("white", strokeText("SNCF", 0, 0, 0.055, 0.055, 0.014, false, 0.011).map(([u, v]) => on("top", [0.131 - u, 2.118 + v], 1, 0.009)), [e * 0.4, 1, 0]);
    // beside the crew's door
    for (const s of [1, -1]) {
      flat("carmine", s, "side", [[5.42, 1.95], [5.76, 1.95], [5.78, 2.2], [5.46, 2.2]], 0.005);
      m.facets("white", strokeText("SNCF", 0, 0, 0.1, 0.055, 0.015, false, 0.015).map(([u, v]) => on("side", [s * e > 0 ? 5.735 - u : 5.475 + u, 2.02 + v], s, 0.009)), [0, 0, s]);
    }
  });
}
/** The power cars' own numbers: 1005's as photographed, 1403's counted on from 1402's 42003 and 42004. */
const CLASS_NUMBER: Record<string, string> = { "1005": "22009", "1403": "42005" };

/** The nose from its tip to the joint, X the place of d behind the tip. */
export function drawTgvMNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    bib(m, X);
    details(m, X, number);
  });
}
