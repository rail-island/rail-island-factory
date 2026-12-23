// The Rhaetian Railway's Ge 4/4 III (proc-vehicle-rhb-ge443, SLM and ABB, 1993-99), the
// metre-gauge Bo'Bo' of the Albula and Vereina lines, as 647 "Gruesch" in the plain red of
// 2020. Its body is a folded sheet: the maker's own 1:45 cut-out sheet gives every panel, and
// the cameras of six photographs solved over it agree to about 2 px (assets/rhb-ge443/SOURCES.md;
// features and measurements in docs/models/recognisable-locos.md "rhb-ge443").
//
// The engine is the same turned by 180 degrees: the right side and the +X end are drawn once
// and turned (`both`); only the boxes under the floor and the raised pantograph differ. A side
// is read in x (its cab door at -x), an end in `lat`, the reader's right seen from ahead.
// Metres, +X forward, +Y up, +Z right, the rail's top at 0.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { KIT_PALETTE, c, rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";
import { locoLod } from "./lodLocos.ts";

type Pt = readonly [number, number];
type Span = readonly [number, number];

export const GE443_NUMBER = "647";
/** Half the length over the couplers (16.0 m); the bogies' pivots and half their wheelbase. */
export const GE443_HALF = 8.0, GE443_PIVOT = 4.53, GE443_BASE = 1.2;
const WHEEL_R = 0.535;

// --- the folded body --------------------------------------------------------------------------

/** The skirt's foot, the pale line, the fold along the side, the eave, the roof's ridge and its sunk middle. */
export const GE443_Y = { foot: 0.55, line: 1.21, lineTop: 1.285, fold: 2.0, eave: 3.075, ridge: 3.64, pan: 3.43 } as const;
const Y = GE443_Y;
/** Half widths at the foot, the line and fold, the eave, the ridge and the sunk middle. */
export const GE443_W = { foot: 1.34, fold: 1.4, eave: 1.32, ridge: 0.945, pan: 0.72 } as const;
const W = GE443_W;
/** The side's end edge: furthest out between line and fold, raked back to the eave and under the skirt. */
const POST = { foot: 7.0, fold: 7.18, eave: 6.85 } as const;
/** The front's flat middle: the upright lower face, the apron over it, the windscreen's foot, the brow's top. */
export const GE443_FRONT = { x: 7.735, w: 0.856, top: 1.735, screen: { x: 7.575, y: 2.125, w: 0.905 }, brow: { x: 6.9, y: 3.345, w: 1.15 } } as const;
const F = GE443_FRONT;
/** Where the sloped roof ends begin. */
const ROOF_X = 5.63, PAN_X = 6.68;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The side wall's half width by height. */
const wallZ = (y: number): number => y <= Y.line ? lerp(W.foot, W.fold, (y - Y.foot) / (Y.line - Y.foot)) : y <= Y.fold ? W.fold : lerp(W.fold, W.eave, (y - Y.fold) / (Y.eave - Y.fold));
const onSide: Place = (x, y, d) => [x, y, wallZ(y) + d];
const OUT: Vec3 = [0, 0, 1];

/** The raked front above the apron: k runs from 0 in the middle over the soft fold at 1 to the pillar at 2. */
const FILLET = 0.22;
function screenAt(k: number, y: number): Vec3 {
  const a = Math.abs(k), s = Math.sign(k), t = (y - F.screen.y) / (F.brow.y - F.screen.y);
  const fold: Pt = [lerp(F.screen.x, F.brow.x, t), lerp(F.screen.w, F.brow.w, t)];
  const u = (y - Y.fold) / (Y.eave - Y.fold), v = (y - Y.eave) / (F.brow.y - Y.eave);
  const post: Pt = u <= 1 ? [lerp(POST.fold, POST.eave, u), lerp(W.fold, W.eave, u)] : [lerp(POST.eave, F.brow.x, v), lerp(W.eave, F.brow.w, v)];
  const on = (q: number): Pt => (q <= 1 ? [fold[0], fold[1] * q] : [lerp(fold[0], post[0], q - 1), lerp(fold[1], post[1], q - 1)]);
  let p = on(a);
  if (Math.abs(a - 1) < FILLET) {
    const g = (a - 1 + FILLET) / (2 * FILLET), [p0, p1] = [on(1 - FILLET), on(1 + FILLET)];
    p = [0, 1].map((i) => (1 - g) ** 2 * p0[i]! + 2 * g * (1 - g) * fold[i]! + g * g * p1[i]!) as unknown as Pt;
  }
  return [p[0], y, -s * p[1]];
}

/** Places on the front's planes (`lat` to the reader's right, which is -z): the lower face, the apron, the raked plane of screen and brow. */
const onFace: Place = (l, y, d) => [F.x + d, y, -l];
const FACE_N: Vec3 = [1, 0, 0];
const plane = (x0: number, y0: number, x1: number, y1: number): { at: Place; n: Vec3 } => {
  const L = Math.hypot(x0 - x1, y1 - y0), n: Vec3 = [(y1 - y0) / L, (x0 - x1) / L, 0];
  return { at: (l, y, d) => [lerp(x0, x1, (y - y0) / (y1 - y0)) + n[0] * d, y + n[1] * d, -l], n };
};
const APRON = plane(F.x, F.top, F.screen.x, F.screen.y);
const RAKE = plane(F.screen.x, F.screen.y, F.brow.x, F.brow.y);
/** The same plane following its soft fold outwards. */
const onBrow: Place = (l, y, d) => {
  let [a, b] = [0, 2];
  for (let i = 0; i < 24; i++) { const k = (a + b) / 2; if (-screenAt(k, y)[2] < Math.abs(l)) a = k; else b = k; }
  const p = screenAt(Math.sign(l) * a, y);
  return [p[0] + RAKE.n[0] * d, p[1] + RAKE.n[1] * d, p[2]];
};
/** The swept corner beside the lower face: t from the face's edge back to the side, `s` the side of the engine. */
const CORNER_L = Math.hypot(F.x - POST.fold, W.fold - F.w);
const onCorner = (s: number): { at: Place; n: Vec3 } => {
  const [ux, uz] = [(POST.fold - F.x) / CORNER_L, (W.fold - F.w) / CORNER_L];
  return { at: (t, y, d) => [F.x + ux * t + uz * d, y, s * (F.w + uz * t - ux * d)], n: [uz, 0, -ux * s] };
};
/** The roof's slope over the right side: t up from the eave. */
const SLOPE_L = Math.hypot(W.eave - W.ridge, Y.ridge - Y.eave);
const SLOPE_N: Vec3 = [0, (W.eave - W.ridge) / SLOPE_L, (Y.ridge - Y.eave) / SLOPE_L];
const onSlope: Place = (x, t, d) => [x, Y.eave + SLOPE_N[2] * t + SLOPE_N[1] * d, W.eave - SLOPE_N[1] * t + SLOPE_N[2] * d];

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE,
  paint: c("#cc161c", 0.42), seam: c("#8a0e13", 0.6), skirt: c("#54575d", 0.6), skirtDark: c("#36383c", 0.75), line: c("#cfd0cc", 0.55),
  roof: c("#a4a8ac", 0.6), roofPan: c("#85888a", 0.8), joint: c("#6d7074", 0.7), mesh: c("#4c4038", 0.85), meshRib: c("#65564b", 0.8),
  black: c("#1d1e20", 0.75), coupler: c("#494643", 0.7), plough: c("#4a4d52", 0.7), white: c("#f0f0ec", 0.5), plate: c("#9da0a2", 0.5),
  rail: { color: "#b9bcbd", metallic: 0.3, roughness: 0.45 }, bogie: c("#323335", 0.8), bogieLight: c("#5c5d5e", 0.75), tyre: { color: "#48494c", metallic: 0.25, roughness: 0.55 }, web: c("#32302e", 0.85),
  tank: c("#6c6d6e", 0.7), tankEnd: c("#a39f93", 0.7), gold: c("#edb41c", 0.5), blue: c("#1b5a9e", 0.5), ink: c("#2a2a2a", 0.6), hose: c("#232426", 0.9), knob: c("#a4171c", 0.5),
  pantograph: { color: "#4d5054", metallic: 0.2, roughness: 0.6 }, insulator: c("#5d3a2f", 0.45),
};

/** Draws a half as it stands and turned by 180 degrees. */
function both(m: MeshBuilder, names: readonly [string, string], fn: () => void): void {
  m.scope(names[0], fn);
  m.scope(names[1], () => m.turned(0, fn));
}
const tris = (...q: Vec3[][]): Vec3[] => q.flatMap((p) => p.slice(2).flatMap((_, i) => [p[0]!, p[i + 1]!, p[i + 2]!]));

/** The right side's sheets, end to end. */
function sideShell(m: MeshBuilder): void {
  const band = (mat: string, y0: number, x0: number, y1: number, x1: number): void =>
    m.facets(mat, tris([[-x0, y0, wallZ(y0)], [x0, y0, wallZ(y0)], [x1, y1, wallZ(y1)], [-x1, y1, wallZ(y1)]]), OUT);
  band("skirt", Y.foot, POST.foot, Y.line, POST.fold);
  band("line", Y.line, POST.fold, Y.lineTop, POST.fold);
  band("paint", Y.lineTop, POST.fold, Y.fold, POST.fold);
  band("paint", Y.fold, POST.fold, Y.eave, POST.eave);
  m.scope("roof slope", () => {
    m.facets("roof", tris([[-ROOF_X, Y.eave, W.eave], [ROOF_X, Y.eave, W.eave], [ROOF_X, Y.ridge, W.ridge], [-ROOF_X, Y.ridge, W.ridge]]), SLOPE_N);
    m.facets("roof", tris([[-ROOF_X, Y.ridge, W.ridge], [ROOF_X, Y.ridge, W.ridge], [ROOF_X, Y.pan, W.pan], [-ROOF_X, Y.pan, W.pan]]), [0, 1, -1]);
  });
}

/** Rows and columns of the raked front: glass, its black rim, the paint round them; the corner cells are cut across. */
const ROWS = [2.125, 2.133, 2.163, 2.24, 2.6, 2.93, 3.005, 3.035, Y.eave, F.brow.y];
const COLS = [0, 0.78, 0.89, 1, 1.11, 1.22, 1.7, 1.8, 1.87, 2];
const GLASS = { k: 1.8, y: [2.163, 3.005] } as const, RIM = { k: 1.87, y: [2.133, 3.035] } as const;

/** The +X end's sheets: the skirt drawn in under the line, the upright face with its swept corners, the apron, the raked front, the sloped roof end. */
function endShell(m: MeshBuilder): void {
  const N: Vec3 = [1, 0.2, 0];
  m.scope("lower face", () => {
    const foot: Pt = [7.36, 0.585];
    m.facets("skirtDark", tris([[foot[0], Y.foot, -foot[1]], [foot[0], Y.foot, foot[1]], [F.x, Y.line, F.w], [F.x, Y.line, -F.w]]), N);
    for (const s of [-1, 1]) {
      const cn = onCorner(s).n;
      m.facets("skirt", tris([[foot[0], Y.foot, s * foot[1]], [POST.foot, Y.foot, s * W.foot], [POST.fold, Y.line, s * W.fold], [F.x, Y.line, s * F.w]]), cn);
      m.facets("line", tris([[F.x, Y.line, s * F.w], [POST.fold, Y.line, s * W.fold], [POST.fold, Y.lineTop, s * W.fold], [F.x, Y.lineTop, s * F.w]]), cn);
      m.facets("paint", tris([[F.x, Y.lineTop, s * F.w], [POST.fold, Y.lineTop, s * W.fold], [POST.fold, Y.fold, s * W.fold], [F.x, F.top, s * F.w]]), cn);
    }
    m.facets("line", tris([[F.x, Y.line, -F.w], [F.x, Y.line, F.w], [F.x, Y.lineTop, F.w], [F.x, Y.lineTop, -F.w]]), N);
    m.facets("paint", tris([[F.x, Y.lineTop, -F.w], [F.x, Y.lineTop, F.w], [F.x, F.top, F.w], [F.x, F.top, -F.w]]), N);
  });
  m.scope("apron", () => {
    const y0 = F.screen.y, foot = (s: number): Vec3 => [F.x, F.top, -s * F.w], fold = (s: number): Vec3 => [POST.fold, Y.fold, -s * W.fold];
    m.facets("paint", tris([foot(-1), foot(1), screenAt(0.78, y0), screenAt(0, y0), screenAt(-0.78, y0)]), APRON.n);
    for (const s of [-1, 1]) m.facets("paint", tris([foot(s), fold(s), ...[2, 1.22, 1.11, 1, 0.89, 0.78].map((k) => screenAt(s * k, y0))].map((p) => p)), [1, 1, -s * 0.6]);
  });
  m.scope("screen and brow", () => {
    const out: Record<string, Vec3[]> = { glass: [], rubber: [], paint: [] };
    const zone = (k: number, y: number): string => (k < GLASS.k && y > GLASS.y[0] && y < GLASS.y[1] ? "glass" : k < RIM.k && y > RIM.y[0] && y < RIM.y[1] ? "rubber" : "paint");
    for (const s of [-1, 1])
      for (let i = 1; i < COLS.length; i++)
        for (let j = 1; j < ROWS.length; j++) {
          const [k0, k1, y0, y1] = [COLS[i - 1]!, COLS[i]!, ROWS[j - 1]!, ROWS[j]!], mat = zone((k0 + k1) / 2, (y0 + y1) / 2);
          const P = (k: number, y: number): Vec3 => screenAt(s * k, y);
          // a cell at an outer corner of the glass or the rim: its outer half is the next zone's
          const cut = [[GLASS, "glass", "rubber"], [RIM, "rubber", "paint"]].find(([z, a]) => mat === a && k1 === (z as typeof GLASS).k && (y0 === (z as typeof GLASS).y[0] || y1 === (z as typeof GLASS).y[1])) as [typeof GLASS, string, string] | undefined;
          if (!cut) out[mat]!.push(...tris([P(k0, y0), P(k1, y0), P(k1, y1), P(k0, y1)]));
          else {
            const low = y0 === cut[0].y[0];
            out[mat]!.push(P(k0, y0), P(k0, y1), P(k1, low ? y1 : y0));
            out[cut[2]]!.push(P(k1, y0), P(k1, y1), P(k0, low ? y0 : y1));
          }
        }
    for (const mat of Object.keys(out)) {
      // the corner cell on the brow's top closes to a line
      const t = out[mat]!, keep: Vec3[] = [];
      for (let i = 0; i < t.length; i += 3) { const [a, b, d] = [t[i]!, t[i + 1]!, t[i + 2]!]; if ([[a, b], [b, d], [a, d]].every(([p, q]) => Math.hypot(p![0] - q![0], p![1] - q![1], p![2] - q![2]) > 1e-6)) keep.push(a, b, d); }
      m.facets(mat, keep, N);
    }
  });
  m.scope("roof end", () => {
    for (const s of [-1, 1]) {
      const [S, O, C, R, Q, T]: Vec3[] = [[ROOF_X, Y.eave, s * W.eave], [POST.eave, Y.eave, s * W.eave], [F.brow.x, F.brow.y, s * F.brow.w], [ROOF_X, Y.ridge, s * W.ridge], [ROOF_X, Y.pan, s * W.pan], [PAN_X, Y.pan, s * W.pan]] as Vec3[] as [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
      m.facets("roof", tris([S!, O!, C!, R!]), [0, SLOPE_N[1], s * SLOPE_N[2]]);
      m.facets("roof", tris([R!, C!, T!, Q!]), [0.2, 1, -s * 0.6]);
    }
    m.facets("roof", tris([[F.brow.x, F.brow.y, -F.brow.w], [F.brow.x, F.brow.y, F.brow.w], [PAN_X, Y.pan, W.pan], [PAN_X, Y.pan, -W.pan]]), [0.3, 1, 0]);
  });
}

// --- lettering --------------------------------------------------------------------------------

/** A polyline as mitred quads `t` thick, in the line's own units. */
function stroke(line: readonly Pt[], t: number): Ring[] {
  const closed = Math.hypot(line[0]![0] - line.at(-1)![0], line[0]![1] - line.at(-1)![1]) < 1e-9, n = line.length;
  const nor = (i: number): Pt => { const [a, b] = [line[i]!, line[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const at = line.map((p, i): readonly [Pt, Pt] => {
    const a = i > 0 ? nor(i - 1) : closed ? nor(n - 2) : nor(0), b = i < n - 1 ? nor(i) : closed ? nor(0) : nor(n - 2);
    const k = t / 2 / Math.max(0.45, (1 + a[0] * b[0] + a[1] * b[1]));
    return [[p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k], [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]];
  });
  return line.slice(1).map((_, i): Ring => [[...at[i]![0]], [...at[i]![1]], [...at[i + 1]![1]], [...at[i + 1]![0]]]);
}

/** The railway's bold narrow letters: width and centre lines over the capitals' height, drawn `FAT` thick. */
const FAT = 0.185;
const ARCH: Pt[] = [[0.0925, 0.47], [0.19, 0.6275], [0.31, 0.6275], [0.4075, 0.53], [0.4075, 0]];
const BOWL: Pt[] = [[0.4075, 0.6275], [0.2, 0.6275], [0.0925, 0.52], [0.0925, 0.2], [0.2, 0.0925], [0.4075, 0.0925]];
const POLE: Pt[] = [[0.4075, 0], [0.4075, 0.72]];
const DOTS: Pt[][] = [[[0.08, 0.88], [0.21, 0.88]], [[0.29, 0.88], [0.42, 0.88]]];
const GLYPHS: Record<string, readonly [number, ReadonlyArray<readonly Pt[]>]> = {
  R: [0.54, [[[0.0925, 0], [0.0925, 1]], [[0.0925, 0.9075], [0.31, 0.9075], [0.43, 0.8], [0.43, 0.58], [0.31, 0.47], [0.0925, 0.47]], [[0.27, 0.47], [0.44, 0]]]],
  B: [0.54, [[[0.0925, 0], [0.0925, 1]], [[0.0925, 0.9075], [0.3, 0.9075], [0.4, 0.82], [0.4, 0.63], [0.3, 0.53], [0.0925, 0.53]], [[0.3, 0.53], [0.44, 0.42], [0.44, 0.2], [0.32, 0.0925], [0.0925, 0.0925]]]],
  F: [0.44, [[[0.0925, 0], [0.0925, 1]], [[0.0925, 0.9075], [0.43, 0.9075]], [[0.0925, 0.5], [0.4, 0.5]]]],
  V: [0.56, [[[0.08, 1], [0.28, 0.05], [0.48, 1]]]],
  G: [0.54, [[[0.45, 0.72], [0.45, 0.8], [0.35, 0.9075], [0.2, 0.9075], [0.0925, 0.8], [0.0925, 0.2], [0.2, 0.0925], [0.44, 0.0925], [0.44, 0.45], [0.28, 0.45]]]],
  h: [0.5, [[[0.0925, 0], [0.0925, 1]], ARCH]],
  n: [0.5, [[[0.0925, 0], [0.0925, 0.72]], ARCH]],
  r: [0.36, [[[0.0925, 0], [0.0925, 0.72]], [[0.0925, 0.45], [0.2, 0.62], [0.35, 0.62]]]],
  a: [0.5, [BOWL, POLE]],
  "\u00e4": [0.5, [BOWL, POLE, ...DOTS]],
  u: [0.5, [[[0.0925, 0.72], [0.0925, 0.2], [0.2, 0.0925], [0.4075, 0.0925]], POLE]],
  "\u00fc": [0.5, [[[0.0925, 0.72], [0.0925, 0.2], [0.2, 0.0925], [0.4075, 0.0925]], POLE, ...DOTS]],
  t: [0.4, [[[0.2, 0], [0.2, 0.95]], [[0, 0.6275], [0.4, 0.6275]]]],
  i: [0.185, [[[0.0925, 0], [0.0925, 0.72]], [[0.0925, 0.82], [0.0925, 0.99]]]],
  s: [0.42, [[[0.38, 0.53], [0.3, 0.6275], [0.17, 0.6275], [0.1, 0.55], [0.13, 0.43], [0.31, 0.3], [0.33, 0.17], [0.25, 0.0925], [0.12, 0.0925], [0.03, 0.18]]]],
  c: [0.41, [[[0.4, 0.55], [0.32, 0.6275], [0.2, 0.6275], [0.0925, 0.52], [0.0925, 0.2], [0.2, 0.0925], [0.32, 0.0925], [0.4, 0.17]]]],
  e: [0.5, [[[0.0925, 0.35], [0.4075, 0.35], [0.4075, 0.52], [0.31, 0.6275], [0.2, 0.6275], [0.0925, 0.52], [0.0925, 0.2], [0.2, 0.0925], [0.42, 0.0925]]]],
  o: [0.5, [[[0.0925, 0.36], [0.0925, 0.2], [0.2, 0.0925], [0.3, 0.0925], [0.4075, 0.2], [0.4075, 0.52], [0.3, 0.6275], [0.2, 0.6275], [0.0925, 0.52], [0.0925, 0.36]]]],
  v: [0.48, [[[0.08, 0.72], [0.24, 0.05], [0.4, 0.72]]]],
  f: [0.35, [[[0.35, 0.9075], [0.26, 0.9075], [0.17, 0.82], [0.17, 0]], [[0, 0.6275], [0.33, 0.6275]]]],
  "6": [0.5, [[[0.43, 0.9075], [0.26, 0.9075], [0.0925, 0.7], [0.0925, 0.2], [0.2, 0.0925], [0.3, 0.0925], [0.4075, 0.2], [0.4075, 0.43], [0.3, 0.54], [0.0925, 0.54]]]],
  "4": [0.54, [[[0.37, 0], [0.37, 1]], [[0.37, 0.97], [0.07, 0.3]], [[0, 0.27], [0.54, 0.27]]]],
  "7": [0.48, [[[0, 0.9075], [0.4, 0.9075], [0.17, 0]]]],
  "/": [0.3, [[[0.02, -0.05], [0.28, 1.05]]]],
  " ": [0.24, []],
};
/** `text` from u0 to u1 on the baseline v0, its capitals `h` high, the strokes `fat` of the height thick. */
function words(text: string, u0: number, u1: number, v0: number, h: number, fat = FAT): Ring[] {
  const gap = 0.07, w = [...text].reduce((a, ch) => a + GLYPHS[ch]![0] + gap, -gap), k = (u1 - u0) / w, out: Ring[] = [];
  let u = u0;
  for (const ch of text) {
    const [gw, lines] = GLYPHS[ch]!;
    for (const l of lines) for (const q of stroke(l, fat)) out.push(q.map(([a, b]): [number, number] => [u + a * k, v0 + b * h]));
    u += (gw + gap) * k;
  }
  return out;
}
const outline = (x: Span, y: Span, w = 0.012): Ring[] => [rect(x[0], y[0], x[1], y[0] + w), rect(x[0], y[1] - w, x[1], y[1]), rect(x[0], y[0] + w, x[0] + w, y[1] - w), rect(x[1] - w, y[0] + w, x[1], y[1] - w)];

/** The arms of Gruesch: gold, a blue bar over a dark pale, in a white edge. */
function townArms(m: MeshBuilder): void {
  const cx = -6.52, top = 1.99, shape = (g: number): Ring => ([[-0.135, 0], [-0.135, -0.13], [-0.095, -0.215], [0, -0.275], [0.095, -0.215], [0.135, -0.13], [0.135, 0]] as Pt[]).map(([a, b]): [number, number] => [cx + a * (1 - g / 0.135), top - 0.14 + (b + 0.14) * (1 - g / 0.14)]);
  surfaceDecal(m, "white", onSide, OUT, [shape(0)], 0.004);
  surfaceDecal(m, "gold", onSide, OUT, [shape(0.016)], 0.007);
  surfaceDecal(m, "ink", onSide, OUT, [rect(cx - 0.02, top - 0.25, cx + 0.02, top - 0.02)], 0.01);
  surfaceDecal(m, "blue", onSide, OUT, [rect(cx - 0.115, top - 0.145, cx + 0.115, top - 0.095)], 0.013);
}

function sideFittings(m: MeshBuilder): void {
  const decal = (mat: string, polys: readonly Ring[], d = 0.004): void => surfaceDecal(m, mat, onSide, OUT, polys, d);
  const panel = (mat: string, q: Ring, d0: number, d1: number): void => surfacePanel(m, mat, onSide, OUT, q, d0, d1, [], [Y.fold]);
  m.scope("lettering", () => {
    m.scope("emblem", () => {
      // the arrow of the RhB sign: the upper bar running into the point, the block behind the letters, the lower bar
      decal("white", [
        [[-3.06, 2.74], [-1.24, 2.74], [-1.24, 2.62], [-2.97, 2.62]], [[-3.06, 2.74], [-2.97, 2.62], [-3.12, 2.47], [-3.27, 2.47]],
        [[-3.27, 2.47], [-3.12, 2.47], [-3.03, 2.345], [-3.17, 2.345]], [[-1.87, 2.585], [-1.24, 2.585], [-1.24, 2.355], [-1.87, 2.355]],
        [[-3.7, 2.29], [-3.7, 2.165], [-1.75, 2.165], [-1.66, 2.29]],
      ]);
      decal("white", [...words("R", -2.9, -2.62, 2.355, 0.21), ...words("h", -2.56, -2.3, 2.355, 0.23), ...words("B", -2.23, -1.95, 2.355, 0.21)]);
    });
    decal("white", words("Rh\u00e4tische Bahn", -0.95, 4.37, 2.185, 0.555));
    decal("white", [...words("Ferrovia retica", -0.95, 1.66, 1.595, 0.3, 0.15), ...words("Viafier retica", 1.99, 4.37, 1.595, 0.3, 0.15)]);
    decal("white", words("Gr\u00fcsch", -6.35, -5.9, 1.88, 0.115, 0.17));
    m.scope("arms", () => townArms(m));
  });
  m.scope("cab window by the door", () => {
    panel("rubber", [[-6.97, 2.17], [-5.87, 2.17], [-5.85, 2.21], [-5.85, 2.97], [-5.89, 3.01], [-6.78, 3.01], [-6.84, 2.95]], -0.006, 0.012);
    panel("glass", [[-6.9, 2.21], [-5.91, 2.21], [-5.89, 2.24], [-5.89, 2.94], [-5.92, 2.97], [-6.75, 2.97], [-6.79, 2.93]], 0, 0.018);
    decal("rubber", [rect(-6.4, 2.21, -6.36, 2.97)], 0.022);
  });
  m.scope("cab window", () => {
    panel("rubber", [[5.87, 2.21], [5.91, 2.17], [6.97, 2.17], [6.84, 2.95], [6.78, 3.01], [5.91, 3.01], [5.87, 2.97]], -0.006, 0.012);
    panel("glass", [[5.915, 2.21], [6.9, 2.21], [6.785, 2.79], [5.915, 2.79]], 0, 0.018);
    panel("glass", [[5.915, 2.84], [6.775, 2.84], [6.75, 2.97], [5.915, 2.97]], 0, 0.018);
    decal("rubber", [rect(6.36, 2.21, 6.4, 2.79)], 0.022);
  });
  m.scope("cab door", () => {
    decal("seam", [...outline([-5.37, -4.79], [1.3, 2.0], 0.018).filter((_, i) => i !== 1), ...outline([-5.37, -4.79], [2.0, 2.92], 0.018).filter((_, i) => i !== 0)]);
    panel("rubber", [[-5.34, 1.6], [-5.3, 1.56], [-4.91, 1.56], [-4.87, 1.6], [-4.87, 2.83], [-4.91, 2.87], [-5.21, 2.87], [-5.25, 2.83]], -0.006, 0.012);
    panel("glass", [[-5.3, 1.61], [-5.28, 1.59], [-4.93, 1.59], [-4.905, 1.61], [-4.905, 2.81], [-4.93, 2.84], [-5.19, 2.84], [-5.215, 2.81]], 0, 0.018);
    decal("black", [rect(-4.94, 1.36, -4.83, 1.53)]);
    panel("rail", rect(-4.95, 1.44, -4.81, 1.47), 0, 0.03);
    // the sill plate and the long handrails either side
    panel("line", rect(-5.6, 1.205, -4.64, 1.29), -0.004, 0.02);
    for (const x of [-5.57, -4.67]) {
      m.rod("rail", onSide(x, 1.29, 0.05), onSide(x, 2.0, 0.05), 0.018, 5);
      m.rod("rail", onSide(x, 2.0, 0.05), onSide(x, 2.27, 0.05), 0.018, 5);
      for (const y of [1.33, 2.24]) m.rod("rail", onSide(x, y, -0.01), onSide(x, y, 0.05), 0.012, 4, false);
    }
  });
  m.scope("steps", () => {
    for (const y of [0.72, 1.0]) { panel("rail", roundRect(-5.28, -4.86, y - 0.015, y + 0.125, 0.05, 2), -0.004, 0.008); decal("black", [roundRect(-5.25, -4.89, y + 0.015, y + 0.11, 0.04, 2)], 0.012); }
    for (const x of [-5.25, -4.85]) block(m, "skirtDark", x - 0.02, x + 0.02, 0.27, Y.foot + 0.01, 1.2, 1.24);
    block(m, "rail", -5.28, -4.82, 0.27, 0.3, 1.12, 1.34);
  });
  m.scope("covers", () => {
    // a locker by each cab, seams only
    for (const [a, b] of [[-7.09, -6.77], [6.72, 7.05]] as const) { decal("seam", outline([a, b], [1.73, 1.98], 0.01)); decal("black", [ngon(6, 0.014, 0, a + 0.05, 1.86)]); }
    // the jacking points' round lids, the makers' plates, the trapezoid brackets on the skirt's foot
    for (const x of [-6.67, -2.42, 2.42, 6.67]) {
      const o = ngon(12, 0.145, 0, x, 1.05), i = ngon(12, 0.128, 0, x, 1.05);
      decal("black", o.map((p, k): Ring => { const j = (k + 1) % 12; return [p, o[j]!, i[j]!, i[k]!]; }));
      decal("skirtDark", [ngon(6, 0.045, 0, x, 1.07)]);
      panel("rail", rect(x - 0.07, 0.905, x + 0.07, 0.925), 0, 0.03);
    }
    for (const x of [-4.0, -3.63]) { panel("plate", rect(x, 1.03, x + 0.35, 1.155), -0.004, 0.008); decal("skirtDark", [rect(x + 0.03, 1.075, x + 0.32, 1.11)], 0.012); }
    for (const x of [-4.45, 4.53]) panel("skirt", [[x - 0.26, 0.6], [x - 0.2, 0.52], [x + 0.2, 0.52], [x + 0.26, 0.6]], -0.03, 0.03);
    m.scope("class", () => {
      decal("white", [...words("Ge 4/4", -6.43, -6.1, 0.985, 0.1, 0.16), ...words(GE443_NUMBER, -5.99, -5.82, 0.985, 0.1, 0.17)]);
      decal("white", [...outline([-6.43, -6.27], [0.87, 0.95], 0.008), rect(-6.22, 0.925, -6.1, 0.937), rect(-6.22, 0.88, -6.1, 0.892), rect(-6.03, 0.9, -5.92, 0.912), ...outline([-5.89, -5.81], [0.87, 0.94], 0.008)]);
    });
  });
  m.scope("roof grilles", () => {
    for (const xs of [[-5.55, -4.19, -2.82, -1.45, -0.095], [0.11, 1.46, 2.82, 4.185, 5.54]])
      for (let i = 1; i < xs.length; i++) {
        const [a, b] = [xs[i - 1]! + 0.02, xs[i]! - 0.02], L = b - a;
        surfacePanel(m, "line", onSlope, SLOPE_N, rect(a, 0.155, b, 0.595), -0.004, 0.012);
        surfaceDecal(m, "mesh", onSlope, SLOPE_N, [rect(a + 0.03, 0.185, b - 0.03, 0.565)], 0.016);
        surfaceDecal(m, "meshRib", onSlope, SLOPE_N, [1, 2, 3].map((k) => rect(a + (k * L) / 4 - 0.008, 0.185, a + (k * L) / 4 + 0.008, 0.565)), 0.02);
      }
    surfaceDecal(m, "joint", onSlope, SLOPE_N, [-ROOF_X, 0, ROOF_X - 0.016].map((x) => rect(x, 0.01, x + 0.016, SLOPE_L - 0.01)), 0.004);
    // the hinges' and catches' lugs along both edges
    for (let x = -5.2; x < 5.4; x += 0.68) for (const t of [0.085, 0.625]) surfaceDecal(m, "joint", onSlope, SLOPE_N, [rect(x, t - 0.02, x + 0.025, t + 0.02)], 0.004);
  });
  m.scope("gutters", () => { for (const x of [-6.86, 5.66]) block(m, "paint", x, x + 1.2, 3.045, 3.085, 1.3, 1.365); });
  m.scope("mirrors", () => {
    for (const e of [-1, 1]) {
      // by the door it is folded forward, as on 647
      const w = e > 0 ? 0.13 : 0.09, x = e > 0 ? 6.88 : -6.94, q = roundRect(x - w, x + w, 2.22, 2.67, 0.07, 2);
      m.scope("housing", () => sweepZ(m, "paint", q, [1.44, 1.51]));
      for (const y of [2.29, 2.6]) block(m, "paint", ...(e > 0 ? [x + 0.05, e * 7.02] as const : [e * 7.02, x - 0.05] as const), y - 0.02, y + 0.02, 1.36, 1.48);
    }
  });
}

// --- the ends' fittings -----------------------------------------------------------------------

/** The canton's arms (px of the photograph's crop, x from the shield's middle, y down): the three leagues' fields and the ibex. */
function cantonArms(m: MeshBuilder): void {
  const p = ([x, y]: Pt): [number, number] => [(x - 400) * 0.00057, 1.712 - (y - 105) * 0.00049];
  const box = (x0: number, y0: number, x1: number, y1: number): Ring => [p([x0, y1]), p([x1, y1]), p([x1, y0]), p([x0, y0])];
  const outlineOf: Ring = ([[110, 105], [110, 480], [170, 630], [280, 760], [400, 820], [520, 760], [630, 630], [690, 480], [690, 105]] as Pt[]).map(p);
  const decal = (mat: string, polys: Ring[], d: number): void => surfaceDecal(m, mat, onFace, FACE_N, polys, d);
  surfacePanel(m, "white", onFace, FACE_N, outlineOf, -0.004, 0.02);
  decal("ink", [box(135, 130, 262, 412)], 0.024);
  decal("gold", [box(398, 130, 658, 415)], 0.024);
  decal("blue", [box(398, 130, 500, 248), box(560, 300, 658, 415)], 0.028);
  decal("ink", [box(535, 130, 550, 262), box(508, 292, 524, 415), box(550, 258, 658, 272), box(398, 280, 508, 294)], 0.028);
  decal("ink", ([[[[345, 565], [410, 530], [440, 470]], 46], [[[380, 490], [450, 458]], 36], [[[445, 452], [520, 470], [572, 535]], 16], [[[445, 480], [520, 512], [545, 580]], 16], [[[232, 487], [290, 497], [355, 548]], 22], [[[222, 560], [270, 548], [350, 572]], 22], [[[380, 560], [510, 602]], 32], [[[440, 585], [370, 650], [305, 718]], 28], [[[450, 590], [515, 660], [498, 740]], 28]] as Array<[Pt[], number]>).flatMap(([l, t]) => stroke(l, t).map((q) => q.map(p))), 0.024);
}

function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n = 5): void { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, n); }

function endFittings(m: MeshBuilder): void {
  m.scope("top lamp", () => {
    surfacePanel(m, "black", RAKE.at, RAKE.n, rect(-0.205, 3.05, 0.205, 3.28), -0.004, 0.014);
    surfaceDecal(m, "plate", RAKE.at, RAKE.n, [[[-0.18, 3.08], [-0.115, 3.08], [-0.14, 3.25], [-0.17, 3.25]]], 0.018);
    surfacePanel(m, "lampHead", RAKE.at, RAKE.n, ngon(12, 0.07, 0, 0.04, 3.165), 0.01, 0.03);
  });
  m.scope("number", () => surfaceDecal(m, "white", onBrow, RAKE.n, words(GE443_NUMBER, 0.64, 1.045, 3.125, 0.165, 0.21).map((q) => q.map(([a, b]): [number, number] => [a + (b - 3.125) * 0.2, b])), 0.005));
  // two arms from each lug down to the blade's middle, the blades upright by the engine's middle
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      surfacePanel(m, "black", RAKE.at, RAKE.n, rect(Math.min(s * 0.55, s * 0.66), 3.13, Math.max(s * 0.55, s * 0.66), 3.18), -0.004, 0.04);
      for (const o of [0, 0.05]) m.rod("black", RAKE.at(s * (0.64 - o), 3.155, 0.04), RAKE.at(s * (0.17 - o * 0.6), 2.66, 0.05), 0.014, 4);
      m.rod("rubber", RAKE.at(s * 0.13, 2.9, 0.028), RAKE.at(s * 0.13, 2.3, 0.028), 0.018, 4);
      m.rod("black", RAKE.at(s * 0.17, 2.66, 0.05), RAKE.at(s * 0.13, 2.62, 0.028), 0.012, 4);
    }
  });
  m.scope("step rail", () => {
    // the red rail the screen is cleaned from
    const at = (l: number, d: number): Vec3 => APRON.at(l, 2.085, d);
    const end = (s: number): Vec3 => { const p = screenAt(s * 1.4, F.screen.y); return [p[0] + 0.03, p[1] - 0.035, p[2] - s * 0.02]; };
    pipe(m, "paint", [end(-1), at(-0.84, 0.05), at(0.84, 0.05), end(1)], 0.02);
    for (const l of [-0.42, 0.42]) m.rod("paint", at(l, -0.02), at(l, 0.05), 0.015, 4, false);
  });
  m.scope("jumper sockets", () => {
    for (const l of [-0.36, 0.24]) {
      surfacePanel(m, "knob", APRON.at, APRON.n, rect(l - 0.075, 1.8, l + 0.075, 2.02), -0.004, 0.03);
      surfacePanel(m, "knob", APRON.at, APRON.n, [[l - 0.055, 1.83], [l + 0.055, 1.83], [l + 0.04, 1.98], [l - 0.04, 1.98]], 0.02, 0.1);
      surfacePanel(m, "black", APRON.at, APRON.n, rect(l - 0.07, 1.79, l + 0.06, 1.815), 0.02, 0.11);
    }
    surfacePanel(m, "plate", onFace, FACE_N, rect(0.43, 1.53, 0.52, 1.64), -0.004, 0.05);
  });
  // the jumper cable hangs from its red plug in a loop round the lamp
  m.scope("jumper cable", () => {
    m.rod("knob", [7.75, 1.98, 0.8], [7.83, 1.76, 0.82], 0.035, 6);
    pipe(m, "hose", [[7.83, 1.77, 0.82], [7.88, 1.35, 0.98], [7.9, 1.02, 1.1], [7.9, 0.8, 1.06], [7.9, 0.69, 0.92], [7.88, 0.72, 0.78], [7.84, 0.86, 0.72]], 0.018);
    m.rod("knob", [7.84, 0.84, 0.72], [7.76, 0.95, 0.7], 0.035, 5);
  });
  m.scope("canton arms", () => cantonArms(m));
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const { at } = onCorner(s);
      for (const [t, y0, y1] of [[0.28, 1.27, 1.8], [CORNER_L - 0.03, 1.21, 1.95]] as const) {
        m.rod("paint", at(t, y0, 0.055), at(t, y1, 0.055), 0.016, 5);
        for (const y of [y0 + 0.02, y1 - 0.02]) m.rod("paint", at(t, y, -0.01), at(t, y, 0.055), 0.014, 4, false);
      }
    }
  });
  m.scope("air hoses", () => {
    // two pairs from red cocks, swinging down to the reader's right
    for (const [l, d] of [[-0.6, 0], [0.42, 0.12]] as const) {
      surfacePanel(m, "knob", onFace, FACE_N, rect(l - 0.15, 1.31, l + 0.15, 1.38), -0.004, 0.06);
      [-0.09, 0.09].forEach((o, i) => {
        const z = -(l + o), sw = 0.1 + i * d * 1.4;
        m.rod("knob", [F.x + 0.03, 1.36, z], [F.x + 0.1, 1.31, z], 0.045, 6);
        m.rod("rail", [F.x + 0.09, 1.32, z], [F.x + 0.11, 1.26, z], 0.034, 6);
        pipe(m, "hose", [[F.x + 0.11, 1.28, z], [F.x + 0.12, 1.1, z + 0.02], [F.x + 0.11, 0.95, z - sw * 0.4], [F.x + 0.05, 0.86, z - sw], [F.x - 0.05, 0.84, z - sw * 1.6]], 0.03, 6);
      });
    }
  });
  m.scope("beam", () => {
    block(m, "black", 7.2, 7.68, 0.6, 1.0, -0.78, 0.78);
    // the draw gear's box behind the coupling and the plough
    block(m, "black", 6.95, 7.45, 0.28, 0.62, -0.8, 0.8);
    block(m, "skirtDark", 7.6, 7.74, 0.84, 0.99, -0.6, 0.6);
  });
  // a lamp box on either corner, the step cut into its outer side below it
  m.scope("lamp boxes", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.79, 1.23);
      m.sweep("skirt", "z", [[7.2, 0.86], [7.76, 0.86], [7.76, 1.08], [7.71, 1.115], [7.2, 1.08]], z0, [[7.2, 0.86], [7.76, 0.86], [7.76, 1.08], [7.71, 1.115], [7.2, 1.08]], z1);
      const at: Place = (l, y, d) => [7.76 + d, y, s * l], n: Vec3 = [1, 0, 0];
      surfacePanel(m, "black", at, n, roundRect(0.8, 1.2, 0.88, 1.085, 0.03, 1), -0.004, 0.012);
      surfacePanel(m, "lampHead", at, n, ngon(12, 0.077, 0, 1.08, 0.985), 0.005, 0.035);
      surfacePanel(m, "lampRed", at, n, ngon(8, 0.045, 0, 0.9, 0.985), 0.005, 0.028);
      block(m, "skirt", 7.2, 7.36, 0.53, 0.87, ...side(s, 0.82, 1.2));
      block(m, "skirt", 7.62, 7.7, 0.53, 0.87, ...side(s, 0.98, 1.06));
      block(m, "bogieLight", 7.19, 7.74, 0.505, 0.535, ...side(s, 0.96, 1.24));
    }
  });
  m.scope("coupling", () => {
    // one centre buffer: a broad bolted plate on a drum, open in a jaw to the reader's right, where the screw coupling hangs
    const drum = ngon(10, 0.13, 0, 0, 0.55);
    m.sweep("skirtDark", "x", drum, 7.4, drum, 7.95);
    const up = roundRect(-0.36, 0.4, 0.595, 0.76, 0.06, 2), low = roundRect(-0.36, 0.4, 0.34, 0.505, 0.06, 2), mid = rect(-0.12, 0.49, 0.39, 0.61);
    for (const q of [up, low]) m.sweep("coupler", "x", q, 7.87, q, GE443_HALF);
    m.sweep("coupler", "x", mid, 7.86, mid, 7.985);
    for (const [y, l] of [[0.7, -0.26], [0.7, 0.26], [0.4, -0.26], [0.4, 0.26]] as const) surfaceDecal(m, "black", (a, v, d) => [GE443_HALF - 0.004 + d, v, -a], FACE_N, [ngon(6, 0.02, 0, l, y)], 0.004);
    for (const s of [-1, 1]) block(m, "coupler", 7.6, 7.88, 0.62, 0.7, ...side(s, 0.5, 0.6));
    for (const d of [-0.05, 0.05]) m.rod("bogieLight", [7.87, 0.66, -0.55 + d * 0.5], [7.9, 0.36, -0.55 + d], 0.018, 5);
    m.rod("bogieLight", [7.9, 0.36, -0.64], [7.9, 0.36, -0.46], 0.025, 5);
    m.rod("bogieLight", [7.86, 0.66, 0.55], [7.86, 0.5, 0.5], 0.03, 5);
  });
  // a sheet low under the coupling, its wings higher and swept back to short flanks under the skirt
  m.scope("plough", () => {
    const plan: ReadonlyArray<readonly [number, number, number]> = [[7.82, 0, 0.33], [7.82, 0.42, 0.33], [7.77, 0.66, 0.5], [7.66, 0.9, 0.5], [6.92, 1.34, 0.5], [6.57, 1.34, 0.5]], t = 0.03;
    for (const s of [-1, 1])
      for (let i = 1; i < plan.length; i++) {
        const [a, b] = [plan[i - 1]!, plan[i]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        m.slab("plough", [[a[0], 0.14, s * a[1]], [b[0], 0.14, s * b[1]], [b[0], b[2], s * b[1]], [a[0], a[2], s * a[1]]], [(-t * (b[1] - a[1])) / l, 0, (s * t * (b[0] - a[0])) / l]);
      }
    for (const s of [-1, 1]) block(m, "skirtDark", 6.62, 6.8, 0.45, Y.foot + 0.01, ...side(s, 1.1, 1.3));
  });
}

// --- under the floor --------------------------------------------------------------------------

function underframe(m: MeshBuilder): void {
  // the transformer's round-bottomed tank between the bogies
  m.scope("transformer", () => { sweepZ(m, "tank", [[-0.98, 0.56], [-0.98, 0.36], [-0.82, 0.2], [-0.62, 0.13], [0.62, 0.13], [0.82, 0.2], [0.98, 0.36], [0.98, 0.56]], [-1.1, 1.1]); });
  m.scope("tank fittings", () => {
    for (const s of [-1, 1]) for (const x of [-0.35, 0.35]) { block(m, "skirt", x - 0.05, x + 0.05, 0.2, 0.555, ...side(s, 1.08, 1.2)); block(m, "skirtDark", x - 0.13, x + 0.13, 0.46, 0.55, ...side(s, 1.06, 1.17)); }
  });
  const pair = (s: number, x: number): void => {
    for (const d of [-0.155, 0.155]) {
      const q = ngon(10, 0.145, 0, x + d, 0.36);
      sweepZ(m, "tank", q, side(s, 0.45, 1.2));
      surfacePanel(m, "tankEnd", (u, v, o) => [u, v, s * (1.2 + o)], [0, 0, s], ngon(10, 0.12, 0, x + d, 0.36), -0.004, 0.006);
    }
    block(m, "skirtDark", x - 0.3, x + 0.3, 0.47, 0.56, ...side(s, 0.6, 1.1));
  };
  m.scope("air tanks", () => { pair(1, 1.89); pair(-1, -1.89); pair(-1, 1.86); });
  // only the right side has the battery box
  m.scope("battery box", () => {
    block(m, "skirt", -2.2, -1.12, 0.16, 0.56, 0.75, 1.27);
    for (const x of [-2.24, -1.16]) block(m, "skirt", x - 0.04, x + 0.04, 0.13, 0.56, 0.95, 1.32);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) for (const x of [-2.6, 2.55]) pipe(m, "hose", [[s * x, 0.56, s * 1.25], [s * x, 0.3, s * 1.24], [s * x + 0.12, 0.2, s * 1.22], [s * x + 0.3, 0.27, s * 1.1]], 0.02, 4);
  });
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 22, ay = WHEEL_R * Math.cos(Math.PI / N);
  m.bogie(() => {
    for (const dx of [-GE443_BASE, GE443_BASE])
      m.scope("wheelset", () => {
        const x = xc + dx, axle = ngon(6, 0.08, 0, x, ay), o = Math.sign(dx);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
          const at: Place = (u, v, d) => [x + u, ay + v, s * (0.8 + d)];
          surfaceDecal(m, "web", at, [0, 0, s], [ngon(16, 0.44, 0, 0, 0)], 0.004);
          m.scope("axle box", () => {
            const q = ngon(8, 0.15, Math.PI / 8, x, ay);
            sweepZ(m, "bogieLight", q, side(s, 0.8, 1.12));
            // the box's arm runs out to the coil at the bogie's end
            sweepZ(m, "bogie", [[x, ay - 0.1], [x + o * 0.46, ay - 0.06], [x + o * 0.46, ay + 0.02], [x, ay + 0.1]], side(s, 0.9, 1.08));
          });
          m.scope("primary suspension", () => coil(m, "spring", x + o * 0.36, s * 0.99, ay + 0.01, 0.8, 0.09, 2, 6));
        }
        const motor = ngon(8, 0.3, 0, x - o * 0.5, ay + 0.02);
        m.sweep("skirtDark", "z", motor, -0.55, motor, 0.55);
      });
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        sweepZ(m, "bogie", [[xc - 1.72, 0.79], [xc - 1.72, 0.68], [xc - 0.75, 0.66], [xc - 0.55, 0.38], [xc + 0.55, 0.38], [xc + 0.75, 0.66], [xc + 1.72, 0.68], [xc + 1.72, 0.79]], side(s, 0.86, 1.09));
        // the damper lying along the frame and the pull rod to the body
        m.rod("bogieLight", [xc - 0.6, 0.52, s * 1.15], [xc + 0.35, 0.52, s * 1.15], 0.05, 7);
        m.rod("steel", [xc + 0.34, 0.52, s * 1.15], [xc + 0.75, 0.52, s * 1.15], 0.025, 5);
        block(m, "bogie", xc + 0.68, xc + 0.8, 0.45, 0.79, ...side(s, 1.05, 1.18));
        block(m, "bogie", xc - 0.64, xc - 0.54, 0.45, 0.6, ...side(s, 1.05, 1.18));
      }
      block(m, "bogie", xc - 0.3, xc + 0.3, 0.4, 0.78, -0.87, 0.87);
      for (const e of [-1, 1]) block(m, "bogie", ...(e > 0 ? [xc + 1.62, xc + 1.71] as const : [xc - 1.71, xc - 1.62] as const), 0.6, 0.76, -0.87, 0.87);
    });
  });
}

// --- on the roof ------------------------------------------------------------------------------

/** A ribbed post insulator: `n` bells on the pan. */
function post(m: MeshBuilder, x: number, z: number, y1: number, n: number, r: number): void {
  const h = (y1 - Y.pan + 0.01) / n;
  for (let i = 0; i < n; i++) { const y = Y.pan - 0.01 + i * h, a = ngon(7, r, 0, x, z); m.loft("insulator", a, y, ngon(7, r * 0.55, 0, x, z), y + h, i === n - 1); if (i) m.cap("insulator", a, y, false); }
}

function roofGear(m: MeshBuilder): void {
  // the knees point to the middle; the rear pantograph is the raised one
  m.scope("pantographs", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => singleArm(m, { xc: e * 4.0, roofY: Y.pan, baseY: 3.58, h: e, raised: e < 0, lower: 1.35, upper: 1.7 })); });
  m.scope("high voltage line", () => {
    const z = 0.52, top = 3.86, xs = [-1.7, -0.55, 0.55, 1.7];
    for (const x of xs) post(m, x, z, top, 3, 0.075);
    m.rod("rail", [xs[0]!, top + 0.01, z], [xs[3]!, top + 0.01, z], 0.018, 5);
    for (const e of [-1, 1]) pipe(m, "rail", [[e * 1.7, top + 0.01, z], [e * 2.05, 3.72, z], [e * 3.45, 3.64, 0.45]], 0.018, 5);
  });
  m.scope("main switch", () => {
    // the breaker's thick ribbed drum, its drive box, the arresters and the bushing into the transformer
    const drum = (x: number, z: number, r: number, y0: number, y1: number, n: number): void => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const [a, b] = [ngon(12, r, 0, x, z), ngon(12, r * 0.8, 0, x, z)]; m.loft("insulator", a, y0 + i * h, b, y0 + (i + 1) * h, i === n - 1); if (i) m.cap("insulator", a, y0 + i * h, false); } };
    block(m, "roofBox", 0.65, 1.45, Y.pan - 0.01, 3.5, -0.42, 0.28);
    drum(1.1, -0.08, 0.2, 3.5, 3.76, 3);
    const cap = ngon(10, 0.15, 0, 1.1, -0.08);
    m.prism("pantograph", cap, 3.75, 3.9);
    m.rod("rail", [1.1, 3.88, -0.08], [1.1, 3.87, 0.52], 0.016, 4);
    drum(-0.37, -0.4, 0.13, Y.pan - 0.01, 3.84, 4);
    m.rod("rail", [-0.37, 3.83, -0.4], [-0.37, 3.87, 0.52], 0.016, 4);
    for (const x of [-1.15, 2.1]) post(m, x, -0.45, 3.82, 4, 0.085);
    block(m, "roofBox", -2.25, -1.55, Y.pan - 0.01, 3.56, -0.55, 0.05);
    m.rod("rail", [-1.15, 3.81, -0.45], [1.05, 3.86, -0.12], 0.014, 4);
  });
  both(m, ["front pots", "rear pots"], () => {
    m.scope("aerial", () => { const q = ngon(10, 0.075, 0, 6.2, 0.4); m.prism("line", q, Y.pan - 0.01, 3.62); });
    const q = ngon(8, 0.045, 0, 6.2, -0.3);
    m.prism("line", q, Y.pan - 0.01, 3.56);
  });
}

export function rhbGe443(_v?: ParamValues): MeshBuilder {
  const m = new MeshBuilder({ ...PALETTE, roofBox: c("#77797b", 0.75) });
  m.scope("body", () => {
    both(m, ["right side", "left side"], () => { m.scope("shell", () => sideShell(m)); sideFittings(m); });
    both(m, ["front end", "rear end"], () => { m.scope("shell", () => endShell(m)); endFittings(m); });
    m.scope("pan", () => m.cap("roofPan", [[-PAN_X, W.pan], [PAN_X, W.pan], [PAN_X, -W.pan], [-PAN_X, -W.pan]], Y.pan));
    m.scope("floor", () => m.cap("skirtDark", [[7.36, 0.585], [7.36, -0.585], [POST.foot, -W.foot], [-POST.foot, -W.foot], [-7.36, -0.585], [-7.36, 0.585], [-POST.foot, W.foot], [POST.foot, W.foot]], Y.foot, false));
    m.scope("underframe", () => underframe(m));
  });
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * GE443_PIVOT)); });
  m.scope("roof equipment", () => roofGear(m));
  return m;
}

/** For distant views (docs/models/lod.md): the wedge ends, the broad screen, the dark skirt, the long white name, two bogies. */
export function rhbGe443Lod(_v?: ParamValues): MeshBuilder {
  return locoLod({
    palette: PALETTE,
    shells: [{ y0: Y.foot, hw: [[Y.foot, W.foot], [Y.lineTop, W.fold]], tip: [[Y.foot, 7.36], [Y.lineTop, F.x]], side: [[Y.foot, Y.lineTop, "skirt"]], roof: "skirt" }, {
      y0: Y.lineTop, hw: [[Y.lineTop, W.fold], [F.top, W.fold], [Y.eave, W.eave], [Y.ridge, W.ridge]],
      tip: [[Y.lineTop, F.x], [F.top, F.x], [Y.eave, 7.05], [Y.ridge, ROOF_X]],
      side: [[Y.lineTop, Y.eave, "paint"], [Y.eave, Y.ridge, "roof"]],
      roof: "roof",
      endWindows: [{ u: [-1.2, 1.2], y: [2.16, 3.0], mat: "lodGlass" }],
      sideWindows: [{ u: [5.88, 6.9], y: [2.2, 2.98], mat: "lodGlass", mirror: true, optional: 40 }, { u: [-1.2, 4.4], y: [2.2, 2.7], mat: "white" }],
    }],
    boxes: [{ name: "coupler", mat: "coupler", x: [-8, 8], y: [0.36, 0.74], w: 0.44, optional: 5 }],
    gear: [-1, 1].map((e) => ({ xc: e * GE443_PIVOT, half: 1.75, top: Y.foot })),
  });
}
