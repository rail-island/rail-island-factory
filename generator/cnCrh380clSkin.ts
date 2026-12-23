// A curved, painted skin for the CRH380CL (cnCrh380clNose.ts, cnCrh380clCar.ts): a surface given as a
// chart (u round the section, d metres behind the nose's tip), painted by cutting its own triangles
// along the outlines of fields given in that chart, so that no paint lies on paint and an outline
// may have any shape. A field whose material is HOLE leaves the surface open there.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";

export type At = (d: number) => number;
/** The material of a field that cuts the skin open. */
export const HOLE = "hole";

/** A smooth (monotone cubic) curve through a table [x, v], held past its ends. */
export function smooth(t: readonly Pt[]): (x: number) => number {
  const n = t.length, xs = t.map((p) => p[0]), vs = t.map((p) => p[1]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const a = dl[i - 1]!, b = dl[i]!;
    if (a * b <= 0) return 0;
    const h0 = xs[i]! - xs[i - 1]!, h1 = xs[i + 1]! - xs[i]!;
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return (x) => {
    if (x <= xs[0]!) return vs[0]!;
    if (x >= xs[n - 1]!) return vs[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i]! + (s3 - 2 * s2 + s) * h * m[i]! + (3 * s2 - 2 * s3) * vs[i + 1]! + (s3 - s2) * h * m[i + 1]!;
  };
}

/** Points between the given ones on a smooth curve through them (`closed`: round an outline). */
export function curve(pts: readonly Pt[], n = 2, closed = false): Pt[] {
  const out: Pt[] = [], k = pts.length, at = (i: number): Pt => (closed ? pts[(i + k) % k]! : pts[Math.max(0, Math.min(k - 1, i))]!);
  for (let i = 0; i < (closed ? k : k - 1); i++) {
    const p = at(i - 1), a = at(i), b = at(i + 1), q = at(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n, f = (c: 0 | 1): number => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t * t + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[k - 1]!);
  return out;
}

const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** A simple outline as counter-clockwise triangles (ears cut one by one). */
export function triangles(outline: readonly Pt[]): Pt[][] {
  const pts: Pt[] = [];
  for (const p of outline) {
    const last = pts.length - 1;
    if (last < 0 || Math.hypot(p[0] - pts[last]![0], p[1] - pts[last]![1]) > 1e-6) pts.push(p);
  }
  if (Math.hypot(pts[0]![0] - pts[pts.length - 1]![0], pts[0]![1] - pts[pts.length - 1]![1]) < 1e-6) pts.pop();
  if (areaOf(pts) < 0) pts.reverse();
  const out: Pt[][] = [], turn = (a: Pt, b: Pt, c: Pt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (pts.length > 3) {
    let best = -1, width = -1;
    for (let i = 0; i < pts.length; i++) {
      const before = (i + pts.length - 1) % pts.length, after = (i + 1) % pts.length, a = pts[before]!, b = pts[i]!, c = pts[after]!, t = turn(a, b, c);
      if (t <= 1e-10) continue;
      if (pts.some((p, k) => k !== before && k !== i && k !== after && turn(a, b, p) > -1e-10 && turn(b, c, p) > -1e-10 && turn(c, a, p) > -1e-10)) continue;
      // the ear with the shortest cut first: fans, not slivers
      const w = 1 / (Math.hypot(c[0] - a[0], c[1] - a[1]) + 1e-6);
      if (w > width) { width = w; best = i; }
    }
    if (best < 0) {
      // nothing but straight corners left: drop one
      pts.splice(0, 1);
      continue;
    }
    out.push([pts[(best + pts.length - 1) % pts.length]!, pts[best]!, pts[(best + 1) % pts.length]!]);
    pts.splice(best, 1);
  }
  if (areaOf(pts) > 1e-10) out.push(pts);
  return out;
}

/** An outline moved toward its middle by a share. */
export function shrunk(pts: readonly Pt[], k: number): Pt[] {
  const u = pts.reduce((s, p) => s + p[0], 0) / pts.length, d = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map((p): Pt => [u + (p[0] - u) * k, d + (p[1] - d) * k]);
}

/** The parts of a convex polygon left (kept in it) and right of the line a -> b. */
function split(poly: readonly Pt[], a: Pt, b: Pt): [Pt[], Pt[]] {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const side = poly.map((p) => dx * (p[1] - a[1]) - dy * (p[0] - a[0]));
  const eps = 1e-7 * (Math.abs(dx) + Math.abs(dy)), left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, p = poly[i]!, q = poly[j]!, s = side[i]!, t = side[j]!;
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Pt = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}

/** Convex pieces joined along their shared edges while they stay convex. */
function joined(pieces: readonly Pt[][]): Pt[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Pt, b: Pt): boolean => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const join = (p: readonly Pt[], q: readonly Pt[]): Pt[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Pt[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turn = (k: number): number => {
        const a = ring[(k + ring.length - 1) % ring.length]!, b = ring[k]!, c = ring[(k + 1) % ring.length]!;
        return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]) + 1e-12);
      };
      if (ring.some((_, k) => turn(k) < -0.004)) return null;
      const lean = ring.filter((_, k) => turn(k) > 0.0008);
      return lean.length > 2 ? lean : ring;
    }
    return null;
  };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const r = join(out[i]!, out[j]!);
      if (r) { out[i] = r; out.splice(j, 1); again = true; }
    }
  }
  return out;
}

export interface Field { mat: string; outline: readonly Pt[] }
export interface Chart {
  /** The rows (d) and the columns (u) at each row, as many on every row. */
  rows: readonly number[];
  cols: (d: number) => readonly number[];
  /** The surface: d, height, half width. */
  at: (u: number, d: number) => Vec3;
}

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];

/** The skin's triangles (corners in threes, [d, y, z] of the +z side) by material, the first field over the later ones. */
export function cutSkin(c: Chart, base: string, fields: readonly Field[]): Map<string, Vec3[]> {
  const cuts = fields.map((f) => ({
    mat: f.mat,
    parts: triangles(f.outline).map((poly) => {
      const us = poly.map((q) => q[0]), ds = poly.map((q) => q[1]);
      return { poly, u0: Math.min(...us), u1: Math.max(...us), d0: Math.min(...ds), d1: Math.max(...ds) };
    }),
  }));
  const found = new Map<string, Vec3[]>();
  const grid = c.rows.map((d) => c.cols(d));
  for (let i = 0; i + 1 < c.rows.length; i++) for (let j = 0; j + 1 < grid[0]!.length; j++) {
    const d0 = c.rows[i]!, d1 = c.rows[i + 1]!, g0 = grid[i]!, g1 = grid[i + 1]!;
    const a: Pt = [g0[j]!, d0], b: Pt = [g0[j + 1]!, d0], cc: Pt = [g1[j + 1]!, d1], e: Pt = [g1[j]!, d1];
    for (const t of [[a, b, cc], [a, cc, e]] as const) {
      const area = areaOf(t);
      if (area < 1e-7) continue;
      const P = t.map((q) => c.at(q[0], q[1]));
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0], q, t[2]]) / area, k2 = areaOf([t[0], t[1], q]) / area, k0 = 1 - k1 - k2, on = (n: 0 | 1 | 2): number => P[0]![n] * k0 + P[1]![n] * k1 + P[2]![n] * k2;
        return [on(0), on(1), on(2)];
      };
      const put = (mat: string, poly: readonly Pt[]): void => {
        if (mat === HOLE) return;
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      };
      const u0 = Math.min(t[0][0], t[1][0], t[2][0]), u1 = Math.max(t[0][0], t[1][0], t[2][0]);
      let rest: Pt[][] = [[...t]];
      for (const f of cuts) {
        const near = f.parts.filter((p) => p.u0 < u1 && p.u1 > u0 && p.d0 < d1 && p.d1 > d0);
        if (!near.length || !rest.length) continue;
        const next: Pt[][] = [];
        for (const piece of rest) {
          const inside: Pt[][] = [];
          let left: Pt[][] = [piece];
          for (const { poly } of near) {
            const kept: Pt[][] = [];
            for (const q of left) {
              // is any of it inside at all? (else it stays whole)
              let cut: Pt[] = q;
              for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, poly[k]!, poly[(k + 1) % poly.length]!)[0];
              if (cut.length < 3 || areaOf(cut) < 1e-7) { kept.push(q); continue; }
              inside.push(cut);
              let l: Pt[] = q;
              for (let k = 0; k < poly.length && l.length > 2; k++) {
                const [a1, r1] = split(l, poly[k]!, poly[(k + 1) % poly.length]!);
                if (r1.length > 2 && areaOf(r1) > 1e-7) kept.push(r1);
                l = a1;
              }
            }
            left = kept;
          }
          const gone = inside.reduce((sum, q) => sum + areaOf(q), 0);
          if (gone > areaOf(piece) - 2e-6) put(f.mat, piece);
          else { for (const q of joined(inside)) put(f.mat, q); next.push(...joined(left)); }
        }
        rest = next;
      }
      for (const piece of rest) put(base, piece);
    }
  }
  return found;
}

/** Draws cut triangles on the sides given, facing away from the line at height `mid(d)` in the car's middle. */
export function putSkin(m: MeshBuilder, X: At, found: ReadonlyMap<string, Vec3[]>, mid: (d: number) => number, sides: readonly number[] = [1, -1]): void {
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of sides) for (let i = 0; i < list.length; i += 3) {
      const on = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = on(0), b = on(1), c = on(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.5), (a[1] + b[1] + c[1]) / 3 - mid(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}
