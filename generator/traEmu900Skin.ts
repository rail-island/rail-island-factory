// The TRA EMU900's body section, the surface of its nose and the paint laid on the coach's sides, measured
// with cameras fitted to the photographs in assets/tra-emu900/SOURCES.md. d is metres behind the nose's
// tip (or a middle car's front end wall), y metres above the rail, z across. The skin's grid and the paint
// laid on it are the Puyuma's (traTemu2000Skin.ts).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { areaOf, box, within, type At } from "./traTemu2000Skin.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and the kink over it with their half widths over W, the roof's power and its arc's pieces. */
export const BODY = { W: 1.445, Y: 1.3, S: 3.2, C: 3.6, lean: 0.985, B: 0.995, A: 1.1, wa: 0.996, wl: 0.984, roofPower: 2.5, arc: 7 } as const;
/** The nose's join with the coach body behind the tip: the seam ahead of the cab's side window. */
export const JOIN = 1.76;

/** The body's half width by height, hem to crown. */
export const HALF: Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];
/** The nose's half width: tucked in below the hem, then the coach's. */
export const WIDTH: Pt[] = [[0.55, 1.15], [0.7, 1.24], [0.8, 1.3], [0.93, 1.37], ...HALF];

// ---------------------------------------------------------------------------
// the nose's surface

/** Where the table's columns lie, as shares of the half width. */
const SHARES: readonly number[] = [0, 0.2, 0.4, 0.55, 0.68, 0.8, 0.9, 1];
/** d behind the tip by height and share: the bonnet's bulge at 1.5 m, the raked windscreen over it, the sides swept back flat to the join. */
const DEPTH: ReadonlyArray<readonly [number, readonly number[]]> = [
  [0.55, [0.24, 0.25, 0.27, 0.33, 0.43, 0.7, 1.08, JOIN]],
  [0.8, [0.12, 0.12, 0.15, 0.2, 0.38, 0.84, 1.3, JOIN]],
  [0.95, [0.07, 0.07, 0.11, 0.2, 0.45, 0.9, 1.33, JOIN]],
  [1.27, [0.02, 0.025, 0.06, 0.16, 0.44, 0.89, 1.32, JOIN]],
  [1.5, [0, 0.01, 0.035, 0.11, 0.37, 0.84, 1.3, JOIN]],
  [1.7, [0.03, 0.035, 0.07, 0.16, 0.35, 0.8, 1.29, JOIN]],
  [1.9, [0.09, 0.095, 0.13, 0.21, 0.37, 0.75, 1.26, JOIN]],
  [2.1, [0.155, 0.16, 0.2, 0.28, 0.41, 0.74, 1.23, JOIN]],
  [2.3, [0.235, 0.24, 0.26, 0.32, 0.45, 0.76, 1.23, JOIN]],
  [2.6, [0.385, 0.385, 0.39, 0.42, 0.5, 0.77, 1.23, JOIN]],
  [2.9, [0.59, 0.6, 0.63, 0.69, 0.8, 1.03, 1.37, JOIN]],
  [3.1, [0.75, 0.77, 0.84, 0.96, 1.12, 1.3, 1.51, JOIN]],
  [3.25, [0.9, 0.92, 1.0, 1.17, 1.35, 1.47, 1.59, JOIN]],
  [3.38, [1.11, 1.13, 1.21, 1.36, 1.5, 1.59, 1.67, JOIN]],
  [3.48, [1.35, 1.36, 1.42, 1.53, 1.63, 1.69, 1.72, JOIN]],
  [3.55, [1.55, 1.56, 1.59, 1.63, 1.68, 1.71, 1.74, JOIN]],
  [BODY.C, [JOIN, JOIN, JOIN, JOIN, JOIN, JOIN, JOIN, JOIN]],
];
/** A smooth curve through points at rising places, its slopes held where the points turn. */
function through(at: readonly number[], v: readonly number[], x: number): number {
  const n = at.length;
  if (x <= at[0]!) return v[0]!;
  if (x >= at[n - 1]!) return v[n - 1]!;
  let i = 0;
  while (x > at[i + 1]!) i++;
  const rise = (k: number): number => (v[k + 1]! - v[k]!) / (at[k + 1]! - at[k]!);
  const slope = (k: number): number => {
    if (k === 0) return rise(0);
    if (k === n - 1) return rise(n - 2);
    const a = rise(k - 1), b = rise(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = at[i + 1]! - at[i]!, t = (x - at[i]!) / h, u = 1 - t;
  return v[i]! * u * u * (1 + 2 * t) + v[i + 1]! * t * t * (3 - 2 * t) + h * slope(i) * t * u * u - h * slope(i + 1) * t * t * u;
}
const LEVELS: readonly number[] = DEPTH.map((r) => r[0]);
/** The skin's d at half width z and height y. */
export function surface(z: number, y: number): number {
  const share = Math.min(1, z / Math.max(1e-6, edgeAt(WIDTH, y)));
  return through(LEVELS, DEPTH.map((r) => through(SHARES, r[1], share)), y);
}

// ---------------------------------------------------------------------------
// paint on the coach's sides

const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [HALF[i]!, HALF[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(HALF.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s of the coach body, `proud` off it, cut where the side folds. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  for (let i = 0; i + 1 < HALF.length; i++) {
    const y0 = HALF[i]![0], z0 = HALF[i]![1], y1 = HALF[i + 1]![0], z1 = HALF[i + 1]![1];
    const cut = within([poly], [-99, 99, y0, y1]);
    if (!cut.length) continue;
    const p = cut[0]!, n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs(areaOf([p[0]!, p[k]!, p[k + 1]!])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
  }
}
export function paints(m: MeshBuilder, X: At, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  for (const p of polys) paint(m, X, s, mat, p, proud);
}
/** A rounded rectangle's outline, `n` steps a corner. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number, n = 3): Pt[] {
  if (r <= 0) return box(u0, u1, v0, v1);
  const turns: ReadonlyArray<readonly [number, number, number]> = [[u1 - r, v0 + r, -0.5], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 0.5], [u0 + r, v0 + r, 1]];
  return turns.flatMap(([u, v, a]) => Array.from({ length: n + 1 }, (_, i): Pt => { const t = (a + (i / n) * 0.5) * Math.PI; return [u + r * Math.cos(t), v + r * Math.sin(t)]; }));
}
