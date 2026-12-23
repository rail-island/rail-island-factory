// The nose of the Talgo Avril, Renfe class 106, from its tip to the joint behind the first louvre
// (docs/models/spain-trains.md). Measured with cameras fitted together to five photographs of units 02,
// 51, 64 and the delivered white set (assets/renfe-s106/SOURCES.md), about 2 px of error over 45 points;
// the lamp, the windscreen, the hood's edges and the seams, each followed in two or three of them on this
// surface, agree within 3 cm. d metres run back from the tip, y up from the rail, z out from the centre
// line; z tables hold the real 3.2 m width, narrowed to the gauge by K.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the shoulder, 2 the
// widest height, 3 the skirt's edge, 4 the centre line below. The livery's paint is cut into its skin.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side as sideZ } from "./vehicleParts.ts";
import { renfeLetters } from "./esRenfeMark.ts";
import { between, cross, curve, dot, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** A line [u, v] as a band w wide, its corners mitred: loose triangles. */
export function stroke(p: readonly Pt[], w: number, closed = false): Pt[] {
  const n = p.length, out: Pt[] = [];
  const off = (i: number): Pt => {
    const b = p[i]!, a = closed ? p[(i + n - 1) % n]! : p[Math.max(0, i - 1)]!, c = closed ? p[(i + 1) % n]! : p[Math.min(n - 1, i + 1)]!;
    const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l1 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, e0: Pt = [(b[0] - a[0]) / l0, (b[1] - a[1]) / l0], e1: Pt = [(c[0] - b[0]) / l1, (c[1] - b[1]) / l1];
    const t: Pt = [e0[0] + e1[0], e0[1] + e1[1]], l = Math.hypot(t[0], t[1]) || 1, k = !closed && (i === 0 || i === n - 1) ? 1 : 1 / Math.max(0.5, l / 2);
    return [((-t[1] / l) * w * k) / 2, ((t[0] / l) * w * k) / 2];
  };
  for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
    const j = (i + 1) % n, a = p[i]!, b = p[j]!, q = off(i), r = off(j);
    out.push([a[0] - q[0], a[1] - q[1]], [b[0] - r[0], b[1] - r[1]], [b[0] + r[0], b[1] + r[1]], [a[0] - q[0], a[1] - q[1]], [b[0] + r[0], b[1] + r[1]], [a[0] + q[0], a[1] + q[1]]);
  }
  return out;
}

/** The power car's section behind the nose (the kit's sliceBody): half width, belly, shoulder, crown, the side's lean, the skirt's foot and top, their widths over W. */
export const BODY = { W: 1.51, Y: 1.2, S: 3.45, C: 4.1, lean: 0.925, B: 0.48, A: 1.0, wa: 0.988, wl: 0.94, roofPower: 2.3, arc: 8 } as const;
/** Where the nose ends: behind the cab's door and the first louvre. */
export const JOIN = 8.35;
/** The leading bogie's centre. */
export const NOSE_BOGIE = 5.45;
/** The real 1.6 m half width narrowed into the gauge. */
export const K = BODY.W / 1.6;

const TIP = 0.83;
/** The centre line over and under the tip, and the half width. */
const TOP = smooth([[0, TIP], [0.006, 0.9], [0.02, 0.98], [0.06, 1.12], [0.14, 1.32], [0.29, 1.53], [0.52, 1.69], [0.8, 1.915], [1.19, 2.215], [1.48, 2.41], [1.75, 2.61], [2.17, 2.85], [2.56, 3.06], [3, 3.28], [3.5, 3.52], [3.93, 3.72], [4.3, 3.85], [4.9, 3.98], [6, 4.09], [7, BODY.C], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, TIP], [0.006, 0.79], [0.02, 0.75], [0.06, 0.69], [0.17, 0.59], [0.35, 0.53], [0.6, 0.49], [1.5, 0.47], [3, BODY.B], [JOIN, BODY.B]]);
const HALF = smooth([[0, 0], [0.006, 0.22], [0.02, 0.38], [0.06, 0.55], [0.12, 0.68], [0.2, 0.79], [0.35, 0.92], [0.52, 1.03], [0.92, 1.24], [1.28, 1.34], [1.65, 1.415], [1.92, 1.46], [2.5, 1.52], [3.1, 1.555], [4.2, 1.59], [5.5, 1.6], [JOIN, 1.6]]);
/** The widest height, and the shoulder where the hood's arch starts. */
const WAIST = smooth([[0, TIP], [0.2, 0.9], [0.52, 0.98], [1.65, 1.08], [3, BODY.Y], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.1, 0.95], [0.3, 1.1], [0.52, 1.2], [0.98, 1.42], [1.65, 2.0], [1.92, 2.15], [3, 2.7], [4, 3.15], [5, 3.35], [6, 3.43], [7, BODY.S], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder and below the waist; the shoulder's half width over the waist's. */
const CREST: readonly Pt[] = [[0, 2.4], [0.5, 2.1], [1.6, 2], [3, 2.1], [5, 2.3], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[0, 2.4], [0.6, 2.5], [2, 3.2], [JOIN, 5]];
const LEAN: readonly Pt[] = [[0, 1], [0.5, 0.97], [1.65, 0.94], [3, 0.93], [JOIN, BODY.lean]];
/** Below the waist: the share of the quarter turn at u, and the body's own section there. */
const TURN: readonly Pt[] = [[2, 0], [2.4, 0.3], [2.7, 0.55], [3, 0.8], [4, 1]];
const FOOT_Y: readonly Pt[] = [[2, BODY.Y], [2.4, BODY.A], [2.7, 0.74], [3, BODY.B], [4, BODY.B]];
const FOOT_Z: readonly Pt[] = [[2, 1], [2.4, BODY.wa], [2.7, (BODY.wa + BODY.wl) / 2], [3, BODY.wl], [4, 0]];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d) * K, lean = edgeAt(LEAN, d), q = 2 / edgeAt(CREST, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = SHOULDER(d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d), t = u - 1; return [y + (WAIST(d) - y) * t, w * (lean + (1 - lean) * t)]; }
  const a = (edgeAt(TURN, u) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), y = WAIST(d);
  const p: Pt = [y - (y - BOTTOM(d)) * Math.sin(a) ** n, w * Math.max(0, Math.cos(a)) ** n];
  const t = Math.max(0, Math.min(1, (d - 1) / 1.9)), k = t * t * (3 - 2 * t);
  return [p[0] + (edgeAt(FOOT_Y, u) - p[0]) * k, p[1] + (edgeAt(FOOT_Z, u) * w - p[1]) * k];
}
const ROWS: readonly number[] = [0, 0.006, 0.02, 0.05, 0.1, 0.17, 0.27, 0.4, 0.55, 0.75, 1, 1.3, 1.65, 2.05, 2.5, 3, 3.5, 4.1, 4.7, 5.35, 6.05, 6.9, 7.75, JOIN];
const COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.2, 2.4, 2.7, 3, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

/** A leading bogie's bay in the skirt, d from the bogie's centre: its top edge [ahead, behind], its raked lower edge, the top's height. */
const BAY = { top: [-1.82, 2.28], low: [-2.4, 2.15], y: 0.99 } as const;

// ---------------------------------------------------------------------------
// outlines. [z, d] on the hood seen from above, [d, y] on the sides, [z, y] on the front

/** The black hood's lower edge from the middle of the front, past the lamp, up to the roof's edge over the door. */
const HOOD: readonly Pt[] = [[0, 0.715], [0.25, 0.73], [0.45, 0.785], [0.6, 0.885], [0.745, 1.05], [0.87, 1.31], [0.965, 1.44], [1.09, 1.72], [1.155, 2.0], [1.22, 2.37]];
const HOOD_SIDE: readonly Pt[] = [[2.37, 2.69], [2.93, 2.95], [3.54, 3.23], [3.97, 3.39], [4.5, 3.545], [5.2, 3.66], [6.1, 3.73], [JOIN, 3.735]];
/** The blue-grey band's upper edge, starting in a point over the lamp, and where the black ends on the roof. */
const BAND: readonly Pt[] = [[0.87, 1.31], [0.91, 1.42], [1.02, 1.72], [1.075, 2.0], [1.12, 2.5], [1.15, 2.87], [1.2, 3.75], [1.195, 4.8], [1.13, 5.7], [1.115, 6.45]];
/** The seam behind the coupler cover's two halves: [z, d] over its top, [y, d] down the side to the skirt. */
const COVER: readonly Pt[] = [[0, 0.542], [0.34, 0.562], [0.58, 0.58]];
const COVER_SIDE: readonly Pt[] = [[1.58, 0.582], [1.46, 0.562], [1.32, 0.535], [1.03, 0.52], [0.8, 0.53], [0.66, 0.565], [0.55, 0.62]];
/** The headlamp [z, d]: its black rim from the front tip along the lower edge, the round rear, back along the hood; the clear lens inside. */
const LAMP_LOW: readonly Pt[] = [[0.715, 0.67], [0.97, 0.71], [1.17, 1.05], [1.225, 1.2], [1.225, 1.32], [1.16, 1.47], [1.12, 1.52]];
const LAMP_TOP: readonly Pt[] = [[0.715, 0.67], [0.765, 0.94], [0.77, 1.08], [0.91, 1.28], [1.03, 1.49], [1.12, 1.52]];
const LENS_LOW: readonly Pt[] = [[0.785, 0.71], [0.977, 0.775], [1.15, 1.09], [1.16, 1.2], [1.075, 1.41]];
const LENS_TOP: readonly Pt[] = [[0.785, 0.71], [0.845, 1.115], [0.93, 1.29], [1.025, 1.425], [1.075, 1.41]];
/** The windscreen's glass [z, d] and the black glazing round it, down to the hood's seam. */
const SCREEN: readonly Pt[] = [[0, 2.21], [0.45, 2.24], [0.62, 2.29], [0.68, 2.44], [0.685, 3], [0.655, 3.42], [0.61, 3.68], [0.5, 3.76], [0.3, 3.77], [0, 3.77]];
const GLAZING: readonly Pt[] = [[0, 2.09], [0.6, 2.09], [0.78, 2.13], [0.85, 2.28], [0.87, 2.7], [0.86, 3.3], [0.8, 3.75], [0.66, 3.93], [0.4, 3.96], [0, 3.96]];
/** The seam across the hood under the windscreen, then round the shoulder and down behind the bolted strip. */
const HOOD_SEAM: readonly Pt[] = [[0, 1.92], [0.45, 1.93], [0.81, 1.945], [1.06, 1.98], [1.28, 2.02]];
const SEAM_DOWN: readonly Pt[] = [[2.42, 2.02], [2.23, 2.04], [1.83, 2.035], [1.45, 2.02], [0.87, 2.04], [0.55, 2.13]];
/** Seams on the side: the width, then the line [d, y]. */
const SEAMS: ReadonlyArray<{ w: number; line: readonly Pt[] }> = [
  { w: 0.012, line: [[1.9, 2.3], [1.66, 2.21], [1.62, 2.07], [1.64, 1.9], [1.65, 1.44], [1.7, 0.86]] },
  { w: 0.012, line: [[1.62, 1.9], [0.95, 1.54], [0.9, 1.08], [1.66, 1.065]] },
  { w: 0.014, line: [[6.02, 1.46], [6.08, 2.3], [6.15, 3.2], [6.18, 3.45], [6.21, 3.71]] },
  { w: 0.01, line: [[2.06, 0.865], [2.72, 0.875], [3.15, 1.01], [3.6, 1.02]] },
];
/** The plum field's upper edge under the turquoise (Avlo). */
const SHADE: readonly Pt[] = [[2.22, 2.6], [2.42, 2.6], [2.61, 2.5], [3.06, 2.24], [3.6, 1.88], [4.17, 1.49], [4.86, 1.0]];
const TURQUOISE_TOP: readonly Pt[] = [[2.74, 2.862], [2.93, 2.87], [3.1, 2.8], [3.41, 2.64], [4.62, 2.1], [5.09, 1.9], [5.59, 1.68], [6.27, 1.46], [7.05, 1.225], [7.74, 1.03]];
const TURQUOISE_LOW: readonly Pt[] = [[2.31, 2.662], [2.51, 2.66], [2.64, 2.61], [2.85, 2.53], [3.33, 2.32], [4.59, 1.74], [5.19, 1.51], [5.62, 1.36], [6.27, 1.14], [6.68, 1.025]];
const WHITE_TOP: readonly Pt[] = [[4.9, 2.325], [5.46, 2.115], [6.29, 1.87], [7.65, 1.46], [JOIN, 1.27], [8.73, 1.18], [9.7, 1.03]];
const WHITE_LOW: readonly Pt[] = [[4.9, 2.315], [5.46, 2.06], [6.29, 1.74], [7.4, 1.35], [JOIN, 1.09], [8.6, 1.03]];
export const ORANGE_TOP: readonly Pt[] = [[4.44, 3.53], [4.65, 3.5], [4.86, 3.42], [5.19, 3.27], [5.54, 3.1], [6.33, 2.75], [7.5, 2.28], [JOIN, 2.0], [9.23, 1.725], [10.4, 1.42], [11.68, 1.19], [12.8, 1.07], [13.6, 1.03]];
export const ORANGE_LOW: readonly Pt[] = [[3.96, 3.386], [4.15, 3.33], [4.39, 3.23], [4.7, 3.09], [5.14, 2.86], [5.51, 2.69], [6.31, 2.36], [7.5, 1.95], [JOIN, 1.68], [8.75, 1.57], [10, 1.25], [11.15, 1.06], [11.4, 1.03]];
export const WHITE: readonly [readonly Pt[], readonly Pt[]] = [WHITE_TOP, WHITE_LOW];

/** The parts of a line [d, y] up to d, ending on it. */
const upTo = (t: readonly Pt[], d: number): Pt[] => (t[t.length - 1]![0] <= d ? [...t] : [...t.filter((p) => p[0] < d - 1e-6), [d, edgeAt(t, d)]]);

/** "AVE" 3.2 m long and 0.77 m high: grey, the V's long right arm in purple. */
export const AVE_GREY: readonly Pt[] = [...stroke([[0.1, 0], [0.72, 0.72], [0.9, 0]], 0.13), ...stroke([[0.42, 0.24], [0.8, 0.24]], 0.1), ...stroke([[1.12, 0.77], [1.42, 0.1]], 0.16), ...stroke([[3.12, 0.71], [2.52, 0.71], [2.28, 0.06], [2.86, 0.06]], 0.13), ...stroke([[2.45, 0.39], [2.92, 0.39]], 0.11)];
export const AVE_PURPLE: readonly Pt[] = [[1.42, -0.2], [1.58, -0.2], [2.12, 0.77], [1.42, -0.2], [2.12, 0.77], [1.84, 0.77]];

/** What a livery paints on the nose: the side, the dark foot, the roof's edge, the name on the bonnet and the unit's number. */
export interface NosePaint { livery: "avlo" | "ave"; side: string; unit: string }

const HOLE = "hole";
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z * K), d]);
const zero = (p: Pt): Pt => [0, p[1]];
/** A place given by its height where the side is steep. */
const beside = (t: readonly Pt[]): Pt[] => t.map(([y, d]): Pt => [CHART.ofSide([d, y])[0], d]);
/** The dark skirt's top edge [d, y] back to the bogie. */
const FOOT: readonly Pt[] = [[0.48, 0.802], [0.72, 0.81], [1.42, 0.825], [2.73, 0.845], [3.12, 0.99], [3.4, 1.0]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(p: NosePaint): PaintField[] {
  const c = NOSE_BOGIE, avlo = p.livery === "avlo";
  const bayTop = CHART.side([[c + BAY.top[0], BAY.y], [c + BAY.top[1], BAY.y]]);
  const share = (q: Pt): number => c + BAY.low[0] + ((q[1] - c - BAY.top[0]) * (BAY.low[1] - BAY.low[0])) / (BAY.top[1] - BAY.top[0]);
  const bayLow = bayTop.map((q): Pt => [3, share(q)]);
  const [rimLow, rimTop, lensLow, lensTop] = [above(LAMP_LOW), above(LAMP_TOP), above(LENS_LOW), above(LENS_TOP)];
  const screen = above(curve(SCREEN)), glazing = above(curve(GLAZING));
  const hood = [...above(curve(HOOD)), ...CHART.side(HOOD_SIDE).slice(1)], band = above(curve(BAND)), end = band[band.length - 1]!;
  const bandLow = hood.slice(hood.findIndex((q) => q[1] >= 1.309));
  const hoodFront = above(curve(HOOD)).filter((q) => q[1] < 1.309);
  // a skewed box on the hood: [z, d] corners from the front left round
  const box = (z0: number, z1: number, d0: number, d1: number): Pt[][] => {
    const row = (d: number, w: number): Pt[] => above([[0, d], [w * 0.5, d], [w, d]]);
    return between(row(d0, z0), row(d1, z1));
  };
  const disc = (z: number, d: number, r: number): Pt[] => above(Array.from({ length: 8 }, (_, i): Pt => { const w = (i / 8) * 2 * Math.PI; return [z + r * Math.sin(w), d + r * 1.25 * Math.cos(w)]; }));
  const cover = curve([...above(COVER), ...beside(COVER_SIDE)]);
  const seam = [...above(HOOD_SEAM), ...beside(SEAM_DOWN)];
  const foot = [...[0, 0.14, 0.27, 0.4, 0.52, 0.63, 0.74, 0.84, 0.93].map((z) => CHART.ofFront(z * K, 0.795)), ...CHART.side(FOOT)];
  const side = (top: readonly Pt[], low: readonly Pt[]): Pt[][] => strip(CHART.side(upTo(top, JOIN)), CHART.side(upTo(low, JOIN)));
  const out: PaintField[] = [
    { mat: HOLE, parts: [...between(bayTop, bayLow), ...between(bayLow, bayLow.map((q): Pt => [4, q[1]]))] },
    // the lamp: a projector, the red cluster and the marker behind one clear lens
    { mat: "lampHead", parts: [disc(1.035, 1.0, 0.055), disc(0.94, 0.88, 0.035)] },
    { mat: "lampRed", parts: [disc(1.078, 1.165, 0.032)] },
    { mat: "lampBed", parts: [disc(1.05, 1.07, 0.105), disc(0.94, 0.88, 0.05)] },
    { mat: "lampLens", parts: between(lensLow, lensTop) },
    { mat: "rim", parts: between(rimLow, rimTop) },
    { mat: "screenGlass", parts: between(screen, screen.map(zero)) },
    { mat: "glazing", parts: between(glazing, glazing.map(zero)) },
    // the lamp window low under the windscreen and the grille ahead of it
    { mat: "lampHead", parts: [disc(0, 1.585, 0.05)] },
    { mat: "lampPane", parts: box(0.165, 0.21, 1.425, 1.7) },
    { mat: "rim", parts: box(0.2, 0.25, 1.395, 1.735) },
    { mat: "hoodSeam", parts: [...line(above([[0, 1.34], [0.2, 1.345], [0.27, 1.4], [0.36, 1.72], [0.31, 1.79], [0, 1.795]]), 0.012, 1.4)] },
    { mat: "hoodSeam", parts: line(above([[0, 0.76], [0.29, 0.765], [0.36, 1.17], [0, 1.175]]), 0.012, 1.4) },
    { mat: "seam", parts: line(cover, 0.02, 1.1) },
    { mat: "seam", parts: line(seam, 0.014, 1.2) },
    // the bolted strip behind the lamp, the shunting socket's panel, the cab's module, the skirt's flap
    { mat: "seam", parts: SEAMS.flatMap(({ w, line: t }) => line(t.flatMap((a, i): Pt[] => {
      if (i + 1 === t.length) return [CHART.ofSide(a)];
      const b = t[i + 1]!;
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
      return Array.from({ length: n }, (_, k): Pt => CHART.ofSide([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]));
    }), w, 1.2)) },
    { mat: "edge", parts: strip(band, bandLow) },
    { mat: "edge", parts: between([[0, end[1]], [0, JOIN]], [[CHART.ofSide([end[1], edgeAt(HOOD_SIDE, end[1])])[0], end[1]], [CHART.ofSide([JOIN - 1e-6, edgeAt(HOOD_SIDE, JOIN)])[0], JOIN]]) },
    { mat: "hood", parts: [...between(hoodFront, hoodFront.map(zero)), ...between(band, band.map(zero)), [[0, hoodFront[hoodFront.length - 1]![1]], hoodFront[hoodFront.length - 1]!, band[0]!, [0, band[0]![1]]]] },
  ];
  if (avlo) out.push(
    { mat: "turquoise", parts: side(TURQUOISE_TOP, TURQUOISE_LOW) },
    { mat: "orange", parts: side(ORANGE_TOP, ORANGE_LOW) },
    { mat: "white", parts: side(WHITE_TOP, WHITE_LOW) },
  );
  else {
    // the grey line over the belly, bent down ahead of the bogie
    const grey: Pt[] = [[3.3, 1.0], [3.42, 1.1], [4.5, 1.1], [JOIN, 1.1]], low: Pt[] = [[3.3, 0.985], [3.62, 1.02], [4.5, 1.02], [JOIN, 1.02]];
    out.push({ mat: "aveGrey", parts: strip(CHART.side(grey), CHART.side(low)) }, { mat: "purple", parts: [([[3.17, 0.72], [3.3, 0.66], [3.64, 0.985], [3.42, 0.985]] as const).map((q): Pt => CHART.ofSide([q[0], q[1]]))] }, { mat: "purple", parts: between(CHART.side([[7.74, 1.0], [JOIN, 1.0]]), CHART.side([[7.74, 0.87], [JOIN, 0.87]])) });
  }
  // the dark skirt runs on behind the bogie
  out.push({ mat: "dark", parts: between(foot, foot.map((q): Pt => [4, q[1]])) }, { mat: "dark", parts: between(CHART.side([[7.55, 0.86], [JOIN, 0.86]]), [[4, 7.55], [4, JOIN]]) });
  if (avlo) { const shade = CHART.side(SHADE); out.push({ mat: "plum", parts: [...between(shade, shade.map((q): Pt => [3, q[1]])), [[0, 0], [4, 0], [4, 2.22], [0, 2.22]]] }); }
  return out;
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The leading bogie's bay: its raked end walls, its ceiling, the skirts' thickness round the opening. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), c = NOSE_BOGIE, T = 0.05, roofY = 1.22;
  const [a, b] = [c + BAY.top[0], c + BAY.top[1]];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  const half = (d: number, y: number): number => CHART.point(CHART.ofSide([d, y])[0], d)[2];
  m.scope("bogie bay", () => {
    for (const [k, w] of [[0, -1], [1, 1]] as const) {
      const top = c + BAY.top[k], low = c + BAY.low[k], u0 = CHART.ofSide([top, BAY.y])[0];
      const us = [u0, ...COLS.filter((u) => u > u0 + 0.01 && u <= 3)];
      const steps = [[top, roofY, half(top, roofY) - T] as Vec3, ...us.map((u): Vec3 => CHART.point(u, top + ((low - top) * (u - u0)) / (3 - u0)))];
      for (let i = 0; i + 1 < steps.length; i++) {
        const [[d0, y0, z0], [d1, y1, z1]] = [steps[i]!, steps[i + 1]!];
        quad([X(d0), y0, z0], [X(d0), y0, -z0], [X(d1), y1, -z1], [X(d1), y1, z1], [w * e, 0, 0]);
      }
    }
    const ds = [a, ...ROWS.filter((d) => d > a + 1e-6 && d < b - 1e-6), b];
    for (let i = 0; i + 1 < ds.length; i++) {
      const [p, q] = [ds[i]!, ds[i + 1]!], z = (d: number, y: number): number => half(d, y) - T;
      quad([X(p), roofY, z(p, roofY)], [X(q), roofY, z(q, roofY)], [X(q), roofY, -z(q, roofY)], [X(p), roofY, -z(p, roofY)], [0, -1, 0]);
      for (const s of [1, -1]) {
        quad([X(p), roofY, s * z(p, roofY)], [X(q), roofY, s * z(q, roofY)], [X(q), BAY.y, s * z(q, BAY.y)], [X(p), BAY.y, s * z(p, BAY.y)], [0, 0, -s]);
        quad([X(p), BAY.y, s * half(p, BAY.y)], [X(q), BAY.y, s * half(q, BAY.y)], [X(q), BAY.y, s * z(q, BAY.y)], [X(p), BAY.y, s * z(p, BAY.y)], [0, -1, 0]);
      }
    }
  });
}

/** The bolted plough under the skirt, set back from it, down to 0.33 m: [d, z] of its foot. */
const PLOUGH: readonly Pt[] = [[0.74, 0], [0.78, 0.42], [0.92, 0.7], [1.25, 0.92], [1.8, 1.06], [2.4, 1.14], [2.95, 1.19]];
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), lo = 0.33, n = PLOUGH.length;
  const at = (k: number, y: number, s: number): Vec3 => { const p = PLOUGH[k]!; return [X(p[0] - (y > lo ? 0.03 : 0)), y, s * (p[1] ? p[1] * K + (y > lo ? 0.03 : 0) : 0)]; };
  const top = (k: number): number => CHART.belowY(PLOUGH[k]![0] - 0.03, PLOUGH[k]![1] * K + 0.03) + 0.05;
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const [a, b, c, d] = [at(i, top(i), s), at(i + 1, top(i + 1), s), at(i + 1, lo, s), at(i, lo, s)], v = cross(sub(b, a), sub(d, a)), k = dot(v, [e * 0.5, 0, s]) < 0 ? -1 : 1;
      m.facets("dark", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
      m.facets("under", i ? [d, c, [c[0], lo, 0], d, [c[0], lo, 0], [d[0], lo, 0]] : [d, c, [c[0], lo, 0]], [0, -1, 0]);
      // its bolts
      const l = Math.hypot(c[0] - d[0], c[2] - d[2]), t: Vec3 = [(c[0] - d[0]) / l, 0, (c[2] - d[2]) / l], o: Vec3 = [Math.abs(t[2]) * e, 0, Math.abs(t[0]) * s];
      if (i > 0) for (const h of [0.25, 0.75]) {
        const q = (u: number, y: number): Vec3 => [d[0] + t[0] * (l * h + u) + o[0] * 0.012, y, d[2] + t[2] * (l * h + u) + o[2] * 0.012];
        m.facets("bolt", [q(-0.015, 0.37), q(0, 0.355), q(0.015, 0.37), q(-0.015, 0.37), q(0.015, 0.37), q(0, 0.385)], [o[0], 0.01, o[2]]);
      }
    }
    const p = PLOUGH[n - 1]!, z = p[1] * K, x = X(p[0]), y = top(n - 1);
    m.facets("under", [[x, lo, z], [x, y, z], [x, y, -z], [x, lo, z], [x, y, -z], [x, lo, -z]], [-e, 0, 0]);
  });
}

function details(m: MeshBuilder, X: At, paint: NosePaint): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  const onSide = (s: number, p: Pt, proud: number): Vec3 => { const q = CHART.ofSide(p); return CHART.off(X, q[0], q[1], s, proud); };
  const panel = (mat: string, s: number, pts: readonly Pt[], proud: number): void => {
    const at = pts.map((p) => onSide(s, p, proud)), tris: Vec3[] = [];
    for (let k = 1; k + 1 < at.length; k++) tris.push(at[0]!, at[k]!, at[k + 1]!);
    m.facets(mat, tris, [0, 0.01, s]);
  };
  const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
  /** A thin line [d, y] on the side, its corners closed. */
  const seam = (mat: string, s: number, pts: readonly Pt[], w: number, proud: number): void => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
      const steps = Math.max(1, Math.ceil(Math.abs(b[1] - a[1]) / 0.9));
      for (let k = 0; k < steps; k++) {
        const f = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [p, q] = [f(k / steps), f((k + 1) / steps)];
        panel(mat, s, [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], proud);
      }
    }
  };
  // the cover's halves meet on the centre line
  m.scope("cover joint", () => {
    const run: Vec3[] = [];
    const trace = (u: number, ds: readonly number[], up: number): void => { for (const d of ds) { const p = CHART.point(u, d); run.push([X(p[0]) + e * 0.004, p[1] + up, 0]); } };
    trace(0, [0.51, 0.4, 0.27, 0.17, 0.1, 0.05, 0.02, 0.006, 0], 0.003);
    trace(4, [0.006, 0.02, 0.05, 0.1, 0.17, 0.27], -0.003);
    const tris: Vec3[] = [], w = 0.007;
    for (let i = 0; i + 1 < run.length; i++) {
      const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("seam", tris, [e, 0.2, 0]);
  });
  // the small name on the bonnet between the cover and the hood, read from ahead
  m.scope("bonnet name", () => {
    const text = paint.livery === "avlo" ? "avlo" : "AVE", w = 0.062, g = 0.02, all = text.length * w + (text.length - 1) * g;
    m.facets(paint.livery === "avlo" ? "turquoise" : "lettering", strokeText(text, 0, 0, 0.07, w, g, false, 0.013).map(([u, v]): Vec3 => onTop((all / 2 - u) * e, 0.595 + v, 0.004)), [e * 0.5, 1, 0]);
  });
  // the grille's three rows of slots
  m.scope("grille", () => {
    for (let r = 0; r < 3; r++) for (const z0 of [0.04, 0.1, 0.16, 0.22]) for (const s of [1, -1]) {
      const d = 0.83 + r * 0.115, k = 1 + r * 0.06, [a, b] = [z0 * k * s, (z0 + 0.03) * k * s];
      m.facets("slot", [onTop(a, d, 0.006), onTop(b, d, 0.006), onTop(b, d + 0.085, 0.006), onTop(a, d, 0.006), onTop(b, d + 0.085, 0.006), onTop(a, d + 0.085, 0.006)], [e * 0.5, 1, 0]);
    }
  });
  m.scope("wiper", () => {
    m.rod("wiper", onTop(0.05 * e, 2.18, -0.01), onTop(0.05 * e, 2.18, 0.09), 0.05, 8);
    const run: Vec3[] = [onTop(0.05 * e, 2.18, 0.075), onTop(-0.02 * e, 2.45, 0.08), onTop(-0.08 * e, 2.95, 0.05)];
    for (let i = 0; i < 2; i++) m.rod("wiper", run[i]!, run[i + 1]!, 0.02, 6);
    m.rod("wiper", onTop(0.12 * e, 2.24, 0.06), onTop(-0.02 * e, 2.86, 0.06), 0.012, 4);
    const blade: Pt[] = [[-0.26 * e, 2.5], [-0.16 * e, 2.75], [-0.08 * e, 2.95], [-0.02 * e, 3.2], [0.03 * e, 3.44]];
    for (let i = 0; i + 1 < blade.length; i++) m.rod("wiper", onTop(blade[i]![0], blade[i]![1], 0.024), onTop(blade[i + 1]![0], blade[i + 1]![1], 0.024), 0.016, 4);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // the bolted strip behind the lamp and the shunting socket's panel ahead of it
    m.scope("bolted panel", () => {
      // the cab module's lower joint: laid on, so that it runs straight over the facets
      seam("seam", s, [2.06, 2.4, 2.8, 3.2, 3.6, 4, 4.5, 5, 5.5, 6.02].map((d): Pt => [d, 1.46]), 0.014, 0.008);
      seam("hoodSeam", s, [[1.04, 1.14], [1.05, 1.47], [1.46, 1.47], [1.46, 1.14], [1.04, 1.14]], 0.008, 0.006);
      const bolt = (d: number, y: number): void => panel("bolt", s, [[d - 0.014, y], [d, y - 0.014], [d + 0.014, y], [d, y + 0.014]], 0.007);
      for (const y of [0.98, 1.28, 1.58, 1.88, 2.14]) { bolt(1.72, y); bolt(1.92, y); }
      for (const [d, y] of [[1.0, 1.13], [1.27, 1.11], [1.57, 1.11], [0.99, 1.42], [1.25, 1.64], [1.56, 1.8]] as const) bolt(d, y);
    });
    // the door between its long handrails, its seam lifted over the roof's edge under the rain strip
    m.scope("cab door", () => {
      seam("seam", s, [[4.83, 1.72], [4.86, 2.6], [4.93, 3.44], [5.06, 3.53], [5.54, 3.56], [5.63, 3.49], [5.55, 2.6], [5.44, 1.72], [4.83, 1.72]], 0.022, 0.006);
      seam("slot", s, [[4.83, 3.55], [5.15, 3.635], [5.72, 3.64]], 0.03, 0.01);
      for (const y of [2.7, 1.98]) {
        const p: Pt[] = [];
        for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + (Math.PI * k) / 6; p.push([4.87 + 0.14 * Math.cos(a), y + 0.23 * Math.sin(a)]); }
        panel("recess", s, p, 0.005);
        m.rod("rail", onSide(s, [4.92, y - 0.12], 0.025), onSide(s, [4.92, y + 0.12], 0.025), 0.013, 4);
      }
      panel("rail", s, rect(4.88, 5.38, 1.56, 1.68), 0.012);
      // the foothold under it
      panel("slot", s, rect(4.91, 5.29, 1.16, 1.36), 0.006);
      panel("rail", s, rect(4.94, 5.26, 1.17, 1.2), 0.01);
      for (const [d0, d1] of [[4.67, 4.76], [5.51, 5.65]] as const) {
        const f = (t: number, k: number): Vec3 => onSide(s, [d0 + (d1 - d0) * t, 1.35 + 1.73 * t], k);
        panel("slot", s, [[d0 - 0.03, 1.33], [d0 + 0.03, 1.33], [d1 + 0.03, 3.1], [d1 - 0.03, 3.1]], 0.007);
        m.rod("rail", f(0, 0.02), f(1, 0.02), 0.017, 6);
        for (const t of [0.01, 0.5, 0.99]) panel("rail", s, [[d0 + (d1 - d0) * t - 0.028, 1.32 + 1.73 * t], [d0 + (d1 - d0) * t + 0.028, 1.32 + 1.73 * t], [d0 + (d1 - d0) * t + 0.028, 1.38 + 1.73 * t], [d0 + (d1 - d0) * t - 0.028, 1.38 + 1.73 * t]], 0.012);
      }
    });
    // the camera behind the door in its pressed housing
    m.scope("camera", () => {
      const [p, q] = [onSide(s, [6.27, 3.17], 0.03), onSide(s, [6.5, 3.13], 0.015)];
      m.rod(paint.side, p, q, 0.05, 6);
      m.rod("slot", [p[0] + e * 0.004, p[1], p[2]], [p[0] + e * 0.012, p[1], p[2]], 0.04, 6);
    });
    m.scope("unit number", () => {
      const [d, y] = [3.17, 1.7], at = (r: number): Pt[] => Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * 2 * Math.PI; return [d + r * 0.9 * Math.cos(a), y + r * Math.sin(a)]; });
      panel(paint.livery === "avlo" ? "white" : "lettering", s, at(0.105), 0.006);
      const run = s * e < 0;
      m.facets(paint.livery === "avlo" ? "lettering" : paint.side, strokeText(paint.unit, 0, 0, 0.09, 0.05, 0.022, false, 0.016).map(([u, v]): Vec3 => onSide(s, [run ? d - 0.061 + u : d + 0.061 - u, y - 0.045 + v], 0.011)), [0, 0, s]);
    });
    // the name on the cab's side
    if (paint.livery === "ave") m.scope("cab name", () => {
      const run = s * e < 0, put = (mat: string, tris: readonly Pt[], d0: number, d1: number, y: number): void => m.facets(mat, tris.map(([u, v]): Vec3 => onSide(s, [run ? d0 + u : d1 - u, y + v], 0.008)), [0, 0, s]);
      put("aveGrey", AVE_GREY.map(([u, v]): Pt => [u * 0.34, v * 0.34]), 2.82, 3.9, 1.9);
      put("purple", AVE_PURPLE.map(([u, v]): Pt => [u * 0.34, v * 0.34]), 2.82, 3.9, 1.9);
      put("lettering", renfeLetters(0.25, 1).map(([u, v]): Pt => [u * 0.07, v * 0.07]), run ? 2.84 : 3.49, run ? 3.23 : 3.88, 2.25);
    });
    // the first louvre
    m.scope("louvre", () => {
      const [d0, d1, y0, y1] = [7.58, 8.2, 2.07, 3.04];
      panel(paint.livery === "avlo" ? "louvreFrame" : "rail", s, rect(d0, d1, y0, y1), 0.012);
      panel("slot", s, rect(d0 + 0.05, d1 - 0.05, y0 + 0.06, y1 - 0.05), 0.016);
      const n = 11;
      for (let k = 0; k < n; k++) { const d = d0 + 0.05 + ((d1 - d0 - 0.1) * (k + 0.5)) / n; panel("louvre", s, rect(d - 0.014, d + 0.014, y0 + 0.06, y1 - 0.05), 0.022); }
    });
  });
  // the horn on the roof behind the hood
  m.scope("horn", () => {
    for (const s of [1, -1]) {
      block(m, "slot", ...((x: number): [number, number] => [x - 0.09, x + 0.09])(X(6.7)), 4.0, 4.16, ...sideZ(s, 0.55, 0.66));
      m.rod("slot", [X(6.62), 4.13, s * 0.6], [X(6.42), 4.13, s * 0.6], 0.045, 6);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawS106Nose(m: MeshBuilder, X: At, paint: NosePaint): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(paint), paint.side, HOLE));
    bay(m, X);
    plough(m, X);
    details(m, X, paint);
  });
}
