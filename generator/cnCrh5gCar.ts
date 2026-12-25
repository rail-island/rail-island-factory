// The CRH5G's cars behind the nose (cnCrh5gNose.ts): the skirts under the ledge with their bogie bays
// and ribbed panels, the doors' heads on the roof's arc, the black lines and white cheeks round the
// joints, the lettering, and the roof: the faired air conditioning, the brake resistor, the pantograph
// car's tray. Places measured with the cameras fitted to photo-crh5g-5228 (the end car, and car 522803
// with the pantograph; assets/cr-crh5g/SOURCES.md, docs/models/china-units-3.md): body d runs from the
// coach body's front end, the end car's 6.3 m behind its tip.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { block } from "./vehicleParts.ts";
import { strokeText } from "./strokeFont.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { BODY, JOIN, SKIRT_COLS, SKIRT_END, skirtAt } from "./cnCrh5gNose.ts";

const cm = (v: number): number => Math.round(v * 1e4) / 1e4;
/** A place on the end car given behind its tip. */
const tip = (a: number, b: number): Pt => [cm(a - JOIN), cm(b - JOIN)];
export const MID_BODY = 25.0 - 0.5;
export const END_BODY = cm(27.6 - 0.25 - 0.07 - JOIN);

/** The doors: sill, the leaf's head at the shoulder, its kit window inside the tall pane (DOOR_OVAL); the leaf's top over the shoulder, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [1.25, 3.1, 2.3, 2.9];
const DOOR_TOP = 3.43;
export const END_DOOR: Pt = tip(8.26, 9.34);
export const MID_DOORS: readonly Pt[] = [[0.3, 1.38], [MID_BODY - 1.33, MID_BODY - 0.25]];
/** The leaf's tall rounded window, 0.5 m by 0.89 m, and the button's white ring beside it, sliding with it (from the leaf's edge). */
export const oval = (u: number, y: number, a: number, b: number, n: number, power: number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI, f = (v: number): number => Math.sign(v) * Math.abs(v) ** power; return [u + a * f(Math.cos(t)), y + b * f(Math.sin(t))]; });
export const DOOR_SHAPES: readonly LeafShape[] = [{ mat: "glass", inner: true, pts: oval(0.53, 2.605, 0.25, 0.445, 20, 0.75) }, { mat: "white", inner: true, pts: oval(0.16, 2.42, 0.035, 0.035, 8, 1) }];

/** The dark band, and the panes in it. */
export const BAND: Pt = [2.04, 3.1];
export const PANE_Y: Pt = [2.09, 2.88];
const panes = (at: readonly number[]): Pt[] => at.map((d): Pt => [d, cm(d + 1.33)]);
export const END_WINDOWS: readonly Pt[] = [tip(10.79, 11.36), ...panes([11.93, 13.86, 15.79, 17.72, 19.63, 21.57].map((d) => cm(d - JOIN)))];
export const MID_WINDOWS: readonly Pt[] = panes([2.78, 4.77, 6.71, 8.66, 10.59, 12.52, 14.42, 16.28, 18.19]);
/** The destination displays over the windows, standing up out of the band. */
const DISPLAY: Pt = [3.03, 3.2];
const END_DISPLAYS: readonly Pt[] = [tip(12.29, 12.98)], MID_DISPLAYS: readonly Pt[] = [[3.08, 3.79], [18.52, 19.2]];
/** The unit's number low on the end car: its middle, foot and height. */
export const END_NUMBER = { d: cm(11.31 - JOIN), y: 1.38, h: 0.13 } as const;
/** The pantograph's centre on its car, at the end toward the train's end; its seat on the tray. */
export const PANTOGRAPH = 3.4, SEAT = 3.985;

function box([d0, d1]: Pt, [y0, y1]: Pt): Pt[] { return [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]; }
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => box([d0, d1], [y0, y1]);
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

// ---------------------------------------------------------------------------
// paint on the sides

const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The skirts' section [y, half width] from the edge to the ledge. */
const SKIRT: readonly Pt[] = [2, 1, 0].map((v): Pt => { const p = skirtAt(v, 20); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; });
/** The side by height: the skirt, the body over it, the roof's facets. */
const SIDE: readonly Pt[] = [...SKIRT, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];
/** Paints a convex polygon [d, y] on side s of a car, `proud` off it. */
export type Paint = (m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud?: number) => void;
/** A painter on a side given as its section [y, half width], bottom up, cutting the paint where the side folds. */
export function painter(SIDE: readonly Pt[]): Paint {
  const facing = (i: number): Pt => { const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
  /** At fold i, the offset that keeps paint on both its facets joined. */
  const foldAt = (i: number): Pt => {
    const [a, b] = [facing(Math.max(0, i - 1)), facing(Math.min(SIDE.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
    return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
  };
  /** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side folds. */
  return (m, X, s, mat, poly, proud = 0.004) => {
    for (let i = 0; i + 1 < SIDE.length; i++) {
      const [[y0, z0], [y1, z1]] = [SIDE[i]!, SIDE[i + 1]!];
      if (y1 - y0 < 0.004) continue;
      let p: Pt[] = [...poly];
      for (const [lim, up] of [[y0, 1], [y1, -1]] as const) {
        const q: Pt[] = [];
        p.forEach((a, k) => {
          const b = p[(k + 1) % p.length]!, [f, g] = [(a[1] - lim) * up, (b[1] - lim) * up];
          if (f >= -1e-9) q.push(a);
          if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
        });
        p = q;
      }
      if (p.length < 3) continue;
      const [ny, nz] = facing(i), [n0, n1] = [foldAt(i), foldAt(i + 1)];
      const at = ([d, y]: Pt): Vec3 => {
        const k = (y - y0) / (y1 - y0);
        return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
      };
      const pts: Vec3[] = [];
      for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
      if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
    }
  };
}
const paint = painter(SIDE);
/** The roof's height z out from the middle. */
const roofY = (z: number): number => BODY.S + (BODY.C - BODY.S) * Math.max(0, 1 - (z / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);

// ---------------------------------------------------------------------------
// skirts

const panel = (v: number, d: number): Vec3 => { const p = skirtAt(v, 20); return [d, p[1], p[2]]; };
/** The bays [front, rear] on a body, and their openings, upright-edged under the body's foot. */
const END_BAYS: readonly Pt[] = [tip(22.45, 26.3)], MID_BAYS: readonly Pt[] = [[1.05, 5.1], [MID_BODY - 4.6, MID_BODY - 0.9]];
const opening = ([a, b]: Pt): Pt[] => [[2.06, a], [0.42, a], [0.3, a + 0.06], [0.3, b - 0.06], [0.42, b], [2.06, b]];

export function skirts(m: MeshBuilder, X: At, from: number, length: number, bays: readonly Pt[], flat = panel, foot: number = BODY.B): void {
  m.scope("skirts", () => {
    const wide = bays.map(([a, b]): Pt => [a - 0.02, b + 0.02]), rows = [from, ...wide.flat(), length];
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "white", bays.map((b): Field => ({ mat: HOLE, outline: opening(b) }))), () => 0.75);
    bays.forEach((b, i) => drawBay(m, X, flat, rows, opening(b), wide[i]!));
    // the pipes and beams over the bogies close the view through the car
    for (const [a, b] of bays) block(m, "under", ...span(X(a + 0.05), X(b - 0.05)), 0.87, foot - 0.005, -0.3, 0.3);
    let at = from;
    for (const [a, b] of [...wide, [length, length] as Pt]) { drawFloor(m, X, flat, [at, a]); at = b; }
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [[from, 1], [length, -1]] as const) if (d > from || from === 0) for (let v = 0; v < 2; v++) {
      const a = flat(v, d), b = flat(v + 1, d), on = (p: Vec3, s: number): Vec3 => [X(d - w * -0.004), Math.min(p[1], foot), s * p[2]];
      m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}
/** The ribbed panels between the bogies: their groups of ribs, the panels' joints, the fasteners over them. */
const END_RIBS: readonly Pt[] = [[9.55, 10.05], [10.12, 10.65], [10.86, 11.38], [11.76, 12.5], [12.68, 13.16], [13.68, 14.44], [14.66, 15.16], [15.45, 15.8], [15.9, 16.35], [16.5, 17.02], [17.7, 18.28], [19.05, 19.42], [19.56, 20.08]].map(([a, b]) => tip(a!, b!));
const MID_RIBS: readonly Pt[] = [[6.32, 6.64], [6.94, 7.48], [7.55, 8.06], [8.15, 8.67], [9.05, 9.56], [9.63, 10.15], [10.62, 11.16], [11.23, 11.72], [12.13, 12.62], [12.69, 13.2], [13.56, 14.03], [14.1, 14.6], [15.3, 15.8], [15.88, 16.4]];
const END_JOINTS: readonly number[] = [9.42, 12.62, 14.51, 18.48, 20.92, 22.09].map((d) => cm(d - JOIN)), MID_JOINTS: readonly number[] = [5.6, 6.84, 8.75, 10.46, 11.92, 13.36, 15, 16.7, 18.2];
export function skirtMarks(m: MeshBuilder, X: At, s: number, k: { from: number; to: number; ribs: readonly Pt[]; joints: readonly number[]; ends: readonly number[]; ribY?: Pt; foot?: number }, on = paint): void {
  const at = (k.foot ?? 1.12) - 0.12;
  for (const [a, b] of k.ribs) {
    const n = Math.max(4, Math.round((b - a) / 0.085));
    for (let i = 0; i < n; i++) { const d = a + ((b - a) * (i + 0.5)) / n; on(m, X, s, "rib", rect(d - 0.013, d + 0.013, (k.ribY ?? [0.4, 0.96])[0], (k.ribY ?? [0.4, 0.96])[1])); }
  }
  for (const d of k.joints) on(m, X, s, "seam", rect(d - 0.007, d + 0.007, 0.36, k.foot ?? 1.12));
  const n = Math.round((k.to - k.from) / 0.46);
  for (let i = 0; i < n; i++) { const d = k.from + ((k.to - k.from) * (i + 0.5)) / n; on(m, X, s, "slot", rect(d - 0.018, d + 0.018, at, at + 0.036)); }
  for (const d of k.ends) on(m, X, s, "slot", rect(d - 0.018, d + 0.018, at, at + 0.036));
}

// ---------------------------------------------------------------------------
// the sides' lettering

export const strokeQuad = (p: Pt, q: Pt, t: number): Pt[] => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
  return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
};
/** The railway's emblem: the rail's foot and web under its round head. */
const EMBLEM: ReadonlyArray<readonly Pt[]> = [[[0.32, 0.34], [0.1, 0.52], [0.1, 0.8], [0.32, 0.98], [0.68, 0.98], [0.9, 0.8], [0.9, 0.52], [0.68, 0.34]], [[0.3, 0.7], [0.7, 0.7]], [[0.5, 0.7], [0.5, 0.1]], [[0.22, 0.05], [0.78, 0.05]]];
/** The name over the band, on the roof's shoulder. */
/** Where the name stands: its characters' first and last edge, foot, height, width and pitch, the emblem's front edge and width. */
export interface NameAt { d0: number; d1: number; y0: number; h: number; w: number; pitch: number; emblem: number; emblemW: number }
const NAME: NameAt = { d0: 15.72 - JOIN, d1: 17.2 - JOIN, y0: 3.25, h: 0.27, w: 0.4, pitch: 0.525, emblem: 14.96 - JOIN, emblemW: 0.33 };
export function name(m: MeshBuilder, X: At, s: number, run: boolean, place = NAME, paintOn = paint): void {
  const { d0, d1, y0, h, w, pitch } = place;
  const glyph = (lines: ReadonlyArray<readonly Pt[]>, at: number, mat: string, wide: number, t: number): void => {
    for (const line of lines) for (let i = 0; i + 1 < line.length; i++) paintOn(m, X, s, mat, strokeQuad(line[i]!, line[i + 1]!, t).map(([u, v]): Pt => [run ? at + u * wide : at + wide - u * wide, y0 + v * h]), 0.006);
  };
  m.scope("name", () => {
    HEXIE.forEach((lines, i) => glyph(lines, run ? d0 + i * pitch : d1 - w - i * pitch, "lettering", w, 0.05));
    glyph(EMBLEM, place.emblem, "blue", place.emblemW, 0.05);
  });
}
/** The CRH mark in strips of quads, each row its two edges [d, y, d, y] behind the tip, traced in photo-crh5g-5228: the swoosh's five blades, then C, R, H. */
export type Strip = ReadonlyArray<readonly [number, number, number, number]>;
export const BLADES: readonly Strip[] = [
  [[6.505, 2.651, 6.514, 2.643], [6.417, 2.586, 6.436, 2.58], [6.343, 2.518, 6.369, 2.515], [6.298, 2.436, 6.327, 2.437], [6.285, 2.369, 6.311, 2.37], [6.296, 2.31, 6.311, 2.31]],
  [[6.563, 2.688, 6.576, 2.68], [6.449, 2.601, 6.475, 2.597], [6.385, 2.526, 6.405, 2.526], [6.342, 2.437, 6.388, 2.437], [6.33, 2.362, 6.388, 2.362], [6.339, 2.269, 6.428, 2.236]],
  [[6.629, 2.708, 6.641, 2.704], [6.534, 2.665, 6.557, 2.655], [6.456, 2.601, 6.498, 2.598], [6.413, 2.511, 6.478, 2.512], [6.412, 2.437, 6.494, 2.437], [6.445, 2.348, 6.536, 2.348], [6.501, 2.231, 6.613, 2.256]],
  [[6.724, 2.723, 6.751, 2.713], [6.615, 2.688, 6.665, 2.673], [6.529, 2.631, 6.599, 2.624], [6.502, 2.557, 6.579, 2.565], [6.516, 2.482, 6.619, 2.49], [6.57, 2.393, 6.687, 2.424], [6.715, 2.312, 6.801, 2.372]],
  [[6.855, 2.692, 6.863, 2.661], [6.745, 2.692, 6.753, 2.659], [6.635, 2.651, 6.7, 2.63], [6.604, 2.595, 6.69, 2.595], [6.634, 2.535, 6.715, 2.573], [6.729, 2.499, 6.758, 2.564], [6.897, 2.499, 6.906, 2.564]],
];
export const LETTERS: ReadonlyArray<readonly Strip[]> = [
  [[[7.296, 2.67, 7.297, 2.592], [7.197, 2.684, 7.226, 2.606], [7.089, 2.655, 7.16, 2.587], [7.027, 2.567, 7.113, 2.538], [7.027, 2.48, 7.117, 2.501], [7.072, 2.395, 7.161, 2.449], [7.177, 2.359, 7.231, 2.434], [7.307, 2.36, 7.312, 2.446]]],
  [[[7.35, 2.682, 7.46, 2.682], [7.36, 2.358, 7.463, 2.358]], [[7.46, 2.682, 7.46, 2.611], [7.574, 2.682, 7.499, 2.611], [7.642, 2.654, 7.538, 2.601], [7.651, 2.586, 7.547, 2.582], [7.626, 2.534, 7.533, 2.559], [7.573, 2.496, 7.503, 2.549], [7.463, 2.488, 7.463, 2.549]], [[7.468, 2.488, 7.573, 2.496], [7.573, 2.358, 7.684, 2.358]]],
  [[[7.704, 2.682, 7.806, 2.682], [7.706, 2.358, 7.808, 2.358]], [[7.907, 2.682, 8.012, 2.682], [7.911, 2.358, 8.014, 2.358]], [[7.807, 2.569, 7.908, 2.569], [7.807, 2.486, 7.909, 2.486]]],
];
function mark(m: MeshBuilder, X: At, s: number, run: boolean): void {
  const strip = (t: Strip, at: (d: number) => number): void => {
    for (let i = 0; i + 1 < t.length; i++) { const [a, b] = [t[i]!, t[i + 1]!]; paint(m, X, s, "white", [[at(a[0]), a[1]], [at(a[2]), a[3]], [at(b[2]), b[3]], [at(b[0]), b[1]]], 0.005); }
  };
  m.scope("CRH mark", () => {
    for (const b of BLADES) strip(b, (d) => d - JOIN);
    // the word reads away from the nose on the left side, toward it on the right
    for (const l of LETTERS) for (const p of l) strip(p, (d) => (run ? d : 7.02 + 8.014 - d) - JOIN);
  });
}
/** A car's number and class, small, at its rear end; the class in Chinese over its English. */
const CLASS: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.15, 0.75], [0.85, 0.75]], [[0.02, 0.1], [0.98, 0.1]]],
  [[[0.2, 1], [0.05, 0.8]], [[0.15, 0.9], [0.45, 0.9]], [[0.65, 1], [0.5, 0.8]], [[0.6, 0.9], [0.95, 0.9]], [[0.1, 0.68], [0.9, 0.68]], [[0.5, 0.78], [0.5, 0.48]], [[0, 0.48], [1, 0.48]], [[0.08, 0.28], [0.95, 0.28]], [[0.72, 0.48], [0.72, 0], [0.55, 0.05]], [[0.3, 0.2], [0.4, 0.08]]],
  [[[0.5, 1], [0.5, 0.9]], [[0.12, 0.88], [0.95, 0.88]], [[0.12, 0.88], [0.12, 0.35], [0, 0]], [[0.35, 0.75], [0.25, 0.42]], [[0.75, 0.75], [0.88, 0.42]], [[0.55, 0.8], [0.55, 0]], [[0.25, 0.3], [0.88, 0.3]], [[0.15, 0], [1, 0]]],
  [[[0.1, 0.85], [0.9, 0.85]], [[0.42, 1], [0.2, 0.5], [0.9, 0.5]], [[0.02, 0.25], [0.98, 0.25]], [[0.55, 0.68], [0.55, 0]]],
];
export function carNumber(m: MeshBuilder, X: At, s: number, run: boolean, text: string, d0: number, d1: number, y: number, classFirst = false, paintOn = paint): void {
  const at = (u: number): number => (run ? d0 + u : d1 - u), h = 0.1, w = 0.05, gap = 0.02, shift = classFirst ? 0.44 : 0, kind = classFirst ? 0 : d1 - d0 - 0.38;
  m.scope("car number", () => {
    const t = strokeText(text, 0, 0, h, w, gap, false, 0.016);
    for (let i = 0; i < t.length; i += 3) paintOn(m, X, s, "lettering", [t[i]!, t[i + 1]!, t[i + 2]!].map(([u, v]): Pt => [at(shift + u), y + v]), 0.005);
    // a first class car's class starts with the figure one, a single stroke
    CLASS.forEach((lines, k) => { for (const l of k === 0 && text.startsWith("ZY") ? [[[0.02, 0.45], [0.98, 0.45]] as readonly Pt[]] : lines) for (let i = 0; i + 1 < l.length; i++) paintOn(m, X, s, "lettering", strokeQuad(l[i]!, l[i + 1]!, 0.05).map(([u, v]): Pt => [at(kind + k * 0.098 + u * 0.08), y + 0.02 + v * 0.075]), 0.005); });
  });
}

// ---------------------------------------------------------------------------
// roof

/** A station of a hood: d, its top, the half width of its flat top, of its shoulder with its height, of its foot on the roof. */
type Station = readonly [number, number, number, number, number, number];
const on = (X: At, p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
const ringOf = (q: Station): Vec3[] => [[q[0], q[1], 0], [q[0], q[1] - 0.006, q[2]], [q[0], q[4], q[3]], [q[0], roofY(q[5]) - 0.03, q[5]]];
/** A hood lofted through its stations, both ends running into the roof. */
function hood(m: MeshBuilder, X: At, mat: string, S: readonly Station[]): void {
  for (const s of [1, -1]) for (let i = 0; i + 1 < S.length; i++) {
    const a = ringOf(S[i]!), b = ringOf(S[i + 1]!);
    for (let k = 0; k < 3; k++) {
      const [p, q, r, t] = [a[k]!, b[k]!, b[k + 1]!, a[k + 1]!].map((v) => on(X, v, s)) as [Vec3, Vec3, Vec3, Vec3];
      const up: Vec3 = [Math.sign(X(0) - X(1)) * (S[i + 1]![1] - S[i]![1]) * 0.8, k < 2 ? 1 : 0.6, s * k * 0.5];
      m.facets(mat, [p, q, r, p, r, t], up);
    }
  }
}
/** A louvred panel on a hood's flank between two stations: the dark opening in its frame, the white slats along it. */
function flank(m: MeshBuilder, X: At, q: Station, d0: number, d1: number, slats: number): void {
  const [, p, , r] = ringOf(q) as [Vec3, Vec3, Vec3, Vec3], n: Pt = [r[2] - p[2], p[1] - r[1]], l = Math.hypot(n[0], n[1]);
  const at = (d: number, t: number, lift: number, s: number): Vec3 => [X(d), p[1] + (r[1] - p[1]) * t + (n[0] / l) * lift, s * (p[2] + (r[2] - p[2]) * t + (n[1] / l) * lift)];
  const quad = (mat: string, a: number, b: number, t0: number, t1: number, lift: number): void => { for (const s of [1, -1]) m.facets(mat, [at(a, t0, lift, s), at(b, t0, lift, s), at(b, t1, lift, s), at(a, t0, lift, s), at(b, t1, lift, s), at(a, t1, lift, s)], [0, n[0], s * n[1]]); };
  quad("louvreDark", d0, d1, 0.12, 0.86, 0.004);
  for (let i = 1; i < slats; i++) { const t = 0.12 + (0.74 * i) / slats; quad("white", d0 + 0.03, d1 - 0.03, t - 0.03, t + 0.03, 0.008); }
}
/** Two flat flanks need the shoulder on the line from the top to the foot. */
const straight = (d: number, top: number, zt: number, zf: number): Station => { const yf = roofY(zf) - 0.03; return [d, top, zt, (zt + zf) / 2, (top - 0.006 + yf) / 2, zf]; };
/** The low faired hump over the cab: rising out of the roof, one louvred panel in its rear flanks. */
function cabHump(m: MeshBuilder, X: At): void {
  const C = BODY.C, t = (d: number): number => d - JOIN;
  m.scope("air unit", () => {
    hood(m, X, "roofG", [[t(6.62), C - 0.03, 0.12, 0.2, C - 0.045, 0.3], [t(6.86), 4.03, 0.28, 0.4, C + 0.02, 0.52], [t(7.15), 4.1, 0.38, 0.55, C + 0.06, 0.7], [t(7.5), 4.12, 0.42, 0.62, C + 0.07, 0.8], straight(t(7.7), 4.12, 0.44, 0.84), straight(t(9.02), 4.12, 0.44, 0.84), straight(t(9.4), 3.9, 0.42, 0.8)]);
    flank(m, X, straight(0, 4.12, 0.44, 0.84), t(7.78), t(8.96), 6);
  });
}
/** The main air conditioning from its round front at d0, rising from the crown, to its louvred part: two panels in the sloping flanks from d1 on, raised lids. */
function airUnit(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(d1 - d0), n = Math.abs(d1 - d0), t = (a: number): number => d0 + e * a, p = (a: number): number => d1 + e * a, C = BODY.C;
  m.scope("air unit", () => {
    hood(m, X, "roofG", [[t(0), C - 0.03, 0.2, 0.3, C - 0.05, 0.42], [t(0.12), 4.06, 0.34, 0.45, C + 0.03, 0.56], [t(0.36), 4.15, 0.42, 0.58, C + 0.09, 0.68], [t(n * 0.6), 4.2, 0.46, 0.68, C + 0.1, 0.84], [t(n - 0.2), 4.21, 0.5, 0.74, C + 0.08, 0.96], straight(p(0), 4.21, 0.52, 1), straight(p(2.75), 4.21, 0.52, 1), straight(p(2.98), 3.92, 0.5, 0.96)]);
    const q = straight(0, 4.21, 0.52, 1);
    for (const [a, b] of [[0.03, 1.2], [1.28, 2.72]] as const) flank(m, X, q, Math.min(p(a), p(b)), Math.max(p(a), p(b)), 7);
    block(m, "roofG", ...span(X(p(-0.3)), X(p(0.4))), 4.17, 4.235, -0.36, 0.36);
    block(m, "roofG", ...span(X(p(0.6)), X(p(1.9))), 4.17, 4.235, -0.4, 0.4);
  });
}
/** The brake resistor's box: brown-grey, white round-shouldered ends, the low grilles along its foot. */
function resistor(m: MeshBuilder, X: At, d0: number, d1: number): void {
  m.scope("resistor", () => {
    const S = (d: number, top: number): Station => [d, top, 0.62, 0.7, top - 0.05, 0.74], T = 4.155;
    hood(m, X, "roofG", [[d0, 3.9, 0.6, 0.66, 3.88, 0.7], [d0 + 0.12, T - 0.06, 0.61, 0.69, T - 0.12, 0.73], S(d0 + 0.32, T)]);
    hood(m, X, "resistor", [S(d0 + 0.32, T), S(d1 - 0.32, T)]);
    hood(m, X, "roofG", [S(d1 - 0.32, T), [d1 - 0.12, T - 0.06, 0.61, 0.69, T - 0.12, 0.73], [d1, 3.9, 0.6, 0.66, 3.88, 0.7]]);
    const mid = (d0 + d1) / 2;
    for (const s of [1, -1]) for (const [a, b] of [[d0 + 0.45, mid - 0.05], [mid + 0.05, d1 - 0.45]] as const) block(m, "louvreDark", ...span(X(a), X(b)), 3.9, 3.95, ...span(s * 0.7, s * 0.752));
  });
}
/** The pantograph car's tray over its end: a wide smooth lid with a notch behind the pantograph, a dome closing it. */
function tray(m: MeshBuilder, X: At): void {
  const f = 1.12, S: readonly Station[] = [
    [0.12, 3.8, 0.5, 0.75, 3.74, 1.0], [0.22, 3.96, 0.62, 0.86, 3.87, f], [0.42, 4.05, 0.72, 0.93, 3.95, f], [2.75, 4.05, 0.72, 0.93, 3.95, f], [3.12, 3.985, 0.72, 0.93, 3.92, f], [3.62, 3.985, 0.72, 0.93, 3.92, f],
    [3.64, 4.04, 0.72, 0.93, 3.95, f], [4.85, 4.05, 0.72, 0.93, 3.95, f], [5.4, 4.16, 0.6, 0.9, 3.98, f], [6.0, 4.18, 0.55, 0.87, 3.98, f], [6.5, 4.15, 0.5, 0.82, 3.95, 1.08], [7.0, 4.07, 0.42, 0.72, 3.92, 0.98], [7.35, 3.98, 0.3, 0.55, 3.91, 0.78], [7.6, 3.92, 0.12, 0.25, 3.915, 0.4],
  ];
  m.scope("tray", () => {
    hood(m, X, "roofG", S);
    // the joint across its dome, and the dark line round its foot
    const j = ringOf([6.0, 4.18, 0.55, 0.87, 3.98, f]);
    for (const s of [1, -1]) {
      for (let k = 0; k < 3; k++) { const [a, b] = [j[k]!, j[k + 1]!]; m.facets("seam", [on(X, [5.99, a[1] + 0.008, a[2]], s), on(X, [6.015, a[1] + 0.008, a[2]], s), on(X, [6.015, b[1] + 0.008, b[2] + 0.006], s), on(X, [5.99, a[1] + 0.008, a[2]], s), on(X, [6.015, b[1] + 0.008, b[2] + 0.006], s), on(X, [5.99, b[1] + 0.008, b[2] + 0.006], s)], [0, 1, s * 0.6]); }
      for (let i = 1; i < 10; i++) {
        const [a, b] = [S[i]!, S[i + 1]!], q = (p: Station, w: number): Vec3 => on(X, [p[0], roofY(p[5] + w) + 0.012, p[5] + w], s);
        m.facets("darkSeam", [q(a, -0.004), q(b, -0.004), q(b, 0.014), q(a, -0.004), q(b, 0.014), q(a, 0.014)], [0, 1, s]);
      }
    }
  });
}
/** A red insulator, ribbed, from a to b. */
export function insulatorRod(m: MeshBuilder, X: At, a: Vec3, b: Vec3, r: number, ribs: number): void {
  const at = (k: number): Vec3 => [X(a[0] + (b[0] - a[0]) * k), a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  m.rod("insulatorRed", at(0), at(1), r * 0.55, 6);
  for (let i = 0; i < ribs; i++) m.rod("insulatorRed", at((i + 0.3) / ribs), at((i + 0.7) / ribs), r, 7);
}
/** The high-voltage gear on the tray ahead of the pantograph: the breaker's red drum on its posts, the slanting insulators; the camera's white dome behind the tray. */
export function trayGear(m: MeshBuilder, X: At, dome = true): void {
  m.scope("gear", () => {
    for (const z of [-0.3, 0.3]) insulatorRod(m, X, [0.42, 4.03, z], [0.42, 4.42, z], 0.075, 4);
    insulatorRod(m, X, [0.86, 4.03, 0], [0.86, 4.44, 0], 0.07, 4);
    m.rod("insulatorRed", [X(0.34), 4.52, 0], [X(0.72), 4.52, 0], 0.13, 12);
    m.rod("slot", [X(0.26), 4.52, 0], [X(0.34), 4.52, 0], 0.1, 10);
    m.rod("slot", [X(0.72), 4.52, 0], [X(0.8), 4.52, 0], 0.1, 10);
    insulatorRod(m, X, [1.14, 4.03, 0.25], [1.14, 4.42, 0.25], 0.06, 4);
    insulatorRod(m, X, [1.8, 4.05, 0.25], [1.32, 4.42, 0.25], 0.075, 5);
    insulatorRod(m, X, [2.6, 4.05, 0.72], [2.2, 4.4, 0.6], 0.07, 4);
    for (const [a, b] of [[[0.86, 4.44, 0], [1.14, 4.43, 0.25]], [[1.14, 4.43, 0.25], [1.32, 4.42, 0.25]], [[0.8, 4.52, 0], [0.86, 4.44, 0]], [[1.32, 4.42, 0.25], [2.8, 4.32, 0.42]]] as Array<[Vec3, Vec3]>) m.rod("wiperArm", [X(a[0]), a[1], a[2]], [X(b[0]), b[1], b[2]], 0.018, 4);
    if (!dome) return;
    m.rod("roofG", [X(8.3), 3.93, 0], [X(8.3), 4.1, 0], 0.24, 12);
    m.loft("roofG", ngon(12, 0.24, 0, X(8.3), 0), 4.1, ngon(12, 0.17, 0, X(8.3), 0), 4.26, false);
    m.loft("roofG", ngon(12, 0.17, 0, X(8.3), 0), 4.26, ngon(12, 0.05, 0, X(8.3), 0), 4.33, true);
  });
}
/** The neighbour's end of the high-voltage line: two insulators and the coiled lead over the joint. */
function jumper(m: MeshBuilder, X: At, L: number): void {
  m.scope("gear", () => {
    insulatorRod(m, X, [L - 0.45, 3.93, 0], [L - 0.45, 4.42, 0], 0.08, 5);
    insulatorRod(m, X, [L - 1.0, 3.93, 0], [L - 0.6, 4.38, 0], 0.07, 5);
    m.rod("wiperArm", [X(L - 0.45), 4.44, 0], [X(L + 0.12), 4.36, 0], 0.03, 5);
  });
}
/** The nose's joint line where it runs on over the roof (d behind the tip, height on the arc). */
const ROOF_JOINT: readonly Pt[] = [[6.29, 3.1], [6.35, 3.33], [6.52, 3.516], [6.74, 3.722], [6.95, 3.83], [7.3, 3.92]];

/** The black line round the body's ends at `ends`, the white cheeks standing out over the joint on the section `side`. */
export function carEnds(m: MeshBuilder, X0: At, s: number, ends: readonly number[], side: readonly Pt[], paintOn: Paint, top = 3.88): void {
  m.scope("car ends", () => {
    for (const d of ends) {
      const w = d > 0 ? -1 : 1, z = 0.012;
      paintOn(m, X0, s, "rubber", rect(...span(d, d + w * 0.055), 0.36, top), 0.006);
      // the cheek: a white sheet lifted off the body's end, closed all round
      const e = d - w * 0.16, b = d + w * 0.01, dir = Math.sign(X0(e) - X0(d));
      const sheet = side.slice(0, -1).filter((p, i, all) => i === 0 || p[0] - all[i - 1]![0] >= 0.004);
      const at = (i: number, q: number, lift: number): Vec3 => {
        const [f, g] = [sheet[Math.max(0, i - 1)]!, sheet[Math.min(sheet.length - 1, i + 1)]!], l = Math.hypot(g[0] - f[0], g[1] - f[1]);
        return [X0(q), sheet[i]![0] - ((g[1] - f[1]) / l) * lift, s * (sheet[i]![1] + ((g[0] - f[0]) / l) * lift)];
      };
      const quad = (mat: string, k: readonly Vec3[], n: Vec3): void => m.facets(mat, [k[0]!, k[1]!, k[2]!, k[0]!, k[2]!, k[3]!], n);
      for (let i = 0; i + 1 < sheet.length; i++) {
        const dy = sheet[i + 1]![0] - sheet[i]![0], dz = sheet[i + 1]![1] - sheet[i]![1], T = -0.08;
        quad("white", [at(i, b, z), at(i, e, z), at(i + 1, e, z), at(i + 1, b, z)], [0, -dz, s * dy]);
        quad("under", [at(i, b, T), at(i, e, T), at(i + 1, e, T), at(i + 1, b, T)], [0, dz, -s * dy]);
        quad("white", [at(i, e, z), at(i, e, T), at(i + 1, e, T), at(i + 1, e, z)], [dir, 0, 0]);
        quad("white", [at(i, b, z), at(i, b, T), at(i + 1, b, T), at(i + 1, b, z)], [-dir, 0, 0]);
      }
      for (const [i, up] of [[0, -1], [sheet.length - 1, 1]] as const) quad("white", [at(i, b, z), at(i, e, z), at(i, e, -0.08), at(i, b, -0.08)], [0, up, -up * s * 0.2]);
    }
  });
}

export type RoofKind = "end" | "pantograph" | "air" | "resistor";
/** What a car carries besides the kit's own; `turned` an intermediate car standing the other way round, `jump` one whose rear end leads to the pantograph car. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number }, roof: RoofKind, turned = false, jump = false): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0, from = car.end ? cm(SKIRT_END - JOIN) : 0;
  // the kit's bodies have their doors and windows the one way: only the roof turns
  skirts(m, X0, from, L, car.end ? END_BAYS : MID_BAYS);
  const ribs = car.end ? END_RIBS : MID_RIBS, joints = car.end ? END_JOINTS : MID_JOINTS;
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    m.scope("skirt marks", () => skirtMarks(m, X0, s, { ribs, joints, from: car.end ? 7.85 - JOIN : 5.2, to: car.end ? 22.4 - JOIN : MID_BODY - 4.7, ends: car.end ? [L - 0.75, L - 0.4] : [0.4, 0.75, L - 0.6, L - 0.3] }));
    m.scope("doorheads", () => {
      for (const [a, b] of car.end ? [END_DOOR] : MID_DOORS) {
        paint(m, X0, s, "gutter", rect(a - 0.06, b + 0.12, 3.475, 3.505), 0.02);
        paint(m, X0, s, "white", rect(a + 0.03, b - 0.03, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
        // the black frame round the leaf, its lower corners cut
        for (const r of [rect(a - 0.022, a, 1.33, DOOR_TOP - 0.1), rect(b, b + 0.022, 1.33, DOOR_TOP - 0.1), rect(a + 0.08, b - 0.08, 1.225, 1.25), [[a - 0.022, 1.33], [a + 0.08, 1.225], [a + 0.08, 1.25], [a, 1.33]], [[b + 0.022, 1.33], [b - 0.08, 1.225], [b - 0.08, 1.25], [b, 1.33]]] as Pt[][]) paint(m, X0, s, "doorLine", r, 0.012);
        for (const r of [[[a, DOOR[1]], [a + 0.03, DOOR[1]], [a + 0.03, DOOR_TOP - 0.1], [a, DOOR_TOP - 0.1]], [[b - 0.03, DOOR[1]], [b, DOOR[1]], [b, DOOR_TOP - 0.1], [b - 0.03, DOOR_TOP - 0.1]], rect(a + 0.1, b - 0.1, DOOR_TOP - 0.03, DOOR_TOP),
          [[a, DOOR_TOP - 0.1], [a + 0.03, DOOR_TOP - 0.1], [a + 0.1, DOOR_TOP - 0.03], [a + 0.1, DOOR_TOP]], [[b, DOOR_TOP - 0.1], [b - 0.1, DOOR_TOP], [b - 0.1, DOOR_TOP - 0.03], [b - 0.03, DOOR_TOP - 0.1]]] as Pt[][]) paint(m, X0, s, "doorLine", r, 0.012);
      }
    });
    carEnds(m, X0, s, car.end ? [L] : [0, L], SIDE, paint);
    m.scope("displays", () => { for (const [a, b] of car.end ? END_DISPLAYS : MID_DISPLAYS) paint(m, X0, s, "display", rect(a, b, ...DISPLAY as [number, number]), 0.01); });
    const run = s * Math.sign(X0(0) - X0(1)) < 0;
    if (car.end) {
      name(m, X0, s, run);
      mark(m, X0, s, run);
      carNumber(m, X0, s, run, "ZE 522800", 23.26 - JOIN, 24.31 - JOIN, 1.39);
      m.scope("nose joint", () => {
        for (let i = 0; i + 1 < ROOF_JOINT.length; i++) { const [a, b] = [ROOF_JOINT[i]!, ROOF_JOINT[i + 1]!]; paint(m, X0, s, "darkSeam", [[a[0] - JOIN - 0.009, a[1] - 0.004], [a[0] - JOIN + 0.009, a[1] - 0.004], [b[0] - JOIN + 0.009, b[1] + 0.004], [b[0] - JOIN - 0.009, b[1] + 0.004]], 0.005); }
      });
    } else if (roof === "pantograph") {
      // the class stands toward the car's nearer end before the number, toward its middle behind it
      carNumber(m, X0, s, run, "ZE 522803", 2.93, 4.02, 1.39, run);
      carNumber(m, X0, s, run, "ZE 522803", 20.81, 21.88, 1.39, !run);
    }
  });
  m.scope("roof", () => {
    if (roof === "end") {
      cabHump(m, X);
      m.scope("duct", () => hood(m, X, "roofG", [[9.1 - JOIN, 4.08, 0.3, 0.36, 4.06, 0.4], [9.95 - JOIN, 4.08, 0.3, 0.36, 4.06, 0.4]]));
      resistor(m, X, 9.66 - JOIN, 12.78 - JOIN);
    } else if (roof === "pantograph") {
      tray(m, X);
      trayGear(m, X);
    } else if (roof === "resistor") resistor(m, X, 0.35, 3.75);
    if (roof === "air") airUnit(m, X, 5.1, 3.9);
    else if (car.end) airUnit(m, X, L - 4.45, L - 3.1);
    else airUnit(m, X, L - 4.75, L - 3.87);
    if (jump) jumper(m, X, L);
  });
}
