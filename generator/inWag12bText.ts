// "Bharatiya Rail" in Devanagari as the WAG-12Bs carry it (inWag12b.ts): the
// strokes' centre lines traced on the photograph of 60227 (assets/ir-wag12b/),
// in its enlarged pixels: x to the right, y down, the headline at y 228 and the
// letters' feet at 557, the strokes 56 thick. Beside it the bold Latin capitals
// and digits of the class, the numbers and "INDIAN RAILWAYS", with mitred bends.

type Pt = readonly [number, number];

const HEAD = 228, FOOT = 557, LEFT = 45, RIGHT = 2445, STROKE = 56;
/** A letter's upright from the headline to the foot. */
const STEMS: readonly number[] = [327, 482, 1068, 1215, 1550, 2360];
const HEADLINES: ReadonlyArray<ReadonlyArray<Pt>> = [[[240, HEAD], [1632, HEAD]], [[1790, HEAD], [RIGHT, HEAD]]];
const CURVES: ReadonlyArray<ReadonlyArray<Pt>> = [
  // bha: the hook open to the headline, its bar and its foot
  [[125, 318], [90, 305], [73, 270], [87, 238], [124, 226], [160, 240], [175, 280], [175, 410]],
  [[110, 390], [188, 458]],
  [[160, 408], [327, 408]],
  // ra
  [[738, HEAD], [740, 310], [715, 355], [655, 374]],
  [[592, 318], [758, 550]],
  // ta
  [[1068, 330], [930, 330], [870, 350], [848, 400], [865, 455], [905, 510], [948, 542]],
  // the long i's loop over the headline
  [[1215, HEAD], [1195, 150], [1150, 95], [1085, 76], [1030, 95], [1008, 140], [1020, 185], [1052, HEAD]],
  // ya
  [[1395, HEAD], [1422, 290], [1408, 338], [1338, 368], [1352, 420], [1390, 462], [1445, 472], [1550, 425]],
  // ra with the e sign
  [[1825, 45], [1985, HEAD]],
  [[1985, HEAD], [1987, 310], [1965, 355], [1905, 374]],
  [[1835, 312], [2002, 546]],
  // la
  [[2212, 532], [2145, 490], [2102, 430], [2105, 360], [2145, 325], [2195, 325], [2232, 360], [2243, 420]],
  [[2240, 418], [2282, 355], [2360, 322]],
];

/** A stroke `t` thick along a line, its bends mitred, as quads; a line that ends where it starts is closed. */
function ribbon(line: ReadonlyArray<Pt>, t: number): Array<Array<[number, number]>> {
  const last = line.length - 1;
  const closed = last > 2 && Math.hypot(line[0]![0] - line[last]![0], line[0]![1] - line[last]![1]) < 1e-9;
  const edge: Array<[[number, number], [number, number]]> = line.map((p, i) => {
    const a = line[i > 0 ? i - 1 : closed ? last - 1 : 0]!, b = line[i < last ? i + 1 : closed ? 1 : last]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const d1: Pt = i === 0 && !closed ? [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb] : [(p[0] - a[0]) / la, (p[1] - a[1]) / la];
    const d2: Pt = i === last && !closed ? d1 : [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const mx = d1[0] + d2[0], my = d1[1] + d2[1], ml = Math.hypot(mx, my) || 1;
    const nx = -my / ml, ny = mx / ml;
    const k = t / 2 / Math.max(0.6, nx * -d1[1] + ny * d1[0]);
    return [[p[0] + nx * k, p[1] + ny * k], [p[0] - nx * k, p[1] - ny * k]];
  });
  const out: Array<Array<[number, number]>> = [];
  for (let i = 1; i < edge.length; i++) out.push([edge[i - 1]![0], edge[i - 1]![1], edge[i]![1], edge[i]![0]]);
  return out;
}

/** The two words as quads in (u, v), read toward +u: centred on u, their headline at v, `h` from it to the feet. */
export function bharatiyaRail(u: number, v: number, h: number): Array<Array<[number, number]>> {
  const k = h / (FOOT - HEAD), mid = (LEFT + RIGHT) / 2;
  const lines: Array<ReadonlyArray<Pt>> = [...HEADLINES, ...STEMS.map((x): Pt[] => [[x, HEAD], [x, FOOT]]), ...CURVES];
  return lines.flatMap((line) => ribbon(line, STROKE)).map((q) => q.map(([x, y]): [number, number] => [u + (x - mid) * k, v - (y - HEAD) * k]));
}

interface Glyph { w: number; lines: ReadonlyArray<ReadonlyArray<Pt>> }

const ZERO: ReadonlyArray<Pt> = [[0.5, 0], [0.18, 0.09], [0, 0.32], [0, 0.68], [0.18, 0.91], [0.5, 1], [0.82, 0.91], [1, 0.68], [1, 0.32], [0.82, 0.09], [0.5, 0]];
/** Centre lines in a unit box, v up; `w` the letter's width over its height. */
const GLYPHS: Record<string, Glyph> = {
  A: { w: 0.7, lines: [[[0, 0], [0.5, 1], [1, 0]], [[0.25, 0.3], [0.75, 0.3]]] },
  B: { w: 0.6, lines: [[[0, 0.52], [0.65, 0.52], [0.92, 0.64], [0.92, 0.88], [0.65, 1], [0, 1], [0, 0], [0.7, 0], [1, 0.14], [1, 0.38], [0.65, 0.52]]] },
  D: { w: 0.62, lines: [[[0, 0], [0, 1], [0.55, 1], [0.88, 0.84], [1, 0.5], [0.88, 0.16], [0.55, 0], [0, 0]]] },
  E: { w: 0.54, lines: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.9, 0.52]]] },
  G: { w: 0.7, lines: [[[0.95, 0.78], [0.78, 0.94], [0.5, 1], [0.18, 0.88], [0, 0.5], [0.18, 0.12], [0.5, 0], [0.8, 0.05], [1, 0.18], [1, 0.45], [0.55, 0.45]]] },
  I: { w: 0.02, lines: [[[0.5, 0], [0.5, 1]]] },
  L: { w: 0.5, lines: [[[0, 1], [0, 0], [1, 0]]] },
  N: { w: 0.6, lines: [[[0, 0], [0, 1]], [[0.07, 0.93], [0.93, 0.07]], [[1, 0], [1, 1]]] },
  R: { w: 0.62, lines: [[[0, 0], [0, 1], [0.7, 1], [0.95, 0.88], [0.95, 0.6], [0.7, 0.47], [0, 0.47]], [[0.6, 0.47], [1, 0]]] },
  S: { w: 0.6, lines: [[[0.96, 0.78], [0.8, 0.95], [0.5, 1], [0.18, 0.94], [0.04, 0.76], [0.2, 0.59], [0.78, 0.43], [0.98, 0.25], [0.82, 0.06], [0.5, 0], [0.16, 0.05], [0, 0.24]]] },
  W: { w: 0.98, lines: [[[0, 1], [0.24, 0]], [[0.26, 0], [0.49, 1]], [[0.51, 1], [0.74, 0]], [[0.76, 0], [1, 1]]] },
  Y: { w: 0.66, lines: [[[0, 1], [0.5, 0.42]], [[1, 1], [0.5, 0.42]], [[0.5, 0.47], [0.5, 0]]] },
  "0": { w: 0.46, lines: [ZERO] },
  "1": { w: 0.26, lines: [[[0, 0.76], [0.6, 0.84], [1, 1], [1, 0]]] },
  "2": { w: 0.46, lines: [[[0.02, 0.74], [0.18, 0.94], [0.5, 1], [0.84, 0.92], [0.98, 0.72], [0.8, 0.48], [0.08, 0], [1, 0]]] },
  "5": { w: 0.46, lines: [[[0.94, 1], [0.18, 1], [0.06, 0.48], [0.5, 0.6], [0.86, 0.52], [1, 0.3], [0.84, 0.07], [0.48, 0], [0.16, 0.06], [0, 0.22]]] },
  "6": { w: 0.46, lines: [[[0.94, 0.82], [0.78, 0.96], [0.5, 1], [0.16, 0.88], [0, 0.55], [0, 0.3], [0.16, 0.07], [0.5, 0], [0.84, 0.07], [1, 0.3], [0.84, 0.53], [0.5, 0.6], [0.16, 0.52], [0, 0.32]]] },
  ".": { w: 0.02, lines: [[[0.5, -0.02], [0.5, 0.1]]] },
  " ": { w: 0.2, lines: [] },
};

/** b, moved on along a -> b by d. */
function longer(a: Pt, b: Pt, d: number): [number, number] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [b[0] + ((b[0] - a[0]) / l) * d, b[1] + ((b[1] - a[1]) / l) * d];
}

/** `text` as quads in (u, v), centred on u, its feet at v, `h` high and stretched to `width`, the strokes `t` thick; `flip` reads it toward -u. */
export function boldText(text: string, u: number, v: number, h: number, width: number, t: number, flip: boolean): Array<Array<[number, number]>> {
  const glyphs = [...text].map((ch) => {
    const g = GLYPHS[ch];
    if (!g) throw new Error(`no glyph for ${ch}`);
    return g;
  });
  // the gap between two letters' strokes is 0.14 of the height
  const ink = glyphs.reduce((a, g) => a + g.w, 0), step = t + 0.14 * h;
  const k = (width - t - step * (glyphs.length - 1)) / ink;
  const out: Array<Array<[number, number]>> = [];
  let c = -width / 2 + t / 2;
  for (const g of glyphs) {
    const at = c;
    for (const line of g.lines) {
      const p = line.map(([x, y]): [number, number] => [u + (flip ? -1 : 1) * (at + x * g.w * k), v + t / 2 + y * (h - t)]);
      const e = p.length - 1;
      if (Math.hypot(p[0]![0] - p[e]![0], p[0]![1] - p[e]![1]) > 1e-9) {
        const a = longer(p[1]!, p[0]!, t / 2), b = longer(p[e - 1]!, p[e]!, t / 2);
        p[0] = a;
        p[e] = b;
      }
      // feet and heads cut level
      out.push(...ribbon(p, t).map((q) => q.map(([x, y]): [number, number] => [x, Math.min(v + h, Math.max(v, y))])));
    }
    c += g.w * k + step;
  }
  return out;
}
