// The skin of the DB V 200.0's body (deV200Body.ts): a quarter of it - from the middle of the +X face round the corner to the
// middle of the +Z wall - as a net of rows over common stations, mirrored to the other three quarters. The rows below the crease make
// the bowed nose that swells from the skirt and curves back into the hood; the crease runs level along the wall and climbs
// round the corner to the windscreens' foot; above it wall and windscreens lean in to the roof's edge. Paint and fittings are convex
// polygons in the head-on (lateral, y) or side-on (x, y) view, cut on the net's facets and laid a few millimetres off them.
// Measured on photographs whose cameras were solved together (assets/db-v200/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable } from "./czElectricKit.ts";

export type P2 = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;

/** Half the wall's width; the skirt's foot over the bogies and under the nose; the roof's edge and crown. */
export const HW = 1.5, FOOT = 0.88, FOOT_NOSE = 0.46, EAVE = 4.0, CROWN = 4.2;

/**
 * A row of the net: its height on the face's middle and on the wall, the x of the face's middle and of the wall's front end,
 * half its width, and how far its plan has gone from the nose's full curve (0) to the windscreens' flat one (1).
 */
interface Row { yc: number; ys: number; nose: number; xs: number; hw: number; flat: number }
const ROWS: readonly Row[] = [
  { yc: FOOT_NOSE, ys: FOOT_NOSE, nose: 8.5, xs: 7.45, hw: 1.38, flat: 0 },
  { yc: 0.9, ys: FOOT, nose: 8.74, xs: 7.45, hw: HW, flat: 0 },
  { yc: 1.39, ys: 1.39, nose: 8.77, xs: 7.45, hw: HW, flat: 0 },
  { yc: 1.9, ys: 1.9, nose: 8.73, xs: 7.45, hw: HW, flat: 0 },
  { yc: 2.4, ys: 2.4, nose: 8.6, xs: 7.45, hw: HW, flat: 0.04 },
  { yc: 2.75, ys: 2.72, nose: 8.49, xs: 7.45, hw: 1.495, flat: 0.15 },
  { yc: 3.05, ys: 2.96, nose: 8.32, xs: 7.44, hw: 1.485, flat: 0.4 },
  { yc: 3.3, ys: 3.14, nose: 8.07, xs: 7.43, hw: 1.465, flat: 0.75 },
  { yc: 3.5, ys: 3.23, nose: 7.73, xs: 7.42, hw: 1.42, flat: 1 },
  { yc: 4.02, ys: EAVE, nose: 7.46, xs: 7.14, hw: 1.06, flat: 1 },
];
const CREASE = 8;

/** The stations: the share of the half width round the face, then the wall's middle. */
const LAT: readonly number[] = [0, 0.2, 0.38, 0.54, 0.68, 0.79, 0.88, 0.945, 0.985, 1];
/** The share of the depth the nose keeps at each station, and the windscreens' plan and the crease's climb against the same share. */
const FULL: readonly number[] = LAT.map((g) => (1 - g ** 2.5) ** 0.4);
const FLAT: Table = [[0, 1], [0.25, 0.94], [0.5, 0.78], [0.75, 0.5], [0.9, 0.28], [0.96, 0.13], [1, 0]];
const CLIMB: Table = [[0, 1], [0.4, 0.93], [0.7, 0.76], [0.86, 0.58], [0.95, 0.3], [1, 0]];
const N = LAT.length;
/** The stations ahead of the skirt's cut-out over the bogie. */
const RAMP = 7;

function rowPoint(j: number, i: number): Vec3 {
  const r = ROWS[j]!;
  if (i === N) return [0, j === 0 ? FOOT : r.ys, j === 0 ? HW : r.hw];
  const f = FULL[i]! + (lerpTable(FLAT, LAT[i]!) - FULL[i]!) * r.flat;
  if (j === 0 && i > RAMP) return rowPoint(1, i);
  return [r.xs + (r.nose - r.xs) * f, r.ys + (r.yc - r.ys) * lerpTable(CLIMB, LAT[i]!), r.hw * LAT[i]!];
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** One facet: its corners, the directions they are offset in, its own direction. */
interface Facet { p: Vec3[]; n: Vec3[]; dir: Vec3; up: boolean }

function net(): Facet[] {
  const P: Vec3[][] = [], S: Vec3[][] = [];
  for (let j = 0; j < ROWS.length; j++) {
    P.push([]); S.push([]);
    for (let i = 0; i <= N; i++) { P[j]!.push(rowPoint(j, i)); S[j]!.push([0, 0, 0]); }
  }
  const out: Facet[] = [], ids: Array<[number, number]>[] = [];
  for (let j = 0; j + 1 < ROWS.length; j++)
    for (let i = 0; i < N; i++)
      for (const t of [[[j, i], [j, i + 1], [j + 1, i + 1]], [[j, i], [j + 1, i + 1], [j + 1, i]]] as Array<Array<[number, number]>>) {
        const [a, b, c] = [P[t[0]![0]]![t[0]![1]]!, P[t[1]![0]]![t[1]![1]]!, P[t[2]![0]]![t[2]![1]]!];
        const raw = cross(sub(b, a), sub(c, a));
        if (Math.hypot(raw[0], raw[1], raw[2]) < 1e-5) continue;
        let dir = unit(raw);
        if (dir[0] * 0.4 + dir[2] < 0) dir = [-dir[0], -dir[1], -dir[2]];
        out.push({ p: [a, b, c], n: [], dir, up: j >= CREASE });
        ids.push(t);
      }
  // a corner is offset along the mean of its facets on the same side of the crease
  for (let k = 0; k < out.length; k++)
    for (const [j, i] of ids[k]!) {
      let sx = 0, sy = 0, sz = 0;
      for (let l = 0; l < out.length; l++) {
        if (out[l]!.up !== out[k]!.up || !ids[l]!.some((q) => q[0] === j && q[1] === i)) continue;
        const d = out[l]!.dir;
        sx += d[0];
        sy += d[1];
        sz += d[2];
      }
      out[k]!.n.push(unit([i === N ? 0 : sx, sy, i === 0 ? 0 : sz]));
    }
  return out;
}
const NET: readonly Facet[] = net();

/** The view a polygon is drawn in: head on (lateral, y) or side on (x, y). */
export type View = "face" | "wall";
const flat2 = (v: View, p: Vec3): P2 => [v === "face" ? p[2] : p[0], p[1]];

/** A polygon cut to the side of a -> b that c lies on. */
function cut(poly: readonly P2[], a: P2, b: P2, c: P2): P2[] {
  const ex = b[0] - a[0], ey = b[1] - a[1], turn = ex * (c[1] - a[1]) - ey * (c[0] - a[0]) < 0 ? -1 : 1, out: P2[] = [];
  const side = (p: P2): number => turn * (ex * (p[1] - a[1]) - ey * (p[0] - a[0]));
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, dp = side(p), dq = side(q);
    if (dp >= 0) out.push(p);
    if (dp >= 0 !== dq >= 0) { const k = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  }
  return out;
}
/** A convex polygon cut to lo <= p[axis] <= hi. */
export function clip(poly: readonly P2[], axis: 0 | 1, lo: number, hi: number): P2[] {
  const at = (v: number, w: number): P2 => (axis === 0 ? [v, w] : [w, v]);
  return cut(cut(poly, at(lo, 0), at(lo, 1), at(lo + 1, 0)), at(hi, 0), at(hi, 1), at(hi - 1, 0));
}
const area = (q: readonly P2[]): number => {
  let s = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i]!, b = q[(i + 1) % q.length]!; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s / 2);
};

/** The point d off facet f where the view shows (u, y); the corners' weights come from the view. */
function lift(f: Facet, v: View, q: P2, d: number): Vec3 {
  const [a, b, c] = [flat2(v, f.p[0]!), flat2(v, f.p[1]!), flat2(v, f.p[2]!)];
  const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  const kb = ((q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1])) / D, kc = ((b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1])) / D, ka = 1 - kb - kc;
  const mix = (k: number): number => (f.p[0]![k]! + f.n[0]![k]! * d) * ka + (f.p[1]![k]! + f.n[1]![k]! * d) * kb + (f.p[2]![k]! + f.n[2]![k]! * d) * kc;
  return [mix(0), mix(1), mix(2)];
}

/** Lays a convex polygon on the quarter (e, s), its first coordinate counted from the middle outward. */
function lay(m: MeshBuilder, e: number, s: number, v: View, up: boolean, mat: string, poly: readonly P2[], d: number): void {
  let [u0, u1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
  for (const p of poly) { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (const f of NET) {
    // a facet almost edge on to the view carries nothing laid out in it
    if (f.up !== up || (v === "face" ? f.dir[0] : f.dir[2]) < 0.12) continue;
    const [a, b, c] = [flat2(v, f.p[0]!), flat2(v, f.p[1]!), flat2(v, f.p[2]!)];
    if (Math.max(a[0], b[0], c[0]) < u0 || Math.min(a[0], b[0], c[0]) > u1 || Math.max(a[1], b[1], c[1]) < y0 || Math.min(a[1], b[1], c[1]) > y1) continue;
    const q = cut(cut(cut(poly, a, b, c), b, c, a), c, a, b);
    if (q.length < 3 || area(q) < 1e-7) continue;
    const pts: Vec3[] = [], at = (w: P2): Vec3 => { const p = lift(f, v, w, d); return [e * p[0], p[1], s * p[2]]; };
    for (let k = 1; k + 1 < q.length; k++) if (area([q[0]!, q[k]!, q[k + 1]!]) > 1e-9) pts.push(at(q[0]!), at(q[k]!), at(q[k + 1]!));
    m.facets(mat, pts, [e * f.dir[0], f.dir[1], s * f.dir[2]]);
  }
}
/** Lays convex (lateral, y) polygons on the face of end e, lateral to the right of somebody looking at it. */
export function onFace(m: MeshBuilder, e: number, up: boolean, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void {
  for (const poly of polys)
    for (const k of [1, -1]) {
      const half = clip(poly.map((p): P2 => [k * p[0], p[1]]), 0, 0, 9);
      if (half.length >= 3) lay(m, e, -e * k, "face", up, mat, half, d);
    }
}
/** Lays convex (x, y) polygons on the wall of side s, x along the whole body. */
export function onWall(m: MeshBuilder, s: number, up: boolean, mat: string, polys: ReadonlyArray<readonly P2[]>, d: number): void {
  for (const poly of polys)
    for (const e of [1, -1]) {
      const half = clip(poly.map((p): P2 => [e * p[0], p[1]]), 0, 0, 99);
      if (half.length >= 3) lay(m, e, s, "wall", up, mat, half, d);
    }
}
/** The point d off the skin that a view shows at (u, y), on end e and side s; u from the middle outward. */
export function skinPoint(v: View, e: number, s: number, up: boolean, u: number, y: number, d: number): Vec3 {
  let best = NET[0]!, miss = 1e9;
  for (const f of NET) {
    if (f.up !== up || (v === "face" ? f.dir[0] : f.dir[2]) < 0.12) continue;
    const [a, b, c] = [flat2(v, f.p[0]!), flat2(v, f.p[1]!), flat2(v, f.p[2]!)], q: P2 = [u, y];
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    const kb = ((q[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (q[1] - a[1])) / D, kc = ((b[0] - a[0]) * (q[1] - a[1]) - (q[0] - a[0]) * (b[1] - a[1])) / D;
    const w = Math.max(0, -kb, -kc, kb + kc - 1);
    if (w < miss) { miss = w; best = f; }
  }
  const p = lift(best, v, [u, y], d);
  return [e * p[0], p[1], s * p[2]];
}
/** The point d off the face of end e at (lateral, y). */
export const facePoint = (e: number, up: boolean, lat: number, y: number, d: number): Vec3 => skinPoint("face", e, lat < 0 ? e : -e, up, Math.abs(lat), y, d);

/** The skin itself, painted by height below the crease ([from, to, material]) and in one colour above it. */
export function drawSkin(m: MeshBuilder, low: ReadonlyArray<readonly [number, number, string]>, up: string): void {
  for (const e of [1, -1]) for (const s of [1, -1])
    m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
      const at = (p: Vec3): Vec3 => [e * p[0], p[1], s * p[2]];
      for (const f of NET) {
        const dir = at(f.dir);
        if (f.up) { m.facets(up, f.p.map(at), dir); continue; }
        for (const [y0, y1, mat] of low) {
          const q = band(f.p, y0, y1), pts: Vec3[] = [];
          for (let k = 1; k + 1 < q.length; k++) pts.push(at(q[0]!), at(q[k]!), at(q[k + 1]!));
          m.facets(mat, pts, dir);
        }
      }
    });
}
/** A facet's part between two heights. */
function band(poly: readonly Vec3[], y0: number, y1: number): Vec3[] {
  let out: Vec3[] = [...poly];
  for (const [lim, keep] of [[y0, 1], [y1, -1]] as P2[]) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!, da = keep * (a[1] - lim), db = keep * (b[1] - lim);
      if (da >= 0) out.push(a);
      if (da > 1e-9 && db < -1e-9 || da < -1e-9 && db > 1e-9) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); }
    }
  }
  return out.length < 3 ? [] : out;
}

// --- the roof and the underside -----------------------------------------------------------------

/** The roof's rows: the share of the edge's half width, how far the front has come back, the height. */
const ROOF: ReadonlyArray<readonly [number, number, number]> = [[1, 0, 0], [0.97, 0.03, 4.04], [0.82, 0.16, 4.105], [0.6, 0.42, 4.155], [0.34, 0.9, 4.188], [0.12, 1.5, CROWN]];
export function roofY(z: number): number {
  const a = Math.abs(z) / ROWS[ROWS.length - 1]!.hw;
  for (let j = 1; j < ROOF.length; j++) {
    const [p, q] = [ROOF[j - 1]!, ROOF[j]!];
    if (a >= q[0]) return j === 1 ? EAVE + ((q[2] - EAVE) * (p[0] - a)) / (p[0] - q[0]) : p[2] + ((q[2] - p[2]) * (p[0] - a)) / (p[0] - q[0]);
  }
  return CROWN;
}
export function drawRoof(m: MeshBuilder, mat: string): void {
  const R = ROWS[ROWS.length - 1]!, rows: Vec3[][] = [];
  for (let j = 0; j < ROOF.length; j++) {
    const [k, back, y] = ROOF[j]!, row: Vec3[] = [], xs = Math.min(R.xs - 0.02 * j, R.nose - back - (R.nose - R.xs) * k);
    for (let i = 0; i <= N; i++) {
      const p = rowPoint(ROWS.length - 1, i);
      row.push(j === 0 ? p : [i === N ? 0 : xs + (p[0] - R.xs) * k, y, p[2] * k]);
    }
    rows.push(row);
  }
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const at = (v: Vec3): Vec3 => [e * v[0], v[1], s * v[2]];
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i < N; i++) {
        const [a, b, c, d] = [at(rows[j]![i]!), at(rows[j]![i + 1]!), at(rows[j + 1]![i + 1]!), at(rows[j + 1]![i]!)];
        m.facets(mat, [a, b, c, a, c, d], [e * 0.2, 1, s * 0.2]);
      }
    const top = rows[rows.length - 1]!, c: Vec3 = [0, CROWN, 0], pts: Vec3[] = [];
    for (let i = 0; i < N; i++) pts.push(c, at(top[i]!), at(top[i + 1]!));
    m.facets(mat, pts, [0, 1, 0]);
  }
}
/** The closed underside: the skirt's edge folded in, its back, and the floor over the wheels. */
export function drawUnderside(m: MeshBuilder, mat: string): void {
  const Y = 1.02, IN = 0.07;
  for (const e of [1, -1]) for (const s of [1, -1]) {
    const at = (v: Vec3): Vec3 => [e * v[0], v[1], s * v[2]];
    const rim: Vec3[] = [], lip: Vec3[] = [], top: Vec3[] = [];
    for (let i = 0; i <= N; i++) {
      const p = rowPoint(0, i), k = 1 - IN / 1.5, back = i === N ? 0 : IN;
      rim.push(p); lip.push([p[0] - back, p[1], p[2] * k]); top.push([p[0] - back, Y, p[2] * k]);
    }
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = [at(rim[i]!), at(rim[i + 1]!), at(lip[i + 1]!), at(lip[i]!)];
      m.facets(mat, [a, b, c, a, c, d], [0, -1, 0]);
      const [f, g] = [at(top[i + 1]!), at(top[i]!)];
      m.facets(mat, [d, c, f, d, f, g], [-e, 0, -s]);
      m.facets(mat, [[0, Y, 0], g, f], [0, -1, 0]);
    }
  }
}
