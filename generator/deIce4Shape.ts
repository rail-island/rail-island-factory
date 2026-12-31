// The surface of the ICE 4's nose, from its tip to the cars' body between the first window and the
// first door (docs/models/germany-trains.md, "ICE 4"): the blunt hatch over the coupler with its ridge,
// the bonnet rising to the windscreen, the white dome over it, the shoulders falling from the dome to the
// broad sides, the skirt under them. Measured on the true side view of set 9204 at Hannover and with
// cameras fitted together to six more photographs (assets/db-ice4/SOURCES.md), whose points agree within
// about 4 cm; the centre line is the DB data sheet's drawing's (160 px/m).
//
// d metres run back from the tip, y up from the rail, z out from the centre line. The surface is a chart
// (noseChart.ts), u round the section: 0 the crown, 1 and 2 the bonnet and the windscreen's edge, 3 the
// shoulder, 4 the head of the window band, 5 the widest height, 6 the foot of the white, 7 the skirt's
// edge, 8 the centre line below.

import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { NoseChart, smooth } from "./noseChart.ts";

type At = (d: number) => number;

/** Where the nose ends: between the first window and the first door. */
export const JOIN = 7.66;
/** The cars' section: the kit's body down to the foot of the doors (B, A), the skirts under it the model's own. */
export const BODY = { W: 1.426, Y: 1.35, S: 3.15, C: 4.1, FRONT_C: 3.87, lean: 0.943, B: 0.93, A: 0.945, wa: 1.421 / 1.426, wl: 1.42 / 1.426 } as const;
/** The roof from the shoulder in to the crown [half width, y] under the front's crown: flat on top, its edges steep (the joint's bend at Hannover). */
export const ROOF: readonly Pt[] = [[1.3, 3.29], [1.24, 3.41], [1.15, 3.6], [1.03, 3.73], [0.82, 3.81], [0.45, 3.858]];
/** The roof's points under a crown C. */
export const roofOf = (C: number): Pt[] => ROOF.map(([z, y]): Pt => [z, BODY.S + ((y - BODY.S) * (C - BODY.S)) / (BODY.FRONT_C - BODY.S)]);
/** The skirt's section [y, half width] from the body's foot to its edge. */
export const HEM: readonly Pt[] = [[0.93, 1.42], [0.845, 1.412], [0.6, 1.375], [0.34, 1.28]];
/** The skirt's half width at a height. */
export const hemAt = (y: number): number => edgeAt([...HEM].reverse(), y);
/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 4.98;

const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The centre line over the hatch, its ridge at 0.17, the bonnet, the windscreen and the dome. */
const TOP = smooth([[0.1, 1.355], [0.17, 1.455], [0.25, 1.475], [0.35, 1.505], [0.49, 1.625], [0.62, 1.745], [0.89, 1.965], [1.14, 2.15], [1.42, 2.345], [2.08, 2.755], [2.64, 3.09], [3.08, 3.31], [3.7, 3.575], [4.33, 3.75], [4.96, 3.84], [5.83, 3.87]]);

/** A control line behind the tip's front: d, height, half width. */
type Row = readonly [number, number, number];
const track = (t: readonly Row[]): readonly [At, At] => [smooth(t.map((p): Pt => [p[0], p[1]])), smooth(t.map((p): Pt => [p[0], p[2]]))];
/** The control lines u = 1 ... 8 ahead of the body. */
const LINES: ReadonlyArray<readonly [At, At]> = [
  track([[0.1, 1.33, 0.38], [0.17, 1.44, 0.42], [0.25, 1.468, 0.46], [0.35, 1.5, 0.48], [0.5, 1.63, 0.49], [0.7, 1.79, 0.49], [1, 2.03, 0.5], [1.42, 2.325, 0.52], [2.08, 2.735, 0.55], [2.64, 3.07, 0.57], [3.08, 3.29, 0.58], [3.7, 3.55, 0.58], [4.33, 3.725, 0.55], [4.96, 3.82, 0.5]]),
  track([[0.1, 1.235, 0.65], [0.17, 1.355, 0.71], [0.25, 1.42, 0.77], [0.35, 1.478, 0.82], [0.5, 1.62, 0.84], [0.7, 1.75, 0.84], [1, 1.975, 0.84], [1.42, 2.27, 0.85], [2.08, 2.675, 0.88], [2.64, 3.0, 0.91], [3.08, 3.21, 0.93], [3.7, 3.45, 0.95], [4.33, 3.63, 0.95], [4.96, 3.74, 0.93]]),
  track([[0.1, 1.1, 0.82], [0.17, 1.19, 0.856], [0.25, 1.29, 0.896], [0.35, 1.418, 0.947], [0.5, 1.605, 1.02], [0.7, 1.69, 1.055], [1, 1.845, 1.09], [1.3, 2.06, 1.12], [1.63, 2.295, 1.15], [2.04, 2.52, 1.175], [2.45, 2.745, 1.185], [3.1, 3.02, 1.195], [3.85, 3.2, 1.21], [4.9, 3.36, 1.225]]),
  track([[0.1, 1.07, 0.82], [0.17, 1.11, 0.857], [0.25, 1.165, 0.896], [0.35, 1.235, 0.943], [0.5, 1.34, 1.01], [0.7, 1.42, 1.06], [1, 1.52, 1.135], [1.3, 1.68, 1.19], [1.65, 1.86, 1.235], [2.04, 2.03, 1.265], [2.46, 2.22, 1.29], [3.1, 2.48, 1.32], [3.6, 2.62, 1.345], [4.1, 2.74, 1.362], [5.1, 2.81, 1.372]]),
  track([[0.1, 1.03, 0.82], [0.17, 1.035, 0.855], [0.25, 1.04, 0.892], [0.35, 1.05, 0.937], [0.5, 1.08, 1.0], [0.7, 1.1, 1.055], [1, 1.14, 1.135], [1.3, 1.2, 1.215], [1.65, 1.25, 1.292], [2.25, 1.3, 1.355], [2.85, 1.35, 1.393], [3.4, 1.35, 1.415], [4.2, 1.35, 1.426]]),
  track([[0.1, 0.92, 0.8], [0.17, 0.86, 0.835], [0.25, 0.83, 0.865], [0.35, 0.79, 0.885], [0.5, 0.77, 0.92], [0.7, 0.74, 0.955], [1, 0.74, 1.03], [1.65, 0.76, 1.225], [2.25, 0.79, 1.325], [2.7, 0.815, 1.38], [3.2, 0.845, 1.405], [4.2, 0.845, 1.412]]),
  track([[0.1, 0.815, 0.6], [0.17, 0.72, 0.64], [0.25, 0.655, 0.665], [0.35, 0.59, 0.7], [0.5, 0.525, 0.75], [0.7, 0.47, 0.81], [1, 0.41, 0.92], [1.65, 0.365, 1.165], [2.63, 0.36, 1.27], [3.2, 0.34, 1.28]]),
  track([[0.1, 0.74, 0], [0.17, 0.655, 0], [0.25, 0.58, 0], [0.35, 0.52, 0], [0.5, 0.465, 0], [0.7, 0.425, 0], [1, 0.38, 0], [1.65, 0.355, 0], [2.63, 0.35, 0], [3.2, 0.34, 0]]),
];
/** The tip's front as a share of its section at 0.1, about its middle: nearly flat, its edge rounded. */
const FRONT = smooth([[0, 0], [0.01, 0.34], [0.035, 0.62], [0.065, 0.83], [0.1, 1]]);
const MIDDLE = 1.04;

/** The cars' own section by u: the roof's corners stand on the skin's columns, so that the nose meets the body all round. */
const ARC_U: readonly number[] = [0, 0.8, 1.6, 2.2, 2.6, 3, 3.5, 4];
export function bodySection(u: number, C: number): Pt {
  const arc: Pt[] = [[C, 0], ...roofOf(C).map((p): Pt => [p[1], p[0]]).reverse(), [BODY.S, BODY.W * BODY.lean]];
  const ring: Pt[] = [...arc, [BODY.Y, BODY.W], [HEM[1]![0], HEM[1]![1]], [HEM[2]![0], HEM[2]![1]], [HEM[3]![0], HEM[3]![1]], [HEM[3]![0], 0]], us = [...ARC_U, 5, 6, 6.5, 7, 8];
  let i = 0;
  while (i < us.length - 2 && us[i + 1]! < u) i++;
  const p = ring[i]!, q = ring[i + 1]!, t = (u - us[i]!) / (us[i + 1]! - us[i]!);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}

/** The control line k at d, the crown (k = 0) and its mirror image (k = -1) with them. */
function control(k: number, d: number): Pt {
  if (k < 0) { const p = control(-k, d); return [p[0], -p[1]]; }
  if (k === 0) return [TOP(d), 0];
  if (k > 8) { const p = control(8, d), q = control(7, d); return [2 * p[0] - q[0], 2 * p[1] - q[1]]; }
  const t = LINES[k - 1]!;
  return [t[0](d), t[1](d)];
}
/** The slope of a smooth curve through three values one apart: none where they turn round, but over a soft edge the straight one across. */
const slope = (a: number, b: number, c: number, soft: boolean): number => (soft ? (c - a) / 2 : (b - a) * (c - b) <= 0 ? 0 : (2 * (b - a) * (c - b)) / (c - a));

/** The surface at (u, d): the height and the half width. */
export function section(u: number, d: number): Pt {
  const kBody = smoothstep(4.4, 6.3, d);
  if (kBody >= 1) return bodySection(u, BODY.FRONT_C);
  if (d < 0.1) { const p = section(u, 0.1), k = FRONT(d); return [MIDDLE + (p[0] - MIDDLE) * k, p[1] * k]; }
  // a smooth curve round the section through the control lines, the last piece the belly's bow
  const soft = smoothstep(0.5, 1.5, d), i = Math.min(7, Math.floor(u)), t = u - i, a = control(i - 1, d), b = control(i, d), c = control(i + 1, d), e = control(i + 2, d);
  const at = (j: 0 | 1): number => {
    if (i === 7) return b[j] + (c[j] - b[j]) * (j === 0 ? t * (2 - t) : t);
    // (the hatch's corner edge is sharp, u = 3; behind the lamps it softens into the shoulder)
    const run = c[j] - b[j], m0 = i === 0 && j === 1 ? c[1] : i === 3 ? run + (slope(a[j], b[j], c[j], true) - run) * soft : slope(a[j], b[j], c[j], i >= 1);
    const m1 = i === 6 ? run : i === 2 ? run + (slope(b[j], c[j], e[j], true) - run) * soft : slope(b[j], c[j], e[j], true), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1;
  };
  const p: Pt = [at(0), at(1)];
  if (kBody <= 0) return p;
  const q = bodySection(u, BODY.FRONT_C);
  return [p[0] + (q[0] - p[0]) * kBody, p[1] + (q[1] - p[1]) * kBody];
}

export const ROWS: readonly number[] = [0, 0.01, 0.035, 0.065, 0.1, 0.17, 0.25, 0.35, 0.5, 0.7, 0.95, 1.2, 1.45, 1.7, 2.05, 2.45, 2.85, 3.2, 3.6, 4.1, 4.6, 5.1, 5.5, 5.86, 6.25, 6.8, JOIN];
const COLS: readonly number[] = [0, 0.4, 0.8, 1.2, 1.6, 1.9, 2.2, 2.6, 3, 3.5, 4, 4.33, 4.67, 5, 5.5, 6, 6.5, 7, 7.4, 8];
export const CHART = new NoseChart({ section, uMax: 8, rows: ROWS, cols: COLS, core: (d) => section(5, d)[0] });
