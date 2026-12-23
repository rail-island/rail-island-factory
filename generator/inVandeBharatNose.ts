// The nose of the Vande Bharat (ICF's 2022 trainset; assets/ir-vande-bharat/SOURCES.md): its
// surface and its paint in both liveries, measured with cameras fitted to nine views
// (docs/models/india-trains.md). Heights above the rail, d metres behind the tip, z across.
//
// The surface stands on a plan curve at every height v: from the centre line a nearly flat front, a
// deep corner and the straight side back to the join with the coach body. The paint is a list of
// fields on a flat chart of it, (u, v), u the way from the centre line along that curve; the skin's
// triangles are cut exactly along the fields' edges, so every edge is as smooth as its own points.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { ngon } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";

/** The coach body's section: half width, belly, shoulder, crown, the side's lean, the hem and the kink over it with their half widths over W, the roof's power. */
export const BODY = { W: 1.62, Y: 1.42, S: 3.34, C: 3.92, lean: 0.97, B: 1.07, A: 1.33, wa: 0.985, wl: 0.914, roofPower: 2.3, arc: 8 } as const;
/** The nose's join with the coach body, behind the tip. */
export const JOIN = 3.5;

/** The centre line, [v, d]: the coupler cover's bulge is the tip, the plate leans back over it, the windscreen and the forehead rise at 40 degrees to the crown (the side elevation photo's silhouette). */
const PROFILE: readonly Pt[] = [
  [0.65, 0.3], [0.74, 0.2], [0.83, 0.12], [0.95, 0.03], [1.1, 0], [1.2, 0.01], [1.33, 0.05], [1.55, 0.14], [1.75, 0.27], [1.93, 0.42],
  [2.1, 0.55], [2.3, 0.72], [2.45, 0.88], [2.7, 1.16], [2.9, 1.43], [3.05, 1.64], [3.24, 1.93], [3.4, 2.15], [3.55, 2.38], [3.7, 2.62], [3.81, 2.84], [3.88, 3.05], [BODY.C, 3.25],
];
/** The nose's lower edge, [d, y]: lowest under the cab's corner, rising to the coach's hem ahead of the bogie. */
const HEM: readonly Pt[] = [[0.9, 0.65], [1.04, 0.69], [1.22, 0.76], [1.39, 0.84], [1.57, 0.93], [1.75, 1.02], [1.93, BODY.B]];
/** The cowl's roof bulging over the coach's just ahead of the join, [d, rise]. */
const RISE: readonly Pt[] = [[2.15, 0], [2.4, 0.03], [2.75, 0.09], [3.0, 0.13], [3.2, 0.13], [3.35, 0.09], [JOIN, 0]];
/** The corner's depth along the car, [v, depth]. */
const DEPTH: readonly Pt[] = [[0.65, 1.35], [1.33, 1.25], [1.9, 1.2], [3.1, 1.2], [3.4, 1.15], [3.55, 1.0], [3.7, 0.8], [3.81, 0.6], [3.88, 0.42], [BODY.C, 0.24]];

/** The body's half width at height y (its own polyline, so that the nose meets it at the join). */
const HALF: readonly Pt[] = [
  [0.65, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W],
  ...Array.from({ length: BODY.arc + 1 }, (_, k): Pt => {
    const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower;
    return k === BODY.arc ? [BODY.C, 0] : [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q];
  }),
];
/** How much of the cowl's rise a height takes. */
const riseShare = (v: number): number => { const t = Math.max(0, Math.min(1, (v - 3.05) / 0.6)); return t * t * (3 - 2 * t); };

/** A point's height at plan height v, d behind the tip: the lowest rows follow the hem, the highest the cowl's rise. */
function heightAt(v: number, d: number): number {
  if (v < BODY.A) { const h = edgeAt(HEM, d); return h + ((BODY.A - h) * (v - 0.65)) / (BODY.A - 0.65); }
  return v + riseShare(v) * edgeAt(RISE, d);
}
/** The plan height of a point at height y, d behind the tip. */
function planHeight(y: number, d: number): number {
  if (y < BODY.A) { const h = edgeAt(HEM, d); return 0.65 + (Math.max(0, y - h) / (BODY.A - h)) * (BODY.A - 0.65); }
  let [lo, hi]: [number, number] = [BODY.A, BODY.C];
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (heightAt(mid, d) < y) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** The plan curve at height v: half width reached, the corner's depth, the centre line's d. */
const plan = (v: number) => ({ hw: Math.max(0.02, edgeAt(HALF, v)), dep: edgeAt(DEPTH, v), d0: edgeAt(PROFILE, v) });
/** z and the depth behind the centre line at corner angle a. */
const around = (hw: number, dep: number, a: number): Pt => [hw * Math.sin(a) ** (2 / 3), dep * (1 - Math.cos(a))];

/** A point of the nose at chart place (u, v): [d, y, z >= 0]. */
export function nosePoint(u: number, v: number): Vec3 {
  const { hw, dep, d0 } = plan(v);
  if (u >= hw + dep) { const d = d0 + u - hw; return [d, heightAt(v, d), hw]; }
  let [lo, hi] = [0, Math.PI / 2];
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2, [z, dd] = around(hw, dep, mid); if (z + dd < u) lo = mid; else hi = mid; }
  const [z, dd] = around(hw, dep, (lo + hi) / 2);
  return [d0 + dd, heightAt(v, d0 + dd), z];
}
/** The chart place of the point z across at height y (on the front and its corners). */
export function ofFront(z: number, y: number): Pt {
  let v = Math.max(0.65, Math.min(BODY.C, y));
  for (let k = 0; k < 12; k++) {
    const { hw, dep, d0 } = plan(v), dd = dep * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, z / hw) ** 3)));
    v = planHeight(y, d0 + dd);
  }
  const { hw, dep } = plan(v);
  return [z + dep * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, z / hw) ** 3))), v];
}
/** The chart place of the point d behind the tip at height y (on the corners and the sides). */
export function ofSide(d: number, y: number): Pt {
  const v = planHeight(y, d), { hw, dep, d0 } = plan(v), dd = Math.max(0, d - d0);
  if (dd >= dep) return [hw + dd, v];
  return [hw * (1 - (1 - dd / dep) ** 2) ** (1 / 3) + dd, v];
}

// ---------------------------------------------------------------------------
// the paint: fields of convex pieces on the chart

export type VbLivery = "whiteBlue" | "saffron";
interface Field { mat: string; parts: Pt[][] }

/** Measured places: [z, y] on the front, [d, y] on the sides. */
const fronts = (pts: readonly Pt[]): Pt[] => pts.map(([z, y]) => ofFront(z, y));
const sides = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]) => ofSide(d, y));

/** A smooth curve through the points (Catmull-Rom), n pieces a span. */
function curve(pts: readonly Pt[], n = 2): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, a, b, q] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (j: 0 | 1): number => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
/** n points along a polyline, evenly by length. */
function spread(pts: readonly Pt[], n: number): Pt[] {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const total = len[len.length - 1]!;
  return Array.from({ length: n }, (_, k): Pt => {
    const s = (total * k) / (n - 1);
    let i = 1;
    while (i + 1 < pts.length && len[i]! < s) i++;
    const f = Math.max(0, Math.min(1, (s - len[i - 1]!) / Math.max(1e-9, len[i]! - len[i - 1]!)));
    return [pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * f, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * f];
  });
}
/** The area between two edges, in convex quads split into triangles. */
function between(a: readonly Pt[], b: readonly Pt[]): Pt[][] {
  const n = Math.max(a.length, b.length), [p, q] = [a.length === n ? a : spread(a, n), b.length === n ? b : spread(b, n)];
  const out: Pt[][] = [];
  for (let i = 0; i + 1 < n; i++) out.push([p[i]!, p[i + 1]!, q[i + 1]!], [p[i]!, q[i + 1]!, q[i]!]);
  return out;
}
/** A line of the given width along a chart polyline. */
function line(pts: readonly Pt[], w: number): Pt[][] {
  const off = (i: number, s: number): Pt => {
    const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [pts[i]![0] - ((q[1] - p[1]) / l) * s, pts[i]![1] + ((q[0] - p[0]) / l) * s];
  };
  return between(pts.map((_, i) => off(i, w / 2)), pts.map((_, i) => off(i, -w / 2)));
}
/** An oval about a chart place. */
const oval = (c0: Pt, a: number, b: number, n: number, tilt = 0): Pt[] => Array.from({ length: n }, (_, i): Pt => {
  const t = (i / n) * 2 * Math.PI, [x, y] = [a * Math.cos(t), b * Math.sin(t)];
  return [c0[0] + x * Math.cos(tilt) - y * Math.sin(tilt), c0[1] + x * Math.sin(tilt) + y * Math.cos(tilt)];
});

/** The black glass panel's edge, [z, y], from the wedge beside the emblem plate up round the forehead's corner to the crown. */
const BLACK: readonly Pt[] = [[0.735, 1.9], [0.84, 2.08], [0.915, 2.31], [0.955, 2.52], [1.0, 2.82], [1.04, 3.05], [1.085, 3.27], [1.105, 3.43], [1.075, 3.55], [1.0, 3.66], [0.87, 3.755], [0.69, 3.825], [0.47, 3.875], [0.23, 3.9], [0, 3.905]];
/** The emblem plate: half its bottom and top edges, [z, y]. */
const PLATE_LOW: readonly Pt[] = [[0, 1.93], [0.4, 1.93], [0.73, 1.905]];
const PLATE_TOP: readonly Pt[] = [[0, 2.28], [0.4, 2.28], [0.65, 2.272], [0.745, 2.235]];
/** The lamp unit: pointed at both ends, its inner edge and its outer one with the bulge round the lamps, [z, y]. */
const LAMP_IN: readonly Pt[] = [[1.17, 2.44], [1.11, 2.34], [1.045, 2.22], [0.985, 2.05], [0.97, 1.86], [0.945, 1.72], [0.925, 1.57]];
const LAMP_OUT: readonly Pt[] = [[1.17, 2.44], [1.18, 2.31], [1.185, 2.2], [1.215, 2.09], [1.25, 1.97], [1.19, 1.85], [1.12, 1.74], [1.02, 1.65], [0.925, 1.57]];
/** The colour band's front edge: from the crown beside the forehead, along the lamp unit and round the coupler cover's corner to its foot. */
const BAND_TOP: readonly Pt[] = [[0.75, 3.985], [0.98, 3.87], [1.15, 3.71], [1.22, 3.55], [1.245, 3.38], [1.245, 3.11], [1.22, 2.73], [1.17, 2.44]];
const BAND_FOOT: readonly Pt[] = [[0.925, 1.57], [0.88, 1.38], [0.875, 1.18], [0.87, 1.0], [0.83, 0.85], [0.78, 0.7], [0.77, 0.6]];
/** Its rear edge, [d, y], from the crown down to the hem. */
const BAND_BACK: readonly Pt[] = [[2.93, 3.95], [2.87, 3.78], [2.73, 3.55], [2.5, 3.29], [2.15, 2.98], [1.86, 2.7], [1.49, 2.4], [1.15, 2.12], [0.87, 1.88], [0.65, 1.62], [0.53, 1.37], [0.49, 1.2], [0.5, 1.02], [0.57, 0.86], [0.7, 0.76], [0.84, 0.66]];

/** The cab's side window, its black surround and the glass in it: [d, y], lower and upper edges from the front point back. */
const CAB_WINDOW: readonly [readonly Pt[], readonly Pt[]] = [[[1.47, 2.23], [2.1, 2.26], [2.54, 2.31], [2.72, 2.42], [2.82, 2.6], [2.96, 2.97]], [[1.47, 2.23], [2.42, 3.05], [2.96, 2.97]]];
const CAB_GLASS: readonly [readonly Pt[], readonly Pt[]] = [[[1.84, 2.32], [2.12, 2.33], [2.5, 2.375], [2.65, 2.46], [2.75, 2.63], [2.88, 2.92]], [[1.84, 2.32], [2.45, 2.975], [2.88, 2.92]]];

/** The saffron livery's arch over the train's name: its stripe's top and bottom edges, [d, y], from the point at the band to the join. */
const ARCH_TOP: readonly Pt[] = [[0.62, 1.52], [0.84, 1.68], [1.14, 1.9], [1.49, 2.06], [1.87, 2.17], [2.3, 2.22], [2.73, 2.215], [3.05, 2.15], [3.28, 2.03], [JOIN, 2.02]];
const ARCH_LOW: readonly Pt[] = [[0.62, 1.52], [0.92, 1.66], [1.26, 1.785], [1.63, 1.865], [2.08, 1.9], [2.65, 1.885], [3.01, 1.8], [3.24, 1.68], [JOIN, 1.67]];
/** The swoosh by the train's name: outer and inner edge, [d, y]. */
const SWOOSH: readonly [readonly Pt[], readonly Pt[]] = [
  [[2.74, 2.075], [2.39, 2.08], [1.95, 2.035], [1.68, 1.952], [1.535, 1.835], [1.58, 1.77], [1.77, 1.723], [1.95, 1.72]],
  [[2.74, 2.068], [2.39, 2.06], [2.01, 2.005], [1.77, 1.923], [1.655, 1.82], [1.71, 1.762], [1.83, 1.729], [1.95, 1.722]],
];
const STRIPE: readonly Pt[] = [[0.93, 1.6], [1.12, 1.71]];

function fieldsOf(livery: VbLivery): Field[] {
  const f: Field[] = [];
  const add = (mat: string, parts: Pt[][]): void => { f.push({ mat, parts }); };
  const centre = (y: number): Pt => ofFront(0, y);
  // the forehead behind the glass: the display with its lit text, the head lamp's dome, a marker each side, the seams
  for (const [a, b] of [[0.03, 0.1], [0.15, 0.17], [0.2, 0.27], [0.31, 0.33]] as const) add("amber", between(fronts([[a, 3.39], [b, 3.39]]), fronts([[a, 3.47], [b, 3.47]])));
  add("display", between(fronts([[0, 3.32], [0.5, 3.32]]), fronts([[0, 3.53], [0.58, 3.53]])));
  add("domeLens", between(fronts([[0, 3.625], [0.2, 3.627], [0.27, 3.65], [0.3, 3.7]]), fronts([[0, 3.875], [0.18, 3.87], [0.27, 3.845], [0.31, 3.8]])));
  add("markerLens", [oval(ofFront(0.78, 3.42), 0.085, 0.07, 12)]);
  add("cabSeam", [
    ...line([centre(3.235), ...fronts([[0.4, 3.235], [0.8, 3.24], [1.078, 3.25]])], 0.02),
    ...line(fronts([[1.05, 3.585], [0.7, 3.62], [0.42, 3.645], [0.385, 3.7], [0.4, 3.8], [0.42, 3.875]]), 0.014),
  ]);
  // the pane: a trapezoid widening toward its top
  add("screenGlass", between([centre(2.41), ...fronts([[0.4, 2.41], [0.8, 2.41], [0.855, 2.45]])], [centre(3.15), ...fronts([[0.45, 3.15], [0.94, 3.15], [0.985, 3.115]])]));
  // the black panel and its wedges down both sides of the plate
  const edge = curve(fronts(BLACK));
  const wedge = 4;
  add("noseBlack", [
    ...between(edge.slice(0, wedge + 1), spread(fronts([[0.735, 1.9], [0.745, 2.235]]), wedge + 1)),
    ...between(edge.slice(wedge), edge.slice(wedge).map((_, i): Pt => (i === 0 ? ofFront(0.7, 2.24) : [0, Math.max(edge[wedge + i]![1], centre(2.24)[1])]))),
    [centre(2.24), ofFront(0.7, 2.24), edge[wedge + 1]!, [0, edge[wedge + 1]![1]]],
  ]);
  // the lamp unit: two lamps under one pointed glass, the joint across its foot, the light line round it
  const lampIn = curve(fronts(LAMP_IN)), lampOut = curve(fronts(LAMP_OUT));
  add("lampHead", [oval(ofFront(1.145, 2.005), 0.085, 0.075, 14)]);
  add("lampTail", [oval(ofFront(1.075, 1.85), 0.085, 0.075, 14)]);
  add("lampRing", [oval(ofFront(1.145, 2.005), 0.108, 0.096, 14), oval(ofFront(1.075, 1.85), 0.108, 0.096, 14)]);
  add("lampTrim", line(fronts([[0.965, 1.83], [1.115, 1.74]]), 0.02));
  add("lampGlass", between(lampIn, lampOut));
  add(livery === "whiteBlue" ? "lampTrim" : "lampEdge", line(lampOut, 0.045));
  // the joints of the coupler cover: down its middle, along the plate's foot, from the lamp's foot to the hem
  const joint = livery === "whiteBlue" ? "jointPale" : "jointDark";
  add(joint, [
    ...line([1.92, 1.6, 1.3, 1.0, 0.8, 0.65].map((y) => ofFront(0, y)), 0.018),
    ...line(fronts([[0, 1.915], [0.4, 1.915], [0.73, 1.89], [0.97, 1.8]]), 0.022),
    ...line(curve([...fronts([[1.115, 1.72]]), ...sides([[0.51, 1.5], [0.485, 1.3], [0.52, 1.08], [0.66, 0.84], [0.84, 0.7]])]), 0.016),
  ]);
  // the band: slim beside the forehead and the lamps, widening round the cover's lower corner
  const front = [...curve(fronts(BAND_TOP)), ...lampOut.slice(1, -1), ...curve(fronts(BAND_FOOT))], back = curve(sides(BAND_BACK));
  // cab window
  add("cabGlass", between(sides(CAB_GLASS[0]), sides(CAB_GLASS[1])));
  add("noseBlack", between(sides(CAB_WINDOW[0]), sides(CAB_WINDOW[1])));
  if (livery === "whiteBlue") {
    add("blue", between(front, back));
    add("blue", between(sides([STRIPE[0]!, [JOIN + 0.05, STRIPE[0]![1]]]), sides([STRIPE[1]!, [JOIN + 0.05, STRIPE[1]![1]]])));
    return f;
  }
  // saffron: the band and the cab's roof behind it one field, the cover below the plate's strip; the arch over the name
  add("orange", between(front, back));
  // the cab's roof, the strip round the forehead left before it
  add("orange", between([ofSide(2.62, 3.27), ...fronts([[1.15, 3.71], [0.98, 3.87], [0.75, 3.965], [0.4, 4.0]]), [0, 3.905]], [ofSide(JOIN + 0.05, 3.27), [6, 3.7], [6, 3.8], [6, BODY.C], [3, BODY.C], [0, BODY.C]]));
  add("orange", between([centre(1.61), ofFront(0.45, 1.61), ofFront(0.9, 1.575), ...curve(fronts(BAND_FOOT))], [centre(1.61), centre(1.5), centre(1.4), centre(1.2), centre(0.9), centre(0.6)]));
  const [top, low] = [curve(sides(ARCH_TOP)), curve(sides(ARCH_LOW))];
  add("orange", between(top, low));
  add("taupe", between(low, sides([[0.57, 1.31], [JOIN + 0.05, 1.31]])));
  add("sideBlack", between([...sides(BAND_BACK.slice(2))], sides(BAND_BACK.slice(2).map(([, y]): Pt => [JOIN + 0.1, y]))));
  return f;
}

/** Cuts a convex polygon by the line a-b: the part on its left and the rest. */
function split(poly: readonly Pt[], a: Pt, b: Pt): [Pt[], Pt[]] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const side = poly.map((p) => dx * (p[1] - a[1]) - dy * (p[0] - a[0]));
  const eps = 1e-7 * (Math.abs(dx) + Math.abs(dy));
  const [left, right]: [Pt[], Pt[]] = [[], []];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, [p, q, s, t] = [poly[i]!, poly[j]!, side[i]!, side[j]!];
    if (s >= -eps) left.push(p);
    if (s <= eps) right.push(p);
    if ((s > eps && t < -eps) || (s < -eps && t > eps)) {
      const k = s / (s - t), c: Pt = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      left.push(c);
      right.push(c);
    }
  }
  return [left, right];
}
const areaOf = (p: readonly Pt[]): number => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Convex pieces with a common edge joined while the whole stays convex: fewer triangles for the same field. */
function joined(pieces: readonly Pt[][]): Pt[][] {
  const out = pieces.map((p) => [...p]);
  const same = (a: Pt, b: Pt): boolean => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const join = (p: readonly Pt[], q: readonly Pt[]): Pt[] | null => {
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) {
      if (!same(p[i]!, q[(j + 1) % q.length]!) || !same(p[(i + 1) % p.length]!, q[j]!)) continue;
      const ring: Pt[] = [];
      for (let k = 0; k < p.length; k++) ring.push(p[(i + 1 + k) % p.length]!);
      for (let k = 2; k < q.length; k++) ring.push(q[(j + k) % q.length]!);
      const turn = (k: number): number => {
        const [a, b, c] = [ring[(k + ring.length - 1) % ring.length]!, ring[k]!, ring[(k + 1) % ring.length]!];
        return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]) + 1e-12);
      };
      if (ring.some((_, k) => turn(k) < -0.004)) return null;
      const lean = ring.filter((_, k) => turn(k) > 0.0008);
      return lean.length > 2 ? lean : ring;
    }
    return null;
  };
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length && !again; j++) {
      const r = join(out[i]!, out[j]!);
      if (r) { out[i] = r; out.splice(j, 1); again = true; }
    }
  }
  return out;
}

/** The rows' plan heights and the columns: the corner's angles by their share of the half width, then the run back to the join. */
const ROWS: readonly number[] = [0.65, 0.8, 0.95, 1.1, 1.2, BODY.A, BODY.Y, 1.6, 1.78, 1.93, 2.1, 2.28, 2.5, 2.72, 2.95, 3.12, 3.24, BODY.S, 3.45, 3.53, 3.61, 3.69, 3.77, 3.83, 3.88, BODY.C];
const SHARES: readonly number[] = [0, 0.22, 0.42, 0.57, 0.69, 0.79, 0.87, 0.93, 0.975];
const RUN: readonly number[] = [0, 0.35, 0.7, 1];

/** The chart place of column j on row v. */
function column(v: number, j: number): number {
  const { hw, dep, d0 } = plan(v);
  if (j < SHARES.length) { const s = SHARES[j]!; return hw * s + dep * (1 - Math.sqrt(1 - s ** 3)); }
  return hw + dep + (JOIN - d0 - dep) * RUN[j - SHARES.length]!;
}

/** The skin: every grid triangle cut by the fields, first the topmost; what is left takes the ground colour. */
function skin(m: MeshBuilder, X: (d: number) => number, livery: VbLivery): void {
  const fields = fieldsOf(livery).map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => {
      const poly = areaOf(p) < 0 ? [...p].reverse() : p, [us, vs] = [poly.map((q) => q[0]), poly.map((q) => q[1])];
      return { poly, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
    }).filter((p) => areaOf(p.poly) > 1e-7),
  }));
  const ground = (v: number): string => (livery === "whiteBlue" ? (v < BODY.A ? "shade" : "white") : v < BODY.A ? "sideLow" : "taupe");
  const found = new Map<string, Vec3[]>();
  const cols = SHARES.length + RUN.length;
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < cols; j++) {
    const [v0, v1] = [ROWS[i]!, ROWS[i + 1]!];
    const [a, b, c, d]: [Pt, Pt, Pt, Pt] = [[column(v0, j), v0], [column(v0, j + 1), v0], [column(v1, j + 1), v1], [column(v1, j), v1]];
    for (const t of [[a, b, c], [a, c, d]] as const) {
      const area = areaOf(t);
      if (area < 1e-7) continue;
      const P = t.map((q) => nosePoint(q[0], q[1]));
      // a chart place in this triangle, on its flat facet
      const at = (q: Pt): Vec3 => {
        const k1 = areaOf([t[0], q, t[2]]) / area, k2 = areaOf([t[0], t[1], q]) / area, k0 = 1 - k1 - k2;
        return [0, 1, 2].map((n) => P[0]![n]! * k0 + P[1]![n]! * k1 + P[2]![n]! * k2) as unknown as Vec3;
      };
      const put = (mat: string, poly: readonly Pt[]): void => {
        const list = found.get(mat) ?? [];
        for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
        found.set(mat, list);
      };
      const [u0, u1] = [Math.min(t[0][0], t[1][0], t[2][0]), Math.max(t[0][0], t[1][0], t[2][0])];
      let rest: Pt[][] = [[...t]];
      for (const f of fields) {
        const near = f.parts.filter((p) => p.u0 < u1 && p.u1 > u0 && p.v0 < v1 && p.v1 > v0);
        if (!near.length || !rest.length) continue;
        const next: Pt[][] = [];
        for (const piece of rest) {
          const inside: Pt[][] = [];
          let left: Pt[][] = [piece];
          for (const { poly } of near) {
            const kept: Pt[][] = [];
            for (const q of left) {
              // is any of it inside at all? (else it stays whole)
              let cut: Pt[] = q;
              for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, poly[k]!, poly[(k + 1) % poly.length]!)[0];
              if (cut.length < 3 || areaOf(cut) < 1e-7) { kept.push(q); continue; }
              inside.push(cut);
              let l: Pt[] = q;
              for (let k = 0; k < poly.length && l.length > 2; k++) {
                const [a1, r1] = split(l, poly[k]!, poly[(k + 1) % poly.length]!);
                if (r1.length > 2 && areaOf(r1) > 1e-7) kept.push(r1);
                l = a1;
              }
            }
            left = kept;
          }
          const gone = inside.reduce((sum, q) => sum + areaOf(q), 0);
          if (gone > areaOf(piece) - 2e-6) put(f.mat, piece);
          else { for (const q of joined(inside)) put(f.mat, q); next.push(...joined(left)); }
        }
        rest = next;
      }
      for (const piece of rest) put(ground((v0 + v1) / 2), piece);
    }
  }
  const e = Math.sign(X(0) - X(1));
  for (const [mat, list] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < list.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k): Vec3 => { const p = list[i + k]!; return [X(p[0]), p[1], s * p[2]]; }) as [Vec3, Vec3, Vec3];
      const n = cross(sub(b, a), sub(c, a));
      const mid: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(2.6), (a[1] + b[1] + c[1]) / 3 - 1.6, (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], dot(n, mid) < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
  // the floor under the cowl, from its lower edge to the centre line
  m.scope("floor", () => {
    const rim: Vec3[] = [];
    for (let j = 0; j < cols; j++) rim.push(nosePoint(column(0.65, j), 0.65));
    for (let j = 0; j + 1 < rim.length; j++) {
      const [p, q] = [rim[j]!, rim[j + 1]!];
      const at = (r: Vec3, z: number): Vec3 => [X(r[0]), r[1], z];
      m.facets("under", [at(p, p[2]), at(q, q[2]), at(q, -q[2]), at(p, p[2]), at(q, -q[2]), at(p, -p[2])].map((v): Vec3 => v), [0, -1, e * 0.01]);
    }
  });
}
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: Vec3, v: Vec3): Vec3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------------------------------------------------------------------------
// what stands on the skin

/** A point `proud` off the skin at chart place (u, v), on side s (u may run negative across the centre line). */
function off(X: (d: number) => number, u: number, v: number, s: number, proud: number): Vec3 {
  const [q, side] = u < 0 ? [-u, -s] : [u, s];
  const h = 0.02, p = nosePoint(q, v);
  const [a, b, c, d] = [nosePoint(Math.max(0, q - h), v), nosePoint(q + h, v), nosePoint(q, v - h), nosePoint(q, Math.min(BODY.C, v + h))];
  let n = cross(sub(b, a), sub(d, c));
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  // outward: ahead of the tip's side or up or out from the axis
  const k = (n[0] * (p[0] - 2.6) + n[1] * (p[1] - 1.6) + n[2] * p[2] < 0 ? -1 : 1) / l;
  n = [n[0] * k, n[1] * k, n[2] * k];
  return [X(p[0] + n[0] * proud), p[1] + n[1] * proud, side * (p[2] + n[2] * proud)];
}

/** The train's name in Devanagari, strokes on a unit cell a character, [u, v] metres from its start, h tall. */
const NAME: ReadonlyArray<readonly [number, ReadonlyArray<readonly Pt[]>]> = [
  [0.78, [[[0, 1], [0.72, 1]], [[0.58, 1], [0.58, 0]], [[0.58, 0.72], [0.3, 0.8], [0.08, 0.5], [0.3, 0.24], [0.58, 0.4]], [[0.4, 1.28], [0.5, 1.28]]]],
  [0.72, [[[0, 1], [0.66, 1]], [[0.36, 1], [0.34, 0.76], [0.1, 0.56], [0.2, 0.3], [0.48, 0.42], [0.36, 0.2], [0.56, 0]], [[0.4, 1], [0.06, 1.34]]]],
  [0.84, [[[0, 0.94], [0.26, 0.98], [0.26, 0.42], [0.08, 0.32]], [[0.26, 0.42], [0.62, 0.42]], [[0.5, 1], [0.76, 1]], [[0.62, 1], [0.62, 0]]]],
  [0.36, [[[0, 1], [0.3, 1]], [[0.14, 1], [0.14, 0]]]],
  [0.62, [[[0, 1], [0.56, 1]], [[0.1, 0.92], [0.42, 0.8], [0.32, 0.52], [0.1, 0.48], [0.5, 0]]]],
  [0.76, [[[0, 1], [0.72, 1]], [[0.6, 1], [0.6, 0]], [[0.6, 0.62], [0.24, 0.62], [0.1, 0.36], [0.28, 0.1]]]],
];
function nameStrokes(w: number, h: number, t: number): Pt[] {
  const total = NAME.reduce((s, [a]) => s + a, 0), k = w / total, out: Pt[] = [];
  let x = 0;
  for (const [adv, strokes] of NAME) {
    for (const st of strokes) for (let i = 0; i + 1 < st.length; i++) {
      const [a, b]: [Pt, Pt] = [[(x + st[i]![0]) * k, st[i]![1] * h], [(x + st[i + 1]![0]) * k, st[i + 1]![1] * h]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [nx, ny] = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
      out.push([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]);
    }
    x += adv;
  }
  return out;
}

function details(m: MeshBuilder, X: (d: number) => number): void {
  const e = Math.sign(X(0) - X(1));
  // the emblem plate: a panel standing off the cover's top, its upper corners rounded, the railway's round emblem on it
  m.scope("emblem plate", () => {
    const low = spread(fronts(PLATE_LOW), 5), top = spread(fronts(PLATE_TOP), 5), P = 0.03;
    const row = (r: readonly Pt[], proud: number): Vec3[] => [...[...r].reverse().filter((q) => q[0] > 1e-6).map((q) => off(X, q[0], q[1], -1, proud)), ...r.map((q) => off(X, q[0], q[1], 1, proud))];
    const [a, b, a0, b0] = [row(low, P), row(top, P), row(low, -0.01), row(top, -0.01)];
    const quad = (p: Vec3, q: Vec3, r: Vec3, s: Vec3, n: Vec3): void => m.facets("plate", [p, q, r, p, r, s], n);
    for (let i = 0; i + 1 < a.length; i++) {
      quad(a[i]!, a[i + 1]!, b[i + 1]!, b[i]!, [e, 0.6, 0]);
      quad(b[i]!, b[i + 1]!, b0[i + 1]!, b0[i]!, [-e * 0.6, 1, 0]);
      quad(a[i]!, a[i + 1]!, a0[i + 1]!, a0[i]!, [e * 0.6, -1, 0]);
    }
    const z = a.length - 1;
    quad(a[0]!, b[0]!, b0[0]!, a0[0]!, [0, 0, Math.sign(a[0]![2])]);
    quad(a[z]!, b[z]!, b0[z]!, a0[z]!, [0, 0, Math.sign(a[z]![2])]);
    const c0 = ofFront(0, 2.1)[1];
    const disc = (mat: string, r1: number, r0: number, n: number, proud: number): void => {
      const at = (r: number, i: number): Vec3 => { const t = (i / n) * 2 * Math.PI; return off(X, r * Math.cos(t), c0 + r * 0.78 * Math.sin(t), 1, proud); };
      const pts: Vec3[] = [];
      for (let i = 0; i < n; i++) { if (r0 > 0) pts.push(at(r0, i), at(r1, i), at(r1, i + 1), at(r0, i), at(r1, i + 1), at(r0, i + 1)); else if (i > 0 && i + 1 < n) pts.push(at(r1, 0), at(r1, i), at(r1, i + 1)); }
      m.facets(mat, pts, [e, 0.6, 0]);
    };
    disc("emblemRed", 0.15, 0.1, 20, P + 0.006);
    disc("emblemGold", 0.1, 0.06, 16, P + 0.006);
    disc("emblemDark", 0.06, 0, 10, P + 0.006);
    // the plate's four catches
    for (const zc of [-0.6, -0.1, 0.1, 0.6]) {
      const [p, q] = [ofFront(Math.abs(zc), 1.9), ofFront(Math.abs(zc), 1.96)], s = Math.sign(zc);
      m.rod("noseBlack", off(X, p[0], p[1], s, 0.03), off(X, q[0], q[1], s, 0.045), 0.012, 4);
    }
  });
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const at = (z: number, y: number, proud: number): Vec3 => { const q = ofFront(z, y); return off(X, q[0], q[1], s, proud); };
      const [p0, p1, k0, k1] = [at(0.56, 2.26, 0.05), at(0.46, 2.26, 0.05), at(0.74, 2.8, 0.07), at(0.7, 2.83, 0.07)];
      m.rod("wiper", p0, k0, 0.014, 4);
      m.rod("wiper", p1, k1, 0.012, 4);
      m.rod("wiper", at(0.82, 2.39, 0.03), k0, 0.013, 4);
      m.rod("wiper", k0, at(0.7, 3.06, 0.03), 0.013, 4);
    }
  });
  // horns on their posts behind the forehead and the two ventilators over the cab
  m.scope("horns", () => {
    for (const s of [1, -1]) {
      const [x, z, y] = [X(3.3), s * 0.62, 4.17];
      m.rod("hornPost", [x, 3.9, z], [x, y - 0.03, z], 0.035, 8);
      m.rod("horn", [X(3.36), y, z], [X(3.06), y, z], 0.03, 8);
      const [a, b] = [ngon(10, 0.03, 0, z, y), ngon(10, 0.095, 0, z, y)];
      const [x0, x1] = [X(3.08), X(2.94)];
      if (x0 < x1) m.sweep("horn", "x", a, x0, b, x1); else m.sweep("horn", "x", b, x1, a, x0);
      m.rod("horn", [X(3.37), y, z], [X(3.47), y, z], 0.065, 8);
    }
  });
  // the train's name between the swoosh and the flag's bar; on the far side the swoosh stays by the nose
  m.scope("name", () => {
    for (const s of [1, -1]) {
      const at = (d: number, y: number): Vec3 => { const q = ofSide(d, y); return off(X, q[0], q[1], s, 0.007); };
      const put = (mat: string, tris: readonly Pt[]): void => m.facets(mat, tris.map(([d, y]) => at(d, y)), [0, 0, s]);
      // seen from outside the +Z side reads toward the nose, the -Z side away from it
      const run = s * e < 0;
      const dAt = (u: number, d0: number, w: number): number => (run ? d0 + u : d0 + w - u);
      put("logo", between(curve(SWOOSH[0]), curve(SWOOSH[1])).flatMap((t) => t));
      put("logo", nameStrokes(0.86, 0.13, 0.02).map(([u, v]): Pt => [dAt(u, 2.02, 0.86), 1.83 + v]));
      put("logo", strokeText("EXPRESS", 0, 0, 0.05, 0.05, 0.025, false, 0.009).map(([u, v]): Pt => [dAt(u, 1.95, 0.5), 1.74 + v]));
      put("flagOrange", [[2.5, 1.775], [2.88, 1.775], [2.88, 1.8], [2.5, 1.775], [2.88, 1.8], [2.5, 1.8]]);
      put("flagGreen", [[2.5, 1.74], [2.88, 1.74], [2.88, 1.762], [2.5, 1.74], [2.88, 1.762], [2.5, 1.762]]);
    }
  });
}

/** The obstacle deflector under the nose, apart from the cover above it: [y, front d at the middle, d where its side ends, half width, back d]. */
const PLOUGH: ReadonlyArray<readonly [number, number, number, number, number]> = [[0.62, 0.5, 1.05, 1.2, 1.5], [0.42, 0.44, 0.95, 1.22, 1.5], [0.24, 0.3, 0.82, 1.18, 1.5]];
function plough(m: MeshBuilder, X: (d: number) => number): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("plough", () => {
    // half outline of each level: the middle's vee, the corner, the side
    const ring = ([y, f, c0, hw, b]: readonly [number, number, number, number, number]): Vec3[] => [[f, 0], [f + 0.07, 0.55], [f + 0.2, 0.92], [c0, hw], [b, hw]].map(([d, z]): Vec3 => [d!, y, z!]);
    const rings = PLOUGH.map(ring);
    const at = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 4; j++) {
        const [a, b, c, d] = [rings[i]![j]!, rings[i]![j + 1]!, rings[i + 1]![j + 1]!, rings[i + 1]![j]!];
        m.facets(j < 2 ? "ploughMid" : "ploughSide", [at(a, s), at(b, s), at(c, s), at(a, s), at(c, s), at(d, s)], j < 3 ? [e, -0.1, s * 0.6] : [0, -0.1, s]);
      }
      // its top and underside, a dark plate each
      for (const [r, up] of [[rings[0]!, 1], [rings[2]!, -1]] as const) for (let j = 0; j < 4; j++) {
        const [a, b] = [r[j]!, r[j + 1]!];
        m.facets("under", [at(a, s), at(b, s), [X(b[0]), b[1], 0], at(a, s), [X(b[0]), b[1], 0], [X(a[0]), a[1], 0]], [0, up, 0]);
      }
      // the back's web and the brackets up to the frame
      const [x0, x1] = [Math.min(X(1.42), X(1.5)), Math.max(X(1.42), X(1.5))];
      block(m, "under", x0, x1, 0.62, 0.95, s > 0 ? 0.7 : -0.9, s > 0 ? 0.9 : -0.7);
      block(m, "under", Math.min(X(0.8), X(1.5)), Math.max(X(0.8), X(1.5)), 0.62, 0.72, s > 0 ? 0.3 : -0.55, s > 0 ? 0.55 : -0.3);
const back = [[0, 0.62], [1.2, 0.62], [1.22, 0.42], [1.18, 0.24], [0, 0.24]].map(([z, y]) => at([1.5, y!, z!], s));
      m.facets("under", [1, 2, 3].flatMap((k) => [back[0]!, back[k]!, back[k + 1]!]), [-e, 0, 0]);
    }
  });
}

/** The coupler's draft gear and the frame between the deflector and the leading wheels, a pale jointing box on each side. */
function noseFrame(m: MeshBuilder, X: (d: number) => number): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  m.scope("nose frame", () => {
    block(m, "under", ...span(1.55, 2.72), 0.6, 1.0, -0.62, 0.62);
    for (const s of [1, -1]) {
      block(m, "under", ...span(1.75, 2.8), 0.86, 1.03, s > 0 ? 0.62 : -1.38, s > 0 ? 1.38 : -0.62);
      block(m, "caseGrey", ...span(2.05, 2.5), 0.52, 0.86, s > 0 ? 1.02 : -1.3, s > 0 ? 1.3 : -1.02);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawVandeBharatNose(m: MeshBuilder, X: (d: number) => number, livery: VbLivery): void {
  m.scope("nose", () => {
    m.scope("skin", () => skin(m, X, livery));
    details(m, X);
    plough(m, X);
    noseFrame(m, X);
  });
}
