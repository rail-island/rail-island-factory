// The nose of the TEMU1000 "Taroko" end car (TED), assets/tra-temu1000/SOURCES.md: measured with
// cameras fitted to ten photographs. d metres behind the tip (the coupler cover's bulge at 1.06 m),
// heights above the rail, z across.
//
// One grid makes the skin. At every height a plan curve, a superellipse, runs from the middle round
// to the coach's side: full and round at the coupler's cover, nearly flat with tight corners at the
// windscreen. The black mask, the lamps, the cover's seam and the orange stripe are laid on it.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { box, cells, disc, lay, put, threes, type At, type Tri } from "./traTemu2000Skin.ts";
import { between, BODY, fan, HALF, JOIN, smooth, strip } from "./traTemu1000Skin.ts";

/** The middle line's d by height: under the tip the cover turns back to its foot, over it the bonnet, the raked glass and the dome. */
const MIDDLE: Pt[] = [
  [0.36, 0.5], [0.385, 0.36], [0.43, 0.25], [0.5, 0.165], [0.6, 0.095], [0.72, 0.045], [0.88, 0.012], [1.06, 0], [1.2, 0.02], [1.33, 0.07], [1.45, 0.155], [1.55, 0.25],
  [1.64, 0.355], [1.8, 0.525], [2.0, 0.74], [2.1, 0.88], [2.2, 1.075], [2.285, 1.21], [3.14, 2.09], [3.25, 2.18], [3.35, 2.26], [3.42, 2.35], [3.47, 2.47], [3.505, 2.68], [3.525, 2.95], [BODY.C, JOIN],
];
/** The plan curve's depth from the middle to the side, and its power. */
const DEPTH: Pt[] = [[0.36, 1.35], [0.92, 1.65], [1.25, 1.62], [1.52, 1.5], [1.85, 1.33], [2.13, 1.17], [2.24, 1.1], [3.0, 0.85], [3.25, 0.8], [3.42, 0.6], [BODY.C, 0.05]];
const POWER: Pt[] = [[0.36, 2.6], [0.92, 2.6], [1.25, 2.3], [1.52, 2.5], [1.85, 2.9], [2.0, 4], [2.13, 5.8], [2.24, 8], [3.1, 7.5], [3.25, 6], [BODY.C, 3]];
/** Where the skirt's crease runs, and the nose's half width: the skirt tucked in under the crease, then the coach's. */
const CREASE = 0.93, FOOT = 0.36;
const SIDE: Pt[] = [[FOOT, 0.905], [CREASE, 1.225], ...HALF];
/** The skirt's raked rear edge, d by height. */
const RAKE: Pt[] = [[FOOT, 2.48], [CREASE, 3.045], [BODY.B, 3.1]];

/** The skin's d at half width z and height y. */
function surface(z: number, y: number): number {
  const r = Math.min(1, z / Math.max(1e-6, edgeAt(SIDE, y)));
  return Math.min(JOIN, edgeAt(MIDDLE, y) + edgeAt(DEPTH, y) * (1 - Math.sqrt(Math.max(0, 1 - r ** edgeAt(POWER, y)))));
}
const COLUMNS = 15;
/** The columns: closer where the plan curve turns. */
const share = (c: number, y: number): number => (c === COLUMNS - 1 ? 1 : Math.sin((c / (COLUMNS - 1)) * (Math.PI / 2)) ** (2 / Math.min(4.5, edgeAt(POWER, y))));
const LEVELS: readonly number[] = [FOOT, 0.385, 0.43, 0.5, 0.6, 0.76, CREASE, BODY.B, 1.08, 1.2, 1.33, 1.45, 1.55, BODY.Y, 1.72, 1.85, 2.0, 2.12, 2.24, 2.55, 2.85, BODY.S, 3.2, ...HALF.slice(5).map((h) => h[0])];
const LOW = 7;
const FRONT: Vec3[][] = Array.from({ length: COLUMNS }, (_, c) => LEVELS.map((y): Vec3 => { const z = edgeAt(SIDE, y) * share(c, y); return [surface(z, y), y, z]; }));
const LAST = FRONT[COLUMNS - 1]!;
const RAKED: Vec3[] = LAST.map((p): Vec3 => [Math.max(p[0], p[1] <= BODY.B + 1e-6 ? edgeAt(RAKE, p[1]) : Math.min(JOIN, 3.1)), p[1], p[2]]);
const REAR: Vec3[] = LAST.map((p): Vec3 => [JOIN, p[1], p[2]]);
const SKIN: readonly Tri[] = cells([...FRONT, RAKED, REAR], (i, j) => (j < LOW && i >= COLUMNS ? "" : "white"));
/** Only what is seen from ahead, and only what is seen from the side. */
const AHEAD = SKIN.filter((t) => t.n[0] < -0.02);
const BESIDE = SKIN.filter((t) => t.n[2] > 0.12);

const other = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [-z, y]);
const mirrored = (half: readonly Pt[]): Pt[] => [...half, ...half.slice().reverse().filter((p) => p[0] > 1e-6).map(([z, y]): Pt => [-z, y])];
/** A polygon drawn in toward its middle by a distance (its corners pulled in by the same share of both half sizes). */
function inset(p: readonly Pt[], by: number): Pt[] {
  const us = p.map((q) => q[0]), vs = p.map((q) => q[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2], [ku, kv] = [1 - (2 * by) / (u1 - u0), 1 - (2 * by) / (v1 - v0)];
  return p.map((q): Pt => [u + (q[0] - u) * ku, v + (q[1] - v) * kv]);
}

/** The black mask round the windscreen, the dome over its line, the glass, [z, y]. */
const MASK = mirrored([[0, 2.198], [0.6, 2.207], [1.13, 2.23], [1.17, 2.243], [1.187, 2.28], [1.187, 3.14], [1.182, 3.24], [1.15, 3.325], [1.06, 3.385], [0.86, 3.427], [0.45, 3.458], [0, 3.468]]);
const DOME = mirrored([[0, 3.282], [0.33, 3.272], [0.75, 3.233], [1.183, 3.14], [1.176, 3.238], [1.145, 3.318], [1.055, 3.377], [0.855, 3.419], [0.45, 3.45], [0, 3.46]]);
const PANE = mirrored([[0, 2.318], [0.6, 2.326], [1.05, 2.345], [1.085, 2.375], [1.092, 3.02], [1.06, 3.05], [0.5, 3.105], [0, 3.118]]);
const LAMP: Pt[] = [[0.523, 1.857], [0.557, 1.82], [0.644, 1.79], [0.743, 1.786], [0.85, 1.81], [0.96, 1.89], [1.04, 2.0], [1.088, 2.12], [1.062, 2.158], [0.785, 2.163], [0.73, 2.14], [0.585, 1.95]];
const BADGE = mirrored([[0, 1.905], [0.19, 1.905], [0.222, 1.932], [0.252, 2.065], [0.225, 2.105], [0, 2.105]]);
/** The coupler cover's outline from the middle of its head round to the middle of its foot. */
const COVER = smooth([[0, 1.64], [0.3, 1.634], [0.6, 1.6], [0.79, 1.545], [0.888, 1.468], [0.945, 1.35], [0.965, 1.2], [0.955, 1.03], [0.928, 0.88], [0.875, 0.72], [0.8, 0.575], [0.715, 0.47], [0.6, 0.41], [0.45, 0.388], [0, 0.384]], 2);
/** The orange stripe across the cover, [z, y] of its lower and upper edge, and up the side behind it, [d, y]. */
const EDGE = 0.963, FRONT_LOW: Pt[] = [[0, 0.99], [0.3, 0.998], [0.6, 1.03], [0.8, 1.072], [EDGE, 1.124]], FRONT_HIGH: Pt[] = [[0, 1.125], [0.3, 1.132], [0.6, 1.162], [0.8, 1.202], [EDGE, 1.252]];
const SIDE_LOW = smooth([[surface(EDGE, 1.124), 1.124], [0.7, 1.205], [1.0, 1.315], [1.36, 1.455], [1.8, 1.6], [2.07, 1.65], [2.4, 1.682], [2.8, 1.7], [JOIN, 1.71]], 2);
const SIDE_HIGH = smooth([[surface(EDGE, 1.252), 1.252], [0.7, 1.36], [1.0, 1.495], [1.36, 1.648], [1.8, 1.8], [2.07, 1.865], [2.4, 1.915], [2.8, 1.938], [JOIN, 1.95]], 2);

/** The railway's three letters: the T's bar runs over the R. */
const TRA: ReadonlyArray<readonly Pt[]> = [
  [[-0.165, 0.052], [0.005, 0.052], [0.012, 0.07], [-0.158, 0.07]], [[-0.128, -0.065], [-0.108, -0.065], [-0.082, 0.052], [-0.102, 0.052]],
  [[-0.052, -0.065], [-0.032, -0.065], [-0.012, 0.03], [-0.032, 0.03]], [[-0.012, 0.012], [0.034, 0.012], [0.034, 0.03], [-0.012, 0.03]], [[0.034, -0.012], [0.052, -0.012], [0.056, 0.03], [0.034, 0.03]], [[-0.02, -0.024], [0.046, -0.024], [0.05, -0.012], [-0.018, -0.012]], [[0.005, -0.024], [0.025, -0.024], [0.056, -0.065], [0.034, -0.065]],
  [[0.068, -0.065], [0.088, -0.065], [0.133, 0.045], [0.124, 0.07]], [[0.124, 0.07], [0.133, 0.045], [0.152, -0.065], [0.172, -0.065], [0.142, 0.07]], [[0.102, -0.03], [0.146, -0.03], [0.143, -0.014], [0.109, -0.014]],
];

function frontPaint(m: MeshBuilder, X: At, e: number, number: string): void {
  // the viewer's left is the +Z side of a car facing +X
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, AHEAD, e, mat, polys, proud, true);
  const both = (p: readonly Pt[]): Pt[][] => [p.map((q) => q), other(p)];
  m.scope("stripe", () => { const p = between(FRONT_LOW, FRONT_HIGH); front("orange", [...p, ...p.map(other)], 0.003); });
  m.scope("coupler cover", () => {
    for (const p of [COVER, other(COVER)]) front("seam", strip(p, 0.013), 0.006);
    front("seamPale", strip([[0, 1.632], [0, 1.2], [0, 0.62], [0.025, 0.545], [0.105, 0.5], [0.13, 0.465], [0.13, 0.392]], 0.008), 0.0055);
  });
  m.scope("windscreen", () => {
    front("gasket", [MASK], 0.003);
    front("dome", [DOME], 0.006);
    front("screenGlass", [PANE], 0.006);
    // the shade under the headlamps' hood
    front("gasket", [[[-0.22, 2.95], [0.22, 2.95], [0.29, 3.16], [-0.29, 3.16]]], 0.0085);
    front("white", [[[1.045, 2.94], [0.51, 2.94], [0.505, 3.018], [1.03, 3.018]]], 0.009);
    front("numberRed", threes(strokeText(number, 0, 0, 0.05, 0.048, 0.022, false, 0.0095).map(([u, v]): Pt => [1.018 - u - v * 0.2, 2.954 + v])), 0.0125);
  });
  m.scope("badge", () => {
    front("ink", BADGE.map((p, i): Pt[] => { const q = inset(BADGE, 0.011), n = (i + 1) % BADGE.length; return [p, BADGE[n]!, q[n]!, q[i]!]; }), 0.004);
    front("ink", TRA.map((p) => p.map(([u, v]): Pt => [-u, 2.005 + v])), 0.004);
  });
  m.scope("lamps", () => {
    front("lampRim", both(LAMP), 0.004);
    front("lampGlass", both(inset(LAMP, 0.02)), 0.008);
    for (const k of [1, -1]) {
      front("lampRing", [disc(k * 0.915, 2.035, 0.085, 0.085, 14)], 0.0105);
      front("lampHead", [disc(k * 0.915, 2.035, 0.055, 0.055, 12)], 0.013);
      front("lampRed", [disc(k * 0.77, 1.9, 0.052, 0.052, 12), disc(k * 0.64, 1.87, 0.03, 0.03, 8)], 0.0105);
    }
    // the bright louvres across the glass, each as wide as the lamp at its height
    const inner: Pt[] = [[1.82, 0.585], [1.857, 0.55], [1.95, 0.61], [2.14, 0.765]], outer: Pt[] = [[1.81, 0.82], [1.89, 0.93], [2.0, 1.01], [2.12, 1.055]];
    for (let i = 0; i < 6; i++) { const y = 1.85 + i * 0.05; front("louvre", both(box(edgeAt(inner, y), edgeAt(outer, y), y - 0.004, y + 0.004)), 0.016); }
  });
  const on = (lat: number, y: number, off: number): Vec3 => [X(surface(Math.abs(lat), y) - off * 0.7), y + off * 0.7, -e * lat];
  m.scope("wipers", () => {
    // [across from the viewer's left, height], standing off the glass
    const rod = (a: Pt, b: Pt, off: number, r: number): void => {
      const n = 3;
      for (let i = 0; i < n; i++) m.rod("wiper", on(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, off), on(a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n, off), r, 4);
    };
    // the pivot, the arm's end, the blade's two ends
    const pair: ReadonlyArray<ReadonlyArray<number>> = [[-0.605, -1.07, 2.68, -1.075, 2.88, -0.99, 2.42], [0.55, 1.03, 2.66, 1.075, 2.72, 0.66, 2.4]];
    for (const w of pair) {
      const p = w[0]!;
      rod([p, 2.285], [w[1]!, w[2]!], 0.045, 0.014);
      rod([w[3]!, w[4]!], [w[5]!, w[6]!], 0.028, 0.01);
      m.rod("wiper", on(p, 2.285, -0.01), on(p, 2.285, 0.055), 0.026, 6);
    }
    m.rod("wiper", on(0, 2.285, -0.01), on(0, 2.285, 0.03), 0.02, 6);
  });
  m.scope("headlamp hood", () => {
    // a rounded box standing off the mask's dome, its two round lamps side by side
    const ring = (hw: number, y0: number, y1: number, r: number): Ring => [[-hw + r, y0], [hw - r, y0], [hw, y0 + r], [hw - 0.01, y1 - r], [hw - r * 1.2, y1], [-hw + r * 1.2, y1], [-hw + 0.01, y1 - r], [-hw, y0 + r]];
    const a = ring(0.3, 3.15, 3.475, 0.06), b = ring(0.27, 3.2, 3.5, 0.06), x0 = X(2.09), x1 = X(2.62), xf = x0 + e * 0.004;
    if (x1 < x0) m.sweep("hood", "x", b, x1, a, x0); else m.sweep("hood", "x", a, x0, b, x1);
    const face = (mat: string, z: number, r: number, n: number, off: number): void => m.facets(mat, fan(disc(z, 3.325, r, r, n)).map((p): Vec3 => [xf + e * off, p[1], p[0]]), [e, 0, 0]);
    for (const z of [-0.12, 0.12]) { face("lampRing", z, 0.082, 14, 0); face("lampHead", z, 0.062, 12, 0.003); }
  });
}

/** The cab's side window, [d, y], and its glass. */
const CAB_WINDOW: Pt[] = [[1.9, 2.284], [3.12, 2.284], [3.15, 2.315], [3.15, 2.79], [3.12, 2.823], [2.7, 2.823], [2.55, 2.79], [2.4, 2.715], [2.2, 2.56], [1.99, 2.37], [1.885, 2.3]];
const CAB_PANE: Pt[] = [[1.98, 2.315], [3.1, 2.315], [3.12, 2.335], [3.12, 2.775], [3.1, 2.795], [2.71, 2.795], [2.565, 2.762], [2.42, 2.692], [2.22, 2.537], [2.03, 2.36]];

function sidePaint(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, BESIDE, s, mat, polys, proud, false);
    m.scope("stripe", () => on("orange", between(SIDE_LOW, SIDE_HIGH), 0.003));
    m.scope("cab window", () => { on("gasket", [CAB_WINDOW], 0.005); on("cabGlass", [CAB_PANE], 0.009); });
    m.scope("skirt", () => on("seam", [...strip([[surface(0.93, CREASE), 0.925], [1.0, 0.925], [1.69, 0.93]], 0.012), ...strip([[1.66, 0.92], [1.59, 0.65], [1.52, 0.365]], 0.011)], 0.004));
    m.scope("recess", () => { on("recessGrey", [disc(1.2, 1.245, 0.105, 0.045, 14)], 0.004); on("seam", [disc(1.215, 1.252, 0.055, 0.024, 10)], 0.007); });
    m.scope("name", () => {
      // read from the left: the word ahead of the two mountains on the left side, behind them on the right
      const read = (mat: string, p: ReadonlyArray<readonly Pt[]>, d: number, proud: number): void => on(mat, p.map((q) => q.map(([u, v]): Pt => [d - s * e * u, v])), proud);
      const left = s * e < 0, from = left ? 2.47 : 3.16, at = left ? 3.17 : 3.67;
      read("nameGreen", [[[0.0, 2.135], [0.43, 2.135], [0.435, 2.165], [0.012, 2.165]], [[0.02, 2.02], [0.058, 2.02], [0.1, 2.135], [0.062, 2.135]]], from, 0.004);
      read("nameGreen", threes(strokeText("aroko", 0, 0, 0.13, 0.085, 0.026, false, 0.024).map(([u, v]): Pt => [0.115 + u + v * 0.22, 2.022 + v])), from, 0.004);
      read("nameLime", [[[0, 2.025], [0.245, 2.025], [0.18, 2.32]]], at, 0.004);
      read("nameLeaf", [[[0.255, 2.025], [0.5, 2.025], [0.41, 2.32]]], at, 0.004);
      read("nameGreen", [0.17, 0.235, 0.3].flatMap((u): Pt[][] => [[[u - 0.024, 2.05], [u + 0.024, 2.05], [u, 2.13]], box(u - 0.005, u + 0.005, 2.036, 2.05)]), at, 0.0075);
    });
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawTarokoNose(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => {
      for (const s of [1, -1]) {
        put(m, X, e, SKIN, s);
        // the underside at the skirt's foot
        for (let i = 0; i < COLUMNS; i++) {
          const p = FRONT[i]![0]!, q = i + 1 < COLUMNS ? FRONT[i + 1]![0]! : RAKED[0]!, back = 2.48;
          const a: Vec3 = [X(p[0]), p[1], s * p[2]], b: Vec3 = [X(q[0]), q[1], s * q[2]], c: Vec3 = [X(back), q[1], s * q[2]], d: Vec3 = [X(back), p[1], s * p[2]];
          if (q[2] - p[2] > 1e-6) m.facets("under", [a, b, c, a, c, d], [0, -1, 0]);
        }
        // the back of the skirt along its raked edge
        for (let j = 0; j < LOW; j++) {
          const p = RAKED[j]!, q = RAKED[j + 1]!;
          m.facets("under", [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(q[0]), q[1], 0], [X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], 0], [X(p[0]), p[1], 0]], [-e * 0.77, -0.63, 0]);
        }
        const z = s * LAST[LOW]![2], y = RAKED[LOW]![1], [x0, x1] = [X(RAKED[LOW]![0]), X(JOIN)];
        m.facets("under", [[x0, y, 0], [x1, y, 0], [x1, y, z], [x0, y, 0], [x1, y, z], [x0, y, z]], [0, -1, 0]);
      }
    });
    m.scope("apron", () => {
      // the lip under the cover in three pieces, the ledge along the skirt's head
      const half: Pt[] = [[0.56, 0], [0.6, 0.25], [0.65, 0.41], [0.85, 0.6], [1.15, 0.78], [1.55, 0.89], [1.95, 0.905], [2.44, 0.907]];
      const plan: Ring = [...half.map(([d, z]): [number, number] => [X(d), z]), ...half.slice(1).reverse().map(([d, z]): [number, number] => [X(d), -z])];
      const ring = e > 0 ? plan.slice().reverse() : plan;
      m.prism("white", ring, 0.21, FOOT - 0.012);
      m.cap("under", ring, 0.21, false);
      for (const s of [1, -1]) {
        const joints: Pt[] = [[0.65, 0.41], [1.55, 0.89]];
        for (const p of joints) m.prism("seam", ngon(6, 0.009, 0, X(p[0]), s * p[1]), 0.215, FOOT - 0.013);
        block(m, "white", Math.min(X(1.72), X(3.02)), Math.max(X(1.72), X(3.02)), 0.898, 0.938, ...side(s, 1.15, 1.24));
      }
    });
    frontPaint(m, X, e, number);
    sidePaint(m, X, e);
  });
}
