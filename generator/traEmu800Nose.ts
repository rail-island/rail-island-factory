// The nose of the EMU800's end car (ED), assets/tra-emu800/SOURCES.md: measured with cameras fitted
// to six photographs of the end cars. d metres behind the tip (the coupler cover's lower half),
// heights above the rail, z across.
//
// One grid makes the skin, blunt below and raked over the lamps. At every height a plan curve runs
// from the middle round the corner to the coach's side and along it to the join; the "smile", a
// blue half ellipse edged by a yellow crescent, is cut into the grid as two of its column lines.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { box, cells, disc, lay, put, threes, type At, type Tri } from "./traTemu2000Skin.ts";
import { BODY, CROWN, EDGE, JOIN, NOSE_HALF, rounded, strip } from "./traEmu800Skin.ts";

/** The nose's foot. */
const FOOT = 0.29;
/** The middle line's d by height; how much further back the coach's side starts there, and the power of the plan curve between. */
const MIDDLE: Pt[] = [[FOOT, 0.13], [0.36, 0.075], [0.47, 0.03], [0.7, 0.006], [0.95, 0], [1.1, 0.004], [1.2, 0.022], [1.3, 0.064], [1.4, 0.118], [1.49, 0.177], [1.65, 0.29], [1.95, 0.5], [2.32, 0.78], [2.7, 1.08], [3.16, 1.42], [3.38, 1.59], [3.5, 1.68], [3.6, 1.77], [3.7, 1.9], [3.75, 2.02], [CROWN, JOIN]];
const DEPTH: Pt[] = [[FOOT, 2.1], [0.9, 2.1], [1.17, 1.95], [1.5, 1.72], [1.65, 1.5], [1.8, 1.2], [2.07, 0.85], [2.33, 0.55], [2.58, 0.38], [2.83, 0.33], [3.1, 0.34], [3.27, 0.42], [3.38, 0.5], [3.5, 0.44], [3.6, 0.34], [3.7, 0.2], [CROWN, 0]];
const POWER: Pt[] = [[0.5, 2.5], [0.88, 2.8], [1.17, 2.95], [1.35, 3.3], [1.5, 3.9], [2.07, 5], [2.33, 6], [2.8, 7.2], [3.3, 6.5], [3.55, 4], [CROWN, 3]];
/** The nose's half width: the coach's, and the skirt's tuck under the hem. */
const SIDE: Pt[] = [[FOOT, 1.26], [0.6, 1.345], ...NOSE_HALF];
/** The skirt's raked rear edge, d by height. */
const RAKE: Pt[] = [[FOOT, 0.92], [0.36, 1.05], [0.52, 1.46], [0.76, 1.84], [1.03, JOIN]];
/** The blue field's and the yellow crescent's lower edges: half width by height below, d by height on the side above. */
const INNER: Pt[] = [[1.487, 0], [1.494, 0.17], [1.52, 0.337], [1.562, 0.49], [1.628, 0.634], [1.729, 0.776], [1.874, 0.914], [2.07, 1.043], [2.31, 1.187], [2.583, 1.314]];
const INNER_D: Pt[] = [[2.583, 1.115], [2.92, 1.375], [3.19, 1.61], [3.32, 1.75], [3.41, 1.88], [3.46, 2.02], [BODY.S, JOIN]];
const OUTER: Pt[] = [[1.17, 0], [1.178, 0.13], [1.198, 0.25], [1.235, 0.39], [1.327, 0.585], [1.451, 0.793], [1.55, 0.91], [1.644, 1.0], [1.811, 1.1], [2.05, 1.22], [2.33, 1.336]];
const OUTER_D: Pt[] = [[2.33, 1.01], [2.56, 1.21], [2.8, 1.44], [3.02, 1.62], [3.19, 1.76], [3.295, 1.91], [3.355, 2.07], [EDGE, JOIN]];

/** The skin's d at half width z and height y. */
function surface(z: number, y: number): number {
  const x = Math.min(1, z / edgeAt(SIDE, y));
  return Math.min(JOIN, edgeAt(MIDDLE, y) + edgeAt(DEPTH, y) * (1 - Math.sqrt(Math.max(0, 1 - x ** edgeAt(POWER, y)))));
}
/** The half width at which the skin at height y lies d behind the tip. */
function acrossAt(d: number, y: number): number {
  const k = Math.min(1, Math.max(0, (d - edgeAt(MIDDLE, y)) / Math.max(1e-6, edgeAt(DEPTH, y))));
  return edgeAt(SIDE, y) * (1 - (1 - k) ** 2) ** (1 / edgeAt(POWER, y));
}
/** A place on the plan curve at height y: [d, half width]; past the corner it runs on along the side. */
type Spot = readonly [number, number];
function edge(low: Pt[], high: Pt[], y: number): Spot {
  if (y <= low[0]![0]) return [edgeAt(MIDDLE, y), 0];
  if (y < high[0]![0]) { const z = edgeAt(low, y); return [surface(z, y), z]; }
  const d = edgeAt(high, y);
  return [d, d >= edgeAt(MIDDLE, y) + edgeAt(DEPTH, y) ? edgeAt(SIDE, y) : acrossAt(d, y)];
}

/** The grid's heights; from the shoulder up the folds of the coach's roof. */
const HEIGHTS: readonly number[] = [FOOT, 0.36, 0.47, 0.62, 0.8, 0.95, 1.03, 1.11, 1.17, 1.2, 1.25, 1.327, 1.4, 1.487, 1.52, 1.562, 1.628, 1.729, 1.874, 2.0, 2.15, 2.33, 2.583, 2.78, 3.0, 3.15, 3.27, EDGE, 3.42, ...NOSE_HALF.slice(3).map((p) => p[0])];
/** Below this level the rear edge is the skirt's rake. */
const HEM_LEVEL = 6;
/** Shares of the blue field's half width, and of the silver corner's. */
const BLUE: readonly number[] = [0, 0.3, 0.6, 0.85, 1];
const WRAPPED: readonly number[] = [0, 0.42, 0.76, 0.94];
const SILVER: readonly number[] = [0.12, 0.24, 0.36, 0.48, 0.59, 0.69, 0.78, 0.86, 0.93, 0.975, 1];
const YELLOW_AT = BLUE.length, SILVER_AT = YELLOW_AT + 3;

/** One level: the middle, the blue field, the crescent, the corner, the side to the join. */
function level(y: number, j: number): Vec3[] {
  const rear = j < HEM_LEVEL ? edgeAt(RAKE, y) : JOIN, end = Math.min(rear, edgeAt(MIDDLE, y) + edgeAt(DEPTH, y));
  const last: Spot = [end, rear < edgeAt(MIDDLE, y) + edgeAt(DEPTH, y) ? acrossAt(rear, y) : edgeAt(SIDE, y)];
  const a = edge(INNER, INNER_D, y), b = edge(OUTER, OUTER_D, y);
  const between = (p: Spot, q: Spot, k: number): Spot => {
    if (k <= 0) return p;
    if (k >= 1) return q;
    // both ends on the side: along it
    if (Math.abs(q[1] - p[1]) < 1e-6) return [p[0] + (q[0] - p[0]) * k, p[1]];
    const z = p[1] + (q[1] - p[1]) * k;
    return [surface(z, y), z];
  };
  const point = (p: Spot): Vec3 => [p[0], y, p[1]];
  // where the crescent turns onto the side one of its middle columns is the corner itself
  const turns = a[0] < end && b[0] > end;
  const corner: Spot = b[0] > end ? b : last;
  // over the shoulder the blue wraps the corner and runs on along the side
  const wraps = a[0] > end, tip: Spot = [edgeAt(MIDDLE, y), 0];
  return [...BLUE.map((k, i) => point(wraps ? (i === BLUE.length - 1 ? a : between(tip, last, WRAPPED[i]!)) : between(tip, a, k))), point(turns ? between(a, last, 0.6) : between(a, b, 1 / 3)), point(turns ? last : between(a, b, 2 / 3)), point(b), ...SILVER.map((k) => point(between(b, corner, k))), [Math.max(corner[0], rear) + (y > BODY.S + 1e-6 ? 0.012 : 0), y, corner[1]]];
}
const LEVELS: Vec3[][] = HEIGHTS.map((y, j) => level(y, j));
const COLUMNS = LEVELS[0]!.length;
const GRID: Vec3[][] = Array.from({ length: COLUMNS }, (_, i) => LEVELS.map((l) => l[i]!));
const SKIN: readonly Tri[] = cells(GRID, (i) => (i < YELLOW_AT - 1 ? "blue" : i < SILVER_AT - 1 ? "yellow" : "silver"));
/** Only what is seen from ahead, and only what is seen from the side. */
const AHEAD = SKIN.filter((t) => t.n[0] < -0.02);
const BESIDE = SKIN.filter((t) => t.n[2] > 0.12);

const other = (p: readonly Pt[]): Pt[] => p.map(([z, y]): Pt => [-z, y]);
const mirrored = (half: readonly Pt[]): Pt[] => [...half, ...half.slice().reverse().filter((p) => p[0] > 1e-6).map(([z, y]): Pt => [-z, y])];

/** The windscreen's gasket and glass, [z, y]; the coupler cover's outline from its head round to its foot. */
const SCREEN = mirrored([[0.9, 2.335], [0.955, 2.35], [0.995, 2.395], [1.19, 3.07], [1.185, 3.125], [1.14, 3.16], [0, 3.165]]);
const PANE = mirrored([[0.905, 2.378], [0.945, 2.4], [1.142, 3.07], [1.135, 3.105], [1.115, 3.12], [0, 3.125]]);
const COVER: Pt[] = [[0, 1.655], [0.4, 1.66], [0.6, 1.652], [0.71, 1.635], [0.8, 1.6], [0.87, 1.55], [0.92, 1.47], [0.945, 1.36], [0.955, 1.2], [0.948, 1.0], [0.925, 0.86], [0.89, 0.73], [0.83, 0.62], [0.75, 0.54], [0.64, 0.49], [0.45, 0.468], [0, 0.465]];
/** The outer and the inner lamps: across, height. */
const LAMPS: ReadonlyArray<Pt> = [[0.7, 1.988], [0.315, 1.923]];
/** The four slots in the cover's lower half, to each side: from, to, height. */
const SLOTS: ReadonlyArray<readonly [number, number, number]> = [[0.445, 0.645, 0.818], [0.425, 0.65, 0.768], [0.425, 0.65, 0.717], [0.43, 0.62, 0.666]];

function frontPaint(m: MeshBuilder, X: At, e: number, number: string): void {
  // the viewer's left is the +Z side of a car facing +X
  const front = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, AHEAD, e, mat, polys, proud, true);
  const both = (p: readonly Pt[]): Pt[][] => [p.map((q) => q), other(p)];
  m.scope("coupler cover", () => {
    front("seam", [box(-0.008, 0.008, 0.47, 1.65)], 0.004);
    front("seam", [...strip(COVER, 0.022), ...strip(other(COVER), 0.022)], 0.0045);
    front("slot", SLOTS.flatMap((q) => both(rounded(q[0], q[1], q[2] - 0.013, q[2] + 0.013, 0.012, 1))), 0.004);
  });
  m.scope("windscreen", () => {
    front("gasket", [SCREEN], 0.004);
    front("screenGlass", [PANE], 0.007);
    // the dark strip along the head with the car's number
    front("gasket", [box(-1.1, 1.1, 3.045, 3.115)], 0.0095);
    front("numberWhite", threes(strokeText(number, 0, 0, 0.066, 0.063, 0.02, false, 0.013).map(([u, v]): Pt => [1.02 - u, 3.04 + v])), 0.012);
  });
  m.scope("upper lamps", () => {
    front("lampRim", both(rounded(0.515, 1.0, 3.225, 3.53, 0.125)), 0.0045);
    front("lampGlass", both(rounded(0.565, 0.95, 3.265, 3.49, 0.09)), 0.0075);
    for (const k of [1, -1]) {
      front("lampRing", [disc(k * 0.757, 3.378, 0.1, 0.095, 14)], 0.0105);
      front("lampHead", [disc(k * 0.757, 3.378, 0.06, 0.057, 12)], 0.0135);
    }
    front("lampRim", [rounded(-0.3, 0.3, 3.235, 3.515, 0.115)], 0.0045);
    front("signGlass", [rounded(-0.25, 0.25, 3.275, 3.475, 0.08)], 0.0075);
    const text = "LOCAL", w = strokeWidth(text, 0.058, 0.022);
    front("signAmber", threes(strokeText(text, -w / 2, 0, 0.085, 0.058, 0.022, false, 0.014).map(([u, v]): Pt => [-u, 3.333 + v])), 0.0105);
  });
  m.scope("lamps", () => {
    LAMPS.forEach((l, i) => {
      front("lampRim", both(disc(l[0], l[1], 0.182, 0.19, 20)), 0.0045);
      front("lampGlass", both(disc(l[0], l[1], 0.135, 0.142, 18)), 0.0075);
      // the red tail lamps outside, the head lamps inside
      front(i ? "lampHead" : "lampRed", both(disc(l[0], l[1], i ? 0.075 : 0.06, i ? 0.079 : 0.063, 12)), 0.0112);
    });
  });
  m.scope("wipers", () => {
    // [across toward the viewer's left, height], standing off the skin
    const on = (lat: number, y: number, off: number): Vec3 => [X(surface(Math.abs(lat), y) - off * 0.72), y + off * 0.7, e * lat];
    const rod = (mat: string, a: Pt, b: Pt, off: number, r: number): void => {
      const n = 3;
      for (let i = 0; i < n; i++) m.rod(mat, on(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, off), on(a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n, off), r, 4);
    };
    for (const at of [0.12, -0.62]) {
      m.rod("wiper", on(at, 2.315, -0.01), on(at, 2.315, 0.06), 0.028, 7);
      rod("wiper", [at, 2.315], [at + 0.5, 2.5], 0.05, 0.015);
      rod("wiper", [at + 0.24, 2.42], [at + 0.77, 2.585], 0.028, 0.012);
    }
    // the washer's nozzles between them
    m.rod("wiper", on(-0.1, 2.325, -0.01), on(-0.1, 2.325, 0.045), 0.02, 6);
    rod("wiper", [-0.13, 2.31], [-0.07, 2.31], 0.04, 0.008);
  });
}

/** The cab's side window, [d, y]: its front edge follows the crescent, its rear end lies on the coach body. */
export const CAB_WINDOW: Pt[] = [[1.215, 2.29], [3.17, 2.29], [3.21, 2.33], [3.21, 3.07], [3.17, 3.11], [2.05, 3.115], [1.93, 3.1], [1.82, 3.05], [1.73, 2.95]];
export const CAB_PANE: Pt[] = [[1.262, 2.312], [3.15, 2.312], [3.185, 2.345], [3.185, 3.055], [3.15, 3.09], [2.05, 3.093], [1.94, 3.078], [1.845, 3.035], [1.75, 2.93]];

/** The "800" whose last two digits are a cyclist's wheels: strokes as [u, y] with their widths, u from the nose backward on the left side. */
interface Stroke { line: readonly Pt[]; w: readonly number[] }
const LOGO: readonly Stroke[] = [
  { line: [[1.381, 1.957], [1.357, 1.992], [1.296, 1.979], [1.228, 1.936], [1.179, 1.871], [1.185, 1.826], [1.242, 1.77], [1.26, 1.711], [1.231, 1.639], [1.154, 1.584], [1.074, 1.575], [1.032, 1.617], [1.054, 1.69], [1.147, 1.776], [1.255, 1.84], [1.345, 1.909], [1.381, 1.957]], w: [0.011, 0.011, 0.012, 0.018, 0.026, 0.034, 0.036, 0.034, 0.024, 0.014, 0.012, 0.016, 0.018, 0.012, 0.01, 0.011, 0.011] },
  { line: [[1.428, 1.846], [1.359, 1.767], [1.311, 1.686], [1.326, 1.63]], w: [0.006, 0.013, 0.018, 0.01] },
  { line: [[1.483, 1.869], [1.501, 1.811], [1.46, 1.717], [1.402, 1.658], [1.349, 1.629]], w: [0.014, 0.018, 0.016, 0.012, 0.005] },
  { line: [[1.406, 1.742], [1.532, 1.785]], w: [0.009, 0.009] },
  { line: [[1.709, 2.022], [1.641, 1.968], [1.556, 1.895]], w: [0.034, 0.05, 0.045] },
  { line: [[1.556, 1.905], [1.553, 1.816], [1.509, 1.715]], w: [0.045, 0.036, 0.022] },
  { line: [[1.57, 1.822], [1.625, 1.88], [1.68, 1.935]], w: [0.02, 0.034, 0.014] },
  { line: [[1.708, 2.028], [1.722, 1.957]], w: [0.02, 0.014] },
  { line: [[1.7, 1.962], [1.751, 1.953]], w: [0.012, 0.008] },
  { line: [[1.732, 2.052], [1.769, 2.069], [1.805, 2.09]], w: [0.022, 0.04, 0.022] },
  { line: [[1.766, 1.954], [1.789, 1.92], [1.766, 1.823], [1.698, 1.735], [1.626, 1.702], [1.587, 1.738], [1.591, 1.805], [1.646, 1.884], [1.709, 1.931]], w: [0.01, 0.018, 0.02, 0.014, 0.012, 0.018, 0.016, 0.01, 0.006] },
];
const LOGO_PIECES: Pt[][] = LOGO.flatMap((k) => strip(k.line, k.w));
/** The mark reads from the nose on the left side, from the coach on the right: the sum of a place's d on both sides, and the lettering's middle on each. */
const MARK = { ends: 2.88, left: 1.4, right: 1.505 } as const;

/** Small lettering on side s, [d, y]: every corner on the skin itself, not cut along its folds. */
function letter(m: MeshBuilder, X: At, e: number, s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void {
  const across = (d: number, y: number): number => (d >= edgeAt(MIDDLE, y) + edgeAt(DEPTH, y) ? edgeAt(SIDE, y) : acrossAt(d, y));
  for (const p of polys) {
    const [d, y] = [(p[0]![0] + p[1]![0] + p[2]![0]) / 3, (p[0]![1] + p[1]![1] + p[2]![1]) / 3], q = 0.02;
    const a = (across(d + q, y) - across(d - q, y)) / (2 * q), b = (across(d, y + q) - across(d, y - q)) / (2 * q), l = Math.hypot(a, b, 1);
    const at = (c: Pt): Vec3 => [X(c[0] - (a / l) * proud), c[1] - (b / l) * proud, s * (across(c[0], c[1]) + proud / l)];
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    m.facets(mat, pts, [(e * a) / l, -b / l, s / l]);
  }
}

function sidePaint(m: MeshBuilder, X: At, e: number): void {
  for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
    const on = (mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number): void => lay(m, X, e, BESIDE, s, mat, polys, proud, false);
    // the side on which d grows to the viewer's right
    const left = s * e < 0, at = (p: Pt): Pt => (left ? p : [MARK.ends - p[0], p[1]]);
    m.scope("cab window", () => { on("gasket", [CAB_WINDOW], 0.004); on("cabGlass", [CAB_PANE], 0.0075); });
    // a hatch in the skirt, on the left side only
    if (s < 0) m.scope("hatch", () => on("seam", strip([[0.87, 0.9], [1.35, 0.9], [1.27, 0.52], [0.8, 0.52], [0.87, 0.9]], 0.011), 0.004));
    m.scope("mark", () => {
      letter(m, X, e, s, "markBlue", LOGO_PIECES.map((p) => p.map(at)), 0.004);
      // the stroke font has no small w: drawn here in its two places
      const text = "Tai an Rail ays Administration", w = 0.0195, g = 0.0082, h = 0.042, total = strokeWidth(text, w, g);
      const ws = [3, 11].flatMap((i) => strip([[0.05, 0.65], [0.28, 0.04], [0.5, 0.6], [0.72, 0.04], [0.95, 0.65]].map((p): Pt => [-total / 2 + i * (w + g) + p[0]! * w, p[1]! * h]), 0.0075));
      letter(m, X, e, s, "markBlue", [...threes(strokeText(text, -total / 2, 0, h, w, g, false, 0.0095)), ...ws].map((t) => t.map((p): Pt => [(left ? MARK.left : MARK.right) + (left ? 1 : -1) * (p[0] + p[1] * 0.2), 1.45 + p[1]])), 0.004);
    });
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawEmu800Nose(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("nose", () => {
    m.scope("skin", () => {
      for (const s of [1, -1]) {
        put(m, X, e, SKIN, s);
        // the underside at the foot, back to the skirt's end
        const foot = LEVELS[0]!, back = foot[COLUMNS - 1]![0];
        for (let i = 0; i + 1 < COLUMNS; i++) {
          const p = foot[i]!, q = foot[i + 1]!;
          if (q[2] - p[2] < 1e-6) continue;
          const a: Vec3 = [X(p[0]), p[1], s * p[2]], b: Vec3 = [X(q[0]), q[1], s * q[2]], c: Vec3 = [X(back), q[1], s * q[2]], d: Vec3 = [X(back), p[1], s * p[2]];
          m.facets("under", back - q[0] > 1e-6 ? [a, b, c, a, c, d] : [a, b, d], [0, -1, 0]);
        }
        // the step from the nose's crown down to the coach's roof
        for (let j = LEVELS.length - NOSE_HALF.length + 3; j + 1 < LEVELS.length; j++) {
          const p = LEVELS[j]![COLUMNS - 1]!, q = LEVELS[j + 1]![COLUMNS - 1]!, x = X(JOIN + 0.012), y = BODY.S - 0.02;
          m.facets("blue", [[x, y, s * p[2]], [x, p[1], s * p[2]], [x, q[1], s * q[2]], [x, y, s * p[2]], [x, q[1], s * q[2]], [x, y, s * q[2]]], [-e, 0, 0]);
        }
        // the back of the skirt along its raked edge
        for (let j = 0; j < HEM_LEVEL; j++) {
          const p = LEVELS[j]![COLUMNS - 1]!, q = LEVELS[j + 1]![COLUMNS - 1]!;
          m.facets("under", [[X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], s * q[2]], [X(q[0]), q[1], 0], [X(p[0]), p[1], s * p[2]], [X(q[0]), q[1], 0], [X(p[0]), p[1], 0]], [-e * 0.5, -0.86, 0]);
        }
      }
    });
    frontPaint(m, X, e, number);
    sidePaint(m, X, e);
  });
}
