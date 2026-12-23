// The Kenworth W900L tractor (docs/models/world-trucks-detail.md, "Kenworth W900"): the black AeroCab
// studio-sleeper W900L no. 106 photographed at Bakersfield, drawn through the world truck kit's hooks
// (CabSpec.cabDrawer, TruckSpec.ownWheel and ownFittings). Its trailers are kenworthW900.ts's.
//
// Measured with cameras fitted to that photograph, the red W900L with the same sleeper and the Haycock tanker,
// and at 157 px/m on the side view of the Tweed Transport W900L (assets/kenworth-w900/SOURCES.md), from a
// 1.04 m tyre and a 2.44 m bumper. Metres: u back from the bumper, y above the road, z out from the middle.
//   grille shell 1.22 wide, 0.83 to 1.93 at its corners, 2.07 at the peak, 0.2 deep; 7 vanes to 1.8
//   hood's shoulder 1.91 at the grille, 1.95 half way, 2.05 at the windscreen: long and nearly level
//   windscreen foot u 1.78 in the middle, 2.05 at the corners; door u 2.2 to 2.98, y 1.25 to 2.52
//   fender crest 1.27 at its outer edge, 1.44 against the hood; tail down to 0.46 behind the wheel
//   air cleaner 0.37 across, y 1.25 to 2.03; heat shields 1.0 to 2.66, stacks to 4.1
//   sleeper u 3.42 to 5.42, 3.42 high, its door's window y 1.76 to 2.31; the sill strip at y 1.0

import { letters, wordWidth } from "./letters.ts";
import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rollWheels } from "./rolling.ts";
import { TYRE_SIDES, axleY, ord, type CabPlace, type CabResult, type CabSpec, type Kit, type OwnFittingsAt, type WheelPlace } from "./truckKit.ts";

/** A point of the right side: u back from the nose, y up, z out. */
type P = readonly [number, number, number];
type Q = readonly [number, number];

const SIDES: readonly number[] = [-1, 1];
/** The paint's sides: the cab at its front and rear, at the sill and at the windscreen's head; the sleeper. */
const CAB = { u0: 2.2, u1: 3.1, y0: 1.06, y1: 2.62, front0: 0.955, front1: 0.915, rear0: 0.975, rear1: 0.935 };
const SLEEPER = { u0: 3.42, u1: 5.42, hw: 1.07, top: 3.42 };

/** The model point of a right side's point on side s. */
const at = (ox: number, s: number, p: P): Vec3 => [ox - p[0], p[1], s * p[2]];

/** Quads and polygons of the right side drawn on both, each turned away from the point `inside`. */
function face(k: Kit, ox: number, mat: string, pts: readonly P[], inside: P): void {
  for (const s of SIDES) {
    const v = pts.map((p) => at(ox, s, p));
    const c = at(ox, s, inside);
    for (let i = 1; i + 1 < v.length; i++) {
      const a = v[0]!;
      const b = v[i]!;
      const d = v[i + 1]!;
      k.m.facets(mat, [a, b, d], [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]]);
    }
  }
}

/** A closed box on each side: |z| from a to b. */
function box(k: Kit, ox: number, mat: string, u0: number, u1: number, y0: number, y1: number, a: number, b: number): void {
  k.pair(mat, ox - u1, ox - u0, y0, y1, a, b);
}

/** z of the cab's side at u and y: one plane, leaning in and widening backwards. */
function cabZ(u: number, y: number): number {
  const f = (u - CAB.u0) / (CAB.u1 - CAB.u0);
  const g = (y - CAB.y0) / (CAB.y1 - CAB.y0);
  return (CAB.front0 + (CAB.front1 - CAB.front0) * g) * (1 - f) + (CAB.rear0 + (CAB.rear1 - CAB.rear0) * g) * f;
}

/** Half width of the hood's flat side at u. */
function hoodZ(u: number): number {
  return u < 1.72 ? 0.585 + (0.135 * (u - 0.25)) / 1.47 : 0.72 + (0.16 * (u - 1.72)) / 0.26;
}

/** A flat marking on both sides, convex, `by` metres off the surface z(u, y). */
function mark(k: Kit, ox: number, mat: string, z: (u: number, y: number) => number, pts: readonly Q[], by: number): void {
  face(k, ox, mat, pts.map((q): P => [q[0], q[1], z(q[0], q[1]) + by]), [pts[0]![0], pts[0]![1], 0]);
}

/** A line round a closed outline, `w` wide inwards of it, drawn as a bar a side; the outline runs round `c`. */
function outline(k: Kit, ox: number, mat: string, z: (u: number, y: number) => number, pts: readonly Q[], w: number, by: number): void {
  const c: [number, number] = [0, 0];
  for (const p of pts) {
    c[0] += p[0] / pts.length;
    c[1] += p[1] / pts.length;
  }
  const xs = pts.map((p) => Math.abs(p[0] - c[0]));
  const ys = pts.map((p) => Math.abs(p[1] - c[1]));
  const fx = 1 - w / Math.max(...xs);
  const fy = 1 - w / Math.max(...ys);
  const inner = pts.map((p): Q => [c[0] + (p[0] - c[0]) * fx, c[1] + (p[1] - c[1]) * fy]);
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    mark(k, ox, mat, z, [pts[i]!, pts[j]!, inner[j]!, inner[i]!], by);
  }
}

/** A rectangle with cut corners. */
const rounded = (u0: number, u1: number, y0: number, y1: number, r: number): Q[] =>
  [[u0 + r, y0], [u1 - r, y0], [u1, y0 + r], [u1, y1 - r], [u1 - r, y1], [u0 + r, y1], [u0, y1 - r], [u0, y0 + r]];

/** A word on each side, read from its own side, its middle at u. */
function word(k: Kit, ox: number, mat: string, text: string, u: number, y: number, h: number, z: (u: number, y: number) => number, by: number, style: { width: number; weight: number; gap: number }): void {
  const w = wordWidth(text, h, style);
  for (const s of SIDES) {
    // on the right the reader sees the nose to the right: x grows to the reader's right
    const flat = letters(text, s > 0 ? ox - u - w / 2 : ox - u + w / 2, y, h, s < 0, style);
    k.m.facets(mat, flat.map((q): Vec3 => [q[0], q[1], s * (z(ox - q[0], q[1]) + by)]), [0, 0, s]);
  }
}

// ---------------------------------------------------------------------------
// the front

function bumper(k: Kit, ox: number): void {
  const y0 = 0.33;
  const y1 = 0.82;
  // the polished face, a little bowed, its ends turned back round the corners
  const plan: Q[] = [[0.02, 0], [0.04, 0.88], [0.07, 1.15], [0.12, 1.22], [0.25, 1.22]];
  const ring: Ring = [...plan.map((q): [number, number] => [ox - q[0], q[1]]), ...plan.slice(1).reverse().map((q): [number, number] => [ox - q[0], -q[1]])];
  ring.reverse();
  k.m.prism("chrome", ring, y0, y1);
  k.m.cap("chrome", ring, y0, false);
  k.keep("chrome", ox - 0.25, ox - 0.02, y0, y1, -1.22, 1.22, 30);
  const xf = ox - 0.02;
  // the tow pin holes and the slot below, the round marker at either end, the plate
  for (const s of SIDES) k.endPanel("alloy", 1, xf - 0.012, ...ord(s * 0.48, s * 0.56), 0.68, 0.76, 0.012, 0.02);
  k.endPanel("seam", 1, xf, -0.09, 0.09, 0.4, 0.485, 0.006, 0.02);
  k.endPanel("plate", 1, xf, -0.155, 0.155, 0.5, 0.655, 0.012, 0.02);
  for (const s of SIDES) k.cylX("marker", ox - 0.23, ox - 0.17, 0.66, s * 1.295, 0.055, 8);
  k.pair("chassis", ox - 0.62, ox - 0.2, 0.65, 0.78, 0.3, 0.415);
}

/** The grille: the deep polished shell with its peaked top, the band under it, the mesh, the vanes, the emblem. */
function grille(k: Kit, ox: number): void {
  const outer: Q[] = [[0.61, 0.83], [0.61, 1.85], [0.597, 1.91], [0.565, 1.95], [0.515, 1.975], [0, 2.07]];
  const inner: Q[] = [[0.535, 0.9], [0.535, 1.81], [0.528, 1.847], [0.513, 1.872], [0.49, 1.888], [0, 1.982]];
  const mid: P = [0.3, 1.4, 0];
  const [uf, uc, ub, ur] = [0.06, 0.085, 0.28, 0.115];
  const edge = (q: Q): Q => [q[0] * 0.968, 1.4 + (q[1] - 1.4) * 0.975];
  for (let i = 0; i + 1 < outer.length; i++) {
    const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i]!, inner[i + 1]!];
    const [e, f] = [edge(a), edge(b)];
    // the front face, its rounded edge, the shell's side running back over the hood
    face(k, ox, "chrome", [[uf, e[1], e[0]], [uf, f[1], f[0]], [uf, d[1], d[0]], [uf, c[1], c[0]]], mid);
    face(k, ox, "chrome", [[uf, e[1], e[0]], [uf, f[1], f[0]], [uc, b[1], b[0]], [uc, a[1], a[0]]], mid);
    face(k, ox, "chrome", [[uc, a[1], a[0]], [uc, b[1], b[0]], [ub, b[1], b[0]], [ub, a[1], a[0]]], mid);
    // the step in to the mesh
    face(k, ox, "seam", [[uf, c[1], c[0]], [uf, d[1], d[0]], [ur, d[1], d[0]], [ur, c[1], c[0]]], [0.09, c[1] * 2 - 1.4 + (i > 0 ? 0.5 : 0), c[0] * 2]);
  }
  // the bar across the foot and the shell's underside and back
  const f0 = edge(outer[0]!);
  face(k, ox, "chrome", [[uf, f0[1], 0], [uf, f0[1], f0[0]], [uf, 0.9, 0.535], [uf, 0.9, 0]], mid);
  face(k, ox, "chrome", [[uf, f0[1], 0], [uf, f0[1], f0[0]], [uc, 0.83, 0.61], [ub, 0.83, 0.61], [ub, 0.83, 0]], mid);
  face(k, ox, "seam", [[uf, 0.9, 0], [uf, 0.9, 0.535], [ur, 0.9, 0.535], [ur, 0.9, 0]], [0.09, 0, 0]);
  face(k, ox, "seam", [[ub, 0.83, 0], ...outer.map((q): P => [ub, q[1], q[0]])], mid);
  // the mesh, the polished band above it, the vanes with their pointed heads
  face(k, ox, "grille", [[ur, 0.9, 0], [ur, 0.9, 0.535], [ur, 1.76, 0.535], [ur, 1.76, 0]], mid);
  face(k, ox, "steel", [[ur, 1.76, 0], [ur, 1.76, 0.535], [ur, 1.81, 0.535], [ur, 1.847, 0.528], [ur, 1.872, 0.513], [ur, 1.888, 0.49], [ur, 1.982, 0]], mid);
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.122;
    const [w, ut] = [0.016, 0.076];
    for (const s of SIDES) k.m.facets("alloy", [[ox - ut, 0.905, z], [ox - ur, 0.905, z + s * w], [ox - ur, 1.75, z + s * w], [ox - ut, 0.905, z], [ox - ur, 1.75, z + s * w], [ox - ut, 1.75, z], [ox - ut, 1.75, z], [ox - ur, 1.75, z + s * w], [ox - ur + 0.004, 1.83, z]], [0.5, 0.05, s]);
  }
  // the emblem standing over the peak: a polished shield with its red disc and three red bars
  const xe = ox - 0.035;
  k.slab("chrome", [[xe, 1.8, -0.035], [xe, 1.8, 0.035], [xe, 1.9, 0.055], [xe, 2.05, 0.078], [xe, 2.12, 0.07], [xe, 2.15, 0.03], [xe, 2.15, -0.03], [xe, 2.12, -0.07], [xe, 2.05, -0.078], [xe, 1.9, -0.055]], [-0.11, 0, 0]);
  const disc = ngon(10, 0.054, 0, 0, 2.062);
  k.m.facets("reflector", disc.slice(1, -1).flatMap((_, i): Vec3[] => [[xe + 0.006, disc[0]![1], disc[0]![0]], [xe + 0.006, disc[i + 1]![1], disc[i + 1]![0]], [xe + 0.006, disc[i + 2]![1], disc[i + 2]![0]]]), [1, 0, 0]);
  for (const z of [-0.03, 0, 0.03]) k.m.facets("reflector", [[xe + 0.006, 1.83, z - 0.009], [xe + 0.006, 1.83, z + 0.009], [xe + 0.006, 1.99, z + 0.009], [xe + 0.006, 1.83, z - 0.009], [xe + 0.006, 1.99, z + 0.009], [xe + 0.006, 1.99, z - 0.009]], [1, 0, 0]);
  k.m.facets("plate", letters("KW", wordWidth("KW", 0.05) / 2, 2.037, 0.05, true).map((q): Vec3 => [xe + 0.011, q[1], q[0]]), [1, 0, 0]);
  k.keep("chrome", ox - 0.28, ox - 0.05, 0.83, 2.0, -0.61, 0.61, 60);
  k.keep("grille", ox - 0.2, ox - 0.03, 0.92, 1.76, -0.52, 0.52, 50);
}

/** The hood: stations of [u, half width, shoulder, crown], a rounded shoulder over a flat side. */
function hood(k: Kit, ox: number): void {
  const st: ReadonlyArray<readonly [number, number, number, number]> = [[0.27, 0.587, 1.91, 2.025], [0.95, 0.65, 1.945, 2.06], [1.72, 0.72, 2.02, 2.1], [1.98, 0.88, 2.05, 2.115]];
  const ring = (q: readonly [number, number, number, number]): P[] => [
    [q[0], 1.0, q[1]], [q[0], q[2] - 0.15, q[1]], [q[0], q[2] - 0.055, q[1] - 0.022], [q[0], q[2] - 0.008, q[1] - 0.075], [q[0], q[2] + 0.012, q[1] - 0.15],
    [q[0], q[3] - 0.004, 0.17], [q[0], q[3] + 0.014, 0.14], [q[0], q[3] + 0.018, 0],
  ];
  for (let i = 0; i + 1 < st.length; i++) {
    const [a, b] = [ring(st[i]!), ring(st[i + 1]!)];
    for (let j = 0; j + 1 < a.length; j++) face(k, ox, "cab", [a[j]!, b[j]!, b[j + 1]!, a[j + 1]!], [st[i]![0], 1.2, 0]);
  }
  face(k, ox, "cab", [...st.map((q): P => [q[0], 1.0, q[1]]), [1.98, 1.0, 0], [0.27, 1.0, 0]], [1, 1.5, 0]);
  k.keep("cab", ox - 1.98, ox - 0.28, 1.0, 2.03, -0.68, 0.68, 55);
  const z = (u: number): number => hoodZ(u);
  // the maker's name on its winged plate, the running number
  mark(k, ox, "alloy", z, [[0.4, 1.69], [0.94, 1.69], [0.89, 1.64], [0.45, 1.64]], 0.005);
  mark(k, ox, "alloy", z, [[0.45, 1.64], [0.89, 1.64], [0.86, 1.615], [0.48, 1.615]], 0.005);
  mark(k, ox, "alloy", z, [[0.6, 1.615], [0.74, 1.615], [0.67, 1.565]], 0.005);
  word(k, ox, "plate", "KENWORTH", 0.67, 1.655, 0.082, z, 0.012, { width: 0.62, weight: 0.24, gap: 0.12 });
  word(k, ox, "plate", "106", 1.36, 1.755, 0.13, z, 0.005, { width: 0.5, weight: 0.2, gap: 0.12 });
}

/** A smooth curve through points, `n` pieces a span. */
function smooth(pts: readonly Q[], n: number): Q[] {
  const out: Q[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (e: 0 | 1): number => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** The swept fenders: lines of [u, y] at growing z over the wheel, the rolled lip and the arch under it. */
function fenders(k: Kit, ox: number): void {
  const LINES: ReadonlyArray<{ z: number; pts: readonly Q[] }> = [
    { z: 0.57, pts: [[0.23, 0.84], [0.23, 1.29], [0.42, 1.355], [0.72, 1.44], [1.02, 1.42], [1.35, 1.24], [1.6, 0.92], [1.7, 0.47]] },
    { z: 0.95, pts: [[0.21, 0.84], [0.21, 1.27], [0.43, 1.32], [0.74, 1.385], [1.03, 1.35], [1.34, 1.15], [1.57, 0.86], [1.66, 0.46]] },
    { z: 1.15, pts: [[0.23, 0.84], [0.28, 1.04], [0.47, 1.215], [0.77, 1.345], [1.03, 1.315], [1.31, 1.12], [1.52, 0.84], [1.63, 0.46]] },
    { z: 1.215, pts: [[0.25, 0.84], [0.32, 0.99], [0.5, 1.145], [0.78, 1.275], [1.02, 1.25], [1.215, 1.075], [1.49, 0.82], [1.61, 0.46]] },
    { z: 1.215, pts: [[0.29, 0.84], [0.365, 0.94], [0.53, 1.07], [0.79, 1.17], [1.02, 1.145], [1.23, 1.03], [1.425, 0.8], [1.515, 0.46]] },
    { z: 0.6, pts: [[0.29, 0.84], [0.365, 0.94], [0.53, 1.07], [0.79, 1.17], [1.02, 1.145], [1.23, 1.03], [1.425, 0.8], [1.515, 0.46]] },
  ];
  const grid = LINES.map((l) => smooth(l.pts, 2).map((q): P => [q[0], q[1], l.z]));
  const n = grid[0]!.length;
  for (let j = 0; j < grid.length; j++) {
    const [a, b] = [grid[j]!, grid[(j + 1) % grid.length]!];
    for (let i = 0; i + 1 < n; i++) {
      // the point inside the shell the faces look away from: between the top's and the arch's lines
      const [t, l] = [grid[0]![i]!, grid[5]![i]!];
      face(k, ox, "cab", [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], [(t[0] + l[0]) / 2, (t[1] + l[1]) / 2, 0.92]);
    }
  }
  for (const i of [0, n - 1]) face(k, ox, "cab", grid.map((l) => l[i]!), [0.8, 1.2, 0.9]);
  for (const s of SIDES) k.keep("cab", ox - 1.62, ox - 0.24, 0.98, 1.36, ...ord(s * 0.62, s * 1.215), 26);
  // the flap behind the wheel
  box(k, ox, "rubber", 1.53, 1.56, 0.15, 0.7, 0.66, 1.19);
  // the lamps: twin rectangular lenses in a hooded chrome pod, the amber line and the polished panel under it
  k.pair("chrome", ox - 0.4, ox - 0.13, 1.01, 1.185, 0.68, 1.1);
  face(k, ox, "chrome", [[0.09, 1.192, 0.67], [0.09, 1.192, 1.11], [0.4, 1.215, 1.11], [0.4, 1.215, 0.67]], [0.2, 1, 0.9]);
  face(k, ox, "chrome", [[0.09, 1.192, 0.67], [0.09, 1.192, 1.11], [0.4, 1.192, 1.11], [0.4, 1.192, 0.67]], [0.2, 2, 0.9]);
  face(k, ox, "seam", [[0.125, 1.025, 0.7], [0.125, 1.025, 1.08], [0.125, 1.17, 1.08], [0.125, 1.17, 0.7]], [0.3, 1.1, 0.9]);
  for (const s of SIDES) for (const z of [0.795, 0.985]) k.endPanel("lampHead", 1, ox - 0.125, ...ord(s * (z - 0.08), s * (z + 0.08)), 1.04, 1.155, 0.012, 0.02);
  for (const s of SIDES) k.endPanel("marker", 1, ox - 0.14, ...ord(s * 0.7, s * 1.08), 0.985, 1.005, 0.006, 0.02);
  for (const s of SIDES) k.slab("alloy", [[ox - 0.13, 0.825, s * 0.63], [ox - 0.13, 0.825, s * 1.17], [ox - 0.18, 0.975, s * 1.13], [ox - 0.18, 0.975, s * 0.63]], [-0.08, 0, 0]);
  // its number again on the right one, in red
  k.m.facets("reflector", letters("106", 1.01, 0.85, 0.1, true, { width: 0.6, weight: 0.2, gap: 0.14 }).map((q): Vec3 => [ox - 0.123 - (q[1] - 0.825) / 3, q[1], q[0]]), [1, 0, 0]);
  // the turn signals on the fenders' crests, amber before and behind under a chrome lid
  box(k, ox, "chrome", 0.8, 0.88, 1.32, 1.375, 1.03, 1.11);
  box(k, ox, "lampAmber", 0.775, 0.905, 1.375, 1.47, 1.015, 1.125);
  box(k, ox, "chrome", 0.765, 0.915, 1.47, 1.485, 1.005, 1.135);
}

// ---------------------------------------------------------------------------
// the cab and the sleeper

/** The cab's plan, front middle to rear corner, at five heights. */
const PLAN: ReadonlyArray<readonly P[]> = [
  [[1.98, 1.06, 0], [1.98, 1.06, 0.45], [2.05, 1.06, 0.845], [2.2, 1.06, 0.955], [3.1, 1.06, 0.975]],
  [[1.78, 2.1, 0], [1.84, 2.1, 0.45], [2.05, 2.1, 0.825], [2.2, 2.1, 0.955 - 0.04 / 1.5], [3.1, 2.1, 0.975 - 0.04 / 1.5]],
  [[1.92, 2.62, 0], [1.97, 2.62, 0.44], [2.14, 2.62, 0.795], [2.2, 2.62, 0.915], [3.1, 2.62, 0.935]],
  [[1.97, 2.77, 0], [2.02, 2.77, 0.42], [2.19, 2.77, 0.76], [2.27, 2.77, 0.87], [3.1, 2.77, 0.895]],
  [[2.12, 2.86, 0], [2.17, 2.86, 0.38], [2.31, 2.86, 0.62], [2.38, 2.86, 0.71], [3.1, 2.86, 0.73]],
];

function cab(k: Kit, ox: number): void {
  const inside: P = [2.6, 2.0, 0];
  for (let i = 0; i + 1 < PLAN.length; i++) for (let j = 0; j < 4; j++) {
    const [a, b] = [PLAN[i]!, PLAN[i + 1]!];
    face(k, ox, "cab", [a[j]!, a[j + 1]!, b[j + 1]!, b[j]!], [inside[0], (a[0]![1] + b[0]![1]) / 2, 0]);
  }
  face(k, ox, "cab", PLAN[4]!.concat([[3.1, 2.86, 0]]), inside);
  face(k, ox, "chassis", PLAN[0]!.concat([[3.1, 1.06, 0]]), inside);
  // the back wall
  face(k, ox, "cab", [[3.1, 1.06, 0], ...PLAN.map((l): P => l[4]!), [3.1, 2.86, 0]], inside);
  k.keep("cab", ox - 3.1, ox - 1.98, 1.06, 2.8, -0.95, 0.95, 70);
  k.lastShell = k.boxes.length - 1;

  // the windscreen's two halves, each bent round to its pillar, the wipers lying on them
  const pane = (j: number, g: number, h: number): P => {
    const [a, b, c, d] = [PLAN[1]![j]!, PLAN[1]![j + 1]!, PLAN[2]![j]!, PLAN[2]![j + 1]!];
    const e = (i: 0 | 1 | 2): number => (a[i] * (1 - g) + b[i] * g) * (1 - h) + (c[i] * (1 - g) + d[i] * g) * h;
    return [e(0) - 0.009, e(1), e(2) + 0.004];
  };
  face(k, ox, "glass", [pane(0, 0.05, 0.08), pane(0, 1, 0.08), pane(0, 1, 0.97), pane(0, 0.05, 0.97)], inside);
  face(k, ox, "glass", [pane(1, 0, 0.08), pane(1, 0.93, 0.08), pane(1, 0.93, 0.97), pane(1, 0, 0.97)], inside);
  k.pane("front", [ox - 1.98, ox - 2.1], [2.14, 2.6], [-0.8, 0.8]);
  for (const s of SIDES) k.rod("trim", [ox - 1.77, 2.13, s * 0.12], [ox - 1.865, 2.45, s * 0.2], 0.011, 3);

  // the visor: a polished drop visor following the windscreen, open underneath
  const lip: P[] = [[1.72, 2.63, 0], [1.78, 2.63, 0.46], [1.97, 2.6, 0.825]];
  const top: P[] = [[1.955, 2.78, 0], [2.005, 2.78, 0.42], [2.18, 2.775, 0.775]];
  for (let j = 0; j < 2; j++) {
    face(k, ox, "alloy", [lip[j]!, lip[j + 1]!, top[j + 1]!, top[j]!], [2.4, 2.4, 0]);
    face(k, ox, "steel", [lip[j]!, lip[j + 1]!, top[j + 1]!, top[j]!].map((p): P => [p[0] + 0.02, p[1] - 0.014, p[2]]), [1.2, 2.95, p2(j)]);
    face(k, ox, "alloy", [lip[j]!, lip[j + 1]!, [lip[j + 1]![0] + 0.02, lip[j + 1]![1] - 0.014, lip[j + 1]![2]], [lip[j]![0] + 0.02, lip[j]![1] - 0.014, lip[j]![2]]], [2.4, 2.75, p2(j)]);
  }
  face(k, ox, "alloy", [lip[2]!, top[2]!, [2.27, 2.77, 0.88], [2.2, 2.56, 0.925]], [2.2, 2.6, 0]);
  k.keep("alloy", ox - 2.1, ox - 1.78, 2.58, 2.78, -0.86, 0.86, 45);
  // five clearance lamps on the roof's edge and the two horns behind them
  for (const z of [-0.62, -0.17, 0, 0.17, 0.62]) {
    const u = 2.06 + Math.abs(z) * 0.24;
    const ring = (h: number): Ring => [[ox - u - 0.13, z - 0.045], [ox - u + h, z - 0.045], [ox - u + h, z + 0.045], [ox - u - 0.13, z + 0.045]];
    k.m.loft("marker", ring(0), 2.8, ring(-0.06), 2.905);
  }
  for (const s of SIDES) {
    k.cylX("chrome", ox - 2.72, ox - 2.24, 3.0, s * 0.44, 0.03, 6);
    k.blk("chrome", ox - 2.24, ox - 2.12, 2.945, 3.055, ...ord(s * 0.355, s * 0.525));
    k.blk("chrome", ox - 2.5, ox - 2.44, 2.86, 3.0, ...ord(s * 0.42, s * 0.46));
  }

  // the door: its bright edge, the window with the low front corner, the handle, the grab rail behind it
  const door: Q[] = [[2.24, 1.25], [2.94, 1.25], [2.99, 1.3], [2.99, 2.49], [2.95, 2.54], [2.3, 2.54], [2.215, 2.44], [2.205, 1.3]];
  outline(k, ox, "alloy", cabZ, door, 0.02, 0.005);
  const by = 0.007;
  mark(k, ox, "glass", cabZ, [[2.25, 1.88], [2.49, 1.88], [2.63, 2.02], [2.27, 2.02]], by);
  mark(k, ox, "glass", cabZ, [[2.27, 2.02], [2.94, 2.02], [2.94, 2.46], [2.91, 2.49], [2.33, 2.49], [2.28, 2.42]], by);
  mark(k, ox, "trim", cabZ, [[2.5, 2.02], [2.515, 2.02], [2.515, 2.49], [2.5, 2.49]], by + 0.004);
  mark(k, ox, "alloy", cabZ, [[2.86, 1.36], [2.95, 1.36], [2.95, 1.56], [2.86, 1.56]], 0.005);
  mark(k, ox, "seam", cabZ, [[2.88, 1.39], [2.93, 1.39], [2.93, 1.53], [2.88, 1.53]], 0.01);
  k.pane("side", [ox - 2.94, ox - 2.27], [2.0, 2.49], [-0.95, 0.95], 20);
  for (const s of SIDES) {
    const z = s * 1.02;
    k.rod("chrome", [ox - 3.05, 1.33, z], [ox - 3.05, 2.45, z], 0.016, 6);
    for (const y of [1.36, 2.42]) k.rod("chrome", [ox - 3.05, y, s * 0.93], [ox - 3.05, y, z], 0.014, 4);
  }
}
/** z of the middle of the windscreen's jth facet. */
const p2 = (j: number): number => (j === 0 ? 0.2 : 0.6);

/** The sleeper and the raised roof that begins over the cab: stations [u, side's half width, foot, side's top, shoulder, brow, crown]. */
function sleeper(k: Kit, ox: number): void {
  const st: ReadonlyArray<readonly [number, number, number, number, number, number, number]> = [
    [2.34, 0.82, 2.7, 2.77, 2.81, 2.855, 2.87],
    [2.72, 0.87, 2.7, 2.8, 2.875, 2.98, 3.01],
    [3.07, 0.92, 2.7, 2.87, 2.98, 3.14, 3.18],
    [3.07, 0.92, 1.06, 2.87, 2.98, 3.14, 3.18],
    [3.2, 0.985, 1.06, 2.93, 3.05, 3.2, 3.24],
    [3.42, 1.07, 1.06, 3.04, 3.15, 3.27, 3.32],
    [4.1, 1.07, 1.06, 3.08, 3.2, 3.36, 3.42],
    [5.3, 1.07, 1.06, 3.08, 3.2, 3.35, 3.405],
    [5.42, 1.03, 1.06, 3.02, 3.14, 3.29, 3.34],
  ];
  const ring = (q: readonly [number, number, number, number, number, number, number]): P[] =>
    [[q[0], q[2], q[1]], [q[0], q[3], q[1]], [q[0], q[4], q[1] - 0.05], [q[0], q[5], q[1] - 0.27], [q[0], q[6] - 0.004, 0.05], [q[0], q[6], 0]];
  for (let i = 0; i + 1 < st.length; i++) {
    if (i === 2) continue;
    const [a, b] = [ring(st[i]!), ring(st[i + 1]!)];
    for (let j = 0; j + 1 < a.length; j++) {
      // the studio roof's dark windows, a pair wrapped round its brow behind the lamps
      const mat = (i === 1 || i === 3) && (j === 2 || j === 3) ? "glass" : "cab";
      face(k, ox, mat, [a[j]!, b[j]!, b[j + 1]!, a[j + 1]!], [st[i]![0], 2.4, 0]);
    }
  }
  const back = ring(st[8]!);
  face(k, ox, "cab", [[5.42, 1.06, 0], ...back], [4, 2, 0]);
  face(k, ox, "cab", [[2.34, 2.7, 0], ...ring(st[0]!)], [4, 2.7, 0]);
  face(k, ox, "chassis", [[3.07, 1.06, 0], ...st.slice(3).map((q): P => [q[0], 1.06, q[1]]), [5.42, 1.06, 0]], [4, 2, 0]);
  k.keep("cab", ox - 5.42, ox - 3.3, 1.06, 3.36, -1.07, 1.07, 72);
  k.keep("cab", ox - 3.32, ox - 2.6, 2.7, 3.1, -0.88, 0.88, 40);
  const z = (): number => SLEEPER.hw;
  // the bunk door with its window and the locker's door below it, each in a bright edge; the roof's side window
  outline(k, ox, "alloy", z, rounded(4.42, 5.08, 1.6, 2.42, 0.07), 0.022, 0.005);
  mark(k, ox, "glass", z, rounded(4.52, 4.98, 1.75, 2.32, 0.06), 0.007);
  outline(k, ox, "alloy", z, rounded(4.42, 5.08, 1.12, 1.52, 0.06), 0.018, 0.005);
  mark(k, ox, "alloy", z, [[4.96, 1.27], [5.01, 1.27], [5.01, 1.4], [4.96, 1.4]], 0.006);
  mark(k, ox, "glass", z, [[3.86, 2.84], [5.14, 2.79], [5.2, 2.84], [5.2, 3.02], [5.14, 3.055], [4.06, 3.055], [3.98, 3.02]], 0.007);
  // the seam where the roof's cap joins the side
  mark(k, ox, "seam", z, [[3.44, 2.655], [5.29, 2.6], [5.29, 2.612], [3.44, 2.667]], 0.005);
  // the clearance lamps on the roof's front edge
  for (const w of [-0.6, -0.17, 0, 0.17, 0.6]) k.blk("marker", ox - 3.62, ox - 3.52, 3.26, Math.abs(w) > 0.5 ? 3.37 : 3.4, w - 0.045, w + 0.045);
  // on the back wall: the lines to the trailer hanging in their loops, the window's blank and the lamp
  k.endPanel("steel", -1, ox - 5.42, -0.22, 0.22, 1.3, 1.62, 0.012, 0.02);
  const lines: ReadonlyArray<readonly [number, string]> = [[-0.15, "reflector"], [0, "seam"], [0.15, "art2"]];
  for (const l of lines) {
    k.rod(l[1], [ox - 5.44, 1.5, l[0]], [ox - 5.52, 1.12, l[0] * 1.3], 0.016, 4);
    k.rod(l[1], [ox - 5.52, 1.12, l[0] * 1.3], [ox - 6.1, 1.1, l[0]], 0.016, 4);
  }
}

// ---------------------------------------------------------------------------
// what hangs on the cab's sides

function fittings(k: Kit, ox: number): void {
  // the polished sill with its row of amber lamps, along the cab and the sleeper
  box(k, ox, "alloy", 1.7, 3.12, 0.97, 1.075, 0.7, 0.99);
  box(k, ox, "alloy", 3.1, 5.38, 0.97, 1.075, 0.7, 1.09);
  const lamp = (u: number): Q[] => [[u - 0.06, 1.02], [u - 0.03, 1.0], [u + 0.03, 1.0], [u + 0.06, 1.02], [u + 0.03, 1.042], [u - 0.03, 1.042]];
  for (const u of [2.12, 2.47, 2.82]) mark(k, ox, "marker", (): number => 0.99, lamp(u), 0.006);
  for (const u of [3.62, 3.96, 4.3, 4.64, 4.98, 5.28]) mark(k, ox, "marker", (): number => 1.09, lamp(u), 0.006);
  // the polished panel behind the front wheel with the maker's red badge
  box(k, ox, "alloy", 1.5, 2.05, 0.5, 0.98, 0.84, 0.9);
  mark(k, ox, "reflector", (): number => 0.9, ngon(8, 0.055, 0, 1.86, 0.85), 0.006);
  mark(k, ox, "reflector", (): number => 0.9, [[1.83, 0.66], [1.89, 0.66], [1.89, 0.78], [1.83, 0.78]], 0.006);

  for (const s of SIDES) {
    // the air cleaner standing at the cowl: the screened head, the bands, the amber lamps on its front
    const [xc, zc, r] = [ox - 1.95, s * 1.045, 0.185];
    const ring = (q: number): Ring => ngon(12, q, Math.PI / 12, xc, zc);
    k.m.prism("chrome", ring(r), 1.25, 1.86, false);
    k.m.prism("steel", ring(r - 0.006), 1.86, 2.0, false);
    k.m.prism("chrome", ring(r + 0.004), 2.0, 2.035);
    k.m.cap("chrome", ring(r), 1.25, false);
    for (const y of [1.42, 1.57, 1.84]) k.m.prism("seam", ring(r + 0.004), y, y + 0.014, false);
    // (the lamps only on the left one)
    if (s < 0) k.blk("chrome", xc + 0.13, xc + 0.2, 1.34, 1.74, zc - 0.02, zc + 0.07);
    if (s < 0) for (const y of [1.39, 1.49, 1.59, 1.69]) k.endPanel("marker", 1, xc + 0.2, zc - 0.012, zc + 0.062, y - 0.037, y + 0.037, 0.008, 0.02);
    // the rubber elbow into the hood and the polished scoop round it
    k.cylZ("rubber", ox - 1.86, 1.72, ...ord(s * 0.7, s * 0.95), 0.1, 10);
    k.blk("chassis", xc - 0.05, xc + 0.05, 1.3, 1.4, ...ord(s * 0.8, s * 0.9));
    k.keep("chrome", xc - r, xc + r, 1.25, 2.03, ...ord(zc - r, zc + r), 24);
  }
  const front: P[] = [[1.42, 1.72, hoodZ(1.42)], [1.49, 1.83, hoodZ(1.49)], [1.52, 1.44, hoodZ(1.52)]];
  const rear: P[] = [[1.73, 1.87, 0.95], [1.73, 1.47, 0.89]];
  const under: P[] = [[1.73, 1.87, 0.71], [1.73, 1.42, 0.71]];
  const hub: P = [1.72, 1.65, 0.6];
  face(k, ox, "alloy", [front[1]!, rear[0]!, rear[1]!, front[2]!, front[0]!], hub);
  face(k, ox, "alloy", [front[1]!, rear[0]!, under[0]!], hub);
  face(k, ox, "alloy", [front[2]!, rear[1]!, under[1]!], hub);
  face(k, ox, "seam", [rear[0]!, rear[1]!, under[1]!, under[0]!], hub);

  for (const s of SIDES) {
    // the mirrors: the head on its tube frame braced to the visor's corner and the cowl, the round one under it
    const [xm, zm] = [ox - 2.36, s * 1.27];
    k.blk("chrome", xm - 0.035, xm + 0.035, 2.06, 2.52, ...ord(s * 1.185, s * 1.355));
    k.m.facets("glass", [[xm - 0.04, 2.08, s * 1.2], [xm - 0.04, 2.08, s * 1.34], [xm - 0.04, 2.5, s * 1.34], [xm - 0.04, 2.08, s * 1.2], [xm - 0.04, 2.5, s * 1.34], [xm - 0.04, 2.5, s * 1.2]], [-1, 0, 0]);
    k.cylX("chrome", xm - 0.02, xm + 0.03, 1.95, zm, 0.085, 8);
    const [a, b, c]: [Vec3, Vec3, Vec3] = [[ox - 2.2, 2.6, s * 0.9], [xm, 2.6, zm], [ox - 2.12, 2.03, s * 0.84]];
    k.m.rod("chrome", a, b, 0.014, 4, false);
    k.m.rod("chrome", b, [xm, 1.9, zm], 0.014, 4, false);
    k.m.rod("chrome", c, [xm, 2.02, zm], 0.014, 4, false);
    k.m.rod("chrome", [ox - 2.2, 2.58, s * 0.9], [ox - 2.28, 2.03, s * 1.1], 0.012, 4, false);

    // the stack: the pipe, its heat shield with two fields of holes, the mitred top turned back, the elbow under it
    const [xs, zs, rs] = [ox - 3.27, s * 1.115, 0.14];
    k.m.prism("chrome", ngon(10, 0.072, Math.PI / 10, xs, zs), 2.6, 3.78, false);
    k.rod("chrome", [xs, 3.76, zs], [xs - 0.035, 3.92, zs], 0.072, 10);
    k.rod("chrome", [xs - 0.032, 3.905, zs], [xs - 0.115, 4.049, zs], 0.0715, 10);
    k.cylY("chrome", xs, zs, 1.0, 2.66, rs, 12);
    k.m.cap("chrome", ngon(12, rs, Math.PI / 12, xs, zs), 1.0, false);
    k.rod("steel", [xs, 1.02, zs], [xs, 0.86, zs - s * 0.04], 0.065, 8);
    k.rod("steel", [xs, 0.88, zs - s * 0.03], [xs - 0.12, 0.76, s * 0.86], 0.065, 8);
    for (let i = -2; i <= 2; i++) {
      const g = (i * Math.PI) / 6;
      const n: Vec3 = [Math.sin(g), 0, s * Math.cos(g)];
      const rr = rs * Math.cos(Math.PI / 12) + 0.003;
      for (let j = 0; j < 11; j++) {
        if (j === 5) continue;
        const y = 1.42 + j * 0.088 + (i % 2 ? 0.044 : 0);
        const dot = (d: number, e: number): Vec3 => [xs + rr * n[0] + d * n[2] * s, y + e, zs + rr * n[2] - d * n[0] * s];
        const [p, q, t, w] = [dot(-0.019, 0), dot(0, -0.021), dot(0.019, 0), dot(0, 0.021)];
        k.m.facets("seam", [p, q, t, p, t, w], n);
      }
    }
    k.keep("chrome", xs - 0.12, xs + 0.12, 1.0, 2.66, ...ord(s * 1.0, s * 1.25), 18);
    k.keep("chrome", xs - 0.07, xs + 0.07, 2.66, 4.05, ...ord(zs - 0.07, zs + 0.07), 30);

    // the step box: the upper tread, the riser leaning out to the lower one, the end plates
    const [x0, x1] = [ox - 3.2, ox - 2.08];
    const riser: Ring = [[s * 0.72, 0.42], [s * 1.1, 0.42], [s * 1.04, 0.9], [s * 0.72, 0.9]];
    k.m.sweep("alloy", "x", riser, x0, riser, x1);
    k.blk("alloy", x0 - 0.02, x1 + 0.02, 0.9, 0.945, ...ord(s * 0.72, s * 1.17));
    k.blk("alloy", x0 - 0.02, x1 + 0.02, 0.36, 0.4, ...ord(s * 0.95, s * 1.235));
    for (const h of [0.95, 0.405]) k.m.facets("steel", [[x0 + 0.05, h, s * (h > 0.5 ? 1.0 : 1.1)], [x1 - 0.05, h, s * (h > 0.5 ? 1.0 : 1.1)], [x1 - 0.05, h, s * (h > 0.5 ? 1.14 : 1.22)], [x0 + 0.05, h, s * (h > 0.5 ? 1.0 : 1.1)], [x1 - 0.05, h, s * (h > 0.5 ? 1.14 : 1.22)], [x0 + 0.05, h, s * (h > 0.5 ? 1.14 : 1.22)]], [0, 1, 0]);
    for (const x of [x0 - 0.01, x1 + 0.01]) k.slab("steel", [[x, 0.9, s * 0.74], [x, 0.9, s * 1.14], [x, 0.78, s * 1.13], [x, 0.4, s * 1.22], [x, 0.4, s * 0.74]], [x < x1 ? -0.012 : 0.012, 0, 0]);
    k.keep("alloy", x0, x1, 0.38, 0.93, ...ord(s * 0.74, s * 1.15), 22);

    // the fuel tank under the sleeper: its straps, the filler cap, the tray along its foot
    k.cylX("alloy", ox - 5.2, ox - 3.4, 0.68, s * 0.895, 0.295, 14);
    const strap: Ring = ngon(14, 0.3, Math.PI / 14, s * 0.895, 0.68);
    for (const u of [3.75, 4.45, 5.0]) k.m.sweep("trim", "x", strap, ox - u - 0.022, strap, ox - u + 0.022, false);
    k.slab("alloy", [[ox - 3.36, 0.36, s * 1.235], [ox - 5.24, 0.36, s * 1.235], [ox - 5.24, 0.43, s * 1.05], [ox - 3.36, 0.43, s * 1.05]], [0, -0.03, 0]);
    k.keep("alloy", ox - 5.2, ox - 3.4, 0.4, 0.95, ...ord(s * 0.66, s * 1.17), 20);
  }
}

/** The W900L's cab, in place of the kit's US hood cab. */
export function w900Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  void c;
  const ox = p.ox;
  k.m.scope("bumper", () => bumper(k, ox));
  k.m.scope("grille", () => grille(k, ox));
  k.m.scope("hood", () => hood(k, ox));
  k.m.scope("fenders", () => fenders(k, ox));
  k.m.scope("cab", () => cab(k, ox));
  k.m.scope("sleeper", () => sleeper(k, ox));
  k.m.scope("side fittings", () => fittings(k, ox));
  // the radiator and the engine under the hood, inside the steered tyres' sweep
  k.blk("trim", ox - 1.9, ox - 0.29, 0.62, 1.02, -0.42, 0.42);
  k.blk("alloy", ox - 5.95, ox - 5.4, p.frame - 0.005, p.frame + 0.02, -0.55, 0.55);
  return { back: ox - SLEEPER.u1, top: SLEEPER.top, hw: 1.22, front: ox - 0.02, steps: ox - 5.3, roof: ox - 2.12 };
}

// ---------------------------------------------------------------------------
// the chassis behind the cab

/** The tractor's running gear, quarter fenders, flaps and tail (TruckSpec.ownFittings.truck). */
export function w900Tractor(k: Kit, f: OwnFittingsAt): void {
  const c = k.spec.chassis;
  const ox = f.ox;
  const r = f.r;
  const ay = axleY(r);
  const front = ox - c.axles[0]!.at;
  const drives = c.axles.slice(1).map((a) => ox - a.at);
  const under = c.frame - 0.28;
  k.m.scope("running gear", () => {
    // the front axle's beam and springs, the drive axles' springs, air bags, shafts and drums
    k.blk("chassis", front - 0.07, front + 0.07, ay - 0.14, ay + 0.03, -0.7, 0.7);
    k.pair("chassis", front - 0.6, front + 0.6, under - 0.07, under + 0.01, 0.28, 0.37);
    for (const x of drives) {
      k.pair("chassis", x - 0.5, x + 0.5, ay + 0.03, ay + 0.13, 0.3, 0.42);
      for (const s of SIDES) k.cylY("rubber", x - 0.36, s * 0.36, ay + 0.1, under + 0.02, 0.12, 8);
      k.m.cap("chassis", ngon(8, 0.2, Math.PI / 8, x, 0), ay - 0.2, false);
    }
    k.m.rod("steel", [front - 1.4, 0.8, 0], [drives[0]!, ay + 0.05, 0], 0.055, 6, false);
    k.m.rod("steel", [drives[0]!, ay + 0.05, 0], [drives[1]!, ay + 0.05, 0], 0.05, 6, false);
    // the air tanks beside the frame ahead of the drive wheels
    for (const s of SIDES) k.cylX("chassis", drives[0]! + 0.66, ox - 5.28, 0.72, s * 0.6, 0.13, 6);
  });
  k.m.scope("quarter fenders", () => {
    // a polished quarter fender ahead of the first drive wheel, a flap behind the last
    const n = 5;
    const arc = (rad: number): Ring => Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const g = ((4 + (76 * i) / n) * Math.PI) / 180;
      return [drives[0]! + rad * Math.cos(g), ay + Math.min(0.585 + rad - r - 0.06, rad * Math.sin(g))];
    });
    const [a, b] = [arc(r + 0.09), arc(r + 0.06)];
    for (const s of SIDES) {
      const [zi, zo] = [s * 0.56, s * 1.215];
      for (let i = 0; i < n; i++) {
        k.m.quad("alloy", [a[i]![0], a[i]![1], Math.max(zi, zo)], [a[i + 1]![0], a[i + 1]![1], Math.max(zi, zo)], [b[i + 1]![0], b[i + 1]![1], Math.max(zi, zo)], [b[i]![0], b[i]![1], Math.max(zi, zo)]);
        k.m.quad("alloy", [a[i + 1]![0], a[i + 1]![1], Math.min(zi, zo)], [a[i]![0], a[i]![1], Math.min(zi, zo)], [b[i]![0], b[i]![1], Math.min(zi, zo)], [b[i + 1]![0], b[i + 1]![1], Math.min(zi, zo)]);
        k.m.facets("alloy", quad3(a, i, zi, zo), [1, 1, 0]);
        k.m.facets("alloy", quad3(b, i, zi, zo), [-1, -1, 0]);
      }
      k.slab("rubber", [[a[0]![0] - 0.006, 0.2, zi], [a[0]![0] - 0.006, 0.2, zo], [a[0]![0] - 0.006, a[0]![1] + 0.03, zo], [a[0]![0] - 0.006, a[0]![1] + 0.03, zi]], [-0.018, 0, 0]);
      k.blk("rubber", drives[1]! - r - 0.13, drives[1]! - r - 0.11, 0.2, 0.98, ...ord(s * 0.6, s * 1.19));
      k.blk("chassis", drives[1]! - r - 0.14, drives[1]! - r - 0.1, 0.96, 1.0, ...ord(s * 0.4, s * 1.19));
    }
  });
  k.m.scope("tail", () => {
    const xr = ox - c.length;
    k.blk("chassis", xr - 0.02, xr + 0.08, under - 0.1, c.frame - 0.02, -0.62, 0.62);
    for (const s of SIDES) {
      k.endPanel("lampTail", -1, xr - 0.02, ...ord(s * 0.34, s * 0.46), under - 0.05, under + 0.07, 0.014);
      k.endPanel("lampAmber", -1, xr - 0.02, ...ord(s * 0.48, s * 0.6), under - 0.05, under + 0.07, 0.014);
    }
    k.endPanel("plate", -1, xr - 0.02, -0.16, 0.16, under - 0.06, under + 0.1, 0.012);
  });
}

/** The two triangles of an arc's ith strip across z. */
const quad3 = (a: Ring, i: number, zi: number, zo: number): Vec3[] => {
  const [p, q] = [a[i]!, a[i + 1]!];
  return [[p[0], p[1], zi], [q[0], q[1], zi], [q[0], q[1], zo], [p[0], p[1], zi], [q[0], q[1], zo], [p[0], p[1], zo]];
};

// ---------------------------------------------------------------------------
// the wheels

interface Row { d: number; r: number; mat: string }

/** Rings about the axle: depth out from the inner face `zi`, radius, the material filling up to the row. */
function lathe(k: Kit, x: number, y: number, zi: number, f: number, rows: readonly Row[], n: number): void {
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1]!;
    const q = rows[i]!;
    for (let j = 0; j < n; j++) {
      const a = ((j - 0.5) * 2 * Math.PI) / n;
      const b = ((j + 0.5) * 2 * Math.PI) / n;
      const pt = (o: Row, g: number): Vec3 => [x + o.r * Math.cos(g), y + o.r * Math.sin(g), zi + f * o.d];
      const m = (a + b) / 2;
      const out: Vec3 = [(q.d - p.d) * Math.cos(m), (q.d - p.d) * Math.sin(m), f * (p.r - q.r)];
      if (p.r > 0) k.m.facets(q.mat, [pt(p, a), pt(p, b), pt(q, b)], out);
      if (q.r > 0) k.m.facets(q.mat, [pt(p, a), pt(q, b), pt(q, a)], out);
    }
  }
}

/** A polished ten-hole disc wheel: the steered one bulging out round its hub, a drive wheel's dished deep behind its rim. */
export function w900Wheel(k: Kit, x: number, r: number, z0: number, z1: number, w: WheelPlace): void {
  const ay = axleY(r);
  const W = z1 - z0;
  const f = w.side;
  const zi = f > 0 ? z0 : z1;
  const row = (d: number, q: number, mat: string): Row => ({ d, r: q * r, mat });
  if (!w.outer) {
    lathe(k, x, ay, zi, f, [row(0, 0, "rubber"), row(0, 1, "rubber"), row(W + 0.05, 1, "rubber")], TYRE_SIDES);
    return;
  }
  const wall = w.steer ? [row(0, 0, "rubber")] : [];
  lathe(k, x, ay, zi, f, [...wall, row(0, 1, "rubber"), row(W - 0.045, 1, "rubber"), row(W, 0.93, "rubber"), row(W - 0.004, 0.59, "rubber")], TYRE_SIDES);
  const side = f < 0 ? "left" : "right";
  k.m.spin(w.steer ? `wheel-front-${side}-spin` : `wheel-rear-${w.nth}-${side}`, [x, ay, (z0 + z1) / 2], () => {
    // the disc's flat ring with the holes, the nuts' ring, the hub
    const disc = w.steer ? W - 0.025 : W - 0.13;
    const seat = w.steer ? W - 0.002 : W - 0.115;
    lathe(k, x, ay, zi, f, [
      row(W - 0.02, 0.615, "chrome"), row(W + 0.009, 0.6, "chrome"), row(W - 0.004, 0.575, "alloy"), row(disc, w.steer ? 0.555 : 0.53, "steel"),
      row(disc, 0.39, "chrome"), row(seat, 0.36, "alloy"), row(seat, 0.2, "chrome"),
    ], w.steer ? 16 : 12);
    const reach = w.steer ? W + 0.03 : W - 0.02;
    lathe(k, x, ay, zi, f, [row(seat - 0.01, 0.205, "chrome"), row(reach, 0.185, "alloy"), row(reach + 0.025, w.steer ? 0.12 : 0, "chrome"), ...(w.steer ? [row(reach + 0.035, 0, "chrome")] : [])], 10);
    for (let i = 0; i < 10; i++) {
      const g = ((i + 0.5) * Math.PI) / 5;
      const hole = ngon(w.steer ? 8 : 6, 0.066 * r, g, x + (w.steer ? 0.472 : 0.458) * r * Math.cos(g), ay + (w.steer ? 0.472 : 0.458) * r * Math.sin(g));
      const z = zi + f * (disc + 0.004);
      const tris: Vec3[] = [];
      for (let j = 1; j + 1 < hole.length; j++) tris.push([hole[0]![0], hole[0]![1], z], [hole[j]![0], hole[j]![1], z], [hole[j + 1]![0], hole[j + 1]![1], z]);
      k.m.facets("seam", tris, [0, 0, f]);
      // the nut under its polished cap
      const cx = x + 0.28 * r * Math.cos(g);
      const cy = ay + 0.28 * r * Math.sin(g);
      const e = ngon(w.steer ? 4 : 3, 0.024, g, cx, cy);
      const tip: Vec3 = [cx, cy, zi + f * (seat + 0.045)];
      for (let j = 0; j < e.length; j++) {
        const q = e[(j + 1) % e.length]!;
        k.m.facets("chrome", [[e[j]![0], e[j]![1], zi + f * (seat - 0.003)], [q[0], q[1], zi + f * (seat - 0.003)], tip], [(e[j]![0] + q[0]) / 2 - cx, (e[j]![1] + q[1]) / 2 - cy, f * 0.01]);
      }
    }
  });
}

const ROLLING: readonly string[] = ["wheel-front-left-spin", "wheel-front-right-spin", "wheel-rear-1-left", "wheel-rear-1-right", "wheel-rear-2-left", "wheel-rear-2-right"];
/** Adds the rolling clip to a built tractor whose wheels w900Wheel drew. */
export function rollW900(m: MeshBuilder, r: number): MeshBuilder {
  rollWheels(m, [...ROLLING], 2 * r);
  return m;
}
