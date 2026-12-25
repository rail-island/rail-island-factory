// The nose of the Shinkansen E6, from its tip to the joint ahead of the crew door (docs/models/shinkansen.md,
// "The E6"). Measured with cameras fitted together to the five photographs of Z8, Z14, Z5, E621-1 and
// E611-1 (assets/shinkansen-e6/SOURCES.md): the outlines followed in two to five of them agree within
// about 5 cm. d metres run back from the tip, y up from the rail, z out from the centre line.
//
// The surface is a chart (noseChart.ts), u round the section: 0 the crown, 1 the canopy's foot, 2 the
// silver's upper edge, 3 the lamp panel and the white's upper edge, 4 the ledge over the red tongue,
// 5 the edge of the lower white, 6 the cheek's widest height, 7 the skirt's bolted seam, 8 the skirt,
// 9 its edge, 10 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, dot, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The cars' section behind the nose: the kit's body down to the skirt's seam (B, A), the skirts under it the model's own (HEM, shinkansenE6Car.ts). */
export const BODY = { W: 1.4725, Y: 1.45, S: 3.0, C: 3.65, lean: 0.975, B: 0.94, A: 0.95, wa: 0.993, wl: 0.9925, arc: 8 } as const;
/** The skirt's section [y, half width] from its seam to its edge between the bogies; over a bogie it ends at the third point. */
export const HEM: readonly Pt[] = [[0.94, BODY.W * 0.9925], [0.7, 1.45], [0.47, 1.375], [0.27, 1.25]];
/** Where the nose ends: ahead of the crew door. Its crown goes on rising behind it, full height 15.6 m behind the tip. */
export const JOIN = 11.6;
export const CROWN: Pt[] = [[0, 3.31], [1.0, 3.47], [2.0, 3.555], [3.0, 3.615], [4.0, BODY.C]];
/** The leading bogie's centre, and the skirt's opening over it (d). */
export const NOSE_BOGIE = 6.35;
const BOX: Pt = [4.62, 8.02];
/** The silver along the roof's edge: its foot and its top at the join and where the roof is full height. */
export const SILVER: { join: Pt; body: Pt } = { join: [3.06, 3.15], body: [3.09, 3.235] };

const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The centre line: the snout, the hood, the windscreen's foot at 3.7 m, the canopy, the roof's rise. */
const TOP = smooth([[0, 1.19], [0.01, 1.225], [0.03, 1.265], [0.07, 1.31], [0.14, 1.385], [0.24, 1.47], [0.38, 1.57], [0.64, 1.695], [0.95, 1.785], [1.35, 1.855], [1.8, 1.915], [2.4, 1.97], [3.0, 2.015], [3.4, 2.05], [3.66, 2.13], [3.9, 2.245], [4.45, 2.48], [5.06, 2.7], [5.66, 2.87], [6.1, 2.97], [6.52, 3.05], [7.16, 3.125], [7.8, 3.16], [8.42, 3.175], [9.73, 3.18], [10.4, 3.195], [11.0, 3.235], [JOIN, 3.31]]);
/** The underside at the tip, and the half width along the paint's edge from the tip. */
const BOTTOM = smooth([[0, 1.19], [0.01, 1.13], [0.03, 1.07], [0.07, 0.99], [0.14, 0.88], [0.24, 0.77], [0.38, 0.665], [0.5, 0.62], [0.64, 0.6], [0.9, 0.55]]);
const HALF = smooth([[0, 0], [0.01, 0.17], [0.03, 0.29], [0.07, 0.42], [0.14, 0.55], [0.24, 0.68], [0.38, 0.815], [0.5, 0.905], [0.64, 0.98], [0.87, 1.065], [1.2, 1.12]]);
/** The lower edge of the red. */
const EDGE = smooth([[0, 1.19], [0.3, 1.2], [0.64, 1.22], [1.2, 1.235], [1.7, 1.25], [2.04, 1.262], [2.5, 1.287], [3.0, 1.32], [3.5, 1.355], [4.0, 1.4], [4.6, 1.46], [5.25, 1.515], [6.0, 1.578], [7.0, 1.665], [8.0, 1.755], [9.0, 1.835], [10.0, 1.935], [10.45, 1.985]]);

/** A control line: d, height, half width. */
type Row = readonly [number, number, number];
const track = (t: readonly Row[]): readonly [At, At] => [smooth(t.map((p): Pt => [p[0], p[1]])), smooth(t.map((p): Pt => [p[0], p[2]]))];
/** The control lines u = 1 ... 10. */
const LINES: ReadonlyArray<readonly [At, At]> = [
  track([[0.64, 1.65, 0.3], [1.2, 1.79, 0.34], [2, 1.885, 0.42], [3, 1.965, 0.55], [3.7, 2.04, 0.66], [4.4, 2.13, 0.74], [5.0, 2.205, 0.775], [5.3, 2.25, 0.785], [5.6, 2.32, 0.79], [6, 2.425, 0.8], [6.4, 2.52, 0.785], [6.8, 2.6, 0.765], [7.2, 2.69, 0.74], [7.6, 2.755, 0.725], [8.4, 2.86, 0.73], [9.4, 2.98, 0.8], [10.4, 3.09, 0.92], [11.4, 3.2, 1.015]]),
  track([[0.64, 1.5, 0.63], [1.2, 1.63, 0.71], [2, 1.745, 0.79], [3, 1.855, 0.85], [3.7, 1.93, 0.86], [4.4, 2.0, 0.85], [4.8, 2.08, 0.825], [5.2, 2.185, 0.82], [5.6, 2.3, 0.84], [6, 2.415, 0.87], [6.43, 2.53, 0.91], [6.86, 2.615, 0.94], [7.2, 2.67, 0.955], [7.6, 2.715, 0.975], [8.2, 2.78, 1.005], [9, 2.865, 1.05], [9.9, 2.965, 1.12], [10.5, 3.03, 1.185], [11, 3.075, 1.245], [11.5, 3.11, 1.32]]),
  track([[0.64, 1.375, 0.81], [1.2, 1.46, 0.92], [2, 1.56, 0.99], [3, 1.67, 0.99], [3.5, 1.7, 0.965], [4.1, 1.76, 0.945], [4.7, 1.86, 0.97], [5.25, 1.98, 1.0], [6, 2.16, 1.075], [6.43, 2.295, 1.13], [6.9, 2.4, 1.17], [7.26, 2.48, 1.205], [7.64, 2.555, 1.245], [8.25, 2.65, 1.285], [8.85, 2.74, 1.32], [9.47, 2.825, 1.35], [10.3, 2.92, 1.385], [11.4, 3.0, 1.43]]),
  track([[0.64, 1.29, 0.915], [1.2, 1.335, 1.035], [2, 1.395, 1.12], [3, 1.5, 1.115], [3.44, 1.55, 1.06], [4, 1.595, 1.065], [4.6, 1.64, 1.115], [5.1, 1.68, 1.165], [5.66, 1.715, 1.215], [6.4, 1.76, 1.275], [7.1, 1.81, 1.325], [8, 1.87, 1.38], [8.9, 1.92, 1.42], [9.6, 1.97, 1.44], [10.4, 2.05, 1.455], [11.4, 2.1, 1.458]]),
  track([[0.64, 1.22, 0.98], [0.87, 1.225, 1.065], [1.2, 1.235, 1.12], [1.7, 1.25, 1.185], [2.04, 1.262, 1.23], [2.5, 1.287, 1.27], [3, 1.32, 1.305], [3.5, 1.355, 1.34], [4, 1.4, 1.375], [4.6, 1.46, 1.405], [5.25, 1.515, 1.425], [6, 1.578, 1.445], [7, 1.665, 1.455], [8, 1.755, 1.46], [10, 1.9, 1.461], [11.4, 1.9, 1.462]]),
  track([[0.64, 1.0, 0.9], [0.87, 1.0, 1.03], [1.2, 1.02, 1.145], [2, 1.03, 1.205], [2.65, 1.04, 1.26], [3.4, 1.04, 1.34], [4.1, 1.08, 1.4], [5, 1.15, 1.45], [6, 1.2, 1.468], [11, 1.25, 1.4725]]),
  track([[0.64, 0.79, 0.745], [0.87, 0.77, 0.9], [1.2, 0.76, 1.045], [2, 0.74, 1.1], [2.65, 0.74, 1.16], [3.4, 0.8, 1.285], [4.1, 0.92, 1.385], [5, 0.94, 1.445], [6, 0.94, 1.46], [11, 0.94, 1.4615]]),
  track([[0.64, 0.655, 0.585], [0.87, 0.6, 0.73], [1.2, 0.55, 0.92], [1.7, 0.525, 1.02], [2.2, 0.51, 1.08], [2.65, 0.52, 1.14], [3.4, 0.55, 1.275], [4.1, 0.65, 1.37], [5, 0.7, 1.425], [6, 0.7, 1.447], [11, 0.7, 1.45]]),
  track([[0.64, 0.6, 0.3], [0.87, 0.52, 0.42], [1.1, 0.42, 0.62], [1.35, 0.335, 0.86], [1.7, 0.315, 0.99], [2.2, 0.31, 1.09], [2.8, 0.29, 1.17], [3.3, 0.25, 1.23], [4.1, 0.25, 1.25], [4.7, 0.27, 1.25], [11, 0.27, 1.25]]),
  track([[0.64, 0.6, 0], [0.9, 0.54, 0], [1.1, 0.44, 0], [1.35, 0.335, 0], [1.7, 0.315, 0], [2.8, 0.29, 0], [3.3, 0.25, 0], [4.7, 0.27, 0], [11, 0.27, 0]]),
];
/** The share of the quarter turn round the blunt tip at u, over the paint's edge and under it. */
const TURN: readonly Pt[] = [[0, 0], [1, 0.24], [2, 0.48], [3, 0.66], [4, 0.84], [5, 1]];
const TURN_LOW: readonly Pt[] = [[5, 0], [6, 0.24], [7, 0.46], [8, 0.64], [9, 0.82], [10, 1]];
/** The cars' own section by u: the roof arc's corners stand on the skin's columns, so that the nose meets the body all round. */
const ARC_U: readonly number[] = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3];
function bodySection(u: number, d: number): Pt {
  const { W, Y, S, lean } = BODY, C = Math.max(TOP(d), S + 0.02);
  if (u <= 3) {
    let i = 0;
    while (i < 7 && ARC_U[i + 1]! < u) i++;
    const at = (k: number): Pt => { const a = ((8 - k) / 8) * (Math.PI / 2); return [S + (C - S) * Math.sin(a), W * lean * Math.cos(a)]; };
    const [p, q] = [at(i), at(i + 1)], t = (u - ARC_U[i]!) / (ARC_U[i + 1]! - ARC_U[i]!);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const side = (y: number): number => W * (lean + ((1 - lean) * (S - y)) / (S - Y)), low = (y: number): number => W + ((W * BODY.wa - W) * (Y - y)) / (Y - BODY.A);
  const ring: Pt[] = [[S, W * lean], [2.1, side(2.1)], [1.9, side(1.9)], [Y, W], [1.25, low(1.25)], HEM[0]!, HEM[1]!, HEM[2]!, HEM[3]!, [HEM[3]![0], 0]];
  const us = [3, 4, 5, 5.5, 6, 7, 8, 8.5, 9, 10];
  let i = 0;
  while (i < us.length - 2 && us[i + 1]! < u) i++;
  const [p, q] = [ring[i]!, ring[i + 1]!], t = (u - us[i]!) / (us[i + 1]! - us[i]!);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}

/** The control line k at d, the crown (k = 0) and its mirror image (k = -1) with them. */
function control(k: number, d: number): Pt {
  if (k < 0) { const p = control(-k, d); return [p[0], -p[1]]; }
  if (k === 0) return [TOP(d), 0];
  if (k > 10) { const p = control(10, d), q = control(9, d); return [2 * p[0] - q[0], 2 * p[1] - q[1]]; }
  const t = LINES[k - 1]!;
  return [t[0](d), t[1](d)];
}
/** The slope of a smooth curve through three values one apart: none where they turn round, but over a soft ridge the straight one across. */
const slope = (a: number, b: number, c: number, soft: boolean): number => (soft ? (c - a) / 2 : (b - a) * (c - b) <= 0 ? 0 : (2 * (b - a) * (c - b)) / (c - a));

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const kBody = smoothstep(9.4, JOIN, d), body = kBody > 0 ? bodySection(u, d) : null;
  if (kBody >= 1) return body!;
  let p: Pt = [0, 0];
  const kTip = 1 - smoothstep(0.4, 0.95, d);
  if (kTip < 1) {
    // a smooth curve round the section through the control lines; the red's lower edge a crease, the last piece flat
    const i = Math.min(9, Math.floor(u)), t = u - i, [a, b, c, e] = [control(i - 1, d), control(i, d), control(i + 1, d), control(i + 2, d)];
    const crease = 1 - smoothstep(3.5, 6, d);
    const at = (j: 0 | 1): number => {
      if (i === 9) return b[j] + (c[j] - b[j]) * t;
      const straight = c[j] - b[j];
      let m0 = i === 0 && j === 1 ? c[1] : slope(a[j], b[j], c[j], i === 2 || i === 3), m1 = i === 8 ? straight : slope(b[j], c[j], e[j], i === 1 || i === 2);
      if (i === 5) m0 += (straight - m0) * crease * 0.8;
      if (i === 4) m1 += (straight - m1) * crease * 0.8;
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1;
    };
    p = [at(0), at(1)];
    // the canopy: broad and gently crowned, rounding over into its near upright sides, running out behind the cab
    const kCab = smoothstep(3.6, 4.7, d) * (1 - smoothstep(7.7, 9.6, d));
    if (u < 1 && kCab > 0) {
      const f = control(1, d), n = 2.7, a1 = (u * Math.PI) / 2, r = 1.0;
      const q: Pt = [f[0] + (TOP(d) - f[0]) * Math.max(0, Math.cos(a1)) ** (2 / n), f[1] * Math.sin(a1) ** ((2 / n) * r)];
      p = [p[0] + (q[0] - p[0]) * kCab, p[1] + (q[1] - p[1]) * kCab];
    }
  }
  if (kTip > 0) {
    // the round tip: seen from ahead a pointed arch over the paint's edge, a full bowl under it
    const a = ((u <= 5 ? edgeAt(TURN, u) : edgeAt(TURN_LOW, u)) * Math.PI) / 2, w = HALF(d), y = EDGE(d), q = u <= 5 ? 1.3 : 0.95;
    const s: Pt = u <= 5 ? [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * Math.sin(a) ** q] : [y - (y - BOTTOM(d)) * Math.sin(a) ** q, w * Math.max(0, Math.cos(a)) ** q];
    p = [p[0] * (1 - kTip) + s[0] * kTip, p[1] * (1 - kTip) + s[1] * kTip];
  }
  return body ? [p[0] + (body[0] - p[0]) * kBody, p[1] + (body[1] - p[1]) * kBody] : p;
}

const ROWS: readonly number[] = [0, 0.01, 0.03, 0.07, 0.14, 0.24, 0.36, 0.5, 0.64, 0.78, 0.95, 1.12, 1.35, 1.65, 2.05, 2.5, 3.0, 3.4, 3.66, 3.9, 4.2, 4.6, 5.0, 5.35, 5.7, 6.05, 6.4, 6.8, 7.2, 7.6, 8.02, 8.6, 9.3, 10.0, 10.7, JOIN];
const COLS: readonly number[] = [0, 0.25, 0.5, 0.63, 0.75, 0.87, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 5.5, 6, 7, 8, 8.5, 9, 10];
export const CHART = new NoseChart({ section, uMax: 10, rows: ROWS, cols: COLS, core: (d) => (d < 0.8 ? 1.15 : section(6, d)[0]) });

// ---------------------------------------------------------------------------
// the paint's outlines

/** The coupler hatch's seam lies in one upright plane round the whole snout, the nose panel's faint joint in another. */
const HATCH_D = 0.64;
const PANEL_D = 1.2;
/** The canopy's black field: its foot from the centre line out [u, d], its side along the canopy's foot and up its rear end [y, d], back to the centre line [z, d]. */
const GLASS_FOOT: readonly Pt[] = [[0, 3.7], [0.25, 3.73], [0.5, 3.86], [0.72, 4.06], [0.88, 4.32], [0.96, 4.6], [0.985, 4.9], [0.985, 5.25]];
const GLASS_SIDE: readonly Pt[] = [[2.335, 5.55], [2.45, 5.95], [2.56, 6.4], [2.64, 6.8], [2.725, 7.18], [2.8, 7.36], [2.88, 7.48], [2.96, 7.58]];
const GLASS_TOP: readonly Pt[] = [[0.46, 7.8], [0.3, 8.0], [0.15, 8.1], [0, 8.13]];
/** The pane each side of the cab, inside that field [y, d]. */
const PANE: readonly Pt[] = [[2.32, 5.05], [2.325, 5.35], [2.45, 5.78], [2.58, 6.3], [2.72, 6.92], [2.77, 7.02], [2.9, 7.0], [2.935, 6.9], [2.93, 6.65], [2.84, 6.3], [2.72, 5.95], [2.52, 5.45]];
/** The windscreen inside it: the edge beside the pillar [y, d], from its foot up and back. */
const SCREEN: readonly Pt[] = [[2.26, 4.32], [2.4, 4.58], [2.6, 5.02], [2.8, 5.55], [2.93, 6.05], [3.0, 6.5]];
/** The headlamps' slanting glass [y, d]. */
const LAMP: readonly Pt[] = [[1.765, 4.12], [1.785, 4.35], [1.795, 4.72], [1.9, 5.1], [2.06, 5.62], [2.17, 6.0], [2.22, 6.05], [2.235, 5.95], [2.225, 5.6], [2.18, 5.25], [2.02, 4.8], [1.88, 4.42]];
/** The silver's upper edge from the wedge's point back to the join [y, d]. */
const SILVER_TOP: readonly Pt[] = [[1.585, 3.44], [1.67, 3.72], [1.79, 4.02], [1.95, 4.42], [2.08, 4.8], [2.185, 5.2], [2.3, 5.6], [2.415, 6.0], [2.53, 6.43], [2.615, 6.86], [2.67, 7.2], [2.715, 7.6], [2.78, 8.2]];
/** Its last piece, where the hood lies nearly flat, on the surface [u, d]. */
const SILVER_REAR: readonly Pt[] = [[2, 8.6], [2, 9.0], [1.94, 9.45], [1.86, 9.9], [1.73, 10.5], [1.67, 11.0], [1.708, JOIN]];
/** The white wedge inside it, from its point behind the lamp: its upper edge and its lower one [y, d]. */
const WHITE_TOP: readonly Pt[] = [[1.82, 5.05], [2.0, 5.55], [2.19, 6.12], [2.295, 6.43], [2.4, 6.9], [2.48, 7.26], [2.555, 7.64], [2.65, 8.25], [2.74, 8.85], [2.83, 9.47], [2.92, 10.3], [2.985, 10.9], [SILVER.join[0], JOIN]];
const WHITE_LOW: readonly Pt[] = [[1.82, 5.05], [1.83, 6.0], [1.855, 7.0], [1.89, 8.0], [1.93, 9.0], [1.95, 9.6], [1.985, 10.45], [1.985, JOIN]];
/** The upper edge of the red tongue, from the wedge's point back to where the tongue runs out [y, d]. */
const TONGUE: readonly Pt[] = [[1.585, 3.44], [1.61, 4.0], [1.64, 4.5], [1.685, 5.1], [1.72, 5.66], [1.765, 6.4], [1.81, 7.1], [1.87, 8.0], [1.92, 8.9], [1.95, 9.6], [1.985, 10.45]];

/** The figure on set Z8's campaign panel: its outer and its inner line [d, y, d, y]. */
const FIGURE: ReadonlyArray<readonly [number, number, number, number]> = [[11.28, 2.64, 11.26, 2.63], [11.35, 2.51, 11.27, 2.53], [11.34, 2.41, 11.25, 2.45], [11.24, 2.325, 11.2, 2.385], [11.1, 2.3, 11.11, 2.36], [11.04, 2.36, 11.1, 2.38], [11.09, 2.46, 11.13, 2.43], [11.22, 2.54, 11.21, 2.49]];

const HOLE = "hole";
/** A place on the canopy given by its half width or by its height. */
const over = (z: number | null, y: number | null, d: number): Pt => (z !== null ? [CHART.uAtZ(d, z), d] : CHART.ofSide([d, y!]));
const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.slice(1).map((p, i): Pt[] => [c, ring[i]!, p]);
const ringOf = (t: readonly Pt[], n = 2): Pt[] => curve([...t, t[0]!], n).map(([y, d]) => over(null, y, d));
const middle = (t: readonly Pt[]): Pt => [t.reduce((s, p) => s + p[0], 0) / t.length, t.reduce((s, p) => s + p[1], 0) / t.length];
const sideLine = (t: readonly Pt[]): Pt[] => CHART.side(t.map(([y, d]): Pt => [d, y]));

/** The nose's paint, the first field over the later ones; the red is the skin's own. */
function fieldsOf(campaign: boolean): PaintField[] {
  const foot = curve(GLASS_FOOT, 3), field = [...foot, ...curve(GLASS_SIDE).map(([y, d]) => over(null, y, d)), ...curve(GLASS_TOP, 3).map(([z, d]) => over(z, null, d))];
  const pane = ringOf(PANE), lamp = ringOf(LAMP);
  // the windscreen: a hand inside the black field's foot, up the pillar, a dark visor over it
  const screen: Pt[] = [...[[0, 3.98], [0.25, 4.0], [0.45, 4.1]].map(([z, d]) => over(z!, null, d!)), ...curve(SCREEN).map(([y, d]) => over(null, y, d)), ...[[0.42, 6.75], [0.2, 6.85], [0, 6.87]].map(([z, d]) => over(z!, null, d!))];
  const grown = (ring: readonly Pt[], w: number): Pt[] => ring.map((p, i): Pt => {
    const [a, b] = [ring[(i + ring.length - 2) % (ring.length - 1)]!, ring[(i + 1) % (ring.length - 1)]!], [du, dd] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(du, dd) || 1;
    return [p[0] + (dd / l) * w * 1.6, p[1] - (du / l) * w];
  });
  const outward = (ring: readonly Pt[], w: number): Pt[] => { const c = middle(ring), g = grown(ring, w); return Math.hypot(g[3]![0] - c[0], g[3]![1] - c[1]) > Math.hypot(ring[3]![0] - c[0], ring[3]![1] - c[1]) ? g : grown(ring, -w); };
  const top = [...sideLine(SILVER_TOP), ...SILVER_REAR], tongue = sideLine(TONGUE), edge = CHART.side([[0, EDGE(0)], ...[0.3, 0.64, 1.2, 1.7, 2.04, 2.5, 3, 3.5, 4, 4.6, 5.25, 6, 7, 8, 8.6, 9.3, 9.65, 10, 10.2, 10.35, 10.45].map((d): Pt => [d, EDGE(d)])].map(([d, y]): Pt => [d!, y!]));
  const whiteTop = sideLine(WHITE_TOP), whiteLow = sideLine(WHITE_LOW);
  const seam = (y: number, d0: number, d1: number): Pt[] => CHART.side([[d0, y], [d1, y]]);
  const level = (d0: number, d1: number, y0: number, y1: number): Pt[][] => strip(seam(y1, d0, d1), seam(y0, d0, d1));
  /** An upright joint on the skirt. */
  const joint = (d: number, y0: number, y1: number, w = 0.013): Pt[][] => [[CHART.ofSide([d, y0]), CHART.ofSide([d + w, y0]), CHART.ofSide([d + w, y1]), CHART.ofSide([d, y1])]];
  const bow = (d: number): Pt => [5, d];
  // set Z8's campaign panel ahead of the crew door with its orange figure (photo-e6-z8.jpg; its small lettering is not readable)
  const poly = (t: readonly Pt[]): Pt[] => t.map((p) => CHART.ofSide(p));
  const panel: PaintField[] = campaign ? [
    { mat: "figure", parts: FIGURE.slice(1).map((q, i) => { const p = FIGURE[i]!; return poly([[p[0], p[1]], [q[0], q[1]], [q[2], q[3]], [p[2], p[3]]]); }) },
    { mat: "figure", parts: ([[10.81, 2.41], [10.97, 2.51], [10.64, 2.33]] as Pt[]).map(([d, y]) => poly([[d - 0.03, y - 0.03], [d + 0.03, y - 0.03], [d + 0.03, y + 0.03], [d - 0.03, y + 0.03]])) },
    { mat: "sticker", parts: [poly([[10.47, 2.17], [11.55, 2.17], [11.52, 2.66], [10.44, 2.66]])] },
  ] : [];
  return [
    ...panel,
    // the leading bogie's opening
    { mat: HOLE, parts: [...strip(seam(HEM[2]![0], BOX[0], BOX[1]), [[9, BOX[0]], [9, BOX[1]]]), [[9, BOX[0]], [10, BOX[0]], [10, BOX[1]], [9, BOX[1]]]] },
    { mat: "paneRim", parts: between(outward(pane, 0.012), pane) },
    { mat: "e6Glass", parts: [...fan(middle(pane), pane), ...fan([0, 5.2], screen)] },
    { mat: "cabFrame", parts: fan([0, 5.6], field) },
    { mat: "lampGlass", parts: fan(middle(lamp), lamp) },
    { mat: "lampRim", parts: fan(middle(lamp), outward(lamp, 0.022)) },
    // the coupler hatch's round seam and the panel's joint behind it
    { mat: "seam", parts: [[[0, HATCH_D - 0.008], [10, HATCH_D - 0.008], [10, HATCH_D + 0.008], [0, HATCH_D + 0.008]]] },
    { mat: "redSeam", parts: [[[0, PANEL_D], bow(PANEL_D), bow(PANEL_D + 0.01), [0, PANEL_D + 0.01]]] },
    { mat: "panelSeam", parts: [[bow(PANEL_D), [8.3, PANEL_D - 0.02], [8.3, PANEL_D - 0.01], bow(PANEL_D + 0.01)]] },
    // the skirt's cover from 4.1 m back: its bolted seam, its joints
    { mat: "panelSeam", parts: [...level(4.1, JOIN, 0.93, 0.95), ...joint(4.1, 0.27, 0.94), ...joint(5.72, 0.47, 0.94), ...joint(6.87, 0.47, 0.94), ...level(2.52, 3.5, 0.5, 0.516), ...joint(2.52, 0.42, 0.51), ...joint(3.49, 0.36, 0.51)] },
    { mat: "scoop", parts: fan(over(null, 0.35, 3.0), [[0.33, 2.5], [0.415, 2.6], [0.43, 2.85], [0.4, 3.1], [0.33, 3.28], [0.29, 3.2], [0.3, 2.85], [0.32, 2.6], [0.33, 2.5]].map(([y, d]) => over(null, y!, d!))) },
    { mat: "slat", parts: [0, 1, 2, 3, 4].flatMap((k) => level(8.25, 9.95, 0.485 + k * 0.0733, 0.501 + k * 0.0733)) },
    { mat: "mesh", parts: level(8.25, 9.95, 0.42, 0.86) },
    { mat: "vent", parts: [0, 1, 2, 3, 4, 5, 6].flatMap((k) => level(10.5, 10.95, 0.5 + k * 0.046, 0.522 + k * 0.046)) },
    { mat: "panelSeam", parts: [...joint(8.18, 0.28, 0.93), ...joint(10.03, 0.28, 0.93), ...joint(11.0, 0.28, 0.93)] },
    // the notch under the hatch, where the coupler comes out, and the underside
    { mat: "under", parts: [[[10, 1.51], [10, 0.92], ...[[0.1, 0.94], [0.18, 1.0], [0.25, 1.12], [0.29, 1.27], [0.3, 1.51]].map(([z, d]): Pt => [10 - z! / section(9, d!)[1], d!])], [[9, 1.5], [10, 1.5], [10, JOIN], [9, JOIN]]] },
    { mat: "skirtG", parts: strip(seam(0.94, 4.1, JOIN), [[9, 4.1], [9, JOIN]]) },
    { mat: "white", parts: [...strip(whiteTop, whiteLow), ...strip([...edge, whiteLow[whiteLow.length - 1]!], [[10, 0], [10, JOIN]])] },
    { mat: "silver", parts: strip(top, [...tongue, whiteLow[whiteLow.length - 1]!]) },
  ];
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The box over the leading bogie inside the skirt: its walls, ceiling and ends. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.04, top = 0.92, foot = HEM[2]![0], [a, b] = BOX;
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const z = (d: number, y: number, t: number): number => CHART.point(CHART.ofSide([d, y])[0], d)[2] - t;
  m.scope("bogie box", () => {
    const ds = [a, ...ROWS.filter((d) => d > a + 1e-6 && d < b - 1e-6), b], ys = [top, 0.7, foot];
    for (let i = 0; i + 1 < ds.length; i++) {
      const [p, q] = [ds[i]!, ds[i + 1]!];
      quad([X(p), top, z(p, top, T)], [X(q), top, z(q, top, T)], [X(q), top, -z(q, top, T)], [X(p), top, -z(p, top, T)], [0, -1, 0]);
      for (const s of [1, -1]) {
        for (let k = 0; k < 2; k++) {
          const [u, v] = [ys[k]!, ys[k + 1]!];
          quad([X(p), u, s * z(p, u, T)], [X(q), u, s * z(q, u, T)], [X(q), v, s * z(q, v, T)], [X(p), v, s * z(p, v, T)], [0, 0, -s]);
        }
        // the skirt's edge over the opening
        m.facets("skirtG", [[X(p), foot, s * z(p, foot, 0)], [X(q), foot, s * z(q, foot, 0)], [X(q), foot, s * z(q, foot, T)], [X(p), foot, s * z(p, foot, 0)], [X(q), foot, s * z(q, foot, T)], [X(p), foot, s * z(p, foot, T)]], [0, -1, 0]);
      }
    }
    for (const [d, w] of [[a, -1], [b, 1]] as const) {
      const low = CHART.point(9, d);
      const ring: Pt[] = [[top, z(d, top, T)], [0.7, z(d, 0.7, T)], [foot, z(d, foot, T)]], end: Pt[] = [[foot, z(d, foot, 0)], [0.36, z(d, 0.36, 0)], [low[1], low[2]]];
      for (const r of [ring, end]) for (let k = 0; k < 2; k++) quad([X(d), r[k]![0], r[k]![1]], [X(d), r[k]![0], -r[k]![1]], [X(d), r[k + 1]![0], -r[k + 1]![1]], [X(d), r[k + 1]![0], r[k + 1]![1]], [w * e, 0, 0]);
    }
  });
}

/** The grey plough under the snout's lip, set back behind it: flat across the front, back along both sides, its foot 0.17 m over the rail; four bolts a side. [d, z] of its foot. */
const BLADE: readonly Pt[] = [[1.62, 0], [1.62, 0.62], [1.85, 0.86], [2.3, 0.98], [2.9, 1.06], [3.5, 1.1]];
function blade(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), n = BLADE.length, Y0 = 0.17;
  const at = (k: number, inset: number, y: number, s: number): Vec3 => {
    const [p, q] = [BLADE[Math.max(0, k - 1)]!, BLADE[Math.min(n - 1, k + 1)]!], [dd, dz] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dd, dz), c = BLADE[k]!;
    return [X(c[0] + (k ? dz / l : 1) * inset), y, s * Math.max(0, c[1] - (k ? dd / l : 0) * inset)];
  };
  m.scope("blade", () => {
    for (const s of [1, -1]) {
      const row = (k: number): Vec3[] => [at(k, 0.05, 0.4, s), at(k, 0, Y0, s), at(k, 0.12, Y0, s), at(k, 0.16, 0.4, s)];
      for (let i = 0; i + 1 < n; i++) {
        const [p, q] = [row(i), row(i + 1)];
        for (let j = 0; j < 3; j++) {
          const out: Vec3 = j === 1 ? [0, -1, 0] : j === 2 ? [-e * 0.7, 0, -s] : [e * 0.7, 0, s];
          const [a, b, c, d] = [p[j]!, q[j]!, q[j + 1]!, p[j + 1]!], v = cross(sub(b, a), sub(d, a)), k = dot(v, out) < 0 ? -1 : 1;
          m.facets(j === 0 ? "plough" : "under", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
        }
      }
      for (let i = 0; i < 4; i++) { const x = X(2.12 + i * 0.19), z = edgeAt(BLADE, 2.12 + i * 0.19); m.rod("bolt", [x, 0.27, s * (z - 0.06)], [x, 0.265, s * (z + 0.008)], 0.032, 6); }
    }
  });
}

function details(m: MeshBuilder, X: At, mark: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  // the hatch's halves meet on the centre line
  m.scope("hatch joint", () => {
    const w = 0.005;
    const lines: ReadonlyArray<readonly [number, string, readonly number[]]> = [[0, "redSeam", [0.63, 0.5, 0.36, 0.24, 0.14, 0.07, 0.03, 0.01, 0]], [10, "panelSeam", [0, 0.01, 0.03, 0.07, 0.14, 0.24, 0.36, 0.5, 0.63]]];
    for (const [u, mat, ds] of lines) {
      const tris: Vec3[] = [], run = ds.map((d): Vec3 => { const p = CHART.point(u, d); return [X(p[0]) + e * 0.004, p[1] + (u ? (d ? -0.003 : 0) : 0.003), 0]; });
      for (let i = 0; i + 1 < run.length; i++) {
        const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
        tris.push(a, b, c, a, c, d);
      }
      m.facets(mat, tris, [e, u ? -0.2 : 0.2, 0]);
    }
  });
  // the small white fin under the hatch
  m.scope("hatch fin", () => {
    const f: Pt[] = [[0.66, 0.61], [0.86, 0.58], [0.82, 0.47], [0.74, 0.46], [0.68, 0.52]], w = 0.014;
    for (const s of [1, -1]) m.facets("white", f.slice(1, -1).flatMap((p, i): Vec3[] => [f[0]!, p, f[i + 2]!].map(([d, y]): Vec3 => [X(d), y, s * w])), [0, 0, s]);
    f.forEach((p, i) => { const q = f[(i + 1) % f.length]!; if (i === 0) return; const a: Vec3 = [X(p[0]), p[1], w], b: Vec3 = [X(q[0]), q[1], w], c: Vec3 = [X(q[0]), q[1], -w], d: Vec3 = [X(p[0]), p[1], -w]; m.facets("white", [a, b, c, a, c, d], [e * ((p[0] + q[0]) / 2 < 0.76 ? 1 : -1), -0.6, 0]); });
  });
  // two round lamps one over the other inside each slanting glass
  m.scope("lamps", () => {
    for (const s of [1, -1]) for (const [mat, y, d, r] of [["lampHead", 1.865, 4.66, 0.062], ["lampHead", 2.06, 5.25, 0.062]] as const) {
      const c = CHART.ofSide([d, y]), ring = (q: number, h: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => {
        const a = (i / 10) * 2 * Math.PI, g = CHART.ofSide([d + q * 1.7 * Math.cos(a), y + q * Math.sin(a)]);
        return CHART.off(X, g[0], g[1], s, h);
      });
      const [o, i, mid] = [ring(r + 0.018, 0.004), ring(r, 0.009), CHART.off(X, c[0], c[1], s, 0.012)], n: Vec3 = [e * 0.5, 0.5, s * 0.7];
      m.facets("lampBezel", o.flatMap((p, k): Vec3[] => { const j = (k + 1) % 10; return [p, o[j]!, i[j]!, p, i[j]!, i[k]!]; }), n);
      m.facets(mat, i.flatMap((p, k): Vec3[] => [mid, p, i[(k + 1) % 10]!]), n);
    }
  });
  // the red lamps low behind the screen (lit on photo-e611-1.jpg)
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) for (const [mat, w, h, o] of [["wiperArm", 0.13, 0.045, 0.004], ["lampTail", 0.115, 0.03, 0.009]] as const) {
      const p = (z: number, k: number): Vec3 => onTop(s * (0.37 + z), 4.29 + 0.1 * (z / 0.13) + k * 2, o);
      m.facets(mat, [p(-w, -h), p(0, -h), p(0, h), p(-w, -h), p(0, h), p(-w, h), p(0, -h), p(w, -h), p(w, h), p(0, -h), p(w, h), p(0, h)], [e, 0.6, 0]);
    }
  });
  // two wipers parked upright at the sides of the screen
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      m.rod("wiperArm", onTop(s * 0.56, 4.35, -0.01), onTop(s * 0.56, 4.35, 0.055), 0.03, 6);
      m.rod("wiperArm", onTop(s * 0.56, 4.35, 0.05), onTop(s * 0.53, 4.95, 0.05), 0.014, 5);
      const run: Pt[] = [[0.6, 4.6], [0.565, 4.9], [0.52, 5.25], [0.47, 5.6]];
      for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(s * run[i]![0], run[i]![1], 0.024), onTop(s * run[i + 1]![0], run[i + 1]![1], 0.024), 0.014, 4);
    }
  });
  // the set's number inside the screen's upper corner, on the left seen from ahead
  m.scope("set number", () => {
    const h = 0.06, k = 2.4, pts = strokeText(mark, 0, 0, h, 0.036, 0.008, false, 0.01);
    m.facets("mark", pts.map(([u, v]): Vec3 => onTop(0.46 - u, 6.1 + v * k, 0.01)), [e, 0.6, 0]);
  });
  m.scope("skirt bolts", () => {
    for (const s of [1, -1]) for (let i = 0; i < 15; i++) {
      const d = 4.3 + i * 0.5, a = 0.011;
      const c = (dd: number, dy: number): Vec3 => { const g = CHART.ofSide([d + dd, 0.905 + dy]); return CHART.off(X, g[0], g[1], s, 0.004); };
      m.facets("bolt", [c(-a, -a), c(a, -a), c(a, a), c(-a, -a), c(a, a), c(-a, a)], [0, 0, s]);
    }
  });
}

/** A strip in the car's paint close behind the skin, across the joint of nose and body, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const us = [0, 0.25, 0.5, 0.75, 1, 1.5, 1.708, 2, 2.5, 3, 5.5, 7, 8, 8.5, 9];
  const at = (u: number, d: number, s: number): Vec3 => { const [y, z] = bodySection(u, d); return [X(d), y - (u < 3 ? 0.004 : 0), s * Math.max(0, z - 0.004)]; };
  for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
    const [u0, u1] = [us[i]!, us[i + 1]!], [a, b, c, d] = [at(u0, JOIN - 0.03, s), at(u0, JOIN + 0.03, s), at(u1, JOIN + 0.03, s), at(u1, JOIN - 0.03, s)];
    m.facets(u0 < 1.7 ? "red" : u0 < 2.5 ? "silver" : u0 < 7 ? "white" : "skirtG", [a, b, c, a, c, d], u0 < 3 ? [0, 1, s * 0.6] : [0, 0, s]);
  }
}

/** The nose from its tip to the join, X the place of d behind the tip; `mark` the set's number in the windscreen. */
export function drawE6Nose(m: MeshBuilder, X: At, mark: string, campaign: boolean): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(campaign), "red", HOLE));
    lap(m, X);
    bay(m, X);
    blade(m, X);
    details(m, X, mark);
  });
}
