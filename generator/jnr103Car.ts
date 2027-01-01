// The cars of JNR's 103 series behind their driving ends (jnr103Nose.ts): the sides, the recessed doors,
// the roof, the underfloor cases and the coil-sprung bogies, measured with cameras fitted to Kuha
// 103-347, Kuha 103-1 and Moha 103-734 (assets/jnr-103/SOURCES.md). d runs behind the face of an end car
// and behind the front end wall of an intermediate car: both bodies are 19.5 m long, their doors alike.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { openable, plugMove } from "./doors.ts";
import { type At, bars, BODY, type Cab, fan, JOIN, letters, moved, rect, RIM, rounded, signs } from "./jnr103Nose.ts";

export const LENGTH = 19.5;
/** The four doors' middles, 4.78 m apart, and a doorway's half width. */
export const DOORS: readonly number[] = [2.58, 7.36, 12.14, 16.92];
export const HALF_DOOR = 0.65;
/** Sill and head of the doors; of their windows; of the pairs of sashes. */
export const DOOR_Y: readonly [number, number, number, number] = [1.17, 2.97, 1.985, 2.835];
export const SASH_Y: Pt = [1.965, 2.84];
/** The sashes' openings: a pair between two doors, a single one at a coach end. */
const PAIR = 0.945;
export function sashes(end: boolean): Pt[] {
  const out: Pt[] = end ? [] : [[0.21, 1.13]];
  for (let i = 0; i + 1 < DOORS.length; i++) { const c = (DOORS[i]! + DOORS[i + 1]!) / 2; out.push([c - PAIR, c + PAIR]); }
  out.push([LENGTH - 1.13, LENGTH - 0.21]);
  return out;
}
export const TRUCKS: Pt = [2.85, 16.65];
/** The motor car's pantograph over its leading bogie. */
export const PANTOGRAPH_AT = 2.85;

// ---------------------------------------------------------------------------
// drawing on the upright sides

/** Triangles [d, y] on side s, `proud` off the skin. */
const onSide = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], proud: number): void => m.facets(mat, tris.map((p): Vec3 => [X(p[0]), p[1], s * (BODY.W + proud)]), [0, 0, s]);
/** A convex plate [d, y] on side s, its face `proud` off the skin, t thick. */
const slabOn = (m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number, t: number): void => m.slab(mat, p.map((q): Vec3 => [X(q[0]), q[1], s * (BODY.W + proud)]), [0, 0, -s * t]);
/** Characters [u, v] read from the left on side s. */
const read = (m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void => onSide(m, X, s, mat, tris.map((p): Pt => [d - s * p[0], y + p[1]]), proud);

/** A tall window with round corners in its frame: bright metal on the JNR-era car, black rubber on the preserved one. */
function tallWindow(m: MeshBuilder, X: At, s: number, a: number, b: number, y0: number, y1: number, r: number, cab: Cab, proud: number): void {
  const k = cab === "high" ? 0.03 : 0.026;
  onSide(m, X, s, cab === "high" ? "silver" : "rubberEdge", fan(rounded(a, b, y0, y1, r)), proud);
  onSide(m, X, s, "glass", fan(rounded(a + k, b - k, y0 + k, y1 - k, r - k * 0.7)), proud + 0.005);
}

function crewDoor(m: MeshBuilder, X: At, s: number, cab: Cab): void {
  const [a, b, y0, y1] = [0.495, 1.03, 1.165, 2.985], w = 0.016;
  m.scope("crew door", () => {
    for (const r of [rect(a, a + w, y0, y1), rect(b - w, b, y0, y1), rect(a + w, b - w, y1 - w, y1)]) onSide(m, X, s, "seam", r.length ? fan(r) : [], 0.004);
    slabOn(m, X, s, cab === "high" ? "silver" : "body", rect(a - 0.02, b + 0.02, y0 - 0.035, y0), 0.02, 0.02);
    onSide(m, X, s, cab === "high" ? "silver" : "rubberEdge", fan(rounded(0.57, 0.945, 2.1, 2.895, 0.045, 2)), 0.004);
    onSide(m, X, s, "glass", fan(rounded(0.587, 0.928, 2.117, 2.878, 0.035, 2)), 0.009);
    onSide(m, X, s, "silver", fan(rect(0.587, 0.928, 2.235, 2.295)), 0.014);
    // the handle on its lock, and the hand rails either side, the rear one in two lengths
    slabOn(m, X, s, "silver", rect(0.955, 1.005, 1.81, 1.95), 0.012, 0.012);
    m.rod("silver", [X(0.985), 1.87, s * (BODY.W + 0.01)], [X(0.85), 1.865, s * (BODY.W + 0.01)], 0.01, 5);
    const rail = (d: number, p: number, q: number): void => {
      m.rod("body", [X(d), p, s * (BODY.W + 0.007)], [X(d), q, s * (BODY.W + 0.007)], 0.012, 5);
    };
    rail(0.458, 1.32, 2.53); rail(1.068, 1.3, 1.83); rail(1.068, 1.94, 2.53);
  });
}

function sideOf(m: MeshBuilder, X: At, s: number, end: boolean, cab: Cab): void {
  const high = cab === "high";
  m.scope("gutter", () => {
    // the rain gutter along the eaves, its spout at the front corner
    const d0 = end ? RIM : 0.02;
    slabOn(m, X, s, "body", rect(d0, LENGTH - 0.02, 3.215, 3.268), 0.02, 0.04);
    onSide(m, X, s, "seam", fan(rect(d0 + 0.07, LENGTH - 0.03, 3.196, 3.215)), 0.004);
    if (end) slabOn(m, X, s, "body", rect(RIM, RIM + 0.06, 3.1, 3.215), 0.02, 0.02);
  });
  m.scope("sashes", () => {
    for (const w of sashes(end)) {
      const [a, b] = [w[0], w[1]], pair = b - a > 1.2, c = (a + b) / 2, [y0, y1] = [SASH_Y[0], SASH_Y[1]];
      // the raised frame round the opening
      for (const r of [rect(a - 0.045, b + 0.045, y1, y1 + 0.035), rect(a - 0.045, b + 0.045, y0 - 0.04, y0), rect(a - 0.035, a, y0, y1), rect(b, b + 0.035, y0, y1)]) slabOn(m, X, s, "body", r, 0.016, 0.016);
      // an upper sash that drops and a lower one that lifts, each with its aluminium rail
      const spans: Pt[] = pair ? [[a, c - 0.025], [c + 0.025, b]] : [[a, b]];
      if (pair) slabOn(m, X, s, "body", rect(c - 0.025, c + 0.025, y0, y1), 0.02, 0.02);
      for (const q of spans) {
        onSide(m, X, s, "silver", fan(rect(q[0] + 0.02, q[1] - 0.02, 2.418, 2.462)), 0.019);
        onSide(m, X, s, "silver", fan(rect(q[0] + 0.02, q[1] - 0.02, y0 + 0.004, y0 + 0.055)), 0.019);
        onSide(m, X, s, "silver", [...fan(rect(q[0], q[0] + 0.02, y0, y1)), ...fan(rect(q[1] - 0.02, q[1], y0, y1))], 0.0175);
      }
    }
  });
  // the narrow fixed windows before the door pockets, plated over when the preserved car was rebuilt;
  // the high cab's equipment took the place of the first
  if (high) m.scope("pocket windows", () => DOORS.forEach((c, i) => {
    for (const k of [-1, 1]) if (!(end && i === 0 && k < 0)) tallWindow(m, X, s, c + k * 1.065 - 0.195, c + k * 1.065 + 0.195, 1.995, 2.79, 0.09, cab, 0.004);
  }));
  m.scope("marks", () => {
    const ink = high ? "ink" : "white";
    const text: Pt[] = [...moved(signs([end ? "ku" : "mo", "ha"], 0.095, 0.075, 0.085, 0.014), -0.33, 0), ...moved(letters(end ? (high ? "103-347" : "103-1") : "103", 0.115, 0.066, 0.018, 0.019), end ? (high ? 0.1 : 0.02) : -0.06, 0)];
    read(m, X, s, ink, text, 9.87, 1.195);
    if (end && high) onSide(m, X, s, ink, bars([[[0.262, 1.5], [0.38, 1.5], [0.38, 1.6], [0.262, 1.6], [0.262, 1.5]]], 0.01), 0.004);
    if (end && high) read(m, X, s, ink, letters("BC", 0.06, 0.035, 0.012, 0.009), 0.321, 1.52);
    if (end && !high) { onSide(m, X, s, "white", fan(rect(0.3, 0.452, 1.605, 1.7)), 0.004); read(m, X, s, "body", letters("PS", 0.07, 0.048, 0.016, 0.01), 0.376, 1.617, 0.008); }
    // the destination sign by the end, the lamp over the windows
    const at = end ? LENGTH - 0.515 : 0.607;
    slabOn(m, X, s, high ? "blind" : "white", rounded(at - 0.35, at + 0.35, 2.945, 3.17, 0.03, 1), 0.008, 0.008);
    onSide(m, X, s, high ? "boxRim" : "black", fan(rounded(at - 0.325, at + 0.325, 2.97, 3.145, 0.02, 1)), 0.012);
    onSide(m, X, s, high ? "blind" : "signInk", fan(rect(at - 0.3, at + 0.3, high ? 2.99 : 3.05, high ? 3.125 : 3.07)), 0.016);
    slabOn(m, X, s, "sideLamp", rect(4.35, 4.41, 3.07, 3.13), 0.019, 0.019);
    // the resistor room's louvre on the left, Moha 103-734's
    if (!end && s < 0) for (let i = 0; i < 5; i++) onSide(m, X, s, "seam", fan(rect(1.39, 1.75, 2.905 + i * 0.045, 2.93 + i * 0.045)), 0.004);
    if (end) {
      crewDoor(m, X, s, cab);
      // the end door's hinges and catches stand on the driver's side alone
      if (s < 0) for (let i = 0; i < 6; i++) { const y = 1.345 + i * 0.353; slabOn(m, X, s, "body", rect(1.2, 1.285, y - 0.045, y + 0.045), 0.015, 0.015); onSide(m, X, s, "seam", fan(rect(1.222, 1.262, y - 0.06, y + 0.012)), 0.019); }
    }
  });
}

/** The kit's `drawDoor`: two leaves standing 3 cm inside the skin, sliding apart; `from` the body's start behind the face. */
export function door103(m: MeshBuilder, X: At, s: number, d0: number, d1: number, cab: Cab): boolean {
  const [y0, y1, g0, g1] = [DOOR_Y[0], DOOR_Y[1], DOOR_Y[2], DOOR_Y[3]], k = 0.03, c = (d0 + d1) / 2;
  m.scope("reveal", () => {
    onSide(m, X, s, "body", [...fan(rect(d0, d0 + k, y0, y1)), ...fan(rect(d1 - k, d1, y0, y1)), ...fan(rect(d0 + k, d1 - k, y1 - k, y1))], 0.003);
    const In = (d: number, y: number, q: number): Vec3 => [X(d), y, s * (BODY.W + q)];
    for (const e of [-1, 1]) { const d = c + e * (HALF_DOOR - k); m.facets("body", [In(d, y0, 0.003), In(d, y1 - k, 0.003), In(d, y1 - k, -0.077), In(d, y0, 0.003), In(d, y1 - k, -0.077), In(d, y0, -0.077)], [X(c) - X(d), 0, 0]); }
    m.facets("body", [In(d0 + k, y1 - k, 0.003), In(d1 - k, y1 - k, 0.003), In(d1 - k, y1 - k, -0.077), In(d0 + k, y1 - k, 0.003), In(d1 - k, y1 - k, -0.077), In(d0 + k, y1 - k, -0.077)], [0, -1, 0]);
    // the shaded inner edge, the rounded upper corners
    for (const q of [[d0 + k, 1], [d1 - k, -1]] as ReadonlyArray<Pt>) {
      const r = 0.09, at: Pt[] = [0, 1, 2, 3].map((i): Pt => { const t = (i / 3) * (Math.PI / 2); return [q[0] + q[1] * (r - r * Math.sin(t)), y1 - k - r + r * Math.cos(t)]; });
      const corner: Pt = [q[0], y1 - k], tris: Pt[] = [];
      for (let i = 0; i + 1 < at.length; i++) tris.push(corner, at[i]!, at[i + 1]!);
      onSide(m, X, s, "body", tris, -0.004);
    }
    slabOn(m, X, s, "sill", rect(d0 - 0.03, d1 + 0.03, y0 - 0.035, y0), 0.02, 0.06);
    slabOn(m, X, s, "sill", rect(d0 + k, d1 - k, y0, y0 + k), 0.002, 0.08);
  });
  for (const e of [-1, 1]) openable(m, (mm, o) => mm.moved(plugMove(o, s, X(c + e * HALF_DOOR) - X(c)), () => {
    const a = e < 0 ? d0 + k : c, b = e < 0 ? c : d1 - k, skin = -0.03;
    mm.scope("leaf", () => {
      slabOn(mm, X, s, "body", rect(a, b, y0 + k, y1 - k), skin, 0.025);
      // the shadow of the jamb and the head, the rubber where the leaves meet, the finger plates
      onSide(mm, X, s, "seam", [...fan(e < 0 ? rect(a, a + 0.018, y0 + k, y1 - k) : rect(b - 0.018, b, y0 + k, y1 - k)), ...fan(rect(Math.max(a, e < 0 ? a + 0.018 : a), e < 0 ? b : b - 0.018, y1 - k - 0.016, y1 - k))], skin + 0.004);
      onSide(mm, X, s, "black", fan(e < 0 ? rect(c - 0.009, c, y0 + k, y1 - k - 0.016) : rect(c, c + 0.009, y0 + k, y1 - k - 0.016)), skin + 0.004);
      onSide(mm, X, s, "black", fan(rect(c + e * 0.055 - 0.008, c + e * 0.055 + 0.008, 1.29, 1.37)), skin + 0.004);
    });
    mm.scope("glass", () => {
      const u = e * (cab === "high" ? 0.335 : 0.332), w = cab === "high" ? 0.218 : 0.208;
      tallWindow(mm, X, s, c + u - w, c + u + w, g0, g1, 0.105, cab, skin + 0.005);
    });
  }));
  return true;
}

// ---------------------------------------------------------------------------
// the roof

/** The air conditioner AU75: an arched hood with upright ends from 8.1 to 11.7 m, set in a low plinth that runs on behind it. */
const HOOD: Pt = [8.1, 11.7];
const ARCH: readonly Pt[] = [[1.0, 3.5], [1.0, 3.79], [0.86, 3.855], [0.6, 3.915], [0.3, 3.95], [0, 3.96]];

function roof(m: MeshBuilder, X: At, end: boolean, cab: Cab): void {
  m.scope("air conditioner", () => {
    const sec: Pt[] = [...ARCH.map((p): Pt => p), ...ARCH.slice(0, 5).map((_, i): Pt => [-ARCH[4 - i]![0], ARCH[4 - i]![1]])];
    m.sweep("hood", "x", sec.map((p): [number, number] => [p[0], p[1]]), X(HOOD[1]), sec.map((p): [number, number] => [p[0], p[1]]), X(HOOD[0]));
    const foot: Array<[number, number]> = [[1.17, 3.4], [1.17, 3.535], [-1.17, 3.535], [-1.17, 3.4]];
    m.sweep("plinth", "x", foot, X(13.1), foot, X(HOOD[0] - 0.02));
    // the upright ends in shade
    for (const e of [1, -1]) m.facets("hoodEnd", fan(sec).map((p): Vec3 => [X(e > 0 ? HOOD[0] : HOOD[1]) + e * 0.004, p[1], p[0]]), [e, 0, 0]);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      // the lifting brackets along both sides, grilles between them
      const d = HOOD[0] + 0.28 + i * 0.97;
      const q: Array<[number, number]> = [[s * 0.99, 3.535], [s * 1.08, 3.535], [s * 1.08, 3.72], [s * 0.99, 3.775]];
      m.sweep("hood", "x", q, X(d + 0.11), q, X(d - 0.11));
      if (i < 3) for (const y of [3.6, 3.68]) m.facets("grille", fan(rect(d + 0.25, d + 0.72, y, y + 0.045)).map((p): Vec3 => [X(p[0]), p[1], s * 1.004]), [0, 0, s]);
    }
    // the fans' gratings on the crown
    for (const d of [8.75, 9.55, 10.35, 11.15]) for (const s of [1, -1]) m.facets("grille", fan(rect(d - 0.27, d + 0.27, 0.06, 0.27)).map((p): Vec3 => [X(p[0]), 3.964 - p[1] * 0.033, s * p[1]]), [0, 1, 0]);
  });
  m.scope("ventilators", () => {
    // the mushroom ventilators' row, the middle ones given up for the air conditioner
    for (const d of end ? [2.55, 4.95, 7.35, 14.55, 16.95] : [4.95, 7.3, 14.55, 16.95]) m.scope("ventilator", () => {
      const at = (r: number): Ring => ngon(14, r, 0, X(d), 0);
      m.prism("grille", at(0.3), 3.6, 3.69, false);
      m.cap("hoodEnd", at(0.4), 3.69, false);
      m.loft("vent", at(0.4), 3.69, at(0.4), 3.81, false);
      m.loft("vent", at(0.4), 3.81, at(0.33), 3.85);
    });
  });
  if (!end) return;
  m.scope("whistle and aerial", () => {
    if (cab === "low") { m.prism("vent", ngon(10, 0.06, 0, X(0.67), 0), 3.62, 3.86); m.rod("grille", [X(1.15), 3.62, 0.25], [X(1.15), 3.72, 0.25], 0.05, 8); }
    else { m.rod("grille", [X(1.28), 3.6, 0], [X(1.28), 3.86, 0], 0.025, 6); m.prism("vent", ngon(8, 0.09, 0, X(1.55), 0), 3.62, 3.74); m.rod("grille", [X(1.55), 3.74, 0], [X(1.55), 3.81, 0], 0.045, 6); }
    for (const d of [1.55, 2.0]) {
      const z = -1.16, w = 0.13;
      m.rod("vent", [X(d - w), 3.47, z], [X(d - w), 3.54, z], 0.013, 5); m.rod("vent", [X(d + w), 3.47, z], [X(d + w), 3.54, z], 0.013, 5); m.rod("vent", [X(d - w), 3.54, z], [X(d + w), 3.54, z], 0.013, 5);
    }
  });
}

/** The arrester and the lead beside the motor car's pantograph. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  m.prism("vent", ngon(10, 0.14, 0, x + 1.95, 0.0), C - 0.05, C + 0.28);
  for (const s of [1, -1]) { m.rod("insulatorGrey", [x - 1.25, C - 0.05, s * 0.5], [x - 1.25, C + 0.22, s * 0.5], 0.05, 8); }
  m.rod("pantograph", [x - 1.25, C + 0.23, -0.5], [x - 1.25, C + 0.23, 0.5], 0.018, 6);
  m.rod("pantograph", [x - 1.25, C + 0.23, 0.5], [x - 0.7, C + 0.29, 0.42], 0.018, 6);
}

// ---------------------------------------------------------------------------
// below the floor

const HEM = BODY.B - 0.005;

/** An underfloor case on side s: d span, foot and head, its outer face; doors across it. */
function kase(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, z: number, doors: number): void {
  block(m, mat, X(d1), X(d0), y0, y1, ...side(s, 0.2, z));
  const w = (d1 - d0) / doors;
  for (let i = 0; i < doors; i++) {
    const a = d0 + i * w + 0.035, b = a + w - 0.07, lines: Pt[][] = [[[a, y0 + 0.04], [b, y0 + 0.04], [b, y1 - 0.04], [a, y1 - 0.04], [a, y0 + 0.04]]];
    m.facets("black", bars(lines, 0.014).map((p): Vec3 => [X(p[0]), p[1], s * (z + 0.004)]), [0, 0, s]);
    block(m, "underSteel", X(a + 0.09), X(a + 0.05), (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, ...side(s, z, z + 0.02));
  }
}

function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  // the sills and cross bearers that close the floor over the bogies and between the cases
  block(m, "under", X(LENGTH - 0.15), X(end ? 0.5 : 0.15), 0.9, HEM, -1.3, 1.3);
  block(m, "under", X(14.6), X(4.9), 0.62, 0.93, -0.55, 0.55);
  for (const s of [1, -1]) m.scope(s > 0 ? "right cases" : "left cases", () => {
    if (end) {
      // Kuha 103-178 and -347: the compressor's round end among small cases, far less than under a motor car
      kase(m, X, s, "case", 5.0, 5.42, 0.55, 0.9, 1.2, 1);
      kase(m, X, s, "case", 5.75, 6.3, 0.34, 0.9, 1.24, 1);
      kase(m, X, s, "caseDark", 7.05, 8.3, 0.5, 0.9, 1.22, 2);
      m.rod("case", [X(8.75), 0.62, s * 1.0], [X(9.45), 0.62, s * 1.0], 0.2, 12);
      extrude(m, "caseDark", "z", ngon(14, 0.27, 0, X(10.02), 0.6), side(s, 0.5, 1.2));
      extrude(m, "case", "z", ngon(10, 0.14, 0, X(10.02), 0.6), side(s, 1.2, 1.235));
      kase(m, X, s, "case", 11.15, 11.85, 0.42, 0.9, 1.24, 1);
      kase(m, X, s, "case", 13.1, 13.65, 0.5, 0.9, 1.2, 1);
    } else {
      // Moha 103-734: the resistors' and the switch group's long cases, the blower's ducts between them
      kase(m, X, s, "case", 5.0, 5.45, 0.55, 0.9, 1.2, 1);
      kase(m, X, s, "caseDark", 6.15, 6.8, 0.42, 0.9, 1.1, 1);
      kase(m, X, s, "case", 6.85, 9.9, 0.27, 0.9, 1.26, 4);
      block(m, "under", X(10.72), X(10.0), 0.3, 0.9, ...side(s, 0.3, 1.16));
      for (const d of [10.06, 10.36, 10.66]) m.rod("underSteel", [X(d), 0.3, s * 1.19], [X(d), 0.9, s * 1.19], 0.016, 5);
      for (const y of [0.42, 0.57, 0.72]) m.rod("underSteel", [X(10.04), y, s * 1.19], [X(10.68), y, s * 1.19], 0.014, 5);
      kase(m, X, s, "case", 10.82, 12.9, 0.3, 0.9, 1.26, 3);
      kase(m, X, s, "caseDark", 13.1, 13.9, 0.45, 0.9, 1.18, 1);
    }
  });
  m.scope("foot steps", () => {
    // the ladders of bent bar: under the crew door, and beside every bogie
    const ladder = (s: number, d: number, w: number, foot: number): void => {
      const z = s * 1.33;
      for (const q of [d - w, d + w]) m.rod("ladder", [X(q), foot, z], [X(q), HEM, z], 0.012, 4);
      for (const y of [foot, (foot + HEM) / 2 + 0.03]) m.rod("ladder", [X(d - w), y, z], [X(d + w), y, z], 0.014, 4);
    };
    for (const s of [1, -1]) { if (end) ladder(s, 0.72, 0.115, 0.45); ladder(s, 2.12, 0.1, 0.6); ladder(s, LENGTH - 2.12, 0.1, 0.6); }
  });
  m.scope("gangway doors", () => {
    // the steel sliding door with its pane inside the gangway's frame
    for (const e of end ? [-1] : [1, -1]) {
      const x = e > 0 ? X(0) : X(LENGTH), on = (q: number, z0: number, z1: number, y0: number, y1: number): Vec3[] => fan(rect(z0, z1, y0, y1)).map((p): Vec3 => [x + e * q, p[1], p[0]]);
      m.facets("caseDark", on(0.004, -0.495, 0.495, 1.2, 3.1), [e, 0, 0]);
      m.facets("sill", on(0.008, -0.36, 0.36, 1.24, 2.93), [e, 0, 0]);
      m.facets("glass", on(0.012, -0.22, 0.22, 2.0, 2.75), [e, 0, 0]);
    }
  });
  m.scope("jumper cables", () => {
    for (const e of end ? [-1] : [1, -1]) {
      const x0 = e > 0 ? X(0) : X(LENGTH), pts: ReadonlyArray<Pt> = [[-0.06, 0.88], [0.09, 0.68], [0.12, 0.52], [0.02, 0.45], [-0.16, 0.82]];
      for (const s of [1, -1]) for (const z of [0.88, 0.97]) for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!; m.rod("hose", [x0 + e * a[0], a[1] + (z - 0.86) * 0.5, s * z], [x0 + e * b[0], b[1] + (z - 0.86) * 0.5, s * z], 0.015, 4); }
      for (const s of [1, -1]) block(m, "underSteel", x0 - 0.05 - (e > 0 ? 0.25 : 0) + (e > 0 ? 0.05 : 0), x0 + (e > 0 ? 0 : 0.25), 0.78, 0.9, ...side(s, 0.8, 1.06));
    }
  });
}

/** All a car carries besides the kit's own shell: XB the place of d behind its body's front end. */
export function carFittings(m: MeshBuilder, XB: At, _b: SliceBody, end: boolean, cab: Cab): void {
  const X: At = (d) => XB(d - (end ? JOIN : 0));
  for (const s of [1, -1]) m.scope(s > 0 ? "right fittings" : "left fittings", () => sideOf(m, X, s, end, cab));
  m.scope("roof", () => roof(m, X, end, cab));
  m.scope("underfloor", () => underfloor(m, X, end));
}

// ---------------------------------------------------------------------------
// the bogies: a pressed frame whose ends drop over wing springs beside each axle box, the body on two
// large coil springs and a damper a side over a low spring plank (DT33 under the motor car, 2.3 m
// wheelbase; the trailer bogie alike at 2.1 m)

export const WHEEL = 0.43;
export const WHEELBASE = { motor: 2.3, trailer: 2.1 } as const;

/** A coil spring: its turns bulge between shaded gaps. */
function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, turns: number, n: number): void {
  const p = (y1 - y0) / turns, at = (q: number): Ring => ngon(n, q, 0, x, z);
  for (let i = 0; i < turns; i++) {
    const y = y0 + i * p;
    m.loft("springGap", at(r * 0.74), y, at(r), y + p * 0.45, false);
    m.loft("spring", at(r), y + p * 0.45, at(r * 0.74), y + p, false);
  }
}

export function drawBogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const N = 18, half = (motor ? WHEELBASE.motor : WHEELBASE.trailer) / 2, r = WHEEL, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      m.facets("wheelPlate", fan(ngon(12, r * 0.84, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 0.806]), [0, 0, s]);
      extrude(m, "wheel", "z", ngon(8, 0.13, 0, x, ay), side(s, 0.8, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.93, 1.13), E = half + 0.47;
      // half the frame's outline from the middle out: dipped in the middle, full over the box, rounded down at its end
      const top: readonly Pt[] = [[0, 0.7], [0.42, 0.72], [0.6, 0.79], [half - 0.1, 0.82], [half + 0.22, 0.81], [half + 0.4, 0.74], [E, 0.62]];
      const low: readonly Pt[] = [[0, 0.57], [0.42, 0.575], [0.6, 0.6], [half - 0.1, 0.64], [half + 0.22, 0.6], [half + 0.4, 0.56], [E, 0.55]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map((_, i): [number, number] => { const q = p[e > 0 ? i : p.length - 1 - i]!; return [xc + e * q[0], q[1]]; });
        plate(m, "bogieFrame", at(top), at(low), z[0], z[1]);
        const x = xc + e * half;
        m.scope("axle box", () => {
          // the box, its wings carrying a spring either side of the axle, the stay under it
          extrude(m, "bogieLight", "z", ngon(8, 0.155, Math.PI / 8, x, ay), side(s, 0.86, 1.15));
          extrude(m, "boxCover", "z", ngon(8, 0.095, 0, x, ay), side(s, 1.15, 1.19));
          m.facets("silver", fan(ngon(6, 0.022, 0, x, ay).map((p): Pt => [p[0], p[1]])).map((p): Vec3 => [p[0], p[1], s * 1.194]), [0, 0, s]);
          const wing: Ring = [[x - 0.4, 0.26], [x + 0.4, 0.26], [x + 0.4, 0.315], [x + 0.14, 0.36], [x - 0.14, 0.36], [x - 0.4, 0.315]];
          extrude(m, "bogieLight", "z", wing, side(s, 0.93, 1.13));
          block(m, "bogieFrame", x - 0.2, x - 0.155, 0.4, 0.62, ...side(s, 0.95, 1.1));
          block(m, "bogieFrame", x + 0.155, x + 0.2, 0.4, 0.62, ...side(s, 0.95, 1.1));
        });
        for (const k of [-0.3, 0.3]) coil(m, x + k, s * 1.03, 0.09, 0.315, 0.6, 3, 6);
        // the brake shoe before the wheel's inner side and its hanger
        const xb = xc + e * (half - 0.52);
        block(m, "underSteel", xb - 0.035, xb + 0.035, 0.3, 0.6, ...side(s, 0.67, 0.8));
        m.rod("underSteel", [xb, 0.45, s * 0.84], [xb - e * 0.03, 0.75, s * 0.84], 0.022, 5);
      }
      m.scope("bolster springs", () => {
        for (const k of [-0.235, 0.235]) {
          coil(m, xc + k, s * 1.12, 0.15, 0.25, 0.55, 4, 9);
          const at = (q: number): Ring => ngon(9, q, 0, xc + k, s * 1.12);
          m.cap("bogieLight", at(0.16), 0.55, false);
          m.loft("bogieLight", at(0.16), 0.55, at(0.185), 0.74, false);
          m.prism("bogieLight", at(0.185), 0.74, 0.78);
        }
        m.rod("bogieLight", [xc, 0.27, s * 1.24], [xc, 0.56, s * 1.24], 0.05, 8);
        m.rod("damper", [xc, 0.56, s * 1.24], [xc, 0.84, s * 1.24], 0.035, 8);
        // the spring plank and its link, the bolster under the body
        block(m, "bogieFrame", xc - 0.45, xc + 0.45, 0.19, 0.25, ...side(s, 0.97, 1.29));
        for (const k of [-0.47, 0.47]) m.rod("underSteel", [xc + k, 0.2, s * 1.19], [xc + k, 0.7, s * 1.19], 0.026, 6);
        block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.78, 0.9, ...side(s, 0.9, 1.28));
      });
    }
    // the plank, the transoms and the bolster across the bogie
    block(m, "bogieFrame", xc - 0.2, xc + 0.2, 0.195, 0.245, -0.97, 0.97);
    for (const x of [-0.36, 0.36]) block(m, "bogieFrame", xc + x - 0.1, xc + x + 0.1, 0.45, 0.68, -0.93, 0.93);
    block(m, "caseDark", xc - 0.24, xc + 0.24, 0.69, 0.9, -0.9, 0.9);
  });
  if (motor) m.scope("motors", () => {
    for (const e of [-1, 1]) { const c = ngon(10, 0.24, 0, xc + e * (half - 0.42), 0.45); m.sweep("caseDark", "z", c, -0.5, c, 0.5); }
  });
}
