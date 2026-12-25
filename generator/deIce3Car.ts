// The ICE 3's cars behind the nose (deIce3Nose.ts): the plug doors with their tall oval windows, the glazed
// band and its panes, the white ledge over the grey belly with its louvres and bogie openings, the marks and
// numbers, the roof's air conditioning, and the pantograph car's dome and well, which the CRH3C kept
// (cnCrh3cCar.ts `well`). Places on the end car are read with the cameras fitted to the photographs of units
// 304 (403 004-5) and 4651 (right side) and along unit 4604 (left side); those on the intermediate cars along
// 4604 and the train at the Dernbach tunnel (assets/db-ice3/SOURCES.md). Body d runs from the coach body's
// front end, the end car's 7.75 m behind its tip, an intermediate car's 0.25 m behind its coupling plane.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LeafShape } from "./usTransit.ts";
import { sideLettering, type SliceBody } from "./sliceBody.ts";
import { cutSkin, HOLE, putSkin, type At, type Field } from "./cnCrh380clSkin.ts";
import { drawBay, drawFloor } from "./cnCrh380clNose.ts";
import { box, paint as paintSide, pantographGear, rect, well } from "./cnCrh3cCar.ts";
import { BAND, BODY, DB_MARK, JOIN, NARROW, skirtAt, yawDamper } from "./deIce3Nose.ts";

const tip = (a: number, b: number): Pt => [Math.round((a - JOIN) * 1e4) / 1e4, Math.round((b - JOIN) * 1e4) / 1e4];
/** An intermediate car's body between the joints. */
export const MID_BODY = 24.775 - 0.5;

// ---------------------------------------------------------------------------
// doors and windows

/** The doors: sill, the leaf's head at the shoulder, and its kit window, inside the oval pane; the leaf's top over the shoulder, up to DOOR_TOP, is drawn on the roof's arc. */
export const DOOR: readonly [number, number, number, number] = [0.99, 3.1, 2.25, 2.7];
const DOOR_TOP = 3.53;
export const DOOR_W = 1.1;
/** The leaf's window, twice as tall as wide with round ends (from the leaf's edge): 0.63 m by 1.06 m over its silver ring, 0.55 m by 0.98 m of glass. */
const oval = (hw: number, y0: number, y1: number, n = 8): Pt[] => {
  const out: Pt[] = [];
  for (const [yc, up] of [[y1 - hw, 1], [y0 + hw, -1]] as const) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; out.push([DOOR_W / 2 + up * Math.cos(a) * hw, yc + up * Math.sin(a) * hw]); }
  return out;
};
export const DOOR_OVAL: readonly LeafShape[] = [
  { mat: "rubber", inner: true, pts: oval(0.325, 1.945, 3.015) },
  { mat: "ringSilver", inner: true, pts: oval(0.31, 1.96, 3.0), proud: 0.0145 },
  { mat: "glass", inner: true, pts: oval(0.272, 1.995, 2.965), proud: 0.0185 },
];
export const END_DOOR: Pt = tip(7.96, 9.06);
export const MID_DOORS: readonly Pt[] = [[0.42, 1.52], [MID_BODY - 1.52, MID_BODY - 0.42]];

/** The glazed band: wide panes and the narrow ones over the pillars, flush in their dark field. */
export const PANE_Y: Pt = [1.985, 2.765];
export const FIELD_Y: Pt = [1.952, 2.797];
const END_FIELD: Pt = tip(9.84, 23.02), MID_FIELD: Pt = [4.42, 22.45];
const panesOf = (edges: readonly number[]): Pt[] => edges.slice(1).map((d, i): Pt => [Math.round((edges[i]! + 0.018) * 1e4) / 1e4, Math.round((d - 0.018) * 1e4) / 1e4]);
export const END_WINDOWS: readonly Pt[] = panesOf([9.86, 11.45, 11.93, 13.47, 13.98, 15.58, 16.1, 17.65, 18.2, 19.72, 20.22, 21.76, 22.28, 23.0].map((d) => d - JOIN));
export const MID_WINDOWS: readonly Pt[] = panesOf([4.44, 6.03, 6.49, 8.08, 8.54, 10.13, 10.59, 12.18, 12.64, 14.23, 14.69, 16.28, 16.74, 18.33, 18.79, 20.38, 20.84, 22.43]);
export const SIDE_FIELDS = {
  end: [{ mat: "darkField", pts: box(END_FIELD, FIELD_Y) }],
  middle: [{ mat: "darkField", pts: box(MID_FIELD, FIELD_Y) }],
};
/** The pantograph's centre on its car, behind the end toward the train's middle, and the floor of its well. */
export const PANTOGRAPH = MID_BODY - 4.45;

// ---------------------------------------------------------------------------
// the side as a folded sheet, the skirts

const SKIRT_COLS: readonly number[] = [0, 0.5, 1, 1.5, 2];
const flat = (v: number, d: number): Vec3 => { const p = skirtAt(v, JOIN); return [d, p[1], p[2]]; };
const arcAt = (k: number): Pt => { const a = (k / BODY.arc) * (Math.PI / 2), q = 2 / BODY.roofPower; return [BODY.S + (BODY.C - BODY.S) * Math.sin(a) ** q, BODY.W * BODY.lean * Math.max(0, Math.cos(a)) ** q]; };
/** The side by height [y, half width]: the skirt from its edge to the ledge, the body over it, the roof's facets. */
const SIDE: readonly Pt[] = [
  ...SKIRT_COLS.map((v): Pt => { const p = skirtAt(v, JOIN); return [v === 0 ? BODY.A - 0.002 : p[1], p[2]]; }).reverse(),
  [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean], ...[1, 2, 3, 4, 5, 6, 7].map(arcAt),
];
export const paint = (m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void => paintSide(m, X, s, mat, poly, proud, SIDE);
/** The roof's height z out from the middle. */
export const roofY = (z: number): number => BODY.S + (BODY.C - BODY.S) * Math.max(0, 1 - (z / (BODY.W * BODY.lean)) ** BODY.roofPower) ** (1 / BODY.roofPower);

/** The skirt's chart place v at height y. */
const vAt = (y: number): number => { let [a, b] = [0, 2]; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (flat(c, 0)[1] > y) a = c; else b = c; } return (a + b) / 2; };
/** The ledge's white sheet ends here; under it the belly is grey and open round the bogies. */
const BELLY_Y = 0.725;
/** An opening round a bogie [v, d from its centre]: a little longer toward the car's middle (d > 0). */
const CUT: readonly Pt[] = [[2.06, -1.6], [vAt(BELLY_Y), -1.6], [vAt(BELLY_Y), 2.05], [2.06, 2.05]];
const BAY: Pt = [-1.68, 2.13];

export function skirts(m: MeshBuilder, X: At, length: number, trucks: readonly number[]): void {
  m.scope("skirts", () => {
    const bays = trucks.map((c) => {
      const e = c < length / 2 ? 1 : -1, at = CUT.map(([v, d]): Pt => [v, c + e * d]);
      return { cut: e > 0 ? at : [...at].reverse(), d: (e > 0 ? [c + BAY[0], c + BAY[1]] : [c - BAY[1], c - BAY[0]]) as Pt };
    });
    const rows = [0, ...bays.flatMap((b) => b.d), length].sort((a, b) => a - b), v = vAt(BELLY_Y);
    const fields: Field[] = [...bays.map((b): Field => ({ mat: HOLE, outline: b.cut })), { mat: "belly", outline: [[v, -1], [2.01, -1], [2.01, length + 1], [v, length + 1]] }];
    putSkin(m, X, cutSkin({ rows, cols: () => SKIRT_COLS, at: flat }, "white", fields), () => 0.62);
    for (const b of bays) drawBay(m, X, flat, rows, b.cut, b.d);
    let from = 0;
    for (const [a, b] of [...bays.map((q) => q.d), [length, length] as Pt]) { if (a > from) drawFloor(m, X, flat, [from, a]); from = b; }
    // the skirts' open ends at the joints
    const e = Math.sign(X(0) - X(1));
    for (const [d, w] of [[0, 1], [length, -1]] as const) for (let i = 0; i + 1 < SKIRT_COLS.length; i++) {
      const a = flat(SKIRT_COLS[i]!, d), b = flat(SKIRT_COLS[i + 1]!, d), on = (p: Vec3, s: number): Vec3 => [X(d > 0 ? d - 0.004 : 0.004), Math.min(p[1], BODY.B), s * p[2]];
      if (d > 0 || length === MID_BODY) m.facets("under", [on(a, 1), on(a, -1), on(b, -1), on(a, 1), on(b, -1), on(b, 1)], [w * e, 0, 0]);
    }
  });
}

/** What the skirts carry: the line under the body, the ledge's joints and fasteners, the belly's joints, its black louvres and the slits by the door. */
export function skirtMarks(m: MeshBuilder, X: At, s: number, length: number, k: { joints: readonly number[]; seams: readonly number[]; louvres: readonly Pt[]; slits: readonly number[] }): void {
  paint(m, X, s, "hatchSeam", rect(0, length, 0.945, 0.957), 0.005);
  for (const d of k.joints) {
    paint(m, X, s, "hatchSeam", rect(d - 0.006, d + 0.006, BELLY_Y, 0.943), 0.005);
    for (const q of [-0.4, 0.4]) paint(m, X, s, "hatchSeam", rect(d + q - 0.013, d + q + 0.013, 0.86, 0.885), 0.006);
  }
  for (const d of k.seams) paint(m, X, s, "hatchSeam", rect(d - 0.006, d + 0.006, 0.305, BELLY_Y - 0.002), 0.005);
  for (const [a, b] of k.louvres) {
    paint(m, X, s, "louvreDark", rect(a, b, 0.36, 0.775), 0.007);
    for (let i = 1; i < 4; i++) paint(m, X, s, "hatchSeam", rect(a + 0.03, b - 0.03, 0.36 + i * 0.104 - 0.006, 0.36 + i * 0.104 + 0.006), 0.011);
  }
  for (const d of k.slits) paint(m, X, s, "louvreDark", rect(d, d + 0.17, 0.34, 0.6), 0.006);
}

// ---------------------------------------------------------------------------
// marks

/** The small DB mark in the stripe's gap, or the gap alone on the Dutch sets. */
function stripeGap(m: MeshBuilder, X: At, s: number, [a, b]: Pt, marked: boolean): void {
  m.scope("stripe gap", () => {
    paint(m, X, s, "white", rect(a, b, BAND[0] - 0.004, BAND[1] + 0.004), 0.005);
    if (!marked) return;
    const way = Math.sign(X(0) - X(1)) * s, dc = (a + b) / 2, yc = (BAND[0] + BAND[1]) / 2;
    for (const p of DB_MARK) paint(m, X, s, "red", p.map(([x, y]): Pt => [dc - way * x * 0.21, yc + y * 0.178]), 0.009);
  });
}

// ---------------------------------------------------------------------------
// roof

/** An air-conditioning unit from its front foot at d0: a short slope, the flat top, the long slope of dark slats to its rear; `way` -1 the other way round. */
function airUnit(m: MeshBuilder, X: At, d0: number, way = 1): void {
  const C = BODY.C, L = 4;
  // [from the front, height over the crown, half width of the top, of the foot]
  const S: ReadonlyArray<readonly [number, number, number, number]> = [[0, -0.02, 0.5, 0.62], [0.95, 0.265, 0.56, 0.86], [1.95, 0.28, 0.56, 0.88], [L, -0.02, 0.52, 0.66]];
  const on = (i: number, k: number, s: number): Vec3 => { const [d, h, t, f] = S[i]!, x = X(d0 + way * d); return k === 0 ? [x, C + h, 0] : k === 1 ? [x, C + h, s * t] : [x, roofY(f) - 0.03, s * f]; };
  m.scope("air unit", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < S.length; i++) for (let k = 0; k < 2; k++) {
        const [a, b, c, d] = [on(i, k, s), on(i + 1, k, s), on(i + 1, k + 1, s), on(i, k + 1, s)];
        m.facets("roofG", [a, b, c, a, c, d], [0, 1, k * s]);
      }
      // the slats on the rear slope, the joint across the top
      const slope = (t: number, w: number, lift: number): Vec3 => { const p = on(2, 1, s), q = on(3, 1, s); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + lift, s * w]; };
      const strip = (mat: string, t0: number, t1: number, w: number, lift: number): void => m.facets(mat, [slope(t0, 0, lift), slope(t1, 0, lift), slope(t1, w, lift), slope(t0, 0, lift), slope(t1, w, lift), slope(t0, w, lift)], [0, 1, 0]);
      strip("louvreDark", 0.06, 0.86, 0.46, 0.008);
      for (let i = 1; i < 7; i++) strip("roofG", 0.06 + i * 0.114 - 0.012, 0.06 + i * 0.114 + 0.012, 0.46, 0.016);
      const x = X(d0 + way * 1.45), w = 0.008;
      m.facets("hatchSeam", [[x - w, C + 0.279, 0], [x + w, C + 0.279, 0], [x + w, C + 0.279, s * 0.55], [x - w, C + 0.279, 0], [x + w, C + 0.279, s * 0.55], [x - w, C + 0.279, s * 0.55]], [0, 1, 0]);
    }
  });
}
/** The stubby aerials along the crown. */
export function aerials(m: MeshBuilder, X: At, places: readonly number[]): void {
  m.scope("aerials", () => {
    for (const d of places) {
      m.loft("wiperArm", ngon(6, 0.08, 0, X(d), 0), BODY.C - 0.03, ngon(6, 0.035, 0, X(d), 0), BODY.C + 0.05, false);
      m.loft("wiperArm", ngon(6, 0.035, 0, X(d), 0), BODY.C + 0.05, ngon(6, 0.015, 0, X(d), 0), BODY.C + 0.16, true);
    }
  });
}
/** The gutter over each door, and the leaf's head over the shoulder, on the roof's arc. */
export function gutters(m: MeshBuilder, X: At, s: number, doors: readonly Pt[]): void {
  m.scope("gutters", () => {
    for (const [a, b] of doors) {
      paint(m, X, s, "hatchSeam", rect(a - 0.25, b + 0.17, 3.555, 3.585), 0.02);
      paint(m, X, s, "white", rect(a + 0.05, b - 0.05, DOOR[1] - 0.034, DOOR[1] + 0.03), 0.014);
      for (const r of [rect(a, a + 0.05, DOOR[1], DOOR_TOP), rect(b - 0.05, b, DOOR[1], DOOR_TOP), rect(a + 0.05, b - 0.05, DOOR_TOP - 0.03, DOOR_TOP)]) paint(m, X, s, "rubber", r, 0.006);
      // the wide black seal down both edges
      for (const q of [a, b - 0.055]) paint(m, X, s, "rubber", rect(q, q + 0.055, DOOR[0], DOOR[1]), 0.031);
    }
  });
}
/** The low bar of the well going on over the next car's front: the CRH3C's walls and dome, shortened. */
export const halfWell = (X: At): At => (d) => X(d > 18.55 ? MID_BODY - d : 5.725 + (18.55 - d) * 0.36);

/** What a car's fittings know of it. */
export interface Ice3Car { readonly end: boolean; readonly length: number; readonly trucks: readonly number[] }
/** The end car's name over its first windows, and whether its sets carry the DB mark. */
export interface Ice3Owner { readonly name: string; readonly nameAt: number; readonly marked: boolean }

/** Everything the bodies carry besides the kit's own; `turned` an intermediate car standing the other way round; `roof` with the pantograph's well, the low half behind it, or neither. */
export function carFittings(m: MeshBuilder, b: SliceBody, X0: At, car: Ice3Car, owner: Ice3Owner, turned = false, roof: "well" | "half" | "plain" = "well"): void {
  const L = car.length, X: At = turned ? (d) => X0(L - d) : X0;
  // the end car's leading bogie stands under the nose, in a bay of its own
  const trucks = car.trucks.filter((d) => d > 0).map((d) => (turned ? L - d : d)).sort((p, q) => p - q);
  skirts(m, X, L, trucks);
  for (const d of trucks) yawDamper(m, X, d);
  const doors = car.end ? [END_DOOR] : roof === "well" ? MID_DOORS : [MID_DOORS[0]!];
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => {
    // the train's left side seen from its cab, or this car's own front
    const left = s * Math.sign(X(0) - X(1)) < 0;
    m.scope("skirt marks", () => skirtMarks(m, X, s, L, car.end
      ? { joints: [9.1, 11.86, 13.09, 16.97, 18.4].map((d) => d - JOIN), seams: [10.5, 12.5, 13.6, 16.4].map((d) => d - JOIN), louvres: left ? [tip(9.15, 10.08), tip(10.25, 10.9), tip(11.07, 12.09), tip(16.7, 17.9)] : [tip(9.32, 10.36), tip(17.15, 18.28), tip(19.35, 20.08)], slits: [8.02, 8.36, 8.7].map((d) => d - JOIN) }
      : { joints: [6.6, 9.2, 11.8, 14.6, 17.6], seams: [7.4, 9.8, 12.2, 14.4], louvres: left ? [[15.45, 16.35], [16.55, 17.45], [17.6, 18.5]] : [[5.75, 6.75], [16.9, 17.9]], slits: [11.0, 11.34, 11.68] }));
    gutters(m, X, s, doors);
    // the step's bar under the door
    if (car.end) m.rod("ringSilver", [X(8.05 - JOIN), 0.66, s * 1.455], [X(9.15 - JOIN), 0.66, s * 1.455], 0.017, 6);
    stripeGap(m, X, s, car.end ? (owner.marked ? tip(11.4, 12.02) : tip(11.26, 12.13)) : [4.5, 5.12], owner.marked);
    // the small signs behind the doors: the opener's column in the stripe, the red ones on the pillar beside the window
    m.scope("door signs", () => {
      for (const [p, q] of car.end ? [END_DOOR] : [MID_DOORS[0]!]) {
        paint(m, X, s, "hatchSeam", rect(q + 0.1, q + 0.14, 1.55, 1.7), 0.006);
        // the red signs of the first class cars on the pillar before the window
        if (car.end && owner.marked) { paint(m, X, s, "red", rect(q + 0.41, q + 0.6, 2.36, 2.78), 0.006); paint(m, X, s, "white", rect(q + 0.44, q + 0.57, 2.55, 2.58), 0.01); }
        paint(m, X, s, "cabMask", rect(q + 0.1, q + 0.16, 1.3, 1.46), 0.006);
        paint(m, X, s, "cabMask", rect(p + 0.12, p + 0.15, BAND[0] + 0.03, BAND[1] - 0.03), 0.016);
      }
    });
    if (car.end) {
      // the class figure on its narrow pane, the set's name over the band
      sideLettering(m, b, X0, s, "1", 11.69 - JOIN, 2.4, 0.3, "white", 0.026, 0.05);
      sideLettering(m, b, X0, s, owner.name, owner.nameAt - JOIN, 2.97, 0.17, "grey", 0.007, 0.018);
    }
    // the pale plates over the shoulder beside the roof units
    paint(m, X, s, "louvreBar", car.end ? rect(22.9 - JOIN, 23.9 - JOIN, 3.5, 3.64) : rect(1.2, 2.3, 3.62, 3.71), 0.006);
  });
  m.scope("roof", () => {
    if (car.end) {
      airUnit(m, X, 21.1 - JOIN);
      aerials(m, X, [7.9].map((d) => d - JOIN));
      return;
    }
    if (roof === "half") { m.scope("half well", () => well(m, halfWell(X), NARROW)); airUnit(m, X, MID_BODY - 4.35); return; }
    airUnit(m, X, 0.35);
    if (roof === "plain") { airUnit(m, X, MID_BODY - 4.35); return; }
    well(m, X, NARROW);
    pantographGear(m, X);
  });
}
