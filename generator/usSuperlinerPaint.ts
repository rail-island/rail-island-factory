// The Amtrak Superliner's letters (usSuperliner.ts): the running number at both ends of both
// sides, "Superliner" in the blue band at the reader's right, the travel mark with the name over
// its three sails to the right of the door, the class in small letters. Sizes read on coach 34515
// and on photo-superliner-diaphragm-2022.jpg.

import type { MeshBuilder } from "./meshBuilder.ts";
import { letters } from "./letters.ts";
import { slAt, slField } from "./usSuperlinerShell.ts";
import type { Pt } from "./sliceLoft.ts";

interface Small { w: number; lines: ReadonlyArray<readonly Pt[]> }
/** The small letters the car carries, over a capital height of 1. */
const SMALL: Record<string, Small> = {
  S: { w: 0.56, lines: [[[0.54, 0.88], [0.36, 1], [0.14, 0.95], [0.03, 0.77], [0.12, 0.6], [0.44, 0.45], [0.53, 0.26], [0.42, 0.06], [0.2, 0], [0, 0.1]]] },
  C: { w: 0.62, lines: [[[0.6, 0.86], [0.4, 1], [0.16, 0.92], [0, 0.66], [0, 0.34], [0.16, 0.08], [0.4, 0], [0.6, 0.12]]] },
  a: { w: 0.44, lines: [[[0.06, 0.62], [0.22, 0.7], [0.4, 0.6], [0.42, 0]], [[0.42, 0.4], [0.12, 0.36], [0, 0.18], [0.12, 0], [0.42, 0.14]]] },
  c: { w: 0.42, lines: [[[0.4, 0.6], [0.22, 0.7], [0, 0.5], [0, 0.2], [0.2, 0], [0.4, 0.08]]] },
  e: { w: 0.46, lines: [[[0, 0.37], [0.44, 0.37], [0.4, 0.6], [0.23, 0.7], [0.05, 0.6], [0, 0.35], [0.06, 0.08], [0.24, 0], [0.42, 0.08]]] },
  g: { w: 0.46, lines: [[[0.44, 0.58], [0.22, 0.7], [0, 0.5], [0, 0.2], [0.2, 0], [0.44, 0.14]], [[0.44, 0.7], [0.44, -0.1], [0.26, -0.27], [0.02, -0.2]]] },
  h: { w: 0.44, lines: [[[0, 0], [0, 1]], [[0, 0.48], [0.22, 0.7], [0.42, 0.55], [0.42, 0]]] },
  i: { w: 0.06, lines: [[[0, 0], [0, 0.68]], [[0, 0.9], [0, 0.98]]] },
  l: { w: 0.06, lines: [[[0, 0], [0, 1]]] },
  n: { w: 0.44, lines: [[[0, 0], [0, 0.68]], [[0, 0.48], [0.22, 0.7], [0.42, 0.55], [0.42, 0]]] },
  o: { w: 0.48, lines: [[[0.23, 0], [0, 0.18], [0, 0.52], [0.23, 0.7], [0.46, 0.52], [0.46, 0.18], [0.23, 0]]] },
  p: { w: 0.46, lines: [[[0, -0.28], [0, 0.68]], [[0, 0.54], [0.22, 0.7], [0.44, 0.52], [0.44, 0.18], [0.22, 0], [0, 0.14]]] },
  r: { w: 0.28, lines: [[[0, 0], [0, 0.68]], [[0, 0.44], [0.12, 0.64], [0.28, 0.68]]] },
  u: { w: 0.44, lines: [[[0, 0.68], [0, 0.15], [0.2, 0], [0.42, 0.18]], [[0.42, 0.68], [0.42, 0]]] },
  " ": { w: 0.2, lines: [] },
};

/** `text` in small letters, `h` the capitals' height, from the reader's left edge `u0`: triangles as the reader sees them. */
function small(text: string, h: number, slant: number, wide: number, bold = 0.075): Pt[] {
  const out: Pt[] = [];
  const t = bold * h;
  let at = 0;
  for (const ch of text) {
    const g = SMALL[ch]!;
    for (const line of g.lines)
      for (let i = 0; i + 1 < line.length; i++) {
        const a: Pt = [(at + line[i]![0]) * h * wide, line[i]![1] * h], b: Pt = [(at + line[i + 1]![0]) * h * wide, line[i + 1]![1] * h];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [du, dv] = [((b[0] - a[0]) / l) * t, ((b[1] - a[1]) / l) * t];
        const e = 0.55;
        const q: Pt[] = [[a[0] - du * e + dv, a[1] - dv * e - du], [b[0] + du * e + dv, b[1] + dv * e - du], [b[0] + du * e - dv, b[1] + dv * e + du], [a[0] - du * e - dv, a[1] - dv * e + du]];
        const r = q.map(([x, y]): Pt => [x + y * slant, y]);
        out.push(r[0]!, r[1]!, r[2]!, r[0]!, r[2]!, r[3]!);
      }
    at += g.w + 0.2;
  }
  return out;
}

/** Triangles as read, laid on side s with their left edge at the reader's u0 and their foot at y. */
function lay(m: MeshBuilder, mat: string, s: number, u0: number, y: number, tris: readonly Pt[], p = 0.006): void {
  m.facets(mat, tris.map(([a, b]) => slAt(s, u0 + s * a, y + b, p)), [0, 0, s]);
}

/** The travel mark's three sails, upper and lower edge from the broad end to the point, in units of its width. */
const SAILS: ReadonlyArray<{ up: readonly Pt[]; low: readonly Pt[] }> = [
  { up: [[0, 0.277], [0.122, 0.325], [0.276, 0.34], [0.42, 0.335], [0.633, 0.308]], low: [[0.122, 0.208], [0.22, 0.25], [0.34, 0.282], [0.46, 0.301], [0.633, 0.306]] },
  { up: [[0.188, 0.169], [0.337, 0.235], [0.52, 0.286], [0.684, 0.308], [0.847, 0.312]], low: [[0.333, 0.1], [0.398, 0.157], [0.52, 0.222], [0.663, 0.28], [0.847, 0.308]] },
  { up: [[0.408, 0.067], [0.52, 0.151], [0.663, 0.245], [0.827, 0.306], [1, 0.343]], low: [[0.592, 0.004], [0.663, 0.106], [0.765, 0.204], [0.867, 0.27], [1, 0.339]] },
];
/** The mark is this wide and a little taller than on the locomotives: 0.90 m by 0.42 m with the name. */
const MARK = 0.9, TALL = 0.97;

/** The letters of side s: `mark` the travel mark's edge at the reader's left (u). */
export function slLetters(m: MeshBuilder, s: number, number: string, mark: number, door: string): void {
  const STYLE = { width: 0.58, weight: 0.135, gap: 0.16 };
  m.scope("numbers", () => {
    // at the reader's right end and left end, over the stripes
    for (const u of [s * 12.0, -s * 12.49]) m.facets("slInk", letters(number, u, 2.995, 0.168, s < 0, STYLE).map(([a, b]) => slAt(s, a, b, 0.006)), [0, 0, s]);
  });
  m.scope("superliner", () => lay(m, "slCream", s, s * 12.07, 2.643, small("Superliner", 0.088, 0.2, 1, 0.105)));
  m.scope("travel mark", () => {
    const tris: Pt[] = [];
    for (const q of SAILS)
      for (let i = 0; i + 1 < q.up.length; i++) tris.push(q.low[i]!, q.low[i + 1]!, q.up[i + 1]!, q.low[i]!, q.up[i + 1]!, q.up[i]!);
    lay(m, "slInk", s, mark, 1.355, tris.map(([a, b]): Pt => [a * MARK, b * MARK * TALL]));
    const u = mark + s * 0.155;
    m.facets("slInk", letters("AMTRAK", u, 1.705, 0.082, s < 0, { width: 1.15, weight: 0.24, gap: 0.3 }).map(([a, b]) => slAt(s, a, b, 0.006)), [0, 0, s]);
  });
  // the class beside the door, at the reader's left
  m.scope("class", () => lay(m, "slInk", s, s > 0 ? 1.17 - door.length * 0.05 : 2.6 + door.length * 0.05, 1.42, small(door, 0.072, 0, 1.05)));
  // the white labels under the upper windows and under the lower ones
  m.scope("labels", () => {
    for (const u of [-9.15, -7.1, -3.04, 1.04, 5.1, 9.17]) slField(m, "slCream", s, u - 0.13, u + 0.13, 3.355, 3.415, 0.005);
  });
}
