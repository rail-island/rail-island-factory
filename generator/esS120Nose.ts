// The nose of the Renfe S-120 (CAF / Alstom), from its tip to the seam behind the crew's door: the
// bulging round cover over the coupler with its lid, the panel with the two headlight housings on it,
// the raked windscreen, the grey hood that comes down from the roof on both sides of the screen, the
// dark skirt sweeping up behind the cover. See docs/models/spain-trains.md.
//
// Measured with cameras fitted together to eight photographs (assets/renfe-s120/SOURCES.md): 061 at
// Burgos (two views), a 120 at San Sebastian and at Bembibre, 120 564 at Valencia, 121s at Roda de Bara
// and side-on, a 120 on the Bidasoa; 40 points and their mirror images, mostly within 3 px of 1280 px
// pictures, scaled to the 2.92 m body, the 1.668 m gauge and the 27.35 m end car. Then the paint's
// edges, cast from the photographs onto this surface (the views agree within 1 - 3 cm).
// d metres run back from the tip, y up from the rail, z out from the centre line:
//   cover: tip y 0.8, edge d 0.33 y 1.74 z 0, d 0.35 y 1.65 z 0.98, widest d 0.46 y 1.2 z 1.14, d 0.44 y 0.6 z 0.87
//   lid: top y 1.52, sides z 0.78, its parting y 0.97 at the side, 0.88 in the middle, foot y 0.6
//   headlight housing d 0.43 - 0.62, y 1.83 - 2.05, z 0.42 - 0.83, its lamp y 1.93 z 0.6
//   windscreen's foot d 0.78 y 2.13 z 0.92, head d 1.83 y 3.15 z 0.96; lamp strip y 3.36 - 3.66, z 0.94 - 0.87
//   grey hood's edge d 1.32 y 2.63, d 1.83 y 3.1, d 2.28 y 3.38, d 3.15 y 3.55, the roof's seam y 3.58 z 1.23
//   groove d 0.78 y 2.13 to d 1.5 y 1.82, down d 1.54 to y 0.95; dark skirt d 1.54 y 0.95 to d 0.92 y 0.46
//   side window d 1.36 y 1.98 to d 2.12 y 2.75; crew door's frame d 2.32 - 3.14, y 3.08; seam d 3.52
//
// The skin is one mesh; the paint is a list of convex fields, each seen from the side [d, y] or from
// ahead [z, y], cut into the skin's own triangles, so no paint lies on paint.

import type { MeshBuilder } from "./meshBuilder.ts";
import { facetMisses } from "./facetMiss.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerp, type Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { RENFE_WIDTH, renfeLetters } from "./esRenfeMark.ts";
import { areaOf, convex, cross, joined, line, type Part, seen, seenArea, size, smooth, split, star, sub, type View } from "./esS130Nose.ts";

type At = (d: number) => number;

/** The body's section behind the nose: half width, widest height, shoulder, crown under the roof's covers, the sides' lower edge and the skirts' foot. */
export const BODY = { W: 1.46, Y: 1.0, S: 3.25, C: 3.8, lean: 0.95, A: 0.95, B: 0.45, roofPower: 2.65, arc: 6 } as const;
/** Where the nose ends: just behind the seam after the crew's door. */
export const JOIN = 3.55;
/** The hood's crown there: the roof's covers carry it on. */
export const HOOD = 4.02;
/** The grey roof's edge. */
export const ROOF_Y = 3.58;
/** The sides' half widths at the skirts' foot and at the lower edge, over W (the kit body's `tiltSection`). */
export const SKIRT_W = { wl: 0.93, wa: 0.99 } as const;
/** The window band and the two stripes along the train. */
export const BAND = [1.975, 2.755] as const;
export const STRIPES = { lower: [1.035, 1.165], upper: [1.265, 1.325] } as const;

// ---------------------------------------------------------------------------
// the surface: d behind the tip, u round the section - 0 the crown, 1 the shoulder, 2 the widest
// height, 3 the lower edge, 4 the centre line below

const TOP = smooth([[0.3, 1.74], [0.36, 1.765], [0.44, 1.85], [0.6, 2.09], [0.764, 2.225], [1.085, 2.55], [1.45, 2.88], [1.8, 3.2], [2.017, 3.425], [2.336, 3.755], [2.6, 3.89], [2.9, 3.965], [3.2, 4.005], [JOIN, HOOD]]);
const HALF = smooth([[0.3, 1.09], [0.47, 1.147], [0.6, 1.19], [0.85, 1.255], [1.1, 1.325], [1.36, 1.38], [1.55, 1.395], [2.15, 1.435], [2.7, 1.455], [JOIN, BODY.W]]);
const SHOULDER = smooth([[0.3, 1.2], [0.47, 1.2], [0.764, 1.5], [1.1, 1.68], [1.55, 1.92], [2.15, 2.5], [2.6, 2.8], [3, 3.05], [JOIN, BODY.S]]);
const LEAN = smooth([[0.3, 1], [1.2, 1], [1.55, 0.985], [2.15, 0.952], [2.5, 0.945], [JOIN, BODY.lean]]);
const WAIST = smooth([[0.3, 1.2], [0.5, 1.2], [1.0, 1.45], [1.55, 1.65], [2.2, 1.5], [JOIN, BODY.Y]]);
/** The top's superellipse: the face flat with tight corners, the roof round. */
const ROUND = smooth([[0.3, 4.4], [0.47, 4], [0.764, 3.3], [1.1, 3.0], [1.45, 3.4], [1.8, 3.8], [2.05, 3.7], [2.336, 3.3], [2.8, 2.4], [JOIN, 2]]);
/** The lower edge: the skirt's foot, its slanted rear edge ahead of the leading wheels, the edge over the bogie. */
const SLANT: Pt = [2.9, 3.25];
const FOOT_Z = smooth([[0.3, 0.7], [0.5, 0.8], [0.92, 0.95], [1.5, 1.12], [2.2, 1.24], [SLANT[0], 1.3], [SLANT[1], 1.4], [JOIN, BODY.W * SKIRT_W.wa]]);
const footY = (d: number): number => lerp([[0.3, 0.5], [0.5, 0.5], [0.92, BODY.B], [SLANT[0], BODY.B], [SLANT[1], BODY.A], [JOIN, BODY.A]], d);

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), yr = SHOULDER(d);
  if (u <= 1) {
    // even steps round the superellipse
    const a = (u * Math.PI) / 2, q = 2 / ROUND(d);
    return [yr + (TOP(d) - yr) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.max(0, Math.sin(a)) ** q];
  }
  const y = Math.min(WAIST(d), yr);
  if (u <= 2) return [yr + (y - yr) * (u - 1), w * (lean + (1 - lean) * (u - 1))];
  const f = footY(d), fz = FOOT_Z(d);
  if (u <= 3) { const a = ((u - 2) * Math.PI) / 2; return [y - (y - f) * Math.max(0, Math.sin(a)) ** 1.25, fz + (w - fz) * Math.max(0, Math.cos(a)) ** 1.25]; }
  return [f - 0.05 * Math.sin(((u - 3) * Math.PI) / 2), fz * (4 - u)];
}
/** The cover's edge, d by u: nearly in one plane, its top a little ahead of its widest place. */
const FIRST = 0.34;
const EDGE = smooth([[0, 0.335], [0.5, 0.35], [0.74, 0.384], [0.87, 0.415], [1, 0.474], [2, 0.474], [2.5, 0.49], [3, 0.44], [4, 0.33]]);
/** The skin behind the cover: the rows start on its edge and stand upright from 0.94 m back. */
export function nosePoint(u: number, d: number): Vec3 {
  const at = d + (EDGE(u) - FIRST) * Math.max(0, 1 - (d - FIRST) / 0.6), [y, z] = section(u, at);
  return [at, y, z];
}
/** The cover's middle, d by height, and how it falls back toward its edge. */
const FRONT = smooth([[0.42, 0.33], [0.47, 0.18], [0.55, 0.07], [0.65, 0.025], [0.8, 0], [0.95, 0.008], [1.14, 0.04], [1.37, 0.14], [1.5, 0.21], [1.65, 0.29], [1.75, 0.335]]);
const BOW = 2.4;

/** The columns (the roof's steps from the shoulder up are even), the rows, the cover's rings (the outermost the dark groove round it). */
const COLUMNS: readonly number[] = [0, 0.2, 0.36, 0.5, 0.62, 0.74, 0.87, 1, 1.35, 1.7, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.35, 3.7, 4];
const ROWS: readonly number[] = [FIRST, 0.44, 0.6, 0.76, 0.95, 1.2, 1.55, 1.8, 2.02, 2.34, 2.6, SLANT[0], SLANT[1], JOIN];
const RINGS: readonly number[] = [1, 0.986, 0.93, 0.84, 0.68, 0.48, 0.25, 0];
type Tri = readonly [Vec3, Vec3, Vec3];

/** The skin's own triangles behind the cover on the +Z half: open below. */
export function bodySkin(): Tri[] {
  const out: Tri[] = [];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j + 1 < COLUMNS.length; j++) {
    if (COLUMNS[j]! >= 3) continue;
    const a = nosePoint(COLUMNS[j]!, ROWS[i]!), b = nosePoint(COLUMNS[j + 1]!, ROWS[i]!), c = nosePoint(COLUMNS[j + 1]!, ROWS[i + 1]!), e = nosePoint(COLUMNS[j]!, ROWS[i + 1]!);
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  return out;
}
/** The cover's triangles on the +Z half, rings between its edge and its middle line; from ring k0 to ring k1. */
export function coverSkin(k0 = 0, k1 = RINGS.length - 1): Tri[] {
  const rim = COLUMNS.map((u) => nosePoint(u, FIRST));
  /** The edge at a height: its d and half width. */
  const edge = (y: number): Pt => {
    for (let i = 0; i + 1 < rim.length; i++) {
      const p = rim[i]!, q = rim[i + 1]!;
      if (y <= p[1] + 1e-9 && y >= q[1] - 1e-9 && p[1] - q[1] > 1e-9) { const k = (p[1] - y) / (p[1] - q[1]); return [p[0] + (q[0] - p[0]) * k, p[2] + (q[2] - p[2]) * k]; }
    }
    return [FIRST, 0.01];
  };
  const at = (i: number, r: number): Vec3 => {
    const p = rim[i]!;
    if (r === 1) return p;
    const cy = 0.62 + ((p[1] - 0.45) / 1.29) * 0.96, y = cy + (p[1] - cy) * r, z = p[2] * r, e = edge(y), f = FRONT(y);
    return [f + (e[0] - f) * Math.min(1, z / Math.max(1e-6, e[1])) ** BOW, y, z];
  };
  const out: Tri[] = [];
  for (let i = 0; i + 1 < COLUMNS.length; i++) for (let k = k0; k < k1; k++) {
    const a = at(i, RINGS[k]!), b = at(i + 1, RINGS[k]!), c = at(i + 1, RINGS[k + 1]!), e = at(i, RINGS[k + 1]!);
    if (size([a, b, c]) > 1e-7) out.push([a, b, c]);
    if (size([a, c, e]) > 1e-7) out.push([a, c, e]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// the paint's outlines

export interface Field { mat: string; parts: Part[] }

/** The headlight panel under the windscreen [z, y] (the half): its rounded lower corners, its upper edge dipping round the wiper. */
export const PANEL: readonly Pt[] = [[0, 1.775], [0.5, 1.78], [0.66, 1.795], [0.75, 1.82], [0.82, 1.86], [0.87, 1.92], [0.91, 2.02], [0.922, 2.115], [0.72, 2.13], [0.3, 2.145], [0.2, 2.14], [0.12, 2.06], [0, 2.045]];
/** A headlight housing, and its black rim. */
export const HOUSING: readonly Pt[] = [[0.43, 1.835], [0.68, 1.84], [0.76, 1.875], [0.81, 1.935], [0.828, 2.03], [0.42, 2.052]];
/** The windscreen in its black border, the glass inside it. */
export const SCREEN: readonly Pt[] = [[0, 2.02], [0.5, 2.02], [0.92, 2.13], [0.945, 2.6], [0.962, 3.153], [0, 3.165]];
const GLASS: readonly Pt[] = [[0, 2.25], [0.79, 2.25], [0.815, 2.6], [0.835, 3.06], [0, 3.07]];
/** The black strip over it with the clear pane of the two lamps. */
export const STRIP: readonly Pt[] = [[0, 3.365], [0.9, 3.355], [0.935, 3.38], [0.872, 3.662], [0, 3.67]];
const LAMP_PANE: readonly Pt[] = [[0, 3.375], [0.31, 3.375], [0.255, 3.655], [0, 3.66]];
/** The grey hood's edge from the screen's foot up its side and over the crew's door to the roof's seam [d, y]. */
export const HOOD_EDGE: readonly Pt[] = [[0.775, 2.13], [1.05, 2.385], [1.32, 2.635], [1.58, 2.875], [1.83, 3.1], [2.05, 3.25], [2.28, 3.38], [2.5, 3.455], [2.75, 3.505], [3.15, 3.555], [JOIN, ROOF_Y]];
/** The groove from the screen's foot along the flank and down to the skirt. */
export const GROOVE: readonly Pt[] = [[0.775, 2.133], [0.84, 2.12], [0.92, 2.085], [1.06, 2.02], [1.22, 1.95], [1.4, 1.87], [1.49, 1.825], [1.53, 1.78], [1.54, 1.7], [1.54, 1.3], [1.545, 0.95]];
/** The dark skirt's edge sweeping up behind the cover. */
export const SWEEP: readonly Pt[] = [[0.92, 0.45], [1.05, 0.53], [1.2, 0.66], [1.36, 0.81], [1.47, 0.905], [1.545, BODY.A], [JOIN, BODY.A]];
/** The cab's side window, its raked front edge; the pane in it. */
export const CAB_WINDOW: readonly Pt[] = [[1.36, BAND[0]], [2.12, BAND[1]]];
const CAB_PANE: readonly Pt[] = [[1.43, BAND[0] + 0.03], [2.12, BAND[1] - 0.04], [2.17, BAND[1] - 0.04], [2.14, BAND[0] + 0.03]];
/** The crew's door: its frame, the leaf, the window in the band. */
export const CREW_DOOR = { frame: [2.32, 3.14, 3.08], leaf: [2.41, 3.05, 1.1, 3.0], window: [2.54, 2.87, 2.1, 2.65] } as const;
/** The coupler lid's outline [z, y] (the half) and its parting. */
export const LID: readonly Pt[] = [[0, 1.525], [0.55, 1.52], [0.66, 1.495], [0.73, 1.44], [0.765, 1.36], [0.778, 1.2], [0.78, 0.97], [0.795, 0.86], [0.81, 0.75], [0.795, 0.68], [0.74, 0.645], [0.6, 0.62], [0.35, 0.6], [0, 0.595]];
const PARTING: readonly Pt[] = [[0, 0.88], [0.22, 0.885], [0.42, 0.91], [0.62, 0.94], [0.78, 0.97]];
/** The stripes [d, foot, top], falling and narrowing toward the cover's edge. */
type Run = readonly [number, number, number];
const UPPER: readonly Run[] = [[0.4, 1.16, 1.205], [0.66, 1.163, 1.21], [0.9, 1.185, 1.235], [1.1, 1.22, 1.28], [1.27, 1.25, 1.313], [1.5, STRIPES.upper[0], STRIPES.upper[1]], [JOIN, STRIPES.upper[0], STRIPES.upper[1]]];
const LOWER: readonly Run[] = [[0.4, 1.035, 1.11], [0.66, 1.033, 1.115], [0.93, 1.03, 1.135], [1.16, 1.03, 1.16], [1.5, STRIPES.lower[0], STRIPES.lower[1]], [JOIN, STRIPES.lower[0], STRIPES.lower[1]]];
/** The class 121's stripes run on over the cover, seen from ahead [z, foot, top]. */
const UPPER_COVER: readonly Run[] = [[0, 1.085, 1.125], [0.4, 1.09, 1.13], [0.78, 1.115, 1.155], [1.16, 1.16, 1.205]];
const LOWER_COVER: readonly Run[] = [[0, 0.93, 1.03], [0.4, 0.945, 1.04], [0.78, 0.985, 1.07], [1.16, 1.035, 1.11]];

/** Everything over (or under) a line that runs back. */
const beyond = (p: readonly Pt[], limit: number): Part[] => p.slice(1).map((b, i) => { const a = p[i]!; return convex("side", [a, b, [b[0], limit], [a[0], limit]]); });
const strip = (view: View, t: readonly Run[]): Part[] => t.slice(1).map((b, i) => { const a = t[i]!; return convex(view, [[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]]); });
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
/** A rectangle with rounded corners at its head, and at its foot with `foot`. */
const rounded = (d0: number, d1: number, y0: number, y1: number, r: number, foot = r): Pt[] => {
  const k = 0.3;
  return [[d0 + foot, y0], [d1 - foot, y0], [d1 - k * foot, y0 + k * foot], [d1, y0 + foot], [d1, y1 - r], [d1 - k * r, y1 - k * r], [d1 - r, y1], [d0 + r, y1], [d0 + k * r, y1 - k * r], [d0, y1 - r], [d0, y0 + foot], [d0 + k * foot, y0 + k * foot]];
};

/** The paint behind the cover, the first field over the later ones; `top` the upper stripe's paint. */
function bodyFields(top: string): Field[] {
  const [f0, f1, fy] = CREW_DOOR.frame, [l0, l1, ly0, ly1] = CREW_DOOR.leaf, [w0, w1, wy0, wy1] = CREW_DOOR.window;
  return [
    { mat: "lampPane", parts: star("front", LAMP_PANE, [0.12, 3.5]) },
    { mat: "cabMask", parts: star("front", STRIP, [0.4, 3.5]) },
    { mat: "lampLens", parts: star("front", HOUSING) },
    { mat: "cabMask", parts: line("front", HOUSING, 0.03, true) },
    { mat: "panel", parts: star("front", PANEL, [0.3, 1.95]) },
    { mat: "cabGlass", parts: star("front", GLASS, [0.3, 2.6]) },
    { mat: "cabMask", parts: star("front", SCREEN, [0.3, 2.6]) },
    { mat: "gap", parts: line("side", GROOVE, 0.024) },
    { mat: "hoodG", parts: beyond(HOOD_EDGE, 9) },
    { mat: "cabGlass", parts: [convex("side", CAB_PANE), convex("side", rect(w0, w1, wy0, wy1))] },
    { mat: "bandLine", parts: line("side", rect(w0 - 0.012, w1 + 0.012, wy0 - 0.012, wy1 + 0.012), 0.02, true) },
    { mat: "gap", parts: line("side", rounded(l0, l1, ly0, ly1, 0.12), 0.02, true) },
    { mat: "gap", parts: [convex("side", rect(f0, f1, ly0 - 0.055, ly0 - 0.03))] },
    { mat: "seam", parts: line("side", [[f0, ly0 - 0.03], [f0, fy], [f1, fy], [f1, ly0 - 0.03]], 0.014) },
    { mat: "seam", parts: [convex("side", rect(3.513, 3.527, BODY.A, ROOF_Y))] },
    { mat: "black", parts: [convex("side", [CAB_WINDOW[0]!, CAB_WINDOW[1]!, [JOIN, BAND[1]], [JOIN, BAND[0]]])] },
    { mat: "gap", parts: [convex("side", rect(2.51, 2.59, 1.74, 1.86))] },
    { mat: top, parts: strip("side", UPPER) },
    { mat: "purple", parts: strip("side", LOWER) },
    // the hatch in the dark skirt, the skirt
    { mat: "skirtLine", parts: line("side", rect(1.7, 2.27, 0.6, 0.88), 0.012, true) },
    { mat: "skirtG", parts: beyond(SWEEP, 0) },
  ];
}
/** The cover's paint; with `over` the stripes run on over it. */
function coverFields(top: string, over: boolean): Field[] {
  return [
    { mat: "gap", parts: [convex("front", [[0, 0.79], [0.05, 0.79], [0.05, 0.9], [0, 0.9]])] },
    { mat: "gap", parts: line("front", PARTING, 0.02) },
    { mat: "coverSeam", parts: line("front", LID, 0.016) },
    ...(over ? [{ mat: top, parts: strip("front", UPPER_COVER) }, { mat: "purple", parts: strip("front", LOWER_COVER) }] : []),
  ];
}

// ---------------------------------------------------------------------------
// the skin

/** Triangles of the +Z half painted by fields over a base colour, and their mirror image; `mid` the d of a place inside, ahead or behind. */
export function painted(m: MeshBuilder, X: At, tris: readonly Tri[], list: readonly Field[], base: string): void {
  const fields = list.map((f) => ({
    mat: f.mat,
    parts: f.parts.map((p) => { const a = p.poly.map((q) => q[0]), b = p.poly.map((q) => q[1]); return { view: p.view, poly: p.poly, a0: Math.min(...a), a1: Math.max(...a), b0: Math.min(...b), b1: Math.max(...b) }; }),
  }));
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, poly: readonly Vec3[]): void => {
    const out = found.get(mat) ?? [];
    for (let k = 1; k + 1 < poly.length; k++) if (size([poly[0]!, poly[k]!, poly[k + 1]!]) > 4e-7) out.push(poly[0]!, poly[k]!, poly[k + 1]!);
    found.set(mat, out);
  };
  for (const t of tris) {
    const n0 = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(n0[0], n0[1], n0[2]), n: Vec3 = [n0[0] / l, n0[1] / l, n0[2] / l];
    let rest: Vec3[][] = [[t[0], t[1], t[2]]];
    for (const f of fields) {
      const near = f.parts.filter((p) => { const q = t.map((v) => seen(v, p.view)); return Math.min(q[0]![0], q[1]![0], q[2]![0]) < p.a1 && Math.max(q[0]![0], q[1]![0], q[2]![0]) > p.a0 && Math.min(q[0]![1], q[1]![1], q[2]![1]) < p.b1 && Math.max(q[0]![1], q[1]![1], q[2]![1]) > p.b0; });
      if (!near.length || !rest.length) continue;
      const next: Vec3[][] = [];
      for (const piece of rest) {
        const inside: Vec3[][] = [];
        let left: Vec3[][] = [piece];
        for (const { view, poly } of near) {
          const kept: Vec3[][] = [];
          for (const q of left) {
            let cut: Vec3[] = q;
            for (let k = 0; k < poly.length && cut.length > 2; k++) cut = split(cut, view, poly[k]!, poly[(k + 1) % poly.length]!)[0];
            if (cut.length < 3 || size(cut) < 1e-7 || seenArea(cut, view) < 1e-8) { kept.push(q); continue; }
            inside.push(cut);
            let g: Vec3[] = q;
            for (let k = 0; k < poly.length && g.length > 2; k++) {
              const [a1, r1] = split(g, view, poly[k]!, poly[(k + 1) % poly.length]!);
              if (r1.length > 2 && size(r1) > 1e-7) kept.push(r1);
              g = a1;
            }
          }
          left = kept;
        }
        if (!inside.length) { next.push(piece); continue; }
        const gone = inside.reduce((sum, q) => sum + size(q), 0);
        if (gone > size(piece) - 2e-6) put(f.mat, piece);
        else { for (const q of joined(inside, n)) put(f.mat, q); next.push(...joined(left, n)); }
      }
      rest = next;
    }
    for (const piece of rest) put(base, piece);
  }
  for (const [mat, out] of found) m.scope(mat, () => {
    for (const s of [1, -1]) for (let i = 0; i < out.length; i += 3) {
      const at = (k: number): Vec3 => { const p = out[i + k]!; return [X(p[0]), p[1], s * p[2]]; };
      const a = at(0), b = at(1), c = at(2), n = cross(sub(b, a), sub(c, a)), d = (out[i]![0] + out[i + 1]![0] + out[i + 2]![0]) / 3;
      const away: Vec3 = [(a[0] + b[0] + c[0]) / 3 - X(d + 0.6), (a[1] + b[1] + c[1]) / 3 - 1.3, (a[2] + b[2] + c[2]) / 3];
      m.facets(mat, [a, b, c], n[0] * away[0] + n[1] * away[1] + n[2] * away[2] < 0 ? [-n[0], -n[1], -n[2]] : n);
    }
  });
}

/** Places on the skin's flat facets: seen from the side at (d, y) on side s, or from ahead at (z, y), `proud` off them. */
export function placer(X: At, tris: readonly Tri[]): (view: "side" | "front", p: Pt, s: number, proud: number) => Vec3 {
  return (view, p, s, proud) => {
    const flip = view === "front" && p[0] < 0, q: Pt = flip ? [-p[0], p[1]] : p, on = flip ? -s : s, i = view === "side" ? 0 : 2;
    let best: Vec3 = [view === "side" ? q[0] : 0, q[1], view === "side" ? 0 : q[0]], n: Vec3 = [view === "side" ? 0 : -1, 0, view === "side" ? 1 : 0], top = -9;
    for (const [a, b, c] of tris) {
      if (facetMisses(q[0], q[1], a[i], a[1], b[i], b[1], c[i], c[1])) continue;
      const A = seen(a, view), B = seen(b, view), D = seen(c, view), all = areaOf([A, B, D]);
      if (Math.abs(all) < 1e-9) continue;
      const k1 = areaOf([A, q, D]) / all, k2 = areaOf([A, B, q]) / all, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      const at: Vec3 = [a[0] * k0 + b[0] * k1 + c[0] * k2, a[1] * k0 + b[1] * k1 + c[1] * k2, a[2] * k0 + b[2] * k1 + c[2] * k2], near = view === "side" ? at[2] : -at[0];
      if (near <= top) continue;
      top = near;
      best = at;
      const g = cross(sub(b, a), sub(c, a)), l = Math.hypot(g[0], g[1], g[2]) * ((view === "side" ? g[2] : -g[0]) < 0 ? -1 : 1);
      n = [g[0] / l, g[1] / l, g[2] / l];
    }
    return [X(best[0] + n[0] * proud), best[1] + n[1] * proud, on * (best[2] + n[2] * proud)];
  };
}

/** The leading bogie's bay behind the skirt's slanted edge: its ceiling, its front wall, the sides' inner faces and hems. */
function bay(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1)), top = BODY.A + 0.02, z = 1.3, x0 = X(SLANT[0]), xs = X(SLANT[1]), x1 = X(JOIN);
  m.scope("bogie bay", () => {
    m.facets("under", [[xs, top, z], [x1, top, z], [x1, top, -z], [xs, top, z], [x1, top, -z], [xs, top, -z]], [0, -1, 0]);
    m.facets("under", [[xs, top, z], [xs, top, -z], [x0, BODY.B, -z], [xs, top, z], [x0, BODY.B, -z], [x0, BODY.B, z]], [-e, 0, 0]);
    for (const s of [1, -1]) for (const [a, b] of [[SLANT[0], SLANT[1]], [SLANT[1], JOIN]] as const) {
      const p: Vec3 = [X(a), footY(a), s * FOOT_Z(a)], q: Vec3 = [X(b), footY(b), s * FOOT_Z(b)], hi = (y: number): number => (y > 0.9 ? top : y);
      m.facets("under", [p, q, [q[0], hi(q[1]), s * z], p, [q[0], hi(q[1]), s * z], [p[0], hi(p[1]), s * z]], [0, -1, 0]);
    }
  });
}

/** Under the skirt: the dark belly closing the skin from its foot, and the rounded grey plough hanging under the cover. */
function belly(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** A tray: its rim's and its floor's half outlines [d, y, z] from the middle in front round to the back. */
  const tray = (mat: string, rim: readonly Vec3[], floor: readonly Vec3[]): void => {
    const at = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
    for (let i = 0; i + 1 < rim.length; i++) {
      const p = rim[i]!, q = rim[i + 1]!, r = floor[i + 1]!, t = floor[i]!;
      for (const s of [1, -1]) m.facets(mat, [at(p, s), at(q, s), at(r, s), at(p, s), at(r, s), at(t, s)], [e * Math.abs(q[2] - p[2]), -0.1, s * Math.abs(q[0] - p[0])]);
      m.facets("under", i === 0 ? [at(t, 1), at(r, 1), at(r, -1)] : [at(t, 1), at(r, 1), at(r, -1), at(t, 1), at(r, -1), at(t, -1)], [0, -1, 0]);
    }
    const p = rim[rim.length - 1]!, q = floor[floor.length - 1]!;
    m.facets("under", [at(p, 1), at(p, -1), at(q, -1), at(p, 1), at(q, -1), at(q, 1)], [-e, 0, 0]);
  };
  const foot: Vec3[] = [];
  for (let j = COLUMNS.length - 1; COLUMNS[j]! >= 3; j--) foot.push(nosePoint(COLUMNS[j]!, FIRST));
  for (const d of ROWS) if (d > FIRST && d <= SLANT[0]) foot.push(nosePoint(3, d));
  foot[0] = [foot[0]![0], foot[0]![1], 0];
  m.scope("belly", () => tray("under", foot, foot.map((p, i): Vec3 => [p[0] + (i < 4 ? 0.09 : 0.02), 0.39, p[2] * 0.93])));
  const level = (p: readonly Pt[], y: number): Vec3[] => p.map((q): Vec3 => [q[0], y, q[1]]);
  m.scope("plough", () => tray("ploughG", level([[0.44, 0], [0.47, 0.33], [0.59, 0.65], [0.92, 0.87], [1.4, 1.01], [2.0, 1.1], [2.7, 1.15]], 0.392), level([[0.5, 0], [0.53, 0.3], [0.66, 0.57], [0.98, 0.76], [1.45, 0.89], [2.0, 0.95], [2.5, 0.97]], 0.16)));
}

/** What stands on the skin: the lamps' lights, the wiper, the coupler's lever, the name, the set's number, the steps. */
function details(m: MeshBuilder, X: At, look: NoseLook): void {
  const e = Math.sign(X(0) - X(1)), body = placer(X, bodySkin()), cover = placer(X, coverSkin());
  const disc = (mat: string, c: Pt, r: number, proud: number, n = 12): void => {
    const p = Array.from({ length: n }, (_, i): Vec3 => { const a = ((i + 0.5) / n) * 2 * Math.PI; return body("front", [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], 1, proud); }), tris: Vec3[] = [];
    for (let i = 1; i + 1 < n; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
    m.facets(mat, tris, [e, 0.6, 0]);
  };
  m.scope("headlights", () => {
    for (const s of [1, -1]) {
      disc("lampCore", [s * 0.645, 1.94], 0.082, 0.002, 14);
      disc("lampHead", [s * 0.645, 1.94], 0.062, 0.004);
      disc("lampCore", [s * 0.505, 1.945], 0.042, 0.002);
      disc("lampRed", [s * 0.505, 1.945], 0.03, 0.004, 10);
      // the two behind the pane in the strip
      disc("lampCore", [s * 0.092, 3.51], 0.085, 0.002, 14);
      disc("lampHead", [s * 0.092, 3.51], 0.064, 0.004);
    }
  });
  m.scope("wiper", () => {
    // one wiper: its spindle in the panel's dip, the double arm up to the viewer's left (+Z), the blade across its end
    const at = (z: number, y: number, h: number): Vec3 => body("front", [z, y], 1, h);
    m.rod("rubber", at(0.01, 2.075, -0.02), at(0.01, 2.075, 0.06), 0.045, 8);
    m.rod("rubber", at(0.0, 2.08, 0.05), at(0.44, 2.6, 0.055), 0.016, 5);
    m.rod("rubber", at(0.045, 2.075, 0.05), at(0.475, 2.575, 0.055), 0.016, 5);
    m.rod("rubber", at(0.46, 2.6, 0.055), at(0.585, 2.5, 0.03), 0.014, 5);
    m.rod("rubber", at(0.61, 2.2, 0.024), at(0.575, 2.82, 0.024), 0.02, 5);
  });
  m.scope("coupler lever", () => { m.rod("lever", [X(0.03), 0.86, 0], [X(-0.07), 0.735, 0], 0.017, 6); });
  /** Loose letters on the skin, seen from ahead or on side s. */
  const lay = (mat: string, tris: readonly Vec3[], n: Vec3): void => m.facets(mat, [...tris], n);
  m.scope("name", () => {
    // read from ahead: the viewer's left is +Z where the car looks along +X
    const k = 0.91 / RENFE_WIDTH;
    lay("logo", renfeLetters(0.24, 0.76).map(([u, v]) => cover("front", [e * (0.48 - u * k), look.nameY + v * k], 1, 0.006)), [e, 0.4, 0]);
    // the train's name on the lid's lower half, beside the lever
    if (look.word) lay("word", strokeText(look.word, 0.1, 0.715, 0.135, 0.062, 0.024, false, 0.014).map(([u, v]) => cover("front", [-e * u, v], 1, 0.006)), [e, 0.2, 0]);
  });
  m.scope("set number", () => {
    // on the flank just behind the groove: dark on the lower stripe, or on the white under it (the 121)
    for (const s of [1, -1]) {
      // the +Z side reads toward the front (+X)
      const back = s * e < 0, w = 0.06;
      lay("number", strokeText(look.set, 0, 0, look.setH, w, 0.03).map(([u, v]) => body("side", [back ? 1.62 + u : 1.77 - u, look.setY + v], s, 0.004)), [0, 0, s]);
    }
  });
  m.scope("crew steps", () => {
    for (const s of [1, -1]) for (const [d0, d1, y] of [[2.42, 2.84, 0.82], [2.36, 2.78, 0.5]] as const) {
      const z = section(2.5, (d0 + d1) / 2)[1];
      block(m, "steel", Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y, y + 0.03, ...side(s, z - 0.12, y > 0.7 ? 1.47 : 1.42));
    }
  });
  m.scope("side lamps", () => {
    // the small lens by the seam
    for (const s of [1, -1]) block(m, "gap", Math.min(X(3.3), X(3.335)), Math.max(X(3.3), X(3.335)), 1.52, 1.56, ...side(s, section(2, 3.3)[1] - 0.04, section(2, 3.3)[1] - 0.005));
  });
}

/** What the two liveries paint differently on the nose. */
export interface NoseLook { top: string; over: boolean; set: string; setY: number; setH: number; nameY: number; word: string }

/** The nose from its tip to the join behind the crew's door, X the place of d behind the tip. */
export function drawS120Nose(m: MeshBuilder, X: At, look: NoseLook): void {
  m.scope("nose", () => {
    m.scope("skin", () => painted(m, X, bodySkin(), bodyFields(look.top), "white"));
    m.scope("cover groove", () => painted(m, X, coverSkin(0, 1), [], "coverSeam"));
    m.scope("coupler cover", () => painted(m, X, coverSkin(1), coverFields(look.top, look.over), "white"));
    bay(m, X);
    belly(m, X);
    details(m, X, look);
  });
}
