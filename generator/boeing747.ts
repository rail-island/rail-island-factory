// The Boeing 747-400 (docs/models/aircraft.md), drawn from Julien Scavini's three-view and
// photographs of the liveries' real aircraft (assets/boeing-747/SOURCES.md).
//
// `d` is metres behind the nose, y above the ground, x across (port is +). The three-view
// (3840 px wide) was measured at 45.19 px/m along the side and 43.76 px/m up and across, the
// scales that give the published 70.66 m, 6.50 m and 19.41 m:
//   fuselage 68.6 m long, keel 2.08, main deck crown 8.91, upper deck crown 9.97 from d 8 to
//   21.5, fairing into the main crown at d 30; the section is the hull of a 3.25 m circle
//   about y 5.5 and a 2.2 m one about 7.8, its flanks straight between them; the nose tip at
//   y 5.5, its upper line nearly straight to the windscreen's foot (d 4.5, y 8.6), the kink
//   there and the rise over the panes to y 9.6 at d 6; the keel rises from d 47 to 6.54 at
//   d 67.8; the blunt tail cone stands 2 m behind the fin's root;
//   windows 0.508 m (20 in) apart at y 5.96 (main deck) and 8.48 (upper deck);
//   doors 1.06 m wide: main deck d 9.32, 18.94, 31.25, 41.65, 56.18, upper deck 15.33;
//   wing leading edge d 20.46 at x 3.23, swept 41 degrees to 44.3 at x 30.4; trailing edge
//   kinked at x 13.3 (d 38.27), 48.6 at the tip; lower side from y 2.5 at the root to 5.86;
//   winglets 1.83 m high, canted 29 degrees, to x 32.22; engines x 11.85 and 20.8, intakes
//   d 24.05 and 31.9; fin root d 54 to 66.7, tip 67 to 70.66; tailplane d 58.6 to 69.3,
//   22.17 m across; nose wheels d 7.88, wing gear d 31.5 and 32.95 at x 5.5, body gear
//   d 34.45 and 35.9 at x 1.92: 18 wheels.
//
// Two engines: the General Electric CF6-80C2 of the Lufthansa and KLM aircraft (a fan cowl
// ending well ahead of a bare metal core) and the Rolls-Royce RB211-524 of British Airways
// (one long painted cowl with a dark common nozzle).
//
// The fuselage, the belly fairing and the fin are painted by cutting their faces along the
// exact edges of the livery's fields in (d, y), as the A380's are (a380.ts).
//
// Axes as before: nose at +X, +Y up, wheels on y = 0, port is -Z.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { PALETTE, curve, fanTris, lerp, ovalOutline, rod, unit, type P2 } from "./airframeShapes.ts";
import { airLod, type AirEngine, type AirFin } from "./lodAir.ts";
import { lodPolygon } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";

const NOSE_X = 35.33;
const TOP = 19.41;
/** The model point of (d, y, x). */
const at = (d: number, y: number, x: number): Vec3 => [NOSE_X - d, y, -x];
/** The model direction of one given as (to port, up, towards the nose). */
const dir = (x: number, y: number, ahead: number): Vec3 => [ahead, y, -x];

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
    for (const [p, o] of list) for (const side of [1, -1]) m.facets(mat, fanTris(p.map(([d, y, x]) => at(d, y, side * x))), dir(side * o[2], o[1], -o[0]));
  }
}

// --- the fuselage ---------------------------------------------------------------------------------

/** A body symmetrical about x = 0: its half section at d from the crown (x = 0) to the keel (x = 0) as (x, y), and the height of its widest point. */
interface Loft { half: (d: number) => P2[]; waist: (d: number) => number }

const HULL_STATIONS = [0.02, 0.12, 0.35, 0.8, 1.5, 2.5, 3.6, 4.5, 5.05, 5.7, 6.6, 7.9, 9.6, 11.5, 21.3, 23.3, 25.3, 27.3, 30, 46, 49, 52, 55, 58, 61, 64, 66.4, 67.6, 68.3, 68.6];
/** The rays from the section's centre to its points, from the crown to the keel; each window row falls inside one face. */
const HULL_ANGLES = [90, 80, 71, 62, 46, 34, 24, 15, 2, -11, -25, -40, -56, -73, -90];

const HULL_TOP = curve([[0, 5.52], [0.02, 5.66], [0.05, 5.78], [0.15, 5.96], [0.3, 6.13], [0.5, 6.31], [0.8, 6.53], [1.2, 6.78], [1.6, 7], [2, 7.2], [2.5, 7.45], [3, 7.72], [3.5, 7.99], [4, 8.27], [4.5, 8.57], [5.05, 9], [5.7, 9.41], [6.3, 9.68], [7, 9.85], [7.9, 9.94], [9.6, 9.97], [21, 9.97], [22, 9.93], [23, 9.83], [24, 9.69], [25, 9.52], [26, 9.35], [27, 9.18], [28, 9.05], [29, 8.95], [30, 8.91], [65, 8.91], [66.4, 8.89], [67.2, 8.8], [67.8, 8.62], [68.3, 8.34], [68.6, 8.02]]);
const HULL_KEEL = curve([[0, 5.48], [0.02, 5.33], [0.05, 5.21], [0.15, 5.05], [0.3, 4.9], [0.5, 4.71], [0.8, 4.48], [1.2, 4.22], [1.6, 3.99], [2, 3.79], [2.5, 3.56], [3, 3.36], [4, 3.03], [5, 2.77], [6, 2.55], [7, 2.39], [8, 2.27], [9, 2.19], [10, 2.13], [12, 2.09], [14, 2.08], [45, 2.08], [47, 2.2], [49, 2.4], [51, 2.69], [53, 3.13], [55, 3.57], [57, 4.05], [60, 4.74], [64, 5.66], [67.6, 6.5], [68.1, 6.72], [68.4, 6.98], [68.6, 7.32]]);
const HULL_HALF = curve([[0, 0.02], [0.02, 0.14], [0.05, 0.22], [0.15, 0.39], [0.3, 0.57], [0.5, 0.73], [0.8, 0.92], [1.2, 1.13], [1.6, 1.3], [2, 1.46], [2.5, 1.66], [3, 1.84], [4, 2.14], [5, 2.42], [6, 2.67], [7, 2.88], [8, 3.04], [9, 3.15], [10, 3.22], [11.5, 3.25], [50, 3.25], [52, 3.21], [54, 3.01], [56, 2.65], [58, 2.21], [60, 1.78], [62, 1.36], [64, 1], [66, 0.72], [67.6, 0.52], [68.3, 0.36], [68.6, 0.18]]);
const HULL_WAIST = curve([[0, 5.5], [52, 5.5], [56, 5.95], [60, 6.6], [64, 7.2], [68.6, 7.68]]);
/** The crown of the lower lobe, and the radius of the upper deck's, whose top is the crown. */
const LOWER_TOP = curve([[4.5, 8.57], [5, 8.66], [6, 8.77], [7.9, 8.91], [30, 8.91]]);
const UPPER_RADIUS = curve([[4.5, 1.1], [5, 1.3], [5.7, 1.5], [6.6, 1.72], [7.9, 1.98], [9.6, 2.15], [11.5, 2.2], [21, 2.2], [24, 2.4], [27, 2.75], [30, 3.1]]);

/** The fuselage's half section: the outline of the two lobes, met by the rays. */
function hullHalf(d: number): P2[] {
  const [top, bot, hw, cy] = [HULL_TOP(d), HULL_KEEL(d), HULL_HALF(d), HULL_WAIST(d)];
  const two = d > 4.5 && d < 30;
  const [low, ru] = [two ? LOWER_TOP(d) : top, two ? UPPER_RADIUS(d) : 0];
  const line: P2[] = [];
  for (let k = 0; k <= 72; k++) {
    const t = ((90 - k * 2.5) * Math.PI) / 180;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    // the point of each lobe farthest out along (c, s), the farther one wins
    const b = s >= 0 ? low - cy : cy - bot;
    const r = Math.hypot(hw * c, b * s);
    const far = two && top - ru + ru * s > 0 ? (top - ru - cy) * s + ru : -1;
    line.push(far > r ? [ru * c, top - ru - cy + ru * s] : [(hw * hw * c) / r, (b * b * s) / r]);
  }
  return HULL_ANGLES.map((deg, i): P2 => {
    if (i === 0) return [0, top];
    if (i === HULL_ANGLES.length - 1) return [0, bot];
    const t = (deg * Math.PI) / 180;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    for (let k = 0; k + 1 < line.length; k++) {
      const [p, q] = [line[k]!, line[k + 1]!];
      const [a, b] = [p[1] * c - p[0] * s, q[1] * c - q[0] * s];
      if (a < 0 || b > 0 || a - b < 1e-12) continue;
      const u = a / (a - b);
      return [lerp(p[0], q[0], u), cy + lerp(p[1], q[1], u)];
    }
    return [hw * c, cy];
  });
}
const HULL: Loft = { half: hullHalf, waist: HULL_WAIST };

/** The faces of a lofted half shell, four-sided where they are flat enough. */
function shell(l: Loft, ds: readonly number[]): Poly[] {
  const secs = ds.map((d) => l.half(d));
  const out: Poly[] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const p = (q: number, k: number): Vec3 => [ds[q]!, secs[q]![k]![1], secs[q]![k]![0]];
    for (let k = 0; k + 1 < secs[i]!.length; k++) out.push(...flat4(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)));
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
          for (const side of sides) m.facets(mat, fanTris((pts as Vec3[]).map(([d, y, x]) => at(d, y, side * x))), dir(side, 0, 0));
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
        for (const side of sides) m.facets(mat, fanTris(pts.map(([d, y, x]) => at(d, y, side * x))), dir(side * c.n[2], c.n[1], -c.n[0]));
      }
    }
  };
}

const PITCH = 0.508;
const run = (d: number, n: number): number[] => Array.from({ length: n }, (_, i) => d + i * PITCH);
/** The cabin windows' centres along the hull; British Airways blanked some of those ahead of the wing. */
const MAIN_Y = 5.96;
const UPPER_Y = 8.48;
const MAIN_WINDOWS = [...run(1.95, 13), ...run(10.5, 14), ...run(23.05, 6), 26.9, 27.97, 29.06, 29.56, ...run(33.15, 14), ...run(42.6, 25)];
const BA_WINDOWS = [...run(1.95, 13), 10.5, ...run(13.68, 8), ...run(23.05, 6), 26.9, 27.97, 29.06, 29.56, ...run(33.15, 14), ...run(43.1, 22)];
const UPPER_WINDOWS = [...run(10.25, 9), ...run(16.35, 8)];
const MAIN_DOORS = [9.32, 18.94, 31.25, 41.65, 56.18];
const UPPER_DOOR = 15.33;
const rect = (d0: number, d1: number, y0: number, y1: number): P2[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** The six cockpit panes, high on the upper deck, and the light frame round them. */
function cockpit(): Region[] {
  const [y0, y1] = [8.68, 9.2];
  return [
    // a windscreen each side of the centre post, back to its raked outer post
    { mat: "glass", d0: 4, d1: 5.7, halves: [[0, 1, 0, y0], [0, -1, 0, -y1], [0, 0, 1, 0.045], edge([5.36, y0 - 0.1], [5.64, y1 + 0.1])] },
    area("glass", [[5.47, y0], [5.99, y0], [5.92, y1], [5.72, y1]]),
    area("glass", [[6.07, y0], [6.62, y0 - 0.02], [6.5, y1], [6.0, y1]]),
    { mat: "frame", d0: 4, d1: 6.72, halves: [[0, 1, 0, y0 - 0.07], [0, -1, 0, -y1 - 0.06], edge([6.71, y0 - 0.07], [6.55, y1 + 0.06])] },
  ];
}

// --- lettering --------------------------------------------------------------------------------------

/** Letters on both sides, reading aft to port and forward to starboard: from d0 to d1, on the line y, h tall. */
interface Letters { text: string; mat: string; d0: number; d1: number; y: number; h: number; bar: number; slope?: number }

function lettering(m: MeshBuilder, on: Decal, l: Letters): void {
  const pitch = (l.d1 - l.d0) / l.text.length;
  const w = pitch * 0.86;
  const strokes: P2[][] = [];
  [...l.text].forEach((ch, i) => {
    const flat = strokeText(ch, i * pitch, 0, l.h, w, 0, false, l.bar);
    // the real lettering is sans serif: an I is its stem alone
    for (let k = 0; k < (ch === "I" ? 6 : flat.length); k += 6) strokes.push([flat[k]!, flat[k + 1]!, flat[k + 2]!, flat[k + 5]!]);
  });
  for (const side of [1, -1]) {
    on(m, l.mat, strokes.map((q) => q.map(([u, v]): P2 => {
      const t = u;
      const d = side > 0 ? l.d0 + t : l.d1 - t;
      return [d, l.y + v + (l.slope ?? 0) * (d - l.d0)];
    })), l.h < 1 ? 0.05 : 0.02, [side], l.h < 1);
  }
}

// --- the liveries -----------------------------------------------------------------------------------------

/** An airline's 747-400, as photographed. */
interface Livery {
  title: string;
  colors: Record<string, MaterialSpec>;
  /** The fields of the hull and the belly fairing, and of the fin, the first that holds a point wins; the rest is white, the fin `finBase`. */
  hull?: Region[];
  fin?: Region[];
  finBase: string;
  /** Emblems laid on the fin: convex outlines in (d, y), later ones over earlier ones. */
  art?: Array<{ mat: string; polys: P2[][] }>;
  /** The registration only: the airliners carry no airline titles (the aircraft skill). */
  letters?: Letters[];
  /** Small flags on the hull: a field a colour. */
  flags?: Array<{ mat: string; at: [d0: number, d1: number, y0: number, y1: number] }>;
  cowl: string;
  engine: "cf6" | "rb211";
  winglet: string;
  /** The tail cone's blunt end. */
  cone: string;
  windows: readonly number[];
  /** Light surrounds round the windows from `rimsFrom` on, where a dark field runs behind them. */
  rims?: string;
  rimsFrom?: number;
  /** The distant model's hull by the height of a strip's middle (-1 the keel, 1 the crown) and d, and the fields of its fin. */
  farHull?: (s: number, d: number) => string;
  farFin?: Region[];
}

/** The fin's leading edge above its root fillet, its trailing edge. */
const finLead = (y: number): number => 56.5 + (y - 9.92) * 1.124;
const finTrail = (y: number): number => 66.7 + (y - 8.91) * 0.37714;

function britishAirways(): Livery {
  // G-CIVG: the midnight blue belly, the speedmarque round the upper deck's windows, the waving union flag from the fin down to the red tail cone
  const low = band("baRed", [[56.9, 11.4], [57.5, 12.35], [59.2, 11.9], [60.3, 10.9], [61.4, 10.5], [63.05, 10.35], [64.2, 9.85], [66.8, 8.85], [68.7, 8.85]], [[56.9, 11.35], [58.4, 11.3], [59, 10.2], [60.2, 9.04], [61.4, 8.43], [62.5, 8.25], [64.5, 7.75], [65.8, 7], [66.8, 6], [68.7, 6]]);
  const belly = band("baBlue", [[-1, 3.95], [3, 3.98], [9, 4.05], [50, 4.05], [54, 3.88], [57.3, 3.9], [58, 3.9]], [[-1, 1], [58, 1]]);
  return {
    title: "British Airways",
    colors: { baBlue: { color: "#1a2352", roughness: 0.4 }, baRed: { color: "#c0162a", roughness: 0.4 } },
    hull: [
      ...low,
      ...band("baRed", [[8.24, 7.9], [8.75, 8.5], [9.66, 8.88], [10.8, 8.98], [13.56, 8.95], [16.3, 8.86], [19.3, 8.62]], [[8.24, 7.86], [8.98, 8.14], [9.78, 8.25], [12.64, 8.28], [14.93, 8.32], [19.3, 8.6]]),
      ...band("baBlue", [[8.2, 7.75], [8.98, 8.07], [9.9, 7.78], [11.84, 7.03]], [[8.2, 7.7], [8.45, 7.25], [8.98, 6.93], [9.9, 6.7], [11.84, 7]]),
      ...belly,
    ],
    fin: [
      ...band("baRed", [[59.9, 13], [finLead(15.7), 15.7], [64.3, 15.95], [65.7, 16.95], [66.9, 17.65], [68.3, 18.05], [70.6, 18.2]], [[59.9, 12.95], [61.9, 13.15], [63.3, 13.7], [64.7, 14.35], [66.1, 14.72], [68.9, 14.6], [70.6, 14.5]]),
      ...band("baBlue", [[61.05, 12.22], [62.6, 12.4], [64.2, 12.97], [65.6, 13.37], [66.8, 13.44], [68.6, 13.05]], [[61.05, 12.2], [61.9, 11.95], [63.3, 11.7], [64.5, 11.62], [65.6, 11.2], [66.8, 10.4], [67.4, 9.9], [68.6, 9.5]]),
      ...low,
    ],
    finBase: "white", farHull: (s, d) => (d > 64 ? "baRed" : s < -0.3 && d < 56 ? "baBlue" : "white"),
    // a red band over the white, the blue below it
    farFin: [area("baRed", [[50, 12.1], [80, 15.9], [80, 20.6], [50, 13.4]]), area("baBlue", [[61.3, 9], [80, 9], [80, 14.9], [61.3, 12.4]])],
    letters: [{ text: "G-CIVG", mat: "slot", d0: 53.55, d1: 55.05, y: 4.47, h: 0.38, bar: 0.08 }],
    flags: [{ mat: "baRed", at: [52.3, 52.9, 4.52, 4.68] }, { mat: "baBlue", at: [52.3, 52.9, 4.68, 4.84] }],
    cowl: "baBlue", engine: "rb211", winglet: "alloy", cone: "baRed", windows: BA_WINDOWS,
  };
}

/** A ring as `n` four-sided pieces. */
function ringOutlines(d: number, y: number, r0: number, r1: number, n: number): P2[][] {
  const [a, b] = [ovalOutline(d, y, r0, r0, n), ovalOutline(d, y, r1, r1, n)];
  return a.map((p, i): P2[] => [p, a[(i + 1) % n]!, b[(i + 1) % n]!, b[i]!]);
}

function lufthansa(): Livery {
  // D-ABVM, the first 747 in the 2018 scheme: white, the tail dark blue from a slant ahead of the last door, the crane in its ring, a white edge up the fin
  const navy: P2[] = [[55.65, 8.91], [54.2, 6.9], [52.6, 5.2], [50.9, 3.45], [49.2, 2]];
  const [cd, cy] = [64.4, 12.45];
  const from = (pts: P2[]): P2[] => pts.map(([u, v]) => [cd + u, cy + v]);
  const tail = [
    area("white", [[66, 5], [70, 5], [70, 8.35], [66.15, 8.35]]),
    ...navy.slice(1).map((q, i) => area("lhBlue", [q, navy[i]!, [70, navy[i]![1] + (i === 0 ? 1 : 0)], [70, q[1]]])),
  ];
  return {
    title: "Lufthansa",
    colors: { lhBlue: { color: "#131a4d", roughness: 0.4 }, lhRed: { color: "#c8102e", roughness: 0.45 }, lhRim: { color: "#aeb4bd", roughness: 0.5 }, lhYellow: { color: "#f3b04c", roughness: 0.45 } },
    hull: tail, farHull: (_s, d) => (d > 52.5 ? "lhBlue" : "white"),
    fin: [area("white", [[50, 7], [finLead(7) + 0.3, 7], [finLead(20) + 0.3, 20], [50, 20]])], farFin: [], finBase: "lhBlue",
    art: [
      { mat: "white", polys: ringOutlines(cd, cy, 2.44, 2.65, 28) },
      { mat: "white", polys: [
        [[-2.24, 0.9], [-0.64, 0.25], [-0.35, 0], [-0.54, -0.23], [-2.16, 0.68]], [[-0.54, -0.23], [-0.35, 0], [0.14, -0.35], [0.72, -0.72], [0.5, -0.9]],
        [[0.5, -0.9], [0.72, -0.72], [1.46, -1.01], [1.34, -1.2], [0.8, -1.06]], [[-0.35, 0], [0.14, 0.14], [0.49, 0.72], [0.8, 0.72], [0.72, -0.1], [0.14, -0.35]],
        [[0.49, 0.72], [1.1, 0.72], [2.24, 0.52], [2.18, 0.33], [0.77, 0.42]], [[0.77, 0.34], [2.08, 0.2], [1.95, 0.04], [0.74, 0.12]], [[0.74, 0.04], [1.85, -0.1], [1.69, -0.24], [0.72, -0.16]],
      ].map((p) => from(p as P2[])) },
    ],
    letters: [{ text: "D-ABVM", mat: "lhBlue", d0: 46.8, d1: 48.85, y: 4.78, h: 0.45, bar: 0.1 }],
    flags: [{ mat: "slot", at: [49.1, 49.75, 5.1, 5.24] }, { mat: "lhRed", at: [49.1, 49.75, 4.96, 5.1] }, { mat: "lhYellow", at: [49.1, 49.75, 4.82, 4.96] }],
    cowl: "white", engine: "cf6", winglet: "white", cone: "white", windows: MAIN_WINDOWS, rims: "lhRim", rimsFrom: 53.4,
  };
}

function klm(): Livery {
  // PH-BFG: sky blue down to the windows' sills, the dark blue line, a pale grey belly, the crown on a white fin
  const [line, sill, foot]: [Knots, Knots, Knots] = [[[-1, 20], [70, 20]], [[-1, 5.64], [70, 5.64]], [[-1, 5.34], [70, 5.34]]];
  const crown = 64;
  const ball = (d: number, y: number): P2[] => ovalOutline(d, y, 0.33, 0.37, 10);
  return {
    title: "KLM",
    colors: { klmBlue: { color: "#0a93dc", roughness: 0.4 }, klmDark: { color: "#14307e", roughness: 0.4 }, klmGrey: { color: "#dcdfe2", roughness: 0.45 }, klmRed: { color: "#c8102e", roughness: 0.45 }, klmRim: { color: "#b9c4cc", roughness: 0.5 } },
    hull: [...band("klmBlue", line, sill), ...band("klmDark", sill, foot), area("klmGrey", [[-1, 0], [70, 0], [70, 5.34], [-1, 5.34]])],
    fin: [], finBase: "white", farHull: (s) => (s > -0.1 ? "klmBlue" : "klmGrey"),
    art: [{ mat: "klmBlue", polys: [
      rect(crown - 1.2, crown + 1.2, 13.1, 13.68), ball(crown - 1.28, 14.3), ball(crown - 0.44, 14.42), ball(crown + 0.44, 14.42), ball(crown + 1.28, 14.3),
      rect(crown - 0.1, crown + 0.1, 14.84, 15.5), rect(crown - 0.32, crown - 0.1, 15.1, 15.3), rect(crown + 0.1, crown + 0.32, 15.1, 15.3),
    ] }],
    farFin: [area("klmBlue", [[62.7, 13.1], [65.3, 13.1], [65.5, 14.6], [62.5, 14.6]])],
    letters: [{ text: "PH-BFG", mat: "white", d0: 47.1, d1: 49.9, y: 6.47, h: 0.55, bar: 0.12 }],
    flags: [{ mat: "klmRed", at: [50.5, 51.3, 6.84, 7.02] }, { mat: "white", at: [50.5, 51.3, 6.66, 6.84] }, { mat: "klmDark", at: [50.5, 51.3, 6.48, 6.66] }],
    cowl: "klmGrey", engine: "cf6", winglet: "klmGrey", cone: "duct", windows: MAIN_WINDOWS, rims: "klmRim",
  };
}

/** The liveries by value; the first, a plain white aircraft with a navy fin, is the default. */
const LIVERIES: Record<string, () => Livery> = {
  neutral: () => ({ title: "Neutral", colors: {}, finBase: "navy", cowl: "white", engine: "cf6", winglet: "alloy", cone: "white", windows: MAIN_WINDOWS }),
  britishAirways, lufthansa, klm,
};
const TITLES: Array<[string, string]> = [["neutral", "Neutral"], ["britishAirways", "British Airways"], ["lufthansa", "Lufthansa"], ["klm", "KLM"]];
export const B747_PARAMS: readonly ParamSpec[] = [{ name: "livery", title: "Livery", default: "neutral", values: TITLES.map(([value, title]) => ({ value, title })) }];

const OWN: Record<string, MaterialSpec> = {
  slot: { color: "#1e2529", roughness: 0.6 },
  doorBlue: { color: "#0f8ed4", roughness: 0.45 },
  seam: { color: "#a3a8ae", roughness: 0.5 },
  frame: { color: "#c3c8cd", roughness: 0.45 },
  wingGrey: { color: "#9aa0a6", roughness: 0.5 },
  duct: { color: "#3a3e44", roughness: 0.55 },
  blade: { color: "#565c64", metallic: 0.2, roughness: 0.45 },
  core: { color: "#77777a", metallic: 0.3, roughness: 0.4 },
  nozzle: { color: "#3d4046", metallic: 0.25, roughness: 0.5 },
  strut: { color: "#8d9298", metallic: 0.2, roughness: 0.5 },
  hub: { color: "#d2d5d8", roughness: 0.5 },
  lampLanding: { color: "#f4f1e2", roughness: 0.3, lamp: { role: "head" } },
};
const paletteOf = (l: Livery): Record<string, MaterialSpec> => ({ ...PALETTE, ...OWN, ...l.colors });

// --- the wing, tailplane, fin and winglets ------------------------------------------------------------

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
      const out: Vec3 = k === 0 || k === n - 1 ? dir(0, k === 0 ? 0.6 : -0.6, 1) : dir(0, k < 5 ? 1 : -1, (c[0] - mid[0]) * 0.02);
      m.facets((k === 2 || k === 3) && i > 0 && i + 3 < ribs.length ? box : mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], out);
    }
  }
  m.facets(mat, fanTris(rib(ribs[ribs.length - 1]!, side)), dir(side, 0, 0));
}

const wingLead = (x: number): number => line([[2.3, 19.6], [3.23, 20.46], [30.2, 44.13], [30.75, 44.75], [31.1, 45.5]], x);
const wingTrail = (x: number): number => line([[2.3, 34.7], [3.23, 35.03], [11.4, 37.67], [13.3, 38.27], [31.1, 48.68]], x);
const wingTop = curve([[2.3, 4.5], [3.2, 4.6], [5, 4.83], [8.5, 5.03], [11, 5.17], [16.3, 5.43], [21.5, 5.62], [29.8, 5.95], [31.1, 6.02]]);
const wingFoot = curve([[2.3, 2.38], [3.2, 2.52], [4.25, 2.77], [8.5, 3.62], [10.7, 4.1], [14.6, 4.65], [18.8, 5.08], [21.5, 5.28], [29.8, 5.8], [31.1, 5.88]]);
const wingRib = (x: number): Rib => {
  const [top, bot] = [wingTop(x), wingFoot(x)];
  return { x, lead: wingLead(x), trail: wingTrail(x), top, bot, te: lerp(bot, top, 0.4) };
};
const WING_RIBS = [2.3, 4.3, 6.8, 9.8, 13.3, 20.8, 30.2, 30.75, 31.1];

/** The tailplane's half: its leading and trailing edge, rising 0.14 a metre. */
const tailRib = (x: number, lead: number, trail: number): Rib => {
  const [y, t] = [6.68 + 0.132 * x, lerp(0.95, 0.2, x / 11.08)];
  return { x, lead, trail, top: y + t * 0.5, bot: y - t * 0.5, te: y };
};
const TAIL_RIBS = [tailRib(0.4, 56.9, 66.1), tailRib(2.1, 58.6, 66.65), tailRib(10.35, 66.5, 69.17), tailRib(10.8, 67.15, 69.25), tailRib(11.08, 67.9, 69.32)];

/** The fin's rings: y, leading edge, trailing edge, half thickness. */
const FIN_RINGS: ReadonlyArray<readonly [number, number, number, number]> = [
  [8.3, 53.2, finTrail(8.3), 0.56], [8.93, 54.05, finTrail(8.93), 0.54], [9.16, 55, finTrail(9.16), 0.53], [9.67, 56.05, finTrail(9.67), 0.52], [10.4, finLead(10.4), finTrail(10.4), 0.5],
  [14.6, finLead(14.6), finTrail(14.6), 0.36], [19.1, finLead(19.1), finTrail(19.1), 0.2], [19.33, 67.3, finTrail(19.33), 0.18], [TOP, 67.85, finTrail(TOP), 0.15],
];
const HINGE = 0.72;
/** The fin's section: chord fraction, share of the half thickness; the rudder's hinge fourth. */
const FIN_FOIL: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.03, 0.5], [0.12, 0.85], [0.38, 1], [HINGE, 0.62], [1, 0]];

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
  const hinge = (y: number): number => lerp(finLead(y), finTrail(y), HINGE);
  m.scope("skin", () => paint(m, [area("finSeam", [[hinge(10.4), 10.4], [hinge(10.4) + 0.08, 10.4], [hinge(18.1) + 0.08, 18.1], [hinge(18.1), 18.1]]), ...(l.fin ?? [])], l.finBase, faces, () => [0, 0, 1]));
  m.scope("tip", () => {
    const [y, lead, trail, t] = FIN_RINGS[FIN_RINGS.length - 1]!;
    const half = FIN_FOIL.map(([f, h]): P2 => [lerp(lead, trail, f), t * h]);
    m.facets(l.finBase, fanTris([...half.map(([d, x]) => at(d, y, x)), ...half.slice(1, -1).reverse().map(([d, x]) => at(d, y, -x))]), [0, 1, 0]);
  });
  if (l.art) m.scope("fin art", () => {
    const on = hullDecals(faces);
    l.art!.forEach((a, i) => on(m, a.mat, a.polys, 0.02 + 0.01 * i));
  });
}

/** A plate standing across x between x0 and x1: convex pieces in (d, y), the closed outline round them. */
function plate(m: MeshBuilder, mat: string, pieces: P2[][], outline: P2[], x0: number, x1: number): void {
  for (const [x, s] of [[Math.min(x0, x1), -1], [Math.max(x0, x1), 1]] as const) for (const p of pieces) m.facets(mat, fanTris(p.map(([d, y]) => at(d, y, x))), dir(s, 0, 0));
  const turn = outline.reduce((s, p, i) => { const q = outline[(i + 1) % outline.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]!;
    const [nd, ny] = [Math.sign(turn) * (q[1] - p[1]), -Math.sign(turn) * (q[0] - p[0])];
    m.facets(mat, fanTris([at(p[0], p[1], x0), at(q[0], q[1], x0), at(q[0], q[1], x1), at(p[0], p[1], x1)]), dir(0, ny, -nd));
  });
}

/** The winglet's rings, foot to tip: leading and trailing edge, y, x, half thickness; it leans 29 degrees out. */
const WINGLET: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [45.45, 48.66, 5.91, 31.06, 0.09], [46.05, 48.85, 6.2, 31.3, 0.07], [48.62, 50.05, 7.72, 32.13, 0.045], [49, 50.16, 7.83, 32.185, 0.04],
];

function winglet(m: MeshBuilder, mat: string, side: number): void {
  const [c, s] = [0.875, 0.485];
  const ring = ([lead, trail, y, x, t]: readonly [number, number, number, number, number]): Vec3[] =>
    [[0, 0], [0.15, 1], [0.5, 0.8], [1, 0], [0.5, -0.8], [0.15, -1]].map(([f, h]) => at(lerp(lead, trail, f!), y - h! * t * s, side * (x + h! * t * c)));
  const rs = WINGLET.map(ring);
  for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < 6; k++) {
    const j = (k + 1) % 6;
    const out = k < 3 ? 1 : -1;
    m.facets(mat, [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], dir(side * out * c, -out * s, k === 0 || k === 5 ? 0.2 : 0));
  }
  m.facets(mat, fanTris(rs[rs.length - 1]!), [0, 1, 0]);
  m.facets(mat, fanTris(rs[0]!), [0, -1, 0]);
}

// --- the engines ----------------------------------------------------------------------------------------

/** The engines: x, height of the axis, the intake's d. */
const ENGINES: ReadonlyArray<readonly [number, number, number]> = [[11.85, 2.24, 24.05], [20.8, 2.94, 31.9]];
type Profile = ReadonlyArray<readonly [number, number]>;
/** The painted cowls behind the lip as (behind the intake, radius). */
const CF6_COWL: Profile = [[0.34, 1.37], [1.3, 1.48], [2.9, 1.46], [4.75, 1.18]];
const RB211_COWL: Profile = [[0.34, 1.34], [1.4, 1.46], [3.2, 1.43], [5.3, 1.13]];

function engine(m: MeshBuilder, l: Livery, x: number, y: number, d0: number): void {
  const n = 16;
  const ring = ([d, r]: readonly [number, number]): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI;
    return at(d0 + d, y + r * Math.sin(t), x + r * Math.cos(t));
  });
  /** The rings joined, facing away from the axis (`out` 1), towards it (-1) or as `face` says along d. */
  const turned = (mat: string, prof: Profile, out: number, face = 0): void => {
    const rs = prof.map(ring);
    for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const t = ((k + 1) / n) * 2 * Math.PI;
      m.facets(mat, [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], dir(out * Math.cos(t), out * Math.sin(t), -face));
    }
  };
  const cone = (mat: string, [d, r]: readonly [number, number], tip: number, face: number): void => {
    const rs = ring([d, r]);
    for (let k = 0; k < n; k++) {
      const t = ((k + 1) / n) * 2 * Math.PI;
      m.facets(mat, [rs[k]!, rs[(k + 1) % n]!, at(d0 + tip, y, x)], dir(0.5 * Math.cos(t), 0.5 * Math.sin(t), -face));
    }
  };
  const ge = l.engine === "cf6";
  const cowl = ge ? CF6_COWL : RB211_COWL;
  const lip = cowl[0]!;
  m.scope("cowl", () => turned(l.cowl, cowl, 1));
  m.scope("intake", () => {
    turned("alloy", [lip, [0.06, lip[1] - 0.08]], 1, -0.5);
    turned("alloy", [[0.06, lip[1] - 0.08], [0.02, lip[1] - 0.2]], 0, -1);
    turned("duct", [[0.02, lip[1] - 0.2], [0.9, 1.19]], -1);
    cone("slot", [0.9, 1.19], 0.9, -1);
    // the fan's blades and the spinner
    const pts: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const p = (r: number, t: number): Vec3 => at(d0 + 0.84, y + r * Math.sin(t), x + r * Math.cos(t));
      const t = (k / n) * 2 * Math.PI;
      pts.push(p(0.34, t), p(1.15, t + 0.1), p(1.15, t + 0.27));
    }
    m.facets("blade", pts, dir(0, 0, 1));
    cone("hub", [0.82, 0.36], 0.35, -1);
  });
  m.scope("exhaust", () => {
    if (ge) {
      // the fan's annular nozzle, the bare core cowl behind it and the plug
      turned("slot", [[4.75, 1.18], [4.68, 0.86]], 0, 1);
      turned("core", [[4.3, 1.0], [5.5, 0.84], [6.75, 0.58]], 1);
      turned("slot", [[6.75, 0.58], [6.7, 0.36]], 0, 1);
      cone("core", [6.69, 0.38], 7.55, 1);
    } else {
      turned("nozzle", [[5.3, 1.13], [6.45, 0.93]], 1);
      turned("slot", [[6.45, 0.93], [6.1, 0.86]], -1);
      cone("slot", [6.1, 0.86], 6.1, 1);
    }
  });
}

/** The pylon: a slim blade over the cowl to the wing's leading edge and back under the wing. */
function pylon(m: MeshBuilder, x: number, y: number, d0: number, side: number): void {
  const lead = wingLead(x);
  const inside = (d: number): number => lerp(wingFoot(x), wingTop(x), d > lead + 4 ? 0.4 : 0.35);
  // (d, y, half width) round the blade, from its nose over the top
  const p: Array<[number, number, number]> = [
    [d0 + 1.3, y + 1.4, 0.05], [d0 + 2.8, y + 1.86, 0.27], [lead + 0.12, lerp(wingFoot(x), wingTop(x), 0.4), 0.32], [lead + 1.5, inside(lead + 1.5), 0.32],
    [lead + 4.8, inside(lead + 4.8), 0.07], [d0 + 7.6, y + 0.75, 0.22], [d0 + 6.4, y + 0.45, 0.28], [d0 + 4.9, y + 0.72, 0.3],
  ];
  const c = [0, 1].map((k) => p.reduce((s, q) => s + q[k]!, 0) / p.length);
  for (const s of [1, -1]) m.facets("white", p.flatMap((q, i) => {
    const w = p[(i + 1) % p.length]!;
    return [at(q[0], q[1], side * x + s * q[2]), at(w[0], w[1], side * x + s * w[2]), at(c[0]!, c[1]!, side * x + s * 0.3)];
  }), dir(s, 0, 0));
  p.forEach((q, i) => {
    const w = p[(i + 1) % p.length]!;
    m.facets(i < 3 ? "white" : "strut", fanTris([at(q[0], q[1], side * x - q[2]), at(w[0], w[1], side * x - w[2]), at(w[0], w[1], side * x + w[2]), at(q[0], q[1], side * x + q[2])]), dir(0, w[0] > q[0] ? 1 : -1, 0.001));
  });
}

/** The four canoe fairings a side of the flaps' tracks: x, how far each ends behind the trailing edge. */
const TRACKS: ReadonlyArray<readonly [number, number]> = [[5.64, 1.35], [8.5, 1.3], [14.6, 1.45], [18.4, 1.35]];

function trackFairing(m: MeshBuilder, x: number, past: number, side: number): void {
  const n = 6;
  const trail = wingTrail(x);
  const end = trail + past;
  const [w, h] = [0.36, x < 12 ? 0.56 : 0.46];
  const yw = wingFoot(x);
  const ring = (d: number, k: number, y: number): Vec3[] => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    return at(d, y + h * k * Math.sin(t), side * x + w * k * Math.cos(t));
  });
  const y1 = yw - 0.2;
  const rs = [ring(trail - 3.9, 0.5, yw), ring(trail - 2, 1, y1), ring(trail - 0.1, 0.92, y1 + 0.16), ring(end - 0.6, 0.45, y1 + 0.34)];
  for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI;
    m.facets("alloy", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], dir(Math.cos(t), Math.sin(t), 0));
  }
  for (const [r, tip, along] of [[rs[0]!, at(trail - 5, yw + 0.18, side * x), 1], [rs[3]!, at(end, y1 + 0.42, side * x), -1]] as const) {
    for (let k = 0; k < n; k++) m.facets("alloy", [r[k]!, r[(k + 1) % n]!, tip], dir(0.5 * Math.cos(((k + 1) / n) * 2 * Math.PI), 0.5 * Math.sin(((k + 1) / n) * 2 * Math.PI), along));
  }
}

// --- the assembled airframe -----------------------------------------------------------------------------------

/** The belly fairing: its top, foot and half width by d, a soft box in section. */
const FAIR_TOP = curve([[17.3, 3.15], [18, 3.6], [19, 4.05], [20.5, 4.55], [22, 4.62], [34, 4.55], [37, 4.3], [39.2, 3.95], [40.2, 3.55], [40.9, 3.05]]);
const FAIR_FOOT = curve([[17.3, 2.95], [18, 2.45], [19, 2.1], [20.5, 1.95], [22, 1.92], [38, 1.92], [39.2, 2.0], [40.2, 2.3], [40.9, 2.75]]);
const FAIR_HALF = curve([[17.3, 1.95], [18, 2.75], [19, 3.14], [20.5, 3.38], [22, 3.45], [36, 3.45], [38.5, 3.36], [39.2, 3.25], [40.2, 2.75], [40.9, 1.7]]);
const FAIR_WAIST = (d: number): number => lerp(FAIR_FOOT(d), FAIR_TOP(d), 0.45);
const FAIRING: Loft = {
  waist: FAIR_WAIST,
  half: (d) => [64, 44, 25, 8, -10, -28, -44, -62, -90].map((deg, k): P2 => {
    const [hw, cy, e] = [FAIR_HALF(d), FAIR_WAIST(d), 3];
    const t = (deg * Math.PI) / 180;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    const r = Math.pow(Math.pow(c, e) + Math.pow(Math.abs(s), e), -1 / e);
    return [k === 8 ? 0 : hw * r * c, cy + (s >= 0 ? FAIR_TOP(d) - cy : cy - FAIR_FOOT(d)) * r * s];
  }),
};
const FAIRING_STATIONS = [17.3, 18, 19.1, 20.6, 22.5, 36, 39.2, 40.2, 40.9];

function airframe(m: MeshBuilder, l: Livery): void {
  const skin = shell(HULL, HULL_STATIONS);
  const on = hullDecals(skin);
  const outward = (body: Loft) => (c: Vec3): Vec3 => [c[0] < 12 ? -0.25 * (12 - c[0]) / 5 : 0, (c[1] - body.waist(c[0])) / 1.1, c[2]];
  m.scope("fuselage", () => {
    m.scope("skin", () => {
      paint(m, [...cockpit(), ...(l.hull ?? [])], "white", skin, outward(HULL));
      const cap = (d: number, tip: Vec3, ahead: number, mat: (y: number) => string): void => {
        const s = HULL.half(d);
        for (const side of [1, -1]) for (let k = 0; k + 1 < s.length; k++) {
          const [p, q] = [s[k]!, s[k + 1]!];
          m.facets(mat((p[1] + q[1]) / 2), [at(d, p[1], side * p[0]), at(d, q[1], side * q[0]), tip], dir(0, 0, ahead));
        }
      };
      const noseMat = (y: number): string => (l.hull ?? []).find((r) => r.d0 <= 0 && r.halves.every(([a, b, , e]) => a * 0.01 + b * y >= e))?.mat ?? "white";
      cap(HULL_STATIONS[0]!, at(0, 5.5, 0), 1, noseMat);
      cap(68.6, at(68.6, 7.68, 0), -1, () => l.cone);
      // the auxiliary power unit's exhaust, high in the blunt end
      m.facets("slot", fanTris(ovalOutline(0, 7.74, 0.15, 0.22, 10).map(([x, y]) => at(68.615, y, x))), dir(0, 0, -1));
    });
    m.scope("wipers", () => {
      for (const s of [1, -1]) rod(m, "slot", at(4.52, 8.62, s * 0.3), at(4.9, 8.72, s * 0.78), 0.025, 3);
    });
    m.scope("cabin windows", () => {
      const pane = (d: number, y: number): P2[] => [[d - 0.12, y - 0.13], [d, y - 0.2], [d + 0.12, y - 0.13], [d + 0.12, y + 0.13], [d, y + 0.2], [d - 0.12, y + 0.13]];
      for (const [y, ds] of [[MAIN_Y, l.windows], [UPPER_Y, UPPER_WINDOWS]] as const) {
        if (l.rims) on(m, l.rims, ds.filter((d) => d > (l.rimsFrom ?? 0)).map((d) => rect(d - 0.165, d + 0.165, y - 0.24, y + 0.24)), 0.018, [1, -1], true);
        on(m, "glass", ds.map((d) => pane(d, y)), 0.03, [1, -1], true);
      }
    });
    m.scope("doors", () => {
      const outline = (c: number, y0: number, w: number, h: number, b: number): P2[][] => [
        rect(c - w, c - w + b, y0, y0 + h), rect(c + w - b, c + w, y0, y0 + h), rect(c - w + b, c + w - b, y0, y0 + b), rect(c - w + b, c + w - b, y0 + h - b, y0 + h),
      ];
      const doors: Array<[number, number]> = [...MAIN_DOORS.map((c): [number, number] => [c, 4.78]), [UPPER_DOOR, 7.58]];
      // the front main-deck door is a panel: the game docks its jet bridge there
      if (!l.hull?.some((r) => r.mat === "klmBlue")) on(m, "door", [rect(MAIN_DOORS[0]! - 0.49, MAIN_DOORS[0]! + 0.49, 4.82, 6.94)], 0.012);
      else on(m, "doorBlue", [rect(MAIN_DOORS[0]! - 0.49, MAIN_DOORS[0]! + 0.49, 4.82, 6.94)], 0.012);
      for (const [c, y0] of doors) {
        on(m, "seam", outline(c, y0, 0.55, 2.2, 0.07), 0.022);
        on(m, "glass", [rect(c + 0.08, c + 0.3, y0 + 1.0, y0 + 1.36)], 0.035, [1, -1], true);
      }
    });
    if (l.letters) m.scope("lettering", () => { for (const t of l.letters!) lettering(m, on, t); });
    for (const f of l.flags ?? []) on(m, f.mat, [rect(...f.at)], 0.03);
    m.scope("belly fairing", () => paint(m, l.hull ?? [], "white", shell(FAIRING, FAIRING_STATIONS), outward(FAIRING)));
    m.scope("antennas", () => {
      const blade = (d: number, y: number, up: number): void => {
        const p: P2[] = [[d, y], [d + 0.5, y], [d + 0.72, y + up * 0.42], [d + 0.5, y + up * 0.42]];
        plate(m, "white", [p], p, -0.04, 0.04);
      };
      blade(16.4, 9.93, 1);
      blade(44.8, 8.87, 1);
      blade(14.2, 2.14, -1);
      // the satellite aerial's dome on the crown
      const dome = [0, 1, 2, 3, 4, 5, 6, 7].map((k): P2 => [Math.cos((k * Math.PI) / 4 + 0.3927), Math.sin((k * Math.PI) / 4 + 0.3927)]);
      for (const [k, p] of dome.entries()) {
        const q = dome[(k + 1) % 8]!;
        const [low, high] = [[p, q].map(([u, v]) => at(34.5 + 1.1 * u, 8.76, 0.55 * v)), [p, q].map(([u, v]) => at(34.5 + 0.75 * u, 9.12, 0.3 * v))];
        m.facets("white", [low[0]!, low[1]!, high[1]!, low[0]!, high[1]!, high[0]!], dir(p[1] + q[1], 1, -p[0] - q[0]));
      }
      m.facets("white", fanTris(dome.map(([u, v]) => at(34.5 + 0.75 * u, 9.12, 0.3 * v))), [0, 1, 0]);
    });
  });
  m.scope("wings", () => {
    for (const side of [1, -1]) m.scope(side > 0 ? "left wing" : "right wing", () => {
      m.scope("wing", () => wing(m, "alloy", "wingGrey", WING_RIBS.map(wingRib), side));
      m.scope("winglet", () => winglet(m, l.winglet, side));
      m.scope("flap track fairings", () => { for (const [x, past] of TRACKS) trackFairing(m, x, past, side); });
      // the landing and turnoff lights in the leading edge beside the body
      m.scope("landing lights", () => {
        for (const x of [4.35, 4.95]) {
          const y = lerp(wingFoot(x), wingTop(x), 0.45);
          const rim = ovalOutline(0, 0, 0.17, 0.13, 8);
          const pts = rim.map(([u, v]) => at(wingLead(x + u) - 0.05 + Math.abs(v) * 0.3, y + v, side * (x + u)));
          m.facets("lampLanding", fanTris(pts), dir(0, 0, 1));
          // its housing, tapering into the wing
          rim.forEach((p, k) => {
            const q = rim[(k + 1) % rim.length]!;
            m.facets("alloy", [pts[k]!, pts[(k + 1) % rim.length]!, at(wingLead(x) + 0.5, y, side * x)], dir(side * (p[0] + q[0]), p[1] + q[1], 0));
          });
        }
      });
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
/** Every tyre is a 49 x 17: 1.24 m across. */
const TYRE = 0.62;
/** One wheel from the beam's side x0 out to x1: a tyre with a rounded outer shoulder and a light hub; it stands on y = 0. */
function wheel(m: MeshBuilder, d: number, x0: number, x1: number): void {
  const n = WHEEL_SIDES;
  const y = TYRE * Math.cos(Math.PI / n);
  const s = Math.sign(x1 - x0);
  const ring = (x: number, rr: number): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
    return at(d + rr * Math.cos(t), y + rr * Math.sin(t), x);
  });
  const rs = [ring(x0, TYRE), ring(lerp(x0, x1, 0.78), TYRE), ring(x1, TYRE * 0.84)];
  for (let i = 0; i < 2; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
    m.facets("tyre", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], dir(i * s, Math.sin(t), -Math.cos(t)));
  }
  m.facets("tyre", fanTris(rs[0]!), dir(-s, 0, 0));
  m.facets("tyre", fanTris(rs[2]!), dir(s, 0, 0));
  m.facets("hub", fanTris(ovalOutline(d, y, 0.28, 0.28, 8).map(([dd, yy]) => at(dd, yy, x1 + s * 0.015))), dir(s, 0, 0));
}

/** A box between two corners in (d, y, x). */
function box(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, x0: number, x1: number): void {
  m.slab(mat, [at(d0, y0, x0), at(d1, y0, x0), at(d1, y1, x0), at(d0, y1, x0)], dir(x1 - x0, 0, 0));
}

function gear(m: MeshBuilder): void {
  const y = TYRE * Math.cos(Math.PI / WHEEL_SIDES);
  m.scope("nose gear", () => {
    const d = 7.88;
    rod(m, "strut", at(d - 0.05, 2.6, 0), at(d, 1.3, 0), 0.15, 8);
    rod(m, "hub", at(d, 1.35, 0), at(d, y, 0), 0.09, 8);
    // the drag strut ahead, the torque links behind
    rod(m, "strut", at(d - 1.2, 2.6, 0), at(d - 0.05, 1.5, 0), 0.08, 6);
    rod(m, "strut", at(d - 0.12, 1.35, 0), at(d - 0.55, 1.0, 0), 0.06, 4);
    rod(m, "strut", at(d - 0.55, 1.0, 0), at(d - 0.05, y + 0.05, 0), 0.06, 4);
    rod(m, "strut", at(d, y, -0.42), at(d, y, 0.42), 0.1, 8);
    for (const s of [1, -1]) {
      wheel(m, d, s * 0.25, s * 0.66);
      // the bay's forward door and the landing light on the leg
      m.slab("white", [at(d - 1.05, 2.5, s * 0.5), at(d + 0.3, 2.4, s * 0.5), at(d + 0.27, 1.72, s * 0.62), at(d - 1.0, 1.8, s * 0.62)], dir(s * 0.05, 0, 0));
      box(m, "strut", d - 0.36, d - 0.12, 1.42, 1.7, s * 0.1, s * 0.36);
      m.facets("lampLanding", fanTris(ovalOutline(s * 0.23, 1.56, 0.11, 0.11, 8).map(([x, yy]) => at(d - 0.37, yy, x))), dir(0, 0, 1));
    }
  });
  const bogie = (name: string, x: number, axles: readonly [number, number], top: Vec3, brace: Vec3, drag: Vec3): void => m.scope(name, () => {
    const legD = (axles[0] + axles[1]) / 2;
    // the leg: the cylinder, the bright piston, the fork over the bogie beam
    const mid: Vec3 = [lerp(top[0], legD, 0.62), lerp(top[1], y + 0.25, 0.62), lerp(top[2], x, 0.62)];
    rod(m, "strut", at(...top), at(...mid), 0.25, 8);
    rod(m, "hub", at(...mid), at(legD, y + 0.2, x), 0.16, 6);
    box(m, "strut", legD - 0.26, legD + 0.26, y - 0.1, y + 0.38, x - 0.18, x + 0.18);
    box(m, "strut", axles[0] - 0.25, axles[1] + 0.25, y - 0.14, y + 0.15, x - 0.14, x + 0.14);
    // the side and drag braces, the torque links, the pitch trimmer
    rod(m, "strut", at(...brace), at(mid[0], mid[1] + 0.1, mid[2]), 0.11, 5);
    rod(m, "strut", at(...drag), at(mid[0] + 0.1, mid[1] + 0.1, mid[2]), 0.09, 5);
    rod(m, "strut", at(mid[0] - 0.18, mid[1] + 0.05, mid[2]), at(legD - 0.5, y + 0.5, x), 0.06, 4);
    rod(m, "strut", at(legD - 0.5, y + 0.5, x), at(axles[0] + 0.12, y + 0.1, x), 0.06, 4);
    for (const d of axles) {
      rod(m, "strut", at(d, y, x - 0.5), at(d, y, x + 0.5), 0.11, 5);
      for (const k of [1, -1]) wheel(m, d, x + k * 0.34, x + k * 0.78);
    }
  });
  for (const s of [1, -1]) {
    const side = s > 0 ? "left" : "right";
    bogie(`${side} wing gear`, s * 5.5, [31.5, 32.95], [32.2, 3.25, s * 5.4], [32.2, 2.6, s * 3.3], [33.7, 3.2, s * 5.4]);
    // the door on the outer side of the wing gear's leg, flaring outward
    m.scope(`${side} wing gear door`, () => m.slab("white", [at(31.2, 2.95, s * 5.85), at(33.4, 2.95, s * 5.85), at(33.25, 1.75, s * 6.5), at(31.45, 1.75, s * 6.5)], dir(s * 0.06, 0.03, 0)));
    bogie(`${side} body gear`, s * 1.92, [34.45, 35.9], [35.3, 2.3, s * 1.92], [35.2, 2.05, s * 3], [36.9, 2.1, s * 1.92]);
    // the long doors beside the centre line
    m.scope(`${side} body gear door`, () => m.slab("white", [at(33.6, 2.0, s * 0.95), at(36.2, 2.0, s * 0.95), at(35.9, 0.85, s * 0.62), at(34.2, 0.85, s * 0.62)], dir(-s * 0.06, 0, 0)));
  }
}

// --- the exported builders -------------------------------------------------------------------------------------------

const liveryOf = (params?: ParamValues): Livery => LIVERIES[resolveParams(B747_PARAMS, params).livery!]!();
/** The rudder's hinge line, a shade off the fin's colour. */
const FIN_SEAM: Record<string, string> = { navy: "#2c3b5b", lhBlue: "#272e66" };

export function b747(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const m = new MeshBuilder({ ...paletteOf(l), finSeam: { color: FIN_SEAM[l.finBase] ?? "#c6cacf", roughness: 0.45 } });
  m.part("airframe", [0, 0, 0], () => airframe(m, l));
  m.part("gear", [0, 0, 0], () => gear(m));
  return m;
}

export function b747Lod(params?: ParamValues): MeshBuilder {
  const l = liveryOf(params);
  const stations = [...HULL_STATIONS].reverse().map((d) => {
    const s = HULL.half(d);
    return { a: NOSE_X - d, sec: [...s, ...s.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])] };
  });
  const ge = l.engine === "cf6";
  const engines = ENGINES.flatMap(([x, y, d]) => [1, -1].map((s): AirEngine => ({ axis: "x", c: [s * x, y], front: NOSE_X - d, back: NOSE_X - d - 6.2, r: 1.46, cowl: l.cowl, intake: "slot", nozzle: ge ? "core" : "nozzle" })));
  const far = (ribs: readonly Rib[]) => ribs.map((r) => ({ s: r.x, lead: NOSE_X - r.lead, chord: r.trail - r.lead, thick: r.top - r.bot, mid: (r.top + r.bot) / 2 }));
  const hullPaint = (sin: number, a: number): string => l.farHull?.(sin, NOSE_X - a) ?? "white";
  return airLod({
    palette: paletteOf(l), axis: "x", fuselage: stations, nose: [NOSE_X, 5.5, 0], paint: hullPaint, tailMat: l.cone,
    windscreen: { a0: NOSE_X - 5.9, a1: NOSE_X - 4.6, s: 0.6 }, keep: [NOSE_X - 8.5, NOSE_X - 21.5, NOSE_X - 30, ...(l.finBase === "lhBlue" ? [NOSE_X - 52.5] : [])],
    wings: [{ axis: "z", stations: far([3.3, 13.3, 31.1].map((x) => wingRib(x))), mirror: true, mat: "alloy" }],
    fins: [1, -1].map((s): AirFin => ({ chordAxis: "x", rings: [WINGLET[0]!, WINGLET[3]!].map(([lead, trail, y, x, t]) => [y, NOSE_X - lead, trail - lead, t * 2, s * x] as const), bands: [[-1e3, l.winglet]], optional: 2 })),
    engines,
    parts: [{ draw: (m) => {
      // the tailplane, a plate a side
      const [a, b] = [tailRib(0, 56.5, 66), TAIL_RIBS[TAIL_RIBS.length - 1]!];
      for (const s of [1, -1]) {
        for (const up of [1, -1]) {
          const y = (q: Rib): number => (up > 0 ? q.top : q.bot);
          lodPolygon(m, "alloy", [at(a.lead, a.te, s * a.x), at(a.trail, y(a), s * a.x), at(b.trail, y(b), s * b.x), at(b.lead, b.te, s * b.x)], [0, up, 0]);
        }
        lodPolygon(m, "alloy", [at(a.trail, a.top, s * a.x), at(b.trail, b.top, s * b.x), at(b.trail, b.bot, s * b.x), at(a.trail, a.bot, s * a.x)], [-1, 0, 0]);
      }
      // the fin as a wedge, sharp ahead and flat behind, its foot inside the body, its fields cut as the full model's
      const p = ([[53.66, 7.9], [66.3, 7.9], [finTrail(TOP), TOP], [67.2, TOP]] as P2[]).map(([d, y]): Vec3 => [d, y, 0.025 * (d - lerp(53.66, 67.2, (y - 7.9) / (TOP - 7.9)))]);
      paint(m, l.farFin ?? l.fin ?? [], l.finBase, [p], () => [0, 0, 1]);
      const [foot, tip] = [p[1]!, p[2]!];
      lodPolygon(m, l.finBase, [at(...foot), at(...tip), at(tip[0], tip[1], -tip[2]), at(foot[0], foot[1], -foot[2])], [-1, 0, 0]);
    } }],
  });
}
