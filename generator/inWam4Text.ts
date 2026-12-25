// The Devanagari painted on the WAM-4 21219 (inWam4.ts), as strokes in real letter shapes read
// from its photograph (assets/ir-wam4/): "Da Re" (Southern Railway) and "E Je Je" (AJJ, Arakkonam)
// beside the marker lamps, the class under the windscreens, "Bharatiya Rel" on the sides. Each
// letter is polylines in units of the letter's height: u to the right, v from -1 (the foot) to 0
// (the headline), vowel signs above and below it; the headline is drawn over the whole word.

type Line = ReadonlyArray<readonly [number, number]>;
interface Letter {
  w: number;
  lines: readonly Line[];
  /** Where the headline starts over the letter (bha's is open on its left). */
  head: number;
}

const stem = (x: number): Line => [[x, 0], [x, -1]];
const RA: Line = [[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]];
const YA: Line = [[0.1, 0], [0.26, -0.12], [0.26, -0.3], [0.1, -0.44], [0.14, -0.62], [0.34, -0.7], [0.6, -0.56]];
const E_SIGN: Line = [[0.62, 0], [0.54, 0.17], [0.34, 0.33]];

const LETTERS: Record<string, Letter> = {
  bha: { w: 0.74, head: 0.34, lines: [stem(0.62), [[0.05, -0.16], [0.08, 0], [0.19, 0.02], [0.26, -0.1], [0.24, -0.26], [0.1, -0.46], [0.62, -0.46]], [[0.1, -0.46], [0.24, -0.78]]] },
  aa: { w: 0.32, head: 0, lines: [stem(0.2)] },
  ra: { w: 0.56, head: 0, lines: [RA] },
  re: { w: 0.56, head: 0, lines: [RA, [[0.32, 0], [0.24, 0.17], [0.04, 0.33]]] },
  ta: { w: 0.7, head: 0, lines: [stem(0.58), [[0.58, -0.38], [0.28, -0.38], [0.11, -0.52], [0.11, -0.72], [0.3, -0.96]]] },
  ii: { w: 0.32, head: 0, lines: [stem(0.2), [[0.2, 0], [0.17, 0.22], [0.02, 0.32], [-0.17, 0.26], [-0.24, 0.08]]] },
  ya: { w: 0.72, head: 0, lines: [stem(0.6), YA] },
  yuu: { w: 0.72, head: 0, lines: [stem(0.6), YA, [[0.6, -1], [0.44, -1.14], [0.5, -1.28], [0.76, -1.32]]] },
  la: { w: 0.78, head: 0, lines: [stem(0.66), [[0.66, -0.36], [0.46, -0.34], [0.36, -0.48], [0.36, -0.66]], [[0.36, -0.48], [0.26, -0.35], [0.12, -0.4], [0.07, -0.58], [0.14, -0.76], [0.28, -0.92]]] },
  da: { w: 0.62, head: 0, lines: [[[0.34, 0], [0.34, -0.26], [0.15, -0.36], [0.1, -0.58], [0.29, -0.7], [0.44, -0.56]], [[0.29, -0.7], [0.5, -1]]] },
  dda: { w: 0.56, head: 0, lines: [[[0.3, 0], [0.3, -0.16], [0.12, -0.22], [0.12, -0.42], [0.36, -0.46], [0.46, -0.62], [0.36, -0.86], [0.14, -0.86]]] },
  ba: { w: 0.64, head: 0, lines: [stem(0.52), [[0.52, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.52, -0.62]], [[0.16, -0.38], [0.44, -0.6]]] },
  ma: { w: 0.7, head: 0, lines: [stem(0.58), [[0.2, 0], [0.2, -0.62], [0.08, -0.7], [0.16, -0.56], [0.58, -0.56]]] },
  e: { w: 0.74, head: 0, lines: [[[0.12, 0], [0.12, -0.3], [0.22, -0.46], [0.4, -0.5], [0.58, -0.42]], [[0.58, 0], [0.58, -0.46]], [[0.3, -0.5], [0.46, -0.66], [0.66, -1.06]]] },
  je: { w: 0.76, head: 0, lines: [stem(0.64), [[0.64, -0.38], [0.36, -0.38], [0.4, -0.62], [0.24, -0.78], [0.08, -0.62]], E_SIGN] },
};

/** Words as letters. */
export const BHARATIYA: readonly string[] = ["bha", "aa", "ra", "ta", "ii", "ya"];
export const RAIL: readonly string[] = ["re", "la"];
export const DA: readonly string[] = ["da"];
export const RE: readonly string[] = ["re"];
export const E: readonly string[] = ["e"];
export const JE: readonly string[] = ["je"];
export const W_HINDI: readonly string[] = ["dda", "ba", "la", "yuu"];
export const M_HINDI: readonly string[] = ["e", "ma"];

const wordWidth = (word: readonly string[]): number => word.reduce((a, k) => a + LETTERS[k]!.w, 0);

/** Words `h` high on their headline at v, centred on u and `space` letter heights apart: quads in (u, v); `wide` stretches them along u. */
export function devanagariWords(words: ReadonlyArray<readonly string[]>, u: number, v: number, h: number, stroke: number, wide = 1, space = 0.45): Array<Array<[number, number]>> {
  const total = words.reduce((a, w) => a + wordWidth(w), 0) + space * (words.length - 1);
  const out: Array<Array<[number, number]>> = [];
  const bar = (ax: number, ay: number, bx: number, by: number, t: number): void => {
    const l = Math.hypot(bx - ax, by - ay);
    const ex = ((bx - ax) / l) * t * 0.5, ey = ((by - ay) / l) * t * 0.5;
    out.push([[ax - ex - ey, ay - ey + ex], [ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex]]);
  };
  let at = -total / 2;
  for (const word of words) {
    const a = at + LETTERS[word[0]!]!.head;
    for (const k of word) {
      for (const line of LETTERS[k]!.lines)
        for (let i = 1; i < line.length; i++) {
          const p = line[i - 1]!, q = line[i]!;
          bar(u + (at + p[0]) * h * wide, v + p[1] * h, u + (at + q[0]) * h * wide, v + q[1] * h, stroke);
        }
      at += LETTERS[k]!.w;
    }
    bar(u + a * h * wide, v, u + (at - 0.02) * h * wide, v, stroke * 1.25);
    at += space;
  }
  return out;
}
