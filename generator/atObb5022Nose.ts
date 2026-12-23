// The cab of the OBB class 5022 (Siemens Desiro Classic): measured with cameras fitted jointly to four
// photographs of the class (assets/obb-5022/SOURCES.md; most points within 3 px). Heights above the rail,
// d metres behind the coupler's face, z across; the glass-fibre cab ends at a joint 3.66 m behind it.
//
// One long curve divides the cab: from the coupler's recess it runs up beside the lamp panel and the
// windscreen, then bends back as an arch under the grey (or black) dome to the roof at the joint. Inside it
// lies the front (number strip, lamp panel, display, windscreen, dome), outside it the flank, bulging out
// from 0.9 m half width at the panel to the full body 2.9 m behind the coupler, with the arched quarter
// window. Under both the apron, open over the coupler, tucks in to a narrow chin.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

type At = (d: number) => number;

/** The body's half width, the skirt's top and hem, the side's upright top; the slope over it through the crease to the roof's edge, the roof's section [y, z]. */
export const BODY = { W: 1.415, B: 0.55, grey: 0.91, S: 3.15, crease: [3.3, 1.378] as Pt, edge: [3.53, 1.24] as Pt, deck: [[3.55, 1.19], [3.64, 0.95], [3.69, 0.5], [3.7, 0]] as Pt[] } as const;
/** The cab's joint with the body. */
export const JOIN = 3.66;
/** The band of the windows over the high floor: foot and head (the cab window's too). */
export const HIGH_BAND: Pt = [2.05, 3.11];

// ---------------------------------------------------------------------------
// tables

/** Station by station from the recess up and back to the joint: the dividing curve [d, y, z], the front's centre line [d, y], the powers of the front's bow back and down across its half width. */
export const STATIONS: ReadonlyArray<{ edge: Vec3; mid: Pt; back: number; down: number }> = [
  { edge: [0.62, 1.42, 0.9], mid: [0.43, 1.42], back: 2.4, down: 2 },
  { edge: [0.69, 1.56, 0.925], mid: [0.45, 1.56], back: 2.4, down: 2 },
  { edge: [0.87, 1.89, 0.985], mid: [0.54, 1.89], back: 2.4, down: 2 },
  { edge: [0.91, 1.95, 0.997], mid: [0.56, 1.95], back: 2.4, down: 2 },
  { edge: [1.16, 2.27, 1.06], mid: [0.7, 2.27], back: 2.4, down: 2 },
  { edge: [1.24, 2.36, 1.075], mid: [0.77, 2.36], back: 2.4, down: 2 },
  { edge: [1.4, 2.54, 1.105], mid: [0.89, 2.56], back: 2.4, down: 2 },
  { edge: [1.58, 2.72, 1.135], mid: [1.07, 2.8], back: 2.4, down: 2 },
  { edge: [1.76, 2.9, 1.165], mid: [1.3, 3.05], back: 2.4, down: 2.2 },
  { edge: [1.92, 3.04, 1.19], mid: [1.52, 3.24], back: 2.4, down: 2.3 },
  { edge: [2.12, 3.145, 1.203], mid: [1.8, 3.38], back: 2.6, down: 2.5 },
  { edge: [2.4, 3.258, 1.212], mid: [2.13, 3.53], back: 2.6, down: 2.8 },
  { edge: [2.7, 3.36, 1.222], mid: [2.48, 3.645], back: 2.6, down: 3.2 },
  { edge: [3.05, 3.46, 1.235], mid: [2.95, 3.745], back: 2.6, down: 3.8 },
  { edge: [3.38, 3.51, 1.24], mid: [3.35, 3.79], back: 2.6, down: 4.2 },
  { edge: [JOIN, BODY.edge[0], BODY.edge[1]], mid: [JOIN, 3.8], back: 2.6, down: 4.4 },
];
/** The stations of the panel's foot, the Cityjet's red line, the bar's foot and top, the windscreen's head. */
const PANEL = 1, LINE = 2, LINE_TOP = 3, BAR = 4, BAR_TOP = 5, HEAD = 9;
/** Columns of the front by share of the half width. */
export const SHARES: readonly number[] = [0, 0.22, 0.44, 0.63, 0.79, 0.91, 0.965, 1];

/** The dividing curve from the apron up: the recess's side below the stations. */
export const EDGE: Vec3[] = [[0.5, BODY.grey, 0.775], [0.56, 1.16, 0.835], ...STATIONS.map((s): Vec3 => s.edge)];
/** The half width where the flank has reached the body's own section, by height. */
export const fullHalf = (y: number): number => (y <= BODY.S ? BODY.W : y <= BODY.crease[0] ? BODY.W + ((y - BODY.S) * (BODY.crease[1] - BODY.W)) / (BODY.crease[0] - BODY.S) : BODY.crease[1] + ((y - BODY.crease[0]) * (BODY.edge[1] - BODY.crease[1])) / (BODY.edge[0] - BODY.crease[0]));
/** The flank's half width d behind the coupler, on the row starting at p: an elliptic swelling to the full body 3 m back. */
export function swell(p: Vec3, d: number): number {
  const s = Math.max(0, Math.min(1, (d - p[0]) / Math.max(0.05, 3.05 - p[0]))), w = fullHalf(p[1]);
  return p[2] + (w - p[2]) * (1 - (1 - s) ** 3.1);
}

/** The cab window's arch in the delivery paint, [d, y] from its pointed foot to the joint, where it runs into the window band. */
const ARCH: Pt[] = [[1.5, HIGH_BAND[0]], [1.63, 2.2], [1.82, 2.4], [2.07, 2.6], [2.4, 2.8], [2.77, 2.95], [3.18, 3.06], [JOIN, HIGH_BAND[1]]];
/** The Cityjet's black window field: its arch, and its foot rising to the rear. */
const CJ_ARCH: Pt[] = [[1.25, 1.79], [1.45, 2.09], [1.76, 2.4], [2.11, 2.68], [2.36, 2.84], [2.64, 2.96], [2.93, 3.04], [3.1, 3.06]];
const CJ_FOOT: Pt[] = [[1.25, 1.77], [1.6, 1.84], [2.17, 1.93], [2.78, 2.0], [3.1, 2.045]];
/** The Cityjet's white over its red: from the recess's corner back to the joint. */
const CJ_LINE: Pt[] = [[0.62, 1.42], [0.93, 1.53], [1.23, 1.61], [1.59, 1.68], [2.04, 1.76], [2.61, 1.845], [3.3, 1.935], [JOIN, 1.975]];
/** The two panes of the cab window: the fixed quarter pane, the drop window behind it. */
const QUARTER: Pt[] = [[1.6, 2.11], [2.2, 2.11], [2.2, 2.635], [2.05, 2.535], [1.85, 2.375], [1.7, 2.225]];
const DROP: Pt[] = [[2.5, 2.2], [3.02, 2.2], [3.02, 2.93], [2.99, 2.965], [2.76, 2.905], [2.5, 2.805]];

/** The apron's rows: height, how far it stands in, where it ends over the bogie. */
const APRON: ReadonlyArray<readonly [number, number, number]> = [[BODY.grey, 0, JOIN], [0.74, 0.045, 3.46], [0.6, 0.11, 3.36], [0.46, 0.25, 3.2], [0.36, 0.35, 3.04], [0.26, 0.41, 2.9]];
/** Its plan at the recess's lip and, from the recess's corner on, along the flank's foot. */
const LIP: Pt[] = [[0.4, 0], [0.418, 0.38], [0.468, 0.68]];
const APRON_D: readonly number[] = [0.5, 0.6, 0.78, 1.05, 1.43, 1.95, 2.6, 3.15, JOIN];

// ---------------------------------------------------------------------------
// drawing on grids

export type Grid = Vec3[][];
export interface Tri { mat: string; p: Vec3[]; n: Vec3 }
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const length = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);

/** The grid's cells in [d, y, z], each split along its shorter diagonal, facing `turn` times (along the rows x along the columns); `paint` names the cell's colour ("" leaves it open). */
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
/** Triangles drawn on side s. */
export function put(m: MeshBuilder, X: At, e: number, tris: readonly Tri[], s: number): void {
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
export function lay(m: MeshBuilder, X: At, e: number, s: number, skin: readonly Tri[], axis: 0 | 2, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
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
        return [X(a[0] * k0 + b[0] * k1 + c[0] * k2 - u[0] * proud), a[1] * k0 + b[1] * k1 + c[1] * k2 + (axis === 0 ? 0.5 * proud : 0), s * (z + u[1] * proud)];
      });
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
      if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
    }
  }
}
export const threes = (t: readonly Pt[]): Pt[][] => { const out: Pt[][] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
export const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** The quads between two curves [d, y] over their common span, cut at the knots of both. */
export function between(low: readonly Pt[], high: readonly Pt[]): Pt[][] {
  const a = Math.max(low[0]![0], high[0]![0]), b = Math.min(low[low.length - 1]![0], high[high.length - 1]![0]);
  const ks = [...new Set([a, b, ...low.map((p) => p[0]), ...high.map((p) => p[0])])].filter((d) => d >= a - 1e-9 && d <= b + 1e-9).sort((p, q) => p - q), out: Pt[][] = [];
  for (let i = 0; i + 1 < ks.length; i++) {
    const p = ks[i]!, q = ks[i + 1]!;
    if (q - p < 1e-6) continue;
    out.push([[p, edgeAt(flip(low), p)], [q, edgeAt(flip(low), q)], [q, edgeAt(flip(high), q)], [p, edgeAt(flip(high), p)]]);
  }
  return out;
}
const flip = (c: readonly Pt[]): Pt[] => c.map((p): Pt => [p[0], p[1]]);

// ---------------------------------------------------------------------------
// the railway's letters: an O ring cut by an oblique stroke, two Bs; one unit high

const RING_W = 0.95;
export const OBB_WIDTH = 2.61;
/** The letters' triangles in units of their height, from the left foot. */
export function obbMark(): Pt[] {
  const out: Pt[] = [], n = 14, a0 = 1.95, a1 = a0 + 2 * Math.PI - 1.2, r1 = 0.5, r0 = 0.3;
  const at = (r: number, k: number): Pt => { const a = a0 + ((a1 - a0) * k) / n; return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]; };
  for (let k = 0; k < n; k++) out.push(at(r0, k), at(r1, k), at(r1, k + 1), at(r0, k), at(r1, k + 1), at(r0, k + 1));
  // the oblique stroke from inside the ring out over its top
  const bar: Pt[] = [[0.42, 0.62], [0.58, 0.55], [0.93, 1.0], [0.66, 1.0]];
  out.push(bar[0]!, bar[1]!, bar[2]!, bar[0]!, bar[2]!, bar[3]!);
  // the Bs: a stem and two bowls round their counters
  const t = 0.19, w = 0.73;
  for (const u of [RING_W + 0.1, RING_W + 0.1 + w + 0.1]) {
    const quad = (a: Pt, b: Pt, c: Pt, d: Pt): void => { for (const p of [a, b, c, a, c, d]) out.push([u + p[0], p[1]]); };
    quad([0, 0], [t, 0], [t, 0.84], [0, 0.84]);
    for (const [y0, y1, x] of [[0, 0.535, w], [0.345, 0.84, w - 0.03]] as const) {
      const r = (y1 - y0) / 2, y = (y0 + y1) / 2, xc = x - r;
      quad([t, y0], [xc, y0], [xc, y0 + t], [t, y0 + t]); quad([t, y1 - t], [xc, y1 - t], [xc, y1], [t, y1]);
      for (let k = 0; k < 6; k++) { const a = ((k / 6) - 0.5) * Math.PI, b = (((k + 1) / 6) - 0.5) * Math.PI, q = r - t; quad([xc + q * Math.cos(a), y + q * Math.sin(a)], [xc + r * Math.cos(a), y + r * Math.sin(a)], [xc + r * Math.cos(b), y + r * Math.sin(b)], [xc + q * Math.cos(b), y + q * Math.sin(b)]); }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// the surfaces

const FRONT: Grid = STATIONS.map((s) => SHARES.map((f): Vec3 => [s.mid[0] + (s.edge[0] - s.mid[0]) * f ** s.back, s.mid[1] + (s.edge[1] - s.mid[1]) * f ** s.down, s.edge[2] * f]));
/** The flank's columns by share of the way from the dividing curve to the joint. */
export const FLANK_T: readonly number[] = [0, 0.05, 0.12, 0.22, 0.35, 0.52, 0.74, 1];
const FLANK: Grid = EDGE.map((p) => FLANK_T.map((t): Vec3 => { const d = p[0] + (JOIN - p[0]) * t; return [d, p[1], t === 1 ? fullHalf(p[1]) : swell(p, d)]; }));
/** The apron, row by row from its top: LIP's columns, then the flank's. */
const APRON_GRID: Grid = APRON.map(([y, inset, end]): Vec3[] => {
  const foot = EDGE[0]!, row: Vec3[] = LIP.map((p): Vec3 => [p[0] + Math.max(0, inset - 0.045) * 0.75, y, p[1] * (1 - Math.max(0, inset - 0.045) * 0.9)]);
  for (const d0 of APRON_D.slice(1)) {
    const d = d0 <= 0.8 ? d0 : 0.8 + ((d0 - 0.8) * (end - 0.8)) / (JOIN - 0.8), z = swell(foot, d), k = Math.max(0, Math.min(1, (d - 1.5) / 1.8));
    // the plan's outward normal
    const dz = (swell(foot, d + 0.02) - swell(foot, d - 0.02)) / 0.04, l = Math.hypot(1, dz), i = inset * (1 - 0.35 * k);
    row.push([d + (i * dz) / l, y, z - i / l]);
  }
  return row;
});
/** Where the recess's corner stands on the apron's upper edge. */
APRON_GRID[0]![LIP.length - 1] = [0.5, BODY.grey, 0.775];

const FLANK_SKIN: readonly Tri[] = cells(FLANK, -1, () => "flank");
export const APRON_SKIN: readonly Tri[] = cells(APRON_GRID, 1, (i, j) => (i === 0 && j < LIP.length - 1 ? "" : "skirtG"));
/** The number strip and the lamp panel, which the number, the letters and the lamps are laid on. */
const PANEL_SKIN: readonly Tri[] = cells(FRONT.slice(0, BAR + 1), -1, () => "maskBlack");
const SCREEN_SKIN: readonly Tri[] = cells(FRONT.slice(BAR_TOP, HEAD + 1), -1, () => "maskBlack");

/** The front at half width z and height y (the panel or the windscreen), `proud` off it, in [d, y, z]. */
function onFront(z: number, y: number, proud: number): Vec3 {
  const a = Math.abs(z);
  for (const t of [...PANEL_SKIN, ...cells(FRONT.slice(BAR, BAR_TOP + 1), -1, () => "maskBlack"), ...SCREEN_SKIN]) {
    const f = t.p.map((p): Pt => [p[2], p[1]]), w = areaOf(f);
    if (Math.abs(w) < 1e-9) continue;
    const k1 = areaOf([f[0]!, [a, y], f[2]!]) / w, k2 = areaOf([f[0]!, f[1]!, [a, y]]) / w, k0 = 1 - k1 - k2;
    if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
    return [t.p[0]![0] * k0 + t.p[1]![0] * k1 + t.p[2]![0] * k2 + t.n[0] * proud, y + t.n[1] * proud, z];
  }
  return [0.8, y, z];
}

// ---------------------------------------------------------------------------
// the parts

function skins(m: MeshBuilder, X: At, e: number, cityjet: boolean): void {
  for (const s of [1, -1]) {
    m.scope("front", () => put(m, X, e, cells(FRONT, -1, (i, j) => {
      if (i < PANEL) return "numStrip";
      if (i < BAR) {
        if (!cityjet) return j < 5 ? "panelGlass" : "maskBlack";
        return i < LINE ? "white" : i < LINE_TOP ? "red" : j < 5 ? "panelGlass" : "maskBlack";
      }
      if (i < BAR_TOP) return "barGrey";
      if (i < HEAD) return j < 6 ? "screenGlass" : "maskBlack";
      return "capG";
    }), s));
    m.scope("flank", () => put(m, X, e, cells(FLANK, -1, (i) => (!cityjet || i < 2 ? "red" : "white")), s));
    m.scope("apron", () => put(m, X, e, APRON_SKIN, s));
  }
  // the dome stands a little over the body's roof: its rear edge
  m.scope("dome edge", () => {
    const last = FRONT[FRONT.length - 1]!;
    for (const s of [1, -1]) for (let j = 0; j + 1 < last.length; j++) {
      const a = last[j]!, b = last[j + 1]!, at = (p: Vec3, k: number): Vec3 => [X(p[0]), p[1] - k, s * p[2]];
      m.facets("capG", [at(a, 0), at(b, 0), at(b, 0.13), at(a, 0), at(b, 0.13), at(a, 0.13)], [-e, 0, 0]);
    }
  });
}

/** The cab side's paint and window. */
function flank(m: MeshBuilder, X: At, e: number, cityjet: boolean, number: string): void {
  for (const s of [1, -1]) {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, FLANK_SKIN, 0, mat, polys, proud);
    if (cityjet) m.scope("paint", () => {
      on("red", between([[0.62, 1.41], [JOIN, 1.41]], CJ_LINE), 0.003);
      // the red line beside the mask and under the dome's edge
      const line = STATIONS.slice(LINE).map((q): Pt => [q.edge[0], q.edge[1]]);
      // square to the curve at each station, one width all along
      const off = line.map((_, i): Pt => { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return i === line.length - 1 ? [0, -1] : [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
      const quads: Pt[][] = [];
      for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!, u = off[i]!, v = off[i + 1]!; quads.push([[a[0] - u[0] * 0.01, a[1] - u[1] * 0.01], [a[0] + u[0] * 0.058, a[1] + u[1] * 0.058], [b[0] + v[0] * 0.058, b[1] + v[1] * 0.058], [b[0] - v[0] * 0.01, b[1] - v[1] * 0.01]]); }
      on("red", quads, 0.004);
    });
    m.scope("cab side window", () => {
      const field = cityjet ? between(CJ_FOOT, CJ_ARCH) : between([[ARCH[0]![0], HIGH_BAND[0]], [JOIN, HIGH_BAND[0]]], ARCH);
      on("band", field, 0.004);
      on("frameBlack", [QUARTER.map((p): Pt => p), DROP.map((p): Pt => p)].map((q) => grown(q, 0.03)), 0.0065);
      on("cabGlass", [QUARTER, DROP], 0.0095);
      // the drop window's lowered pane, its bright runner
      on("frameBlack", [rect(2.5, 3.02, 2.2, 2.235)], 0.0125);
      on("rail", [rect(2.975, 2.99, 2.24, 2.72)], 0.0125);
    });
    m.scope("cab joints", () => {
      on("seamDark", [rect(0.6, JOIN - 0.02, 1.36, 1.372)], cityjet ? 0.007 : 0.003);
      on("seamDark", [rect(JOIN - 0.02, JOIN - 0.006, BODY.grey, 2.05), ...(cityjet ? [rect(JOIN - 0.02, JOIN - 0.006, 2.05, 3.5)] : [rect(JOIN - 0.02, JOIN - 0.006, HIGH_BAND[1] + 0.005, 3.5)])], 0.007);
    });
    m.scope("cab marks", () => {
      if (cityjet) {
        // the unit's number on the red, the railway's letters behind the window: read from the left on either side
        const w = strokeWidth(number, 0.062, 0.018);
        on("flankInk", threes(strokeText(number, -w / 2, 0, 0.095, 0.062, 0.018, false, 0.014).map((t): Pt => [t[0], t[1]])).map((t) => t.map((p): Pt => [1.75 - s * e * p[0], 1.47 + p[1]])), 0.007);
        const h = 0.17;
        on("logoRed", threes(obbMark()).map((t) => t.map((p): Pt => [3.4 - s * e * (p[0] - OBB_WIDTH / 2) * h, 2.1 + p[1] * h])), 0.005);
      } else {
        // the door's lock plate under the camera
        on("signWhite", [rect(3.29, 3.35, 2.24, 2.36)], 0.008);
        on("frameBlack", [rect(3.305, 3.335, 2.255, 2.3)], 0.011);
      }
    });
    m.scope("rear camera", () => {
      // the camera's pod behind the drop window
      const pod: ReadonlyArray<readonly [number, number, number]> = [[3.16, 0.02, 0.03], [3.22, 0.05, 0.055], [3.36, 0.055, 0.06], [3.46, 0.03, 0.04]];
      const ring = (a: number, b: number): Array<[number, number]> => ngon(8, 1, 0, 0, 0).map((p): [number, number] => [s * 1.465 + p[0] * a, 2.96 + p[1] * b]);
      for (let i = 0; i + 1 < pod.length; i++) {
        const a = pod[i]!, b = pod[i + 1]!, ra = ring(a[1], a[2]), rb = ring(b[1], b[2]);
        if (X(a[0]) < X(b[0])) m.sweep("podPaint", "x", ra, X(a[0]), rb, X(b[0])); else m.sweep("podPaint", "x", rb, X(b[0]), ra, X(a[0]));
      }
    });
    m.scope("apron marks", () => {
      const low = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, APRON_SKIN, 0, mat, polys, proud);
      // the coupler cover's joint, the external supply's lid with its two locks, the socket behind it
      const line: Pt[] = [[1.46, 0.905], [1.44, 0.72], [1.36, 0.6], [1.26, 0.5], [1.2, 0.36], [1.19, 0.27]];
      const quads: Pt[][] = [];
      for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!; quads.push([[a[0] - 0.007, a[1]], [b[0] - 0.007, b[1]], [b[0] + 0.007, b[1]], [a[0] + 0.007, a[1]]]); }
      low("seamDark", quads, 0.004);
      low("seamDark", [[[1.78, 0.62], [2.58, 0.62], [2.7, 0.87], [1.86, 0.87]]], 0.004);
      low("skirtG", [[[1.796, 0.632], [2.572, 0.632], [2.683, 0.858], [1.873, 0.858]]], 0.007);
      for (const d of [2.05, 2.5]) low("signWhite", [disc(d, 0.8, 0.018, 0.018, 6)], 0.01);
      low("signWhite", [rect(2.12, 2.4, 0.81, 0.825), rect(2.12, 2.32, 0.775, 0.79), ...[0, 1, 2].map((k) => rect(2.76, 2.92, 0.82 - k * 0.045, 0.832 - k * 0.045))], 0.01);
      const c = ngon(10, 0.055, 0, X(3.08), 0.775);
      m.sweep("steelPale", "z", c, s > 0 ? 1.38 : -1.44, c, s > 0 ? 1.44 : -1.38);
    });
  }
}
/** A convex polygon grown by g away from its middle, side by side. */
export function grown(q: readonly Pt[], g: number): Pt[] {
  const c: Pt = [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length];
  const lines = q.map((p, i): readonly [Pt, Pt] => {
    const r = q[(i + 1) % q.length]!, u: Pt = [r[0] - p[0], r[1] - p[1]], l = Math.hypot(u[0], u[1]);
    let n: Pt = [u[1] / l, -u[0] / l];
    if (n[0] * (p[0] - c[0]) + n[1] * (p[1] - c[1]) < 0) n = [-n[0], -n[1]];
    return [[p[0] + n[0] * g, p[1] + n[1] * g], u];
  });
  return q.map((_, i): Pt => {
    const a = lines[(i + q.length - 1) % q.length]!, b = lines[i]!, k = a[1][0] * b[1][1] - a[1][1] * b[1][0];
    const t = ((b[0][0] - a[0][0]) * b[1][1] - (b[0][1] - a[0][1]) * b[1][0]) / k;
    return [a[0][0] + a[1][0] * t, a[0][1] + a[1][1] * t];
  });
}

/** The number strip, the lamps, the display, the letters, the wiper and the dome's lamp. */
function face(m: MeshBuilder, X: At, e: number, cityjet: boolean, number: string): void {
  // u to the viewer's right, seen from ahead
  for (const s of [1, -1]) {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, s, PANEL_SKIN, 2, mat, polys, proud);
    const read = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => on(mat, polys.map((q) => q.map((p): Pt => [-s * e * p[0], p[1]])), proud);
    m.scope(s > 0 ? "lamp right" : "lamp left", () => {
      // the glazed lamp unit in the panel's lower corner: the headlight outside, the tail light inside it
      const unit: Pt[] = cityjet ? [[0.4, 1.565], [0.92, 1.565], [0.974, 1.865], [0.53, 1.865], [0.49, 1.85], [0.463, 1.82]] : [[0.37, 1.6], [0.87, 1.6], [0.905, 1.83], [0.37, 1.83]];
      on("lampUnit", [unit], 0.004);
      on("lampRing", [disc(0.72, 1.715, 0.098, 0.098, 14)], 0.008);
      on("lampHead", [disc(0.72, 1.715, 0.08, 0.08, 14)], 0.012);
      on("lampRing", [disc(0.52, 1.71, 0.062, 0.062, 10)], 0.008);
      on("lampRed", [disc(0.52, 1.71, 0.048, 0.048, 10)], 0.012);
    });
    m.scope("letters", () => {
      const h = cityjet ? 0.165 : 0.16;
      read(cityjet ? "logoRed" : "signWhite", threes(obbMark()).map((t) => t.map((p): Pt => [(p[0] - OBB_WIDTH / 2) * h, 1.635 + p[1] * h])), 0.006);
    });
    if (!cityjet) m.scope("number", () => {
      const w = strokeWidth(number, 0.054, 0.016);
      read("signWhite", threes(strokeText(number, -w / 2, 1.452, 0.082, 0.054, 0.016, false, 0.0135).map((t): Pt => [t[0], t[1]])), 0.005);
    });
    m.scope("destination", () => {
      const text = cityjet ? "GRAZ HBF" : "WEIZ STADT", w = strokeWidth(text, 0.06, 0.022), y0 = cityjet ? 1.99 : 1.98;
      read("displayLit", threes(strokeText(text, -w / 2, y0, 0.12, 0.06, 0.022, false, 0.015).map((t): Pt => [t[0], t[1]])), 0.005);
      // the shelf's edge behind the glass over the lamps
      if (!cityjet) on("shelf", [[[0, 1.868], [0.9, 1.868], [0.903, 1.88], [0, 1.88]]], 0.0045);
    });
    if (cityjet) m.scope("panel foot", () => on("seamDark", [[[0, 1.548], [0.92, 1.548], [0.925, 1.56], [0, 1.56]]], 0.004));
    m.scope("roof lamp", () => {
      // the third headlight behind its square pane in the dome
      const cap = cells(FRONT.slice(HEAD, HEAD + 4), -1, () => "capG"), y0 = 3.375, y1 = 3.6;
      lay(m, X, e, s, cap, 2, "frameBlack", [rect(0, 0.18, y0, y1)], 0.004);
      lay(m, X, e, s, cap, 2, "roofLampPane", [rect(0, 0.155, y0 + 0.016, y1 - 0.016)], 0.007);
      lay(m, X, e, s, cap, 2, "lampHead", [disc(0, 3.48, 0.075, 0.055, 10)], 0.01);
    });
  }
  m.scope("wiper", () => {
    const at = (u: number, y: number, proud: number): Vec3 => { const p = onFront(-e * u, y, proud); return [X(p[0]), p[1], p[2]]; };
    // the drive's hood on the bar, the two arms, the upright blade
    const hood = at(0, 2.37, 0), h: Pt[] = [[-0.17, 2.352], [-0.13, 2.44], [-0.06, 2.475], [0.06, 2.475], [0.13, 2.44], [0.17, 2.352]];
    m.sweep("wiperBlack", "x", h, Math.min(hood[0] - e * 0.12, hood[0] + e * 0.03), h, Math.max(hood[0] - e * 0.12, hood[0] + e * 0.03));
    const joint = at(0.55, 2.75, 0.05);
    m.rod("wiperBlack", at(-0.03, 2.42, 0.06), joint, 0.016, 5);
    m.rod("wiperBlack", at(0.07, 2.4, 0.06), at(0.55, 2.66, 0.05), 0.012, 5);
    const run = [2.4, 2.56, 2.8, 3.04].map((y) => at(0.555, y, 0.028));
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperBlack", run[i]!, run[i + 1]!, 0.015, 4);
  });
}

/** The recess behind the panel, the automatic coupler in it, what closes the apron. */
export function frontGear(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const BACK = 1.15;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => { const q = [a, b, c, a, c, d].map((p): Vec3 => [X(p[0]), p[1], p[2]]); m.facets(mat, q, n); };
  m.scope("coupler recess", () => {
    for (const s of [1, -1]) {
      const top = FRONT[0]!, lip = APRON_GRID[1]!;
      for (let j = 0; j + 1 < top.length; j++) { const a = top[j]!, b = top[j + 1]!; quad("recess", [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [BACK, a[1], s * b[2]], [BACK, a[1], s * a[2]], [0, -1, 0]); }
      for (let j = 0; j + 1 < LIP.length; j++) { const a = lip[j]!, b = lip[j + 1]!; quad("recess", [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [BACK, a[1], s * b[2]], [BACK, a[1], s * a[2]], [0, 1, 0]); }
      const side: Vec3[] = [lip[LIP.length - 1]!, EDGE[0]!, EDGE[1]!, EDGE[2]!];
      for (let j = 0; j + 1 < side.length; j++) { const a = side[j]!, b = side[j + 1]!; quad("recessSide", [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [BACK, b[1], s * b[2]], [BACK, a[1], s * a[2]], [0, 0, -s]); quad("recess", [BACK, a[1], 0], [BACK, a[1], s * a[2]], [BACK, b[1], s * b[2]], [BACK, b[1], 0], [e, 0, 0]); }
    }
  });
  m.scope("apron floor", () => {
    const foot = APRON_GRID[APRON_GRID.length - 1]!, end = APRON_GRID.map((r) => r[r.length - 1]!);
    for (const s of [1, -1]) {
      for (let j = 0; j + 1 < foot.length; j++) { const a = foot[j]!, b = foot[j + 1]!; quad("under", [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [b[0], b[1], 0], [a[0], a[1], 0], [0, -1, 0]); }
      // the rear edge over the bogie turned in, the bulkhead ahead of the wheels
      for (let i = 0; i + 1 < end.length; i++) { const a = end[i]!, b = end[i + 1]!; quad("under", [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], [b[0], b[1], 0], [a[0], a[1], 0], [-e, -0.5, 0]); }
    }
  });
  m.scope("coupler", () => coupler(m, X, e, cube));
}

/** The Scharfenberg coupler: the plate with cone and cup, the contact boxes beside it, the red weather cloth over them, the hook, hoses. */
function coupler(m: MeshBuilder, X: At, e: number, cube: (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => void): void {
  // u to the viewer's right
  const at = (d: number, y: number, u: number): Vec3 => [X(d), y, -e * u];
  const y = 1.085;
  m.rod("couplerDark", at(1.14, y, 0), at(0.2, y, 0), 0.12, 10);
  cube("couplerDark", 0.45, 0.7, 0.9, 1.27, -0.2, 0.2);
  cube("couplerPlate", 0.02, 0.2, 0.92, 1.25, -0.255, 0.255);
  // cone at the viewer's left, cup at the right
  const cone = (d0: number, r0: number, d1: number, r1: number): void => {
    const a = ngon(12, r0, 0, e * 0.115, y), b = ngon(12, r1, 0, e * 0.115, y);
    if (X(d0) < X(d1)) m.sweep("couplerSteel", "x", a, X(d0), b, X(d1)); else m.sweep("couplerSteel", "x", b, X(d1), a, X(d0));
  };
  cone(0.0, 0.05, 0.03, 0.09);
  m.rod("frameBlack", at(0.021, y, 0.11), at(0.012, y, 0.11), 0.105, 14);
  m.rod("couplerSteel", at(0.013, y, 0.11), at(0.004, y, 0.11), 0.02, 6);
  cube("couplerSteel", 0.004, 0.02, y - 0.012, y + 0.012, -e * 0.0, -e * 0.1);
  for (const [u, v] of [[0, 1.2], [0, 0.965]] as const) m.rod("frameBlack", at(0.02, v, u), at(0.013, v, u), 0.022, 8);
  for (const k of [-1, 1]) {
    // the contact boxes with their warning triangles
    cube("couplerDark", 0.06, 0.42, 0.93, 1.235, k * 0.275, k * 0.42);
    const c = -e * k * 0.35;
    m.facets("signYellow", [[X(0.055), 0.985, c - 0.03], [X(0.055), 0.985, c + 0.03], [X(0.055), 1.04, c]], [e, 0, 0]);
    for (const v of [1.0, 1.17]) m.rod("couplerSteel", at(0.06, v, k * 0.3), at(0.048, v, k * 0.3), 0.012, 5);
    const run: Vec3[] = [at(0.4, 1.0, k * 0.4), at(0.45, 0.85, k * 0.47), at(0.7, 0.8, k * 0.42), at(1.05, 0.9, k * 0.35)];
    for (let i = 0; i + 1 < run.length; i++) m.rod("couplerDark", run[i]!, run[i + 1]!, 0.024, 6);
  }
  // the red cloth over the boxes, hanging down behind the right one
  cube("clothRed", 0.1, 0.5, 1.252, 1.275, -0.43, 0.43);
  const right = -e * 0.45;
  cube("clothRed", 0.3, 0.55, 1.0, 1.27, right - 0.012, right + 0.012);
  // the uncoupling lever hanging from the plate
  m.rod("steelPale", at(0.0, 0.93, 0.0), at(-0.03 + 0.05, 0.78, 0.13), 0.017, 6);
  m.rod("couplerDark", at(1.0, 1.27, -0.52), at(0.75, 1.27, -0.52), 0.1, 10);
}

/** The cab from the coupler's face to its joint with the body, X the place of d behind the coupler's face; `number` on the front (delivery paint) or the flank (Cityjet). */
export function drawDesiroNose(m: MeshBuilder, X: At, cityjet: boolean, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    skins(m, X, e, cityjet);
    flank(m, X, e, cityjet, number);
    face(m, X, e, cityjet, number);
    frontGear(m, X, e);
  });
}
