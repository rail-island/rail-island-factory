// The lettering painted on the WDG-4G 49095 (inWdg4g.ts), as strokes read from its photographs
// (assets/ir-wdg4g/): the lower case the shared stroke font has not got ("Indian Railways" on the
// hood, "Diesel Loco Shed Roza" on cab 2) and the Devanagari of cab 1's "Dizal Loko Shed Roza".
// Every function gives quads in (u, v), u to the right as read; no imports.

type Line = ReadonlyArray<readonly [number, number]>;
interface Glyph {
  /** The advance, in letter heights. */
  w: number;
  lines: readonly Line[];
  /** Devanagari: where the headline starts over a word's first letter. */
  head: number;
}
type Quad = Array<[number, number]>;

const g = (w: number, lines: readonly Line[]): Glyph => ({ w, lines, head: 0 });

/** The capitals' height is 1, the small letters' 0.72 (a narrow grotesque). */
const BOWL: Line = [[0.4, 0.58], [0.3, 0.7], [0.16, 0.7], [0.08, 0.58], [0.08, 0.14], [0.16, 0.02], [0.3, 0.02], [0.4, 0.14]];
const LATIN: Record<string, Glyph> = {
  I: g(0.26, [[[0.13, 0], [0.13, 1]]]),
  R: g(0.58, [[[0.1, 0], [0.1, 0.97], [0.36, 0.97], [0.47, 0.86], [0.47, 0.62], [0.36, 0.51], [0.1, 0.51]], [[0.3, 0.51], [0.5, 0]]]),
  D: g(0.58, [[[0.1, 0.03], [0.1, 0.97], [0.34, 0.97], [0.48, 0.8], [0.48, 0.2], [0.34, 0.03], [0.1, 0.03]]]),
  L: g(0.48, [[[0.1, 1], [0.1, 0.03], [0.44, 0.03]]]),
  S: g(0.56, [[[0.47, 0.8], [0.38, 0.97], [0.18, 0.97], [0.09, 0.82], [0.13, 0.62], [0.42, 0.42], [0.48, 0.2], [0.38, 0.03], [0.17, 0.03], [0.07, 0.2]]]),
  a: g(0.48, [[[0.08, 0.56], [0.17, 0.7], [0.31, 0.7], [0.38, 0.58], [0.38, 0]], [[0.38, 0.42], [0.16, 0.38], [0.07, 0.24], [0.1, 0.06], [0.22, 0.02], [0.38, 0.14]]]),
  c: g(0.45, [BOWL]),
  d: g(0.5, [BOWL, [[0.4, 1], [0.4, 0]]]),
  e: g(0.48, [[[0.08, 0.38], [0.4, 0.38], [0.4, 0.58], [0.3, 0.7], [0.17, 0.7], [0.08, 0.58], [0.08, 0.14], [0.17, 0.02], [0.3, 0.02], [0.4, 0.14]]]),
  h: g(0.48, [[[0.08, 0], [0.08, 1]], [[0.08, 0.54], [0.2, 0.7], [0.32, 0.7], [0.39, 0.58], [0.39, 0]]]),
  i: g(0.24, [[[0.12, 0], [0.12, 0.72]], [[0.12, 0.84], [0.12, 0.98]]]),
  l: g(0.24, [[[0.12, 0], [0.12, 1]]]),
  n: g(0.48, [[[0.08, 0], [0.08, 0.72]], [[0.08, 0.54], [0.2, 0.7], [0.32, 0.7], [0.39, 0.58], [0.39, 0]]]),
  o: g(0.48, [[[0.08, 0.58], [0.17, 0.7], [0.3, 0.7], [0.4, 0.58], [0.4, 0.14], [0.3, 0.02], [0.17, 0.02], [0.08, 0.14], [0.08, 0.58]]]),
  s: g(0.44, [[[0.36, 0.57], [0.28, 0.7], [0.14, 0.7], [0.07, 0.58], [0.1, 0.44], [0.33, 0.3], [0.37, 0.15], [0.28, 0.02], [0.13, 0.02], [0.05, 0.14]]]),
  w: g(0.66, [[[0.05, 0.72], [0.18, 0.02], [0.33, 0.62], [0.48, 0.02], [0.61, 0.72]]]),
  y: g(0.46, [[[0.05, 0.72], [0.23, 0.04]], [[0.41, 0.72], [0.2, -0.16], [0.08, -0.22]]]),
  z: g(0.44, [[[0.07, 0.69], [0.37, 0.69], [0.06, 0.03], [0.38, 0.03]]]),
  " ": g(0.26, []),
};

/** Devanagari letters: v from -1 (the foot) to 0 (the headline), vowel signs above it. */
const STEM_II: Line = [[0.2, 0], [0.17, 0.22], [0.02, 0.32], [-0.17, 0.26], [-0.24, 0.08]];
const E_SIGN: Line = [[0.32, 0], [0.24, 0.17], [0.04, 0.33]];
const DDA: Line = [[0.3, 0], [0.3, -0.16], [0.12, -0.22], [0.12, -0.42], [0.36, -0.46], [0.46, -0.62], [0.36, -0.86], [0.14, -0.86]];
const LA: readonly Line[] = [[[0.66, 0], [0.66, -1]], [[0.66, -0.36], [0.46, -0.34], [0.36, -0.48], [0.36, -0.66]], [[0.36, -0.48], [0.26, -0.35], [0.12, -0.4], [0.07, -0.58], [0.14, -0.76], [0.28, -0.92]]];
const DEVA: Record<string, Glyph> = {
  dda: g(0.56, [DDA]),
  ii: g(0.32, [[[0.2, 0], [0.2, -1]], STEM_II]),
  za: g(0.76, [[[0.64, 0], [0.64, -1]], [[0.64, -0.38], [0.36, -0.38], [0.4, -0.62], [0.24, -0.78], [0.08, -0.62]], [[0.3, -1.05], [0.36, -1.15]]]),
  la: g(0.78, LA),
  ka: g(0.8, [[[0.4, 0], [0.4, -1]], [[0.4, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.4, -0.56], [0.6, -0.34], [0.72, -0.5], [0.64, -0.74]]]),
  o: g(0.32, [[[0.2, 0], [0.2, -1]], [[0.2, 0], [0.12, 0.17], [-0.08, 0.33]]]),
  she: { w: 0.72, lines: [[[0.6, 0], [0.6, -1]], [[0.2, -0.3], [0.08, -0.17], [0.19, -0.02], [0.35, -0.1], [0.33, -0.32], [0.1, -0.5], [0.4, -0.95]], [[0.6, 0], [0.52, 0.17], [0.32, 0.33]]], head: 0.5 },
  ra: g(0.56, [[[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]]]),
  aa: g(0.32, [[[0.2, 0], [0.2, -1]]]),
  re: g(0.56, [[[0.28, 0], [0.42, -0.13], [0.42, -0.3], [0.3, -0.43], [0.12, -0.45], [0.46, -0.97]], E_SIGN]),
};

/** "Dizal Loko Shed Roza", as letters. */
export const DIESEL_SHED_ROZA: ReadonlyArray<readonly string[]> = [["dda", "ii", "za", "la"], ["la", "o", "ka", "o"], ["she", "dda"], ["ra", "o", "za", "aa"]];

function bar(out: Quad[], ax: number, ay: number, bx: number, by: number, t: number): void {
  const l = Math.hypot(bx - ax, by - ay);
  const ex = ((bx - ax) / l) * t * 0.5, ey = ((by - ay) / l) * t * 0.5;
  out.push([[ax - ex - ey, ay - ey + ex], [ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex]]);
}

/** Text in capitals `h` high from the foot line v, filling `width` centred on u. */
export function latinText(text: string, u: number, v: number, h: number, width: number, stroke: number): Quad[] {
  const out: Quad[] = [];
  let total = 0;
  for (const k of text) total += LATIN[k]!.w;
  const wide = width / total;
  let at = -total / 2;
  for (const k of text) {
    for (const line of LATIN[k]!.lines)
      for (let i = 1; i < line.length; i++) {
        const p = line[i - 1]!, q = line[i]!;
        bar(out, u + (at + p[0]) * wide, v + p[1] * h, u + (at + q[0]) * wide, v + q[1] * h, stroke);
      }
    at += LATIN[k]!.w;
  }
  return out;
}

/** Devanagari words `h` high on their headline at v, filling `width` centred on u. */
export function devaText(words: ReadonlyArray<readonly string[]>, u: number, v: number, h: number, width: number, stroke: number): Quad[] {
  const out: Quad[] = [];
  const space = 0.7;
  let total = space * (words.length - 1);
  for (const w of words) for (const k of w) total += DEVA[k]!.w;
  const wide = width / total;
  let at = -total / 2;
  for (const w of words) {
    const a = at + DEVA[w[0]!]!.head;
    for (const k of w) {
      for (const line of DEVA[k]!.lines)
        for (let i = 1; i < line.length; i++) {
          const p = line[i - 1]!, q = line[i]!;
          bar(out, u + (at + p[0]) * wide, v + p[1] * h, u + (at + q[0]) * wide, v + q[1] * h, stroke);
        }
      at += DEVA[k]!.w;
    }
    bar(out, u + a * wide, v, u + (at - 0.02) * wide, v, stroke * 1.2);
    at += space;
  }
  return out;
}
