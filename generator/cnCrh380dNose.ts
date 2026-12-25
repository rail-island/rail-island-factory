// The nose of the CRH380D (Bombardier Sifang, the Zefiro 380), from its tip to the joint with the car's
// own section ahead of the passenger door (docs/models/china-units-2.md, "The CRH380D's body").
// Measured with eight cameras fitted together to the photographs in assets/cr-crh380d/ (SOURCES.md):
// 36 points of the paint and the seams, seven traced outlines, the surface fitted to both. The paint
// is given as it was traced in the photographs of 1514, 1527, 1530 and 1554 and laid on that surface.
//
// The whole section is one chart of d (metres behind the tip) and u round it: 0 the crown, 1 the
// shoulder, 2 the widest height, 3 the skirt's lower edge.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { strokeText } from "./strokeFont.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { LETTERS } from "./cnCrh3cCar.ts";
import { SWOOSH } from "./cnCrh380bCar.ts";
import { curve, cutSkin, HOLE, putSkin, smooth, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor, placed, rule, type Place } from "./cnCrh380clNose.ts";

/** The real 3.36 m width drawn 3.22 m (the gauge), and the fit's heights brought to the 4.1 m roof. */
const KZ = 0.9583, KY = 0.9785;
/** Where the nose ends: just ahead of the first door. */
export const JOIN = 11.6;
/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 5.2;

const R = [0, 0.04, 0.16, 0.4225, 0.9025, 1.69, 2.89, 4.41, 6.25, 8.41, 10.9];
/** A quantity by the root of d, so that the round tip keeps its shape. */
const table = (v: readonly number[]): ((d: number) => number) => { const f = smooth(v.map((x, i): Pt => [Math.sqrt(R[i]!), x])); return (d) => f(Math.sqrt(Math.max(0, d))); };
/** By d: the top line, the lower edge, the half width and the edge's, the widest height, the shoulder, the side's lean, the powers of the crown and the belly. */
const TOP = table([0.75, 0.95, 1.18, 1.432, 1.779, 2.127, 2.612, 3.135, 3.776, 4.12, 4.19].map((y) => y * KY));
const LOW = table([0.75, 0.628, 0.454, 0.33, 0.275, 0.29, 0.31, 0.3, 0.294, 0.289, 0.281].map((y) => y * KY));
const HALF = table([0, 0.252, 0.455, 0.7, 0.985, 1.245, 1.42, 1.56, 1.655, 1.68, 1.68].map((z) => z * KZ));
const FOOT = table([0, 0, 0, 0, 0.25, 0.808, 1.367, 1.452, 1.431, 1.385, 1.345].map((z) => z * KZ));
const WAIST = table([0.75, 0.75, 0.75, 0.76, 0.815, 0.92, 1.053, 1.218, 1.361, 1.475, 1.557].map((y) => y * KY));
const SHOULDER = table([0.75, 0.77, 0.8, 0.825, 0.86, 0.975, 1.298, 2.015, 2.655, 3.107, 3.212].map((y) => y * KY));
const LEAN = table([1, 1, 1, 0.997, 0.995, 0.992, 0.986, 0.98, 0.971, 0.96, 0.95]);
const CROWN = table([1.75, 1.73, 1.74, 1.75, 1.78, 2.04, 2.6, 3, 2.95, 2.4, 2.1]);
const BELLY = table([2.3, 2.3, 2.25, 2, 1.65, 1.8, 2.3, 2.46, 2.5, 2.5, 2.5]);

/** The hull at (u, d): the height and the half width. */
function hull(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), y0 = SHOULDER(d), y = WAIST(d);
  if (u <= 1) {
    // past the crown (u < 0) the other side's mirror image
    const a = (Math.abs(u) * Math.PI) / 2, q = 2 / CROWN(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, Math.sign(u) * w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) return [y0 + (y - y0) * (u - 1), w * (lean + (1 - lean) * (u - 1))];
  const a = ((u - 2) * Math.PI) / 2, n = 2 / BELLY(d), f = FOOT(d);
  return [y - (y - LOW(d)) * Math.sin(a) ** n, f + (w - f) * Math.max(0, Math.cos(a)) ** n];
}
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(u, d); return [d, p[0], p[1]]; };

/** The ledge the kit's body stands on; under it the skirts are the model's own. */
const LEDGE = 0.985;
const EDGE_U = 2 + (Math.asin(((WAIST(JOIN) - LEDGE) / (WAIST(JOIN) - LOW(JOIN))) ** (BELLY(JOIN) / 2)) * 2) / Math.PI;
/** The skirt under the ledge at (v, d): v 0 the ledge, 2 the lower edge. */
const uOf = (v: number): number => EDGE_U + (v / 2) * (3 - EDGE_U);
export const skirtAt = (v: number, d: number): Vec3 => hullAt(Math.min(3, uOf(v)), d);
/** The cars' section behind the nose, the one the nose's chart ends in. */
export const BODY = {
  W: HALF(JOIN), Y: WAIST(JOIN), S: SHOULDER(JOIN), C: TOP(JOIN), lean: LEAN(JOIN), B: 0.955, A: LEDGE,
  wa: hull(EDGE_U, JOIN)[1] / HALF(JOIN), wl: (hull(EDGE_U, JOIN)[1] / HALF(JOIN)) * 0.997, roofPower: CROWN(JOIN), arc: 8,
} as const;

const ROWS: readonly number[] = [0, 0.01, 0.035, 0.08, 0.15, 0.24, 0.36, 0.5, 0.68, 0.9, 1.15, 1.45, 1.8, 2.2, 2.65, 3.1, 3.6, 4.15, 4.75, 5.4, 6.1, 6.9, 7.7, 8.8, 10.2, JOIN];
const COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.5, 2, ...[0, 0.5, 1, 1.5, 2].map(uOf)];

// ---------------------------------------------------------------------------
// the paint [u, d]

/** The grey border's edge from the centre line's foot up the bonnet, along the cab and back over the roof to its point. */
const BORDER: readonly Pt[] = [[-0.01, 0.74], [0.06, 0.76], [0.17, 0.82], [0.26, 0.92], [0.31, 1.05], [0.327, 1.2], [0.325, 1.8], [0.345, 2.3], [0.37, 2.9], [0.395, 3.5], [0.41, 4.2], [0.425, 5], [0.445, 5.8], [0.46, 6.6], [0.465, 7.55]];
const CAP: readonly Pt[] = [[0.465, 7.55], [0.455, 8.3], [0.435, 9.1], [0.38, 9.9], [0.25, 10.35], [-0.01, 10.5]];
/** The seam behind the bonnet's black panel, running on down the side as the joint of the nose's front part. */
const HOOD: readonly Pt[] = [[-0.01, 2.03], [0.1, 2.08], [0.246, 2.17]];
const JOINT: readonly Pt[] = [...HOOD, [0.4, 2.33], [0.48, 2.48], [0.564, 2.65], [0.7, 2.66], [0.86, 2.7], [0.984, 2.76], [1.5, 2.76], [2, 2.75], [2.4, 2.72], [3, 2.7]];
const PANEL: readonly Pt[] = [[-0.01, 1.05], [0.06, 1.07], [0.15, 1.15], [0.235, 1.27], [0.255, 1.45], [0.255, 1.8], [0.246, 2.17]];
const CANOPY: readonly Pt[] = [[0.246, 2.17], [0.262, 2.5], [0.28, 3], [0.285, 3.8], [0.312, 4.4], [0.358, 4.95], [0.365, 5.3], [0.325, 5.65], [0.24, 6], [0.16, 6.3], [0.06, 6.9], [-0.01, 7.1]];
const SCREEN: readonly Pt[] = [[-0.01, 2.66], [0.19, 2.72], [0.236, 2.82], [0.25, 3.3], [0.258, 4], [0.285, 4.4], [0.32, 4.74], [0.2, 4.66], [-0.01, 4.62]];
const SKYLIGHT: readonly Pt[] = [[-0.01, 5.26], [0.1, 5.3], [0.105, 5.4], [0.072, 6.5], [0.06, 6.56], [-0.01, 6.54]];
/** The black dagger with the lamps and the cab's side window: its upper edge from the front point, its foot back to it. */
const DAGGER: readonly Pt[] = [
  [0.364, 1.12], [0.36, 1.35], [0.366, 1.72], [0.385, 2.05], [0.405, 2.5], [0.432, 3.05], [0.455, 3.55], [0.487, 4.3], [0.52, 4.75], [0.56, 5.22], [0.655, 5.66], [0.77, 6.08], [0.888, 6.54], [0.965, 6.95], [0.99, 7.15],
  [1.128, 6.15], [0.985, 5.6], [0.9, 5.05], [0.785, 4.42], [0.7, 3.88], [0.645, 3.45], [0.6, 3.02], [0.562, 2.64], [0.535, 2.26], [0.505, 1.9], [0.48, 1.66], [0.452, 1.43], [0.414, 1.24],
];
const HEADLAMP: readonly Pt[] = [[0.582, 3.24], [0.518, 3.17], [0.474, 3.04], [0.443, 2.8], [0.438, 2.46], [0.5, 2.58], [0.553, 2.76], [0.575, 3]];
const LEDS: readonly Pt[] = [[0.505, 2.46], [0.436, 2.3], [0.41, 2.02], [0.406, 1.76], [0.458, 1.88], [0.488, 2.1]];
/** The cab's side window in the dagger, its two panes. */
const CAB_PANES: ReadonlyArray<readonly Pt[]> = [
  [[0.51, 4.2], [0.545, 4.72], [0.59, 5.14], [0.75, 5.12], [0.88, 5.1], [0.785, 4.6], [0.72, 4.2]],
  [[0.61, 5.26], [0.7, 5.62], [0.8, 5.94], [0.96, 5.72], [0.905, 5.22], [0.77, 5.24]],
];
/** The blue stripe's edges by height, from its point low on the nose to the cars' own level. */
export const STRIPE: Pt = [1.645, 1.757];
const STRIPE_HIGH = smooth([[1.02, 0.978], [1.8, 1.213], [2.67, 1.4], [3.57, 1.545], [4.77, 1.682], [6, 1.725], [7.8, 1.73], [JOIN, STRIPE[1]]]);
const STRIPE_LOW = smooth([[1.02, 0.97], [1.8, 1.178], [2.67, 1.343], [3.57, 1.46], [4.77, 1.582], [6, 1.617], [7.8, 1.62], [JOIN, STRIPE[0]]]);
/** The window band and its panes. */
export const BAND: Pt = [1.865, 2.735];
export const PANE_Y: Pt = [1.95, 2.66];

/** The hull as its flat facets stand between two rows. */
function facetY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < u) j++;
  const d0 = ROWS[i]!, u0 = COLS[j]!, a = (d - d0) / (ROWS[i + 1]! - d0), b = (u - u0) / (COLS[j + 1]! - u0);
  const p = hull(u0, d0)[0], q = hull(COLS[j + 1]!, d0)[0], v = hull(COLS[j + 1]!, ROWS[i + 1]!)[0], w = hull(u0, ROWS[i + 1]!)[0];
  // the cell's two triangles meet on its diagonal
  return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
}
/** u at height y on the side at d. */
function uAt(y: number, d: number): number {
  let a = 0.3, b = 3;
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facetY(c, d) > y) a = c; else b = c; }
  return (a + b) / 2;
}
/** A line given by height, in chart points at every row and in six steps between. */
const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0];
  for (let i = 0; i + 1 < ROWS.length; i++) for (let j = 0; j < 6; j++) {
    const d = ROWS[i]! + ((ROWS[i + 1]! - ROWS[i]!) * j) / 6;
    if (d > d0 + 0.06 && d < d1 - 0.06) ds.push(d);
  }
  ds.push(d1);
  return ds.map((d): Pt => [uAt(y(d), d), d]);
};
/** A pane's rounded outline, grown by g. */
const pane = (d0: number, d1: number, g: number): Pt[] => {
  const r = 0.09, y0 = PANE_Y[0] - g, y1 = PANE_Y[1] + g, a = d0 - g, b = d1 + g, k = 0.3 * r;
  // the foremost pane's lower corner is cut by the band's edge
  const low: Pt[] = d0 < 8.2 ? [[a, 2.09 - g], [a + 0.36, y0]] : [[a, y0 + r], [a + k, y0 + k], [a + r, y0]];
  return ([...low, [b - r, y0], [b - k, y0 + k], [b, y0 + r], [b, y1 - r], [b - k, y1 - k], [b - r, y1], [a + r, y1], [a + k, y1 - k], [a, y1 - r]] as Pt[]).map(([d, y]): Pt => [uAt(y, d), d]);
};
/** A round lamp on the hull: r metres round [u, d]. */
const disc = (u: number, d: number, r: number, n: number): Pt[] => {
  const a = hullAt(u - 0.02, d), b = hullAt(u + 0.02, d), per = Math.hypot(a[1] - b[1], a[2] - b[2]) / 0.04;
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / per, d + Math.sin(t) * r * 1.1]; });
};

/** The opening round the leading bogie [height, d], and the bay behind it. */
const CUT_Y: readonly Pt[] = [[0.45, 3.72], [0.62, 3.93], [0.73, 4.18], [0.775, 4.48], [0.785, 5.95], [0.74, 6.33], [0.6, 6.68], [0.42, 6.87]];
const vAtNose = (y: number, d: number): number => { let a = 0, b = 2; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (skirtAt(c, d)[1] > y) a = c; else b = c; } return (a + b) / 2; };
const CUT: readonly Pt[] = [[2.06, 3.46], ...CUT_Y.map(([y, d]): Pt => [vAtNose(y, d), d]), [2.06, 6.98]];
const BAY: Pt = [3.3, 7.1];

const fields = (panes: readonly Pt[]): Field[] => [
  { mat: HOLE, outline: CUT.map(([v, d]): Pt => [uOf(v), d]) },
  { mat: "lampHead", outline: disc(0.52, 2.99, 0.085, 10) },
  { mat: "lens", outline: HEADLAMP },
  { mat: "ledLens", outline: LEDS },
  ...CAB_PANES.map((outline): Field => ({ mat: "cabGlass", outline })),
  { mat: "cabMask", outline: DAGGER },
  { mat: "screen", outline: SCREEN },
  { mat: "screen", outline: SKYLIGHT },
  { mat: "panelBlack", outline: [...PANEL, ...[...HOOD].reverse().slice(1)] },
  { mat: "canopy", outline: [...HOOD, ...CANOPY.slice(1)] },
  { mat: "border", outline: [...BORDER, [-0.01, 7.55]] },
  { mat: "cap", outline: [[-0.01, 7.55], ...CAP] },
  ...panes.flatMap((p): Field[] => [{ mat: "cabGlass", outline: pane(p[0], p[1], 0) }, { mat: "paneFrame", outline: pane(p[0], p[1], 0.022) }]),
  { mat: "darkField", outline: [[uAt(2.25, 6.73), 6.73], ...level(() => BAND[1], 7.87, JOIN), ...level(() => BAND[0], 8.55, JOIN).reverse()] },
  { mat: "blue", outline: [...level(STRIPE_HIGH, 1.02, JOIN), ...level(STRIPE_LOW, 1.1, JOIN).reverse()] },
];

// ---------------------------------------------------------------------------
// seams, lamps' dots, characters

/** The coupler hatch, one surface with the nose: only its seam, domed over the centre line and down the side to its foot. */
const HATCH: readonly Pt[] = [[0, 0.42], [0.054, 0.43], [0.3, 0.53], [0.42, 0.585], [0.53, 0.605], [0.64, 0.6], [0.8, 0.565], [1.25, 0.55], [2, 0.545], [2.42, 0.61], [2.7, 0.62], [3, 0.55]];
const FLAP: readonly Pt[] = [[0.672, 2.13], [0.655, 1.95], [0.642, 1.76], [0.658, 1.65], [0.74, 1.57], [0.838, 1.56], [0.862, 1.8], [0.892, 2.15], [0.84, 2.19], [0.74, 2.19], [0.69, 2.175], [0.672, 2.13]];

/** u where the hull is z wide at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(c, d)[1] < z) a = c; else b = c; }
  return (a + b) / 2;
}
/** A patch of paint [d, height] on side s, cut where the hull's columns fold. */
export function patch(m: MeshBuilder, put: Place, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, lift = 0.005): void {
  const a = uAt(y1, (d0 + d1) / 2), b = uAt(y0, (d0 + d1) / 2), us = [a, ...COLS.filter((u) => u > a + 0.01 && u < b - 0.01), b];
  for (let i = 0; i + 1 < us.length; i++) {
    const [p, q, r, t] = [put([us[i]!, d0], s, lift), put([us[i]!, d1], s, lift), put([us[i + 1]!, d1], s, lift), put([us[i + 1]!, d0], s, lift)];
    m.facets(mat, [p, q, r, p, r, t], [0, 0, s]);
  }
}
const strokeQuad = (p: Pt, q: Pt, t: number): Pt[] => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
  return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
};

/** The white characters on the bonnet's panel: read from ahead, from the train's right side to its left. */
function characters(m: MeshBuilder, put: Place): void {
  const W = 0.21, PITCH = 0.265, D0 = 1.6, H = 0.17;
  HEXIE.forEach((glyph, i) => {
    const at = ([x, y]: Pt): Vec3 => { const z = (1 - i) * PITCH - (x - 0.5) * W, d = D0 + y * H; return put([uAcross(d, Math.abs(z)), d], z < 0 ? -1 : 1, 0.005); };
    for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) {
      const c = strokeQuad(stroke[k]!, stroke[k + 1]!, 0.05).map(at);
      m.facets("letterWhite", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], [0, 1, 0]);
    }
  });
}

function lines(m: MeshBuilder, X: At, number: string): void {
  const on = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "hatchSeam", curve(HATCH, 2), 0.013, 0.006);
    rule(m, on, "seamDark", curve(JOINT.slice(0, 5), 2), 0.011, 0.006);
    rule(m, on, "hatchSeam", curve(JOINT.slice(5), 2), 0.013, 0.006);
    rule(m, on, "hatchSeam", FLAP, 0.011, 0.005);
    rule(m, on, "seamDark", curve([[0, 4.85], [0.168, 4.89], [0.28, 5], [0.4, 5.18]], 2), 0.012, 0.006);
    rule(m, on, "seamDark", [[0, 7.55], [0.125, 7.55], [0.25, 7.55], [0.375, 7.55], [0.465, 7.55]], 0.014, 0.006);
    // the service panel under the windscreen, the windscreen's and the roof light's rubber
    rule(m, on, "seamDark", [[0.206, 2.16], [0.25, 2.68], [0.13, 2.62], [0, 2.6]], 0.012, 0.005);
    rule(m, on, "rubber", [...SCREEN.slice(1), SCREEN[1]!].slice(0, 7), 0.02, 0.005);
    rule(m, on, "rubber", [[0, 2.66], [0.19, 2.72]], 0.02, 0.005);
    rule(m, on, "rubber", [[0, 4.62], [0.2, 4.66]], 0.02, 0.005);
    rule(m, on, "rubber", [[0, 5.26], ...SKYLIGHT.slice(1, 5), [0, 6.54]], 0.018, 0.005);
    // the ledge over the skirt, the skirt's joints behind the bogie
    rule(m, on, "hatchSeam", level(() => 0.95, 3.0, JOIN), 0.011, 0.005);
    for (const d of [7.8, 8.7, 9.7]) rule(m, on, "seam", [uAt(0.94, d), ...COLS.slice(12), 2.99].filter((u, i, a) => i === 0 || u > a[0]! + 0.02).map((u): Pt => [u, d]), 0.009, 0.005);
    // the hatch's two halves meet on the centre line
    const top = [0.42, 0.32, 0.22, 0.14, 0.08, 0.035, 0.01, 0], mid: Vec3[] = [...top.map((d): Vec3 => [d, TOP(d), 0]), ...[...top].reverse().slice(1).map((d): Vec3 => [d, LOW(d), 0])];
    for (let i = 0; i + 1 < mid.length; i++) {
      const a = mid[i]!, b = mid[i + 1]!, l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, nx = Math.abs(a[1] - b[1]) / l, ny = ((i + 1 < top.length ? 1 : -1) * Math.abs(a[0] - b[0])) / l;
      const off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * nx * 0.007, p[1] + ny * 0.007, z];
      m.facets("hatchSeam", [off(a, 0.0055), off(b, 0.0055), off(b, -0.0055), off(a, 0.0055), off(b, -0.0055), off(a, -0.0055)], [e * nx, ny, 0]);
    }
  });
  m.scope("lamps", () => {
    // the LEDs' rows across their lens
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) {
      const t = (k + 0.6 + (r % 2) * 0.4) / 8, w = (r + 0.7) / 4.4;
      const a: Pt = [0.406 + 0.03 * t, 1.77 + 0.53 * t], b: Pt = [0.445 + 0.06 * t, 1.84 + 0.61 * t], c: Pt = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
      rule(m, on, "ledDot", [[c[0], c[1] - 0.021], [c[0], c[1] + 0.021]], 0.036, 0.006);
    }
    // the headlamp unit's inner frame and the joint between it and the window
    rule(m, on, "cabMask", [[0.555, 2.87], [0.49, 2.85], [0.448, 2.83]], 0.016, 0.006);
  });
  m.scope("flaps", () => {
    for (const p of [[0.69, 1.7], [0.7, 2.08]] as Pt[]) rule(m, on, "hatchSeam", [[p[0], p[1] - 0.016], [p[0], p[1] + 0.016]], 0.032, 0.006);
    for (const s of [1, -1]) {
      // the hatch behind the joint, and two ribbed vents under the stripe
      for (const [a, b, y0, y1] of [[2.84, 2.85, 0.68, 0.86], [3.27, 3.28, 0.72, 0.89], [2.84, 3.28, 0.86, 0.87]] as const) patch(m, on, s, "seam", a, b, y0, y1);
      // (the vents on the right side alone)
      if (s * e > 0) for (const d of [5.95, 6.58]) {
        patch(m, on, s, "seam", d, d + 0.35, 1.31, 1.55, 0.004);
        for (let i = 0; i < 6; i++) patch(m, on, s, "ventDark", d + 0.03, d + 0.32, 1.33 + i * 0.036, 1.345 + i * 0.036, 0.008);
      }
    }
  });
  m.scope("characters", () => characters(m, on));
  m.scope("mark", () => {
    // the small white mark in the cab window's rear corner, its swoosh nearer the nose
    for (const s of [1, -1]) {
      const run = s * e < 0, k = 0.24, d0 = 6.17, w = 1.67 * k, at = (d: number, y: number): Vec3 => on([uAt(y, d), d], s, 0.005);
      LETTERS.forEach((pieces, i) => { for (const q of pieces) { const c = q.map(([u, v]) => at(run ? d0 + (i * 0.6 + u) * k : d0 + w - (i * 0.6 + u) * k, 2.655 + v * k)); for (let j = 1; j + 1 < c.length; j++) m.facets("letterWhite", [c[0]!, c[j]!, c[j + 1]!], [0, 0, s]); } });
      for (const blade of SWOOSH) for (let i = 0; i + 1 < blade.length; i++) {
        const a = blade[i]!, b = blade[i + 1]!, q = [[a[0], a[1]], [b[0], b[1]], [b[2], b[3]], [a[2], a[3]]].map(([d, y]) => at(5.97 + (d! - 21.75) * 0.17, 2.635 + (y! - 1.945) * 0.25));
        m.facets("letterWhite", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, s]);
      }
    }
  });
  m.scope("number", () => {
    const w = 0.075, gap = 0.03, h = 0.145, L = number.length * (w + gap) - gap, tris = strokeText(number, 0, 0, h, w, gap, false, 0.022);
    // it reads toward the nose on the right side (+z), away from it on the left
    for (const s of [1, -1]) m.facets("letterBlack", tris.map(([a, v]): Vec3 => { const d = s * e > 0 ? 5.73 - (a / L) * 1.02 : 4.71 + (a / L) * 1.02; return on([uAt(1.31 + v, d), d], s, 0.006); }), [0, 0, s]);
  });
}

/** The wiper across the windscreen, its arm half raised toward the left side. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.4), p[1] + lift, z]; };
  m.scope("wiper", () => {
    const a = on(2.62, 0.1, 0.05), b = on(3.2, -0.36, 0.07);
    m.prism("wiperArm", ngon(8, 0.05, 0, a[0], a[2]), a[1] - 0.08, a[1] + 0.02);
    m.rod("wiperArm", a, b, 0.02, 5);
    m.rod("wiperArm", on(2.78, -0.36, 0.025), on(3.72, -0.44, 0.025), 0.014, 4);
    m.rod("wiperArm", b, on(3.25, -0.4, 0.03), 0.014, 4);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip; `panes` the windows ahead of the door [d]. */
export function drawCrh380dNose(m: MeshBuilder, X: At, number: string, panes: readonly Pt[]): void {
  m.scope("nose", () => {
    m.scope("hull", () => putSkin(m, X, cutSkin({ rows: ROWS, cols: () => COLS, at: hullAt }, "white", fields(panes)), WAIST));
    m.scope("skirt", () => {
      drawBay(m, X, skirtAt, ROWS, CUT, BAY);
      drawFloor(m, X, skirtAt, [...ROWS.filter((d) => d < BAY[0]), BAY[0]]);
      drawFloor(m, X, skirtAt, [BAY[1], JOIN]);
    });
    lines(m, X, number);
    wiper(m, X);
  });
}
