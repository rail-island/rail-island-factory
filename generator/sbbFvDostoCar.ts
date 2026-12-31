// The FV-Dosto's cars behind the nose (sbbFvDostoNose.ts): the end car and the intermediate car - the
// curved upper windows, the red carried back over the lowered roof, the black sweep, the doors' blue
// heads, lockers, displays and vents, the wheel arches, the raised roof behind the pantograph's place,
// the underframe and the bogies. The two sides differ: the right one is measured on 502 403 at Velim
// (both cars), the left one on 502 203 (both cars) and
// 502 405 (assets/sbb-fv-dosto/SOURCES.md).
//
// Every table holds the real train's metres behind the coupling plane; `END_AT` and `MID_AT` place them on
// the model's cars, which are 26.8 m and 25.0 m over the couplers (the real ones 25.6 m and 24.9 m).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { EMBLEM } from "./sbbKissNose.ts";
import { areaOf, between, cutCell, fit, line, rect, rounded, type Field, type Fitted } from "./atWestbahnKissPaint.ts";
import { BODY, CAB_C, JOIN, lowered, ROOF, sweepAt, WHITE } from "./sbbFvDostoNose.ts";

type At = (d: number) => number;
export const END_LENGTH = 26.8, MID_LENGTH = 25.0;
export const GAP = 0.25;
/** A real place on the end car (the cab and the leading bogie true, the rest over 1.2 m more) and on the intermediate car. */
export const END_AT = (d: number): number => (d <= 6.7 ? d : d >= 20.7 ? d + 1.2 : 6.7 + (d - 6.7) * (15.2 / 14));
export const MID_AT = (d: number): number => 12.5 + (d - 12.45) * 1.0082;
/** A span moved with its middle, its width true. */
const moved = (at: At, [a, b]: Pt): Pt => { const c = at((a + b) / 2), h = (b - a) / 2; return [c - h, c + h]; };

// ---------------------------------------------------------------------------
// the layout: [middle, width] of the windows, spans of everything else

export const DOOR_Y: Pt = [0.53, 2.62];
/** The leaf's blue head over the red, its pill window. */
const HEAD = 2.85;
export const LEAF_GLASS = { y: [1.15, 2.26], w: 0.35 } as const;
export const LOWER_Y: Pt = [1.17, 1.95];
export const UPPER_Y: Pt = [3.15, 3.88];
export const END_BOGIES: Pt = [5.2, 23.42];
export const MID_BOGIES: Pt = [3.42, 21.58];
export const BOGIE = { half: 1.25, r: 0.46 } as const;
const ARCH = BOGIE.half + BOGIE.r + 0.25;
/** The raised roof's front end behind the pantograph's place on the end car: its foot and top. */
export const HUMP: Pt = [7.37, 7.95];

const span = (at: At, w: readonly Pt[]): Pt[] => w.map(([c, l]) => moved(at, [c - l / 2, c + l / 2]));
const WIDE = 1.33, NARROW = 0.97;
const ups = (at: At, wide: readonly number[], narrow: readonly number[]): Pt[] => span(at, [...wide.map((c): Pt => [c, WIDE]), ...narrow.map((c): Pt => [c, NARROW])]);
interface Sides { right: readonly Pt[]; left: readonly Pt[] }
export const END_DOORS: readonly Pt[] = [[8.64, 10.3], [18.16, 19.82]].map((d) => moved(END_AT, d as unknown as Pt));
export const MID_DOORS: readonly Pt[] = [[5.86, 7.52], [17.38, 19.04]].map((d) => moved(MID_AT, d as unknown as Pt));
export const END_UPPER: Sides = {
  right: ups(END_AT, [11.315, 13.32, 15.34, 17.335, 21.4, 23.405], [9.405, 19.205]),
  left: ups(END_AT, [9.55, 11.4, 13.22, 15.0, 16.79, 21.53, 23.35], [18.39, 19.87]),
};
export const END_LOWER: Sides = {
  right: span(END_AT, [[12.315, 1.31], [14.325, 1.31], [16.385, 0.75]]),
  left: span(END_AT, [[11.82, 1.3], [13.63, 1.28], [15.05, 0.75]]),
};
/** The intermediate car is point-symmetric upstairs: its left side is the right one turned end for end. */
const MID_WIDE: readonly number[] = [2.49, 4.29, 9.06, 10.87, 12.685, 14.49, 16.285, 18.075, 20.745, 22.55], MID_NARROW: readonly number[] = [5.905, 7.46];
const opposite = (l: readonly number[]): number[] => l.map((c) => 24.9 - c);
export const MID_UPPER: Sides = { right: ups(MID_AT, MID_WIDE, MID_NARROW), left: ups(MID_AT, opposite(MID_WIDE), opposite(MID_NARROW)) };
export const MID_LOWER: Sides = {
  right: span(MID_AT, [[9.3, WIDE], [11.1, WIDE], [12.9, WIDE], [14.3, 0.76], [15.7, 0.76]]),
  left: span(MID_AT, [[9.36, WIDE], [11.1, WIDE], [12.95, WIDE], [14.25, 0.76]]),
};

/** What the sides carry: lockers and service doors (outlines), vents, louvres, displays, hatches; [d0, d1, y0, y1]. */
type Box = readonly [number, number, number, number];
interface Fittings { lockers: Box[]; hatches: Box[]; vents: Box[]; louvres: Box[]; displays: Box[]; lamps: Box[]; tall: Box[]; logo: number; number: [number, number] }
const END_RIGHT: Fittings = {
  lockers: [[4.85, 5.65, 2.32, 2.74], [5.75, 6.65, 1.14, 2.95], [22.75, 23.88, 1.15, 2.31], [23.92, 25.08, 1.15, 2.31]],
  hatches: [[2.42, 2.72, 1.41, 1.65], [10.8, 11.1, 1.38, 1.67], [17.3, 17.65, 1.38, 1.67]],
  vents: [[4.96, 5.54, 2.42, 2.64], [6.0, 6.45, 2.58, 2.81], [5.97, 6.42, 1.4, 1.62], [21.33, 22.08, 1.34, 1.6]],
  louvres: [[22.98, 23.65, 1.36, 2.12]], displays: [[6.05, 6.37, 1.87, 2.2], [21.35, 22.15, 1.72, 2.32]], lamps: [],
  tall: [[24.4, 24.95, 2.74, 3.72]], logo: 17.55, number: [16.7, 0.76],
};
const END_LEFT: Fittings = {
  lockers: [[5.8, 6.68, 1.14, 3.03], [20.8, 21.9, 1.15, 2.35], [22.9, 23.98, 1.15, 2.35], [24.02, 25.0, 1.15, 2.35]],
  hatches: [[2.42, 2.72, 1.41, 1.65], [17.36, 17.76, 1.39, 1.7]],
  vents: [[5.97, 6.52, 2.62, 2.86]], louvres: [[5.97, 6.52, 1.32, 1.86], [24.22, 24.8, 1.3, 2.02]],
  displays: [[4.72, 5.6, 1.66, 2.4], [23.2, 23.6, 1.8, 2.15]], lamps: [[16.25, 16.65, 1.61, 1.93]],
  tall: [], logo: 10.75, number: [4.05, 0.98],
};
const MID_RIGHT: Fittings = {
  lockers: [[0.65, 1.8, 1.17, 2.31], [1.9, 2.95, 1.17, 2.31], [3.95, 5.05, 1.17, 2.31], [22.05, 22.65, 1.17, 2.31], [22.7, 24.4, 1.17, 2.31]],
  hatches: [[8.07, 8.42, 1.4, 1.68], [16.62, 16.95, 1.4, 1.68]],
  vents: [[2.1, 2.7, 1.35, 1.62], [4.15, 4.8, 1.4, 1.75], [20.67, 21.4, 1.35, 1.64]], louvres: [[0.9, 1.5, 1.3, 2.05]], displays: [[2.15, 2.65, 1.85, 2.15], [20.65, 21.45, 1.77, 2.35]], lamps: [],
  tall: [[23.6, 24.3, 2.76, 3.72]], logo: 16.95, number: [16.3, 0.76],
};
const MID_LEFT: Fittings = {
  lockers: [[0.5, 1.95, 1.17, 2.31], [2.0, 3.15, 1.17, 2.31], [19.95, 21.1, 1.17, 2.31], [21.9, 23.0, 1.17, 2.31], [23.05, 24.05, 1.17, 2.31]],
  hatches: [[16.52, 16.98, 1.39, 1.7]],
  vents: [[3.73, 4.5, 1.34, 1.64]], louvres: [[23.25, 23.85, 1.3, 2.02]], displays: [[3.78, 4.58, 1.72, 2.34]], lamps: [[15.38, 15.84, 1.61, 1.93]],
  tall: [[0.35, 1.05, 2.75, 3.72]], logo: 8.45, number: [8.0, 0.76],
};

// ---------------------------------------------------------------------------
// painting the side

/** The side's half width by height at the full roof: upright, then the measured curve. */
const SIDE: readonly Pt[] = [[BODY.B, BODY.W], [BODY.S, BODY.W], ...ROOF.map(([z, y]): Pt => [y, z]), [BODY.C, 0.01]];
const facing = (i: number): Pt => { const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
const zAt = (y: number): number => edgeAt(SIDE, y);
/** The end car's crown by d. */
export const crownAt = (d: number): number => edgeAt([[HUMP[0], CAB_C], [HUMP[1], BODY.C]], d);
/** The height on the full roof that the lowered one's height y stands for at crown c. */
const raised = (y: number, c: number): number => { let a = y, b: number = BODY.C; for (let i = 0; i < 30; i++) { const q = (a + b) / 2; if (lowered(q, c) < y) a = q; else b = q; } return (a + b) / 2; };

/**
 * Fields on the chart (d, height on the full roof) laid `proud` off side s, over the kit's shell facet for
 * facet: `ds` are the shell's own stations where the roof changes. Where no field lies the body's paint shows.
 */
function lay(m: MeshBuilder, X: At, s: number, fields: readonly Fitted[], ds: readonly number[], crown: At, top: number, proud: number): void {
  const found = new Map<string, Vec3[]>();
  const put = (mat: string, pts: readonly Vec3[]): void => {
    if (mat === "") return;
    const list = found.get(mat) ?? [];
    for (let k = 1; k + 1 < pts.length; k++) list.push(pts[0]!, pts[k]!, pts[k + 1]!);
    found.set(mat, list);
  };
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, n0 = foldAt(i), n1 = foldAt(i + 1);
    if (y0 > top - 1e-6) break;
    for (let j = 0; j + 1 < ds.length; j++) {
      const [a, b] = [ds[j]!, ds[j + 1]!], [ca, cb] = [crown(a), crown(b)];
      const P = (d: number, c: number, y: number, z: number, n: Pt): Vec3 => [X(d), lowered(y, c) + n[0] * proud, s * (z + n[1] * proud)];
      const corner: Vec3[] = [P(a, ca, y0, z0, n0), P(b, cb, y0, z0, n0), P(b, cb, y1, z1, n1), P(a, ca, y1, z1, n1)];
      const cells: Array<[Pt[], Vec3[]]> = Math.abs(ca - cb) < 1e-9 || y1 <= 3.88 ? [[rect(a, b, y0, y1), corner]]
        : [[[[a, y0], [b, y0], [b, y1]], [corner[0]!, corner[1]!, corner[2]!]], [[[a, y0], [b, y1], [a, y1]], [corner[0]!, corner[2]!, corner[3]!]]];
      for (const [cell, p] of cells) cutCell(cell, fields, "", (mat, poly) => {
        if (Math.abs(areaOf(poly)) < 4e-7) return;
        put(mat, poly.map(([d, y]): Vec3 => {
          if (p.length === 4) {
            const t = (d - a) / (b - a), k = (y - y0) / (y1 - y0), lo = p[0]!, hi = p[3]!;
            return [X(a + (b - a) * t), lo[1] + (hi[1] - lo[1]) * k, lo[2] + (hi[2] - lo[2]) * k];
          }
          const area = areaOf(cell), k1 = areaOf([cell[0]!, [d, y], cell[2]!]) / area, k2 = areaOf([cell[0]!, cell[1]!, [d, y]]) / area, k0 = 1 - k1 - k2;
          return [0, 1, 2].map((q) => p[0]![q]! * k0 + p[1]![q]! * k1 + p[2]![q]! * k2) as unknown as Vec3;
        }));
      });
    }
  }
  for (const [mat, list] of found) for (let i = 0; i < list.length; i += 3) m.facets(mat, [list[i]!, list[i + 1]!, list[i + 2]!], [0, 0.5, s]);
}
const one = (mat: string, ...polys: Pt[][]): Field => ({ mat, parts: polys });
/** A rectangle with its corners cut at r. */
const nipped = (a: number, b: number, y0: number, y1: number, r: number): Pt[] => [[a + r, y0], [b - r, y0], [b, y0 + r], [b, y1 - r], [b - r, y1], [a + r, y1], [a, y1 - r], [a, y0 + r]];
const ring = ([a, b, y0, y1]: Box, r: number, w: number): Pt[][] => { const p = nipped(a, b, y0, y1, r); return line([...p, p[0]!], w); };
/** The ring in as few pieces as show: four bars, for small square lids. */
const bars = ([a, b, y0, y1]: Box, w: number): Pt[][] => [rect(a, b, y0, y0 + w), rect(a, b, y1 - w, y1), rect(a, a + w, y0 + w, y1 - w), rect(b - w, b, y0 + w, y1 - w)];

/** Everything flat on one side, the first field on top. */
function fieldsOf(end: boolean, left: boolean, length: number): Field[] {
  const f: Field[] = [], at = end ? END_AT : MID_AT, F = end ? (left ? END_LEFT : END_RIGHT) : left ? MID_LEFT : MID_RIGHT;
  const box = ([a, b, y0, y1]: Box): Box => { const p = moved(at, [a, b]); return [p[0], p[1], y0, y1]; };
  const [upper, doors] = [end ? END_UPPER : MID_UPPER, end ? END_DOORS : MID_DOORS];
  const w = left ? upper.left : upper.right;
  f.push(one("upperGlass", ...w.map(([a, b]) => nipped(a + 0.045, b - 0.045, UPPER_Y[0] + 0.045, UPPER_Y[1] - 0.045, 0.05))));
  f.push(one("frameBlack", ...w.map(([a, b]) => rounded(a, b, UPPER_Y[0], UPPER_Y[1], 0.12))));
  // the doors' blue heads between their dark reveals
  f.push(one("blue", ...doors.map(([a, b]) => rect(a, b, DOOR_Y[1] + 0.002, HEAD))));
  // displays: a dark pane in a white lid
  const D = F.displays.map(box);
  f.push(one("displayG", ...D.map(([a, b, y0, y1]) => rect(a + (b - a) * 0.15, b - (b - a) * 0.15, y0 + (y1 - y0) * 0.26, y1 - (y1 - y0) * 0.16))), one("seam", ...D.flatMap((b) => ring(b, 0.05, 0.014))));
  f.push(one("lampOval", ...F.lamps.map(box).map(([a, b, y0, y1]) => rounded(a, b, y0, y1, 0.13))));
  // vents: a dark mesh; louvres: pale slats over the dark; the tall ones run up into the roof
  const V = F.vents.map(box), L = F.louvres.map(box), T = F.tall.map(box);
  f.push(one("mesh", ...V.map(([a, b, y0, y1]) => rect(a, b, y0, y1))));
  f.push(one("slat", ...L.flatMap(([a, b, y0, y1]) => { const n = Math.round((y1 - y0) / 0.09); return Array.from({ length: n }, (_, k) => rect(a, b, y0 + ((k + 0.42) * (y1 - y0)) / n, y0 + ((k + 1) * (y1 - y0)) / n)); })));
  f.push(one("slot", ...L.map(([a, b, y0, y1]) => rect(a, b, y0, y1))));
  f.push(one("slat", ...T.flatMap(([a, b, y0]) => Array.from({ length: 7 }, (_, k) => rect(a + 0.05, b - 0.05, y0 + 0.08 + k * 0.125, y0 + 0.13 + k * 0.125)))), one("mesh", ...T.map(([a, b, y0, y1]) => rect(a + 0.05, b - 0.05, y0 + 0.08, y1 - 0.06))), one("seam", ...T.flatMap((b) => ring(b, 0.07, 0.014))));
  // lids: the service door and the lockers in rounded dark joints, small hatches
  f.push(one("seam", ...F.lockers.map(box).flatMap((b) => ring(b, 0.07, 0.016)), ...F.hatches.map(box).flatMap((b) => bars(b, 0.013))));
  f.push(one("seamDark", rect(end ? 7.2 : GAP + 0.01, length - GAP - 0.01, 0.985, 0.995)));
  if (end) {
    // the red carried back over the lowered roof's edge to a slanted end, a joint along it
    const hi = (d: number, y: number): Pt => [d, raised(y, crownAt(d))];
    const over: Pt[] = [hi(JOIN - 0.01, 4.125), hi(4.6, 4.165), hi(5.3, 4.2), hi(6.0, 4.225), hi(6.7, 4.235), hi(7.34, 4.24)];
    f.push(one("seam", rect(JOIN, 6.52, 3.79, 3.808)));
    const low: Pt[] = [[JOIN - 0.01, 3.56], [4.17, 3.6], [5.3, 3.66], [6.4, 3.7]];
        f.push(one("red", ...between(low, low.map((p): Pt => [p[0], 3.71])), ...between([[JOIN - 0.01, 3.709], [4.6, 3.709], [5.3, 3.709], [6.0, 3.709], [6.2, 3.709], [6.42, 3.709]], over)));
    f.push(one("black", ...between(low, [[JOIN - 0.01, sweepAt(JOIN - 0.01)], [4.17, sweepAt(4.17)], [5.3, sweepAt(5.3)], [6.4, 3.69]])));
  }
  f.push(one("white", rect(end ? JOIN - 0.01 : GAP, length - GAP, BODY.S, WHITE)));
  return f;
}

/** Text's and emblem's triangles on side s, read from outside, its left end at place d. */
function letter(m: MeshBuilder, X: At, s: number, dir: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [X(d + dir * u), y + v, s * (zAt(y + v) + proud)]), [0, 0, s]);
}

/** Lettering, the rain rails, the lit displays, the boarding steps' lamps: what stands proud of the paint. */
function marks(m: MeshBuilder, X: At, s: number, end: boolean): void {
  const e = Math.sign(X(0) - X(1)), dir = -e * s, left = dir > 0, at = end ? END_AT : MID_AT;
  const F = end ? (left ? END_LEFT : END_RIGHT) : left ? MID_LEFT : MID_RIGHT, doors = end ? END_DOORS : MID_DOORS;
  m.scope("rain rails", () => { doors.forEach(([a, b], k) => m.rod("rail", [X(a - (k ? 0.2 : 1.6)), 2.925, s * (BODY.W + 0.012)], [X(b + (k ? 1.6 : 0.35)), 2.925, s * (BODY.W + 0.012)], 0.028, 4)); });
  m.scope("logo", () => {
    const d = at(F.logo), w = 1.0, h = 0.31, y = 2.52;
    letter(m, X, s, dir, "red", [[0, 0], [w, 0], [w, h], [0, 0], [w, h], [0, h]], d, y, 0.008);
    letter(m, X, s, dir, "mark", EMBLEM.map(([u, v]): Pt => [w - 0.3 + u * 0.23, h / 2 + v * 0.23]), d, y, 0.012);
    letter(m, X, s, dir, "ink", strokeText("SBB CFF FFS", 0, 0, 0.24, 0.155, 0.06, false, 0.04), d + dir * 1.12, y + 0.035, 0.008);
  });
  m.scope("numbers", () => {
    const [d, y] = F.number, front = end && left;
    const text = end ? (left ? "94 85 0 502 405-9 CH-SBB" : "94 85 2 502 405-5") : "94 85 2 502 405-5";
    letter(m, X, s, dir, "lettering", strokeText(text, 0, 0, 0.1, 0.05, 0.018, false, 0.014), at(d), y, 0.008);
    if (front) letter(m, X, s, dir, "lettering", strokeText("RABe 502", 0, 0, 0.1, 0.05, 0.018, false, 0.014), at(d), y + 0.16, 0.008);
  });
  m.scope("door heads", () => {
    for (const [a, b] of doors) {
      const [l, r] = left ? [a, b] : [b, a];
      letter(m, X, s, dir, "mark", strokeText("2", 0, 0, 0.16, 0.1, 0, false, 0.028), l + dir * 0.12, 2.66, 0.008);
      // the pictograms: a pram, an arrow, the yellow one
      letter(m, X, s, dir, "mark", [[0, 0], [0.13, 0], [0.13, 0.1], [0, 0], [0.13, 0.1], [0, 0.17]], r - dir * 0.42, 2.65, 0.008);
      letter(m, X, s, dir, "mark", [[0, 0.04], [0.1, 0], [0.1, 0.08]], r - dir * 0.2, 2.75, 0.008);
      letter(m, X, s, dir, "yellow", [[0, 0], [0.1, 0], [0.1, 0.07], [0, 0], [0.1, 0.07], [0, 0.07]], r - dir * 0.2, 2.65, 0.008);
    }
  });
  m.scope("display text", () => {
    for (const [a, b, y0, y1] of F.displays) if (b - a > 0.7) {
      const p = moved(at, [a, b]), d = (left ? p[0] : p[1]) + dir * (b - a) * 0.2, y = (y0 + y1) / 2 + 0.03;
      letter(m, X, s, dir, "displayLit", strokeText("IC3", 0, 0, 0.1, 0.06, 0.022, false, 0.016), d, y + 0.05, 0.008);
      letter(m, X, s, dir, "displayLit", strokeText("Chur", 0, 0, 0.1, 0.06, 0.022, false, 0.016), d, y - 0.14, 0.008);
    }
  });
}

/** The rounded corners of the arches down to the skirt's foot, on side s; the leading one's front corner is the nose's. */
function arches(m: MeshBuilder, X: At, s: number, trucks: readonly number[], end: boolean): void {
  const e = Math.sign(X(0) - X(1));
  const curve0: Pt[] = [[1.42, BODY.A - 0.001], [1.54, 0.94], [1.66, 0.84], [1.76, 0.68], [1.84, BODY.B + 0.002]];
  trucks.forEach((t, k) => { for (const w of [-1, 1]) {
    if (end && k === 0 && w < 0) continue;
    const at = ([q, y]: Pt, z: number): Vec3 => [X(t + w * q), y, s * z], outer: Pt[] = [...curve0, [ARCH, BODY.B + 0.002]];
    for (let i = 0; i + 1 < outer.length; i++) {
      const [p, q] = [outer[i]!, outer[i + 1]!];
      m.facets("dark", [at(p, BODY.W), at(q, BODY.W), at([q[0], BODY.A], BODY.W), at(p, BODY.W), at([q[0], BODY.A], BODY.W), at([p[0], BODY.A], BODY.W)], [0, 0, s]);
      if (i + 2 < outer.length) m.facets("under", [at(p, BODY.W), at(q, BODY.W), at(q, 1.2), at(p, BODY.W), at(q, 1.2), at(p, 1.2)], [e * w * 0.6, -1, 0]);
    }
  } });
}

// ---------------------------------------------------------------------------
// roof, underframe, ends

/** The flush lids and grilles along the raised roof; on the end car the pantograph's insulator, arrester and cable. */
function roof(m: MeshBuilder, X: At, end: boolean, length: number): void {
  const range = (p: number, q: number): [number, number] => [Math.min(X(p), X(q)), Math.max(X(p), X(q))];
  m.scope("roof lids", () => {
    const [a, b] = [end ? HUMP[1] + 0.12 : GAP + 0.2, length - GAP - 0.2], n = end ? 7 : 9, w = (b - a) / n;
    const sec: Ring = [[-0.66, 4.5], [0.66, 4.5], [0.6, 4.588], [0, 4.62], [-0.6, 4.588]];
    for (let i = 0; i < n; i++) {
      const [x0, x1] = range(a + i * w + 0.02, a + (i + 1) * w - 0.02);
      m.sweep("roofLid", "x", sec, x0, sec, x1);
      if (i % 3 === 1) for (const s of [1, -1]) for (const k of [0, 1]) block(m, "slot", x0 + 0.2 + k * (w / 2 - 0.05), x0 + w / 2 - 0.05 + k * (w / 2 - 0.1), 4.55, 4.624, ...side(s, 0.12, 0.46));
    }
  });
  if (!end) return;
  m.scope("pantograph's gear", () => {
    const x = X(4.62), R = lowered(BODY.C, CAB_C);
    // the big ribbed insulator with its head, the arrester ahead of it, the cable over the well's side to the raised roof
    m.prism("insulatorB", ngon(8, 0.15, 0, x, 0), R - 0.02, R + 0.36);
    for (let k = 0; k < 4; k++) m.prism("insulatorB", ngon(10, 0.24, 0, x, 0), R + 0.04 + k * 0.085, R + 0.075 + k * 0.085);
    m.prism("pantograph", ngon(8, 0.12, 0, x, 0), R + 0.361, R + 0.41);
    m.rod("insulatorB", [X(4.2), R - 0.04, 0.3], [X(4.2), R + 0.24, 0.3], 0.05, 6);
    m.rod("pantograph", [X(4.2), R + 0.24, 0.3], [x, R + 0.38, 0], 0.025, 4);
    m.rod("pantograph", [x, R + 0.38, 0], [X(4.95), R + 0.2, -0.55], 0.03, 5);
    m.rod("pantograph", [X(4.95), R + 0.2, -0.55], [X(HUMP[1] + 0.05), R + 0.2, -0.55], 0.03, 5);
    block(m, "roofLid", ...range(5.05, 5.95), R - 0.05, R + 0.03, -0.62, 0.62);
  });
}

/** The dark skirt's sole tucked in under the low floor, its lids, the steps, the walls and floor of each arch. */
function underframe(m: MeshBuilder, X: At, end: boolean, trucks: readonly number[], length: number): void {
  const range = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], top = BODY.B - 0.004;
  m.scope("underframe", () => {
    const [a, b] = [trucks[0]! + 1.86, trucks[1]! - 1.86], sec: Ring = [[-1.16, 0.2], [1.16, 0.2], [1.26, 0.27], [1.37, top], [-1.37, top], [-1.26, 0.27]];
    const [x0, x1] = range(a, b);
    m.sweep("sole", "x", sec, x0, sec, x1);
    for (const s of [1, -1]) {
      const n = 8, w = (b - a) / n;
      for (let i = 0; i < n; i++) m.facets("soleLid", [[a + i * w + 0.04, 0], [a + (i + 1) * w - 0.04, 0], [a + (i + 1) * w - 0.04, 1], [a + i * w + 0.04, 0], [a + (i + 1) * w - 0.04, 1], [a + i * w + 0.04, 1]].map(([d, k]): Vec3 => [X(d!), 0.3 + k! * 0.13 - 0.003, s * (1.277 + k! * 0.0733 + 0.006)]), [0, -0.5, s]);
      for (const [d0, d1] of end ? END_DOORS : MID_DOORS) block(m, "stepY", ...range(d0 + 0.06, d1 - 0.06), top + 0.012, 0.515, ...side(s, 1.3, 1.425));
    }
    for (const t of trucks) block(m, "under", ...range(t - ARCH + 0.02, t + ARCH - 0.02), BODY.A - 0.05, BODY.A - 0.004, -1.36, 1.36);
    trucks.forEach((t, k) => { for (const w of [-1, 1]) if (!end || k > 0 || w > 0) block(m, "under", ...range(t + w * 1.8, t + w * (ARCH - 0.004)), top + 0.004, BODY.A - 0.051, -1.36, 1.36); });
    const ends: Pt[] = [[trucks[1]! + 1.86, length - 0.27]];
    if (!end) ends.push([0.27, trucks[0]! - 1.86]);
    for (const [p, q] of ends) block(m, "sole", ...range(p, q), 0.3, top, -1.34, 1.34);
  });
}

/** An inner end wall: dark, the gangway's door on the upper deck, sockets and buffers' pads below. */
function endWall(m: MeshBuilder, x: number, e: number): void {
  const panel = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => {
    const p = x + e * proud;
    m.facets(mat, [[p, y0, z0], [p, y0, z1], [p, y1, z1], [p, y0, z0], [p, y1, z1], [p, y1, z0]], [e, 0, 0]);
  };
  m.scope("end wall", () => {
    const half: Pt[] = [[1.396, 0.475], [1.396, 3.1], ...ROOF.map(([z, y]): Pt => [z - 0.004, y - 0.004])], out: Pt[] = [...half, [0, BODY.C - 0.002], ...half.map(([z, y]): Pt => [-z, y]).reverse()];
    m.facets("endBlack", out.slice(1, -1).flatMap((q, i) => [out[0]!, q, out[i + 2]!]).map(([z, y]): Vec3 => [x + e * 0.004, y, z]), [e, 0, 0]);
    panel("gangway", -0.5, 0.5, 2.36, 4.35, 0.008);
    panel("glass", -0.26, 0.26, 3.2, 4.1, 0.012);
    // the bellows' frame round it
    const [a, b] = [Math.min(x, x + e * 0.17), Math.max(x, x + e * 0.17)];
    for (const q of [1, -1]) block(m, "rubberSpring", a, b, 2.24, 4.44, ...side(q, 0.52, 0.68));
    block(m, "rubberSpring", a, b, 4.36, 4.52, -0.519, 0.519); block(m, "rubberSpring", a, b, 2.2, 2.34, -0.519, 0.519);
    for (const z of [-1.0, 1.0]) panel("mesh", z - 0.14, z + 0.14, 0.95, 1.35, 0.008);
  });
}

/** Everything the bodies carry besides the kit's own. X takes d behind the car's leading coupling plane. */
export function carFittings(m: MeshBuilder, X: At, end: boolean, length: number, trucks: readonly number[]): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) {
    m.scope("side paint", () => lay(m, X, s, fit(fieldsOf(end, -e * s > 0, length)), end ? [JOIN - 0.004, HUMP[0], HUMP[1], length - GAP - 0.001] : [GAP + 0.001, length - GAP - 0.001], end ? crownAt : () => BODY.C, end ? 4.56 : 3.9, 0.005));
    m.scope("arches", () => arches(m, X, s, trucks, end));
    marks(m, X, s, end);
  }
  endWall(m, X(length - GAP), -e);
  if (!end) endWall(m, X(GAP), e);
  roof(m, X, end, length);
  underframe(m, X, end, trucks, length);
}

// ---------------------------------------------------------------------------
// the bogie, from the leading one at Velim, Ossingen and Zurich: inside the frame's ends tall coil
// springs outboard of the axle boxes, an upright damper beside each, the air spring over the middle, a
// long bright yaw damper from the frame to an arm that hangs from the body

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 14, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(5, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the frame's side: deep in the middle, swept up over the axle boxes to the springs' heads
      const top: Pt[] = [[0, 0.62], [0.72, 0.62], [0.95, 0.88], [1.74, 0.88]], low: Pt[] = [[0, 0.26], [0.6, 0.28], [0.98, 0.72], [1.74, 0.78]];
      const mirror = (p: readonly Pt[]): Ring => [...p.slice(1).reverse().map(([x, y]): Pt => [xc - x, y]), ...p.map(([x, y]): Pt => [xc + x, y])];
      plate(m, "bogieFrame", mirror(top), mirror(low), ...side(s, 0.9, 1.08));
      for (const w of [-1, 1]) {
        const x = xc + w * half, at = (a: number, b: number): [number, number] => [Math.min(x + w * a, x + w * b), Math.max(x + w * a, x + w * b)];
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(8, 0.23, Math.PI / 8, x, ay), side(s, 0.86, 1.12));
          extrude(m, w > 0 ? "boxYellow" : "boxLid", "z", ngon(8, 0.13, Math.PI / 8, x, ay), side(s, 1.12, 1.17));
          // the arm under the box: out to the spring's seat, in to the frame
          plate(m, "bogieFrame", [[x - w * 0.62, 0.42], [x - w * 0.2, 0.36], [x + w * 0.2, 0.3], [x + w * 0.5, 0.21]], [[x - w * 0.62, 0.3], [x - w * 0.2, 0.17], [x + w * 0.2, 0.14], [x + w * 0.5, 0.14]], ...side(s, 0.9, 1.16));
        });
        m.scope("spring", () => {
          const sx = x + w * 0.35, z = s * 1.02;
          m.prism("springG", ngon(5, 0.075, 0, sx, z), 0.211, 0.779);
          for (let k = 0; k < 5; k++) m.prism("springG", ngon(6, 0.13, 0, sx, z), 0.225 + k * 0.112, 0.281 + k * 0.112);
        });
        m.rod("damperG", [x + w * 0.14, 0.2, s * 1.2], [x + w * 0.14, 0.9, s * 1.2], 0.048, 6);
        // guard iron and the brake's caliper at the wheel's rim
        block(m, "boxLid", ...at(-0.62, -0.48), 0.36, 0.66, ...side(s, 0.66, 0.88));
      }
      m.scope("dampers", () => {
        const z = s * 1.23;
        m.rod("damperG", [xc + 0.42, 0.34, s * 1.17], [xc + 0.42, 0.955, s * 1.17], 0.06, 6);
        block(m, "bogieFrame", xc + 0.34, xc + 0.62, 0.24, 0.36, ...side(s, 1.081, 1.24));
        // the yaw damper: a rod's eye on the frame's bracket, the bright barrel, the hanging arm
        block(m, "bogieFrame", xc + 0.0, xc + 0.16, 0.3, 0.56, ...side(s, 1.081, 1.28));
        m.rod("steel", [xc + 0.06, 0.42, z], [xc - 0.12, 0.44, z], 0.045, 6);
        m.rod("yaw", [xc - 0.12, 0.44, z], [xc - 0.84, 0.51, z], 0.082, 8);
        plate(m, "bracket", [[xc - 1.0, 0.95], [xc - 0.76, 0.95]], [[xc - 0.93, 0.36], [xc - 0.83, 0.36]], ...side(s, 1.17, 1.3));
        block(m, "bracket", xc - 0.75, xc - 0.12, 0.88, 0.95, ...side(s, 1.17, 1.3));
      });
    }
    block(m, "bogieFrame", xc - 0.42, xc + 0.42, 0.24, 0.62, -0.899, 0.899);
    for (const w of [-1, 1]) {
      const x = xc + w * (half - 0.52), mo = ngon(8, 0.25, 0, x, 0.52);
      m.sweep("motor", "z", mo, -0.36, mo, 0.36);
      block(m, "bogieFrame", Math.min(x, x + w * 0.62), Math.max(x, x + w * 0.62), 0.24, 0.66, 0.361, 0.6);
      block(m, "bogieFrame", xc + w * half - 0.3, xc + w * half + 0.3, 0.72, 0.84, -0.899, 0.899);
    }
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("rubberSpring", ngon(10, 0.3, 0, xc, s * 0.84), 0.621, 0.7);
      m.prism("rubberSpring", ngon(10, 0.345, 0, xc, s * 0.84), 0.7, 0.928);
    }
  });
}
