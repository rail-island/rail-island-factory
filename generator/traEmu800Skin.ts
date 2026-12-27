// The EMU800's body section and the paint laid on its coach body: polygons cut along the folds of the
// side. d is metres behind the nose's tip (or a middle car's front end wall), y metres above the rail,
// z across. The polygon helpers are the TEMU2000's (traTemu2000Skin.ts).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { areaOf, within, type At } from "./traTemu2000Skin.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and the kink over it with their half widths over W, the roof's power and its arc's pieces. */
export const BODY = { W: 1.4445, Y: 2.0, S: 3.48, C: 3.665, lean: 0.96, B: 1.03, A: 1.19, wa: 0.995, wl: 0.973, roofPower: 2.6, arc: 6 } as const;
/** The nose's join with the coach body, behind the tip: the seam through the cab's side window. */
export const JOIN = 2.22;
/** The yellow band under the roof's edge: its lower edge. */
export const EDGE = 3.38;
/** The waist stripes: the blue one's foot, the line between, the yellow one's head. */
export const WAIST: readonly [number, number, number] = [1.804, 1.892, 1.98];

/** The nose's crown stands a step above the coach's roof. */
export const CROWN = 3.78;
/** The body's half width by height, hem to a crown. */
const section = (crown: number): Pt[] => [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [crown, 0] : [BODY.S + (crown - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];
/** The coach body's, and the nose's at the join. */
export const HALF: Pt[] = section(BODY.C);
export const NOSE_HALF: Pt[] = section(CROWN);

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

/** A strip along a line of points, in convex pieces; `w` the width at each point (or one width for all). */
export function strip(line: readonly Pt[], w: number | readonly number[]): Pt[][] {
  const out: Pt[][] = [];
  const width = (i: number): number => (typeof w === "number" ? w : w[i]!);
  const off = (i: number): Pt => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * (width(i) / 2), ((b[0] - a[0]) / l) * (width(i) / 2)];
  };
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, u = off(i), v = off(i + 1);
    out.push([[a[0] - u[0], a[1] - u[1]], [b[0] - v[0], b[1] - v[1]], [b[0] + v[0], b[1] + v[1]], [a[0] + u[0], a[1] + u[1]]]);
  }
  return out;
}
/** A box with its corners rounded by r, `n` pieces a corner. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [], cs: ReadonlyArray<readonly [number, number, number]> = [[u1 - r, v0 + r, -1], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2]];
  for (const c of cs) for (let k = 0; k <= n; k++) { const a = (c[2] + k / n) * (Math.PI / 2); out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
}
