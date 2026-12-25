// The Renfe class 446's cars behind the front (es446Nose.ts): the resistor fairing over the motor car, the
// trailer's two pantographs and their cables, what is painted and fixed on the sides round the doors, the
// skirt's louvres and the motor and trailer bogies. See docs/models/spain-trains.md.
//
// Measured through the front's cameras (180M, 281M, 066M; d behind the tip, `tip`): door centres 7.25, 13.07
// and 18.9, the two leaves 1.57 m over both, y 0.775 - 3.215; the band of glass 2.93 to the joint, grey strips
// 0.16 m beside the doors; emblems 10.2, 16.0 and 21.9 at y 3.14, grille d 12.6 - 13.45 y 3.37 - 3.53, "renfe"
// d 2.89 - 3.69 y 3.05; the skirt's louvres d 8.05 - 12.15 y 0.57 - 0.87. Fairing d 4.0 - 19.95 in nine parts, half
// width 0.88 at its foot and 0.68 on top. Bogie opening d 2.46 - 6.3, the rear one 19.8 - 23.7.
// The trailer (066M, a projective fit along the train within 0.6 px): doors 6.6, 12.4 and 18.2 from the joint,
// openings 1.8 - 5.85 and the same from the rear, like the motor car's 5.82 m pitch.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { strokeText } from "./strokeFont.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { singleArm } from "./czElectricKit.ts";
import { decal, outline, paint, plaque } from "./esS130Car.ts";
import { BAND, BODY, hook, JOIN, round, SECTION, word446 } from "./es446Nose.ts";

type At = (d: number) => number;
/** The body's end from the coupling plane inside a joint. */
export const GAP = 0.25;
const round4 = (v: number): number => Math.round(v * 1e4) / 1e4;
/** d behind the tip to d behind the motor car's body front; d behind the trailer's joint to d behind its body front. */
export const tip = (d: number): number => round4(d - JOIN);
export const mid = (d: number): number => round4(d - GAP);
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** The doors: centres, half the width of the two leaves, sill and head; the grey strip beside them. */
export const DOORS = { motor: [tip(7.25), tip(13.07), tip(18.89)], trailer: [mid(6.58), mid(12.4), mid(18.22)], half: 0.785, y: [0.79, 3.215], strip: 0.16 } as const;
/** The pantographs' centres from each end of the trailer's body. */
export const PANTO_D = 2.7;

// ---------------------------------------------------------------------------
// the roof

/** The fairing's half section [y, z]: its foot, the top of the louvred side, the rounded shoulder, the flat top. */
const HOOD: readonly Pt[] = [[3.8, 0.88], [4.06, 0.745], [4.15, 0.68], [4.185, 0.6]];
export const FAIRING = [4.0, 19.95] as const;

/** The resistors' fairing: nine louvred parts between black straps, slanted louvred ends, the dark grid of its top. */
function fairing(m: MeshBuilder, X: At): void {
  const [d0, d1] = [tip(FAIRING[0]), tip(FAIRING[1])], e = Math.sign(X(0) - X(1)), lean = 0.26, H = HOOD.length;
  /** Point j of the section at the front (k 0) or rear end, the ends leaning in as the sides do. */
  const at = (k: 0 | 1, j: number, s: number): Vec3 => { const w = (lean * (HOOD[j]![0] - HOOD[0]![0])) / (HOOD[H - 1]![0] - HOOD[0]![0]); return [X(k === 0 ? d0 + w : d1 - w), HOOD[j]![0], s * HOOD[j]![1]]; };
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const off = (p: Vec3, n: Vec3, h: number): Vec3 => { const l = Math.hypot(n[0], n[1], n[2]); return [p[0] + (n[0] / l) * h, p[1] + (n[1] / l) * h, p[2] + (n[2] / l) * h]; };
  m.scope("resistor fairing", () => {
    for (const s of [1, -1]) {
      const n: readonly Vec3[] = [[0, 0.46, s * 0.89], [0, 0.6, s * 0.8], [0, 0.92, s * 0.4]];
      for (let j = 0; j + 1 < H; j++) quad(j === 0 ? "slot" : "fairing", at(0, j, s), at(1, j, s), at(1, j + 1, s), at(0, j + 1, s), n[j]!);
      // the slats, the straps over them at each joint with their feet on the roof
      for (let k = 0; k < 6; k++) {
        const [t0, t1] = [(k + 0.25) / 6, (k + 0.95) / 6], p = (q: 0 | 1, t: number, h: number): Vec3 => off(mix(at(q, 0, s), at(q, 1, s), t), n[0]!, h);
        quad("louvre", p(0, t0, 0.02), p(1, t0, 0.02), p(1, t1, 0.006), p(0, t1, 0.006), [0, 0.3, s]);
      }
      const N = 9;
      for (let i = 0; i <= N; i++) {
        const c = d0 + 0.06 + ((d1 - d0 - 0.12) * i) / N, x = X(c), low: Vec3 = [x, HOOD[0]![0], s * HOOD[0]![1]], top: Vec3 = [x, HOOD[1]![0], s * HOOD[1]![1]];
        if (i > 0 && i < N) {
          const a = off(low, n[0]!, 0.028), b = off(top, n[0]!, 0.028), w = 0.022, r = off([x, HOOD[2]![0], s * HOOD[2]![1]], n[1]!, 0.01);
          quad("slot", [a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], [0, 0.3, s]);
          quad("slot", [b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]], [r[0] + w, r[1], r[2]], [r[0] - w, r[1], r[2]], [0, 0.7, s]);
        }
        block(m, "gear", x - 0.05, x + 0.05, 3.7, 3.83, ...side(s, 0.8, 0.9));
      }
      // the pale rail along the foot
      block(m, "fairing", ...span(X(d0), X(d1)), 3.775, 3.802, ...side(s, 0.84, 0.893));
    }
    for (const k of [0, 1] as const) {
      const out: Vec3 = [k === 0 ? e : -e, 0.5, 0];
      for (let j = 0; j + 1 < H; j++) quad(j === 0 ? "slot" : "fairing", at(k, j, 1), at(k, j, -1), at(k, j + 1, -1), at(k, j + 1, 1), out);
      for (let i = 0; i < 6; i++) { const [t0, t1] = [(i + 0.25) / 6, (i + 0.95) / 6], p = (s: number, t: number, h: number): Vec3 => off(mix(at(k, 0, s), at(k, 1, s), t), out, h); quad("louvre", p(0.97, t0, 0.018), p(-0.97, t0, 0.018), p(-0.97, t1, 0.006), p(0.97, t1, 0.006), out); }
    }
    // the top: the dark grid in its frame, a pale bar at every joint
    const z = HOOD[H - 1]![1], y = HOOD[H - 1]![0], a = d0 + lean, b = d1 - lean;
    quad("fairing", [X(a), y, z], [X(b), y, z], [X(b), y, -z], [X(a), y, -z], [0, 1, 0]);
    quad("slot", [X(a + 0.08), y + 0.004, z - 0.06], [X(b - 0.08), y + 0.004, z - 0.06], [X(b - 0.08), y + 0.004, 0.06 - z], [X(a + 0.08), y + 0.004, 0.06 - z], [0, 1, 0]);
    const bars = 27;
    for (let i = 1; i < bars; i++) { const c = a + 0.08 + ((b - a - 0.16) * i) / bars, w = i % 3 === 0 ? 0.03 : 0.013; quad(i % 3 === 0 ? "fairing" : "louvre", [X(c - w), y + 0.008, z - 0.06], [X(c + w), y + 0.008, z - 0.06], [X(c + w), y + 0.008, 0.06 - z], [X(c - w), y + 0.008, 0.06 - z], [0, 1, 0]); }
  });
}

/** A strip of the roof across the car between d0 and d1, standing proud of it: a joint of its plates. */
function roofJoint(m: MeshBuilder, X: At, d: number): void {
  for (const s of [1, -1]) paint(m, SECTION, X, s, "gutter", rect(d - 0.012, d + 0.012, BODY.S + 0.01, 3.74), 0.005);
}

/** The trailer's roof: the folded pantograph over its front end, the cables between both, the arresters' boxes. */
function trailerRoof(m: MeshBuilder, X: At, L: number): void {
  const e = Math.sign(X(0) - X(1)), y = BODY.C;
  m.scope("pantograph 1", () => singleArm(m, { xc: X(PANTO_D), roofY: y, baseY: y + 0.25, h: e, raised: false }));
  m.scope("roof cables", () => {
    // two grey cables side by side along the right edge, clipped to the roof, rising to each pantograph's frame
    const a = PANTO_D + 1.5, b = L - PANTO_D - 1.5;
    for (const z of [0.8, 0.86]) {
      m.rod("cable", [X(a), y + 0.045, e * z], [X(b), y + 0.045, e * z], 0.024, 6);
      for (const [p, k] of [[a, -1], [b, 1]] as const) {
        m.rod("cable", [X(p), y + 0.045, e * z], [X(p + k * 0.55), y + 0.1, e * (z - 0.1)], 0.024, 6);
        m.rod("cable", [X(p + k * 0.55), y + 0.1, e * (z - 0.1)], [X(p + k * 0.95), y + 0.27, e * 0.47], 0.024, 6);
      }
    }
    for (let i = 0; i <= 8; i++) { const c = X(a + ((b - a) * i) / 8); block(m, "gear", c - 0.03, c + 0.03, y - 0.04, y + 0.075, ...span(e * 0.76, e * 0.9)); }
    for (const c of [a - 0.35, b + 0.35]) {
      block(m, "acGrey", X(c) - 0.19, X(c) + 0.19, y - 0.03, y + 0.3, ...span(e * 0.28, e * 0.58));
      const k = c < L / 2 ? 1 : -1;
      m.rod("rubber", [X(c - k * 0.19), y + 0.2, e * 0.43], [X(c - k * 0.42), y + 0.24, e * 0.43], 0.035, 8);
    }
  });
  m.scope("roof plates", () => { for (const d of [L / 3, (2 * L) / 3]) roofJoint(m, X, d); });
}

// ---------------------------------------------------------------------------
// the sides

/** Loose triangles on side s, u along the reading direction over [d, d + w], v up from y. */
function mark(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, w: number, y: number, proud = 0.005): void {
  const back = s * Math.sign(X(0) - X(1)) < 0;
  decal(m, SECTION, X, s, mat, tris.map(([u, v]): Pt => [back ? d + u : d + w - u, y + v]), proud);
}

/** One leaf of a door: white, dark in the window band with a tall pane, its rubber edge and handle; plug and slide. */
export function door446(m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const slide = i % 2 === 0 ? -1 : 1, dx = X(d0 + slide * (d1 - d0)) - X(d0), a = d0 + 0.01, b = d1 - 0.01, [y0, y1] = DOORS.y, meet = slide > 0 ? d0 : d1;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      for (const [mat, lo, hi] of [["white", y0, BAND[0]], ["strip", BAND[0], BAND[1]], ["white", BAND[1], y1]] as const) paint(mm, SECTION, X, s, mat, rect(a, b, lo, hi), 0.012);
      // the inner face, seen through the open door across the car
      paint(mm, SECTION, X, s, "white", rect(a, b, y0, y1), 0.004, true);
      // the leaf's foot and front edges, its thickness showing below the white side's hem
      paint(mm, SECTION, X, s, "gap", rect(Math.min(meet, meet + slide * 0.02), Math.max(meet, meet + slide * 0.02), y0, y1), 0.016);
      paint(mm, SECTION, X, s, "seam", rect(a, b, 1.532, 1.544), 0.016);
      const h = meet + slide * 0.1;
      paint(mm, SECTION, X, s, "gap", rect(h - 0.018, h + 0.018, 1.99, 2.4), 0.022);
    });
    mm.scope("glass", () => { const g = meet + slide * 0.16, k = meet + slide * 0.67; paint(mm, SECTION, X, s, "glass", plaque(Math.min(g, k), Math.max(g, k), BAND[0] + 0.03, BAND[1] - 0.03, 0.03), 0.0165); });
  }));
  return true;
}

/** Round a door: its seams, the grey strips of the band beside it, the gutter over it, the step under it. */
function doorway(m: MeshBuilder, X: At, s: number, d: number): void {
  const { half, y, strip } = DOORS;
  for (const k of [-1, 1]) {
    const a = d + k * half, b = d + k * (half + strip);
    paint(m, SECTION, X, s, "strip", rect(Math.min(a, b), Math.max(a, b), BAND[0], BAND[1]), 0.006);
    paint(m, SECTION, X, s, "gap", rect(a - 0.008, a + 0.008, y[0], y[1]), 0.009);
  }
  paint(m, SECTION, X, s, "gap", rect(d - half, d + half, y[1], y[1] + 0.014), 0.009);
  block(m, "gutter", ...span(X(d - 0.5), X(d + 0.3)), y[1] + 0.075, y[1] + 0.1, ...side(s, 1.42, 1.465));
  // the dark gap over the step, the step
  paint(m, SECTION, X, s, "gap", rect(d - half, d + half, y[0] - 0.035, y[0]), 0.004);
  block(m, "steel", ...span(X(d - half + 0.03), X(d + half - 0.03)), y[0] - 0.06, y[0] - 0.035, ...side(s, 1.4, 1.478));
}

/** What is painted and fixed on one side of a car. */
function sideMarks(m: MeshBuilder, X: At, s: number, end: boolean, L: number, number: string): void {
  const at = end ? tip : mid, doors = end ? DOORS.motor : DOORS.trailer, { half, strip } = DOORS;
  doors.forEach((d, i) => m.scope(`doorway ${i + 1}`, () => doorway(m, X, s, d)));
  m.scope("window band", () => {
    // the slim joints between the panes, the small hinged vents in their grey frames
    const stops = [end ? at(2.93) : 0.12, ...doors.flatMap((d) => [d - half - strip, d + half + strip]), L - 0.12];
    for (let i = 0; i + 1 < stops.length; i += 2) {
      const [a, b] = [stops[i]!, stops[i + 1]!], parts = Math.round((b - a) / 1.35);
      for (let k = 1; k < parts; k++) { const d = a + ((b - a) * k) / parts; paint(m, SECTION, X, s, "strip", rect(d - 0.01, d + 0.01, BAND[0] + 0.03, BAND[1] - 0.03), 0.017); }
      if (i === 2) continue;
      const w = (b - a) / parts, v0 = i === 0 ? a : b - w;
      outline(m, SECTION, X, s, "vent", plaque(v0 + 0.04, v0 + w - 0.08, 2.56, BAND[1] - 0.035, 0.05), 0.024, 0.021);
    }
  });
  m.scope("side marks", () => {
    // the pale crease along the car, broken by the doors; the gutter at the roof's edge
    const runs = [0, ...doors.flatMap((d) => [d - half - 0.02, d + half + 0.02]), L];
    for (let i = 0; i + 1 < runs.length; i += 2) paint(m, SECTION, X, s, "seam", rect(runs[i]!, runs[i + 1]!, 1.6, 1.61), 0.004);
    paint(m, SECTION, X, s, "gutter", rect(0, L, BODY.S - 0.022, BODY.S - 0.002), 0.004);
    // the red marks with their white hook over the windows
    for (const d of end ? [at(10.2), at(16.0), at(21.9)] : [at(3.2), at(9.5), at(15.3)]) { mark(m, X, s, "red", round(0.115, 16), d, 0, 3.12); mark(m, X, s, "white", hook(0.115), d, 0, 3.12, 0.009); }
    // the air grille over the second door
    const g = end ? at(13.0) : at(12.4);
    paint(m, SECTION, X, s, "slot", rect(g - 0.42, g + 0.42, 3.37, 3.47), 0.009);
    for (let k = 0; k < 3; k++) paint(m, SECTION, X, s, "louvre", rect(g - 0.4, g + 0.4, 3.385 + 0.03 * k, 3.397 + 0.03 * k), 0.013);
    if (end) mark(m, X, s, "logo", word446(0.78, 0.112, 0.25), at(2.93), 0.8, 3.055);
    else mark(m, X, s, "logo", strokeText(`${number}R`, 0, 0, 0.13, 0.09, 0.03, false, 0.022), at(23.2), 0.45, 3.06);
    // the plate of the car's type by the joint
    mark(m, X, s, "gap", [[0, 0], [0.3, 0], [0.3, 0.09], [0, 0], [0.3, 0.09], [0, 0.09]], end ? L - 0.75 : 0.45, 0.3, 3.1);
  });
  m.scope("skirt", () => {
    // between the doors: footholds under the hem, louvred cases ahead, plain flaps behind
    const lid = (a: number, b: number): void => outline(m, SECTION, X, s, "gap", rect(a, b, 0.52, 0.915), 0.012, 0.004);
    const a = doors[0]! + half + 0.06, b = doors[1]! - half - 0.06, c = doors[1]! + half + 0.06, f = doors[2]! - half - 0.06, h = (b - a) / 3;
    for (const [p, q] of end ? [[a, a + h * 1.05], [a + h * 1.1, b - 0.3]] as const : [[b - h * 1.2, b - 0.2]] as const) {
      for (let k = 0; k < 6; k++) paint(m, SECTION, X, s, k % 2 === 0 ? "slot" : "louvre", rect(p + 0.06, q - 0.06, 0.55 + 0.044 * k, 0.55 + 0.044 * (k + 1)), k % 2 === 0 ? 0.004 : 0.01);
      paint(m, SECTION, X, s, "gap", rect(p + 0.2, q - 0.2, 0.85, 0.925), 0.006);
      lid(p, q);
    }
    for (const [p, q] of end ? [[c, c + 1.3], [c + 1.4, f - 1.4], [f - 1.3, f]] as const : [[a, a + 1.3], [c, c + 1.9], [c + 2.0, f]] as const) {
      lid(p, q);
      paint(m, SECTION, X, s, "gap", rect(p + 0.35, p + 0.75, 0.855, 0.92), 0.006);
    }
  });
}

/** The dark belly between the bogies' openings, the transformer and converter cases hanging in it. */
function underfloor(m: MeshBuilder, X: At, from: number, to: number, end: boolean): void {
  m.scope("underfloor", () => {
    const w = 1.36, y = BODY.B + 0.002, lo = 0.3;
    m.slab("under", [[X(from), y, w], [X(to), y, w], [X(to - 0.2), lo, w - 0.06], [X(from + 0.2), lo, w - 0.06]], [0, 0, -2 * w + 0.06]);
    if (end) block(m, "gear", ...span(X(from + 1.2), X(from + 4.6)), 0.24, 0.31, -1.1, 1.1);
  });
}

/** Everything the series kit leaves to the 446 on a car; `reach` half the skirt's opening over a bogie. */
export function fittings446(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, reach: number, number: string): void {
  const L = car.length, e = Math.sign(X(0) - X(1));
  m.scope("roof equipment", () => {
    if (!car.end) { trailerRoof(m, X, L); return; }
    fairing(m, X);
    // the hatch beside the fairing on the right, the roof's joints behind it
    block(m, "gear", ...span(X(tip(7.3)), X(tip(7.95))), 3.68, 3.83, ...span(-e * 0.98, -e * 1.22));
    m.scope("roof plates", () => { for (const d of [tip(8.6), tip(14.5), tip(20.6)]) roofJoint(m, X, d); });
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideMarks(m, X, s, car.end, L, number));
  underfloor(m, X, car.trucks[0]! + reach + 0.004, car.trucks[1]! - reach - 0.004, car.end);
}

// ---------------------------------------------------------------------------
// the running gear

/** Half the wheelbase, the wheels' radius. */
export const BOGIE = { half: 1.25, r: 0.46 } as const;

function wheelset(m: MeshBuilder, x: number): void {
  const { r } = BOGIE, N = 20, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    m.sweep("steel", "z", ngon(8, 0.09, 0, x, ay), -1.05, ngon(8, 0.09, 0, x, ay), 1.05);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.7, 0.835));
      extrude(m, "wheel", "z", ngon(14, r * 0.79, 0, x, ay), side(s, 0.835, 0.85));
    }
  });
}

/** Half of one side frame's outline from the middle out over an axle: low between the wheels, up over the box in one slant. */
const FRAME_TOP: readonly Pt[] = [[0, 0.52], [0.42, 0.53], [0.7, 0.8], [1.62, 0.8]], FRAME_LOW: readonly Pt[] = [[0, 0.27], [0.55, 0.29], [0.83, 0.67], [1.62, 0.69]];

/** The axle box on side s (`k` the way out along the car): the big round bearing housing on its rocker, the rubber springs over it, the upright damper on its inner side. */
function axleBox(m: MeshBuilder, x: number, s: number, k: number): void {
  const ay = BOGIE.r;
  m.scope("axle box", () => {
    extrude(m, "axleBox", "z", ngon(12, 0.2, 0, x, ay), side(s, 0.95, 1.22));
    extrude(m, "damper", "z", ngon(10, 0.12, 0, x, ay), side(s, 1.22, 1.25));
    const horn: Ring = [[x - 0.2, 0.2], [x + 0.2, 0.2], [x + 0.15, 0.4], [x - 0.15, 0.4]];
    extrude(m, "axleBox", "z", horn, side(s, 1.0, 1.18));
    for (const [y0, y1, r] of [[0.62, 0.66, 0.16], [0.66, 0.7, 0.13]] as const) m.prism("rubber", ngon(10, r, 0, x, s * 1.09), y0, y1);
    // the brake's cylinder and hanger outside the wheel
    m.rod("axleBox", [x + k * 0.26, 0.72, s * 1.17], [x + k * 0.36, 0.26, s * 1.17], 0.035, 6);
    block(m, "axleBox", ...span(x + k * 0.27, x + k * 0.42), 0.2, 0.36, ...side(s, 1.06, 1.2));
    m.rod("rubber", [x + k * 0.18, 0.82, s * 1.2], [x + k * 0.3, 0.45, s * 1.22], 0.016, 5);
  });
}

/** A bogie of the 446: frames dropped between the wheels, air springs, the tall dampers beside the axles, the reservoir over it, motors in the motor car's. */
export function drawBogie446(m: MeshBuilder, xc: number): void {
  const { half } = BOGIE;
  for (const k of [-1, 1]) wheelset(m, xc + k * half);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const on = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + k * x, y]), t = on(FRAME_TOP), l = on(FRAME_LOW);
        if (k > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.98, 1.18)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.98, 1.18));
        axleBox(m, xc + k * half, s, k);
        // the tall damper inside the axle, down to its bracket
        const x = xc + k * (half - 0.47);
        m.rod("damper", [x, 0.42, s * 1.26], [x, 0.78, s * 1.26], 0.07, 10);
        m.rod("axleBox", [x, 0.78, s * 1.26], [x, 0.93, s * 1.26], 0.035, 6);
        block(m, "axleBox", x - 0.1, x + 0.1, 0.32, 0.42, ...side(s, 1.1, 1.31));
        m.rod("bogieFrame", [x, 0.35, s * 1.2], [x, 0.2, s * 1.2], 0.05, 6);
      }
      m.scope("suspension", () => {
        m.prism("axleBox", ngon(12, 0.3, 0, xc, s * 1.02), 0.5, 0.58);
        m.prism("rubberSpring", ngon(14, 0.27, 0, xc, s * 1.02), 0.58, 0.9);
        m.prism("axleBox", ngon(12, 0.3, 0, xc, s * 1.02), 0.9, BODY.A + 0.02);
        // the lifting eyes on the frame
        for (const q of [-0.12, 0.12]) block(m, "axleBox", xc + q - 0.02, xc + q + 0.02, 0.34, 0.44, ...side(s, 1.18, 1.2));
        m.rod("axleBox", [xc + 0.34, 0.8, s * 1.13], [xc + 0.68, 0.8, s * 1.13], 0.11, 10);
        m.rod("axleBox", [xc - 0.7, 0.62, s * 1.21], [xc + 0.7, 0.62, s * 1.21], 0.025, 6);
      });
    }
    for (const dx of [-0.26, 0.26]) block(m, "bogieFrame", xc + dx - 0.14, xc + dx + 0.14, 0.42, 0.72, -1.0, 1.0);
    for (const k of [-1, 1]) block(m, "bogieFrame", ...span(xc + k * 1.76, xc + k * 1.64), 0.66, 0.78, -1.15, 1.15);
  });
  m.scope("motors", () => {
    for (const k of [-1, 1]) {
      const q = ngon(10, 0.24, 0, xc + k * (half - 0.56), 0.52), g = ngon(10, 0.29, 0, xc + k * half, BOGIE.r);
      m.sweep("gear", "z", q, -0.55, q, 0.36);
      m.sweep("bogieFrame", "z", g, 0.36, g, 0.55);
    }
  });
}

