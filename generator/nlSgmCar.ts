// The NS SGM's cars behind the cab (nlSgmFace.ts): the paint, windows' bands and inscriptions of the
// sides, the cab door, the steps, the roof equipment, the cases under the floor and the bogies, from the
// photographs in assets/ns-sgm/SOURCES.md. End cars are measured by d behind the tip of a 25.53 m body,
// the middle car from its front end, 26.3 m long; both are scaled onto the model's bodies here.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { crownPane, halfSlice, sideAt, sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { edgeAt } from "./seriesCab.ts";
import { CROWN, FLOOR, JOIN, REACH, SHOULDER, SWEEP } from "./nlSgmFace.ts";
import { emblem } from "./nlSngFace.ts";

type At = (d: number) => number;
export const END_LENGTH = 26.1;
export const MID_LENGTH = 26.5;
/** A measured position on the end car, and one on the middle car, as d behind the body's own front end. */
export const at = (p: number): number => (p * (END_LENGTH - REACH - 0.25)) / 25.53 - JOIN;
export const mid = (p: number): number => (p * (MID_LENGTH - 0.5)) / 26.3;

/** Double doors 1.34 m wide (their front edges), the panes 1.25 m wide in two groups, the first class ones 1.42 m. */
export const DOOR_W = 1.34;
export const END_DOORS: readonly number[] = [3.135, 13.785, 22.68];
export const END_PANES: ReadonlyArray<readonly number[]> = [[5.16, 6.87, 8.53, 10.21, 11.91], [15.79, 17.48, 19.17, 20.83]];
export const MIDDLE_DOORS: readonly number[] = [6.42, 22.85];
/** The door the SGMm's revision added in place of a window. */
export const REVISED_DOOR = 14.1;
export const MIDDLE_FIRST: ReadonlyArray<readonly number[]> = [[2.25, 4.25], [8.35, 10.35, 12.35]];
export const MIDDLE_SECOND: readonly number[] = [16.08, 17.77, 19.46, 21.15];
export const MIDDLE_FIFTH = 14.39;
export const FIRST_W = 1.42;
export const PANE_W = 1.25;
/** The panes' frames, and the band round a group of them. */
export const WINDOW: readonly [number, number] = [1.945, 2.92];
/** The bogies (their middles), and the pantograph's foot. */
export const BOGIES: readonly [number, number] = [3.25, 21.75];
export const MIDDLE_BOGIES: readonly [number, number] = [3.95, 22.35];
export const PANTOGRAPH = 21.6;

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];

// ---------------------------------------------------------------------------
// the sides

/** A rounded frame's outline as triangles: the ring between it and the same `w` further in, or with w 0 its face. */
function roundRect(d0: number, d1: number, y0: number, y1: number, r: number, w = 0): Pt[] {
  const ring = (g: number): Pt[] => {
    const q = Math.max(0.005, r - g), out: Pt[] = [];
    for (const [cx, cy, a0] of [[d1 - g - q, y1 - g - q, 0], [d0 + g + q, y1 - g - q, 1], [d0 + g + q, y0 + g + q, 2], [d1 - g - q, y0 + g + q, 3]] as const)
      for (let j = 0; j <= 3; j++) { const a = ((a0 + j / 3) * Math.PI) / 2; out.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
    return out;
  };
  const o = ring(0), out: Pt[] = [];
  if (!w) { for (let i = 1; i + 1 < o.length; i++) out.push(o[0]!, o[i]!, o[i + 1]!); return out; }
  const n = ring(w);
  for (let i = 0; i < o.length; i++) { const j = (i + 1) % o.length; out.push(o[i]!, o[j]!, n[j]!, o[i]!, n[j]!, n[i]!); }
  return out;
}

/** Lettering from its left end at d on side s, reading left to right from outside. */
function letters(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, stroke: number): void {
  const dir = Math.sign(X(0) - X(1));
  sideDecal(m, b, X, s, mat, strokeText(text, 0, y, h, w, h * 0.16, false, stroke).map(([u, v]): Pt => [d - dir * s * u, v]), 0.006);
}
/** `text` on the side centred at d. */
function centred(m: MeshBuilder, b: SliceBody, X: At, s: number, mat: string, text: string, d: number, y: number, h: number, w: number, stroke: number): void {
  const dir = Math.sign(X(0) - X(1));
  letters(m, b, X, s, mat, text, d + (dir * s * strokeWidth(text, w, h * 0.16)) / 2, y, h, w, stroke);
}

/** The cab door behind the cab's joint: its rounded outline, narrow window, rails, rain strip and ladder. */
function cabDoor(m: MeshBuilder, b: SliceBody, X: At, s: number, modern: boolean): void {
  const seam = modern ? "seam" : "seamY";
  sideDecal(m, b, X, s, seam, roundRect(at(1.745), at(2.285), 1.215, 3.09, 0.12, 0.016), 0.005);
  sideDecal(m, b, X, s, "rubber", roundRect(at(1.85), at(2.215), 2.33, 2.87, 0.13), 0.006);
  sideDecal(m, b, X, s, "glass", roundRect(at(1.885), at(2.18), 2.365, 2.835, 0.1), 0.01);
  sidePanel(m, b, X, s, "rubber", at(1.79), at(1.83), 1.95, 2.07, 0.012, 0.02);
  for (const p of [1.67, 2.385]) {
    sideDecal(m, b, X, s, "recess", rect(at(p) - 0.022, at(p) + 0.022, 1.24, 2.53), 0.004);
    const foot = sideAt(b, at(p), 1.28, s), head = sideAt(b, at(p), 2.49, s);
    m.rod("rail", [X(at(p)), 1.28, foot.z + s * 0.035], [X(at(p)), 2.49, head.z + s * 0.035], 0.014, 4);
  }
  sidePanel(m, b, X, s, modern ? "white" : "yellow", at(1.72), at(2.31), 3.125, 3.145, 0.03, 0.04);
  m.scope("ladder", () => {
    const z = s * 1.335;
    for (const p of [1.86, 2.2]) m.rod("ladder", [X(at(p)), 0.95, z], [X(at(p)), 0.36, z - s * 0.03], 0.02, 4);
    for (const y of [0.4, 0.62]) block(m, "step", Math.min(X(at(1.84)), X(at(2.22))), Math.max(X(at(1.84)), X(at(2.22))), y, y + 0.03, ...side(s, 1.22, 1.38));
  });
}

/** The dark well under a door and its board; over a bogie a `ladder`, the lower tread on its hangers. */
function steps(m: MeshBuilder, b: SliceBody, X: At, s: number, d0: number, ladder: boolean): void {
  const d1 = d0 + DOOR_W, x = (p: number, q: number): [number, number] => [Math.min(X(p), X(q)), Math.max(X(p), X(q))];
  sidePanel(m, b, X, s, "recess", d0 + 0.02, d1 - 0.02, 0.972, 1.052, 0.005, 0.02);
  block(m, "step", ...x(d0 - 0.06, d1 + 0.06), 0.885, 0.915, ...side(s, 1.25, 1.47));
  if (!ladder) return;
  block(m, "step", ...x(d0 + 0.04, d1 - 0.04), 0.575, 0.605, ...side(s, 1.2, 1.44));
  for (let i = 0; i < 3; i++) { const p = d0 + 0.1 + (i * (DOOR_W - 0.2)) / 2; m.rod("ladder", [X(p), 0.9, s * 1.4], [X(p), 0.59, s * 1.4], 0.016, 4); }
}

/** The paint, inscriptions and steps of one side. */
export function sideOf(m: MeshBuilder, b: SliceBody, X: At, end: boolean, s: number, modern: boolean, number: string): void {
  const p = end ? at : mid, groups = end ? END_PANES : [...MIDDLE_FIRST, MIDDLE_SECOND];
  const doors = end ? END_DOORS : modern ? [MIDDLE_DOORS[0]!, REVISED_DOOR, MIDDLE_DOORS[1]!] : MIDDLE_DOORS;
  const wide = (g: number): number => (!end && g < 2 ? FIRST_W : PANE_W);
  const span = (g: number): readonly [number, number] => { const q = groups[g]!; return [p(q[0]!), p(q[q.length - 1]! + wide(g))]; };
  m.scope("steps", () => { for (const d of doors) steps(m, b, X, s, p(d), d !== END_DOORS[1] && d !== REVISED_DOOR); });
  m.scope("hem", () => {
    // the skirt's thin edge below the body's floor
    const z = s * 1.352;
    block(m, "skirtEdge", Math.min(X(0.005), X(b.length)), Math.max(X(0.005), X(b.length)), 0.876, FLOOR + 0.02, Math.min(z, z - s * 0.03), Math.max(z, z - s * 0.03));
  });
  if (modern) {
    m.scope("window bands", () => {
      // each group's panes stand in one blue band
      groups.forEach((_, g) => { const [a, e] = span(g); sideDecal(m, b, X, s, "bandBlue", roundRect(a - 0.045, e + 0.045, WINDOW[0] - 0.018, WINDOW[1] + 0.018, 0.08), 0.003); });
    });
    m.scope("lines", () => {
      const [a, e] = span(end ? 1 : 2);
      for (const y of [1.855, 3.03]) sideDecal(m, b, X, s, "lineBlue", rect(a, e, y - 0.016, y + 0.016), 0.004);
    });
    m.scope("class figures", () => {
      for (const [d, t] of end ? [[8.32, "2"], [11.67, "2"], [18.94, "2"]] as const : [[3.96, "1"], [10.06, "1"], [17.55, "2"], [20.93, "2"]] as const)
        centred(m, b, X, s, "white", t, p(d), 2.55, 0.3, 0.15, 0.05);
    });
    m.scope("logo", () => {
      // the emblem and "Sprinter" right of it, 2.6 m together, under the group ahead of the last but one door
      const dir = Math.sign(X(0) - X(1)), c = p(end ? 8.31 : 19.3), left = c + dir * s * 1.285;
      sideDecal(m, b, X, s, "logoBlue", emblem(0.84).map(([u, v]): Pt => [left - dir * s * (u + 0.42), v + 1.7]), 0.006);
      letters(m, b, X, s, "logoBlue", "Sprinter", left - dir * s * 1.04, 1.6, 0.2, 0.135, 0.034);
    });
  } else {
    m.scope("logo", () => { if (end) sideDecal(m, b, X, s, "lettering", emblem(1.0).map(([u, v]): Pt => [at(5.81) - Math.sign(X(0) - X(1)) * s * u, v + 1.45]), 0.006); });
    m.scope("number", () => centred(m, b, X, s, "lettering", number, p(end ? 10.77 : 13.1), 1.41, 0.15, 0.085, 0.022));
    m.scope("class figures", () => { for (const [d, t] of end ? [[4.8, "2"], [15.45, "2"]] as const : [[1.95, "1"], [8.05, "1"], [15.86, "2"]] as const) centred(m, b, X, s, "lettering", t, p(d), 2.5, 0.2, 0.11, 0.032); });
  }
  m.scope("sashes", () => {
    // the opening upper lights' rail across the panes, every second one on the SGMm
    groups.forEach((g, k) => g.forEach((d, i) => { if (!modern || i % 3 === 1) sideDecal(m, b, X, s, modern ? "black" : "rail", rect(p(d) + 0.06, p(d + wide(k)) - 0.06, modern ? 2.5 : 2.45, modern ? 2.525 : 2.475), 0.016); }));
  });
  if (!end) {
    // the narrow window by the rear end, the blind panel by the front one on the left side
    m.scope("end window", () => {
      sideDecal(m, b, X, s, "rubber", roundRect(mid(25.24), mid(25.6), WINDOW[0], WINDOW[1], 0.07), 0.006);
      sideDecal(m, b, X, s, "glass", roundRect(mid(25.24) + 0.035, mid(25.6) - 0.035, WINDOW[0] + 0.035, WINDOW[1] - 0.035, 0.05), 0.01);
      if (s < 0) sideDecal(m, b, X, s, "seam", roundRect(mid(1.0), mid(1.45), WINDOW[0], WINDOW[1], 0.07, 0.015), 0.004);
    });
    return;
  }
  m.scope("cab door", () => cabDoor(m, b, X, s, modern));
  m.scope("side vent", () => {
    // the grille over the first group of windows
    const [a, e] = [at(7.02), at(modern ? 7.98 : 7.72)];
    sidePanel(m, b, X, s, modern ? "ventBrown" : "ventGrey", a, e, 3.055, 3.27, 0.008, 0.02);
    for (let i = 1; i < 5; i++) sideDecal(m, b, X, s, "seam", rect(a + 0.03, e - 0.03, 3.055 + i * 0.043, 3.065 + i * 0.043), 0.012);
  });
  m.scope("cab joint", () => sideDecal(m, b, X, s, modern ? "seam" : "seamY", rect(0.004, 0.016, 1.01, modern ? 3.0 : 3.29), 0.005));
}
/** The SGMm's blue over the front's curve, carried on behind the cab's joint to the roof's edge: its corner first. */
export const SWEEP_FIELD: Pt[] = [[-0.002, SHOULDER], [-0.002, edgeAt(SWEEP, JOIN)], ...SWEEP.filter(([d]) => d > JOIN).map(([d, y]): Pt => [d - JOIN, y])];

// ---------------------------------------------------------------------------
// the roof

/** The roof's own fields and equipment; `lead` the car under the pantograph. */
export function roof(m: MeshBuilder, b: SliceBody, X: At, end: boolean, modern: boolean, lead: boolean): void {
  const p = end ? at : mid;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("roof hatches", () => {
    // the intakes on the roof's shoulders, beside the doors
    for (const [d0, d1] of end ? [[3.12, 4.42], [4.98, 6.36], [13.9, 15.1], [20.75, 21.95], [22.6, 23.95]] as const : [[5.0, 6.2], [6.8, 8.0], [21.2, 22.4], [23.0, 24.2]] as const)
      for (const s of [1, -1]) crownPane(m, b, X, s, "hatch", [p(d0), p(d1)], [1.0, 1.322], 0.005);
  });
  if (!end) {
    m.scope("roof equipment", () => {
      for (const d of [4.4, 9.9, 15.4, 20.9]) {
        const ring = (g: number): Ring => { const [a, e] = [Math.min(X(mid(d)), X(mid(d + 1.1))) + g, Math.max(X(mid(d)), X(mid(d + 1.1))) - g]; return [[a, g - 0.42], [a, 0.42 - g], [e, 0.42 - g], [e, g - 0.42]]; };
        m.loft("equip", ring(0), CROWN - 0.05, ring(0.1), CROWN + 0.13);
      }
    });
    return;
  }
  const post = (d: number, z: number): void => {
    m.rod("insulator", [X(d), CROWN - 0.12, z], [X(d), 4.07, z], 0.035, 6);
    m.rod("insulator", [X(d), 3.96, z], [X(d), 4.02, z], 0.062, 6);
  };
  if (modern) m.scope("air conditioning", () => {
    // the driver's unit: a box on a low frame, dark grilles in its sides
    cube("equipDark", at(3.95), at(5.1), CROWN - 0.1, 3.95, -0.5, 0.5);
    const pts: Pt[] = [[3.98, 3.94], [5.07, 3.94], [5.07, 4.26], [4.06, 4.26]];
    m.slab("equip", pts.map(([d, y]): Vec3 => [X(at(d)), y, 0.57]), [0, 0, -1.14]);
    for (const s of [1, -1]) cube("grille", at(4.32), at(5.02), 3.98, 4.22, ...side(s, 0.568, 0.58));
  });
  m.scope("leads", () => {
    // the cables between the cab's roof and the resistors, low on their posts
    const d0 = modern ? 5.3 : 4.3;
    for (const s of [1, -1]) { m.rod("cable", [X(at(d0)), 4.0, s * 0.34], [X(at(7.2)), 4.0, s * 0.34], 0.02, 5); post(at(d0 + 0.1), s * 0.34); post(at(6.7), s * 0.34); }
    cube("equipDark", at(5.55), at(6.45), CROWN - 0.08, 3.97, -0.22, 0.22);
  });
  m.scope("resistors", () => {
    // the starting resistors: one long slatted hood, open at its front over the contactors, banks of grids
    // behind, struts leaning out from its edges to the grey fairings
    const d0 = 7.0, d1 = 16.9, g0 = 8.1, n = 8, w = (d1 - g0) / n;
    m.slab("equipDark", ([[d0, 4.14], [d0, 4.17], [d1, 4.17], [d1, 4.14]] as Pt[]).map(([d, y]): Vec3 => [X(at(d)), y, 0.56]), [0, 0, -1.12]);
    cube("equipDark", at(d0 + 0.5), at(d1), CROWN - 0.14, 3.92, -0.74, 0.74);
    cube("grid", at(d0 + 0.7), at(g0 - 0.1), 3.92, 4.05, -0.42, 0.42);
    for (let i = 0; i < n; i++) {
      cube("grid", at(g0 + i * w + 0.06), at(g0 + (i + 1) * w - 0.06), 3.92, 4.139, -0.5, 0.5);
      for (const s of [1, -1]) m.rod("strut", [X(at(g0 + i * w + 0.1)), 3.86, s * 0.82], [X(at(g0 + i * w + 0.1)), 4.15, s * 0.565], 0.018, 4);
    }
    for (const s of [1, -1]) {
      m.rod("strut", [X(at(d0 + 0.05)), 3.82, s * 0.62], [X(at(d0 + 0.05)), 4.15, s * 0.53], 0.018, 4);
      cube("equip", at(7.95), at(lead ? 24.0 : 18.6), 3.76, 4.0, ...side(s, 0.862, 0.892));
    }
  });
  if (!lead) return;
  // the pantograph's plinth in the crown's own grey
  m.scope("plinth", () => cube("crownG", at(PANTOGRAPH) - 1.6, at(PANTOGRAPH) + 1.6, CROWN - 0.06, CROWN + 0.05, -0.85, 0.85));
  m.scope("roof line", () => {
    // the lead from the pantograph's foot to the resistors
    m.rod("cable", [X(at(16.95)), 4.05, 0.3], [X(at(PANTOGRAPH - 1.1)), 4.05, 0.3], 0.02, 5);
    for (const d of [17.5, 19.9]) post(at(d), 0.3);
    cube("equipDark", at(18.0), at(19.4), CROWN - 0.1, 4.02, -0.55, 0.1);
  });
}

// ---------------------------------------------------------------------------
// under the floor

/** The cases hung between the bogies on a spine that leaves no daylight under the floor. */
export function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const p = end ? at : mid;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(p(d0)), X(p(d1))), Math.max(X(p(d0)), X(p(d1))), y0, y1, z0, z1);
  cube("under", end ? 5.5 : 6.2, end ? 19.5 : 20.1, 0.6, FLOOR + 0.01, -0.95, 0.95);
  const cases: ReadonlyArray<readonly [number, number, number]> = end
    ? [[6.75, 7.85, 0.5], [8.15, 8.75, 0.43], [9.3, 10.2, 0.52], [10.3, 12.5, 0.42], [12.8, 14.6, 0.4], [14.95, 15.6, 0.42], [15.7, 17.75, 0.44], [18.1, 19.2, 0.52]]
    : [[6.6, 8.2, 0.5], [8.6, 10.9, 0.42], [11.4, 13.0, 0.46], [15.6, 17.4, 0.42], [17.7, 19.6, 0.5]];
  cases.forEach(([d0, d1, y], i) => m.scope(`case ${i + 1}`, () => {
    cube(i % 3 === 1 ? "caseDark" : "case", d0, d1, y, FLOOR - 0.005, -1.24, 1.24);
    const n = Math.max(1, Math.round((d1 - d0) / 0.7)), w = (d1 - d0) / n;
    for (const s of [1, -1]) {
      // the lids' frames and the rail along their foot
      for (let k = 0; k < n; k++) cube(i % 3 === 1 ? "case" : "caseDark", d0 + k * w + 0.05, d0 + (k + 1) * w - 0.05, y + 0.06, FLOOR - 0.06, ...side(s, 1.24, 1.256));
      cube("caseDark", d0 - 0.03, d1 + 0.03, y - 0.025, y + 0.02, ...side(s, 1.1, 1.262));
    }
  }));
}

// ---------------------------------------------------------------------------
// the bogies: 2.5 m between the axles, 940 mm wheels

export const WHEELBASE = 2.5;
export const WHEEL_R = 0.47;
const HALF = WHEELBASE / 2, SIDES = 16;
/** The wheels stand on a flat of their sixteen sides. */
const AY = WHEEL_R * Math.cos(Math.PI / SIDES);

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, AY);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(SIDES, WHEEL_R, Math.PI / SIDES, x, AY), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, WHEEL_R * 0.8, 0, x, AY), side(s, 0.8, 0.816));
    }
  });
}
/** Half of a side frame from the bogie's middle to its end: dropped between the axles, over the springs at the end. */
const BEAM: ReadonlyArray<readonly [number, number]> = [[0, 0.72], [0.62, 0.72], [0.84, 0.86], [HALF + 0.42, 0.86], [HALF + 0.42, 0.7], [HALF - 0.3, 0.68], [0.6, 0.4], [0, 0.4]];

export function bogie(m: MeshBuilder, xc: number, motors: boolean): void {
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const ax = xc + k * HALF, beam = BEAM.map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogie", "z", k < 0 ? beam : beam.map((_, i): [number, number] => beam[beam.length - 1 - i]!), side(s, 0.86, 1.02));
        m.scope("axle box", () => {
          // the big round axle box, its lid, the spring's can on it under the frame's end
          extrude(m, "bogieDust", "z", ngon(10, 0.205, 0, ax, AY), side(s, 0.84, 1.13));
          extrude(m, "bogie", "z", ngon(8, 0.13, 0, ax, AY), side(s, 1.13, 1.165));
          m.loft("bogieDust", ngon(8, 0.17, 0, ax, s * 1.0), AY + 0.12, ngon(8, 0.2, 0, ax, s * 1.0), 0.74, true);
          m.loft("bogieDust", ngon(8, 0.2, 0, ax, s * 1.0), 0.74, ngon(8, 0.13, 0, ax, s * 1.0), 0.872, true);
          // the guiding arm back to the frame
          const arm: Array<[number, number]> = [[ax - k * 0.12, AY - 0.1], [ax - k * 0.12, AY + 0.09], [ax - k * 0.72, 0.52], [ax - k * 0.72, 0.4]];
          extrude(m, "bogie", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 1.025, 1.1));
        });
        m.scope("brake", () => {
          block(m, "bogieDark", ax - k * 0.66 - 0.09, ax - k * 0.66 + 0.09, 0.26, 0.62, ...side(s, 0.5, 0.85));
          m.rod("bogieDark", [ax - k * 0.62, 0.64, s * 0.74], [ax - k * 0.56, 0.3, s * 0.74], 0.03, 5);
        });
        // the sand pipe's box and the rail guard outside the wheel
        block(m, "bogieDark", ax + k * 0.53 - 0.025, ax + k * 0.53 + 0.025, 0.13, 0.7, ...side(s, 0.76, 0.855));
      }
      m.scope("bolster links", () => {
        // the bolster's end between the two swing links, the yaw damper across them
        block(m, "bogie", xc - 0.3, xc + 0.3, 0.5, 0.8, ...side(s, 1.02, 1.17));
        for (const x of [-0.36, 0.36]) {
          m.rod("bogieDust", [xc + x, 0.88, s * 1.13], [xc + x, 0.27, s * 1.13], 0.045, 4);
          block(m, "bogieDark", xc + x - 0.08, xc + x + 0.08, 0.2, 0.3, ...side(s, 1.0, 1.2));
        }
        block(m, "bogieDark", xc - 0.3, xc + 0.3, 0.215, 0.285, ...side(s, 1.02, 1.12));
        m.prism("rubber", ngon(8, 0.2, 0, xc, s * 1.08), 0.8, FLOOR + 0.005, false);
        m.rod("damper", [xc - 0.24, 0.62, s * 1.22], [xc + 0.3, 0.62, s * 1.22], 0.05, 6);
      });
    }
    // the transoms and the bolster across: no daylight between the frames
    block(m, "bogieDark", xc - 0.62, xc + 0.62, 0.36, 0.76, -0.865, 0.865);
    for (const k of [-1, 1]) block(m, "bogieDark", xc + k * (HALF + 0.36) - 0.05, xc + k * (HALF + 0.36) + 0.05, 0.71, 0.84, -0.865, 0.865);
    if (!motors) for (const k of [-1, 1]) for (const z of [-0.35, 0.35]) { const c = ngon(12, 0.31, 0, xc + k * HALF, AY); m.sweep("wheel", "z", c, z - 0.04, c, z + 0.04); }
  });
  if (motors) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.27, 0, xc + k * (HALF - 0.36), 0.48); m.sweep("bogieDark", "z", c, -0.52, c, 0.52); } });
}

/** The bellows' full-width frame on a car's end wall: the wall behind it dark, a collar of the body's own section round it. `e` +1 at the body's front end. */
export function endFrame(m: MeshBuilder, b: SliceBody, X: At, e: number): void {
  const d = e > 0 ? 0 : b.length, x = X(d), half = halfSlice(b, d), dir = Math.sign(X(0) - X(1)) * e;
  const ring = (g: number): Pt[] => {
    const cy = 2.4, r = half.slice(1, -1).map(([z, y]): Pt => [z * g, cy + (y - cy) * g]);
    return [...r, [0, cy + (CROWN - cy) * g], ...[...r].reverse().map(([z, y]): Pt => [-z, y])];
  };
  const outer = ring(0.999), inner = ring(0.93), at = ([z, y]: Pt, t: number): Vec3 => [x + dir * t, y, z], n = outer.length;
  const wall: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) wall.push(at(outer[0]!, 0.004), at(outer[i]!, 0.004), at(outer[i + 1]!, 0.004));
  m.facets("endRing", wall, [dir, 0, 0]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, c, p, q] = [outer[i]!, outer[j]!, inner[i]!, inner[j]!];
    const ny = -(c[0] - a[0]), nz = c[1] - a[1], my = (a[1] + c[1]) / 2 - 2.4, mz = (a[0] + c[0]) / 2, k = (ny * my + nz * mz < 0 ? -1 : 1) / Math.hypot(ny, nz);
    m.facets("endRing", [at(a, 0), at(c, 0), at(c, 0.1), at(a, 0), at(c, 0.1), at(a, 0.1)], [0, ny * k, nz * k]);
    m.facets("endRing", [at(p, 0), at(q, 0), at(q, 0.1), at(p, 0), at(q, 0.1), at(p, 0.1)], [0, -ny * k, -nz * k]);
    m.facets("endRing", [at(a, 0.1), at(c, 0.1), at(q, 0.1), at(a, 0.1), at(q, 0.1), at(p, 0.1)], [dir, 0, 0]);
  }
}
