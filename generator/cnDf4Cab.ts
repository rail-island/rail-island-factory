// The DF4B's (cnDf4.ts) cab module: the bulging face, its rounded corners and the domed roof
// that overhangs them, with everything laid on that skin. Drawn at the +x end; the caller turns
// it for the other one.
//
// Measured through cameras fitted together to five photographs of assets/cr-df4/ (DF4B 2480,
// 1787 and 9221, DF4 0127 and 3006; about 2 px; the fixed points are the published 12.0 m bogie
// centres and 1.8 m wheelbase); the works drawing gives the same nose, 0.2 m behind the
// coupler's face. The three DF4Bs agree within 3 cm on every point below.
//
// The skin below the eave is one plan curve shifted along x by the face's profile TIP(y), so a
// place on it is (s, y): s metres round the curve from the middle of the face, + toward +z,
// on along the side wall. Seen from outside, text runs toward -s everywhere.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { lerpTable, rect, roundRect, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
export type Pt = readonly [number, number];

/** The side walls' half width (3.2 m: the handrails stay within the 3.3 m gauge; the real body 3.309 m). */
export const DF4_W = 1.6;
/** The body's bottom along the sides and, a step lower, under the cab's face; the side walls' top. */
export const DF4_Y0 = 1.2;
export const DF4_FOOT = 1.13;
export const DF4_EAVE = 3.69;
/** Where the cab module joins the machine room (|x|). */
export const DF4_JOINT = 8.25;
/** The upper and the lower side stripe. */
export const DF4_STRIPE: Pt = [2.71, 2.88];
export const DF4_LOW_STRIPE: Pt = [1.53, 1.625];

/** The face's centre line [y, x]: leaning out a little to the crease under the windscreens, then raked back. */
export const DF4_TIP: Table = [[DF4_FOOT, 10.2], [1.9, 10.3], [2.88, 10.34], [2.95, 10.29], [DF4_EAVE, 10.085]];
/** The plan [|z|, setback behind the middle]: bowed across, the corners rounded far back into the sides. */
export const DF4_PLAN: Table = [[0, 0], [0.33, 0.01], [0.7, 0.042], [1.06, 0.095], [1.2, 0.135], [1.3, 0.19], [1.385, 0.275], [1.46, 0.39], [1.52, 0.53], [1.57, 0.7], [DF4_W, 0.95]];

/** The dome's rows [y, x of its front, half width behind the cab, share of the plan's setback]. */
const DOME: ReadonlyArray<readonly [number, number, number, number]> = [
  [3.74, 10.145, 1.6, 1], [3.82, 10.08, 1.525, 1.05], [3.93, 9.96, 1.42, 1.1], [4.05, 9.8, 1.285, 1.13],
  [4.17, 9.58, 1.15, 1.11], [4.28, 9.3, 1.0, 0.98], [4.37, 9.0, 0.82, 0.75], [4.44, 8.72, 0.44, 0.47],
];
/** The machine room's roof, which the dome runs into at the joint: a straight slope up to a nearly level top. */
export const DF4_ROOF: Table = [[DF4_EAVE, DF4_W], [4.41, 0.95], [4.47, 0]];
const CROWN = 4.47;

const tip = (y: number): number => lerpTable(DF4_TIP, y);

/** The plan's corner points with the distance s round the curve and the outward direction (x, z) there. */
interface PlanPt { s: number; z: number; b: number; nx: number; nz: number }
const CURVE: readonly PlanPt[] = (() => {
  const out: PlanPt[] = [];
  let s = 0;
  for (let i = 0; i < DF4_PLAN.length; i++) {
    const [z, b] = DF4_PLAN[i]!;
    if (i > 0) s += Math.hypot(z - DF4_PLAN[i - 1]![0], b - DF4_PLAN[i - 1]![1]);
    let nx = 1, nz = 0;
    if (i === DF4_PLAN.length - 1) { nx = 0; nz = 1; }
    else if (i > 0) {
      const p = DF4_PLAN[i - 1]!, q = DF4_PLAN[i + 1]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      nx = (q[0] - p[0]) / l;
      nz = (q[1] - p[1]) / l;
    }
    out.push({ s, z, b, nx, nz });
  }
  return out;
})();
const S_END = CURVE[CURVE.length - 1]!.s;

/** s at the distance z from the middle of the face. */
export const atZ = (z: number): number => lerpTable(CURVE.map((p): Pt => [p.z, p.s]), Math.abs(z)) * (z < 0 ? -1 : 1);
/** |s| of the side's point x at height y. */
export function atX(x: number, y: number): number {
  const b = tip(y) - x, last = CURVE[CURVE.length - 1]!;
  return b >= last.b ? S_END + b - last.b : lerpTable(CURVE.map((p): Pt => [p.b, p.s]), b);
}
/** The columns every panel on the skin is cut at. */
const S_BREAKS: readonly number[] = CURVE.flatMap((p) => (p.s === 0 ? [0] : [p.s, -p.s])).sort((a, b) => a - b);
const Y_BREAKS: readonly number[] = DF4_TIP.map(([y]) => y);

/** The point d off the skin at (s, y). */
export const onCab: Place = (s, y, d) => {
  const a = Math.abs(s), g = s < 0 ? -1 : 1;
  if (a >= S_END) return [tip(y) - DF4_PLAN[DF4_PLAN.length - 1]![1] - (a - S_END), y, g * (DF4_W + d)];
  let i = 1;
  while (CURVE[i]!.s < a) i++;
  const p = CURVE[i - 1]!, q = CURVE[i]!, k = (a - p.s) / (q.s - p.s);
  const nx = p.nx + (q.nx - p.nx) * k, nz = p.nz + (q.nz - p.nz) * k;
  return [tip(y) - (p.b + (q.b - p.b) * k) + nx * d, y, g * (p.z + (q.z - p.z) * k + nz * d)];
};
/** The skin's outward direction at s. */
function normalAt(s: number): Vec3 {
  const p = onCab(s, 2, 0), q = onCab(s, 2, 1);
  return [q[0] - p[0], 0, q[2] - p[2]];
}

/** The convex polygon's part on one side of the line u[axis] = at. */
function half(poly: readonly Pt[], axis: 0 | 1, at: number, keepAbove: boolean): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    const da = keepAbove ? a[axis] - at : at - a[axis], db = keepAbove ? b[axis] - at : at - b[axis];
    if (da >= 0) out.push(a);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** Convex (s, y) outlines painted d off the skin, cut where it bends. */
export function paintCab(m: MeshBuilder, mat: string, polys: ReadonlyArray<readonly Pt[]>, d: number, place: Place = onCab): void {
  for (const poly of polys) {
    const lo = Math.min(...poly.map((p) => p[0])), hi = Math.max(...poly.map((p) => p[0]));
    const cuts = [lo, ...S_BREAKS.filter((s) => s > lo + 1e-4 && s < hi - 1e-4), hi];
    for (let i = 1; i < cuts.length; i++) {
      let col: readonly Pt[] = poly;
      if (i > 1) col = half(col, 0, cuts[i - 1]!, true);
      if (i < cuts.length - 1) col = half(col, 0, cuts[i]!, false);
      const y0 = Math.min(...col.map((p) => p[1])), y1 = Math.max(...col.map((p) => p[1]));
      const rows = [y0, ...Y_BREAKS.filter((y) => y > y0 + 1e-3 && y < y1 - 1e-3), y1];
      const n = normalAt((cuts[i - 1]! + cuts[i]!) / 2);
      for (let j = 1; j < rows.length; j++) {
        let cell: readonly Pt[] = col;
        if (j > 1) cell = half(cell, 1, rows[j - 1]!, true);
        if (j < rows.length - 1) cell = half(cell, 1, rows[j]!, false);
        const pts: Vec3[] = [];
        for (let k = 1; k + 1 < cell.length; k++)
          if (area(cell[0]!, cell[k]!, cell[k + 1]!) > 1e-7) for (const p of [cell[0]!, cell[k]!, cell[k + 1]!]) pts.push(place(p[0], p[1], d));
        m.facets(mat, pts, n);
      }
    }
  }
}
const area = (a: Pt, b: Pt, c: Pt): number => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;

/** Loose (s, y) triangles, small enough not to bend (lettering). */
function strokesOn(m: MeshBuilder, mat: string, tris: readonly Pt[], d: number): void {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    m.facets(mat, t.map(([s, y]) => onCab(s, y, d)), normalAt((t[0]![0] + t[1]![0] + t[2]![0]) / 3));
  }
}

/** A panel standing on the skin. */
const panelOn = (m: MeshBuilder, mat: string, poly: Ring, d0: number, d1: number): void => {
  const c = (Math.min(...poly.map((p) => p[0])) + Math.max(...poly.map((p) => p[0]))) / 2;
  surfacePanel(m, mat, onCab, normalAt(c), poly, d0, d1, S_BREAKS, Y_BREAKS);
};

// --- lettering ---------------------------------------------------------------------------------------

// "Dong Feng" in Mao Zedong's hand, as every Dongfeng carries it: brush strokes in thousandths
// of the characters' height unit, from each character's lower left corner.
const DONG: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[133, 487], [120, 418], [90, 290], [77, 195], [87, 121], [144, 208], [160, 268]],
  [[198, 472], [204, 428], [143, 348], [0, 215]], [[139, 268], [152, 190], [162, 55]], [[98, 100], [53, 26], [77, 0]], [[230, 213], [253, 191], [198, 88]],
];
const FENG: ReadonlyArray<ReadonlyArray<Pt>> = [
  [[55, 165], [40, 93], [0, 38]], [[104, 201], [138, 165], [85, 85], [103, 27]], [[136, 226], [209, 283], [316, 325], [324, 286], [212, 166], [160, 60], [172, 21], [298, 55], [292, 95], [218, 164]],
];
/** Bars t wide along the lines, as (u, v) triangles; the lines are scaled by k from (u0, v0) and run toward -u. */
function bars(lines: ReadonlyArray<ReadonlyArray<Pt>>, u0: number, v0: number, kx: number, ky: number, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const a: Pt = [u0 - line[i - 1]![0] * kx, v0 + line[i - 1]![1] * ky], b: Pt = [u0 - line[i]![0] * kx, v0 + line[i]![1] * ky];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ex = ((b[0] - a[0]) / l) * t * 0.4, ey = ((b[1] - a[1]) / l) * t * 0.4, nx = (-(b[1] - a[1]) / l) * t * 0.5, ny = ((b[0] - a[0]) / l) * t * 0.5;
      const q: Pt[] = [[a[0] - ex - nx, a[1] - ey - ny], [b[0] + ex - nx, b[1] + ey - ny], [b[0] + ex + nx, b[1] + ey + ny], [a[0] - ex + nx, a[1] - ey + ny]];
      for (const j of [0, 1, 2, 0, 2, 3]) out.push(q[j]!);
    }
  return out;
}

/** "Dong Feng 4" and the running number, `h` high, from s = u0 toward -s, `len` long. */
function name(number: string, u0: number, v0: number, h: number, len: number): Pt[] {
  const k = h / 460, w = (len * 0.52) / (number.length - 0.25);
  return [
    ...bars(DONG, u0, v0, (len * 0.18) / 253, k, h * 0.13),
    ...bars(FENG, u0 - len * 0.205, v0 + h * 0.08, (len * 0.17) / 324, (h * 0.8) / 325, h * 0.12),
    ...strokeText("4", u0 - len * 0.385, v0 - h * 0.05, h * 0.42, len * 0.065, 0, true, h * 0.07),
    ...strokeText(number, u0 - len * 0.475, v0, h * 0.92, w * 0.76, w * 0.24, true, h * 0.12),
  ];
}

// The notice for electrified lines, "electrified section / climbing forbidden", four characters over
// four with a lightning bolt between their halves, simplified to a few strokes in a unit cell.
const NOTICE: ReadonlyArray<ReadonlyArray<ReadonlyArray<Pt>>> = [
  [[[0.1, 0.8], [0.9, 0.8], [0.9, 0.3], [0.1, 0.3], [0.1, 0.8]], [[0.1, 0.55], [0.9, 0.55]], [[0.5, 1], [0.5, 0.05], [1, 0.05]]],
  [[[0.35, 1], [0, 0.5]], [[0.2, 0.7], [0.2, 0]], [[0.6, 1], [0.6, 0.05], [1, 0.05]], [[0.9, 0.7], [0.6, 0.45]]],
  [[[1, 0.95], [0.05, 0.95], [0.05, 0.05], [1, 0.05]], [[0.25, 0.75], [0.85, 0.2]], [[0.85, 0.75], [0.25, 0.2]]],
  [[[0.15, 0.95], [0.15, 0]], [[0.15, 0.85], [0.45, 0.85]], [[0.15, 0.5], [0.45, 0.5]], [[0.6, 0.6], [0.6, 0.95], [0.9, 0.95], [0.95, 0.6]], [[0.55, 0.45], [0.95, 0.45], [0.5, 0]], [[0.55, 0.3], [1, 0]]],
  [[[0.1, 0.95], [0.9, 0.95]], [[0.35, 0.95], [0.35, 0.65]], [[0.65, 0.95], [0.65, 0.65]], [[1, 0.65], [0.15, 0.65], [0, 0]]],
  [[[0, 0.8], [1, 0.8]], [[0.25, 1], [0.25, 0.55]], [[0.75, 1], [0.75, 0.55]], [[0.15, 0.45], [0.85, 0.45]], [[0, 0.28], [1, 0.28]], [[0.5, 0.28], [0.5, 0]]],
  [[[0, 0.85], [1, 0.85]], [[0.2, 1], [0.2, 0.6]], [[0.8, 1], [0.8, 0.6]], [[0, 0.5], [1, 0.5]], [[0.15, 0.22], [0.85, 0.22]], [[0.5, 0.4], [0.5, 0]]],
  [[[0.1, 0.9], [0.45, 0.6]], [[0.9, 0.9], [0.55, 0.6]], [[0.2, 0.5], [0.8, 0.5], [0.8, 0.25], [0.2, 0.25], [0.2, 0.5]], [[0, 0.02], [1, 0.02]]],
];
function notice(m: MeshBuilder, u0: number, v0: number, w: number, h: number): void {
  const cw = w * 0.17, ch = h * 0.42, t = ch * 0.13;
  const out: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    out.push(...bars(NOTICE[i]!, u0 - w * [0, 0.21, 0.62, 0.83][col]!, v0 + (i < 4 ? h - ch : 0), cw, ch, t));
  }
  out.push(...bars([[[0.55, 1], [0.05, 0.42], [0.95, 0.55], [0.35, 0]]], u0 - w * 0.43, v0 + h * 0.08, w * 0.13, h * 0.84, t * 1.3));
  strokesOn(m, "white", out, 0.004);
}

// --- the shell -----------------------------------------------------------------------------------------

/** The walls' rake above the windscreens' foot (m back per m up): the raised eave stays on it. */
const RAKE = (tip(2.95) - tip(DF4_EAVE)) / (DF4_EAVE - 2.95);
/** The eave line climbs 9 cm from the cab's side windows to the face. */
function lift(x: number): number {
  const t = Math.min(1, Math.max(0, (x - 9.15) / 0.75));
  return 0.09 * t * t * (3 - 2 * t);
}

/** One row of the shell, from the middle of the face round to the joint, on +z. `share`: how much of the lift it takes. */
interface Row { y: number; x: number; w: number; k: number; share: number }
function rowPts(r: Row, s: number): Vec3[] {
  const f = r.w / DF4_W;
  const p = CURVE.map((q): Vec3 => { const x = r.x - q.b * r.k, up = lift(x) * r.share; return [x - (r.y === DF4_EAVE ? up * RAKE : 0), r.y + up, s * q.z * f]; });
  p.push([DF4_JOINT, r.y, s * (r.y > DF4_EAVE ? lerpTable(DF4_ROOF, r.y) : DF4_W)]);
  return p;
}
const WALL: readonly Row[] = [DF4_Y0, 1.9, 2.88, 2.95, DF4_EAVE].map((y): Row => ({ y, x: tip(y), w: DF4_W, k: 1, share: y > 3.65 ? 1 : 0 }));
/** The lip the dome stands on, 7 cm out over the windscreens. */
const LIP: readonly Row[] = [{ y: DF4_EAVE, x: 10.085, w: DF4_W, k: 1, share: 1 }, { y: 3.71, x: 10.165, w: DF4_W + 0.022, k: 1, share: 1 }, { y: 3.74, x: 10.145, w: DF4_W, k: 1, share: 1 }];
const ROOF: readonly Row[] = DOME.map(([y, x, w, k], i): Row => ({ y, x, w, k, share: Math.max(0, 1 - i / 7) }));

function skin(m: MeshBuilder, mat: string, rows: readonly Row[]): void {
  for (const s of [-1, 1])
    for (let i = 1; i < rows.length; i++) {
      const lo = rowPts(rows[i - 1]!, s), hi = rowPts(rows[i]!, s);
      for (let j = 1; j < lo.length; j++) {
        const [a, b, c, d] = [lo[j - 1]!, lo[j]!, hi[j]!, hi[j - 1]!];
        if (s > 0) { m.tri(mat, a, c, b); m.tri(mat, a, d, c); }
        else { m.tri(mat, a, b, c); m.tri(mat, a, c, d); }
      }
    }
}

export function df4CabShell(m: MeshBuilder): void {
  m.scope("walls", () => skin(m, "paint", WALL));
  m.scope("eave lip", () => skin(m, "paint", LIP));
  m.scope("dome", () => {
    skin(m, "roof", ROOF);
    const top = rowPts(ROOF[ROOF.length - 1]!, 1), l = top.length - 1;
    for (const s of [-1, 1])
      for (let j = 1; j <= l; j++) {
        const a: Vec3 = [top[j - 1]![0], top[j - 1]![1], s * top[j - 1]![2]], b: Vec3 = [top[j]![0], top[j]![1], s * top[j]![2]];
        m.facets("roof", [[DF4_JOINT, CROWN, 0], a, b], [0, 1, 0]);
      }
  });
  m.scope("floor", () => {
    const p = rowPts(WALL[0]!, 1), pts: Vec3[] = [];
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1]!, b = p[j]!;
      pts.push([a[0], a[1], -a[2]], a, b, [a[0], a[1], -a[2]], b, [b[0], b[1], -b[2]]);
    }
    m.facets("gearDark", pts, [0, -1, 0]);
  });
}

/** The skin under the cab's face, a little inside it and drawing in further down. */
export const df4Low: Place = (s, y, d) => onCab(s, y, d - 0.025 - Math.max(0, 0.62 - y) * 0.08);

/**
 * A closed skirt under the cab: its front follows the plan from the middle to |s| = s0 at its foot y0 and
 * s1 at its top y1, the edge between them slanting; a plane from side to side closes it below and behind.
 */
export function df4Skirt(m: MeshBuilder, mat: string, place: Place, y0: number, y1: number, s0: number, s1: number): void {
  const cuts = [...new Set([0, ...CURVE.map((p) => p.s).filter((s) => s < s1 - 0.02), s0, s1])].sort((a, b) => a - b);
  const foot = (s: number): number => (s <= s0 ? y0 : y0 + ((y1 - y0) * (s - s0)) / (s1 - s0));
  const under: Vec3[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1]!, cuts[i]!];
    for (const g of [-1, 1]) {
      const p = [place(g * a, foot(a), 0), place(g * b, foot(b), 0), place(g * b, y1, 0), place(g * a, y1, 0)];
      m.facets(mat, i === cuts.length - 1 ? [p[0]!, p[1]!, p[3]!] : [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], normalAt((g * (a + b)) / 2));
    }
    const [p, q, r, t] = [place(-a, foot(a), 0), place(a, foot(a), 0), place(b, foot(b), 0), place(-b, foot(b), 0)];
    if (a > 0) under.push(p, q, r);
    under.push(p, r, t);
  }
  m.facets(mat, under, [-0.3, -1, 0]);
}

// --- the livery's V ---------------------------------------------------------------------------------------

/**
 * The stripe across the face: [|z|, y] of its lower and upper edge from the middle to the corner, then level
 * round the corner; behind the cab's side window it steps up to the side stripe between x = 9.24 and 8.95.
 */
export interface Df4Sweep { lower: Table; upper: Table; level: Pt; emblemY: number }
const STEP_X: Pt = [9.24, 8.95];

function sweep(m: MeshBuilder, v: Df4Sweep): void {
  const zs = [...new Set([...v.lower.map(([z]) => z), ...v.upper.map(([z]) => z)])].sort((a, b) => a - b);
  const last = atZ(zs[zs.length - 1]!);
  const [xa, xb] = STEP_X, [l0, l1] = v.level, [y0, y1] = DF4_STRIPE;
  const polys: Pt[][] = [];
  for (const g of [-1, 1]) {
    for (let i = 1; i < zs.length; i++) {
      const [a, b] = [zs[i - 1]!, zs[i]!];
      polys.push([[g * atZ(a), lerpTable(v.lower, a)], [g * atZ(b), lerpTable(v.lower, b)], [g * atZ(b), lerpTable(v.upper, b)], [g * atZ(a), lerpTable(v.upper, a)]]);
    }
    polys.push([[g * last, l0], [g * atX(xa, l0), l0], [g * (atX(xa, l1) + 0.06), l1], [g * last, l1]]);
    polys.push([[g * atX(xa, l0), l0], [g * atX(xb, y0), y0], [g * atX(xb, y1), y1], [g * (atX(xa, l1) + 0.06), l1]]);
    polys.push([[g * atX(xb, y0), y0], [g * atX(DF4_JOINT, y0), y0], [g * atX(DF4_JOINT, y1), y1], [g * atX(xb, y1), y1]]);
  }
  paintCab(m, "stripe", polys, 0.004);
}

/** The CR emblem over the V's fork: the open ring with its knob and the rail's section standing on a foot. */
function emblem(m: MeshBuilder, cy: number): void {
  const R = 0.32, r = 0.252, n = 22;
  const ring: Pt[][] = [];
  for (let i = 0; i < n; i++) {
    // the ring's two small gaps, at two and ten o'clock
    if (i === 6 || i === n - 7) continue;
    const a = [i, i + 1].map((j) => (-54 + (288 * j) / n) * (Math.PI / 180));
    ring.push([[R * Math.cos(a[0]!), cy + R * Math.sin(a[0]!)], [R * Math.cos(a[1]!), cy + R * Math.sin(a[1]!)], [r * Math.cos(a[1]!), cy + r * Math.sin(a[1]!)], [r * Math.cos(a[0]!), cy + r * Math.sin(a[0]!)]]);
  }
  for (const i of [6, n - 7]) {
    const c = -54 + (288 * (i + 0.5)) / n, w = 288 / n / 2;
    for (const [p, q] of [[c - w, c - 1.4], [c + 1.4, c + w]] as const) {
      const [a, b] = [(p * Math.PI) / 180, (q * Math.PI) / 180];
      ring.push([[R * Math.cos(a), cy + R * Math.sin(a)], [R * Math.cos(b), cy + R * Math.sin(b)], [r * Math.cos(b), cy + r * Math.sin(b)], [r * Math.cos(a), cy + r * Math.sin(a)]]);
    }
  }
  const f = cy - 0.37;
  paintCab(m, "white", [
    ...ring,
    [[-0.075, cy + R - 0.012], [0.075, cy + R - 0.012], [0.055, cy + R + 0.045], [-0.055, cy + R + 0.045]],
    [[-0.12, cy - 0.02], [-0.095, cy - 0.055], [0.095, cy - 0.055], [0.12, cy - 0.02], [0.12, cy + 0.065], [-0.12, cy + 0.065]],
    [[-0.095, cy - 0.055], [-0.032, cy - 0.095], [0.032, cy - 0.095], [0.095, cy - 0.055]],
    [[-0.032, f + 0.075], [0.032, f + 0.075], [0.032, cy - 0.095], [-0.032, cy - 0.095]],
    [[-0.12, f + 0.03], [0.12, f + 0.03], [0.032, f + 0.075], [-0.032, f + 0.075]],
    rect(-0.205, f, 0.205, f + 0.03),
  ], 0.008);
}

// --- fittings ---------------------------------------------------------------------------------------------

export interface Df4CabPaint {
  number: string;
  sweep: Df4Sweep;
  /** Where the notice stands: [s of its left edge, y of its foot, width, height]. */
  notice: readonly [number, number, number, number];
  /** The side number's foot and height. */
  numberY: Pt;
}

/** A pane in its rubber. */
function pane(m: MeshBuilder, poly: (inset: number) => readonly Pt[]): void {
  m.scope("frame", () => paintCab(m, "rubber", [poly(0)], 0.005));
  m.scope("pane", () => paintCab(m, "glass", [poly(0.028)], 0.012));
}

/** A bright grab rail between two places on the skin, on a foot at each end. */
function grab(m: MeshBuilder, a: Pt, b: Pt): void {
  const o = 0.033;
  const cuts = [a[0], ...S_BREAKS.filter((s) => s > Math.min(a[0], b[0]) + 0.05 && s < Math.max(a[0], b[0]) - 0.05), b[0]].sort((p, q) => p - q);
  const y = (s: number): number => a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]);
  for (let i = 1; i < cuts.length; i++) m.rod("rail", onCab(cuts[i - 1]!, y(cuts[i - 1]!), o), onCab(cuts[i]!, y(cuts[i]!), o), 0.015, 4);
  for (const p of [a, b]) m.rod("rail", onCab(p[0], p[1], -0.005), onCab(p[0], p[1], o + 0.012), 0.02, 4);
}

/** The twin lamps: a deep box running back into the corner, a bright bezel and two large round lenses. */
function lampBox(m: MeshBuilder, g: number): void {
  const X = 10.335, [z0, z1] = [0.892, 1.42], [y0, y1] = [2.115, 2.39], yc = (y0 + y1) / 2;
  const box = (i: number, r: number): Ring => { const [a, b] = side(g, z0 + i, z1 - i); return roundRect(a, b, y0 + i, y1 - i, r, 1); };
  m.sweep("paint", "x", box(0.012, 0.04), 9.92, box(0.012, 0.04), X - 0.04, false);
  m.sweep("bezel", "x", box(0, 0.045), X - 0.045, box(0, 0.045), X);
  // the finely ribbed reflector plate, the black wells and the lenses bulging from them
  const front = (mat: string, q: Ring, x: number): void => m.facets(mat, q.slice(1, -1).flatMap((p, i): Vec3[] => [[x, q[0]![1], q[0]![0]], [x, p[1], p[0]], [x, q[i + 2]![1], q[i + 2]![0]]]), [1, 0, 0]);
  front("reflector", box(0.024, 0.03), X + 0.005);
  for (const [z, lens] of [[1.03, "lampRed"], [1.284, "lampHead"]] as const) {
    front("black", ngon(12, 0.104, 0, g * z, yc), X + 0.01);
    m.sweep(lens, "x", ngon(12, 0.09, 0, g * z, yc), X + 0.008, ngon(12, 0.05, 0, g * z, yc), X + 0.026);
  }
}

/** The headlight: a wide barrel on the brow, its back sinking into the dome. */
function headlight(m: MeshBuilder): void {
  const y = 4.155, X = 10.12, n = 16;
  const c = (r: number, yc: number): Ring => ngon(n, r, Math.PI / n, 0, yc);
  m.sweep("roof", "x", c(0.232, y), X, c(0.25, 4.2), 9.42);
  m.sweep("roof", "x", c(0.25, 4.2), 9.42, c(0.1, 4.34), 8.95, false);
  const disc = (mat: string, r: number, x: number): void => m.facets(mat, c(r, y).flatMap((p, i, q): Vec3[] => [[x, y, 0], [x, p[1], p[0]], [x, q[(i + 1) % n]![1], q[(i + 1) % n]![0]]]), [1, 0, 0]);
  disc("black", 0.212, X + 0.005);
  m.sweep("lampHead", "x", c(0.198, y), X + 0.003, c(0.12, y), X + 0.04);
  // the cap over it
  m.prism("roofDark", ngon(6, 0.05, 0, 9.9, 0), 4.36, 4.45);
  m.prism("roofDark", ngon(8, 0.085, 0, 9.9, 0), 4.45, 4.475);
  m.cap("roofDark", ngon(8, 0.085, 0, 9.9, 0), 4.45, false);
}

function wiper(m: MeshBuilder, g: number): void {
  const p = (z: number, y: number, o: number): Vec3 => onCab(g * atZ(z), y, o);
  m.rod("black", p(0.82, 3.7, 0.03), p(0.74, 3.3, 0.035), 0.013, 3);
  m.rod("black", p(0.72, 3.46, 0.028), p(0.79, 3.04, 0.028), 0.013, 3);
}

/** Everything on the cab's skin. */
export function df4CabFittings(m: MeshBuilder, t: Df4CabPaint): void {
  m.scope("stripe", () => sweep(m, t.sweep));
  m.scope("emblem", () => emblem(m, t.sweep.emblemY));
  m.scope("belt", () => {
    // the pressed belt under the ledge, stepping back into the side's lower stripe
    const [y0, y1] = DF4_LOW_STRIPE, s0 = atX(9.6, 1.4), s1 = atX(9.45, 1.5);
    paintCab(m, "stripe", [rect(-s0, 1.375, s0, 1.457), rect(-s1, 1.457, s1, y1)], 0.006);
    paintCab(m, "stripeDark", [rect(-s0, 1.413, s0, 1.422), rect(-s1, 1.452, s1, 1.461), rect(-s1, 1.51, s1, 1.519), rect(-s1, 1.565, s1, 1.574)], 0.011);
    for (const g of [-1, 1]) { const [a, b] = side(g, s1, atX(DF4_JOINT, 1.5)); paintCab(m, "stripe", [rect(a, y0, b, y1)], 0.004); }
  });
  m.scope("ledge", () => {
    panelOn(m, "paint", rect(-atZ(1.24), 1.665, atZ(1.24), 1.69), -0.005, 0.085);
    for (const g of [-1, 1]) { const [a, b] = side(g, atX(9.98, 1.7), atX(9.23, 1.7)); panelOn(m, "paint", rect(a, 1.665, b, 1.69), -0.005, 0.045); }
  });
  m.scope("number plate", () => {
    const [w, y0, y1] = [0.435, 1.37, 1.6];
    m.sweep("stripe", "x", rect(-w, y0, w, y1), 10.1, rect(-w, y0, w, y1), 10.267, false);
    m.facets("white", [0, 1, 2, 0, 2, 3].map((i): Vec3 => { const q = rect(-w, y0, w, y1)[i]!; return [10.267, q[1], q[0]]; }), [1, 0, 0]);
    const flat = (d: number): Place => (u, y) => [10.267 + d, y, u];
    m.facets("plate", [0, 1, 2, 0, 2, 3].map((i) => { const q = rect(-w + 0.016, y0 + 0.016, w - 0.016, y1 - 0.016)[i]!; return flat(0.004)(q[0], q[1], 0); }), [1, 0, 0]);
    m.facets("white", name(t.number, w - 0.05, y0 + 0.045, 0.145, 2 * w - 0.1).map((q) => flat(0.008)(q[0], q[1], 0)), [1, 0, 0]);
  });
  m.scope("windscreens", () => {
    for (const g of [-1, 1])
      m.scope(g > 0 ? "right" : "left", () => {
        pane(m, (i) => { const [a, b] = side(g, 0.156 + i, 1.2 - i); return roundRect(a, b, 2.94 + i, 3.672 - i, 0.1 - i, 2); });
        wiper(m, g);
      });
  });
  for (const g of [-1, 1])
    m.scope(g > 0 ? "right side" : "left side", () => {
      m.scope("quarter window", () => pane(m, (i) => { const [a, b] = side(g, atZ(1.315) + i, atX(9.625, 3.6) - i); return roundRect(a, b, 2.945 + i, 3.67 - i, 0.1 - i, 2); }));
      m.scope("side window", () => {
        // its front edge leans with the post behind the quarter window, its rear edge is upright
        pane(m, (i) => {
          const q: Pt[] = [[atX(9.71 - i, 2.95), 2.95 + i], [atX(9.22 + i, 2.95), 2.95 + i], [atX(9.22 + i, 3.6), 3.6 - i], [atX(9.58 - i, 3.6), 3.6 - i]];
          return q.map(([s, y]): Pt => [g * s, y]);
        });
        // the bright post of the wind deflector standing out ahead of it
        m.rod("rail", onCab(g * atX(9.72, 2.96), 2.96, 0.035), onCab(g * atX(9.59, 3.62), 3.62, 0.035), 0.022, 4);
      });
      m.scope("grab rails", () => { grab(m, [g * atZ(0.31), 2.84], [g * atZ(1.12), 2.84]); grab(m, [g * atX(9.9, 2.84), 2.84], [g * atX(9.14, 2.84), 2.84]); });
      m.scope("lamp box", () => lampBox(m, g));
      m.scope("side number", () => {
        const [y, h] = t.numberY;
        // the front of the engine is to the reader's right on +z, to the left on -z
        const [sa, sb] = g > 0 ? [atX(9.18, 1.9), atX(9.93, 1.9)] : [-atX(9.93, 1.9), -atX(9.18, 1.9)];
        strokesOn(m, "white", name(t.number, sa, y, h, sa - sb), 0.004);
      });
      m.scope("notice", () => { const [s, y, w, h] = t.notice; notice(m, g > 0 ? s + w : -s, y, w, h); });
      m.scope("door", () => door(m, g));
      // the marker lamp's boss under the stripe
      m.scope("boss", () => { const p = onCab(g * atX(9.72, 2.38), 2.38, 0); m.rod("bezel", p, [p[0] + 0.03, p[1], p[2] + g * 0.035], 0.026, 5); });
    });
  m.scope("headlight", () => headlight(m));
}

/** The cab's side door between its two tall handrails, with the foot hole under it. */
function door(m: MeshBuilder, g: number): void {
  const pl: Place = (x, y, d) => [x, y, g * (DF4_W + d)];
  const n: Vec3 = [0, 0, g];
  const line = (q: Ring[]): void => {
    const pts: Vec3[] = [];
    for (const p of q) for (const i of [0, 1, 2, 0, 2, 3]) pts.push(pl(p[i]![0], p[i]![1], 0.007));
    m.facets("seam", pts, n);
  };
  line([rect(8.45, 1.84, 8.465, 3.56), rect(9.0, 1.84, 9.015, 3.56), rect(8.465, 3.545, 9.0, 3.56), rect(8.465, 1.84, 9.0, 1.855)]);
  m.scope("window", () => {
    surfaceDecal(m, "rubber", pl, n, [roundRect(8.6, 8.98, 2.95, 3.42, 0.09, 2)], 0.005);
    surfaceDecal(m, "glass", pl, n, [roundRect(8.628, 8.952, 2.978, 3.392, 0.07, 2)], 0.012);
  });
  sweepZ(m, "rail", rect(8.5, 2.74, 8.6, 2.765), side(g, DF4_W, DF4_W + 0.03));
  surfaceDecal(m, "black", pl, n, [rect(8.6, 1.4, 8.92, 1.51)], 0.006);
  m.scope("handrails", () => {
    for (const x of [8.36, 9.07]) {
      m.rod("rail", pl(x, 1.45, 0.033), pl(x, 2.96, 0.033), 0.016, 4);
      for (const y of [1.45, 2.96]) m.rod("seam", pl(x, y, -0.005), pl(x, y, 0.046), 0.022, 3);
    }
  });
}
