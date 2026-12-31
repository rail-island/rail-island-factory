// The Talgo III's measured shape (esTalgoIii.ts): the body's section, the tail's plan and dome, and the Talgo
// script. No design of its own. The cameras of three photographs in assets/talgo-iii/ (Granada side-on, Bilbao
// and Irun three-quarter) were solved together over the shared points - joints 11.6 m apart, wheels on the rail,
// band lines, lamps, porthole, the seam behind the tail - to about 2 px; the heights and distances are read
// through them, so the photographs agree within a few cm.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";

/** Half width, the side's foot (the body folds in below it), the skirt's knee and bottom with their half widths (1.445 and 1.385 m at the knee and bottom, 1.41 m at 2.6 m up: the doors' edges, shrouds and seams in all three photographs), the shoulder where the roof's arc starts, the crown. */
export const W = 1.47, Y = 1.2, A = 0.74, B = 0.43, S = 2.7, C = 3.33;
export const WA = 0.983, WL = 0.943, LEAN = 0.957;
/** The roof arc's exponent and segments, fitted to the dome's outline in Granada and Bilbao; the exponent of the dome's centre line, lower and longer than the roof's arc. */
export const ROOF_POWER = 2.6, ARC = 9, DOME_POWER = 2;
/** The dark lines: under the red band, over it, at the dome's foot (carried along the cars behind the tail car). */
export const LOW_LINE: readonly [number, number] = [1.27, 1.33], HIGH_LINE: readonly [number, number] = [2.23, 2.29], DOME_LINE: readonly [number, number] = [2.62, 2.69];
/** The tail's drum: its depth from the tip to the ribbed body and its plan's superellipse exponent. */
export const JOIN = 1.5, PLAN_POWER = 2.75;

/** The body's half widths by height, [y, half width], as the car kit lofts them. */
export const HALF: Pt[] = [[B, W * WL], [A, W * WA], [Y, W], [S, W * LEAN], ...Array.from({ length: ARC }, (_, i): Pt => {
  const t = ((i + 1) / ARC) * (Math.PI / 2), q = 2 / ROOF_POWER;
  return i + 1 === ARC ? [C, 0] : [S + (C - S) * Math.sin(t) ** q, W * LEAN * Math.cos(t) ** q];
})];

/** The half width at height y. */
export function halfAt(y: number): number {
  for (let i = 1; i < HALF.length; i++) {
    const a = HALF[i - 1]!, b = HALF[i]!;
    if (y <= b[0]) return a[1] + ((Math.max(y, a[0]) - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return 0;
}

/** The tail's centre line, d behind the tip at height y: upright to the dome's foot, then the dome. */
export function profileAt(y: number): number {
  if (y <= S) return 0;
  const t = Math.min(1, (y - S) / (C - S));
  return JOIN * (1 - Math.pow(Math.max(0, 1 - Math.pow(t, DOME_POWER)), 1 / DOME_POWER));
}

/** The tail's surface: d behind the tip at lateral distance `lat` and height y. */
export function drumAt(lat: number, y: number): number {
  const hw = halfAt(y), p = profileAt(y);
  if (hw < 1e-6) return JOIN;
  const t = Math.min(1, Math.abs(lat) / hw);
  return p + (JOIN - p) * (1 - Math.pow(Math.max(0, 1 - Math.pow(t, PLAN_POWER)), 1 / PLAN_POWER));
}

/**
 * The slanted "Talgo" script, traced from the Perpignan door (11 px a decimetre), as strokes [x, y, width] in a
 * box 75 wide and 53 high, y down; the two short lines under its end are the Granada car's.
 */
const SCRIPT: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
  [[5.5, 12, 1], [11, 7, 4.6], [21, 5, 4.6], [36, 3, 3], [51, 1.5, 1]],
  [[26.5, 9, 1], [19, 22, 3], [12, 35, 4.2], [6, 45, 5.4], [1, 50, 1]],
  [[34, 23.5, 1.5], [29, 23.5, 2.5], [22, 28, 3], [17, 35, 3.6], [17, 40, 3.6], [22, 38.5, 2.5], [28, 31, 2], [33, 24, 2]],
  [[33, 24, 3], [27, 33, 3.6], [24, 39, 3.4], [31, 36.5, 2], [34, 34, 1]],
  [[34, 37, 3.6], [39, 25, 4], [47, 12, 3.8], [55, 2.5, 3], [57.5, 3, 2], [55, 11, 2], [48, 19, 2], [44, 22, 1]],
  [[34, 37, 3.6], [40, 35, 2], [43, 32, 1]],
  [[61, 20, 1.5], [55, 20.5, 2.5], [48, 26, 3.4], [44, 33, 3.6], [45, 37, 3.4], [50, 34, 2.5], [56, 26, 2], [60, 21, 2]],
  [[60, 21, 3], [55, 31, 3.6], [49, 42, 3.8], [42, 49, 3], [32, 52.5, 1]],
  [[73, 18.5, 2], [67, 22, 3], [62, 29, 3.6], [61.5, 34, 3.4], [66, 34, 3], [72, 28, 3], [73, 19, 2.5]],
  [[57, 34, 1], [61, 32, 2]],
  [[56, 47, 1.2], [68, 43.5, 1.2]], [[57, 51.5, 1.2], [69, 48, 1.2]],
];

/** The Granada car's pen against Perpignan's. */
const PEN = 0.85;

/** The script as triangles in (u right, v up), its box `w` wide with its lower left corner at (0, 0). */
export function talgoScript(w: number): Pt[] {
  const k = w / 75, out: Pt[] = [];
  for (const line of SCRIPT)
    for (let i = 0; i + 1 < line.length; i++) {
      const [xa, ya, wa] = line[i]!, [xb, yb, wb] = line[i + 1]!;
      const [ax, ay, bx, by] = [xa * k, (53 - ya) * k, xb * k, (53 - yb) * k];
      const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l;
      // the pen's own width, and each stroke run on a little so that the bends close
      const [ha, hb] = [(wa * k * PEN) / 2, (wb * k * PEN) / 2], ex = ((bx - ax) / l) * 0.3 * Math.min(ha, hb), ey = ((by - ay) / l) * 0.3 * Math.min(ha, hb);
      const p: Pt = [ax - ex + nx * ha, ay - ey + ny * ha], q: Pt = [ax - ex - nx * ha, ay - ey - ny * ha], r: Pt = [bx + ex - nx * hb, by + ey - ny * hb], t: Pt = [bx + ex + nx * hb, by + ey + ny * hb];
      out.push(p, q, r, p, r, t);
    }
  return out;
}

/** A regular polygon's outline of n points, half axes a and b, about (0, 0). */
export const oval = (a: number, b: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = ((i + 0.5) * 2 * Math.PI) / n; return [a * Math.cos(t), b * Math.sin(t)]; });

/** A ring between two outlines of equal count, as triangles. */
export function annulus(outer: readonly Pt[], inner: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    out.push(outer[i]!, outer[j]!, inner[j]!, outer[i]!, inner[j]!, inner[i]!);
  }
  return out;
}

/** A convex outline as a fan of triangles. */
export function fan(o: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i + 1 < o.length; i++) out.push(o[0]!, o[i]!, o[i + 1]!);
  return out;
}

/** A rectangle's outline with its corners rounded at r, in five steps each. */
export function rounded(hw: number, hh: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [sx, sy, a0] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]] as const)
    for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2); out.push([sx * (hw - r) + r * Math.cos(a), sy * (hh - r) + r * Math.sin(a)]); }
  return out;
}

/** Quads as triangles. */
export const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
