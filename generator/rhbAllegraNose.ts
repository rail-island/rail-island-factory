// The cab of the RhB "Allegra" (assets/rhb-allegra/SOURCES.md): measured with cameras fitted to six
// photographs of four units, a few centimetres apart at most. Heights above the rail, d metres
// behind the shield's face, z across; the glass-fibre cab ends at a joint 1.26 m behind it.
//
// Four surfaces make it: the red lower skin on a plan curve, its bumper's upper edge bevelled back to
// a crease; the windscreen, V-shaped at its foot; the red pillar sweeping from the lamps up and back
// to the roof between the windscreen and the quarter-round side window; the silver hood over them.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The coach body: half width, hem, the side's top edge, the roof of the kit's body under the fairings; the red slope over the side ends at `edge`, where the silver fairing starts, and that climbs to `top`. */
export const BODY = { W: 1.325, B: 0.68, S: 3.17, C: 3.36, edge: [3.39, 1.1] as Pt, top: [3.84, 0.66] as Pt, floor: 3.42, lip: 0.6 } as const;
/** The cab's joint with the coach body, behind the shield. */
export const JOIN = 1.262;
type At = (d: number) => number;

// ---------------------------------------------------------------------------
// tables

/** The plan at the lamps and at the hem, d by z. */
const PLAN: Pt[] = [[0, 0], [0.18, 0.012], [0.36, 0.048], [0.5, 0.075], [0.633, 0.11], [0.77, 0.162], [0.845, 0.215], [0.95, 0.3], [1.08, 0.435], [1.187, 0.62], [1.27, 0.9], [1.306, 1.1], [1.325, JOIN]];
const PLAN_HEM: Pt[] = [[0, 0], [0.36, 0.03], [0.7, 0.085], [0.966, 0.19], [1.1, 0.32], [1.2, 0.52], [1.27, 0.82], [1.306, 1.06], [1.325, JOIN]];
/** The lower skin's level lines, y by z: the white stripe, the bevel's foot, the crease (the side window's foot past the pillar). */
const STRIPE_LOW: Pt[] = [[0, 1.005], [0.36, 1.005], [0.77, 1.035], [1.08, 1.065], [1.27, 1.093], [1.325, 1.1]];
const STRIPE_TOP: Pt[] = [[0, 1.085], [0.36, 1.085], [0.77, 1.122], [1.08, 1.158], [1.27, 1.188], [1.325, 1.196]];
const BEVEL: Pt[] = [[0, 1.42], [0.36, 1.45], [0.633, 1.49], [0.77, 1.535], [0.845, 1.565], [0.95, 1.6], [1.08, 1.65], [1.187, 1.7], [1.27, 1.745], [1.325, 1.78]];
const CREASE: Pt[] = [[0, 1.54], [0.36, 1.58], [0.633, 1.63], [0.77, 1.655], [0.845, 1.675], [1.04, 1.722], [1.187, 1.775], [1.27, 1.8], [1.325, 1.82]];
/** How far the crease lies back behind the plan. */
const SETBACK: Pt[] = [[0, 0.125], [0.36, 0.125], [0.633, 0.08], [0.77, 0.045], [0.845, 0.01], [0.95, 0]];

/** The pillar, station by station from its foot to the joint: the windscreen's edge, two points over its round face, the side window's edge. */
const PILLAR: Vec3[][] = [
  [[0.213, 1.893, 0.633], [0.206, 1.83, 0.712], [0.21, 1.757, 0.785], [0.225, 1.675, 0.845]],
  [[0.267, 2.1, 0.687], [0.235, 2.035, 0.768], [0.235, 1.95, 0.843], [0.25, 1.87, 0.885]],
  [[0.321, 2.3, 0.741], [0.278, 2.24, 0.832], [0.278, 2.165, 0.913], [0.307, 2.1, 0.957]],
  [[0.392, 2.5, 0.789], [0.338, 2.45, 0.893], [0.342, 2.39, 0.985], [0.383, 2.34, 1.036]],
  [[0.468, 2.7, 0.84], [0.41, 2.66, 0.957], [0.422, 2.605, 1.057], [0.472, 2.56, 1.105]],
  [[0.572, 2.9, 0.902], [0.51, 2.87, 1.027], [0.53, 2.82, 1.13], [0.602, 2.775, 1.178]],
  [[0.665, 3.05, 0.952], [0.615, 3.025, 1.085], [0.655, 2.97, 1.192], [0.765, 2.918, 1.238]],
  [[0.765, 3.2, 1.005], [0.74, 3.155, 1.135], [0.815, 3.07, 1.235], [0.965, 2.973, 1.283]],
  [[0.87, 3.3, 1.043], [0.875, 3.24, 1.16], [0.965, 3.125, 1.268], [1.1, 2.988, 1.306]],
  [[1.0, 3.372, 1.07], [1.04, 3.285, 1.18], [1.12, 3.16, 1.3], [1.2, 2.994, 1.319]],
  [[JOIN, 3.39, 1.1], [JOIN, 3.28, 1.2125], [JOIN, 3.17, 1.325], [JOIN, 2.994, 1.325]],
];
/** The windscreen's rows at its middle; its edge is the pillar's. */
const MIDDLE_Y: readonly number[] = [1.84, 2.1, 2.3, 2.5, 2.7, 2.88, 3.01, 3.17, 3.2, 3.23];
/** Columns of the windscreen, the hood and the lower skin under them, by share of the half width at the row. */
const SHARES: readonly number[] = [0, 0.284, 0.569, 0.79, 0.924, 1];
const COLUMNS: readonly number[] = [0, 0.18, 0.36, 0.5, 0.585, 0.633, 0.712, 0.785, 0.845, 0.95, 1.08, 1.187, 1.27, 1.306, 1.325];
/** Under the shelf the skin is open between the corners, for the coupler. */
const POCKET_COLUMN = 6, POCKET_Y = 0.95, HEM = 0.725;

/** The skin's d at half width z and height y, below the bevel. */
export function skinD(z: number, y: number): number {
  const t = Math.max(0, Math.min(1, (1.12 - y) / 0.4));
  return edgeAt(PLAN, z) * (1 - t) + edgeAt(PLAN_HEM, z) * t;
}
/** A place on the windscreen: share f of the half width, row k (between rows by fractions). */
function screenPoint(f: number, k: number): Vec3 {
  const at = (r: number): Vec3 => {
    const e = PILLAR[r]![0]!, y0 = MIDDLE_Y[r]!, d0 = 0.108 + 0.446 * (y0 - 1.84), a = Math.abs(f);
    return [d0 + (e[0] - d0) * a * a, y0 + (e[1] - y0) * (r === 0 ? a * a : a * a * a), e[2] * f];
  };
  const i = Math.min(MIDDLE_Y.length - 2, Math.floor(k));
  return mix(at(i), at(i + 1), k - i);
}

// ---------------------------------------------------------------------------
// drawing on grids

type Grid = Vec3[][];
interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A triangle in [d, y, z] facing out of the cab; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Tri[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = length(q);
  if (l < 1e-7) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const w: Vec3 = [mid[0] - Math.max(1.5, mid[0]), mid[1] - Math.min(2.6, mid[1]), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names the cell's colour ("" leaves it open). */
function cells(g: Grid, paint: (i: number, j: number) => string): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (length(minus(a, c)) <= length(minus(b, d))) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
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

/** The lower skin's columns from the middle to the joint: hem, shelf, stripe, bevel, crease, and the panel up to the windscreen and the pillar's foot. */
const LOWER: Grid = COLUMNS.map((z, i): Vec3[] => {
  const at = (y: number): Vec3 => [skinD(z, y), y, z];
  const y1 = edgeAt(CREASE, z), crease: Vec3 = [edgeAt(PLAN, z) + edgeAt(SETBACK, z), y1, z];
  const top: Vec3 = i < SHARES.length ? screenPoint(SHARES[i]!, 0) : i < 9 ? PILLAR[0]![i - 5]! : crease;
  const foot: Vec3 = i >= 8 ? [edgeAt(PLAN, z), y1, z] : crease;
  const stripe = edgeAt(STRIPE_TOP, z);
  return [at(HEM + (BODY.B - HEM) * Math.max(0, (z - 1.187) / 0.138)), at(POCKET_Y), at(edgeAt(STRIPE_LOW, z)), at(stripe), at(stripe + (edgeAt(BEVEL, z) - stripe) * 0.45), at(edgeAt(BEVEL, z)), foot, i >= 8 ? foot : mix(crease, top, 0.5), i >= 8 ? foot : top];
});
const skinMat = (i: number, j: number): string => (i < POCKET_COLUMN && j === 0 ? "" : j < 2 ? "redLow" : j === 2 && i >= 2 ? "stripe" : "red");
const SKIN: readonly Tri[] = cells(LOWER, skinMat);

/** Convex polygons [z, y] laid `proud` on the lower skin, seen from ahead and cut along its folds; z on side s, the other half's z negative. */
function lay(m: MeshBuilder, X: At, e: number, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  for (const half of [1, -1]) for (const t of SKIN) {
    const flat = t.p.map((p): Pt => [half * p[2], p[1]]);
    const whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) continue;
    const u0 = Math.min(flat[0]![0], flat[1]![0], flat[2]![0]), u1 = Math.max(flat[0]![0], flat[1]![0], flat[2]![0]);
    const v0 = Math.min(flat[0]![1], flat[1]![1], flat[2]![1]), v1 = Math.max(flat[0]![1], flat[1]![1], flat[2]![1]);
    const turned: Pt[] = whole > 0 ? flat : [flat[0]!, flat[2]!, flat[1]!];
    for (const poly of polys) {
      if (poly.every((p) => p[0] <= u0) || poly.every((p) => p[0] >= u1) || poly.every((p) => p[1] <= v0) || poly.every((p) => p[1] >= v1)) continue;
      let q: Pt[] = poly.map((p) => p);
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-6) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
        return [
          X(a[0] * k0 + b[0] * k1 + c[0] * k2 + t.n[0] * proud),
          a[1] * k0 + b[1] * k1 + c[1] * k2 + t.n[1] * proud,
          s * half * (a[2] * k0 + b[2] * k1 + c[2] * k2 + t.n[2] * proud),
        ];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * half * t.n[2]]);
    }
  }
}
const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);

// ---------------------------------------------------------------------------
// the windscreen, the pillars, the side windows

/** The side window's foot at d. */
const footAt = (d: number): number => {
  let z = 0.845;
  for (let i = 0; i < 40 && edgeAt(PLAN, z) < d; i++) z += 0.012;
  return edgeAt(CREASE, Math.min(1.325, z));
};
/** The quarter-round window's sill, straight in its black field. */
const SILL = 1.865;

function glazing(m: MeshBuilder, X: At, e: number): void {
  const screen: Grid = MIDDLE_Y.map((_, k) => SHARES.map((f) => screenPoint(f, k)));
  // stations of the arc: its edge, a rim, the glass down to the sill, the black foot
  const pane: Grid = PILLAR.map((row, k): Vec3[] => {
    const o = row[3]!, foot = Math.min(footAt(o[0]), o[1]), rim = Math.max(foot, o[1] - (k < 3 ? 0.12 : 0.055)), sill = Math.min(rim, Math.max(foot, SILL));
    const f = (y: number): Vec3 => [o[0], y, o[2]];
    return [o, f(rim), f(sill), f(foot)];
  });
  for (const s of [1, -1]) {
    m.scope("front screen", () => put(m, X, e, cells(screen, (k, j) => (k >= 1 && k < 6 && j < 4 ? "screenGlass" : k === 6 && j < 2 ? "display" : "maskBlack")), s));
    m.scope("pillar", () => put(m, X, e, cells(PILLAR, () => "red"), s));
    m.scope("cab side window", () => put(m, X, e, cells(pane, (k, j) => (j === 1 && k >= 2 && k < 9 ? "cabGlass" : "maskBlack")), s));
    // the opening pane's upright bar and its frame's lower rail
    m.scope("cab side frame", () => {
      m.rod("maskBlack", [X(0.965), SILL, s * 1.284], [X(0.965), 2.93, s * 1.284], 0.017, 4);
      m.rod("maskBlack", [X(0.36), SILL, s * 1.018], [X(0.62), SILL, s * 1.187], 0.012, 4);
      m.rod("maskBlack", [X(0.62), SILL, s * 1.187], [X(1.2), SILL, s * 1.317], 0.012, 4);
    });
  }
  // the lit destination display: the train's class and its goal, read from ahead
  m.scope("destination", () => {
    const on = (u: number, v: number, proud: number): Vec3 => {
      const w = PILLAR[6]![0]![2] + (PILLAR[7]![0]![2] - PILLAR[6]![0]![2]) * v, p = screenPoint(-u / w, 6 + v);
      return [X(p[0] - proud * 0.9), p[1] + proud * 0.42, e * p[2]];
    };
    const flat = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => on(t[0], t[1], proud)), [e, 0.4, 0]);
    flat("displayLit", [[-0.54, 0.1], [-0.38, 0.1], [-0.38, 0.9], [-0.54, 0.1], [-0.38, 0.9], [-0.54, 0.9]], 0.006);
    const word = (text: string, u: number, mat: string, proud: number): void => flat(mat, strokeText(text, u, 0.2, 0.6, 0.062, 0.022, false, 0.018).map((t): Pt => [t[0], t[1]]), proud);
    word("R", -0.49, "display", 0.01);
    word("Arosa", 0.1, "displayLit", 0.006);
  });
  m.scope("wiper", () => {
    const on = (z: number, k: number, proud: number): Vec3 => {
      const i = Math.min(8, Math.floor(k)), w = PILLAR[i]![0]![2] + (PILLAR[i + 1]![0]![2] - PILLAR[i]![0]![2]) * (k - i), p = screenPoint(z / w, k);
      return [X(p[0] - proud * 0.9), p[1] + proud * 0.42, e * p[2]];
    };
    const joint = on(-0.5, 2.95, 0.06);
    m.rod("wiper", on(0.06, 0.4, 0.0), on(0.06, 0.4, 0.06), 0.04, 8);
    m.rod("wiper", on(0.07, 0.4, 0.05), joint, 0.014, 4);
    m.rod("wiper", on(0.0, 0.42, 0.05), on(-0.515, 2.8, 0.06), 0.011, 4);
    m.rod("wiper", on(-0.41, 5.2, 0.03), joint, 0.016, 4);
    m.rod("wiper", joint, on(-0.535, 0.75, 0.03), 0.016, 4);
    // the grab bars on the black foot
    for (const z of [0.42, -0.42]) m.rod("wiper", on(z - 0.13, 0.55, 0.03), on(z + 0.13, 0.55, 0.03), 0.014, 4);
  });
}

// ---------------------------------------------------------------------------
// the silver hood

/** Where the hood gives way to the car's own fairing. */
export const HOOD_END = 1.65;
/** The hood's upper edge over the columns of its lower one, and one more at its end. */
const CROWN: Vec3[] = [[1.38, 3.79, 0], [1.375, 3.79, 0.25], [1.335, 3.785, 0.58], [1.37, 3.787, 0.625], [1.43, 3.795, 0.643], [1.5, 3.805, 0.652], [HOOD_END, 3.82, 0.6796]];

function hood(m: MeshBuilder, X: At, e: number): void {
  const last = PILLAR.length - 2;
  const foot: Vec3[] = [...SHARES.map((f) => screenPoint(f, last)), [HOOD_END, BODY.edge[0], BODY.edge[1]]];
  const skin: Grid = foot.map((p, i): Vec3[] => {
    const q = CROWN[i]!, bulge = i === foot.length - 1 ? 0 : 0.03;
    return [0, 0.35, 0.7, 1].map((t): Vec3 => { const r = mix(p, q, t), b = 4 * t * (1 - t) * bulge; return [r[0] - b * 0.7, r[1] + b * 0.6, r[2] + (p[2] > 0.7 ? b * 0.5 : 0)]; });
  });
  // the coach's slope between the apex, the joint and the hood's end
  const ledge: Tri[] = [];
  outward("roofSilver", foot[5]!, PILLAR[last + 1]![0]!, foot[6]!, ledge);
  for (const s of [1, -1]) {
    m.scope("hood", () => { put(m, X, e, cells(skin, () => "roofSilver"), s); put(m, X, e, ledge, s); });
  }
  m.scope("hood deck", () => {
    // the deck behind the front edge, its rubber seams, the wall down into the pantograph's well
    const up = (mat: string, p: ReadonlyArray<readonly [number, number, number]>): void => {
      const at = (i: number): Vec3 => [X(p[i]![0]), p[i]![1], p[i]![2]];
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < p.length; i++) pts.push(at(0), at(i), at(i + 1));
      m.facets(mat, pts, [0, 1, 0]);
    };
    const edge = CROWN.map((p) => p);
    for (let i = 0; i + 1 < edge.length; i++) for (const s of [1, -1]) {
      const a = edge[i]!, b = edge[i + 1]!;
      up("roofSilver", [[a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [HOOD_END + 0.15, 3.822, 0]]);
    }
    for (const s of [1, -1]) up("roofSilver", [[HOOD_END, 3.82, s * 0.6796], [HOOD_END + 0.15, 3.825, s * 0.6], [HOOD_END + 0.15, 3.822, 0]]);
    m.rod("rubber", [X(1.395), 3.797, 0.55], [X(1.395), 3.797, -0.55], 0.012, 4);
    const x = X(HOOD_END + 0.15);
    block(m, "roofDark", x - 0.02, x + 0.02, BODY.floor - 0.05, 3.815, -0.6, 0.6);
  });
  m.scope("head lamp box", () => {
    // seen from ahead its left half is the +Z side
    const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
    const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
    const f: Vec3[] = [[0.775, 3.262, 0.31], [0.775, 3.262, -0.275], [0.985, 3.52, -0.215], [0.985, 3.52, 0.25]];
    const back = f.map((p): Vec3 => [p[0] + 0.12, p[1] - 0.02, p[2]]);
    const A = f.map((p) => at(p[0], p[1], p[2])), Q = back.map((p) => at(p[0], p[1], p[2]));
    const front: Vec3 = [e * 0.78, 0.63, 0];
    quad("maskBlack", A[0]!, A[1]!, A[2]!, A[3]!, front);
    quad("maskBlack", A[3]!, A[2]!, Q[2]!, Q[3]!, [0, 1, 0]);
    quad("maskBlack", A[0]!, A[3]!, Q[3]!, Q[0]!, [0, 0, e]);
    quad("maskBlack", A[1]!, A[2]!, Q[2]!, Q[1]!, [0, 0, -e]);
    // the pale plate behind the clear cover, the big lamp and the small one
    const on = (z: number, t: number, proud: number): Vec3 => at(0.775 + 0.21 * t - proud * 0.78, 3.262 + 0.258 * t + proud * 0.63, z);
    quad("lampPlate", on(0.262, 0.1, 0.006), on(-0.228, 0.1, 0.006), on(-0.182, 0.88, 0.006), on(0.218, 0.88, 0.006), front);
    const round = (mat: string, z: number, r: number, proud: number): void => {
      const pts: Vec3[] = [];
      for (let i = 1; i + 1 < 14; i++) for (const k of [0, i, i + 1]) pts.push(on(z + r * Math.cos((k / 14) * 2 * Math.PI), 0.5 + (r / 0.333) * Math.sin((k / 14) * 2 * Math.PI), proud));
      m.facets(mat, pts, front);
    };
    round("lampRing", 0.125, 0.082, 0.011); round("lampHead", 0.125, 0.066, 0.016); round("lampRing", -0.035, 0.045, 0.011); round("lampHead", -0.035, 0.028, 0.016);
  });
}

// ---------------------------------------------------------------------------
// the lamps, the arms, the number, the train line's sockets

/** The unit of the photograph (photo-3507-chur-2014-01.jpg) and the name on its side. */
export const NUMBER = "3507";

/** The arms of the Grisons: the Grey League's halves, the Ten Jurisdictions' cross, the ibex under them. */
function arms(m: MeshBuilder, X: At, e: number): void {
  // the viewer's left is the +Z side of a car facing +X
  const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, e, mat, polys.map((p) => p.map((q): Pt => [-q[0], q[1]])), proud);
  const shield = (w: number, k: number): Pt[] => [[-w, 1.355 - k], [-w, 1.13], [-w * 0.86, 1.05 + k * 0.4], [-w * 0.5, 0.99 + k * 0.8], [0, 0.967 + k], [w * 0.5, 0.99 + k * 0.8], [w * 0.86, 1.05 + k * 0.4], [w, 1.13], [w, 1.355 - k]];
  on("shieldEdge", [shield(0.178, 0)], 0.012);
  on("shieldWhite", [shield(0.163, 0.014)], 0.016);
  on("shieldBlack", [box(-0.163, -0.083, 1.185, 1.341)], 0.02);
  on("shieldBlue", [box(0.005, 0.163, 1.185, 1.341)], 0.02);
  on("shieldYellow", [
    box(0.1, 0.163, 1.277, 1.341), box(0.005, 0.068, 1.185, 1.249),
    box(0.068, 0.084, 1.263, 1.341), box(0.005, 0.068, 1.263, 1.277), box(0.084, 0.1, 1.185, 1.263), box(0.1, 0.163, 1.249, 1.263),
  ], 0.024);
  // the leaping ibex: body, neck and head with its horn, legs
  on("shieldBlack", [
    [[-0.05, 1.105], [0.04, 1.075], [0.05, 1.1], [-0.02, 1.14]], [[-0.05, 1.105], [-0.02, 1.14], [-0.06, 1.165], [-0.085, 1.15]],
    [[-0.06, 1.165], [0.0, 1.178], [0.045, 1.162], [0.0, 1.169]], [[-0.05, 1.105], [-0.035, 1.093], [-0.1, 1.085], [-0.11, 1.097]],
    [[0.04, 1.075], [0.05, 1.1], [0.082, 1.045], [0.068, 1.035]], [[0.022, 1.08], [0.04, 1.075], [0.035, 1.02], [0.022, 1.022]], [[0.045, 1.09], [0.05, 1.1], [0.085, 1.118], [0.088, 1.11]],
  ], 0.02);
}

function frontGear(m: MeshBuilder, X: At, e: number): void {
  // z toward the viewer's left
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  for (const k of [1, -1]) m.scope(k > 0 ? "lamp right" : "lamp left", () => {
    const on = (mat: string, p: readonly Pt[], proud: number): void => lay(m, X, e, k, mat, [p], proud);
    // a black pod wide on its outer side, the big lamp outside
    on("lampPod", [[0.765, 1.315], [1.082, 1.315], [1.082, 1.528], [1.05, 1.532], [0.765, 1.424]], 0.006);
    on("lampRing", disc(0.985, 1.415, 0.068, 0.08, 14), 0.01);
    on("lampHead", disc(0.985, 1.415, 0.056, 0.067, 14), 0.014);
    on("lampRing", disc(0.858, 1.383, 0.04, 0.045, 10), 0.01);
    on("lampRed", disc(0.858, 1.383, 0.03, 0.034, 10), 0.014);
  });
  m.scope("crease", () => {
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) {
      const a = LOWER[i]![6]!, b = LOWER[i + 1]![6]!;
      m.rod("seamDark", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], 0.009, 4);
    }
  });
  m.scope("front number", () => {
    const w = strokeWidth(NUMBER, 0.06, 0.018);
    lay(m, X, e, e, "lettering", threes(strokeText(NUMBER, -w / 2, 1.665, 0.115, 0.06, 0.018, false, 0.02)).map((t) => t.map((q): Pt => [-q[0], q[1]])), 0.005);
  });
  m.scope("arms", () => arms(m, X, e));
  m.scope("sockets", () => {
    for (const k of [1, -1]) {
      // the red back plate, the box with its hinged lid and lever, the yellow-capped socket
      cube("red", 0.1, 0.2, 1.63, 1.79, k * 0.25, k * 0.66);
      cube("red", 0.0, 0.14, 1.655, 1.775, k * 0.47, k * 0.6);
      cube("seamRed", 0.02, 0.1, 1.775, 1.79, k * 0.455, k * 0.615);
      m.rod("red", at(-0.02, 1.71, k * 0.5), at(-0.02, 1.71, k * 0.57), 0.035, 8);
      for (const z of [0.46, 0.61]) m.rod("red", at(0.08, 1.73, k * z), at(-0.05, 1.6, k * z), 0.012, 4);
      m.rod("rubber", at(-0.05, 1.6, k * 0.46), at(-0.05, 1.6, k * 0.61), 0.014, 6);
      m.rod("red", at(0.12, 1.725, k * 0.34), at(0.0, 1.695, k * 0.33), 0.046, 8);
      m.rod("plugYellow", at(0.01, 1.7, k * 0.33), at(-0.035, 1.688, k * 0.33), 0.05, 8);
      m.rod("red", at(edgeAt(PLAN, 0.42) - 0.03, 1.44, k * 0.38), at(edgeAt(PLAN, 0.66) - 0.03, 1.46, k * 0.64), 0.009, 4);
      // the air cocks low on the front, three hoses from each down to the coupler
      cube("red", -0.04, 0.09, 1.2, 1.285, k * 0.38, k * 0.68);
      m.rod("lampPlate", at(-0.06, 1.3, k * 0.4), at(-0.06, 1.315, k * 0.62), 0.01, 4);
      [0.42, 0.52, 0.63].forEach((z, i) => {
        const out = -0.17 - 0.035 * i, low = k * (z + (k > 0 ? -0.05 - 0.03 * i : 0.03 + 0.03 * i));
        m.rod("red", at(0.0, 1.24, k * z), at(-0.09, 1.235, k * z), 0.027, 6);
        const run: ReadonlyArray<readonly [number, number, number]> = [[-0.09, 1.235, k * z], [out + 0.02, 1.17, k * z], [out - 0.03, 1.04, low], [out, 0.92, low], [-0.1, 0.86, low - 0.05 * k]];
        for (let j = 0; j + 1 < run.length; j++) { const a = run[j]!, b = run[j + 1]!; m.rod("rubber", at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), 0.021, 6); }
      });
    }
    cube("lampPlate", 0.03, 0.13, 1.68, 1.77, -0.45, -0.39);
    // the coach heating line: its plug at the pillar's foot, the cable hanging to the box beside the coupler
    cube("red", 0.13, 0.22, 1.67, 1.77, 0.66, 0.8);
    m.rod("plugYellow", at(0.13, 1.83, 0.72), at(0.06, 1.7, 0.72), 0.035, 8);
    m.rod("red", at(0.06, 1.7, 0.72), at(0.03, 1.55, 0.72), 0.037, 8);
    const cable: ReadonlyArray<readonly [number, number, number]> = [[0.03, 1.55, 0.72], [0.02, 1.42, 0.78], [0.05, 1.22, 0.92], [0.06, 1.02, 0.99], [0.0, 0.82, 0.96], [-0.07, 0.7, 0.85], [-0.09, 0.68, 0.72], [-0.09, 0.71, 0.62]];
    for (let i = 0; i + 1 < cable.length; i++) { const a = cable[i]!, b = cable[i + 1]!; m.rod("rubber", at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), 0.02, 6); }
    // the horn-shaped cock at the other corner
    cube("red", 0.2, 0.34, 1.16, 1.3, -0.96, -0.82);
    m.rod("red", at(0.2, 1.25, -0.9), at(0.08, 1.12, -0.9), 0.035, 6);
    m.rod("red", at(0.12, 1.16, -0.9), at(0.1, 1.02, -0.92), 0.014, 4);
  });
}

/** The marker's red pod at each pillar's head and the mirror hanging from it. */
function mirrors(m: MeshBuilder, X: At): void {
  for (const s of [1, -1]) m.scope("mirror", () => {
    const pod: ReadonlyArray<readonly [number, number]> = [[1.17, 0.045], [1.3, 0.055], [1.4, 0.06], [1.44, 0.036]];
    const x = X(1.0), y = 3.1;
    for (let i = 0; i + 1 < pod.length; i++) {
      const a = pod[i]!, b = pod[i + 1]!, ra = ngon(10, a[1], 0, x, y), rb = ngon(10, b[1], 0, x, y);
      if (s > 0) m.sweep("red", "z", ra, a[0], rb, b[0]); else m.sweep("red", "z", rb, -b[0], ra, -a[0]);
    }
    m.rod("mirrorBlack", [x, 3.07, s * 1.385], [x, 2.88, s * 1.385], 0.013, 6);
    m.rod("mirrorBlack", [x, 2.88, s * 1.385], [X(1.03), 2.8, s * 1.41], 0.013, 6);
    m.rod("mirrorBlack", [X(1.03), 2.8, s * 1.41], [X(1.03), 2.6, s * 1.41], 0.013, 6);
    // the housing, rounded at its corners
    const x0 = Math.min(X(0.985), X(1.075)), x1 = Math.max(X(0.985), X(1.075));
    m.sweep("mirrorBlack", "x", ringOf(s, 0.0), x0, ringOf(s, 0.0), x1);
    const dark = X(1.079), back = Math.sign(X(1) - X(0));
    m.facets("mirrorFace", [[dark, 2.4, s * 1.375], [dark, 2.4, s * 1.445], [dark, 2.67, s * 1.445], [dark, 2.4, s * 1.375], [dark, 2.67, s * 1.445], [dark, 2.67, s * 1.375]], [back, 0, 0]);
  });
}
function ringOf(s: number, inset: number): Array<[number, number]> {
  const z0 = 1.355 + inset, z1 = 1.465 - inset, y0 = 2.36 + inset, y1 = 2.71 - inset, c = 0.03;
  const r: Array<[number, number]> = [[z0 + c, y0], [z1 - c, y0], [z1, y0 + c], [z1, y1 - c], [z1 - c, y1], [z0 + c, y1], [z0, y1 - c], [z0, y0 + c]];
  return s > 0 ? r : r.map((_, i): [number, number] => { const q = r[7 - i]!; return [-q[0], q[1]]; });
}

// ---------------------------------------------------------------------------
// the snowplough and the coupler

/** The plough's plan: d of its foot by z. */
const BLADE: Pt[] = [[0, -0.2], [0.4, -0.165], [0.75, -0.05], [1.0, 0.075], [1.235, 0.215]];
/** Its hollow face: heights as shares from the foot to the edge, how far back it lies there. */
const HOLLOW: ReadonlyArray<Pt> = [[0, 0], [0.18, 0.07], [0.45, 0.14], [0.75, 0.16], [1, 0.125]];
const EDGE: Pt[] = [[0, 0.53], [0.4, 0.53], [0.62, 0.6], [0.75, 0.7], [1.235, 0.7]];
const PLOUGH_FOOT = 0.245;

function plough(m: MeshBuilder, X: At, e: number): void {
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const zs: readonly number[] = [0, 0.4, 0.62, 0.75, 1.0, 1.235];
  const at = (z: number, k: number, back: number, s: number): Vec3 => {
    const h = HOLLOW[k]!;
    return [X(edgeAt(BLADE, z) + h[1] + back), PLOUGH_FOOT + (edgeAt(EDGE, z) - PLOUGH_FOOT) * h[0], s * z];
  };
  for (const s of [1, -1]) {
    m.scope("snowplough", () => {
      const top = HOLLOW.length - 1, z = 1.235;
      for (let i = 0; i + 1 < zs.length; i++) {
        const a = zs[i]!, b = zs[i + 1]!;
        for (let k = 0; k < top; k++) {
          quad(k === 0 ? "ploughEdge" : "plough", at(a, k, 0, s), at(b, k, 0, s), at(b, k + 1, 0, s), at(a, k + 1, 0, s), [e, 0.1, s * 0.4]);
          quad("plough", at(a, k, 0.03, s), at(b, k, 0.03, s), at(b, k + 1, 0.03, s), at(a, k + 1, 0.03, s), [-e, -0.1, -s * 0.4]);
        }
        quad("plough", at(a, top, 0, s), at(b, top, 0, s), at(b, top, 0.03, s), at(a, top, 0.03, s), [0, 1, 0]);
        quad("plough", at(a, 0, 0, s), at(b, 0, 0, s), at(b, 0, 0.03, s), at(a, 0, 0.03, s), [0, -1, 0]);
      }
      // the cheek behind the blade's outer edge, back to the frame
      const c = HOLLOW.map((_, k) => at(z, k, 0, s)), r: Vec3[] = [[X(0.42), PLOUGH_FOOT + 0.02, s * z], [X(0.75), 0.72, s * z]];
      const fan: Vec3[] = [];
      for (let k = 0; k < top; k++) fan.push(c[k]!, c[k + 1]!, r[0]!);
      fan.push(c[top]!, r[1]!, r[0]!);
      m.facets("plough", fan, [0, 0, s]);
      const zi = s * (z - 0.03), inner = fan.map((p): Vec3 => [p[0], p[1], zi]);
      m.facets("plough", inner, [0, 0, -s]);
      quad("plough", r[0]!, r[1]!, [r[1]![0], r[1]![1], zi], [r[0]![0], r[0]![1], zi], [-e, -0.5, 0]);
      // the chequered tread along its top, a lower one toward the coupler, the arms to the frame
      m.facets("treadPlate", [at(0.75, top, 0, s), at(1.0, top, 0, s), [X(0.6), 0.715, s * 0.75], at(1.0, top, 0, s), at(1.235, top, 0, s), [X(0.6), 0.715, s * 0.75], at(1.235, top, 0, s), [X(0.75), 0.72, s * 1.235], [X(0.6), 0.715, s * 0.75]], [0, 1, 0]);
      block(m, "underGrey", Math.min(X(0.12), X(1.1)), Math.max(X(0.12), X(1.1)), 0.36, 0.62, ...side(s, 0.55, 0.72));
      block(m, "underGrey", Math.min(X(0.5), X(1.05)), Math.max(X(0.5), X(1.05)), 0.3, 0.66, ...side(s, 0.9, 1.2));
    });
  }
}

function coupler(m: MeshBuilder, X: At, e: number): void {
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  m.scope("front beam", () => {
    // the shelf under the shield with its tread, the black beam and the pocket behind the coupler
    cube("shelf", -0.13, 0.3, 0.9, 0.944, -0.62, 0.62);
    cube("treadPlate", -0.115, -0.005, 0.944, 0.956, -0.5, 0.5);
    cube("couplerDark", -0.08, 0.3, 0.72, 0.9, -0.6, 0.6);
    cube("couplerDark", 0.3, 0.45, 0.4, 0.95, -0.7, 0.7);
    cube("under", 0.44, 1.25, 0.42, 0.69, -0.95, 0.95);
    // the box of the heating line with its step, on the viewer's left
    cube("couplerDark", -0.02, 0.3, 0.64, 0.82, 0.5, 0.88);
    cube("treadPlate", -0.05, 0.12, 0.82, 0.85, 0.44, 0.92);
    m.rod("couplerSteel", at(-0.02, 0.74, 0.6), at(-0.1, 0.72, 0.6), 0.05, 8);
    cube("couplerDark", 0.0, 0.3, 0.66, 0.84, -0.86, -0.5);
  });
  m.scope("coupler", () => {
    m.rod("couplerDark", at(0.3, 0.74, 0), at(-0.3, 0.74, 0), 0.13, 10);
    // the riveted plate of the automatic coupler: a C open on the viewer's left
    const x0 = Math.min(X(-0.42), X(-0.3)), x1 = Math.max(X(-0.42), X(-0.3));
    const plate = (y0: number, y1: number, z0: number, z1: number): void => block(m, "couplerSteel", x0, x1, y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
    const wing = (y0: number, y1: number, low: boolean): void => {
      const k = 0.045, p: Pt[] = low ? [[-0.34 + k, y0], [0.335 - k, y0], [0.335, y0 + k], [0.335, y1], [-0.34, y1], [-0.34, y0 + k]] : [[-0.34, y0], [0.335, y0], [0.335, y1 - k], [0.335 - k, y1], [-0.34 + k, y1], [-0.34, y1 - k]];
      const ring = p.map((q): [number, number] => [e * q[0], q[1]]), r = e > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!);
      m.sweep("couplerSteel", "x", r, x0, r, x1);
    };
    wing(0.775, 0.915, false); wing(0.555, 0.695, true); plate(0.695, 0.775, -0.3, 0.1);
    cube("couplerDark", -0.36, -0.3, 0.695, 0.775, 0.1, 0.3);
    for (const y of [0.88, 0.59]) for (const z of [-0.29, -0.15, 0, 0.15, 0.29]) m.rod("lampRing", at(-0.419, y, z), at(-0.427, y, z), 0.014, 5);
    // the release levers beside it, a screw link hanging before the beam
    m.rod("couplerSteel", at(-0.25, 0.8, -0.42), at(-0.36, 0.56, -0.5), 0.017, 6);
    m.rod("couplerSteel", at(-0.25, 0.8, -0.36), at(-0.36, 0.56, -0.44), 0.017, 6);
    m.rod("couplerSteel", at(-0.36, 0.56, -0.41), at(-0.36, 0.56, -0.56), 0.027, 6);
    m.rod("couplerDark", at(-0.12, 0.84, 0.42), at(-0.14, 0.62, 0.42), 0.025, 6);
  });
}

/** The cab from the coupler's plate to its joint with the coach body, X the place of d behind the shield. */
export function drawAllegraNose(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => {
      for (const s of [1, -1]) {
        put(m, X, e, SKIN, s);
        // the floor under it, and the cheek of the coupler's pocket
        const z = COLUMNS[POCKET_COLUMN]!, c0 = LOWER[POCKET_COLUMN]![0]!, c1 = LOWER[POCKET_COLUMN]![1]!;
        for (let i = POCKET_COLUMN; i + 1 < COLUMNS.length; i++) {
          const p = LOWER[i]![0]!, q = LOWER[i + 1]![0]!;
          const a: Vec3 = [X(p[0]), p[1], s * p[2]], b: Vec3 = [X(q[0]), q[1], s * q[2]], t: Vec3 = [X(JOIN), BODY.B, s * z];
          m.facets("under", [a, b, t], [0, -1, 0]);
        }
        m.facets("couplerDark", [[X(c0[0]), c0[1], s * z], [X(c1[0]), c1[1], s * z], [X(0.35), c1[1], s * z], [X(c0[0]), c0[1], s * z], [X(0.35), c1[1], s * z], [X(0.35), c0[1], s * z]], [0, 0, -s]);
      }
    });
    glazing(m, X, e);
    hood(m, X, e);
    frontGear(m, X, e);
    mirrors(m, X);
    plough(m, X, e);
    coupler(m, X, e);
  });
}
