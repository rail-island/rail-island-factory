// Renfe's marks as the S-103 wears them: the lowercase "renfe" and, below its right end, "AVE" with the
// bird's two wings growing out of the V (photo-velaro-e-car.jpg, square on at the end car's rear).

import type { Pt } from "./sliceLoft.ts";

/** A polyline as quads `t` to each side of it, counter-clockwise. */
const bars = (pts: readonly Pt[], t: number): Pt[][] => pts.slice(1).map((b, i): Pt[] => {
  const a = pts[i]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / len) * t, ny = ((b[0] - a[0]) / len) * t;
  return [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
});

/** The strokes by letter in unit cells: x right, the small letters 0.65 high, the f far over and under them. */
const E_LOW: readonly Pt[] = [[0.17, 0.3], [0.78, 0.31], [0.78, 0.5], [0.64, 0.63], [0.36, 0.63], [0.18, 0.48], [0.15, 0.17], [0.32, 0.02], [0.74, 0.03]];
const RENFE: ReadonlyArray<ReadonlyArray<readonly Pt[]>> = [
  [[[0.24, 0], [0.24, 0.46], [0.42, 0.62], [0.78, 0.6]]],
  [E_LOW],
  [[[0.18, 0], [0.18, 0.65]], [[0.18, 0.62], [0.52, 0.62], [0.76, 0.44], [0.78, 0]]],
  [[[0.76, 1.06], [0.58, 1.04], [0.46, 0.86], [0.44, -0.1], [0.32, -0.33], [0.1, -0.42]], [[0.44, 0.58], [0.76, 0.6]]],
  [E_LOW],
];
const ADVANCE = 0.86;
/** The word's width in cells. */
const WORD = 4 * ADVANCE + 0.6;

/** The two words' pieces by material [x right, y up] in the letters' plane: `h` the cell's height, the origin the middle of "renfe" on its foot line, `shift` how far right of it "AVE" starts. */
export function renfeAve(h: number, shift = 1.36): ReadonlyArray<readonly [string, readonly Pt[][]]> {
  const word = RENFE.flatMap((glyph, i) => glyph.flatMap((l) => bars(l.map(([x, y]): Pt => [(x + i * ADVANCE - 0.24 - WORD / 2) * h, y * h]), 0.1 * h)));
  // AVE: 0.56 of the word's width, its foot line 1.5 cells lower
  const at = (l: readonly Pt[]): Pt[] => l.map(([x, y]): Pt => [(shift + x) * h, (y - 1.5) * h]), t = 0.065 * h;
  const ave = [[[0.1, 0], [0.42, 0.56], [0.72, 0]], [[0.24, 0.18], [0.6, 0.18]], [[0.72, 0.56], [1.02, -0.06], [1.3, 0.56]], [[2.06, 0.5], [1.58, 0.5], [1.58, 0.05], [2.08, 0.05]], [[1.58, 0.28], [2.0, 0.28]]] as ReadonlyArray<readonly Pt[]>;
  const wings: Pt[][] = [[[0.92, 0.5], [0.98, 0.44], [0.86, 0.84], [0.58, 1.04]], [[0.98, 0.44], [1.04, 0.5], [1.4, 1.1], [1.1, 0.88]]];
  return [["purple", word], ["slate", ave.flatMap((l) => bars(at(l), t))], ["wingBlue", wings.map(at)]];
}
