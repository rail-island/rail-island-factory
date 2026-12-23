// The RegioPanter's and InterPanter's cars behind the cab (regioPanterNose.ts): the sides of each class
// and car, the lettering, the white slope and the fairing behind the cab, the equipment on the roof, the
// skirts' marks, the car ends and the bogies. Measured on the photographs in assets/cd-640, cd-650 and
// cd-660: the side-on Blansko picture gives the 640's left side (44.8 px/m), rays through the fitted
// cameras the other sides. End cars are measured by d behind the wings' feet, middle cars by d behind
// their front end wall; "right" is a car's own right, +z where it faces +x.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import { strokeText } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { drawPanterNose, emblem, FAIRING_END, JOIN, SIDE } from "./regioPanterNose.ts";

type At = (d: number) => number;
export type PanterClass = "640" | "650" | "660";
/** `lead` the pantograph car (640, 650, 660), `rear` the car at the other end (641, 651, 661), `middle` between them (642, 662). */
export type PanterCar = "lead" | "rear" | "middle";

// ---------------------------------------------------------------------------
// layout

/** Sill and head: the high windows over the bogies, the low ones over the low floor. */
export const HIGH: Pt = [1.92, 2.96];
export const LOW: Pt = [1.31, 2.37];
/** A door's foot, its leaves' head, the leaves' panes (sill, head, width). */
export const DOOR_Y: Pt = [0.52, 2.76];
export const LEAF_GLASS = [1.34, 2.36, 0.58] as const;
export const LEAF = 0.9;
/** The middle cars' body length. */
export const MID_L = 26.0;

type Spans = ReadonlyArray<readonly [number, number]>;
const END_HIGH: Spans = [[3.49, 4.8], [20.7, 22.0], [22.42, 23.73], [24.17, 25.45]];
const MID_HIGH: Spans = [[0.42, 1.7], [2.14, 3.44], [3.86, 5.16], [20.84, 22.14], [22.56, 23.86], [24.3, 25.58]];
const FOUR: Spans = [[9.47, 10.77], [11.22, 12.52], [12.97, 14.27], [14.72, 16.02]];

interface Sides { doors: readonly number[]; high: Spans; both: Spans; right: Spans; left: Spans }
const SIDES: Record<PanterClass, Record<PanterCar, Sides>> = {
  // the two powered end cars alike but for the right side: the wheelchair toilet's blank wall on the
  // pantograph car (Blansko, Vranovice), four windows on the other (Adamov)
  "640": {
    lead: { doors: [7.3, 16.38], high: END_HIGH, both: [[5.22, 6.53]], right: [[11.75, 12.35], [12.97, 14.27], [14.72, 16.02], [18.95, 20.25]], left: [...FOUR, [19.0, 19.65]] },
    rear: { doors: [7.3, 16.38], high: END_HIGH, both: [[5.22, 6.53], ...FOUR], right: [[18.95, 20.25]], left: [[19.0, 19.65]] },
    // four low windows on the left (Hodonin), three on the right (Blansko)
    middle: { doors: [7.67, 16.53], high: MID_HIGH, both: [[5.7, 7.0], [9.75, 11.05], [11.48, 12.78], [13.21, 14.51]], right: [[18.98, 20.28]], left: [[14.94, 16.24], [19.2, 19.85]] },
  },
  "650": {
    lead: { doors: [7.3, 16.38], high: END_HIGH, both: [[5.22, 6.53]], right: [[11.75, 12.35], [12.97, 14.27], [14.72, 16.02], [18.95, 20.25]], left: [...FOUR, [19.0, 19.65]] },
    rear: { doors: [7.3, 16.38], high: END_HIGH, both: [[5.22, 6.53], ...FOUR], right: [[18.95, 20.25]], left: [[19.0, 19.65]] },
    middle: { doors: [7.67, 16.53], high: MID_HIGH, both: FOUR, right: [], left: [] },
  },
  // one door a side: the 660's right side in Brno, its left at Zajeci; the 661's left on the Brno viaduct
  // and in Olomouc (its right side taken alike); the 662's right in Brno and on the viaduct, its left at Zajeci
  "660": {
    lead: { doors: [7.3], high: END_HIGH, both: [[5.28, 5.9], [11.85, 12.5], [13.05, 14.3], [14.77, 16.03], [16.5, 17.76], [18.25, 19.5]], right: [], left: [[9.6, 10.86]] },
    rear: { doors: [7.3], high: END_HIGH, both: [[5.28, 5.9], [9.6, 10.86], [11.33, 12.59], [13.06, 14.32], [14.79, 16.05], [16.52, 17.78], [18.25, 19.51]], right: [], left: [] },
    middle: { doors: [16.53], high: MID_HIGH, both: [[6.07, 7.33], [7.79, 9.05], [9.51, 10.77], [11.23, 12.49], [12.95, 14.21]], right: [[18.95, 20.25]], left: [[14.67, 15.93], [19.2, 19.85]] },
  },
};

const behind = (spans: Spans, d: number): Array<[number, number]> => spans.map((w): [number, number] => [w[0] - d, w[1] - d]);
/** The kit's layout of a car: rows 0 the high windows, 1 the low ones on both sides, 2 on the right alone, 3 on the left. */
export function panterLayout(cls: PanterClass, car: PanterCar): SeriesLayout {
  const q = SIDES[cls][car], o = car === "middle" ? 0 : JOIN;
  return {
    doors: q.doors.flatMap((d): Array<[number, number, number]> => [[d - o, d + LEAF - o, -1], [d + LEAF - o, d + 2 * LEAF - o, 1]]),
    windows: [], rows: [behind(q.high, o), behind(q.both, o), behind(q.right, o), behind(q.left, o)], rowSides: [0, 0, 1, -1],
  };
}

// ---------------------------------------------------------------------------
// paint on the upright sides

/** A convex polygon [d, y] on side s, `proud` off the side. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  const z = s * (SIDE.W + proud), pts: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) for (const k of [0, i, i + 1]) pts.push([X(poly[k]![0]), poly[k]![1], z]);
  m.facets(mat, pts, [0, 0, s]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const fan = (poly: readonly Pt[]): Pt[] => { const out: Pt[] = []; for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0]!, poly[i]!, poly[i + 1]!); return out; };
/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (SIDE.W + proud)]), [0, 0, s]);
}
const letters = (text: string, h: number, w: number, gap: number, stroke: number, u0 = 0, v0 = 0): Pt[] => strokeText(text, u0, v0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
/** A square's outline, t thick. */
const frame = (u: number, v: number, w: number, h: number, t: number): Pt[] => [...fan(rect(u, u + w, v, v + t)), ...fan(rect(u, u + w, v + h - t, v + h)), ...fan(rect(u, u + t, v + t, v + h - t)), ...fan(rect(u + w - t, u + w, v + t, v + h - t))];
/** The leaping panther's head before the train's name, 0.42 m wide, its lower edge on 0. */
const PANTHER: Pt[] = [...fan([[0, 0.17], [0.03, 0.12], [0.12, 0.13], [0.2, 0.2], [0.18, 0.29], [0.1, 0.27]]), ...fan([[0.18, 0.29], [0.2, 0.2], [0.3, 0.1], [0.42, 0.03], [0.42, 0.24], [0.3, 0.33]]), ...fan([[0.2, 0.2], [0.13, 0.08], [0.17, 0.05], [0.26, 0.13]])];

/** The class figure's box and the pictograms under it, `d` its middle. */
function classBoxes(m: MeshBuilder, X: At, e: number, s: number, d: number, classes: readonly string[], top: number): void {
  const left = d + s * e * 0.15;
  classes.forEach((n, i) => {
    const y = top - 0.31 - i * 0.37;
    read(m, X, e, s, "signPale", frame(0, 0, 0.3, 0.31, 0.014), left, y);
    read(m, X, e, s, "signWhite", letters(n, 0.19, 0.13, 0, 0.036, 0.085, 0.06), left, y);
  });
  const y0 = top - 0.37 * classes.length - 0.02;
  for (let r = 0; r < 3; r++) for (const u of [0, 0.17]) read(m, X, e, s, r === 2 ? "navy" : "signPale", fan(rect(u, u + 0.13, 0, 0.13)), left, y0 - 0.13 - r * 0.165);
  for (let r = 0; r < 2; r++) for (const u of [0, 0.17]) read(m, X, e, s, "blue", fan(rect(u + 0.035, u + 0.09, 0.03, 0.1)), left, y0 - 0.13 - r * 0.165, 0.008);
}

/** The first class's yellow line, d by car. */
function yellowLine(cls: PanterClass, car: PanterCar, plain: boolean): Pt | undefined {
  if (cls !== "660") return car === "lead" ? [JOIN + 0.012, 7.3] : undefined;
  if (car === "rear") return [13.0, 16.7];
  return car === "middle" && !plain ? [9.2, 14.4] : undefined;
}

export interface CarLook { cls: PanterClass; car: PanterCar; number: string; destination?: readonly [string, string]; /** The 660.1's middle car without first class. */ plain: boolean }

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, look: CarLook, length: number): void {
  const { cls, car } = look, q = SIDES[cls][car], end = car !== "middle", right = s * e > 0;
  const y = yellowLine(cls, car, look.plain);
  if (y) m.scope("first class line", () => flat(m, X, s, "yellow", rect(y[0], y[1], 2.97, SIDE.blue - 0.002), 0.004));
  m.scope("company", () => {
    // the emblem, the railway's name; behind the seam on end cars, by the rear end on middle ones
    const left = end ? (right ? 4.57 : 2.57) : right ? 24.6 : 22.6, k = -s * e;
    read(m, X, e, s, "lettering", emblem(0.34), left + k * 0.27, 1.42);
    read(m, X, e, s, "lettering", letters("\u010cesk\u00e9 dr\u00e1hy", 0.2, 0.1, 0.03, 0.042), left + k * 0.6, 1.52);
  });
  m.scope("train name", () => {
    const inter = cls === "660", x0 = end ? (right ? 23.9 : 22.2) : right ? 3.9 : 0.75, k = -s * e;
    read(m, X, e, s, "lettering", PANTHER, x0, 1.46);
    read(m, X, e, s, "lettering", letters(inter ? "Inter" : "Regio", 0.33, 0.17, 0.05, 0.034), x0 + k * 0.42, 1.47);
    read(m, X, e, s, "lettering", letters("Panter", 0.33, 0.185, 0.055, 0.058), x0 + k * 1.54, 1.47);
  });
  m.scope("class signs", () => {
    if (end) classBoxes(m, X, e, s, 5.02, cls === "660" ? (car === "rear" ? ["1", "2"] : ["2"]) : car === "lead" ? ["1", "2"] : ["2"], 2.95);
    classBoxes(m, X, e, s, end ? 20.48 : 20.62, ["2"], 2.95);
    if (!end) classBoxes(m, X, e, s, 5.38, y ? ["1", "2"] : ["2"], 2.95);
  });
  m.scope("number", () => {
    const at = end ? (right ? 13.97 : 11.57) : right ? 14.2 : 11.8;
    read(m, X, e, s, "lettering", letters("CZ \u010cD 94 54 1 " + look.number, 0.13, 0.076, 0.028, 0.022), at, 0.735);
  });
  m.scope("doors' marks", () => q.doors.forEach((d) => {
    const mid = d + LEAF, z = s * (SIDE.W + 0.035);
    // the gutter over the door, wider than it
    m.rod("gutterBlue", [X(d - 0.5), 2.945, z], [X(d + 2 * LEAF + 0.5), 2.945, z], 0.016, 4);
    for (const k of [-1, 1]) {
      // the white-framed signs across the band's height on both leaves
      const u = mid + k * 0.46;
      read(m, X, e, s, "signPale", frame(-0.16, 0, 0.32, 0.33, 0.02), u, 0.9, 0.028);
      const p: Pt[] = k < 0 ? [...fan(ngon(8, 0.06, 0, 0, 0.11).map((v): Pt => [v[0], v[1]])), ...fan(rect(-0.03, 0.02, 0.15, 0.28))] : [...fan(ngon(8, 0.045, 0, -0.07, 0.11).map((v): Pt => [v[0], v[1]])), ...fan(ngon(8, 0.045, 0, 0.07, 0.11).map((v): Pt => [v[0], v[1]])), ...fan([[-0.07, 0.13], [0.07, 0.13], [0.02, 0.23], [-0.04, 0.23]])];
      read(m, X, e, s, "signWhite", p, u, 0.9, 0.028);
    }
    // the opening button on the rear leaf's edge, the leaves' joint
    flat(m, X, s, "seamDark", rect(mid - 0.009, mid + 0.009, DOOR_Y[0] + 0.01, DOOR_Y[1]), 0.03);
    flat(m, X, s, "yellow", ngon(8, 0.035, 0, mid + 0.07, 1.24).map((v): Pt => [v[0], v[1]]), 0.031);
    // the red emergency box beside the door
    const r = d < 12 ? d - 0.3 : d + 2 * LEAF + 0.3;
    flat(m, X, s, "signRed", rect(r - 0.07, r + 0.07, 1.33, 1.6), 0.006);
    flat(m, X, s, "signWhite", rect(r - 0.03, r + 0.03, 1.38, 1.44), 0.009);
  }));
  m.scope("side marks", () => {
    // small lids and labels along the grey band, lifting marks on the skirt
    const marks: Spans = end ? [[5.95, 6.2], [10.2, 10.3], [19.4, 19.5], [23.2, 23.45]] : [[2.3, 2.55], [6.4, 6.5], [12.6, 12.7], [23.2, 23.45]];
    for (const w of marks) if (!q.doors.some((d) => w[1] > d - 0.05 && w[0] < d + 2 * LEAF + 0.05)) flat(m, X, s, "seamDark", rect(w[0], w[1], 1.02, 1.08), 0.004);
    for (const d of end ? [5.35, 9.9, 14.9] : [6.1, 10.4, 15.4]) flat(m, X, s, "signWhite", rect(d, d + 0.07, 0.6, 0.68), 0.004);
    // the rows of label text at the car's ends
    for (const d of [length - 1.5, length - 0.75]) { flat(m, X, s, "signDim", rect(d, d + 0.34, 1.07, 1.1), 0.004); flat(m, X, s, "signDim", rect(d, d + 0.26, 1.0, 1.03), 0.004); }
  });
  if (cls === "660" && ((car === "lead" && right) || (car === "rear" && !right))) m.scope("funding board", () => {
    // the white board of the European funds, on the side both end cars turn to the same platform
    const [d0, d1]: Pt = car === "lead" ? [12.8, 17.0] : [10.9, 14.9], top = 2.93, foot = 2.44, w = d1 - d0, left = right ? d1 : d0;
    flat(m, X, s, "signPale", rect(d0, d1, foot, top), 0.005);
    read(m, X, e, s, "euBlue", fan(rect(w * 0.47, w * 0.55, 0.12, 0.38)), left, foot, 0.009);
    read(m, X, e, s, "signDim", [...fan([[w * 0.25, 0.1], [w * 0.31, 0.1], [w * 0.31, 0.42]]), ...fan([[w * 0.76, 0.42], [w * 0.8, 0.1], [w * 0.81, 0.4]])], left, foot, 0.009);
    for (const u of [0.04, 0.34, 0.58, 0.85]) for (let i = 0; i < 3; i++) read(m, X, e, s, "signDim", fan(rect(w * u, w * (u + 0.1 - 0.015 * i), 0.17 + i * 0.08, 0.195 + i * 0.08)), left, foot, 0.009);
  });
  if (end) m.scope("camera", () => {
    // the camera's black pod behind the seam, in a mirror's place (kept within the 3.1 m gauge)
    const pod: ReadonlyArray<readonly [number, number]> = [[1.405, 0.055], [1.49, 0.075], [1.54, 0.06]];
    const ring = (r: number): Ring => ngon(10, 1, 0, 0, 0).map((p): [number, number] => [X(2.62) + p[0] * r * 1.7, 2.755 + p[1] * r]);
    for (let i = 0; i + 1 < pod.length; i++) { const a = pod[i]!, b = pod[i + 1]!; if (s > 0) m.sweep("rubber", "z", ring(a[1]), a[0], ring(b[1]), b[0]); else m.sweep("rubber", "z", ring(b[1]), -b[0], ring(a[1]), -a[0]); }
  });
}

// ---------------------------------------------------------------------------
// the roof

/** The equipment deck's height inside the eaves and the duct along its middle. */
const DECK = 3.6, DUCT = 3.75, DUCT_HW = 0.6;
const slopeZ = (y: number): number => SIDE.W - ((y - SIDE.gutter) * (SIDE.W - SIDE.eave[1])) / (SIDE.eave[0] - SIDE.gutter);

function roof(m: MeshBuilder, X: At, look: CarLook, length: number): void {
  const end = look.car !== "middle", from = end ? JOIN : 0, e = Math.sign(X(0) - X(1));
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  /** A strip along the roof between two points [y, z] of its section. */
  const strip = (mat: string, s: number, d0: number, d1: number, p: Pt, q: Pt): void => {
    const a: Vec3 = [X(d0), p[0], s * p[1]], b: Vec3 = [X(d1), p[0], s * p[1]], c: Vec3 = [X(d1), q[0], s * q[1]], d: Vec3 = [X(d0), q[0], s * q[1]];
    m.facets(mat, [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
  };
  const eave: Pt[] = [[SIDE.eave[0], SIDE.eave[1]], [SIDE.eave[0] + 0.035, SIDE.eave[1] - 0.04], [DECK, 1.12], [DECK, DUCT_HW - 0.02]];
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    strip("white", s, from, length, [SIDE.gutter, SIDE.W], SIDE.eave);
    for (let i = 0; i + 1 < eave.length; i++) strip(i === 0 ? "white" : "equipDark", s, end ? (i === 0 ? FAIRING_END : JOIN) : 0, length, eave[i]!, eave[i + 1]!);
    // the long joint under the eave
    const y = 3.505, z = slopeZ(y);
    m.rod("seamPale", [X(from), y, s * (z + 0.002)], [X(length), y, s * (z + 0.002)], 0.006, 3);
    if (end) m.scope("fairing", () => {
      // the white triangle sinking from the wing's crest to the eave
      const n: Vec3 = [0, 0.5, s];
      const a: Vec3 = [X(JOIN), SIDE.eave[0], s * SIDE.eave[1]], b: Vec3 = [X(FAIRING_END), SIDE.eave[0] + 0.02, s * SIDE.eave[1]];
      const c0: Vec3 = [X(JOIN), 3.65, s * 1.135], c1: Vec3 = [X(JOIN), 3.75, s * 1.06], c2: Vec3 = [X(JOIN), 3.825, s * 1.0];
      m.facets("white", [a, b, c0, c0, b, c1, c1, b, c2], n);
      const back = (p: Vec3): Vec3 => [p[0], p[1] - 0.01, p[2] - s * 0.03];
      m.facets("equipDark", [a, b, c0, c0, b, c1, c1, b, c2].map(back), [0, -0.5, -s]);
      m.rod("seamDark", [X(JOIN), SIDE.eave[0], s * (SIDE.eave[1] + 0.003)], [X(FAIRING_END), SIDE.eave[0], s * (SIDE.eave[1] + 0.003)], 0.008, 4);
    });
  });
  m.scope("duct", () => cube("equipDark", from + 0.01, length + 0.012, DECK - 0.1, DUCT, -DUCT_HW, DUCT_HW));
  /** A case with chamfered shoulders, its top in another paint, slats and lids along its sides; `ramp` slants its ends. */
  const box = (name: string, d0: number, d1: number, y1: number, hw: number, body: string, top: string, ramp: Pt = [0, 0], lids = 3): void => m.scope(name, () => {
    const y0 = DECK - 0.01, yk = y1 - 0.17, hk = hw - 0.24;
    const p = (d: number, y: number, z: number): Vec3 => [X(d), y, z];
    const r0 = ramp[0], r1 = ramp[1], h = y1 - y0, k = (yk - y0) / h;
    const a = [d0, d0 + r0 * k, d0 + r0], b = [d1, d1 - r1 * k, d1 - r1];
    for (const s of [1, -1]) {
      m.facets(body, [p(a[0]!, y0, s * hw), p(b[0]!, y0, s * hw), p(b[1]!, yk, s * hw), p(a[0]!, y0, s * hw), p(b[1]!, yk, s * hw), p(a[1]!, yk, s * hw)], [0, 0, s]);
      m.facets(top, [p(a[1]!, yk, s * hw), p(b[1]!, yk, s * hw), p(b[2]!, y1, s * hk), p(a[1]!, yk, s * hw), p(b[2]!, y1, s * hk), p(a[2]!, y1, s * hk)], [0, 0.13, s * 0.09]);
      const w = (d1 - r1 - d0 - r0) / lids;
      for (let i = 0; i < lids; i++) {
        const u = d0 + r0 + w * (i + 0.07), v = d0 + r0 + w * (i + 0.93);
        const f = i % 2 === 0 ? 0.07 : 0.05, q: Vec3[] = [p(u, y0 + f, s * (hw + 0.006)), p(v, y0 + f, s * (hw + 0.006)), p(v, yk - f + 0.02, s * (hw + 0.006)), p(u, yk - f + 0.02, s * (hw + 0.006))];
        m.facets(i % 2 === 0 ? "slotDark" : "equipLid", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 0, s]);
      }
    }
    m.facets(top, [p(a[2]!, y1, -hk), p(b[2]!, y1, -hk), p(b[2]!, y1, hk), p(a[2]!, y1, -hk), p(b[2]!, y1, hk), p(a[2]!, y1, hk)], [0, 1, 0]);
    for (const q of [[a, e], [b, -e]] as Array<[number[], number]>) {
      const t = q[0], ring: Vec3[] = [p(t[0]!, y0, -hw), p(t[0]!, y0, hw), p(t[1]!, yk, hw), p(t[2]!, y1, hk), p(t[2]!, y1, -hk), p(t[1]!, yk, -hw)], pts: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) pts.push(ring[0]!, ring[i]!, ring[i + 1]!);
      m.facets(body, pts, [q[1], 0.2, 0]);
    }
  });
  const ribs = (d0: number, d1: number, y: number, hw: number, n: number): void => { for (let i = 0; i <= n; i++) { const d = d0 + ((d1 - d0) * i) / n; m.facets("steel", [[X(d - 0.03), y + 0.004, -hw], [X(d - 0.03), y + 0.004, hw], [X(d + 0.03), y + 0.004, hw], [X(d - 0.03), y + 0.004, -hw], [X(d + 0.03), y + 0.004, hw], [X(d + 0.03), y + 0.004, -hw]], [0, 1, 0]); } };
  const fanAt = (d: number, y: number, z: number, r: number): void => { m.prism("slotDark", ngon(14, r, 0, X(d), z), y - 0.05, y + 0.012); m.prism("steel", ngon(8, r * 0.25, 0, X(d), z), y, y + 0.028); };
  /** The air reservoirs lying lengthwise on their cradle, the pipe before them. */
  const tanks = (d0: number, d1: number): void => m.scope("air reservoirs", () => {
    cube("equipDark", d0 - 0.45, d1 + 0.1, DECK - 0.01, 3.68, -0.95, 0.95);
    for (const z of [0.72, -0.72]) {
      m.rod("tank", [X(d0 + 0.07), 3.835, z], [X(d1 - 0.07), 3.835, z], 0.165, 14);
      m.rod("tank", [X(d0), 3.835, z], [X(d1), 3.835, z], 0.105, 12);
      for (const d of [d0 + 0.3, d1 - 0.3]) cube("equipDark", d - 0.03, d + 0.03, 3.67, 3.8, z - 0.18, z + 0.18);
      m.rod("steel", [X(d0 - 0.45), 3.7, z * 1.35], [X(d0 + 0.1), 3.86, z * 1.15], 0.014, 5);
      m.rod("steel", [X(d0 + 0.1), 3.68, z * 1.36], [X(d1 + 0.05), 3.68, z * 1.36], 0.014, 5);
    }
  });
  const post = (d: number, z: number, y0: number, h: number, mat = "insulator"): void => {
    m.rod(mat, [X(d), y0 - 0.01, z], [X(d), y0 + h, z], 0.036, 5, false);
    for (let k = 0; k < 2; k++) m.rod(mat, [X(d), y0 + 0.07 + k * 0.1, z], [X(d), y0 + 0.11 + k * 0.1, z], 0.07, 6);
  };
  const busbar = (d0: number, d1: number, z: number, y: number): void => m.rod("steel", [X(d0), y, z], [X(d1), y, z], 0.016, 4);
  m.scope("roof equipment", () => {
    if (end) {
      // the cab's air conditioning standing behind the crest: dark flanks between the fairings, a pale ribbed lid
      const y0 = 3.6;
      m.scope("cab air conditioning", () => {
        const ring: Ring = [[-0.94, y0], [0.94, y0], [0.94, 3.74], [0.62, 3.99], [-0.62, 3.99], [-0.94, 3.74]];
        m.sweep("equip", "x", ring, Math.min(X(JOIN + 0.012), X(4.85)), ring, Math.max(X(JOIN + 0.012), X(4.85)));
        // the lid, its front end slanting up
        const lid = (d0: number, d1: number, y: number, hw: number): Vec3[] => [[X(d0), 3.94, -hw], [X(d0), 3.94, hw], [X(d1), y, hw], [X(d0), 3.94, -hw], [X(d1), y, hw], [X(d1), y, -hw]];
        cube("equip", 2.3, 2.95, 3.95, 4.09, -0.6, 0.6);
        m.facets("equip", lid(2.02, 2.3, 4.09, 0.6), [e * 0.3, 1, 0]);
        cube("equipLight", 2.95, 4.4, 3.98, 4.1, -0.56, 0.56);
        ribs(3.05, 4.33, 4.1, 0.52, 9);
        cube("equip", 4.4, 4.8, 3.98, 4.08, -0.56, 0.56);
        for (const s of [1, -1]) {
          for (let i = 0; i < 3; i++) cube("slotDark", 3.2 + i * 0.52, 3.62 + i * 0.52, 3.625, 3.73, ...side(s, 0.93, 0.952));
          // the black inlet's round fan in the slanting rear corner
          m.rod("equipLid", [X(4.62), 3.82, s * 0.62], [X(4.98), 3.82, s * 0.86], 0.165, 12);
          m.rod("slotDark", [X(4.98), 3.82, s * 0.86], [X(4.99), 3.82, s * 0.867], 0.135, 12);
          m.rod("steel", [X(4.99), 3.82, s * 0.867], [X(5.0), 3.82, s * 0.874], 0.045, 6);
        }
      });
      box("saloon air conditioning", 5.35, 8.1, 4.09, 0.86, "equip", "equipLid", [0.45, 0.55], 3);
      fanAt(6.25, 4.09, 0, 0.3); fanAt(7.1, 4.09, 0, 0.3);
      tanks(8.96, 10.3);
      box("traction converter", 10.6, 14.0, 4.05, 0.86, "equipDark", "equip", [0.06, 0.06], 5);
      for (const s of [1, -1]) cube("equipLight", 10.7, 13.9, 3.83, 3.865, ...side(s, 0.855, 0.875));
      if (look.car === "lead") {
        box("brake resistor", 14.15, 16.6, 4.13, 0.86, "equip", "equipLight", [0.18, 0.18], 3);
        m.scope("high-voltage deck", () => {
          // the switches and the breaker ahead of the pantograph, the line behind it to the transformer's cooler
          cube("equipDark", 16.9, 24.0, DECK - 0.01, 3.69, -1.0, 1.0);
          cube("equip", 17.75, 19.15, 3.69, 3.98, -0.62, 0.3);
          cube("equipLid", 17.85, 19.05, 3.975, 4.0, -0.52, 0.2);
          for (const z of [0.72, -0.84]) { post(17.2, z, 3.69, 0.28); post(18.0, z, 3.69, 0.28); post(18.85, z, 3.69, 0.28); busbar(17.1, 18.95, z, 3.97); }
          for (const z of [0.74, -0.74]) { post(22.0, z, 3.69, 0.26); post(23.4, z, 3.69, 0.26); busbar(21.9, 23.9, z, 3.96); }
          m.rod("steel", [X(19.0), 3.99, 0.72], [X(19.75), 4.02, 0.45], 0.016, 5);
          cube("equip", 22.2, 23.2, 3.69, 3.9, -0.35, 0.35);
          m.rod("insulator", [X(23.55), 3.85, -0.3], [X(23.55), 3.85, 0.3], 0.12, 10);
        });
        box("transformer cooler", 24.1, length - 0.12, 4.12, 0.86, "equipLight", "equipLight", [0.2, 0.05], 2);
      } else {
        // no high voltage on the car at the other end: a low deck with the aerials, the second air conditioning
        for (const d of [16.4, 17.5]) { m.prism("equipDark", ngon(8, 0.1, 0, X(d), 0), DUCT - 0.01, 3.84); m.rod("equipDark", [X(d), 3.83, 0], [X(d), 4.05, 0], 0.03, 6); }
        cube("equipDark", 14.4, 20.9, DECK - 0.01, 3.69, -1.0, 1.0);
        for (const s of [1, -1]) for (let i = 0; i < 6; i++) cube("equipLid", 14.55 + i * 1.05, 15.45 + i * 1.05, 3.685, 3.71, ...side(s, 0.64, 0.96));
        box("saloon air conditioning 2", 21.4, 24.7, 4.1, 0.86, "equip", "equipLid", [0.4, 0.4], 3);
        fanAt(22.45, 4.1, 0, 0.3); fanAt(23.6, 4.1, 0, 0.3);
      }
      return;
    }
    box("saloon air conditioning", 0.7, 4.0, 4.09, 0.86, "equip", "equipLid", [0.4, 0.45], 3);
    fanAt(1.8, 4.09, 0, 0.3); fanAt(2.9, 4.09, 0, 0.3);
    box("auxiliary converter", 4.6, 7.7, 4.0, 0.86, "equipDark", "equip", [0.08, 0.08], 4);
    tanks(8.4, 9.75);
    box("traction converter", 10.1, 14.4, 4.05, 0.86, "equipDark", "equip", [0.06, 0.06], 5);
    box("brake resistor", 14.9, 17.3, 4.1, 0.86, "equip", "equipLight", [0.18, 0.18], 3);
    cube("equipDark", 17.6, 21.2, DECK - 0.01, 3.69, -1.0, 1.0);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) cube("equipLid", 17.75 + i * 1.15, 18.75 + i * 1.15, 3.685, 3.71, ...side(s, 0.64, 0.96));
    box("saloon air conditioning 2", 21.7, 25.0, 4.09, 0.86, "equip", "equipLid", [0.45, 0.4], 3);
    fanAt(22.8, 4.09, 0, 0.3); fanAt(23.9, 4.09, 0, 0.3);
  });
  for (const d of end ? [length] : [0, length]) m.scope("end wall", () => endWall(m, X, d, d === 0 ? -1 : 1, e));
}

/** A car's inner end over the kit's wall: navy, closed up to the roof, the gangway's frame, the pale rim of the roof slope, the pipes down the corners. */
function endWall(m: MeshBuilder, X: At, d: number, out: number, e: number): void {
  const n: Vec3 = [-out * e, 0, 0], x = X(d + out * 0.004);
  const half: Pt[] = [[SIDE.gutter, SIDE.W], [SIDE.eave[0], SIDE.eave[1]], [DECK, 1.12]];
  const ring: Pt[] = [[1.0, SIDE.W], ...half, ...half.map((_, i): Pt => [half[half.length - 1 - i]![0], -half[half.length - 1 - i]![1]]), [1.0, -SIDE.W]], pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) pts.push([x, ring[0]![0], ring[0]![1]], [x, ring[i]![0], ring[i]![1]], [x, ring[i + 1]![0], ring[i + 1]![1]]);
  m.facets("navy", pts, n);
  const cube = (mat: string, k0: number, k1: number, y0: number, y1: number, z0: number, z1: number): void => { const p = X(d + out * k0), q = X(d + out * k1); block(m, mat, Math.min(p, q), Math.max(p, q), y0, y1, z0, z1); };
  for (const s of [1, -1]) {
    const z = side(s, 1.34, 1.4), b = side(s, 0.95, 1.2);
    cube("rubber", -0.02, 0.1, 0.62, 3.22, z[0], z[1]);
    cube("equipDark", 0.0, 0.1, 0.62, 0.95, b[0], b[1]); cube("equipDark", 0.0, 0.09, 2.95, 3.25, b[0], b[1]);
    m.rod("rubber", [X(d + out * 0.05), 2.95, s * 1.08], [X(d + out * 0.05), 0.95, s * 1.08], 0.025, 6);
  }
}

// ---------------------------------------------------------------------------
// under the floor

/** Half the kit's opening in the skirt over a bogie. */
const OPENING = 1.92;
function underfloor(m: MeshBuilder, X: At, trucks: readonly number[], from: number): void {
  const a = trucks[0]! + OPENING + 0.02, b = trucks[1]! - OPENING - 0.02;
  for (const s of [1, -1]) m.scope("skirt corners", () => {
    // the skirts' upper corners slanting into the bogies' openings
    for (const t of trucks) for (const k of [-1, 1]) {
      const d = t + k * (OPENING + 0.004);
      if (d < from + 0.3) continue;
      const q: Vec3[] = [[X(d - k * 0.6), SIDE.skirt - 0.002, s * (SIDE.W - 0.002)], [X(d), SIDE.skirt - 0.002, s * (SIDE.W - 0.002)], [X(d), 0.62, s * (SIDE.W - 0.002)]];
      m.facets("navy", q, [0, 0, s]);
      m.facets("navy", q.map((p): Vec3 => [p[0], p[1], p[2] - s * 0.02]), [0, 0, -s]);
    }
  });
  m.scope("underfloor", () => {
    // the shallow equipment pan under the low floor, its edges turned up, lids along it
    const pan: Ring = [[-1.12, 0.3], [1.12, 0.3], [1.32, 0.4], [1.32, SIDE.B + 0.004], [-1.32, SIDE.B + 0.004], [-1.32, 0.4]];
    const x0 = Math.min(X(a), X(b)), x1 = Math.max(X(a), X(b));
    m.sweep("under", "x", pan, x0, pan, x1);
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const w = (b - a) / 7; block(m, "equipDark", Math.min(X(a + w * i + 0.06), X(a + w * (i + 1) - 0.06)), Math.max(X(a + w * i + 0.06), X(a + w * (i + 1) - 0.06)), 0.41, 0.48, ...side(s, 1.31, 1.335)); }
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function panterFittings(m: MeshBuilder, XB: At, look: CarLook, bodyLength: number, trucks: readonly number[]): void {
  const end = look.car !== "middle", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), length = bodyLength + from;
  if (end) drawPanterNose(m, X, { number: look.number, ...(look.destination ? { destination: look.destination } : {}) });
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, look, length)); });
  m.scope("roof", () => roof(m, X, look, length));
  underfloor(m, X, trucks.map((d) => d + from), from);
}

// ---------------------------------------------------------------------------
// the bogies: 2.5 m between the axles, 840 mm wheels

const HALF = 1.25, WHEEL = 0.42, TOP = 0.8;

/** A bogie: the wheels, the heavy dropped frame with coils over the axle boxes, air springs, the pale yaw damper from the body's bracket, brakes, pipes and the frame's filling. */
export function panterBogie(m: MeshBuilder, xc: number): void {
  const N = 16, ay = WHEEL; // a corner of the wheel stands on the rail
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * HALF, axle = ngon(6, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, WHEEL, 0, x, ay), side(s, 0.665, 0.8));
      const ring = ngon(12, WHEEL * 0.82, 0, x, ay), z = s * 0.806, pts: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) for (const q of [0, i, i + 1]) pts.push([ring[q]![0], ring[q]![1], z]);
      m.facets("wheelPlate", pts, [0, 0, s]);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const hi: readonly Pt[] = [[0, 0.6], [0.42, 0.6], [0.66, TOP], [HALF + 0.36, TOP]], lo: readonly Pt[] = [[HALF + 0.36, TOP - 0.17], [HALF - 0.24, TOP - 0.2], [0.54, 0.24], [0, 0.24]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.86, 1.12));
        const x = xc + k * HALF;
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(8, 0.2, 0, x, ay), side(s, 0.852, 1.16));
          extrude(m, "axleCap", "z", ngon(8, 0.115, 0, x, ay), side(s, 1.16, 1.21));
          // the arm to the frame, the coil standing outside the frame on the box's foot
          const arm: Array<[number, number]> = [[x - k * 0.1, ay - 0.14], [x - k * 0.1, ay + 0.12], [x - k * 0.7, 0.5], [x - k * 0.7, 0.3]];
          extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.92, 1.1));
          const xs = x + k * 0.3, foot = 0.3, zs = s * 1.08;
          block(m, "bogieLight", Math.min(x, xs + k * 0.15), Math.max(x, xs + k * 0.15), foot - 0.07, foot, ...side(s, 0.94, 1.22));
          m.prism("coilGap", ngon(8, 0.1, 0, xs, zs), foot, TOP - 0.1, false);
          for (let i = 0; i < 3; i++) m.prism("coil", ngon(8, 0.145, 0, xs, zs), foot + 0.04 + i * 0.135, foot + 0.11 + i * 0.135);
          block(m, "bogieFrame", xs - 0.16, xs + 0.16, TOP - 0.1, TOP + 0.012, ...side(s, 0.98, 1.24));
          m.rod("hose", [x + k * 0.05, TOP - 0.03, s * 1.14], [x - k * 0.05, 0.4, s * 1.23], 0.018, 4, false);
          m.rod("steel", [x + k * 0.47, 0.6, s * 0.84], [x + k * 0.47, 0.1, s * 0.74], 0.022, 4);
        });
        // the brake's calliper and its cylinder inside the wheel
        block(m, "underGrey", x - k * 0.62 - 0.1, x - k * 0.62 + 0.1, 0.28, 0.66, ...side(s, 0.56, 0.87));
      }
      // the magnetic rail brake between the wheels on its hangers
      block(m, "underGrey", xc - 0.55, xc + 0.55, 0.07, 0.17, ...side(s, 0.68, 0.8));
      block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.17, 0.3, ...side(s, 0.7, 0.86));
      // the air spring in the frame's drop
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(10, q, 0, xc, s * 0.99);
        m.loft("rubber", at(0.24), 0.6, at(0.29), 0.69, false);
        m.loft("rubber", at(0.29), 0.69, at(0.25), 0.78, false);
        m.prism("underGrey", at(0.27), 0.78, SIDE.skirt - 0.012, false);
      });
      // the pale yaw damper from the bracket under the body to the frame's end
      m.rod("damperPale", [xc + 0.02, 0.64, s * 1.25], [xc + 0.68, 0.64, s * 1.25], 0.075, 8);
      m.rod("steel", [xc - 0.5, 0.64, s * 1.25], [xc + 0.02, 0.64, s * 1.25], 0.035, 6, false);
      block(m, "bogieLight", xc - 0.62, xc - 0.46, 0.52, SIDE.skirt - 0.012, ...side(s, 1.02, 1.32));
      block(m, "bogieLight", xc + 0.66, xc + 0.8, 0.55, 0.795, ...side(s, 1.02, 1.32));
      m.rod("damper", [xc - 0.3, 0.36, s * 1.19], [xc - 0.3, 0.87, s * 1.19], 0.05, 6);
      block(m, "bogieLight", xc - 0.42, xc + 0.42, 0.29, 0.44, ...side(s, 1.115, 1.2));
    }
    // motors, gears and transoms fill the frame, so that no daylight shows under the floor
    block(m, "equipDark", xc - 0.8, xc + 0.8, 0.56, 0.86, -0.7, 0.7);
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.31, 0.55, -0.86, 0.86);
    for (const k of [-1, 1]) {
      block(m, "bogieFrame", xc + k * (HALF + 0.3) - 0.04, xc + k * (HALF + 0.3) + 0.04, TOP - 0.165, TOP - 0.02, -0.86, 0.86);
      const c = ngon(8, 0.23, 0, xc + k * (HALF - 0.42), 0.46);
      m.sweep("underGrey", "z", c, -0.52, c, 0.52);
    }
  });
}
