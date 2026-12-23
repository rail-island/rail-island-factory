// Paint cut into a nose's own skin: the skin is a list of flat triangles [d, y, z] on the +Z half, the
// paint a list of convex fields seen from the side, from above or from ahead, the first over the later
// ones. No paint lies on paint. The Giruno's nose is drawn with it (sbbGirunoNose.ts); it follows the
// ICN's (sbbIcnNose.ts). See docs/models/switzerland-trains.md, "Giruno".

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";

export type At = (d: number) => number;
export type Tri = readonly [Vec3, Vec3, Vec3];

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

export type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
export interface Part { view: View; poly: Pt[] }
export interface Field { mat: string; parts: Part[] }
/** Where the skin is left open. */
export const OPEN = "__open__";

export const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const convex = (view: View, p: readonly Pt[]): Part => ({ view, poly: areaOf(p) < 0 ? [...p].reverse() : [...p] });
/** Any outline cut into triangles from its middle (all of these are seen whole from there). */
export const star = (view: View, p: readonly Pt[], c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]): Part[] => p.map((a, i) => convex(view, [c, a, p[(i + 1) % p.length]!])).filter((q) => areaOf(q.poly) > 1e-6);
/** Everything over (or under) a line that runs back. */
export const beyond = (line: readonly Pt[], limit: number): Part[] => line.slice(1).map((b, i) => { const a = line[i]!; return convex("side", [a, b, [b[0], limit], [a[0], limit]]); });
/** A line `w` wide, mitred at its corners. */
export function line(view: View, p: readonly Pt[], w: number, closed = false): Part[] {
  const n = p.length, off = (i: number): Pt => {
    const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = p[i]!, c = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const unit = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const u = i === 0 && !closed ? unit(b, c) : unit(a, b), v = i === n - 1 && !closed ? unit(a, b) : unit(b, c), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [((u[0] + v[0]) / k) * (w / 2), ((u[1] + v[1]) / k) * (w / 2)];
  };
  const out: Part[] = [];
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
    const [a, b, s, t] = [p[i]!, p[(i + 1) % n]!, off(i), off((i + 1) % n)];
    out.push(convex(view, [[a[0] + s[0], a[1] + s[1]], [b[0] + t[0], b[1] + t[1]], [b[0] - t[0], b[1] - t[1]], [a[0] - s[0], a[1] - s[1]]]));
  }
  return out;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const seen = (p: Vec3, view: View): Pt => { const [i, j] = AXES[view]; return [p[i], p[j]]; };
const seenArea = (p: readonly Vec3[], view: View): number => Math.abs(areaOf(p.map((q) => seen(q, view))));
export const size = (p: readonly Vec3[]): number => { let s: Vec3 = [0, 0, 0]; for (let k = 1; k + 1 < p.length; k++) { const c = cross(sub(p[k]!, p[0]!), sub(p[k + 1]!, p[0]!)); s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]]; } return Math.hypot(s[0], s[1], s[2]) / 2; };

/** A flat polygon's parts left and right of the line a -> b as seen in a view. */
function split(poly: readonly Vec3[], view: View, a: Pt, b: Pt): [Vec3[], Vec3[]] {
  const dx = b[0] - a[0], dy = b[1] - a[1], eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const side = poly.map((p) => { const q = seen(p, view); return dx * (q[1] - a[1]) - dy * (q[0] - a[0]); });
  const left: Vec3[] = [], right: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, p = poly[i]!, q = poly[j]!, s = side[i]!, t = side[j]!;
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Vec3 = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}

/** Flat convex pieces of one triangle joined along their shared edges while they stay convex (n the triangle's normal). */
function joined(pieces: readonly Vec3[][], n: Vec3): Vec3[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 2e-6;
  const join = (p: readonly Vec3[], q: readonly Vec3[]): Vec3[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Vec3[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turns = ring.map((b, k): number => {
        const u = sub(b, ring[(k + ring.length - 1) % ring.length]!), v = sub(ring[(k + 1) % ring.length]!, b);
        return dot(cross(u, v), n) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]) + 1e-12);
      });
      if (turns.some((t) => t < -0.004)) return null;
      const lean = ring.filter((_, k) => turns[k]! > 0.0008);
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

/** What a view reaches: seen from ahead to `frontEnd` behind the tip, from above to the places over `topFrom`. */
export interface Reach { frontEnd: number; topFrom: number }
/** Draws both halves of the skin with its fields' paint, `rest` where no field lies; `middle` the height to look outward from at d. */
export function paintSkin(m: MeshBuilder, X: At, tris: readonly Tri[], paint: readonly Field[], rest0: string, reach: Reach, middle: At): void {
  const fields = paint.map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }),
  }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) list.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, list);
  };
  for (const t of tris) {
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [[...t]];
    for (const f of fields) {
      // the flanks behind lie at the same heights as the face, the chin under the same places as the bonnet
      const near = f.parts.filter((p) => {
        if ((p.view === "front" && Math.min(t[0][0], t[1][0], t[2][0]) > reach.frontEnd) || (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < reach.topFrom)) return false;
        const q = t.map((v) => seen(v, p.view));
        return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0;
      });
      if (!near.length || !rest.length) continue;
      const next: Vec3[][] = [];
      for (const piece of rest) {
        const inside: Vec3[][] = [];
        let left: Vec3[][] = [piece];
        for (const { view, poly } of near) {
          const kept: Vec3[][] = [];
          for (const q of left) {
            let cut: Vec3[] = q;
            for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, view, poly[k]!, poly[(k + 1) % poly.length]!)[0];
            if (cut.length < 3 || size(cut) < 1e-7 || seenArea(cut, view) < 1e-8) { kept.push(q); continue; }
            inside.push(cut);
            let g: Vec3[] = q;
            for (let k = 0; k < poly.length && g.length > 2; k++) {
              const [a1, r1] = split(g, view, poly[k]!, poly[(k + 1) % poly.length]!);
              if (r1.length > 2 && size(r1) > 1e-7) kept.push(r1);
              g = a1;
            }
          }
          left = kept;
        }
        if (!inside.length) { next.push(piece); continue; }
        const gone = inside.reduce((sum, q) => sum + size(q), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece);
        else { for (const q of joined(inside, n)) put(f.mat, q); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put(rest0, piece);
  }
  for (const [mat, list] of found) if (mat !== OPEN) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - middle(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** Places on the skin's flat facets: seen from the side at (d, y), from above at (z, d) or from ahead at (z, y), `proud` off them. */
export function placer(X: At, tris: readonly Tri[]): (view: View, p: Pt, s: number, proud: number) => Vec3 {
  // each triangle as a view sees it, with its box: nearly every one is passed over by its box alone
  const boxed = (view: View) => tris.map((t) => {
    const A = seen(t[0], view), B = seen(t[1], view), C = seen(t[2], view), e = 1e-3;
    return {
      t, A, B, C, all: areaOf([A, B, C]),
      a0: Math.min(A[0], B[0], C[0]) - e, a1: Math.max(A[0], B[0], C[0]) + e, b0: Math.min(A[1], B[1], C[1]) - e, b1: Math.max(A[1], B[1], C[1]) + e,
    };
  }).filter((q) => Math.abs(q.all) >= 1e-9);
  const fromSide = boxed("side"), fromTop = boxed("top"), fromFront = boxed("front");
  return (view, p, s, proud) => {
    // from above and from ahead the other half is the mirror of this one
    const flip = view !== "side" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, side = flip ? -s : s;
    const axis: 0 | 1 | 2 = view === "top" ? 1 : view === "side" ? 2 : 0, out = view === "front" ? -1 : 1;
    let best: Vec3 = [0, 0, 0], n: Vec3 = [0, 1, 0], top = -99;
    for (const { t: [a, b, c], A, B, C, all, a0, a1, b0, b1 } of view === "top" ? fromTop : view === "side" ? fromSide : fromFront) {
      if (q[0] < a0 || q[0] > a1 || q[1] < b0 || q[1] > b1) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
      if (at[axis] * out <= top) continue;
      top = at[axis] * out;
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * (g[axis] * out < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, side * (best[2] + n[2] * proud)];
  };
}
