// The MTR M-Train's three cab fronts (mtrMTrain.ts), each one painted surface
// (cabNose.ts through busFace.ts `drawFaceOn`) from the floor to the crown with the
// bumper under it built apart: `lat` is metres from the centre line (the viewer's
// right positive, seen from ahead), `d` metres behind the face's foot, `y` above the rail.
//
// Measured on assets/mtr-m-train/:
// - refurbished, photo-a164-front-three-quarter.jpg (205 px/m, nearly head-on): the
//   emergency door 1.32 m wide, 1.30 to 3.14 m up, a grey plate under it to 1.08 m; the
//   windscreens 0.72 to 1.27 m out, 1.92 to 3.12 m, a display over 2.87 m; the mask's foot
//   1.30 m, its edge 0.13 m inside the silver moulding; the red band 1.40 to 1.63 m, 1.22 m
//   out; the silver header 0.73 m out with two square lamps and a round one; the bumper
//   halves 0.63 to 1.47 m out, 0.52 to 0.97 m, the lamp recess 0.74 to 0.97 m, lamps 0.66 to
//   1.00 m out; nothing between the halves but the coupler. The rake (0.25 m) and the
//   moulding's depth from photo-a174-three-quarter.jpg.
// - original, photo-1997-original-front.jpg: windscreens 0.76 to 1.31 m out in riveted
//   frames, the round-cornered door, stripes 1.31 to 1.64 and 1.17 to 1.25 m running round
//   the corner to the moulding's end, the lamps in a plate of their own in the recess.
// - disney, photo-drltrain.jpg (380 px/m on the enlargement, head-on): the door 1.48 m
//   wide to 3.33 m, its window 0.9 m by 1.15 m; the yellow line 1.33 m out at 2.35 m, its foot
//   1.13 m (the blue's 1.34 m), both half ellipses; the smile 0.83 m out, 1.42 to 1.64 m; lamps
//   1.18 m out at 1.29 m in navy discs whose upper edge climbs to the side's fold; the silver
//   bumper 0.5 to 0.95 m with its roll and oval tail lamps 1.0 m out.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { inRoundRect, type CabNose, type NoseLayer, type NoseQuery, type Pt } from "./cabNose.ts";
import { drawFaceOn, type BusFace } from "./busFace.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import { halfSlice } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { CAB_JOIN, FOLD, MTR_HEIGHT, SHOULDER, SOLE, profile, type MtrFront } from "./mtrMTrainBody.ts";

/** Each front's rake and crown: [y, d]. */
export const FACE_PROFILE: Record<MtrFront, Pt[]> = {
  refurbished: [[SOLE, 0], [1.3, 0.01], [FOLD, 0.05], [2.5, 0.13], [SHOULDER, 0.22], [3.32, 0.28], [3.5, 0.37], [3.61, 0.48], [3.67, 0.61], [MTR_HEIGHT, CAB_JOIN]],
  original: [[SOLE, 0], [1.3, 0.01], [FOLD, 0.06], [2.5, 0.14], [SHOULDER, 0.22], [3.45, 0.27], [3.57, 0.31], [3.64, 0.38], [3.68, 0.48], [MTR_HEIGHT, CAB_JOIN]],
  disney: [[SOLE, 0], [1.3, 0.015], [FOLD, 0.07], [2.5, 0.17], [SHOULDER, 0.29], [3.32, 0.35], [3.5, 0.44], [3.61, 0.54], [3.67, 0.65], [MTR_HEIGHT, CAB_JOIN]],
};
/**
 * Each front's plan: the flat part's half width `flat`, the same at every height under the roof, so
 * that an upright edge stays straight on the leaning face; the corner outside it, `depth` deep along
 * the car; the bow of the flat part.
 */
export const FACE_CORNER: Record<MtrFront, { flat: number; depth: number; bulge: number }> = {
  refurbished: { flat: 1.2, depth: 0.27, bulge: 0.04 },
  original: { flat: 1.32, depth: 0.13, bulge: 0.02 },
  disney: { flat: 1.0, depth: 0.36, bulge: 0.07 },
};

const onFace = (q: NoseQuery): boolean => Math.abs(q.u) <= 2;
/** A layer on the face and its corners, the same on both sides of the centre line: `inside` reads the distance out. */
const face = (mat: string, name: string, y0: number, y1: number, inside: (l: number, y: number) => boolean): NoseLayer => ({
  mat, name, where: { face: true, y: [y0, y1] }, inside: (q) => onFace(q) && q.y >= y0 && q.y <= y1 && inside(Math.abs(q.lat), q.y),
});
/** A rounded rectangle l0..l1 out from the centre line on both sides. */
const pair = (mat: string, name: string, l0: number, l1: number, y0: number, y1: number, r: number): NoseLayer =>
  face(mat, name, y0, y1, (l, y) => inRoundRect(l, y, (l0 + l1) / 2, (y0 + y1) / 2, (l1 - l0) / 2, (y1 - y0) / 2, r));
/** A rounded rectangle across the centre line, half width hw. */
const centred = (mat: string, name: string, hw: number, y0: number, y1: number, r: number): NoseLayer =>
  face(mat, name, y0, y1, (l, y) => inRoundRect(l, y, 0, (y0 + y1) / 2, hw, (y1 - y0) / 2, r));

// --- the refurbished front ------------------------------------------------------------------

/** The mask's edge by height: 0.13 m inside the moulding, up into the roof. */
const MASK_EDGE: Pt[] = [[1.3, 1.36], [FOLD, 1.385], [SHOULDER, 1.265], [3.42, 1.2]];
const MASK_FOOT = 1.3;
const maskEdge = (y: number): number => {
  const e = edgeAt(MASK_EDGE, y);
  const r = 0.24;
  const t = MASK_FOOT + r - y;
  return t <= 0 ? e : e - r + Math.sqrt(Math.max(0, r * r - t * t));
};

const REFURBISHED: NoseLayer[] = [
  { mat: "quarter", name: "quarters", where: { y: [3.4, 4] }, inside: (q) => q.y >= 3.4 },
  face("mask", "mask", MASK_FOOT, 3.41, (l, y) => l <= maskEdge(y)),
  face("cap", "header", 3.14, MTR_HEIGHT, (l) => l <= 0.73),
  face("rubber", "screen surround", 1.9, 3.135, (l, y) => l >= 0.7 && l <= edgeAt(MASK_EDGE, y) - 0.02),
  face("cabGlass", "screen", 1.935, 2.85, (l, y) => l >= 0.735 && l <= edgeAt(MASK_EDGE, y) - 0.055),
  face("display", "display", 2.885, 3.1, (l, y) => l >= 0.735 && l <= edgeAt(MASK_EDGE, y) - 0.055),
  face("hairline", "door seam", 1.06, 3.15, (l) => l <= 0.672),
  face("door", "door", MASK_FOOT, 3.137, (l) => l <= 0.66),
  face("plate", "door foot", 1.08, MASK_FOOT, (l) => l <= 0.66),
  face("under", "door sill", SOLE, 1.06, (l) => l <= 0.64),
  centred("red", "band", 1.22, 1.4, 1.63, 0.113),
];

// --- the 1979 front -------------------------------------------------------------------------

const ORIGINAL: NoseLayer[] = [
  // the moulding ends at the roof; its stripes run round the corners to its end
  { mat: "red", name: "wide stripe", where: { y: [1.31, 1.64] }, inside: (q) => q.y >= 1.31 && q.y <= 1.64 },
  { mat: "red", name: "thin stripe", where: { y: [1.17, 1.25] }, inside: (q) => q.y >= 1.17 && q.y <= 1.25 },
  pair("plate", "tray", 0.76, 1.31, 1.72, 1.98, 0.12),
  pair("frame", "screen frame", 0.75, 1.32, 2.0, 3.11, 0.12),
  pair("cabGlass", "screen", 0.785, 1.285, 2.035, 3.075, 0.095),
  face("display", "display", 2.79, 3.04, (l) => l >= 0.82 && l <= 1.25),
  centred("hairline", "door seam", 0.672, 1.0, 3.16, 0.09),
  centred("door", "door", 0.658, 1.0, 3.146, 0.078),
  face("red", "wide stripe", 1.31, 1.64, (l) => l <= 0.658),
  face("red", "thin stripe", 1.17, 1.25, (l) => l <= 0.658),
  face("under", "door sill", SOLE, 1.06, (l) => l <= 0.64),
];

// --- the Disneyland front -------------------------------------------------------------------

/** An edge of the mask: upright over 2.35 m, half an ellipse under it. */
const smile = (y: number, half: number, deep: number, lean: number): number => {
  if (y >= 2.35) return half - (y - 2.35) * lean;
  return half * Math.sqrt(Math.max(0, 1 - ((2.35 - y) / deep) ** 2));
};
const yellowEdge = (y: number): number => smile(y, 1.34, 1.22, 0.075);
const blueEdge = (y: number): number => smile(y, 1.285, 1.01, 0.06);
const screenEdge = (y: number): number => smile(y, 1.25, 0.97, 0.06);
/** The lamps' centre, the navy disc round them and the edge climbing from it back along the side, [d, y]. */
const LAMP = { lat: 1.17, y: 1.29, r: 0.18 };
const WING: Pt[] = [[0.16, 1.47], [0.22, 1.54], [0.32, 1.66], [0.5, 1.77], [CAB_JOIN, FOLD]];
const BLADE: { lo: Pt[]; hi: Pt[] } = { lo: [[0.09, 1.355], [0.3, 1.375], [CAB_JOIN, 1.373]], hi: [[0.09, 1.365], [0.3, 1.45], [CAB_JOIN, 1.507]] };

/** The navy dome's half width by height, the whole width from 3.5 m up. */
const DOME: Pt[] = [[3.38, 1.222], [3.5, 1.19], [3.54, 1.6]];

const DISNEY: NoseLayer[] = [
  { mat: "mask", name: "wings", where: { y: [1.05, FOLD] }, inside: (q) => {
    const l = Math.abs(q.lat);
    if (Math.hypot(l - LAMP.lat, q.y - LAMP.y) <= LAMP.r) return true;
    return l >= LAMP.lat && q.y >= (q.d < 0.5 ? 1.11 : 1.11 - (q.d - 0.5) * 0.4) && q.y <= edgeAt(WING, q.d);
  } },
  { mat: "yellow", name: "blades", where: { y: [1.35, 1.52] }, inside: (q) => Math.abs(q.lat) >= LAMP.lat + 0.13 && q.y >= edgeAt(BLADE.lo, q.d) && q.y <= edgeAt(BLADE.hi, q.d) },
  // the dome, the yellow line running on along its edge, white left outside it to the roof
  { mat: "yellow", name: "yellow line", where: { y: [3.38, 3.54] }, inside: (q) => q.y >= 3.38 && q.y <= 3.54 && Math.abs(q.lat) <= edgeAt(DOME, q.y) + 0.035 },
  { mat: "quarter", name: "dome", where: { y: [3.38, 4] }, inside: (q) => q.y >= 3.38 && Math.abs(q.lat) <= edgeAt(DOME, q.y) },
  face("yellow", "yellow line", 1.13, 3.4, (l, y) => l <= yellowEdge(y)),
  face("mask", "mask", 1.34, 3.4, (l, y) => l <= blueEdge(y)),
  face("red", "red smile", 1.416, 1.64, (l, y) => l <= 0.83 * Math.sqrt(Math.max(0, 1 - ((1.64 - y) / 0.224) ** 2))),
  face("rubber", "screen surround", 1.9, 3.0, (l, y) => l >= 0.77 && l <= screenEdge(y)),
  face("cabGlass", "screen", 1.925, 2.975, (l, y) => l >= 0.79 && l <= screenEdge(y) - 0.02),
  centred("rubber", "door window surround", 0.465, 1.89, 3.06, 0.02),
  centred("cabGlass", "door window", 0.435, 1.92, 3.03, 0.02),
];

// --- fittings -------------------------------------------------------------------------------

const box = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const disc = (r: number, n: number, ry = r): Pt[] => Array.from({ length: n }, (_, i): Pt => [r * Math.cos((2 * Math.PI * i) / n), ry * Math.sin((2 * Math.PI * i) / n)]);

/** A bar on the skin from a to b ([lat, y]), `t` wide, cut into `k` pieces that follow it. */
function strip(n: CabNose, mat: string, a: Pt, b: Pt, t: number, proud: number, k = 1): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [qx, qy] = [(-(b[1] - a[1]) / l) * (t / 2), ((b[0] - a[0]) / l) * (t / 2)];
  const tris: Pt[] = [];
  for (let i = 0; i < k; i++) {
    const [ax, ay] = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k];
    const [bx, by] = [a[0] + ((b[0] - a[0]) * (i + 1)) / k, a[1] + ((b[1] - a[1]) * (i + 1)) / k];
    tris.push([ax + qx, ay + qy], [bx + qx, by + qy], [bx - qx, by - qy], [ax + qx, ay + qy], [bx - qx, by - qy], [ax - qx, ay - qy]);
  }
  n.decal(mat, tris, proud);
}

/** A wiper: its spindle, the twin arm and the blade. */
function wiper(n: CabNose, s: number, foot: Pt, mid: Pt, tip: Pt): void {
  const at = (p: Pt): Pt => [s * p[0], p[1]];
  n.plate("rubber", s * foot[0], foot[1], disc(0.035, 8), 0.04, 0.05);
  strip(n, "rubber", at(foot), at(mid), 0.045, 0.036);
  strip(n, "rubber", at(mid), at(tip), 0.026, 0.028);
}

/** The MTR's roundel at (lat, y): a red boss with the white mark, an upright between two arcs. */
function roundel(n: CabNose, lat: number, y: number, r: number, boss: boolean): void {
  if (boss) {
    n.plate("bossRim", lat, y, disc(r, 18), 0.02, 0.03);
    n.plate("red", lat, y, disc(r * 0.88, 18), 0.026, 0.01);
  }
  const f = n.frameAt(lat, y);
  const at = (a: number, b: number): Vec3 => [f.p[0] + f.n[0] * 0.031 + f.t[0] * a + f.b[0] * b, f.p[1] + f.n[1] * 0.031 + f.t[1] * a + f.b[1] * b, f.p[2] + f.n[2] * 0.031 + f.t[2] * a + f.b[2] * b];
  const quad = (a: Pt, b: Pt, e: Pt, g: Pt): void => {
    const [p, q, u, v] = [at(a[0], a[1]), at(b[0], b[1]), at(e[0], e[1]), at(g[0], g[1])];
    n.m.facets("white", [p, q, u, p, u, v], f.n);
  };
  const [k, t] = [r / 0.11, 0.0085 * (r / 0.11)];
  quad([-t, -0.066 * k], [t, -0.066 * k], [t, 0.066 * k], [-t, 0.066 * k]);
  quad([-0.03 * k, -t], [-t, -t], [-t, t], [-0.03 * k, t]);
  quad([t, -t], [0.03 * k, -t], [0.03 * k, t], [t, t]);
  // the arcs, opening up and down, either side of the upright
  for (const e of [1, -1])
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) {
        const [g0, g1] = [(i / 3) * 1.35 + 0.12, ((i + 1) / 3) * 1.35 + 0.12];
        const pt = (rr: number, g: number): Pt => [s * rr * Math.sin(g), e * (0.066 * k - rr * Math.cos(g))];
        quad(pt(0.054 * k, g0), pt(0.054 * k, g1), pt(0.037 * k, g1), pt(0.037 * k, g0));
      }
}

/** Lettering on the skin centred at (lat, y). */
function letters(n: CabNose, mat: string, text: string, lat: number, y: number, h: number): void {
  const [w, gap] = [h * 0.6, h * 0.22];
  n.decal(mat, strokeText(text, lat - strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * 0.15), 0.006);
}

/** A digit on the moulding's side (`s` +1 the viewer's right), centred d behind the tip, read from outside. */
function sideDigit(n: CabNose, s: number, text: string, d: number, y: number, h: number): void {
  // where on the corner's arc or the side the skin lies d behind the tip at height yy
  const on = (dd: number, yy: number): number => {
    let lo = 1, hi = 4;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (n.at(mid, yy).d < dd) lo = mid;
      else hi = mid;
    }
    return s * lo;
  };
  const w = h * 0.6;
  const pts = strokeText(text, -w / 2, y, h, w, 0, false, h * 0.15).map(([a, b]): Vec3 => {
    const u = on(d + s * a, b);
    const p = n.at(u, b).p, q = n.normal(u, b);
    return [p[0] + q[0] * 0.006, p[1] + q[1] * 0.006, p[2] + q[2] * 0.006];
  });
  n.m.facets("lettering", pts, n.normal(on(d, y + h / 2), y + h / 2));
}

function refurbishedFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("header lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("rubber", s * 0.29, 3.35, box(0.32, 0.25), 0.014, 0.05);
      n.plate("lampClear", s * 0.29, 3.35, box(0.25, 0.18), 0.02, 0.02);
    }
    n.plate("lampRim", 0, 3.32, disc(0.11, 16), 0.012, 0.05);
    n.plate("lampGlass", 0, 3.32, disc(0.07, 14), 0.018, 0.02);
  });
  // the destination in red on the viewer's left, the train's number on the right
  m.scope("displays", () => {
    letters(n, "digits", "030", 0.99, 2.925, 0.13);
    for (const [y, l] of [[3.045, 0.14], [2.99, 0.17], [2.935, 0.15]] as Pt[]) strip(n, "destination", [-0.99 - l, y], [-0.99 + l, y], 0.022, 0.006, 2);
  });
  m.scope("wipers", () => { for (const s of [-1, 1]) wiper(n, s, [1.08, 1.86], [0.93, 2.12], [0.79, 2.46]); });
  m.scope("roundel", () => roundel(n, 0, 1.515, 0.112, true));
}

function originalFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("header lamp", () => {
    n.plate("rubber", 0, 3.36, disc(0.085, 16), 0.012, 0.05);
    n.plate("lampGlass", 0, 3.36, disc(0.055, 14), 0.018, 0.02);
  });
  m.scope("wipers", () => { for (const s of [-1, 1]) wiper(n, s, [1.02, 1.9], [0.9, 2.14], [0.83, 2.46]); });
}

function disneyFittings(m: MeshBuilder, n: CabNose): void {
  m.scope("door seams", () => {
    for (const s of [-1, 1]) strip(n, "navyLine", [s * 0.74, SOLE + 0.01], [s * 0.74, 3.33], 0.014, 0.005, 14);
    strip(n, "navyLine", [-0.747, 3.33], [0.747, 3.33], 0.014, 0.005, 6);
  });
  // the set's number on the moulding's sides
  m.scope("set number", () => { for (const s of [-1, 1]) sideDigit(n, s, "2", 0.64, 2.93, 0.15); });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      n.plate("navyLine", s * LAMP.lat, LAMP.y, disc(0.14, 20), 0.014, 0.05);
      n.plate("lampRim", s * LAMP.lat, LAMP.y, disc(0.108, 18), 0.02, 0.04);
      n.plate("lampGlass", s * LAMP.lat, LAMP.y, disc(0.09, 18), 0.026, 0.02);
    }
  });
  m.scope("wipers", () => { for (const s of [-1, 1]) wiper(n, s, [1.04, 1.83], [0.98, 2.2], [0.93, 2.62]); });
  m.scope("roundel", () => roundel(n, 0, 1.53, 0.11, true));
}

// --- the surfaces ---------------------------------------------------------------------------

const ROWS: Record<MtrFront, number[]> = {
  refurbished: [1.3, 2.5, 3.32, 3.5, 3.61, 3.67],
  original: [1.3, 2.5, 3.45, 3.57, 3.64, 3.68],
  disney: [1.3, 2.15, 2.5, 3.32, 3.5, 3.61, 3.67],
};
const FITTINGS: Record<MtrFront, (m: MeshBuilder, n: CabNose) => void> = { refurbished: refurbishedFittings, original: originalFittings, disney: disneyFittings };
const LAYERS: Record<MtrFront, NoseLayer[]> = { refurbished: REFURBISHED, original: ORIGINAL, disney: DISNEY };

/** The face's cross-section at its join: the car's own over the solebar. */
const section = (): Pt[] => halfSlice(profile("aCar"), CAB_JOIN).slice(2);

function faceOf(f: MtrFront): BusFace {
  const q = FACE_CORNER[f];
  const s: SeriesCabFace = {
    dJoin: CAB_JOIN, dSide: 0.6,
    profile: FACE_PROFILE[f],
    corner: section().map(([z, y]): Pt => [y, Math.max(0.05, z - q.flat)]),
    cornerDepth: [[SOLE, q.depth], [SHOULDER, q.depth], [MTR_HEIGHT, q.depth * 0.4]],
    bulge: [[SOLE, q.bulge], [SHOULDER, q.bulge], [MTR_HEIGHT, 0]],
    cols: f === "disney" ? [5, 5, 1, 1] : [4, 4, 1, 1],
    rowCrossings: true,
    tolerance: f === "disney" ? 0.01 : f === "refurbished" ? 0.006 : 0.012,
    rows: ROWS[f],
    roofFrom: MTR_HEIGHT + 1,
    panes: [],
    layers: LAYERS[f],
    fittings: FITTINGS[f],
  };
  return { face: s, bands: [[0, MTR_HEIGHT + 1, "cap"]], roof: "quarter" };
}
const FACES: Record<MtrFront, BusFace> = { refurbished: faceOf("refurbished"), original: faceOf("original"), disney: faceOf("disney") };

// --- the bumpers ----------------------------------------------------------------------------

/** A closed solid through level rings of points (as many each, bottom up), its faces turned outward. */
function rings(m: MeshBuilder, mat: string, levels: Vec3[][]): void {
  const all = levels.flat();
  const mean = (ps: Vec3[]): Vec3 => [ps.reduce((t, p) => t + p[0], 0) / ps.length, ps.reduce((t, p) => t + p[1], 0) / ps.length, ps.reduce((t, p) => t + p[2], 0) / ps.length];
  const mid = mean(all);
  for (let j = 0; j + 1 < levels.length; j++) {
    const [lo, hi] = [levels[j]!, levels[j + 1]!];
    for (let i = 0; i < lo.length; i++) {
      const k = (i + 1) % lo.length;
      const at = mean([lo[i]!, lo[k]!, hi[i]!, hi[k]!]);
      m.facets(mat, [lo[i]!, lo[k]!, hi[k]!, lo[i]!, hi[k]!, hi[i]!], [at[0] - mid[0], 0, at[2] - mid[2]]);
    }
  }
  const cap = (ring: Vec3[], up: number): void => {
    const t: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) t.push(ring[0]!, ring[i]!, ring[i + 1]!);
    m.facets(mat, t, [0, up, 0]);
  };
  cap(levels[0]!, -1);
  cap(levels[levels.length - 1]!, 1);
}

/** The corner's plan from `l0` out round to the side and back to d1: front plane at d0, half width hw, corner r by depth. */
function cornerPlan(l0: number, hw: number, d0: number, d1: number, r: number, depth: number, from = 0): Pt[] {
  const out: Pt[] = from > 0 ? [] : [[d0, l0]];
  for (let i = 0; i <= 5; i++) {
    const a = from + ((Math.PI / 2 - from) * i) / 5;
    out.push([d0 + depth * (1 - Math.cos(a)), hw - r + r * Math.sin(a)]);
  }
  out.push([d1, hw], [d1, l0]);
  return out;
}

/** The urban bumper: two silver halves, the lamps deep in a black recess over each lip, the opening between them for the coupler. */
function splitBumper(m: MeshBuilder, X: (d: number) => number, original: boolean): void {
  const r = original ? 0.13 : 0.25, depth = original ? 0.16 : 0.27;
  const back = 0.64;
  for (const s of [1, -1])
    m.scope(s > 0 ? "right half" : "left half", () => {
      const level = (plan: Pt[], y: number): Vec3[] => plan.map(([d, l]): Vec3 => [X(d), y, s * l]);
      m.scope("lip", () => rings(m, original ? "cap" : "bumper", [
        level(cornerPlan(0.64, 1.38, 0.09, back, r, depth), 0.52),
        level(cornerPlan(0.63, 1.44, 0.03, back, r, depth), 0.58),
        level(cornerPlan(0.63, 1.455, 0.005, back, r, depth), 0.745),
      ]));
      // the recess between lip and face, and the moulding closing its outer end
      m.scope("recess", () => rings(m, "rubber", [0.742, SOLE + 0.004].map((y) => level([[0.13, 0.64], [0.13, 1.32], [back - 0.01, 1.32], [back - 0.01, 0.64]], y))));
      const start = Math.asin(Math.max(0, (1.3 - (1.455 - r)) / r));
      m.scope("corner", () => rings(m, original ? "cap" : "bumper", [0.744, 0.965].map((y) => level(cornerPlan(1.3, 1.455, 0.005, back, r, depth, Math.max(0.05, start)), y))));
      m.scope("bumper lamps", () => {
        const at = (mat: string, l0: number, l1: number, y0: number, y1: number, front: number, deep = 0.02) => block(m, mat, X(front + deep), X(front), y0, y1, ...side(s, l0, l1));
        if (original) {
          // the 1979 lamps' own light plate, dark ovals in it
          at("plate", 0.65, 1.24, 0.765, 0.955, 0.06, 0.08);
          at("rubber", 0.69, 0.9, 0.79, 0.93, 0.05);
          at("rubber", 0.96, 1.17, 0.79, 0.93, 0.05);
          at("lampGlass", 0.72, 0.87, 0.805, 0.915, 0.04);
          at("lampRed", 0.99, 1.14, 0.805, 0.915, 0.04);
        } else {
          at("equipment", 0.645, 1.03, 0.76, 0.915, 0.06, 0.08);
          at("lampGlass", 0.67, 0.82, 0.78, 0.895, 0.045);
          at("lampRed", 0.87, 0.99, 0.785, 0.89, 0.045);
        }
      });
    });
  m.scope("coupler opening", () => {
    block(m, "under", X(0.7), X(0.34), 0.5, SOLE + 0.004, -0.632, 0.632);
    // the anticlimber beam under the door's sill
    block(m, "equipment", X(0.4), X(-0.03), 0.905, 0.972, -0.615, 0.615);
    for (const z of [-0.22, 0.22]) block(m, "coupler", X(0.3), X(-0.045), 0.965, 1.01, z - 0.06, z + 0.06);
  });
}

/** The coupler's electric head, hoses and swing gear round the plain centre coupler (mtrMTrain.ts). */
function couplerGear(m: MeshBuilder, X: (d: number) => number): void {
  block(m, "coupler", X(-0.06), X(-0.31), 0.4, 0.53, -0.21, 0.21);
  block(m, "yellow", X(-0.3), X(-0.315), 0.43, 0.5, -0.035, 0.035);
  // the plate over the head and the links the electric head hangs on
  block(m, "box", X(0.1), X(-0.24), 1.012, 1.045, -0.2, 0.2);
  for (const z of [-0.14, 0.14]) block(m, "underframe", X(-0.08), X(-0.2), 0.52, 0.7, z - 0.025, z + 0.025);
  for (const s of [-1, 1]) {
    const pts: Vec3[] = [[X(0.2), 0.62, s * 0.42], [X(-0.02), 0.42, s * 0.36], [X(-0.04), 0.32, s * 0.24], [X(-0.02), 0.42, s * 0.14]];
    for (let i = 0; i + 1 < pts.length; i++) m.rod("rubber", pts[i]!, pts[i + 1]!, 0.025, 5);
  }
}

/** The Disneyland bumper: one silver cover across the front with a rolled middle, joints to its corner pieces and oval tail lamps. */
function rolledBumper(m: MeshBuilder, X: (d: number) => number): void {
  // [y, how far its middle stands ahead of the foot, half width]
  const rows: Array<[number, number, number]> = [[0.5, -0.08, 1.36], [0.56, 0.0, 1.42], [0.62, 0.1, 1.45], [0.7, 0.26, 1.46], [0.78, 0.33, 1.47], [0.86, 0.27, 1.47], [0.92, 0.13, 1.47], [0.95, 0.03, 1.47]];
  /** The cover's front at `l` out on a row: the roll dies away 1.15 m out, the corner turns behind it. */
  const at = (row: [number, number, number], l: number): number => {
    const out = row[1], hw = row[2];
    const base = -0.02;
    const roll = Math.max(0, 1 - (l / 1.2) ** 6);
    const r = 0.34, a = hw - r;
    const turn = l <= a ? 0 : 0.3 * (1 - Math.sqrt(Math.max(0, 1 - ((l - a) / r) ** 2)));
    return -(out > 0 ? out * roll : out) + base + turn + 0.05 * (l / hw) ** 2;
  };
  const lats = [0, 0.4, 0.8, 0.95, 1.05, 1.13, 1.2, 1.28, 1.35, 1.41, 1.45, 1.48];
  const plan = (row: [number, number, number]): Vec3[] => {
    const half = lats.map((l) => l * (row[2] / 1.48));
    const right = half.map((l): Vec3 => [X(at(row, l)), row[0], -l]);
    const left = half.slice(1).map((l): Vec3 => [X(at(row, l)), row[0], l]);
    left.reverse();
    return [...left, ...right, [X(0.64), row[0], -row[2]], [X(0.64), row[0], row[2]]];
  };
  m.scope("cover", () => {
    const P = rows.map(plan);
    const n = P[0]!.length;
    for (let j = 0; j + 1 < P.length; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        const [a, b, u, v] = [P[j]![i]!, P[j]![k]!, P[j + 1]![k]!, P[j + 1]![i]!];
        const c: Vec3 = [(a[0] + b[0] + u[0] + v[0]) / 4 - X(0.35), 0, (a[2] + b[2] + u[2] + v[2]) / 4];
        m.facets("bumper", [a, b, u, a, u, v], [Math.abs(c[0]) < 1e-6 ? 0.01 : c[0] * 4, 0, c[2]]);
      }
    for (const [j, up] of [[0, -1], [P.length - 1, 1]] as Pt[]) {
      const ring = P[j]!;
      const mid: Vec3 = [X(0.35), ring[0]![1], 0];
      const t: Vec3[] = [];
      for (let i = 0; i < n; i++) t.push(mid, ring[i]!, ring[(i + 1) % n]!);
      m.facets("bumper", t, [0, up, 0]);
    }
  });
  // the shadow line under the face
  m.scope("shadow line", () => block(m, "rubber", X(0.62), X(0.05), 0.945, SOLE + 0.004, -1.2, 1.2));
  m.scope("bumper lamps", () => {
    for (const s of [-1, 1]) {
      const d = at(rows[4]!, 1.0);
      const f = (ry: number, rz: number, x: number): Vec3[] => disc(rz, 16, ry).map(([a, b]): Vec3 => [X(d - x + 0.1 * a), 0.795 + b, s * (1.0 + a)]);
      m.slab("lampRim", f(0.095, 0.145, 0.045), [-0.12, 0, 0]);
      m.slab("lampRed", f(0.075, 0.12, 0.055), [-0.04, 0, 0]);
    }
  });
  m.scope("joints", () => {
    for (const s of [-1, 1]) {
      const pts = rows.map((row): Vec3 => [X(at(row, 1.24) - 0.004), row[0], s * 1.24]);
      const t: Vec3[] = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        t.push([a[0], a[1], a[2] - 0.006], [a[0], a[1], a[2] + 0.006], [b[0], b[1], b[2] + 0.006], [a[0], a[1], a[2] - 0.006], [b[0], b[1], b[2] + 0.006], [b[0], b[1], b[2] - 0.006]);
      }
      m.facets("rubber", t, [1, 0, 0]);
    }
  });
}

/** Draws a cab car's front, its foot at model x X(0), the car facing +X. */
export function drawFront(m: MeshBuilder, X: (d: number) => number, front: MtrFront): void {
  m.scope("face", () => drawFaceOn(m, FACES[front], 1, X(0), section()));
  m.scope("bumper", () => (front === "disney" ? rolledBumper(m, X) : splitBumper(m, X, front === "original")));
  // the body's floor carried forward to the bumper
  m.scope("floor", () => {
    block(m, "under", X(CAB_JOIN), X(0.62), 0.6, SOLE + 0.003, -1.36, 1.36);
    for (const s of [-1, 1]) block(m, "sill", X(CAB_JOIN - 0.004), X(0.63), 0.846, SOLE + 0.001, ...side(s, 1.35, 1.445));
  });
  if (front !== "disney") m.scope("coupler gear", () => couplerGear(m, X));
}
