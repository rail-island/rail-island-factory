// The EMD F40PH's cab end (usF40ph.ts; docs/models/us-carbodies.md): the short vee nose
// with its recessed headlights and the large wordmark, the black crown falling to either
// side, the tall two-pane cab front, itself a shallow vee, with the number boards and the
// marker lamps over the panes, and the plough. Everything on this locomotive is flat plate,
// so each surface is a `Flat` with its own two coordinates and paint lies exactly on it.
//
// d is metres back from the nose tip, z the model's (+z right), y the height. The planes
// were solved from four photographs at once (Amtrak 230, 315, 406, Caltrain 911) with the
// truck centres' published 33 ft as the scale: residuals under 2 px for the outline.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { line } from "./emdF7Nose.ts";
import { type Pt } from "./sliceLoft.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

export const F40_LENGTH = ft(56, 2); // 17.12 m over the couplers
/** The nose tip behind the front coupler's face; the tip's model x. */
export const F40_REACH = 0.53;
export const F40_TIP = F40_LENGTH / 2 - F40_REACH;
/** Half width of the body, its foot, the eaves where the roof's bevel starts and the flat roof. */
export const F40_W = 1.55;
export const F40_FOOT = 1.55;
export const F40_EAVE = 4.0;
export const F40_ROOF = 4.5;
/** How far the bevel comes in for each metre it rises. */
const BEVEL = 1.02;
export const F40_ROOF_W = F40_W - (F40_ROOF - F40_EAVE) * BEVEL;
/** The black paint's lower edge on the nose and the cab. */
export const F40_BLACK = 3.03;
/** Where the apron along the nose's foot starts. */
const APRON = 1.69;

// --- flat surfaces ---------------------------------------------------------------------------

/** A flat surface: the point (a, b) on it is o + a u + b v, its outward normal n. */
export interface Flat { o: Vec3; u: Vec3; v: Vec3; n: Vec3 }

const unit = (v: Vec3): Vec3 => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
/** The point (a, b) of a flat, `p` off it. */
export const on = (f: Flat, a: number, b: number, p = 0): Vec3 =>
  [f.o[0] + a * f.u[0] + b * f.v[0] + p * f.n[0], f.o[1] + a * f.u[1] + b * f.v[1] + p * f.n[1], f.o[2] + a * f.u[2] + b * f.v[2] + p * f.n[2]];

/** The side wall on side s in (d, y). */
export const sideFlat = (s: number): Flat => ({ o: [F40_TIP, 0, s * F40_W], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
/** The roof's bevel on side s in (d, y). */
export const bevelFlat = (s: number): Flat => ({ o: [F40_TIP, 0, s * (F40_W + F40_EAVE * BEVEL)], u: [-1, 0, 0], v: [0, 1, -s * BEVEL], n: unit([0, BEVEL, s]) });
/** The roof in (d, z). */
export const roofFlat = (): Flat => ({ o: [F40_TIP, F40_ROOF, 0], u: [-1, 0, 0], v: [0, 0, 1], n: [0, 1, 0] });

/** The nose's face leans back 0.172 m a metre and sweeps back 0.29 m a metre to either side; the cab front 0.2 and 0.32. */
const NOSE = { lean: 0.172, sweep: 0.29 };
const CAB = { d: 1.25, y: 3.42, lean: 0.2, sweep: 0.32 };
const CROWN = { y: 3.34, rise: 0.062, fall: 0.155 };
const noseD = (z: number, y: number) => NOSE.lean * (y - APRON) + NOSE.sweep * Math.abs(z);
export const cabD = (z: number, y: number): number => CAB.d + CAB.lean * (y - CAB.y) + CAB.sweep * Math.abs(z);
const crownY = (z: number, d: number) => CROWN.y + CROWN.rise * d - CROWN.fall * Math.abs(z);

/** Half the nose's face on side s in (z, y), z the model's. */
const noseFlat = (s: number): Flat => ({ o: [F40_TIP + NOSE.lean * APRON, 0, 0], u: [-NOSE.sweep * s, 0, 1], v: [-NOSE.lean, 1, 0], n: unit([1, NOSE.lean, NOSE.sweep * s]) });
/** Half the cab front in (z, y). */
const cabFlat = (s: number): Flat => ({ o: [F40_TIP - CAB.d + CAB.lean * CAB.y, 0, 0], u: [-CAB.sweep * s, 0, 1], v: [-CAB.lean, 1, 0], n: unit([1, CAB.lean, CAB.sweep * s]) });
/** Half the nose's crown in (z, d). */
const crownFlat = (s: number): Flat => ({ o: [F40_TIP, CROWN.y, 0], u: [0, -CROWN.fall * s, 1], v: [-1, CROWN.rise, 0], n: unit([CROWN.rise, 1, CROWN.fall * s]) });

/** Triangles (points in threes) laid on a flat, `p` off it. */
export function laid(m: MeshBuilder, mat: string, f: Flat, tris: readonly Pt[], p: number): void {
  m.facets(mat, tris.map((q) => on(f, q[0], q[1], p)), f.n);
}
/** A convex outline laid on a flat. */
export function field(m: MeshBuilder, mat: string, f: Flat, poly: readonly Pt[], p = 0): void {
  const tris: Pt[] = [];
  for (let i = 1; i + 1 < poly.length; i++) tris.push(poly[0]!, poly[i]!, poly[i + 1]!);
  laid(m, mat, f, tris, p);
}
/** A plate on a flat: a convex outline standing from p0 to p1 off it. */
export function plateOn(m: MeshBuilder, mat: string, f: Flat, poly: readonly Pt[], p0: number, p1: number): void {
  const h = p0 - p1;
  m.slab(mat, poly.map((q) => on(f, q[0], q[1], p1)), [f.n[0] * h, f.n[1] * h, f.n[2] * h]);
}
export const box = (a0: number, a1: number, b0: number, b1: number): Pt[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
/** A convex outline with every corner rounded over `r`, k segments each. */
export function rounded(poly: readonly Pt[], r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[i]!, a = poly[(i + n - 1) % n]!, b = poly[(i + 1) % n]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const qa: Pt = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r];
    const qb: Pt = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r];
    for (let j = 0; j <= k; j++) {
      const t = j / k, w = 1 - t;
      out.push([w * w * qa[0] + 2 * w * t * p[0] + t * t * qb[0], w * w * qa[1] + 2 * w * t * p[1] + t * t * qb[1]]);
    }
  }
  return out;
}
/** A line `w` wide along a path on a flat. */
export function lineOn(m: MeshBuilder, mat: string, f: Flat, path: readonly Pt[], w: number, p: number, closed = false): void {
  for (const q of line(path, w, closed)) field(m, mat, f, q, p);
}
/** A disc on a flat standing from p0 to p1 off it. */
export function discOn(m: MeshBuilder, mat: string, f: Flat, a: number, b: number, r: number, p0: number, p1: number, n = 14): void {
  // the flat's axes are not square to each other: the circle is drawn on its own two
  const v = unit([f.n[1] * f.u[2] - f.n[2] * f.u[1], f.n[2] * f.u[0] - f.n[0] * f.u[2], f.n[0] * f.u[1] - f.n[1] * f.u[0]]);
  const u = unit(f.u), c = on(f, a, b, p1), h = p0 - p1;
  m.slab(mat, Array.from({ length: n }, (_, i): Vec3 => {
    const t = (2 * Math.PI * i) / n, x = r * Math.cos(t), y = r * Math.sin(t);
    return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y];
  }), [f.n[0] * h, f.n[1] * h, f.n[2] * h]);
}
/** A grab iron: a bar from a to b standing `out` off the surface along n, its two feet on it. */
export function grab(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, n: Vec3, out: number, r = 0.013): void {
  const p = (q: Vec3, h: number): Vec3 => [q[0] + n[0] * h, q[1] + n[1] * h, q[2] + n[2] * h];
  m.rod(mat, p(a, out), p(b, out), r, 6);
  // the feet a little thinner and set in, so that their open ends stay inside the bar
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = r / l;
  for (const t of [k, 1 - k]) {
    const q: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    m.rod(mat, p(q, 0), p(q, out), r * 0.8, 4, false);
  }
}

// --- lettering -------------------------------------------------------------------------------

/**
 * The Amtrak wordmark's glyphs ("Amtrak" in the bold lower-case sans of the Phase II and
 * III schemes): the strokes' centre lines in units of the capital's height, each with its
 * advance width.
 */
const AMTRAK: ReadonlyArray<{ w: number; lines: Pt[][] }> = [
  { w: 0.72, lines: [[[0.0, 0.0], [0.36, 0.93], [0.72, 0.0]], [[0.15, 0.3], [0.57, 0.3]]] },
  { w: 0.84, lines: [[[0.0, 0.0], [0.0, 0.72]], [[0.0, 0.46], [0.08, 0.59], [0.2, 0.64], [0.33, 0.6], [0.4, 0.47], [0.4, 0.0]], [[0.4, 0.46], [0.48, 0.59], [0.61, 0.64], [0.74, 0.6], [0.81, 0.47], [0.81, 0.0]]] },
  { w: 0.32, lines: [[[0.14, 0.92], [0.14, 0.17], [0.19, 0.08], [0.32, 0.07]], [[0.0, 0.64], [0.31, 0.64]]] },
  { w: 0.23, lines: [[[0.0, 0.0], [0.0, 0.72]], [[0.0, 0.42], [0.08, 0.57], [0.18, 0.64], [0.32, 0.64]]] },
  { w: 0.56, lines: [[[0.02, 0.5], [0.09, 0.61], [0.25, 0.65], [0.41, 0.61], [0.47, 0.5], [0.47, 0.12], [0.55, 0.05]], [[0.47, 0.38], [0.18, 0.34], [0.04, 0.25], [0.04, 0.14], [0.14, 0.06], [0.28, 0.07], [0.42, 0.16], [0.47, 0.26]]] },
  { w: 0.5, lines: [[[0.0, 0.0], [0.0, 1.0]], [[0.43, 0.7], [0.03, 0.28]], [[0.16, 0.41], [0.48, 0.0]]] },
];
const GAP = 0.2, WEIGHT = 0.185;
/** The wordmark's width over its capitals' height. */
export const AMTRAK_WIDTH = AMTRAK.reduce((t, g) => t + g.w + GAP, -GAP) + WEIGHT;

/** An open stroke as quads, `grow` wider than its weight and longer at both ends (a halo's). */
function stroke(q: Pt[], weight: number, grow: number): Pt[][] {
  const a = q[0]!, b = q[1]!, c = q[q.length - 1]!, d = q[q.length - 2]!;
  const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - d[0], c[1] - d[1]);
  q[0] = [a[0] + (((a[0] - b[0]) / la) * grow) / 2, a[1] + (((a[1] - b[1]) / la) * grow) / 2];
  q[q.length - 1] = [c[0] + (((c[0] - d[0]) / lc) * grow) / 2, c[1] + (((c[1] - d[1]) / lc) * grow) / 2];
  return line(q, weight + grow);
}
/** The wordmark's strokes as quads in (u, v), u from 0 to its width: capitals h tall, `grow` added to every stroke's weight. */
function amtrak(h: number, grow: number): Pt[][] {
  const out: Pt[][] = [];
  let u = WEIGHT / 2;
  for (const g of AMTRAK) {
    for (const l of g.lines) for (const p of stroke(l.map(([x, y]): Pt => [(u + x) * h, (0.02 + y * 0.96) * h]), WEIGHT * h, grow)) out.push(p);
    u += g.w + GAP;
  }
  return out;
}

/** The wordmark on a flat: from a0 (its left end as read) running along `dir` (+-1 in a), foot at b, with a halo under it. */
export function wordmark(m: MeshBuilder, f: Flat, a0: number, dir: number, b: number, h: number, mat: string, halo: string | undefined, stretch = 1, p = 0.006): void {
  const lay = (mt: string, grow: number, off: number) => { for (const q of amtrak(h, grow)) field(m, mt, f, q.map(([u, v]): Pt => [a0 + dir * u * stretch, b + v]), off); };
  if (halo) lay(halo, h * 0.13, p);
  lay(mat, 0, p + 0.004);
}

/** The two units' figures: centre lines in a unit box, the first of 0 and 6 a closed ring. */
const ring = (y0: number, y1: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => [0.5 + 0.5 * Math.cos((Math.PI * i) / 6), (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin((Math.PI * i) / 6)]);
const FIGURES: Record<string, { ring?: Pt[]; lines: Pt[][] }> = {
  "0": { ring: ring(0, 1), lines: [] },
  "2": { lines: [[[0.02, 0.72], [0.12, 0.92], [0.36, 1.0], [0.66, 1.0], [0.9, 0.9], [0.98, 0.72], [0.88, 0.53], [0.06, 0.06]], [[0, 0], [1, 0]]] },
  "4": { lines: [[[1, 0.24], [0, 0.24]], [[0.03, 0.26], [0.7, 1]], [[0.74, 1], [0.74, 0]]] },
  "5": { lines: [[[0.92, 1], [0.16, 1], [0.06, 0.52]], [[0.06, 0.54], [0.3, 0.63], [0.62, 0.62], [0.9, 0.5], [0.98, 0.31], [0.88, 0.12], [0.62, 0.0], [0.34, 0.0], [0.1, 0.1], [0.0, 0.24]]] },
  "6": { ring: ring(0, 0.6), lines: [[[0.0, 0.32], [0.04, 0.62], [0.16, 0.86], [0.4, 0.99], [0.66, 0.99], [0.86, 0.9], [0.95, 0.78]]] },
  "7": { lines: [[[0, 1], [1, 1]], [[0.98, 0.96], [0.62, 0.55], [0.36, 0.0]]] },
};
/** Figures on a flat, centred at a, foot at b, running along `dir`. */
export function figures(m: MeshBuilder, f: Flat, text: string, a: number, dir: number, b: number, h: number, w: number, gap: number, weight: number, mat: string, halo?: string, p = 0.006): void {
  const lay = (mt: string, grow: number, off: number) => {
    for (let i = 0; i < text.length; i++) {
      const u0 = i * (w + gap) - (text.length * (w + gap) - gap) / 2 + weight / 2;
      const at = ([x, y]: Pt): Pt => [a + dir * (u0 + x * (w - weight)), b + weight / 2 + y * (h - weight)];
      const g = FIGURES[text.charAt(i)]!;
      if (g.ring) for (const q of line(g.ring.map(at), weight + grow, true)) field(m, mt, f, q, off);
      for (const l of g.lines) for (const q of stroke(l.map(at), weight, grow)) field(m, mt, f, q, off);
    }
  };
  if (halo) lay(halo, h * 0.13, p);
  lay(mat, 0, p + 0.004);
}

// --- the cab end -----------------------------------------------------------------------------

/** What a paint scheme and its unit change on the cab end. */
export interface F40Face {
  number: string;
  /** The number boards and their figures; the marker lamps' lens and ring. */
  board: string;
  figure: string;
  marker: string;
  markerRing: string;
  boardFigure: { h: number; w: number; gap: number; weight: number };
  /** The wipers' paint and their two arms on each pane, from the pivot over the pane to the blade's tip, z from the centre. */
  wiper: string;
  wipers: ReadonlyArray<Pt[]>;
  /** The bright edge down the cab front's cut corners. */
  edge: boolean;
  /** Ditch lights in square recesses low on the nose (fitted in the 1990s). */
  ditch: boolean;
  /** The wordmark on the nose's right half: its near and far edge from the centre, foot, capital height, paint, halo. */
  mark: { z: readonly [number, number]; y: number; h: number; mat: string; halo?: string };
  /** The plough's lower edge in warning stripes. */
  stripes: boolean;
}

type Bands = ReadonlyArray<readonly [number, number, string]>;

/** The nose's corners are rounded: the face ends this far inside, the side starts this far behind the sharp corner. */
const RC = { z: 0.072, d: 0.075 };
/** The corner between face and side at t (0 the face, 1 the side) and height y: [d, z]. */
function corner(t: number, y: number): Pt {
  const c = noseD(F40_W, y), w = 1 - t;
  const a: Pt = [c - NOSE.sweep * RC.z, F40_W - RC.z], b: Pt = [c + RC.d, F40_W];
  return [w * w * a[0] + 2 * w * t * c + t * t * b[0], w * w * a[1] + 2 * w * t * F40_W + t * t * b[1]];
}
/** Where a corner's edge meets the crown: its height. */
function cornerTop(t: number): number {
  let y = 3.14;
  for (let i = 0; i < 6; i++) { const [d, z] = corner(t, y); y = crownY(z, d); }
  return y;
}
const TS = [0, 0.34, 0.66, 1] as const;
/** The crown's foot against the cab front at half width z: [d, y]. */
export function cabFoot(z: number): Pt {
  let y = 3.4;
  for (let i = 0; i < 6; i++) y = crownY(z, cabD(z, y));
  return [cabD(z, y), y];
}
/** The nose's side edge at height y, where the side wall starts. */
export const noseEdge = (y: number): number => corner(1, y)[0];
export const noseTop = (): number => cornerTop(1);

const LAMP = { z: 0.15, y: [2.57, F40_BLACK] as const, centres: [2.684, 2.904] as const };
const DITCH = { z: [1.1, 1.45] as const, y: [1.8, 2.05] as const };

/** The two halves of the nose with their recesses, the rounded corners and the crown. */
function noseShell(m: MeshBuilder, bands: Bands, face: F40Face): void {
  const ze = F40_W - RC.z;
  const top = (z: number) => { let y = 3.3; for (let i = 0; i < 6; i++) y = crownY(z, noseD(z, y)); return y; };
  // rows: the paint's bands cut at the recesses' edges
  const ys = [...new Set([APRON, F40_BLACK, LAMP.y[0], ...(face.ditch ? DITCH.y : []), ...bands.flatMap(([a, b]) => [a, b])])].filter((y) => y >= APRON && y <= F40_BLACK).sort((a, b) => a - b);
  const paintAt = (y: number) => (bands.find(([a, b]) => y >= a && y < b) ?? bands[bands.length - 1]!)[2];
  for (const s of [1, -1]) {
    const f = noseFlat(s);
    m.scope(s > 0 ? "right half" : "left half", () => {
      for (let i = 0; i + 1 < ys.length; i++) {
        const [y0, y1] = [ys[i]!, ys[i + 1]!], mid = (y0 + y1) / 2, mat = paintAt(mid);
        const z0 = mid > LAMP.y[0] && mid < LAMP.y[1] ? LAMP.z : 0;
        const cut = face.ditch && mid > DITCH.y[0] && mid < DITCH.y[1];
        const spans: Pt[] = cut ? [[z0, DITCH.z[0]], [DITCH.z[1], ze]] : [[z0, ze]];
        for (const [a, b] of spans) field(m, mat, f, box(s * a, s * b, y0, y1));
        corners(m, mat, s, y0, y1);
      }
      field(m, "faceBlack", f, [[0, F40_BLACK], [s * ze, F40_BLACK], [s * ze, top(ze)], [0, top(0)]]);
      for (let k = 0; k < 3; k++) cornerQuad(m, "faceBlack", s, k, F40_BLACK, F40_BLACK, cornerTop(TS[k]!), cornerTop(TS[k + 1]!));
      // the crown from the face's top edge back to the cab front
      const edge = TS.map((t): Pt => { const [d, z] = corner(t, cornerTop(t)); return [s * z, d]; });
      const out = cabFoot(F40_W), mid = cabFoot(0);
      field(m, "faceBlack", crownFlat(s), [[0, noseD(0, top(0))], ...edge, [s * F40_W, out[0]], [0, mid[0]]]);
    });
  }
}
function cornerQuad(m: MeshBuilder, mat: string, s: number, k: number, a0: number, b0: number, a1: number, b1: number): void {
  const P = (t: number, y: number): Vec3 => { const [d, z] = corner(t, y); return [F40_TIP - d, y, s * z]; };
  const [t0, t1] = [TS[k]!, TS[k + 1]!];
  const [a, b, c, d] = [P(t0, a0), P(t1, b0), P(t1, b1), P(t0, a1)];
  m.facets(mat, [a, b, c, a, c, d], [1, 0, s]);
}
function corners(m: MeshBuilder, mat: string, s: number, y0: number, y1: number): void {
  for (let k = 0; k < 3; k++) cornerQuad(m, mat, s, k, y0, y0, y1, y1);
}

/** A recess in the face: its upright back wall at x, its four walls out to the face. */
function recess(m: MeshBuilder, back: string, wall: string, x: number, z0: number, z1: number, y0: number, y1: number): void {
  const F = (z: number, y: number): Vec3 => [F40_TIP - noseD(z, y), y, z];
  const B = (z: number, y: number): Vec3 => [x, y, z];
  m.facets(back, [B(z0, y0), B(z1, y0), B(z1, y1), B(z0, y0), B(z1, y1), B(z0, y1)], [1, 0, 0]);
  const zs = z0 < 0 && z1 > 0 ? [z0, 0, z1] : [z0, z1];
  for (const [y, n] of [[y0, 1], [y1, -1]] as const)
    for (let i = 0; i + 1 < zs.length; i++) { const [a, b] = [zs[i]!, zs[i + 1]!]; m.facets(wall, [B(a, y), F(a, y), F(b, y), B(a, y), F(b, y), B(b, y)], [0, n, 0]); }
  for (const [z, n] of [[z0, 1], [z1, -1]] as const) m.facets(wall, [B(z, y0), F(z, y0), F(z, y1), B(z, y0), F(z, y1), B(z, y1)], [0, 0, n]);
}
/** A sealed-beam lamp facing forward from x: its bright ring and lens. */
function lamp(m: MeshBuilder, x: number, z: number, y: number, r: number, lens: string, out = 0.05): void {
  extrude(m, "bezel", "x", ngon(14, r + 0.018, 0, z, y), [x, x + out]);
  extrude(m, lens, "x", ngon(14, r, 0, z, y), [x + out, x + out + 0.012]);
}

/** The apron: a thicker plate round the nose's foot, cut up at either side over the hoses. */
function apron(m: MeshBuilder, mat: string, lip: string): void {
  for (const s of [1, -1]) {
    const f = noseFlat(s), ze = F40_W - RC.z;
    plateOn(m, mat, f, [[0, APRON], [0, 1.515], [s * 0.79, 1.515], [s * 1.14, 1.6], [s * ze, 1.6], [s * ze, APRON]], -0.02, 0.028);
    // round the corner to the side's sill
    for (let k = 0; k < 3; k++) {
      const P = (t: number, y: number): Vec3 => { const [d, z] = corner(t, y); return [F40_TIP - d + 0.027 * (1 - t), y, s * (z + 0.006 + 0.01 * t)]; };
      const [a, b] = [TS[k]!, TS[k + 1]!];
      m.facets(mat, [P(a, 1.6), P(b, 1.6), P(b, APRON), P(a, 1.6), P(b, APRON), P(a, APRON)], [1, 0, s]);
    }
    field(m, lip, f, box(0, s * ze, APRON + 0.004, APRON + 0.018), 0.003);
  }
}

/** The plough: two swept plates, their upper edges falling to the notch the coupler stands in, their outer corners cut off below. */
function plough(m: MeshBuilder, stripes: boolean): void {
  const X = (z: number, y: number) => F40_TIP + 0.05 - 0.2 * Math.abs(z) - 0.06 * (y - 0.1);
  const quads: ReadonlyArray<ReadonlyArray<Pt>> = [
    [[0, 0.1], [0.36, 0.1], [0.36, 0.5], [0, 0.5]],
    [[0.36, 0.1], [1.13, 0.1], [1.56, 0.42], [1.56, 1.22], [1.15, 1.13], [0.52, 0.98]],
    [[0.36, 0.1], [0.52, 0.98], [0.36, 0.5]],
  ];
  for (const s of [1, -1]) {
    const P = ([z, y]: Pt, back = 0): Vec3 => [X(z, y) - back, y, s * z];
    for (const q of quads) m.slab("plough", q.map((p) => P(p)), [-0.035, 0, 0]);
    // the stiffening ribs, the step across the plate and the white-tipped lift bars
    for (const y of [0.62]) m.rod("ploughEdge", [X(0.62, y) + 0.012, y, s * 0.62], [X(1.12, y) + 0.012, y, s * 1.12], 0.012, 4);
    grab(m, "rail", [X(0.84, 1.03) + 0.0, 1.03, s * 0.84], [X(1.24, 1.12), 1.12, s * 1.24], [1, 0, 0], 0.06);
    grab(m, "rail", [X(1.54, 0.72), 0.72, s * 1.54], [X(1.54, 1.2), 1.2, s * 1.54], [1, 0, 0], 0.06);
    if (stripes)
      for (let k = 0; k < 5; k++) {
        const [a, b] = [(k * 1.1) / 5, ((k + 1) * 1.1) / 5];
        m.facets(k % 2 ? "stripeWhite" : "beacon", [P([a, 0.105], -0.004), P([b, 0.105], -0.004), P([b * 0.96, 0.2], -0.004), P([a, 0.105], -0.004), P([b * 0.96, 0.2], -0.004), P([a * 0.96, 0.2], -0.004)], [1, 0, 0]);
      }
  }
}

/** The knuckle coupler toward e, its shank from `sill` (metres from the centre) and its jaws' face at `face`. */
export function f40Coupler(m: MeshBuilder, e: number, sill: number, face: number): void {
  const y = 0.86, at = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  block(m, "couplerIron", ...at(sill - 0.3, face - 0.3), y - 0.1, y + 0.1, -0.11, 0.11);
  block(m, "couplerIron", ...at(face - 0.3, face - 0.1), y - 0.19, y + 0.19, -0.2, 0.16);
  block(m, "couplerIron", ...at(face - 0.1, face), y - 0.19, y + 0.19, -0.2, -0.06);
  block(m, "couplerIron", ...at(face - 0.27, face - 0.02), y - 0.15, y + 0.15, 0.16, 0.28);
  m.rod("couplerIron", [e * (face - 0.21), y - 0.3, 0.05], [e * (face - 0.21), y + 0.27, 0.05], 0.035, 6);
  // the uncoupling lever across the pocket
  m.rod("couplerIron", [e * (face - 0.28), y + 0.25, -0.42], [e * (face - 0.28), y + 0.25, 0.42], 0.016, 6);
}

/** The cab front: the black face, its two panes, the number boards, lamps, wipers and grab rails. */
function cabFront(m: MeshBuilder, face: F40Face): void {
  for (const s of [1, -1]) {
    const f = cabFlat(s);
    const z = (v: number) => s * v;
    m.scope(s > 0 ? "right half" : "left half", () => {
      m.scope("shell", () => field(m, "faceBlack", f, [[0, cabFoot(0)[1]], [z(F40_W), cabFoot(F40_W)[1]], [z(F40_W), F40_EAVE], [z(F40_ROOF_W), F40_ROOF], [0, F40_ROOF]]));
      m.scope("windscreen", () => {
        // tall panes, their feet falling outward with the crown
        const pane = (g: number): Pt[] => [[z(0.075 - g), 3.475 - g], [z(1.4 + g), 3.345 - g], [z(1.385 + g), 3.89 + g], [z(0.075 - g), 3.905 + g]];
        plateOn(m, "gasket", f, rounded(pane(0.035), 0.1), 0, 0.012);
        field(m, "cabGlass", f, rounded(pane(0), 0.075), 0.017);
      });
      m.scope("wipers", () => {
        for (const q of face.wipers) lineOn(m, face.wiper, f, q.map(([a, b]): Pt => [z(a), b]), 0.026, 0.03);
        if (face.edge) m.rod("rail", on(f, z(1.51), 4.02, 0.012), on(f, z(1.05), 4.47, 0.012), 0.016, 6);
        grab(m, "rail", on(f, z(0.3), 3.985), on(f, z(0.72), 3.985), f.n, 0.05, 0.011);
      });
      m.scope("number board", () => {
        plateOn(m, "faceBlack", f, box(z(0.15), z(0.97), 4.05, 4.375), 0, 0.02);
        field(m, face.board, f, rounded(box(z(0.2), z(0.91), 4.095, 4.325), 0.06), 0.024);
        figures(m, f, face.number, z(0.555), -1, 4.21 - face.boardFigure.h / 2, face.boardFigure.h, face.boardFigure.w, face.boardFigure.gap, face.boardFigure.weight, face.figure, undefined, 0.024);
      });
      m.scope("marker", () => {
        discOn(m, "faceBlack", f, z(1.1), 4.13, 0.115, 0, 0.06);
        discOn(m, face.markerRing, f, z(1.1), 4.13, 0.1, 0.06, 0.068);
        discOn(m, face.marker, f, z(1.1), 4.13, 0.06, 0.068, 0.078, 10);
      });
    });
  }
}

/** The whole cab end; `bands` the nose's paint, foot to the black. */
export function drawF40Nose(m: MeshBuilder, bands: Bands, face: F40Face, apronMat: string): void {
  m.scope("shell", () => noseShell(m, bands, face));
  m.scope("apron", () => apron(m, apronMat, "seam"));
  m.scope("headlights", () => {
    const x = F40_TIP - 0.29;
    recess(m, "lampPlate", "lampWall", x, -LAMP.z, LAMP.z, LAMP.y[0], LAMP.y[1]);
    for (const y of LAMP.centres) lamp(m, x, 0, y, 0.083, "lampHead", 0.075);
  });
  if (face.ditch)
    m.scope("ditch lights", () => {
      for (const s of [1, -1]) {
        const [a, b] = side(s, DITCH.z[0], DITCH.z[1]), x = F40_TIP - 0.53;
        recess(m, "lampPlate", "lampWall", x, a, b, DITCH.y[0], DITCH.y[1]);
        lamp(m, x, s * 1.29, 1.925, 0.085, "ditch", 0.07);
      }
    });
  m.scope("wordmark", () => {
    const k = face.mark;
    wordmark(m, noseFlat(1), k.z[1], -1, k.y, k.h, k.mat, k.halo, (k.z[1] - k.z[0]) / (AMTRAK_WIDTH * k.h), 0.004);
  });
  if (face.ditch) m.scope("cover plate", () => lineOn(m, "silverSeam", noseFlat(-1), box(-1.31, -1.09, 2.29, 2.51), 0.012, 0.003, true));
  m.scope("grab irons", () => {
    for (const s of [1, -1]) {
      const f = noseFlat(s);
      grab(m, "rail", on(f, s * 0.45, 3.06), on(f, s * 0.87, 3.06), f.n, 0.06);
      // the rails along the crown's edges
      const c = crownFlat(s);
      grab(m, "rail", on(c, s * 0.35, 0.95), on(c, s * 0.9, 1.1), c.n, 0.09, 0.012);
      grab(m, "rail", on(c, s * 1.36, 0.78), on(c, s * 1.36, 1.2), c.n, 0.09, 0.012);
    }
  });
  m.scope("cab front", () => cabFront(m, face));
  m.scope("beacon", () => {
    // the red oscillating lamp on the ridge between the boards
    const x = F40_TIP - cabD(0, 4.25);
    extrude(m, face.edge ? "bezel" : "faceBlack", "x", ngon(14, 0.125, 0, 0, 4.25), [x - 0.08, x + 0.09]);
    extrude(m, "beacon", "x", ngon(14, 0.1, 0, 0, 4.25), [x + 0.09, x + 0.115]);
  });
  m.scope("plough", () => plough(m, face.stripes));
  m.scope("buffer beam", () => {
    // the dark end behind the plough, the hoses and the jumpers' sockets on it
    block(m, "underframe", F40_TIP - 0.75, F40_TIP - 0.52, 0.3, F40_FOOT + 0.05, -1.4, 1.4);
    block(m, "underframe", F40_TIP - 0.52, F40_TIP - 0.07, 0.38, 0.44, -0.44, 0.44);
    block(m, "underframe", F40_TIP - 0.75, F40_TIP - 0.12, 0.98, 1.5, -0.42, 0.42);
    for (const s of [1, -1]) {
      block(m, "truckBox", F40_TIP - 0.52, F40_TIP - 0.44, 1.4, 1.52, ...side(s, 0.98, 1.4));
      for (const z of [1.08, 1.2, 1.32]) {
        m.rod("hoseRubber", [F40_TIP - 0.46, 1.46, s * z], [F40_TIP - 0.28, 1.25, s * (z - 0.05)], 0.024, 6);
        m.rod("hoseRubber", [F40_TIP - 0.28, 1.25, s * (z - 0.05)], [F40_TIP - 0.2, 1.07, s * (z - 0.32)], 0.024, 6);
      }
    }
  });
  m.scope("coupler", () => f40Coupler(m, 1, F40_TIP, F40_LENGTH / 2));
}
