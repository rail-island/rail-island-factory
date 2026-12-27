// The nose of the TRA EMU3000 (assets/tra-emu3000/SOURCES.md): measured on the square side photograph
// of 45ED3011 and with cameras fitted to two three-quarter photographs of the end cars. Heights above
// the rail, d metres behind the tip, z across.
//
// Two grids make the skin, sharing the edge where the black canopy meets the white body. The white one
// stands on one plan curve moved back by height: a rounded bumper over a chin that turns under, the
// flanks running back to the join with the coach body, its hem climbing from the chin to the bogie.
// The canopy is a sheet of arches from that edge up to the middle line: the black apron, the raked
// windscreen, the dome with its second pair of lamps, and a tail that sinks into the coach's roof.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and the kink over it with their half widths over W, the roof's power and its arc's pieces. */
export const BODY = { W: 1.455, Y: 1.3, S: 3.08, C: 3.49, lean: 0.965, B: 0.945, A: 1.08, wa: 0.985, wl: 0.95, roofPower: 2.8, arc: 8 } as const;
/** The nose's join with the coach body, behind the tip: between the crew door and the passenger door. */
export const JOIN = 4.3;
type At = (d: number) => number;

/** The body's half width by height, hem to crown. */
export const HALF: Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];
/** The coach roof's height at half width z. */
export function roofHeight(z: number): number {
  let lo: number = BODY.S, hi: number = BODY.C;
  for (let i = 0; i < 40; i++) { const y = (lo + hi) / 2; if (edgeAt(HALF, y) > z) lo = y; else hi = y; }
  return lo;
}
/** The dark roof's half width: its edge, where the canopy's paint runs on behind the join. */
export const ROOF_EDGE = 1.16;

// ---------------------------------------------------------------------------
// the shape

/** The nose's half width by height: the coach's, turned under below the hem to the chin. */
const HULL: Pt[] = [[0.28, 0.84], [0.4, 1.06], [0.54, 1.22], [0.74, 1.335], ...HALF];
/** The middle line's front by height: the chin, the upright bumper; above it the plan curve's (unseen) front under the canopy. */
const FRONT: Pt[] = [[0.28, 0.54], [0.32, 0.46], [0.37, 0.38], [0.5, 0.235], [0.71, 0.085], [0.87, 0.02], [1.0, 0], [1.24, 0], [1.4, 0.05], [1.6, 0.13], [1.83, 0.18], [2.05, 0.17], [2.28, 0.13], [2.48, 0.04], [2.82, -0.15], [3.1, -0.3], [3.49, -0.3]];
/** The plan curve: how far behind the front a share of the half width is reached. */
const PLAN: Pt[] = [[0, 0], [0.1, 0.004], [0.2, 0.019], [0.3, 0.056], [0.42, 0.14], [0.53, 0.295], [0.62, 0.52], [0.71, 0.85], [0.77, 1.17], [0.83, 1.52], [0.87, 1.82], [0.91, 2.2], [0.96, 2.8], [0.985, 3.4], [1, 4.3]];
const SHARE: Pt[] = PLAN.map((p): Pt => [p[1], p[0]]);
/** The white body's hem and its edge against the black canopy, by d. */
const HEM_LINE: Pt[] = [[0.5, 0.295], [0.8, 0.43], [1.16, 0.565], [1.77, 0.745], [2.39, 0.85], [3.0, 0.915], [3.6, 0.94], [3.9, BODY.B], [JOIN, BODY.B]];
const EDGE_LINE: Pt[] = [[0.012, 1.26], [0.05, 1.295], [0.12, 1.345], [0.26, 1.44], [0.55, 1.615], [0.88, 1.835], [1.2, 2.055], [1.54, 2.285], [1.84, 2.485], [2.15, 2.68], [2.44, 2.845], [2.78, 3.0], [3.29, 3.185], [3.64, 3.28], [4.0, 3.35], [JOIN, roofHeight(ROOF_EDGE)]];

/** The white body at a height and a share of its width, or at a height and a place along the car. */
const byShare = (a: number, y: number): Vec3 => [edgeAt(FRONT, y) + edgeAt(PLAN, a), y, a * edgeAt(HULL, y)];
const byPlace = (d: number, y: number): Vec3 => [d, y, edgeAt(HULL, y) * (d >= JOIN ? 1 : edgeAt(SHARE, Math.max(0, d - edgeAt(FRONT, y))))];
/** The height where a column meets a line [d, y] rising along the car. */
function meet(at: (y: number) => Vec3, line: readonly Pt[], lo: number, hi: number): number {
  let a = lo, b = hi;
  for (let i = 0; i < 40; i++) { const y = (a + b) / 2; if (y < edgeAt(line, at(y)[0])) a = y; else b = y; }
  return (a + b) / 2;
}

/** The columns' shares round the bumper, then their places along the car. */
const SHARES: readonly number[] = [0, 0.1, 0.2, 0.31, 0.42, 0.52, 0.6];
const PLACES: readonly number[] = [0.82, 1.1, 1.4, 1.7, 2.0, 2.35, 2.7, 3.05, 3.4, 3.8, JOIN];
/** The rows between the hem and the canopy's edge, as shares of the height between them. */
const ROWS = 15;

type Grid = Vec3[][];
/** A column from the hem to the canopy's edge, its rows closer together where the chin turns under. */
function column(at: (y: number) => Vec3): Vec3[] {
  const y0 = meet(at, HEM_LINE, 0.28, 1.05), y1 = meet(at, EDGE_LINE, 1.1, 3.45), foot = Math.max(y0 + 0.02, BODY.A);
  const low = [0, 0.1, 0.24, 0.42, 0.7, 1].map((t) => y0 + (foot - y0) * t);
  const high = Array.from({ length: ROWS - 6 }, (_, i) => foot + ((y1 - foot) * (i + 1)) / (ROWS - 6));
  return [...low, ...high].map((y) => at(y));
}
const WHITE: Grid = [...SHARES.map((a) => column((y) => byShare(a, y))), ...PLACES.map((d) => column((y) => byPlace(d, y)))];
/** The canopy's edge, column by column. */
const EDGE: Vec3[] = WHITE.map((c) => c[c.length - 1]!);

/** The canopy's middle line: the apron, the screen, the dome's top at 3.8 m and its fall to the roof. */
const CROWN: Pt[] = [[0.012, 1.26], [0.03, 1.34], [0.09, 1.395], [0.24, 1.515], [0.4, 1.645], [0.55, 1.77], [0.85, 2.045], [1.16, 2.32], [1.46, 2.61], [1.77, 2.91], [2.08, 3.18], [2.39, 3.375], [2.7, 3.52], [3.01, 3.63], [3.33, 3.705], [3.64, 3.745], [3.9, 3.745], [4.1, 3.71], [JOIN, 3.655]];
/** Where on that line each column's arch ends. */
const HEADS: readonly number[] = [0.012, 0.022, 0.05, 0.11, 0.2, 0.31, 0.42, 0.58, 0.8, 1.04, 1.3, 1.6, 1.98, 2.4, 2.84, 3.28, 3.75, JOIN];
const ARCH: readonly number[] = [0, 0.2, 0.4, 0.58, 0.73, 0.85, 0.94, 1];
/** A place on the canopy: q of the half width out from the middle on column k's arch. */
function archPoint(k: number, q: number): Vec3 {
  const e = EDGE[k]!, d = HEADS[k]!, y = edgeAt(CROWN, d), w = Math.abs(q);
  return [d + (e[0] - d) * w ** 2.7, y - (y - e[1]) * w ** 3.5, e[2] * q];
}
const CANOPY: Grid = EDGE.map((_, k) => ARCH.map((q) => archPoint(k, q)));

// ---------------------------------------------------------------------------
// drawing on the grids

interface Tri { p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const size = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** A triangle in [d, y, z], its normal (in the same frame) facing out of the nose; none where it has no area. */
function outward(a: Vec3, b: Vec3, c: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = size(q);
  if (l < 1e-7) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  // away from a line inside the nose, rising toward the cab
  const w: Vec3 = [mid[0] - Math.max(1.5, mid[0]), mid[1] - Math.min(2.4, Math.max(0.95, 0.9 + mid[0] * 0.6)), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal. */
function cells(g: Grid): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (size(minus(a, c)) <= size(minus(b, d))) { outward(a, b, c, out); outward(a, c, d, out); }
    else { outward(a, b, d, out); outward(b, c, d, out); }
  }
  return out;
}
const WHITE_SKIN: readonly Tri[] = cells(WHITE);
const BLACK_SKIN: readonly Tri[] = cells(CANOPY);

function put(m: MeshBuilder, X: At, e: number, mat: string, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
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
/** A convex polygon, counter-clockwise. */
const wound = (p: readonly Pt[]): Pt[] => (areaOf(p) < 0 ? p.map((_, i) => p[p.length - 1 - i]!) : p.map((q) => q));

/** Paint whose edges stay open: the thinnest lines, the emblem, the small lamps. */
const THIN: ReadonlyArray<string> = ["cut", "groove", "lampRed", "emblem"];
/**
 * Convex polygons laid `proud` on a skin, cut along its folds: measured from ahead as [z, y] (`ahead`,
 * z on side s; the other half's z negative) or from the side as [d, y]. Their edges are closed down to the skin
 * (but for THIN paint and lettering).
 */
function lay(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, ahead: boolean, walls = !THIN.includes(mat)): void {
  for (const half of ahead ? [1, -1] : [1]) for (const t of skin) {
    const flat = t.p.map((p): Pt => (ahead ? [half * p[2], p[1]] : [p[0], p[1]]));
    const whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const u0 = Math.min(flat[0]![0], flat[1]![0], flat[2]![0]), u1 = Math.max(flat[0]![0], flat[1]![0], flat[2]![0]);
    const v0 = Math.min(flat[0]![1], flat[1]![1], flat[2]![1]), v1 = Math.max(flat[0]![1], flat[1]![1], flat[2]![1]);
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      if (poly.every((p) => p[0] <= u0) || poly.every((p) => p[0] >= u1) || poly.every((p) => p[1] <= v0) || poly.every((p) => p[1] >= v1)) continue;
      let q: Pt[] = wound(poly);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-6) continue;
      const at = (p: Pt, off: number): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
        return [
          X(a[0] * k0 + b[0] * k1 + c[0] * k2 + t.n[0] * off),
          a[1] * k0 + b[1] * k1 + c[1] * k2 + t.n[1] * off,
          s * half * (a[2] * k0 + b[2] * k1 + c[2] * k2 + t.n[2] * off),
        ];
      };
      const up = q.map((p): Vec3 => at(p, proud));
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * half * t.n[2]]);
      if (!walls) continue;
      for (let k = 0; k < q.length; k++) {
        // an edge of the polygon itself, not one cut along the skin's folds
        const a = q[k]!, b = q[(k + 1) % q.length]!;
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-5 || !poly.some((c, i) => { const f = poly[(i + 1) % poly.length]!, l = Math.hypot(f[0] - c[0], f[1] - c[1]) || 1; return Math.abs(areaOf([c, f, a])) < 1e-7 * l && Math.abs(areaOf([c, f, b])) < 1e-7 * l; })) continue;
        const a1 = up[k]!, b1 = up[(k + 1) % q.length]!, a0 = at(a, 0), b0 = at(b, 0);
        // outward: away from the polygon's middle
        const sum = up.reduce((o: Vec3, v): Vec3 => [o[0] + v[0], o[1] + v[1], o[2] + v[2]], [0, 0, 0]), mid: Vec3 = [sum[0] / up.length, sum[1] / up.length, sum[2] / up.length];
        const out: Vec3 = [(a1[0] + b1[0]) / 2 - mid[0], (a1[1] + b1[1]) / 2 - mid[1], (a1[2] + b1[2]) / 2 - mid[2]];
        m.facets(mat, [a1, b1, b0, a1, b0, a0], out);
      }
    }
  }
}

const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** Loose triangles as polygons. */
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
/** A polygon with its mirror image across the middle line. */
const pair = (p: readonly Pt[]): Pt[][] => [p.map((q): Pt => [q[0], q[1]]), p.map((q): Pt => [-q[0], q[1]])];
/** A line of width w through the points, in quadrilaterals mitred at its corners. */
function strip(p: readonly Pt[], w: number): Pt[][] {
  const edge = p.map((q, i): [Pt, Pt] => {
    const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = ((a[1] - b[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2);
    return [[q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny]];
  });
  return edge.slice(1).map((b, i): Pt[] => [edge[i]![0], edge[i]![1], b[1], b[0]]);
}
/** A convex polygon drawn in by t all round. */
function inset(poly: readonly Pt[], t: number): Pt[] {
  const p = wound(poly), n = p.length;
  let out: Pt[] = p.map((q) => q);
  for (let i = 0; i < n; i++) {
    const a = p[i]!, b = p[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * t, ny = ((b[0] - a[0]) / l) * t;
    out = clip(out, [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// what stands on the canopy, [z, y] seen from ahead

/** The windscreen's glass: narrow at its foot, its head bowed. */
const SCREEN: readonly Pt[] = [[-0.6, 2.285], [0.6, 2.285], [0.875, 3.0], [0.62, 3.065], [0.32, 3.115], [0, 3.13], [-0.32, 3.115], [-0.62, 3.065], [-0.875, 3.0]];
const SCREEN_RIM: readonly Pt[] = [[-0.655, 2.24], [0.655, 2.24], [0.955, 3.02], [0.66, 3.11], [0.34, 3.165], [0, 3.18], [-0.34, 3.165], [-0.66, 3.11], [-0.955, 3.02]];
/** The dished well under the screen where the wiper stands, and the groove round it. */
const WELL: readonly Pt[] = [[0.655, 2.24], [0.615, 2.16], [0.5, 2.11], [0.3, 2.085], [0, 2.075], [-0.3, 2.085], [-0.5, 2.11], [-0.615, 2.16], [-0.655, 2.24]];
/** The cut between the apron and the hood over the coupler. */
const HOOD: readonly Pt[] = [[0.82, 1.6], [0.7, 1.643], [0.55, 1.682], [0.38, 1.708], [0.19, 1.722], [0, 1.727], [-0.19, 1.722], [-0.38, 1.708], [-0.55, 1.682], [-0.7, 1.643], [-0.82, 1.6]];
/** A lamp unit: a slanted glass, square above, cut to a point toward the middle below. */
const LAMP: readonly Pt[] = [[0.94, 2.165], [0.72, 2.185], [0.66, 2.14], [0.58, 2.08], [0.49, 1.81], [0.505, 1.765], [0.67, 1.755], [0.78, 1.805], [0.885, 1.95]];
/** The upper lamps' window in the dome over the screen. */
const HIGH_LAMP: readonly Pt[] = [[-0.36, 3.255], [0.36, 3.255], [0.36, 3.58], [-0.36, 3.58]];

/** The railway's monogram, T and R joined under one bar, in convex pieces on [-1, 1] x [0, 1], read from the left. */
const MONOGRAM: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[-1, 0.78], [0.62, 0.78], [0.72, 1], [-1.05, 1]], [[-0.52, 0], [-0.24, 0], [-0.12, 0.78], [-0.4, 0.78]],
  [[0.0, 0], [0.28, 0], [0.36, 0.55], [0.08, 0.55]], [[0.62, 0.42], [0.86, 0.55], [0.86, 0.86], [0.6, 0.86]], [[0.16, 0.34], [0.7, 0.34], [0.8, 0.5], [0.18, 0.5]], [[0.46, 0.34], [0.72, 0.34], [1.02, 0], [0.72, 0]],
];

function frontPaint(m: MeshBuilder, X: At, e: number): void {
  // the viewer's left is the +Z side of a car facing +X
  const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, e, BLACK_SKIN, mat, polys, proud, true);
  m.scope("windscreen", () => {
    on("rim", [SCREEN_RIM], 0.004);
    on("screenGlass", [SCREEN], 0.009);
    on("gasket", strip(SCREEN.slice(2), 0.028), 0.013);
    on("well", [WELL], 0.004);
    on("groove", strip(WELL, 0.016), 0.008);
  });
  m.scope("lamp units", () => {
    on("rim", pair(LAMP), 0.004);
    on("lampGlass", pair(inset(LAMP, 0.028)), 0.009);
    on("lampRing", [...pair(disc(0.785, 2.0, 0.09, 0.093, 14)), ...pair(disc(0.645, 1.845, 0.05, 0.05, 12))], 0.013);
    on("lampHead", pair(disc(0.785, 2.0, 0.066, 0.069, 14)), 0.017);
    on("lampRed", pair(disc(0.645, 1.845, 0.036, 0.036, 12)), 0.017);
  });
  m.scope("upper lamps", () => {
    on("rim", [HIGH_LAMP], 0.004);
    on("lampGlass", [inset(HIGH_LAMP, 0.022)], 0.009);
    on("lampRing", pair(disc(0.145, 3.39, 0.1, 0.072, 14)), 0.013);
    on("lampHead", pair(disc(0.145, 3.39, 0.074, 0.053, 14)), 0.017);
  });
  m.scope("hood", () => {
    on("cut", strip(HOOD, 0.014), 0.005);
    on("emblem", MONOGRAM.map((p) => p.map((q): Pt => [-q[0] * 0.135, 1.905 + q[1] * 0.105])), 0.004);
  });
  m.scope("wiper", () => {
    // on the canopy: the height and the place of a point [z, y] seen from ahead, z toward the viewer's left
    const at = (z: number, y: number, proud: number): Vec3 => {
      let d = 0;
      for (const t of BLACK_SKIN) {
        const f = t.p.map((p): Pt => [p[2], p[1]]), w = areaOf(f), p: Pt = [Math.abs(z), y];
        if (Math.abs(w) < 1e-7) continue;
        const k1 = areaOf([f[0]!, p, f[2]!]) / w, k2 = areaOf([f[0]!, f[1]!, p]) / w, k0 = 1 - k1 - k2;
        if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
        d = t.p[0]![0] * k0 + t.p[1]![0] * k1 + t.p[2]![0] * k2;
        break;
      }
      return [X(d - proud * 0.7), y + proud * 0.7, e * z];
    };
    const pivot = at(0.0, 2.15, 0.035), elbow = at(-0.44, 2.42, 0.07);
    m.rod("wiperBlack", at(0.0, 2.15, -0.02), at(0.0, 2.15, 0.075), 0.04, 8);
    m.rod("wiperBlack", pivot, elbow, 0.016, 5);
    m.rod("wiperBlack", at(-0.07, 2.13, 0.035), at(-0.5, 2.38, 0.07), 0.012, 5);
    m.rod("wiperBlack", elbow, at(-0.56, 2.62, 0.06), 0.013, 5);
    m.rod("wiperBlack", at(-0.42, 2.36, 0.035), at(-0.67, 2.86, 0.035), 0.016, 5);
  });
}

// ---------------------------------------------------------------------------
// the white body's seams, window and crew door

/** The cab's side window under the canopy's edge, [d, y]: a fin, sharp toward the lamps. */
const SIDE_WINDOW: readonly Pt[] = [[1.87, 2.465], [2.1, 2.445], [2.42, 2.455], [2.72, 2.505], [2.93, 2.575], [3.08, 2.68], [3.19, 2.85], [3.27, 3.1], [3.0, 3.015], [2.7, 2.885], [2.39, 2.735], [2.1, 2.59]];
/** The crew door on the nose, just ahead of the join. */
const CREW: Pt = [3.42, 3.97];

function sidePaint(m: MeshBuilder, X: At, e: number): void {
  m.scope("bumper", () => {
    // the coupler cover's cut round the bumper, 0.53 m behind the tip, meeting the canopy
    const ys: readonly number[] = [0.62, 0.53, 0.45, 0.39, 0.345];
    const right = ys.map((y): Pt => [byPlace(0.53, y)[2], y]);
    const across: Pt[] = [...right, [0.18, 0.325], [-0.18, 0.325], ...right.map((_, i): Pt => { const q = right[right.length - 1 - i]!; return [-q[0], q[1]]; })];
    lay(m, X, e, e, WHITE_SKIN, "cut", strip(across, 0.016), 0.004, true);
    for (const s of [1, -1]) lay(m, X, e, s, WHITE_SKIN, "cut", [box(0.521, 0.537, 0.62, 1.63)], 0.004, false);
    // the small flap over the coupler's hook
    lay(m, X, e, e, WHITE_SKIN, "rim", [[[-0.1, 0.385], [0.1, 0.385], [0.07, 0.455], [-0.07, 0.455]]], 0.004, true);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, WHITE_SKIN, mat, polys, proud, false);
    on("seamPale", [box(1.655, 1.667, 0.74, 2.32)], 0.003);
    m.scope("cab window", () => {
      on("rim", [SIDE_WINDOW], 0.004);
      on("cabGlass", [inset(SIDE_WINDOW, 0.05)], 0.009);
      // the sliding pane's post
      on("rim", [[[2.88, 2.55], [2.93, 2.57], [3.03, 3.0], [2.98, 3.0]]], 0.013);
    });
    m.scope("crew door", () => {
      const [a, b] = CREW, y0 = 1.17, y1 = 3.09, w = 0.014;
      on("seam", [box(a - w, a, y0, y1), box(b, b + w, y0, y1), box(a - w, b + w, y1, y1 + w)], 0.003);
      on("seamPale", [box(a - 0.05, b + 0.12, 3.135, 3.15)], 0.003);
      on("rim", [box(a + 0.115, a + 0.465, 2.225, 2.885)], 0.004);
      on("cabGlass", [box(a + 0.14, a + 0.44, 2.25, 2.86)], 0.009);
      const z = (y: number): number => edgeAt(HULL, y) * 0.99, place = (d: number, y: number, out: number): Vec3 => [X(d), y, s * (z(y) + out)];
      // the tread, the two locks and the long grips either side
      for (const y of [1.5, 1.94]) { m.rod("grip", place(b - 0.13, y, 0.035), place(b + 0.02, y, 0.035), 0.018, 6); m.rod("grip", place(b - 0.02, y - 0.09, 0.035), place(b - 0.02, y + 0.07, 0.035), 0.014, 6); }
      for (const d of [a - 0.16, b + 0.13]) {
        m.rod("gripPale", place(d, 1.36, 0.04), place(d, 2.52, 0.04), 0.014, 6);
        for (const y of [1.37, 1.94, 2.51]) m.rod("gripPale", place(d, y, 0.04), place(d, y, -0.04), 0.012, 5);
      }
      const x = [X(a - 0.01), X(b + 0.01)];
      block(m, "stepGrey", Math.min(x[0]!, x[1]!), Math.max(x[0]!, x[1]!), 1.105, 1.155, ...side(s, 1.36, 1.462));
    });
  });
}

// ---------------------------------------------------------------------------
// under the nose, and the dome's tail

function below(m: MeshBuilder, X: At): void {
  m.scope("floor", () => {
    // from the chin along the hem to the join
    for (let i = 0; i + 1 < WHITE.length; i++) {
      const p = WHITE[i]![0]!, q = WHITE[i + 1]![0]!;
      const a: Vec3 = [X(p[0]), p[1], p[2]], b: Vec3 = [X(q[0]), q[1], q[2]], c: Vec3 = [X(q[0]), q[1], -q[2]], d: Vec3 = [X(p[0]), p[1], -p[2]];
      m.facets("under", i === 0 ? [a, b, c] : [a, b, c, a, c, d], [0, -1, 0]);
    }
  });
  m.scope("plough", () => {
    // the black fairing behind the chin, the grey rail guards at its rear corners
    const ring = (d0: number, d1: number, w0: number, w1: number): Array<[number, number]> => {
      const r: Array<[number, number]> = [[X(d0), w0], [X(d0 + 0.35), w1 - 0.06], [X(d1), w1], [X(d1), -w1], [X(d0 + 0.35), -w1 + 0.06], [X(d0), -w0]];
      return X(0) < X(1) ? r : r.map((_, i) => r[r.length - 1 - i]!);
    };
    m.cap("fairing", ring(1.12, 1.8, 0.42, 0.8), 0.17, false);
    m.loft("fairing", ring(1.12, 1.8, 0.42, 0.8), 0.17, ring(0.8, 1.86, 0.5, 0.98), 0.62, true);
    for (const s of [1, -1]) {
      const x = [X(1.86), X(2.2)], x0 = Math.min(x[0]!, x[1]!), x1 = Math.max(x[0]!, x[1]!);
      block(m, "guardGrey", x0, x1, 0.5, 0.86, ...side(s, 0.7, 0.98));
      const lo = Math.min(X(1.9), X(1.98)), hi = Math.max(X(1.9), X(1.98));
      block(m, "guardGrey", lo, hi, 0.12, 0.5, ...side(s, 0.6, 0.96));
      block(m, "guardGrey", Math.min(X(1.98), X(2.16)), Math.max(X(1.98), X(2.16)), 0.2, 0.5, ...side(s, 0.72, 0.76));
    }
  });
}

/** The dome sinking into the coach's roof behind the join. */
function tail(m: MeshBuilder, X: At, e: number): void {
  const last = CANOPY.length - 1, end = 5.2, n = 5;
  const grid: Grid = Array.from({ length: n + 1 }, (_, i) => CANOPY[last]!.map((p): Vec3 => {
    const t = i / n, k = (1 + Math.cos(t * Math.PI)) / 2, r = Math.max(roofHeight(p[2]), 0);
    return [JOIN + (end - JOIN) * t, r + (p[1] - r) * k + 0.009 * (i === 0 ? 0 : 1), p[2]];
  }));
  m.scope("tail", () => {
    for (const s of [1, -1]) {
      put(m, X, e, "canopy", cells(grid), s);
      // its side and rear edges closed down to the coach's roof
      const wall = (a: Vec3, b: Vec3, n: Vec3): void => {
        const p = (v: Vec3, y: number): Vec3 => [X(v[0]), v[1] - y, s * v[2]];
        m.facets("canopy", [p(a, 0), p(b, 0), p(b, 0.02), p(a, 0), p(b, 0.02), p(a, 0.02)], n);
      };
      for (let i = 0; i < n; i++) wall(grid[i]![ARCH.length - 1]!, grid[i + 1]![ARCH.length - 1]!, [0, 0.05, s]);
      for (let j = 0; j + 1 < ARCH.length; j++) wall(grid[n]![j]!, grid[n]![j + 1]!, [-e, 0, 0]);
    }
  });
}

/** The nose from its tip over the join to the dome's tail on the coach's roof, X the place of d behind the tip. */
export function drawEmu3000Nose(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) put(m, X, e, "white", WHITE_SKIN, s); });
    m.scope("canopy", () => { for (const s of [1, -1]) put(m, X, e, "canopy", BLACK_SKIN, s); });
    tail(m, X, e);
    frontPaint(m, X, e);
    sidePaint(m, X, e);
    below(m, X);
  });
}

/** The cab car's number behind the windscreen, on the viewer's left. */
export function drawScreenNumber(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("screen number", () => {
    const h = 0.075, w = 0.052, gap = 0.016, half = strokeWidth(number, w, gap) / 2;
    lay(m, X, e, e, BLACK_SKIN, "numberInk", threes(strokeText(number, -half, 0, h, w, gap, false, 0.013).map(([u, v]): Pt => [0.57 - u, 3.0 + v + u * 0.12])), 0.011, true, false);
  });
}
