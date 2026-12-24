// Paint for the WESTbahn KISS (atWestbahnKissNose.ts, atWestbahnKissCar.ts): fields of convex pieces
// on a flat chart of a surface. A cell of the surface is cut exactly along the fields' edges, the first
// field on top, so that no paint lies on other paint and every edge is as smooth as its own points.

import type { Pt } from "./sliceLoft.ts";

/** A painted field; an empty material leaves the surface out (the coupler's opening, a door). */
export interface Field { mat: string; parts: Pt[][] }
interface Piece { poly: Pt[]; u0: number; u1: number; v0: number; v1: number }
export interface Fitted { mat: string; parts: Piece[] }

export const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** A smooth curve through the points (Catmull-Rom), n pieces a span. */
export function curve(pts: readonly Pt[], n: number): Pt[] {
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
/** n points along a polyline, evenly by length. */
export function spread(pts: readonly Pt[], n: number): Pt[] {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const total = len[len.length - 1]!;
  return Array.from({ length: n }, (_, k): Pt => {
    const s = (total * k) / (n - 1);
    let i = 1;
    while (i + 1 < pts.length && len[i]! < s) i++;
    const f = Math.max(0, Math.min(1, (s - len[i - 1]!) / Math.max(1e-9, len[i]! - len[i - 1]!)));
    return [pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * f, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * f];
  });
}
/** The area between two edges, in triangles. */
export function between(a: readonly Pt[], b: readonly Pt[]): Pt[][] {
  const n = Math.max(a.length, b.length), [p, q] = [a.length === n ? a : spread(a, n), b.length === n ? b : spread(b, n)];
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < n; i++) out.push([p[i]!, p[i + 1]!, q[i + 1]!], [p[i]!, q[i + 1]!, q[i]!]);
  return out;
}
/** A line of the given width along a polyline. */
export function line(pts: readonly Pt[], w: number): Pt[][] {
  const off = (i: number, s: number): Pt => {
    const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [pts[i]![0] - ((q[1] - p[1]) / l) * s, pts[i]![1] + ((q[0] - p[0]) / l) * s];
  };
  return between(pts.map((_, i) => off(i, w / 2)), pts.map((_, i) => off(i, -w / 2)));
}
export const oval = (c0: Pt, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [c0[0] + a * Math.cos(t), c0[1] + b * Math.sin(t)]; });
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with its corners rounded at r. */
export function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]] as Array<[number, number, number]>)
    for (let k = 0; k <= 3; k++) { const a = ((a0 + 30 * k) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/** Cuts a convex polygon by the line a-b: the part on its left and the rest. */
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

const same = (a: Pt, b: Pt): boolean => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
/** Two convex pieces with a common edge as one, or null where the whole would not stay convex. */
function joinPair(p: readonly Pt[], q: readonly Pt[]): Pt[] | null {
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
}
/** Convex pieces joined while they stay convex: fewer triangles for the same field. */
function joined(pieces: readonly Pt[][]): Pt[][] {
  const out = pieces.map((p) => [...p]);
  // each piece's number, and the pairs known not to join: the search starts over after every join
  const ids = out.map((_, i) => i), apart = new Set<number>(), most = 2 * out.length + 1;
  let next = out.length;
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const pair = ids[i]! * most + ids[j]!;
      if (apart.has(pair)) continue;
      const r = joinPair(out[i]!, out[j]!);
      if (r) { out[i] = r; ids[i] = next++; out.splice(j, 1); ids.splice(j, 1); again = true; }
      else apart.add(pair);
    }
  }
  return out;
}

/** The fields made ready to cut with: every piece turned left, with its extent. */
export const fit = (fields: readonly Field[]): Fitted[] => fields.map((f) => ({
  mat: f.mat,
  parts: f.parts.map((p) => {
    const poly = areaOf(p) < 0 ? [...p].reverse() : [...p], us = poly.map((q) => q[0]), vs = poly.map((q) => q[1]);
    return { poly, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
  }).filter((p) => areaOf(p.poly) > 1e-7),
}));

/** A convex cell (turned left) cut by the fields, the first on top: `put` takes each piece with its material, the rest the ground's. */
export function cutCell(cell: readonly Pt[], fields: readonly Fitted[], ground: string, put: (mat: string, poly: readonly Pt[]) => void): void {
  const us = cell.map((q) => q[0]), vs = cell.map((q) => q[1]);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  let rest: Pt[][] = [[...cell]];
  for (const f of fields) {
    const near = f.parts.filter((p) => p.u0 < u1 && p.u1 > u0 && p.v0 < v1 && p.v1 > v0);
    if (!near.length || !rest.length) continue;
    const next: Pt[][] = [];
    for (const piece of rest) {
      const inside: Pt[][] = [];
      let left: Pt[][] = [piece];
      for (const { poly } of near) {
        const kept: Pt[][] = [];
        for (const q of left) {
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
  for (const piece of rest) put(ground, piece);
}
