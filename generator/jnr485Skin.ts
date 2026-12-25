// The skin of the 485 series' bonnet (jnr485Nose.ts): paint as convex fields seen from ahead [z, y] or from the
// side [d, y], cut into a mesh's own triangles, so that no paint lies on paint; and places on that mesh for what
// stands on it. The mesh is the car's +z half, each point [d behind the tip, height, half width]; both halves are drawn.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { cross, dot, sub } from "./noseChart.ts";

export type At = (d: number) => number;
export type Tri3 = [Vec3, Vec3, Vec3];
export type View = "front" | "side";
/** A field of paint: convex outlines in a view, over the triangles whose middle lies between two places behind the tip. */
export interface Paint { mat: string; view: View; d: Pt; parts: Pt[][] }

const seen = (p: Vec3, view: View): Pt => (view === "front" ? [p[2], p[1]] : [p[0], p[1]]);
export const areaOf = (p: readonly Pt[]): number => {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
};
const size = (p: readonly Vec3[]): number => {
  let x = 0, y = 0, z = 0;
  for (let k = 1; k + 1 < p.length; k++) { const c = cross(sub(p[k]!, p[0]!), sub(p[k + 1]!, p[0]!)); x += c[0]; y += c[1]; z += c[2]; }
  return Math.hypot(x, y, z) / 2;
};

/** A flat polygon's parts left and right of the line a -> b as a view sees them. */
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

/** Flat pieces of one triangle joined along shared edges while they stay convex (n its normal). */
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

/** A line `w` wide through points, as convex pieces (each joint shared by its two pieces). */
export function stripe(p: readonly Pt[], w: number): Pt[][] {
  const n = p.length;
  const unit = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
  const off = (i: number): Pt => {
    const u = i === 0 ? unit(p[0]!, p[1]!) : unit(p[i - 1]!, p[i]!), v = i === n - 1 ? u : unit(p[i]!, p[i + 1]!), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [((u[0] + v[0]) / k) * (w / 2), ((u[1] + v[1]) / k) * (w / 2)];
  };
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < n; i++) {
    const a = p[i]!, b = p[i + 1]!, s = off(i), t = off(i + 1);
    out.push([[a[0] + s[0], a[1] + s[1]], [b[0] + t[0], b[1] + t[1]], [b[0] - t[0], b[1] - t[1]], [a[0] - s[0], a[1] - s[1]]]);
  }
  return out;
}

/** The half mesh painted (the first field over the later ones, `base` where none lies) and drawn on both sides, turned away from `core`. */
export function paintSkin(m: MeshBuilder, X: At, mesh: readonly Tri3[], fields: readonly Paint[], base: string, core: (d: number) => number): void {
  const list = fields.map((f) => ({ mat: f.mat, view: f.view, d: f.d, parts: f.parts.map((p) => (areaOf(p) < 0 ? [...p].reverse() : p)) }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const into = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) into.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, into);
  };
  for (const t of mesh) {
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l], mid = (t[0][0] + t[1][0] + t[2][0]) / 3;
    let rest: Vec3[][] = [[...t]];
    for (const f of list) {
      if (mid < f.d[0] || mid > f.d[1] || !rest.length) continue;
      const q = t.map((v) => seen(v, f.view)), lo: Pt = [Math.min(q[0]![0], q[1]![0], q[2]![0]), Math.min(q[0]![1], q[1]![1], q[2]![1])], hi: Pt = [Math.max(q[0]![0], q[1]![0], q[2]![0]), Math.max(q[0]![1], q[1]![1], q[2]![1])];
      const near = f.parts.filter((p) => p.some((v) => v[0] > lo[0]) && p.some((v) => v[0] < hi[0]) && p.some((v) => v[1] > lo[1]) && p.some((v) => v[1] < hi[1]));
      if (!near.length) continue;
      const next: Vec3[][] = [];
      for (const piece of rest) {
        const inside: Vec3[][] = [];
        let left: Vec3[][] = [piece];
        for (const poly of near) {
          const kept: Vec3[][] = [];
          for (const g of left) {
            let cut: Vec3[] = g;
            for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, f.view, poly[k]!, poly[(k + 1) % poly.length]!)[0];
            if (cut.length < 3 || size(cut) < 1e-7 || Math.abs(areaOf(cut.map((v) => seen(v, f.view)))) < 1e-8) { kept.push(g); continue; }
            inside.push(cut);
            let h: Vec3[] = g;
            for (let k = 0; k < poly.length && h.length > 2; k++) {
              const parts = split(h, f.view, poly[k]!, poly[(k + 1) % poly.length]!);
              if (parts[1].length > 2 && size(parts[1]) > 1e-7) kept.push(parts[1]);
              h = parts[0];
            }
          }
          left = kept;
        }
        if (!inside.length) { next.push(piece); continue; }
        const gone = inside.reduce((sum, g) => sum + size(g), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece);
        else { for (const g of joined(inside, n)) put(f.mat, g); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put(base, piece);
  }
  for (const [mat, pts] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < pts.length; i += 3) {
      const at = (k: number): Vec3 => { const p = pts[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), g = cross(sub(b, a), sub(c, a)), d = (pts[i]![0] + pts[i + 1]![0] + pts[i + 2]![0]) / 3;
      const away: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.5), (a[1] + b[1] + c[1]) / 3 - core(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(g, away) < 0 ? [-g[0], -g[1], -g[2]] : g);
    }
  });
}

/** Places on the mesh's flat facets: the outermost one a view sees at p, `proud` off it, on side s (front views: s 1, z either way). */
export function placer(X: At, mesh: readonly Tri3[]): (view: View, p: Pt, s: number, proud: number) => Vec3 {
  return (view, p, s, proud) => {
    const flip = view === "front" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, sd = flip ? -s : s;
    let best: Vec3 = [view === "front" ? 0 : q[0], q[1], 0], n: Vec3 = view === "front" ? [-1, 0, 0] : [0, 0, 1], top = -99;
    for (const t of mesh) {
      const A = seen(t[0], view), B = seen(t[1], view), C = seen(t[2], view), all = areaOf([A, B, C]);
      if (Math.abs(all) < 1e-9) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [t[0][0] * k0 + t[1][0] * k1 + t[2][0] * k2, t[0][1] * k0 + t[1][1] * k1 + t[2][1] * k2, t[0][2] * k0 + t[1][2] * k1 + t[2][2] * k2];
      const h = view === "front" ? -at[0] : at[2];
      if (h <= top) continue;
      top = h;
      best = at;
      const g = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(g[0], g[1], g[2]) * ((view === "front" ? -g[0] : g[2]) < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, sd * (best[2] + n[2] * proud)];
  };
}

const area = (a: Vec3, b: Vec3, c: Vec3): number => { const n = cross(sub(b, a), sub(c, a)); return Math.hypot(n[0], n[1], n[2]) / 2; };
/** The triangles between rows of points [d, y, z]. */
export function grid(rows: readonly (readonly Vec3[])[]): Tri3[] {
  const out: Tri3[] = [];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i]!.length; j++) {
    const a = rows[i]![j]!, b = rows[i]![j + 1]!, c = rows[i + 1]![j + 1]!, e = rows[i + 1]![j]!;
    if (area(a, b, c) > 1e-7) out.push([a, b, c]);
    if (area(a, c, e) > 1e-7) out.push([a, c, e]);
  }
  return out;
}

/** A sheet between rows of points [d, y, z] on both sides of the car, its faces turned away from a line inside, [d, y] from the first row's to the last's. */
export function sheet(m: MeshBuilder, X: At, mat: string, rows: readonly (readonly Vec3[])[], inside: Vec3): void {
  for (const t of grid(rows)) for (const s of [1, -1]) {
    const p = t.map((q): Vec3 => [X(q[0]), q[1], s * q[2]]), n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!));
    const o: Vec3 = [(p[0]![0] + p[1]![0] + p[2]![0]) / 3 - X(inside[0]), (p[0]![1] + p[1]![1] + p[2]![1]) / 3 - inside[1], (p[0]![2] + p[1]![2] + p[2]![2]) / 3 - s * inside[2]];
    m.facets(mat, p, dot(n, o) < 0 ? [-n[0], -n[1], -n[2]] : n);
  }
}
