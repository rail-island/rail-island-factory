// The Pennsylvania Railroad's GG1 (1935-1943; docs/models/us-carbodies.md): Raymond Loewy's welded body on two
// articulated halves (2-C+C-2), drawn on the measured skin of usGg1Body.ts and the running gear of
// usGg1Under.ts. Three engines are painted, each from photographs of that engine (assets/prr-gg1/SOURCES.md):
// 4935 in Brunswick green and 4913 in Tuscan red, both with the five stripes, and 4879 in Penn Central black.
//
// The five stripes run level along the cab, bend down over the nose and close up to a point beside the door's
// foot, five separate lines all the way: their courses were read off two photographs, one a side, and agree
// to 3 cm. a is metres from the middle outward, z the half width, y the height; every end and side is alike
// but for the long grille and the hatch, which stand on the right of either end as seen from the cab.

import { MeshBuilder as Builder, ngon, type MaterialSpec, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { resolveParams, type ParamSpec, type ParamValues } from "./design.ts";
import { paint } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { line } from "./emdF7Nose.ts";
import { box, field, laid, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import { drawGg1Coupler, drawGg1End, drawGg1Under } from "./usGg1Under.ts";
import {
  GG1_CAB_ROOF, GG1_FOOT, GG1_GUTTER, GG1_COLUMN_US, GG1_HOOD_ROOF, GG1_HOOD_W, GG1_LAST_COL, GG1_NOSE_U, GG1_ROWS, GG1_SHELF_ROW, GG1_STRIP, GG1_STRIP_TOP, GG1_STRIP_YS, GG1_TIP, GG1_W, GG1_WALL_COL, GG1_WALL_TOP,
  gg1Boss, gg1Brow, gg1Drape, gg1Lerp, gg1Net, gg1Paint, gg1Rake, gg1Ribbon, gg1Wall, gg1WallEnd, type Gg1Facet, type Quarter,
} from "./usGg1Body.ts";

const ft = (feet: number, inches = 0) => Math.round((feet * 0.3048 + inches * 0.0254) * 1000) / 1000;
/** Over the couplers' faces: 24.23 m. */
export const GG1_LENGTH = ft(79, 6);

// --- paint -----------------------------------------------------------------------------------------

const PAL: Record<string, MaterialSpec> = {
  gg1Green: paint("#212f26", 0.35), gg1Tuscan: paint("#5b2927", 0.45), gg1Black: paint("#25262a", 0.45), gg1Roof: paint("#45413e", 0.9),
  gg1Gold: paint("#dcab2f", 0.45), gg1Cream: paint("#dcc88c", 0.5), gg1White: paint("#ecece6", 0.5),
  gg1Red: paint("#b8262a", 0.45), gg1Trim: paint("#a82a2c", 0.45), gg1Coupler: paint("#4a4440", 0.8), gg1CouplerDark: paint("#38332f", 0.8), gg1Dark: paint("#101113", 0.7), gg1Shade: paint("#121314", 0.9),
  gg1Frame: paint("#2c2d2f", 0.75), gg1FrameLight: paint("#434547", 0.7), gg1Tyre: paint("#3d3e41", 0.6), gg1Spring: paint("#3a3b3d", 0.7), gg1Hose: paint("#202123", 0.85), gg1Tread: paint("#5b5c5e", 0.8), gg1Rail: paint("#2b2c2e", 0.5),
  gg1Slat: paint("#a9abab", 0.6), gg1SlatDark: paint("#3d4047", 0.6), gg1Mesh: paint("#4b4a4c", 0.8), gg1MeshLine: paint("#6c6a70", 0.7),
  gg1Porcelain: paint("#5a2a22", 0.3), gg1Pan: paint("#3f4245", 0.5), gg1Pane: { color: "#4c5a62", metallic: 0.25, roughness: 0.12, glass: true },
  gg1Reflector: paint("#a7a08a", 0.25), gg1Marker: paint("#d9d4c6", 0.25),
};

interface Livery {
  title: string;
  number: string;
  body: string;
  roof: string;
  /** The stripes', letters' and teardrops' paint; the window frames'; the louvres'. */
  gold: string;
  frame: string;
  slat: string;
  pc: boolean;
  /** 4913 has a framed door low on the nose, 4935 none. */
  hatch?: boolean;
}
const LIVERIES: Record<string, Livery> = {
  brunswick: { title: "Brunswick green", number: "4935", body: "gg1Green", roof: "gg1Roof", gold: "gg1Gold", frame: "gg1Trim", slat: "gg1Slat", pc: false },
  tuscan: { title: "Tuscan red", number: "4913", body: "gg1Tuscan", roof: "gg1Roof", gold: "gg1Cream", frame: "gg1Dark", slat: "gg1Dark", pc: false, hatch: true },
  pennCentral: { title: "Penn Central", number: "4879", body: "gg1Black", roof: "gg1Black", gold: "gg1White", frame: "gg1Dark", slat: "gg1SlatDark", pc: true },
};
export const GG1_PARAMS: readonly ParamSpec[] = [
  { name: "livery", title: "Livery", default: "brunswick", values: Object.entries(LIVERIES).map(([value, l]) => ({ value, title: l.title })) },
];

// --- lettering -------------------------------------------------------------------------------------

/** The PRR's Roman capitals and slab figures: strokes [weight, points...] in units of the letter's height, with the advance width. */
interface Glyph { w: number; bars: ReadonlyArray<readonly [number, readonly Pt[]]> }
const S = 0.075;
const STEM: readonly [number, readonly Pt[]] = [0.17, [[0.21, 0], [0.21, 1]]];
const GLYPHS: Record<string, Glyph> = {
  P: { w: 0.74, bars: [STEM, [0.11, [[0.2, 0.95], [0.5, 0.95], [0.66, 0.84], [0.66, 0.62], [0.5, 0.5], [0.2, 0.5]]], [S, [[0.02, 0.0375], [0.42, 0.0375]]], [S, [[0.02, 0.9625], [0.2, 0.9625]]]] },
  E: { w: 0.8, bars: [STEM, [S, [[0.02, 0.9625], [0.74, 0.9625]]], [0.06, [[0.71, 0.98], [0.71, 0.76]]], [S, [[0.2, 0.52], [0.52, 0.52]]], [0.06, [[0.52, 0.65], [0.52, 0.39]]], [S, [[0.02, 0.0375], [0.77, 0.0375]]], [0.06, [[0.74, 0.02], [0.74, 0.26]]]] },
  N: { w: 0.9, bars: [[0.07, [[0.16, 0], [0.16, 1]]], [0.17, [[0.15, 0.98], [0.73, 0.04]]], [0.07, [[0.75, 0], [0.75, 1]]], [S, [[0, 0.0375], [0.32, 0.0375]]], [S, [[0.6, 0.9625], [0.9, 0.9625]]], [S, [[0, 0.9625], [0.2, 0.9625]]]] },
  S: { w: 0.72, bars: [[0.12, [[0.6, 0.75], [0.52, 0.9], [0.34, 0.95], [0.16, 0.87], [0.13, 0.72], [0.24, 0.6], [0.5, 0.44], [0.6, 0.29], [0.53, 0.11], [0.33, 0.05], [0.15, 0.12], [0.08, 0.28]]], [0.05, [[0.62, 0.68], [0.62, 1]]], [0.05, [[0.07, 0], [0.07, 0.34]]]] },
  Y: { w: 0.86, bars: [[0.16, [[0.14, 0.97], [0.41, 0.46]]], [0.07, [[0.72, 0.97], [0.46, 0.46]]], [0.17, [[0.43, 0.52], [0.43, 0]]], [S, [[0, 0.9625], [0.32, 0.9625]]], [S, [[0.58, 0.9625], [0.86, 0.9625]]], [S, [[0.24, 0.0375], [0.62, 0.0375]]]] },
  L: { w: 0.74, bars: [STEM, [S, [[0.02, 0.9625], [0.42, 0.9625]]], [S, [[0.02, 0.0375], [0.72, 0.0375]]], [0.06, [[0.69, 0.02], [0.69, 0.3]]]] },
  V: { w: 0.86, bars: [[0.16, [[0.15, 0.97], [0.44, 0.03]]], [0.07, [[0.72, 0.97], [0.46, 0.03]]], [S, [[0, 0.9625], [0.32, 0.9625]]], [S, [[0.58, 0.9625], [0.86, 0.9625]]]] },
  A: { w: 0.9, bars: [[0.07, [[0.15, 0.03], [0.43, 1]]], [0.16, [[0.45, 0.98], [0.74, 0.03]]], [0.065, [[0.24, 0.33], [0.64, 0.33]]], [S, [[0, 0.0375], [0.28, 0.0375]]], [S, [[0.56, 0.0375], [0.9, 0.0375]]]] },
  I: { w: 0.42, bars: [STEM, [S, [[0.02, 0.9625], [0.4, 0.9625]]], [S, [[0.02, 0.0375], [0.4, 0.0375]]]] },
  1: { w: 0.62, bars: [[0.18, [[0.34, 0], [0.34, 1]]], [0.1, [[0.34, 0.94], [0.12, 0.8]]], [0.1, [[0.1, 0.05], [0.58, 0.05]]]] },
  3: { w: 0.76, bars: [[0.15, [[0.1, 0.8], [0.24, 0.92], [0.5, 0.91], [0.62, 0.76], [0.54, 0.6], [0.36, 0.54], [0.56, 0.46], [0.66, 0.28], [0.54, 0.1], [0.24, 0.08], [0.09, 0.22]]]] },
  4: { w: 0.8, bars: [[0.17, [[0.54, 0], [0.54, 0.98]]], [0.11, [[0.5, 0.95], [0.06, 0.34]]], [0.11, [[0.02, 0.31], [0.76, 0.31]]], [0.09, [[0.32, 0.045], [0.76, 0.045]]]] },
  5: { w: 0.74, bars: [[0.14, [[0.64, 0.92], [0.17, 0.92], [0.14, 0.53], [0.4, 0.62], [0.62, 0.5], [0.65, 0.3], [0.52, 0.1], [0.25, 0.07], [0.08, 0.2]]]] },
  9: { w: 0.76, bars: [[0.15, [[0.62, 0.68], [0.55, 0.86], [0.37, 0.92], [0.18, 0.85], [0.1, 0.68], [0.18, 0.5], [0.37, 0.44], [0.55, 0.52], [0.62, 0.68], [0.62, 0.36], [0.48, 0.1], [0.24, 0.07], [0.12, 0.18]]]] },
};
/** One letter whose left edge is at `a` on a flat, reading along `dir`, its foot at `b`, `h` high. */
function letter(m: MeshBuilder, mat: string, f: Flat, ch: string, a: number, dir: number, b: number, h: number, p: number): void {
  // the figures are cut wider and bolder than the capitals
  const wide = ch < "A" ? 1.18 : 1.05;
  let k = 0;
  for (const [w, pts] of GLYPHS[ch]!.bars) {
    // each stroke a hair over the last, so that no two lie in one plane
    for (const q of line(pts, w * wide)) field(m, mat, f, q.map((c): Pt => [a + dir * c[0] * h * wide, b + c[1] * h]), p + 0.0004 * k);
    k++;
  }
}
/** Letters `pitch` apart, centred at `a`. */
function letters(m: MeshBuilder, mat: string, f: Flat, text: string, a: number, dir: number, b: number, h: number, pitch: number, p = 0.006): void {
  const last = GLYPHS[text.charAt(text.length - 1)]!.w * h * 1.18, w = (text.length - 1) * pitch + last;
  for (let i = 0; i < text.length; i++) letter(m, mat, f, text.charAt(i), a + dir * (i * pitch - w / 2), dir, b, h, p);
}
/** Penn Central's and the number boards' plain bold strokes, centred at `a`. */
function plain(m: MeshBuilder, mat: string, f: Flat, text: string, a: number, dir: number, b: number, h: number, w: number, gap: number, weight: number, p = 0.006): void {
  laid(m, mat, f, strokeText(text, -strokeWidth(text, w, gap) / 2, b, h, w, gap, false, weight).map(([u, v]): Pt => [a + dir * u, v]), p);
}

/** The PRR's keystone centred at (u, v). */
const keystone = (u: number, v: number, w: number, h: number): Pt[] =>
  [[u - 0.3 * w, v - h / 2], [u + 0.3 * w, v - h / 2], [u + 0.5 * w, v + 0.24 * h], [u + 0.4 * w, v + 0.29 * h], [u + 0.42 * w, v + h / 2], [u - 0.42 * w, v + h / 2], [u - 0.4 * w, v + 0.29 * h], [u - 0.5 * w, v + 0.24 * h]];
function herald(m: MeshBuilder, mat: string, rim: string, f: Flat, u: number, v: number, w: number, h: number, p: number): void {
  // the waist under the top bar makes the outline hollow: the plate in two convex pieces
  const lay = (mt: string, q: readonly Pt[], o: number) => { field(m, mt, f, [q[0]!, q[1]!, q[2]!, q[3]!, q[6]!, q[7]!], o); field(m, mt, f, [q[3]!, q[4]!, q[5]!, q[6]!], o); };
  lay(rim, keystone(u, v, w, h), p);
  lay(mat, keystone(u, v, w - 0.045, h - 0.045), p + 0.003);
}

// --- the stripes -----------------------------------------------------------------------------------

/** The five stripes from the cab to the door's foot, the upper first: [u along the outline, height, width]. */
const COURSE: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[10.2, 2.86], [10.5, 2.845], [10.8, 2.805], [11.0, 2.755], [11.19, 2.68], [11.37, 2.595], [11.54, 2.48], [11.68, 2.345], [11.84, 2.145], [11.94, 1.99], [12.03, 1.8]],
  [[10.2, 2.775], [10.5, 2.76], [10.8, 2.715], [11.0, 2.665], [11.19, 2.595], [11.37, 2.505], [11.54, 2.39], [11.68, 2.255], [11.84, 2.065], [11.94, 1.92], [12.032, 1.75]],
  [[10.2, 2.69], [10.5, 2.68], [10.8, 2.64], [11.0, 2.6], [11.19, 2.53], [11.37, 2.43], [11.54, 2.31], [11.68, 2.175], [11.84, 1.985], [11.94, 1.86], [12.034, 1.705]],
  [[10.2, 2.6], [10.5, 2.592], [10.8, 2.56], [11.0, 2.52], [11.19, 2.45], [11.37, 2.355], [11.54, 2.24], [11.68, 2.11], [11.84, 1.93], [11.94, 1.81], [12.036, 1.665]],
  [[10.2, 2.51], [10.5, 2.505], [10.8, 2.478], [11.0, 2.443], [11.19, 2.375], [11.37, 2.285], [11.54, 2.17], [11.68, 2.045], [11.84, 1.875], [11.94, 1.76], [12.038, 1.63]],
];
const STRIPE_W = 0.033;
/** The line round the body's foot. */
const FOOT_LINE = 1.365;
/** How far along the flat side each stripe runs before the shelf's shoulder or the nose bends under it. */
const LEVEL: readonly number[] = [7.5, 8.2, 8.9, 9.6, 9.6];
/** Stripe i's course over the bend, a point at every fold of the skin: level at first, then down, tapering to its place in the point. */
export function gg1Course(i: number): Array<readonly [number, number, number]> {
  const c = COURSE[i]!, last = c[c.length - 1]!, end = GG1_NOSE_U - 0.012 - 0.0125 * i;
  // rounded between the measured points
  const y = (u: number): number => {
    let k = 0;
    while (k + 2 < c.length && c[k + 1]![0] < u) k++;
    const p = c[k]!, q = c[k + 1]!, o = c[Math.max(0, k - 1)]!, r = c[Math.min(c.length - 1, k + 2)]!;
    const t = Math.min(1, Math.max(0, (u - p[0]) / (q[0] - p[0]))), h = q[0] - p[0];
    const m0 = k === 0 ? 0 : ((q[1] - o[1]) / (q[0] - o[0])) * h, m1 = ((r[1] - p[1]) / (r[0] - p[0])) * h;
    return p[1] * (1 + 2 * t) * (1 - t) * (1 - t) + m0 * t * (1 - t) * (1 - t) + q[1] * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
  };
  const w = (u: number) => STRIPE_W * Math.min(1, Math.max(0.42, 1 - (u - 11.1) * 0.6));
  const us = [LEVEL[i]!, 9.6, ...GG1_COLUMN_US.slice(1, -1), 9.9, 10.2, 10.4, 10.6, 10.8, 10.98, 11.14, 11.3, 11.46, 11.6, 11.74, 11.88, last[0]].filter((u) => u >= LEVEL[i]!).sort((p, q) => p - q).filter((u, k, all) => k === 0 || u - all[k - 1]! > 0.06);
  return [...us.map((u): readonly [number, number, number] => [u, y(u), w(u)]), [(last[0] + end) / 2 + 0.004, 1.565 - 0.012 * i, 0.0105], [end, FOOT_LINE, 0.0075]];
}

// --- the side --------------------------------------------------------------------------------------

/** The openings of the cab's side: the door, the engineman's window, the louvre and the small window. */
const DOOR = { a0: 2.62, a1: 3.28, y: 3.9 };
const CREW_FOOT: readonly Pt[] = [[3.72, 3.12], [3.8, 3.05], [3.95, 3.03], [5.04, 3.04], [5.14, 3.08], [5.185, 3.18]];
const CREW_HEAD: readonly Pt[] = [[3.72, 3.12], [3.735, 3.76], [3.82, 3.855], [3.95, 3.875], [4.64, 3.875], [4.78, 3.84], [4.9, 3.7], [5.13, 3.3], [5.185, 3.18]];
const LOUVRE = { a0: 1.7, a1: 2.42, y0: 3.08, y1: 3.79 };
const PEEP = { a0: 0.93, a1: 1.17, y0: 3.43, y1: 3.73 };
/** The long grille's outline: its raked inner edge, the rounded outer one. */
const GRILLE: readonly Pt[] = [[5.99, 2.2], [6.1, 2.175], [9.72, 2.175], [9.9, 2.21], [10.02, 2.3], [10.06, 2.4], [10.02, 2.5], [9.92, 2.565], [5.8, 2.565], [5.78, 2.47]];
const RIBS: readonly number[] = [6.78, 7.8, 8.88];

/** The side's flat on side s in (a, y), a the model's own x. */
const sideFlat = (s: number, z = GG1_W): Flat => ({ o: [0, 0, s * z], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, s] });
/** The walls of an opening in the side, `depth` in from it. */
function reveal(m: MeshBuilder, mat: string, q: Quarter, outline: readonly Pt[], depth: number): void {
  let cx = 0, cy = 0;
  for (const p of outline) { cx += p[0] / outline.length; cy += p[1] / outline.length; }
  outline.forEach((p, i) => {
    const r = outline[(i + 1) % outline.length]!, z0 = q.s * GG1_W, z1 = q.s * (GG1_W - depth);
    const a: Vec3 = [q.e * p[0], p[1], z0], b: Vec3 = [q.e * r[0], r[1], z0], c: Vec3 = [q.e * r[0], r[1], z1], d: Vec3 = [q.e * p[0], p[1], z1];
    m.facets(mat, [a, b, c, a, c, d], [q.e * (cx - (p[0] + r[0]) / 2), cy - (p[1] + r[1]) / 2, 0]);
  });
}

/** A bar across the side's opening: its face, top and foot only. */
function bar(m: MeshBuilder, mat: string, q: Quarter, a0: number, a1: number, y0: number, y1: number, z0: number, z1: number): void {
  const v = (a: number, y: number, z: number): Vec3 => [q.e * a, y, q.s * z];
  m.facets(mat, [v(a0, y0, z1), v(a1, y0, z1), v(a1, y1, z1), v(a0, y0, z1), v(a1, y1, z1), v(a0, y1, z1)], [0, 0, q.s]);
  for (const [y, n] of [[y0, -1], [y1, 1]] as const) m.facets(mat, [v(a0, y, z0), v(a1, y, z0), v(a1, y, z1), v(a0, y, z0), v(a1, y, z1), v(a0, y, z1)], [0, n, 0]);
}
/** An upright post on the side: its face and two flanks. */
function post(m: MeshBuilder, mat: string, q: Quarter, a0: number, a1: number, y0: number, y1: number, z0: number, z1: number): void {
  const v = (a: number, y: number, z: number): Vec3 => [q.e * a, y, q.s * z];
  m.facets(mat, [v(a0, y0, z1), v(a1, y0, z1), v(a1, y1, z1), v(a0, y0, z1), v(a1, y1, z1), v(a0, y1, z1)], [0, 0, q.s]);
  for (const [a, n] of [[a0, -1], [a1, 1]] as const) m.facets(mat, [v(a, y0, z0), v(a, y0, z1), v(a, y1, z1), v(a, y0, z0), v(a, y1, z1), v(a, y1, z0)], [q.e * n, 0, 0]);
}
/** A slim grab iron: a five-sided bar standing `out` off a surface on two feet. */
function rail(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, n: Vec3, out: number, r: number): void {
  const p = (q: Vec3): Vec3 => [q[0] + n[0] * out, q[1] + n[1] * out, q[2] + n[2] * out];
  m.rod(mat, p(a), p(b), r, 4, false);
  for (const q of [a, b]) m.rod(mat, q, p(q), r * 0.8, 3, false);
}
/** A disc's outline on a flat, `p` off it. */
function round(f: Flat, a: number, b: number, r: number, p: number, n: number): Vec3[] {
  return ngon(n, r, 0, a, b).map((q) => on(f, q[0], q[1], p));
}

/** Where the roof's dull top starts across, and ends toward the nose. */
const TOP_ROW = GG1_SHELF_ROW + 1, TOP_COL = GG1_LAST_COL - 3;

/** One quarter of the body: its skin with the openings cut, the stripes, the fittings of its side. */
function quarter(m: MeshBuilder, l: Livery, q: Quarter): void {
  const { e, s } = q, f = sideFlat(s), E = (pts: readonly Pt[]): Pt[] => pts.map((p): Pt => [e * p[0], p[1]]);
  const end = GG1_WALL_TOP[GG1_WALL_COL - 1]![0], flat = (y: number, a0: number, a1: number): Pt[] => [[a0, y], [a1, y]];
  const wall: Gg1Facet[] = [
    // under and over the small window and the louvre, then round the door
    ...gg1Wall(q, flat(GG1_FOOT, 0, DOOR.a0), flat(LOUVRE.y0, 0, DOOR.a0)),
    ...gg1Wall(q, flat(LOUVRE.y0, 0, PEEP.a0), flat(DOOR.y, 0, PEEP.a0)), ...gg1Wall(q, flat(LOUVRE.y0, PEEP.a0, PEEP.a1), flat(PEEP.y0, PEEP.a0, PEEP.a1)), ...gg1Wall(q, flat(PEEP.y1, PEEP.a0, PEEP.a1), flat(DOOR.y, PEEP.a0, PEEP.a1)),
    ...gg1Wall(q, flat(LOUVRE.y0, PEEP.a1, LOUVRE.a0), flat(DOOR.y, PEEP.a1, LOUVRE.a0)), ...gg1Wall(q, flat(LOUVRE.y1, LOUVRE.a0, LOUVRE.a1), flat(DOOR.y, LOUVRE.a0, LOUVRE.a1)), ...gg1Wall(q, flat(LOUVRE.y0, LOUVRE.a1, DOOR.a0), flat(DOOR.y, LOUVRE.a1, DOOR.a0)),
    ...gg1Wall(q, flat(DOOR.y, 0, DOOR.a1), GG1_WALL_TOP),
    ...gg1Wall(q, flat(GG1_FOOT, DOOR.a1, CREW_FOOT[0]![0]), GG1_WALL_TOP),
    ...gg1Wall(q, flat(GG1_FOOT, CREW_FOOT[0]![0], CREW_FOOT[5]![0]), CREW_FOOT), ...gg1Wall(q, CREW_HEAD, GG1_WALL_TOP),
    ...gg1Wall(q, flat(GG1_FOOT, CREW_FOOT[5]![0], end), GG1_WALL_TOP), ...gg1WallEnd(q),
  ];
  const lower = gg1Net(q, GG1_WALL_COL, GG1_LAST_COL, 0, 3), shelf = gg1Net(q, 0, GG1_LAST_COL, 3, GG1_SHELF_ROW);
  const skin = [...wall, ...lower, ...shelf];
  m.scope("shell", () => {
    gg1Paint(m, l.body, skin);
    // the walked-on top inside the shoulders is dull, short of the end's curve
    gg1Paint(m, l.body, gg1Net(q, 0, GG1_LAST_COL, GG1_SHELF_ROW, TOP_ROW, true));
    gg1Paint(m, l.roof, gg1Net(q, 0, TOP_COL, TOP_ROW, GG1_ROWS - 1, true));
    gg1Paint(m, l.body, gg1Net(q, TOP_COL, GG1_LAST_COL, TOP_ROW, GG1_ROWS - 1, true));
    gg1Paint(m, l.body, gg1Brow(q));
  });
  if (!l.pc) {
    m.scope("stripes", () => {
      for (let i = 0; i < 5; i++) {
        const c = gg1Course(i);
        gg1Ribbon(m, l.gold, skin, c, 0.0105);
        const y = c[0]![1], w = STRIPE_W / 2;
        for (const [a0, a1] of [[0, DOOR.a0], [DOOR.a1, LEVEL[i]!]] as const) field(m, l.gold, f, box(e * a0, e * a1, y - w, y + w), 0.007);
        // across the recessed door
        field(m, l.gold, sideFlat(s, GG1_W - 0.09), box(e * (DOOR.a0 + 0.02), e * (DOOR.a1 - 0.02), c[0]![1] - STRIPE_W / 2, c[0]![1] + STRIPE_W / 2), 0.004);
      }
      gg1Ribbon(m, l.gold, skin, GG1_COLUMN_US.map((u): readonly [number, number, number] => [u, FOOT_LINE, 0.017]), 0.0055);
      for (const [a0, a1] of [[0, DOOR.a0], [DOOR.a1, 9.6]] as const) field(m, l.gold, f, box(e * a0, e * a1, FOOT_LINE - 0.0085, FOOT_LINE + 0.0085), 0.0055);
    });
  }
  m.scope("grille", () => {
    if (e * s > 0) {
      // flat along the side, bent round the start of the nose
      const curve = [...lower, ...shelf];
      const lay = (mat: string, poly: readonly Pt[], p: number) => {
        const cut = (g: number): Pt[] => {
          const out: Pt[] = [];
          poly.forEach((v, i) => {
            const w = poly[(i + 1) % poly.length]!, dv = (v[0] - 9.6) * g, dw = (w[0] - 9.6) * g;
            if (dv >= 0) out.push(v);
            if ((dv > 0 && dw < 0) || (dv < 0 && dw > 0)) out.push([9.6, v[1] + ((w[1] - v[1]) * dv) / (dv - dw)]);
          });
          return out;
        };
        const near = cut(-1), far = cut(1);
        if (near.length > 2) field(m, mat, f, E(near), p);
        if (far.length > 2) gg1Drape(m, mat, curve, far, p);
      };
      lay(l.pc ? "gg1Dark" : "gg1Mesh", GRILLE, 0.003);
      // 4879 has lost the light screens: a dark opening behind the frame
      if (!l.pc) for (let a = 5.98; a < 10.0; a += 0.125) {
        const top = a > 9.9 ? 2.5 : 2.55, foot = a < 6.05 ? 2.22 : a > 9.88 ? 2.27 : 2.19;
        lay("gg1MeshLine", box(a, a + 0.04, foot, top), 0.0045);
      }
      for (const q of line(GRILLE, 0.03, true)) lay(l.body, q, 0.012);
      // the ribs between the screens, with the stepped panels over them that the stripes cross
      for (const a of RIBS) { lay(l.body, box(a - 0.03, a + 0.03, 2.18, 2.56), 0.013); lay("gg1Dark", box(a - 0.045, a - 0.03, 2.18, 2.8), 0.0055); }
      // the hatch behind it
      lineOn(m, "gg1Dark", f, E(box(4.57, 5.19, 2.09, 2.5)), 0.014, 0.004, true);
      field(m, "gg1Rail", f, E(box(4.6, 4.68, 2.27, 2.33)), 0.012);
    }
  });
  if (l.hatch && e * s < 0) m.scope("nose hatch", () => {
    // the framed door low on the nose's other side
    for (const [w, mat, p] of [[0.03, "gg1Dark", 0.004], [0.016, l.body, 0.008]] as const) for (const b of line(box(10.265, 10.915, 1.485, 1.7), w, true)) gg1Drape(m, mat, lower, b, p);
  });
  m.scope("window", () => {
    const outline = [...CREW_FOOT, ...CREW_HEAD.slice(1, -1).reverse()], in_ = sideFlat(s, GG1_W - 0.06), back = sideFlat(s, GG1_W - 0.16);
    reveal(m, "gg1Shade", q, outline, 0.16);
    field(m, "gg1Shade", back, E(outline));
    // the fixed pane under the slanting post, the two sliding ones behind it
    const pane = (a0: number, a1: number) => {
      const top = (a: number) => gg1Lerp(CREW_HEAD, a) - 0.02, foot = (a: number) => gg1Lerp(CREW_FOOT, a) + 0.02;
      const cuts = [a0, ...CREW_HEAD.map((p) => p[0]).filter((a) => a > a0 + 0.02 && a < a1 - 0.02), a1];
      field(m, "gg1Pane", in_, E([...cuts.map((a): Pt => [a, foot(a)]), ...cuts.reverse().map((a): Pt => [a, top(a)])]));
    };
    pane(3.75, 4.22); pane(4.28, 4.68); pane(4.8, 5.15);
    post(m, "gg1Rail", q, 4.22, 4.28, 3.03, 3.875, GG1_W - 0.09, GG1_W - 0.04);
    post(m, l.body, q, 4.68, 4.8, 3.04, 3.86, GG1_W - 0.1, GG1_W - 0.01);
    lineOn(m, l.frame, f, E(outline), 0.04, 0.012, true);
    for (const y of [3.2]) m.rod("gg1Rail", [e * 3.74, y, s * (GG1_W + 0.03)], [e * 5.14, y, s * (GG1_W + 0.03)], 0.01, 5);
  });
  m.scope("door", () => {
    const leaf = sideFlat(s, GG1_W - 0.09), STEP = 2.3, a0 = DOOR.a0, a1 = DOOR.a1;
    reveal(m, l.body, q, [[a0, GG1_FOOT], [a1, GG1_FOOT], [a1, DOOR.y], [a0, DOOR.y]], 0.09);
    field(m, l.body, leaf, E(box(a0, a1, STEP, DOOR.y)));
    // the leaf's edge, its tall window and the latch
    lineOn(m, "gg1Dark", leaf, E([[2.84, STEP + 0.05], [2.84, 3.87], [a1 - 0.03, 3.87], [a1 - 0.03, STEP + 0.05]]), 0.016, 0.003);
    field(m, "gg1Dark", leaf, E(rounded(box(2.9, 3.23, 3.06, 3.84), 0.05, 1)), 0.004);
    field(m, "gg1Pane", leaf, E(rounded(box(2.925, 3.205, 3.085, 3.815), 0.04, 1)), 0.008);
    bar(m, "gg1Slat", q, 2.89, 2.98, 2.98, 3.01, GG1_W - 0.09, GG1_W - 0.06);
    // the well under it with its treads
    const z0 = GG1_W - 0.36, z1 = GG1_W - 0.09;
    field(m, "gg1Shade", sideFlat(s, z0), E(box(a0, a1, GG1_FOOT, STEP)));
    bar(m, "gg1Shade", q, a0, a1, STEP, STEP + 0.02, z0, z1 - 0.006);
    bar(m, "gg1Shade", q, a0, a1, GG1_FOOT - 0.01, GG1_FOOT + 0.02, z0, GG1_W - 0.01);
    for (const [a, n] of [[a0, 1], [a1, -1]] as const) m.facets("gg1Shade", [[e * a, GG1_FOOT, s * z0], [e * a, GG1_FOOT, s * z1], [e * a, STEP, s * z1], [e * a, GG1_FOOT, s * z0], [e * a, STEP, s * z1], [e * a, STEP, s * z0]], [e * n, 0, 0]);
    for (const [k, y] of [1.45, 1.77, 2.08].entries()) bar(m, "gg1Tread", q, a0, a1, y - 0.035, y, z0, GG1_W - 0.03 - 0.03 * k);
    // the ladder below the body and the grab irons beside the opening
    for (const a of [2.8, 3.24]) post(m, "gg1Rail", q, a - 0.02, a + 0.02, 0.5, GG1_FOOT + 0.1, 1.49, 1.55);
    for (const y of [0.52, 0.8, 1.08]) bar(m, "gg1Tread", q, 2.82, 3.22, y, y + 0.03, 1.42, 1.555);
    for (const a of [2.66, 3.25]) rail(m, "gg1Rail", [e * a, 1.42, s * (GG1_W - 0.02)], [e * a, 3.55, s * (GG1_W - 0.02)], [0, 0, s], 0.055, 0.014);
  });
  m.scope("louvres", () => {
    reveal(m, "gg1Dark", q, box(LOUVRE.a0, LOUVRE.a1, LOUVRE.y0, LOUVRE.y1), 0.04);
    field(m, "gg1Dark", sideFlat(s, GG1_W - 0.04), E(box(LOUVRE.a0, LOUVRE.a1, LOUVRE.y0, LOUVRE.y1)));
    const n = 13, p = (LOUVRE.y1 - LOUVRE.y0) / n, tris: Vec3[] = [];
    for (let i = 0; i < n; i++) {
      const y = LOUVRE.y0 + p * i + 0.008, A: Vec3 = [e * (LOUVRE.a0 + 0.02), y, s * (GG1_W + 0.004)], B: Vec3 = [e * (LOUVRE.a1 - 0.02), y, s * (GG1_W + 0.004)];
      const C: Vec3 = [B[0], y + p * 0.66, s * (GG1_W - 0.03)], D: Vec3 = [A[0], y + p * 0.66, s * (GG1_W - 0.03)];
      tris.push(A, B, C, A, C, D);
    }
    m.facets(l.slat, tris, [0, 0.4, s]);
    lineOn(m, l.body, f, E(box(LOUVRE.a0, LOUVRE.a1, LOUVRE.y0, LOUVRE.y1)), 0.03, 0.01, true);
    // the small window beside the herald
    reveal(m, "gg1Dark", q, box(PEEP.a0, PEEP.a1, PEEP.y0, PEEP.y1), 0.03);
    field(m, "gg1Dark", sideFlat(s, GG1_W - 0.03), E(box(PEEP.a0, PEEP.a1, PEEP.y0, PEEP.y1)));
    field(m, "gg1Pane", sideFlat(s, GG1_W - 0.03), E(box(PEEP.a0 + 0.03, PEEP.a1 - 0.03, PEEP.y0 + 0.03, PEEP.y1 - 0.03)), 0.004);
  });
  m.scope("gutter", () => {
    const top = GG1_WALL_TOP.slice(0, 3);
    m.rod(l.body, [0, GG1_GUTTER - 0.005, s * (GG1_W + 0.004)], [e * top[2]![0], top[2]![1] - 0.005, s * (GG1_W + 0.004)], 0.016, 4, false);
  });
  cabFront(m, q);
  pod(m, l, q);
}
/** A span along the length on end e, low end first. */
const ends = (e: number, a0: number, a1: number): [number, number] => (e > 0 ? [a0, a1] : [-a1, -a0]);
/** The windscreen pane in the raked, swept cab front, with its rounded frame and the wiper. */
function cabFront(m: MeshBuilder, { e, s }: Quarter): void {
  const l0 = Math.hypot(1, 0.55, 1.08);
  // the plane a = c - 1.08 z - 0.55 y in (z, y)
  const c = 5.66 + 1.19 * 1.08 + 3.49 * 0.55, f: Flat = { o: [e * c, 0, 0], u: [-1.08 * e, 0, s], v: [-0.55 * e, 1, 0], n: [e / l0, 0.55 / l0, (1.08 * s) / l0] };
  const pane: readonly Pt[] = [[1.1, 3.42], [1.415, 3.39], [1.4, 3.9], [1.375, 3.99], [1.15, 4.05], [1.12, 3.97]];
  m.scope("windscreen", () => {
    gg1Boss(m, "gg1Dark", rounded(pane, 0.06, 1).map((p) => on(f, p[0], p[1], 0.03)), f.n, 0.05);
    field(m, "gg1Pane", f, rounded(pane.map((p): Pt => [1.26 + (p[0] - 1.26) * 0.86, 3.72 + (p[1] - 3.72) * 0.91]), 0.05, 1), 0.034);
    m.rod("gg1Rail", on(f, 1.15, 3.6, 0.045), on(f, 1.36, 3.7, 0.045), 0.008, 4);
  });
}

/** The marker lamps' housing at the hood's corner, its number board and the long plate behind with the teardrop. */
function pod(m: MeshBuilder, l: Livery, { e, s }: Quarter): void {
  const W = GG1_HOOD_W, plan: Pt[] = [[10.52, 0.6], [11.0, 0.55], [11.12, 0.72], [11.13, 0.9], [11.06, 1.0], [10.9, 1.03], [10.56, W + 0.03], [10.52, W]];
  const ring = plan.map((p): Pt => [e * p[0], s * p[1]]);
  m.scope("marker lamps", () => {
    m.prism(l.body, e * s > 0 ? [...ring].reverse() : ring, 3.42, 3.64);
    m.facets("gg1Shade", ring.slice(1, -1).flatMap((_, i): Vec3[] => [[ring[0]![0], 3.42, ring[0]![1]], [ring[i + 1]![0], 3.42, ring[i + 1]![1]], [ring[i + 2]![0], 3.42, ring[i + 2]![1]]]), [0, -1, 0]);
    const lamp = (mat: string, a: number, z: number, n: Vec3) => {
      const k = Math.hypot(n[0], n[2]), f: Flat = { o: [e * a, 3.53, s * z], u: [-n[2] / k, 0, n[0] / k], v: [0, 1, 0], n: [n[0] / k, 0, n[2] / k] };
      gg1Boss(m, "gg1Reflector", round(f, 0, 0, 0.062, 0.022, 8), f.n, 0.035);
      field(m, mat, f, ngon(8, 0.05, 0, 0, 0), 0.027);
    };
    // the red one looks ahead at the corner, the clear one to the side
    lamp("lampRed", 11.09, 0.955, [e * 0.72, 0, s * 0.69]);
    lamp("gg1Marker", 10.96, 1.022, [e * 0.18, 0, s]);
  });
  m.scope("number board", () => {
    // the board lies in the housing's own side, which stands out a little toward the lamps
    const k = 0.04 / 0.34, f: Flat = { o: [0, 0, s * (W + 0.03 - k * 10.56)], u: [e, 0, s * k], v: [0, 1, 0], n: [-e * k, 0, s] };
    field(m, "gg1Dark", f, box(10.6, 10.87, 3.455, 3.605), 0.003);
    plain(m, "gg1White", f, l.number, 10.735, e * s > 0 ? 1 : -1, 3.48, 0.1, 0.045, 0.017, 0.014, 0.006);
  });
  m.scope("teardrop", () => {
    const f = sideFlat(s, W), E = (p: readonly Pt[]): Pt[] => p.map((q): Pt => [e * q[0], q[1]]);
    plateOn(m, l.body, f, E(box(9.4, 10.53, 3.43, 3.635)), 0, 0.02);
    if (!l.pc) field(m, l.gold, f, E([[9.43, 3.548], [10.35, 3.475], [10.43, 3.49], [10.47, 3.54], [10.44, 3.59], [10.36, 3.612]]), 0.024);
  });
}

// --- the ends --------------------------------------------------------------------------------------

/** The door's opening: half width, the height its arch springs from, how deep the leaf stands. */
const GATE = { w: 0.31, spring: 3.375, depth: 0.045 };
/** The heights between which the leaf is one flat plate. */
const LEAF: readonly [number, number] = [2.55, 3.72];

/** One end: the flat strip round the arched door, the headlight, the keystone, the steps. */
function end(m: MeshBuilder, l: Livery, e: number): void {
  const at = (z: number, y: number): Vec3 => [e * (GG1_TIP - gg1Rake(y)), y, z];
  // the door's leaf is flat from the platform up, where the body round it is slightly hollow
  const lean = (y: number): number => (y <= LEAF[0] ? gg1Rake(y) : gg1Rake(LEAF[0]) + ((gg1Rake(LEAF[1]) - gg1Rake(LEAF[0])) * (y - LEAF[0])) / (LEAF[1] - LEAF[0]));
  const deep = (z: number, y: number): Vec3 => [e * (GG1_TIP - lean(y) - GATE.depth), y, z];
  const fan = (mat: string, p: readonly Vec3[]) => { const t: Vec3[] = []; for (let i = 1; i + 1 < p.length; i++) t.push(p[0]!, p[i]!, p[i + 1]!); m.facets(mat, t, [e, 0.1, 0]); };
  const arch = Array.from({ length: 11 }, (_, i): Pt => { const t = Math.PI - (Math.PI * i) / 10; return [GATE.w * Math.cos(t), GATE.spring + GATE.w * Math.sin(t)]; });
  m.scope("strip", () => {
    const ys = GG1_STRIP_YS, last = ys.length - 2;
    for (const s of [-1, 1]) {
      for (let i = 0; i < last; i++) fan(l.body, [at(s * GATE.w, ys[i]!), at(s * GG1_STRIP, ys[i]!), at(s * GG1_STRIP, ys[i + 1]!), at(s * GATE.w, ys[i + 1]!)]);
      fan(l.body, [at(s * GG1_STRIP, ys[last]!), at(s * GG1_STRIP, GG1_STRIP_TOP), at(s * GATE.w, GG1_STRIP_TOP), at(s * GATE.w, GATE.spring), at(s * GATE.w, ys[last]!)]);
    }
    for (let i = 0; i + 1 < arch.length; i++) { const p = arch[i]!, q = arch[i + 1]!; fan(l.body, [at(p[0], p[1]), at(q[0], q[1]), at(q[0], GG1_STRIP_TOP), at(p[0], GG1_STRIP_TOP)]); }
  });
  m.scope("door", () => {
    const sides = GG1_STRIP_YS.slice(0, -1);
    const rim: Pt[] = [...sides.map((y): Pt => [-GATE.w, y]), ...arch, ...sides.map((y): Pt => [GATE.w, y]).reverse()];
    for (let i = 0; i + 1 < rim.length; i++) {
      const p = rim[i]!, q = rim[i + 1]!, a = at(p[0], p[1]), b = at(q[0], q[1]), c = deep(q[0], q[1]), d = deep(p[0], p[1]);
      m.facets("gg1Dark", [a, b, c, a, c, d], [0, 2.6 - (p[1] + q[1]) / 2, -(p[0] + q[0]) / 2]);
    }
    const ys = [GG1_FOOT, 1.7, 2.1, LEAF[0], GATE.spring];
    for (let i = 0; i + 1 < ys.length; i++) fan(l.body, [deep(-GATE.w, ys[i]!), deep(GATE.w, ys[i]!), deep(GATE.w, ys[i + 1]!), deep(-GATE.w, ys[i + 1]!)]);
    fan(l.body, arch.map((p) => deep(p[0], p[1])));
    m.facets("gg1Dark", [at(-GATE.w, GG1_FOOT), at(GATE.w, GG1_FOOT), deep(GATE.w, GG1_FOOT), at(-GATE.w, GG1_FOOT), deep(GATE.w, GG1_FOOT), deep(-GATE.w, GG1_FOOT)], [0, 1, 0]);
  });
  // the leaf's own plane, where the lamp and the keystone sit
  const y0 = LEAF[0], k = (lean(LEAF[1]) - lean(y0)) / (LEAF[1] - y0), n0 = Math.hypot(1, k);
  const leaf: Flat = { o: [e * (GG1_TIP - gg1Rake(y0) - GATE.depth + k * y0), 0, 0], u: [0, 0, 1], v: [-e * k, 1, 0], n: [e / n0, k / n0, 0] };
  m.scope("headlight", () => {
    if (l.pc) {
      plateOn(m, "gg1Dark", leaf, rounded(box(-0.13, 0.13, 3.13, 3.55), 0.1, 2), 0, 0.03);
      for (const y of [3.24, 3.44]) { gg1Boss(m, "gg1Reflector", round(leaf, 0, y, 0.09, 0.05, 12), leaf.n, 0.02); field(m, "lampHead", leaf, ngon(12, 0.075, 0, 0, y), 0.055); }
    } else {
      gg1Boss(m, "gg1Rail", round(leaf, 0, 3.32, 0.222, 0.05, 18), leaf.n, 0.05);
      field(m, "gg1Reflector", leaf, ngon(18, 0.19, 0, 0, 3.32), 0.054);
      field(m, "lampHead", leaf, ngon(12, 0.115, 0, 0, 3.32), 0.058);
    }
  });
  if (!l.pc) m.scope("keystone", () => {
    herald(m, "gg1Red", l.gold, leaf, 0, 2.86, 0.4, 0.46, 0.004);
    letters(m, l.gold, leaf, l.number, 0, -e, 2.85, 0.085, 0.079, 0.009);
  });
  m.scope("steps", () => {
    const face = (y: number, o: number): number => e * (GG1_TIP - gg1Rake(y) + o);
    // the two long hand rails, the hinged rungs and the platform on its side rods
    for (const s of [-1, 1]) {
      const z = s * 0.375;
      m.rod("gg1Rail", [face(1.95, 0.05), 1.95, z], [face(2.62, 0.05), 2.62, z], 0.015, 5, false);
      m.rod("gg1Rail", [face(2.62, 0.05), 2.62, z], [face(3.42, 0.05), 3.42, z], 0.015, 5, false);
      for (const y of [2.0, 2.66, 3.38]) m.rod("gg1Rail", [face(y, -0.01), y, z], [face(y, 0.05), y, z], 0.014, 3, false);
      m.rod("gg1Rail", [face(2.62, 0.05), 2.62, z], [face(1.8, 0.26), 1.8, z], 0.013, 4, false);
      // the short grab iron at the corner
      const u = s * 0.5, g = GG1_TIP - gg1Rake(2.9) - 0.04;
      m.rod("gg1Rail", [e * (g + 0.02), 2.76, u], [e * (g + 0.02), 2.98, u], 0.013, 4, false);
      for (const y of [2.78, 2.96]) m.rod("gg1Rail", [e * (g - 0.06), y, u], [e * (g + 0.02), y, u], 0.011, 3, false);
    }
    for (const y of [2.62, 2.2]) m.rod("gg1Rail", [face(y, 0.08), y, -0.38], [face(y, 0.08), y, 0.38], 0.022, 6);
    block(m, "gg1Tread", ...ends(e, GG1_TIP - gg1Rake(1.8) - 0.02, GG1_TIP - gg1Rake(1.8) + 0.27), 1.775, 1.8, -0.39, 0.39);
    block(m, "gg1Rail", ...ends(e, GG1_TIP - gg1Rake(1.62) - GATE.depth, GG1_TIP - gg1Rake(1.62) + 0.02), 1.58, 1.66, -0.2, 0.2);
  });
  drawGg1End(m, e);
  m.scope("coupler", () => drawGg1Coupler(m, e, GG1_LENGTH / 2));
}

// --- the sides' lettering --------------------------------------------------------------------------

/** The left edges of PENNSYLVANIA's letters on the right side, measured on 4935: they avoid the doors. */
const NAME: ReadonlyArray<readonly [string, number]> = [["P", -5.49], ["E", -4.59], ["N", -3.72], ["N", -2.49], ["S", -1.6], ["Y", -0.67], ["L", 0.26], ["V", 1.17], ["A", 2.08], ["N", 3.34], ["I", 4.29], ["A", 5.09]];

function lettering(m: MeshBuilder, l: Livery, s: number): void {
  const f = sideFlat(s);
  if (l.pc) {
    m.scope("logo", () => {
      // the white field with its rounded corners, and the four black lines that leave a P over a C
      const w = 2.1, h = 1.38, y = 2.02, pt = (u: number, v: number): Pt => [s * (u - 0.5) * w, y + v * h];
      field(m, "gg1White", f, [pt(0, 0), pt(0.985, 0), pt(1, 0.02), pt(1, 0.93), pt(0.985, 0.98), pt(0.94, 1), pt(0, 1)], 0.005);
      field(m, "gg1Black", f, [pt(0.13, 0), pt(0.21, 0), pt(0.17, 0.06), pt(0.17, 0.72), pt(0.21, 0.78), pt(0.13, 0.78)], 0.008);
      field(m, "gg1Black", f, [pt(0.17, 0.74), pt(0.86, 0.74), pt(0.86, 0.78), pt(0.17, 0.78)], 0.0085);
      field(m, "gg1Black", f, [pt(0.27, 0.48), pt(0.86, 0.48), pt(0.86, 0.52), pt(0.27, 0.52)], 0.008);
      field(m, "gg1Black", f, [pt(0.27, 0.22), pt(1, 0.22), pt(1, 0.285), pt(0.97, 0.265), pt(0.9, 0.26), pt(0.27, 0.26)], 0.008);
    });
    m.scope("name", () => plain(m, "gg1White", f, "PENN CENTRAL", 0, s, 1.44, 0.26, 0.275, 0.07, 0.08));
    m.scope("numbers", () => { for (const e of [1, -1]) plain(m, "gg1White", f, l.number, e * 7.95, s, 1.62, 0.46, 0.28, 0.09, 0.1); });
    return;
  }
  m.scope("name", () => { for (const [ch, a] of NAME) letter(m, l.gold, f, ch, s * a, s, 1.8, 0.215, 0.005); });
  m.scope("numbers", () => { for (const e of [1, -1]) letters(m, l.gold, f, l.number, e * 7.81, s, 1.82, 0.23, 0.385); });
  m.scope("herald", () => {
    herald(m, "gg1Red", l.gold, f, 0, 3.455, 0.53, 0.54, 0.004);
    // the monogram: a P with an R on either side of it
    const w = 0.024, R = (u: number, v: number, h: number, leg: boolean, p: number) => {
      const q = (x: number, y: number): Pt => [s * (u + x * h), v + y * h];
      lineOn(m, l.gold, f, [q(0, 0), q(0, 1), q(0.36, 1), q(0.5, 0.86), q(0.5, 0.66), q(0.36, 0.52), q(0, 0.52)], w, p);
      if (leg) lineOn(m, l.gold, f, [q(0.3, 0.52), q(0.54, 0)], w, p + 0.0005);
    };
    R(-0.05, 3.27, 0.36, false, 0.01); R(-0.17, 3.34, 0.24, true, 0.0115); R(0.05, 3.34, 0.24, true, 0.013);
  });
}

// --- the roof --------------------------------------------------------------------------------------

function roof(m: MeshBuilder): void {
  const y = GG1_CAB_ROOF, f: Flat = { o: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0] };
  m.scope("cab roof", () => {
    // the removable hatches' seams and lifting loops
    for (const a of [-4.3, -1.45, 1.45, 4.3]) lineOn(m, "gg1Dark", f, [[a, -0.55], [a, 0.55]], 0.03, 0.004);
    for (const s of [1, -1]) {
      lineOn(m, "gg1Dark", f, [[-4.3, s * 0.52], [4.3, s * 0.52]], 0.024, 0.006);
      for (const a of [-2.9, 0, 2.9]) block(m, "gg1Rail", a - 0.05, a + 0.05, y - 0.01, y + 0.045, ...side(s, 0.44, 0.47));
    }
    for (const e of [1, -1]) for (const z of [-0.3, 0.3]) block(m, "gg1Rail", ...ends(e, 4.62, 4.66), y - 0.01, y + 0.09, z - 0.2, z + 0.2);
  });
  for (const e of [1, -1]) {
    m.scope(e > 0 ? "front hood" : "rear hood", () => {
      const g: Flat = { o: [0, GG1_HOOD_ROOF + 0.004, 0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0] };
      for (const a of [6.45, 9.75]) lineOn(m, "gg1Dark", g, [[e * a, -0.5], [e * a, 0.5]], 0.026, 0.008);
      block(m, "gg1Rail", ...ends(e, 10.1, 10.75), GG1_HOOD_ROOF - 0.01, GG1_HOOD_ROOF + 0.03, -0.3, 0.3);
      for (const s of [1, -1]) m.rod("gg1Rail", [e * 11.0, 3.93, s * 0.42], [e * 11.0, 4.04, s * 0.42], 0.03, 6);
    });
    m.scope(e > 0 ? "front horn" : "rear horn", () => {
      const x = 5.62, z = 0.62 * e;
      m.sweep("gg1Hose", "x", ngon(9, 0.05, 0, z, 4.33), e * x, ngon(9, 0.055, 0, z, 4.33), e * (x + 0.3));
      m.sweep("gg1Hose", "x", ngon(9, 0.055, 0, z, 4.33), e * (x + 0.3), ngon(9, 0.125, 0, z, 4.33), e * (x + 0.44));
      block(m, "gg1Rail", ...ends(e, x + 0.1, x + 0.18), 4.0, 4.3, z - 0.03, z + 0.03);
    });
    m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
      const p = PAN * e;
      if (e < 0) liftable(m, "pantograph", (mm, lift) => pantograph(mm, p, lift));
      else pantograph(m, p, 0);
    });
  }
}

/** The pantographs' centre; their arms' pivots and lengths, the frame's height. */
const PAN = 8.26;
const ARM = { pivot: 0.42, head: 0.32, y: 4.21, lower: 2.2, upper: 2.3 };

/** The PRR's pantograph on its four porcelain feet: two channel beams, braced arms out to knees beyond them, two shoes; lift 0 folded, 1 at the wire. */
function pantograph(m: MeshBuilder, xc: number, lift: number): void {
  const y = ARM.y, h = 0.17 + (RAIL_COLLECTOR_TOP - 0.06 - y - 0.17) * lift;
  // the knee: `lower` from the pivot and `upper` from the head's hinge
  const dx = ARM.head - ARM.pivot, d = Math.hypot(dx, h), t = (ARM.lower * ARM.lower - ARM.upper * ARM.upper + d * d) / (2 * d), g = Math.sqrt(ARM.lower * ARM.lower - t * t);
  const knee: Pt = [ARM.pivot + (dx * t) / d + (h * g) / d, (h * t) / d - (dx * g) / d], top = y + h;
  m.scope("insulators", () => {
    for (const a of [-1.42, 1.42]) for (const z of [-0.79, 0.79]) {
      m.prism("gg1Dark", ngon(6, 0.055, 0, xc + a, z), 3.86, y - 0.1, false);
      for (const v of [3.99, 4.08]) m.loft("gg1Porcelain", ngon(6, 0.125, 0, xc + a, z), v - 0.015, ngon(6, 0.07, 0, xc + a, z), v + 0.02);
    }
  });
  m.scope("base", () => {
    for (const s of [-1, 1]) {
      block(m, "gg1Pan", xc - 1.5, xc + 1.5, y - 0.11, y - 0.03, ...side(s, 0.75, 0.81));
      // the main springs along the frame and the lifting cylinders
      m.rod("gg1Spring", [xc - 0.95, y - 0.05, s * 0.52], [xc + 0.95, y - 0.05, s * 0.52], 0.042, 6, false);
      m.rod("gg1Pan", [xc + s * 0.1, y - 0.06, s * 0.3], [xc + s * 0.62, y - 0.06, s * 0.3], 0.07, 8);
      block(m, "gg1White", xc - 0.25, xc + 0.25, y - 0.1, y - 0.04, ...side(s, 0.81, 0.816));
    }
    for (const a of [-1.3, -ARM.pivot, ARM.pivot, 1.3]) m.rod("gg1Pan", [xc + a, y - 0.03, -0.78], [xc + a, y - 0.03, 0.78], 0.034, 5, false);
  });
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const p = (z: number): Vec3 => [xc + k * ARM.pivot, y, z], q = (z: number): Vec3 => [xc + k * knee[0], y + knee[1], z], r = (z: number): Vec3 => [xc + k * ARM.head, top, z];
      for (const s of [-1, 1]) {
        m.rod("gg1Pan", p(s * 0.66), q(s * 0.6), 0.024, 6, false);
        m.rod("gg1Pan", p(s * 0.5), q(s * 0.56), 0.016, 5, false);
        m.rod("gg1Pan", q(s * 0.6), r(s * 0.42), 0.019, 6, false);
      }
      m.rod("gg1Pan", p(-0.5), q(0.54), 0.014, 5, false);
      m.rod("gg1Pan", q(-0.56), r(0.38), 0.014, 5, false);
      m.rod("gg1Pan", q(0.56), r(-0.38), 0.014, 5, false);
      m.rod("gg1Pan", q(-0.64), q(0.64), 0.028, 6);
    }
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, "gg1Pan", xc - ARM.head - 0.03, xc + ARM.head + 0.03, top - 0.03, top + 0.01, ...side(s, 0.4, 0.44));
    for (const a of [-0.2, 0.2]) {
      block(m, "carbon", xc + a - 0.05, xc + a + 0.05, top + 0.01, top + 0.06, -0.62, 0.62);
      for (const s of [-1, 1]) {
        const o: Pt[] = [[xc + a - 0.04, top + 0.01], [xc + a + 0.04, top + 0.01], [xc + a + 0.04, top + 0.055], [xc + a - 0.04, top + 0.055]], i = o.map((v): Pt => [v[0], v[1] - 0.17]);
        m.sweep("gg1Pan", "z", s > 0 ? o : i, s > 0 ? 0.62 : -0.9, s > 0 ? i : o, s > 0 ? 0.9 : -0.62);
      }
    }
  });
}

// --- the locomotive and its distant model ----------------------------------------------------------

function build(l: Livery): MeshBuilder {
  const m = new Builder({ ...CARBODY_PALETTE, ...PAL });
  m.scope("body", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
      for (const e of [1, -1]) m.scope(e > 0 ? "front half" : "rear half", () => quarter(m, l, { e, s }));
      m.scope("lettering", () => lettering(m, l, s));
    });
    m.scope("floor", () => {
      // the underside, drawn in from the outline
      for (const s of [1, -1]) for (const e of [1, -1]) {
        const r = gg1Net({ e, s }, 0, GG1_LAST_COL, 0, 1).filter((_, i) => i % 2 === 0).flatMap((c) => c.filter((k) => k.p[1] === GG1_FOOT)).map((k) => k.p).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])).filter((p, i, all) => i === 0 || Math.abs(p[0] - all[i - 1]![0]) > 0.02);
        const t: Vec3[] = [];
        for (let i = 0; i + 1 < r.length; i++) { const a = r[i]!, b = r[i + 1]!; t.push(a, b, [b[0], b[1], 0], a, [b[0], b[1], 0], [a[0], a[1], 0]); }
        m.facets("gg1Shade", t, [0, -1, 0]);
      }
    });
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => end(m, l, e));
  m.scope("roof", () => roof(m));
  m.scope("running gear", () => drawGg1Under(m));
  return m;
}
const pick = (params?: ParamValues): Livery => LIVERIES[resolveParams(GG1_PARAMS, params).livery!]!;

export function prrGg1(params?: ParamValues): MeshBuilder { return build(pick(params)); }

/** From afar, in under 100 triangles: the pointed lower body, the narrow hoods standing inside it, the cab with its raked fronts and the stripes as one band; no pantograph. */
export function prrGg1Lod(params?: ParamValues): MeshBuilder {
  const l = pick(params), m = new Builder({ ...CARBODY_PALETTE, ...PAL });
  const poly = (mat: string, p: readonly Vec3[], n: Vec3) => { const t: Vec3[] = []; for (let i = 1; i + 1 < p.length; i++) t.push(p[0]!, p[i]!, p[i + 1]!); m.facets(mat, t, n); };
  const W = GG1_W, H = GG1_HOOD_W, F = GG1_FOOT, T = GG1_TIP, Z = 0.36, R = GG1_CAB_ROOF;
  m.scope("body", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const v = (a: number, y: number, z: number): Vec3 => [e * a, y, s * z];
      // the nose in two facets, the second running up into the hood's end
      poly(l.body, [v(9.6, F, W), v(11.05, F, 1.12), v(11.0, 2.7, 1.12), v(9.6, 2.78, W)], [e, 0, s]);
      poly(l.body, [v(11.05, F, 1.12), v(T, F, Z), v(T - 0.3, 3.8, Z), v(11.0, 2.7, 1.12)], [e, 0, s]);
      poly(l.body, [v(11.0, 2.7, 1.12), v(T - 0.3, 3.8, Z), v(10.85, 3.86, 0.9)], [e, 0.2, s]);
      // the shelf and the hood's wall over it, the raked cab front, the window
      poly(l.body, [v(9.6, 2.78, W), v(11.0, 2.7, 1.12), v(10.88, 3.1, 0.9), v(5.85, 3.35, H), v(5.7, 3.25, W)], [0, 1, 0]);
      poly(l.body, [v(5.85, 3.35, H), v(10.88, 3.1, 0.9), v(10.85, 3.86, 0.9), v(5.6, 3.92, H)], [0, 0, s]);
      poly(l.body, [v(5.7, 3.25, W), v(6.0, 3.3, 0.9), v(5.6, 4.1, 0.9), v(5.1, 3.97, W)], [e, 0.5, s]);
      poly("gg1Dark", [v(5.0, 3.1, W + 0.01), v(3.75, 3.1, W + 0.01), v(3.75, 3.86, W + 0.01), v(4.75, 3.86, W + 0.01)], [0, 0, s]);
    }
    for (const s of [1, -1]) {
      const v = (a: number, y: number, z: number): Vec3 => [a, y, s * z];
      const band = l.pc ? [1.05, 2.02, 3.4] as const : [9.6, 2.58, 2.79] as const;
      poly(l.body, [v(-9.6, F, W), v(9.6, F, W), v(9.6, 2.78, W), v(5.7, 3.25, W), v(5.1, 3.97, W), v(-5.1, 3.97, W), v(-5.7, 3.25, W), v(-9.6, 2.78, W)], [0, 0, s]);
      poly(l.gold, [v(-band[0], band[1], W + 0.01), v(band[0], band[1], W + 0.01), v(band[0], band[2], W + 0.01), v(-band[0], band[2], W + 0.01)], [0, 0, s]);
      poly(l.body, [v(-5.1, 3.97, W), v(5.1, 3.97, W), v(5.0, R, 0.9), v(-5.0, R, 0.9)], [0, 1, s]);
    }
    poly(l.roof, [[-5.0, R, -0.9], [-5.0, R, 0.9], [5.0, R, 0.9], [5.0, R, -0.9]], [0, 1, 0]);
    for (const e of [1, -1]) {
      const v = (a: number, y: number, z: number): Vec3 => [e * a, y, z];
      poly(l.roof, [v(5.6, 3.92, -H), v(5.6, 3.92, H), v(10.85, 3.86, 0.9), v(10.85, 3.86, -0.9)], [0, 1, 0]);
      poly(l.body, [v(10.85, 3.86, -0.9), v(10.85, 3.86, 0.9), v(T - 0.3, 3.8, Z), v(T - 0.3, 3.8, -Z)], [0, 1, 0]);
      poly(l.body, [v(T, F, -Z), v(T, F, Z), v(T - 0.3, 3.8, Z), v(T - 0.3, 3.8, -Z)], [e, 0, 0]);
      poly(l.body, [v(5.0, R, -0.9), v(5.0, R, 0.9), v(5.9, 3.92, 0.9), v(5.9, 3.92, -0.9)], [e, 1, 0]);
    }
  });
  m.scope("running gear", () => {
    for (const s of [1, -1]) poly("gg1Frame", [[-11.3, 0.12, s * 1.15], [11.3, 0.12, s * 1.15], [11.3, F, s * 1.15], [-11.3, F, s * 1.15]], [0, 0, s]);
  });
  return m;
}
