// The nose of the CRH3A (CRRC Changchun), from its tip to the joint ahead of the passenger door
// (docs/models/china-units-3.md). Measured with cameras fitted together to the four photographs of
// CRH3A-5238, 5244 and 5253 (assets/cr-crh3a/SOURCES.md): the shape's outlines in all four and the
// paint's edges, each followed in two to four of them, agree within about 3 cm. d metres run back
// from the tip, y up from the rail, z out from the centre line, the real 3.3 m width narrowed to 3.24 m.
//
// What makes it the CRH3A: a bulbous coupler cover set apart by its seam, hanging over a white skirt
// that hollows in and flares out again to a lip low over the rail; a compact windscreen that ends 4 m
// back, well ahead of the tail of the gold panel round the cab side window; angular lamp clusters.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the shoulder, 2 the
// widest height, 3 the seam over the skirt, 4 the centre line under the cover.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { crhBird, hexie } from "./cnCrh380aNose.ts";
import { between, cross, curve, dot, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The real half width, 1.65 m, narrowed to the gauge's 1.62 m. */
const K = 0.982;
/** The cars' section behind the nose; the kit's body ends at 0.96 m, the skirts under it are the model's own (HEM, cnCrh3aCar.ts). */
export const BODY = { W: 1.62, Y: 1.36, S: 2.9, C: 3.87, lean: 0.965, B: 0.96, A: 1.0, wa: 0.9995, wl: 0.999, roofPower: 2.6, arc: 8 } as const;
/** The section [y, half width] from there down to the skirt's edge. */
export const HEM: readonly Pt[] = [[0.98, 1.619], [0.65, 1.615], [0.5, 1.522], [0.35, 1.395], [0.28, 1.355]];
/** Where the nose ends: ahead of the passenger door. */
export const JOIN = 7.9;
/** The leading bogie's centre, and the top edge of the bays in the skirts. */
export const NOSE_BOGIE = 6.1;
export const BAY_Y = 0.67;
/** The paint along the sides: the blue line, the navy window band. */
export const SIDES = { stripe: [1.545, 1.685], band: [1.8, BODY.S] } as const;

/** The centre line over and under the tip, and the real half width. */
const TOP = smooth([[0, 1.0], [0.006, 1.047], [0.02, 1.085], [0.05, 1.14], [0.1, 1.215], [0.21, 1.315], [0.4, 1.45], [0.57, 1.555], [0.95, 1.71], [1.4, 1.97], [1.91, 2.345], [2.5, 2.62], [3.2, 2.98], [4.21, 3.335], [5, 3.54], [5.8, 3.71], [6.6, 3.8], [7.3, 3.86], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, 1.0], [0.006, 0.935], [0.02, 0.87], [0.05, 0.775], [0.1, 0.69], [0.2, 0.59], [0.32, 0.5], [0.5, 0.455], [0.85, 0.445], [JOIN, 0.445]]);
const HALF = smooth([[0, 0], [0.006, 0.11], [0.02, 0.19], [0.05, 0.295], [0.1, 0.415], [0.2, 0.565], [0.4, 0.75], [0.7, 0.915], [1.0, 1.055], [1.4, 1.2], [2.0, 1.38], [2.8, 1.5], [3.6, 1.6], [4.5, 1.645], [5.5, 1.65], [JOIN, 1.65]]);
const WAIST = smooth([[0, 1.0], [0.3, 1.13], [1, 1.14], [2, 1.2], [3, 1.21], [4.5, 1.25], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, 1.0], [0.05, 1.075], [0.1, 1.14], [0.3, 1.33], [0.75, 1.52], [1.3, 1.74], [1.9, 2.0], [2.8, 2.37], [3.7, 2.6], [4.7, 2.74], [6, 2.83], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder; the shoulder's half width over the widest. */
const CREST: readonly Pt[] = [[0, 2.5], [0.5, 3.0], [1.5, 2.75], [3, 2.9], [5, 2.85], [JOIN, BODY.roofPower]];
const LEAN: readonly Pt[] = [[0, 0.98], [0.5, 0.93], [1.3, 0.855], [2, 0.815], [3, 0.82], [4, 0.86], [5, 0.94], [6, 0.965], [JOIN, BODY.lean]];
/** The seam between the shell and the skirt under it, by d: its height and real half width. */
const SEAM_Y = smooth([[0.85, 0.49], [1.25, 0.51], [1.58, 0.58], [2.13, 0.7], [2.85, 0.815], [3.53, 0.905], [4.38, 0.965], [JOIN, 0.965]]);
const SEAM_Z = smooth([[0.85, 0.62], [1.02, 0.68], [1.25, 0.79], [1.58, 1.01], [2.13, 1.29], [2.85, 1.47], [3.53, 1.58], [4.38, 1.638], [5, 1.65], [JOIN, 1.65]]);
/** Behind this the underside is the skirt's; ahead of it the coupler cover closes underneath. */
const COVER_END = 1.02;

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d) * K, yw = WAIST(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = SHOULDER(d), q = 2 / edgeAt(CREST, d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * edgeAt(LEAN, d) * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d), t = u - 1, lean = edgeAt(LEAN, d); return [y + (yw - y) * t, w * (lean + (1 - lean) * Math.sin((t * Math.PI) / 2))]; }
  const yb = BOTTOM(d), front = d < 0.85;
  const ys = front ? yw - (yw - yb) * (0.86 + (0.075 * d) / 0.85) : SEAM_Y(d), zs = front ? 0.63 * w : SEAM_Z(d) * K;
  if (u <= 3) { const t = u - 2, r = 1 - t, yc = yw - (yw - ys) * 0.74; return [r * r * yw + 2 * r * t * yc + t * t * ys, (r * r + 2 * r * t) * w + t * t * zs]; }
  const t = u - 3, r = 1 - t, low = Math.min(ys, yb);
  return [r * r * ys + (1 - r * r) * low, r * r * zs + 2 * r * t * zs * 0.6];
}

const ROWS: readonly number[] = [0, 0.006, 0.02, 0.05, 0.1, 0.17, 0.27, 0.4, 0.55, 0.7, 0.85, COVER_END, 1.3, 1.6, 2, 2.45, 2.95, 3.5, 4.1, 4.7, 5.3, 6, 6.8, JOIN];
const COLS: readonly number[] = [0, 0.15, 0.3, 0.42, 0.53, 0.64, 0.76, 0.88, 1, 1.22, 1.45, 1.7, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.35, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

// ---------------------------------------------------------------------------
// the outlines: [z, d] on the front's top (real z), [d, y] on the sides

/** The windscreen with its black border: a level foot 2.4 m up, the rounded lower corner, the side up to its end 4 m back, the head. */
export const SCREEN: readonly Pt[] = [[0, 2.03], [0.5, 2.05], [0.76, 2.12], [0.86, 2.24], [0.885, 2.45], [0.91, 2.9], [0.93, 3.4], [0.925, 3.85], [0.88, 4.03], [0.73, 4.11], [0.4, 4.18], [0, 4.22]];
/** The lamp cluster from its blunt front end to its point 1.83 m back: the inner edge, the outer edge. */
const LAMP_IN: readonly Pt[] = [[0.565, 0.73], [0.555, 0.92], [0.565, 1.12], [0.62, 1.45], [0.75, 1.63], [0.95, 1.83]];
const LAMP_OUT: readonly Pt[] = [[0.565, 0.73], [0.74, 0.82], [0.785, 0.98], [0.85, 1.17], [0.93, 1.49], [0.95, 1.83]];
/** The roof lamps' dark window over the cab. */
const ROOF_LAMP: readonly Pt[] = [[0.3, 4.75], [0.46, 5.75]];
/** The coupler cover's seam seen from ahead [z, y], from the middle of its top round to the middle of its foot. */
const COVER: readonly Pt[] = [[0, 1.555], [0.3, 1.555], [0.48, 1.552], [0.65, 1.53], [0.8, 1.48], [0.88, 1.39], [0.94, 1.27], [0.96, 1.1], [0.945, 0.88], [0.885, 0.7], [0.79, 0.6], [0.62, 0.51], [0.43, 0.472], [0.22, 0.462], [0, 0.462]];
/** The gold panel round the cab side window, its point ahead and its tail up on the roof's edge: upper and lower edge. */
export const GOLD_TOP: readonly Pt[] = [[2.91, 2.26], [3.3, 2.47], [3.74, 2.7], [4.18, 2.89], [4.6, 3.035], [5.3, 3.17], [6.26, 3.3]];
export const GOLD_LOW: readonly Pt[] = [[2.91, 2.26], [3.23, 2.242], [3.55, 2.175], [3.9, 2.15], [4.27, 2.215], [4.56, 2.36], [4.88, 2.64], [5.18, 2.91], [5.57, 3.11], [6.26, 3.3]];
/** The cab side window in its black rim. */
const CAB_TOP: readonly Pt[] = [[3.735, 2.5], [3.755, 2.66], [3.81, 2.74], [3.95, 2.79], [4.4, 2.915], [4.495, 2.92], [4.545, 2.84], [4.585, 2.5]];
const CAB_LOW: readonly Pt[] = [[3.735, 2.5], [3.74, 2.28], [3.775, 2.212], [3.86, 2.208], [4.45, 2.335], [4.555, 2.385], [4.585, 2.5]];
/** The blue line, its point 1.6 m back, and the flag up from it to a tip 2 m up. */
const ARM: readonly Pt[] = [[1.62, 1.44], [2.04, 1.71], [2.45, 2.0]];
const NOTCH: Pt = [2.04, 1.58];
const LINE_TOP: readonly Pt[] = [NOTCH, [2.6, 1.643], [3.6, 1.688], [4.9, 1.688], [JOIN, SIDES.stripe[1]]];
const LINE_LOW: readonly Pt[] = [[1.62, 1.44], [2.05, 1.49], [2.8, 1.538], [3.8, 1.555], [4.9, 1.55], [JOIN, SIDES.stripe[0]]];
/** The window band's rounded front end. */
const BAND_TOP: readonly Pt[] = [[5.37, 1.8], [5.52, 2.01], [5.7, 2.22], [6.08, 2.54], [6.35, 2.69], [6.58, 2.78], [6.95, 2.86], [7.4, 2.895], [JOIN, SIDES.band[1]]];
/** The body's joint across the nose, from the skirt's rear corner up over the roof. */
const JOINT: readonly Pt[] = [[4.38, 0.965], [4.7, 1.38], [5.1, 1.85], [5.55, 2.42], [5.97, 2.97], [6.25, 3.22], [6.45, 3.4], [6.62, 3.55], [6.75, 3.68]];

/** The two service hatches behind the cover, d from front to rear. */
const HATCHES: readonly Pt[] = [[1.31, 1.885], [2.17, 2.83]];

const HOLE = "hole";
/** A line with two more points on each of its stretches. */
const fine = (t: readonly Pt[]): Pt[] => t.flatMap((p, i): Pt[] => {
  if (i + 1 >= t.length) return [p];
  const q = t[i + 1]!;
  return [p, [p[0] + (q[0] - p[0]) / 3, p[1] + (q[1] - p[1]) / 3], [p[0] + ((q[0] - p[0]) * 2) / 3, p[1] + ((q[1] - p[1]) * 2) / 3]];
});
/** Real [z, d] places over the shoulder in the chart. */
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z * K), d]);
const zero = (p: Pt): Pt => [0, p[1]];

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): PaintField[] {
  const grown = (t: readonly Pt[], other: readonly Pt[], k: number, c: Pt): Pt[] => CHART.side(t.map(([d, y]): Pt => [c[0] + (d - c[0]) * k, c[1] + (y - c[1]) * k]), other.map(([d]): Pt => [c[0] + (d - c[0]) * k, 0]));
  const cab = (k: number): Pt[][] => strip(grown(CAB_TOP, CAB_LOW, k, [4.16, 2.56]), grown(CAB_LOW, CAB_TOP, k, [4.16, 2.56]));
  const rim = above(curve(SCREEN)), glass = above(curve(SCREEN.map(([z, d]): Pt => [z * 0.945, 3.14 + (d - 3.14) * 0.955])));
  const [lampIn, lampOut] = [above(LAMP_IN), above(LAMP_OUT)];
  const inset = (a: readonly Pt[], b: readonly Pt[], k: number): Pt[] => a.map((p, i): Pt => [p[0] + (b[i]![0] - p[0]) * k, p[1] + (b[i]![1] - p[1]) * k]);
  // a lamp's round, the cluster's slope drawn back along d
  const disc = (z: number, d: number, r: number): Pt[] => above(Array.from({ length: 12 }, (_, i): Pt => { const w = (i / 12) * 2 * Math.PI; return [z + r * Math.sin(w), d + r * 0.95 * Math.cos(w)]; }));
  const roofLamp = (g: number): Pt[] => above(ROOF_LAMP.map(([z, d], i): Pt => [z - g, d + (i ? -g : g)]));
  const [lo, hi] = [COVER_END, JOIN], rows = ROWS.filter((d) => d >= lo && d <= hi);
  const [goldTop, goldLow] = [curve(GOLD_TOP), curve(GOLD_LOW)], over = [6.8, 6.83, 6.85].map((d, i): Pt => [0.45 - 0.22 * i, d]);
  const armFront = ARM.filter((p) => p[0] <= NOTCH[0] + 1e-9), armBack = ARM.filter((p) => p[0] >= NOTCH[0] - 1e-9);
  const lineAt: Pt = [NOTCH[0], edgeAt(LINE_LOW, NOTCH[0])];
  return [
    { mat: HOLE, parts: [[[3, lo], [4, lo], [4, hi], [3, hi]]] },
    // two red lights in the cluster's blunt end, the round headlight behind them
    { mat: "lampRed", parts: [disc(0.68, 1.03, 0.065), disc(0.625, 0.89, 0.04)] },
    { mat: "lampHead", parts: [disc(0.76, 1.42, 0.065)] },
    { mat: "lampRing", parts: [disc(0.76, 1.42, 0.1), disc(0.68, 1.03, 0.085)] },
    { mat: "lampLens", parts: between(inset(lampIn, lampOut, 0.05), inset(lampIn, lampOut, 0.95)) },
    { mat: "trim", parts: between(lampIn, lampOut) },
    { mat: "screenGlass", parts: between(glass, glass.map(zero)) },
    { mat: "trim", parts: between(rim, rim.map(zero)) },
    { mat: "roofGlass", parts: between(roofLamp(0.03), roofLamp(0.03).map(zero)) },
    { mat: "trim", parts: between(roofLamp(0), roofLamp(0).map(zero)) },
    { mat: "seam", parts: line(COVER.map(([z, y]) => CHART.ofFront(z * K, y)), 0.018, 1.1) },
    { mat: "cabGlass", parts: cab(0.92) },
    { mat: "trim", parts: cab(1) },
    // the joints cut into the paint: the body's, up from the skirt's rear corner over the roof; the bonnet's, under the windscreen, round the corner and down to the skirt; the service hatches
    { mat: "seam", parts: [...line([...curve(JOINT, 3).map((q) => CHART.ofSide(q)), ...over], 0.016, 1.1), ...line([...above(fine([[0, 1.985], [0.4, 1.99], [0.7, 2.03], [0.85, 2.1]])), ...fine([[2.15, 2.36], [2.1, 2.1], [2.07, 1.75], [2.01, 1.3], [2.12, 0.72]]).map((q) => CHART.ofSide(q))], 0.012, 1.1),
      ...HATCHES.flatMap(([a, b]) => [[[a, 0.94], [b, 0.94]], [[b, 0.94], [b, 1.425]], [[a, 1.425], [b, 1.425]], [[a, 0.94], [a, 1.425]]].flatMap((q) => line(fine(q as Pt[]).map((t) => CHART.ofSide(t)), 0.011, 1.1)))] },
    { mat: "gold", parts: strip(CHART.side(goldTop, goldLow), CHART.side(goldLow, goldTop)) },
    { mat: "stripe", parts: [...strip(CHART.side(armFront), CHART.side([LINE_LOW[0]!, lineAt])),
      ...strip(CHART.side(armBack), CHART.side([NOTCH, [2.45, 1.998]])),
      ...strip(CHART.side(LINE_TOP), CHART.side([lineAt, ...LINE_LOW.filter((p) => p[0] > NOTCH[0] + 1e-9)]))] },
    { mat: "band", parts: strip(CHART.side(curve(BAND_TOP)), CHART.side([[5.37, SIDES.band[0]], [JOIN, SIDES.band[0]]])) },
    { mat: "seam", parts: strip(rows.map((d): Pt => [2.965, d]), rows.map((d): Pt => [3, d])) },
  ];
}

// ---------------------------------------------------------------------------
// the skirt under the seam

/** The crease where the skirt's hollow side meets its lip, and the lip's lower edge, by d: height and real half width. */
const CREASE_Y: readonly Pt[] = [[1.05, 0.42], [2.2, 0.352], [3.3, 0.302], [4.02, 0.255]];
const CREASE_Z: readonly Pt[] = [[1.05, 0.6], [1.3, 0.69], [2.2, 0.8], [3.3, 0.99], [4.02, 1.2]];
const LIP_Y: readonly Pt[] = [[1.1, 0.22], [4, 0.235]];
const LIP_Z: readonly Pt[] = [[1.1, 0.68], [1.4, 0.81], [1.77, 0.92], [2.94, 1.09], [4, 1.235]];
/** Across the front, under the coupler cover: the lip's upper and its lower edge [d, y, real z]. */
const FRONT: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0.9, 0.475, 0, 0.8, 0.2, 0], [0.92, 0.475, 0.22, 0.825, 0.2, 0.23], [0.97, 0.475, 0.41, 0.9, 0.21, 0.42], [1.02, 0.475, 0.54, 1.0, 0.215, 0.58], [1.05, 0.42, 0.6, 1.1, 0.22, 0.68],
];
/** The skirt's side, t from its front (0) to the bogie bay (1), v from the seam (0) to the crease (1): hollow ahead, bellied out to the cars' own section at the bay. */
export function skirtAt(t: number, v: number): Vec3 {
  const ds = COVER_END + (4.38 - COVER_END) * t, dc = 1.05 + 2.97 * t;
  const k = Math.max(0, (t - 0.55) / 0.45), bow = 4 * v * (1 - v) * (-0.05 + 0.225 * k * k * (3 - 2 * k));
  const [y0, z0, y1, z1] = [SEAM_Y(ds), SEAM_Z(ds), edgeAt(CREASE_Y, dc), edgeAt(CREASE_Z, dc)];
  return [ds + (dc - ds) * v, y0 + (y1 - y0) * v, (z0 + (z1 - z0) * v + bow) * K];
}
const T_ROWS: readonly number[] = [0, 0.08, 0.18, 0.3, 0.43, 0.56, 0.69, 0.8, 0.9, 1];
const V_ROWS: readonly number[] = [0, 0.2, 0.42, 0.68, 1];

function skirt(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  const put = (mat: string, s: number, p: readonly Vec3[], n: Vec3): void => {
    const [a, b, c, d] = p.map((q): Vec3 => [X(q[0]), q[1], s * q[2]]) as [Vec3, Vec3, Vec3, Vec3];
    for (const t of [[a, b, c], [a, c, d]] as const) {
      const f = cross(sub(t[1], t[0]), sub(t[2], t[0]));
      if (Math.hypot(f[0], f[1], f[2]) < 1e-7) continue;
      const k = dot(f, [n[0] * e, n[1], n[2] * s]) < 0 ? -1 : 1;
      m.facets(mat, [t[0], t[1], t[2]], [f[0] * k, f[1] * k, f[2] * k]);
    }
  };
  const lip = (t: number): Vec3 => { const d = 1.1 + 2.9 * t; return [d, edgeAt(LIP_Y, d), edgeAt(LIP_Z, d) * K]; };
  const [n, r] = [T_ROWS.length, V_ROWS.length];
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < n; i++) {
        const [t0, t1] = [T_ROWS[i]!, T_ROWS[i + 1]!];
        for (let j = 0; j + 1 < r; j++) put("body", s, [skirtAt(t0, V_ROWS[j]!), skirtAt(t1, V_ROWS[j]!), skirtAt(t1, V_ROWS[j + 1]!), skirtAt(t0, V_ROWS[j + 1]!)], [0.2, -0.1, 1]);
        put("body", s, [skirtAt(t0, 1), skirtAt(t1, 1), lip(t1), lip(t0)], [0.3, 0.6, 1]);
        const [p, q] = [lip(t0), lip(t1)];
        put("under", s, [p, q, [q[0], q[1], 0], [p[0], p[1], 0]], [0, -1, 0]);
      }
      for (let i = 0; i + 1 < FRONT.length; i++) {
        const [a, b] = [FRONT[i]!, FRONT[i + 1]!];
        const [p, q, u, w]: [Vec3, Vec3, Vec3, Vec3] = [[a[0], a[1], a[2] * K], [b[0], b[1], b[2] * K], [b[3], b[4], b[5] * K], [a[3], a[4], a[5] * K]];
        put("body", s, [p, q, u, w], [1, 0.2, 0.6]);
        put("under", s, [w, u, [u[0], u[1], 0], [w[0], w[1], 0]], [0, -1, 0]);
      }
    }
    // the corner between the cover's underside, the skirt's front edge and the lip
    for (const s of [1, -1]) { const u: Vec3 = [COVER_END, 0.475, 0.54 * K]; put("body", s, [skirtAt(0, 0), skirtAt(0, 1), u, u], [1, -0.5, 0.3]); }
    // the joint down through the lip behind the front piece
    for (const s of [1, -1]) {
      const o = (p: Vec3, d: number): Vec3 => [p[0] + d, p[1] + 0.004, p[2] + 0.006], [a, b] = [skirtAt(0.06, 1), lip(0.002)];
      put("seam", s, [o(a, -0.008), o(a, 0.008), o(b, 0.008), o(b, -0.008)], [0.3, 0.6, 1]);
    }
    // the wall across the train at the bogie bay, down the skirt's own rear edge
    const edge = [...V_ROWS.map((v) => skirtAt(1, v)), lip(1)];
    for (let i = 0; i + 1 < edge.length; i++) {
      const [p, q] = [edge[i]!, edge[i + 1]!];
      for (const s of [1, -1]) put("under", s, [p, q, [q[0], q[1], 0], [p[0], p[1], 0]], [-1, 0, 0]);
    }
  });
}

/** The leading bogie's bay: the hem under the seam back to the join, its thickness, the ceiling. */
function bay(m: MeshBuilder, X: At): void {
  const T = 0.05, roofY = 0.95, z = 1.62, zl = edgeAt([[0.65, 1.615], [0.98, 1.619]], BAY_Y), front = 4.24;
  const quad = (mat: string, p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets(mat, [p, q, r, p, r, t], n);
  m.scope("bogie bay", () => {
    for (const s of [1, -1]) {
      const z0 = SEAM_Z(4.38) * K;
      quad("body", [X(4.38), 0.965, s * z0], [X(5), 0.965, s * z], [X(5), BAY_Y, s * zl], [X(front), BAY_Y, s * zl], [0, 0, s]);
      quad("body", [X(5), 0.965, s * z], [X(JOIN), 0.965, s * z], [X(JOIN), BAY_Y, s * zl], [X(5), BAY_Y, s * zl], [0, 0, s]);
      quad("under", [X(front), BAY_Y, s * zl], [X(JOIN), BAY_Y, s * zl], [X(JOIN), BAY_Y, s * (zl - T)], [X(front), BAY_Y, s * (zl - T)], [0, -1, 0]);
      quad("under", [X(4.3), roofY, s * (zl - T)], [X(JOIN), roofY, s * (zl - T)], [X(JOIN), BAY_Y, s * (zl - T)], [X(front), BAY_Y, s * (zl - T)], [0, 0, -s]);
    }
    quad("under", [X(4.3), roofY, z - T], [X(JOIN), roofY, z - T], [X(JOIN), roofY, T - z], [X(4.3), roofY, T - z], [0, -1, 0]);
  });
}

// ---------------------------------------------------------------------------
// what lies on the skin

/** A line of width `w` through points, its bends mitred, as triangles. */
function ribbon(p: readonly Pt[], w: number): Pt[] {
  const side = (i: number, k: number): Pt => {
    const [a, b, c] = [p[Math.max(0, i - 1)]!, p[i]!, p[Math.min(p.length - 1, i + 1)]!];
    const n = (q: Pt, t: Pt): Pt => { const l = Math.hypot(t[0] - q[0], t[1] - q[1]) || 1; return [(q[1] - t[1]) / l, (t[0] - q[0]) / l]; };
    const [f, g] = [i ? n(a, b) : n(b, c), i + 1 < p.length ? n(b, c) : n(a, b)], h = 1 + f[0] * g[0] + f[1] * g[1];
    return [b[0] + ((f[0] + g[0]) / h) * k, b[1] + ((f[1] + g[1]) / h) * k];
  };
  const out: Pt[] = [];
  for (let i = 0; i + 1 < p.length; i++) { const [a, b, c, d] = [side(i, w / 2), side(i, -w / 2), side(i + 1, -w / 2), side(i + 1, w / 2)]; out.push(a, b, c, a, c, d); }
  return out;
}
/** The bold letters CRH as triangles: `h` tall, `w` wide, `pitch` apart, the strokes `t` wide, from u = 0 with the foot at v = 0. */
function crh(h: number, w: number, pitch: number, t: number): Pt[] {
  const [a, b, lo, hi, r, y] = [t / 2, w - t / 2, t / 2, h - t / 2, 0.065, h * 0.46];
  const c = ribbon([[b, h * 0.68], [b, hi - r], [b - r, hi], [a + r, hi], [a, hi - r], [a, lo + r], [a + r, lo], [b - r, lo], [b, lo + r], [b, h * 0.32]], t);
  const bow = ribbon([[t, hi], [b - r, hi], [b, hi - r * 0.8], [b, y + r * 0.8], [b - r, y], [t, y]], t), leg = ribbon([[w * 0.5, y - t / 2], [w * 0.88, 0]], t);
  const post = (u: number): Pt[] => ribbon([[u, 0], [u, h]], t);
  const at = (p: readonly Pt[], u: number): Pt[] => p.map((q): Pt => [q[0] + u, q[1]]);
  return [...c, ...at([...post(a), ...bow, ...leg], pitch), ...at([...post(a), ...post(b), ...ribbon([[t, h / 2], [w - t, h / 2]], t)], 2 * pitch)];
}

function details(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  /** A place over the front's top, real z signed. */
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z) * K), d, z < 0 ? -1 : 1, proud);
  const topDecal = (mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map(([z, d]) => onTop(z, d, proud)), [e * 0.5, 1, 0]);
  /** A thin line through chart places on side s. */
  const hair = (mat: string, s: number, pts: readonly Pt[], w: number, proud = 0.005): void => {
    const p = pts.map(([u, d]) => CHART.off(X, u, d, s, proud)), q = pts.map(([u, d]) => CHART.off(X, u, d, s, proud + 0.1)), tris: Vec3[] = [];
    const across = (i: number): Vec3 => {
      const a = sub(p[Math.min(p.length - 1, i + 1)]!, p[Math.max(0, i - 1)]!), c = cross(a, sub(q[i]!, p[i]!)), l = Math.hypot(c[0], c[1], c[2]) || 1;
      return [(c[0] / l) * w, (c[1] / l) * w, (c[2] / l) * w];
    };
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b, v, x] = [p[i]!, p[i + 1]!, across(i), across(i + 1)];
      const [a0, a1, b0, b1]: [Vec3, Vec3, Vec3, Vec3] = [[a[0] - v[0], a[1] - v[1], a[2] - v[2]], [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [b[0] - x[0], b[1] - x[1], b[2] - x[2]], [b[0] + x[0], b[1] + x[1], b[2] + x[2]]];
      tris.push(a0, a1, b1, a0, b1, b0);
    }
    const n = sub(q[0]!, p[0]!);
    m.facets(mat, tris, n);
  };
  const onSide = (t: readonly Pt[]): Pt[] => t.map((p) => CHART.ofSide(p));
  /** A convex panel [d, y] on side s. */
  const panel = (mat: string, s: number, pts: readonly Pt[], proud: number): void => {
    const at = onSide(pts).map(([u, d]) => CHART.off(X, u, d, s, proud)), tris: Vec3[] = [];
    for (let k = 1; k + 1 < at.length; k++) tris.push(at[0]!, at[k]!, at[k + 1]!);
    m.facets(mat, tris, [0, 0, s]);
  };
  const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

  // the cover's halves meet on the centre line, over the top, down the blunt front and under it
  m.scope("cover joint", () => {
    const run: Vec3[] = [], w = 0.006, tris: Vec3[] = [];
    for (const d of [0.55, 0.48, 0.4, 0.27, 0.17, 0.1, 0.05, 0.02, 0.006, 0]) run.push([X(d) + e * 0.004, TOP(d) + 0.003, 0]);
    for (const d of [0.006, 0.02, 0.05, 0.1, 0.17, 0.27]) run.push([X(d) + e * 0.004, BOTTOM(d) - 0.003, 0]);
    for (let i = 0; i + 1 < run.length; i++) {
      const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("seam", tris, [e, 0.2, 0]);
  });
  m.scope("locks", () => {
    // a pair at each service hatch's foot
    for (const s of [1, -1]) for (const [a, b] of HATCHES) for (const k of [0.27, 0.75]) { const d = a + (b - a) * k; panel("seam", s, [[d - 0.018, 1.0], [d, 0.982], [d + 0.018, 1.0], [d, 1.02]], 0.007); }
  });
  m.scope("front marks", () => {
    // the hatch under the windscreen, the grille's plate with its two louvred slots, the train's name
    for (const s of [1, -1]) {
      hair("seamSoft", s, above([[0, 1.7], [0.2, 1.7], [0.4, 1.7], [0.435, 1.84], [0.47, 1.975]]), 0.005);
      hair("seamSoft", s, above([[0, 1.335], [0.17, 1.335], [0.33, 1.34], [0.355, 1.45], [0.38, 1.565], [0.19, 1.57], [0, 1.57]]), 0.005);
    }
    for (const [d, w] of [[1.39, 0.25], [1.48, 0.27]] as const) for (const [mat, a, b, h, up] of [["seam", w, d, 0.045, 0.006], ["chrome", w - 0.015, d + 0.007, 0.012, 0.01], ["chrome", w - 0.015, d + 0.026, 0.012, 0.01]] as const) {
      const tris: Pt[] = [];
      for (const i of [-2, -1, 0, 1]) { const [p, q] = [(a * i) / 2, (a * (i + 1)) / 2]; tris.push([p, b], [q, b], [q, b + h], [p, b], [q, b + h], [p, b + h]); }
      topDecal(mat, tris, up);
    }
    topDecal("lettering", hexie(0.27, 0.43, 0.03).map(([u, v]): Pt => [-0.01 - u, 0.915 + v * 0.68]), 0.009);
  });
  // the wiper: twin arms from posts just right of the middle, up across the screen, one blade
  m.scope("wiper", () => {
    const run: Pt[] = [[-0.12, 2.25], [-0.3, 2.52], [-0.5, 2.8], [-0.7, 3.08]];
    for (const o of [0.05, -0.05]) {
      m.rod("wiperArm", onTop(0.08 + o, 1.93, -0.01), onTop(0.08 + o, 1.93, 0.085), 0.03, 8);
      m.rod("wiperArm", onTop(0.08 + o, 1.93, 0.075), onTop(-0.42 + o * 0.6, 2.66, 0.085), 0.014, 5);
    }
    m.rod("wiperArm", onTop(-0.44, 2.66, 0.085), onTop(-0.42, 2.68, 0.02), 0.018, 5);
    for (let i = 0; i + 1 < run.length; i++) m.rod("wiperArm", onTop(run[i]![0], run[i]![1], 0.022), onTop(run[i + 1]![0], run[i + 1]![1], 0.022), 0.014, 4);
  });
  // the railway's emblem and CRH on the band ahead of the door
  m.scope("wordmark", () => {
    const text = crh(0.32, 0.27, 0.35, 0.074);
    for (const s of [1, -1]) {
      const run = s * e < 0, at = (d: number, y: number): Vec3 => { const q = CHART.ofSide([d, y]); return CHART.off(X, q[0], d, s, 0.007); };
      m.facets("white", text.map(([u, v]) => at(run ? 6.69 + u : 7.67 - u, 2.07 + v)), [0, 0, s]);
      m.facets("white", crhBird().map(([u, v]) => at(6.55 - u * 0.86, 1.98 + v * 0.84)), [0, 0, s]);
    }
  });
  m.scope("side marks", () => {
    const n = 8;
    for (const s of [1, -1]) {
      // the bolts under the seam and along the hem, the door's grab rail, the lifting marks
      for (let i = 1; i < n; i++) { const p = skirtAt(i / n, 0.07); m.facets("seamSoft", [[X(p[0] - 0.014), p[1], s * (p[2] + 0.008)], [X(p[0] + 0.014), p[1], s * (p[2] + 0.008)], [X(p[0]), p[1] - 0.028, s * (p[2] + 0.006)]], [0, 0, s]); }
      panel("slot", s, rect(7.735, 7.835, 1.48, 1.75), 0.005);
      panel("chrome", s, rect(7.765, 7.805, 1.5, 1.73), 0.01);
      for (const d of [5.12, 7.1]) panel("slot", s, rect(d - 0.02, d + 0.02, 1.03, 1.12), 0.006);
      // the slanted vent low in the skirt and the small hatch behind it
      const on = (t: number, v: number, o: number): Vec3 => { const p = skirtAt(t, v); return [X(p[0]), p[1] - o * 0.25, s * (p[2] + o)]; };
      const slab = (mat: string, q: readonly Pt[], o: number): void => {
        const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [a, b, c, d] = [q[0]!, q[1]!, q[2]!, q[3]!], [f, g] = [mid(a, d), mid(b, c)];
        for (const r of [[a, b, g, f], [f, g, c, d]] as const) { const v = r.map((p) => on(p[0], p[1], o)); m.facets(mat, [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!], [0, -0.3, s]); }
      };
      slab("slot", [[0.676, 0.38], [0.708, 0.38], [0.74, 0.86], [0.708, 0.86]], 0.014);
      slab("seamSoft", [[0.728, 0.36], [0.79, 0.36], [0.808, 0.68], [0.746, 0.68]], 0.01);
      slab("body", [[0.734, 0.385], [0.785, 0.385], [0.801, 0.655], [0.751, 0.655]], 0.014);
      slab("slot", [[0.755, 0.41], [0.778, 0.41], [0.783, 0.5], [0.76, 0.5]], 0.018);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawCrh3aNose(m: MeshBuilder, X: At): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "body", HOLE));
    skirt(m, X);
    bay(m, X);
    details(m, X);
  });
}
