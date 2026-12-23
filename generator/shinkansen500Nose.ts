// The nose of the 500 series Shinkansen, from its tip to the joint ahead of the first door: the
// flat round snout rising to the canopy like a fighter's, the ledge running back from the snout
// over the lower body, the skirt flaring out behind the snout, the long fairing over the leading
// bogie. See docs/models/shinkansen.md, "The 500 series".
//
// Measured with cameras fitted together to eight photographs (assets/shinkansen-500/SOURCES.md): the
// side at Himeji (V5) and Hitachi (522-1), the three-quarter and head-on views of W1, W2, V2 and of
// 521-1 in Kyoto; 27 points, mostly within 3 px of 1280 px pictures. d metres run back from the tip,
// y up from the rail, z out from the centre line. The real train is 3.38 m wide; the game's loading
// gauge lets 3.2 m stand, so z is the measured one times 0.947.
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type At = (d: number) => number;

/** The cars' section behind the nose: half width, belly, shoulder, crown, the lower body's foot and its half width (shinkansen500Car.ts). */
export const BODY = { W: 1.6, Y: 1.5, S: 2.8, C: 3.69, lean: 0.905, A: 1.16, wa: 1.585, power: 2.15, arc: 9 } as const;
/** Where the nose ends: ahead of the first door. */
export const JOIN = 9.65;
/** The leading bogie's centre behind the tip. */
export const NOSE_BOGIE = 5.75;
/** The front and rear walls of its bay. */
const BAY: Pt = [3.8, 7.85];
/** The ledge along the lower body: its top edge's height and half width behind the nose. */
export const LEDGE = { y: 0.99, z: 1.61 } as const;
/** The skirt's lower edge behind the nose, its half width there. */
export const SKIRT = { y: 0.21, top: 0.9 } as const;
/** The crown still rises behind the joint: [d behind the joint, height]. */
export const CROWN_RISE: Pt[] = [[0, 3.285], [0.35, 3.33], [0.95, 3.405], [1.85, 3.5], [3.05, 3.59], [4.05, 3.65], [5.2, BODY.C]];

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
const ramp = (x: number, a: number, b: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------
// the surface: d behind the tip, u round the section - 0 the crown, 2 the widest height, 3 the
// crease under the upper body, 4 the ledge's edge, 5 - 9 down the lower body to its foot, 10 the
// centre line below

const TIP = 0.63;
/** The centre line's top: the round flat snout, one line rising to the canopy, the canopy's back level before the roof rises on. */
const TOP = smooth([[0, TIP], [0.015, 0.7], [0.05, 0.76], [0.1, 0.802], [0.18, 0.855], [0.32, 0.93], [0.6, 1.072], [0.9, 1.212], [1.2, 1.332], [1.55, 1.45], [1.85, 1.555], [2.15, 1.655], [2.5, 1.765], [2.76, 1.84], [3.1, 1.925], [3.45, 2.03], [3.8, 2.175], [4.13, 2.32], [4.5, 2.47], [4.9, 2.64], [5.3, 2.78], [5.76, 2.92], [6.2, 3.02], [6.66, 3.1], [7.13, 3.16], [7.6, 3.195], [8.1, 3.215], [8.6, 3.225], [9.1, 3.24], [JOIN, CROWN_RISE[0]![1]]]);
const BOTTOM = smooth([[0, TIP], [0.015, 0.57], [0.05, 0.52], [0.1, 0.49], [0.18, 0.46], [0.32, 0.42], [0.65, 0.36], [1.05, 0.29], [1.3, 0.235]]);
const HALF = smooth([[0, 0], [0.015, 0.095], [0.05, 0.17], [0.1, 0.24], [0.18, 0.32], [0.32, 0.42], [0.55, 0.535], [0.9, 0.665], [1.3, 0.775], [2, 0.955], [3, 1.155], [4, 1.315], [5, 1.44], [6, 1.525], [7.5, 1.585], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.44, 0.71], [0.9, 0.84], [1.3, 0.94], [2, 1.07], [3, 1.21], [4, 1.31], [6, 1.42], [JOIN, BODY.Y]]);
const CREASE = smooth([[0, 0.625], [0.2, 0.64], [0.44, 0.675], [0.9, 0.775], [1.3, 0.845], [2, 0.95], [3, 1.05], [4, 1.11], [5, 1.14], [6, 1.155], [JOIN, BODY.A]]);
const CREST = smooth([[0, 2.45], [1, 2.3], [2, 2.1], [4, 1.88], [7, 1.88], [JOIN, BODY.power]]);
/** The crease lies in under the upper body; the ledge's edge stands out over it: from the widest half width. */
const TUCK = smooth([[0.3, 0], [1.3, 0.04], [4, 0.045], [JOIN, BODY.W - BODY.wa]]);
const REACH = smooth([[0.3, 0], [0.9, 0.035], [1.3, 0.07], [2, 0.095], [3, 0.11], [4, 0.1], [5, 0.075], [6, 0.055], [7.5, 0.04], [JOIN, LEDGE.z - BODY.W]]);
/** The flared foot of the skirt behind the snout, its half width. */
const FOOT = smooth([[1.3, 0.5], [1.8, 0.66], [2.4, 0.93], [2.8, 0.99], [3.54, 1.12], [3.7, 1.14]]);

/** The kit's section at the joint: the superelliptic roof, the side leaning in from the belly. */
const roofed = (u: number, top: number): Pt => {
  if (u >= 1) return [BODY.S + (BODY.Y - BODY.S) * (u - 1), BODY.W * (BODY.lean + (1 - BODY.lean) * (u - 1))];
  const a = (u * Math.PI) / 2, q = 2 / BODY.power;
  return [BODY.S + (top - BODY.S) * Math.max(0, Math.cos(a)) ** q, BODY.W * BODY.lean * Math.sin(a) ** q];
};
/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d);
  if (u <= 2) {
    const a = (u * Math.PI) / 4, q = 2 / CREST(d), y0 = WAIST(d), k = ramp(d, 6.5, JOIN);
    const oval: Pt = [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * Math.min(1, Math.sin(a)) ** q];
    if (k <= 0) return oval;
    const r = roofed(u, TOP(d));
    return [oval[0] + (r[0] - oval[0]) * k, oval[1] + (r[1] * (w / BODY.W) - oval[1]) * k];
  }
  const yc = CREASE(d), yl = yc - 0.035 * ramp(d, 0.3, 0.9) - (BODY.A - 0.035 - LEDGE.y) * ramp(d, 8.1, 9.3), zl = w + REACH(d);
  if (u <= 3) return [WAIST(d) + (yc - WAIST(d)) * (u - 2), w - TUCK(d) * (u - 2) ** 2];
  if (u <= 4) return [yc + (yl - yc) * (u - 3), w - TUCK(d) + (zl - w + TUCK(d)) * (u - 3)];
  // round under the snout
  const v = [0, 0.2, 0.42, 0.62, 0.8, 0.92, 1], i = Math.min(5, Math.floor(u - 4)), t = u - 4 - i, b = ((v[i]! + (v[i + 1]! - v[i]!) * t) * Math.PI) / 2, n = 2 / 2.4, y0 = Math.min(BOTTOM(d), yl - 0.01);
  const round: Pt = [yl - (yl - y0) * Math.sin(b) ** n, zl * Math.max(0, Math.cos(b)) ** n];
  const k = ramp(d, 1.2, 1.7);
  if (k <= 0) return round;
  // the flank turning under to the flared foot; over the bogie down to the fairing's edge
  const f = FOOT(d), g = zl - f, h = ramp(d, 3.45, 3.8);
  const foot = 0.29 + (SKIRT.y - 0.29) * ramp(d, 7.8, 8.1);
  const node = (j: number): Pt => {
    const front: readonly Pt[] = [[yl, zl], [0.79, zl - 0.02 * g], [0.61, f + 0.86 * g], [0.43, f + 0.5 * g], [0.27, f - 0.05], [0.13, f], [0.13, 0]];
    const rear: readonly Pt[] = [[yl, zl], [0.9, zl - 0.015], [0.68, zl - 0.05], [0.52, zl - 0.08], [0.36, zl - 0.12], [foot, zl - 0.16], [foot, 0]];
    const p = front[j]!, q = rear[j]!;
    return [p[0] + (q[0] - p[0]) * h, p[1] + (q[1] - p[1]) * h];
  };
  const p = node(i), q = node(i + 1), s: Pt = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  return [round[0] + (s[0] - round[0]) * k, round[1] + (s[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

const ROWS: readonly number[] = [0, 0.015, 0.05, 0.1, 0.18, 0.28, 0.41, 0.57, 0.76, 0.96, 1.15, 1.3, 1.44, 1.58, 1.78, 2.05, 2.35, 2.65, 2.95, 3.25, 3.52, 3.66, BAY[0], 4.1, 4.4, 4.7, 5.05, 5.4, 5.8, 6.2, 6.6, 7, 7.4, BAY[1], 8.25, 8.7, 9.2, JOIN];
const COLUMNS: readonly number[] = [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.96, 1.12, 1.3, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];

// ---------------------------------------------------------------------------
// the paint's outlines, each followed in two to four photographs that agree within 5 cm

/** What a field is seen from: the side [d, y] (any part), above [z, d] (the upper body), ahead [z, y] (under the snout), the ledge from above [z, d]. */
type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
interface Part { view: View; poly: Pt[] }
interface Field { mat: string; parts: Part[] }

/** The blue-grey top's front, from above [z, d], and its lower edge back along the side [d, y] into the roof's stripe. */
const TONGUE_FRONT: readonly Pt[] = [[0, 0.055], [0.05, 0.06], [0.13, 0.095], [0.21, 0.165], [0.28, 0.25], [0.35, 0.38], [0.43, 0.57], [0.49, 0.8], [0.535, 0.98]];
const TONGUE_SIDE: readonly Pt[] = [[0.98, 1.131], [1.3, 1.232], [1.6, 1.32], [2.05, 1.455], [2.65, 1.605], [3.2, 1.73], [3.85, 1.885], [4.3, 2.03], [4.9, 2.195], [5.5, 2.33], [6, 2.42], [6.5, 2.5], [7, 2.585], [7.45, 2.66], [8, 2.76], [8.4, 2.825], [9.05, 2.94], [JOIN, 3.046]];
/** The canopy from above [z, d]: its foot's oval front edge round the lamps, its side (just over the top paint's edge), the hood ending in a round point on the roof. */
const CANOPY: readonly Pt[] = [[0, 2.77], [0.2, 2.8], [0.36, 2.87], [0.5, 3.0], [0.61, 3.2], [0.71, 3.47], [0.8, 3.78], [0.885, 4.12], [0.985, 4.5], [1.05, 4.95], [1.12, 5.6], [1.17, 6.3], [1.21, 7], [1.22, 7.55], [1.16, 8], [1.05, 8.35], [0.9, 8.62], [0.65, 8.87], [0.35, 9.03], [0, 9.09]];
/** The windscreen, and the side pane behind its slanted pillar. */
const SCREEN: readonly Pt[] = [[0, 3.73], [0.22, 3.76], [0.36, 3.84], [0.5, 3.97], [0.65, 4.2], [0.78, 4.49], [0.87, 4.8], [0.93, 5.1], [0.955, 5.34], [0.89, 5.44], [0.75, 5.5], [0.6, 5.54], [0.42, 5.58], [0.22, 5.58], [0, 5.57]];
const SIDE_PANE: readonly Pt[] = [[0.955, 5.5], [0.88, 5.6], [0.73, 5.67], [0.55, 5.73], [0.4, 5.79], [0.29, 5.92], [0.235, 6.25], [0.28, 6.6], [0.45, 6.77], [0.65, 6.6], [0.81, 6.27], [0.91, 5.92], [0.965, 5.62]];
/** A headlamp unit: a long slanted wedge, its point running up along the canopy's edge. */
const LAMP: readonly Pt[] = [[0.355, 2.95], [0.46, 3.03], [0.6, 3.26], [0.72, 3.55], [0.82, 3.87], [0.865, 4.1], [0.82, 4.14], [0.69, 3.88], [0.53, 3.67], [0.365, 3.57]];
/** The coupler cover's seam: over the snout from above [z, d], down the side [d, y], round under it from ahead [z, y]; the tip's own seam. */
const COVER_TOP: readonly Pt[] = [[0, 1.18], [0.25, 1.18], [0.4, 1.2], [0.54, 1.24], [0.635, 1.31]];
const COVER_SIDE: readonly Pt[] = [[1.31, 1.2], [1.34, 1.1], [1.35, 0.98], [1.34, 0.85], [1.325, 0.7], [1.29, 0.56], [1.23, 0.45]];
const TIP_SEAM: readonly Pt[] = [[0.37, 0.67], [0.355, 0.6], [0.31, 0.545], [0.24, 0.505], [0.15, 0.485], [0, 0.478]];
/** The porthole ahead of the name. */
const PORT = { d: 7.33, y: 1.98, r: 0.11 } as const;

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
/** An outline grown by `by` away from its middle. */
const grown = (p: readonly Pt[], by: number): Pt[] => {
  const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return p.map((q): Pt => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [c[0] + ((q[0] - c[0]) * (l + by)) / l, c[1] + ((q[1] - c[1]) * (l + by)) / l]; });
};

const box = (view: View, a0: number, a1: number, b0: number, b1: number): Part => convex(view, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);
const round = (c: Pt, r: number, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)]);

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  return [
    { mat: "cabGlass", parts: [...star("top", SCREEN, [0.3, 4.7]), ...star("top", SIDE_PANE, [0.6, 6.05])] },
    { mat: "paneFrame", parts: [...line("top", SCREEN, 0.05), ...line("top", SIDE_PANE, 0.045, true)] },
    { mat: "lampLens", parts: star("top", LAMP) },
    { mat: "lampRim", parts: star("top", grown(LAMP, 0.028)) },
    { mat: "canopySeam", parts: [...line("top", [[0, 3.6], [0.25, 3.64], [0.42, 3.75]], 0.016), ...line("top", [[0.35, 2.95], [0.27, 2.98], [0.29, 3.6]], 0.012)] },
    { mat: "canopy", parts: star("top", CANOPY, [0.25, 5.4]) },
    { mat: "seam", parts: [...line("top", COVER_TOP, 0.014), ...line("side", COVER_SIDE, 0.018)] },
    { mat: "tongue", parts: [...star("top", [...TONGUE_FRONT, [0, 0.98]], [0.02, 0.9]), ...beyond(TONGUE_SIDE, 9)] },
    { mat: "slot", parts: [
      box("side", 1.1, 1.33, 0.9, 0.985), box("side", 1.1, 1.26, 0.44, 0.47), box("side", 0.61, 0.76, 0.45, 0.478),
      box("side", 6.22, 6.44, 0.91, 0.945), box("side", 5.2, 5.33, 0.8, 0.84), box("side", 8.22, 8.34, 0.42, 0.5), box("side", 8.45, JOIN, 0.885, 0.92),
      ...star("side", round([PORT.d, PORT.y], PORT.r * 0.8)),
    ] },
    { mat: "portRim", parts: star("side", round([PORT.d, PORT.y], PORT.r)) },
    { mat: "seam", parts: [
      ...line("side", [[3.48, 0.92], [3.52, 0.6], [3.66, 0.28]], 0.014), ...line("side", [[3.48, 0.75], [2.4, 0.74], [1.5, 0.72]], 0.012), ...line("side", [[2.77, 0.74], [2.76, 0.4], [2.79, 0.13]], 0.014),
      ...line("side", [[2.76, 0.56], [1.48, 0.55]], 0.01), ...line("side", [[1.5, 0.76], [1.47, 0.5], [1.45, 0.25]], 0.014), ...line("side", [[8.45, 0.89], [8.45, 0.2]], 0.016), ...line("side", [[9.11, 0.89], [9.11, 0.2]], 0.014),
      ...line("side", [[8.12, 0.62], [8.42, 0.62], [8.42, 0.3], [8.12, 0.3]], 0.01, true), ...line("front", TIP_SEAM, 0.012),
    ] },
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

/** Which part of the section a triangle belongs to: over the widest height, the crease and the ledge, the lower body. */
type Zone = "upper" | "ledge" | "lower" | "under";
/** The skin's own triangles on the +Z half: open under the bogie, dark below. */
function halfSkin(): Array<{ t: [Vec3, Vec3, Vec3]; zone: Zone }> {
  const out: Array<{ t: [Vec3, Vec3, Vec3]; zone: Zone }> = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!, below = u0 >= 9 && d0 >= 1.44;
    if (below && d0 >= BAY[0] - 1e-6 && d1 <= BAY[1] + 1e-6) continue;
    const zone: Zone = below ? "under" : u1 <= 2 ? "upper" : u1 <= 4 ? "ledge" : "lower";
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push({ t: [a, b, c], zone });
    if (size([a, c, e]) > 1e-7) out.push({ t: [a, c, e], zone });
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
  for (const { t, zone } of halfSkin()) {
    if (zone === "under") { put("under", t); continue; }
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [t];
    for (const f of fields) {
      // what is seen from above lies on the upper body, what is seen from ahead under the snout
      const near = f.parts.filter((p) => { if ((p.view === "front" && (zone !== "lower" || t[0][0] > 0.6)) || (p.view === "top" && zone !== "upper")) return false; const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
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
    for (const piece of rest) put("silver", piece);
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - CREASE(d) * 0.85, (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** Places on the skin's flat facets: seen from the side at (d, y) or from above at (z, d), `proud` off them. */
function placer(X: At): (view: "side" | "top", p: Pt, s: number, proud: number) => Vec3 {
  const tris = halfSkin().filter((q) => q.zone !== "under").map((q) => q.t);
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

/** The leading bogie's bay: its ceiling, end walls and the skirt's inner faces; the floor behind it is the skin's own. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), rows = ROWS.filter((d) => d >= BAY[0] - 1e-6 && d <= BAY[1] + 1e-6), T = 0.05, top = SKIRT.top;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const edge = (d: number): Pt => section(9, d);
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!], [ya, za] = edge(a), [yb, zb] = edge(b), [oa, ob] = [za - T, zb - T];
      quad("under", [X(a), top, oa], [X(b), top, ob], [X(b), top, -ob], [X(a), top, -oa], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad("under", [X(a), top, s * oa], [X(b), top, s * ob], [X(b), yb, s * ob], [X(a), ya, s * oa], [0, 0, -s]);
        quad("skirtG", [X(a), ya, s * oa], [X(b), yb, s * ob], [X(b), yb, s * zb], [X(a), ya, s * za], [0, -1, 0]);
      }
    }
    for (const [d, n] of [[BAY[0], -e], [BAY[1], e]] as const) { const [y, z] = edge(d), w = z - T; quad("under", [X(d), top, w], [X(d), top, -w], [X(d), y, -w], [X(d), y, w], [n, 0, 0]); }
  });
}

/** The long smooth fairing over the leading bogie, its seams and hatches. */
const FAIRING = { d: [3.52, 8.0], y: 0.475, h: 0.25, out: 0.1 } as const;
function fairing(m: MeshBuilder, X: At): void {
  const { d: [d0, d1], y, h, out } = FAIRING, N = 7;
  // the ends rounded: a long point ahead, a blunter one behind
  const grow = (d: number): number => Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (d - d0) / 0.8) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (d1 - d) / 0.7) ** 2));
  const flank = (d: number): number => section(7, Math.max(d, 3.8))[1] - (d < 3.8 ? (3.8 - d) * 0.35 : 0);
  const at = (d: number, a: number, proud = 0): Vec3 => { const g = grow(d), t = a * Math.PI; return [X(d), y + (h * g + proud) * Math.cos(t), flank(d) - 0.02 + (out * g + 0.02 + proud) * Math.sin(t) ** 0.8]; };
  const seams = [6.7, 6.17, 4.8], w = 0.012;
  const rows = [d0, 3.55, 3.62, 3.75, 3.95, 4.13, 4.45, 4.69, ...seams.flatMap((q) => [q - w / 2, q + w / 2]), 5.5, 6.81, 7.35, 7.6, 7.8, 7.92, 7.975, d1].sort((p, q) => p - q);
  m.scope("bogie fairing", () => {
    for (const s of [1, -1]) {
      const flip = (p: Vec3): Vec3 => [p[0], p[1], s * p[2]];
      for (let i = 0; i + 1 < rows.length; i++) {
        const mid = (rows[i]! + rows[i + 1]!) / 2, mat = seams.some((q) => Math.abs(q - mid) < 1e-6) ? "seam" : "silver";
        for (let k = 0; k < N; k++) {
          const a = flip(at(rows[i]!, k / N)), b = flip(at(rows[i]!, (k + 1) / N)), c = flip(at(rows[i + 1]!, (k + 1) / N)), e = flip(at(rows[i + 1]!, k / N));
          for (const q of [[a, b, c], [a, c, e]] as const) if (size(q) > 1e-7) m.facets(mat, [...q], outward(q, [X(mid), y, s * (flank(mid) - 0.06)]));
        }
        // closed below, in to the skin's foot
        const under = (d: number): Vec3[] => { const [y1, z1] = section(9, Math.max(BAY[0], d)); return [flip(at(d, 1)), [X(d), y1, s * (z1 - 0.005)]]; }, [p0, p1] = under(rows[i]!), [q0, q1] = under(rows[i + 1]!);
        m.facets("silver", [p0!, p1!, q1!, p0!, q1!, q0!], [0, -1, 0]);
      }
      // a hatch over each wheel: its outline on the fairing's facets
      for (const [a, b] of [[4.13, 4.69], [6.81, 7.35]] as const) {
        const e = 0.012, [t0, t1] = [2 / N, 5 / N];
        const quad = (p: Vec3, q: Vec3, r: Vec3, v: Vec3): void => { const f = [p, q, r, v].map(flip); m.facets("seam", [f[0]!, f[1]!, f[2]!, f[0]!, f[2]!, f[3]!], [0, 0.2, s]); };
        quad(at(a, t0, 0.004), at(b, t0, 0.004), at(b, t0 + 0.02, 0.004), at(a, t0 + 0.02, 0.004));
        for (const d of [a, b - e]) for (let k = 2; k < 5; k++) quad(at(d, k / N, 0.004), at(d + e, k / N, 0.004), at(d + e, (k + 1) / N, 0.004), at(d, (k + 1) / N, 0.004));
        for (const d of [a + 0.09, b - 0.09]) quad(at(d - 0.015, t1 - 0.06, 0.004), at(d + 0.015, t1 - 0.06, 0.004), at(d + 0.015, t1 - 0.01, 0.004), at(d - 0.015, t1 - 0.01, 0.004));
      }
    }
  });
}
/** A triangle's normal turned away from a point inside the body. */
export function outward(t: readonly Vec3[], inside: Vec3): Vec3 {
  const n = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)), o = sub([(t[0]![0] + t[1]![0] + t[2]![0]) / 3, (t[0]![1] + t[1]![1] + t[2]![1]) / 3, (t[0]![2] + t[1]![2] + t[2]![2]) / 3], inside);
  return dot(n, o) < 0 ? [-n[0], -n[1], -n[2]] : n;
}

/** What stands on the skin: the lamps in their units, the wipers, the lifting ring, the set's number, the name. */
function details(m: MeshBuilder, X: At, set: string): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X);
  const disc = (mat: string, s: number, c: Pt, r: Pt, proud: number, n = 10): void => {
    const at = (i: number): Vec3 => on("top", [c[0] + r[0] * Math.cos((i / n) * 2 * Math.PI), c[1] + r[1] * Math.sin((i / n) * 2 * Math.PI)], s, proud), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(at(0), at(i), at(i + 1));
    m.facets(mat, tris, [e * 0.4, 1, 0]);
  };
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      for (const [z, d, r] of [[0.74, 3.86, 0.045], [0.655, 3.69, 0.05], [0.56, 3.54, 0.055], [0.455, 3.42, 0.055]] as const) disc("lampHead", s, [z, d], [r, r * 1.5], 0.006);
      disc("lampRed", s, [0.41, 3.17], [0.035, 0.06], 0.006, 8);
    }
  });
  m.scope("wipers", () => {
    const at = (p: readonly [number, number], h: number): Vec3 => on("top", [p[0], p[1]], 1, h);
    for (const [foot, knee, a, b] of [[[0.2, 4.13], [0.27, 4.55], [0.37, 4.98], [0.36, 4.6]], [[0.12, 4.18], [0.1, 4.6], [0.04, 5.05], [-0.06, 4.7]]] as const) {
      m.rod("wiper", at(foot, -0.01), at(foot, 0.05), 0.03, 6);
      m.rod("wiper", at(foot, 0.045), at(knee, 0.05), 0.014, 4);
      m.rod("wiper", at(knee, 0.05), at(a, 0.045), 0.011, 4);
      m.rod("wiper", at(a, 0.045), at(b, 0.025), 0.011, 4);
    }
  });
  m.scope("lifting ring", () => {
    const p: Vec3[] = [[-0.05, 5.66], [-0.05, 5.66], [0.05, 5.66], [0.05, 5.66]].map(([z, d], i) => on("top", [z!, d!], 1, i === 0 || i === 3 ? -0.01 : 0.085));
    for (let i = 0; i < 3; i++) m.rod("wiper", p[i]!, p[i + 1]!, 0.009, 4);
  });
  // the cover's latches, two on each side of the ledge
  m.scope("latches", () => {
    for (const s of [1, -1]) for (const [d0, d1] of [[0.91, 1.05], [0.43, 0.6]] as const) {
      const at = (u: number, d: number): Vec3 => { const p = nosePoint(u, d); return [X(d), p[1] + 0.004, s * (p[2] + 0.002)]; }, w = 0.012;
      const box2 = (u0: number, u1: number, a: number, b: number): Vec3[] => [at(u0, a), at(u1, a), at(u1, b), at(u0, a), at(u1, b), at(u0, b)];
      m.facets("slot", [...box2(3.2, 3.8, d0, d0 + w), ...box2(3.2, 3.8, d1 - w, d1), ...box2(3.2, 3.32, d0 + w, d1 - w), ...box2(3.68, 3.8, d0 + w, d1 - w)], [0, 1, s * 0.4]);
    }
  });
  // behind the windscreen's top edge, read from ahead
  m.scope("set number", () => {
    const h = 0.12, w = 0.085, half = strokeWidth(set, w, 0.03) / 2;
    m.facets("setNumber", strokeText(set, -half, 0, h, w, 0.03, false, 0.022).map(([u, v]) => on("top", [e * -(u + 0.08), 5.3 + v], 1, 0.004)), [e * 0.4, 1, 0]);
    for (const s of [1, -1]) {
      const W = strokeWidth(set, 0.11, 0.03);
      m.facets("lettering", strokeText(set, 0, 1.18, 0.085, 0.11, 0.03, false, 0.02).map(([u, v]) => on("side", [s * e > 0 ? 9.22 - u : 9.22 - W + u, v], s, 0.004)), [0, 0, s]);
    }
  });
  // the name between the first door and the porthole: the italic JR, 500 in broad figures, West Japan under it
  m.scope("name", () => {
    for (const s of [1, -1]) {
      // u runs with the reading: toward the nose on the train's right side, away from it on the left
      const put = (mat: string, tris: ReadonlyArray<readonly [number, number]>): void => m.facets(mat, tris.map(([u, v]) => on("side", [s * e > 0 ? 9.6 - u : 9.6 - 1.45 + u, v], s, 0.004)), [0, 0, s]);
      const bars = (pts: readonly Pt[], u0: number, w: number, y0: number, h: number, stroke: number): Pt[] => pts.slice(1).flatMap((q, i): Pt[] => {
        const a: Pt = [u0 + pts[i]![0] * w, y0 + pts[i]![1] * h], b: Pt = [u0 + q[0] * w, y0 + q[1] * h], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const t: Pt = [((b[0] - a[0]) / l) * stroke * 0.5, ((b[1] - a[1]) / l) * stroke * 0.5], p: Pt = [-t[1], t[0]], g = i === 0 ? 0 : 0.7, k = i === pts.length - 2 ? 0 : 0.7;
        const A: Pt = [a[0] - t[0] * g, a[1] - t[1] * g], B: Pt = [b[0] + t[0] * k, b[1] + t[1] * k];
        const c1: Pt = [A[0] + p[0], A[1] + p[1]], c2: Pt = [B[0] + p[0], B[1] + p[1]], c3: Pt = [B[0] - p[0], B[1] - p[1]], c4: Pt = [A[0] - p[0], A[1] - p[1]];
        return [c1, c2, c3, c1, c3, c4];
      });
      const y0 = 2.15, h = 0.2, st = 0.05;
      put("jrBlue", bars([[0, 0.35], [0, 0.12], [0.12, 0], [0.8, 0], [1, 0.14], [1, 1.12]], 0.02, 0.17, y0, h, st));
      put("jrBlue", bars([[0, 1], [0.85, 1], [1, 0.86], [1, 0.6], [0.85, 0.46], [0.35, 0.46], [1, -0.1]], 0.22, 0.18, y0, h, st));
      put("jrBlue", bars([[1, 1], [0, 1], [0, 0.56], [0.88, 0.56], [1, 0.42], [1, 0.14], [0.88, 0], [0, 0]], 0.55, 0.24, y0, h, st));
      for (const u0 of [0.875, 1.2]) put("jrBlue", bars([[0.5, 1], [0.15, 1], [0, 0.82], [0, 0.18], [0.15, 0], [0.85, 0], [1, 0.18], [1, 0.82], [0.85, 1], [0.5, 1]], u0, 0.24, y0, h, st));
      put("nameGrey", strokeText("WEST JAPAN", 0, 1.99, 0.095, 0.125, 0.022, false, 0.016).map(([u, v]): Pt => [u, v]));
    }
  });
}

/** The nose from its tip to the joint, X the place of d behind the tip; `set` the train set's number. */
export function drawNose(m: MeshBuilder, X: At, set: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    fairing(m, X);
    details(m, X, set);
  });
}
