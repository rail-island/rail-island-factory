// What the GE ES44AC (geEs44ac.ts) is drawn with: its measures, text and planar polygons painted by height,
// the prow's plane (the nose's two faces meeting on the centre line) and the two GE trucks of the class.
// Metres, +X toward the nose, +Z right, wheel contact at y = 0. See docs/models/us-diesels.md.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, coil, extrude, plate, side } from "./dieselParts.ts";
import type { Band } from "./usHoodKit.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;

// ---------------------------------------------------------------------------
// Measures: the published figures (73 ft 2 in over the couplers, 50 ft 4 in truck centres, 13 ft 2 in wheelbase,
// 42 in wheels, 15 ft 5 in over the cab, 10 ft 3 in wide), and CSX 755's near-orthographic side at 53 px/m
// (all x and the heights over the rail), checked on BNSF 6186 and 5824, UP 5320 and KCS 4694.

export const LENGTH = ft(73, 2); // 22.30 m
export const D = 1.72; // walkway top
export const DECK_HALF = 1.58;
/** The step wells: the treads run from here out to the end. */
export const STEP_X = 9.99;
/** The nose: half width, the front corners' x, how far the prow reaches ahead of them, corner and ridge heights. */
export const H = 1.56;
export const NOSE_X = 9.85;
export const PROW = 0.3;
export const FACE_CORNER = 3.28;
export const RIDGE = 3.58;
/** The long hood: half width, rear face. */
export const HOOD_HALF = 1.1;
export const HOOD_REAR = -9.6;
export const TRUCK_CENTRE = ft(50, 4) / 2;
export const AXLE = ft(6, 7);
export const WHEEL_R = ft(0, 21);

/** Text laid on a plane: u along `ux`, v up, from origin o (the text's bottom centre), facing n; `slant` leans it (italic). */
export function planeText(m: MeshBuilder, mat: string, text: string, o: Vec3, ux: Vec3, n: Vec3, h: number, w: number, gap: number, slant = 0, stroke = h * (slant > 0 ? 0.24 : 0.16)): void {
  const tw = strokeWidth(text, w, gap);
  const pts = strokeText(text, -tw / 2, 0, h, w, gap, false, stroke).map(([u, v]): Vec3 => {
    const uu = u + slant * v;
    return [o[0] + ux[0] * uu, o[1] + v, o[2] + ux[2] * uu];
  });
  m.facets(mat, pts, n);
}

/** Text on a side wall z = s * zw reading left to right from outside, centred at xc. */
export function sideWords(m: MeshBuilder, mat: string, text: string, s: number, zw: number, xc: number, y0: number, h: number, w: number, gap: number, slant = 0): void {
  planeText(m, mat, text, [xc, y0, s * zw], [s, 0, 0], [0, 0, s], h, w, gap, slant);
}

/** Text on a face x = e * xf reading left to right from outside, centred at zc. */
export function endWords(m: MeshBuilder, mat: string, text: string, e: number, xf: number, zc: number, y0: number, h: number, w: number, gap: number, slant = 0): void {
  planeText(m, mat, text, [e * xf, y0, zc], [0, 0, -e], [e, 0, 0], h, w, gap, slant);
}

/** A polygon in (u, y) on the side wall z = s * zw, u along x; any simple polygon. */
export function sidePoly(m: MeshBuilder, mat: string, s: number, zw: number, pts: ReadonlyArray<readonly [number, number]>): void {
  polygon(m, mat, pts.map(([x, y]): Vec3 => [x, y, s * zw]), [0, 0, s]);
}

/** A polygon in (z, y) on the face x = e * xf. */
export function facePoly(m: MeshBuilder, mat: string, e: number, xf: number, pts: ReadonlyArray<readonly [number, number]>): void {
  polygon(m, mat, pts.map(([z, y]): Vec3 => [e * xf, y, z]), [e, 0, 0]);
}

// ---------------------------------------------------------------------------
// Faces: any simple planar polygon, triangulated by ear clipping, painted by height

export function project(n: Vec3): (p: Vec3) => [number, number] {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  if (ax >= ay && ax >= az) return (p) => [p[2], p[1]];
  if (ay >= az) return (p) => [p[0], p[2]];
  return (p) => [p[0], p[1]];
}

export function triangulate(pts: readonly Vec3[], n: Vec3): Vec3[] {
  const pr = project(n);
  const q = pts.map(pr);
  let area = 0;
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!;
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = area >= 0 ? 1 : -1;
  const idx = q.map((_, i) => i);
  const out: Vec3[] = [];
  const cross = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 1000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const ia = idx[(k + idx.length - 1) % idx.length]!, ib = idx[k]!, ic = idx[(k + 1) % idx.length]!;
      const a = q[ia]!, b = q[ib]!, c = q[ic]!;
      if (sgn * cross(a, b, c) <= 1e-12) continue;
      let inside = false;
      for (const j of idx) {
        if (j === ia || j === ib || j === ic) continue;
        const p = q[j]!;
        if (sgn * cross(a, b, p) >= 0 && sgn * cross(b, c, p) >= 0 && sgn * cross(c, a, p) >= 0) { inside = true; break; }
      }
      if (inside) continue;
      out.push(pts[ia]!, pts[ib]!, pts[ic]!);
      idx.splice(k, 1);
      cut = true;
      break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push(pts[idx[0]!]!, pts[idx[1]!]!, pts[idx[2]!]!);
  return out;
}

export function polygon(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  m.facets(mat, triangulate(pts, n), n);
}

export function clipY3(poly: readonly Vec3[], lo: number, hi: number): Vec3[] {
  const cut = (pts: readonly Vec3[], keep: (y: number) => boolean, at: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
      const kp = keep(p[1]), kq = keep(q[1]);
      if (kp) out.push(p);
      if (kp !== kq) {
        const t = (at - p[1]) / (q[1] - p[1]);
        out.push([p[0] + (q[0] - p[0]) * t, at, p[2] + (q[2] - p[2]) * t]);
      }
    }
    return out;
  };
  return cut(cut(poly, (y) => y >= lo, lo), (y) => y <= hi, hi);
}

export function bandAt(bands: readonly Band[], y: number): string {
  for (const b of bands) if (y >= b[0] - 1e-9 && y < b[1] - 1e-9) return b[2];
  return y < bands[0]![0] ? bands[0]![2] : bands[bands.length - 1]![2];
}

/** A planar polygon painted by the bands at each height (split exactly at the band edges). */
export function paintedPolygon(m: MeshBuilder, bands: readonly Band[], pts: readonly Vec3[], n: Vec3): void {
  const tris = triangulate(pts, n);
  const cuts = [-Infinity, ...[...new Set(bands.flatMap((b) => [b[0], b[1]]))].sort((a, b) => a - b), Infinity];
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    const ys = t.map((p) => p[1]);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const lo = cuts[k]!, hi = cuts[k + 1]!;
      if (hi <= Math.min(...ys) + 1e-9 || lo >= Math.max(...ys) - 1e-9) continue;
      const piece = clipY3(t, lo, hi);
      if (piece.length < 3) continue;
      const py = piece.map((p) => p[1]);
      const mat = bandAt(bands, (Math.min(...py) + Math.max(...py)) / 2);
      const fan: Vec3[] = [];
      for (let j = 1; j + 1 < piece.length; j++) fan.push(piece[0]!, piece[j]!, piece[j + 1]!);
      m.facets(mat, fan, n);
    }
  }
}

export function normalOf(pts: readonly Vec3[]): Vec3 {
  const nv: Vec3 = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    nv[0] += (a[1] - b[1]) * (a[2] + b[2]);
    nv[1] += (a[2] - b[2]) * (a[0] + b[0]);
    nv[2] += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(...nv) || 1;
  return [nv[0] / l, nv[1] / l, nv[2] / l];
}

/** The outward normal of a polygon, flipped to agree with the rough direction `out`. */
export function outward(pts: readonly Vec3[], out: Vec3): Vec3 {
  const n = normalOf(pts);
  return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? n : [-n[0], -n[1], -n[2]];
}


export const mz = (p: Vec3, s: number): Vec3 => [p[0], p[1], s * p[2]];

/** x of the nose's front at z: two planes meeting in a shallow prow on the centre line (UP 5395, BNSF 5824). */
export const noseAt = (z: number): number => NOSE_X + PROW * (1 - Math.abs(z) / H);

/** Loose triangles in (z, y) laid on the nose's two front planes, split on the centre line. */
export function noseFacets(m: MeshBuilder, mat: string, tris: ReadonlyArray<readonly [number, number]>, off = 0.004): void {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    for (const s of [-1, 1]) {
      const cut: Array<[number, number]> = [];
      for (let k = 0; k < 3; k++) {
        const p = t[k]!, q = t[(k + 1) % 3]!;
        if (p[0] * s >= 0) cut.push([p[0], p[1]]);
        if (p[0] * q[0] < 0 && p[0] * s >= 0 !== q[0] * s >= 0) cut.push([0, p[1] + ((q[1] - p[1]) * p[0]) / (p[0] - q[0])]);
      }
      if (cut.length < 3 || cut.every((p) => Math.abs(p[0]) < 1e-9)) continue;
      const v = cut.map(([z, y]): Vec3 => [noseAt(z) + off, y, z]);
      const out: Vec3[] = [];
      for (let j = 1; j + 1 < v.length; j++) out.push(v[0]!, v[j]!, v[j + 1]!);
      m.facets(mat, out, [1, 0, s * (PROW / H)]);
    }
  }
}

/** A polygon in (z, y) on the nose's front. */
export function nosePoly(m: MeshBuilder, mat: string, pts: ReadonlyArray<readonly [number, number]>, off = 0.004): void {
  noseFacets(m, mat, flat(pts), off);
}

/** Text on the nose's front, centred at zc and reading from ahead. */
export function noseWords(m: MeshBuilder, mat: string, text: string, zc: number, y0: number, h: number, w: number, gap: number, slant = 0, stroke = h * 0.2, off = 0.004): void {
  const tw = strokeWidth(text, w, gap);
  noseFacets(m, mat, strokeText(text, -tw / 2, 0, h, w, gap, false, stroke).map(([u, v]): [number, number] => [zc - u - slant * v, y0 + v]), off);
}

/** A simple polygon in the plane as loose triangles. */
export function flat(pts: ReadonlyArray<readonly [number, number]>): Array<[number, number]> {
  return triangulate(pts.map(([u, v]): Vec3 => [u, v, 0]), [0, 0, 1]).map((p): [number, number] => [p[0], p[1]]);
}

/** CSX's own heavy slab letters (CSX 755, 795), as polygons in a unit height; [polygon, left edge, width]. */
const CSX_LETTERS: ReadonlyArray<readonly [ReadonlyArray<readonly [number, number]>, number, number]> = [
  [[[1, 1], [0.52, 1], [0.32, 0.96], [0.14, 0.86], [0.03, 0.69], [0, 0.5], [0.03, 0.31], [0.14, 0.14], [0.32, 0.04], [0.52, 0], [1, 0], [1, 0.36], [0.55, 0.36], [0.38, 0.41], [0.31, 0.52], [0.38, 0.63], [0.55, 0.68], [1, 0.68]], 0, 0.93],
  [[[1, 1], [0.32, 1], [0.09, 0.91], [0, 0.75], [0.06, 0.58], [0.24, 0.47], [0.56, 0.36], [0.5, 0.29], [0, 0.29], [0, 0], [0.68, 0], [0.91, 0.09], [1, 0.25], [0.94, 0.42], [0.76, 0.53], [0.44, 0.64], [0.5, 0.71], [1, 0.71]], 1.0, 0.63],
  [[[0, 1], [1, 1], [1, 0.77], [0.86, 0.77], [0.67, 0.5], [0.8, 0.22], [1, 0.22], [1, 0], [0, 0], [0, 0.22], [0.14, 0.22], [0.33, 0.5], [0.12, 0.77], [0, 0.77]], 1.66, 1.06],
];
export const CSX_WIDTH = 2.72;
/** "CSX" as loose triangles (u, v) from the origin, h tall, `wide` its width's stretch; the darts in the X apart. */
export function csxLetters(h: number, wide = 1): { letters: Array<[number, number]>; darts: Array<[number, number]> } {
  const letters: Array<[number, number]> = [], darts: Array<[number, number]> = [];
  for (const [poly, u0, w] of CSX_LETTERS) for (const [u, v] of flat(poly)) letters.push([(u0 + u * w) * h * wide, v * h]);
  for (const [u, v] of [[0.45, 1], [0.55, 1], [0.5, 0.74], [0.45, 0], [0.55, 0], [0.5, 0.26]] as const) darts.push([(1.66 + u * 1.06) * h * wide, v * h]);
  return { letters, darts };
}

/** BNSF's heavy italic letters as bars in a unit square: [u0, u1, v0, v1]; the N's diagonal apart. */
const BNSF_LETTERS: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[0, 0.28, 0, 1], [0.28, 0.86, 0.8, 1], [0.28, 0.9, 0.41, 0.6], [0.28, 0.93, 0, 0.2], [0.68, 0.95, 0.58, 0.92], [0.72, 1, 0.08, 0.46]],
  [[0, 0.27, 0, 1], [0.73, 1, 0, 1]],
  [[0.05, 1, 0.79, 1], [0, 0.28, 0.48, 0.93], [0.06, 0.94, 0.41, 0.6], [0.72, 1, 0.07, 0.53], [0, 0.95, 0, 0.21]],
  [[0, 0.28, 0, 1], [0.28, 1, 0.79, 1], [0.28, 0.86, 0.4, 0.6]],
];
/** "BNSF" as loose triangles (u, v) centred on u, h tall, each letter w wide with `gap` between, every bar grown by g. */
export function bnsfLetters(h: number, w: number, gap: number, g = 0, slant = 0.5): Array<[number, number]> {
  const out: Array<[number, number]> = [], half = (4 * w + 3 * gap) / 2;
  const quad = (q: ReadonlyArray<readonly [number, number]>, k: number) => {
    const p = q.map(([u, v]): [number, number] => [k * (w + gap) - half + u + slant * (v - h / 2), v]);
    out.push(p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!);
  };
  BNSF_LETTERS.forEach((bars, k) => {
    for (const [a, b, c, d] of bars) quad([[a * w - g, c * h - g], [b * w + g, c * h - g], [b * w + g, d * h + g], [a * w - g, d * h + g]], k);
    if (k === 1) quad([[0.68 * w - g, -g], [w + g, -g], [0.32 * w + g, h + g], [-g, h + g]], k);
  });
  return out;
}

// ---------------------------------------------------------------------------
// The trucks. t runs along the truck outward to the locomotive's end; past t = 2.23 the step panels hide it.

const Z0 = 1.05, Z1 = 1.2;
const T_END = 2.23;

function wheelsets(m: MeshBuilder, xc: number): void {
  const n = 20, ay = WHEEL_R * Math.cos(Math.PI / n);
  for (const dx of [-AXLE, 0, AXLE])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -1.04, axle, 1.04);
      for (const s of [-1, 1]) {
        extrude(m, "steel", "z", ngon(n, WHEEL_R, Math.PI / n, x, ay), side(s, 0.665, 0.8));
        extrude(m, "wheel", "z", ngon(14, WHEEL_R * 0.82, 0, x, ay), side(s, 0.8, 0.82));
      }
    });
}

/** The top or bottom line of a casting: heights by t, straight between. */
function lineAt(table: ReadonlyArray<readonly [number, number]>, t: number): number {
  for (let i = 1; i < table.length; i++) {
    const [t0, y0] = table[i - 1]!, [t1, y1] = table[i]!;
    if (t <= t1) return y0 + ((y1 - y0) * (t - t0)) / (t1 - t0);
  }
  return table[table.length - 1]![1];
}

/**
 * One GE truck. The Hi-Ad casting (BNSF 6186 and 5947, UP 5320): a straight beam with a hump over the middle axle,
 * a broad pedestal round each axle with a spring on either wing. The steerable one (CSX 755, 795): a casting with
 * two bellies, a raised arch bar over the middle axle, narrow boxes on links and dampers.
 */
export function geTruck(m: MeshBuilder, mat: string, e: number, steerable: boolean): void {
  const xc = e * TRUCK_CENTRE, X = (t: number) => xc + e * t, ay = WHEEL_R;
  const span = (a: number, b: number): [number, number] => (e > 0 ? [X(a), X(b)] : [X(b), X(a)]);
  wheelsets(m, xc);
  const top: ReadonlyArray<readonly [number, number]> = steerable
    ? [[-2.75, 0.98], [-2.45, 1.05], [2.4, 1.05]]
    : [[-2.85, 0.9], [-2.5, 1.0], [-1.25, 0.98], [-0.75, 1.1], [0.75, 1.1], [1.25, 0.98], [2.4, 1.0]];
  const bottom: ReadonlyArray<readonly [number, number]> = steerable
    ? [[-2.75, 0.86], [-1.75, 0.8], [-1.25, 0.44], [-0.55, 0.44], [-0.3, 0.68], [0.3, 0.68], [0.55, 0.44], [1.25, 0.44], [1.75, 0.8], [2.4, 0.84]]
    : [[-2.85, 0.76], [-2.6, 0.62], [-2.28, 0.62], [-2.279, 0.8], [-1.736, 0.8], [-1.735, 0.62], [-0.271, 0.62], [-0.27, 0.8], [0.27, 0.8], [0.271, 0.62], [1.735, 0.62], [1.736, 0.8], [2.4, 0.8]];
  const ts = [...new Set([...top.map((p) => p[0]), ...bottom.map((p) => p[0]), T_END])].filter((t) => t <= T_END).sort((a, b) => a - b);
  const up = ts.map((t): [number, number] => [X(t), lineAt(top, t)]), low = ts.map((t): [number, number] => [X(t), lineAt(bottom, t)]);
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      plate(m, mat, up, low, ...side(s, Z0, Z1));
      // the lightening holes between the axles
      for (const t of [-1.02, 1.02]) polygon(m, "black", ngon(8, 0.075, 0, X(t), steerable ? 0.9 : 0.82).map(([x, y]): Vec3 => [x, y, s * (Z1 + 0.004)]), [0, 0, s]);
    }
  });
  m.scope("axle boxes", () => {
    for (const a of [-AXLE, 0, AXLE])
      for (const s of [-1, 1]) {
        const cut = (t: number) => Math.min(t, T_END);
        if (steerable) {
          const box = ([[a - 0.3, 0.3], [a + 0.3, 0.3], [a + 0.3, 0.55], [a + 0.18, 0.78], [a - 0.18, 0.78], [a - 0.3, 0.55]] as const).map(([t, y]): [number, number] => [X(cut(t)), y]);
          extrude(m, mat, "z", box, side(s, Z0, Z1 + 0.03));
        } else {
          block(m, mat, ...span(a - 0.58, cut(a + 0.58)), 0.23, 0.34, ...side(s, Z0, Z1 + 0.02));
          const ped = ([[a - 0.33, 0.34], [a + 0.33, 0.34], [a + 0.25, 0.78], [a - 0.25, 0.78]] as const).map(([t, y]): [number, number] => [X(cut(t)), y]);
          extrude(m, mat, "z", ped, side(s, Z0, Z1 + 0.02));
        }
        // the bearing's cover
        extrude(m, "spring", "z", ngon(10, 0.13, 0, X(a), ay), side(s, Z1, Z1 + 0.05));
        extrude(m, mat, "z", ngon(8, 0.08, 0, X(a), ay), side(s, Z1 + 0.05, Z1 + 0.065));
      }
  });
  m.scope("springs", () => {
    for (const a of [-AXLE, 0, AXLE])
      for (const d of steerable ? [-0.42] : [-0.45, 0.45]) {
        if (a + d > T_END) continue;
        for (const s of [-1, 1]) if (steerable) block(m, mat, ...span(a - 0.54, a - 0.3), 0.3, 0.361, ...side(s, Z0 - 0.02, Z1));
        for (const s of [-1, 1]) coil(m, "spring", X(a + d), s * (Z0 + 0.08), steerable ? 0.36 : 0.34, steerable ? 0.8 : 0.62, 0.1, 3, 6);
      }
  });
  if (steerable)
    m.scope("arch bars", () => {
      const hi: ReadonlyArray<readonly [number, number]> = [[-1.12, 0.8], [-0.78, 0.8], [-0.22, 1.09], [0.22, 1.09], [0.68, 0.8], [1.02, 0.8]];
      const lo: ReadonlyArray<readonly [number, number]> = [[-1.12, 0.64], [-0.7, 0.64], [-0.16, 0.93], [0.16, 0.93], [0.6, 0.64], [1.02, 0.64]];
      for (const s of [-1, 1]) plate(m, mat, hi.map(([t, y]): [number, number] => [X(t), y]), lo.map(([t, y]): [number, number] => [X(t), y]), ...side(s, Z1, Z1 + 0.09));
    });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1])
      for (const [a, b, rod] of [[-2.78, -2.32, -1.7], [1.72, 2.18, 1.3]] as const) {
        const q = ngon(8, 0.13, Math.PI / 8, s * (Z1 - 0.02), 1.06);
        const [x0, x1] = span(a, b);
        m.sweep(mat, "x", q, x0, q, x1);
        m.rod("spring", [X(a < 0 ? b : a), 1.06, s * Z1], [X(rod), 1.03, s * Z1], 0.03, 5);
        // the damper down to the axle box
        if (steerable) m.rod("spring", [X(a < 0 ? b + 0.06 : a - 0.06), 0.96, s * (Z1 + 0.06)], [X(a < 0 ? b + 0.12 : a - 0.12), 0.5, s * (Z1 + 0.06)], 0.045, 6);
      }
  });
  m.scope("motors", () => {
    // the traction motors, the transoms and the bolster, dark in the gap between the casting and the sill
    for (const t of [-AXLE + 0.5, 0.5, AXLE - 0.5]) block(m, "underframe", ...span(t - 0.36, t + 0.36), 0.3, 1.0, -0.6, 0.6);
    for (const t of [-2.7, -0.95, 0.9]) block(m, "underframe", ...span(t - 0.12, t + 0.12), 0.72, 0.94, -Z0, Z0);
    block(m, "underframe", ...span(-0.5, 0.5), 0.9, 1.3, -1.0, 1.0);
  });
}
