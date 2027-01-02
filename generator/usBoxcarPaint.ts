// The lettering of the 50 ft boxcars (usBoxcar.ts): filled letters in metres, drawn after
// the photographs (assets/us-boxcar/SOURCES.md), and the marks of the two cars, Southern
// Pacific 245516 and Railbox 33646. On a side u runs from the viewer's left to right
// from the car's middle and v is the height over the rail, so both sides read alike.

import { rectUV, type UV } from "./usCabooseParts.ts";

/** One painted mark: triangles in (u, v), its material and its layer (0.003 m apart). */
export interface Mark { mat: string; tris: UV[]; layer?: number }

// ---------------------------------------------------------------------------
// Strokes

/** A band t thick along a line, its joints mitred; `loop` closes it on itself. */
export function band(points: readonly UV[], t: number, loop = false): UV[] {
  // a point repeated (an arc that starts where the straight before it ends) has no direction
  const p = points.filter((q, i) => i === 0 || Math.hypot(q[0] - points[i - 1]![0], q[1] - points[i - 1]![1]) > 1e-6);
  const n = p.length;
  const left: UV[] = [], right: UV[] = [];
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? p[i - 1]! : loop ? p[n - 1]! : p[i]!;
    const c = i < n - 1 ? p[i + 1]! : loop ? p[0]! : p[i]!;
    const b = p[i]!;
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const n2: UV = l2 > 1e-9 ? [-(c[1] - b[1]) / l2, (c[0] - b[0]) / l2] : [-(b[1] - a[1]) / l1, (b[0] - a[0]) / l1];
    const n1: UV = l1 > 1e-9 ? [-(b[1] - a[1]) / l1, (b[0] - a[0]) / l1] : n2;
    const k = Math.max(0.4, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    const du = ((n1[0] + n2[0]) / k) * (t / 2), dv = ((n1[1] + n2[1]) / k) * (t / 2);
    left.push([b[0] + du, b[1] + dv]);
    right.push([b[0] - du, b[1] - dv]);
  }
  const out: UV[] = [];
  const last = loop ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const j = (i + 1) % n;
    out.push(left[i]!, right[i]!, right[j]!, left[i]!, right[j]!, left[j]!);
  }
  return out;
}

/** Points on an ellipse from angle a0 to a1 (degrees), n steps. */
function arc(cu: number, cv: number, ru: number, rv: number, a0: number, a1: number, n: number): UV[] {
  const out: UV[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([cu + ru * Math.cos(a), cv + rv * Math.sin(a)]);
  }
  return out;
}

/** A round stroke's centre line: an ellipse in flats of 360/n degrees, a flat at the top, whose flats touch ru and rv. */
function round(cu: number, cv: number, ru: number, rv: number, n: number, from = 0, to = 360): UV[] {
  const step = 360 / n, k = 1 / Math.cos(Math.PI / n), out: UV[] = [];
  if (to - from < 360) out.push(...arc(cu, cv, ru, rv, from, from, 1).slice(1));
  for (let a = step / 2; a < 360; a += step) if (a > from + step * 0.3 && a < to - step * 0.3) out.push(...arc(cu, cv, ru * k, rv * k, a, a, 1).slice(1));
  if (to - from < 360) out.push(...arc(cu, cv, ru, rv, to, to, 1).slice(1));
  return out;
}

/** A slanting stroke cut level at its foot and head: from u0 at v0 to u1 at v1, w wide measured level. */
const slash = (u0: number, u1: number, v0: number, v1: number, w: number): UV[] =>
  [[u0 - w / 2, v0], [u0 + w / 2, v0], [u1 + w / 2, v1], [u0 - w / 2, v0], [u1 + w / 2, v1], [u1 - w / 2, v1]];

const lean = (tris: readonly UV[], v0: number, slant: number): UV[] => tris.map(([u, v]): UV => [u + (v - v0) * slant, v]);
const move = (tris: readonly UV[], du: number, dv: number): UV[] => tris.map(([u, v]): UV => [u + du, v + dv]);

// ---------------------------------------------------------------------------
// Alphabets: each glyph fills the box 0 .. w by 0 .. h with strokes t thick

/** Plain heavy capitals and figures. `n`: the steps of a quarter turn; 1 draws square corners, for small print. */
function gothic(ch: string, w: number, h: number, t: number, n = 2): UV[] {
  const c = t / 2, m = w / 2;
  const ru = m - c, q = h / 4 - c / 2;
  // the bowl of B, D, P and R: from the stem out to u = w between the heights lo and hi
  const bowlOf = (lo: number, hi: number, out: number): UV[] => {
    const r = Math.min((hi - lo) / 2 - c, out - c - t);
    if (n === 1) return band([[t, hi - c], [out - c, hi - c], [out - c, lo + c], [t, lo + c]], t);
    return band([[t, hi - c], ...arc(out - c - r, hi - c - r, r, r, 90, 0, n), ...arc(out - c - r, lo + c + r, r, r, 0, -90, n).slice(hi - lo - 2 * c - 2 * r > 1e-6 ? 0 : 1), [t, lo + c]], t);
  };
  switch (ch) {
    case "S": return n === 1 ? band([[w, h - c], [c, h - c], [c, h / 2], [w - c, h / 2], [w - c, c], [0, c]], t) : band([...arc(m, h - c - q, ru, q, 25, 270, n * 3), ...arc(m, c + q, ru, q, 90, -155, n * 3).slice(1)], t);
    case "O": case "0": return band(n === 1 ? [[c, c], [w - c, c], [w - c, h - c], [c, h - c]] : round(m, h / 2, ru, h / 2 - c, n * 4), t, true);
    case "C": return band(n === 1 ? [[w, h - c], [c, h - c], [c, c], [w, c]] : round(m, h / 2, ru, h / 2 - c, n * 4, 44, 316), t);
    case "G": return n === 1 ? band([[w, h - c], [c, h - c], [c, c], [w - c, c], [w - c, h / 2], [m, h / 2]], t) : [...band(arc(m, h / 2, ru, h / 2 - c, 48, 330, n * 3), t), ...rectUV(m, w, h * 0.42, h * 0.42 + t)];
    case "U": return band([[c, h], ...arc(m, c + ru * 0.95, ru, ru * 0.95, 180, 360, n * 2), [w - c, h]], t);
    case "T": return [...rectUV(0, w, h - t, h), ...rectUV(m - c, m + c, 0, h - t)];
    case "I": return rectUV(m - c, m + c, 0, h);
    case "1": return [...rectUV(m - c * 0.4, m + t - c * 0.4, 0, h), ...slash(m - t, m, h - t * 1.7, h - t * 0.5, t * 0.9)];
    case "H": return [...rectUV(0, t, 0, h), ...rectUV(w - t, w, 0, h), ...rectUV(t, w - t, h / 2 - c, h / 2 + c)];
    case "E": return [...rectUV(0, t, 0, h), ...rectUV(t, w, 0, t * 0.95), ...rectUV(t, w, h - t * 0.95, h), ...rectUV(t, w * 0.92, h / 2 - t * 0.45, h / 2 + t * 0.45)];
    case "F": return [...rectUV(0, t, 0, h), ...rectUV(t, w, h - t, h), ...rectUV(t, w * 0.9, h * 0.48 - c, h * 0.48 + c)];
    case "L": return [...rectUV(0, t, 0, h), ...rectUV(t, w, 0, t)];
    case "N": return [...rectUV(0, t, 0, h), ...rectUV(w - t, w, 0, h), ...slash(w - t * 0.62, t * 0.62, 0, h, t * 1.24)];
    case "M": return [...rectUV(0, t, 0, h), ...rectUV(w - t, w, 0, h), ...slash(m, t * 0.55, h * 0.25, h, t * 1.1), ...slash(m, w - t * 0.55, h * 0.25, h, t * 1.1)];
    case "V": return [...slash(m, t * 0.55, 0, h, t * 1.1), ...slash(m, w - t * 0.55, 0, h, t * 1.1)];
    case "W": return [...slash(w * 0.27, t * 0.5, 0, h, t), ...slash(w * 0.27, m, 0, h, t), ...slash(w * 0.73, m, 0, h, t), ...slash(w * 0.73, w - t * 0.5, 0, h, t)];
    case "A": return [...slash(t * 0.55, m, 0, h, t * 1.1), ...slash(w - t * 0.55, m, 0, h, t * 1.1), ...rectUV(w * 0.24, w * 0.76, h * 0.2, h * 0.2 + t * 0.8)];
    case "P": case "R": {
      const foot = ch === "P" ? h * 0.38 : h * 0.44;
      const bowl = bowlOf(foot, h, w);
      return [...rectUV(0, t, 0, h), ...bowl, ...(ch === "R" ? slash(w - t * 0.6, w * 0.55, 0, foot + c * 0.4, t * 1.15) : [])];
    }
    case "B": return [...rectUV(0, t, 0, h), ...bowlOf(h * 0.52 - c, h, w * 0.95), ...bowlOf(0, h * 0.52 + c, w)];
    case "8": return n === 1 ? [...band([[c, c], [w - c, c], [w - c, h - c], [c, h - c]], t, true), ...rectUV(t, w - t, h / 2 - c, h / 2 + c)] : [...band(arc(m, h - c - q, ru * 0.9, q, 0, 360, n * 4).slice(1), t, true), ...band(arc(m, c + q, ru, q, 0, 360, n * 4).slice(1), t, true)];
    case "D": return n === 1 ? [...rectUV(0, t, 0, h), ...band([[t, h - c], [w - c - t, h - c], [w - c, h - c - t], [w - c, c + t], [w - c - t, c], [t, c]], t)] : [...rectUV(0, t, 0, h), ...bowlOf(0, h, w)];
    case "Y": return [...rectUV(m - c, m + c, 0, h * 0.45), ...slash(m, t * 0.55, h * 0.4, h, t * 1.1), ...slash(m, w - t * 0.55, h * 0.4, h, t * 1.1)];
    case "X": return [...slash(t * 0.55, w - t * 0.55, 0, h, t * 1.2), ...slash(w - t * 0.55, t * 0.55, 0, h, t * 1.2)];
    case "K": return [...rectUV(0, t, 0, h), ...slash(t, w - t * 0.6, h * 0.3, h, t * 1.2), ...slash(w - t * 0.6, w * 0.45, 0, h * 0.62, t * 1.2)];
    case "-": return rectUV(0, w, h * 0.42 - c, h * 0.42 + c);
    case "3": return band([...arc(m, h - c - q, ru, q, 145, -90, n * 3), ...arc(m, c + q, ru, q, 90, -145, n * 3).slice(1)], t);
    case "4": return [...rectUV(w * 0.84 - t, w * 0.84, 0, h), ...slash(t * 0.55, w * 0.84 - t * 0.9, h * 0.25, h, t * 1.1), ...rectUV(0, w, h * 0.25 - c, h * 0.25 + c)];
    case "6": return [...band(round(m, h * 0.31, ru, h * 0.31 - c, n * 4), t, true), ...band([...arc(w - c, h * 0.42, w - t, h * 0.58 - c, 180, 105, n * 2)], t)];
    case "9": return gothic("6", w, h, t, n).map(([u, v]): UV => [w - u, h - v]);
    case "2": return [...band([...arc(m, h - c - h * 0.27, ru, h * 0.27, 165, -20, n * 3), [t * 0.9, t * 0.9]], t), ...rectUV(0, w, 0, t)];
    case "5": return [...rectUV(t * 0.6, w * 0.95, h - t, h), ...rectUV(t * 0.35, t * 1.3, h * 0.45, h), ...band([[t * 0.4, h * 0.5], ...arc(m, h * 0.32, ru, h * 0.32 - c, 105, -150, n * 3)], t)];
    case "7": return [...rectUV(0, w, h - t, h), ...slash(w * 0.3, w - t * 0.6, 0, h - t, t * 1.15)];
    case " ": case ".": return [];
  }
  throw new Error(`no letter for "${ch}"`);
}

/** Southern Pacific's roman figures and initials: heavy stems, thin joins, slab feet. */
function roman(ch: string, w: number, h: number, t: number): UV[] {
  const c = t / 2, m = w / 2, e = t * 0.42, ru = m - c;
  switch (ch) {
    case "S": return [...gothic("S", w, h, t * 0.9), ...rectUV(w - e, w, h * 0.68, h), ...rectUV(0, e, 0, h * 0.32)];
    case "P": return [...rectUV(w * 0.16, w * 0.16 + t, 0, h), ...rectUV(0, w * 0.16 + t * 1.9, 0, e), ...rectUV(0, w * 0.16, h - e, h), ...band([[w * 0.16 + t, h - e / 2], [w * 0.6, h - e / 2], ...arc(w * 0.6, h * 0.72, w * 0.4 - c, h * 0.28 - c * 0.7, 70, -70, 4), [w * 0.6, h * 0.44 + e / 2], [w * 0.16 + t, h * 0.44 + e / 2]], t * 0.75)];
    case "1": return [...rectUV(m - c, m + c, 0, h), ...rectUV(m - t * 1.2, m + t * 1.2, 0, e), ...slash(m - t * 1.1, m - c * 0.6, h * 0.76, h, t * 0.8)];
    case "2": return [...band([...arc(m, h * 0.71, ru, h * 0.29 - c, 175, -25, 6), [t * 0.7, e * 1.2]], t * 0.85), ...rectUV(0, w, 0, t * 0.8), ...rectUV(w - e, w, t * 0.8, h * 0.3)];
    case "4": return [...rectUV(w * 0.84 - t, w * 0.84, 0, h), ...slash(e, w * 0.84 - t, h * 0.28, h, e * 1.6), ...rectUV(0, w, h * 0.24, h * 0.24 + e), ...rectUV(w * 0.84 - t * 1.8, w, 0, e)];
    case "5": return [...rectUV(w * 0.14, w * 0.92, h - t * 0.85, h), ...rectUV(w * 0.14, w * 0.14 + e, h * 0.48, h), ...band([[w * 0.16, h * 0.52], ...arc(m, h * 0.32, ru, h * 0.32 - c, 100, -165, 7)], t * 0.95)];
    case "6": return gothic("6", w, h, t * 0.95);
    case " ": return [];
  }
  throw new Error(`no roman letter for "${ch}"`);
}

/** The small marks' lower case: round italic letters, x high, strokes t thick. */
function lower(ch: string, x: number, t: number): { w: number; tris: UV[] } {
  const w = x * 0.86, c = t / 2, m = w / 2;
  const bowl = (): UV[] => band(arc(m, x / 2, m - c, x / 2 - c, 0, 360, 8).slice(1), t, true);
  switch (ch) {
    case "n": return { w, tris: [...rectUV(0, t, 0, x), ...band([[c, x * 0.55], ...arc(m, x * 0.6, m - c, x * 0.4 - c, 180, 0, 4), [w - c, 0]], t)] };
    case "e": return { w, tris: [...band(arc(m, x / 2, m - c, x / 2 - c, 0, 315, 7), t), ...rectUV(t * 0.6, w, x * 0.44, x * 0.44 + t * 0.8)] };
    case "x": return { w, tris: [...slash(c * 1.2, w - c * 1.2, 0, x, t * 1.25), ...slash(w - c * 1.2, c * 1.2, 0, x, t * 1.25)] };
    case "t": return { w: w * 0.7, tris: [...rectUV(w * 0.22, w * 0.22 + t, 0, x * 1.35), ...rectUV(0, w * 0.7, x - t, x), ...rectUV(w * 0.22 + t, w * 0.66, 0, t)] };
    case "l": return { w: t, tris: rectUV(0, t, 0, x * 1.45) };
    case "o": return { w, tris: bowl() };
    case "a": return { w, tris: [...bowl(), ...rectUV(w - t, w, 0, x)] };
    case "d": return { w, tris: [...bowl(), ...rectUV(w - t, w, 0, x * 1.45)] };
    case "y": return { w, tris: [...slash(m, c, 0, x, t * 1.1), ...slash(w * 0.24, w - c, -x * 0.42, x, t * 1.1)] };
    case "r": return { w: w * 0.72, tris: [...rectUV(0, t, 0, x), ...band([[c, x * 0.5], ...arc(m, x * 0.58, m - c, x * 0.42 - c, 180, 75, 3)], t)] };
  }
  throw new Error(`no small letter for "${ch}"`);
}
function lowerWord(text: string, u0: number, v0: number, x: number, t: number, slant: number): UV[] {
  const out: UV[] = [];
  let u = u0;
  for (const ch of text) {
    const g = lower(ch, x, t);
    out.push(...lean(move(g.tris, u, v0), v0, slant));
    u += g.w + t * 0.75;
  }
  return out;
}

/** Narrow letters' widths over the height; the rest are 0.62. */
const WIDTH: Record<string, number> = { I: 0.2, "1": 0.34, " ": 0.3, ".": 0.2, M: 0.8, W: 0.86, "-": 0.36 };
/** A line of capitals from u0, h high, its letters `k` times their normal width. */
export function line(text: string, u0: number, v0: number, h: number, t: number, k = 1, gap = h * 0.16, n = 1): UV[] {
  const out: UV[] = [];
  let u = u0;
  for (const ch of text) {
    const w = (WIDTH[ch] ?? 0.62) * h * k;
    out.push(...move(gothic(ch, w, h, t, n), u, v0));
    u += w + gap;
  }
  return out;
}
export function lineWidth(text: string, h: number, k = 1, gap = h * 0.16): number {
  return [...text].reduce((a, ch) => a + (WIDTH[ch] ?? 0.62) * h * k + gap, -gap);
}
/** A line centred on uc. */
export const centred = (text: string, uc: number, v0: number, h: number, t: number, k = 1): UV[] => line(text, uc - lineWidth(text, h, k) / 2, v0, h, t, k);

/** A letter in its measured box u0 .. u1. */
type Box = readonly [ch: string, u0: number, u1: number];
const boxed = (row: readonly Box[], v0: number, h: number, t: number, n = 2): UV[] => row.flatMap(([ch, a, b]) => move(gothic(ch, b - a, h, t, n), a, v0));
const boxedRoman = (row: readonly Box[], v0: number, h: number, t: number): UV[] => row.flatMap(([ch, a, b]) => move(roman(ch, b - a, h, t), a, v0));

/** A ring of radius r about (u, v), its bore `k` of it, in n flats. */
export function ringUV(u: number, v: number, r: number, k: number, n: number): UV[] {
  return band(arc(u, v, (r * (1 + k)) / 2, (r * (1 + k)) / 2, 0, 360, n).slice(1), r * (1 - k), true);
}

/** A hollow frame t thick just inside a rectangle. */
const frame = (u0: number, u1: number, v0: number, v1: number, t: number): UV[] =>
  [...rectUV(u0, u1, v0, v0 + t), ...rectUV(u0, u1, v1 - t, v1), ...rectUV(u0, u0 + t, v0 + t, v1 - t), ...rectUV(u1 - t, u1, v0 + t, v1 - t)];

// ---------------------------------------------------------------------------
// Southern Pacific 245516: letters measured on the side rectified from four corners

const SOUTHERN: readonly Box[] = [["O", 4.1, 4.53], ["U", 4.6, 4.97], ["T", 5.01, 5.38], ["H", 5.43, 5.82], ["E", 5.89, 6.24], ["R", 6.3, 6.68], ["N", 6.73, 7.07]];
const PACIFIC: readonly Box[] = [["A", 4.63, 5.07], ["C", 5.1, 5.49], ["I", 5.53, 5.65], ["F", 5.73, 6.06], ["I", 6.14, 6.26], ["C", 6.38, 6.77]];
const HYDRA: readonly Box[] = [["H", 0, 0.29], ["Y", 0.33, 0.65], ["D", 0.68, 0.98], ["R", 1.03, 1.34], ["A", 1.36, 1.71], ["-", 1.75, 1.92], ["C", 1.97, 2.27], ["U", 2.33, 2.62], ["S", 2.68, 2.98], ["H", 3.04, 3.33], ["I", 3.39, 3.49], ["O", 3.55, 3.86], ["N", 3.92, 4.22]];

export function spMarks(): Mark[] {
  const white: UV[] = [
    // the railroad's name: tall initials, the rest in small capitals
    ...move(gothic("S", 0.46, 0.61, 0.142, 4), 3.57, 3.39), ...boxed(SOUTHERN, 3.4, 0.39, 0.108, 3),
    ...move(gothic("P", 0.48, 0.62, 0.142, 4), 4.2, 2.58), ...boxed(PACIFIC, 2.585, 0.39, 0.108, 3),
    // the reporting marks and the number, set between the posts
    ...boxedRoman([["S", -6.84, -6.62], ["P", -6.32, -6.08]], 2.41, 0.24, 0.056),
    ...boxedRoman([["2", -7.02, -6.84], ["4", -6.81, -6.62], ["5", -6.33, -6.16], ["5", -6.12, -5.95], ["1", -5.54, -5.41], ["6", -5.38, -5.2]], 1.95, 0.21, 0.052),
    ...line("LD LMT", -7.02, 1.56, 0.07, 0.014), ...line("LT WT", -7.02, 1.44, 0.07, 0.014),
    ...line("152200", -6.32, 1.56, 0.07, 0.014), ...line("67700", -6.25, 1.44, 0.07, 0.014),
    // the clearance plate's frame by the door, the stencils right of it
    ...frame(-3.37, -3.05, 1.47, 1.7, 0.022), ...centred("PLATE", -3.21, 1.61, 0.045, 0.01), ...centred("C", -3.21, 1.51, 0.075, 0.016),
    ...centred("DATE", 5.98, 1.64, 0.04, 0.009), ...centred("COTS", 5.98, 1.5, 0.06, 0.013),
    ...centred("LUB", 6.7, 1.64, 0.04, 0.009), ...centred("RPK 2-78", 6.7, 1.5, 0.05, 0.011),
  ];
  return [
    { mat: "bxWhite", tris: white, layer: 1 },
    { mat: "bxPanel", tris: [...rectUV(5.74, 6.22, 1.45, 1.76), ...rectUV(6.45, 6.94, 1.45, 1.76)] },
    { mat: "bxStencil", tris: [...frame(5.74, 6.22, 1.45, 1.76, 0.014), ...frame(6.45, 6.94, 1.45, 1.76, 0.014)], layer: 1 },
    { mat: "bxCushion", tris: lean(boxed(HYDRA, 3.26, 0.58, 0.102).map(([u, v]): UV => [u - 7.62, v]), 3.26, 0.24) },
    { mat: "safety", tris: rectUV(-7.39, -7.3, 1.26, 1.68) },
  ];
}
/** The reflectors on the side sill: u and the middle height. */
export const SP_SILL: ReadonlyArray<readonly [u: number, v: number]> = [[-3.83, 0.885], [-0.2, 0.885], [3.35, 0.885]];

// ---------------------------------------------------------------------------
// Railbox 33646, side-on at 57.5 px/m

/** A heavy letter of the "rail box" name as boxes of its cell (0 .. 1 across, 0 .. 1 the x-height), before its lean. */
const RAILBOX: Record<string, ReadonlyArray<readonly [number, number, number, number]>> = {
  r: [[0, 0.46, 0, 1], [0.46, 1, 0.66, 1]],
  a: [[0.04, 1, 0.78, 1], [0.64, 1, 0, 0.78], [0, 0.64, 0.42, 0.62], [0, 0.4, 0.2, 0.42], [0, 0.64, 0, 0.2]],
  i: [[0, 1, 0, 1], [0, 1, 1.13, 1.3]],
  l: [[0, 1, 0, 1.32]],
  b: [[0, 0.42, 0, 1.32], [0.42, 1, 0.78, 1], [0.66, 1, 0.22, 0.78], [0.42, 1, 0, 0.22]],
  o: [[0, 1, 0.77, 1], [0, 0.38, 0.23, 0.77], [0.64, 1, 0.23, 0.77], [0, 1, 0, 0.23]],
};
function heavy(ch: string, u0: number, w: number, v0: number, x: number): UV[] {
  const tris = ch === "x" ? [...slash(w * 0.2, w * 0.8, 0, x, w * 0.42), ...slash(w * 0.8, w * 0.2, 0, x, w * 0.42)] : RAILBOX[ch]!.flatMap(([a, b, c, d]) => rectUV(a * w, b * w, c * x, d * x));
  return lean(move(tris, u0, v0), v0, 0.33);
}

export function railboxMarks(): Mark[] {
  const x = 0.24;
  // the flag under "rail": an r-shaped outline, 0.06 m thick
  const flag: UV[] = [[-6.37, 3.52], [-4.725, 3.52], [-4.81, 3.185], [-5.455, 3.185], [-5.375, 3.4], [-5.805, 3.4], [-5.985, 2.89], [-6.56, 2.89]];
  const black: UV[] = [
    ...heavy("r", -6.75, 0.385, 3.63, x), ...heavy("a", -5.91, 0.39, 3.63, x), ...heavy("i", -4.925, 0.16, 3.63, x), ...heavy("l", -4.06, 0.16, 3.63, x),
    ...heavy("b", -4.16, 0.385, 3.225, x), ...heavy("o", -3.295, 0.405, 3.225, x), ...heavy("x", -2.47, 0.45, 3.225, x),
    ...band(flag, 0.062, true),
    // the reporting marks and the number, set between the posts
    ...boxed([["R", -5.93, -5.69], ["B", -5.62, -5.395], ["O", -5.09, -4.87], ["X", -4.85, -4.64]], 2.43, 0.285, 0.046),
    ...boxed([["3", -5.78, -5.61], ["3", -5.57, -5.395], ["6", -5.12, -4.94], ["4", -4.91, -4.71], ["6", -4.68, -4.5]], 2.09, 0.225, 0.04),
    ...lowerWord("next", 3.755, 3.56, 0.108, 0.033, 0.27), ...lowerWord("load", 3.78, 3.393, 0.108, 0.033, 0.27),
    ...lowerWord("any", 5.53, 3.56, 0.108, 0.033, 0.27), ...lowerWord("road", 5.47, 3.393, 0.108, 0.033, 0.27),
    ...line("LD LMT 158000", -6.0, 1.45, 0.07, 0.014, 0.72, 0.011), ...line("LT WT 62000", -6.0, 1.32, 0.07, 0.014, 0.72, 0.011),
    // the clearance plate's frame, the date built, the car kind's stencil
    ...frame(-4.09, -3.83, 1.75, 2.01, 0.014), ...centred("PLATE", -3.96, 1.93, 0.035, 0.008), ...centred("C", -3.96, 1.8, 0.085, 0.016),
    ...centred("NEW 9-79", -3.95, 1.3, 0.055, 0.012, 0.9), ...line("XAF 20B", 7.24, 1.23, 0.1, 0.017, 0.72, 0.014),
    // the dimensions' table and the maker's notice
    ...[1.67, 1.56, 1.45, 1.34].flatMap((v, i) => line(["EXW 10-8", "IL 50-6", "IW 9-6", "IH 11-0"][i]!, 6.34, v, 0.055, 0.012, 0.8)),
  ];
  // the next-load cross: one blue track bending past the other, red tracks inside the left and right arms
  const [cu, cv] = [4.87, 3.567];
  const at = (p: readonly UV[]): UV[] => p.map(([a, b]): UV => [cu + a, cv + b]);
  const bend = at([[-0.25, 0.225], [-0.045, 0.1], [0.02, 0.045], [0.035, 0], [0.02, -0.045], [-0.045, -0.1], [-0.25, -0.225]]);
  const arms = [at([[0.25, 0.225], [0.075, 0.113]]), at([[0.25, -0.225], [0.075, -0.113]])];
  const reds = [at([[-0.28, 0.128], [-0.075, 0], [-0.28, -0.128]]), at([[0.28, 0.128], [0.118, 0.03], [0.1, 0], [0.118, -0.03], [0.28, -0.128]])];
  const ends: UV[] = [];
  for (const k of [-1, 1]) for (const j of [-1, 1]) ends.push(...band(at([[k * 0.222, j * 0.275], [k * 0.29, j * 0.18]]), 0.03));
  return [
    { mat: "bxBlack", tris: black },
    { mat: "bxWhite", tris: [...band(bend, 0.1), ...arms.flatMap((a) => band(a, 0.1)), ...reds.flatMap((r) => band(r, 0.078))] },
    { mat: "rbRed", tris: reds.flatMap((r) => band(r, 0.056)), layer: 1 },
    { mat: "rbBlue", tris: [...band(bend, 0.068), ...arms.flatMap((a) => band(a, 0.068)), ...ends], layer: 2 },
    // the lubrication stencils' white-edged plates near the right end, the small route plate left
    { mat: "bxWhite", tris: [...rectUV(5.5, 5.97, 1.45, 1.76), ...rectUV(5.58, 5.89, 1.12, 1.34)] },
    { mat: "bxBlack", tris: [...rectUV(5.53, 5.735, 1.56, 1.735), ...rectUV(5.755, 5.94, 1.56, 1.735), ...rectUV(5.53, 5.94, 1.475, 1.54), ...rectUV(5.605, 5.725, 1.145, 1.315), ...rectUV(5.745, 5.865, 1.145, 1.315), ...rectUV(-4.13, -3.83, 1.47, 1.6)], layer: 1 },
    { mat: "bxWhite", tris: [...centred("LUB", 5.63, 1.66, 0.045, 0.01), ...centred("RPKD", 5.85, 1.66, 0.04, 0.009, 0.8), ...centred("2-79", 5.63, 1.585, 0.045, 0.01), ...centred("SH", 5.85, 1.585, 0.045, 0.01), ...centred("IDT 3-79", 5.735, 1.49, 0.035, 0.008)], layer: 2 },
  ];
}
export const RB_SILL: ReadonlyArray<readonly [u: number, v: number]> = [[-6.26, 0.925], [0.24, 0.71], [6.34, 0.925]];

/** The Railbox door's white notices: text, its left edge and its rib (counted from the top). */
export const RB_DOOR: ReadonlyArray<readonly [text: string, u: number, rib: number, h: number]> = [
  ["DOOR OPENING W 10-0 H 10-4", -0.42, 3, 0.06], ["CENTER", -1.17, 7, 0.07], ["SECURE BOTH HASPS", -1.1, 9, 0.058], ["BEFORE MOVING CAR", -1.1, 10, 0.058], ["PUSH", -1.2, 14, 0.06],
];

// ---------------------------------------------------------------------------

/** The part of triangle soup `tris` between u = a and u = b, as triangles. */
export function clipU(tris: readonly UV[], a: number, b: number): UV[] {
  const out: UV[] = [];
  const cut = (poly: readonly UV[], at: number, sign: number): UV[] => {
    const r: UV[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
      const inP = (p[0] - at) * sign >= 0, inQ = (q[0] - at) * sign >= 0;
      if (inP) r.push(p);
      if (inP !== inQ) {
        const t = (at - p[0]) / (q[0] - p[0]);
        r.push([at, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return r;
  };
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const us = [tris[i]![0], tris[i + 1]![0], tris[i + 2]![0]];
    if (Math.max(...us) <= a || Math.min(...us) >= b) continue;
    const poly = cut(cut([tris[i]!, tris[i + 1]!, tris[i + 2]!], a, 1), b, -1);
    for (let j = 1; j + 1 < poly.length; j++) {
      const [p, q, r] = [poly[0]!, poly[j]!, poly[j + 1]!];
      if (Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) > 1e-9) out.push(p, q, r);
    }
  }
  return out;
}
