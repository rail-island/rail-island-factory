// The Renfe class 592's cars behind the fronts (es592Nose.ts): the two humps across every car's roof over its
// doors, the engines' exhaust, the narrow single-leaf doors reaching below the side, what is fixed on the
// sides, the machinery under the floor and the bogies. See docs/models/spain-trains.md.
//
// Measured through the cameras of es592Nose.ts (d behind the tip on the motor car, `tip`; behind the trailer's
// end on the trailer, a fit of its own within 1.1 px on the train from above):
//   humps: flat top y 3.91 half 1.19, foot on the roof's edge y 3.33 half 1.34, ends steep: foot d 6.69 - 9.28 and
//     14.63 - 16.88, top 0.14 - 0.2 m in; the trailer's 6.22 - 8.98 and 14.2 - 16.87. Grilles y 3.38 - 3.87: two panes on the
//     car's left (d 7.31 - 8.70) and on both sides of the second hump, one narrow pane on the first one's right (7.0 - 7.96)
//   exhaust (motor cars, right): the duct behind the first hump d 9.4 - 9.8 z 1.2 - 1.4, its flat lid y 3.93 z 0.85 - 1.27
//   doors: leaves d 7.19 - 8.27 and 15.03 - 16.01, foot y 0.62, windows y 1.86 - 2.85; step y 0.42
//   windows y 1.85 - 2.86: 2.12 - 2.87, 4.18 - 4.67, 5.06 - 6.43; left 8.98 - 10.35, 10.95 - 12.33, 12.9 - 14.27; right a
//     narrow one 8.91 - 9.44 and a blank panel; 16.83 - 18.14, 18.71 - 20.0, 20.63 - 21.95; gutter y 3.12
//   hem y 0.925, lower at the car's ends (y 0.73) behind the bogies

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { extrude } from "./dieselParts.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { decal, paint } from "./esS130Car.ts";
import { word446 } from "./es446Nose.ts";
import { BODY, JOIN, SECTION } from "./es592Nose.ts";

type At = (d: number) => number;
type Span = readonly [number, number];
type Band = readonly [number, number, string];
const round4 = (v: number): number => Math.round(v * 1e4) / 1e4;
/** d behind the tip to d behind the motor car's body front. */
export const tip = (d: number): number => round4(d - JOIN);
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const tipSpan = ([a, b]: Span): Span => [tip(a), tip(b)];

/** The windows' and the doors' heights; the doors' leaves. */
export const WINDOW_Y: Span = [1.85, 2.86];
export const DOOR = { y: [0.96, 3.06], foot: 0.62, glass: [1.865, 2.85] } as const;
export const M_DOORS: readonly Span[] = ([[7.19, 8.27], [15.03, 16.01]] as const).map(tipSpan);
export const R_DOORS: readonly Span[] = [[6.79, 7.86], [14.58, 15.65]];
/** The motor car's windows on both sides, on the left alone, on the right alone; the trailer's. */
export const M_WINDOWS: readonly Span[] = ([[2.1, 2.88], [4.16, 4.69], [5.04, 6.45], [10.94, 12.35], [12.89, 14.29], [16.81, 18.16], [18.69, 20.02], [20.61, 21.97]] as const).map(tipSpan);
export const M_LEFT: readonly Span[] = ([[8.96, 10.37]] as const).map(tipSpan);
export const M_RIGHT: readonly Span[] = ([[8.89, 9.46]] as const).map(tipSpan);
export const R_WINDOWS: readonly Span[] = [[0.83, 2.2], [2.78, 4.17], [4.71, 6.1], [8.52, 9.9], [10.43, 11.81], [12.44, 13.84], [16.27, 17.67], [18.2, 19.6], [20.1, 21.5]];
/** The humps' feet along the car. */
export const M_HUMPS: readonly Span[] = [[6.69, 9.28], [14.63, 16.88]];
export const R_HUMPS: readonly Span[] = [[6.22, 8.98], [14.2, 16.87]];
export const HUMP = { top: 3.91, foot: 3.31, topHalf: 1.19, footHalf: 1.35, lean: 0.17 } as const;

// ---------------------------------------------------------------------------
// the roof

/** One hump: a box across the roof with steep ends and leaning sides; `panes` the grilles on the car's right and left, [d0, d1] from its foot. */
function hump(m: MeshBuilder, X: At, [d0, d1]: Span, panes: { right: readonly Span[]; left: readonly Span[] }): void {
  const e = Math.sign(X(0) - X(1)), { top, foot, topHalf, footHalf, lean } = HUMP;
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, z];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  const h = top - foot, k = (footHalf - topHalf) / h;
  /** A place on the leaning side s at (d, y), `out` off it. */
  const wall = (s: number, d: number, y: number, out: number): Vec3 => at(d, y + out * k, s * (footHalf - (y - foot) * k + out));
  for (const [a, b, n] of [[d0, d0 + lean, e], [d1, d1 - lean, -e]] as const) quad("hump", at(a, foot, footHalf), at(a, foot, -footHalf), at(b, top, -topHalf), at(b, top, topHalf), [n, lean / h, 0]);
  for (const s of [1, -1]) quad("humpSide", at(d0, foot, s * footHalf), at(d1, foot, s * footHalf), at(d1 - lean, top, s * topHalf), at(d0 + lean, top, s * topHalf), [0, k, s]);
  quad("humpTop", at(d0 + lean, top, topHalf), at(d1 - lean, top, topHalf), at(d1 - lean, top, -topHalf), at(d0 + lean, top, -topHalf), [0, 1, 0]);
  m.scope("grilles", () => {
    for (const s of [1, -1]) for (const [a, b] of s > 0 ? panes.right : panes.left) {
      const [y0, y1] = [3.385, 3.865], slats = 8;
      quad("slot", wall(s, d0 + a, y0, 0.005), wall(s, d0 + b, y0, 0.005), wall(s, d0 + b, y1, 0.005), wall(s, d0 + a, y1, 0.005), [0, k, s]);
      // each louvre leans out at its foot
      for (let i = 0; i < slats; i++) { const y = y0 + ((y1 - y0) * (i + 0.12)) / slats, t = y + (0.62 * (y1 - y0)) / slats; quad("louvre", wall(s, d0 + a + 0.03, y, 0.028), wall(s, d0 + b - 0.03, y, 0.028), wall(s, d0 + b - 0.03, t, 0.01), wall(s, d0 + a + 0.03, t, 0.01), [0, 0.5, s]); }
    }
  });
  m.scope("hump top", () => {
    // the pipes along its edges on their clips, the two fans under their flat covers
    const [a, b] = [d0 + lean + 0.03, d1 - lean - 0.03];
    for (const d of [a, b]) {
      m.rod("rubber", at(d, top + 0.022, -topHalf + 0.03), at(d, top + 0.022, topHalf - 0.03), 0.018, 6);
      for (const z of [-0.7, 0.7]) block(m, "rubber", X(d) - 0.03, X(d) + 0.03, top - 0.01, top + 0.05, z - 0.03, z + 0.03);
    }
    const c = (d0 + d1) / 2;
    for (const z of [-0.56, 0.56]) {
      m.prism("fan", ngon(10, 0.46, 0, X(c), z), top - 0.01, top + 0.03);
      m.cap("slot", ngon(10, 0.38, 0, X(c), z), top + 0.034, true);
      for (const q of [0, 1]) { const w = (q / 2) * Math.PI, x = 0.36 * Math.cos(w), v = 0.36 * Math.sin(w); m.rod("fan", [X(c) - x, top + 0.04, z - v], [X(c) + x, top + 0.04, z + v], 0.01, 4); }
      m.prism("fan", ngon(8, 0.1, 0, X(c), z), top + 0.03, top + 0.055);
    }
  });
}

/** The engines' exhaust behind the first hump on the car's right: the duct up the roof's edge, the flat black lid on it. */
function exhaust592(m: MeshBuilder, X: At): void {
  m.scope("exhaust", () => {
    const [a, b] = span(X(tip(9.42)), X(tip(9.8))), lo: Ring = [[a, 1.02], [b, 1.02], [b, 1.405], [a, 1.405]], hi: Ring = [[a, 0.92], [b, 0.92], [b, 1.215], [a, 1.215]];
    // seen from above the rings wind clockwise in z, as `ngon` does
    m.loft("duct", [...lo].reverse(), 3.3, [...hi].reverse(), 3.885);
    const [l0, l1] = span(X(tip(9.2)), X(tip(9.95))), y = 3.955;
    block(m, "exhaust", l0, l1, 3.885, y, 0.84, 1.27);
    // the smoke rolls out over the lid's outer edge
    m.emit("smoke", [(l0 + l1) / 2, y, 1.27], 0.07);
  });
}

function roof(m: MeshBuilder, X: At, end: boolean, L: number): void {
  const at = end ? tip : (d: number): number => d;
  m.scope("humps", () => (end ? M_HUMPS : R_HUMPS).forEach(([a, b], i) => m.scope(`hump ${i + 1}`, () => {
    const two: Span[] = [[0.42, 1.12], [1.2, 1.9]], one: Span[] = [[0.35, 1.1]];
    hump(m, X, [at(a), at(b)], { right: i === 0 ? one : two, left: two });
  })));
  if (end) exhaust592(m, X);
  m.scope("roof edge", () => {
    for (const s of [1, -1]) {
      paint(m, SECTION, X, s, "gutter", rect(0, L, 3.112, 3.128), 0.012);
      paint(m, SECTION, X, s, "seam", rect(0, L, 3.226, 3.236), 0.005);
      // the roof's welded joints
      for (const d of end ? [3.4, 11.95, 19.6].map(tip) : [3.0, 11.45, 19.7]) paint(m, SECTION, X, s, "gutter", rect(d - 0.01, d + 0.01, 3.24, 3.775), 0.005);
    }
  });
}

// ---------------------------------------------------------------------------
// the sides

/** A door's one narrow leaf in its paint, its foot hanging under the hem, its tall window; it plugs out and slides along the car. */
export const door592 = (bands: readonly Band[]) => (m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean => {
  const dx = X(d0 + (i === 0 ? -1 : 1) * (d1 - d0)) - X(d0), a = d0 + 0.012, b = d1 - 0.012, top = DOOR.y[1], [g0, g1] = DOOR.glass;
  openable(m, (mm, o) => mm.moved(plugMove(o, s, dx), () => {
    mm.scope("leaf", () => {
      let y: number = BODY.A;
      for (const [lo, hi, mat] of bands) { const p = Math.max(y, lo), q = Math.min(top, hi); if (q > p) paint(mm, SECTION, X, s, mat, rect(a, b, p, q), 0.012); }
      y = DOOR.foot;
      block(mm, bands[0]![2], ...span(X(a), X(b)), y, BODY.A, ...side(s, 1.385, BODY.W + 0.012));
      // the inner face, seen through the open door across the car
      paint(mm, SECTION, X, s, "white", rect(a, b, BODY.A, top), 0.004, true);
      // the leaf's own edges ahead and behind
      for (const [d, n] of [[a, -1], [b, 1]] as const) {
        const z0 = BODY.W, z1 = BODY.W * BODY.lean, q = (y: number, z: number, out: number): Vec3 => [X(d), y, s * (z + out)], u = [q(BODY.A, z0, -0.03), q(top, z1, -0.03), q(top, z1, 0.012), q(BODY.A, z0, 0.012)] as const;
        mm.facets("gap", [u[0], u[1], u[2], u[0], u[2], u[3]], [Math.sign(X(1) - X(0)) * n, 0, 0]);
      }
      // the leaf's rubber edge, its louvres, its handle
      paint(mm, SECTION, X, s, "gap", rect(i === 0 ? b - 0.02 : a, i === 0 ? b : a + 0.02, BODY.A, top), 0.016);
      if (i === 1) for (const c of [(a + b) / 2 - 0.16, (a + b) / 2 + 0.16]) for (let k = 0; k < 4; k++) paint(mm, SECTION, X, s, "slot", rect(c - 0.12, c + 0.12, 1.015 + 0.08 * k, 1.048 + 0.08 * k), 0.016);
      const h = i === 0 ? b - 0.1 : a + 0.1;
      paint(mm, SECTION, X, s, "gap", rect(h - 0.03, h + 0.03, 1.55, 1.68), 0.018);
    });
    mm.scope("glass", () => {
      const p = (w: number, r: number): Pt[] => { const [u0, u1, v0, v1] = [a + 0.12 + w, b - 0.12 - w, g0 + w, g1 - w]; return [[u0 + r, v0], [u1 - r, v0], [u1, v0 + r], [u1, v1 - r], [u1 - r, v1], [u0 + r, v1], [u0, v1 - r], [u0, v0 + r]]; };
      paint(mm, SECTION, X, s, "rubber", p(0, 0.08), 0.016);
      paint(mm, SECTION, X, s, "glass", p(0.03, 0.07), 0.02);
    });
  }));
  return true;
};

/** Round a door: its seams, the dark well and the step under it. */
function doorway(m: MeshBuilder, X: At, s: number, [d0, d1]: Span): void {
  for (const d of [d0, d1]) paint(m, SECTION, X, s, "gap", rect(d - 0.011, d + 0.011, BODY.A, DOOR.y[1]), 0.005);
  paint(m, SECTION, X, s, "gap", rect(d0 - 0.011, d1 + 0.011, DOOR.y[1], DOOR.y[1] + 0.018), 0.005);
  const x = span(X(d0 + 0.03), X(d1 - 0.03));
  block(m, "under", ...x, 0.6, BODY.B + 0.004, ...side(s, 0.95, 1.37));
  // the step on its two brackets
  block(m, "step", x[0], x[1], 0.41, 0.445, ...side(s, 1.12, 1.5));
  for (const q of [x[0] + 0.12, x[1] - 0.16]) block(m, "under", q, q + 0.04, 0.4, 0.62, ...side(s, 1.14, 1.2));
}

/** Loose triangles on side s, u along the reading direction over [d, d + w], v up from y. */
function mark(m: MeshBuilder, X: At, s: number, mat: string, tris: readonly Pt[], d: number, w: number, y: number, proud = 0.005): void {
  const back = s * Math.sign(X(0) - X(1)) < 0;
  decal(m, SECTION, X, s, mat, tris.map(([u, v]): Pt => [back ? d + u : d + w - u, y + v]), proud);
}

/** What differs between the two builds on a car's side: the marks, the crew door on the left. */
export interface SideLook { name?: string; number?: string; leftDoor?: boolean }

function sideMarks(m: MeshBuilder, X: At, s: number, end: boolean, L: number, look: SideLook): void {
  (end ? M_DOORS : R_DOORS).forEach((d, i) => m.scope(`doorway ${i + 1}`, () => doorway(m, X, s, d)));
  m.scope("vents", () => {
    // the hinged upper part of the first window of every group
    for (const [a, b] of end ? [M_WINDOWS[2]!, M_WINDOWS[3]!, M_WINDOWS[5]!] : [R_WINDOWS[0]!, R_WINDOWS[3]!, R_WINDOWS[6]!]) paint(m, SECTION, X, s, "vent", rect(a + 0.05, b - 0.05, 2.545, 2.575), 0.02);
  });
  m.scope("side marks", () => {
    // the black rubber round the car's inner ends
    for (const d of end ? [L - 0.06] : [0, L - 0.06]) paint(m, SECTION, X, s, "rubber", rect(d, d + 0.06, 1.83, 3.76), 0.004);
    // the original's crew door on the left holds the first window: its seams, the folded handrail behind it
    if (end && look.leftDoor && s < 0) {
      const [a, b] = [0.005, tip(3.15)];
      paint(m, SECTION, X, s, "seam", rect(a, a + 0.012, 1.2, 3.1), 0.004);
      paint(m, SECTION, X, s, "seam", rect(b - 0.012, b, 1.2, 3.1), 0.004);
      paint(m, SECTION, X, s, "seam", rect(a + 0.012, b - 0.012, 1.2, 1.212), 0.004);
      const z = s * (BODY.W + 0.04);
      m.rod("handrail", [X(b + 0.04), 1.68, z], [X(b + 0.8), 1.7, z], 0.016, 6);
      for (const d of [b + 0.08, b + 0.76]) m.rod("handrail", [X(d), 1.69, z], [X(d), 1.69, s * (BODY.W - 0.01)], 0.014, 5);
    }
    // the inner ends dark round the edge, as the gap between two cars looks
    for (const [d, o] of end ? [[L, 1]] as const : [[0, -1], [L, 1]] as const) {
      const x = X(d + o * 0.004), ring = SECTION.slice(2), inner = ring.map(([y, z]): Pt => [Math.min(y, 3.5), Math.min(z, 1.2)]), n: Vec3 = [Math.sign(X(1) - X(0)) * o, 0, 0];
      for (let i = 0; i + 1 < ring.length; i++) {
        const p = (q: Pt): Vec3 => [x, q[0], s * Math.max(0, q[1] - 0.002)], [a, b, c, e] = [p(ring[i]!), p(ring[i + 1]!), p(inner[i + 1]!), p(inner[i]!)];
        m.facets("under", [a!, b!, c!, a!, c!, e!], n);
      }
    }
    if (end && look.number) mark(m, X, s, "lettering", strokeText(look.number, 0, 0, 0.125, 0.085, 0.032, false, 0.02), tip(2.2), 0.46, 2.945);
    if (look.name) for (const d of end ? [tip(11.4)] : [10.9]) mark(m, X, s, "purple", word446(0.72, 0.11, 0.25, 0.15), d, 0.72, 1.6);
  });
  // the hem hanging lower behind the bogies at the car's joints
  m.scope("hem", () => {
    const foot = 0.73, z = side(s, 1.36, BODY.W * 0.995 - 0.002);
    for (const [a, b, c] of end ? [[tip(21.55), tip(21.75), L - 0.02]] as const : [[0.95, 0.75, 0.02], [L - 0.95, L - 0.75, L - 0.02]] as const) {
      const q: Vec3[] = [[X(a), BODY.B + 0.004, z[1]], [X(b), foot, z[1]], [X(c), foot, z[1]], [X(c), BODY.B + 0.004, z[1]]];
      m.slab("skirtG", q, [0, 0, z[0] - z[1]]);
    }
  });
}

// ---------------------------------------------------------------------------
// under the floor

/** The machinery between the bogies: a solid core and, on both sides, engine, silencer, tanks, louvred coolers and cases, each under the hem. */
function underfloor(m: MeshBuilder, X: At, end: boolean, from: number, to: number): void {
  const top = BODY.B + 0.003, doors = end ? M_DOORS : R_DOORS;
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, ...span(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("underfloor", () => {
    box("under", from, to, 0.42, top, -0.94, 0.94);
    box("engine", from + 0.4, to - 0.5, 0.29, 0.43, -0.7, 0.7);
    const [p, q, r] = [doors[0]![0] - 0.06, doors[0]![1] + 0.06, doors[1]![0] - 0.06], t = doors[1]![1] + 0.06;
    for (const s of [1, -1]) {
      const z = (a: number, b: number): [number, number] => side(s, a, b);
      const crate = (mat: string, d0: number, d1: number, y0: number, out = 1.32): void => {
        box(mat, d0, d1, y0, top - 0.004, ...z(0.93, out));
        // its lid's edge and two latches
        box("gap", d0 + 0.04, d1 - 0.04, y0 + 0.03, y0 + 0.045, ...z(out - 0.01, out + 0.006));
        for (const k of [0.25, 0.75]) box("steelDark", d0 + (d1 - d0) * k - 0.03, d0 + (d1 - d0) * k + 0.03, y0 + 0.2, y0 + 0.28, ...z(out - 0.01, out + 0.014));
      };
      const cooler = (d0: number, d1: number, y0: number): void => {
        box("gear", d0, d1, y0, top - 0.004, ...z(0.93, 1.3));
        const n = 6;
        for (let k = 0; k < n; k++) box("louvre", d0 + 0.05, d1 - 0.05, y0 + 0.04 + (0.42 * k) / n, y0 + 0.075 + (0.42 * k) / n, ...z(1.29, 1.318));
      };
      const drum = (mat: string, d0: number, d1: number, rad: number, y: number, c: number): void => {
        const g = ngon(12, rad, 0, s * c, y);
        m.sweep(mat, "x", g, Math.min(X(d0), X(d1)), g, Math.max(X(d0), X(d1)));
        for (const k of mat === "tank" ? [0.5] : [0.2, 0.8]) { const h = ngon(12, rad + 0.012, 0, s * c, y), x = X(d0 + (d1 - d0) * k); m.sweep("gear", "x", h, x - 0.025, h, x + 0.025); }
      };
      const flip = s > 0 === end;
      if (p - from > 0.5) crate("crate", from + 0.05, p, 0.36, 1.3);
      // behind the first door the silencer, the intake drum facing out, then the engine or the generator
      const a = flip ? q : r - (r - q), w = r - q;
      drum("silencer", a + 0.05, a + 1.3, 0.215, 0.67, 1.12);
      extrude(m, "drum", "z", ngon(14, 0.24, 0, X(a + 1.62), 0.66), z(0.9, 1.31));
      extrude(m, "slot", "z", ngon(12, 0.17, 0, X(a + 1.62), 0.66), z(1.31, 1.316));
      if (flip) { crate("engine", a + 1.95, a + w * 0.58, 0.36, 1.27); cooler(a + w * 0.6, a + w * 0.83, 0.4); crate("crate", a + w * 0.85, r, 0.44); }
      else { cooler(a + 1.95, a + w * 0.52, 0.4); crate("engine", a + w * 0.54, a + w * 0.78, 0.36, 1.27); crate("crate", a + w * 0.8, r, 0.44, 1.28); }
      if (to - t > 0.5) { drum("tank", t + 0.02, to - 0.1, 0.2, 0.7, 1.12); }
      // the pipe along the hem
      m.rod("gear", [X(q + 0.05), 0.87, s * 1.35], [X(r - 0.05), 0.87, s * 1.35], 0.02, 6);
    }
  });
}

/** Everything the series kit leaves to the 592 on a car; `reach` half the hem's opening over a bogie. */
export function fittings592(m: MeshBuilder, X: At, car: { end: boolean; length: number; trucks: readonly number[] }, reach: number, look: SideLook): void {
  roof(m, X, car.end, car.length);
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideMarks(m, X, s, car.end, car.length, look));
  underfloor(m, X, car.end, car.trucks[0]! + reach, car.trucks[1]! - reach);
}

// ---------------------------------------------------------------------------
// the running gear

/** Half the wheelbase, the wheels' radius. */
export const BOGIE = { half: 1.25, r: 0.425 } as const;

/** Half of a side frame's outline from the middle out over an axle. */
const FRAME_TOP: readonly Pt[] = [[0, 0.66], [0.5, 0.66], [0.78, 0.82], [1.68, 0.82]], FRAME_LOW: readonly Pt[] = [[0, 0.36], [0.5, 0.38], [0.84, 0.62], [1.68, 0.64]];

/** A coil spring standing between y0 and y1: its core and its turns. */
function spring(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, turns: number): void {
  m.prism("springDark", ngon(8, r * 0.72, 0, x, z), y0, y1);
  for (let i = 0; i < turns; i++) { const c = y0 + ((y1 - y0) * (i + 0.5)) / turns, h = ((y1 - y0) / turns) * 0.3; m.prism("spring", ngon(8, r, 0, x, z), c - h, c + h); }
}

/** A bogie of the 592: deep side frames, the axle boxes between their coil springs, the bolster on its springs, dampers, brake gear and the final drives. */
export function drawBogie592(m: MeshBuilder, xc: number): void {
  const { half, r } = BOGIE, N = 16, ay = r * Math.cos(Math.PI / N);
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    const x = xc + k * half;
    m.sweep("steel", "z", ngon(8, 0.09, 0, x, ay), -1.0, ngon(8, 0.09, 0, x, ay), 1.0);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.7, 0.835));
      extrude(m, "wheel", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.835, 0.85));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const on = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + k * x, y]), t = on(FRAME_TOP), l = on(FRAME_LOW), x = xc + k * half;
      if (k > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.96, 1.16)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.96, 1.16));
      m.scope("axle box", () => {
        extrude(m, "axleBox", "z", ngon(10, 0.17, 0, x, ay), side(s, 0.92, 1.22));
        extrude(m, "gear", "z", ngon(8, 0.1, 0, x, ay), side(s, 1.22, 1.25));
        // the box's wings with a spring on each
        block(m, "axleBox", x - 0.36, x + 0.36, 0.28, 0.35, ...side(s, 0.98, 1.2));
        for (const q of [-0.26, 0.26]) spring(m, x + q, s * 1.09, 0.085, 0.35, 0.645, 3);
        m.rod("damper", [x + k * 0.41, 0.3, s * 1.2], [x + k * 0.41, 0.8, s * 1.2], 0.035, 6);
        // the brake block's hanger on the wheel
        block(m, "gear", ...span(x + k * 0.4, x + k * 0.47), 0.28, 0.66, ...side(s, 0.72, 0.84));
      });
    }
    for (const s of [-1, 1]) m.scope("suspension", () => {
      // the bolster's end on its pair of springs in the frame's dip, the damper beside them
      for (const q of [-0.17, 0.17]) spring(m, xc + q, s * 1.1, 0.13, 0.4, 0.76, 4);
      block(m, "bogieFrame", xc - 0.36, xc + 0.36, 0.32, 0.4, ...side(s, 0.95, 1.27));
      block(m, "bogieFrame", xc - 0.38, xc + 0.38, 0.76, 0.86, ...side(s, 0.9, 1.27));
      m.rod("damper", [xc + 0.47, 0.42, s * 1.23], [xc + 0.47, 0.84, s * 1.23], 0.045, 6);
      m.rod("steelDark", [xc - 0.9, 0.52, s * 1.22], [xc - 0.36, 0.38, s * 1.22], 0.025, 6);
    });
    // the bolster and the cross beams
    block(m, "bogieFrame", xc - 0.3, xc + 0.3, 0.5, BODY.B + 0.002, -0.93, 0.93);
    for (const k of [-1, 1]) block(m, "bogieFrame", ...span(xc + k * 1.6, xc + k * 1.68), 0.66, 0.8, -0.96, 0.96);
  });
  m.scope("final drives", () => {
    for (const k of [-1, 1]) {
      const g = ngon(10, 0.25, 0, xc + k * half, ay);
      m.sweep("gear", "z", g, -0.2, g, 0.2);
      m.rod("gear", [xc + k * (half - 0.2), 0.45, 0], [xc + k * 0.28, 0.56, 0], 0.07, 8);
    }
  });
}
