// What the animal-drawn road coaches (animalBuses.ts, concordCoach.ts) share: their palette's base,
// the spoked wheels, the fore-carriage, springs, rails and lamps, and the curved coachwork - a side
// drawn as a skin whose bulge is a profile along the body plus a profile up it, with openings,
// mouldings, scrolls and lettering cut along the skin's own lines so they follow it exactly.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type MaterialSpec, type Ring, type Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { TAU } from "./characterKit.ts";
import { lerp } from "./lodKit.ts";
import { strokeText } from "./strokeFont.ts";

// ---------------------------------------------------------------------------
// the palettes

/** What every coach uses; each adds its own `body`, `panel`, `gear` (wheels, running gear) ... */
export const BASE: Record<string, MaterialSpec> = {
  tyre: { color: "#2b2c2e", metallic: 0.4, roughness: 0.55 },
  iron: { color: "#262729", roughness: 0.7 },
  leather: { color: "#1d1a18", roughness: 0.65 },
  glass: { color: "#26323c", metallic: 0.2, roughness: 0.15, glass: true },
  shade: { color: "#2a201a", roughness: 0.9 },
  lining: { color: "#d4ad3a", metallic: 0.35, roughness: 0.4 },
  brass: { color: "#e2bd2c", metallic: 0.4, roughness: 0.35 },
  boards: { color: "#8a6a45", roughness: 0.85 },
  cushion: { color: "#5a2a22", roughness: 0.9 },
  seatWood: { color: "#a8763f", roughness: 0.6 },
  spring: { color: "#3c3e41", metallic: 0.2, roughness: 0.6 },
  lampHead: { color: "#f3f1e6", roughness: 0.2, lamp: { role: "head" } },
  lampRed: { color: "#c8202c", roughness: 0.3, lamp: { role: "tail" } },
};

// ---------------------------------------------------------------------------
// shared drawing helpers

/** A round rod along a polyline. */
export function rods(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5, ends = true): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n, ends);
}

/** The ring (x, z) wound as `prism` and `cap` take it. */
export function ccw(r: Ring): Ring {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const [x0, z0] = r[i]!;
    const [x1, z1] = r[(i + 1) % r.length]!;
    a += x0 * z1 - x1 * z0;
  }
  return a < 0 ? r : [...r].reverse();
}

/** A spoked carriage wheel: its radius, sides, the tyre's centre across (z, > 0), width, spokes and the nave's radius. */
export interface Wheel {
  r: number;
  sides: number;
  z: number;
  w: number;
  spokes: number;
  hub: number;
}

/** The axle's height: the tyre stands on a flat side. */
export const axleY = (w: Wheel): number => w.r * Math.cos(Math.PI / w.sides);

/**
 * One wheel as a rolling part on its axle: the iron tyre, the wooden felloe sunk in
 * it, the spokes, the nave and its axle cap. `s` is the side (-1 left, +1 right).
 */
function carriageWheel(m: MeshBuilder, name: string, x: number, w: Wheel, s: number): void {
  const ay = axleY(w);
  const zc = s * w.z;
  m.spin(name, [x, ay, zc], () => {
    const rot = Math.PI / w.sides;
    const [t0, t1] = [zc - w.w / 2, zc + w.w / 2];
    m.tube("tyre", "z", x, ay, w.r, w.r - 0.025, t0, t1, w.sides, rot);
    m.tube("carriage", "z", x, ay, w.r - 0.02, w.r - 0.08, t0 + 0.006, t1 - 0.006, w.sides, rot);
    const nave = ngon(8, w.hub, Math.PI / 8, x, ay);
    m.sweep("carriage", "z", nave, zc - 0.08, nave, zc + 0.08);
    const cap = ngon(8, w.hub * 0.55, Math.PI / 8, x, ay);
    const [c0, c1] = s > 0 ? [zc + 0.075, zc + 0.11] : [zc - 0.11, zc - 0.075];
    m.sweep("iron", "z", cap, c0, cap, c1);
    for (let k = 0; k < w.spokes; k++) {
      const a = (TAU * (k + 0.5)) / w.spokes;
      const [c, sn] = [Math.cos(a), Math.sin(a)];
      m.rod("carriage", [x + w.hub * 0.8 * c, ay + w.hub * 0.8 * sn, zc], [x + (w.r - 0.07) * c, ay + (w.r - 0.07) * sn, zc], 0.019, 4, false);
    }
  });
}

/** The rear axle and its two rolling wheels, drawn in the body. */
export function rearWheels(m: MeshBuilder, x: number, w: Wheel): void {
  m.scope("rear axle", () => {
    m.rod("iron", [x, axleY(w), -w.z], [x, axleY(w), w.z], 0.04, 6);
    carriageWheel(m, "rear-wheel-left", x, w, -1);
    carriageWheel(m, "rear-wheel-right", x, w, 1);
  });
}

/** A fore-carriage: where its axle is, its wheel, its turntable's top and the pole's root (the kit's hitch). */
export interface Fore {
  x: number;
  wheel: Wheel;
  table: number;
  hitch: Vec3;
}

/**
 * The fore-carriage, in the team's section: the front axle and its bed, the two
 * rolling wheels, the bolster and the turntable's lower ring, the hounds forward to
 * the splinter bar and the socket of the pole (the kit draws the pole from the hitch).
 */
export function foreCarriage(m: MeshBuilder, f: Fore): void {
  const w = f.wheel;
  const ay = axleY(w);
  const [hx, hy] = [f.hitch[0], f.hitch[1]];
  m.scope("front axle", () => {
    m.rod("iron", [f.x, ay, -w.z], [f.x, ay, w.z], 0.035, 6);
    block(m, "carriage", f.x - 0.06, f.x + 0.06, ay - 0.02, ay + 0.09, -w.z + 0.09, w.z - 0.09);
    carriageWheel(m, "fore-wheel-left", f.x, w, -1);
    carriageWheel(m, "fore-wheel-right", f.x, w, 1);
  });
  m.scope("turntable", () => {
    // a high table stands on a spring either side, a low one straight on the axle bed
    const low = f.table - ay < 0.35 ? ay + 0.085 : f.table - 0.1;
    block(m, "carriage", f.x - 0.07, f.x + 0.07, low, f.table - 0.015, -0.42, 0.42);
    if (low > ay + 0.1) for (const s of [-1, 1]) ellipticSpring(m, f.x, s * 0.45, ay + 0.085, low + 0.01, 0.34);
    ringPlate(m, ngon(12, 0.36, 0, f.x, 0), f.table - 0.02, f.table);
  });
  m.scope("hounds", () => {
    for (const s of [-1, 1]) rods(m, "carriage", [[f.x - 0.4, ay + 0.04, s * 0.12], [f.x, ay + 0.05, s * 0.3], [hx - 0.1, hy, s * 0.11]], 0.025, 5);
    // the splinter bar across, its trace hooks, the pole's socket
    m.rod("carriage", [hx - 0.28, hy + 0.02, -0.72], [hx - 0.28, hy + 0.02, 0.72], 0.035, 6);
    for (const s of [-1, 1]) m.rod("iron", [hx - 0.28, hy + 0.02, s * 0.6], [hx - 0.18, hy + 0.02, s * 0.6], 0.012, 4);
    block(m, "iron", hx - 0.16, hx + 0.01, hy - 0.045, hy + 0.045, -0.055, 0.055);
  });
}

/** An elliptic spring under a body at x: two bowed leaves, each with a shorter one behind it, meeting in the eyes at its ends. */
export function ellipticSpring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, half = 0.4): void {
  const mid = (y0 + y1) / 2;
  const [z0, z1] = [z - 0.04, z + 0.04];
  for (const [y, e] of [[y0, 1], [y1, -1]] as const) {
    // the lower arc's upper face, the upper arc's lower one: run each so its thickness points outward
    const arc = (k: number, off: number): Array<[number, number, number, number]> => [-1, -0.55, 0, 0.55, 1].map((t) => [x + e * t * half * k, y + e * (0.03 + off) + (mid - y - e * 0.03) * (t * k) ** 2, z0, z1]);
    bent(m, "spring", arc(1, 0), 0.02);
    bent(m, "spring", arc(0.6, 0.018), 0.016);
    block(m, "iron", x - 0.05, x + 0.05, Math.min(y - e * 0.005, y + e * 0.05), Math.max(y - e * 0.005, y + e * 0.05), z0 - 0.012, z1 + 0.012);
  }
  for (const e of [-1, 1]) m.rod("iron", [x + e * half, mid, z0 - 0.015], [x + e * half, mid, z1 + 0.015], 0.03, 6);
}

/** The posts and rails of a railing along a polyline of (x, z) at heights y0 (the posts' feet) to y1 (the top rail). */
export function railing(m: MeshBuilder, mat: string, line: ReadonlyArray<readonly [number, number]>, y0: number, ys: readonly number[], r = 0.016, posts = true): void {
  const top = Math.max(...ys);
  if (posts) for (const [x, z] of line) m.rod(mat, [x, y0, z], [x, top + 0.01, z], r * 1.15, 5);
  for (const y of ys) rods(m, mat, line.map(([x, z]) => [x, y, z] as Vec3), r, 5, false);
}

/** A turntable ring: a flat round plate closed on both faces. */
export function ringPlate(m: MeshBuilder, ring: Ring, y0: number, y1: number): void {
  const r = ccw(ring);
  m.prism("iron", r, y0, y1);
  m.cap("iron", r, y0, false);
}

/**
 * A carriage lamp on its iron: a square lantern with a pyramid roof and chimney, the candle tube under
 * it, glazed ahead and outward, a small red glass behind. `s` is the side, `k` its size.
 */
export function coachLamp(m: MeshBuilder, x: number, y: number, z: number, s: number, k = 1): void {
  m.scope("lamp", () => {
    const [a, h] = [0.065 * k, 0.1 * k];
    const sq = (r: number): Ring => ccw(ngon(4, r * Math.SQRT2, Math.PI / 4, x, z));
    m.prism("iron", sq(a), y - h, y + h);
    m.cap("iron", sq(a), y - h, false);
    m.cap("iron", sq(a * 1.25), y + h - 0.004, false);
    m.loft("iron", sq(a * 1.25), y + h - 0.004, sq(a * 0.5), y + h * 1.5);
    m.prism("iron", ccw(ngon(6, a * 0.55, 0, x, z)), y + h * 1.45, y + h * 1.9);
    m.rod("iron", [x, y - h * 2.1, z], [x, y - h * 0.95, z], a * 0.35, 6);
    m.rod("iron", [x, y - h * 0.8, z], [x, y - h * 0.8, z - s * 0.12], 0.014, 4);
    block(m, "lampHead", x + a - 0.005, x + a + 0.008, y - h * 0.7, y + h * 0.7, z - a * 0.7, z + a * 0.7);
    block(m, "lampHead", x - a * 0.7, x + a * 0.7, y - h * 0.7, y + h * 0.7, ...(s > 0 ? [z + a - 0.005, z + a + 0.008] : [z - a - 0.008, z - a + 0.005]) as [number, number]);
    block(m, "lampRed", x - a - 0.008, x - a + 0.005, y - h * 0.3, y + h * 0.3, z - a * 0.4, z + a * 0.4);
  });
}

// ---------------------------------------------------------------------------
// curved coachwork

export type Pt = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;

/** A body side: its half width is `ys` (by height) plus `xs` (by length), so each cell between their breaks is a plane. */
export interface Skin { xs: Table; ys: Table }

/** A flat board standing at z on either side. */
export const flat = (z: number): Skin => ({ xs: [[0, 0]], ys: [[0, z]] });

export const halfAt = (k: Skin, x: number, y: number): number => lerp(k.xs, x) + lerp(k.ys, y);

/** The part of a convex polygon where a p + b q >= c. */
function clip(poly: readonly Pt[], a: number, b: number, c: number): Pt[] {
  const d = poly.map((p) => a * p[0] + b * p[1] - c);
  return poly.flatMap((p, i) => {
    const j = (i + 1) % poly.length;
    const q = poly[j]!;
    const out: Pt[] = d[i]! >= -1e-9 ? [p] : [];
    if ((d[i]! > 1e-9 && d[j]! < -1e-9) || (d[i]! < -1e-9 && d[j]! > 1e-9)) {
      const t = d[i]! / (d[i]! - d[j]!);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
    return out;
  });
}

const area = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);

/** The convex pieces of `polys` outside the convex `hole`. */
export function minus(polys: ReadonlyArray<readonly Pt[]>, hole: readonly Pt[]): Pt[][] {
  const h = area(hole) > 0 ? hole : [...hole].reverse();
  return polys.flatMap((poly) => {
    const out: Pt[][] = [];
    let rest: Pt[] = [...poly];
    for (let i = 0; i < h.length && rest.length > 2; i++) {
      const [p, q] = [h[i]!, h[(i + 1) % h.length]!];
      const [a, b] = [p[1] - q[1], q[0] - p[0]];
      const c = a * p[0] + b * p[1];
      const off = clip(rest, -a, -b, -c);
      if (off.length > 2 && Math.abs(area(off)) > 1e-7) out.push(off);
      rest = clip(rest, a, b, c);
    }
    return rest.length > 2 && Math.abs(area(rest)) > 1e-7 ? out : [[...poly]];
  });
}

/** A convex polygon cut along the skin's breaks. */
function cells(k: Skin, poly: readonly Pt[]): Pt[][] {
  let out: Pt[][] = [[...poly]];
  for (const [v, t] of [[0, k.xs], [1, k.ys]] as const) for (const [at] of t) {
    const [lo, hi] = [Math.min(...poly.map((p) => p[v])), Math.max(...poly.map((p) => p[v]))];
    if (at <= lo + 1e-6 || at >= hi - 1e-6) continue;
    out = out.flatMap((c) => [clip(c, v ? 0 : 1, v ? 1 : 0, at), clip(c, v ? 0 : -1, v ? -1 : 0, -at)]).filter((c) => c.length > 2 && Math.abs(area(c)) > 1e-8);
  }
  return out;
}

/** A polygon's outline with a point wherever it crosses one of the skin's breaks. */
function outlineOn(k: Skin, poly: readonly Pt[]): Pt[][] {
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const ts = ([[0, k.xs], [1, k.ys]] as const).flatMap(([v, t]) => t.map(([at]) => (at - a[v]) / (b[v] - a[v]))).filter((t) => t > 1e-6 && t < 1 - 1e-6);
    return [0, ...ts.sort((p, q) => p - q), 1].map((t): Pt => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
  });
}

/** Convex polygons of (x, y) laid on the side `s` of a skin, `proud` off it. */
export function laid(m: MeshBuilder, mat: string, k: Skin, s: number, polys: ReadonlyArray<readonly Pt[]>, proud = 0): void {
  const at = ([x, y]: Pt): Vec3 => [x, y, s * (halfAt(k, x, y) + proud)];
  const pts = polys.flatMap((poly) => cells(k, poly).flatMap((c) => {
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < c.length; i++) if (Math.abs(area([c[0]!, c[i]!, c[i + 1]!])) > 1e-8) tris.push(at(c[0]!), at(c[i]!), at(c[i + 1]!));
    return tris;
  }));
  if (pts.length) m.facets(mat, pts, [0, 0, s]);
}

/** The edge of a convex polygon on a skin, from `out` off it to `inner` off it, facing out of the polygon or (`into`) into it. */
export function edge(m: MeshBuilder, mat: string, k: Skin, s: number, poly: readonly Pt[], out: number, inner: number, into = false): void {
  const w = (area(poly) > 0 ? 1 : -1) * (into ? -1 : 1);
  const at = ([x, y]: Pt, o: number): Vec3 => [x, y, s * (halfAt(k, x, y) + o)];
  for (const run of outlineOn(k, poly)) {
    const [a, b] = [run[0]!, run[run.length - 1]!];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
    m.facets(mat, run.slice(1).flatMap((q, i) => { const p = run[i]!; return [at(p, out), at(q, out), at(q, inner), at(p, out), at(q, inner), at(p, inner)]; }), [w * (b[1] - a[1]), w * (a[0] - b[0]), 0]);
  }
}

/** A raised panel on a skin: its face `proud` off it and its edges, less the `holes`. */
export function panel(m: MeshBuilder, mat: string, k: Skin, s: number, poly: readonly Pt[], proud: number, holes: ReadonlyArray<readonly Pt[]> = []): void {
  laid(m, mat, k, s, holes.reduce<Pt[][]>((p, h) => minus(p, h), [[...poly]]), proud);
  edge(m, mat, k, s, poly, proud, -0.004);
}

/** An opening's reveal in `mat`, `depth` deep from `proud`, and what is seen in it (`back`). */
export function opening(m: MeshBuilder, mat: string, back: string, k: Skin, s: number, poly: readonly Pt[], depth: number, proud = 0): void {
  edge(m, mat, k, s, poly, proud, -depth, true);
  laid(m, back, k, s, [poly], -depth);
}

/** A closed body of convex outline between a skin's two sides, less the openings' `holes`. */
export function hull(m: MeshBuilder, mat: string, k: Skin, poly: readonly Pt[], holes: ReadonlyArray<readonly Pt[]> = [], under = mat): void {
  for (const s of [-1, 1]) laid(m, mat, k, s, holes.reduce<Pt[][]>((p, h) => minus(p, h), [[...poly]]));
  const w = area(poly) > 0 ? 1 : -1;
  for (const run of outlineOn(k, poly)) {
    const [a, b] = [run[0]!, run[run.length - 1]!];
    const n: Vec3 = [w * (b[1] - a[1]), w * (a[0] - b[0]), 0];
    const at = ([x, y]: Pt, s: number): Vec3 => [x, y, s * halfAt(k, x, y)];
    m.facets(n[1] < -Math.abs(n[0]) ? under : mat, run.slice(1).flatMap((q, i) => { const p = run[i]!; return [at(p, 1), at(q, 1), at(q, -1), at(p, 1), at(q, -1), at(p, -1)]; }), n);
  }
}

/** A rounded rectangle, `n` steps a corner, its corners' radii from the lower left round. */
export function pane(x0: number, x1: number, y0: number, y1: number, r: number | readonly [number, number, number, number], n = 2): Pt[] {
  return ([[x0, y0, 1, 1, 180], [x1, y0, -1, 1, 270], [x1, y1, -1, -1, 0], [x0, y1, 1, -1, 90]] as const).flatMap(([x, y, sx, sy, a0], i) => {
    const q = typeof r === "number" ? r : r[i]!;
    if (q < 1e-4) return [[x, y] as Pt];
    return Array.from({ length: n + 1 }, (_, j): Pt => { const a = ((a0 + (90 * j) / n) * Math.PI) / 180; return [x + sx * q + q * Math.cos(a), y + sy * q + q * Math.sin(a)]; });
  });
}

/** A painted line along points as convex quads, `w` wide (or tapering by its share of the way). */
export function brush(pts: readonly Pt[], w: number | ((t: number) => number), closed = false): Pt[][] {
  const line = closed ? [...pts, pts[0]!] : pts;
  const wide = (i: number): number => (typeof w === "number" ? w : w(i / (line.length - 1))) / 2;
  return line.slice(1).map((b, i): Pt[] => {
    const a = line[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const [p, q] = [wide(i), wide(i + 1)];
    const e = Math.min(p, q) * 0.8;
    return [[a[0] - dx * e - dy * p, a[1] - dy * e + dx * p], [a[0] - dx * e + dy * p, a[1] - dy * e - dx * p], [b[0] + dx * e + dy * q, b[1] + dy * e - dx * q], [b[0] + dx * e - dy * q, b[1] + dy * e + dx * q]];
  });
}

/** An inscription's bars as quads (u, v), centred on u 0, `h` tall and `width` wide. */
function bars(text: string, h: number, width: number, bold: number): Pt[][] {
  const n = [...text].length;
  const w = width / (n + (n - 1) * 0.28);
  const t = strokeText(text, -width / 2, 0, h, w, w * 0.28, false, Math.min(h, w * 1.6) * bold);
  return Array.from({ length: t.length / 6 }, (_, i) => [0, 1, 2, 5].map((j) => t[i * 6 + j]!));
}

/** Lettering on a skin's side `s`, centred at x, its foot at y, reading from the rear forward on the right and from the front back on the left; `slope` raises it along x. */
export function letters(m: MeshBuilder, mat: string, k: Skin, s: number, text: string, x: number, y: number, h: number, width: number, proud: number, bold = 0.17, slope = 0): void {
  laid(m, mat, k, s, bars(text, h, width, bold).map((q) => q.map(([u, v]): Pt => [x + s * u, y + v + slope * s * u])), proud);
}

/** Lettering on a face looking along x (`e` +1 forward, -1 back). */
export function endLetters(m: MeshBuilder, mat: string, text: string, x: number, e: number, z: number, y: number, h: number, width: number, bold = 0.17): void {
  m.facets(mat, bars(text, h, width, bold).flatMap((q) => [0, 1, 2, 0, 2, 3].map((i): Vec3 => [x, y + q[i]![1], z - e * q[i]![0]])), [e, 0, 0]);
}

/** A bent plate seen from the side: points [x, y, z from, z to] on its upper face, `t` thick below it (to the right of its run). */
export function bent(m: MeshBuilder, mat: string, line: ReadonlyArray<readonly [number, number, number, number]>, t: number): void {
  const dir = line.slice(1).map((b, i): Pt => { const a = line[i]!; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const low = line.map(([x, y, z0, z1], i): readonly [number, number, number, number] => {
    const [p, q] = [dir[Math.max(0, i - 1)]!, dir[Math.min(dir.length - 1, i)]!];
    const [nx, ny] = [-(p[1] + q[1]), p[0] + q[0]];
    const f = (2 * t) / (nx * nx + ny * ny);
    return [x - nx * f, y - ny * f, z0, z1];
  });
  const at = (p: readonly [number, number, number, number], j: 2 | 3): Vec3 => [p[0], p[1], p[j]];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  dir.forEach(([dx, dy], i) => {
    const [a, b, c, d] = [line[i]!, line[i + 1]!, low[i]!, low[i + 1]!];
    quad(at(a, 2), at(a, 3), at(b, 3), at(b, 2), [-dy, dx, 0]);
    quad(at(c, 2), at(c, 3), at(d, 3), at(d, 2), [dy, -dx, 0]);
    quad(at(a, 3), at(b, 3), at(d, 3), at(c, 3), [0, 0, 1]);
    quad(at(a, 2), at(b, 2), at(d, 2), at(c, 2), [0, 0, -1]);
  });
  const [a, c, b, d] = [line[0]!, low[0]!, line[line.length - 1]!, low[low.length - 1]!];
  const [f, g] = [dir[0]!, dir[dir.length - 1]!];
  quad(at(a, 2), at(a, 3), at(c, 3), at(c, 2), [-f[0], -f[1], 0]);
  quad(at(b, 2), at(b, 3), at(d, 3), at(d, 2), [g[0], g[1], 0]);
}

/** A roof: sections [x, half width, its edge's height, crown] from the rear, arched across, a lip `lip` deep round it, closed below. */
export function archedRoof(m: MeshBuilder, mat: string, secs: ReadonlyArray<readonly [number, number, number, number]>, lip: number, under = mat): void {
  const fs = [-1, -0.8, -0.4, 0.4, 0.8, 1];
  const ring = ([x, h, y, c]: readonly [number, number, number, number]): Vec3[] => fs.map((f) => [x, y + c * (1 - f * f), f * h]);
  const quads = (a: Vec3[], b: Vec3[], n: Vec3, mt = mat): void => m.facets(mt, a.slice(1).flatMap((_, i) => [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!]), n);
  const foot = (p: readonly [number, number, number, number], s: number): Vec3 => [p[0], p[2] - lip, s * p[1]];
  secs.slice(1).forEach((b, i) => {
    const a = secs[i]!;
    quads(ring(a), ring(b), [0, 1, 0]);
    quads([foot(a, -1), foot(a, 1)], [foot(b, -1), foot(b, 1)], [0, -1, 0], under);
    for (const s of [-1, 1]) quads([foot(a, s), [a[0], a[2], s * a[1]]], [foot(b, s), [b[0], b[2], s * b[1]]], [0, 0, s]);
  });
  for (const [p, e] of [[secs[0]!, -1], [secs[secs.length - 1]!, 1]] as const) {
    const pts = [foot(p, -1), ...ring(p), foot(p, 1)];
    m.facets(mat, pts.slice(2).flatMap((q, i) => [pts[0]!, pts[i + 1]!, q]), [e, 0, 0]);
  }
}

/** A distant body: a convex side outline between -half and half, closed all round. */
export function lodHull(m: MeshBuilder, mat: string, poly: readonly Pt[], half: number): void {
  hull(m, mat, flat(half), poly);
}
