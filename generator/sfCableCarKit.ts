// Shared parts of the San Francisco cable cars (sfCableCar.ts): the measures, the paint, the
// lettering, arched windows, paint on the curved lower side, grab poles and iron brackets.
// Measured from assets/sf-cable-car/: Powell car 25 head-on at 466 px/m (3.12 m over the roof),
// car 5 side-on at 172 px/m, cars 21, 23 and 24 three-quarter. Metres, +X the grip end, +Z right.
// No `node:` imports: it is bundled into the standalone JS models.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { paint } from "./dieselParts.ts";
import { onSide, type Plan } from "./horsecarParts.ts";
import { letters, wordWidth } from "./letters.ts";
import { block, side } from "./vehicleParts.ts";

export type Uv = [number, number];

/**
 * Heights over the rail, and half widths. The published 8 ft is over the running boards and the
 * bumper: the body is 6 ft 11 in wide (980 of the 1,135 px the bumper measures on car 25).
 */
export const CC = {
  half: 1.05, bumper: 1.219, roof: 1.15,
  step: 0.33, skirt: 0.27, sill: 0.475, floor: 0.645, cap: 0.665, blue: 0.88, belt: 1.48, head: 2.41, eave: 2.53, top: 3.12,
  clereHalf: 0.58, clereRoof: 0.8, clere: 2.96, pole: 1.15,
};

export const CC_PALETTE: Record<string, MaterialSpec> = {
  ccTrim: paint("#a5cad0"), ccFrame: paint("#c08b3c", 0.45), ccReveal: paint("#4a351c", 0.7), ccWood: paint("#a8702f", 0.55), ccWoodDark: paint("#6e4319", 0.6),
  ccDeck: paint("#4e3d2e", 0.85), ccRoof: paint("#a08259", 0.8), ccCeiling: paint("#b98a4b", 0.6), ccPanel: paint("#e9e6dc"), ccGold: { color: "#c9a14a", metallic: 0.4, roughness: 0.4 },
  ccPole: paint("#f1efe7", 0.35), ccStep: paint("#b4bab4", 0.8), ccTread: paint("#3b3d41", 0.9), ccFender: paint("#c5c6b6", 0.6), ccSkirt: paint("#45423f", 0.8),
  ccLining: paint("#8a6636", 0.5), ccScroll: paint("#96733d", 0.5), ccFold: paint("#6b4b25", 0.5), ccLetter: paint("#ead7a2", 0.5), ccSign: paint("#efbd22", 0.5), ccMauve: paint("#a8798c", 0.5), ccInside: paint("#2b1d16", 0.8), ccPoster: paint("#4c3013", 0.5),
  ccNavy: paint("#2d3d58", 0.5), ccSky: paint("#cfd8dd", 0.5), ccRed: paint("#a63a26", 0.5), ccAmber: paint("#e0661c", 0.3), ccBell: { color: "#6e7a78", metallic: 0.5, roughness: 0.45 },
  ccClere: { color: "#5a4c3c", metallic: 0, roughness: 0.15, glass: true }, ccPurple: { color: "#4b2438", metallic: 0, roughness: 0.15, glass: true },
  brass: { color: "#b8913a", metallic: 0.45, roughness: 0.35 },
};

/** The dash's plan at the middle flat x: three flats, the outer two falling back to the corners. */
export const END_BOW = 0.12, END_FLAT = 0.315;
export const endPlan = (x: number, hw = CC.half): Plan => [[x - END_BOW, -hw], [x, -END_FLAT], [x, 0], [x, END_FLAT], [x - END_BOW, hw]];

// --- lettering ----------------------------------------------------------------------------------

/** Plain capitals of few strokes for the small boards: the unit cell's strokes, u right and v up. */
const SMALL: Record<string, ReadonlyArray<ReadonlyArray<readonly [number, number]>>> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.25, 0.35], [0.75, 0.35]]],
  B: [[[0, 0], [0, 1], [0.9, 0.85], [0.7, 0.52], [0, 0.52]], [[0.7, 0.52], [1, 0.2], [0.8, 0], [0, 0]]],
  C: [[[1, 0.85], [0.6, 1], [0.05, 0.75], [0.05, 0.25], [0.6, 0], [1, 0.15]]],
  D: [[[0, 0], [0, 1], [0.7, 0.95], [1, 0.5], [0.7, 0.05], [0, 0]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.8, 0.52]]],
  F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.52], [0.8, 0.52]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]]],
  K: [[[0, 0], [0, 1]], [[1, 1], [0, 0.42], [1, 0]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  M: [[[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  O: [[[0.5, 1], [0, 0.72], [0, 0.28], [0.5, 0], [1, 0.28], [1, 0.72], [0.5, 1]]],
  P: [[[0, 0], [0, 1], [0.8, 1], [1, 0.75], [0.8, 0.48], [0, 0.48]]],
  R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.75], [0.7, 0.48], [0, 0.48]], [[0.55, 0.48], [1, 0]]],
  S: [[[1, 0.85], [0.5, 1], [0.05, 0.76], [0.95, 0.26], [0.5, 0], [0, 0.15]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.2], [0.5, 0], [1, 0.2], [1, 1]]],
  V: [[[0, 1], [0.5, 0], [1, 1]]],
  W: [[[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]]],
  X: [[[0, 1], [1, 0]], [[0, 0], [1, 1]]],
  Y: [[[0, 1], [0.5, 0.5], [1, 1]], [[0.5, 0.5], [0.5, 0]]],
  "&": [[[1, 0], [0.25, 0.75], [0.5, 1], [0.75, 0.75], [0.05, 0.25], [0.4, 0], [1, 0.45]]],
  "5": [[[0.95, 1], [0.1, 1], [0.05, 0.56], [0.7, 0.58], [1, 0.3], [0.6, 0], [0, 0.12]]],
  "8": [[[0.5, 0.52], [0.05, 0.76], [0.5, 1], [0.95, 0.76], [0.5, 0.52], [0, 0.24], [0.5, 0], [1, 0.24], [0.5, 0.52]]],
  ".": [[[0.5, 0], [0.5, 0.08]]],
  " ": [],
};
const smallWidth = (ch: string): number => (ch === "I" || ch === "." ? 0.3 : ch === "M" || ch === "W" ? 1.25 : ch === " " ? 0.55 : 1);

/** A stroke from a to b, t thick, as two triangles; its ends run on by half the thickness. */
function stroke(a: Uv, b: Uv, t: number, ext = 0.5): Uv[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = ((b[0] - a[0]) / len) * t, uy = ((b[1] - a[1]) / len) * t;
  const p: Uv[] = [
    [a[0] - ext * ux - uy / 2, a[1] - ext * uy + ux / 2], [b[0] + ext * ux - uy / 2, b[1] + ext * uy + ux / 2],
    [b[0] + ext * ux + uy / 2, b[1] + ext * uy - ux / 2], [a[0] - ext * ux + uy / 2, a[1] - ext * uy - ux / 2],
  ];
  return [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!];
}

/** Small capitals `h` high as triangles (u, v), centred at uc with their feet at y; `w` a letter's width and `weight` its stroke over the height. */
export function smallText(text: string, uc: number, y: number, h: number, w = 0.66, weight = 0.17, gap = 0.2): Uv[] {
  const chars = [...text];
  const total = chars.reduce((a, c) => a + smallWidth(c) * w * h, 0) + (chars.length - 1) * gap * h;
  const t = weight * h;
  const out: Uv[] = [];
  let u = uc - total / 2;
  for (const c of chars) {
    const lines = SMALL[c];
    if (!lines) throw new Error(`cable car: no small letter for "${c}"`);
    const cw = smallWidth(c) * w * h;
    const at = (p: readonly [number, number]): Uv => [u + t / 2 + p[0] * (cw - t), y + t / 2 + p[1] * (h - t)];
    for (const l of lines) for (let i = 0; i + 1 < l.length; i++) out.push(...stroke(at(l[i]!), at(l[i + 1]!), t, 0.3));
    u += cw + gap * h;
  }
  return out;
}

/** Where a capital's strokes end in a slab serif, in its unit cell. */
const SERIFS: Record<string, ReadonlyArray<readonly [number, number]>> = {
  P: [[0.05, 0], [0.05, 1]], W: [[0, 1], [1, 1]], E: [[0.05, 0], [0.05, 1]], L: [[0.05, 0], [0.05, 1]], M: [[0, 0], [1, 0], [0, 1], [1, 1]],
  A: [[0, 0], [1, 0]], N: [[0, 0], [0, 1], [1, 1]], T: [[0.5, 0]], O: [], S: [], ".": [], " ": [],
};

/** Roman capitals `h` high with slab serifs, centred at uc with their feet at y: the roof boards. */
export function romanText(text: string, uc: number, y: number, h: number, width = 0.85, weight = 0.17, gap = 0.24): Uv[] {
  const style = { width, weight, gap };
  const t = weight * h;
  let u = uc - wordWidth(text, h, style) / 2;
  const out: Uv[] = [];
  for (const c of text) {
    const w = wordWidth(c, h, style);
    out.push(...letters(c, u, y, h, false, style));
    for (const [a, b] of SERIFS[c] ?? []) {
      const x = u + t / 2 + a * (w - t), v = b > 0.5 ? y + h - t * 0.3 : y + t * 0.3;
      out.push(...stroke([x - 1.25 * t, v], [x + 1.25 * t, v], t * 0.6, 0));
    }
    u += w + gap * h;
  }
  return out;
}

/** The car numbers' figures, as smooth centre lines in a unit cell. */
const FIGURES: Record<string, ReadonlyArray<ReadonlyArray<readonly [number, number]>>> = {
  "2": [[[0.06, 0.7], [0.14, 0.9], [0.36, 1], [0.66, 1], [0.88, 0.87], [0.9, 0.66], [0.72, 0.46], [0.3, 0.2], [0.08, 0], [1, 0], [1, 0.14]]],
  "4": [[[0.72, 0], [0.72, 1], [0, 0.3], [1, 0.3]], [[0.46, 0], [0.98, 0]]],
  "5": [[[0.92, 1], [0.16, 1], [0.1, 0.55], [0.4, 0.64], [0.72, 0.6], [0.94, 0.42], [0.92, 0.2], [0.7, 0.02], [0.34, 0], [0.04, 0.16]]],
  "8": [[[0.5, 0.54], [0.18, 0.66], [0.16, 0.86], [0.36, 1], [0.64, 1], [0.84, 0.86], [0.82, 0.66], [0.5, 0.54], [0.1, 0.38], [0.06, 0.16], [0.3, 0], [0.7, 0], [0.94, 0.16], [0.9, 0.38], [0.5, 0.54]]],
};

/** A line as a band t wide, its corners mitred so that no stroke's end shows. */
function band(line: readonly Uv[], t: number): Uv[] {
  const n = line.length;
  const normal = (i: number): Uv => { const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const edge = (i: number, k: number): Uv => {
    const p = normal(Math.max(0, i - 1)), q = normal(Math.min(n - 2, i));
    const c = Math.max(0.45, 1 + p[0] * q[0] + p[1] * q[1]);
    return [line[i]![0] + (k * t * (p[0] + q[0])) / (2 * c), line[i]![1] + (k * t * (p[1] + q[1])) / (2 * c)];
  };
  const out: Uv[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const a = edge(i, 1), b = edge(i + 1, 1), c = edge(i + 1, -1), d = edge(i, -1);
    out.push(a, b, c, a, c, d);
  }
  return out;
}

/** A car number `h` high, centred at uc with its feet at y. */
export function carNumber(text: string, uc: number, y: number, h: number, weight = 0.19): Uv[] {
  const w = h * 0.68, gap = h * 0.24, t = weight * h, chars = [...text];
  const u0 = uc - (chars.length * w + (chars.length - 1) * gap) / 2;
  return chars.flatMap((c, i): Uv[] => FIGURES[c]!.flatMap((l) => band(l.map(([a, b]): Uv => [u0 + i * (w + gap) + t / 2 + a * (w - t), y + t / 2 + b * (h - t)]), t)));
}

/** The ampersand of the roof boards, `h` high, centred at uc. */
export const ampersand = (uc: number, y: number, h: number): Uv[] => smallText("&", uc, y, h, 0.85, 0.17);

// --- faces --------------------------------------------------------------------------------------

/** A window's outline as triangles (u, v): upright sides and a flat arched head that turns down at the shoulders. */
export function archTris(u0: number, u1: number, y0: number, y1: number, rise: number, n = 6): Uv[] {
  const um = (u0 + u1) / 2, hw = (u1 - u0) / 2;
  const pts: Uv[] = [[u0, y0], [u1, y0]];
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI * i) / n, k = Math.cos(a);
    pts.push([um + k * hw, y1 - rise * Math.abs(k) ** 2.4]);
  }
  return pts.slice(2).flatMap((p, i): Uv[] => [pts[0]!, pts[i + 1]!, p]);
}

/** The side's lower panel: [y, z] from its foot to the belt, drawn in toward the foot as the cars' sides are. */
export const SIDE_PROFILE: ReadonlyArray<readonly [number, number]> = [[CC.cap - 0.03, CC.half - 0.11], [CC.blue, CC.half - 0.05], [1.15, CC.half - 0.01], [CC.belt, CC.half]];

/** Paint on the lower side from x0 to x1 and y0 to y1, split where the panel bends. */
export function sidePaint(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, off = 0.004): void {
  const ys = [y0, ...SIDE_PROFILE.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  const tris: Uv[] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ys[i]!, b = ys[i + 1]!;
    tris.push([x0, a], [x1, a], [x1, b], [x0, a], [x1, b], [x0, b]);
  }
  onSide(m, mat, s, 0, SIDE_PROFILE, tris.map(([x, y]): Uv => [s * x, y]), off);
}

/** Triangles (u, v) on a cross wall at x facing e, u to the reader's right from the middle. */
export const onWall = (m: MeshBuilder, mat: string, x: number, e: number, tris: readonly Uv[], off: number): void =>
  m.facets(mat, tris.map(([u, v]): Vec3 => [x + e * off, v, -e * u]), [e, 0, 0]);

// --- poles and ironwork -------------------------------------------------------------------------

/** A white grab pole beside the body at x on side s, held off by black brackets; `foot` carries it on as a black rod to that height. */
export function grabPole(m: MeshBuilder, x: number, s: number, y0: number, y1: number, held: readonly [number, number], foot?: number): void {
  const z = s * CC.pole;
  m.rod("ccPole", [x, y0, z], [x, y1, z], 0.021, 6);
  for (const y of held) {
    block(m, "black", x - 0.018, x + 0.018, y - 0.018, y + 0.018, ...side(s, CC.half - 0.01, CC.pole - 0.01));
    m.rod("black", [x, y - 0.035, z], [x, y + 0.035, z], 0.031, 6);
  }
  if (foot !== undefined) m.rod("black", [x, foot, z], [x, y0, z], 0.014, 5, false);
}

/** A flat iron bracket in the side's plane: a quarter bow from the post at (x, y) up to the eave `r` along toward d, a scroll in its corner. */
export function ironBracket(m: MeshBuilder, x: number, y: number, s: number, d: number, r: number): void {
  const z = s * (CC.half - 0.035), w = 0.016;
  const strip = (pts: readonly Uv[]): void => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const q = stroke(pts[i]!, pts[i + 1]!, w, 0.2).map(([a, b]): Vec3 => [a, b, z]);
      m.facets("black", q, [0, 0, 1]);
      m.facets("black", q, [0, 0, -1]);
    }
  };
  const bow = (k: number): Uv => { const a = (k * Math.PI) / 2; return [x + d * (0.02 + r * (1 - Math.cos(a))), y + r * 1.15 * Math.sin(a)]; };
  strip([bow(0), bow(0.33), bow(0.66), bow(1)]);
  const c: Uv = [x + d * (0.02 + r * 0.3), y + r * 0.88];
  // a spiral of six strokes, closing in
  const curl = (i: number): Uv => { const a = -0.6 + i * 1.05, q = 0.062 - 0.006 * i; return [c[0] + d * q * Math.cos(a), c[1] + q * Math.sin(a)]; };
  strip([curl(0), curl(1), curl(2), curl(3), curl(4), curl(5), curl(6)]);
}
