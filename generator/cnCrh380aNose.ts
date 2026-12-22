// The CRH380A's nose (cnCrh380a.ts): a bullet drawn as rings across the car, 10.7 m from its tip to
// the body, with every paint edge laid on it as measured on the photographs (docs/models/
// recognisable-trains.md, "cr-crh380a"). Each ring is a superellipse round its widest height, drawn
// into the body's own section over the nose's rear half; the paint is a list of layers, each between
// two edges on every ring, so the silver field, the oval canopy with its panes, the lamps, the window
// band's point and the stripe are exact boundaries on one skin. Under it stands the deep skirt down
// to near the rail, open over the leading bogie. Heights over the rail, d metres along the nose from just ahead of its tip (TIP), lat
// metres from the centre line. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** The body the nose runs into: half width, belly, shoulder, crown, lean, skirt bottom and top, the roof arc's segments. */
export const BODY = { W: 1.63, Y: 1.17, S: 3.0, C: 3.7, lean: 0.96, B: 0.28, A: 0.78, arc: 8 } as const;
/**
 * Where the nose meets the body, and its tip, on the d the photographs were measured on: the coupler
 * cover is a blunt half ellipsoid whose tip lies 0.32 m behind that scale's zero.
 */
export const JOIN = 10.7;
export const TIP = 0.32;
/** The skirt's opening over the leading bogie, and the bogie's centre in it. */
export const BOGIE_GAP: readonly [number, number] = [4.0, 7.66];
export const LEADING_BOGIE = 5.83;

/** A smooth (monotone cubic, C1) interpolation through a table [x, v], held past its ends. */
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
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h;
    const [h00, h10, h01, h11] = [2 * s ** 3 - 3 * s * s + 1, s ** 3 - 2 * s * s + s, -2 * s ** 3 + 3 * s * s, s ** 3 - s * s];
    return h00 * vs[i]! + h10 * h * m[i]! + h01 * vs[i + 1]! + h11 * h * m[i + 1]!;
  };
}

/** The tip's height, and a quarter ellipse easing out from it over the first `len` metres. */
const TIP_Y = 1.0;
const ell = (d: number, len: number) => { const u = Math.min(1, Math.max(0, d / len)); return Math.sqrt(1 - (1 - u) ** 2); };
/** The top line: the bullet's round, the long bonnet, the canopy's steeper rise and the roof (four photographs agree to 5 cm). */
const TOP_LONG = smooth([[1.2, 1.65], [1.77, 1.85], [2.18, 1.99], [2.79, 2.17], [3.4, 2.33], [3.8, 2.44], [4.1, 2.54], [4.8, 2.85], [5.55, 3.11], [6.2, 3.28], [7.4, 3.44], [8.5, 3.55], [10.0, 3.66], [JOIN, BODY.C]]);
const top = (d: number) => (d >= 1.2 ? TOP_LONG(d) : TIP_Y + 0.342 * ell(d - TIP, 0.88) + 0.35 * (d - TIP));
/** The underside: the round down to 0.47 m under the coupler cover, then up to the skirt's top. */
const BOT_LONG = smooth([[0.85, 0.47], [1.1, 0.48], [1.7, 0.6], [2.5, 0.71], [3.5, BODY.A], [JOIN, BODY.A]]);
const bottom = (d: number) => (d >= 0.85 ? BOT_LONG(d) : TIP_Y - 0.53 * ell(d - TIP, 0.53));
/** The half width: the round cover, then the long flare to the body's full width. */
const HALF_LONG = smooth([[1.0, 0.8], [1.5, 0.94], [2.2, 1.11], [2.8, 1.23], [3.45, 1.34], [4.9, 1.53], [6.5, 1.61], [8.5, BODY.W], [JOIN, BODY.W]]);
const half = (d: number) => (d >= 1.0 ? HALF_LONG(d) : 0.732 * ell(d - TIP, 0.68) + 0.1 * (d - TIP));
/** The widest height and the section's powers over and under it. */
const WIDEST = smooth([[0, TIP_Y], [0.9, TIP_Y], [3.5, 1.08], [6, 1.15], [JOIN, BODY.Y]]);
const POWER_UP = smooth([[0, 2.1], [1.2, 2.1], [3, 1.96], [4.9, 1.88], [6.2, 2.1], [7.5, 2.25], [JOIN, 3.0]]);
const POWER_DOWN = smooth([[0, 2.1], [1.0, 2.2], [3.5, 5.0], [JOIN, 6.0]]);
/** How far the ring is drawn into the body's own section (at the ring's width): over the widest line slowly to the join, under it over the leading bogie's front, where the skirt's straight edge begins. */
const ease = (d: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (d - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The ring's places round the half section: 0 the crown, 0.3 the shoulder, 0.5 the widest line, 0.75 the hem, 1 the underside's middle. */
const PLACES: number[] = [...Array.from({ length: BODY.arc }, (_, i) => (0.3 * i) / BODY.arc), 0.3, 0.35, 0.4, 0.45, 0.5, 0.56, 0.625, 0.6875, 0.75, 0.83, 0.91, 1];

/** The body's own section at a place, [z, y]. */
function bodyPlace(t: number): Pt {
  const { W, Y, S, C, lean, A } = BODY;
  if (t <= 0.3) { const a = (1 - t / 0.3) * (Math.PI / 2); return [W * lean * Math.cos(a), S + (C - S) * Math.sin(a)]; }
  if (t <= 0.5) { const k = (t - 0.3) / 0.2; return [W * (lean + (1 - lean) * k), S + (Y - S) * k]; }
  // down to the hem in steps like the superellipse's, so that drawing one into the other does not ripple the skin
  if (t <= 0.75) { const k = t < 0.6 ? 0.5 : t < 0.65 ? 0.7 : t < 0.7 ? 0.85 : 1; return [W * (1 - 0.03 * k), Y + (A - Y) * k]; }
  return [W * 0.97 * (1 - (t - 0.75) / 0.25), A];
}

const round = (v: number) => Math.round(v * 1e5) / 1e5;
/** The ring at d: its half's points [z, y] at PLACES. */
function ringAt(d: number): Pt[] {
  const [a, T, B, yc, nu, nd] = [half(d), top(d), bottom(d), WIDEST(d), POWER_UP(d), POWER_DOWN(d)];
  return PLACES.map((t): Pt => {
    const th = t * Math.PI, c = Math.max(0, t === 0.5 ? 0 : Math.abs(Math.cos(th))), sn = t === 0 || t === 1 ? 0 : Math.sin(th);
    const e: Pt = t <= 0.5 ? [a * sn ** (2 / nu), yc + (T - yc) * c ** (2 / nu)] : [a * sn ** (2 / nd), yc - (yc - B) * c ** (2 / nd)];
    const b = bodyPlace(t), under = t > 0.5, s = under ? ease(d, 1.8, 5.2) : ease(d, 5.2, JOIN);
    // under the widest line the body's heights hang from the ring's own
    if (under) return [round(e[0] + ((b[0] * a) / BODY.W - e[0]) * s), round(e[1] + (yc + ((b[1] - BODY.Y) * (yc - B)) / (BODY.Y - BODY.A) - e[1]) * s)];
    return [round(e[0] + (b[0] - e[0]) * s), round(e[1] + (b[1] - e[1]) * s)];
  });
}
const RINGS = new Map<number, Pt[]>();
function ring(d: number): Pt[] {
  let r = RINGS.get(d);
  if (!r) RINGS.set(d, (r = ringAt(d)));
  return r;
}

/** The point [z, y] of the ring at d at a place t (on the chords between its points, as it is drawn). */
export function pointAt(d: number, t: number): Pt {
  const r = ring(d);
  for (let i = 1; i < PLACES.length; i++) if (t <= PLACES[i]!) {
    const k = (t - PLACES[i - 1]!) / (PLACES[i]! - PLACES[i - 1]!);
    return [r[i - 1]![0] + (r[i]![0] - r[i - 1]![0]) * k, r[i - 1]![1] + (r[i]![1] - r[i - 1]![1]) * k];
  }
  return r[r.length - 1]!;
}
/** The place of the height y on the ring at d (from the crown down to the hem). */
export function placeOfHeight(d: number, y: number): number {
  const r = ring(d);
  for (let i = 1; i < PLACES.length; i++) if (r[i]![1] <= y) {
    if (r[i - 1]![1] <= y) return PLACES[i - 1]!;
    return PLACES[i - 1]! + (PLACES[i]! - PLACES[i - 1]!) * ((r[i - 1]![1] - y) / (r[i - 1]![1] - r[i]![1]));
  }
  return 1;
}
/** The place of a lateral distance on the upper half of the ring at d. */
export function placeOfLat(d: number, lat: number): number {
  const r = ring(d);
  for (let i = 1; i < PLACES.length && PLACES[i - 1]! < 0.5; i++) if (r[i]![0] >= lat)
    return PLACES[i - 1]! + (PLACES[i]! - PLACES[i - 1]!) * Math.max(0, (lat - r[i - 1]![0]) / Math.max(1e-9, r[i]![0] - r[i - 1]![0]));
  return 0.5;
}

// ---------------------------------------------------------------------------
// the paint: layers between two places on every ring, later ones over earlier ones

interface Layer {
  mat: string;
  d: readonly [number, number];
  /** The layer's edges at d, as places on the ring (lo <= hi). */
  lo: (d: number) => number;
  hi: (d: number) => number;
}

/** The silver field's edge, [d, y]: down round the coupler cover, up the flank to the roof's grey strip. */
const SILVER: Pt[] = [[0.95, 0.5], [1.15, 0.72], [1.3, 0.9], [1.45, 1.05], [1.65, 1.15], [2.0, 1.28], [2.45, 1.42], [3.1, 1.62], [3.65, 1.78], [4.3, 1.96], [5.0, 2.15], [5.7, 2.35], [6.2, 2.5], [7.1, 2.77], [7.6, 2.89], [8.5, 3.08], [9.5, 3.27], [10.2, 3.41], [JOIN, 3.519]];
/** The half width of the grey strip along the roof, which the silver field runs into. */
export const ROOF_STRIP = 1.05;
/** The canopy's black oval, [d, lat]: 3.9 m long and 2.1 m wide on the nose's top. */
const OVAL: Pt[] = [[4.02, 0], [4.05, 0.2], [4.12, 0.36], [4.22, 0.49], [4.4, 0.64], [4.62, 0.78], [4.95, 0.9], [5.25, 0.97], [5.5, 1.02], [5.8, 1.06], [6.2, 1.07], [6.6, 1.04], [6.95, 0.94], [7.2, 0.84], [7.45, 0.68], [7.65, 0.48], [7.78, 0.28], [7.85, 0]];
/** The windscreen's edge in it, [d, lat]. */
const SCREEN: Pt[] = [[4.2, 0], [4.23, 0.2], [4.3, 0.36], [4.42, 0.49], [4.57, 0.61], [4.77, 0.73], [4.97, 0.81], [5.18, 0.85], [5.32, 0.85], [5.6, 0.77], [5.82, 0.65], [5.94, 0.48], [6.0, 0.28], [6.03, 0]];
/** The canopy's side window: its upper and lower edge, [d, lat]. */
const SIDE_PANE: readonly [Pt[], Pt[]] = [[[5.42, 0.9], [5.55, 0.86], [5.75, 0.79], [5.95, 0.76], [6.2, 0.76], [6.4, 0.81], [6.54, 0.91]], [[5.42, 0.9], [5.5, 0.95], [5.7, 0.985], [5.95, 1.0], [6.2, 0.99], [6.4, 0.96], [6.54, 0.91]]];
/** The almond headlight: its upper and lower edge, [d, lat]. */
const LAMP: readonly [Pt[], Pt[]] = [[[2.85, 0.46], [3.33, 0.5], [3.65, 0.535], [3.9, 0.59], [4.1, 0.67], [4.3, 0.76], [4.55, 0.86], [4.85, 0.97], [5.12, 1.05], [5.24, 1.085]], [[2.85, 0.46], [2.97, 0.56], [3.2, 0.69], [3.5, 0.8], [3.75, 0.87], [4.27, 1.0], [4.7, 1.08], [5.0, 1.11], [5.16, 1.11], [5.24, 1.085]]];
/** The window band's rounded point and the stripe's, [d, y]: the band's foot and head, the stripe's. */
export const BAND_Y: readonly [number, number] = [1.9, 2.69];
export const STRIPE_Y: readonly [number, number] = [1.64, 1.765];
const BAND_HEAD: Pt[] = [[5.05, 1.885], [5.35, 1.975], [5.65, 2.06], [6.2, 2.2], [6.55, 2.295], [7.25, 2.44], [7.9, 2.55], [8.4, 2.61], [9.1, 2.65], [9.9, 2.68], [JOIN, BAND_Y[1]]];
const BAND_FOOT: Pt[] = [[5.05, 1.885], [JOIN, BAND_Y[0]]];
const STRIPE_HEAD: Pt[] = [[3.55, 1.475], [4.0, 1.58], [4.3, 1.642], [4.6, 1.69], [5.0, 1.735], [5.4, 1.758], [6.0, STRIPE_Y[1]], [JOIN, STRIPE_Y[1]]];
const STRIPE_FOOT: Pt[] = [[3.55, 1.47], [4.0, 1.535], [4.3, 1.57], [4.7, 1.6], [5.3, 1.627], [5.9, STRIPE_Y[0]], [JOIN, STRIPE_Y[0]]];
/** The nose's own windows in the band, [d0, d1, sill, head], their corners cut. */
const NOSE_PANES: ReadonlyArray<readonly [number, number, number, number]> = [[6.8, 7.72, 2.0, 2.36], [9.15, 10.35, 2.0, 2.56]];

const byLat = (t: readonly Pt[]) => (d: number) => placeOfLat(d, edgeAt(t, d));
const byY = (t: readonly Pt[]) => (d: number) => placeOfHeight(d, edgeAt(t, d));
const zero = () => 0;

/** A window in the band `g` inside its frame's outline. */
function pane(mat: string, w: readonly [number, number, number, number], g: number): Layer {
  const [d0, d1, y0, y1] = [w[0] + g, w[1] - g, w[2] + g, w[3] - g], r = 0.09;
  // the corners cut at 45 degrees over the last r metres; the first window's head falls toward the point with the band's
  const head = (d: number) => Math.min(y1 - Math.max(0, r - (d - d0), r - (d1 - d)), edgeAt(BAND_HEAD, d) - 0.05 - g);
  const foot = (d: number) => y0 + Math.max(0, r - (d - d0), r - (d1 - d));
  return { mat, d: [d0, d1], lo: (d) => placeOfHeight(d, head(d)), hi: (d) => placeOfHeight(d, foot(d)) };
}

/** A lamp's outline grown by g metres. */
const lamp = (mat: string, g: number, d0: number, d1: number): Layer => ({
  mat, d: [d0, d1],
  lo: (d) => placeOfLat(d, Math.max(0, edgeAt(LAMP[0], d) - g)),
  hi: (d) => placeOfLat(d, edgeAt(LAMP[1], d) + g),
});

const LAYERS: readonly Layer[] = [
  { mat: "silver", d: [TIP, 0.95], lo: zero, hi: () => 1 },
  { mat: "silver", d: [0.95, JOIN], lo: zero, hi: byY(SILVER) },
  { mat: "dark", d: [5.05, JOIN], lo: byY(BAND_HEAD), hi: byY(BAND_FOOT) },
  ...NOSE_PANES.flatMap((w) => [pane("paneRim", w, 0), pane("glass", w, 0.03)]),
  { mat: "blue", d: [3.55, JOIN], lo: byY(STRIPE_HEAD), hi: byY(STRIPE_FOOT) },
  { mat: "cabMask", d: [4.02, 7.85], lo: zero, hi: byLat(OVAL) },
  { mat: "screenGlass", d: [4.2, 6.03], lo: zero, hi: byLat(SCREEN) },
  { mat: "screenGlass", d: [5.42, 6.54], lo: byLat(SIDE_PANE[0]), hi: byLat(SIDE_PANE[1]) },
  lamp("lampRim", 0.018, 2.85, 5.24),
  lamp("lampCover", 0, 2.88, 5.21),
  lamp("lampHead", -0.035, 3.15, 4.25),
];

/** The rings: close together over the tip, and one at every bend of a paint edge. */
const STATIONS: number[] = (() => {
  const ds = [0, 0.01, 0.035, 0.08, 0.15, 0.24, 0.35, 0.47].map((e) => TIP + e).concat([...SILVER.slice(0, 6).map((p) => p[0]), 1.3, 2.45, 2.75, 3.05, 3.33, 3.65, 3.9, 6.85, 7.1, 8.2, 8.75, 9.4, 9.9]);
  for (const t of [OVAL, SCREEN, ...SIDE_PANE]) for (const p of t) ds.push(p[0]);
  for (const l of LAYERS) ds.push(l.d[0], l.d[1]);
  for (const w of NOSE_PANES) ds.push(w[0] + 0.09, w[1] - 0.09, w[0] + 0.12, w[1] - 0.12);
  ds.push(4.3, 4.6, 5.4, JOIN);
  const out: number[] = [];
  for (const d of [...new Set(ds.map(round))].sort((a, b) => a - b)) {
    // two bends a hand apart share a ring, but a layer's ends keep their own
    const own = LAYERS.some((l) => Math.abs(l.d[0] - d) < 1e-6 || Math.abs(l.d[1] - d) < 1e-6);
    if (out.length && d - out[out.length - 1]! < 0.07 && d > 0.9 && !own) continue;
    out.push(d);
  }
  return out;
})();

interface Edge { at: (d: number) => number }
/** The paint across one strip between two rings: pieces of [material, upper edge, lower edge], from the crown down. */
function strip(da: number, db: number): Array<{ mat: string; a: Edge; b: Edge }> {
  const dm = (da + db) / 2;
  let iv: Array<{ mat: string; a: Edge; b: Edge }> = [{ mat: "white", a: { at: zero }, b: { at: () => 1 } }];
  for (const l of LAYERS) {
    if (l.d[0] > da + 1e-6 || l.d[1] < db - 1e-6) continue;
    const [lo, hi] = [l.lo(dm), l.hi(dm)];
    if (hi - lo < 1e-5) continue;
    const next: Array<{ mat: string; a: Edge; b: Edge }> = [];
    let placed = false;
    for (const p of iv) {
      const [pa, pb] = [p.a.at(dm), p.b.at(dm)];
      if (pb <= lo || pa >= hi) { if (pa >= hi && !placed) { next.push({ mat: l.mat, a: { at: l.lo }, b: { at: l.hi } }); placed = true; } next.push(p); continue; }
      if (pa < lo) next.push({ mat: p.mat, a: p.a, b: { at: l.lo } });
      if (!placed) { next.push({ mat: l.mat, a: { at: l.lo }, b: { at: l.hi } }); placed = true; }
      if (pb > hi) next.push({ mat: p.mat, a: { at: l.hi }, b: p.b });
    }
    if (!placed) next.push({ mat: l.mat, a: { at: l.lo }, b: { at: l.hi } });
    iv = next;
  }
  return iv;
}

/** One painted piece between two rings: its edges' places and the ring points between them, zipped. */
function piece(da: number, db: number, a: readonly [number, number], b: readonly [number, number]): Array<[number, number]> {
  const side = (d: number, lo: number, hi: number): Array<[number, number]> => [[d, lo], ...PLACES.filter((t) => t > lo + 1e-6 && t < hi - 1e-6).map((t): [number, number] => [d, t]), [d, Math.max(lo, hi)]];
  const [L, R] = [side(da, a[0], a[1]), side(db, b[0], b[1])];
  const out: Array<[number, number]> = [];
  let [i, j] = [0, 0];
  while (i + 1 < L.length || j + 1 < R.length) {
    // the next point down on either ring, whichever comes first
    if (j + 1 >= R.length || (i + 1 < L.length && L[i + 1]![1] <= R[j + 1]![1])) { out.push(L[i]!, L[i + 1]!, R[j]!); i++; }
    else { out.push(L[i]!, R[j + 1]!, R[j]!); j++; }
  }
  return out;
}

/** The skin over the whole nose. */
function skin(m: MeshBuilder, X: (d: number) => number): void {
  const found = new Map<string, Array<[number, number]>>();
  for (let i = 0; i + 1 < STATIONS.length; i++) {
    const [da, db] = [STATIONS[i]!, STATIONS[i + 1]!];
    let [ta, tb] = [0, 0];
    for (const p of strip(da, db)) {
      const [ea, eb] = [Math.max(ta, p.b.at(da)), Math.max(tb, p.b.at(db))];
      const list = found.get(p.mat) ?? [];
      list.push(...piece(da, db, [ta, ea], [tb, eb]));
      found.set(p.mat, list);
      [ta, tb] = [ea, eb];
    }
  }
  const P = (q: readonly [number, number], s: number): Vec3 => { const [z, y] = pointAt(q[0], q[1]); return [X(q[0]), y, s * z]; };
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [a, b, c] = [P(list[i]!, s), P(list[i + 1]!, s), P(list[i + 2]!, s)];
      const n = crossOf(a, b, c);
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
      // outward: away from the nose's axis, the tip's own rings ahead
      const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      const from: Vec3 = [mid[0] - 0.3 * Math.sign(X(0) - X(1)), 1.0, 0];
      m.facets(mat, [a, b, c], dotOf(n, [mid[0] - from[0], mid[1] - from[1], mid[2] - from[2]]) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}
const crossOf = (a: Vec3, b: Vec3, c: Vec3): Vec3 => {
  const [u, v]: [Vec3, Vec3] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};
const dotOf = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------------------------------------------------------------------------
// what is laid on the skin

/** A point on the skin at (d, place), `proud` off it, on side s. */
function onSkin(X: (d: number) => number, d: number, t: number, s: number, proud: number): Vec3 {
  const [z, y] = pointAt(d, t);
  const h = 0.02;
  const [p, q] = [pointAt(d, Math.max(0, t - h)), pointAt(d, Math.min(1, t + h))];
  const [f, g] = [pointAt(Math.max(TIP + 0.01, d - h), t), pointAt(d + h, t)];
  const along: Vec3 = [X(d + h) - X(Math.max(TIP + 0.01, d - h)), g[1] - f[1], g[0] - f[0]];
  const round0: Vec3 = [0, q[1] - p[1], q[0] - p[0]];
  let n = crossOf([0, 0, 0], along, round0);
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  n = [n[0] / l, n[1] / l, n[2] / l];
  if (n[1] * (y - 1.1) + n[2] * z < 0) n = [-n[0], -n[1], -n[2]];
  return [X(d) + n[0] * proud, y + n[1] * proud, s * (z + n[2] * proud)];
}

/** Flat paint on the skin's top, triangles in [lat, d] (lat the viewer's right positive, seen from ahead: -z). */
function onTop(m: MeshBuilder, mat: string, X: (d: number) => number, tris: readonly Pt[], proud: number): void {
  const pts = tris.map(([lat, d]): Vec3 => onSkin(X, d, placeOfLat(d, Math.abs(lat)), lat > 0 ? -1 : 1, proud));
  m.facets(mat, pts, [0, 1, 0]);
}
/** Flat paint on side s of the skin, triangles in [d, y]. */
function onSide(m: MeshBuilder, mat: string, X: (d: number) => number, s: number, tris: readonly Pt[], proud: number): void {
  m.facets(mat, tris.map(([d, y]): Vec3 => onSkin(X, d, placeOfHeight(d, y), s, proud)), [0, 0, s]);
}

/** A thick line from a to b as two triangles. */
function bar(a: Pt, b: Pt, wa: number, wb = wa): Pt[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy) || 1, [nx, ny] = [-dy / l / 2, dx / l / 2];
  const [p, q, r, s]: [Pt, Pt, Pt, Pt] = [[a[0] + nx * wa, a[1] + ny * wa], [a[0] - nx * wa, a[1] - ny * wa], [b[0] - nx * wb, b[1] - ny * wb], [b[0] + nx * wb, b[1] + ny * wb]];
  return [p, q, r, p, r, s];
}

/** The characters He Xie Hao ("Harmony", the CRH trains' name) in strokes [u0, v0, u1, v1] on a unit square. */
const HEXIE: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0.46, 0.96, 0.1, 0.84], [0.02, 0.65, 0.52, 0.65], [0.28, 0.9, 0.28, 0.02], [0.27, 0.62, 0.02, 0.25], [0.3, 0.6, 0.5, 0.38], [0.62, 0.72, 0.62, 0.14], [0.62, 0.72, 0.95, 0.72], [0.95, 0.72, 0.95, 0.14], [0.62, 0.2, 0.95, 0.2]],
  [[0.08, 0.95, 0.2, 0.8], [0.02, 0.6, 0.2, 0.6], [0.2, 0.6, 0.2, 0.08], [0.2, 0.08, 0.34, 0.22], [0.44, 0.95, 0.44, 0.6], [0.44, 0.8, 0.62, 0.8], [0.42, 0.58, 0.64, 0.66], [0.74, 0.95, 0.74, 0.6], [0.74, 0.6, 0.98, 0.62], [0.74, 0.76, 0.96, 0.87], [0.7, 0.54, 0.62, 0.42], [0.48, 0.42, 0.48, 0.02], [0.48, 0.42, 0.9, 0.42], [0.9, 0.42, 0.9, 0.02], [0.48, 0.23, 0.9, 0.23], [0.48, 0.04, 0.9, 0.04]],
  [[0.25, 0.95, 0.25, 0.66], [0.25, 0.95, 0.75, 0.95], [0.75, 0.95, 0.75, 0.66], [0.25, 0.68, 0.75, 0.68], [0.04, 0.5, 0.96, 0.5], [0.36, 0.5, 0.28, 0.3], [0.28, 0.3, 0.8, 0.3], [0.8, 0.3, 0.7, 0.04], [0.7, 0.04, 0.48, 0.09]],
];
/** The name's strokes as triangles, three characters `h` tall, `pitch` apart, about u = 0, the foot at v = 0. */
export function hexie(h: number, pitch: number, stroke: number): Pt[] {
  return HEXIE.flatMap((ch, i) => ch.flatMap(([a, b, c, d]) => bar([(i - 1) * pitch + (a - 0.5) * h, b * h], [(i - 1) * pitch + (c - 0.5) * h, d * h], stroke)));
}

/** The CRH mark's bird: a hooked head and three wing feathers sweeping down from it, [u, v] metres behind its back edge (u toward the train's front) and over its foot; each feather's width at its start and end. */
const FEATHERS: ReadonlyArray<{ w: readonly [number, number]; at: readonly Pt[] }> = [
  { w: [0.055, 0.1], at: [[0.04, 0.55], [0.17, 0.585], [0.26, 0.51], [0.21, 0.39], [0.0, 0.35]] },
  { w: [0.04, 0.12], at: [[0.24, 0.57], [0.37, 0.42], [0.32, 0.25], [0.16, 0.11]] },
  { w: [0.03, 0.12], at: [[0.19, 0.635], [0.41, 0.505], [0.49, 0.29], [0.38, 0.0]] },
  { w: [0.03, 0.1], at: [[0.32, 0.63], [0.54, 0.485], [0.635, 0.27], [0.545, 0.02]] },
];
export const BIRD_W = 0.66;
export function crhBird(): Pt[] {
  return FEATHERS.flatMap(({ w, at }) => {
    const n = at.length - 1, steps = 2 * n;
    // a Catmull-Rom curve through the feather's points
    const curve = (k: number): Pt => {
      const i = Math.min(n - 1, Math.floor(k)), t = k - i;
      const [a, b, c, e] = [at[Math.max(0, i - 1)]!, at[i]!, at[i + 1]!, at[Math.min(n, i + 2)]!];
      const v = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3);
      return [v(0), v(1)];
    };
    const edge = (q: number): [Pt, Pt] => {
      const k = (q * n) / steps, p = curve(k), [f, g] = [curve(Math.max(0, k - 0.05)), curve(Math.min(n, k + 0.05))];
      const l = Math.hypot(g[0] - f[0], g[1] - f[1]) || 1, h = (w[0] + (w[1] - w[0]) * (q / steps)) / 2;
      const [nx, ny] = [(-(g[1] - f[1]) / l) * h, ((g[0] - f[0]) / l) * h];
      return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny]];
    };
    return Array.from({ length: steps }, (_, q) => { const [[a, b], [c, e]] = [edge(q), edge(q + 1)]; return [a, b, e, a, e, c]; }).flat();
  });
}

/** Where the coupler cover's seam runs, d by height. */
const SEAM: Pt[] = [[0.45, 0.8], [0.7, 0.9], [1.0, 0.95], [1.3, 0.88], [1.55, 0.86]];

function details(m: MeshBuilder, X: (d: number) => number, number: string): void {
  m.scope("coupler cover", () => {
    // the seam round it, a hairline in a darker shade, and the split down its middle
    const at = (t: number): number => { let d = 0.9; for (let i = 0; i < 4; i++) d = edgeAt(SEAM, pointAt(d, t)[1]); return d; };
    const n = 22, w = 0.011;
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const [t0, t1] = [(0.97 * i) / n, (0.97 * (i + 1)) / n], [d0, d1] = [at(t0), at(t1)];
      const q = [onSkin(X, d0 - w, t0, s, 0.007), onSkin(X, d0 + w, t0, s, 0.007), onSkin(X, d1 + w, t1, s, 0.007), onSkin(X, d1 - w, t1, s, 0.007)] as const;
      m.facets("seam", [q[0], q[1], q[2], q[0], q[2], q[3]], [0, q[0][1] - 1, q[0][2]]);
    }
    const ds = [0.035, 0.08, 0.15, 0.24, 0.35, 0.47].map((e) => TIP + e).concat([0.84]);
    for (let i = 0; i + 1 < ds.length; i++) onTop(m, "seam", X, [[-0.004, ds[i]!], [0.004, ds[i]!], [0.004, ds[i + 1]!], [-0.004, ds[i]!], [0.004, ds[i + 1]!], [-0.004, ds[i + 1]!]], 0.005);
  });
  m.scope("name", () => onTop(m, "lettering", X, hexie(0.3, 0.58, 0.036).map(([u, v]): Pt => [u, 2.24 + v + 0.18 * Math.abs(u)]), 0.012));
  m.scope("wipers", () => {
    // two arms from one pivot under the windscreen's middle, resting to the driver's left (-6068l, -2785-jox)
    const tris: Pt[] = [];
    for (const [a, b] of [[[0.04, 4.16], [0.34, 4.65]], [[0.3, 4.5], [0.48, 5.39]], [[0.2, 4.28], [0.4, 4.85]], [[0.36, 4.62], [0.44, 5.2]]] as Array<[Pt, Pt]>)
      for (let i = 0; i < 3; i++) tris.push(...bar([a[0] + ((b[0] - a[0]) * i) / 3, a[1] + ((b[1] - a[1]) * i) / 3], [a[0] + ((b[0] - a[0]) * (i + 1)) / 3, a[1] + ((b[1] - a[1]) * (i + 1)) / 3], 0.028));
    onTop(m, "black", X, tris, 0.022);
  });
  m.scope("lamps", () => {
    // the lamps behind the cover: three facets of the reflector, the dotted grey field at its outer end
    for (const s of [1, -1]) onTop(m, "lampRim", X, [[0.99, 4.62], [1.075, 4.72], [1.09, 5.14], [0.99, 4.62], [1.09, 5.14], [1.045, 5.02]].map(([l, d]): Pt => [s * l!, d!]), 0.008);
  });
  m.scope("side", () => {
    for (const s of [1, -1]) {
      const h = 0.15, w = 0.086, gap = 0.03;
      // seen from outside the +Z side reads toward the front (against d), the -Z side the other way
      onSide(m, "lettering", X, s, strokeText(number, -strokeWidth(number, w, gap) / 2, 1.27, h, w, gap, false, 0.022).map(([u, v]): Pt => [8.9 - s * u, v]), 0.008);
      const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
      onSide(m, "black", X, s, [...box(5.6, 5.95, 0.93, 0.98), ...box(6.35, 6.5, 0.88, 1.02)], 0.008);
    }
  });
}

// ---------------------------------------------------------------------------
// the skirt under the nose: a plough-like apron ahead of the bogie, the grey skirt behind it

/** The half width just inside the skin's lower edge at d, where the skirts hang from it; at the join a hair outside, over the edge of the body's own end. */
function hem(d: number): number { return pointAt(d, 0.75)[0] - (d > 9 ? -0.0015 : 0.008); }
/** The apron's section by d: [d, top, half width at the top, half width at the bottom]. */
const APRON: ReadonlyArray<readonly [number, number, number, number]> = [
  [1.1, 0.205, 0.1, 0.16], [1.14, 0.23, 0.22, 0.32], [1.23, 0.36, 0.26, 0.43], [1.36, 0.58, 0.32, 0.52], [1.65, 0.64, 0.55, 0.68], [2.1, 0.73, 0.84, 0.88], [2.65, 0.77, 1.06, 1.04], [3.2, 0.8, 1.2, 1.16], [BOGIE_GAP[0], 0.8, hem(BOGIE_GAP[0]), 1.32],
];
const APRON_Y = 0.17;
function skirts(m: MeshBuilder, X: (d: number) => number): void {
  type Section = { x: number; ring: Pt[] };
  const tube = (mat: string, secs: Section[]) => {
    const mirrored = (r: Pt[]): Pt[] => [...r, ...[...r].reverse().filter(([z]) => z > 1e-6).map(([z, y]): Pt => [-z, y])];
    for (let i = 0; i + 1 < secs.length; i++) {
      const [p, q] = [secs[i]!, secs[i + 1]!], [a, b] = [mirrored(p.ring), mirrored(q.ring)];
      const mid = (a[0]![1] + a[Math.floor(a.length / 2)]![1]) / 2;
      for (let k = 0; k < a.length; k++) {
        const l = (k + 1) % a.length;
        const P = (r: Pt[], x: number, j: number): Vec3 => [x, r[j]![1], r[j]![0]];
        for (const t of [[P(a, p.x, k), P(a, p.x, l), P(b, q.x, l)], [P(a, p.x, k), P(b, q.x, l), P(b, q.x, k)]] as Array<[Vec3, Vec3, Vec3]>) {
          let n = crossOf(t[0], t[1], t[2]);
          if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
          const c = [(t[0][1] + t[1][1] + t[2][1]) / 3 - mid, (t[0][2] + t[1][2] + t[2][2]) / 3];
          if (n[1] * c[0]! + n[2] * c[1]! < 0) n = [-n[0], -n[1], -n[2]];
          m.facets(mat, t, n);
        }
      }
    }
    for (const [s, dir] of [[secs[0]!, 1], [secs[secs.length - 1]!, -1]] as const) {
      const r = mirrored(s.ring), tris: Vec3[] = [];
      for (let k = 1; k + 1 < r.length; k++) tris.push([s.x, r[0]![1], r[0]![0]], [s.x, r[k]![1], r[k]![0]], [s.x, r[k + 1]![1], r[k + 1]![0]]);
      m.facets(mat, tris, [dir * Math.sign(X(0) - X(1)), 0, 0]);
    }
  };
  m.scope("apron", () => tube("skirtG", APRON.map(([d, y, zt, zb]): Section => ({
    x: X(d),
    // hollow between the bullet and the foot's lip in front, straight further back
    ring: [[0, y], [zt, y], [(zt + zb) / 2 - Math.max(0, 0.09 - 0.05 * (d - 1)) * (d > 1 ? 1 : 0), APRON_Y + (y - APRON_Y) * 0.45], [zb, APRON_Y + 0.02], [zb, APRON_Y], [0, APRON_Y]],
  }))));
  const { A, B } = BODY;
  // a little inside the body's own skirt, whose end cap closes the join
  const rear = (d: number): Section => ({ x: X(d), ring: [[0, A + 0.02], [hem(d), A + 0.02], [hem(d) * (0.9 / 0.97), B + 0.004], [0, B + 0.004]] });
  m.scope("skirt", () => tube("skirtG", [rear(BOGIE_GAP[1]), { x: X(JOIN + 0.02), ring: rear(JOIN - 1e-6).ring }]));
  // the skirt's upper half runs on over the bogie
  m.scope("valance", () => {
    for (const s of [1, -1]) valance(m, X, s, [BOGIE_GAP[0] - 0.01, BOGIE_GAP[1] + 0.01], hem, 3);
  });
}

/** The foot of the skirt's upper half over a bogie, which hides the bogie frame's top. */
const VALANCE_Y = 0.53;
/** The skirt's upper half over a bogie's opening [d0, d1] on side s, `top(d)` its half width at the hem: a plate whose ends slant down to the skirts' foot. */
export function valance(m: MeshBuilder, X: (d: number) => number, s: number, [d0, d1]: readonly [number, number], top: (d: number) => number, steps = 1): void {
  const T = 0.04, RAKE = 0.36, y1 = BODY.A + 0.02;
  const inner = Array.from({ length: steps + 1 }, (_, i) => d0 + RAKE + ((d1 - d0 - 2 * RAKE) * i) / steps);
  const at = [d0, ...inner, d1].map((d) => {
    const y = d === d0 || d === d1 ? BODY.B + 0.004 : VALANCE_Y;
    return { d, y, top: top(d), foot: top(d) * (1 - (0.07 * (BODY.A - y)) / (BODY.A - BODY.B)) };
  });
  const P = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, dir: Vec3) => m.facets("skirtG", [p, q, r, p, r, t], dir);
  for (let i = 0; i + 1 < at.length; i++) {
    const [p, q] = [at[i]!, at[i + 1]!];
    quad(P(p.d, p.y, p.foot), P(q.d, q.y, q.foot), P(q.d, y1, q.top), P(p.d, y1, p.top), [0, 0, s]);
    quad(P(p.d, p.y, p.foot - T), P(q.d, q.y, q.foot - T), P(q.d, y1, q.top - T), P(p.d, y1, p.top - T), [0, 0, -s]);
    quad(P(p.d, p.y, p.foot), P(q.d, q.y, q.foot), P(q.d, q.y, q.foot - T), P(p.d, p.y, p.foot - T), [0, -1, 0]);
  }
}

/** Draws the nose, its tip at X(TIP). */
export function drawCrh380aNose(m: MeshBuilder, X: (d: number) => number, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    details(m, X, number);
    skirts(m, X);
  });
}
