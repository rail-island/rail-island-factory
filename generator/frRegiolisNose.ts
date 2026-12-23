// The cab of the Regiolis (assets/sncf-regiolis/SOURCES.md), measured with cameras fitted jointly to
// four photographs: B 84549 (Montreuil-Bellay), B 83559 twice (Strasbourg), B 85075 (Paris-Est); most
// landmarks agree within 3 px, 2 - 4 cm. Heights above the rail, d metres behind the bumper's face, z
// across. The type was built with one nose moulding; the liveries differ in paint alone.
//
// Its surfaces: the windscreen in its black surround, leaning back 45 degrees and curved round to the
// seal line A - ST; the bonnet under it, one bulging panel hanging over the coupler's opening; the
// bumper round that trapezoid opening, creased where its face turns into the flank; the lamps' dark
// pointed housings between bonnet, bumper and flank; the flank behind the slanting seam A - LB - K - E,
// leaning in above the crease that climbs from the lamp to the cab door; the high dome, its cap and
// the shell behind it; the recessed cab door, up to the joint with the coach body.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

/**
 * The coach body: half width, skirt's hem, its top over the bogies, the kink where the side starts to
 * lean in, that slope's upper edge under the dark joint [y, z], the roof fairing over it from its foot
 * to its top, the floor of the roof's well between the fairings.
 */
export const BODY = { W: 1.425, B: 0.47, A: 0.845, S: 2.965, slope: [3.275, 1.337] as Pt, foot: [3.3, 1.33] as Pt, top: [3.67, 1.165] as Pt, floor: 3.42 } as const;
/** The cab door's jambs behind the bumper's face; the coach body starts at the second. */
export const JAMB: Pt = [2.46, 3.38];
export const JOIN = JAMB[1];
type At = (d: number) => number;

// ---------------------------------------------------------------------------
// tables

/** The windscreen's side edge, the seal line from the bonnet's corner A up to the trim's corner ST. */
const SEAL: Vec3[] = [[0.37, 2.35, 0.772], [0.68, 2.535, 0.8], [0.93, 2.715, 0.862], [1.13, 2.88, 0.925], [1.32, 3.04, 0.975], [1.565, 3.26, 1.03], [1.81, 3.47, 1.09]];
/** The screen's middle at the seal line's stations. */
const SCREEN_MIDDLE: Pt[] = [[0.18, 2.385], [0.385, 2.6], [0.6, 2.825], [0.79, 3.02], [0.97, 3.205], [1.225, 3.46], [1.5, 3.725]];
const SHARES: readonly number[] = [0, 0.27, 0.52, 0.72, 0.85, 0.93, 1];

/** The bonnet's columns: a place on its upper edge (the screen's foot, then the seam A - LT) and one on its lower edge (the lip over the coupler, then the lamp's upper edge), the bulge between them. */
const BONNET: ReadonlyArray<readonly [Vec3, Vec3, number]> = [
  [[0.18, 2.385, 0], [-0.02, 1.525, 0], 0.075],
  [[0.186, 2.384, 0.2], [-0.015, 1.525, 0.22], 0.075],
  [[0.22, 2.378, 0.41], [0.0, 1.525, 0.46], 0.072],
  [[0.28, 2.367, 0.59], [0.04, 1.535, 0.71], 0.068],
  [[0.325, 2.358, 0.69], [0.05, 1.62, 0.69], 0.06],
  [[0.37, 2.35, 0.772], [0.075, 1.71, 0.7], 0.055],
  [[0.38, 2.3, 0.825], [0.125, 1.79, 0.745], 0.045],
  [[0.392, 2.235, 0.895], [0.2, 1.87, 0.8], 0.032],
  [[0.404, 2.17, 0.965], [0.28, 1.94, 0.875], 0.02],
  [[0.413, 2.12, 1.018], [0.35, 2.015, 0.975], 0.008],
  [[0.42, 2.08, 1.06], [0.42, 2.08, 1.06], 0],
];
/** The lamp housing's lower edge under its upper one, column by column of the bonnet from the lip's corner to LT. */
const LAMP_LOW: Vec3[] = [[0.04, 1.525, 0.72], [0.08, 1.525, 0.81], [0.15, 1.54, 0.91], [0.24, 1.565, 1.0], [0.34, 1.605, 1.1], [0.43, 1.66, 1.185], [0.51, 1.725, 1.23], [0.59, 1.79, 1.26]];

/** The bumper, columns from the opening's crease round the corner to the seam LB - K - N - E, each from its top edge down to its hem and in under it. */
const BUMPER: Vec3[][] = [
  [[0.04, 1.495, 0.61], [0.035, 1.42, 0.685], [0.03, 1.31, 0.78], [0.02, 1.17, 0.755], [0.0, 1.0, 0.7], [-0.025, 0.76, 0.605], [-0.05, 0.53, 0.483], [0.0, 0.4, 0.475]],
  [[0.04, 1.52, 0.72], [0.042, 1.43, 0.79], [0.042, 1.31, 0.865], [0.036, 1.17, 0.86], [0.025, 1.0, 0.825], [0.01, 0.76, 0.76], [-0.005, 0.505, 0.665], [0.05, 0.41, 0.64]],
  [[0.15, 1.535, 0.91], [0.115, 1.43, 0.955], [0.1, 1.31, 0.99], [0.093, 1.17, 0.99], [0.085, 1.0, 0.965], [0.07, 0.76, 0.915], [0.045, 0.495, 0.82], [0.1, 0.42, 0.79]],
  [[0.34, 1.6, 1.1], [0.255, 1.45, 1.155], [0.215, 1.31, 1.17], [0.2, 1.17, 1.17], [0.185, 1.0, 1.135], [0.155, 0.77, 1.075], [0.105, 0.52, 0.995], [0.16, 0.455, 0.95]],
  [[0.51, 1.72, 1.23], [0.46, 1.53, 1.3], [0.4, 1.34, 1.325], [0.355, 1.17, 1.305], [0.315, 1.0, 1.262], [0.255, 0.77, 1.205], [0.19, 0.575, 1.16], [0.25, 0.52, 1.1]],
  [[0.59, 1.79, 1.26], [0.64, 1.59, 1.337], [0.64, 1.34, 1.345], [0.645, 1.17, 1.32], [0.64, 1.0, 1.278], [0.58, 0.78, 1.24], [0.5, 0.57, 1.205], [0.52, 0.53, 1.14]],
  [[0.73, 1.688, 1.31], [0.87, 1.585, 1.36], [0.92, 1.34, 1.322], [0.945, 1.17, 1.294], [0.965, 1.03, 1.27], [0.875, 0.8, 1.257], [0.78, 0.57, 1.24], [0.8, 0.53, 1.18]],
];

/** The flank's level lines from the seam back to the cab door's jamb, [d, y, z]; the first is the seal line carried over the cap's edge, the fourth the crease. */
const FLANK: Vec3[][] = [
  [[0.37, 2.35, 0.772], [0.68, 2.535, 0.8], [0.93, 2.715, 0.862], [1.13, 2.88, 0.925], [1.32, 3.04, 0.975], [1.565, 3.26, 1.03], [1.81, 3.47, 1.09], [2.1, 3.635, 1.05], [2.46, 3.775, 0.985]],
  [[0.42, 2.08, 1.06], [0.62, 2.17, 1.055], [0.9, 2.42, 1.105], [1.4, 2.8, 1.225], [1.85, 3.11, 1.285], [2.46, 3.29, 1.335]],
  [[0.5, 1.94, 1.165], [0.75, 2.13, 1.19], [0.9, 2.265, 1.212], [1.4, 2.64, 1.305], [1.85, 2.93, 1.35], [2.46, 3.12, 1.374]],
  [[0.59, 1.79, 1.26], [0.75, 1.97, 1.275], [0.9, 2.11, 1.3], [1.4, 2.47, 1.36], [1.85, 2.75, 1.392], [2.46, 2.955, 1.41]],
  [[0.73, 1.688, 1.31], [1.1, 1.93, 1.355], [1.5, 2.13, 1.385], [1.9, 2.28, 1.405], [2.46, 2.4, 1.42]],
  [[0.87, 1.585, 1.36], [1.1, 1.64, 1.368], [1.5, 1.7, 1.39], [1.9, 1.73, 1.41], [2.46, 1.75, 1.42]],
  [[0.92, 1.34, 1.322], [1.1, 1.34, 1.34], [1.5, 1.34, 1.38], [1.9, 1.34, 1.406], [2.46, 1.34, 1.42]],
  [[0.97, 1.03, 1.27], [1.1, 1.035, 1.298], [1.5, 1.045, 1.365], [1.9, 1.055, 1.402], [2.46, 1.065, 1.42]],
  [[0.875, 0.8, 1.257], [1.1, 0.795, 1.292], [1.5, 0.79, 1.36], [1.9, 0.79, 1.4], [2.46, 0.79, 1.42]],
  [[0.78, 0.57, 1.24], [1.1, 0.545, 1.28], [1.5, 0.53, 1.35], [1.9, 0.525, 1.395], [2.46, 0.52, 1.415]],
  [[0.8, 0.53, 1.18], [1.1, 0.5, 1.21], [1.5, 0.485, 1.28], [1.9, 0.48, 1.325], [2.46, 0.475, 1.345]],
];
const FLANK_COLUMNS: readonly number[] = [0, 0.09, 0.2, 0.33, 0.47, 0.6, 0.72, 0.86, 1];

/** The cap's rear edge across the roof, [y, z] from the middle to the side; the shell behind it keeps the section. */
const CAP_END = 2.6;
export const SHELL_END = 2.95;
const ARC: Pt[] = [[4.2, 0], [4.187, 0.24], [4.14, 0.47], [4.065, 0.67], [3.98, 0.81], [3.89, 0.905], [3.815, 0.965]];

// ---------------------------------------------------------------------------
// drawing on grids

export type Poly = readonly Pt[];
/** A triangle in [d, y, z] on the +Z half, its paint and its normal. */
export interface Face { mat: string; p: Vec3[]; n: Vec3 }
/** What a painted outline is drawn over: heights over the length seen from the side, or over the width seen from ahead. */
type View = "side" | "front";
/** A colour field: convex outlines in the view's plane. */
export interface Field { mat: string; polys: Poly[] }

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const norm = (u: Vec3): number => Math.hypot(u[0], u[1], u[2]);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A triangle facing out of the cab; none where it has no area. */
function outward(mat: string, a: Vec3, b: Vec3, c: Vec3, out: Face[]): void {
  const q = cross(minus(b, a), minus(c, a)), l = norm(q);
  if (l < 1e-6) return;
  const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const w: Vec3 = [mid[0] - Math.max(1.6, mid[0]), mid[1] - Math.min(2.6, Math.max(0.9, mid[1])), mid[2]];
  const k = q[0] * w[0] + q[1] * w[1] + q[2] * w[2] < 0 ? -1 / l : 1 / l;
  out.push({ mat, p: [a, b, c], n: [q[0] * k, q[1] * k, q[2] * k] });
}
/** The grid's cells, each split along its shorter diagonal; `paint` names the cell's colour ("" leaves it open). */
function cells(g: ReadonlyArray<readonly Vec3[]>, paint: (i: number, j: number) => string): Face[] {
  const out: Face[] = [];
  for (let i = 0; i + 1 < g.length; i++) for (let j = 0; j + 1 < g[i]!.length; j++) {
    const mat = paint(i, j);
    if (mat === "") continue;
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    if (norm(minus(a, c)) <= norm(minus(b, d))) { outward(mat, a, b, c, out); outward(mat, a, c, d, out); }
    else { outward(mat, a, b, d, out); outward(mat, b, c, d, out); }
  }
  return out;
}
/** Triangles drawn on side s, `proud` off their own plane. */
export function put(m: MeshBuilder, X: At, e: number, faces: readonly Face[], s: number): void {
  for (const t of faces) m.facets(t.mat, t.p.map((p): Vec3 => [X(p[0]), p[1], s * p[2]]), [-e * t.n[0], t.n[1], s * t.n[2]]);
}
function areaOf(p: Poly): number {
  let sum = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  return sum / 2;
}
/** The part of a convex outline on the left of a - b (`k` 1) or on its right (-1). */
function clip(poly: Poly, a: Pt, b: Pt, k: number): Pt[] {
  const dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * k, out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
    const f = dx * (p[1] - a[1]) - dy * (p[0] - a[0]), g = dx * (q[1] - a[1]) - dy * (q[0] - a[0]);
    if (f >= 0) out.push(p);
    if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
  }
  return out;
}
const apart = (p: Poly, q: Poly): boolean => {
  const lo = (r: Poly, k: 0 | 1): number => Math.min(...r.map((a) => a[k])), hi = (r: Poly, k: 0 | 1): number => Math.max(...r.map((a) => a[k]));
  return lo(p, 0) >= hi(q, 0) || lo(q, 0) >= hi(p, 0) || lo(p, 1) >= hi(q, 1) || lo(q, 1) >= hi(p, 1);
};
const turnedLeft = (p: Poly): Poly => (areaOf(p) >= 0 ? p : p.map((_, i): Pt => p[p.length - 1 - i]!));
const flatOf = (t: Face, view: View): Pt[] => t.p.map((p): Pt => (view === "side" ? [p[0], p[1]] : [p[2], p[1]]));
/** The place on t's plane over a point of the view, `proud` off it. */
function lift(t: Face, flat: Poly, whole: number, p: Pt, proud: number): Vec3 {
  const k1 = areaOf([flat[0]!, p, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, p]) / whole, k0 = 1 - k1 - k2;
  const at = (i: 0 | 1 | 2): number => t.p[0]![i] * k0 + t.p[1]![i] * k1 + t.p[2]![i] * k2 + t.n[i] * proud;
  return [at(0), at(1), at(2)];
}
function fan(t: Face, flat: Poly, whole: number, mat: string, q: Poly, proud: number, out: Face[]): void {
  for (let k = 1; k + 1 < q.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7)
    out.push({ mat, p: [q[0]!, q[k]!, q[k + 1]!].map((r) => lift(t, flat, whole, r, proud)), n: t.n });
}

/** The faces cut along the fields' outlines and painted in them: one surface, no colour over another; the first field holding a place names its colour. */
export function painted(faces: readonly Face[], view: View, fields: readonly Field[]): Face[] {
  const out: Face[] = [];
  for (const t of faces) {
    const flat = flatOf(t, view), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-6) { out.push(t); continue; }
    let rest: Poly[] = [turnedLeft(flat)], cut = false;
    for (const f of fields) for (const raw of f.polys) {
      const poly = turnedLeft(raw), next: Poly[] = [];
      for (const r of rest) {
        if (apart(r, poly)) { next.push(r); continue; }
        let q: Poly = r;
        const off: Poly[] = [];
        for (let k = 0; k < poly.length && q.length > 2; k++) {
          const a = poly[k]!, b = poly[(k + 1) % poly.length]!, o = clip(q, a, b, -1);
          if (o.length > 2 && Math.abs(areaOf(o)) > 1e-7) off.push(o);
          q = clip(q, a, b, 1);
        }
        if (q.length < 3 || Math.abs(areaOf(q)) < 1e-7) { next.push(r); continue; }
        cut = true;
        fan(t, flat, whole, f.mat, q, 0, out);
        for (const o of off) next.push(o);
      }
      rest = next;
    }
    if (!cut) out.push(t);
    else for (const r of rest) fan(t, flat, whole, t.mat, r, 0, out);
  }
  return out;
}
/** Convex outlines laid `proud` on the faces, cut along their folds. */
export function laid(faces: readonly Face[], view: View, mat: string, polys: readonly Poly[], proud: number): Face[] {
  const out: Face[] = [];
  for (const t of faces) {
    const flat = flatOf(t, view), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-5) continue;
    const own = turnedLeft(flat);
    for (const poly of polys) {
      if (apart(own, poly)) continue;
      let q: Poly = poly;
      for (let k = 0; k < 3 && q.length > 2; k++) q = clip(q, own[k]!, own[(k + 1) % 3]!, 1);
      if (q.length > 2 && Math.abs(areaOf(q)) > 1e-6) fan(t, flat, whole, mat, q, proud, out);
    }
  }
  return out;
}

/** Trapezoids between two edges that share their stations. */
export function between(low: Poly, high: Poly): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < low.length; i++) out.push([low[i]!, low[i + 1]!, high[i + 1]!, high[i]!]);
  return out;
}
/** Everything under an edge, down to y. */
export const below = (edge: Poly, y: number): Poly[] => between(edge.map((p): Pt => [p[0], y]), edge);
/** Everything behind a line running down, back to d. */
export const behind = (line: Poly, d: number): Poly[] => {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!; out.push([a, b, [d, b[1]], [d, a[1]]]); }
  return out;
};
export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const threes = (t: Poly): Poly[] => { const out: Poly[] = []; for (let i = 0; i + 2 < t.length; i += 3) out.push([t[i]!, t[i + 1]!, t[i + 2]!]); return out; };
const disc = (u: number, v: number, a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [u + a * Math.cos((i / n) * 2 * Math.PI), v + b * Math.sin((i / n) * 2 * Math.PI)]);
/** A line `w` wide through the points, piece by piece. */
export function ribbon(line: Poly, w: number): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / l) * (w / 2), v = ((b[0] - a[0]) / l) * (w / 2);
    out.push([[a[0] - u, a[1] - v], [b[0] - u, b[1] - v], [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// the surfaces

/** A place on a level line at d. */
function onLine(line: readonly Vec3[], d: number): Vec3 {
  let i = 0;
  while (i + 2 < line.length && line[i + 1]![0] < d) i++;
  const a = line[i]!, b = line[i + 1]!;
  return mix(a, b, (d - a[0]) / (b[0] - a[0]));
}
/** A place on the windscreen: share f of the half width, station k of the seal line. */
function screenPoint(f: number, k: number): Vec3 {
  const at = (r: number): Vec3 => {
    const o = SEAL[r]!, c = SCREEN_MIDDLE[r]!, g = Math.pow(Math.abs(f), 2.3);
    return [c[0] + (o[0] - c[0]) * g, c[1] + (o[1] - c[1]) * g, o[2] * f];
  };
  const i = Math.min(SEAL.length - 2, Math.floor(k));
  return mix(at(i), at(i + 1), k - i);
}
const SCREEN: Vec3[][] = SEAL.map((_, k) => SHARES.map((f) => screenPoint(f, k)));

const BONNET_ROWS: readonly number[] = [0, 0.16, 0.32, 0.52, 0.76, 1];
const BONNET_GRID: Vec3[][] = BONNET.map((c) => BONNET_ROWS.map((t): Vec3 => {
  const p = mix(c[0], c[1], t), b = 4 * t * (1 - t) * c[2];
  return [p[0] - b, p[1] + b * 0.25, p[2] + b * 0.35 * (p[2] > 0.3 ? 1 : p[2] / 0.3)];
}));
const BONNET_SKIN = cells(BONNET_GRID, () => "noseWhite");
const LAMP_GRID: Vec3[][] = LAMP_LOW.map((low, i): Vec3[] => { const top = BONNET[i + 3]![1]; return [top, mix(top, low, 0.5), low]; });
const LAMP_SKIN = cells(LAMP_GRID, () => "lampHousing");
/** Bumper face, and its flank behind the crease, painted apart. */
const BUMPER_SKIN = cells(BUMPER, () => "noseWhite");
const FLANK_GRID: Vec3[][] = FLANK_COLUMNS.map((g) => FLANK.map((line) => { const a = line[0]![0]; return onLine(line, a + (JAMB[0] - a) * g); }));
const FLANK_SKIN = cells(FLANK_GRID, () => "flank");

/** The cap from the screen's upper edge back over the dome: columns by share across, rows from the trim to the rear edge. */
const CAP: Vec3[][] = SHARES.map((f, j): Vec3[] => {
  const p = screenPoint(f, SEAL.length - 1), q: Vec3 = [CAP_END, ARC[j]![0], ARC[j]![1]], side1 = f * f * f;
  const ctrl: Vec3 = [p[0] + (q[0] - p[0]) * (0.42 + 0.02 * side1), p[1] + (q[1] - p[1]) * (0.93 - 0.29 * side1), p[2] + (q[2] - p[2]) * 0.4];
  const at = (t: number): Vec3 => mix(mix(p, ctrl, t), mix(ctrl, q, t), t);
  const edge = FLANK[0]!;
  // its side edge is the flank's upper line
  if (j === SHARES.length - 1) return [0, 0.05, 0.22, 0.42, 0.62, 0.82, 1].map((t): Vec3 => { const d = p[0] + (q[0] - p[0]) * t; return d > JAMB[0] ? mix(edge[8]!, q, (d - JAMB[0]) / (CAP_END - JAMB[0])) : onLine(edge, d); });
  return [0, 0.045, 0.2, 0.4, 0.6, 0.8, 1].map(at);
});
const CAP_SKIN = cells(CAP, (_, k) => (k === 0 ? "trim" : "cap"));

/** What a livery paints on the cab. */
export interface NosePaint {
  /** The flank's colour and the fields on it, seen from the side; the bumper's behind its crease. */
  flank: string;
  fields: readonly Field[];
  bumperFields: readonly Field[];
  /** The number under the bonnet's plate. */
  number: string;
  /** The livery's own marks, laid on the bonnet and the flank. */
  marks: (lay: NoseLayer) => void;
}
/** Lays outlines on the cab: `bonnet` in [u toward the viewer's right, y], `flank` in [u read from the left, y] about d. */
export interface NoseLayer {
  bonnet: (mat: string, polys: readonly Poly[], proud: number) => void;
  flank: (mat: string, polys: readonly Poly[], d: number, proud: number) => void;
}
/** A word's triangles, its middle at u. */
export function word(text: string, u: number, v: number, h: number, w: number, gap: number, stroke: number, slant = 0): Poly[] {
  return threes(strokeText(text, u - strokeWidth(text, w, gap) / 2, v, h, w, gap, false, stroke).map((t): Pt => [t[0] + (t[1] - v) * slant, t[1]]));
}

/** The crease where the bumper's face turns into its flank, [d, y] from the seam's corner K down to the hem. */
export const FENDER: Pt[] = [[0.87, 1.585], [0.52, 1.39], [0.355, 1.17], [0.315, 1.0], [0.255, 0.77], [0.19, 0.575], [0.17, 0.4]];

// ---------------------------------------------------------------------------
// drawing

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

/** The Alstom panel's lower edge under the screen, [z, y], and the panel. */
const PANEL_EDGE: Pt[] = [[0, 2.103], [0.25, 2.108], [0.42, 2.132], [0.56, 2.168], [0.69, 2.215], [0.74, 2.28], [0.772, 2.35]];
const PANEL: Field = { mat: "alstomPanel", polys: between(PANEL_EDGE, PANEL_EDGE.map((p): Pt => [p[0], 2.6])) };
/** The glass in its black surround: along the seal line's stations, shares of the half width. */
const screenMat = (k: number, j: number): string => (j < 4 && k < 6 ? "screenGlass" : "maskBlack");

function glazing(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) m.scope("windscreen", () => put(m, X, e, cells(SCREEN, screenMat), s));
  const on = (z: number, k: number, proud: number): Vec3 => {
    const i = Math.min(SEAL.length - 2, Math.floor(k)), w = SEAL[i]![2] + (SEAL[i + 1]![2] - SEAL[i]![2]) * (k - i), p = screenPoint(z / w, k);
    return [X(p[0] - proud * 0.72), p[1] + proud * 0.7, e * p[2]];
  };
  // the black foot and the tinted strip under the trim, on the glass; u toward the viewer's right
  const strip = (mat: string, u0: number, u1: number, k0: number, k1: number, proud: number): void => {
    for (let i = 0; i < 6; i++) {
      const a = u0 + ((u1 - u0) * i) / 6, b = u0 + ((u1 - u0) * (i + 1)) / 6;
      quad(m, mat, on(-a, k0, proud), on(-b, k0, proud), on(-b, k1, proud), on(-a, k1, proud), [e * 0.72, 0.7, 0]);
    }
  };
  m.scope("screen strips", () => {
    strip("maskBlack", -0.55, 0.55, 0.02, 0.3, 0.004);
    strip("screenTint", -0.62, 0.62, 5.1, 5.72, 0.006);
    strip("blindBar", -0.52, 0.6, 3.0, 3.1, 0.006);
  });
  m.scope("wiper", () => {
    const joint = on(0.36, 2.35, 0.07);
    m.rod("wiper", on(0.02, 0.12, 0), on(0.02, 0.12, 0.08), 0.035, 8);
    m.rod("wiper", on(0.02, 0.12, 0.07), joint, 0.014, 4);
    m.rod("wiper", on(0.1, 0.14, 0.07), on(0.42, 2.3, 0.07), 0.01, 4);
    m.rod("wiper", on(0.24, 0.85, 0.035), on(0.52, 4.1, 0.035), 0.014, 4);
    m.rod("wiper", joint, on(0.4, 2.5, 0.035), 0.012, 4);
  });
}

/** The lamps in their dark housings: seen from ahead a big round headlamp outside, the smaller cluster inside. */
function lamps(m: MeshBuilder, X: At, e: number, s: number): void {
  put(m, X, e, LAMP_SKIN, s);
  const on = (mat: string, z: number, y: number, a: number, b: number, n: number, proud: number): void => put(m, X, e, laid(LAMP_SKIN, "front", mat, [disc(z, y, a, b, n)], proud), s);
  on("lampRing", 1.03, 1.68, 0.108, 0.112, 16, 0.006); on("lampBowl", 1.03, 1.68, 0.09, 0.094, 16, 0.011); on("lampHead", 1.03, 1.68, 0.064, 0.068, 14, 0.016);
  on("lampRing", 0.812, 1.672, 0.082, 0.096, 14, 0.006); on("lampBowl", 0.812, 1.672, 0.07, 0.082, 14, 0.011); on("lampRed", 0.812, 1.672, 0.058, 0.068, 12, 0.016);
}

/** The bumper's opening: cheeks turned in from the crease, the dark space behind it, the bar across its foot. */
function opening(m: MeshBuilder, X: At, e: number): void {
  const rail = BUMPER[0]!, inner = rail.map((p): Vec3 => [p[0] + 0.2, p[1], Math.max(0.42, p[2] - 0.1)]);
  for (const s of [1, -1]) m.scope("cheek", () => {
    for (let j = 0; j < 6; j++) {
      const a = rail[j]!, b = rail[j + 1]!, c = inner[j + 1]!, d = inner[j]!;
      quad(m, "bumperCheek", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(c[0]), c[1], s * c[2]], [X(d[0]), d[1], s * d[2]], [e * 0.35, 0, -s]);
      quad(m, "recessDark", [X(d[0]), d[1], s * d[2]], [X(c[0]), c[1], s * c[2]], [X(0.95), c[1], s * c[2]], [X(0.95), d[1], s * d[2]], [0, 0, -s]);
    }
  });
  m.scope("recess", () => {
    quad(m, "recessDark", [X(0.95), 0.5, -0.8], [X(0.95), 0.5, 0.8], [X(0.95), 1.56, 0.8], [X(0.95), 1.56, -0.8], [e, 0, 0]);
    quad(m, "recessDark", [X(-0.018), 1.525, -0.62], [X(-0.018), 1.525, 0.62], [X(0.95), 1.55, 0.7], [X(0.95), 1.55, -0.7], [0, -1, 0]);
    for (const s of [1, -1]) quad(m, "recessDark", [X(0.055), 1.516, s * 0.54], [X(0.055), 1.516, s * 0.735], [X(0.6), 1.516, s * 0.85], [X(0.6), 1.516, s * 0.54], [0, -1, 0]);
  });
  m.scope("bumper bar", () => {
    const f = (d: number, y: number, z: number): Vec3 => [X(d), y, z], z = 0.483;
    quad(m, "noseWhite", f(-0.055, 0.53, -z), f(-0.055, 0.53, z), f(-0.005, 0.4, 0.475), f(-0.005, 0.4, -0.475), [e, -0.35, 0]);
    quad(m, "bumperCheek", f(-0.055, 0.53, -z), f(-0.055, 0.53, z), f(0.2, 0.545, 0.42), f(0.2, 0.545, -0.42), [0, 1, 0]);
    quad(m, "recessDark", f(0.2, 0.545, -0.42), f(0.2, 0.545, 0.42), f(0.95, 0.545, 0.7), f(0.95, 0.545, -0.7), [0, 1, 0]);
    for (const s of [1, -1]) quad(m, "seamDark", f(-0.059, 0.531, s * (z - 0.012)), f(-0.059, 0.531, s * z), f(-0.009, 0.4, s * 0.475), f(-0.009, 0.4, s * 0.463), [e, -0.35, 0]);
  });
}

/** The Scharfenberg coupler with its cable box and hoses in the opening; the coupling plane 0.2 m ahead of the bumper. */
export const REACH = 0.2;
function coupler(m: MeshBuilder, X: At, e: number): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * z0, e * z1), Math.max(e * z0, e * z1));
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, e * z];
  m.scope("coupler", () => {
    const head: Array<[number, number]> = [[-0.25, 0.86], [-0.19, 0.8], [0.19, 0.8], [0.25, 0.86], [0.25, 1.1], [0.19, 1.165], [-0.19, 1.165], [-0.25, 1.1]];
    const x = [X(-REACH + 0.05), X(0.0)];
    m.sweep("couplerSteel", "x", head, Math.min(x[0]!, x[1]!), head, Math.max(x[0]!, x[1]!));
    for (const k of [1, -1]) {
      const cx = [X(-REACH), X(-REACH + 0.06)], ring = ngon(12, 0.1, 0, e * k * 0.115, 0.985);
      m.sweep(k > 0 ? "couplerDark" : "couplerPale", "x", ring, Math.min(cx[0]!, cx[1]!), ring, Math.max(cx[0]!, cx[1]!));
    }
    cube("couplerDark", 0.0, 0.9, 0.9, 1.1, -0.12, 0.12);
    // the cable box over the head, silver, with its yellow plates
    const drum = ngon(10, 0.075, 0, 1.262, 0).map((p): [number, number] => [p[0], p[1]]);
    m.sweep("couplerPale", "z", drum.map((p): [number, number] => [X(0.02) + p[0] - 1.262, 1.262 + p[1]]), -0.33, drum.map((p): [number, number] => [X(0.02) + p[0] - 1.262, 1.262 + p[1]]), 0.33);
    for (const z of [-0.17, 0, 0.17]) cube(z === 0 ? "plateBlue" : "plateYellow", -0.057, -0.055, 1.235, 1.29, z - 0.028, z + 0.028);
    cube("couplerDark", 0.05, 0.7, 1.24, 1.29, -0.28, 0.28);
    // hoses beside the head, the uncoupling lever, brackets in the dark
    m.rod("hose", at(0.1, 1.3, 0.3), at(-0.02, 1.12, 0.38), 0.026, 6); m.rod("hose", at(-0.02, 1.12, 0.38), at(0.05, 0.86, 0.36), 0.026, 6); m.rod("hose", at(0.05, 0.86, 0.36), at(0.3, 0.72, 0.2), 0.026, 6);
    m.rod("hose", at(0.15, 1.28, -0.34), at(0.02, 1.05, -0.42), 0.022, 6); m.rod("hose", at(0.02, 1.05, -0.42), at(0.2, 0.72, -0.36), 0.022, 6);
    m.rod("couplerSteel", at(-0.12, 0.84, 0.02), at(-0.08, 0.6, -0.12), 0.022, 6);
    m.rod("couplerSteel", at(-0.1, 0.9, 0.22), at(-0.1, 0.9, 0.44), 0.018, 6);
    m.rod("hoseRed", at(-0.06, 1.22, -0.2), at(-0.06, 1.12, -0.2), 0.03, 6);
    cube("couplerDark", 0.35, 0.8, 0.75, 1.25, 0.35, 0.58); cube("couplerDark", 0.35, 0.8, 0.75, 1.25, -0.58, -0.35);
    cube("caseGrey", 0.1, 0.5, 1.42, 1.5, -0.3, 0.3);
  });
  m.scope("plough", () => {
    // the obstacle deflector's plate behind the bumper's foot, its stays
    for (const s of [1, -1]) {
      const a: Vec3 = [X(0.62), 0.24, 0], b: Vec3 = [X(0.8), 0.24, s * 0.9], c: Vec3 = [X(0.78), 0.47, s * 0.9], d: Vec3 = [X(0.56), 0.47, 0];
      quad(m, "plough", a, b, c, d, [e, 0, s * 0.18]);
      const b1: Vec3 = [X(0.86), 0.24, s * 0.9], a1: Vec3 = [X(0.68), 0.24, 0];
      quad(m, "plough", a, b, b1, a1, [0, -1, 0]);
      const c1: Vec3 = [X(0.84), 0.47, s * 0.9], d1: Vec3 = [X(0.62), 0.47, 0];
      quad(m, "plough", a1, b1, c1, d1, [-e, 0, 0]);
      quad(m, "plough", b, b1, c1, c, [0, 0, s]);
      cube("under", 0.8, 1.5, 0.36, 0.52, s * 0.62, s * 0.74);
    }
  });
}

/** The recessed cab door between its jambs, the shell over it, the steps under it. */
const LEAF_Z = 1.315;
/** The leaf's section, leaning in at the top with the car's side: [y, z]. */
const LEAF: Pt[] = [[1.1, LEAF_Z], [2.93, LEAF_Z], [3.25, 1.235]];
/** The droplight's span and heights in the leaf. */
export const DROPLIGHT = [2.72, 2.98, 1.98, 2.8] as const;
function cabDoor(m: MeshBuilder, X: At, e: number, s: number): void {
  const [d0, d1] = JAMB, S = BODY.S, W = 1.42, [ys, zs] = BODY.slope;
  const v = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
  m.scope("cab door", () => {
    // jambs: their faces in the side's plane, their inner cheeks
    for (const j of [[d0, d0 + 0.07, 1], [d1 - 0.07, d1, -1]] as Array<[number, number, number]>) {
      const inner = j[2] > 0 ? j[1] : j[0];
      quad(m, "jamb", v(j[0], 1.065, W), v(j[1], 1.065, W), v(j[1], S, W), v(j[0], S, W), [0, 0, s]);
      quad(m, "jamb", v(j[0], S, W), v(j[1], S, W), v(j[1], ys, zs), v(j[0], ys, zs), [0, 0.27, s]);
      quad(m, "jamb", v(inner, 1.065, W), v(inner, 1.065, LEAF_Z), v(inner, S, LEAF_Z), v(inner, S, W), [-e * j[2], 0, 0]);
      quad(m, "jamb", v(inner, S, W), v(inner, S, LEAF_Z), v(inner, ys, 1.23), v(inner, ys, zs), [-e * j[2], 0, 0]);
      m.rod("handrail", v(inner + j[2] * 0.045, 1.2, 1.4), v(inner + j[2] * 0.045, 2.9, 1.4), 0.014, 6);
    }
    // the first jamb's edge where the flank runs into it a little lower
    quad(m, "jamb", v(d0, 1.065, W), v(d0, 1.065, 1.36), v(d0, S, 1.36), v(d0, S, W), [e, 0, 0]);
    quad(m, "jamb", v(d0, S, W), v(d0, S, 1.36), v(d0, ys, 1.28), v(d0, ys, zs), [e, 0, 0]);
    const a = d0 + 0.07, b = d1 - 0.07;
    for (let i = 0; i < 2; i++) { const p = LEAF[i]!, q = LEAF[i + 1]!; quad(m, "cabDoor", v(a, p[0], p[1]), v(b, p[0], p[1]), v(b, q[0], q[1]), v(a, q[0], q[1]), [0, i * 0.24, s]); }
    quad(m, "jamb", v(a, 1.1, LEAF_Z), v(b, 1.1, LEAF_Z), v(b, 1.065, W), v(a, 1.065, W), [0, 1, 0]);
    // the narrow droplight, the handle's hollow, the lock's plate
    const on = (mat: string, r: Poly, z: number): void => { const pts: Vec3[] = []; for (let k = 1; k + 1 < r.length; k++) for (const i of [0, k, k + 1]) pts.push(v(r[i]![0], r[i]![1], LEAF_Z + z)); m.facets(mat, pts, [0, 0, s]); };
    on("maskBlack", rect(DROPLIGHT[0] - 0.05, DROPLIGHT[1] + 0.05, DROPLIGHT[2] - 0.05, DROPLIGHT[3] + 0.05), 0.004); on("cabGlass", rect(DROPLIGHT[0], DROPLIGHT[1], DROPLIGHT[2], DROPLIGHT[3]), 0.009);
    on("jamb", rect(DROPLIGHT[0] - 0.05, DROPLIGHT[1] + 0.05, 1.84, 1.93), 0.012);
    on("seamDark", rect(2.62, 3.22, 1.36, 1.44), 0.004); on("caseGrey", rect(2.68, 3.16, 1.14, 1.3), 0.004);
    m.rod("handrail", v(2.7, 1.42, 1.35), v(3.0, 1.52, 1.35), 0.016, 6);
    // the sole bar under the door with its two steps in a dark opening
    quad(m, "skirtG", v(d0, 0.93, W), v(d1, 0.93, W), v(d1, 1.065, W), v(d0, 1.065, W), [0, 0, s]);
    block(m, "skirtG", Math.min(X(d0 + 0.002), X(d0 + 0.17)), Math.max(X(d0 + 0.002), X(d0 + 0.17)), 0.479, 0.932, ...side(s, 1.17, W));
    block(m, "recessDark", Math.min(X(d0 + 0.165), X(3.115)), Math.max(X(d0 + 0.165), X(3.115)), 0.482, 0.94, ...side(s, 1.1, 1.18));
    for (const y of [0.47, 0.72, 0.89]) block(m, y === 0.72 ? "skirtG" : "stepPlate", Math.min(X(d0 + 0.17), X(3.12)), Math.max(X(d0 + 0.17), X(3.12)), y, y + 0.035, ...side(s, 1.17, y === 0.72 ? 1.19 : W + 0.01));
    block(m, "skirtG", Math.min(X(3.09), X(3.13)), Math.max(X(3.09), X(3.13)), 0.478, 0.95, ...side(s, 1.176, W));
  });
}

/** The roof fairing's top edge behind the cap, [d, y, z]; the car's fairing goes on from the joint. */
export const EDGE: Vec3[] = [[JAMB[0], 3.775, 0.985], [CAP_END, 3.815, 0.965], [SHELL_END, 3.845, 0.965], [JOIN, 3.845, 0.99]];
function shell(m: MeshBuilder, X: At, e: number): void {
  const foot = (d: number): Vec3 => [d, d === JAMB[0] ? 3.29 : BODY.foot[0], d === JAMB[0] ? 1.335 : BODY.foot[1]];
  const strip = EDGE.map((q): Vec3[] => { const p = foot(q[0]), c = mix(p, q, 0.5); return [p, [c[0], c[1] + 0.02, c[2] + 0.025], q]; });
  // the flank ends straight there
  strip[0]![1] = mix(foot(JAMB[0]), EDGE[0]!, 0.5);
  const dome = ARC.map((p, j): Vec3[] => [[CAP_END, p[0], p[1]], [SHELL_END, p[0] + (j === ARC.length - 1 ? 0.03 : 0.004), p[1]]]);
  for (const s of [1, -1]) m.scope("shell", () => {
    put(m, X, e, cells(strip, () => "fairing"), s); put(m, X, e, cells(dome, () => "fairing"), s);
    // the dark joint over the door, the fairing's inner wall behind the dome
    const v = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
    quad(m, "seamDark", v(JAMB[0], 3.275, 1.337), v(JOIN, 3.275, 1.337), v(JOIN, 3.315, 1.312), v(JAMB[0], 3.315, 1.312), [0, 0.1, s]);
    quad(m, "seamDark", v(JAMB[0], 3.275, 1.337), v(JOIN, 3.275, 1.337), v(JOIN, 3.25, 1.2), v(JAMB[0], 3.25, 1.2), [0, -1, 0]);
    quad(m, "roofG", v(SHELL_END, 3.845, 0.965), v(JOIN, 3.845, 0.99), v(JOIN, BODY.floor, 0.95), v(SHELL_END, BODY.floor, 0.93), [0, 0, -s]);
  });
  m.scope("shell wall", () => {
    const pts: Vec3[] = [], ring = [...ARC.map((p): Pt => [p[1], p[0]]), [0.965, BODY.floor] as Pt];
    for (let i = 0; i + 1 < ring.length; i++) for (const s of [1, -1]) pts.push([X(SHELL_END), BODY.floor, 0], [X(SHELL_END), ring[i]![1], s * ring[i]![0]], [X(SHELL_END), ring[i + 1]![1], s * ring[i + 1]![0]]);
    m.facets("roofG", pts, [-e, 0, 0]);
    quad(m, "roofG", [X(SHELL_END), BODY.floor, -0.95], [X(JOIN), BODY.floor, -0.95], [X(JOIN), BODY.floor, 0.95], [X(SHELL_END), BODY.floor, 0.95], [0, 1, 0]);
  });
}

/** The dome's lamp behind its clear cover and the three air slots under it. */
function domeLamp(m: MeshBuilder, X: At, e: number): void {
  const on = (mat: string, polys: readonly Poly[], proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(CAP_SKIN, "front", mat, polys.map((p) => turnedLeft(p.map((q): Pt => [-e * s * q[0], q[1]]))), proud), s); };
  m.scope("dome lamp", () => {
    on("domeGlass", [[[-0.27, 4.045], [-0.24, 3.905], [0.13, 3.905], [0.3, 4.045]]], 0.006);
    on("lampRing", [disc(0.02, 3.977, 0.075, 0.058, 14)], 0.01); on("lampHead", [disc(0.02, 3.977, 0.06, 0.046, 14)], 0.014);
    for (const u of [-0.21, -0.1, 0.01]) on("seamDark", [[[u + 0.015, 3.81], [u + 0.085, 3.81], [u + 0.1, 3.88], [u, 3.88]]], 0.006);
  });
}

/** The cab from the bumper to its joint with the coach body, X the place of d behind the bumper's face. */
export function drawRegiolisNose(m: MeshBuilder, X: At, paint: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    const bonnet = painted(BONNET_SKIN, "front", [PANEL]);
    const bumper = painted(BUMPER_SKIN, "side", paint.bumperFields);
    const flank = painted(FLANK_SKIN.map((t): Face => ({ mat: paint.flank, p: t.p, n: t.n })), "side", paint.fields);
    for (const s of [1, -1]) {
      m.scope("bonnet", () => put(m, X, e, bonnet, s));
      m.scope("bumper", () => put(m, X, e, bumper, s));
      m.scope("flank", () => put(m, X, e, flank, s));
      m.scope("cap", () => put(m, X, e, CAP_SKIN, s));
      m.scope("lamps", () => lamps(m, X, e, s));
      m.scope("seams", () => {
        const line = (faces: readonly Face[], view: View, mat: string, pts: Poly, w: number): void => put(m, X, e, laid(faces, view, mat, ribbon(pts, w).map(turnedLeft), 0.004), s);
        // the slanting seam behind the bonnet, the lamp and the bumper; the flank's own level seam
        line(FLANK_SKIN, "side", "seamDark", [[0.38, 2.35], [0.43, 2.08], [0.6, 1.79], [0.88, 1.585], [0.98, 1.03], [0.79, 0.57], [0.79, 0.4]], 0.018);
        line(FLANK_SKIN, "side", "seamDark", [[0.98, 1.035], [2.46, 1.068]], 0.012);
        // the panel's two joints
        line(BONNET_SKIN, "front", "seamDark", [[0.23, 2.38], [0.21, 2.11]], 0.008);
      });
      m.scope("linings", () => {
        // under the flank's upper edge and the lamp's lower one, where the skins meet on other stations
        const under = (line: readonly Vec3[], d: number, y: number): void => {
          for (let i = 0; i + 1 < line.length; i++) {
            const a = line[i]!, b = line[i + 1]!;
            quad(m, "seamDark", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(b[0] + d), b[1] - y, s * b[2]], [X(a[0] + d), a[1] - y, s * a[2]], [e * 0.3, 0.1, s]);
          }
        };
        under(FLANK[0]!, 0.01, 0.07); under(LAMP_LOW, 0.03, 0.05);
      });
      m.scope("hatch", () => {
        for (const r of [ribbon([[1.55, 1.22], [1.87, 1.22], [1.87, 1.465], [1.55, 1.465], [1.55, 1.22]], 0.01), ribbon([[1.3, 0.93], [1.35, 0.93]], 0.03)]) put(m, X, e, laid(FLANK_SKIN, "side", "seamDark", r.map(turnedLeft), 0.005), s);
        put(m, X, e, laid(FLANK_SKIN, "side", "plugGreen", [rect(1.69, 1.73, 1.3, 1.38)], 0.005), s);
        put(m, X, e, laid(BUMPER_SKIN, "side", "seamDark", [rect(0.6, 0.63, 1.38, 1.46)], 0.006), s);
      });
      cabDoor(m, X, e, s);
    }
    shell(m, X, e);
    glazing(m, X, e);
    domeLamp(m, X, e);
    opening(m, X, e);
    coupler(m, X, e);
    m.scope("floor", () => {
      // the cab's floor inside the hems
      const hem: Vec3[] = [...BUMPER.map((c) => c[7]!), ...FLANK_GRID.slice(1).map((c) => c[10]!)];
      for (const s of [1, -1]) for (let i = 0; i + 1 < hem.length; i++) {
        const a = hem[i]!, b = hem[i + 1]!;
        quad(m, "under", [X(a[0]), a[1], s * a[2]], [X(b[0]), b[1], s * b[2]], [X(b[0]), b[1], 0], [X(a[0]), a[1], 0], [0, -1, 0]);
      }
      // over the steps and the bogie it lies higher, behind a wall down to the hem
      quad(m, "under", [X(JAMB[0]), 0.475, -1.345], [X(JAMB[0]), 0.475, 1.345], [X(JAMB[0]), 0.945, 1.415], [X(JAMB[0]), 0.945, -1.415], [-e, 0, 0]);
      quad(m, "under", [X(JAMB[0]), 0.945, -1.415], [X(JAMB[0]), 0.945, 1.415], [X(JOIN), 0.945, 1.415], [X(JOIN), 0.945, -1.415], [0, -1, 0]);
    });
    m.scope("cab inside", () => {
      // the driver's desk and the wall behind the seat, dark behind the glass
      const wall = X(2.2);
      block(m, "cabInside", wall - 0.02, wall + 0.02, 1.2, 3.55, -0.85, 0.85);
      block(m, "cabInside", Math.min(X(0.65), X(1.15)), Math.max(X(0.65), X(1.15)), 1.2, 2.22, -0.65, 0.65);
      block(m, "cabSeat", Math.min(X(1.6), X(1.75)), Math.max(X(1.6), X(1.75)), 1.4, 2.6, -0.24, 0.24);
      block(m, "cabSeat", Math.min(X(1.62), X(1.72)), Math.max(X(1.62), X(1.72)), 2.62, 2.85, -0.14, 0.14);
    });
    m.scope("marks", () => {
      const front = (mat: string, polys: readonly Poly[], proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(BONNET_SKIN, "front", mat, polys.map((p) => turnedLeft(p.map((q): Pt => [-e * s * q[0], q[1]]))), proud), s); };
      const flankSide = (mat: string, polys: readonly Poly[], d: number, proud: number): void => { for (const s of [1, -1]) put(m, X, e, laid(FLANK_SKIN, "side", mat, polys.map((p) => turnedLeft(p.map((q): Pt => [d - s * e * q[0], q[1]]))), proud), s); };
      // the builder's roundel and name
      const ring: Poly[] = Array.from({ length: 18 }, (_, i): Pt[] => { const a = (i / 18) * 2 * Math.PI, b = ((i + 1) / 18) * 2 * Math.PI, o = 0.092; const r = (t: number): number => 0.052 + 0.014 * Math.cos(t - 0.8); return [[r(a) * Math.cos(a), 2.275 + r(a) * Math.sin(a)], [o * Math.cos(a), 2.275 + o * Math.sin(a)], [o * Math.cos(b), 2.275 + o * Math.sin(b)], [r(b) * Math.cos(b), 2.275 + r(b) * Math.sin(b)]]; });
      front("roundel", ring, 0.005);
      front("roundel", word("ALSTOM", 0, 2.125, 0.045, 0.038, 0.012, 0.009), 0.005);
      front("print", word(paint.number, -0.36, 1.55, 0.115, 0.055, 0.017, 0.014, 0.12), 0.005);
      paint.marks({ bonnet: front, flank: flankSide });
    });
  });
}
