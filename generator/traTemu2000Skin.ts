// The TEMU2000 "Puyuma"'s body section and the paint laid on it: polygons cut along the folds of the
// coach's side or of the nose's grid. d is metres behind the nose's tip (or a middle car's front end
// wall), y metres above the rail, z across. Used by traTemu2000Nose.ts and traTemu2000Car.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";

/** The place of d along the model's x. */
export type At = (d: number) => number;

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and the kink over it with their half widths over W, the roof's power (nearly flat between round corners) and its arc's pieces. */
export const BODY = { W: 1.45, Y: 1.75, S: 3.2, C: 3.8, lean: 0.935, B: 1.005, A: 1.12, wa: 0.988, wl: 0.98, roofPower: 3.2, arc: 8 } as const;
/** The nose's join with the coach body, behind the tip: between the cab's side window and the crew door. */
export const JOIN = 3.0;

/** The body's half width by height, hem to crown. */
export const HALF: Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];

export const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
/** Loose triangles as polygons. */
export const threes = (t: ReadonlyArray<readonly [number, number]>): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([[t[i]![0], t[i]![1]], [t[i + 1]![0], t[i + 1]![1]], [t[i + 2]![0], t[i + 2]![1]]]); return out; };

/** The part of a convex polygon on the left of a - b. */
export function clip(poly: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= 0) out.push(p);
    if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
export function areaOf(p: readonly Pt[]): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
const solid = (p: readonly Pt[]): boolean => p.length > 2 && Math.abs(areaOf(p)) > 1e-6;
/** The parts of convex polygons inside the box [u0, u1, v0, v1]. */
export function within(polys: ReadonlyArray<readonly Pt[]>, r: readonly [number, number, number, number]): Pt[][] {
  const c = box(r[0], r[1], r[2], r[3]), out: Pt[][] = [];
  for (const poly of polys) {
    let q: Pt[] = poly.map((p) => p);
    for (let k = 0; k < 4 && q.length > 2; k++) q = clip(q, c[k]!, c[(k + 1) % 4]!);
    if (solid(q)) out.push(q);
  }
  return out;
}
/** The parts of convex polygons outside the box. */
export function outside(polys: ReadonlyArray<readonly Pt[]>, r: readonly [number, number, number, number]): Pt[][] {
  const far = 99;
  return [...within(polys, [-far, r[0], -far, far]), ...within(polys, [r[1], far, -far, far]), ...within(polys, [r[0], r[1], -far, r[2]]), ...within(polys, [r[0], r[1], r[3], far])];
}

// ---------------------------------------------------------------------------
// paint on the coach's side

const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [HALF[i]!, HALF[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(HALF.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s of the coach body, `proud` off it, cut where the side folds. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  for (let i = 0; i + 1 < HALF.length; i++) {
    const y0 = HALF[i]![0], z0 = HALF[i]![1], y1 = HALF[i + 1]![0], z1 = HALF[i + 1]![1];
    const cut = within([poly], [-99, 99, y0, y1]);
    if (!cut.length) continue;
    const p = cut[0]!, n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs(areaOf([p[0]!, p[k]!, p[k + 1]!])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
export function paints(m: MeshBuilder, X: At, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  for (const p of polys) paint(m, X, s, mat, p, proud);
}

// ---------------------------------------------------------------------------
// a skin of triangles and paint laid on it

/** A triangle, its normal, and the skin's normal at each corner: paint stands off along those, so it stays joined over the folds. */
export interface Tri { mat: string; p: Vec3[]; n: Vec3; at: Vec3[] }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** A triangle in [d, y, z], its normal (in the same frame) facing away from `inner`; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = length(q);
  if (l < 1e-7) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  // away from the axis inside: level with the side, 2.4 m behind the tip at the front
  const w: Vec3 = [mid[0] - Math.max(2.4, mid[0]), mid[1] - Math.min(1.9, Math.max(mid[1], 1.0)), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k], at: [] });
}
/** A grid's cells, each split along its shorter diagonal; `mat` names the cell's colour ("" leaves it open). */
export function cells(g: ReadonlyArray<ReadonlyArray<Vec3>>, mat: (i: number, j: number) => string): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const c = mat(i, j);
    if (c === "") continue;
    const p = g[i]![j]!, q = g[i + 1]![j]!, r = g[i + 1]![j + 1]!, t = g[i]![j + 1]!;
    if (length(minus(p, r)) <= length(minus(q, t))) { outward(c, p, q, r, out); outward(c, p, r, t, out); }
    else { outward(c, p, q, t, out); outward(c, q, r, t, out); }
  }
  // the corners' normals: the mean of the faces that meet there, straight ahead on the middle line
  const key = (v: Vec3): string => v.map((x) => Math.round(x * 1e5)).join(",");
  const sums = new Map<string, Vec3>();
  for (const t of out) for (const v of t.p) { const a = sums.get(key(v)) ?? [0, 0, 0]; sums.set(key(v), [a[0] + t.n[0], a[1] + t.n[1], a[2] + (v[2] < 1e-6 ? 0 : t.n[2])]); }
  for (const t of out) t.at = t.p.map((v): Vec3 => { const a = sums.get(key(v))!, l = length(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; });
  return out;
}
/** Triangles drawn on side s of a nose facing e. */
export function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}
/**
 * Convex polygons laid `proud` on a skin, cut along its folds: measured from ahead as [z, y]
 * (`ahead`; z on side s, the other half's z negative) or from the side as [d, y].
 */
export function lay(m: MeshBuilder, X: At, e: number, skin: readonly Tri[], s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, ahead: boolean): void {
  for (const half of ahead ? [1, -1] : [1]) for (const t of skin) {
    const flat = t.p.map((p): Pt => (ahead ? [half * p[2], p[1]] : [p[0], p[1]]));
    const whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const u0 = Math.min(flat[0]![0], flat[1]![0], flat[2]![0]), u1 = Math.max(flat[0]![0], flat[1]![0], flat[2]![0]);
    const v0 = Math.min(flat[0]![1], flat[1]![1], flat[2]![1]), v1 = Math.max(flat[0]![1], flat[1]![1], flat[2]![1]);
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      if (poly.every((p) => p[0] <= u0) || poly.every((p) => p[0] >= u1) || poly.every((p) => p[1] <= v0) || poly.every((p) => p[1] >= v1)) continue;
      let q: Pt[] = poly.map((p) => p);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (!solid(q)) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!, [na, nb, nc] = [t.at[0]!, t.at[1]!, t.at[2]!];
        return [
          X(a[0] * k0 + b[0] * k1 + c[0] * k2 + (na[0] * k0 + nb[0] * k1 + nc[0] * k2) * proud),
          a[1] * k0 + b[1] * k1 + c[1] * k2 + (na[1] * k0 + nb[1] * k1 + nc[1] * k2) * proud,
          s * half * (a[2] * k0 + b[2] * k1 + c[2] * k2 + (na[2] * k0 + nb[2] * k1 + nc[2] * k2) * proud),
        ];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * half * t.n[2]]);
    }
  }
}
