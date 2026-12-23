// The original CRH1E's nose (docs/models/china-units-3.md, "The CRH1E's body"), from its tip to the seam
// where the cab's shell meets the coach body: a short, blunt wedge - the broad coupler cover standing
// upright, its foot curling under into a keel that falls straight back to the wheel opening; over it one
// straight slope of about 34 degrees to the windscreen's head; a shallow apron set back under the cover.
// Measured with cameras fitted to all six photographs together (assets/cr-crh1e/SOURCES.md; 44 points on
// the train, the rails and the joints at 26.6 m, 1 - 3 px off).
//
// The surface is a chart: t the height of the centre line (0.5 m the keel, 4.04 m the crown) and s across it,
// 0 the centre line, 1 the seam. The paint is a list of convex fields in that chart cut into the skin's own
// triangles, so no paint lies on paint; the wheel opening is one more field, left out.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { HEXIE } from "./cnCrh3c.ts";

type At = (d: number) => number;

/** The cars' section over the skirts' seam: half width (3.328 m drawn 3.256 m, its doors and lettering inside the gauge), belly, gutter, crown, the seam. */
export const BODY = { W: 1.628, Y: 1.64, S: 3.43, C: 4.04, lean: 0.972, B: 0.97, A: 0.98, wa: 0.957, wl: 0.956, arc: 8, roofPower: 2.35 } as const;
/** The skirts under it [y, half width]. */
export const SKIRT: readonly Pt[] = [[0.98, BODY.W * BODY.wa], [0.7, 1.54], [0.42, 1.505]];
/** The seam between the cab's shell and the coach body, d behind the tip. */
export const JOIN = 4.7;
/** The wheel opening's front edge [d, y], up from the apron, and its roof. */
const OPENING: readonly Pt[] = [[3.08, 0.4], [3.12, 0.52], [3.24, 0.72], [3.38, 0.87], [3.56, 0.955], [3.8, 0.985], [JOIN, 0.985]];
const KEEL = 0.5;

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

/** The centre line [y, d behind the tip]. */
export const CRH1E_PROFILE: readonly Pt[] = [
  [KEEL, 0.36], [0.53, 0.23], [0.57, 0.14], [0.62, 0.075], [0.7, 0.025], [0.8, 0.003], [0.88, 0], [1.0, 0.008], [1.15, 0.035], [1.3, 0.09], [1.45, 0.2], [1.56, 0.355], [1.7, 0.51], [1.85, 0.675],
  [2.0, 0.835], [2.2, 1.06], [2.45, 1.375], [2.65, 1.64], [2.9, 1.985], [3.2, 2.41], [3.35, 2.64], [3.5, 2.9], [3.62, 3.16], [3.74, 3.48], [3.84, 3.82], [3.93, 4.16], [4.0, 4.46], [BODY.C, JOIN],
];
const FRONT = smooth(CRH1E_PROFILE);
/** The height at the seam of the line that starts at height t on the centre line. */
const SEAM_Y: readonly Pt[] = [[KEEL, KEEL], [1.0, 1.0], [1.56, 1.5], [2, 1.9], [2.5, 2.35], [3, 2.8], [3.3, 3.1], [3.5, 3.28], [3.68, BODY.S], [3.84, 3.62], [3.95, 3.82], [BODY.C, BODY.C]];
/** How far back a line has swept (0 the front, 1 the seam) by its share of the half width: the nose's flanks, the keel, under the roof. */
const FLANK = smooth([[0, 0], [0.2, 0.007], [0.39, 0.036], [0.47, 0.066], [0.55, 0.107], [0.61, 0.15], [0.67, 0.21], [0.74, 0.305], [0.8, 0.4], [0.86, 0.5], [0.92, 0.63], [0.96, 0.76], [0.985, 0.88], [1, 1]]);
const LOW = smooth([[0, 0], [0.2, 0.012], [0.39, 0.055], [0.47, 0.095], [0.55, 0.16], [0.65, 0.33], [0.73, 0.52], [0.8, 0.65], [0.88, 0.81], [0.95, 0.93], [1, 1]]);
const HIGH = smooth([[0, 0], [0.3, 0.02], [0.57, 0.075], [0.7, 0.11], [0.82, 0.17], [0.88, 0.25], [0.93, 0.4], [0.97, 0.62], [1, 1]]);

/** How much of the roof's squarer corner a line has by its height: the cab side stands flat round its window. */
const ROOFWARD: readonly Pt[] = [[2.3, 0], [2.9, 0.55], [3.3, 0.62], [3.65, 1]];

/** The coach body's section as the kit draws it: [y, half width] from the skirt's foot to the crown. */
export const SECTION: readonly Pt[] = [
  [0.42, 1.505], [0.7, 1.54], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean],
  ...Array.from({ length: BODY.arc }, (_, i): Pt => {
    const a = ((i + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return i === BODY.arc - 1 ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];

/** The surface at (s, t): d, the height, the half width. */
function place(s: number, t: number): Vec3 {
  const d0 = FRONT(t), y1 = edgeAt(SEAM_Y, t), low = Math.min(1, Math.max(0, (1.5 - t) / 0.95)), high = edgeAt(ROOFWARD, t);
  const sweep = FLANK(s) * (1 - low - high) + LOW(s) * low + HIGH(s) * high;
  return [d0 + (JOIN - d0) * sweep, t + (y1 - t) * s ** 3, edgeAt(SECTION, y1) * s];
}

/** The skin's columns (s) and rows (t): the rows end at the seam on the coach section's own corners. */
const COLUMNS: readonly number[] = [0, 0.14, 0.28, 0.4, 0.5, 0.585, 0.665, 0.735, 0.8, 0.855, 0.905, 0.945, 0.975, 1];
const ROWS: readonly number[] = (() => {
  const inner = [KEEL, 0.53, 0.57, 0.62, 0.7, 0.8, 0.9, 1.06, 1.2, 1.33, 1.45, 1.56, 1.7, 1.85, 2.0, 2.2, 2.42, 2.65, 2.9, 3.12, 3.32, 3.5];
  const at = (y: number): number => { let [a, b] = [KEEL, BODY.C as number]; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (edgeAt(SEAM_Y, m) < y) a = m; else b = m; } return (a + b) / 2; };
  const seam = SECTION.filter((p) => p[0] > 0.9 && p[0] < BODY.C - 1e-6).map((p) => at(p[0]));
  const all = [...inner.filter((t) => seam.every((q) => Math.abs(q - t) > 0.03)), ...seam, BODY.C];
  return all.sort((a, b) => a - b);
})();
const GRID: readonly (readonly Vec3[])[] = ROWS.map((t) => COLUMNS.map((s) => place(s, t)));

/** The place at (s, t) on the skin's flat facets. */
function flat(s: number, t: number): Vec3 {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < t) i++;
  while (j + 2 < COLUMNS.length && COLUMNS[j + 1]! < s) j++;
  const k = (t - ROWS[i]!) / (ROWS[i + 1]! - ROWS[i]!), u = (s - COLUMNS[j]!) / (COLUMNS[j + 1]! - COLUMNS[j]!);
  const [a, b, c, e] = [GRID[i]![j]!, GRID[i]![j + 1]!, GRID[i + 1]![j + 1]!, GRID[i + 1]![j]!];
  const f = (n: 0 | 1 | 2): number => (u >= k ? a[n] + (b[n] - a[n]) * u + (c[n] - b[n]) * k : a[n] + (c[n] - e[n]) * u + (e[n] - a[n]) * k);
  return [f(0), f(1), f(2)];
}

/** The chart place where axis `n` (0: d behind the tip, 2: z from the centre) reaches v at height y. */
function chartAt(n: 0 | 2, v: number, y: number): Pt {
  const across = (t: number): number => {
    let [a, b] = [0, 1];
    for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(m, t)[n] < v) a = m; else b = m; }
    return (a + b) / 2;
  };
  let [a, b] = [KEEL, BODY.C as number];
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (flat(across(m), m)[1] < y) a = m; else b = m; }
  const t = (a + b) / 2;
  return [across(t), t];
}
/** Points given head-on [z, y], and points given from the side [d, y]. */
const front = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]): Pt => (z <= 0 ? [0, chartAt(2, 1e-4, y)[1]] : chartAt(2, z, y)));
const flank = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => chartAt(0, d, y));

// ---------------------------------------------------------------------------
// the paint's outlines

/** Points between the given ones on a smooth curve through them. */
function curve(pts: readonly Pt[], n = 3): Pt[] {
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
/** A line cut into pieces of at most `step`. */
function finer(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step - 1e-6));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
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
function band(pts: readonly Pt[], w: number): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [ux, uy] = [((b[0] - a[0]) / l) * w, ((b[1] - a[1]) / l) * w];
    out.push([[a[0] - ux + uy, a[1] - uy - ux], [b[0] + ux + uy, b[1] + uy - ux], [b[0] + ux - uy, b[1] + uy + ux], [a[0] - ux - uy, a[1] - uy + ux]]);
  }
  return out;
}
const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
/** Polygons mapped to the chart. */
const mapped = (polys: readonly Pt[][], f: (p: readonly Pt[]) => Pt[]): Pt[][] => polys.map((p) => f(p));
/** A closed quadrilateral shrunk toward its middle by `k` metres along each side. */
function inset(q: readonly Pt[], k: number): Pt[] {
  const n = q.length, area = q.reduce((s, a, i) => { const b = q[(i + 1) % n]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1;
  const edge = (i: number): { p: Pt; u: Pt } => { const [a, b] = [q[i % n]!, q[(i + 1) % n]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { p: [a[0] - u[1] * k * area, a[1] + u[0] * k * area], u }; };
  return q.map((_, i): Pt => {
    const [e, f] = [edge(i + n - 1), edge(i)], det = e.u[0] * f.u[1] - e.u[1] * f.u[0], w = ((f.p[0] - e.p[0]) * f.u[1] - (f.p[1] - e.p[1]) * f.u[0]) / det;
    return [e.p[0] + e.u[0] * w, e.p[1] + e.u[1] * w];
  });
}

/** The dark area's outer edge and the blue frame's, head-on [z, y], from the centre line below round the corner up to the roof corner. */
const BLUE_EDGE: readonly Pt[] = [[0, 1.873], [0.3, 1.877], [0.47, 1.9], [0.62, 1.96], [0.735, 2.085], [0.8, 2.33], [0.91, 2.69], [1.005, 3.0], [1.15, 3.31], [1.2, 3.43], [1.265, 3.61]];
const DARK_EDGE: readonly Pt[] = [[0, 2.01], [0.28, 2.014], [0.42, 2.026], [0.55, 2.047], [0.695, 2.165], [0.765, 2.4], [0.87, 2.73], [0.965, 2.96], [1.075, 3.26], [1.15, 3.43], [1.23, 3.615]];
/** The dark area's head from the roof corner to the centre line. */
const HEAD: readonly Pt[] = [[1.23, 3.616], [1.12, 3.64], [0.9, 3.67], [0.5, 3.69], [0, 3.7]];
/** The windscreen's pane and its frame's line, right half from the centre line round. */
const PANE: readonly Pt[] = [[0, 2.5], [0.58, 2.49], [0.602, 2.502], [0.857, 3.33], [0.842, 3.35], [0, 3.38]];
const FRAME: readonly Pt[] = [[0, 2.43], [0.645, 2.42], [0.938, 3.47], [0, 3.5]];
/** The bonnet's joint with the windscreen, and the destination display's sides over it. */
const BONNET: readonly Pt[] = [[0, 2.39], [0.4, 2.393], [0.762, 2.4]];
/** The lamp unit's frame on the viewer's left (z out from the centre): rear foot, rear head, front head, front foot. */
const LAMP: readonly Pt[] = [[1.07, 2.085], [0.885, 2.18], [0.7, 1.767], [0.866, 1.696]];
const GRILLE: readonly Pt[] = [[0.85, 1.672], [0.69, 1.742], [0.625, 1.6], [0.7, 1.533], [0.79, 1.533]];
const COVER: readonly Pt[] = [[1.214, 1.963], [1.107, 2.07], [0.947, 1.722], [1.037, 1.645]];
/** The coupler cover's seams: across its head, down its sides. */
const HATCH: readonly Pt[] = [[0, 1.595], [0.3, 1.588], [0.58, 1.56], [0.73, 1.525], [0.765, 1.42], [0.785, 1.0], [0.79, 0.7], [0.775, KEEL]];
/** The diamond cab window [d, y]: head, front, foot, rear. */
const DIAMOND: readonly Pt[] = [[3.854, 3.146], [3.158, 2.844], [3.784, 2.479], [4.178, 2.696]];
/** The stripe's edges [d, y] from the seam forward to its point. */
export const STRIPE: Pt = [1.655, 1.89];
const STRIPE_TOP: readonly Pt[] = [[JOIN, STRIPE[1]], [4.2, 1.862], [3.6, 1.79], [3.0, 1.655], [2.4, 1.455], [1.741, 1.196]];
const STRIPE_FOOT: readonly Pt[] = [[JOIN, STRIPE[0]], [4.2, 1.64], [3.6, 1.605], [3.0, 1.5], [2.4, 1.36], [1.741, 1.192]];

/** The field left out of the skin. */
const OPEN = "";
interface Field { mat: string; parts: Pt[][] }

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const f = (pts: readonly Pt[]): Pt[] => front(pts), g = (pts: readonly Pt[]): Pt[] => flank(pts);
  /** A half outline from the centre line round back to it, filled down (or up) to the centre line. */
  const toCentre = (pts: readonly Pt[]): Pt[][] => { const p = f(pts); return between(p, p.map((q): Pt => [0, q[1]])); };
  const quad = (q: readonly Pt[], step = 0.12): Pt[][] => {
    // a quadrilateral in strips along its long sides
    const n = Math.ceil(Math.hypot(q[2]![0] - q[1]![0], q[2]![1] - q[1]![1]) / step), at = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const [u, v]: [Pt[], Pt[]] = [[], []];
    for (let i = 0; i <= n; i++) { u.push(at(q[1]!, q[2]!, i / n)); v.push(at(q[0]!, q[3]!, i / n)); }
    return between(f(u), f(v));
  };
  const along = (k: number, w: number): Pt => { const [a, b, c, e] = [LAMP[0]!, LAMP[1]!, LAMP[2]!, LAMP[3]!], m = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return m(m(a, e, k), m(b, c, k), w); };
  const disc = (c: Pt, r: number): Pt[][] => fan(f(Array.from({ length: 10 }, (_, i): Pt => [c[0] + r * Math.cos((i * Math.PI) / 5), c[1] + r * 0.92 * Math.sin((i * Math.PI) / 5)])));
  const opening = g(finer(OPENING, 0.15));
  const dark = curve(DARK_EDGE), blue = curve(BLUE_EDGE), head = curve(HEAD);
  const slat = (k: number): Pt[] => { const m = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [a, b] = [m(GRILLE[1]!, GRILLE[2]!, k), m(GRILLE[0]!, GRILLE[4]!, k)]; return [m(a, b, 0.14), m(a, b, 0.82)]; };
  const pane = f(finer(PANE.slice(1, 4), 0.14)), frame = f(finer(FRAME.slice(1, 3), 0.14));
  return [
    { mat: OPEN, parts: [...between(opening, opening.map((q): Pt => [q[0], KEEL - 0.1])), [[opening[opening.length - 1]![0], KEEL - 0.1], [1.1, KEEL - 0.1], [1.1, opening[opening.length - 1]![1]], opening[opening.length - 1]!]] },
    { mat: "lampTail", parts: disc(along(0.2, 0.5), 0.046) },
    { mat: "lampHead", parts: [...disc(along(0.47, 0.5), 0.037), ...disc(along(0.76, 0.5), 0.037)] },
    { mat: "lampRim", parts: [...disc(along(0.2, 0.5), 0.054), ...disc(along(0.47, 0.5), 0.054), ...disc(along(0.76, 0.5), 0.054)] },
    { mat: "lampBowl", parts: quad(inset(LAMP, 0.024)) },
    { mat: "lampFrame", parts: quad(LAMP) },
    { mat: "slot", parts: [0.12, 0.27, 0.42, 0.57, 0.72].flatMap((k) => mapped(band(slat(k), 0.008), f)) },
    { mat: "lampFrame", parts: fan(f(GRILLE)) },
    { mat: "joint", parts: [...mapped(band(finer([...inset(COVER, 0.012), inset(COVER, 0.012)[0]!], 0.14), 0.005), f), ...mapped(band(finer(HATCH, 0.1), 0.0045), f), [[0, KEEL - 0.1], [0.0045, KEEL - 0.1], [0.0045, f([[0, 1.595]])[0]![1]], [0, f([[0, 1.595]])[0]![1]]]] },
    // the grille's grey wedge runs on into the cover's upper corner
    { mat: "lampFrame", parts: fan(f([[0.7, 1.533], [0.63, 1.57], [0.53, 1.43]])) },
    { mat: "cabGlass", parts: fan(g(finer([...inset(DIAMOND, 0.075), inset(DIAMOND, 0.075)[0]!], 0.2).slice(0, -1))) },
    { mat: "paneRim", parts: fan(g(finer([...DIAMOND, DIAMOND[0]!], 0.2).slice(0, -1))) },
    { mat: "screenGlass", parts: toCentre([...PANE.slice(0, 1), ...finer(PANE.slice(1, 5), 0.14), PANE[5]!]).concat(between(pane, pane.map((q): Pt => [0, q[1]]))) },
    { mat: "screenLine", parts: [...mapped(band(finer(FRAME, 0.14), 0.006), f), ...mapped(band(finer(BONNET, 0.14), 0.007), f), ...mapped(band(finer([[0.545, 3.475], [0.49, 3.69]], 0.1), 0.006), f)] },
    { mat: "display", parts: between(f([[0, 3.53], [0.25, 3.53], [0.515, 3.52]]), f([[0, 3.68], [0.25, 3.68], [0.48, 3.675]])) },
    { mat: "screenRim", parts: between(frame, frame.map((q): Pt => [0, q[1]])) },
    { mat: "dark", parts: [...toCentre(dark), ...toCentre(head)] },
    { mat: "blue", parts: between(f(blue), f(dark)) },
    { mat: "blue", parts: toCentre(blue) },
    // the stripe's paler lower edge runs out behind the cab window
    { mat: "stripePale", parts: between(g(curve([[JOIN, 1.7], [4.2, 1.675], [3.6, 1.605]], 4)), g(curve([[JOIN, STRIPE[0]], [4.2, 1.64], [3.6, 1.6]], 4))) },
    { mat: "stripe", parts: between(g(curve(STRIPE_TOP, 5)), g(curve(STRIPE_FOOT, 5))) },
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
  for (const [mat, list] of found) if (mat !== OPEN) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [p, q, r] = [list[i]!, list[i + 1]!, list[i + 2]!];
      const [a, b, c]: [Vec3, Vec3, Vec3] = [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(r[0]), r[1], s * r[2]]];
      const n = cross(sub(b, a), sub(c, a));
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(JOIN), (a[1] + b[1] + c[1]) / 3 - 1.4, (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

// ---------------------------------------------------------------------------
// under the nose

/** The apron's front plan [half width, d]: broad and round, set back under the coupler cover. */
const APRON: readonly Pt[] = [[0, 0.66], [0.3, 0.7], [0.6, 0.88], [0.85, 1.2], [1.05, 1.62], [1.2, 2.15], [1.28, 2.6], [1.315, 3.02]];
/** Its section [y, how far in]: from its foot up to the dark gap under the keel. */
const APRON_Y: readonly Pt[] = [[0.17, 0.1], [0.2, 0.05], [0.27, 0.015], [0.475, 0]];

function underside(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** A level sheet across the nose under (or over) a plan line. */
  const sheet = (line: readonly Pt[], y: number, up: number): void => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [[z0, d0], [z1, d1]] = [line[i]!, line[i + 1]!];
      if (z0 < 1e-6) m.facets("under", [[X(d0), y, 0], [X(d1), y, z1], [X(d1), y, -z1]], [0, up, 0]);
      else m.facets("under", [[X(d0), y, z0], [X(d1), y, z1], [X(d1), y, -z1], [X(d0), y, z0], [X(d1), y, -z1], [X(d0), y, -z0]], [0, up, 0]);
    }
  };
  m.scope("keel", () => {
    const line: Pt[] = [];
    for (const s of COLUMNS) { const p = flat(s, KEEL); if (p[0] < 3.05) line.push([p[2], p[0]]); }
    const q = flat(flank([[3.115, KEEL + 1e-4]])[0]![0], KEEL);
    line.push([q[2], q[0]]);
    sheet(line, KEEL, -1);
    // the wall behind it up into the wheel box
    m.facets("under", [[X(q[0]), KEEL, q[2]], [X(q[0]), KEEL, -q[2]], [X(q[0]), 0.98, -q[2]], [X(q[0]), KEEL, q[2]], [X(q[0]), 0.98, -q[2]], [X(q[0]), 0.98, q[2]]], [-e, 0, 0]);
  });
  m.scope("apron", () => {
    const line = curve(APRON, 2), at = (p: Pt, k: number, s: number): Vec3 => { const [y, k1] = APRON_Y[k]!; return [X(p[1] + k1), y, s * Math.max(0, p[0] - k1 * 0.5 * Math.min(1, p[0]))]; };
    for (const s of [1, -1]) for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k + 1 < APRON_Y.length; k++) {
      const [a, b, c, f] = [at(line[i]!, k, s), at(line[i + 1]!, k, s), at(line[i + 1]!, k + 1, s), at(line[i]!, k + 1, s)], n = cross(sub(c, a), sub(f, b));
      const o = dot(n, [e, -0.1, s * 0.8]) < 0 ? -1 : 1;
      m.facets("white", [a, b, c, a, c, f], [n[0] * o, n[1] * o, n[2] * o]);
    }
    const foot = line.map((p): Pt => { const q = at(p, 0, 1); return [q[2], (X(0) - q[0]) * e]; });
    sheet(foot, APRON_Y[0]![0], -1);
    sheet(line, APRON_Y[3]![0], 1);
    const last = line[line.length - 1]!, ring = APRON_Y.map((_, k): Vec3 => at(last, k, 1)), tris: Vec3[] = [];
    for (let k = 0; k + 1 < ring.length; k++) { const [p, q] = [ring[k]!, ring[k + 1]!], [p2, q2]: [Vec3, Vec3] = [[p[0], p[1], -p[2]], [q[0], q[1], -q[2]]]; tris.push(p, p2, q2, p, q2, q); }
    m.facets("under", tris, [-e, 0, 0]);
    // its hangers under the keel, in the dark gap
    for (const s of [1, -1]) for (const d of [1.5, 2.6]) { const x = X(d), z = s * 0.7; m.prism("under", [[x - 0.05, z - 0.05], [x - 0.05, z + 0.05], [x + 0.05, z + 0.05], [x + 0.05, z - 0.05]], 0.46, KEEL + 0.02); }
  });
  // the wheel box: its ceiling, and the shell's inner face and edge round the opening
  m.scope("wheel box", () => {
    const T = 0.045, top = 1.02, d0 = 3.12, line = [d0, 3.5, 3.9, 4.3, JOIN];
    const wall = (d: number): number => flat(flank([[d, 1.0]])[0]![0], chartAt(0, d, 1.0)[1])[2] - T;
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!], [za, zb] = [wall(a), wall(b)];
      m.facets("under", [[X(a), top, za], [X(b), top, zb], [X(b), top, -zb], [X(a), top, za], [X(b), top, -zb], [X(a), top, -za]], [0, -1, 0]);
    }
    const rim = finer(OPENING.slice(1), 0.25);
    for (const s of [1, -1]) for (let k = 0; k + 1 < rim.length; k++) {
      const [p, q] = [rim[k]!, rim[k + 1]!];
      const out = ([d, y]: Pt, t: number): Vec3 => { const [u, v] = chartAt(0, d, y), w = flat(u, v); return [X(d), y, s * (w[2] - t)]; };
      const [a, b, c, f] = [out(p, 0), out(q, 0), out(q, T), out(p, T)];
      m.facets("under", [a, b, c, a, c, f], [(-e) * (q[1] - p[1]), -(q[0] - p[0]), 0]);
      const [g, h]: [Vec3, Vec3] = [[c[0], top, c[2]], [f[0], top, f[2]]];
      m.facets("under", [f, c, g, f, g, h], [0, 0, -s]);
    }
  });
}

// ---------------------------------------------------------------------------
// what stands on the skin

/** A place `proud` off the surface at (u, t) on side s. */
function off(X: At, [u, t]: Pt, s: number, proud: number): Vec3 {
  const h = 0.01, p = flat(u, t), [a, b, c, f] = [place(Math.max(0, u - h), t), place(Math.min(1, u + h), t), place(u, Math.max(KEEL, t - h)), place(u, Math.min(BODY.C, t + h))];
  const n = cross(sub(b, a), sub(f, c)), l = Math.hypot(n[0], n[1], n[2]) || 1, k = (dot(n, [p[0] - JOIN, p[1] - 1.4, p[2]]) < 0 ? -1 : 1) / l;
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

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const top = (z: number, y: number, proud: number): Vec3 => off(X, front([[Math.abs(z), y]])[0]!, z < 0 ? -1 : 1, proud);
  m.scope("cover bolts", () => {
    for (const s of [1, -1]) for (const [z, y] of [[0.64, 1.42], [0.7, 0.86], [0.13, 1.5]] as Pt[]) {
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < 8; i++) for (const k of [0, i, i + 1]) pts.push(top(s * (z + 0.026 * Math.cos((k * Math.PI) / 4)), y + 0.02 * Math.sin((k * Math.PI) / 4), 0.01));
      m.facets("slot", pts, [e, 0.3, s * 0.3]);
    }
  });
  // "Hexie hao" on the bonnet, read from the front: the viewer's left is +z
  m.scope("bonnet lettering", () => {
    const h = 0.13, w = 0.215, t = 0.009, tris: Vec3[] = [];
    HEXIE.forEach((glyph, i) => { for (const line of glyph) for (let k = 0; k + 1 < line.length; k++) {
      const p = (q: Pt): Pt => [(i - 1) * 0.265 + (q[0] - 0.5) * w, 2.075 + q[1] * h], [a, b] = [p(line[k]!), p(line[k + 1]!)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t], v = (x: number, y: number): Vec3 => top(-x * e, y, 0.006);
      const c: Vec3[] = [v(a[0] - ux * 0.6 + uy, a[1] - uy * 0.6 - ux), v(b[0] + ux * 0.6 + uy, b[1] + uy * 0.6 - ux), v(b[0] + ux * 0.6 - uy, b[1] + uy * 0.6 + ux), v(a[0] - ux * 0.6 - uy, a[1] - uy * 0.6 + ux)];
      tris.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!);
    } });
    m.facets("mark", tris, [e, 1, 0]);
  });
  // the single wiper from under the pane's middle up to the viewer's left, its blade upright there
  m.scope("wiper", () => {
    const at = (p: Pt, proud: number): Vec3 => top(p[0] * e, p[1], proud);
    m.rod("wiperArm", at([0.08, 2.36], 0.0), at([0.08, 2.36], 0.07), 0.045, 8);
    for (const o of [-0.02, 0.02]) for (const [a, b] of [[[0.08 + o, 2.36], [0.32 + o, 2.62]], [[0.32 + o, 2.62], [0.6 + o, 2.9]]] as Array<[Pt, Pt]>) m.rod("wiperArm", at(a, 0.07), at(b, 0.07), 0.011, 6);
    for (const [a, b] of [[[0.565, 2.5], [0.63, 2.74]], [[0.63, 2.74], [0.69, 2.97]], [[0.69, 2.97], [0.755, 3.2]]] as Array<[Pt, Pt]>) m.rod("wiperArm", at(a, 0.03), at(b, 0.03), 0.017, 6);
    m.rod("wiperArm", at([0.6, 2.9], 0.07), at([0.665, 2.88], 0.025), 0.016, 6);
  });
  // the railway's mark on the flank under the window
  m.scope("CRH mark", () => {
    for (const s of [1, -1]) {
      // seen from outside the +Z side reads toward the nose
      const run = s * e > 0, [d0, y0, w, h] = [4.36, 2.09, 0.25, 0.27];
      const put = (mat: string, pts: readonly Pt[], proud: number): void => m.facets(mat, flank(pts).map((q) => off(X, q, s, proud)), [0, 0, s]);
      // the swirl leads the letters toward the nose on both sides; the letters themselves read from their own left
      put("lettering", boldCrh().map(([u, v]): Pt => [run ? d0 - u * 1.117 * w : d0 - (2.97 - u * 1.117) * w, y0 + v * h]), 0.006);
      put("stripe", swirl().map(([u, v]): Pt => [d0 - u * w, y0 + v * h]), 0.006);
    }
  });
  m.scope("bonnet bolts", () => {
    for (const s of [1, -1]) for (const [z, y] of [[0.7, 2.33], [0.5, 2.06]] as Pt[]) m.rod("bolt", top(s * z, y, 0), top(s * z, y, 0.008), 0.012, 6);
  });
  m.scope("upper lamps", () => {
    for (const s of [1, -1]) { m.rod("lampRim", top(s * 0.1, 3.59, -0.01), top(s * 0.1, 3.59, 0.008), 0.05, 10); m.rod("lampHead", top(s * 0.1, 3.59, 0.0), top(s * 0.1, 3.59, 0.014), 0.036, 10); }
  });
}

/** The nose from its tip to the seam, X the place of d behind the tip. */
export function drawCrh1eNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    underside(m, X);
    details(m, X);
  });
}

/** For the tests: the smooth surface by chart place. */
export const crh1eSurface = place;
