// The CRH6A's cars: the CRH6F's body, skirts, hood and joints (cnCrh6fCar.ts) with its own doors - one wide
// plug leaf each, two a side -, windows, inscriptions and high-voltage gear. Measured with the cameras fitted
// to CRH6A-0425 and the set on the Guangshen line (the end car) and along the side-on 0427 between its joints
// (the intermediate cars); body d runs from the coach body's front, the end car's 5.95 m behind its tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Pt } from "./sliceLoft.ts";
import { block } from "./vehicleParts.ts";
import { stroke } from "./cnBlueArrowMarks.ts";
import type { At } from "./cnCrh380clSkin.ts";
import { BODY, JOIN } from "./cnCrh6fNose.ts";
import { cableEnd, carFittings, MID_BODY, paint, painted, post, rect, span, speedAndLength, type CarPlan } from "./cnCrh6fCar.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
export const DOOR_W = 1.3;
export const END_DOORS: readonly Pt[] = [tip(12.28, 13.58), tip(20.66, 21.96)];
export const MID_DOORS: readonly Pt[] = [[3.38, 4.68], [MID_BODY - 4.68, MID_BODY - 3.38]];
/** The end car: a narrow pane and two windows, a door, three windows, a door, a narrow pane. */
export const END_WINDOWS: readonly Pt[] = [tip(7.42, 8.1), tip(8.59, 9.87), tip(10.4, 11.68), tip(15.13, 16.41), tip(16.95, 18.23), tip(18.78, 20.06), tip(22.56, 23.24)];
/** The intermediate car: a narrow pane at each end, seven windows between the doors, nearer the rear one. */
export const MID_WINDOWS: readonly Pt[] = [[1.8, 2.5], ...[0, 1, 2, 3, 4, 5, 6].map((i): Pt => [6.65 + i * 1.83, 7.93 + i * 1.83]), [MID_BODY - 2.5, MID_BODY - 1.8]];
/** The pantograph's centre at its car's front end. */
export const PANTOGRAPH = 2.1;

type Stroke = readonly [number, number, number, number];
/** He xie hao, "harmony", on the white over the band: strokes in a unit square, v up. */
const NAME: ReadonlyArray<readonly Stroke[]> = [
  [[0.32, 1, 0.06, 0.87], [0, 0.67, 0.52, 0.67], [0.27, 0.92, 0.27, 0], [0.25, 0.65, 0.02, 0.27], [0.29, 0.62, 0.5, 0.36], [0.61, 0.8, 0.61, 0.14], [0.61, 0.77, 0.97, 0.77], [0.95, 0.8, 0.95, 0.14], [0.61, 0.21, 0.97, 0.21]],
  [[0.08, 0.98, 0.2, 0.84], [0, 0.63, 0.2, 0.63], [0.18, 0.63, 0.18, 0.1], [0.17, 0.08, 0.32, 0.24], [0.43, 0.98, 0.43, 0.56], [0.43, 0.79, 0.61, 0.82], [0.41, 0.56, 0.63, 0.63], [0.73, 0.98, 0.73, 0.58], [0.96, 0.9, 0.74, 0.76], [0.73, 0.58, 0.99, 0.62], [0.67, 0.52, 0.57, 0.41], [0.47, 0.4, 0.47, 0], [0.47, 0.39, 0.92, 0.39], [0.9, 0.4, 0.9, 0], [0.47, 0.21, 0.9, 0.21], [0.47, 0.03, 0.9, 0.03]],
  [[0.24, 0.99, 0.24, 0.65], [0.24, 0.96, 0.77, 0.96], [0.76, 0.99, 0.76, 0.65], [0.24, 0.69, 0.76, 0.69], [0, 0.49, 1, 0.49], [0.38, 0.49, 0.28, 0.27], [0.28, 0.28, 0.82, 0.28], [0.8, 0.28, 0.74, 0.03], [0.75, 0.04, 0.52, 0.07]],
];
/** The mark after "CRH": three feathers curling over one another, in a unit square. */
const FEATHERS: ReadonlyArray<readonly Pt[]> = [
  [[0.02, 0.88], [0.34, 1], [0.66, 0.86], [0.88, 0.56], [0.97, 0.2], [0.93, 0]],
  [[0.12, 0.68], [0.38, 0.73], [0.6, 0.56], [0.72, 0.3], [0.72, 0.04]],
  [[0.2, 0.48], [0.38, 0.48], [0.5, 0.3], [0.52, 0.1]],
];

/** A mark's strokes in a w by h box whose reading starts at d0 (or ends there, on the other side). */
function strokes(m: MeshBuilder, X: At, s: number, mat: string, list: readonly Stroke[], [d0, y]: Pt, [w, h]: Pt, t: number, run: boolean): void {
  for (const q of list) {
    const tris = stroke([q[0] * w, q[1] * h, q[2] * w, q[3] * h], t);
    for (let i = 0; i < tris.length; i += 3) paint(m, X, s, mat, [0, 1, 2].map((k): Pt => { const p = tris[i + k]!; return [run ? d0 + p[0] : d0 + w - p[0], y + p[1]]; }), 0.005);
  }
}
/** The end car's inscriptions: a row from a to b (d behind the tip), read from a on the side where d runs with the reading, else from b. */
function inscriptions(m: MeshBuilder, X: At, s: number, run: boolean): void {
  const at = (a: number, b: number, from: number, w: number): number => (run ? a + from : b - from - w) - JOIN;
  painted(m, X, s, "white", "CRH", at(5.1, 6.42, 0, 0.72), 2.235, 0.26, 0.2, 0.06, 0.05, run);
  for (const f of FEATHERS) strokes(m, X, s, "white", f.slice(1).map((p, i): Stroke => [f[i]![0], f[i]![1], p[0], p[1]]), [at(5.1, 6.42, 0.8, 0.5), 2.24], [0.5, 0.38], 0.026, run);
  NAME.forEach((g, i) => strokes(m, X, s, "lettering", g, [at(6.75, 8.3, i * 0.58, 0.4), 3.145], [0.4, 0.235], 0.016, run));
  // the sets run at 200 km/h, 201.4 m long
  speedAndLength(m, X, s, run, run ? [["200km", 11.3 - JOIN], ["h", 11.565 - JOIN], ["201.4m", 11.72 - JOIN]] : [["200km", 11.765 - JOIN], ["h", 11.689 - JOIN], ["201.4m", 11.309 - JOIN]], (run ? 11.54 : 11.74) - JOIN);
}

/** Ahead of the pantograph, on the next car's roof: the breaker's cabinet and the insulators carrying the line over (the Guangshen line's set, 0427). */
function gear(m: MeshBuilder, X: At): void {
  const y = BODY.C - 0.01;
  m.scope("gear", () => {
    block(m, "fairing", ...span(X(18.6), X(19.3)), y - 0.02, y + 0.5, -0.42, 0.42);
    block(m, "louvreDark", ...span(X(18.68), X(19.31)), y + 0.05, y + 0.43, -0.34, 0.34);
    for (const d of [20.0, 20.9, 21.8, 22.7]) for (const z of [-0.42, 0.42]) post(m, X(d), z, y, 0.4);
    for (const z of [-0.42, 0.42]) m.rod("steel", [X(20.0), y + 0.42, z], [X(22.7), y + 0.42, z], 0.024, 5);
    m.rod("steel", [X(20.0), y + 0.42, -0.42], [X(20.0), y + 0.42, 0.42], 0.024, 5);
    m.rod("insulatorRed", [X(21.8), y + 0.3, 0], [X(20.9), y + 0.3, 0], 0.075, 8);
    for (const d of [20.9, 21.8]) block(m, "steel", X(d) - 0.07, X(d) + 0.07, y, y + 0.4, -0.1, 0.1);
    m.rod("rubber", [X(22.7), y + 0.42, 0.42], [X(24.4), y + 0.4, 0.3], 0.025, 5);
  });
}

const PLAN: CarPlan = {
  doors: [END_DOORS, MID_DOORS],
  marks: [
    { joints: [6.4, 7.15, 7.45, 8.55, 9.7, 10.8, 11.2, 12.95, 15.3, 16.7, 18.2, 19.6].map((d) => d - JOIN), line: [0, 25.7 - 0.33 - JOIN], louvres: [tip(13.4, 14.55), tip(17.2, 18.0)], boxes: [], vents: [12.4 - JOIN] },
    { joints: [1.4, 5.75, 8.2, 9.7, 10.9, 14.0, 15.3, 19.0, 23.1], line: [0, MID_BODY], louvres: [[6.3, 7.0], [7.15, 7.9], [11.2, 12.1], [12.3, 13.2], [16.6, 17.4], [17.6, 18.4]], boxes: [], vents: [14.7] },
  ],
  hatches: ([a]) => [a + 0.55, a + 1.1],
  hoods: [tip(6.28, 19.3), [4.0, 16.9]],
  small: (m, X, s, end, run) => {
    if (end) {
      // the camera's window, the lamp, the destination display and the red handle by the door
      paint(m, X, s, "louvreDark", rect(11.16 - JOIN, 11.29 - JOIN, 3.12, 3.25), 0.006);
      paint(m, X, s, "seam", rect(16.08 - JOIN, 16.12 - JOIN, 3.29, 3.33), 0.006);
      paint(m, X, s, "display", rect(17.13 - JOIN, 17.78 - JOIN, 3.13, 3.25), 0.006);
      paint(m, X, s, "insulatorRed", rect(14.1 - JOIN, 14.17 - JOIN, 1.61, 1.78), 0.006);
      inscriptions(m, X, s, run);
    } else {
      paint(m, X, s, "louvreDark", rect(6.95, 7.08, 3.12, 3.25), 0.006);
      paint(m, X, s, "seam", rect(12.4, 12.44, 3.29, 3.33), 0.006);
      paint(m, X, s, "display", rect(16.3, 16.95, 3.13, 3.25), 0.006);
      paint(m, X, s, "insulatorRed", rect(5.08, 5.15, 1.61, 1.78), 0.006);
    }
  },
  // `current`: the car ahead of the pantograph's
  roofEnd: (m, X, length, end, current) => { if (current && !end) gear(m, X); else cableEnd(m, X, length, 1); },
};
/** Everything the bodies carry besides the kit's own; `ahead` the car whose rear end carries the pantograph's gear. */
export const crh6aFittings = (m: MeshBuilder, X: At, car: { end: boolean; length: number }, ahead = false): void => carFittings(m, X, car, false, ahead, PLAN);
