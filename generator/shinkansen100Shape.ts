// The surface of the Shinkansen 100 series' nose, from its tip to the joint between the crew door and the
// front passenger door (docs/models/shinkansen.md, "The 100 series"): a rounded cone, broad in its shoulders,
// whose round cap covers the coupler, under a cab of flat panes. Measured with cameras fitted together to
// seven photographs of 123-1 (set X2), 121-5055 (K55), X0, X1 and G49 (assets/shinkansen-100/SOURCES.md): the
// outline of this surface falls on the nose's in six of them within 3 px, the cap's joint traced in four of
// them within 2 cm. d metres run back from the tip, y up from the rail, z out from the centre line, in the
// real sizes: the 3.38 m width is narrowed to the gauge by KZ.
//
// The surface is a chart (noseChart.ts), u round the section: 0 the crown, 1 the widest height, 2 the foot of
// the white, 3 the centre line below. The cab stands on it with sides of its own (CAB).

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { NoseChart, smooth } from "./noseChart.ts";

type At = (d: number) => number;

/** The real width narrowed to the gauge. */
export const KZ = 0.9586;
/** The cars' section: the kit's body down to the foot of the white (B, A); the aprons under it are the model's own (APRON). */
export const BODY = { W: 1.615, Y: 1.5, S: 3.35, C: 4.0, lean: 0.955, B: 0.94, A: 0.98, wa: 0.9765, wl: 0.9731, roofPower: 2.8, arc: 8 } as const;
/** The apron under the body [y, half width], from its lowest edge to its top. */
export const APRON: readonly Pt[] = [[0.24, 1.46 * KZ], [0.6, 1.575 * KZ], [0.82, 1.62 * KZ], [0.98, 1.645 * KZ]];
/** Where the nose ends, between the crew door and the front passenger door. */
export const JOIN = 6.42;

export const smoothstep = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A table by d, smooth in the root of d, so that the tip is round. */
const KNOTS: readonly number[] = [0, 0.03, 0.12, 0.3, 0.6, 1, 1.6, 2.4, 3.1, 4, 5.3];
const table = (t: readonly number[]): At => { const f = smooth(t.map((v, i): Pt => [Math.sqrt(KNOTS[i]!), v])); return (d) => f(Math.sqrt(Math.max(0, d))); };
/** The crown, the half width and the height it is widest at, the underside's lowest point; the roundness above and below (an ellipse's 2, squarer as it grows). */
const TOP = table([1.4, 1.528, 1.661, 1.834, 2.075, 2.299, 2.59, 2.942, 3.17, 3.447, 3.771]);
const HALF = table([0, 0.217, 0.396, 0.552, 0.752, 0.945, 1.217, 1.455, 1.596, 1.665, 1.69]);
const WIDEST = table([1.4, 1.393, 1.404, 1.45, 1.544, 1.635, 1.69, 1.666, 1.639, 1.619, 1.58]);
const BOTTOM = table([1.4, 1.343, 1.259, 1.127, 0.95, 0.747, 0.652, 0.53, 0.542, 0.585, 0.608]);
const ROUND = table([2.02, 2.06, 2.09, 2.1, 2.25, 2.55, 2.84, 2.96, 3.25, 3.48, 3.57]);
const ROUND_LOW = table([1.98, 2.1, 2.25, 2.36, 2.42, 2.35, 2.55, 3.1, 3.36, 3.55, 3.89]);
/** The foot of the white: the lowest point in front, the paint's edge along the skirt behind. */
const FOOT = smooth([[0.92, 0.785], [1.13, 0.794], [1.29, 0.814], [1.64, 0.86], [1.84, 0.902], [2.02, 0.922], [2.53, 0.958], [3.0, 0.97], [3.67, 0.978], [4.3, 0.98]]);
const footAt = (d: number): number => (d < 1.0 ? Math.max(BOTTOM(d), d < 0.92 ? 0 : FOOT(d) - 0.06) : Math.max(BOTTOM(d), FOOT(d)));

/** The roof's arc, k eighths of a quarter turn up from the shoulder: [y, half width]. */
export const arcOf = (k: number, C: number = BODY.C): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The car's half width at a height. */
const BODY_SIDE: readonly Pt[] = [[BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7, 8].map((k): Pt => arcOf(k))];
export const bodyHalf = (y: number): number => edgeAt(BODY_SIDE, y);
/** The bonnet's flat deck in front of the cab and under it: the skin rises no higher. */
const deck = (d: number): number => (d < 3.0 ? 9 : d < 5.4 ? 3.195 + 0.07 * (d - 3.1) : 3.356 + 0.7 * (d - 5.4));

/** The surface at (u, d): the height and the half width. */
export function section(u: number, d: number): Pt {
  const T = d > 5.3 ? TOP(5.3) + ((BODY.C - TOP(5.3)) * (d - 5.3)) / (JOIN - 5.3) : TOP(d), W = HALF(d), E = d <= 0 ? T : Math.min(T, WIDEST(d)), foot = Math.min(E, d <= 0 ? T : footAt(d));
  if (d <= 0) return [T, 0];
  let p: Pt;
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / ROUND(d);
    p = [E + (T - E) * Math.max(0, Math.cos(a)) ** q, W * Math.sin(a) ** q];
  } else {
    // the lower quarter as far as the foot, then level to the middle
    const B = BOTTOM(d), n = ROUND_LOW(d), last = Math.acos(Math.min(1, ((E - foot) / Math.max(1e-6, E - B)) ** (n / 2))), a = Math.PI / 2 + (last - Math.PI / 2) * Math.min(1, u - 1);
    p = [E - (E - B) * Math.max(0, Math.cos(a)) ** (2 / n), W * Math.max(0, Math.sin(a)) ** (2 / n) * (u > 2 ? 3 - u : 1)];
  }
  p = [p[0], p[1] * KZ];
  const k = smoothstep(4.6, JOIN - 0.05, d);
  if (k > 0 && u <= 2) p = [p[0], p[1] + (bodyHalf(p[0]) - p[1]) * k];
  return [Math.min(p[0], deck(d)), p[1]];
}

export const ROWS: readonly number[] = [0, 0.004, 0.015, 0.035, 0.065, 0.105, 0.155, 0.215, 0.285, 0.365, 0.455, 0.56, 0.68, 0.81, 0.95, 1.1, 1.26, 1.43, 1.61, 1.8, 2, 2.2, 2.4, 2.6, 2.8, 3.0, 3.1, 3.2, 3.35, 3.55, 3.8, 4.06, 4.35, 4.7, 5.05, 5.4, 5.75, 6.1, JOIN];
export const COLS: readonly number[] = [0, 0.05, 0.11, 0.18, 0.25, 0.32, 0.39, 0.46, 0.53, 0.6, 0.67, 0.74, 0.82, 0.91, 1, 1.09, 1.18, 1.27, 1.36, 1.46, 1.56, 1.67, 1.78, 1.89, 2, 2.4, 3];
export const CHART = new NoseChart({ section, uMax: 3, rows: ROWS, cols: COLS, core: (d) => (d <= 0 ? TOP(0) : Math.min(TOP(d), WIDEST(d))) });

/** The cab on the nose [d, y, z]: the foot and the head of the centre pillar, of the corner post and of the side window's rear edge; the two windscreens and the side windows are flat between them. */
export const CAB: { readonly foot: readonly Vec3[]; readonly head: readonly Vec3[] } = {
  foot: [[3.133, 3.235, 0], [4.06, 3.196, 1.305 * KZ], [5.34, 3.289, 1.452 * KZ]],
  head: [[3.774, 3.775, 0], [4.6, 3.783, 1.095 * KZ], [5.275, 3.79, 1.193 * KZ]],
};
/** The cab roof's crown behind the screens. */
export const CROWN = smooth([[3.774, 3.775], [3.8, 3.815], [3.86, 3.855], [3.96, 3.89], [4.2, 3.935], [4.6, 3.97], [5.2, 3.99], [JOIN, 4.0]]);
