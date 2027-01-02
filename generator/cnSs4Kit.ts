// Small drawing helpers of the SS4 (cnSs4Body.ts, cnSs4Roof.ts, cnSs4Gear.ts): flat outlines, rings and bosses
// laid on a surface through a Place, bent pipes, drums, springs, and painted strokes.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Place } from "./czElectricKit.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
/** One painted character: polylines in a unit square. */
export type Glyph = ReadonlyArray<ReadonlyArray<readonly [number, number]>>;

const area = (p: Ring): number => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]!; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Counter-clockwise. */
export const ccw = (p: Ring): Ring => (area(p) < 0 ? [...p].reverse() : p);

export function fan(m: MeshBuilder, mat: string, p: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < p.length; i++) pts.push(p[0]!, p[i]!, p[i + 1]!);
  m.facets(mat, pts, n);
}

/** The quads between two polylines of equal length. */
export function strip(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i < a.length; i++) pts.push(a[i - 1]!, a[i]!, b[i]!, a[i - 1]!, b[i]!, b[i - 1]!);
  m.facets(mat, pts, n);
}

/** The band of triangles between two polylines running the same way along z. */
export function zip(m: MeshBuilder, mat: string, a: readonly Vec3[], b: readonly Vec3[], n: Vec3): void {
  let i = 0, j = 0;
  const pts: Vec3[] = [];
  while (i + 1 < a.length || j + 1 < b.length) {
    if (j + 1 >= b.length || (i + 1 < a.length && a[i + 1]![2] <= b[j + 1]![2])) { pts.push(a[i]!, a[i + 1]!, b[j]!); i++; }
    else { pts.push(a[i]!, b[j + 1]!, b[j]!); j++; }
  }
  m.facets(mat, pts, n);
}

export const inset = (p: Ring, by: number): Ring => {
  const q = ccw(p);
  return q.map((_, i): [number, number] => {
    const a = q[(i + q.length - 1) % q.length]!, b = q[i]!, c = q[(i + 1) % q.length]!;
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ax = -(b[1] - a[1]) / la, ay = (b[0] - a[0]) / la, bx = -(c[1] - b[1]) / lb, by2 = (c[0] - b[0]) / lb;
    const k = by / (1 + ax * bx + ay * by2);
    return [b[0] + (ax + bx) * k, b[1] + (ay + by2) * k];
  });
};

/** A flat ring between two outlines of equal length: its face `d1` off the surface, its outer walls down to d0, with `lip` its inner ones. */
export function ringOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, outer: Ring, inner: Ring, d0: number, d1: number, walls = true, lip = false): void {
  const k = outer.length;
  const face: Vec3[] = [];
  const cu = outer.reduce((t, p) => t + p[0], 0) / k, cv = outer.reduce((t, p) => t + p[1], 0) / k;
  const mid = at(cu, cv, 0);
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k;
    const a = at(outer[i]![0], outer[i]![1], d1), b = at(outer[j]![0], outer[j]![1], d1), c = at(inner[j]![0], inner[j]![1], d1), d = at(inner[i]![0], inner[i]![1], d1);
    face.push(a, b, c, a, c, d);
    if (!walls) continue;
    const a0 = at(outer[i]![0], outer[i]![1], d0), b0 = at(outer[j]![0], outer[j]![1], d0);
    const away: Vec3 = [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], (a[2] + b[2]) / 2 - mid[2]];
    m.facets(mat, [a, b, b0, a, b0, a0], away);
    if (!lip) continue;
    const c0 = at(inner[j]![0], inner[j]![1], d0), e0 = at(inner[i]![0], inner[i]![1], d0);
    m.facets(mat, [d, c, c0, d, c0, e0], [-away[0], -away[1], -away[2]]);
  }
  m.facets(mat, face, n);
}

/** A flat convex outline `d` off a surface. */
export function patch(m: MeshBuilder, mat: string, at: Place, n: Vec3, poly: Ring, d: number): void {
  fan(m, mat, poly.map(([u, v]) => at(u, v, d)), n);
}

/** A flat outline standing off a surface from d0 to d1, its walls closed. */
export function plateOn(m: MeshBuilder, mat: string, at: Place, n: Vec3, poly: Ring, d0: number, d1: number): void {
  const k = poly.length, cu = poly.reduce((t, p) => t + p[0], 0) / k, cv = poly.reduce((t, p) => t + p[1], 0) / k;
  const mid = at(cu, cv, 0);
  for (let i = 0; i < k; i++) {
    const p = poly[i]!, q = poly[(i + 1) % k]!;
    const a = at(p[0], p[1], d1), b = at(q[0], q[1], d1), b0 = at(q[0], q[1], d0), a0 = at(p[0], p[1], d0);
    m.facets(mat, [a, b, b0, a, b0, a0], [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], (a[2] + b[2]) / 2 - mid[2]]);
  }
  patch(m, mat, at, n, poly, d1);
}

/** A disc standing off a surface from d0 to d1. */
export function boss(m: MeshBuilder, mat: string, at: Place, n: Vec3, u: number, v: number, r: number, d0: number, d1: number, sides = 10): void {
  plateOn(m, mat, at, n, ngon(sides, r, Math.PI / sides, u, v), d0, d1);
}

/** A framed pane: a rim standing off the skin with the glass sunk in it behind a dark seal, or flush when `seal` is 0. */
export function pane(m: MeshBuilder, rimMat: string, at: Place, n: Vec3, outline: Ring, rim: number, seal: number): void {
  const o = ccw(outline), i = inset(o, rim), deep = seal > 0;
  m.scope("rim", () => ringOn(m, rimMat, at, n, o, i, -0.01, 0.018, true, deep));
  if (deep) m.scope("seal", () => ringOn(m, "rubber", at, n, i, inset(i, seal), 0, 0.01, false));
  m.scope("pane", () => patch(m, "glass", at, n, deep ? inset(i, seal) : i, deep ? 0.01 : 0.018));
}

/** A bent round bar through `pts`, its bends mitred, its ends closed. */
export function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 6): void {
  const unit = (a: Vec3, b: Vec3): Vec3 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
  };
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const O: Vec3 = [0, 0, 0];
  const d0 = unit(pts[0]!, pts[1]!);
  const side0 = unit(O, cross(d0, Math.abs(d0[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const up0 = cross(side0, d0);
  let ring: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 2 * Math.PI, c = Math.cos(a) * r, e = Math.sin(a) * r;
    ring.push([pts[0]![0] + side0[0] * c + up0[0] * e, pts[0]![1] + side0[1] * c + up0[1] * e, pts[0]![2] + side0[2] * c + up0[2] * e]);
  }
  fan(m, mat, ring, [-d0[0], -d0[1], -d0[2]]);
  for (let k = 1; k < pts.length; k++) {
    // carry the ring along the bar to the plane that halves the bend
    const d = unit(pts[k - 1]!, pts[k]!);
    const next = k + 1 < pts.length ? unit(pts[k]!, pts[k + 1]!) : d;
    const plane: Vec3 = [d[0] + next[0], d[1] + next[1], d[2] + next[2]];
    const P = pts[k]!;
    const to = ring.map((q): Vec3 => {
      const t = dot([P[0] - q[0], P[1] - q[1], P[2] - q[2]], plane) / dot(d, plane);
      return [q[0] + d[0] * t, q[1] + d[1] * t, q[2] + d[2] * t];
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ring[i]!, b = ring[j]!, c = to[j]!, e = to[i]!;
      const t = dot([a[0] - P[0], a[1] - P[1], a[2] - P[2]], d), u = dot([b[0] - P[0], b[1] - P[1], b[2] - P[2]], d);
      const out: Vec3 = [a[0] + b[0] - 2 * P[0] - d[0] * (t + u), a[1] + b[1] - 2 * P[1] - d[1] * (t + u), a[2] + b[2] - 2 * P[2] - d[2] * (t + u)];
      m.facets(mat, [a, b, c, a, c, e], out);
    }
    ring = to;
    if (k === pts.length - 1) fan(m, mat, ring, d);
  }
}

/** A drum standing out on side `s` from z0 to z1, open at the back, where something carries it. */
export function drum(m: MeshBuilder, mat: string, x: number, y: number, r: number, n: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  const face: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const a = q[i]!, b = q[(i + 1) % n]!;
    m.facets(mat, [[a[0], a[1], s * z0], [b[0], b[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z1]], [(a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y, 0]);
    if (i > 0 && i < n - 1) face.push([q[0]![0], q[0]![1], s * z1], [a[0], a[1], s * z1], [b[0], b[1], s * z1]);
  }
  m.facets(mat, face, [0, 0, s]);
}

/** A coil spring as it reads between the frame's parts: rims swelling out, dark where the turns part. */
export function spring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const p = (y1 - y0) / turns;
  const a = ngon(5, r, 0, x, z), b = ngon(5, r * 0.72, 0, x, z);
  for (let i = 0; i < turns; i++) {
    m.loft("springDark", b, y0 + p * i, a, y0 + p * (i + 0.45), false);
    m.loft("spring", a, y0 + p * (i + 0.45), b, y0 + p * (i + 1), false);
  }
}

/** Painted characters side by side from u0 (toward -u when `flip`), each `w` by `h`, `pitch` apart, strokes `t` wide. */
export function glyphs(m: MeshBuilder, mat: string, at: Place, n: Vec3, text: readonly Glyph[], u0: number, v0: number, w: number, h: number, pitch: number, t: number, flip: boolean, d: number): void {
  const f = flip ? -1 : 1;
  const pts: Vec3[] = [];
  for (let k = 0; k < text.length; k++)
    for (const line of text[k]!)
      for (let j = 1; j < line.length; j++) {
        const ax = u0 + f * (k * pitch + line[j - 1]![0] * w), ay = v0 + line[j - 1]![1] * h;
        const bx = u0 + f * (k * pitch + line[j]![0] * w), by = v0 + line[j]![1] * h;
        const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * t / 2, ny = ((bx - ax) / l) * t / 2;
        const p = at(ax + nx, ay + ny, d), q = at(ax - nx, ay - ny, d), r = at(bx - nx, by - ny, d), s = at(bx + nx, by + ny, d);
        pts.push(p, q, r, p, r, s);
      }
  m.facets(mat, pts, n);
}
