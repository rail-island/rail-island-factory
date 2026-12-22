// Paint laid on a curved face (cabNose.ts) as patches of its own grid: a rounded pane or colour
// field drawn over the skin costs only the cells it covers, where a layer in the skin's paint
// refines every row along its whole height. Used by the trams with many rounded panes
// (pccStreamliner.ts, tatraK2.ts).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import { block } from "./vehicleParts.ts";
import type { TramCtx } from "./worldTramKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** A convex polygon cut to where `v` (0 across, 1 up) is above (`up`) or below `at`. */
function cut(poly: Pt[], v: 0 | 1, at: number, up: boolean): Pt[] {
  const inside = (p: Pt): boolean => (up ? p[v] >= at - 1e-9 : p[v] <= at + 1e-9);
  return poly.flatMap((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const k = (at - a[v]) / (b[v] - a[v]);
    return [...(inside(a) ? [a] : []), ...(inside(a) !== inside(b) ? [[a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])] as Pt] : [])];
  });
}

/** A face's column edges in u, both halves. */
function columns(n: CabNose): number[] {
  const [cf, cc, cs, cd] = n.s.cols ?? [8, 4, 1, 2];
  const half = [...Array.from({ length: cf }, (_, i) => (i + 1) / cf), ...Array.from({ length: cc }, (_, i) => 1 + (i + 1) / cc), ...Array.from({ length: cs }, (_, i) => 2 + (i + 1) / cs), ...Array.from({ length: cd }, (_, i) => 3 + (i + 1) / cd)];
  return [...half.map((u) => -u).reverse(), 0, ...half];
}

/**
 * The convex polygon `poly`, [u, y] corners, laid on a face `proud` off its skin: cut along the
 * face's own columns and rows, each piece on its cell's plane, so it follows the skin exactly, and
 * walled down into the skin round its outline (or, without `walls`, paint a few millimetres off it).
 */
export function patch(m: MeshBuilder, n: CabNose, mat: string, poly: readonly Pt[], proud: number, walls = true): void {
  const [us, ys] = [columns(n), n.s.rows];
  const [u0, u1, y0, y1] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[1]))];
  for (let i = 0; i + 1 < us.length; i++) {
    const [ua, ub] = [us[i]!, us[i + 1]!];
    if (ub <= u0 + 1e-6 || ua >= u1 - 1e-6) continue;
    const column = cut(cut([...poly], 0, ua, true), 0, ub, false);
    for (let j = 0; j + 1 < ys.length; j++) {
      const [ya, yb] = [ys[j]!, ys[j + 1]!];
      if (yb <= y0 + 1e-6 || ya >= y1 - 1e-6 || column.length < 3) continue;
      const cell = cut(cut(column, 1, ya, true), 1, yb, false);
      if (cell.length < 3) continue;
      const corner = ([[ua, ya], [ub, ya], [ua, yb], [ub, yb]] as Pt[]).map(([u, y]): Vec3 => { const [p, q] = [n.at(u, y).p, n.normal(u, y)]; return [p[0] + q[0] * proud, p[1] + q[1] * proud, p[2] + q[2] * proud]; });
      const on = (c: readonly Vec3[], [u, y]: Pt): Vec3 => {
        const [s, t] = [(u - ua) / (ub - ua), (y - ya) / (yb - ya)];
        return [0, 1, 2].map((k) => (c[0]![k]! * (1 - s) + c[1]![k]! * s) * (1 - t) + (c[2]![k]! * (1 - s) + c[3]![k]! * s) * t) as Vec3;
      };
      const pts = cell.map((q) => on(corner, q));
      const tris: Vec3[] = [];
      for (let k = 1; k + 1 < pts.length; k++) {
        const [a, b, c] = [pts[0]!, pts[k]!, pts[k + 1]!];
        const [e, f] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as [Vec3, Vec3];
        if (Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) > 1e-6) tris.push(a, b, c);
      }
      if (!tris.length) continue;
      m.facets(mat, tris, n.normal((ua + ub) / 2, (ya + yb) / 2));
      if (!walls) continue;
      // a wall under each edge of the outline: those off the cell's own borders, or on the polygon's extent
      const foot = ([[ua, ya], [ub, ya], [ua, yb], [ub, yb]] as Pt[]).map(([u, y]): Vec3 => { const [p, q] = [n.at(u, y).p, n.normal(u, y)]; return [p[0] - q[0] * 0.006, p[1] - q[1] * 0.006, p[2] - q[2] * 0.006]; });
      const same = (a: number, b: number, c: number): boolean => Math.abs(a - c) < 1e-6 && Math.abs(b - c) < 1e-6;
      cell.forEach((a, k) => {
        const b = cell[(k + 1) % cell.length]!;
        if (Math.hypot((b[0] - a[0]) * 0.5, b[1] - a[1]) < 2e-3) return;
        const inner = [ua, ub].some((u) => same(a[0], b[0], u) && u > u0 + 1e-6 && u < u1 - 1e-6) || [ya, yb].some((y) => same(a[1], b[1], y) && y > y0 + 1e-6 && y < y1 - 1e-6);
        if (inner) return;
        const [pa, pb, fa, fb] = [on(corner, a), on(corner, b), on(foot, a), on(foot, b)];
        const [e, f] = [[pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], [fa[0] - pa[0], fa[1] - pa[1], fa[2] - pa[2]]] as [Vec3, Vec3];
        const mid = pts.reduce((v, p): Vec3 => [v[0] + p[0] / pts.length, v[1] + p[1] / pts.length, v[2] + p[2] / pts.length], [0, 0, 0] as Vec3);
        const w: Vec3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const sign = w[0] * (pa[0] - mid[0]) + w[1] * (pa[1] - mid[1]) + w[2] * (pa[2] - mid[2]) < 0 ? -1 : 1;
        m.facets(mat, [pa, pb, fb, pa, fb, fa], [w[0] * sign, w[1] * sign, w[2] * sign]);
      });
    }
  }
}

/** A rounded rectangle, `k` steps to a corner: `u` across and `ru` its corners' width there, `y` and `ry` up; one radius a corner, from the lower left round. */
export function rounded(u: readonly [number, number], y: readonly [number, number], ru: number | readonly [number, number, number, number], ry: number | readonly [number, number, number, number], k = 3, grow: readonly [number, number] = [0, 0]): Pt[] {
  const [a, b, c, d] = [u[0] - grow[0], u[1] + grow[0], y[0] - grow[1], y[1] + grow[1]];
  const at = (r: number | readonly number[], i: number, g: number): number => (typeof r === "number" ? r : r[i]!) + g;
  return ([[a, c, 1, 1, 180], [b, c, -1, 1, 270], [b, d, -1, -1, 0], [a, d, 1, -1, 90]] as const).flatMap(([x, z, sx, sy, a0], i) => {
    const [rx, rz] = [at(ru, i, grow[0]), at(ry, i, grow[1])];
    return Array.from({ length: k + 1 }, (_, j): Pt => { const t = ((a0 + (90 * j) / k) * Math.PI) / 180; return [x + sx * rx + rx * Math.cos(t), z + sy * rz + rz * Math.sin(t)]; });
  });
}

/** `poly`, given in [lat, y] on the face, in the face's own u. */
export const toU = (n: CabNose, poly: readonly Pt[]): Pt[] => poly.map(([lat, y]): Pt => [n.uAt(lat, y), y]);

/** A circle's corners, for a plate on a face. */
export const disc = (r: number, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);

/** Lettering on a face, centred at lat `at`, its foot at y, `h` tall, `proud` off the skin (over a patch, more than the patch); `both` gives the strokes their backs, for a sign seen along the curve. */
export function letter(m: MeshBuilder, n: CabNose, mat: string, text: string, at: number, y: number, h: number, proud = 0.003, both = false): void {
  const [w, gap] = [h * 0.6, h * 0.18];
  const strokes = strokeText(text, at - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.18);
  n.decal(mat, strokes, proud);
  if (both) m.facets(mat, strokes.map(([lat, yy]): Vec3 => { const u = n.uAt(lat, yy); const [p, q] = [n.at(u, yy).p, n.normal(u, yy)]; return [p[0] + q[0] * proud, p[1] + q[1] * proud, p[2] + q[2] * proud]; }), [-n.s.e, 0, 0]);
}

/**
 * A bar wrapped round a face from u -`end` to `end`: its profile [y, proud of the skin], from its
 * foot up, the first and last points inside the skin; it thins toward
 * the sides, and its ends are closed.
 */
export function rail(m: MeshBuilder, n: CabNose, mat: string, profile: readonly Pt[], end: number): void {
  const ym = (profile[0]![0] + profile[profile.length - 1]![0]) / 2;
  const us = [-end, ...columns(n).filter((u) => Math.abs(u) < end - 1e-6), end];
  const at = (u: number, [y, proud]: Pt): Vec3 => {
    const [p, q] = [n.at(u, ym).p, n.normal(u, ym)];
    const k = proud * Math.max(0.45, Math.min(1, 1.55 - Math.abs(u) * 0.55)) / Math.hypot(q[0], q[2]);
    return [p[0] + q[0] * k, y, p[2] + q[2] * k];
  };
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < profile.length; j++) {
    const [p, r] = [profile[j]!, profile[j + 1]!];
    const [a, b, c, d] = [at(us[i]!, p), at(us[i + 1]!, p), at(us[i + 1]!, r), at(us[i]!, r)];
    const [out, dy, dp] = [n.normal((us[i]! + us[i + 1]!) / 2, ym), r[0] - p[0], r[1] - p[1]];
    const k = Math.hypot(dy, dp);
    m.facets(mat, [a, b, c, a, c, d], [(out[0] * dy) / k, -dp / k, (out[2] * dy) / k]);
  }
  for (const u of [us[0]!, us[us.length - 1]!]) {
    const e = profile.map((p) => at(u, p));
    m.facets(mat, e.slice(2).flatMap((p, j) => [e[0]!, e[j + 1]!, p]), [-n.s.e, 0, 0]);
  }
}

/** Wipers from foot to tip, [lat, y], standing just off the screen. */
export function wipers(m: MeshBuilder, n: CabNose, arms: ReadonlyArray<readonly [Pt, Pt]>): void {
  const off = (q: Pt): Vec3 => {
    const [u, y] = toU(n, [q])[0]!;
    const [p, w] = [n.at(u, y).p, n.normal(u, y)];
    return [p[0] + w[0] * 0.03, p[1] + w[1] * 0.03, p[2] + w[2] * 0.03];
  };
  m.scope("wipers", () => { for (const [a, b] of arms) m.rod("black", off(a), off(b), 0.012, 4); });
}

/** A sill along the foot of every door on the right, closing the joint under the leaves. */
export function doorSills({ m, X, s }: TramCtx): void {
  const [y, hw] = [s.doorSill!, s.width / 2];
  m.scope("door sills", () => { for (const [a, b] of s.doors) block(m, "underframe", X(b), X(a), y - 0.03, y + 0.09, hw - 0.07, hw - 0.03); });
}
