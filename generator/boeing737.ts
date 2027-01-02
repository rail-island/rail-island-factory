// The Boeing 737-800 with blended winglets (docs/models/aircraft.md), drawn from Julien Scavini's
// three-view and photographs of the liveries (assets/boeing-737/SOURCES.md).
//
// `d` is metres behind the nose, y above the ground, z across (port +). The three-view (2416 px wide)
// was measured at 29.77 px/m along the side and 30.07 px/m in plan. Its gear is drawn compressed, so
// everything above the wheels stands 0.15 m higher here, the height of Boeing's door sills, and the fin
// is 4% taller, to the published 12.55 m. Parked, the aircraft hangs its nose by 1.2 degrees: crown,
// keel and window row all climb towards the tail.
//   fuselage 3.76 m wide, 4.0 m deep; nose tip at y 2.5, crown 3.60 at the windscreen's foot (d 1.5),
//   3.9 at its head (d 1.85), 4.45 at d 2.9, full only at d 7; keel full from d 4.2 to 26, rising to
//   4.5 at the tail (d 38.35), where the APU's exhaust ends the cone;
//   46 windows a side, 0.53 m apart at y 3.66 (d 6.1) to 4.18 (d 30.5), one blank at d 15, the two
//   overwing exits at d 17.1 and 17.8; doors at d 4.75 and 32.1, 0.77 x 1.85 m;
//   the wing read off N12218 from below (31.5 px/m), as the three-view's is 5% short: leading edge d
//   14.55 at the root, 17.4 at the kink (z 5.8), then 27.6 degrees of sweep; trailing edge straight across
//   at d 21.45 to z 5.0; winglets 2.35 m tall, leaning out 7 degrees from a 0.8 m bend;
//   engines at z 4.88, intakes d 13.6, cowl 3.85 m long, 2.17 m wide and 1.9 m tall, flat underneath,
//   0.55 m above the ground; fin from a long fillet (d 28.5 to 32.7) to d 39.4, tailplane to d 39.48;
//   nose wheels d 3.95, main wheels d 19.55 (wheelbase 15.6 m), track 5.72 m.
//
// Fuselage, fairing, fin and winglets are painted by cutting their faces along the exact edges of the
// livery's fields in (d, y), so a field runs on from the one to the other.
//
// Axes as before: nose at -X, +Y up, wheels on y = 0, port is +Z.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { PALETTE, TurnedBuilder, curve, fanTris, lerp, ovalOutline, rod, unit, type P2 } from "./airframeShapes.ts";
import { airLod, type AirEngine } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";

const NOSE_X = 19.74;
const LENGTH = 39.48;
const TOP = 12.55;
/** The model point of (d, y, z). */
const at = (d: number, y: number, z: number): Vec3 => [d - NOSE_X, y, z];

type Knots = Array<[number, number]>;
/** The polyline through the knots, extended flat. */
function line(k: ReadonlyArray<readonly [number, number]>, t: number): number {
  if (t <= k[0]![0]) return k[0]![1];
  for (let i = 0; i + 1 < k.length; i++) if (t <= k[i + 1]![0]) return lerp(k[i]![1], k[i + 1]![1], (t - k[i]![0]) / (k[i + 1]![0] - k[i]![0]));
  return k[k.length - 1]![1];
}

// --- exact paint: faces cut along the fields' edges ---------------------------------------------

/** A half space of (d, y, |z|): a d + b y + c |z| >= e. */
type Half = readonly [a: number, b: number, c: number, e: number];
interface Region { mat: string; d0: number; d1: number; halves: Half[] }
type Poly = Vec3[]; // points in (d, y, |z|)
/** One face of the port side and which way it looks, in (d, y, |z|). */
interface Face { p: Poly; o: Vec3 }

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
/** Everything below a polyline. */
const below = (mat: string, up: Knots): Region[] => band(mat, up, [[up[0]![0], -1], [up[up.length - 1]![0], -1]]);
/** A polyline drawn `w` wide (measured up), its upper edge on the knots. */
const stroke = (mat: string, k: Knots, w: number): Region[] => band(mat, k, k.map(([d, y]): [number, number] => [d, y - w]));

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

/** Draws the faces on both sides, each piece in the first field that holds it, else in `base`. */
function paint(m: MeshBuilder, regions: readonly Region[], base: string, faces: readonly Face[]): void {
  const flat = new Map<string, Face[]>();
  const emit = (mat: string, p: Poly, o: Vec3): void => {
    if (!flat.has(mat)) flat.set(mat, []);
    flat.get(mat)!.push({ p, o });
  };
  for (const { p: poly, o } of faces) {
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
    for (const { p, o } of list) for (const side of [1, -1]) m.facets(mat, fanTris(p.map(([d, y, z]) => at(d, y, side * z))), [o[0], o[1], side * o[2]]);
  }
}

// --- the fuselage ---------------------------------------------------------------------------------

/** A body symmetrical about z = 0: its crown, keel, half width, the height of its widest point and its superellipse exponent (`crownE` above the waist: squarer round the cockpit), by d. */
interface Loft { top: (d: number) => number; bot: (d: number) => number; half: (d: number) => number; waist: (d: number) => number; e: number; crownE?: (d: number) => number }

const TIP_Y = 2.5;
const hull = (): Loft => {
  const top = curve([[0, 2.52], [0.03, 2.65], [0.07, 2.75], [0.2, 2.89], [0.5, 3.1], [0.84, 3.28], [1.18, 3.44], [1.5, 3.6], [1.86, 3.92], [2.05, 4.07], [2.35, 4.24], [2.86, 4.45], [3.53, 4.67], [4.2, 4.84], [4.87, 4.97], [5.54, 5.05], [6.21, 5.12], [7.2, 5.17], [26, 5.57], [28.7, 5.62], [31, 5.68], [32.8, 5.71], [34, 5.7], [36, 5.63], [37.2, 5.53], [38.35, 5.32]]);
  const bot = curve([[0, 2.48], [0.03, 2.38], [0.07, 2.32], [0.2, 2.21], [0.5, 2.03], [0.84, 1.87], [1.34, 1.68], [1.85, 1.54], [2.35, 1.43], [3, 1.31], [3.6, 1.23], [4.5, 1.18], [7, 1.18], [12.6, 1.3], [23.35, 1.53], [26, 1.61], [27.4, 1.74], [28.7, 1.89], [30, 2.06], [31.5, 2.36], [32.75, 2.65], [34, 3], [35.2, 3.36], [36.4, 3.76], [37.6, 4.16], [38.35, 4.5]]);
  const half = curve([[0, 0.02], [0.03, 0.12], [0.07, 0.2], [0.2, 0.33], [0.47, 0.49], [0.7, 0.6], [1.03, 0.735], [1.36, 0.85], [1.7, 0.96], [2.03, 1.055], [2.36, 1.145], [2.69, 1.23], [3.03, 1.31], [3.69, 1.445], [4.36, 1.565], [5.02, 1.665], [5.69, 1.74], [6.35, 1.8], [7.02, 1.84], [8.2, 1.88], [27, 1.88], [28.6, 1.87], [29.8, 1.81], [30.6, 1.73], [31.4, 1.61], [32.2, 1.46], [33, 1.285], [33.8, 1.11], [34.6, 0.94], [35.8, 0.69], [36.6, 0.52], [37.4, 0.35], [38.35, 0.2]]);
  const share = curve([[0, 0.5], [2, 0.5], [7, 0.53], [28, 0.53], [38.35, 0.5]]);
  return { top, bot, half, waist: (d) => lerp(bot(d), top(d), share(d)), e: 2.04, crownE: curve([[0, 2], [1.2, 2.2], [1.9, 2.5], [3, 2.35], [5, 2.12], [8, 2.04]]) };
};
const HULL_STATIONS = [0.015, 0.07, 0.2, 0.45, 0.84, 1.18, 1.5, 1.86, 2.3, 2.95, 3.9, 5.2, 6.6, 8.2, 26, 28.3, 30.4, 32.4, 34.4, 36.4, 38.35];
/** The angles of the section's points from the crown to the keel; the window row falls inside one face. */
const HULL_ANGLES = [90, 78, 66, 54, 42.5, 31, 20.5, 3.5, -11, -24, -37, -50, -63, -76, -90];

/** A line of the hull at d as its faces have it, straight between the stations. */
const onSkin = (f: (d: number) => number, d: number): number => {
  const i = HULL_STATIONS.findIndex((s) => s >= d);
  const [a, b] = [HULL_STATIONS[i - 1]!, HULL_STATIONS[i]!];
  return lerp(f(a), f(b), (d - a) / (b - a));
};
/** A loft's half section at d, from the crown (z = 0) down to the keel (z = 0): (z, y). */
function halfSection(l: Loft, d: number, angles: readonly number[]): P2[] {
  const [top, bot, hw, cy] = [l.top(d), l.bot(d), l.half(d), l.waist(d)];
  return angles.map((deg): P2 => {
    const t = (deg * Math.PI) / 180;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    const e = s > 0 && l.crownE ? l.crownE(d) : l.e;
    const r = Math.pow(Math.pow(c, e) + Math.pow(Math.abs(s), e), -1 / e);
    return [Math.abs(deg) === 90 ? 0 : hw * r * c, cy + (s >= 0 ? top - cy : cy - bot) * r * s];
  });
}

/** The faces of a lofted half shell, four-sided where they are flat enough. */
function shell(l: Loft, ds: readonly number[], angles: readonly number[]): Face[] {
  const secs = ds.map((d) => halfSection(l, d, angles));
  const out: Face[] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const p = (q: number, k: number): Vec3 => [ds[q]!, secs[q]![k]![1], secs[q]![k]![0]];
    for (let k = 0; k + 1 < angles.length; k++) {
      for (const f of flat4(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1))) {
        const n = unit(cross(minus(f[1]!, f[0]!), minus(f[2]!, f[0]!)));
        // outward: away from the axis
        const t = ((angles[k]! + angles[k + 1]!) / 2 / 180) * Math.PI;
        const s = n[1] * Math.sin(t) + n[2] * Math.cos(t) < 0 ? -1 : 1;
        out.push({ p: f, o: [s * n[0], s * n[1], s * n[2]] });
      }
    }
  }
  return out;
}

type Decal = (m: MeshBuilder, mat: string, polys: readonly P2[][], off: number, sides?: readonly number[], small?: boolean) => void;
/**
 * Draws outlines given in (d, y) `off` proud of a skin's sides, cut along the edges of its faces so
 * that they never sink into it. A `small` one (a window) is one flat piece through its corners instead.
 */
function skinDecals(faces: readonly Face[]): Decal {
  const cells = faces.filter((f) => f.o[2] > 0.15).map(({ p: f, o: n }) => {
    const p = f[0]!;
    // `out`: how far sideways a unit off the face is; sideways only, so that the pieces of an outline stay joined across an edge
    return { r: area("", f.map((w): P2 => [w[0], w[1]])), n, out: 1 / Math.max(0.5, n[2]), z: (d: number, y: number): number => p[2] - (n[0] * (d - p[0]) + n[1] * (y - p[1])) / n[2], y0: Math.min(...f.map((w) => w[1])), y1: Math.max(...f.map((w) => w[1])) };
  });
  return (m, mat, polys, off, sides = [1, -1], small = false) => {
    for (const poly of polys) {
      if (small) {
        const pts = poly.map(([d, y]): Vec3 | null => {
          const c = cells.find((k) => k.r.halves.every(([a, b, , e]) => a * d + b * y >= e - 1e-6));
          return c ? [d, y, c.z(d, y) + c.out * off] : null;
        });
        if (pts.every((p) => p !== null)) {
          for (const side of sides) m.facets(mat, fanTris((pts as Vec3[]).map(([d, y, z]) => at(d, y, side * z))), [0, 0, side]);
          continue;
        }
      }
      const [d0, d1, y0, y1] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[1]))];
      for (const c of cells) {
        if (d1 <= c.r.d0 || d0 >= c.r.d1 || y1 <= c.y0 || y0 >= c.y1) continue;
        let held: Poly = poly.map(([d, y]): Vec3 => [d, y, 0]);
        for (const h of c.r.halves) if (held.length >= 3) held = cut(held, h)[0];
        if (held.length < 3) continue;
        const pts = held.map(([d, y]): Vec3 => [d, y, c.z(d, y) + c.out * off]);
        for (const side of sides) m.facets(mat, fanTris(pts.map(([d, y, z]) => at(d, y, side * z))), [c.n[0], c.n[1], side * c.n[2]]);
      }
    }
  };
}

/** The window row's height, climbing with the cabin floor. */
const rowY = (d: number): number => 3.66 + 0.0213 * (d - 6.13);
/** The cabin windows' centres: seventeen, a blank, three, the exits' own two, twenty-four. */
const WINDOWS = [[6.13, 17], [15.44, 3], [18.41, 24]].flatMap(([d, n]) => Array.from({ length: n! }, (_, i) => d! + i * 0.5265));
const EXITS = [17.08, 17.82];
/** The doors: the middle, the sill, the height. */
const DOORS: ReadonlyArray<readonly [number, number]> = [[4.75, 2.69], [32.1, 3.26]];
/** The cargo doors, starboard only: d from, to, sill, head. */
const CARGO: ReadonlyArray<readonly [number, number, number, number]> = [[8.06, 9.27, 1.5, 2.55], [27.2, 28.65, 1.98, 2.95]];
const rect = (d0: number, d1: number, y0: number, y1: number): P2[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle's outline `b` wide, its corners cut by `c`. */
function frame(d0: number, d1: number, y0: number, y1: number, b: number, c: number): P2[][] {
  const ring = (i: number, k: number): P2[] => [[d0 + i + k, y0 + i], [d1 - i - k, y0 + i], [d1 - i, y0 + i + k], [d1 - i, y1 - i - k], [d1 - i - k, y1 - i], [d0 + i + k, y1 - i], [d0 + i, y1 - i - k], [d0 + i, y0 + i + k]];
  const [o, n] = [ring(0, c), ring(b, c * 0.7)];
  return o.map((p, k) => [p, o[(k + 1) % 8]!, n[(k + 1) % 8]!, n[k]!]);
}

/** The six cockpit panes: the two windscreens head-on, (|z|, y), the two side panes a side in (d, y); the lower edge falls to the post between those two. */
function cockpit(): Region[] {
  const front = area("glass", [[0.04, 3.58], [0.74, 3.51], [0.69, 3.88], [0.04, 3.9]]);
  const panes: Region[] = [
    { mat: "glass", d0: 1, d1: 2.4, halves: [...front.halves.map(([a, b, , e]): Half => [0, b, a, e]), [-1, 0, 0, -2.4]] },
    area("glass", [[1.5, 3.6], [2.19, 3.4], [2.45, 3.89], [1.8, 3.89]], [[0, 0.14, 1, 0.79 + 0.14 * 3.52]]),
    area("glass", [[2.29, 3.41], [2.86, 3.63], [2.91, 3.79], [2.83, 3.89], [2.53, 3.89]]),
  ];
  // the panes' bare metal frames, 5 cm wide, which join into the posts between them
  const frames = panes.map((p): Region => ({ mat: "strut", d0: p.d0 - 0.1, d1: p.d1 + 0.1, halves: p.halves.map(([a, b, c, e]): Half => [a, b, c, e - 0.05 * Math.hypot(a, b, c)]) }));
  return [...panes, ...frames];
}

// --- lettering --------------------------------------------------------------------------------------

/** Letters on both sides, reading aft to port and forward to starboard: from d0 to d1, `up` above the window row, h tall. */
interface Letters { text: string; mat: string; d0: number; d1: number; up: number; h: number; bar: number }

function lettering(m: MeshBuilder, on: Decal, l: Letters): void {
  const pitch = (l.d1 - l.d0) / l.text.length;
  const w = pitch * 0.84;
  const strokes: P2[][] = [];
  [...l.text].forEach((ch, i) => {
    const flat = strokeText(ch, i * pitch, 0, l.h, w, 0, false, l.bar);
    // the real lettering is sans serif: an I is its stem alone
    for (let k = 0; k < (ch === "I" ? 6 : flat.length); k += 6) strokes.push([flat[k]!, flat[k + 1]!, flat[k + 2]!, flat[k + 5]!]);
  });
  for (const side of [1, -1]) {
    on(m, l.mat, strokes.map((q) => q.map(([u, v]): P2 => {
      const d = side > 0 ? l.d0 + u : l.d1 - u;
      return [d, rowY(d) + l.up + v];
    })), 0.03, [side], true);
  }
}

// --- surfaces: wing, winglet, tailplane, fin --------------------------------------------------------------

/** One rib: z and the height of its middle, its lean (0 flat, 90 degrees upright), leading edge, chord, thickness. */
interface Rib { z: number; y: number; cant: number; lead: number; chord: number; thick: number }
/** Section points round a rib: chord fraction, height in thicknesses; the first five the upper side. */
const FOIL: ReadonlyArray<readonly [number, number]> = [[0, -0.06], [0.03, 0.24], [0.12, 0.42], [0.36, 0.5], [0.7, 0.3], [1, 0], [0.45, -0.46], [0.06, -0.36]];
const onRib = (r: Rib, f: number, h: number): Vec3 => [r.lead + f * r.chord, r.y + h * r.thick * Math.cos(r.cant), r.z - h * r.thick * Math.sin(r.cant)];

/** The faces between ribs, root to tip, by section edge, and the closed tip. */
function surface(ribs: readonly Rib[]): Array<Face & { rib: number; k: number }> {
  const out: Array<Face & { rib: number; k: number }> = [];
  const n = FOIL.length;
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [a, b] = [ribs[i]!, ribs[i + 1]!];
    const mid = [0, 1, 2].map((w) => (onRib(a, 0.4, 0)[w]! + onRib(b, 0.4, 0)[w]!) / 2) as Vec3;
    for (let k = 0; k < n; k++) {
      const [p, q] = [FOIL[k]!, FOIL[(k + 1) % n]!];
      for (const f of flat4(onRib(a, ...p), onRib(a, ...q), onRib(b, ...q), onRib(b, ...p))) {
        const c = [0, 1, 2].map((w) => f.reduce((s, v) => s + v[w]!, 0) / f.length) as Vec3;
        const nrm = unit(cross(minus(f[1]!, f[0]!), minus(f[2]!, f[0]!)));
        const s = dot(nrm, minus(c, mid)) < 0 ? -1 : 1;
        out.push({ p: f, o: [s * nrm[0], s * nrm[1], s * nrm[2]], rib: i, k });
      }
    }
  }
  const t = ribs[ribs.length - 1]!;
  out.push({ p: FOIL.map(([f, h]) => onRib(t, f, h)), o: [0, Math.sin(t.cant), Math.cos(t.cant)], rib: ribs.length - 1, k: -1 });
  return out;
}

const KINK = 5.8;
const wingLead = (z: number): number => line([[1.4, 14.2], [1.9, 14.55], [4.4, 16.2], [KINK, 17.4], [16.97, 23.24]], z);
const wingTrail = (z: number): number => line([[5, 21.45], [16.97, 24.54]], z);
const wingY = (z: number): number => line([[1.4, 2.32], [1.9, 2.38], [KINK, 2.94], [16.97, 4.3]], z);
const wingThick = (z: number): number => line([[1.4, 1], [1.9, 0.94], [KINK, 0.52], [16.97, 0.15]], z);
const wingRib = (z: number): Rib => ({ z, y: wingY(z), cant: 0.12, lead: wingLead(z), chord: wingTrail(z) - wingLead(z), thick: wingThick(z) });
/** The ribs: the side of the body, the trailing edge's kink, the leading edge's, the slats' ends, the last before the winglet's bend. */
const WING_RIBS = [1.4, 1.9, 3.2, 4.4, 5, KINK, 8.5, 11.2, 13.9, 16.3, 16.97];

/** The winglet: a bend of 0.8 m radius out of the wing's tip, then a straight blade leaning out 7 degrees. */
function wingletRibs(): Rib[] {
  const [r, c0, c1, blade] = [0.8, 0.12, 1.45, 1.665];
  const z = (c: number): number => 16.97 + r * (Math.sin(c) - Math.sin(c0));
  const y = (c: number): number => 4.3 + r * (Math.cos(c0) - Math.cos(c));
  const bend = [0, 0.25, 0.5, 0.75, 1].map((t): Rib => {
    const c = lerp(c0, c1, t);
    return { z: z(c), y: y(c), cant: c, lead: line([[0, 23.24], [0.5, 23.44], [1, 23.72]], t), chord: line([[0, 1.3], [0.5, 1.06], [1, 0.84]], t), thick: lerp(0.15, 0.085, t) };
  });
  const up = [0.9, 1].map((t): Rib => ({ z: z(c1) + t * blade * Math.cos(c1), y: y(c1) + t * blade * Math.sin(c1), cant: c1, lead: t < 1 ? 24.37 : 24.55, chord: t < 1 ? 0.44 : 0.3, thick: lerp(0.085, 0.045, t) }));
  return [...bend, ...up];
}

const tailRib = (z: number): Rib => ({ z, y: 5 + 0.155 * (z - 0.87), cant: 0.155, lead: line([[0, 34.44], [0.87, 34.9], [6.9, 38.14], [7.17, 38.42]], z), chord: 0, thick: lerp(0.5, 0.13, z / 7.17) });
const TAIL_RIBS = [0.15, 0.95, 4, 6.9, 7.17].map((z): Rib => { const r = tailRib(z); return { ...r, chord: line([[0.15, 38.04], [7.17, LENGTH]], z) - r.lead }; });

/** The fin's trailing edge; above the fillet its leading edge runs straight to the tip. */
const finTrail = (y: number): number => 37.9 + (y - 5.97) * 0.228;
/** The fin's rings: y, leading edge, half thickness. */
const FIN_RINGS: ReadonlyArray<readonly [number, number, number]> = [
  [5.3, 27.3, 0.3], [5.66, 28.55, 0.3], [6.35, 30.7, 0.33], [6.95, 32.6, 0.33], [7.33, 33.12, 0.32], [9.8, 35.29, 0.23], [12.2, 37.4, 0.13], [12.45, 37.65, 0.12], [TOP, 37.95, 0.11],
];
/** The fin's section: chord fraction, share of the half thickness; the rudder's hinge at 0.7. */
const FIN_FOIL: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.03, 0.42], [0.12, 0.8], [0.4, 1], [0.7, 0.68], [1, 0.08]];

function finFaces(): Face[] {
  const p = (i: number, k: number): Vec3 => {
    const [y, lead, t] = FIN_RINGS[i]!;
    return [lerp(lead, finTrail(y), FIN_FOIL[k]![0]), y, t * FIN_FOIL[k]![1]];
  };
  const out: Face[] = [];
  for (let i = 0; i + 1 < FIN_RINGS.length; i++) for (let k = 0; k + 1 < FIN_FOIL.length; k++) for (const f of flat4(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k))) {
    const n = unit(cross(minus(f[1]!, f[0]!), minus(f[2]!, f[0]!)));
    const s = n[2] < 0 ? -1 : 1;
    out.push({ p: f, o: [s * n[0], s * n[1], s * n[2]] });
  }
  return out;
}

/** A dark line on the upper side of a wing between two ribs' (z, chord fraction), `w` wide. */
function seamOn(m: MeshBuilder, mat: string, ribs: readonly Rib[], from: P2, to: P2, w: number): void {
  const at2 = ([z, f]: P2, dd: number): Vec3 => {
    const i = Math.max(0, Math.min(ribs.length - 2, ribs.findIndex((_r, k) => k + 1 < ribs.length && z <= ribs[k + 1]!.z + 1e-9)));
    const [a, b] = [ribs[i]!, ribs[i + 1]!];
    const t = (z - a.z) / (b.z - a.z);
    const [p, q] = [a, b].map((r) => onRib(r, f + dd / r.chord, line(FOIL.slice(0, 6), f + dd / r.chord) + 0.012 / r.thick)) as [Vec3, Vec3];
    return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  };
  // split where the section or the ribs bend
  const cuts = [0, 1];
  for (const [f] of FOIL.slice(0, 6)) if ((f - from[1]) * (f - to[1]) < -1e-9) cuts.push((f - from[1]) / (to[1] - from[1]));
  for (const r of ribs) if ((r.z - from[0]) * (r.z - to[0]) < -1e-9) cuts.push((r.z - from[0]) / (to[0] - from[0]));
  cuts.sort((a, b) => a - b);
  const along = Math.abs(to[0] - from[0]) > 0.3;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = (t: number): P2 => [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
    const [a, b] = [p(cuts[i]!), p(cuts[i + 1]!)];
    const q = along
      ? [at2(a, 0), at2(b, 0), at2(b, w), at2(a, w)]
      : [at2([a[0] - w / 2, a[1]], 0), at2([b[0] - w / 2, b[1]], 0), at2([b[0] + w / 2, b[1]], 0), at2([a[0] + w / 2, a[1]], 0)];
    for (const side of [1, -1]) m.facets(mat, fanTris(q.map(([d, y, z]) => at(d, y, side * z))), [0, 1, 0]);
  }
}

/** A thin upright plate about z: its outline in (d, y), convex, `w` thick. */
function plate(m: MeshBuilder, mat: string, o: P2[], z: number, w: number): void {
  for (const s of [1, -1]) m.facets(mat, fanTris(o.map(([d, y]) => at(d, y, z + (s * w) / 2))), [0, 0, s]);
  const c = [0, 1].map((k) => o.reduce((s, p) => s + p[k]!, 0) / o.length);
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length]!;
    const [nd, ny] = [q[1] - p[1], p[0] - q[0]];
    const s = nd * (p[0] - c[0]!) + ny * (p[1] - c[1]!) < 0 ? -1 : 1;
    m.facets(mat, fanTris([at(p[0], p[1], z - w / 2), at(q[0], q[1], z - w / 2), at(q[0], q[1], z + w / 2), at(p[0], p[1], z + w / 2)]), [s * nd, s * ny, 0]);
  });
}

// --- the engines: CFM56-7B --------------------------------------------------------------------------------

const ENGINE = { z: 4.88, y: 1.5, d: 13.6, back: 17.45 };
const ENGINE_SIDES = 24;
/** The cowl: metres behind the lip, radius, how far its underside is flattened. */
const COWL: ReadonlyArray<readonly [number, number, number]> = [[0.14, 0.97, 1], [0.5, 1.06, 1], [1.3, 1.1, 0.95], [2.3, 1.07, 0.7], [3.2, 0.95, 0.35], [3.85, 0.81, 0]];

/** A ring of the engine: below the axis flattened and squared, the accessories' bulge of the cowl. */
function engineRing(d: number, r: number, flat: number, z: number): Vec3[] {
  return Array.from({ length: ENGINE_SIDES }, (_, k) => {
    const t = ((k + 0.5) / ENGINE_SIDES) * 2 * Math.PI;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const e = 2 + 0.9 * flat;
    const q = s < 0 ? Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e) : 1;
    return at(ENGINE.d + d, ENGINE.y + r * q * s * (s < 0 ? 1 - 0.13 * flat : 0.98), z + r * (1 + 0.03 * flat) * q * c);
  });
}

function engine(m: MeshBuilder, l: Livery, side: number): void {
  const z = side * ENGINE.z;
  /** The rings joined, facing away from the axis (`out` 1) or towards it (-1), and as `face` says along d. */
  const turned = (mat: string, prof: ReadonlyArray<readonly [number, number, number]>, out: number, face = 0): void => {
    const rs = prof.map(([d, r, f]) => engineRing(d, r, f, z));
    for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < ENGINE_SIDES; k++) {
      const j = (k + 1) % ENGINE_SIDES;
      const t = ((k + 1) / ENGINE_SIDES) * 2 * Math.PI;
      m.facets(mat, [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [face, out * Math.sin(t), out * Math.cos(t)]);
    }
  };
  const cone = (mat: string, d: number, r: number, tip: number, face: number): void => {
    const rs = engineRing(d, r, 0, z);
    for (let k = 0; k < ENGINE_SIDES; k++) {
      const t = ((k + 1) / ENGINE_SIDES) * 2 * Math.PI;
      m.facets(mat, [rs[k]!, rs[(k + 1) % ENGINE_SIDES]!, at(ENGINE.d + tip, ENGINE.y, z)], [face, 0.5 * Math.sin(t), 0.5 * Math.cos(t)]);
    }
  };
  if (side > 0) m.scope("cowl", () => {
    // painted for both engines at once
    const rs = COWL.map(([d, r, f]) => engineRing(d, r, f, ENGINE.z).map(([x, y, zz]): Vec3 => [x + NOSE_X, y, zz]));
    const faces: Face[] = [];
    for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < ENGINE_SIDES; k++) {
      const j = (k + 1) % ENGINE_SIDES;
      const t = ((k + 1) / ENGINE_SIDES) * 2 * Math.PI;
      for (const p of flat4(rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i + 1]![k]!)) faces.push({ p, o: [0, Math.sin(t), Math.cos(t)] });
    }
    paint(m, l.cowlFields ?? [], l.cowl, faces);
  });
  m.scope("intake", () => {
    turned("lip", [[0.14, 0.97, 1], [0.03, 0.92, 1]], 1, -0.6);
    turned("lip", [[0.03, 0.92, 1], [0, 0.85, 0.9]], 0, -1);
    turned("lip", [[0, 0.85, 0.9], [0.12, 0.78, 0.6]], -1);
    turned("duct", [[0.12, 0.78, 0.6], [0.75, 0.78, 0]], -1);
    cone("slot", 0.75, 0.78, 0.75, -1);
    // the fan's 24 blades, the spinner and its white comma
    const blades: Vec3[] = [];
    const p = (d: number, r: number, t: number): Vec3 => at(ENGINE.d + d, ENGINE.y + r * Math.sin(t), z + r * Math.cos(t));
    for (let k = 0; k < 24; k++) {
      const t = (k / 24) * 2 * Math.PI;
      blades.push(p(0.7, 0.24, t), p(0.7, 0.755, t + 0.06), p(0.7, 0.755, t + 0.2));
    }
    m.facets("blade", blades, [-1, 0, 0]);
    cone("spinner", 0.68, 0.26, 0.34, -1);
    m.facets("white", [p(0.5, 0.125, 0.5), p(0.575, 0.19, 1.1), p(0.5, 0.14, 1.5), p(0.5, 0.14, 1.5), p(0.575, 0.19, 1.1), p(0.545, 0.175, 2.1)], [-1, 0.2, 0]);
  });
  m.scope("exhaust", () => {
    turned("slot", [[3.85, 0.81, 0], [3.75, 0.58, 0]], 0, 1);
    turned("core", [[3.4, 0.62, 0], [4.15, 0.55, 0], [4.9, 0.42, 0]], 1);
    turned("slot", [[4.9, 0.42, 0], [4.85, 0.28, 0]], 0, 1);
    cone("core", 4.84, 0.29, 5.45, 1);
  });
  // the strake on the inboard shoulder
  m.scope("strake", () => {
    const [c, s] = [-side * Math.cos(0.85), Math.sin(0.85)];
    const q = (d: number, r: number, k: number): Vec3 => at(ENGINE.d + d, ENGINE.y + r * s + k * 0.02 * c, z + r * c - k * 0.02 * s);
    const o: P2[] = [[0.75, 1], [1.75, 1], [1.75, 1.36], [1.45, 1.38]];
    for (const k of [1, -1]) m.facets(l.cowl, fanTris(o.map(([d, r]) => q(d, r, k))), [0, k * c, -k * s]);
    for (const [[a, b], n] of [[[3, 0], [-1, 0.5 * s, 0.5 * c]], [[2, 3], [0, s, c]], [[1, 2], [1, 0, 0]]] as Array<[[number, number], Vec3]>) {
      m.facets(l.cowl, fanTris([q(...o[a]!, 1), q(...o[b]!, 1), q(...o[b]!, -1), q(...o[a]!, -1)]), n);
    }
  });
}

/** The pylon: a slim blade from the cowl's shoulder over the wing's leading edge and back under the wing. */
function pylon(m: MeshBuilder, side: number): void {
  const z = ENGINE.z;
  const lead = wingLead(z);
  const under = (d: number): number => { const r = wingRib(z); const f = (d - r.lead) / r.chord; return r.y - r.thick * (f < 0.45 ? 0.4 : 0.4 * (1 - f) / 0.55) + 0.03; };
  // (d, y, half width), the upper line from its nose to the wing, then the lower one back
  const up: Array<[number, number, number]> = [[14.5, 2.45, 0.03], [15.2, 2.68, 0.16], [lead + 0.1, wingY(z) + 0.1, 0.2], [lead + 0.7, wingY(z) + 0.12, 0.2], [20.3, under(20.3), 0.05]];
  const low: Array<[number, number, number]> = [[14.5, 2.4, 0.03], [15.2, 2.3, 0.16], [lead + 0.1, 2.05, 0.2], [17.4, 1.95, 0.2], [20.3, under(20.3) - 0.06, 0.05]];
  for (let i = 0; i + 1 < up.length; i++) {
    for (const s of [1, -1]) m.facets("white", fanTris([up[i]!, up[i + 1]!, low[i + 1]!, low[i]!].map(([d, y, w]) => at(d, y, side * z + s * w))), [0, 0, s]);
    for (const [row, s] of [[up, 1], [low, -1]] as const) {
      const [a, b] = [row[i]!, row[i + 1]!];
      m.facets("white", fanTris([at(a[0], a[1], side * z - a[2]), at(b[0], b[1], side * z - b[2]), at(b[0], b[1], side * z + b[2]), at(a[0], a[1], side * z + a[2])]), [0, s, 0]);
    }
  }
}

/** The three fairings a side of the flaps' tracks: z, d from, d to. */
const TRACKS: ReadonlyArray<readonly [number, number, number]> = [[3.98, 19.2, 22.25], [6.27, 19.5, 22.65], [8.9, 20.3, 23.35]];

function trackFairing(m: MeshBuilder, z: number, d0: number, d1: number, side: number): void {
  const n = 8;
  const r = wingRib(z);
  const y0 = r.y - 0.3 * r.thick;
  const ring = (d: number, k: number, y: number): Vec3[] => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    return at(d, y + 0.27 * k * Math.sin(t), side * z + 0.19 * k * Math.cos(t));
  });
  const L = d1 - d0;
  const rs = [ring(d0 + 0.14 * L, 0.55, y0 - 0.06), ring(d0 + 0.35 * L, 0.95, y0 - 0.12), ring(d0 + 0.6 * L, 1, y0 - 0.12), ring(d0 + 0.85 * L, 0.55, y0 - 0.02)];
  for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI;
    m.facets("alloy", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [0, Math.sin(t), Math.cos(t)]);
  }
  for (const [q, tip, dir] of [[rs[0]!, at(d0, y0, side * z), -1], [rs[3]!, at(d1, y0 + 0.06, side * z), 1]] as const) {
    for (let k = 0; k < n; k++) { const t = ((k + 1) / n) * 2 * Math.PI; m.facets("alloy", [q[k]!, q[(k + 1) % n]!, tip], [dir, 0.5 * Math.sin(t), 0.5 * Math.cos(t)]); }
  }
}

// --- the liveries -----------------------------------------------------------------------------------------

/** An airline's 737-800, as photographed. */
interface Livery {
  title: string;
  colors: Record<string, MaterialSpec>;
  /** The fields of the hull and the belly fairing, of the fin and of the winglets: the first that holds a point wins, the rest takes the base. */
  hull?: Region[];
  hullBase: string;
  fin?: Region[];
  finBase: string;
  winglet: string;
  wingletFields?: Region[];
  cowl: string;
  cowlFields?: Region[];
  /** The nose gear's doors, white without it. */
  gearDoor?: string;
  /** Emblems laid on the fin: convex outlines in (d, y), later ones over earlier ones. */
  art?: Array<{ mat: string; polys: P2[][] }>;
  /** The same laid on the hull's sides, under the windows. */
  hullArt?: Array<{ mat: string; polys: P2[][] }>;
  /** The registration only: the airliners carry no airline titles (the aircraft skill). */
  letters?: Letters[];
  /** Small flags behind the registration: a field a colour, [d0, d1, up, up] over the window row. */
  flags?: Array<{ mat: string; at: [d0: number, d1: number, y0: number, y1: number] }>;
  /** The colour of the door outlines and of the front door's panel. */
  seam: string;
  door?: string;
  /** The satellite aerial's hump on the crown. */
  dome?: boolean;
  /** The distant model's fields, where they are other than the full model's. */
  farHull?: Region[];
  farFin?: Region[];
  farFinBase?: string;
}

const WHITE = "#eff0ef";

function southwest(): Livery {
  // N8309C, the Heart scheme: blue all over, the yellow and red swept up from the belly into the fin, silver lines between
  const front: Knots = [[25.1, 1.2], [26.4, 2.3], [27.8, 3.35], [29, 4.5], [29.9, 5.5], [30.65, 6.35], [31.3, 7.1]];
  const mid: Knots = [[27, 1.4], [28.4, 2.3], [29.7, 3.3], [31.1, 4.5], [32.4, 5.8], [34.3, 7.75], [36.4, 10.4], [38.9, 13.2]];
  const rear: Knots = [[29.8, 1.6], [31.8, 2.75], [33.5, 3.6], [35.1, 4.55], [36.6, 5.8], [38.6, 7.7]];
  const field = [
    ...stroke("wnSilver", front, 0.22),
    ...stroke("wnSilver", mid, 0.2),
    ...stroke("wnSilver", rear, 0.17),
    ...below("wnBlue", rear),
    ...below("wnRed", [...mid, [39.6, 14]]),
    ...below("wnYellow", [...front, [31.31, 14], [39.6, 14]]),
  ];
  return {
    title: "Southwest",
    colors: {
      wnBlue: { color: "#2a47b3", roughness: 0.4 }, wnRed: { color: "#cf1f2b", roughness: 0.4 },
      wnYellow: { color: "#f9b31c", roughness: 0.4 }, wnSilver: { color: "#d8dbe0", roughness: 0.4 },
      usRed: { color: "#b3283a", roughness: 0.4 }, usBlue: { color: "#1a2654", roughness: 0.4 },
    },
    hull: field, hullBase: "wnBlue", fin: field, finBase: "wnBlue", cowl: "wnBlue",
    winglet: "wnRed",
    wingletFields: [
      ...stroke("wnSilver", [[23.2, 4.3], [23.78, 5], [24.9, 6.9]], 0.16),
      ...below("wnBlue", [[23.6, 4.1], [24.2, 4.5], [24.9, 5.4]]),
      area("wnYellow", [[22, 4], [23.2, 4.3], [23.78, 5], [24.9, 6.9], [22, 6.9]]),
    ],
    letters: [{ text: "N8309C", mat: "wnBlue", d0: 29.3, d1: 30.95, up: 0.42, h: 0.34, bar: 0.075 }],
    seam: "wnSilver", door: "wnBlue", dome: true, gearDoor: "wnBlue",
    farHull: [...below("wnBlue", rear), ...below("wnRed", mid), ...below("wnYellow", front.slice(0, 5))],
    art: [
      { mat: "white", polys: [rect(32.3, 32.95, 6.2, 6.58)] },
      { mat: "usRed", polys: [rect(32.3, 32.95, 6.2, 6.25), rect(32.3, 32.95, 6.33, 6.38), rect(32.58, 32.95, 6.46, 6.51)] },
      { mat: "usBlue", polys: [rect(32.3, 32.57, 6.4, 6.58)] },
    ],
    farFinBase: "wnYellow",
    farFin: [area("wnRed", [[32.1, 5.3], [38.9, 13.2], [41, 13.2], [41, 5.3]])],
  };
}

/** The fin's straight leading edge carried on down into the fillet. */
const finLead = (y: number): number => 33.12 + (y - 7.33) * 0.879;
/** A point of the photograph of N37267's fin as (d, y): by its height and its share of the chord there, as the camera stood ahead. */
const globe = ([x, v]: P2): P2 => {
  const y = 5.65 + (375 - v) / 25.4;
  const lead = 1057 - (v - 257) * 1.036;
  const f = (x - lead) / (1139 - (v - 240) * 0.347 - lead);
  return [lerp(finLead(y), finTrail(y), f), y];
};

function united(): Livery {
  // N37267, the 2019 scheme: white over grey with the navy line swooping down round the nose, the sky blue globe on the fin
  const swoop: Knots = [[1.7, 1.5], [2.4, 1.78], [3.3, 2.12], [4.6, 2.48], [6.2, 2.75], [8.5, 2.9], [12, 2.97], [28.5, 3.32], [31, 3.55], [34, 3.95], [38.4, 4.75]];
  /** The sky blue bars between the navy arcs, as the photograph has them, ring by ring. */
  const bars: P2[][] = [
    [[1018, 296], [1024, 291], [1030, 297], [1022, 300]], [[1026, 288], [1030, 284], [1038, 292], [1033, 296]], [[1034, 281], [1038, 277], [1044, 284], [1041, 289]], [[1041, 274], [1045, 270], [1048, 276], [1046, 281]],
    [[1004, 311], [1010, 307], [1016, 333], [1007, 333]], [[1022, 305], [1028, 303], [1039, 331], [1030, 332]], [[1034, 302], [1040, 299], [1057, 325], [1049, 329]], [[1043, 296], [1047, 292], [1066, 314], [1060, 321]],
    [[1050, 287], [1052, 283], [1070, 301], [1068, 309]], [[1052, 280], [1053, 275], [1068, 286], [1070, 294]], [[1052, 270], [1052, 266], [1062, 275], [1066, 282]],
    [[980, 336], [989, 336], [987, 362], [977, 360]], [[1008, 340], [1017, 340], [1020, 367], [1009, 367]], [[1032, 340], [1041, 338], [1048, 364], [1038, 366]], [[1051, 335], [1059, 331], [1070, 353], [1061, 359]],
    [[1064, 327], [1070, 321], [1081, 341], [1076, 348]], [[1073, 315], [1075, 307], [1086, 323], [1084, 333]], [[1075, 300], [1076, 292], [1084, 303], [1086, 312]], [[1074, 285], [1073, 280], [1081, 291], [1083, 297]],
    [[1040, 372], [1049, 370], [1051, 381], [1040, 379]], [[1062, 366], [1072, 360], [1079, 380], [1066, 383]], [[1078, 354], [1085, 345], [1094, 362], [1087, 376]], [[1087, 340], [1089, 327], [1097, 342], [1096, 356]], [[1090, 320], [1090, 310], [1097, 325], [1098, 334]],
  ];
  /** A line `w` pixels wide along the points, widening away from the arcs' middle. */
  const arc = (pts: P2[], w: number): P2[][] => {
    const out = pts.map(([x, y]): P2 => { const l = Math.hypot(x - 1015, y - 290); return [x + ((x - 1015) / l) * w, y + ((y - 290) / l) * w]; });
    return pts.slice(1).map((q, k) => [pts[k]!, q, out[k + 1]!, out[k]!]);
  };
  const rim: P2[] = [[1090, 380], [1101, 350], [1102, 335], [1096, 305], [1082, 277], [1060, 258]];
  const sky = [
    ...bars, ...arc([[1008, 304], [1032, 301], [1046, 289], [1050, 270], [1051, 263]], 2.5), ...arc([[981, 332], [1020, 337], [1055, 328], [1073, 302], [1070, 280], [1056, 262]], 2.5),
    ...arc([[1010, 370], [1062, 360], [1087, 327], [1086, 297], [1071, 271]], 2.5), ...arc(rim, 3.5),
  ];
  const white = arc(rim.map(([x, y]): P2 => { const l = Math.hypot(x - 1015, y - 290); return [x + ((x - 1015) / l) * 4, y + ((y - 290) / l) * 4]; }), 1.3);
  return {
    title: "United",
    colors: {
      uaBlue: { color: "#0f45a8", roughness: 0.4 }, uaSky: { color: "#6cc5e9", roughness: 0.4 },
      uaGrey: { color: "#b4b3ae", roughness: 0.45 }, uaNavy: { color: "#10204a", roughness: 0.4 }, usRed: { color: "#b3283a", roughness: 0.4 },
    },
    hull: [...stroke("uaNavy", swoop, 0.085), ...below("uaGrey", swoop), area("uaGrey", [[0.9, -1], [1.72, -1], [1.72, 1.52], [0.9, 0.9]])], hullBase: "white",
    fin: [area("white", [[26, 5], [finLead(5), 5], [finLead(7.7), 7.7], [26, 7.7]])], finBase: "uaBlue",
    art: [{ mat: "uaSky", polys: sky.map((q) => q.map(globe)) }, { mat: "white", polys: white.map((q) => q.map(globe)) }],
    cowl: "uaBlue", winglet: "uaBlue",
    letters: [{ text: "N37267", mat: "slot", d0: 27.7, d1: 29.6, up: 0.42, h: 0.34, bar: 0.075 }],
    flags: [{ mat: "usRed", at: [29.85, 30.4, 0.45, 0.78] }, { mat: "uaNavy", at: [29.85, 30.08, 0.62, 0.78] }],
    seam: "seam", dome: true,
    farHull: below("uaGrey", swoop.slice(2)),
    farFin: [area("white", [[26, 5], [finLead(5), 5], [finLead(7.7), 7.7], [26, 7.7]]), area("uaSky", ([[985, 372], [1098, 360], [1060, 260]] as P2[]).map(globe))],
  };
}

function klm(): Livery {
  // PH-BXZ: bright blue, its dark edge dipping to the chin, a light grey belly, a white fin with the blue crown, white engines and winglets
  const low: Knots = [[1, 1.72], [1.8, 1.72], [3, 1.9], [4.75, 2.14], [6.5, 2.34], [9, 2.64], [12, 2.86], [15, 2.97], [26, 3.1], [31, 3.2], [33.5, 3.48], [36, 4], [38.4, 4.75]];
  const [cd, cy] = [36.15, 8.85];
  const at2 = (pts: P2[]): P2[] => pts.map(([u, v]) => [cd + u, cy + v]);
  return {
    title: "KLM",
    colors: { klBlue: { color: "#1292de", roughness: 0.4 }, klDark: { color: "#122a7c", roughness: 0.4 }, klGrey: { color: "#dcdedf", roughness: 0.4 }, usRed: { color: "#b3283a", roughness: 0.4 } },
    hull: [...stroke("klDark", low, 0.19), ...below("klGrey", low)], hullBase: "klBlue", finBase: "white", cowl: "klGrey", winglet: "klGrey",
    art: [{ mat: "klBlue", polys: [
      at2(rect(-0.52, 0.52, -0.42, -0.2)),
      ...[[-0.5, 0.08], [-0.17, 0.13], [0.17, 0.13], [0.5, 0.08]].map(([u, v]) => at2(ovalOutline(u!, v!, 0.14, 0.2, 8))),
      at2(rect(-0.05, 0.05, 0.36, 0.68)), at2(rect(-0.14, -0.05, 0.47, 0.57)), at2(rect(0.05, 0.14, 0.47, 0.57)),
    ] }],
    letters: [{ text: "PH-BXZ", mat: "white", d0: 27.5, d1: 29.45, up: 0.42, h: 0.34, bar: 0.075 }],
    flags: [{ mat: "usRed", at: [29.7, 30.2, 0.64, 0.75] }, { mat: "white", at: [29.7, 30.2, 0.53, 0.64] }, { mat: "klDark", at: [29.7, 30.2, 0.42, 0.53] }, { mat: "klDark", at: [30.45, 30.95, 0.42, 0.75] }],
    seam: "klGrey", door: "klBlue",
    farHull: below("klGrey", low.slice(2)),
    farFin: [area("klBlue", at2([[-0.55, -0.4], [0.55, -0.4], [0.65, 0.3], [0, 0.6], [-0.65, 0.3]]))],
  };
}

/** A point of EI-DYV's side photograph on the fin as (d, y). */
const harp = (pts: P2[]): P2[] => pts.map(([x, y]) => [(x - 22) / 21.85 - 0.25, 5.7 + (258 - y) / 22.3]);

function ryanair(): Livery {
  // EI-DYV: white over navy with the yellow line between, rising from behind the radome to the tail; the navy fin's yellow harp; engines in the same three colours
  const edge: Knots = [[1.2, 1.45], [1.6, 1.62], [2.85, 1.99], [4.35, 2.26], [7.4, 2.55], [11, 2.82], [15, 3.07], [27.6, 3.48], [32.1, 3.83], [34.4, 4.15], [38.4, 4.9]];
  return {
    title: "Ryanair",
    colors: { frBlue: { color: "#152a62", roughness: 0.4 }, frYellow: { color: "#f2bd1d", roughness: 0.4 }, ieOrange: { color: "#ee7a33", roughness: 0.4 }, ieGreen: { color: "#1c4b38", roughness: 0.4 } },
    hull: [...stroke("frYellow", edge, 0.2), ...below("frBlue", edge)], hullBase: "white", finBase: "frBlue", winglet: "frBlue",
    cowl: "white", cowlFields: [area("frYellow", [[13, 1.2], [18, 1.2], [18, 1.36], [13, 1.36]]), area("frBlue", [[13, 0], [18, 0], [18, 1.2], [13, 1.2]])],
    gearDoor: "frBlue",
    art: [{ mat: "frYellow", polys: ([
      [[800, 173], [804, 170], [810, 171], [812, 176], [808, 180], [801, 179]], [[803, 179], [812, 178], [811, 187], [797, 187]],
      [[797, 187], [811, 187], [812, 195], [800, 199]], [[800, 199], [812, 195], [821, 206], [808, 210]], [[808, 210], [821, 206], [832, 217], [822, 219]], [[822, 219], [832, 217], [839, 241], [834, 235]],
      [[811, 182], [816, 172], [823, 168], [823, 180], [815, 183]], [[823, 168], [831, 168], [839, 171.5], [838, 181], [823, 180]], [[839, 171.5], [854, 176], [852, 182], [838, 181]], [[854, 176], [867, 175], [861, 179.5], [852, 182]],
      [[825, 184], [829, 183], [824, 203], [821.5, 202]], [[834, 185], [838, 184], [829.5, 211], [827, 210]], [[843, 186], [847.5, 185], [834.5, 219.5], [832, 219]], [[853, 187], [857.5, 186], [840, 230], [838, 229]],
    ] as P2[][]).map(harp) }],
    letters: [{ text: "EI-DYV", mat: "slot", d0: 28.95, d1: 30.35, up: 0.36, h: 0.31, bar: 0.06 }],
    flags: [{ mat: "ieGreen", at: [28.1, 28.3, 0.36, 0.67] }, { mat: "ieOrange", at: [28.5, 28.7, 0.36, 0.67] }],
    seam: "seam",
    farHull: below("frBlue", [[3, 2.3], [28, 2.4], [33, 3.1], [39, 4.2]]),
    farFin: [area("frYellow", harp([[801, 172], [862, 177], [838, 236]]))],
  };
}

function turkish(): Livery {
  // TC-JHO: white over a grey keel, the grey tulip on the rear cabin, the red fin and winglets with the white bird in its ring; photograph 26.95 px/m, the nose at x 18
  const fin = ([x, y]: P2): P2 => [(x - 18) / 26.95 - 0.12, 5.7 + (462 - y) / 25.8];
  const body = ([x, y]: P2): P2 => { const d = (x - 18) / 26.95; return [d, rowY(d) + (479 + 0.0485 * (x - 650) - y) / 26]; };
  const [o, i] = [
    ([[1010, 359], [985, 368], [968, 383], [962, 398], [966, 411]] as P2[]).map(fin),
    ([[1008, 362], [998, 376], [995, 395], [996, 405], [1000, 417]] as P2[]).map(fin),
  ];
  const ring = (r0: number, r1: number): P2[][] => Array.from({ length: 24 }, (_, k): P2[] => {
    const p = (r: number, j: number): P2 => fin([984 + r * Math.cos((j * Math.PI) / 12), 408 - r * Math.sin((j * Math.PI) / 12)]);
    return [p(r0, k), p(r1, k), p(r1, k + 1), p(r0, k + 1)];
  });
  /** A petal by its x and its upper and lower edges. */
  const petal = (k: Array<[number, number, number]>): P2[][] => k.slice(1).map((b, n) => { const a = k[n]!; return ([[a[0], a[2]], [b[0], b[2]], [b[0], b[1]], [a[0], a[1]]] as P2[]).map(body); });
  const disc = (r: number): P2[] => ovalOutline(24.0, 5.42, r, r, 12);
  return {
    title: "Turkish",
    colors: { tkRed: { color: "#cf1b28", roughness: 0.4 }, tkGrey: { color: "#9a9d9e", roughness: 0.45 }, tkTulip: { color: "#c6c8cb", roughness: 0.42 } },
    hull: below("tkGrey", [[1.55, 1.58], [4, 1.95], [13, 2.15], [24, 2.3], [31.5, 2.42]]), hullBase: "white", finBase: "tkRed", cowl: "white", winglet: "tkRed",
    wingletFields: [area("white", [[23.9, 5.2], [24.2, 5.15], [24.05, 5.42], [24.1, 5.68], [23.88, 5.5]]), area("tkRed", disc(0.3)), area("white", disc(0.36))],
    art: [{ mat: "white", polys: [
      ...ring(56, 61.5), ...[0, 1, 2, 3].map((k): P2[] => [o[k]!, o[k + 1]!, i[k + 1]!, i[k]!]),
      ...([[[966, 411], [972, 417], [976, 428.5], [1000, 417], [996, 405]], [[931, 416], [972, 417], [976, 428.5], [935, 419]], [[976, 428.5], [1026, 443], [1012, 430], [1000, 417]], [[1026, 443], [1034, 440], [1012, 430]]] as P2[][]).map((q) => q.map(fin)),
    ] }],
    hullArt: [{ mat: "tkTulip", polys: [
      ...petal([[648, 495, 500], [665, 491, 515], [690, 494, 521], [720, 498, 519], [750, 491, 507], [775, 474, 492], [800, 446, 466], [811, 431, 436]]),
      ...petal([[653, 482, 484], [672, 470, 481], [700, 473, 485], [725, 480, 489], [745, 474, 486], [765, 455, 473], [779, 438, 442]]),
    ] }],
    letters: [{ text: "TC-JHO", mat: "slot", d0: 32.8, d1: 34.5, up: 0.3, h: 0.33, bar: 0.065 }],
    flags: [{ mat: "tkRed", at: [18.95, 19.5, 0.3, 0.62] }, { mat: "white", at: [19.1, 19.26, 0.39, 0.53] }],
    seam: "seam",
    farHull: [],
    farFin: [area("white", ([[1006, 362], [964, 390], [966, 411], [940, 418], [1026, 442], [998, 400]] as P2[]).filter((_, k) => k !== 3 && k !== 5).map(fin))],
  };
}

/** The liveries by value; the first, the neutral scheme of the first model, is the default. */
const LIVERIES: Record<string, () => Livery> = {
  neutral: () => ({ title: "Neutral", colors: {}, hullBase: "white", finBase: "navy", cowl: "white", winglet: "navy", seam: "seam" }),
  ryanair, southwest, united, klm, turkish,
};
const TITLES: Array<[string, string]> = [["neutral", "Neutral"], ["ryanair", "Ryanair"], ["southwest", "Southwest"], ["united", "United"], ["klm", "KLM"], ["turkish", "Turkish"]];
export const B737_PARAMS: readonly ParamSpec[] = [{ name: "livery", title: "Livery", default: "neutral", values: TITLES.map(([value, title]) => ({ value, title })) }];

const OWN: Record<string, MaterialSpec> = {
  white: { color: WHITE, roughness: 0.4 },
  slot: { color: "#1e2529", roughness: 0.6 },
  seam: { color: "#a3a8ae", roughness: 0.5 },
  wingLine: { color: "#7d838a", roughness: 0.55 },
  wingGrey: { color: "#9fa4aa", roughness: 0.5 },
  lip: { color: "#d3d6da", metallic: 0.3, roughness: 0.35 },
  duct: { color: "#70757b", roughness: 0.55 },
  blade: { color: "#3d4248", metallic: 0.2, roughness: 0.45 },
  spinner: { color: "#33373c", roughness: 0.5 },
  core: { color: "#5e5c5a", metallic: 0.25, roughness: 0.45 },
  strut: { color: "#c9ccd0", metallic: 0.1, roughness: 0.5 },
  piston: { color: "#e2e5e8", metallic: 0.3, roughness: 0.3 },
  hub: { color: "#d2d5d8", roughness: 0.5 },
  lamp: { color: "#f4f1e2", roughness: 0.3 },
  navRed: { color: "#d81e28", roughness: 0.3 },
  navGreen: { color: "#1fa35a", roughness: 0.3 },
};
const paletteOf = (l: Livery): Record<string, MaterialSpec> => {
  const p: Record<string, MaterialSpec> = { ...PALETTE, ...OWN, ...l.colors };
  // the front door is a panel of its own in the hull's colour
  return { ...p, door: l.door ? p[l.door]! : { color: "#e9ebec", roughness: 0.42 } };
};

// --- the assembled airframe -----------------------------------------------------------------------------------

/** An outline seen from below, (d, |z|), painted on the underside. */
const underside = (mat: string, pts: P2[], top: number): Region => {
  const r = area(mat, pts);
  return { ...r, halves: [...r.halves.map(([a, b, , e]): Half => [a, 0, b, e]), [0, -1, 0, -top]] };
};
/** The nose gear's open bay, and the round wells the main wheels close themselves: the 737 has no main gear doors. */
const NOSE_BAY = underside("slot", [[2.55, -0.1], [4.1, -0.1], [4.1, 0.29], [2.55, 0.29]], 1.9);
const WHEEL_WELL = underside("slot", ovalOutline(19.6, 0.74, 0.56, 0.56, 14), 1.7);

/** The belly fairing round the wing box, flat underneath. */
const fairing = (): Loft => ({
  top: curve([[13.3, 1.75], [14.2, 2.35], [15.5, 2.75], [18, 2.95], [21, 2.8], [22.4, 2.45], [23.5, 1.95]]),
  bot: curve([[13.3, 1.42], [14.2, 1.28], [15.5, 1.2], [20, 1.24], [22, 1.36], [23.5, 1.62]]),
  half: curve([[13.3, 0.7], [14.2, 1.62], [15.5, 1.93], [18, 1.99], [21, 1.97], [22.4, 1.7], [23.5, 0.7]]),
  waist: curve([[13.3, 1.56], [15.5, 1.95], [21, 1.95], [23.5, 1.78]]), e: 3,
});
const FAIRING_STATIONS = [13.3, 14.2, 15.5, 18, 21, 22.4, 23.5];
const FAIRING_ANGLES = [70, 45, 22, 0, -22, -40, -55, -72, -90];

function airframe(m: MeshBuilder, l: Livery): void {
  const skin = shell(hull(), HULL_STATIONS, HULL_ANGLES);
  const on = skinDecals(skin);
  m.scope("fuselage", () => {
    m.scope("skin", () => {
      const h = hull();
      const tail = area("strut", [[37.95, 3.9], [40, 3.9], [40, 6], [37.95, 6]]);
      paint(m, [...cockpit(), NOSE_BAY, tail, ...(l.hull ?? [])], l.hullBase, skin);
      const cap = (d: number, tip: Vec3, dir: number, mat: string): void => {
        const s = halfSection(h, d, HULL_ANGLES);
        for (const side of [1, -1]) m.facets(mat, s.slice(1).flatMap((q, k) => [at(d, s[k]![1], side * s[k]![0]), at(d, q[1], side * q[0]), tip]), [dir, 0, 0]);
      };
      cap(HULL_STATIONS[0]!, at(0, TIP_Y, 0), -1, l.hullBase);
      cap(38.35, at(38.35, 4.9, 0), 1, "strut");
    });
    m.scope("APU exhaust", () => m.facets("slot", fanTris(ovalOutline(0, 4.94, 0.135, 0.27, 10).map(([z, y]) => at(38.38, y, z))), [1, 0, 0]));
    m.scope("cabin windows", () => {
      const pane = (d: number): P2[] => { const y = rowY(d); return [[d - 0.125, y - 0.09], [d - 0.07, y - 0.17], [d + 0.07, y - 0.17], [d + 0.125, y - 0.09], [d + 0.125, y + 0.09], [d + 0.07, y + 0.17], [d - 0.07, y + 0.17], [d - 0.125, y + 0.09]]; };
      on(m, "glass", [...WINDOWS, ...EXITS].map(pane), 0.016, [1, -1], true);
    });
    m.scope("doors", () => {
      // the front door is a panel: the game docks its jet bridge there
      const [c0, y0] = DOORS[0]!;
      on(m, "door", [rect(c0 - 0.36, c0 + 0.36, y0 + 0.03, y0 + 1.82)], 0.014, [1, -1]);
      for (const [c, y] of DOORS) {
        on(m, l.seam, frame(c - 0.43, c + 0.43, y, y + 1.85, 0.055, 0.14), 0.02);
        on(m, "glass", [ovalOutline(c, y + 1.22, 0.1, 0.1, 6)], 0.026, [1, -1], true);
        on(m, "slot", [rect(c - 0.15, c + 0.15, y + 0.9, y + 0.95)], 0.026, [1, -1], true);
      }
      for (const c of EXITS) on(m, l.seam, frame(c - 0.26, c + 0.26, rowY(c) - 0.58, rowY(c) + 0.39, 0.045, 0.1), 0.02);
      for (const [d0, d1, a, b] of CARGO) on(m, l.seam === "seam" ? "seam" : "slot", frame(d0, d1, a, b, 0.03, 0.08), 0.02, [-1]);
    });
    if (l.hullArt) m.scope("hull art", () => l.hullArt!.forEach((a) => on(m, a.mat, a.polys, 0.01)));
    if (l.letters) m.scope("lettering", () => { for (const t of l.letters!) lettering(m, on, t); });
    if (l.flags) m.scope("flags", () => l.flags!.forEach((f, i) => on(m, f.mat, [rect(f.at[0], f.at[1], rowY(f.at[0]) + f.at[2], rowY(f.at[0]) + f.at[3])], 0.02 + 0.012 * i, [1, -1], true)));
    m.scope("belly fairing", () => paint(m, [WHEEL_WELL, ...(l.hull ?? [])], l.hullBase, shell(fairing(), FAIRING_STATIONS, FAIRING_ANGLES)));
    m.scope("nose details", () => {
      // the radome's joint, the pitot and static ports behind it
      on(m, "seam", Array.from({ length: 8 }, (_, i) => rect(1.03, 1.05, lerp(1.75, 3.35, i / 8), lerp(1.75, 3.35, (i + 1) / 8))), 0.008);
      for (const [d, y] of [[1.66, 2.86], [1.66, 2.64], [1.68, 2.34], [2.2, 2.14]] as const) on(m, "slot", [ovalOutline(d, y, 0.045, 0.045, 6)], 0.012, [1, -1], true);
    });
    m.scope("aerials", () => {
      const h = hull();
      const blade = (d: number, s: number, tall: number): void => { const y = onSkin(s > 0 ? h.top : h.bot, d) - s * 0.05; plate(m, "white", [[d, y], [d + 0.42, y], [d + 0.5, y + s * tall], [d + 0.3, y + s * tall]], 0, 0.05); };
      blade(18.1, 1, 0.47);
      blade(27.2, 1, 0.3);
      blade(10.6, -1, 0.4);
      blade(24.9, -1, 0.35);
      // the red beacons above and below
      for (const [d, y, s] of [[16.2, onSkin(h.top, 16.2), 1], [17.2, 1.21, -1]] as const) for (let k = 0; k < 6; k++) {
        const p = (i: number): Vec3 => at(d + 0.1 * Math.cos((i * Math.PI) / 3), y - 0.09 * s, 0.1 * Math.sin((i * Math.PI) / 3));
        m.facets("navRed", [p(k), p(k + 1), at(d, y + 0.13 * s, 0)], [Math.cos(((k + 0.5) * Math.PI) / 3), s, Math.sin(((k + 0.5) * Math.PI) / 3)]);
      }
      if (l.dome) {
        // the satellite aerial's radome: a low hump
        const rings = [[21.9, 0.02], [22.3, 0.24], [23, 0.34], [24.1, 0.34], [24.7, 0.2], [25, 0.02]].map(([d, k]) => Array.from({ length: 7 }, (_, i): Vec3 => {
          const t = (i / 6) * Math.PI;
          return at(d!, onSkin(h.top, d!) - 0.12 + (k! + 0.1) * Math.sin(t), 0.62 * Math.sqrt(k! / 0.34) * Math.cos(t));
        }));
        for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 6; k++) m.facets(l.hullBase, [rings[i]![k]!, rings[i]![k + 1]!, rings[i + 1]![k + 1]!, rings[i]![k]!, rings[i + 1]![k + 1]!, rings[i + 1]![k]!], [0, 1, Math.cos(((k + 0.5) / 6) * Math.PI)]);
      }
    });
  });
  m.scope("wings", () => {
    const ribs = WING_RIBS.map(wingRib);
    const faces = surface(ribs);
    // the winglet stands on the wing's last rib; its closed end stays inside
    const wing = faces.slice(0, -1);
    const slat = (f: { rib: number; k: number }): boolean => f.rib > 1 && f.rib < 9 && (f.k < 2 || f.k === 7);
    const box = (f: { rib: number; k: number }): boolean => f.rib > 0 && f.rib < 10 && (f.k === 2 || f.k === 3);
    m.scope("wing", () => {
      paint(m, [], "alloy", wing.filter((f) => !slat(f) && !box(f)));
      paint(m, [], "lip", wing.filter((f) => slat(f)));
      paint(m, [], "wingGrey", wing.filter((f) => box(f)));
    });
    m.scope("control surfaces", () => {
      for (const z of [KINK, 8.5, 11.2, 13.9]) seamOn(m, "wingLine", ribs, [z, 0.004], [z, 0.12], 0.05);
      // the flaps and the aileron, the spoilers ahead of them
      for (const z of [1.95, 5, 10.9, 11.1, 16.3]) seamOn(m, "wingLine", ribs, [z, 0.7], [z, 0.985], 0.05);
      seamOn(m, "wingLine", ribs, [2, 0.56], [4.8, 0.56], 0.04);
      seamOn(m, "wingLine", ribs, [5.2, 0.54], [10.4, 0.54], 0.04);
      for (const z of [2, 4.8, 5.2, 6.95, 8.7, 10.4]) seamOn(m, "wingLine", ribs, [z, 0.55], [z, 0.7], 0.04);
    });
    m.scope("winglets", () => paint(m, l.wingletFields ?? [], l.winglet, surface(wingletRibs())));
    for (const side of [1, -1]) m.scope(side > 0 ? "left wing" : "right wing", () => {
      m.scope("flap track fairings", () => { for (const [z, d0, d1] of TRACKS) trackFairing(m, z, d0, d1, side); });
      m.scope("engine", () => {
        engine(m, l, side);
        m.scope("pylon", () => pylon(m, side));
      });
      m.scope("lights", () => {
        // the landing light in the root's leading edge, the navigation light at the winglet's foot
        const r = wingRib(2.25);
        m.facets("lamp", fanTris(ovalOutline(0, 0, 0.17, 0.11, 8).map(([u, v]) => at(r.lead - 0.02 + 0.66 * u, r.y + v, side * (2.25 + u)))), [-1, 0, side * 0.6]);
        const w = wingRib(16.6);
        m.facets(side > 0 ? "navRed" : "navGreen", fanTris([[16.35, 0.05], [16.85, 0.05], [16.85, -0.05], [16.35, -0.05]].map(([z, v]) => at(wingLead(z!) - 0.008, w.y + 0.12 * (z! - 16.6) + v!, side * z!))), [-1, 0, side]);
      });
    });
  });
  m.scope("tail", () => {
    m.scope("tailplane", () => {
      paint(m, [], "alloy", surface(TAIL_RIBS));
      seamOn(m, "wingLine", TAIL_RIBS, [1.3, 0.69], [6.5, 0.69], 0.04);
      seamOn(m, "wingLine", TAIL_RIBS, [6.5, 0.7], [6.5, 0.98], 0.04);
    });
    m.scope("fin", () => fin(m, l));
  });
}

function fin(m: MeshBuilder, l: Livery): void {
  const faces = finFaces();
  // the rudder's hinge, upright by the fin's standards, and the balance horn at its head
  const hinge = (y: number): number => 36.28 + (y - 5.65) * 0.362;
  m.scope("skin", () => paint(m, [
    area("finSeam", [[hinge(5.5), 5.5], [hinge(5.5) + 0.055, 5.5], [hinge(11.95) + 0.055, 11.95], [hinge(11.95), 11.95]]),
    area("finSeam", [[38.35, 11.95], [hinge(11.95) + 0.055, 11.95], [hinge(11.95) + 0.055, 12], [38.35, 12]]), area("finSeam", [[38.35, 12], [38.4, 12], [38.48, 12.25], [38.43, 12.25]]),
    area("finSeam", [[38.43, 12.2], [39.4, 12.2], [39.4, 12.25], [38.43, 12.25]]), ...(l.fin ?? [])], l.finBase, faces));
  const matAt = (d: number, y: number): string => (l.fin ?? []).find((r) => d >= r.d0 && d <= r.d1 && r.halves.every(([a, b, , e]) => a * d + b * y >= e))?.mat ?? l.finBase;
  m.scope("edges", () => {
    // the blunt trailing edge and the tip
    const n = 14;
    const t = (y: number): number => 0.08 * line(FIN_RINGS.map((r): [number, number] => [r[0], r[2]]), y);
    const ys = [...Array.from({ length: n }, (_, i) => lerp(5.3, TOP, i / n)), TOP];
    for (let i = 0; i < n; i++) {
      const [ya, yb] = [ys[i]!, ys[i + 1]!];
      const y = (ya + yb) / 2;
      m.facets(matAt(finTrail(y) - 0.05, y), fanTris([at(finTrail(ya), ya, t(ya)), at(finTrail(yb), yb, t(yb)), at(finTrail(yb), yb, -t(yb)), at(finTrail(ya), ya, -t(ya))]), [1, 0, 0]);
    }
    const [y, d0, half] = FIN_RINGS[FIN_RINGS.length - 1]!;
    const s = FIN_FOIL.map(([f, h]): P2 => [lerp(d0, finTrail(y), f), half * h]);
    m.facets(matAt(d0 + 0.6, y - 0.02), fanTris([...s.map(([d, z]) => at(d, y, z)), ...s.slice(1).reverse().map(([d, z]) => at(d, y, -z))]), [0, 1, 0]);
  });
  if (l.art) m.scope("fin art", () => {
    const on = skinDecals(faces);
    l.art!.forEach((a, i) => on(m, a.mat, a.polys, 0.012 + 0.008 * i));
  });
}

// --- the landing gear --------------------------------------------------------------------------------------------

const WHEEL_SIDES = 16;
/** One wheel from z0 (its inner side) out to z1: a tyre with rounded shoulders and a light dished hub; it stands on y = 0. */
function wheel(m: MeshBuilder, d: number, z0: number, z1: number, r: number, hub: number): void {
  const n = WHEEL_SIDES;
  const y = r * Math.cos(Math.PI / n);
  const s = Math.sign(z1 - z0);
  const ring = (z: number, rr: number): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
    return at(d + rr * Math.cos(t), y + rr * Math.sin(t), z);
  });
  const rs = [ring(z0, r * 0.88), ring(lerp(z0, z1, 0.18), r), ring(lerp(z0, z1, 0.82), r), ring(z1, r * 0.88), ring(z1, hub)];
  for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
    m.facets("tyre", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], i === 3 ? [0, 0, s] : [Math.cos(t), Math.sin(t), s * [-0.5, 0, 0.5][i]!]);
  }
  m.facets("tyre", fanTris(rs[0]!), [0, 0, -s]);
  const mid = at(d, y, z1 - s * 0.05);
  const h = rs[4]!;
  for (let k = 0; k < n; k++) m.facets("hub", [h[k]!, h[(k + 1) % n]!, mid], [0, 0, s]);
  m.facets("strut", fanTris(ovalOutline(d, y, hub * 0.4, hub * 0.4, 8).map(([dd, yy]) => at(dd, yy, z1 - s * 0.012))), [0, 0, s]);
}

function gear(m: MeshBuilder, l: Livery): void {
  m.scope("nose gear", () => {
    const [d, r] = [3.95, 0.345];
    const y = r * Math.cos(Math.PI / WHEEL_SIDES);
    rod(m, "strut", at(d - 0.12, 1.45, 0), at(d - 0.02, 0.8, 0), 0.085, 8);
    rod(m, "piston", at(d - 0.02, 0.82, 0), at(d, y, 0), 0.055, 8);
    rod(m, "strut", at(d - 1, 1.4, 0), at(d - 0.06, 0.95, 0), 0.045, 6);
    rod(m, "strut", at(d + 0.07, 0.78, 0), at(d + 0.24, 0.58, 0), 0.03, 4);
    rod(m, "strut", at(d + 0.24, 0.58, 0), at(d + 0.04, y + 0.04, 0), 0.03, 4);
    rod(m, "strut", at(d, y, -0.3), at(d, y, 0.3), 0.05, 8);
    // the taxi light on the leg
    m.facets("lamp", fanTris(ovalOutline(0, 0.9, 0.075, 0.075, 8).map(([z, yy]) => at(d - 0.2, yy, z))), [-1, 0, 0]);
    rod(m, "strut", at(d - 0.19, 0.9, 0), at(d - 0.05, 0.9, 0), 0.075, 8);
    for (const s of [1, -1]) {
      wheel(m, d, s * 0.1, s * 0.3, r, 0.18);
      // the bay's two doors hang beside the leg
      plate(m, l.gearDoor ?? "white", [[2.5, 1.45], [4.05, 1.24], [4.02, 0.83], [2.6, 0.98]], s * 0.42, 0.03);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "left main gear" : "right main gear", () => {
    const [d, r, z] = [19.55, 0.565, s * 2.86];
    const y = r * Math.cos(Math.PI / WHEEL_SIDES);
    rod(m, "strut", at(d - 0.15, 2.45, z + s * 0.12), at(d, 1.1, z), 0.14, 8);
    rod(m, "piston", at(d, 1.12, z), at(d, y, z), 0.09, 8);
    // the side strut to the belly, the drag strut, the torque links behind the leg
    rod(m, "strut", at(d + 0.05, 1.75, s * 1.6), at(d, 1.3, z), 0.07, 6);
    rod(m, "strut", at(d - 1, 2.35, z), at(d - 0.05, 1.3, z), 0.06, 6);
    rod(m, "strut", at(d + 0.1, 1.15, z), at(d + 0.34, 0.85, z), 0.045, 4);
    rod(m, "strut", at(d + 0.34, 0.85, z), at(d + 0.06, y + 0.06, z), 0.045, 4);
    rod(m, "strut", at(d, y, z - 0.6), at(d, y, z + 0.6), 0.08, 8);
    for (const k of [1, -1]) wheel(m, d, z + k * 0.19, z + k * 0.63, r, 0.27);
    // the one door, on the outer side of the leg
    plate(m, "strut", [[d - 0.42, 2.45], [d + 0.3, 2.42], [d + 0.24, 1.3], [d - 0.26, 1.3]], z + s * 0.26, 0.04);
  });
}

// --- the exported builders -------------------------------------------------------------------------------------------

const liveryOf = (params?: ParamValues): Livery => LIVERIES[resolveParams(B737_PARAMS, params).livery!]!();
/** The rudder's hinge line, a shade off the fin. */
const FIN_SEAM: Record<string, string> = { navy: "#2c3b5b", uaBlue: "#2f5fb8", tkRed: "#a80c22", frBlue: "#1f3a78", wnBlue: "#a61722" };

export function b737(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder({ ...paletteOf(l), finSeam: { color: FIN_SEAM[l.finBase] ?? "#c6cacf", roughness: 0.45 } });
  m.part("airframe", [0, 0, 0], () => airframe(m, l));
  m.part("gear", [0, 0, 0], () => gear(m, l));
  return m;
}

/** The distant model is drawn nose +X by the shared kit and turned, as the whole aircraft once was. */
export function b737Lod(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const h = hull();
  const turned = (d: number, y: number, z: number): Vec3 => [NOSE_X - d, y, -z];
  const stations = [...HULL_STATIONS].reverse().map((d) => {
    const s = halfSection(h, d, HULL_ANGLES);
    return { a: NOSE_X - d, sec: [...s, ...s.slice(1, -1).reverse().map(([z, y]): P2 => [-z, y])] };
  });
  const hullPaint = (p: Vec3): string => {
    const [d, y] = [NOSE_X - p[0], p[1]];
    return (l.farHull ?? l.hull ?? []).find((r) => d >= r.d0 && d <= r.d1 && r.halves.every(([a, b, c, e]) => a * d + b * y + c * Math.abs(p[2]) >= e))?.mat ?? l.hullBase;
  };
  const far = (ribs: readonly Rib[]) => ribs.map((r) => ({ s: r.z, lead: NOSE_X - r.lead, chord: r.chord, thick: r.thick, mid: r.y }));
  const tip = wingletRibs();
  const [root, bend, top] = [tip[0]!, tip[3]!, tip[6]!];
  return airLod({
    palette: paletteOf(l), builder: (p) => new TurnedBuilder(p), axis: "x", fuselage: stations, nose: [NOSE_X, TIP_Y, 0], paint: (_s, _a, p) => hullPaint(p),
    windscreen: { a0: NOSE_X - 2.95, a1: NOSE_X - 1.5, s: 0.5 }, keep: [NOSE_X - 8.2, NOSE_X - 26],
    wings: [{ axis: "z", stations: far([1.9, KINK, 16.97].map(wingRib)), mirror: true, mat: "alloy" }],
    fins: [],
    engines: [1, -1].map((s): AirEngine => ({ axis: "x", c: [s * ENGINE.z, ENGINE.y], front: NOSE_X - ENGINE.d, back: NOSE_X - 18, r: 1, cowl: l.cowl, intake: "slot", nozzle: "core" })),
    parts: [{ draw: (m) => {
      // the tailplane, a plate a side
      const [a, b] = [TAIL_RIBS[1]!, TAIL_RIBS[TAIL_RIBS.length - 1]!];
      for (const s of [1, -1]) for (const up of [1, -1]) {
        const q = (r: Rib, f: number, k: number): Vec3 => turned(r.lead + f * r.chord, r.y + k * r.thick, s * r.z);
        lodPolygon(m, "alloy", [q(a, 0, 0), q(a, 1, 0.3 * up), q(b, 1, 0.3 * up), q(b, 0, 0)], [0, up, 0]);
        if (up > 0) {
          lodPolygon(m, "alloy", [q(a, 1, 0.3), q(a, 1, -0.3), q(b, 1, -0.3), q(b, 1, 0.3)], [-1, 0, 0]);
          lodPolygon(m, "alloy", [q(b, 0, 0), q(b, 1, 0.3), q(b, 1, -0.3)], [0, 0, -s]);
        }
      }
      // the winglets, thin plates seen from both sides, open at the trailing edge
      for (const s of [1, -1]) for (const [p, r] of [[root, bend], [bend, top]] as const) for (const k of [1, -1]) {
        const w = (c: Rib, f: number): Vec3 => turned(c.lead + f * c.chord, c.y + 0.03 * f * k * Math.cos(c.cant), s * (c.z - 0.03 * f * k * Math.sin(c.cant)));
        lodPolygon(m, l.winglet, [w(p, 0), w(p, 1), w(r, 1), w(r, 0)], [0, k, s * k]);
      }
      // the fin as a wedge with its fillet, its fields cut as the full model's
      const [foot, heel, head, lead, knee]: Vec3[] = [[28.55, 5.6, 0], [37.85, 5.5, 0], [finTrail(TOP), TOP, 0], [37.8, TOP, 0], [33, 7.2, 0]];
      const mid: Vec3 = [35.9, 7.2, 0.24];
      paintTurned(m, l.farFin ?? l.fin ?? [], l.farFinBase ?? l.finBase, [[foot, heel, mid], [heel, head, mid], [head, lead, mid], [lead, knee, mid], [knee, foot, mid]]);
    } }],
  });
}

/** `paint` in the turned builder of the distant model. */
function paintTurned(m: MeshBuilder, regions: readonly Region[], base: string, polys: readonly Poly[]): void {
  for (const poly of polys) {
    let rest: Poly[] = [poly];
    const draw = (mat: string, p: Poly): void => { for (const s of [1, -1]) m.facets(mat, fanTris(p.map(([d, y, z]): Vec3 => [NOSE_X - d, y, -s * z])), [0, 0, -s]); };
    for (const r of regions) {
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
        else { draw(r.mat, held); next.push(...left); }
      }
      rest = next;
    }
    for (const p of mended(rest)) draw(base, p);
  }
}
