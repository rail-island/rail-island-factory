// The nose of the CR400AF (CRRC Qingdao Sifang), from its tip to the joint ahead of the passenger
// door (docs/models/china-units.md). Measured with cameras fitted together to five photographs and a
// line scan of the train (assets/cr-cr400af/SOURCES.md): some thirty points and the edges of the
// paint and of the folds, each followed in three to six of the pictures, agree within about 5 cm.
// d metres run back from the tip, y up from the rail, z out from the centre line; the tables' half
// widths are the real ones, the section narrows them from the real 3.36 m to 3.24 m in the gauge.
//
// The surface is a chart (noseChart.ts) whose columns run along the train's own folds. u round the
// section is 0 the crown, 1 the visor's edge (the red line), 2 the fold under the headlamp and the
// cab window, 3 the red wedge's and the window band's upper edge, 4 the sharp crease along the foot
// of the wedge and of the red stripe, 5 the soft ridge low on the flank, 6 the skirt's top, 7 the
// hollow of the skirt, 8 its hem, 9 the centre line below.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, dot, line, NoseChart, shrunk, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The real half width into the model's. */
export const NARROW = 0.964;
/**
 * The cars' section behind the nose. The kit's body ends at 0.96 m (B, A); the sides' foot and the
 * skirts under it, down to 0.26 m over the rail, are the model's own (HEM, cnCr400afCar.ts).
 */
export const BODY = { W: 1.62, Y: 1.35, S: 3.25, C: 4.05, lean: 0.945, B: 0.96, A: 1.0, wa: 0.988, wl: 0.985, roofPower: 2.5, arc: 8 } as const;
/** The section [y, half width] from there down to the skirt's edge; its second point is the skirt's top. */
export const HEM: readonly Pt[] = [[0.985, 1.599], [0.755, 1.55], [0.5, 1.46], [0.26, 1.25]];
/** Where the nose ends: just ahead of the passenger door, behind the third slanted pane. */
export const JOIN = 11.9;
/** The leading bogie's centre: its wheels stand 4.57 and 7.06 m behind the tip. */
export const NOSE_BOGIE = 5.82;
/** The bogies' openings: the thin valance over them ends this high. */
export const VALANCE = 0.62;
/** The paint along the sides: the red stripe, the white line, the window band. */
export const SIDES = { red: [1.64, 1.75], white: [1.75, 1.83], band: [1.83, 2.78] } as const;

type Row = readonly [number, number, number];
/** A fold: its height and real half width by d. */
const fold = (t: readonly Row[]): { y: (d: number) => number; z: (d: number) => number } => ({ y: smooth(t.map((r): Pt => [r[0], r[1]])), z: smooth(t.map((r): Pt => [r[0], r[2]])) });
const TIP = 0.94;
const FOLDS = [
  // the crown
  fold([[0, TIP, 0], [0.008, 1.0, 0], [0.03, 1.06, 0], [0.09, 1.155, 0], [0.152, 1.224, 0], [0.3, 1.354, 0], [0.461, 1.441, 0], [0.682, 1.532, 0], [1.095, 1.722, 0], [1.566, 1.915, 0], [2.037, 2.1, 0], [2.509, 2.278, 0], [3.01, 2.477, 0], [3.67, 2.74, 0], [4.336, 3.01, 0], [4.748, 3.18, 0], [5.1, 3.32, 0], [5.367, 3.42, 0], [5.956, 3.595, 0], [6.69, 3.79, 0], [7.43, 3.915, 0], [8.17, 4.01, 0], [9, BODY.C, 0], [JOIN, BODY.C, 0]]),
  // the visor's edge, where the red line runs
  fold([[0, TIP, 0], [0.008, 0.99, 0.06], [0.03, 1.035, 0.11], [0.09, 1.12, 0.17], [0.22, 1.225, 0.265], [0.4, 1.325, 0.355], [0.549, 1.392, 0.42], [1, 1.585, 0.505], [1.5, 1.775, 0.565], [1.743, 1.859, 0.6], [2.155, 2.016, 0.66], [2.568, 2.185, 0.708], [3.128, 2.397, 0.764], [3.746, 2.585, 0.79], [4.336, 2.775, 0.828], [4.925, 2.956, 0.868], [5.514, 3.115, 0.9], [5.956, 3.24, 0.94], [6.619, 3.385, 0.985], [7.061, 3.47, 1.02], [7.798, 3.585, 1.075], [8.711, 3.685, 1.16], [9.639, 3.742, 1.25], [10.744, 3.76, 1.36], [JOIN, 3.75, 1.392]]),
  // the fold under the headlamp and the cab window, on into the roof's shoulder
  fold([[0, TIP, 0], [0.008, 0.98, 0.09], [0.03, 1.01, 0.165], [0.09, 1.07, 0.25], [0.22, 1.15, 0.37], [0.4, 1.22, 0.49], [0.632, 1.285, 0.612], [1, 1.405, 0.74], [1.389, 1.529, 0.838], [2.273, 1.797, 0.935], [3.157, 2.05, 1.065], [4.041, 2.3, 1.222], [4.925, 2.52, 1.335], [5.514, 2.635, 1.388], [6.1, 2.74, 1.43], [6.693, 2.833, 1.462], [7.429, 2.941, 1.495], [8.534, 3.076, 1.54], [9.639, 3.19, 1.565], [JOIN, BODY.S, 1.588]]),
  // the wedge's upper edge from 2.4 m back, then the window band's
  fold([[0, TIP, 0], [0.008, 0.955, 0.115], [0.03, 0.97, 0.21], [0.09, 1.0, 0.32], [0.22, 1.045, 0.46], [0.4, 1.09, 0.6], [0.632, 1.13, 0.73], [1, 1.22, 0.845], [1.5, 1.34, 0.96], [1.978, 1.45, 1.04], [2.45, 1.545, 1.115], [2.98, 1.755, 1.185], [3.599, 1.942, 1.24], [4.336, 2.122, 1.305], [4.925, 2.24, 1.33], [5.22, 2.307, 1.35], [5.956, 2.437, 1.4], [6.693, 2.523, 1.437], [7.429, 2.581, 1.46], [7.901, 2.612, 1.475], [8.534, 2.66, 1.505], [9.639, 2.735, 1.56], [10.744, 2.765, 1.595], [JOIN, SIDES.band[1], 1.605]]),
  // the crease along the foot of the wedge and of the stripe
  fold([[0, TIP, 0], [0.008, 0.935, 0.13], [0.03, 0.93, 0.235], [0.09, 0.93, 0.36], [0.22, 0.94, 0.515], [0.4, 0.96, 0.66], [0.638, 0.985, 0.79], [1, 1.045, 0.94], [1.507, 1.122, 1.108], [2.568, 1.246, 1.37], [3.363, 1.341, 1.495], [4.336, 1.409, 1.55], [5.22, 1.46, 1.595], [6.324, 1.524, 1.632], [7.8, 1.582, 1.658], [8.9, 1.61, 1.665], [10.744, 1.635, 1.668], [JOIN, SIDES.red[0], 1.667]]),
  // the soft ridge low on the flank, running into the body's own foot
  fold([[0, TIP, 0], [0.008, 0.9, 0.115], [0.03, 0.87, 0.205], [0.09, 0.84, 0.31], [0.22, 0.815, 0.45], [0.4, 0.79, 0.585], [0.632, 0.779, 0.724], [1, 0.8, 0.875], [1.5, 0.825, 1.045], [2, 0.845, 1.185], [2.6, 0.86, 1.315], [3.49, 0.875, 1.457], [4.4, 0.885, 1.54], [5.2, 0.895, 1.585], [5.85, 0.905, 1.622], [7, 0.935, 1.648], [8.9, 0.98, 1.658], [JOIN, HEM[0]![0], 1.659]]),
  // the skirt's top
  fold([[0, TIP, 0], [0.008, 0.885, 0.08], [0.03, 0.835, 0.14], [0.09, 0.775, 0.215], [0.22, 0.72, 0.325], [0.4, 0.68, 0.45], [0.58, 0.657, 0.585], [1, 0.63, 0.75], [1.5, 0.617, 0.94], [1.978, 0.612, 1.115], [2.5, 0.633, 1.245], [3.05, 0.658, 1.351], [3.69, 0.694, 1.475], [4.44, 0.73, 1.56], [5.2, 0.752, 1.59], [6, 0.755, 1.605], [JOIN, HEM[1]![0], 1.608]]),
  // its hollow
  fold([[0, TIP, 0], [0.008, 0.878, 0.045], [0.03, 0.82, 0.08], [0.09, 0.735, 0.13], [0.22, 0.662, 0.21], [0.4, 0.605, 0.31], [0.58, 0.55, 0.42], [0.8, 0.475, 0.49], [1.04, 0.4, 0.49], [1.3, 0.355, 0.51], [1.5, 0.34, 0.57], [1.9, 0.33, 0.73], [2.5, 0.34, 0.955], [3.05, 0.36, 1.135], [3.96, 0.4, 1.345], [5, 0.47, 1.46], [6, 0.5, 1.5], [JOIN, HEM[2]![0], 1.515]]),
  // the hem: the belly's corner back to the notch behind the plough's lip, then the skirt's foot
  fold([[0, TIP, 0], [0.008, 0.874, 0.025], [0.03, 0.812, 0.045], [0.09, 0.722, 0.075], [0.22, 0.64, 0.13], [0.4, 0.58, 0.19], [0.58, 0.505, 0.27], [0.8, 0.43, 0.33], [1.04, 0.34, 0.36], [1.16, 0.17, 0.38], [1.5, 0.167, 0.53], [1.9, 0.167, 0.76], [2.1, 0.167, 0.86], [2.6, 0.167, 1.005], [3.05, 0.167, 1.128], [3.96, 0.167, 1.268], [5, 0.21, 1.29], [6, HEM[3]![0], 1.297], [JOIN, HEM[3]![0], 1.297]]),
  fold([[0, TIP, 0], [0.008, 0.872, 0], [0.03, 0.81, 0], [0.09, 0.72, 0], [0.22, 0.635, 0], [0.4, 0.573, 0], [0.58, 0.495, 0], [0.8, 0.42, 0], [1.04, 0.33, 0], [1.16, 0.168, 0], [3.96, 0.165, 0], [6, HEM[3]![0], 0], [JOIN, HEM[3]![0], 0]]),
];
const LAST = FOLDS.length - 1;

/** The body's own section at u: every fold of the car's outline stands on one of the chart's columns. */
const ARC_AT = (a: number): Pt => { const q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.max(0, Math.sin(a)) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
const EIGHTH = Math.PI / 16;
const CAR_Y: readonly Pt[] = [[2, BODY.S], [3, SIDES.band[1]], [4, SIDES.red[0]], [4.5, BODY.Y], [5, HEM[0]![0]], [6, HEM[1]![0]], [7, HEM[2]![0]], [8, HEM[3]![0]], [9, HEM[3]![0]]];
const CAR_Z: readonly Pt[] = [HEM[3]!, HEM[2]!, HEM[1]!, HEM[0]!, [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean]];
function carAt(u: number): Pt {
  // five of the arc's facets over the visor, three down to the shoulder
  if (u < 2) return ARC_AT(EIGHTH * (u <= 1 ? 8 - 5 * u : 3 - 3 * (u - 1)));
  const y = edgeAt(CAR_Y, u);
  return [y, u <= 8 ? edgeAt(CAR_Z, y) : HEM[3]![1] * (9 - u)];
}

/** How round the section between the folds is: 1 on the blunt cap, 0 where the folds stand sharp. */
const ROUND: readonly Pt[] = [[0.55, 1], [0.95, 0.5], [2.4, 0.2], [4, 0]];
/** The visor's bow over its edge: flat low down, round over the windscreen's head. */
const BOW: readonly Pt[] = [[1, 1.7], [3.2, 1.7], [4.3, 2.1], [5.2, 2.4]];

/** The hull drawn over its folds. */
function hull(u: number, d: number): Pt {
  const i = Math.min(LAST - 1, Math.floor(u)), t = u - i;
  const at = (k: number): Pt => { const f = FOLDS[Math.abs(k)]!, z = f.z(d); return [f.y(d), k < 0 ? -z : z]; };
  const p = at(i), q = at(i + 1);
  let y = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
  const r = edgeAt(ROUND, d);
  if (i === 0) {
    y = q[0] + (p[0] - q[0]) * (1 - t ** edgeAt(BOW, d));
    z = q[1] * t;
  } else if (r > 0) {
    const a = at(i - 1), b: Pt = i + 2 > LAST ? [q[0], -p[1]] : at(i + 2), t2 = t * t, t3 = t2 * t;
    const c = (k: 0 | 1): number => 0.5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - b[k]) * t2 + (3 * p[k] - a[k] - 3 * q[k] + b[k]) * t3);
    y += (c(0) - y) * r;
    z += (c(1) - z) * r;
  }
  return [y, Math.max(0, z * NARROW)];
}
/** The surface at (u, d): the height and the half width; behind the cab it settles into the car's own outline. */
function section(u: number, d: number): Pt {
  const p = hull(u, d), s = Math.max(0, Math.min(1, (d - 7.5) / (JOIN - 7.5))), k = s * s * (3 - 2 * s);
  if (k === 0) return p;
  const end = hull(u, JOIN), car = carAt(u);
  return [p[0] + (car[0] - end[0]) * k, Math.max(0, p[1] + (car[1] - end[1]) * k)];
}

const ROWS: readonly number[] = [0, 0.008, 0.03, 0.09, 0.2, 0.36, 0.52, 0.65, 0.85, 1.04, 1.16, 1.5, 1.9, 2.3, 2.75, 3.2, 3.65, 4.1, 4.6, 5.15, 5.7, 6.3, 7, 7.8, 8.7, 9.7, 10.8, JOIN];
const COLS: readonly number[] = [0, 0.2, 0.4, 0.6, 0.8, 1, 4 / 3, 5 / 3, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9];
/** A height inside the nose at d. */
const core = (d: number): number => FOLDS[5]!.y(d) + 0.1;
export const CHART = new NoseChart({ section, uMax: LAST, rows: ROWS, cols: COLS, core });

// ---------------------------------------------------------------------------
// the paint: outlines on the visor as [d, real z], on the flanks as [d, y], laid into the chart

const onVisor = (t: readonly Pt[]): Pt[] => t.map(([d, z]): Pt => [CHART.uAtZ(d, z * NARROW), d]);
const onFlank = (t: readonly Pt[]): Pt[] => t.map((p) => CHART.ofSide(p));
/** The chart place nearest to a measured point. */
function near(d: number, y: number, z: number): Pt {
  let best = 0, least = 1e9;
  for (let i = 0; i <= 900; i++) {
    const p = section(i / 100, d), q = (p[0] - y) ** 2 + (p[1] - z * NARROW) ** 2;
    if (q < least) { least = q; best = i / 100; }
  }
  return [best, d];
}

/** The red line: its outer edge round the visor's foot, and how wide it is behind that, thinning out over the cab window. */
const LINE_OUT: readonly Pt[] = [[1.1, 0], [1.115, 0.16], [1.17, 0.31], [1.275, 0.43], [1.44, 0.523]];
const LINE_IN: readonly Pt[] = [[1.235, 0], [1.25, 0.15], [1.3, 0.285], [1.4, 0.392], [1.55, 0.475], [1.76, 0.532]];
const LINE_W: readonly Pt[] = [[1.76, 0.06], [2.2, 0.05], [4, 0.044], [5.5, 0.038], [7.1, 0.004]];
/** The windscreen's rubber from the middle of its foot round the corner to the middle of its arched head: 2.8 m long, 1.4 m across. */
const SCREEN: readonly Pt[] = [[2.6, 0], [2.61, 0.18], [2.66, 0.36], [2.75, 0.5], [2.93, 0.585], [3.2, 0.62], [3.75, 0.645], [4.336, 0.678], [4.7, 0.69], [4.92, 0.665], [5.06, 0.585], [5.16, 0.42], [5.22, 0.22], [5.24, 0]];
/** The headlamp: a long kite from its point low at the front to the one at the rear. */
const LAMP: readonly Pt[] = [[2.486, 2.064], [3.073, 2.261], [3.55, 2.44], [3.64, 2.46], [4.452, 2.48], [4.198, 2.396], [3.656, 2.238], [2.93, 2.122]];
/** The cab window behind it: its slanting upper edge, the leaning rear end, the kinked foot. */
const CAB_WINDOW: readonly Pt[] = [[4.01, 2.564], [4.65, 2.765], [5.35, 2.965], [6, 3.115], [6.52, 3.228], [6.58, 3.21], [5.74, 2.77], [5.66, 2.73], [4.972, 2.568]];

/** The wedge: its upper edge from the point 1.5 m back until it thins out over the band 7.9 m back; the stripe's upper edge joins it. */
const WEDGE_TOP: readonly Pt[] = [[1.507, 1.122], [1.978, 1.343], [2.45, 1.545], [2.98, 1.755], [3.599, 1.942], [4.336, 2.122], [4.925, 2.24], [5.22, 2.307], [5.956, 2.437], [6.693, 2.523], [7.429, 2.581], [7.901, 2.612]];
const CREASE: readonly Pt[] = [[1.507, 1.122], [2.568, 1.246], [3.363, 1.341], [4.336, 1.409], [5.22, 1.46], [6.324, 1.524], [7.8, 1.582], [8.9, 1.61], [10.744, 1.635], [JOIN, SIDES.red[0]]];
/** The white rim round the window band: its point, its upper edge, its foot on the red. */
const WHITE_TOP: readonly Pt[] = [[3.34, 1.402], [3.7, 1.6], [4.041, 1.735], [4.63, 1.965], [5.22, 2.16], [5.956, 2.333], [6.869, 2.49], [7.6, 2.578], [8.3, 2.64]];
const WHITE_LOW: readonly Pt[] = [[3.34, 1.402], [4.335, 1.5], [5.5, 1.585], [6.4, 1.637], [7.6, 1.695], [9, 1.73], [JOIN, SIDES.red[1]]];
/** The dark window band in it. */
const BAND_TOP: readonly Pt[] = [[3.645, 1.482], [4.041, 1.672], [4.63, 1.904], [5.22, 2.109], [5.956, 2.287], [6.869, 2.451], [7.6, 2.556], [8.3, 2.64], [9.639, 2.735], [10.744, 2.765], [JOIN, SIDES.band[1]]];
const BAND_LOW: readonly Pt[] = [[3.645, 1.482], [4.335, 1.555], [5.51, 1.65], [6.4, 1.695], [7.577, 1.762], [9.05, 1.8], [JOIN, SIDES.white[1]]];
/** The three slanted panes in the band: foot front, head front, head rear, foot rear. */
const PANES: ReadonlyArray<readonly Pt[]> = [
  [[5.56, 1.7], [5.93, 2.2], [6.77, 2.365], [6.55, 1.785]],
  [[7.34, 1.8], [7.58, 2.437], [9.0, 2.56], [8.8, 1.85]],
  [[9.61, 1.895], [9.82, 2.614], [11.26, 2.641], [11.04, 1.922]],
];
/** The cap's seam: a smooth ring from the middle of its top to the middle of its foot. */
const SEAM: readonly Pt[] = curve([[0, 0.461], [CHART.uAtZ(0.485, 0.22), 0.485], near(0.549, 1.385, 0.42), near(0.6, 1.3, 0.56), near(0.632, 1.199, 0.68), near(0.642, 1.08, 0.75), near(0.638, 0.985, 0.79), near(0.636, 0.87, 0.765), near(0.625, 0.765, 0.715), near(0.579, 0.657, 0.588), near(0.515, 0.6, 0.45), [8, 0.462], [LAST, 0.455]], 3);
/** The leading bogie's opening in the skirt: its slanting front edge [d, y], the level valance. */
const OPENING: readonly Pt[] = [[3.94, 0.17], [4.02, 0.3], [4.1, 0.41], [4.22, 0.53], [4.41, VALANCE], [7.8, VALANCE], [7.82, 0.61], [7.9, 0.27]];
export const NOSE_BAY: Pt = [3.94, 7.9];

const HOLE = "hole";
/** The smart livery's ribbon and the red one's wedge are the two differences of the paint. */
export interface NosePaint { number: string; ribbon?: ReadonlyArray<{ mat: string; top: readonly Pt[]; low: readonly Pt[] }> }

const zero = (p: Pt): Pt => [0, p[1]];
/** A ring's pieces about its middle. */
const fan = (ring: readonly Pt[]): Pt[][] => { const c = shrunk(ring, 0)[0]!; return ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]); };
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
/** A polygon's corners rounded by r of the way along its shorter sides. */
function rounded(poly: readonly Pt[], r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const a = poly[(i + poly.length - 1) % poly.length]!, b = poly[(i + 1) % poly.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = mix(p, a, Math.min(0.45, r / la)), s = mix(p, b, Math.min(0.45, r / lb));
    for (let k = 0; k <= n; k++) { const t = k / n; out.push([(1 - t) ** 2 * q[0] + 2 * t * (1 - t) * p[0] + t * t * s[0], (1 - t) ** 2 * q[1] + 2 * t * (1 - t) * p[1] + t * t * s[1]]); }
  });
  return out;
}
/** A polygon moved in (or out) by `w` metres, seen from the side. */
function inset(poly: readonly Pt[], w: number): Pt[] {
  const n = poly.length, area = poly.reduce((s, p, i) => s + p[0] * poly[(i + 1) % n]![1] - poly[(i + 1) % n]![0] * p[1], 0), g = area > 0 ? 1 : -1;
  return poly.map((p, i): Pt => {
    const a = poly[(i + n - 1) % n]!, b = poly[(i + 1) % n]!, la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n0: Pt = [(-(p[1] - a[1]) / la) * g, ((p[0] - a[0]) / la) * g], n1: Pt = [(-(b[1] - p[1]) / lb) * g, ((b[0] - p[0]) / lb) * g], k = Math.max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + ((n0[0] + n1[0]) * w) / k, p[1] + ((n0[1] + n1[1]) * w) / k];
  });
}

/** The nose's paint, the first field over the later ones. */
function fieldsOf(paint: NosePaint): PaintField[] {
  const backs = [1.76, 2.3, 3.2, 4.1, 5.15, 6.3, 7.1];
  const lineOut = [...curve(onVisor(LINE_OUT)), ...[1.66, ...backs].map((d): Pt => [1, d])];
  const lineIn = [...curve(onVisor(LINE_IN)).slice(0, -1), ...backs.map((d): Pt => [1 - edgeAt(LINE_W, d) / (1.06 * CHART.point(1, d)[2]), d])];
  const visor: Pt[] = [...lineIn, [1, 7.12], [1, 9], [1, JOIN]];
  const rubber = curve(onVisor(SCREEN)), glass = curve(onVisor(SCREEN.map(([d, z]): Pt => [d < 3.9 ? 3.9 + (d - 3.9) * 0.978 : 3.9 + (d - 3.9) * 0.965, z * 0.925])));
  const side = (t: readonly Pt[], o: readonly Pt[]): Pt[] => CHART.side(t, o), area = (a: readonly Pt[], b: readonly Pt[]): Pt[][] => strip(side(a, b), side(b, a));
  const ring = (poly: readonly Pt[], w: number, r: number): Pt[][] => fan(onFlank(rounded(inset(poly, w), r, 2)));
  // the lamp's inside: two broad lights in a grey bed, a white strip along the lower edge, a red one along the upper
  const hi = [2.7, 3.073, 3.35, 3.6, 3.95, 4.2].map((d) => CHART.ofSide([d, edgeAt(LAMP.slice(0, 5), d)])), low = [2.7, 3.073, 3.35, 3.6, 3.95, 4.2].map((d) => CHART.ofSide([d, edgeAt([LAMP[0]!, LAMP[7]!, LAMP[6]!, LAMP[5]!, LAMP[4]!], d)]));
  const bar = (k0: number, k1: number, a = 0, b = 6): Pt[][] => between(hi.slice(a, b).map((p, i) => mix(p, low[a + i]!, k0)), hi.slice(a, b).map((p, i) => mix(p, low[a + i]!, k1)));
  const opening = CHART.side(OPENING), floor: Pt[] = opening.map((p): Pt => [LAST, p[1]]);
  return [
    { mat: HOLE, parts: strip(opening, floor) },
    { mat: "seam", parts: line(SEAM, 0.02, 0.5) },
    { mat: "lampHead", parts: [...bar(0.36, 0.74, 1, 3), ...bar(0.4, 0.74, 3, 5), ...bar(0.84, 0.92)] },
    { mat: "lampTail", parts: bar(0.13, 0.2, 2) },
    { mat: "lampBed", parts: bar(0.3, 0.79, 1, 5) },
    { mat: "lampLens", parts: ring(LAMP, 0.026, 0.05) },
    { mat: "paneRim", parts: ring(LAMP, 0, 0.07) },
    { mat: "cabGlass", parts: ring(CAB_WINDOW, 0.016, 0.05) },
    { mat: "screenRim", parts: ring(CAB_WINDOW, -0.006, 0.06) },
    { mat: "screenGlass", parts: between(glass, glass.map(zero)) },
    { mat: "screenRim", parts: between(rubber, rubber.map(zero)) },
    { mat: "gunmetal", parts: between(visor, visor.map(zero)) },
    { mat: "red", parts: between(lineOut, lineIn) },
    ...PANES.flatMap((p): PaintField[] => [{ mat: "glass", parts: ring(p, 0.02, 0.1) }, { mat: "paneRim", parts: ring(p, 0, 0.12) }]),
    { mat: "band", parts: area(BAND_TOP, BAND_LOW) },
    ...(paint.ribbon
      ? [...paint.ribbon.map((r): PaintField => ({ mat: r.mat, parts: area(r.top, r.low) })), { mat: "red", parts: area([[2.9, 1.288], ...BAND_LOW], [[2.9, 1.288], ...CREASE.filter((p) => p[0] > 3)]) }]
      : [{ mat: "white", parts: area([...WHITE_TOP, ...BAND_TOP.filter((p) => p[0] > 8.3)], WHITE_LOW) }, { mat: "red", parts: [...area(WEDGE_TOP, [...CREASE.filter((p) => p[0] < 7.9), [7.901, 1.585]]), ...area([[7.901, SIDES.red[1]], [JOIN, SIDES.red[1]]], [[7.901, 1.585], ...CREASE.filter((p) => p[0] > 8)])] }]),
    { mat: "skirtG", parts: strip([...onFlank([[0.71, 0.46], [0.85, 0.452], [1.04, 0.46], [1.5, 0.5], [2.2, 0.58]]), [6, 3], [6, JOIN]], [[LAST, 0.71], [LAST, 0.85], [LAST, 1.04], [LAST, 1.5], [LAST, 2.2], [LAST, 3], [LAST, JOIN]]) },
  ];
}

// ---------------------------------------------------------------------------
// under and on the skin

/** The height and the half width of the skin's flat facet at (u, d). */
function onFacet(u: number, d: number): Pt {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! <= d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! <= u) j++;
  const u0 = COLS[j]!, u1 = COLS[j + 1]!, d0 = ROWS[i]!, d1 = ROWS[i + 1]!, ku = (u - u0) / (u1 - u0), kd = (d - d0) / (d1 - d0);
  const a = section(u0, d0), c = section(u1, d1), b = ku >= kd ? section(u1, d0) : section(u0, d1);
  const f = (k: 0 | 1): number => (ku >= kd ? a[k] + (b[k] - a[k]) * ku + (c[k] - b[k]) * kd : a[k] + (c[k] - b[k]) * ku + (b[k] - a[k]) * kd);
  return [f(0), f(1)];
}

/** The leading bogie's bay: the skirts' inner faces round the opening, a ceiling, an end wall each way. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), T = 0.045, [a0, b0] = NOSE_BAY;
  const cut = (d: number): number => CHART.ofSide([d, edgeAt(OPENING, d) + 0.001])[0];
  const rows = [...new Set(CHART.side(OPENING).map((p) => p[1]).concat(ROWS.filter((d) => d > a0 && d < b0)))].sort((p, q) => p - q);
  // on the skin's flat facets, so no gap opens at the opening's edge
  const at = (u: number, d: number, s: number, t: number): Vec3 => { const p = onFacet(u, d); return [X(d), p[0], s * (p[1] - t)]; };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  m.scope("bogie bay", () => {
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]!, b = rows[i + 1]!, ca = cut(a), cb = cut(b);
      quad(at(5, a, 1, T), at(5, b, 1, T), at(5, b, -1, T), at(5, a, -1, T), [0, -1, 0]);
      for (const s of [1, -1]) {
        const us: ReadonlyArray<readonly [number, number]> = [[5, 5], [Math.min(6, ca), Math.min(6, cb)], [ca, cb]];
        for (let k = 0; k < 2; k++) {
          const p = us[k]!, q = us[k + 1]!;
          if (q[0] - p[0] > 1e-4 || q[1] - p[1] > 1e-4) quad(at(p[0], a, s, T), at(p[1], b, s, T), at(q[1], b, s, T), at(q[0], a, s, T), [0, 0, -s]);
        }
        quad(at(ca, a, s, T), at(cb, b, s, T), at(cb, b, s, 0), at(ca, a, s, 0), [0, -1, 0]);
      }
    }
    for (const [d, w] of [[a0, -1], [b0, 1]] as const) {
      const us = [5, 6, 7, 8];
      for (let k = 0; k + 1 < us.length; k++) quad(at(us[k]!, d, 1, k ? 0.004 : T), at(us[k]!, d, -1, k ? 0.004 : T), at(us[k + 1]!, d, -1, 0.004), at(us[k + 1]!, d, 1, 0.004), [w * e, 0, 0]);
    }
  });
}

/** The silver lip of the snowplough under the chin, low over the rail: nearly straight across, its corners running back flush into the skirt. [d, real z] of its foot and of its top edge. */
const LIP: readonly Pt[] = [[0.909, 0], [0.94, 0.27], [1.065, 0.49], [1.3, 0.6], [1.6, 0.715], [2.1, 0.86]];
const LIP_TOP: readonly Pt[] = [[1.1, 0], [1.125, 0.24], [1.216, 0.413], [1.46, 0.6], [1.72, 0.7], [2.11, 0.866]];
function plough(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), n = LIP.length, lows: readonly number[] = [0.118, 0.118, 0.12, 0.13, 0.145, 0.164], highs: readonly number[] = [0.275, 0.275, 0.27, 0.25, 0.225, 0.2];
  m.scope("plough", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < n; i++) {
      const row = (k: number): Vec3[] => {
        const low = lows[k]!, high = highs[k]!, [d, z] = LIP[k]!, [dt, zt] = LIP_TOP[k]!, dn = dt + (k === n - 1 ? 0.02 : 0.16), zn = Math.max(0, zt - 0.1);
        return [[X(d), low, s * z * NARROW], [X(dt), high, s * zt * NARROW], [X(dn), high + 0.02, s * zn * NARROW], [X(dn), 0.42, s * zn * NARROW]];
      };
      const p = row(i), q = row(i + 1);
      for (let j = 0; j < 3; j++) {
        const a = p[j]!, b = q[j]!, c = q[j + 1]!, d = p[j + 1]!, v = cross(sub(c, a), sub(d, b)), l = Math.hypot(v[0], v[1], v[2]);
        if (l < 1e-7) continue;
        const k = (j === 1 ? v[1] : dot(v, [e * 0.8, 0, s])) < 0 ? -1 : 1;
        m.facets(j < 2 ? "plough" : "under", [a, b, c, a, c, d], [v[0] * k, v[1] * k, v[2] * k]);
      }
      const a = p[0]!, b = q[0]!;
      m.facets("under", i ? [a, b, [b[0], b[1], 0], a, [b[0], b[1], 0], [a[0], a[1], 0]] : [a, b, [b[0], b[1], 0]], [0, -1, 0]);
    }
  });
}

/** Loose painted triangles laid on the side from [d, y], `proud` off it. */
function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z)), d, z < 0 ? -1 : 1, proud);
  const topDecal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([z, d]) => onTop(z, d, proud)), [e * 0.5, 1, 0]);
  const onSide = (p: Pt, s: number, proud: number): Vec3 => { const q = CHART.ofSide(p); return CHART.off(X, q[0], p[0], s, proud); };
  const poly = (mat: string, s: number, pts: readonly Pt[], proud = 0.005): void => { const v = pts.map((p) => onSide(p, s, proud)), tris: Vec3[] = []; for (let i = 1; i + 1 < v.length; i++) tris.push(v[0]!, v[i]!, v[i + 1]!); m.facets(mat, tris, [0, 0, s]); };
  const rect = (mat: string, s: number, d0: number, d1: number, y0: number, y1: number, proud = 0.005): void => poly(mat, s, [[d0, y0], [d1, y0], [d1, y1], [d0, y1]], proud);
  // the railway's emblem in orange ahead of the windscreen: the open ring, the rail's head, web and foot in it
  m.scope("emblem", () => {
    const d0 = 1.735, a = 0.17, b = 0.145, t = 0.03, ring: Pt[] = [], n = 20;
    const at = (r: number, i: number): Pt => { const w = -0.95 + (i / n) * (Math.PI + 1.9); return [(a - r) * Math.cos(w), d0 + (b - r * 0.8) * Math.sin(w)]; };
    for (let i = 0; i < n; i++) ring.push(at(0, i), at(t, i), at(t, i + 1), at(0, i), at(t, i + 1), at(0, i + 1));
    const bar = (hw: number, a0: number, a1: number, k: number): void => { for (let i = -k; i < k; i++) { const p = (hw * i) / k, q = (hw * (i + 1)) / k; ring.push([p, a0], [q, a0], [q, a1], [p, a0], [q, a1], [p, a1]); } };
    bar(0.06, d0 - 0.022, d0 + 0.014, 2);
    bar(0.022, d0 - 0.158, d0 - 0.022, 1);
    bar(0.11, d0 - 0.19, d0 - 0.158, 3);
    topDecal("orange", ring, 0.006);
  });
  // the cap's halves meet on the centre line, over its top, down the front and under it
  m.scope("cap joint", () => {
    const run: Vec3[] = [], w = 0.005;
    const lines: ReadonlyArray<readonly [number, readonly number[]]> = [[0, [0.455, 0.36, 0.2, 0.09, 0.03, 0.008]], [LAST, [0, 0.008, 0.03, 0.09, 0.2, 0.36, 0.45]]];
    for (const [u, ds] of lines) for (const d of ds) { const p = CHART.point(u, d); run.push([X(p[0]) + e * 0.004, p[1] + (u ? -0.003 : 0.003), 0]); }
    for (let i = 0; i + 1 < run.length; i++) {
      const p = run[i]!, q = run[i + 1]!, a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
      m.facets("seam", [a, b, c, a, c, d], [e, i < 5 ? 0.5 : -0.5, 0]);
    }
  });
  // a row of slits under the cap
  m.scope("chin slits", () => {
    const uAt = (d: number, z: number): number => { let a = 7, b = LAST; for (let i = 0; i < 20; i++) { const k = (a + b) / 2; if (CHART.point(k, d)[2] > z) a = k; else b = k; } return (a + b) / 2; };
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
      const z = 0.02 + i * 0.036, at = (d: number, w: number): Vec3 => CHART.off(X, uAt(d, z + w), d, s, 0.004), a = at(0.55, 0), b = at(0.55, 0.014), c = at(0.6, 0.014), d = at(0.6, 0);
      m.facets("slot", [a, b, c, a, c, d], [e * 0.5, -1, 0]);
    }
  });
  // the wiper: a post at the screen's foot, twin arms leaning to the train's left, the blade up the glass
  m.scope("wiper", () => {
    const foot = CHART.point(0, 2.5)[1], q = -e;
    m.prism("wiperArm", ngon(8, 0.05, 0, X(2.5), 0), foot - 0.03, foot + 0.07);
    m.prism("wiperArm", ngon(6, 0.03, 0, X(2.47), -q * 0.14), foot - 0.05, foot + 0.03);
    for (const z of [0.03, -0.03]) m.rod("wiperArm", onTop(q * z, 2.5, 0.06), onTop(q * (0.42 + z), 3.58, 0.07), 0.014, 5);
    m.rod("wiperArm", onTop(q * 0.375, 3.58, 0.07), onTop(q * 0.475, 3.58, 0.07), 0.018, 5);
    m.rod("wiperArm", onTop(q * 0.43, 3.58, 0.07), onTop(q * 0.44, 3.66, 0.03), 0.014, 5);
    const run: readonly Pt[] = [[0.465, 3.05], [0.455, 3.4], [0.435, 3.8], [0.405, 4.22]];
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(q * run[i]![0], run[i]![1], 0.024), onTop(q * run[i + 1]![0], run[i + 1]![1], 0.024), 0.018, 4);
  });
  m.scope("running number", () => {
    const d0 = 7.5, w = 1.0, h = 0.125, pts = strokeText(number, 0, 0, h, 0.066, 0.0185, false, 0.02);
    const wide = Math.max(...pts.map((p) => p[0]));
    for (const s of [1, -1]) {
      const run = s * e < 0;
      m.facets("lettering", pts.map(([u, v]): Vec3 => onSide([run ? d0 + (u / wide) * w : d0 + w - (u / wide) * w, 1.305 + v], s, 0.006)), [0, 0, s]);
    }
  });
  m.scope("side marks", () => {
    for (const s of [1, -1]) {
      // the shore hatch on the cheek in its rounded frame, the lock in it
      const frame = rounded([[3.35, 0.8], [3.65, 0.8], [3.65, 1.14], [3.35, 1.14]], 0.06, 2), inner = rounded([[3.4, 0.86], [3.6, 0.86], [3.6, 1.04], [3.4, 1.04]], 0.04, 2);
      for (const [r, k] of [[frame, 0.955], [inner, 0.93]] as const) { const q = shrunk(r, k); r.forEach((p, i) => { const j = (i + 1) % r.length; poly("seamThin", s, [p, r[j]!, q[j]!, q[i]!]); }); }
      rect("slot", s, 3.47, 3.53, 0.875, 0.91, 0.007);
      // the slot behind it, the jacking mark, the flap over the valance, the valance's joint and the panel lines in the skirt
      poly("slot", s, rounded([[5.7, 0.87], [6.0, 0.87], [6.0, 0.935], [5.7, 0.935]], 0.03, 2));
      poly("lettering", s, [[6.905, 0.985], [6.985, 0.985], [6.965, 1.075], [6.925, 1.075]]);
      for (const [p, q] of [[[6.29, 0.77], [6.35, 0.855]], [[6.35, 0.855], [7.05, 0.855]], [[7.05, 0.855], [7.12, 0.77]]] as ReadonlyArray<readonly [Pt, Pt]>) poly("seamThin", s, p[1] === q[1] ? [p, q, [q[0], q[1] + 0.009], [p[0], p[1] + 0.009]] : [p, [p[0] + 0.01, p[1]], [q[0] + 0.01, q[1]], q]);
      rect("slot", s, 6.13, 6.145, VALANCE + 0.005, 0.75);
      rect("seamThin", s, 6.15, 7.8, 0.7, 0.712);
      poly("seamThin", s, [[3.042, 0.65], [3.054, 0.65], [3.054, 0.41], [3.042, 0.41]]);
      poly("seamThin", s, [[3.042, 0.41], [3.054, 0.41], [3.054, 0.18], [3.042, 0.18]]);
      for (const [d0, d1, y0, y1] of [[3.68, 3.69, 0.5, 0.68], [3.8, 3.81, 0.5, 0.68], [3.68, 3.81, 0.49, 0.5], [3.68, 3.81, 0.68, 0.69]] as const) rect("seamThin", s, d0, d1, y0, y1);
      rect("slot", s, 7.95, JOIN, 0.75, 0.762, 0.003);
    }
  });
  // the grab rail and the call panel ahead of the door
  m.scope("door marks", () => { for (const s of [1, -1]) { rect("slot", s, 11.83, 11.87, 1.32, 1.6); } });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCr400afNose(m: MeshBuilder, X: At, paint: NosePaint): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(paint), "silver", HOLE));
    bay(m, X);
    plough(m, X);
    details(m, X, paint.number);
  });
}
