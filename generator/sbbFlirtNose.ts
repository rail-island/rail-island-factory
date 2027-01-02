// The cab of the SBB FLIRT (RABe 523, assets/sbb-flirt/SOURCES.md): measured with cameras fitted
// jointly to eight photographs of the class, most points within 3 px. Heights above the rail, d metres
// behind the bumper's front corners, z across; the glass-fibre cab ends at a joint 2.49 m behind them.
//
// The front stands upright to the windscreen's foot 2.13 m up, then bends back into the raked
// windscreen and the black dome, whose crown reaches the roof at the joint. Four curves run from the
// foot to the joint: the windscreen's edge, the outer edge of the red band beside it, the crease of the
// white corner, the quarter arch over the pointed side window. Under them the lower skin: the red
// panel between almond lamps, a seam, the white bumper arching over the buffers, the grey apron.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The coach body: half width, hem, the white's foot over the grey, the side's top edge; the white slope over it ends at `red`, the red band at `edge`, and the dark roof rises through `deck`. */
export const BODY = { W: 1.44, B: 0.5, grey: 0.985, S: 3.32, red: [3.799, 1.214] as Pt, edge: [3.957, 1.115] as Pt, deck: [[4.055, 0.96], [4.105, 0.765], [4.14, 0]] as Pt[] } as const;
/** The cab's joint with the coach body. */
export const JOIN = 2.49;
/** The coupler's face ahead of the bumper's corners. */
export const REACH = 0.45;
/** The unit of photo-flirt-523-021.jpg and the name on its side. */
export const NUMBER = "523 021";
const NAME = "La Veveyse";
type At = (d: number) => number;

/** Another railway's paint on the same cab (the SNTF FLIRT's, sntfFlirt.ts); without it the cab is SBB's. */
export interface FlirtNoseStyle {
  /** The paint under the seam, and the seam's height. */
  foot: string;
  seam: number;
  /** The stripe over the side window, its upper and lower edge at each of the pillar's stations, as places among the corner's columns (0 the windscreen's edge, 3 the window's arch). */
  stripe: { mat: string; edges: ReadonlyArray<readonly [number, number]> };
  /** The panel under the windscreen, the crown over it. */
  panel: string;
  crown: string;
  /** The number on that panel: its text, colour, foot, height, width of a figure, gap and stroke. */
  number: { text: string; mat: string; y: number; h: number; w: number; gap: number; stroke: number };
}

// ---------------------------------------------------------------------------
// tables

/** The plan at the seam over the bumper and at the lamps' upper edge, d by z. */
const PLAN: Pt[] = [[0, 0], [0.23, 0.008], [0.4, 0.035], [0.54, 0.075], [0.7, 0.15], [0.85, 0.235], [0.96, 0.325], [1.065, 0.44], [1.16, 0.57], [1.22, 0.72], [1.28, 0.98], [1.34, 1.42], [1.39, 1.9], [1.44, JOIN]];
const PLAN_LAMP: Pt[] = [[0, 0.06], [0.23, 0.066], [0.4, 0.083], [0.59, 0.125], [0.7, 0.175], [0.85, 0.27], [0.926, 0.335], [1.0, 0.425], [1.1, 0.53], [1.2, 0.67], [1.28, 0.88], [1.33, 1.17], [1.375, 1.6], [1.411, 2.06], [1.44, JOIN]];
const SEAM = 1.447;
/** The white's lower edge by z: over the coupler's pocket, the arch over the buffer, the coach's grey. */
const WHITE_FOOT: Pt[] = [[0, 1.322], [0.5535, 1.322], [0.56, 1.285], [0.8, 1.283], [0.89, 1.268], [0.96, 1.235], [1.02, 1.17], [1.055, 1.09], [1.08, 1.02], [1.12, BODY.grey], [1.44, BODY.grey]];

/** Station by station from the foot to the joint: the windscreen's edge, the red band's outer edge, the white corner's crease, the side window's arch. */
const PILLAR: Vec3[][] = [
  [[0.186, 2.14, 0.655], [0.19, 2.183, 0.778], [0.265, 2.135, 0.86], [0.345, 2.07, 0.926]],
  [[0.245, 2.365, 0.745], [0.278, 2.4, 0.857], [0.318, 2.315, 0.935], [0.384, 2.2, 0.99]],
  [[0.335, 2.607, 0.83], [0.385, 2.635, 0.94], [0.402, 2.5, 1.02], [0.45, 2.336, 1.06]],
  [[0.41, 2.8, 0.895], [0.5, 2.85, 1.005], [0.505, 2.7, 1.1], [0.56, 2.51, 1.15]],
  [[0.55, 3.03, 0.95], [0.63, 3.05, 1.07], [0.63, 2.86, 1.165], [0.67, 2.63, 1.205]],
  [[0.735, 3.259, 0.985], [0.8, 3.215, 1.12], [0.79, 3.0, 1.215], [0.82, 2.735, 1.25]],
  [[0.905, 3.426, 1.01], [0.97, 3.333, 1.148], [0.96, 3.08, 1.25], [0.97, 2.83, 1.29]],
  [[1.075, 3.57, 1.035], [1.15, 3.44, 1.17], [1.13, 3.15, 1.287], [1.12, 2.892, 1.322]],
  [[1.25, 3.69, 1.05], [1.35, 3.55, 1.19], [1.35, 3.215, 1.33], [1.33, 2.938, 1.349]],
  [[1.48, 3.8, 1.065], [1.56, 3.65, 1.203], [1.6, 3.262, 1.366], [1.6, 2.965, 1.376]],
  [[1.76, 3.885, 1.085], [1.82, 3.718, 1.211], [1.85, 3.295, 1.396], [1.85, 2.972, 1.397]],
  [[2.08, 3.93, 1.105], [2.1, 3.758, 1.214], [2.1, 3.312, 1.418], [2.06, 2.969, 1.411]],
  [[JOIN, BODY.edge[0], BODY.edge[1]], [JOIN, BODY.red[0], BODY.red[1]], [JOIN, BODY.S, 1.44], [JOIN, 2.969, 1.44]],
];
/** The side window's sill, y by d, and the station where the window ends. */
const WINDOW_FOOT: Pt[] = [[0.345, 2.07], [0.384, 2.045], [0.45, 2.015], [0.56, 1.975], [0.67, 1.95], [0.97, 1.92], [1.33, 1.91], [1.85, 1.907], [2.06, 1.909], [JOIN, 1.909]];
const WINDOW_END = 11;

/** The windscreen's middle, [d, y] at the pillar's stations 0 to 5. */
const MIDDLE: Pt[] = [[0.1, 2.13], [0.145, 2.385], [0.215, 2.625], [0.27, 2.815], [0.38, 3.04], [0.545, 3.262]];
/** Columns of the windscreen and the dome, by share of the half width; column RIDGE is the brow standing out beside the destination display. */
const SHARES: readonly number[] = [0, 0.35, 0.7, 0.77, 0.845, 0.93, 1];
const RIDGE = 3;
/** The windscreen's rows by the pillar's stations: glass from the second to the last but one. */
const SCREEN_ROWS: readonly number[] = [0, 0.3, 1, 2, 3, 4, 4.75, 5];
/** The dome above it at stations 6 to 12, from the middle to the brow: the ledge under the display, the display's foot and head, the brow over it, the lamp's window, the crown. */
const DOME: Vec3[][] = [
  [[0.7, 3.42, 0], [0.715, 3.425, 0.34], [0.775, 3.44, 0.665], [0.795, 3.45, 0.695]],
  [[1.03, 3.51, 0], [1.035, 3.51, 0.35], [1.085, 3.515, 0.705], [0.92, 3.585, 0.75]],
  [[1.19, 3.82, 0], [1.2, 3.82, 0.36], [1.25, 3.815, 0.725], [1.1, 3.745, 0.76]],
  [[1.17, 3.855, 0], [1.18, 3.855, 0.36], [1.23, 3.85, 0.72], [1.28, 3.845, 0.765]],
  [[1.3, 3.995, 0], [1.31, 3.99, 0.36], [1.41, 3.975, 0.7], [1.49, 3.965, 0.765]],
  [[1.8, 4.11, 0], [1.81, 4.1, 0.36], [1.95, 4.07, 0.7], [1.97, 4.055, 0.765]],
  [[JOIN, 4.14, 0], [JOIN, 4.127, 0.36], [JOIN, 4.11, 0.7], [JOIN, 4.105, 0.765]],
];

// ---------------------------------------------------------------------------
// drawing on grids

type Grid = Vec3[][];
interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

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
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, turned[k]!, turned[(k + 1) % 3]!);
      if (q.length < 3 || Math.abs(areaOf(q)) < 1e-6) continue;
      const up = q.map((p): Vec3 => {
        const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
        const a = t.p[0]!, b = t.p[1]!, c = t.p[2]!;
        // one direction for every facet, so that the pieces meet without a crack
        const z = a[2] * k0 + b[2] * k1 + c[2] * k2, u: Pt = axis === 2 ? [0.95, 0.5 * Math.min(1, z / 0.4)] : [0.4, 1];
        return [X(a[0] * k0 + b[0] * k1 + c[0] * k2 - u[0] * proud), a[1] * k0 + b[1] * k1 + c[1] * k2, s * (z + u[1] * proud)];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
    }
  }
}
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);

// ---------------------------------------------------------------------------
// the surfaces

/** The pillar's row at a station, between stations by fractions. */
const pillarAt = (k: number, j: number): Vec3 => { const i = Math.min(PILLAR.length - 2, Math.floor(k)); return mix(PILLAR[i]![j]!, PILLAR[i + 1]![j]!, k - i); };
/** The windscreen's place at share f of its half width on station k. */
function screenPoint(f: number, k: number): Vec3 {
  const i = Math.min(MIDDLE.length - 2, Math.floor(k)), t = k - i, edge = pillarAt(k, 0), a = Math.abs(f);
  const d = MIDDLE[i]![0] + (MIDDLE[i + 1]![0] - MIDDLE[i]![0]) * t, y = MIDDLE[i]![1] + (MIDDLE[i + 1]![1] - MIDDLE[i]![1]) * t;
  return [d + (edge[0] - d) * a * a, y + (edge[1] - y) * a * a, edge[2] * f];
}
const SCREEN: Grid = SCREEN_ROWS.map((k) => SHARES.map((f) => screenPoint(f, k)));
/** The dome from the windscreen's last row to the joint; its outer columns bulge between the brow and the band. */
const CROWN: Grid = [SCREEN[SCREEN.length - 1]!, ...DOME.map((row, k): Vec3[] => {
  const a = row[RIDGE]!, b = PILLAR[6 + k]![0]!, w = SHARES[RIDGE]!;
  const out: Vec3[] = row.map((p) => p);
  for (let j = RIDGE + 1; j < SHARES.length; j++) {
    const t = (SHARES[j]! - w) / (1 - w), q = mix(a, b, t), h = 4 * t * (1 - t) * 0.035;
    out.push(j === SHARES.length - 1 ? b : [q[0] - h * (k < 5 ? 1 : 0), q[1] + h, q[2]]);
  }
  return out;
})];

/** The skin's d at half width z and height y, up to the side window's sill. */
export function skinD(z: number, y: number): number {
  const t = Math.max(0, Math.min(1.4, (y - SEAM) / 0.46));
  return edgeAt(PLAN, z) * (1 - t) + edgeAt(PLAN_LAMP, z) * t;
}
/** The half width of the plan at the lamps' height where it passes d. */
const zAt = (d: number): number => edgeAt(PLAN_LAMP.map((p): Pt => [p[1], p[0]]), d);
/** The lower skin's columns: the windscreen's, the pillar's foot, the side window's stations, the joint. */
const COLUMNS: readonly number[] = [...SHARES.map((f) => f * 0.655), 0.778, 0.86, 0.926, zAt(PILLAR[1]![3]![0]), zAt(PILLAR[2]![3]![0]), 1.055, 1.08, ...PILLAR.slice(3).map((r) => zAt(r[3]![0]))];
/** The column of the side window's station k: two more stand between the second and the third, round the buffer's arch. */
const columnOf = (k: number): number => (k < 3 ? k + 9 : k + 11);
/** Under the bumper the skin is open between the corners, for the coupler. */
const POCKET = 4;
const HEM = 0.57, APRON = 0.82;
/** The side window's sill over a column, straight between the window's stations. */
function sillAt(z: number): Vec3 {
  const foot = (k: number): Vec3 => { const d = PILLAR[k]![3]![0], y = edgeAt(WINDOW_FOOT, d), w = zAt(d); return [skinD(w, y), y, w]; };
  let k = 1;
  while (k + 2 < PILLAR.length && foot(k + 1)[2] < z - 1e-9) k++;
  const a = foot(k), b = foot(k + 1);
  return mix(a, b, Math.max(0, (z - a[2]) / (b[2] - a[2])));
}
/** Its columns from the hem's turned edge up: hem, apron, the white's foot, the seam, the lamps, the windscreen's foot or the side window's sill. */
const lowerGrid = (seam: number): Grid => COLUMNS.map((z, i): Vec3[] => {
  const at = (y: number, back = 0): Vec3 => [skinD(z, y) + back, y, z];
  const top: Vec3 = i < SHARES.length ? SCREEN[0]![i]! : i < 10 ? PILLAR[0]![i - 6]! : sillAt(z);
  const last = i === COLUMNS.length - 1, hem = last ? BODY.B : HEM - 0.07 * Math.max(0, (z - 1.2) / 0.24);
  return [at(hem - (last ? 0 : 0.05), last ? 0 : 0.1), at(hem), at(APRON), at(edgeAt(WHITE_FOOT, z)), at(seam), at(1.66), at(Math.min(1.9, top[1] - 0.001)), top];
});
const LOWER: Grid = lowerGrid(SEAM);
/** The recess behind the buffers takes the apron's upper cells between these columns. */
const RECESS_END = 14;
const LOWER_SKIN: readonly Tri[] = cells(LOWER, 1, (i, j) => (i < POCKET && j < 3 ? "" : j === 2 && i < RECESS_END ? "" : j < 3 ? "grey" : (i < 4 && j >= 5) || (i < 6 && j === 6) ? "red" : "white"));
/** Another railway's lower skin: one paint up to the seam, white over it, the panel's cells under the windscreen in the panel's own. */
const styledSkin = (own: FlirtNoseStyle): readonly Tri[] => cells(lowerGrid(own.seam), 1, (i, j) => (i < POCKET && j < 3 ? "" : j === 2 && i < RECESS_END ? "" : j < 4 ? own.foot : (i < 4 && j >= 5) || (i < 6 && j === 6) ? own.panel : "white"));
/** The white cells, which the red panel's slanting edges are laid over. */
const WHITE_SKIN: readonly Tri[] = LOWER_SKIN.filter((t) => t.mat === "white");
const PILLAR_SKIN: readonly Tri[] = cells(PILLAR, -1, (_k, j) => (j === 0 ? "red" : "white"));
const WHITE_PILLAR: readonly Tri[] = cells(PILLAR, -1, () => "white");
/** Under the side window's arch: its edge, a rim, the glass down to the sill's rim, the sill. */
const SIDE: Grid = PILLAR.map((row, k): Vec3[] => {
  const o = row[3]!, foot = LOWER[columnOf(k)]![7]!, rim = Math.min(0.055, (o[1] - foot[1]) / 3), h = o[1] - foot[1];
  const f = (y: number): Vec3 => { const t = h < 1e-6 ? 0 : (y - foot[1]) / h; return [o[0], y, foot[2] + (o[2] - foot[2]) * t]; };
  return [o, f(o[1] - rim), f(foot[1] + rim), foot];
});
const SIDE_SKIN: readonly Tri[] = cells(SIDE, -1, (k, j) => (k >= WINDOW_END ? "white" : j === 1 && k >= 1 && k < 10 ? "cabGlass" : "maskBlack"));

// ---------------------------------------------------------------------------
// what is laid on them

function glazing(m: MeshBuilder, X: At, e: number, own?: FlirtNoseStyle): void {
  for (const s of [1, -1]) {
    m.scope("windscreen", () => put(m, X, e, cells(SCREEN, -1, (k, j) => (k >= 1 && k < 6 && j < 5 ? "screenGlass" : "maskBlack")), s));
    m.scope("dome", () => put(m, X, e, cells(CROWN, -1, (k, j) => (own ? (k === 2 && j < RIDGE ? "display" : k === 4 && j < 2 ? "display" : own.crown) : k === 2 && j < 2 ? "display" : k >= 5 || j >= RIDGE ? "roofDark" : "maskBlack")), s));
    m.scope("pillar", () => {
      if (!own) return put(m, X, e, PILLAR_SKIN, s);
      put(m, X, e, WHITE_PILLAR, s);
      const polys: Pt[][] = [], at = (k: number, u: number): Pt => { const j = Math.min(2, Math.floor(u)), p = mix(PILLAR[k]![j]!, PILLAR[k]![j + 1]!, u - j); return [p[0], p[1]]; };
      for (let k = 0; k + 1 < PILLAR.length; k++) {
        const a = own.stripe.edges[k]!, b = own.stripe.edges[k + 1]!, p = at(k, a[1]), q = at(k + 1, b[1]), t = at(k + 1, b[0]), o = at(k, a[0]);
        for (const c of [[p, q, t], [p, t, o]]) polys.push(areaOf(c) > 0 ? c : [c[0]!, c[2]!, c[1]!]);
      }
      lay(m, X, e, s, WHITE_PILLAR, 0, own.stripe.mat, polys, 0.004);
    });
    m.scope("cab side window", () => {
      put(m, X, e, SIDE_SKIN, s);
      const on = (mat: string, poly: Pt[], proud: number): void => lay(m, X, e, s, SIDE_SKIN, 0, mat, [poly], proud);
      // white corners round the window's square rear end, the pillar, the opening pane behind it
      for (const c of [[2.969, 1], [1.909, -1]]) on("white", [[1.96, c[0]! + 0.004 * c[1]!], [2.005, c[0]! - 0.015 * c[1]!], [2.045, c[0]! - 0.05 * c[1]!], [2.064, c[0]! - 0.1 * c[1]!], [2.064, c[0]! + 0.004 * c[1]!]], 0.004);
      on("frameBlack", [[1.5, 1.93], [1.62, 1.93], [1.62, 2.94], [1.5, 2.93]], 0.006);
      on("frameBlack", [[1.62, 2.51], [2.0, 2.51], [2.0, 2.555], [1.62, 2.555]], 0.006);
      on("frameBlack", [[1.97, 1.97], [2.02, 1.99], [2.02, 2.89], [1.97, 2.91]], 0.006);
    });
  }
  /** A place on a grid seen from ahead: half width z toward the viewer's left, row k by fractions. */
  const place = (g: Grid, z: number, k: number, proud: number): Vec3 => {
    const i = Math.min(g.length - 2, Math.floor(k)), a = Math.abs(z), t = k - i;
    const row = (r: number): Vec3 => { const q = g[r]!; let j = 0; while (j + 2 < q.length && q[j + 1]![2] < a) j++; return mix(q[j]!, q[j + 1]!, (a - q[j]![2]) / (q[j + 1]![2] - q[j]![2])); };
    const p = mix(row(i), row(i + 1), t), u = minus(row(i + 1), row(i)), l = Math.hypot(u[0], u[1]);
    return [X(p[0] - (proud * u[1]) / l), p[1] + (proud * u[0]) / l, e * z];
  };
  if (!own) m.scope("destination", () => {
    // the dark display between the brows, its lit line's number and destination
    const flat = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((t): Vec3 => place(CROWN, -t[0], 2 + t[1], proud)), [e, 0.5, 0]);
    flat("displayLit", [[-0.5, 0.3], [-0.36, 0.3], [-0.36, 0.78], [-0.5, 0.3], [-0.36, 0.78], [-0.5, 0.78], [-0.36, 0.3], [-0.14, 0.3], [-0.14, 0.78], [-0.36, 0.3], [-0.14, 0.78], [-0.36, 0.78]], 0.006);
    const word = (text: string, u: number, mat: string, proud: number): void => flat(mat, strokeText(text, u, 0.36, 0.36, 0.062, 0.024, false, 0.018).map((t): Pt => [t[0], t[1]]), proud);
    word("S2", -0.4, "display", 0.01);
    word("Aigle", 0.06, "displayLit", 0.006);
  });
  m.scope("upper head lamp", () => {
    const quad = (z0: number, z1: number, k0: number, k1: number, mat: string, proud: number): void => { const a = place(CROWN, z0, k0, proud), b = place(CROWN, z1, k0, proud), c = place(CROWN, z1, k1, proud), d = place(CROWN, z0, k1, proud); m.facets(mat, [a, b, c, a, c, d], [e, 1, 0]); };
    quad(0.34, 0, 4.06, 4.96, "lampPod", 0.005); quad(0, -0.34, 4.06, 4.96, "lampPod", 0.005);
    const pts: Vec3[] = [], N = 12;
    for (let i = 1; i + 1 < N; i++) for (const k of [0, i, i + 1]) pts.push(place(CROWN, 0.08 * Math.cos((k / N) * 2 * Math.PI), 4.5 + 0.38 * Math.sin((k / N) * 2 * Math.PI), 0.01));
    m.facets("lampHead", pts, [e, 1, 0]);
  });
  m.scope("wiper", () => {
    // the arm's foot on the red panel, its two rods up to the upright blade at the viewer's left
    const foot: Vec3 = [X(0.03), 2.03, 0], joint = place(SCREEN, 0.56, 2.9, 0.05);
    m.rod("wiper", [X(0.1), 2.03, 0], [X(0.0), 2.03, 0], 0.045, 8);
    m.rod("wiper", foot, joint, 0.016, 4);
    m.rod("wiper", [foot[0], foot[1] + 0.03, foot[2] + e * 0.07], place(SCREEN, 0.57, 2.65, 0.05), 0.012, 4);
    m.rod("wiper", place(SCREEN, 0.56, 1.3, 0.035), joint, 0.018, 4);
    m.rod("wiper", joint, place(SCREEN, 0.6, 5.2, 0.035), 0.018, 4);
  });
}

/** The red panel, the almond lamps, the number and the name. */
function paint(m: MeshBuilder, X: At, e: number, own?: FlirtNoseStyle): void {
  const skin = own ? styledSkin(own) : LOWER_SKIN, white = own ? skin.filter((t) => t.mat === "white" || t.mat === own.panel) : WHITE_SKIN;
  for (const s of [1, -1]) {
    const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, skin, 2, mat, polys, proud);
    const flank = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, skin, 0, mat, polys, proud);
    m.scope("red panel", () => lay(m, X, e, s, white, 2, own ? own.panel : "red", [[[0, 1.612], [0.25, 1.614], [0.478, 1.63], [0.59, 1.917], [0, 1.917]], [[0, 1.917], [0.59, 1.917], [0.683, 1.929], [0, 1.929]], [[0, 1.929], [0.683, 1.929], [0.778, 2.183], [0.655, 2.2], [0, 2.2]]], 0.004));
    m.scope(s > 0 ? "lamp right" : "lamp left", () => {
      front("lampPod", [[[0.478, 1.628], [0.63, 1.64], [0.76, 1.665], [0.93, 1.718], [1.015, 1.76], [1.043, 1.788], [1.02, 1.83], [0.96, 1.872], [0.88, 1.9], [0.75, 1.917], [0.59, 1.918]]], 0.008);
      front("lampRing", [disc(0.672, 1.783, 0.105, 0.112, 14)], 0.012);
      front("lampHead", [disc(0.672, 1.783, 0.086, 0.092, 14)], 0.016);
      front("lampRing", [disc(0.87, 1.79, 0.052, 0.062, 10)], 0.012);
      front("lampRed", [disc(0.87, 1.79, 0.04, 0.048, 10)], 0.016);
    });
    m.scope("cab marks", () => {
      // the unit's name under the window, the door's round lock, the socket's lid under the seam, the jacking marks
      const at = (d: number, y: number) => (t: Pt): Pt => [d - s * e * (t[0] + t[1] * 0.2), y + t[1]];
      if (!own) {
        const w = strokeWidth(NAME, 0.044, 0.014);
        flank("lettering", threes(strokeText(NAME, -w / 2, 0, 0.115, 0.044, 0.014, false, 0.016).map((t): Pt => [t[0], t[1]])).map((t) => t.map(at(1.75, 1.7))), 0.005);
      }
      flank("seamDark", [disc(2.3, 1.62, 0.052, 0.09, 12)], 0.004);
      flank("lockPale", [disc(2.3, 1.62, 0.044, 0.08, 12)], 0.007);
      flank("seamDark", [[[2.285, 1.575], [2.315, 1.575], [2.315, 1.665], [2.285, 1.665]]], 0.01);
      flank("seamDark", [[[1.86, 1.2], [1.94, 1.2], [1.94, 1.31], [1.86, 1.31]]], 0.004);
      flank("white", [[[1.875, 1.215], [1.925, 1.215], [1.925, 1.295], [1.875, 1.295]]], 0.007);
      for (const d of [1.72, 1.9]) flank("slotDark", [[[d - 0.035, 0.85], [d + 0.035, 0.85], [d + 0.035, 0.95], [d - 0.035, 0.95]]], 0.004);
    });
    m.scope("front number", () => {
      // seen from ahead its left half is the +Z side of a car facing +X
      const k = s * e, n = own?.number;
      if (n) {
        const w = strokeWidth(n.text, n.w, n.gap);
        front(n.mat, threes(strokeText(n.text, -w / 2, n.y, n.h, n.w, n.gap, false, n.stroke).map((t): Pt => [-k * (t[0] + (t[1] - n.y - n.h / 2) * 0.16), t[1]])), 0.008);
        return;
      }
      const w = strokeWidth(NUMBER, 0.038, 0.014);
      const tris = threes(strokeText(NUMBER, -w / 2, 1.735, 0.075, 0.038, 0.014, false, 0.0125).map((t): Pt => [t[0], t[1]]));
      front("lettering", tris.map((t) => t.map((q): Pt => [-k * (q[0] - 0.02), q[1]])), 0.008);
    });
  }
}

/** The dark joints: the seam over the bumper, the bumper's middle flap. */
function seams(m: MeshBuilder, X: At, own?: FlirtNoseStyle): void {
  const grid = own ? lowerGrid(own.seam) : LOWER;
  m.scope("seams", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < grid.length; i++) { const a = grid[i]![4]!, b = grid[i + 1]![4]!; m.rod("seamDark", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], 0.009, 4); }
      const a = grid[POCKET]![3]!, b = grid[POCKET]![4]!;
      m.rod("seamDark", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], 0.008, 4);
    }
  });
}

/** The marker's white pod over each side window, the mirror hanging from its bent arm. */
function mirrors(m: MeshBuilder, X: At): void {
  for (const s of [1, -1]) m.scope("mirror", () => {
    const pod: ReadonlyArray<readonly [number, number, number]> = [[1.17, 0.06, 0.04], [1.27, 0.125, 0.07], [1.37, 0.13, 0.072], [1.44, 0.085, 0.045]];
    const ring = (a: number, b: number): Array<[number, number]> => ngon(12, 1, 0, 0, 0).map((p): [number, number] => [X(0.82) + p[0] * a, 2.95 + p[1] * b]);
    for (let i = 0; i + 1 < pod.length; i++) {
      const a = pod[i]!, b = pod[i + 1]!, ra = ring(a[1], a[2]), rb = ring(b[1], b[2]);
      if (s > 0) m.sweep("white", "z", ra, a[0], rb, b[0]); else m.sweep("white", "z", rb, -b[0], ra, -a[0]);
    }
    const arm: Vec3[] = [[0.82, 2.9, 1.39], [0.82, 2.78, 1.42], [0.86, 2.73, 1.445], [1.0, 2.71, 1.45], [1.02, 2.6, 1.445]];
    for (let i = 0; i + 1 < arm.length; i++) { const a = arm[i]!, b = arm[i + 1]!; m.rod("rail", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], 0.014, 6); }
    const x0 = Math.min(X(0.96), X(1.06)), x1 = Math.max(X(0.96), X(1.06)), r = housing(s);
    m.sweep("mirrorBlack", "x", r, x0, r, x1);
    const back = Math.sign(X(1) - X(0)), xb = X(1.064);
    m.facets("mirrorFace", [[xb, 2.36, s * 1.37], [xb, 2.36, s * 1.515], [xb, 2.66, s * 1.515], [xb, 2.36, s * 1.37], [xb, 2.66, s * 1.515], [xb, 2.66, s * 1.37]], [back, 0, 0]);
  });
}
function housing(s: number): Array<[number, number]> {
  const z0 = 1.345, z1 = 1.54, y0 = 2.33, y1 = 2.69, c = 0.04;
  const r: Array<[number, number]> = [[z0 + c, y0], [z1 - c, y0], [z1, y0 + c], [z1, y1 - c], [z1 - c, y1], [z0 + c, y1], [z0, y1 - c], [z0, y0 + c]];
  return s > 0 ? r : r.map((_, i): [number, number] => { const q = r[7 - i]!; return [-q[0], q[1]]; });
}

// ---------------------------------------------------------------------------
// under the bumper: the recesses with the buffers, the coupler's pocket, the snowplough

/** The plough's foot, d by z. */
const BLADE: Pt[] = [[0, 0.42], [0.45, 0.48], [0.8, 0.65], [1.05, 1.0], [1.2, 1.3]];
const PLOUGH_Y: Pt = [0.3, 0.55];

function frontGear(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const zp = COLUMNS[POCKET]!;
  for (const s of [1, -1]) {
    m.scope("buffer", () => {
      // the arch's soffit and the sloping wall behind it, back to the apron's face under the buffer
      const wall: Grid = [], soffit: Grid = [];
      for (let i = POCKET; i <= RECESS_END; i++) {
        const foot = LOWER[i]![2]!, top = LOWER[i]![3]!, k = Math.max(0, Math.min(1, (top[1] - 1.02) / 0.06)), back: Vec3 = [top[0] + 0.3 * k, top[1], top[2]];
        wall.push([foot, back]); soffit.push([back, top]);
      }
      put(m, X, e, cells(wall, 1, () => "recess"), s);
      put(m, X, e, cells(soffit, 1, () => "seamDark"), s);
      const z = s * 0.905, y = 1.095;
      m.rod("bufferDark", [X(0.6), y, z], [X(0.05), y, z], 0.125, 14);
      m.rod("bufferPale", [X(0.05), y, z], [X(-0.17), y, z], 0.1, 14);
      // the square plate, its corners rounded
      const r: Array<[number, number]> = [], w = 0.153, h = 0.153, c = 0.03;
      for (const q of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= 2; i++) { const a = ((q[2]! + 45 * i) * Math.PI) / 180; r.push([z + q[0]! * (w - c) + c * Math.cos(a), y + q[1]! * (h - c) + c * Math.sin(a)]); }
      m.sweep("bufferPlate", "x", r, Math.min(X(-0.17), X(-0.205)), r, Math.max(X(-0.17), X(-0.205)));
    });
    // the pocket's cheek, its foot turned under the apron
    m.scope("pocket", () => {
      const c = LOWER[POCKET]!, cheek: Vec3[] = [];
      const p = (d: number, y: number): Vec3 => [X(d), y, s * zp];
      const ring: Vec3[] = [p(c[1]![0], c[1]![1]), p(c[2]![0], c[2]![1]), p(c[3]![0], c[3]![1]), p(0.75, 1.322), p(0.75, c[1]![1])];
      for (let i = 1; i + 1 < ring.length; i++) cheek.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets("couplerDark", cheek, [0, 0, -s]);
      // its outer face, seen in the buffer's recess
      m.facets("couplerDark", cheek.map((q): Vec3 => [q[0], q[1], q[2] + s * 0.012]), [0, 0, s]);
    });
    m.scope("cab floor", () => {
      const fan: Vec3[] = [];
      for (let i = POCKET; i + 1 < LOWER.length; i++) { const a = LOWER[i]![0]!, b = LOWER[i + 1]![0]!; fan.push([X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(JOIN), BODY.B, s * zp]); }
      // the strip behind the coupler's pocket
      const y = LOWER[POCKET]![0]![1], p0: Vec3 = [X(0.8), y, 0], p1: Vec3 = [X(0.8), y, s * zp], p2: Vec3 = [X(JOIN), BODY.B, s * zp], p3: Vec3 = [X(JOIN), BODY.B, 0];
      fan.push(p0, p1, p2, p0, p2, p3);
      m.facets("under", fan, [0, -1, 0]);
    });
    m.scope("snowplough", () => {
      const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
      const at = (i: number, k: number, back: number): Vec3 => { const q = BLADE[i]!; return [X(q[1] + 0.12 * k * k + back), PLOUGH_Y[0] + (PLOUGH_Y[1] - PLOUGH_Y[0]) * k, s * q[0]]; };
      for (let i = 0; i + 1 < BLADE.length; i++) {
        for (const k of [[0, 0.12], [0.12, 0.55], [0.55, 1]]) quad(k[0] === 0 ? "ploughEdge" : "plough", at(i, k[0]!, 0), at(i + 1, k[0]!, 0), at(i + 1, k[1]!, 0), at(i, k[1]!, 0), [e, 0.1, s * 0.8]);
        quad("plough", at(i, 0, 0.03), at(i + 1, 0, 0.03), at(i + 1, 1, 0.03), at(i, 1, 0.03), [-e, -0.1, -s * 0.8]);
        quad("plough", at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, 0.03), at(i, 0, 0.03), [0, -1, 0]);
      }
      // its cheek slanting back up to the frame
      const z = side(s, 1.19, 1.22), poly: Array<[number, number]> = [[X(1.31), 0.28], [X(1.95), 0.48], [X(1.95), 0.56], [X(1.4), 0.56]];
      const r = e < 0 ? poly : [poly[3]!, poly[2]!, poly[1]!, poly[0]!];
      m.sweep("plough", "z", r, z[0], r, z[1]);
      cube("underGrey", 0.62, 1.9, 0.33, 0.52, s * 0.5, s * 0.68);
    });
  }
  // the bulkhead between the cab and the motor bogie's well
  m.scope("bulkhead", () => cube("under", JOIN - 0.03, JOIN - 0.01, BODY.B + 0.01, 2.1, -1.41, 1.41));
  m.scope("pocket", () => {
    // the pocket's ceiling runs out to the white's foot
    for (const s of [1, -1]) for (let i = 0; i < POCKET; i++) {
      const a = LOWER[i]![3]!, b = LOWER[i + 1]![3]!, a0: Vec3 = [X(a[0]), a[1], s * a[2]], b0: Vec3 = [X(b[0]), b[1], s * b[2]], a1: Vec3 = [X(0.12), 1.322, s * a[2]], b1: Vec3 = [X(0.12), 1.322, s * b[2]];
      m.facets("couplerDark", [a0, b0, b1, a0, b1, a1], [0, -1, 0]);
    }
    cube("couplerDark", 0.75, 0.85, 0.5, 1.4, -zp, zp);
    cube("couplerDark", 0.12, 0.75, 1.322, 1.36, -zp, zp);
    cube("couplerDark", 0.12, 0.8, 0.5, 0.56, -zp, zp);
  });
  m.scope("coupler", () => coupler(m, X, e));
}

/** The automatic coupler: its shank, the head with cone and cup, the electric contacts' lid over it, hoses and cocks. */
function coupler(m: MeshBuilder, X: At, e: number): void {
  // z toward the viewer's left
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  const y = 1.0;
  m.rod("couplerSteel", at(0.76, y, 0), at(-0.12, y, 0), 0.1, 10);
  m.rod("couplerDark", at(0.45, y, 0), at(0.2, y, 0), 0.16, 10);
  cube("couplerSteel", -0.38, -0.1, 0.86, 1.13, -0.22, 0.2);
  cube("couplerDark", -REACH, -0.38, 0.88, 1.11, -0.27, 0.24);
  m.rod("lampRing", at(-REACH - 0.002, 1.045, 0.1), at(-REACH - 0.012, 1.045, 0.1), 0.055, 10);
  m.rod("slotDark", at(-REACH - 0.004, 0.96, -0.1), at(-REACH - 0.014, 0.96, -0.1), 0.06, 10);
  // the contacts' lid leaning over the head
  cube("couplerSteel", -0.36, -0.05, 1.15, 1.22, -0.26, 0.17);
  cube("bufferPale", -0.4, -0.36, 1.13, 1.23, -0.24, 0.15);
  cube("plugYellow", -0.3, -0.2, 1.13, 1.26, 0.2, 0.25);
  cube("cockBlue", -0.28, -0.18, 1.06, 1.13, 0.25, 0.31);
  m.rod("rail", at(-0.25, 0.84, 0.2), at(-0.3, 0.6, 0.33), 0.018, 6);
  const hoses: ReadonlyArray<readonly [number, number]> = [[0.33, 0.62], [0.4, 0.68], [-0.33, 0.66]];
  for (const h of hoses) {
    const run: Vec3[] = [at(0.4, 0.95, h[0]), at(0.05, 0.86, h[0]), at(-0.1, h[1], h[0] * 0.92), at(-0.02, h[1] - 0.06, h[0] * 0.6), at(0.2, h[1], h[0] * 0.4)];
    for (let j = 0; j + 1 < run.length; j++) m.rod("rubber", run[j]!, run[j + 1]!, 0.022, 6);
  }
}

/** The cab from the coupler's face to its joint with the coach body, X the place of d behind the bumper's corners. */
export function drawFlirtNose(m: MeshBuilder, X: At, own?: FlirtNoseStyle): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => { for (const s of [1, -1]) put(m, X, e, own ? styledSkin(own) : LOWER_SKIN, s); });
    paint(m, X, e, own);
    glazing(m, X, e, own);
    seams(m, X, own);
    mirrors(m, X);
    frontGear(m, X, e);
  });
}
