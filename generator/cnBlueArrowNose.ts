// The nose of the DJJ1 Blue Arrow's power car and driving trailer, from the tip to the joint ahead of
// the roof's louvres: a round bumper with the coupler hatch, a face rising straight at 40 degrees past
// the lamps to two upright windscreen panes, the grey canopy dipping round them in a bowl, the navy
// band sweeping down the flanks to the hatch's teal line. See docs/models/china-units-3.md, "The DJJ1
// Blue Arrow's body".
//
// Measured with cameras fitted together to four of the photographs in assets/cr-blue-arrow/ (SOURCES.md):
// the Guangshen set, 0007A, the preserved car at Huangsha and 0001A side-on (66 points, the train's joints
// 25.5 m apart among them, mostly within 3 px of 1280 px pictures), scaled on the 3.104 m width, the
// 20.5 m length and the 3.95 m roof. The paint's edges were cast on the fitted surface from two or three
// photographs each and agree within 5 cm. d metres run back from the tip, y up from the rail, z out from
// the centre line, the train's right positive.
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { facetMisses } from "./facetMiss.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { EMBLEM, HAN, stroke } from "./cnBlueArrowMarks.ts";

type At = (d: number) => number;

/** Where the nose ends: the roof's joint ahead of the louvres. */
export const JOIN = 4.95;
/** The nose's crown at the joint, the power car's roof. */
export const JOIN_TOP = 3.95;
/** The body behind the nose: half width, the widest height, the shoulder under the roof's edge, the lower fold and foot (over the bogies) with their half widths, the shoulder's lean. */
export const SECTION = { W: 1.552, Y: 1.6, S: 3.42, A: 1.36, B: 0.97, wa: 1.545, wl: 1.505, lean: 0.965, roofPower: 2.45, arc: 8 };
/** The navy band along every car. */
export const LINE: Pt = [1.38, 1.7];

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

const FORM = {
  top: [[0, 1.07], [0.03, 1.155], [0.1, 1.24], [0.3, 1.375], [0.6, 1.535], [1, 1.8], [1.4, 2.13], [1.8, 2.46], [2.3, 2.85], [2.8, 3.23], [3.2, 3.48], [3.6, 3.68], [4.2, 3.87], [JOIN, JOIN_TOP]] as Pt[],
  bottom: [[0, 1.07], [0.03, 0.985], [0.1, 0.9], [0.3, 0.76], [0.6, 0.6], [1, 0.44], [1.5, 0.36], [JOIN, 0.36]] as Pt[],
  half: [[0, 0], [0.03, 0.15], [0.09, 0.27], [0.2, 0.43], [0.4, 0.67], [0.6, 0.87], [0.8, 1.035], [1.05, 1.18], [1.4, 1.31], [1.9, 1.42], [2.5, 1.505], [3.2, 1.55], [JOIN, 1.552]] as Pt[],
  waist: [[0, 1.07], [1, 1.2], [3, 1.5], [JOIN, 1.6]] as Pt[],
  shoulder: [[0, 1.07], [0.3, 1.1], [1, 1.3], [1.7, 1.68], [2.4, 2.14], [3.2, 2.7], [4.1, 3.26], [JOIN, 3.42]] as Pt[],
  crest: [[0, 2.5], [0.5, 2.75], [1.5, 3], [2.5, 3], [3.5, 2.8], [JOIN, 2.45]] as Pt[],
  belly: [[0, 2.4], [1, 3], [JOIN, 3]] as Pt[],
  lean: [[0, 1], [3, 0.965], [JOIN, 0.965]] as Pt[],
  // the flanks' open lower edge, rising over the leading bogie
  edge: [[0, 0.36], [1.8, 0.38], [2.2, 0.42], [2.6, 0.5], [2.9, 0.61], [3.1, 0.77], [3.2, 0.95], [3.3, SECTION.B], [JOIN, SECTION.B]] as Pt[],
  // how far the flank draws in below the widest height: [metres below it, inset]; its first fold is the body's
  tuck: [[0, 0], [0.24, 0.007], [0.63, 0.047], [1.3, 0.2]] as Pt[],
};
/** The front wall of the leading bogie's bay. */
const BAY = 2.6;

const ROWS: readonly number[] = [0, 0.03, 0.09, 0.18, 0.3, 0.45, 0.6, 0.8, 1, 1.2, 1.4, 1.65, 1.9, 2.15, 2.4, 2.6, 2.75, 2.9, 3.05, 3.2, 3.4, 3.6, 3.9, 4.2, 4.55, JOIN];
const COLUMNS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.35, 1.7, 2, 2.35, 2.6, 2.8, 3, 3.33, 3.66, 4];
/** Behind this d paint is seen from the side, ahead of it from ahead. */
const FRONT = 0.3;

type Skin = (u: number, d: number) => Pt;
/** The surface at (u, d): the height and the half width. */
const SURFACE: Skin = (() => {
  const f = FORM;
  const TOP = smooth(f.top), BOTTOM = smooth(f.bottom), HALF = smooth(f.half), WAIST = smooth(f.waist), SHOULDER = smooth(f.shoulder), CREST = smooth(f.crest), BELLY = smooth(f.belly), LEAN = smooth(f.lean), EDGE = smooth(f.edge);
  const fold = f.tuck[1]![0];
  return (u, d) => {
    const w = HALF(d), lean = LEAN(d);
    if (u <= 1) {
      const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
      return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
    }
    if (u <= 2) { const y = SHOULDER(d); return [y + (WAIST(d) - y) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
    const n = 2 / BELLY(d), y = WAIST(d), y0 = BOTTOM(d);
    // round the belly to the centre line at the front; down the flank to its open edge behind it
    const t = Math.max(0, Math.min(1, (d - 1.2) / 1.2)), k = t * t * (3 - 2 * t);
    const b = ((u <= 3 ? (u - 2) * 0.62 : 0.62 + 0.38 * (u - 3)) * Math.PI) / 2;
    const round: Pt = [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
    const v = Math.min(1, u - 2), e = EDGE(d), yk = Math.max(y - fold, e + 0.02), yv = v <= 0.35 ? y + ((yk - y) * v) / 0.35 : yk + ((e - yk) * (v - 0.35)) / 0.65;
    const zv = w - edgeAt(f.tuck, y - yv), open: Pt = [yv, u <= 3 ? zv : zv * (4 - u)];
    return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
  };
})();
/** The skin, for the checks: [d, y, z] at (u, d). */
export function nosePoint(u: number, d: number): Vec3 { const p = SURFACE(u, d); return [d, p[0], p[1]]; }

// ---------------------------------------------------------------------------
// the paint's outlines

/** What a field is seen from: the side [d, y], above [z, d] or ahead [z, y]. */
type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
interface Part { view: View; poly: Pt[] }
interface Field { mat: string; parts: Part[] }

/** The pieces between two lines that run back, cut at every place either bends. */
function strip(lo: readonly Pt[], hi: readonly Pt[]): Pt[][] {
  const from = Math.max(lo[0]![0], hi[0]![0]), to = Math.min(lo[lo.length - 1]![0], hi[hi.length - 1]![0]);
  const ds = [...lo.map((p) => p[0]), ...hi.map((p) => p[0])].filter((d) => d >= from && d <= to).sort((a, b) => a - b), at: number[] = [];
  for (const d of ds) if (!at.length || d - at[at.length - 1]! > 1e-6) at.push(d);
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const a = at[i]!, b = at[i + 1]!, p: Pt[] = [[a, edgeAt(lo, a)], [b, edgeAt(lo, b)]];
    if (edgeAt(hi, b) - edgeAt(lo, b) > 1e-4) p.push([b, edgeAt(hi, b)]);
    if (edgeAt(hi, a) - edgeAt(lo, a) > 1e-4) p.push([a, edgeAt(hi, a)]);
    if (p.length > 2) out.push(p);
  }
  return out;
}

/** The band's edges on the flank [d, y]: along the body, sweeping down past the hatch's edge to the bumper. */
export const BAND_TOP: readonly Pt[] = [[FRONT, 1.055], [0.5, 1.075], [0.7, 1.115], [0.85, 1.165], [1.05, 1.23], [1.5, 1.35], [2.1, 1.48], [2.6, 1.585], [3.1, 1.645], [3.6, 1.68], [4.2, LINE[1]], [JOIN, LINE[1]]];
export const BAND_LOW: readonly Pt[] = [[FRONT, 0.92], [0.5, 0.935], [0.7, 0.965], [0.85, 1], [1.05, 1.05], [1.5, 1.14], [2.1, 1.24], [2.6, 1.305], [3.1, 1.345], [3.6, 1.37], [4.2, LINE[0]], [JOIN, LINE[0]]];
/** The same line across the bumper, seen from ahead [z, y]. */
const FRONT_TOP: readonly Pt[] = [[0, 1.065], [0.3, 1.06], [0.56, 1.055], [0.9, 1.1]];
const FRONT_LOW: readonly Pt[] = [[0, 0.935], [0.3, 0.925], [0.56, 0.92], [0.9, 0.95]];
/** The hatch's edge: teal ahead of it, navy behind. */
const HATCH = 0.835;

/** The canopy's edge: the bowl under the windscreens from above [z, d], then along the flank [d, y] up to the roof's edge. */
export const BOWL: readonly Pt[] = [[0, 1.6], [0.16, 1.615], [0.32, 1.655], [0.5, 1.715], [0.66, 1.775], [0.85, 1.885], [1.03, 2.09], [1.18, 2.37], [1.29, 2.63], [1.39, 2.9]];
export const BROW: readonly Pt[] = [[2.9, 2.934], [3.1, 3.025], [3.4, 3.14], [3.85, 3.28], [4.3, 3.355], [4.6, 3.375], [JOIN, 3.375]];

/** An outline with round corners: [z, d, radius]. */
function rounded(p: ReadonlyArray<readonly [number, number, number]>, n = 3): Pt[] {
  return p.flatMap(([x, y, r], i): Pt[] => {
    const a = p[(i + p.length - 1) % p.length]!, b = p[(i + 1) % p.length]!, la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const from: Pt = [x + ((a[0] - x) / la) * r, y + ((a[1] - y) / la) * r], to: Pt = [x + ((b[0] - x) / lb) * r, y + ((b[1] - y) / lb) * r];
    return Array.from({ length: n + 1 }, (_, k): Pt => { const t = k / n, u = 1 - t; return [u * u * from[0] + 2 * u * t * x + t * t * to[0], u * u * from[1] + 2 * u * t * y + t * t * to[1]]; });
  });
}
/** From above [z, d]: a windscreen pane's rubber frame, a lamp's window and the middle panel, on the train's right. */
export const SCREEN: readonly Pt[] = rounded([[0.045, 2.8, 0.2], [0.925, 2.93, 0.13], [0.9, 2.12, 0.2], [0.075, 2.03, 0.13]]);
export const LAMP: readonly Pt[] = rounded([[0.4, 1.6, 0.06], [0.915, 1.69, 0.06], [0.92, 1.385, 0.08], [0.41, 1.29, 0.05]], 2);
const PANEL: readonly Pt[] = [[0, 1.59], [0.15, 1.6], [0.18, 1.57], [0.19, 1.3], [0.165, 1.262], [0, 1.262]];
/** From the side [d, y]: the cab's window, the flap ahead of it. */
export const CAB_WINDOW: readonly Pt[] = rounded([[3.36, 3.08, 0.13], [3.99, 3.08, 0.13], [3.99, 2.42, 0.16], [3.36, 2.42, 0.13]]);
const FLAP: readonly Pt[] = [[3.3, 2.9], [3.12, 2.885], [2.88, 2.7], [2.87, 2.41], [3.28, 2.41]];
/** The hatch's own joints: the rim, the cap ahead of it, the flank's riveted joint. */
export const RIM: readonly Pt[] = [[0.8, 1.72], [0.8, 1.5], [0.82, 1.35], [HATCH, 1.2], [HATCH, 1], [0.85, 0.82], [0.88, 0.64], [0.96, 0.5], [1.06, 0.4]];
const CAP: readonly Pt[] = [[0.5, 1.55], [0.51, 1.42], [0.55, 1.33], [0.6, 1.21], [0.64, 1], [0.67, 0.88], [0.74, 0.7], [0.82, 0.55]];

const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const convex = (view: View, p: readonly Pt[]): Part => ({ view, poly: areaOf(p) < 0 ? [...p].reverse() : [...p] });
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
const grown = (p: readonly Pt[], by: number): Pt[] => {
  const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return p.map((q): Pt => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [c[0] + ((q[0] - c[0]) * (l + by)) / l, c[1] + ((q[1] - c[1]) * (l + by)) / l]; });
};

const pieces = (view: View, p: ReadonlyArray<readonly Pt[]>): Part[] => p.map((q) => convex(view, q));
const behind = (p: readonly Pt[], d0: number, d1: number): Pt[] => [[d0, edgeAt(p, d0)], ...p.filter((q) => q[0] > d0 + 1e-6 && q[0] < d1 - 1e-6), [d1, edgeAt(p, d1)]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const back = 2.9, foot = (d0: number, d1: number): Pt[][] => strip([[d0, -9], [d1, -9]], behind(BAND_LOW, d0, d1));
  return [
    { mat: "clearPane", parts: star("top", grown(SCREEN, -0.05)) },
    { mat: "rubber", parts: star("top", SCREEN) },
    { mat: "lampLens", parts: star("top", grown(LAMP, -0.02)) },
    { mat: "lampRim", parts: star("top", LAMP) },
    { mat: "mesh", parts: star("top", PANEL, [0.08, 1.4]) },
    { mat: "seam", parts: [...line("top", [[0, 1.6], [0.155, 1.61], [0.19, 1.575], [0.2, 1.3], [0.17, 1.252], [0, 1.252]], 0.012), ...line("side", RIM, 0.012), ...line("side", CAP, 0.012), ...line("side", [[HATCH, 1.37], [3.2, 1.37], [3.2, 0.96]], 0.012), ...line("side", FLAP, 0.01, true)] },
    { mat: "canopy", parts: [...star("top", [...BOWL, [0, back]], [0.3, 2.4]), ...pieces("side", strip(BROW, [[back, 9], [JOIN, 9]]))] },
    { mat: "clearPane", parts: star("side", grown(CAB_WINDOW, -0.055)) },
    { mat: "rubber", parts: star("side", CAB_WINDOW) },
    { mat: "teal", parts: [...pieces("front", strip(FRONT_LOW, FRONT_TOP)), ...pieces("side", strip(behind(BAND_LOW, FRONT, HATCH), behind(BAND_TOP, FRONT, HATCH)))] },
    { mat: "navy", parts: pieces("side", strip(behind(BAND_LOW, HATCH, JOIN), behind(BAND_TOP, HATCH, JOIN))) },
    { mat: "lower", parts: [...pieces("side", foot(FRONT, JOIN)), ...pieces("front", strip([[0, -9], [0.9, -9]], FRONT_LOW))] },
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

/** The skin's own triangles on the +Z half: behind the chin the belly is dark, over the bogie it is open. */
function halfSkin(): Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> {
  const out: Array<{ t: [Vec3, Vec3, Vec3]; under: boolean }> = [], at = SURFACE, bay = BAY;
  const grid = ROWS.map((d) => COLUMNS.map((u): Vec3 => { const p = at(u, d); return [d, p[0], p[1]]; }));
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, below = COLUMNS[j]! >= 3 && d0 >= 1.8;
    if (below && d0 >= bay - 1e-6) continue;
    const a = grid[i]![j]!, b = grid[i]![j + 1]!, c = grid[i + 1]![j + 1]!, e = grid[i + 1]![j]!;
    if (size([a, b, c]) > 1e-7) out.push({ t: [a, b, c], under: below });
    if (size([a, c, e]) > 1e-7) out.push({ t: [a, c, e], under: below });
  }
  return out;
}

function skin(m: MeshBuilder, X: At): void {
  const WAIST = smooth(FORM.waist);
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
      // the front is seen from ahead, the flanks from the side; what is seen from above stands over the belly
      const d = (t[0][0] + t[1][0] + t[2][0]) / 3;
      const near = f.parts.filter((p) => { if ((p.view === "front" && d > FRONT) || (p.view === "side" && d < FRONT) || (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < 1.1)) return false; const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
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
export function placer(X: At): (view: "side" | "top", p: Pt, s: number, proud: number) => Vec3 {
  const tris = halfSkin().filter((q) => !q.under).map((q) => q.t);
  return (view, p, s, proud) => {
    // from above the other half is the mirror of this one
    const flip = view === "top" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, side = flip ? -s : s, height: 1 | 2 = view === "top" ? 1 : 2, [i, j] = AXES[view];
    let best: Vec3 = [view === "top" ? q[1] : q[0], 0, 0], n: Vec3 = [0, 1, 0], top = -9;
    for (const [a, b, c] of tris) {
      if (facetMisses(q[0], q[1], a[i], a[j], b[i], b[j], c[i], c[j])) continue;
      const A = seen(a, view), B = seen(b, view), C = seen(c, view), all = areaOf([A, B, C]);
      if (Math.abs(all) < 1e-9) continue;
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

/** The leading bogie's bay: its ceiling, its front wall and the flanks' inner faces; the car's floor carries it on. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), at = SURFACE, rows = ROWS.filter((d) => d >= BAY - 1e-6), T = 0.05, top = 1.25;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const wall = SECTION.wl - T - 0.03;
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!, [pa, pb] = [at(3, a), at(3, b)], za = Math.min(wall, pa[1] - T), zb = Math.min(wall, pb[1] - T);
      quad("under", [X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, -za], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(a), top, s * za], [X(b), top, s * zb], [X(b), pb[0], s * zb], [X(a), pa[0], s * za], [0, 0, -s]);
        quad("lower", [X(a), pa[0], s * za], [X(b), pb[0], s * zb], [X(b), pb[0], s * pb[1]], [X(a), pa[0], s * pa[1]], [-e * 0.3, -1, 0]);
      }
    }
    const p = at(3, BAY), z = Math.min(wall, p[1] - T);
    quad("under", [X(BAY), top, z], [X(BAY), top, -z], [X(BAY), p[0], -z], [X(BAY), p[0], z], [-e, 0, 0]);
  });
}

/** The plough under the bumper: round in plan, flaring out to its foot in a hollow curve. */
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const plan: readonly Pt[] = [[0.6, 0], [0.64, 0.32], [0.76, 0.6], [1, 0.86], [1.4, 1.07], [1.95, 1.2], [2.5, 1.24]];
  const ring = [...plan.slice(1).reverse().map(([d, z]): Pt => [d, -z]), ...plan];
  const under = (d: number, z: number): number => { for (let u = 2.2; u <= 4; u += 0.02) { const p = SURFACE(u, d); if (p[1] <= z) return Math.min(0.5, p[0] + 0.03); } return SURFACE(4, d)[0] + 0.03; };
  // the top, the hollow and the foot: how far each stands in from the foot's plan
  const level = (inset: number, y: (d: number, z: number) => number): Vec3[] => ring.map(([d, z]): Vec3 => { const q = z * (1 - inset * 0.9), b = d + inset * Math.max(0, 1 - (d - 0.6) / 2.4) * 1.1; return [X(b), y(b, Math.abs(q)), q]; });
  const rows = [level(0.15, under), level(0.1, () => 0.3), level(0, () => 0.17)];
  m.scope("plough", () => {
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < ring.length; i++) {
      const [a, b, c, d] = [rows[r]![i]!, rows[r]![i + 1]!, rows[r + 1]![i + 1]!, rows[r + 1]![i]!];
      m.facets("plough", [a, b, c, a, c, d], [e * 0.6, 0.1, (ring[i]![1] + ring[i + 1]![1]) / 2]);
    }
    const lo = rows[2]!, hi = rows[0]!, mid = rows[1]!, cap: Vec3[] = [], k = plan.length - 1;
    for (let i = 0; i < k; i++) {
      const a = lo[k + i]!, b = lo[k + i + 1]!, c: Vec3 = [b[0], b[1], -b[2]], d: Vec3 = [a[0], a[1], -a[2]];
      cap.push(a, b, c);
      if (i > 0) cap.push(a, c, d);
    }
    m.facets("under", cap, [0, -1, 0]);
    for (const [p, q] of [[hi[2 * k]!, mid[2 * k]!], [mid[2 * k]!, lo[2 * k]!]] as const) {
      const p2: Vec3 = [p[0], p[1], -p[2]], q2: Vec3 = [q[0], q[1], -q[2]];
      m.facets("under", [p, p2, q2, p, q2, q], [-e, 0, 0]);
    }
  });
}

/** What stands on the skin: the lamps, the emblem, the wipers, the number and the name under the cab's window. */
function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X);
  const disc = (mat: string, s: number, c: Pt, r: Pt, proud: number, n = 12): void => {
    const at = (i: number): Vec3 => on("top", [c[0] + r[0] * Math.cos((i / n) * 2 * Math.PI), c[1] + r[1] * Math.sin((i / n) * 2 * Math.PI)], s, proud), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(at(0), at(i), at(i + 1));
    m.facets(mat, tris, [e * 0.5, 1, 0]);
  };
  m.scope("lamps", () => {
    // two round lamps behind each window: the headlight outside, the red marker inside it
    for (const s of [1, -1]) {
      disc("lampBowl", s, [0.775, 1.515], [0.115, 0.1], 0.004);
      disc("lampHead", s, [0.775, 1.515], [0.09, 0.08], 0.008);
      disc("lampBowl", s, [0.535, 1.475], [0.1, 0.085], 0.004);
      disc("lampCore", s, [0.535, 1.475], [0.075, 0.065], 0.008);
    }
  });
  m.scope("emblem", () => {
    // read from ahead: the arrow points to the train's right
    for (const part of EMBLEM) {
      const tris = part.tris.map((p): Vec3 => on("top", [0.59 - p[0] * 1.18, 0.86 + p[1] * 0.35], 1, 0.005));
      m.facets(part.mat, tris, [e * 0.5, 1, 0]);
    }
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const at = (z: number, d: number, h: number): Vec3 => on("top", [z, d], s, h), foot: Pt = [0.48, 1.97], tip: Pt = [0.15, 2.42];
      m.rod("wiperArm", at(foot[0], foot[1], 0), at(foot[0], foot[1], 0.06), 0.03, 6);
      m.rod("wiperArm", at(foot[0], foot[1], 0.055), at(tip[0], tip[1], 0.05), 0.014, 4);
      m.rod("wiperArm", at(foot[0] - 0.06, foot[1] - 0.02, 0.055), at(tip[0] - 0.02, tip[1] - 0.06, 0.05), 0.009, 4);
      m.rod("wiperArm", at(0.17, 2.14, 0.026), at(0.155, 2.4, 0.026), 0.012, 4);
      m.rod("wiperArm", at(0.155, 2.4, 0.026), at(0.17, 2.62, 0.026), 0.012, 4);
    }
  });
  m.scope("number", () => {
    for (const s of [1, -1]) {
      // the +Z side reads toward the nose when the nose stands at +X
      const at = (d0: number, d1: number) => (u: number): number => (s * e < 0 ? d0 + u : d1 - u);
      const put = (mat: string, tris: readonly Pt[], u: (x: number) => number, y: number): void => m.facets(mat, tris.map((p) => on("side", [u(p[0]), y + p[1]], s, 0.005)), [0, 0, s]);
      put("numberRed", strokeText(number, 0, 0, 0.115, 0.055, 0.016, false, 0.017).map((p): Pt => [p[0]!, p[1]!]), at(3.37, 3.37 + [...number].length * 0.071 - 0.016), 2.205);
      [..."\u65b0\u65f6\u901f"].forEach((g, i) => put("navy", HAN[g]!.flatMap((q) => stroke(q, 0.045)).map((p): Pt => [i * 0.18 + p[0] * 0.155, p[1] * 0.23]), at(3.53, 4.045), 1.845));
    }
  });
  m.scope("ports", () => {
    // the round sockets in the grey under the cab
    for (const s of [1, -1]) for (const [d, y] of [[3.42, 1.2], [4.72, 1.17]] as const) m.facets("slot", ngon(8, 0.055, 0, d, y).flatMap((_, i, r) => (i > 1 ? [r[0]!, r[i - 1]!, r[i]!] : [])).map((p) => on("side", [p[0], p[1]], s, 0.005)), [0, 0, s]);
  });
}

/** A nose from its tip to the joint, X the place of d behind the tip. */
export function drawBlueArrowNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    plough(m, X);
    details(m, X, number);
  });
}
