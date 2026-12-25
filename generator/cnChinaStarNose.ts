// The nose of the DJJ2 China Star's power car, from its tip to the joint behind the cab's side window
// (docs/models/china-units-3.md). Measured with cameras fitted together to seven photographs of the
// two power cars (assets/cr-china-star/SOURCES.md): the outlines of the shape in six of them and the
// paint's edges, each followed in five or six, agree within about 4 cm. d metres run back from the
// tip, y up from the rail, z out from the centre line, the real 3.29 m width narrowed to 3.2 m.
//
// What makes it the China Star: the flat, broad "platypus" bill whose cap is set apart by a thin
// arched seam, over a teal skirt that flares out to a lip low over the rail; one wide windscreen
// inside a broad dark grey surround; under it the blue ending in one smooth bowl from side to side,
// with a clear centre lamp cover holding two reflectors, and on the white the almond lamp covers.
//
// The surface is a chart (noseChart.ts): u round the section is 0 the crown, 1 the shoulder, 2 the
// widest height, 3 the seam over the skirt, 4 the centre line under the bill.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { between, cross, curve, dot, line, NoseChart, smooth, strip, sub, type PaintField } from "./noseChart.ts";

type At = (d: number) => number;

/** The real half width, 1.645 m, narrowed to the model's 1.6 m. */
const K = 0.973;
/** The cars' section behind the nose; the skirts under it are the model's own (HEM, cnChinaStarCar.ts). */
export const BODY = { W: 1.6, Y: 1.3, S: 3.2, C: 3.95, lean: 0.978, B: 1.08, A: 1.12, wa: 0.9995, wl: 0.999, roofPower: 2.45, arc: 8 } as const;
/** The section [y, half width] from there down to the skirt's edge. */
export const HEM: readonly Pt[] = [[1.08, 1.5984], [0.94, 1.5975], [0.7, 1.588], [0.45, 1.53], [0.28, 1.43], [0.2, 1.355]];
/** Where the nose ends: behind the cab's side window and the number under it. */
export const JOIN = 6.6;
/** The paint along the sides: the teal foot's top, the blue's lower edge at the roof's gutter. */
export const TEAL_Y = 1.38;
export const BLUE_Y = BODY.S;
/** The bays in the skirts over the bogies: their top edge and ceiling, and where the leading one begins at its top. */
export const BAY_Y = 0.94;
export const BAY_ROOF = 1.075;
export const BAY_FRONT = 4.6;

/** The centre line over and under the tip, and the real half width. */
const TOP = smooth([[0, 0.92], [0.006, 0.962], [0.02, 0.998], [0.05, 1.04], [0.1, 1.085], [0.22, 1.155], [0.457, 1.27], [0.78, 1.51], [1.1, 1.688], [1.44, 1.853], [1.9, 2.058], [2.36, 2.31], [2.8, 2.6], [3.3, 3.02], [3.7, 3.39], [4.05, 3.635], [4.5, 3.8], [5.1, 3.91], [5.8, 3.945], [JOIN, BODY.C]]);
const BOTTOM = smooth([[0, 0.92], [0.006, 0.88], [0.02, 0.845], [0.05, 0.795], [0.1, 0.75], [0.22, 0.69], [0.45, 0.63], [0.8, 0.57], [1.2, 0.51], [JOIN, 0.5]]);
const HALF = smooth([[0, 0], [0.006, 0.09], [0.02, 0.165], [0.05, 0.265], [0.1, 0.385], [0.22, 0.6], [0.45, 0.9], [0.8, 1.21], [1.2, 1.33], [1.8, 1.44], [2.5, 1.525], [3.3, 1.595], [4.2, 1.64], [5.2, 1.645], [JOIN, 1.645]]);
const WAIST = smooth([[0, 0.92], [0.8, 0.955], [2, 1.11], [3.5, 1.28], [5, BODY.Y], [JOIN, BODY.Y]]);
const SHOULDER = smooth([[0, 0.922], [0.3, 0.938], [0.8, 0.975], [1.2, 1.09], [1.6, 1.33], [2, 1.6], [2.4, 1.82], [3, 2.14], [3.8, 2.47], [4.6, 2.74], [5.4, 3.09], [JOIN, BODY.S]]);
/** The superellipse's power over the shoulder; the shoulder's half width over the widest. */
const CREST: readonly Pt[] = [[0, 2], [0.8, 2.02], [1.2, 2.15], [1.6, 2.3], [2, 2.38], [3, 2.55], [4, 2.35], [5, 2.45], [JOIN, BODY.roofPower]];
const LEAN: readonly Pt[] = [[0, 1], [0.8, 0.998], [1.2, 0.984], [1.6, 0.95], [2, 0.908], [2.4, 0.875], [3, 0.838], [4, 0.848], [4.6, 0.895], [5.2, 0.955], [JOIN, BODY.lean]];
/** The line between the shell and the skirt under it, by d: its height and real half width. */
const SEAM_Y = smooth([[1.25, 0.535], [1.5, 0.505], [1.9, 0.5], [2.4, 0.54], [2.9, 0.62], [3.4, 0.72], [3.9, 0.83], [4.3, 0.905], [BAY_FRONT, BAY_Y], [JOIN, BAY_Y]]);
const SEAM_Z = smooth([[1.25, 0.845], [1.5, 1.0], [1.9, 1.16], [2.4, 1.29], [2.9, 1.4], [3.4, 1.49], [3.9, 1.57], [4.3, 1.625], [BAY_FRONT, 1.643], [JOIN, 1.643]]);
/** Behind this the underside is the skirt's; ahead of it the bill closes underneath. */
const BILL_END = 1.25;

/** The surface at (u, d): the height and the half width. */
function section(u: number, d: number): Pt {
  const w = HALF(d) * K, yw = WAIST(d);
  if (u <= 1) {
    const a = (u * Math.PI) / 2, y = SHOULDER(d), q = 2 / edgeAt(CREST, d);
    return [y + (TOP(d) - y) * Math.max(0, Math.cos(a)) ** q, w * edgeAt(LEAN, d) * Math.sin(a) ** q];
  }
  if (u <= 2) { const y = SHOULDER(d), t = u - 1, lean = edgeAt(LEAN, d), k = d / JOIN; return [y + (yw - y) * t, w * (lean + (1 - lean) * (t * k + Math.sin((t * Math.PI) / 2) * (1 - k)))]; }
  const yb = BOTTOM(d), front = d < BILL_END;
  const ys = front ? yw - (yw - yb) * (0.86 + (0.05 * d) / BILL_END) : SEAM_Y(d), zs = front ? 0.63 * w : SEAM_Z(d) * K;
  if (u <= 3) { const t = u - 2, r = 1 - t, yc = yw - (yw - ys) * 0.72; return [r * r * yw + 2 * r * t * yc + t * t * ys, (r * r + 2 * r * t) * w + t * t * zs]; }
  const t = u - 3, r = 1 - t, low = Math.min(ys, yb);
  return [r * r * ys + (1 - r * r) * low, r * r * zs + 2 * r * t * zs * 0.6];
}

const ROWS: readonly number[] = [0, 0.006, 0.02, 0.05, 0.1, 0.17, 0.27, 0.4, 0.55, 0.75, 1, BILL_END, 1.55, 1.9, 2.25, 2.6, 3, 3.4, 3.8, 4.2, BAY_FRONT, 5.2, 5.85, JOIN];
const COLS: readonly number[] = [0, 0.16, 0.32, 0.45, 0.57, 0.68, 0.79, 0.9, 1, 1.22, 1.47, 1.73, 2, 2.25, 2.5, 2.75, 3, 3.4, 4];
export const CHART = new NoseChart({ section, uMax: 4, rows: ROWS, cols: COLS, core: (d) => WAIST(d) });

// ---------------------------------------------------------------------------
// the outlines: [z, d] on the front's top (real z), [d, y] on the sides, [z, y] seen from ahead

/** The dark surround of the windscreen: its foot, its side, its head. */
const SURROUND_FOOT: readonly Pt[] = [[0, 2.54], [0.3, 2.55], [0.55, 2.565], [0.75, 2.6], [0.92, 2.67]];
const SURROUND_SIDE: readonly Pt[] = [[2.8, 2.385], [2.95, 2.38], [3.1, 2.385], [3.3, 2.41], [3.52, 2.49], [3.72, 2.64], [3.87, 2.8], [4.0, 2.94], [4.12, 3.09], [4.2, 3.23]];
const SURROUND_HEAD: readonly Pt[] = [[1.12, 4.21], [1.0, 4.18], [0.8, 4.09], [0.6, 4.03], [0.4, 3.985], [0.2, 3.96], [0, 3.95]];
/** The glass inside it. */
const GLASS_FOOT: readonly Pt[] = [[0, 2.69], [0.4, 2.7], [0.81, 2.775], [1.02, 2.88], [1.13, 3.02]];
const GLASS_SIDE: readonly Pt[] = [[3.33, 2.6], [3.58, 2.785], [3.8, 2.965], [3.95, 3.1], [4.0, 3.19]];
const GLASS_HEAD: readonly Pt[] = [[1.04, 3.92], [0.92, 3.8], [0.75, 3.73], [0.5, 3.69], [0.25, 3.67], [0, 3.665]];
/** The blue's lower edge: the bowl across the hood, then up behind the surround to the roof's gutter. */
const BOWL: readonly Pt[] = [[0, 1.505], [0.3, 1.525], [0.5, 1.56], [0.66, 1.61], [0.8, 1.685], [0.93, 1.8]];
const FLANK: readonly Pt[] = [[2.0, 1.922], [2.2, 1.95], [2.42, 1.985], [2.62, 2.03], [2.88, 2.085], [3.12, 2.16], [3.36, 2.255], [3.6, 2.355], [3.82, 2.475], [4.0, 2.62], [4.16, 2.77], [4.31, 2.915], [4.48, 3.05], [4.66, 3.145], [4.85, 3.185], [5.2, BLUE_Y], [JOIN, BLUE_Y]];
/** The teal foot's edge along the bill and up to the sides' line. */
const TEAL: readonly Pt[] = [[0.28, 0.692], [0.5, 0.708], [0.72, 0.717], [0.95, 0.72], [1.2, 0.724], [1.45, 0.735], [1.7, 0.755], [2.0, 0.787], [2.35, 0.84], [2.75, 0.915], [3.1, 0.988], [3.4, 1.06], [3.7, 1.14], [3.95, 1.205], [4.2, 1.257], [4.5, 1.302], [4.9, 1.34], [5.4, 1.364], [6, 1.376], [JOIN, TEAL_Y]];
/** The side lamp's cover, an almond: its upper edge from the blunt front to the point behind, its lower edge. */
const LAMP_TOP: readonly Pt[] = [[1.215, 1.578], [1.25, 1.632], [1.42, 1.722], [1.58, 1.79], [1.74, 1.838], [1.92, 1.857], [2.1, 1.862], [2.3, 1.856], [2.48, 1.832], [2.6, 1.785]];
const LAMP_LOW: readonly Pt[] = [[1.215, 1.578], [1.25, 1.552], [1.4, 1.545], [1.58, 1.55], [1.76, 1.561], [1.95, 1.588], [2.14, 1.63], [2.32, 1.683], [2.48, 1.74], [2.6, 1.785]];
/** Its big reflector and the red lamp in the light front part [d, y, r]. */
const REFLECTOR = [1.86, 1.715, 0.1] as const;
const TAIL_LAMP = [1.47, 1.625, 0.034] as const;
/** The centre lamp's cover, half its outline. */
const CENTRE: readonly Pt[] = [[0, 1.68], [0.25, 1.68], [0.3, 1.7], [0.315, 1.76], [0.285, 2.24], [0.265, 2.31], [0.22, 2.335], [0, 2.335]];
/** The bill cap's seam: across the top, then down the side to the teal. */
const CAP_TOP: readonly Pt[] = [[0, 0.78], [0.3, 0.783], [0.5, 0.787], [0.68, 0.79]];
const CAP_SIDE: readonly Pt[] = [[0.795, 1.38], [0.802, 1.29], [0.82, 1.18], [0.843, 1.07], [0.865, 0.97], [0.885, 0.87], [0.905, 0.77], [0.915, 0.722]];
/** The cab's side window in its rubber, a tall pane, and the flap ahead of it. */
const CAB_WINDOW: readonly Pt[] = [[4.745, 3.12], [4.775, 2.63], [4.81, 2.595], [5.1, 2.595], [5.135, 2.63], [5.115, 3.14], [5.075, 3.172], [4.785, 3.165]];
const CAB_MIDDLE: Pt = [4.945, 2.885];
const FLAP: readonly Pt[] = [[4.69, 3.03], [4.56, 2.98], [4.49, 2.9], [4.45, 2.52], [4.71, 2.52]];
/** The canopy's joint behind the cab, up from the gutter over the crown. */
const CANOPY_D = 5.42;

const HOLE = "hole";
/** Real [z, d] places over the shoulder in the chart. */
const above = (t: readonly Pt[]): Pt[] => t.map(([z, d]): Pt => [CHART.uAtZ(d, z * K), d]);
const zero = (p: Pt): Pt => [0, p[1]];
const places = (t: readonly Pt[]): Pt[] => t.map((p) => CHART.ofSide(p));
/** The area seen from a point inside it. */
const star = (c: Pt, p: readonly Pt[], closed = false): Pt[][] => p.slice(closed ? 0 : 1).map((q, i): Pt[] => [c, p[closed ? (i + p.length - 1) % p.length : i]!, q]);

/** The nose's paint, the first field over the later ones. */
function fieldsOf(): PaintField[] {
  const rim = [...above(curve(SURROUND_FOOT)), ...places(curve(SURROUND_SIDE)), ...above(curve(SURROUND_HEAD))];
  const glass = [...above(curve(GLASS_FOOT)), ...places(curve(GLASS_SIDE)), ...above(curve(GLASS_HEAD))];
  const [lampTop, lampLow] = [places(curve(LAMP_TOP)), places(curve(LAMP_LOW))];
  const inset = (a: readonly Pt[], b: readonly Pt[], g: number): Pt[] => a.map((p, i): Pt => {
    const q = b[i]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(0.5, g / l);
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  });
  const n = lampTop.length - 1, innerTop = inset(lampTop, lampLow, 0.022).slice(1, n), innerLow = inset(lampLow, lampTop, 0.022).slice(1, n);
  /** A round of the side view on the cover. */
  const disc = (d: number, y: number, r: number): Pt[] => places(Array.from({ length: 14 }, (_, i): Pt => { const w = (i / 14) * 2 * Math.PI; return [d + r * Math.cos(w), y + r * 0.8 * Math.sin(w)]; }));
  /** A round on the hood's top. */
  const round = (z: number, d: number, r: number): Pt[] => above(Array.from({ length: 14 }, (_, i): Pt => { const w = (i / 14) * 2 * Math.PI; return [z + r * Math.sin(w), d + r * 1.05 * Math.cos(w)]; }));
  const centre = above(CENTRE), centreIn = above(CENTRE.map(([z, d]): Pt => [z * 0.93, 2.01 + (d - 2.01) * 0.94]));
  const rows = ROWS.filter((d) => d >= BILL_END), tealLine = CHART.side(curve(TEAL));
  const bowl = [...above(curve(BOWL)), ...CHART.side(curve(FLANK))];
  const part = (a: readonly Pt[], lo: number, hi: number): Pt[] => a.filter((p) => p[1] > lo && p[1] < hi);
  return [
    { mat: HOLE, parts: [[[3, BILL_END], [4, BILL_END], [4, JOIN], [3, JOIN]]] },
    { mat: "lampTail", parts: [disc(TAIL_LAMP[0], TAIL_LAMP[1], TAIL_LAMP[2])] },
    { mat: "lampHead", parts: [disc(REFLECTOR[0], REFLECTOR[1], 0.045), round(0.128, 1.985, 0.045)] },
    { mat: "chrome", parts: [disc(REFLECTOR[0], REFLECTOR[1], REFLECTOR[2]), round(0.128, 1.985, 0.105)] },
    // ahead of the reflector the housing is light under the cover, behind it dark
    { mat: "lampLight", parts: strip(part(innerTop, 0, 1.76), part(innerLow, 0, 1.76)) },
    { mat: "lampLens", parts: strip(innerTop, innerLow) },
    { mat: "trim", parts: between(lampTop, lampLow) },
    { mat: "cabGlass", parts: star(CHART.ofSide(CAB_MIDDLE), places(CAB_WINDOW.map(([d, y]): Pt => [CAB_MIDDLE[0] + (d - CAB_MIDDLE[0]) * 0.8, CAB_MIDDLE[1] + (y - CAB_MIDDLE[1]) * 0.88])), true) },
    { mat: "trim", parts: star(CHART.ofSide(CAB_MIDDLE), places(CAB_WINDOW), true) },
    { mat: "lampLens", parts: between(centreIn, centreIn.map(zero)) },
    { mat: "trim", parts: between(centre, centre.map(zero)) },
    { mat: "screenGlass", parts: star([0, 3.3], glass) },
    { mat: "surround", parts: star([0, 3.3], rim) },
    { mat: "seam", parts: line([...above(curve(CAP_TOP)), ...places(curve(CAP_SIDE))], 0.014, 1.2) },
    { mat: "grille", parts: between(above([[0.19, 0.91], [0.2, 1.43]]), [[0, 0.91], [0, 1.43]]) },
    { mat: "seam", parts: line([[0, CANOPY_D], [0.3, CANOPY_D], [0.6, CANOPY_D], [0.9, CANOPY_D], CHART.ofSide([CANOPY_D, 3.22])], 0.014, 1.2) },
    { mat: "blue", parts: between(bowl, bowl.map(zero)) },
    { mat: "teal", parts: [...strip(tealLine, [[3, TEAL[0]![0]], ...rows.map((d): Pt => [3, d])]), ...strip([[3, 0.28], [3, BILL_END]], [[4, 0.28], [4, BILL_END]])] },
  ];
}

// ---------------------------------------------------------------------------
// the skirt under the seam: hollow under the bill and flared to a lip low over the rail, straightening
// out to the cars' own section at the bogie's bay

/** Its columns from the middle of the front round to the bay: where it hangs from the shell (on the skin's own rows) and where its lip runs [d, real z]. */
const SKIRT: ReadonlyArray<readonly [number, number, number, number]> = [
  [1.19, 0, 1.08, 0], [1.195, 0.28, 1.095, 0.27], [1.215, 0.57, 1.145, 0.53], [BILL_END, SEAM_Z(BILL_END), 1.235, 0.78], [1.55, SEAM_Z(1.55), 1.42, 0.985],
  [1.9, SEAM_Z(1.9), 1.7, 1.16], [2.25, SEAM_Z(2.25), 1.97, 1.27], [2.6, SEAM_Z(2.6), 2.22, 1.34], [3, SEAM_Z(3), 2.46, 1.375], [3.4, SEAM_Z(3.4), 2.7, 1.39], [3.8, SEAM_Z(3.8), 2.9, 1.393], [4.2, SEAM_Z(4.2), 3.07, 1.393], [BAY_FRONT, SEAM_Z(BAY_FRONT), 3.2, 1.3926],
];
const LIP_Y = 0.165;
const V_ROWS: readonly number[] = [0, 0.25, 0.5, 0.75, 1];
/** Column i at v from the shell (0) down to the lip (1). */
function skirtAt(i: number, v: number): Vec3 {
  const [dt, zt, dl, zl] = SKIRT[i]!, yt = dt < BILL_END ? 0.52 : SEAM_Y(dt), y = yt + (LIP_Y - yt) * v;
  const k = Math.max(0, Math.min(1, (dt - 1.9) / (BAY_FRONT - 1.9))), k2 = k * k * (3 - 2 * k), bow = 4 * v * (1 - v);
  const cars = (h: number): number => edgeAt([[LIP_Y, HEM[5]![1] - 0.02], ...[...HEM].reverse()], h) / K;
  const hollow = zt + (zl - zt) * v - 0.05 * bow, own = cars(y) + (zt - cars(yt)) * (1 - v);
  const back = (1 - k2) * (dt <= BILL_END ? 0.06 : 0) * bow;
  return [dt + (dl - dt) * v + back, y, (hollow + (own - hollow) * k2) * K];
}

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
  const [n, r] = [SKIRT.length, V_ROWS.length];
  m.scope("skirt", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < n; i++) {
        const out: Vec3 = i < 3 ? [1, 0, 0.6] : [0.25, 0, 1];
        for (let j = 0; j + 1 < r; j++) put("teal", s, [skirtAt(i, V_ROWS[j]!), skirtAt(i + 1, V_ROWS[j]!), skirtAt(i + 1, V_ROWS[j + 1]!), skirtAt(i, V_ROWS[j + 1]!)], out);
        const [p, q] = [skirtAt(i, 1), skirtAt(i + 1, 1)];
        put("under", s, [p, q, [q[0], q[1], 0], [p[0], p[1], 0]], [0, -1, 0]);
      }
      // the wall across the train at the bogie's bay, down the skirt's own rear edge
      for (let j = 0; j + 1 < r; j++) {
        const [p, q] = [skirtAt(n - 1, V_ROWS[j]!), skirtAt(n - 1, V_ROWS[j + 1]!)];
        put("under", s, [p, q, [q[0], q[1], 0], [p[0], p[1], 0]], [-1, -0.2, 0]);
      }
    }
  });
}

/** The leading bogie's bay back to the join: the ceiling, the sides' lower edge and its inner face. */
function bay(m: MeshBuilder, X: At): void {
  const z = SEAM_Z(BAY_FRONT) * K, roofY = BAY_ROOF, T = 0.05;
  const quad = (mat: string, p: Vec3, q: Vec3, r: Vec3, t: Vec3, n: Vec3): void => m.facets(mat, [p, q, r, p, r, t], n);
  m.scope("bogie bay", () => {
    for (const s of [1, -1]) {
      quad("teal", [X(BAY_FRONT), BAY_Y, s * z], [X(JOIN), BAY_Y, s * z], [X(JOIN), BAY_Y, s * (z - T)], [X(BAY_FRONT), BAY_Y, s * (z - T)], [0, -1, 0]);
      quad("under", [X(BAY_FRONT), roofY, s * (z - T)], [X(JOIN), roofY, s * (z - T)], [X(JOIN), BAY_Y, s * (z - T)], [X(BAY_FRONT), BAY_Y, s * (z - T)], [0, 0, -s]);
    }
    quad("under", [X(BAY_FRONT), roofY, z - T], [X(JOIN), roofY, z - T], [X(JOIN), roofY, T - z], [X(BAY_FRONT), roofY, T - z], [0, -1, 0]);
    quad("under", [X(BAY_FRONT), roofY, z - T], [X(BAY_FRONT), BAY_Y, z - T], [X(BAY_FRONT), BAY_Y, T - z], [X(BAY_FRONT), roofY, T - z], [-Math.sign(X(0) - X(1)), 0, 0]);
  });
}

// ---------------------------------------------------------------------------
// what lies on the skin

function details(m: MeshBuilder, X: At, number: string): void {
  const e = Math.sign(X(0) - X(1));
  /** A place over the front's top, real z signed. */
  const onTop = (z: number, d: number, proud: number): Vec3 => CHART.off(X, CHART.uAtZ(d, Math.abs(z) * K), d, z < 0 ? -1 : 1, proud);
  const onSide = (s: number, d: number, y: number, proud: number): Vec3 => CHART.off(X, CHART.ofSide([d, y])[0], d, s, proud);
  /** A convex panel [d, y] on side s. */
  const panel = (mat: string, s: number, pts: readonly Pt[], proud: number): void => {
    const at = pts.map((p) => onSide(s, p[0], p[1], proud)), tris: Vec3[] = [];
    for (let k = 1; k + 1 < at.length; k++) tris.push(at[0]!, at[k]!, at[k + 1]!);
    m.facets(mat, tris, [0, 0, s]);
  };
  /** A thin line through side places. */
  const hair = (mat: string, s: number, p: readonly Pt[], w: number, proud: number): void => {
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i]!, p[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [((a[1] - b[1]) / l) * w, ((b[0] - a[0]) / l) * w];
      panel(mat, s, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], proud);
    }
  };
  // the cap's two halves meet on the centre line, from its arched seam down over the tip to the teal; the round hole in it
  m.scope("cap", () => {
    const run: Vec3[] = [], w = 0.006, tris: Vec3[] = [];
    for (const d of [0.78, 0.72, 0.55, 0.4, 0.27, 0.17, 0.1, 0.05, 0.02, 0.006, 0]) run.push([X(d) + e * 0.003, TOP(d) + 0.004, 0]);
    for (const d of [0.006, 0.02, 0.05, 0.1, 0.17, 0.27]) run.push([X(d) + e * 0.004, BOTTOM(d) - 0.003, 0]);
    for (let i = 0; i + 1 < run.length; i++) {
      const [p, q] = [run[i]!, run[i + 1]!], a: Vec3 = [p[0], p[1], w], b: Vec3 = [q[0], q[1], w], c: Vec3 = [q[0], q[1], -w], d: Vec3 = [p[0], p[1], -w];
      tris.push(a, b, c, a, c, d);
    }
    m.facets("seam", tris, [e, 0.2, 0]);
    const hole: Vec3[] = [], c = onTop(0, 0.44, 0.008);
    for (let i = 0; i < 12; i++) { const at = (k: number): Vec3 => { const a = (k / 12) * 2 * Math.PI; return onTop(0.034 * Math.sin(a), 0.44 + 0.034 * Math.cos(a), 0.008); }; hole.push(c, at(i), at(i + 1)); }
    m.facets("trim", hole, [e * 0.5, 1, 0]);
  });
  // the round holes of the grille's plate under the centre lamp
  m.scope("grille", () => {
    const tris: Vec3[] = [], r = 0.008;
    for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) {
      const d = 0.945 + i * 0.045, z = (j - 3.5) * 0.047 + (i % 2 ? 0.006 : -0.006);
      const [a, b, c, f] = [onTop(z, d - r, 0.005), onTop(z + r, d, 0.005), onTop(z, d + r, 0.005), onTop(z - r, d, 0.005)];
      tris.push(a, b, c, a, c, f);
    }
    m.facets("slot", tris, [e * 0.5, 1, 0]);
  });
  // two wipers from the surround's foot, one from the middle, one from its left corner, both lying toward the right
  m.scope("wipers", () => {
    for (const [pivot, elbow, from, to] of [[[0.03, 2.62], [0.45, 2.86], [0.1, 2.8], [0.9, 2.985]], [[-0.74, 2.66], [-0.3, 2.87], [-0.62, 2.83], [0.2, 2.9]]] as ReadonlyArray<readonly [Pt, Pt, Pt, Pt]>) {
      m.rod("wiperArm", onTop(pivot[0], pivot[1], -0.01), onTop(pivot[0], pivot[1], 0.07), 0.028, 8);
      m.rod("wiperArm", onTop(pivot[0], pivot[1], 0.06), onTop(elbow[0], elbow[1], 0.05), 0.014, 5);
      const at = (k: number): Vec3 => onTop(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + 0.03 * 4 * k * (1 - k), 0.026);
      for (let i = 0; i < 4; i++) m.rod("wiperArm", at(i / 4), at((i + 1) / 4), 0.012, 4);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right cab side" : "left cab side", () => {
    hair("seamSoft", s, FLAP, 0.005, 0.005);
    panel("slot", s, [[4.615, 2.8], [4.63, 2.785], [4.645, 2.8], [4.63, 2.83]], 0.006);
    // the number in red under the window, its type digit and its letter small
    const [head, tail] = [number.slice(0, 3), number.slice(5, 9)], type = number.slice(3, 4), letter = number.slice(9);
    const text = [...strokeText(head, 0, 0, 0.105, 0.075, 0.024, false, 0.02), ...strokeText(type, 0.302, 0, 0.065, 0.05, 0, false, 0.014), ...strokeText(tail, 0.385, 0, 0.105, 0.075, 0.024, false, 0.02), ...strokeText(letter, 0.785, 0, 0.065, 0.055, 0, false, 0.014)];
    const back = s * e > 0, at = (u: number): number => (back ? 5.35 - u : 4.5 + u);
    m.facets("numberRed", text.map((p) => onSide(s, at(p[0]!), 2.14 + p[1]!, 0.006)), [0, 0, s]);
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export function drawChinaStarNose(m: MeshBuilder, X: At, number: string): void {
  m.scope("nose", () => {
    m.scope("skin", () => CHART.skin(m, X, fieldsOf(), "body", HOLE));
    skirt(m, X);
    bay(m, X);
    details(m, X, number);
  });
}
