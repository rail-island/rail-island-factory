// The mixed-case words CD and CD Cargo letter on the "Brejlovec" -- "Cargo" beside the CD
// mark, "Ceske drahy" beside the emblem -- which letters.ts, a capitals-only face, cannot set.

type Pt = readonly [number, number];
interface Glyph {
  /** The width, in cap heights. */
  w: number;
  lines: ReadonlyArray<ReadonlyArray<Pt>>;
}

/** The x-height, the bowls' corner cut, in cap heights. */
const X = 0.72;
const bowl = (w: number): ReadonlyArray<Pt> => [[0.16, 0], [w - 0.16, 0], [w, 0.17], [w, X - 0.17], [w - 0.16, X], [0.16, X], [0, X - 0.17], [0, 0.17], [0.16, 0]];
const BIG_C: ReadonlyArray<Pt> = [[0.66, 0.16], [0.5, 0], [0.22, 0], [0, 0.24], [0, 0.76], [0.22, 1], [0.5, 1], [0.66, 0.84]];
const SMALL_A: ReadonlyArray<ReadonlyArray<Pt>> = [[[0.04, 0.66], [0.2, X], [0.36, X], [0.5, 0.58], [0.5, 0]], [[0.5, 0.42], [0.16, 0.42], [0, 0.3], [0, 0.12], [0.14, 0], [0.34, 0], [0.5, 0.12]]];
const SMALL_E: ReadonlyArray<Pt> = [[0, 0.38], [0.54, 0.38], [0.54, 0.56], [0.38, X], [0.16, X], [0, 0.55], [0, 0.17], [0.16, 0], [0.4, 0], [0.52, 0.1]];

const GLYPHS: Record<string, Glyph> = {
  C: { w: 0.66, lines: [BIG_C] },
  "\u010C": { w: 0.66, lines: [BIG_C, [[0.18, 1.34], [0.36, 1.17], [0.54, 1.34]]] },
  a: { w: 0.5, lines: SMALL_A },
  "\u00E1": { w: 0.5, lines: [...SMALL_A, [[0.22, 0.88], [0.4, 1.08]]] },
  d: { w: 0.54, lines: [bowl(0.54), [[0.54, 0], [0.54, 1]]] },
  e: { w: 0.54, lines: [SMALL_E] },
  "\u00E9": { w: 0.54, lines: [SMALL_E, [[0.22, 0.88], [0.4, 1.08]]] },
  g: { w: 0.54, lines: [bowl(0.54), [[0.54, X], [0.54, -0.12], [0.4, -0.27], [0.1, -0.27]]] },
  h: { w: 0.52, lines: [[[0, 0], [0, 1]], [[0, 0.54], [0.17, X], [0.38, X], [0.52, 0.56], [0.52, 0]]] },
  k: { w: 0.5, lines: [[[0, 0], [0, 1]], [[0.48, X], [0, 0.3]], [[0.16, 0.43], [0.5, 0]]] },
  o: { w: 0.56, lines: [bowl(0.56)] },
  r: { w: 0.34, lines: [[[0, 0], [0, X]], [[0, 0.5], [0.16, X], [0.34, X]]] },
  s: { w: 0.46, lines: [[[0.44, 0.6], [0.32, X], [0.12, X], [0, 0.6], [0, 0.48], [0.12, 0.38], [0.34, 0.34], [0.46, 0.24], [0.46, 0.12], [0.34, 0], [0.12, 0], [0, 0.12]]] },
  y: { w: 0.52, lines: [[[0, X], [0.26, 0]], [[0.52, X], [0.18, -0.27], [0.02, -0.27]]] },
  " ": { w: 0.24, lines: [] },
};

const glyphOf = (ch: string): Glyph => {
  const g = GLYPHS[ch];
  if (!g) throw new Error(`no glyph for ${ch}`);
  return g;
};

/** The width of `text` with capitals `h` high, `weight` the strokes' and `gap` the space between letters over it. */
export function mixedWidth(text: string, h: number, weight = 0.16, gap = 0.17): number {
  let w = 0;
  for (const ch of [...text]) w += glyphOf(ch).w + weight + gap;
  return (w - gap) * h;
}

/** Triangles (u, v) of `text` from u0, its baseline at v0, reading toward -u when `flipU`. */
export function mixedText(text: string, u0: number, v0: number, h: number, flipU: boolean, weight = 0.16, gap = 0.17): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const r = weight / 2;
  let x = r;
  const put = (u: number, v: number) => {
    out.push([flipU ? u0 - u * h : u0 + u * h, v0 + (v + r * 0.5) * h]);
  };
  for (const ch of [...text]) {
    const g = glyphOf(ch);
    for (const line of g.lines)
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1]!, b = line[i]!;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
        // each stroke runs on a little at its joints, so that corners close
        const e = r * 0.42;
        const e0 = i > 1 ? e : 0, e1 = i + 1 < line.length ? e : 0;
        const ax = x + a[0] - dx * e0, ay = a[1] - dy * e0, bx = x + b[0] + dx * e1, by = b[1] + dy * e1;
        put(ax - dy * r, ay + dx * r); put(ax + dy * r, ay - dx * r); put(bx + dy * r, by - dx * r);
        put(ax - dy * r, ay + dx * r); put(bx + dy * r, by - dx * r); put(bx - dy * r, by + dx * r);
      }
    x += g.w + weight + gap;
  }
  return out;
}
