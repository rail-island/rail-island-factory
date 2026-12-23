// The Devanagari painted on the WDM-2 (inWdm2.ts), as strokes in real letter
// shapes read from the photographs of 16090 and 17182 (assets/ir-wdm2/):
// "Mughalsarai", "Pu Re" (Eastern Railway), "Vijayawada" and "WDM" in Hindi. Each letter
// is polylines in units of the letter's height: u to the right, v from -1 (the
// foot) to 0 (the headline), vowel signs above and below it; the headline is
// drawn over the whole word.

type Line = ReadonlyArray<readonly [number, number]>;
interface Letter {
  w: number;
  lines: readonly Line[];
}

const STEM = (x: number): Line => [[x, 0], [x, -1]];
const RA: Line = [[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]];
const DDA: Line = [[0.3, 0], [0.3, -0.16], [0.12, -0.22], [0.12, -0.42], [0.36, -0.46], [0.46, -0.62], [0.36, -0.86], [0.14, -0.86]];

const LETTERS: Record<string, Letter> = {
  aa: { w: 0.32, lines: [STEM(0.2)] },
  ra: { w: 0.56, lines: [RA] },
  re: { w: 0.56, lines: [RA, [[0.32, 0], [0.24, 0.17], [0.04, 0.33]]] },
  ii: { w: 0.32, lines: [STEM(0.2), [[0.2, 0], [0.17, 0.22], [0.02, 0.32], [-0.17, 0.26], [-0.24, 0.08]]] },
  ya: { w: 0.72, lines: [STEM(0.6), [[0.1, 0], [0.26, -0.12], [0.26, -0.3], [0.1, -0.44], [0.14, -0.62], [0.34, -0.7], [0.6, -0.56]]] },
  yuu: { w: 0.72, lines: [STEM(0.6), [[0.1, 0], [0.26, -0.12], [0.26, -0.3], [0.1, -0.44], [0.14, -0.62], [0.34, -0.7], [0.6, -0.56]], [[0.6, -1], [0.44, -1.14], [0.5, -1.28], [0.76, -1.32]]] },
  la: { w: 0.78, lines: [STEM(0.66), [[0.66, -0.36], [0.46, -0.34], [0.36, -0.48], [0.36, -0.66]], [[0.36, -0.48], [0.26, -0.35], [0.12, -0.4], [0.07, -0.58], [0.14, -0.76], [0.28, -0.92]]] },
  ga: { w: 0.62, lines: [STEM(0.5), [[0.24, 0], [0.24, -0.5], [0.15, -0.6], [0.06, -0.52]]] },
  // the short i stands before its consonant, its hook reaching over it
  i: { w: 0.26, lines: [STEM(0.12), [[0.12, 0], [0.2, 0.22], [0.42, 0.28], [0.66, 0.2], [0.74, 0.02]]] },
  ba: { w: 0.64, lines: [STEM(0.52), [[0.52, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.52, -0.62]], [[0.16, -0.38], [0.44, -0.6]]] },
  va: { w: 0.64, lines: [STEM(0.52), [[0.52, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.52, -0.62]]] },
  mu: { w: 0.7, lines: [STEM(0.58), [[0.2, 0], [0.2, -0.62], [0.08, -0.7], [0.16, -0.56], [0.58, -0.56]], [[0.58, -1], [0.42, -1.1], [0.46, -1.26], [0.62, -1.24]]] },
  ma: { w: 0.7, lines: [STEM(0.58), [[0.2, 0], [0.2, -0.62], [0.08, -0.7], [0.16, -0.56], [0.58, -0.56]]] },
  sa: { w: 0.8, lines: [STEM(0.68), [[0.22, 0], [0.34, -0.13], [0.34, -0.3], [0.22, -0.43], [0.08, -0.45], [0.38, -0.97]], [[0.3, -0.45], [0.68, -0.45]]] },
  puu: { w: 0.68, lines: [STEM(0.56), [[0.14, 0], [0.14, -0.36], [0.28, -0.54], [0.56, -0.5]], [[0.56, -1], [0.4, -1.12], [0.46, -1.28], [0.74, -1.34]]] },
  ja: { w: 0.76, lines: [STEM(0.64), [[0.64, -0.38], [0.36, -0.38], [0.4, -0.62], [0.24, -0.78], [0.08, -0.62]]] },
  dda: { w: 0.56, lines: [DDA] },
  e: { w: 0.62, lines: [[[0.16, 0], [0.16, -0.36], [0.44, -0.56], [0.5, 0]], [[0.3, -0.48], [0.46, -0.96]]] },
};

/** Words as letters. */
export const MUGHALSARAI = ["mu", "ga", "la", "sa", "ra", "aa", "ya"];
export const PU = ["puu"];
export const RE = ["re"];
export const VIJAYAWADA = ["i", "va", "ja", "ya", "va", "aa", "dda", "aa"];
export const WDM_HINDI = ["dda", "ba", "la", "yuu", "dda", "ii", "e", "ma"];

/**
 * A word `h` high with its headline at v, centred on u, as quads in (u, v);
 * `wide` stretches the letters along u.
 */
export function devanagariWord(word: readonly string[], u: number, v: number, h: number, stroke: number, wide = 1): Array<Array<[number, number]>> {
  const out: Array<Array<[number, number]>> = [];
  const bar = (ax: number, ay: number, bx: number, by: number, t: number): void => {
    const l = Math.hypot(bx - ax, by - ay);
    const ex = ((bx - ax) / l) * t * 0.5, ey = ((by - ay) / l) * t * 0.5;
    out.push([[ax - ex - ey, ay - ey + ex], [ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex]]);
  };
  const total = word.reduce((a, k) => a + LETTERS[k]!.w, 0);
  let c = -total / 2;
  bar(u + c * h * wide, v, u - c * h * wide, v, stroke * 1.25);
  for (const k of word) {
    const letter = LETTERS[k]!;
    for (const line of letter.lines)
      for (let i = 1; i < line.length; i++) {
        const p = line[i - 1]!, q = line[i]!;
        bar(u + (c + p[0]) * h * wide, v + p[1] * h, u + (c + q[0]) * h * wide, v + q[1] * h, stroke);
      }
    c += letter.w;
  }
  return out;
}
