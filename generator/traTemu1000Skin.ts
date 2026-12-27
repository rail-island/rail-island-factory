// The TEMU1000 "Taroko"'s body section and the paint on the coach's sides, cut along their folds.
// d is metres behind the nose's tip (or a middle car's front end wall), y metres above the rail, z
// across. The skin grid and the paint laid on it are the Puyuma's (traTemu2000Skin.ts).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { areaOf, within, type At } from "./traTemu2000Skin.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and just over it with their half widths over W, the roof's power and its arc's pieces. */
export const BODY = { W: 1.455, Y: 1.6, S: 3.08, C: 3.54, lean: 0.9705, B: 1.0, A: 1.02, wa: 0.8658, wl: 0.8625, roofPower: 3.2, arc: 8 } as const;
/** The nose's join with the coach body, behind the tip: where the dark window band begins. */
export const JOIN = 3.7;

/** The body's half width by height, hem to crown. */
export const HALF: Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];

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

/** The smooth line through knots, each span in `n` pieces (Catmull-Rom). */
export function smooth(k: readonly Pt[], n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < k.length; i++) {
    const a = k[Math.max(0, i - 1)]!, b = k[i]!, c = k[i + 1]!, d = k[Math.min(k.length - 1, i + 2)]!;
    const at = (j: number, u: number): number => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * u + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * u * u + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * u * u * u);
    for (let q = 0; q < n; q++) out.push([at(0, q / n), at(1, q / n)]);
  }
  out.push(k[k.length - 1]!);
  return out;
}
/** A strip `w` wide along a line of points, in pieces joined at the points. */
export function strip(line: readonly Pt[], w: number): Pt[][] {
  const out: Pt[][] = [];
  const off = (i: number): Pt => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  };
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, u = off(i), v = off(i + 1);
    out.push([[a[0] - u[0], a[1] - u[1]], [b[0] - v[0], b[1] - v[1]], [b[0] + v[0], b[1] + v[1]], [a[0] + u[0], a[1] + u[1]]]);
  }
  return out;
}
/** The pieces between a lower and an upper line with the same count of points. */
export const between = (low: readonly Pt[], high: readonly Pt[]): Pt[][] => low.slice(1).map((b, i): Pt[] => [low[i]!, b, high[i + 1]!, high[i]!]);
/** A convex polygon as loose triangles. */
export const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };
