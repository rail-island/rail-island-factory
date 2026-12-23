// The Nightjet's lettering (assets/obb-nightjet/SOURCES.md): its leaning square lower-case letters with cut
// corners, written small in one stroke ("nightjet", "seat car", "couchette", "sleeping car") and large in
// outline, as convex outlines [u, y] for the surfaces of atRailjetSkin.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { lay, type At, type Poly } from "./atRailjetSkin.ts";

/** Polylines in units of the ascender: small letters are 0.72 high, descenders reach 0.27 down. */
const LETTERS: Record<string, Pt[][]> = {
  a: [[[0.08, 0.72], [0.62, 0.72], [0.72, 0.62], [0.72, 0], [0.1, 0], [0, 0.1], [0, 0.3], [0.1, 0.4], [0.72, 0.4]]],
  c: [[[0.68, 0.72], [0.12, 0.72], [0, 0.6], [0, 0.12], [0.12, 0], [0.68, 0]]],
  e: [[[0.68, 0], [0.12, 0], [0, 0.12], [0, 0.6], [0.12, 0.72], [0.6, 0.72], [0.72, 0.6], [0.72, 0.35], [0.04, 0.35]]],
  g: [[[0.72, 0], [0.12, 0], [0, 0.12], [0, 0.6], [0.12, 0.72], [0.72, 0.72], [0.72, -0.15], [0.6, -0.27], [0.08, -0.27]]],
  h: [[[0, 0], [0, 1]], [[0.04, 0.72], [0.6, 0.72], [0.72, 0.6], [0.72, 0]]],
  i: [[[0, 0], [0, 0.72]], [[0, 0.98], [0, 1]]],
  j: [[[0.12, 0.72], [0.12, -0.15], [0, -0.27], [-0.2, -0.27]], [[0.12, 0.98], [0.12, 1]]],
  l: [[[0, 1], [0, 0], [0.2, 0]]],
  n: [[[0, 0], [0, 0.72], [0.6, 0.72], [0.72, 0.6], [0.72, 0]]],
  o: [[[0.36, 0], [0.6, 0], [0.72, 0.12], [0.72, 0.6], [0.6, 0.72], [0.12, 0.72], [0, 0.6], [0, 0.12], [0.12, 0], [0.36, 0]]],
  p: [[[0, -0.27], [0, 0.72], [0.6, 0.72], [0.72, 0.6], [0.72, 0.12], [0.6, 0], [0.04, 0]]],
  r: [[[0, 0], [0, 0.72], [0.5, 0.72]]],
  s: [[[0.68, 0.72], [0.1, 0.72], [0, 0.62], [0, 0.46], [0.1, 0.36], [0.62, 0.36], [0.72, 0.26], [0.72, 0.1], [0.62, 0], [0.04, 0]]],
  t: [[[0.06, 1], [0.06, 0]], [[0.1, 0.72], [0.44, 0.72]]],
  u: [[[0, 0.72], [0, 0.12], [0.12, 0], [0.72, 0], [0.72, 0.72]]],
};
/** The running numbers' figures and letters in few strokes, upright, 1 high and 0.62 wide. */
const FIGURES: Record<string, Pt[][]> = {
  "0": [[[0.31, 0], [0.62, 0.1], [0.62, 0.9], [0.31, 1], [0, 0.9], [0, 0.1], [0.31, 0]]], "1": [[[0.12, 0.8], [0.36, 1], [0.36, 0]]], "2": [[[0, 0.9], [0.31, 1], [0.6, 0.85], [0.6, 0.62], [0, 0], [0.62, 0]]],
  "3": [[[0, 1], [0.6, 1], [0.24, 0.58], [0.62, 0.45], [0.6, 0.08], [0, 0]]], "5": [[[0.58, 1], [0.06, 1], [0.06, 0.56], [0.6, 0.5], [0.6, 0.08], [0, 0]]], "6": [[[0.52, 1], [0, 0.5], [0.04, 0.06], [0.58, 0.06], [0.58, 0.52], [0.02, 0.48]]],
  "7": [[[0, 1], [0.62, 1], [0.2, 0]]], "8": [[[0.02, 0.52], [0, 0.04], [0.62, 0.04], [0.6, 0.52], [0.02, 0.52]], [[0.08, 0.52], [0.08, 0.96], [0.54, 0.96], [0.54, 0.52]]], "9": [[[0.1, 0], [0.62, 0.5], [0.58, 0.94], [0.04, 0.94], [0.04, 0.48], [0.6, 0.52]]], "-": [[[0.1, 0.42], [0.5, 0.42]]],
  A: [[[0, 0], [0.33, 1], [0.66, 0]], [[0.12, 0.32], [0.54, 0.32]]], B: [[[0, 0.52], [0.62, 0.52], [0.62, 0], [0, 0], [0, 1], [0.56, 1], [0.56, 0.52]]], O: [[[0.33, 0], [0.7, 0.12], [0.7, 0.88], [0.33, 1], [0, 0.88], [0, 0.12], [0.33, 0]]],
  b: [[[0, 1], [0, 0], [0.55, 0], [0.55, 0.68], [0, 0.68]]], c: [[[0.52, 0.68], [0, 0.6], [0, 0.08], [0.52, 0]]], f: [[[0.5, 1], [0.2, 1], [0.2, 0]], [[0, 0.68], [0.45, 0.68]]], m: [[[0, 0], [0, 0.68], [0.7, 0.68], [0.7, 0]], [[0.35, 0.64], [0.35, 0]]], p: [[[0, -0.25], [0, 0.68], [0.55, 0.68], [0.55, 0], [0, 0]]], v: [[[0, 0.68], [0.28, 0], [0.56, 0.68]]], z: [[[0, 0.68], [0.52, 0.68], [0, 0], [0.54, 0]]],
};
const ADVANCE: Record<string, number> = { i: 0.32, j: 0.46, l: 0.46, r: 0.74, t: 0.6, " ": 0.55 };

/** A polyline with its cut corners squared: the small words, where they do not show. */
function squared(line: Pt[]): Pt[] {
  const out: Pt[] = [line[0]!];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
    if (dx > 0.01 && dy > 0.01 && i > 1) { const flat = Math.abs(a[1] - line[i - 2]![1]) < 0.01; out[out.length - 1] = flat ? [b[0], a[1]] : [a[0], b[1]]; }
    else out.push(b);
  }
  return out;
}

/** A word: its middle at u, its foot at v, the ascender h high, the pen `pen` wide, leaning by `slant`, the letters `wide` times as broad, open ends `past` longer. */
export function nightWord(text: string, u: number, v: number, h: number, pen: number, slant: number, wide = 1, past = 0): Poly[] {
  const lines: Pt[][] = [];
  let x = 0;
  for (const ch of text.split("")) {
    const own = LETTERS[ch];
    if (own) for (const line of own) lines.push((h > 0.3 ? line : squared(line)).map((p): Pt => [(x + p[0]) * h * wide, p[1] * h]));
    x += ADVANCE[ch] ?? 1.02;
  }
  return strokes(lines, ((x - 0.3) * h * wide) / 2, u, v, pen, slant, past);
}
/** A running number in FIGURES, h high: the letters `wide` times as broad, its middle at u, its foot at v. */
export function plateWord(text: string, u: number, v: number, h: number, pen: number, slant = 0, wide = 0.72): Poly[] {
  const lines: Pt[][] = [];
  let x = 0;
  for (const ch of text.split("")) {
    const own = FIGURES[ch];
    if (own) for (const line of own) lines.push(line.map((p): Pt => [(x + p[0]) * h * wide, p[1] * h]));
    x += ch === " " ? 0.42 : ch === "m" ? 1 : 0.88;
  }
  return strokes(lines, ((x - 0.26) * h * wide) / 2, u, v, pen, slant, 0);
}
/** The polylines as bars with mitred corners, so that the strokes share their edges. */
function strokes(lines: ReadonlyArray<Pt[]>, half: number, u: number, v: number, pen: number, slant: number, past: number): Poly[] {
  const out: Poly[] = [];
  for (const line of lines) {
    const n = line.length, l: Pt[] = [], r: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)]!, b = line[Math.max(1, i)]!, c = line[Math.min(n - 2, i)]!, d = line[Math.min(n - 1, i + 1)]!;
      const p = Math.hypot(b[0] - a[0], b[1] - a[1]), q = Math.hypot(d[0] - c[0], d[1] - c[1]);
      const e: Pt = [-(b[1] - a[1]) / p, (b[0] - a[0]) / p], f: Pt = [-(d[1] - c[1]) / q, (d[0] - c[0]) / q];
      const k = pen / 2 / (1 + e[0] * f[0] + e[1] * f[1]), ox = (e[0] + f[0]) * k, oy = (e[1] + f[1]) * k, g0 = i === 0 ? -past / p : i === n - 1 ? past / p : 0;
      const at: Pt = [line[i]![0] + (b[0] - a[0]) * g0, line[i]![1] + (b[1] - a[1]) * g0];
      const place = (g: number): Pt => { const yy = at[1] + oy * g; return [at[0] + ox * g - half + u + yy * slant, v + yy]; };
      l.push(place(1)); r.push(place(-1));
    }
    for (let i = 0; i + 1 < n; i++) out.push([r[i]!, r[i + 1]!, l[i + 1]!, l[i]!]);
  }
  return out;
}

/** The part of convex outlines between two heights. */
function within(polys: readonly Poly[], y0: number, y1: number): Poly[] {
  const cut = (p: Poly, y: number, k: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!, f = (a[1] - y) * k, g = (b[1] - y) * k;
      if (f >= 0) out.push(a);
      if ((f > 0 && g < 0) || (f < 0 && g > 0)) out.push([a[0] + ((b[0] - a[0]) * f) / (f - g), y]);
    }
    return out;
  };
  const out: Poly[] = [];
  for (const p of polys) { const q = cut(cut(p, y0, 1), y1, -1); if (q.length > 2) out.push(q); }
  return out;
}

/** Outlines read from the left on side s, [u, y], their middle at d, on a car whichever way its d runs. */
export function readOn(m: MeshBuilder, X: At, s: number, mat: string, polys: readonly Poly[], d: number, proud: number): void {
  const k = X(1) < X(0) ? -s : s;
  lay(m, X, s, mat, polys.map((p) => p.map((q): Pt => [d + k * q[0], q[1]])), proud);
}

/** The big "nightjet" in outline: pale strokes with the wall's own paint inside, [y0, y1, paint] by height. */
export function bigNightjet(m: MeshBuilder, X: At, s: number, d: number, y: number, h: number, wide: number, wall: ReadonlyArray<[number, number, string]>): void {
  const pen = 0.23 * h, line = 0.015;
  readOn(m, X, s, "outlinePale", nightWord("nightjet", 0, y, h, pen, 0.32, wide, pen / 2), d, 0.0055);
  const fill = nightWord("nightjet", 0, y, h, pen - 2 * line, 0.32, wide, pen / 2 - line);
  for (const b of wall) readOn(m, X, s, b[2], within(fill, b[0], b[1]), d, 0.0075);
}
