// The cab of the Skoda RegioPanter and InterPanter (CD 640, 650, 660; the same on all three), measured
// with cameras fitted jointly to nine photographs of the classes (assets/cd-640, cd-650, cd-660; 1 to 3
// px): heights above the rail, d metres behind the white wings' inner feet, z across. The cab is a module
// of its own ending at a seam 2.335 m back.
//
// Two broad white wings carry the face. Each stands on the grey band 1.18 m up, bends round into the
// side in one smooth curve, leans back with the windscreen and rolls over beside the roof at 3.92 m,
// its rear edge the cab side window's slanting front. Between them a column of almost one width: the
// light-blue panel, the black-edged windscreen, the navy hood with the upper lamp, the navy roof. Under
// them the grey band, the navy apron, the ribbed black blocks beside the coupler, the yellow plough.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { CD_EMBLEM, CD_EMBLEM_ASPECT, triangulate } from "./cdLogo.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/** The cab's seam with the coach body. */
export const JOIN = 2.335;
/** The coupling plane ahead of the wings' feet. */
export const REACH = 0.35;
/**
 * The coach's side: half width, hem, the navy skirt's top, the grey band's, the navy line's, the blue's, the
 * grey gutter's; then the white slope to `eave`, where the roof's equipment deck begins.
 */
export const SIDE = { W: 1.41, B: 0.5, skirt: 0.9, grey: 1.174, navy: 1.32, blue: 3.08, gutter: 3.19, eave: [3.53, 1.22] as Pt } as const;
/** Where the white slope behind the cab, sinking from the wings' crest, meets the eave. */
export const FAIRING_END = 4.43;
type At = (d: number) => number;

// ---------------------------------------------------------------------------
// tables

/**
 * The wing, station by station from its foot over the crest to the seam: the column's edge, the proud crest
 * beside it, three lines round the corner, the rear edge along the blue side and the cab window.
 */
const WING: Vec3[][] = [
  [[0.0, 1.18, 0.58], [-0.055, 1.18, 0.66], [-0.045, 1.18, 0.76], [0.025, 1.18, 0.9], [0.13, 1.18, 1.04], [0.3, 1.183, 1.19], [0.51, 1.186, 1.3]],
  [[0.045, 1.55, 0.598], [-0.025, 1.55, 0.68], [-0.012, 1.55, 0.78], [0.055, 1.55, 0.9], [0.155, 1.55, 1.03], [0.34, 1.55, 1.19], [0.638, 1.55, 1.33]],
  [[0.13, 1.89, 0.63], [0.035, 1.89, 0.705], [0.045, 1.89, 0.8], [0.1, 1.89, 0.9], [0.205, 1.89, 1.03], [0.41, 1.89, 1.2], [0.757, 1.89, 1.357]],
  [[0.2, 2.18, 0.654], [0.095, 2.18, 0.727], [0.105, 2.18, 0.82], [0.16, 2.18, 0.92], [0.27, 2.18, 1.05], [0.5, 2.18, 1.215], [0.858, 2.18, 1.376]],
  [[0.315, 2.46, 0.676], [0.18, 2.46, 0.747], [0.19, 2.46, 0.84], [0.25, 2.46, 0.94], [0.365, 2.46, 1.065], [0.6, 2.46, 1.225], [0.965, 2.46, 1.387]],
  [[0.43, 2.73, 0.698], [0.275, 2.73, 0.77], [0.29, 2.73, 0.86], [0.345, 2.73, 0.955], [0.47, 2.73, 1.08], [0.71, 2.73, 1.235], [1.08, 2.73, 1.393]],
  [[0.56, 2.99, 0.718], [0.385, 2.99, 0.79], [0.4, 2.99, 0.88], [0.46, 2.99, 0.975], [0.59, 2.985, 1.1], [0.84, 2.97, 1.25], [1.215, 2.965, 1.398]],
  [[0.67, 3.22, 0.734], [0.51, 3.24, 0.808], [0.53, 3.24, 0.9], [0.595, 3.225, 1.0], [0.735, 3.19, 1.12], [1.0, 3.13, 1.265], [1.355, 3.09, 1.402]],
  [[0.78, 3.43, 0.75], [0.655, 3.47, 0.828], [0.68, 3.465, 0.925], [0.755, 3.43, 1.025], [0.905, 3.365, 1.14], [1.185, 3.24, 1.29], [1.53, 3.12, 1.406]],
  [[0.99, 3.67, 0.778], [0.87, 3.71, 0.85], [0.9, 3.695, 0.95], [0.985, 3.63, 1.05], [1.14, 3.51, 1.165], [1.4, 3.31, 1.31], [1.72, 3.125, 1.408]],
  [[1.24, 3.83, 0.812], [1.17, 3.88, 0.88], [1.19, 3.85, 0.975], [1.265, 3.755, 1.08], [1.41, 3.58, 1.195], [1.62, 3.35, 1.325], [1.9, 3.128, 1.409]],
  [[1.56, 3.88, 0.86], [1.55, 3.92, 0.91], [1.56, 3.875, 1.0], [1.61, 3.755, 1.11], [1.71, 3.56, 1.215], [1.88, 3.35, 1.325], [2.08, 3.13, 1.41]],
  [[JOIN, 3.81, 0.97], [JOIN, 3.825, 1.0], [JOIN, 3.75, 1.06], [JOIN, 3.65, 1.135], [JOIN, 3.53, 1.22], [JOIN, 3.35, 1.32], [JOIN, 3.13, 1.41]],
];
/** The station where the windscreen's black foot stands on the blue panel, the hood's lower edge, the hood's joint over the lamp. */
const FOOT = 3, HOOD = 8, CREST = 10;
/** How far the column's middle stands ahead of its edges, and above them on the roof. */
const BOW = 0.06, CROWN: Pt[] = [[0.78, 0], [0.99, 0.02], [1.24, 0.06], [1.56, 0.08], [JOIN, 0.17]];
/** The blue panel's foot over the coupler's recess. */
const PANEL = 1.44;
/** The grey band and the navy apron under the wings, the plan [z, d]. */
const BAND_PLAN: Pt[] = [[1.035, 0.09], [1.12, 0.16], [1.21, 0.29], [1.3, 0.5], [1.36, 0.8], [1.395, 1.2], [SIDE.W, 1.66], [SIDE.W, JOIN]];
/** The apron's lower edge by d: level behind the plough, then cut away over the motor bogie. */
const APRON: Pt[] = [[0.09, 0.46], [0.72, 0.46], [0.8, 0.5], [1.66, 0.86], [1.8, 0.897], [JOIN, 0.897]];

// ---------------------------------------------------------------------------
// drawing on grids

type Grid = Vec3[][];
export interface Tri { mat: string; p: Vec3[]; n: Vec3 }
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
/** Convex polygons (counter-clockwise or not) laid `proud` on a skin's triangles on side s, cut along its folds: [z, y] seen from ahead (`axis` 2) or [d, y] seen from the side (`axis` 0). */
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
        const z = a[2] * k0 + b[2] * k1 + c[2] * k2, u: Pt = axis === 2 ? [0.95, 0.4 * Math.min(1, z / 0.4)] : [0.25, 1];
        return [X(a[0] * k0 + b[0] * k1 + c[0] * k2 - u[0] * proud), a[1] * k0 + b[1] * k1 + c[1] * k2, s * (z + u[1] * proud)];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
    }
  }
}
const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + r * Math.cos((i / n) * 2 * Math.PI), v + r * Math.sin((i / n) * 2 * Math.PI)]);
/** A line's bar between two points, w wide. */
const bar = (a: Pt, b: Pt, w: number): Pt[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * (w / 2), v = ((b[0] - a[0]) / l) * (w / 2); return [[a[0] - u, a[1] - v], [b[0] - u, b[1] - v], [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]]; };
/** The CD emblem's triangles, h tall, centred on 0 across and standing on 0. */
export function emblem(h: number): Pt[] {
  const out: Pt[] = [];
  for (const band of CD_EMBLEM) for (const i of triangulate(band)) out.push([(band[i]![0] - CD_EMBLEM_ASPECT / 2) * h, band[i]![1] * h]);
  return out;
}

// ---------------------------------------------------------------------------
// the surfaces

/** The column's edge at a station, between stations by fractions. */
function edgePoint(k: number): Vec3 { const i = Math.min(WING.length - 2, Math.floor(k)); return mix(WING[i]![0]!, WING[i + 1]![0]!, k - i); }
/** The column between the wings at share f of its half width on station k. */
function columnPoint(f: number, k: number): Vec3 {
  const p = edgePoint(k), g = 1 - f * f, roof = Math.max(0, Math.min(1, (k - HOOD) / 3));
  return [p[0] - BOW * g * (1 - roof), p[1] + edgeAt(CROWN, p[0]) * g, p[2] * f];
}
/** The station of a height on the column's edge. */
function stationOf(y: number): number {
  let k = 0;
  while (k + 2 < WING.length && WING[k + 1]![0]![1] < y) k++;
  const a = WING[k]![0]![1], b = WING[k + 1]![0]![1];
  return k + (y - a) / (b - a);
}
const SHARES: readonly number[] = [0, 0.3, 0.6, 0.85, 0.93, 1];
/** The glass within its black edge: from 0.2 m over the panel to just under the hood. */
const GLASS: Pt = [2.38, 3.35];
const COLUMN_ROWS: readonly number[] = [stationOf(PANEL), 2, FOOT, stationOf(GLASS[0]), 5, 6, stationOf(3.08), stationOf(GLASS[1]), HOOD, 9, CREST, 11, 12];
const COLUMN: Grid = COLUMN_ROWS.map((k) => SHARES.map((f) => columnPoint(f, k)));
const COLUMN_SKIN: readonly Tri[] = cells(COLUMN, -1, (i, j) => (i < 2 ? "blueF" : i < 8 ? (i >= 3 && i < 7 && j < 4 ? "screenGlass" : "maskBlack") : i < 10 ? "navy" : "navyRoof"));
/** A point between b and c of four in a row (a Catmull-Rom curve), so that the wing bends without edges. */
function between(a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3 {
  const f = (i: 0 | 1 | 2): number => (9 * (b[i] + c[i]) - a[i] - d[i]) / 16;
  return [f(0), f(1), f(2)];
}
/** The wing with a line between every two of its table's, across the corner and along the crest; the column's edge and the seam keep their straight lines. */
const FINE_WING: Grid = (() => {
  const wide = WING.map((r): Vec3[] => {
    const out: Vec3[] = [r[0]!, r[1]!];
    for (let j = 1; j + 1 < r.length; j++) out.push(between(r[j === 1 ? 1 : j - 1]!, r[j]!, r[j + 1]!, r[Math.min(r.length - 1, j + 2)]!), r[j + 1]!);
    return out;
  });
  const out: Grid = [wide[0]!];
  for (let i = 0; i + 1 < wide.length; i++) {
    if (i >= 5 && i < 11) out.push(wide[i]!.map((p, j): Vec3 => (j === 0 || j === wide[i]!.length - 1 ? mix(p, wide[i + 1]![j]!, 0.5) : between(wide[i - 1]![j]!, p, wide[i + 1]![j]!, wide[Math.min(wide.length - 1, i + 2)]![j]!))));
    out.push(wide[i + 1]!);
  }
  return out;
})();
const WING_SKIN: readonly Tri[] = cells(FINE_WING, -1, (_i, j) => (j === 0 ? "wingInner" : "white"));

/** The cab's side behind the wing to the seam: rows by the wing's stations, bulging out to the coach's width. */
const FLANK_SHARES: readonly number[] = [0, 0.18, 0.45, 1];
const FLANK_ROWS: readonly number[] = [0, 0.37, 1, 2, 3.2, 4, 5, 6, 7, 8];
const FLANK: Grid = FLANK_ROWS.map((k) => {
  const i = Math.min(WING.length - 2, Math.floor(k)), a = WING[i]!, b = WING[i + 1]!, p = mix(a[a.length - 1]!, b[b.length - 1]!, k - i);
  return FLANK_SHARES.map((t): Vec3 => [p[0] + (JOIN - p[0]) * t, p[1] + (k === 8 ? 0.01 * t : k === 7 ? 0.03 * t : 0), SIDE.W - (SIDE.W - p[2]) * (1 - t) * (1 - t)]);
});
const FLANK_SKIN: readonly Tri[] = cells(FLANK, -1, (i) => (i === 0 ? "navy" : "blue"));

/** The band and the apron. */
const BELOW: Grid = BAND_PLAN.map((q): Vec3[] => {
  const foot = Math.min(edgeAt(APRON, q[1]), SIDE.skirt - 0.003);
  return [[q[1], foot, q[0]], [q[1], SIDE.skirt, q[0]], [q[1], SIDE.grey, q[0]]];
});
/** The apron's cut needs its own columns: the plan's, and the corners of its lower edge. */
const planZ = (d: number): number => edgeAt(BAND_PLAN.map((p): Pt => [p[1], p[0]]), d);
const APRON_D: readonly number[] = [0.09, 0.16, 0.29, 0.5, 0.72, 0.8, 1.2, 1.66, 1.8];
const APRON_GRID: Grid = APRON_D.map((d): Vec3[] => { const z = planZ(d); return [[d, edgeAt(APRON, d), z], [d, SIDE.skirt, z]]; });

// ---------------------------------------------------------------------------
// what is laid on them

/** The cab side window: the outline of its black field, the opening pane in it. */
const CAB_WINDOW: Pt[] = [[0.86, 2.245], [1.66, 2.24], [2.325, 2.765], [2.325, 3.125], [1.5, 3.125], [1.33, 3.1], [1.18, 2.985], [1.05, 2.73]];
const CAB_PANE: Pt[] = [[1.0, 2.3], [1.4, 2.3], [1.4, 3.05], [1.31, 2.99], [1.14, 2.72]];
const CAB_VENT: Pt[] = [[1.5, 2.3], [1.64, 2.3], [2.12, 2.68], [2.12, 3.05], [1.54, 3.05], [1.5, 3.04]];

export interface CabLook { number: string; destination?: readonly [string, string] }

function column(m: MeshBuilder, X: At, e: number, look: CabLook): void {
  for (const s of [1, -1]) {
    m.scope("face", () => put(m, X, e, COLUMN_SKIN, s));
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, COLUMN_SKIN, 2, mat, polys, proud);
    // read from ahead: the reader's right is the car's -z when it faces +x
    const words = (tris: readonly Pt[], y: number): Pt[][] => threes(tris).map((t) => t.map((q): Pt => [-s * e * q[0], y + q[1]]));
    m.scope("emblem and number", () => {
      on("lettering", words(emblem(0.2), 1.655), 0.006);
      const h = 0.118, w = 0.06, gap = 0.012;
      on("lettering", words(strokeText(look.number, -strokeWidth(look.number, w, gap) / 2, 0, h, w, gap, false, 0.025).map((t): Pt => [t[0], t[1]]), 1.49), 0.006);
    });
    m.scope("panel joints", () => {
      on("seamDark", [bar([0, 1.89], [0.63, 1.89], 0.014)], 0.004);
      on("seamDark", [bar([0, 3.845], [0.72, 3.845], 0.016)], 0.009);
      for (const p of [[0.42, 1.8], [0.42, 1.52]] as Pt[]) on("seamDark", [disc(p[0], p[1], 0.014, 6)], 0.007);
    });
    m.scope("destination", () => {
      // the display's dark box behind the windscreen's head
      on("displayBox", [[[0, 3.1], [0.58, 3.1], [0.58, 3.31], [0, 3.31]]], 0.004);
      const d = look.destination;
      if (!d) return;
      const lit = (text: string, u: number, w: number): void => on("displayLit", words(strokeText(text, u, 0, 0.1, w, w * 0.36, false, 0.018).map((t): Pt => [t[0], t[1]]), 3.155), 0.008);
      lit(d[0], -0.53, 0.05);
      lit(d[1], -0.2, 0.058);
    });
    m.scope("upper head lamp", () => {
      on("lampPod", [[[0, 3.495], [0.3, 3.495], [0.42, 3.775], [0, 3.775]]], 0.006);
      on("lampRing", [disc(0, 3.645, 0.088, 12).filter((q) => q[0] > -1e-9)], 0.01);
      on("lampHead", [disc(0, 3.645, 0.07, 12).filter((q) => q[0] > -1e-9)], 0.014);
    });
  }
  /** A place on the column: z toward the viewer's left, height y. */
  const place = (z: number, y: number, proud: number): Vec3 => { const k = stationOf(y), p = columnPoint(Math.min(1, Math.abs(z) / edgePoint(k)[2]), k); return [X(p[0] - proud), p[1] + proud * 0.4, e * z]; };
  m.scope("wiper", () => {
    // from its shafts in the blue panel up to the joint in the viewer's right half, the blade upright on it
    const j = place(-0.36, 2.72, 0.06);
    for (const u of [-0.0, -0.065]) { m.rod("wiper", place(u, 2.0, 0.0), place(u, 2.0, 0.05), 0.035, 8); m.rod("wiper", place(u, 2.0, 0.05), place(u - 0.35, 2.72 + u, 0.06), 0.013, 4); }
    m.rod("wiper", place(-0.3, 2.36, 0.03), j, 0.014, 4);
    m.rod("wiper", j, place(-0.42, 3.05, 0.03), 0.014, 4);
  });
}

function wings(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) {
    m.scope("wing", () => put(m, X, e, WING_SKIN, s));
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, WING_SKIN, 2, mat, polys, proud);
    m.scope(s > 0 ? "lamps right" : "lamps left", () => {
      // the lamps' plate flush in the wing, only its joint and screws seen
      const p: Pt[] = [[0.655, 2.14], [1.0, 2.14], [1.012, 1.52], [0.66, 1.35]];
      for (let i = 0; i < 3; i++) on("seamPale", [bar(p[i]!, p[i + 1]!, 0.012)], 0.004);
      for (const q of [[0.7, 2.1], [0.965, 2.1], [0.975, 1.555], [0.7, 1.42]] as Pt[]) on("seamDark", [disc(q[0], q[1], 0.009, 5)], 0.005);
      // round lamps lying in shallow shaded hollows
      for (const l of [[1.88, 0.875, 1], [1.62, 0.865, 0]] as Array<[number, number, number]>) {
        on("hollow", [disc(l[1] - 0.012, l[0] - 0.004, 0.104, 16)], 0.005);
        on("lampRing", [disc(l[1], l[0], 0.085, 14)], 0.009);
        on("lampHead", [disc(l[1], l[0], 0.069, 14)], 0.013);
        if (l[2] === 0) on("lampRing", [disc(l[1], l[0], 0.03, 8)], 0.017);
      }
    });
    m.scope("tail lamp", () => {
      const x0 = X(-0.035), x1 = X(0.06), z = side(s, 0.8, 0.9);
      block(m, "lampRed", Math.min(x0, x1), Math.max(x0, x1), 1.33, 1.41, z[0], z[1]);
    });
  }
}

function flanks(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) {
    m.scope("cab side", () => put(m, X, e, FLANK_SKIN, s));
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FLANK_SKIN, 0, mat, polys, proud);
    m.scope("cab side window", () => {
      on("maskBlack", [CAB_WINDOW], 0.005);
      on("cabGlass", [CAB_PANE, CAB_VENT], 0.01);
      on("rail", [bar([1.6, 2.36], [1.6, 2.48], 0.02)], 0.014);
    });
    // the air intake's slanting slots in the shoulder ahead of the seam, on the right side alone
    if (s * e > 0) m.scope("intake", () => { for (let i = 0; i < 5; i++) lay(m, X, e, s, WING_SKIN, 0, "seamDark", [bar([1.62 + i * 0.075, 3.6], [1.74 + i * 0.075, 3.73], 0.028)], 0.005); });
    m.scope("cab marks", () => {
      // the light line from the window's corner down to the wing's foot, the white cross on its green sign
      on("lineBlue", [bar([0.57, 1.325], [1.64, 2.225], 0.016)], 0.005);
      on("signGreen", [[[1.44, 1.7], [1.57, 1.7], [1.57, 1.88], [1.44, 1.88]]], 0.005);
      on("lettering", [bar([1.46, 1.79], [1.55, 1.79], 0.03), bar([1.505, 1.745], [1.505, 1.775], 0.03), bar([1.505, 1.805], [1.505, 1.835], 0.03)], 0.009);
    });
    m.scope("band and apron", () => {
      put(m, X, e, cells(BELOW, 1, (_i, j) => (j === 1 ? "grey" : "")), s);
      put(m, X, e, cells(APRON_GRID, 1, () => "navy"), s);
      // the shelf over the band: the wing's foot stands inside its edge
      const top: Grid = [WING[0]!.map((p): Vec3 => [p[0], SIDE.grey, p[2]]), WING[0]!.map((p): Vec3 => { const z = Math.max(p[2], 0.58); return [z < 1.035 ? Math.min(p[0], 0.09) : Math.min(p[0], edgeAt(BAND_PLAN, z)), SIDE.grey, z]; })];
      for (let i = 0; i + 1 < WING[0]!.length; i++) { const a = WING[0]![i]!, b = WING[0]![i + 1]!; m.rod("seamDark", [X(a[0]), 1.18, s * a[2]], [X(b[0]), 1.18, s * b[2]], 0.009, 4); }
      put(m, X, e, cells(top, 1, () => "grey").filter((t) => Math.abs(t.n[1]) > 0.5), s);
      const under: Grid = APRON_D.map((d): Vec3[] => { const z = planZ(d), y = edgeAt(APRON, d); return [[d, y, z - 0.05], [d, y, z]]; });
      put(m, X, e, cells(under, 1, () => "navy"), s);
      put(m, X, e, cells(APRON_GRID.map((r): Vec3[] => r.map((p): Vec3 => [p[0], p[1], p[2] - 0.05])), -1, () => "under"), s);
    });
    m.scope("band marks", () => {
      const band = cells(BELOW, 1, (_i, j) => (j === 1 ? "grey" : ""));
      const at = (mat: string, d: number, w: number, y0: number, y1: number, proud: number): void => lay(m, X, e, s, band, 0, mat, [[[d, y0], [d + w, y0], [d + w, y1], [d, y1]]], proud);
      at("seamDark", 0.86, 0.13, 0.95, 1.13, 0.004); at("lampRing", 0.885, 0.08, 0.98, 1.1, 0.008); at("seamDark", 1.6, 0.05, 1.05, 1.1, 0.004);
      lay(m, X, e, s, cells(APRON_GRID, 1, () => "navy"), 0, "lettering", [[[1.2, 0.71], [1.25, 0.71], [1.25, 0.77], [1.2, 0.77]]], 0.004);
    });
    // the joint between the cab and the coach, bent back at the gutter
    m.scope("cab joint", () => {
      const z = s * (SIDE.W + 0.003), run: Vec3[] = [[X(JOIN), SIDE.skirt, z], [X(JOIN), 3.2, z], [X(JOIN), SIDE.eave[0], s * (SIDE.eave[1] + 0.004)]];
      for (let i = 0; i < 2; i++) m.rod("seamDark", run[i]!, run[i + 1]!, 0.009, 4);
    });
  }
}

/** The big round horn on the roof's left edge, on every photographed set, and the smaller one beside it (640 006). */
function horn(m: MeshBuilder, X: At): void {
  m.scope("horn", () => {
    const s = X(0) > X(1) ? -1 : 1, y = 3.985, z = s * 0.72;
    m.rod("lampRing", [X(1.42), y, z], [X(1.2), y, z], 0.055, 10);
    m.rod("hornRim", [X(1.2), y, z], [X(1.1), y, z], 0.1, 14);
    m.rod("hornMouth", [X(1.1), y, z], [X(1.085), y, z], 0.082, 14);
    m.rod("hornRim", [X(1.36), y - 0.01, s * 0.53], [X(1.16), y - 0.01, s * 0.53], 0.065, 10);
    m.rod("hornMouth", [X(1.16), y - 0.01, s * 0.53], [X(1.15), y - 0.01, s * 0.53], 0.05, 10);
    block(m, "equipDark", Math.min(X(1.28), X(1.36)), Math.max(X(1.28), X(1.36)), 3.8, y - 0.03, ...side(s, 0.68, 0.76));
  });
}

// ---------------------------------------------------------------------------
// under the panel: the coupler's recess, the ribbed blocks, the plough

const BLOCK_Z: Pt = [0.6, 1.04];
/** The plough's plan [z, d] at its head; its foot stands 8 cm ahead and 0.18 m lower. */
const PLOUGH: Pt[] = [[0, 0.21], [0.5, 0.22], [0.85, 0.28], [1.06, 0.38], [1.18, 0.53]];

function frontGear(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (const s of [1, -1]) {
    m.scope("anti-climber", () => {
      // the block's face leans back outward; five ribs across two columns of pads
      const front = (z: number): number => -0.085 + ((z - BLOCK_Z[0]) / (BLOCK_Z[1] - BLOCK_Z[0])) * 0.1;
      const ring: Array<[number, number]> = [[X(front(0.6)), s * 0.6], [X(front(1.04)), s * 1.04], [X(0.3), s * 1.04], [X(0.3), s * 0.6]];
      m.prism("blockDark", s * e > 0 ? ring.map((_, i): [number, number] => ring[3 - i]!) : ring, 0.755, SIDE.grey - 0.004);
      m.facets("blockDark", [[X(front(0.6)), 0.755, s * 0.6], [X(front(1.04)), 0.755, s * 1.04], [X(0.3), 0.755, s * 1.04], [X(front(0.6)), 0.755, s * 0.6], [X(0.3), 0.755, s * 1.04], [X(0.3), 0.755, s * 0.6]], [0, -1, 0]);
      for (const z of [[0.62, 0.745], [0.76, 0.885], [0.9, 1.025]] as Pt[]) for (let i = 0; i < 5; i++) {
        const y = 0.775 + i * 0.079, a = front(z[0]) - 0.022, b = front(z[1]) - 0.022;
        const f: Vec3[] = [[X(a), y, s * z[0]], [X(b), y, s * z[1]], [X(b), y + 0.055, s * z[1]], [X(a), y + 0.055, s * z[0]]];
        quad("blockRib", f[0]!, f[1]!, f[2]!, f[3]!, [e, 0, s * 0.2]);
        // the pads' upper and lower sides
        for (const k of [0, 1]) { const p = f[k * 3]!, q = f[k === 0 ? 1 : 2]!; quad("blockRib", p, q, [X(b + 0.022), q[1], q[2]], [X(a + 0.022), p[1], p[2]], [0, k * 2 - 1, 0]); }
      }
      // the bracket hanging under it with its warning sign
      cube("equipDark", 0.0, 0.1, 0.48, 0.76, s * 0.93, s * 1.045);
      quad("yellow", [X(-0.004), 0.62, s * 0.95], [X(-0.004), 0.62, s * 1.03], [X(-0.004), 0.69, s * 1.0], [X(-0.004), 0.69, s * 0.98], [e, 0, 0]);
    });
    // the recess's cheek between the panel and the block
    m.scope("recess", () => {
      const z = s * 0.578, p = (d: number, y: number): Vec3 => [X(d), y, z];
      quad("recess", p(0.0, SIDE.grey), p(0.7, SIDE.grey), p(0.7, PANEL), p(0.035, PANEL), [0, 0, -s]);
      quad("recess", p(0.3, 0.6), p(0.7, 0.6), p(0.7, SIDE.grey), p(0.3, SIDE.grey), [0, 0, -s]);
      cube("under", 0.3, 0.36, 0.5, SIDE.grey - 0.01, s * 0.58, s * 1.02);
    });
    m.scope("plough", () => {
      for (let i = 0; i + 1 < PLOUGH.length; i++) {
        const a = PLOUGH[i]!, b = PLOUGH[i + 1]!, n: Vec3 = [e, -0.2, s * (0.05 + 0.25 * i)];
        const at = (q: Pt, y: number, d: number, w: number): Vec3 => [X(q[1] + d), y, s * q[0] * w];
        quad("yellow", at(a, 0.17, -0.02, 0.9), at(b, 0.17, -0.02, 0.9), at(b, 0.36, 0, 1), at(a, 0.36, 0, 1), n);
        quad("navy", at(a, 0.36, 0, 1), at(b, 0.36, 0, 1), at(b, 0.5, 0.05, 0.98), at(a, 0.5, 0.05, 0.98), [e, 0.2, n[2]]);
        quad("navy", at(a, 0.5, 0.05, 0.98), at(b, 0.5, 0.05, 0.98), [X(0.62), 0.56, s * b[0] * 0.95], [X(0.62), 0.56, s * a[0] * 0.95], [0.2 * e, 1, 0]);
        quad("under", at(a, 0.17, 0.02, 0.9), at(b, 0.17, 0.02, 0.9), at(b, 0.5, 0.09, 0.98), at(a, 0.5, 0.09, 0.98), [-e, 0, -n[2]]);
        quad("yellow", at(a, 0.17, -0.02, 0.9), at(b, 0.17, -0.02, 0.9), at(b, 0.17, 0.02, 0.9), at(a, 0.17, 0.02, 0.9), [0, -1, 0]);
      }
    });
  }
  m.scope("recess", () => {
    cube("recess", 0.7, 0.74, 0.5, PANEL + 0.02, -0.6, 0.6);
    quad("recess", [X(-0.01), PANEL, -0.58], [X(-0.01), PANEL, 0.58], [X(0.7), PANEL, 0.58], [X(0.7), PANEL, -0.58], [0, -1, 0]);
    // the floor under the cab up to the motor bogie
    cube("under", 0.36, 0.78, 0.56, 0.6, -1.12, 1.12);
    cube("under", 0.74, JOIN - 0.02, 0.93, 0.97, -1.33, 1.33);
    cube("under", 0.76, 0.8, 0.6, 0.93, -1.25, 1.25);
  });
  m.scope("coupler", () => coupler(m, X, e));
}

/** The automatic coupler under its grey heating cover, the hose bar over it, the hoses beside it. */
function coupler(m: MeshBuilder, X: At, e: number): void {
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  m.rod("couplerDark", at(0.68, 1.0, 0), at(0.0, 1.0, 0), 0.13, 10);
  // the cover: a flat plate with the half round drum before it
  cube("couplerGrey", -0.13, -0.07, 0.8, 1.2, -0.32, 0.3);
  const drum: Array<[number, number]> = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + (i / 8) * Math.PI; drum.push([X(-0.13 + 0.2 * Math.cos(a)), 1.0 + 0.175 * Math.sin(a)]); }
  m.sweep("couplerGrey", "z", drum, e > 0 ? -0.17 : -0.28, drum, e > 0 ? 0.28 : 0.17);
  cube("couplerDark", -REACH, -0.31, 0.93, 1.07, 0.0, 0.1);
  for (let i = 0; i < 4; i++) m.rod("lampRing", at(-0.13, 0.85 + i * 0.1, -0.285), at(-0.14, 0.85 + i * 0.1, -0.285), 0.012, 5);
  // the hose bar with its yellow warning triangle
  m.rod("couplerDark", at(-0.02, 1.29, -0.36), at(-0.02, 1.29, 0.5), 0.045, 8);
  m.facets("yellow", [at(-0.07, 1.25, 0.1), at(-0.07, 1.25, 0.2), at(-0.07, 1.34, 0.15)], [e, 0, 0]);
  const hoses: ReadonlyArray<readonly [number, number]> = [[-0.4, 0.66], [-0.46, 0.72], [0.42, 0.7]];
  for (const h of hoses) {
    const run: Vec3[] = [at(0.1, 1.24, h[0]), at(-0.06, 1.0, h[0] * 0.95), at(-0.05, h[1], h[0] * 0.8), at(0.12, h[1] - 0.06, h[0] * 0.5), at(0.4, h[1] + 0.05, h[0] * 0.3)];
    for (let j = 0; j + 1 < run.length; j++) m.rod("rubber", run[j]!, run[j + 1]!, 0.022, 5);
  }
}

/** The cab from the coupler's face to its seam, X the place of d behind the wings' feet. */
export function drawPanterNose(m: MeshBuilder, X: At, look: CabLook): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    column(m, X, e, look);
    wings(m, X, e);
    flanks(m, X, e);
    horn(m, X);
    frontGear(m, X, e);
  });
}
