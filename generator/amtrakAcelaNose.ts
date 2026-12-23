// The first Acela Express's cab end (docs/models/us-carbodies.md): the cone that slopes from the
// cab roof down to rail level, the bulging nose cover under its lamps, the windscreen, the black
// cab side glazing, the blue smile and the flush skirt, as one painted surface (seriesCab.ts).
// Everything stands d metres behind the nose's tip and y metres above the rail. The figures were
// taken from ten photographs (assets/amtrak-acela/SOURCES.md) whose cameras were solved together
// against the published length, wheel size and truck spacing; the points of the surface agree
// within about 3 cm between the photographs.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block } from "./vehicleParts.ts";
import { ngon } from "./meshBuilder.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { edgeAt, type FacePaint, type SeriesCabFace } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

type Pt = [number, number];

/** Where the body takes over: the seam behind the cab side glazing. */
export const ACELA_JOIN = 4.62;
/** The foot of the body over the trucks (the skirt's top) and the middle of the red line along it. */
export const ACELA_A = 1.04;
export const ACELA_RED = 1.07;
/** The half section [y, half width]: the kink at 1.9 m, the cant, the sloping roof edge. */
export const ACELA_HALF: Pt[] = [[0.3, 1.4], [0.55, 1.47], [ACELA_A, 1.54], [1.9, 1.58], [3.41, 1.48], [4.0, 1.1], [4.1, 1.03], [4.16, 0.95], [4.2, 0.82]];

/** The centre line [y, d]: the tip at 1.15 m, the cover's seam at 1.73 m, the lamps' slope, the brow, the screen, the cab roof. */
const PROFILE: Pt[] = [
  [0.3, 0.5], [0.42, 0.36], [0.55, 0.24], [0.67, 0.16], [0.77, 0.11], [0.9, 0.05], [1.05, 0.01], [1.15, 0], [1.25, 0.02], [1.38, 0.08], [1.55, 0.22], [1.715, 0.41], [1.745, 0.45],
  [1.85, 0.57], [2.08, 0.82], [2.26, 1.01], [2.55, 1.34], [2.6, 1.42], [2.65, 1.58], [3.1, 2.21], [3.46, 2.74], [3.69, 3.15], [3.88, 3.58], [4.03, 4.0], [4.13, 4.35], [4.2, ACELA_JOIN],
];
/** The rows of the surface. */
const ROWS = [0.3, 0.42, 0.55, 0.67, 0.78, 0.9, 1.04, 1.15, 1.3, 1.45, 1.58, 1.715, 1.745, 1.9, 2.08, 2.3, 2.55, 2.65, 2.85, 3.05, 3.25, 3.41, 3.55, 3.7, 3.85, 4.0, 4.1, 4.16, 4.2];

/** A table drawn as a smooth curve through its points (monotone cubics), read at every row: the panels bend evenly, without a facet edge at each figure. */
function smooth(pts: ReadonlyArray<Pt>): Pt[] {
  const n = pts.length;
  const slope = (i: number) => (pts[i + 1]![1] - pts[i]![1]) / (pts[i + 1]![0] - pts[i]![0]);
  const m = pts.map((_, i): number => {
    if (i === 0) return slope(0);
    if (i === n - 1) return slope(n - 2);
    const a = slope(i - 1), b = slope(i);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return ROWS.map((y): Pt => {
    let i = 0;
    while (i < n - 2 && y > pts[i + 1]![0]) i++;
    const a = pts[i]!, b = pts[i + 1]!, h = b[0] - a[0];
    const t = Math.min(1, Math.max(0, (y - a[0]) / h));
    const t2 = t * t, t3 = t2 * t;
    return [y, (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m[i]! + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m[i + 1]!];
  });
}

/** The crease between the front and the flanks [y, half width], and how far the front's edges stand behind its middle. */
const CREASE = smooth([[0.3, 0.45], [0.72, 0.5], [1.08, 0.55], [1.36, 0.64], [1.7, 0.86], [2.0, 0.91], [2.55, 0.94], [3.46, 0.96], [4.0, 0.94], [4.2, 0.77]]);
const BOW = smooth([[0.3, 0.12], [1.2, 0.13], [1.7, 0.19], [2.0, 0.15], [2.55, 0.1], [3.46, 0.05], [4.2, 0]]);
/** Where the flank reaches the body's full width [y, d]: smooth over the cover's seam and the brow. */
const FULL = smooth([[0.3, 4.0], [1.2, 3.85], [1.45, 3.95], [1.7, 4.18], [2.0, 4.38], [2.5, 4.5], [2.9, 4.57], [3.41, 4.6], [4.2, ACELA_JOIN]]);
const DEPTH: Pt[] = ROWS.map((y, i): Pt => [y, Math.max(0, FULL[i]![1] - edgeAt(PROFILE, y) - BOW[i]![1])]);
const CORNER: Pt[] = ROWS.map((y, i): Pt => [y, edgeAt(ACELA_HALF, y) - CREASE[i]![1]]);

/** The lower edge of the blue across the front [half width, y] and along the flank [d, y]. */
const SMILE_FRONT: Pt[] = [[0, 1.92], [0.38, 1.94], [0.66, 2.0], [0.93, 2.105], [1.09, 2.18], [1.2, 2.25]];
const SMILE_SIDE: Pt[] = [[0.6, 1.5], [1.2, 2.1], [1.45, 2.24], [1.97, 2.42], [2.33, 2.58], [2.73, 2.74], [3.15, 2.92], [3.6, 3.1], [4.07, 3.27], [4.6, 3.41], [ACELA_JOIN, 3.415]];
/** The black cab side glazing [d, y]: its lower edge, and the arc over it to the cant at the join. */
const MASK_FOOT: Pt[] = [[1.6, 2.64], [2.1, 2.7], [2.47, 2.77], [2.85, 2.88], [3.15, 2.97], [3.6, 3.13], [4.15, 3.33], [4.6, 3.47], [ACELA_JOIN, 3.475]];
const MASK_ARC: Pt[] = [[1.6, 2.6], [1.78, 2.68], [2.03, 2.87], [2.34, 3.08], [2.7, 3.31], [3.05, 3.54], [3.3, 3.63], [3.6, 3.7], [3.96, 3.71], [4.3, 3.64], [4.51, 3.55], [ACELA_JOIN, 3.44]];
/** The red line falls from the body's foot to the nose cover [d, y]. */
const RED: Pt[] = [[0.1, 0.665], [0.6, 0.72], [1.0, 0.8], [1.5, 0.865], [2.5, 0.96], [3.6, 1.045], [4.2, ACELA_RED]];
/** The skirt's foot from the nose back over the leading truck [d, y]: open below it. */
const FOOT: Pt[] = [[2.3, 0.3], [3.5, 0.48], [3.78, ACELA_A], [ACELA_JOIN, ACELA_A]];

const redY = (d: number) => edgeAt(RED, d);
const smileY = (q: NoseQuery) => Math.max(edgeAt(SMILE_FRONT, Math.abs(q.lat)), edgeAt(SMILE_SIDE, q.d));

/** Inside a convex polygon of [d, y] corners given clockwise with d to the right and y up. */
function within(d: number, y: number, pts: ReadonlyArray<Pt>): boolean {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    const k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (d - a[0]);
    if (Math.abs(k) < 1e-12) continue;
    if (sign === 0) sign = k > 0 ? 1 : -1;
    else if (k * sign < 0) return false;
  }
  return true;
}

/** The cab side windows: the five-cornered main pane, its front edge raked, and the small one ahead of it. */
const SIDE_WINDOW: Pt[] = [[3.6, 3.4], [3.13, 3.38], [2.97, 3.25], [2.99, 2.98], [3.68, 3.2]];
const QUARTER: Pt[] = [[2.9, 3.1], [2.46, 2.95], [2.44, 2.81], [2.9, 2.94]];
/** The marker lamps low on the flank, just above the red line: the window and its two lenses. */
const MARKER: Pt[] = [[1.4, 1.16], [1.5, 1.09], [1.58, 0.95], [1.52, 0.905], [1.08, 0.84], [0.99, 0.85], [1.02, 0.95], [1.2, 1.08]];
const MARKER_WHITE: Pt[] = [[1.22, 1.03], [1.24, 0.915], [1.11, 0.895], [1.1, 0.94]];
const MARKER_RED: Pt[] = [[1.39, 1.085], [1.45, 1.045], [1.49, 0.965], [1.34, 0.935], [1.33, 1.06]];

const flank = (q: NoseQuery) => Math.abs(q.lat) > 0.99;
const pane = (mat: string, name: string, pts: Pt[]): NoseLayer => {
  const ys = pts.map((p) => p[1]);
  return { mat, name, where: { y: [Math.min(...ys), Math.max(...ys)] }, inside: (q) => flank(q) && within(q.d, q.y, pts) };
};

const SCREEN_Y: [number, number] = [2.665, 3.43];

const LAYERS: NoseLayer[] = [
  { mat: "acDark", name: "skirt", where: { y: [0, 1.2] }, inside: (q) => q.y < redY(q.d) },
  { mat: "acBlue", name: "blue band", where: { y: [1.8, 3.8] }, inside: (q) => q.y >= smileY(q) },
  { mat: "acRoof", name: "cab roof", where: { y: [2.6, 9] }, inside: (q) => q.y >= edgeAt(MASK_FOOT, q.d) && (q.y >= 2.6) },
  { mat: "acMask", name: "side glazing", where: { y: [2.6, 3.8] }, inside: (q) => flank(q) && q.y >= edgeAt(MASK_FOOT, q.d) && q.y <= edgeAt(MASK_ARC, q.d) },
  pane("cabGlass", "side pane 1", SIDE_WINDOW),
  pane("cabGlass", "side pane 2", QUARTER),
  // the windscreen's black surround and its two panes, narrower at their foot
  { mat: "rubber", name: "surround 1", where: { face: true, y: [2.6, 3.5] }, inside: (q) => q.y >= 2.625 && q.y <= 3.465 && Math.abs(q.lat) <= 0.92 + (q.y - 2.625) * 0.07 },
  ...[-1, 1].map((s, i): NoseLayer => ({
    mat: "cabGlass", name: `pane ${i + 1}`, where: { face: true, y: SCREEN_Y },
    inside: (q) => q.y >= SCREEN_Y[0] && q.y <= SCREEN_Y[1] && q.lat * s >= 0.045 && q.lat * s <= 0.86 + (q.y - SCREEN_Y[0]) * 0.07,
  })),
  pane("rubber", "marker window", MARKER),
  pane("lampHead", "marker white", MARKER_WHITE),
  pane("lampRed", "marker red", MARKER_RED),
  // open over the leading truck
  { mat: NOSE_HOLE, name: "truck opening", where: { y: [0, ACELA_A] }, inside: (q) => q.d > FOOT[0]![0] && q.y < edgeAt(FOOT, q.d) },
];

// --- things laid on the surface ---------------------------------------------------------------------

const plus = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** u of the surface at d behind the tip and height y on side s (+1 the +Z side): d only grows with |u|. */
function uOfD(n: CabNose, d: number, y: number, s: number): number {
  let [a, b] = [0, 4];
  for (let k = 0; k < 40; k++) {
    const c = (a + b) / 2;
    if (n.at(c, y).d < d) a = c;
    else b = c;
  }
  return (-s * (a + b)) / 2;
}

interface Spot { p: Vec3; n: Vec3 }
const spotU = (n: CabNose, u: number, y: number): Spot => ({ p: n.at(u, y).p, n: n.normal(u, y) });
const spotD = (n: CabNose, s: number, q: Pt): Spot => spotU(n, uOfD(n, q[0], q[1], s), q[1]);

/** A line of width w along the spots, standing `proud` off the surface: a panel seam. */
function seam(m: MeshBuilder, mat: string, spots: Spot[], w: number, proud: number): void {
  const edge = spots.map((q, i): [Vec3, Vec3] => {
    const a = spots[Math.max(0, i - 1)]!, b = spots[Math.min(spots.length - 1, i + 1)]!;
    const t = unit(cross(q.n, unit(plus(b.p, a.p, -1))));
    const o = plus(q.p, q.n, proud);
    return [plus(o, t, w / 2), plus(o, t, -w / 2)];
  });
  for (let i = 0; i + 1 < edge.length; i++) {
    const [a, b] = edge[i]!, [c, d] = edge[i + 1]!;
    m.facets(mat, [a, b, d, a, d, c], spots[i]!.n);
  }
}

/** Points of a polyline no further apart than `step`. */
function finer(pts: ReadonlyArray<Pt>, step: number): Pt[] {
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 1; j <= k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  return out;
}

/**
 * The Acela leaf as bands between an outer and an inner edge, [d, y] in the size it has on the power
 * car's side (measured on photo-acelasideview.jpg): three petals sweeping back from a stem that
 * bows forward. Each band runs from its light end to its dark one.
 */
const LEAF: ReadonlyArray<{ a: Pt[]; b: Pt[] }> = [
  { a: [[18.16, 3.14], [17.97, 3.19], [17.66, 3.14], [17.34, 3.03], [16.98, 2.82], [16.65, 2.56], [16.41, 2.36], [16.22, 2.14]], b: [[18.12, 2.92], [17.9, 2.88], [17.73, 2.84], [17.53, 2.79], [17.19, 2.64], [16.92, 2.46], [16.75, 2.34], [16.61, 2.23]] },
  { a: [[17.99, 2.62], [17.78, 2.6], [17.59, 2.56], [17.38, 2.5], [17.18, 2.43], [16.97, 2.35], [16.79, 2.25], [16.61, 2.17]], b: [[17.61, 2.06], [17.52, 2.02], [17.37, 1.99], [17.23, 1.97], [17.05, 1.965], [16.88, 1.97], [16.73, 1.99], [16.55, 2.03]] },
  { a: [[17.48, 1.9], [17.34, 1.885], [17.2, 1.88], [17.02, 1.885], [16.85, 1.9], [16.7, 1.93], [16.58, 1.98], [16.46, 1.99]], b: [[17.2, 1.6], [17.1, 1.6], [17.02, 1.6], [16.9, 1.63], [16.75, 1.66], [16.63, 1.72], [16.54, 1.78], [16.43, 1.87]] },
  { a: [[17.07, 1.5], [16.78, 1.55], [16.51, 1.65], [16.44, 1.76], [16.39, 1.88], [16.42, 1.99], [16.52, 2.09], [16.61, 2.2]], b: [[16.95, 1.33], [16.71, 1.31], [16.45, 1.44], [16.35, 1.57], [16.28, 1.72], [16.24, 1.86], [16.22, 2.0], [16.22, 2.14]] },
];
const LEAF_TONES = ["acLeafLight", "acLeafLight", "acLeafMid", "acLeafMid", "acLeaf", "acLeaf", "acLeafDark"];

/** The leaf's triangles by paint, moved and scaled so that its box stands at (d0, y0), k times the size on the power car's side. */
export function leafTriangles(d0: number, y0: number, kd: number, ky: number): Array<{ mat: string; tris: Pt[] }> {
  const at = (p: Pt): Pt => [d0 + (p[0] - 16.22) * kd, y0 + (p[1] - 1.31) * ky];
  const out: Array<{ mat: string; tris: Pt[] }> = [];
  LEAF.forEach((band, k) => {
    for (let i = 0; i + 1 < band.a.length; i++) {
      const a = at(band.a[i]!), b = at(band.a[i + 1]!), c = at(band.b[i + 1]!), d = at(band.b[i]!);
      out.push({ mat: k === 3 ? (i < 2 ? "acLeafMid" : i < 4 ? "acLeaf" : "acLeafDark") : LEAF_TONES[i]!, tris: [a, b, c, a, c, d] });
    }
  });
  return out;
}

/** A stroke of width w along an elliptic arc from angle a0 to a1 (degrees), as triangles. */
function arcStroke(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, n: number): Pt[] {
  const out: Pt[] = [];
  const at = (i: number, k: number): Pt => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + (rx + k) * Math.cos(a), cy + (ry + k) * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const a = at(i, -w / 2), b = at(i, w / 2), c = at(i + 1, w / 2), d = at(i + 1, -w / 2); out.push(a, b, c, a, c, d); }
  return out;
}
const bar = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];

/** The round letters of the Acela wordmark in units of the x-height: outline triangles and advance. */
const LETTER_A: Pt[] = [...bar(0.68, 0.85, 0, 0.62), ...arcStroke(0.43, 0.62, 0.335, 0.3, 0, 140, 0.16, 6), ...arcStroke(0.42, 0.29, 0.29, 0.21, 40, 320, 0.16, 9)];
const LETTER_C: Pt[] = arcStroke(0.45, 0.5, 0.36, 0.43, 52, 308, 0.16, 10);
const LETTER_E: Pt[] = [...arcStroke(0.45, 0.5, 0.36, 0.43, 0, 312, 0.16, 11), ...bar(0.15, 0.88, 0.44, 0.57)];
const LETTER_L: Pt[] = [...bar(0.08, 0.25, 0, 1.52)];

/** Triangles of the word "acela" between d0 (front) and d1 with its foot at y0 and an x-height of h, as read on side s. */
export function acelaWord(s: number, d0: number, d1: number, y0: number, h: number): Pt[] {
  const word: Array<[Pt[], number]> = [[LETTER_A, 0.98], [LETTER_C, 0.88], [LETTER_E, 0.98], [LETTER_L, 0.4], [LETTER_A, 0.85]];
  const k = (d1 - d0) / word.reduce((sum, w) => sum + w[1], 0);
  const out: Pt[] = [];
  let x = 0;
  for (const [tris, w] of word) {
    for (const p of tris) { const u = (x + p[0]) * k; out.push([s > 0 ? d1 - u : d0 + u, y0 + p[1] * h]); }
    x += w;
  }
  return out;
}

/** Flat triangles laid on the flank of the nose. */
function onFlank(m: MeshBuilder, n: CabNose, s: number, mat: string, tris: Pt[], proud: number): void {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const q = [spotD(n, s, tris[i]!), spotD(n, s, tris[i + 1]!), spotD(n, s, tris[i + 2]!)];
    m.facets(mat, q.map((t) => plus(t.p, t.n, proud)), q[0]!.n);
  }
}

/** The surface's own columns, u from the viewer's left to right: lines laid along them never cut a corner of its facets. */
const COLS: [number, number, number, number] = [4, 10, 1, 1];
const COLUMNS: number[] = (() => {
  const half = [...Array.from({ length: COLS[0] }, (_, i) => (i + 1) / COLS[0]), ...Array.from({ length: COLS[1] }, (_, i) => 1 + (i + 1) / COLS[1]), 3, 4];
  return [...half.map((u) => -u).sort((a, b) => a - b), 0, ...half];
})();

/** The underside: flat along the skirt's foot, up the slanted end ahead of the truck and over the truck to the join, its edges just inside the skirt. */
function underside(m: MeshBuilder, n: CabNose): void {
  const flat = COLUMNS.filter((u) => n.at(u, FOOT[0]![1]).d < FOOT[0]![0] - 0.02).map((u) => n.at(u, FOOT[0]![1]).p);
  const sections: Pt[] = [[2.3, 0.3], [2.9, 0.39], [3.5, 0.48], [3.64, 0.76], [3.78, ACELA_A], [4.2, ACELA_A], [ACELA_JOIN, ACELA_A]];
  const edge = sections.map((q, i): [Vec3, Vec3] => { const at: Pt = i === 0 ? q : [q[0] - 0.02, q[1] + 0.015]; return [spotD(n, 1, at).p, spotD(n, -1, at).p]; });
  const ring = [edge[0]![0], ...flat, edge[0]![1]];
  for (let i = 1; i + 1 < ring.length; i++) m.facets("truckBlack", [ring[0]!, ring[i]!, ring[i + 1]!], [0, -1, 0]);
  for (let i = 0; i + 1 < edge.length; i++) {
    const [a, b] = edge[i]!, [c, d] = edge[i + 1]!;
    m.facets("truckBlack", [a, b, d, a, d, c], [c[1] > a[1] + 1e-6 ? -1 : 0, -1, 0]);
  }
  // a strip under the joint with the body's floor
  const [e0, e1] = edge[edge.length - 1]!, x = e0[0], z = Math.abs(e1[2]) - 0.03;
  block(m, "truckBlack", x - 0.06, x + 0.06, ACELA_A - 0.004, ACELA_A + 0.03, -z, z);
}

function fittings(m: MeshBuilder, n: CabNose): void {
  m.scope("underside", () => underside(m, n));
  // the red line round the nose, falling with the skirt's top from the body's foot to the cover
  m.scope("red line", () => {
    const line = COLUMNS.map((u): Spot => {
      let y = 0.7;
      for (let j = 0; j < 12; j++) y = redY(n.at(u, y).d);
      return spotU(n, u, y);
    });
    seam(m, "acRed", line, 0.05, 0.008);
  });
  // the nose cover: its seam over the front and down both sides, and the bowed panel edge behind it
  m.scope("nose cover seam", () => {
    const us = Array.from({ length: 13 }, (_, i) => -1.04 + (i * 2.08) / 12);
    seam(m, "acMask", us.map((u) => spotU(n, u, 1.73)), 0.026, 0.005);
    for (const s of [1, -1]) {
      seam(m, "acMask", finer([[0.62, 1.71], [0.6, 1.56], [0.62, 1.28], [0.64, 1.05], [0.63, 0.8], [0.64, 0.6], [0.69, 0.4]], 0.12).map((q) => spotD(n, s, q)), 0.024, 0.005);
      seam(m, "seam", finer([[0.63, 1.7], [0.67, 1.56], [0.72, 1.42], [0.735, 1.29], [0.71, 1.17], [0.66, 1.07]], 0.12).map((q) => spotD(n, s, q)), 0.014, 0.004);
    }
  });
  m.scope("flank panels", () => {
    for (const s of [1, -1]) {
      // the crease's seam from the cover to the brow, the vertical seam and the hatch with its lock
      seam(m, "seam", finer([[1.74, 0.89], [1.97, 0.9], [2.3, 0.915], [2.58, 0.93]], 0.12).map((q) => spotU(n, n.uAt(-s * q[1], q[0]), q[0])), 0.012, 0.004);
      seam(m, "seam", finer([[1.98, 0.93], [1.98, 2.4]], 0.25).map((q) => spotD(n, s, q)), 0.014, 0.004);
      seam(m, "seam", finer([[2.0, 1.31], [2.68, 1.31], [2.66, 2.14], [2.0, 2.0]], 0.35).map((q) => spotD(n, s, q)), 0.014, 0.006);
      const lock = spotD(n, s, [2.12, 1.63]);
      const t = unit(cross([0, 1, 0], lock.n)), v = unit(cross(lock.n, t));
      const ring = (r: number, k: number): Vec3[] => ngon(12, r, 0, 0, 0).map((p): Vec3 => plus(plus(plus(lock.p, lock.n, k), t, p[0]!), v, p[1]!));
      m.slab("seam", ring(0.062, 0.008), [-0.02 * lock.n[0], -0.02 * lock.n[1], -0.02 * lock.n[2]]);
      m.slab("frameSilver", ring(0.05, 0.013), [-0.02 * lock.n[0], -0.02 * lock.n[1], -0.02 * lock.n[2]]);
    }
  });
  m.scope("logo", () => {
    for (const s of [1, -1]) {
      for (const f of leafTriangles(3.88, 2.1, 0.3, 0.265)) onFlank(m, n, s, f.mat, f.tris, 0.01);
      onFlank(m, n, s, "acInk", acelaWord(s, 3.55, 4.5, 1.9, 0.185), 0.01);
    }
  });
  // the brow: the shelf under the windscreen, and the pale frames of the cab side windows
  m.scope("brow", () => seam(m, "acMask", Array.from({ length: 13 }, (_, i) => spotU(n, n.uAt(-1.1 + (i * 2.2) / 12, 2.6), 2.6)), 0.018, 0.005));
  m.scope("side window frames", () => {
    for (const s of [1, -1])
      for (const w of [SIDE_WINDOW, QUARTER]) seam(m, "frameSilver", finer([...w, w[0]!], 0.3).map((q) => spotD(n, s, q)), 0.022, 0.006);
  });
  // four headlights in a row in the blue, each a lens in a thin dark ring
  m.scope("lamps", () => [-0.6, -0.2, 0.2, 0.6].forEach((lat, i) => m.scope(`lamp ${i + 1}`, () => {
    const ring = (r: number): Pt[] => ngon(12, r, 0, 0, 0).map((p): Pt => [p[0]!, p[1]!]);
    n.plate("seam", lat, 2.31, ring(0.108), 0.012, 0.05);
    n.plate("lampHead", lat, 2.31, ring(0.082), 0.018, 0.01);
  })));
  // the wipers, parked outward from their pivots at the brow
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      const at = (lat: number, y: number, k: number): Vec3 => { const f = n.frameAt(s * lat, y); return plus(f.p, f.n, k); };
      m.rod("black", at(0.4, 2.63, 0.03), at(0.72, 3.0, 0.05), 0.016, 6);
      m.rod("black", at(0.5, 2.72, 0.035), at(0.9, 3.27, 0.035), 0.012, 6);
      m.rod("black", at(0.4, 2.63, 0.0), at(0.4, 2.63, 0.05), 0.035, 8);
    }
  });
  m.scope("lettering", () => {
    const text = (word: string, mat: string, y: number, h: number, w: number, stroke: number) => {
      const gap = w * 0.3;
      const tris = strokeText(word, -strokeWidth(word, w, gap) / 2, y, h, w, gap, false, stroke);
      n.decal(mat, tris, 0.016);
    };
    text("2004", "white", 3.53, 0.2, 0.125, 0.03);
    text("AMTRAK", "acInk", 1.565, 0.085, 0.085, 0.017);
    // the travelmark ahead of the word, simplified to its three blades
    for (const [a, w] of [[-0.41, 0.05], [-0.49, 0.045], [-0.56, 0.035]] as Pt[]) n.decal("acInk", [[a - w - 0.04, 1.565], [a - 0.03, 1.565], [a + 0.05, 1.655], [a - w - 0.04, 1.565], [a + 0.05, 1.655], [a - w + 0.04, 1.65]], 0.016);
  });
  // the pilot plate under the nose, hiding the coupler
  m.scope("pilot", () => {
    const x = n.at(0, 1.15).p[0];
    const plan: Pt[] = [[x - 0.98, -0.78], [x - 1.14, -0.78], [x - 1.14, 0.78], [x - 0.98, 0.78], [x - 0.75, 0.45], [x - 0.75, -0.45]];
    m.prism("truckBlack", plan, 0.14, 0.29);
    m.cap("truckBlack", plan, 0.14, false);
    block(m, "truckBlack", x - 2.2, x - 0.96, 0.24, 0.34, -0.7, 0.7);
  });
}

/** The cab face: d from the tip, the body's section from the join on. */
export const ACELA_FACE: SeriesCabFace = {
  dJoin: ACELA_JOIN, dSide: 4.0, roofFrom: 9, cols: COLS, tolerance: 0.03,
  profile: PROFILE,
  corner: CORNER, cornerDepth: DEPTH, bulge: BOW, rows: ROWS,
  panes: [],
  layers: LAYERS,
  // no lowest cap: the fittings' underside closes the nose
  wheelCut: { d: 99, y: 0 },
  fittings,
  lod: { profile: [[0.3, 0.45], [1.15, 0], [1.75, 0.45], [2.62, 1.5], [3.43, 2.7], [4.2, ACELA_JOIN]], corner: [[0.3, 0.9], [2.6, 0.6], [4.2, 0.2]], cornerDepth: [[0.3, 3.4], [2.0, 3.4], [3.41, 1.9], [4.2, 0]], rows: [0.3, 1.15, 2.62, 3.43, 4.2] },
  lodBands: [[0.3, 0.7, "acDark"], [0.7, 2.0, "acSilver"], [2.0, 2.62, "acBlue"], [2.62, 9, "acRoof"]],
  lodGlass: { hw: 0.92, y: [2.62, 3.43] },
};

export const ACELA_FACE_PAINT: FacePaint = { sides: [[0, 9, "acSilver"]], face: [[0, 9, "acSilver"]], roof: "acRoof", skirt: "acDark", S: 9, A: 0, number: "2004" };
