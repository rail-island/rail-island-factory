// The cab of the NS DDZ (nlDdz.ts, assets/ns-ddz/SOURCES.md), measured with cameras fitted jointly to six
// photographs of the class (7515, 7526, 7529, 7618, 7620, 7632; the residual 1.0 - 2.5 px). Heights over
// the rail, d metres behind the upright front on the centre line (the tip), lateral positions from the
// centre line, the viewer's right positive.
//
// What makes it the DDZ: an upright yellow front with two wide lamp housings either side of a louvred
// grille, one windscreen from corner to corner in a dark frame, leaning back 14 degrees, the blue band
// with the marker lamp under it and the blue dome over it, rising back over the cab for three metres;
// the yellow sides fold round the front's corners up to the windscreen's frame. Below stand the big
// flat buffer plates, the open bay with the coupler, and the stepped plough round the corners.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body, just ahead of the cab door. */
export const JOIN = 1.4;
/** The coupling plane ahead of the tip: the buffers' plates. */
export const REACH = 0.41;
/** The crown, and the roof's own points over the shoulder [half width, y]: the yellow ends at the sixth. */
export const SHOULDER = 3.45;
export const CROWN = 4.6;
export const ROOF: ReadonlyArray<Pt> = [[1.36, 3.55], [1.31, 3.69], [1.24, 3.82], [1.15, 3.91], [1.04, 4.06], [0.995, 4.126], [0.87, 4.25], [0.715, 4.376], [0.56, 4.47], [0.404, 4.534]];
/** The yellow's upper edge along the roof. */
export const YELLOW_TOP = 4.126;

/** The dome's height on the centre line by d: over the windscreen's brow, back over the cab to the crown 3.8 m behind the tip. */
const DOME: Pt[] = [[0.33, 3.53], [0.42, 3.6], [0.66, 3.76], [1.07, 3.97], [JOIN, 4.1], [1.71, 4.21], [2.2, 4.36], [2.76, 4.5], [3.3, 4.575], [3.8, CROWN]];
/** How far the dome falls toward its sides, by half width squared. */
const DOME_BOW = 0.06;
export const DOME_END = 3.8;
/** The dome's height at d behind the tip, `z` off the centre line. */
export const domeAt = (d: number, z: number): number => (d >= DOME_END ? 9 : edgeAt(DOME, d) - DOME_BOW * z * z);

/** The foot of the face, and the front's own heights: the lean's foot, the blue band, the windscreen's frame, the brow. */
const FOOT = 1.2;
const LEAN = 2.2;
const BAND = 2.17;
const SCREEN: readonly [number, number] = [2.433, 3.37];
const PROFILE: Pt[] = [[FOOT, 0], [LEAN, 0], [2.433, 0.055], [3.37, 0.285], [3.518, 0.32], ...DOME.slice(1, 5).map(([d, y]): Pt => [y, d])];
/** The fold between the front and the sides, its lateral position by height: beside the windscreen, then leaning in with the dome. */
const FOLD: Pt[] = [[FOOT, 1.16], [LEAN, 1.17], [2.433, 1.19], [3.37, 1.262], [3.518, 1.292], [3.6, 1.275], [3.69, 1.247], [3.76, 1.218], [3.82, 1.187], [3.91, 1.132], [3.97, 1.09], [4.035, 1.052], [4.1, 0.95]];
/** The front bows back toward the fold, over the brow as the dome falls to its sides; from there the sides fall back to the body's width 0.6 m behind the tip. */
const BOW: Pt[] = [[3.37, 0.045], [3.518, 0.05], [3.68, 0.09], [3.87, 0.118], [4.05, 0.15]];
const FALL = 1.55;
const ROWS: number[] = [...new Set([FOOT, 1.371, 1.72, BAND, LEAN, 2.28, SCREEN[0], 2.9, SCREEN[1], 3.45, 3.518, 3.55, 3.6, 3.69, 3.76, 3.82, 3.91, 3.97, 4.01, 4.035, 4.055, 4.069, 4.081, 4.09, 4.1])].sort((a, b) => a - b);

/** The body's half width by height, the dome cut over it, as the corner's radius needs it. */
const half = (y: number): number => edgeAt([[FOOT, 1.39], [SHOULDER, 1.385], ...ROOF.slice(0, 4).map(([z, h]): Pt => [h, z]), [4.035, 1.058], [4.1, 0]], y);

/** How far a corner of radius r pulls an edge in at height y between y0 and y1. */
const pull = (y: number, y0: number, y1: number, r: number): number => { const t = Math.min(y - y0, y1 - y); return t < r ? r - Math.sqrt(Math.max(0, r * r - (r - t) ** 2)) : 0; };
/** Inside a rounded rectangle about `lat`. */
const inPane = (q: NoseQuery, lat: number, hw: number, y0: number, y1: number, r: number): boolean => q.y > y0 && q.y < y1 && Math.abs(q.lat - lat) < hw - pull(q.y, y0, y1, r);

/** On the front: inside the fold. */
const front = (q: NoseQuery): boolean => Math.abs(q.lat) < edgeAt(FOLD, q.y) + 0.002;
/** The windscreen's glass, its frame 6 cm wide. */
const inScreen = (q: NoseQuery): boolean => q.y > SCREEN[0] + 0.075 && q.y < SCREEN[1] - 0.065 && Math.abs(q.lat) < edgeAt(FOLD, q.y) - 0.055;

/** The dark panel under the grille, down through the yellow's foot. */
const NOTCH: NoseLayer = { name: "grille foot", mat: "skirtG", where: { face: true, y: [FOOT, 1.371] }, inside: (q) => q.y < 1.371 && Math.abs(q.lat) < 0.38 };

/** The rebuilt front: the dome, the blue band with its rounded lower corners, one windscreen. */
const REBUILT: NoseLayer[] = [
  { name: "dome", mat: "blue", where: { y: [SCREEN[1], 4.1] }, inside: (q) => q.y >= SCREEN[1] && front(q) },
  { name: "band", mat: "blue", where: { face: true, y: [BAND, SCREEN[0]] }, inside: (q) => q.y > BAND && q.y < SCREEN[0] && Math.abs(q.lat) < edgeAt(FOLD, q.y) - 0.005 - pull(q.y, BAND, 9, 0.11) },
  { name: "windscreen frame", mat: "screenFrame", where: { y: SCREEN }, inside: (q) => q.y > SCREEN[0] && q.y < SCREEN[1] && front(q) },
  { name: "windscreen", mat: "cabGlass", where: { face: true, y: SCREEN }, inside: inScreen },
  NOTCH,
];

/** The DD-AR's cab side window on the fold, its rear edge by height, and the dark field round it. */
const SIDE_PANE: Pt[] = [[2.5, 0.86], [2.66, 1.08], [3.2, 1.12], [3.3, 1.08]];
/** The front as built: three panes in a dark mask that runs on round the corners over the cab's side windows, the dome in the roof's grey. */
const AS_BUILT: NoseLayer[] = [
  { name: "dome", mat: "domeG", where: { y: [3.55, 4.1] }, inside: (q) => q.y >= 3.56 },
  { name: "mask", mat: "screenFrame", where: { y: [2.4, 3.4] }, inside: (q) => q.y > 2.4 && q.y < 3.4 && q.d < 1.22 - 0.25 * Math.max(0, 2.75 - q.y) },
  { name: "centre pane", mat: "cabGlass", where: { face: true, y: SCREEN }, inside: (q) => inPane(q, 0, 0.56, 2.5, 3.31, 0.09) },
  { name: "outer panes", mat: "cabGlass", where: { face: true, y: SCREEN }, inside: (q) => inPane({ ...q, lat: Math.abs(q.lat) }, 0.89, 0.25, 2.5, 3.31, 0.09) },
  { name: "side panes", mat: "cabGlass", where: { y: SCREEN }, inside: (q) => q.y > 2.5 && q.y < 3.3 && Math.abs(q.lat) > edgeAt(FOLD, q.y) + 0.035 && q.d < edgeAt(SIDE_PANE, q.y) },
  NOTCH,
];

// ---------------------------------------------------------------------------
// the lower front

const oblong = (w: number, h: number): Pt[] => [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]];

/** A plate's corner: d behind the tip, its lateral position at the top and at the foot, the two heights. */
type Corner = readonly [number, number, number, number, number];
/** The upper skirt with the number: from the front's corner back to the cab door, its rear corner cut round the wheel. */
const UPPER: readonly Corner[] = [[0.1, 1.14, 1.13, 1.198, 0.8], [0.3, 1.27, 1.25, 1.198, 0.795], [0.64, 1.38, 1.355, 1.198, 0.79], [1.12, 1.382, 1.36, 1.198, 0.785], [1.34, 1.383, 1.372, 1.198, 0.9], [1.57, 1.383, 1.376, 1.198, 0.93]];
/** The plough below it, its foot rising toward the wheel. */
const LOWER: readonly Corner[] = [[0.1, 1.13, 1.07, 0.796, 0.275], [0.3, 1.25, 1.18, 0.791, 0.29], [0.64, 1.355, 1.3, 0.786, 0.42], [1.12, 1.36, 1.35, 0.781, 0.7]];
/** The plough's front, [lat, y]: low before the bay, stepped up to the corner. */
const PLOUGH: ReadonlyArray<ReadonlyArray<Pt>> = [[[0.56, 0.25], [0.86, 0.262], [0.86, 0.53], [0.56, 0.51]], [[0.86, 0.262], [1.07, 0.275], [1.13, 0.796], [1.1, 0.796]], [[0.86, 0.262], [1.1, 0.796], [0.86, 0.53]]];

function lowerFront(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(-e * l0, -e * l1), Math.max(-e * l0, -e * l1));
  const at = (d: number, y: number, lat: number): Vec3 => [X(d), y, -e * lat];
  /** The plates round one corner, 3 cm thick, drawn inward. */
  const wrap = (mat: string, s: number, run: readonly Corner[]): void => {
    for (let i = 0; i + 1 < run.length; i++) {
      const [a, b] = [run[i]!, run[i + 1]!];
      m.slab(mat, [at(a[0], a[4], s * a[2]), at(b[0], b[4], s * b[2]), at(b[0], b[3], s * b[1]), at(a[0], a[3], s * a[1])], [i < 2 ? -e * 0.015 : 0, 0, e * s * 0.03]);
    }
  };
  m.scope("skirt", () => { for (const s of [1, -1]) wrap("skirtG", s, UPPER); });
  m.scope("plough", () => {
    for (const s of [1, -1]) {
      wrap("plough", s, LOWER);
      for (const p of PLOUGH) m.slab("plough", p.map(([l, y]): Vec3 => at(0.1, y, s * l)), [-e * 0.04, 0, 0]);
      // the inner end's return and the strut that carries it
      cube("plough", 0.14, 0.75, 0.25, 0.51, s * 0.56, s * 0.59);
      cube("underframe", 0.3, 0.42, 0.5, 1.19, s * 0.6, s * 0.72);
    }
  });
  m.scope("buffers", () => {
    for (const s of [1, -1]) {
      // the plate, its inner edge running in toward the foot, on a round stem
      const plate: Pt[] = [[0.575, 0.884], [1.17, 0.884], [1.2, 0.92], [1.2, 1.17], [1.17, 1.205], [0.7, 1.212], [0.66, 1.17], [0.545, 0.92]];
      m.slab("buffer", plate.map(([l, y]): Vec3 => at(-REACH + 0.005, y, s * l)), [X(-0.33) - X(-REACH), 0, 0]);
      const ring = (d: number, r: number): Vec3[] => Array.from({ length: 10 }, (_, i): Vec3 => at(d, 1.045 + r * Math.sin((Math.PI * i) / 5), s * 0.9 + r * Math.cos((Math.PI * i) / 5)));
      m.slab("bufferStem", ring(-0.33, 0.14), [X(0.0) - X(-0.33), 0, 0]);
      m.slab("bufferStem", ring(0, 0.19), [X(0.5) - X(0), 0, 0]);
      // the worn disc on its face, the tread on its top
      m.facets("bufferWorn", ring(-REACH + 0.001, 0.075).flatMap((_, i, r) => (i > 0 && i + 1 < r.length ? [r[0]!, r[i]!, r[i + 1]!] : [])), [e, 0, 0]);
      cube("bufferStem", -REACH + 0.02, -0.2, 1.212, 1.232, s * 0.74, s * 1.14);
    }
  });
  m.scope("bay", () => {
    // the headstock behind the buffers, the dark bulkhead ahead of the bogie
    cube("underframe", 0.5, 0.72, 0.84, 1.196, -1.12, 1.12);
    cube("recess", 0.6, 0.64, 0.36, 1.19, -1.27, 1.27);
    cube("underframe", 0.2, 0.5, 1.03, 1.14, -0.56, 0.56);
    for (const s of [1, -1]) {
      cube("underframe", 0.08, 0.5, 0.9, 1.19, s * 0.4, s * 0.48);
      // the brake cocks and their brackets on the headstock
      cube("hook", 0.16, 0.24, 1.0, 1.1, s * 0.28, s * 0.38);
      m.rod("hook", at(0.16, 1.05, s * 0.33), at(0.04, 0.99, s * 0.36), 0.026, 6);
      m.slab("hook", [at(0.45, 0.86, s * 0.34), at(0.02, 0.9, s * 0.34), at(0.45, 1.02, s * 0.34)], [0, 0, 0.03]);
    }
  });
  m.scope("coupler", () => {
    // the drawbar, the boxy head with its yellow block, the barrel below it
    cube("underframe", 0.7, -0.05, 0.52, 0.66, -0.11, 0.11);
    cube("coupler", -0.06, -0.34, 0.5, 0.74, -0.25, 0.25);
    cube("couplerPlate", -0.34, -0.38, 0.52, 0.69, -0.22, 0.2);
    cube("couplerYellow", -0.37, -0.395, 0.57, 0.65, -0.2, -0.05);
    cube("coupler", -0.14, -0.39, 0.67, 0.755, -0.02, 0.25);
    cube("bufferWorn", -0.37, -0.4, 0.58, 0.65, 0.1, 0.22);
    for (const s of [1, -1]) cube("hook", 0.05, -0.2, 0.55, 0.68, s * 0.25, s * 0.33);
    m.scope("cone", () => m.slab("couplerPlate", ngon(8, 0.055, 0, 0.1, 0.57).map(([l, y]): Vec3 => at(-REACH, y, l)), [X(0.1) - X(0), 0, 0]));
    m.scope("barrel", () => { for (const s of [1, -1]) { const c = ngon(10, 0.075, 0, X(-0.26), 0.285); m.sweep("hook", "z", c, s * 0.15 - 0.12, c, s * 0.15 + 0.12); } });
    for (const s of [1, -1]) cube("coupler", -0.18, -0.3, 0.29, 0.52, s * 0.14, s * 0.2);
    // the draw hook over it
    m.scope("hook", () => {
      const hook: Pt[] = [[0.25, 0.95], [-0.14, 0.95], [-0.25, 0.93], [-0.3, 0.98], [-0.3, 1.08], [-0.24, 1.14], [-0.16, 1.12], [-0.12, 1.06], [0.25, 1.06]];
      m.slab("hook", hook.map(([d, y]): Vec3 => at(d, y, 0.05)), [0, 0, -e * 0.09]);
    });
  });
  m.scope("hoses", () => {
    // the big hoses looping from the headstock down to the coupler, the brake pipes beside them
    const hose = (pts: ReadonlyArray<readonly [number, number, number]>, r: number): void => { for (let i = 0; i + 1 < pts.length; i++) m.rod("hose", at(...pts[i]!), at(...pts[i + 1]!), r, 6); };
    for (const s of [1, -1]) {
      hose([[0.1, 1.08, s * 0.5], [-0.14, 0.98, s * 0.46], [-0.2, 0.74, s * 0.42], [-0.16, 0.48, s * 0.4], [-0.1, 0.34, s * 0.3]], 0.032);
      hose([[0.1, 1.0, s * 0.32], [-0.12, 0.9, s * 0.33], [-0.18, 0.76, s * 0.2]], 0.02);
    }
    hose([[0.12, 1.1, 0.24], [-0.1, 0.92, 0.36], [-0.12, 0.6, 0.52], [-0.04, 0.34, 0.46]], 0.02);
  });
}

// ---------------------------------------------------------------------------
// what stands on the face

function fittings(m: MeshBuilder, n: CabNose, rebuilt: boolean, number: string): void {
  const at = (l: number, y: number, proud: number): Vec3 => { const f = n.frameAt(l, y); return [f.p[0] + f.n[0] * proud, f.p[1] + f.n[1] * proud, f.p[2] + f.n[2] * proud]; };
  m.scope("lower front", () => lowerFront(m, n));
  m.scope("grille", () => {
    // ten louvres before a dark ground, held at both ends
    n.plate("grilleGround", 0, 1.537, oblong(0.752, 0.332), 0.014, 0.04);
    for (let i = 0; i < 10; i++) n.plate("grilleSlat", 0, 1.389 + i * 0.033, oblong(0.7, 0.014), 0.03, 0.016, { lat: 0, y: 1.537 });
    for (const s of [1, -1]) for (const y of [1.41, 1.665]) n.plate("black", s * 0.4, y, oblong(0.05, 0.025), 0.03, 0.03);
  });
  m.scope("housing feet", () => { for (const s of [1, -1]) for (const l of [0.585, 0.81]) n.plate("lampPod", s * l, 1.37, oblong(0.085, 0.05), 0.05, 0.05); });
  m.scope("marker lamp", () => {
    n.plate("lampPod", 0, 2.297, ngon(12, 0.122, 0, 0, 0), 0.03, 0.05);
    n.lamp(0, 2.297, 0.098, "lampHead", "frameSilver", 12, 0.03);
  });
  m.scope("wipers", () => {
    // both parked left of the middle, each a blade on two arms from its foot in the blue band
    const pair: ReadonlyArray<readonly [Pt, Pt, Pt, Pt]> = [[[-0.9, 2.27], [-0.7, 2.88], [-0.74, 2.52], [-0.66, 3.18]], [[-0.32, 2.27], [-0.56, 2.84], [-0.585, 2.5], [-0.555, 3.28]]];
    for (const [foot, elbow, low, high] of pair) {
      n.plate("wiper", foot[0], foot[1], oblong(0.09, 0.06), 0.03, 0.03);
      for (const k of [-0.03, 0.03]) m.rod("wiper", at(foot[0] + k, foot[1], 0.035), at(elbow[0] + k * 0.4, elbow[1], 0.045), 0.013, 4);
      m.rod("wiper", at(low[0], low[1], 0.022), at(high[0], high[1], 0.022), 0.019, 4);
    }
  });
  m.scope("numbers", () => {
    // white on the skirt's sides, just behind the corner
    const e = n.s.e;
    for (const s of [1, -1]) {
      const tris = strokeText(number, 0, 0.97, 0.1, 0.058, 0.02, false, 0.02).map(([u, v]): Vec3 => [e * (n.s.xTip - (0.72 + (s > 0 ? u : 0.29 - u))), v, -e * s * (1.361 + ((v - 0.79) / 0.408) * 0.022 + 0.008)]);
      m.facets("white", tris, [0, 0, -e * s]);
    }
  });
  if (!rebuilt) return;
  m.scope("old pillars", () => { for (const s of [1, -1]) n.decal("pillarGlass", [[s * 0.46 - 0.022, 2.52], [s * 0.46 + 0.022, 2.52], [s * 0.5 + 0.022, 3.29], [s * 0.46 - 0.022, 2.52], [s * 0.5 + 0.022, 3.29], [s * 0.5 - 0.022, 3.29]], 0.006); });
}

/** The face: the DDZ's or, not `rebuilt`, the DD-AR's as built. */
export function ddzFace(rebuilt: boolean, number: string): SeriesCabFace {
  const rows = ROWS;
  const blueTop = rebuilt ? "blue" : "domeG";
  return {
    dJoin: JOIN, dSide: 1.0, reach: REACH, first: 3.0, roofFrom: 9, tolerance: 0.03, rowCrossings: true, cols: [4, 3, 1, 1],
    profile: PROFILE, corner: rows.map((y): Pt => [y, Math.max(0.02, half(y) - edgeAt(FOLD, y))]), rows,
    reshape: (lat, y, _d) => {
      const fold = edgeAt(FOLD, y), x = Math.max(0, lat - fold), w = Math.max(0.02, half(y) - fold), t = Math.min(1, x / w);
      // the fold is soft below the windscreen, sharp beside and over it
      const soft = y < SCREEN[0] ? 0.35 : 0.12;
      return Math.min(JOIN, edgeAt(PROFILE, y) + edgeAt(BOW, y) * lat * lat + FALL * x * (1 - soft + soft * t));
    },
    bands: () => [[0, 9, "yellow"]], wrap: true, panes: [],
    layers: rebuilt ? REBUILT : AS_BUILT,
    // the wide housings, 0.53 by 0.33 m: the headlight inside, the tail light outside
    pods: [1, -1].map((s) => ({ lat: s * 0.69, y: 1.555, w: 0.53, h: 0.33, r: 0.13, proud: 0.045, depth: 0.09, mat: "lampPod", lamps: [[-s * 0.122, 0.108, "lampHead"], [s * 0.122, 0.108, "lampRed"]] as const })),
    lodBands: rebuilt ? [[0, BAND, "yellow"], [BAND, SCREEN[0], "blue"], [SCREEN[0], SCREEN[1], "screenFrame"], [SCREEN[1], 9, "blue"]] : [[0, 2.4, "yellow"], [2.4, 3.4, "screenFrame"], [3.4, 3.56, "yellow"], [3.56, 9, blueTop]],
    lodGlass: { hw: 1.14, y: [SCREEN[0] + 0.07, SCREEN[1] - 0.07] },
    fittings: (m, n) => fittings(m, n, rebuilt, number),
  };
}
