// The Nightjet's cars behind the cab (atNightjetNose.ts): what the photographs in assets/obb-nightjet/SOURCES.md
// show on the kit's plain body - the window rows of each kind of car, the grey door frames, the lettering, the
// ribbed dark roof, the silver skirts, the underframe and the end walls. The control car is measured by d behind
// its buffer heads (80-91 721 side-on; its inner end on 80-91 709), the couchette car 52-91 509 and the
// multi-purpose car 38-91 609 by d behind the front wall, the sleeping car by d from its door's end, which is the
// train's rear (the camera fitted at Bregenz), each with a camera fitted to the paint's bands.
// Guessed: the multi-purpose car between 7 m and 12 m, the sleeping cabins' panes beyond 14 m (an even pitch).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { openable, plugMove } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { ARC, BODY, disc, halfAt, lay, painted, put, rect, ribbon, rounded, SKIRT, wallFaces, type At, type Face, type Poly } from "./atRailjetSkin.ts";
import { hose, JOIN, oebb, SIDE_FIELDS } from "./atNightjetNose.ts";
import { bigNightjet, nightWord, plateWord, readOn } from "./atNightjetMarks.ts";

export type NightjetCar = "control" | "seat" | "couchette" | "sleeper";

// ---------------------------------------------------------------------------
// layout

/** The window rows [sill, head]: the seats and compartments, the low-floor part of the multi-purpose car, the sleeping car's showers. */
export const ROWS_Y: readonly Pt[] = [[2.03, 2.87], [1.42, 2.265], [1.42, 1.8]];
/** The plug doors: the kit's leaf from the hem to its head, the rounded pane in it. */
export const DOOR: readonly [number, number, number, number] = [1.0, 3.17, 2.03, 2.87];
/** The side's bands: navy, the dark grey line, the red band, navy up to the roof's edge on the shoulder. */
export const GREY_Y: Pt = [1.775, 1.885];
export const RED_Y: Pt = [1.885, 2.265];
const ROOF_Y = 3.56;

/** Body length behind the front wall (from the buffer heads on the control car). */
export const COACH_BODY = 26.0;
export const CONTROL_END = 26.6;
interface Layout {
  doors: Pt[]; /** Which way each door slides along d. */ slide: number;
  /** The panes of each row (ROWS_Y); the black fields [d0, d1, y0, y1] between them; the skirts [hem from, to, foot from, to]; the underfloor boxes. */
  rows: Pt[][]; black: Array<readonly [number, number, number, number]>; skirts: Array<readonly [number, number, number, number]>; boxes: Pt[]; bogies: Pt;
}
const even = (d0: number, n: number, w: number, pitch: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [d0 + i * pitch, d0 + i * pitch + w]);
/** The mini cabins: seven columns of two storeys, a frame of two panes each. */
const COLUMNS: Pt[] = even(8.8, 7, 0.74, 1.64);
const STOREYS: readonly Pt[] = [[1.64, 2.33], [2.55, 3.32]];
const PAIRS: ReadonlyArray<number> = [0, 2, 4];
const LAYOUTS: Record<NightjetCar, Layout> = {
  control: {
    doors: [[6.42, 7.53]], slide: -1, rows: [even(8.2, 9, 1.56, 1.87), [], []], black: [[8.16, 24.76, 1.99, 2.91]],
    skirts: [[9.42, 21.35, 9.8, 20.9]], boxes: [[8.33, 9.36]], bogies: [4.14, 23.14],
  },
  seat: {
    doors: [[5.1, 6.22]], slide: 1, rows: [[[2.95, 4.2], [20.67, 22.2], [22.62, 24.15]], even(12.0, 4, 1.45, 1.9), []], black: [[20.61, 24.21, 1.99, 2.91], [11.94, 19.21, 1.38, 2.305]],
    skirts: [[6.75, 20.95, 7.0, 20.1]], boxes: [], bogies: [3.5, 22.5],
  },
  couchette: {
    doors: [[0.46, 1.6]], slide: 1, rows: [[[2.66, 3.05], [3.99, 5.0], [5.54, 6.57], [7.11, 8.14]], [], []],
    black: [[3.93, 8.2, 1.99, 2.91], ...PAIRS.flatMap((i): Array<readonly [number, number, number, number]> => STOREYS.map((y): readonly [number, number, number, number] => [COLUMNS[i]![1] - 0.01, COLUMNS[i + 1]![0] + 0.01, y[0] + 0.01, y[1] - 0.02]))],
    skirts: [[5.2, 12.88, 5.6, 12.88], [12.92, 17.55, 12.92, 17.1]], boxes: [[17.7, 18.45], [18.7, 19.6]], bogies: [3.5, 22.5],
  },
  sleeper: {
    doors: [[0.46, 1.6]], slide: 1, rows: [[[2.66, 3.05], [4.27, 5.2], ...even(6.12, 9, 1.22, 2.02)], [], [[4.55, 5.12], [6.49, 7.06]]], black: [[4.21, 23.56, 1.99, 2.91]],
    skirts: [[5.2, 12.33, 5.6, 12.33], [12.37, 16.95, 12.37, 16.5]], boxes: [[17.1, 18.0], [18.4, 19.6]], bogies: [3.5, 22.5],
  },
};
/** The sleeping car stands with its door at the rear: its d runs from there. */
export const turned = (car: NightjetCar): boolean => car === "sleeper";
/** The rows of ROWS_Y a car has panes in. */
export const rowsOf = (car: NightjetCar): number[] => [0, 1, 2].filter((i) => LAYOUTS[car].rows[i]!.length > 0);
/** The kit's layout, by d behind the body's front wall: doors with their slide, panes by row. */
export function kitLayout(car: NightjetCar): { doors: Array<readonly [number, number, number]>; rows: Array<Array<readonly [number, number]>> } {
  const l = LAYOUTS[car], off = car === "control" ? JOIN : 0, at = (p: Pt): readonly [number, number] => (turned(car) ? [COACH_BODY - p[1], COACH_BODY - p[0]] : [p[0] - off, p[1] - off]);
  return { doors: l.doors.map((d): readonly [number, number, number] => { const q = at(d); return [q[0], q[1], turned(car) ? -l.slide : l.slide]; }), rows: rowsOf(car).map((i) => l.rows[i]!.map(at)) };
}

interface Place { car: NightjetCar; from: number; to: number; at: Layout }

// ---------------------------------------------------------------------------
// the sides

const GROOVES: readonly number[] = [3.66, 3.73, 3.8, 3.87, 3.93, 3.985];
const FRONT_PAINT: Face[] = [...painted([...wallFaces(JOIN - 0.012, 6.15, BODY.B, BODY.S, 0.003, "navy")], "side", SIDE_FIELDS)];

function sidePaint(m: MeshBuilder, X: At, s: number, c: Place): void {
  // the swoosh runs on behind the cab as far as the door's frame
  if (c.car === "control") m.scope("swoosh", () => put(m, X, FRONT_PAINT, s));
  m.scope("roof edge", () => {
    lay(m, X, s, "navy", [rect(c.from - (c.car === "control" ? 0.012 : 0), c.to, BODY.S, ROOF_Y)], 0.003);
    for (const y of GROOVES) lay(m, X, s, "groove", [rect(c.from + 0.02, c.to - 0.02, y, y + 0.014)], 0.005);
    // a long louvred vent in the roof's edge
    const v = c.car === "control" ? 6.33 : 4.4;
    lay(m, X, s, "seamDark", [[[v, 3.69], [v + 1.13, 3.69], [v + 1.05, 3.975], [v + 0.08, 3.975]]], 0.008);
    for (let i = 0; i < 4; i++) lay(m, X, s, "roofG", [rect(v + 0.12, v + 1.01, 3.725 + i * 0.062, 3.75 + i * 0.062)], 0.016);
  });
  m.scope("window band", () => { for (const b of c.at.black) lay(m, X, s, "band", [rounded(b[0], b[1], b[2], b[3], 0.05)], 0.0045); });
  if (c.car === "couchette") m.scope("mini cabins", () => {
    for (const q of COLUMNS) for (const y of STOREYS) {
      lay(m, X, s, "paneFrame", [rounded(q[0] - 0.012, q[1] + 0.012, y[0] - 0.012, y[1] + 0.012, 0.08)], 0.006); lay(m, X, s, "band", [rounded(q[0], q[1], y[0], y[1], 0.07)], 0.008);
      const g: Pt = [y[0] + 0.045, y[1] - 0.05];
      for (const p of [[0.045, 0.3], [0.44, 0.695]]) lay(m, X, s, "glass", [rounded(q[0] + p[0]!, q[0] + p[1]!, g[0], g[1], 0.045)], 0.011);
    }
  });
  m.scope("door frames", () => {
    for (const d of c.at.doors) {
      const y0 = 1.0, top = 3.37, a = d[0] - (c.car === "control" || c.car === "seat" ? 0.29 : 0.25), b = d[1] + (c.car === "control" || c.car === "seat" ? 0.31 : 0.3);
      const head: Pt[] = [[a, DOOR[1]], [b, DOOR[1]], [b, top - 0.1], [b - 0.04, top - 0.03], [b - 0.12, top], [a + 0.12, top], [a + 0.04, top - 0.03], [a, top - 0.1]];
      lay(m, X, s, "frameG", [rect(a, d[0], y0, DOOR[1]), rect(d[1], b, y0, DOOR[1]), head], 0.0055);
      // the drip rail over it, the button and the symbols on the post
      lay(m, X, s, "seamDark", [rect(a - 0.1, b + 0.1, 3.385, 3.402)], 0.012);
      const p = c.car === "control" ? b - 0.17 : c.at.slide > 0 ? a + 0.1 : b - 0.1;
      lay(m, X, s, "seamDark", [disc(p, 1.52, 0.05, 0.05, 10), rect(p - 0.045, p + 0.045, 3.02, 3.14)], 0.008); lay(m, X, s, "buttonPale", [disc(p, 1.52, 0.028, 0.028, 8)], 0.011);
      if (c.car === "control") for (let i = 0; i < 4; i++) lay(m, X, s, "navy", [rect(p - 0.045, p + 0.045, 1.94 + i * 0.13, 2.04 + i * 0.13)], 0.008);
      lay(m, X, s, "navy", [rect(p - 0.045, p + 0.045, 1.22, 1.32)], 0.008);
    }
    if (c.car === "seat") lay(m, X, s, "seamDark", ribbon([[0.95, 1.12], [1.72, 1.12], [1.72, 3.05], [0.95, 3.05], [0.95, 1.12]], 0.016), 0.006);
  });
  m.scope("door names", () => {
    // on the leaf, and moving with it
    const name = c.car === "sleeper" ? "sleeping car" : c.car === "couchette" ? "couchette" : "seat car";
    for (const d of c.at.doors) {
      const dx = X(d[0] + c.at.slide * (d[1] - d[0])) - X(d[0]);
      openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => mm.scope("name", () => readOn(mm, X, s, "faceText", nightWord(name, 0, 3.02, 0.088, 0.019, 0.2, name.length > 10 ? 0.82 : 1), (d[0] + d[1]) / 2, 0.0145))));
    }
  });
}

function marks(m: MeshBuilder, X: At, s: number, c: Place): void {
  const text = (mat: string, polys: readonly Poly[], d: number, proud = 0.0065): void => readOn(m, X, s, mat, polys, d, proud);
  const display = (d: number, w: number): void => {
    lay(m, X, s, "seamDark", [rounded(d - w / 2, d + w / 2, 1.49, 1.875, 0.03)], 0.006); lay(m, X, s, "band", [rect(d - w / 2 + 0.03, d + w / 2 - 0.03, 1.52, 1.845)], 0.0085);
    for (const y of [1.6, 1.68, 1.76]) lay(m, X, s, "display", [rect(d - w * 0.3, d + w * (y > 1.7 ? 0.05 : 0.25), y, y + 0.035)], 0.011);
  };
  const emergency = (d: number, y: number): void => { lay(m, X, s, "signRed", [rounded(d - 0.11, d + 0.11, y - 0.08, y + 0.08, 0.02)], 0.0065); lay(m, X, s, "faceText", ribbon([[d - 0.05, y - 0.045], [d + 0.05, y - 0.045], [d + 0.05, y + 0.045], [d - 0.05, y + 0.045]], 0.016), 0.009); };
  /** The number in the UIC manner, the grid of its speed and lands beside it. */
  const plate = (line: string, d: number, y: number, mat: string): void => {
    const half = 0.76;
    text(mat, plateWord(line, 0, y, 0.095, 0.012), d);
    text(mat, plateWord("230", half + 0.23, y - 0.01, 0.12, 0.015), d); text(mat, ribbon([[half + 0.1, y - 0.045], [half + 0.8, y - 0.045], [half + 0.8, y + 0.14], [half + 0.1, y + 0.14], [half + 0.1, y - 0.045]], 0.01), d);
    text(mat, [rect(half + 0.35, half + 0.36, y - 0.04, y + 0.135), rect(half + 0.36, half + 0.79, y + 0.044, y + 0.052)], d);
  };
  const drain = (d: number): void => { lay(m, X, s, "seamDark", [disc(d, 1.115, 0.085, 0.085, 12)], 0.006); lay(m, X, s, "cavity", [disc(d, 1.115, 0.06, 0.06, 10)], 0.0085); };
  /** The yellow signs of the couplings at the hem. */
  const signs = (d: number): void => { for (let i = 0; i < 4; i++) text("yellow", ribbon([[i * 0.27, 1.02], [i * 0.27 + 0.17, 1.02], [i * 0.27 + 0.17, 1.19], [i * 0.27, 1.19], [i * 0.27, 1.02]], 0.022), d); };
  m.scope("marks", () => {
    if (c.car === "control") {
      text("letterRed", oebb(-0.45, 3.045, 0.115, 1.4), 5.4); text("silverText", nightWord("nightjet", 0.23, 3.05, 0.125, 0.028, 0.2, 1.05), 5.4);
      display(8.91, 0.6); display(17.0 - 5.6, 0.6); drain(4.59); emergency(5.23, 1.4);
      lay(m, X, s, "beamPlate", [rounded(5.08, 5.4, 1.5, 1.65, 0.015)], 0.006); lay(m, X, s, "frameG", [rounded(4.6, 4.86, 1.43, 1.7, 0.02)], 0.006); lay(m, X, s, "beamPlate", [rect(4.64, 4.82, 1.47, 1.66)], 0.0085);
      bigNightjet(m, X, s, 18.32, 1.38, 0.46, 1.16, [[0, GREY_Y[0], "navy"], [GREY_Y[0], GREY_Y[1], "greyD"]]);
      plate("A-OBB 73 81 80-91 713-5 Bfmpz", 17.45, 1.06, "faceText"); signs(14.0); lay(m, X, s, "yellow", [disc(9.6, 1.1, 0.07, 0.07, 10)], 0.0065);
      return;
    }
    if (c.car === "seat") {
      text("faceText", nightWord("seat car", 0, 1.53, 0.165, 0.036, 0.1, 1.05), 21.2); drain(22.05); emergency(4.7, 1.32); display(7.5, 0.5);
      // the number stands on the skirt
      text("letterDark", plateWord("A-OBB 73 81 38-91 609-8 ABbmpvz", 0, 0.73, 0.108, 0.014), 19.0); text("letterDark", ribbon([[1.2, 0.69], [1.95, 0.69], [1.95, 0.87], [1.2, 0.87], [1.2, 0.69]], 0.01), 18.9); text("letterDark", plateWord("230", 1.34, 0.73, 0.11, 0.015), 18.9);
      bigNightjet(m, X, s, 9.6, 1.12, 0.46, 1.16, [[0, 3, "navy"]]);
      return;
    }
    if (c.car === "couchette") {
      text("faceText", nightWord("couchette", 0, 1.555, 0.165, 0.036, 0.1, 1.05), 7.62); display(4.64, 0.5); display(6.19, 0.5); drain(3.98); emergency(3.14, 1.3);
      bigNightjet(m, X, s, 6.15, 3.1, 0.47, 1.2, [[0, 9, "navy"]]);
      plate("A-OBB 73 81 52-91 509-1 Bcmz", 7.1, 1.06, "faceText"); signs(10.2);
      return;
    }
    text("faceText", nightWord("sleeping car", 0, 1.5, 0.15, 0.033, 0.1, 1.05), 8.9); emergency(2.86, 1.26); lay(m, X, s, "frameG", [rounded(2.03, 2.2, 1.18, 1.36, 0.015)], 0.0065); drain(3.98); signs(10.2);
    // the flag on the shoulder over the door
    for (const k of [0, 1, 2]) lay(m, X, s, k === 1 ? "faceText" : "signRed", [rect(0.05, 0.36, 3.42 + k * 0.045, 3.465 + k * 0.045)], 0.0065);
  });
}

// ---------------------------------------------------------------------------
// the skirts and the underframe

const cubeOf = (m: MeshBuilder, X: At) => (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));

/** One skirt, a closed trough across the car: its curved silver flanks, its dark bottom and slanting ends. */
function trough(m: MeshBuilder, X: At, q: readonly [number, number, number, number], foot: number): void {
  const rows: Pt[] = [[foot, halfAt(foot)]], e0 = X(q[0]) > X(q[1]) ? 1 : -1;
  for (const r of SKIRT) if (r[0] > foot + 1e-6) rows.push(r);
  const top = SKIRT[SKIRT.length - 1]![0];
  const a = (y: number): number => q[0] + ((q[2] - q[0]) * (top - y)) / (top - foot), b = (y: number): number => q[1] + ((q[3] - q[1]) * (top - y)) / (top - foot);
  const quad = (mat: string, p: Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const u = rows[i]!, v = rows[i + 1]!, n: Vec3 = [0, u[1] - v[1], v[0] - u[0]];
    for (const s of [1, -1]) quad("skirtG", [[X(a(u[0])), u[0], s * u[1]], [X(b(u[0])), u[0], s * u[1]], [X(b(v[0])), v[0], s * v[1]], [X(a(v[0])), v[0], s * v[1]]], [0, n[1], s * n[2]]);
    for (const e of [1, -1]) { const d = e > 0 ? a : b; quad("skirtEnd", [[X(d(u[0])), u[0], u[1]], [X(d(u[0])), u[0], -u[1]], [X(d(v[0])), v[0], -v[1]], [X(d(v[0])), v[0], v[1]]], [e * e0, 0, 0]); }
  }
  quad("under", [[X(a(foot)), foot, rows[0]![1]], [X(b(foot)), foot, rows[0]![1]], [X(b(foot)), foot, -rows[0]![1]], [X(a(foot)), foot, -rows[0]![1]]], [0, -1, 0]);
}

function below(m: MeshBuilder, X: At, c: Place): void {
  const cube = cubeOf(m, X), L = c.at, foot = 0.37;
  for (const q of L.skirts) {
    m.scope("skirt", () => trough(m, X, q, foot));
    m.scope("skirt lines", () => { for (const s of [1, -1]) {
      lay(m, X, s, "seamDark", [rect(q[0] + 0.02, q[1] - 0.02, 0.95, 0.962)], 0.004);
      // the panels 1.1 m long: the seam between them, two locks at its head, the slot in each one's middle
      const n = Math.round((q[3] - q[2]) / (c.car === "seat" ? 3.3 : 1.12)), w = (q[3] - q[2]) / n;
      for (let i = 0; i < n; i++) {
        const d = q[2] + i * w;
        if (i > 0) { lay(m, X, s, "skirtSeam", [rect(d - 0.009, d + 0.009, foot + 0.01, 0.948)], 0.004); lay(m, X, s, "seamDark", [rect(d - 0.11, d - 0.03, 0.885, 0.93), rect(d + 0.03, d + 0.11, 0.885, 0.93)], 0.004); }
        if (c.car !== "seat") lay(m, X, s, "cavity", [rect(d + w / 2 - 0.018, d + w / 2 + 0.018, 0.62, 0.72)], 0.004);
      }
    } });
  }
  m.scope("door steps", () => {
    for (const s of [1, -1]) for (const d of L.doors) {
      // the leaf's pale foot under the hem, its seal, the folding step in its well
      lay(m, X, s, "frameG", [rect(d[0] + 0.03, d[1] - 0.03, 0.82, 0.985)], 0.02);
      lay(m, X, s, "seamDark", [rect(d[0], d[0] + 0.03, 0.8, 0.985), rect(d[1] - 0.03, d[1], 0.8, 0.985), rect(d[0] + 0.03, d[1] - 0.03, 0.8, 0.82)], 0.022);
      cube("under", d[0] - 0.05, d[1] + 0.05, 0.5, 0.79, s * 0.85, s * 1.27); cube("caseGrey", d[0] + 0.02, d[1] - 0.02, 0.63, 0.7, s * 1.27, s * 1.36); cube("caseDark", d[0] + 0.06, d[1] - 0.06, 0.44, 0.5, s * 1.0, s * 1.3);
      // the silver wedges either side
      for (const k of [0, 1]) {
        const p = k ? d[1] : d[0], q = k ? 1 : -1;
        if (c.car !== "control" && c.car !== "seat" && k === 0) continue;
        lay(m, X, s, "skirtG", [[[p + q * 0.02, 0.83], [p + q * 0.14, 0.86], [p + q * 0.62, 0.964], [p + q * 0.02, 0.964]]], 0.004);
      }
    }
    if (c.car === "control") for (const s of [1, -1]) cube("skirtG", c.to - 0.86, c.to - 0.26, 0.6, 0.955, s * 1.34, s * 1.38);
  });
  m.scope("boxes", () => {
    for (const q of L.boxes) {
      cube("caseDark", q[0], q[1], 0.48, 0.95, -1.27, 1.27);
      for (const s of [1, -1]) { cube("caseGrey", q[0] + 0.3, q[0] + 0.65, 0.58, 0.86, s * 1.27, s * 1.3); }
    }
  });
  m.scope("bogie brackets", () => {
    // the funnel that carries the yaw damper, hanging from the hem toward the car's middle, and the plate beyond the axle's end
    for (const b of L.bogies) for (const s of [1, -1]) {
      const k = b < (c.from + c.to) / 2 ? 1 : -1, z = side(s, 1.35, 1.4);
      const plate = (p: Pt[], mat: string): void => { const r = p.map((q): [number, number] => [X(b + k * q[0]), q[1]]); let sum = 0; for (let i = 0; i < r.length; i++) { const u = r[i]!, v = r[(i + 1) % r.length]!; sum += u[0] * v[1] - v[0] * u[1]; } extrude(m, mat, "z", sum > 0 ? r : r.map((_, i): [number, number] => r[r.length - 1 - i]!), z); };
      plate([[0.38, 0.968], [0.66, 0.74], [0.67, 0.62], [0.9, 0.62], [0.9, 0.78], [1.1, 0.968]], "beamDark"); plate([[-0.86, 0.968], [-0.86, 0.7], [-0.6, 0.7], [-0.6, 0.968]], "beamDark");
      m.rod("damper", [X(b + k * 0.78), 0.69, s * 1.16], [X(b + k * 0.78), 0.69, s * 1.35], 0.05, 6, false);
    }
  });
  m.scope("underframe", () => {
    cube("under", c.car === "control" ? JOIN - 0.4 : 0.03, c.to - 0.03, 0.935, BODY.B - 0.004, -1.32, 1.32);
    for (const b of L.bogies) {
      const k = b < (c.from + c.to) / 2 ? 1 : -1;
      cube("under", b - 0.7, b + 0.7, 0.5, 0.935, -0.6, 0.6);
      for (const s of [1, -1]) {
        cube("caseGrey", b - k * 1.02, b - k * 0.62, 0.76, 0.935, s * 1.05, s * 1.3);
        if (c.car !== "seat" || k < 0) cube("under", b + k * 1.7, b + k * 1.95, 0.55, 0.935, s * 0.55, s * 1.05);
        m.rod("under", [X(b + k * 1.6), 0.9, s * 0.9], [X(b - k * 1.5), 0.9, s * 0.9], 0.03, 6);
        // the hoses looping beside the outer wheel
        const h: Vec3[] = [[X(b + k * 1.95), 0.93, s * 1.18], [X(b + k * 1.9), 0.6, s * 1.24], [X(b + k * 1.7), 0.47, s * 1.24], [X(b + k * 1.5), 0.5, s * 1.18]];
        for (let i = 0; i + 1 < h.length; i++) m.rod("rubberDark", h[i]!, h[i + 1]!, 0.018, 5, false);
      }
    }
  });
}

function roof(m: MeshBuilder, X: At, c: Place): void {
  const cube = cubeOf(m, X), end = c.car === "control";
  m.scope("roof", () => {
    for (const s of [1, -1]) for (let i = 1; i < 5; i++) { const d = c.from + ((c.to - c.from) * i) / 5; lay(m, X, s, "groove", [rect(d - 0.008, d + 0.008, ROOF_Y + 0.02, BODY.C - 0.0005)], 0.007); }
    // the air conditioning's flat grilles along the crown, the cables' ducts to the ends
    for (const d of end ? [6.9, 21.2] : [4.96, 20.6]) { cube("roofBox", d - 0.85, d + 0.85, 4.015, 4.07, -0.5, 0.5); for (let i = 0; i < 3; i++) cube("groove", d - 0.72 + i * 0.52, d - 0.42 + i * 0.52, 4.07, 4.075, -0.42, 0.42); }
    for (const s of [1, -1]) cube("groove", c.to - 3.6, c.to - 0.25, 3.98, 4.035, s * 0.62, s * 0.7);
  });
}

// ---------------------------------------------------------------------------
// the ends

/** An end wall: the plain dark grey shield round the whole section, a little proud of the roof. */
function endWall(m: MeshBuilder, X: At, d: number, e: number): void {
  const up: Pt[] = [[BODY.B + 0.003, halfAt(BODY.B)], [BODY.Y, BODY.W], ...ARC.slice(0, 8)], out: Pt[] = up.map((p): Pt => [p[0] + (p[0] > 3.5 ? 0.02 : 0), p[1] + 0.006]);
  const ring: Ring = [...out.map((p): [number, number] => [p[1], p[0]]), ...out.map((_, i): [number, number] => { const p = out[out.length - 1 - i]!; return [-p[1], p[0]]; })];
  m.sweep("endGrey", "x", ring, Math.min(X(d - e * 0.05), X(d + e * 0.03)), ring, Math.max(X(d - e * 0.05), X(d + e * 0.03)));
}

/** An end wall standing free: the rubber tubes round the gangway, its door in the recess between them, lamps, louvres, signs, buffers, hoses. */
function freeEnd(m: MeshBuilder, X: At, d: number, e: number): void {
  const cube = cubeOf(m, X), w = d + e * 0.03, f = X(w + e) > X(w) ? 1 : -1;
  const flat = (mat: string, p: Poly, off: number): void => { const q = p.map((r): Vec3 => [X(w + e * off), r[1], r[0]]); m.facets(mat, q.slice(1, -1).flatMap((r, i): Vec3[] => [q[0]!, r, q[i + 2]!]), [f, 0, 0]); };
  m.scope("gangway door", () => {
    // the portal's dark jambs, the sliding leaf with its pane, the yellow grab bars, the white notice
    flat("cavity", rect(-0.68, 0.68, 1.2, 3.2), 0.004);
    flat("caseGrey", rect(-0.34, 0.5, 1.24, 3.1), 0.008); flat("beamDark", rect(-0.29, 0.45, 1.62, 3.05), 0.011); flat("rubberDark", rounded(-0.2, 0.36, 2.36, 2.96, 0.05), 0.014); flat("glass", rounded(-0.165, 0.325, 2.395, 2.925, 0.04), 0.017);
    flat("faceText", rect(-0.27, -0.07, 1.96, 2.12), 0.014);
    m.rod("yellow", [X(w + e * 0.07), 1.68, -0.53], [X(w + e * 0.07), 2.38, -0.53], 0.02, 6); for (const y of [1.7, 2.36]) m.rod("yellow", [X(w), y, -0.53], [X(w + e * 0.07), y, -0.53], 0.015, 5, false);
    flat("yellow", rect(-0.42, -0.385, 1.45, 1.78), 0.008); flat("yellow", rect(-0.42, -0.385, 2.25, 2.8), 0.008);
    cube("caseDark", w, w + e * 0.17, 1.1, 1.2, -0.6, 0.6); cube("bogieLight", w + e * 0.02, w + e * 0.19, 1.2, 1.215, -0.55, 0.55);
  });
  m.scope("gangway tubes", () => {
    const xt = X(w + e * 0.108), post = (r: number): Ring => ngon(10, r, 0, xt, 0);
    for (const s of [1, -1]) {
      const at = (r: number): Ring => post(r).map((p): [number, number] => [p[0], p[1] + s * 0.775]);
      m.prism("gangway", at(0.108), 1.12, 3.2);
      cube("gangway", w, w + e * 0.05, 1.12, 3.3, s * 0.7, s * 0.93);
    }
    m.rod("gangway", [xt, 3.3, -0.93], [xt, 3.3, 0.93], 0.108, 12);
    for (const s of [1, -1]) m.rod("gangwayRib", [xt, 3.3, s * 0.93], [xt, 3.3, s * 0.96], 0.111, 12);
    m.slab("gangwayRib", [[X(w), 3.47, -0.95], [X(w), 3.47, 0.95], [X(w + e * 0.17), 3.435, 0.95], [X(w + e * 0.17), 3.435, -0.95]], [0, -0.02, 0]);
  });
  m.scope("end fittings", () => {
    for (const s of [1, -1]) {
      flat("beamPlate", rect(Math.min(s * 1.2, s * 1.38), Math.max(s * 1.2, s * 1.38), 1.78, 2.02), 0.005);
      m.rod("lampPale", [X(w), 1.9, s * 1.29], [X(w + e * 0.04), 1.9, s * 1.29], 0.07, 12);
      flat("yellow", [[s * 1.29 - 0.085, 2.07], [s * 1.29 + 0.085, 2.07], [s * 1.29, 2.22]], 0.005);
      flat("cavity", rect(Math.min(s * 1.0, s * 1.23), Math.max(s * 1.0, s * 1.23), 1.34, 1.77), 0.004);
      for (let i = 0; i < 5; i++) flat("endGrey", rect(Math.min(s * 1.01, s * 1.22), Math.max(s * 1.01, s * 1.22), 1.36 + i * 0.08, 1.405 + i * 0.08), 0.012);
    }
    flat("faceText", rect(-1.3, -1.1, 2.42, 2.44), 0.004); flat("faceText", rect(-1.3, -1.14, 2.36, 2.38), 0.004);
    cube("roofBox", d - e * 0.5, d - e * 0.1, 4.04, 4.075, -0.18, 0.18);
  });
  m.scope("buffers", () => {
    cube("beamDark", d - e * 0.3, d + e * 0.05, 0.72, 0.97, -1.3, 1.3);
    for (const s of [1, -1]) {
      const z = s * 0.96, at = (r: number): Ring => ngon(10, r, 0, z, 1.05);
      m.sweep("beamDark", "x", at(0.13), Math.min(X(d + e * 0.04), X(d + e * 0.2)), at(0.13), Math.max(X(d + e * 0.04), X(d + e * 0.2)));
      const plate = (g: number, off: number): Vec3[] => ([[0.7 + g, 0.95], [0.82 + g * 0.6, 0.85 + g], [1.27 - g, 0.85 + g], [1.32 - g, 0.9 + g], [1.32 - g, 1.2 - g], [1.27 - g, 1.25 - g], [0.75 + g, 1.25 - g], [0.7 + g, 1.2 - g]] as Pt[]).map((q): Vec3 => [X(d + e * off), q[1], s * q[0]]);
      m.slab("bufferPlate", plate(0, 0.25), [-f * 0.05, 0, 0]);
      const p = plate(0.1, 0.2508); m.facets("bufferPad", p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [f, 0, 0]);
    }
    // the hook with its screw, the red-brown brake hoses, the cable at the corner
    m.rod("hook", [X(d), 1.0, 0], [X(d + e * 0.17), 1.0, 0], 0.06, 8); cube("hook", d + e * 0.13, d + e * 0.22, 0.92, 1.1, -0.045, 0.045);
    for (const s of [1, -1]) m.rod("hook", [X(d + e * 0.17), 0.96, s * 0.06], [X(d + e * 0.14), 0.55, s * 0.05], 0.022, 4, false);
    for (const z of [-0.52, -0.38, 0.38, 0.52]) {
      const line: Vec3[] = [[X(d + e * 0.04), 0.92, z], [X(d + e * 0.18), 0.8, z], [X(d + e * 0.2), 0.52, z * 1.03], [X(d + e * 0.05), 0.42, z * 0.97]];
      for (let i = 0; i + 1 < line.length; i++) hose(m, line[i]!, line[i + 1]!);
      m.rod(Math.abs(z) > 0.45 ? "cockRed" : "caseGrey", [X(d + e * 0.09), 0.93, z], [X(d + e * 0.09), 0.82, z], 0.036, 6);
    }
    for (const s of [1, -1]) { m.rod("rubberDark", [X(w + e * 0.05), 1.66, s * 1.34], [X(w + e * 0.05), 1.3, s * 1.34], 0.03, 6); m.rod("rubberDark", [X(w + e * 0.05), 1.3, s * 1.34], [X(d + e * 0.12), 0.66, s * 1.3], 0.018, 5); m.rod("rubberDark", [X(d + e * 0.12), 0.66, s * 1.3], [X(d - e * 0.05), 0.62, s * 1.15], 0.018, 5, false); }
  });
}

/** What a car carries besides the kit's own body. X places a d (behind the buffer heads on the control car, else behind the body's front). The ends are nightjetEnds'. */
export function nightjetFittings(m: MeshBuilder, X: At, car: NightjetCar): void {
  const end = car === "control", c: Place = { car, from: end ? JOIN : 0, to: end ? CONTROL_END : COACH_BODY, at: LAYOUTS[car] };
  const at: At = turned(car) ? (d) => X(COACH_BODY - d) : X;
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, at, s, c); marks(m, at, s, c); }); });
  roof(m, at, c);
  m.scope("underfloor", () => below(m, at, c));
}
/** The inner end walls, and the gangways and couplings of those that stand free: `front` and `rear` of a car. */
export function nightjetEnds(m: MeshBuilder, X: At, car: NightjetCar, front: boolean, rear: boolean): void {
  const to = car === "control" ? CONTROL_END : COACH_BODY;
  m.scope("end walls", () => { endWall(m, X, to, 1); if (car !== "control") endWall(m, X, 0, -1); });
  if (rear) m.scope("rear gangway", () => freeEnd(m, X, to, 1));
  if (front && car !== "control") m.scope("front gangway", () => freeEnd(m, X, 0, -1));
}
