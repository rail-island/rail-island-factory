// The drawing frame of the Skoda centre-cab shunters (cd110.ts) and the measures
// their body (cd110Body.ts) and running gear (cd110Under.ts) share.
//
// The locomotive looks the same turned end for end: seen from either side the
// cab door stands at the viewer's left and the little hood window at the
// viewer's right (photographs of both sides, assets/cd-110/PHOTOS.md). So every
// part is drawn for one half and turned about the vertical axis: `s` is +1 for
// the +X hood and the +Z side, -1 for the other, and a point (u, y, w) lies at
// (s u, y, s w).
//
// Measured on five photographs whose cameras were solved together from the
// published 14.40 m over the buffers, the axles and the sill's ribs; the points
// agree within about 2 cm. The wheels are 1.05 m.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { surfaceDecal, type Place } from "./czElectricKit.ts";

/** Half the length over the buffers, the headstock's |x| and the pivots' |x|. */
export const BUFFERS = 7.2, HEAD = 6.62, PIVOT = 3.15;
/** The sill: its top (the deck), its underside, its outer face and where it starts to taper toward the headstock. */
export const DECK = 1.482, SILL = 0.915, SILL_W = 1.457, TAPER = 5.62;
/** The lower deck before the hood's end, and where the slope down to it ends. */
export const STEP_Y = 1.335, STEP_X = 6.22, HEAD_W = 1.22;

/** The model point of (u, y, w) in half `s`. */
export const pt = (s: number, u: number, y: number, w: number): Vec3 => [s * u, y, s * w];

/** A closed box in half `s`. */
export function box(m: MeshBuilder, s: number, mat: string, u0: number, u1: number, y0: number, y1: number, w0: number, w1: number): void {
  if (s > 0) block(m, mat, u0, u1, y0, y1, w0, w1);
  else block(m, mat, -u1, -u0, y0, y1, -w1, -w0);
}

/** An upright wall `w` off the centre line on the side `k` (+1 the half's own side, -1 the other): (u, y). */
export const sidePlace = (s: number, k: number, w: number): Place => (u, y, d) => pt(s, u, y, k * (w + d));
/** That wall's outward direction. */
export const sideNormal = (s: number, k: number): Vec3 => [0, 0, s * k];
/** An upright face `u0` off the middle, seen from ahead: (w, y). */
export const endPlace = (s: number, u0: number): Place => (w, y, d) => pt(s, u0 + d, y, w);

/** A round bar along the length, from u0 to u1. */
export function barU(m: MeshBuilder, s: number, mat: string, n: number, r: number, w: number, y: number, u0: number, u1: number, r1 = r): void {
  m.sweep(mat, "x", ngon(n, r, 0, s * w, y), s * u0, ngon(n, r1, 0, s * w, y), s * u1);
}
/** A round bar across, from w0 to w1. */
export function barW(m: MeshBuilder, s: number, mat: string, n: number, r: number, u: number, y: number, w0: number, w1: number, r1 = r): void {
  m.sweep(mat, "z", ngon(n, r, 0, s * u, y), s * w0, ngon(n, r1, 0, s * u, y), s * w1);
}

/** A tube through points of half `s`: its joints and its ends, which stand in what they are fixed to, are left open unless `closed`. */
export function pipe(m: MeshBuilder, s: number, mat: string, r: number, pts: readonly Vec3[], n = 5, closed = false): void {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    m.rod(mat, pt(s, a[0], a[1], a[2]), pt(s, b[0], b[1], b[2]), r, n, closed || pts.length === 2);
  }
}

/** A convex outline with its corners cut round by `r` (counter-clockwise in, counter-clockwise out). */
export function roundPoly(q: Ring, r: number, n = 3): Ring {
  const out: Ring = [];
  for (let i = 0; i < q.length; i++) {
    const p = q[i]!, a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la * 0.45) / la, rb = Math.min(r, lb * 0.45) / lb;
    const p0: [number, number] = [p[0] + (a[0] - p[0]) * ra, p[1] + (a[1] - p[1]) * ra];
    const p1: [number, number] = [p[0] + (b[0] - p[0]) * rb, p[1] + (b[1] - p[1]) * rb];
    for (let k = 0; k <= n; k++) {
      const t = k / n, c0 = (1 - t) * (1 - t), c1 = 2 * t * (1 - t), c2 = t * t;
      out.push([p0[0] * c0 + p[0] * c1 + p1[0] * c2, p0[1] * c0 + p[1] * c1 + p1[1] * c2]);
    }
  }
  return out;
}

/** The outline grown by `d` about its middle, for the frame round a pane. */
export function grown(q: Ring, d: number): Ring {
  const cu = q.reduce((t, p) => t + p[0], 0) / q.length, cv = q.reduce((t, p) => t + p[1], 0) / q.length;
  return q.map(([u, v]): [number, number] => [u + Math.sign(u - cu) * d, v + Math.sign(v - cv) * d]);
}

/** A triangle list in (u, v) as one-triangle rings for surfaceDecal. */
export function triRings(pts: ReadonlyArray<[number, number]>): Ring[] {
  const out: Ring[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) out.push([pts[i]!, pts[i + 1]!, pts[i + 2]!]);
  return out;
}

/**
 * White digits as on the enamelled plates, centred at (u, v), `h` high and at
 * most `room` wide. `flip` for a face whose reader's right is -u (the ends).
 */
export function plateDigits(m: MeshBuilder, at: Place, n: Vec3, text: string, u: number, v: number, h: number, room: number, d: number, flip: boolean): void {
  const natural = wordWidth(text, h, { width: 0.62, weight: 0.17, gap: 0.17 });
  const k = Math.min(1, room / natural);
  const style = { width: 0.62 * k, weight: 0.17 * Math.max(0.8, k), gap: 0.17 * k };
  const w = wordWidth(text, h, style);
  surfaceDecal(m, "white", at, n, triRings(letters(text, flip ? u + w / 2 : u - w / 2, v - h / 2, h, flip, style)), d);
}
