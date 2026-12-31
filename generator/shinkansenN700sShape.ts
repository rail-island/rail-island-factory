// The surface of the Shinkansen N700S's nose, from its tip to the joint between the crew door and the
// front passenger door (docs/models/shinkansen.md, "The N700S"): the "dual supreme wing" - a broad blunt
// front, a raised ridge back from each headlight, a hollow between each ridge and the bonnet in the
// middle, the bonnet rising into the cab's canopy. Measured with cameras fitted together to seven
// photographs of sets Y2, Y4, J2, J22, J30 and the Kyoto one (assets/shinkansen-n700s/SOURCES.md): points
// seen in several of them agree within about 5 cm. d metres run back from the tip, y up from the rail, z
// out from the centre line, in the real sizes: the 3.36 m width is narrowed to the gauge by KZ.
//
// The surface is a chart (noseChart.ts), u round the section: 0 the crown, 1 the edge of the bonnet and of
// the cab's roof, 2 the canopy's wall, 3 the hollow beside it, 4 the ridge over the headlight, 5 the
// widest height, 6 the foot of the white, 7 the skirt's edge, 8 the centre line below.

import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { NoseChart, smooth } from "./noseChart.ts";

type At = (d: number) => number;

/** The real width narrowed to the gauge. */
export const KZ = 0.9615;
/** The cars' section behind the nose: the kit's body down to the foot of the white (B, A), the slanting skirts under it the model's own (HEM). */
export const BODY = { W: 1.615, Y: 1.35, S: 2.95, C: 3.6, lean: 0.97, B: 0.91, A: 0.92, wa: 0.985, wl: 0.984, roofPower: 3, arc: 8 } as const;
/** The skirt's section [y, half width] from its top to its edge. */
export const HEM: readonly Pt[] = [[0.91, 1.655 * KZ], [0.6, 1.54 * KZ], [0.24, 1.3 * KZ]];
/** The skirt's half width at a height. */
export const hemAt = (y: number): number => edgeAt([HEM[2]!, HEM[1]!, HEM[0]!], y);
/** Where the nose ends, between the crew door and the front passenger door. */
export const JOIN = 8.27;
/** The end car's crown behind the join, still rising: the roof reaches its height about 11 m behind the tip. */
export const CROWN: Pt[] = [[0, 3.4], [1.0, 3.475], [2.0, 3.545], [3.0, 3.6]];
/** The leading bogie's centre, the box over it (d). */
export const NOSE_BOGIE = 6.1;
export const BOX: Pt = [4.3, 7.95];

export const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The centre line from the tip over the bonnet and the windscreen to the roof (the side view of Y2). */
const TOP = smooth([[0, 0.79], [0.01, 0.84], [0.04, 0.91], [0.08, 0.98], [0.14, 1.09], [0.24, 1.24], [0.38, 1.39], [0.52, 1.51], [0.69, 1.61], [0.86, 1.7], [1.1, 1.8], [1.34, 1.88], [1.54, 1.93], [1.89, 2.0], [2.57, 2.12], [3.1, 2.23], [3.6, 2.36], [4.2, 2.6], [4.75, 2.86], [5.1, 2.98], [5.44, 3.09], [5.78, 3.175], [6.13, 3.225], [6.8, 3.27], [7.5, 3.325], [JOIN, 3.4]]);
/** The underside at the tip; the half width round it and the height it is widest at. */
const BOTTOM = smooth([[0, 0.76], [0.01, 0.7], [0.04, 0.63], [0.11, 0.55], [0.21, 0.45], [0.38, 0.365], [0.58, 0.31], [0.86, 0.28], [1.2, 0.27], [1.6, 0.27]]);
const HALF = smooth([[0, 0], [0.01, 0.24], [0.03, 0.42], [0.07, 0.6], [0.13, 0.76], [0.2, 0.88], [0.34, 1.03], [0.52, 1.15], [0.74, 1.25], [1.0, 1.34], [1.5, 1.45]]);
const EDGE = smooth([[0, 0.78], [0.07, 0.8], [0.2, 0.86], [0.45, 0.94], [0.74, 1.01], [1.03, 1.08], [1.5, 1.13]]);

/** A control line behind the round tip: d, height, half width. */
type Row = readonly [number, number, number];
const track = (t: readonly Row[]): readonly [At, At] => [smooth(t.map((p): Pt => [p[0], p[1]])), smooth(t.map((p): Pt => [p[0], p[2]]))];
/** The control lines u = 1 ... 8. */
const LINES: ReadonlyArray<readonly [At, At]> = [
  track([[0.7, 1.55, 0.35], [1, 1.69, 0.38], [1.5, 1.84, 0.42], [2, 1.93, 0.45], [3, 2.12, 0.5], [3.5, 2.23, 0.5], [4, 2.38, 0.47], [4.5, 2.56, 0.46], [5, 2.77, 0.44], [5.36, 2.89, 0.43], [6, 3.06, 0.52], [6.6, 3.1, 0.7], [7, 3.15, 0.8], [7.5, 3.22, 0.92]]),
  track([[0.7, 1.47, 0.6], [1, 1.59, 0.63], [1.5, 1.72, 0.68], [2, 1.81, 0.72], [3, 1.99, 0.77], [3.5, 2.11, 0.79], [4, 2.24, 0.83], [4.7, 2.36, 0.95], [5.5, 2.53, 1.04], [6, 2.66, 1.08], [6.6, 2.8, 1.14], [7, 2.88, 1.24], [7.5, 2.93, 1.42]]),
  track([[0.7, 1.4, 0.76], [1, 1.475, 0.8], [1.5, 1.57, 0.85], [2, 1.64, 0.88], [3, 1.76, 0.91], [4, 1.86, 0.96], [5, 1.97, 1.08], [5.5, 2.07, 1.2], [6, 2.19, 1.34], [6.6, 2.3, 1.45], [7, 2.35, 1.48], [7.5, 2.4, 1.54]]),
  track([[0.7, 1.37, 0.95], [1, 1.51, 1.01], [1.5, 1.65, 1.07], [2, 1.735, 1.1], [3, 1.84, 1.12], [4, 1.875, 1.15], [5, 1.88, 1.24], [5.5, 1.88, 1.36], [6, 1.88, 1.47], [6.6, 1.88, 1.53], [7, 1.88, 1.56], [7.5, 1.88, 1.605]]),
  track([[0.7, 1.0, 1.23], [1, 1.08, 1.34], [1.5, 1.13, 1.45], [2, 1.16, 1.51], [3, 1.22, 1.59], [4, 1.27, 1.65], [5, 1.32, 1.68], [6, 1.35, 1.68]]),
  track([[0.7, 0.828, 1.2], [1, 0.838, 1.31], [1.5, 0.85, 1.42], [2, 0.862, 1.485], [3, 0.877, 1.57], [4, 0.89, 1.625], [5, 0.9, 1.65], [6, 0.906, 1.655], [7, 0.91, 1.655]]),
  track([[0.7, 0.34, 0.6], [1, 0.33, 0.78], [1.5, 0.31, 1.0], [2, 0.29, 1.12], [2.5, 0.25, 1.2], [3, 0.21, 1.25], [3.5, 0.2, 1.28], [3.95, 0.205, 1.29], [4.3, 0.31, 1.355], [4.6, 0.335, 1.36], [6.5, 0.36, 1.375], [7.1, 0.43, 1.42], [7.4, 0.42, 1.415], [7.65, 0.27, 1.32], [7.95, 0.24, 1.3]]),
  track([[0.7, 0.29, 0], [1, 0.275, 0], [1.5, 0.27, 0], [2, 0.265, 0], [2.5, 0.24, 0], [3, 0.205, 0], [3.5, 0.2, 0], [3.95, 0.205, 0], [4.3, 0.31, 0], [4.6, 0.335, 0], [6.5, 0.36, 0], [7.1, 0.43, 0], [7.4, 0.42, 0], [7.65, 0.27, 0], [7.95, 0.24, 0]]),
];
/** The share of the quarter turn round the blunt tip at u, over its widest height and under it. */
const TURN: readonly Pt[] = [[0, 0], [1, 0.27], [2, 0.44], [3, 0.57], [4, 0.75], [5, 1]];
const TURN_LOW: readonly Pt[] = [[5, 0], [6, 0.1], [7, 0.62], [8, 1]];
/** The cars' own section by u: the roof arc's corners stand on the skin's columns, so that the nose meets the body all round. */
const ARC_U: readonly number[] = [0, 0.33, 0.67, 1, 1.25, 1.5, 1.67, 1.83, 2];
/** The roof's arc under a crown C, k eighths of a quarter turn up from the shoulder: [y, half width]. */
export const arcOf = (k: number, C: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
export function bodySection(u: number, d: number): Pt {
  const { W, Y, S, lean } = BODY, C = Math.max(TOP(d), S + 0.02);
  if (u <= 2) {
    let i = 0;
    while (i < 7 && ARC_U[i + 1]! < u) i++;
    const p = arcOf(8 - i, C), q = arcOf(7 - i, C), t = (u - ARC_U[i]!) / (ARC_U[i + 1]! - ARC_U[i]!);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const side = (y: number): number => W * (lean + ((1 - lean) * (S - y)) / (S - Y));
  const ring: Pt[] = [[S, W * lean], [2.4, side(2.4)], [1.88, side(1.88)], [Y, W], [HEM[0]![0], HEM[0]![1]], [HEM[1]![0], HEM[1]![1]], [HEM[2]![0], HEM[2]![1]], [HEM[2]![0], 0]];
  const us = [2, 3, 4, 5, 6, 6.5, 7, 8];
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
  return [t[0](d), t[1](d) * KZ];
}
/** The slope of a smooth curve through three values one apart: none where they turn round, but over a soft ridge the straight one across. */
const slope = (a: number, b: number, c: number, soft: boolean): number => (soft ? (c - a) / 2 : (b - a) * (c - b) <= 0 ? 0 : (2 * (b - a) * (c - b)) / (c - a));

/** The surface at (u, d): the height and the half width. */
export function section(u: number, d: number): Pt {
  const kBody = smoothstep(6.9, JOIN - 0.05, d), body = kBody > 0 ? bodySection(u, d) : null;
  if (body !== null && kBody >= 1) return body;
  let p: Pt = [0, 0];
  const kTip = 1 - smoothstep(0.45, 1.15, d);
  if (kTip < 1) {
    // a smooth curve round the section through the control lines, its last piece flat
    const i = Math.min(7, Math.floor(u)), t = u - i, a = control(i - 1, d), b = control(i, d), c = control(i + 1, d), e = control(i + 2, d);
    const at = (j: 0 | 1): number => {
      if (i === 7) return b[j] + (c[j] - b[j]) * t;
      const soft = i >= 1 && i <= 5;
      const m0 = i === 0 && j === 1 ? c[1] : slope(a[j], b[j], c[j], soft), m1 = i === 6 ? c[j] - b[j] : slope(b[j], c[j], e[j], i <= 4), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1;
    };
    p = [at(0), at(1)];
  }
  if (kTip > 0) {
    // the blunt round tip: a broad oval seen from ahead
    const a = ((u <= 5 ? edgeAt(TURN, u) : edgeAt(TURN_LOW, u)) * Math.PI) / 2, w = HALF(d) * KZ, y = EDGE(d), q = 0.72;
    const s: Pt = u <= 5 ? [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * Math.sin(a) ** q] : [y - (y - BOTTOM(d)) * Math.sin(a) ** q, w * Math.max(0, Math.cos(a)) ** q];
    p = [p[0] * (1 - kTip) + s[0] * kTip, p[1] * (1 - kTip) + s[1] * kTip];
  }
  return body !== null ? [p[0] + (body[0] - p[0]) * kBody, p[1] + (body[1] - p[1]) * kBody] : p;
}

export const ROWS: readonly number[] = [0, 0.01, 0.03, 0.07, 0.13, 0.22, 0.34, 0.5, 0.7, 0.95, 1.25, 1.6, 2, 2.5, 3, 3.5, 3.95, 4.3, 4.6, 4.95, 5.3, 5.65, 6, 6.35, 6.75, 7.1, 7.4, 7.65, 7.95, JOIN];
const COLS: readonly number[] = [0, 0.33, 0.67, 1, 1.25, 1.5, 1.67, 1.83, 2, 2.33, 2.67, 3, 3.25, 3.5, 3.75, 4, 4.25, 4.5, 4.75, 5, 5.5, 6, 6.5, 7, 8];
export const CHART = new NoseChart({ section, uMax: 8, rows: ROWS, cols: COLS, core: (d) => section(5, d)[0] });
