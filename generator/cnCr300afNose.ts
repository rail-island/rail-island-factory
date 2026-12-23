// The nose of the CR300AF (CRRC Qingdao Sifang), from its tip to the joint ahead of the passenger
// door (docs/models/china-units-2.md). Measured with cameras fitted together to seven photographs of
// units 2013, 2017, 2034, 2035, 2038, 2041 and one more (assets/cr-cr300af/SOURCES.md): 32 points and
// the paint's edges, each followed in two to four of the pictures, agree within about 5 cm. d metres
// run back from the tip, y up from the rail, z out from the centre line; the real heights are held to
// the published 4.05 m and the real 3.36 m width narrowed to 3.24 m in the gauge.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the shoulder, 2 the
// crease along the widest height, 3 the skirt's edge, 4 the centre line below.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, dot, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/**
 * The cars' section behind the nose. The kit's body ends at 0.96 m (B, A); the sides' foot and the
 * skirts under it, down to 0.355 m over the rail, are the model's own (HEM, cnCr300afCar.ts).
 */
export const BODY = { W: 1.62, Y: 1.448, S: 3.12, C: 4.048, lean: 0.985, B: 0.96, A: 1.0, wa: 0.998, wl: 0.995, roofPower: 2.4, arc: 8 } as const;
/** The section [y, half width] from there down to the skirt's edge. */
export const HEM: readonly Pt[] = [[0.985, 1.614], [0.7, 1.585], [0.43, 1.41], [0.355, 1.34]];
/** Where the nose ends: ahead of the passenger door. */
export const JOIN = 8.75;
/** The leading bogie's centre. */
export const NOSE_BOGIE = 5.8;
/** A bay in the skirts, d from the bogie's centre: its top edge [ahead, behind], its lower edge (raked forward), and the top's height. */
export const BAY = { top: [-1.7, 1.95], low: [-2.1, 1.6], y: 0.665 } as const;
/** The paint along the sides at the joint: the sky blue's foot, the red stripe, the window band. */
export const SIDES = { foot: 0.785, red: [1.71, 1.815], band: [1.89, 2.89] } as const;

const TIP = 1.02;
/** The centre line over and under the tip, and the half width. */
const TOP = smooth([[0, TIP], [0.006, 1.1], [0.02, 1.16], [0.06, 1.215], [0.15, 1.315], [0.3, 1.438], [0.47, 1.542], [0.82, 1.773], [1.15, 1.98], [1.55, 2.265], [1.8, 2.423], [2.4, 2.719], [3, 2.975], [3.4, 3.142], [3.87, 3.329], [4.31, 3.492], [4.79, 3.649], [5.35, 3.802], [6, 3.92], [7, 4.014], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, TIP], [0.006, 0.93], [0.02, 0.865], [0.06, 0.775], [0.15, 0.68], [0.3, 0.605], [0.6, 0.532], [1, 0.463], [1.6, 0.394], [2.6, HEM[3]![0]], [JOIN, HEM[3]![0]]]);
const HALF = smooth([[0, 0], [0.006, 0.16], [0.03, 0.31], [0.09, 0.44], [0.2, 0.555], [0.35, 0.665], [0.58, 0.782], [0.8, 0.877], [1.2, 1.022], [2, 1.234], [3, 1.407], [4, 1.504], [5, 1.562], [6.5, 1.61], [8, BODY.W], [JOIN, BODY.W]]);
/** The crease that runs back from the coupler cover's widest point, fading before the door, and the shoulder over it. */
const WAIST = smooth([[0, TIP], [0.2, 1.0], [0.58, 1.02], [1, 1.08], [1.42, 1.2], [2.2, 1.35], [2.64, 1.45], [3.6, 1.57], [4.6, 1.645], [6.4, 1.63], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.2, 1.06], [0.58, 1.11], [1.05, 1.33], [1.8, 1.596], [3, 1.97], [4, 2.315], [5, 2.561], [6, 2.807], [7, 2.98], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder and below the crease; the shoulder's half width over the crease's. */
const CREST: readonly Pt[] = [[0, 3], [0.2, 3.1], [0.6, 2.9], [1.5, 2.4], [4, 2.4], [6.3, 2.65], [7.3, 2.75], [JOIN, BODY.roofPower]];
const BELLY: readonly Pt[] = [[0, 3], [0.6, 2.7], [2, 3], [5, 4.6], [JOIN, 5]];
const LEAN: readonly Pt[] = [[0, 1], [0.58, 0.98], [1.2, 0.93], [1.8, 0.9], [3, 0.91], [4, 0.935], [5, 0.955], [6, 0.97], [JOIN, BODY.lean]];
/** How far the side is hollowed just over the crease, so that the crease stands out as a fold. */
const HOLLOW: readonly Pt[] = [[0.6, 0], [1.8, 0.035], [3, 0.045], [4.6, 0.045], [6, 0.03], [7.4, 0]];
/** Below the crease: the share of the quarter turn at u, and the body's own section [y, half width] there. */
const TURN: readonly Pt[] = [[2, 0], [2.3, 0.2], [2.6, 0.45], [2.85, 0.68], [3, 0.8], [4, 1]];
const FOOT_Y: readonly Pt[] = [[2, BODY.Y], [2.3, HEM[0]![0]], [2.6, HEM[1]![0]], [2.85, HEM[2]![0]], [3, HEM[3]![0]], [4, HEM[3]![0]]];
const FOOT_Z: readonly Pt[] = [[2, BODY.W], [2.3, HEM[0]![1]], [2.6, HEM[1]![1]], [2.85, HEM[2]![1]], [3, HEM[3]![1]], [4, 0]];

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = edgeAt(LEAN, d), q = 2 / edgeAt(CREST, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = SHOULDER(d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d), t = u - 1; return [y + (WAIST(d) - y) * t, w * (lean + (1 - lean) * t) - edgeAt(HOLLOW, d) * 6.75 * t * t * (1 - t)]; }
  const a = (edgeAt(TURN, u) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), y = WAIST(d);
  const p: Pt = [y - (y - BOTTOM(d)) * Math.sin(a) ** n, w * Math.max(0, Math.cos(a)) ** n];
  // settling into the cars' own skirt ahead of the bogie
  const t = Math.max(0, Math.min(1, (d - 1.2) / 2.4)), k = t * t * (3 - 2 * t);
  return [p[0] + (edgeAt(FOOT_Y, u) - p[0]) * k, p[1] + (edgeAt(FOOT_Z, u) - p[1]) * k];
}

const ROWS: readonly number[] = [0, 0.006, 0.02, 0.05, 0.1, 0.17, 0.27, 0.4, 0.55, 0.75, 1, 1.3, 1.65, 2.05, 2.5, 3, 3.5, 4.1, 4.7, 5.35, 6.05, 6.9, 7.75, JOIN];
const COLS: readonly number[] = [0, 0.15, 0.3, 0.42, 0.53, 0.64, 0.76, 0.88, 1, 1.45, 1.75, 2, 2.15, 2.3, 2.6, 2.85, 3, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

// ---------------------------------------------------------------------------
// the paint's outlines: [z, d] on the front's top, [d, y] on the sides

/** The arrow's upper arm: its upper edge from the point 1.8 m back, and the edge along the band's front from the notch between the arms. */
const ARM_TOP: readonly Pt[] = [[1.8, 1.665], [2.9, 1.98], [3.8, 2.21], [4.63, 2.37], [5.4, 2.505], [6.14, 2.62], [6.85, 2.71], [7.45, 2.77]];
const NOTCH: Pt = [3.98, 1.93];
const ARM_LOW: readonly Pt[] = [NOTCH, [4.6, 2.095], [5.03, 2.21], [5.4, 2.315], [5.8, 2.42], [6.14, 2.495], [6.5, 2.575], [6.85, 2.65], [7.2, 2.725], [7.45, 2.77]];
/** The lower arm, running on into the side's red stripe. */
const STRIPE_TOP: readonly Pt[] = [NOTCH, [4.64, 1.92], [5.42, 1.9], [6.17, 1.875], [6.9, 1.85], [7.5, 1.835], [JOIN, SIDES.red[1]]];
const STRIPE_LOW: readonly Pt[] = [[1.8, 1.665], [2.93, 1.755], [3.83, 1.785], [4.65, 1.79], [5.42, 1.78], [6.17, 1.76], [6.9, 1.735], [7.5, 1.715], [JOIN, SIDES.red[0]]];
/** The window band's point 4.6 m back: its rounded front edge and its foot. */
const BAND_TOP: readonly Pt[] = [[4.6, 2.01], [5.05, 2.135], [5.45, 2.24], [5.85, 2.345], [6.5, 2.495], [7, 2.6], [7.5, 2.69], [8.2, 2.81], [JOIN, SIDES.band[1]]];
const BAND_LOW: readonly Pt[] = [[4.6, 2.01], [5.42, 2.0], [6.16, 1.97], [6.9, 1.935], [7.5, 1.91], [JOIN, SIDES.band[0]]];
/** The cab side window, a long flat diamond with rounded corners over the arrow: its upper and its lower edge. */
const CAB_TOP: readonly Pt[] = [[3.63, 2.755], [3.72, 2.8], [4.02, 2.89], [4.4, 3.0], [4.64, 3.065], [4.76, 3.085], [4.88, 3.085], [5.02, 3.055], [5.31, 2.96], [5.61, 2.865], [5.82, 2.79], [5.89, 2.755]];
const CAB_LOW: readonly Pt[] = [[3.63, 2.755], [3.72, 2.725], [4.05, 2.635], [4.3, 2.56], [4.43, 2.53], [4.56, 2.522], [4.72, 2.535], [5.02, 2.585], [5.55, 2.67], [5.82, 2.72], [5.89, 2.755]];
/** The warm grey field's edge from the lamp's upper point back over the cab onto the roof. */
const GREY: readonly Pt[] = [[2.74, 2.54], [3.0, 2.67], [3.45, 2.855], [3.96, 3.045], [4.5, 3.22], [5.08, 3.385], [5.7, 3.55], [6.3, 3.675], [6.93, 3.78], [7.75, 3.86], [JOIN, 3.89]];
/** The red line round the visor: across under the windscreen, then up beside it. */
const RED_FRONT: readonly Pt[] = [[0, 1.55], [0.31, 1.585], [0.53, 1.7], [0.66, 1.87], [0.72, 2.06]];
const RED_SIDE: readonly Pt[] = [[2.53, 2.61], [3.09, 2.835], [3.7, 3.075], [4.26, 3.275], [4.94, 3.475], [5.77, 3.67], [6.9, 3.85]];
const RED_FRONT_IN: readonly Pt[] = [[0, 1.592], [0.294, 1.627], [0.508, 1.738], [0.632, 1.894], [0.69, 2.074]];
const RED_SIDE_IN: readonly Pt[] = [[2.53, 2.634], [3.09, 2.86], [3.7, 3.1], [4.26, 3.299], [4.94, 3.497], [5.77, 3.687], [6.9, 3.85]];
/** The windscreen [z, d]: its lower edge out to the corner and up the side, its upper edge. */
const SCREEN: readonly Pt[] = [[0, 1.8], [0.28, 1.83], [0.5, 1.93], [0.605, 2.08], [0.65, 2.35], [0.69, 2.8], [0.735, 3.3], [0.765, 3.72], [0.735, 3.92], [0.6, 4.0], [0.4, 4.0], [0, 3.98]];
/** The headlamp cluster [z, d]: a long almond beside the windscreen's foot, 1.7 m from point to point, its inner edge bent round the red line. */
const LAMP_IN: readonly Pt[] = [[0.565, 1.05], [0.6, 1.26], [0.64, 1.49], [0.695, 1.75], [0.745, 1.98], [0.82, 2.22], [0.92, 2.46], [1.035, 2.74]];
const LAMP_OUT: readonly Pt[] = [[0.565, 1.05], [0.68, 1.19], [0.765, 1.36], [0.81, 1.52], [0.87, 1.8], [0.945, 2.2], [0.987, 2.46], [1.035, 2.74]];
/** The chin's foot [z, d] between the lamps' front points. */
const CHIN: readonly Pt[] = [[0, 0.825], [0.28, 0.85], [0.46, 0.94], [0.565, 1.05]];
/** The coupler cover's closed seam seen from ahead [z, y], from the middle of its top to the middle of its foot. */
const COVER: readonly Pt[] = [[0, 1.55], [0.23, 1.54], [0.45, 1.51], [0.6, 1.455], [0.69, 1.385], [0.73, 1.3], [0.76, 1.16], [0.775, 1.01], [0.755, 0.9], [0.7, 0.8], [0.6, 0.71], [0.4, 0.63], [0.2, 0.6], [0, 0.595]];
/** The sky blue's foot over the dark skirt, from under the coupler cover back. */
const FOOT_FRONT: readonly Pt[] = [[0, 0.565], [0.28, 0.567], [0.5, 0.575]];
const FOOT: readonly Pt[] = [[1.05, 0.605], [1.8, 0.64], [2.6, 0.68], [3.6, 0.731], [4.1, 0.744], [5, 0.765], [6.5, SIDES.foot], [JOIN, SIDES.foot]];

const HOLE = "hole";
/** [z, d] places over the shoulder in the chart. */
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z), d]);
const zero = (p: Pt): Pt => [0, p[1]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): PaintField[] {
  const c = NOSE_BOGIE;
  const rimLine = (t: readonly Pt[], other: readonly Pt[], k: number): Pt[] => CHART.side(t.map(([d, y]): Pt => [4.76 + (d - 4.76) * k, 2.79 + (y - 2.79) * k]), other.map(([d]): Pt => [4.76 + (d - 4.76) * k, 0]));
  const cab = (k: number): Pt[][] => strip(rimLine(CAB_TOP, CAB_LOW, k), rimLine(CAB_LOW, CAB_TOP, k));
  // the leading bogie's bay: open from its top edge round the belly
  const bayTop = CHART.side([[c + BAY.top[0], BAY.y], [c + BAY.top[1], BAY.y]]);
  const share = (p: Pt): number => c + BAY.low[0] + ((p[1] - c - BAY.top[0]) * (BAY.low[1] - BAY.low[0])) / (BAY.top[1] - BAY.top[0]);
  const bayLow = bayTop.map((p): Pt => [3, share(p)]), belly = bayLow.map((p): Pt => [4, p[1]]);
  const screen = above(curve(SCREEN)), rim = above(curve(SCREEN.map(([z, d]): Pt => [z * 1.07, 2.95 + (d - 2.95) * 1.045])));
  const redOut = [...above(curve(RED_FRONT)), ...CHART.side(RED_SIDE)], redIn = [...above(curve(RED_FRONT_IN)), ...CHART.side(RED_SIDE_IN)];
  const [lampIn, lampOut] = [above(curve(LAMP_IN)), above(curve(LAMP_OUT))];
  const grey = [...above(curve(CHIN)), ...lampOut.slice(1), ...CHART.side(GREY).slice(1)];
  const foot = [...FOOT_FRONT.map(([z, y]) => CHART.ofFront(z, y)), ...CHART.side(FOOT)];
  // the cars' dark joint and pale hem run on under the sky blue to the bay's front
  const hem = (down: number): Pt[] => CHART.side([[4.1, 0.744 - down], [5, 0.765 - down], [6.5, SIDES.foot - down], [JOIN, SIDES.foot - down]]);
  const at = (t: readonly Pt[], k: number, s: readonly Pt[]): Pt[] => t.map((p, i): Pt => [p[0] + (s[i]![0] - p[0]) * k, p[1] + (s[i]![1] - p[1]) * k]);
  // the lit strips: one along the inner edge from the rear point, one across the cluster from its outer edge and on along the inner edge to the front point
  const mid = lampIn.length - 7, low = lampIn.slice(1, mid + 1), high = lampIn.slice(mid + 1, -1), [lowOut, highOut] = [lampOut.slice(1), lampOut.slice(mid + 1)];
  const over = (k: number, d: number): Pt => { const [p, q] = [lampIn[mid]!, lampOut[mid]!]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k + d]; };
  // in it two projectors and the lower part's ribs
  const disc = (z: number, d: number, r: number): Pt[] => above(Array.from({ length: 10 }, (_, i): Pt => { const w = (i / 10) * 2 * Math.PI; return [z + r * Math.sin(w), d + r * 1.35 * Math.cos(w)]; }));
  const ribs = [0, 1, 2, 3].map((i): Pt[] => { const d = 1.31 + i * 0.075, z = 0.65 + i * 0.014; return above([[z, d], [z + 0.07, d + 0.012], [z + 0.07, d + 0.026], [z, d + 0.014]]); });
  return [
    { mat: HOLE, parts: [...between(bayTop, bayLow), ...between(bayLow, belly)] },
    { mat: "lampHead", parts: [[over(0.1, -0.03), over(0.8, 0.14), over(0.8, 0.175), over(0.1, 0.03)], ...between(at(low, 0.09, lowOut), at(low, 0.21, lowOut)), ...between(at(high, 0.09, highOut), at(high, 0.23, highOut))] },
    { mat: "lampCore", parts: [disc(0.8, 1.71, 0.032), disc(0.895, 2.2, 0.028), ...ribs] },
    { mat: "lampBed", parts: [disc(0.8, 1.71, 0.051), disc(0.895, 2.2, 0.045)] },
    { mat: "lampLens", parts: between(at(lampIn, 0.04, lampOut), at(lampIn, 0.93, lampOut)) },
    { mat: "seam", parts: between(lampIn, lampOut) },
    { mat: "screenGlass", parts: between(screen, screen.map(zero)) },
    { mat: "screenRim", parts: between(rim, rim.map(zero)) },
    { mat: "red", parts: strip(redOut, redIn) },
    { mat: "gunmetal", parts: [...between(redIn, redIn.map(zero)), ...between([[0, 6.9], [0, JOIN]], [redIn[redIn.length - 1]!, [CHART.ofSide([JOIN, 3.95])[0], JOIN]])] },
    { mat: "chin", parts: between(grey, grey.map(zero)) },
    { mat: "seam", parts: line(COVER.map(([z, y]) => CHART.ofFront(z, y)), 0.02, 1.1) },
    { mat: "cabGlass", parts: cab(0.955) },
    { mat: "cabRim", parts: cab(1) },
    { mat: "red", parts: [...strip(CHART.side(ARM_TOP.filter((p) => p[0] <= NOTCH[0]).concat([[NOTCH[0], edgeAt(ARM_TOP, NOTCH[0])]])), CHART.side(STRIPE_LOW.filter((p) => p[0] <= NOTCH[0]).concat([[NOTCH[0], edgeAt(STRIPE_LOW, NOTCH[0])]]))),
      ...strip(CHART.side([[NOTCH[0], edgeAt(ARM_TOP, NOTCH[0])], ...ARM_TOP.filter((p) => p[0] > NOTCH[0])], ARM_LOW), CHART.side(ARM_LOW, ARM_TOP)),
      ...strip(CHART.side(STRIPE_TOP), CHART.side([[NOTCH[0], edgeAt(STRIPE_LOW, NOTCH[0])], ...STRIPE_LOW.filter((p) => p[0] > NOTCH[0])]))] },
    { mat: "band", parts: strip(CHART.side(BAND_TOP, BAND_LOW), CHART.side(BAND_LOW, BAND_TOP)) },
    { mat: "slot", parts: strip(hem(0), hem(0.02)) },
    { mat: "ledge", parts: strip(hem(0.02), hem(0.045)) },
    { mat: "skirtG", parts: between(foot, foot.map((p): Pt => [4, p[1]])) },
  ];
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The leading bogie's bay: its raked end walls, its ceiling, the skirts' thickness round the opening. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), c = NOSE_BOGIE, T = 0.05, roofY = 0.96;
  const [a, b] = [c + BAY.top[0], c + BAY.top[1]];
  const quad = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets("under", [p, q, r, p, r, t], n);
  /** The skin's half width at height y, below the crease. */
  const half = (d: number, y: number): number => CHART.point(CHART.ofSide([d, y])[0], d)[2];
  m.scope("bogie bay", () => {
    for (const [k, w] of [[0, -1], [1, 1]] as const) {
      // down the opening's own edge in the chart, so that the wall meets the skin
      const top = c + BAY.top[k], low = c + BAY.low[k], u0 = CHART.ofSide([top, BAY.y])[0];
      const us = [u0, ...COLS.filter((u) => u > u0 + 0.01 && u < 3).flatMap((u, i, all) => [((i ? all[i - 1]! : u0) + u) / 2, u]), 3];
      const steps = [[top, roofY, half(top, roofY) - 0.004] as Vec3, ...us.map((u): Vec3 => CHART.point(u, top + ((low - top) * (u - u0)) / (3 - u0)))];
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

/**
 * The foot of the front skirt: from the bay's front edge it hollows inward and spreads again into a
 * pale lip low over the rail, closed by a bolted plate across the middle. [d, z, y] of the lip.
 */
const LIP: ReadonlyArray<readonly [number, number, number]> = [[0.72, 0, 0.185], [0.74, 0.28, 0.185], [0.84, 0.5, 0.185], [1.1, 0.65, 0.19], [1.6, 0.81, 0.205], [2.2, 0.95, 0.24], [2.9, 1.1, 0.29], [3.55, 1.25, 0.34]];
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), n = LIP.length;
  /** Station k moved `inset` into the train, at height y (null: just inside the skin over it). */
  const at = (k: number, inset: number, y: number | null, s: number): Vec3 => {
    const [p, q] = [LIP[Math.max(0, k - 1)]!, LIP[Math.min(n - 1, k + 1)]!], [dd, dz] = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(dd, dz), c = LIP[k]!;
    const d = c[0] + (k ? dz / l : 1) * inset, z = Math.max(0, c[1] - (k ? dd / l : 0) * inset);
    return [X(d), y === null ? CHART.belowY(d, z) + 0.03 : y, s * z];
  };
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const row = (k: number): Vec3[] => { const y = LIP[k]![2]; return [at(k, 0.13, null, s), at(k, 0.09, y + 0.12, s), at(k, 0, y + 0.012, s), at(k, 0, y, s)]; };
      const [p, q] = [row(i), row(i + 1)];
      for (let j = 0; j < 3; j++) {
        const [a, b, c, d] = [p[j]!, q[j]!, q[j + 1]!, p[j + 1]!], v = cross(sub(b, a), sub(d, a)), k = dot(v, [e * 0.6, 0, s]) < 0 ? -1 : 1;
        m.facets(i < 2 || j > 0 ? "plough" : "skirtG", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
      }
      // closed from below
      const [a, b, c, d] = [p[3]!, q[3]!, [q[3]![0], q[3]![1], 0] as Vec3, [p[3]![0], p[3]![1], 0] as Vec3];
      m.facets("under", i ? [a, b, c, a, c, d] : [a, b, c], [0, -1, 0]);
    }
    const y = LIP[n - 1]![2], [a, b] = [at(n - 1, 0, y, 1), at(n - 1, 0.13, null, 1)];
    m.facets("under", [a, [a[0], y, -a[2]], [b[0], b[1], -b[2]], a, [b[0], b[1], -b[2]], b], [-e, 0, 0]);
  });
}

function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  /** Loose triangles over the front's top, [z, d]. */
  const topDecal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([z, d]) => onTop(z, d, proud)), [e * 0.5, 1, 0]);
  const quads = (p: readonly Pt[], q: readonly Pt[]): Pt[] => p.slice(1).flatMap((b, i): Pt[] => [p[i]!, b, q[i + 1]!, p[i]!, q[i + 1]!, q[i]!]);
  /** A convex panel [d, y] on side s. */
  const panel = (mat: string, s: number, pts: readonly Pt[], proud: number): void => {
    const at = pts.map((p): Vec3 => { const q = CHART.ofSide(p); return CHART.off(X, q[0], q[1], s, proud); }), tris: Vec3[] = [];
    for (let k = 1; k + 1 < at.length; k++) tris.push(at[0]!, at[k]!, at[k + 1]!);
    m.facets(mat, tris, [0, 0, s]);
  };
  const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
  // the railway's emblem in orange on the chin: the open ring, the rail's head, web and foot in it
  m.scope("emblem", () => {
    const [d0, a, b, t] = [1.16, 0.185, 0.15, 0.034], ring: Pt[] = [], n = 18;
    const at = (r: number, i: number): Pt => { const w = -0.62 + (i / n) * (Math.PI + 1.24); return [(a - r) * Math.cos(w), d0 + (b - r) * Math.sin(w)]; };
    for (let i = 0; i < n; i++) ring.push(at(0, i), at(t, i), at(t, i + 1), at(0, i), at(t, i + 1), at(0, i + 1));
    const bar = (hw: number, a0: number, a1: number, n: number): void => { for (let i = -n; i < n; i++) { const [p, q] = [(hw * i) / n, (hw * (i + 1)) / n]; ring.push([p, a0], [q, a0], [q, a1], [p, a0], [q, a1], [p, a1]); } };
    bar(0.078, d0 + 0.015, d0 + 0.047, 2);
    bar(0.02, d0 - 0.13, d0 + 0.015, 1);
    bar(0.13, d0 - 0.17, d0 - 0.13, 3);
    topDecal("emblem", ring, 0.006);
  });
  // the cover's halves meet on the centre line, over the top, down the blunt front and under it
  m.scope("cover joint", () => {
    const run: Vec3[] = [];
    const lines: ReadonlyArray<readonly [number, readonly number[]]> = [[0, [0.475, 0.4, 0.27, 0.17, 0.1, 0.05, 0.02, 0.006]], [4, [0.01, 0.05, 0.1, 0.17, 0.27]]];
    for (const [u, ds] of lines) for (const d of u ? ds : [...ds, 0]) { const p = CHART.point(u, d); run.push([X(p[0]) + e * 0.004, p[1] + (u ? -0.003 : 0.003), 0]); }
    const tris: Vec3[] = [], w = 0.006;
    for (let i = 0; i + 1 < run.length; i++) {
      const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("seam", tris, [e, 0.2, 0]);
  });
  // the marker lamps' window over the windscreen
  m.scope("roof lamp", () => {
    const box = (g: number): Pt[][] => [[-1, -0.5, 0, 0.5, 1].map((k): Pt => [k * (0.315 - g), 4.27 + g]), [-1, -0.5, 0, 0.5, 1].map((k): Pt => [k * (0.255 - g), 4.83 - g])];
    const [o, i] = [box(0), box(0.045)];
    topDecal("frameSilver", quads(o[0]!, o[1]!), 0.005);
    topDecal("lampBed", quads(i[0]!, i[1]!), 0.01);
    for (const s of [1, -1]) topDecal("lampHead", quads([[s * 0.03, 4.36], [s * 0.225, 4.36]], [[s * 0.03, 4.66], [s * 0.195, 4.66]]), 0.014);
  });
  // the wiper: twin arms on twin posts, leaning to the driver's left up the screen, one long blade
  m.scope("wiper", () => {
    const [k0, k1] = [onTop(-0.3, 2.72, 0.09), onTop(-0.38, 2.66, 0.09)];
    for (const [z, k] of [[0.02, k0], [-0.1, k1]] as const) {
      m.rod("wiperArm", onTop(z, 1.66, -0.01), onTop(z, 1.66, 0.08), 0.036, 8);
      m.rod("wiperArm", onTop(z, 1.66, 0.075), k, 0.015, 5);
    }
    m.rod("wiperArm", k0, k1, 0.018, 5);
    m.rod("wiperArm", onTop(-0.34, 2.69, 0.09), onTop(-0.37, 2.69, 0.025), 0.016, 5);
    const run: Pt[] = [[-0.16, 1.98], [-0.25, 2.35], [-0.37, 2.7], [-0.46, 3.05], [-0.53, 3.4]];
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], 0.025), onTop(run[i + 1]![0], run[i + 1]![1], 0.025), 0.016, 4);
  });
  m.scope("running number", () => {
    const [d0, w, h] = [4.33, 1.14, 0.125], pts = strokeText(number, 0, 0, h, 0.077, 0.0197, false, 0.021);
    for (const s of [1, -1]) {
      const run = s * e < 0;
      m.facets("lettering", pts.map(([u, v]): Vec3 => { const d = run ? d0 + u : d0 + w - u, q = CHART.ofSide([d, 1.31 + v]); return CHART.off(X, q[0], d, s, 0.006); }), [0, 0, s]);
    }
  });
  // the hatch low behind the coupler cover, the foothold ahead of the door
  m.scope("side marks", () => {
    for (const s of [1, -1]) {
      for (const r of [rect(2.9, 3.16, 1.24, 1.25), rect(2.9, 3.16, 0.94, 0.95), rect(2.9, 2.91, 0.95, 1.24), rect(3.15, 3.16, 0.95, 1.24), rect(2.97, 3.03, 1.02, 1.15)]) panel("seam", s, r, 0.005);
      panel("slot", s, rect(5.68, 5.98, 0.935, 0.975), 0.005);
      panel("slot", s, rect(6.86, 6.9, 1.02, 1.12), 0.005);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip; `number` on both sides under the arrow. */
export function drawCr300afNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "sky", HOLE));
    bay(m, X);
    plough(m, X);
    details(m, X, number);
  });
}
