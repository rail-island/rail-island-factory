// The NS ICNG's cars behind the cab (nlIcngFace.ts): the body's section and its skirt arched over the
// bogies, the paint's sweeps, the cab door with its rails and step, the signs, the roof equipment and the
// bogies, from the photographs in assets/ns-icng/SOURCES.md. End cars are measured by d behind the tip
// (3146 side-on and 3-4 ahead), intermediate cars from their front joint (3110).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, halfSlice, shapedCrownPane, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { CAP, CROWN, FOOT, HEM, JOIN, REACH, SHOULDER, SIDE_TOP, logoTris, roofArc } from "./nlIcngFace.ts";

type At = (d: number) => number;
/** The gap between a car's body and its joint; an end car's joint behind the tip; an intermediate car's length. */
export const GAP = 0.25;
const END_JOINT = 24.45 - REACH;
export const MIDDLE_LENGTH = 19.85;

/** The livery's levels: the dark skirt, the yellow, the blue window band, the yellow line, the blue cantrail panel over it. */
export const LEVEL = { skirt: 1.09, blue: 1.48, line: 2.71 } as const;

/** The end car's motor bogie behind the tip; axles 2.40 m apart (painted on the bogie), 0.9 m wheels. */
export const END_BOGIE = 5.19;
export const WHEELBASE = 2.4;
export const WHEEL_R = 0.45;

/** Doors 1.6 m wide, one a side on the end car; the low windows and the higher-silled ones near the bogies. */
export const DOOR_W = 1.6;
export const END_DOORS: readonly number[] = [8.83];
export const END_LOW: Pt[] = [[11.22, 13.05], [13.7, 15.6], [16.22, 18.09], [18.76, 20.64]];
export const END_HIGH: Pt[] = [[4.77, 6.11], [6.76, 8.13], [21.71, 23.72]];
export interface MiddleLayout { doors: readonly number[]; low: Pt[]; high: Pt[]; display: Pt; logo: number; figures: ReadonlyArray<readonly [number, "1" | "2"]>;
  /** The thin blue line in the yellow over the first class. */
  first?: Pt }
/** The car at the coupled joint: two doors a side, first class at its rear (3110; 21.4 m on the real unit, the piers here narrowed). */
export const TWO_DOOR: MiddleLayout = {
  doors: [3.7, 11.75], low: [[5.95, 7.65], [8.2, 9.85]], high: [[0.92, 2.8], [14.3, 16.1], [16.8, 18.75]], display: [8.35, 9.65], logo: 9.0, figures: [[11.3, "2"], [16.45, "1"]], first: [14.1, 18.95],
};
/** The first-class car behind the coupled joint, with one door a side at its far end (3110, 3114). */
export const FIRST_CLASS: MiddleLayout = {
  doors: [14.6], low: [[6.25, 7.65], [8.15, 9.6], [10.1, 11.6], [12.35, 13.9]], high: [[0.92, 2.8], [3.55, 5.3], [17.0, 18.85]], display: [10.9, 12.2], logo: 10.0, figures: [[3.17, "1"], [11.97, "1"]], first: [0.6, 13.2],
};
/** The Jacobs car with one door a side (3114, 3110; 18.3 m on the real unit, the piers here wider). */
export const ONE_DOOR: MiddleLayout = {
  doors: [3.75], low: [[8.9, 10.7], [11.3, 13.1], [13.7, 15.55]], high: [[0.92, 2.8], [16.9, 18.85]], display: [9.15, 10.45], logo: 12.2, figures: [[8.45, "2"], [13.4, "2"]],
};
const flip = (p: Pt): Pt => [MIDDLE_LENGTH - p[1], MIDDLE_LENGTH - p[0]];
/** A layout turned end for end. */
export const turnedLayout = (l: MiddleLayout): MiddleLayout => ({
  doors: l.doors.map((d) => MIDDLE_LENGTH - d - DOOR_W).reverse(), low: l.low.map(flip).reverse(), high: l.high.map(flip).reverse(), display: flip(l.display), logo: MIDDLE_LENGTH - l.logo, ...(l.first ? { first: flip(l.first) } : {}),
  figures: l.figures.map(([d, t]) => [MIDDLE_LENGTH - d, t] as const),
});

// ---------------------------------------------------------------------------
// the body

/** The skirt's foot rising to the hem: behind the motor bogie (from its middle) and toward a joint (from the joint). */
const BEHIND: Pt[] = [[1.82, HEM], [2.08, 0.925], [2.38, 0.855], [2.68, 0.735], [2.92, 0.615], [3.0, FOOT]];
const JOINT_ARCH: Pt[] = [[1.25, HEM], [1.55, 0.92], [1.85, 0.855], [2.15, 0.755], [2.45, 0.63], [2.6, FOOT]];
/** The bulkhead behind the cab's skirt, closing it over the bogie. */
const WALL = 0.05;

/** The section by d: the tilted cantrail panel over the side, the roof's arc, the cap's step up at the cab, the skirt's arches. */
export function icngBody(b: SliceBody, end: boolean): SliceBody {
  const L = b.length, front = END_BOGIE - JOIN;
  const B = (d: number): number => {
    const arch = edgeAt(JOINT_ARCH, L + GAP - d);
    const near = end ? (d <= WALL ? FOOT : edgeAt(BEHIND, d - front)) : edgeAt(JOINT_ARCH, d + GAP);
    return Math.max(arch, near);
  };
  const C = (d: number): number => (end ? edgeAt([[0, CAP], [0.34, CROWN]], d) : CROWN);
  const marks = [...(end ? [WALL, WALL + 0.004, 0.34, ...BEHIND.map((p) => front + p[0])] : JOINT_ARCH.map((p) => p[0] - GAP)), ...JOINT_ARCH.map((p) => L + GAP - p[0])].filter((d) => d > 1e-6 && d < L - 1e-6);
  // between the arches the section runs on unchanged: no slices there
  const stations = [...new Set([...marks, 0, L])].sort((p, q) => p - q);
  return {
    ...b, B, C, wl: (d) => 1.34 + (0.065 * (B(d) - FOOT)) / (HEM + 0.025 - FOOT), A: () => HEM + 0.025, wa: () => 1.412, Y: () => HEM + 0.04,
    S: () => SIDE_TOP, arcProfile: (d) => roofArc(C(d)), stations,
  };
}
/** The half width of the tilted cantrail panel at height y. */
const panelZ = (y: number): number => 1.405 - ((y - SIDE_TOP) / (SHOULDER - SIDE_TOP)) * 0.122;

const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

// ---------------------------------------------------------------------------
// the sides

/** The black round the cab widening back into the blue window band: its head and its foot by d behind the tip. */
const BAND_HEAD: Pt[] = [[JOIN, 3.2], [2.67, 3.2], [2.75, 3.155], [2.9, 3.075], [3.1, 2.99], [3.28, 2.925], [3.44, 2.87], [3.6, 2.825], [3.8, 2.775], [3.98, 2.74], [4.3, LEVEL.line]];
const BAND_FOOT: Pt[] = [[JOIN, 2.335], [2.74, 2.285], [3.1, 2.155], [3.44, 2.05], [3.6, 2.01], [3.84, 1.95], [4.13, 1.89], [4.42, 1.83], [4.86, 1.755], [5.42, 1.67], [6.07, 1.595], [6.86, 1.525], [7.8, LEVEL.blue]];
/** The blue cantrail panel's foot, sweeping up to its point over the cab door; the yellow cap's rear edge on the roof [half width, d]. */
const CANTRAIL: Pt[] = [[3.19, SHOULDER], [3.38, 3.43], [3.68, 3.335], [3.97, 3.265], [4.27, 3.225], [4.65, SIDE_TOP]];
/** The band from black at the cab to blue, in steps. */
const FADE: ReadonlyArray<readonly [number, number, string]> = [[JOIN, 3.95, "black"], [3.95, 4.2, "fade1"], [4.2, 4.45, "fade2"], [4.45, 4.7, "fade3"]];

/** The area between two edges over d0..d1, as triangles. */
function between(lower: (d: number) => number, upper: (d: number) => number, d0: number, d1: number, marks: readonly number[]): Pt[] {
  const ds = [...new Set([d0, ...marks.filter((d) => d > d0 + 1e-6 && d < d1 - 1e-6), d1])].sort((p, q) => p - q), out: Pt[] = [];
  for (let i = 0; i + 1 < ds.length; i++) {
    const a = ds[i]!, b = ds[i + 1]!, a0 = lower(a), a1 = upper(a), b0 = lower(b), b1 = upper(b);
    if (b1 - b0 > 1e-6) out.push([a, a0], [b, b0], [b, b1]);
    if (a1 - a0 > 1e-6) out.push([a, a0], [b, b1], [a, a1]);
  }
  return out;
}

/** The paint, the signs and the cab door of one side; `m0` an intermediate car's layout, none on the end car. */
export function sidePaint(m: MeshBuilder, b: SliceBody, X: At, s: number, m0: MiddleLayout | undefined): void {
  const from = m0 ? GAP : JOIN, L = (d: number): number => d - from, len = b.length;
  const shift = (tris: readonly Pt[]): Pt[] => tris.map(([d, y]): Pt => [L(d), y]);
  const put = (mat: string, tris: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, shift(tris), proud);
  const marks = [...BAND_HEAD, ...BAND_FOOT].map((p) => p[0]);
  const dir = Math.sign(X(0) - X(1)), doors = m0 ? m0.doors : END_DOORS;
  if (!m0) m.scope("sweeps", () => {
    put("yellow", between(() => LEVEL.blue, (d) => edgeAt(BAND_FOOT, d), JOIN, 7.8, marks), 0.003);
    for (const [a, e, mat] of FADE) put(mat, between((d) => edgeAt(BAND_FOOT, d), (d) => edgeAt(BAND_HEAD, d), a, e, marks), 0.003);
    // the skirt's line rises from the cab's joint to its level
    put("yellow", [[JOIN, 1.04], [JOIN + 0.42, LEVEL.skirt], [JOIN, LEVEL.skirt]], 0.003);
  });
  m.scope("cantrail panel", () => {
    if (m0) { shapedCrownPane(m, b, X, s, "blue", [0, len], () => 1.283, () => 1.405, 0.004); return; }
    const z = (d: number): number => panelZ(edgeAt(CANTRAIL, d + JOIN)), cut = CANTRAIL.map((p) => L(p[0]));
    shapedCrownPane(m, b, X, s, "blue", [L(CANTRAIL[0]![0]), len], () => 1.283, z, 0.004, cut);
    shapedCrownPane(m, b, X, s, "yellow", [0, L(4.65)], (d) => (d < L(CANTRAIL[0]![0]) ? 1.283 : z(d)), () => 1.405, 0.004, cut);
    // the yellow cap runs back over the roof's edge, narrowing to the shoulder
    shapedCrownPane(m, b, X, s, "yellow", [0, 0.68], (d) => edgeAt([[0.045, 0], [0.12, 0.45], [0.25, 0.85], [0.42, 1.12], [0.68, 1.283]], d), () => 1.283, 0.004, [0.045, 0.12, 0.25, 0.42]);
  });
  m.scope("door posts", () => {
    // the blue of the window band stands round each door from the skirt to the cantrail
    for (const d of doors) for (const [a, e] of [[d - 0.17, d], [d + DOOR_W, d + DOOR_W + 0.17]] as const) {
      put("blue", fan(rect(a, e, LEVEL.skirt, LEVEL.blue)), 0.0035);
      put("blue", fan(rect(a, e, LEVEL.line, SIDE_TOP)), 0.0035);
    }
    for (const d of doors) put("blue", fan(rect(d, d + DOOR_W, 3.09, SIDE_TOP)), 0.0035);
  });
  m.scope("figures", () => {
    const h = 0.32, w = 0.21;
    for (const [d, t] of m0 ? m0.figures : [[6.435, "2"], [13.375, "2"], [21.17, "2"]] as const) {
      const g: Pt[] = t === "1" ? [...fan([[0, 0], [0.07, 0], [0.07, h], [0, h]]), ...fan([[0, h], [-0.075, h - 0.05], [-0.075, h - 0.11], [0, h - 0.075]])] : strokeText(t, -strokeWidth(t, w, 0) / 2, 0, h, w, 0, false, 0.06);
      put("signWhite", g.map(([u, v]): Pt => [d - dir * s * u, 2.33 + v]), 0.007);
    }
  });
  const first = m0?.first;
  if (first) m.scope("first class line", () => put("blue", fan(rect(first[0], first[1], 2.775, 2.805)), 0.0035));
  m.scope("emblem", () => put("logo", logoTris(0.86).map(([u, v]): Pt => [(m0 ? m0.logo : 17.45) + (s > 0 ? -u : u), 1.27 + v]), 0.007));
  m.scope("bogie hatches", () => {
    // black-edged hatches rising from the skirt's line over each bogie
    const joints = m0 ? [[2.35, 1.85, 1.265], [1.5, 0.85, 1.4], [MIDDLE_LENGTH - 2.35, MIDDLE_LENGTH - 1.85, 1.265], [MIDDLE_LENGTH - 1.5, MIDDLE_LENGTH - 0.85, 1.4]] : [[4.4, 4.75, 1.265], [5.27, 5.91, 1.41], [END_JOINT - 2.35, END_JOINT - 1.85, 1.265], [END_JOINT - 1.5, END_JOINT - 0.85, 1.4]];
    for (const q of joints) {
      const a = Math.min(q[0]!, q[1]!), e = Math.max(q[0]!, q[1]!), y = q[2]!, t = 0.024;
      put("rubber", [...fan(rect(a, a + t, LEVEL.skirt, y)), ...fan(rect(e - t, e, LEVEL.skirt, y)), ...fan(rect(a + t, e - t, y - t, y))], 0.0045);
    }
  });
  if (!m0) cabDoor(m, b, X, s);
}

/** The cab door: two long pale rails in black slots, its window and two round handle wells, the kick plate, the step under it. */
function cabDoor(m: MeshBuilder, b: SliceBody, X: At, s: number): void {
  const L = (d: number): number => d - JOIN;
  const panel = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void => sidePanel(m, b, X, s, mat, L(d0), L(d1), y0, y1, proud, depth);
  const poly = (mat: string, pts: readonly Pt[], proud: number): void => sideDecal(m, b, X, s, mat, fan(pts.map(([d, y]): Pt => [L(d), y])), proud);
  const z = (y: number): number => b.w(0) * (1 - ((1 - b.lean) * (y - b.Y(0))) / (SIDE_TOP - b.Y(0)));
  m.scope("cab door", () => {
    const y0 = 1.19, y1 = 3.095;
    panel("rubber", 2.755, 3.575, y1 - 0.018, y1, 0.008, 0.02);
    panel("rubber", 2.755, 3.575, y0, y0 + 0.022, 0.008, 0.02);
    for (const d of [2.815, 3.515]) {
      panel("black", d - 0.06, d + 0.06, y0 + 0.022, y1 - 0.018, 0.008, 0.02);
      m.rod("handrail", [X(L(d)), y0 + 0.1, s * (z(y0 + 0.1) + 0.03)], [X(L(d)), y1 - 0.09, s * (z(y1 - 0.09) + 0.03)], 0.017, 6);
      for (const y of [y0 + 0.13, (y0 + y1) / 2, y1 - 0.12]) m.rod("handrail", [X(L(d)), y, s * (z(y) - 0.01)], [X(L(d)), y, s * (z(y) + 0.03)], 0.012, 5);
    }
    // the window, its corners cut
    const oct = (g: number): Pt[] => { const a = 3.0 + g, e = 3.33 - g, p = 2.485 + g, q = 2.92 - g, k = 0.07; return [[a + k, p], [e - k, p], [e, p + k], [e, q - k], [e - k, q], [a + k, q], [a, q - k], [a, p + k]]; };
    poly("rubber", oct(0), 0.009);
    poly("glass", oct(0.03), 0.013);
    // the wells: half round toward the back, a dark grip across each
    for (const y of [2.275, 1.55]) {
      const half = (r: number): Pt[] => Array.from({ length: 9 }, (_, i): Pt => { const a = -Math.PI / 2 + (Math.PI * i) / 8; return [2.92 + 0.0 + r * 1.32 * Math.cos(a), y + r * Math.sin(a)]; });
      poly("seamYellow", half(0.17), 0.009);
      poly("wellYellow", half(0.145), 0.011);
      panel("black", 2.955, 2.985, y - 0.07, y + 0.1, 0.035, 0.03);
      panel("black", 2.955, 3.05, y - 0.012, y + 0.018, 0.034, 0.02);
    }
    poly("signWhite", rect(3.2, 3.42, 1.45, 1.53), 0.009);
    panel("handrail", 2.98, 3.34, y0 + 0.03, y0 + 0.11, 0.011, 0.02);
  });
  m.scope("cab joint", () => {
    panel("rubber", JOIN + 0.004, JOIN + 0.024, 0.985, SIDE_TOP - 0.004, 0.008, 0.02);
    crownPane(m, b, X, s, "rubber", [0.004, 0.026], [0, 1.4], 0.012);
  });
  m.scope("cab step", () => {
    // the ladder hanging from the hem behind the cab's skirt
    const cube = (mat: string, d0: number, d1: number, p: number, q: number, z0: number, z1: number): void => block(m, mat, Math.min(X(L(d0)), X(L(d1))), Math.max(X(L(d0)), X(L(d1))), p, q, ...side(s, z0, z1));
    cube("stepGrey", 2.86, 3.48, 0.885, 0.93, 1.27, 1.4);
    for (const d of [2.94, 3.325]) cube("stepGrey", d, d + 0.05, 0.5, 0.885, 1.3, 1.385);
    cube("stepGrey", 2.94, 3.375, 0.45, 0.5, 1.185, 1.4);
    cube("stepGrey", 2.99, 3.325, 0.84, 0.885, 1.185, 1.39);
    cube("equipDark", 2.99, 3.325, 0.5, 0.84, 1.12, 1.16);
  });
}

/** The bicycle on a door's leaf and the two blue pictograms over its window: polygons from the leaf's edge, [across, height]. */
export function doorSigns(bicycle: boolean): Array<{ mat: string; pts: Pt[]; proud?: number }> {
  const out: Array<{ mat: string; pts: Pt[]; proud?: number }> = [], mid = DOOR_W / 2;
  for (const [a, e] of [[mid - 0.175, mid - 0.01], [mid + 0.01, mid + 0.175]] as const) out.push({ mat: "blue", pts: rect(a, e, 2.86, 3.01) });
  for (const c of [mid - 0.0925, mid + 0.0925]) out.push({ mat: "signWhite", pts: rect(c - 0.045, c + 0.045, 2.9, 2.93), proud: 0.013 });
  // the window's black edge
  const e0 = 0.41, y0 = 1.69, y1 = 2.77, q = 0.11, g = 0.032;
  out.push({ mat: "rubber", pts: [[-e0 + q, y0], [e0 - q, y0], [e0 - g, y0 + g], [e0, y0 + q], [e0, y1 - q], [e0 - g, y1 - g], [e0 - q, y1], [-e0 + q, y1], [-e0 + g, y1 - g], [-e0, y1 - q], [-e0, y0 + q], [-e0 + g, y0 + g]].map(([u, v]): Pt => [mid + u!, v!]) });
  if (!bicycle) return out;
  const y = 1.335, r = 0.1;
  for (const c of [mid - 0.125, mid + 0.125]) for (let i = 0; i < 10; i++) {
    const p = (q: number, j: number): Pt => [c + q * Math.cos((2 * Math.PI * j) / 10), y + q * Math.sin((2 * Math.PI * j) / 10)];
    out.push({ mat: "black", pts: [p(r - 0.016, i), p(r, i), p(r, i + 1), p(r - 0.016, i + 1)] });
  }
  const bar = (a: Pt, b: Pt, w = 0.014): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (w / 2), ny = ((b[0] - a[0]) / l) * (w / 2); out.push({ mat: "black", pts: [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]] }); };
  const [f, k, crank, seat, head] = [[mid - 0.125, y], [mid + 0.125, y], [mid + 0.01, y - 0.01], [mid + 0.05, y + 0.14], [mid - 0.085, y + 0.14]] as Pt[];
  bar(f!, [mid - 0.075, y + 0.185]); bar(head!, seat!); bar(crank!, seat!); bar(crank!, head!); bar(crank!, k!); bar(k!, seat!);
  bar([mid - 0.12, y + 0.185], [mid - 0.055, y + 0.185]); bar([mid + 0.02, y + 0.165], [mid + 0.09, y + 0.165], 0.018);
  return out;
}

/** A joint's end wall in black behind the bellows: the kit paints it in the side's bands. */
export function endWalls(m: MeshBuilder, b: SliceBody, X: At, end: boolean): void {
  for (const d of end ? [b.length] : [0, b.length]) {
    const half = halfSlice(b, d), e = Math.sign(X(d) - X(b.length / 2)), x = X(d) + e * 0.004;
    const ring: Vec3[] = [...half.slice(1), ...half.slice(1, -1).reverse().map(([z, y]): Pt => [-z, y])].map(([z, y]): Vec3 => [x, y, z]);
    const tris: Vec3[] = [];
    for (let i = 1; i + 1 < ring.length; i++) tris.push(ring[0]!, ring[i]!, ring[i + 1]!);
    m.facets("rubber", tris, [e, 0, 0]);
  }
}

// ---------------------------------------------------------------------------
// the roof

/** The panels' joints across the roof, the drip edge along the shoulder. */
function roofSeams(m: MeshBuilder, b: SliceBody, X: At, end: boolean): void {
  for (const s of [1, -1]) {
    crownPane(m, b, X, s, "seamDark", [end ? 0.7 : 0.02, b.length - 0.02], [1.272, 1.284], 0.007);
    for (const d of end ? [1.4, 3.75, 4.75, 6.35, 10.0, 14.4] : [2.4, 7.3, 12.2, 17.0]) crownPane(m, b, X, s, "seamDark", [d, d + 0.016], [0.9, 1.272], 0.005);
  }
}

/** What stands on the roof, `d` from the tip (end car) or the front joint. */
export function roof(m: MeshBuilder, b: SliceBody, X: At, end: boolean, pantograph: boolean): void {
  const from = end ? JOIN : GAP, Xt: At = (d) => X(d - from);
  m.scope("roof seams", () => roofSeams(m, b, X, end));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(Xt(d0), Xt(d1)), Math.max(Xt(d0), Xt(d1)), y0, y1, z0, z1);
  const low = CROWN - 0.13;
  /** A housing with sloping sides and ends, a mesh panel or a plain lid (false) per bay on each side's slope. */
  const housing = (mat: string, d0: number, d1: number, top: number, hw: number, hwTop: number, bays: readonly boolean[], ramp = 0.3): void => {
    const ring = (y: number, w0: number, w1: number): Ring => [[-w0, low], [w0, low], [w0, CROWN + 0.005], [w1, y], [-w1, y], [-w0, CROWN + 0.005]];
    const at = (d: number): number => Xt(d), foot = CROWN + 0.03;
    const sweep = (p: number, yp: number, wp: number, q: number, yq: number, wq: number, caps: boolean): void => {
      if (at(p) < at(q)) m.sweep(mat, "x", ring(yp, hw, wp), at(p), ring(yq, hw, wq), at(q), caps); else m.sweep(mat, "x", ring(yq, hw, wq), at(q), ring(yp, hw, wp), at(p), caps);
    };
    sweep(d0, foot, hw - 0.05, d0 + ramp, top, hwTop, true);
    sweep(d0 + ramp, top, hwTop, d1 - ramp, top, hwTop, false);
    sweep(d1 - ramp, top, hwTop, d1, foot, hw - 0.05, true);
    const n = bays.length, w = (d1 - d0 - 2 * ramp) / n, ny = hw - hwTop, nz = top - CROWN - 0.005, l = Math.hypot(ny, nz);
    for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const a = d0 + ramp + i * w + 0.03, e = a + w - 0.06;
      const p = (d: number, t: number): Vec3 => [Xt(d), CROWN + 0.005 + (top - CROWN - 0.005) * t + (ny / l) * 0.007, s * (hw - (hw - hwTop) * t + (nz / l) * 0.007)];
      const quad = (mt: string, x0: number, x1: number, t0: number, t1: number, k: number): void => {
        const o = (v: Vec3): Vec3 => [v[0], v[1] + (ny / l) * k, v[2] + s * (nz / l) * k];
        const [q0, q1, q2, q3] = [o(p(x0, t0)), o(p(x1, t0)), o(p(x1, t1)), o(p(x0, t1))] as const;
        m.facets(mt, [q0, q1, q2, q0, q2, q3], [0, ny / l, (s * nz) / l]);
      };
      if (!bays[i]) { quad("equipDark", a, e, 0.12, 0.94, 0); continue; }
      quad("mesh", a, e, 0.08, 0.96, 0);
      // the mesh's lighter louvres
      const k = 4;
      for (let j = 0; j < k; j++) quad("equipLight", a + 0.03, e - 0.03, 0.12 + (j * 0.82) / k, 0.12 + (j * 0.82) / k + 0.11, 0.003);
    }
    for (let i = 1; i < n; i++) cube("equipDark", d0 + ramp + i * w - 0.012, d0 + ramp + i * w + 0.012, top - 0.02, top + 0.008, -hwTop, hwTop);
  };
  /** A lidded box with its seams. */
  const box = (mat: string, d0: number, d1: number, top: number, hw: number, n = 0): void => {
    cube(mat, d0, d1, low, top, -hw, hw);
    cube("equipDark", d0 + 0.04, d1 - 0.04, top, top + 0.018, -hw + 0.06, hw - 0.06);
    for (let i = 1; i <= n; i++) { const d = d0 + ((d1 - d0) * i) / (n + 1); for (const s of [1, -1]) cube("equipDark", d - 0.14, d + 0.14, CROWN + 0.02, top - 0.03, ...side(s, hw - 0.02, hw + 0.012)); }
  };
  /** The post with its wide cap that carries the roof's aerial (3146 beside the cab and behind the housing). */
  const aerial = (d: number, z: number): void => {
    cube("equip", d - 0.17, d + 0.17, CROWN - 0.04, 4.14, z - 0.15, z + 0.15);
    cube("equipDark", d - 0.09, d + 0.09, 4.14, 4.19, z - 0.09, z + 0.09);
    const rim = ngon(8, 0.17, 0, Xt(d), z), under: Vec3[] = [];
    for (let i = 1; i < 7; i++) under.push([rim[0]![0], 4.19, rim[0]![1]], [rim[i]![0], 4.19, rim[i]![1]], [rim[i + 1]![0], 4.19, rim[i + 1]![1]]);
    m.facets("equipDark", under, [0, -1, 0]);
    m.loft("equipDark", rim, 4.19, ngon(8, 0.08, 0, Xt(d), z), 4.24, true);
  };
  const cylinder = (mat: string, d0: number, d1: number, y: number, z: number, r: number): void => {
    const ring = ngon(10, r, 0, z, y).map(([p, q]): [number, number] => [p, q]);
    m.sweep(mat, "x", ring, Math.min(Xt(d0), Xt(d1)), ring, Math.max(Xt(d0), Xt(d1)));
  };
  /** The high-voltage cable's loop over a joint: a white insulator and two black hoops standing off the car's end. */
  const cable = (d: number, k: number): void => {
    for (const z of [-0.32, 0.32]) {
      m.rod("insulator", [Xt(d - k * 0.62), CROWN - 0.05, z], [Xt(d - k * 0.62), CROWN + 0.27, z], 0.05, 6);
      for (let i = 0; i < 2; i++) m.rod("insulator", [Xt(d - k * 0.62), CROWN + 0.05 + i * 0.1, z], [Xt(d - k * 0.62), CROWN + 0.09 + i * 0.1, z], 0.085, 7);
      const p = (i: number): Vec3 => { const a = Math.PI * (0.12 + (1.0 * i) / 7); return [Xt(d - k * (0.36 + 0.26 * Math.cos(a))), CROWN - 0.0 + 0.36 * Math.sin(a), z]; };
      for (let i = 0; i < 7; i++) m.rod("cable", p(i), p(i + 1), 0.03, 5, false);
    }
    cube("equipDark", d - k * 0.95, d - k * 0.14, low, CROWN + 0.045, -0.62, 0.62);
  };
  m.scope("roof equipment", () => {
    if (end) {
      // behind the cap: the first aerial on its frame, the converter's grey boxes, the second aerial
      box("equipDark", 3.02, 3.62, 4.03, 0.7);
      aerial(3.42, -0.5);
      box("equip", 3.72, 4.55, 4.11, 0.72, 2); box("equip", 4.6, 5.42, 4.13, 0.72, 2);
      aerial(5.2, 0);
      // the long housing over the traction equipment, its sloping sides mostly of mesh
      housing("equip", 6.12, 9.98, 4.26, 0.98, 0.62, [true, true, true, true, false]);
      aerial(10.2, 0.25);
      for (const z of [0.3, -0.3]) { cylinder("equipLight", 10.55, 12.7, 4.03, z, 0.17); for (const d of [10.95, 12.3]) cylinder("equipDark", d, d + 0.06, 4.03, z, 0.182); }
      housing("equipDark", 13.1, 17.3, 4.3, 1.0, 0.72, [false, false, true, true, false], 0.42);
      box("equip", 17.7, 19.5, 4.1, 0.68, 3); box("equipDark", 19.9, 21.6, 4.07, 0.6, 2);
      cable(END_JOINT - GAP, 1);
      return;
    }
    const D = MIDDLE_LENGTH;
    if (pantograph) { for (const z of [0.55, -0.55]) for (const d of [3.9, 4.6]) { m.rod("insulator", [Xt(d), CROWN - 0.05, z], [Xt(d), CROWN + 0.22, z], 0.06, 6); } box("equipDark", 3.75, 4.75, 4.03, 0.42); }
    else { cable(GAP, -1); box("equip", 1.6, 4.7, 4.08, 0.62, 4); }
    housing("equip", 5.0, 7.9, 4.2, 0.95, 0.62, [true, false, true]);
    housing("equipDark", 8.3, 12.5, 4.3, 1.0, 0.72, [false, true, true, true, false], 0.42);
    box("equip", 12.9, 14.6, 4.1, 0.68, 3); box("equipDark", 14.95, 16.6, 4.05, 0.6, 2); box("equip", 16.9, 18.2, 4.08, 0.55, 1);
    cable(D - GAP, 1);
  });
}

/** The boxes hanging below the skirt between the bogies, the end beams over the joints' bogies. */
export function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const from = end ? JOIN : GAP;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, hw: number): void => block(m, mat, Math.min(X(d0 - from), X(d1 - from)), Math.max(X(d0 - from), X(d1 - from)), y0, y1, -hw, hw);
  const boxes: ReadonlyArray<readonly [number, number, number]> = end ? [[8.6, 10.2, 0.4], [10.6, 12.9, 0.36], [13.3, 14.6, 0.41], [15.0, 17.6, 0.37], [18.0, 20.6, 0.4]] : [[3.4, 5.0, 0.4], [5.4, 7.9, 0.36], [8.3, 9.4, 0.41], [9.8, 12.4, 0.37], [12.8, 14.2, 0.41], [14.6, 16.4, 0.38]];
  for (const [d0, d1, y] of boxes) cube("under", d0, d1, y, FOOT + 0.02, 1.2);
}

// ---------------------------------------------------------------------------
// the bogies (3114 J40 559, 3146): a deep grey frame arched over the wheels, the big air spring sunk
// between them, coil springs on the axle boxes, a long yaw damper hanging from the body's bracket

const HALF = WHEELBASE / 2;
// the 18-sided wheel stands on its flat
const AY = WHEEL_R * Math.cos(Math.PI / 18);
const [Z0, Z1] = [0.93, 1.13];

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, AY);
    m.sweep("steel", "z", axle, -0.92, axle, 0.92);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(18, WHEEL_R, 0, x, AY), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, WHEEL_R * 0.84, 0, x, AY), side(s, 0.8, 0.82));
    }
  });
}
/** The side frame from the bogie's middle to its end, [out, height]; its middle part from `cut` on. */
const FRAME: ReadonlyArray<readonly [number, number]> = [[0.44, 0.5], [0.64, 0.68], [0.8, 0.85], [HALF + 0.35, 0.9], [HALF + 0.8, 0.84], [HALF + 0.8, 0.7], [HALF + 0.3, 0.7], [HALF - 0.05, 0.745], [HALF - 0.42, 0.66], [0.62, 0.36], [0.5, 0.27]];
function frameHalf(m: MeshBuilder, xc: number, s: number, k: number, cut: number): void {
  const p = [[cut, 0.5], ...FRAME, [cut, 0.27]].map((q): [number, number] => [xc + k * q[0]!, q[1]!]);
  extrude(m, "bogie", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, Z0, Z1));
}
/** One axle's gear on one side: the axle box, its springs and guide, the damper, the box at the frame's end, the cables. */
function axleGear(m: MeshBuilder, xc: number, s: number, k: number): void {
  const x = xc + k * HALF;
  m.scope("axle box", () => {
    extrude(m, "bogieDark", "z", ngon(10, 0.185, 0, x, AY), side(s, 0.91, 1.15));
    extrude(m, "bogieLight", "z", ngon(10, 0.135, 0, x, AY), side(s, 1.15, 1.2));
    extrude(m, "bogieDark", "z", ngon(6, 0.06, 0, x, AY), side(s, 1.2, 1.215));
    // the guide arm toward the bogie's middle
    const arm: Array<[number, number]> = [[x - k * 0.1, AY - 0.12], [x - k * 0.1, AY + 0.11], [x - k * 0.62, 0.5], [x - k * 0.62, 0.34]];
    extrude(m, "bogieDark", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.95, 1.08));
    const at = (r: number): Ring => ngon(10, r, 0, x, s * 1.03);
    m.prism("spring", at(0.175), AY + 0.15, 0.68, false);
    m.prism("bogieLight", at(0.205), 0.655, 0.69);
    m.prism("bogie", at(0.19), 0.72, 0.925);
  });
  const xd = x + k * 0.33;
  m.rod("damper", [xd, 0.4, s * 1.19], [xd, 0.63, s * 1.19], 0.042, 6);
  m.rod("steel", [xd, 0.63, s * 1.19], [xd, 0.82, s * 1.19], 0.024, 5, false);
  block(m, "signWhite", xd - 0.028, xd + 0.028, 0.5, 0.58, ...side(s, 1.225, 1.236));
  block(m, "bogie", Math.min(x + k * 0.14, xd + k * 0.05), Math.max(x + k * 0.14, xd + k * 0.05), 0.33, 0.4, ...side(s, 1.05, 1.23));
  // the sand box at the frame's end, the pipe to the rail
  const xe = x + k * 0.66;
  block(m, "bogie", xe - 0.14, xe + 0.14, 0.34, 0.8, ...side(s, 1.0, 1.2));
  block(m, "bogieLight", xe - 0.1, xe + 0.1, 0.42, 0.68, ...side(s, 1.2, 1.21));
  block(m, "bogieDark", xe - 0.04, xe + 0.04, 0.12, 0.34, ...side(s, 0.7, 0.78));
  block(m, "bogieDark", xe - 0.04, xe + 0.04, 0.28, 0.34, ...side(s, 0.78, 1.04));
  // the pale brake hose over the axle box
  const hose: Vec3[] = [[x - k * 0.42, 0.9, s * 1.19], [x - k * 0.36, 0.66, s * 1.23], [x - k * 0.26, 0.55, s * 1.24], [x - k * 0.12, 0.52, s * 1.22]];
  for (let i = 0; i + 1 < hose.length; i++) m.rod("hose", hose[i]!, hose[i + 1]!, 0.016, 4, false);
  // the brake's calliper between the wheels
  block(m, "bogieDark", x - k * 0.62 - 0.1, x - k * 0.62 + 0.1, 0.3, 0.605, ...side(s, 0.45, 0.88));
}
function airSpring(m: MeshBuilder, x: number, s: number, r: number): void {
  m.scope("air spring", () => {
    const at = (q: number): Ring => ngon(14, q, 0, x, s * 0.93);
    m.prism("bogieLight", at(r * 0.62), 0.5, 0.62);
    m.loft("airbag", at(r * 0.7), 0.62, at(r), 0.7, false);
    m.loft("airbag", at(r), 0.7, at(r), 0.79, false);
    m.loft("airbag", at(r), 0.79, at(r * 0.8), 0.87, false);
    m.prism("bogieLight", at(r * 0.9), 0.87, HEM - 0.004);
  });
}
/** The yaw damper of one side: from the body's bracket behind the middle down to the frame ahead of it. */
function yawDamper(m: MeshBuilder, xc: number, s: number, k: number): void {
  const z = s * 1.27, X = (u: number): number => xc + k * u;
  m.rod("damper", [X(0.78), 0.62, z], [X(-0.02), 0.52, z], 0.058, 8);
  m.rod("signBlue", [X(0.36), 0.5675, z], [X(0.31), 0.56125, z], 0.061, 8);
  m.rod("steel", [X(-0.02), 0.52, z], [X(-0.42), 0.47, z], 0.034, 6);
  block(m, "bogieLight", Math.min(X(-0.38), X(-0.5)), Math.max(X(-0.38), X(-0.5)), 0.36, 0.55, ...side(s, 1.12, 1.33));
  const arm: Array<[number, number]> = [[X(0.88), 0.55], [X(0.7), 0.55], [X(0.36), HEM - 0.005], [X(0.84), HEM - 0.005]];
  extrude(m, "bogieLight", "z", k < 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 1.17, 1.21));
  block(m, "bogieLight", Math.min(X(0.7), X(0.88)), Math.max(X(0.7), X(0.88)), 0.55, 0.7, ...side(s, 1.21, 1.335));
}

function wholeBogie(m: MeshBuilder, xc: number, joint: boolean): void {
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) { frameHalf(m, xc, s, k, 0); axleGear(m, xc, s, k); }
      if (joint) for (const x of [-0.34, 0.34]) airSpring(m, xc + x, s, 0.27); else airSpring(m, xc, s, 0.4);
      yawDamper(m, xc, s, s);
      // the lift damper beside the air spring, the rail brake between the wheels
      m.rod("damper", [xc + s * 0.58, 0.42, s * 1.18], [xc + s * 0.58, 0.9, s * 1.18], 0.04, 6);
      block(m, "bogieDark", xc - 0.62, xc + 0.62, 0.08, 0.2, ...side(s, 0.68, 0.8));
      for (const x of [-0.46, 0.4]) block(m, "bogie", xc + x, xc + x + 0.07, 0.2, 0.3, ...side(s, 0.7, 0.95));
    }
    block(m, "bogieDark", xc - 0.72, xc + 0.72, 0.36, 0.7, -0.66, 0.66);
    for (const k of [-1, 1]) block(m, "bogie", xc + k * (HALF + 0.7) - 0.05, xc + k * (HALF + 0.7) + 0.05, 0.7, 0.82, -Z0, Z0);
  });
  if (!joint) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(8, 0.24, 0, xc + k * (HALF - 0.36), 0.5); m.sweep("equipDark", "z", c, -0.44, c, 0.44); } });
}
/** The end car's motor bogie behind the cab. */
export function motorBogie(m: MeshBuilder, xc: number): void { wholeBogie(m, xc, false); }
/** The Jacobs bogie under a joint. */
export function jointBogie(m: MeshBuilder, xc: number): void { wholeBogie(m, xc, true); }
/** A lone car's half of the joint's bogie: one axle at x, `k` the direction to the joint, the frame ending under the car's own end. */
export function loneAxle(m: MeshBuilder, x: number, k: number): void {
  const xc = x + k * HALF, cut = 0.3;
  wheelset(m, x);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      frameHalf(m, xc, s, -k, cut);
      axleGear(m, xc, s, -k);
      airSpring(m, xc - k * (cut + 0.27), s, 0.26);
      block(m, "bogieDark", Math.min(xc - k * cut, xc - k * 0.62), Math.max(xc - k * cut, xc - k * 0.62), 0.08, 0.2, ...side(s, 0.68, 0.8));
      block(m, "bogie", xc - k * 0.44 - 0.035, xc - k * 0.44 + 0.035, 0.2, 0.3, ...side(s, 0.7, 0.95));
    }
    block(m, "bogieDark", Math.min(xc - k * cut, xc - k * 0.72), Math.max(xc - k * cut, xc - k * 0.72), 0.36, 0.7, -0.66, 0.66);
    block(m, "bogie", x - k * 0.7 - 0.05, x - k * 0.7 + 0.05, 0.7, 0.82, -Z0, Z0);
  });
}
