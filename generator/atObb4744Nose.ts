// The cab of the OBB class 4744 (Siemens Desiro ML), measured with cameras fitted jointly to six photographs of the
// class (assets/obb-4744/SOURCES.md; most points within 4 px). Heights above the rail, d metres behind the
// coupler's face, z across.
//
// A white shell rises in one round arc from the lamps to the roof, 2.6 m behind the coupler, and swells from
// 0.93 m half width at the red frame to the full body. Between the frame's two nearly parallel strips lies the
// sunken black screen with the windscreen, the display, the roof lamp and the number; over it stands a curved
// dark visor. Below: the white panel with the railway's letters, the red lip with the lamp units, the open
// coupler between ribbed buffer blocks, the wide plough.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { OBB_WIDTH, obbMark } from "./atObb5022Nose.ts";

export type At = (d: number) => number;

/** The body's half width, the skirt's hem and top, the paint's edges, the side's upright top; the section over it to the deck, [y, z]. */
export const BODY = { W: 1.41, B: 0.56, A: 0.98, S: 3.18, deck: 3.62 } as const;
export const SECTION: Pt[] = [[BODY.S - 0.02, BODY.W + 0.002], [3.34, 1.372], [3.52, 1.27], [3.56, 1.2], [3.6, 0.75], [BODY.deck, 0]];
/** The blend from red over orange to red, in flat bands: their edges. */
export const LOW = 1.29, MID = 1.58, HIGH = 1.9, TOP = 2.35;
/** The cab's joint with the body kit's own section. */
export const JOIN = 2.66;
/** The white over the red: from the front's corner back to the first window. */
export const LINE: Pt[] = [[0.5, 1.945], [0.7, 1.95], [1.15, 1.99], [1.67, 2.065], [2.65, 2.2], [3.32, 2.265], [4.45, TOP]];
/** The cab side's window: the front edge's arch, the raked rear edge, the foot. */
const ARCH: Pt[] = [[1.86, 2.1], [1.94, 2.34], [2.06, 2.61], [2.26, 2.84], [2.46, 2.98], [2.67, 3.045], [2.95, 3.07], [3.52, 3.07], [3.6, 3.04]];
const FOOT: Pt[] = [[1.86, 2.095], [2.61, 2.19], [3.33, 2.285], [3.6, 3.03]];

// ---------------------------------------------------------------------------
// tables

/** The front, station by station: the centre line [d, y], the screen's edge and the frame's outer edge [d, y, z] (under the frame both lie on one bow). */
const row = (mid: Pt, inner: Vec3, outer: Vec3): { mid: Pt; inner: Vec3; outer: Vec3 } => ({ mid, inner, outer });
const on = (y: number, mid: number, d: number, z: number): { mid: Pt; inner: Vec3; outer: Vec3 } => row([mid, y], [mid + (d - mid) * 0.8, y, z * 0.9], [d, y, z]);
const STATIONS = [
  on(1.555, 0.51, 0.6, 0.86), on(1.72, 0.525, 0.635, 0.865), on(HIGH, 0.55, 0.67, 0.872), on(1.945, 0.56, 0.69, 0.877), on(2.12, 0.62, 0.74, 0.893), on(2.32, 0.7, 0.82, 0.915),
  row([0.95, 2.42], [1.03, 2.42, 0.81], [0.87, 2.42, 0.92]),
  row([1.045, 2.6], [1.13, 2.6, 0.81], [0.955, 2.6, 0.927]),
  row([1.16, 2.8], [1.25, 2.8, 0.812], [1.05, 2.8, 0.93]),
  row([1.29, 3.0], [1.38, 3.0, 0.818], [1.18, 3.0, 0.932]),
  row([1.45, 3.21], [1.54, 3.2, 0.825], [1.345, 3.2, 0.933]),
  row([1.62, 3.42], [1.71, 3.4, 0.833], [1.57, 3.4, 0.933]),
  row([1.8, 3.59], [1.9, 3.55, 0.84], [1.78, 3.55, 0.933]),
  row([1.99, 3.75], [2.11, 3.7, 0.846], [2.05, 3.7, 0.932]),
  row([2.17, 3.87], [2.31, 3.8, 0.85], [2.31, 3.8, 0.931]),
  row([2.45, 3.96], [2.58, 3.86, 0.86], [2.62, 3.868, 0.93]),
];
/** The stations of the red's top edge, of the frame's foot and the screen's, of the windscreen's head. */
const WHITE = 3, BAR = 5, SCREEN = 6, HEAD = 10;
/** Columns of the front by share of the way from the middle to the screen's edge. */
const SHARES: readonly number[] = [0, 0.3, 0.6, 0.93, 1];

/** The half width where the cab has reached the body's section, by height; over the roof's edge the shell's own shoulder. */
const SHOULDER: Pt[] = [[BODY.S, BODY.W], [3.31, 1.362], [3.51, 1.25], [3.73, 1.08], [3.868, 0.93]];
const fullHalf = (y: number): number => (y <= BODY.S ? BODY.W : edgeAt(SHOULDER.map((p): Pt => [p[0], p[1]]), y));
/** Where along the car the shell reaches it. */
const REACH: Pt[] = [[0.5, 1.45], [1.55, 1.45], [1.95, 1.56], [2.42, 1.76], [2.7, 2.0], [3.0, 2.38], [3.18, 2.62], [4, 2.62]];
const reach = (y: number): number => edgeAt(REACH.map((p): Pt => [p[0], p[1]]), y);
/** The shell's half width d behind the coupler at height y, swelling from the front's corner [d, z]. */
const swell = (d0: number, z0: number, y: number, d: number): number => {
  const s = Math.max(0, Math.min(1, (d - d0) / Math.max(0.02, reach(y) - d0)));
  return z0 + (fullHalf(y) - z0) * (1 - (1 - s) ** 2.4);
};
/** The seams: the shell's edge from the frame's foot back and up in an arch to the roof; the lamp unit's line; both [d, y]. */
const CUT: Pt[] = [[0.82, 2.35], [1.0, 2.39], [1.2, 2.43], [1.4, 2.455], [1.54, 2.485], [1.7, 2.65], [1.9, 2.81], [2.1, 2.935], [2.35, 3.055], [2.61, 3.14]];
const LAMP_LINE: Pt[] = [[0.62, 1.565], [0.8, 1.585], [1.0, 1.615], [1.25, 1.655], [1.5, 1.695], [1.67, 1.715]];

/** The buffer blocks: front, back, foot, head, inner side, outer side ahead and behind. */
const BUFFER = { d: 0.48, back: 0.82, y0: 0.79, y1: 1.32, z0: 0.63, z1: 1.02, z2: 1.12 } as const;
const PLOUGH_TOP: Vec3[] = [[0.5, 0.71, 0], [0.62, 0.71, 0.6], [0.92, 0.7, 1.12], [1.42, 0.66, 1.3]];
const PLOUGH_FOOT: Vec3[] = [[0.55, 0.3, 0], [0.76, 0.3, 0.55], [1.06, 0.31, 0.96], [1.3, 0.5, 1.12]];

// ---------------------------------------------------------------------------
// drawing on grids

type Grid = Vec3[][];
interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** The grid's cells in [d, y, z], each split along its shorter diagonal, facing `turn` times (along the rows x along the columns); `paint` names the cell's colour ("" leaves it open). */
function cells(g: Grid, turn: number, paint: (i: number, j: number) => string): Tri[] {
  const out: Tri[] = [];
  const add = (mat: string, a: Vec3, b: Vec3, c: Vec3): void => {
    const q = cross(minus(b, a), minus(c, a)), l = length(q);
    if (l > 1e-7) out.push({ mat, p: [a, b, c], n: [(q[0] * turn) / l, (q[1] * turn) / l, (q[2] * turn) / l] });
  };
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (length(minus(a, c)) <= length(minus(b, d))) { add(mat, a, b, c); add(mat, a, c, d); }
    else { add(mat, a, b, d); add(mat, b, c, d); }
  }
  return out;
}
/** Triangles drawn on side s. */
function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}
/** The part of a convex polygon on the left of a - b. */
function clip(poly: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= 0) out.push(p);
    if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
function areaOf(p: readonly Pt[]): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
/** Convex polygons laid `proud` on a skin's triangles on side s, cut along its folds: [z, y] seen from ahead (`axis` 2, z positive) or [d, y] seen from the side (`axis` 0). */
function lay(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], axis: 0 | 2, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  for (const t of skin) {
    const flat = t.p.map((p): Pt => [p[axis], p[1]]);
    const whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      let q: Pt[] = poly.map((p) => p);
      if (areaOf(q) < 0) q = q.map((_, i) => q[q.length - 1 - i]!);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-6) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
        // one direction for every facet, so that the pieces meet without a crack
        const u: Pt = axis === 2 ? [0.95, 0.1] : [0.6, 1];
        return [X(a[0] * k0 + b[0] * k1 + c[0] * k2 - u[0] * proud), a[1] * k0 + b[1] * k1 + c[1] * k2 + 0.4 * proud, s * (a[2] * k0 + b[2] * k1 + c[2] * k2 + u[1] * proud)];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
    }
  }
}
export const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)]);
export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** The quads between two curves [d, y] over their common span, cut at the knots of both. */
export function between(low: readonly Pt[], high: readonly Pt[]): Pt[][] {
  const a = Math.max(low[0]![0], high[0]![0]), b = Math.min(low[low.length - 1]![0], high[high.length - 1]![0]);
  const ks = [...new Set([a, b, ...low.map((p) => p[0]), ...high.map((p) => p[0])])].filter((d) => d >= a - 1e-9 && d <= b + 1e-9).sort((p, q) => p - q), out: Pt[][] = [];
  const lo = low.map((p): Pt => [p[0], p[1]]), hi = high.map((p): Pt => [p[0], p[1]]);
  for (let i = 0; i + 1 < ks.length; i++) {
    const p = ks[i]!, q = ks[i + 1]!;
    if (q - p < 1e-6) continue;
    const l: Pt = [edgeAt(lo, p), edgeAt(lo, q)], h: Pt = [edgeAt(hi, p), edgeAt(hi, q)];
    if (h[0] - l[0] < 1e-6 && h[1] - l[1] < 1e-6) continue;
    out.push(h[0] - l[0] < 1e-6 ? [[p, l[0]], [q, l[1]], [q, h[1]]] : h[1] - l[1] < 1e-6 ? [[p, l[0]], [q, l[1]], [p, h[0]]] : [[p, l[0]], [q, l[1]], [q, h[1]], [p, h[0]]]);
  }
  return out;
}
/** A line `w` wide along a curve [d, y]. */
function ribbon(c: readonly Pt[], w: number): Pt[][] {
  const off = c.map((_, i): Pt => { const a = c[Math.max(0, i - 1)]!, b = c[Math.min(c.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [((b[1] - a[1]) / l) * (w / 2), (-(b[0] - a[0]) / l) * (w / 2)]; });
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < c.length; i++) { const a = c[i]!, b = c[i + 1]!, u = off[i]!, v = off[i + 1]!; out.push([[a[0] - u[0], a[1] - u[1]], [a[0] + u[0], a[1] + u[1]], [b[0] + v[0], b[1] + v[1]], [b[0] - v[0], b[1] - v[1]]]); }
  return out;
}
/** A flat polygon on the upright side. */
export function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (BODY.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
export function rounded(d0: number, d1: number, y0: number, y1: number, r: number): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= 3; i++) { const a = ((k[2] + 30 * i) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}

// ---------------------------------------------------------------------------
// the surfaces

const FRONT: Grid = STATIONS.map((q, i) => [...SHARES.map((f): Vec3 => {
  // under the frame the whole width is one bow, over it the screen's own
  const lower = i <= BAR, p = 2.2, k = lower ? f * 0.9 : f, to = lower ? q.outer : q.inner;
  return [q.mid[0] + (to[0] - q.mid[0]) * k ** p, q.mid[1] + (to[1] - q.mid[1]) * k * k, to[2] * k];
}), q.outer]);
/** The flank's columns by share of the way from the front's corner to the full width; the last at the joint. */
const FLANK_T: readonly number[] = [0, 0.07, 0.16, 0.28, 0.44, 0.65, 1];
const flankRow = (d0: number, y: number, z0: number): Vec3[] => [...FLANK_T.map((t): Vec3 => { const d = d0 + (reach(y) - d0) * t; return [d, y, swell(d0, z0, y, d)]; }), [JOIN, y, fullHalf(y)]];
const FLANK: Grid = STATIONS.map((q) => flankRow(q.outer[0], q.outer[1], q.outer[2]));
/** Under the lamp unit's line: the red corner over the buffer block, the side behind it, down to the skirt's hem. */
const FOOT_D = BUFFER.back - 0.005;
const CORNER: Grid = [BUFFER.y1, 1.555].map((y): Vec3[] => [[0.665, y, 0.655], [0.625, y, 0.76], ...flankRow(0.6, y, 0.86)]);
/** The hem: from the block back it falls, then climbs to the bogie's opening. */
const HEM: Pt[] = [[FOOT_D, 0.745], [1.7, 0.655], [1.88, 0.64], [2.1, 0.8], [2.4, 0.86], [JOIN, 0.87]];
const LOWER_D: readonly number[] = [FOOT_D, 0.92, 1.05, 1.22, 1.45, 1.7, 1.88, 2.1, 2.4, JOIN];
const lowerRow = (y: (d: number) => number): Vec3[] => LOWER_D.map((d): Vec3 => [d, y(d), swell(0.6, 0.86, 1.3, d)]);
const LOWER: Grid = [lowerRow((d) => edgeAt(HEM, d)), lowerRow(() => BODY.A), lowerRow(() => LOW), lowerRow(() => BUFFER.y1)];

const FLANK_SKIN: readonly Tri[] = [...cells(FLANK, -1, () => "flank"), ...cells(CORNER, -1, () => "flank"), ...cells(LOWER, -1, () => "flank")];
const FRONT_SKIN: readonly Tri[] = cells(FRONT, -1, () => "front");
const PANEL_SKIN: readonly Tri[] = cells(FRONT.slice(0, BAR + 1), -1, () => "front");
const SCREEN_SKIN: readonly Tri[] = cells(FRONT.slice(SCREEN).map((r) => r.slice(0, SHARES.length)), -1, () => "front");

/** The front at half width z and height y, `proud` off it, in [d, y, z]. */
function onFront(z: number, y: number, proud: number): Vec3 {
  const a = Math.abs(z);
  for (const t of FRONT_SKIN) {
    const f = t.p.map((p): Pt => [p[2], p[1]]), w = areaOf(f);
    if (Math.abs(w) < 1e-9) continue;
    const k1 = areaOf([f[0]!, [a, y], f[2]!]) / w, k2 = areaOf([f[0]!, f[1]!, [a, y]]) / w, k0 = 1 - k1 - k2;
    if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
    return [t.p[0]![0] * k0 + t.p[1]![0] * k1 + t.p[2]![0] * k2 + t.n[0] * proud, y + t.n[1] * proud, z];
  }
  return [1, y, z];
}

// ---------------------------------------------------------------------------
// the parts

const quadOf = (m: MeshBuilder, X: At, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d].map((p): Vec3 => [X(p[0]), p[1], p[2]]), n);

function skins(m: MeshBuilder, X: At, e: number): void {
  const last = SHARES.length - 1;
  for (const s of [1, -1]) {
    m.scope("front", () => put(m, X, e, cells(FRONT, -1, (i, j) => {
      if (i < WHITE) return i < 2 ? "orange" : "red";
      if (i < BAR) return "white";
      if (i < SCREEN || j === last) return "frameRed";
      return i < HEAD && j < 3 ? "screenGlass" : "faceBlack";
    }), s));
    m.scope("shell", () => put(m, X, e, cells(FLANK, -1, (i) => (i < 2 ? "orange" : i < WHITE ? "red" : "white")), s));
    m.scope("lower corner", () => {
      put(m, X, e, cells(CORNER, -1, () => "orangeLow"), s);
      put(m, X, e, cells(LOWER, -1, (i) => (i === 0 ? "skirt" : i === 1 ? "redLow" : "orangeLow")), s);
      // the step under the lamp unit, the corner's inner edge over the coupler
      const t = CORNER[1]!;
      for (let j = 0; j < 2; j++) { const a = t[j]!, b = t[j + 1]!; quadOf(m, X, "seamDark", [a[0] - 0.05, a[1] - 0.002, s * a[2]], [b[0] - 0.05, b[1] - 0.002, s * b[2]], [b[0], b[1] - 0.002, s * b[2]], [a[0], a[1] - 0.002, s * a[2]], [0, -1, 0]); }
    });
  }
  // the floor under the cab, between the hems
  m.scope("floor", () => {
    const y = (d: number): number => Math.min(edgeAt(HEM, d), d < 1.4 ? 0.675 : 9);
    for (let i = 0; i + 1 < LOWER_D.length; i++) {
      const a = LOWER_D[i]!, b = LOWER_D[i + 1]!, za = LOWER[0]![i]![2], zb = LOWER[0]![i + 1]![2];
      quadOf(m, X, "under", [a, y(a), -za], [b, y(b), -zb], [b, y(b), zb], [a, y(a), za], [0, -1, 0]);
    }
  });
  // the shell stands over the body's roof: its rear edge
  m.scope("shell edge", () => {
    const rim: Pt[] = [...SHOULDER.slice(1), [3.96, 0.45], [3.99, 0]], foot = 3.5;
    for (const s of [1, -1]) for (let i = 1; i + 1 < rim.length; i++) {
      const a = rim[i]!, b = rim[i + 1]!, d = JOIN + 0.002;
      quadOf(m, X, "recess", [d, foot, s * a[1]], [d, foot, s * b[1]], [d, b[0], s * b[1]], [d, a[0], s * a[1]], [-e, 0, 0]);
    }
  });
}

/** The cab side: the red under the falling white, the seams, the window. */
function flank(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) {
    const lie = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FLANK_SKIN, 0, mat, polys, proud);
    m.scope("paint", () => lie("red", between([[0.68, 1.944], [JOIN, 1.944]], LINE), 0.003));
    // the red across the joint
    flat(m, X, s, "red", [[JOIN - 0.03, HIGH + 0.05], [JOIN + 0.01, HIGH + 0.05], [JOIN + 0.01, 2.2], [JOIN - 0.03, 2.196]], 0.0045);
    // the white falling from the first window to the cab, on the body's own red
    m.scope("paint behind the cab", () => { for (const q of between(LINE.slice(4), [[JOIN, TOP], [4.45, TOP]])) flat(m, X, s, "white", q, 0.003); });
    m.scope("seams", () => {
      lie("seamDark", [...ribbon(CUT, 0.016), ...ribbon(LAMP_LINE, 0.018), rect(2.602, 2.616, 3.14, 3.86)], 0.006);
      lie("seamDark", [rect(1.66, 1.674, 0.66, 2.62)], 0.006);
    });
    m.scope("cab side window", () => {
      // the body is upright from the window's foot back
      const ring: Pt[] = [...ARCH, FOOT[2]!, FOOT[1]!];
      flat(m, X, s, "maskBlack", ring, 0.006);
      flat(m, X, s, "cabGlass", [[1.94, 2.155], [2.6, 2.235], [2.72, 2.25], [2.72, 2.99], [2.48, 2.93], [2.3, 2.8], [2.11, 2.58], [1.99, 2.32]], 0.0095);
      // the drop pane in its frame
      flat(m, X, s, "frameDark", rounded(2.75, 3.3, 2.38, 3.03, 0.05), 0.0095);
      flat(m, X, s, "cabGlass", rounded(2.8, 3.25, 2.43, 2.98, 0.03), 0.0125);
      flat(m, X, s, "seamDark", rect(2.67, 3.35, 3.105, 3.125), 0.012);
    });
    m.scope("marks", () => {
      // the socket's lid, the jacking point
      flat(m, X, s, "seamDark", rect(1.93, 2.16, 1.27, 1.49), 0.003);
      flat(m, X, s, "orange", rect(1.945, 2.145, 1.285, 1.475), 0.0055);
      flat(m, X, s, "signWhite", rect(2.0, 2.09, 1.35, 1.4), 0.008);
      flat(m, X, s, "seamDark", rect(2.6, 2.7, 1.05, 1.13), 0.004);
      for (const d of [1.76, 2.38]) flat(m, X, s, "signWhite", [[d - 0.05, 0.94], [d, 0.89], [d + 0.05, 0.94]], 0.004);
    });
    m.scope("rear camera", () => {
      const pod: ReadonlyArray<readonly [number, number, number]> = [[3.68, 0.015, 0.02], [3.8, 0.03, 0.065], [3.9, 0.036, 0.08], [3.93, 0.03, 0.075]];
      const ring = (a: number, b: number): Array<[number, number]> => ngon(6, 1, 0, 0, 0).map((p): [number, number] => [s * 1.42 + p[0] * a, 3.03 + p[1] * b]);
      for (let i = 0; i + 1 < pod.length; i++) {
        const a = pod[i]!, b = pod[i + 1]!, ra = ring(a[1], a[2]), rb = ring(b[1], b[2]), mat = i === 2 ? "maskBlack" : "white";
        if (X(a[0]) < X(b[0])) m.sweep(mat, "x", ra, X(a[0]), rb, X(b[0])); else m.sweep(mat, "x", rb, X(b[0]), ra, X(a[0]));
      }
    });
  }
}

/** The lamps, the letters, the display, the number, the roof lamp, the wiper. */
function face(m: MeshBuilder, X: At, e: number, number: string): void {
  for (const s of [1, -1]) {
    const lie = (skin: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, skin, 2, mat, polys, proud);
    // u to the viewer's right, seen from ahead
    const read = (skin: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lie(skin, mat, polys.map((q) => q.map((p): Pt => [-s * e * p[0], p[1]])), proud);
    const text = (t: string, h: number, w: number, gap: number, stroke: number): Pt[][] => threes(strokeText(t, -strokeWidth(t, w, gap) / 2, 0, h, w, gap, false, stroke).map((q): Pt => [q[0], q[1]]));
    m.scope(s > 0 ? "lamp right" : "lamp left", () => {
      // the black unit in the lip's corner, two round lamps behind its glass: the large one outside
      lie(PANEL_SKIN, "maskBlack", [[[0.35, 1.56], [0.86, 1.56], [0.868, 1.865], [0.62, 1.845], [0.41, 1.8]]], 0.004);
      lie(PANEL_SKIN, "lampUnit", [[[0.395, 1.595], [0.83, 1.595], [0.835, 1.83], [0.63, 1.815], [0.435, 1.775]]], 0.007);
      lie(PANEL_SKIN, "lampRing", [disc(0.715, 1.712, 0.098, 14), disc(0.515, 1.69, 0.078, 12)], 0.0105);
      lie(PANEL_SKIN, "lampHead", [disc(0.715, 1.712, 0.082, 14)], 0.014);
      lie(PANEL_SKIN, "lampSmall", [disc(0.515, 1.69, 0.063, 12)], 0.014);
    });
    m.scope("letters", () => {
      const h = 0.198;
      read(PANEL_SKIN, "logoRed", threes(obbMark()).map((t) => t.map((p): Pt => [(p[0] - OBB_WIDTH / 2) * h, 2.025 + p[1] * h])), 0.005);
      // the panel's joints with the shell, the foot's shadow
      lie(PANEL_SKIN, "seamDark", [[[0.862, 1.95], [0.87, 1.95], [0.905, 2.31], [0.897, 2.31]]], 0.004);
    });
    m.scope("screen frame", () => {
      // the pale edge inside the glass, the shelf's line over the display
      lie(SCREEN_SKIN, "frameGrey", [[[0.69, 2.45], [0.705, 2.45], [0.715, 3.17], [0.7, 3.17]], [[0, 3.165], [0.7, 3.165], [0.7, 3.18], [0, 3.18]]], 0.004);
      lie(SCREEN_SKIN, "frameGrey", between([[0, 3.525], [0.45, 3.515], [0.83, 3.485]], [[0, 3.535], [0.45, 3.525], [0.83, 3.495]]), 0.004);
    });
    m.scope("destination", () => {
      lie(SCREEN_SKIN, "displayDark", [rect(0, 0.61, 3.29, 3.46)], 0.004);
      read(SCREEN_SKIN, "displayLit", text("GRAZ HBF", 0.115, 0.062, 0.022, 0.0145).map((t) => t.map((p): Pt => [p[0], 3.318 + p[1]])), 0.007);
    });
    m.scope("roof lamp", () => {
      read(SCREEN_SKIN, "frameGrey", [rect(-0.135, 0.135, 3.575, 3.805)], 0.004);
      read(SCREEN_SKIN, "lampUnit", [rect(-0.12, 0.12, 3.59, 3.79)], 0.007);
      read(SCREEN_SKIN, "lampHead", [disc(0, 3.69, 0.082, 12)], 0.0105);
      read(SCREEN_SKIN, "signWhite", text(number, 0.075, 0.056, 0.0145, 0.0125).map((t) => t.map((p): Pt => [0.44 + p[0], 3.585 + p[1]])), 0.005);
    });
  }
  m.scope("wiper", () => {
    const at = (u: number, y: number, proud: number): Vec3 => { const p = onFront(-e * u, y, proud); return [X(p[0]), p[1], p[2]]; };
    const joint = at(0.6, 2.87, 0.055);
    m.rod("maskBlack", at(0.07, 2.44, 0.05), joint, 0.014, 5);
    m.rod("maskBlack", at(0.19, 2.44, 0.05), at(0.59, 2.8, 0.055), 0.011, 5);
    for (const u of [0.07, 0.19]) m.rod("maskBlack", at(u, 2.44, -0.02), at(u, 2.44, 0.065), 0.028, 6);
    const run = [2.45, 2.6, 2.8, 3.0, 3.16].map((y, i) => at(0.555 + 0.02 * i, y, 0.026));
    for (let i = 0; i + 1 < run.length; i++) m.rod("maskBlack", run[i]!, run[i + 1]!, 0.013, 4);
  });
}

/** The curved visor over the screen and the machinery's dark frame under it. */
function visor(m: MeshBuilder, X: At, e: number): void {
  const arch: Pt[] = [[0, 0], [0.24, 0.018], [0.47, 0.075], [0.7, 0.165], [0.95, 0.295]], thick = 0.06;
  /** Stations: d at the middle and at the ends, the crown's height. */
  const st: ReadonlyArray<readonly [number, number, number]> = [[2.24, 2.4, 4.06], [2.5, 2.58, 4.12], [2.9, 2.9, 4.155], [3.35, 3.35, 4.15], [3.68, 3.68, 4.12]];
  const top: Grid = st.map((q) => arch.map((p): Vec3 => [q[0] + (q[1] - q[0]) * (p[0] / 0.95) ** 2, q[2] - p[1], p[0]]));
  const low: Grid = top.map((r) => r.map((p): Vec3 => [p[0] + 0.01, p[1] - thick, p[2]]));
  m.scope("visor", () => {
    for (const s of [1, -1]) {
      put(m, X, e, cells(top, -1, () => "cowlG"), s);
      put(m, X, e, cells(low, 1, () => "recess"), s);
      const edge = (a: Vec3[], b: Vec3[], n: Vec3, mat: string): void => { for (let i = 0; i + 1 < a.length; i++) { const p = a[i]!, q = a[i + 1]!, r = b[i + 1]!, t = b[i]!; quadOf(m, X, mat, [p[0], p[1], s * p[2]], [q[0], q[1], s * q[2]], [r[0], r[1], s * r[2]], [t[0], t[1], s * t[2]], [n[0], n[1], s * n[2]]); } };
      edge(top[0]!, low[0]!, [e, 0, 0], "cowlG");
      edge(top[top.length - 1]!, low[low.length - 1]!, [-e, 0, 0], "cowlG");
      edge(top.map((r) => r[r.length - 1]!), low.map((r) => r[r.length - 1]!), [0, 0, 1], "cowlG");
      // the joint down its middle
      quadOf(m, X, "seamDark", [2.26, 4.067, s * 0.03], [2.51, 4.125, s * 0.03], [2.51, 4.125, s * 0.042], [2.26, 4.067, s * 0.042], [0, 1, 0]);
      quadOf(m, X, "seamDark", [2.51, 4.125, s * 0.03], [2.9, 4.16, s * 0.03], [2.9, 4.16, s * 0.042], [2.51, 4.125, s * 0.042], [0, 1, 0]);
    }
  });
  m.scope("visor frame", () => {
    const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z: readonly [number, number]): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z[0], z[1]);
    cube("recess", 2.672, 3.62, 3.5, 3.84, [-0.8, 0.8]);
    cube("recess", 2.7, 3.6, 3.8, 4.045, [-0.48, 0.48]);
    for (const s of [1, -1]) {
      // side beams with their pale latches, the lit window between them
      cube("equipDark", 2.68, 2.8, 3.52, 3.835, side(s, 0.79, 0.965));
      cube("equipDark", 3.5, 3.66, 3.52, 3.835, side(s, 0.79, 0.965));
      cube("equipDark", 2.8, 3.5, 3.52, 3.6, side(s, 0.79, 0.95));
      cube("cowlG", 2.67, 3.67, 3.79, 3.85, side(s, 0.78, 0.99));
      for (const d of [2.7, 3.53]) { cube("latchPale", d, d + 0.09, 3.56, 3.7, side(s, 0.965, 0.985)); }
      cube("latchPale", 2.95, 3.35, 3.68, 3.76, side(s, 0.79, 0.82));
    }
  });
}

/** The recess, the coupler, the buffer blocks, the plough. */
function frontGear(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const BACK = 1.4;
  m.scope("coupler recess", () => {
    cube("recess", BACK, BACK + 0.05, 0.56, 1.56, -1.3, 1.3);
    for (const s of [1, -1]) {
      const lip = FRONT[0]!;
      for (let j = 0; j + 1 < lip.length; j++) { const a = lip[j]!, b = lip[j + 1]!; quadOf(m, X, "recess", [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [BACK, a[1], s * b[2]], [BACK, a[1], s * a[2]], [0, -1, 0]); }
      quadOf(m, X, "recess", [0.665, BUFFER.y1, s * 0.655], [0.665, 1.555, s * 0.655], [BACK, 1.555, s * 0.655], [BACK, BUFFER.y1, s * 0.655], [0, 0, -s]);
      quadOf(m, X, "recess", [0.82, 0.7, s * 0.62], [0.82, BUFFER.y1, s * 0.62], [BACK, BUFFER.y1, s * 0.62], [BACK, 0.7, s * 0.62], [0, 0, -s]);
      // the upright plate beside the coupler with its round sockets
      cube("equipDark", 0.62, 0.7, 0.72, 1.54, s * 0.47, s * 0.6);
      for (const [y, z] of [[1.47, 0.5], [1.45, 0.565], [1.375, 0.54]] as const) m.rod("lampRing", [X(0.62), y, s * z], [X(0.6), y, s * z], 0.024, 6);
      // the well's floor behind the plough
      quadOf(m, X, "under", [0.56, 0.7, 0], [0.7, 0.7, s * 0.6], [1.0, 0.69, s * 1.05], [BACK, 0.69, s * 1.2], [0, 1, 0]);
      quadOf(m, X, "under", [0.56, 0.7, 0], [BACK, 0.69, s * 1.2], [BACK, 0.69, 0], [BACK, 0.69, 0], [0, 1, 0]);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "buffer block right" : "buffer block left", () => {
    const B = BUFFER, ring: Pt[] = [[B.d + 0.03, B.z0], [B.d, B.z0 + 0.04], [B.d, B.z1 - 0.03], [B.d + 0.05, B.z1 + 0.02], [B.back, B.z2], [B.back + 0.1, B.z2 - 0.06], [B.back + 0.1, B.z0]];
    const p = ring.map((q): [number, number] => [X(q[0]), s * q[1]]);
    let sum = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
    const q = sum < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!);
    m.loft("bufferG", q, B.y0, q, B.y1);
    const under: Vec3[] = [];
    for (let i = 1; i + 1 < q.length; i++) for (const k of [0, i, i + 1]) under.push([q[k]![0], B.y0, q[k]![1]]);
    m.facets("bufferG", under, [0, -1, 0]);
    for (let i = 0; i < 5; i++) cube("bufferRib", B.d - 0.016, B.d + 0.01, B.y0 + 0.045 + i * 0.105, B.y0 + 0.072 + i * 0.105, s * (B.z0 + 0.05), s * (B.z1 - 0.03));
  });
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < PLOUGH_TOP.length; i++) {
      const a = PLOUGH_TOP[i]!, b = PLOUGH_TOP[i + 1]!, c = PLOUGH_FOOT[i + 1]!, d = PLOUGH_FOOT[i]!, n = cross(minus(b, a), minus(d, a)), k = n[0] > 0 ? -1 : 1;
      const at = (p: Vec3, back: number): Vec3 => [p[0] + back, p[1], s * p[2]];
      quadOf(m, X, "ploughG", at(a, 0), at(b, 0), at(c, 0), at(d, 0), [-e * k * n[0], k * n[1], s * k * n[2]]);
      quadOf(m, X, "ploughG", at(a, 0.05), at(b, 0.05), at(c, 0.05), at(d, 0.05), [e * k * n[0], -k * n[1], -s * k * n[2]]);
      quadOf(m, X, "ploughG", at(d, 0), at(c, 0), at(c, 0.05), at(d, 0.05), [0, -1, 0]);
      quadOf(m, X, "ploughG", at(a, 0), at(b, 0), at(b, 0.05), at(a, 0.05), [0, 1, 0]);
    }
    // the row of slots over the blade's foot, the arms that carry it
    for (const s of [1, -1]) {
      for (const z of [0.1, 0.27, 0.44, 0.62, 0.79]) {
        const k = z < 0.57 ? 0 : 1, y = 0.36 + z * 0.08, a = PLOUGH_TOP[k]!, b = PLOUGH_TOP[k + 1]!, c = PLOUGH_FOOT[k]!, d = PLOUGH_FOOT[k + 1]!;
        const v = (y - c[1]) / (a[1] - c[1]), z0 = c[2] + (a[2] - c[2]) * v, z1 = d[2] + (b[2] - d[2]) * v, u = (z - z0) / (z1 - z0);
        const dd = (c[0] + (a[0] - c[0]) * v) * (1 - u) + (d[0] + (b[0] - d[0]) * v) * u;
        const lean = ((a[0] - c[0]) * (1 - u)) / (a[1] - c[1]) + ((b[0] - d[0]) * u) / (b[1] - d[1]), w = 0.03;
        quadOf(m, X, "seamDark", [dd - 0.008 - lean * w, y - w, s * (z - 0.011)], [dd - 0.008 - lean * w, y - w, s * (z + 0.011)], [dd - 0.008 + lean * w, y + w, s * (z + 0.011)], [dd - 0.008 + lean * w, y + w, s * (z - 0.011)], [e, 0, 0]);
      }
      cube("under", 1.0, 1.5, 0.45, 0.7, s * 0.7, s * 0.8);
    }
  });
  m.scope("coupler", () => coupler(m, X, e, cube));
}

/** The Scharfenberg coupler: the plate with cone and cup, the cable box with its warnings over it, horns and hoses behind, the lever. */
function coupler(m: MeshBuilder, X: At, e: number, cube: (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => void): void {
  // u to the viewer's right
  const at = (d: number, y: number, u: number): Vec3 => [X(d), y, -e * u];
  const y = 1.03;
  m.rod("couplerDark", at(1.4, y, 0), at(0.25, y, 0), 0.13, 10);
  cube("couplerDark", 0.32, 0.6, 0.86, 1.22, -0.2, 0.2);
  cube("couplerPlate", 0.03, 0.32, 0.87, 1.19, -0.24, 0.24);
  const cone = (d0: number, r0: number, d1: number, r1: number): void => {
    const a = ngon(12, r0, 0, e * 0.105, y), b = ngon(12, r1, 0, e * 0.105, y);
    if (X(d0) < X(d1)) m.sweep("couplerSteel", "x", a, X(d0), b, X(d1)); else m.sweep("couplerSteel", "x", b, X(d1), a, X(d0));
  };
  cone(0.0, 0.06, 0.035, 0.1);
  m.rod("recess", at(0.031, y, 0.11), at(0.02, y, 0.11), 0.1, 12);
  m.rod("couplerSteel", at(0.022, y, 0.11), at(0.008, y, 0.11), 0.025, 6);
  // the cable box over it, two warning triangles and a plate on its face
  cube("equipDark", 0.12, 0.42, 1.29, 1.42, -0.22, 0.22);
  cube("couplerDark", 0.18, 0.4, 1.18, 1.3, -0.16, 0.16);
  for (const u of [-0.13, 0.13]) m.facets("signYellow", [at(0.116, 1.315, u - 0.048), at(0.116, 1.315, u + 0.048), at(0.116, 1.395, u)], [e, 0, 0]);
  quadOf(m, X, "signWhite", [0.116, 1.335, -0.045], [0.116, 1.335, 0.045], [0.116, 1.375, 0.045], [0.116, 1.375, -0.045], [e, 0, 0]);
  // the horns' mouths under the lip
  for (const [u, r] of [[-0.06, 0.085], [0.15, 0.07]] as const) { m.rod("couplerDark", at(0.95, 1.46, u), at(0.68, 1.46, u), r, 9); m.rod("equipG", at(0.68, 1.46, u), at(0.67, 1.46, u), r * 0.8, 8); }
  // hoses and cables at the viewer's right
  const run = (mat: string, r: number, pts: Vec3[]): void => { for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, 5); };
  run("couplerDark", 0.022, [at(0.35, 1.35, 0.22), at(0.33, 1.2, 0.3), at(0.4, 1.0, 0.33), at(0.8, 0.95, 0.36)]);
  run("latchPale", 0.011, [at(0.2, 0.92, 0.25), at(0.4, 0.92, 0.36), at(0.7, 1.0, 0.42)]);
  run("couplerDark", 0.014, [at(0.62, 1.5, 0.36), at(0.5, 1.2, 0.42), at(0.5, 0.95, 0.41), at(0.6, 0.86, 0.33)]);
  // the levers
  m.rod("couplerSteel", at(0.06, 0.9, -0.22), at(0.1, 0.89, -0.46), 0.016, 6);
  m.rod("couplerSteel", at(0.03, 0.86, 0.02), at(0.02, 0.7, 0.16), 0.02, 6);
}

/** The cab from the coupler's face to the joint, X the place of d behind the coupler's face. */
export function drawCityjetNose(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    skins(m, X, e);
    flank(m, X, e);
    face(m, X, e, number);
    visor(m, X, e);
    frontGear(m, X, e);
  });
}
