// The CRH3C's cars behind the nose (cnCrh3cNose.ts): the rounded skirts with their bogie openings and
// louvres, the dark window field, the lettering, the roof's air conditioning and the second car's domed
// well for the pantograph. Places on the end car are read with the cameras fitted to the photographs of
// units 3076 and 037C, on the second car along the side of unit 021C and from above in Tianjin
// (assets/cr-crh3c/SOURCES.md). The CRH380B's cars (cnCrh380bCar.ts) use its paint, skirts, lettering, well
// and gear at places of their own. Body d runs from the coach body's front end, the end car's 7.85 m behind
// its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import { block } from "./vehicleParts.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { BODY, JOIN, skirtAt } from "./cnCrh3cNose.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** An intermediate car's body between the joints. */
export const MID_BODY = 24.775 - 0.5;
/** The doors: sill, the leaf's head at the shoulder, and its kit window, inside the oval pane (DOOR_OVAL); the leaf's top over the shoulder, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [1.184, 3.1, 2.1, 2.7];
const DOOR_TOP = 3.52;
/** The leaf's oval window, 0.62 m by 0.94 m, sliding with it (from the leaf's edge). */
export const DOOR_OVAL: LeafShape = { mat: "glass", inner: true, pts: Array.from({ length: 20 }, (_, i): Pt => { const a = (i / 20) * 2 * Math.PI, f = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.8; return [0.59 + 0.3 * f(Math.cos(a)), 2.4 + 0.47 * f(Math.sin(a))]; }) };
export const DOOR_W = 1.18;
export const END_DOOR: Pt = tip(8.02, 9.2);
export const MID_DOORS: readonly Pt[] = [[0.35, 1.53], [MID_BODY - 1.53, MID_BODY - 0.35]];
/** The dark window field and its panes. An intermediate car's field starts further back on its right side. */
export const PANE_Y: Pt = [2.03, 2.72];
export const FIELD_Y: Pt = [1.935, 2.815];
const END_FIELD: Pt = tip(9.84, 21.87), MID_FIELD: Pt = [4.2, 21.85], LEFT_FIELD: Pt = [2.55, 4.2];
export const END_WINDOWS: readonly Pt[] = [tip(9.97, 11.05), tip(12.35, 13.42), tip(14.18, 15.53), tip(16.25, 17.6), tip(18.3, 19.65), tip(20.35, 21.7)];
export const MID_WINDOWS: readonly Pt[] = [[5.15, 6.5], [7.15, 8.5], [9.15, 10.5], [11.15, 12.5], [13.15, 14.5], [15.15, 16.5], [17.15, 18.5], [19.15, 20.5]];
export const LEFT_WINDOW: Pt = [2.8, 4.1];
/** The destination displays' panes. */
const END_DISPLAY: Pt = tip(11.45, 11.95), MID_DISPLAYS: readonly Pt[] = [[4.35, 4.85], [21.15, 21.65]];
export const SIDE_FIELDS = {
  end: [{ mat: "darkField", pts: box(END_FIELD, FIELD_Y) }],
  middle: [{ mat: "darkField", pts: box(MID_FIELD, FIELD_Y) }],
};
/** The pantograph's centre on its car, behind the end toward the train's end. */
export const PANTOGRAPH = MID_BODY - 4.45;
/** The floor of the well it stands in. */
export const WELL = 3.92;

export function box([d0, d1]: Pt, [y0, y1]: Pt): Pt[] { return [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]; }

// ---------------------------------------------------------------------------
// paint on the sides

const SKIRT_COLS: readonly number[] = [0, 0.5, 1, 1.5, 2];
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The skirts' section [y, half width] from the edge to the ledge. */
const SKIRT: readonly Pt[] = SKIRT_COLS.map((v): Pt => { const p = skirtAt(v, JOIN); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; }).reverse();
/** The side by height: the skirt, the body over it, the roof's facets. */
const SIDE: readonly Pt[] = [...SKIRT, [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt)];

/** The outward normal [y, z] of the side's facet i, and at fold i the offset that keeps paint on both its facets joined. */
const facing = (side: readonly Pt[], i: number): Pt => { const [[y0, z0], [y1, z1]] = [side[i]!, side[i + 1]!], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (side: readonly Pt[], i: number): Pt => {
  const [a, b] = [facing(side, Math.max(0, i - 1)), facing(side, Math.min(side.length - 2, i))], k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** A convex polygon [d, y] painted on side s, `proud` off it, cut where the side (its section [y, half width]) folds. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004, side: readonly Pt[] = SIDE): void {
  for (let i = 0; i + 1 < side.length; i++) {
    const [[y0, z0], [y1, z1]] = [side[i]!, side[i + 1]!];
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
    const [ny, nz] = facing(side, i), [n0, n1] = [foldAt(side, i), foldAt(side, i + 1)];
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (Math.abs((p[k]![0] - p[0]![0]) * (p[k + 1]![1] - p[0]![1]) - (p[k + 1]![0] - p[0]![0]) * (p[k]![1] - p[0]![1])) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, ny, s * nz]);
  }
}
export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => box([d0, d1], [y0, y1]);
/** The roof's height z out from the middle. */
export const roofY = (z: number): number => BODY.S + (BODY.C - BODY.S) * Math.max(0, 1 - (z / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);


// ---------------------------------------------------------------------------
// skirts

/** The skirt's chart place v at height y. */
export const vAt = (y: number): number => { let [a, b] = [0, 2]; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (skirtAt(c, JOIN)[1] > y) a = c; else b = c; } return (a + b) / 2; };
/** The opening round a bogie [v, d from its centre]: a long slant toward the car's middle (d > 0), a steep edge toward its end. */
const CUT: readonly Pt[] = [[2.06, -1.35], [vAt(0.55), -1.36], [vAt(0.706), -1.39], [vAt(0.706), 2.17], [vAt(0.62), 2.29], [vAt(0.53), 2.42], [vAt(0.45), 2.56], [2.06, 2.72]];
const BAY: Pt = [-1.95, 2.8];
/** A bogie opening: its outline and ends as above, and whether its long slant stands toward the car's middle or toward its end. */
export interface SkirtBay { readonly cut: readonly Pt[]; readonly ends: Pt; readonly inward: boolean }
const flat = (v: number, d: number): Vec3 => { const p = skirtAt(v, JOIN); return [d, p[1], p[2]]; };

export function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[], bay: SkirtBay = { cut: CUT, ends: BAY, inward: true }): void {
  m.scope("skirts", () => {
    const bays = trucks.map((c) => {
      const e = c < length / 2 === bay.inward ? 1 : -1, at = bay.cut.map(([v, d]): Pt => [v, c + e * d]);
      return { cut: e > 0 ? at : [...at].reverse(), d: (e > 0 ? [c + bay.ends[0], c + bay.ends[1]] : [c - bay.ends[1], c - bay.ends[0]]) as Pt };
    });
    const rows = [0, ...bays.flatMap((b) => b.d), length].sort((a, b) => a - b);
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "white", bays.map((b): Field => ({ mat: HOLE, outline: b.cut }))), () => 0.62);
    for (const b of bays) drawBay(m, X, flat, rows, b.cut, b.d);
    let from = 0;
    for (const [a, b] of [...bays.map((q) => q.d), [length, length] as Pt]) { if (a > from) drawFloor(m, X, flat, [from, a]); from = b; }
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let v = 0; v < 2; v += 0.5) {
      const a = flat(v, d), b = flat(v + 0.5, d), on = (p: Vec3, s: number): Vec3 => [X(d > 0 ? d - 0.004 : 0.004), Math.min(p[1], BODY.B), s * p[2]];
      if (d > 0 || length === MID_BODY) m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}

/** What the skirts carry: the ledge's line, the panels' joints with their fasteners, louvres, slits and the small yellow hatch. */
export function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, k: { joints: readonly number[]; louvres: readonly Pt[]; slits: readonly number[]; hatch?: number }): void {
  paint(m, X, s, "hatchSeam", rect(0, length, 0.944, 0.956), 0.005);
  for (const d of k.joints) {
    paint(m, X, s, "seam", rect(d - 0.005, d + 0.005, 0.43, 0.942));
    for (const q of [-0.35, 0.35]) paint(m, X, s, "hatchSeam", rect(d + q - 0.014, d + q + 0.014, 0.87, 0.895), 0.006);
  }
  for (const [a, b] of k.louvres) {
    paint(m, X, s, "louvreDark", rect(a, b, 0.47, 0.84), 0.005);
    for (let i = 1; i < 6; i++) paint(m, X, s, "seam", rect(a, b, 0.47 + i * 0.0617 - 0.008, 0.47 + i * 0.0617 + 0.008), 0.009);
  }
  for (const d of k.slits) paint(m, X, s, "louvreDark", rect(d, d + 0.25, 0.46, 0.6), 0.005);
  if (k.hatch !== undefined) {
    paint(m, X, s, "hatchYellow", rect(k.hatch, k.hatch + 0.3, 0.72, 0.9), 0.005);
    for (const q of [0.04, 0.17]) paint(m, X, s, "louvreDark", rect(k.hatch + q, k.hatch + q + 0.09, 0.76, 0.86), 0.009);
  }
}

// ---------------------------------------------------------------------------
// the sides' lettering

/** The rail emblem before the name, a ring with a rail in it, and the characters: strokes in a unit square, [u, v] reading left to right. */
const strokeQuad = (p: Pt, q: Pt, t: number): Pt[] => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
  return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
};
const EMBLEM: readonly Pt[] = [[0.27, 0.22], [0.06, 0.4], [0.03, 0.66], [0.2, 0.88], [0.5, 0.96], [0.8, 0.88], [0.97, 0.66], [0.94, 0.4], [0.73, 0.22]];

export function name(m: MeshBuilder, X: At, s: number, run: boolean, from = 13.69): void {
  // the name reads away from the nose on the left side, toward it on the right; the emblem stands nearer the nose on both
  const d0 = from - JOIN, d1 = from + 2.24 - JOIN, y0 = 2.97, h = 0.37, w = 0.58, pitch = 0.83;
  const glyph = (lines: ReadonlyArray<readonly Pt[]>, at: number, mat: string, wide: number, t: number): void => {
    for (const line of lines) for (let i = 0; i + 1 < line.length; i++) paint(m, X, s, mat, strokeQuad(line[i]!, line[i + 1]!, t).map(([u, v]): Pt => [run ? at + u * wide : at + wide - u * wide, y0 + v * h]), 0.005);
  };
  m.scope("name", () => {
    HEXIE.forEach((lines, i) => glyph(lines, run ? d0 + i * pitch : d1 - w - i * pitch, "letterBlack", w, 0.05));
    glyph([EMBLEM, [[0.5, 0.6], [0.5, 0.06]], [[0.36, 0.62], [0.64, 0.62]], [[0.16, 0.04], [0.84, 0.04]]], d0 - 0.58, "blue", 0.37, 0.07);
  });
}

/** The mark's bold letters as convex pieces, 0.57 m tall. */
const ringOf = (outer: readonly Pt[], inner: readonly Pt[]): Pt[][] => outer.slice(1).map((p, i): Pt[] => [outer[i]!, p, inner[i + 1]!, inner[i]!]);
export const LETTERS: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  ringOf([[0.47, 0.4], [0.45, 0.49], [0.35, 0.57], [0.13, 0.57], [0, 0.44], [0, 0.13], [0.13, 0], [0.35, 0], [0.45, 0.08], [0.47, 0.17]], [[0.34, 0.4], [0.335, 0.43], [0.3, 0.46], [0.17, 0.46], [0.125, 0.41], [0.125, 0.16], [0.17, 0.11], [0.3, 0.11], [0.335, 0.14], [0.34, 0.17]]),
  [box([0, 0.125], [0, 0.57]), ...ringOf([[0.125, 0.57], [0.35, 0.57], [0.46, 0.48], [0.46, 0.34], [0.36, 0.25], [0.125, 0.25]], [[0.125, 0.47], [0.3, 0.47], [0.335, 0.44], [0.335, 0.385], [0.3, 0.35], [0.125, 0.35]]), [[0.19, 0.25], [0.33, 0.25], [0.48, 0], [0.335, 0]]],
  [box([0, 0.125], [0, 0.57]), box([0.345, 0.47], [0, 0.57]), box([0.125, 0.345], [0.235, 0.34])],
];
/** The CRH mark behind the saloon: its swoosh toward the nose, the letters behind it. */
function mark(m: MeshBuilder, X: At, s: number, run: boolean): void {
  m.scope("CRH mark", () => {
    const at = (d: number): number => d - JOIN;
    // the swoosh: three tapering blades fanning down from one head
    const blade = (pts: ReadonlyArray<readonly [number, number, number]>): void => {
      for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i]!, pts[i + 1]!]; paint(m, X, s, "blue", [[at(a[0]), a[1]], [at(b[0]), b[1]], [at(b[0] + b[2]), b[1]], [at(a[0] + a[2]), a[1]]], 0.005); }
    };
    blade([[22.4, 1.98, 0.04], [22.46, 2.22, 0.13], [22.58, 2.47, 0.19], [22.75, 2.66, 0.2], [22.92, 2.8, 0.14]]);
    blade([[22.62, 1.98, 0.04], [22.67, 2.18, 0.13], [22.81, 2.41, 0.17], [22.98, 2.59, 0.15]]);
    blade([[22.85, 2.03, 0.04], [22.89, 2.18, 0.11], [23.0, 2.33, 0.14], [23.11, 2.43, 0.14]]);
    blade([[23.15, 2.33, 0.12], [23.21, 2.46, 0.15], [23.17, 2.62, 0.16], [23.03, 2.75, 0.17]]);
    const d0 = 23.5, w = 1.67;
    LETTERS.forEach((pieces, k) => { for (const q of pieces) paint(m, X, s, "letterBlack", q.map(([u, v]): Pt => [at(run ? d0 + k * 0.6 + u : d0 + w - k * 0.6 - u), 2.06 + v]), 0.005); });
  });
}

// ---------------------------------------------------------------------------
// roof

export const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

/** An air-conditioning unit from d0 (its round front) to d1: a smooth dome, then the slab with its grille and slots falling to the end. */
function airUnit(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const e = Math.sign(d1 - d0), L = Math.abs(d1 - d0), C = BODY.C;
  // [from the front, top, half width of the top, of its chamfer, of the foot]
  const S: ReadonlyArray<readonly [number, number, number, number, number]> = [[0, C - 0.02, 0.15, 0.27, 0.4], [0.35, C + 0.06, 0.36, 0.52, 0.68], [1.0, C + 0.16, 0.48, 0.68, 0.86], [1.9, C + 0.255, 0.54, 0.75, 0.94], [2.9, C + 0.265, 0.56, 0.78, 0.98], [3.0, C + 0.235, 0.56, 0.79, 0.98], [L - 0.25, C + 0.075, 0.56, 0.79, 0.98], [L, C - 0.03, 0.54, 0.76, 0.96]];
  const at = (d: number): readonly [number, number, number, number, number] => {
    let i = 0;
    while (i + 2 < S.length && S[i + 1]![0] < d) i++;
    const [p, q] = [S[i]!, S[i + 1]!], t = (d - p[0]) / (q[0] - p[0]), k = (n: 1 | 2 | 3 | 4): number => p[n] + (q[n] - p[n]) * t;
    return [d, k(1), k(2), k(3), k(4)];
  };
  const ring = (q: readonly [number, number, number, number, number]): Vec3[] => {
    const h = q[1] - C, d = d0 + e * q[0];
    return [[d, q[1], 0], [d, q[1] - 0.01, q[2]], [d, Math.max(roofY(q[3]) - 0.01, C + h * 0.66 - 0.02), q[3]], [d, roofY(q[4]) - 0.05, q[4]]];
  };
  const on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  m.scope("air unit", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < S.length; i++) {
        const a = ring(S[i]!), b = ring(S[i + 1]!);
        for (let k = 0; k < 3; k++) m.facets("roofG", [on(a[k]!, s), on(b[k]!, s), on(b[k + 1]!, s), on(a[k]!, s), on(b[k + 1]!, s), on(a[k + 1]!, s)], [0, k < 2 ? 1 : 0.4, s * k * 0.4]);
      }
      const g = (d: number, t: number, k: number, lift: number): Vec3 => { const a = ring(at(d)), [p, q] = [a[k]!, a[k + 1]!]; return [X(d0 + e * d), p[1] + (q[1] - p[1]) * t + lift, s * (p[2] + (q[2] - p[2]) * t + (k > 0 ? lift : 0))]; };
      const quad = (mat: string, da: number, db: number, k: number, ta: number, tb: number, lift: number): void => m.facets(mat, [g(da, ta, k, lift), g(db, ta, k, lift), g(db, tb, k, lift), g(da, ta, k, lift), g(db, tb, k, lift), g(da, tb, k, lift)], [0, 1, k > 0 ? s : 0]);
      // the grille across the slab's front, its bars, the slots behind it and in the flanks
      quad("louvreDark", 3.06, 3.85, 0, 0.3, 0.96, 0.01);
      for (let i = 1; i < 6; i++) quad("roofG", 3.06 + i * 0.13 - 0.018, 3.06 + i * 0.13 + 0.018, 0, 0.3, 0.96, 0.02);
      for (let i = 0; i < 4; i++) quad("louvreDark", 4.15 + i * 0.27, 4.2 + i * 0.27, 0, 0.62, 0.9, 0.01);
      for (let i = 0; i < 7; i++) quad("louvreDark", 3.2 + i * 0.27, 3.25 + i * 0.27, 1, 0.35, 0.7, 0.01);
      for (const d of [2.95, 4.0]) quad("seam", d - 0.01, d + 0.01, 1, 0.02, 0.98, 0.006);
    }
  });
}

/** The well's side and its dome over the roof, half a section at the dome's end [z, height over the foot]: crown, shoulder, wall, foot. */
const SECTION: readonly Pt[] = [[0, 0.7], [0.3, 0.69], [0.58, 0.655], [0.82, 0.585], [1.0, 0.475], [1.09, 0.32], [1.14, 0.14], [1.16, 0]];
/** The dome by d: its half width and height as shares of that section. */
const DOME: ReadonlyArray<readonly [number, number, number]> = [[12.95, 0.12, 0.05], [13.15, 0.38, 0.26], [13.6, 0.6, 0.5], [14.3, 0.77, 0.7], [15.2, 0.89, 0.86], [16.2, 0.96, 0.95], [17.3, 1, 0.99], [18.55, 1, 1]];
const WELL_FRONT = 18.55, WELL_END = MID_BODY - 0.12, FLOOR_Z = 1.0;
/** The walls' top edge over the car's end [d, height]: level, with a low notch for reaching in. */
const WALL: readonly Pt[] = [[WELL_FRONT, 4.13], [19.95, 4.12], [20.3, 3.96], [20.95, 3.96], [21.3, 4.12], [WELL_END - 0.35, 4.12], [WELL_END, 4.03]];
/** The dome and the well behind it; `kz` its width on a narrower body whose roof is the same arc drawn in, `shell` its paint. */
export function well(m: MeshBuilder, X: At, kz = 1, shell = "white"): void {
  const foot = roofY(SECTION[7]![0]) - 0.04, on = (d: number, y: number, z: number): Vec3 => [X(d), y, z * kz], e = Math.sign(X(0) - X(1));
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("dome", () => {
    const at = (u: number, d: number): Vec3 => {
      const [, w, h] = DOME.find((q) => Math.abs(q[0] - d) < 1e-6)!, p = SECTION[u]!, base = roofY(SECTION[7]![0] * w) - 0.04, over = (3.86 + (foot + 0.7 - 3.86) * h - base) / 0.7;
      return [d, base + p[1] * over, p[0] * w * kz];
    };
    putSkin(m, X, cutSkin({ rows: DOME.map((q) => q[0]), cols: () => [0, 1, 2, 3, 4, 5, 6, 7], at }, shell, []), () => 3.2);
    // its rear face slopes into the well, with the camera's dark window
    const top = SECTION.slice(0, 5).map(([z, y]): Pt => [z, foot + y]), back = 19.05, face = (z: number, t: number, y: number, lift: number): Vec3 => on(WELL_FRONT + (back - WELL_FRONT) * t + lift, y, z);
    for (const s of [1, -1]) for (let i = 0; i + 1 < top.length; i++) { const [a, b] = [top[i]!, top[i + 1]!]; quad(shell, on(WELL_FRONT, a[1], s * a[0]), on(WELL_FRONT, b[1], s * b[0]), face(s * b[0], 1, WELL, 0), face(s * a[0], 1, WELL, 0), [-e, 1, 0]); }
    const yAt = (t: number): number => foot + 0.7 + (WELL - foot - 0.7) * t;
    quad("louvreDark", face(-0.2, 0.3, yAt(0.3), 0.03), face(0.2, 0.3, yAt(0.3), 0.03), face(0.2, 0.62, yAt(0.62), 0.03), face(-0.2, 0.62, yAt(0.62), 0.03), [-e, 1, 0]);
  });
  m.scope("well", () => {
    // the floor, its closed end over the joint, the side walls: outside, top edge, inside
    const f = 19.05;
    quad("wellFloor", on(f, WELL, 1.02), on(WELL_END, WELL, 1.02), on(WELL_END, WELL, -1.02), on(f, WELL, -1.02), [0, 1, 0]);
    const ez = [0, 0.4, 0.75, 1.02];
    for (const s of [1, -1]) for (let i = 0; i + 1 < ez.length; i++) quad(shell, on(WELL_END, WELL, s * ez[i]!), on(WELL_END, WELL, s * ez[i + 1]!), on(WELL_END, roofY(ez[i + 1]!) - 0.02, s * ez[i + 1]!), on(WELL_END, roofY(ez[i]!) - 0.02, s * ez[i]!), [-e, 0, 0]);
    // the wall's outside follows the dome's section up to its top edge
    const outer = SECTION.slice(4).map(([z, y]): Pt => [z, foot + y]).reverse();
    const zAt = (y: number): number => { for (let i = 0; i + 1 < outer.length; i++) { const [a, b] = [outer[i]!, outer[i + 1]!]; if (y <= b[1] + 1e-9) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return outer[outer.length - 1]![0]; };
    const T = 0.05;
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < WALL.length; i++) {
        const [a, b] = [WALL[i]!, WALL[i + 1]!], cols = [0, 0.3, 0.6, 1];
        const p = (q: Pt, k: number): Vec3 => { const y = foot + (q[1] - foot) * k; return on(q[0], y, s * zAt(y)); };
        for (let k = 0; k + 1 < cols.length; k++) quad(shell, p(a, cols[k]!), p(b, cols[k]!), p(b, cols[k + 1]!), p(a, cols[k + 1]!), [0, 0.3, s]);
        const inner = (q: Pt): Vec3 => on(q[0], q[1], s * (zAt(q[1]) - T)), low = (q: Pt): Vec3 => on(q[0], WELL, s * FLOOR_Z);
        quad(shell, p(a, 1), p(b, 1), inner(b), inner(a), [0, 1, 0]);
        quad("wallInside", inner(a), inner(b), low(b), low(a), [0, 0, -s]);
      }
      // the wall's end, round its bowed outside, and down to the floor plate's end
      const q = WALL[WALL.length - 1]!, z = zAt(q[1]), z0 = ez[3]!;
      const rim: Vec3[] = [on(WELL_END, roofY(z0) - 0.02, s * z0), ...[0, 0.3, 0.6, 1].map((k): Vec3 => { const y = foot + (q[1] - foot) * k; return on(WELL_END, y, s * zAt(y)); }), on(WELL_END, q[1], s * (z - T)), on(WELL_END, WELL, s * FLOOR_Z)];
      const cap = rim.slice(0, -1).flatMap((a, i): Vec3[] => (i + 2 < rim.length ? [rim[rim.length - 1]!, a, rim[i + 1]!] : []));
      m.facets(shell, cap, [-e, 0, 0]);
      // the joint between the dome and the walls, the dark line under their foot
      const seam = outer.map(([z0, y]): Pt => [z0, y]);
      for (let k = 0; k + 1 < seam.length; k++) { const [a, b] = [seam[k]!, seam[k + 1]!]; quad("hatchSeam", on(WELL_FRONT - 0.008, a[1], s * (a[0] + 0.004)), on(WELL_FRONT + 0.008, a[1], s * (a[0] + 0.004)), on(WELL_FRONT + 0.008, b[1] + 0.003, s * (b[0] + 0.004)), on(WELL_FRONT - 0.008, b[1] + 0.003, s * (b[0] + 0.004)), [0, 0.3, s]); }
      const line: Pt[] = [...DOME.slice(1).map(([d, w]): Pt => [d, SECTION[7]![0] * w]), [WELL_END, SECTION[7]![0]]];
      for (let i = 0; i + 1 < line.length; i++) {
        const p = [line[i]!, line[i + 1]!].map(([d, w]): Vec3[] => [on(d, roofY(w - 0.005) + 0.006, s * (w - 0.005)), on(d, roofY(w + 0.02) + 0.006, s * (w + 0.02))]);
        quad("hatchSeam", p[0]![0]!, p[1]![0]!, p[1]![1]!, p[0]![1]!, [0, 1, s]);
      }
    }
  });
}
/** Behind the arm in the well: the breaker, the insulators with their red bars, the arrester and the cable over the joint. */
export function pantographGear(m: MeshBuilder, X: At): void {
  const E = MID_BODY, T = WELL, post = (d: number, z: number, h: number, mat: string, r = 0.06): void => {
    m.rod(mat, [X(E - d), T - 0.01, z], [X(E - d), T + h, z], r * 0.6, 6);
    for (let k = 0; k < 3; k++) m.rod(mat, [X(E - d), T + 0.05 + (k * (h - 0.07)) / 3, z], [X(E - d), T + 0.085 + (k * (h - 0.07)) / 3, z], r, 8);
  };
  const wire = (a: Vec3, b: Vec3, r = 0.016, mat = "wiperArm"): void => m.rod(mat, [X(E - a[0]), T + a[1], a[2]], [X(E - b[0]), T + b[1], b[2]], r, 5);
  m.scope("gear", () => {
    // two red bars, each on its pair of pale insulators
    for (const [z, a, b] of [[-0.72, 1.5, 2.55], [0.66, 0.35, 2.35]] as const) {
      post(a, z, 0.24, "insulatorPale");
      post(b, z, 0.24, "insulatorPale");
      wire([a - 0.05, 0.255, z], [b + 0.05, 0.255, z], 0.022, "insulatorRed");
    }
    post(2.9, -0.3, 0.3, "insulatorBlue", 0.075);
    post(0.5, -0.05, 0.3, "insulatorBlue", 0.075);
    // the arrester on its round plate
    m.prism("insulatorPale", ngon(12, 0.22, 0, X(E - 2.95), 0.45), T - 0.01, T + 0.025);
    post(2.95, 0.45, 0.32, "insulatorBrown", 0.14);
    // the breaker lying on its plate
    block(m, "insulatorPale", ...span(X(E - 1.25), X(E - 0.45)), T - 0.01, T + 0.02, -0.72, -0.22);
    block(m, "wiperArm", ...span(X(E - 0.9), X(E - 0.68)), T + 0.02, T + 0.36, -0.57, -0.33);
    m.rod("wiperArm", [X(E - 0.9), T + 0.27, -0.45], [X(E - 1.35), T + 0.27, -0.45], 0.05, 6);
    for (let k = 0; k < 4; k++) m.rod("insulatorBrown", [X(E - 0.95 - k * 0.1), T + 0.27, -0.45], [X(E - 1.0 - k * 0.1), T + 0.27, -0.45], 0.1, 8);
    // the cable's sealing ends and the disconnector
    for (const [a, b, mat] of [[0.55, 1.15, "insulatorPale"], [1.45, 1.85, "insulatorPale"]] as const) m.rod(mat, [X(E - a), T + 0.12, (a - 0.55) * 0.1 - 0.02], [X(E - b), T + (a > 1 ? 0.3 : 0.05), a > 1 ? -0.15 : 0.05], 0.06, 7);
    block(m, "wiperArm", ...span(X(E - 2.35), X(E - 1.98)), T - 0.014, T + 0.03, -0.3, 0.42);
    post(2.17, -0.17, 0.26, "insulatorPale");
    post(2.17, 0.27, 0.26, "insulatorPale");
    post(1.9, -0.18, 0.4, "insulatorRed", 0.05);
    wire([2.17, 0.27, -0.17], [2.17, 0.27, 0.27], 0.02);
    wire([1.9, 0.4, -0.18], [2.17, 0.26, -0.17]);
    wire([1.35, 0.27, -0.45], [1.5, 0.25, -0.72]);
    wire([2.6, 0.255, -0.72], [2.9, 0.3, -0.3]);
    wire([2.9, 0.3, -0.3], [3.75, 0.36, -0.3]);
    wire([2.95, 0.32, 0.45], [3.75, 0.34, 0.3]);
    wire([2.35, 0.26, 0.66], [2.17, 0.27, 0.27]);
    // the cable round the floor to the car's end
    const run: readonly Vec3[] = [[1.88, 0.03, -0.1], [1.75, 0.03, 0.55], [1.3, 0.03, 0.78], [0.75, 0.03, 0.62], [0.25, 0.03, 0.1]];
    for (let i = 0; i + 1 < run.length; i++) wire(run[i]!, run[i + 1]!, 0.028);
    // the coiled bridge over the joint stands on a post of its own
    post(0.22, -0.32, 0.3, "insulatorPale");
    wire([0.22, 0.3, -0.32], [0.45, 0.36, -0.45]);
  });
}
/** Aerials along the crown, and the pairs of small dark vents over the shoulder at a car's ends. */
export function roofSmalls(m: MeshBuilder, X: At, aerials: readonly number[], vents: readonly number[]): void {
  m.scope("aerials", () => {
    for (const d of aerials) {
      m.loft("wiperArm", ngon(6, 0.075, 0, X(d), 0), BODY.C - 0.02, ngon(6, 0.03, 0, X(d), 0), BODY.C + 0.03, false);
      m.loft("wiperArm", ngon(6, 0.03, 0, X(d), 0), BODY.C + 0.03, ngon(6, 0.012, 0, X(d), 0), BODY.C + 0.11, true);
    }
  });
  m.scope("roof vents", () => {
    for (const s of [1, -1]) for (const d of vents) {
      paint(m, X, s, "seam", rect(d - 0.06, d + 0.78, 3.51, 3.69), 0.006);
      for (const [a, b] of [[0, 0.28], [0.36, 0.72]] as const) paint(m, X, s, "louvreDark", rect(d + a, d + b, 3.53, 3.67), 0.01);
    }
  });
}

/** The gutter over each door, and the leaf's head over the shoulder, on the roof's arc. */
export function gutters(m: MeshBuilder, X: At, s: number, doors: readonly Pt[]): void {
  m.scope("gutters", () => {
    for (const [a, b] of doors) {
      paint(m, X, s, "seam", rect(a - 0.12, b + 0.12, 3.55, 3.58), 0.02);
      paint(m, X, s, "white", rect(a + 0.04, b - 0.04, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
      for (const r of [rect(a, a + 0.04, DOOR[1], DOOR_TOP), rect(b - 0.04, b, DOOR[1], DOOR_TOP), rect(a + 0.04, b - 0.04, DOOR_TOP - 0.045, DOOR_TOP)]) paint(m, X, s, "rubber", r, 0.006);
    }
  });
}
/** The displays' panes, two lines of orange text on each. */
export function displays(m: MeshBuilder, X: At, s: number, panes: readonly Pt[]): void {
  m.scope("displays", () => {
    for (const [a, b] of panes) {
      paint(m, X, s, "display", rect(a, b, PANE_Y[0], PANE_Y[1]), 0.008);
      for (const [q, y, w] of [[0.06, 2.52, 0.14], [0.29, 2.52, 0.13], [0.15, 2.43, 0.2]] as const) paint(m, X, s, "displayText", rect(a + q, a + q + w, y, y + 0.045), 0.012);
    }
  });
}

/** Everything the bodies carry besides the kit's own; `turned` an intermediate car standing the other way round, `plain` one without the pantograph's roof. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number; trucks: readonly number[] }, turned = false, plain = false): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0;
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((a, b) => a - b);
  skirts(m, X, L, trucks);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    // the train's left side seen from its cab, or this car's own front
    const left = s * Math.sign(X(0) - X(1)) < 0, slits = (d: number): number[] => [0, 0.34, 0.68].map((q) => d + q);
    m.scope("skirt marks", () => skirtMarks(m, X, s, L, car.end
      ? { joints: [9.3, 11.07, 12.5, 14.1, 15.82, 16.8, 17.85, 19.05].map((d) => d - JOIN), louvres: left ? [] : [tip(14.2, 14.98), tip(15.0, 15.72), tip(15.9, 16.72), tip(18.2, 18.95)], slits: slits(8.05 - JOIN), hatch: 9.95 - JOIN }
      : { joints: [6.6, 7.9, 9.2, 10.5, 11.8, 13.1, 14.6, 16.1, 17.6], louvres: left ? [] : [[11.9, 12.5], [12.55, 13.05], [13.55, 14.25]], slits: slits(15.0) }));
    gutters(m, X, s, car.end ? [END_DOOR] : MID_DOORS);
    if (!car.end && left) paint(m, X, s, "darkField", box(LEFT_FIELD, FIELD_Y), 0.003);
    displays(m, X, s, car.end ? [END_DISPLAY] : MID_DISPLAYS);
    if (!car.end) return;
    name(m, X, s, left);
    mark(m, X, s, left);
  });
  m.scope("roof", () => {
    if (car.end) {
      airUnit(m, X, 19.0 - JOIN, 24.75 - JOIN);
      roofSmalls(m, X, [8.9, 10.7, 12.6, 14.67, 15.6, 17.32].map((d) => d - JOIN), [22.0 - JOIN]);
    } else {
      airUnit(m, X, 6.0, 0.25);
      roofSmalls(m, X, [], [2.2]);
      if (plain) { airUnit(m, X, MID_BODY - 6.0, MID_BODY - 0.25); return; }
      well(m, X);
      pantographGear(m, X);
    }
  });
}
