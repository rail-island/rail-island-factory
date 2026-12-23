// Renfe's "renfe" as painted on the S-130 (esS130Nose.ts, esS130Car.ts): round lowercase letters of an even
// stroke, the f standing tall over them in one long bow with its tail far below the line. Traced from
// assets/renfe-s130/photo-l04-222-bf-valencia-joaquin-sorolla-talgo-7-endwagen.jpg and photo-l04-218-...jpg.
// Unit: the small letters' height; u from the r's left edge, v up from their foot.

import type { Pt } from "./sliceLoft.ts";

/** The word's width in letter heights. */
export const RENFE_WIDTH = 5.55;

/** The e, its left edge at u. */
const letterE = (u: number): Pt[] => [[u + 0.14, 0.45], [u + 0.90, 0.53], [u + 0.89, 0.64], [u + 0.79, 0.79], [u + 0.65, 0.89], [u + 0.48, 0.91], [u + 0.31, 0.86], [u + 0.18, 0.74], [u + 0.12, 0.57], [u + 0.12, 0.39], [u + 0.20, 0.24], [u + 0.34, 0.13], [u + 0.51, 0.09], [u + 0.68, 0.13], [u + 0.82, 0.24]];
/** The letters' strokes; the f's reach over and under the others is scaled by `k` (flatter on the nose). */
const strokes = (k: number): Pt[][] => [
  [[0.12, 0], [0.12, 0.94]], [[0.12, 0.52], [0.2, 0.7], [0.34, 0.84], [0.52, 0.9], [0.78, 0.9]],
  letterE(0.95),
  [[2.24, 0], [2.24, 0.94]], [[2.24, 0.56], [2.32, 0.74], [2.46, 0.86], [2.62, 0.9], [2.8, 0.87], [2.92, 0.77], [2.98, 0.6], [2.98, 0]],
  [[4.44, 1 + 0.6 * k], [4.32, 1 + 0.7 * k], [4.17, 1 + 0.71 * k], [4.02, 1 + 0.6 * k], [3.92, 1 + 0.4 * k], [3.87, 1 + 0.15 * k], [3.84, 0.88], [3.8, 0.2], [3.76, -0.25 * k], [3.68, -0.55 * k], [3.55, -0.76 * k], [3.34, -0.87 * k]],
  [[3.42, 0.9], [4.28, 0.9]],
  letterE(4.5),
];

/** The word as loose triangles, `w` the stroke's width. */
export function renfeLetters(w: number, k: number): Pt[] {
  const out: Pt[] = [];
  for (const p of strokes(k)) {
    const n = p.length;
    const side = (i: number): Pt => {
      const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[Math.min(n - 1, i + 1)]!;
      const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const u: Pt = l0 > 0 ? [(a[1] - b[1]) / l0, (b[0] - a[0]) / l0] : [(b[1] - c[1]) / l1, (c[0] - b[0]) / l1];
      const v: Pt = l1 > 0 ? [(b[1] - c[1]) / l1, (c[0] - b[0]) / l1] : u;
      const q = Math.max(0.6, 1 + u[0] * v[0] + u[1] * v[1]);
      return [((u[0] + v[0]) / q) * (w / 2), ((u[1] + v[1]) / q) * (w / 2)];
    };
    for (let i = 0; i + 1 < n; i++) {
      const a = p[i]!, b = p[i + 1]!, s = side(i), t = side(i + 1);
      const q: Pt[] = [[a[0] - s[0], a[1] - s[1]], [b[0] - t[0], b[1] - t[1]], [b[0] + t[0], b[1] + t[1]], [a[0] + s[0], a[1] + s[1]]];
      out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
  }
  return out;
}
