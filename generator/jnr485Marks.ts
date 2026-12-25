// The markings of the 485 series' KuHa 481 (jnr485Nose.ts), drawn as shapes. JNR: the "Hibari" headboard as 481-26
// carries it in the Transportation Museum (photo-jnr-485-transportation-museum.jpg) and the dark JNR monogram by the
// crew's door. JR Kyushu's Red Express (KuHa 481-33 and 481-104): the black RE board, the lettering between winged bars over it, the
// winged circle and the company's name under it, the number on the coupler cover, and the RE device by the crew's door.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { areaOf, type At, stripe } from "./jnr485Skin.ts";

/** The Red Express's red: also how the drawing tells the liveries apart. */
export const KYUSHU_RED = "#c0202f";
export const isKyushu = (m: MeshBuilder): boolean => m.materials()["shell"]?.color === KYUSHU_RED;

type On = (view: "front" | "side", p: Pt, s: number, proud: number) => Vec3;
type Glyph = ReadonlyArray<readonly Pt[]>;

/** "Hi", "ba", "ri" in hiragana and the katakana of the car classes, polylines in a unit cell. */
const HI: Glyph = [[[0.04, 0.84], [0.4, 0.88], [0.24, 0.64], [0.15, 0.38], [0.2, 0.13], [0.42, 0.02], [0.62, 0.12], [0.73, 0.4], [0.72, 0.88]], [[0.72, 0.88], [0.8, 0.6], [0.97, 0.4]]];
const BA: Glyph = [[[0.13, 0.92], [0.07, 0.5], [0.13, 0.05]], [[0.32, 0.66], [0.86, 0.7]], [[0.6, 0.92], [0.62, 0.22], [0.5, 0.05], [0.36, 0.08], [0.35, 0.2], [0.48, 0.27], [0.68, 0.2], [0.88, 0.06]], [[0.78, 1.0], [0.85, 0.85]], [[0.94, 1.04], [1.01, 0.89]]];
const RI: Glyph = [[[0.2, 0.92], [0.15, 0.62], [0.2, 0.4], [0.32, 0.54]], [[0.68, 0.96], [0.72, 0.6], [0.64, 0.25], [0.4, 0.0]]];
export const KU: Glyph = [[[0.38, 1], [0.3, 0.72], [0.1, 0.45]], [[0.34, 0.84], [0.86, 0.84], [0.72, 0.4], [0.25, 0]]];
export const HA: Glyph = [[[0.34, 0.85], [0.26, 0.45], [0.06, 0.1]], [[0.62, 0.88], [0.78, 0.5], [0.95, 0.1]]];
export const MO: Glyph = [[[0.18, 0.92], [0.84, 0.92]], [[0.08, 0.52], [0.92, 0.52]], [[0.48, 0.92], [0.46, 0.14], [0.6, 0.03], [0.9, 0.05]]];

const fan = (parts: readonly Pt[][]): Pt[] => parts.flatMap((p) => { const out: Pt[] = []; for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; });
/** A glyph's strokes as triangles, its cell from (u, v), w by h. */
export const drawn = (g: Glyph, u: number, v: number, w: number, h: number, t: number): Pt[] => fan(g.flatMap((l) => stripe(l.map((p): Pt => [u + p[0] * w, v + p[1] * h]), t)));
/** Text centred on u, its letters w wide. */
export const centred = (text: string, u: number, v: number, h: number, w: number, gap: number, t: number): Pt[] => strokeText(text, u - strokeWidth(text, w, gap) / 2, v, h, w, gap, false, t).map((p): Pt => [p[0], p[1]]);
const ellipse = (u: number, v: number, a: number, b: number, t: number, n = 16): Pt[] => {
  const out: Pt[] = [], at = (k: number, i: number): Pt => [u + (a + k) * Math.cos((i / n) * 2 * Math.PI), v + (b + k) * Math.sin((i / n) * 2 * Math.PI)];
  for (let i = 0; i < n; i++) out.push(at(0, i), at(0, i + 1), at(-t, i + 1), at(0, i), at(-t, i + 1), at(-t, i));
  return out;
};
/** Bars [u0, u1] cut into short lengths, so that they follow a curved skin. */
const bar = (u0: number, u1: number, v0: number, v1: number, slant = 0): Pt[] => {
  const n = Math.max(1, Math.ceil((u1 - u0) / 0.06)), out: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n; out.push([a, v0], [b, v0], [b + slant, v1], [a, v0], [b + slant, v1], [a + slant, v1]); }
  return out;
};
/** The railway's three-bar wing, its tip at u0 and its root at u1 (either order), the bars shorter downward. */
export const wing = (tip: number, root: number, v: number, h: number): Pt[] => {
  const out: Pt[] = [], e = Math.sign(root - tip);
  for (let k = 0; k < 3; k++) { const a = tip + e * Math.abs(root - tip) * 0.16 * k, y1 = v + h - (k * h) / 2.75, y0 = y1 - h * 0.2; out.push(...(e > 0 ? bar(a, root, y0, y1, -0.012) : bar(root, a, y0, y1, 0.012))); }
  return out;
};
/** The slab-serifed lettering: heavy strokes and feet. */
export const express = (u: number, v: number, h: number, width: number): Pt[] => {
  const w = width / 11.3, t = h * 0.2, word = (text: string, a: number): Pt[] => strokeText(text, u - width / 2 + a, v + t / 2, h - t, w, w * 0.1, false, t).map((p): Pt => [p[0], p[1]]);
  return [...word("RED", 0), ...word("EXPRESS", w * 3.7)];
};

/** Triangles seen from ahead (u to the viewer's right). */
const front = (m: MeshBuilder, on: On, mat: string, tris: readonly Pt[], proud = 0.006): void => m.facets(mat, tris.map(([u, v]): Vec3 => on("front", [-u, v], 1, proud)), [1, 0, 0]);
/** Triangles on both sides, u running to the viewer's right, 0 at `d`. */
export function sides(m: MeshBuilder, place: (d: number, y: number, s: number) => Vec3, mat: string, d: number, tris: readonly Pt[]): void {
  for (const s of [1, -1]) m.facets(mat, tris.map(([u, v]): Vec3 => place(d - s * u, v, s)), [0, 0, s]);
}

// ---------------------------------------------------------------------------
// the headboard

/** Its half outline [z, y]: rounded shoulders, the foot drawn down to a shallow point. */
const BOARD: readonly Pt[] = [[0, 2.022], [0.42, 2.02], [0.48, 2.005], [0.513, 1.968], [0.523, 1.91], [0.523, 1.74], [0.512, 1.655], [0.485, 1.615], [0.43, 1.592], [0, 1.522]];
const boardD = (y: number): number => 0.145 + (2.022 - y) * 0.235;

function headboard(m: MeshBuilder, X: At, kyushu: boolean): void {
  const P = (u: number, y: number, o: number): Vec3 => [X(boardD(y) - o), y, -u];
  const outer: Pt[] = [...BOARD, ...[...BOARD.slice(1, -1)].reverse().map(([z, y]): Pt => [-z, y])], n = outer.length;
  const inner = outer.map(([z, y]): Pt => [z * (1 - 0.036 / 0.523), 1.777 + (y - 1.777) * (1 - 0.034 / 0.25)]);
  m.scope("headboard", () => {
    const quad = (a: Vec3, b: Vec3, c: Vec3, e: Vec3, nn: Vec3): void => m.facets("boardFrame", [a, b, c, a, c, e], nn);
    const flat: Vec3[] = [];
    for (let i = 0; i < n; i++) {
      const a = outer[i]!, b = outer[(i + 1) % n]!, c = inner[(i + 1) % n]!, e = inner[i]!, mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.777];
      quad(P(a[0], a[1], 0.03), P(b[0], b[1], 0.03), P(c[0], c[1], 0.036), P(e[0], e[1], 0.036), [1, 0, 0]);
      const away: Vec3 = [0, mid[1] * 3, -mid[0]];
      quad(P(a[0], a[1], 0.03), P(b[0], b[1], 0.03), P(b[0], b[1], -0.14), P(a[0], a[1], -0.14), away);
      quad(P(e[0], e[1], 0.036), P(c[0], c[1], 0.036), P(c[0], c[1], 0.02), P(e[0], e[1], 0.02), [0, -away[1], -away[2]]);
      if (i > 0 && i + 1 < n) flat.push(P(inner[0]![0], inner[0]![1], 0.02), P(e[0], e[1], 0.02), P(c[0], c[1], 0.02));
    }
    m.facets("board", flat, [1, 0, 0]);
    const ink = (mat: string, tris: readonly Pt[]): void => m.facets(mat, tris.map(([u, v]): Vec3 => P(u, v, 0.025)), [1, 0, 0]);
    if (kyushu) {
      ink("mark", express(0, 1.912, 0.05, 0.46));
      // the joined R and E
      ink("mark", fan([[[-0.12, 1.735], [-0.12, 1.885], [0.0, 1.885], [0.035, 1.862], [0.035, 1.822], [0.0, 1.8], [-0.12, 1.8]], [[-0.03, 1.8], [0.055, 1.685]], [[0.15, 1.885], [0.062, 1.885], [0.062, 1.7], [0.15, 1.7]], [[0.062, 1.795], [0.14, 1.795]], [[-0.12, 1.735], [-0.12, 1.69]]].flatMap((l) => stripe(l as Pt[], 0.024))));
      // two lines of small print, too fine to read in any photograph
      ink("markDim", [...[-0.1, -0.045, 0.01, 0.065].flatMap((u) => bar(u, u + 0.04, 1.632, 1.65)), ...[-0.2, -0.09, 0.04].flatMap((u, i) => bar(u, u + [0.09, 0.11, 0.16][i]!, 1.59, 1.599))]);
    } else {
      // "Hibari" in hiragana over its Latin letters
      ink("boardInk", [...drawn(HI, -0.39, 1.735, 0.19, 0.2, 0.036), ...drawn(BA, -0.11, 1.735, 0.2, 0.2, 0.034), ...drawn(RI, 0.2, 1.735, 0.19, 0.2, 0.036)]);
      ink("boardRed", centred("HIBARI", 0, 1.625, 0.066, 0.062, 0.062, 0.018));
    }
    // its two clips below
    for (const s of [1, -1]) m.rod("boardFrame", [X(boardD(1.585)), 1.61, s * 0.3], [X(boardD(1.585) - 0.01), 1.535, s * 0.3], 0.014, 5);
  });
}

// ---------------------------------------------------------------------------
// the lettering

/** The JNR monogram [u, v] in metres from its left foot: J's long hook, N and R leaning back, R's foot run out. */
const JNR: readonly Pt[][] = [
  [[0, 0.25], [0.035, 0.205], [0.24, 0.205], [0.24, 0.25]], [[0.185, 0.205], [0.24, 0.205], [0.17, 0.0], [0.115, 0.0]], [[0.07, 0.06], [0.135, 0.06], [0.115, 0], [0.09, 0]],
  [[0.275, 0.25], [0.33, 0.25], [0.26, 0], [0.205, 0]], [[0.275, 0.25], [0.345, 0.25], [0.375, 0], [0.31, 0]], [[0.385, 0.25], [0.44, 0.25], [0.375, 0], [0.32, 0]],
  [[0.475, 0.25], [0.53, 0.25], [0.46, 0], [0.405, 0]], [[0.52, 0.25], [0.66, 0.25], [0.645, 0.205], [0.51, 0.205]], [[0.61, 0.215], [0.66, 0.25], [0.635, 0.1], [0.585, 0.1]], [[0.49, 0.14], [0.64, 0.14], [0.62, 0.098], [0.48, 0.098]], [[0.54, 0.1], [0.61, 0.1], [0.72, 0.042], [0.68, 0]], [[0.68, 0], [0.72, 0.042], [0.86, 0.042], [0.9, 0]],
];

export function drawMarks(m: MeshBuilder, X: At, on: On): void {
  const kyushu = isKyushu(m), hood = (d: number, y: number, s: number): Vec3 => on("side", [d, y], s, 0.006);
  headboard(m, X, kyushu);
  if (!kyushu) {
    m.scope("JNR monogram", () => sides(m, hood, "mark", 3.36, fan(JNR.map((p) => (areaOf(p) < 0 ? [...p].reverse() : p))).map(([u, v]): Pt => [u - 0.42, 2.46 + v])));
    return;
  }
  m.scope("lettering", () => {
    front(m, on, "mark", express(0, 2.075, 0.15, 1.5));
    front(m, on, "mark", [...wing(-1.035, -0.8, 2.075, 0.15), ...wing(1.035, 0.8, 2.075, 0.15)]);
    // the company's winged circle and its name
    front(m, on, "mark", [...ellipse(0, 1.415, 0.075, 0.068, 0.014, 14), ...wing(-0.17, -0.06, 1.385, 0.07), ...wing(0.17, 0.06, 1.385, 0.07), ...bar(-0.045, 0.045, 1.408, 1.424)]);
    front(m, on, "mark", centred("KYUSHU RAILWAY COMPANY", 0, 1.235, 0.068, 0.06, 0.0155, 0.014));
    m.facets("mark", centred("481-033", -0.03, 0.835, 0.075, 0.052, 0.009, 0.018).map(([u, v]): Vec3 => [X(-0.2395), v, -u]), [1, 0, 0]);
    // beside the crew's door: the RE device between its name, the car's number and the company's
    const d = 3.48;
    sides(m, hood, "mark", d, express(0, 2.735, 0.095, 1.06));
    sides(m, hood, "mark", d, [...ellipse(0, 2.485, 0.17, 0.195, 0.024, 20), ...wing(-0.37, -0.165, 2.44, 0.1), ...wing(0.37, 0.165, 2.44, 0.1)]);
    sides(m, hood, "mark", d, fan([[[-0.09, 2.385], [-0.09, 2.585], [0, 2.585], [0.025, 2.565], [0.025, 2.515], [0, 2.495], [-0.09, 2.495]], [[-0.03, 2.495], [0.045, 2.385]], [[0.13, 2.585], [0.055, 2.585], [0.055, 2.385], [0.13, 2.385]], [[0.055, 2.485], [0.12, 2.485]]].flatMap((l) => stripe(l as Pt[], 0.026))));
    sides(m, hood, "mark", d, centred("481-033", 0, 2.205, 0.056, 0.047, 0.008, 0.013));
    // the company's name again, 3 cm letters: a bar a word
    sides(m, hood, "mark", d, [...bar(-0.32, -0.14, 2.128, 2.15), ...bar(-0.1, 0.1, 2.128, 2.15), ...bar(0.14, 0.33, 2.128, 2.15)]);
    sides(m, hood, "mark", d, centred("JR", 0, 2.03, 0.065, 0.06, 0.008, 0.016));
  });
}
