// The Talent 4024's cars behind the cab (atObb4024Nose.ts): the paint of both liveries round the kit's
// windows and doors, the ribbed roof edge, the roof's boxes, the skirts with their hatches, the
// underframe and the bogies, from the photographs in assets/obb-4024/SOURCES.md. The places along the
// train come from a camera fitted to 4024 062 at its three joints and the seam behind its cab (a few
// centimetres on the first car, 0.2 m on the last). End cars are measured by d behind the nose's tip,
// the intermediate cars by d behind their front end wall.
//
// Four cars: `lead` with the pantograph behind the box over its door, `midA` and `midB` with their boxes
// behind the second and ahead of the first door, `rear` without a pantograph.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { ARC, BODY, bodyZ, JOIN, railwayLetters, type At, type Paint4024 } from "./atObb4024Nose.ts";

export type TalentCar = "lead" | "midA" | "midB" | "rear";

// ---------------------------------------------------------------------------
// layout

/** The windows over the high floor and over the low floor: sill and head; the bands they stand in. */
export const HIGH_Y: Pt = [1.89, 2.95];
export const LOW_Y: Pt = [1.29, 2.5];
const HIGH_BAND: Pt = [1.86, 2.985];
const LOW_BAND: Pt = [1.25, 2.55];
/** The double doors: the kit's leaves from the hem up; their glass; the step at the platform's height. */
export const DOOR_Y: Pt = [0.89, 2.955];
export const DOOR_GLASS: Pt = [1.23, 2.57];
const STEP_Y = 0.59;
export const END_DOOR: Pt = [10.84, 12.34];
export const MID_DOORS: Pt[] = [[3.725, 5.225], [9.025, 10.525]];
export const HIGH_PANES: Pt[] = [[4.08, 5.4], [5.72, 6.98], [7.33, 8.58], [8.95, 10.2]];
export const LOW_PANES: Pt[] = [[12.95, 14.22], [14.6, 15.98], [16.32, 17.78]];
export const MID_PANES: Pt[] = [[0.47, 1.95], [2.25, 3.42], [5.52, 6.98], [7.27, 8.73], [10.83, 12.0], [12.3, 13.78]];
/** The boxes on the roof: over the end car's door, and each intermediate car's. */
const BOX_D: Record<TalentCar, Pt> = { lead: [10.2, 12.95], rear: [10.2, 12.95], midA: [9.25, 11.95], midB: [3.2, 5.85] };
export const PANTOGRAPH_D = 15.55;

/** The delivery paint's red edges lean alike along the whole train, their feet toward its last car
 * (4024 103-6 at Judenburg, whose pantograph car leads): d at 1.27 m (1.86 m on the end cars' fronts). */
const LEAN = 0.35;
const RED_FRONT: Record<TalentCar, number> = { lead: 5.22, rear: 5.9, midA: 1.62, midB: 1.7 };
const RED_BACK: Record<TalentCar, number> = { lead: 16.05, rear: 16.72, midA: 11.9, midB: 11.9 };

// ---------------------------------------------------------------------------
// drawing on the sides

/** The side's outward slope at height y: [ny, nz]. */
function slope(y: number): Pt {
  const h = 0.002, dz = bodyZ(y + h) - bodyZ(y - h), l = Math.hypot(2 * h, dz);
  return [-dz / l, (2 * h) / l];
}
/** A convex polygon [d, y] on side s, between two of the section's corners, `proud` off it. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number): void {
  let mid = 0;
  for (const p of poly) mid += p[1] / poly.length;
  // each corner stands off along its own slope, so that strips meeting at a fold share their edge
  const n = slope(mid), pts: Vec3[] = [];
  const at = (p: Pt): Vec3 => { const q = slope(p[1]); return [X(p[0]), p[1] + q[0] * proud, s * (bodyZ(p[1]) + q[1] * proud)]; };
  for (let i = 1; i + 1 < poly.length; i++) { pts.push(at(poly[0]!)); pts.push(at(poly[i]!)); pts.push(at(poly[i + 1]!)); }
  m.facets(mat, pts, [0, n[0], s * n[1]]);
}
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const BREAKS: readonly number[] = [BODY.A, BODY.Y, BODY.S, ARC[1]![1], ARC[2]![1]];
/** Paint between two edges, d by height, from y0 to y1, cut at the section's corners. */
function field(m: MeshBuilder, X: At, s: number, mat: string, a: (y: number) => number, b: (y: number) => number, y0: number, y1: number, proud: number): void {
  const ys = [y0, ...BREAKS.filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 0; i + 1 < ys.length; i++) { const p = ys[i]!, q = ys[i + 1]!; flat(m, X, s, mat, [[a(p), p], [b(p), p], [b(q), q], [a(q), q]], proud); }
}
/** Triangles read from the left, centred at d, foot at y, on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud: number): void {
  for (let i = 0; i + 2 < tris.length; i += 3) flat(m, X, s, mat, [tris[i]!, tris[i + 1]!, tris[i + 2]!].map((t): Pt => [d - s * e * t[0], y + t[1]]), proud);
}
const word = (text: string, h: number, w: number, gap: number, stroke: number): Pt[] => strokeText(text, -strokeWidth(text, w, gap) / 2, 0, h, w, gap, false, stroke).map((t): Pt => [t[0], t[1]]);
/** A ring of n pieces and a straight bar, as triangles. */
function ringOf(u: number, v: number, r: number, w: number, n: number): Pt[] {
  const out: Pt[] = [], at = (q: number, i: number): Pt => [u + q * Math.cos((i / n) * 2 * Math.PI), v + q * Math.sin((i / n) * 2 * Math.PI)];
  for (let i = 0; i < n; i++) out.push(at(r - w, i), at(r, i), at(r, i + 1), at(r - w, i), at(r, i + 1), at(r - w, i + 1));
  return out;
}
function barOf(a: Pt, b: Pt, w: number): Pt[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k: Pt = [(-(b[1] - a[1]) * w) / l / 2, ((b[0] - a[0]) * w) / l / 2];
  const p: Pt = [a[0] + k[0], a[1] + k[1]], q: Pt = [b[0] + k[0], b[1] + k[1]], r: Pt = [b[0] - k[0], b[1] - k[1]], t: Pt = [a[0] - k[0], a[1] - k[1]];
  return [t, r, q, t, q, p];
}
const BICYCLE: Pt[] = [
  ...ringOf(-0.17, 0.13, 0.13, 0.022, 12), ...ringOf(0.17, 0.13, 0.13, 0.022, 12),
  ...barOf([-0.17, 0.13], [-0.09, 0.33], 0.022), ...barOf([-0.09, 0.33], [0.12, 0.33], 0.022), ...barOf([-0.09, 0.33], [0.0, 0.13], 0.022), ...barOf([0.0, 0.13], [0.12, 0.33], 0.022),
  ...barOf([0.17, 0.13], [0.1, 0.42], 0.022), ...barOf([0.04, 0.43], [0.14, 0.42], 0.022), ...barOf([-0.14, 0.38], [-0.04, 0.38], 0.028),
];

interface Place { car: TalentCar; end: boolean; from: number; length: number; doors: Pt[] }

/** The stretches between the doors: [from, to, over the high floor]. */
function stretches(c: Place): Array<[number, number, boolean]> {
  if (c.end) return [[JOIN, END_DOOR[0], true], [END_DOOR[1], c.length, false]];
  return [[0, MID_DOORS[0]![0], false], [MID_DOORS[0]![1], MID_DOORS[1]![0], false], [MID_DOORS[1]![1], c.length, false]];
}

function sidePaint(m: MeshBuilder, X: At, e: number, s: number, c: Place, paint: Paint4024): void {
  const T = ARC[2]![1], from = c.from, to = c.length, red = paint === "obb";
  const turn = c.car === "rear" ? 1 : -1;
  const front = (y: number): number => RED_FRONT[c.car] + turn * LEAN * (y - (c.end ? 1.86 : 1.27)), back = (y: number): number => RED_BACK[c.car] + turn * LEAN * (y - 1.27);
  const start = (): number => from, stop = (): number => to;
  m.scope("roof edge", () => {
    // the ribbed band between the doors' heads and the grey roof
    if (red) { field(m, X, s, "red", start, front, BODY.S, T, 0.003); field(m, X, s, "white", front, back, BODY.S, T, 0.003); field(m, X, s, "red", back, stop, BODY.S, T, 0.003); }
    else field(m, X, s, "white", start, stop, BODY.S, T, 0.003);
    for (let k = 0; k < 7; k++) {
      const y0 = 3.075 + k * 0.046, y1 = y0 + 0.013;
      if (y0 < ARC[1]![1] && y1 > ARC[1]![1]) continue;
      if (red) { field(m, X, s, "ribRed", start, front, y0, y1, 0.0055); field(m, X, s, "ribWhite", front, back, y0, y1, 0.0055); field(m, X, s, "ribRed", back, stop, y0, y1, 0.0055); }
      else field(m, X, s, "ribWhite", start, stop, y0, y1, 0.0055);
    }
    for (const d of c.doors) for (const j of d) flat(m, X, s, "seamDark", rect(j - 0.008, j + 0.008, BODY.S + 0.01, ARC[1]![1]), 0.008);
  });
  m.scope("bands", () => {
    for (const [d0, d1, high] of stretches(c)) {
      const band = high ? HIGH_BAND : LOW_BAND, first = d0 === from, last = d1 === to;
      const head = high && red ? BODY.S : band[1];
      const a = first ? d0 : d0 + 0.006, b = last ? d1 : d1 - 0.006;
      if (red) {
        // the grey band runs from end to end, broken by the doors alone; red at the cab and at the joints round it
        field(m, X, s, "bandG", () => a, () => b, band[0], head, 0.004);
        if (first) { field(m, X, s, "red", start, front, BODY.B, band[0], 0.003); if (!high) field(m, X, s, "red", start, front, band[1], BODY.S, 0.003); }
        if (last) { field(m, X, s, "red", back, stop, BODY.B, band[0], 0.003); field(m, X, s, "red", back, stop, band[1], BODY.S, 0.003); }
        continue;
      }
      // the Cityjet: red up to the sill of the high windows and to the same height between the low ones, an orange belt in it
      const top = high ? 1.76 : 1.77, o1 = high ? 1.45 : 1.5, foot = high ? 1.0 : BODY.Y;
      if (high) {
        field(m, X, s, "red", () => a, () => 5.55, BODY.B, 1.14, 0.003); field(m, X, s, "red", () => 5.55, () => b, foot, 1.14, 0.003);
        field(m, X, s, "skirtG", () => 5.55, () => b, BODY.B, foot, 0.003);
      } else field(m, X, s, "red", () => a, () => b, BODY.B, 1.14, 0.003);
      field(m, X, s, "cabOrange", () => a, () => b, 1.14, o1, 0.003); field(m, X, s, "red", () => a, () => b, o1, top, 0.003);
      const panes = (c.end ? (high ? HIGH_PANES : LOW_PANES) : MID_PANES).filter((p) => p[0] > d0 && p[1] < d1);
      flat(m, X, s, "bandBlack", rect(panes[0]![0] - 0.05, panes[panes.length - 1]![1] + 0.05, band[0], band[1]), 0.0045);
    }
  });
  m.scope("side marks", () => {
    // the opening lights' rails, the long seam under the windows
    const panes = c.end ? [HIGH_PANES[s > 0 ? 1 : 0]!, HIGH_PANES[3]!, LOW_PANES[1]!] : [MID_PANES[1]!, MID_PANES[s > 0 ? 2 : 3]!, MID_PANES[4]!];
    for (const p of panes) { const y = p[0] < END_DOOR[0] && c.end ? 2.62 : 2.17; flat(m, X, s, "postDark", rect(p[0] + 0.045, p[1] - 0.045, y, y + 0.03), 0.015); }
    for (const [d0, d1] of stretches(c)) {
      if (!red) { flat(m, X, s, "seamRed", rect(d0 + 0.03, d1 - 0.03, 1.115, 1.127), 0.005); continue; }
      const cut = (mat: string, a: number, b: number): void => { const p = Math.max(a, d0 + 0.03), q = Math.min(b, d1 - 0.03); if (q > p + 0.05) flat(m, X, s, mat, rect(p, q, 1.115, 1.127), 0.005); };
      cut("seamRed", from, front(1.12)); cut("seamG", front(1.12), back(1.12)); cut("seamRed", back(1.12), to);
    }
    if (red) {
      if (c.end) read(m, X, e, s, "red", railwayLetters(0.27), 8.2, 1.36, 0.004);
    } else if (c.end) {
      read(m, X, e, s, "outlineG", word("cityjet", 0.3, 0.24, 0.05, 0.028), 15.5, 2.62, 0.004);
      read(m, X, e, s, "white", BICYCLE.map((t): Pt => [t[0] * 1.2, t[1] * 1.3]), 13.55, 1.55, 0.015);
      for (const j of [HIGH_PANES[0]![0] - 0.052]) flat(m, X, s, "seamG", rect(j - 0.006, j, HIGH_BAND[0], HIGH_BAND[1]), 0.005);
    } else read(m, X, e, s, "red", railwayLetters(0.2), 13.0, 2.65, 0.004);
    // the air outlet's louvres over the windows, on one side of each car but the first
    if (c.car === "midA" ? s < 0 : c.car !== "lead" && s > 0) {
      const d = c.end ? 14.1 : 7.12;
      flat(m, X, s, "hatchPale", rect(d - 0.55, d + 0.55, 2.61, 2.93), 0.005);
      for (let k = 0; k < 9; k++) flat(m, X, s, "seamG", rect(d - 0.49 + k * 0.115, d - 0.435 + k * 0.115, 2.64, 2.9), 0.008);
    }
    // the button beside each door and the side display over a window
    for (const d of c.doors) flat(m, X, s, "seamG", rect(d[1] + 0.09, d[1] + 0.17, 2.7, 2.78), 0.005);
  });
}

// ---------------------------------------------------------------------------
// the roof

const cubeOf = (m: MeshBuilder, X: At) => (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));

/** A box with chamfered shoulders and upright ends, louvres in one half of its sides, on brackets. */
function roofBox(m: MeshBuilder, X: At, d: Pt, louvresAhead: boolean): void {
  const cube = cubeOf(m, X), hw = 1.0, eave = 4.05, top = 4.28, ring: Ring = [[-hw, 3.6], [hw, 3.6], [hw, eave], [0.5, top], [-0.5, top], [-hw, eave]];
  m.sweep("roofBox", "x", ring, Math.min(X(d[0]), X(d[1])), ring, Math.max(X(d[0]), X(d[1])));
  const g = louvresAhead ? d[0] + 0.32 : d[1] - 1.42, mid = (d[0] + d[1]) / 2;
  for (const s of [1, -1]) {
    cube("recess", g, g + 1.1, 3.75, 4.0, s * hw, s * (hw + 0.006));
    for (let k = 0; k < 9; k++) cube("roofBoxEdge", g + 0.08 + k * 0.115, g + 0.11 + k * 0.115, 3.755, 3.995, s * (hw + 0.006), s * (hw + 0.02));
    // the eave's lip, and brackets down onto the roof
    cube("roofBoxEdge", d[0] - 0.015, d[1] + 0.015, eave - 0.02, eave + 0.004, s * (hw - 0.02), s * (hw + 0.025));
    for (const q of [d[0] + 0.16, g + (louvresAhead ? 1.25 : -0.15), d[1] - 0.16]) cube("roofBoxEdge", q - 0.07, q + 0.07, 3.5, 3.86, s * (hw - 0.03), s * (hw + 0.09));
    // the lid's seams over the shoulder
    const n: Vec3 = [0, 0.908, s * 0.418];
    for (const q of [mid - 0.01, louvresAhead ? d[1] - 0.45 : d[0] + 0.45]) m.facets("recess", [[X(q), eave + 0.01, s * (hw - 0.02)], [X(q + 0.018), eave + 0.01, s * (hw - 0.02)], [X(q + 0.018), top, s * 0.51], [X(q), eave + 0.01, s * (hw - 0.02)], [X(q + 0.018), top, s * 0.51], [X(q), top, s * 0.51]].map((p): Vec3 => [p[0]!, p[1]! + 0.005, p[2]! + s * 0.004]), n);
  }
}
/** A ribbed insulator standing at d, z from the roof up to y. */
function insulator(m: MeshBuilder, X: At, d: number, z: number, y0: number, y1: number, r: number): void {
  const n = Math.max(2, Math.round((y1 - y0) / 0.075)), x = X(d);
  m.rod("insulator", [x, y0 - 0.06, z], [x, y1, z], r * 0.62, 8);
  for (let k = 0; k < n; k++) { const y = y0 + ((y1 - y0) * (k + 0.25)) / n; m.rod("insulator", [x, y, z], [x, y + 0.028, z], r, 10); }
}

function roof(m: MeshBuilder, X: At, c: Place, paint: Paint4024): void {
  const cube = cubeOf(m, X), hood = c.end ? 4.6 : 0.05;
  m.scope("roof box", () => roofBox(m, X, BOX_D[c.car], c.car !== "midB"));
  m.scope("roof seams", () => {
    // the roof's sheets join over the doors' edges
    for (const d of c.doors) for (const j of d) for (const s of [1, -1]) for (let i = 2; i < ARC.length; i++) {
      const a = ARC[i]!, b: Pt = i + 1 < ARC.length ? ARC[i + 1]! : [0, BODY.C], l = Math.hypot(b[1] - a[1], a[0] - b[0]), n: Pt = [(a[0] - b[0]) / l, (b[1] - a[1]) / l];
      const at = (q: number, p: Pt): Vec3 => [X(q), p[1] + n[0] * 0.004, s * (p[0] + n[1] * 0.004)];
      m.facets("seamDark", [at(j - 0.008, a), at(j + 0.008, a), at(j + 0.008, b), at(j - 0.008, a), at(j + 0.008, b), at(j - 0.008, b)], [0, n[0], s * n[1]]);
    }
  });
  m.scope("roof gear", () => {
    if (c.end) {
      // the brake resistor's cage behind the flanks, cable ducts on to the box over the door
      // (the cage stands on the repainted units; 4024 103 at Judenburg has a flat roof there)
      if (paint === "cityjet") {
        cube("roofMesh", 6.42, 7.42, 3.6, 4.09, -0.76, 0.76); cube("roofBoxEdge", 6.36, 7.48, 3.56, 3.72, -0.86, 0.86);
        for (let k = 0; k < 6; k++) cube("recess", 6.5 + k * 0.15, 6.58 + k * 0.15, 4.082, 4.098, -0.66, 0.66);
        for (const s of [1, -1]) for (const y of [3.79, 3.88, 3.97]) cube("recess", 6.49, 7.35, y, y + 0.045, s * 0.758, s * 0.77);
      } else cube("roofBoxEdge", 6.36, 7.48, 3.6, 3.89, -0.3, 0.3);
      for (const z of [0.3, -0.3]) cube("roofBoxEdge", 4.5, 6.36, 3.7, 3.88, z - 0.07, z + 0.07);
      for (const z of [0.3, -0.3]) cube("roofBoxEdge", 7.48, 10.2, 3.7, 3.87, z - 0.07, z + 0.07);
      if (c.car === "lead") {
        // the main breaker's stack, the arresters and the line between them beside the pantograph
        insulator(m, X, 13.55, 0.42, 3.82, 4.18, 0.13); insulator(m, X, 13.55, -0.42, 3.82, 4.12, 0.09); insulator(m, X, 17.55, 0.5, 3.78, 4.1, 0.08);
        m.rod("insulator", [X(13.55), 4.16, 0.42], [X(13.55), 4.1, -0.42], 0.025, 6);
        m.rod("bolt", [X(13.55), 4.12, 0.42], [X(17.55), 4.08, 0.5], 0.014, 6);
      } else { m.prism("roofBoxEdge", ngon(12, 0.24, 0, X(14.6), 0), 3.8, 3.93); cube("roofBoxEdge", 15.6, 16.4, 3.78, 3.92, -0.3, 0.3); }
    } else {
      // the aerial's dome, the ducts along the roof
      const f = c.car === "midA" ? 3.9 : 10.6;
      m.prism("roofBoxEdge", ngon(12, 0.24, 0, X(f), 0), 3.8, 3.95);
      const b = BOX_D[c.car];
      for (const z of [0.3, -0.3]) { if (b[0] > hood + 1) cube("roofBoxEdge", f > b[0] ? hood : f + 0.6, b[0], 3.7, 3.865, z - 0.06, z + 0.06); cube("roofBoxEdge", b[1], f > b[1] ? f - 0.6 : c.length - 0.05, 3.7, 3.865, z - 0.06, z + 0.06); }
    }
  });
}

// ---------------------------------------------------------------------------
// skirts and underframe

/** An outline [d, y] drawn as a plate between z0 and z1 on side s. */
function sheet(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], z0: number, z1: number): void {
  const ring = poly.map((p): [number, number] => [X(p[0]), p[1]]);
  let sum = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; sum += a[0] * b[1] - b[0] * a[1]; }
  extrude(m, mat, "z", sum > 0 ? ring : ring.map((_, i): [number, number] => ring[ring.length - 1 - i]!), side(s, z0, z1));
}
/** How far from a joint's end wall the skirts keep clear of the bogie under it, and from an end car's own. */
const JOINT_CLEAR = 1.55, BOGIE_CLEAR = 1.72;

function below(m: MeshBuilder, X: At, c: Place, trucks: readonly number[], paint: Paint4024): void {
  const cube = cubeOf(m, X), W = BODY.W, H = BODY.B - 0.004, red = paint === "obb";
  const a = c.end ? trucks[0]! + BOGIE_CLEAR : JOINT_CLEAR, b = c.length - JOINT_CLEAR;
  m.scope("frame", () => {
    // the box under the floor, full between the bogies, low over them
    cube("under", a + 0.12, b - 0.12, 0.33, H, -1.3, 1.3);
    if (!c.end) cube("under", 0.05, a + 0.12, 0.735, H, -1.36, 1.36);
    else cube("under", JOIN + 0.02, a + 0.12, 0.735, H, -1.36, 1.36);
    cube("under", b - 0.12, c.length - 0.05, 0.735, H, -1.36, 1.36);
    // the cases that hang lower between the bogies
    for (const [d0, d1] of c.end ? [[a + 0.5, 8.1], [8.4, 10.5], [13.0, 14.9]] : [[2.3, 3.6], [5.6, 8.6], [10.8, 11.9]]) cube("caseDark", d0!, d1!, 0.24, 0.33, -1.15, 1.15);
  });
  for (const s of [1, -1]) m.scope("skirt", () => {
    const top = BODY.B + 0.002, foot = 0.4, rib = 0.52, body = red ? "white" : "skirtG", ribs = red ? "skirtRib" : "skirtRibDark";
    // the skirt's plates, their ends slanting up from the bogies
    const cut = (y: number): number => ((top - y) / (top - foot)) * 0.2;
    sheet(m, X, s, body, [[a + cut(rib), rib], [b - cut(rib), rib], [b, top], [a, top]], W - 0.06, W - 0.004);
    sheet(m, X, s, ribs, [[a + cut(foot), foot], [b - cut(foot), foot], [b - cut(rib), rib], [a + cut(rib), rib]], W - 0.06, W - 0.012);
    const on = (mat: string, d0: number, d1: number, y0: number, y1: number, proud: number): void => {
      const z = s * (W - 0.004 + proud); m.facets(mat, [[X(d0), y0, z], [X(d1), y0, z], [X(d1), y1, z], [X(d0), y0, z], [X(d1), y1, z], [X(d0), y1, z]], [0, 0, s]);
    };
    for (const y of [0.43, 0.46, 0.49]) on("seamDark", a + 0.2, b - 0.2, y, y + 0.012, -0.004);
    // the hem's corner beside the bogie in the side's colour
    m.scope("hatches", () => {
      const line = red ? "seamDark" : "hatchLine", spans = c.end ? [[a + 0.12, 8.05], [8.15, END_DOOR[0] - 0.12], [END_DOOR[1] + 0.15, 14.4], [14.5, b - 0.1]] : [[a + 0.1, MID_DOORS[0]![0] - 0.1], [MID_DOORS[0]![1] + 0.15, 7.05], [7.2, MID_DOORS[1]![0] - 0.15], [MID_DOORS[1]![1] + 0.1, b - 0.1]];
      for (const [d0, d1] of spans) {
        const y1 = c.end && d0! < 10 ? 0.97 : 0.775;
        // a hatch's outline: over the hem its upper part lies on the body
        on(line, d0!, d1!, 0.535, 0.55, 0.004);
        for (const d of [d0!, d1! - 0.016]) { on(line, d, d + 0.016, 0.55, 0.785, 0.004); if (y1 > 0.8) flat(m, X, s, line, rect(d, d + 0.016, BODY.Y, y1), 0.0065); }
        if (y1 > 0.8) flat(m, X, s, line, rect(d0!, d1!, y1, y1 + 0.016), 0.0065); else on(line, d0! + 0.016, d1! - 0.016, 0.765, 0.78, 0.004);
        on("bolt", d0! + 0.18, d0! + 0.23, 0.6, 0.65, 0.005);
      }
      // the converter's air intake
      if (c.end) { on("recess", 9.0, 9.55, 0.57, 0.77, 0.005); for (let k = 0; k < 5; k++) on("skirtRib", 9.05 + k * 0.1, 9.08 + k * 0.1, 0.58, 0.76, 0.008); }
    });
    m.scope("steps", () => {
      for (const d of c.doors) {
        // the leaves reach down over the skirt to the step
        const leafMat = red ? "white" : "doorBlack", k = (d[0] + d[1]) / 2;
        on(leafMat, d[0] + 0.01, d[1] - 0.01, STEP_Y, 0.788, 0.0085);
        m.facets(leafMat, [[X(d[0] + 0.01), 0.788, s * (W + 0.0045)], [X(d[1] - 0.01), 0.788, s * (W + 0.0045)], [X(d[1] - 0.01), DOOR_Y[0] + 0.004, s * (W + 0.0075)], [X(d[0] + 0.01), 0.788, s * (W + 0.0045)], [X(d[1] - 0.01), DOOR_Y[0] + 0.004, s * (W + 0.0075)], [X(d[0] + 0.01), DOOR_Y[0] + 0.004, s * (W + 0.0075)]], [0, 0, s]);
        on("seamDark", k - 0.01, k + 0.01, STEP_Y, 0.788, 0.012);
        cube("yellow", d[0] + 0.02, d[1] - 0.02, STEP_Y - 0.05, STEP_Y, s * (W - 0.05), s * (W + 0.075));
        cube("seamDark", d[0] - 0.01, d[1] + 0.01, 2.985, 3.0, s * 1.41, s * 1.452);
      }
    });
  });
}

/** All a car carries besides the kit's own body: XB the place of d behind its body's front end. */
export function talentFittings(m: MeshBuilder, XB: At, car: TalentCar, bodyLength: number, trucks: readonly number[], paint: Paint4024): void {
  const end = car === "lead" || car === "rear", from = end ? JOIN : 0;
  const X: At = (d) => XB(d - from), e = Math.sign(XB(0) - XB(1));
  const c: Place = { car, end, from, length: bodyLength + from, doors: end ? [END_DOOR] : MID_DOORS };
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, c, paint)); });
  m.scope("roof", () => roof(m, X, c, paint));
  m.scope("end wall rim", () => {
    // the joint's dark rubber edge round the end walls
    const out: Pt[] = [[BODY.W - 0.012, BODY.Y], [bodyZ(BODY.S) - 0.003, BODY.S], ...ARC.slice(1).map((p): Pt => [p[0] - 0.003, p[1] - 0.003]), [0, BODY.C - 0.004]];
    const inn = out.map((p): Pt => [p[0] * 0.93, p[1] > BODY.S ? BODY.S + (p[1] - BODY.S) * 0.86 : p[1]]);
    for (const [d, n] of end ? [[c.length + 0.003, -e]] : [[-0.003, e], [c.length + 0.003, -e]]) for (const s of [1, -1]) for (let i = 0; i + 1 < out.length; i++) {
      const at = (p: Pt): Vec3 => [X(d!), p[1], s * p[0]];
      m.facets("rubberSpring", [at(out[i]!), at(out[i + 1]!), at(inn[i + 1]!), at(out[i]!), at(inn[i + 1]!), at(inn[i]!)], [n!, 0, 0]);
    }
  });
  m.scope("underfloor", () => below(m, X, c, trucks.map((d) => d + from), paint));
}

// ---------------------------------------------------------------------------
// the bogies, 2.3 m between the axles (marked on the frame) on 760 mm wheels

export const BOGIE = { half: 1.15, r: 0.38 } as const;

function bogie(m: MeshBuilder, xc: number, motor: boolean): void {
  const N = 18, r = BOGIE.r, half = BOGIE.half, ay = r * Math.cos(Math.PI / N), top = 0.68;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(14, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the deep welded side beam in one outline: high over the axles, dropped between them
      const hi: Pt[] = [[0, 0.56], [0.42, 0.56], [0.68, top], [half + 0.4, top]], lo: Pt[] = [[half + 0.4, top - 0.17], [half - 0.16, top - 0.17], [half - 0.42, 0.42], [0.5, 0.22], [0, 0.22]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.88, 1.12));
        const x = xc + k * half, xd = xc + k * (half + 0.3);
        m.scope("axle box", () => {
          extrude(m, "bogieLight", "z", ngon(10, 0.17, Math.PI / 10, x, ay), side(s, 0.85, 1.16));
          extrude(m, "bogieFrame", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.16, 1.195));
          // the guiding arm in to the beam, the springs on the box, the lower tie under it
          const arm: Array<[number, number]> = [[x - k * 0.08, ay - 0.13], [x - k * 0.08, ay + 0.1], [xc + k * 0.55, 0.47], [xc + k * 0.55, 0.3]];
          extrude(m, "bogieLight", "z", k > 0 ? arm : arm.map((_, i): [number, number] => arm[3 - i]!), side(s, 0.92, 1.1));
          m.prism("rubberSpring", ngon(8, 0.13, Math.PI / 8, x, s * 1.0), ay + 0.13, top - 0.16, false);
          block(m, "bogieFrame", Math.min(x - k * 0.1, xd + k * 0.06), Math.max(x - k * 0.1, xd + k * 0.06), 0.17, 0.25, ...side(s, 0.94, 1.14));
        });
        // the primary spring and the upright damper beyond the box
        m.prism("rubberSpring", ngon(8, 0.115, Math.PI / 8, xd, s * 1.0), 0.25, top - 0.16);
        m.cap("rubberSpring", ngon(8, 0.115, Math.PI / 8, xd, s * 1.0), 0.25, false);
        m.rod("damper", [xd + k * 0.02, 0.26, s * 1.18], [xd + k * 0.02, 0.62, s * 1.18], 0.042, 8);
        block(m, "bogieFrame", xd - 0.05, xd + 0.05, 0.58, 0.67, ...side(s, 1.1, 1.21));
        block(m, "bogieFrame", xd - 0.05, xd + 0.05, 0.19, 0.27, ...side(s, 1.1, 1.21));
        // the brake's calliper on the wheel, its bright cylinder beside the box
        block(m, "caseDark", xc + k * (half - 0.6) - 0.09, xc + k * (half - 0.6) + 0.09, 0.26, 0.6, ...side(s, 0.55, 0.875));
        block(m, "caliper", xc + k * (half - 0.36) - 0.12, xc + k * (half - 0.36) + 0.12, 0.42, 0.49, ...side(s, 1.1, 1.17));
      }
      // the rail brake between the wheels, the bolster over the beam's dip and the air spring under the body
      block(m, "caseGrey", xc - 0.6, xc + 0.6, 0.08, 0.19, ...side(s, 0.66, 0.82));
      for (const k of [-0.48, 0.4]) block(m, "bogieFrame", xc + k, xc + k + 0.08, 0.19, 0.3, ...side(s, 0.7, 0.92));
      m.scope("air spring", () => {
        const at = (q: number): Ring => ngon(12, q, 0, xc, s * 1.0);
        m.loft("rubberSpring", at(0.27), 0.55, at(0.31), 0.62, false);
        m.loft("rubberSpring", at(0.31), 0.62, at(0.28), 0.69, false); m.cap("rubberSpring", at(0.27), 0.55, false);
        m.prism("spring", at(0.31), 0.69, 0.77); m.cap("spring", at(0.31), 0.69, false);
      });
      extrude(m, "bogieLight", "z", ngon(8, 0.09, 0, xc - 0.02, 0.4), side(s, 1.12, 1.2));
      m.rod("damper", [xc - 0.02, 0.4, s * 1.17], [xc - 0.44, 0.35, s * 1.17], 0.022, 6);
      // cables and brake hoses hanging from the body to the frame
      for (const h of motor ? [[-0.95, -0.72, -0.5], [-0.62, -0.4, -0.12], [0.62, 0.45, 0.2]] : [[-0.7, -0.5, -0.3], [0.7, 0.5, 0.3]]) {
        const a: Vec3 = [xc + h[0]!, 0.76, s * 1.2], b: Vec3 = [xc + h[1]!, 0.36, s * 1.235], c: Vec3 = [xc + h[2]!, 0.27, s * 1.2];
        m.rod("rubberSpring", a, b, 0.017, 5); m.rod("rubberSpring", b, c, 0.017, 5);
      }
      if (motor) {
        // the long yaw damper up to the body, the roll bar's upright link
        m.rod("damper", [xc + 0.98, 0.6, s * 1.29], [xc + 0.12, 0.72, s * 1.32], 0.06, 8);
        m.rod("bogieLight", [xc + 0.12, 0.72, s * 1.32], [xc - 0.08, 0.748, s * 1.33], 0.034, 6);
        block(m, "bogieFrame", xc + 0.92, xc + 1.03, 0.52, 0.68, ...side(s, 1.1, 1.36));
        block(m, "bogieFrame", xc - 0.14, xc - 0.03, 0.68, BODY.B - 0.006, ...side(s, 1.15, 1.38));
        m.rod("bogieLight", [xc - 0.75, 0.24, s * 1.19], [xc - 0.75, 0.74, s * 1.19], 0.04, 6);
        block(m, "bogieFrame", xc - 0.85, xc - 0.65, 0.2, 0.33, ...side(s, 1.1, 1.25));
      }
    }
    for (const x of [-0.3, 0.3]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.28, 0.54, -0.88, 0.88);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * (half + 0.36) - 0.04, xc + k * (half + 0.36) + 0.04, 0.53, 0.66, -0.88, 0.88);
  });
  if (motor) m.scope("motors", () => { for (const k of [-1, 1]) { const c = ngon(10, 0.22, 0, xc + k * (half - 0.4), 0.42); m.sweep("caseDark", "z", c, -0.5, c, 0.5); } });
}
export function motorBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, true); }
export function jointBogie(m: MeshBuilder, xc: number): void { bogie(m, xc, false); }
