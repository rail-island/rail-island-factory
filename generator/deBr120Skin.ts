// The skin of the DB class 120's body (deBr120Body.ts): a quarter of it - from the middle of the +X face round the corner to
// the middle of the +Z wall - as curves over common stations, mirrored to the other three quarters. From below: the foot, the
// kink where the face stands furthest forward, the shoulder (the wall's top, above the windscreens on the face), the edge
// and two more curves that roll the face and the chamfer over into the roof within a hand's breadth. Under the kink the
// face falls back toward its foot, over it it leans back about 19 degrees up to the brow. The chamfer over the walls is cut off by
// the roof that slopes down over the cab, so it runs out to a point at the corner. What is painted on the skin is a
// polygon in (t, y), t counting the stations, cut where the facets meet and lifted along normals shared at the stations.
// Measured on five photographs whose cameras were solved together (assets/db-120/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable } from "./czElectricKit.ts";

export type P2 = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;

/** Half the width of the upright wall; the foot; the kink; the wall's top along the machine room and at the cab's corner. */
export const HW = 1.41, FOOT = 0.985, KINK = 1.945, WALL_TOP = 3.245, WALL_TOP_CAB = 3.335;
/** The roof: its crown, its edge over the chamfer, where it starts to slope down to the brow, the brow's middle. */
export const CROWN = 3.93, ROOF_EDGE = { z: 1.005, y: 3.9 } as const, SLOPE = 6.15, BROW: P2 = [8.49, 3.622];
/** The face's middle line: its x at the kink, how far a metre leans back above and falls back below it. */
export const NOSE = 9.165, RAKE = 0.342, CHIN = 0.2;
/** The cut-out for the buffer beam in the face: half its width, its top. */
export const RECESS = { half: 1.13, top: 1.365 } as const;

/** The plan: the distance across and how far the face has come back there; the last point is the wall's front edge. */
const PLAN: Table = [[0, 0], [0.55, 0.03], [1.13, 0.12], [1.215, 0.15], [1.29, 0.19], [1.35, 0.24], [1.39, 0.29], [HW, 0.335]];
/** The station where the wall begins; the wall's own stations. */
export const CORNER = PLAN.length - 1;
const SIDE = [8.0, SLOPE, 0];
export const N = CORNER + SIDE.length;
/** The last station of the flat part of the face: the cut-out's side. */
const FLAT = 2;

/** The x of the face's middle at height y. */
export const noseX = (y: number): number => (y > KINK ? NOSE - RAKE * (y - KINK) : NOSE - CHIN * (KINK - y));

/** A curve: on the face its middle, its height there and at the corner, its width against the plan's; on the wall [x, y, z] tables. */
interface Curve { x: number; y: number; end: number; w: number; depth: number; yAt: Table; zAt: Table }
const flatCurve = (y: number): Curve => ({ x: noseX(y), y, end: y, w: 1, depth: 1, yAt: [[0, y]], zAt: [[0, HW]] });
const CURVES: readonly Curve[] = [
  flatCurve(FOOT), flatCurve(KINK),
  { x: noseX(3.45), y: 3.45, end: WALL_TOP_CAB, w: 1, depth: 1, yAt: [[SLOPE, WALL_TOP], [8.25, WALL_TOP_CAB]], zAt: [[0, HW]] },
  { x: noseX(3.55), y: 3.55, end: 3.508, w: 1.303 / HW, depth: 0.88, yAt: [[SLOPE, 3.852], [8.3, 3.508]], zAt: [[SLOPE, 1.05], [8.3, 1.303]] },
  { x: 8.568, y: 3.598, end: 3.588, w: 1.212 / HW, depth: 0.82, yAt: [[SLOPE, 3.882], [8.3, 3.588]], zAt: [[SLOPE, 1.03], [8.3, 1.212]] },
  { x: BROW[0], y: BROW[1], end: 3.612, w: 1.17 / HW, depth: 0.72, yAt: [[SLOPE, ROOF_EDGE.y], [8.25, 3.612]], zAt: [[SLOPE, ROOF_EDGE.z], [8.25, 1.17]] },
];
/** The zones between them, from below. */
export const LOW = 0, MID = 1, CHAMFER = 2, ZONES = CURVES.length - 1;

function trace(c: Curve, level: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= N; i++) {
    if (i <= CORNER) {
      const [u, back] = PLAN[i]!, k = Math.max(0, (i - FLAT) / (CORNER - FLAT)), y = c.y + (c.end - c.y) * k;
      // the shoulder comes down round the corner on the leaning face
      out.push([(level === 2 ? noseX(y) : c.x) - back * c.depth, y, u * c.w]);
    } else { const x = SIDE[i - CORNER - 1]!; out.push([x, lerpTable(c.yAt, x), lerpTable(c.zAt, x)]); }
  }
  return out;
}
const traces: readonly Vec3[][] = CURVES.map((c, i) => trace(c, i));

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** The facet's outward direction in zone z between stations i and i + 1. */
function facet(z: number, i: number): Vec3 {
  const lo = traces[z]!, hi = traces[z + 1]!;
  const n = unit(cross(sub(hi[i + 1]!, lo[i]!), sub(hi[i]!, lo[i + 1]!)));
  return n[0] * 0.3 + n[2] + n[1] * 0.3 < 0 ? [-n[0], -n[1], -n[2]] : n;
}
/** The direction at a station: its two facets' mean, square to the mirror planes at the ends. */
function stationNormal(z: number, i: number): Vec3 {
  if (i === 0) { const n = facet(z, 0); return unit([n[0], n[1], 0]); }
  if (i === N) { const n = facet(z, N - 1); return unit([0, n[1], n[2]]); }
  const p = facet(z, i - 1), q = facet(z, i);
  return unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
}
function zoneNormals(z: number): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= N; i++) out.push(stationNormal(z, i));
  return out;
}
const normals: Vec3[][] = [];
for (let z = 0; z < ZONES; z++) normals.push(zoneNormals(z));

const stationOf = (t: number): number => Math.min(N - 1, Math.max(0, Math.floor(t)));
/** The point d off the +X +Z quarter's skin at (t, y) in zone z. */
export function skinAt(z: number, t: number, y: number, d = 0): Vec3 {
  const i = stationOf(t), k = t - i, lo = traces[z]!, hi = traces[z + 1]!;
  const a = mix(lo[i]!, lo[i + 1]!, k), b = mix(hi[i]!, hi[i + 1]!, k);
  const h = b[1] - a[1], p = mix(a, b, h < 1e-6 ? 0 : (y - a[1]) / h);
  if (!d) return [p[0], y, p[2]];
  const n = unit(mix(normals[z]![i]!, normals[z]![i + 1]!, k));
  return [p[0] + n[0] * d, y + n[1] * d, p[2] + n[2] * d];
}

function solve(z: number, y: number, axis: 0 | 2, v: number, t0: number, t1: number): number {
  let a = t0, b = t1;
  for (let i = 0; i < 40; i++) {
    const c = (a + b) / 2, got = skinAt(z, c, y)[axis];
    if (axis === 2 ? got < v : got > v) a = c;
    else b = c;
  }
  return (a + b) / 2;
}
/** t on the face or its corner at the distance lat >= 0 from the centre line. */
const tOfLat = (z: number, lat: number, y: number): number => (lat <= 0 ? 0 : solve(z, y, 2, lat, 0, CORNER));
/** t on the wall (or the corner ahead of it) at x >= 0. */
const tOfX = (z: number, x: number, y: number): number => (x <= 0 ? N : solve(z, y, 0, x, 0, N));

/** A convex polygon cut to lo <= p[axis] <= hi. */
export function clip(poly: readonly P2[], axis: 0 | 1, lo: number, hi: number): P2[] {
  let out: P2[] = poly.map((p): P2 => [p[0], p[1]]);
  for (const [lim, keep] of [[lo, 1], [hi, -1]] as const) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!;
      const da = keep * (a[axis] - lim), db = keep * (b[axis] - lim);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
  }
  return out;
}
const area = (q: readonly P2[]): number => {
  let s = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i]!, b = q[(i + 1) % q.length]!; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s / 2);
};

/** Lays a convex (t, y) polygon on the quarter (e, s), d off the skin, cut at the stations. */
function lay(m: MeshBuilder, e: number, s: number, z: number, mat: string, poly: readonly P2[], d: number): void {
  const lo = Math.min(...poly.map((p) => p[0])), hi = Math.max(...poly.map((p) => p[0]));
  for (let i = Math.max(0, Math.floor(lo)); i < Math.min(N, Math.ceil(hi)); i++) {
    const q = clip(poly, 0, i, i + 1);
    if (q.length < 3 || area(q) < 1e-8) continue;
    const p = q.map(([t, y]): Vec3 => { const v = skinAt(z, t, y, d); return [e * v[0], v[1], s * v[2]]; });
    const n = facet(z, i), pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) pts.push(p[0]!, p[k]!, p[k + 1]!);
    m.facets(mat, pts, [e * n[0], n[1], s * n[2]]);
  }
}

/** Lays convex (lat, y) polygons on the face of end e, lat to the right of somebody looking at it. */
export function onFace(m: MeshBuilder, e: number, z: number, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void {
  for (const poly of polys)
    for (const k of [1, -1]) {
      const half = clip(poly.map((p): P2 => [k * p[0], p[1]]), 0, 0, 9);
      if (half.length < 3 || area(half) < 1e-8) continue;
      lay(m, e, -e * k, z, mat, half.map(([u, y]): P2 => [tOfLat(z, u, y), y]), d);
    }
}
/** The point d off the face of end e at (lat, y). */
export function facePoint(e: number, z: number, lat: number, y: number, d: number): Vec3 {
  const p = skinAt(z, tOfLat(z, Math.abs(lat), y), y, d);
  return [e * p[0], p[1], -e * Math.sign(lat) * p[2]];
}
/** Lays convex (x, y) polygons on the wall of side s, x along the whole body. */
export function onWall(m: MeshBuilder, s: number, z: number, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void {
  for (const poly of polys)
    for (const e of [1, -1]) {
      const half = clip(poly.map((p): P2 => [e * p[0], p[1]]), 0, 0, 9);
      if (half.length < 3 || area(half) < 1e-8) continue;
      lay(m, e, s, z, mat, half.map(([x, y]): P2 => [tOfX(z, x, y), y]), d);
    }
}

/** The skin: `paint` the body, `low` the wall's paint by height below the kink, [from, to, material]. */
export function drawSkin(m: MeshBuilder, paint: string, low: ReadonlyArray<readonly [number, number, string]>): void {
  for (const e of [1, -1]) for (const s of [1, -1])
    m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
      for (let z = 0; z < ZONES; z++)
        for (let i = 0; i < N; i++) {
          const lo = traces[z]!, hi = traces[z + 1]!;
          const q: P2[] = [[i, lo[i]![1]], [i + 1, lo[i + 1]![1]], [i + 1, hi[i + 1]![1]], [i, hi[i]![1]]];
          if (z !== LOW) lay(m, e, s, z, paint, q, 0);
          else if (i < FLAT) lay(m, e, s, z, paint, clip(q, 1, RECESS.top, KINK), 0);
          else if (i < CORNER) lay(m, e, s, z, paint, q, 0);
          else for (const [y0, y1, mat] of low) lay(m, e, s, z, mat, clip(q, 1, y0, y1), 0);
        }
      // the cut-out's rounded upper corner
      const r = 0.07, { half, top } = RECESS, t = (u: number): number => tOfLat(LOW, half - u, top);
      lay(m, e, s, LOW, paint, [[t(0), top], [t(r), top], [t(r * 0.6), top - r * 0.12], [t(r * 0.12), top - r * 0.6], [t(0), top - r]], 0);
    });
}

/** The roof's middle height at |x|. */
export const roofTop = (x: number): number => lerpTable([[SLOPE, CROWN], [BROW[0], BROW[1]]], Math.abs(x));
/** The roof's height at (x, z) behind the slope's start. */
export const roofY = (z: number): number => CROWN - ((CROWN - ROOF_EDGE.y) * Math.abs(z)) / ROOF_EDGE.z;
/** The roof within the brow: nearly flat over the machine room, sloping down over each cab. */
export function drawRoof(m: MeshBuilder, mat: string): void {
  const rim = traces[ZONES]!;
  for (const e of [1, -1]) for (const s of [1, -1])
    for (let i = 0; i < N; i++) {
      const at = (v: Vec3): Vec3 => [e * v[0], v[1], s * v[2]], mid = (v: Vec3): Vec3 => [e * v[0], roofTop(v[0]), 0];
      const a = rim[i]!, b = rim[i + 1]!;
      m.facets(mat, i === 0 ? [at(a), at(b), mid(b)] : [at(a), at(b), mid(b), at(a), mid(b), mid(a)], [e * 0.1, 1, 0]);
    }
}

/** How far back from the kink's middle the cut-out's rear wall stands. */
export const RECESS_BACK = 8.62;
/** The closed underside and the cut-out's ceiling, cheeks and rear wall. */
export function drawFloor(m: MeshBuilder, mat: string): void {
  const foot = traces[0]!, { half, top } = RECESS, B = RECESS_BACK, y = FOOT + 0.001;
  for (const e of [1, -1]) {
    const box = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    for (const s of [1, -1]) {
      const at = (x: number, h: number, z: number): Vec3 => [e * x, h, s * z];
      m.facets(mat, [at(0, y, 0), at(B, y, 0), at(B, y, half), at(0, y, 0), at(B, y, half), at(0, y, half)], [0, -1, 0]);
      const ring: Vec3[] = [at(0, y, half)];
      for (let i = FLAT; i <= CORNER; i++) ring.push(at(foot[i]![0], y, foot[i]![2]));
      ring.push(at(0, y, HW));
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) pts.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets(mat, pts, [0, -1, 0]);
      // the cheek and the ceiling up to the face
      const f = (u: number, h: number): Vec3 => { const p = skinAt(LOW, tOfLat(LOW, u, h), h); return at(p[0], h, p[2]); };
      m.facets(mat, [at(B, FOOT, half), f(half, FOOT), f(half, top), at(B, FOOT, half), f(half, top), at(B, top, half)], [0, 0, -s]);
      m.facets(mat, [at(B, top, 0), f(0, top), f(PLAN[1]![0], top), at(B, top, 0), f(PLAN[1]![0], top), at(B, top, half), at(B, top, half), f(PLAN[1]![0], top), f(half, top)], [0, -1, 0]);
    }
    const x = box(B, B)[0];
    m.facets(mat, [[x, FOOT, -half], [x, FOOT, half], [x, top, half], [x, FOOT, -half], [x, top, half], [x, top, -half]], [e, 0, 0]);
  }
}


/** A bent bar or hose of radius r through the points, n-sided: mitred at the bends, closed at its two ends. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5): void {
  const last = pts.length - 1, dirs: Vec3[] = [];
  for (let i = 0; i < last; i++) { const a = pts[i]!, b = pts[i + 1]!; dirs.push(unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])); }
  // the corners' offsets square to the first leg; at a bend they run along the leg to the bend's middle plane and on square to the next leg
  const d0 = dirs[0]!, u = unit(cross(d0, Math.abs(d0[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), v = cross(d0, u);
  let legs: Vec3[] = [];
  for (let j = 0; j < n; j++) {
    const q = ((j + 0.5) / n) * 2 * Math.PI, c = r * Math.cos(q), s = r * Math.sin(q);
    legs.push([u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]);
  }
  const rings: Vec3[][] = [], turns: Vec3[][] = [];
  for (let i = 0; i <= last; i++) {
    const a = dirs[i > 0 ? i - 1 : 0]!, b = dirs[i < last ? i : last - 1]!, t = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]), p = pts[i]!;
    const at = a[0] * t[0] + a[1] * t[1] + a[2] * t[2], ring: Vec3[] = [], next: Vec3[] = [];
    for (const o of legs) {
      const k = (o[0] * t[0] + o[1] * t[1] + o[2] * t[2]) / at, w: Vec3 = [o[0] - a[0] * k, o[1] - a[1] * k, o[2] - a[2] * k], h = w[0] * b[0] + w[1] * b[1] + w[2] * b[2];
      ring.push([p[0] + w[0], p[1] + w[1], p[2] + w[2]]);
      next.push([w[0] - b[0] * h, w[1] - b[1] * h, w[2] - b[2] * h]);
    }
    rings.push(ring);
    turns.push(next);
    legs = next;
  }
  for (let i = 0; i < last; i++)
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, a = rings[i]![j]!, b = rings[i]![k]!, c = rings[i + 1]![k]!, d = rings[i + 1]![j]!, x = turns[i]![j]!, y = turns[i]![k]!;
      m.facets(mat, [a, b, c, a, c, d], [x[0] + y[0], x[1] + y[1], x[2] + y[2]]);
    }
  for (const i of [0, last]) {
    const q = rings[i]!, t = dirs[i > 0 ? last - 1 : 0]!, k = i > 0 ? 1 : -1, fan: Vec3[] = [];
    for (let j = 1; j + 1 < n; j++) fan.push(q[0]!, q[j]!, q[j + 1]!);
    m.facets(mat, fan, [t[0] * k, t[1] * k, t[2] * k]);
  }
}
