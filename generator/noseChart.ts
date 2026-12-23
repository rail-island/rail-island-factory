// Painting a car's nose drawn as one chart: d metres behind the tip and u round the section. The
// paint is a list of convex fields in that chart cut into the skin's own triangles, so no paint lies
// on paint, and a field without a material is a hole (a bogie's bay). Used by cnCr300afNose.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";

type At = (d: number) => number;

/** A smooth (monotone cubic) curve through a table [x, v], held past its ends. */
export function smooth(t: readonly Pt[]): (x: number) => number {
  const n = t.length, xs = t.map((p) => p[0]), vs = t.map((p) => p[1]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const [a, b] = [dl[i - 1]!, dl[i]!];
    if (a * b <= 0) return 0;
    const [h0, h1] = [xs[i]! - xs[i - 1]!, xs[i + 1]! - xs[i]!];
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

/** Points between the given ones on a smooth curve through them. */
export function curve(pts: readonly Pt[], n = 2): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, a, b, q] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (j: 0 | 1): number => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
/** `n` points evenly along a line. */
function spread(pts: readonly Pt[], n: number): Pt[] {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const all = len[len.length - 1]!, out: Pt[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = (all * i) / (n - 1);
    while (j + 2 < pts.length && len[j + 1]! < s) j++;
    const k = Math.min(1, Math.max(0, (s - len[j]!) / (len[j + 1]! - len[j]! || 1))), [a, b] = [pts[j]!, pts[j + 1]!];
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }
  return out;
}
/** The area between two lines, as triangles. */
export function between(a: readonly Pt[], b: readonly Pt[]): Pt[][] {
  const n = Math.max(a.length, b.length), [p, q] = [a.length === n ? a : spread(a, n), b.length === n ? b : spread(b, n)];
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < n; i++) out.push([p[i]!, p[i + 1]!, q[i + 1]!], [p[i]!, q[i + 1]!, q[i]!]);
  return out;
}
/** The area between two lines that both run back along d, their points kept as they are. */
export function strip(a: readonly Pt[], b: readonly Pt[]): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0, j = 0; i + 1 < a.length || j + 1 < b.length;) {
    if (j + 1 >= b.length || (i + 1 < a.length && a[i + 1]![1] <= b[j + 1]![1])) { out.push([a[i]!, a[i + 1]!, b[j]!]); i++; }
    else { out.push([a[i]!, b[j + 1]!, b[j]!]); j++; }
  }
  return out;
}
/** A line of width w metres: across, a chart's u spans about `k` metres. */
export function line(pts: readonly Pt[], w: number, k = 1.6): Pt[][] {
  const off = (i: number, s: number): Pt => {
    const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!], [du, dd] = [(q[0] - p[0]) * k, q[1] - p[1]], l = Math.hypot(du, dd) || 1;
    return [pts[i]![0] - (dd / l) * (s / k), pts[i]![1] + (du / l) * s];
  };
  return between(pts.map((_, i) => off(i, w / 2)), pts.map((_, i) => off(i, -w / 2)));
}
/** Points moved toward the middle of their outline by a share. */
export const shrunk = (pts: readonly Pt[], k: number): Pt[] => {
  const [u, d] = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  return pts.map((p): Pt => [u + (p[0] - u) * k, d + (p[1] - d) * k]);
};

/** The parts of a convex polygon left (kept in it) and right of the line a -> b. */
function split(poly: readonly Pt[], a: Pt, b: Pt): [Pt[], Pt[]] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const side = poly.map((p) => dx * (p[1] - a[1]) - dy * (p[0] - a[0]));
  const eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const [left, right]: [Pt[], Pt[]] = [[], []];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, [p, q, s, t] = [poly[i]!, poly[j]!, side[i]!, side[j]!];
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
const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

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
        const [a, b, c] = [ring[(k + ring.length - 1) % ring.length]!, ring[k]!, ring[(k + 1) % ring.length]!];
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

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export interface PaintField { mat: string; parts: Pt[][] }

/** The surface of a nose: u falls all the way round from the crown (0) to the centre line below (`uMax`). */
export interface NoseSurface {
  /** The height and the half width at (u, d). */
  section: (u: number, d: number) => Pt;
  uMax: number;
  /** The skin's rows (d, the tip first) and its columns (u, the same on every row). */
  rows: readonly number[];
  cols: readonly number[];
  /** A height inside the nose at d, the facets look away from it. */
  core: (d: number) => number;
}

export class NoseChart {
  readonly nose: NoseSurface;
  constructor(nose: NoseSurface) { this.nose = nose; }

  /** A place on the surface: [d, y, half width]. */
  point(u: number, d: number): Vec3 { const p = this.nose.section(u, d); return [d, p[0], p[1]]; }

  /** u where the surface d back stands z from the centre, above the shoulder (u = 1). */
  uAtZ(d: number, z: number): number {
    let a = 0, b = 1;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (this.nose.section(m, d)[1] < z) a = m; else b = m; }
    return (a + b) / 2;
  }

  /** The height of the skin's flat facets at (u, d): each cell is cut in two along its diagonal. */
  skinY(u: number, d: number): number {
    const { rows, cols, section } = this.nose;
    const [i, j] = this.cell(u, d), [u0, u1, d0, d1] = [cols[j]!, cols[j + 1]!, rows[i]!, rows[i + 1]!];
    const [ku, kd] = [(u - u0) / (u1 - u0), (d - d0) / (d1 - d0)], [a, c] = [section(u0, d0)[0], section(u1, d1)[0]];
    if (ku >= kd) { const b = section(u1, d0)[0]; return a + (b - a) * ku + (c - b) * kd; }
    const e = section(u0, d1)[0];
    return a + (c - e) * ku + (e - a) * kd;
  }
  /** The row and the column of the skin's cell at (u, d). */
  private cell(u: number, d: number): Pt {
    const { rows, cols } = this.nose;
    let i = 0, j = 0;
    while (i + 2 < rows.length && rows[i + 1]! < d) i++;
    while (j + 2 < cols.length && cols[j + 1]! < u) j++;
    return [i, j];
  }
  /** Which facet of the skin (u, d) lies on. */
  private facet(p: Pt): number {
    const { rows, cols } = this.nose, [i, j] = this.cell(p[0], p[1]);
    const ku = (p[0] - cols[j]!) / (cols[j + 1]! - cols[j]!), kd = (p[1] - rows[i]!) / (rows[i + 1]! - rows[i]!);
    return j * 2 + (ku >= kd ? 0 : 1);
  }

  /** The chart place [u, d] of a point [d, y] seen from the side, on the flat facets: a straight line stays straight. */
  ofSide(p: Pt): Pt {
    let a = 0, b = this.nose.uMax;
    for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (this.skinY(m, p[0]) > p[1]) a = m; else b = m; }
    return [(a + b) / 2, p[0]];
  }

  /** The chart places of a line [d, y], bent at the skin's rows, where it passes from facet to facet and at its own corners (and another line's). */
  side(t: readonly Pt[], other: readonly Pt[] = []): Pt[] {
    const a = t[0]![0], b = t[t.length - 1]![0], out: Pt[] = [];
    const all = [...t.map((p) => p[0]), ...other.map((p) => p[0]), ...this.nose.rows].filter((d) => d >= a && d <= b).sort((p, q) => p - q);
    const ds = all.filter((d, i) => i === 0 || d - all[i - 1]! > 1e-6), at = (d: number): Pt => this.ofSide([d, edgeAt(t, d)]);
    /** The first bend from d0 to d1 inside one row of cells, where the facet changes, then those after it. */
    const bends = (d0: number, d1: number, left: number): void => {
      const f = this.facet(at(d0 + 1e-4));
      if (left === 0 || d1 - d0 < 0.002 || this.facet(at(d1 - 1e-4)) === f) return;
      let p = d0 + 1e-4, q = d1 - 1e-4;
      for (let i = 0; i < 14; i++) { const k = (p + q) / 2; if (this.facet(at(k)) === f) p = k; else q = k; }
      out.push(at(q));
      bends(q, d1, left - 1);
    };
    ds.forEach((d, i) => {
      const p = at(d);
      if (i > 0) bends(ds[i - 1]!, d, 6);
      out.push(p);
    });
    return out;
  }

  /** The height of the underside at d, z from the centre line. */
  belowY(d: number, z: number): number {
    let a = 2, b = this.nose.uMax;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (this.nose.section(m, d)[1] > z) a = m; else b = m; }
    return this.nose.section((a + b) / 2, d)[0];
  }

  /** The chart place of a point of the front seen from ahead: z across, height y. */
  ofFront(z: number, y: number): Pt {
    const { section, uMax, rows } = this.nose;
    const uAt = (d: number): number => { let a = 0, b = uMax; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (section(m, d)[0] > y) a = m; else b = m; } return (a + b) / 2; };
    let a = 0.001, b = rows[rows.length - 1]!;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (y > section(0, m)[0] || y < section(uMax, m)[0] || section(uAt(m), m)[1] < z) a = m; else b = m;
    }
    return [uAt((a + b) / 2), (a + b) / 2];
  }

  /** A place `proud` off the surface on side s (u below 0: over the centre line, on the other side). */
  off(X: At, u: number, d: number, s: number, proud: number): Vec3 {
    const q = Math.abs(u), side = u < 0 ? -s : s, h = 0.02, { rows, uMax } = this.nose, last = rows[rows.length - 1]!;
    const p = this.point(q, d), a = this.point(Math.max(0, q - h), d), b = this.point(Math.min(uMax, q + h), d), c = this.point(q, Math.max(0.01, d - h)), f = this.point(q, Math.min(last, d + h));
    const n = cross(sub(b, a), sub(f, c)), l = Math.hypot(n[0], n[1], n[2]) || 1;
    const k = ((n[0] * -0.5 + n[1] * (p[1] - this.nose.core(d)) + n[2] * p[2] < 0 ? -1 : 1) * proud) / l;
    return [X(p[0] + n[0] * k), p[1] + n[1] * k, side * (p[2] + n[2] * k)];
  }

  /** The skin on both sides, the first field over the later ones; `base` where none lies, nothing drawn in `hole`. */
  skin(m: MeshBuilder, X: At, fieldList: readonly PaintField[], base: string, hole: string): void {
    const { rows, cols, core } = this.nose;
    const fields = fieldList.map((f) => ({
      mat: f.mat,
      parts: f.parts.map((p) => {
        const poly = areaOf(p) < 0 ? [...p].reverse() : p, [us, ds] = [poly.map((q) => q[0]), poly.map((q) => q[1])];
        return { poly, u0: Math.min(...us), u1: Math.max(...us), d0: Math.min(...ds), d1: Math.max(...ds) };
      }).filter((p) => areaOf(p.poly) > 1e-7),
    }));
    const found = new Map<string, Vec3[]>();
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < cols.length; j++) {
      const [d0, d1] = [rows[i]!, rows[i + 1]!];
      const [a, b, c, e]: [Pt, Pt, Pt, Pt] = [[cols[j]!, d0], [cols[j + 1]!, d0], [cols[j + 1]!, d1], [cols[j]!, d1]];
      for (const t of [[a, b, c], [a, c, e]] as const) {
        const area = areaOf(t);
        if (area < 1e-7) continue;
        const P = t.map((q) => this.point(q[0], q[1]));
        // a chart place in this triangle, on its flat facet
        const at = (q: Pt): Vec3 => {
          const k1 = areaOf([t[0], q, t[2]]) / area, k2 = areaOf([t[0], t[1], q]) / area, k0 = 1 - k1 - k2;
          return [0, 1, 2].map((n) => P[0]![n]! * k0 + P[1]![n]! * k1 + P[2]![n]! * k2) as unknown as Vec3;
        };
        const put = (mat: string, poly: readonly Pt[]): void => {
          const list = found.get(mat) ?? [];
          for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
          found.set(mat, list);
        };
        const [u0, u1] = [Math.min(t[0][0], t[1][0], t[2][0]), Math.max(t[0][0], t[1][0], t[2][0])];
        let rest: Pt[][] = [[...t]];
        for (const f of fields) {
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
    for (const [mat, list] of found) if (mat !== hole) m.scope(mat, () => {
      for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; }) as [Vec3, Vec3, Vec3];
        const n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
        const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - core(d), (a[2] + b[2] + c[2]) / 3];
        m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
      }
    });
  }
}
