// The TRA EMU500's stainless cars behind the front (traEmu500Nose.ts): the belt and ribs, the two-leaf
// sliding doors with their boxed sills, the striped and plain windows, the cab's blue field, the roofs -
// air conditioners, the motor cars' resistor boxes, the trailer's pantograph and high-voltage gear -, the
// underfloor cases, the end walls and the bogie, measured on the photographs of 45EMC551, 45EP551, 45ET551
// and 45EM551 (assets/tra-emu500/SOURCES.md). Each car is measured by d behind its front, an intermediate
// car behind its leading end wall.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { doorLeaves, LEAF_GAP, openable } from "./doors.ts";
import { type At, BODY, drawFrontNumber, edge, JOIN, paint, rect, rounded, WHITE } from "./traEmu500Nose.ts";

/** The kinds of car: the motor cars with a cab EMC and EM, the trailer with the pantograph EP and the trailer ET. */
export type Emu500Car = "emc" | "ep" | "et" | "em";
export const isCab = (car: Emu500Car): boolean => car === "emc" || car === "em";
/** The body's length: a motor car's from the front to its inner end wall, an intermediate car's between its end walls. */
export const LENGTH = { cab: 19.66, middle: 19.83 } as const;

// ---------------------------------------------------------------------------
// layout

type Kind = "door" | "mesh" | "louvre" | "plain" | "tank" | "drum";
/** Under the floor on one side: from, to, foot, kind. */
type Case = readonly [number, number, number, Kind];
interface CarSpec {
  letters: string;
  /** The body's middle, which the doors and saloon windows stand about. */
  middle: number;
  /** The saloon windows' centres about the middle: whether each has the bar across its top light. */
  windows: ReadonlyArray<readonly [number, boolean]>;
  /** The small rounded window's centre at a trailer's end. */
  oval: number | null;
  /** Grilles low on the side, by their front edge. */
  louvres: readonly number[];
  /** The railway's emblem over the number, on the left and on the right. */
  emblem: Pt;
  /** The displays over the windows, left and right: centre and kind. */
  shows: readonly [ReadonlyArray<readonly [number, "led" | "lamp"]>, ReadonlyArray<readonly [number, "led" | "lamp"]>];
  /** The air conditioners along the roof: foot, top, top, foot. */
  coolers: ReadonlyArray<readonly [number, number, number, number]>;
  resistors: readonly Pt[];
  left: readonly Case[];
  right: readonly Case[];
}
/** The three doors about the middle. */
const DOORS: readonly number[] = [-5.87, 0, 5.87];
const DOOR_HALF = 0.525;
const CAB: Omit<CarSpec, "letters"> = {
  middle: 9.765, windows: [[-3.92, true], [-1.955, false], [1.955, false], [3.94, false], [7.815, true]], oval: null,
  louvres: [5.23, 13.65], emblem: [11.83, 7.91], shows: [[[11.58, "led"]], [[7.67, "led"]]],
  coolers: [[0.32, 0.87, 3.32, 3.5], [15.45, 16.1, 18.77, 18.95]], resistors: [[6.43, 7.84], [10.75, 12.08]],
  left: [[5.4, 5.9, 0.6, "tank"], [6.17, 7.24, 0.33, "door"], [7.27, 8.35, 0.33, "door"], [9.16, 10.1, 0.36, "mesh"], [10.13, 10.7, 0.33, "door"], [11.0, 12.5, 0.3, "mesh"], [12.65, 14.4, 0.75, "drum"]],
  right: [[5.4, 5.9, 0.6, "tank"], [6.9, 8.46, 0.45, "door"], [9.37, 10.19, 0.45, "louvre"], [11.59, 12.62, 0.45, "door"], [12.75, 13.8, 0.74, "drum"]],
};
const EP_CASES: readonly Case[] = [[0.35, 1.01, 0.4, "door"], [5.6, 6.25, 0.6, "tank"], [6.74, 8.29, 0.36, "plain"], [8.39, 9.41, 0.42, "door"], [9.74, 10.37, 0.46, "louvre"], [10.6, 12.2, 0.76, "drum"], [12.58, 13.86, 0.38, "door"]];
const ET_CASES: readonly Case[] = [[0.4, 1.08, 0.33, "door"], [6.78, 7.6, 0.38, "door"], [7.72, 8.42, 0.5, "door"], [8.57, 9.67, 0.46, "door"], [9.69, 10.75, 0.46, "door"], [10.77, 11.57, 0.46, "door"], [12.1, 12.66, 0.5, "plain"], [12.9, 13.4, 0.62, "tank"], [13.6, 14.6, 0.75, "drum"]];
export const CARS: Record<Emu500Car, CarSpec> = {
  emc: { letters: "45EMC", ...CAB },
  em: { letters: "45EM", ...CAB },
  ep: {
    letters: "45EP", middle: 9.915, windows: [[-3.94, true], [-1.955, false], [1.955, false], [3.94, false], [7.815, true]], oval: 1.59,
    louvres: [], emblem: [11.98, 7.83], shows: [[[12.9, "lamp"]], [[6.95, "lamp"]]], coolers: [[3.8, 4.33, 6.67, 6.92], [15.6, 16.3, 19.1, 19.3]], resistors: [], left: EP_CASES, right: EP_CASES,
  },
  et: {
    letters: "45ET", middle: 9.915, windows: [[-7.815, true], [-3.94, false], [-1.955, false], [1.955, false], [3.94, true]], oval: 18.24,
    louvres: [], emblem: [11.98, 7.98], shows: [[[12.95, "led"], [11.85, "lamp"], [7.05, "led"]], [[6.98, "led"], [7.96, "lamp"], [12.85, "led"]]], coolers: [[0.05, 0.47, 3.08, 3.28], [15.75, 16.4, 18.8, 19.0]], resistors: [], left: ET_CASES, right: ET_CASES,
  },
};
/** The saloon windows' sill, head and width; the doorway's sill and head. */
export const PANE_Y: Pt = [2.15, 2.86];
export const PANE_W = 1.2;
export const DOOR_Y: Pt = [1.25, 3.13];
/** The belt's edges: blue, white, blue; the blue band under the gutter. */
export const BELT = [1.94, 1.99, 2.05, 2.14] as const;
export const TOP_BAND: Pt = [3.305, 3.385];
const OVAL = { half: 0.33, y: [2.405, 2.875] } as const;
export const doorsOf = (car: Emu500Car): Pt[] => DOORS.map((c): Pt => [CARS[car].middle + c - DOOR_HALF, CARS[car].middle + c + DOOR_HALF]);
export const windowsOf = (car: Emu500Car): Pt[] => CARS[car].windows.map((w): Pt => [CARS[car].middle + w[0] - PANE_W / 2, CARS[car].middle + w[0] + PANE_W / 2]);

// ---------------------------------------------------------------------------
// paint on the sides

/** Loose triangles read from the left, [u, v] from (d, y): on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => { const yy = y + v; return [X(d - s * e * u), yy, s * (edge(yy) + proud)]; }), [0, 0.05, s]);
}
function letters(text: string, h: number, w: number, gap: number, stroke: number): Pt[] {
  const half = strokeWidth(text, w, gap) / 2;
  return strokeText(text, -half, 0, h, w, gap, false, stroke).map(([u, v]): Pt => [u, v]);
}
/** Lines of width t through points, as loose triangles. */
function lines(paths: ReadonlyArray<ReadonlyArray<Pt>>, t: number): Pt[] {
  const out: Pt[] = [];
  for (const line of paths) for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k]!, b = line[k + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * (t / 2), ny = ((b[0] - a[0]) / l) * (t / 2);
    out.push([a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [a[0] + nx, a[1] + ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]);
  }
  return out;
}
/** A thin frame's four strips. */
function frame(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, w: number, proud: number): void {
  for (const r of [rect(d0, d0 + w, y0, y1), rect(d1 - w, d1, y0, y1), rect(d0 + w, d1 - w, y0, y0 + w), rect(d0 + w, d1 - w, y1 - w, y1)]) paint(m, X, s, mat, r, proud);
}

/** The railway's round emblem: a rail's section in a ring parted over its bar. */
function emblem(): Pt[] {
  const arc = (a0: number, a1: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = a0 + ((a1 - a0) * i) / n; return [0.17 * Math.cos(t), 0.17 * Math.sin(t)]; });
  const ring = lines([arc(0.17, Math.PI / 2 - 0.1, 5), arc(Math.PI / 2 + 0.1, Math.PI - 0.17, 5), arc(Math.PI + 0.06, 2 * Math.PI - 0.06, 10)], 0.034);
  const bars = lines([[[-0.17, 0.042], [0.17, 0.042]], [[-0.17, -0.01], [0.17, -0.01]], [[0, 0.1], [0, -0.09]]], 0.026);
  return [...ring, ...bars, [-0.055, 0.142], [-0.045, 0.1], [0.045, 0.1], [-0.055, 0.142], [0.045, 0.1], [0.055, 0.142], [-0.1, -0.118], [0.1, -0.118], [0.03, -0.085], [-0.1, -0.118], [0.03, -0.085], [-0.03, -0.085]];
}

/** A two-leaf sliding door: its frame with the rounded head, the leaves in the belt's colours, the boxed sill under it. */
function saloonDoor(m: MeshBuilder, X: At, s: number, d: Pt): void {
  const w = 0.055, W = BODY.W, mid = (d[0] + d[1]) / 2;
  const x0 = Math.min(X(d[0]), X(d[1])), x1 = Math.max(X(d[0]), X(d[1]));
  m.scope("door frame", () => {
    for (const [a, b] of [[d[0] - w, d[0]], [d[1], d[1] + w]] as readonly Pt[]) paint(m, X, s, "frame", rect(a, b, 1.222, DOOR_Y[1]), 0.016, true);
    // the head, its corners rounded, hanging over the leaves
    paint(m, X, s, "frame", [[d[0] - w, DOOR_Y[1]], [d[1] + w, DOOR_Y[1]], [d[1] + w, 3.16], [d[1] + w - 0.03, 3.19], [d[0] - w + 0.03, 3.19], [d[0] - w, 3.16]], 0.024, true);
    for (const [a, k] of [[d[0], 1], [d[1], -1]] as readonly Pt[]) paint(m, X, s, "frame", k > 0 ? [[a, 3.06], [a + 0.07, DOOR_Y[1]], [a, DOOR_Y[1]]] : [[a, 3.06], [a, DOOR_Y[1]], [a - 0.07, DOOR_Y[1]]], 0.012);
  });
  m.scope("sill", () => {
    const z = side(s, W - 0.03, W + 0.058), a = x0 - 0.1, b = x1 + 0.1;
    block(m, "tread", a, b, 1.222, 1.25, z[0], z[1]);
    // the box under it leans in to the hem, two dark mouths in its face
    m.sweep("sill", "x", (s > 0 ? [[W - 0.05, 0.975], [W + 0.012, 0.975], [W + 0.05, 1.222], [W - 0.05, 1.222]] : [[-W + 0.05, 1.222], [-W - 0.05, 1.222], [-W - 0.012, 0.975], [-W + 0.05, 0.975]]) as Ring, a, (s > 0 ? [[W - 0.05, 0.975], [W + 0.012, 0.975], [W + 0.05, 1.222], [W - 0.05, 1.222]] : [[-W + 0.05, 1.222], [-W - 0.05, 1.222], [-W - 0.012, 0.975], [-W + 0.05, 0.975]]) as Ring, b);
    const c = (a + b) / 2, at = (y: number): number => s * (W + 0.012 + ((y - 0.975) / 0.247) * 0.038 + 0.004);
    for (const q of [-0.27, 0.27]) m.facets("mouth", [[c + q - 0.125, 1.02, at(1.02)], [c + q + 0.125, 1.02, at(1.02)], [c + q + 0.125, 1.16, at(1.16)], [c + q - 0.125, 1.02, at(1.02)], [c + q + 0.125, 1.16, at(1.16)], [c + q - 0.125, 1.16, at(1.16)]], [0, -0.15, s]);
    // the hem's plates either side of it reach lower
    for (const [u, v, k] of [[a - 0.36, a - 0.004, -1], [b + 0.004, b + 0.36, 1]] as ReadonlyArray<readonly [number, number, number]>) {
      const zz = s * (W + 0.004), o: Vec3[] = k < 0 ? [[u, 1.02, zz], [u, 1.09, zz], [v, 1.09, zz], [v, 0.955, zz], [u + 0.1, 0.955, zz]] : [[v, 1.02, zz], [v, 1.09, zz], [u, 1.09, zz], [u, 0.955, zz], [v - 0.1, 0.955, zz]];
      m.slab("steel500", o, [0, 0, -s * 0.03]);
    }
  });
  openable(m, (mm, o) => {
    for (const leaf of doorLeaves(x0 + 0.002, x1 - 0.002, s, { kind: "pocket", leaves: 2 })) {
      // the leaves meet: the kit's gap between them would show the far wall through the car
      const first = leaf.x0 < X(mid) - 0.1, a = leaf.x0 - (first ? 0 : LEAF_GAP / 2), b = leaf.x1 + (first ? LEAF_GAP / 2 : 0), zf = W + 0.001;
      mm.moved(leaf.move(o, s * W), () => {
        const on = (mat: string, poly: readonly Pt[], out: number): void => {
          const pts: Vec3[] = [], at = (p: Pt): Vec3 => [p[0], p[1], s * (Math.min(zf, edge(p[1]) + 0.001) + out)];
          for (let k = 1; k + 1 < poly.length; k++) pts.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
          mm.facets(mat, pts, [0, 0, s]);
        };
        mm.scope("leaf", () => {
          mm.slab("leafSteel", [[a, DOOR_Y[0] + 0.004, s * zf], [b, DOOR_Y[0] + 0.004, s * zf], [b, DOOR_Y[1] - 0.002, s * edge(DOOR_Y[1])], [a, DOOR_Y[1] - 0.002, s * edge(DOOR_Y[1])]], [0, 0, -s * 0.012]);
          on("blue", rect(a, b, BELT[0], BELT[1]), 0.003); on("white", rect(a, b, BELT[1], BELT[2]), 0.003); on("blue", rect(a, b, BELT[2], BELT[3]), 0.003);
          on("noticeYellow", rect(a + 0.01, b - 0.01, 2.985, 3.065), 0.003);
          for (const u of [0.1, 0.17, 0.24, 0.31, 0.38]) on("ink", rect(a + u, a + u + 0.035, 3.01, 3.04), 0.006);
          const h = first ? b - 0.075 : a + 0.045;
          for (const y of [1.44, 1.93]) on("mouth", rounded(h, h + 0.03, y - 0.05, y + 0.05, 0.014, 2), 0.006);
          on("seam", rect(first ? b - 0.012 : a, first ? b : a + 0.012, DOOR_Y[0] + 0.004, 2.98), 0.005);
        });
        mm.scope("glass", () => {
          const c = (a + b) / 2;
          on("gasket", rounded(c - 0.165, c + 0.165, 2.15, 2.905, 0.15, 4), 0.006);
          on("glass", rounded(c - 0.142, c + 0.142, 2.173, 2.882, 0.13, 4), 0.01);
        });
      });
    }
  });
}

/** The parts of [a, b] clear of the holes. */
function clear(a: number, b: number, holes: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  let from = a;
  for (const h of [...holes].sort((p, q) => p[0] - q[0])) { if (h[0] > from + 0.02 && h[0] < b) out.push([from, h[0]]); from = Math.max(from, h[1]); }
  if (b > from + 0.02) out.push([from, b]);
  return out;
}

/** The blue of the cab back along the side, its edge from the top down, [d, y]. */
const FIELD_EDGE: readonly Pt[] = [[1.82, 3.31], [1.58, 3.21], [1.42, 2.97], [1.29, 2.7], [0.99, 2.14], [0.94, 2.03], [0.83, 1.93], [0.83, 1.84], [0.65, 1.51], [0.4, 1.05], [0.395, 1.024]];
const fieldAt = (y: number): number => { for (let i = 0; i + 1 < FIELD_EDGE.length; i++) { const a = FIELD_EDGE[i]!, b = FIELD_EDGE[i + 1]!; if (y <= a[1] && y >= b[1]) return b[0] + ((a[0] - b[0]) * (y - b[1])) / (a[1] - b[1]); } return 0; };
/** The crew door on a motor car's left side. */
const CREW: Pt = [1.37, 1.87];

/** Everything painted on one side of a car, `end` the body's inner end. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, car: Emu500Car, end: number): void {
  const c = CARS[car], left = s * e < 0, cab = isCab(car), k = left ? 0 : 1;
  const doors = doorsOf(car).map((d): Pt => [d[0] - 0.1, d[1] + 0.1]), crew: Pt[] = cab && left ? [[CREW[0] - 0.06, CREW[1] + 0.09]] : [];
  const start = cab ? 0.32 : 0.12, grilles = c.louvres.map((d): Pt => [d - 0.02, d + 0.76]);
  m.scope("ribs", () => {
    const rib = (y: number, h: number, a: number, holes: readonly Pt[], mat: string, blueTo: number): void => {
      for (const r of clear(a, end - 0.12, holes)) {
        if (r[0] < blueTo) { paint(m, X, s, "ribBlue", rect(r[0], Math.min(r[1], blueTo), y, y + h), 0.012); if (r[1] > blueTo) paint(m, X, s, mat, rect(blueTo, r[1], y, y + h), 0.012); }
        else paint(m, X, s, mat, rect(r[0], r[1], y, y + h), 0.012);
      }
    };
    for (const y of [1.28, 1.48, 1.68]) rib(y, 0.02, cab ? (y > 1.5 ? fieldAt(y) + 0.02 : 0.36) : 0.12, [...doors, ...crew, ...grilles], "rib", cab ? fieldAt(y) : 0);
    rib(3.275, 0.014, start, [], "rib", cab ? 1.74 : 0);
    rib(3.16, 0.016, start, doors, "rib", cab ? 1.55 : 0);
    rib(3.05, 0.008, start, [...doors, ...crew], "seamSoft", cab ? 1.47 : 0);
    rib(1.895, 0.008, cab ? 0.95 : 0.12, [...doors, ...crew], "seamSoft", 0);
    rib(1.115, 0.006, cab ? 0.5 : 0.12, [...doors, ...crew], "seamSoft", 0);
  });
  m.scope("gutter", () => {
    const z = side(s, BODY.W * BODY.lean - 0.02, BODY.W * BODY.lean + 0.03), a = cab ? JOIN - 0.03 : 0.012, b = end - 0.012;
    block(m, "frame", Math.min(X(a), X(b)), Math.max(X(a), X(b)), 3.398, 3.425, z[0], z[1]);
  });
  if (cab) m.scope("cab side", () => {
    for (let i = 0; i + 1 < FIELD_EDGE.length; i++) { const a = FIELD_EDGE[i]!, b = FIELD_EDGE[i + 1]!; paint(m, X, s, "blue", [[JOIN - 0.002, b[1]], b, a, [JOIN - 0.002, a[1]]], 0.004); }
    paint(m, X, s, "blue", rect(JOIN - 0.002, 1.82, 3.31, 3.398), 0.004);
    // the front's bands run back over it, the block joining the belt by its step
    const [b0, b1] = WHITE[0]!, [l0, l1] = WHITE[1]!, [t0, t1] = WHITE[2]!;
    paint(m, X, s, "white", rect(JOIN - 0.002, 0.44, t0, t1), 0.008);
    paint(m, X, s, "white", [[JOIN - 0.002, l0], [0.82, l0], [0.845, l1], [JOIN - 0.002, l1]], 0.008);
    paint(m, X, s, "white", rect(JOIN - 0.002, 0.83, b0, b1), 0.008);
    paint(m, X, s, "white", [[0.83, b0], [0.95, BELT[1]], [0.95, BELT[2]], [0.83, b1]], 0.008);
    for (const [y0, y1, d] of [[1.74, 1.8, 0.75], [1.64, 1.69, 0.69], [1.54, 1.6, 0.635]] as ReadonlyArray<readonly [number, number, number]>) paint(m, X, s, "white", [[JOIN, y0], [d - 0.03, y0], [d, y1], [JOIN, y1]], 0.008);
    // the driver's sliding window
    paint(m, X, s, "paneFrame", rounded(0.4, 1.28, 2.28, 2.9, 0.12, 4), 0.012, true);
    paint(m, X, s, "gasket", rounded(0.44, 1.24, 2.32, 2.86, 0.085, 4), 0.016);
    paint(m, X, s, "cabGlass", rounded(0.455, 1.225, 2.335, 2.845, 0.07, 4), 0.02);
    paint(m, X, s, "paneFrame", rect(0.825, 0.855, 2.325, 2.855), 0.024);
    if (left) {
      frame(m, X, s, "seam", CREW[0], CREW[1], 1.12, 3.1, 0.012, 0.008);
      paint(m, X, s, "leafSteel", rect(CREW[0] + 0.03, CREW[1] - 0.03, 1.26, 3.08), 0.008);
      for (const [y0, y1, mat] of [[BELT[0], BELT[1], "blue"], [BELT[1], BELT[2], "white"], [BELT[2], BELT[3], "blue"]] as ReadonlyArray<readonly [number, number, string]>) paint(m, X, s, mat, rect(CREW[0] + 0.03, CREW[1] - 0.03, y0, y1), 0.012);
      paint(m, X, s, "paneFrame", rounded(1.435, 1.725, 2.21, 2.91, 0.135, 4), 0.012);
      paint(m, X, s, "cabGlass", rounded(1.46, 1.7, 2.235, 2.885, 0.115, 4), 0.017);
      block(m, "tread", Math.min(X(1.36), X(1.88)), Math.max(X(1.36), X(1.88)), 1.225, 1.25, ...side(s, BODY.W - 0.01, BODY.W + 0.03));
      paint(m, X, s, "mouth", rounded(1.755, 1.785, 1.7, 1.82, 0.014, 2), 0.013);
      for (const d of [1.32, 1.92]) {
        m.rod("handrail", [X(d), 1.45, s * (BODY.W + 0.045)], [X(d), 2.56, s * (BODY.W + 0.04)], 0.013, 6);
        for (const y of [1.47, 2.54]) block(m, "handrail", X(d) - 0.012, X(d) + 0.012, y - 0.012, y + 0.012, ...side(s, BODY.W - 0.012, BODY.W + 0.045));
      }
    } else frame(m, X, s, "seamSoft", CREW[0] - 0.02, CREW[1] + 0.02, 1.12, 1.9, 0.008, 0.006);
  });
  m.scope("grilles", () => {
    for (const d of c.louvres) {
      paint(m, X, s, "frame", rounded(d, d + 0.72, 1.235, 1.865, 0.03, 2), 0.014, true);
      paint(m, X, s, "slatDark", rect(d + 0.04, d + 0.68, 1.275, 1.825), 0.018);
      for (let i = 0; i < 12; i++) paint(m, X, s, "slat", rect(d + 0.055 + i * 0.052, d + 0.09 + i * 0.052, 1.275, 1.825), 0.022);
    }
  });
  m.scope("saloon windows", () => {
    c.windows.forEach((w) => {
      const u = c.middle + w[0];
      paint(m, X, s, "paneFrame", rounded(u - PANE_W / 2 - 0.028, u + PANE_W / 2 + 0.028, PANE_Y[0] - 0.024, PANE_Y[1] + 0.028, 0.18, 4), 0.003);
      if (w[1]) paint(m, X, s, "paneFrame", rect(u - PANE_W / 2 + 0.03, u + PANE_W / 2 - 0.03, 2.56, 2.615), 0.022);
    });
    if (c.oval !== null) {
      const u = c.oval, [y0, y1] = OVAL.y;
      paint(m, X, s, "gasket", rounded(u - OVAL.half, u + OVAL.half, y0, y1, 0.2, 5), 0.012);
      paint(m, X, s, "paleGlass", rounded(u - OVAL.half + 0.025, u + OVAL.half - 0.025, y0 + 0.025, y1 - 0.025, 0.177, 5), 0.017);
    }
  });
  m.scope("displays", () => {
    for (const [u, kind] of c.shows[k]) {
      paint(m, X, s, "paneFrame", rounded(u - 0.23, u + 0.23, 3.1, 3.262, 0.06, 3), 0.016);
      paint(m, X, s, kind === "led" ? "gasket" : "lampPale", rounded(u - 0.205, u + 0.205, 3.122, 3.24, 0.045, 3), 0.02);
      if (kind === "led") for (const v of [-0.13, -0.05, 0.03, 0.11]) paint(m, X, s, "ledAmber", rect(u + v - 0.025, u + v + 0.025, 3.155, 3.21), 0.024);
    }
    // the door camera under the band
    const q = c.middle + (left ? -1.95 : 1.55);
    paint(m, X, s, "gasket", rect(q - 0.03, q + 0.03, 3.2, 3.35), 0.016);
  });
  m.scope("marks", () => {
    const u = c.emblem[k];
    read(m, X, e, s, "blueInk", emblem(), u, 1.69, 0.016);
    read(m, X, e, s, "blueInk", letters(c.letters, 0.058, 0.046, 0.016, 0.012).map((p): Pt => [p[0] - 0.13, p[1]]), u, 1.355);
    // the plates of figures low at the car's end
    const v = cab ? 1.05 : 0.62, w = left ? 1 : -1;
    for (const [du, y, len] of [[0, 1.235, 0.26], [0.03, 1.18, 0.36], [-0.02, 1.13, 0.2]] as ReadonlyArray<readonly [number, number, number]>) paint(m, X, s, "blueInk", rect(v + w * du - len / 2, v + w * du + len / 2, y - 0.012, y + 0.012), 0.005);
    // the emergency door release
    const r = c.middle - 4.9;
    paint(m, X, s, "white", rounded(r - 0.05, r + 0.05, 1.36, 1.46, 0.012, 2), 0.006); paint(m, X, s, "numberRed", rounded(r - 0.032, r + 0.032, 1.378, 1.442, 0.03, 3), 0.01);
    if (car === "et") paint(m, X, s, "plateWhite", rect(c.middle + (left ? -1.1 : 0.78), c.middle + (left ? -0.78 : 1.1), 2.55, 2.96), 0.006);
  });
}

// ---------------------------------------------------------------------------
// the end walls between the cars

function endWall(m: MeshBuilder, X: At, at: number, f: number): void {
  const n = Math.sign(X(at) - X(at + f));
  const flat = (mat: string, q: readonly Pt[], out: number): void => { const pts: Vec3[] = []; for (let k = 1; k + 1 < q.length; k++) for (const p of [q[0]!, q[k]!, q[k + 1]!]) pts.push([X(at) + n * out, p[1], p[0]]); m.facets(mat, pts, [n, 0, 0]); };
  const box = (mat: string, out0: number, out1: number, y0: number, y1: number, z0: number, z1: number): void => { const a = X(at) + n * out0, b = X(at) + n * out1; block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, Math.min(z0, z1), Math.max(z0, z1)); };
  m.scope("end wall", () => {
    // the gangway's door in its opening
    flat("leafSteel", rect(-0.42, 0.42, 1.16, 3.0), 0.004);
    flat("gasket", rounded(-0.23, 0.23, 2.1, 2.8, 0.1), 0.008); flat("glass", rounded(-0.2, 0.2, 2.13, 2.77, 0.08), 0.012);
    for (const s of [1, -1]) {
      const q = (z0: number, z1: number, y0: number, y1: number): Pt[] => rect(Math.min(s * z0, s * z1), Math.max(s * z0, s * z1), y0, y1);
      flat("steel500", [[0.72, 1.03], [1.414, 1.03], [1.422, 1.4], [1.405, 3.385], [0.72, 3.385]].map((p): Pt => [s * p[0]!, p[1]!]), 0.003);
      flat("blue", q(0.72, 1.41, BELT[0], BELT[1]), 0.007); flat("white", q(0.72, 1.41, BELT[1], BELT[2]), 0.007); flat("blue", q(0.72, 1.41, BELT[2], BELT[3]), 0.007);
      for (const z of [0.86, 1.02, 1.18]) flat("rib", q(z, z + 0.018, 1.06, 3.36), 0.011);
      flat("notice", q(1.04, 1.14, 2.98, 3.24), 0.015);
      for (const y of [1.18, 1.66, 2.2, 2.68]) box("handrail", 0, 0.06, y - 0.01, y + 0.01, s * 1.22, s * 1.36);
      // the red bars across the gap, each car's half of them
      for (const y of [1.42, 1.93, 2.43]) { box("frame", 0, 0.05, y - 0.05, y + 0.05, s * 1.35, s * 1.4); m.rod("barRed", [X(at) + n * 0.05, y, s * 1.375], [X(at) + n * 0.243, y - 0.012, s * 1.375], 0.022, 5); }
      // the jumper cables hanging from the head stock
      const pts: readonly Pt[] = [[0.02, 0.98], [0.1, 0.72], [0.17, 0.5], [0.24, 0.42]];
      for (const z of [0.82, 1.0]) for (let k = 0; k + 1 < pts.length; k++) m.rod("hose", [X(at) + n * pts[k]![0], pts[k]![1], s * z], [X(at) + n * pts[k + 1]![0], pts[k + 1]![1], s * z], 0.035, 5);
    }
  });
}

// ---------------------------------------------------------------------------
// roof

/** An air conditioner over [d0, d1]: a hipped case, the dark grille on its sides toward the front, its lids behind. */
function cooler(m: MeshBuilder, X: At, d: CarSpec["coolers"][number]): void {
  const Y0 = 3.5, Y1 = 3.65, Y2 = 3.964, W0 = 1.08, W1 = 0.73, a = d[1], b = d[2], end = d[3];
  const plan = (p: number, q: number, w: number): Ring => { const x0 = Math.min(X(p), X(q)), x1 = Math.max(X(p), X(q)); return [[x0, w], [x1, w], [x1, -w], [x0, -w]]; };
  m.scope("air conditioner", () => {
    m.prism("cooler", plan(d[0], end, W0), Y0, Y1, false);
    m.loft("cooler", plan(d[0], end, W0), Y1, plan(a, b, W1), Y2, false);
    m.cap("coolerLid", plan(a, b, W1), Y2, true);
    // a point on the sloping side: u from the front's foot to the rear's, v up it
    const n: Pt = [W0 - W1, Y2 - Y1], l = Math.hypot(n[0], n[1]);
    for (const s of [1, -1]) {
      const on = (mat: string, u0: number, u1: number, v0: number, v1: number, out: number): void => {
        const at = (u: number, v: number): Vec3 => [X(u), Y1 + (Y2 - Y1) * v + (n[0] / l) * out, s * (W0 + (W1 - W0) * v + (n[1] / l) * out)];
        const p = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v0), at(u1, v1), at(u0, v1)];
        m.facets(mat, p, [0, n[0], s * n[1]]);
      };
      const g = a + (b - a) * 0.55;
      on("coolerPanel", a - 0.03, b - 0.01, 0.05, 0.98, 0.012);
      on("coolerDark", a + 0.05, g, 0.13, 0.91, 0.02);
      for (let i = 1; i < 9; i++) { const u = a + 0.04 + ((g - a - 0.04) * i) / 9; on("coolerPanel", u - 0.012, u + 0.012, 0.13, 0.91, 0.025); }
      for (const v of [0.4, 0.63]) on("coolerPanel", a + 0.04, g, v - 0.02, v + 0.02, 0.029);
      on("coolerLid", g + 0.15, b - 0.42, 0.25, 0.75, 0.018);
      on("coolerDark", b - 0.32, b - 0.14, 0.35, 0.65, 0.02);
      const rail = side(s, W0 + 0.02, W0 + 0.06);
      block(m, "cooler", Math.min(X(a - 0.1), X(b)), Math.max(X(a - 0.1), X(b)), 3.6, 3.64, rail[0], rail[1]);
    }
  });
}
/** A braking resistor on its legs: slotted sides, meshed ends. */
function resistor(m: MeshBuilder, X: At, d: Pt): void {
  const x0 = Math.min(X(d[0]), X(d[1])), x1 = Math.max(X(d[0]), X(d[1])), w = 0.82, y0 = 3.71, y1 = 3.945;
  m.scope("resistor", () => {
    for (const x of [x0 + 0.12, (x0 + x1) / 2, x1 - 0.12]) for (const z of [-0.62, 0.62]) block(m, "roofDark", x - 0.03, x + 0.03, 3.54, y0 + 0.01, z - 0.03, z + 0.03);
    block(m, "cooler", x0, x1, y0, y1 - 0.02, -w, w);
    block(m, "coolerLid", x0 - 0.015, x1 + 0.015, y1 - 0.02, y1, -w - 0.015, w + 0.015);
    for (const s of [1, -1]) for (const [a, b] of [[x0 + 0.07, (x0 + x1) / 2 - 0.05], [(x0 + x1) / 2 + 0.05, x1 - 0.07]] as readonly Pt[]) for (let k = 0; k < 4; k++) {
      const y = y0 + 0.035 + k * 0.045, z = s * (w + 0.004);
      m.facets("coolerDark", [[a, y, z], [b, y, z], [b, y + 0.022, z], [a, y, z], [b, y + 0.022, z], [a, y + 0.022, z]], [0, 0, s]);
    }
    for (const [x, n] of [[x0, -1], [x1, 1]] as readonly Pt[]) { const q = x + n * 0.004; m.facets("coolerDark", [[q, y0 + 0.03, -w + 0.06], [q, y0 + 0.03, w - 0.06], [q, y1 - 0.045, w - 0.06], [q, y0 + 0.03, -w + 0.06], [q, y1 - 0.045, w - 0.06], [q, y1 - 0.045, -w + 0.06]], [n, 0, 0]); }
  });
}
/** An insulator: its sheds on a core. */
function stack(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, n: number, mat: string): void {
  const h = (y1 - y0) / n;
  m.prism(mat, ngon(8, r * 0.55, 0, x, z), y0, y1 - 0.02, false);
  for (let k = 0; k < n; k++) { const y = y0 + h * (k + 0.35), a = ngon(10, r, 0, x, z), b = ngon(10, r * 0.6, 0, x, z); m.cap(mat, a, y, false); m.loft(mat, a, y, b, y + h * 0.4); }
  m.cap("frameSteel", ngon(8, r * 0.6, 0, x, z), y1 - 0.02, false);
  m.prism("frameSteel", ngon(8, r * 0.6, 0, x, z), y1 - 0.02, y1);
}
/** The pantograph's centre behind the EP's leading end wall, its knee toward that end; its frame's height. */
export const PANTO = 2.75;
export const PANTO_SEAT = 3.6;
const FRAME_Y = 3.84;
export function drawPantograph(m: MeshBuilder, x: number, _roofY: number, raised: boolean): void {
  m.scope("insulators", () => { for (const [dx, z] of [[0.55, -0.45], [0.55, 0.45], [-0.55, -0.45], [-0.55, 0.45]] as readonly Pt[]) stack(m, x + dx, z, 3.575, FRAME_Y + 0.002, 0.115, 4, "insulatorPale"); });
  m.scope("springs", () => {
    // the raising springs' red insulator beside the arm and the pale bellows before the hinge
    for (let k = 0; k < 6; k++) { const c = ngon(10, 0.075, 0, 0.2, FRAME_Y + 0.09); m.sweep("insulatorRed", "x", c, x - 0.42 + k * 0.07, c, x - 0.385 + k * 0.07); }
    m.rod("pantograph", [x - 0.5, FRAME_Y + 0.09, 0.2], [x + 0.12, FRAME_Y + 0.09, 0.2], 0.03, 8);
  });
  singleArm(m, { xc: x, roofY: PANTO_SEAT, baseY: FRAME_Y, h: -1, raised, ownInsulators: true });
}
/** The high-voltage gear between the pantograph and the car's leading end: the breaker, the meshed box, the insulators at the corner. */
function highVoltage(m: MeshBuilder, X: At): void {
  m.scope("high-voltage gear", () => {
    const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
    box("cooler", 0.5, 1.05, 3.8, 4.13, 0.05, 0.75);
    for (const d of [0.56, 0.99]) for (const z of [0.12, 0.68]) stack(m, X(d), z, 3.57, 3.802, 0.06, 3, "insulatorBrown");
    const f = X(0.496), n = Math.sign(X(0) - X(1));
    m.facets("coolerDark", [[f, 3.85, 0.1], [f, 3.85, 0.7], [f, 4.08, 0.7], [f, 3.85, 0.1], [f, 4.08, 0.7], [f, 4.08, 0.1]], [n, 0, 0]);
    // the vacuum breaker lying across, its pale housing
    m.sweep("insulatorPale", "x", ngon(8, 0.1, Math.PI / 8, 0.55, 3.78), Math.min(X(1.4), X(1.85)), ngon(8, 0.1, Math.PI / 8, 0.55, 3.78), Math.max(X(1.4), X(1.85)));
    box("roofDark", 1.45, 1.8, 3.56, 3.7, 0.45, 0.65);
    stack(m, X(0.25), -0.56, 3.53, 4.18, 0.14, 6, "insulatorBrown");
    stack(m, X(0.75), -0.6, 3.54, 4.0, 0.115, 6, "insulatorBrown");
    stack(m, X(1.25), -0.45, 3.57, 3.98, 0.14, 5, "insulatorPale");
    const run = (mat: string, r: number, pts: ReadonlyArray<Vec3>): void => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, [X(pts[k]![0]), pts[k]![1], pts[k]![2]], [X(pts[k + 1]![0]), pts[k + 1]![1], pts[k + 1]![2]], r, 6); };
    run("frameSteel", 0.016, [[0.25, 4.18, -0.56], [0.5, 4.14, -0.58], [0.75, 4.0, -0.6], [0.95, 3.85, -0.6], [1.25, 3.98, -0.45]]);
    run("frameSteel", 0.018, [[1.25, 3.98, -0.45], [1.4, 4.12, -0.45], [1.7, 3.95, -0.45], [2.15, 3.93, -0.45]]);
    run("frameSteel", 0.045, [[1.05, 3.72, 0.4], [1.2, 3.8, 0.45], [1.32, 3.72, 0.5], [1.42, 3.76, 0.54]]);
  });
}
function roof(m: MeshBuilder, X: At, car: Emu500Car, end: number): void {
  const c = CARS[car], cab = isCab(car);
  for (const d of c.coolers) cooler(m, X, d);
  for (const d of c.resistors) resistor(m, X, d);
  if (car === "ep") highVoltage(m, X);
  m.scope("vents", () => {
    const vents: readonly number[] = cab ? [5.0, 5.55, 13.4] : car === "et" ? [5.2, 9.9, 14.2] : [8.6, 13.6];
    for (const d of vents) { m.prism("roofDark", ngon(10, 0.09, 0, X(d), 0.3), 3.58, 3.68, false); m.cap("roofGrey", ngon(10, 0.14, 0, X(d), 0.3), 3.68, false); m.loft("roofGrey", ngon(10, 0.14, 0, X(d), 0.3), 3.68, ngon(10, 0.09, 0, X(d), 0.3), 3.72); }
    if (cab) for (const z of [-0.35, 0.35]) m.rod("roofDark", [X(7.86), 3.66, z], [X(10.73), 3.66, z], 0.03, 6);
  });
  m.scope("grab rails", () => {
    for (const s of [1, -1]) for (const d of cab ? [4.4, 14.6] : [9.6, 14.6]) if (d < end) { m.rod("handrail", [X(d - 0.16), 3.6, s * 1.2], [X(d + 0.16), 3.6, s * 1.2], 0.012, 5); for (const k of [-0.15, 0.15]) block(m, "handrail", X(d + k) - 0.012, X(d + k) + 0.012, 3.5, 3.605, ...side(s, 1.188, 1.212)); }
  });
}

// ---------------------------------------------------------------------------
// under the floor

const HEM = BODY.B - 0.004;
const HW = 1.24;
function equipment(m: MeshBuilder, X: At, s: number, c: Case): void {
  const [d0, d1, foot, kind] = c, x0 = Math.min(X(d0), X(d1)), x1 = Math.max(X(d0), X(d1));
  const face = (mat: string, u0: number, u1: number, v0: number, v1: number, out: number): void => { const z = s * (HW + out); m.facets(mat, [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v0, z], [u1, v1, z], [u0, v1, z]], [0, 0, s]); };
  if (kind === "tank") {
    const x = (x0 + x1) / 2, r = (x1 - x0) / 2, y = foot + 0.02;
    extrude(m, "case", "z", ngon(12, r, 0, x, y), side(s, 0.6, HW - 0.08));
    extrude(m, "caseShade", "z", ngon(12, r * 0.7, 0, x, y), side(s, HW - 0.08, HW - 0.05));
    for (const dx of [-r * 0.6, r * 0.6]) block(m, "under", x + dx - 0.02, x + dx + 0.02, y, HEM, ...side(s, 0.75, HW - 0.12));
    return;
  }
  if (kind === "drum") {
    const big = ngon(12, 0.19, 0, s * 0.98, foot), end = ngon(12, 0.13, 0, s * 0.98, foot);
    m.sweep("case", "x", big, x0 + 0.06, big, x1 - 0.06, false); m.sweep("case", "x", end, x0, big, x0 + 0.06); m.sweep("case", "x", big, x1 - 0.06, end, x1);
    for (const x of [x0 + 0.25, x1 - 0.25]) block(m, "caseShade", x - 0.03, x + 0.03, foot + 0.12, HEM, ...side(s, 0.93, 1.03));
    return;
  }
  block(m, kind === "plain" ? "caseBrown" : "case", x0, x1, foot, HEM - 0.04, ...side(s, 0.36, HW));
  block(m, "under", x0 + 0.08, x1 - 0.08, HEM - 0.045, HEM, ...side(s, 0.5, HW - 0.1));
  const w = x1 - x0, top = HEM - 0.06;
  // strap hinges over it, a handle at each side, the plate between them
  const fittings = (y: number): void => {
    for (const u of [x0 + w * 0.2, x1 - w * 0.2]) { block(m, "caseLid", u - 0.018, u + 0.018, top - 0.16, top, ...side(s, HW - 0.01, HW + 0.014)); block(m, "caseLid", u - 0.022, u + 0.022, y - 0.07, y + 0.07, ...side(s, HW - 0.01, HW + 0.034)); }
    face("brass", (x0 + x1) / 2 - Math.min(0.12, w * 0.15), (x0 + x1) / 2 + Math.min(0.12, w * 0.15), y - 0.03, y + 0.03, 0.006);
  };
  if (kind === "plain") {
    for (const u of [0.02, 0.5, 0.98]) block(m, "caseBrown", x0 + (w - 0.05) * u, x0 + (w - 0.05) * u + 0.05, foot + 0.02, top, ...side(s, HW - 0.01, HW + 0.03));
    return;
  }
  if (kind === "mesh") {
    // a caged converter: dark mesh in a frame with its plate in the middle
    block(m, "case", x0 + 0.03, x1 - 0.03, foot + 0.04, top - 0.03, ...side(s, HW - 0.01, HW + 0.05));
    const n = 3, p = (w - 0.12) / n, h = (top - 0.03 - foot - 0.1) / 3;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) if (!(i === 1 && k === 1)) face("mesh", x0 + 0.075 + i * p, x0 + 0.045 + (i + 1) * p, foot + 0.075 + k * h, foot + 0.05 + (k + 1) * h, 0.054);
    face("brass", x0 + 0.1 + p, x0 + 0.02 + 2 * p, foot + 0.075 + h, foot + 0.05 + 2 * h, 0.054);
    return;
  }
  if (kind === "louvre") for (const v of [0.12, 0.2, 0.28, 0.62, 0.7, 0.78]) for (const q of [0.1, 0.4, 0.7]) face("caseShade", x0 + w * q, x0 + w * (q + 0.2), foot + (top - foot) * v, foot + (top - foot) * v + 0.02, 0.004);
  else for (const u of [x0 + 0.02, x1 - 0.03]) face("caseShade", u, u + 0.01, foot + 0.03, top, 0.004);
  fittings((foot + top) / 2);
}
function underfloor(m: MeshBuilder, X: At, car: Emu500Car, end: number, trucks: readonly number[], e: number): void {
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const a = trucks[0]! + 2.05, b = trucks[1]! - 2.05, cab = isCab(car);
  bar("under", a, b, 0.62, HEM, -0.34, 0.34);
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "right" : "left", () => {
      for (const c of s * e < 0 ? CARS[car].left : CARS[car].right) equipment(m, X, s, c);
      bar("under", a, b, 0.93, HEM + 0.001, s * 1.28, s * 1.33);
      m.rod("frameSteel", [X(a), 0.88, s * 1.3], [X(b), 0.88, s * 1.3], 0.016, 6);
      // the ladders on the bogies' outer ends, the crew's own under its door
      for (const d of [trucks[0]! + 0.92, trucks[1]! - 0.92]) {
        for (const u of [-0.12, 0.12]) bar("handrail", d + u - 0.012, d + u + 0.012, 0.52, HEM, s * 1.31, s * 1.335);
        for (const y of [0.52, 0.74]) bar("handrail", d - 0.12, d + 0.12, y, y + 0.022, s * 1.3, s * 1.35);
      }
      if (cab && s * e < 0) {
        for (const u of [1.48, 1.9]) bar("handrail", u, u + 0.022, 0.54, HEM, s * 1.36, s * 1.385);
        for (const y of [0.54, 0.76]) bar("tread", 1.48, 1.922, y, y + 0.022, s * 1.34, s * 1.4);
      }
    });
  }
  // the inner ends: head stock and the hanging hoses
  for (const d of cab ? [end - 0.3] : [0.3, end - 0.3]) {
    bar("under", d - 0.12, d + 0.12, 0.7, HEM + 0.002, -1.12, 1.12);
    for (const s of [1, -1]) { m.rod("hose", [X(d), 0.72, s * 0.5], [X(d), 0.42, s * 0.44], 0.024, 6); m.rod("hose", [X(d), 0.42, s * 0.44], [X(d), 0.34, s * 0.25], 0.024, 6); }
  }
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end, `from` where that lies behind the front, `length` the body's from there. */
export function carFittings(m: MeshBuilder, XB: At, car: Emu500Car, set: string, from: number, length: number, trucks: readonly number[]): void {
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1)), cab = isCab(car), end = from + length;
  m.scope("side paint", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => {
      sidePaint(m, X, e, s, car, end);
      m.scope("number", () => read(m, X, e, s, "blueInk", letters(set, 0.1, 0.062, 0.022, 0.016).map((p): Pt => [p[0] + 0.155, p[1]]), CARS[car].emblem[s * e < 0 ? 0 : 1], 1.345));
    });
  });
  if (cab) drawFrontNumber(m, X, `${CARS[car].letters.slice(2)} ${set}`);
  m.scope("ends", () => { if (!cab) endWall(m, X, 0, 1); endWall(m, X, end, -1); });
  m.scope("roof", () => roof(m, X, car, end));
  m.scope("underfloor", () => underfloor(m, X, car, end, trucks.map((d) => d + from), e));
}
/** The kit's `drawDoor`: the car's own two-leaf door. */
export const drawDoor = (m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number): boolean => { saloonDoor(m, X, s, [d0, d1]); return true; };

// ---------------------------------------------------------------------------
// the bogie: a frame dropped between its raised ends, the axle boxes on trailing arms under their coil
// housings, air springs on the dropped middle

export const BOGIE = { half: 1.3, r: 0.43 } as const;
const TOP: readonly Pt[] = [[0, 0.62], [0.6, 0.62], [0.92, 0.87], [1.52, 0.87], [1.62, 0.8]];
const LOW: readonly Pt[] = [[0, 0.4], [0.66, 0.4], [1.02, 0.7], [1.52, 0.7], [1.62, 0.72]];
export function drawBogie(m: MeshBuilder, xc: number): void {
  // 22 sides put a flat, not a corner, on the rail
  const N = 22, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("frameSteel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.82, 0, x, ay), side(s, 0.8, 0.818));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.88, 1.06);
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((q): [number, number] => [xc + e * q[0], q[1]]);
        if (e > 0) plate(m, "bogieFrame", at(TOP), at(LOW), z[0], z[1]); else plate(m, "bogieFrame", at(TOP).reverse(), at(LOW).reverse(), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          // the trailing arm to its pivot by the frame's step, the round cover on the box
          const arm: Ring = [[x - e * 0.72, 0.36], [x - e * 0.16, 0.3], [x + e * 0.16, 0.3], [x + e * 0.2, 0.44], [x + e * 0.16, 0.56], [x - e * 0.16, 0.56], [x - e * 0.72, 0.48]];
          extrude(m, "bogieFrame", "z", e > 0 ? arm : arm.map((_, i): [number, number] => arm[arm.length - 1 - i]!), side(s, 0.9, 1.07));
          extrude(m, "bogieLight", "z", ngon(10, 0.135, 0, x, ay), side(s, 1.07, 1.11));
          extrude(m, "bogieFrame", "z", ngon(6, 0.05, 0, x, ay), side(s, 1.11, 1.13));
          extrude(m, "bogieFrame", "z", ngon(8, 0.075, 0, x - e * 0.68, 0.42), side(s, 1.07, 1.1));
        });
        // the primary springs between box and frame
        for (const k of [-0.1, 0.1]) m.prism("rubberSpring", ngon(6, 0.075, 0, x + k, s * 0.98), 0.555, 0.705, false);
        for (const k of [-1, 0, 1]) block(m, "bogieLight", x + k * 0.13 - 0.045, x + k * 0.13 + 0.045, 0.73, 0.83, ...side(s, 1.05, 1.08));
        // the upright damper at the frame's end
        m.rod("bogieLight", [xc + e * 1.6, 0.4, s * 1.12], [xc + e * 1.6, 0.78, s * 1.12], 0.03, 6);
        // brake units before the wheels' treads
        block(m, "caseShade", xc + e * (half - 0.62) - 0.07, xc + e * (half - 0.62) + 0.07, 0.34, 0.6, ...side(s, 0.42, 0.8));
      }
      // the plate on the frame's middle, the lifting stop under it
      block(m, "bogieLight", xc - 0.34, xc + 0.34, 0.47, 0.56, ...side(s, 1.05, 1.075));
      block(m, "bogieFrame", xc - 0.08, xc + 0.08, 0.28, 0.41, ...side(s, 0.95, 1.05));
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 0.96);
        m.cap("rubberSpring", at(0.3), 0.615, false);
        m.loft("rubberSpring", at(0.3), 0.615, at(0.38), 0.7, false);
        m.loft("rubberSpring", at(0.38), 0.7, at(0.38), 0.8, false);
        m.loft("rubberSpring", at(0.38), 0.8, at(0.3), 0.9, false);
        m.cap("under", at(0.34), 0.9, false);
        m.prism("under", at(0.34), 0.9, HEM);
      });
    }
    for (const x of [-0.32, 0.32]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.42, 0.57, -0.9, 0.9);
  });
}
