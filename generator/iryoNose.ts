// The Frecciarossa 1000's long nose as one painted surface (Iryo's S-109, esIryoS109.ts),
// from the coupler cap to behind the cab door, measured from the photographs in
// assets/iryo-s109/ (docs/models/recognisable-trains.md, "iryo-s109").
//
// The surface is lofted through upright sections along the car: a superellipse round
// each section's widest height, drawn into the body's own section toward the join, so
// the roof, the windscreen and the hood are one curve and nothing stands over the
// glass. Over the leading bogie the sections open into a bay behind the skirt box.
// The paint is a list of regions, each bounded by functions of the place on the skin
// (d behind the tip, the half width z, the height y): every facet is cut along those
// bounds, so an edge runs exactly where its table puts it and lies in the skin itself.
// d is metres behind the tip, y metres over the rail. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { halfSlice, type SliceBody } from "./sliceBody.ts";

type Tab = readonly Pt[];

/** The value of a [d, v] table at d, straight between its points, held past its ends. */
export function tabAt(t: Tab, d: number): number {
  if (d <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (d <= t[i]![0]) return t[i - 1]![1] + ((d - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
}

/** Where things stand on the nose, metres behind the tip and over the rail. */
export const IRYO = {
  /** The nose surface's back, behind the cab door. */
  join: 9.35,
  /** The coupler cap's seam, the seam behind the front section, the skirt box and its bay. */
  cap: 1.0, seam: 3.72, box: [3.74, 8.2] as const, bay: 3.3,
  /** The round lamp at the foot of the windscreen, on the hood. */
  lamp: 1.93,
  /** The windscreen's glass and the black surround's back at the centre line. */
  glass: [2.42, 4.15] as const, mask: 4.5,
  cabDoor: [8.27, 9.25] as const,
} as const;

// ---------------------------------------------------------------------------
// the shape: half width, top, bottom, the widest height and the two powers by d

const HALF: Tab = [[0, 0], [0.03, 0.45], [0.1, 0.68], [0.2, 0.82], [0.35, 0.94], [0.55, 1.03], [0.78, 1.1], [1, 1.15], [1.6, 1.24], [2.25, 1.31], [3, 1.37], [3.72, 1.41], [4.6, 1.44], [5.9, 1.46]];
/** The centre line's top: one convex line from the cap through hood, glass and brow to the roof. */
export const TOP: Tab = [[0, 0.82], [0.03, 1.08], [0.1, 1.25], [0.2, 1.39], [0.35, 1.53], [0.55, 1.68], [0.78, 1.83], [1, 1.95], [1.3, 2.11], [1.6, 2.27], [1.9, 2.43], [2.25, 2.61], [2.6, 2.79], [3, 2.99], [3.4, 3.18], [3.72, 3.32], [4.15, 3.5], [4.6, 3.67], [5, 3.8], [5.45, 3.92], [5.9, 4], [6.4, 4.045], [6.9, 4.07], [7.6, 4.08]];
const BOTTOM: Tab = [[0, 0.82], [0.03, 0.6], [0.1, 0.47], [0.2, 0.39], [0.35, 0.32], [0.55, 0.27], [0.78, 0.25], [1, 0.25], [1.9, 0.28], [2.6, 0.37], [3, 0.45], [3.4, 0.55], [3.72, 0.63]];
const WIDEST: Tab = [[0, 0.82], [0.35, 0.95], [1, 1.05], [2, 1.2], [3.72, 1.4], [6, 1.45]];
const POWER_UP: Tab = [[0, 2.4], [1, 2.5], [2.5, 2.4], [3.7, 2.5], [5, 2.8]];
const POWER_DOWN: Tab = [[0, 2.4], [0.5, 2.8], [1, 3.2], [3.72, 4]];
/** The skirt's lower edge over the leading bogie, notched up over the first wheel. */
const LIP: Tab = [[3.3, 0.66], [3.72, 0.67], [3.74, 0.66], [4.42, 0.66], [4.6, 0.8], [4.78, 0.8], [4.96, 0.66], [8.2, 0.6]];

/** The stations the skin is lofted through; a close pair makes a wall or a seam. */
const STATIONS = [0, 0.03, 0.1, 0.2, 0.35, 0.55, 0.78, 0.985, 1.012, 1.3, 1.6, 1.9, 2.25, 2.6, 2.95, 3.3, 3.302, 3.5, 3.715, 3.74, 4.08, 4.42, 4.6, 4.78, 4.96, 5.45, 5.9, 6.4, 6.9, 7.5, 8.2, 8.202, 9.35];
/** Points a half section has: from the bottom's middle up to the widest height, along the side, round the roof. */
const [LOW, SIDE] = [6, 5];

const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** The half sections [z, y] by station, bottom's middle to crown; the last is the body's own slice at its front end. */
export function sections(b: SliceBody): Pt[][] {
  const h = halfSlice(b, 0), arc = b.arc;
  const [bot, foot, top, belly] = [h[0]!, h[1]!, h[2]!, h[3]!];
  const mid = (p: Pt, q: Pt, t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const shoulder = h[h.length - 1 - arc]!;
  const low: Pt[] = [bot, mid(bot, foot, 0.5), foot, mid(foot, top, 0.5), top, mid(top, belly, 0.5)];
  const upper: Pt[] = [belly];
  for (let i = 1; i <= SIDE; i++) upper.push(mid(belly, shoulder, i / SIDE));
  for (let i = 0; i < arc; i++) upper.push(h[h.length - arc + i]!);
  const n = upper.length - 1;
  return STATIONS.map((d) => {
    const [a, yt, yb, yc, nu, nd] = [tabAt(HALF, d), tabAt(TOP, d), tabAt(BOTTOM, d), tabAt(WIDEST, d), tabAt(POWER_UP, d), tabAt(POWER_DOWN, d)];
    const s = smooth((d - 4.3) / 3.7);
    // upward from the widest height: points spread evenly round the superellipse, drawn into the body's own
    const up = upper.map((q, i): Pt => {
      const t = ((i / n) * Math.PI) / 2;
      const p: Pt = [i === n ? 0 : a * Math.pow(Math.cos(t), 2 / nu), yc + (yt - yc) * Math.pow(Math.sin(t), 2 / nu)];
      return mid(p, q, s);
    });
    const w = up[0]!;
    if (d > 8.201) return [...low, ...up];
    if (d > 3.301) {
      // the bay over the bogie: its ceiling, inner wall and the skirt's lip; from the seam back the skirt box stands proud
      const lip = tabAt(LIP, d), box = d > 3.73;
      const skirt: Pt[] = box ? [[w[0] - 0.03, lip], [w[0] + 0.02, 1.14], [w[0] - 0.035, 1.23]] : [lip, 0.88, 1.12].map((y): Pt => [w[0] * Math.pow(1 - Math.pow((yc - y) / (yc - yb), nd), 1 / nd), y]);
      const inner = skirt[0]![0] - (box ? 0.09 : 0.05);
      return [[0, 1.12], [inner - 0.01, 1.12], [inner, lip], ...skirt, ...up];
    }
    const down = Array.from({ length: LOW }, (_, i): Pt => {
      const t = ((1 - i / LOW) * Math.PI) / 2;
      return [i === 0 ? 0 : a * Math.pow(Math.cos(t), 2 / nd), yc - (yc - yb) * Math.pow(Math.sin(t), 2 / nd)];
    });
    return [...down, ...up];
  });
}

// ---------------------------------------------------------------------------
// the paint's edges on the flanks, by d

/** The broad silver line's head and foot: round the cap, up along the lamps and over the black band to the body's line. */
export const LINE_HEAD: Tab = [[0, 1.29], [0.43, 1.33], [0.61, 1.39], [0.96, 1.5], [1.33, 1.67], [1.7, 1.78], [2.08, 1.87], [2.46, 1.99], [2.86, 2.12], [3.26, 2.26], [3.66, 2.41], [4.08, 2.57], [4.72, 2.75], [5.16, 2.9], [5.6, 3.04], [6.06, 3.15], [6.52, 3.25], [7, 3.31], [7.48, 3.34], [8.3, 3.36]];
/** The thin line's foot under the black band (the broad line's own foot ahead of the band's point). */
const LINE_FOOT: Tab = [[0, 1.08], [0.43, 1.14], [0.61, 1.2], [0.96, 1.31], [1.33, 1.42], [1.7, 1.52], [2.08, 1.61], [2.46, 1.72], [2.86, 1.84], [3.26, 1.94], [3.66, 2.05], [4.08, 2.18], [4.72, 2.33], [5.16, 2.42], [5.6, 2.5], [6.06, 2.56], [6.52, 2.59], [7, 2.58], [7.48, 2.52], [7.98, 2.41], [8.48, 2.27], [9, 2.12], [9.35, 2.03]];
/** The black band's head; its foot runs 0.06 m over the thin line's. */
const BLACK_HEAD: Tab = [[1.5, 1.48], [2.08, 1.73], [2.46, 1.84], [2.86, 1.97], [3.26, 2.11], [3.66, 2.25], [4.08, 2.39], [4.72, 2.56], [5.16, 2.68], [5.6, 2.79], [6.06, 2.9], [6.52, 2.99], [7, 3.05], [7.48, 3.07], [9.35, 3.07]];
/** The silver lower body's head: from the cap round the whole nose, arching up over the skirt box. */
export const SILVER_HEAD: Tab = [[0, 0.82], [0.43, 0.86], [0.96, 0.95], [1.7, 1.1], [2.46, 1.26], [3.26, 1.42], [3.66, 1.52], [4.08, 1.58], [4.72, 1.65], [5.16, 1.7], [6.06, 1.74], [6.52, 1.72], [7, 1.66], [7.48, 1.57], [8, 1.49], [8.5, 1.45]];
/** The black surround's lower edge on the flank, up to its rear corner. */
const MASK_FOOT: Tab = [[2.2, 2.4], [2.86, 2.54], [3.26, 2.65], [3.66, 2.77], [4.08, 2.91], [4.5, 3.1], [4.72, 3.3], [4.9, 3.6]];

/** A place on the skin: d, the half width z (>= 0) and y. */
type Q = Vec3;
type Bound = (q: Q) => number;
interface Region { mat: string; d: readonly [number, number]; in: Bound[] }

/** The bounds of a convex polygon in (d, y), counter-clockwise as listed when d runs right and y up. */
const poly = (pts: readonly Pt[]): Bound[] => pts.map((a, i): Bound => {
  const e = pts[(i + 1) % pts.length]!;
  const l = Math.hypot(e[0] - a[0], e[1] - a[1]);
  return (q) => ((e[0] - a[0]) * (q[2] - a[1]) - (e[1] - a[1]) * (q[0] - a[0])) / l;
});
const region = (mat: string, d0: number, d1: number, ...bounds: Bound[]): Region => ({ mat, d: [d0, d1], in: [...bounds, (q) => q[0] - d0, (q) => d1 - q[0]] });
const outline = (mat: string, pts: readonly Pt[]): Region => ({ mat, d: [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))], in: poly(pts) });
/** A hairline along a (d, y) line. */
const hair = (a: Pt, e: Pt, w = 0.016): Region => {
  const l = Math.hypot(e[0] - a[0], e[1] - a[1]), n: Pt = [(-(e[1] - a[1]) / l) * (w / 2), ((e[0] - a[0]) / l) * (w / 2)];
  return outline("seam", [[a[0] - n[0], a[1] - n[1]], [e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]);
};

/** The headlamp unit on the hood's shoulder: a swept dark pane standing on the silver line, its rear end cut slanting. */
const lampUnit = (g: number): Bound[] => [
  (q) => q[2] - tabAt(LINE_HEAD, q[0]) - 0.02 + g,
  (q) => tabAt([[1.05, 1.61], [1.3, 1.81], [1.7, 1.99], [2.1, 2.16], [2.75, 2.42]], q[0]) + g - q[2],
  (q) => 2.98 + g - q[0] - (q[2] - 2.1) * 0.75,
  (q) => q[0] - 1.1 + g,
];

/** The regions, later ones over earlier ones, on a red skin. */
const REGIONS: Region[] = [
  region("silver", -1, 99, (q) => tabAt(SILVER_HEAD, q[0]) - q[2]),
  region("line", -1, 99, (q) => tabAt(LINE_HEAD, q[0]) - q[2], (q) => q[2] - tabAt(LINE_FOOT, q[0])),
  region("black", 1.5, 99, (q) => tabAt(BLACK_HEAD, q[0]) - q[2], (q) => q[2] - tabAt(LINE_FOOT, q[0]) - Math.min(0.06, (q[0] - 1.5) * 0.12)),
  // the black surround: a tongue on the hood round the lamp, widening to the flanks, its back across the brow
  region("cabMask", 1.7, 5, (q) => q[0] - 1.92 - 0.5 * q[1] * q[1], (q) => q[2] - tabAt(MASK_FOOT, q[0]), (q) => IRYO.mask + 0.28 * q[1] * q[1] - q[0]),
  region("screenFrame", IRYO.glass[0] - 0.05, IRYO.glass[1] + 0.04, (q) => 0.63 + (q[0] - 2.4) * 0.1 - q[1]),
  region("screenLine", IRYO.glass[0] - 0.05, IRYO.glass[0], (q) => 0.63 - q[1]),
  region("screenGlass", IRYO.glass[0], IRYO.glass[1], (q) => 0.59 + (q[0] - 2.4) * 0.1 - q[1]),
  // the headlamp unit: its rim, the smoked cover, the paler lens at its rear
  region("lampRim", 1, 3.1, ...lampUnit(0.03)),
  region("lampCover", 1, 3.1, ...lampUnit(-0.02)),
  region("lampLens", 2.12, 3.1, ...lampUnit(-0.05)),
  // the marker lamps in the cap's red band
  region("lampSlit", 0.02, 0.72, (q) => q[2] - 0.935, (q) => 1.115 - Math.max(0, 0.72 - q[1]) * 0.35 - q[2], (q) => q[1] - 0.4),
  // seams: the cap's two halves, its rim, the front section's back, the slanting joint, the skirt box's front
  region("seam", -1, IRYO.cap, (q) => 0.007 - q[1]),
  region("seam", 0.985, 1.012),
  hair([2.72, 2.52], [3.15, 2.32]), hair([3.15, 2.32], [3.42, 2.08]), hair([3.42, 2.08], [3.727, 1.52]),
  // the same seams where they cross the silver
  region("seamG", -1, IRYO.cap, (q) => 0.007 - q[1], (q) => tabAt(SILVER_HEAD, q[0]) - q[2]),
  region("seamG", 0.985, 1.012, (q) => tabAt(SILVER_HEAD, q[0]) - q[2]),
  region("seamG", 3.715, 3.74, (q) => 1.52 - q[2]),
  hair([3.73, 1.45], [7.25, 3.05], 0.022),
  // the cab side window, leaning forward
  outline("cabFrame", [[5.44, 2.76], [6.2, 2.79], [6.1, 3.45], [5.32, 3.47]]),
  outline("cabGlass", [[5.53, 2.84], [6.11, 2.86], [6.02, 3.38], [5.42, 3.4]]),
  // the cab door's joints and the two grab rails' slots beside it
  region("seam", 8.265, 8.285, (q) => q[2] - 1.32, (q) => 3.42 - q[2]),
  region("seam", 9.235, 9.255, (q) => q[2] - 1.32, (q) => 3.42 - q[2]),
  region("rail", 8.17, 8.215, (q) => q[2] - 1.35, (q) => 3.02 - q[2]),
  region("rail", 9.29, 9.33, (q) => q[2] - 1.35, (q) => 2.95 - q[2]),
  // the dark roof behind the cab
  region("roofD", 8.95, 99, (q) => 0.95 - q[1], (q) => q[2] - 3.4),
];
/** The flags over the cab door: Europe's to the reader's left of Spain's on both sides. */
const flags = (sd: number): Region[] => {
  const y = (lo: number, hi: number): Bound[] => [(q) => q[2] - lo, (q) => hi - q[2]];
  const [eu, es] = sd > 0 ? [8.85, 8.4] : [8.4, 8.85];
  return [region("flagBlue", eu, eu + 0.42, ...y(3.6, 3.82)), region("flagRed", es, es + 0.42, ...y(3.6, 3.82)), region("flagGold", es, es + 0.42, ...y(3.655, 3.765))];
};

/** Splits a convex polygon where `f` changes sign: the part inside (f >= 0) and the part outside, null when nothing is. */
function split(p: Q[], f: Bound): { inside: Q[]; outside: Q[] } {
  const v = p.map(f), eps = 1e-5;
  if (v.every((x) => x >= -eps)) return { inside: p, outside: [] };
  if (v.every((x) => x <= eps)) return { inside: [], outside: p };
  const [inside, outside]: [Q[], Q[]] = [[], []];
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length;
    const [a, e, fa, fe] = [p[i]!, p[j]!, v[i]!, v[j]!];
    if (fa >= 0) inside.push(a); else outside.push(a);
    if (fa >= 0 !== fe >= 0) {
      // the crossing, found on the edge itself so that both facets beside it agree
      let [lo, hi] = [0, 1];
      for (let k = 0; k < 18; k++) {
        const t = (lo + hi) / 2;
        const x = f([a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, a[2] + (e[2] - a[2]) * t]);
        if (x >= 0 === fa >= 0) lo = t; else hi = t;
      }
      const t = (lo + hi) / 2, c: Q = [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, a[2] + (e[2] - a[2]) * t];
      inside.push(c);
      outside.push(c);
    }
  }
  return { inside, outside };
}
const area = (p: Q[]): number => {
  let [x, y, z] = [0, 0, 0];
  for (let i = 1; i + 1 < p.length; i++) {
    const [a, b, c] = [p[0]!, p[i]!, p[i + 1]!];
    const [u, w] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    x += u[1]! * w[2]! - u[2]! * w[1]!; y += u[2]! * w[0]! - u[0]! * w[2]!; z += u[0]! * w[1]! - u[1]! * w[0]!;
  }
  return Math.hypot(x, y, z) / 2;
};

/** A facet painted: its pieces with their paint. */
function painted(tri: Q[], base: string, regions: readonly Region[]): Array<{ mat: string; p: Q[] }> {
  let out: Array<{ mat: string; p: Q[] }> = [{ mat: base, p: tri }];
  const [d0, d1] = [Math.min(tri[0]![0], tri[1]![0], tri[2]![0]), Math.max(tri[0]![0], tri[1]![0], tri[2]![0])];
  for (const r of regions) {
    if (d1 <= r.d[0] || d0 >= r.d[1]) continue;
    // a facet the region does not reach stays whole
    let rest: Q[] = tri;
    for (const f of r.in) if (rest.length) rest = split(rest, f).inside;
    if (rest.length < 3 || area(rest) < 1e-6) continue;
    const next: Array<{ mat: string; p: Q[] }> = [];
    for (const piece of out) {
      if (piece.mat === r.mat) { next.push(piece); continue; }
      let core: Q[] = piece.p;
      const off: Array<{ mat: string; p: Q[] }> = [];
      for (const f of r.in) {
        if (!core.length) break;
        const s = split(core, f);
        if (s.outside.length >= 3) off.push({ mat: piece.mat, p: s.outside });
        core = s.inside;
      }
      if (core.length >= 3) next.push(...off, { mat: r.mat, p: core });
      else next.push(piece);
    }
    out = next;
  }
  return out;
}

/** The nose drawn on a car: `at(d)` the model x of a distance behind the tip, `b` the body it joins. */
export interface NoseSkin {
  at: (d: number) => number;
  st: readonly number[];
  sec: Pt[][];
}
export const noseSkin = (at: (d: number) => number, b: SliceBody): NoseSkin => ({ at, st: STATIONS, sec: sections(b) });

/** Draws the painted skin on both sides. */
export function drawIryoSkin(m: MeshBuilder, k: NoseSkin): void {
  for (const sd of [1, -1])
    m.scope(sd > 0 ? "right" : "left", () => {
      const regions = [...REGIONS, ...flags(sd)];
      // the pieces by paint, in the order they are first met
      const byMat = new Map<string, Array<{ p: Vec3[]; n: Vec3 }>>();
      for (let i = 0; i + 1 < k.st.length; i++)
        for (let j = 0; j + 1 < k.sec[i]!.length; j++) {
          const [da, db] = [k.st[i]!, k.st[i + 1]!];
          const P = (d: number, q: Pt): Q => [d, q[0], q[1]];
          const [a, b, c, e] = [P(da, k.sec[i]![j]!), P(db, k.sec[i + 1]![j]!), P(db, k.sec[i + 1]![j + 1]!), P(da, k.sec[i]![j + 1]!)];
          // inside the bay and under the body: dark, unpainted
          const under = (da >= 3.3 && j < 2) || (db - da < 0.005 && j < LOW - 1) || (da > 8.2 && j < 2);
          for (const t of [[a, b, c], [a, c, e]]) {
            if (area(t) < 1e-7) continue;
            // (d back) x (up) points inward all along the skin
            const [u, w] = [[t[1]![0] - t[0]![0], t[1]![1] - t[0]![1], t[1]![2] - t[0]![2]], [t[2]![0] - t[0]![0], t[2]![1] - t[0]![1], t[2]![2] - t[0]![2]]];
            const n: Vec3 = [(u[1]! * w[2]! - u[2]! * w[1]!), (u[2]! * w[0]! - u[0]! * w[2]!), (u[0]! * w[1]! - u[1]! * w[0]!)];
            // (d, z, y) to the model's (x, y, z): x falls as d grows
            const normal: Vec3 = [n[0], -n[2], -sd * n[1]];
            for (const piece of under ? [{ mat: "under", p: t }] : painted(t, "red", regions)) {
              if (area(piece.p) < 1e-7) continue;
              const list = byMat.get(piece.mat) ?? [];
              if (!byMat.has(piece.mat)) byMat.set(piece.mat, list);
              list.push({ p: piece.p.map((q): Vec3 => [k.at(q[0]), q[2], sd * q[1]]), n: normal });
            }
          }
        }
      for (const [mat, list] of byMat)
        m.scope(mat, () => { for (const { p, n } of list) m.facets(mat, p.slice(1, -1).flatMap((q, i) => [p[0]!, q, p[i + 2]!]), n); });
    });
}

/** The skin's point at (d, y) on side `sd`, and at (d, z) on its upper face: found on the drawn facets' own edges. */
function lerpSection(k: NoseSkin, d: number, pick: (s: Pt[]) => Pt): Pt {
  let i = 0;
  while (i + 2 < k.st.length && k.st[i + 1]! < d) i++;
  const t = (d - k.st[i]!) / (k.st[i + 1]! - k.st[i]!), [p, q] = [pick(k.sec[i]!), pick(k.sec[i + 1]!)];
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}
export function flankPoint(k: NoseSkin, d: number, y: number): Pt {
  return lerpSection(k, d, (s) => {
    for (let j = LOW; j + 1 < s.length; j++) if (y <= s[j + 1]![1]) return [s[j]![0] + ((y - s[j]![1]) / (s[j + 1]![1] - s[j]![1])) * (s[j + 1]![0] - s[j]![0]), y];
    return s[s.length - 1]!;
  });
}
export function hoodPoint(k: NoseSkin, d: number, z: number): Pt {
  return lerpSection(k, d, (s) => {
    for (let j = s.length - 2; j >= LOW; j--) if (z <= s[j]![0]) return [z, s[j + 1]![1] + ((z - s[j + 1]![0]) / (s[j]![0] - s[j + 1]![0])) * (s[j]![1] - s[j + 1]![1])];
    return s[LOW]!;
  });
}

// ---------------------------------------------------------------------------
// the wordmark

/** The "iryo" wordmark as convex quads in units of its x-height (u right, v up from the base line), its width `IRYO_WIDTH`. */
export const IRYO_WIDTH = 3.3;
export function iryoWord(): Pt[][] {
  const w = 0.3, out: Pt[][] = [];
  const stroke = (a: Pt, b: Pt, t = w) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
    out.push([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]);
  };
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const [s, e] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n].map((a) => (a * Math.PI) / 180) as [number, number];
      const at = (q: number, a: number): Pt => [cx + q * Math.cos(a), cy + q * Math.sin(a)];
      out.push([at(r - w / 2, s), at(r + w / 2, s), at(r + w / 2, e), at(r - w / 2, e)]);
    }
  };
  // i with its round dot
  stroke([0.16, 0], [0.16, 1]);
  out.push(Array.from({ length: 8 }, (_, i): Pt => [0.16 + 0.165 * Math.cos((Math.PI * (i + 0.5)) / 4), 1.3 + 0.165 * Math.sin((Math.PI * (i + 0.5)) / 4)]));
  // r, its arm curving over
  stroke([0.62, 0], [0.62, 1]);
  arc(1.0, 0.5, 0.375, 78, 142, 3);
  // y, its tail running down under the line
  stroke([1.3, 1], [1.78, 0.1]);
  out.push([[1.5, -0.62], [1.74, -0.62], [2.29, 1], [2.03, 1]]);
  // o
  arc(2.8, 0.5, 0.375, 0, 360, 14);
  return out;
}
