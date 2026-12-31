// The skin of the Pennsylvania Railroad's GG1 (usGg1.ts; docs/models/us-carbodies.md): the full-width lower
// body with its pointed nose, the shelf rolling over to the narrow hood that stands inside it, and the cab
// whose raked, swept front grows out of both. One quarter is a net of points; the other three are its mirrors.
//
// a is metres from the locomotive's middle along its length, z the half width, y the height over the rail.
// Measured by fitting the cameras of seven photographs (assets/prr-gg1/SOURCES.md) to the published wheelbases,
// the length over couplers and the width at once: residuals of 1 to 5 px. The nose in plan is half an ellipse
// 2.06 m long, the hood 0.96 m half wide ending in its own; at the middle of the end the two meet.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";

/** Half width of the lower body, its foot, the gutter along the cab, the roofs of cab and hood. */
export const GG1_W = 1.575;
export const GG1_FOOT = 1.27;
export const GG1_GUTTER = 3.95;
export const GG1_CAB_ROOF = 4.27;
export const GG1_HOOD_ROOF = 3.95;
/** The nose's tip at the foot; where the lower body starts to curve in. */
export const GG1_TIP = 11.66;
const BEND = 9.6;
/** The hood's half width, where its end starts to curve and its tip. */
export const GG1_HOOD_W = 0.96;
const HOOD_BEND = 10.7;
/** Half width of the flat strip at the nose's middle that holds the door, and the height it reaches. */
export const GG1_STRIP = 0.35;
export const GG1_STRIP_TOP = 3.72;

/** Linear between the points of a table, held beyond its ends. */
export function gg1Lerp(t: ReadonlyArray<readonly [number, number]>, x: number): number {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const p = t[i - 1]!, q = t[i]!;
    if (x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]);
  }
  return t[t.length - 1]![1];
}

/** How far the end has leaned back at height y, at the middle of the nose. */
const RAKE: ReadonlyArray<readonly [number, number]> = [[1.27, 0], [1.7, 0.015], [2.1, 0.05], [2.55, 0.13], [2.9, 0.195], [3.25, 0.24], [3.74, 0.29]];
export const gg1Rake = (y: number): number => gg1Lerp(RAKE, y);

/** Along the length: where the upright side ends, and the height the shelf rolls over at. */
const SIDE_TOP: ReadonlyArray<readonly [number, number]> = [[6.2, 2.97], [7.2, 2.88], [8.2, 2.79], [9.2, 2.69], [10.2, 2.58], [11.0, 2.42], [11.7, 2.3]];
const SHELF: ReadonlyArray<readonly [number, number]> = [[6.2, 3.2], [6.8, 3.17], [7.7, 3.09], [8.6, 3.01], [9.3, 2.94], [10.2, 2.85], [11.0, 2.78], [11.7, 2.7]];

/** The cab's roof across: nearly flat, rounding over to the gutter. */
const CAB_ROOF: ReadonlyArray<readonly [number, number]> = [[0, 4.27], [0.55, 4.262], [0.95, 4.215], [1.2, 4.14], [1.4, 4.05], [1.575, GG1_GUTTER]];

/** The cab's raked front at half width z: the length a at which it stands at height y, over the window strip and, inside it, over the hood. */
export function gg1CabFront(z: number, y: number): number {
  const k = Math.max(z, 0.95), edge = Math.max(0, k - 1.42);
  const strip = 5.66 - (k - edge - 1.19) * 1.08 - edge * 0.35 - (y - 3.49) * 0.55;
  if (z >= 0.95) return strip;
  const w = 1 - (z / 0.95) * (z / 0.95);
  return strip * (1 - w) + (6.0 - (y - 3.95) * 2.2) * w;
}
/** The height of that front over the point (a, z). */
function frontY(a: number, z: number): number {
  const y0 = 3.49, y1 = 4.2, a0 = gg1CabFront(z, y0), a1 = gg1CabFront(z, y1);
  return y0 + ((a - a0) * (y1 - y0)) / (a1 - a0);
}
/** The larger of two heights, rounded over where they are within k of each other. */
function fillet(p: number, q: number, k: number): number {
  const h = Math.max(0, k - Math.abs(p - q)) / k;
  return Math.max(p, q) + h * h * k * 0.25;
}
/** The net's own height raised onto the cab's front and roof. */
function raise(a: number, z: number, y: number): number {
  if (a > 6.75) return y;
  const f = fillet(y, frontY(a, z), z > 1.5 ? 0.16 : 0.1);
  return Math.min(-fillet(-f, -gg1Lerp(CAB_ROOF, z), 0.14), gg1Lerp(CAB_ROOF, z));
}

/** A point of the skin: where it is, its outward normal, and its own two coordinates (u along the body's outline, v the height). */
export interface Gg1Corner { p: Vec3; n: Vec3; uv: Pt }
export type Gg1Facet = readonly [Gg1Corner, Gg1Corner, Gg1Corner];

/** The columns of the net behind the nose, and the nose's in shares of its curve. */
const ALONG: readonly number[] = [0, 4.75, 4.95, 5.1, 5.26, 5.42, 5.58, 5.74, 5.92, 6.15, 6.6, 7.5, 8.5, BEND];
const NOSE: readonly number[] = [0.15, 0.3, 0.44, 0.57, 0.69, 0.8, 0.9, 1];
/** The column where the plain upright side ends and the net's lower rows begin. */
export const GG1_WALL_COL = 13;
/** The rows: up the side, over the shelf, up the hood, round its shoulder. */
const LOW: readonly number[] = [GG1_FOOT, 1.7, 2.1];
const ROLL = 5;
/** The hood's shoulder: how far in from its wall, and the height, on its length and at the nose. */
const CROWN: ReadonlyArray<readonly [number, number, number]> = [[0, 3.74, GG1_STRIP_TOP], [0.09, 3.89, 3.86], [0.42, GG1_HOOD_ROOF, 3.935]];
export const GG1_SHELF_ROW = LOW.length + 1 + ROLL;

/** The end angle of the nose's curve: where it reaches the door's flat strip. */
const LAST = Math.asin(GG1_STRIP / GG1_W), HOOD_LAST = Math.asin(GG1_STRIP / GG1_HOOD_W);
/** The end's semi-axes, so that the strip stands at the measured tip. */
const REACH = (GG1_TIP - BEND) / Math.cos(LAST), HOOD_REACH = (GG1_TIP - HOOD_BEND) / Math.cos(HOOD_LAST);
/** The lower body's outline at column i of the nose's shares; t 0 is where it leaves the side. */
const low = (t: number): Pt => { const w = Math.PI / 2 - t * (Math.PI / 2 - LAST); return [BEND + REACH * Math.cos(w), GG1_W * Math.sin(w)]; };
/** The hood's outline (its lean not taken): straight on from the side, then its own ellipse. */
const HOOD_TURN = 0.42;
const high = (t: number): Pt => {
  if (t < HOOD_TURN) return [BEND + ((HOOD_BEND - BEND) * t) / HOOD_TURN, GG1_HOOD_W];
  const w = Math.PI / 2 - ((t - HOOD_TURN) / (1 - HOOD_TURN)) * (Math.PI / 2 - HOOD_LAST);
  return [HOOD_BEND + HOOD_REACH * Math.cos(w), GG1_HOOD_W * Math.sin(w)];
};

interface Column { lo: Pt; hi: Pt; u: number; lean: number; tip: number }
const COLUMNS: readonly Column[] = (() => {
  const out: Column[] = ALONG.map((a): Column => ({ lo: [a, GG1_W], hi: [a, GG1_HOOD_W], u: a, lean: 0, tip: 0 }));
  let u = BEND, last: Pt = [BEND, GG1_W];
  for (const t of NOSE) {
    const lo = low(t);
    u += Math.hypot(lo[0] - last[0], lo[1] - last[1]);
    last = lo;
    const k = (lo[0] - BEND) / (GG1_TIP - BEND);
    out.push({ lo, hi: high(t), u, lean: k * Math.sqrt(k), tip: t });
  }
  return out;
})();
export const GG1_LAST_COL = COLUMNS.length - 1;
/** The u of the door strip's edge: where the stripes end. */
export const GG1_NOSE_U = COLUMNS[GG1_LAST_COL]!.u;
/** The columns' u from the nose's start on, where a course over the skin bends with it. */
export const GG1_COLUMN_US: readonly number[] = COLUMNS.slice(ALONG.length - 1).map((c) => c.u);
/** The net's points: column by column, from the foot to the hood's middle. */
const NET: readonly Vec3[][] = COLUMNS.map((c, i) => {
  const at = (x: number, y: number, z: number): Vec3 => [x - c.lean * gg1Rake(y), raise(x, z, y), z];
  const col: Vec3[] = LOW.map((y): Vec3 => [c.lo[0] - c.lean * gg1Rake(y), y, c.lo[1]]);
  const y0 = gg1Lerp(SIDE_TOP, c.lo[0]), yc = gg1Lerp(SHELF, c.lo[0]), y3 = yc + 0.32;
  // the shelf: over the shoulder, flat, and up into the hood's wall
  for (let k = 0; k <= ROLL; k++) {
    const t = k / ROLL, r = 1 - t, b0 = r * r * r, b1 = 3 * r * r * t, b2 = 3 * r * t * t, b3 = t * t * t;
    const w = b2 * 0.8 + b3, y = b0 * y0 + (b1 + b2) * yc + b3 * y3;
    col.push(at(c.lo[0] + (c.hi[0] - c.lo[0]) * w, y, c.lo[1] + (c.hi[1] - c.lo[1]) * w));
  }
  // the hood's shoulder; at the nose it runs inside its own outline
  for (const [d, ys, yt] of CROWN) {
    const y = ys + (yt - ys) * c.tip, w = Math.max(0, c.hi[1] - d * (c.hi[1] / GG1_HOOD_W));
    const back = i < ALONG.length ? 0 : d * Math.max(0, c.hi[0] - HOOD_BEND) / (GG1_TIP - HOOD_BEND);
    col.push(at(c.hi[0] - back, y, w));
  }
  const edge = col[col.length - 1]!;
  col.push([edge[0], i < ALONG.length ? raise(edge[0], 0, GG1_HOOD_ROOF + 0.008) : edge[1] + 0.008 * (1 - c.tip), 0]);
  return col;
});
export const GG1_ROWS = NET[0]!.length;

/** The heights of the net's points along the door's strip, foot to top. */
export const GG1_STRIP_YS: readonly number[] = NET[GG1_LAST_COL]!.slice(0, GG1_SHELF_ROW + 1).map((p) => p[1]);

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);

/** Each point's normal: the mean of the facets round it. */
const NORMALS: readonly Vec3[][] = NET.map((col, i) => col.map((_, j): Vec3 => {
  const n: Vec3 = [0, 0, 0];
  for (const di of [-1, 0]) for (const dj of [-1, 0]) {
    const g = i + di, h = j + dj;
    if (g < 0 || h < 0 || g + 1 >= NET.length || h + 1 >= col.length) continue;
    const a = NET[g]![h]!, b = NET[g + 1]![h]!, c = NET[g + 1]![h + 1]!, d = NET[g]![h + 1]!;
    const q = cross(sub(c, a), sub(b, d));
    for (let k = 0; k < 3; k++) n[k] = n[k]! - q[k]!;
  }
  const l = len(n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}));

/** Which quarter: e +1 the front half, s +1 the right side. */
export interface Quarter { e: number; s: number }

function corner(q: Quarter, i: number, j: number, hood: boolean): Gg1Corner {
  const p = NET[i]![j]!, n = NORMALS[i]![j]!;
  return { p: [q.e * p[0], p[1], q.s * p[2]], n: [q.e * n[0], n[1], q.s * n[2]], uv: [hood ? p[0] : COLUMNS[i]!.u, p[1]] };
}
/** The facets of the net between columns i0..i1 and rows j0..j1; `hood`: u is the length itself, not the outline's. */
export function gg1Net(q: Quarter, i0: number, i1: number, j0: number, j1: number, hood = false): Gg1Facet[] {
  const out: Gg1Facet[] = [];
  const add = (a: Gg1Corner, b: Gg1Corner, c: Gg1Corner) => { if (len(cross(sub(b.p, a.p), sub(c.p, a.p))) > 1e-4) out.push([a, b, c]); };
  for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
    const a = corner(q, i, j, hood), b = corner(q, i + 1, j, hood), c = corner(q, i + 1, j + 1, hood), d = corner(q, i, j + 1, hood);
    // the shorter diagonal
    if (len(sub(a.p, c.p)) <= len(sub(b.p, d.p))) { add(a, b, c); add(a, c, d); } else { add(a, b, d); add(b, c, d); }
  }
  return out;
}
/** The brow over the door: from the last column's rounded shoulder to the middle. */
export function gg1Brow(q: Quarter): Gg1Facet[] {
  const out: Gg1Facet[] = [];
  for (let j = GG1_SHELF_ROW; j < GG1_ROWS - 1; j++) {
    const a = corner(q, GG1_LAST_COL, j, true), d = corner(q, GG1_LAST_COL, j + 1, true);
    const mid = (c: Gg1Corner): Gg1Corner => ({ p: [c.p[0], c.p[1], 0], n: [c.n[0], c.n[1], 0], uv: c.uv });
    const b = mid(a), c = mid(d);
    if (len(cross(sub(b.p, a.p), sub(c.p, a.p))) > 1e-4) out.push([a, b, c]);
    if (len(cross(sub(c.p, a.p), sub(d.p, a.p))) > 1e-4) out.push([a, c, d]);
  }
  return out;
}
/** The top edge of the cab's side: the net's points where it turns off the side's plane, from the middle to the shelf. */
export const GG1_WALL_TOP: readonly Pt[] = NET.slice(0, GG1_WALL_COL + 1).map((c): Pt => [c[LOW.length]![0], c[LOW.length]![1]]);

/** The flat side between two lines over the same length (points in rising a). */
export function gg1Wall(q: Quarter, under: readonly Pt[], over: readonly Pt[]): Gg1Facet[] {
  const cuts = [...under, ...over].map((p) => p[0]).filter((a) => a >= under[0]![0] - 1e-9 && a <= under[under.length - 1]![0] + 1e-9).sort((a, b) => a - b).filter((a, i, all) => i === 0 || a - all[i - 1]! > 1e-6);
  const at = (a: number, y: number): Gg1Corner => ({ p: [q.e * a, y, q.s * GG1_W], n: [0, 0, q.s], uv: [a, y] });
  const out: Gg1Facet[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i]!, b = cuts[i + 1]!;
    const p = at(a, gg1Lerp(under, a)), r = at(b, gg1Lerp(under, b)), t = at(b, gg1Lerp(over, b)), v = at(a, gg1Lerp(over, a));
    if (t.p[1] - r.p[1] > 1e-6) out.push([p, r, t]);
    if (v.p[1] - p.p[1] > 1e-6) out.push([p, t, v]);
  }
  return out;
}

/** The last piece of the flat side, from the net's last flat column to the nose's first: it meets every row of the nose. */
export function gg1WallEnd(q: Quarter): Gg1Facet[] {
  const at = (i: number, j: number): Gg1Corner => { const c = corner(q, i, j, false); return { p: c.p, n: [0, 0, q.s], uv: c.uv }; };
  const a = at(GG1_WALL_COL - 1, 0), top = LOW.length, out: Gg1Facet[] = [];
  for (let j = 0; j < top; j++) out.push([a, at(GG1_WALL_COL, j), at(GG1_WALL_COL, j + 1)]);
  out.push([a, at(GG1_WALL_COL, top), at(GG1_WALL_COL - 1, top)]);
  return out;
}
/** A convex outline standing `h` proud on a surface: its face `top` and the walls down to it, no back. */
export function gg1Boss(m: MeshBuilder, mat: string, top: readonly Vec3[], n: Vec3, h: number): void {
  const t: Vec3[] = [], c: Vec3 = [0, 0, 0];
  for (let i = 1; i + 1 < top.length; i++) t.push(top[0]!, top[i]!, top[i + 1]!);
  m.facets(mat, t, n);
  for (const p of top) for (let k = 0; k < 3; k++) c[k] = c[k]! + p[k]! / top.length;
  for (let i = 0; i < top.length; i++) {
    const a = top[i]!, b = top[(i + 1) % top.length]!, d = (p: Vec3): Vec3 => [p[0] - n[0] * h, p[1] - n[1] * h, p[2] - n[2] * h];
    m.facets(mat, [a, b, d(b), a, d(b), d(a)], [a[0] + b[0] - 2 * c[0], a[1] + b[1] - 2 * c[1], a[2] + b[2] - 2 * c[2]]);
  }
}
/** Facets in one paint. */
export function gg1Paint(m: MeshBuilder, mat: string, skin: readonly Gg1Facet[]): void {
  for (const f of skin) m.facets(mat, [f[0].p, f[1].p, f[2].p], [f[0].n[0] + f[1].n[0] + f[2].n[0], f[0].n[1] + f[1].n[1] + f[2].n[1], f[0].n[2] + f[1].n[2] + f[2].n[2]]);
}

/** A convex outline in the skin's own coordinates laid on it, `proud` off it along its normals: cut to every facet it crosses, so that it follows the folds. */
export function gg1Drape(m: MeshBuilder, mat: string, skin: readonly Gg1Facet[], poly: readonly Pt[], proud: number): void {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const p of poly) { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
  for (const f of skin) {
    const a = f[0].uv, b = f[1].uv, c = f[2].uv;
    if (Math.max(a[0], b[0], c[0]) <= u0 || Math.min(a[0], b[0], c[0]) >= u1 || Math.max(a[1], b[1], c[1]) <= v0 || Math.min(a[1], b[1], c[1]) >= v1) continue;
    const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-9) continue;
    const g = det > 0 ? 1 : -1, tri: readonly Pt[] = [a, b, c];
    let cut: Pt[] = poly.map((p): Pt => [p[0], p[1]]);
    for (let k = 0; k < 3 && cut.length > 2; k++) {
      const p = tri[k]!, q = tri[(k + 1) % 3]!;
      const off = (r: Pt): number => g * ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
      const next: Pt[] = [];
      for (let i = 0; i < cut.length; i++) {
        const r = cut[i]!, t = cut[(i + 1) % cut.length]!, dr = off(r), dt = off(t);
        if (dr >= 0) next.push(r);
        if ((dr > 0 && dt < 0) || (dr < 0 && dt > 0)) next.push([r[0] + ((t[0] - r[0]) * dr) / (dr - dt), r[1] + ((t[1] - r[1]) * dr) / (dr - dt)]);
      }
      cut = next;
    }
    if (cut.length < 3) continue;
    const lift = cut.map((r): Vec3 => {
      const wb = ((r[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (r[1] - a[1])) / det, wc = ((b[0] - a[0]) * (r[1] - a[1]) - (r[0] - a[0]) * (b[1] - a[1])) / det, wa = 1 - wb - wc;
      const at = (k: number): number => wa * (f[0].p[k]! + f[0].n[k]! * proud) + wb * (f[1].p[k]! + f[1].n[k]! * proud) + wc * (f[2].p[k]! + f[2].n[k]! * proud);
      return [at(0), at(1), at(2)];
    });
    const n: Vec3 = [f[0].n[0] + f[1].n[0] + f[2].n[0], f[0].n[1] + f[1].n[1] + f[2].n[1], f[0].n[2] + f[1].n[2] + f[2].n[2]];
    for (let i = 1; i + 1 < lift.length; i++)
      if (len(cross(sub(lift[i]!, lift[0]!), sub(lift[i + 1]!, lift[0]!))) > 2e-6) m.facets(mat, [lift[0]!, lift[i]!, lift[i + 1]!], n);
  }
}
/**
 * A line whose width changes from point to point, [u, v, width], drawn as one narrow strip: where the skin
 * would come through a straight piece of it the piece is parted, so that it follows every fold in few triangles.
 */
export function gg1Ribbon(m: MeshBuilder, mat: string, skin: readonly Gg1Facet[], path: ReadonlyArray<readonly [number, number, number]>, proud: number): void {
  const at = (k: number, t: number): Gg1Line => {
    const p = path[k]!, q = path[k + 1]!, o = path[k > 0 && t === 0 ? k - 1 : k]!, r = path[t === 1 && k + 2 < path.length ? k + 2 : k + 1]!;
    // square to the course: at a point between two pieces, to their mean
    const l = Math.hypot(r[0] - o[0], r[1] - o[1]) || 1, w = (p[2] + (q[2] - p[2]) * t) / 2;
    const u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t, du = (-(r[1] - o[1]) / l) * w, dv = ((r[0] - o[0]) / l) * w;
    const c = gg1On(skin, u, v), edge = (g: number): Vec3 => { const e = gg1On(skin, u + du * g, v + dv * g); return [e.p[0] + e.n[0] * proud, e.p[1] + e.n[1] * proud, e.p[2] + e.n[2] * proud]; };
    return { c: c.p, n: c.n, a: edge(1), b: edge(-1) };
  };
  const draw = (k: number, t0: number, p: Gg1Line, t1: number, q: Gg1Line): void => {
    let worst = 0.003, cut = 0;
    if (t1 - t0 > 0.1) for (const f of [0.2, 0.35, 0.5, 0.65, 0.8]) {
      const s = gg1On(skin, path[k]![0] + (path[k + 1]![0] - path[k]![0]) * (t0 + (t1 - t0) * f), path[k]![1] + (path[k + 1]![1] - path[k]![1]) * (t0 + (t1 - t0) * f));
      const d = (s.p[0] - p.c[0] - (q.c[0] - p.c[0]) * f) * s.n[0] + (s.p[1] - p.c[1] - (q.c[1] - p.c[1]) * f) * s.n[1] + (s.p[2] - p.c[2] - (q.c[2] - p.c[2]) * f) * s.n[2];
      if (Math.abs(d) > worst) { worst = Math.abs(d); cut = f; }
    }
    if (cut > 0) {
      const t = t0 + (t1 - t0) * cut, r = at(k, t);
      draw(k, t0, p, t, r);
      draw(k, t, r, t1, q);
    } else m.facets(mat, [p.a, q.a, q.b, p.a, q.b, p.b], [p.n[0] + q.n[0], p.n[1] + q.n[1], p.n[2] + q.n[2]]);
  };
  for (let k = 0; k + 1 < path.length; k++) draw(k, 0, at(k, 0), 1, at(k, 1));
}
/** A place on such a line: its middle on the skin with the normal, and its two edges. */
interface Gg1Line { c: Vec3; n: Vec3; a: Vec3; b: Vec3 }

/** The surface under a point of its own coordinates. */
export function gg1On(skin: readonly Gg1Facet[], u: number, v: number): { p: Vec3; n: Vec3 } {
  for (const f of skin) {
    const a = f[0].uv, b = f[1].uv, c = f[2].uv, det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-9) continue;
    const wb = ((u - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (v - a[1])) / det, wc = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / det, wa = 1 - wb - wc;
    if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
    const mix = (p: Vec3, q: Vec3, r: Vec3): Vec3 => [wa * p[0] + wb * q[0] + wc * r[0], wa * p[1] + wb * q[1] + wc * r[1], wa * p[2] + wb * q[2] + wc * r[2]];
    const n = mix(f[0].n, f[1].n, f[2].n), l = len(n);
    return { p: mix(f[0].p, f[1].p, f[2].p), n: [n[0] / l, n[1] / l, n[2] / l] };
  }
  throw new Error(`nothing of the GG1's skin at ${u}, ${v}`);
}
