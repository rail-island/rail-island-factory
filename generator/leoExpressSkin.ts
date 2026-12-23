// Drawing on facet skins for the LEO Express class 480 (leoExpressNose.ts, leoExpressCar.ts): grids of
// points in [d, y, z] - metres behind the bumper, over the rail, out from the centre line - turned into
// triangles, colour fields cut into them along measured outlines, marks laid on them, and the ribbons
// the operator's italic lettering is drawn with.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";

export type At = (d: number) => number;
export type Grid = Vec3[][];
/** A facet of the right half in [d, y, z], z out from the centre line. */
export interface Tri { mat: string; p: Vec3[]; n: Vec3 }

export const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
export const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** The table's value at u, straight between its entries and level beyond them. */
export function along(table: ReadonlyArray<readonly [number, number]>, u: number): number {
  if (u <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const a = table[i - 1]!, b = table[i]!;
    if (u <= b[0]) return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
  }
  return table[table.length - 1]![1];
}

/** The grid's cells, each split along its shorter diagonal, facing `turn` times (along the rows x along the columns); `paint` names the cell's colour ("" leaves it open). */
export function cells(g: Grid, turn: number, paint: (i: number, j: number) => string): Tri[] {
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
/** Triangles drawn on side s of a car whose front lies at e. */
export function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
  for (const t of tris) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}

/** Twice the signed area of a triangle seen along an axis. */
const turnOf = (a: Pt, b: Pt, c: Pt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const ccw = (q: readonly Pt[]): readonly Pt[] => {
  let sum = 0;
  for (let i = 1; i + 1 < q.length; i++) sum += turnOf(q[0]!, q[i]!, q[i + 1]!);
  return sum >= 0 ? q : [...q].reverse();
};
/** A polygon's part on the left of a - b (`keep` 1) or on its right (-1), seen along `axis`: [z, y] from ahead (2), [d, y] from the side (0). */
function half(poly: readonly Vec3[], axis: 0 | 2, a: Pt, b: Pt, keep: number): Vec3[] {
  const f = (p: Vec3): number => keep * turnOf(a, b, [p[axis], p[1]]), out: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, u = f(p), v = f(q);
    if (u >= 0) out.push(p);
    if ((u > 0 && v < 0) || (u < 0 && v > 0)) out.push(mix(p, q, u / (u - v)));
  }
  return out;
}
function fanOf(poly: readonly Vec3[], mat: string, n: Vec3): Tri[] {
  const out: Tri[] = [];
  for (let i = 1; i + 1 < poly.length; i++) if (length(cross(minus(poly[i]!, poly[0]!), minus(poly[i + 1]!, poly[0]!))) > 2e-6) out.push({ mat, p: [poly[0]!, poly[i]!, poly[i + 1]!], n });
  return out;
}
/** Convex outlines cut into a skin: the parts inside take `mat` ("" cuts them out). */
export function carve(skin: readonly Tri[], axis: 0 | 2, mat: string, outlines: ReadonlyArray<readonly Pt[]>): Tri[] {
  let now: Tri[] = [...skin];
  for (const o of outlines) {
    const q = ccw(o), next: Tri[] = [];
    for (const t of now) {
      if (inside([t], axis, [q]).length === 0) { next.push(t); continue; }
      let rest: Vec3[] = t.p;
      for (let i = 0; i < q.length && rest.length > 2; i++) {
        const a = q[i]!, b = q[(i + 1) % q.length]!;
        next.push(...fanOf(half(rest, axis, a, b, -1), t.mat, t.n));
        rest = half(rest, axis, a, b, 1);
      }
      if (mat !== "" && rest.length > 2) next.push(...fanOf(rest, mat, t.n));
    }
    now = next;
  }
  return now;
}
/** The parts of a skin inside convex outlines. */
export function inside(skin: readonly Tri[], axis: 0 | 2, outlines: ReadonlyArray<readonly Pt[]>, mat?: string): Tri[] {
  const out: Tri[] = [];
  for (const o of outlines) {
    const q = ccw(o), lo: Pt = [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1]))], hi: Pt = [Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
    for (const t of skin) {
      if (t.p.every((p) => p[axis] <= lo[0]) || t.p.every((p) => p[axis] >= hi[0]) || t.p.every((p) => p[1] <= lo[1]) || t.p.every((p) => p[1] >= hi[1])) continue;
      let r: Vec3[] = t.p;
      for (let i = 0; i < q.length && r.length > 2; i++) r = half(r, axis, q[i]!, q[(i + 1) % q.length]!, 1);
      if (r.length > 2) out.push(...fanOf(r, mat ?? t.mat, t.n));
    }
  }
  return out;
}
/** Convex outlines laid `proud` on a skin, all facets moved one way so that the pieces meet. */
export function lay(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], axis: 0 | 2, mat: string, outlines: ReadonlyArray<readonly Pt[]>, proud: number): void {
  const move = (p: Vec3): Vec3 => {
    const k = axis === 2 ? [0.95, 0.5 * Math.min(1, p[2] / 0.4)] : [0.4, 1];
    return [p[0] - k[0]! * proud, p[1], p[2] + k[1]! * proud];
  };
  put(m, X, e, inside(skin, axis, outlines, mat).map((t) => ({ ...t, p: t.p.map(move) })), s);
}

/** The strip between two curves over d as convex pieces. */
export function between(upper: readonly Pt[], lower: readonly Pt[]): Pt[][] {
  const ds = [...new Set([...upper, ...lower].map((p) => p[0]))].sort((a, b) => a - b), out: Pt[][] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const a = ds[i]!, b = ds[i + 1]!, q: Pt[] = [[a, along(lower, a)], [b, along(lower, b)], [b, along(upper, b)], [a, along(upper, a)]];
    if (q[3]![1] - q[0]![1] > 1e-6 || q[2]![1] - q[1]![1] > 1e-6) out.push(q[3]![1] - q[0]![1] <= 1e-6 ? q.slice(0, 3) : q);
  }
  return out;
}
export const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
export function rounded(d0: number, d1: number, y0: number, y1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [], c: ReadonlyArray<readonly [number, number, number]> = [[d1 - r, y0 + r, -90], [d1 - r, y1 - r, 0], [d0 + r, y1 - r, 90], [d0 + r, y0 + r, 180]];
  for (const k of c) for (let i = 0; i <= n; i++) { const a = ((k[2] + (90 * i) / n) * Math.PI) / 180; out.push([k[0] + r * Math.cos(a), k[1] + r * Math.sin(a)]); }
  return out;
}

/** A line w wide along points as convex pieces, mitred at its bends; `closed` joins its ends. */
export function ribbon(line: readonly Pt[], w: number, closed = false): Pt[][] {
  const n = line.length, edge: Pt[][] = [];
  const dir = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < n; i++) {
    const p = line[i]!, a = i > 0 ? line[i - 1]! : closed ? line[n - 1]! : undefined, b = i + 1 < n ? line[i + 1]! : closed ? line[0]! : undefined;
    const u = a ? dir(a, p) : dir(p, b!), v = b ? dir(p, b) : u;
    const t: Pt = [-(u[1] + v[1]), u[0] + v[0]], k = (w / 2) * 2 / (t[0] * t[0] + t[1] * t[1]);
    edge.push([[p[0] + t[0] * k, p[1] + t[1] * k], [p[0] - t[0] * k, p[1] - t[1] * k]]);
  }
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) { const a = edge[i]!, b = edge[(i + 1) % n]!; out.push([a[1]!, b[1]!, b[0]!, a[0]!]); }
  return out;
}

/** LEO's three letters as the operator drew them in 2012, 0.57 high: rounded corners, the L's and the E's left ends open; [line, closed]. */
const LEO: ReadonlyArray<readonly [readonly Pt[], boolean]> = [
  [[[0.05, 0.57], [0.05, 0.1], [0.095, 0.05], [0.33, 0.05]], false],
  [[[0.84, 0.522], [0.51, 0.522], [0.455, 0.465], [0.455, 0.1], [0.5, 0.05], [0.84, 0.05]], false],
  [[[0.505, 0.285], [0.79, 0.285]], false],
  [[[1.02, 0.522], [0.99, 0.49], [0.99, 0.09], [1.03, 0.05], [1.33, 0.05], [1.385, 0.1], [1.385, 0.48], [1.345, 0.522]], true],
];
/** EXPRESS in the same hand, 0.24 high, thin. */
const X_GLYPHS: Record<string, ReadonlyArray<readonly Pt[]>> = {
  E: [[[0.24, 0.207], [0.045, 0.207], [0.018, 0.18], [0.018, 0.045], [0.045, 0.018], [0.24, 0.018]], [[0.036, 0.113], [0.2, 0.113]]],
  X: [[[0.03, 0.207], [0.22, 0.018]], [[0.22, 0.207], [0.03, 0.018]]],
  P: [[[0.018, 0], [0.018, 0.09]], [[0.03, 0.207], [0.205, 0.207], [0.23, 0.18], [0.23, 0.125], [0.205, 0.098], [0.018, 0.098]]],
  R: [[[0.018, 0], [0.018, 0.09]], [[0.03, 0.207], [0.205, 0.207], [0.23, 0.18], [0.23, 0.125], [0.205, 0.098], [0.018, 0.098]], [[0.12, 0.098], [0.225, 0]]],
  S: [[[0.24, 0.207], [0.045, 0.207], [0.02, 0.185], [0.02, 0.135], [0.045, 0.113], [0.2, 0.113], [0.225, 0.09], [0.225, 0.04], [0.2, 0.018], [0.01, 0.018]]],
};
const SLANT = 0.56;
const slanted = (q: Pt[], u: number, k: number): Pt[] => q.map((p): Pt => [(u + p[0] + p[1] * SLANT) * k, p[1] * k]);
/** The operator's name of 2012 on one line, LEO 0.57 k high, as convex pieces from its lower left corner. */
export function leoExpress2012(k: number): Pt[][] {
  const out: Pt[][] = [];
  for (const [line, closed] of LEO) for (const q of ribbon(line, 0.097, closed)) out.push(slanted(q, 0, k));
  [..."EXPRESS"].forEach((c, i) => { for (const line of X_GLYPHS[c]!) for (const q of ribbon(line, 0.036)) out.push(slanted(q.map((p): Pt => [p[0] * 1.06, p[1] * 1.06]), 1.65 + i * 0.315, k)); });
  return out;
}

/** The bold round lower case of the present name, x-height 0.5, letters 0.36 wide. */
const round = (a0: number, a1: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [0.18 + 0.135 * Math.cos(a), 0.25 + 0.205 * Math.sin(a)]; });
const NOW: Record<string, { w: number; lines: ReadonlyArray<readonly [readonly Pt[], boolean]> }> = {
  l: { w: 0.1, lines: [[[[0.05, 0.7], [0.05, 0]], false]] },
  e: { w: 0.36, lines: [[[[0.05, 0.25], [0.31, 0.25], ...round(20, 310, 9)], false]] },
  o: { w: 0.36, lines: [[round(0, 330, 11), true]] },
  x: { w: 0.36, lines: [[[[0.05, 0.5], [0.31, 0]], false], [[[0.31, 0.5], [0.05, 0]], false]] },
  p: { w: 0.36, lines: [[[[0.05, 0.5], [0.05, -0.19]], false], [round(150, -150, 9), false]] },
  r: { w: 0.24, lines: [[[[0.05, 0.5], [0.05, 0]], false], [[[0.07, 0.34], [0.13, 0.43], [0.24, 0.45]], false]] },
  s: { w: 0.31, lines: [[[[0.28, 0.4], [0.2, 0.455], [0.1, 0.44], [0.055, 0.37], [0.09, 0.29], [0.22, 0.22], [0.26, 0.14], [0.22, 0.06], [0.12, 0.045], [0.03, 0.1]], false]] },
};
/** A word in it as convex pieces, k times that size, its letters `w` times as wide. */
export function leoNow(text: string, k: number, w = 1): Pt[][] {
  const out: Pt[][] = [];
  let u = 0;
  for (const c of text) {
    const g = NOW[c]!;
    for (const [line, closed] of g.lines) for (const q of ribbon(line, 0.105, closed)) out.push(q.map((p): Pt => [(u + p[0]) * k * w, p[1] * k]));
    u += g.w + 0.06;
  }
  return out;
}
