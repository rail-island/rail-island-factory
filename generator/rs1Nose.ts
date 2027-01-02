// The cab end of the Stadler Regio-Shuttle RS1, from its tip to the seam behind the cab: the face raked back over
// a rounded nose, the windscreen wider at its head than at its foot, the skirt that wraps round under it flush with
// the front panel, the coupling recess between the big flat buffers. The shape and the fittings every RS1 carries;
// an operator's paint, lamps, number and signs come in as an `Rs1Front` (the CD 840 / 841: cd841.ts).
//
// Measured with cameras fitted together to seven photographs (assets/cd-841/SOURCES.md: 840 010, 840 011, 841 005,
// 841 015, 841 201, 841 216; assets/db-650: 650 077), within about 1 px of 1280 px pictures, scaled to the buffers'
// 1.05 m and 25.5 m over them. d runs back from half a metre behind the coupling plane, y up from the rail, z out
// from the centre line; `v` is z to the left as the face is looked at.
//
// The surface is a net of level curves: at each height a flat front bowed a little, a long elliptic corner and the
// side. Its paint is cut into the net's triangles (cd844Nose.ts), so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { convex, ellipse, net, OPEN, paintNet, placer, type Field, type Place, type Tri, type View } from "./cd844Nose.ts";

type At = (d: number) => number;

/** The seam behind the cab, and how far the coupling plane lies ahead of d 0. */
export const JOIN = 1.6;
export const REACH = 0.5;
/** The body: half width, the skirt's upper edge, the shoulder (the roof paint's edge), the crown. */
export const BODY = { W: 1.45, Y: 0.75, S: 3.107, C: 3.72 } as const;
/** The upper cross-section: [z, y] from over the shoulder to beside the crown (the seam in five photographs). */
export const ROOF: readonly Pt[] = [[1.438, 3.22], [1.415, 3.32], [1.375, 3.43], [1.32, 3.54], [1.17, 3.6], [0.9, 3.655], [0.5, 3.7]];
/** The half width at the seam by height, the skirt drawn in below its edge. */
const HALF: readonly Pt[] = [[0.23, 1.15], [0.34, 1.25], [0.5, 1.365], [0.62, 1.425], [BODY.Y, BODY.W], [BODY.S, BODY.W], ...ROOF.map((p): Pt => [p[1], p[0]]), [BODY.C, 0.02]];

/** The front by height: [y, d at the centre line, how far the flat part bows back to its edge, the corner's radius across, its length along]. */
const FRONT: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0.23, 0.12, 0.03, 0.3, 1.2], [0.34, 0.045, 0.04, 0.32, 1.24], [0.5, -0.015, 0.05, 0.33, 1.26], [0.75, -0.05, 0.055, 0.34, 1.25],
  [1.19, -0.02, 0.055, 0.36, 1.14], [1.4, -0.005, 0.06, 0.37, 1.08], [1.8, 0.0, 0.11, 0.38, 0.96], [2.1, 0.025, 0.15, 0.38, 0.93],
  [2.4, 0.085, 0.175, 0.38, 0.92], [2.7, 0.217, 0.14, 0.37, 0.92], [3.0, 0.435, 0.085, 0.32, 0.92], [3.2, 0.575, 0.05, 0.28, 0.85],
  [3.3, 0.65, 0.035, 0.27, 0.76], [3.45, 0.785, 0.03, 0.3, 0.6], [3.55, 0.9, 0.03, 0.38, 0.55], [3.62, 1.02, 0.03, 0.42, 0.5], [3.68, 1.24, 0.02, 0.3, 0.3], [BODY.C, 1.55, 0, 0.01, 0.04],
];
const at = (t: ReadonlyArray<readonly number[]>, y: number, c: number): number => {
  if (y <= t[0]![0]!) return t[0]![c]!;
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]!) { const a = t[i - 1]!, b = t[i]!, k = (y - a[0]!) / (b[0]! - a[0]!); return a[c]! + (b[c]! - a[c]!) * k; }
  return t[t.length - 1]![c]!;
};

/** The level curve's stations: 0 - 4 the front out to its corner, 4 - 11 round the corner, 11 - 13 along the side to the seam. */
const STATIONS: readonly number[] = [0, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13];
/** The skin at station t of the level curve at y. */
export function skin(t: number, y: number): Vec3 {
  const hw = at(HALF, y, 1), r = Math.min(at(FRONT, y, 3), hw * 0.9), d0 = at(FRONT, y, 1), bow = at(FRONT, y, 2), long = Math.min(at(FRONT, y, 4), JOIN - 0.002 - d0 - bow), flat = hw - r;
  if (t <= 4) { const k = t / 4; return [d0 + bow * k * k, y, flat * k]; }
  if (t <= 11) { const a = (((t - 4) / 7) * Math.PI) / 2; return [d0 + bow + long * (1 - Math.cos(a)), y, flat + r * Math.sin(a)]; }
  const from = d0 + bow + long;
  return [from + ((JOIN - from) * (t - 11)) / 2, y, hw];
}

/** The flat front's d at height y, z off the centre line. */
const faceAt = (z: number, y: number): number => { const hw = at(HALF, y, 1), k = z / (hw - Math.min(at(FRONT, y, 3), hw * 0.9)); return at(FRONT, y, 1) + at(FRONT, y, 2) * k * k; };

/** A band of paint round the cab: from y0 to y1. */
export type FrontBand = readonly [y0: number, y1: number, mat: string];
/** An operator's cab end. */
export interface Rs1Front {
  /** The bands round the cab, from the skirt's foot to the crown. */
  bands: readonly FrontBand[];
  /** The panel under the buffers, flush in the skirt, and the lip under it. */
  panel: string;
  lip: string;
  /** The recess behind the coupling hook: its foot (the panel's upper edge), and whether a beam fills its lower part. */
  recessFoot: number;
  beam: string | null;
  /** The buffers' housings and their upper sides. */
  housing: string;
  housingTop: string;
  /** The set-back field in the skirt under the cab's side. */
  skirtField: string;
  /** The small lamps under the round ones; else a bar with two lamps across the recess, in this paint. */
  lampBar: string | null;
  /** The destination display in the windscreen's dark head (else a third lamp there, and the display behind the glass), with its strip over the brow. */
  headDisplay: boolean;
  /** The running number over the grille, its paint, and the small print's. */
  number: string;
  ink: string;
  print: string;
  /** The number's left end as looked at, its foot and height, where it does not stand over the grille. */
  numberAt?: readonly [v: number, y: number, h: number];
  /** A bezel in this paint round the round lamps' lens, inside the black ring. */
  lampRing?: string;
  /** The display's half width, and its lower and upper edge. */
  displayBox?: readonly [hw: number, y0: number, y1: number];
  /** The windscreen's surround, where not MASK. */
  mask?: readonly Pt[];
  /** The third lamp fills its strip over the brow. */
  tallCrest?: true;
  /** How far across the wiper lies, 1 to the right as the face is looked at: negative for one lying to the left. */
  wiper?: number;
  /** The front panel's upper edge beside the recess, under the buffers. */
  panelTop?: number;
  /** Paint seen through the windscreen, and paint on the face under the lamps and the recess: convex outlines [z, y], both halves alike. */
  behindScreen?: ReadonlyArray<readonly [mat: string, outline: readonly Pt[]]>;
  onFace?: ReadonlyArray<readonly [mat: string, outline: readonly Pt[]]>;
  /** The same on the cab's side, from FRONT_END back: outlines [d, y]. */
  onFlank?: ReadonlyArray<readonly [mat: string, outline: readonly Pt[]]>;
  /** The hoses' pieces are closed at their bends. */
  closedHoses?: true;
  /** Anything else on the skin: `lay` puts triangles seen from ahead [v, y] or from the side [d, y] on it. */
  marks?: (lay: Lay, e: number) => void;
}
/** Triangles laid on the skin: from ahead in [v, y] (s 1), from side s in [d, y]. */
export type Lay = (mat: string, view: View, tris: readonly Pt[], s: number, proud: number) => void;

/** The dark surround of the windscreen, from ahead [z, y]: its side edges lean outward; the glass in it. */
export const MASK: readonly Pt[] = [[0, 1.79], [1.05, 1.79], [1.077, 1.82], [1.187, 3.3], [1.165, 3.355], [0, 3.355]];
export const SCREEN: readonly Pt[] = [[0, 1.845], [1.0, 1.845], [1.03, 1.875], [1.122, 3.09], [1.1, 3.12], [0, 3.12]];
/** The cab's side window, from the side [d, y]: the surround and the glass. */
export const CAB_WINDOW: readonly Pt[] = [[0.62, 2.325], [1.407, 2.325], [1.407, 3.1], [1.06, 3.1], [1.0, 3.075], [0.61, 2.37]];
const CAB_GLASS: readonly Pt[] = [[0.7, 2.39], [1.345, 2.39], [1.345, 3.04], [1.05, 3.04], [1.02, 3.02]];
/** The round lamps and the small ones under them [z, y]. */
export const LAMP: Pt = [0.914, 1.608];
const SMALL: readonly [number, number, number, number] = [0.838, 0.99, 1.385, 1.495];
/** The front panel's outer edge. */
const PANEL_Z = 1.04;
const LIP_Y = 0.33;

const rect = (a: number, b: number, c: number, d: number): Pt[] => [[a, c], [b, c], [b, d], [a, d]];
/** A convex outline's triangles. */
export const fan = (p: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; };

/** The skin's paint besides the bands, the first field over the later ones. */
function fields(f: Rs1Front): Field[] {
  const front = (mat: string, ...p: ReadonlyArray<readonly Pt[]>): Field => ({ mat, parts: p.map((q) => convex("front", q)) });
  const side = (mat: string, ...p: ReadonlyArray<readonly Pt[]>): Field => ({ mat, parts: p.map((q) => convex("side", q)) });
  const y = f.recessFoot;
  return [
    front("lampTail", ellipse(LAMP, [0.03, 0.03], 8)),
    ...(f.lampRing ? [front("lampHead", ellipse(LAMP, [0.074, 0.074], 12)), front(f.lampRing, ellipse(LAMP, [0.095, 0.095], 12))] : [front("lampHead", ellipse(LAMP, [0.082, 0.082], 12))]),
    front("frameBlack", ellipse(LAMP, [0.108, 0.108], 12)),
    ...(f.lampBar ? [] : [front("lampSmall", rect(SMALL[0] + 0.018, SMALL[1] - 0.018, SMALL[2] + 0.018, SMALL[3] - 0.018)), front("frameBlack", rect(...SMALL))]),
    front(OPEN, [[0, y], [0.7, y], [0.7, 1.33], [0.665, 1.367], [0, 1.367]]),
    ...(f.behindScreen ?? []).map((q) => front(q[0], q[1])),
    front("screen", SCREEN),
    front("frameBlack", f.mask ?? MASK),
    side("cabGlass", CAB_GLASS),
    side("frameBlack", CAB_WINDOW),
    ...(f.onFace ?? []).map((q) => front(q[0], q[1])),
    ...(f.onFlank ?? []).map((q) => side(q[0], q[1])),
    front(f.lip, rect(0, PANEL_Z, 0.2, LIP_Y)),
    front(f.panel, rect(0, PANEL_Z, 0.2, f.panelTop ?? y)),
    side(f.skirtField, [[0.6, 0.38], [1.3, 0.34], [1.57, 0.42], [1.57, 0.69], [0.72, 0.665], [0.65, 0.54]]),
  ];
}

/** The net's heights: the shape's own and the paint's edges. */
function rows(f: Rs1Front): number[] {
  const ys = [0.23, 0.34, 0.5, BODY.Y, 1.19, 1.4, 1.8, 2.1, 2.4, 2.7, BODY.S, ...ROOF.map((p) => p[1]), BODY.C];
  for (const b of f.bands) for (const y of [b[0], b[1]]) if (y > 0.23 && y < BODY.C && ys.every((q) => Math.abs(q - y) > 0.012)) ys.push(y);
  return ys.sort((a, b) => a - b);
}
/** The paint of a band edge may lie on a shape's row a centimetre off. */
const bandAt = (f: Rs1Front, y: number): string => { for (const b of f.bands) if (y < b[1]) return b[2]; return f.bands[f.bands.length - 1]![2]; };

function skinNet(f: Rs1Front): Tri[] {
  const ys = rows(f);
  return net(STATIONS, ys.length, (t, r) => skin(t, ys[r]!), true, (_t, r) => bandAt(f, (ys[r]! + ys[r + 1]!) / 2), true);
}

/** Up to here back the skin takes the paint seen from ahead, from here back the paint seen from the side. */
const FRONT_END = 0.7;

// ---------------------------------------------------------------------------
// what stands on the skin and in the recess

function details(m: MeshBuilder, X: At, f: Rs1Front, on: Place): void {
  const e = Math.sign(X(0) - X(1));
  const lay: Lay = (mat, view, tris, s, proud) => {
    m.facets(mat, tris.map((p) => on(view, view === "front" ? [e * p[0], p[1]] : p, s, proud)), view === "front" ? [e, 0.3, 0] : [0, 0, s]);
  };
  m.scope("grille", () => {
    // left of the centre: a plate in the face's paint, two columns of slots
    for (let k = 0; k < 5; k++) for (const [a, b] of [[0.455, 0.64], [0.25, 0.435]] as const) lay("slot", "front", fan(rect(a, b, 1.495 + k * 0.029, 1.512 + k * 0.029)), 1, 0.006);
    for (const [a, b, c, d] of [[0.222, 0.668, 1.472, 1.478], [0.222, 0.668, 1.652, 1.658], [0.222, 0.228, 1.478, 1.652], [0.662, 0.668, 1.478, 1.652]] as const) lay("line", "front", fan(rect(a, b, c, d)), 1, 0.005);
  });
  if (f.numberAt) m.scope("number", () => { const [v, y, h] = f.numberAt!; lay(f.ink, "front", strokeText(f.number, 0, 0, h, h * 0.47, h * 0.15, false, h * 0.155).map((t): Pt => [v - t[0], y + t[1]]), 1, 0.006); });
  else m.scope("number", () => lay(f.ink, "front", strokeText(f.number, 0, 0, 0.1, 0.047, 0.0145, false, 0.017).map((t): Pt => [0.735 - t[0], 1.675 + t[1]]), 1, 0.006));
  if (f.headDisplay) m.scope("display", () => {
    const [hw, y0, y1] = f.displayBox ?? [0.78, 3.185, 3.31];
    lay("display", "front", [...fan(rect(0.4, hw, y0, y1)), ...fan(rect(0, 0.4, y0, y1)), ...fan(rect(-0.4, 0, y0, y1)), ...fan(rect(-hw, -0.4, y0, y1))], 1, f.displayBox ? 0.01 : 0.006);
    // the dark strip with the third lamp over the brow
    lay("lampStrip", "front", [3.36, 3.45, 3.54, 3.6].flatMap((y, i, a) => (i + 1 < a.length ? fan([[0.13 - i * 0.004, y], [-0.13 + i * 0.004, y], [-0.126 + i * 0.004, a[i + 1]!], [0.126 - i * 0.004, a[i + 1]!]]) : [])), 1, 0.006);
    if (f.tallCrest) lay("lampSmall", "front", [3.385, 3.45, 3.54, 3.585].flatMap((y, i, a) => (i + 1 < a.length ? fan(rect(-0.085, 0.085, y, a[i + 1]!)) : [])), 1, 0.011);
    else lay("lampSmall", "front", fan(rect(-0.07, 0.07, 3.38, 3.44)), 1, 0.01);
  });
  else m.scope("third lamp", () => {
    lay("lampStrip", "front", fan(rect(-0.09, 0.09, 3.155, 3.325)), 1, 0.005);
    lay("lampSmall", "front", fan(ellipse([0, 3.24], [0.052, 0.062], 10)), 1, 0.009);
    // the destination's red dots behind the foot of the glass
    for (let i = 0; i < 6; i++) lay("displayBox", "front", fan(rect(-0.6 + i * 0.2, -0.4 + i * 0.2, 1.885, 2.07)), 1, 0.012);
    for (const [a, b] of [[0.33, 0.43], [0.0, 0.1], [-0.11, -0.01], [-0.22, -0.12]] as const) lay("displayLit", "front", fan(rect(a, b, 1.95, 1.985)), 1, 0.017);
  });
  m.scope("wiper", () => {
    const k = f.wiper ?? 1, p = (v: number, y: number, o: number): Vec3 => on("front", [e * v * k, y], 1, o);
    m.rod("rubber", p(0.012, 1.666, 0), p(0.012, 1.666, 0.05), 0.026, 8);
    m.rod("rubber", p(0.012, 1.666, 0.045), p(-0.5, 2.2, 0.055), 0.013, 6);
    m.rod("rubber", p(0.012, 1.7, 0.03), p(-0.47, 2.2, 0.035), 0.008, 4);
    m.rod("rubber", p(-0.3, 2.0, 0.02), p(-0.6, 2.33, 0.025), 0.013, 5);
    m.rod("rubber", p(-0.6, 2.33, 0.025), p(-0.86, 2.66, 0.02), 0.013, 5);
  });
  m.scope("signs", () => {
    // the arrows to the jacking points beside the recess
    for (const s of [1, -1]) lay(f.print, "front", [...fan(rect(s * 0.86 - 0.045, s * 0.86 + 0.045, 1.3, 1.312)), ...fan([[s * 0.86 + 0.045, 1.312], [s * 0.86 + 0.03, 1.312], [s * 0.86 + 0.05, 1.265], [s * 0.86 + 0.065, 1.265]])], 1, 0.006);
    for (const s of [1, -1]) {
      // the cab door's handle in its recess, the class and the data grid
      lay("slot", "side", fan(rect(1.42, 1.465, 1.47, 1.58)), s, 0.005);
      lay("handle", "side", fan(rect(1.43, 1.45, 1.485, 1.565)), s, 0.009);
    }
  });
  m.scope("mirrors", () => {
    // folded back beside the window on a bent arm from its lower front corner
    for (const s of [1, -1]) {
      const y0 = 2.56, z = BODY.W + 0.068;
      m.rod("rubber", [X(0.8), 2.4, s * (BODY.W - 0.03)], [X(0.93), 2.6, s * z], 0.012, 5);
      m.rod("rubber", [X(0.93), 2.6, s * z], [X(1.03), 2.72, s * z], 0.012, 5);
      block(m, "frameBlack", Math.min(X(1.02), X(1.2)), Math.max(X(1.02), X(1.2)), y0, y0 + 0.38, ...side(s, BODY.W + 0.04, BODY.W + 0.095));
      block(m, "handle", Math.min(X(1.2), X(1.206)), Math.max(X(1.2), X(1.206)), y0 + 0.03, y0 + 0.35, ...side(s, BODY.W + 0.046, BODY.W + 0.089));
    }
  });
  f.marks?.(lay, e);
}

/** The buffers in their housings, the recess with the hook and the hoses, the cable, the panel's box, the skirt's inside. */
function foot(m: MeshBuilder, X: At, f: Rs1Front): void {
  const e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, v0: number, v1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(e * v0, e * v1), Math.max(e * v0, e * v1));
  const p = (d: number, y: number, v: number): Vec3 => [X(d), y, e * v];
  /** A bent pipe. */
  const pipe = (mat: string, r: number, q: readonly Vec3[]): void => { for (let i = 0; i + 1 < q.length; i++) m.rod(mat, q[i]!, q[i + 1]!, r, 4, f.closedHoses === true); };
  /** A bolt's head on a plate looking ahead. */
  const bolt = (d: number, y: number, v: number): void => m.facets("handle", fan(rect(v - 0.011, v + 0.011, y - 0.011, y + 0.011)).map((q) => p(d, q[1], q[0])), [e, 0, 0]);
  m.scope("buffers", () => {
    for (const s of [1, -1]) {
      const c = s * 0.875;
      // the housing out of the face with its upper side, the ram, the bowed plate 0.65 by 0.36 m
      cube(f.housing, -0.3, 0.42, 0.885, 1.205, c - 0.275, c + 0.275);
      cube(f.housingTop, -0.3, 0.3, 1.205, 1.222, c - 0.262, c + 0.262);
      cube("bufferDark", -0.45, -0.3, 0.91, 1.19, c - 0.2, c + 0.2);
      const half: readonly Pt[] = [[0.27, -0.178], [0.315, -0.12], [0.327, 0], [0.315, 0.12], [0.27, 0.178]];
      const ring = [...half, ...half.map((_, i): Pt => { const q = half[half.length - 1 - i]!; return [-q[0], q[1]]; })].map((q): [number, number] => [c + q[0], 1.054 + q[1]]);
      m.sweep("bufferPlate", "x", ring, Math.min(X(-REACH), X(-0.45)), ring, Math.max(X(-REACH), X(-0.45)));
      // the shunter's handle under it
      pipe("handle", 0.011, [p(-0.02, 0.9, c - 0.17), p(-0.12, 0.835, c - 0.17), p(-0.12, 0.835, c + 0.17), p(-0.02, 0.9, c + 0.17)]);
    }
  });
  m.scope("recess", () => {
    const back = 0.5, z = 0.7, y0 = f.recessFoot;
    cube("recess", back, back + 0.04, y0 - 0.03, 1.4, -z - 0.03, z + 0.03);
    // its lining from the skin's edge back: floor, roof and cheeks
    const zs = [-z, -0.35, 0, 0.35, z], quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("recess", [a, b, c, a, c, d].map((q): Vec3 => [X(q[0]), q[1], q[2]]), n);
    for (let i = 0; i + 1 < zs.length; i++) for (const [y, up] of [[y0, 1], [1.367, -1]] as const) quad([faceAt(zs[i]!, y), y, zs[i]!], [faceAt(zs[i + 1]!, y), y, zs[i + 1]!], [back, y, zs[i + 1]!], [back, y, zs[i]!], [0, up, 0]);
    for (const s of [1, -1]) quad([faceAt(z, y0), y0, s * z], [back, y0, s * z], [back, 1.367, s * z], [faceAt(z, 1.367), 1.367, s * z], [0, 0, -s]);
    if (f.beam) {
      // the draw beam filling the recess to the buffers' height, its bolts
      cube(f.beam, 0.0, 0.3, y0, 1.225, -0.57, 0.57);
      for (const v of [-0.5, 0.28, 0.5]) for (const y of [0.86, 1.17]) bolt(-0.005, y, v);
    } else cube("recess", 0.16, 0.3, y0, 1.12, -0.57, 0.57);
    // the sockets hanging in its upper corners
    for (const s of [1, -1]) { cube("bufferDark", 0.02, 0.14, 1.235, 1.35, s * 0.57, s * 0.68); m.rod("handle", p(0.02, 1.29, s * 0.625), p(0.0, 1.29, s * 0.625), 0.03, 8); }
    if (f.lampBar) {
      cube(f.lampBar, -0.01, 0.1, 1.215, 1.352, -0.53, 0.53);
      for (const s of [1, -1]) cube("lampTail", -0.016, 0.0, 1.235, 1.332, s * 0.39, s * 0.5);
    }
  });
  m.scope("coupling", () => {
    cube("coupler", -0.03, 0.12, 0.96, 1.09, -0.16, 0.16);
    // the hook, the shackle and the screw hanging from it, hung up on the panel
    pipe("couplerSteel", 0.034, [p(0.0, 1.03, 0.0), p(-0.13, 1.03, 0.0), p(-0.18, 1.09, 0.0), p(-0.15, 1.14, 0.0)]);
    m.rod("couplerSteel", p(-0.13, 1.05, -0.06), p(-0.13, 1.05, 0.06), 0.045, 8);
    for (const s of [1, -1]) pipe("couplerSteel", 0.017, [p(-0.13, 1.05, s * 0.055), p(-0.15, 0.7, s * 0.075), p(-0.14, 0.66, s * 0.075)]);
    m.rod("couplerSteel", p(-0.14, 0.66, -0.1), p(-0.14, 0.66, 0.1), 0.03, 8);
    m.rod("couplerSteel", p(-0.14, 0.66, 0), p(-0.12, 0.42, 0), 0.026, 6);
    for (const s of [1, -1]) pipe("couplerSteel", 0.015, [p(-0.13, 0.6, s * 0.03), p(-0.12, 0.38, s * 0.07), p(-0.1, 0.36, 0)]);
    cube("coupler", -0.095, -0.05, 0.34, 0.5, -0.09, 0.09);
  });
  m.scope("hoses", () => {
    // the air pipes' cocks right of the hook, their hoses down to the holders on the panel; the pair on the left
    for (const [k, mat, v] of [[0, "cockRed", -0.33], [1, "cockYellow", -0.5]] as const) {
      cube(mat, -0.05, -0.02, 1.05, 1.17, v - 0.014, v + 0.014);
      m.rod("couplerSteel", p(0.05, 1.03, v), p(-0.1, 1.0, v - 0.05), 0.032, 8);
      pipe("hose", 0.024, [p(-0.1, 1.0, v - 0.05), p(-0.2, 0.85, v - 0.13), p(-0.23, 0.68, v - 0.2), p(-0.19, 0.53, v - 0.2), p(-0.1, 0.44, v - 0.17 + k * 0.02)]);
      m.rod(mat, p(-0.1, 0.44, v - 0.17), p(-0.09, 0.39, v - 0.14), 0.026, 5);
      const w = 0.42 + k * 0.13;
      pipe("hose", 0.024, [p(-0.02, 0.84, w - 0.02), p(-0.13, 0.76, w - 0.05), p(-0.2, 0.6, w - 0.1), p(-0.16, 0.48, w - 0.06), p(-0.1, 0.42, w)]);
      m.rod(mat, p(-0.1, 0.42, w), p(-0.09, 0.37, w + 0.02), 0.026, 5);
    }
    // the control cable from its box beside the left buffer round to its rest under it
    cube("coupler", 0.12, 0.3, 1.0, 1.15, 1.1, 1.28);
    cube("bufferDark", 0.02, 0.14, 1.02, 1.12, 1.13, 1.25);
    pipe("hose", 0.027, [p(0.08, 1.03, 1.19), p(0.04, 0.86, 1.2), p(-0.04, 0.68, 1.14), p(-0.11, 0.5, 1.02), p(-0.14, 0.4, 0.9), p(-0.14, 0.4, 0.8), p(-0.12, 0.5, 0.76), p(-0.08, 0.68, 0.8)]);
    cube("bufferDark", -0.08, 0.04, 0.66, 0.76, 0.76, 0.92);
    cube("bufferDark", 0.02, 0.16, 0.74, 0.84, -1.12, -0.95);
  });
  m.scope("panel box", () => {
    // the shallow plate bolted on the panel between the hoses' rests, and its label
    if (f.beam) {
      const ring = (v: number, y0: number, y1: number): Array<[number, number]> => [[-v, y0], [v, y0], [v - 0.08, y1], [-v + 0.08, y1]];
      m.sweep(f.panel, "x", ring(0.77, 0.345, 0.775), Math.min(X(-0.07), X(0.1)), ring(0.77, 0.345, 0.775), Math.max(X(-0.07), X(0.1)));
      for (const v of [-0.6, -0.2, 0.2, 0.62]) for (const y of [0.38, 0.74]) bolt(-0.075, y, v);
    } else for (const s of [1, -1]) cube("bufferDark", -0.075, 0.0, 0.38, 0.52, s * 0.3, s * 0.58);
    cube("label", -0.082, -0.05, 0.505, 0.555, 0.17, 0.4);
  });
  m.scope("skirt inside", () => {
    // the skirt's underside, and its back behind the slanted field: no daylight under the cab
    const y = 0.23, c: Vec3 = [X(1.0), y, 0], t: Vec3[] = [];
    for (const s of [1, -1]) for (let i = 0; i + 1 < STATIONS.length; i++) {
      const a = skin(STATIONS[i]!, y), b = skin(STATIONS[i + 1]!, y);
      t.push(c, [X(a[0]), y, s * a[2]], [X(b[0]), y, s * b[2]]);
    }
    t.push(c, [X(JOIN), y, 1.15], [X(JOIN), y, -1.15]);
    m.facets("under", t, [0, -1, 0]);
    const ring: Array<[number, number]> = [];
    for (const q of [[0.25, 1.13], [0.34, 1.225], [0.5, 1.34], [0.74, 1.42]] as const) ring.push([q[1], q[0]]);
    for (const q of [[0.74, 1.42], [0.5, 1.34], [0.34, 1.225], [0.25, 1.13]] as const) ring.push([-q[1], q[0]]);
    m.sweep("under", "x", ring, Math.min(X(JOIN - 0.03), X(JOIN + 0.02)), ring, Math.max(X(JOIN - 0.03), X(JOIN + 0.02)));
  });
}

/** The cab end from its tip to the seam, X the place of d. */
export function drawRs1Nose(m: MeshBuilder, X: At, f: Rs1Front): void {
  m.scope("nose", () => {
    const tris = skinNet(f);
    m.scope("skin", () => paintNet(m, X, tris, fields(f), FRONT_END));
    foot(m, X, f);
    details(m, X, f, placer(X, tris));
  });
}
