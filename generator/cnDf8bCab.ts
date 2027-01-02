// The DF8B's (cnDf8b.ts) cab: the flat face with its forward lamp band, the rounded corners and
// the steep roof cap with the headlight sunk into its front. Drawn at the +x end; the caller
// turns it for the other one (both ends are alike).
//
// Measured through cameras fitted together to DF8B 5620, 5458 and 5034 (assets/cr-df8b/): bogie centres 12.0 m,
// axles 1.8 m, body 3.304 m wide taken as published, the residuals about 2 px (1.5 - 4 cm). The fit
// puts the lamp band 10.45 m from the middle, which is the published frame's 20.9 m. 5034 stands
// some 40 degrees to the camera, not side-on. The face leans in 17 degrees below the lamp band and
// back 14 degrees above it (the works say 20 and 15). Widths are drawn at 1.6 / 1.652 of the
// real ones, so that the handrails stay within the US gauge's 3.3 m.
//
// The skin below the eave is one plan curve shifted along x by the face's profile DF8B_TIP(y), so a place
// on it is (s, y): s metres round the curve from the middle of the face, + toward +z, on
// along the side wall. Seen from outside, text runs toward -s.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { lerpTable, rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
export type Pt = readonly [number, number];

/** The running number (DF8B 5620). */
export const DF8B_NUMBER = "5620";
/** The side walls' half width; the body's bottom along the machine room and under the cab; the eave. */
export const DF8B_W = 1.6;
export const DF8B_Y0 = 1.15;
export const DF8B_FOOT = 1.06;
export const DF8B_EAVE = 3.555;
/** Where the cab module joins the machine room (|x|). */
export const DF8B_JOINT = 8.3;
/** The cream band round the cab. */
export const DF8B_CREAM: Pt = [1.715, 2.015];

/** The face's centre line [y, x]. */
export const DF8B_TIP: Table = [[DF8B_FOOT, 10.13], [DF8B_CREAM[0], 10.345], [DF8B_CREAM[1], 10.45], [2.34, 10.45], [DF8B_EAVE, 10.145]];
/** The plan [|z|, setback behind the middle]: flat across, the corners rounded into the sides. */
export const DF8B_PLAN: Table = [[0, 0], [1.3, 0], [1.41, 0.022], [1.5, 0.07], [1.565, 0.145], [DF8B_W, 0.26]];
/** The machine room's roof section [y, half width], read off the edges of the wrap-over louvre. */
export const DF8B_ROOF: Table = [[3.575, DF8B_W], [3.77, 1.572], [3.95, 1.515], [4.1, 1.43], [4.2, 1.33], [4.28, 1.21], [4.33, 1.09], [4.37, 0]];
const CROWN = 4.37;

/** The roof cap's rows [y, x of its front, half width behind the cab, share of the plan's setback]. */
const CAP: ReadonlyArray<readonly [number, number, number, number]> = [
  [3.575, 10.165, 1.6, 1], [3.7, 10.13, 1.583, 1.1], [3.85, 10.08, 1.545, 1.3], [3.98, 10.02, 1.485, 1.5], [4.1, 9.92, 1.39, 1.75],
  [4.2, 9.77, 1.27, 1.95], [4.27, 9.56, 1.14, 1.9], [4.32, 9.28, 0.98, 1.5], [4.345, 8.95, 0.8, 1],
];

const tip = (y: number): number => lerpTable(DF8B_TIP, y);

/** The plan's corner points with the distance s round the curve and the outward direction (x, z) there. */
interface PlanPt { s: number; z: number; b: number; nx: number; nz: number }
const CURVE: readonly PlanPt[] = (() => {
  const out: PlanPt[] = [];
  let s = 0;
  for (let i = 0; i < DF8B_PLAN.length; i++) {
    const [z, b] = DF8B_PLAN[i]!;
    if (i > 0) s += Math.hypot(z - DF8B_PLAN[i - 1]![0], b - DF8B_PLAN[i - 1]![1]);
    let nx = 1, nz = 0;
    if (i === DF8B_PLAN.length - 1) { nx = 0; nz = 1; }
    else if (i > 0) {
      const p = DF8B_PLAN[i - 1]!, q = DF8B_PLAN[i + 1]!;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      nx = (q[0] - p[0]) / l;
      nz = (q[1] - p[1]) / l;
    }
    out.push({ s, z, b, nx, nz });
  }
  return out;
})();
const S_END = CURVE[CURVE.length - 1]!.s;

/** |s| of the side's point x at height y. */
export function atX(x: number, y: number): number {
  const b = tip(y) - x, last = CURVE[CURVE.length - 1]!;
  return b >= last.b ? S_END + b - last.b : lerpTable(CURVE.filter((_, i) => i > 0).map((p): Pt => [p.b, p.s]), b);
}
/** The columns and rows everything on the skin is cut at. */
const S_BREAKS: readonly number[] = CURVE.flatMap((p) => (p.s === 0 ? [0] : [p.s, -p.s])).sort((a, b) => a - b);
const Y_BREAKS: readonly number[] = DF8B_TIP.map(([y]) => y);

/** The point d off the skin at (s, y). */
export const onCab: Place = (s, y, d) => {
  const a = Math.abs(s), g = s < 0 ? -1 : 1;
  if (a >= S_END) return [tip(y) - DF8B_PLAN[DF8B_PLAN.length - 1]![1] - (a - S_END), y, g * (DF8B_W + d)];
  let i = 1;
  while (CURVE[i]!.s < a) i++;
  const p = CURVE[i - 1]!, q = CURVE[i]!, k = (a - p.s) / (q.s - p.s);
  const nx = p.nx + (q.nx - p.nx) * k, nz = p.nz + (q.nz - p.nz) * k;
  return [tip(y) - (p.b + (q.b - p.b) * k) + nx * d, y, g * (p.z + (q.z - p.z) * k + nz * d)];
};
/** The skin's outward direction at s. */
function normalAt(s: number): Vec3 {
  const p = onCab(s, 2.1, 0), q = onCab(s, 2.1, 1);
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
const area = (a: Pt, b: Pt, c: Pt): number => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;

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

/** Loose (s, y) triangles, small enough not to bend (lettering). */
function strokesOn(m: MeshBuilder, mat: string, tris: readonly Pt[], d: number): void {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    m.facets(mat, t.map(([s, y]) => onCab(s, y, d)), normalAt((t[0]![0] + t[1]![0] + t[2]![0]) / 3));
  }
}

/** A panel standing on the skin. */
function panelOn(m: MeshBuilder, mat: string, poly: Ring, d0: number, d1: number): void {
  const c = (Math.min(...poly.map((p) => p[0])) + Math.max(...poly.map((p) => p[0]))) / 2;
  surfacePanel(m, mat, onCab, normalAt(c), poly, d0, d1, S_BREAKS, Y_BREAKS);
}

// --- the shell -----------------------------------------------------------------------------------------

/** One row of the shell from the middle of the face round to the joint, on side s. */
interface Row { y: number; x: number; w: number; k: number }
function rowPts(r: Row, s: number): Vec3[] {
  const f = r.w / DF8B_W;
  const p = CURVE.map((q): Vec3 => [r.x - q.b * r.k, r.y, s * q.z * f]);
  p.push([DF8B_JOINT, r.y, s * (r.y > 3.575 ? lerpTable(DF8B_ROOF, r.y) : r.w)]);
  return p;
}
const wall = (y: number): Row => ({ y, x: tip(y), w: DF8B_W, k: 1 });
/** The roof cap's drip edge, standing 2 cm out over the eave. */
const LIP: readonly Row[] = [wall(DF8B_EAVE), { y: 3.557, x: 10.17, w: 1.622, k: 1 }, { y: 3.575, x: 10.17, w: 1.622, k: 1 }, { y: 3.58, x: 10.163, w: 1.599, k: 1 }];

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

/**
 * A closed skirt under the cab: its front follows the plan from the middle to |s| = s0 at its foot y0 and s1 at its
 * top y1, the edge between them slanting; a plane from side to side closes it below and behind.
 */
export function df8bSkirt(m: MeshBuilder, mat: string, place: Place, y0: number, y1: number, s0: number, s1: number): void {
  const cuts = [...new Set([0, ...CURVE.map((p) => p.s).filter((s) => s < s0 - 0.02), s0, s1])].sort((a, b) => a - b);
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

export function df8bCabShell(m: MeshBuilder): void {
  m.scope("walls", () => {
    const [c0, c1] = DF8B_CREAM;
    skin(m, "blue", [wall(DF8B_Y0), wall(c0)]);
    skin(m, "cream", [wall(c0), wall(c1)]);
    skin(m, "blue", [wall(c1), wall(2.34), wall(DF8B_EAVE)]);
  });
  m.scope("foot", () => df8bSkirt(m, "blue", onCab, DF8B_FOOT, DF8B_Y0, atX(9.33, DF8B_FOOT), atX(9.19, DF8B_FOOT)));
  m.scope("drip edge", () => skin(m, "roofDark", LIP));
  m.scope("roof cap", () => {
    const rows = CAP.map(([y, x, w, k], i): Row => ({ y: i === 0 ? 3.58 : y, x: i === 0 ? 10.163 : x, w: i === 0 ? 1.599 : w, k }));
    skin(m, "roof", rows);
    const top = rowPts(rows[rows.length - 1]!, 1), l = top.length - 1;
    for (const s of [-1, 1])
      for (let j = 1; j <= l; j++) {
        const a: Vec3 = [top[j - 1]![0], top[j - 1]![1], s * top[j - 1]![2]], b: Vec3 = [top[j]![0], top[j]![1], s * top[j]![2]];
        m.facets("roof", [[DF8B_JOINT, CROWN, 0], a, b], [0, 1, 0]);
      }
  });
  m.scope("floor", () => {
    const p = rowPts(wall(DF8B_Y0), 1), pts: Vec3[] = [];
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1]!, b = p[j]!;
      pts.push([a[0], a[1], -a[2]], a, b, [a[0], a[1], -a[2]], b, [b[0], b[1], -b[2]]);
    }
    m.facets("gearDark", pts, [0, -1, 0]);
  });
}

// --- lettering -------------------------------------------------------------------------------------------

/** "DF8B 5620" with the class's 8B small and low, centred at (u, v), `len` long, reading toward -u (or +u). */
export function plateText(u: number, v: number, h: number, len: number, flip: boolean): Pt[] {
  // widths in the units of a letter: DF 2.2, 8B 1.1, four digits 4.6
  const w = len / 8.15, g = w * 0.16, sg = flip ? -1 : 1, u0 = u - (sg * len) / 2, v0 = v - h / 2;
  return [
    ...strokeText("DF", u0, v0, h, w, g, flip, h * 0.17),
    ...strokeText("8B", u0 + sg * w * 2.32, v0, h * 0.58, w * 0.62, w * 0.12, flip, h * 0.11),
    ...strokeText(DF8B_NUMBER, u0 + sg * w * 3.8, v0, h, w, w * 0.12, flip, h * 0.17),
  ];
}

/** Bars t wide along the lines, as (u, v) triangles; the lines are in a unit cell w x h from (u0, v0), running toward -u. */
export function bars(lines: ReadonlyArray<ReadonlyArray<Pt>>, u0: number, v0: number, w: number, h: number, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const a: Pt = [u0 - line[i - 1]![0] * w, v0 + line[i - 1]![1] * h], b: Pt = [u0 - line[i]![0] * w, v0 + line[i]![1] * h];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (-(b[1] - a[1]) / l) * t * 0.5, ny = ((b[0] - a[0]) / l) * t * 0.5;
      const q: Pt[] = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
      for (const j of [0, 1, 2, 0, 2, 3]) out.push(q[j]!);
    }
  return out;
}

// The red notice for electrified lines: two columns of four characters with a lightning bolt between
// them, each character simplified to a few strokes in a unit cell.
export const NOTICE: ReadonlyArray<ReadonlyArray<ReadonlyArray<Pt>>> = [
  [[[0.1, 0.8], [0.9, 0.8]], [[0.1, 0.35], [0.9, 0.35]], [[0.5, 1], [0.5, 0.05], [1, 0.05]]],
  [[[0.3, 1], [0.15, 0]], [[0.6, 1], [0.6, 0.05], [1, 0.05]], [[0.95, 0.7], [0.55, 0.45]]],
  [[[1, 0.95], [0.05, 0.95], [0.05, 0.05], [1, 0.05]], [[0.3, 0.75], [0.85, 0.2]]],
  [[[0.2, 0.95], [0.2, 0]], [[0.1, 0.5], [0.5, 0.5]], [[0.6, 0.9], [0.95, 0.9]], [[0.55, 0.1], [0.95, 0.5]]],
  [[[0.05, 0.95], [0.95, 0.95]], [[0.1, 0.6], [0.95, 0.6]], [[0.15, 0.6], [0, 0]]],
  [[[0, 0.8], [1, 0.8]], [[0.1, 0.4], [0.9, 0.4]], [[0.5, 1], [0.5, 0]]],
  [[[0, 0.85], [1, 0.85]], [[0.1, 0.25], [0.9, 0.25]], [[0.5, 0.6], [0.5, 0]]],
  [[[0.2, 0.9], [0.8, 0.5]], [[0.8, 0.9], [0.2, 0.5]], [[0, 0.05], [1, 0.05]]],
];
function notice(m: MeshBuilder, s: number): void {
  const out: Pt[] = [];
  const [w, h, top] = [0.05, 0.05, 1.955];
  for (let i = 0; i < 8; i++) out.push(...bars(NOTICE[i]!, s + (i < 4 ? 0.1 : -0.05), top - h - (i % 4) * 0.063, w, h, 0.009));
  out.push(...bars([[[0.7, 1], [0.1, 0.4], [0.9, 0.6], [0.3, 0]]], s + 0.03, 1.8, 0.055, 0.1, 0.012));
  strokesOn(m, "notice", out, 0.004);
}

// --- fittings ---------------------------------------------------------------------------------------------

/** A pane in its rubber. */
function pane(m: MeshBuilder, poly: (inset: number) => readonly Pt[], frame = 0.035): void {
  m.scope("frame", () => paintCab(m, "rubber", [poly(0)], 0.006));
  m.scope("pane", () => paintCab(m, "glass", [poly(frame)], 0.012));
}

/** A blue bar across the face at height y on feet, `o` off the skin. */
function faceBar(m: MeshBuilder, half: number, y: number, o: number, feet: readonly number[]): void {
  m.rod("blue", onCab(-half, y, o), onCab(half, y, o), 0.016, 5);
  for (const z of feet) panelOn(m, "blue", rect(z - 0.022, y - 0.035, z + 0.022, y + 0.018), -0.01, o);
}

function headlight(m: MeshBuilder): void {
  const y = 4.04, X = 10.035, n = 16;
  const c = (r: number, yc: number): Ring => ngon(n, r, Math.PI / n, 0, yc);
  // the barrel grows out of the cap's front and runs back into its crown
  m.sweep("roof", "x", c(0.232, y), 9.6, c(0.222, y), X, false);
  m.sweep("roof", "x", c(0.12, 4.23), 9.1, c(0.232, y), 9.6, false);
  const disc = (mat: string, r: number, x: number): void => m.facets(mat, c(r, y).flatMap((p, i, q): Vec3[] => [[x, y, 0], [x, p[1], p[0]], [x, q[(i + 1) % n]![1], q[(i + 1) % n]![0]]]), [1, 0, 0]);
  disc("roof", 0.222, X);
  m.sweep("roofDark", "x", c(0.206, y), X - 0.01, c(0.196, y), X + 0.018, false);
  disc("roofDark", 0.196, X + 0.018);
  m.sweep("lampHead", "x", c(0.182, y), X + 0.019, c(0.1, y), X + 0.042, false);
  disc("lampHead", 0.1, X + 0.042);
  // the vent cap over it
  m.prism("roofDark", ngon(6, 0.045, 0, 9.78, 0), 4.2, 4.32);
  m.prism("roof", ngon(8, 0.085, 0, 9.78, 0), 4.32, 4.345);
  m.cap("roof", ngon(8, 0.085, 0, 9.78, 0), 4.32, false);
}

/** Everything on the cab's skin. */
export function df8bCabFittings(m: MeshBuilder): void {
  m.scope("windscreens", () => {
    for (const g of [-1, 1])
      m.scope(g > 0 ? "right" : "left", () => {
        pane(m, (i) => { const [a, b] = side(g, 0.135 + i, 1.262 - i); return roundRect(a, b, 2.757 + i, 3.495 - i, 0.085 - i * 0.6, 2); });
        // the wiper: its pivot under the inner half, the blade upright along the outer edge
        const p = (z: number, y: number, o: number): Vec3 => onCab(g * z, y, o);
        m.rod("wiperArm", p(0.8, 2.62, 0.035), p(1.17, 2.96, 0.04), 0.013, 3);
        m.rod("wiperArm", p(1.19, 2.76, 0.03), p(1.15, 3.16, 0.03), 0.014, 3);
        panelOn(m, "wiperArm", rect(g * 0.8 - 0.04, 2.585, g * 0.8 + 0.04, 2.645), -0.01, 0.03);
      });
  });
  m.scope("grab bars", () => {
    faceBar(m, 1.0, 2.52, 0.05, [-0.98, -0.49, 0, 0.49, 0.98]);
    faceBar(m, 1.07, 1.555, 0.07, [-1.05, -0.53, 0, 0.53, 1.05]);
    // the loose tread plate under the lower bar, at the face's right hand
    panelOn(m, "blue", rect(-1.0, 1.17, -0.85, 1.46), -0.01, 0.035);
  });
  m.scope("lamps", () => {
    for (const g of [-1, 1])
      m.scope(g > 0 ? "left" : "right", () => {
        // a shallow recess whose upper edge throws a shadow, the white lamp outboard of the red one
        const [a, b] = side(g, 0.632, 1.142);
        paintCab(m, "blueDark", [rect(a, 2.03, b, 2.308)], 0.004);
        paintCab(m, "blue", [rect(a + 0.012, 2.04, b - 0.012, 2.285)], 0.008);
        for (const [z, lens] of [[1.012, "lampHead"], [0.765, "lampRed"]] as const) {
          const x = tip(2.17), ring = (r: number): Ring => ngon(10, r, 0, g * z, 2.17);
          const front = (mat: string, r: number, at: number): void => m.facets(mat, ring(r).slice(1, -1).flatMap((p, i, q): Vec3[] => { const [o, k] = [ring(r)[0]!, i + 1 < q.length ? q[i + 1]! : ring(r)[9]!]; return [[at, o[1], o[0]], [at, p[1], p[0]], [at, k[1], k[0]]]; }), [1, 0, 0]);
          m.sweep("bezel", "x", ring(0.084), x - 0.01, ring(0.08), x + 0.022, false);
          front("bezel", 0.08, x + 0.022);
          m.sweep(lens, "x", ring(0.068), x + 0.021, ring(0.036), x + 0.036, false);
          front(lens, 0.036, x + 0.036);
        }
      });
  });
  m.scope("number plate", () => {
    panelOn(m, "plate", rect(-0.432, 2.065, 0.432, 2.265), -0.01, 0.016);
    strokesOn(m, "white", plateText(0, 2.165, 0.135, 0.77, true), 0.02);
  });
  m.scope("notices", () => { for (const g of [-1, 1]) notice(m, g * 1.235); });
  m.scope("headlight", () => headlight(m));
  for (const g of [-1, 1]) m.scope(g > 0 ? "right side" : "left side", () => cabSide(m, g));
}

function cabSide(m: MeshBuilder, g: number): void {
  const pl: Place = (x, y, d) => [x, y, g * (DF8B_W + d)];
  m.scope("side window", () => {
    // its front edge leans with the face, its rear edge is upright; a post between the two sashes
    const q = (x0: number, x1a: number, x1b: number, y0: number, y1: number): Pt[] => [[atX(x1a, y0), y0], [atX(x0, y0), y0], [atX(x0, y1), y1], [atX(x1b, y1), y1]].map(([s, y]): Pt => [g * s!, y!]);
    paintCab(m, "rubber", [q(9.265, 10.13, 9.95, 2.735, 3.475)], 0.006);
    paintCab(m, "glass", [q(9.32, 9.62, 9.62, 2.8, 3.42), q(9.68, 10.06, 9.915, 2.8, 3.42)], 0.012);
  });
  m.scope("mirror", () => {
    m.rod("blue", [9.98, 2.62, g * 1.57], [9.98, 2.62, g * 1.635], 0.014, 4);
    block(m, "blue", 9.95, 10.03, 2.47, 2.68, ...side(g, 1.612, 1.64));
  });
  m.scope("side plate", () => {
    const [a, b] = [9.43, 10.04];
    surfacePanel(m, "plate", pl, [0, 0, g], rect(a, 2.09, b, 2.235), -0.01, 0.01);
    m.facets("white", plateText((a + b) / 2, 2.162, 0.098, 0.53, g < 0).map(([u, v]) => pl(u, v, 0.014)), [0, 0, g]);
  });
}
