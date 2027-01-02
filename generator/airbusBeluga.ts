// The Airbus A300-600ST Beluga (docs/models/aircraft.md), drawn from Julien Scavini's dimensioned
// three-view and photographs of F-GSTD, Beluga 4, in the livery it wore from 2014
// (assets/airbus-beluga/SOURCES.md).
//
// `d` is metres behind the nose, y above the ground, x across (starboard is +). The three-view
// (3840 px wide) was measured at 35.2 px/m, the scale that gives the published box of
// 56.15 m x 44.84 m x 17.24 m:
//   the nose tip at y 3.14, the windscreen's foot at d 1.35, y 4.13 and its head at d 1.85, y 4.70;
//   the cargo door's forehead starts right over it, climbs at 55 degrees to y 8.8 at d 5 and rounds
//   into the crown, level at y 12.17 from d 11 to d 33, then falls 0.18 a metre to the tail;
//   the bulge 7.40 m wide at y 8.46, a circle, over the A300's 5.64 m tube, whose keel lies at
//   y 1.86 under the cockpit and 2.43 behind the nose gear;
//   the crease between the two at y 5.47, dipping to 4.75 over the cockpit's side windows;
//   the door's seam upright at d 10.77 down to y 6.6, slanting to the crease at d 8.3 and running
//   forward along it to the forehead;
//   wing leading edge d 21.26 at x 3.7 and 31.85 at x 21.6, trailing edge straight at d 30.25 to
//   x 9.1, then swept to 35.2; engines x 7.98, intake d 17.75; fin from d 47.7, y 12.1 to
//   d 55.9, y 17.2, its dorsal strake from d 42; endplate fins y 6.43 to 10.8 at x 8.
// The wheels' track is the published 9.60 m (the drawing's legs stand 0.8 m further in).
//
// The photographs give the paint. Their side view was turned by 2.8 degrees to lay it on the
// drawing: the blue band's front edge runs at 45 degrees from the keel at d 38.5 into the fin's
// leading edge, its rear edge from the keel at d 45.5 to the rudder at y 11.4.
//
// Axes: nose at +X, +Y up, wheels on y = 0, starboard +Z.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { PALETTE, curve, fanTris, lerp, ovalOutline, rod, unit, type P2 } from "./airframeShapes.ts";
import { LOD_GLASS, LOD_PALETTE, lodPolygon } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";

const LENGTH = 56.15;
const TOP = 17.24;
const HALF_SPAN = 22.42;
/** The model point of (d, y, x). */
const at = (d: number, y: number, x: number): Vec3 => [LENGTH / 2 - d, y, x];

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

/** Draws polygons given in (d, y, |x|) on the sides asked for, each piece in the first field that holds it, else in `base`; `face` is the sign of their corners' cross product in (d, y, x) that points outward. */
function paint(m: MeshBuilder, regions: readonly Region[], base: string, polys: readonly Poly[], face: number): void {
  for (const poly of polys) {
    const n = cross(minus(poly[1]!, poly[0]!), minus(poly[2]!, poly[0]!));
    // (d, y, x) is left-handed
    const o: Vec3 = [-n[0] * face, n[1] * face, n[2] * face];
    const emit = (mat: string, p: Poly): void => {
      for (const side of [1, -1]) m.facets(mat, fanTris(p.map(([d, y, x]) => at(d, y, side * x))), [o[0], o[1], side * o[2]]);
    };
    const [lo, hi] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0]))];
    let rest: Poly[] = [poly];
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
        else {
          emit(r.mat, held);
          next.push(...left);
        }
      }
      rest = next;
    }
    for (const p of rest) emit(base, p);
  }
}

// --- the fuselage ---------------------------------------------------------------------------------

/**
 * The fuselage's half section at d, by its lines along the body: the crown, the bulge's widest
 * point, its foot on the crease, the tube's widest point and the keel.
 */
interface Hull {
  top: (d: number) => number; bulge: (d: number) => number; bulgeY: (d: number) => number;
  foot: (d: number) => number; crease: (d: number) => number;
  half: (d: number) => number; halfY: (d: number) => number; keel: (d: number) => number;
  /** The superellipse exponent of the crown: boxier over the forehead. */
  e: (d: number) => number;
}
const hull = (): Hull => ({
  top: curve([[0, 3.18], [0.03, 3.27], [0.12, 3.41], [0.3, 3.61], [0.55, 3.77], [0.9, 3.96], [1.35, 4.14], [1.6, 4.43], [1.85, 4.72], [2.25, 5.1], [2.72, 5.63], [3, 6.04], [3.5, 6.77], [4, 7.48], [4.5, 8.14], [5, 8.78], [5.5, 9.37], [6, 9.86], [6.5, 10.31], [7, 10.71], [7.5, 11.05], [8, 11.33], [8.5, 11.57], [9, 11.76], [10, 12.03], [11, 12.16], [12, 12.17], [33, 12.17], [34, 12.14], [35, 12.07], [36, 11.96], [37, 11.82], [38, 11.64], [40, 11.29], [44, 10.57], [48, 9.84], [51, 9.28], [52.8, 8.95], [53.6, 8.6], [54.6, 7.95], [55.4, 7.7]]),
  bulge: curve([[0, 0.03], [0.03, 0.12], [0.12, 0.25], [0.3, 0.34], [0.55, 0.45], [0.9, 0.55], [1.35, 0.62], [1.85, 0.66], [2.25, 0.74], [2.72, 0.95], [3, 1.06], [3.5, 1.34], [4, 1.66], [4.5, 1.96], [5, 2.27], [5.5, 2.56], [6, 2.83], [7, 3.23], [8, 3.5], [9, 3.64], [10.77, 3.7], [35.5, 3.7], [38, 3.62], [40, 3.33], [44, 2.56], [48, 1.82], [52, 1.1], [54, 0.66], [55.4, 0.42]]),
  bulgeY: curve([[0, 3.16], [0.12, 3.35], [0.3, 3.53], [0.55, 3.67], [0.9, 3.82], [1.35, 3.95], [1.85, 4.43], [2.25, 4.82], [2.72, 5.12], [3, 5.33], [3.5, 5.78], [4, 6.2], [5, 7], [6, 7.6], [7, 8], [8, 8.25], [10.77, 8.46], [34, 8.46], [38, 8.2], [42, 7.95], [46, 7.85], [50, 7.95], [53, 7.95], [55.4, 7.45]]),
  foot: curve([[0, 0.05], [0.03, 0.18], [0.12, 0.38], [0.3, 0.54], [0.55, 0.7], [0.9, 0.84], [1.35, 0.95], [1.85, 1.01], [2.25, 1.08], [2.72, 1.2], [3.5, 1.5], [4, 1.72], [4.5, 1.94], [5, 2.14], [5.5, 2.33], [6, 2.5], [7, 2.72], [7.7, 2.8], [37, 2.8], [40, 2.64], [44, 2.17], [48, 1.62], [52, 1.02], [54, 0.62], [55.4, 0.4]]),
  crease: curve([[0, 3.15], [0.12, 3.26], [0.3, 3.38], [0.55, 3.5], [0.9, 3.62], [1.35, 3.74], [1.85, 4.16], [2.25, 4.5], [2.72, 4.74], [3.5, 4.77], [4, 4.79], [4.5, 4.84], [5, 4.94], [6, 5.17], [7, 5.38], [7.8, 5.47], [38, 5.47], [41, 5.53], [44, 5.72], [47, 6.2], [50, 6.95], [52.5, 7.35], [55.4, 7.3]]),
  half: curve([[0, 0.06], [0.03, 0.22], [0.12, 0.44], [0.3, 0.66], [0.55, 0.87], [0.9, 1.08], [1.35, 1.27], [2, 1.5], [3, 1.84], [4, 2.17], [5, 2.5], [6, 2.72], [7, 2.8], [8, 2.82], [36, 2.82], [38, 2.8], [40, 2.67], [44, 2.2], [48, 1.65], [52, 1.03], [54, 0.63], [55.4, 0.42]]),
  halfY: curve([[0, 3.14], [1.35, 3.15], [3, 3.35], [5, 3.9], [7, 4.5], [9, 4.95], [11, 5.2], [37, 5.22], [41, 5.3], [44, 5.5], [47, 5.95], [50, 6.75], [52.5, 7.2], [55.4, 7.22]]),
  keel: curve([[0, 3.1], [0.03, 3], [0.12, 2.87], [0.3, 2.7], [0.55, 2.53], [0.9, 2.36], [1.35, 2.19], [2, 2.04], [3, 1.9], [4, 1.86], [5, 1.86], [6, 1.92], [7.5, 2.06], [9, 2.26], [10.5, 2.42], [12, 2.43], [24, 2.54], [34, 2.8], [38, 2.91], [40, 3.11], [42, 3.46], [44, 3.95], [46, 4.6], [48, 5.34], [50, 6.06], [52, 6.6], [54, 6.85], [55.4, 6.98]]),
  e: curve([[0, 2], [1, 1.9], [1.85, 1.75], [2.72, 2], [3.5, 2.5], [5, 2.5], [8, 2.15], [10.77, 2]]),
});
/** The door's upright seam lies between two stations of its own. */
const SEAM_D = 10.75;
const STATIONS = [0.03, 0.12, 0.3, 0.55, 0.9, 1.35, 1.6, 1.85, 2.25, 2.72, 3.2, 3.8, 4.5, 5.2, 6, 6.9, 7.8, 9, SEAM_D, SEAM_D + 0.06, 33, 34.8, 36.6, 38.5, 41.5, 44.5, 47.5, 50.5, 52.8, 53.8, 54.7, 55.4];
/** The crown's points, by their angle; then the flare down to the crease, by height (share of the drop) and reach (share of the way in). */
const CROWN = [90, 80, 70, 60, 50, 40, 30, 20, 9.5, 0];
const FLARE: P2[] = [[0.17, 0.05], [0.37, 0.22], [0.62, 0.52], [1, 1]];
const SHOULDER = [26, 56, 90];
const BELLY = [14, 29, 44, 59, 74, 90];

/** The same points on a plain oval, by angle: the nose ahead of the windscreen. */
const ROUND = [90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 39, 33, 27, 21, 14, 7, 0, -14, -29, -44, -59, -74, -90];

const rad = (deg: number): number => (deg * Math.PI) / 180;
/** The half section at d, from the crown (x = 0) down to the keel (x = 0): (x, y). */
function halfSection(h: Hull, d: number): P2[] {
  const [top, w, wy, f, c, b, by, k, e] = [h.top(d), h.bulge(d), h.bulgeY(d), h.foot(d), h.crease(d), h.half(d), h.halfY(d), h.keel(d), h.e(d)];
  const out: P2[] = CROWN.map((deg, i) => [i === 0 ? 0 : w * Math.pow(Math.max(0, Math.cos(rad(deg))), 2 / e), wy + (top - wy) * Math.pow(Math.sin(rad(deg)), 2 / e)]);
  for (const [v, u] of FLARE) out.push([lerp(w, f, u), lerp(wy, c, v)]);
  for (const deg of SHOULDER) out.push([f + (b - f) * Math.sin(rad(deg)), by + (c - by) * Math.cos(rad(deg))]);
  BELLY.forEach((deg, i) => out.push([i === BELLY.length - 1 ? 0 : b * Math.cos(rad(deg)), by + (k - by) * Math.sin(rad(deg))]));
  // from the oval of the nose into the Beluga's own section across the windscreen
  const blend = Math.min(1, Math.max(0, (d - 1.2) / 1.5));
  if (blend === 1) return out;
  return out.map(([x, y], i): P2 => {
    const a = rad(ROUND[i]!);
    return [lerp(i === 0 || i === out.length - 1 ? 0 : b * Math.cos(a), x, blend), lerp(by + (a > 0 ? top - by : by - k) * Math.sin(a), y, blend)];
  });
}

/** The faces between half sections given at their stations, four-sided where they are flat enough. */
function shell(ds: readonly number[], secs: readonly P2[][]): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const p = (q: number, k: number): Vec3 => [ds[q]!, secs[q]![k]![1], secs[q]![k]![0]];
    for (let k = 0; k + 1 < secs[0]!.length; k++) out.push(...flat4(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)));
  }
  return out;
}

type Decal = (m: MeshBuilder, mat: string, polys: readonly P2[][], off: number, sides?: readonly number[]) => void;
/** Draws convex outlines given in (d, y) `off` proud of the sides of `faces`, cut along the faces' edges so that they never sink in. */
function decals(faces: readonly Poly[]): Decal {
  const cells = faces.map((f) => {
    const [p, q, r] = [f[0]!, f[1]!, f[2]!];
    let n = unit(cross(minus(q, p), minus(r, p)));
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    // pushed sideways only, so that the pieces of an outline stay joined across an edge
    return { r: n[2] > 0.15 ? area("", f.map((w): P2 => [w[0], w[1]])) : null, n, x: (d: number, y: number): number => p[2] - (n[0] * (d - p[0]) + n[1] * (y - p[1])) / n[2], y0: Math.min(...f.map((w) => w[1])), y1: Math.max(...f.map((w) => w[1])) };
  });
  return (m, mat, polys, off, sides = [1, -1]) => {
    for (const poly of polys) {
      const [d0, d1, y0, y1] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[1]))];
      for (const c of cells) {
        if (!c.r || d1 <= c.r.d0 || d0 >= c.r.d1 || y1 <= c.y0 || y0 >= c.y1) continue;
        let held: Poly = poly.map(([d, y]): Vec3 => [d, y, 0]);
        for (const h of c.r.halves) if (held.length >= 3) held = cut(held, h)[0];
        if (held.length < 3) continue;
        const pts = held.map(([d, y]): Vec3 => [d, y, c.x(d, y) + off]);
        for (const side of sides) m.facets(mat, fanTris(pts.map(([d, y, x]) => at(d, y, side * x))), [-c.n[0], c.n[1], side * c.n[2]]);
      }
    }
  };
}

const rect = (d0: number, d1: number, y0: number, y1: number): P2[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const ring = (d0: number, d1: number, y0: number, y1: number, b: number): P2[][] => [rect(d0, d0 + b, y0, y1), rect(d1 - b, d1, y0, y1), rect(d0 + b, d1 - b, y0, y0 + b), rect(d0 + b, d1 - b, y1 - b, y1)];

/** The six cockpit panes: the two windscreens head-on, (|x|, y), the two side panes a side in (d, y). */
function cockpit(): Region[] {
  const front = area("glass", [[0.05, 4.21], [0.89, 4.3], [0.8, 4.72], [0.05, 4.7]]);
  return [
    { mat: "glass", d0: 1, d1: 2.72, halves: [...front.halves.map(([a, b, , e]): Half => [0, b, a, e]), [-1, 0, 0, -2.7]] },
    area("glass", [[2.0, 4.13], [2.86, 4.13], [2.86, 4.72], [2.55, 4.74], [2.36, 4.68]], [[0, 0.2, 1, 0.97 + 0.2 * 4.3]]),
    area("glass", [[2.98, 4.13], [3.48, 4.13], [3.44, 4.47], [3.24, 4.74], [2.98, 4.74]]),
  ];
}

// --- the paint -------------------------------------------------------------------------------------

/** The blue band's front edge at height y (the photographs: 45 degrees), its rear edge. */
const bandFront = (y: number): number => 35.74 + y;
const bandRear = (y: number): number => 45.52 + (y - 4.1) * 1.075;
/** The band over the fuselage, the strake and the fin. */
const blueBand = (): Region => area("airbusBlue", [[bandFront(0), 0], [bandRear(0), 0], [bandRear(20), 20], [bandFront(20), 20]]);

/** The fin's net of crossing arcs, (d, y), traced from the side photograph: each tone's cells. */
const ARCS = (): Record<string, P2[][]> => ({
  finPale: [
    [[51.31, 15.35], [50.54, 14.75], [50.69, 14.31], [51.56, 14.67]],
    [[51.56, 14.67], [50.69, 14.31], [51.23, 13.57], [52.01, 13.99]],
    [[49.82, 13.98], [49.27, 13.48], [49.85, 13.38], [50.29, 13.40]],
    [[48.61, 12.68], [47.87, 12.33], [48.47, 11.66], [49.21, 12.14]],
    [[49.21, 12.14], [48.47, 11.66], [50.00, 11.61]],
    [[50.96, 12.73], [50.08, 12.50], [51.06, 11.91], [51.87, 12.27]],
  ],
  finLight: [
    [[50.29, 13.40], [49.27, 13.45], [50.08, 12.50], [50.96, 12.73]],
    [[52.57, 13.51], [51.86, 13.10], [52.41, 12.80], [52.96, 13.34]],
    [[53.34, 12.02], [52.64, 12.12], [51.96, 11.64], [52.86, 11.56]],
    [[52.31, 11.09], [51.22, 11.22], [50.16, 10.85], [51.57, 10.61]],
  ],
  finMid: [
    [[53.47, 17.17], [53.25, 17.16], [53.20, 16.21], [53.45, 16.22]],
    [[53.45, 16.22], [53.20, 16.21], [52.80, 15.36], [53.13, 15.06]],
    [[53.13, 15.06], [52.80, 15.36], [52.37, 14.90], [52.65, 14.40]],
    [[52.65, 14.40], [52.37, 14.90], [51.69, 14.55], [52.04, 13.99]],
    [[52.04, 13.99], [51.30, 13.58], [51.86, 13.10], [52.57, 13.51]],
    [[50.63, 14.24], [50.12, 14.25], [49.82, 13.98], [50.29, 13.40], [51.23, 13.57]],
    [[50.02, 12.50], [48.61, 12.68], [49.21, 12.14], [51.09, 11.92]],
    [[51.09, 11.92], [49.21, 12.14], [50.06, 11.67]],
    [[50.00, 11.61], [48.53, 11.66], [50.16, 10.85], [51.22, 11.22]],
    [[53.80, 13.06], [53.35, 13.17], [52.87, 12.64], [53.57, 12.48]],
    [[52.64, 12.12], [51.93, 12.27], [51.12, 11.92], [51.96, 11.64]],
    [[51.57, 10.61], [50.16, 10.85], [50.33, 10.04], [51.07, 10.33]],
    [[50.16, 10.85], [49.02, 10.73], [49.26, 9.86], [50.33, 10.04]],
    [[49.02, 10.73], [48.00, 10.88], [47.99, 9.86], [49.26, 9.86]],
    [[48.00, 10.88], [47.03, 11.15], [47.02, 10.07], [47.99, 9.86]],
    [[47.03, 11.15], [46.31, 10.41], [47.02, 10.07]],
  ],
  finSteel: [
    [[53.79, 17.19], [53.60, 17.18], [53.72, 16.04], [53.91, 16.05]],
    [[53.91, 16.05], [53.72, 16.04], [53.45, 14.89], [53.77, 15.03]],
    [[53.77, 15.03], [53.45, 14.89], [52.64, 13.45], [52.96, 13.34]],
    [[53.35, 13.17], [52.96, 13.28], [52.41, 12.80], [52.87, 12.64]],
    [[51.89, 13.10], [50.96, 12.73], [51.55, 12.38], [52.35, 12.74]],
    [[53.30, 11.45], [52.80, 11.49], [51.57, 10.61], [52.64, 10.85]],
  ],
});
function finPaint(): Region[] {
  const out: Region[] = [];
  // the white strip behind the leading edge, the cells, then the band
  out.push(area("white", [[30, 12.12], [47.96, 12.12], [53.3, 17.46], [30, 17.46]]));
  const arcs = ARCS();
  for (const mat of ["finPale", "finLight", "finMid", "finSteel"]) for (const p of arcs[mat]!) out.push(area(mat, p));
  out.push(blueBand(), area("airbusBlue", [[45, 11.35], [70, 11.35], [70, 20], [45, 20]]));
  return out;
}

// --- lettering --------------------------------------------------------------------------------------

/** A letter's strokes in a cell one high: u runs along the reading direction. Bold sans capitals, rounded as photographed. */
const LETTERS: Record<string, { w: number; lines: P2[][]; pieces?: P2[][] }> = {
  // its legs cut level, its bar low: the real one's stops short of the right leg
  A: { w: 1.16, lines: [], pieces: [[[0, 0], [0.22, 0], [0.69, 1], [0.47, 1]], [[0.94, 0], [1.16, 0], [0.69, 1], [0.47, 1]], [[0.29, 0.16], [0.8, 0.16], [0.73, 0.33], [0.37, 0.33]]] },
  I: { w: 0.24, lines: [[[0.12, 0], [0.12, 1]]] },
  R: { w: 0.84, lines: [[[0.1, 0], [0.1, 0.91], [0.52, 0.91], [0.68, 0.83], [0.73, 0.67], [0.68, 0.5], [0.52, 0.41], [0.24, 0.41]], [[0.46, 0.42], [0.74, 0]]] },
  B: { w: 0.8, lines: [[[0.5, 0.52], [0.1, 0.52], [0.1, 0.91], [0.48, 0.91], [0.62, 0.84], [0.66, 0.72], [0.61, 0.59], [0.5, 0.52]], [[0.1, 0.52], [0.1, 0.09], [0.52, 0.09], [0.67, 0.17], [0.71, 0.3], [0.66, 0.44], [0.5, 0.52]]] },
  U: { w: 0.9, lines: [[[0.1, 1], [0.1, 0.38], [0.17, 0.2], [0.32, 0.1], [0.56, 0.1], [0.71, 0.2], [0.78, 0.38], [0.78, 1]]] },
  S: { w: 0.8, lines: [[[0.7, 0.8], [0.52, 0.91], [0.28, 0.91], [0.14, 0.81], [0.13, 0.66], [0.25, 0.56], [0.55, 0.47], [0.69, 0.36], [0.68, 0.2], [0.53, 0.09], [0.27, 0.09], [0.08, 0.2]]] },
  E: { w: 0.74, lines: [[[0.68, 0.91], [0.1, 0.91], [0.1, 0.09], [0.68, 0.09]], [[0.18, 0.5], [0.6, 0.5]]] },
  L: { w: 0.68, lines: [[[0.1, 1], [0.1, 0.09], [0.64, 0.09]]] },
  G: { w: 0.96, lines: [[[0.82, 0.78], [0.64, 0.9], [0.38, 0.9], [0.18, 0.78], [0.1, 0.5], [0.18, 0.22], [0.38, 0.1], [0.64, 0.1], [0.82, 0.24], [0.82, 0.48], [0.52, 0.48]]] },
  4: { w: 0.86, lines: [[[0.62, 0], [0.62, 0.9], [0.5, 0.9], [0.12, 0.32], [0.84, 0.32]]] },
};
/** A polyline as a bar `t` wide, mitred at its bends: convex pieces, each joined to the next along its whole edge. */
function bar(l: readonly P2[], t: number): P2[][] {
  const dir = l.slice(1).map((q, i): P2 => {
    const p = l[i]!;
    const s = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[0] - p[0]) / s, (q[1] - p[1]) / s];
  });
  const side = l.map((p, i): [P2, P2] => {
    const [a, b] = [dir[Math.max(0, i - 1)]!, dir[Math.min(dir.length - 1, i)]!];
    const n: P2 = [-(a[1] + b[1]), a[0] + b[0]];
    const s = Math.hypot(n[0], n[1]);
    const k = (t / 2) / Math.max(0.45, (n[0] * -a[1] + n[1] * a[0]) / s) / s;
    return [[p[0] + n[0] * k, p[1] + n[1] * k], [p[0] - n[0] * k, p[1] - n[1] * k]];
  });
  return dir.map((_, i) => [side[i]![0], side[i]![1], side[i + 1]![1], side[i + 1]![0]]);
}
/** Text as convex pieces in (u, v), `h` tall, spaced to fill `width`; `t` is the bars' share of the height. */
function word(text: string, h: number, width: number, t: number): P2[][] {
  const cells = [...text].map((ch) => LETTERS[ch]!);
  const k = width / cells.reduce((s, c) => s + c.w, 0.08 * (cells.length - 1));
  const out: P2[][] = [];
  let u = 0;
  for (const c of cells) {
    for (const q of c.pieces ?? []) out.push(q.map(([a, b]): P2 => [u + a * k, b * h]));
    for (const l of c.lines) for (const q of bar(l.map(([a, b]): P2 => [u + a * k, b * h]), t * h)) out.push(q.map(([a, b]): P2 => [a, Math.min(h, Math.max(0, b))]));
    u += (c.w + 0.08) * k;
  }
  return out;
}

interface Title { d0: number; d1: number; y: number; h: number }
/** The titles: AIRBUS nearest the nose on both sides, read aft to port and forward to starboard. */
const AIRBUS: Title = { d0: 10.95, d1: 24.1, y: 6.95, h: 2.3 };
const BELUGA: Title = { d0: 24.5, d1: 34.5, y: 7.72, h: 1.55 };

/** One title on both sides, paler towards its head: cut into as many bands as it has tones, the lowest first. */
function title(m: MeshBuilder, on: Decal, text: string, t: Title, mats: readonly string[]): void {
  const pieces = word(text, t.h, t.d1 - t.d0, 0.2);
  const n = mats.length;
  for (const side of [1, -1]) mats.forEach((mat, i) => {
    const part = pieces.map((p): P2[] => {
      let held: Poly = p.map(([u, v]): Vec3 => [u, v, 0]);
      if (i > 0) held = cut(held, [0, 1, 0, (t.h * i) / n])[0];
      if (i < n - 1 && held.length >= 3) held = cut(held, [0, -1, 0, (-t.h * (i + 1)) / n])[0];
      return held.map(([u, v]): P2 => [side > 0 ? t.d1 - u : t.d0 + u, t.y + v]);
    });
    on(m, mat, part.filter((p) => p.length >= 3), 0.03, [side]);
  });
}

/** Small lettering in the stroke font on one side, from d0 to d1. */
function small(m: MeshBuilder, on: Decal, mat: string, text: string, d0: number, d1: number, y: number, h: number, side: number, off = 0.03): void {
  const pitch = (d1 - d0) / text.length;
  const strokes: P2[][] = [];
  [...text].forEach((ch, i) => {
    const t = strokeText(ch, i * pitch, 0, h, pitch * 0.88, 0, false, h * 0.17);
    // the real lettering is sans serif: an I is its stem alone
    for (let k = 0; k < (ch === "I" ? 6 : t.length); k += 6) strokes.push([t[k]!, t[k + 1]!, t[k + 2]!, t[k + 5]!]);
  });
  on(m, mat, strokes.map((q) => q.map(([u, v]): P2 => [side > 0 ? d1 - u : d0 + u, y + v])), off, [side]);
}

/** The fleet number on the forehead, head-on: its pieces in (x, height along the slope) laid on the centre of the door. */
function foreheadNumber(m: MeshBuilder, skin: readonly Poly[]): void {
  const [w, h, y0, y1] = [1.9, 1, 7.55, 9.2];
  const pieces = word("4", h, w, 0.27);
  const slots = [...skin].filter((f) => f.every((p) => p[0] > 3 && p[0] < 6.95 && p[1] > 6.4));
  for (const f of slots) {
    const n0 = cross(minus(f[1]!, f[0]!), minus(f[2]!, f[0]!));
    const n = unit(n0[1] < 0 ? [-n0[0], -n0[1], -n0[2]] : n0);
    if (n[0] > -0.25) continue;
    const dAt = (x: number, y: number): number => f[0]![0] - (n[1] * (y - f[0]![1]) + n[2] * (x - f[0]![2])) / n[0];
    for (const side of [1, -1]) {
      const cell = area("", f.map((p): P2 => [side * p[2], p[1]]));
      for (const q of pieces) {
        // seen from the front, starboard is on the left
        let held: Poly = q.map(([u, v]): Vec3 => [w / 2 - u, lerp(y0, y1, v), 0]);
        for (const e of cell.halves) if (held.length >= 3) held = cut(held, e)[0];
        if (held.length < 3) continue;
        m.facets("airbusBlue", fanTris(held.map(([x, y]) => at(dAt(side * x, y) - 0.015, y, x))), [1, 0.5, 0]);
      }
    }
  }
}

// --- the wing, tailplane, fin and endplates ------------------------------------------------------------

/** One spanwise station: x, the leading and trailing edge, the highest and lowest point of the section, the trailing edge's height. */
interface Rib { x: number; lead: number; trail: number; top: number; bot: number; te: number }
/** Section points: chord fraction, height between the leading edge (0) and the top (1) or bottom (-1). */
const FOIL: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.03, 0.56], [0.12, 0.88], [0.35, 1], [0.72, 0.56], [1, 0], [0.4, -1], [0.05, -0.62]];

function rib(r: Rib, side: number): Vec3[] {
  const y0 = lerp(r.bot, r.top, 0.45);
  return FOIL.map(([f, h]) => at(lerp(r.lead, r.trail, f), lerp(y0, r.te, f * f) + (h >= 0 ? h * (r.top - lerp(y0, r.te, 0.12)) : -h * (r.bot - lerp(y0, r.te, 0.16))), side * r.x));
}

/** A wing through its ribs, root to tip: the leading edge in `edge`, the box between the spars in `box`, the flaps and the rest in `mat`. */
function wing(m: MeshBuilder, mat: string, edge: string, box: string, ribs: readonly Rib[], side: number): void {
  const n = FOIL.length;
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [a, b] = [rib(ribs[i]!, side), rib(ribs[i + 1]!, side)];
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const q = [a[k]!, a[j]!, b[j]!, b[k]!];
      const out: Vec3 = k === 0 || k === n - 1 ? [1, k === 0 ? 0.6 : -0.6, 0] : [0, k < 5 ? 1 : -1, 0];
      const skin = k < 2 || k === n - 1 ? edge : (k === 2 || k === 3) && i + 2 < ribs.length ? box : mat;
      m.facets(skin, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], out);
    }
  }
  m.facets(mat, fanTris(rib(ribs[ribs.length - 1]!, side)), [0, 0, side]);
}

const wingLead = (x: number): number => line([[2.3, 19.9], [3.2, 20.75], [3.7, 21.26], [21.58, 31.85], [22.05, 32.25], [22.3, 32.75]], x);
const wingTrail = (x: number): number => line([[2.3, 30.25], [9.09, 30.25], [22.3, 35.2]], x);
const wingTop = (x: number): number => line([[2.3, 4.72], [4, 4.82], [8, 4.98], [10.65, 5.2], [13.65, 5.47], [17.75, 5.82], [22.3, 6.24]], x);
const wingFoot = (x: number): number => line([[2.3, 3.1], [3.04, 3.3], [4.5, 3.72], [5.8, 4], [8, 4.34], [10.7, 4.7], [13.35, 5], [17.9, 5.5], [22.3, 6.06]], x);
const wingRib = (x: number): Rib => {
  const [top, bot] = [wingTop(x), wingFoot(x)];
  return { x, lead: wingLead(x), trail: wingTrail(x), top, bot, te: lerp(bot, top, 0.36) };
};
const WING_RIBS = [2.3, 3.7, 5.8, 9.09, 13.5, 18, 21.58, 22.05, 22.3];

const tailRib = (x: number, lead: number, trail: number): Rib => {
  const [y, t] = [6.93 + 0.1 * x, lerp(0.52, 0.17, x / 7.9)];
  return { x, lead, trail, top: y + t * 0.5, bot: y - t * 0.5, te: y };
};
const TAIL_RIBS = [tailRib(0.35, 48.05, 53.35), tailRib(1.65, 49, 53.7), tailRib(4.7, 51.3, 54.9), tailRib(7.8, 53.58, 56.05)];

/** The fin's edges: the strake, the leading edge above it, the trailing edge. */
const FIN_RINGS: ReadonlyArray<readonly [number, number, number, number]> = [
  [8.6, 47.7, 52.75, 0.36], [9.34, 47.7, 52.9, 0.36], [12.1, 47.7, 53.97, 0.31], [14.6, 50.2, 54.94, 0.24], [17, 52.6, 55.86, 0.15], [TOP, 52.95, 55.95, 0.11],
];
/** The fin's section: chord fraction, share of the half thickness; the rudder's hinge at 0.7. */
const FIN_FOIL: ReadonlyArray<readonly [number, number]> = [[0, 0], [0.04, 0.5], [0.14, 0.85], [0.38, 1], [0.7, 0.66], [1, 0.1]];
const finTrail = (y: number): number => line(FIN_RINGS.map((r) => [r[0], r[2]]), y);

function finFaces(): Poly[] {
  return shellOf(FIN_RINGS.map(([y, lead, trail, t]) => FIN_FOIL.map(([f, h]): Vec3 => [lerp(lead, trail, f), y, t * h])));
}
/** The faces between rows of points. */
function shellOf(rows: readonly Vec3[][]): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < rows[0]!.length; k++) out.push(...flat4(rows[i]![k]!, rows[i + 1]![k]!, rows[i + 1]![k + 1]!, rows[i]![k + 1]!));
  return out;
}
/** The dorsal strake: a sharp ridge from the crown at d 42 up to the fin's kink, its foot inside the crown. */
function strakeFaces(h: Hull): Poly[] {
  const ridge = (d: number): number => lerp(h.top(42) - 0.02, 12.1, Math.min(1, (d - 42) / 5.7));
  return shellOf([42, 43.5, 45.5, 47.7, 48.6].map((d, i): Vec3[] => [[d, ridge(d), 0], [d, lerp(ridge(d), h.top(d) - 0.25, 0.2), i > 3 ? 0.03 : 0.05 + 0.025 * i], [d, h.top(d) - 0.25, i > 3 ? 0.06 : 0.14 + 0.1 * i]]));
}

function fin(m: MeshBuilder, h: Hull): void {
  const faces = finFaces();
  const hinge = ([, lead, trail]: readonly [number, number, number, number]): number => lerp(lead, trail, 0.7);
  const fields = finPaint();
  m.scope("skin", () => paint(m, fields, "white", faces, -1));
  m.scope("strake", () => paint(m, [blueBand()], "white", strakeFaces(h), -1));
  m.scope("rudder", () => {
    // the hinge line, a shade off the blue, and the gap under the rudder
    const [a, b] = [FIN_RINGS[1]!, FIN_RINGS[4]!];
    decals(faces)(m, "finSeam", [[[hinge(a), a[0]], [hinge(a) + 0.07, a[0]], [hinge(b) + 0.07, b[0]], [hinge(b), b[0]]]], 0.012);
  });
  const matAt = (y: number): string => (y > 11.25 ? "airbusBlue" : "white");
  m.scope("edges", () => {
    for (let i = 0; i + 1 < FIN_RINGS.length; i++) {
      const [ya, yb] = [FIN_RINGS[i]![0], FIN_RINGS[i + 1]![0]];
      const ys = ya < 11.25 && yb > 11.25 ? [ya, 11.25, yb] : [ya, yb];
      const t = (y: number): number => 0.1 * line(FIN_RINGS.map((r): [number, number] => [r[0], r[3]]), y);
      for (let k = 0; k + 1 < ys.length; k++) {
        const [p, q] = [ys[k]!, ys[k + 1]!];
        m.facets(matAt((p + q) / 2), fanTris([at(finTrail(p), p, t(p)), at(finTrail(q), q, t(q)), at(finTrail(q), q, -t(q)), at(finTrail(p), p, -t(p))]), [-1, 0, 0]);
      }
    }
    const [y, lead, trail, t] = FIN_RINGS[FIN_RINGS.length - 1]!;
    const half = FIN_FOIL.map(([f, k]): P2 => [lerp(lead, trail, f), t * k]);
    m.facets("airbusBlue", fanTris([...half.map(([d, x]) => at(d, y, x)), ...half.slice(1).reverse().map(([d, x]) => at(d, y, -x))]), [0, 1, 0]);
  });
}

/** A plate standing across x: convex pieces in (d, y) between its two faces, the closed outline round them. */
function plate(m: MeshBuilder, mat: string, pieces: P2[][], outline: P2[], xa: (d: number, y: number) => number, xb: (d: number, y: number) => number): void {
  const s = Math.sign(xb(outline[0]![0], outline[0]![1]) - xa(outline[0]![0], outline[0]![1]));
  for (const [x, o] of [[xa, -s], [xb, s]] as const) for (const p of pieces) m.facets(mat, fanTris(p.map(([d, y]) => at(d, y, x(d, y)))), [0, 0, o]);
  const turn = outline.reduce((t, p, i) => { const q = outline[(i + 1) % outline.length]!; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]!;
    const [nd, ny] = [Math.sign(turn) * (q[1] - p[1]), -Math.sign(turn) * (q[0] - p[0])];
    m.facets(mat, fanTris([at(p[0], p[1], xa(p[0], p[1])), at(q[0], q[1], xa(q[0], q[1])), at(q[0], q[1], xb(q[0], q[1])), at(p[0], p[1], xb(p[0], p[1]))]), [-nd, ny, 0]);
  });
}

/** The endplate fin's outline: its swept front, its cut-off rear foot. */
const ENDPLATE: P2[] = [[52.45, 6.92], [52.7, 6.46], [54.3, 6.46], [55.6, 6.8], [56.15, 10.62], [56.1, 10.8], [54.12, 10.8]];
const ENDPLATE_X = 8.07;
function endplate(m: MeshBuilder, side: number): void {
  // thickest at the tailplane, a knife at its edges: two faces that lean together
  const outer = (): number => side * ENDPLATE_X;
  const inner = (_d: number, y: number): number => side * (y < 7 ? 7.82 : lerp(7.8, 7.97, (y - 6.92) / 3.88));
  plate(m, "white", [ENDPLATE], ENDPLATE, inner, outer);
  const pieces = word("4", 1.9, 1.66, 0.27);
  const at4 = (u: number, v: number): Vec3 => at(side > 0 ? 55.25 - u + (v - 1) * 0.12 : 53.63 + u + (v - 1) * 0.12, 7.55 + v, side * (ENDPLATE_X + 0.012));
  for (const q of pieces) m.facets("airbusBlue", fanTris(q.map(([u, v]) => at4(u, v))), [0, 0, side]);
}

/** The A300-600's wingtip fence: an arrowhead above and below the tip. */
function fence(m: MeshBuilder, side: number): void {
  const f: P2[] = [[33.15, 6.14], [34.05, 5.9], [34.95, 5.82], [35.2, 6.5], [34.6, 6.5], [34.0, 6.37]];
  plate(m, "airbusBlue", [f], f, () => side * (HALF_SPAN - 0.13), () => side * HALF_SPAN);
}

// --- the engines ----------------------------------------------------------------------------------------

/** The two CF6-80C2: x, height of the axis, the intake's d. */
const ENGINE = { x: 7.98, y: 2.88, d: 17.75 };
const COWL: ReadonlyArray<readonly [number, number]> = [[0.42, 1.36], [1.1, 1.45], [2.1, 1.49], [3.4, 1.43], [4.75, 1.27]];
const SIDES = 18;

function engine(m: MeshBuilder, side: number): void {
  const { y, d: d0 } = ENGINE;
  const x = side * ENGINE.x;
  const ringOf = ([d, r]: readonly [number, number], n: number): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI;
    return at(d0 + d, y + r * Math.sin(t), x + r * Math.cos(t));
  });
  /** The rings joined, facing away from the axis (`out` 1), towards it (-1); `face` leans them forward (+). */
  const turned = (mat: string, prof: ReadonlyArray<readonly [number, number]>, out: number, face = 0, n = SIDES): void => {
    const rs = prof.map((p) => ringOf(p, n));
    for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const t = ((k + 1) / n) * 2 * Math.PI;
      m.facets(mat, [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [face, out * Math.sin(t), out * Math.cos(t)]);
    }
  };
  const cone = (mat: string, p: readonly [number, number], tip: number, face: number, n = SIDES): void => {
    const rs = ringOf(p, n);
    for (let k = 0; k < n; k++) {
      const t = ((k + 1) / n) * 2 * Math.PI;
      m.facets(mat, [rs[k]!, rs[(k + 1) % n]!, at(d0 + tip, y, x)], [face, 0.5 * Math.sin(t), 0.5 * Math.cos(t)]);
    }
  };
  m.scope("cowl", () => turned("white", COWL, 1));
  m.scope("intake", () => {
    turned("alloy", [[0.42, 1.36], [0.12, 1.28], [0.02, 1.2]], 1, 0.6);
    turned("alloy", [[0.02, 1.2], [0.08, 1.12]], -0.4, 1);
    turned("duct", [[0.08, 1.12], [0.95, 1.1]], -1);
    cone("slot", [0.95, 1.1], 0.95, 1);
    // the fan's blades and the spinner
    const blades = 18;
    const pts: Vec3[] = [];
    for (let k = 0; k < blades; k++) {
      const p = (r: number, t: number): Vec3 => at(d0 + 0.89, y + r * Math.sin(t), x + r * Math.cos(t));
      const t = (k / blades) * 2 * Math.PI;
      pts.push(p(0.3, t), p(1.06, t + 0.1), p(1.06, t + 0.25));
    }
    m.facets("blade", pts, [1, 0, 0]);
    cone("hub", [0.87, 0.34], 0.42, 1, 10);
  });
  m.scope("exhaust", () => {
    turned("slot", [[4.75, 1.27], [4.68, 0.84]], 0, -1);
    turned("core", [[4.4, 0.86], [4.9, 0.83], [7.2, 0.42]], 1, 0, 14);
    turned("slot", [[7.2, 0.42], [7.15, 0.28]], 0, -1, 14);
    cone("plug", [7.1, 0.29], 7.95, -1, 14);
  });
}

/** The registration under the port wing: laid on the flat of the wing's underside. */
function wingRegistration(m: MeshBuilder): void {
  const t = strokeText("F-GSTD", 0, 0, 1.5, 0.7, 0.14, false, 0.2);
  const under = (d: number, x: number): Vec3 => {
    const i = WING_RIBS.findIndex((_, k) => x < WING_RIBS[k + 1]!);
    const [a, b] = [rib(wingRib(WING_RIBS[i]!), 1), rib(wingRib(WING_RIBS[i + 1]!), 1)];
    const u = (x - WING_RIBS[i]!) / (WING_RIBS[i + 1]! - WING_RIBS[i]!);
    // the plane from the lowest line of the section to the trailing edge
    const [p, q] = [6, 5].map((k): Vec3 => [lerp(a[k]![0], b[k]![0], u), lerp(a[k]![1], b[k]![1], u), x]);
    const v = (LENGTH / 2 - d - p![0]) / (q![0] - p![0]);
    return [LENGTH / 2 - d, lerp(p![1], q![1], v) - 0.05, -x];
  };
  for (let k = 0; k < t.length; k += 6) {
    m.facets("airbusBlue", [0, 1, 2, 3, 4, 5].map((i) => {
      const [u, v] = t[k + i]!;
      const x = 16.55 + u;
      // F inboard, the heads towards the leading edge
      return under(wingTrail(x) - 1.15 - v, x);
    }), [0, -1, 0]);
  }
}

/** The pylon: a slim blade over the cowl to the wing's leading edge and back under the wing. */
function pylon(m: MeshBuilder, side: number): void {
  const { x, y, d: d0 } = ENGINE;
  const lead = wingLead(x);
  // (d, y, half width) round the blade, from its nose over the top
  const p: Array<[number, number, number]> = [
    [d0 + 1.25, y + 1.42, 0.05], [d0 + 2.3, y + 1.78, 0.2], [lead + 0.1, 4.72, 0.24], [lead + 1.4, 4.74, 0.24],
    [lead + 5, 4.5, 0.08], [d0 + 7.3, y + 0.55, 0.2], [d0 + 4.6, y + 0.9, 0.24],
  ];
  const c = [0, 1].map((k) => p.reduce((s, q) => s + q[k]!, 0) / p.length);
  for (const s of [1, -1]) m.facets("white", p.flatMap((q, i) => {
    const w = p[(i + 1) % p.length]!;
    return [at(q[0], q[1], side * x + s * q[2]), at(w[0], w[1], side * x + s * w[2]), at(c[0]!, c[1]!, side * x + s * 0.24)];
  }), [0, 0, s]);
  p.forEach((q, i) => {
    const w = p[(i + 1) % p.length]!;
    m.facets(i < 3 ? "white" : "strut", fanTris([at(q[0], q[1], side * x - q[2]), at(w[0], w[1], side * x - w[2]), at(w[0], w[1], side * x + w[2]), at(q[0], q[1], side * x + q[2])]), [-0.001, w[0] > q[0] ? 1 : -1, 0]);
  });
}

/** The five canoes a side over the flaps' tracks: x. */
const TRACKS = [5.71, 10.4, 13.4, 15.5, 18];
function trackFairing(m: MeshBuilder, x: number, side: number): void {
  const n = 6;
  const trail = wingTrail(x);
  const k = lerp(1, 0.78, (x - 5.7) / 12.3);
  const [w, h] = [0.27 * k, 0.4 * k];
  const yw = wingFoot(x);
  const ringOf = (d: number, f: number, y: number): Vec3[] => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 2 * Math.PI;
    return at(d, y + h * f * Math.sin(t), side * x + w * f * Math.cos(t));
  });
  const y1 = yw - 0.12;
  const rs = [ringOf(trail - 2.7 * k, 0.55, yw - 0.02), ringOf(trail - 1.5 * k, 1, y1), ringOf(trail + 0.1, 0.9, y1 + 0.08), ringOf(trail + 0.6, 0.5, y1 + 0.16)];
  for (let i = 0; i + 1 < rs.length; i++) for (let q = 0; q < n; q++) {
    const j = (q + 1) % n;
    const t = ((q + 1) / n) * 2 * Math.PI;
    m.facets("alloy", [rs[i]![q]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![q]!, rs[i + 1]![j]!, rs[i + 1]![q]!], [0, Math.sin(t), Math.cos(t)]);
  }
  for (const [r, tip, dir] of [[rs[0]!, at(trail - 3.9 * k, yw + 0.08, side * x), 1], [rs[3]!, at(trail + 0.9, y1 + 0.2, side * x), -1]] as const) {
    for (let q = 0; q < n; q++) m.facets("alloy", [r[q]!, r[(q + 1) % n]!, tip], [dir, 0.5 * Math.sin(((q + 1) / n) * 2 * Math.PI), 0.5 * Math.cos(((q + 1) / n) * 2 * Math.PI)]);
  }
}

/** The fairing round the wing's root, a bullet tapering to a point behind it. */
const ROOT_KEYS: ReadonlyArray<readonly [number, number, number, number]> = [
  // d, half width, top, foot
  [19.2, 2.45, 4.5, 3.5], [20, 2.95, 4.72, 3.2], [21.5, 3.28, 4.85, 2.95], [24, 3.38, 4.85, 2.85], [28.5, 3.38, 4.8, 2.9], [30.8, 3.2, 4.7, 3.2], [32.2, 2.88, 4.35, 3.45], [33, 2.45, 4.05, 3.65],
];
function rootFairing(): Poly[] {
  const angles = [60, 35, 12, -12, -35, -60, -85];
  return shell(ROOT_KEYS.map((k) => k[0]), ROOT_KEYS.map(([, w, top, foot]) => angles.map((deg): P2 => {
    const [c, s] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    const r = Math.pow(Math.pow(c, 2.6) + Math.pow(Math.abs(s), 2.6), -1 / 2.6);
    return [w * r * c, (top + foot) / 2 + ((top - foot) / 2) * r * s];
  })));
}

// --- the assembled airframe -----------------------------------------------------------------------------------

function airframe(m: MeshBuilder): void {
  const h = hull();
  const secs = STATIONS.map((d) => halfSection(h, d));
  const skin = shell(STATIONS, secs);
  const on = decals(skin);
  m.scope("fuselage", () => {
    m.scope("skin", () => {
      const seam = [
        area("seam", [[SEAM_D, 6.6], [SEAM_D + 0.06, 6.6], [SEAM_D + 0.06, 13], [SEAM_D, 13]]),
        area("seam", [[8.28, 5.5], [8.36, 5.5], [SEAM_D + 0.06, 6.6], [SEAM_D, 6.64]]),
        area("seam", [[2.3, 5.5], [8.32, 5.5], [8.32, 5.55], [2.3, 5.55]]),
      ];
      paint(m, [...cockpit(), ...seam, blueBand()], "white", skin, -1);
      const cap = (s: P2[], d: number, tip: Vec3, dir: number): void => {
        for (const side of [1, -1]) m.facets("white", s.slice(1).flatMap((q, k) => [at(d, s[k]![1], side * s[k]![0]), at(d, q[1], side * q[0]), tip]), [dir, 0, 0]);
      };
      cap(secs[0]!, STATIONS[0]!, at(0, 3.14, 0), 1);
      const last = STATIONS.length - 1;
      cap(secs[last]!, STATIONS[last]!, at(55.6, 7.36, 0), -1);
      // the auxiliary power unit's exhaust
      m.facets("slot", fanTris(ovalOutline(0, 7.36, 0.1, 0.1, 8).map(([x, y]) => at(55.59, y, x))), [-1, 0, 0]);
    });
    m.scope("doors", () => {
      // flush to port, where the photographs show a plain skin: the game docks its jet bridge there
      on(m, "door", [rect(5.8, 6.65, 3.2, 4.65)], 0.012, [-1]);
      // the red-rimmed hatch to starboard
      on(m, "hatchRed", ring(6.02, 6.72, 3.5, 4.62, 0.06), 0.02, [1]);
      on(m, "glass", [rect(6.3, 6.44, 4.14, 4.28)], 0.025, [1]);
      on(m, "seam", ring(34.5, 36.65, 3.25, 5.2, 0.05), 0.02, [1]);
      on(m, "seam", ring(38.55, 39.45, 3.7, 4.35, 0.05), 0.02, [1]);
    });
    m.scope("vents", () => {
      on(m, "vent", [rect(13.75, 14.35, 4.85, 5.14), rect(14.85, 15.45, 4.85, 5.14)], 0.02);
      on(m, "slot", [rect(15.05, 15.2, 3.62, 3.78), rect(15.55, 15.7, 3.62, 3.78)], 0.02);
    });
    m.scope("titles", () => {
      title(m, on, "AIRBUS", AIRBUS, ["titleLow", "titleMid", "titleHigh"]);
      title(m, on, "BELUGA", BELUGA, ["airbusBlue"]);
    });
    m.scope("lettering", () => {
      foreheadNumber(m, skin);
      for (const side of [1, -1]) {
        small(m, on, "slot", "F-GSTD", 37.05, 38.75, 4.75, 0.36, side);
        small(m, on, "airbusBlue", "AIRBUS", 1.95, 2.95, 3.58, 0.2, side);
        on(m, "airbusBlue", [ovalOutline(side > 0 ? 3.13 : 1.77, 3.68, 0.14, 0.14, 8)], 0.03, [side]);
      }
    });
    m.scope("wing root fairing", () => paint(m, [], "white", rootFairing(), -1));
    m.scope("antennas", () => {
      const blade = (d: number, y: number, h1: number, s: number): void => {
        const p: P2[] = [[d, y], [d + 0.42, y], [d + 0.72, y + s * h1], [d + 0.56, y + s * h1]];
        plate(m, "white", [p], p, () => -0.03, () => 0.03);
      };
      blade(12.7, 12.12, 0.5, 1);
      blade(33.1, 12.1, 0.5, 1);
      blade(39.2, 11.38, 0.36, 1);
      blade(14.5, 2.5, 0.35, -1);
      blade(32.4, 2.82, 0.4, -1);
    });
    m.scope("beacons", () => {
      for (const [d, y] of [[17, 12.15], [25, 2.56]] as const) {
        const s = y > 6 ? 1 : -1;
        m.facets("beacon", ovalOutline(d, 0, 0.14, 0.09, 6).flatMap(([a, x], i, o) => { const [b, z] = o[(i + 1) % o.length]!; return [at(a, y, x), at(b, y, z), at(d, y + s * 0.16, 0)]; }), [0, s, 0]);
      }
    });
  });
  m.scope("wings", () => {
    for (const side of [1, -1]) m.scope(side > 0 ? "right wing" : "left wing", () => {
      m.scope("wing", () => wing(m, "alloy", "white", "wingGrey", WING_RIBS.map(wingRib), side));
      if (side < 0) m.scope("registration", () => wingRegistration(m));
      m.scope("wingtip fence", () => fence(m, side));
      m.scope("flap track fairings", () => { for (const x of TRACKS) trackFairing(m, x, side); });
      m.scope("engine 1", () => {
        engine(m, side);
        m.scope("pylon", () => pylon(m, side));
      });
    });
  });
  m.scope("tail", () => {
    m.scope("fin", () => fin(m, h));
    for (const side of [1, -1]) {
      m.scope("tailplane", () => {
        wing(m, "alloy", "white", "alloy", TAIL_RIBS, side);
        on(m, "strut", [[[48.7, 7.55], [48.7, 6.6], [50.2, 6.4], [51.7, 6.95], [51.4, 7.7], [49.9, 8]]], 0.03, [side]);
      });
      m.scope("auxiliary fin", () => endplate(m, side));
    }
  });
}

// --- the landing gear --------------------------------------------------------------------------------------------

const WHEEL_SIDES = 12;
/** One wheel from x0 out to x1: a tyre with a rounded outer shoulder and a light hub; it stands on y = 0. */
function wheel(m: MeshBuilder, d: number, x0: number, x1: number, r: number, hub: number): void {
  const n = WHEEL_SIDES;
  const y = r * Math.cos(Math.PI / n);
  const s = Math.sign(x1 - x0);
  const ringOf = (x: number, rr: number): Vec3[] => Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) / n) * 2 * Math.PI - Math.PI / 2;
    return at(d + rr * Math.cos(t), y + rr * Math.sin(t), x);
  });
  const rs = [ringOf(x0, r), ringOf(lerp(x0, x1, 0.78), r), ringOf(x1, r * 0.84)];
  for (let i = 0; i < 2; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const t = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
    m.facets("tyre", [rs[i]![k]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i]![k]!, rs[i + 1]![j]!, rs[i + 1]![k]!], [-Math.cos(t), Math.sin(t), i * s]);
  }
  m.facets("tyre", fanTris(rs[0]!), [0, 0, -s]);
  m.facets("tyre", fanTris(rs[2]!), [0, 0, s]);
  m.facets("hub", fanTris(ovalOutline(d, y, hub, hub, 10).map(([dd, yy]) => at(dd, yy, x1 + s * 0.015))), [0, 0, s]);
}

/** A box between two corners in (d, y, x). */
function box(m: MeshBuilder, mat: string, d0: number, d1: number, y0: number, y1: number, x0: number, x1: number): void {
  m.slab(mat, [at(d0, y0, x0), at(d1, y0, x0), at(d1, y1, x0), at(d0, y1, x0)], [0, 0, x1 - x0]);
}

function gear(m: MeshBuilder): void {
  m.scope("nose gear", () => {
    const [d, r] = [8.14, 0.49];
    const y = r * Math.cos(Math.PI / WHEEL_SIDES);
    rod(m, "strut", at(d - 0.1, 2.4, 0), at(d, 1.05, 0), 0.13, 8);
    rod(m, "hub", at(d, 1.1, 0), at(d, y, 0), 0.095, 8);
    rod(m, "strut", at(d - 1.2, 2.3, 0), at(d - 0.05, 1.3, 0), 0.07, 6);
    rod(m, "strut", at(d + 0.1, 1.2, 0), at(d + 0.34, 0.86, 0), 0.05, 4);
    rod(m, "strut", at(d + 0.34, 0.86, 0), at(d + 0.05, y + 0.05, 0), 0.05, 4);
    rod(m, "strut", at(d, y, -0.36), at(d, y, 0.36), 0.08, 8);
    for (const s of [1, -1]) {
      wheel(m, d, s * 0.14, s * 0.46, r, 0.24);
      // the bay's door and the taxi light on the leg
      m.slab("white", [at(d - 0.62, 2.25, s * 0.42), at(d + 0.5, 2.3, s * 0.42), at(d + 0.48, 1.55, s * 0.5), at(d - 0.6, 1.5, s * 0.5)], [0, 0, s * 0.05]);
      box(m, "strut", d - 0.34, d - 0.12, 1.36, 1.6, s * 0.11, s * 0.35);
      m.facets("lamp", fanTris(ovalOutline(s * 0.23, 1.48, 0.1, 0.1, 8).map(([x, yy]) => at(d - 0.35, yy, x))), [1, 0, 0]);
    }
  });
  for (const s of [1, -1]) m.scope(`${s > 0 ? "right" : "left"} main gear`, () => {
    const [x, leg, r] = [s * 4.8, 27.83, 0.62];
    const y = r * Math.cos(Math.PI / WHEEL_SIDES);
    const top: Vec3 = [27.6, 4.1, s * 4.95];
    const mid: Vec3 = [27.78, 1.9, s * 4.83];
    rod(m, "strut", at(top[0], top[1], top[2]), at(mid[0], mid[1], mid[2]), 0.21, 8);
    rod(m, "hub", at(mid[0], mid[1], mid[2]), at(leg, y + 0.15, x), 0.14, 8);
    box(m, "strut", leg - 0.22, leg + 0.22, y - 0.12, y + 0.32, x - 0.17, x + 0.17);
    box(m, "strut", leg - 1.05, leg + 1.05, y - 0.13, y + 0.13, x - 0.12, x + 0.12);
    // the side stay to the keel, the drag brace, the torque links
    rod(m, "strut", at(27.9, 3, s * 2.3), at(mid[0], mid[1] + 0.25, mid[2]), 0.1, 6);
    rod(m, "strut", at(26.2, 3.95, s * 4.9), at(mid[0], mid[1] + 0.35, mid[2]), 0.08, 6);
    rod(m, "strut", at(28.0, 1.95, x), at(28.42, 1.35, x), 0.06, 4);
    rod(m, "strut", at(28.42, 1.35, x), at(28.0, y + 0.3, x), 0.06, 4);
    for (const d of [26.99, 28.67]) {
      rod(m, "strut", at(d, y, x - 0.42), at(d, y, x + 0.42), 0.1, 6);
      for (const k of [1, -1]) {
        const c = x + k * 0.47;
        wheel(m, d, c - k * 0.21, c + k * 0.21, r, 0.3);
      }
    }
    // the door on the leg's outer face, the bay's door at the keel
    m.slab("white", [at(27.0, 4.1, s * 5.3), at(28.65, 4.1, s * 5.3), at(28.45, 1.95, s * 5.16), at(27.45, 1.95, s * 5.16)], [0, 0, s * 0.06]);
    m.slab("white", [at(26.1, 2.72, s * 1.1), at(28.9, 2.76, s * 1.1), at(28.8, 1.75, s * 1.3), at(26.2, 1.72, s * 1.3)], [0, 0, s * 0.05]);
  });
}

// --- the exported builders -------------------------------------------------------------------------------------------

const palette = (): Record<string, MaterialSpec> => ({
  ...PALETTE,
  // the port door lies flush in the white skin
  door: { color: "#f3f2ef", roughness: 0.4 },
  airbusBlue: { color: "#1a2f78", roughness: 0.4 },
  titleHigh: { color: "#93b8e4", roughness: 0.4 }, titleMid: { color: "#7fa9dc", roughness: 0.4 }, titleLow: { color: "#6c98d2", roughness: 0.4 },
  finPale: { color: "#dce9f3", roughness: 0.4 }, finLight: { color: "#a3c1e6", roughness: 0.4 }, finMid: { color: "#6a8fce", roughness: 0.4 }, finSteel: { color: "#3f68a8", roughness: 0.4 },
  finSeam: { color: "#33468a", roughness: 0.45 },
  slot: { color: "#1e2529", roughness: 0.6 },
  seam: { color: "#b9bdc1", roughness: 0.5 },
  vent: { color: "#a9adb0", roughness: 0.5 },
  hatchRed: { color: "#b8404a", roughness: 0.45 },
  wingGrey: { color: "#a4a9ae", roughness: 0.5 },
  duct: { color: "#3a3e44", roughness: 0.55 },
  blade: { color: "#6a7078", metallic: 0.2, roughness: 0.45 },
  core: { color: "#7d7a75", metallic: 0.3, roughness: 0.4 },
  plug: { color: "#3c3b3b", metallic: 0.2, roughness: 0.5 },
  strut: { color: "#8d9298", metallic: 0.2, roughness: 0.5 },
  hub: { color: "#d2d5d8", roughness: 0.5 },
  lamp: { color: "#f4f1e2", roughness: 0.3 },
  beacon: { color: "#c0392b", roughness: 0.35 },
});

export function beluga(): MeshBuilder {
  const m = new MeshBuilder(palette());
  m.part("airframe", [0, 0, 0], () => airframe(m));
  m.part("gear", [0, 0, 0], () => gear(m));
  return m;
}

/** The distant model: an eight-sided hull whose last rings lean with the blue band, the fin's net as one paler field. */
export function belugaLod(): MeshBuilder {
  const m = new MeshBuilder({ ...LOD_PALETTE, ...palette() });
  const h = hull();
  const quad = (mat: string, q: readonly Vec3[], out: Vec3): void => {
    lodPolygon(m, mat, [q[0]!, q[1]!, q[2]!], out);
    lodPolygon(m, mat, [q[0]!, q[2]!, q[3]!], out);
  };
  m.scope("fuselage", () => {
    // half a ring: the crown's edge, the bulge, the crease, the keel's edge; `lean` gives d by height
    const ringOf = (d0: number, lean?: (y: number) => number): Vec3[] => {
      const pick = (y0: number, of: (d: number) => number): number => { let y = y0; for (let i = 0; i < 12; i++) y = of(lean ? lean(y) : d0); return y; };
      const half = [
        [pick(12, (d) => h.top(d)), (d: number): number => 0.42 * h.bulge(d)], [pick(8, (d) => lerp(h.bulgeY(d), h.top(d), 0.1)), h.bulge],
        [pick(5, (d) => h.halfY(d)), h.half], [pick(3, (d) => h.keel(d)), (d: number): number => 0.5 * h.half(d)],
      ] as const;
      const pts = half.map(([y, x]): Vec3 => { const d = lean ? lean(y) : d0; return at(d, y, x(d)); });
      return [...pts, ...[...pts].reverse().map(([x, y, z]): Vec3 => [x, y, -z])];
    };
    const rings = [ringOf(0.9), ringOf(1.95), ringOf(5.3), ringOf(10), ringOf(34), ringOf(0, bandFront), ringOf(0, bandRear)];
    const mats = ["white", "white", "white", "white", "white", "airbusBlue"];
    const inside = (r: readonly Vec3[]): Vec3 => [0, 1, 2].map((k) => r.reduce((t, p) => t + p[k]!, 0) / r.length) as Vec3;
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8;
      const q = [rings[i]![k]!, rings[i]![j]!, rings[i + 1]![j]!, rings[i + 1]![k]!];
      quad(i === 0 && (k === 7 || k === 0 || k === 6) ? LOD_GLASS : mats[i]!, q, minus(inside(q), inside([...rings[i]!, ...rings[i + 1]!])));
    }
    for (const [r, tip, dir] of [[rings[0]!, at(0, 3.14, 0), 1], [rings[rings.length - 1]!, at(55.72, 7.36, 0), -1]] as const) {
      const c = inside(r);
      for (let k = 0; k < 8; k++) {
        const e = [r[k]!, r[(k + 1) % 8]!, tip];
        const o = minus(inside(e), c);
        lodPolygon(m, "white", e, [o[0] + dir, o[1], o[2]]);
      }
    }
    // the titles from afar: a field of each word's tone
    const field = (mat: string, t: Title): void => {
      for (const s of [1, -1]) lodPolygon(m, mat, rect(t.d0, t.d1, t.y, t.y + t.h).map(([d, y]) => at(d, y, s * 3.76)), [0, 0, s]);
    };
    field("finLight", AIRBUS);
    field("finMid", BELUGA);
  });
  for (const s of [1, -1]) {
    m.scope("wings", () => {
      const sec = (x: number): Vec3[] => { const r = wingRib(x); return [at(r.lead, lerp(r.bot, r.top, 0.5), s * x), at(r.trail, r.te, s * x), at(lerp(r.lead, r.trail, 0.4), r.bot, s * x)]; };
      const [a, b] = [sec(3.2), sec(HALF_SPAN)];
      quad("alloy", [a[0]!, a[1]!, b[1]!, b[0]!], [0, 1, 0]);
      quad("alloy", [a[1]!, a[2]!, b[2]!, b[1]!], [0, -1, 0]);
      quad("alloy", [a[2]!, a[0]!, b[0]!, b[2]!], [0.2, -1, 0]);
      lodPolygon(m, "airbusBlue", b, [0, 0, s]);
    });
    m.scope("engines", () => {
      const n = 5;
      const ringOf = (d: number, r: number): Vec3[] => Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) / n) * 2 * Math.PI - Math.PI / 2; return at(d, ENGINE.y + r * Math.sin(t), s * ENGINE.x + r * Math.cos(t)); });
      const [a, b] = [ringOf(ENGINE.d, 1.45), ringOf(ENGINE.d + 5.8, 1)];
      for (let k = 0; k < n; k++) {
        const t = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
        quad("white", [a[k]!, a[(k + 1) % n]!, b[(k + 1) % n]!, b[k]!], [0, Math.sin(t), Math.cos(t)]);
      }
      lodPolygon(m, "slot", a, [1, 0, 0]);
      lodPolygon(m, "core", b, [-1, 0, 0]);
    });
    m.scope("tail", () => {
      const [r, t] = [TAIL_RIBS[1]!, TAIL_RIBS[3]!];
      for (const up of [1, -1]) {
        const y = (q: Rib): number => (up > 0 ? q.top : q.bot);
        quad("alloy", [at(r.lead, r.te, s * r.x), at(r.trail, y(r), s * r.x), at(t.trail, y(t), s * t.x), at(t.lead, t.te, s * t.x)], [0, up, 0]);
      }
      const e: P2[] = [[52.45, 6.6], [55.6, 6.6], [56.15, 10.8], [54.12, 10.8]];
      for (const [x, o] of [[ENDPLATE_X, s], [ENDPLATE_X - 0.15, -s]] as const) lodPolygon(m, "white", e.map(([d, y]) => at(d, y, s * x)), [0, 0, o]);
      // the strake, the band up into the fin, the net, the blue head
      const w = (d: number, y: number): Vec3 => at(d, y, s * lerp(0.3, 0.06, Math.min(1, Math.max(0, (y - 10) / 5))));
      const [kink, low, mid, tail] = [w(47.7, 12.1), w(bandRear(11.4), 11.4), w(50.5, 14.9), w(55.05, 14.9)];
      const out: Vec3 = [0, 0, s];
      lodPolygon(m, "white", [w(42, 10.85), kink, w(45.6, 9.9)], out);
      quad("airbusBlue", [w(45.6, 9.9), kink, low, w(51, 9)], out);
      lodPolygon(m, "white", [w(51, 9), low, w(52.9, 8.8)], out);
      quad("finMid", [kink, mid, tail, low], out);
      quad("airbusBlue", [mid, w(52.95, TOP), w(55.95, TOP), tail], out);
    });
  }
  return m;
}
