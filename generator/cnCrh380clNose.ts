// The nose of the CRH380CL (CNR Changchun, unit CRH380CL-5603), from its tip to the joint with the
// car's own section ahead of the passenger door (docs/models/china-units-2.md). Measured with cameras
// fitted together to five photographs (assets/cr-crh380cl/SOURCES.md), the outlines traced in them;
// the real 3.265 m width is narrowed to 3.06 m in the gauge (KZ on every half width).
//
// Two surfaces. The hull is a chart of d (metres behind the tip) and u round the section: 0 the crown,
// 1 the shoulder, 2 the widest height, 3 the fold where the skirt springs out (under the coupler hatch
// the centre line). The skirt is a chart of t along its plan - 0 its front's middle, then d from 2.2 m
// back - and v down it: 0 the fold, 1 the chine, 2 its lower edge.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { cross, curve, cutSkin, HOLE, putSkin, shrunk, smooth, sub, type At, type Field } from "./cnCrh380clSkin.ts";

/** Half widths are drawn at this share of the real ones. */
export const KZ = 0.925;
/** The cars' section behind the nose: the kit's body ends at the ledge 0.985 m up; the skirts under it are the model's own. */
export const BODY = { W: 1.53, Y: 1.4, S: 3.1, C: 3.89, lean: 0.958, B: 0.955, A: 0.985, wa: 0.974, wl: 0.968, roofPower: 2.12, arc: 8 } as const;
/** The same section as the nose's chart ends in, its shoulder lower. */
const END = { S: 2.88, lean: 0.969, power: 2.4 } as const;
/** Where the nose ends: just ahead of the first door. */
export const JOIN = 9.85;
/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 5.45;

const TIP = 1.02, W = BODY.W / KZ;
/** By d: the top line, the hull's lower line (the fold from 1.15 m back), the half width and the fold's. */
const TOP = smooth([[0, TIP], [0.025, 1.12], [0.085, 1.25], [0.17, 1.36], [0.26, 1.435], [0.51, 1.635], [0.76, 1.785], [0.965, 1.93], [1.28, 2.155], [1.72, 2.375], [2.2, 2.6], [2.7, 2.805], [3.24, 2.97], [3.82, 3.12], [4.46, 3.275], [5.15, 3.42], [6.1, 3.585], [7.2, 3.745], [8.5, 3.855], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.025, 0.9], [0.06, 0.8], [0.13, 0.7], [0.22, 0.62], [0.4, 0.565], [0.7, 0.545], [1.15, 0.54], [1.4, 0.62], [1.9, 0.675], [2.4, 0.72], [3.05, 0.785], [3.8, 0.87], [4.6, 0.945], [5.5, BODY.A], [JOIN, BODY.A]]);
const HALF = smooth([[0, 0], [0.01, 0.1], [0.045, 0.19], [0.1, 0.285], [0.28, 0.465], [0.5, 0.62], [0.94, 0.84], [1.4, 1.015], [2.39, 1.275], [3.04, 1.405], [3.6, 1.495], [4.5, 1.585], [5.5, 1.63], [7, 1.65], [8.5, W], [JOIN, W]]);
const FOLD = smooth([[1.15, 0], [1.2, 0.35], [1.3, 0.62], [1.4, 0.755], [1.9, 0.93], [2.4, 1.06], [3.05, 1.24], [3.8, 1.49], [4.6, 1.585], [5.5, W * BODY.wa], [JOIN, W * BODY.wa]]);
const WAIST = smooth([[0, TIP], [0.5, 1.05], [1.4, 1.12], [3, 1.2], [5, 1.3], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.5, 1.07], [1.4, 1.18], [2.4, 1.32], [3.5, 1.52], [5, 1.95], [6.5, 2.35], [8, 2.68], [JOIN, END.S]]);
const LEAN = smooth([[0, 1], [JOIN, END.lean]]);
const CREST: readonly Pt[] = [[0, 2], [2, 2], [4, 2.25], [6, 2.42], [8, 2.45], [JOIN, END.power]];
const BELLY: readonly Pt[] = [[0, 2], [0.5, 2.3], [1.4, 2.6], [3, 2.4], [JOIN, 2]];

/** The hull at (u, d): the height and the real half width. */
function hull(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / edgeAt(CREST, d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  const y = WAIST(d);
  if (u <= 2) { const y0 = SHOULDER(d); return [y0 + (y - y0) * (u - 1), w * (lean + (1 - lean) * (u - 1))]; }
  const a = ((u - 2) * Math.PI) / 2, n = 2 / edgeAt(BELLY, d), f = d <= 1.15 ? 0 : FOLD(d);
  return [y - (y - LOW(d)) * Math.sin(a) ** n, f + (w - f) * Math.max(0, Math.cos(a)) ** n];
}
const hullAt = (u: number, d: number): Vec3 => { const p = hull(u, d); return [d, p[0], p[1] * KZ]; };

/** The skirt's three lines by t: [t, d, y, half width]. */
const FOLD_T: ReadonlyArray<readonly [number, number, number, number]> = [[0, 1.14, 0.56, 0], [0.3, 1.15, 0.565, 0.22], [0.6, 1.19, 0.575, 0.42], [0.95, 1.27, 0.595, 0.6], [1.3, 1.4, 0.635, 0.755], [1.7, 1.7, 0.67, 0.87], [2.2, 2.2, 0.71, 1.01], [2.6, 2.6, 0.75, 1.12], [3.05, 3.05, 0.795, 1.24], [3.8, 3.8, 0.88, 1.49], [4.6, 4.6, 0.95, 1.585], [5.5, 5.5, 0.985, W * BODY.wa], [JOIN, JOIN, 0.985, W * BODY.wa]];
const CHINE_T: ReadonlyArray<readonly [number, number, number, number]> = [[0, 1.13, 0.27, 0], [0.3, 1.14, 0.28, 0.25], [0.6, 1.17, 0.3, 0.47], [0.95, 1.24, 0.335, 0.66], [1.3, 1.37, 0.375, 0.79], [1.7, 1.67, 0.44, 0.94], [2.2, 2.2, 0.53, 1.12], [2.6, 2.6, 0.595, 1.25], [3.05, 3.05, 0.665, 1.36], [3.8, 3.8, 0.74, 1.51], [4.6, 4.6, 0.78, 1.6], [5.5, 5.5, 0.79, 1.64], [JOIN, JOIN, 0.79, 1.645]];
const EDGE_T: ReadonlyArray<readonly [number, number, number, number]> = [[0, 1.15, 0.235, 0], [0.3, 1.16, 0.24, 0.24], [0.6, 1.19, 0.255, 0.46], [0.95, 1.26, 0.265, 0.645], [1.3, 1.4, 0.275, 0.75], [1.7, 1.7, 0.285, 0.9], [2.2, 2.2, 0.3, 1.07], [2.6, 2.6, 0.3, 1.16], [3.05, 3.05, 0.3, 1.21], [3.8, 3.8, 0.3, 1.25], [5.5, 5.5, 0.3, 1.28], [JOIN, JOIN, 0.3, 1.28]];
const lineOf = (t: ReadonlyArray<readonly [number, number, number, number]>): ((x: number) => Vec3) => {
  const d = smooth(t.map((p): Pt => [p[0], p[1]])), y = smooth(t.map((p): Pt => [p[0], p[2]])), z = smooth(t.map((p): Pt => [p[0], p[3]]));
  return (x) => [d(x), y(x), z(x)];
};
const F = lineOf(FOLD_T), L = lineOf(CHINE_T), E = lineOf(EDGE_T);
/** How far the skirt bulges out between the chine and its edge: the cars' rounded skirts, nearly flat at the front. */
const BULGE: readonly Pt[] = [[0, 0], [1.3, 0.01], [2.6, 0.03], [5, 0.07], [JOIN, 0.07]];
/** The skirt at (v, t): d, height, real half width. */
function skirt(v: number, t: number): Vec3 {
  const a = v <= 1 ? F(t) : L(t), b = v <= 1 ? L(t) : E(t), k = v <= 1 ? v : v - 1;
  const out = v <= 1 ? 0 : edgeAt(BULGE, t) * 4 * k * (1 - k);
  // the fold curls into the flare
  const sag = v <= 1 ? -0.03 * 4 * k * (1 - k) * Math.min(1, t / 1.3) * Math.max(0, Math.min(1, (5 - t) / 2)) : 0;
  // its top edge stands a little inside the hull, so that no gap opens between them
  const tuck = Math.max(0, 1 - v * 8);
  return [a[0] + (b[0] - a[0]) * k + tuck * 0.03 * Math.max(0, 1 - t / 1.3), a[1] + (b[1] - a[1]) * k + tuck * 0.012, a[2] + (b[2] - a[2]) * k + out + sag - tuck * 0.02 * Math.min(1, t)];
}
export const skirtAt = (v: number, t: number): Vec3 => { const p = skirt(v, t); return [p[0], p[1], p[2] * KZ]; };

const HULL_ROWS: readonly number[] = [0, 0.012, 0.04, 0.09, 0.16, 0.25, 0.37, 0.52, 0.7, 0.9, 1.15, 1.25, 1.4, 1.7, 2.05, 2.45, 2.85, 3.3, 3.8, 4.35, 4.95, 5.6, 6.3, 7.05, 7.9, 8.8, JOIN];
const HULL_COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.5, 2, 2.2, 2.4, 2.6, 2.8, 3];
const SKIRT_ROWS: readonly number[] = [0, 0.3, 0.6, 0.95, 1.3, 1.7, 2.2, 2.6, 3.05, 3.5, 4, 4.6, 5.5, 7.6, JOIN];
export const SKIRT_COLS: readonly number[] = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];


// ---------------------------------------------------------------------------
// the paint on the hull [u, d], traced in photo-crh380cl-5618 and -5603 and laid on the surface

/** The canopy's edge from the crown over the cab down to its lower corner, and its foot on the grille back to the centre line. */
const CANOPY_TOP: readonly Pt[] = [[-0.01, 6.0], [0.1, 5.9], [0.2, 5.68], [0.3, 5.36], [0.37, 5.06], [0.45, 4.58], [0.5, 3.99], [0.535, 3.5], [0.56, 3.05], [0.572, 2.74]];
const CANOPY_FOOT: readonly Pt[] = [[0.572, 2.74], [0.52, 2.6], [0.5, 2.35], [0.45, 2.0], [0.37, 1.69], [0.25, 1.42], [0.13, 1.32], [-0.01, 1.28]];
/** The windscreen proper, a lens of clearer glass low in the canopy, in its black rim. */
const SCREEN: readonly Pt[] = [[-0.01, 3.1], [0.06, 3.11], [0.17, 3.15], [0.28, 3.17], [0.39, 3.22], [0.455, 3.25], [0.482, 3.0], [0.478, 2.7], [0.455, 2.35], [0.4, 2.0], [0.3, 1.67], [0.2, 1.49], [0.08, 1.4], [-0.01, 1.38]];
const RIM_TOP: readonly Pt[] = [[-0.01, 3.25], [0.12, 3.22], [0.26, 3.24], [0.37, 3.3], [0.47, 3.4], [0.54, 3.44]];
/** The silver grille under the glass: its foot from the canopy's corner to the centre line. */
const GRILLE_FOOT: readonly Pt[] = [[0.605, 2.56], [0.597, 2.35], [0.582, 1.99], [0.548, 1.6], [0.5, 1.35], [0.4, 1.04], [0.25, 0.86], [0.1, 0.765], [-0.01, 0.745]];
/** The lamp's black outline: the round lamp in its front lobe, the headlamp behind, a pointed tail rising back. */
const LAMP: readonly Pt[] = [[0.652, 3.52], [0.655, 3.2], [0.658, 2.75], [0.655, 2.32], [0.647, 2.08], [0.65, 1.95], [0.672, 1.9], [0.705, 1.93], [0.745, 2.05], [0.77, 2.22], [0.768, 2.36], [0.755, 2.48], [0.782, 2.72], [0.788, 2.95], [0.755, 3.2], [0.7, 3.42]];
const CAB_WINDOW: readonly Pt[] = [[0.806, 3.31], [0.835, 2.83], [0.94, 3.05], [0.954, 3.57]];
/** The lounge's window: its top edge from the front corner back, its foot by height [d, y]. */
const LOUNGE_TOP: readonly Pt[] = [[0.8, 3.48], [0.797, 3.83], [0.795, 4.2], [0.8, 4.63], [0.812, 5.1], [0.84, 5.74], [0.878, 6.5], [0.905, 7.15], [0.959, 8.27]];
const LOUNGE_Y = smooth([[3.74, 1.705], [4.1, 1.745], [4.6, 1.802], [5.1, 1.862], [5.7, 1.92], [6.45, 1.945], [7.3, 1.954], [8.29, 1.95]]);
const PANES: readonly Pt[] = [[3.4, 4.56], [5.08, 6.46], [7.18, 8.23]];
/** The blue band's two edges by height [d, y], from its point under the lamp to the cars' own level. */
const BAND_HIGH = smooth([[2.36, 1.36], [2.7, 1.42], [3, 1.475], [3.5, 1.565], [4, 1.648], [4.5, 1.713], [5, 1.773], [5.5, 1.82], [6, 1.85], [6.6, 1.866], [JOIN, 1.866]]);
const BAND_LOW = smooth([[2.36, 1.352], [2.7, 1.392], [3, 1.435], [3.5, 1.505], [4, 1.575], [4.5, 1.64], [5, 1.695], [5.5, 1.735], [6, 1.76], [6.6, 1.772], [JOIN, 1.77]]);

/** The hull as its flat facets stand between two rows. */
function facetY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < HULL_ROWS.length && HULL_ROWS[i + 1]! < d) i++;
  while (j + 2 < HULL_COLS.length && HULL_COLS[j + 1]! < u) j++;
  const [d0, d1, u0, u1] = [HULL_ROWS[i]!, HULL_ROWS[i + 1]!, HULL_COLS[j]!, HULL_COLS[j + 1]!], a = (d - d0) / (d1 - d0), b = (u - u0) / (u1 - u0);
  const [p, q, v, w] = [hull(u0, d0)[0], hull(u1, d0)[0], hull(u1, d1)[0], hull(u0, d1)[0]];
  // the cell's two triangles meet on its diagonal
  return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
}
/** u at height y on the side at d. */
function uAt(y: number, d: number): number {
  let [a, b] = [0.3, 3];
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facetY(c, d) > y) a = c; else b = c; }
  return (a + b) / 2;
}
/** A line given by height, in chart points at every row and thirds between. */
const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0, ...HULL_ROWS.flatMap((d, i) => (i + 1 < HULL_ROWS.length ? [0, 1 / 3, 2 / 3].map((k) => d + (HULL_ROWS[i + 1]! - d) * k) : [d])).filter((d) => d > d0 + 0.06 && d < d1 - 0.06), d1];
  return ds.map((d): Pt => [uAt(y(d), d), d]);
};
const LOUNGE_FOOT: readonly Pt[] = level(LOUNGE_Y, 3.74, 8.29).reverse();

/** u on a line at d. */
const onLine = (pts: readonly Pt[], d: number): number => edgeAt([...pts].sort((a, b) => a[1] - b[1]).map((p): Pt => [p[1], p[0]]), d);
const pane = ([d0, d1]: Pt): Pt[] => {
  const top = LOUNGE_TOP.filter((p) => p[1] > d0 + 0.05 && p[1] < d1 - 0.05), foot = LOUNGE_FOOT.filter((p) => p[1] > Math.max(3.9, d0 + 0.05) && p[1] < d1 - 0.05);
  const t = (d: number): Pt => [onLine(LOUNGE_TOP, d) + 0.022, d], f = (d: number): Pt => [uAt(LOUNGE_Y(d) + 0.03, d), d];
  // the front pane's leading edge leans with the window's own
  const lead: Pt[] = d0 < 3.6 ? [f(3.84), t(3.6)] : [f(d0), t(d0)];
  return [...lead, ...top.filter((p) => p[1] > lead[1]![1] + 0.05).map((p) => t(p[1])), t(d1), f(d1), ...foot.filter((p) => p[1] > lead[0]![1] + 0.05).map((p) => f(p[1]))];
};
/** A round lamp on the hull: r metres round [u, d]. */
const disc = (u: number, d: number, r: number, n = 10): Pt[] => {
  const a = hull(u - 0.02, d), b = hull(u + 0.02, d), per = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.04;
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / per, d + Math.sin(t) * r * 1.15]; });
};

const HULL_FIELDS: readonly Field[] = [
  { mat: "screen", outline: SCREEN },
  { mat: "cabMask", outline: [...RIM_TOP, ...CANOPY_TOP.slice(8), ...CANOPY_FOOT.slice(1)] },
  { mat: "canopy", outline: [...CANOPY_TOP, ...CANOPY_FOOT.slice(1)] },
  { mat: "grille", outline: [...[...CANOPY_FOOT].reverse(), ...GRILLE_FOOT] },
  { mat: "lampRed", outline: disc(0.703, 2.13, 0.085) },
  { mat: "lampHead", outline: disc(0.712, 2.72, 0.12) },
  { mat: "lens", outline: shrunk(LAMP, 0.86) },
  { mat: "lampRim", outline: LAMP },
  { mat: "cabGlass", outline: shrunk(CAB_WINDOW, 0.9) },
  { mat: "rubber", outline: CAB_WINDOW },
  ...PANES.map((p): Field => ({ mat: "cabGlass", outline: pane(p) })),
  { mat: "rubber", outline: [...LOUNGE_TOP, ...LOUNGE_FOOT] },
  { mat: "blue", outline: [...level(BAND_HIGH, 2.36, JOIN), ...level(BAND_LOW, 2.45, JOIN).reverse()] },
];

// ---------------------------------------------------------------------------
// the bogie's bay under the nose

/** The opening round the leading bogie [v, t]: slanting forward to the skirt's edge, its rear corner round. */
const CUT: readonly Pt[] = [[2.06, 2.68], [1.7, 2.83], [1.4, 3.02], [1.2, 3.27], [1.12, 3.6], [1.1, 4.7], [1.11, 5.5], [1.13, 6.4], [1.2, 6.95], [1.35, 7.25], [1.6, 7.45], [2.06, 7.72]];
const BAY: Pt = [2.6, 7.75];
const SKIRT_FIELDS: readonly Field[] = [
  { mat: HOLE, outline: CUT },
];

/** The skirts' inside round an opening: a dark liner, the sheet's edge, the walls across the car and the ceiling between the skirts. */
export function drawBay(m: MeshBuilder, X: At, at: (v: number, t: number) => Vec3, rows: readonly number[], cut: readonly Pt[], [t0, t1]: Pt): void {
  const T = 0.035, rim: Pt[] = [];
  // the opening's edge as far as the skirt goes, and the skirt's own lower edge on to the walls
  cut.forEach((p, i) => {
    if (p[0] <= 2) rim.push(p);
    if (i + 1 >= cut.length) return;
    const q = cut[i + 1]!;
    if ((p[0] - 2) * (q[0] - 2) < 0) rim.push([2, p[1] + ((q[1] - p[1]) * (2 - p[0])) / (q[0] - p[0])]);
  });
  rim.unshift([2, t0]);
  rim.push([2, t1]);
  const inner = (v: number, t: number): Vec3 => { const p = at(v, t); return [p[0], p[1], p[2] - T]; };
  const e = Math.sign(X(0) - X(1)), all = [...new Set([t0, ...rows.filter((t) => t > t0 && t < t1), t1])];
  const on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("under", [a, b, c, a, c, d], n);
  m.scope("bay", () => {
    const liner = cutSkin({ rows: all, cols: () => [0, 0.5, 1, 1.5, 2], at: inner }, "under", [{ mat: HOLE, outline: cut }]).get("under") ?? [];
    for (const s of [1, -1]) {
      for (let i = 0; i < liner.length; i += 3) m.facets("under", [on(liner[i]!, s), on(liner[i + 1]!, s), on(liner[i + 2]!, s)], [0, 0, -s]);
      for (let i = 0; i + 1 < rim.length; i++) {
        const [a, b] = [rim[i]!, rim[i + 1]!], [p, q, r, w] = [at(a[0], a[1]), at(b[0], b[1]), inner(b[0], b[1]), inner(a[0], a[1])];
        // facing into the opening
        const mid: Vec3 = a[0] === 2 && b[0] === 2 ? [p[0], -1, p[2]] : [(t0 + t1) / 2, 0.35, p[2]], u = sub(mid, p), n = cross(sub(q, p), sub(w, p)), f = n[0] * u[0] + n[1] * u[1] + n[2] * u[2] < 0 ? -1 : 1;
        quad(on(p, s), on(q, s), on(r, s), on(w, s), [-e * n[0] * f, n[1] * f, s * n[2] * f]);
      }
    }
    for (const [t, w] of [[t0, -1], [t1, 1]] as const) for (let v = 0; v < 2; v += 0.5) {
      const a = at(v, t), b = at(v + 0.5, t);
      quad(on(a, 1), on(a, -1), on(b, -1), on(b, 1), [w * e, 0, 0]);
    }
    for (let i = 0; i + 1 < all.length; i++) { const a = at(0, all[i]!), b = at(0, all[i + 1]!); quad(on(a, 1), on(b, 1), on(b, -1), on(a, -1), [0, -1, 0]); }
  });
}
/** The floor plate between the skirts' lower edges. */
export function drawFloor(m: MeshBuilder, X: At, at: (v: number, t: number) => Vec3, rows: readonly number[]): void {
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = at(2, rows[i]!), b = at(2, rows[i + 1]!), on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
    m.facets("under", [on(a, 1), on(b, 1), on(b, -1), ...(a[2] > 0 ? [on(a, 1), on(b, -1), on(a, -1)] : [])], [0, -1, 0]);
  }
}

// ---------------------------------------------------------------------------
// lines and characters on the skin

export type Place = (q: Pt, s: number, lift: number) => Vec3;
/** A chart's place on side s, lifted off the surface. */
export function placed(X: At, at: (u: number, d: number) => Vec3): Place {
  return (q, s, lift) => {
    const h = 0.01, p = at(q[0], q[1]), a = sub(at(q[0] + h, q[1]), at(q[0] - h, q[1])), b = sub(at(q[0], q[1] + h), at(q[0], Math.max(0, q[1] - h)));
    let n = cross(a, b);
    const l = Math.hypot(n[0], n[1], n[2]) || 1, f = n[2] * p[2] + n[1] * (p[1] - 1) - n[0] * 0.2 < 0 ? -1 : 1;
    n = [(n[0] / l) * f, (n[1] / l) * f, (n[2] / l) * f];
    return [X(p[0] + n[0] * lift), p[1] + n[1] * lift, s * (p[2] + n[2] * lift)];
  };
}
/** A line of chart points drawn w wide on both sides. */
export function rule(m: MeshBuilder, put: Place, mat: string, pts: readonly Pt[], w: number, lift = 0.004, sides: readonly number[] = [1, -1]): void {
  for (const s of sides) {
    const c = pts.map((p) => put(p, s, lift)), up = pts.map((p, i): Vec3 => sub(put(p, s, lift + 0.05), c[i]!));
    const edge = c.map((p, i): [Vec3, Vec3] => {
      const t = sub(c[Math.min(c.length - 1, i + 1)]!, c[Math.max(0, i - 1)]!), n = cross(t, up[i]!), l = (Math.hypot(n[0], n[1], n[2]) || 1) / (w / 2);
      return [[p[0] + n[0] / l, p[1] + n[1] / l, p[2] + n[2] / l], [p[0] - n[0] / l, p[1] - n[1] / l, p[2] - n[2] / l]];
    });
    for (let i = 0; i + 1 < c.length; i++) { const [a, b] = edge[i]!, [e, f] = edge[i + 1]!; m.facets(mat, [a, b, f, a, f, e], up[i]!); }
  }
}

/** The coupler hatch, one surface with the nose: only its seam, level across the top, round the side to its foot. */
const HATCH: readonly Pt[] = [[0, 0.195], ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map((way) => roundAt(1.385, way)), [0.715, 0.69], ...[[1.3, 0.748], [1.2, 0.815], [1.1, 0.868], [1, 0.918], [0.9, 0.945], [0.8, 0.97]].map(([y, d]): Pt => [uAt(y!, d!), d!]), ...curve([[2.6, 1.0], [2.7, 0.93], [2.755, 0.7], [2.82, 0.5], [3, 0.36]], 3)];
/** The joint between the nose's front part and the body, and the ledge's line behind it. */
const MODULE: readonly Pt[] = [[0.52, 1.36], [0.64, 1.35], [0.72, 1.37], [0.94, 1.39], [1.5, 1.4], [2.11, 1.39], [2.43, 1.37], [2.7, 1.38], [2.95, 1.4]];
const LEDGE: readonly Pt[] = level(() => 0.992, 1.4, 5.6);
/** The characters stand on the level line this high over the hatch, their middles this far apart round the nose. */
const NAME_Y = 1.555, NAME_PITCH = 0.5;

/** u where the hull is z wide (drawn) at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(c, d)[1] * KZ < z) a = c; else b = c; }
  return (a + b) / 2;
}
/** The chart place a way s round the nose from its middle on the level line at y. */
function roundAt(y: number, way: number): Pt {
  let d = 0.05, last: Vec3 | null = null, gone = 0, u = 0;
  while (d < 2) {
    if (TOP(d) > y) {
      let [a, b] = [0, 1];
      for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (hull(c, d)[0] > y) a = c; else b = c; }
      const q = hullAt(a, d);
      const step = last ? Math.hypot(q[0] - last[0], q[2] - last[2]) : q[2];
      if (gone + step >= way) return [a, d];
      gone += step;
      last = q;
      u = a;
    }
    d += 0.002;
  }
  return [u, d];
}
function characters(m: MeshBuilder, X: At): void {
  const put = placed(X, hullAt), H = 0.155;
  HEXIE.forEach((glyph, i) => {
    // seen from ahead they read from the train's right side to its left
    const at = ([x, y]: Pt): Vec3 => { const w = (1 - i) * NAME_PITCH - (x - 0.5) * (i === 1 ? 0.21 : 0.25); return put(roundAt(NAME_Y + (y - 0.5) * H, Math.abs(w)), w < 0 ? -1 : 1, 0.005); };
    for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) {
      const [p, q] = [stroke[k]!, stroke[k + 1]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(-(q[1] - p[1]) / l) * 0.045, ((q[0] - p[0]) / l) * 0.045];
      const c = ([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]] as Pt[]).map(at);
      m.facets("cabMask", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], [0, 1, 0]);
    }
  });
}

function lines(m: MeshBuilder, X: At, number: string): void {
  const on = placed(X, hullAt), sk = placed(X, skirtAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "hatchSeam", HATCH, 0.013, 0.012);
    rule(m, on, "seam", curve(MODULE, 2), 0.009);
    rule(m, on, "hatchSeam", LEDGE, 0.012);
    // the hatch's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.19, 0.14, 0.09, 0.045, 0.015, 0]) mid.push([d, TOP(d), 0]);
    for (const d of [0.015, 0.045, 0.09, 0.15, 0.22, 0.29, 0.36]) mid.push([d, LOW(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const [a, b] = [mid[i]!, mid[i + 1]!], n: Vec3 = [e * (b[1] - a[1]), 0, 0], y = b[0] - a[0], l = Math.hypot(n[0], y) || 1;
      const off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + (i < 5 ? 0.003 : -0.003), z];
      m.facets("hatchSeam", [off(a, 0.005), off(b, 0.005), off(b, -0.005), off(a, 0.005), off(b, -0.005), off(a, -0.005)], [e, (i < 5 ? 1 : -1) * (Math.abs(y) / l), 0]);
    }
    for (const line of [[[0.05, 1.3], [0.35, 1.22], [0.6, 1.14], [1, 1.12], [1.5, 1.12], [2, 1.12]], [[0.05, 3.06], [0.4, 3.06], [0.8, 3.04], [1.1, 2.98], [1.28, 3.0]], [[0, 4.83], [0.5, 4.83], [1.1, 4.83]], [[0, 6.4], [0.5, 6.4], [1.12, 6.4]], [[0, 7.85], [0.5, 7.85], [1, 7.85], [1.5, 7.85], [2, 7.85]], [[0, 9.4], [0.5, 9.4], [1, 9.4], [1.5, 9.4], [2, 9.4]]] as Pt[][]) rule(m, sk, "seam", line, 0.009);
  });
  // the dark panel behind the bogie on the left side, a small hatch on the right
  m.scope("panels", () => {
    rule(m, sk, "panelDark", [0.9, 1, 1.25, 1.5, 1.75, 1.86].map((v): Pt => [v, 8.73]), 0.54, 0.008, [-1]);
    rule(m, sk, "seam", [[0.95, 8.6], [1.35, 8.6], [1.35, 8.85], [0.95, 8.85], [0.95, 8.6]], 0.009, 0.004, [1]);
  });
  // the two flaps over the brake and water couplings ahead of the bogie, their fasteners
  m.scope("flaps", () => {
    for (const [u0, u1, d0, d1] of [[2.27, 2.63, 2.17, 2.35], [2.21, 2.53, 1.68, 1.855]] as const) rule(m, on, "seam", [[u0, d0], [u0, d1], [u1, d1], [u1, d0], [u0, d0]], 0.009);
    for (const p of [[2.36, 1.56], [2.36, 2.0], [2.42, 2.75]] as Pt[]) rule(m, on, "hatchSeam", [[p[0], p[1] - 0.018], [p[0], p[1] + 0.018]], 0.036);
    for (const p of [[0.55, 4.7], [0.55, 4.96], [0.6, 6.5], [0.6, 7.2], [0.58, 7.72], [0.6, 3.2], [0.6, 1.8]] as Pt[]) rule(m, sk, "hatchSeam", [[p[0], p[1] - 0.016], [p[0], p[1] + 0.016]], 0.032);
  });
  m.scope("louvres", () => {
    const top = curve(GRILLE_FOOT, 4), foot = curve(CANOPY_FOOT, 4), n = 17;
    // the ribs of the middle part; the ends are plain
    for (let i = 0; i < n; i++) {
      const z = 0.03 + i * 0.048, at = (pts: readonly Pt[]): Pt => { for (let k = pts.length - 1; k > 0; k--) { const [a, b] = [hull(Math.max(0, pts[k]![0]), pts[k]![1])[1] * KZ, hull(Math.max(0, pts[k - 1]![0]), pts[k - 1]![1])[1] * KZ]; if (z >= a && z <= b) { const t = (z - a) / (b - a || 1); return [Math.max(0, pts[k]![0]) + (Math.max(0, pts[k - 1]![0]) - Math.max(0, pts[k]![0])) * t, pts[k]![1] + (pts[k - 1]![1] - pts[k]![1]) * t]; } } return pts[0]!; };
      const [a, b] = [at(top), at(foot)], q = (t: number): Pt => { const d = a[1] + (b[1] - a[1]) * t; return [uAcross(d, z), d]; };
      rule(m, on, "slat", [q(0.1), q(0.5), q(0.9)], 0.014, 0.005);
    }
  });
  m.scope("characters", () => characters(m, X));
  m.scope("number", () => {
    const w = 0.068, gap = 0.028, h = 0.13, L = number.length * (w + gap) - gap;
    const tris = strokeText(number, 0, 0, h, w, gap, false, 0.02);
    for (const s of [1, -1]) {
      // it reads toward the nose on the right side (+z), away from it on the left
      const pts = tris.map(([a, v]): Vec3 => {
        const d = s * e > 0 ? 7.63 - (a / L) * 1.2 : 8.09 + (a / L) * 1.2, y = 1.35 + v;
        let [u0, u1] = [1.001, 2.6];
        for (let i = 0; i < 24; i++) { const c = (u0 + u1) / 2; if (hull(c, d)[0] > y) u0 = c; else u1 = c; }
        return on([(u0 + u1) / 2, d], s, 0.006);
      });
      m.facets("lettering", pts, [0, 0, s]);
    }
  });
}

/** The wiper across the windscreen, standing half raised toward the left side. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.5), p[1] + lift, z]; };
  m.scope("wiper", () => {
    const a = on(1.37, 0.02, 0.03), b = on(1.75, -0.29, 0.05), c = on(2.1, -0.41, 0.05);
    m.rod("wiperArm", a, b, 0.016, 5);
    m.rod("wiperArm", b, c, 0.013, 5);
    m.rod("wiperArm", on(1.62, -0.2, 0.015), on(2.62, -0.47, 0.02), 0.013, 4);
    m.prism("wiperArm", ngon(8, 0.045, 0, a[0], 0.02), a[1] - 0.04, a[1] + 0.02);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCrh380clNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("hull", () => putSkin(m, X, cutSkin({ rows: HULL_ROWS, cols: () => HULL_COLS, at: hullAt }, "white", HULL_FIELDS), WAIST));
    m.scope("skirt", () => {
      putSkin(m, X, cutSkin({ rows: SKIRT_ROWS, cols: () => SKIRT_COLS, at: skirtAt }, "white", SKIRT_FIELDS), (d) => (d < 1.6 ? 0.2 : 0.6));
      drawBay(m, X, skirtAt, SKIRT_ROWS, CUT, BAY);
      drawFloor(m, X, skirtAt, [...SKIRT_ROWS.filter((t) => t < BAY[0]), BAY[0]]);
      drawFloor(m, X, skirtAt, [BAY[1], JOIN]);
    });
    lines(m, X, number);
    wiper(m, X);
  });
}
