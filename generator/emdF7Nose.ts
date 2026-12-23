// The EMD F7A's cab end (emdF7.ts; docs/models/us-carbodies.md): the short, nearly
// upright "bulldog" nose, its crown flowing up to the raked two-pane windscreen under
// the cab roof's brow, the two large lamps, the number boards in their housings on the
// nose's shoulders, the ribbed anticlimber, the pilot and the paint of each railroad.
//
// The surface is a depth map seen from the front, `noseDepth(z, y)`: two solids, the
// nose's bulb and the cab behind it, blended into each other where they meet (the soft
// fillet round the windscreen's foot), and closed onto the body's section at JOIN. It is
// drawn as one grid; every painted outline is given in (z, y) as seen from the front and
// cut along the grid's own triangles, so paint follows the drawn facets exactly.
//
// d is metres back from the nose tip, z the model's (+z right), y the height.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { roundRect } from "./dieselParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { add, cross, dot, lerp, mul, sub, unit, type Pt } from "./sliceLoft.ts";

/** Where the lofted body takes over, behind the tip. */
export const F7_JOIN = 2.08;
/** The nose's foot: the body's bottom edge. */
const FOOT = 1.32;
/** The coupler's centre. */
export const COUPLER_Y = 0.88;

/** The bulb's face on the centre line, [y, d]: nearly upright, rounding over into an almost level crown. */
const FACE: Pt[] = [
  [FOOT, 0], [1.6, 0.005], [2.0, 0.035], [2.35, 0.08], [2.7, 0.145], [2.9, 0.2], [3.05, 0.26], [3.18, 0.34],
  [3.28, 0.44], [3.36, 0.57], [3.42, 0.72], [3.47, 0.92], [3.51, 1.15], [3.54, 1.38], [3.56, 1.55], [3.6, 2.4], [4.4, 14],
];
/** The bulb's half width where it is widest, [y, z]: upright flanks, then a full round shoulder. */
const BULB: Pt[] = [[FOOT, 1.5], [2.6, 1.5], [2.8, 1.475], [2.95, 1.42], [3.08, 1.33], [3.2, 1.2], [3.3, 1.05], [3.39, 0.84], [3.46, 0.61], [3.51, 0.4], [3.55, 0.17], [3.57, 0]];
/** The bulb's plan: a superellipse from the centre line back to the join. */
const PLAN = 2.35;
/** The windscreen's plane on the centre line: its depth at y 3.6 and its rake; each pane swept back from the post. */
const SCREEN = { y: 3.6, d: 1.6, rake: 0.54, sweep: 0.25 };
/** The fillet between bulb and cab, and the brow's and corner pillars' radius. */
const FILLET = 0.34;
const BROW: Pt[] = [[2.7, 0.02], [3.15, 0.2], [4.4, 0.2]];

/** The body's section at the join, half (z >= 0) from the foot up to the crown, as the loft draws it. */
export interface F7Section {
  /** The side's half width at height y (foot to shoulder). */
  sideZ: (y: number) => number;
  /** The shoulder and the roof arc to the crown: [z, y]. */
  arc: readonly Pt[];
}

const smin = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Distance from (z, y) to the section's outline. */
function toOutline(s: F7Section, z: number, y: number): number {
  const S = s.arc[0]!;
  let best = y <= S[1] ? s.sideZ(y) - z : Infinity;
  for (let i = 0; i + 1 < s.arc.length; i++) {
    const [a, b] = [s.arc[i]!, s.arc[i + 1]!];
    const [vz, vy] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((z - a[0]) * vz + (y - a[1]) * vy) / (vz * vz + vy * vy)));
    best = Math.min(best, Math.hypot(z - a[0] - t * vz, y - a[1] - t * vy));
  }
  return Math.max(0, best);
}

/** The nose's surface: how far behind the tip it lies at (z, y) as seen from the front. */
export function noseDepth(s: F7Section, z0: number, y: number): number {
  const z = Math.abs(z0);
  const face = lerp(FACE, y), wide = lerp(BULB, y);
  const reach = Math.max(0, F7_JOIN - face);
  const bulb = z < wide ? face + reach * (1 - Math.pow(1 - Math.pow(z / wide, PLAN), 1 / PLAN)) : face + reach + (z - wide) * 5;
  const c = SCREEN;
  const post = Math.sqrt(z * z + 0.0036) - 0.06;
  const cab = c.d + c.rake * Math.max(-0.16, y - c.y) + c.sweep * post;
  const d = Math.min(F7_JOIN - 0.02, smin(bulb, cab, FILLET));
  const R = lerp(BROW, y);
  const r = Math.max(0, 1 - toOutline(s, z, y) / R);
  return d + (F7_JOIN - d) * (1 - Math.sqrt(1 - Math.min(1, r) ** 2));
}

/** The half width of the nose at height y, d behind the tip: where a line along its flank ends. */
export function noseHalf(s: F7Section, d: number, y: number): number {
  let [lo, hi] = [0, s.sideZ(Math.min(y, s.arc[0]![1]))];
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (noseDepth(s, mid, y) < d) lo = mid;
    else hi = mid;
  }
  return lo;
}

// --- the drawn grid -------------------------------------------------------------------------

interface Tri { p: [Vec3, Vec3, Vec3]; n: [Vec3, Vec3, Vec3]; q: [Pt, Pt, Pt]; box: [number, number, number, number] }

/** Row heights up to the shoulders, the paint's edges among them; above the last the rows bend into the roof's arc. */
const ROWS = [FOOT, 1.385, 1.45, 1.7, 1.95, 2.2, 2.45, 2.65, 2.82, 2.97];
const BEND = ROWS[ROWS.length - 1]!;
/** Where the bent rows cross the centre line. */
const CROWNS = [3.08, 3.18, 3.26, 3.33, 3.39, 3.44, 3.48, 3.51, 3.535, 3.56, 3.6, 3.68, 3.82, 3.98, 4.07, 4.13, 4.17, 4.19];

export interface F7Nose {
  s: F7Section;
  X: (d: number) => number;
  tris: Tri[];
  /** Quads of the base, by row. */
  rows: Vec3[][];
  ys: number[];
}

export function f7Nose(s: F7Section, X: (d: number) => number): F7Nose {
  const crown = s.arc[s.arc.length - 1]![1];
  const S = s.arc[0]!;
  // columns on the arc's own points, two more where the flank turns
  const cols = [...s.arc.map((p): Pt => [p[0] / S[0], p[1]]), ...[0.985, 0.997].map((k): Pt => [k, lerp([...s.arc].reverse().map((p): Pt => [p[0], p[1]]), k * S[0])])].sort((a, b) => a[0] - b[0]);
  const heights = [...ROWS.map((y) => ({ y, t: 0 })), ...[...CROWNS, crown].map((y) => ({ y: BEND, t: (y - BEND) / (crown - BEND) }))];
  const half = heights.map(({ y, t }) => cols.map(([k, top]): Vec3 => {
    const yy = y + (top - y) * t;
    const z = k * s.sideZ(y + (S[1] - y) * t);
    const edge = k > 1 - 1e-9 || t > 1 - 1e-9;
    return [edge ? F7_JOIN : noseDepth(s, z, yy), yy, z];
  }));
  const rows = half.map((r) => [...[...r].reverse().filter((p) => p[2] > 1e-9).map((p): Vec3 => [X(p[0]), p[1], -p[2]]), ...r.map((p): Vec3 => [X(p[0]), p[1], p[2]])]);
  const normals = rows.map((r) => r.map((): Vec3 => [0, 0, 0]));
  const raw: Array<[[number, number], [number, number], [number, number]]> = [];
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i + 1 < rows[j]!.length; i++) {
      // the diagonal lying closer to the surface at the quad's middle, mirrored about the centre line; by the outline the one that leaves no sliver
      const [a, b, c, e] = [rows[j]![i]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!, rows[j]![i + 1]!];
      const off = (p: Vec3, q: Vec3) => Math.abs((p[0] + q[0]) / 2 - X(noseDepth(s, (p[2] + q[2]) / 2, (p[1] + q[1]) / 2)));
      const half = i >= (rows[j]!.length - 1) / 2;
      const [o1, o2] = [off(a, b), off(c, e)];
      const right = Math.abs(o1 - o2) < 1e-6 ? half : o1 < o2;
      raw.push(...(right
        ? ([[[j, i], [j + 1, i], [j + 1, i + 1]], [[j, i], [j + 1, i + 1], [j, i + 1]]] as typeof raw)
        : ([[[j, i], [j + 1, i], [j, i + 1]], [[j + 1, i], [j + 1, i + 1], [j, i + 1]]] as typeof raw)));
    }
  const at = ([j, i]: [number, number]) => rows[j]![i]!;
  for (const t of raw) {
    const n = cross(sub(at(t[1]), at(t[0])), sub(at(t[2]), at(t[0])));
    for (const [j, i] of t) normals[j]![i] = add(normals[j]![i]!, n);
  }
  const tris = raw.map((t): Tri => {
    const p = t.map(at) as Tri["p"];
    const q = p.map((v): Pt => [v[2], v[1]]) as Tri["q"];
    const zs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
    return { p, n: t.map(([j, i]) => unit(normals[j]![i]!)) as Tri["n"], q, box: [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)] };
  });
  return { s, X, tris, rows, ys: heights.map((h) => h.y) };
}

/** The base surface, painted by height at its foot, and its floor. */
export function drawSurface(m: MeshBuilder, n: F7Nose, mat: (y: number) => string): void {
  for (const t of n.tris) m.tri(mat((t.q[0][1] + t.q[1][1] + t.q[2][1]) / 3), ...t.p);
  const foot = n.rows[0]!;
  const back: Vec3 = [n.X(F7_JOIN), FOOT, 0];
  const pts: Vec3[] = [];
  for (let i = 0; i + 1 < foot.length; i++) pts.push(back, foot[i]!, foot[i + 1]!);
  m.facets("underframe", pts, [0, -1, 0]);
}

const area = (p: readonly Pt[]): number => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]!; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Convex outlines in (z, y), seen from the front, painted `proud` off the surface: each cut along the grid's triangles. */
export function paintNose(m: MeshBuilder, n: F7Nose, mat: string, polys: readonly (readonly Pt[])[], proud: number): void {
  const drawn: Vec3[] = [];
  for (const poly0 of polys) {
    const A = area(poly0);
    if (Math.abs(A) < 1e-7) continue;
    const poly = A > 0 ? poly0 : [...poly0].reverse();
    const zs = poly.map((v) => v[0]), ys = poly.map((v) => v[1]);
    const [z0, z1, y0, y1] = [Math.min(...zs), Math.max(...zs), Math.min(...ys), Math.max(...ys)];
    for (const t of n.tris) {
      if (t.box[0] >= z1 || t.box[1] <= z0 || t.box[2] >= y1 || t.box[3] <= y0) continue;
      const full = area(t.q);
      if (Math.abs(full) < 1e-9) continue;
      let c: Pt[] = [...t.q];
      for (let i = 0; i < poly.length && c.length > 2; i++) {
        const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
        const f = (v: Pt) => (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]);
        const out: Pt[] = [];
        for (let k = 0; k < c.length; k++) {
          const [p, q] = [c[k]!, c[(k + 1) % c.length]!];
          const [fp, fq] = [f(p), f(q)];
          if (fp >= 0) out.push(p);
          if (fp * fq < 0) { const w = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w]); }
        }
        c = out;
      }
      if (c.length < 3 || Math.abs(area(c)) < 2e-7) continue;
      const pts = c.map((v): Vec3 => {
        const w = [area([v, t.q[1], t.q[2]]) / full, area([t.q[0], v, t.q[2]]) / full];
        const u = [w[0]!, w[1]!, 1 - w[0]! - w[1]!];
        const mix = (k: 0 | 1 | 2) => (g: [Vec3, Vec3, Vec3]) => g[0][k] * u[0]! + g[1][k] * u[1]! + g[2][k] * u[2]!;
        const p: Vec3 = [mix(0)(t.p), mix(1)(t.p), mix(2)(t.p)];
        return add(p, mul(unit([mix(0)(t.n), mix(1)(t.n), mix(2)(t.n)]), proud));
      });
      for (let k = 1; k + 1 < pts.length; k++) if (Math.abs(area([c[0]!, c[k]!, c[k + 1]!])) > 1e-7) drawn.push(pts[0]!, pts[k]!, pts[k + 1]!);
    }
  }
  // a depth map: every facet looks forward
  if (drawn.length) m.facets(mat, drawn, [1, 0, 0]);
}

// --- outlines in (z, y) ---------------------------------------------------------------------

export const mirror = (ps: readonly (readonly Pt[])[]): Pt[][] => ps.flatMap((p) => [p.map((q): Pt => [q[0], q[1]]), p.map((q): Pt => [-q[0], q[1]])]);
export const box = (z0: number, z1: number, y0: number, y1: number): Pt[] => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
/** Columns between two edges over the given z. */
export const between = (zs: readonly number[], lo: (z: number) => number, hi: (z: number) => number): Pt[][] =>
  zs.slice(1).map((b, i): Pt[] => [[zs[i]!, lo(zs[i]!)], [b, lo(b)], [b, hi(b)], [zs[i]!, hi(zs[i]!)]]);
/** A line of the given width along a path, mitred. */
export function line(path: readonly Pt[], w: number, closed = false): Pt[][] {
  const N = path.length;
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const sides = path.map((p, i): [Pt, Pt] => {
    // an open path's ends have one neighbour
    const prev = path[(i + N - 1) % N]!, next = path[(i + 1) % N]!;
    const a = closed || i > 0 ? dir(prev, p) : dir(p, next), b = closed || i + 1 < N ? dir(p, next) : a;
    const nx = -(a[1] + b[1]), ny = a[0] + b[0];
    const l = Math.hypot(nx, ny) || 1;
    const k = (w / 2) / Math.max(0.5, (nx / l) * -a[1] + (ny / l) * a[0]);
    return [[p[0] + (nx / l) * k, p[1] + (ny / l) * k], [p[0] - (nx / l) * k, p[1] - (ny / l) * k]];
  });
  return Array.from({ length: closed ? N : N - 1 }, (_, i) => { const [a, b] = [sides[i]!, sides[(i + 1) % N]!]; return [a[0], b[0], b[1], a[1]]; });
}
/** Lettering read from the front (its right hand is -z), centred at `zc`, on the baseline y. */
export function frontText(text: string, zc: number, y: number, h: number, w: number, gap: number, stroke: number): Pt[][] {
  const t = strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke);
  const out: Pt[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!].map(([u, v]): Pt => [zc - u, v]));
  return out;
}
export const disc = (z: number, y: number, r: number, sides = 14): Pt[] => Array.from({ length: sides }, (_, i) => [z + r * Math.cos((2 * Math.PI * i) / sides), y + r * Math.sin((2 * Math.PI * i) / sides)] as Pt);

// --- fittings -------------------------------------------------------------------------------

/** A turned part about an axis along x at (0 or z, y): its outline [x, r] from the back round to the front's middle. */
function turned(m: MeshBuilder, mat: string, z: number, y: number, prof: readonly Pt[], n = 20): void {
  const P = ([x, r]: Pt, i: number): Vec3 => { const a = (2 * Math.PI * i) / n; return [x, y + r * Math.sin(a), z + r * Math.cos(a)]; };
  for (let k = 0; k + 1 < prof.length; k++) {
    const [a, b] = [prof[k]!, prof[k + 1]!];
    const front: Vec3[] = [];
    for (let i = 0; i < n; i++) {
      const c = (2 * Math.PI * (i + 0.5)) / n;
      const q = [P(a, i), P(a, i + 1), P(b, i + 1), P(b, i)] as const;
      const pts: Vec3[] = b[1] < 1e-9 ? [q[0], q[1], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]];
      // a ring narrowing toward the middle looks forward all round
      if (b[1] < a[1]) front.push(...pts);
      else m.facets(mat, pts, [0, Math.sin(c), Math.cos(c)]);
    }
    if (front.length) m.facets(mat, front, [1, 0, 0]);
  }
}

/** The height of the upper lamp and of the lamp in the nose door. */
export const F7_LAMPS = { upper: 3.2, lower: 2.34, r: 0.25, rLow: 0.215 };

export interface F7NoseStyle {
  number: string;
  /** Paint of the upper lamp's housing, both lamps' rings, the number boards' housings and the grab irons. */
  hood: string;
  ring: string;
  lowRing: string;
  boards: string;
  grab: string;
  /** The brow and pillars' paint round the panes; the pilot, the ribbed anticlimber and its grooves, the box over the coupler. */
  frame: string;
  pilot: string;
  climber: string;
  groove: string;
  buffer: string;
  /** The hairline round the nose door, and the louvres' and hatch's shade. */
  seam: string;
  shade: string;
  base: (y: number) => string;
  paint: (n: F7Nose, on: (mat: string, polys: readonly (readonly Pt[])[], layer: number) => void, m: MeshBuilder) => void;
}

/** One windscreen pane (z > 0), from its foot at the post round to the outer corner: low and wide, its outer edge drawn in under the brow. */
const PANE: Pt[] = [[0.13, 3.605], [0.4, 3.585], [0.75, 3.54], [1.08, 3.475], [1.17, 3.475], [1.225, 3.53], [1.215, 3.66], [1.16, 3.78], [1.06, 3.87], [0.88, 3.945], [0.6, 4.005], [0.3, 4.035], [0.12, 4.04], [0.075, 4.0], [0.075, 3.65]];
export const F7_PANE: readonly Pt[] = PANE;
const grow = (p: readonly Pt[], w: number): Pt[] => {
  const N = p.length;
  return p.map((q, i): Pt => {
    const [a, b] = [p[(i + N - 1) % N]!, p[(i + 1) % N]!];
    const t = unit([b[0] - a[0], b[1] - a[1], 0]);
    return [q[0] + t[1] * w, q[1] - t[0] * w];
  });
};

function windscreen(m: MeshBuilder, n: F7Nose): void {
  for (const s of [1, -1]) {
    const side = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [s * z, y]);
    paintNose(m, n, "rubber", [side(grow(PANE, 0.035))], 0.006);
    paintNose(m, n, "cabGlass", [side(PANE)], 0.011);
    const at = (z: number, y: number, o: number): Vec3 => [n.X(noseDepth(n.s, z, y) - o), y, s * z];
    m.scope("wiper", () => m.rod("black", at(0.62, 4.06, 0.03), at(0.78, 3.68, 0.045), 0.011, 4));
  }
}

function lamps(m: MeshBuilder, n: F7Nose, st: F7NoseStyle): void {
  const X = n.X;
  const { upper, lower, r, rLow } = F7_LAMPS;
  m.scope("hood", () => {
    const front = X(0.13);
    // the housing runs back into the crown, its foot buried in the nose
    m.sweep(st.hood, "x", ngon(20, 0.12, 0, 0, upper + 0.12), X(1.28), ngon(20, r, 0, 0, upper), front - 0.11);
  });
  const ring = (mat: string, y: number, rr: number, back: number, front: number, deep: number) => m.scope(y === upper ? "upper lamp" : "door lamp", () => {
    turned(m, mat, 0, y, [[back, rr], [front - 0.03, rr + 0.015], [front, rr - 0.012], [front, rr - 0.05], [front - 0.05, rr - 0.06]], 24);
    turned(m, "reflector", 0, y, [[front - 0.05, rr - 0.06], [front - deep, rr * 0.45], [front - deep, 0]], 24);
  });
  const upFront = X(0.13), lowFront = X(-0.035);
  ring(st.ring, upper, r, upFront - 0.13, upFront, 0.09);
  ring(st.lowRing, lower, rLow, X(0.12), lowFront, 0.07);
  const bulb = (z: number, y: number, x: number, rr: number) => m.sweep("lampHead", "x", ngon(14, rr, 0, z, y), x - 0.068, ngon(14, rr, 0, z, y), x - 0.04);
  m.scope("bulbs", () => {
    bulb(0, upper, upFront, 0.125);
    for (const z of [-0.075, 0.075]) bulb(z, lower, lowFront, 0.066);
  });
}

/** The number boards: boxes with rounded ends standing out of the nose's shoulders, a black board with white figures in each. */
function numberBoards(m: MeshBuilder, n: F7Nose, st: F7NoseStyle): void {
  const y = 2.62;
  for (const s of [1, -1])
    m.scope(s > 0 ? "right" : "left", () => {
      const [a, b] = [0.36, 0.98].map((d): Vec3 => [n.X(d), y, s * noseHalf(n.s, d, y)]);
      const t = unit(sub(b!, a!));
      let out = unit(cross(t, [0, 1, 0]));
      if (out[0] < 0) out = mul(out, -1);
      const mid = mul(add(a!, b!), 0.5);
      const bulge = noseDepth(n.s, mid[2], y);
      const c = add(mid, mul(out, Math.max(0, (mid[0] - n.X(bulge)) * -out[0]) + 0.13));
      // u to the reader's right
      const right = mul(t, s > 0 ? -1 : 1).map((v) => v) as Vec3;
      const rgt: Vec3 = dot(cross([0, 1, 0], out), right) > 0 ? right : mul(right, -1);
      const P = (u: number, v: number, o: number): Vec3 => add(add(c, mul(rgt, u)), add([0, v, 0], mul(out, o)));
      const ringAt = (hw: number, hh: number, rr: number, o: number, k = 4) => roundRect(-hw, hw, -hh, hh, rr, k).map(([u, v]) => P(u, v, o));
      m.slab(st.boards, ringAt(0.42, 0.18, 0.1, 0), mul(out, -0.42));
      m.slab("boardBlack", ringAt(0.37, 0.13, 0.05, 0.006), mul(out, -0.02));
      const [h, w, gap] = [0.17, 0.115, 0.035];
      m.facets("boardWhite", strokeText(st.number, -strokeWidth(st.number, w, gap) / 2, -h / 2, h, w, gap, false, 0.032).map(([u, v]) => P(u, v, 0.011)), out);
    });
}

/** The nose's plan at height y pushed `o` outward: points [x, z] from half width z0 round to d1 behind the tip (z > 0). */
function planPath(n: F7Nose, y: number, z0: number, d1: number, k: number): Array<{ p: Pt; o: Pt }> {
  const zEnd = noseHalf(n.s, d1, y);
  const a0 = Math.asin(z0 / 1.5), a1 = Math.asin(Math.min(1, zEnd / 1.5));
  const at = (a: number): Pt => { const z = 1.5 * Math.sin(a); return [n.X(noseDepth(n.s, z, y)), z]; };
  return Array.from({ length: k + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / k;
    const [p, q] = [at(a - 0.01), at(Math.min(Math.PI / 2, a + 0.01))];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { p: at(a), o: [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] };
  });
}

/** The ribbed anticlimber round the nose's foot, the riveted strip and the apron tucked in under it. */
const CLIMBER: ReadonlyArray<readonly [y: number, out: number]> = [
  [1.462, -0.01], [1.462, 0.062], [1.4, 0.062], [1.39, 0.04], [1.365, 0.04], [1.355, 0.062], [1.31, 0.062], [1.3, 0.04], [1.275, 0.04], [1.265, 0.062],
  [1.215, 0.062], [1.215, 0.012], [1.14, 0.01], [1.05, -0.03], [0.98, -0.1],
];
function anticlimber(m: MeshBuilder, n: F7Nose, st: F7NoseStyle): void {
  const path = planPath(n, 1.45, 0.3, 1.2, 11);
  for (const s of [1, -1]) {
    const P = (i: number, [y, o]: readonly [number, number]): Vec3 => { const { p, o: q } = path[i]!; return [p[0] + q[0] * o, y, s * (p[1] + q[1] * o)]; };
    CLIMBER.slice(1).forEach((b, k) => {
      const a = CLIMBER[k]!;
      // the grooves between the ribs darker; the riveted strip and the tuck in the pilot's paint
      const mat = k >= 11 ? st.pilot : k === 3 || k === 7 ? st.groove : st.climber;
      const [dy, dout] = [b[0] - a[0], b[1] - a[1]];
      for (let i = 0; i + 1 < path.length; i++) {
        const o = path[i]!.o;
        const face: Vec3 = [-dy * o[0], dout, -dy * o[1] * s];
        m.facets(mat, [P(i, a), P(i + 1, a), P(i + 1, b), P(i, a), P(i + 1, b), P(i, b)], face);
      }
    });
    // its ends, behind the nose's corner and beside the buffer box, and its floor
    for (const [i, face] of [[path.length - 1, [-1, 0, 0]], [0, [0, 0, -s]]] as const) for (let k = 1; k < CLIMBER.length; k++) {
      const [a, b] = [CLIMBER[k - 1]!, CLIMBER[k]!];
      if (Math.abs(a[0] - b[0]) < 1e-6) continue;
      const inner = (y: number): Vec3 => P(i, [y, -0.1]);
      m.facets(k > 11 ? st.pilot : st.climber, [P(i, a), P(i, b), inner(b[0]), ...(a[1] > -0.1 ? [P(i, a), inner(b[0]), inner(a[0])] : [])], [...face]);
    }
    m.facets("underframe", [[n.X(1.2), 0.98, 0], [n.X(1.2), 0.98, s * 1.28], [n.X(1.2), FOOT, s * 1.28], [n.X(1.2), 0.98, 0], [n.X(1.2), FOOT, s * 1.28], [n.X(1.2), FOOT, 0]], [-1, 0, 0]);
    const low = CLIMBER[CLIMBER.length - 1]!, hub: Vec3 = [n.X(1.2), low[0], s * 0.3];
    for (let i = 0; i + 1 < path.length; i++) m.facets("underframe", [hub, P(i, low), P(i + 1, low)], [0, -1, 0]);
  }
  m.scope("rivets", () => {
    for (const s of [1, -1]) for (const { p, o } of planPath(n, 1.45, 0.42, 1.16, 13)) {
      const c: Vec3 = [p[0] + o[0] * 0.013, 1.175, s * (p[1] + o[1] * 0.013)];
      const t: Vec3 = [-o[1], 0, s * o[0]];
      const q = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([a, b]): Vec3 => add(add(c, mul(t, 0.013 * a!)), [0.008 * o[0], 0.013 * b!, 0.008 * o[1] * s]));
      m.facets(st.groove, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [o[0], 0, o[1] * s]);
    }
  });
}

/** The pilot: a curved plate flaring forward and out from under the anticlimber to just over the rail, open round the coupler, the toe's corners cut away. */
export const F7_PILOT = { top: 1.04, foot: 0.17, reach: -0.24, half: 1.38 };
function pilot(m: MeshBuilder, n: F7Nose, st: F7NoseStyle): void {
  const T = F7_PILOT;
  const surf = (z: number, t: number, back = 0): Vec3 => {
    // t 0 the top, 1 the foot; the foot's corners cut up
    const w = 1.36 + (T.half - 1.36) * t;
    const tip = 0.09 + (T.reach - 0.09) * t;
    const L = 0.77 + 0.05 * t, p = 2.6;
    const k = Math.min(1, z / w);
    const d = tip + L * (1 - Math.pow(1 - Math.pow(k, p), 1 / p));
    const cut = Math.max(0, z - 0.9);
    const y = T.top + (T.foot + 0.9 * cut * t - T.top) * t;
    return [n.X(d + back), y, Math.max(0, z - (z > 0.5 ? back : 0))];
  };
  const zs = [0, 0.22, 0.44, 0.68, 0.9, 1.08, 1.2, 1.29, 1.35];
  const ts = [0, 0.24, 0.48, 0.74, 1];
  const open = (i: number, j: number) => zs[i + 1]! <= 0.44 + 1e-9 && ts[j + 1]! <= 0.48 + 1e-9;
  const wAt = (t: number, i: number) => (i === zs.length - 1 ? 1.36 + (T.half - 1.36) * t : zs[i]!);
  for (const s of [1, -1]) {
    const V = (i: number, j: number, back: number): Vec3 => { const q = surf(wAt(ts[j]!, i), ts[j]!, back); return [q[0], q[1], s * q[2]]; };
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, face: Vec3) => m.facets(st.pilot, [a, b, c, a, c, d], face);
    for (let i = 0; i + 1 < zs.length; i++)
      for (let j = 0; j + 1 < ts.length; j++) {
        if (open(i, j)) continue;
        const face: Vec3 = [1, 0.1, s * 0.9 * (zs[i]! > 1 ? 1 : 0)];
        quad(V(i, j, 0), V(i + 1, j, 0), V(i + 1, j + 1, 0), V(i, j + 1, 0), face);
        quad(V(i, j, 0.03), V(i + 1, j, 0.03), V(i + 1, j + 1, 0.03), V(i, j + 1, 0.03), mul(face, -1));
        if (j + 2 === ts.length) quad(V(i, j + 1, 0), V(i + 1, j + 1, 0), V(i + 1, j + 1, 0.03), V(i, j + 1, 0.03), zs[i]! > 0.8 ? [-0.3, -1, s] : [0, -1, 0]);
        if (j === 0) quad(V(i, 0, 0), V(i + 1, 0, 0), V(i + 1, 0, 0.03), V(i, 0, 0.03), [0, 1, 0]);
        if (j > 0 && open(i, j - 1)) quad(V(i, j, 0), V(i + 1, j, 0), V(i + 1, j, 0.03), V(i, j, 0.03), [0, 1, 0]);
        if (i > 0 && open(i - 1, j)) quad(V(i, j, 0), V(i, j + 1, 0), V(i, j + 1, 0.03), V(i, j, 0.03), [0, 0, -s]);
        if (i + 2 === zs.length) quad(V(i + 1, j, 0), V(i + 1, j + 1, 0), V(i + 1, j + 1, 0.03), V(i + 1, j, 0.03), [-1, 0, 0]);
      }
  }
}

/** An AAR knuckle coupler on end e, its shank running in at |x| = sill, its head reaching the coupler's face at |x| = face. */
export function f7Coupler(m: MeshBuilder, e: number, sill: number, face: number): void {
  const y = COUPLER_Y, at = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  block(m, "knuckle", ...at(sill - 0.3, face - 0.34), y - 0.09, y + 0.09, -0.11, 0.11);
  block(m, "knuckle", ...at(face - 0.34, face), y - 0.2, y + 0.16, -0.17, 0.13);
  block(m, "knuckle", ...at(face - 0.31, face - 0.02), y - 0.14, y + 0.1, 0.13, 0.25);
}

/** Everything ahead of the join: the painted surface and what stands on it. */
export function drawF7Nose(m: MeshBuilder, n: F7Nose, st: F7NoseStyle, face: number): void {
  const X = n.X;
  const on = (mat: string, polys: readonly (readonly Pt[])[], layer: number) => paintNose(m, n, mat, polys, 0.001 + 0.002 * layer);
  m.scope("surface", () => drawSurface(m, n, st.base));
  m.scope("paint", () => st.paint(n, on, m));
  m.scope("door", () => {
    on(st.seam, line([[-0.36, 1.58], [0.36, 1.58], [0.36, 2.7], [-0.36, 2.7]], 0.012, true), 5);
    // the latch on the door's edge
    const z = 0.3;
    block(m, st.grab, X(noseDepth(n.s, z, 2.2)) - 0.01, X(noseDepth(n.s, z, 2.2)) + 0.03, 2.18, 2.21, z - 0.07, z + 0.03);
  });
  m.scope("louvres", () => on(st.shade, mirror([0, 1, 2, 3, 4, 5].map((k) => box(1.04, 1.18, 1.5 + k * 0.045, 1.52 + k * 0.045))), 5));
  m.scope("hatch", () => on(st.shade, line([[0.5, 3.05], [0.82, 3.05], [0.78, 3.24], [0.48, 3.24]], 0.01, true), 5));
  m.scope("windscreen", () => windscreen(m, n));
  m.scope("headlights", () => lamps(m, n, st));
  m.scope("number boards", () => numberBoards(m, n, st));
  m.scope("class lights", () => {
    for (const s of [1, -1]) {
      const [z, y] = [1.1, 2.95];
      const e = 0.02;
      const P = (zz: number, yy: number): Vec3 => [X(noseDepth(n.s, zz, yy)), yy, s * zz];
      let nn = unit(cross(sub(P(z + e, y), P(z - e, y)), sub(P(z, y + e), P(z, y - e))));
      if (nn[0] < 0) nn = mul(nn, -1);
      // turned toward the front
      nn = unit([nn[0] + 0.7, nn[1] * 0.4, nn[2]]);
      const u = unit(cross([0, 1, 0], nn)), v = cross(nn, u);
      const ring = (r: number, o: number) => Array.from({ length: 10 }, (_, i): Vec3 => add(add(P(z, y), mul(nn, o)), add(mul(u, r * Math.cos((i * Math.PI) / 5)), mul(v, r * Math.sin((i * Math.PI) / 5)))));
      m.slab(st.climber, ring(0.062, 0.05), mul(nn, -0.13));
      m.slab("classLamp", ring(0.047, 0.062), mul(nn, -0.012));
    }
  });
  m.scope("grab irons", () => {
    for (const s of [1, -1]) {
      const at = (z: number, y: number, o: number): Vec3 => [X(noseDepth(n.s, z, y)) + o, y, s * z];
      const [a, b] = [at(0.53, 2.72, 0.075), at(0.53, 2.08, 0.075)];
      m.rod(st.grab, a, b, 0.015, 5);
      m.rod(st.grab, at(0.53, 2.71, -0.02), a, 0.015, 5, false);
      m.rod(st.grab, at(0.53, 2.09, -0.02), b, 0.015, 5, false);
      // the rail along the brow, over the panes
      const brow = [[0.14, 4.32], [0.5, 4.3], [0.85, 4.22], [1.16, 4.06]].map(([z, y]): Vec3 => [X(2.12 + 0.06 * z!), y!, s * z!]);
      for (let i = 0; i + 1 < brow.length; i++) m.rod(st.grab, brow[i]!, brow[i + 1]!, 0.013, 4);
      for (const [i, drop] of [[0, 0.11], [3, 0.1]] as const) m.rod(st.grab, brow[i]!, [brow[i]![0] - 0.03, brow[i]![1] - drop, brow[i]![2]], 0.013, 4, false);
    }
  });
  m.scope("anticlimber", () => {
    anticlimber(m, n, st);
    m.scope("buffer", () => block(m, st.buffer, X(0.1), X(-0.2), 1.19, 1.475, -0.34, 0.34));
  });
  m.scope("pilot", () => pilot(m, n, st));
  m.scope("draft gear", () => block(m, "black", X(1.1), X(0.3), 0.6, FOOT - 0.01, -0.6, 0.6));
  m.scope("hoses", () => {
    for (const s of [1, -1]) for (const z of s > 0 ? [0.62, 0.72] : [0.6, 0.7, 0.8]) {
      const q: Vec3[] = [[X(0.0), 1.12, s * z], [X(-0.12), 0.9, s * z], [X(-0.18), 0.62, s * (z - 0.03)], [X(-0.16), 0.46, s * (z - 0.08)]];
      for (let i = 0; i + 1 < q.length; i++) m.rod("rubber", q[i]!, q[i + 1]!, 0.02, 5);
    }
  });
  m.scope("coupler", () => f7Coupler(m, 1, X(0.38), face));
}
