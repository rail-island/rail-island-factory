// The nose of the Renfe S-130 (Talgo 250 "Patito"), from its tip to behind the cab: the tall coupler
// hatch, half round below and flush with the nose under the lamps, the hood rising over the louvred
// grille through the raked windscreen into the roof, the one ridge that runs from the hatch's corner
// round the flank and up the dark seam to the roof's edge. See docs/models/spain-trains.md.
//
// Measured with cameras fitted together to six photographs (assets/renfe-s130/SOURCES.md): 130 031 at
// Bilbao, 01 at Chamartin and at Alicante, 03 at the Estacion de Francia, 034 at Girona, the set at
// Valladolid; 48 points and their mirror images, mostly within 2 px of 1280 px pictures, scaled to
// the 2.95 m body and 20 m over the couplings. Published against measured: crown 4.0 m, 3.99.
// d metres run back from the tip, y up from the rail, z out from the centre line:
//   hatch: middle d 0 y 0.9 - 1.2, foot d 0.27 y 0.52, top seam's bends d 0.46 y 1.42 z 0.58, its
//     corners d 0.49 y 1.24 z 1.02; coupler hole y 0.79
//   headlamp d 0.73 y 1.50 z 0.75, d 1.62 y 1.84 z 0.96, d 2.03 y 1.83 z 1.23, d 1.79 y 1.54 z 1.26
//   grille d 1.49 - 2.05, z 0.43; hood's crease d 2.17 y 2.26 z 0, d 2.23 y 2.17 z 0.95, d 2.56 y 1.82 z 1.44
//   windscreen d 2.93 y 2.65 z 0.64 to d 3.87 y 3.43 z 0.73; lamp pane d 3.92 y 3.46 to d 4.52 y 3.77, z 0.72
//   side window d 2.96 y 2.61 z 1.05, d 3.96 y 3.37 z 1.09, d 4.29 y 3.11 z 1.47
//   dark seam d 2.56 y 1.82, d 3.5 y 2.26, d 4.1 y 2.67, d 4.89 y 3.28, over the roof at d 5.35
//   stripes' front ends d 1.25 y 0.97 and 0.87, level from d 4.49; bogie's wheels d 4.29 and 7.15
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y], from
// above [z, d] or from ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerp, type Pt } from "./sliceLoft.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";

type At = (d: number) => number;

/** The power car's section behind the nose: half width, widest height, shoulder, crown, the sides' lower edge over the bogies and the skirts' foot. */
export const BODY = { W: 1.475, Y: 1.02, S: 3.28, C: 4.0, lean: 0.965, A: 1.0, B: 0.55, roofPower: 2.2, arc: 8 } as const;
/** Where the nose ends: behind the seam over the roof. */
export const JOIN = 5.6;
/** The leading bogie's centre behind the tip, and where the skirt ends ahead of it. */
export const NOSE_BOGIE = 5.72;
/** The skirt's slanted rear edge ahead of the leading wheels, its foot and its top. */
const SLANT: Pt = [3.2, 3.58];
/** The sides' half widths at the skirts' foot and at the lower edge over the bogies, over W (the kit body's `tiltSection`). */
export const SKIRT_W = { wl: 0.98, wa: 0.995 } as const;

/** A smooth (monotone cubic) curve through a table [x, v], held past its ends. */
export function smooth(t: readonly Pt[]): (x: number) => number {
  const n = t.length, xs = t.map((p) => p[0]), vs = t.map((p) => p[1]);
  const dl = xs.slice(1).map((x, i) => (vs[i + 1]! - vs[i]!) / (x - xs[i]!));
  const m = xs.map((_, i) => {
    if (i === 0) return dl[0]!;
    if (i === n - 1) return dl[n - 2]!;
    const [a, b] = [dl[i - 1]!, dl[i]!];
    if (a * b <= 0) return 0;
    const [h0, h1] = [xs[i]! - xs[i - 1]!, xs[i + 1]! - xs[i]!];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return (x) => {
    if (x <= xs[0]!) return vs[0]!;
    if (x >= xs[n - 1]!) return vs[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i]! + (s3 - 2 * s2 + s) * h * m[i]! + (3 * s2 - 2 * s3) * vs[i + 1]! + (s3 - s2) * h * m[i + 1]!;
  };
}

// ---------------------------------------------------------------------------
// the surface: d behind the tip, u round the section - 0 the crown, 1 the ridge, 2 the widest
// height, 3 the white side's lower edge, 4 the centre line below

/** Where the sections behind the hatch begin; the hatch ahead of it is a wall and a lid (`hatch`). */
const HATCH = 0.46;
const TIP = 1.05;
const TOP = smooth([[0, TIP], [0.004, 1.13], [0.02, 1.2], [0.05, 1.26], [0.1, 1.31], [0.2, 1.365], [0.32, 1.405], [0.46, 1.455], [0.7, 1.565], [1, 1.695], [1.49, 1.905], [2.05, 2.19], [2.17, 2.255], [2.45, 2.39], [2.7, 2.52], [2.93, 2.7], [3.4, 3.095], [3.87, 3.49], [4.2, 3.69], [4.52, 3.825], [4.9, 3.925], [5.35, 3.985], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, TIP], [0.004, 0.97], [0.02, 0.88], [0.05, 0.8], [0.1, 0.71], [0.18, 0.61], [0.27, 0.53], [0.36, 0.5], [0.6, 0.49], [1.1, 0.51], [2, 0.53], [JOIN, 0.53]]);
const HALF = smooth([[0, 0], [0.004, 0.13], [0.02, 0.28], [0.05, 0.43], [0.1, 0.58], [0.2, 0.765], [0.32, 0.905], [0.49, 1.03], [0.7, 1.11], [1, 1.195], [1.4, 1.285], [1.8, 1.355], [2.2, 1.41], [2.56, 1.445], [3.3, 1.47], [4, BODY.W], [JOIN, BODY.W]]);
const WAIST = smooth([[0, TIP], [0.5, 1.08], [2, 1.1], [3.4, 1.1], [4.49, BODY.Y], [JOIN, BODY.Y]]);
/** The ridge: from the hatch's corner along the flank to the hood's crease, up the dark seam, the roof's edge. */
export const RIDGE = smooth([[0, TIP], [0.1, 1.13], [0.3, 1.2], [0.49, 1.24], [0.7, 1.275], [1, 1.335], [1.4, 1.43], [1.8, 1.55], [2.2, 1.695], [2.56, 1.825], [2.9, 1.965], [3.2, 2.105], [3.5, 2.265], [3.8, 2.455], [4.1, 2.675], [4.4, 2.92], [4.65, 3.115], [4.89, BODY.S], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 1], [0.5, 0.995], [2.5, 0.99], [4, 0.985], [4.89, BODY.lean], [JOIN, BODY.lean]]);
/** The top's section, y = (1 - t^n)^(1/m): the hood falls flat and meets the ridge at an angle, the cab and the roof stand round on it. */
const FLAT = smooth([[0, 2.4], [0.46, 2.8], [0.8, 3.8], [1.1, 4], [2, 4], [2.9, 3.6], [4, 3.3], [4.9, 2.4], [5.35, BODY.roofPower], [JOIN, BODY.roofPower]]);
const EDGE = smooth([[0, 2.2], [0.2, 1.4], [0.46, 1], [2, 1.03], [2.4, 1.25], [2.9, 1.8], [3.6, 2.3], [4.9, BODY.roofPower], [JOIN, BODY.roofPower]]);
const BELLY = smooth([[0, 2.1], [0.27, 2.15], [0.6, 2.3], [1.2, 2.8], [JOIN, 3]]);
/** The side's lower edge, half width and height: behind the hatch the section stands open below; the skirt ends in a slant ahead of the leading wheels, then the edge runs on over the bogie. */
const FOOT_Z = smooth([[0.4, 0.72], [0.8, 0.98], [1.2, 1.15], [1.7, 1.29], [2.2, 1.375], [2.6, 1.42], [SLANT[0], 1.445], [SLANT[1], 1.45], [4.5, BODY.W * SKIRT_W.wa], [JOIN, BODY.W * SKIRT_W.wa]]);
const footY = (d: number): number => lerp([[0, 0.56], [SLANT[0], 0.55], [SLANT[1], 0.925], [4.5, BODY.A], [JOIN, BODY.A]], d);

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), yr = RIDGE(d);
  if (u <= 1) {
    // even steps round the superellipse, whatever its two powers
    const a = (u * Math.PI) / 2, t = Math.sin(a) ** (2 / FLAT(d));
    return [yr + (TOP(d) - yr) * Math.max(0, 1 - t ** FLAT(d)) ** (1 / EDGE(d)), w * lean * t];
  }
  const y = WAIST(d);
  if (u <= 2) return [yr + (y - yr) * (u - 1), w * (lean + (1 - lean) * (u - 1))];
  const n = 2 / BELLY(d), y0 = BOTTOM(d);
  // round the hatch's underside to the centre line at the front; straight down the side to its open edge behind it
  const s = Math.max(0, Math.min(1, (d - HATCH) / 0.34)), k = s * s * (3 - 2 * s);
  const b = ((u <= 3 ? (u - 2) * 0.63 : 0.63 + 0.37 * (u - 3)) * Math.PI) / 2;
  const round: Pt = [y - (y - y0) * Math.sin(b) ** n, w * Math.max(0, Math.cos(b)) ** n];
  const v = Math.min(1, u - 2), open: Pt = [y + (footY(d) - y) * v, u <= 3 ? w + (FOOT_Z(d) - w) * v ** (d > 4 ? 1 : 2) : FOOT_Z(d) * (4 - u)];
  return [round[0] + (open[0] - round[0]) * k, round[1] + (open[1] - round[1]) * k];
}
export function nosePoint(u: number, d: number): Vec3 { const [y, z] = section(u, d); return [d, y, z]; }

/** The hatch's front, from the rounded sections under its middle: how far back it stands at (z, y). */
function wall(z: number, y: number): number {
  let a = 0, b = HATCH;
  for (let k = 0; k < 40; k++) {
    const d = (a + b) / 2, p = BELLY(d), v = Math.max(0, WAIST(d) - y) / (WAIST(d) - BOTTOM(d));
    if (v ** p + (z / Math.max(1e-6, HALF(d))) ** p > 1) a = d; else b = d;
  }
  return b;
}
/** The hatch's edge between its front and its lid: the height at the middle; it leans back that far over the front's foremost point. */
const LID = { y: 1.33, lean: 0.05 } as const;
/** The hatch's half as columns of points: from the lid's rear edge over the crease down the front to the sections behind it. */
function hatch(): Vec3[][] {
  const out: Vec3[][] = [], n = COLUMNS.indexOf(1), rows = [0.12, 0.3, 0.48, 0.66, 0.84], zr = section(1, HATCH)[1];
  for (let i = 0; i <= n; i++) {
    const [yt, z] = section(COLUMNS[i]!, HATCH), [ye, ze] = section(COLUMNS[2 * n - i]!, HATCH), q = z / zr, yk = LID.y + (RIDGE(HATCH) - LID.y) * q ** 2;
    const front = (zz: number, y: number): Vec3 => {
      const over = Math.max(0, (y - TIP) / (yk - TIP));
      return [Math.min(HATCH, wall(zz, Math.min(y, TIP)) + LID.lean * over * (1 - q ** 4)), y, zz];
    };
    const col: Vec3[] = [[HATCH, yt, z], front(z, yk)];
    for (const k of rows) col.push(front(z + (ze - z) * k, yk + (ye - yk) * k));
    col.push([HATCH, ye, ze]);
    out.push(col);
  }
  return out;
}

const ROWS: readonly number[] = [HATCH, 0.62, 0.8, 1.05, 1.35, 1.7, 2.05, 2.3, 2.6, 2.93, SLANT[0], SLANT[1], 3.87, 4.2, 4.52, 4.89, 5.2, JOIN];
/** The roof's steps are the kit body's eight, so the two meet point on point. */
const COLUMNS: readonly number[] = [0, 0.06, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.25, 2.5, 2.75, 3, 3.3, 3.65, 4];

// ---------------------------------------------------------------------------
// the paint's outlines

/** What a field is seen from: the side [d, y], above [z, d] or ahead [z, y]. */
export type View = "side" | "top" | "front";
const AXES: Record<View, readonly [0 | 1 | 2, 0 | 1 | 2]> = { side: [0, 1], top: [2, 0], front: [2, 1] };
export interface Part { view: View; poly: Pt[] }
interface Field { mat: string; parts: Part[] }

/** The hatch's seams: over it from above [z, d], round its half circle from ahead [z, y]. */
const HATCH_TOP: readonly Pt[] = [[0, 0.425], [0.3, 0.435], [0.575, 0.45], [0.8, 0.47], [1.02, 0.49]];
export const HATCH_ARC: readonly Pt[] = [[0.88, 0.8], [0.76, 0.69], [0.62, 0.6], [0.43, 0.545], [0.2, 0.525], [0, 0.522]];
/** Its upright part on the flank, from the side [d, y]. */
const HATCH_SIDE: readonly Pt[] = [[0.49, 1.245], [0.474, 1.1], [0.446, 0.95], [0.4, 0.795]];
/** The hatch's rearmost d: only up to here the paint seen from ahead applies. */
const HATCH_END = 0.52;
/** The headlamp in its black rim [d, y], the lens inside it, and the two reflectors. */
export const LAMP: readonly Pt[] = [[0.7, 1.495], [0.95, 1.585], [1.18, 1.67], [1.4, 1.765], [1.53, 1.82], [1.63, 1.845], [1.8, 1.85], [1.95, 1.845], [2.02, 1.815], [2.0, 1.74], [1.94, 1.67], [1.85, 1.61], [1.72, 1.555], [1.52, 1.52], [1.1, 1.495]];
const LENS: readonly Pt[] = [[0.92, 1.53], [1.2, 1.645], [1.42, 1.745], [1.56, 1.8], [1.66, 1.82], [1.84, 1.822], [1.93, 1.805], [1.93, 1.745], [1.86, 1.665], [1.76, 1.605], [1.62, 1.565], [1.4, 1.54]];
/** The louvred grille on the hood [z, d] (the half). */
const GRILLE: Pt = [1.43, 2.03];
const GRILLE_Z = 0.44;
/** The hood's crease ahead of the grey [z, d], down to the ridge. */
const CREASE: readonly Pt[] = [[0, 2.165], [0.5, 2.165], [0.72, 2.185], [0.95, 2.225], [1.22, 2.31], [1.435, 2.56]];
/** The grey hood's lower edge: across the front from above [z, d], along the flank from the side [d, y] to the seam at the roof's edge. */
const HOOD_FRONT: readonly Pt[] = [[0, 2.2], [0.3, 2.21], [0.5, 2.245], [0.7, 2.32], [0.86, 2.42], [1.0, 2.58], [1.1, 2.72], [1.225, 2.95]];
export const HOOD_EDGE: readonly Pt[] = [[2.95, 2.455], [3.25, 2.545], [3.5, 2.645], [3.8, 2.765], [4.1, 2.9], [4.4, 3.03], [4.65, 3.155], [4.89, BODY.S]];
/** The windscreen in its black frame [z, d] (the half), the glass inside it; the lamp pane over it in its frame. */
export const SCREEN: readonly Pt[] = [[0, 2.9], [0.635, 2.9], [0.68, 3.35], [0.735, 3.85], [0.4, 3.87], [0, 3.88]];
const PANE: readonly Pt[] = [[0, 3.05], [0.585, 3.05], [0.625, 3.4], [0.67, 3.77], [0.36, 3.79], [0, 3.8]];
const LAMP_FRAME: readonly Pt[] = [[0, 3.92], [0.4, 3.91], [0.745, 3.89], [0.735, 4.54], [0.4, 4.58], [0, 4.59]];
const LAMP_PANE: readonly Pt[] = [[0, 3.985], [0.4, 3.975], [0.68, 3.96], [0.665, 4.46], [0.4, 4.5], [0, 4.51]];
/** The three lamps behind it: their d, their pitch. */
export const ROOF_LAMPS = { d: 4.2, pitch: 0.21, r: [0.088, 0.105] } as const;
/** The panel round the windscreen: its rounded seam below, running up beside it. */
const SHROUD: readonly Pt[] = [[0, 2.275], [0.25, 2.3], [0.42, 2.365], [0.56, 2.48], [0.66, 2.66], [0.73, 2.88], [0.79, 3.35], [0.83, 3.85], [0.83, 4.3], [0.81, 4.7], [0.6, 4.76], [0, 4.8]];
/** The cab's side window in its black frame [d, y]: a teardrop, its point ahead low; the pane in it. */
export const CAB_WINDOW: readonly Pt[] = [[2.97, 2.625], [3.08, 2.6], [3.24, 2.63], [3.5, 2.7], [3.88, 2.845], [4.14, 2.97], [4.33, 3.08], [4.37, 3.15], [4.32, 3.215], [4.1, 3.315], [3.98, 3.37], [3.9, 3.335], [3.66, 3.16], [3.3, 2.88]];
const CAB_PANE: readonly Pt[] = [[3.12, 2.665], [3.24, 2.68], [3.49, 2.75], [3.85, 2.89], [4.1, 3.015], [4.25, 3.1], [4.27, 3.15], [4.23, 3.19], [4.05, 3.275], [3.97, 3.305], [3.7, 3.115], [3.38, 2.87]];
/** The dark seam: up the ridge from the crease to the roof's edge, and thinner over the roof. */
const SEAM: readonly Pt[] = [[2.56, 1.825], [2.9, 1.965], [3.2, 2.105], [3.5, 2.265], [3.8, 2.455], [4.1, 2.675], [4.4, 2.92], [4.65, 3.115], [4.89, BODY.S]];
const ROOF_SEAM: readonly Pt[] = [[4.89, BODY.S], [5.34, 3.69], [5.42, 3.88], [5.45, 4.05]];
/** Flank: the hatch over the skirt, the panel ahead of the upright seam, the skirt's own joint line. */
const FLAP: readonly Pt[] = [[1.74, 1.2], [1.735, 1.42], [1.8, 1.48], [2.16, 1.625], [2.21, 1.6], [2.235, 1.19]];
const PANEL: readonly Pt[] = [[2.54, 1.8], [2.34, 1.71], [2.28, 1.64], [2.265, 0.9], [2.3, 0.85], [2.53, 0.875]];
/** The two stripes: [d, foot, top], from their upright front ends to the level run along the train. */
export const STRIPES = { end: 4.49, upper: [1.25, 1.345], lower: [1.02, 1.18] } as const;
const UPPER: ReadonlyArray<readonly [number, number, number]> = [[1.25, 0.965, 1.0], [1.9, 1.035, 1.08], [2.55, 1.1, 1.16], [3.5, 1.185, 1.26], [STRIPES.end, STRIPES.upper[0], STRIPES.upper[1]], [JOIN, STRIPES.upper[0], STRIPES.upper[1]]];
const LOWER: ReadonlyArray<readonly [number, number, number]> = [[1.25, 0.845, 0.895], [1.9, 0.895, 0.97], [2.55, 0.945, 1.045], [3.5, 0.99, 1.125], [STRIPES.end, STRIPES.lower[0], STRIPES.lower[1]], [JOIN, STRIPES.lower[0], STRIPES.lower[1]]];

export const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const convex = (view: View, p: readonly Pt[]): Part => ({ view, poly: areaOf(p) < 0 ? [...p].reverse() : [...p] });
/** Any outline cut into triangles from its middle (all of these are seen whole from there). */
export const star = (view: View, p: readonly Pt[], c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]): Part[] => p.map((a, i) => convex(view, [c, a, p[(i + 1) % p.length]!])).filter((q) => areaOf(q.poly) > 1e-6);
/** Everything over (or under) a line that runs back. */
const beyond = (line: readonly Pt[], limit: number): Part[] => line.slice(1).map((b, i) => { const a = line[i]!; return convex("side", [a, b, [b[0], limit], [a[0], limit]]); });
/** A line `w` wide, mitred at its corners. */
export function line(view: View, p: readonly Pt[], w: number, closed = false): Part[] {
  const n = p.length, off = (i: number): Pt => {
    const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = p[i]!, c = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
    const unit = (q: Pt, r: Pt): Pt => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const u = i === 0 && !closed ? unit(b, c) : unit(a, b), v = i === n - 1 && !closed ? unit(a, b) : unit(b, c), k = 1 + u[0] * v[0] + u[1] * v[1];
    return [((u[0] + v[0]) / k) * (w / 2), ((u[1] + v[1]) / k) * (w / 2)];
  };
  const out: Part[] = [];
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
    const [a, b, s, t] = [p[i]!, p[(i + 1) % n]!, off(i), off((i + 1) % n)];
    out.push(convex(view, [[a[0] + s[0], a[1] + s[1]], [b[0] + t[0], b[1] + t[1]], [b[0] - t[0], b[1] - t[1]], [a[0] - s[0], a[1] - s[1]]]));
  }
  return out;
}

const stripe = (t: ReadonlyArray<readonly [number, number, number]>): Part[] => t.slice(1).map((b, i) => { const a = t[i]!; return convex("side", [[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]]); });
/** Everything behind a line across the front, seen from above, back to d1. */
const behind = (p: readonly Pt[], d1: number): Part[] => p.slice(1).map((b, i) => { const a = p[i]!; return convex("top", [a, b, [b[0], d1], [a[0], d1]]); });
const ellipse = (c: Pt, r: Pt, n = 12): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = ((i + 0.5) / n) * 2 * Math.PI; return [c[0] + r[0] * Math.cos(a), c[1] + r[1] * Math.sin(a)]; });

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): Field[] {
  const [g0, g1] = GRILLE, slats = 7;
  return [
    { mat: "slot", parts: [convex("front", [[0, 0.738], [0.05, 0.744], [0.095, 0.765], [0.115, 0.8], [0.095, 0.835], [0.05, 0.856], [0, 0.862]])] },
    { mat: "lampPane", parts: star("top", LAMP_PANE, [0.3, 4.25]) },
    { mat: "cabMask", parts: star("top", LAMP_FRAME, [0.3, 4.25]) },
    { mat: "cabGlass", parts: star("top", PANE, [0.3, 3.4]) },
    { mat: "cabMask", parts: star("top", SCREEN, [0.3, 3.4]) },
    { mat: "cabGlass", parts: star("side", CAB_PANE, [3.95, 3.06]) },
    { mat: "cabMask", parts: star("side", CAB_WINDOW, [3.9, 3.0]) },
    { mat: "lampLens", parts: star("side", LENS, [1.7, 1.7]) },
    { mat: "cabMask", parts: star("side", LAMP, [1.65, 1.68]) },
    { mat: "white", parts: Array.from({ length: slats }, (_, k) => { const d = g0 + ((g1 - g0) * (k + 0.8)) / (slats + 0.4); return convex("top", [[0, d], [GRILLE_Z, d], [GRILLE_Z, d + 0.03], [0, d + 0.03]]); }) },
    { mat: "slot", parts: [convex("top", [[0, g0], [GRILLE_Z + 0.02, g0], [GRILLE_Z, g1], [0, g1]])] },
    { mat: "seam", parts: line("top", CREASE, 0.014) },
    { mat: "slot", parts: [...line("top", HATCH_TOP, 0.024), convex("front", [[0, 0.52], [0.005, 0.52], [0.005, 1.45], [0, 1.45]])] },
    { mat: "slot", parts: [...line("front", HATCH_ARC, 0.016), ...line("side", HATCH_SIDE, 0.014)] },
    { mat: "slot", parts: line("side", SEAM, 0.036) },
    { mat: "seam", parts: line("side", ROOF_SEAM, 0.02) },
    { mat: "hoodSeam", parts: line("top", SHROUD.slice(0, 10), 0.014) },
    { mat: "shroudG", parts: star("top", SHROUD, [0.3, 3.5]) },
    { mat: "hoodG", parts: [...behind(HOOD_FRONT, 2.951), ...beyond(HOOD_EDGE, 9), convex("side", [[4.89, BODY.S], ...ROOF_SEAM.slice(1), [4.89, 4.05]])] },
    { mat: "roofG", parts: beyond([[4.89, BODY.S], [JOIN, BODY.S]], 9) },
    { mat: "slot", parts: [convex("side", [[2.81, 1.585], [3.39, 1.48], [3.39, 1.672]])] },
    { mat: "seam", parts: [...line("side", [[2.53, 0.54], [2.55, 1.81]], 0.016), ...line("side", FLAP, 0.011, true), ...line("side", PANEL, 0.011), ...line("side", [[2.53, 0.805], [SLANT[1], 0.925]], 0.016)] },
    { mat: "purple", parts: [...stripe(UPPER), ...stripe(LOWER)] },
  ];
}

// ---------------------------------------------------------------------------
// the skin

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const seen = (p: Vec3, view: View): Pt => { const [i, j] = AXES[view]; return [p[i], p[j]]; };
export const seenArea = (p: readonly Vec3[], view: View): number => Math.abs(areaOf(p.map((q) => seen(q, view))));
export const size = (p: readonly Vec3[]): number => { let s: Vec3 = [0, 0, 0]; for (let k = 1; k + 1 < p.length; k++) { const c = cross(sub(p[k]!, p[0]!), sub(p[k + 1]!, p[0]!)); s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]]; } return Math.hypot(s[0], s[1], s[2]) / 2; };

/** A flat polygon's parts left and right of the line a -> b as seen in a view. */
export function split(poly: readonly Vec3[], view: View, a: Pt, b: Pt): [Vec3[], Vec3[]] {
  const dx = b[0] - a[0], dy = b[1] - a[1], eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const side = poly.map((p) => { const q = seen(p, view); return dx * (q[1] - a[1]) - dy * (q[0] - a[0]); });
  const left: Vec3[] = [], right: Vec3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, p = poly[i]!, q = poly[j]!, s = side[i]!, t = side[j]!;
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Vec3 = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}

/** Flat convex pieces of one triangle joined along their shared edges while they stay convex (n the triangle's normal). */
export function joined(pieces: readonly Vec3[][], n: Vec3): Vec3[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 2e-6;
  const join = (p: readonly Vec3[], q: readonly Vec3[]): Vec3[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Vec3[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turns = ring.map((b, k): number => {
        const u = sub(b, ring[(k + ring.length - 1) % ring.length]!), v = sub(ring[(k + 1) % ring.length]!, b);
        return dot(cross(u, v), n) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]) + 1e-12);
      });
      if (turns.some((t) => t < -0.004)) return null;
      const lean = ring.filter((_, k) => turns[k]! > 0.0008);
      return lean.length > 2 ? lean : ring;
    }
    return null;
  };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const r = join(out[i]!, out[j]!);
      if (r) { out[i] = r; out.splice(j, 1); again = true; }
    }
  }
  return out;
}

/** The skin's own triangles on the +Z half: behind the hatch it is open below. */
function halfSkin(): Array<[Vec3, Vec3, Vec3]> {
  const out: Array<[Vec3, Vec3, Vec3]> = [], front = hatch();
  for (let i = 0; i + 1 < front.length; i++) for (let j = 0; j + 1 < front[i]!.length; j++) {
    const a = front[i]![j]!, b = front[i + 1]![j]!, c = front[i + 1]![j + 1]!, e = front[i]![j + 1]!;
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    const d0 = ROWS[i]!, d1 = ROWS[i + 1]!, u0 = COLUMNS[j]!, u1 = COLUMNS[j + 1]!, below = u0 >= 3 && d0 >= 0.62 - 1e-6;
    if (below) continue;
    const a = nosePoint(u0, d0), b = nosePoint(u1, d0), c = nosePoint(u1, d1), e = nosePoint(u0, d1);
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  return out;
}

function skin(m: MeshBuilder, X: At): void {
  const fields = fieldsOf().map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }),
  }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) list.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, list);
  };
  for (const t of halfSkin()) {
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [t];
    for (const f of fields) {
      // what is seen from ahead ends with the hatch (the flanks behind it lie at the same heights), what is seen from above over the belly
      const near = f.parts.filter((p) => { if ((p.view === "front" && Math.min(t[0][0], t[1][0], t[2][0]) > HATCH_END) || (p.view === "top" && Math.min(t[0][1], t[1][1], t[2][1]) < 1.1)) return false; const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
      if (!near.length || !rest.length) continue;
      const next: Vec3[][] = [];
      for (const piece of rest) {
        const inside: Vec3[][] = [];
        let left: Vec3[][] = [piece];
        for (const { view, poly } of near) {
          const kept: Vec3[][] = [];
          for (const q of left) {
            let cut: Vec3[] = q;
            for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, view, poly[k]!, poly[(k + 1) % poly.length]!)[0];
            if (cut.length < 3 || size(cut) < 1e-7 || seenArea(cut, view) < 1e-8) { kept.push(q); continue; }
            inside.push(cut);
            let g: Vec3[] = q;
            for (let k = 0; k < poly.length && g.length > 2; k++) {
              const [a1, r1] = split(g, view, poly[k]!, poly[(k + 1) % poly.length]!);
              if (r1.length > 2 && size(r1) > 1e-7) kept.push(r1);
              g = a1;
            }
          }
          left = kept;
        }
        if (!inside.length) { next.push(piece); continue; }
        const gone = inside.reduce((sum, q) => sum + size(q), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece);
        else { for (const q of joined(inside, n)) put(f.mat, q); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put("white", piece);
  }
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const at = (k: number): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (list[i]![0] + list[i + 1]![0] + list[i + 2]![0]) / 3;
      const out: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - WAIST(d), (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** Places on the skin's flat facets: seen from the side at (d, y) or from above at (z, d), `proud` off them. */
function placer(X: At): (view: "side" | "top", p: Pt, s: number, proud: number) => Vec3 {
  const tris = halfSkin();
  return (view, p, s, proud) => {
    // from above the other half is the mirror of this one
    const flip = view === "top" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, side = flip ? -s : s, height: 1 | 2 = view === "top" ? 1 : 2;
    let best: Vec3 = [view === "top" ? q[1] : q[0], 0, 0], n: Vec3 = [0, 1, 0], top = -9;
    for (const [a, b, c] of tris) {
      const A = seen(a, view), B = seen(b, view), C = seen(c, view), all = areaOf([A, B, C]);
      if (Math.abs(all) < 1e-9) continue;
      const k1 = areaOf([A, q, C]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2];
      if (at[height] <= top) continue;
      top = at[height];
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * (g[height] < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, side * (best[2] + n[2] * proud)];
  };
}

/** The leading bogie's bay behind the skirt's slanted edge: its ceiling, its front wall, the sides' inner faces. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), top = BODY.A + 0.005, z = 1.4, x0 = X(SLANT[0]), x1 = X(JOIN), xs = X(SLANT[1]);
  m.scope("bogie bay", () => {
    m.facets("under", [[xs, top, z], [x1, top, z], [x1, top, -z], [xs, top, z], [x1, top, -z], [xs, top, -z]], [0, -1, 0]);
    m.facets("under", [[xs, top, z], [xs, top, -z], [x0, 0.56, -z], [xs, top, z], [x0, 0.56, -z], [x0, 0.56, z]], [-e, 0, 0]);
    for (const s of [1, -1]) {
      m.facets("under", [[xs, top, s * z], [X(4.5), top, s * z], [xs, footY(SLANT[1]), s * z]], [0, 0, -s]);
      // the hem between the inner face and the skin
      const rows = ROWS.filter((d) => d >= SLANT[0] - 1e-6);
      for (let i = 0; i + 1 < rows.length; i++) {
        const [a, b] = [rows[i]!, rows[i + 1]!], p: Vec3 = [X(a), footY(a), s * FOOT_Z(a)], q: Vec3 = [X(b), footY(b), s * FOOT_Z(b)];
        m.facets("under", [p, q, [q[0], q[1], s * z], p, [q[0], q[1], s * z], [p[0], p[1], s * z]], [0, -1, 0]);
      }
    }
  });
}

/** Under the white: the dark belly set in below its edge, and ahead under the hatch the grey plough with its slots. */
function belly(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** A band round the front from the upper to the lower outline (half plans [d, z] with a height), and its floor. */
  const band = (mat: string, hi: ReadonlyArray<readonly [number, number, number]>, lo: ReadonlyArray<readonly [number, number, number]>, floor: string): void => {
    const at = (p: readonly [number, number, number], s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
    for (const s of [1, -1]) for (let i = 0; i + 1 < hi.length; i++) {
      const a = at(hi[i]!, s), b = at(hi[i + 1]!, s), c = at(lo[i + 1]!, s), d = at(lo[i]!, s), run = Math.abs(hi[i + 1]![0] - hi[i]![0]), out = Math.abs(hi[i + 1]![2] - hi[i]![2]);
      m.facets(mat, [a, b, c, a, c, d], [e * out, -0.1, s * run]);
    }
    for (let i = 0; i + 1 < lo.length; i++) {
      const a = at(lo[i]!, 1), b = at(lo[i + 1]!, 1), c = at(lo[i + 1]!, -1), d = at(lo[i]!, -1);
      m.facets(floor, i === 0 ? [a, b, c] : [a, b, c, a, c, d], [0, -1, 0]);
    }
    // the rear wall
    const p = hi[hi.length - 1]!, q = lo[lo.length - 1]!;
    m.facets(floor, [at(p, 1), at(p, -1), at(q, -1), at(p, 1), at(q, -1), at(q, 1)], [-e, 0, 0]);
  };
  m.scope("belly", () => band("under",
    [[0.46, 0.62, 0], [0.46, 0.62, 0.3], [0.49, 0.62, 0.55], ...[0.66, 1.05, 1.5, 2, 2.6, 3.18].map((d): [number, number, number] => [d, 0.6, FOOT_Z(d) - (d < 1 ? 0.07 : 0.02)])],
    [[0.4, 0.42, 0], [0.45, 0.42, 0.28], [0.56, 0.41, 0.53], [0.78, 0.4, 0.78], [1.12, 0.38, 0.97], [1.55, 0.36, 1.12], [2.03, 0.35, 1.23], [2.6, 0.35, 1.3], [3.05, 0.37, 1.32]], "under"));
  const front: ReadonlyArray<readonly [number, number]> = [[0.35, 0], [0.37, 0.25], [0.46, 0.47], [0.64, 0.67], [0.95, 0.86], [1.38, 1.04]];
  m.scope("plough", () => {
    band("ploughG", front.map(([d, z]): [number, number, number] => [d, 0.425, z]), front.map(([d, z], i): [number, number, number] => [d + 0.05, i > 4 ? 0.29 : 0.235, z * 0.96]), "under");
    // three slots on either side of the middle, one low beside them
    for (const s of [1, -1]) for (const y of [0.375, 0.33, 0.285]) for (const [a, b] of [[[0.355, 0.05], [0.37, 0.25]], [[0.37, 0.25], [0.445, 0.44]]] as const) {
      const at = (p: readonly number[], v: number): Vec3 => [X(p[0]! + ((0.425 - v) / 0.19) * 0.05) + e * 0.006, v, s * p[1]!];
      m.facets("slot", [at(a, y), at(b, y), at(b, y + 0.024), at(a, y), at(b, y + 0.024), at(a, y + 0.024)], [e, 0, s * 0.3]);
    }
  });
}

/** What stands on the skin: the lamps' lights, the wiper, the coupler's hole and lever, locks, the name. */
function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), on = placer(X);
  const disc = (view: "side" | "top", mat: string, s: number, c: Pt, r: Pt, proud: number, n = 12): void => {
    const p = ellipse(c, r, n).map((q) => on(view, q, s, proud)), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets(mat, tris, view === "top" ? [e * 0.4, 1, 0] : [0, 0, s]);
  };
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      disc("top", "lampCore", s, [1.075, 1.64], [0.088, 0.135], 0.004, 14);
      disc("top", "lampHead", s, [1.075, 1.64], [0.058, 0.09], 0.008);
      disc("top", "lampCore", s, [1.215, 1.83], [0.065, 0.095], 0.004, 14);
      disc("top", "lampRed", s, [1.215, 1.83], [0.042, 0.062], 0.008);
    }
    // the three over the windscreen, flush with their pane
    for (const k of [-1, 0, 1]) {
      const s = k < 0 ? -1 : 1, c: Pt = [Math.abs(k) * ROOF_LAMPS.pitch, ROOF_LAMPS.d], [rz, rd] = ROOF_LAMPS.r;
      disc("top", "lampCore", s, c, [rz, rd], 0.003, 14);
      disc("top", "lampHead", s, c, [rz * 0.66, rd * 0.66], 0.006);
    }
  });
  m.scope("wiper", () => {
    const at = (z: number, d: number, h: number): Vec3 => on("top", [z, d], 1, h);
    // on two spindles, parked against the pane's side: the viewer's left (+Z)
    for (const dz of [-0.06, 0.06]) m.rod("rubber", at(dz, 2.64, -0.01), at(dz, 2.64, 0.07), 0.035, 6);
    m.rod("rubber", at(-0.05, 2.65, 0.055), at(0.46, 3.32, 0.05), 0.018, 4);
    m.rod("rubber", at(0.06, 2.65, 0.055), at(0.54, 3.28, 0.05), 0.018, 4);
    m.rod("rubber", at(0.44, 3.34, 0.05), at(0.6, 3.26, 0.05), 0.014, 4);
    m.rod("rubber", at(0.4, 2.98, 0.025), at(0.62, 3.6, 0.025), 0.017, 4);
  });
  m.scope("coupler lever", () => {
    // the lever hanging out of the hole
    m.rod("steel", [X(0.1), 0.8, 0], [X(0.02), 0.65, -0.035], 0.02, 6);
  });
  m.scope("locks", () => {
    for (const s of [1, -1]) {
      for (const [d, y] of [[1.82, 1.43], [2.12, 1.57], [2.33, 1.62], [2.33, 1.3], [2.33, 0.95], [2.61, 0.7], [3.1, 0.75], [3.35, 0.85]] as const) disc("side", "slot", s, [d, y], [0.016, 0.016], 0.004, 6);
      disc("side", "seam", s, [2.72, 1.34], [0.085, 0.1], 0.003, 14);
      disc("side", "white", s, [2.72, 1.34], [0.075, 0.09], 0.006, 14);
      disc("side", "seam", s, [2.7, 1.34], [0.03, 0.05], 0.009, 8);
    }
  });
  m.scope("name", () => {
    // read from ahead: the viewer's left is +Z where the car looks along +X
    m.facets("purple", renfeLetters(0.29, 0.85).map(([u, v]) => on("top", [e * (0.485 - (u * 0.97) / RENFE_WIDTH), 0.84 + v * 0.17], 1, 0.005)), [e * 0.4, 1, 0]);
  });
}

/** The nose from its tip to the join behind the cab, X the place of d behind the tip. */
export function drawS130Nose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X));
    bay(m, X);
    belly(m, X);
    details(m, X);
  });
}
