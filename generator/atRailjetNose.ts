// The cab of the Railjet's control car Afmpz (assets/obb-railjet/SOURCES.md), measured with cameras
// fitted to 80-90 728 (Wien Hbf, from its right) and 80-91 005 (Graz Hbf, from its left), which agree
// within a few centimetres. Heights over the rail, d metres behind the buffer heads, z across.
//
// The centre line: the red face's foot at 1.37 m, 0.27 m behind the buffer heads; the hood's foot at
// 2.41 m, 0.62 m behind; the windscreen's head at 3.4 m, 1.04 m behind; the brow at 3.77 m, 1.48 m; level
// with the roof about 2.2 m behind. Every level bows 0.3 m back from the middle to z 1.0, then turns a tight
// corner into the side at d 1.05 (foot) .. 1.45 (3.2 m). The hood is about 1 m to either side as far as the
// windscreen's head, then runs out in a curve to the roof seam (2.49 m behind at the shoulder); between it and
// the quarter-round cab window stands a pillar in the face's colour (OBB) or navy with a white arch (CD).

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import { ARC, BODY, cells, disc, halfAt, laid, painted, put, rect, ribbon, railjetWord, strip, wallFaces, word, type At, type Face, type Field, type Poly } from "./atRailjetSkin.ts";

export type RailjetPaint = "obb" | "cd";

/** The body's front wall behind the cab, and the face's foremost point (the kit's tip), behind the buffer heads. */
export const JOIN = 2.49;
export const REACH = 0.35;
/** The face's foot over the beam, and where the sides reach down past it to the hem. */
const FOOT = 1.37;
const HEM_FRONT = 1.14;

// ---------------------------------------------------------------------------
// the surface: a level curve at each height

/** By height: d at the middle, d where the corner starts to turn (0.92 of the half width), d where it has become the side. */
const MIDDLE: Pt[] = [[FOOT, 0.27], [1.48, 0.3], [2.05, 0.48], [2.41, 0.62], [2.85, 0.81], [3.17, 0.94], [3.35, 1.015], [3.42, 1.06], [3.478, 1.14], [3.55, 1.235], [3.638, 1.335], [3.765, 1.49], [3.868, 1.66], [3.9475, 1.83], [4.004, 2.0], [4.038, 2.16], [BODY.C, 2.3]];
const TURN: Pt[] = [[FOOT, 0.68], [1.48, 0.7], [2.05, 0.9], [2.41, 1.04], [2.85, 1.19], [3.17, 1.32], [3.35, 1.42], [3.42, 1.46], [3.478, 1.5], [3.55, 1.57], [3.638, 1.65], [3.765, 1.78], [3.868, 1.9], [3.9475, 2.01], [4.004, 2.1], [4.038, 2.2], [BODY.C, 2.3]];
const SIDE: Pt[] = [[FOOT, 1.05], [2.05, 1.08], [2.41, 1.15], [2.85, 1.26], [3.17, 1.43], [3.35, 1.58], [3.42, 1.65], [3.478, 1.73], [3.638, 1.93], [3.765, 2.08], [3.868, 2.17], [3.9475, 2.22], [4.004, 2.25], [4.038, 2.28], [BODY.C, 2.3]];
const LEVELS: number[] = [FOOT, 1.7, 2.05, 2.41, 2.8, ARC[0]![0], 3.4, ARC[1]![0], ARC[2]![0], ARC[3]![0], ARC[4]![0], ARC[5]![0], ARC[6]![0], ARC[7]![0], BODY.C];
/** Shares of the half width before the corner turns; steps round the corner; steps along the side back to the join. */
const ACROSS: readonly number[] = [0, 0.3, 0.55, 0.76, 0.92];
const ROUND: readonly number[] = [0.25, 0.5, 0.75, 1];
const BACK: readonly number[] = [1];

function level(y: number): Vec3[] {
  const w = halfAt(y), c = edgeAt(MIDDLE, y), t = edgeAt(TURN, y), e = edgeAt(SIDE, y), z0 = w * 0.92, out: Vec3[] = [];
  for (const k of ACROSS) out.push([c + (t - c) * Math.pow(k / 0.92, 1.45), y, w * k]);
  // the corner: on from the front's slope to the side's line
  const bend = t + (((t - c) * 1.45) / Math.max(0.01, z0)) * (w - z0);
  for (const k of ROUND) { const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), f = k * k; out.push([t * a + bend * b + e * f, y, z0 * a + w * b + w * f]); }
  for (const k of BACK) out.push([e + (JOIN - e) * k, y, w]);
  return out;
}
const SKIN: Face[] = cells(LEVELS.map(level), () => "face");
/** The side under the face's foot, down to the hem. */
const LOWER: Face[] = wallFaces(HEM_FRONT, JOIN, BODY.B, FOOT, 0, "face");

// ---------------------------------------------------------------------------
// what is painted on it, seen from ahead: [z, y] on one half

const level2 = (edge: Poly): Poly[] => { const out: Poly[] = []; for (let i = 0; i + 1 < edge.length; i++) { const a = edge[i]!, b = edge[i + 1]!; out.push([[-0.1, a[1]], [a[0], a[1]], [b[0], b[1]], [-0.1, b[1]]]); } return out; };
/** The hood's edge up to the roof seam; the panel under the windscreen, below the seam. */
const HOOD: Pt[] = [[1.03, 2.41], [1.045, 3.36], [1.06, 3.55], [1.09, 3.67], [1.15, 3.78], [1.21, 3.868]];
const PANEL: Pt[] = [[0.84, 2.19], [0.97, 2.225], [1.03, 2.41]];
const SCREEN: Pt[] = [[0.95, 2.625], [0.985, 2.67], [0.96, 3.31], [0.91, 3.365]];
/** The CD cap is navy: only the frame round the windscreen is dark. */
const FRAME: Pt[] = [[1.03, 2.41], [1.025, 3.35], [0.97, 3.42]];
const UNIT: Pt[] = [[0.985, 2.075], [1.02, 1.455], [1.345, 1.455], [1.335, 2.075]];
const UNIT_GLASS: Pt[] = [[1.02, 2.04], [1.05, 1.49], [1.31, 1.49], [1.3, 2.04]];
const ROOF_LAMP: Pt[] = [[-0.1, 3.53], [0.1, 3.53], [0.1, 3.75], [-0.1, 3.75]];

const FRONT: Record<RailjetPaint, Field[]> = {
  obb: [
    { mat: "lampPane", polys: [UNIT_GLASS] }, { mat: "lampFrame", polys: [UNIT] }, { mat: "roofLampPane", polys: [ROOF_LAMP] },
    { mat: "screenGlass", polys: level2(SCREEN) }, { mat: "mask", polys: level2(PANEL) }, { mat: "cap", polys: level2(HOOD) }, { mat: "cap", polys: [rect(-0.1, 1.5, 3.868, 4.1)] },
  ],
  cd: [
    { mat: "lampPane", polys: [UNIT_GLASS] }, { mat: "lampFrame", polys: [UNIT] }, { mat: "roofLampPane", polys: [ROOF_LAMP] },
    { mat: "screenGlass", polys: level2(SCREEN) }, { mat: "mask", polys: level2(PANEL) }, { mat: "mask", polys: level2(FRAME) },
    // the navy as far as the white arch on the corner; over 2.94 m the arch is drawn from the side
    { mat: "cap", polys: [rect(-0.1, 1.32, FOOT - 0.1, 2.94)] },
  ],
};

// ---------------------------------------------------------------------------
// what is painted on the side, [d, y]: the cab's side and the car's as far as its first windows

/** The cab side window's outline, its foot and its arch. */
const WINDOW_FOOT: Pt[] = [[1.2, 2.41], [1.9, 2.467], [2.65, 2.57], [3.06, 2.665], [3.3, 3.258]];
const WINDOW_HEAD: Pt[] = [[1.2, 2.42], [1.24, 2.65], [1.41, 2.89], [1.7, 3.09], [1.95, 3.19], [2.2, 3.265], [2.48, 3.294], [3.3, 3.26]];
/** Between two mullions, the outline shrunk by k. */
function pane(from: number, to: number, k: number): Poly[] {
  const cut = (t: Pt[], dy: number): Pt[] => { const out: Pt[] = [[from, edgeAt(t, from) + dy]]; for (const p of t) if (p[0] > from + 1e-6 && p[0] < to - 1e-6) out.push([p[0], p[1] + dy]); out.push([to, edgeAt(t, to) + dy]); return out; };
  return strip(cut(WINDOW_FOOT, k), cut(WINDOW_HEAD, -k));
}
const CAB_PANES: Poly[] = [...pane(1.245, 1.5, 0.02), ...pane(1.53, 1.855, 0.02), [[1.905, 2.55], [1.94, 2.505], [2.31, 2.55], [2.36, 2.6], [2.36, 3.2], [2.33, 3.235], [2.17, 3.225], [1.905, 3.13]]];
/** The small pane behind it. */
const REAR_WINDOW: Poly[] = [[[3.35, 2.76], [3.93, 2.98], [4.06, 3.02], [4.2, 3.25], [3.55, 3.262]]];

const SEAM: Pt[] = [[3.28, JOIN - 0.02], [3.55, 2.41], [3.7, 2.34], [3.868, 2.32], [3.95, 2.2], [4.02, 2.08], [4.06, 2.0]];
/** The roof behind the cap's seam. */
const ROOF: Poly[] = (() => { const out: Poly[] = []; for (let i = 0; i + 1 < SEAM.length; i++) { const a = SEAM[i]!, b = SEAM[i + 1]!; if (a[0] < 3.83) continue; out.push([[a[1], Math.max(3.868, a[0])], [3, Math.max(3.868, a[0])], [3, b[0]], [b[1], b[0]]]); } return out; })();

/** OBB: the grey swoosh round the bogie, the darker grey curve in it, the brighter red's edge from the band down to the beam. */
const SWOOSH_TOP: Pt[] = [[3.24, 1.339], [3.29, 1.392], [3.46, 1.461], [3.6, 1.535], [3.74, 1.602], [3.93, 1.685], [4.12, 1.754], [4.31, 1.814], [4.51, 1.863], [4.71, 1.905], [4.92, 1.935], [5.13, 1.95], [5.4, 1.955], [8.6, 1.955]];
const SWOOSH_FOOT: Pt[] = [[3.24, 1.338], [3.27, 1.29], [3.34, 1.252], [3.46, 1.229], [4.12, 1.193], [5.76, 1.128]];
const DARK_TOP: Pt[] = [[5.56, 0.96], [5.76, 1.128], [6.0, 1.26], [6.21, 1.36], [6.45, 1.51], [6.67, 1.625], [6.95, 1.73], [7.33, 1.8], [7.7, 1.81], [8.6, 1.81]];
const BRIGHT_TOP: Pt[] = [[1.335, 1.13], [1.36, 1.21], [1.5, 1.31], [1.98, 1.53], [2.65, 1.76], [3.37, 1.96], [4.12, 2.135], [4.51, 2.2], [4.88, 2.24], [5.3, 2.25], [8.6, 2.25]];
const BRIGHT_FOOT: Pt[] = [[1.335, 1.12], [1.4, 1.05], [1.5, 0.95], [8.6, 0.95]];

/** CD: the arch's outer and inner edges by height, the navy sweep and the silver panel in it. */
const ARCH: Pt[] = [[2.94, 1.24], [3.13, 1.39], [3.24, 1.57]];
const ARCH_IN: Pt[] = [[1.3, 1.05], [1.76, 1.07], [2.2, 1.11], [2.42, 1.19], [2.65, 1.23], [2.79, 1.32], [2.94, 1.46], [3.13, 1.74], [3.24, 2.1]];
const ARCH_HEAD: Pt[] = [[1.55, 3.23], [1.66, 3.285], [2.0, 3.395], [2.38, 3.455], [2.6, 3.46]];
const NAVY_TOP: Pt[] = [[1.32, 1.13], [1.36, 1.215], [1.5, 1.29], [1.77, 1.415], [2.3, 1.585], [2.85, 1.747], [3.42, 1.856], [4.03, 1.923], [4.66, 1.955], [8.6, 1.92]];
const NAVY_FOOT: Pt[] = [[1.32, 1.12], [1.36, 1.05], [1.45, 1.0], [1.55, 0.95], [5.2, 0.95], [5.5, 1.145], [8.6, 1.145]];
const SILVER_TOP: Pt[] = [[3.17, 1.29], [3.2, 1.345], [3.43, 1.523], [3.65, 1.603], [3.88, 1.663], [4.35, 1.746], [4.83, 1.784], [6.32, 1.79], [8.6, 1.78]];
const SILVER_FOOT: Pt[] = [[3.17, 1.28], [3.22, 1.235], [3.35, 1.215], [5.52, 1.15], [5.54, 0.95], [8.6, 0.95]];

const cabWindow: Field[] = [{ mat: "cabGlass", polys: CAB_PANES }, { mat: "cabBlack", polys: pane(1.2, 3.3, 0) }, { mat: "cabBlack", polys: REAR_WINDOW }];
/** The side's fields, the first holding a place painting it; `side` is all that they leave. */
export const SIDE_FIELDS: Record<RailjetPaint, Field[]> = {
  obb: [
    ...cabWindow, { mat: "roofG", polys: ROOF },
    { mat: "greyD", polys: strip([[5.56, 0.94], [8.6, 0.94]], DARK_TOP) }, { mat: "greyL", polys: strip(SWOOSH_FOOT, SWOOSH_TOP) }, { mat: "greyL", polys: strip(DARK_TOP.slice(1), SWOOSH_TOP) },
    { mat: "redB", polys: strip(BRIGHT_FOOT, BRIGHT_TOP) },
  ],
  cd: [
    ...cabWindow, { mat: "roofG", polys: ROOF },
    { mat: "white", polys: [...ARCH_IN.slice(0, 6).map((a, i): Pt[] => [[0, a[0]], [a[1], a[0]], [ARCH_IN[i + 1]![1], ARCH_IN[i + 1]![0]], [0, ARCH_IN[i + 1]![0]]]), ...ARCH.slice(0, 2).map((a, i): Pt[] => [[a[1], a[0]], [ARCH_IN[i + 6]![1], a[0]], [ARCH_IN[i + 7]![1], ARCH[i + 1]![0]], [ARCH[i + 1]![1], ARCH[i + 1]![0]]]), ...strip([[1.55, 3.22], [2.6, 3.22]], ARCH_HEAD)] },
    { mat: "greyS", polys: [...strip(SILVER_FOOT, SILVER_TOP), [[5.2, 0.95], [5.56, 0.95], [5.52, 1.15]]] }, { mat: "navy", polys: strip(NAVY_FOOT, NAVY_TOP) },
    { mat: "sky", polys: [...ARCH_IN.slice(0, -1).map((a, i): Pt[] => [[a[1], a[0]], [9, a[0]], [9, ARCH_IN[i + 1]![0]], [ARCH_IN[i + 1]![1], ARCH_IN[i + 1]![0]]]), rect(1.04, 9, 0.9, 1.3)] },
  ],
};

/** The skin with its paint: from ahead first, the rest from the side. */
function paintedSkin(paint: RailjetPaint): Face[] {
  const front = painted(SKIN, "front", FRONT[paint]), out: Face[] = [], rest: Face[] = [];
  // the cap behind its seam is the roof
  for (const f of front) (f.mat === "face" || f.mat === "cap" ? rest : out).push(f);
  const caps = rest.filter((f) => f.mat === "cap"), faces = rest.filter((f) => f.mat === "face");
  return [...out, ...painted(caps, "side", [{ mat: "roofG", polys: ROOF }]), ...painted([...faces, ...LOWER], "side", SIDE_FIELDS[paint])];
}
const PAINTED: Record<RailjetPaint, Face[]> = { obb: paintedSkin("obb"), cd: paintedSkin("cd") };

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
/** Alike on both halves: [z, y]. */
const layBoth = (m: MeshBuilder, X: At, mat: string, polys: readonly Poly[], proud: number): void => { const f = laid(SKIN, "front", mat, polys, proud); for (const s of [1, -1]) put(m, X, f, s); };
/** The skin's d on the front at z, y. */
function frontD(z: number, y: number): number {
  const w = halfAt(y), c = edgeAt(MIDDLE, y), t = edgeAt(TURN, y);
  return c + (t - c) * Math.pow(Math.min(1, Math.abs(z) / (w * 0.92)), 1.45);
}

function face(m: MeshBuilder, X: At, paint: RailjetPaint, number: string): void {
  m.scope("skin", () => { for (const s of [1, -1]) put(m, X, PAINTED[paint], s); });
  m.scope("lamps", () => {
    layBoth(m, X, "lampHead", [disc(1.21, 1.9, 0.058, 0.058, 12)], 0.012);
    layBoth(m, X, "lampRim", [disc(1.19, 1.67, 0.1, 0.1, 14)], 0.008);
    layBoth(m, X, "lampHead", [disc(1.19, 1.67, 0.075, 0.075, 12)], 0.012);
    layBoth(m, X, "lampRed", [disc(1.1, 1.9, 0.045, 0.045, 10)], 0.012);
    layFront(m, X, "lampHead", [disc(0.02, 3.63, 0.062, 0.075, 12)], 0.01);
  });
  m.scope("seams", () => {
    layBoth(m, X, "seamDark", [rect(0, 1.13, 2.402, 2.414)], 0.005);
    const line: Pt[] = SEAM.map((p): Pt => [p[1], p[0]]);
    const f = laid(SKIN, "side", "seamDark", ribbon(line, 0.022), 0.006);
    for (const s of [1, -1]) put(m, X, f, s);
  });
  m.scope("lettering", () => {
    if (paint === "obb") {
      layFront(m, X, "capText", word(number.replace("80-90 ", "80-90."), 0.56, 3.45, 0.075, 0.052, 0.012, 0.013), 0.008);
      layFront(m, X, "letterRed", word("OBB", 0.1, 1.965, 0.1, 0.08, 0.018, 0.024, 0.1), 0.007); layFront(m, X, "faceText", railjetWord("railjet", 0.55, 1.965, 0.105, 0.025, 0.12, 1.2), 0.007);
    } else {
      layFront(m, X, "faceText", railjetWord("railjet", 0.53, 1.93, 0.135, 0.033, 0.12, 1.1), 0.007); layFront(m, X, "faceText", cdLogo(0.13, 1.99, 0.075), 0.007);
      layFront(m, X, "faceText", word(`${number}-9`, -0.4, 1.47, 0.105, 0.062, 0.012, 0.018, 0.1), 0.007);
    }
  });
}
/** The CD roundel: a ring open at its middle and the letters in it. */
export function cdLogo(u: number, v: number, r: number): Poly[] {
  const at = (q: number, i: number): Pt => [u + q * 1.05 * Math.cos((i * Math.PI) / 5), v + q * Math.sin((i * Math.PI) / 5)], out: Poly[] = [];
  for (let i = 0; i < 10; i++) out.push([at(r * 0.82, i), at(r, i), at(r, i + 1), at(r * 0.82, i + 1)]);
  return [...out, ...word("CD", u, v - r * 0.42, r * 0.84, r * 0.5, r * 0.12, r * 0.17)];
}

/** The wipers parked upright on their arms, the camera boxes, the handrail across the hood's foot, the corner rails. */
function frontGear(m: MeshBuilder, X: At): void {
  const p = (z: number, y: number, off: number): Vec3 => [X(frontD(z, y) - off), y, z];
  m.scope("wipers", () => {
    for (const s of [1, -1]) {
      m.rod("rubberDark", p(s * 0.62, 2.25, 0.07), p(s * 0.06, 2.9, 0.09), 0.013, 5, false); m.rod("rubberDark", p(s * 0.56, 2.25, 0.07), p(s * 0.03, 2.87, 0.09), 0.01, 5, false);
      m.rod("rubberDark", p(s * 0.62, 2.25, -0.02), p(s * 0.62, 2.25, 0.09), 0.035, 8);
      m.rod("rubberDark", p(s * 0.1, 2.52, 0.05), p(s * 0.065, 2.89, 0.055), 0.012, 4, false); m.rod("rubberDark", p(s * 0.065, 2.89, 0.055), p(s * 0.035, 3.22, 0.05), 0.012, 4, false);
    }
  });
  m.scope("handrails", () => {
    const y = 2.31, z = 1.3, off = 0.085, bow: number[] = [-z, -0.95, 0, 0.95, z];
    for (let i = 0; i + 1 < bow.length; i++) m.rod("rubberDark", p(bow[i]!, y, off), p(bow[i + 1]!, y, off), 0.016, 5, false);
    for (const q of [-1.27, -0.48, 0.33, 1.27]) m.rod("rubberDark", p(q, y, off), p(q, y - 0.03, -0.02), 0.014, 4, false);
    for (const s of [1, -1]) {
      const a: Vec3 = [X(1.0), 2.06, s * 1.445], b: Vec3 = [X(0.83), 1.5, s * 1.425];
      m.rod("railMat", a, b, 0.015, 6); m.rod("railMat", a, [X(1.09), 2.05, s * 1.39], 0.013, 4, false); m.rod("railMat", b, [X(0.94), 1.5, s * 1.36], 0.013, 4, false);
    }
  });
  m.scope("cameras", () => { for (const q of [-0.48, 0.33]) { const d = frontD(q, 2.43), x = X(d); block(m, "boxGrey", x - 0.06, x + 0.09, 2.36, 2.49, q - 0.055, q + 0.055); block(m, "rubberDark", x - 0.05, x + 0.12, 2.3, 2.36, q - 0.075, q + 0.075); } });
  m.scope("horns", () => {
    for (const q of [[0.2, 0], [-0.13, 0.13]]) {
      const z = q[0]!, x = X(2.2 + q[1]!), y = 4.2;
      const at = (r: number): Ring => ngon(10, r, 0, z, y);
      m.sweep("rubberDark", "x", at(0.03), x - 0.3, at(0.045), x - 0.02); m.sweep("rubberDark", "x", at(0.045), x - 0.02, at(q[1]! > 0 ? 0.075 : 0.11), x + 0.1);
      m.rod("rubberDark", [x - 0.2, 4.0, z], [x - 0.2, y, z], 0.025, 6);
    }
    block(m, "rubberDark", X(2.62), X(2.38), 4.03, 4.12, -0.24, 0.24);
  });
}

/** The dark steel under the face: the beam, its open side plates, the step slabs, the buffers, the coupling with its hoses, the plough. */
function beam(m: MeshBuilder, X: At, paint: RailjetPaint): void {
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("beam", () => {
    cube("beamDark", 0.4, 0.62, 0.86, 1.365, -1.37, 1.37);
    cube("under", 0.62, 1.2, 1.0, 1.368, -1.36, 1.36);
    cube("under", 1.2, JOIN, 0.975, 1.36, -1.37, 1.37);
    // the ledge under the face's foot
    cube("beamDark", 0.3, 0.42, 1.31, 1.366, -0.98, 0.98);
    m.facets("beamPlate", word("SIEMENS", 0, 1.17, 0.07, 0.055, 0.02, 0.012).flatMap((t) => t.map((q): Vec3 => [X(0.4) + 0.004, q[1], -q[0]])), [1, 0, 0]);
    for (const s of [1, -1]) {
      // the side plate, a frame round two openings
      const z0 = s * 1.345, z1 = s * 1.4;
      for (const r of [[0.35, 0.6, 0.86, 1.33], [0.94, 1.16, 0.93, 1.33], [0.6, 0.94, 1.24, 1.33], [0.6, 0.94, 0.86, 0.98], [0.35, 0.44, 0.57, 0.86], [0.44, 0.97, 0.57, 0.62]]) cube("beamDark", r[0]!, r[1]!, r[2]!, r[3]!, z0, z1);
      const cut: Ring = [[X(1.16), 0.93], [X(0.97), 0.57], [X(0.94), 0.57], [X(0.94), 0.93]];
      m.slab("beamDark", cut.map((q): Vec3 => [q[0], q[1], z1]), [0, 0, z0 - z1]);
      cube("cavity", 0.44, 1.0, 0.6, 0.98, s * 1.28, s * 1.3);
      cube("cavity", 0.625, 0.96, 0.98, 1.24, s * 1.28, s * 1.3);
      // the front plate behind the buffer
      cube("beamDark", 0.35, 0.44, 0.57, 1.33, s * 1.06, s * 1.345);
      cube("beamDark", 0.38, 0.45, 0.8, 1.32, s * 0.52, s * 1.06);
      // the bracket and the lamp-like socket behind the plate
      cube("beamPlate", 1.18, 1.42, 0.72, 0.965, s * 1.2, s * 1.33); m.rod("beamPlate", [X(1.3), 0.86, s * 1.32], [X(1.3), 0.86, s * 1.385], 0.055, 8);
    }
  });
  m.scope("steps", () => {
    for (const s of [1, -1]) {
      cube("rubberDark", 0.03, 0.4, 1.325, 1.36, s * 0.55, s * 1.33);
      const web: Vec3[] = [[X(0.4), 1.325, s * 0.62], [X(0.08), 1.325, s * 0.62], [X(0.4), 1.18, s * 0.62]]; m.slab("rubberDark", web, [0, 0, s * 0.03]);
      cube("boxGrey", 0.2, 0.26, 1.36, 1.48, s * 0.42 - 0.02, s * 0.42 + 0.02);
    }
    cube("boxGrey", 0.2, 0.28, 1.365, 1.42, -0.52, -0.18);
  });
  m.scope("buffers", () => {
    for (const s of [1, -1]) {
      const z = s * 0.95;
      const plate: Vec3[] = [[0.6, 1.03], [0.7, 0.905], [1.22, 0.905], [1.33, 0.96], [1.33, 1.24], [1.24, 1.285], [0.66, 1.285], [0.6, 1.24]].map((q): Vec3 => [X(0), q[1]!, s * q[0]!]);
      m.slab("bufferPlate", plate, [-0.045, 0, 0]);
      const at = (r: number): Ring => ngon(10, r, 0, z, 1.08);
      m.sweep("beamPlate", "x", at(0.13), X(0.4), at(0.1), X(0.18)); m.sweep("beamPlate", "x", at(0.09), X(0.18), at(0.17), X(0.045));
      const pad = ngon(12, 0.155, 0, z, 1.09).map((q): Vec3 => [X(0) + 0.0015, q[1], q[0]]);
      m.facets("bufferPad", pad.slice(1, -1).flatMap((q, i): Vec3[] => [pad[0]!, q, pad[i + 2]!]), [1, 0, 0]);
      cube("rubberDark", 0.42, 0.75, 0.62, 0.86, s * 0.62, s * 1.0);
    }
  });
  m.scope("coupling", () => {
    // the drawhook, its screw hanging, the pipes and cocks beside it
    m.rod("hook", [X(0.4), 0.98, 0], [X(0.16), 0.98, 0], 0.06, 8); cube("hook", 0.08, 0.2, 0.92, 1.1, -0.045, 0.045); cube("hook", 0.05, 0.09, 1.02, 1.1, -0.04, 0.04);
    for (const s of [1, -1]) { m.rod("hook", [X(0.13), 0.96, s * 0.07], [X(0.16), 0.66, s * 0.07], 0.018, 4, false); m.rod("hook", [X(0.16), 0.66, s * 0.07], [X(0.18), 0.5, 0], 0.018, 4, false); }
    m.rod("hook", [X(0.15), 0.78, -0.11], [X(0.15), 0.78, 0.11], 0.035, 8);
    cube("beamPlate", 0.36, 0.41, 0.87, 1.2, -0.42, -0.3); m.rod("beamPlate", [X(0.41), 1.1, 0.33], [X(0.2), 1.1, 0.33], 0.055, 8);
    for (const q of [-0.48, -0.31, 0.31, 0.48]) {
      const line: Vec3[] = [[X(0.4), 0.9, q], [X(0.22), 0.8, q], [X(0.21), 0.55, q * 1.05], [X(0.36), 0.46, q * 0.88]];
      for (let i = 0; i + 1 < line.length; i++) m.rod(paint === "cd" ? "rubberDark" : "hose", line[i]!, line[i + 1]!, 0.026, 5, false);
      m.rod(paint === "cd" ? (Math.abs(q) > 0.4 ? "cockRed" : "cockYellow") : "beamPlate", [X(0.33), 0.92, q], [X(0.33), 0.83, q], 0.038, 5);
    }
  });
  m.scope("plough", () => {
    // a plate bowed forward, its flanks swept back and up along the bogie
    const foot: Vec3[] = [[0.36, 0.27, 0], [0.4, 0.27, 0.62], [0.55, 0.29, 1.12], [0.85, 0.44, 1.27], [1.36, 0.64, 1.3]], step: Vec3[] = [[0.355, 0.375, 0], [0.395, 0.375, 0.62], [0.545, 0.385, 1.13], [0.85, 0.5, 1.28], [1.36, 0.67, 1.305]], top: Vec3[] = [[0.42, 0.62, 0], [0.45, 0.62, 0.6], [0.56, 0.6, 1.14], [0.85, 0.585, 1.29], [1.36, 0.71, 1.31]];
    const sheet = (mat: string, a: Vec3[], b: Vec3[]): void => {
      for (let i = 0; i + 1 < a.length; i++) for (const s of [1, -1]) {
        const at = (q: Vec3, k: number): Vec3 => [X(q[0] + k), q[1], s * (q[2] - (i > 1 ? k : 0))], p: Vec3[] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
        const u: Vec3 = [-(p[1]![0] - p[0]![0]), p[1]![1] - p[0]![1], p[1]![2] - p[0]![2]], n: Vec3 = [Math.abs(u[2]), 0, s * Math.abs(u[0])];
        for (const k of [0, 0.03]) { const g: Vec3 = k > 0 ? [-n[0], 0, -n[2]] : n; m.facets(mat, [at(p[0]!, k), at(p[1]!, k), at(p[2]!, k), at(p[0]!, k), at(p[2]!, k), at(p[3]!, k)], g); }
      }
    };
    sheet(paint === "cd" ? "ploughEdge" : "plough", foot, step); sheet("plough", step, top);
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) m.rod("rubberDark", [X(0.41 + k * 0.012), 0.425, s * (0.2 + k * 0.3)], [X(0.33 + k * 0.012), 0.425, s * (0.2 + k * 0.3)], 0.016, 5);
    cube("under", 0.5, 0.9, 0.635, 0.87, -0.95, 0.95);
  });
}

/** The whole cab end; X places a d behind the buffer heads. */
export function drawRailjetNose(m: MeshBuilder, X: At, paint: RailjetPaint, number: string): void {
  m.scope("face", () => face(m, X, paint, number));
  m.scope("front gear", () => frontGear(m, X));
  m.scope("front end", () => beam(m, X, paint));
  m.scope("cab floor", () => {
    // the front wall of the sides' lower corner, over the side plate
    for (const s of [1, -1]) m.facets("under", ([[HEM_FRONT, BODY.B, 0.9], [HEM_FRONT, BODY.B, 1.404], [HEM_FRONT, FOOT, 1.411], [HEM_FRONT, BODY.B, 0.9], [HEM_FRONT, FOOT, 1.411], [HEM_FRONT, FOOT, 0.9]] as Vec3[]).map((q): Vec3 => [X(q[0]), q[1], s * q[2]]), [1, 0, 0]);
  });
}
