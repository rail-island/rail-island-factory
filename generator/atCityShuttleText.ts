// The lettering of the OBB double-deck push-pull cars (atCityShuttleNose.ts, atCityShuttleCar.ts): the
// OBB mark with the accent over its O, the CityShuttle and cityjet names, the WIESEL's black lettering
// and its picture, traced on the photographs named in assets/obb-cityshuttle-dd/SOURCES.md. Triangles
// [u, v], u to the reader's right.

import type { Pt } from "./sliceLoft.ts";
import { strokeText } from "./strokeFont.ts";
import { line } from "./atWestbahnKissPaint.ts";

/** The OBB mark, h tall and 3 h wide: the O a ring open at the top right, where its accent cuts in; two Bs. */
export function obbLogo(h: number): Pt[] {
  const out: Pt[] = [], w = 0.19 * h, r = 0.42 * h, arc: Pt[] = [];
  // from two o'clock round by the foot to noon
  for (let k = 0; k <= 13; k++) { const a = ((34 - (k * 316) / 13) * Math.PI) / 180; arc.push([0.52 * h + r * Math.cos(a), 0.5 * h + (r - 0.015 * h) * Math.sin(a)]); }
  for (const t of line(arc, w)) out.push(...t);
  out.push([0.5 * h, 0.62 * h], [0.7 * h, 0.62 * h], [0.99 * h, 0.98 * h], [0.5 * h, 0.62 * h], [0.99 * h, 0.98 * h], [0.76 * h, 0.98 * h]);
  for (const x of [1.22, 2.2]) {
    const p = (u: number, v: number): Pt => [(x + u * 0.8) * h, v * h];
    const strokes: Pt[][] = [[p(0.12, 0), p(0.12, 1)], [p(0.12, 0.9), p(0.72, 0.9), p(0.86, 0.78), p(0.82, 0.6), p(0.7, 0.53), p(0.12, 0.53)], [p(0.7, 0.53), p(0.86, 0.42), p(0.88, 0.22), p(0.74, 0.1), p(0.12, 0.1)]];
    for (const st of strokes) for (const t of line(st, w)) out.push(...t);
  }
  return out;
}

/** The letters' widths over the wide ones' cell; the narrow ones stand closer. */
const NARROW: Record<string, number> = { i: 0.42, t: 0.66, l: 0.46, j: 0.55, I: 0.5 };
const advance = (ch: string): number => NARROW[ch] ?? 1;
/** A word in proportional spacing from u = 0: the ascenders h tall, a wide letter w wide, leaning forward by `lean`. */
export function word(text: string, h: number, w: number, gap: number, stroke: number, lean: number): Pt[] {
  const out: Pt[] = [];
  let u = 0;
  for (const ch of text) {
    const a = advance(ch);
    if (ch === "i") {
      // heavy strokes would close the font's gap under the dot
      const c = u + (a * w) / 2, foot = -stroke / 2;
      for (const t of [...line([[c, foot], [c, 0.6 * h]], stroke), ...line([[c, 0.76 * h], [c, 0.94 * h + stroke / 2]], stroke)]) for (const [x, y] of t) out.push([x + y * lean, y]);
    } else for (const [x, y] of strokeText(ch, u - ((1 - a) * w) / 2, 0, h, w, gap, false, stroke)) out.push([x + y * lean, y]);
    u += a * w + gap;
  }
  return out;
}
export const wordLength = (text: string, w: number, gap: number): number => [...text].reduce((n, ch) => n + advance(ch) * w + gap, -gap);

/** CityShuttle, 2.52 m long: City, then Shuttle a step lower, in heavy condensed letters; v from the foot of Shuttle. */
export function cityShuttleName(): Pt[] {
  const a = word("City", 0.41, 0.3, 0.005, 0.078, 0.1), b = word("Shuttle", 0.4, 0.27, 0.005, 0.074, 0.1), at = wordLength("City", 0.3, 0.005) + 0.01;
  return [...a.map(([u, v]): Pt => [u, v + 0.1]), ...b.map(([u, v]): Pt => [u + at, v])];
}

// ---------------------------------------------------------------------------
// the weasel on the coach at Moedling, [metres ahead of the car's middle, height]

const fan = (c: Pt, ring: readonly Pt[]): Pt[][] => ring.map((p, i): Pt[] => [c, p, ring[(i + 1) % ring.length]!]);
/** The dark ground: round at the head, torn at the tail. */
const GROUND: readonly Pt[] = [
  [1.97, 2.76], [2.08, 2.835], [2.62, 2.95], [3.1, 3.025], [3.78, 3.08], [4.04, 3.085], [4.27, 3.03], [4.4, 2.91], [4.457, 2.62], [4.405, 2.32], [4.256, 2.05], [4.18, 2.005], [4.11, 2.085], [3.685, 2.115], [2.75, 2.08],
  [2.51, 2.17], [2.47, 2.283], [2.69, 2.44], [2.55, 2.49], [2.49, 2.617], [2.41, 2.69], [2.19, 2.755],
];
/** The body from the hip along the back to the nose, over the belly and the throat's line below. */
const BACK: readonly Pt[] = [[2.924, 2.405], [3.02, 2.587], [3.153, 2.72], [3.357, 2.765], [3.727, 2.723], [3.841, 2.757], [3.918, 2.886], [4.012, 2.991], [4.141, 3.004], [4.287, 2.949], [4.338, 2.878]];
const BELLY: readonly Pt[] = [[3.104, 2.271], [3.22, 2.368], [3.248, 2.512], [3.468, 2.523], [3.772, 2.437], [3.901, 2.484], [3.929, 2.602], [4.052, 2.801], [4.179, 2.846], [4.292, 2.832], [4.338, 2.866]];
const ribbon = (a: readonly Pt[], b: readonly Pt[]): Pt[][] => a.slice(1).flatMap((p, i): Pt[][] => [[a[i]!, p, b[i + 1]!], [a[i]!, b[i + 1]!, b[i]!]]);
/** The picture's fields, the first on top. */
export const WEASEL: ReadonlyArray<{ mat: string; parts: Pt[][] }> = [
  { mat: "white", parts: [[[4.172, 2.918], [4.2, 2.918], [4.214, 2.94], [4.2, 2.962], [4.172, 2.962], [4.158, 2.94]], [[4.05, 2.92], [4.08, 2.915], [4.07, 2.95], [4.09, 2.985], [4.06, 2.98], [4.04, 2.95]]] },
  { mat: "white", parts: [
    ...ribbon([[3.238, 2.512], [3.35, 2.529], [3.536, 2.515], [3.738, 2.456], [3.893, 2.347]], [[3.253, 2.404], [3.337, 2.435], [3.505, 2.451], [3.74, 2.414], [3.891, 2.33]]),
    ...ribbon([[3.932, 2.531], [3.943, 2.661], [4.051, 2.825], [4.194, 2.871], [4.281, 2.851]], [[3.971, 2.521], [4.041, 2.648], [4.133, 2.783], [4.196, 2.822], [4.282, 2.837]]),
  ] },
  { mat: "weasel", parts: [
    ...ribbon(BACK, BELLY),
    ...ribbon([[2.931, 2.405], [3.248, 2.5]], [[2.929, 2.295], [3.19, 2.271]]), ...ribbon([[2.929, 2.295], [3.19, 2.271], [3.312, 2.211]], [[3.038, 2.203], [3.15, 2.2], [3.3, 2.2]]),
    ...ribbon([[2.671, 2.16], [2.708, 2.295], [2.855, 2.381], [2.935, 2.405]], [[2.707, 2.153], [2.783, 2.271], [2.899, 2.339], [2.954, 2.368]]),
    ...ribbon([[3.772, 2.437], [3.934, 2.484]], [[3.891, 2.319], [3.971, 2.354]]), ...ribbon([[3.971, 2.354], [4.167, 2.295]], [[3.891, 2.319], [4.185, 2.237]]),
  ] },
  { mat: "ink", parts: fan([3.467, 2.559], GROUND) },
];
/** WIESEL in brush capitals, 1.4 m long and 0.3 m tall. */
export const wieselName = (): Pt[] => word("WIESEL", 0.3, 0.225, 0.02, 0.062, 0.14);
