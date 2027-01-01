// Devanagari for the MEMU's painted marks (inMemuFace.ts, inMemuCar.ts): the railways' initials on the sides and the
// shed's name on 377's front, as pen strokes in a box 1 by 1 under the head line, the stem at 0.8.

import type { Pt } from "./sliceLoft.ts";

const STEM: readonly Pt[] = [[0.8, 1], [0.8, 0]];
const LETTERS: Record<string, ReadonlyArray<readonly Pt[]>> = {
  u: [[[0.5, 1], [0.5, 0.8], [0.25, 0.72]], [[0.4, 0.66], [0.72, 0.56], [0.76, 0.25], [0.45, 0.05], [0.12, 0.25]]],
  re: [[[0.45, 1], [0.6, 0.78], [0.5, 0.55], [0.22, 0.5], [0.65, 0]], [[0.5, 1], [0.2, 1.34]]],
  da: [[[0.5, 1], [0.5, 0.82], [0.2, 0.68], [0.24, 0.4], [0.55, 0.38], [0.74, 0.04]]],
  ii: [[[0.5, 1], [0.5, 0.82], [0.2, 0.68], [0.66, 0.5], [0.3, 0.28], [0.66, 0]], [[0.5, 1], [0.66, 1.3]]],
  e: [[[0.3, 1], [0.3, 0.45], [0.62, 0.1]], [[0.72, 1], [0.66, 0.6], [0.3, 0.45]]],
  ma: [STEM, [[0.25, 1], [0.25, 0.4], [0.8, 0.4]]],
  yuu: [STEM, [[0.2, 1], [0.38, 0.7], [0.18, 0.5], [0.4, 0.3], [0.8, 0.38]], [[0.8, 0], [0.5, -0.24]]],
  ka: [[[0.5, 1], [0.5, 0]], [[0.5, 0.6], [0.16, 0.66], [0.2, 0.32], [0.5, 0.4], [0.84, 0.62], [0.8, 0.22]]],
  aa: [[[0.4, 1], [0.4, 0]]],
  ra: [[[0.45, 1], [0.6, 0.78], [0.5, 0.55], [0.22, 0.5], [0.65, 0]]],
  she: [STEM, [[0.8, 0.86], [0.42, 0.88], [0.14, 0.76], [0.5, 0.62], [0.12, 0.34], [0.55, 0.04]], [[0.8, 1], [0.4, 1.34]]],
  dda: [[[0.5, 1], [0.5, 0.8], [0.2, 0.66], [0.66, 0.5], [0.3, 0.1]]],
  ga: [STEM, [[0.35, 1], [0.35, 0.3], [0.15, 0.3]]],
  ji: [[[0.05, 0], [0.05, 1], [0.35, 1.3], [0.8, 1]], STEM, [[0.8, 0.6], [0.35, 0.62], [0.24, 0.3], [0.5, 0.12]]],
  ya: [STEM, [[0.2, 1], [0.38, 0.7], [0.18, 0.5], [0.4, 0.3], [0.8, 0.38]]],
  ba: [STEM, [[0.8, 0.66], [0.3, 0.66], [0.22, 0.3], [0.8, 0.3]], [[0.32, 0.62], [0.72, 0.32]]],
};

/** A word as triangles (right, up) from u0 at height y: each letter w wide and h high, strokes t thick, the head line over all. */
export function hindiWord(word: readonly string[], u0: number, y: number, w: number, h: number, t: number): Pt[] {
  const tris: Pt[] = [];
  const bar = (p: Pt, q: Pt): void => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = ((q[0] - p[0]) / len) * (t / 2), dy = ((q[1] - p[1]) / len) * (t / 2);
    const c: Pt[] = [[p[0] - dx - dy, p[1] - dy + dx], [p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx]];
    tris.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!);
  };
  word.forEach((g, i) => {
    for (const line of LETTERS[g]!) for (let j = 1; j < line.length; j++) bar([u0 + (i + line[j - 1]![0]) * w, y + line[j - 1]![1] * h], [u0 + (i + line[j]![0]) * w, y + line[j]![1] * h]);
  });
  bar([u0, y + h], [u0 + word.length * w, y + h]);
  return tris;
}
