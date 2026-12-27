// The TRA EMU900's cars behind the nose (traEmu900Nose.ts): the marks, displays and rain strips on the
// sides, the two air conditioners with their white fairings, the pantograph car's insulators and cables,
// the equipment under each car and the bogie, from the photographs of set EMU902 in
// assets/tra-emu900/SOURCES.md. The end car is measured by d behind the tip, an intermediate car by d
// behind its front end wall (toward car 1); the photographs' own measure s runs from a car's left end.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { box, disc, threes, type At } from "./traTemu2000Skin.ts";
import { between, fan, strip } from "./traTemu1000Skin.ts";
import { BODY, HALF, JOIN, paint, paints, rounded } from "./traEmu900Skin.ts";
import type { LeafShape } from "./usTransit.ts";

/** An intermediate car's body between its end walls; an end car's end wall behind its tip. */
export const MID_BODY = 19.8, END_WALL = 20.95;
/** What hangs under the floor: a plain case, one with yellow warning marks, a louvred one, a wire cage, a valve panel, a step ladder, a reservoir along the car, one across it. */
type Kind = "case" | "mark" | "louvre" | "cage" | "valve" | "ladder" | "tank" | "drum";
type Case = readonly [Kind, number, number, number];

/** The cars of a ten-car set by their place in it; 10 is the second end car. */
export type CarNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10;
interface CarSpec {
  prefix: string; number: string;
  /** The emblem's end on the +Z and the -Z side, seen from there: the viewer's left (true) or right. */
  left: readonly [boolean, boolean];
  /** The equipment by the photograph's car of that side. */
  sides: readonly [number, number];
  toilet?: boolean; bikes?: boolean; wheelchair?: boolean;
  /** The pantograph's centre behind the front end wall. */
  pantograph?: number;
}
export const CARS: Record<CarNumber, CarSpec> = {
  1: { prefix: "40ED", number: "902 1", left: [true, false], sides: [1, 10], bikes: true },
  2: { prefix: "40EM", number: "902 1", left: [true, true], sides: [2, 9], toilet: true },
  3: { prefix: "40EP", number: "902 1", left: [true, false], sides: [3, 8], pantograph: 18.05 },
  4: { prefix: "40EM", number: "902 2", left: [true, false], sides: [4, 7] },
  5: { prefix: "35EM", number: "902 3", left: [false, true], sides: [5, 6] },
  6: { prefix: "35EP", number: "902 2", left: [true, false], sides: [6, 5], toilet: true, wheelchair: true, pantograph: 1.75 },
  7: { prefix: "40EM", number: "902 4", left: [false, true], sides: [7, 4] },
  10: { prefix: "40ED", number: "902 2", left: [true, false], sides: [1, 10], bikes: true },
};
/** Each photographed side's equipment, s from the end at the viewer's left, down to the foot. */
const UNDER: Record<number, readonly Case[]> = {
  1: [["louvre", 5.49, 6.15, 0.51], ["louvre", 6.17, 6.83, 0.51], ["louvre", 6.85, 7.51, 0.51], ["case", 7.8, 8.5, 0.5], ["valve", 8.55, 9.0, 0.5], ["ladder", 9.05, 9.37, 0.5], ["mark", 10.35, 11.51, 0.38], ["case", 12.35, 13.49, 0.45], ["case", 13.76, 14.12, 0.5], ["ladder", 14.5, 14.81, 0.55]],
  10: [["ladder", 6.14, 6.5, 0.51], ["case", 6.61, 7.22, 0.44], ["mark", 7.24, 8.49, 0.38], ["case", 9.02, 10.25, 0.43], ["louvre", 10.34, 11.65, 0.48], ["ladder", 12.35, 12.84, 0.56], ["case", 12.94, 13.58, 0.56]],
  2: [["ladder", 4.95, 5.25, 0.53], ["case", 5.3, 5.64, 0.64], ["tank", 6.22, 6.94, 0.5], ["tank", 7.08, 8.28, 0.5], ["valve", 8.57, 9.08, 0.55], ["case", 10.2, 11.22, 0.37], ["cage", 12.83, 14.04, 0.32]],
  3: [["case", 4.93, 5.68, 0.42], ["valve", 6.11, 7.02, 0.5], ["valve", 7.71, 8.36, 0.45], ["ladder", 9.45, 9.67, 0.52], ["drum", 10.38, 10.93, 0.41], ["tank", 11.37, 12.17, 0.31], ["case", 12.74, 13.77, 0.38]],
  4: [["louvre", 5.29, 5.92, 0.29], ["louvre", 5.94, 6.57, 0.29], ["louvre", 6.59, 7.2, 0.29], ["mark", 7.22, 8.11, 0.24], ["tank", 8.94, 9.68, 0.42], ["tank", 9.81, 11.01, 0.42], ["valve", 11.26, 11.69, 0.41], ["case", 13.3, 14.43, 0.24], ["case", 14.45, 15.17, 0.24]],
  5: [["ladder", 4.74, 5.04, 0.5], ["case", 5.38, 5.96, 0.53], ["mark", 6.45, 7.57, 0.33], ["mark", 8.04, 8.6, 0.41], ["cage", 8.85, 10.0, 0.38], ["cage", 10.75, 11.95, 0.38]],
  6: [["ladder", 4.45, 4.77, 0.5], ["case", 4.94, 5.6, 0.35], ["mark", 5.68, 6.92, 0.21], ["case", 6.95, 7.68, 0.26], ["mark", 7.83, 8.98, 0.3], ["louvre", 9.69, 10.75, 0.37], ["case", 11.31, 11.89, 0.25], ["tank", 12.13, 12.9, 0.45], ["case", 13.19, 14.53, 0.3]],
  7: [["case", 4.5, 4.96, 0.31], ["mark", 4.98, 5.96, 0.23], ["mark", 6.07, 6.89, 0.26], ["cage", 6.95, 8.28, 0.3], ["cage", 8.94, 10.0, 0.3], ["case", 10.85, 11.94, 0.28], ["louvre", 12.25, 13.51, 0.31]],
  8: [["case", 4.45, 4.89, 0.32], ["mark", 4.94, 6.1, 0.24], ["case", 6.56, 7.41, 0.28], ["louvre", 7.68, 8.94, 0.28], ["case", 9.25, 9.8, 0.28], ["mark", 10.3, 11.27, 0.31], ["drum", 11.7, 12.2, 0.4], ["valve", 12.5, 13.72, 0.45]],
  9: [["drum", 4.5, 5.0, 0.2], ["case", 5.92, 6.47, 0.25], ["case", 7.04, 7.44, 0.34], ["mark", 7.56, 8.67, 0.2], ["mark", 8.94, 10.13, 0.2], ["cage", 10.84, 11.63, 0.25], ["cage", 12.83, 13.46, 0.25]],
};

// ---------------------------------------------------------------------------
// the doors and windows, s from an intermediate car's rear end wall (the end car's too); a middle car's are the same from both ends

const LEAVES: ReadonlyArray<Pt> = [[3.86, 4.49], [4.49, 5.12], [9.27, 9.9], [9.9, 10.53], [14.68, 15.31], [15.31, 15.94]];
const PAIRS: ReadonlyArray<Pt> = [[5.88, 7.11], [7.26, 8.5], [11.3, 12.54], [12.69, 13.92]];
const SINGLE: Pt = [1.83, 3.09], TOILET: Pt = [17.66, 18.33];
/** Sill and head of the windows, the toilet's, and the doors' sill, head and window. */
export const WINDOW_ROWS: ReadonlyArray<readonly [number, number]> = [[2.11, 2.8], [2.31, 2.81]];
export const DOOR_Y: readonly [number, number, number, number] = [1.12, 3.02, 2.08, 2.8];
/** The crew door and the cab's oval window, d behind the tip. */
const CREW: Pt = [2.86, 3.5], OVAL: Pt = [2.21, 2.73];

/** What rides on each door leaf, u from the meeting edge: its black notice with a white line and a round sign, the handle by the edge. */
export const LEAF_SHAPES: LeafShape[] = [true, false].flatMap((inner): LeafShape[] => [
  { inner, mat: "gasket", pts: box(0.05, 0.585, 2.865, 2.945), proud: 0.0125 },
  { inner, mat: "white", pts: box(0.17, 0.52, 2.893, 2.917), proud: 0.015 },
  { inner, mat: "signBlue", pts: Array.from({ length: 7 }, (_, i): Pt => [0.11 + 0.026 * Math.cos((2 * Math.PI * i) / 7), 2.905 + 0.026 * Math.sin((2 * Math.PI * i) / 7)]), proud: 0.015 },
  { inner, mat: "seamDark", pts: box(0.04, 0.075, 1.3, 1.38), proud: 0.0125 },
]);

export interface Openings { doors: Array<[number, number, number]>; rows: [Array<[number, number]>, Array<[number, number]>] }
/** A car's openings on its body, d from the body's front end. */
export function openings(car: CarNumber): Openings {
  const end = car === 1 || car === 10, L = end ? END_WALL - JOIN : MID_BODY;
  const turn = (q: Pt): [number, number] => [L - q[1], L - q[0]];
  const windows = [SINGLE, ...PAIRS, ...(end || CARS[car].toilet ? [] : [[MID_BODY - SINGLE[1], MID_BODY - SINGLE[0]] as Pt])].map(turn).reverse();
  // each leaf slides away from its neighbour
  const doors = LEAVES.map((q, i): [number, number, number] => [...turn(q), i % 2 === 0 ? 1 : -1]).reverse();
  return { doors, rows: [windows, CARS[car].toilet ? [turn(TOILET)] : []] };
}

// ---------------------------------------------------------------------------
// the sides

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: ReadonlyArray<readonly [number, number]>, d: number, y: number, proud = 0.005): void {
  for (const t of threes(tris)) paint(m, X, s, mat, t.map(([u, v]): Pt => [d - s * e * u, y + v]), proud);
}
/** The railway's emblem: a ring open at the top and across the middle, a rail's section standing in it. */
const EMBLEM: readonly Pt[] = ((): Pt[] => {
  const r = 0.19, q = 0.163, g = 0.017, cut = Math.asin(g / r), top = 0.13, P = Math.PI;
  const arc = (a0: number, a1: number, n: number): Pt[] => Array.from({ length: n }).flatMap((_, i): Pt[] => {
    const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
    return fan([[r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)], [q * Math.cos(b), q * Math.sin(b)], [q * Math.cos(a), q * Math.sin(a)]]);
  });
  return [
    ...arc(cut, P / 2 - top, 5), ...arc(P / 2 + top, P - cut, 5), ...arc(P + cut, 2 * P - cut, 10),
    ...fan(box(-0.165, 0.165, g, g + 0.026)), ...fan(box(-0.165, 0.165, -g - 0.026, -g)),
    // the head, the web between its fillets, the foot
    ...fan([[-0.052, 0.1], [0.052, 0.1], [0.055, 0.135], [0.035, 0.146], [-0.035, 0.146], [-0.055, 0.135]]), ...fan([[-0.017, 0.078], [0.017, 0.078], [0.052, 0.1], [-0.052, 0.1]]),
    ...fan(box(-0.015, 0.015, -0.1, 0.078)), ...fan([[-0.09, -0.138], [0.09, -0.138], [0.09, -0.122], [0.03, -0.1], [-0.03, -0.1], [-0.09, -0.122]]),
  ];
})();
/** A cyclist and a wheelchair user, each in a square 0.18 wide about the origin. */
const wheel = (u: number, v: number, r: number, t: number, n: number): Pt[] => Array.from({ length: n }).flatMap((_, i): Pt[] => {
  const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, q = r - t;
  return fan([[u + r * Math.cos(a), v + r * Math.sin(a)], [u + r * Math.cos(b), v + r * Math.sin(b)], [u + q * Math.cos(b), v + q * Math.sin(b)], [u + q * Math.cos(a), v + q * Math.sin(a)]]);
});
const line = (p: readonly Pt[], w: number): Pt[] => strip(p, w).flatMap((q) => fan(q));
const BIKE: Pt[] = [...wheel(-0.048, -0.03, 0.033, 0.009, 7), ...wheel(0.048, -0.03, 0.033, 0.009, 7), ...line([[-0.048, -0.03], [-0.02, 0.018], [0.03, 0.018], [0.048, -0.03]], 0.01), ...line([[-0.02, 0.018], [0.004, -0.03], [0.03, 0.018]], 0.01), ...line([[0.018, 0.04], [0.032, 0.036], [0.03, 0.018]], 0.01)];
const CHAIR: Pt[] = [...wheel(-0.005, -0.022, 0.045, 0.011, 9), ...fan(disc(-0.018, 0.068, 0.014, 0.014, 6)), ...line([[-0.016, 0.048], [-0.008, 0.0], [0.038, -0.002], [0.056, -0.05]], 0.015)];

function sideMarks(m: MeshBuilder, X: At, e: number, s: number, car: CarNumber): void {
  const c = CARS[car], end = car === 1 || car === 10, wall = end ? END_WALL : MID_BODY, front = end ? JOIN : 0;
  // from the end at the viewer's left: on the +Z side of a car facing +X that is its rear
  const left = s * e > 0, at = (u: number): number => (left ? wall - u : wall - MID_BODY + u);
  const own = c.left[s > 0 ? 0 : 1], dE = own === left ? wall - 1.02 : 1.02;
  // the end car's emblem always stands at its inner end
  const dM = end ? wall - 1.02 : dE;
  m.scope("emblem", () => read(m, X, e, s, "ink", EMBLEM, dM, 2.47));
  m.scope("number", () => {
    const w0 = strokeWidth(c.prefix, 0.036, 0.014), w1 = strokeWidth(c.number, 0.07, 0.024), all = w0 + 0.03 + w1;
    read(m, X, e, s, "ink", strokeText(c.prefix, -all / 2, 0, 0.052, 0.036, 0.014, false, 0.009), dM, 1.28);
    read(m, X, e, s, "ink", strokeText(c.number, -all / 2 + w0 + 0.03, 0, 0.1, 0.07, 0.024, false, 0.019), dM, 1.28);
  });
  m.scope("gutter", () => {
    paint(m, X, s, "seamPale", box(front, wall, 3.052, 3.066), 0.004);
    paint(m, X, s, "seamDark", box(front, wall, 3.066, 3.074), 0.004);
    // the bare corner posts
    for (const d of end ? [wall] : [0, wall]) { const x = span(X, d === 0 ? -0.005 : d + 0.005, d === 0 ? 0.035 : d - 0.035); block(m, "doorFrame", x[0], x[1], 1.0, 3.05, ...side(s, 1.38, 1.451)); }
    // the dark strip along the roof's edge between the machines
    paint(m, X, s, "roofEdge", box(front + (end ? 0.35 : 0.2), wall - 0.2, 3.505, 3.53), 0.004);
  });
  m.scope("doors", () => {
    for (let i = 0; i < 3; i++) {
      const a = wall - LEAVES[2 * i + 1]![1], b = wall - LEAVES[2 * i]![0], dm = (a + b) / 2;
      // the bright frame, the sill, the arched rain strip
      paints(m, X, s, "doorFrame", [box(a - 0.06, a - 0.001, 1.06, 3.035), box(b + 0.001, b + 0.06, 1.06, 3.035), box(a - 0.06, b + 0.06, 3.022, 3.045)], 0.004);
      paint(m, X, s, "sill", box(a - 0.02, b + 0.02, 1.085, 1.119), 0.006);
      const arch = (v: number): Pt[] => [-0.66, -0.52, -0.25, 0.25, 0.52, 0.66].map((u, k): Pt => [dm + u, 3.09 + v + [0, 0.032, 0.045, 0.045, 0.032, 0][k]!]);
      paints(m, X, s, "rain", between(arch(0), arch(0.02)), 0.018);
      paints(m, X, s, "seamDark", between(arch(-0.012), arch(0)), 0.0055);
      // the car number's grey plate at the viewer's right of the door, a sign under it
      const d = left ? a - 0.21 : b + 0.21, digit = car === 10 ? "10" : String(car);
      paint(m, X, s, "plate", box(d - 0.1, d + 0.1, 2.36, 2.55), 0.005);
      read(m, X, e, s, "ink", strokeText(digit, -strokeWidth(digit, 0.066, 0.02) / 2, 0, 0.13, 0.066, 0.02, false, 0.026), d, 2.39, 0.0085);
      if (c.bikes) { paint(m, X, s, "signGrey", box(d - 0.095, d + 0.095, 2.07, 2.25), 0.005); read(m, X, e, s, "white", BIKE, d, 2.17, 0.0085); }
      if (c.wheelchair) { const q = left ? b + 0.21 : a - 0.21; paint(m, X, s, "signBlue", box(q - 0.1, q + 0.1, 2.36, 2.56), 0.005); read(m, X, e, s, "white", CHAIR, q, 2.455, 0.0085); }
    }
  });
  m.scope("displays", () => {
    for (const u of [6.05, 12.82]) {
      const d = at(u + 0.44);
      paint(m, X, s, "gasket", rounded(d - 0.44, d + 0.44, 2.9, 3.15, 0.07), 0.0075);
      paint(m, X, s, "display", rounded(d - 0.4, d + 0.4, 2.935, 3.115, 0.045), 0.0105);
    }
  });
  m.scope("side lamps", () => { const x = X(at(11.4)); block(m, "gasket", x - 0.05, x + 0.05, 2.97, 3.045, ...side(s, 1.4, 1.475)); });
  m.scope("hatches", () => { for (const u of [6.05, 11.45, 16.88]) { const d = at(u); if (d > front + 0.3) { paint(m, X, s, "seamDark", box(d - 0.05, d + 0.05, 1.385, 1.44), 0.005); paint(m, X, s, "plate", box(d - 0.038, d + 0.038, 1.397, 1.44), 0.008); } } });
  if (end) cabSide(m, X, e, s);
}
/** The crew door and the cab's oval window. */
function cabSide(m: MeshBuilder, X: At, e: number, s: number): void {
  const [a, b] = CREW, dm = (a + b) / 2;
  m.scope("crew door", () => {
    paints(m, X, s, "doorFrame", [box(a - 0.05, a, 1.06, 3.03), box(b, b + 0.05, 1.06, 3.03), box(a, b, 2.985, 3.03), box(a, b, 1.06, 1.1)], 0.0045);
    paints(m, X, s, "seamDark", [box(a, a + 0.016, 1.1, 2.985), box(b - 0.016, b, 1.1, 2.985), box(a + 0.016, b - 0.016, 2.969, 2.985), box(a + 0.016, b - 0.016, 1.1, 1.116)], 0.0045);
    paint(m, X, s, "gasket", rounded(dm - 0.2, dm + 0.2, 2.07, 2.82, 0.12), 0.0075);
    paint(m, X, s, "cabGlass", rounded(dm - 0.172, dm + 0.172, 2.098, 2.792, 0.095), 0.0105);
    paint(m, X, s, "seamDark", box(a + 0.05, a + 0.13, 1.92, 1.97), 0.0075);
    const arch = (v: number): Pt[] => [-0.36, -0.28, -0.1, 0.1, 0.28, 0.36].map((u, k): Pt => [dm + u, 3.09 + v + [0, 0.028, 0.038, 0.038, 0.028, 0][k]!]);
    paints(m, X, s, "rain", between(arch(0), arch(0.018)), 0.018);
    for (const d of [a - 0.09, b + 0.09]) {
      m.rod("handrail", [X(d), 1.42, s * 1.475], [X(d), 2.3, s * 1.475], 0.013, 5);
      for (const y of [1.45, 2.27]) m.rod("handrail", [X(d), y, s * 1.44], [X(d), y, s * 1.475], 0.011, 4);
    }
  });
  m.scope("cab window", () => {
    paint(m, X, s, "gasket", rounded(OVAL[0], OVAL[1], 2.08, 2.93, 0.24, 4), 0.0075);
    paint(m, X, s, "cabGlass", rounded(OVAL[0] + 0.035, OVAL[1] - 0.035, 2.115, 2.895, 0.21, 4), 0.0105);
  });
  m.scope("end mark", () => { const d = 2.7; read(m, X, e, s, "ink", [...wheel(0, 0, 0.055, 0.01, 10), ...strokeText("2", -0.017, -0.03, 0.06, 0.034, 0.01, false, 0.01)], d, 1.33); });
  // the joint of nose and body, closed behind by a sleeve
  m.scope("nose joint", () => {
    paint(m, X, s, "seamDark", box(JOIN - 0.007, JOIN + 0.009, BODY.B + 0.005, 3.52), 0.0055);
    paints(m, X, s, "silver", [box(JOIN - 0.06, JOIN + 0.06, 1.05, 3.05), box(JOIN - 0.01, JOIN + 0.06, 3.05, 3.55)], -0.007);
  });
}

// ---------------------------------------------------------------------------
// the roof

const span = (X: At, a: number, b: number): Pt => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
/** An air conditioner from d0 to d1 with its white fairing of length `f` on its side `k` (+1 toward the car's rear). */
function cooler(m: MeshBuilder, X: At, d0: number, d1: number, k: number, f: number, slope = 0.32): void {
  const F = 3.42, E = 3.76, T = 3.978, w = 1.04, t = 0.64, x = span(X, d0, d1), L = x[1] - x[0];
  const face = (mat: string, p: Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  // x of a place u along the machine from its free end (0) to the fairing (L)
  const free = X(k > 0 ? d0 : d1), dir = Math.sign(X(k > 0 ? d1 : d0) - free), U = (u: number): number => free + dir * u;
  const along = (mat: string, a: Ring, u0: number, b: Ring, u1: number, caps: boolean): void => { if (dir > 0) m.sweep(mat, "x", a, U(u0), b, U(u1), caps); else m.sweep(mat, "x", b, U(u1), a, U(u0), caps); };
  m.scope("machine", () => {
    // its free end leans in, the other butts upright on the fairing
    const low: Ring = [[-w, F], [w, F], [w, E], [t, T], [-t, T], [-w, E]], small: Ring = [[-w + 0.04, F], [w - 0.04, F], [w - 0.06, E - 0.05], [t + 0.12, E], [-t - 0.12, E], [-w + 0.06, E - 0.05]];
    along("cooler", small, 0, low, 0.24, true);
    along("cooler", low, 0.24, low, L, true);
  });
  m.scope("grilles", () => {
    const l = Math.hypot(w - t, T - E), ny = (w - t) / l, nz = (T - E) / l;
    for (const s of [1, -1]) {
      const at = (u: number, v: number, off: number): Vec3 => [U(u), E + (T - E) * v + ny * off, s * (w + (t - w) * v + nz * off)];
      const top = (mat: string, u0: number, u1: number, v0: number, v1: number, off: number): void => face(mat, [at(u0, v0, off), at(u1, v0, off), at(u1, v1, off), at(u0, v1, off)], [0, ny, s * nz]);
      const wallOf = (mat: string, u0: number, u1: number, y0: number, y1: number, off: number): void => face(mat, [[U(u0), y0, s * (w + off)], [U(u1), y0, s * (w + off)], [U(u1), y1, s * (w + off)], [U(u0), y1, s * (w + off)]], [0, 0, s]);
      // two rows of slots over the mesh, the louvre, the plain panel by the fairing, three lugs
      top("coolerPanel", L * 0.52, L * 0.97, 0.1, 0.9, 0.003);
      for (let i = 0; i < 5; i++) for (const v of [0.12, 0.55]) { const p = 0.27 + i * L * 0.082; top("slot", p, p + L * 0.066, v, v + 0.33, 0.003); }
      wallOf("slot", L * 0.17, L * 0.47, 3.5, 3.72, 0.003);
      for (let i = 0; i < 3; i++) wallOf("coolerFrame", L * 0.175, L * 0.465, 3.545 + i * 0.055, 3.553 + i * 0.055, 0.006);
      wallOf("slot", L * 0.55, L * 0.72, 3.5, 3.72, 0.003);
      for (let i = 0; i < 4; i++) wallOf("coolerPanel", L * 0.555, L * 0.715, 3.518 + i * 0.05, 3.54 + i * 0.05, 0.006);
      for (const u of [0.1, 0.51, 0.87]) block(m, "coolerPanel", Math.min(U(L * u - 0.06), U(L * u + 0.06)), Math.max(U(L * u - 0.06), U(L * u + 0.06)), 3.46, 3.6, ...side(s, w - 0.02, w + 0.08));
    }
  });
  m.scope("fairing", () => {
    // from the machine, its far end sloping down to the roof over `slope` metres
    const G = F - 0.02, full: Ring = [[-0.84, G], [0.84, G], [0.82, 3.66], [0.66, T - 0.006], [-0.66, T - 0.006], [-0.82, 3.66]], foot: Ring = [[-0.78, G], [0.78, G], [0.77, 3.54], [0.62, 3.6], [-0.62, 3.6], [-0.77, 3.54]];
    if (f - slope > 0.05) along("roofWhite", full, L - 0.004, full, L + f - slope, false);
    along("roofWhite", full, L + Math.max(0, f - slope), foot, L + f, true);
  });
  m.scope("edge panels", () => {
    const e = span(X, d0 + 0.2, d1 - 0.15);
    for (const s of [1, -1]) { const q: Ring = s > 0 ? [[1.06, 3.4], [1.32, 3.34], [1.32, 3.42], [1.08, 3.5]] : [[-1.32, 3.34], [-1.06, 3.4], [-1.08, 3.5], [-1.32, 3.42]]; m.sweep("roofWhite", "x", q, e[0], q, e[1]); }
  });
}
/** An insulator's stack of ribs from y0 to y1, one closed skin. */
function insulator(m: MeshBuilder, mat: string, x: number, z: number, y0: number, y1: number, r: number, ribs: number, n = 9, r1 = r): void {
  const h = (y1 - y0) / ribs, at = (q: number): Ring => ngon(n, q, 0, x, z), R = (i: number): number => r + ((r1 - r) * i) / Math.max(1, ribs - 1);
  m.cap(mat, at(r * 0.6), y0, false);
  for (let i = 0; i < ribs; i++) {
    m.loft(mat, at(R(i) * 0.6), y0 + h * i, at(R(i)), y0 + h * (i + 0.4), false);
    m.loft(mat, at(R(i)), y0 + h * (i + 0.4), at(R(Math.min(ribs - 1, i + 1)) * 0.6), y0 + h * (i + 1), i === ribs - 1);
  }
}
/** The gear round the pantograph, u from the end wall it stands by (`X` its place). */
function highVoltage(m: MeshBuilder, X: At): void {
  const run = (mat: string, r: number, p: ReadonlyArray<Vec3>): void => { for (let i = 0; i + 1 < p.length; i++) m.rod(mat, p[i]!, p[i + 1]!, r, 5); };
  m.scope("insulators", () => {
    insulator(m, "insulatorGrey", X(0.3), 0.3, 3.5, 4.1, 0.17, 8);
    insulator(m, "insulatorRed", X(0.5), 0.62, 3.5, 3.95, 0.07, 7, 7);
    insulator(m, "insulatorGrey", X(1.12), 0.05, 3.55, 3.97, 0.07, 7, 7);
    insulator(m, "insulatorRed", X(1.42), 0.7, 3.46, 3.85, 0.15, 6);
    insulator(m, "insulatorDark", X(2.12), 0.52, 3.5, 3.82, 0.17, 4, 9, 0.05);
    insulator(m, "insulatorDark", X(2.45), 0.48, 3.5, 3.78, 0.15, 3, 9, 0.05);
  });
  m.scope("cables", () => {
    run("cableRed", 0.016, [[X(0.3), 4.12, 0.3], [X(0.42), 4.1, 0.5], [X(0.5), 3.97, 0.62], [X(0.8), 4.06, 0.4], [X(1.12), 3.99, 0.05]]);
    run("cableRed", 0.016, [[X(0.3), 4.12, 0.3], [X(0.75), 4.05, 0.62], [X(1.2), 3.95, 0.72], [X(1.42), 3.87, 0.7]]);
    run("cableRed", 0.014, [[X(1.42), 3.87, 0.7], [X(1.8), 3.92, 0.62], [X(2.12), 3.83, 0.52], [X(2.3), 3.86, 0.5], [X(2.45), 3.79, 0.48]]);
  });
}
/** The brown insulators the pantograph's frame stands on, drawn round its centre. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) insulator(m, "insulatorRed", x + dx, z, C - 0.06, C + 0.25, 0.1, 5);
}
function roof(m: MeshBuilder, X: At, car: CarNumber): void {
  const c = CARS[car], end = car === 1 || car === 10;
  const slab = (d0: number, d1: number): void => { for (const s of [1, -1]) { const x = span(X, d0, d1); block(m, "aerial", x[0], x[1], 3.61, 3.67, ...side(s, 0.36, 0.76)); for (const u of [0.2, 0.8]) { const p = x[0] + (x[1] - x[0]) * u; block(m, "roofEdge", p - 0.04, p + 0.04, 3.46, 3.61, ...side(s, 0.5, 0.62)); } } };
  // the end car's fairings lie toward its cab, the others' toward the set's rear
  if (end) {
    m.scope("air conditioner 1", () => cooler(m, X, END_WALL - 16.3, END_WALL - 13.65, -1, 1.85));
    m.scope("air conditioner 2", () => cooler(m, X, END_WALL - 6.2, END_WALL - 3.55, -1, 1.85));
    m.scope("aerials", () => {
      slab(1.85, 2.8);
      const x = span(X, 2.55, 2.95), mid = X(2.75);
      block(m, "aerial", mid - 0.05, mid + 0.05, 3.56, 3.78, -0.03, 0.03);
      block(m, "aerial", x[0], x[1], 3.78, 3.82, -0.05, 0.05);
    });
    return;
  }
  m.scope("air conditioner 1", () => cooler(m, X, MID_BODY - 16.15, MID_BODY - 13.5, 1, 1.15, 0.45));
  m.scope("air conditioner 2", () => cooler(m, X, MID_BODY - 6.15, MID_BODY - 3.5, 1, 1.1, 0.6));
  if (c.pantograph === undefined) { m.scope("aerials", () => { slab(0.15, 1.15); slab(18.75, 19.65); }); return; }
  const rear = c.pantograph > 10;
  m.scope("high voltage", () => highVoltage(m, rear ? (u) => X(MID_BODY - u) : X));
}

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.006;
/** One piece of equipment on side s from x0 to x1, down to y0. */
function hang(m: MeshBuilder, s: number, kind: Kind, x0: number, x1: number, y0: number): void {
  const z1 = 1.24, top = HEM, w = x1 - x0;
  const z = (a: number, b: number): Pt => side(s, a, b);
  const face = (mat: string, u0: number, u1: number, v0: number, v1: number, off: number): void => { const q = s * (z1 + off); m.facets(mat, [[u0, v0, q], [u1, v0, q], [u1, v1, q], [u0, v0, q], [u1, v1, q], [u0, v1, q]], [0, 0, s]); };
  const straps = (): void => { for (const u of w > 0.6 ? [0.18, 0.82] : [0.5]) block(m, "under", x0 + w * u - 0.025, x0 + w * u + 0.025, 0.8, top, ...z(0.93, 1.1)); };
  if (kind === "ladder") {
    for (const x of [x0, x1 - 0.035]) block(m, "caseLight", x, x + 0.035, y0, top - 0.002, ...z(1.21, 1.256));
    for (let i = 0; i < 2; i++) { const y = y0 + (i * (top - y0)) / 2.2; block(m, "caseLight", x0 + 0.035, x1 - 0.035, y, y + 0.035, ...z(1.13, 1.25)); }
    return;
  }
  if (kind === "tank") {
    const r = 0.21, y = Math.max(y0 + r, 0.72), o = ngon(10, r, 0, s * 1.0, y), i = ngon(10, r * 0.6, 0, s * 1.0, y);
    m.sweep("caseLight", "x", i, x0, o, x0 + 0.07); m.sweep("caseLight", "x", o, x0 + 0.07, o, x1 - 0.07, false); m.sweep("caseLight", "x", o, x1 - 0.07, i, x1);
    straps();
    return;
  }
  if (kind === "drum") {
    const r = Math.min(w / 2, (top - 0.1 - y0) / 2), c = ngon(12, r, 0, (x0 + x1) / 2, y0 + r);
    extrude(m, "caseBlue", "z", c, z(0.6, 1.16)); extrude(m, "caseDark", "z", ngon(10, r * 0.6, 0, (x0 + x1) / 2, y0 + r), z(1.16, 1.21));
    block(m, "under", x0 + 0.05, x1 - 0.05, y0 + r * 1.2, top, ...z(0.7, 1.1));
    return;
  }
  if (kind === "valve") {
    // a frame of pipes and valves before a dark panel
    block(m, "caseDark", x0, x1, y0 + 0.055, top, ...z(0.83, 1.06));
    for (const x of [x0, x1 - 0.04]) block(m, "caseLight", x, x + 0.04, y0, top, ...z(1.06, 1.22));
    for (const y of [y0 + 0.08, y0 + 0.24]) m.rod("pipe", [x0 + 0.03, y, s * 1.16], [x1 - 0.03, y, s * 1.16], 0.016, 5);
    for (const u of [0.3, 0.55, 0.78]) block(m, u > 0.5 ? "caseLight" : "caseBlue", x0 + w * u - 0.05, x0 + w * u + 0.05, y0 + 0.13, y0 + 0.35, ...z(1.06, 1.19));
    return;
  }
  if (kind === "cage") {
    // a wire guard before the dark reactor
    block(m, "caseDark", x0 + 0.03, x1 - 0.03, y0 + 0.05, top - 0.06, ...z(0.55, 1.12));
    for (let i = 0; i < 4; i++) { const y = y0 + (i * (top - 0.07 - y0)) / 3; block(m, "caseLight", x0, x1, y, y + 0.022, ...z(1.17, 1.19)); }
    const n = Math.max(4, Math.round(w / 0.2));
    for (let i = 0; i <= n; i++) { const x = x0 + ((w - 0.02) * i) / n; block(m, "caseLight", x, x + 0.02, y0, top, ...z(1.19, 1.21)); }
    return;
  }
  const mat = kind === "louvre" ? "caseLight" : "caseBlue";
  block(m, mat, x0, x1, y0, top, ...z(0.3, z1));
  // the lid's joint and its catches
  const g = 0.035;
  for (const q of [[x0 + g, x1 - g, y0 + g, y0 + g + 0.014], [x0 + g, x1 - g, top - 0.1, top - 0.086], [x0 + g, x0 + g + 0.014, y0 + g + 0.014, top - 0.1], [x1 - g - 0.014, x1 - g, y0 + g + 0.014, top - 0.1]]) face("caseDark", q[0]!, q[1]!, q[2]!, q[3]!, 0.003);
  if (kind === "louvre") { for (let i = 0; i < 6; i++) { const y = y0 + 0.09 + (i * (top - y0 - 0.24)) / 6; face("caseDark", x0 + 0.08, x1 - 0.08, y, y + (top - y0 - 0.24) / 11, 0.003); } return; }
  for (const u of [0.25, 0.75]) block(m, "caseLight", x0 + w * u - 0.025, x0 + w * u + 0.025, top - 0.15, top - 0.04, ...z(z1, z1 + 0.02));
  if (kind === "mark") { face("warning", x0 + w * 0.44, x0 + w * 0.56, y0 + 0.24, y0 + 0.33, 0.004); face("white", x0 + w * 0.2, x0 + w * 0.32, y0 + 0.24, y0 + 0.32, 0.004); }
}
/** The bogies' centres behind the tip or the front end wall. */
export const END_TRUCKS: readonly [number, number] = [3.9, 18.2], MID_TRUCKS: readonly [number, number] = [2.75, 17.05];
function underfloor(m: MeshBuilder, X: At, e: number, car: CarNumber): void {
  const end = car === 1 || car === 10, wall = end ? END_WALL : MID_BODY, front = end ? JOIN : 0, t = end ? END_TRUCKS : MID_TRUCKS;
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => { const x = span(X, d0, d1); block(m, mat, x[0], x[1], y0, y1, z0, z1); };
  bar("under", t[0] + 1.85, t[1] - 1.85, 0.655, HEM - 0.004, -0.82, 0.82);
  for (const s of [1, -1]) {
    // the sole bar behind the hem, a pipe along the car
    bar("under", front + 0.05, wall - 0.05, 0.93, HEM + 0.001, ...side(s, 1.2, 1.33));
    for (const y of [0.83, 0.88]) m.rod("pipe", [X(t[0] + 1.9), y, s * 1.12], [X(t[1] - 1.9), y, s * 1.12], 0.017, 5);
    const left = s * e > 0, at = (u: number): number => (left ? wall - u : u);
    const list = UNDER[CARS[car].sides[s > 0 ? 0 : 1]]!;
    list.forEach((k, i) => m.scope(`equipment ${i + 1}`, () => { const x = span(X, at(k[1]), at(k[2])); hang(m, s, k[0], x[0], x[1], k[3]); }));
    // the coiled hoses and pipes at the end walls
    for (const d of end ? [wall] : [0, wall]) {
      const k = d === 0 ? 1 : -1;
      const p: Vec3[] = [[X(d + k * 0.12), 0.93, s * 1.05], [X(d + k * 0.14), 0.72, s * 1.08], [X(d + k * 0.45), 0.66, s * 1.08], [X(d + k * 0.5), 0.9, s * 1.05]];
      for (let i = 0; i + 1 < p.length; i++) m.rod("pipe", p[i]!, p[i + 1]!, 0.02, 5);
    }
    if (end) m.scope("cab steps", () => {
      const x = span(X, 2.72, 3.12), z = side(s, 1.215, 1.3);
      for (const q of [x[0], x[1] - 0.035]) block(m, "caseLight", q, q + 0.035, 0.57, HEM, z[0], z[1]);
      for (const y of [0.57, 0.77]) block(m, "caseLight", x[0] + 0.035, x[1] - 0.035, y, y + 0.03, ...side(s, 1.14, 1.3));
    });
  }
}
/** The end walls of bare steel, the pale boxes beside the gangway's bellows, handrails. */
function endWalls(m: MeshBuilder, X: At, e: number, ds: ReadonlyArray<Pt>): void {
  m.scope("end walls", () => {
    for (const d of ds) {
      const x = X(d[0]), out = -e * d[1];
      const half = HALF.filter((h) => h[0] >= 1.02 && h[0] < BODY.C).map((h): Pt => [h[1] - 0.05, h[0] - (h[0] > 3.4 ? 0.02 : 0)]);
      m.facets("endSteel", fan([...half, ...half.slice().reverse().map(([z, y]): Pt => [-z, y])]).map((q): Vec3 => [x + out * 0.004, q[1], q[0]]), [out, 0, 0]);
      const box3 = (mat: string, x0: number, x1: number, y0: number, y1: number, z: Pt): void => block(m, mat, Math.min(x + out * x0, x + out * x1), Math.max(x + out * x0, x + out * x1), y0, y1, z[0], z[1]);
      for (const s of [1, -1]) {
        // the pale guard closing the gap beside the bellows
        box3("plate", 0.004, 0.16, 1.36, 2.98, side(s, 1.3, 1.4));
        box3("endSteel", 0.004, 0.08, 1.2, 1.36, side(s, 0.85, 1.2));
        for (const y of [1.55, 2.4]) m.rod("handrail", [x, y, s * 1.14], [x + out * 0.06, y, s * 1.14], 0.011, 4);
        m.rod("handrail", [x + out * 0.06, 1.55, s * 1.14], [x + out * 0.06, 2.4, s * 1.14], 0.013, 5);
      }
    }
  });
}

/** A closed upright cylinder. */
function can(m: MeshBuilder, mat: string, ring: Ring, y0: number, y1: number): void { m.cap(mat, ring, y0, false); m.prism(mat, ring, y0, y1); }

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, car: CarNumber): void {
  const end = car === 1 || car === 10, from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  m.scope("side marks", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sideMarks(m, X, e, s, car)); });
  m.scope("roof", () => roof(m, X, car));
  m.scope("underfloor", () => underfloor(m, X, e, car));
  endWalls(m, X, e, end ? [[END_WALL, 1]] : [[0, -1], [MID_BODY, 1]]);
}

// ---------------------------------------------------------------------------
// the bogie: a welded frame low between the wheels, the axle boxes in broad arms with the primary
// springs over them, the air spring, a vertical damper beside it; the treads lie on the game's rails

export const BOGIE = { half: 1.15, r: 0.43 } as const;
export function drawBogie(m: MeshBuilder, xc: number): void {
  // an 18-gon with a side, not a corner, on the rail
  const N = 18, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(disc(x, ay, r * 0.84, r * 0.84, 16)).map((p): Vec3 => [p[0], p[1], s * 0.803]), [0, 0, s]);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.88, 1.06);
      const turned = (e: number, p: ReadonlyArray<Pt>): Ring => { const q = p.map(([u, v]): [number, number] => [xc + e * u, v]); return e > 0 ? q : q.reverse(); };
      // the solebar sinking between the wheels
      extrude(m, "bogieFrame", "z", [[xc - 0.42, 0.42], [xc + 0.42, 0.42], [xc + 0.5, 0.72], [xc - 0.5, 0.72]], z);
      for (const e of [-1, 1]) {
        extrude(m, "bogieFrame", "z", turned(e, [[0.42, 0.42], [0.78, 0.6], [0.82, 0.8], [0.5, 0.72]]), z);
        extrude(m, "bogieFrame", "z", turned(e, [[0.78, 0.6], [1.5, 0.66], [1.5, 0.82], [0.82, 0.8]]), z);
        const x = xc + e * half;
        m.scope("axle box", () => {
          // the arm from the frame round the box, the lid with its bolts, the spring pot over it
          extrude(m, "bogieLight", "z", turned(e, [[half - 0.62, 0.36], [half - 0.12, 0.2], [half + 0.2, 0.2], [half + 0.24, 0.52], [half - 0.12, 0.56], [half - 0.58, 0.5]]), side(s, 0.92, 1.1));
          extrude(m, "bogieLight", "z", ngon(10, 0.16, 0, x, ay), side(s, 1.1, 1.18));
          extrude(m, "caseDark", "z", ngon(8, 0.085, 0, x, ay), side(s, 1.18, 1.2));
          can(m, "bogieFrame", ngon(8, 0.17, 0, x + e * 0.02, s * 0.98), 0.6, 0.9);
          // the broad foot plate under the box, turned up at its outer end
          extrude(m, "bogieFrame", "z", turned(e, [[half - 0.3, 0.17], [half + 0.24, 0.17], [half + 0.4, 0.3], [half + 0.36, 0.4], [half - 0.3, 0.27]]), side(s, 0.9, 0.99));
        });
        block(m, "caseDark", xc + e * (half - 0.56) - 0.06, xc + e * (half - 0.56) + 0.06, 0.32, 0.56, ...side(s, 0.55, 0.86));
      }
      m.scope("dampers", () => {
        // upright beside the air spring, the pipe loop, the traction bracket
        m.rod("damper", [xc + 0.42, 0.42, s * 1.14], [xc + 0.42, 0.72, s * 1.14], 0.045, 7);
        m.rod("bogieLight", [xc + 0.42, 0.72, s * 1.14], [xc + 0.42, 0.93, s * 1.14], 0.028, 6);
        for (const y of [0.4, 0.92]) block(m, "bogieLight", xc + 0.36, xc + 0.48, y - 0.04, y + 0.04, ...side(s, 1.04, 1.18));
        m.rod("bogieLight", [xc - 0.18, 0.36, s * 1.12], [xc + 0.36, 0.36, s * 1.12], 0.035, 6);
        block(m, "bogieLight", xc - 0.28, xc - 0.1, 0.28, 0.5, ...side(s, 1.04, 1.16));
      });
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 0.92);
        can(m, "bogieFrame", at(0.27), 0.7, 0.755);
        m.loft("rubberSpring", at(0.22), 0.755, at(0.27), 0.82, false);
        m.loft("rubberSpring", at(0.27), 0.82, at(0.23), 0.89, false);
        can(m, "bogieLight", at(0.3), 0.89, HEM);
      });
    }
    for (const x of [-0.25, 0.25]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.46, 0.68, -0.89, 0.89);
  });
  m.scope("drive", () => { for (const e of [-1, 1]) { const c = ngon(7, 0.2, 0, xc + e * (half - 0.38), 0.45); m.sweep("caseDark", "z", c, -0.55, c, 0.55); } });
}
