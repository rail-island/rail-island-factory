// The CRH2A's nose (docs/models/china-units.md, "The CRH2A's body"), from its tip to the seam ahead of the
// passenger door: the broad oval coupler cover standing forward, one straight slope to the canopy, the
// canopy narrower than the body and flaring out over a hollow flank, the pointed apron set back under the
// cover. Measured with cameras fitted to seven photographs together (assets/cr-crh2a/SOURCES.md; 45 points
// on the train and its joints at 25.7, 50.7 and 75.7 m, 1 - 4 px off); widths real, drawn times K.
//
// The surface is a chart: d metres behind the tip and u round the section - 0 the crown, 5 the widest
// height, 6 the joint line over the apron and the skirt. The paint is a list of convex fields in that chart
// cut into the skin's own triangles, so no paint lies on paint. The CRH2E's nose is the same shell with its
// own fittings (`Crh2aNoseOwn`, cnCrh2eNose.ts).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { strokeText } from "./strokeFont.ts";

type At = (d: number) => number;

/** The cars' section over the skirts' joint: 3.38 m drawn 3.26 m wide. */
export const BODY = { W: 1.63, Y: 1.45, S: 3.0, C: 3.7, lean: 0.96, B: 0.87, A: 0.88, wa: 0.984, wl: 0.982, arc: 8 } as const;
/** The skirt's section [y, half width] from the joint down to its edge. */
export const HEM: readonly Pt[] = [[BODY.B, BODY.W * BODY.wl], [0.7, BODY.W * 0.966], [0.5, BODY.W * 0.925], [0.32, BODY.W * 0.865]];
/** The photographs' widths to the drawing's. */
export const K = BODY.W / 1.69;
/** Where the nose ends: its section is the car's. */
export const JOIN = 8.2;
export const NOSE_BOGIE = 4.45;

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

/** By d: the centre line, the widest height and the half width there, the joint line's height and half width. */
const TOP = smooth([[0, 1.1], [0.012, 1.22], [0.05, 1.34], [0.1, 1.425], [0.23, 1.545], [0.38, 1.645], [0.56, 1.735], [0.8, 1.855], [1.17, 2.015], [1.46, 2.13], [2.02, 2.35], [2.42, 2.51], [2.87, 2.7], [3.15, 2.83], [3.44, 2.985], [3.72, 3.155], [4.0, 3.32], [4.33, 3.47], [4.57, 3.545], [4.95, 3.605], [5.7, 3.655], [6.67, 3.685], [JOIN, BODY.C]]);
const HALF = smooth([[0, 0], [0.012, 0.12], [0.05, 0.25], [0.12, 0.4], [0.25, 0.62], [0.42, 0.84], [0.65, 1.0], [1, 1.12], [1.5, 1.25], [2, 1.35], [3, 1.5], [4, 1.6], [5, 1.66], [6, 1.685], [JOIN, 1.69]]);
const WAIST = smooth([[0, 1.1], [0.65, 1.1], [3, 1.15], [5, 1.25], [JOIN, BODY.Y]]);
const FOOT = smooth([[0, 1.1], [0.012, 0.95], [0.04, 0.87], [0.1, 0.825], [0.24, 0.78], [0.53, 0.73], [0.7, 0.725], [1.0, 0.73], [1.4, 0.75], [1.9, 0.79], [2.5, 0.83], [3.2, 0.86], [4.2, BODY.B], [JOIN, BODY.B]]);
const FOOT_HALF = smooth([[0, 0], [0.6, 0], [0.66, 0.4], [0.76, 0.75], [1.0, 1.03], [1.4, 1.235], [1.9, 1.34], [2.5, 1.44], [3.1, 1.52], [4, 1.59], [6, 1.65], [JOIN, 1.69 * BODY.wl]]);
/** Between the crown and the widest height: four lines along the nose by d [half width, height] - the canopy's roof and edge, the hollow of the flank, the body's shoulder. */
const LINES: ReadonlyArray<readonly [readonly Pt[], readonly Pt[]]> = [
  [[[2, 0.42], [2.7, 0.46], [3.4, 0.5], [4.2, 0.56], [5, 0.62], [5.8, 0.72], [7, 0.8], [JOIN, 0.82]], [[2, 2.31], [2.7, 2.57], [3.4, 2.895], [4.2, 3.33], [5, 3.53], [5.8, 3.58], [7, 3.6], [JOIN, 3.606]]],
  [[[2, 0.78], [2.7, 0.83], [3.4, 0.9], [4.2, 0.96], [5, 1.04], [5.8, 1.18], [7, 1.33], [JOIN, 1.36]], [[2, 2.13], [2.7, 2.33], [3.4, 2.58], [4.2, 2.93], [5, 3.13], [5.8, 3.26], [7, 3.35], [JOIN, 3.378]]],
  [[[2, 1.05], [2.7, 1.1], [3.4, 1.17], [4.2, 1.23], [5, 1.35], [5.8, 1.5], [7, 1.605], [JOIN, 1.622]], [[2, 1.82], [2.7, 1.98], [3.4, 2.18], [4.2, 2.45], [5, 2.68], [5.8, 2.86], [7, 2.97], [JOIN, 3.0]]],
  [[[2, 1.27], [2.7, 1.38], [3.4, 1.46], [4.2, 1.55], [5, 1.625], [5.8, 1.66], [JOIN, 1.655]], [[2, 1.45], [2.7, 1.54], [3.4, 1.66], [4.2, 1.84], [5, 2.05], [5.8, 2.22], [JOIN, 2.225]]],
];
const TRACKS = LINES.map(([z, y]) => ({ z: smooth(z), y: smooth(y) }));
/** The cover's section: round over the waist, squarer at its shoulders. */
const ROUND = 2.25;
const ANGLES: readonly number[] = [66, 45, 27, 12];

/** The kit's section of the car at column u: [height, half width] (real), its folds on the skin's own columns. */
export const ARC: readonly Pt[] = Array.from({ length: BODY.arc + 1 }, (_, k): Pt => { const a = ((BODY.arc - k) / BODY.arc) * (Math.PI / 2); return [BODY.S + (BODY.C - BODY.S) * Math.sin(a), (BODY.W * BODY.lean * Math.max(0, Math.cos(a))) / K]; });
const CAR: ReadonlyArray<readonly [number, number, number]> = [
  ...ARC.map(([y, z], k): readonly [number, number, number] => [(3 * k) / BODY.arc, y, z]), [5, BODY.Y, BODY.W / K], [5.95, BODY.A, (BODY.W * BODY.wa) / K], [6, BODY.B, (BODY.W * BODY.wl) / K],
];
function carAt(u: number): Pt {
  let i = 0;
  while (i + 2 < CAR.length && CAR[i + 1]![0] < u) i++;
  const [a, b] = [CAR[i]!, CAR[i + 1]!], k = (u - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** The six places of the section d back that its upper curve runs through [height, half width]. */
function knots(d: number): Pt[] {
  const top = TOP(d), w = HALF(d), y = WAIST(d), blend = ease((d - 0.5) / 2.3);
  const out: Pt[] = [[top, 0]];
  TRACKS.forEach((t, i) => {
    const a = (ANGLES[i]! * Math.PI) / 180, q = 2 / ROUND, oval: Pt = [y + (top - y) * Math.sin(a) ** q, w * Math.cos(a) ** q];
    // ahead of the first measured section the lines keep their share of the width and the height
    const s = Math.max(d, 2), line: Pt = [y + ((t.y(s) - WAIST(s)) / (TOP(s) - WAIST(s))) * (top - y), (t.z(s) / HALF(s)) * w];
    out.push([oval[0] + (line[0] - oval[0]) * blend, oval[1] + (line[1] - oval[1]) * blend]);
  });
  out.push([y, w]);
  return out;
}
/** The surface at (u, d): the height and the half width (real). */
function section(u: number, d: number): Pt {
  let p: Pt;
  if (u <= 5) {
    const k = knots(d), i = Math.min(4, Math.floor(u)), t = u - i, at = (j: number): Pt => (j < 0 ? [k[1]![0], -k[1]![1]] : j > 5 ? [2 * k[5]![0] - k[4]![0], k[4]![1]] : k[j]!);
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const f = (n: 0 | 1): number => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t * t * t);
    p = [f(0), Math.max(0, f(1))];
  } else {
    const a = ((u - 5) * Math.PI) / 2, y = WAIST(d), w = HALF(d), zf = FOOT_HALF(d), q = 2 / 2.7;
    p = [y - (y - FOOT(d)) * Math.sin(a) ** q, zf + (w - zf) * Math.max(0, Math.cos(a)) ** q];
  }
  const own = ease((d - 6.4) / (JOIN - 6.4));
  if (own === 0) return p;
  const c = carAt(u);
  return [p[0] + (c[0] - p[0]) * own, p[1] + (c[1] - p[1]) * own];
}
function nosePoint(u: number, d: number): Vec3 { const p = section(u, d); return [d, p[0], p[1] * K]; }

/** The skin's rows (d) and columns (u): its last row's corners are the car section's own. */
export const ROWS: readonly number[] = [0, 0.012, 0.04, 0.085, 0.15, 0.24, 0.35, 0.47, 0.6, 0.66, 0.76, 0.88, 1.0, 1.2, 1.4, 1.65, 1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4.0, 4.3, 4.6, 4.95, 5.4, 5.9, 6.5, 7.1, 7.65, JOIN];
const COLUMNS: readonly number[] = [0, 0.375, 0.75, 1.125, 1.5, 1.875, 2.25, 2.625, 3, 3.4, 3.8, 4.2, 4.6, 5, 5.15, 5.3, 5.5, 5.75, 5.95, 6];
const GRID: readonly Vec3[][] = ROWS.map((d) => COLUMNS.map((u) => nosePoint(u, d)));

/** The place at (u, d) on the skin's flat facets. */
export function flat(u: number, d: number): Vec3 {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLUMNS.length && COLUMNS[j + 1]! < u) j++;
  const k = (d - ROWS[i]!) / (ROWS[i + 1]! - ROWS[i]!), t = (u - COLUMNS[j]!) / (COLUMNS[j + 1]! - COLUMNS[j]!);
  const [a, b, c, e] = [GRID[i]![j]!, GRID[i]![j + 1]!, GRID[i + 1]![j + 1]!, GRID[i + 1]![j]!];
  const f = (n: 0 | 1 | 2): number => (t >= k ? a[n] + (b[n] - a[n]) * t + (c[n] - b[n]) * k : a[n] + (c[n] - e[n]) * t + (e[n] - a[n]) * k);
  return [f(0), f(1), f(2)];
}

/** The chart place at height y on the row d. */
function flankAt(d: number, y: number): Pt {
  let [a, b] = [0, 6];
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(m, d)[1] > y) a = m; else b = m; }
  return [(a + b) / 2, d];
}
/** The chart place seen head-on at [z, y], over the widest height. */
function frontAt(z: number, y: number): Pt {
  const across = (d: number): number => {
    let [a, b] = [0, 5];
    for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(m, d)[2] < z) a = m; else b = m; }
    return (a + b) / 2;
  };
  let [a, b] = [0.3, 6];
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(across(m), m)[1] < y) a = m; else b = m; }
  return [across((a + b) / 2), (a + b) / 2];
}
/** Points given from the side [d, y]. */
export const flank = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => flankAt(d, y));

// ---------------------------------------------------------------------------
// the paint's outlines [u, d]

/** Points between the given ones on a smooth curve through them. */
export function curve(pts: readonly Pt[], n = 3): Pt[] {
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
/** The area between two lines of as many points, as triangles. */
function between(a: readonly Pt[], b: readonly Pt[]): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < Math.min(a.length, b.length); i++) out.push([a[i]!, a[i + 1]!, b[i + 1]!], [a[i]!, b[i + 1]!, b[i]!]);
  return out;
}
/** A line's band `w` wide to both sides. */
export function band(pts: readonly Pt[], w: number): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ux, uy] = [((b[0] - a[0]) / l) * w, ((b[1] - a[1]) / l) * w];
    out.push([[a[0] - ux + uy, a[1] - uy - ux], [b[0] + ux + uy, b[1] + uy - ux], [b[0] + ux - uy, b[1] + uy + ux], [a[0] - ux - uy, a[1] - uy + ux]]);
  }
  return out;
}
export const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);

/** The canopy's outline from its tail forward along the blue's wavy foot to the centre line, and back along its head. */
const BLUE: readonly Pt[] = [[2.42, 4.82], [2.56, 4.64], [2.6, 4.28], [2.42, 3.7], [2.17, 3.22], [1.95, 2.93], [1.66, 2.72], [1.15, 2.5], [0.6, 2.4], [0, 2.38]];
const HEAD: readonly Pt[] = [[2.42, 4.82], [2.26, 4.9], [2.0, 4.93], [1.72, 4.84], [1.42, 4.67], [1.14, 4.49], [0.9, 4.38], [0.5, 4.27], [0, 4.24]];
/** The glass's foot over the blue, from the tail to the centre line. */
const SILL: readonly Pt[] = [[2.4, 4.79], [2.44, 4.58], [2.35, 4.2], [1.99, 3.72], [1.63, 3.33], [1.2, 2.99], [0.65, 2.81], [0, 2.77]];
/** The pillar between the windscreen and the side pane, and the lamps' strip inside the glass's head. */
const PILLAR: readonly Pt[] = [[1.12, 4.45], [1.16, 4.0], [1.24, 3.6], [1.38, 3.24]];
const LAMPS_LOW: readonly Pt[] = [[1.12, 3.97], [0.85, 3.87], [0.45, 3.8], [0, 3.78]];
const LAMPS_TOP: readonly Pt[] = [[1.06, 4.2], [0.85, 4.16], [0.45, 4.12], [0, 4.1]];
/** The coupler cover's seam round from the centre line above to the centre line below. */
export const SEAM: readonly Pt[] = [[0, 0.45], [0.75, 0.465], [1.5, 0.495], [2.25, 0.515], [3, 0.53], [4, 0.555], [5, 0.56], [5.3, 0.56], [5.6, 0.55], [6, 0.54]];
/** The stripe's edges [d, y] from the seam forward to its point. */
export const STRIPE: Pt = [1.848, 2.014];
const STRIPE_TOP: readonly Pt[] = [[JOIN, STRIPE[1]], [6.8, 2.008], [5.9, 1.982], [5.2, 1.915], [4.79, 1.848], [4.42, 1.768]];
const STRIPE_FOOT: readonly Pt[] = [[JOIN, STRIPE[0]], [6.8, 1.845], [5.9, 1.828], [5.2, 1.802], [4.79, 1.784], [4.42, 1.765]];
/** The cab's side window [d, y], its corners rounded. */
const WINDOW: readonly Pt[] = [[5.085, 2.07], [5.085, 2.31], [5.14, 2.37], [5.35, 2.427], [5.57, 2.488], [5.78, 2.545], [5.86, 2.525], [5.89, 2.45], [5.89, 2.06], [5.875, 2.015], [5.83, 1.998], [5.6, 1.996], [5.38, 1.995], [5.155, 1.995], [5.105, 2.015]];

/** A polygon drawn in toward its middle by k metres (small, for a rim). */
function shrunk(p: readonly Pt[], k: number): Pt[] {
  const [cx, cy] = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  return p.map(([x, y]): Pt => { const l = Math.hypot(x - cx, y - cy); return [x + ((cx - x) / l) * k, y + ((cy - y) / l) * k]; });
}

/** Where the canopy's foot and head are filled from (d). */
const MID = 3.9;
export interface Field { mat: string; parts: Pt[][] }

/** Another train's fittings on the same shell. */
export interface Crh2aNoseOwn {
  /** Its paint in place of the cab's side window, over everything else. */
  fields: Field[];
  /** The blue's foot under the canopy, from its tail to the centre line. */
  blue: readonly Pt[];
  /** The d of the CRH letters' end toward the tip, the number and the d of its two ends (rear, front). */
  markAt: number;
  number: string;
  numberAt: Pt;
  /** The marks low on the flank and the hatch by the door, as triangles [d, y], in place of the CRH2A's. */
  marks: ReadonlyArray<{ mat: string; pts: readonly Pt[] }>;
  /** The marks [paint, d0, d1, y0, y1] on the skirt behind the bogie, in place of the CRH2A's louvre. */
  skirt: ReadonlyArray<readonly [string, number, number, number, number]>;
  /** What stands on the flanks (side s). */
  details?: (m: MeshBuilder, X: At, s: number) => void;
}

/** The nose's paint, the first field over the later ones. */
function fieldsOf(own?: Crh2aNoseOwn): Field[] {
  /** The area between a line ending on the centre line and the centre line. */
  const toCentre = (line: readonly Pt[]): Pt[][] => between(line, line.map((q): Pt => [0, q[1]]));
  /** A disc of radius r (metres) round a place on the strip, z out from the centre. */
  const disc = (u: number, d: number, r: number): Pt[][] => {
    const o = flat(u, d), ru = flat(u + 0.1, d), rd = flat(u, d + 0.1), su = Math.hypot(ru[1] - o[1], ru[2] - o[2]) * 10, sd = Math.hypot(rd[0] - o[0], rd[1] - o[1]) * 10;
    return fan(Array.from({ length: 10 }, (_, i): Pt => [u + (r / su) * Math.cos((i * Math.PI) / 5), d + (r / sd) * Math.sin((i * Math.PI) / 5)]));
  };
  const head = curve(HEAD), low = curve(LAMPS_LOW), top = curve(LAMPS_TOP);
  /** The canopy inside a foot line from its tail round to the centre line and the head's line from the tail to the centre line: ahead of MID strips across the nose, behind it a fan. */
  const canopy = (foot: readonly Pt[], over: readonly Pt[]): Pt[][] => {
    const i = foot.findIndex((q, k) => k > 0 && q[1] <= MID && foot[k - 1]![1] > MID), [p, q] = [foot[i - 1]!, foot[i]!], k = (p[1] - MID) / (p[1] - q[1]), cut: Pt = [p[0] + (q[0] - p[0]) * k, MID];
    const ring: Pt[] = [cut, ...foot.slice(0, i).reverse(), ...over, [0, MID]], out = toCentre([cut, ...foot.slice(i)]);
    for (let j = 0; j + 1 < ring.length; j++) out.push([[1.2, MID], ring[j]!, ring[j + 1]!]);
    return out;
  };
  const pane = curve([...WINDOW, WINDOW[0]!], 1).slice(0, -1);
  return [
    ...(own?.fields ?? []),
    { mat: "joint", parts: band(curve(SEAM, 3), 0.012) },
    { mat: "lampTail", parts: [...disc(0.94, 4.03, 0.07), ...disc(0.87, 4.01, 0.05)] },
    { mat: "lampHead", parts: [...disc(0.28, 3.95, 0.085), ...disc(0.59, 3.97, 0.085)] },
    { mat: "lampStrip", parts: between(low, top) },
    { mat: "rim", parts: [...between(low.map((q): Pt => [q[0] * 1.03, q[1] - 0.07]), low), [[low[0]![0] * 1.03, low[0]![1] - 0.07], [1.11, 4.27], [1.05, 4.27], low[0]!]] },
    { mat: "rim", parts: band(curve(PILLAR, 2), 0.055) },
    // the glass between its rim and the blue: the tail's lines meet there
    { mat: "screenGlass", parts: canopy(curve(SILL), head.map(([u, d]): Pt => [u * 0.985, d - 0.035])) },
    { mat: "rim", parts: canopy([head[0]!, ...curve(SILL)], head) },
    { mat: "blue", parts: canopy(own ? curve(own.blue, 2) : curve(BLUE), head) },
    ...(own ? [] : [{ mat: "cabGlass", parts: fan(flank(shrunk(pane, 0.028))) }, { mat: "rim", parts: fan(flank(pane)) }]),
    { mat: "stripe", parts: between(flank(curve(STRIPE_TOP, 4)), flank(curve(STRIPE_FOOT, 4))) },
  ];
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

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

function skin(m: MeshBuilder, X: At, own?: Crh2aNoseOwn): void {
  const fields = fieldsOf(own).map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => {
      const poly = areaOf(p) < 0 ? [...p].reverse() : p, [us, ds] = [poly.map((q) => q[0]), poly.map((q) => q[1])];
      return { poly, u0: Math.min(...us), u1: Math.max(...us), d0: Math.min(...ds), d1: Math.max(...ds) };
    }).filter((p) => areaOf(p.poly) > 1e-7),
  }));
  const found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const [s0, s1, t0, t1] = [COLUMNS[j]!, COLUMNS[j + 1]!, ROWS[i]!, ROWS[i + 1]!];
    const [a, b, c, e]: [Pt, Pt, Pt, Pt] = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
    const [ga, gb, gc, ge] = [GRID[i]![j]!, GRID[i]![j + 1]!, GRID[i + 1]![j + 1]!, GRID[i + 1]![j]!];
    for (const lower of [true, false]) {
      const t: readonly Pt[] = lower ? [a, b, c] : [a, c, e], P: readonly Vec3[] = lower ? [ga, gb, gc] : [ga, gc, ge], area = areaOf(t);
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0]!, q, t[2]!]) / area, k2 = areaOf([t[0]!, t[1]!, q]) / area, k0 = 1 - k1 - k2;
        const v = (n: 0 | 1 | 2): number => P[0]![n] * k0 + P[1]![n] * k1 + P[2]![n] * k2;
        return [v(0), v(1), v(2)];
      };
      const put = (mat: string, poly: readonly Pt[]): void => {
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      };
      let rest: Pt[][] = [[...t]];
      for (const f of fields) {
        const near = f.parts.filter((p) => p.u0 < s1 && p.u1 > s0 && p.d0 < t1 && p.d1 > t0);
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
      for (const piece of rest) put("white", piece);
    }
  }
  const e = Math.sign(X(0) - X(1));
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [p, q, r] = [list[i]!, list[i + 1]!, list[i + 2]!];
      const [a, b, c]: [Vec3, Vec3, Vec3] = [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(r[0]), r[1], s * r[2]]];
      const n = cross(sub(b, a), sub(c, a));
      // the chart's own turn says which way is out, in the hollows too
      m.facets(mat, [a, b, c], [-e * s * n[0], -e * s * n[1], -e * s * n[2]]);
    }
  });
}

// ---------------------------------------------------------------------------
// under the nose

/** The apron's plan lines [half width, d]: round its neck under the shell's joint line, and the pointed foot. */
const APRON: ReadonlyArray<{ y: number; line: readonly Pt[] }> = [
  { y: 0.52, line: [[0, 0.78], [0.3, 0.95], [0.56, 1.18], [0.8, 1.48], [1.05, 1.9], [1.24, 2.32], [1.36, 2.62], [1.43, 2.9]] },
  { y: 0.38, line: [[0, 0.7], [0.28, 0.98], [0.53, 1.26], [0.77, 1.59], [1.02, 2.02], [1.22, 2.4], [1.33, 2.64], [1.385, 2.79]] },
  { y: 0.21, line: [[0, 0.58], [0.28, 0.94], [0.53, 1.27], [0.77, 1.61], [1.02, 2.04], [1.2, 2.38], [1.29, 2.57], [1.33, 2.68]] },
];
/** The opening round the leading bogie [d, y], from the apron's rear edge to the skirt behind it. */
const OPENING: readonly Pt[] = [[2.68, 0.21], [2.79, 0.38], [2.9, 0.52], [3.12, 0.62], [3.7, 0.64], [4.5, 0.64], [5.2, 0.64], [5.72, 0.64], [5.93, 0.58], [6.08, 0.47], [6.26, HEM[3]![0]]];
const HEM_UP: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!];
const EYE = 0.64, SHELL = 0.04;
/** The skirt's half width under the joint line. */
const hem = (d: number, y: number): number => (FOOT_HALF(Math.min(d, JOIN)) * K * edgeAt(HEM_UP, Math.min(BODY.B, y))) / HEM[0]![1];

function underside(m: MeshBuilder, X: At, own?: Crh2aNoseOwn): void {
  const e = Math.sign(X(0) - X(1));
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const at = (d: number, y: number, s: number, t = 0): Vec3 => [X(d), y, s * (hem(d, y) - t)];
  m.scope("apron", () => {
    const ds = [0.6, 0.66, 0.76, 0.88, 1.0, 1.2, 1.4, 1.65, 1.9, 2.2, 2.5, 2.8, 3.1], rings = [ds.map((d): Vec3 => [d, FOOT(d) + 0.002, FOOT_HALF(d) * K])];
    for (const r of APRON) {
      const fine = curve(r.line, 6), n = fine.length - 1;
      rings.push(ds.map((_, i): Vec3 => { const p = fine[Math.round((i * n) / (ds.length - 1))]!; return [p[1], r.y, p[0] * K]; }));
    }
    // the last places stand on the skirt behind them
    for (const r of rings.slice(1)) { const q = r[r.length - 1]!; r[r.length - 1] = [q[0], q[1], hem(q[0], q[1])]; }
    for (const s of [1, -1]) for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i + 1 < rings[k]!.length; i++) {
      const v = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]], [a, b, c, f] = [v(rings[k]![i]!), v(rings[k]![i + 1]!), v(rings[k + 1]![i + 1]!), v(rings[k + 1]![i]!)];
      for (const t of [[a, b, c], [a, c, f]] as Vec3[][]) { const n = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)); m.facets("white", t, [e * s * n[0], e * s * n[1], e * s * n[2]]); }
    }
    // its bottom, and the wall behind it at the opening
    const foot = rings[rings.length - 1]!;
    for (let i = 0; i + 1 < foot.length; i++) { const [p, q] = [foot[i]!, foot[i + 1]!]; quad("under", [X(p[0]), p[1], p[2]], [X(q[0]), q[1], q[2]], [X(q[0]), q[1], -q[2]], [X(p[0]), p[1], -p[2]], [0, -1, 0]); }
    const ends = rings.map((r) => r[r.length - 1]!);
    for (let k = 0; k + 1 < ends.length; k++) { const [p, q] = [ends[k]!, ends[k + 1]!]; quad("under", [X(p[0]), p[1], p[2]], [X(q[0]), q[1], q[2]], [X(q[0]), q[1], -q[2]], [X(p[0]), p[1], -p[2]], [-e, 0.2, 0]); }
    // the lid over it, under the shell
    const lid = rings[0]!;
    for (let i = 0; i + 1 < lid.length; i++) { const [p, q] = [lid[i]!, lid[i + 1]!]; quad("under", [X(p[0]), p[1], p[2]], [X(q[0]), q[1], q[2]], [X(q[0]), q[1], -q[2]], [X(p[0]), p[1], -p[2]], [0, -1, 0]); }
    // the hatch over the towing eye and its four bolts, on the foot's slanting face
    for (const s of [1, -1]) {
      const face = (z: number, y: number, o: number): Vec3 => { const t = (y - 0.21) / 0.17, d = edgeAt([[0, 0.58], [0.28, 0.94], [0.53, 1.27], [0.77, 1.61], [1.02, 2.04]], z) * (1 - t) + edgeAt([[0, 0.7], [0.28, 0.98], [0.53, 1.26], [0.77, 1.59], [1.02, 2.02]], z) * t; return [X(d - 0.8 * o), y, s * (z * K + 0.6 * o)]; };
      const seam = (a: Pt, b: Pt, w: number, v: number): void => quad("seam", face(a[0], a[1], 0.006), face(b[0], b[1], 0.006), face(b[0] + w, b[1] + v, 0.006), face(a[0] + w, a[1] + v, 0.006), [e, 0, s]);
      seam([0.44, 0.37], [0.79, 0.37], 0, 0.008); seam([0.44, 0.23], [0.44, 0.37], 0.008, 0); seam([0.78, 0.37], [0.8, 0.23], 0.008, 0);
      for (const z of [0.5, 0.585, 0.67, 0.755]) m.rod("slot", face(z, 0.3, 0), face(z, 0.3, 0.01), 0.02, 6);
    }
  });
  m.scope("skirt", () => {
    const rows = [HEM[3]![0], HEM[2]![0], EYE, HEM[1]![0], BODY.B], bays = [3.12, 3.7, 4.5, 5.2, 5.72];
    for (const s of [1, -1]) {
      const face = (mat: string, p: readonly Pt[], t: number): void => { const v = p.map(([d, y]): Vec3 => at(d, y >= BODY.B - 1e-6 ? FOOT(d) + 0.004 : y, s, t)), tris: Vec3[] = []; for (let k = 1; k + 1 < v.length; k++) tris.push(v[0]!, v[k]!, v[k + 1]!); m.facets(mat, tris, [0, 0, t > 0 ? -s : s]); };
      for (const [mat, t] of [["white", 0], ["under", SHELL]] as Array<[string, number]>) {
        // over the opening
        for (let i = 0; i + 1 < bays.length; i++) { const [a, b] = [bays[i]!, bays[i + 1]!], y0 = i === 0 ? 0.62 : EYE; face(mat, [[a, y0], [b, EYE], [b, HEM[1]![0]], [a, HEM[1]![0]]], t); face(mat, [[a, HEM[1]![0]], [b, HEM[1]![0]], [b, BODY.B], [a, BODY.B]], t); }
        face(mat, [[2.9, 0.52], [3.12, 0.62], [3.12, HEM[1]![0]], [3.12, BODY.B], [3.1, BODY.B]], t);
        // behind it, back to the seam
        const edge: readonly Pt[] = [[5.72, 0.87], [5.72, 0.7], [5.72, 0.64], [5.93, 0.58], [6.08, 0.47], [6.26, HEM[3]![0]]];
        for (const [a, b] of [[6.26, 6.9], [6.9, JOIN]] as Pt[]) for (let k = 0; k + 1 < rows.length; k++) face(mat, [[a, rows[k]!], [b, rows[k]!], [b, rows[k + 1]!], [a, rows[k + 1]!]], t);
        for (let k = 0; k + 1 < edge.length; k++) { const [p, q] = [edge[k]!, edge[k + 1]!]; face(mat, [p, q, [6.26, q[1]], [6.26, p[1]]].filter((c, i, l) => i === 0 || c[0] !== l[i - 1]![0] || c[1] !== l[i - 1]![1]) as Pt[], t); }
      }
      // the shell's edge round the opening
      for (let k = 2; k + 1 < OPENING.length; k++) { const [p, q] = [OPENING[k]!, OPENING[k + 1]!]; quad("under", at(p[0], p[1], s), at(q[0], q[1], s), at(q[0], q[1], s, SHELL + 0.02), at(p[0], p[1], s, SHELL + 0.02), [e * (q[1] - p[1]) * -1, -(q[0] - p[0]), 0]); }
      // the skirt's joints and bolts
      const mark = (mat: string, a: number, b: number, y0: number, y1: number): void => { const v = (d: number, y: number): Vec3 => { const p = at(d, y, s, -0.005); return p; }; quad(mat, v(a, y0), v(b, y0), v(b, y1), v(a, y1), [0, 0, s]); };
      mark("seam", 4.2, JOIN, 0.755, 0.765);
      // the shell's joint line over the apron, back to the bogie
      const line = [1.4, 1.65, 1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 4.0, 4.3], j = (d: number, h: number): Vec3 => [X(d), FOOT(d) + h, s * (FOOT_HALF(d) * K + 0.007)];
      for (let k = 0; k + 1 < line.length; k++) quad("joint", j(line[k]!, 0.002), j(line[k + 1]!, 0.002), j(line[k + 1]!, 0.012), j(line[k]!, 0.012), [0, 0, s]);
      for (const d of [4.22, 6.4]) mark("seam", d, d + 0.012, 0.65, 0.86);
      for (const d of [4.4, 5.0, 5.6, 6.2, 6.6, 7.1, 7.6, 8.05]) mark("slot", d - 0.014, d + 0.014, 0.81, 0.836);
      // another train's own marks there
      if (own) { for (const [mat, a, b, y0, y1] of own.skirt) mark(mat, a, b, y0, y1); continue; }
      // the louvre behind the bogie
      mark("slot", 6.72, 7.86, 0.43, 0.7);
      for (let k = 0; k < 8; k++) { const y = 0.44 + k * 0.032, v = (d: number, h: number): Vec3 => at(d, h, s, -0.011); quad("louvre", v(6.74, y), v(7.84, y), v(7.84, y + 0.017), v(6.74, y + 0.017), [0, 0, s]); }
    }
  });
  // the wheel box's ceiling, the wall behind it and the floor back to the seam
  m.scope("wheel box", () => {
    const line = [3.12, 3.7, 4.5, 5.2, 6.26, JOIN], y = BODY.B + 0.002;
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i]!, line[i + 1]!]; quad("under", [X(a), y, hem(a, y)], [X(b), y, hem(b, y)], [X(b), y, -hem(b, y)], [X(a), y, -hem(a, y)], [0, -1, 0]); }
    const f = HEM[3]![0];
    for (let k = 0; k + 1 < HEM.length; k++) { const [p, q] = [HEM[k]![0], HEM[k + 1]![0]]; quad("under", at(6.262, p, 1), at(6.262, q, 1), at(6.262, q, -1), at(6.262, p, -1), [e, 0, 0]); }
    quad("under", at(6.26, f, 1), at(JOIN, f, 1), at(JOIN, f, -1), at(6.26, f, -1), [0, -1, 0]);
  });
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** A place `proud` off the surface at (u, d) on side s. */
export function off(X: At, [u, d]: Pt, s: number, proud: number): Vec3 {
  const h = 0.02, p = flat(u, d), [a, b, c, f] = [nosePoint(Math.max(0, u - h), d), nosePoint(Math.min(6, u + h), d), nosePoint(u, Math.max(0, d - h)), nosePoint(u, Math.min(JOIN, d + h))];
  const n = cross(sub(b, a), sub(f, c)), l = Math.hypot(n[0], n[1], n[2]) || 1;
  // [d, y, z] is the world's frame turned over, so the chart's turn points out as it stands
  const k = 1 / l;
  return [X(p[0] + n[0] * k * proud), p[1] + n[1] * k * proud, s * (p[2] + n[2] * k * proud)];
}

/** The bold letters CRH as triangles [u, v] in a line 1 high. */
function boldCrh(): Pt[] {
  const out: Pt[] = [], t = 0.23;
  const quad = (a: Pt, b: Pt, c: Pt, d: Pt): void => { out.push(a, b, c, a, c, d); };
  const arc = (cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number, w: number): void => {
    const at = (i: number, k: number): Pt => { const a = (a0 + ((a1 - a0) * i) / n) * Math.PI; return [cu + (ru - k) * Math.cos(a), cv + (rv - k) * Math.sin(a)]; };
    for (let i = 0; i < n; i++) quad(at(i, 0), at(i + 1, 0), at(i + 1, w), at(i, w));
  };
  arc(0.46, 0.5, 0.46, 0.5, 0.3, 1.7, 8, t);
  quad([0.94, 0], [1.17, 0], [1.17, 1], [0.94, 1]);
  quad([1.17, 0.82], [1.36, 0.82], [1.36, 1], [1.17, 1]);
  quad([1.17, 0.4], [1.36, 0.4], [1.36, 0.58], [1.17, 0.58]);
  arc(1.36, 0.7, 0.3, 0.3, -0.5, 0.5, 5, 0.18);
  quad([1.3, 0.4], [1.5, 0.0], [1.76, 0.0], [1.52, 0.44]);
  quad([1.86, 0], [2.09, 0], [2.09, 1], [1.86, 1]);
  quad([2.43, 0], [2.66, 0], [2.66, 1], [2.43, 1]);
  quad([2.09, 0.39], [2.43, 0.39], [2.43, 0.61], [2.09, 0.61]);
  return out;
}
/** The railway's swirl beside them, in the letters' own measure: a hook and four sickles falling away over it, each by its outer and inner edge. */
const SWIRL: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[3.500, 1.031], [3.688, 1.094], [4.000, 1.062], [4.200, 0.875], [4.156, 0.625], [3.875, 0.481], [3.388, 0.481]], [[3.531, 1.019], [3.719, 1.031], [3.938, 0.956], [4.019, 0.831], [3.987, 0.706], [3.781, 0.644], [3.356, 0.669]]],
  [[[4.050, 1.044], [4.344, 0.906], [4.562, 0.656], [4.531, 0.344], [4.312, 0.062], [3.938, -0.144]], [[4.062, 1.019], [4.281, 0.844], [4.344, 0.625], [4.281, 0.406], [4.094, 0.188], [3.700, 0.062]]],
  [[[3.938, 1.169], [4.375, 0.981], [4.719, 0.719], [4.862, 0.406], [4.781, 0.000], [4.575, -0.406]], [[3.950, 1.150], [4.344, 0.950], [4.562, 0.688], [4.675, 0.406], [4.594, 0.031], [4.281, -0.331]]],
  [[[4.062, 1.163], [4.531, 0.969], [4.875, 0.656], [5.075, 0.281], [5.075, -0.094], [5.000, -0.356]], [[4.075, 1.137], [4.500, 0.919], [4.781, 0.625], [4.925, 0.281], [4.925, -0.031], [4.825, -0.394]]],
  [[[4.438, 1.062], [4.875, 0.750], [5.125, 0.406], [5.250, 0.094], [5.225, -0.169]], [[4.450, 1.038], [4.844, 0.725], [5.069, 0.375], [5.175, 0.094], [5.181, -0.156]]],
];
/** The swirl as triangles. */
function swirl(): Pt[] {
  const out: Pt[] = [];
  for (const edges of SWIRL) { const [a, b] = [curve(edges[0]!, 2), curve(edges[1]!, 2)]; for (const t of between(a, b)) for (const q of t) out.push(q); }
  return out;
}

function details(m: MeshBuilder, X: At, own?: Crh2aNoseOwn): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("cover split", () => {
    const ds = ROWS.filter((d) => d <= 0.36);
    const w = 0.004, at = (u: number, d: number, s: number): Vec3 => { const p = flat(u, d); return [X(p[0] - 0.002), p[1] + 0.002 * (u > 3 ? -1 : 1), s * w]; };
    for (const u of [0, 6]) {
      const line = u === 0 ? [...ds, 0.44] : [...ds, 0.47, 0.53];
      for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i]!, line[i + 1]!]; m.facets("seam", [at(u, a, 1), at(u, b, 1), at(u, b, -1), at(u, a, 1), at(u, b, -1), at(u, a, -1)], [e, u === 0 ? 0.6 : -0.6, 0]); }
    }
  });
  // "Hexie hao" on the bonnet under the blue, read from the front: the viewer's left is +z
  m.scope("bonnet lettering", () => {
    const h = 0.115, w = 0.285, t = 0.0135, tris: Vec3[] = [];
    HEXIE.forEach((glyph, i) => { for (const line of glyph) for (let k = 0; k + 1 < line.length; k++) {
      const p = (q: Pt): Pt => [(i - 1) * 0.5 + (q[0] - 0.5) * w, 2.235 + q[1] * h], [a, b] = [p(line[k]!), p(line[k + 1]!)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t * 0.55], v = (x: number, y: number): Vec3 => off(X, frontAt(Math.max(1e-4, Math.abs(x)), y), x * e > 0 ? -1 : 1, 0.011);
      const [sx, sy] = [uy / 0.55, ux * 0.55];
      const c: Vec3[] = [v(a[0] - ux * 0.5 + sx, a[1] - uy * 0.5 - sy), v(b[0] + ux * 0.5 + sx, b[1] + uy * 0.5 - sy), v(b[0] + ux * 0.5 - sx, b[1] + uy * 0.5 + sy), v(a[0] - ux * 0.5 - sx, a[1] - uy * 0.5 + sy)];
      tris.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!);
    } });
    m.facets("lettering", tris, [e, 1, 0]);
  });
  // two wipers parked upright beside the pillars, their spindles in the blue
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const at = (p: Pt, proud: number): Vec3 => off(X, p, s, proud), foot: Pt = [1.24, 2.92], arm: readonly Pt[] = [foot, [1.2, 3.12], [1.12, 3.42]], blade: readonly Pt[] = [[1.22, 3.08], [1.12, 3.3], [1.05, 3.52], [1.0, 3.72]];
      m.rod("wiperArm", at(foot, -0.005), at(foot, 0.06), 0.04, 8);
      m.rod("wiperArm", at([1.02, 2.9], 0.02), at(foot, 0.03), 0.014, 6);
      for (const o of [-0.035, 0.035]) for (let i = 0; i + 1 < arm.length; i++) m.rod("wiperArm", at([arm[i]![0] + o, arm[i]![1]], 0.055), at([arm[i + 1]![0] + o * 0.6, arm[i + 1]![1]], 0.055), 0.01, 6);
      for (let i = 0; i + 1 < blade.length; i++) m.rod("wiperArm", at(blade[i]!, 0.022), at(blade[i + 1]!, 0.022), 0.017, 6);
      m.rod("wiperArm", at(arm[2]!, 0.055), at([1.09, 3.42], 0.02), 0.014, 6);
    }
  });
  // the railway's mark and the car's number ahead of the door
  m.scope("CRH mark", () => {
    for (const s of [1, -1]) {
      // seen from outside the +Z side reads toward the nose
      const run = s * e > 0, h = 0.35, y0 = 2.19, d0 = own?.markAt ?? 6.99;
      const put = (mat: string, pts: readonly Pt[]): void => m.facets(mat, flank(pts).map((q) => off(X, q, s, own ? 0.013 : 0.007)), [0, 0, s]);
      // the swirl leads the letters toward the nose on both sides; the letters read from their own left
      put("lettering", boldCrh().map(([u, v]): Pt => [run ? d0 + (2.92 - u * 1.098) * h : d0 + u * 1.098 * h, y0 + v * h]));
      put("stripe", swirl().map(([u, v]): Pt => [d0 - 0.13 - (u - 3.36) * 0.94 * h, y0 + v * 0.93 * h]));
      put("lettering", strokeText(own?.number ?? "CRH2A-2377", run ? own?.numberAt[0] ?? 7.21 : own?.numberAt[1] ?? 6.35, 1.42, 0.125, 0.062, 0.03, run, 0.017).map((q): Pt => [q[0], q[1]]));
      if (own) { for (const q of own.marks) put(q.mat, q.pts); continue; }
      // the hatch behind the number, the jacking point's mark
      const [a, b, y1, y2] = [7.57, 7.98, 1.43, 1.66], t = 0.007;
      for (const [p, q, y3, y4] of [[a, b, y1, y1 + t], [a, b, y2 - t, y2], [a, a + t, y1 + t, y2 - t], [b - t, b, y1 + t, y2 - t]] as Array<[number, number, number, number]>) put("seam", [[p, y3], [q, y3], [q, y4], [p, y3], [q, y4], [p, y4]]);
      put("slot", [[4.89, 0.905], [5.05, 0.905], [5.05, 1.04], [4.89, 0.905], [5.05, 1.04], [4.89, 1.04]]);
      put("lettering", [[4.93, 1.09], [5.0, 1.09], [5.0, 1.17], [4.93, 1.09], [5.0, 1.17], [4.93, 1.17]]);
    }
  });
}

/** The nose from its tip to the seam, X the place of d behind the tip; `own` another train's fittings on it. */
export function drawCrh2aNose(m: MeshBuilder, X: At, own?: Crh2aNoseOwn): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X, own));
    underside(m, X, own);
    details(m, X, own);
    if (own?.details) m.scope("own details", () => { for (const s of [1, -1]) own.details!(m, X, s); });
  });
}

/** For the tests: the smooth surface [d, y, z] by chart place. */
export const crh2aSurface = nosePoint;
