// The cab of the Nightjet's control car Bfmpz (assets/obb-nightjet/SOURCES.md), measured with cameras fitted to
// 80-91 721 side-on, the three-quarter picture at Wien Hbf (its right) and 80-91 713 at Hamburg Hbf (its left),
// which agree within a few centimetres. Heights over the rail, d metres behind the buffer heads, z across.
//
// The centre line: the face's foot at 1.31 m, 0.57 m behind the buffer heads, leaning forward to a sharp crease at
// 2.36 m (0.42 m), then back over the black belt and the flat windscreen (3.42 m, 0.90 m) to the brow (3.76 m,
// 1.30 m) and a long rise to the roof (4.05 m, 3.55 m behind). Every level is nearly straight across, 0.26 m back
// at z 1.04, and turns a tight corner into the cab's side, which tapers 0.1 m a side over its first 2 m. The side
// begins on a line that leans back over the crease: d 0.80 at 2.36 m, 1.22 at 2.95 m, 1.90 at 3.4 m, 2.8 at 3.8 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { ARC, BODY, cells, disc, halfAt, laid, painted, put, rect, ribbon, rounded, strip, type At, type Face, type Field, type Poly } from "./atRailjetSkin.ts";
import { nightWord, plateWord } from "./atNightjetMarks.ts";

/** The body's front wall behind the cab, and the kit's tip, behind the buffer heads. */
export const JOIN = 3.6;
export const REACH = 0.4;
/** The face's foot over the beam, where the blue sides reach down past it to the hem, and the cap's lower edge along the side. */
const FOOT = 1.31;
const HEM_FRONT = 1.27;
const CAP_Y = 3.55;

// ---------------------------------------------------------------------------
// the surface: a level curve at each height

const MIDDLE: Pt[] = [[FOOT, 0.57], [1.5, 0.55], [2.01, 0.476], [2.36, 0.42], [2.4, 0.43], [2.61, 0.519], [2.86, 0.62], [3.13, 0.737], [3.42, 0.9], [3.55, 1.0], [3.68, 1.16], [3.76, 1.3], [3.82, 1.47], [3.87, 1.67], [3.92, 2.0], [3.96, 2.4], [3.985, 2.7], [4.03, 3.2], [BODY.C, 3.55]];
const FOLD: Pt[] = [[FOOT, 1.0], [2.3, 0.86], [2.36, 0.8], [2.5, 0.87], [2.6, 0.95], [2.79, 1.09], [2.95, 1.22], [3.08, 1.33], [3.22, 1.45], [3.3, 1.56], [3.4, 1.86], [3.6, 2.3], [3.8, 2.8], [BODY.C, 3.55]];
/** The side's half width along the car: the cab narrows to the front. */
const TAPER: Pt[] = [[0.74, 1.3], [0.98, 1.32], [1.1, 1.34], [1.4, 1.37], [1.745, 1.402], [2.0, BODY.W]];
const LEVELS: number[] = [FOOT, 2.05, 2.36, 2.61, 2.86, 3.08, ARC[0]![0], 3.35, ARC[1]![0], 3.55, ARC[2]![0], ARC[3]![0], ARC[4]![0], ARC[5]![0], ARC[6]![0], ARC[7]![0], BODY.C];
const BOW = 0.26;
const FRONT_W = 1.04;

const sideZ = (y: number, d: number): number => (halfAt(y) * edgeAt(TAPER, d)) / BODY.W;
function level(y: number): Vec3[] {
  const c = edgeAt(MIDDLE, y), f = edgeAt(FOLD, y), zf = sideZ(y, f), z0 = Math.min(FRONT_W, zf * 0.8), out: Vec3[] = [];
  for (const k of [0, 0.35, 0.7, 1]) { const z = z0 * k; out.push([c + BOW * (z / FRONT_W) * (z / FRONT_W), y, z]); }
  // the corner: on from the front's slope to the side's line
  const a = c + BOW * (z0 / FRONT_W) * (z0 / FRONT_W), b = Math.min(a + (zf - z0) * 0.45, f);
  for (const k of [0.33, 0.66, 1]) { const p = (1 - k) * (1 - k), q = 2 * k * (1 - k), r = k * k; out.push([a * p + b * q + f * r, y, z0 * p + zf * q + zf * r]); }
  for (const k of [0.17, 0.42, 1]) { const d = f + (JOIN - f) * k; out.push([d, y, sideZ(y, d)]); }
  return out;
}
const SKIN: Face[] = cells(LEVELS.map(level), () => "face");
/** The side under the face's foot, down to the hem. */
const LOWER: Face[] = cells([BODY.B, BODY.Y, FOOT].map((y): Vec3[] => [HEM_FRONT, 1.745, 2.0, JOIN].map((d): Vec3 => [d, y, sideZ(y, d)])), () => "face");
const WALL: Face[] = [...SKIN, ...LOWER];

// ---------------------------------------------------------------------------
// what is painted on it, seen from ahead: [z, y] on one half

const across = (edge: Poly): Poly[] => { const out: Poly[] = []; for (let i = 0; i + 1 < edge.length; i++) { const a = edge[i]!, b = edge[i + 1]!; out.push([[-0.1, a[1]], [a[0], a[1]], [b[0], b[1]], [-0.1, b[1]]]); } return out; };
/** The black cap's edge up the corner pillar, from the crease to the brow. */
const CAP: Pt[] = [[1.1, 2.35], [1.165, 2.53], [1.21, 2.75], [1.25, 2.98], [1.275, 3.17], [1.285, 3.33], [1.3, 3.44], [1.345, CAP_Y]];
const PANE: Poly = [[0.05, 2.59], [1.0, 2.585], [1.035, 2.62], [1.045, 3.36], [1.01, 3.4], [0.05, 3.41]];
/** The slanted lamp cluster and the black louvred panel between the clusters, its top edge sagging to the middle. */
const CLUSTER: Poly = [[1.01, 1.535], [1.285, 1.55], [1.305, 2.04], [1.04, 2.0]];
const GRILLE: Poly[] = [[[-0.1, FOOT - 0.1], [1.0, FOOT - 0.1], [1.0, 1.98], [0.3, 1.91], [-0.1, 1.91]]];
const FRONT: Field[] = [
  { mat: "lampPane", polys: [CLUSTER] }, { mat: "screenGlass", polys: [PANE] }, { mat: "cap", polys: [...across(CAP), rect(-0.1, 1.6, CAP_Y, 4.2)] }, { mat: "louvre", polys: GRILLE },
];

// ---------------------------------------------------------------------------
// what is painted on the side, [d, y]

/** The black field ahead of the cab window, coming to a point behind the corner pillar; the window itself stands in its own frame behind it. */
const FIELD: Poly[] = strip([[1.45, 2.41], [1.47, 2.23], [1.74, 2.29], [2.15, 2.37], [2.52, 2.44], [2.6, 2.5]], [[1.45, 2.42], [1.49, 2.53], [1.55, 2.65], [1.64, 2.81], [1.74, 2.97], [1.78, 3.04], [1.88, 3.12], [2.01, 3.19], [2.15, 3.23], [2.6, 3.25]]);
/** The red swoosh over the bogie and the dark grey wedge in it, on to the door. */
const RED_TOP: Pt[] = [[1.95, 1.09], [1.98, 1.18], [2.12, 1.28], [2.5, 1.43], [2.85, 1.59], [3.09, 1.68], [3.65, 1.87], [4.13, 1.98], [4.53, 2.08], [4.93, 2.17], [5.33, 2.23], [5.72, 2.26], [6.2, 2.265]];
const RED_FOOT: Pt[] = [[1.95, 1.08], [1.99, 1.03], [2.1, 0.99], [2.2, 0.9], [6.2, 0.9]];
const GREY_TOP: Pt[] = [[3.82, 1.33], [3.89, 1.43], [4.13, 1.53], [4.53, 1.65], [4.93, 1.77], [5.33, 1.85], [5.72, 1.885], [6.2, 1.885]];
const GREY_FOOT: Pt[] = [[3.82, 1.32], [3.88, 1.25], [4.05, 1.21], [4.77, 1.19], [5.56, 1.15], [6.2, 1.12]];
/** The side's fields as far as the first door, the first holding a place painting it. */
export const SIDE_FIELDS: Field[] = [{ mat: "greyD", polys: strip(GREY_FOOT, GREY_TOP) }, { mat: "red", polys: strip(RED_FOOT, RED_TOP) }];

/** The skin with its paint: from ahead first, the rest from the side. */
const PAINTED: Face[] = (() => {
  const front = painted(SKIN, "front", FRONT);
  return [...front.filter((f) => f.mat !== "face"), ...painted([...front.filter((f) => f.mat === "face"), ...LOWER], "side", [{ mat: "cap", polys: [rect(0, 9, CAP_Y, 5)] }, { mat: "gloss", polys: FIELD }, ...SIDE_FIELDS])];
})();

// ---------------------------------------------------------------------------
// drawing

/** Convex outlines [u, y] seen from ahead, u toward the viewer's right, laid on both halves. */
function layFront(m: MeshBuilder, X: At, mat: string, polys: readonly Poly[], proud: number): void {
  for (const s of [1, -1]) {
    const half: Poly[] = [];
    for (const p of polys) { const q = p.map((r): Pt => [-s * r[0], r[1]]); if (Math.max(...q.map((r) => r[0])) > 1e-4) half.push(q); }
    if (half.length) put(m, X, laid(SKIN, "front", mat, half, proud), s);
  }
}
const layBoth = (m: MeshBuilder, X: At, mat: string, polys: readonly Poly[], proud: number): void => { const f = laid(SKIN, "front", mat, polys, proud); for (const s of [1, -1]) put(m, X, f, s); };
/** Outlines [d, y] on the cab's side; seen from ahead the skin's front would answer too, so only what lies behind the fold counts. */
const SIDE_ONLY: Face[] = WALL.filter((f) => Math.abs(f.n[2]) > 0.5);
const layFlank = (m: MeshBuilder, X: At, mat: string, polys: readonly Poly[], proud: number): void => { const f = laid(SIDE_ONLY, "side", mat, polys, proud); for (const s of [1, -1]) put(m, X, f, s); };
/** The skin's d on the front at z, y. */
const frontD = (z: number, y: number): number => edgeAt(MIDDLE, y) + BOW * (z / FRONT_W) * (z / FRONT_W);

/** "OBB" with its two dots, [u, y]. */
export function oebb(u: number, v: number, h: number, wide: number, slant = 0.12): Poly[] {
  const w = h * wide * 0.6, x = u - h * wide * 0.88, top = v + h * 1.12, k = h * 0.09, out = plateWord("OBB", u, v, h, h * 0.2, slant, wide);
  for (const q of [-0.2, 0.2]) { const c = x + q * w + h * 1.2 * slant; out.push([[c - k, top], [c + k, top], [c + k, top + 2 * k], [c - k, top + 2 * k]]); }
  return out;
}

function face(m: MeshBuilder, X: At, number: string): void {
  m.scope("skin", () => { for (const s of [1, -1]) put(m, X, PAINTED, s); });
  m.scope("lamps", () => {
    layBoth(m, X, "lampFrame", ribbon([...CLUSTER, CLUSTER[0]!], 0.025), 0.005);
    layBoth(m, X, "lampFrame", [[[1.02, 1.752], [1.294, 1.765], [1.295, 1.785], [1.02, 1.772]]], 0.006);
    layBoth(m, X, "lampRim", [disc(1.175, 1.895, 0.09, 0.09, 12)], 0.008); layBoth(m, X, "lampHead", [disc(1.175, 1.895, 0.074, 0.074, 10)], 0.012);
    layBoth(m, X, "lampRim", [disc(1.165, 1.66, 0.088, 0.088, 12)], 0.008); layBoth(m, X, "lampRed", [disc(1.165, 1.66, 0.074, 0.074, 10)], 0.012);
    // the third lamp in the brow
    layFront(m, X, "lampRim", [disc(0.02, 3.61, 0.095, 0.1, 10)], 0.006); layFront(m, X, "lampHead", [disc(0.02, 3.61, 0.07, 0.075, 8)], 0.01);
  });
  m.scope("louvres", () => {
    // four slats either side of the smooth middle, each lip standing off the panel
    for (const y of [1.42, 1.55, 1.68, 1.81]) for (const s of [1, -1]) for (const r of [[0.29, 0.66], [0.66, 0.99]]) {
      const p = (z: number, k: number, off: number): Vec3 => [X(frontD(z, y + k) - off), y + k, s * z], a = r[0]!, b = r[1]!;
      const up = [p(a, 0.09, 0.004), p(b, 0.09, 0.004), p(b, 0, 0.034), p(a, 0, 0.034)], lo = [p(a, 0, 0.034), p(b, 0, 0.034), p(b, -0.012, 0.004), p(a, -0.012, 0.004)];
      m.facets("slatDark", [up[0]!, up[1]!, up[2]!, up[0]!, up[2]!, up[3]!], [1, 0, 0]); m.facets("louvreGap", [lo[0]!, lo[1]!, lo[2]!, lo[0]!, lo[2]!, lo[3]!], [0.4, -1, 0]);
    }
  });
  m.scope("seams", () => {
    layBoth(m, X, "seamDark", ribbon([[0, 2.275], [0.97, 2.275], [0.985, 1.99]], 0.012), 0.004);
    // the front panel's seam up the side and over the brow, the cab moulding's edge, the lower panel's
    layFlank(m, X, "seamDark", [rect(1.738, 1.752, 1.33, 2.27), rect(1.738, 1.752, 3.07, 3.72)], 0.005);
    layFlank(m, X, "seamDark", ribbon([[2.71, 3.95], [2.81, 3.84], [2.95, 3.62], [3.07, 3.4], [3.14, 3.32], [3.25, 3.262], [JOIN, 3.262]], 0.018), 0.005);
    layFlank(m, X, "seamDark", [rect(HEM_FRONT, 1.95, 1.33, 1.342)], 0.005);
  });
  m.scope("cab window", () => {
    layFlank(m, X, "rubberDark", [rounded(2.12, 2.68, 2.47, 3.21, 0.085)], 0.005); layFlank(m, X, "paneFrame", [rounded(2.145, 2.655, 2.495, 3.185, 0.07)], 0.008); layFlank(m, X, "cabGlass", [rounded(2.175, 2.625, 2.525, 3.155, 0.055)], 0.011);
  });
  m.scope("cab side", () => {
    layFlank(m, X, "seamDark", [rounded(2.24, 2.53, 2.19, 2.35, 0.02)], 0.005);
    for (const y of [2.22, 2.262, 2.304]) layFlank(m, X, "slat", [rect(2.26, 2.51, y, y + 0.018)], 0.008);
    // the vertical grab rail in its recess on the pillar
    layFlank(m, X, "seamDark", ribbon([[1.17, 1.42], [1.01, 2.44]], 0.02), 0.005);
    // the box with the parking brake's sign
    layFlank(m, X, "faceText", ribbon([[1.34, 1.08], [1.59, 1.08], [1.59, 1.29], [1.34, 1.29], [1.34, 1.08]], 0.012), 0.006);
    layFlank(m, X, "yellow", [[[1.93, 3.6], [2.03, 3.6], [1.98, 3.69]]], 0.008);
    for (const s of [1, -1]) {
      m.rod("railMat", [X(1.1), 1.46, s * 1.375], [X(0.93), 2.4, s * 1.36], 0.016, 6); m.rod("railMat", [X(1.1), 1.5, s * 1.375], [X(1.12), 1.5, s * 1.31], 0.013, 4, false); m.rod("railMat", [X(0.94), 2.36, s * 1.36], [X(0.98), 2.36, s * 1.3], 0.013, 4, false);
      // the camera housing behind the window, the drip rail over it
      block(m, "aerialPale", X(3.46), X(3.18), 3.02, 3.18, Math.min(s * 1.4, s * 1.427), Math.max(s * 1.4, s * 1.427));
      block(m, "rubberDark", X(3.42), X(3.22), 3.05, 3.15, Math.min(s * 1.42, s * 1.431), Math.max(s * 1.42, s * 1.431));
      block(m, "rubberDark", X(2.78), X(2.01), 3.3, 3.325, Math.min(s * 1.38, s * 1.425), Math.max(s * 1.38, s * 1.425));
    }
  });
  m.scope("lettering", () => {
    layFront(m, X, "letterRed", oebb(-0.7, 3.5, 0.095, 2), 0.008);
    layFront(m, X, "faceText", plateWord(number.replace("-", "").replace(" ", ""), 0.61, 3.56, 0.09, 0.015, 0.2), 0.008);
    layFront(m, X, "faceText", nightWord("nightjet", 0.67, 2.075, 0.105, 0.023, 0.2, 1.02), 0.007);
  });
}

/** The wipers parked on their panes, the two camera boxes on the belt, the horns on the roof. */
function frontGear(m: MeshBuilder, X: At): void {
  const p = (u: number, y: number, off: number): Vec3 => [X(frontD(u, y) - off), y, -u];
  m.scope("wipers", () => {
    for (const w of [[-0.42, 2.44, -0.1, 3.06, -0.48, 2.6], [0.5, 2.44, 0.1, 3.07, 0.4, 2.6]]) {
      m.rod("rubberDark", p(w[0]!, w[1]!, -0.02), p(w[0]!, w[1]!, 0.08), 0.032, 8);
      m.rod("rubberDark", p(w[0]!, w[1]!, 0.07), p((w[2]! + w[4]!) / 2, (w[3]! + w[5]!) / 2, 0.06), 0.013, 5, false);
      m.rod("rubberDark", p(w[4]!, w[5]!, 0.035), p(w[2]!, w[3]!, 0.035), 0.012, 4, false);
    }
  });
  m.scope("cameras", () => { for (const u of [-0.29, 0.27]) { const x = X(frontD(u, 2.44)); block(m, "boxGrey", x - 0.05, x + 0.035, 2.4, 2.49, -u - 0.1, -u + 0.1); block(m, "rubberDark", x + 0.035, x + 0.04, 2.415, 2.475, -u - 0.085, -u + 0.085); } });
  m.scope("horns", () => {
    for (const z of [0.7, -0.7]) {
      const x = X(2.24), y = 4.13, at = (r: number): Ring => ngon(8, r, 0, z, y);
      m.sweep("rubberDark", "x", at(0.024), x - 0.24, at(0.032), x + 0.1); m.sweep("rubberDark", "x", at(0.032), x + 0.1, at(0.07), x + 0.2);
      m.facets("lampRim", at(0.052).slice(1, -1).flatMap((q, i): Vec3[] => { const r = at(0.052); return [r[0]!, q, r[i + 2]!].map((e): Vec3 => [x + 0.2015, e[1], e[0]]); }), [1, 0, 0]);
      for (const k of [-0.15, 0.08]) m.rod("rubberDark", [x + k, 3.86, z], [x + k, y, z], 0.016, 4, false);
    }
    m.prism("aerialPale", ngon(8, 0.05, 0, X(3.2), 0), 4.0, 4.17);
  });
}

/** A length of brake hose, a little longer than its two places so that the bends close. */
export function hose(m: MeshBuilder, a: Vec3, b: Vec3): void {
  const k = 0.012 / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = (p: Vec3, q: Vec3): Vec3 => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k, p[2] + (p[2] - q[2]) * k];
  m.rod("hose", t(a, b), t(b, a), 0.034, 6, false);
}

/** The dark steel under the face: the beam and its side plates with their square holes, the buffers, the coupling with its hoses, the plough. */
function beam(m: MeshBuilder, X: At): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("beam", () => {
    cube("beamDark", 0.5, 0.72, 0.6, 1.33, -1.06, 1.06);
    cube("under", 0.72, HEM_FRONT + 0.05, 0.94, 1.305, -1.24, 1.24); cube("under", HEM_FRONT + 0.05, JOIN, 0.98, 1.3, -1.36, 1.36);
    cube("beamDark", 0.42, 0.5, 1.27, 1.34, -1.08, 1.08);
    for (const s of [1, -1]) {
      // the corner plate bent back from the buffer to the side, over the beam and in front of the holes
      const plan: Pt[] = [[0.4, 1.06], [0.44, 1.18], [0.62, 1.31], [HEM_FRONT + 0.03, 1.36]];
      const wall = (a: Pt, b: Pt, y0: number, y1: number): void => { const q: Vec3[] = [[X(a[0]), y0, s * a[1]], [X(b[0]), y0, s * b[1]], [X(b[0]), y1, s * b[1]], [X(a[0]), y1, s * a[1]]]; m.slab("beamDark", q, [X(b[0]) < X(a[0]) ? -0.03 : 0.03, 0, -s * 0.03]); };
      const at = (d: number): Pt => { for (let i = 0; i + 1 < plan.length; i++) { const a = plan[i]!, b = plan[i + 1]!; if (d <= b[0] + 1e-9) return [d, a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])]; } return plan[plan.length - 1]!; };
      wall(plan[0]!, plan[1]!, 0.56, 1.335); wall(plan[1]!, plan[2]!, 0.56, 1.335);
      for (const r of [[0.62, 0.68, 0.56, 1.335], [0.68, 0.97, 1.17, 1.335], [0.68, 0.97, 0.84, 0.94], [0.68, 0.97, 0.56, 0.62], [0.97, 1.3, 0.56, 1.335]]) wall(at(r[0]!), at(r[1]!), r[2]!, r[3]!);
      cube("cavity", 0.53, 1.3, 0.565, 1.22, s * 1.2, s * 1.22);
      // the plate runs on along the hem and rises over the bogie
      const tail: Vec3[] = [[1.3, 0.56], [1.66, 0.59], [2.31, 0.87], [2.62, 0.975], [1.3, 0.975]].map((q): Vec3 => [X(q[0]!), q[1]!, s * 1.372]);
      m.slab("beamDark", tail, [0, 0, -s * 0.05]);
      m.rod("boxGrey", [X(1.6), 0.86, s * 1.36], [X(1.6), 0.86, s * 1.415], 0.075, 10); m.rod("rubberDark", [X(1.6), 0.86, s * 1.415], [X(1.6), 0.86, s * 1.425], 0.045, 8);
      for (const q of [[1.12, 1.24], [1.12, 1.02], [1.45, 0.72]]) m.rod("caseGrey", [X(q[0]!), q[1]!, s * 1.345], [X(q[0]!), q[1]!, s * 1.385], 0.022, 6);
      // the ledge over the corner
      m.slab("beamDark", ([[0.4, 1.06], [0.44, 1.18], [0.62, 1.31], [1.0, 1.335], [0.95, 0.9], [0.5, 0.9]] as Pt[]).map((q): Vec3 => [X(q[0]), 1.345, s * q[1]]), [0, -0.03, 0]);
    }
  });
  m.scope("buffers", () => {
    for (const s of [1, -1]) {
      const z = s * 0.895, ring = (g: number, x: number): Vec3[] => rounded(0.53 + g, 1.26 - g, 0.89 + g, 1.24 - g, 0.075).map((q): Vec3 => [x, q[1], s * q[0]]);
      m.slab("bufferPale", ring(0, X(0)), [-0.05, 0, 0]);
      const face = (mat: string, p: Vec3[]): void => m.facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [1, 0, 0]);
      face("bufferPad", ring(0.11, X(0) + 0.0015));
      const at = (r: number): Ring => ngon(10, r, 0, z, 1.05);
      m.sweep("beamPlate", "x", at(0.15), X(0.52), at(0.13), X(0.24)); m.sweep("rubberDark", "x", at(0.1), X(0.24), at(0.1), X(0.05));
      cube("rubberDark", 0.44, 0.56, 0.82, 1.255, s * 0.62, s * 1.04);
    }
  });
  m.scope("coupling", () => {
    // the drawhook and its screw, the brake hoses in pairs, their yellow and red cocks, the white plate under them
    m.rod("hook", [X(0.5), 1.0, 0], [X(0.2), 1.0, 0], 0.065, 8); cube("hook", 0.1, 0.24, 0.93, 1.12, -0.045, 0.045); cube("hook", 0.07, 0.11, 1.03, 1.12, -0.04, 0.04);
    for (const s of [1, -1]) { m.rod("hook", [X(0.15), 0.97, s * 0.07], [X(0.18), 0.66, s * 0.07], 0.02, 4, false); m.rod("hook", [X(0.18), 0.66, s * 0.07], [X(0.2), 0.5, 0], 0.02, 4, false); }
    m.rod("hook", [X(0.17), 0.78, -0.11], [X(0.17), 0.78, 0.11], 0.036, 8);
    for (const q of [-0.44, -0.29, 0.29, 0.44]) {
      const line: Vec3[] = [[X(0.48), 0.93, q], [X(0.27), 0.84, q], [X(0.2), 0.62, q * 1.04], [X(0.25), 0.44, q], [X(0.42), 0.42, q * 0.9]];
      for (let i = 0; i + 1 < line.length; i++) hose(m, line[i]!, line[i + 1]!);
      m.rod(Math.abs(q) > 0.4 ? "cockYellow" : "cockRed", [X(0.4), 1.0, q], [X(0.4), 0.86, q], 0.036, 6);
    }
    cube("faceText", 0.245, 0.25, 0.36, 0.64, -0.1, 0.06);
    m.rod("rubberDark", [X(0.47), 1.16, 0.38], [X(0.32), 1.16, 0.38], 0.06, 8); cube("beamPlate", 0.44, 0.5, 1.05, 1.24, -0.5, -0.24);
  });
  m.scope("plough", () => {
    // a dark plate bowed forward under the beam
    const row = (y: number, k: number): Vec3[] => [[0.5, 0], [0.52, 0.55], [0.62, 1.0], [0.92, 1.2]].map((q): Vec3 => [q[0]! + k, y, q[1]!]), a = row(0.29, 0), b = row(0.6, 0.1);
    for (let i = 0; i + 1 < a.length; i++) for (const s of [1, -1]) {
      const p = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!].map((q): Vec3 => [X(q[0]), q[1], s * q[2]]);
      m.slab("plough", p, [-0.03, 0, 0]);
    }
    cube("under", 0.72, 1.15, 0.6, 0.94, -1.1, 1.1);
  });
}

/** The whole cab end; X places a d behind the buffer heads. */
export function drawNightjetNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("face", () => face(m, X, number));
  m.scope("front gear", () => frontGear(m, X));
  m.scope("front end", () => beam(m, X));
}
