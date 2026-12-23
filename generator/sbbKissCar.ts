// The RABe 511's cars behind the nose (sbbKissNose.ts): the end car, the first class middle car, the
// one with the blank panel and the plain one - paint, door columns, windows, the locker, displays and
// lettering, the wheel arches, the slate roof sides with their screens and louvres, the dark crown, the
// black underframe and the bogies. Measured with the nose's cameras (assets/sbb-kiss/SOURCES.md), the
// middle cars on the second and third car at Weinfelden, Tossmuhle and St. Margrethen.
// d runs from the car's leading coupling plane, heights above the rail.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { BODY, EMBLEM, JOIN, NAVY, SLATE } from "./sbbKissNose.ts";
import { areaOf, cutCell, fit, line, rect, rounded, type Field, type Fitted } from "./atWestbahnKissPaint.ts";

type At = (d: number) => number;
/** The end car, a plain middle car, the first class one (second in a train) and the one whose lower deck has a blank panel (third). */
export type KissCar = "end" | "plain" | "first" | "blank";
/** Every car over its coupling planes: 150.0 m for six, 100.0 m for four. */
export const LENGTH = 25.0;
const GAP = 0.25;

// ---------------------------------------------------------------------------
// the layout

/** The red door columns, d; the leaves' sill and head, the leaf's window. */
export const END_DOORS: readonly Pt[] = [[7.34, 8.97], [17.05, 18.68]];
export const MID_DOORS: readonly Pt[] = [[5.95, 7.58], [17.42, 19.05]];
export const DOOR_Y: Pt = [0.62, 2.59];
export const LEAF_GLASS = { y: [1.32, 2.5], w: 0.33 } as const;
/** The windows with their black frames: lower deck, upper deck, between the decks; their heights and their spans. */
export const LOWER_Y: Pt = [1.335, 2.095];
export const UPPER_Y: Pt = [3.41, 4.08];
export const MID_Y: Pt = [2.23, 3.0];
export const END_WINDOWS: ReadonlyArray<readonly Pt[]> = [
  [[9.48, 10.37], [10.81, 12.07], [12.49, 13.75], [14.16, 15.42], [15.84, 16.74]],
  [[8.0, 8.56], [9.66, 10.82], [11.33, 12.49], [12.96, 13.55], [14.0, 15.19], [15.71, 16.88], [17.78, 18.42]],
  [[5.24, 5.8], [20.42, 21.3]],
];
export const MID_WINDOWS: ReadonlyArray<readonly Pt[]> = [
  [[8.15, 9.42], [9.85, 11.12], [11.6, 12.87], [13.3, 14.6], [15.3, 16.6]],
  [[6.46, 7.08], [8.35, 9.6], [10.2, 11.45], [12.05, 12.85], [13.5, 14.75], [15.4, 16.65], [17.93, 18.55]],
  [[1.05, 2.25], [2.7, 3.9], [21.1, 22.3], [22.75, 23.95]],
];
/** The third car's lower deck: no second window. */
export const BLANK_WINDOWS: ReadonlyArray<readonly Pt[]> = [MID_WINDOWS[0]!.filter((_, i) => i !== 1), MID_WINDOWS[1]!, MID_WINDOWS[2]!];
const windowsOf = (car: KissCar): ReadonlyArray<readonly Pt[]> => (car === "end" ? END_WINDOWS : car === "blank" ? BLANK_WINDOWS : MID_WINDOWS);
const doorsOf = (car: KissCar): readonly Pt[] => (car === "end" ? END_DOORS : MID_DOORS);
/** The bogies' middles on the end car and on a middle car; half the wheelbase; half the arch cut open over each. */
export const END_BOGIES: Pt = [4.43, 21.95];
export const MID_BOGIES: Pt = [3.05, 21.95];
export const BOGIE = { half: 1.25, r: 0.46 } as const;
const ARCH = BOGIE.half + BOGIE.r + 0.25;
/** The lowered roof ends, over the pantograph and beside every joint: their length and crown. */
export const WELL = { end: 3.35, middle: 2.4, C: 4.24, ramp: 0.5 } as const;
/** The navy stripe between the decks. */
export const STRIPE: Pt = [2.665, 2.862];
/** Where the slate roof side gives way to the dark crown. */
const CROWN = 4.3;
/** The bands over each door: the label panel, red, the class band, red up to the slate. */
const COLUMN: Array<[number, number, string]> = [[2.592, 2.826, "navy"], [2.826, 3.1, "red"], [3.1, 3.315, "navy"], [3.315, SLATE + 0.03, "red"]];

// ---------------------------------------------------------------------------
// painting the side

/** The side's half width by height: skirt, belly, shoulder and the roof's arc. */
const SIDE: readonly Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean],
  ...Array.from({ length: BODY.arc - 1 }, (_, k): Pt => { const a = ((k + 1) / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.cos(a) ** q]; }),
  [BODY.C, 0.01],
];
const facing = (i: number): Pt => { const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!, l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** The offset at fold i that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(SIDE.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
const zAt = (y: number): number => edgeAt(SIDE, y);

/** Fields laid `proud` off side s, cut where the side folds; `ground` is the body's own paint, left alone. */
function lay(m: MeshBuilder, X: At, s: number, fields: readonly Fitted[], d0: number, d1: number, top: number, proud: number): void {
  const found = new Map<string, Vec3[]>();
  for (let i = 0; i + 1 < SIDE.length; i++) {
    const [y0, z0] = SIDE[i]!, [y1, z1] = SIDE[i + 1]!;
    if (y0 > top) break;
    const n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = ([d, y]: Pt): Vec3 => {
      const k = (y - y0) / (y1 - y0);
      return [X(d), y + (n0[0] + (n1[0] - n0[0]) * k) * proud, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * proud)];
    };
    cutCell(rect(d0, d1, y0, y1), fields, "", (mat, poly) => {
      if (mat === "") return;
      const list = found.get(mat) ?? [];
      for (let k = 1; k + 1 < poly.length; k++) if (Math.abs(areaOf([poly[0]!, poly[k]!, poly[k + 1]!])) > 4e-7) list.push(at(poly[0]!), at(poly[k]!), at(poly[k + 1]!));
      found.set(mat, list);
    });
  }
  for (const [mat, list] of found) for (let i = 0; i < list.length; i += 3) m.facets(mat, [list[i]!, list[i + 1]!, list[i + 2]!], [0, 0.5, s]);
}
const one = (mat: string, ...polys: Pt[][]): Field => ({ mat, parts: polys });

/** What the paint carries on every car over the kit's bands: the door columns round the upper windows, the slate up to the crown. */
function fieldsOf(car: KissCar, length: number, left: boolean): Field[] {
  const f: Field[] = [], up = windowsOf(car)[1]!, doors = doorsOf(car);
  f.push(one("", ...up.map(([a, b]) => rounded(a + 0.02, b - 0.02, UPPER_Y[0] + 0.02, UPPER_Y[1] - 0.02, 0.11))));
  f.push(one("", ...windowsOf(car)[2]!.map(([a, b]) => rect(a + 0.02, b - 0.02, STRIPE[0] - 0.01, STRIPE[1] + 0.01))));
  for (const [y0, y1, mat] of COLUMN) f.push(one(mat, ...doors.map(([a, b]) => rect(a, b, y0, y1))));
  // the first class's yellow line under the upper windows and along the lower ones
  if (car === "first") f.push(one("yellow", rect(doors[0]![1], doors[1]![0], SLATE - 0.04, SLATE + 0.03)), one("", ...windowsOf(car)[0]!.map(([a, b]) => rect(a + 0.02, b - 0.02, 1.4, 1.7))), one("yellow", rect(doors[0]![1], doors[1]![0], NAVY - 0.01, NAVY + 0.06)));
  if (car === "end") {
    // the navy stripe starts behind the locker on the left; a white hatch breaks it near the inner end
    f.push(one("navy", rect(left ? 3.72 : JOIN - 0.01, 23.0, STRIPE[0], STRIPE[1]), rect(23.4, length - GAP, STRIPE[0], STRIPE[1])));
  } else f.push(one("navy", rect(GAP, length - GAP, STRIPE[0], STRIPE[1])));
  f.push(one("slate", rect(car === "end" ? JOIN - 0.01 : GAP, length - GAP, BODY.S, CROWN)));
  return f;
}

/** Text's and emblem's triangles on side s, read from outside, its left end at reading place d (d grows to the reader's right on the left side). */
function letter(m: MeshBuilder, X: At, s: number, dir: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  m.facets(mat, tris.map(([u, v]): Vec3 => [X(d + dir * u), y + v, s * (zAt(y + v) + proud)]), [0, 0, s]);
}

/** Lockers, hatches, displays, joints, screens and lettering: what stands a little proud of the paint. */
function marks(m: MeshBuilder, X: At, s: number, car: KissCar, length: number): void {
  const e = Math.sign(X(0) - X(1)), end = car === "end", dir = -e * s, left = dir > 0;
  const put = (fields: Field[], proud: number, top = 4.0): void => lay(m, X, s, fit(fields), 0, length, top, proud);
  const doors = doorsOf(car), inner = length - GAP - 0.01, front = end ? JOIN + 0.01 : GAP + 0.01;
  const ring = (a: number, b: number, y0: number, y1: number, r: number, w: number): Pt[][] => { const p = rounded(a, b, y0, y1, r); return line([...p, p[0]!], w); };
  m.scope("joints", () => {
    // the joint between the decks, the ledge under the lowered roof's sides
    put([one("", ...doors.map(([a, b]) => rect(a - 0.45, b + 0.45, 2.98, 3.12))), one("jointG", rect(front, inner, 3.094, 3.106)), one("seam", ...(end ? [rect(front, 5.5, SLATE - 0.035, SLATE - 0.012), rect(20.75, inner, SLATE - 0.035, SLATE - 0.012)] : [rect(front, 3.75, SLATE - 0.035, SLATE - 0.012), rect(length - 3.75, inner, SLATE - 0.035, SLATE - 0.012)]))], 0.0055);
    // the rain strip over each door
    for (const [a, b] of doors) m.rod("rail", [X(a - 0.4), 3.0, s * (zAt(3.0) + 0.012)], [X(b + 0.4), 3.0, s * (zAt(3.0) + 0.012)], 0.022, 4);
  });
  m.scope("screens", () => {
    // slanted dark screens and louvres in the slate, leaning back as they rise
    const pane = (a: number, b: number, lean: number): Pt[] => [[a, 3.74], [b, 3.74], [b - lean, 4.09], [a - lean, 4.09]];
    const mesh = (a: number, b: number, lean: number): Pt[][] => [0, 1, 2, 3, 4].map((k): Pt[] => { const y = 3.75 + k * 0.068, q = (lean * (y - 3.74)) / 0.35; return [[a - q, y], [b - q, y], [b - q - 0.007, y + 0.036], [a - q - 0.007, y + 0.036]]; });
    const group = (dark: Pt[][], louvres: Pt[][], pale: Pt[][] = []): void => put([one("screenG", ...dark), one("slot", ...louvres), one("louvreG", ...pale)], 0.006, 4.1);
    if (end) {
      if (left) group([pane(4.95, 5.4, 0.13)], mesh(4.42, 4.86, 0.13), [pane(4.36, 4.92, 0.13)]);
      else group([pane(2.95, 4.14, 0.13), pane(4.72, 5.36, 0.13)], mesh(4.26, 4.62, 0.13), [pane(4.2, 4.68, 0.13)]);
      group([pane(20.95, 21.4, -0.13), pane(22.3, 23.6, -0.1)], mesh(21.5, 22.1, -0.12), [pane(21.44, 22.16, -0.12)]);
    } else {
      group([pane(3.05, 3.45, 0.13)], [], []);
      group([pane(length - 3.45, length - 3.05, -0.13)], [], []);
      put([one("jointG", ...ring(0.75, 2.55, 3.76, 4.02, 0.05, 0.012), ...ring(length - 2.55, length - 0.75, 3.76, 4.02, 0.05, 0.012))], 0.006, 4.1);
    }
  });
  if (end) m.scope("lockers", () => {
    if (left) {
      const [a, b] = [2.84, 3.63];
      put([one("louvreP", rect(a + 0.13, b - 0.13, 1.69, 2.05), rect(a + 0.13, b - 0.13, 2.1, 2.46), rect(a + 0.13, b - 0.13, 2.51, 2.87)), one("", rounded(a + 0.015, b - 0.015, 1.601, 2.949, 0.11)), one("jointG", rounded(a, b, 1.586, 2.964, 0.12))], 0.007);
      // the louvres' slats
      put([0, 1, 2].map((k) => one("jointG", ...[1, 2, 3, 4, 5, 6].map((i) => rect(a + 0.13 + i * 0.076 - 0.004, a + 0.13 + i * 0.076 + 0.004, 1.7 + k * 0.41, 2.04 + k * 0.41)))), 0.0095);
      put([one("jointG", ...ring(4.26, 4.82, 2.6, 2.99, 0.13, 0.013))], 0.0055);
    }
    put([one("jointG", ...ring(6.58, 6.95, 1.66, 1.98, 0.02, 0.012), ...ring(23.0, 23.4, 1.62, 2.98, 0.04, 0.012), ...ring(19.0, 19.3, 1.62, 1.98, 0.02, 0.012))], 0.0055);
  });
  m.scope("displays", () => {
    const at = end ? (left ? [12.76, 14.43] : [11.07, 12.76]) : [11.65, 13.35];
    for (const a of at) put([one("displayG", rect(a + 0.04, a + 0.86, 2.31, 2.42)), one("frameBlack", rect(a, a + 0.9, 2.28, 2.45))], 0.007);
  });
  m.scope("logo", () => {
    // the train's left side carries it by the car's front, the right side by its rear: at the reader's left on both
    const d = end ? (left ? 2.94 : 23.95) : left ? 1.1 : length - 1.1, w = 0.8, h = 0.285, y = 3.17;
    letter(m, X, s, dir, "red", [[0, 0], [w, 0], [w, h], [0, 0], [w, h], [0, h]], d, y, 0.006);
    letter(m, X, s, dir, "mark", EMBLEM.map(([u, v]): Pt => [w - 0.23 + u * 0.215, h / 2 + v * 0.215]), d, y, 0.009);
    letter(m, X, s, dir, "ink", strokeText("SBB CFF FFS", 0, 0, 0.2, 0.12, 0.048, false, 0.032), d + dir * 0.9, y + 0.04, 0.006);
  });
  m.scope("door labels", () => {
    const cls = car === "first" ? "1" : "2";
    for (const [a, b] of doors) {
      const [l, r] = left ? [a, b] : [b, a];
      letter(m, X, s, dir, "mark", strokeText(cls, 0, 0, 0.14, 0.08, 0, false, 0.024), l + dir * 0.09, 2.64, 0.007);
      letter(m, X, s, dir, "mark", strokeText(cls, 0, 0, 0.14, 0.08, 0, false, 0.024), r - dir * 0.17, 2.64, 0.007);
      letter(m, X, s, dir, "mark", strokeText(cls, 0, 0, 0.15, 0.085, 0, false, 0.026), r - dir * 0.18, 3.135, 0.007);
      letter(m, X, s, dir, "yellow", [[0, 0], [0.13, 0], [0.13, 0.17], [0, 0], [0.13, 0.17], [0, 0.17]], l + dir * 0.28, 2.625, 0.007);
    }
  });
  m.scope("small lettering", () => {
    // the data panels low on the navy, seen as pale lines at the distance of a train
    const rows: Array<[number, number, number]> = [[12.9, 1.1, 0.05], [13.6, 0.85, 0.05], [14.4, 1.13, 0.045], [14.4, 1.04, 0.045], [15.1, 1.13, 0.045], [15.1, 1.04, 0.045]];
    put([one("jointG", ...rows.map(([d, y, h]) => rect(d, d + 0.45, y, y + h)))], 0.0055);
  });
}

/** The black flare that closes each arch's square corners down to its curve, on side s. */
function arches(m: MeshBuilder, X: At, s: number, trucks: readonly number[], front: boolean): void {
  const e = Math.sign(X(0) - X(1));
  // from the arch's level top out to its foot: [distance from the bogie's middle, height]
  const line0: Pt[] = [[1.1, 1.099], [1.4, 1.05], [1.62, 0.95], [1.78, 0.82], [1.88, 0.7], [1.93, BODY.B + 0.002]];
  trucks.forEach((t, k) => { for (const w of [-1, 1]) {
    // the leading arch's front corner is the nose's own
    if (front && k === 0 && w < 0) continue;
    const at = ([q, y]: Pt, z: number): Vec3 => [X(t + w * q), y, s * z];
    const outer: Pt[] = [...line0, [ARCH, BODY.B + 0.002]];
    for (let i = 0; i + 1 < outer.length; i++) {
      const [p, q] = [outer[i]!, outer[i + 1]!], a: Pt = [p[0], BODY.A], b: Pt = [q[0], BODY.A];
      const face = (r: Pt): Vec3 => at(r, zAt(r[1]));
      m.facets("navy", [face(p), face(q), face(b), face(p), face(b), face(a)], [0, 0, s]);
      // the lip under the curve, into the arch
      if (i + 2 < outer.length) m.facets("under", [face(p), face(q), at(q, 1.22), face(p), at(q, 1.22), at(p, 1.22)], [-e * -w * 0.6, -1, 0]);
    }
  } });
}

// ---------------------------------------------------------------------------
// roof and underframe

/** The dark crown's raised lids between the lowered ends, their joints and grilles; a cable duct along the lowered ends. */
function roof(m: MeshBuilder, X: At, car: KissCar, length: number): void {
  const end = car === "end";
  const [a, b] = end ? [4.1, length - GAP - WELL.end - WELL.ramp + 0.1] : [GAP + WELL.middle + WELL.ramp - 0.1, length - GAP - WELL.middle - WELL.ramp + 0.1], n = end ? 7 : 8, w = (b - a) / n;
  const span = (p: number, q: number): [number, number] => [Math.min(X(p), X(q)), Math.max(X(p), X(q))];
  m.scope("roof lids", () => {
    const sec: Ring = [[-0.74, 4.46], [0.74, 4.46], [0.6, 4.655], [-0.6, 4.655]];
    for (let i = 0; i < n; i++) {
      const [x0, x1] = span(a + i * w + 0.015, a + (i + 1) * w - 0.015);
      m.sweep("roofLid", "x", sec, x0, sec, x1);
      // air conditioning grilles at a third of the lids
      if (i % 3 === 1) for (const s of [1, -1]) block(m, "slot", x0 + 0.25, x1 - 0.25, 4.6, 4.664, ...side(s, 0.14, 0.5));
    }
  });
  m.scope("roof ducts", () => {
    const ends: Pt[] = [[length - GAP - (end ? 1.0 : WELL.middle) + 0.1, length - GAP - 0.08]];
    if (!end) ends.push([GAP + 0.08, GAP + WELL.middle - 0.1]);
    for (const [p, q] of ends) for (const s of [1, -1]) block(m, "roofLid", ...span(p, q), 4.1, 4.28, ...side(s, 0.35, 0.6));
  });
}

/** The black underframe between the arches, its boxes, the doors' steps, the headstocks behind the outer arches. */
function underframe(m: MeshBuilder, X: At, car: KissCar, trucks: readonly number[], length: number): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const [a, b] = [trucks[0]! + 1.86, trucks[1]! - 1.86], top = BODY.B - 0.004;
  m.scope("underframe", () => {
    const sec: Ring = [[-1.24, 0.2], [1.24, 0.2], [1.34, 0.29], [1.34, top], [-1.34, top], [-1.34, 0.29]];
    const [x0, x1] = span(a, b);
    m.sweep("under", "x", sec, x0, sec, x1);
    // joints and lids along its flanks
    for (const s of [1, -1]) {
      const n = 9, w = (b - a) / n;
      for (let i = 0; i < n; i++) block(m, "underLid", ...span(a + i * w + 0.03, a + (i + 1) * w - 0.03), 0.31, 0.57, ...side(s, 1.33, 1.352));
      for (const [d0, d1] of doorsOf(car)) block(m, "slot", ...span(d0 + 0.05, d1 - 0.05), 0.5, 0.592, ...side(s, 1.3, 1.385));
    }
    // over the bogies: the body's keel between the wheels, deep black
    for (const t of trucks) { block(m, "under", ...span(t - ARCH + 0.02, t + ARCH - 0.02), BODY.A - 0.02, BODY.A - 0.004, -1.3, 1.3); block(m, "under", ...span(t - 1.5, t + 1.5), 1.0, BODY.A - 0.02, -1.12, 1.12); }
    // the bodies' cross walls at both ends of each arch
    trucks.forEach((t, k) => { for (const w of [-1, 1]) if (car !== "end" || k > 0 || w > 0) block(m, "under", ...span(t + w * 1.74, t + w * (ARCH - 0.004)), top + 0.004, BODY.A - 0.021, -1.3, 1.3); });
    // the ends beyond the outer arches
    const ends: Pt[] = [[trucks[1]! + 1.86, length - 0.27]];
    if (car !== "end") ends.push([0.27, trucks[0]! - 1.86]);
    for (const [p, q] of ends) block(m, "under", ...span(p, q), 0.3, top, -1.3, 1.3);
  });
}

/** An inner end wall: black round the gangway, its door with a window, a lamp socket each side. */
function endWall(m: MeshBuilder, x: number, e: number): void {
  const panel = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number): void => {
    const p = x + e * proud;
    m.facets(mat, [[p, y0, z0], [p, y0, z1], [p, y1, z1], [p, y0, z0], [p, y1, z1], [p, y1, z0]], [e, 0, 0]);
  };
  m.scope("end wall", () => {
    panel("endBlack", -1.3, 1.3, 0.62, 3.9, 0.004);
    const dome: Pt[] = [[-1.3, 3.9], [-1.12, 4.08], [-0.7, 4.155], [0, 4.185], [0.7, 4.155], [1.12, 4.08], [1.3, 3.9]];
    m.facets("endBlack", dome.slice(1, -1).flatMap((q, i) => [dome[0]!, q, dome[i + 2]!]).map(([z, y]): Vec3 => [x + e * 0.004, y, z]), [e, 0, 0]);
    panel("gangway", -0.5, 0.5, 1.0, 3.05, 0.008);
    panel("glass", -0.26, 0.26, 1.95, 2.8, 0.012);
    for (const z of [-1.05, 1.05]) panel("lampRing", z - 0.05, z + 0.05, 1.3, 1.4, 0.008);
  });
}

/** Everything the bodies carry besides the kit's own. X takes d behind the car's leading coupling plane. */
export function carFittings(m: MeshBuilder, X: At, car: KissCar, length: number, trucks: readonly number[]): void {
  const end = car === "end", e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) {
    m.scope("side paint", () => {
      const fields = fit(fieldsOf(car, length, -e * s > 0));
      // the lowered roof ends keep their own slate sides
      const [a, b] = [end ? JOIN - 0.006 : GAP + WELL.middle + WELL.ramp, length - GAP - (end ? WELL.end : WELL.middle) - WELL.ramp];
      if (!end) lay(m, X, s, fields, GAP + 0.001, a, 4.0999, 0.003);
      lay(m, X, s, fields, a, b, CROWN, 0.003);
      lay(m, X, s, fields, b, length - GAP - 0.001, 4.0999, 0.003);
    });
    m.scope("arches", () => arches(m, X, s, trucks, end));
    marks(m, X, s, car, length);
  }
  endWall(m, X(length - 0.25), -e);
  if (!end) endWall(m, X(0.25), e);
  roof(m, X, car, length);
  underframe(m, X, car, trucks, length);
}

// ---------------------------------------------------------------------------
// the bogie (photo-sbb-rabe-511-driving-bogie.jpg between the wheels, the cabs' bogies at Weinfelden,
// Tossmuhle and St. Margrethen from outside): a swan-necked frame high over the axle boxes and deep in
// the middle, the body's lattice bracket over it, a tall upright damper, a red one, a long lying one

/** The swan neck's upper and lower edge ahead of the bogie's middle, [x, y]; the rear half mirrors it. */
const NECK_TOP: readonly Pt[] = [[0.4, 0.4], [0.62, 0.62], [0.86, 0.86], [1.5, 0.86], [1.71, 0.74]];
const NECK_LOW: readonly Pt[] = [[0.5, 0.19], [0.78, 0.44], [1.0, 0.68], [1.46, 0.68], [1.71, 0.56]];

export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 14, half = BOGIE.half, r = BOGIE.r, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(5, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const mirror = (p: readonly Pt[]): Ring => [...[...p].reverse().map(([x, y]): Pt => [xc - x, y]), ...p.map(([x, y]): Pt => [xc + x, y])];
      plate(m, "bogieFrame", mirror(NECK_TOP), mirror(NECK_LOW), ...side(s, 0.9, 1.12));
      for (const w of [-1, 1]) {
        const x = xc + w * half, at = (a: number, b: number): [number, number] => [Math.min(x + w * a, x + w * b), Math.max(x + w * a, x + w * b)];
        m.scope("axle box", () => {
          extrude(m, "bogieFrame", "z", ngon(8, 0.235, Math.PI / 8, x, ay), side(s, 0.86, 1.15));
          extrude(m, "boxLid", "z", ngon(8, 0.14, Math.PI / 8, x, ay), side(s, 1.15, 1.2));
          // the rubber spring up to the frame, the arm back to the neck
          block(m, "rubberSpring", x - 0.15, x + 0.15, 0.6, 0.679, ...side(s, 0.93, 1.1));
          block(m, "bogieFrame", ...at(-0.56, -0.18), 0.38, 0.54, ...side(s, 0.94, 1.08));
        });
        // the guard iron and sand pipe toward the end, the brake's caliper at the wheel's rim
        block(m, "bogieFrame", ...at(0.36, 0.46), 0.18, 0.6, ...side(s, 0.88, 1.02));
        block(m, "boxLid", ...at(-0.62, -0.48), 0.36, 0.66, ...side(s, 0.66, 0.88));
      }
      // the lattice bracket under the body
      m.scope("bracket", () => {
        const bar = (a: Pt, b: Pt, w: number): void => {
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w * 0.5, ny = ((b[0] - a[0]) / l) * w * 0.5;
          plate(m, "bracket", [[xc + a[0] + nx, a[1] + ny], [xc + b[0] + nx, b[1] + ny]], [[xc + a[0] - nx, a[1] - ny], [xc + b[0] - nx, b[1] - ny]], ...side(s, 1.17, 1.27));
        };
        bar([-0.95, 1.055], [0.2, 1.055], 0.07); bar([-0.95, 1.03], [-0.86, 0.74], 0.06); bar([-0.86, 0.75], [0.2, 0.9], 0.065);
        bar([-0.6, 0.79], [-0.42, 1.03], 0.05); bar([-0.42, 1.03], [-0.2, 0.84], 0.05); bar([0.2, 0.86], [0.2, 1.085], 0.1);
        plate(m, "bracket", [[xc - 0.94, 1.06], [xc - 1.1, 0.92], [xc - 1.15, 0.66], [xc - 1.1, 0.44]], [[xc - 0.9, 1.0], [xc - 1.05, 0.88], [xc - 1.1, 0.66], [xc - 1.05, 0.46]], ...side(s, 1.17, 1.27));
      });
      m.scope("damper", () => {
        const z = s * 1.21;
        m.rod("damperG", [xc + 0.34, 0.34, z], [xc + 0.34, 0.98, z], 0.05, 6);
        block(m, "bogieFrame", xc + 0.27, xc + 0.41, 0.26, 0.36, ...side(s, 1.1, 1.27));
        block(m, "bracket", xc + 0.27, xc + 0.43, 0.94, 1.09, ...side(s, 1.15, 1.28));
        m.rod("damperRed", [xc + 0.12, 0.3, z], [xc + 0.06, 0.56, z], 0.034, 6);
        m.rod("damperG", [xc - 0.2, 0.47, z], [xc - 0.72, 0.56, z], 0.062, 6);
        m.rod("steel", [xc - 0.72, 0.56, z], [xc - 1.06, 0.61, z], 0.035, 6);
        block(m, "bogieFrame", xc - 0.27, xc - 0.1, 0.28, 0.66, ...side(s, 1.1, 1.25));
      });
    }
    // across the bogie: the deep transoms, the traction motors with their gear cases beside the wheels
    block(m, "bogieFrame", xc - 0.42, xc + 0.42, 0.24, 0.62, -0.92, 0.92);
    for (const w of [-1, 1]) {
      const x = xc + w * (half - 0.52), mo = ngon(8, 0.25, 0, x, 0.52);
      m.sweep("motor", "z", mo, -0.36, mo, 0.36);
      block(m, "bogieFrame", Math.min(x, x + w * 0.62), Math.max(x, x + w * 0.62), 0.24, 0.66, 0.361, 0.6);
      block(m, "bogieFrame", xc + w * half - 0.3, xc + w * half + 0.3, 0.7, 0.84, -0.9, 0.9);
    }
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.prism("rubberSpring", ngon(8, 0.33, 0, xc, s * 0.86), 0.621, 0.72);
      m.loft("rubberSpring", ngon(8, 0.3, 0, xc, s * 0.86), 0.72, ngon(8, 0.34, 0, xc, s * 0.86), 0.999, true);
    }
  });
}
