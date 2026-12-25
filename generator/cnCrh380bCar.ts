// The CRH380B's own drawing on the CRH3C's hull and body (docs/models/china-units.md, "The CRH380B's body"):
// what its nose carries (NoseLook of cnCrh3cNose.ts) and its cars' places of doors, windows, marks, skirt panels
// and roof units. Cameras fitted to nine photographs (assets/cr-crh380b/SOURCES.md) lay the CRH3C's nose, glass,
// collar and chevron on the CRH380B's within about 2 cm, so those are shared; the lamps, the longer lounge, the
// door 1.5 m further back, the bogie openings and the air conditioning are its own. Body d as in cnCrh3cCar.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { At } from "./cnCrh380clSkin.ts";
import { bayAt, BODY, JOIN, type NoseLook } from "./cnCrh3cNose.ts";
import { box, displays, DOOR, FIELD_Y, gutters, LETTERS, MID_BODY, name, paint, pantographGear, rect, roofSmalls, roofY, skirtMarks, skirts, vAt, well, type SkirtBay } from "./cnCrh3cCar.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];

/** The opening round the leading bogie: a long flowing curve at both ends, a notch for the damper over the beam. */
const NOSE_CUT: readonly Pt[] = [[2.06, 2.36], [2, 2.4], ...([[2.5, 0.46], [2.64, 0.51], [2.79, 0.56], [2.97, 0.605], [3.2, 0.635], [3.6, 0.651], [4.21, 0.664], [4.23, 0.75], [4.29, 0.775], [4.36, 0.775], [4.41, 0.75], [4.43, 0.665], [5.1, 0.668], [5.85, 0.668], [6.07, 0.652], [6.27, 0.622], [6.45, 0.58], [6.62, 0.52], [6.77, 0.455]] as const).map(([d, y]): Pt => [bayAt(y, d), d]), [2, 6.88], [2.06, 6.92]];
export const CRH380B_LOOK: NoseLook = {
  unit: [[0.52, 1.015], [0.5, 0.387], [0.07, 0.313], [0.195, 0.764]], split: [[0.32, 0.825], [0.21, 0.345]],
  white: [0.5, 0.316], red: [0.5, 0.72], louvred: false,
  lounge: JOIN, panes: [[2.11, 2.84, 2.37, 3.1], [3.03, 3.88, 3.27, 3.88], [4.48, 5.88, 4.48, 5.88], [6.53, 7.48, 6.53, 7.48]],
  cut: NOSE_CUT, bay: [2.3, 7.0],
  beamJoints: [[2.74, 0.56], [4.12, 0.672], [5.72, 0.678]], skirtJoint: 7.18,
  fasteners: [[1.36, 0.84], [1.88, 0.84], [2.62, 0.835], [2.88, 0.84], [3.98, 0.84], [4.26, 0.84], [5.58, 0.84], [5.88, 0.84], [6.99, 0.85], [7.42, 0.85]], flaps: [1.5, 1.99],
  characters: [0.455, 0.25, 0.115, 1.872, 1.825], rod: false,
};

export const END_DOOR: Pt = tip(9.505, 10.685);
/** An intermediate car's window beside its joint, then the door; at the other end the door stands at the joint. */
const JOINT_WINDOW: Pt = [0.8, 1.6];
export const MID_DOORS: readonly Pt[] = [[1.95, 3.13], [MID_BODY - 1.53, MID_BODY - 0.35]];
export const END_WINDOWS: readonly Pt[] = [tip(7.92, 8.79), tip(12.43, 13.91), tip(14.44, 15.92), tip(16.46, 17.93), tip(18.45, 19.93), tip(20.48, 21.12)];
export const SIDE_FIELDS = {
  end: [{ mat: "darkField", pts: box([0, 8.945 - JOIN], FIELD_Y) }, { mat: "darkField", pts: box(tip(11.45, 21.25), FIELD_Y) }],
  middle: [{ mat: "darkField", pts: box(JOINT_WINDOW, FIELD_Y) }, { mat: "darkField", pts: box([4.42, 21.85], FIELD_Y) }],
};
const END_DISPLAY: Pt = tip(11.62, 12.09), MID_DISPLAYS: readonly Pt[] = [[0.95, 1.45], [21.15, 21.65]];

/** The other bogies' openings: an upright edge toward the car's middle, a long slant falling toward its end. */
const BAY: SkirtBay = {
  cut: [[2.06, -2.24], [vAt(0.52), -2.24], [vAt(0.66), -2.2], [vAt(0.72), -2.08], [vAt(0.72), 0.74], [vAt(0.69), 0.95], [vAt(0.61), 1.25], [vAt(0.51), 1.54], [2, 1.76], [2.06, 1.8]],
  ends: [-2.32, 1.9], inward: false,
};
/** The joints of the panels over a bogie's opening, from its centre toward the car's end. */
const OVER_BOGIE: readonly number[] = [-2.32, -1.3, 0.2, 1.05];

/** The CRH mark: the swoosh of four blades and a hook, traced on photo-20230329-crh380b-3692 as pairs of its outer and inner edge [d, y]. */
export const SWOOSH: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [[22.62, 2.69, 22.62, 2.66], [22.44, 2.7, 22.4, 2.64], [22.3, 2.63, 22.35, 2.57], [22.25, 2.54, 22.35, 2.52], [22.32, 2.43, 22.38, 2.51], [22.47, 2.395, 22.48, 2.48], [22.68, 2.4, 22.7, 2.485]],
  [[22.38, 2.75, 22.42, 2.75], [22.17, 2.59, 22.23, 2.61], [22.09, 2.43, 22.19, 2.47], [22.13, 2.26, 22.23, 2.34], [22.28, 2.115, 22.36, 2.24], [22.44, 2.07, 22.53, 2.19]],
  [[22.28, 2.72, 22.31, 2.73], [22.05, 2.57, 22.15, 2.61], [21.95, 2.38, 22.06, 2.45], [21.94, 2.18, 22.05, 2.26], [22.03, 2.01, 22.11, 2.09], [22.09, 1.945, 22.22, 1.98]],
  [[22.03, 2.61, 22.05, 2.61], [21.88, 2.42, 21.97, 2.51], [21.82, 2.22, 21.92, 2.34], [21.83, 2.07, 21.92, 2.14], [21.86, 1.965, 21.95, 1.96]],
  [[21.97, 2.57, 21.98, 2.57], [21.8, 2.36, 21.84, 2.35], [21.75, 2.18, 21.78, 2.18], [21.76, 2.07, 21.77, 2.07]],
];
function mark(m: MeshBuilder, X: At, s: number, run: boolean): void {
  m.scope("CRH mark", () => {
    for (const blade of SWOOSH) for (let i = 0; i + 1 < blade.length; i++) {
      const [a, b] = [blade[i]!, blade[i + 1]!];
      for (const t of [[[a[0], a[1]], [b[0], b[1]], [b[2], b[3]]], [[a[0], a[1]], [b[2], b[3]], [a[2], a[3]]]] as Pt[][]) paint(m, X, s, "blue", t.map(([d, y]): Pt => [d - JOIN, y]), 0.005);
    }
    const d0 = 22.91, w = 1.62, k = 0.96;
    LETTERS.forEach((pieces, i) => { for (const q of pieces) paint(m, X, s, "letterBlack", q.map(([u, v]): Pt => [(run ? d0 + (i * 0.6 + u) * k : d0 + w - (i * 0.6 + u) * k) - JOIN, 2.09 + v * k]), 0.005); });
  });
}

/** The skirts' marks at an end car; its left side has the tall louvre and the hatch ahead of the door, its right one the saloon's louvres. */
function endMarks(m: MeshBuilder, X: At, s: number, left: boolean, L: number): void {
  const at = (d: number): number => d - JOIN;
  skirtMarks(m, X, s, L, {
    joints: [8.13, 9.36, 11.08, 12.47, 14.1, 15.76, 16.77, 17.87, 19.02].map(at),
    louvres: left ? [tip(7.69, 8.04)] : [tip(14.2, 14.87), tip(15.0, 15.68), tip(19.25, 19.78)],
    slits: [9.48, 9.81, ...(left ? [] : [18.03, 18.36, 18.7])].map(at),
  });
  const frame = ([a, b]: Pt, [y0, y1]: Pt): void => { for (const r of [rect(a, b, y1 - 0.01, y1), rect(a, b, y0, y0 + 0.01), rect(a, a + 0.01, y0 + 0.01, y1 - 0.01), rect(b - 0.01, b, y0 + 0.01, y1 - 0.01)]) paint(m, X, s, "seam", r, 0.005); };
  if (left) frame(tip(8.47, 8.97), [0.45, 0.86]);
  else for (const [a, b] of [tip(8.42, 8.9), tip(18.35, 18.71)]) { frame([a, b], [0.74, 0.9]); paint(m, X, s, "louvreDark", rect(a + 0.05, b - 0.05, 0.77, 0.87), 0.005); }
  frame(tip(24.72, 25.1), [0.6, 0.76]);
  // the footstep's worn edge under the door
  paint(m, X, s, "wiperArm", rect(at(9.64), at(10.3), 0.64, 0.66), 0.03);
}
/** The door's broad black rubber round the leaf, drawn on the body so that the leaf slides behind it. */
function doorFrames(m: MeshBuilder, X: At, s: number, doors: readonly Pt[]): void {
  for (const [a, b] of doors) for (const q of [rect(a - 0.045, a, DOOR[0], 3.52), rect(b, b + 0.045, DOOR[0], 3.52), rect(a - 0.045, b + 0.045, DOOR[0] - 0.045, DOOR[0]), rect(a - 0.045, b + 0.045, 3.52, 3.548)]) paint(m, X, s, "rubber", q, 0.006);
}
/** A handhold's two lights and the lock beside each door, on the side of it nearer the nose. */
function doorSmalls(m: MeshBuilder, X: At, s: number, d: number): void {
  for (const [y0, y1] of [[1.62, 1.77], [1.46, 1.59]] as const) paint(m, X, s, "seam", rect(d - 0.05, d + 0.05, y0, y1), 0.005);
  paint(m, X, s, "louvreDark", rect(d - 0.03, d + 0.03, 1.48, 1.52), 0.01);
}

/** An air-conditioning unit from its smooth front `toe` to its foot `foot` at the car's end: a dome, a slab with a long grille in each flank, a slope with an opening and slots. */
function airUnit(m: MeshBuilder, X: At, toe: number, foot: number): void {
  const e = Math.sign(foot - toe), C = BODY.C;
  // [from the front, top, half width of the top, of its chamfer, of the foot]
  type Ring = readonly [number, number, number, number, number];
  const S: readonly Ring[] = [[0, C - 0.02, 0.15, 0.3, 0.45], [0.3, C + 0.055, 0.36, 0.55, 0.74], [0.65, C + 0.135, 0.46, 0.7, 0.92], [0.95, C + 0.195, 0.52, 0.76, 0.98], [2.0, C + 0.24, 0.56, 0.8, 1.0], [2.08, C + 0.265, 0.56, 0.8, 1.0], [3.75, C + 0.265, 0.56, 0.8, 1.0], [4.65, C + 0.01, 0.56, 0.78, 0.97]];
  const at = (d: number): Ring => {
    let i = 0;
    while (i + 2 < S.length && S[i + 1]![0] < d) i++;
    const [p, q] = [S[i]!, S[i + 1]!], t = (d - p[0]) / (q[0] - p[0]), k = (n: 1 | 2 | 3 | 4): number => p[n] + (q[n] - p[n]) * t;
    return [d, k(1), k(2), k(3), k(4)];
  };
  const ring = (q: Ring): Vec3[] => {
    const h = q[1] - C, d = toe + e * q[0];
    return [[d, q[1], 0], [d, q[1] - 0.01, q[2]], [d, Math.max(roofY(q[3]) + 0.004, C + h * 0.62 - 0.02), q[3]], [d, roofY(q[4]) - 0.05, q[4]]];
  };
  const on = (p: Vec3, s: number): Vec3 => [X(p[0]), p[1], s * p[2]];
  m.scope("air unit", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < S.length; i++) {
        const a = ring(S[i]!), b = ring(S[i + 1]!);
        for (let k = 0; k < 3; k++) m.facets("roofG", [on(a[k]!, s), on(b[k]!, s), on(b[k + 1]!, s), on(a[k]!, s), on(b[k + 1]!, s), on(a[k + 1]!, s)], [0, k < 2 ? 1 : 0.4, s * k * 0.4]);
      }
      // a place on face k (0 the top, 1 the chamfer, 2 the flank) at share t across it
      const g = (d: number, t: number, k: number, lift: number): Vec3 => { const a = ring(at(d)), [p, q] = [a[k]!, a[k + 1]!]; return [X(toe + e * d), p[1] + (q[1] - p[1]) * t + lift, s * (p[2] + (q[2] - p[2]) * t + (k > 0 ? lift : 0))]; };
      const quad = (mat: string, da: number, db: number, k: number, ta: number, tb: number, lift: number): void => m.facets(mat, [g(da, ta, k, lift), g(db, ta, k, lift), g(db, tb, k, lift), g(da, ta, k, lift), g(db, tb, k, lift), g(da, tb, k, lift)], [0, 1, k > 0 ? s : 0]);
      // the long grille high in the flank, its bars
      quad("louvreDark", 2.14, 3.62, 1, 0.12, 0.62, 0.008);
      for (let i = 1; i < 12; i++) quad("seam", 2.14 + i * 0.123 - 0.014, 2.14 + i * 0.123 + 0.014, 1, 0.12, 0.62, 0.014);
      // on the slope: the opening across the top, the slotted plate beside it
      quad("louvreDark", 3.88, 4.4, 0, 0, 0.92, 0.008);
      for (let i = 1; i < 4; i++) quad("roofG", 3.88 + i * 0.13 - 0.012, 3.88 + i * 0.13 + 0.012, 0, 0, 0.92, 0.014);
      for (let i = 0; i < 5; i++) quad("louvreDark", 3.92 + i * 0.13, 3.96 + i * 0.13, 1, 0.2, 0.75, 0.008);
      // the panels' joints and the bolts along the foot
      for (const d of [0.95, 2.04, 3.75]) quad("seam", d - 0.009, d + 0.009, 1, 0.02, 0.98, 0.006);
      for (const d of [0.75, 1.2, 1.7, 2.3, 2.9, 3.5, 4.1]) quad("hatchSeam", d - 0.02, d + 0.02, 1, 0.8, 0.92, 0.008);
    }
  });
}
/** The vent over the shoulder beside a unit, from d on: a frame with a long dark opening, on the train's left side a small one ahead of it. */
function vent(m: MeshBuilder, X: At, d: number, e: number): void {
  for (const s of [1, -1]) {
    paint(m, X, s, "seam", rect(Math.min(d, d + e * 0.95), Math.max(d, d + e * 0.95), 3.495, 3.7), 0.006);
    for (const [a, b] of s * Math.sign(X(0) - X(1)) < 0 ? [[0.08, 0.2], [0.32, 0.9]] : [[0.2, 0.78]]) paint(m, X, s, "louvreDark", rect(Math.min(d + e * a!, d + e * b!), Math.max(d + e * a!, d + e * b!), 3.53, 3.655), 0.01);
  }
}

/** Everything the bodies carry besides the kit's own; `turned` an intermediate car standing the other way round, `plain` one without the pantograph's roof. */
export function carFittings(m: MeshBuilder, X0: At, car: { end: boolean; length: number; trucks: readonly number[] }, turned = false, plain = false): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0;
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((a, b) => a - b);
  skirts(m, X, L, trucks, BAY);
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    // the train's left side seen from its cab, or this car's own front
    const left = s * Math.sign(X(0) - X(1)) < 0;
    m.scope("skirt marks", () => {
      if (car.end) endMarks(m, X, s, left, L);
      else skirtMarks(m, X, s, L, { joints: [6.6, 7.9, 9.2, 10.5, 11.8, 13.1, 14.6, 16.1, 17.6], louvres: left ? [] : [[11.9, 12.55], [12.62, 13.02], [13.55, 14.25]], slits: [15.0, 15.34, 15.68] });
      for (const c of trucks) for (const q of OVER_BOGIE) { const d = c < L / 2 ? c - q : c + q; paint(m, X, s, "seam", rect(d - 0.005, d + 0.005, q < -2.25 ? 0.43 : 0.735, 0.942)); }
    });
    gutters(m, X, s, car.end ? [END_DOOR] : MID_DOORS);
    doorFrames(m, X, s, car.end ? [END_DOOR] : MID_DOORS);
    for (const d of car.end ? [END_DOOR[0] - 0.13] : [MID_DOORS[0]![0] - 0.13, MID_DOORS[1]![1] + 0.13]) doorSmalls(m, X, s, d);
    displays(m, X, s, car.end ? [END_DISPLAY] : MID_DISPLAYS);
    // the lounge window over the join of the nose and the body
    if (car.end) paint(m, X, s, "darkField", rect(-0.02, 0.095, 1.935, 2.815), 0.008);
    // the roof panels' long joint
    if (car.end) paint(m, X, s, "seam", rect(0.05, 19.6 - JOIN, 3.735, 3.745), 0.005);
    if (!car.end) return;
    name(m, X, s, left, 14.09);
    mark(m, X, s, left);
  });
  m.scope("roof", () => {
    if (car.end) {
      airUnit(m, X, 20.5 - JOIN, 25.15 - JOIN);
      m.scope("vents", () => vent(m, X, 21.65 - JOIN, 1));
      roofSmalls(m, X, [9.4, 11.95, 14.5, 17.1, 19.75].map((d) => d - JOIN), []);
      return;
    }
    airUnit(m, X, 4.92, 0.27);
    m.scope("vents", () => vent(m, X, 4.3, -1));
    if (plain) return;
    well(m, X);
    pantographGear(m, X);
  });
}
