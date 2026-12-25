// The nose of the CRH3C (Velaro CN, unit CRH3-037C), from its tip to the joint with the car's own section
// ahead of the passenger door (docs/models/china-units.md). Measured with cameras fitted together to four
// photographs (assets/cr-crh3c/SOURCES.md): 33 corners seen in two to four of them agree within about 1.2 px
// (1 - 2 cm); the outlines below are traced in them and laid on the surface. The real 3.265 m width is
// narrowed to 3.06 m in the gauge (KZ on every half width).
//
// The hull is a chart of d (metres behind the tip) and u round the section: 0 the crown, 1 the shoulder,
// 2 the widest height, 3 the ledge over the skirt, 4 the skirt's lower edge. Under it hangs the lip.
//
// The CRH380B has the same nose (cnCrh380bCar.ts); what differs on it is a NoseLook.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { HEXIE } from "./cnCrh3c.ts";
import { curve, cutSkin, HOLE, putSkin, smooth, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor, placed, rule } from "./cnCrh380clNose.ts";

/** Half widths are drawn at this share of the real ones. */
export const KZ = 0.937;
/** The cars' section behind the nose: the kit's body ends just under the ledge 0.96 m up; the skirts under it are the model's own. */
export const BODY = { W: 1.53, Y: 1.4, S: 2.9, C: 3.89, lean: 0.95, B: 0.93, A: 0.96, wa: 0.999, wl: 0.998, roofPower: 2.75, arc: 8 } as const;
/** Where the nose ends: just ahead of the first door. */
export const JOIN = 7.85;
/** The leading bogie's centre (d). */
export const NOSE_BOGIE = 4.75;

const TIP = 0.93, W = BODY.W / KZ;
/** By d: the top line, the lower one, the half width, the lower edge's, the ledge, the widest height, the shoulder. */
const TOP = smooth([[0, TIP], [0.005, 1.0], [0.037, 1.06], [0.11, 1.155], [0.216, 1.275], [0.31, 1.375], [0.45, 1.505], [0.637, 1.685], [0.85, 1.88], [0.96, 1.97], [1.061, 2.07], [1.15, 2.185], [1.24, 2.25], [1.434, 2.345], [1.7, 2.48], [2.13, 2.69], [2.57, 2.9], [3.0, 3.1], [3.44, 3.27], [3.88, 3.42], [4.32, 3.555], [4.77, 3.666], [5.22, 3.746], [5.67, 3.808], [6.13, 3.85], [6.8, 3.885], [JOIN, BODY.C]]);
const LOW = smooth([[0, TIP], [0.005, 0.865], [0.026, 0.8], [0.075, 0.725], [0.16, 0.65], [0.3, 0.575], [0.48, 0.51], [0.75, 0.445], [1.0, 0.41], [2.6, 0.405], [JOIN, 0.4]]);
const HALF = smooth([[0, 0], [0.01, 0.13], [0.04, 0.25], [0.1, 0.38], [0.25, 0.57], [0.45, 0.73], [0.7, 0.86], [1.0, 0.965], [1.25, 1.045], [1.8, 1.2], [2.4, 1.33], [3.2, 1.455], [4.2, 1.555], [5.4, 1.615], [6.8, W], [JOIN, W]]);
const KEEL = smooth([[0, 0], [0.75, 0], [0.95, 0.55], [1.25, 0.85], [1.8, 0.95], [2.6, 1.0], [JOIN, 1.1]]);
const LEDGE = smooth([[0, 0.8], [0.6, 0.83], [1.2, BODY.A], [JOIN, BODY.A]]);
const WAIST = smooth([[0, TIP], [0.5, 0.96], [1.25, 1.06], [2.4, 1.2], [4, 1.3], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, TIP], [0.4, 1.05], [1.0, 1.23], [2.1, 1.45], [3.2, 1.75], [4.5, 2.1], [6, 2.5], [JOIN, BODY.S]]);
const LEAN = smooth([[0, 1], [2, 0.985], [JOIN, BODY.lean]]);
/** The section's powers: over the shoulder, under the widest height. */
const CREST = smooth([[0, 2], [0.35, 3.4], [1, 2.5], [2.4, 2.5], [5, 2.55], [JOIN, BODY.roofPower]]);
const BELLY = smooth([[0, 2], [0.5, 2.2], [1.25, 2.4], [2.6, 2.5], [5, 3.4], [JOIN, 4.5]]);

/** The hull at (u, d): the height and the real half width. */
function hull(u: number, d: number): Pt {
  const w = HALF(d), lean = LEAN(d), yw = WAIST(d);
  if (u < 0) { const p = hull(-u, d); return [p[0], -p[1]]; }
  if (u > 4) return hull(4, d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, q = 2 / CREST(d), y0 = SHOULDER(d);
    return [y0 + (TOP(d) - y0) * Math.max(0, Math.cos(a)) ** q, w * lean * Math.sin(a) ** q];
  }
  if (u <= 2) {
    // round on the nose, straight like the cars' sides at the joint
    const y0 = SHOULDER(d), k = u - 1, t = (d / JOIN) ** 2, r = Math.sin((k * Math.PI) / 2) * (1 - t) + k * t;
    return [y0 + (yw - y0) * k, w * (lean + (1 - lean) * r)];
  }
  const yk = LOW(d), zk = KEEL(d), n = 2 / BELLY(d), s = Math.max(0, Math.min(1, (yw - LEDGE(d)) / Math.max(1e-6, yw - yk)));
  const aL = Math.asin(s ** (1 / n)), a = u <= 3 ? aL * (u - 2) : aL + (Math.PI / 2 - aL) * (u - 3);
  return [yw - (yw - yk) * Math.sin(a) ** n, zk + (w - zk) * Math.max(0, Math.cos(a)) ** n];
}
export const hullAt = (u: number, d: number): Vec3 => { const p = hull(u, d); return [d, p[0], p[1] * KZ]; };
/** The skirt alone, v 0 at the ledge and 2 at its lower edge, as the bays want it. */
export const skirtAt = (v: number, d: number): Vec3 => hullAt(3 + v / 2, d);

const ROWS: readonly number[] = [0, 0.01, 0.035, 0.08, 0.14, 0.22, 0.32, 0.45, 0.6, 0.78, 0.96, 1.08, 1.2, 1.4, 1.65, 1.95, 2.3, 2.65, 3.05, 3.5, 4.0, 4.5, 5.1, 5.7, 6.4, 7.1, JOIN];
const COLS: readonly number[] = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1, 1.33, 1.66, 2, 2.5, 3, 3.25, 3.5, 3.75, 4];

// ---------------------------------------------------------------------------
// the paint on the hull [u, d], traced in the photographs

/** The windscreen's oval: from the crown over the cab round its side to its foot. */
const OVAL: readonly Pt[] = [[-0.01, 3.77], [0.09, 3.73], [0.2, 3.68], [0.29, 3.61], [0.365, 3.49], [0.42, 3.31], [0.447, 3.08], [0.456, 2.8], [0.452, 2.5], [0.437, 2.2], [0.41, 1.93], [0.36, 1.69], [0.28, 1.48], [0.17, 1.33], [0.08, 1.27], [-0.01, 1.255]];
/** The clear lower pane inside it: its bowed top edge under the dark upper cover, then its foot in a narrow black rim. */
const PANE: readonly Pt[] = [[-0.01, 2.6], [0.1, 2.6], [0.2, 2.58], [0.29, 2.54], [0.36, 2.46], [0.41, 2.34], [0.417, 2.2], [0.392, 1.98], [0.345, 1.76], [0.27, 1.56], [0.17, 1.42], [0.08, 1.36], [-0.01, 1.345]];
/** A hairline of black between the cover and the pane. */
const PANE_RIM: readonly Pt[] = [[-0.01, 2.68], [0.1, 2.68], [0.2, 2.66], [0.3, 2.62], [0.38, 2.53], [0.425, 2.4], [0.4545, 2.6], [0.452, 2.5], [0.437, 2.2], [0.41, 1.93], [0.36, 1.69], [0.28, 1.48], [0.17, 1.33], [0.08, 1.27], [-0.01, 1.255]];
/** The grey collar's outer edge under the glass, from its point beside the glass to the centre line. */
const COLLAR: readonly Pt[] = [[0.452, 2.5], [0.482, 2.44], [0.489, 2.2], [0.487, 1.95], [0.479, 1.66], [0.455, 1.39], [0.4, 1.16], [0.28, 1.02], [0.14, 0.92], [-0.01, 0.88]];
/** The lounge's window by height [d, y]: its arc from the front corner to the level behind it, its foot; its front edge is straight. */
const LOUNGE_ARC = smooth([[2.056, 2.103], [2.21, 2.169], [2.414, 2.257], [2.72, 2.372], [3.03, 2.474], [3.34, 2.553], [3.65, 2.62], [4.06, 2.682], [4.47, 2.731], [4.9, 2.766], [5.32, 2.79], [5.74, 2.805], [6.39, 2.813], [7.7, 2.815]]);
const LOUNGE_Y = smooth([[2.336, 1.683], [2.6, 1.723], [2.906, 1.769], [3.213, 1.81], [3.522, 1.84], [3.832, 1.865], [4.247, 1.888], [4.666, 1.907], [5.3, 1.926], [5.943, 1.934], [7.7, 1.936]]);
/** The blue band's edges by height [d, y]: from its point low on the nose's flank to the cars' own level. */
export const BAND: Pt = [1.755, 1.858];
const BAND_HIGH = smooth([[1.125, 1.398], [1.69, 1.514], [2.19, 1.595], [2.7, 1.662], [3.21, 1.72], [3.62, 1.761], [4.25, 1.805], [5.3, 1.837], [6.4, 1.853], [JOIN, BAND[1]]]);
const BAND_LOW = smooth([[0.84, 1.303], [1.19, 1.342], [1.69, 1.422], [2.19, 1.502], [2.7, 1.56], [3.21, 1.617], [3.62, 1.657], [4.24, 1.697], [5.3, 1.735], [6.37, 1.752], [JOIN, BAND[0]]]);
/** The stroke rising back from the point: its front edge up, its rear edge down to the fork [d, y]. */
const STROKE_UP: readonly Pt[] = [[1.0, 1.433], [1.2, 1.575], [1.4, 1.72], [1.63, 1.87], [1.89, 2.012]];
const STROKE_DOWN: readonly Pt[] = [[1.645, 1.825], [1.42, 1.645]];

/** The hull as its flat facets stand between two rows. */
function facetY(u: number, d: number): number {
  let i = 0, j = 0;
  while (i + 2 < ROWS.length && ROWS[i + 1]! < d) i++;
  while (j + 2 < COLS.length && COLS[j + 1]! < u) j++;
  const [d0, d1, u0, u1] = [ROWS[i]!, ROWS[i + 1]!, COLS[j]!, COLS[j + 1]!], a = (d - d0) / (d1 - d0), b = (u - u0) / (u1 - u0);
  const [p, q, v, w] = [hull(u0, d0)[0], hull(u1, d0)[0], hull(u1, d1)[0], hull(u0, d1)[0]];
  return b >= a ? p + b * (q - p) + a * (v - q) : p + a * (w - p) + b * (v - w);
}
/** u at height y on the side at d. */
function uAt(y: number, d: number): number {
  let [a, b] = [0.2, 4];
  for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (facetY(c, d) > y) a = c; else b = c; }
  return (a + b) / 2;
}
/** A line given by height, in chart points at every row and thirds between. */
const level = (y: (d: number) => number, d0: number, d1: number): Pt[] => {
  const ds = [d0, ...ROWS.flatMap((d, i) => (i + 1 < ROWS.length ? [0, 1 / 3, 2 / 3].map((k) => d + (ROWS[i + 1]! - d) * k) : [d])).filter((d) => d > d0 + 0.05 && d < d1 - 0.05), d1];
  return ds.map((d): Pt => [uAt(y(d), d), d]);
};
type Pane = readonly [number, number, number, number];
const pane = ([t0, t1, f0, f1]: Pane, high: readonly Pt[], low: readonly Pt[]): Pt[] => {
  const topAt = (d: number): number => edgeAt(high.map((p): Pt => [p[1], p[0]]), d);
  const top = high.map((p) => p[1]).filter((d) => d > t0 + 0.06 && d < t1 - 0.06), foot = low.map((p) => p[1]).filter((d) => d > f0 + 0.06 && d < f1 - 0.06);
  return [...[t0, ...top, t1].map((d): Pt => [topAt(d) + 0.022, d]), ...[f1, ...foot, f0].map((d): Pt => [uAt(LOUNGE_Y(d) + 0.035, d), d])];
};
/** A round lamp on the hull: r metres round [u, d], `long` times as much down the slope. */
const disc = (u: number, d: number, r: number, n = 12, long = 1): Pt[] => {
  const per = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.04;
  const pu = per(hullAt(u - 0.02, d), hullAt(u + 0.02, d)), pd = per(hullAt(u, d - 0.02), hullAt(u, d + 0.02));
  return Array.from({ length: n }, (_, i): Pt => { const t = (i / n) * 2 * Math.PI; return [u + (Math.cos(t) * r) / pu, d + (Math.sin(t) * r * long) / pd]; });
};
const between = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** What a train's own nose has on this hull. */
export interface NoseLook {
  /** A lamp unit's corners [u, d]: top outer, foot outer, foot inner, top inner; and the line between its lens and its inner half. */
  readonly unit: readonly Pt[];
  readonly split: readonly Pt[];
  /** Its lamps' places in the unit (inUnit), and whether the inner half holds louvres; otherwise it is a plain panel and the lens is ribbed. */
  readonly white: Pt;
  readonly red: Pt;
  readonly louvred: boolean;
  /** The lounge window's rear edge, and its panes: the d of their front and rear edges along the top and along the foot. */
  readonly lounge: number;
  readonly panes: readonly Pane[];
  /** The bogie bay's outline [v, d] and its two ends. */
  readonly cut: readonly Pt[];
  readonly bay: Pt;
  /** The skirt's joints over the bay [d, their foot's height] and behind it, its fasteners [d, y], the two flaps' fronts. */
  readonly beamJoints: readonly Pt[];
  readonly skirtJoint: number;
  readonly fasteners: readonly Pt[];
  readonly flaps: readonly number[];
  /** The characters under the collar: their distance across, width, height, and the middle heights of the outer two and of the middle one. */
  readonly characters: readonly [number, number, number, number, number];
  /** The coupler's rod in its opening beside the hatch. */
  readonly rod: boolean;
}
/** A place in the lamp unit: x 0 at the lens's outer edge, 1 at the split, 2 at the unit's inner edge; y 0 at the top, 1 at the foot. */
const inUnit = (k: NoseLook, x: number, y: number): Pt => {
  const o = between(k.unit[0]!, k.unit[1]!, y), s = between(k.split[0]!, k.split[1]!, y), i = between(k.unit[3]!, k.unit[2]!, y);
  return x <= 1 ? between(o, s, x) : between(s, i, x - 1);
};
const cell = (k: NoseLook, x0: number, x1: number, y0: number, y1: number): Pt[] => [inUnit(k, x0, y0), inUnit(k, x1, y0), inUnit(k, x1, y1), inUnit(k, x0, y1)];

/** The paint in the order it lies: the first field over the ones after it. */
function fieldsOf(k: NoseLook): Field[] {
  const high = level(LOUNGE_ARC, 2.056, k.lounge), low = level(LOUNGE_Y, 2.336, k.lounge).reverse(), white = inUnit(k, k.white[0], k.white[1]), red = inUnit(k, k.red[0], k.red[1]);
  return [
    { mat: "screen", outline: PANE },
    { mat: "cabMask", outline: PANE_RIM },
    { mat: "canopy", outline: OVAL },
    { mat: "lampGrey", outline: disc(0, 1.0, 0.085, 14, 1.2) },
    { mat: "collar", outline: [...OVAL.slice(8), ...[...COLLAR].reverse()] },
    { mat: "lampHead", outline: disc(white[0], white[1], 0.076, 12, 1.25) },
    { mat: "lampRed", outline: disc(red[0], red[1], 0.084, 12, 1.25) },
    { mat: "lens", outline: cell(k, 0.075, 0.93, 0.045, 0.955) },
    { mat: "lampRim", outline: cell(k, 0, 1, 0, 1) },
    ...(k.louvred ? Array.from({ length: 8 }, (_, i): Field => ({ mat: "louvreDark", outline: cell(k, 1.12, 1.84, 0.05 + i * 0.113, 0.05 + i * 0.113 + 0.068) })) : []),
    ...k.panes.map((p): Field => ({ mat: "cabGlass", outline: pane(p, high, low) })),
    { mat: "darkField", outline: [...high, ...low] },
    { mat: "blue", outline: [...[...STROKE_UP].map(([d, y]): Pt => [uAt(y, d), d]), ...STROKE_DOWN.map(([d, y]): Pt => [uAt(y, d), d]), ...level(BAND_HIGH, 1.125, JOIN), ...level(BAND_LOW, 0.84, JOIN).reverse()] },
  ];
}

// ---------------------------------------------------------------------------
// the bay round the leading bogie, the lip under the coupler hatch

/** The beam over the bogie ends 0.706 m up; the skirt ahead of it slants forward to its edge, the one behind stands nearly upright. */
const BEAM = 0.706;
/** The skirt's place v at height y. */
export const bayAt = (y: number, d: number): number => (uAt(y, d) - 3) * 2;
const CUT: readonly Pt[] = [[2.06, 2.36], [2, 2.4], [bayAt(0.5, 2.55), 2.52], [bayAt(0.6, 2.65), 2.63], [bayAt(BEAM, 2.77), 2.77], ...[3.2, 3.8, 4.5, 5.3, 6.1, 6.7].map((d): Pt => [bayAt(BEAM, d), d]), [bayAt(BEAM, 7.13), 7.13], [bayAt(0.62, 7.17), 7.18], [bayAt(0.5, 7.17), 7.17], [2, 7.12], [2.06, 7.1]];

/** The CRH3C's own: louvres beside its lenses, the lounge window ending ahead of the join. */
export const CRH3C_LOOK: NoseLook = {
  unit: [[0.511, 0.945], [0.499, 0.367], [0.095, 0.318], [0.216, 0.73]], split: [[0.33, 0.775], [0.213, 0.327]],
  white: [0.47, 0.235], red: [0.52, 0.66], louvred: true,
  lounge: 7.7, panes: [[2.11, 2.86, 2.37, 3.08], [3.03, 3.83, 3.26, 3.83], [4.44, 5.84, 4.44, 5.84], [6.45, 7.64, 6.45, 7.64]],
  cut: CUT, bay: [2.3, 7.24],
  beamJoints: [[2.77, BEAM + 0.004], [4.05, BEAM + 0.004], [5.6, BEAM + 0.004]], skirtJoint: 7.27, fasteners: [[0.99, 0.775], [1.36, 0.84], [1.95, 0.84], [2.62, 0.835], [2.95, 0.835], [4.0, 0.83], [4.1, 0.83], [5.55, 0.83], [5.65, 0.83], [6.7, 0.85]], flaps: [1.48, 1.98],
  characters: [0.44, 0.29, 0.13, 1.835, 1.835], rod: true,
};

/** The lip's lines by t along its plan: [t, d, half width] of its foot; its top edge stands a little behind and inside. */
export type LipLine = ReadonlyArray<readonly [number, number, number, number]>;
const LIP: LipLine = [[0, 0.8, 0, 0.29], [0.25, 0.815, 0.24, 0.288], [0.5, 0.87, 0.47, 0.281], [0.75, 0.99, 0.66, 0.272], [1, 1.2, 0.8, 0.262], [1.3, 1.5, 0.895, 0.25], [1.6, 1.85, 0.945, 0.237], [2, 2.41, 0.975, 0.222]];
/** The lip along the line given: `top` its upper edge's height by d, `kz` its narrowing in the gauge. */
export function lip(m: MeshBuilder, X: At, line: LipLine = LIP, kz = KZ, top: (d: number) => number = () => 0.455): void {
  const N = line.length, H = [0, 0.35, 0.75, 1];
  // out and forward at the foot, hollow under the hull
  const at = (i: number, k: number): Vec3 => {
    const [, d, z, y] = line[i]!, h = H[k]!, a = line[Math.max(0, i - 1)]!, b = line[Math.min(N - 1, i + 1)]!, l = Math.hypot(b[1] - a[1], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[1] - a[1]) / l, inn = 0.075 * (1 - h) ** 1.6;
    return [d - nx * inn, top(d) + (y - top(d)) * h, Math.max(0, z - (i === 0 ? 0 : nz * inn)) * kz];
  };
  m.scope("lip", () => {
    const rows = new Map<string, Vec3[]>();
    const list: Vec3[] = [];
    for (let i = 0; i + 1 < N; i++) for (let k = 0; k + 1 < H.length; k++) {
      const [a, b, c, e] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
      list.push(a, b, c, a, c, e);
    }
    rows.set("white", list);
    putSkin(m, X, rows, () => 0.33);
    // its rear edge and its underside
    const e = Math.sign(X(0) - X(1)), on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
    for (let k = 0; k + 1 < H.length; k++) { const a = at(N - 1, k), b = at(N - 1, k + 1); m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [-e, 0, 0]); }
    for (let i = 0; i + 1 < N; i++) { const a = at(i, 3), b = at(i + 1, 3); m.facets("under", [on(a, 1), on(b, 1), on(b, -1), ...(a[2] > 0 ? [on(a, 1), on(b, -1), on(a, -1)] : [])], [0, -1, 0]); }
    // its bolts
    for (const s of [1, -1]) for (const i of [1, 3, 4, 5, 6]) {
      const a = at(i, 2), b = at(i + 1, 2), mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.03, (a[2] + b[2]) / 2], l = Math.hypot(b[0] - a[0], b[2] - a[2]), t: Pt = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], n: Pt = [-t[1], t[0]];
      const q = (u: number, y: number): Vec3 => [X(mid[0] + t[0] * u + n[0] * 0.012), mid[1] + y, s * (mid[2] + t[1] * u + n[1] * 0.012)];
      m.facets("hatchSeam", [q(-0.018, -0.018), q(0.018, -0.018), q(0.018, 0.018), q(-0.018, -0.018), q(0.018, 0.018), q(-0.018, 0.018)], [-e * n[0], 0, s * n[1]]);
    }
  });
}

// ---------------------------------------------------------------------------
// lines and characters on the skin

/** The coupler hatch's seam: level across the top, round the side, to the centre line under it. */
const HATCH: readonly Pt[] = [...curve([[0, 0.24], [0.25, 0.275], [0.5, 0.35]], 2), ...curve([[0.41, 1.325], [0.5, 1.28], [0.59, 1.2], [0.66, 1.1], [0.705, 1.0], [0.72, 0.9], [0.715, 0.8], [0.68, 0.7], [0.62, 0.62], [0.54, 0.575]], 2).map(([d, y]): Pt => [uAt(y, d), d]), [4, 0.42]];
/** The joint between the front module and the body. */
const MODULE: readonly Pt[] = curve([[0.41, 1.145], [0.545, 1.19], [0.66, 1.207], [0.77, 1.213], [0.98, 1.22], [1.5, 1.22], [2.5, 1.22], [3, 1.22], [3.5, 1.22], [3.98, 1.23]], 2);
const LEDGE_LINE: readonly Pt[] = level(() => BODY.A, 1.1, JOIN);

/** u where the hull is z wide (drawn) at d, over its shoulder. */
function uAcross(d: number, z: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (hull(c, d)[1] * KZ < z) a = c; else b = c; }
  return (a + b) / 2;
}
/** The place on the hull's upper half that a viewer straight ahead sees at (z, y). */
function facing(z: number, y: number): Pt {
  let [a, b] = [0.05, 1.6];
  for (let i = 0; i < 30; i++) { const d = (a + b) / 2, u = hull(1, d)[1] * KZ < z ? 1 : uAcross(d, z); if (u >= 1 || hull(u, d)[0] < y) a = d; else b = d; }
  const d = (a + b) / 2;
  return [uAcross(d, z), d];
}
/** "Hexie hao" under the collar: he over the train's right lamp unit, xie in the middle a little lower, hao over the left one. */
function characters(m: MeshBuilder, X: At, [pitch, w, H, y0, y1]: NoseLook["characters"]): void {
  const put = placed(X, hullAt);
  HEXIE.forEach((glyph, i) => {
    const at = ([x, y]: Pt): Vec3 => { const z = (1 - i) * pitch - (x - 0.5) * w; return put(facing(Math.abs(z), (i === 1 ? y1 : y0) + (y - 0.5) * H), z < 0 ? -1 : 1, 0.006); };
    for (const stroke of glyph) for (let k = 0; k + 1 < stroke.length; k++) {
      const [p, q] = [stroke[k]!, stroke[k + 1]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(-(q[1] - p[1]) / l) * 0.045, ((q[0] - p[0]) / l) * 0.055];
      const c = ([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]] as Pt[]).map(at);
      m.facets("cabMask", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!], [0, 1, 0]);
    }
  });
}

function lines(m: MeshBuilder, X: At, k: NoseLook): void {
  const on = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  m.scope("seams", () => {
    rule(m, on, "hatchSeam", HATCH, 0.012, 0.01);
    rule(m, on, "seam", MODULE, 0.01, 0.006);
    rule(m, on, "hatchSeam", LEDGE_LINE, 0.013, 0.006);
    // the hatch's two halves meet on the centre line
    const mid: Vec3[] = [];
    for (const d of [0.24, 0.14, 0.08, 0.035, 0.01, 0]) mid.push([d, TOP(d), 0]);
    for (const d of [0.01, 0.035, 0.08, 0.14, 0.22, 0.32, 0.43]) mid.push([d, LOW(d), 0]);
    for (let i = 0; i + 1 < mid.length; i++) {
      const [a, b] = [mid[i]!, mid[i + 1]!], y = b[0] - a[0];
      const off = (p: Vec3, z: number): Vec3 => [X(p[0]) + e * 0.006, p[1] + (i < 5 ? 0.003 : -0.003), z];
      m.facets("hatchSeam", [off(a, 0.005), off(b, 0.005), off(b, -0.005), off(a, 0.005), off(b, -0.005), off(a, -0.005)], [e * Math.abs(b[1] - a[1]), i < 5 ? Math.abs(y) : -Math.abs(y), 0]);
    }
    // the lamp unit's edge round its louvres or its plain panel, and the ribs of a lens without louvres beside it
    rule(m, on, k.louvred ? "seam" : "hatchSeam", [inUnit(k, 1, 0), inUnit(k, 2, 0), inUnit(k, 2, 1), inUnit(k, 1, 1)], 0.008, 0.005);
    if (!k.louvred) for (let i = 0; i < 7; i++) rule(m, on, "lensRib", [inUnit(k, 0.1, 0.12 + i * 0.13), inUnit(k, 0.9, 0.12 + i * 0.13)], 0.007, 0.005);
    // the narrow panel with the upper lamp
    rule(m, on, "hatchSeam", [[0.056, 1.24], [0.052, 1.12], [0.049, 1.0], [0.046, 0.9]], 0.01, 0.006);
    // the collar's joint
    rule(m, on, "seam", [[0.445, 2.0], [0.488, 2.12]], 0.008, 0.006);
  });
  const quad = (u0: number, u1: number, d0: number, d1: number): Pt[] => [[u0, d0], [u0, d1], [u1, d1], [u1, d0], [u0, d0]];
  // the two flaps ahead of the bogie, the skirt's joints and its fasteners
  m.scope("flaps", () => {
    for (const d of k.flaps) { rule(m, on, "seam", quad(uAt(0.925, d), uAt(0.77, d), d, d + 0.18), 0.009, 0.006); rule(m, on, "hatchSeam", [[uAt(0.918, d + 0.09), d + 0.04], [uAt(0.918, d + 0.09), d + 0.14]], 0.02, 0.009); }
    for (const [d, y] of k.fasteners) rule(m, on, "hatchSeam", [[uAt(y, d), d - 0.017], [uAt(y, d), d + 0.017]], 0.034, 0.006);
    for (const [d, y0] of k.beamJoints) rule(m, on, "seam", [0.955, 0.88, 0.8, y0].map((y): Pt => [uAt(y, d), d]), 0.009, 0.006);
    rule(m, on, "seam", [3.02, 3.25, 3.5, 3.75, 3.98].map((u): Pt => [u, k.skirtJoint]), 0.009, 0.006);
  });
  m.scope("characters", () => characters(m, X, k.characters));
  if (!k.rod) return;
  // the coupler's rod in its small opening beside the hatch's joint
  m.scope("coupler rod", () => {
    const u = 3.97, d = 0.1;
    m.facets("louvreDark", (() => { const p = Array.from({ length: 8 }, (_, i): Vec3 => { const a = (i / 8) * 2 * Math.PI; return [X(0.075 + Math.sin(a) * 0.035) + e * 0.012, LOW(0.075 + Math.sin(a) * 0.035) - 0.004, -0.07 + Math.cos(a) * 0.05]; }), out: Vec3[] = []; for (let i = 1; i + 1 < 8; i++) out.push(p[0]!, p[i]!, p[i + 1]!); return out; })(), [e, -1, 0]);
    m.rod("wiperArm", [X(d + u * 0), 0.75, -0.06], [X(0.012), 0.66, -0.09], 0.014, 5);
  });
}

/** The jointed wiper standing upright beside the centre line, its blade on the clear pane. */
function wiper(m: MeshBuilder, X: At): void {
  const on = (d: number, z: number, lift: number): Vec3 => { const p = hullAt(uAcross(d, Math.abs(z)), d); return [X(p[0] - lift * 0.45), p[1] + lift, z]; };
  m.scope("wiper", () => {
    m.rod("wiperArm", on(1.23, -0.02, 0.03), on(1.62, -0.09, 0.06), 0.017, 5);
    m.rod("wiperArm", on(1.23, 0.05, 0.03), on(1.62, -0.05, 0.06), 0.013, 5);
    m.rod("wiperArm", on(1.62, -0.07, 0.06), on(2.02, 0.05, 0.04), 0.014, 5);
    m.rod("wiperArm", on(1.42, 0.06, 0.016), on(2.42, 0.05, 0.016), 0.014, 4);
    const f = on(1.22, 0.015, 0);
    m.prism("wiperArm", ngon(8, 0.07, 0, f[0], 0.015), f[1] - 0.03, f[1] + 0.035);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCrh3cNose(m: MeshBuilder, X: At, k: NoseLook = CRH3C_LOOK): void {
  m.scope("nose", () => {
    const upper: readonly Field[] = [...fieldsOf(k), { mat: HOLE, outline: k.cut.map(([v, d]): Pt => [3 + v / 2, d]) }];
    m.scope("hull", () => putSkin(m, X, cutSkin({ rows: ROWS, cols: () => COLS, at: hullAt }, "white", upper), WAIST));
    drawBay(m, X, skirtAt, ROWS, k.cut, k.bay);
    drawFloor(m, X, skirtAt, [...ROWS.filter((d) => d > 0.7 && d < k.bay[0]), k.bay[0]]);
    drawFloor(m, X, skirtAt, [k.bay[1], JOIN]);
    lip(m, X);
    lines(m, X, k);
    wiper(m, X);
  });
}
