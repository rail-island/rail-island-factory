// Shared parts of the max level of detail (docs/models/max-detail.md): the close-up
// models above full detail. A builder that can shade curved surfaces smoothly, and the
// shapes the 15,000-triangle models cannot afford: turned parts, bent tubes, real coil
// springs, bevelled plates and frames, and walls with openings.
//
// Only max models import this file, so no other design's JS model carries it.

import { MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Surface } from "./cd163.ts";
import { triangulate } from "./cdLogo.ts";

type UV = [number, number];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A builder whose curved parts carry averaged normals, so a cylinder of 16 sides reads round. */
export class MaxBuilder extends MeshBuilder {
  /**
   * Draws `fn`, then shades what it drew smoothly: at every corner the normals of the
   * triangles meeting there (same material, same part) whose faces turn less than
   * `degrees` from this one's are averaged, weighted by area. Sharper edges stay sharp.
   */
  smooth(degrees: number, fn: () => void): void {
    const from = new Map([...this.groups].map(([mat, g]) => [mat, g.part.length]));
    fn();
    const limit = Math.cos((degrees * Math.PI) / 180);
    for (const [mat, g] of this.groups) {
      const start = from.get(mat) ?? 0;
      const faces = g.part.length - start;
      if (!faces) continue;
      const normals: Vec3[] = [];
      const areas: number[] = [];
      const at = new Map<string, number[]>();
      const keys: string[] = [];
      for (let t = 0; t < faces; t++) {
        const o = (start + t) * 9;
        const p = (k: number): Vec3 => [g.pos[o + k * 3]!, g.pos[o + k * 3 + 1]!, g.pos[o + k * 3 + 2]!];
        const [a, b, c] = [p(0), p(1), p(2)];
        const n = cross(sub(b, a), sub(c, a));
        areas.push(Math.hypot(n[0], n[1], n[2]));
        normals.push(unit(n));
        for (const q of [a, b, c]) {
          const key = `${g.part[start + t]}:${q.map((v) => Math.round(v * 1e5)).join(",")}`;
          keys.push(key);
          const list = at.get(key);
          if (list) list.push(t);
          else at.set(key, [t]);
        }
      }
      for (let t = 0; t < faces; t++) for (let k = 0; k < 3; k++) {
        let sum: Vec3 = [0, 0, 0];
        for (const u of at.get(keys[t * 3 + k]!)!) if (dot(normals[t]!, normals[u]!) >= limit) sum = add(sum, normals[u]!, areas[u]!);
        const n = unit(sum);
        for (let i = 0; i < 3; i++) g.nrm[(start + t) * 9 + k * 3 + i] = n[i]!;
      }
    }
  }

  /** The quad a-b-c-d wound to face along `n`. */
  face(mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
    for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) {
      const area = cross(sub(q, p), sub(r, p));
      if (dot(area, area) < 1e-14) continue; // a quad that closes to a point, at a turned part's centre
      if (dot(cross(sub(q, p), sub(r, p)), n) >= 0) this.tri(mat, p, q, r);
      else this.tri(mat, p, r, q);
    }
  }
}

/** How many sides a round part of radius r is worth, `n` at most: a thin rod does with few. */
const sides = (n: number, r: number): number => Math.min(n, Math.round(5 + r * 75));

/** Two unit vectors square to `d` and to each other; for an axis in the x-y plane the first is +Z. */
function basis(d: Vec3): [Vec3, Vec3] {
  const ref: Vec3 = Math.abs(d[2]) > 0.999 ? [1, 0, 0] : [0, 0, 1];
  const u = unit(add(ref, d, -dot(ref, d)));
  return [u, cross(d, u)];
}

/**
 * A turned part about the axis from `o` along `axis`: `profile` is [distance along the axis, radius]
 * and is walked with the outside on its left as the distance grows, so a profile that
 * comes back draws the inside of a bowl or ring. Edges sharper than `crease` degrees stay sharp.
 */
export function lathe(m: MaxBuilder, mat: string, o: Vec3, axis: Vec3, profile: ReadonlyArray<readonly [number, number]>, n: number, crease = 35): void {
  n = sides(n, Math.max(...profile.map((p) => p[1])));
  const d = unit(axis);
  const [u, v] = basis(d);
  const dirs = Array.from({ length: n }, (_, i): Vec3 => {
    const a = (i / n) * Math.PI * 2;
    return [0, 1, 2].map((k) => Math.cos(a) * u[k]! + Math.sin(a) * v[k]!) as Vec3;
  });
  const P = ([t, r]: readonly [number, number], i: number): Vec3 => add(add(o, d, t), dirs[i % n]!, r);
  m.smooth(crease, () => {
    for (let s = 1; s < profile.length; s++) {
      const [p, q] = [profile[s - 1]!, profile[s]!];
      for (let i = 0; i < n; i++) {
        const mid = unit(add(dirs[i]!, dirs[(i + 1) % n]!));
        const out = add([mid[0] * (q[0] - p[0]), mid[1] * (q[0] - p[0]), mid[2] * (q[0] - p[0])], d, p[1] - q[1]);
        m.face(mat, P(p, i), P(p, i + 1), P(q, i + 1), P(q, i), out);
      }
    }
  });
}

/** A plain cylinder; one over 4 cm in radius with a small bevel at both ends. */
export function drum(m: MaxBuilder, mat: string, a: Vec3, b: Vec3, r: number, n: number, bevel = 0): void {
  const l = Math.hypot(...sub(b, a));
  const e = r < 0.04 ? 0 : Math.min(bevel, l / 3, r / 2);
  lathe(m, mat, a, sub(b, a), e > 0 ? [[0, 0], [0, r - e], [e, r], [l - e, r], [l, r - e], [l, 0]] : [[0, 0], [0, r], [l, r], [l, 0]], n);
}

/** A Catmull-Rom curve through `pts`, `steps` pieces between two of them. */
export function curve(pts: readonly Vec3[], steps: number): Vec3[] {
  const out: Vec3[] = [];
  const at = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))]!;
  for (let i = 0; i + 1 < pts.length; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3)) as Vec3);
  }
  return [...out, pts[pts.length - 1]!];
}

/** A round tube of radius r along `pts`, its section carried along without twisting, its ends closed. */
export function pipe(m: MaxBuilder, mat: string, pts: readonly Vec3[], r: number, n: number, crease = 50): void {
  n = sides(n, r);
  const dirs = pts.map((_, i) => unit(sub(pts[Math.min(i + 1, pts.length - 1)]!, pts[Math.max(i - 1, 0)]!)));
  let [u] = basis(dirs[0]!);
  const rings = pts.map((p, i) => {
    const d = dirs[i]!;
    u = unit(add(u, d, -dot(u, d)));
    const v = cross(d, u);
    return Array.from({ length: n }, (_, k): Vec3 => {
      const a = (k / n) * Math.PI * 2;
      return add(add(p, u, Math.cos(a) * r), v, Math.sin(a) * r);
    });
  });
  m.smooth(crease, () => {
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const [a, b, c, d] = [rings[i - 1]![k]!, rings[i - 1]![j]!, rings[i]![j]!, rings[i]![k]!];
      m.face(mat, a, b, c, d, sub(add(a, b), add(pts[i - 1]!, pts[i - 1]!)));
    }
    for (const [ring, d] of [[rings[0]!, dirs[0]!.map((x) => -x) as Vec3], [rings[rings.length - 1]!, dirs[dirs.length - 1]!]] as const)
      for (let k = 1; k + 1 < n; k++) m.facets(mat, [ring[0]!, ring[k]!, ring[k + 1]!], d);
  });
}

/** A coil spring standing about (x, z) from y0 to y1: a wire of radius `wire` wound `turns` times at radius r. */
export function spring(m: MaxBuilder, mat: string, x: number, z: number, y0: number, y1: number, r: number, wire: number, turns: number, per: number, n: number): void {
  const steps = Math.round(turns * per);
  pipe(m, mat, Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const a = (i / per) * Math.PI * 2;
    return [x + r * Math.cos(a), y0 + wire + ((y1 - y0 - 2 * wire) * i) / steps, z + r * Math.sin(a)];
  }), wire, n);
}

/** The surface `f` moved `d` out along its normal; `turned` faces the other way (a room's lining). */
export function lift(f: Surface, d: number, turned = false): Surface {
  return { at: (u, v, h) => f.at(u, v, d + (turned ? -h : h)), n: turned ? [-f.n[0], -f.n[1], -f.n[2]] : f.n };
}

/** A convex plate on `f` from d0 to d1, its front edge bevelled to the inner outline; without a back. */
export function plate(m: MaxBuilder, mat: string, f: Surface, outer: readonly UV[], inner: readonly UV[], d0: number, d1: number, bevel: number): void {
  const [cu, cv] = [0, 1].map((k) => outer.reduce((t, p) => t + p[k]!, 0) / outer.length) as [number, number];
  const n = outer.length;
  m.smooth(30, () => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [a, b] = [outer[i]!, outer[j]!];
      const side = sub(f.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), f.at(cu, cv, 0));
      if (d1 - bevel > d0 + 1e-6) m.face(mat, f.at(...a, d0), f.at(...b, d0), f.at(...b, d1 - bevel), f.at(...a, d1 - bevel), side);
      m.face(mat, f.at(...a, d1 - bevel), f.at(...b, d1 - bevel), f.at(...inner[j]!, d1), f.at(...inner[i]!, d1), f.n);
    }
    m.facets(mat, inner.slice(1, -1).flatMap((p, i) => [f.at(...inner[0]!, d1), f.at(...p, d1), f.at(...inner[i + 2]!, d1)]), f.n);
  });
}

/** A frame on `f` between two outlines of equal length, from d0 to d1 at its crest: outer flank, face, inner flank. */
export function frame(m: MaxBuilder, mat: string, f: Surface, outer: readonly UV[], inner: readonly UV[], d0: number, d1: number, bevel = 0.3): void {
  const mix = (a: UV, b: UV, t: number): UV => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const n = outer.length;
  m.smooth(40, () => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [oa, ob, ia, ib] = [outer[i]!, outer[j]!, inner[i]!, inner[j]!];
      const out = sub(f.at(...oa, 0), f.at(...ia, 0));
      const [pa, pb, qa, qb] = [mix(oa, ia, bevel), mix(ob, ib, bevel), mix(oa, ia, 1 - bevel), mix(ob, ib, 1 - bevel)];
      m.face(mat, f.at(...oa, d0), f.at(...ob, d0), f.at(...pb, d1), f.at(...pa, d1), add(out, f.n, 0.01));
      m.face(mat, f.at(...pa, d1), f.at(...pb, d1), f.at(...qb, d1), f.at(...qa, d1), f.n);
      m.face(mat, f.at(...qa, d1), f.at(...qb, d1), f.at(...ib, d0), f.at(...ia, d0), add([-out[0], -out[1], -out[2]], f.n, 0.01));
    }
  });
}

/** A convex outline filled flat on `f`, d off it. */
export function pane(m: MaxBuilder, mat: string, f: Surface, ring: readonly UV[], d: number): void {
  m.facets(mat, ring.slice(1, -1).flatMap((p, i) => [f.at(...ring[0]!, d), f.at(...p, d), f.at(...ring[i + 2]!, d)]), f.n);
}

/** A cut along a wall: a fixed u, or one that leans with the height v. */
export type Cut = number | ((v: number) => number);

/**
 * A wall on `f` cut into the cells of the columns `us` and the rows `vs`: `mat(column, v)` names a
 * cell's material at its middle height, or null for an opening.
 */
export function wall(m: MaxBuilder, f: Surface, us: readonly Cut[], vs: readonly number[], mat: (column: number, v: number) => string | null): void {
  const u = (c: Cut, v: number): number => (typeof c === "number" ? c : c(v));
  for (let i = 1; i < us.length; i++) for (let k = 1; k < vs.length; k++) {
    const [v0, v1] = [vs[k - 1]!, vs[k]!];
    const name = mat(i - 1, (v0 + v1) / 2);
    if (name) m.face(name, f.at(u(us[i - 1]!, v0), v0, 0), f.at(u(us[i]!, v0), v0, 0), f.at(u(us[i]!, v1), v1, 0), f.at(u(us[i - 1]!, v1), v1, 0), f.n);
  }
}

/** The box let into `f` behind an opening u0..u1 x v0..v1: its four walls and, unless `open`, its back, `depth` in. */
export function recess(m: MaxBuilder, mat: string, f: Surface, u0: number, u1: number, v0: number, v1: number, depth: number, open = false): void {
  const c = f.at((u0 + u1) / 2, (v0 + v1) / 2, 0);
  const ring: UV[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4]!;
    m.face(mat, f.at(...a, 0), f.at(...b, 0), f.at(...b, -depth), f.at(...a, -depth), sub(c, f.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)));
  });
  if (!open) pane(m, mat, f, ring, -depth);
}

/** A hexagon bolt head at (u, v) on `f`, d off it. */
export function bolt(m: MaxBuilder, mat: string, f: Surface, u: number, v: number, r = 0.012, d = 0): void {
  const o = f.at(u, v, d);
  lathe(m, mat, o, f.n, [[0, r], [r * 0.75, r], [r * 0.75, 0]], 6, 10);
}

/** The triangles (indices into `ring`) of a simple outline, whichever way round it runs. */
export function tess(ring: readonly UV[]): number[] {
  const area = ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]!; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  return area >= 0 ? triangulate(ring) : triangulate([...ring].reverse()).map((i) => ring.length - 1 - i);
}

/** A flat shape of any outline, `tris` its triangulation (indices), extruded between two placements of its points. */
export function cutout(m: MaxBuilder, mat: string, ring: readonly UV[], tris: readonly number[], place: (p: UV, side: 0 | 1) => Vec3): void {
  const area = ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]!; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  const depth = sub(place(ring[0]!, 1), place(ring[0]!, 0));
  for (const side of [0, 1] as const) {
    const n: Vec3 = side ? depth : [-depth[0], -depth[1], -depth[2]];
    m.facets(mat, tris.map((i) => place(ring[i]!, side)), n);
  }
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    // the outline's outward side: to the right of its walk when it runs counter-clockwise
    const k = area > 0 ? 1 : -1;
    const mid: UV = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const out = sub(place([mid[0] + k * (b[1] - a[1]), mid[1] - k * (b[0] - a[0])], 0), place(mid, 0));
    m.face(mat, place(a, 0), place(b, 0), place(b, 1), place(a, 1), out);
  });
}

/** A rounded rectangle, `seg` pieces a corner. */
export function round(u0: number, u1: number, v0: number, v1: number, r: number, seg = 5): UV[] {
  const out: UV[] = [];
  for (const [cu, cv, a0] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2], [u1 - r, v0 + r, 3]] as const)
    for (let i = 0; i <= seg; i++) {
      const a = ((a0 + i / seg) * Math.PI) / 2;
      out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]);
    }
  return out;
}

/** A regular outline about (cu, cv), counter-clockwise. */
export function circle(n: number, r: number, cu = 0, cv = 0): UV[] {
  return Array.from({ length: n }, (_, i): UV => [cu + r * Math.cos((i / n) * Math.PI * 2), cv + r * Math.sin((i / n) * Math.PI * 2)]);
}

/** A box with its long edges bevelled by b, between two corners. */
export function bar3(m: MaxBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, b = 0): void {
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (z1 < z0) [z0, z1] = [z1, z0];
  const oct = (p0: number, p1: number, q0: number, q1: number): Ring => b <= 0 ? [[p0, q0], [p1, q0], [p1, q1], [p0, q1]]
    : [[p0 + b, q0], [p1 - b, q0], [p1, q0 + b], [p1, q1 - b], [p1 - b, q1], [p0 + b, q1], [p0, q1 - b], [p0, q0 + b]];
  if (x1 - x0 >= z1 - z0) { const s = oct(z0, z1, y0, y1); m.sweep(mat, "x", s, x0, s, x1); }
  else { const s = oct(x0, x1, y0, y1); m.sweep(mat, "z", s, z0, s, z1); }
}

export { add, sub, unit };
export type { UV };
