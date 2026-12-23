// The Railjet's surfaces (Siemens Viaggio Comfort): the coach body's section, triangles cut along
// painted outlines, and outlines laid on them - shared by the control car's cab (atRailjetNose.ts) and
// the cars (atRailjetCar.ts). Every place is [d, y, z]: d metres behind the buffer heads on the control
// car (behind the body's front end on the others), y over the rail, z across on the +Z half, which the
// other side mirrors. The car faces +X.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type At = (d: number) => number;

/**
 * The body on the kit's slices: 2.825 m wide, 4.05 m high (published); the shoulder and the roof's arc
 * measured with cameras fitted to 80-90 728 at Wien Hbf and 80-91 005 at Graz Hbf (1.32 m at 3.54 m,
 * 1.18 m at 3.78 m, 0.99 m at 3.97 m), the hem at 0.97 m where the silver skirts begin.
 */
export const BODY = { W: 1.4125, B: 0.97, A: 0.985, Y: 1.05, S: 3.22, C: 4.05, lean: 0.997, power: 2.8, arc: 8 } as const;
const arcAt = (i: number): Pt => { const t = ((i / BODY.arc) * Math.PI) / 2, q = 2 / BODY.power; return [BODY.S + (BODY.C - BODY.S) * Math.pow(Math.sin(t), q), BODY.W * BODY.lean * Math.pow(Math.max(0, Math.cos(t)), q)]; };
/** The arc's corners [y, z], the shoulder first, the crown last. */
export const ARC: Pt[] = [0, 1, 2, 3, 4, 5, 6, 7].map(arcAt);
ARC.push([BODY.C, 0]);
/** The skirts' curved profile under the hem [y, z], the widest line and the arc: the half width by height. */
export const SKIRT: Pt[] = [[0.35, 0.98], [0.42, 1.14], [0.55, 1.26], [0.7, 1.34], [0.85, 1.385], [0.965, 1.404]];
const SECTION: Pt[] = [...SKIRT, [BODY.B, 1.405], [BODY.Y, BODY.W], ...ARC];
export const halfAt = (y: number): number => edgeAt(SECTION, y);
/** How a sheet stands off the section at each corner, [y, z] for 1 m: the mitre of the folds, so that sheets meet along them. */
const OFF: Pt[] = SECTION.map((_, i): Pt => {
  const way = (k: number): Pt => { const a = SECTION[k]!, b = SECTION[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; };
  const p = way(Math.max(0, i - 1)), q = way(Math.min(SECTION.length - 2, i)), u = p[0] + q[0], v = p[1] + q[1], d = 1 + p[0] * q[0] + p[1] * q[1];
  return [u / d, v / d];
});
/** A place on the section at height y in its part i, `proud` off it: [y, z]. */
function standOff(i: number, y: number, proud: number): Pt {
  const a = SECTION[i]!, b = SECTION[i + 1]!, f = OFF[i]!, g = OFF[i + 1]!, t = (y - a[0]) / (b[0] - a[0]);
  return [y + (f[0] + (g[0] - f[0]) * t) * proud, a[1] + (b[1] - a[1]) * t + (f[1] + (g[1] - f[1]) * t) * proud];
}

// ---------------------------------------------------------------------------
// painted triangles

export type Poly = readonly Pt[];
/** A triangle in [d, y, z] on the +Z half, its paint and its normal. */
export interface Face { mat: string; p: Vec3[]; n: Vec3 }
/** What a painted outline is drawn over: heights over the length seen from the side, or over the width seen from ahead. */
type View = "side" | "front";
/** A colour field: convex outlines in the view's plane. */
export interface Field { mat: string; polys: Poly[] }

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const norm = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** A triangle facing out of the body; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Face[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = norm(q);
  if (l < 1e-6) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const w: Vec3 = [mid[0] - Math.max(2.6, mid[0]), mid[1] - Math.min(2.4, Math.max(1.0, mid[1])), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names the cell's colour ("" leaves it open). */
export function cells(g: ReadonlyArray<readonly Vec3[]>, paint: (i: number, j: number) => string): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (norm(minus(a, c)) <= norm(minus(b, d))) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
  }
  return out;
}
/** Triangles drawn on side s, `proud` off their own plane. */
export function put(m: MeshBuilder, X: At, faces: readonly Face[], s: number): void {
  for (const t of faces) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-t.n[0], t.n[1], s * t.n[2]]);
}
function areaOf(p: Poly): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
/** The part of a convex outline on the left of a - b (`k` 1) or on its right (-1). */
function clip(poly: Poly, a: Pt, b: Pt, k: number): Pt[] {
  const dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * k, out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= 0) out.push(p);
    if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
const apart = (p: Poly, q: Poly): boolean => {
  const lo = (r: Poly, k: 0 | 1): number => Math.min(...r.map((a) => a[k])), hi = (r: Poly, k: 0 | 1): number => Math.max(...r.map((a) => a[k]));
  return lo(p, 0) >= hi(q, 0) || lo(q, 0) >= hi(p, 0) || lo(p, 1) >= hi(q, 1) || lo(q, 1) >= hi(p, 1);
};
const turnedLeft = (p: Poly): Poly => (areaOf(p) >= 0 ? p : p.map((_, i): Pt => p[p.length - 1 - i]!));
const flatOf = (t: Face, view: View): Pt[] => t.p.map((p): Pt => (view === "side" ? [p[0], p[1]] : [p[2], p[1]]));
/** The place on t's plane over a point of the view, `proud` off it. */
function lift(t: Face, flat: Poly, whole: number, p: Pt, proud: number): Vec3 {
  const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
  const at = (i: 0 | 1 | 2): number => t.p[0]![i] * k0 + t.p[1]![i] * k1 + t.p[2]![i] * k2 + t.n[i] * proud;
  return [at(0), at(1), at(2)];
}
function fan(t: Face, flat: Poly, whole: number, mat: string, q: Poly, proud: number, out: Face[]): void {
  for (let k = 1; k + 1 < q.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7)
    out.push({ mat, p: [q[0]!, q[k]!, q[k + 1]!].map((r) => lift(t, flat, whole, r, proud)), n: t.n });
}

/** The faces cut along the fields' outlines and painted in them: one surface, no colour over another; the first field holding a place names its colour. */
export function painted(faces: readonly Face[], view: View, fields: readonly Field[]): Face[] {
  const out: Face[] = [];
  for (const t of faces) {
    const flat = flatOf(t, view), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) { out.push(t); continue; }
    let rest: Poly[] = [turnedLeft(flat)], left = Math.abs(whole);
    const mats: string[] = [], pieces: Poly[][] = [];
    for (const f of fields) {
      const own: Poly[] = [];
      for (const raw of f.polys) {
        const poly = turnedLeft(raw), next: Poly[] = [];
        for (const r of rest) {
          if (apart(r, poly)) { next.push(r); continue; }
          let q: Poly = r;
          const off: Poly[] = [];
          for (let k = 0; k < poly.length && q.length > 2; k++) {
            const a = poly[k]!, b = poly[(k + 1) % poly.length]!, o = clip(q, a, b, -1);
            if (o.length > 2 && Math.abs(areaOf(o)) > 1e-7) off.push(o);
            q = clip(q, a, b, 1);
          }
          if (q.length < 3 || Math.abs(areaOf(q)) < 1e-7) { next.push(r); continue; }
          own.push(q);
          left -= Math.abs(areaOf(q));
          for (const o of off) next.push(o);
        }
        rest = next;
      }
      if (own.length) { mats.push(f.mat); pieces.push(own); }
    }
    // a triangle all in one colour stays whole
    if (!mats.length) { out.push(t); continue; }
    if (mats.length === 1 && left < Math.abs(whole) * 1e-4) { out.push({ mat: mats[0]!, p: t.p, n: t.n }); continue; }
    for (let i = 0; i < mats.length; i++) for (const q of merged(pieces[i]!)) fan(t, flat, whole, mats[i]!, q, 0, out);
    for (const r of merged(rest)) fan(t, flat, whole, t.mat, r, 0, out);
  }
  return out;
}
/** Convex pieces joined over their shared edges while the sum stays convex: fewer triangles. */
function merged(list: readonly Poly[]): Poly[] {
  const out: Poly[] = [...list], near = (a: Pt, b: Pt): boolean => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
  const join = (p: Poly, q: Poly): Poly | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!near(p[i]!, q[(j + 1) % q.length]!) || !near(p[(i + 1) % p.length]!, q[j]!)) continue;
      const r: Pt[] = [];
      for (let k = 1; k <= p.length; k++) r.push(p[(i + k) % p.length]!);
      for (let k = 2; k < q.length; k++) r.push(q[(j + k) % q.length]!);
      const s: Pt[] = [];
      for (let k = 0; k < r.length; k++) {
        const a = r[(k + r.length - 1) % r.length]!, b = r[k]!, c = r[(k + 1) % r.length]!, turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (turn < -1e-9) return null;
        if (turn > 1e-9) s.push(b);
      }
      return s.length > 2 ? s : null;
    }
    return null;
  };
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const one = join(out[i]!, out[j]!);
    if (one) { out[i] = one; out.splice(j, 1); j = i; }
  }
  return out;
}
/** Convex outlines laid `proud` on the faces, cut along their folds. */
export function laid(faces: readonly Face[], view: View, mat: string, polys: readonly Poly[], proud: number): Face[] {
  const out: Face[] = [];
  for (const t of faces) {
    const flat = flatOf(t, view), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-5) continue;
    const own = turnedLeft(flat);
    for (const poly of polys) {
      if (apart(own, poly)) continue;
      let q: Poly = poly;
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, own[k]!, own[(k + 1) % 3]!, 1);
      if (q.length > 2 && Math.abs(areaOf(q)) > 1e-6) fan(t, flat, whole, mat, q, proud, out);
    }
  }
  return out;
}

/** Trapezoids between two edges that share their stations. */
function between(low: Poly, high: Poly): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < low.length; i++) out.push([low[i]!, low[i + 1]!, high[i + 1]!, high[i]!]);
  return out;
}
export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const threes = (t: Poly): Poly[] => { const out: Poly[] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
export const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
/** A line `w` wide through the points, piece by piece. */
export function ribbon(line: Poly, w: number): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * (w / 2), v = ((b[0] - a[0]) / l) * (w / 2);
    out.push([[a[0] - u, a[1] - v], [b[0] - u, b[1] - v], [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// the sides

/** The body's side between two places along the car and two heights, a face to each fold of the section, `proud` off it. */
export function wallFaces(d0: number, d1: number, y0: number, y1: number, proud: number, mat = ""): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < SECTION.length; i++) {
    const a = Math.max(y0, SECTION[i]![0]), b = Math.min(y1, SECTION[i + 1]![0]);
    if (b - a < 1e-6) continue;
    const p = standOff(i, a, proud), q = standOff(i, b, proud), l = Math.hypot(q[0] - p[0], p[1] - q[1]), n: Vec3 = [0, (p[1] - q[1]) / l, (q[0] - p[0]) / l];
    out.push({ mat, p: [[d0, p[0], p[1]], [d1, p[0], p[1]], [d1, q[0], q[1]]], n }, { mat, p: [[d0, p[0], p[1]], [d1, q[0], q[1]], [d0, q[0], q[1]]], n });
  }
  return out;
}
/** Convex outlines [d, y] on side s of the section, cut along its folds, `proud` off it. */
export function lay(m: MeshBuilder, X: At, s: number, mat: string, polys: readonly Poly[], proud: number): void {
  for (const poly of polys) {
    let y0 = 1e9, y1 = -1e9;
    for (const q of poly) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    for (let i = 0; i + 1 < SECTION.length; i++) {
      const a = SECTION[i]!, b = SECTION[i + 1]!;
      if (b[0] <= y0 + 1e-6 || a[0] >= y1 - 1e-6) continue;
      let q: Poly = poly;
      if (y0 < a[0] - 1e-9) q = clip(q, [0, a[0]], [1, a[0]], 1);
      if (y1 > b[0] + 1e-9) q = clip(q, [0, b[0]], [1, b[0]], -1);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-7) continue;
      const l = Math.hypot(b[0] - a[0], a[1] - b[1]), ny = (a[1] - b[1]) / l, nz = (b[0] - a[0]) / l, tris: Vec3[] = [];
      const at = (p: Pt): Vec3 => { const o = standOff(i, p[1], proud); return [X(p[0]), o[0], s * o[1]]; };
      for (let n = 1; n + 1 < q.length; n++) { tris.push(at(q[0]!)); tris.push(at(q[n]!)); tris.push(at(q[n + 1]!)); }
      m.facets(mat, tris, [0, ny, s * nz]);
    }
  }
}
/** Outlines read from the left on side s, [u, y], their middle at d. */
export function read(m: MeshBuilder, X: At, s: number, mat: string, polys: readonly Poly[], d: number, proud: number): void {
  lay(m, X, s, mat, polys.map((p) => p.map((q): Pt => [d - s * q[0], q[1]])), proud);
}
/** A word's bars, its middle at u, its foot at v. */
export function word(text: string, u: number, v: number, h: number, w: number, gap: number, stroke: number, slant = 0): Poly[] {
  return threes(strokeText(text, u - strokeWidth(text, w, gap) / 2, v, h, w, gap, false, stroke).map((t): Pt => [t[0] + (t[1] - v) * slant, t[1]]));
}
/** The Railjet's own square lower-case letters, polylines in units of the ascender: small letters are 0.72 high; the pen's way on after each. */
const LETTERS: Record<string, Pt[][]> = {
  a: [[[0.06, 0.72], [0.72, 0.72], [0.72, 0], [0, 0], [0, 0.38], [0.72, 0.38]]], b: [[[0, 1], [0, 0], [0.72, 0], [0.72, 0.72], [0.05, 0.72]]], c: [[[0.72, 0.72], [0, 0.72], [0, 0], [0.72, 0]]],
  e: [[[0.72, 0], [0, 0], [0, 0.72], [0.72, 0.72], [0.72, 0.35], [0.05, 0.35]]], f: [[[0.1, 0], [0.1, 1], [0.5, 1]], [[-0.06, 0.7], [0.45, 0.7]]], i: [[[0, 0], [0, 0.72]], [[0, 0.86], [0, 1]]],
  j: [[[0.2, 0.72], [0.2, -0.27], [-0.12, -0.27]], [[0.2, 0.86], [0.2, 1]]], l: [[[0, 1], [0, 0], [0.24, 0]]], m: [[[0, 0], [0, 0.72], [1.1, 0.72], [1.1, 0]], [[0.55, 0.66], [0.55, 0]]], n: [[[0, 0], [0, 0.72], [0.72, 0.72], [0.72, 0]]],
  o: [[[0.36, 0], [0.72, 0], [0.72, 0.72], [0, 0.72], [0, 0], [0.36, 0]]], r: [[[0, 0], [0, 0.72], [0.56, 0.72]]], s: [[[0.72, 0.72], [0, 0.72], [0, 0.36], [0.72, 0.36], [0.72, 0], [0, 0]]], t: [[[0, 1], [0, 0], [0.36, 0]], [[0.05, 0.7], [0.4, 0.7]]],
  u: [[[0, 0.72], [0, 0], [0.72, 0], [0.72, 0.72]]], y: [[[0, 0.72], [0, 0], [0.66, 0]], [[0.72, 0.72], [0.72, -0.27], [0, -0.27]]],
  "1": [[[0.08, 0.93], [0.3, 0.93], [0.3, 0]]], "2": [[[0, 1], [0.72, 1], [0.72, 0.5], [0, 0.5], [0, 0], [0.72, 0]]],
};
const ADVANCE: Record<string, number> = { f: 0.75, i: 0.28, j: 0.48, l: 0.42, m: 1.38, r: 0.68, t: 0.64, "1": 0.6 };
/** A word in those letters, [u, y]: its middle at u, its foot at v, the ascender h high, the pen `pen` wide, leaning by `slant`, the letters `wide` times as broad, their open ends `past` longer. */
export function railjetWord(text: string, u: number, v: number, h: number, pen: number, slant: number, wide = 1, past = 0): Poly[] {
  const out: Poly[] = [];
  let x = 0;
  const lines: Pt[][] = [];
  for (const ch of text.split("")) {
    for (const line of LETTERS[ch]!) lines.push(line.map((p): Pt => [(x + p[0]) * h * wide, p[1] * h]));
    x += ADVANCE[ch] ?? 1.0;
  }
  const half = ((x - 0.28) * h * wide) / 2;
  for (const line of lines) {
    // each corner mitred, so that the strokes share their edges
    const n = line.length, l: Pt[] = [], r: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)]!, b = line[Math.max(1, i)]!, c = line[Math.min(n - 2, i)]!, d = line[Math.min(n - 1, i + 1)]!;
      const p = Math.hypot(b[0] - a[0], b[1] - a[1]), q = Math.hypot(d[0] - c[0], d[1] - c[1]), e: Pt = [-(b[1] - a[1]) / p, (b[0] - a[0]) / p], f: Pt = [-(d[1] - c[1]) / q, (d[0] - c[0]) / q];
      const k = pen / 2 / (1 + e[0] * f[0] + e[1] * f[1]), ox = (e[0] + f[0]) * k, oy = (e[1] + f[1]) * k, g0 = i === 0 ? -past / p : i === n - 1 ? past / p : 0, at: Pt = [line[i]![0] + (b[0] - a[0]) * g0, line[i]![1] + (b[1] - a[1]) * g0];
      const place = (g: number): Pt => { const yy = at[1] + oy * g; return [at[0] + ox * g - half + u + yy * slant, v + yy]; };
      l.push(place(1)); r.push(place(-1));
    }
    for (let i = 0; i + 1 < n; i++) out.push([r[i]!, r[i + 1]!, l[i + 1]!, l[i]!]);
  }
  return out;
}
/** A rounded rectangle, three points to a corner. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number): Pt[] {
  const out: Pt[] = [], corners: Array<[number, number, number]> = [[u1 - r, v0 + r, -1], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2]];
  for (const c of corners) for (let i = 0; i <= 2; i++) { const a = ((c[2] + i / 2) * Math.PI) / 2; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
}
/** Trapezoids between two edges given each by its own points, both cut at every station of either. */
export function strip(low: Pt[], high: Pt[]): Poly[] {
  const from = Math.max(low[0]![0], high[0]![0]), to = Math.min(low[low.length - 1]![0], high[high.length - 1]![0]), ds: number[] = [from];
  const all = [...low, ...high].map((p) => p[0]).sort((a, b) => a - b);
  for (const d of all) if (d > ds[ds.length - 1]! + 1e-6 && d < to - 1e-6) ds.push(d);
  ds.push(to);
  return between(ds.map((d): Pt => [d, edgeAt(low, d)]), ds.map((d): Pt => [d, edgeAt(high, d)]));
}
