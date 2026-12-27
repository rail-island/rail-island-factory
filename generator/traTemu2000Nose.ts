// The nose of the TEMU2000 "Puyuma" end car (TED), assets/tra-temu2000/SOURCES.md: measured with
// cameras fitted to five photographs of the end cars. d metres behind the tip (the fold of the
// coupler's cover at 1.04 m), heights above the rail, z across.
//
// One grid makes the skin. At every height a plan curve runs from the middle over the red face,
// nearly flat, round the white corner to the coach's side. The coupler's cover bulges ahead of the
// apron: under the fold line FOLD it turns back to its lower edge RIM, where the apron takes over,
// so the grid's lower levels follow those two lines instead of a height.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { BODY, box, cells, disc, HALF, JOIN, lay, put, threes, type At, type Tri } from "./traTemu2000Skin.ts";

/** The middle's d by height; where the cover's fold and the apron part, the apron's own. */
const MIDDLE: Pt[] = [[0.7, 0.03], [0.856, 0.012], [1.0, 0], [1.094, 0.005], [1.22, 0.032], [1.353, 0.1], [1.456, 0.18], [1.62, 0.305], [1.776, 0.43], [2.55, 1.11], [2.7, 1.28], [3.11, 1.86], [3.26, 2.08], [3.36, 2.11], [3.62, 2.42], [3.73, 2.72], [BODY.C, JOIN]];
const APRON: Pt[] = [[0.25, 0.445], [0.35, 0.45], [0.425, 0.39], [0.7, 0.21], [0.85, 0.1], [0.95, 0.03], [1.02, 0.002], [1.1, 0.006]];
/** The red face's half width (where the white corner begins), how far it falls back there, and the corner's depth. */
const RED: Pt[] = [[0.25, 0.5], [0.7, 0.5], [1.04, 0.53], [1.16, 0.565], [1.25, 0.615], [1.5, 0.73], [1.75, 0.865], [1.97, 0.98], [2.3, 1.12], [2.65, 1.25], [2.95, 1.305], [3.3, 1.29], [3.55, 1.2], [3.62, 1.12], [3.7, 0.97], [3.77, 0.68], [BODY.C, 0]];
const FALL: Pt[] = [[0.25, 0.02], [0.41, 0.05], [1.04, 0.03], [2.55, 0.04], [3.11, 0], [3.26, 0.04], [3.36, 0.2], [3.5, 0.28], [3.62, 0.3], [3.73, 0.2], [BODY.C, 0]];
const DEPTH: Pt[] = [[0.25, 1.05], [1.0, 1.85], [1.12, 1.85], [1.4, 1.73], [1.6, 1.55], [1.776, 1.36], [2.1, 1.05], [2.4, 0.78], [2.7, 0.55], [3.1, 0.4], [3.3, 0.35], [3.6, 0.3], [BODY.C, 0.05]];
const POWER: Pt[] = [[1.0, 1.45], [1.3, 1.3], [1.6, 1.3], [2.4, 1.6]];
/** The nose's half width: the coach's, and the skirt's tuck under the hem. */
const SIDE: Pt[] = [[0.25, 1.3], [0.6, 1.365], ...HALF];
/** The cover's fold and its lower edge across the front, [z, y]; past the cover they run on to the hem and just under it. */
const FOLD: Pt[] = [[0, 0.7], [0.5, 0.7], [0.68, 0.735], [0.87, 0.84], [1.0, 0.975], [1.078, 1.1], [1.18, 1.05], [1.28, 1.015], [1.36, BODY.B], [1.5, BODY.B]];
const RIM: Pt[] = [[0, 0.425], [0.5, 0.43], [0.62, 0.458], [0.79, 0.552], [0.889, 0.645], [0.982, 0.764], [1.045, 0.915], [1.07, 1.015], [1.078, 1.075], [1.18, 1.0], [1.3, 0.94], [1.5, 0.93]];
/** How the skin turns back under the fold, the share of the way back by the share of the height left over the lower edge: flat behind the red edge, then steeper down to the skirt. */
const TURN: Pt[] = [[0, 1], [0.27, 0.74], [0.52, 0.49], [0.68, 0.26], [0.84, 0.085], [1, 0]];
/** The skirt's raked rear edge, d by height. */
const RAKE: Pt[] = [[0.25, 1.6], [BODY.B, 2.22]];

const plan = (z: number, y: number, middle: Pt[]): number => {
  const e = edgeAt(RED, y), hw = edgeAt(SIDE, y), d0 = edgeAt(middle, y), f = edgeAt(FALL, y);
  if (z <= e || hw - e < 1e-6) return Math.min(JOIN, d0 + (e > 1e-6 ? f * (z / e) ** 2 : 0));
  const x = Math.min(1, (z - e) / (hw - e));
  return Math.min(JOIN, d0 + f + edgeAt(DEPTH, y) * (1 - Math.sqrt(Math.max(0, 1 - x ** edgeAt(POWER, y)))));
};
/** The skin's d at half width z and height y. */
function surface(z: number, y: number): number {
  const top = edgeAt(FOLD, z), low = edgeAt(RIM, z);
  if (y >= top) return plan(z, y, MIDDLE);
  if (y <= low) return plan(z, y, APRON);
  const a = plan(z, top, MIDDLE), b = plan(z, low, APRON);
  return a + (b - a) * edgeAt(TURN, (y - low) / (top - low));
}

/** The grid's columns: shares of the red face's half width, then of the corner. */
const FACE: readonly number[] = [0, 0.35, 0.7, 1];
const CORNER: readonly number[] = [0.09, 0.18, 0.27, 0.36, 0.45, 0.54, 0.62, 0.7, 0.78, 0.86, 0.94, 1];
const COLUMNS = FACE.length + CORNER.length;
/** The levels over the fold: the cover's tip, then plain heights, the last ones the folds of the coach's roof. */
const HEIGHTS: readonly number[] = [1.16, 1.29, 1.45, 1.62, 1.776, 1.92, 2.1, 2.3, 2.55, 2.7, 2.86, 3.0, 3.11, 3.2, 3.26, 3.34, 3.416, 3.529, 3.616, 3.683, 3.735, 3.771, BODY.C];
/** Levels up to the fold: the foot, the skirt's lip, the cover's lower edge, three up the turn, the fold. */
const RIM_LEVEL = 2, LOW = 6;

function column(c: number): Vec3[] {
  const half = (y: number): number => { const e = edgeAt(RED, y); return c < FACE.length ? e * FACE[c]! : e + (edgeAt(SIDE, y) - e) * CORNER[c - FACE.length]!; };
  // the height at which the column meets a line across the front
  const meet = (line: Pt[]): number => { let y = 0.9; for (let i = 0; i < 40; i++) y = (y + edgeAt(line, half(y))) / 2; return y; };
  const f = meet(FOLD), r = Math.min(f - 0.005, meet(RIM));
  const ys = [0.25, Math.min(0.35, 0.25 + (r - 0.25) * 0.6), r, r + (f - r) * 0.4, r + (f - r) * 0.68, r + (f - r) * 0.86, f, f + (HEIGHTS[0]! - f) * 0.45, f + (HEIGHTS[0]! - f) * 0.8, ...HEIGHTS];
  return ys.map((y): Vec3 => { const z = half(y); return [surface(z, y), y, z]; });
}
/** The column where the cover ends at the side. */
const COVERED = COLUMNS - 6;
/** The front and corners, the strip of side behind them to the skirt's raked edge, and over the hem on to the join. */
const FRONT: Vec3[][] = Array.from({ length: COLUMNS }, (_, c) => column(c));
const LAST = FRONT[COLUMNS - 1]!;
const RAKED: Vec3[] = LAST.map((p): Vec3 => [Math.max(p[0], p[1] <= BODY.B + 1e-6 ? edgeAt(RAKE, p[1]) : Math.min(JOIN, 2.22)), p[1], p[2]]);
const REAR: Vec3[] = LAST.map((p): Vec3 => [JOIN, p[1], p[2]]);
const SKIN: readonly Tri[] = cells([...FRONT, RAKED, REAR], (i, j) => {
  if (j < LOW) return i >= COLUMNS ? "" : j < RIM_LEVEL || i >= COVERED ? "white" : "coverGrey";
  return i < FACE.length - 1 ? "red" : "white";
});
/** Only what is seen from ahead, and only what is seen from the side. */
const AHEAD = SKIN.filter((t) => t.n[0] < -0.02);
const BESIDE = SKIN.filter((t) => t.n[2] > 0.12);

/** A strip `w` wide along a line of points, in pieces; `across` narrows its upright runs (seen from ahead they lie on the skin's flank). */
function strip(line: readonly Pt[], w: number, across = 1): Pt[][] {
  const out: Pt[][] = [];
  const off = (i: number): Pt => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * (w / 2) * across, ((b[0] - a[0]) / l) * (w / 2)];
  };
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!, b = line[i + 1]!, u = off(i), v = off(i + 1);
    out.push([[a[0] - u[0], a[1] - u[1]], [b[0] - v[0], b[1] - v[1]], [b[0] + v[0], b[1] + v[1]], [a[0] + u[0], a[1] + u[1]]]);
  }
  return out;
}
const other = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [-z, y]);
/** A polygon drawn in toward its middle by a distance (its corners pulled in by the same share of both half sizes). */
function inset(p: readonly Pt[], by: number): Pt[] {
  const us = p.map((q) => q[0]), vs = p.map((q) => q[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2], [ku, kv] = [1 - (2 * by) / (u1 - u0), 1 - (2 * by) / (v1 - v0)];
  return p.map((q): Pt => [u + (q[0] - u) * ku, v + (q[1] - v) * kv]);
}

/** The windscreen's gasket and its glass, the lamp units, the upper lamps and the destination display between them, [z, y]. */
const mirrored = (half: readonly Pt[]): Pt[] => [...half, ...half.slice().reverse().filter((p) => p[0] > 1e-6).map(([z, y]): Pt => [-z, y])];
const SCREEN = mirrored([[0.69, 2.55], [1.15, 2.712], [1.22, 2.755], [1.262, 2.83], [1.288, 3.07], [1.24, 3.135], [0.65, 3.228], [0, 3.262]]);
const PANE = mirrored([[0.665, 2.595], [1.12, 2.752], [1.175, 2.79], [1.202, 2.86], [1.22, 3.05], [1.18, 3.09], [0.64, 3.18], [0, 3.212]]);
const LAMP: Pt[] = [[0.255, 2.03], [0.3, 1.9], [0.43, 1.822], [0.76, 1.83], [0.87, 1.885], [0.975, 1.99], [0.985, 2.1], [0.91, 2.222], [0.79, 2.274], [0.68, 2.258], [0.36, 2.165], [0.28, 2.115]];
const UPPER: Pt[] = [[0.555, 3.42], [0.585, 3.355], [0.66, 3.333], [0.9, 3.333], [0.985, 3.365], [1.03, 3.47], [1.0, 3.595], [0.92, 3.636], [0.65, 3.63], [0.57, 3.565]];
const SIGN: Pt[] = mirrored([[0.29, 3.352], [0.318, 3.38], [0.328, 3.59], [0.3, 3.622]]);
/** The cover's outline from the middle of its head round to the middle of its lower edge: knots, and the smooth line through them. */
const COVER_KNOTS: Pt[] = [[0, 1.776], [0.5, 1.774], [0.79, 1.77], [0.876, 1.749], [0.966, 1.672], [1.012, 1.582], [1.034, 1.461], [1.058, 1.309], [1.076, 1.157], [1.07, 1.006], [1.045, 0.905], [0.982, 0.764], [0.889, 0.645], [0.79, 0.552], [0.63, 0.461], [0.45, 0.428], [0, 0.424]];
const COVER: Pt[] = COVER_KNOTS.flatMap((b, i): Pt[] => {
  // the two straight ends, and the last knot
  if (i === 0 || i >= COVER_KNOTS.length - 2) return [b];
  const c = COVER_KNOTS[i + 1]!;
  const a = COVER_KNOTS[Math.max(0, i - 1)]!, d = COVER_KNOTS[Math.min(COVER_KNOTS.length - 1, i + 2)]!;
  const at = (k: number, u: number): number => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * u + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * u * u + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * u * u * u);
  return [b, [at(0, 0.5), at(1, 0.5)]];
});

function frontPaint(m: MeshBuilder, X: At, e: number, number: string): void {
  // the viewer's left is the +Z side of a car facing +X
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, AHEAD, e, mat, polys, proud, true);
  const both = (p: readonly Pt[]): Pt[][] => [p.map((q) => q), other(p)];
  m.scope("coupler cover", () => {
    front("seam", [box(-0.007, 0.007, 0.428, 1.769)], 0.004);
    for (const p of [COVER, other(COVER)]) front("seam", strip(p, 0.014, 0.65), 0.0055);
    front("seamPale", [...strip([[0.51, 0.25], [0.53, 0.35], [0.52, 0.42]], 0.012), ...strip([[-0.51, 0.25], [-0.53, 0.35], [-0.52, 0.42]], 0.012)], 0.004);
  });
  m.scope("windscreen", () => {
    front("gasket", [SCREEN], 0.003);
    front("screenGlass", [PANE], 0.006);
    front("numberWhite", threes(strokeText(number, 0, 0, 0.1, 0.066, 0.016, false, 0.017).map(([u, v]): Pt => [1.145 - u, 2.968 + v + u * 0.055])), 0.009);
    // the aerial wire in the glass
    front("wire", [box(0.055, 0.064, 2.6, 3.195)], 0.009);
  });
  m.scope("destination display", () => {
    front("gasket", [SIGN], 0.005);
    front("signGlass", [inset(SIGN, 0.032)], 0.009);
    const text = "230", w = strokeWidth(text, 0.095, 0.03);
    front("signAmber", threes(strokeText(text, -w / 2, 0, 0.13, 0.095, 0.03, false, 0.02).map(([u, v]): Pt => [-u - 0.03, 3.425 + v])), 0.013);
  });
  m.scope("lamps", () => {
    for (const p of [UPPER, LAMP]) { front("lampRim", both(p), 0.006); front("lampGlass", both(inset(p, 0.036)), 0.01); }
    for (const k of [1, -1]) {
      // head lamps outside, the red ones toward the middle
      const rounds: ReadonlyArray<readonly [number, number, number]> = [[0.79, 3.482, 0.115], [0.78, 2.062, 0.125]];
      for (const r of rounds) {
        front("lampRing", [disc(k * r[0], r[1], r[2], r[2], 14)], 0.014);
        front("lampHead", [disc(k * r[0], r[1], r[2] * 0.6, r[2] * 0.6, 12)], 0.018);
      }
      front("lampRed", [disc(k * 0.45, 1.995, 0.06, 0.06, 10)], 0.014);
    }
  });
  m.scope("wipers", () => {
    // [across from the viewer's left, height], standing off the skin
    const on = (lat: number, y: number, off: number): Vec3 => [X(surface(Math.abs(lat), y) - off * 0.7), y + off * 0.7, -e * lat];
    const rod = (mat: string, a: Pt, b: Pt, off: number, r: number): void => {
      const n = 3;
      for (let i = 0; i < n; i++) m.rod(mat, on(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, off), on(a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n, off), r, 4);
    };
    for (const at of [-0.24, 0.66]) {
      rod("wiper", [at, 2.5], [at - 0.62, 2.665], 0.045, 0.014);
      rod("wiper", [at - 0.95, 2.645], [at - 0.02, 2.61], 0.03, 0.011);
      m.rod("wiper", on(at, 2.5, -0.01), on(at, 2.5, 0.055), 0.025, 6);
      m.rod("wiper", on(at - 0.32, 2.49, -0.01), on(at - 0.32, 2.49, 0.04), 0.014, 5);
    }
  });
}

/** The cab's side window, [d, y], and its glass. */
const CAB_WINDOW: Pt[] = [[1.47, 2.43], [1.53, 2.385], [2.78, 2.385], [2.835, 2.43], [2.835, 2.96], [2.79, 3.005], [2.3, 3.005], [2.2, 2.96], [1.49, 2.49]];
const CAB_PANE: Pt[] = [[1.585, 2.45], [2.75, 2.435], [2.785, 2.465], [2.785, 2.93], [2.755, 2.96], [2.32, 2.96], [2.24, 2.92], [1.58, 2.48]];
/** The six slots in the skirt fairing: their front ends, their height. */
const SLOTS: ReadonlyArray<Pt> = [[1.45, 0.78], [1.33, 0.73], [1.25, 0.68], [1.17, 0.63], [1.11, 0.58], [1.06, 0.53]];

function sidePaint(m: MeshBuilder, X: At, e: number, script: (s: number) => ReadonlyArray<readonly Pt[]>): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, BESIDE, s, mat, polys, proud, false);
    m.scope("cab window", () => {
      on("gasket", [CAB_WINDOW], 0.006);
      on("cabGlass", [CAB_PANE], 0.011);
      on("gasket", [box(2.2, 2.225, 2.45, 2.93)], 0.015);
    });
    m.scope("skirt fairing", () => {
      on("seam", [...strip([[0.915, 1.01], [1.5, 1.013], [2.22, 1.013]], 0.014), ...strip([[0.915, 1.01], [0.955, 0.6], [0.968, 0.26]], 0.014)], 0.004);
      on("slot", SLOTS.map((q) => box(q[0], 1.655 - (0.78 - q[1]) * 0.25, q[1] - 0.011, q[1] + 0.011)), 0.005);
    });
    m.scope("recess", () => { on("recessGrey", [disc(1.155, 1.375, 0.1, 0.05, 12)], 0.004); on("seam", [box(1.1, 1.21, 1.35, 1.368)], 0.007); });
    m.scope("script", () => on("script", script(s), 0.0065));
  });
}

/** The nose from its tip to the join, X the place of d behind the tip; `script` the part of the brush lettering on it, by side. */
export function drawPuyumaNose(m: MeshBuilder, X: At, number: string, script: (s: number) => ReadonlyArray<readonly Pt[]>): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => {
      for (const s of [1, -1]) {
        put(m, X, e, SKIN, s);
        // the underside at the apron's foot
        for (let i = 0; i < COLUMNS; i++) {
          const p = FRONT[i]![0]!, q = i + 1 < COLUMNS ? FRONT[i + 1]![0]! : RAKED[0]!, back = 1.6;
          const a: Vec3 = [X(p[0]), p[1], s * p[2]], b: Vec3 = [X(q[0]), q[1], s * q[2]], c: Vec3 = [X(back), q[1], s * q[2]], d: Vec3 = [X(back), p[1], s * p[2]];
          if (q[2] - p[2] > 1e-6) m.facets("under", back - q[0] > 1e-6 ? [a, b, c, a, c, d] : [a, b, d], [0, -1, 0]);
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
    frontPaint(m, X, e, number);
    sidePaint(m, X, e, script);
  });
}
