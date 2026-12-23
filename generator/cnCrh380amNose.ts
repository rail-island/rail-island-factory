// The CRH380AM-0204's photographed nose, from its tip to the joint with the car's own section ahead of
// the crew door (docs/models/china-units-3.md): a deep, full bullet whose lower edge runs 0.13 m over
// the rail. Measured with cameras fitted to five photographs (assets/cr-crh380am/SOURCES.md), its
// outline followed in four of them.
//
// The surface is a chart: d metres behind the tip and u round the section - 0 the crown, 1 the
// shoulder, 2 the widest height, 3 the skirt's edge, 4 the centre line below. The paint is a list of
// convex fields in that chart cut into the skin's own triangles, so no paint lies on paint; the
// leading bogie's opening is one more field, left out.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";

type At = (d: number) => number;

/** The cars' section: the kit's body down to the skirt's seam (B, A), the deep skirts under it the model's own (HEM, cnCrh380amCar.ts). */
export const BODY = { W: 1.63, Y: 1.45, S: 3.0, C: 3.7, lean: 0.96, B: 0.89, A: 0.9, wa: 0.9843, wl: 0.984, arc: 8 } as const;
/** The skirt's section [y, half width] from its seam down to its edge, curving 0.2 m in (at-haikou, the joint). */
export const HEM: readonly Pt[] = [[0.89, BODY.W * 0.984], [0.62, BODY.W * 0.96], [0.38, BODY.W * 0.914], [0.2, BODY.W * 0.853]];
/** Where the nose ends: its section is the car's from 11 m on. */
export const JOIN = 12.0;
export const NOSE_BOGIE = 5.65;
/** The box over the leading bogie (d), and the opening's upper edge in the skirt [d, y]. */
const BOX: Pt = [3.4, 7.5];
const OPENING: readonly Pt[] = [[3.45, 0.131], [4.4, 0.75], [7.0, 0.75], [7.33, 0.55], [7.43, 0.2]];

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

/** By d: the top line, the skirt's edge, the half width, the widest height, the shoulder, its share of the half width, the superellipse's power over it. */
const TOP = smooth([[0, 0.13], [0.03, 0.19], [0.09, 0.29], [0.18, 0.425], [0.28, 0.56], [0.4, 0.7], [0.53, 0.835], [0.77, 1.055], [1.02, 1.24], [1.3, 1.4], [1.63, 1.535], [2, 1.65], [2.6, 1.815], [3.2, 1.965], [3.83, 2.106], [4.32, 2.218], [5, 2.365], [5.79, 2.565], [6.15, 2.66], [6.9, 2.87], [7.75, 3.17], [8.48, 3.42], [9.2, 3.58], [10, 3.665], [10.8, 3.695], [JOIN, BODY.C]]);
const FOOT = smooth([[0, 0.13], [3.4, 0.131], [7.4, 0.2], [JOIN, 0.2]]);
const HALF = smooth([[0, 0], [0.012, 0.1], [0.05, 0.21], [0.2, 0.385], [0.5, 0.555], [0.9, 0.7], [1.3, 0.82], [2, 0.99], [3, 1.165], [4, 1.3], [5, 1.415], [6, 1.49], [7, 1.53], [8, 1.555], [9, 1.58], [10, 1.605], [11, 1.622], [JOIN, BODY.W]]);
const WAIST = smooth([[0, 0.13], [0.05, 0.15], [0.2, 0.2], [0.5, 0.27], [0.9, 0.36], [1.3, 0.44], [2, 0.7], [3, 0.85], [4, 0.94], [5, 1.02], [6, 1.1], [7, 1.18], [8, 1.25], [9, 1.33], [10, 1.4], [11, 1.44], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, 0.13], [0.05, 0.17], [0.2, 0.27], [0.5, 0.54], [0.9, 0.84], [1.3, 1.05], [2, 1.36], [3, 1.57], [4, 1.76], [5, 1.95], [6, 2.15], [7, 2.38], [8, 2.6], [9, 2.79], [10, 2.92], [11, 2.98], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 0.72], [0.5, 0.8], [1.3, 0.805], [2, 0.81], [3, 0.83], [4, 0.85], [5, 0.859], [6, 0.883], [7, 0.912], [8, 0.929], [9, 0.94], [10, 0.947], [11, 0.954], [JOIN, BODY.lean]]);
const CREST: readonly Pt[] = [[0, 2], [0.5, 2], [0.9, 2.1], [5, 2.12], [8, 2.2], [9, 2.15], [10, 2.1], [11, 2.05], [JOIN, 2]];
/** Below the widest height: how much of the body's own tuck the nose has, and that tuck [share of the way down, half width over W]. */
const TUCK: readonly Pt[] = [[0, 0], [1.3, 0.1], [3, 0.2], [6, 0.7], [9, 0.95], [JOIN, 1]];
const SIDE_IN: readonly Pt[] = [[0, 1], [0.448, 0.984], [0.664, 0.96], [0.856, 0.914], [1, 0.853]];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), ys = SHOULDER(d), yw = WAIST(d), foot = FOOT(d);
  if (u <= 1) {
    const a = u * Math.PI / 2, q = 2 / edgeAt(CREST, d);
    return [ys + (TOP(d) - ys) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) return [ys + (yw - ys) * (u - 1), w * (lean + (1 - lean) * (u - 1))];
  const t = Math.min(1, u - 2), z = w * (1 - (1 - edgeAt(SIDE_IN, t)) * edgeAt(TUCK, d));
  return [yw + (foot - yw) * t, z * (u > 3 ? 4 - u : 1)];
}
function nosePoint(u: number, d: number): Vec3 { const p = section(u, d); return [d, p[0], p[1]]; }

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
/** The height of the skin's flat facets at (u, d): the quads' triangles as `skin` cuts them. */
function skinY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS && COLUMNS[j + 1]! < u) j++;
  const [d0, d1, u0, u1] = [ROWS[i]!, ROWS[i + 1]!, COLUMNS[j]!, COLUMNS[j + 1]!], k = (d - d0) / (d1 - d0), t = (u - u0) / (u1 - u0);
  const [a, b, c, e] = [section(u0, d0)[0], section(u1, d0)[0], section(u1, d1)[0], section(u0, d1)[0]];
  return t >= k ? a + (b - a) * t + (c - b) * k : a + (c - e) * t + (e - a) * k;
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
/** Places on the crown given as [d, half width] seen from above. */
const crown = (pts: readonly Pt[]): Pt[] => pts.map(([d, z]): Pt => [uAtZ(d, z), d]);

/** The windscreen's tall oval [d, half width]: from its widest place round the front and round the rear to the centre line. */
const OVAL_FRONT: readonly Pt[] = curve([[7.62, 1.055], [7.2, 1.01], [6.85, 0.905], [6.5, 0.715], [6.22, 0.46], [6.09, 0.23], [6.05, 0]]);
const OVAL_REAR: readonly Pt[] = curve([[7.62, 1.055], [8.05, 1.03], [8.4, 0.945], [8.65, 0.79], [8.8, 0.56], [8.86, 0.3], [8.88, 0]]);
/** The dark grey surround behind it: its side and rear edges to the pointed corner. */
const SURROUND_SIDE: readonly Pt[] = [[7.05, 1.01], [7.5, 1.085], [8, 1.06], [8.6, 0.985], [9.65, 0.81]];
const SURROUND_REAR: readonly Pt[] = [[9.65, 0.81], [9.35, 0.62], [9.12, 0.33], [9.05, 0]];
/** The lamps' white tray behind the pane's lower edge, and the round lamps on it. */
const TRAY: readonly [readonly Pt[], readonly Pt[]] = [[[6.27, 0.1], [6.33, 0.34], [6.46, 0.58], [6.78, 0.82], [6.98, 0.9]], [[6.58, 0.1], [6.62, 0.33], [6.72, 0.53], [6.98, 0.75], [7.13, 0.84]]];
const LAMPS: readonly Pt[] = [[6.44, 0.2], [6.5, 0.39], [6.63, 0.57], [6.84, 0.72]];

/** The window band's edges [d, y]: full height at the door, a wedge down to a point at the coupler cover. */
const BAND: readonly [readonly Pt[], readonly Pt[]] = [
  [[1.3, 1.035], [2.2, 1.335], [3.3, 1.6], [4.45, 1.84], [5.65, 2.06], [7.05, 2.345], [8.5, 2.62], [9.35, 2.735], [9.9, 2.8], [10.6, 2.835], [JOIN, 2.845]],
  [[1.3, 1.025], [2.05, 1.205], [2.85, 1.37], [4.2, 1.585], [5.9, 1.8], [7.6, 1.92], [9.8, 1.99], [JOIN, 2.02]],
];
/** The blue stripe under it, thinning to its own point there. */
const STRIPE: readonly [readonly Pt[], readonly Pt[]] = [
  [[1.35, 0.995], [2.5, 1.215], [3.75, 1.4], [5.3, 1.6], [6.45, 1.7], [8.35, 1.815], [10.3, 1.875], [JOIN, 1.89]],
  [[1.35, 0.985], [2.5, 1.185], [3.75, 1.35], [5.3, 1.52], [6.45, 1.6], [8.35, 1.685], [10.3, 1.72], [JOIN, 1.73]],
];
/** The two cab side windows in the band. */
const CAB: readonly [Pt, Pt][] = [[[8.59, 9.18], [2.13, 2.59]], [[9.84, 10.43], [2.15, 2.72]]];
/** The skirt's seam, from the coupler cover back. */
const SEAM: readonly Pt[] = [[1.3, 0.665], [2.8, 0.74], [4.5, 0.79], [6.3, 0.835], [9.5, 0.875], [JOIN, 0.89]];
/** The coupler cover: its joint with the nose stands in one plane, its halves meet level. */
const COVER = 1.3;
const COVER_SEAM: readonly Pt[] = [[0.345, 0.632], [0.5, 0.637], [0.9, 0.645], [COVER, 0.665]];

/** The louvres in the skirt behind the leading bogie (d). */
const LOUVRES: readonly Pt[] = [[8.0, 9.0], [9.3, 9.75], [10.1, 11.2]];

/** The field left out of the skin. */
const OPEN = "";
interface Field { mat: string; parts: Pt[][] }

/** A rectangle [d, y] with rounded corners. */
export function rounded(d: Pt, y: Pt, r: number): Pt[] {
  const k = r * 0.29;
  return [[d[0] + r, y[0]], [d[1] - r, y[0]], [d[1] - k, y[0] + k], [d[1], y[0] + r], [d[1], y[1] - r], [d[1] - k, y[1] - k], [d[1] - r, y[1]], [d[0] + r, y[1]], [d[0] + k, y[1] - k], [d[0], y[1] - r], [d[0], y[0] + r], [d[0] + k, y[0] + k]];
}

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const down = (pts: readonly Pt[], u: number): Pt[] => pts.map((p): Pt => [u, p[1]]);
  const fan = (p: readonly Pt[]): Pt[][] => p.slice(1, -1).map((q, i): Pt[] => [p[0]!, q, p[i + 2]!]);
  // the pane inside its black rim
  const inner = (pts: readonly Pt[]): Pt[] => pts.map(([d, z]): Pt => [7.47 + (d - 7.47) * 0.962, z * 0.948]);
  const disc = ([d, z]: Pt): Pt[] => crown(Array.from({ length: 8 }, (_, i): Pt => [d + 0.085 * Math.cos((i * Math.PI) / 4), z + 0.068 * Math.sin((i * Math.PI) / 4)]));
  const opening = sides(dense(OPENING)), seam = sides(dense(SEAM)), seamLow = sides(dense(SEAM.map(([d, y]): Pt => [d, y - 0.02])));
  /** A level strip between two heights. */
  const level = (a: number, b: number, y0: number, y1: number): Pt[][] => between(sides(dense([[a, y1], [b, y1]])), sides(dense([[a, y0], [b, y0]])));
  const edge = crown([...SURROUND_SIDE.slice(0, -1), ...SURROUND_REAR]);
  return [
    { mat: OPEN, parts: [...between(opening, down(opening, 3)), [[3, BOX[0]], [4, BOX[0]], [4, BOX[1]], [3, BOX[1]]]] },
    { mat: "lampHead", parts: LAMPS.flatMap((p) => fan(disc(p))) },
    { mat: "lampTray", parts: between(crown(TRAY[0]), crown(TRAY[1])) },
    { mat: "screenGlass", parts: between(crown(inner(OVAL_FRONT)), crown(inner(OVAL_REAR))) },
    { mat: "screenRim", parts: between(crown(OVAL_FRONT), crown(OVAL_REAR)) },
    { mat: "surround", parts: between(edge, down(edge, 0)) },
    { mat: "seam", parts: [[[0, COVER - 0.007], [3, COVER - 0.007], [3, COVER + 0.007], [0, COVER + 0.007]], ...between(sides(dense(COVER_SEAM.map(([d, y]): Pt => [d, y + 0.006]))), sides(dense(COVER_SEAM.map(([d, y]): Pt => [d, y - 0.006])))), ...between(seam, seamLow)] },
    { mat: "cabGlass", parts: CAB.flatMap(([d, y]) => fan(sides(rounded([d[0] + 0.022, d[1] - 0.022], [y[0] + 0.022, y[1] - 0.022], 0.09)))) },
    { mat: "paneRim", parts: CAB.flatMap(([d, y]) => fan(sides(rounded(d, y, 0.11)))) },
    { mat: "blue", parts: between(sides(dense(STRIPE[0], STRIPE[1])), sides(dense(STRIPE[1], STRIPE[0]))) },
    { mat: "dark", parts: between(sides(dense(BAND[0], BAND[1])), sides(dense(BAND[1], BAND[0]))) },
    { mat: "grilleSlat", parts: LOUVRES.flatMap(([a, b]) => [1, 2, 3, 4, 5].flatMap((k) => level(a + 0.025, b - 0.025, 0.36 + k * 0.057, 0.378 + k * 0.057))) },
    { mat: "grille", parts: LOUVRES.flatMap(([a, b]) => level(a, b, 0.36, 0.72)) },
    { mat: "skirtG", parts: [...between(seamLow, down(seamLow, 3)), [[3, COVER], [4, COVER], [4, JOIN], [3, JOIN]]] },
  ];
}
/** A line [d, y] at the skin's rows, four places between them and its own corners (and another line's), so it stays straight on the curving chart. */
function dense(t: readonly Pt[], other: readonly Pt[] = []): Pt[] {
  const a = t[0]![0], b = t[t.length - 1]![0], all: number[] = [];
  for (const p of t) all.push(p[0]);
  for (const p of other) all.push(p[0]);
  for (let i = 0; i + 1 < ROWS.length; i++) for (let k = 0; k < 4; k++) all.push(ROWS[i]! + ((ROWS[i + 1]! - ROWS[i]!) * k) / 4);
  const ds = all.filter((d) => d >= a && d <= b).sort((p, q) => p - q);
  return ds.filter((d, i) => i === 0 || d - ds[i - 1]! > 1e-3 || i === ds.length - 1).map((d): Pt => [d, edgeAt(t, d)]);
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

/** The skin's rows (d) and columns (u). */
const ROWS: readonly number[] = [0, 0.012, 0.035, 0.075, 0.13, 0.21, 0.32, 0.46, 0.63, 0.82, 1.05, COVER, 1.65, 2.1, 2.65, 3.25, 3.9, 4.6, 5.3, 5.9, 6.4, 6.9, 7.45, 8.0, 8.5, 9.05, 9.7, 10.5, 11.2, JOIN];
const COLUMNS: readonly number[] = [0, 0.13, 0.26, 0.39, 0.52, 0.64, 0.76, 0.88, 1, 1.33, 1.67, 2, 2.22, 2.448, 2.664, 2.856, 3, 4];
const COLS = COLUMNS.length;
const column = (_d: number, j: number): number => COLUMNS[j]!;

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
      for (const piece of rest) put("white", piece);
    }
  }
  for (const [mat, list] of found) if (mat !== OPEN) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; }) as [Vec3, Vec3, Vec3];
      const n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - WAIST(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** The box over the leading bogie: its ceiling, end walls and the skirts' inner faces round the opening. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, top = 0.9;
  const inner = (d: number, y: number, s: number): Vec3 => [X(d), y, s * (section(uAtY(d, y), d)[1] - T)];
  m.scope("bogie box", () => {
    const line = [BOX[0], 4.4, 5.7, 7.0, BOX[1]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!], [p, q, r, t] = [inner(a, top, 1), inner(b, top, 1), inner(b, top, -1), inner(a, top, -1)];
      m.facets("under", [p, q, r, p, r, t], [0, -1, 0]);
    }
    for (const s of [1, -1]) {
      // ahead of the opening, over it, behind it
      const low = (d: number): number => FOOT(d) + 1e-4;
      const parts: Pt[][] = [
        [[BOX[0], low(BOX[0])], [3.45, low(3.45)], [4.4, 0.75], [4.4, top], [BOX[0], top]],
        [[4.4, 0.75], [5.7, 0.75], [5.7, top], [4.4, top]], [[5.7, 0.75], [7.0, 0.75], [7.0, top], [5.7, top]],
        [[7.43, low(7.43)], [BOX[1], low(BOX[1])], [BOX[1], top], [7.33, 0.55]], [[7.33, 0.55], [BOX[1], top], [7.0, top], [7.0, 0.75]],
      ];
      for (const p of parts) {
        const v = p.map((q) => inner(q[0], q[1], s)), tris: Vec3[] = [];
        for (let k = 1; k + 1 < v.length; k++) tris.push(v[0]!, v[k]!, v[k + 1]!);
        m.facets("under", tris, [0, 0, -s]);
      }
      // the sheet's edge round the opening
      const rim = OPENING.map(([d, y]): Pt => [d, Math.max(y, low(d))]);
      for (let k = 0; k + 1 < rim.length; k++) {
        const [p, q] = [rim[k]!, rim[k + 1]!], out = ([d, y]: Pt): Vec3 => [X(d), y, s * section(uAtY(d, y), d)[1]];
        const [a, b, c, f] = [out(p), out(q), inner(q[0], q[1], s), inner(p[0], p[1], s)];
        m.facets("under", [a, b, c, a, c, f], [e * (k === 0 ? -1 : k === 1 ? 0 : 1), -1, 0]);
      }
    }
    for (const [d, w] of [[BOX[0], -1], [BOX[1], 1]] as const) {
      const ring = [top, 0.62, 0.38, FOOT(d)].map((y): Pt => [y, section(uAtY(d, y), d)[1]]);
      for (let k = 0; k + 1 < ring.length; k++) {
        const [p, q] = [ring[k]!, ring[k + 1]!];
        m.facets("under", [[X(d), p[0], p[1]], [X(d), p[0], -p[1]], [X(d), q[0], -q[1]], [X(d), p[0], p[1]], [X(d), q[0], -q[1]], [X(d), q[0], q[1]]], [w * e, 0, 0]);
      }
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

function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  /** Loose triangles [d, y] on side s. */
  const decal = (mat: string, s: number, tris: readonly Pt[], proud: number): void => m.facets(mat, sides(tris).map((q) => off(X, q[0], q[1], s, proud)), [0, 0, s]);
  const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
  const top = (d: number, z: number, proud: number): Vec3 => off(X, uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  m.scope("cover bolts", () => {
    for (const s of [1, -1]) for (const [u, d] of [[uAtZ(1.2, 0.27), 1.2], [uAtY(1.2, 1.065), 1.2], [uAtY(1.2, 0.775), 1.2]] as const) {
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < 8; i++) for (const k of [0, i, i + 1]) pts.push(off(X, u + (0.032 * Math.sin((k * Math.PI) / 4)) / 1.1, d + 0.028 * Math.cos((k * Math.PI) / 4), s, 0.005));
      m.facets("bolt", pts, [e, 0.6, s * 0.6]);
    }
  });
  // the single wiper: its arm from a base under the pane's middle, the blade upright at the side
  m.scope("wiper", () => {
    m.rod("wiperArm", top(6.03, -0.12, 0.03), top(6.03, 0.12, 0.03), 0.035, 6);
    const arm: readonly Pt[] = [[6.05, -0.03], [6.6, -0.24], [7.1, -0.43], [7.5, -0.57]], blade: readonly Pt[] = [[6.8, -0.66], [7.25, -0.66], [7.65, -0.655], [8.05, -0.65]];
    for (let i = 0; i < 3; i++) {
      m.rod("wiperArm", top(arm[i]![0], arm[i]![1], 0.05), top(arm[i + 1]![0], arm[i + 1]![1], 0.05), 0.016, 6);
      m.rod("wiperArm", top(blade[i]![0], blade[i]![1], 0.025), top(blade[i + 1]![0], blade[i + 1]![1], 0.025), 0.013, 6);
    }
    m.rod("wiperArm", top(7.5, -0.57, 0.05), top(7.5, -0.66, 0.03), 0.014, 6);
  });
  m.scope("number", () => {
    // seen from outside the +Z side reads toward the nose
    for (const s of [1, -1]) decal("lettering", s, strokeText(number, 0, 0, 0.12, 0.066, 0.02, false, 0.017).map(([u, v]): Pt => [s * e > 0 ? 9.04 - u : 7.94 + u, 1.43 + v]), 0.005);
  });
  m.scope("side marks", () => {
    for (const s of [1, -1]) {
      for (const r of [rect(5.6, 5.8, 0.94, 0.99), rect(6.22, 6.245, 1.09, 1.18), rect(6.5, 6.6, 0.89, 0.93), rect(6.66, 6.76, 0.89, 0.93)]) decal("slot", s, r, 0.005);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCrh380amNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    details(m, X, number);
  });
}
