// The nose of the Taiwan High Speed Rail 700T, from its tip to the joint ahead of the front door
// (docs/models/shinkansen.md, "The THSR 700T"). It is not the 700's duck bill: about a metre shorter,
// a round bill rising without a waist into one broad black glazed canopy, the lamps glazed into the
// canopy's foot, an orange rim round the bill running back along the flanks. Measured with cameras fitted
// together to six photographs (assets/thsr-700t/SOURCES.md); d metres run back from the tip, y up from the
// rail, z out from the centre line in the real sizes: the 3.38 m width is narrowed to the gauge by KZ.
// The cars behind it have the 700's section (BODY, HEM of shinkansen700Nose.ts).
//
// The surface is a chart (noseChart.ts), u round the section: 0 the crown, 1 the canopy's rounded edge,
// 2 the black field's lower edge, 3 the white flank, 4 the top of the orange, 5 the widest height, 6 the
// foot of the orange, 7 the skirt's edge, 8 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { curve, NoseChart, smooth, strip, type PaintField } from "./noseChart.ts";
import { BODY, HEM, hemAt, KZ, sidePod } from "./shinkansen700Nose.ts";

type At = (d: number) => number;

/** Where the nose ends, ahead of the front door's handrail; its crown reaches the roof's height just behind. */
export const T_JOIN = 7.3;
export const T_CROWN: Pt[] = [[0, 3.6], [0.35, 3.635], [0.8, BODY.C]];
/** The leading bogie's centre, the box over it (d) and the edge of the cover hanging over it. */
export const T_BOGIE = 5.6;
const BOX0 = 3.72;
export const T_COVER_Y = 0.39;
/** The heights of the bands on the cars' sides: the orange, the dark line over it. */
export const T_BANDS = { orange: [1.495, 1.845], dark: [1.845, 2.01] } as const;

const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The centre line from the tip over the bill, the canopy and the roof (the side view of 126-12). */
const TOP = smooth([[0, 0.746], [0.01, 0.8], [0.03, 0.85], [0.07, 0.905], [0.125, 0.96], [0.22, 1.06], [0.41, 1.24], [0.6, 1.395], [0.79, 1.53], [0.975, 1.65], [1.16, 1.765], [1.5, 1.965], [2.09, 2.28], [2.46, 2.46], [2.92, 2.69], [3.38, 2.88], [3.84, 3.02], [4.29, 3.14], [4.78, 3.24], [5.2, 3.32], [5.66, 3.4], [6.1, 3.47], [6.7, 3.55], [T_JOIN, 3.6]]);
/** The underside at the tip; the half width round it and the height it is widest at. */
const BOTTOM = smooth([[0, 0.68], [0.01, 0.63], [0.03, 0.59], [0.07, 0.54], [0.13, 0.49], [0.21, 0.44], [0.4, 0.365], [0.6, 0.32], [0.8, 0.295], [1.1, 0.282], [1.5, 0.275]]);
const HALF = smooth([[0, 0], [0.01, 0.22], [0.03, 0.38], [0.07, 0.55], [0.13, 0.7], [0.2, 0.82], [0.34, 0.98], [0.52, 1.1], [0.74, 1.215], [1.03, 1.33], [1.45, 1.46]]);
const EDGE = smooth([[0, 0.71], [0.07, 0.735], [0.2, 0.78], [0.45, 0.84], [0.74, 0.92], [1.03, 1.0], [1.45, 1.08]]);

/** A control line behind the round tip: d, height, half width. */
type Row = readonly [number, number, number];
const track = (t: readonly Row[]): readonly [At, At] => [smooth(t.map((p): Pt => [p[0], p[1]])), smooth(t.map((p): Pt => [p[0], p[2]]))];
/** The control lines u = 1 ... 8. */
const LINES: ReadonlyArray<readonly [At, At]> = [
  track([[1, 1.6, 0.52], [1.5, 1.92, 0.68], [2, 2.17, 0.76], [2.5, 2.4, 0.79], [3, 2.62, 0.8], [3.5, 2.81, 0.81], [4, 2.95, 0.83], [4.5, 3.06, 0.87], [5, 3.16, 0.93], [6, 3.34, 1.06], [6.6, 3.42, 1.14]]),
  track([[1, 1.53, 0.77], [1.5, 1.83, 0.86], [2, 2.05, 0.93], [2.5, 2.165, 0.99], [3, 2.29, 1.05], [3.5, 2.445, 1.12], [4, 2.63, 1.17], [4.5, 2.8, 1.22], [5, 2.9, 1.3], [6, 2.94, 1.48], [6.6, 2.95, 1.55]]),
  track([[1, 1.47, 0.87], [1.5, 1.69, 0.97], [2, 1.84, 1.07], [3, 2.0, 1.23], [4, 2.17, 1.37], [5, 2.32, 1.5], [6, 2.39, 1.61], [6.6, 2.4, 1.64]]),
  track([[1, 1.42, 0.95], [1.5, 1.55, 1.1], [2, 1.64, 1.24], [2.5, 1.7, 1.36], [3, 1.745, 1.45], [4, 1.79, 1.555], [5, 1.815, 1.64], [6, 1.83, 1.68]]),
  track([[1, 1.02, 1.32], [1.5, 1.09, 1.47], [2, 1.16, 1.59], [3, 1.25, 1.68], [4, 1.29, 1.69], [5, 1.3, 1.69], [6, 1.34, 1.69]]),
  track([[1, 0.835, 1.31], [1.5, 0.88, 1.445], [2, 0.91, 1.54], [3, 0.93, 1.61], [4, 0.93, 1.64], [6, 0.924, 1.65]]),
  track([[1, 0.34, 0.88], [1.5, 0.3, 1.09], [2, 0.28, 1.21], [3, 0.28, 1.3], [3.65, 0.285, 1.32], [4.0, T_COVER_Y, 1.37], [6, T_COVER_Y, 1.38]]),
  track([[1, 0.284, 0], [1.5, 0.275, 0], [2, 0.272, 0], [3, 0.276, 0], [3.65, 0.285, 0], [4.0, T_COVER_Y, 0], [6, T_COVER_Y, 0]]),
];
/** The share of the quarter turn round the blunt tip at u, over its widest height and under it. */
const TURN: readonly Pt[] = [[0, 0], [1, 0.25], [2, 0.39], [3, 0.445], [4, 0.5], [5, 1]];
const TURN_LOW: readonly Pt[] = [[5, 0], [6, 0.08], [7, 0.62], [8, 1]];
/** The cars' own section by u: the roof arc's corners stand on the skin's columns, so that the nose meets the body all round. */
const ARC_U: readonly number[] = [0, 0.33, 0.67, 1, 1.25, 1.5, 1.67, 1.83, 2];
function bodySection(u: number, d: number): Pt {
  const { W, Y, S, lean } = BODY, C = Math.max(TOP(d), S + 0.02);
  if (u <= 2) {
    let i = 0;
    while (i < 7 && ARC_U[i + 1]! < u) i++;
    const at = (k: number): Pt => { const a = ((8 - k) / 8) * (Math.PI / 2), q = 2 / BODY.roofPower; return [S + (C - S) * Math.sin(a) ** q, W * lean * Math.max(0, Math.cos(a)) ** q]; };
    const [p, q] = [at(i), at(i + 1)], t = (u - ARC_U[i]!) / (ARC_U[i + 1]! - ARC_U[i]!);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const side = (y: number): number => W * (lean + ((1 - lean) * (S - y)) / (S - Y));
  const ring: Pt[] = [[S, W * lean], [2.4, side(2.4)], [T_BANDS.orange[1], side(T_BANDS.orange[1])], [Y, W], [HEM[0]![0], HEM[0]![1]], [HEM[1]![0], HEM[1]![1]], [T_COVER_Y, hemAt(T_COVER_Y)], [T_COVER_Y, 0]];
  const us: readonly number[] = [2, 3, 4, 5, 6, 6.6, 7, 8];
  let i = 0;
  while (i < us.length - 2 && us[i + 1]! < u) i++;
  const [p, q] = [ring[i]!, ring[i + 1]!], t = (u - us[i]!) / (us[i + 1]! - us[i]!);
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
function section(u: number, d: number): Pt {
  const kBody = smoothstep(5.2, T_JOIN, d), body = kBody > 0 ? bodySection(u, d) : null;
  if (body && kBody >= 1) return body;
  let p: Pt = [0, 0];
  const kTip = 1 - smoothstep(0.6, 1.4, d);
  if (kTip < 1) {
    // a smooth curve round the section through the control lines, its last piece flat
    const i = Math.min(7, Math.floor(u)), t = u - i, a = control(i - 1, d), b = control(i, d), c = control(i + 1, d), e = control(i + 2, d);
    const at = (j: 0 | 1): number => {
      if (i === 7) return b[j] + (c[j] - b[j]) * t;
      const soft = i >= 2 && i <= 4;
      const m0 = i === 0 && j === 1 ? c[1] : slope(a[j], b[j], c[j], soft), m1 = i === 6 ? c[j] - b[j] : slope(b[j], c[j], e[j], i >= 1 && i <= 3), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1;
    };
    p = [at(0), at(1)];
  }
  if (kTip > 0) {
    // the blunt round tip: a flat oval seen from ahead
    const a = ((u <= 5 ? edgeAt(TURN, u) : edgeAt(TURN_LOW, u)) * Math.PI) / 2, w = HALF(d) * KZ, y = EDGE(d), q = 0.8, r = 1.05;
    const s: Pt = u <= 5 ? [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** r, w * Math.sin(a) ** r] : [y - (y - BOTTOM(d)) * Math.sin(a) ** q, w * Math.max(0, Math.cos(a)) ** q];
    p = [p[0] * (1 - kTip) + s[0] * kTip, p[1] * (1 - kTip) + s[1] * kTip];
  }
  return body ? [p[0] + (body[0] - p[0]) * kBody, p[1] + (body[1] - p[1]) * kBody] : p;
}

const ROWS: readonly number[] = [0, 0.01, 0.03, 0.07, 0.13, 0.22, 0.34, 0.5, 0.7, 0.95, 1.2, 1.5, 1.85, 2.2, 2.6, 3, 3.4, 3.72, 4.0, 4.35, 4.7, 5, 5.35, 5.7, 6.05, 6.4, 6.7, 7, T_JOIN];
const COLS: readonly number[] = [0, 0.33, 0.67, 0.84, 1, 1.25, 1.5, 1.67, 1.83, 2, 2.33, 2.67, 3, 3.33, 3.67, 4, 4.25, 4.5, 4.75, 5, 5.5, 6, 6.5, 7, 7.5, 8];
export const T_CHART = new NoseChart({ section, uMax: 8, rows: ROWS, cols: COLS, core: (d) => section(5, d)[0] });

// ---------------------------------------------------------------------------
// the paint's outlines, places on this surface under the photographs' pixels

/** The black glazed field: its foot from the middle out [z, d], its lower edge back [y, d], its round rear end in to the middle [z, d]. */
const FIELD_FOOT: readonly Pt[] = [[0, 1.5], [0.3, 1.52], [0.5, 1.575], [0.66, 1.64], [0.79, 1.73]];
const FIELD_SIDE: readonly Pt[] = [[2.03, 1.87], [2.085, 2.2], [2.165, 2.58], [2.275, 3], [2.41, 3.4], [2.55, 3.72], [2.68, 4.01], [2.82, 4.28], [2.96, 4.52]];
const FIELD_TOP: readonly Pt[] = [[0.91, 4.71], [0.7, 4.83], [0.4, 4.86], [0, 4.87]];
/** The centre glass: its foot, its side's top corner [z, d]. */
const SCREEN: readonly Pt[] = [[0, 2.74], [0.4, 2.76], [0.585, 2.83], [0.52, 3.45], [0.44, 4.02], [0, 4.0]];
/** The dark lens of the side pane [y, d]: along its lower edge back to the tip, and back along the upper one; the bright line along its frame's front edge [z, d]. */
const PANE_LOW: readonly Pt[] = [[2.6, 2.89], [2.588, 3.05], [2.6, 3.28], [2.65, 3.64], [2.76, 4.1], [2.875, 4.38], [2.945, 4.43]];
const PANE_HIGH: readonly Pt[] = [[2.99, 4.36], [2.965, 4.12], [2.905, 3.8], [2.8, 3.4], [2.67, 3.06]];
const PANE_FRONT: readonly Pt[] = [[0.665, 2.87], [0.655, 3.4], [0.62, 3.9], [0.57, 4.2]];
/** A lamp pane's corners [z, d]: inner foot, inner top, outer top, outer foot. */
const LAMP: readonly Pt[] = [[0.15, 1.56], [0.155, 1.93], [0.55, 1.955], [0.79, 1.89], [0.72, 1.665]];
/** The two square headlights in it (their half widths); the narrow red tail lamp stands inside them. */
const HEADLIGHTS: ReadonlyArray<readonly [number, number]> = [[0.245, 0.375], [0.455, 0.59]];
/** The white bill's edge: round the tip as seen from ahead [z, y], then up its sides [z, d]; ORANGE_TOP takes it along the flank [d, y]. */
const RIM_TIP: readonly Pt[] = [[0.13, 0.732], [0.24, 0.762], [0.33, 0.812], [0.405, 0.877], [0.462, 0.952]];
const RIM: readonly Pt[] = [[0.525, 0.235], [0.585, 0.335], [0.69, 0.52], [0.79, 0.68], [0.875, 0.85]];
const ORANGE_TOP: readonly Pt[] = [[1.14, 1.475], [1.6, 1.575], [2.09, 1.663], [2.6, 1.727], [3.1, 1.768], [4, 1.79], [5, 1.814], [6, 1.832], [T_JOIN, T_BANDS.orange[1]]];
/** The orange's foot: round the front just under the tip, then along the flank [d, y]. */
const ORANGE_FOOT: readonly Pt[] = [[0.03, 0.655], [0.1, 0.705], [0.22, 0.755], [0.45, 0.79], [0.7, 0.81], [1, 0.835]];
/** The joints of the coupler cover's halves: across the bill [z, d], bent forward down the orange [d, y] and upright below. */
const SEAMS: ReadonlyArray<readonly [readonly Pt[], readonly Pt[]]> = [
  [[[0, 0.385], [0.33, 0.38], [0.46, 0.355], [0.56, 0.33]], [[0.3, 1.02], [0.28, 0.94], [0.265, 0.86], [0.265, 0.43]]],
  [[[0, 0.78], [0.28, 0.778], [0.47, 0.765], [0.62, 0.72], [0.77, 0.66]], [[0.64, 1.16], [0.655, 1.03], [0.66, 0.94], [0.66, 0.35]]],
];

const HOLE = "hole";
/** The u of a half width z (real) at d, down to the widest height. */
const uOf = (z: number, d: number): number => {
  let a = 0, b = 5;
  for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (section(m, d)[1] < z * KZ) a = m; else b = m; }
  return (a + b) / 2;
};
const over = (z: number, d: number): Pt => [z === 0 ? 0 : uOf(z, d), d];
const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]);
/** An outline moved toward a point inside it by a share. */
const drawn = (ring: readonly Pt[], c: Pt, k: number): Pt[] => ring.map((p): Pt => [Math.max(0, c[0] + (p[0] - c[0]) * k), c[1] + (p[1] - c[1]) * k]);

/** The nose's paint, the first field over the later ones; the body's colour is the skin's own. */
function fieldsOf(): PaintField[] {
  const zs = (t: readonly Pt[]): Pt[] => t.map(([z, d]) => over(z, d)), ys = (t: readonly Pt[]): Pt[] => t.map(([y, d]) => T_CHART.ofSide([d, y]));
  const field = [...zs(curve(FIELD_FOOT)), ...ys(curve(FIELD_SIDE)), ...zs(curve(FIELD_TOP))];
  const screen = zs(SCREEN), pane = [...ys(curve(PANE_LOW)), ...ys(curve(PANE_HIGH))], mid = T_CHART.ofSide([3.7, 2.79]);
  const seam = (y: number, d0: number, d1: number): Pt[] => T_CHART.side([[d0, y], [d1, y]]);
  const level = (d0: number, d1: number, y0: number, y1: number): Pt[][] => strip(seam(y1, d0, d1), seam(y0, d0, d1));
  /** An upright or slanting joint on the flank or the skirt. */
  const joint = (d0: number, y0: number, d1: number, y1: number, w = 0.013): Pt[][] => [[T_CHART.ofSide([d0, y0]), T_CHART.ofSide([d0 + w, y0]), T_CHART.ofSide([d1 + w, y1]), T_CHART.ofSide([d1, y1])]];
  const box = (d0: number, d1: number, y0: number, y1: number): Pt[][] => [...level(d0, d1, y0, y0 + 0.01), ...level(d0, d1, y1 - 0.01, y1), ...joint(d0, y0, d0, y1, 0.01), ...joint(d1 - 0.01, y0, d1 - 0.01, y1, 0.01)];
  const lamp = zs(LAMP), core = over(0.45, 1.77);
  const seams = SEAMS.map(([a, b]): Pt[] => [...zs(curve(a)), ...b.map((q) => T_CHART.ofSide(q))]);
  /** A line lying across the nose, `w` wide along it. */
  const across = (t: readonly Pt[], w: number): Pt[][] => t.slice(1).map((q, i): Pt[] => [t[i]!, q, [q[0], q[1] + w], [t[i]![0], t[i]![1] + w]]);
  const rim: Pt[] = [[5, 0], ...RIM_TIP.map(([z, y]) => T_CHART.ofFront(z, y)), ...zs(curve(RIM)), ...T_CHART.side(ORANGE_TOP)];
  const foot: Pt[] = [[8, 0.006], ...T_CHART.side(ORANGE_FOOT), ...ROWS.filter((d) => d > 1.01).map((d): Pt => [6, d])];
  return [
    // the leading bogie's box is open below
    { mat: HOLE, parts: [[[7, BOX0], [8, BOX0], [8, T_JOIN], [7, T_JOIN]]] },
    { mat: "lampHead", parts: HEADLIGHTS.map(([a, b]): Pt[] => [over(a, 1.66), over(a, 1.88), over(b, 1.88), over(b, 1.67)]) },
    { mat: "lampTail", parts: [[over(0.17, 1.6), over(0.17, 1.89), over(0.222, 1.89), over(0.222, 1.6)]] },
    { mat: "lampPane", parts: fan(core, drawn(lamp, core, 0.94)) },
    { mat: "lampRim", parts: fan(core, lamp) },
    { mat: "screen", parts: fan([0, 3.45], screen) },
    { mat: "sidePane", parts: fan(mid, drawn(pane, mid, 0.97)) },
    { mat: "paneEdge", parts: [...fan([0, 3.45], drawn(screen, [0, 3.45], 1.035)), ...fan(mid, drawn(pane, mid, 1.03)), ...strip(zs(PANE_FRONT), zs(PANE_FRONT.map(([z, d]): Pt => [z + 0.014, d])))] },
    { mat: "canopy", parts: fan([0, 3.0], field) },
    { mat: "seam", parts: seams.flatMap((t) => across(t.slice(0, -1), 0.011)) },
    // the skirt: the joint of the nose's own skirt with the covers over the bogie, their panels, bolts and hatches
    { mat: "slot", parts: [...level(3.62, T_JOIN, 0.905, 0.922), ...level(4.98, 5.25, 0.8, 0.835)] },
    { mat: "panelSeam", parts: [...seams.flatMap((t) => across(t.slice(-2), 0.011)), ...joint(3.63, 0.29, 3.6, 0.905), ...joint(5.16, T_COVER_Y, 5.13, 0.905), ...joint(6.36, T_COVER_Y, 6.34, 0.905), ...box(4.3, 4.72, 0.46, 0.72)] },
    { mat: "bolt", parts: Array.from({ length: 11 }, (_, i) => { const d = 3.75 + i * 0.32; return level(d, d + 0.022, 0.86, 0.882); }).flat() },
    { mat: "cover", parts: [[[6, 3.61], [8, 3.63], [8, T_JOIN], [6, T_JOIN]]] },
    { mat: "skirtT", parts: strip(foot, [[8, 0.006], [8, T_JOIN]]) },
    { mat: "orange", parts: strip(rim, [[8, 0], ...foot]) },
  ];
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The box over the leading bogie inside the covers: walls, ceiling and front; the car's own box goes on behind it. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.035, top = 0.9, ys: readonly number[] = [top, 0.62], ds = [BOX0, ...ROWS.filter((d) => d > BOX0 + 1e-6)];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const ring = (d: number): Pt[] => [...ys.map((y): Pt => [y, T_CHART.point(T_CHART.ofSide([d, y])[0], d)[2] - T]), section(7, d)];
  m.scope("bogie box", () => {
    for (let i = 0; i + 1 < ds.length; i++) {
      const [p, q] = [ds[i]!, ds[i + 1]!], [f, g] = [ring(p), ring(q)];
      quad([X(p), top, f[0]![1]], [X(q), top, g[0]![1]], [X(q), top, -g[0]![1]], [X(p), top, -f[0]![1]], [0, -1, 0]);
      for (const s of [1, -1]) for (let k = 0; k < 2; k++) quad([X(p), f[k]![0], s * f[k]![1]], [X(q), g[k]![0], s * g[k]![1]], [X(q), g[k + 1]![0], s * g[k + 1]![1]], [X(p), f[k + 1]![0], s * f[k + 1]![1]], [0, 0, -s]);
    }
    const f = ring(BOX0);
    for (let k = 0; k < 2; k++) quad([X(BOX0), f[k]![0], f[k]![1]], [X(BOX0), f[k]![0], -f[k]![1]], [X(BOX0), f[k + 1]![0], -f[k + 1]![1]], [X(BOX0), f[k + 1]![0], f[k + 1]![1]], [-e, 0, 0]);
  });
}

function details(m: MeshBuilder, X: At, mark: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => T_CHART.off(X, uOf(Math.abs(z), d), d, z < 0 ? -1 : 1, proud);
  sidePod(m, T_BOGIE, (d, y, s, proud) => T_CHART.off(X, T_CHART.ofSide([d, y])[0], d, s, proud), "orange");
  // the one wiper, its foot at the glass's lower edge on the train's left, lying up and out across it
  m.scope("wiper", () => {
    m.rod("wiperArm", onTop(-0.2, 2.7, -0.01), onTop(-0.2, 2.7, 0.06), 0.034, 8);
    const arm: Pt[] = [[-0.2, 2.7], [-0.38, 2.95], [-0.49, 3.15]], blade: Pt[] = [[-0.52, 2.9], [-0.5, 3.15], [-0.47, 3.48]];
    for (const [run, h, r] of [[arm, 0.045, 0.012], [blade, 0.022, 0.013]] as const) for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], h), onTop(run[i + 1]![0], run[i + 1]![1], h), r, 5);
  });
  // two small black grab handles behind the glass
  m.scope("grab handles", () => {
    for (const z of [0.5, -0.5]) {
      const pts = [onTop(z, 4.08, -0.005), onTop(z, 4.1, 0.07), onTop(z, 4.24, 0.07), onTop(z, 4.26, -0.005)];
      for (let i = 0; i < 3; i++) m.rod("wiperArm", pts[i]!, pts[i + 1]!, 0.011, 5);
    }
  });
  // the set's number inside the glass's upper corner, on the left seen from ahead
  m.scope("set number", () => {
    const pts = strokeText(mark, 0, 0, 0.12, 0.072, 0.024, false, 0.017);
    m.facets("mark", pts.map(([u, v]): Vec3 => onTop(0.43 - u, 3.78 + v, 0.006)), [e, 0.6, 0]);
  });
}

/** A strip in the car's paint close behind the skin, across the joint of nose and body, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const us: readonly number[] = [0, 0.33, 0.67, 1, 1.25, 1.5, 1.67, 1.83, 2, 3, 4, 5, 6];
  const at = (u: number, d: number, s: number): Vec3 => { const [y, z] = bodySection(u, d); return [X(d), y - (u < 2 ? 0.0015 : 0), s * Math.max(0, z - 0.0015)]; };
  m.scope("lap", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
      const [u0, u1] = [us[i]!, us[i + 1]!], a = at(u0, T_JOIN - 0.03, s), b = at(u0, T_JOIN + 0.03, s), c = at(u1, T_JOIN + 0.03, s), d = at(u1, T_JOIN - 0.03, s);
      m.facets(u0 < 4 ? "body" : "orange", [a, b, c, a, c, d], u0 < 2 ? [0, 1, s * 0.6] : [0, 0, s]);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip; `mark` the set's number. */
export function draw700tNose(m: MeshBuilder, X: At, mark: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => T_CHART.skin(m, X, fieldsOf(), "body", HOLE));
    lap(m, X);
    bay(m, X);
    details(m, X, mark);
  });
}
