// The class painted in Devanagari on the cab sides of the WDP-4D 40555 (inWdp4d.ts), "Dablyu Di
// Pi 4 Di", as strokes read from the photographs of 40555, 40517 and 40109 (assets/ir-wdp4d/):
// u to the right in letter heights, v from -1 (the foot) to 0 (the headline). No imports.

type Line = ReadonlyArray<readonly [number, number]>;
interface Letter {
  w: number;
  lines: readonly Line[];
}

const DDA: Line = [[0.3, 0], [0.3, -0.16], [0.12, -0.22], [0.12, -0.42], [0.36, -0.46], [0.46, -0.62], [0.36, -0.86], [0.14, -0.86]];
const II: readonly Line[] = [[[0.2, 0], [0.2, -1]], [[0.2, 0], [0.17, 0.22], [0.02, 0.32], [-0.17, 0.26], [-0.24, 0.08]]];
const LETTERS: Record<string, Letter> = {
  dda: { w: 0.56, lines: [DDA] },
  ii: { w: 0.32, lines: II },
  blyu: {
    w: 1.5,
    lines: [
      [[0.44, -0.3], [0.2, -0.3], [0.08, -0.48], [0.2, -0.66], [0.44, -0.5]], [[0.44, 0], [0.44, -0.8]],
      [[0.94, -0.4], [0.84, -0.3], [0.74, -0.42], [0.64, -0.3], [0.54, -0.44], [0.6, -0.72]],
      [[1.38, 0], [1.38, -1]], [[0.94, 0], [1.08, -0.14], [0.94, -0.4], [1.1, -0.66], [1.38, -0.56]], [[1.38, -1], [1.2, -1.14], [1.26, -1.28], [1.5, -1.32]],
    ],
  },
  pa: { w: 0.66, lines: [[[0.54, 0], [0.54, -1]], [[0.14, 0], [0.14, -0.4], [0.28, -0.58], [0.54, -0.52]]] },
  four: { w: 0.6, lines: [[[0.42, -1], [0.42, 0], [0.08, -0.66], [0.54, -0.66]]] },
};
const WORDS: ReadonlyArray<readonly string[]> = [["dda", "blyu"], ["dda", "ii"], ["pa", "ii"], ["four"], ["dda", "ii"]];
const SPACE = 0.3;

/** The line `h` high, its headline at v, centred on u: quads in (u, v). */
export function dablyuDiPi4Di(u: number, v: number, h: number, stroke: number): Array<Array<[number, number]>> {
  const out: Array<Array<[number, number]>> = [];
  const bar = (ax: number, ay: number, bx: number, by: number): void => {
    const l = Math.hypot(bx - ax, by - ay);
    const ex = ((bx - ax) / l) * stroke * 0.5, ey = ((by - ay) / l) * stroke * 0.5;
    out.push([[ax - ex - ey, ay - ey + ex], [ax - ex + ey, ay - ey - ex], [bx + ex + ey, by + ey - ex], [bx + ex - ey, by + ey + ex]]);
  };
  let total = SPACE * (WORDS.length - 1);
  for (const word of WORDS) for (const k of word) total += LETTERS[k]!.w;
  let at = -total / 2;
  for (const word of WORDS) {
    const start = at;
    for (const k of word) {
      for (const line of LETTERS[k]!.lines)
        for (let i = 1; i < line.length; i++) {
          const p = line[i - 1]!, q = line[i]!;
          bar(u + (at + p[0]) * h, v + p[1] * h, u + (at + q[0]) * h, v + q[1] * h);
        }
      at += LETTERS[k]!.w;
    }
    if (word[0] !== "four") bar(u + start * h, v, u + (at - 0.02) * h, v);
    at += SPACE;
  }
  return out;
}
