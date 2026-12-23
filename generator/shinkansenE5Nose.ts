// The nose of the Shinkansen E5 and H5, from its tip to the joint ahead of the crew door
// (docs/models/shinkansen.md, "The E5's nose"). Measured with cameras fitted together to the six
// photographs of S11, U2, U15, U44, E514-1 and H514-1 (assets/shinkansen-e5/SOURCES.md): the outlines
// followed in two to four of them agree within about 5 cm. d metres run back from the tip, y up from
// the rail, z out from the centre line, in the real sizes: the 3.35 m width is narrowed to the gauge by KZ.
//
// The surface is a chart (noseChart.ts), u round the section: 0 the crown, 1 the valley beside the
// canopy, 2 the green flank's soft ridge, 3 the edge of the white, 4 the crest of the white cheek,
// 5 its widest height, 6 the skirt's bolted seam, 7 the skirt, 8 its edge, 9 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, dot, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The cars' section behind the nose: the kit's body down to the skirt's seam (B, A), the deep skirts under it the model's own (HEM, shinkansenE5Car.ts). */
export const BODY = { W: 1.63, Y: 1.45, S: 3.0, C: 3.65, lean: 0.95, B: 0.89, A: 0.9, wa: 0.9857, wl: 0.985, arc: 8 } as const;
/** The skirt's section [y, half width] from its seam to its edge, 0.22 m over the rail. */
export const HEM: readonly Pt[] = [[0.89, BODY.W * 0.985], [0.62, 1.565], [0.4, 1.475], [0.22, 1.347]];
/** The real width narrowed to the gauge. */
const KZ = 0.973;
/** Where the nose ends: ahead of the crew door. Its crown goes on rising behind it, full height 15 m behind the tip. */
export const JOIN = 11.9;
export const CROWN: Pt[] = [[0, 3.45], [0.5, 3.5], [1.0, 3.54], [2.0, 3.61], [3.1, BODY.C]];
/** The leading bogie's centre, and the box over it in the skirts (d). */
export const NOSE_BOGIE = 5.5;
const BOX: Pt = [3.6, 7.4];
/** The stripe on the cars' sides: its foot and its top. */
export const STRIPE: Pt = [1.93, 2.09];

const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The centre line over the snout, on under the canopy up to the roof; the canopy's own crown. */
const TOP = smooth([[0, 1.25], [0.01, 1.3], [0.03, 1.35], [0.07, 1.415], [0.14, 1.48], [0.27, 1.62], [0.44, 1.73], [0.6, 1.785], [1.06, 1.87], [1.42, 1.93], [1.94, 1.98], [2.78, 2.05], [3.35, 2.1], [4.19, 2.17], [5, 2.22], [6, 2.29], [7, 2.38], [8, 2.52], [8.8, 2.72], [9.5, 2.95], [10.14, 3.125], [10.6, 3.23], [11.1, 3.33], [JOIN, 3.45]]);
const CANOPY = smooth([[4.6, 1.95], [5.0, 2.2], [5.2, 2.33], [5.63, 2.52], [6.08, 2.65], [6.6, 2.85], [7.1, 2.98], [7.65, 3.07], [8.15, 3.12], [8.74, 3.145], [9.35, 3.15], [10.14, 3.13], [10.6, 3.05], [11.1, 2.9]]);
const CANOPY_HALF: readonly Pt[] = [[8.4, 0.93], [9.2, 0.84], [10.3, 0.5]];
/** The underside at the tip, and the half width along the white's edge from the tip. */
const BOTTOM = smooth([[0, 1.15], [0.01, 1.1], [0.03, 1.06], [0.07, 1.01], [0.14, 0.93], [0.22, 0.83], [0.29, 0.66], [0.4, 0.54], [0.6, 0.45], [1.3, 0.42]]);
const HALF = smooth([[0, 0], [0.01, 0.3], [0.03, 0.47], [0.07, 0.63], [0.13, 0.755], [0.22, 0.865], [0.33, 0.93], [0.46, 0.975], [0.62, 1.0], [0.82, 1.025], [1.2, 1.065], [2.2, 1.085]]);
const EDGE = smooth([[0, 1.25], [1.2, 1.25], [2.2, 1.26], [2.6, 1.27], [3.0, 1.33], [3.2, 1.41], [3.65, 1.51], [4.1, 1.57], [4.55, 1.62], [4.93, 1.65], [5.5, 1.69], [6.1, 1.73], [6.7, 1.77], [7.4, 1.8], [8.1, 1.83], [8.8, 1.85], [9.5, 1.88], [10.3, 1.895], [11.1, 1.91], [JOIN, STRIPE[0]]]);

/** A control line behind the round tip: d, height, half width. */
type Row = readonly [number, number, number];
const track = (t: readonly Row[]): readonly [At, At] => [smooth(t.map((p): Pt => [p[0], p[1]])), smooth(t.map((p): Pt => [p[0], p[2]]))];
/** The control lines u = 1 ... 9 (EDGE gives the third one's height). */
const LINES: ReadonlyArray<readonly [At, At]> = [
  track([[2.4, 1.98, 0.62], [4, 2.13, 0.6], [5, 2.21, 0.68], [6, 2.27, 0.9], [7, 2.35, 0.96], [8, 2.47, 0.98], [9, 2.72, 0.98], [10, 2.98, 0.95], [11, 3.2, 0.95]]),
  track([[2.4, 1.74, 0.97], [3.5, 1.96, 0.95], [4.5, 2.1, 0.97], [5, 2.16, 1.0], [6, 2.29, 1.12], [7, 2.43, 1.24], [8, 2.57, 1.33], [9, 2.72, 1.38], [10, 2.85, 1.44], [11, 2.97, 1.5]]),
  track([[0.6, 1.25, 1.0], [1.2, 1.25, 1.065], [2.2, 1.26, 1.085], [2.6, 1.27, 1.12], [2.9, 1.3, 1.17], [3.0, 1.33, 1.25], [3.2, 1.41, 1.27], [3.65, 1.51, 1.24], [4.1, 1.57, 1.2], [4.93, 1.65, 1.18], [5.5, 1.69, 1.2], [6.1, 1.73, 1.22], [6.7, 1.77, 1.27], [7.4, 1.8, 1.33], [8.1, 1.83, 1.37], [8.8, 1.85, 1.42], [9.5, 1.88, 1.47], [10.3, 1.89, 1.53], [11.1, 1.91, 1.6]]),
  track([[0.6, 1.08, 0.99], [1.4, 1.07, 1.09], [1.75, 1.06, 1.12], [2.1, 1.07, 1.2], [2.4, 1.09, 1.3], [2.7, 1.12, 1.385], [3.1, 1.17, 1.44], [3.5, 1.2, 1.465], [4.35, 1.25, 1.49], [5, 1.27, 1.515], [6, 1.29, 1.55], [7, 1.32, 1.58], [8, 1.35, 1.61], [9, 1.38, 1.635], [10, 1.42, 1.66], [11, 1.44, 1.672]]),
  track([[0.6, 0.86, 0.9], [1, 0.87, 1.02], [1.4, 0.88, 1.085], [1.75, 0.89, 1.13], [2.1, 0.91, 1.24], [2.4, 0.94, 1.36], [2.7, 0.97, 1.44], [3.1, 1.0, 1.52], [3.5, 1.03, 1.57], [4.35, 1.06, 1.635], [5, 1.08, 1.66], [6, 1.1, 1.67], [11, 1.17, 1.673]]),
  track([[0.6, 0.64, 0.7], [1, 0.66, 0.93], [1.4, 0.67, 1.04], [1.75, 0.68, 1.13], [2.1, 0.7, 1.26], [2.4, 0.73, 1.38], [2.7, 0.77, 1.455], [3.1, 0.84, 1.52], [3.5, 0.88, 1.57], [4.35, 0.89, 1.625], [5, 0.89, 1.645], [11, 0.89, 1.65]]),
  track([[0.6, 0.5, 0.5], [1, 0.5, 0.72], [1.4, 0.5, 0.94], [1.75, 0.51, 1.11], [2.1, 0.53, 1.25], [2.4, 0.55, 1.35], [2.7, 0.56, 1.41], [3.1, 0.58, 1.46], [3.5, 0.6, 1.5], [4.35, 0.61, 1.56], [5, 0.62, 1.59], [11, 0.62, 1.608]]),
  track([[0.6, 0.39, 0.34], [0.83, 0.375, 0.52], [1, 0.37, 0.7], [1.4, 0.38, 0.96], [1.75, 0.41, 1.14], [2.2, 0.41, 1.24], [2.8, 0.38, 1.285], [3.05, 0.28, 1.25], [3.2, 0.22, 1.24], [3.5, 0.22, 1.28], [4.35, 0.22, 1.33], [5, 0.22, 1.36], [6, 0.22, 1.384], [11, 0.22, 1.384]]),
  track([[0.6, 0.5, 0], [1, 0.53, 0], [2.8, 0.46, 0], [3.2, 0.22, 0], [11, 0.22, 0]]),
];
/** The share of the quarter turn round the blunt tip at u, over the white's edge and under it. */
const TURN: readonly Pt[] = [[0, 0], [1, 0.36], [2, 0.7], [3, 1]];
const TURN_LOW: readonly Pt[] = [[3, 0], [4, 0.107], [5, 0.28], [6, 0.5], [7, 0.71], [8, 0.86], [9, 1]];
/** The cars' own section by u: the roof arc's corners stand on the skin's columns, so that the nose meets the body all round. */
const ARC_U: readonly number[] = [0, 0.3, 0.6, 0.82, 1, 1.25, 1.5, 1.75, 2];
function bodySection(u: number, d: number): Pt {
  const { W, Y, S, lean } = BODY, C = Math.max(TOP(d), S + 0.02);
  if (u <= 2) {
    let i = 0;
    while (i < 7 && ARC_U[i + 1]! < u) i++;
    const at = (k: number): Pt => { const a = ((8 - k) / 8) * (Math.PI / 2); return [S + (C - S) * Math.sin(a), W * lean * Math.cos(a)]; };
    const [p, q] = [at(i), at(i + 1)], t = (u - ARC_U[i]!) / (ARC_U[i + 1]! - ARC_U[i]!);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const side = (y: number): number => W * (lean + ((1 - lean) * (S - y)) / (S - Y)), low = (y: number): number => W + ((W * BODY.wa - W) * (Y - y)) / (Y - BODY.A);
  const ring: Pt[] = [[S, W * lean], [STRIPE[0], side(STRIPE[0])], [Y, W], [1.17, low(1.17)], [HEM[0]![0], HEM[0]![1]], [HEM[1]![0], HEM[1]![1]], [HEM[2]![0], HEM[2]![1]], [HEM[3]![0], HEM[3]![1]], [HEM[3]![0], 0]];
  const us = [2, 3, 4, 5, 6, 7, 7.5, 8, 9];
  let i = 0;
  while (i < us.length - 2 && us[i + 1]! < u) i++;
  const [p, q] = [ring[i]!, ring[i + 1]!], t = (u - us[i]!) / (us[i + 1]! - us[i]!);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}

/** The control line k at d, the crown (k = 0) and its mirror image (k = -1) with them. */
function control(k: number, d: number): Pt {
  if (k < 0) { const p = control(-k, d); return [p[0], -p[1]]; }
  if (k === 0) return [TOP(d), 0];
  if (k > 9) { const p = control(9, d), q = control(8, d); return [2 * p[0] - q[0], 2 * p[1] - q[1]]; }
  const t = LINES[k - 1]!;
  return [t[0](d), t[1](d) * KZ];
}
/** The slope of a smooth curve through three values one apart: none where they turn round, but over a soft ridge the straight one across. */
const slope = (a: number, b: number, c: number, soft: boolean): number => (soft ? (c - a) / 2 : (b - a) * (c - b) <= 0 ? 0 : (2 * (b - a) * (c - b)) / (c - a));

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const kBody = smoothstep(9.2, JOIN, d), body = kBody > 0 ? bodySection(u, d) : null;
  if (kBody >= 1) return body!;
  let p: Pt = [0, 0];
  const kTip = 1 - smoothstep(u < 3 ? 2.4 : 0.32, u < 3 ? 4.6 : 0.85, d);
  if (kTip < 1) {
    // a smooth curve round the section through the control lines, its last piece flat
    const i = Math.min(8, Math.floor(u)), t = u - i, [a, b, c, e] = [control(i - 1, d), control(i, d), control(i + 1, d), control(i + 2, d)];
    const at = (j: 0 | 1): number => {
      if (i === 8) return b[j] + (c[j] - b[j]) * t;
      const [m0, m1] = [i === 0 && j === 1 ? c[1] : slope(a[j], b[j], c[j], i === 2), i === 7 ? c[j] - b[j] : slope(b[j], c[j], e[j], i === 1)], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1;
    };
    p = [at(0), at(1)];
  }
  if (kTip > 0) {
    // the blunt round tip, an almond seen from ahead: pointed at the white's edge above it, fuller below
    const a = ((u <= 3 ? edgeAt(TURN, u) : edgeAt(TURN_LOW, u)) * Math.PI) / 2, w = HALF(d) * KZ, y = EDGE(d), q = u <= 3 ? 1.16 - 0.08 * smoothstep(0.6, 2.4, d) : 0.87;
    const s: Pt = u <= 3 ? [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * Math.sin(a) ** q] : [y - (y - BOTTOM(d)) * Math.sin(a) ** q, w * Math.max(0, Math.cos(a)) ** q];
    p = [p[0] * (1 - kTip) + s[0] * kTip, p[1] * (1 - kTip) + s[1] * kTip];
  }
  if (d > 4.6 && u < 2) {
    // the canopy: a round bubble 1.86 m wide standing out of the hood, its foot filleted
    const h = edgeAt(CANOPY_HALF, d) * KZ, z = p[1] / h, y = z < 1 ? CANOPY(d) - 1 + Math.sqrt(Math.max(0, 1 - z ** 2.2)) : -9, r = 0.07, k = Math.max(0, r - Math.abs(y - p[0])) / r;
    p = [Math.max(y, p[0]) + (k * k * r) / 4, p[1]];
  }
  return body ? [p[0] + (body[0] - p[0]) * kBody, p[1] + (body[1] - p[1]) * kBody] : p;
}

const ROWS: readonly number[] = [0, 0.01, 0.03, 0.07, 0.13, 0.22, 0.32, 0.45, 0.62, 0.85, 1.12, 1.45, 1.75, 1.95, 2.13, 2.32, 2.55, 2.8, 3.1, 3.5, 4.1, 4.75, 5.15, 5.5, 5.9, 6.35, 6.8, 7.25, 7.7, 8.15, 8.7, 9.3, 9.9, 10.5, 11.2, JOIN];
const COLS: readonly number[] = [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.91, 1, 1.25, 1.5, 1.75, 2, 2.33, 2.67, 3, 3.5, 4, 4.5, 5, 6, 7, 7.5, 8, 9];
export const CHART = new NoseChart({ section, uMax: 9, rows: ROWS, cols: COLS, core: (d) => section(4, d)[0] });

// ---------------------------------------------------------------------------
// the paint's outlines

/** The coupler hatch's seam seen from ahead [z, y], from the middle of its top round to the middle of its foot. */
const HATCH: readonly Pt[] = [[0, 1.785], [0.22, 1.775], [0.44, 1.7], [0.67, 1.57], [0.85, 1.43], [0.965, 1.29], [0.985, 1.17], [0.94, 1.03], [0.83, 0.87], [0.66, 0.71], [0.51, 0.645], [0.25, 0.625], [0, 0.62]];
/** That seam lies in one leaning plane: d by height. */
const hatchD = (y: number): number => 0.29 + (y - 0.63) * 0.27;
/** The nose panel's faint joint behind it, over the green only. */
const PANEL_D = 1.4;
/** The windscreen and side panes in one outline: its foot from the centre line out [z, d], the sides round the rear corner [y, d], its top edge back to the centre [z, d]. */
const GLASS_FOOT: readonly Pt[] = [[0, 5.25], [0.17, 5.28], [0.33, 5.37], [0.48, 5.53], [0.58, 5.75], [0.65, 6.02], [0.7, 6.3]];
const GLASS_SIDE: readonly Pt[] = [[2.455, 6.65], [2.5, 7.05], [2.57, 7.46], [2.64, 7.7], [2.72, 7.84], [2.81, 7.93], [2.89, 7.95]];
const GLASS_TOP: readonly Pt[] = [[0.5, 7.88], [0.42, 7.7], [0.3, 7.43], [0.15, 7.25], [0, 7.2]];
/** The pillar between the windscreen and the side pane [y, d], from its foot up and back. */
const PILLAR: readonly Pt[] = [[2.42, 6.32], [2.6, 6.75], [2.78, 7.17], [2.93, 7.6]];
/** The four headlights in a row behind the glass, and a red one outside each pair [z, d]. */
const HEADLIGHTS: Pt = [0.074, 0.222];
const TAIL = 0.37;
const LAMP_D = 6.75;

/** Where the coloured stripe's point lies on the edge of the white. */
const STRIPE_POINT = 4.1;
/** The skirts' slatted intakes on the end car (d), three pale brown slats each, and the slanting white louvres between them (H514-1). */
export const LOUVRES: readonly Pt[] = [[6.72, 7.45], [7.66, 8.42], [8.48, 9.24], [9.3, 10.04], [12.2, 13.06], [13.12, 13.98], [16.2, 17.35], [17.41, 18.56]];
export const VENTS: readonly number[] = [10.45, 11.35, 14.45, 19.3];
export const SLATS: readonly Pt[] = [[0.42, 0.5], [0.52, 0.6], [0.62, 0.7]];
/** A louvre's seven short slots up a slanting line, its foot at d. */
export const ventSlots = (d: number): Pt[][] => Array.from({ length: 7 }, (_, k): Pt[] => { const y = 0.4 + k * 0.045, a = d + k * 0.035; return [[a, y], [a + 0.13, y], [a + 0.138, y + 0.02], [a + 0.008, y + 0.02]]; });

const HOLE = "hole";
/** A place on the hood or the canopy given by its half width or by its height. */
const over = (z: number | null, y: number | null, d: number): Pt => (z !== null ? [CHART.uAtZ(d, z * KZ), d] : CHART.ofSide([d, y!]));
const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.slice(1).map((p, i): Pt[] => [c, ring[i]!, p]);
const disc = (z: number, d: number, r: number, stretch: number): Pt[] => Array.from({ length: 10 }, (_, i): Pt => { const a = (i / 10) * 2 * Math.PI; return over(Math.max(0, z + r * Math.sin(a)), null, d + r * stretch * Math.cos(a)); });

/** The nose's paint, the first field over the later ones; the green is the skin's own. */
function fieldsOf(): PaintField[] {
  const glass = [...curve(GLASS_FOOT, 3).map(([z, d]) => over(z, null, d)), ...curve(GLASS_SIDE).map(([y, d]) => over(null, y, d)), ...curve(GLASS_TOP, 3).map(([z, d]) => over(z, null, d))], core: Pt = [0, 6.55];
  /** The outline moved out from inside the glass by w metres. */
  const grown = (w: number): Pt[] => glass.map((p, i): Pt => {
    const [a, b] = [glass[Math.max(0, i - 1)]!, glass[Math.min(glass.length - 1, i + 1)]!], [du, dd] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(du, dd) || 1;
    return i === 0 ? [0, p[1] - w] : i === glass.length - 1 ? [0, p[1] + w] : [Math.max(0, p[0] + (dd / l) * w), p[1] - (du / l) * w];
  });
  const rim = grown(0.035);
  /** The hatch's seam, w metres behind its middle line on the surface. */
  const seams = curve(HATCH, 3).map(([z, y], i, all) => over2(i === 0 || i === all.length - 1 ? 0 : z, y));
  const hatch = (w: number): Pt[] => seams.map(([u, d]): Pt => { const [p, q] = [CHART.point(u, d - 0.01), CHART.point(u, d + 0.01)]; return [u, d + (w * 0.02) / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])]; });
  // the stripe runs out in a point on the white's edge
  const top = CHART.side([[STRIPE_POINT, EDGE(STRIPE_POINT) + 0.002], ...[0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((k): Pt => { const d = STRIPE_POINT + (JOIN - STRIPE_POINT) * k; return [d, EDGE(d) + (STRIPE[1] - STRIPE[0]) * Math.min(1, k * 1.45) ** 0.8]; })]);
  const foot = top.map((p): Pt => [3, p[1]]);
  const seam = (y: number, d0: number, d1: number): Pt[] => CHART.side([[d0, y], [d1, y]]);
  const level = (d0: number, d1: number, y0: number, y1: number): Pt[][] => strip(seam(y1, d0, d1), seam(y0, d0, d1));
  /** An upright or slanting joint [d, y] ... [d, y] on the skirt. */
  const joint = (d0: number, y0: number, d1: number, y1: number, w = 0.014): Pt[][] => [[CHART.ofSide([d0, y0]), CHART.ofSide([d0 + w, y0]), CHART.ofSide([d1 + w, y1]), CHART.ofSide([d1, y1])]];
  return [
    // the leading bogie's box is open below
    { mat: HOLE, parts: [[[8, BOX[0]], [9, BOX[0]], [9, BOX[1]], [8, BOX[1]]]] },
    { mat: "lampHead", parts: HEADLIGHTS.map((z) => disc(z, LAMP_D, 0.054, 2.7)) },
    { mat: "lampTail", parts: [disc(TAIL, LAMP_D + 0.04, 0.028, 2.7)] },
    { mat: "screenRim", parts: line(PILLAR.map(([y, d]) => CHART.ofSide([d, y])), 0.05, 0.9) },
    { mat: "e5Glass", parts: fan(core, glass) },
    { mat: "screenRim", parts: fan(core, rim) },
    { mat: "seam", parts: between(hatch(0.011), hatch(-0.011)) },
    { mat: "greenSeam", parts: [[[0, PANEL_D], [3, PANEL_D], [3, PANEL_D + 0.012], [0, PANEL_D + 0.012]]] },
    { mat: "stripe", parts: between(top, foot) },
    // the skirt's bolted seam from the cheek back, its panels' joints, the low front panel
    { mat: "panelSeam", parts: [...level(3.17, JOIN, 0.872, 0.888), ...joint(3.32, 0.872, 3.07, 0.24), ...joint(4.42, 0.872, 4.36, 0.23), ...joint(5.82, 0.872, 5.78, 0.23), ...level(2.16, 2.98, 0.578, 0.59), ...joint(2.98, 0.578, 2.86, 0.4)] },
    { mat: "grille", parts: LOUVRES.filter((p) => p[1] <= JOIN).flatMap(([a, b]) => SLATS.flatMap(([y0, y1]) => strip(seam(y1, a + 0.05, b + 0.05), seam(y0, a, b)))) },
    { mat: "ventSlot", parts: VENTS.filter((d) => d < JOIN - 0.5).flatMap((d) => ventSlots(d).map((q) => q.map((p) => CHART.ofSide(p)))) },
    { mat: "recess", parts: [[[8, 1.75], [8.3, 1.9], [8.3, 3.1], [8, 3.1]]] },
    { mat: "under", parts: [[[8, 0.62], [9, 0.62], [9, JOIN], [8, JOIN]]] },
    { mat: "white", parts: [[[3, 0], [9, 0], [9, JOIN], [3, JOIN]]] },
  ];
}
/** The hatch's seam in the chart: from its leaning plane, by height on the sides, by width across its top and foot. */
function over2(z: number, y: number): Pt {
  const d = hatchD(y);
  if (z === 0) return [y > 1.2 ? 0 : 9, d];
  // the place round the section whose direction from the middle is the seam's own
  const mid = 1.2;
  let a = 0, b = 9;
  for (let i = 0; i < 26; i++) { const m = (a + b) / 2, p = section(m, d); if (Math.atan2(p[0] - mid, p[1]) > Math.atan2(y - mid, z * KZ)) a = m; else b = m; }
  return [(a + b) / 2, d];
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The box over the leading bogie inside the skirts: its walls, ceiling and ends. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.04, top = 0.94, [a, b] = BOX, foot = HEM[3]![0];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const half = (d: number, y: number): number => CHART.point(CHART.ofSide([d, y])[0], d)[2];
  m.scope("bogie box", () => {
    const ds = [a, ...ROWS.filter((d) => d > a + 1e-6 && d < b - 1e-6), b], ys = [top, 0.62, 0.4, foot];
    const z = (d: number, y: number): number => (y === foot ? CHART.point(8, d)[2] : half(d, y) - T);
    for (let i = 0; i + 1 < ds.length; i++) {
      const [p, q] = [ds[i]!, ds[i + 1]!];
      quad([X(p), top, z(p, top)], [X(q), top, z(q, top)], [X(q), top, -z(q, top)], [X(p), top, -z(p, top)], [0, -1, 0]);
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) {
        const [u, v] = [ys[k]!, ys[k + 1]!];
        quad([X(p), u, s * z(p, u)], [X(q), u, s * z(q, u)], [X(q), v, s * z(q, v)], [X(p), v, s * z(p, v)], [0, 0, -s]);
      }
    }
    for (const [d, w] of [[a, -1], [b, 1]] as const) for (let k = 0; k < 3; k++) {
      const [u, v] = [ys[k]!, ys[k + 1]!];
      quad([X(d), u, z(d, u)], [X(d), u, -z(d, u)], [X(d), v, -z(d, v)], [X(d), v, z(d, v)], [w * e, 0, 0]);
    }
  });
}

/**
 * The white plough under the snout's lip, set back behind it: round the front and back into the skirt,
 * its foot 0.2 m over the rail, bolts along it. [d, z] of its foot.
 */
const BLADE: readonly Pt[] = [[1.62, 0], [1.6, 0.3], [1.4, 0.33], [1.8, 0.6], [2.2, 0.84], [2.7, 1.04], [3.24, 1.21]];
function blade(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), n = BLADE.length, Y0 = 0.205;
  const at = (k: number, inset: number, y: number, s: number): Vec3 => {
    const [p, q] = [BLADE[Math.max(0, k - 1)]!, BLADE[Math.min(n - 1, k + 1)]!], [dd, dz] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dd, dz), c = BLADE[k]!;
    return [X(c[0] + (k ? dz / l : 1) * inset), y, s * Math.max(0, c[1] - (k ? dd / l : 0) * inset) * KZ];
  };
  m.scope("blade", () => {
    for (const s of [1, -1]) {
      const row = (k: number): Vec3[] => [at(k, 0.05, 0.5, s), at(k, 0.03, 0.33, s), at(k, 0, Y0, s), at(k, 0.16, Y0, s), at(k, 0.2, 0.52, s)];
      for (let i = 0; i + 1 < n; i++) {
        const [p, q] = [row(i), row(i + 1)];
        for (let j = 0; j < 4; j++) {
          const out: Vec3 = j === 2 ? [0, -1, 0] : j === 3 ? [-e * 0.7, 0, -s] : i === 1 ? [e * 0.2, 0, -s] : [e * 0.7, 0, s];
          const [a, b, c, d] = [p[j]!, q[j]!, q[j + 1]!, p[j + 1]!], v = cross(sub(b, a), sub(d, a)), k = dot(v, out) < 0 ? -1 : 1;
          m.facets(j < 2 && i > 1 ? "white" : "under", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
        }
      }
      for (const [k, t] of [[2, 0.45], [2, 0.98], [3, 0.4], [3, 0.8]] as const) {
        const [g, h] = [at(k, 0.02, 0.31, s), at(k + 1, 0.02, 0.31, s)], x = g[0] + (h[0] - g[0]) * t, z = g[2] + (h[2] - g[2]) * t;
        m.rod("bolt", [x - e * 0.03, 0.31, z - s * 0.03], [x + e * 0.012, 0.31, z + s * 0.012], 0.022, 6);
      }
    }
  });
}

function details(m: MeshBuilder, X: At, mark: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z) * KZ), d, z < 0 ? -1 : 1, proud);
  // the hatch's halves meet on the centre line
  m.scope("hatch joint", () => {
    const w = 0.006;
    const lines: ReadonlyArray<readonly [number, string, readonly number[]]> = [[0, "greenSeam", [0.59, 0.45, 0.32, 0.22, 0.13, 0.07, 0.03, 0.01, 0]], [9, "panelSeam", [0, 0.01, 0.03, 0.07, 0.13, 0.22, 0.285]]];
    for (const [u, mat, ds] of lines) {
      const tris: Vec3[] = [], run = ds.map((d): Vec3 => { const p = CHART.point(u, d); return [X(p[0]) + e * 0.004, p[1] + (u ? (d ? -0.003 : 0) : 0.003), 0]; });
      if (u) run.unshift([X(0) + e * 0.004, CHART.point(0, 0)[1] + 0.003, 0]);
      for (let i = 0; i + 1 < run.length; i++) {
        const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
        tris.push(a, b, c, a, c, d);
      }
      m.facets(mat, tris, [e, u ? -0.2 : 0.2, 0]);
    }
  });
  // two wipers parked upright at the sides of the screen
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      m.rod("wiperArm", onTop(s * 0.5, 5.5, -0.01), onTop(s * 0.5, 5.5, 0.05), 0.03, 6);
      m.rod("wiperArm", onTop(s * 0.5, 5.5, 0.045), onTop(s * 0.505, 6.25, 0.05), 0.014, 5);
      const run: Pt[] = [[0.6, 5.85], [0.575, 6.15], [0.54, 6.5], [0.5, 6.85]];
      for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(s * run[i]![0], run[i]![1], 0.022), onTop(s * run[i + 1]![0], run[i + 1]![1], 0.022), 0.013, 4);
      m.rod("wiperArm", onTop(s * 0.505, 6.25, 0.05), onTop(s * 0.56, 6.3, 0.02), 0.012, 4);
    }
  });
  // the set's number inside the screen's upper corner, on the left seen from ahead
  m.scope("set number", () => {
    const h = 0.075, k = 2.6;
    const pts = strokeText(mark, 0, 0, h, 0.045, 0.01, false, 0.013);
    m.facets("mark", pts.map(([u, v]): Vec3 => onTop(0.45 - u, 6.42 + v * k, 0.01)), [e, 0.6, 0]);
  });
  m.scope("skirt bolts", () => {
    for (const s of [1, -1]) for (let i = 0; i < 17; i++) {
      const d = 3.45 + i * 0.51, q = CHART.ofSide([d, 0.915]), a = 0.011, pts: Vec3[] = [];
      const c = (dd: number, dy: number): Vec3 => { const g = CHART.ofSide([d + dd, 0.915 + dy]); return CHART.off(X, g[0], g[1], s, 0.004); };
      pts.push(c(-a, -a), c(a, -a), c(a, a), c(-a, -a), c(a, a), c(-a, a));
      if (q[1] > 0) m.facets("bolt", pts, [0, 0, s]);
    }
  });
}

/** A strip in the car's paint close behind the skin, across the joint of nose and body, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const us = [0, 0.5, 1, 1.5, 2, 2.5, 3, 5, 6, 7, 8];
  const at = (u: number, d: number, s: number): Vec3 => { const [y, z] = bodySection(u, d); return [X(d), y - (u < 2 ? 0.004 : 0), s * Math.max(0, z - 0.004)]; };
  for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
    const [u0, u1] = [us[i]!, us[i + 1]!], [a, b, c, d] = [at(u0, JOIN - 0.03, s), at(u0, JOIN + 0.03, s), at(u1, JOIN + 0.03, s), at(u1, JOIN - 0.03, s)];
    m.facets(u0 < 2.5 ? "green" : u0 < 3 ? "stripe" : "white", [a, b, c, a, c, d], u0 < 2 ? [0, 1, s * 0.6] : [0, 0, s]);
  }
}

/** The nose from its tip to the join, X the place of d behind the tip; `mark` the set's number in the windscreen. */
export function drawE5Nose(m: MeshBuilder, X: At, mark: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "green", HOLE));
    lap(m, X);
    bay(m, X);
    blade(m, X);
    details(m, X, mark);
  });
}
