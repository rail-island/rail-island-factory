// The Wagons-Lits steel cars' own parts (frCiwl.ts): the serif lettering and the crest in
// brass, the roof's overhanging end, the recessed vestibule with its oval-windowed door, the end
// wall with its lockers and bellows, the roof's ventilators, the boxes under the floor and the
// swan-neck bogie. d is metres back from the body's +X end, as in sliceBody.ts. Measured on the
// photographs named in assets/ciwl-car/SOURCES.md; see docs/models/france-trains.md.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { coupling, extrude } from "./dieselParts.ts";
import { doorLeaves, openable } from "./doors.ts";
import { block, side } from "./vehicleParts.ts";
import { sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { roundedOutline } from "./usTransit.ts";

export type XMap = (d: number) => number;
const span = (X: XMap, a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
const ordered = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

/** The body between the end walls, its half width; the vestibule's depth and half width; eaves and crown. */
export const L = 22.2;
export const W = 1.43;
export const VESTIBULE = 1.4;
export const VESTIBULE_W = 1.31;
export const FOOT = 1.1;
export const EAVES = 3.62;
export const CROWN = 4.32;
export const LEAN = 0.985;
const ARC = 8;
/** The entrance door: d from its end wall, its foot and head; the oval window's middle and half axes. */
export const DOOR: readonly [number, number] = [0.37, 1.12];
export const DOOR_Y: readonly [number, number] = [1.13, 3.5];
const OVAL = { y: 2.6, h: 0.76, w: 0.19 };

/** A plan ring wound the way `prism` and `loft` want it. */
function upright(ring: Ring): Ring {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, e = ring[(i + 1) % ring.length]!; area += a[0] * e[1] - e[0] * a[1]; }
  return area > 0 ? [...ring].reverse() : ring;
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

// --- the brass letters -----------------------------------------------------------------------------

/** A stroke of a letter in its unit cell: from (x0, y0) to (x1, y1); k 1 the thick strokes, 0 the thin ones and the serifs. */
type Stroke = readonly [number, number, number, number, number];
const CURVE_C: readonly Stroke[] = [[0.16, 0.28, 0.16, 0.72, 1], [0.16, 0.72, 0.38, 0.95, 0], [0.38, 0.95, 0.66, 0.95, 0], [0.66, 0.95, 0.86, 0.76, 0], [0.87, 0.68, 0.87, 0.98, 0], [0.16, 0.28, 0.38, 0.05, 0], [0.38, 0.05, 0.66, 0.05, 0]];
const STEM: readonly Stroke[] = [[0.27, 0, 0.27, 1, 1]];
const BOWL: readonly Stroke[] = [[0.05, 0.95, 0.66, 0.95, 0], [0.66, 0.95, 0.84, 0.82, 0], [0.84, 0.82, 0.84, 0.62, 1], [0.84, 0.62, 0.66, 0.47, 0], [0.66, 0.47, 0.27, 0.47, 0], [0.05, 0.05, 0.5, 0.05, 0]];

/** The capitals and figures the cars carry, with their serifs. */
const SERIF: Record<string, readonly Stroke[]> = {
  A: [[0.16, 0, 0.5, 1, 0], [0.5, 1, 0.84, 0, 1], [0.27, 0.33, 0.72, 0.33, 0], [0, 0.05, 0.33, 0.05, 0], [0.64, 0.05, 1, 0.05, 0]],
  B: [...STEM, ...BOWL, [0.66, 0.47, 0.88, 0.34, 0], [0.88, 0.34, 0.88, 0.18, 1], [0.88, 0.18, 0.68, 0.05, 0], [0.5, 0.05, 0.68, 0.05, 0]],
  C: [...CURVE_C, [0.66, 0.05, 0.88, 0.26, 0]],
  D: [...STEM, [0.05, 0.05, 0.6, 0.05, 0], [0.05, 0.95, 0.6, 0.95, 0], [0.6, 0.95, 0.85, 0.7, 0], [0.85, 0.3, 0.85, 0.7, 1], [0.85, 0.3, 0.6, 0.05, 0]],
  E: [...STEM, [0.05, 0.05, 0.9, 0.05, 0], [0.05, 0.95, 0.9, 0.95, 0], [0.27, 0.5, 0.64, 0.5, 0], [0.89, 0, 0.89, 0.3, 0], [0.89, 0.7, 0.89, 1, 0]],
  F: [...STEM, [0.05, 0.05, 0.5, 0.05, 0], [0.05, 0.95, 0.9, 0.95, 0], [0.27, 0.5, 0.64, 0.5, 0], [0.89, 0.7, 0.89, 1, 0]],
  G: [...CURVE_C, [0.66, 0.05, 0.84, 0.12, 0], [0.84, 0.02, 0.84, 0.42, 1], [0.6, 0.42, 1, 0.42, 0]],
  H: [...STEM, [0.76, 0, 0.76, 1, 1], [0.27, 0.5, 0.76, 0.5, 0], [0.03, 0.05, 0.47, 0.05, 0], [0.03, 0.95, 0.47, 0.95, 0], [0.56, 0.05, 0.98, 0.05, 0], [0.56, 0.95, 0.98, 0.95, 0]],
  I: [[0.5, 0, 0.5, 1, 1], [0.22, 0.05, 0.78, 0.05, 0], [0.22, 0.95, 0.78, 0.95, 0]],
  L: [...STEM, [0.05, 0.05, 0.9, 0.05, 0], [0.05, 0.95, 0.5, 0.95, 0], [0.89, 0, 0.89, 0.32, 0]],
  M: [[0.14, 0, 0.14, 1, 0], [0.86, 0, 0.86, 1, 1], [0.14, 1, 0.5, 0.25, 1], [0.5, 0.25, 0.86, 1, 0], [-0.02, 0.05, 0.3, 0.05, 0], [0.68, 0.05, 1.04, 0.05, 0]],
  N: [[0.2, 0, 0.2, 1, 0], [0.82, 0, 0.82, 1, 0], [0.2, 1, 0.82, 0, 1], [0.02, 0.05, 0.38, 0.05, 0], [0, 0.95, 0.25, 0.95, 0], [0.64, 0.95, 1, 0.95, 0]],
  O: [[0.16, 0.28, 0.16, 0.72, 1], [0.84, 0.28, 0.84, 0.72, 1], [0.16, 0.72, 0.38, 0.95, 0], [0.38, 0.95, 0.62, 0.95, 0], [0.62, 0.95, 0.84, 0.72, 0], [0.16, 0.28, 0.38, 0.05, 0], [0.38, 0.05, 0.62, 0.05, 0], [0.62, 0.05, 0.84, 0.28, 0]],
  P: [...STEM, ...BOWL],
  R: [...STEM, ...BOWL, [0.5, 0.47, 0.84, 0.03, 1], [0.76, 0.05, 1, 0.05, 0]],
  S: [[0.18, 0.8, 0.36, 0.95, 0], [0.36, 0.95, 0.64, 0.95, 0], [0.64, 0.95, 0.82, 0.78, 0], [0.84, 0.68, 0.84, 1, 0], [0.2, 0.82, 0.2, 0.64, 1], [0.2, 0.64, 0.8, 0.36, 1], [0.8, 0.36, 0.8, 0.18, 1], [0.8, 0.2, 0.64, 0.05, 0], [0.64, 0.05, 0.36, 0.05, 0], [0.36, 0.05, 0.16, 0.22, 0], [0.15, 0, 0.15, 0.32, 0]],
  T: [[0.5, 0, 0.5, 1, 1], [0.05, 0.95, 0.95, 0.95, 0], [0.07, 0.68, 0.07, 1, 0], [0.93, 0.68, 0.93, 1, 0], [0.25, 0.05, 0.75, 0.05, 0]],
  U: [[0.22, 0.24, 0.22, 1, 1], [0.8, 0.24, 0.8, 1, 0], [0.22, 0.24, 0.4, 0.05, 0], [0.4, 0.05, 0.62, 0.05, 0], [0.62, 0.05, 0.8, 0.24, 0], [0.02, 0.95, 0.43, 0.95, 0], [0.62, 0.95, 0.98, 0.95, 0]],
  V: [[0.15, 1, 0.5, 0, 1], [0.5, 0, 0.85, 1, 0], [-0.02, 0.95, 0.34, 0.95, 0], [0.68, 0.95, 1.02, 0.95, 0]],
  W: [[0.08, 1, 0.3, 0, 1], [0.3, 0, 0.5, 0.92, 0], [0.5, 0.92, 0.7, 0, 1], [0.7, 0, 0.92, 1, 0], [-0.06, 0.95, 0.24, 0.95, 0], [0.78, 0.95, 1.06, 0.95, 0]],
  X: [[0.14, 1, 0.84, 0, 1], [0.16, 0, 0.82, 1, 0], [0, 0.05, 0.34, 0.05, 0], [0.64, 0.05, 1.02, 0.05, 0], [-0.02, 0.95, 0.34, 0.95, 0], [0.64, 0.95, 1, 0.95, 0]],
  "-": [[0.22, 0.45, 0.78, 0.45, 1]],
  // the raised o of No
  "*": [[0.2, 0.62, 0.2, 0.92, 0], [0.2, 0.92, 0.62, 0.92, 0], [0.62, 0.92, 0.62, 0.62, 0], [0.62, 0.62, 0.2, 0.62, 0], [0.16, 0.42, 0.66, 0.42, 0]],
  " ": [],
  "1": [[0.5, 0, 0.5, 1, 1], [0.28, 0.78, 0.5, 0.95, 0], [0.24, 0.05, 0.76, 0.05, 0]],
  "2": [[0.16, 0.72, 0.34, 0.95, 0], [0.34, 0.95, 0.64, 0.95, 0], [0.64, 0.95, 0.82, 0.8, 0], [0.82, 0.8, 0.82, 0.62, 1], [0.82, 0.62, 0.18, 0.08, 0], [0.14, 0.08, 0.88, 0.08, 1]],
  "3": [[0.16, 0.78, 0.34, 0.95, 0], [0.34, 0.95, 0.64, 0.95, 0], [0.64, 0.95, 0.8, 0.82, 0], [0.8, 0.82, 0.8, 0.66, 1], [0.8, 0.66, 0.48, 0.54, 0], [0.48, 0.54, 0.84, 0.38, 0], [0.84, 0.38, 0.84, 0.2, 1], [0.84, 0.2, 0.64, 0.05, 0], [0.64, 0.05, 0.32, 0.05, 0], [0.32, 0.05, 0.14, 0.24, 0]],
  "4": [[0.66, 0, 0.66, 1, 1], [0.66, 1, 0.1, 0.3, 0], [0.1, 0.3, 0.94, 0.3, 0], [0.44, 0.05, 0.88, 0.05, 0]],
  "5": [[0.24, 0.52, 0.28, 0.93, 0], [0.26, 0.92, 0.84, 0.92, 1], [0.24, 0.54, 0.62, 0.6, 0], [0.62, 0.6, 0.84, 0.44, 0], [0.84, 0.44, 0.84, 0.2, 1], [0.84, 0.2, 0.62, 0.05, 0], [0.62, 0.05, 0.3, 0.05, 0], [0.3, 0.05, 0.14, 0.22, 0]],
  "6": [[0.2, 0.2, 0.2, 0.7, 1], [0.2, 0.7, 0.5, 0.95, 0], [0.5, 0.95, 0.78, 0.86, 0], [0.2, 0.5, 0.6, 0.58, 0], [0.6, 0.58, 0.82, 0.42, 0], [0.82, 0.42, 0.82, 0.2, 1], [0.82, 0.2, 0.62, 0.05, 0], [0.62, 0.05, 0.4, 0.05, 0], [0.4, 0.05, 0.2, 0.2, 0]],
};

/** A stroke's bar as two triangles. */
function bar(x0: number, y0: number, x1: number, y1: number, t: number): Pt[] {
  const l = Math.max(1e-9, Math.hypot(x1 - x0, y1 - y0)), nx = (-(y1 - y0) / l) * (t / 2), ny = ((x1 - x0) / l) * (t / 2);
  const a: Pt = [x0 + nx, y0 + ny], b: Pt = [x0 - nx, y0 - ny], c: Pt = [x1 - nx, y1 - ny], e: Pt = [x1 + nx, y1 + ny];
  return [a, b, c, a, c, e];
}

/** Serif capitals on the side s, h tall on `pitch`, centred at d with their foot at y, reading left to right from outside. */
export function serifText(m: MeshBuilder, b: SliceBody, X: XMap, s: number, mat: string, text: string, d: number, y: number, h: number, pitch: number): void {
  const w = pitch * 0.76, u0 = -(text.length * pitch - (pitch - w)) / 2;
  const tris: Pt[] = [];
  for (let i = 0; i < text.length; i++) {
    const strokes = SERIF[text[i]!];
    if (!strokes) throw new Error(`ciwl: no serif letter for "${text[i]!}"`);
    for (const [x0, y0, x1, y1, k] of strokes)
      for (const [u, v] of bar(u0 + i * pitch + x0 * w, y + y0 * h, u0 + i * pitch + x1 * w, y + y1 * h, h * (k > 0 ? 0.23 : 0.115))) tris.push([d - s * u, v]);
  }
  sideDecal(m, b, X, s, mat, tris, 0.007);
}

/** The letterboard's words and the d each spans from its first letter to its last, on the side read toward +X. */
const WORDS: ReadonlyArray<{ text: string; d: readonly [number, number] }> = [
  { text: "COMPAGNIE", d: [19.43, 18.03] }, { text: "INTERNATIONALE", d: [17.16, 14.9] }, { text: "DES", d: [14.14, 13.66] }, { text: "WAGONS", d: [12.91, 11.9] }, { text: "-", d: [11.72, 11.58] },
  { text: "LITS", d: [11.4, 10.81] }, { text: "ET", d: [10.13, 9.85] }, { text: "DES", d: [9.14, 8.67] }, { text: "GRANDS", d: [8.02, 7.04] }, { text: "EXPRESS", d: [6.26, 5.14] }, { text: "EUROPEENS", d: [4.43, 3.01] },
];

export function letterboard(m: MeshBuilder, b: SliceBody, X: XMap, s: number): void {
  m.scope("letterboard", () => {
    for (const w of WORDS) {
      // seen from outside the other side the same line starts at the other end
      const mid = (w.d[0] + w.d[1]) / 2, n = w.text.length;
      serifText(m, b, X, s, "brass", w.text, s > 0 ? mid : L - mid, 3.455, 0.135, n > 1 ? (w.d[0] - w.d[1]) / (n - 0.24) : 0.16);
    }
  });
}

// --- the crest ---------------------------------------------------------------------------------------

/** The company's crest in the emblem photograph's pixels (x right, y down, its middle at 645, 425): triangles. */
function crestShape(): Pt[] {
  const out: Pt[] = [];
  const poly = (p: ReadonlyArray<Pt>): void => { for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!); };
  const line = (x0: number, y0: number, x1: number, y1: number, t: number): void => { out.push(...bar(x0, y0, x1, y1, t)); };
  // the garter: an oval band, broken at the top for the scroll with DES
  const ring = (t: number, k: number): Pt => [645 + (355 - k) * Math.sin(t), 397 - (292 - k) * Math.cos(t)];
  const N = 22, t0 = 0.19;
  for (let i = 0; i < N; i++) {
    const a = t0 + ((2 * Math.PI - 2 * t0) * i) / N, c = t0 + ((2 * Math.PI - 2 * t0) * (i + 1)) / N;
    const p = ring(a, 0), q = ring(c, 0), r = ring(c, 54), o = ring(a, 54);
    out.push(p, q, r, p, r, o);
  }
  poly([[598, 142], [686, 142], [684, 190], [604, 190]]);
  for (const e of [-1, 1]) {
    const x = (v: number): number => 645 + e * v;
    poly([[x(50), 178], [x(112), 168], [x(104), 205], [x(70), 218], [x(36), 216]]);
    // the lion rampant facing the monogram: mane and head, body, paws, hind legs, tail
    poly([[x(150), 292], [x(126), 254], [x(96), 262], [x(82), 292], [x(104), 314], [x(140), 322]]);
    poly([[x(150), 300], [x(98), 310], [x(84), 372], [x(122), 404], [x(160), 388]]);
    line(x(112), 332, x(36), 324, 20);
    line(x(106), 356, x(44), 372, 18);
    poly([[x(160), 388], [x(118), 400], [x(148), 462], [x(178), 462], [x(160), 424]]);
    poly([[x(124), 392], [x(86), 386], [x(72), 442], [x(94), 446], [x(104), 416]]);
    line(x(158), 384, x(184), 330, 11);
    line(x(184), 330, x(168), 288, 13);
    line(x(190), 474, x(62), 462, 24);
    // the laurel: its branch and the sprigs of leaves along it
    line(x(20), 690, x(240), 610, 11);
    line(x(240), 610, x(395), 440, 11);
    for (const [u, v, du, dv] of [[395, 440, 8, -66], [395, 440, -42, -30], [385, 470, -56, 4], [372, 500, 46, -30], [350, 530, -62, -18], [350, 535, 60, -4], [318, 560, 58, 26], [300, 580, 4, 74], [275, 585, -46, -46], [245, 606, 30, 62], [232, 560, 6, -84], [205, 560, -46, -30], [165, 580, -34, -56], [85, 600, -4, -58], [90, 612, 62, -44]] as const) {
      const k = 0.2;
      poly([[x(u), v], [x(u + du * 0.5 - dv * k), v + dv * 0.5 + du * k], [x(u + du), v + dv], [x(u + du * 0.5 + dv * k), v + dv * 0.5 - du * k]]);
    }
    // the ribbon's tails under the knot
    line(x(70), 690, x(200), 712, 20);
    line(x(200), 712, x(252), 640, 22);
  }
  // the knot, the monogram between the lions
  poly([[590, 640], [645, 592], [738, 612], [700, 690], [650, 726], [604, 690]]);
  line(655, 690, 622, 756, 14);
  line(645, 320, 645, 268, 10);
  for (const [x0, y0, x1, y1] of [[618, 338, 645, 310], [645, 310, 672, 338], [672, 338, 645, 366], [645, 366, 618, 338], [645, 366, 590, 450], [645, 366, 700, 450], [606, 420, 684, 420], [628, 360, 664, 450]] as const) line(x0, y0, x1, y1, 11);
  return out;
}

/** The crest on the lower panel, centred at d and y, `w` wide over its laurels. */
export function crest(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d: number, y: number, w: number): void {
  const k = w / 860;
  m.scope("crest", () => sideDecal(m, b, X, s, "brass", crestShape().map(([u, v]): Pt => [d - s * (u - 645) * k, y - (v - 425) * k * 1.06]), 0.008));
}

/** The white enamel route board on its hooks, centred at d; the line of its text as the eye reads it from the platform. */
export function routeBoard(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d: number, y: number): void {
  m.scope("route board", () => {
    const w = 0.485, h = 0.125;
    sidePanel(m, b, X, s, "enamel", d - w, d + w, y - h, y + h, 0.022, 0.014);
    const at = (u0: number, u1: number, v0: number, v1: number): Pt[] => rect(Math.min(d - s * u0, d - s * u1), Math.max(d - s * u0, d - s * u1), y + v0, y + v1);
    const ink: Pt[] = [...at(-0.46, 0.46, 0.1, 0.106), ...at(-0.46, 0.46, -0.106, -0.1), ...at(-0.46, -0.452, -0.1, 0.1), ...at(0.452, 0.46, -0.1, 0.1)];
    // VENEZIA - KRAKOW - DRESDEN over PARIS - CALAIS - LONDON, letter by letter as upright ticks
    for (const [u, n, v] of [[-0.37, 7, 0.028], [-0.085, 6, 0.028], [0.19, 7, 0.028], [-0.27, 5, -0.05], [-0.055, 6, -0.05], [0.16, 6, -0.05]] as const)
      for (let i = 0; i < n; i++) ink.push(...at(u + i * 0.028, u + i * 0.028 + 0.016, v, v + 0.046));
    for (const u of [-0.42, 0.405]) ink.push(...at(u, u + 0.018, -0.07, 0.04));
    sideDecal(m, b, X, s, "ink", ink, 0.025);
    for (const u of [-0.41, 0.41]) sidePanel(m, b, X, s, "gear", d + u - 0.014, d + u + 0.014, y + h - 0.02, y + h + 0.045, 0.034, 0.03);
  });
}

// --- the roof ---------------------------------------------------------------------------------------------

/** The crown over the vestibule, from the rim back. */
const HOOD: ReadonlyArray<readonly [number, number]> = [[0, 4.19], [0.15, 4.235], [0.35, 4.275], [0.65, 4.305], [1.0, 4.317], [VESTIBULE + 0.02, CROWN]];
/** The rim: its crown, how far it stands out over the end wall at the eaves and at the crown. */
export const RIM = { crown: 4.15, eave: 0.06, top: 0.2 };
const HALF = W * LEAN;
const arcAt = (crown: number, k: number, inset = 0): Pt => { const t = (k / ARC) * (Math.PI / 2); return [(HALF - inset) * Math.cos(t), EAVES + (crown - inset - EAVES) * Math.sin(t)]; };

/** The roof's end over the +X vestibule: the full section carried on over the recessed doors and out past the end wall, its crown falling, the rim leaning forward; the dark soffit under it, the blue bulkhead it covers. */
export function roofEnd(m: MeshBuilder, X: XMap): void {
  const rim = (k: number): number => -(RIM.eave + (RIM.top - RIM.eave) * Math.sin((k / ARC) * (Math.PI / 2)));
  const at = (d: number, p: Pt, s: number): Vec3 => [X(d), p[1], s * p[0]];
  for (const s of [1, -1])
    m.scope(s > 0 ? "right eave" : "left eave", () => {
      for (let k = 0; k < ARC; k++) {
        const t = ((k + 0.5) / ARC) * (Math.PI / 2), up: Vec3 = [0.05, Math.sin(t), s * Math.cos(t)];
        let a = at(rim(k), arcAt(RIM.crown, k), s), c = at(rim(k + 1), arcAt(RIM.crown, k + 1), s);
        for (const [d, crown] of HOOD) {
          const e = at(d, arcAt(crown, k), s), f = at(d, arcAt(crown, k + 1), s);
          m.facets("roofG", [a, c, f, a, f, e], up);
          a = e;
          c = f;
        }
        // the rim's edge, its soffit back to the bulkhead
        const p = at(rim(k), arcAt(RIM.crown, k), s), q = at(rim(k + 1), arcAt(RIM.crown, k + 1), s), i = at(rim(k), arcAt(RIM.crown, k, 0.045), s), j = at(rim(k + 1), arcAt(RIM.crown, k + 1, 0.045), s);
        m.facets("roofG", [p, q, j, p, j, i], [1, 0, 0]);
        const g = at(0.01, arcAt(RIM.crown, k, 0.045), s), h = at(0.01, arcAt(RIM.crown, k + 1, 0.045), s);
        m.facets("soffit", [i, j, h, i, h, g], [0, -Math.sin(t), -s * Math.cos(t)]);
        // the bulkhead under the roof, wider than the vestibule below it
        m.facets("blue", [[X(-0.008), EAVES, 0], at(-0.008, arcAt(RIM.crown, k, 0.03), s), at(-0.008, arcAt(RIM.crown, k + 1, 0.03), s)], [1, 0, 0]);
      }
      // the eave over the door, seen from below
      const z0 = VESTIBULE_W * LEAN - 0.01, y = EAVES - 0.012;
      m.facets("soffit", [[X(-RIM.eave), y, s * z0], [X(VESTIBULE), y, s * z0], [X(VESTIBULE), y, s * HALF], [X(-RIM.eave), y, s * z0], [X(VESTIBULE), y, s * HALF], [X(-RIM.eave), y, s * HALF]], [0, -1, 0]);
      // the rain strip curving over the door to the rim's corner
      const strip: ReadonlyArray<Pt> = [[1.5, 2.45], [1.15, 2.5], [0.8, 2.3], [0.45, 1.75], [0.15, 0.95], [-0.05, 0.2]];
      const on = (d: number, k: number, off: number): Vec3 => {
        let crown = RIM.crown;
        for (let i = 0; i < HOOD.length; i++) {
          const d0 = i === 0 ? -0.1 : HOOD[i - 1]![0], c0 = i === 0 ? RIM.crown : HOOD[i - 1]![1];
          if (d > d0) crown = c0 + (HOOD[i]![1] - c0) * Math.min(1, (d - d0) / (HOOD[i]![0] - d0));
        }
        const p = arcAt(crown, k, -off);
        return [X(d), p[1], s * p[0]];
      };
      for (let i = 0; i + 1 < strip.length; i++) m.rod("roofEdge", on(strip[i]![0], strip[i]![1], 0.006), on(strip[i + 1]![0], strip[i + 1]![1], 0.006), 0.017, 4, false);
    });
}

/** The gutter along the eaves, its darker underside over the letterboard. */
export function gutter(m: MeshBuilder, X: XMap): void {
  const [x0, x1] = span(X, -RIM.eave, L + RIM.eave);
  for (const s of [1, -1])
    m.scope("gutter", () => {
      block(m, "roofG", x0, x1, EAVES - 0.018, EAVES + 0.035, ...side(s, HALF - 0.03, HALF + 0.045));
      block(m, "soffit", x0 + 0.004, x1 - 0.004, EAVES - 0.026, EAVES - 0.018, ...side(s, HALF - 0.015, HALF + 0.04));
    });
}

/** The roof sheets' seams, across from eave to eave. */
export function roofSeams(m: MeshBuilder, X: XMap, ds: readonly number[]): void {
  m.scope("roof seams", () => {
    for (const d of ds)
      for (const s of [1, -1])
        for (let k = 0; k < ARC; k++) {
          const t = ((k + 0.5) / ARC) * (Math.PI / 2), p = arcAt(CROWN, k, -0.005), q = arcAt(CROWN, k + 1, -0.005);
          const P = (u: number, r: Pt): Vec3 => [X(d + u), r[1], s * r[0]];
          m.facets("roofEdge", [P(-0.012, p), P(0.012, p), P(0.012, q), P(-0.012, p), P(0.012, q), P(-0.012, q)], [0, Math.sin(t), s * Math.cos(t)]);
        }
  });
}

/** The round ventilators on the sleeping car's roof: short drums lying across it, their hubs dark. */
export function drumVent(m: MeshBuilder, x: number, z: number): void {
  const t = Math.sqrt(1 - (z / HALF) ** 2), y = EAVES + (CROWN - EAVES) * t;
  m.scope("drum ventilator", () => {
    extrude(m, "roofG", "z", ngon(10, 0.15, 0, x, y + 0.1), [z - 0.09, z + 0.09]);
    for (const s of [1, -1]) {
      const hub = ngon(6, 0.055, 0, x, y + 0.1).map(([u, v]): Vec3 => [u, v, z + s * 0.095]);
      m.facets("soffit", [hub[0]!, hub[1]!, hub[2]!, hub[0]!, hub[2]!, hub[3]!, hub[0]!, hub[3]!, hub[4]!, hub[0]!, hub[4]!, hub[5]!], [0, 0, s]);
    }
    m.box("roofEdge", x, z, 0.34, 0.14, y - 0.06, y + 0.03);
  });
}

/** A low domed ventilator on the ridge. */
export function domeVent(m: MeshBuilder, x: number): void {
  m.scope("dome ventilator", () => {
    m.prism("roofEdge", ngon(8, 0.15, 0, x, 0), CROWN - 0.03, CROWN + 0.045);
    m.loft("roofG", ngon(8, 0.22, 0, x, 0), CROWN + 0.045, ngon(8, 0.1, 0, x, 0), CROWN + 0.11);
    m.cap("roofG", ngon(8, 0.22, 0, x, 0), CROWN + 0.045, false);
  });
}

/** The mushroom and the flat hatch over the sleeping car's vestibule end. */
export function roofHatch(m: MeshBuilder, x0: number, x1: number): void {
  m.scope("roof hatch", () => {
    m.prism("roofEdge", ngon(8, 0.06, 0, x0, 0.3), CROWN - 0.06, CROWN + 0.1, false);
    m.loft("roofG", ngon(8, 0.15, 0, x0, 0.3), CROWN + 0.1, ngon(8, 0.07, 0, x0, 0.3), CROWN + 0.15);
    m.cap("soffit", ngon(8, 0.15, 0, x0, 0.3), CROWN + 0.1, false);
    m.box("roofG", x1, 0, 0.62, 0.6, CROWN - 0.06, CROWN + 0.09);
    m.box("roofEdge", x1, 0, 0.68, 0.66, CROWN + 0.09, CROWN + 0.115);
    m.box("roofEdge", x1 - 0.1, 0, 0.3, 0.3, CROWN + 0.115, CROWN + 0.16);
  });
}

/** The heater's hooked pipe and the plain one beside it, near one end of the roof. */
export function roofPipes(m: MeshBuilder, x: number, z: number): void {
  m.scope("roof pipes", () => {
    const r = 0.045, y = CROWN - 0.06;
    const hook: ReadonlyArray<readonly [number, number]> = [[0, y], [0, y + 0.22], [0.06, y + 0.29], [0.14, y + 0.29], [0.19, y + 0.22], [0.19, y + 0.14]];
    for (let i = 0; i + 1 < hook.length; i++) m.rod("roofEdge", [x + hook[i]![0], hook[i]![1], z], [x + hook[i + 1]![0], hook[i + 1]![1], z], r, 6);
    m.rod("roofEdge", [x - 0.25, y, z], [x - 0.25, y + 0.3, z], r, 6);
  });
}

// --- the vestibule ------------------------------------------------------------------------------------------

/** The door window's outline: a tall oval drawn out to its tips, `k` bigger all round. */
function ovalOutline(d: number, k: number): Pt[] {
  const N = 9, half = (t: number): number => (OVAL.w + k) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.6);
  const ts = Array.from({ length: N }, (_, i): number => -Math.cos((Math.PI * i) / (N - 1)));
  const up = ts.map((t): Pt => [d + half(t), OVAL.y + (OVAL.h + k) * t]);
  const down = ts.slice(1, -1).map((t): Pt => [d - half(-t), OVAL.y - (OVAL.h + k) * t]);
  return [...up, ...down];
}

/** The entrance door on side s over d0..d1: the blue leaf hinged at the jamb toward the car's end, opening inward, its brass-edged oval window, kick plate and handle. */
export function vestibuleDoor(m: MeshBuilder, b: SliceBody, X: XMap, s: number, d0: number, d1: number): void {
  const k = 0.02, front = d0 < L / 2, [x0, x1] = span(X, d0 + k, d1 - k), [y0, y1] = [DOOR_Y[0] + k, DOOR_Y[1] - k];
  const mid = (d0 + d1) / 2;
  m.scope("door frame", () => {
    // the joint round the leaf and the beads beside it
    for (const [a, e] of [[d0, d0 + k], [d1 - k, d1]] as const) sidePanel(m, b, X, s, "joint", a, e, DOOR_Y[0], DOOR_Y[1], 0.003, 0.02);
    sidePanel(m, b, X, s, "joint", d0 + k, d1 - k, DOOR_Y[0], y0, 0.003, 0.02);
    sidePanel(m, b, X, s, "joint", d0 + k, d1 - k, y1, DOOR_Y[1], 0.003, 0.02);
    for (const d of [d0 - 0.045, d1 + 0.045]) sidePanel(m, b, X, s, "blue", d - 0.022, d + 0.022, DOOR_Y[0], DOOR_Y[1], 0.018, 0.02);
  });
  const leaf = doorLeaves(x0, x1, s, { kind: "swing", leaves: 1, from: front ? "high" : "low" })[0]!;
  openable(m, (mm, o) =>
    mm.moved(leaf.move(o, sideAt(b, mid, 2.3, s).z), () => {
      const flat = (mat: string, p: ReadonlyArray<Pt>, proud: number): void => {
        const tris: Pt[] = [];
        for (let i = 1; i + 1 < p.length; i++) tris.push(p[0]!, p[i]!, p[i + 1]!);
        sideDecal(mm, b, X, s, mat, tris, proud);
      };
      mm.scope("leaf", () => {
        sidePanel(mm, b, X, s, "blue", d0 + k, d1 - k, y0, y1, 0.006, 0.03);
        // the brass edge of the window, the bar across it
        flat("brass", ovalOutline(mid, 0.026), 0.009);
        flat("joint", ovalOutline(mid, 0.004), 0.0115);
        // the kick plate: a bright roll over the engraved plate, the bronze maker's plate under them
        sidePanel(mm, b, X, s, "brass", d0 + 0.05, d1 - 0.05, 1.46, 1.55, 0.026, 0.02);
        sidePanel(mm, b, X, s, "brassDark", d0 + 0.05, d1 - 0.05, 1.33, 1.455, 0.014, 0.01);
        sidePanel(mm, b, X, s, "bronze", d0 + 0.12, d1 - 0.12, 1.185, 1.3, 0.011, 0.006);
        // the lever handle on its plate, at the edge away from the hinge
        const u = front ? d1 - 0.09 : d0 + 0.09, dir = front ? -1 : 1;
        sidePanel(mm, b, X, s, "brass", u - 0.02, u + 0.02, 2.32, 2.58, 0.012, 0.006);
        sidePanel(mm, b, X, s, "brass", Math.min(u, u + dir * 0.1), Math.max(u, u + dir * 0.1), 2.47, 2.495, 0.045, 0.02);
      });
      mm.scope("glass", () => {
        flat("glass", ovalOutline(mid, 0), 0.014);
        sideDecal(mm, b, X, s, "brass", rect(mid - 0.18, mid + 0.18, 2.755, 2.775), 0.017);
      });
    }));
}

/** Beside and under the doors of the +X vestibule: the curved brass grab rails, the two step boards on their hangers. */
export function vestibuleFittings(m: MeshBuilder, X: XMap): void {
  const z = VESTIBULE_W;
  for (const s of [1, -1]) {
    m.scope("grab rails", () => {
      for (const [d, lo, hi] of [[1.28, 1.3, 2.84], [0.25, 1.38, 2.9]] as const) {
        const x = X(d), out = z + 0.075, r = 0.016;
        m.rod("brass", [x, lo + 0.07, s * out], [x, hi - 0.07, s * out], r, 5, false);
        for (const [y, bend] of [[lo, 0.07], [hi, -0.07]] as const) {
          m.rod("brass", [x, y, s * (z - 0.01)], [x, y, s * (out - 0.035)], r, 5, false);
          m.rod("brass", [x, y, s * (out - 0.035)], [x, y + bend, s * out], r, 5, false);
          block(m, "brass", x - 0.022, x + 0.022, y - 0.055, y + 0.055, ...side(s, z - 0.02, z + 0.008));
        }
      }
    });
    m.scope("steps", () => {
      const board = (d0: number, d1: number, y: number, z1: number): void => block(m, "stepG", ...span(X, d0, d1), y, y + 0.032, ...side(s, 1.06, z1));
      board(0.14, 1.36, 1.058, 1.42);
      board(0.08, 1.42, 0.6, 1.46);
      for (const d of [0.24, 1.2]) for (const q of [1.12, 1.38]) m.rod("stepG", [X(d), 0.625, s * q], [X(d), 1.065, s * q], 0.014, 5, false);
    });
  }
}

// --- the end wall ------------------------------------------------------------------------------------------------

/** The +X end beyond its wall at x = L / 2: the gangway's bellows, the lockers on either side of it, the door behind, the buffers and the screw coupling; `gap` to the coupling plane. */
export function endWall(m: MeshBuilder, gap: number): void {
  const wall = L / 2, top = 3.72, lo = 1.27;
  m.scope("lockers", () => {
    for (const s of [1, -1]) {
      const plan = (x0: number, x1: number, x2: number): Ring => upright([[wall + x0, s * 0.66], [wall + x2, s * 0.66], [wall + x2, s * 0.9], [wall + x1, s * 1.21], [wall + x0, s * 1.21]]);
      const body = plan(-0.01, 0.16, 0.42);
      m.prism("blue", body, 1.62, 3.36, false);
      m.cap("blue", body, 1.62, false);
      m.loft("blue", body, 3.36, plan(-0.01, 0.1, 0.3), 3.42);
      // the revision panel on the slanted face
      const n = Math.hypot(0.26, 0.31), nx = 0.31 / n, nz = 0.26 / n;
      const P = (u: number, y: number): Vec3 => [wall + 0.42 - 0.26 * u + nx * 0.005, y, s * (0.9 + 0.31 * u + nz * 0.005)];
      const tris: Vec3[] = [];
      const q = (u0: number, u1: number, y0: number, y1: number): void => { tris.push(P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y0), P(u1, y1), P(u0, y1)); };
      for (const y of [2.42, 2.55, 2.68, 2.81, 2.94]) q(0.2, 0.8, y, y + 0.008);
      for (const u of [0.2, 0.78]) q(u, u + 0.02, 2.42, 2.948);
      for (const y of [2.475, 2.605, 2.735, 2.865]) q(0.26, 0.55, y, y + 0.025);
      m.facets("enamel", tris, [nx, 0, s * nz]);
    }
  });
  m.scope("gangway", () => {
    // the folds: an arch with rounded shoulders, in and out between the wall and the coupling plane
    const arch = (w: number, t: number): Pt[] => {
      const r = 0.24, out: Pt[] = [[w, lo]];
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * (Math.PI / 2); out.push([w - r + r * Math.cos(a), t - r + r * Math.sin(a)]); }
      return [...out, ...out.map(([z, y]): Pt => [-z, y]).reverse()];
    };
    const folds = 5, step = (gap - 0.035) / (2 * folds);
    const ribs = (mat: string, xa: number, xb: number, p: Pt[], q: Pt[]): void => {
      for (let i = 0; i + 1 < p.length; i++) {
        const A: Vec3 = [xa, p[i]![1], p[i]![0]], B: Vec3 = [xa, p[i + 1]![1], p[i + 1]![0]], C: Vec3 = [xb, q[i + 1]![1], q[i + 1]![0]], D: Vec3 = [xb, q[i]![1], q[i]![0]];
        const cz = (A[2] + B[2]) / 2, cy = (A[1] + B[1]) / 2 - 2.9;
        m.facets(mat, [A, B, C, A, C, D], [0, Math.max(0, cy), cz]);
      }
    };
    const inner = arch(0.5, top - 0.07), outer = arch(0.585, top), edge = arch(0.592, top + 0.007);
    for (let i = 0; i < folds; i++) {
      const x = wall + 2 * i * step;
      ribs("bellows", x, x + step - 0.008, inner, outer);
      ribs("bellowsEdge", x + step - 0.008, x + step + 0.008, edge, edge);
      ribs("bellows", x + step + 0.008, x + 2 * step, outer, inner);
    }
    // the bellows from inside
    const lining = arch(0.49, top - 0.08);
    for (let i = 0; i + 1 < lining.length; i++) {
      const p = lining[i]!, q = lining[i + 1]!, a: Vec3 = [wall, p[1], p[0]], e: Vec3 = [wall, q[1], q[0]], x = wall + gap - 0.035;
      m.facets("bellows", [a, e, [x, q[1], q[0]], a, [x, q[1], q[0]], [x, p[1], p[0]]], [0, Math.min(0, 2.9 - (p[1] + q[1]) / 2), -(p[0] + q[0]) / 2]);
    }
    // the frame at the coupling plane, open to the door behind it
    const [f0, f1] = [wall + gap - 0.035, wall + gap - 0.006];
    for (const s of [1, -1]) {
      block(m, "gear", f0, f1, lo, top - 0.3, ...side(s, 0.44, 0.58));
      const c: Ring = [[s * 0.44, top - 0.3], [s * 0.58, top - 0.3], [s * 0.4, top - 0.02], [s * 0.36, top - 0.14]];
      extrude(m, "gear", "x", c, [f0, f1]);
    }
    block(m, "gear", f0, f1, top - 0.14, top - 0.02, -0.36, 0.36);
    block(m, "gear", wall - 0.01, wall + gap - 0.05, lo - 0.05, lo, -0.58, 0.58);
  });
  m.scope("end door", () => {
    block(m, "bronze", wall - 0.02, wall + 0.004, lo + 0.004, 3.24, -0.38, 0.38);
    const x = wall + 0.007;
    m.facets("glass", [[x, 2.2, -0.25], [x, 2.2, 0.25], [x, 3.05, 0.25], [x, 2.2, -0.25], [x, 3.05, 0.25], [x, 3.05, -0.25]], [1, 0, 0]);
  });
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      extrude(m, "gear", "x", ngon(10, 0.085, 0, s * 1.08, 1.47), [wall - 0.01, wall + 0.09]);
      extrude(m, "lampRed", "x", ngon(10, 0.065, 0, s * 1.08, 1.47), [wall + 0.09, wall + 0.1]);
    }
  });
  m.scope("buffer beam", () => block(m, "gear", wall - 0.3, wall + 0.02, 0.84, 1.24, -1.24, 1.24));
  for (const s of [1, -1])
    m.scope(s > 0 ? "right buffer" : "left buffer", () => {
      const z = s * 0.875, y = 1.06;
      extrude(m, "gear", "x", ngon(8, 0.17, Math.PI / 8, z, y), [wall + 0.02, wall + 0.07]);
      extrude(m, "gear", "x", ngon(12, 0.125, 0, z, y), [wall + 0.07, wall + 0.36]);
      extrude(m, "stepG", "x", ngon(10, 0.095, 0, z, y), [wall + 0.36, wall + gap - 0.05]);
      m.scope("head", () => extrude(m, "gear", "x", roundedOutline(z - 0.3, z + 0.3, y - 0.18, y + 0.18, 0.07), [wall + gap - 0.05, wall + gap]));
      for (const k of [1, -1]) {
        const rib = upright([[wall + gap - 0.05, z + k * 0.25], [wall + gap - 0.05, z + k * 0.09], [wall + gap - 0.2, z + k * 0.09]]);
        m.prism("gear", rib, y - 0.02, y + 0.02);
        m.cap("gear", rib, y - 0.02, false);
      }
    });
  m.scope("heating cock", () => {
    block(m, "gear", wall - 0.05, wall + 0.16, 0.66, 0.84, 0.5, 0.58);
    block(m, "cockRed", wall + 0.1, wall + 0.2, 0.5, 0.7, 0.47, 0.5);
  });
  coupling(m, 1, wall + 0.02, 1.0);
}

// --- below the floor -----------------------------------------------------------------------------------------------

/** The sole bar under both sides and the cases between the bogies: [d0, d1, foot, paint] from the +X end on the +Z side, turned for the other. */
export function underframe(m: MeshBuilder, X: XMap, cases: ReadonlyArray<readonly [number, number, number, string]>): void {
  m.scope("sole bar", () => {
    for (const s of [1, -1]) block(m, "under", ...span(X, VESTIBULE + 0.03, L - VESTIBULE - 0.03), 0.97, FOOT - 0.004, ...side(s, 1.26, 1.34));
    block(m, "under", ...span(X, 5.2, L - 5.2), 0.72, FOOT - 0.006, -0.32, 0.32);
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right cases" : "left cases", () => {
      for (const [a, c, y, mat] of cases) {
        const d0 = s > 0 ? a : L - c, d1 = s > 0 ? c : L - a, [x0, x1] = span(X, d0, d1);
        block(m, mat, x0, x1, y, FOOT - 0.01, ...side(s, 0.34, 1.2));
        // the yellow warning sign on the dark cases
        if (mat !== "battery") {
          const u = x0 + 0.22, v = y + 0.16, k = 0.075;
          m.facets("warning", [[u - k, v, s * 1.204], [u + k, v, s * 1.204], [u, v + k * 1.7, s * 1.204]], [0, 0, s]);
        }
        // the lid's rim, its clasps and the hangers over it
        block(m, "gear", x0 + 0.03, x1 - 0.03, 0.9, 0.93, ...side(s, 1.2, 1.215));
        const n = Math.max(1, Math.round((d1 - d0) / 0.65));
        for (let i = 0; i < n; i++) {
          const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
          block(m, "gear", x - 0.022, x + 0.022, y + 0.12, 0.9, ...side(s, 1.2, 1.222));
        }
      }
      // the brake cylinder, the generator on its axle side
      const xb = X(s > 0 ? 15.95 : L - 15.95);
      extrude(m, "gear", "x", ngon(10, 0.17, 0, s * 0.78, 0.82), [xb - 0.32, xb + 0.32]);
    });
}

/** A coil spring at (x, z): bulging turns on a dark core. */
function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, turns: number): void {
  const step = (y1 - y0) / turns;
  for (let i = 0; i < turns; i++) {
    const y = y0 + i * step;
    m.loft("springG", ngon(6, r * 0.74, 0, x, z), y, ngon(6, r, 0, x, z), y + step * 0.5, false);
    m.loft("springG", ngon(6, r, 0, x, z), y + step * 0.5, ngon(6, r * 0.74, 0, x, z), y + step, false);
  }
}

/** Half the bogie's wheelbase and its wheels' radius. */
export const BOGIE = { half: 1.25, r: 0.5 };
/** The swan neck from the axle inward: [distance inside the axle, upper edge], [.., lower edge], pair by pair. */
const NECK: ReadonlyArray<readonly [Pt, Pt]> = [[[0.05, 0.93], [0.05, 0.76]], [[0.24, 0.92], [0.22, 0.74]], [[0.42, 0.85], [0.35, 0.66]], [[0.62, 0.65], [0.5, 0.44]], [[0.92, 0.43], [0.61, 0.24]], [[0.94, 0.17], [0.72, 0.15]]];

/** The cars' bogie at model x xc: a deep frame over the axle boxes that drops between the wheels in two white swan necks, the spring column over each large round box, the bolster's case hanging over the middle. */
export function swanNeckBogie(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, N = 20, ay = r * Math.cos(Math.PI / N);
  for (const w of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + w * half, axle = ngon(8, 0.085, 0, x, ay);
      m.sweep("steel", "z", axle, -0.98, axle, 0.98);
      for (const s of [-1, 1]) {
        extrude(m, "wheelDark", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        // the white line round the tyre's outer edge
        const P = (q: number, i: number): Vec3 => { const a = Math.PI / N + (2 * Math.PI * i) / N; return [x + q * Math.cos(a), ay + q * Math.sin(a), s * 0.803]; };
        const tris: Vec3[] = [];
        for (let i = 0; i < N; i++) tris.push(P(0.488, i), P(0.488, i + 1), P(0.455, i + 1), P(0.488, i), P(0.455, i + 1), P(0.455, i));
        m.facets("tyreWhite", tris, [0, 0, s]);
      }
    });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right frame" : "left frame", () => {
      for (const w of [-1, 1]) {
        const x = xc + w * half, at = (u: number): number => x - w * u;
        m.scope("swan neck", () => {
          for (let i = 0; i + 1 < NECK.length; i++) {
            const [a, e] = NECK[i]!, [c, g] = NECK[i + 1]!;
            extrude(m, "neckWhite", "z", [[at(a[0]), a[1]], [at(e[0]), e[1]], [at(g[0]), g[1]], [at(c[0]), c[1]]], side(s, 0.97, 1.05));
          }
        });
        m.scope("frame end", () => {
          // the deep box over the axle, the guide post outside it
          block(m, "gear", ...ordered(at(0.05), at(-0.36)), 0.79, 1.02, ...side(s, 0.9, 1.19));
          block(m, "gear", ...ordered(at(-0.36), at(-0.52)), 0.84, 1.0, ...side(s, 0.9, 1.06));
          block(m, "gear", ...ordered(at(-0.26), at(-0.36)), 0.34, 0.79, ...side(s, 0.97, 1.09));
          block(m, "gear", ...ordered(at(0.23), at(0.31)), 0.36, 0.72, ...side(s, 0.9, 0.97));
        });
        m.scope("axle box", () => {
          extrude(m, "gear", "z", ngon(12, 0.18, 0, x, ay), side(s, 0.88, 1.2));
          extrude(m, "hub", "z", ngon(10, 0.135, 0, x, ay), side(s, 1.2, 1.25));
          extrude(m, "gear", "z", ngon(6, 0.05, 0, x, ay), side(s, 1.25, 1.265));
          // the yoke on it carrying the spring, its arm to the pivot in the frame
          block(m, "gear", x - 0.2, x + 0.2, ay + 0.1, ay + 0.17, ...side(s, 0.9, 1.18));
          coil(m, x, s * 1.05, 0.135, ay + 0.17, 0.79, 3);
          block(m, "gear", ...ordered(at(0.1), at(0.42)), ay - 0.08, ay + 0.07, ...side(s, 1.05, 1.12));
          extrude(m, "gear", "z", ngon(8, 0.1, 0, at(0.42), ay), side(s, 1.05, 1.17));
        });
      }
      m.scope("sill", () => {
        block(m, "gear", xc - 0.34, xc + 0.34, 0.16, 0.42, ...side(s, 0.96, 1.06));
        // the bolster's coil behind its case
        extrude(m, "gear", "z", ngon(8, 0.06, 0, xc + 0.62, 0.52), side(s, 1.05, 1.24));
        m.rod("steel", [xc + 0.62, 0.52, s * 1.2], [xc - 0.3, 0.56, s * 1.2], 0.03, 6);
        m.prism("gear", ngon(8, 0.25, 0, xc, s * 0.94), 0.42, 0.9, false);
        m.cap("gear", ngon(8, 0.25, 0, xc, s * 0.94), 0.42, false);
      });
      m.scope("bolster case", () => {
        const ring = (f: number): Ring => [[xc - 0.44 * f, 0.76], [xc - 0.16 * f, 0.34], [xc + 0.16 * f, 0.34], [xc + 0.44 * f, 0.76], [xc + 0.44 * f, 1.0], [xc - 0.44 * f, 1.0]];
        extrude(m, "caseG", "z", ring(1), side(s, 1.19, 1.3));
        // the folded edges of its plate
        block(m, "gear", xc - 0.45, xc + 0.45, 0.745, 0.77, ...side(s, 1.3, 1.318));
        for (const w of [-1, 1]) m.slab("gear", [[xc + w * 0.44, 0.75, s * 1.31], [xc + w * 0.16, 0.34, s * 1.31], [xc + w * 0.2, 0.34, s * 1.31], [xc + w * 0.48, 0.75, s * 1.31]], [0, 0, -s * 0.12]);
      });
    });
  m.scope("cross beams", () => {
    block(m, "gear", xc - 0.3, xc + 0.3, 0.44, 0.78, -0.9, 0.9);
    block(m, "gear", xc - 0.42, xc + 0.42, 0.8, 0.98, -1.19, 1.19);
    for (const w of [-1, 1]) block(m, "gear", ...ordered(xc + w * (half + 0.4), xc + w * (half + 0.5)), 0.85, 0.99, -0.9, 0.9);
  });
}
