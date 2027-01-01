// The cab of the NS SGM (nlSgm.ts, assets/ns-sgm/SOURCES.md), measured with cameras fitted jointly to
// seven photographs of the class (2133, 2140, 2873, 2976, 2983 and two yellow units; the residual
// 0.6 - 1.9 px). Heights over the rail, d metres behind the crease on the centre line (the tip),
// lateral positions from the centre line. The cab ends just ahead of its door, 1.65 m behind the tip.
//
// What makes it the SGM: a low, upright front bowed in plan, its long corners carrying the outer
// windscreen panes round to the cab door; the crease at 1.75 m over an upright band with two rounded
// lamp housings and a louvred grille; under it the skirt curving back below the body, open in the
// middle over a deep bay in which the Scharfenberg coupler hangs under a wide red cover.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body, just ahead of the cab door. */
export const JOIN = 1.65;
/** The coupling plane ahead of the tip. */
export const REACH = 0.3;
/** The body's section: its underside, the belly line, the shoulder, the roof's own points [half width, y] and the crown. */
export const FLOOR = 0.93;
export const BELLY = 1.0;
export const SHOULDER = 3.3;
export const ROOF: ReadonlyArray<Pt> = [[1.34, 3.36], [1.315, 3.45], [1.22, 3.56], [1.08, 3.66], [0.92, 3.735], [0.6, 3.82], [0.3, 3.87]];
export const CROWN = 3.89;

/** The centre line, d by height: the skirt turned under, the lamp band 3 cm behind the crease, the front leaning back 20 degrees, the ledge, the windscreen, the brow and the dome. */
const PROFILE: Pt[] = [
  [0.53, 0.42], [0.62, 0.35], [0.8, 0.24], [1.07, 0.11], [1.2, 0.07], [1.31, 0.045], [1.455, 0.03], [1.725, 0.03], [1.75, 0], [2.39, 0.24], [2.58, 0.315],
  [2.67, 0.4], [2.72, 0.42], [3.42, 0.64], [3.5, 0.68], [3.6, 0.75], [3.68, 0.85], [3.76, 1.0], [3.82, 1.17], [3.86, 1.38], [CROWN, JOIN],
];
/** The skirt under the body: its half width by height below the body's foot. */
const LOWER: Pt[] = [[0.53, 1.19], [0.68, 1.29], [0.8, 1.335]];
/** The half width, how far the cab stands inside the body, the flat of the front and the corner's depth along the car, by height. */
const HALF: Pt[] = [...LOWER, [0.93, 1.365], [0.96, 1.379], [BELLY, 1.4], [SHOULDER, 1.345], ...ROOF.map(([z, y]): Pt => [y, z]), [CROWN, 0]];
const INSET: Pt[] = [[0.53, 0], [2.3, 0], [2.7, 0.012], [3.24, 0.05], [3.42, 0.055], [3.6, 0.05], [CROWN, 0]];
const FLAT: Pt[] = [[0.53, 0.68], [1.07, 0.87], [1.75, 0.87], [2.3, 0.8], [2.7, 0.72], [3.24, 0.66], [3.42, 0.62], [3.6, 0.52], [3.76, 0.4], [3.86, 0.18], [CROWN, 0]];
const DEPTH: Pt[] = [[0.53, 1.1], [1.07, 1.3], [1.75, 1.28], [2.3, 1.15], [2.7, 1.05], [3.24, 0.86], [3.42, 0.82], [3.6, 0.72], [3.76, 0.55], [3.86, 0.24], [CROWN, 0.001]];
const BULGE: Pt[] = [[0.53, 0.05], [1.75, 0.07], [2.7, 0.06], [3.5, 0.06], [3.86, 0.02], [CROWN, 0]];
const ROWS: number[] = [0.53, 0.62, 0.88, 1.0, 1.07, 1.455, 1.725, 1.75, 2.08, 2.39, 2.58, 2.67, 2.72, 2.95, 3.2, SHOULDER, ...ROOF.map((p) => p[1]), CROWN];

// ---------------------------------------------------------------------------
// the paint's edges

/** The skirt's lower edge on the cab sides, d by height: it rises from the chin to the body's foot. */
const CHIN: Pt[] = [[0.53, 0.42], [0.57, 0.76], [0.61, 1.08], [0.7, 1.35], [0.78, 1.52], [0.88, JOIN + 0.01]];
/** The SGMm's blue front, its lower edge by d: level under the windscreen, then one curve climbing behind the outer pane to the roof's edge over the cab door. */
export const SWEEP: Pt[] = [[0, 2.24], [0.3, 2.26], [0.55, 2.3], [0.8, 2.37], [1.0, 2.47], [1.22, 2.65], [1.43, 2.83], [1.6, 2.97], [1.76, 3.08], [1.9, 3.155], [2.05, 3.21], [2.25, 3.27], [2.45, SHOULDER]];
/** The panes' black frames: the centre one's half width, the outer ones' inner edge, sill and head. */
const PANE = { centre: 0.597, outer: 0.667, y0: 2.69, y1: 3.42, r: 0.07, rim: 0.034 };
/** The outer pane's rear edge on the cab side, d by height: falling forward at its rounded top corner. */
const PANE_BACK: Pt[] = [[2.69, 1.1], [2.76, 1.22], [2.87, 1.31], [3.0, 1.35], [3.12, 1.34], [3.24, 1.27], [3.34, 1.12], [3.42, 0.78]];
/** The brow's upper edge, where the front's colour ends against the roof's: nearly level round the front, then falling behind the outer pane to `foot` at the cab's joint. */
const brow = (q: NoseQuery, foot: number): number => { const y = 3.6 - 0.1 * Math.min(1, (q.lat / 1.31) ** 2), t = Math.min(1, Math.max(0, (q.d - 1.05) / (JOIN - 1.05))); return y + (foot - y) * t; };
/** The coupler bay's opening, half width by height, and its head. */
const BAY_HEAD = 1.313;
const BAY: Pt[] = [[0.53, 0.59], [1.04, 0.56], [BAY_HEAD, 0.536]];
const BAY_BACK = 0.95;

/** How far a corner of radius r pulls an edge in at height y between y0 and y1. */
const pull = (y: number, y0: number, y1: number, r: number): number => { const t = Math.min(y - y0, y1 - y); return t < r ? r - Math.sqrt(Math.max(0, r * r - (r - t) ** 2)) : 0; };
/** Inside a pane, `g` in from its frame's edge. */
const inCentre = (q: NoseQuery, g: number): boolean => q.y > PANE.y0 + g && q.y < PANE.y1 - g && Math.abs(q.lat) < PANE.centre - g - pull(q.y, PANE.y0 + g, PANE.y1 - g, PANE.r - g);
const inOuter = (q: NoseQuery, g: number): boolean => q.y > PANE.y0 + g && q.y < PANE.y1 - g && Math.abs(q.lat) > PANE.outer + g + pull(q.y, PANE.y0 + g, PANE.y1 - g, PANE.r - g) && q.d < edgeAt(PANE_BACK, q.y + g * (q.y > 3.05 ? 0.8 : 0)) - g;
const PANES: readonly [number, number] = [PANE.y0, PANE.y1];

/** The layers every unit has: the panes in their frames, the open bay, the skirt's lower edge. */
const LAYERS: NoseLayer[] = [
  { name: "centre pane frame", mat: "black", where: { face: true, y: PANES }, inside: (q) => inCentre(q, 0) },
  { name: "centre pane", mat: "cabGlass", where: { face: true, y: PANES }, inside: (q) => inCentre(q, PANE.rim) },
  { name: "outer pane frames", mat: "black", where: { y: PANES }, inside: (q) => inOuter(q, 0) },
  { name: "outer panes", mat: "cabGlass", where: { y: PANES }, inside: (q) => inOuter(q, PANE.rim) },
  { name: "coupler bay", mat: NOSE_HOLE, where: { face: true, y: [0.53, BAY_HEAD] }, inside: (q) => q.y < BAY_HEAD && Math.abs(q.lat) < edgeAt(BAY, q.y) },
  { name: "under the skirt", mat: NOSE_HOLE, where: { y: [0.53, 0.88] }, inside: (q) => q.y < 0.88 && q.d > edgeAt(CHIN, q.y) + 0.001 && Math.abs(q.lat) > 0.6 },
];

// ---------------------------------------------------------------------------
// what stands on the face

/** Quads (a, b, c, d in order round each) facing toward `n`. */
function quad(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void { m.facets(mat, [a, b, c, a, c, d], n); }

/** The bay's walls from the skirt's edges back to its bulkhead, and the floor closing the skirt from below. */
function bay(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  const onFace = (lat: number, y: number): Vec3 => n.at(n.uAt(lat, y), y).p;
  const wallYs = [0.53, 0.62, 0.72, 0.87, 1.07, BAY_HEAD - 0.004], yBack = edgeAt(CHIN.map((p): Pt => [p[1], p[0]]), BAY_BACK);
  m.scope("walls", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < wallYs.length; i++) {
      const [ya, yb] = [wallYs[i]!, wallYs[i + 1]!], a = onFace(s * edgeAt(BAY, ya), ya), b = onFace(s * edgeAt(BAY, yb), yb);
      // the wall's foot follows the floor up to the bulkhead
      quad(m, "recess", a, b, [X(BAY_BACK), yb < yBack ? yBack : yb, b[2]], [X(BAY_BACK), ya < yBack ? yBack : ya, a[2]], [0, 0, a[2] > 0 ? -1 : 1]);
    }
    const top = [-1, -0.5, 0, 0.5, 1].map((k): Vec3 => onFace(k * 0.536, BAY_HEAD));
    for (let i = 0; i + 1 < top.length; i++) quad(m, "recess", top[i]!, top[i + 1]!, [X(BAY_BACK), BAY_HEAD, top[i + 1]![2]], [X(BAY_BACK), BAY_HEAD, top[i]![2]], [0, -1, 0]);
    quad(m, "recess", [X(BAY_BACK), yBack, -0.6], [X(BAY_BACK), yBack, 0.6], [X(BAY_BACK), BAY_HEAD, 0.6], [X(BAY_BACK), BAY_HEAD, -0.6], [e, 0, 0]);
  });
  m.scope("floor", () => {
    // the outline of the skirt's foot: across the chin beside the bay, then back along the rising edge
    const foot: Vec3[] = [];
    for (let i = 0; i <= 5; i++) foot.push(onFace(0.59 + (0.53 * i) / 5, 0.53));
    const front = foot.length;
    for (const [y, d] of CHIN.slice(1)) foot.push(sideAtDepth(n, y, Math.min(d, JOIN)));
    for (const s of [1, -1]) for (let i = 0; i + 1 < foot.length; i++) {
      const inner = (p: Vec3): Vec3 => [p[0], p[1], i + 1 < front || (n.s.xTip - e * p[0]) < BAY_BACK ? 0.59 : 0];
      const [a, b] = [foot[i]!, foot[i + 1]!], [c, d] = [inner(b), inner(a)], k = (p: Vec3): Vec3 => [p[0], p[1], s * Math.abs(p[2])];
      quad(m, "under", k(a), k(b), k(c), k(d), [0, -1, 0]);
    }
    // up to the body's own floor behind it
    const last = foot[foot.length - 1]!, z = Math.abs(last[2]);
    quad(m, "under", [last[0], last[1], -z], [last[0], last[1], z], [last[0], FLOOR + 0.005, z], [last[0], FLOOR + 0.005, -z], [-e, 0, 0]);
  });
}
/** The cab side's point at height y, d behind the tip. */
function sideAtDepth(n: CabNose, y: number, d: number): Vec3 {
  let lo = 1, hi = 4;
  for (let i = 0; i < 30; i++) { const u = (lo + hi) / 2; if (n.at(u, y).d < d) lo = u; else hi = u; }
  return n.at((lo + hi) / 2, y).p;
}

/** A thin line across the face at height y from lat a to b, following it. */
function line(n: CabNose, mat: string, a: number, b: number, y: number, w: number, k: number): void {
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) { const p = a + ((b - a) * i) / k, q = a + ((b - a) * (i + 1)) / k; tris.push([p, y], [q, y], [q, y + w], [p, y], [q, y + w], [p, y + w]); }
  n.decal(mat, tris, 0.01);
}

/** A rounded rectangle about its middle, `k` steps a corner. */
function rounded(w: number, h: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [r - w / 2, h / 2 - r, 1], [r - w / 2, r - h / 2, 2], [w / 2 - r, r - h / 2, 3]] as const)
    for (let j = 0; j <= k; j++) { const a = ((a0 + j / k) * Math.PI) / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/** A plain rectangle about its middle. */
const oblong = (w: number, h: number): Pt[] => [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]];

/** The Scharfenberg coupler in its bay: the drawbar, the head with cone, cup and plate, and the wide red cover over it. */
function coupler(m: MeshBuilder, n: CabNose, modern: boolean): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, l0: number, l1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(-e * l0, -e * l1), Math.max(-e * l0, -e * l1));
  const disc = (y: number, lat: number, r: number, d: number): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => [X(d), y + r * Math.sin((Math.PI * i) / 6), -e * lat + r * Math.cos((Math.PI * i) / 6)]);
  m.scope("cover", () => {
    // a half-round lid
    const lid: Pt[] = [[0.28, 1.235], [-0.11, 1.235], [-0.14, 1.27], [-0.14, 1.335], [-0.1, 1.385], [-0.02, 1.41], [0.28, 1.41]];
    m.slab("couplerRed", lid.map(([d, y]): Vec3 => [X(d), y, 0.29]), [0, 0, -0.58]);
  });
  m.scope("head", () => {
    cube("couplerGrey", 0.02, -0.14, 0.86, 1.23, -0.27, 0.27);
    cube("couplerPlate", -0.14, -0.24, 0.87, 1.15, -0.24, 0.2);
    // the original's red connection box beside the cone
    if (!modern) cube("couplerRed", -0.1, -0.255, 0.9, 1.16, 0.02, 0.28);
    m.scope("cone", () => m.slab("couplerGrey", disc(1.0, -0.12, 0.085, -REACH), [X(0.07) - X(0), 0, 0]));
    m.scope("cup", () => m.slab("recess", disc(1.0, 0.09, 0.09, modern ? -0.245 : -0.26), [X(0.02) - X(0), 0, 0]));
    // the electrical coupler hung beside it, the release handle
    if (modern) cube("couplerGrey", 0.0, -0.16, 0.79, 0.85, -0.22, 0.2);
    else { cube("couplerRed", 0.02, -0.2, 0.63, 0.85, -0.42, -0.04); cube("couplerGrey", 0.0, -0.1, 0.64, 0.85, -0.03, 0.18); }
    m.rod("rail", [X(-0.2), 0.93, -e * 0.18], [X(-0.24), 0.73, -e * 0.4], 0.016, 6);
  });
  m.scope("draw bar", () => {
    cube("underframe", 0.93, 0.02, 0.93, 1.1, -0.1, 0.1);
    cube("underframe", 0.93, 0.2, 0.72, 0.92, -0.34, 0.34);
    // the bay's cross beam
    cube("underframe", 0.94, 0.72, 0.62, 0.71, -0.56, 0.56);
  });
  m.scope("hoses", () => {
    for (const [l, y] of [[-0.4, 1.14], [-0.34, 1.05], [0.42, 1.1]] as const) {
      m.rod("hose", [X(0.45), y, -e * l], [X(0.0), y - 0.06, -e * l * 1.12], 0.017, 5);
      m.rod("hose", [X(0.0), y - 0.06, -e * l * 1.12], [X(-0.06), 0.84, -e * l * 0.66], 0.017, 5);
    }
  });
}

/** The SGMm's rear-view mirror: a blue head at the cab window's top, narrowing into its stalk. */
function mirrors(m: MeshBuilder, n: CabNose): void {
  const X = (d: number): number => n.s.e * (n.s.xTip - d);
  const ring = (d0: number, d1: number, z0: number, z1: number): Ring => {
    const [a, b] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], [p, q] = [Math.min(z0, z1), Math.max(z0, z1)];
    return [[a, p], [a, q], [b, q], [b, p]];
  };
  for (const s of [1, -1]) {
    const at = (d0: number, d1: number, z0: number, z1: number): Ring => ring(d0, d1, s * z0, s * z1);
    m.loft("frontBlue", at(0.86, 0.95, 1.33, 1.395), 2.36, at(0.84, 0.97, 1.315, 1.415), 3.04, true);
    m.loft("frontBlue", at(0.82, 1.0, 1.29, 1.45), 3.04, at(0.84, 1.0, 1.295, 1.44), 3.25, true);
    // both parts closed from below
    for (const [r, y] of [[at(0.86, 0.95, 1.33, 1.395), 2.36], [at(0.82, 1.0, 1.29, 1.45), 3.04]] as const) {
      const p = r.map(([x, z]): Vec3 => [x, y, z]);
      quad(m, "frontBlue", p[0]!, p[1]!, p[2]!, p[3]!, [0, -1, 0]);
    }
    // its arm to the cab's corner
    block(m, "frontBlue", Math.min(X(0.87), X(0.94)), Math.max(X(0.87), X(0.94)), 2.44, 2.5, Math.min(s * 1.2, s * 1.35), Math.max(s * 1.2, s * 1.35));
  }
}

function fittings(m: MeshBuilder, n: CabNose, modern: boolean): void {
  m.scope("bay", () => bay(m, n));
  m.scope("coupler", () => coupler(m, n, modern));
  m.scope("grille", () => {
    // the louvres between the housings: six slats before a dark opening
    n.plate("grilleGround", 0, 1.6, rounded(modern ? 0.6 : 0.67, modern ? 0.27 : 0.29, modern ? 0.02 : 0.09), 0.012, 0.03);
    for (let i = 0; i < 6; i++) n.plate("grilleSlat", 0, 1.496 + i * 0.0416, oblong(0.555, 0.022), 0.026, 0.012, { lat: 0, y: 1.6 });
  });
  m.scope("housing brackets", () => { for (const s of [1, -1]) for (const l of [0.6, 0.84]) n.plate("recess", s * l, 1.432, oblong(0.03, 0.04), 0.02, 0.03); });
  m.scope("crease", () => line(n, "creaseLine", -1.2, 1.2, 1.727, 0.014, 12));
  m.scope("marker lamp", () => n.lamp(0, 2.392, 0.105, "lampHead", "black", 12, 0));
  m.scope("washers", () => { for (const s of [0.12, -0.12]) n.plate("black", s, 2.635, oblong(0.035, 0.03), 0.03, 0.03); });
  m.scope("wiper", () => {
    // its arms hang from the brow, the blade upright before the centre pane
    const at = (l: number, y: number, proud: number): Vec3 => { const f = n.frameAt(l, y); return [f.p[0] + f.n[0] * proud, f.p[1] + f.n[1] * proud, f.p[2] + f.n[2] * proud]; };
    n.plate("wiper", 0.03, 3.53, oblong(0.09, 0.05), 0.035, 0.04);
    m.rod("wiper", at(0.02, 3.53, 0.045), at(0.4, 3.1, 0.045), 0.011, 5);
    m.rod("wiper", at(0.06, 3.53, 0.045), at(0.42, 3.13, 0.045), 0.009, 5);
    m.rod("rail", at(0.41, 2.78, 0.028), at(0.41, 3.36, 0.028), 0.015, 5);
  });
  if (!modern) return;
  m.scope("mirrors", () => mirrors(m, n));
}

/** The number low on the skirt's two corners (the SGMm's): written flat, then laid round the corner, where 30 cm along it span 13 cm across. */
function numbers(m: MeshBuilder, n: CabNose, text: string): void {
  m.scope("numbers", () => { for (const from of [-1.28, 1.16]) n.decal("frontNo", strokeText(text, 0, 0.94, 0.085, 0.05, 0.02, false, 0.017).map(([u, v]): Pt => [from + u * 0.45, v]), 0.008); });
}

/** The face of the original unit or, `modern`, of the SGMm with its number on the skirt. */
export function sgmFace(modern: boolean, number: string): SeriesCabFace {
  const housing = (s: number): NonNullable<SeriesCabFace["pods"]>[number] => ({
    lat: s * 0.721, y: 1.603, w: 0.52, h: 0.29, r: 0.09, proud: 0.045, depth: 0.09, mat: "lampPod", lamps: [[-s * 0.121, 0.092, "lampHead"], [s * 0.121, 0.092, "lampRed"]],
  });
  // the front's colour from its lower edge up to the brow (the SGMm's blue; the yellow unit's front is its side's)
  const front: NoseLayer[] = modern
    ? [
      { name: "blue front", mat: "frontBlue", where: { y: [2.2, CROWN] }, inside: (q) => q.y > edgeAt(SWEEP, q.d) },
      { name: "cab roof", mat: "roofCap", where: { y: [3.4, CROWN] }, inside: (q) => q.y > brow(q, 3.45) },
    ]
    : [
      { name: "brow", mat: "yellow", where: { y: [3.25, 3.7] }, inside: (q) => q.y > 3.28 },
      { name: "cab roof", mat: "roofCap", where: { y: [3.3, CROWN] }, inside: (q) => q.y > brow(q, 3.36) },
    ];
  return {
    dJoin: JOIN, dSide: JOIN - 0.02, reach: REACH, first: 3.1, roofFrom: 9, tolerance: 0.035, rowCrossings: true, cols: [4, 6, 1, 1],
    profile: PROFILE, lowerHalf: LOWER, bulge: BULGE, planInset: INSET, cornerDepth: DEPTH, rows: ROWS, openBottom: true,
    corner: [...new Set([...HALF, ...FLAT, ...INSET].map((p) => p[0]))].sort((a, b) => a - b).map((y): Pt => [y, Math.max(0.02, edgeAt(HALF, y) - edgeAt(INSET, y) - edgeAt(FLAT, y))]),
    wrap: true, panes: [], layers: [...front, ...LAYERS], pods: [housing(1), housing(-1)],
    lodGlass: { hw: 1.2, y: [PANE.y0, PANE.y1] },
    fittings: (m, n) => { fittings(m, n, modern); if (modern) numbers(m, n, number); },
  };
}
