// The cars of Hankyu's 9000 series behind their driving ends (hankyu9000Nose.ts): the sides, the sunk
// doors, the cover along the roof with the pantographs' wells, the underfloor cases and the mono-link
// bogies, measured with cameras fitted to 9000, 9002 and 9100 (assets/hankyu-9000/SOURCES.md). d runs
// behind the face of an end car and behind the front end wall of an intermediate car.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { singleArm } from "./czElectricKit.ts";
import { openable, plugMove } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { type At, bars, fan, letters, rect, rounded } from "./jnr103Nose.ts";
import { BODY, COVER, DOME_END, JOIN, ringOf, shrink, type Unit } from "./hankyu9000Nose.ts";

/** The bodies' ends: the end car's 18.48 m behind its face, an intermediate car's 18.5 m long. */
export const lengthOf = (end: boolean): number => (end ? 18.48 : 18.5);
/** The three doors' middles, 5.73 m apart, and a doorway's half width; sill, head and the leaves' windows. */
export const doorsOf = (end: boolean): readonly number[] => (end ? [3.58, 9.31, 15.04] : [3.52, 9.25, 14.98]);
export const HALF_DOOR = 0.65;
export const DOOR_Y: readonly [number, number, number, number] = [1.13, 3.02, 1.845, 2.89];
/** The windows: 0.88 m high between 2.84 m wide frames, a mullion at their middle. */
export const PANE_Y: Pt = [1.94, 2.89];
export const WIDE = 2.84;
export const PANE_R = 0.05;
export function windowsOf(end: boolean): Pt[] {
  const d = doorsOf(end), c0 = (d[0]! + d[1]!) / 2, c1 = (d[1]! + d[2]!) / 2, h = WIDE / 2;
  return [end ? [1.76, 2.21] : [0.25, 1.82], [c0 - h, c0 + h], [c1 - h, c1 + h], [16.68, 18.25]];
}
/** The bogies, 13 m apart. */
export const trucksOf = (end: boolean): Pt => (end ? [2.85, 15.85] : [2.75, 15.75]);
export const WHEEL = 0.43;
export const WHEELBASE = 2.1;
/** The motor car's two pantographs, their knees toward the car's ends. */
export const PANTOGRAPHS: Pt = [2.1, 16.55];

// ---------------------------------------------------------------------------
// drawing on the upright sides

/** Triangles [d, y] on side s, `proud` off the skin. */
const onSide = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((p): Vec3 => [X(p[0]), p[1], s * (BODY.W + proud)]), [0, 0, s]);
/** A convex plate [d, y] on side s, its face `proud` off the skin, t thick. */
const slabOn = (m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number, t: number): void => m.slab(mat, p.map((q): Vec3 => [X(q[0]), q[1], s * (BODY.W + proud)]), [0, 0, -s * t]);
/** Characters [u, v] read from the left on side s. */
const read = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void => onSide(m, X, s, mat, tris.map((p): Pt => [d - s * p[0], y + p[1]]), proud);

/** A tall pane with round corners in its bright frame. */
function slimWindow(m: MeshBuilder, X: At, s: number, a: number, b: number, y0: number, y1: number, k: number, proud: number): void {
  onSide(m, X, s, "silver", fan(rounded(a, b, y0, y1, 0.05)), proud);
  onSide(m, X, s, "glass", fan(rounded(a + k, b - k, y0 + k, y1 - k, 0.035)), proud + 0.005);
}

/** A window's bright frame with round corners, w wide: its face `proud` off the skin, its edges turned back to it. */
function sideRim(m: MeshBuilder, X: At, s: number, outer: readonly Pt[], w: number, proud: number): void {
  const inner = shrink(outer, w), n = outer.length, tris: Pt[] = [];
  for (const q of ringOf(outer, inner)) for (const p of fan(q)) tris.push(p);
  onSide(m, X, s, "silver", tris, proud);
  const P = (p: Pt, q: number): Vec3 => [X(p[0]), p[1], s * (BODY.W + q)], c: Pt = [outer.reduce((a, p) => a + p[0], 0) / n, outer.reduce((a, p) => a + p[1], 0) / n];
  for (const k of [1, -1]) for (let i = 0; i < n; i++) {
    const line = k > 0 ? outer : inner, a = line[i]!, b = line[(i + 1) % n]!;
    m.facets("silver", [P(a, proud), P(b, proud), P(b, 0), P(a, proud), P(b, 0), P(a, 0)], [k * (X((a[0] + b[0]) / 2) - X(c[0])), k * ((a[1] + b[1]) / 2 - c[1]), 0]);
  }
}

/** The opening's edges turned in `deep` from the skin, a bright ledge at its sill. */
function reveal(m: MeshBuilder, X: At, s: number, a: number, b: number, y0: number, y1: number, deep: number): void {
  const In = (d: number, y: number, q: number): Vec3 => [X(d), y, s * (BODY.W + q)], c = (a + b) / 2;
  for (const d of [a, b]) m.facets("bodyShade", [In(d, y0, 0), In(d, y1, 0), In(d, y1, -deep), In(d, y0, 0), In(d, y1, -deep), In(d, y0, -deep)], [X(c) - X(d), 0, 0]);
  m.facets("bodyShade", [In(a, y1, 0), In(b, y1, 0), In(b, y1, -deep), In(a, y1, 0), In(b, y1, -deep), In(a, y1, -deep)], [0, -1, 0]);
  slabOn(m, X, s, "sill", rect(a - 0.02, b + 0.02, y0 - 0.03, y0 + 0.004), 0.024, 0.072);
}

/** The kit's `drawDoor`: two leaves 5 cm inside the skin, each with a tall slender window, sliding apart. */
export function door9000(m: MeshBuilder, X: At, s: number, d0: number, d1: number): boolean {
  const [y0, y1, g0, g1] = [DOOR_Y[0], DOOR_Y[1], DOOR_Y[2], DOOR_Y[3]], c = (d0 + d1) / 2, skin = -0.05;
  m.scope("reveal", () => reveal(m, X, s, d0, d1, y0, y1, 0.08));
  for (const e of [-1, 1]) openable(m, (mm, o) => mm.moved(plugMove(o, s, X(c + e * HALF_DOOR) - X(c), 0.1), () => {
    const a = e < 0 ? d0 + 0.002 : c, b = e < 0 ? c : d1 - 0.002;
    mm.scope("leaf", () => {
      slabOn(mm, X, s, "body", rect(a, b, y0 - 0.001, y1 - 0.002), skin, 0.025);
      onSide(mm, X, s, "black", fan(e < 0 ? rect(c - 0.01, c, y0 + 0.01, y1 - 0.02) : rect(c, c + 0.01, y0 + 0.01, y1 - 0.02)), skin + 0.003);
      onSide(mm, X, s, "bodyShade", fan(rect(a, b, y1 - 0.02, y1 - 0.002)), skin + 0.003);
    });
    mm.scope("glass", () => slimWindow(mm, X, s, c + e * 0.345 - 0.195, c + e * 0.345 + 0.195, g0, g1, 0.024, skin + 0.004));
  }));
  return true;
}

/** The crest's two leaves and bar, [d, y] round its middle. */
const CREST: readonly Pt[] = [
  ...bars([[[-0.03, -0.09], [-0.05, -0.02], [-0.045, 0.05], [-0.02, 0.09]], [[0.03, 0.09], [0.05, 0.02], [0.045, -0.05], [0.02, -0.09]], [[-0.045, 0], [0.045, 0]]], 0.018),
  ...bars([[[-0.012, -0.09], [-0.022, 0], [-0.004, 0.09]], [[0.012, 0.09], [0.022, 0], [0.004, -0.09]]], 0.01),
];

function crewDoor(m: MeshBuilder, X: At, s: number): void {
  m.scope("crew door", () => {
    const a = 0.775, b = 1.25, y0 = DOOR_Y[0], y1 = 2.985;
    for (const r of [rect(a, a + 0.018, y0, y1), rect(b - 0.018, b, y0, y1), rect(a + 0.018, b - 0.018, y1 - 0.018, y1)]) onSide(m, X, s, "bodyShade", fan(r), 0.004);
    slabOn(m, X, s, "sill", rect(a - 0.02, b + 0.02, y0 - 0.03, y0), 0.024, 0.024);
    slimWindow(m, X, s, 0.845, 1.18, 1.95, 2.86, 0.022, 0.004);
    onSide(m, X, s, "silver", fan(rect(0.869, 1.156, 2.43, 2.455)), 0.013);
    slabOn(m, X, s, "silver", rect(1.17, 1.215, 1.78, 1.86), 0.014, 0.014);
    // the long hand rails either side of it
    for (const d of [0.715, 1.325]) {
      m.rod("chrome", [X(d), 1.4, s * (BODY.W + 0.011)], [X(d), 2.46, s * (BODY.W + 0.011)], 0.013, 8);
    }
  });
}

/** What stands under and over the windows, all d: the crest, the number, the long and the short sign, the two lamps. */
interface Marks { crest: number; number: number; to: Pt; kind: Pt; lamps: Pt }
/** The left side (+z) and the right, from 9000 and 9100; an intermediate car keeps the same order. */
const MARKS: ReadonlyArray<Marks> = [
  { crest: 6.445, number: 12.175, to: [12.9, 13.39], kind: [11.4, 11.85], lamps: [5.9, 7.36] },
  { crest: 12.175, number: 6.445, to: [5.5, 6.085], kind: [6.98, 7.56], lamps: [11.6, 12.85] },
];

function sideOf(m: MeshBuilder, X: At, s: number, end: boolean, unit: Unit): void {
  const shift = end ? 0 : -0.06, k = s > 0 ? MARKS[0]! : MARKS[1]!, L = lengthOf(end);
  m.scope("gutter", () => slabOn(m, X, s, "roofG", rect(end ? JOIN : 0.02, L - 0.02, BODY.S - 0.012, BODY.S + 0.03), 0.014, 0.03));
  m.scope("hem", () => onSide(m, X, s, "bodyShade", fan(rect(end ? JOIN : 0, L, BODY.A, BODY.A + 0.014)), 0.003));
  m.scope("window bars", () => {
    for (const w of windowsOf(end)) {
      // the frame's outer bead, the mullion of a wide window, the ledge along its foot
      sideRim(m, X, s, rounded(w[0], w[1], PANE_Y[0], PANE_Y[1], PANE_R), 0.045, 0.018);
      const c = (w[0] + w[1]) / 2;
      if (w[1] - w[0] > 2) onSide(m, X, s, "mullion", fan(rect(c - 0.022, c + 0.022, PANE_Y[0] + 0.045, PANE_Y[1] - 0.045)), 0.0165);
    }
  });
  m.scope("marks", () => {
    onSide(m, X, s, "gold", CREST.map((p): Pt => [k.crest + shift - s * p[0], 1.42 + p[1]]), 0.006);
    const text = end ? (unit === "u9000" ? "9000" : "9002") : unit === "u9000" ? "9550" : "9552";
    read(m, X, s, "white", letters(text, 0.1, 0.066, 0.03, 0.018), k.number + shift, 1.37);
    for (let i = 0; i < 2; i++) {
      const wide = i === 0, b = wide ? k.to : k.kind, c = (b[0] + b[1]) / 2 + shift;
      slabOn(m, X, s, "mullion", rounded(b[0] + shift, b[1] + shift, 3.035, 3.21, 0.02, 1), 0.01, 0.01);
      read(m, X, s, wide ? "ledAmber" : "ledRed", letters(wide ? (unit === "u9000" ? "UMEDA" : "TAKARAZUKA") : unit === "u9000" ? "LTD" : "EXP", 0.07, wide ? (unit === "u9000" ? 0.05 : 0.026) : 0.07, 0.016, 0.011), c, 3.088, 0.014);
    }
    // the door lamps, red, either side of the crest under the eaves
    for (const d of k.lamps) slabOn(m, X, s, "sideLamp", ngon(8, 0.038, 0, d + shift, 3.15).map((p): Pt => [p[0], p[1]]), 0.022, 0.022);
    if (end) crewDoor(m, X, s);
  });
}

// ---------------------------------------------------------------------------
// the roof: one cover from the dome to the inner end, open round the pantographs

const WELLS: ReadonlyArray<Pt> = [[1.35, 3.25], [15.4, 17.45]];
const SECTION: readonly Pt[] = [...COVER, ...COVER.slice(0, 6).map((_, i): Pt => [-COVER[5 - i]![0], COVER[5 - i]![1]])];
const ringX = (p: readonly Pt[]): Array<[number, number]> => p.map((q): [number, number] => [q[0], q[1]]);
/** The crown's height at z. */
function crownAt(z: number): number {
  for (let i = 0; i + 1 < COVER.length; i++) { const a = COVER[i]!, b = COVER[i + 1]!; if (z <= a[0] && z >= b[0]) return b[1] + ((a[1] - b[1]) * (z - b[0])) / Math.max(1e-6, a[0] - b[0]); }
  return COVER[0]![1];
}

function coverRun(m: MeshBuilder, X: At, d0: number, d1: number): void {
  const sec = ringX(SECTION);
  m.sweep("roofG", "x", sec, X(d1), sec, X(d0));
}

function roof(m: MeshBuilder, X: At, end: boolean): void {
  const last = lengthOf(end) - 0.3;
  const runs: Pt[] = end ? [[DOME_END, WELLS[0]![0]], [WELLS[0]![1] + 0.06, WELLS[1]![0] - 0.06], [WELLS[1]![1], last]] : [[0.3, last]];
  m.scope("cover", () => {
    for (const r of runs) coverRun(m, X, r[0], r[1]);
    if (end) for (const w of WELLS) {
      // the cover's sides run on past the pantograph, the deck between them low and dark
      for (const s of [1, -1]) {
        const q: Array<[number, number]> = [[s * 0.9, 3.6], [s * 0.885, 3.74], [s * 0.82, 3.805], [s * 0.76, 3.805], [s * 0.76, 3.6]];
        m.sweep("roofG", "x", q, X(w[1]), q, X(w[0]));
      }
      block(m, "deck", X(w[1]), X(w[0]), 3.6, 3.735, -0.755, 0.755);
    }
  });
  m.scope("air conditioning", () => {
    // gratings in the crown over the coolers under it
    for (const d of end ? [4.3, 7.0, 9.35, 11.7, 14.4] : [2.4, 5.0, 7.9, 10.6, 13.5, 16.1]) {
      for (const s of [1, -1]) {
        const P = (q: Pt, lift: number): Vec3 => [X(q[0]), crownAt(Math.abs(q[1])) + lift, s * q[1]];
        m.facets("grille", fan(rect(d - 0.42, d + 0.42, 0.201, 0.399)).map((q) => P(q, 0.005)), [0, 1, 0]);
        for (let i = 0; i < 4; i++) m.facets("vent", fan(rect(d - 0.38 + i * 0.2, d - 0.33 + i * 0.2, 0.202, 0.398)).map((q) => P(q, 0.009)), [0, 1, 0]);
      }
    }
  });
  m.scope("louvres", () => {
    // rows of short slots across the cover's shoulders
    for (const d of end ? [5.3, 14.35] : [3.6, 9.25, 14.9]) for (const s of [1, -1]) for (let i = 0; i < 6; i++) {
      const a = COVER[2]!, b = COVER[3]!, t = (i + 0.3) / 6, u = (i + 0.7) / 6;
      const P = (d1: number, k: number): Vec3 => [X(d1), a[1] + (b[1] - a[1]) * k + 0.005, s * (a[0] + (b[0] - a[0]) * k)];
      m.facets("grille", [P(d - 0.05, t), P(d + 0.05, t), P(d + 0.05, u), P(d - 0.05, t), P(d + 0.05, u), P(d - 0.05, u)], [0, 1, 0]);
    }
  });
  if (end) m.scope("roof boxes", () => {
    // the arrester and the switch boxes behind the leading pantograph
    block(m, "grille", X(5.85), X(4.85), COVER[6]![1] - 0.03, 4.085, -0.19, 0.19);
    for (const d of [3.7, 13.95]) { m.prism("insulatorGrey", ngon(8, 0.07, 0, X(d), 0.3), 3.9, 4.06); m.rod("pantograph", [X(d), 4.05, 0.3], [X(d), 4.05, -0.3], 0.018, 5); m.prism("insulatorGrey", ngon(8, 0.07, 0, X(d), -0.3), 3.9, 4.06); }
  });
}

/** The kit's `drawPantograph` at the leading one's place: both of the motor car's single-arm pantographs, both raised. */
export function pantographs(m: MeshBuilder, x: number, raised: boolean): void {
  const of = (xc: number, h: number): void => singleArm(m, { xc, roofY: 3.735, baseY: 3.84, h, raised, lower: 1.2, upper: 1.5 });
  m.scope("leading", () => of(x, -1));
  m.scope("trailing", () => of(x - (PANTOGRAPHS[1] - PANTOGRAPHS[0]), 1));
}

// ---------------------------------------------------------------------------
// below the floor

const HEM = BODY.B - 0.005;

/** An underfloor case on side s: d span, foot and head, its outer face, its doors or cooling ribs. */
function kase(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, z: number, doors: number, ribs = false): void {
  block(m, mat, X(d1), X(d0), y0, y1, ...side(s, 0.2, z));
  if (ribs) { for (let i = 0; i < doors; i++) { const d = d0 + ((i + 0.5) * (d1 - d0)) / doors; block(m, "caseLight", X(d + 0.02), X(d - 0.02), y0 + 0.03, y1 - 0.03, ...side(s, z, z + 0.04)); } return; }
  const w = (d1 - d0) / doors;
  for (let i = 0; i < doors; i++) {
    const a = d0 + i * w + 0.035, b = a + w - 0.07, lines: Pt[][] = [[[a, y0 + 0.04], [b, y0 + 0.04], [b, y1 - 0.04], [a, y1 - 0.04], [a, y0 + 0.04]]];
    m.facets("caseDark", bars(lines, 0.014).map((p): Vec3 => [X(p[0]), p[1], s * (z + 0.004)]), [0, 0, s]);
    block(m, "caseLight", X(a + 0.09), X(a + 0.05), (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, ...side(s, z, z + 0.02));
  }
}

function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const L = lengthOf(end);
  block(m, "under", X(L - 0.15), X(end ? 0.68 : 0.15), 0.86, HEM, -1.3, 1.3);
  block(m, "under", X(13.9), X(4.9), 0.55, 0.9, -0.5, 0.5);
  m.scope("left cases", () => {
    // 9000's left side: the inverters' long case with its cooling ribs, the motors' gear behind it
    if (end) {
      kase(m, X, 1, "case", 5.0, 5.75, 0.42, 0.885, 1.16, 1);
      kase(m, X, 1, "case", 6.05, 7.6, 0.24, 0.885, 1.24, 9, true);
      kase(m, X, 1, "case", 7.66, 9.1, 0.24, 0.885, 1.24, 2);
      kase(m, X, 1, "caseDark", 9.45, 10.4, 0.45, 0.885, 1.14, 1);
      kase(m, X, 1, "case", 10.8, 12.7, 0.3, 0.885, 1.22, 2);
    } else {
      kase(m, X, 1, "case", 5.1, 6.3, 0.34, 0.885, 1.2, 2);
      kase(m, X, 1, "caseDark", 6.9, 8.3, 0.45, 0.885, 1.16, 2);
      kase(m, X, 1, "case", 9.3, 10.0, 0.4, 0.885, 1.2, 1);
      kase(m, X, 1, "case", 11.2, 12.6, 0.34, 0.885, 1.2, 2);
    }
    kase(m, X, 1, "case", 13.1, 13.6, 0.4, 0.885, 1.16, 1);
  });
  m.scope("right cases", () => {
    // the air tank and the switch boxes well apart on the right
    m.rod("case", [X(4.95), 0.55, -1.0], [X(5.95), 0.55, -1.0], 0.235, 14);
    for (const d of [5.15, 5.75]) block(m, "caseDark", X(d + 0.03), X(d - 0.03), 0.6, 0.885, -1.24, -0.9);
    kase(m, X, -1, "case", 6.1, 6.5, 0.36, 0.885, 1.18, 1);
    kase(m, X, -1, "case", 7.65, 8.55, 0.38, 0.885, 1.22, 2);
    kase(m, X, -1, "case", 9.6, 10.55, 0.38, 0.885, 1.22, 2);
    kase(m, X, -1, "caseDark", 11.2, 12.1, 0.45, 0.885, 1.16, 1);
    m.rod("underSteel", [X(6.6), 0.44, -1.05], [X(13.4), 0.44, -1.05], 0.025, 5);
  });
  m.scope("gangway ends", () => {
    for (const e of end ? [-1] : [1, -1]) {
      const x = e > 0 ? X(0) : X(L), on = (q: number, z0: number, z1: number, y0: number, y1: number): Vec3[] => fan(rect(z0, z1, y0, y1)).map((p): Vec3 => [x + e * q, p[1], p[0]]);
      m.facets("bodyShade", on(0.004, -0.495, 0.495, 1.17, 3.2), [e, 0, 0]);
      m.facets("silver", on(0.008, -0.38, 0.38, 1.2, 3.0), [e, 0, 0]);
      m.facets("glass", on(0.012, -0.27, 0.27, 1.75, 2.85), [e, 0, 0]);
      // the strips at the corners that close the gap between two cars
      for (const s of [1, -1]) block(m, "gapStrip", Math.min(x, x + e * 0.2), Math.max(x, x + e * 0.2), 1.1, 2.95, ...side(s, 1.27, 1.33));
      const pts: ReadonlyArray<Pt> = [[-0.06, 0.86], [0.09, 0.68], [0.12, 0.52], [0.02, 0.45], [-0.16, 0.8]];
      for (const s of [1, -1]) for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; m.rod("hose", [x + e * a[0], a[1], s * 0.9], [x + e * b[0], b[1], s * 0.9], 0.02, 5); }
    }
  });
}

/** All a car carries besides the kit's own shell: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, end: boolean, unit: Unit): void {
  const X: At = (d) => XB(d - (end ? JOIN : 0));
  for (const s of [1, -1]) m.scope(s > 0 ? "left side" : "right side", () => sideOf(m, X, s, end, unit));
  m.scope("roof", () => roof(m, X, end));
  m.scope("underfloor", () => underfloor(m, X, end));
}

// ---------------------------------------------------------------------------
// the bogies: FS-565 and FS-065, bolsterless on air springs, each axle box hung on one link whose
// two struts run up from it to the frame

export function drawBogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const N = 18, half = WHEELBASE / 2, r = WHEEL, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(ngon(12, r * 0.84, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 0.806]), [0, 0, s]);
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.8, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.1);
      const top: readonly Pt[] = [[0, 0.66], [0.36, 0.67], [0.62, 0.77], [half + 0.1, 0.8], [half + 0.3, 0.76]];
      const low: readonly Pt[] = [[0, 0.47], [0.36, 0.48], [0.62, 0.61], [half + 0.1, 0.67], [half + 0.3, 0.66]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((_, i): [number, number] => { const q = p[e > 0 ? i : p.length - 1 - i]!; return [xc + e * q[0], q[1]]; });
        plate(m, "bogieFrame", at(top), at(low), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(10, 0.15, 0, x, ay), side(s, 0.86, 1.14));
          extrude(m, "boxCover", "z", ngon(10, 0.1, 0, x, ay), side(s, 1.14, 1.185));
          // the link's two struts, splayed from the box up to the frame's end and in to its pin
          const strut = (x0: number, y0: number, x1: number, y1: number, w: number): void => m.slab("bogieLight", [[x0 - w, y0, s * 1.2], [x0 + w, y0, s * 1.2], [x1 + w, y1, s * 1.2], [x1 - w, y1, s * 1.2]], [0, 0, -s * 0.06]);
          strut(x + e * 0.1, 0.34, x + e * 0.24, 0.85, 0.032);
          strut(x - e * 0.12, 0.34, x - e * 0.22, 0.85, 0.032);
          block(m, "bogieLight", Math.min(x - e * 0.25, x + e * 0.27), Math.max(x - e * 0.25, x + e * 0.27), 0.8, 0.86, ...side(s, 0.95, 1.14));
          block(m, "bogieFrame", x - 0.15, x + 0.15, 0.255, 0.3, ...side(s, 0.93, 1.16));
          // the spring under the frame's end
          extrude(m, "springGap", "z", [[x - 0.108, 0.56], [x + 0.108, 0.56], [x + 0.108, 0.68], [x - 0.108, 0.68]], side(s, 0.92, 1.09));
          const j = x - e * 0.48;
          extrude(m, "bogieFrame", "z", e > 0 ? [[j, 0.37], [x - 0.1, 0.36], [x - 0.1, 0.5], [j, 0.46]] : [[x + 0.1, 0.36], [j, 0.37], [j, 0.46], [x + 0.1, 0.5]], side(s, 0.95, 1.08));
          extrude(m, "boxCover", "z", ngon(8, 0.06, 0, j, 0.42), side(s, 0.93, 1.13));
          block(m, "bogieFrame", j - 0.06, j + 0.06, 0.42, 0.6, ...side(s, 0.94, 1.09));
        });
        const xb = xc + e * (half - 0.49);
        block(m, "underSteel", xb - 0.045, xb + 0.045, 0.32, 0.6, ...side(s, 0.67, 0.84));
      }
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.0);
        m.prism("bogieLight", at(0.22), 0.65, 0.7, false);
        m.loft("airSpring", at(0.23), 0.7, at(0.29), 0.76, false);
        m.loft("airSpring", at(0.29), 0.76, at(0.285), 0.83, false);
        m.loft("airSpring", at(0.285), 0.83, at(0.23), 0.87, false);
        m.prism("underSteel", at(0.3), 0.87, HEM - 0.002);
        m.cap("airSpring", at(0.23), 0.7, false);
        m.rod("damper", [xc + 0.34, 0.5, s * 1.17], [xc + 0.3, 0.86, s * 1.17], 0.03, 6);
        m.rod("boxCover", [xc - 0.36, 0.42, s * 1.14], [xc - 0.36, HEM, s * 1.14], 0.012, 5);
      });
    }
    for (const x of [-0.24, 0.24]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.46, 0.64, -0.92, 0.92);
    block(m, "caseDark", xc - 0.14, xc + 0.14, 0.5, 0.86, -0.3, 0.3);
  });
  if (motor) m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + e * (half - 0.42), 0.44); m.sweep("caseDark", "z", c, -0.5, c, 0.5); }
  });
}
