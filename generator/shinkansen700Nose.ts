// The nose of the Shinkansen 700 and the 923 "Doctor Yellow", from its tip to the joint ahead of the
// crew door (docs/models/shinkansen.md, "The 700"): a broad round duck bill, the cab a raised canopy
// behind it, its flanks pinched in between the two. Measured with cameras fitted together to nine
// photographs of C54, C55, C1, C37, E13, T4 and T5 (assets/shinkansen-700/SOURCES.md): corners seen in
// two to seven of them agree within about 3 cm. d metres run back from the tip, y up from the rail, z out
// from the centre line, in the real sizes: the 3.38 m width is narrowed to the gauge by KZ.
//
// The surface is a chart (noseChart.ts), u round the section: 0 the crown, 1 the edge of the flat hood
// and of the cab's roof, 2 the cab's wall, 3 the hollow beside it, 4 the bill's shoulder, 5 its widest
// height, 6 the foot of the white, 7 the skirt's edge, 8 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { cross, curve, dot, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The cars' section behind the nose: the kit's body down to the foot of the white (B, A), the slanting skirts under it the model's own (HEM, shinkansen700Car.ts). */
export const BODY = { W: 1.625, Y: 1.35, S: 2.95, C: 3.65, lean: 0.97, B: 0.92, A: 0.93, wa: 0.978, wl: 0.977, roofPower: 2.35, arc: 8 } as const;
/** The real width narrowed to the gauge. */
export const KZ = 0.9615;
/** The skirt's section [y, half width] from its top to its edge, 0.29 m over the rail. */
export const HEM: readonly Pt[] = [[0.92, 1.65 * KZ], [0.6, 1.53 * KZ], [0.29, 1.32 * KZ]];
/** The skirt's half width at a height. */
export const hemAt = (y: number): number => edgeAt([HEM[2]!, HEM[1]!, HEM[0]!], y);
/** Where the nose ends, ahead of the crew's handrails. Its crown reaches the roof's height just behind. */
export const JOIN = 7.3;
export const CROWN: Pt[] = [[0, 3.6], [0.35, 3.635], [0.8, BODY.C]];
/** The leading bogie's centre, the box over it (d) and the edge of the cover hanging over it. */
export const NOSE_BOGIE = 6.1;
export const BOX0 = 4.15;
export const COVER_Y = 0.41;

const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The centre line from the tip over the bill, the hood and the windscreen to the roof (the side view of C54). */
const TOP = smooth([[0, 0.7], [0.01, 0.76], [0.03, 0.805], [0.07, 0.86], [0.13, 0.915], [0.2, 0.965], [0.34, 1.05], [0.52, 1.165], [0.74, 1.28], [1.03, 1.405], [1.45, 1.575], [2.03, 1.79], [2.55, 1.97], [3.0, 2.115], [3.4, 2.285], [3.76, 2.46], [4.01, 2.605], [4.28, 2.755], [4.71, 2.935], [5.15, 3.09], [5.62, 3.28], [6.09, 3.41], [6.7, 3.52], [JOIN, 3.6]]);
/** The underside at the tip; the half width round it and the height it is widest at. */
const BOTTOM = smooth([[0, 0.66], [0.01, 0.635], [0.03, 0.61], [0.07, 0.57], [0.13, 0.515], [0.2, 0.46], [0.34, 0.385], [0.52, 0.33], [0.74, 0.3], [1.03, 0.282], [1.5, 0.275]]);
const HALF = smooth([[0, 0], [0.01, 0.2], [0.03, 0.34], [0.07, 0.5], [0.13, 0.64], [0.2, 0.75], [0.34, 0.9], [0.52, 1.02], [0.74, 1.13], [1.03, 1.25], [1.45, 1.38]]);
const EDGE = smooth([[0, 0.68], [0.07, 0.7], [0.2, 0.75], [0.45, 0.83], [0.74, 0.9], [1.03, 0.96], [1.45, 1.02]]);

/** A control line behind the round tip: d, height, half width. */
type Row = readonly [number, number, number];
const track = (t: readonly Row[]): readonly [At, At] => [smooth(t.map((p): Pt => [p[0], p[1]])), smooth(t.map((p): Pt => [p[0], p[2]]))];
/** The control lines u = 1 ... 8. */
const LINES: ReadonlyArray<readonly [At, At]> = [
  track([[1, 1.33, 0.68], [1.5, 1.545, 0.74], [2, 1.74, 0.78], [3, 2.08, 0.81], [3.5, 2.29, 0.8], [4, 2.51, 0.78], [4.5, 2.76, 0.76], [5, 2.95, 0.76], [5.5, 3.11, 0.8], [6, 3.23, 0.87], [6.6, 3.36, 0.97]]),
  track([[1, 1.25, 0.95], [1.5, 1.45, 1.03], [2, 1.62, 1.05], [3, 1.91, 1.04], [4, 2.25, 1.0], [5, 2.62, 1.03], [6, 2.84, 1.17], [6.6, 2.92, 1.35]]),
  track([[1, 1.17, 1.1], [1.5, 1.36, 1.22], [2, 1.5, 1.28], [3, 1.76, 1.28], [4, 1.95, 1.21], [5, 2.12, 1.22], [5.5, 2.2, 1.32], [6, 2.28, 1.45], [6.6, 2.36, 1.58]]),
  track([[1, 1.08, 1.2], [1.5, 1.23, 1.35], [2, 1.35, 1.46], [3, 1.54, 1.585], [4, 1.68, 1.59], [5, 1.78, 1.59], [6, 1.85, 1.64], [6.6, 1.88, 1.66]]),
  track([[1, 0.95, 1.24], [1.5, 1.02, 1.4], [2, 1.08, 1.52], [3, 1.17, 1.66], [4, 1.22, 1.69], [5, 1.25, 1.69], [6, 1.31, 1.69]]),
  track([[1, 0.82, 1.21], [1.5, 0.862, 1.35], [2, 0.885, 1.455], [3, 0.915, 1.56], [4, 0.925, 1.607], [5, 0.925, 1.635], [6, 0.922, 1.65]]),
  track([[1, 0.34, 0.8], [1.5, 0.3, 1.03], [2, 0.28, 1.16], [3, 0.28, 1.28], [4, 0.285, 1.316], [4.15, 0.285, 1.32], [4.55, COVER_Y, 1.38], [6, COVER_Y, 1.39]]),
  track([[1, 0.284, 0], [1.5, 0.275, 0], [2, 0.272, 0], [3, 0.276, 0], [4.15, 0.285, 0], [4.55, COVER_Y, 0], [6, COVER_Y, 0]]),
];
/** The share of the quarter turn round the blunt tip at u, over its widest height and under it. */
const TURN: readonly Pt[] = [[0, 0], [1, 0.3], [2, 0.52], [3, 0.68], [4, 0.84], [5, 1]];
const TURN_LOW: readonly Pt[] = [[5, 0], [6, 0.07], [7, 0.62], [8, 1]];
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
  const ring: Pt[] = [[S, W * lean], [2.4, side(2.4)], [1.88, side(1.88)], [Y, W], [HEM[0]![0], HEM[0]![1]], [HEM[1]![0], HEM[1]![1]], [COVER_Y, hemAt(COVER_Y)], [COVER_Y, 0]];
  const us = [2, 3, 4, 5, 6, 6.6, 7, 8];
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
  const kBody = smoothstep(5.75, JOIN, d), body = kBody > 0 ? bodySection(u, d) : null;
  if (kBody >= 1) return body!;
  let p: Pt = [0, 0];
  const kTip = 1 - smoothstep(0.7, 1.5, d);
  if (kTip < 1) {
    // a smooth curve round the section through the control lines, its last piece flat
    const i = Math.min(7, Math.floor(u)), t = u - i, [a, b, c, e] = [control(i - 1, d), control(i, d), control(i + 1, d), control(i + 2, d)];
    const at = (j: 0 | 1): number => {
      if (i === 7) return b[j] + (c[j] - b[j]) * t;
      const soft = i >= 2 && i <= 4;
      const [m0, m1] = [i === 0 && j === 1 ? c[1] : slope(a[j], b[j], c[j], soft), i === 6 ? c[j] - b[j] : slope(b[j], c[j], e[j], i >= 1 && i <= 3)], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m1;
    };
    p = [at(0), at(1)];
  }
  if (kTip > 0) {
    // the blunt round tip: a flat oval seen from ahead
    const a = ((u <= 5 ? edgeAt(TURN, u) : edgeAt(TURN_LOW, u)) * Math.PI) / 2, w = HALF(d) * KZ, y = EDGE(d), q = 0.74;
    const s: Pt = u <= 5 ? [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * Math.sin(a) ** q] : [y - (y - BOTTOM(d)) * Math.sin(a) ** q, w * Math.max(0, Math.cos(a)) ** q];
    p = [p[0] * (1 - kTip) + s[0] * kTip, p[1] * (1 - kTip) + s[1] * kTip];
  }
  return body ? [p[0] + (body[0] - p[0]) * kBody, p[1] + (body[1] - p[1]) * kBody] : p;
}

const ROWS: readonly number[] = [0, 0.01, 0.03, 0.07, 0.13, 0.22, 0.34, 0.5, 0.7, 0.95, 1.25, 1.6, 2, 2.5, 3, 3.5, 3.85, 4.15, 4.55, 4.85, 5.15, 5.45, 5.7, 5.95, 6.2, 6.45, 6.7, 6.9, 7.1, JOIN];
const COLS: readonly number[] = [0, 0.33, 0.67, 0.84, 1, 1.25, 1.5, 1.67, 1.83, 2, 2.33, 2.67, 3, 3.25, 3.5, 3.75, 4, 4.33, 4.67, 5, 5.5, 6, 6.5, 7, 8];
export const CHART = new NoseChart({ section, uMax: 8, rows: ROWS, cols: COLS, core: (d) => section(5, d)[0] });

// ---------------------------------------------------------------------------
// the paint's outlines, places on this surface under the photographs' pixels

/** The windscreen and its side panes in one frame, from the middle of its foot out [z, d], back along the lower edge and round the rear corner [y, d], forward along the top to the middle [z, d]. */
const FRAME_FOOT: readonly Pt[] = [[0, 4.05], [0.2, 4.055], [0.42, 4.08], [0.62, 4.13]];
const FRAME_SIDE: readonly Pt[] = [[2.615, 4.27], [2.622, 4.5], [2.65, 4.73], [2.69, 4.97], [2.75, 5.28], [2.83, 5.62], [2.9, 5.86], [2.98, 5.95], [3.08, 5.965], [3.17, 5.95]];
const FRAME_TOP: readonly Pt[] = [[0.8, 5.92], [0.73, 5.87], [0.69, 5.73], [0.655, 5.54], [0.62, 5.36], [0.5, 5.29], [0.25, 5.245], [0, 5.225]];
/** The centre glass's side and the side pane's front edge, along both sides of the upright pillar [z, d]. */
const PILLAR_IN: readonly Pt[] = [[0.665, 4.24], [0.655, 4.7], [0.61, 5.1], [0.58, 5.28]];
const PILLAR_OUT: readonly Pt[] = [[0.755, 4.29], [0.737, 4.69], [0.685, 5.15], [0.645, 5.5]];
/** A lamp housing's four corners [z, d]: inner foot, inner top, outer top, outer foot. */
const LAMP: readonly Pt[] = [[0.13, 2.98], [0.135, 3.4], [0.77, 3.56], [0.7, 3.15]];
/** The two headlights in it, and the upright red tail lamp inside them [z, d]. */
const HEADLIGHTS: readonly Pt[] = [[0.305, 3.235], [0.51, 3.28]];
/** The 923's black glazed camera hatch on the bill [z, d], and the red lamps behind its glass. */
const CAMERA: readonly Pt[] = [[0.385, 1.985], [0.43, 2.03], [0.395, 2.72], [0.355, 2.76]];
/** The bands' ends on the nose [d, y]: the thick one's point high up, the thin one's cut slanting under it. */
interface Ends { thick: readonly Pt[]; thin: readonly Pt[] }
export const BANDS = { thin: [1.51, 1.59], thick: [1.695, 2.005] } as const;

/** What differs between the white trains and the 923: the set's number, the joints round the coupler cover (d), the camera hatch, the bands' ends. */
export interface NoseKind { mark: string; seams: readonly number[]; camera: boolean; ends: Ends }
export const NOSE_700: NoseKind = { mark: "C55", seams: [0.88], camera: false, ends: { thick: [[5.41, 1.93], [6.44, BANDS.thick[0]]], thin: [[6.93, BANDS.thin[1]], [7.22, BANDS.thin[0]]] } };
export const NOSE_923: NoseKind = { mark: "T4", seams: [0.43, 1.47], camera: true, ends: { thick: [[5.21, 1.925], [6.29, BANDS.thick[0]]], thin: [[6.77, BANDS.thin[1]], [7.17, BANDS.thin[0]]] } };

const HOLE = "hole";
/** A place on the hood given by its half width or, on the sides, by its height. */
const over = (z: number, d: number): Pt => [z === 0 ? 0 : CHART.uAtZ(d, z * KZ), d];
const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]);
const disc = (z: number, d: number, r: number, stretch: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * 2 * Math.PI; return over(z + r * Math.sin(a), d + r * stretch * Math.cos(a)); });
/** A closed outline moved out by w metres (in with w below 0); at these heights the chart's u spans about a metre. */
const grown = (ring: readonly Pt[], w: number): Pt[] => ring.map((p, i): Pt => {
  const [a, b] = [ring[(i + ring.length - 1) % ring.length]!, ring[(i + 1) % ring.length]!], [du, dd] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(du, dd) || 1;
  return [Math.max(0, p[0] + (dd / l) * w), p[1] - (du / l) * w];
});

/** The nose's paint, the first field over the later ones; the body's colour is the skin's own. */
function fieldsOf(k: NoseKind): PaintField[] {
  const frame = [...curve(FRAME_FOOT).map(([z, d]) => over(z, d)), ...curve(FRAME_SIDE).map(([y, d]) => CHART.ofSide([d, y])), ...curve(FRAME_TOP).map(([z, d]) => over(z, d))];
  // the frame in two parts: round the centre glass, and round the side pane sweeping up and back from it
  const middle = curve(FRAME_FOOT).map(([z, d]) => over(z, d)), topIn = curve(FRAME_TOP.slice(4)).map(([z, d]) => over(z, d)), around = [over(0.62, 4.13), ...curve(FRAME_SIDE).map(([y, d]) => CHART.ofSide([d, y])), ...FRAME_TOP.slice(0, 5).map(([z, d]) => over(z, d))];
  const inOf = (t: readonly Pt[]): Pt[] => t.map(([z, d]) => over(z, d));
  // the centre glass 4 cm inside the frame's foot and 3 cm under its top
  const foot = FRAME_FOOT.map(([z, d]): Pt => over(Math.min(z, 0.62), d + 0.05)), top = ([[0.5, 5.275], [0.25, 5.23], [0, 5.21]] as Pt[]).map(([z, d]) => over(z, d));
  const screen = [...foot, ...inOf(PILLAR_IN), ...top];
  // the side pane: behind the pillar, 5 cm inside the frame
  const rim = grown(frame, -0.036).filter((p) => p[1] > 4.3 && p[0] > CHART.uAtZ(p[1], (p[1] < 5.5 ? edgeAt(PILLAR_OUT.map(([z, d]): Pt => [d, z]), p[1]) : 0.6) * KZ) + 0.02);
  const pane = [...inOf(PILLAR_OUT), ...[...rim].reverse()];
  const seam = (y: number, d0: number, d1: number): Pt[] => CHART.side([[d0, y], [d1, y]]);
  const level = (d0: number, d1: number, y0: number, y1: number): Pt[][] => strip(seam(y1, d0, d1), seam(y0, d0, d1));
  /** An upright or slanting joint on the skirt. */
  const joint = (d0: number, y0: number, d1: number, y1: number, w = 0.013): Pt[][] => [[CHART.ofSide([d0, y0]), CHART.ofSide([d0 + w, y0]), CHART.ofSide([d1 + w, y1]), CHART.ofSide([d1, y1])]];
  const box = (d0: number, d1: number, y0: number, y1: number): Pt[][] => [...level(d0, d1, y0, y0 + 0.01), ...level(d0, d1, y1 - 0.01, y1), ...joint(d0, y0, d0, y1, 0.01), ...joint(d1 - 0.01, y0, d1 - 0.01, y1, 0.01)];
  const lamp = inOf(LAMP), core = over(0.42, 3.26);
  // the white's lower edge: round the front just under the tip, then along the control line
  const grey = [[8, 0.012] as Pt, ...CHART.side([[0.03, 0.655], [0.1, 0.675], [0.25, 0.715], [0.45, 0.76], [0.7, 0.795], [1, 0.82]]), ...ROWS.filter((d) => d > 1.01).map((d): Pt => [6, d])];
  const [a, b] = k.ends.thick as [Pt, Pt], [c, e] = k.ends.thin as [Pt, Pt], back = JOIN;
  const camera = inOf(CAMERA);
  return [
    // the leading bogie's box is open below
    { mat: HOLE, parts: [[[7, BOX0], [8, BOX0], [8, JOIN], [7, JOIN]]] },
    { mat: "lampHead", parts: HEADLIGHTS.map(([z, d]) => disc(z, d, 0.082, 1.95)) },
    { mat: "lampTail", parts: k.camera ? [[over(0.25, 2.26), over(0.35, 2.26), over(0.345, 2.5), over(0.25, 2.5)]] : [[over(0.16, 3.07), over(0.2, 3.07), over(0.2, 3.35), over(0.16, 3.35)]] },
    { mat: "lampPane", parts: fan(core, grown(lamp, -0.018)) },
    { mat: "lampRim", parts: fan(core, lamp) },
    ...(k.camera ? [{ mat: "s700Glass", parts: [[[0, 1.985] as Pt, ...camera, [0, 2.76] as Pt]] }] : []),
    { mat: "s700Glass", parts: [...fan([0, 4.7], screen), ...fan(CHART.ofSide([5.3, 2.95]), pane)] },
    { mat: "screenRim", parts: [...fan([0, 4.7], [...middle, over(0.62, 5.36), ...topIn]), ...fan(CHART.ofSide([5.3, 2.95]), around)] },
    { mat: "seam", parts: k.seams.map((d): Pt[] => [[0, d], [6, d], [6, d + 0.013], [0, d + 0.013]]) },
    // the bands
    { mat: "blue", parts: [...strip(CHART.side([a, [6.6, BANDS.thick[1] - 0.04], [back, BANDS.thick[1]]]), CHART.side([a, b, [back, BANDS.thick[0]]])), ...strip(CHART.side([c, [back, BANDS.thin[1]]]), CHART.side([c, e, [back, BANDS.thin[0]]]))] },
    // the skirt: the joint of the nose's own skirt with the covers over the bogie, their panels, bolts and hatches
    { mat: "slot", parts: [...level(4.02, JOIN, 0.905, 0.922), ...level(5.98, 6.22, 1.0, 1.055)] },
    { mat: "panelSeam", parts: [...k.seams.map((d): Pt[] => [[6, d], [8, d], [8, d + 0.013], [6, d + 0.013]]), ...joint(4.036, 0.29, 4.018, 0.905), ...joint(5.73, COVER_Y, 5.7, 0.905), ...joint(6.98, COVER_Y, 6.95, 0.905), ...box(4.6, 5.14, 0.45, 0.735)] },
    ...(k.camera ? [{ mat: "slot", parts: [disc6(2.12, 0.6), disc6(2.25, 0.6)] }, { mat: "panelSeam", parts: [...box(2.04, 2.33, 0.48, 0.74), ...box(2.8, 3.86, 0.325, 0.4)] }]
      : [{ mat: "sign", parts: level(3.47, 3.66, 0.6, 0.655) }, { mat: "slot", parts: [...level(3.47, 3.54, 0.49, 0.53), ...level(3.59, 3.66, 0.49, 0.53)] }, { mat: "panelSeam", parts: box(3.44, 3.69, 0.475, 0.735) }]),
    { mat: "bolt", parts: Array.from({ length: 10 }, (_, i) => { const d = 4.12 + i * 0.33; return level(d, d + 0.022, 0.86, 0.882); }).flat() },
    { mat: "cover", parts: [[[6, 4.027], [8, 4.04], [8, JOIN], [6, JOIN]]] },
    { mat: "skirtG", parts: [...strip(grey, [[8, 0.012], [8, JOIN]])] },
  ];
}
/** A small round lamp in the 923's skirt. */
const disc6 = (d: number, y: number): Pt[] => Array.from({ length: 8 }, (_, i): Pt => { const a = (i / 8) * 2 * Math.PI; return CHART.ofSide([d + 0.03 * Math.cos(a), y + 0.03 * Math.sin(a)]); });

// ---------------------------------------------------------------------------
// under and on the skin

/** The box over the leading bogie inside the covers: walls, ceiling and front; the car's own box goes on behind it. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.035, top = 0.9, ys = [top, 0.62], ds = [BOX0, ...ROWS.filter((d) => d > BOX0 + 1e-6)];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const foot = (d: number): Pt => section(7, d);
  const ring = (d: number): Pt[] => [...ys.map((y): Pt => [y, CHART.point(CHART.ofSide([d, y])[0], d)[2] - T]), foot(d)];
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

/** The rounded grey housing standing off each side over a bogie's centre, `at` the place of [d, y] on side s so far off the paint, `mat` its paint. */
export function sidePod(m: MeshBuilder, d: number, at: (d: number, y: number, s: number, proud: number) => Vec3, mat = "pod"): void {
  const ring = (k: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => { const a = ((i + 0.5) / 12) * 2 * Math.PI, c = Math.cos(a); return [d + Math.sign(c) * (0.185 + Math.abs(c) * 0.085 * k), 0.932 + Math.sin(a) * 0.078 * k]; });
  m.scope("side pods", () => {
    for (const s of [1, -1]) {
      const rows = ([[1, -0.03], [1, 0.025], [0.72, 0.048]] as const).map(([k, p]) => ring(k).map((q) => at(q[0], q[1], s, p)));
      const mid = at(d, 0.932, s, 0.0), put = (t: Vec3[]): void => {
        const n = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)), c: Vec3 = [(t[0]![0] + t[1]![0] + t[2]![0]) / 3, (t[0]![1] + t[1]![1] + t[2]![1]) / 3, (t[0]![2] + t[1]![2] + t[2]![2]) / 3];
        const w = dot(n, sub(c, mid)) < 0 ? -1 : 1;
        m.facets(mat, t, [n[0] * w, n[1] * w, n[2] * w]);
      };
      for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const j = (i + 1) % 12, [a, b, c, e] = [rows[r]![i]!, rows[r]![j]!, rows[r + 1]![j]!, rows[r + 1]![i]!]; put([a, b, c]); put([a, c, e]); }
      const last = rows[2]!;
      for (let i = 1; i < 11; i++) put([last[0]!, last[i]!, last[i + 1]!]);
    }
  });
}

function details(m: MeshBuilder, X: At, kind: NoseKind): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z) * KZ), d, z < 0 ? -1 : 1, proud);
  sidePod(m, NOSE_BOGIE, (d, y, s, proud) => CHART.off(X, CHART.ofSide([d, y])[0], d, s, proud));
  // the one wiper, its foot at the left of the screen's sill (the driver's right-hand side seen from ahead)
  m.scope("wiper", () => {
    m.rod("wiperArm", onTop(-0.36, 4.02, -0.01), onTop(-0.36, 4.02, 0.055), 0.035, 8);
    m.rod("wiperArm", onTop(-0.36, 4.02, 0.045), onTop(-0.3, 4.03, 0.05), 0.026, 6);
    const arm: Pt[] = [[-0.36, 4.03], [-0.385, 4.25], [-0.42, 4.55]], blade: Pt[] = [[-0.405, 4.2], [-0.42, 4.42], [-0.44, 4.66], [-0.45, 4.88]];
    for (const [run, h, r] of [[arm, 0.045, 0.012], [blade, 0.02, 0.013]] as const) for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], h), onTop(run[i + 1]![0], run[i + 1]![1], h), r, 5);
  });
  // two small grab handles over the screen
  m.scope("grab handles", () => {
    for (const z of [0.46, -0.46]) {
      const pts = [onTop(z, 5.36, -0.005), onTop(z, 5.37, 0.05), onTop(z, 5.5, 0.05), onTop(z, 5.51, -0.005)];
      for (let i = 0; i < 3; i++) m.rod("handle", pts[i]!, pts[i + 1]!, 0.011, 5);
    }
  });
  // the set's number inside the screen's upper corner, on the left seen from ahead
  m.scope("set number", () => {
    const pts = strokeText(kind.mark, 0, 0, 0.115, 0.072, 0.024, false, 0.016);
    m.facets("mark", pts.map(([u, v]): Vec3 => onTop(0.55 - u, 5.02 + v, 0.006)), [e, 0.6, 0]);
  });
}

/** A strip in the car's paint close behind the skin, across the joint of nose and body, so that no light shows through the hairline. */
function lap(m: MeshBuilder, X: At): void {
  const us = [0, 0.33, 0.67, 1, 1.25, 1.5, 1.67, 1.83, 2, 3, 4, 5, 6];
  const at = (u: number, d: number, s: number): Vec3 => { const [y, z] = bodySection(u, d); return [X(d), y - (u < 2 ? 0.0015 : 0), s * Math.max(0, z - 0.0015)]; };
  m.scope("lap", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < us.length; i++) {
      const [u0, u1] = [us[i]!, us[i + 1]!], [a, b, c, d] = [at(u0, JOIN - 0.03, s), at(u0, JOIN + 0.03, s), at(u1, JOIN + 0.03, s), at(u1, JOIN - 0.03, s)];
      m.facets("body", [a, b, c, a, c, d], u0 < 2 ? [0, 1, s * 0.6] : [0, 0, s]);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function draw700Nose(m: MeshBuilder, X: At, kind: NoseKind): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(kind), "body", HOLE));
    lap(m, X);
    bay(m, X);
    details(m, X, kind);
  });
}
