// The skin of the DB class 218's body (deBr218Body.ts): a quarter of it - from the middle of the +X face round the corner to
// the middle of the +Z wall - as three curves over common stations: the foot, the crease and the eave, mirrored to the
// other three quarters. Between foot and crease the wall stands upright, between crease and eave it leans in. The crease is the
// V 160 family's own line: level across the face, then rising round the corner and along the cab to the foot of the window
// band. Everything painted on the skin is a polygon in (t, y), t counting the stations, cut where the facets meet.
// Measured on photographs whose cameras were solved together (assets/db-218/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable } from "./czElectricKit.ts";

export type P2 = [number, number];

/** Half the width of the upright wall; the window band's foot, where the wall starts to lean; the eave and how far a metre leans in; the crown. */
export const HW = 1.5, BELT = 2.864, EAVE = 3.556, LEAN = 0.29, CROWN = 4.09;
/** The skirt's foot along the machine room and, lower, under the cabs, with the ramp between them. */
export const FOOT = 1.155, FOOT_END = 0.915, RAMP: P2 = [6.38, 7.02];
/** The crease's height against x: the belt's height behind, the face's in front. */
export const CREASE: ReadonlyArray<readonly [number, number]> = [[6.35, BELT], [7.16, 2.7], [7.67, 2.63], [7.83, 2.62]];
/** The middle of the face at the foot, the crease and the eave. */
export const NOSE = { foot: 7.7, crease: 7.83, eave: 7.335 } as const;

interface Plan { nose: number; hw: number; r: number; depth: number; bow: number }
const PLAN_FOOT: Plan = { nose: NOSE.foot, hw: HW, r: 0.47, depth: 0.5, bow: 0.16 };
const PLAN_CREASE: Plan = { nose: NOSE.crease, hw: HW, r: 0.47, depth: 0.51, bow: 0.16 };
const PLAN_EAVE: Plan = { nose: NOSE.eave, hw: HW - LEAN * (EAVE - BELT), r: 0.44, depth: 0.42, bow: 0.16 };

const FACE = [0, 0.5, 1];
const ARC = 5;
const SIDE = [RAMP[1], RAMP[1] - 0.09, RAMP[0] + 0.09, RAMP[0], 0];
/** The number of stations less one: t runs from 0 on the face to N on the wall. */
export const N = FACE.length - 1 + ARC + SIDE.length;

/** The plan's (x, z) at station i; the wall's stations keep their x, never ahead of the corner's end. */
function planAt(p: Plan, i: number): P2 {
  const a = p.hw - p.r;
  if (i < FACE.length) { const q = FACE[i]!; return [p.nose - p.bow * q * q, a * q]; }
  const k = i - FACE.length + 1;
  if (k <= ARC) { const th = (k / ARC) * (Math.PI / 2); return [p.nose - p.bow - p.depth * (1 - Math.cos(th)), a + p.r * Math.sin(th)]; }
  return [Math.min(SIDE[k - ARC - 1]!, p.nose - p.bow - p.depth), p.hw];
}
const footY = (x: number): number => lerpTable([[RAMP[0], FOOT], [RAMP[0] + 0.09, FOOT - 0.018], [RAMP[1] - 0.09, FOOT_END + 0.018], [RAMP[1], FOOT_END]], x);

const curve = (p: Plan, y: (x: number) => number): Vec3[] => {
  const out: Vec3[] = [];
  for (let i = 0; i <= N; i++) { const [x, z] = planAt(p, i); out.push([x, y(x), z]); }
  return out;
};
const footCurve = curve(PLAN_FOOT, footY), creaseCurve = curve(PLAN_CREASE, (x) => lerpTable(CREASE, x)), eaveCurve = curve(PLAN_EAVE, () => EAVE);

export type Zone = "low" | "up";
const lower = (z: Zone): Vec3[] => (z === "low" ? footCurve : creaseCurve);
const upper = (z: Zone): Vec3[] => (z === "low" ? creaseCurve : eaveCurve);

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** The facet's outward direction between stations i and i + 1. */
function facet(z: Zone, i: number): Vec3 {
  const [a, b, c, d] = [lower(z)[i]!, lower(z)[i + 1]!, upper(z)[i + 1]!, upper(z)[i]!];
  const n = unit(cross(sub(c, a), sub(d, b)));
  return n[0] * 0.3 + n[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
}
/** The skin's direction at a station: its two facets' mean, square to the mirror planes at the ends. */
function stationNormal(z: Zone, i: number): Vec3 {
  if (i === 0) { const n = facet(z, 0); return unit([n[0], n[1], 0]); }
  if (i === N) { const n = facet(z, N - 1); return unit([0, n[1], n[2]]); }
  const [p, q] = [facet(z, i - 1), facet(z, i)];
  return unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
}
const normals = (z: Zone): Vec3[] => { const out: Vec3[] = []; for (let i = 0; i <= N; i++) out.push(stationNormal(z, i)); return out; };
const lowNormals = normals("low"), upNormals = normals("up");
const normalsOf = (z: Zone): Vec3[] => (z === "low" ? lowNormals : upNormals);

/** The point d off the +X +Z quarter's skin at (t, y). */
export function skinAt(z: Zone, t: number, y: number, d = 0): Vec3 {
  const i = Math.min(N - 1, Math.max(0, Math.floor(t))), k = t - i;
  const a = mix(lower(z)[i]!, lower(z)[i + 1]!, k), b = mix(upper(z)[i]!, upper(z)[i + 1]!, k);
  const h = b[1] - a[1], p = mix(a, b, h < 1e-6 ? 0 : (y - a[1]) / h);
  if (!d) return [p[0], y, p[2]];
  const n = unit(mix(normalsOf(z)[i]!, normalsOf(z)[i + 1]!, k));
  return [p[0] + n[0] * d, y + n[1] * d, p[2] + n[2] * d];
}
/** The skin's outward direction at t on the +X +Z quarter. */
export function skinNormal(z: Zone, t: number): Vec3 {
  const i = Math.min(N - 1, Math.max(0, Math.floor(t)));
  return unit(mix(normalsOf(z)[i]!, normalsOf(z)[i + 1]!, t - i));
}
/** Heights the zone spans at t. */
export const spanAt = (z: Zone, t: number): P2 => {
  const i = Math.min(N - 1, Math.max(0, Math.floor(t))), k = t - i;
  return [mix(lower(z)[i]!, lower(z)[i + 1]!, k)[1], mix(upper(z)[i]!, upper(z)[i + 1]!, k)[1]];
};

function solve(z: Zone, y: number, axis: 0 | 2, v: number, t0: number, t1: number): number {
  const rising = axis === 2;
  let a = t0, b = t1;
  for (let i = 0; i < 40; i++) {
    const c = (a + b) / 2, got = skinAt(z, c, y)[axis];
    if (rising ? got < v : got > v) a = c;
    else b = c;
  }
  return (a + b) / 2;
}
const CORNER = FACE.length - 1 + ARC;
/** t on the face or its corner at the distance lat >= 0 from the centre line. */
export const tOfLat = (z: Zone, lat: number, y: number): number => (lat <= 0 ? 0 : solve(z, y, 2, lat, 0, CORNER));
/** t on the wall (or the corner ahead of it) at x >= 0. */
export const tOfX = (z: Zone, x: number, y: number): number => (x <= 0 ? N : solve(z, y, 0, x, 0, N));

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
export function lay(m: MeshBuilder, e: number, s: number, z: Zone, mat: string, poly: readonly P2[], d: number): void {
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
export function onFace(m: MeshBuilder, e: number, z: Zone, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void {
  for (const poly of polys)
    for (const k of [1, -1]) {
      const half = clip(poly.map((p): P2 => [k * p[0], p[1]]), 0, 0, 9);
      if (half.length < 3 || area(half) < 1e-8) continue;
      lay(m, e, -e * k, z, mat, half.map(([u, y]): P2 => [tOfLat(z, u, y), y]), d);
    }
}
/** The point d off the face of end e at (lat, y). */
export function facePoint(e: number, z: Zone, lat: number, y: number, d: number): Vec3 {
  const p = skinAt(z, tOfLat(z, Math.abs(lat), y), y, d);
  return [e * p[0], p[1], -e * Math.sign(lat) * p[2]];
}

/** Lays convex (x, y) polygons on the wall of side s, x along the whole body. */
export function onWall(m: MeshBuilder, s: number, z: Zone, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void {
  for (const poly of polys)
    for (const e of [1, -1]) {
      const half = clip(poly.map((p): P2 => [e * p[0], p[1]]), 0, 0, 9);
      if (half.length < 3 || area(half) < 1e-8) continue;
      lay(m, e, s, z, mat, half.map(([x, y]): P2 => [tOfX(z, x, y), y]), d);
    }
}

/** The skin itself: `low` and `up` name the paint by height, [from, to, material]. */
export function drawSkin(m: MeshBuilder, low: ReadonlyArray<readonly [number, number, string]>, up: string): void {
  for (const e of [1, -1]) for (const s of [1, -1])
    m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
      for (const z of ["low", "up"] as const)
        for (let i = 0; i < N; i++) {
          const [a, b] = [lower(z)[i]!, lower(z)[i + 1]!], [c, d] = [upper(z)[i + 1]!, upper(z)[i]!];
          const q: P2[] = [[i, a[1]], [i + 1, b[1]], [i + 1, c[1]], [i, d[1]]];
          if (z === "up") { lay(m, e, s, z, up, q, 0); continue; }
          for (const [y0, y1, mat] of low) { const band = clip(q, 1, y0, y1); if (band.length >= 3) lay(m, e, s, z, mat, band, 0); }
        }
    });
}

/** The roof's rows: the share of the half width left, how far the front has come back; the height follows the arch. */
const ROOF: ReadonlyArray<readonly [number, number]> = [[1, 0], [0.92, 0.07], [0.76, 0.24], [0.56, 0.55], [0.36, 1.1], [0.16, 2.2]];
export const ROOF_HW = PLAN_EAVE.hw;
/** The arch's height at z. */
export const roofY = (z: number): number => CROWN - (CROWN - EAVE) * (z / ROOF_HW) ** 2;
/** The heights across the roof's facets at the sides |z| of the rows' joints. */
export const ROOF_JOINTS: readonly number[] = ROOF.map(([k]) => ROOF_HW * k);
/** The faceted roof's height at z, along the machine room. */
export function roofFacetY(z: number): number {
  const a = Math.abs(z);
  for (let j = 0; j + 1 < ROOF_JOINTS.length; j++) {
    const [p, q] = [ROOF_JOINTS[j]!, ROOF_JOINTS[j + 1]!];
    if (a >= q) return roofY(p) + ((roofY(q) - roofY(p)) * (p - a)) / (p - q);
  }
  return roofY(ROOF_JOINTS[ROOF_JOINTS.length - 1]!);
}
/** The dome's plan at a row, a station a point. */
function roofRow(j: number): Vec3[] {
  const [k, back] = ROOF[j]!, y = roofY(ROOF_HW * k);
  const p: Plan = { nose: NOSE.eave - back, hw: ROOF_HW * k, r: PLAN_EAVE.r * k, depth: PLAN_EAVE.depth * k, bow: PLAN_EAVE.bow * k };
  const out: Vec3[] = [];
  for (let i = 0; i <= N; i++) { const [x, z] = planAt(p, i); out.push([x, y, z]); }
  return out;
}
export function drawRoof(m: MeshBuilder, mat: string): void {
  const rows: Vec3[][] = [];
  for (let j = 0; j < ROOF.length; j++) rows.push(roofRow(j));
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const at = (v: Vec3): Vec3 => [e * v[0], v[1], s * v[2]];
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i < N; i++) {
        const [a, b, c, d] = [at(rows[j]![i]!), at(rows[j]![i + 1]!), at(rows[j + 1]![i + 1]!), at(rows[j + 1]![i]!)];
        m.facets(mat, [a, b, c, a, c, d], [e * 0.2, 1, s * 0.2]);
      }
    const top = rows[rows.length - 1]!, y = top[0]![1], c: Vec3 = [0, y, 0], pts: Vec3[] = [];
    for (let i = 0; i < N; i++) pts.push(c, at(top[i]!), at(top[i + 1]!));
    m.facets(mat, pts, [0, 1, 0]);
  }
}

/** The gutter round the roof's foot: a small ledge standing off the eave. */
export function drawGutter(m: MeshBuilder, mat: string): void {
  const ring = (d: number, y: number): Vec3[] => eaveCurve.map((p, i): Vec3 => { const n = unit([upNormals[i]![0], 0, upNormals[i]![2]]); return [p[0] + n[0] * d, y, p[2] + n[2] * d]; });
  const [o, h0, h1] = [0.032, EAVE - 0.012, EAVE + 0.02];
  const a = ring(-0.01, h0), b = ring(o, h0), c = ring(o, h1), d = ring(-0.03, h1 + 0.012);
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const at = (v: Vec3): Vec3 => [e * v[0], v[1], s * v[2]];
    for (let i = 0; i < N; i++) {
      const n = facet("up", i), out: Vec3 = [e * n[0], 0, s * n[2]];
      m.facets(mat, [at(a[i]!), at(a[i + 1]!), at(b[i + 1]!), at(a[i]!), at(b[i + 1]!), at(b[i]!)], [0, -1, 0]);
      m.facets(mat, [at(b[i]!), at(b[i + 1]!), at(c[i + 1]!), at(b[i]!), at(c[i + 1]!), at(c[i]!)], out);
      m.facets(mat, [at(c[i]!), at(c[i + 1]!), at(d[i + 1]!), at(c[i]!), at(d[i + 1]!), at(d[i]!)], [0, 1, 0]);
    }
  }
}

/** The closed underside, just inside the skirt's foot and down with it under the cabs. */
export function drawFloor(m: MeshBuilder, mat: string): void {
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const pts: Vec3[] = [], at = (k: number, inner: boolean): Vec3 => { const p = footCurve[k]!; return [e * p[0], p[1] + 0.001, inner ? 0 : s * p[2]]; };
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = [at(i, false), at(i + 1, false), at(i + 1, true), at(i, true)];
      if (Math.abs(a[0] - b[0]) < 1e-6) continue;
      pts.push(a, b, c);
      if (i > 0) pts.push(a, c, d);
    }
    m.facets(mat, pts, [0, -1, 0]);
  }
}
