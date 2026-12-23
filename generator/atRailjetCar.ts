// The Railjet's cars behind the cab (atRailjetNose.ts): what the photographs in assets/obb-railjet/SOURCES.md
// show on the kit's plain body - the paint of the OBB and the CD sets, the ribbed roof, the window band and
// the marks, the curved silver skirts with their grilles, the bogies and the gangways. The control car is
// measured by d behind its buffer heads (80-90 728 from the right, 80-91 005 from the left), the other cars by
// d behind their body's front wall (the Bmpz 22-90 553 at St. Valentin; the restaurant car from the far end of
// the picture of 80-91 005, scaled between its two joints: about 0.2 m).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { ARC, BODY, halfAt, lay, painted, put, railjetWord, read, rect, rounded, SKIRT, wallFaces, word, type At, type Poly } from "./atRailjetSkin.ts";
import { cdLogo, JOIN, SIDE_FIELDS, type RailjetPaint } from "./atRailjetNose.ts";

/** The control car, the first-class coach, the economy coach, the restaurant car. */
export type RailjetCar = "control" | "first" | "economy" | "restaurant";

// ---------------------------------------------------------------------------
// layout

export const WINDOW_Y: Pt = [2.055, 2.91];
/** The single-leaf doors: the kit's leaf from the hem to its head, the tall rounded pane in it. */
export const DOOR: readonly [number, number, number, number] = [1.0, 3.17, 1.48, 2.9];
export const DOOR_W = 1.07;

/** Body length behind the front wall (from the buffer heads on the control car). */
export const COACH_BODY = 26.0;
export const CONTROL_END = 26.6;
interface Layout { doors: Pt[]; windows: Pt[]; bands: Pt[]; skirts: Array<readonly [number, number, number, number]>; bogies: Pt }
/** Doors, panes, the black bands round them, the skirts (their ends at the hem and at the foot, from and to), the bogies' centres. */
const CONTROL: Record<RailjetPaint, Layout> = {
  obb: {
    doors: [[6.345, 7.415], [25.2, 26.27]],
    windows: [[8.47, 9.87], [10.63, 12.07], [12.87, 14.3], [15.4, 16.79], [17.39, 18.46], [20.74, 22.12], [22.56, 23.93]],
    bands: [[8.42, 23.98]], skirts: [[5.6, 7.36, 6.2, 7.36], [7.37, 21.2, 7.5, 20.75], [24.65, 26.58, 24.95, 26.56]], bogies: [4.1, 23.1],
  },
  cd: {
    doors: [[6.345, 7.415], [25.2, 26.27]],
    windows: [[8.07, 9.13], [9.71, 11.1], [11.4, 13.0], [13.34, 14.98], [15.35, 17.05], [17.39, 19.04], [19.42, 20.84], [21.17, 22.8]],
    bands: [[8.02, 22.85]], skirts: [[5.6, 7.36, 6.2, 7.36], [7.37, 21.2, 7.5, 20.75], [24.65, 26.58, 24.95, 26.56]], bogies: [4.1, 23.1],
  },
};
const COACH: Layout = {
  doors: [[0.34, 1.41], [24.59, 25.66]],
  windows: [3.32, 5.19, 7.03, 8.88, 10.74, 12.6, 14.74, 16.64, 18.53, 20.39].map((d): Pt => [d, d + 1.45]),
  bands: [[3.27, 21.89]], skirts: [[0.02, 1.79, 0.04, 1.6], [5.17, 20.83, 5.55, 20.45], [24.21, 25.98, 24.4, 25.96]], bogies: [3.5, 22.5],
};
const RESTAURANT: Layout = {
  doors: [[6.55, 7.62]],
  windows: [[8.72, 10.55], [10.8, 12.6], [13.35, 15.0], [15.25, 16.9], [17.15, 18.8], [19.05, 20.7], [20.95, 22.6], [22.85, 24.25]],
  bands: [[8.67, 12.65], [13.3, 24.3]], skirts: [[0.02, 1.79, 0.04, 1.6], [5.17, 20.83, 5.55, 20.45], [24.21, 25.98, 24.4, 25.96]], bogies: [3.5, 22.5],
};
export const layoutOf = (car: RailjetCar, paint: RailjetPaint): Layout => (car === "control" ? CONTROL[paint] : car === "restaurant" ? RESTAURANT : COACH);

/** The roof's grooves by height; the paint of the flanks' top ends at the arc's third or fourth corner. */
const GROOVES: readonly number[] = [3.53, 3.6, 3.69, 3.79, 3.895, 3.96];
const EDGE_TOP: Record<RailjetPaint, number> = { obb: ARC[4]![0], cd: ARC[1]![0] };

interface Place { car: RailjetCar; paint: RailjetPaint; from: number; to: number; at: Layout }

// ---------------------------------------------------------------------------
// the sides

function sidePaint(m: MeshBuilder, X: At, s: number, c: Place): void {
  const obb = c.paint === "obb", top = EDGE_TOP[c.paint];
  if (c.car === "control") m.scope("front paint", () => {
    // the cab's curves run on behind the seam, round the door, as far as the first window
    const door = c.at.doors[0]!, faces = [...wallFaces(JOIN - 0.012, door[0] - 0.02, BODY.B, BODY.S, 0.003, "plain"), ...wallFaces(door[1] + 0.02, 7.98, BODY.B, BODY.S, 0.003, "plain")];
    put(m, X, painted(faces, "side", SIDE_FIELDS[c.paint]), s);
  });
  m.scope("roof edge", () => {
    const lap = c.car === "control" ? 7.98 : c.from;
    lay(m, X, s, obb ? "red" : "white", [rect(lap, c.to, BODY.S - 0.012, top)], 0.003);
    if (lap > c.from) lay(m, X, s, obb ? "red" : "white", [rect(c.from - 0.012, lap, BODY.S, top)], 0.003);
    for (const y of GROOVES) if (Math.abs(y - top) > 0.02) lay(m, X, s, y < top ? "grooveSide" : "groove", [rect(c.from + (c.car === "control" ? 0.12 : 0.02), c.to - 0.02, y, y + 0.012)], 0.006);
    if (!obb && c.car !== "economy") {
      const y: Pt = c.car === "restaurant" ? [7.75, 12.75] : c.car === "first" ? [1.5, 24.5] : [7.6, 25.1];
      lay(m, X, s, "yellow", [rect(y[0], y[1], 3.21, 3.29)], 0.0065);
    }
  });
  m.scope("window band", () => { for (const b of c.at.bands) lay(m, X, s, "band", [rounded(b[0], b[1], WINDOW_Y[0] - 0.045, WINDOW_Y[1] + 0.045, 0.07)], 0.0045); });
  m.scope("doors", () => {
    for (const d of c.at.doors) {
      // the drip rail, the dark seal round the leaf and on down the skirt, the button's stripe beside it
      lay(m, X, s, "seamDark", [rect(d[0] - 0.12, d[1] + 0.12, 3.195, 3.225)], 0.02);
      const mid = (d[0] + d[1]) / 2, back = (c.car === "control" && mid < 9) || c.car === "restaurant" || mid > (c.from + c.to) / 2;
      const a = back ? d[1] + 0.16 : d[0] - 0.255;
      if (obb) lay(m, X, s, "orange", [rect(a, a + 0.1, 1.45, 2.92)], 0.0065);
      lay(m, X, s, obb ? "seamDark" : "navy", [rect(a + 0.015, a + 0.085, 1.12, 1.4)], 0.008);
      lay(m, X, s, "buttonPale", [rect(a + 0.03, a + 0.07, 1.3, 1.36)], 0.01);
    }
  });
}

const digit = (text: string): Poly[] => railjetWord(text, 0, 2.43, 0.2, 0.05, 0.1);

function marks(m: MeshBuilder, X: At, s: number, c: Place): void {
  const obb = c.paint === "obb", end = c.car === "control";
  const rail = (d: number, y: number): void => {
    if (obb) { read(m, X, s, "letterRed", word("OBB", -0.32, y, 0.1, 0.085, 0.02, 0.02, 0.12), d, 0.0065); read(m, X, s, "faceText", railjetWord("railjet", 0.2, y, 0.112, 0.026, 0.14, 1.25), d, 0.0065); }
    else { read(m, X, s, "faceText", cdLogo(-0.68, y + 0.09, 0.14), d, 0.0065); read(m, X, s, "faceText", railjetWord("railjet", 0.14, y, 0.25, 0.056, 0.14, 1.15), d, 0.0065); }
  };
  const display = (d: number): void => {
    lay(m, X, s, "frameThin", [rounded(d - 0.33, d + 0.33, 2.235, 2.73, 0.03)], 0.005); lay(m, X, s, "band", [rounded(d - 0.31, d + 0.31, 2.255, 2.71, 0.02)], 0.0065); lay(m, X, s, "display", [rect(d - 0.16, d + 0.16, 2.4, 2.58)], 0.008);
  };
  /** A class word; the CD set writes in navy, the OBB in red (a little lighter grey words after it). */
  const name = (text: string, d: number, y: number, h: number): void => read(m, X, s, obb ? "letterRed" : "letterNavy", railjetWord(text, 0, y, h * 1.15, h * 0.24, 0.16, obb && c.car === "control" ? 1.05 : 1.25), d, 0.0065);
  const emergency = (d: number): void => { lay(m, X, s, "signRed", [rounded(d - 0.15, d + 0.15, 1.19, 1.41, 0.02)], 0.0065); lay(m, X, s, "signDark", [rect(d - 0.09, d + 0.09, 1.23, 1.34)], 0.008); };
  /** The big "railjet" in outline: pale strokes with the wall's own paint inside. */
  const big = (d: number): void => {
    for (const q of [[0.15, 0.0055], [0.116, 0.0075]]) read(m, X, s, q[0]! > 0.12 ? "outlinePale" : "greyD", railjetWord("railjet", 0, 1.4, 0.47, q[0]!, 0.16, 1.45, (q[0]! - 0.116) / 2), d, q[1]!);
  };
  const roundel = (d: number): void => { read(m, X, s, "letterNavy", cdLogo(-0.75, 1.46, 0.19), d, 0.0065); read(m, X, s, "letterSky", word("\u010cesk\u00e9 dr\u00e1hy", 0.38, 1.38, 0.15, 0.1, 0.025, 0.022), d, 0.0065); };
  m.scope("marks", () => {
    if (end) {
      rail(obb ? 4.94 : 5.2, obb ? 3.06 : 2.9); display(5.1); emergency(obb ? 5.33 : 5.38);
      name("business", obb ? 9.1 : 9.65, obb ? 1.6 : 1.46, obb ? 0.155 : 0.2); name("first", 23.6, 1.5, 0.15); emergency(24.1);
      if (obb) { big(17.05); lay(m, X, s, "seamDark", [rounded(13.3, 14.34, 1.25, 1.68, 0.02)], 0.005); lay(m, X, s, "greyD", [rounded(13.32, 14.32, 1.27, 1.66, 0.02)], 0.0062); lay(m, X, s, "outlinePale", [rect(13.42, 14.22, 1.31, 1.55)], 0.0075); }
      else roundel(16.7);
      // the drain's mouth and the shunter's grip over the leading bogie
      lay(m, X, s, "frameThin", [ngon(12, 0.095, 0, 4.17, 1.095)], 0.006); lay(m, X, s, "band", [ngon(12, 0.075, 0, 4.17, 1.095)], 0.0075); lay(m, X, s, "band", [rounded(4.64, 4.74, 1.17, 1.42, 0.04)], 0.0065);
      return;
    }
    if (c.car === "restaurant") {
      rail(5.45, obb ? 3.06 : 2.9); display(5.5); emergency(5.6); name("first", 9.6, 1.5, 0.15); name("restaurant", 18.9, 1.46, 0.2);
      if (obb) big(14.3); else roundel(3.4);
      return;
    }
    const cls = c.car === "first" ? "first" : "economy";
    rail(2.73, obb ? 3.08 : 2.96); display(2.59); emergency(2.43); emergency(23.6); name(cls, 4.0, 1.6, 0.13); name(cls, 21.2, 1.6, 0.13);
    if (obb) big(8.68); else roundel(12.6);
  });
  m.scope("class signs", () => { for (const d of c.at.doors) read(m, X, s, "faceText", digit(c.car === "economy" ? "2" : "1"), (d[0] + d[1]) / 2, 0.0145); });
}

// ---------------------------------------------------------------------------
// the skirts, the underframe and the ends

const cubeOf = (m: MeshBuilder, X: At) => (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));

/** One skirt, a closed trough across the car: its curved silver flanks, its dark bottom and slanting ends. */
function trough(m: MeshBuilder, X: At, q: readonly [number, number, number, number], foot: number): void {
  const rows: Pt[] = [[foot, halfAt(foot)]];
  for (const r of SKIRT) if (r[0] > foot + 1e-6) rows.push(r);
  const top = SKIRT[SKIRT.length - 1]![0];
  const a = (y: number): number => q[0] + ((q[2] - q[0]) * (top - y)) / (top - foot), b = (y: number): number => q[1] + ((q[3] - q[1]) * (top - y)) / (top - foot);
  const quad = (mat: string, p: Vec3[], n: Vec3): void => m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const u = rows[i]!, v = rows[i + 1]!, n: Vec3 = [0, u[1] - v[1], v[0] - u[0]];
    for (const s of [1, -1]) quad("skirtG", [[X(a(u[0])), u[0], s * u[1]], [X(b(u[0])), u[0], s * u[1]], [X(b(v[0])), v[0], s * v[1]], [X(a(v[0])), v[0], s * v[1]]], [0, n[1], s * n[2]]);
    for (const e of [1, -1]) { const d = e > 0 ? a : b; quad("under", [[X(d(u[0])), u[0], u[1]], [X(d(u[0])), u[0], -u[1]], [X(d(v[0])), v[0], -v[1]], [X(d(v[0])), v[0], v[1]]], [e, 0, 0]); }
  }
  quad("skirtFoot", [[X(a(foot)), foot, rows[0]![1]], [X(b(foot)), foot, rows[0]![1]], [X(b(foot)), foot, -rows[0]![1]], [X(a(foot)), foot, -rows[0]![1]]], [0, -1, 0]);
}

function below(m: MeshBuilder, X: At, c: Place): void {
  const cube = cubeOf(m, X), L = c.at, foot = 0.36, end = c.car === "control";
  for (const q of L.skirts) {
    const long = q[1] - q[0] > 5, y = long ? foot : 0.53;
    m.scope("skirt", () => trough(m, X, q, y));
    m.scope("skirt lines", () => { for (const s of [1, -1]) {
      const at = (d: number, w: number, y0: number, y1: number, mat: string, proud: number): void => lay(m, X, s, mat, [rect(d - w / 2, d + w / 2, y0, y1)], proud);
      lay(m, X, s, "seamDark", [rect(q[0] + 0.02, q[1] - 0.02, 0.955, 0.966)], 0.004);
      if (!long) return;
      // the panels' seams, the locks' row along the top
      const n = Math.round((q[3] - q[2]) / 1.9);
      for (let i = 1; i < n; i++) { const d = q[2] + ((q[3] - q[2]) * i) / n; at(d, 0.016, foot + 0.01, 0.95, "skirtSeam", 0.004); }
      for (let i = 0; i < n; i++) at(q[0] + 0.9 + ((q[1] - q[0] - 1.8) * i) / (n - 1), 0.035, 0.885, 0.925, "seamDark", 0.004);
      // slanted grilles in pairs, the open hatch, the perforated panel near the far bogie
      const slant = (d0: number, d1: number, mat: string, proud: number, y0 = 0.45, y1 = 0.86): void => lay(m, X, s, mat, [[[d0 + 0.14, y0], [d1 + 0.14, y0], [d1, y1], [d0, y1]]], proud);
      const o = end ? 0.48 : 0;
      slant(8.62 + o, 9.38 + o, "cavity", 0.005); slant(8.72 + o, 8.84 + o, "skirtG", 0.008);
      for (const g of end ? [11.0, 15.9] : [11.35]) for (const k of [0, 0.62]) { slant(g + k, g + k + 0.54, "cavity", 0.005); for (let r = 0; r < 4; r++) { const y0 = 0.5 + r * 0.09, x = 0.14 * (1 - (y0 - 0.45) / 0.41); lay(m, X, s, "slat", [rect(g + k + x + 0.02, g + k + x + 0.52, y0, y0 + 0.018)], 0.008); } }
      for (let i = 0; i < 6; i++) for (const y0 of [0.79]) at(q[1] - 2.2 + i * 0.28, 0.08, y0, y0 + 0.02, "skirtSeam", 0.004);
    } });
  }
  m.scope("door steps", () => {
    // the leaf's outline carried down over the skirt to the step
    for (const s of [1, -1]) for (const d of L.doors) {
      const leaf = c.paint === "cd" ? "navy" : "skirtG";
      lay(m, X, s, leaf, [rect(d[0] + 0.02, d[1] - 0.02, 0.775, 0.99)], 0.024);
      lay(m, X, s, "seamDark", [rect(d[0] - 0.012, d[0] + 0.02, 0.75, 0.99), rect(d[1] - 0.02, d[1] + 0.012, 0.75, 0.99), rect(d[0] + 0.02, d[1] - 0.02, 0.75, 0.775)], 0.026);
    }
  });
  m.scope("bogie plates", () => {
    // the half-round plate that carries the yaw damper, on the hem over each bogie, a little toward the car's middle
    for (const b of L.bogies) for (const s of [1, -1]) {
      const k = b < (c.from + c.to) / 2 ? 1 : -1, d = b + k * 0.4, mat = c.paint === "obb" ? "greyD" : "skirtG", p: Pt[] = [[-0.71, 0.968], [-0.42, 0.76], [-0.22, 0.728], [0.22, 0.728], [0.42, 0.76], [0.71, 0.968]];
      const ring = p.map((q): [number, number] => [X(d + q[0]), q[1]]);
      extrude(m, mat, "z", ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!), side(s, 1.36, 1.4));
      m.rod("damper", [X(d - 0.05 * k), 0.79, s * 1.16], [X(d - 0.05 * k), 0.79, s * 1.36], 0.05, 8);
    }
  });
  m.scope("underframe", () => {
    // the floor over the bogies, the cross beams and the pipes along it
    cube("under", (end ? 1.45 : 0.03), c.to - 0.03, 0.935, BODY.B - 0.004, -1.32, 1.32);
    for (const b of L.bogies) {
      const k = b < (c.from + c.to) / 2 ? 1 : -1;
      // the bolster's casing between the wheels
      cube("under", b - 0.7, b + 0.7, 0.5, 0.935, -0.6, 0.6);
      for (const s of [1, -1]) {
        cube("caseGrey", b - k * 1.02, b - k * 0.62, 0.76, 0.935, s * 1.05, s * 1.3);
        cube("under", b + k * 1.7, b + k * 1.95, 0.55, 0.935, s * 0.55, s * 1.05);
        m.rod("under", [X(b + k * 1.6), 0.9, s * 0.9], [X(b - k * 1.5), 0.9, s * 0.9], 0.03, 6);
      }
    }
  });
}

/** The dark gangway across a whole end wall: a ribbed rubber hood round the section, the door in it. */
function gangway(m: MeshBuilder, X: At, d: number, e: number, open: boolean): void {
  const w = (k: number, y0: number): Ring => { const up: Pt[] = [[halfAt(1.1) * k, y0], [halfAt(2.2) * k, 2.2], ...ARC.slice(0, 7).map((p): Pt => [p[1] * k, 2.2 + (p[0] - 2.2) * (1 - (1 - k) * 0.7)])]; return [...up, ...up.map((_, i): Pt => { const q = up[up.length - 1 - i]!; return [-q[0], q[1]]; })]; };
  const at = (off: number): number => X(d + e * off), rib = (k: number, y0: number, a: number, b: number, mat: string): void => { const r = w(k, y0); m.sweep(mat, "x", r, Math.min(at(a), at(b)), r, Math.max(at(a), at(b))); };
  rib(0.95, 0.72, -0.01, 0.08, "gangway"); rib(0.975, 0.7, 0.08, 0.14, "gangwayRib"); rib(0.94, 0.72, 0.14, 0.235, "gangway");
  if (!open) return;
  const x = X(d + e * 0.235), q = (mat: string, z: number, y0: number, y1: number, k: number): void => { const xx = x - e * k, p: Vec3[] = [[xx, y0, -z], [xx, y0, z], [xx, y1, z], [xx, y1, -z]]; m.facets(mat, [p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!], [-e, 0, 0]); };
  q("gangwayRib", 0.62, 1.02, 3.22, 0.002); q("caseGrey", 0.56, 1.06, 3.16, 0.004); q("glass", 0.2, 1.9, 2.85, 0.006); q("seamDark", 0.012, 1.06, 1.84, 0.006);
}

/** The dark rubber face of an end wall, round the gangway. */
function endWall(m: MeshBuilder, X: At, d: number, e: number): void {
  const x = X(d + e * 0.004), up: Pt[] = [[BODY.B + 0.004, halfAt(BODY.B)], [BODY.Y, BODY.W], ...ARC.slice(0, 8)], p: Vec3[] = [];
  for (let i = 0; i + 1 < up.length; i++) { const a: Pt = [up[i]![0], up[i]![1] + 0.006], b: Pt = [up[i + 1]![0], up[i + 1]![1] + 0.006]; p.push([x, a[0], a[1]], [x, b[0], b[1]], [x, b[0], -b[1]], [x, a[0], a[1]], [x, b[0], -b[1]], [x, a[0], -a[1]]); }
  m.facets("gangway", p, [-e, 0, 0]);
}
/** An inner end standing free (a lone car): the drawhook and the screw under the gangway, inside its depth. */
function hook(m: MeshBuilder, X: At, d: number, e: number): void {
  const cube = cubeOf(m, X);
  for (const s of [1, -1]) { m.rod("beamPlate", [X(d - e * 0.05), 1.0, s * 0.875], [X(d + e * 0.21), 1.0, s * 0.875], 0.08, 10); cube("bufferPlate", d + e * 0.21, d + e * 0.25, 0.84, 1.17, s * 0.62, s * 1.13); }
}

function roof(m: MeshBuilder, X: At, c: Place): void {
  const cube = cubeOf(m, X);
  m.scope("roof", () => {
    // the sheets' cross joints, the end fairings over the gangways, the aerials
    for (const s of [1, -1]) {
      const n = 4;
      for (let i = 1; i < n; i++) { const d = c.from + ((c.to - c.from) * i) / n; lay(m, X, s, "groove", [rect(d - 0.008, d + 0.008, ARC[5]![0], BODY.C - 0.0005)], 0.004); }
    }
    if (c.car === "control") {
      m.prism("aerialPale", ngon(8, 0.045, 0, X(4.39), 0), 4.03, 4.36);
      for (const d of [8.9, 11.6]) { const r: Ring = [[X(d) - 0.12, 4.04], [X(d) + 0.12, 4.04], [X(d), 4.2]]; extrude(m, "aerialPale", "z", r, [-0.03, 0.03]); }
      cube("roofG", 20.0, 21.3, 4.02, 4.1, -0.45, 0.45);
    } else {
      cube("roofG", 3.2, 4.3, 4.02, 4.09, -0.45, 0.45); cube("roofG", 21.7, 22.8, 4.02, 4.09, -0.45, 0.45);
      if (c.car === "restaurant") { m.prism("aerialPale", ngon(10, 0.2, 0, X(6.0), 0.4), 4.0, 4.14); cube("groove", 2.0, 2.9, 4.03, 4.11, -0.3, 0.3); }
    }
  });
}

/** What a car carries besides the kit's own body. X places a d (behind the buffer heads on the control car, else behind the body's front). The ends are freeEnds'. */
export function railjetFittings(m: MeshBuilder, X: At, car: RailjetCar, paint: RailjetPaint): void {
  const end = car === "control", c: Place = { car, paint, from: end ? JOIN : 0, to: end ? CONTROL_END : COACH_BODY, at: layoutOf(car, paint) };
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => { sidePaint(m, X, s, c); marks(m, X, s, c); }); });
  roof(m, X, c);
  m.scope("underfloor", () => below(m, X, c));
}
/** The inner end walls, and the gangways and couplings of those that stand free: `front` and `rear` of a car. */
export function freeEnds(m: MeshBuilder, X: At, car: RailjetCar, front: boolean, rear: boolean): void {
  const to = car === "control" ? CONTROL_END : COACH_BODY;
  m.scope("end walls", () => { endWall(m, X, to, 1); if (car !== "control") endWall(m, X, 0, -1); });
  if (rear) m.scope("rear gangway", () => { gangway(m, X, to, 1, true); hook(m, X, to, 1); });
  if (front && car !== "control") m.scope("front gangway", () => { gangway(m, X, 0, -1, true); hook(m, X, 0, -1); });
}

// ---------------------------------------------------------------------------
// the SF 400 bogies: 2.5 m between the axles on 920 mm wheels, their frames outside the wheels

export const BOGIE = { half: 1.25, r: 0.46 } as const;

/** A bogie at xc, the car's middle at x = 0: its yaw dampers rise toward that. */
export function railjetBogie(m: MeshBuilder, xc: number): void {
  const N = 16, r = BOGIE.r, half = BOGIE.half, ay = r * Math.cos(Math.PI / N), k0 = xc > 0 ? -1 : 1;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(6, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      const plate = ngon(12, r * 0.82, 0, x, ay).map((q): Vec3 => [q[0], q[1], s * 0.803]);
      m.facets("wheelPlate", plate.slice(1, -1).flatMap((q, i): Vec3[] => [plate[0]!, q, plate[i + 2]!]), [0, 0, s]);
    }
    // the brake disc on the axle
    extrude(m, "caseGrey", "z", ngon(10, 0.3, 0, x, ay), [-0.06, 0.06]);
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side beam: high over the axles, its belly low between them
      const hi: Pt[] = [[0, 0.63], [0.5, 0.63], [0.78, 0.79], [half + 0.22, 0.8], [half + 0.5, 0.7]], lo: Pt[] = [[half + 0.5, 0.56], [half + 0.24, 0.64], [0.86, 0.62], [0.62, 0.4], [0, 0.36]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.1));
        const x = xc + k * half;
        m.scope("axle box", () => {
          // the box with its cover, the arm in to the beam, the twin coil springs in their cups
          extrude(m, "bogieLight", "z", ngon(10, 0.19, Math.PI / 10, x, ay), side(s, 0.915, 1.2));
          extrude(m, "bogieFrame", "z", ngon(8, 0.125, 0, x, ay), side(s, 1.2, 1.235));
          const arm: Array<[number, number]> = [[x - k * 0.05, ay - 0.17], [x - k * 0.05, ay + 0.13], [xc + k * 0.6, 0.55], [xc + k * 0.6, 0.38]];
          extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 1.0, 1.15));
          for (const q of [-0.2, 0.2]) {
            const xs = x + q;
            m.prism("rubberSpring", ngon(6, 0.075, 0, xs, s * 1.02), ay - 0.02, 0.76, false);
            for (let i = 0; i < 2; i++) m.prism("bogieLight", ngon(8, 0.105, i * 0.2, xs, s * 1.02), 0.49 + i * 0.12, 0.545 + i * 0.12);
          }
          block(m, "bogieLight", x - 0.33, x + 0.33, ay - 0.05, ay, ...side(s, 0.93, 1.13));
          // the upright damper on the box's outer side, the tie under it
          m.rod("damper", [x + k * 0.3, 0.42, s * 1.19], [x + k * 0.24, 0.86, s * 1.19], 0.045, 6, false);
          block(m, "bogieFrame", x - 0.12, x + 0.12, 0.2, 0.27, ...side(s, 0.98, 1.16));
        });
        // the calliper on the disc's side of the beam, the sand pipe or the guard iron ahead of the wheel
        block(m, "caseDark", Math.min(xc + k * 0.62, xc + k * 0.82), Math.max(xc + k * 0.62, xc + k * 0.82), 0.28, 0.7, ...side(s, 0.5, 0.64));
        block(m, "bogieFrame", Math.min(xc + k * (half + 0.44), xc + k * (half + 0.56)), Math.max(xc + k * (half + 0.44), xc + k * (half + 0.56)), 0.24, 0.72, ...side(s, 0.72, 1.12));
        block(m, "bogieLight", Math.min(xc + k * (half + 0.36), xc + k * (half + 0.66)), Math.max(xc + k * (half + 0.36), xc + k * (half + 0.66)), 0.34, 0.46, ...side(s, 0.98, 1.2));
      }
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(10, q, 0, xc, s * 1.0);
        m.prism("bogieLight", at(0.3), 0.63, 0.7); m.loft("rubberSpring", at(0.27), 0.7, at(0.33), 0.77, false); m.loft("rubberSpring", at(0.33), 0.77, at(0.29), 0.86, false); m.prism("bogieLight", at(0.34), 0.86, 0.932); m.cap("bogieLight", at(0.34), 0.86, false);
      });
      // the big yaw damper from the frame's belly up to its bracket on the body, toward the car's middle, in its two tubes
      const a: Vec3 = [xc + k0 * 0.98, 0.68, s * 1.26], b: Vec3 = [xc + k0 * 0.4, 0.53, s * 1.255], e: Vec3 = [xc - k0 * 0.02, 0.42, s * 1.25];
      m.rod("damperPale", a, b, 0.07, 8); m.rod("caliper", b, e, 0.042, 6, false);
      block(m, "bogieFrame", e[0] - 0.07, e[0] + 0.07, 0.34, 0.5, ...side(s, 1.08, 1.29)); block(m, "bogieFrame", a[0] - 0.05, a[0] + 0.05, 0.62, 0.94, ...side(s, 1.12, 1.33));
      // the anti-roll bar's crank and link, the lateral bump stop
      extrude(m, "bogieLight", "z", ngon(10, 0.115, 0, xc + k0 * 0.55, 0.42), side(s, 1.085, 1.2)); m.rod("damper", [xc + k0 * 0.55, 0.42, s * 1.17], [xc + k0 * 0.72, 0.88, s * 1.17], 0.028, 6);
      extrude(m, "bogieFrame", "z", [[xc - 0.62, 0.45], [xc - 0.52, 0.32], [xc - 0.28, 0.22], [xc + 0.28, 0.22], [xc + 0.52, 0.32], [xc + 0.62, 0.45]], side(s, 0.94, 1.125));
      // cables and brake hoses hanging from the body
      for (const h of [[-1.0, -0.86, -0.62], [0.95, 0.84, 0.6]]) {
        const p: Vec3 = [xc + h[0]!, 0.93, s * 1.2], q: Vec3 = [xc + h[1]!, 0.52, s * 1.27], t: Vec3 = [xc + h[2]!, 0.4, s * 1.2];
        m.rod("rubberSpring", p, q, 0.016, 5, false); m.rod("rubberSpring", q, t, 0.016, 5, false);
      }
    }
    // the cross members, the headstocks, the bolster between the air springs
    for (const x of [-0.32, 0.32]) block(m, "bogieFrame", xc + x - 0.12, xc + x + 0.12, 0.38, 0.62, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.5) - 0.045, xc + k * (half + 0.5) + 0.045, 0.56, 0.69, -0.72, 0.72);
    block(m, "caseDark", xc - 0.2, xc + 0.2, 0.62, 0.9, 0.61, 0.7); block(m, "caseDark", xc - 0.2, xc + 0.2, 0.62, 0.9, -0.7, -0.61);
  });
}
