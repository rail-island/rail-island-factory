// The Devanagari painted on the WAP-5 (inWap5.ts): "Bharatiya Rail" on the sides
// and "Ghaziabad" on the skirt, as strokes in real letter shapes read from the
// photographs of 30022 and 30164 (assets/ir-wap5/). Each letter is polylines in
// units of the letter's height: u to the right, v from -1 (the foot) to 0 (the
// headline), vowel signs above it; the headline is drawn over the whole word.

type Line = ReadonlyArray<readonly [number, number]>;
interface Letter {
  w: number;
  lines: readonly Line[];
  /** Where the headline starts over the letter (bha's is open on its left). */
  head?: number;
}

const stem = (x: number): Line => [[x, 0], [x, -1]];

const LETTERS: Record<string, Letter> = {
  bha: { w: 0.74, head: 0.34, lines: [stem(0.62), [[0.05, -0.16], [0.08, 0.0], [0.19, 0.02], [0.26, -0.1], [0.24, -0.26], [0.1, -0.46], [0.62, -0.46]], [[0.1, -0.46], [0.24, -0.78]]] },
  aa: { w: 0.32, lines: [stem(0.2)] },
  ra: { w: 0.56, lines: [[[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]]] },
  re: { w: 0.56, lines: [[[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]], [[0.32, 0], [0.24, 0.17], [0.04, 0.33]]] },
  ta: { w: 0.7, lines: [stem(0.58), [[0.58, -0.38], [0.28, -0.38], [0.11, -0.52], [0.11, -0.72], [0.3, -0.96]]] },
  ii: { w: 0.32, lines: [stem(0.2), [[0.2, 0], [0.17, 0.22], [0.02, 0.32], [-0.17, 0.26], [-0.24, 0.08]]] },
  ya: { w: 0.72, lines: [stem(0.6), [[0.1, 0], [0.26, -0.12], [0.26, -0.3], [0.1, -0.44], [0.14, -0.62], [0.34, -0.7], [0.6, -0.56]]] },
  la: { w: 0.78, lines: [stem(0.66), [[0.66, -0.36], [0.46, -0.34], [0.36, -0.48], [0.36, -0.66]], [[0.36, -0.48], [0.26, -0.35], [0.12, -0.4], [0.07, -0.58], [0.14, -0.76], [0.28, -0.92]]] },
  ga: { w: 0.62, lines: [stem(0.5), [[0.24, 0], [0.24, -0.5], [0.15, -0.6], [0.06, -0.52]]] },
  // the short i stands before its consonant, its hook reaching over it
  i: { w: 0.26, lines: [stem(0.12), [[0.12, 0], [0.2, 0.22], [0.42, 0.28], [0.66, 0.2], [0.74, 0.02]]] },
  za: { w: 0.72, lines: [stem(0.6), [[0.6, -0.4], [0.22, -0.4], [0.24, -0.62], [0.12, -0.74], [0.04, -0.6]], [[0.3, -1.12], [0.36, -1.12]]] },
  ba: { w: 0.64, lines: [stem(0.52), [[0.52, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.52, -0.62]], [[0.16, -0.38], [0.44, -0.6]]] },
  da: { w: 0.56, lines: [[[0.3, 0], [0.3, -0.26], [0.12, -0.36], [0.08, -0.58], [0.26, -0.7], [0.4, -0.56]], [[0.26, -0.7], [0.46, -1.0]]] },
};

/** Words as letters: "Bharatiya", "Rail", "Ghaziabad". */
export const BHARATIYA = ["bha", "aa", "ra", "ta", "ii", "ya"];
export const RAIL = ["re", "la"];
export const GHAZIABAD = ["ga", "aa", "i", "za", "ya", "aa", "ba", "aa", "da"];

const wordWidth = (word: readonly string[]): number => word.reduce((a, k) => a + LETTERS[k]!.w, 0);

/**
 * Words `h` high on their headline at v, centred on u, a word space of 0.45 h
 * between them: quads in (u, v). `flip` reads them toward -u; `wide` stretches
 * the letters along u.
 */
export function devanagari(words: ReadonlyArray<readonly string[]>, u: number, v: number, h: number, stroke: number, flip: boolean, wide = 1): Array<Array<[number, number]>> {
  const total = words.reduce((a, w) => a + wordWidth(w), 0) + 0.45 * (words.length - 1);
  const out: Array<Array<[number, number]>> = [];
  const dir = flip ? -1 : 1;
  const bar = (p: readonly [number, number], q: readonly [number, number], t: number) => {
    const ax = u + dir * p[0], bx = u + dir * q[0];
    const l = Math.hypot(bx - ax, q[1] - p[1]);
    const ex = ((bx - ax) / l) * t * 0.5, ey = ((q[1] - p[1]) / l) * t * 0.5;
    out.push([[ax - ex - ey, p[1] - ey + ex], [ax - ex + ey, p[1] - ey - ex], [bx + ex + ey, q[1] + ey - ex], [bx + ex - ey, q[1] + ey + ex]]);
  };
  let c = -total / 2;
  for (const word of words) {
    const a = c + (LETTERS[word[0]!]!.head ?? 0);
    for (const k of word) {
      for (const line of LETTERS[k]!.lines)
        for (let i = 1; i < line.length; i++) {
          const p = line[i - 1]!, q = line[i]!;
          bar([(c + p[0]) * h * wide, v + p[1] * h], [(c + q[0]) * h * wide, v + q[1] * h], stroke);
        }
      c += LETTERS[k]!.w;
    }
    bar([a * h * wide, v], [(c - 0.02) * h * wide, v], stroke * 1.25);
    c += 0.45;
  }
  return out;
}
