// The Airbus A380-800 (docs/models/aircraft.md), drawn from Julien Scavini's dimensioned
// three-view and photographs of the liveries (assets/airbus-a380/SOURCES.md).
//
// `d` is metres behind the nose, y above the ground, x across. The three-view (3840 px
// wide) was measured at 23.37 px/m along the side and 23.85 px/m across, the scales that
// give the 74.30 m, 78.86 m box the game knows the model by (the real aircraft: 72.72 m,
// 79.75 m, 24.09 m; the fin above the crown is 6% lower than drawn to keep the 23.50 m):
//   fuselage 8.46 m deep (2.16 to 10.62) and 7.2 m wide, widest at y 5.5; the crown full
//   height only 13.5 m behind the nose, 6.6 at the windscreen's foot (d 1.75), 8.58 at
//   d 4; the nose tip at y 4.62; the keel rises from d 48.5 to 7.2 at the tail (d 73.1);
//   windows 0.65 m apart at y 5.93 (main deck) and 8.77 (upper deck);
//   doors 1.3 x 2.1 m: main deck d 6.5, 16.9, 33.9, 46.4, 55.6, upper deck 21.6, 41.7, 51.0;
//   wing leading edge d 22.6 at x 5.3 and 47.9 at x 37.5, trailing edge kinked at x 14,
//   its lower side bent from y 2.7 at the root to 4.5 at x 9.8 and 6.8 at the tip;
//   engines x 15.65 and 25.85, intakes d 25.4 and 33.3, 3.5 m across; fin 13.3 m long at
//   its root, leading edge from d 55.9 to 70.5; tailplane d 60 to 74.3, 30.3 m across;
//   nose wheels d 5.3, wing gear d 34.65 and 36.43 at x 6.35, body gear d 37.16, 38.77
//   and 40.37 at x 2.6: 22 wheels.
//
// The fuselage, the belly fairing and the fin are painted by cutting their faces along the
// exact edges of the livery's fields in (d, y), so a field runs on from the one to the other.
//
// Axes as before: nose at +Z, +Y up, wheels on y = 0, port is +X.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { PALETTE, curve, fanTris, lerp, ovalOutline, rod, unit, type P2 } from "./airframeShapes.ts";
import { airLod, type AirEngine, type AirFin } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";

const NOSE_Z = 36.3;
const TOP = 23.5;
const HALF_SPAN = 39.43;
/** The model point of (d, y, x). */
const at = (d: number, y: number, x: number): Vec3 => [x, y, NOSE_Z - d];

type Knots = Array<[number, number]>;
/** The polyline through the knots, extended flat. */
function line(k: ReadonlyArray<readonly [number, number]>, t: number): number {
  if (t <= k[0]![0]) return k[0]![1];
  for (let i = 0; i + 1 < k.length; i++) if (t <= k[i + 1]![0]) return lerp(k[i]![1], k[i + 1]![1], (t - k[i]![0]) / (k[i + 1]![0] - k[i]![0]));
  return k[k.length - 1]![1];
}

// --- exact paint: faces cut along the fields' edges ---------------------------------------------

/** A half space of (d, y, |x|): a d + b y + c |x| >= e. */
type Half = readonly [a: number, b: number, c: number, e: number];
interface Region { mat: string; d0: number; d1: number; halves: Half[] }
type Poly = Vec3[]; // points in (d, y, |x|)

/** The half plane left of p -> q in (d, y). */
const edge = (p: P2, q: P2): Half => {
  const [a, b] = [p[1] - q[1], q[0] - p[0]];
  return [a, b, 0, a * p[0] + b * p[1]];
};

/** A convex outline in (d, y), either way round, as a field; `more` cuts it further. */
function area(mat: string, pts: P2[], more: Half[] = []): Region {
  const turn = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const o = turn > 0 ? pts : [...pts].reverse();
  return { mat, d0: Math.min(...pts.map((p) => p[0])), d1: Math.max(...pts.map((p) => p[0])), halves: [...o.map((p, i) => edge(p, o[(i + 1) % o.length]!)), ...more] };
}

/** The field between two polylines over d, `up` above `low`. */
function band(mat: string, up: Knots, low: Knots): Region[] {
  const d0 = Math.max(up[0]![0], low[0]![0]);
  const d1 = Math.min(up[up.length - 1]![0], low[low.length - 1]![0]);
  const ds = [...new Set([d0, d1, ...up.map((k) => k[0]), ...low.map((k) => k[0])])].filter((d) => d >= d0 && d <= d1).sort((a, b) => a - b);
  return ds.slice(1).map((b, i) => {
    const a = ds[i]!;
    const q: P2[] = [[a, line(low, a)], [b, line(low, b)], [b, line(up, b)], [a, line(up, a)]];
    return area(mat, q.filter((p, k) => Math.hypot(p[0] - q[(k + 3) % 4]![0], p[1] - q[(k + 3) % 4]![1]) > 1e-6));
  });
}

function cut(poly: Poly, [a, b, c, e]: Half): [Poly, Poly] {
  const v = poly.map((p) => { const s = a * p[0] + b * p[1] + c * p[2] - e; return Math.abs(s) < 1e-7 ? 0 : s; });
  if (v.every((s) => s >= 0)) return [poly, []];
  if (v.every((s) => s <= 0)) return [[], poly];
  const inside: Poly = [];
  const outside: Poly = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    const [p, q] = [poly[i]!, poly[j]!];
    if (v[i]! >= 0) inside.push(p);
    if (v[i]! <= 0) outside.push(p);
    if (v[i]! * v[j]! < 0) {
      const t = v[i]! / (v[i]! - v[j]!);
      const w: Vec3 = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
      inside.push(w);
      outside.push(w);
    }
  }
  return [inside, outside];
}

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Four corners as one face when they lie within a centimetre of a plane, else as two. */
function flat4(a: Vec3, b: Vec3, c: Vec3, e: Vec3): Poly[] {
  const n = cross(minus(b, a), minus(c, a));
  const l = Math.hypot(...n);
  return l > 1e-9 && Math.abs(dot(minus(e, a), n)) / l < 0.01 ? [[a, b, c, e]] : [[a, b, c], [a, c, e]];
}

const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6;
/** Two pieces of one face that share an edge as one, if that is convex. */
function joined(p: Poly, q: Poly): Poly | null {
  for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
    if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
    const ring = [...p.slice(i + 1), ...p.slice(0, i + 1), ...Array.from({ length: q.length - 2 }, (_, k) => q[(j + 2 + k) % q.length]!)];
    const turns = ring.map((b, k) => cross(minus(b, ring[(k + ring.length - 1) % ring.length]!), minus(ring[(k + 1) % ring.length]!, b)));
    const n = unit(turns.reduce((s, c): Vec3 => [s[0] + c[0], s[1] + c[1], s[2] + c[2]], [0, 0, 0] as Vec3));
    if (turns.some((c) => dot(c, n) < -1e-6)) return null;
    // a corner on a straight edge goes
    const kept = ring.filter((b, k) => dot(turns[k]!, n) > 1e-6 * (1 + Math.hypot(...minus(b, ring[(k + 1) % ring.length]!))));
    return kept.length >= 3 ? kept : null;
  }
  return null;
}
/** The pieces of one face in one paint, joined where they can be. */
function mended(pieces: Poly[]): Poly[] {
  const out = [...pieces];
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const one = joined(out[i]!, out[j]!);
    if (!one) continue;
    out.splice(j, 1);
    out[i] = one;
    i = -1;
    break;
  }
  return out;
}

/** Draws polygons given in (d, y, |x|) on both sides, each piece in the first field that holds it, else in `base`; `out` is roughly outward. */
function paint(m: MeshBuilder, regions: readonly Region[], base: string, polys: readonly Poly[], out: (c: Vec3) => Vec3): void {
  const flat = new Map<string, [Vec3[], Vec3][]>();
  const emit = (mat: string, p: Poly, o: Vec3): void => {
    if (!flat.has(mat)) flat.set(mat, []);
    flat.get(mat)!.push([p, o]);
  };
  for (const poly of polys) {
    if (poly.length < 3) continue;
    const c = [0, 1, 2].map((k) => poly.reduce((s, p) => s + p[k]!, 0) / poly.length) as Vec3;
    const o = out(c);
    const [lo, hi] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0]))];
    let rest: Poly[] = [poly];
    const found = new Map<string, Poly[]>();
    const hold = (mat: string, p: Poly): void => { found.set(mat, [...(found.get(mat) ?? []), p]); };
    for (const r of regions) {
      if (r.d1 <= lo || r.d0 >= hi) continue;
      const next: Poly[] = [];
      for (const piece of rest) {
        let held = piece;
        const left: Poly[] = [];
        for (const h of r.halves) {
          const [i, x] = cut(held, h);
          if (x.length >= 3) left.push(x);
          held = i;
          if (held.length < 3) break;
        }
        if (held.length < 3) next.push(piece);
        else { hold(r.mat, held); next.push(...left); }
      }
      rest = next;
    }
    for (const p of rest) hold(base, p);
    for (const [mat, list] of found) for (const p of mended(list)) emit(mat, p, o);
  }
  for (const [mat, list] of flat) {
    for (const [p, o] of list) for (const side of [1, -1]) m.facets(mat, fanTris(p.map(([d, y, x]) => at(d, y, side * x))), [side * o[2], o[1], -o[0]]);
  }
}

// --- the fuselage ---------------------------------------------------------------------------------

/** A body symmetrical about x = 0: its crown, keel, half width, the height of its widest point and its superellipse exponent, by d. */
interface Loft { top: (d: number) => number; bot: (d: number) => number; half: (d: number) => number; waist: (d: number) => number; e: number }

const hull = (): Loft => {
  const top = curve([[0, 4.66], [0.03, 4.9], [0.1, 5.11], [0.25, 5.35], [0.5, 5.66], [0.8, 5.94], [1.2, 6.27], [1.72, 6.6], [2, 6.93], [2.5, 7.45], [3, 7.92], [3.5, 8.29], [4, 8.58], [5, 9.09], [6, 9.48], [7, 9.78], [8, 10.03], [9, 10.23], [10, 10.38], [11, 10.49], [12, 10.57], [13.5, 10.62], [55.5, 10.62], [58, 10.52], [60, 10.33], [62, 10.12], [64, 9.9], [66, 9.67], [68, 9.42], [70, 9.17], [73.1, 8.72]]);
  const bot = curve([[0, 4.58], [0.03, 4.32], [0.1, 4.14], [0.25, 3.94], [0.5, 3.74], [0.8, 3.54], [1.3, 3.29], [2, 3.06], [3, 2.8], [4, 2.62], [5.5, 2.42], [7, 2.29], [9.5, 2.16], [47, 2.16], [48.5, 2.2], [50, 2.35], [52, 2.55], [54, 2.8], [56, 3.1], [58, 3.44], [60, 3.85], [62, 4.32], [64, 4.84], [66, 5.37], [68, 5.91], [70, 6.44], [73.1, 7.24]]);
  const half = curve([[0, 0.05], [0.03, 0.42], [0.1, 0.65], [0.25, 0.87], [0.5, 1.1], [0.8, 1.33], [1.3, 1.63], [2, 1.97], [3, 2.38], [4, 2.7], [5, 2.97], [6, 3.19], [7, 3.36], [8, 3.48], [9, 3.56], [11, 3.62], [13.5, 3.63], [50, 3.62], [52, 3.6], [54, 3.54], [56, 3.4], [58, 3.2], [60, 2.9], [62, 2.52], [64, 2.12], [66, 1.7], [68, 1.29], [70, 0.9], [72, 0.5], [73.1, 0.32]]);
  const share = curve([[0, 0.5], [2, 0.42], [5, 0.38], [11, 0.395], [50, 0.395], [60, 0.44], [73.1, 0.5]]);
  return { top, bot, half, waist: (d) => lerp(bot(d), top(d), share(d)), e: 2.02 };
};
const HULL_STATIONS = [0.02, 0.12, 0.4, 0.9, 1.72, 2.4, 3.25, 4.4, 6, 8.2, 10.8, 13.5, 48, 51.5, 55, 58.5, 62, 66, 70, 73.1];
/** The angles of the section's points from the crown to the keel; the cabin's window rows fall inside one face each. */
const HULL_ANGLES = [90, 77, 65, 54, 43.5, 34.5, 20.5, 9.5, 0.4, -12, -26, -41, -57, -73, -90];

/** A loft's half section at d, from the crown (x = 0) down to the keel (x = 0): (x, y). */
function halfSection(l: Loft, d: number, angles: readonly number[]): P2[] {
  const [top, bot, hw, cy] = [l.top(d), l.bot(d), l.half(d), l.waist(d)];
  return angles.map((deg, k): P2 => {
    const t = (deg * Math.PI) / 180;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    const r = Math.pow(Math.pow(c, l.e) + Math.pow(Math.abs(s), l.e), -1 / l.e);
    return [k === 0 || k === angles.length - 1 ? 0 : hw * r * c, cy + (s >= 0 ? top - cy : cy - bot) * r * s];
  });
}

/** The faces of a lofted half shell, four-sided where they are flat enough. */
function shell(l: Loft, ds: readonly number[], angles: readonly number[]): Poly[] {
  const secs = ds.map((d) => halfSection(l, d, angles));
  const out: Poly[] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const p = (q: number, k: number): Vec3 => [ds[q]!, secs[q]![k]![1], secs[q]![k]![0]];
    for (let k = 0; k + 1 < angles.length; k++) {
      const [a, b, c, e] = [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)];
      out.push(...flat4(a, b, c, e));
    }
  }
  return out;
}

type Decal = (m: MeshBuilder, mat: string, polys: readonly P2[][], off: number, sides?: readonly number[], small?: boolean) => void;
/**
 * Draws outlines given in (d, y) `off` proud of the hull's sides, cut along the edges of its faces so
 * that they never sink into it. A `small` one (a window) is one flat piece through its corners instead.
 */
function hullDecals(faces: readonly Poly[]): Decal {
  const cells = faces.map((f) => {
    const [p, q, r] = f as [Vec3, Vec3, Vec3];
    const [u, v] = [[q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]];
    let n = unit([u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]);
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    // `out`: how far sideways a unit off the face is; sideways only, so that the pieces of an outline stay joined across an edge
    return { r: area("", f.map((w): P2 => [w[0], w[1]])), n, out: 1 / Math.max(0.5, n[2]), x: (d: number, y: number): number => p[2] - (n[0] * (d - p[0]) + n[1] * (y - p[1])) / n[2], y0: Math.min(...f.map((w) => w[1])), y1: Math.max(...f.map((w) => w[1])) };
  }).filter((c) => c.n[2] > 0.15);
  return (m, mat, polys, off, sides = [1, -1], small = false) => {
    for (const poly of polys) {
      if (small) {
        const pts = poly.map(([d, y]): Vec3 | null => {
          const c = cells.find((k) => k.r.halves.every(([a, b, , e]) => a * d + b * y >= e - 1e-6));
          return c ? [d, y, c.x(d, y) + c.out * off] : null;
        });
        if (pts.every((p) => p !== null)) {
          for (const side of sides) m.facets(mat, fanTris((pts as Vec3[]).map(([d, y, x]) => at(d, y, side * x))), [side, 0, 0]);
          continue;
        }
      }
      const [d0, d1, y0, y1] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[1]))];
      for (const c of cells) {
        if (d1 <= c.r.d0 || d0 >= c.r.d1 || y1 <= c.y0 || y0 >= c.y1) continue;
        let held: Poly = poly.map(([d, y]): Vec3 => [d, y, 0]);
        for (const h of c.r.halves) if (held.length >= 3) held = cut(held, h)[0];
        if (held.length < 3) continue;
        const pts = held.map(([d, y]): Vec3 => [d, y, c.x(d, y) + c.out * off]);
        for (const side of sides) m.facets(mat, fanTris(pts.map(([d, y, x]) => at(d, y, side * x))), [side * c.n[2], c.n[1], -c.n[0]]);
      }
    }
  };
}

/** The cabin windows' centres along the hull, by deck, broken at the doors. */
const WINDOW_ROWS: ReadonlyArray<{ y: number; runs: ReadonlyArray<readonly [number, number]> }> = [
  { y: 5.93, runs: [[8.15, 12], [18.6, 22], [35.5, 14], [48.65, 9]] },
  { y: 8.77, runs: [[13.48, 11], [23.3, 27], [43.47, 10], [52.7, 5]] },
];
const PITCH = 0.65;
const windowsOf = (row: (typeof WINDOW_ROWS)[number]): number[] => row.runs.flatMap(([d, n]) => Array.from({ length: n }, (_, i) => d + i * PITCH));
/** The doors: the middle, the sill. */
const MAIN_DOORS = [6.5, 16.93, 33.9, 46.43, 55.62];
const UPPER_DOORS = [21.65, 41.73, 51.02];
const rect = (d0: number, d1: number, y0: number, y1: number): P2[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** The six cockpit panes: the two windscreens head-on, (|x|, y), the two raked side panes a side in (d, y). */
function cockpit(): Region[] {
  const front = area("glass", [[0.06, 6.73], [0.86, 6.7], [0.7, 7.27], [0.06, 7.33]]);
  return [
    { mat: "glass", d0: 1, d1: 3.1, halves: [...front.halves.map(([a, b, , e]): Half => [0, b, a, e]), [-1, 0, 0, -3.1]] },
    area("glass", [[2.3, 6.68], [2.62, 6.56], [3.1, 6.55], [3.1, 7.24], [2.93, 7.3], [2.8, 7.28]], [[0, 0.24, 1, 0.92 + 0.24 * 6.7]]),
    area("glass", [[3.21, 6.55], [3.66, 6.55], [3.78, 6.66], [3.74, 6.98], [3.55, 7.26], [3.21, 7.28]]),
  ];
}

// --- lettering --------------------------------------------------------------------------------------

/** Letters on both sides, reading aft to port and forward to starboard: from d0 to d1, on the line y, h tall. */
interface Letters { text: string; mat: string; d0: number; d1: number; y: number; h: number; bar: number; lean?: number; slope?: number }

function lettering(m: MeshBuilder, on: Decal, l: Letters): void {
  const pitch = (l.d1 - l.d0) / l.text.length;
  const w = pitch * 0.86;
  const strokes: P2[][] = [];
  [...l.text].forEach((ch, i) => {
    const flat = strokeText(ch, i * pitch, 0, l.h, w, 0, false, l.bar);
    // the airlines' titles are sans serif: an I is its stem alone
    for (let k = 0; k < (ch === "I" ? 6 : flat.length); k += 6) strokes.push([flat[k]!, flat[k + 1]!, flat[k + 2]!, flat[k + 5]!]);
  });
  for (const side of [1, -1]) {
    on(m, l.mat, strokes.map((q) => q.map(([u, v]): P2 => {
      const t = u + (l.lean ?? 0) * v;
      const d = side > 0 ? l.d0 + t : l.d1 - t;
      return [d, l.y + v + (l.slope ?? 0) * (d - l.d0)];
    })), l.h < 1 ? 0.05 : 0.02, [side], l.h < 1);
  }
}

// --- the liveries -----------------------------------------------------------------------------------------

/** An airline's A380, as photographed. */
interface Livery {
  title: string;
  colors: Record<string, MaterialSpec>;
  /** The fields of the hull and the belly fairing, and of the fin, the first that holds a point wins; the rest is white, the fin `finBase`. */
  hull?: Region[];
  fin?: Region[];
  finBase: string;
  /** Emblems laid on the fin: convex outlines in (d, y), later ones over earlier ones. */
  art?: Array<{ mat: string; polys: P2[][] }>;
  letters?: Letters[];
  /** Small flags on the hull: a field a colour. */
  flags?: Array<{ mat: string; at: [d0: number, d1: number, y0: number, y1: number] }>;
  cowl: string;
  /** The wingtip fences, and the foot of each if it has another colour. */
  fence: string;
  fenceFoot?: string;
  /** White surrounds round the main deck's windows, where a dark band runs behind them. */
  rims?: boolean;
  /** The distant model's fin fields: the same picture in as few pieces as show it. */
  farFin?: Region[];
  /** The distant model's hull fields, where they are other than `hull`. */
  farHull?: Region[];
}

/** The fin's leading edge above its root fillet, its trailing edge. */
const finLead = (y: number): number => 58.35 + (y - 11.6) * 1.0447;
const finTrail = (y: number): number => 69.2 + (y - 9.46) * 0.3633;

function emirates(): Livery {
  // A6-EDY: the UAE flag's red bar from the belly up along the fin, the green, white and black behind it
  const redLow: Knots = [[49.1, 4.15], [54.9, 5.95], [57.6, 7.4], [60.06, 9.05], [62.9, 12.4], [65.5, 15.25], [68.3, 18.7]];
  const flag = [
    ...band("aeRed", [[49.1, 4.2], [50.7, 4.85], [52.9, 6.05], [55.1, 7.7], [56.4, 8.95], [58.2, 11.0], [61.4, 14.3], [64.6, 17], [68.3, 18.75]], redLow),
    ...band("aeGreen", [[65.5, 15.25], [68.3, 18.7], [71.4, 20.7], [75, 23.6]], [[65.5, 15.2], [70.6, 17.6], [72.6, 18.9], [75, 21]]),
    ...band("aeBlack", [[60.06, 9.05], [62.9, 12.4], [65.1, 13.9], [68, 15.05], [70.9, 16], [74, 17.6]], [[60.06, 9], [62, 10], [64.9, 11.5], [67.8, 12.45], [70.7, 13.8], [74, 15.4]]),
  ];
  return {
    title: "Emirates",
    colors: { aeRed: { color: "#c8141c", roughness: 0.4 }, aeGreen: { color: "#0b6b3a", roughness: 0.4 }, aeBlack: { color: "#1b1c26", roughness: 0.4 }, aeGold: { color: "#a8823c", metallic: 0.2, roughness: 0.45 } },
    hull: flag, fin: flag, finBase: "white",
    farHull: [],
    farFin: [area("aeRed", [[55.5, 9], [61, 9], [68.3, 18.7], [64, 17.4]]), area("aeGreen", [[65.5, 15.25], [68.3, 18.7], [74.4, 23], [72.6, 18.9]]), area("aeBlack", [[60.5, 9.4], [65, 13.8], [72.5, 16.8], [71.4, 14]])], cowl: "white", fence: "white",
    letters: [
      { text: "Emirates", mat: "aeGold", d0: 10.2, d1: 25, y: 5.1, h: 3.3, bar: 0.46 },
      { text: "A6-EDY", mat: "slot", d0: 57.4, d1: 59.9, y: 4.75, h: 0.42, bar: 0.09 },
    ],
  };
}

function singapore(): Livery {
  // 9V-SKK: the navy band behind the main deck's windows with its orange line, the gold widening below it to the tail
  const line0: Knots = [[8.2, 5.52], [48, 5.57], [55, 5.8], [62, 6.1], [66, 5.68], [66.6, 5.6]];
  const line1: Knots = [[8.2, 5.38], [48, 5.41], [55, 5.58], [62, 5.84], [66, 5.38], [66.6, 5.3]];
  return {
    title: "Singapore",
    colors: { sqBlue: { color: "#1c2350", roughness: 0.4 }, sqOrange: { color: "#f59a1c", roughness: 0.4 }, sqGold: { color: "#c5a262", roughness: 0.45 } },
    hull: [
      ...band("sqBlue", [[8.2, 6.38], [48, 6.5], [55, 6.95], [62, 7.2], [66, 6.75], [69.4, 6]], [...line0, [69.4, 5]]),
      ...band("sqOrange", line0, line1),
      ...band("sqGold", line1, [[8.2, 5.1], [21.5, 5.1], [48, 4.85], [55, 4.1], [62, 3.6], [66.6, 3.6]]),
    ],
    fin: [
      area("white", [[50, 5], [80, 5], [80, 10.66], [50, 10.66]]),
      area("sqOrange", [[finTrail(9) - 0.42, 9], [finTrail(9) + 1, 9], [finTrail(24) + 1, 24], [finTrail(24) - 0.42, 24]]),
    ],
    farHull: [area("sqBlue", [[50, 4.9], [68, 4.9], [68, 7.8], [50, 7.8]]), area("sqGold", [[50, 1], [68, 1], [68, 4.9], [50, 4.9]])],
    finBase: "sqBlue", farFin: [area("sqGold", [[68, 20.2], [69.5, 17], [68.4, 11.6], [63.9, 11.7], [63.3, 15.8]])],
    art: [{ mat: "sqGold", polys: [
      [[67.98, 20.38], [68.3, 19.55], [68.17, 19.25], [64.51, 16.05], [63.72, 16.36]],
      [[63.72, 16.36], [64.51, 16.05], [64.34, 15.29], [64.65, 14.61], [63.73, 14.77], [63.48, 15.45]],
      [[63.73, 14.77], [64.65, 14.61], [66.17, 12.35], [65.32, 12.36]],
      [[61.49, 14.27], [62.37, 15.05], [63.22, 15.04], [63.17, 14.54], [62.4, 14.56]],
      [[63.22, 15.04], [63.58, 14.81], [65.18, 12.4], [64.62, 12.38], [64.25, 12.66], [63.1, 14.49]],
      [[61.84, 14.28], [62.47, 14.51], [64.05, 12.4], [64.34, 12.16], [63.95, 11.65], [63.43, 12.02]],
      [[64.34, 12.16], [67.52, 12.11], [68.61, 11.57], [63.95, 11.65]],
      [[68.39, 19.11], [68.85, 18.38], [68.79, 18.08], [65.6, 15.45], [64.73, 15.86]],
      [[64.73, 15.86], [65.6, 15.45], [65.56, 14.85], [64.71, 14.81], [64.54, 15.4]],
      [[64.78, 14.82], [65.56, 14.85], [67.16, 12.3], [66.38, 12.31]],
      [[69.08, 17.95], [69.54, 17.22], [69.43, 16.62], [67.05, 14.62], [65.89, 15.32]],
      [[65.89, 15.32], [67.05, 14.62], [66.87, 14.02], [65.77, 14.81]],
      [[65.77, 14.81], [66.87, 14.02], [68.61, 11.57], [67.52, 12.11]],
    ] }],
    letters: [
      { text: "SINGAPORE", mat: "sqBlue", d0: 8.9, d1: 25.6, y: 6.75, h: 1.65, bar: 0.36, lean: 0.12 },
      { text: "AIRLINES", mat: "sqBlue", d0: 27.6, d1: 42.4, y: 6.75, h: 1.65, bar: 0.36, lean: 0.12 },
      { text: "9V-SKK", mat: "sqBlue", d0: 57.6, d1: 60, y: 4.85, h: 0.42, bar: 0.09 },
    ],
    flags: [{ mat: "qfRed", at: [43.2, 45.2, 7.1, 7.6] }],
    cowl: "white", fence: "sqBlue", fenceFoot: "qfRed", rims: true,
  };
}

function qantas(): Livery {
  // VH-OQJ: the red from the fin down over the tail to the belly, its silver edge, the white kangaroo
  const red: Knots = [[49.4, 2.2], [49.8, 3], [51.4, 6], [54.1, 8.6], [57.2, 11.2]];
  const silver: Knots = [[47.8, 2.1], [50.4, 6.2], [53, 8.6], [56, 10.9]];
  const roo: P2[][] = [
    [[73.4, 20.4], [71.44, 17.91], [71.47, 17.1]], [[71.44, 17.91], [68.35, 16.38], [68.82, 14.24], [71.47, 17.1]],
    [[68.35, 16.38], [66.04, 14.89], [67.46, 12.86], [68.82, 14.24]], [[66.04, 14.89], [64.21, 13.45], [65.2, 11.6], [66.8, 11.3], [67.46, 12.86]],
    [[64.21, 13.45], [63.77, 14.45], [62.8, 13.6]], [[64.21, 13.45], [62.8, 13.6], [61.6, 13.1], [62.2, 12.6]], [[64.21, 13.45], [62.2, 12.6], [64.2, 12.2], [65.2, 11.6]],
    [[65.2, 11.6], [65.35, 10.5], [66.65, 9.4], [66.8, 11.3]], [[65.35, 10.5], [64.66, 9.9], [65.5, 9.2], [66.65, 9.4]],
    [[64.66, 9.9], [62.3, 9.3], [63.1, 8.6], [65.5, 9.2]], [[62.3, 9.3], [60.4, 8.2], [60.8, 7.7], [63.1, 8.6]], [[60.4, 8.2], [57.8, 6.1], [60.8, 7.7]],
  ];
  const mark = roo.map((p) => area("white", p));
  const field = [
    area("white", [[66.6, 4.5], [80, 4.5], [80, 8], [69.4, 9.3]]),
    ...band("qfRed", [[...red[0]!], ...red.slice(1), [80, 11.2]], [[49.4, 2], [80, 2]]),
    ...band("qfSilver", [...silver, [57.2, 11.2]], [[47.8, 2], [49.4, 2], ...red.slice(1)]),
  ];
  return {
    title: "Qantas",
    colors: { qfRed: { color: "#c8102e", roughness: 0.4 }, qfSilver: { color: "#a4a9ae", metallic: 0.2, roughness: 0.4 }, qfGrey: { color: "#3b3f45", roughness: 0.45 } },
    hull: [...mark, ...field], fin: mark, finBase: "qfRed", farHull: [area("qfRed", [[49, 0], [80, 0], [80, 12], [49, 12]])], farFin: [area("white", [[73, 20], [71.6, 17.1], [65.3, 11.4], [63.9, 13.6]])],
    letters: [
      { text: "QANTAS", mat: "qfGrey", d0: 8.1, d1: 19.6, y: 6.55, h: 1.6, bar: 0.4 },
      { text: "VH-OQJ", mat: "slot", d0: 45, d1: 47.4, y: 7.35, h: 0.42, bar: 0.09 },
    ],
    cowl: "white", fence: "qfRed",
  };
}

function lufthansa(): Livery {
  // D-AIMA: the crane in its yellow disc on the navy fin, a white hull over a grey belly, grey engines
  const [cd, cy] = [68.1, 16.5];
  const from = (pts: P2[]): P2[] => pts.map(([u, v]) => [cd + u, cy + v]);
  return {
    title: "Lufthansa",
    colors: { lhBlue: { color: "#17204a", roughness: 0.4 }, lhYellow: { color: "#f3b04c", roughness: 0.4 }, lhGrey: { color: "#9aa0a7", roughness: 0.45 } },
    hull: band("lhGrey", [[-1, 3.65], [50, 3.65], [59, 3.6]], [[-1, 1], [59, 1]]),
    finBase: "lhBlue", farFin: [area("lhYellow", ovalOutline(cd, cy, 2.8, 2.8, 6))],
    art: [
      { mat: "lhYellow", polys: [ovalOutline(cd, cy, 2.85, 2.85, 24)] },
      { mat: "lhBlue", polys: [ovalOutline(cd, cy, 2.6, 2.6, 24)] },
      { mat: "lhYellow", polys: [ovalOutline(cd, cy, 2.36, 2.36, 24)] },
      { mat: "lhBlue", polys: [
        [[-2.25, 0.55], [-1, 0.28], [-0.15, -0.2], [-0.2, -0.45], [-1.1, -0.05]], [[-0.15, -0.2], [0.35, 0.5], [0.95, 0.1], [0.45, -0.4], [-0.2, -0.45]],
        [[0.35, 0.5], [2.05, 0.6], [2, 0.44], [0.6, 0.33]], [[0.55, 0.32], [1.95, 0.34], [1.88, 0.18], [0.75, 0.16]], [[0.7, 0.1], [1.75, 0.08], [1.65, -0.08], [0.6, -0.1]],
        [[-0.2, -0.45], [0.45, -0.4], [1.35, -0.95], [0.9, -1.02]],
      ].map((p) => from(p as P2[])) },
    ],
    letters: [
      { text: "Lufthansa", mat: "lhBlue", d0: 8.1, d1: 20.1, y: 6.55, h: 1.8, bar: 0.42 },
      { text: "D-AIMA", mat: "lhBlue", d0: 49.4, d1: 51.8, y: 4.7, h: 0.5, bar: 0.11 },
    ],
    flags: [{ mat: "slot", at: [52.2, 53, 5.02, 5.18] }, { mat: "qfRed", at: [52.2, 53, 4.86, 5.02] }, { mat: "lhYellow", at: [52.2, 53, 4.7, 4.86] }],
    cowl: "lhGrey", fence: "white",
  };
}

function britishAirways(): Livery {
  // G-XLEA: the midnight blue belly, the speedmarque over the main deck, the waving union flag on the fin
  const low = band("baRed", [[55, 10.9], [57.6, 10.9], [61, 11.6], [62.2, 11.45], [64.7, 11.4], [66.7, 11], [69.6, 9.75]], [[55, 10.9], [57.6, 10.7], [59.4, 9.9], [61.9, 9.1], [64.8, 9], [67.2, 8.9], [69.6, 9.2]]);
  const belly = band("baBlue", [[-1, 3.8], [50, 3.75], [57.8, 3.3]], [[-1, 1], [57.8, 1]]);
  const flag = [
    ...band("baRed", [[60.9, 14.1], [finLead(18.2), 18.2], [68.3, 20.2], [70.7, 21.3], [74.5, 21.75]], [[60.9, 14], [61.4, 14.35], [63.9, 15.4], [66.3, 16.9], [68.8, 17.7], [70.9, 18.1], [74.5, 18.1]]),
    ...band("baBlue", [[64.1, 13.4], [67, 14.3], [71.8, 16.1]], [[64.1, 13.38], [67.2, 13.3], [68.8, 12.9], [71.8, 11.6]]),
    ...low,
  ];
  return {
    title: "British Airways",
    colors: { baBlue: { color: "#1a2352", roughness: 0.4 }, baRed: { color: "#c0162a", roughness: 0.4 } },
    hull: [
      ...low,
      ...band("baRed", [[7.1, 8.25], [7.9, 8.9], [13.2, 9.25], [17.4, 9.1]], [[7.1, 8.2], [7.9, 8.35], [10.1, 8.48], [13.2, 8.62], [17.4, 9.05]]),
      ...band("baBlue", [[7.1, 8.1], [8.2, 8.05], [9.2, 7.65], [10.7, 7.4]], [[7.1, 7.7], [8.3, 7.2], [8.9, 7.05], [10.7, 7.36]]),
      area("baRed", [[70.4, 7.95], [73, 8.4], [72.55, 6], [71.3, 6]]),
      ...belly,
    ],
    fin: flag, finBase: "white",
    farHull: belly,
    farFin: [area("baRed", [[60.9, 14], [64.5, 18], [74, 21.8], [72.4, 18.1]]), area("baBlue", [[64.1, 13.4], [71.8, 16.1], [70.4, 12.4]])],
    letters: [
      { text: "BRITISH", mat: "baBlue", d0: 11.4, d1: 18, y: 6.32, h: 1.45, bar: 0.27 },
      { text: "AIRWAYS", mat: "baBlue", d0: 19, d1: 26.8, y: 6.32, h: 1.45, bar: 0.27 },
      { text: "G-XLEA", mat: "slot", d0: 52.6, d1: 54.9, y: 4.75, h: 0.42, bar: 0.09 },
    ],
    cowl: "baBlue", fence: "white", fenceFoot: "baRed",
  };
}

/** The liveries by value; the first, the reference model's own neutral scheme, is the default. */
const LIVERIES: Record<string, () => Livery> = {
  neutral: () => ({ title: "Neutral", colors: {}, finBase: "navy", cowl: "white", fence: "alloy" }),
  emirates, singapore, qantas, lufthansa, britishAirways,
};
const TITLES: Array<[string, string]> = [["neutral", "Neutral"], ["emirates", "Emirates"], ["singapore", "Singapore"], ["qantas", "Qantas"], ["lufthansa", "Lufthansa"], ["britishAirways", "British Airways"]];
export const A380_PARAMS: readonly ParamSpec[] = [{ name: "livery", title: "Livery", default: "neutral", values: TITLES.map(([value, title]) => ({ value, title })) }];

const OWN: Record<string, MaterialSpec> = {
  slot: { color: "#1e2529", roughness: 0.6 },
  seam: { color: "#a3a8ae", roughness: 0.5 },
  wingGrey: { color: "#9aa0a6", roughness: 0.5 },
  duct: { color: "#3a3e44", roughness: 0.55 },
  blade: { color: "#6a7078", metallic: 0.2, roughness: 0.45 },
  core: { color: "#55575c", metallic: 0.25, roughness: 0.45 },
  strut: { color: "#8d9298", metallic: 0.2, roughness: 0.5 },
  hub: { color: "#d2d5d8", roughness: 0.5 },
  lamp: { color: "#f4f1e2", roughness: 0.3 },
};
const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({ ...PALETTE, ...OWN, qfRed: { color: "#c8102e", roughness: 0.4 }, ...l.colors });

// --- the wing, tailplane, fin and fences ------------------------------------------------------------

/** One spanwise station: x, the leading and trailing edge, the highest and lowest point of the section, the trailing edge's height. */
interface Rib { x: number; lead: number; trail: number; top: number; bot: number; te: number }
/** Section points: chord fraction, height between the leading edge (0) and the top (1) or bottom (-1). */
const FOIL: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.03, 0.56], [0.12, 0.88], [0.35, 1], [0.68, 0.62], [1, 0], [0.4, -1], [0.05, -0.62]];

function rib(r: Rib, side: number): Vec3[] {
  const y0 = lerp(r.bot, r.top, 0.45);
  return FOIL.map(([f, h]) => at(lerp(r.lead, r.trail, f), lerp(y0, r.te, f * f) + (h >= 0 ? h * (r.top - lerp(y0, r.te, 0.12)) : -h * (r.bot - lerp(y0, r.te, 0.16))), side * r.x));
}

/** A wing through its ribs, root to tip, the upper box between the spars in `box`. */
function wing(m: MeshBuilder, mat: string, box: string, ribs: readonly Rib[], side: number): void {
  const n = FOIL.length;
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [a, b] = [rib(ribs[i]!, side), rib(ribs[i + 1]!, side)];
    const mid = [0, 1, 2].map((k) => (a[0]![k]! + a[5]![k]! + b[0]![k]! + b[5]![k]!) / 4) as Vec3;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const q = [a[k]!, a[j]!, b[j]!, b[k]!];
      const c = [0, 1, 2].map((w) => q.reduce((s, p) => s + p[w]!, 0) / 4) as Vec3;
      const out: Vec3 = k === 0 || k === n - 1 ? [0, k === 0 ? 0.6 : -0.6, 1] : [0, k < 5 ? 1 : -1, (c[2] - mid[2]) * 0.02];
      m.facets((k === 2 || k === 3) && i > 1 && i + 4 < ribs.length ? box : mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], out);
    }
  }
  m.facets(mat, fanTris(rib(ribs[ribs.length - 1]!, side)), [side, 0, 0]);
}

const wingLead = (x: number): number => line([[3, 18.6], [3.6, 19.6], [4.3, 21], [5.3, 22.59], [6.8, 23.86], [14.3, 30.12], [23.3, 37.01], [37.6, 47.95], [38.4, 48.6], [39, 49.6], [39.3, 50.7]], x);
const wingTrail = (x: number): number => line([[3, 40.5], [5.3, 40.97], [14, 43.1], [23.3, 46.66], [39.3, 53.3]], x);
const wingTop = (x: number): number => curve([[3, 4.8], [5.3, 5.05], [8.3, 5.38], [11.3, 5.71], [14.3, 5.99], [17.3, 6.23], [23.3, 6.61], [27.8, 6.82], [33.8, 6.97], [39.3, 7.03]])(x);
const wingFoot = (x: number): number => curve([[3, 2.5], [3.8, 2.74], [5.3, 3.21], [6.8, 3.68], [8.3, 4.09], [9.8, 4.45], [11.3, 4.75], [12.8, 4.99], [15.8, 5.34], [18.8, 5.65], [23.3, 6.03], [27.8, 6.35], [33.8, 6.65], [39.3, 6.83]])(x);
const wingRib = (x: number): Rib => {
  const [top, bot] = [wingTop(x), wingFoot(x)];
  return { x, lead: wingLead(x), trail: wingTrail(x), top, bot, te: lerp(bot, top, 0.36) };
};
const WING_RIBS = [3, 3.6, 4.3, 5.3, 6.8, 9.8, 14, 19, 25.85, 32, 37.6, 38.4, 39, 39.3];

/** The tailplane's half: its leading and trailing edge, rising 0.1 a metre. */
const tailRib = (x: number, lead: number, trail: number): Rib => {
  const [y, t] = [7.35 + 0.1 * x, lerp(0.62, 0.17, x / 15.16)];
  return { x, lead, trail, top: y + t * 0.5, bot: y - t * 0.5, te: y };
};
const TAIL_RIBS = [tailRib(0.4, 59.4, 68.5), tailRib(2.4, 61.2, 69.38), tailRib(13.8, 70.52, 73.75), tailRib(14.6, 71.35, 74.05), tailRib(15.16, 72.7, 74.3)];

/** The fin's rings: y, leading edge, trailing edge, half thickness. */
const FIN_RINGS: ReadonlyArray<readonly [number, number, number, number]> = [
  [9.2, 56.6, finTrail(9.2), 0.56], [10.62, 55.95, finTrail(10.62), 0.53], [10.92, 57.27, finTrail(10.92), 0.525], [11.6, finLead(11.6), finTrail(11.6), 0.51],
  [16.5, finLead(16.5), finTrail(16.5), 0.36], [23.22, finLead(23.22), finTrail(23.22), 0.18], [23.42, 71.2, finTrail(23.42), 0.17], [TOP, 71.95, finTrail(TOP), 0.15],
];
/** The fin's section: chord fraction, share of the half thickness; the rudder's hinge at 0.69. */
const FIN_FOIL: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.03, 0.5], [0.12, 0.85], [0.38, 1], [0.69, 0.66], [1, 0.08]];

function finFaces(): Poly[] {
  const p = (i: number, k: number): Vec3 => {
    const [y, lead, trail, t] = FIN_RINGS[i]!;
    return [lerp(lead, trail, FIN_FOIL[k]![0]), y, t * FIN_FOIL[k]![1]];
  };
  const out: Poly[] = [];
  for (let i = 0; i + 1 < FIN_RINGS.length; i++) for (let k = 0; k + 1 < FIN_FOIL.length; k++) out.push(...flat4(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k)));
  return out;
}

function fin(m: MeshBuilder, l: Livery): void {
  const faces = finFaces();
  const hinge = ([, lead, trail]: readonly [number, number, number, number]): number => lerp(lead, trail, 0.69);
  const [h0, h1] = [hinge(FIN_RINGS[3]!), hinge(FIN_RINGS[5]!)];
  m.scope("skin", () => paint(m, [area("finSeam", [[h0, 11.6], [h0 + 0.09, 11.6], [h1 + 0.09, 23.22], [h1, 23.22]]), ...(l.fin ?? [])], l.finBase, faces, () => [0, 0, 1]));
  // the blunt trailing edge and the tip
  const matAt = (y: number): string => {
    const d = finTrail(y) - 0.05;
    return (l.fin ?? []).find((r) => d >= r.d0 && d <= r.d1 && r.halves.every(([a, b, , e]) => a * d + b * y >= e))?.mat ?? l.finBase;
  };
  m.scope("edges", () => {
    const n = 18;
    for (let i = 0; i < n; i++) {
      const [ya, yb] = [lerp(9.4, TOP, i / n), lerp(9.4, TOP, (i + 1) / n)];
      const t = (y: number): number => 0.08 * line(FIN_RINGS.map((r): [number, number] => [r[0], r[3]]), y);
      m.facets(matAt((ya + yb) / 2), fanTris([at(finTrail(ya), ya, t(ya)), at(finTrail(yb), yb, t(yb)), at(finTrail(yb), yb, -t(yb)), at(finTrail(ya), ya, -t(ya))]), [0, 0, -1]);
    }
    const [y, lead, trail, t] = FIN_RINGS[FIN_RINGS.length - 1]!;
    const half = FIN_FOIL.map(([f, h]): P2 => [lerp(lead, trail, f), t * h]);
    m.facets(matAt(23.3), fanTris([...half.map(([d, x]) => at(d, y, x)), ...half.slice(1).reverse().map(([d, x]) => at(d, y, -x))]), [0, 1, 0]);
  });
  if (l.art) m.scope("fin art", () => {
    const on = hullDecals(faces);
    l.art!.forEach((a, i) => on(m, a.mat, a.polys, 0.03 + 0.015 * i));
  });
}

/** A plate standing across x between x0 and x1: convex pieces in (d, y), the closed outline round them. */
function plate(m: MeshBuilder, mat: string, pieces: P2[][], outline: P2[], x0: number, x1: number): void {
  for (const [x, s] of [[Math.min(x0, x1), -1], [Math.max(x0, x1), 1]] as const) for (const p of pieces) m.facets(mat, fanTris(p.map(([d, y]) => at(d, y, x))), [s, 0, 0]);
  const turn = outline.reduce((s, p, i) => { const q = outline[(i + 1) % outline.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]!;
    const [nd, ny] = [Math.sign(turn) * (q[1] - p[1]), -Math.sign(turn) * (q[0] - p[0])];
    m.facets(mat, fanTris([at(p[0], p[1], x0), at(q[0], q[1], x0), at(q[0], q[1], x1), at(p[0], p[1], x1)]), [0, ny, -nd]);
  });
}

function fence(m: MeshBuilder, l: Livery, side: number): void {
  const [x0, x1] = [side * (HALF_SPAN - 0.16), side * HALF_SPAN];
  const [nose, top0, top1, notch, tail, foot0, chin]: P2[] = [[50.6, 6.93], [53.15, 8.05], [53.55, 8.05], [52.95, 7.02], [52.95, 6.35], [52.42, 6.35], [51.75, 6.52]];
  plate(m, l.fence, [[nose!, notch!, top1!, top0!], [nose!, chin!, foot0!, tail!, notch!]], [nose!, chin!, foot0!, tail!, notch!, top1!, top0!], x0, x1);
  const tip: P2[] = [[52.42, 6.35], [52.95, 6.35], [52.95, 5.92], [52.72, 5.92]];
  plate(m, l.fenceFoot ?? l.fence, [tip], tip, x0, x1);
}

// --- the engines ----------------------------------------------------------------------------------------

/** The engines: x, height of the axis, the intake's d. */
const ENGINES: ReadonlyArray<readonly [number, number, number]> = [[15.65, 2.83, 25.4], [25.85, 3.5, 33.3]];
const COWL: ReadonlyArray<readonly [number, number]> = [[0.35, 1.63], [1.9, 1.75], [4.4, 1.65], [5.78, 1.42]];

function engine(m: MeshBuilder, l: Livery, x: number, y: number, d0: number): void {
  const n = 16;
  const ring = ([d, r]: readonly [number, number]): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI;
    return at(d0 + d, y + r * Math.sin(t), x + r * Math.cos(t));
  });
  /** The rings joined, facing away from the axis (`out` 1), towards it (-1) or as `face` says along d. */
  const turned = (mat: string, prof: ReadonlyArray<readonly [number, number]>, out: number, face = 0): void => {
    const rs = prof.map(ring);
    for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const t = ((k + 1) / n) * 2 * Math.PI;
      const nd = face !== 0 ? face : 0;
      m.facets(mat, [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [out * Math.cos(t), out * Math.sin(t), -nd]);
    }
  };
  const cone = (mat: string, [d, r]: readonly [number, number], tip: number, face: number): void => {
    const rs = ring([d, r]);
    for (let k = 0; k < n; k++) {
      const t = ((k + 1) / n) * 2 * Math.PI;
      m.facets(mat, [rs[k]!, rs[(k + 1) % n]!, at(d0 + tip, y, x)], [0.5 * Math.cos(t), 0.5 * Math.sin(t), -face]);
    }
  };
  m.scope("cowl", () => turned(l.cowl, COWL, 1));
  m.scope("intake", () => {
    turned("alloy", [[0.35, 1.63], [0.06, 1.55]], 1, -0.5);
    turned("alloy", [[0.06, 1.55], [0.02, 1.42]], 0, -1);
    turned("duct", [[0.02, 1.42], [0.9, 1.36]], -1);
    cone("slot", [0.9, 1.36], 0.9, -1);
    // the fan's blades and the spinner
    const blades = 16;
    const pts: Vec3[] = [];
    for (let k = 0; k < blades; k++) {
      const p = (r: number, t: number): Vec3 => at(d0 + 0.84, y + r * Math.sin(t), x + r * Math.cos(t));
      const t = (k / blades) * 2 * Math.PI;
      pts.push(p(0.38, t), p(1.31, t + 0.1), p(1.31, t + 0.27));
    }
    m.facets("blade", pts, [0, 0, 1]);
    cone("hub", [0.82, 0.42], 0.35, -1);
  });
  m.scope("exhaust", () => {
    turned("slot", [[5.78, 1.42], [5.7, 0.86]], 0, 1);
    turned("core", [[5.3, 0.98], [6.8, 0.68]], 1);
    turned("slot", [[6.8, 0.68], [6.75, 0.48]], 0, 1);
    cone("core", [6.74, 0.5], 7.95, 1);
  });
}

/** The pylon: a slim blade over the cowl to the wing's leading edge and back under the wing. */
function pylon(m: MeshBuilder, x: number, y: number, d0: number, side: number): void {
  const lead = wingLead(x);
  const foot = (d: number): number => lerp(wingFoot(x), wingTop(x), 0.35) + (d > lead + 4 ? 0.05 : 0);
  // (d, y, half width) round the blade, from its nose over the top
  const p: Array<[number, number, number]> = [
    [d0 + 1.2, y + 1.66, 0.05], [d0 + 2.6, y + 2.0, 0.3], [lead + 0.1, wingTop(x) - 0.25, 0.34], [lead + 1.4, wingTop(x) - 0.2, 0.34],
    [lead + 7, foot(lead + 7), 0.08], [d0 + 7.2, y + 0.75, 0.3], [d0 + 5.6, y + 1.05, 0.32],
  ];
  const c = [0, 1].map((k) => p.reduce((s, q) => s + q[k]!, 0) / p.length);
  for (const s of [1, -1]) m.facets("white", p.flatMap((q, i) => {
    const w = p[(i + 1) % p.length]!;
    return [at(q[0], q[1], side * x + s * q[2]), at(w[0], w[1], side * x + s * w[2]), at(c[0]!, c[1]!, side * x + s * 0.33)];
  }), [s, 0, 0]);
  p.forEach((q, i) => {
    const w = p[(i + 1) % p.length]!;
    m.facets(i < 3 ? "white" : "strut", fanTris([at(q[0], q[1], side * x - q[2]), at(w[0], w[1], side * x - w[2]), at(w[0], w[1], side * x + w[2]), at(q[0], q[1], side * x + q[2])]), [0, w[0] > q[0] ? 1 : -1, 0.001]);
  });
}

/** The five fairings a side of the flaps' tracks: x, where each ends behind the trailing edge. */
const TRACKS: ReadonlyArray<readonly [number, number]> = [[9.25, 43.7], [13.4, 44.9], [17.55, 47.1], [21.7, 48.7], [25.85, 50.2]];

function trackFairing(m: MeshBuilder, x: number, end: number, side: number): void {
  const n = 6;
  const trail = wingTrail(x);
  const [w, h] = [0.44, lerp(0.62, 0.42, (x - 9.25) / 16.6)];
  const yw = wingFoot(x);
  const ring = (d: number, k: number, y: number): Vec3[] => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    return at(d, y + h * k * Math.sin(t), side * x + w * k * Math.cos(t));
  });
  const y1 = yw - 0.18;
  const rs = [ring(trail - 4.2, 0.45, yw + 0.02), ring(trail - 2.2, 1, y1), ring(trail + 0.2, 0.95, y1 + 0.14), ring(end - 0.7, 0.42, y1 + 0.36)];
  for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI;
    m.facets("alloy", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [Math.cos(t), Math.sin(t), 0]);
  }
  for (const [r, tip, dir] of [[rs[0]!, at(trail - 5.2, yw + 0.2, side * x), 1], [rs[3]!, at(end, y1 + 0.42, side * x), -1]] as const) {
    for (let k = 0; k < n; k++) m.facets("alloy", [r[k]!, r[(k + 1) % n]!, tip], [0.5 * Math.cos(((k + 1) / n) * 2 * Math.PI), 0.5 * Math.sin(((k + 1) / n) * 2 * Math.PI), dir]);
  }
}

// --- the assembled airframe -----------------------------------------------------------------------------------

const fairing = (): Loft => ({
  top: curve([[16.4, 3.35], [17.2, 3.95], [18.6, 4.4], [21, 4.78], [26, 4.95], [40, 4.9], [44, 4.45], [47, 3.75], [48.7, 3.05]]),
  bot: curve([[16.4, 3.1], [17.2, 2.72], [19, 2.32], [22, 2.09], [25, 2.02], [45, 2.02], [47, 2.13], [48.7, 2.7]]),
  half: curve([[16.4, 2.4], [17.2, 2.95], [18.6, 3.38], [21, 3.74], [26, 3.9], [38, 4.32], [41, 4.32], [45, 3.75], [47, 3.2], [48.7, 2.2]]),
  waist: curve([[16.4, 3.22], [21, 3.25], [42, 3.25], [48.7, 2.9]]), e: 2.7,
});
const FAIRING_STATIONS = [16.4, 17.2, 18.8, 21.5, 26, 38, 42, 45.5, 48.7];
const FAIRING_ANGLES = [62, 42, 25, 8, -8, -25, -42, -62, -90];

function airframe(m: MeshBuilder, l: Livery): void {
  const skin = shell(hull(), HULL_STATIONS, HULL_ANGLES);
  const on = hullDecals(skin);
  const outward = (body: Loft) => (c: Vec3): Vec3 => [c[0] < 14 ? -0.25 * (14 - c[0]) / 6 : 0, (c[1] - body.waist(c[0])) / 1.1, c[2]];
  m.scope("fuselage", () => {
    m.scope("skin", () => {
      const cone = area("strut", [[72.55, 5], [75, 5], [75, 10], [72.55, 10]]);
      const h = hull();
      paint(m, [...cockpit(), cone, ...(l.hull ?? [])], "white", skin, outward(h));
      const cap = (d: number, tip: Vec3, dir: number, mat: string): void => {
        const s = halfSection(h, d, HULL_ANGLES);
        for (const side of [1, -1]) m.facets(mat, s.slice(1).flatMap((q, k) => [at(d, s[k]![1], side * s[k]![0]), at(d, q[1], side * q[0]), tip]), [0, 0, dir]);
      };
      cap(HULL_STATIONS[0]!, at(0, 4.62, 0), 1, "white");
      cap(73.1, at(73.1, 7.98, 0), -1, "strut");
      m.facets("slot", fanTris(ovalOutline(0, 7.95, 0.21, 0.42, 10).map(([x, y]) => at(73.13, y, x))), [0, 0, -1]);
    });
    m.scope("cabin windows", () => {
      for (const row of WINDOW_ROWS) {
        const pane = (d: number): P2[] => [[d - 0.18, row.y - 0.12], [d, row.y - 0.23], [d + 0.18, row.y - 0.12], [d + 0.18, row.y + 0.12], [d, row.y + 0.23], [d - 0.18, row.y + 0.12]];
        if (l.rims && row.y < 7) on(m, "white", windowsOf(row).map((d) => rect(d - 0.2, d + 0.2, row.y - 0.27, row.y + 0.27)), 0.02, [1, -1], true);
        on(m, "glass", windowsOf(row).map((d) => pane(d)), 0.03, [1, -1], true);
      }
    });
    m.scope("doors", () => {
      const outline = (c: number, y0: number, w: number, h: number, b: number): P2[][] => [
        rect(c - w, c - w + b, y0, y0 + h), rect(c + w - b, c + w, y0, y0 + h), rect(c - w + b, c + w - b, y0, y0 + b), rect(c - w + b, c + w - b, y0 + h - b, y0 + h),
      ];
      // the front main-deck door is a panel: the game docks its jet bridge there
      on(m, "door", [rect(MAIN_DOORS[0]! - 0.61, MAIN_DOORS[0]! + 0.61, 4.87, 6.9)], 0.03);
      for (const [list, y0] of [[MAIN_DOORS, 4.83], [UPPER_DOORS, 7.64]] as const) for (const c of list) {
        on(m, "seam", outline(c, y0, 0.67, 2.1, 0.075), 0.034);
        on(m, "glass", [rect(c + 0.18, c + 0.4, y0 + 1.15, y0 + 1.45)], 0.04, [1, -1], true);
      }
    });
    if (l.letters) m.scope("lettering", () => { for (const t of l.letters!) lettering(m, on, t); });
    for (const f of l.flags ?? []) on(m, f.mat, [rect(...f.at)], 0.02);
    m.scope("belly fairing", () => {
      const f = fairing();
      paint(m, l.hull ?? [], "white", shell(f, FAIRING_STATIONS, FAIRING_ANGLES), outward(f));
    });
    m.scope("antennas", () => {
      for (const d of [17.1, 33.8, 53.6]) plate(m, "white", [[[d, 10.6], [d + 0.55, 10.6], [d + 0.75, 11], [d + 0.5, 11]]], [[d, 10.6], [d + 0.55, 10.6], [d + 0.75, 11], [d + 0.5, 11]], -0.04, 0.04);
    });
  });
  m.scope("wings", () => {
    for (const side of [1, -1]) m.scope(side > 0 ? "right wing" : "left wing", () => {
      m.scope("wing", () => wing(m, "alloy", "wingGrey", WING_RIBS.map(wingRib), side));
      m.scope("wingtip fence", () => fence(m, l, side));
      m.scope("flap track fairings", () => { for (const [x, end] of TRACKS) trackFairing(m, x, end, side); });
      ENGINES.forEach(([x, y, d], i) => m.scope(`engine ${i + 1}`, () => {
        engine(m, l, side * x, y, d);
        m.scope("pylon", () => pylon(m, x, y, d, side));
      }));
    });
  });
  m.scope("tail", () => {
    m.scope("tailplane", () => { for (const side of [1, -1]) wing(m, "alloy", "alloy", TAIL_RIBS, side); });
    m.scope("fin", () => fin(m, l));
  });
}

// --- the landing gear --------------------------------------------------------------------------------------------

const WHEEL_SIDES = 12;
/** One wheel from the beam's side x0 out to x1: a tyre with a rounded outer shoulder and a light hub; it stands on y = 0. */
function wheel(m: MeshBuilder, d: number, x0: number, x1: number, r: number, hub: number): void {
  const n = WHEEL_SIDES;
  const y = r * Math.cos(Math.PI / n);
  const s = Math.sign(x1 - x0);
  const ring = (x: number, rr: number): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
    return at(d + rr * Math.cos(t), y + rr * Math.sin(t), x);
  });
  const rs = [ring(x0, r), ring(lerp(x0, x1, 0.78), r), ring(x1, r * 0.84)];
  for (let i = 0; i < 2; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
    m.facets("tyre", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [i * s, Math.sin(t), -Math.cos(t)]);
  }
  m.facets("tyre", fanTris(rs[0]!), [-s, 0, 0]);
  m.facets("tyre", fanTris(rs[2]!), [s, 0, 0]);
  m.facets("hub", fanTris(ovalOutline(d, y, hub, hub, 8).map(([dd, yy]) => at(dd, yy, x1 + s * 0.015))), [s, 0, 0]);
}

/** A box between two corners in (d, y, x). */
function box(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, x0: number, x1: number): void {
  m.slab(mat, [at(d0, y0, x0), at(d1, y0, x0), at(d1, y1, x0), at(d0, y1, x0)], [x1 - x0, 0, 0]);
}

function gear(m: MeshBuilder): void {
  m.scope("nose gear", () => {
    const [d, r] = [5.31, 0.635];
    const y = r * Math.cos(Math.PI / WHEEL_SIDES);
    rod(m, "strut", at(d - 0.1, 2.7, 0), at(d, 1.25, 0), 0.17, 8);
    rod(m, "hub", at(d, 1.3, 0), at(d, y, 0), 0.1, 8);
    rod(m, "strut", at(d - 1.5, 2.75, 0), at(d - 0.05, 1.45, 0), 0.09, 6);
    rod(m, "strut", at(d + 0.12, 1.45, 0), at(d + 0.42, 1.05, 0), 0.06, 4);
    rod(m, "strut", at(d + 0.42, 1.05, 0), at(d + 0.05, y + 0.05, 0), 0.06, 4);
    rod(m, "strut", at(d, y, -0.45), at(d, y, 0.45), 0.11, 8);
    for (const s of [1, -1]) {
      wheel(m, d, s * 0.19, s * 0.63, r, 0.33);
      // the bay's door and the landing light on the leg
      m.slab("white", [at(d - 1.45, 2.62, s * 0.55), at(d + 0.35, 2.45, s * 0.55), at(d + 0.3, 1.78, s * 0.72), at(d - 1.35, 1.88, s * 0.72)], [s * 0.05, 0, 0]);
      box(m, "strut", d - 0.42, d - 0.14, 1.52, 1.82, s * 0.13, s * 0.43);
      m.facets("lamp", fanTris(ovalOutline(s * 0.28, 1.67, 0.12, 0.12, 8).map(([x, yy]) => at(d - 0.43, yy, x))), [0, 0, 1]);
    }
  });
  const bogie = (name: string, x: number, axles: number[], top: Vec3, brace: Vec3, legD: number): void => m.scope(name, () => {
    const r = 0.7;
    const y = r * Math.cos(Math.PI / WHEEL_SIDES);
    const [first, last] = [axles[0]!, axles[axles.length - 1]!];
    // the leg: the cylinder, the bright piston, the fork over the bogie beam
    const mid: Vec3 = [lerp(top[0], legD, 0.62), lerp(top[1], y + 0.25, 0.62), lerp(top[2], x, 0.62)];
    rod(m, "strut", at(...top), at(...mid), 0.3, 8);
    rod(m, "hub", at(...mid), at(legD, y + 0.2, x), 0.19, 6);
    box(m, "strut", legD - 0.3, legD + 0.3, y - 0.12, y + 0.42, x - 0.2, x + 0.2);
    box(m, "strut", first - 0.28, last + 0.28, y - 0.16, y + 0.17, x - 0.15, x + 0.15);
    // the side and drag braces, the torque links, the pitch trimmer
    rod(m, "strut", at(...brace), at(mid[0], mid[1] + 0.1, mid[2]), 0.12, 5);
    rod(m, "strut", at(top[0] + 1.3, top[1] - 0.1, top[2]), at(mid[0] + 0.1, mid[1] + 0.1, mid[2]), 0.1, 5);
    rod(m, "strut", at(mid[0] - 0.2, mid[1] + 0.05, mid[2]), at(legD - 0.62, y + 0.55, x), 0.07, 4);
    rod(m, "strut", at(legD - 0.62, y + 0.55, x), at(first + 0.15, y + 0.12, x), 0.07, 4);
    for (const d of axles) {
      rod(m, "strut", at(d, y, x - 0.5), at(d, y, x + 0.5), 0.13, 5);
      for (const k of [1, -1]) {
        const c = x + k * 0.62;
        wheel(m, d, c - k * 0.25, c + k * 0.25, r, 0.34);
      }
    }
  });
  for (const s of [1, -1]) {
    const side = s > 0 ? "right" : "left";
    bogie(`${side} wing gear`, s * 6.35, [34.65, 36.43], [35.4, 3.95, s * 6.55], [35.5, 2.9, s * 4.3], 35.54);
    // the big door on the outer face of the wing gear's leg
    m.scope(`${side} wing gear door`, () => m.slab("white", [at(34.5, 4.05, s * 7.05), at(37, 4.0, s * 7.05), at(36.85, 2.35, s * 6.92), at(36.2, 1.75, s * 6.88), at(34.75, 2.15, s * 6.9)], [s * 0.07, 0, 0]));
    bogie(`${side} body gear`, s * 2.6, [37.16, 38.77, 40.37], [38.6, 2.45, s * 2.6], [38.7, 2.2, s * 1.3], 38.77);
    m.scope(`${side} body gear door`, () => m.slab("white", [at(37.6, 2.2, s * 3.28), at(39.9, 2.2, s * 3.28), at(39.75, 1.52, s * 3.36), at(37.8, 1.52, s * 3.36)], [s * 0.06, 0, 0]));
  }
}

// --- the exported builders -------------------------------------------------------------------------------------------

const liveryOf = (params?: ParamValues): Livery => LIVERIES[resolveParams(A380_PARAMS, params).livery!]!();
/** The rudder's hinge line, a shade off a coloured fin. */
const FIN_SEAM: Record<string, string> = { navy: "#2c3b5b", sqBlue: "#2f3766", lhBlue: "#2a3462", qfRed: "#a60d26" };

export function a380(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder({ ...paletteOf(l), finSeam: { color: FIN_SEAM[l.finBase] ?? "#c6cacf", roughness: 0.45 } });
  m.part("airframe", [0, 0, 0], () => airframe(m, l));
  m.part("gear", [0, 0, 0], () => gear(m));
  return m;
}

export function a380Lod(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const h = hull();
  const stations = [...HULL_STATIONS].reverse().map((d) => {
    const s = halfSection(h, d, HULL_ANGLES);
    return { a: NOSE_Z - d, sec: [...s, ...s.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])] };
  });
  const engines = ENGINES.flatMap(([x, y, d]) => [1, -1].map((s): AirEngine => ({ axis: "z", c: [s * x, y], front: NOSE_Z - d, back: NOSE_Z - d - 6.2, r: 1.72, cowl: l.cowl, intake: "slot", nozzle: "core" })));
  const far = (ribs: readonly Rib[]) => ribs.map((r) => ({ s: r.x, lead: NOSE_Z - r.lead, chord: r.trail - r.lead, thick: r.top - r.bot, mid: (r.top + r.bot) / 2 }));
  const hullPaint = (p: Vec3): string => {
    const [d, y] = [NOSE_Z - p[2], p[1]];
    return (l.farHull ?? l.hull ?? []).find((r) => d >= r.d0 && d <= r.d1 && r.halves.every(([a, b, c, e]) => a * d + b * y + c * Math.abs(p[0]) >= e))?.mat ?? "white";
  };
  return airLod({
    palette: paletteOf(l), axis: "z", fuselage: stations, nose: [0, 4.62, NOSE_Z], paint: (_s, _a, p) => hullPaint(p),
    windscreen: { a0: NOSE_Z - 3.2, a1: NOSE_Z - 1.72, s: 0.45 }, keep: [NOSE_Z - 10, NOSE_Z - 49],
    wings: [
      { axis: "x", stations: far([4.3, 14, 39.43].map((x) => ({ ...wingRib(x), x }))), mirror: true, mat: "alloy" },
    ],
    fins: [1, -1].map((s): AirFin => ({ chordAxis: "z", rings: [[5.95, NOSE_Z - 52, 0.9, 0.2, s * (HALF_SPAN - 0.1)], [8.05, NOSE_Z - 52.6, 0.9, 0.2, s * (HALF_SPAN - 0.1)]], bands: [[-1e3, l.fence]], optional: 2 })),
    engines,
    parts: [{ draw: (m) => {
      // the tailplane, a plate a side
      const [a, b] = [TAIL_RIBS[1]!, TAIL_RIBS[TAIL_RIBS.length - 1]!];
      for (const s of [1, -1]) for (const up of [1, -1]) {
        const y = (q: Rib): number => (up > 0 ? q.top : q.bot);
        lodPolygon(m, "alloy", [at(a.lead, a.te, s * a.x), at(a.trail, y(a), s * a.x), at(b.trail, y(b), s * b.x), at(b.lead, b.te, s * b.x)], [0, up, 0]);
      }
      // the fin as a wedge, its fields cut as the full model's
      const outline: P2[] = [[56, 9.6], [69.2, 9.46], [finTrail(TOP), TOP], [71.3, TOP]];
      const t = (d: number): number => 0.02 + 0.3 * Math.min(1, (d - 56) / 14);
      const polys = [outline].map((o): Poly => o.map(([d, y]): Vec3 => [d, y, y > 20 || d > 69 ? 0 : t(d)]));
      paint(m, l.farFin ?? l.fin ?? [], l.finBase, polys.flatMap((p): Poly[] => [[p[0]!, p[1]!, p[2]!], [p[0]!, p[2]!, p[3]!]]), () => [0, 0, 1]);
    } }],
  });
}
