// Curved parts of the old wooden cars (animalTrams.ts, the cable car in usFreight.ts): a dash
// bowed in plan with rounded corners that turn back along the platform, lettering and lining laid
// on it, roofs whose ends are bowed in plan and droop, a side panel curved in to the sole bar.
// Metres, +X forward; a plan runs from the car's left (-z) round the front to its right (+z).
// No `node:` imports: it is bundled into the standalone JS models.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";

export type Plan = ReadonlyArray<readonly [number, number]>;
type Uv = [number, number];

/** A dash's plan: its face at `x` in the middle, bowed back by `bow` at the corners, rounded over `r` and turned back along the sides (|z| = hw) to `back`. */
export function dashPlan(o: { x: number; hw: number; bow: number; r: number; back: number; front?: number; corner?: number }): Uv[] {
  const { x, hw, bow, r, back, front = 6, corner = 4 } = o;
  const ze = hw - r;
  const face = (z: number): number => x - bow * (z / hw) ** 2;
  const slope = (2 * bow * ze) / hw ** 2;
  const [xe, xk] = [face(ze), face(ze) - slope * r];
  const half: Uv[] = Array.from({ length: front / 2 }, (_, i): Uv => { const z = (ze * (2 * i)) / front; return [face(z), z]; });
  // the corner: a quadratic curve from the face's own slope to straight back
  for (let i = 0; i <= corner; i++) {
    const t = i / corner, s = 1 - t;
    half.push([s * s * xe + 2 * s * t * xk + t * t * (xk - r), s * s * ze + 2 * s * t * hw + t * t * hw]);
  }
  if (back < xk - r - 1e-6) half.push([back, hw]);
  return [...half.slice(1).reverse().map(([a, z]): Uv => [a, -z]), ...half];
}

/** The outward normals of a plan's segments. */
const normals = (p: Plan): Uv[] => p.slice(1).map((b, i): Uv => {
  const [dx, dz] = [b[0] - p[i]![0], b[1] - p[i]![1]];
  const l = Math.hypot(dx, dz);
  return [dz / l, -dx / l];
});

/** The plan moved `d` outward (inward when negative), its corners mitred. */
export function offsetPlan(p: Plan, d: number): Uv[] {
  const n = normals(p);
  return p.map(([x, z], i): Uv => {
    const a = n[Math.max(0, i - 1)]!, b = n[Math.min(n.length - 1, i)]!;
    const k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });
}

/** A sheet standing on a plan from y0 to y1, `t` thick inward, its face `off` proud of the plan. */
export function wall(m: MeshBuilder, mat: string, plan: Plan, y0: number, y1: number, t: number, off = 0): void {
  const out = offsetPlan(plan, off), inn = offsetPlan(plan, off - t);
  const n = normals(plan);
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, nn: Vec3): void => m.facets(mat, [a, b, c, a, c, d], nn);
  for (let i = 0; i + 1 < plan.length; i++) {
    const [a, b, c, d] = [out[i]!, out[i + 1]!, inn[i + 1]!, inn[i]!];
    const [nx, nz] = n[i]!;
    quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [nx, 0, nz]);
    quad([d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [-nx, 0, -nz]);
    quad([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [0, 1, 0]);
    quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y0, c[1]], [d[0], y0, d[1]], [0, -1, 0]);
  }
  for (const [i, e] of [[0, 0], [plan.length - 1, n.length - 1]] as const) {
    const [a, d] = [out[i]!, inn[i]!];
    const s = i === 0 ? 1 : -1;
    quad([a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [a[0], y1, a[1]], [s * n[e]![1], 0, -s * n[e]![0]]);
  }
}

/** The plan cut to arc lengths s0..s1 from its middle point, positive toward the car's right (+z). */
function cutPlan(plan: Plan, s0: number, s1: number): Uv[] {
  const mid = (plan.length - 1) / 2;
  const at: number[] = [0];
  for (let i = 1; i < plan.length; i++) at.push(at[i - 1]! + Math.hypot(plan[i]![0] - plan[i - 1]![0], plan[i]![1] - plan[i - 1]![1]));
  const a = at.map((s) => s - at[mid]!);
  const point = (s: number): Uv => {
    let i = 0;
    while (i + 2 < a.length && a[i + 1]! < s) i++;
    const k = (s - a[i]!) / (a[i + 1]! - a[i]!);
    return [plan[i]![0] + k * (plan[i + 1]![0] - plan[i]![0]), plan[i]![1] + k * (plan[i + 1]![1] - plan[i]![1])];
  };
  return [point(s0), ...plan.filter((_, i) => a[i]! > s0 + 1e-4 && a[i]! < s1 - 1e-4).map((p): Uv => [p[0], p[1]]), point(s1)];
}

/** Paint on a plan's face, `off` proud: a strip from arc length s0 to s1 between y0 and y1. */
export function strip(m: MeshBuilder, mat: string, plan: Plan, s0: number, s1: number, y0: number, y1: number, off = 0.004): void {
  const p = cutPlan(offsetPlan(plan, off), s0, s1);
  normals(p).forEach(([nx, nz], i) => {
    const [a, b] = [p[i]!, p[i + 1]!];
    m.facets(mat, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [nx, 0, nz]);
  });
}

/** A frame of lining `w` wide on a plan's face, its corners cut in by `notch`. */
export function liningOn(m: MeshBuilder, mat: string, plan: Plan, s0: number, s1: number, y0: number, y1: number, w: number, notch = 0, off = 0.004): void {
  const n = notch;
  for (const [a, b] of [[y0, y0 + w], [y1 - w, y1]] as const) strip(m, mat, plan, s0 + n, s1 - n, a, b, off);
  for (const [a, b] of [[s0, s0 + w], [s1 - w, s1]] as const) strip(m, mat, plan, a, b, y0 + n + (n ? 0 : w), y1 - n - (n ? 0 : w), off);
  if (n) for (const e of [0, 1]) for (const f of [0, 1]) {
    const y = f ? y1 - n - w : y0 + n;
    // the step round each corner: a short bar across and one up
    strip(m, mat, plan, e ? s1 - n - w : s0, e ? s1 : s0 + n + w, y, y + w, off + 0.001);
    strip(m, mat, plan, e ? s1 - n - w : s0 + n, e ? s1 - n : s0 + n + w, f ? y + w : y0 + w, f ? y1 - w : y, off + 0.001);
  }
}

/** The part of a convex polygon whose u is above (`up`) or below `at`. */
const cutU = (poly: readonly Uv[], at: number, up: boolean): Uv[] => poly.flatMap((a, i): Uv[] => {
  const b = poly[(i + 1) % poly.length]!;
  const inside = (p: Uv): boolean => (up ? p[0] >= at - 1e-9 : p[0] <= at + 1e-9);
  const k = (at - a[0]) / (b[0] - a[0]);
  return [...(inside(a) ? [a] : []), ...(inside(a) !== inside(b) ? [[at, a[1] + k * (b[1] - a[1])] as Uv] : [])];
});

/** Triangles [u, v] laid on a plan's face, u toward the reader's right from the middle (the car's left), v up; cut at the plan's bends. */
export function onPlan(m: MeshBuilder, mat: string, plan: Plan, tris: readonly Uv[], off: number): void {
  const p = offsetPlan(plan, off);
  const at: number[] = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  // each point's u: falling from the car's left to its right
  const u = at.map((s) => at[(p.length - 1) / 2]! - s);
  const n = normals(p);
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const tri = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    const [lo, hi] = [Math.min(...tri.map((q) => q[0])), Math.max(...tri.map((q) => q[0]))];
    for (let k = 0; k + 1 < p.length; k++) {
      if (hi <= u[k + 1]! + 1e-6 || lo >= u[k]! - 1e-6) continue;
      const cell = cutU(cutU(tri, u[k]!, false), u[k + 1]!, true);
      const put = ([a, v]: Uv): Vec3 => {
        const f = (u[k]! - a) / (u[k]! - u[k + 1]!);
        return [p[k]![0] + f * (p[k + 1]![0] - p[k]![0]), v, p[k]![1] + f * (p[k + 1]![1] - p[k]![1])];
      };
      for (let j = 1; j + 1 < cell.length; j++) {
        const [a, b, c] = [cell[0]!, cell[j]!, cell[j + 1]!];
        if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-9) continue;
        m.facets(mat, [put(a), put(b), put(c)], [n[k]![0], 0, n[k]![1]]);
      }
    }
  }
}

/** A word's strokes `h` high from y, centred at u. */
export function word(text: string, u: number, y: number, h: number, style: LetterStyle = {}): Uv[] {
  return letters(text, u - wordWidth(text, h, style) / 2, y, h, false, style);
}

/** A word round a circle about (u, y), its letters' feet on radius r, centred on the angle `at` (radians from the top, clockwise). */
export function arcWord(text: string, u: number, y: number, r: number, h: number, at = 0, style: LetterStyle = {}): Uv[] {
  const gap = (style.gap ?? 0.16) * h;
  const w = [...text].map((c) => wordWidth(c, h, style));
  let s = -(w.reduce((a, b) => a + b, 0) + gap * (w.length - 1)) / 2;
  return [...text].flatMap((c, i) => {
    const a = at + (s + w[i]! / 2) / r;
    s += w[i]! + gap;
    const [cs, sn] = [Math.cos(a), Math.sin(a)];
    return word(c, 0, 0, h, style).map(([p, q]): Uv => [u + p * cs + (r + q) * sn, y - p * sn + (r + q) * cs]);
  });
}

/** A disc's triangles about (u, y), or a ring's when `inner` is given. */
export function discTris(u: number, y: number, r: number, n = 16, inner = 0): Uv[] {
  const at = (i: number, q: number): Uv => [u + q * Math.sin((2 * Math.PI * i) / n), y + q * Math.cos((2 * Math.PI * i) / n)];
  return Array.from({ length: n }, (_, i) => (inner
    ? [at(i, r), at(i + 1, r), at(i + 1, inner), at(i, r), at(i + 1, inner), at(i, inner)]
    : [at(i, r), at(i + 1, r), [u, y] as Uv])).flat();
}

/** One cross section of a roof: where it crosses the middle, how far its edges lie back of that (toward `dir`), its eave and its rise. */
export interface RoofStation { x: number; bow?: number; eave: number; rise: number }

/**
 * A roof sheet through `stations` from the rear to the front, hw half wide and `t` thick: arched
 * across, its ends bowed in plan (|z|/hw to the power `pow`), its underside in `under`.
 */
export function roofShell(m: MeshBuilder, mat: string, under: string, stations: readonly RoofStation[], hw: number, t: number, n = 10, pow = 4): void {
  const ks = Array.from({ length: n + 1 }, (_, i) => -Math.cos((Math.PI * i) / n));
  const zs = ks.map((k, i) => hw * (0.6 * ((2 * i) / n - 1) + 0.4 * k));
  const at = (s: RoofStation, z: number, up: number): Vec3 => [s.x - (s.bow ?? 0) * Math.abs(z / hw) ** pow, s.eave + s.rise * (1 - (z / hw) ** 2) + up, z];
  const quad = (mt: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, nn: Vec3): void => m.facets(mt, [a, b, c, a, c, d], nn);
  for (let k = 0; k + 1 < stations.length; k++) {
    const [p, q] = [stations[k]!, stations[k + 1]!];
    for (let i = 0; i < n; i++) {
      const [za, zb] = [zs[i]!, zs[i + 1]!];
      quad(mat, at(p, za, t), at(q, za, t), at(q, zb, t), at(p, zb, t), [0, 1, 0]);
      quad(under, at(p, za, 0), at(q, za, 0), at(q, zb, 0), at(p, zb, 0), [0, -1, 0]);
    }
    for (const s of [-1, 1]) quad(mat, at(p, s * hw, 0), at(q, s * hw, 0), at(q, s * hw, t), at(p, s * hw, t), [0, 0, s]);
  }
  for (const [s, e] of [[stations[0]!, -1], [stations[stations.length - 1]!, 1]] as const)
    for (let i = 0; i < n; i++) quad(mat, at(s, zs[i]!, 0), at(s, zs[i + 1]!, 0), at(s, zs[i + 1]!, t), at(s, zs[i]!, t), [e, 0, 0]);
}

/** Half profiles [half width, y] from the crown's edge down, joined station by station along x: a deck roof's hooded ends. */
export function hood(m: MeshBuilder, mat: string, e: number, x: number, len: number, cw: number, base: number, h: number, n = 5): void {
  // an ogee in side view: level at the deck, falling to the roof
  const ring = (k: number): Array<[number, number]> => {
    const y = base + h * (0.5 + 0.5 * Math.cos(Math.PI * k)) + 0.012;
    const c = Math.min(0.06, (y - base) * 0.6), w = cw * (1 - 0.12 * k * k);
    return [[-w, base - 0.05], [w, base - 0.05], [w, y - c], [w - 0.12, y], [-w + 0.12, y], [-w, y - c]];
  };
  for (let i = 0; i < n; i++) m.sweep(mat, "x", ring(i / n), x + (e * len * i) / n, ring((i + 1) / n), x + (e * len * (i + 1)) / n);
}

/** A side panel curved in to the sole bar: a profile [y, z] from its foot up, on side s from x0 to x1, `t` thick. */
export function curvedPanel(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, prof: ReadonlyArray<readonly [number, number]>, t = 0.03): void {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [[ya, za], [yb, zb]] = [prof[i]!, prof[i + 1]!];
    const r: Uv[] = [[s * za, ya], [s * zb, yb], [s * (zb - t), yb], [s * (za - t), ya]];
    m.sweep(mat, "x", r, x0, r, x1);
  }
}

/** Triangles [u, v] on the car's side s, u toward the reader's right from x = xc, on z (or on a curved panel's profile), `off` proud. */
export function onSide(m: MeshBuilder, mat: string, s: number, xc: number, z: number | ReadonlyArray<readonly [number, number]>, tris: readonly Uv[], off = 0.004): void {
  const zAt = (y: number): number => {
    if (typeof z === "number") return z;
    let i = 0;
    while (i + 2 < z.length && z[i + 1]![0] < y) i++;
    const [[ya, za], [yb, zb]] = [z[i]!, z[i + 1]!];
    return za + ((y - ya) / (yb - ya)) * (zb - za);
  };
  m.facets(mat, tris.map(([u, v]): Vec3 => [xc + s * u, v, s * (zAt(v) + off)]), [0, 0, s]);
}

/** A rectangle's two triangles, or its outline `w` wide. */
export function rectTris(u0: number, u1: number, v0: number, v1: number, w = 0): Uv[] {
  const q = (a: number, b: number, c: number, d: number): Uv[] => [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]];
  return w ? [...q(u0, u1, v0, v0 + w), ...q(u0, u1, v1 - w, v1), ...q(u0, u0 + w, v0 + w, v1 - w), ...q(u1 - w, u1, v0 + w, v1 - w)] : q(u0, u1, v0, v1);
}

/** A rounded rectangle's triangles, its corners cut to radius r in `k` steps. */
export function roundRect(u0: number, u1: number, v0: number, v1: number, r: number, k = 3): Uv[] {
  const p: Uv[] = ([[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]] as const).flatMap(([u, v, a0]) =>
    Array.from({ length: k + 1 }, (_, i): Uv => { const a = ((a0 + (90 * i) / k) * Math.PI) / 180; return [u + r * Math.cos(a), v + r * Math.sin(a)]; }));
  return p.slice(2).flatMap((q, i): Uv[] => [p[0]!, p[i + 1]!, q]);
}
