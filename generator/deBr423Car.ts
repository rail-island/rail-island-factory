// The class 423's cars behind the nose (deBr423Nose.ts): the wide plug doors with their tall windows, the
// cab door, the S-Bahn lettering and class marks, the deep sill under the first door, the roof's
// air-conditioning units, insulators and cable loops, the end walls, the underfloor boxes and the bogies.
//
// Every place is d metres behind the nose's tip on the end car and behind the body's front end on an
// intermediate car. The spans come from the photographs' cameras (deBr423Nose.ts) scaled to the drawing's
// lengths, the heights from the square-on photograph of a joint (assets/db-423/SOURCES.md); the end car is
// 0.4 m shorter over the cab side than the photographs give, so that it keeps its 18.24 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SliceBody } from "./sliceBody.ts";
import { openable, plugMove } from "./doors.ts";
import { strokeText } from "./strokeFont.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { line, oval, rect, rounded } from "./atWestbahnKissPaint.ts";
import { BODY, DB_RED, DB_WHITE, JOIN, LINE_Y, ROOF } from "./deBr423Nose.ts";

type At = (d: number) => number;

/** The end car's body end and the intermediate car's, the gap from it to the joint's middle. */
export const GAP = 0.25, END_BODY = 17.79, MID_BODY = 14.96;
/** The doors' middles, the leaf's width, sill and head, its window. */
export const END_DOORS: readonly number[] = [5.04, 10.34, 15.27];
export const MID_DOORS: readonly number[] = [2.52, 7.48, 12.44];
export const LEAF = 0.8;
export const DOOR_Y: Pt = [0.966, 3.19];
const LEAF_GLASS = { y: [1.89, 2.913], w: 0.48 } as const;
/** The windows' sill and head over their black frames, and their spans. */
export const WINDOW_Y: Pt = [1.872, 2.913];
export const END_WINDOWS: readonly Pt[] = [[2.72, 3.96], [6.13, 7.37], [8.03, 9.27], [11.42, 12.66], [12.95, 14.19], [16.32, 17.52]];
export const MID_WINDOWS: readonly Pt[] = [[0.26, 1.47], [3.58, 4.82], [5.16, 6.4], [8.56, 9.8], [10.14, 11.38], [13.49, 14.7]];
/** Which of them tilt: a bar across under the upper third. */
const END_TILT: readonly number[] = [0, 1, 3, 4], MID_TILT: readonly number[] = [1, 3, 4];
/** The air-conditioning unit's span on the end car and the intermediate one, its half width and top. */
export const END_AC: Pt = [4.35, 8.35], MID_AC: Pt = [5.48, 9.48];
export const AC = { hw: 0.82, top: 4.295 } as const;
export const END_BOGIE = 2.9;
export const BOGIE = { half: 1.1, joint: 1.35, r: 0.425 } as const;

/** The side's half width at height y: upright to the belly, then leaning in to the shoulder. */
const zAt = (y: number): number => (y <= BODY.Y ? BODY.W : BODY.W * (1 - ((1 - BODY.lean) * (y - BODY.Y)) / (BODY.S - BODY.Y)));

/** A convex polygon [d, y] flat on side s, `proud` off it. */
function flat(m: MeshBuilder, X: At, s: number, mat: string, p: readonly Pt[], proud: number): void {
  tris(m, X, s, mat, p.slice(1, -1).flatMap((q, i): Pt[] => [p[0]!, q, p[i + 2]!]), proud);
}
function tris(m: MeshBuilder, X: At, s: number, mat: string, t: readonly Pt[], proud: number): void {
  m.facets(mat, t.map(([d, y]): Vec3 => [X(d), y, s * (zAt(y) + proud)]), [0, 0.02, s]);
}
/** Text or an emblem on side s read from outside, its left end at place d; `dir` the way it runs along d. */
function letter(m: MeshBuilder, X: At, s: number, dir: number, mat: string, t: readonly Pt[], d: number, y: number, proud: number): void {
  tris(m, X, s, mat, t.map(([u, v]): Pt => [d + dir * u, y + v]), proud);
}
/** A rectangle's outline in four bars. */
const bars = (a: number, b: number, y0: number, y1: number, w: number): Pt[][] => [rect(a, b, y0, y0 + w), rect(a, b, y1 - w, y1), rect(a, a + w, y0 + w, y1 - w), rect(b - w, b, y0 + w, y1 - w)];

// ---------------------------------------------------------------------------
// the doors

/** One leaf of a door in place of the kit's: light grey from the sill into the roof line, its tall window in a black frame, the button by the seam. */
export function drawDoor(m: MeshBuilder, _b: SliceBody, X: At, s: number, d0: number, d1: number, i: number): boolean {
  const first = i % 2 === 0, seam = first ? d1 : d0, out = first ? -1 : 1, [y0, y1] = DOOR_Y, k = 0.014;
  m.scope("outline", () => {
    flat(m, X, s, "seam", rect(d0, d1, y0 - k, y0 + 0.022), 0.004);
    flat(m, X, s, "seam", rect(d0, d1, y1 - 0.022, y1), 0.004);
    // behind the foot's rounded corner
    const o = first ? d0 : d1, q = first ? 0.12 : -0.12, f = first ? 0.022 : -0.022;
    flat(m, X, s, "seam", [[o + f, y0 + 0.022], [o + q, y0 + 0.022], [o + f, y0 + 0.12]], 0.004);
    flat(m, X, s, "seam", first ? rect(d0, d0 + 0.022, y0 + 0.022, y1 - 0.022) : rect(d1 - 0.022, d1, y0 + 0.022, y1 - 0.022), 0.004);
    flat(m, X, s, "seam", first ? rect(d1 - 0.022, d1, y0 + 0.022, y1 - 0.022) : rect(d0, d0 + 0.022, y0 + 0.022, y1 - 0.022), 0.004);
  });
  openable(m, (mm, open) => mm.moved(plugMove(open, s, out * (X(d1) - X(d0))), () => {
    const a = d0 + 0.012, e = d1 - 0.012, c = (d0 + d1) / 2, w = LEAF_GLASS.w / 2;
    mm.scope("leaf", () => {
      // the leaf's plate, its foot's outer corner rounded
      const r = 0.07, lo = y0 + 0.012, hi = y1 - 0.012, z = (y: number, q: number): number => s * (zAt(y) + q);
      const ring: Pt[] = first ? [[a + r, lo], [e, lo], [e, hi], [a, hi], [a, lo + r]] : [[a, lo], [e - r, lo], [e, lo + r], [e, hi], [a, hi]];
      // two plates, folded at the belly
      const cut = (from: number, to: number): Pt[] => {
        const p = ring.map((q): Pt => [q[0], Math.min(to, Math.max(from, q[1]))]);
        return p.filter((q, j) => { const n = p[(j + p.length - 1) % p.length]!; return Math.hypot(q[0] - n[0], q[1] - n[1]) > 1e-6; });
      };
      for (const [from, to] of [[0, BODY.Y], [BODY.Y, 9]] as Pt[]) {
        const p = cut(from, to);
        for (const [q, n] of [[0.009, s], [-0.02, -s]] as Pt[]) mm.facets("lightG", p.slice(1, -1).flatMap((g, j) => [p[0]!, g, p[j + 2]!]).map(([d, y]): Vec3 => [X(d), y, z(y, q)]), [0, 0, n]);
        // its rim, dark along the meeting edge
        for (let j = 0; j < p.length; j++) {
          const u = p[j]!, v = p[(j + 1) % p.length]!;
          if (Math.abs(u[1] - BODY.Y) < 1e-6 && Math.abs(v[1] - BODY.Y) < 1e-6) continue;
          const at = (g: Pt, q: number): Vec3 => [X(g[0]), g[1], z(g[1], q)], edge = first ? e : a;
          mm.facets(Math.abs(u[0] - edge) < 1e-6 && Math.abs(v[0] - edge) < 1e-6 ? "seam" : "lightG", [at(u, -0.02), at(v, -0.02), at(v, 0.009), at(u, -0.02), at(v, 0.009), at(u, 0.009)], [Math.sign(X(1) - X(0)) * ((u[0] + v[0]) / 2 - c), ((u[1] + v[1]) / 2 - 2) * (Math.abs(u[1] - v[1]) < 0.2 ? 1 : 0), 0]);
        }
      }
    });
    mm.scope("glass", () => {
      flat(mm, X, s, "frameBlack", rounded(c - w, c + w, LEAF_GLASS.y[0], LEAF_GLASS.y[1], 0.1), 0.012);
      flat(mm, X, s, "glass", rounded(c - w + 0.035, c + w - 0.035, LEAF_GLASS.y[0] + 0.035, LEAF_GLASS.y[1] - 0.035, 0.07), 0.016);
    });
    if (!first) mm.scope("button", () => {
      flat(mm, X, s, "seam", oval([seam + 0.08, 1.93], 0.042, 0.042, 8), 0.012);
      flat(mm, X, s, "button", oval([seam + 0.08, 1.93], 0.03, 0.03, 8), 0.016);
    });
  }));
  // the striped pad on the sill at the door's foot
  m.scope("step pad", () => {
    const n = 5, w = (d1 - d0 - 0.1) / n;
    for (let j = 0; j < n; j++) flat(m, X, s, j % 2 ? "seam" : "yellow", rect(d0 + 0.05 + j * w, d0 + 0.05 + (j + 1) * w, 0.9, 0.94), 0.004);
  });
  return true;
}

// ---------------------------------------------------------------------------
// the sides' marks and lids

/** The S-Bahn's round emblem 1 high: a green disc and its white S. */
const S_MARK = strokeText("S", -0.27, -0.33, 0.66, 0.54, 0, false, 0.17);

function marks(m: MeshBuilder, X: At, s: number, end: boolean, dir: number): void {
  const wins = end ? END_WINDOWS : MID_WINDOWS, doors = end ? END_DOORS : MID_DOORS, text = (t: string, h: number, w: number, k = 0.15): Pt[] => strokeText(t, 0, 0, h, w, w * 0.2, false, h * k);
  /** A class figure over its two pictogram fields, its middle at d. */
  const figure = (cls: string, d: number): void => {
    letter(m, X, s, dir, "mark", text(cls, 0.27, 0.19, 0.17), d - dir * 0.095, 2.6, 0.005);
    for (const y of [2.16, 2.36]) {
      for (const p of bars(d - 0.085, d + 0.085, y, y + 0.17, 0.012)) flat(m, X, s, "mark", p, 0.005);
      flat(m, X, s, "mark", rect(d - 0.035, d + 0.035, y + 0.04, y + 0.13), 0.005);
    }
  };
  m.scope("class figures", () => {
    if (end) figure("1", 2.5);
    for (const [i, j] of end ? [[1, 2]] : [[1, 2], [3, 4]]) figure("2", (wins[i!]![1] + wins[j!]![0]) / 2);
  });
  m.scope("window bars", () => {
    for (const i of end ? END_TILT : MID_TILT) { const [a, b] = wins[i]!; flat(m, X, s, "frameBlack", rect(a + 0.03, b - 0.03, 2.55, 2.6), 0.0155); }
  });
  m.scope("numbers", () => {
    const L = end ? END_BODY : MID_BODY;
    // between the second and the third door
    letter(m, X, s, dir, "mark", text(end ? "94 80 0423 449-8 D-DB" : "94 80 0433 449-6 D-DB", 0.07, 0.042, 0.17), (end ? 12.75 : 9.85) - dir * 0.53, 0.8, 0.005);
    // the owner's emblem on the light band by the joint
    if (!end) for (const d of [0.55]) {
      letter(m, X, s, dir, "mark", DB_WHITE.map(([u, v]): Pt => [u * 0.2, v * 0.2]), d, 1.085, 0.005);
      letter(m, X, s, dir, "red", DB_RED.map(([u, v]): Pt => [u * 0.185, v * 0.185]), d, 1.085, 0.009);
    }
    // small notes along the dark sill
    for (const d of doors) for (const k of [-1.7, 1.25]) if (d + k > (end ? 6.9 : 0.4) && d + k < L - 0.8) {
      flat(m, X, s, "note", rect(d + k, d + k + 0.3, 0.84, 0.855), 0.005);
      flat(m, X, s, "note", rect(d + k, d + k + 0.2, 0.805, 0.82), 0.005);
    }
  });
  m.scope("rain rails", () => {
    for (const d of doors) m.rod("railR", [X(d - 1.0), 3.33, s * 1.432], [X(d + 1.0), 3.33, s * 1.432], 0.022, 4);
  });
  if (!end) return;
  m.scope("lettering", () => {
    // S-Bahn Rhein-Main under the first window, the round S before it
    const l = dir > 0 ? 2.52 : 4.1, y = 1.51;
    flat(m, X, s, "sGreen", oval([l + dir * 0.13, y + 0.055], 0.135, 0.135, 16), 0.005);
    letter(m, X, s, dir, "mark", S_MARK.map(([u, v]): Pt => [u * 0.25, v * 0.25]), l + dir * 0.13, y + 0.055, 0.009);
    letter(m, X, s, dir, "mark", text("Bahn Rhein-Main", 0.125, 0.062, 0.14), l + dir * 0.32, y, 0.005);
    letter(m, X, s, dir, "mark", DB_WHITE.map(([u, v]): Pt => [u * 0.115, v * 0.115]), l + dir * 1.6, y + 0.045, 0.005);
    letter(m, X, s, dir, "red", DB_RED.map(([u, v]): Pt => [u * 0.105, v * 0.105]), l + dir * 1.6, y + 0.045, 0.009);
  });
  // the first class: the roof line yellow over it
  m.scope("first class", () => flat(m, X, s, "yellow", rect(2.36, END_DOORS[0]! - LEAF - 0.03, LINE_Y[0] + 0.004, BODY.S - 0.004), 0.005));
  m.scope("cab door", () => {
    const [a, b, y0, y1] = [1.6, 2.27, 1.36, 3.1];
    for (const p of line([...rounded(a, b, y0, y1, 0.09), rounded(a, b, y0, y1, 0.09)[0]!], 0.016)) flat(m, X, s, "seam", p, 0.005);
    flat(m, X, s, "frameBlack", rounded(1.66, 2.13, 2.36, 3.06, 0.08), 0.006);
    flat(m, X, s, "glass", rounded(1.695, 2.095, 2.395, 3.025, 0.05), 0.01);
    const h = 2.2;
    m.rod("rail", [X(h), 1.5, s * (zAt(1.5) + 0.012)], [X(h), 1.95, s * (zAt(1.95) + 0.012)], 0.018, 6);
    // the step's slot in the light band, the lid beside it
    flat(m, X, s, "slot", rounded(1.72, 2.12, 0.99, 1.1, 0.03), 0.005);
  });
}

/** The dark sill reaching lower under the first door. */
function sill(m: MeshBuilder, X: At): void {
  for (const s of [1, -1]) m.scope("deep sill", () => {
    const top = BODY.B + 0.003, z = BODY.W * 0.985;
    const a: Ring = [[X(3.55), top], [X(4.0), 0.59], [X(6.55), 0.59], [X(7.1), top]];
    extrude(m, "dark", "z", a, side(s, z - 0.05, z - 0.002));
  });
}

// ---------------------------------------------------------------------------
// roof

function roof(m: MeshBuilder, X: At, end: boolean): void {
  const range = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], C = BODY.C;
  const unit = ([a, b]: Pt): void => m.scope("air conditioning", () => {
    const { hw, top } = AC, sec: Ring = [[-hw, C - 0.055], [hw, C - 0.055], [hw, top - 0.05], [hw - 0.07, top], [-hw + 0.07, top], [-hw, top - 0.05]];
    const [x0, x1] = range(a, b);
    m.sweep("acG", "x", sec, x0, sec, x1);
    // louvres: two wide fields and a narrow one on each side, a lid field at each end of the top
    for (const s of [1, -1]) for (const [p, q] of [[0.22, 1.05], [1.2, 2.1], [2.2, 3.1]] as Pt[]) {
      const [u0, u1] = range(a + p, a + q);
      block(m, "slot", u0, u1, C + 0.07, top - 0.09, ...side(s, hw - 0.01, hw + 0.004));
      for (let k = 0; k < 5; k++) block(m, "acLight", u0, u1, C + 0.095 + k * 0.066, C + 0.12 + k * 0.066, ...side(s, hw + 0.004, hw + 0.016));
      block(m, "acLight", u0 + (u1 - u0) / 2 - 0.02, u0 + (u1 - u0) / 2 + 0.02, C + 0.07, top - 0.09, ...side(s, hw + 0.017, hw + 0.024));
    }
    for (const k of [0, 1]) block(m, "slot", ...range(a + 0.5 + k * 1.6, a + 1.7 + k * 1.6), top - 0.02, top + 0.006, -0.42, 0.42);
    block(m, "acLight", ...range(a - 0.05, a - 0.001), C + 0.2, top - 0.06, -0.3, 0.3);
  });
  const L = end ? END_BODY : MID_BODY;
  // the flat grey top between the red flanks
  const half: Pt[] = ROOF.filter((p) => p[0] < 0.99).map(([z, y]): Pt => [z, y + 0.004]);
  const top: Ring = [[-half[0]![0], half[0]![1] - 0.02], [half[0]![0], half[0]![1] - 0.02], ...half, [0, C + 0.004], ...Array.from({ length: half.length }, (_, i): Pt => { const q = half[half.length - 1 - i]!; return [-q[0], q[1]]; })];
  const [t0, t1] = range(end ? JOIN + 0.002 : 0.002, L - 0.002);
  m.sweep("roofG", "x", top, t0, top, t1);
  unit(end ? END_AC : MID_AC);
  if (end) {
    m.scope("cab unit", () => {
      // the cab's own low unit with its rounded front, the horn beside the third lamp
      const [x0, x1] = range(1.75, 3.45);
      m.prism("acG", [[x0, 0.66], [x1 - 0.18, 0.66], [x1, 0.42], [x1, -0.42], [x1 - 0.18, -0.66], [x0, -0.66]].map(([x, z]): Pt => [x!, z!]), C - 0.03, C + 0.2);
      block(m, "acLight", ...range(1.95, 3.3), C + 0.2, C + 0.215, -0.5, 0.5);
      block(m, "acLight", ...range(3.6, 4.2), C - 0.03, C + 0.13, -0.5, 0.5);
      m.rod("seam", [X(1.4), C + 0.13, 0.22], [X(1.76), C + 0.13, 0.22], 0.09, 10);
    });
  }
  m.scope("roof gear", () => {
    // antenna pots and lifting hooks along the edge of the grey top
    for (const d of end ? [9.6, 13.2] : [3.2]) { m.prism("rail", ngon(8, 0.09, 0, X(d), 0.45), C - 0.03, C + 0.07); }
    for (const s of [1, -1]) for (const d of end ? [4.2, 8.5, 12.4, 16.6] : [0.9, 5.3, 9.65, 14.0]) block(m, "rail", ...range(d, d + 0.12), 3.7, 3.79, ...side(s, 0.88, 0.96));
    // the high-voltage line's slanted insulators over the joint and its loop
    for (const [e, d] of end ? [[1, L - 0.75]] : [[-1, 0.75], [1, L - 0.75]]) {
      const x = X(d!), k = Math.sign(X(d! + e!) - x), y = C + 0.05;
      block(m, "rail", x - 0.12, x + 0.12, C - 0.03, y, -0.5, 0.5);
      for (const z of [-0.35, 0.35]) {
        m.rod("insulatorR", [x - k * 0.12, y + 0.03, z], [x + k * 0.34, y + 0.24, z], 0.05, 6);
        for (let q = 0; q < 4; q++) m.rod("insulatorR", [x - k * (0.05 - q * 0.1), y + 0.062 + q * 0.0457, z], [x - k * (0.01 - q * 0.1), y + 0.08 + q * 0.0457, z], 0.085, 8);
      }
      const loop: Pt[] = [[0.34, 0.24], [0.38, 0.5], [0.46, 0.63], [0.56, 0.63], [0.64, 0.5], [0.68, 0.06]];
      if (!end) for (let q = 0; q + 1 < loop.length; q++) m.rod("cable", [x + k * loop[q]![0], y + loop[q]![1], 0.35], [x + k * loop[q + 1]![0], y + loop[q + 1]![1], 0.35], 0.022, 5);
    }
  });
}

/** What stands round the pantograph: the red breaker with its ribs ahead of the joint, the arrester. */
export function pantographGear(m: MeshBuilder, x: number, C: number): void {
  const p = x - 0.95;
  m.prism("insulatorR", ngon(10, 0.13, 0, p, 0.45), C - 0.03, C + 0.42);
  for (let k = 0; k < 4; k++) m.rod("cable", [p, C + 0.06 + k * 0.08, 0.45], [p, C + 0.095 + k * 0.08, 0.45], 0.17, 10);
  m.rod("button", [p, C + 0.42, 0.45], [p, C + 0.5, 0.45], 0.17, 10);
  m.prism("insulatorR", ngon(8, 0.07, 0, p, -0.45), C - 0.03, C + 0.34);
  m.rod("rail", [p, C + 0.36, -0.45], [p, C + 0.45, 0.45], 0.02, 4);
}

// ---------------------------------------------------------------------------
// underfloor and ends

function underfloor(m: MeshBuilder, X: At, end: boolean): void {
  const box = (mat: string, a: number, b: number, y0: number, hw: number): void => block(m, mat, Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, BODY.B - 0.004, -hw, hw);
  const boxes: Array<[number, number, number, number]> = end
    ? [[4.75, 5.9, 0.4, 1.2], [6.1, 7.6, 0.33, 1.28], [7.7, 9.8, 0.3, 1.3], [9.95, 11.2, 0.36, 1.28], [11.45, 12.6, 0.42, 1.15], [13.1, 14.0, 0.48, 1.0]]
    : [[2.5, 3.6, 0.46, 0.95], [3.85, 5.4, 0.36, 1.25], [5.55, 7.9, 0.3, 1.3], [8.05, 9.3, 0.34, 1.28], [9.5, 10.9, 0.38, 1.25], [11.2, 12.3, 0.46, 0.95]];
  boxes.forEach(([a, b, y0, hw], i) => {
    box("box", a, b, y0, hw);
    for (const s of [1, -1]) {
      const n = i % 2 ? 2 : 3, w = (b - a) / n;
      for (let k = 0; k < n; k++) {
        const [x0, x1] = [X(a + k * w + 0.05), X(a + (k + 1) * w - 0.05)];
        block(m, "boxLid", Math.min(x0, x1), Math.max(x0, x1), y0 + 0.05, BODY.B - 0.05, ...side(s, hw + 0.0001, hw + 0.018));
      }
    }
  });
  // an air tank across, its ends to the sides
  const t = X(end ? 14.45 : 2.05);
  extrude(m, "rail", "z", ngon(10, 0.15, 0, t, 0.52), [-0.7, 0.7]);
}

/** An inner end: a dark wall, the open gangway's floor-high door, the bellows' frame round it. */
function endWall(m: MeshBuilder, x: number, e: number): void {
  const half: Pt[] = [[1.485, BODY.B + 0.004], [1.506, BODY.A], [1.506, BODY.Y], [1.443, BODY.S], ...ROOF.map(([z, y]): Pt => [z - 0.004, y - 0.004])];
  const out: Pt[] = [...half, [0, BODY.C - 0.002], ...Array.from({ length: half.length }, (_, i): Pt => { const q = half[half.length - 1 - i]!; return [-q[0], q[1]]; })];
  m.scope("end wall", () => {
    const [w0, w1] = [Math.min(x - e * 0.02, x + e * 0.004), Math.max(x - e * 0.02, x + e * 0.004)];
    m.sweep("endBlack", "x", out, w0, out, w1);
    const panel = (mat: string, hw: number, y0: number, y1: number, proud: number): void => m.facets(mat, ([[-hw, y0], [hw, y0], [hw, y1], [-hw, y0], [hw, y1], [-hw, y1]] as Pt[]).map(([z, y]): Vec3 => [x + e * proud, y, z]), [e, 0, 0]);
    panel("gangway", 0.74, 0.98, 3.0, 0.008);
    panel("glass", 0.5, 1.5, 2.85, 0.012);
    const [a, b] = [Math.min(x, x + e * 0.17), Math.max(x, x + e * 0.17)];
    for (const s of [1, -1]) block(m, "bellows", a, b, 0.86, 3.2, ...side(s, 0.8, 1.0));
    block(m, "bellows", a, b, 3.04, 3.2, -0.799, 0.799);
    block(m, "bellows", a, b, 0.86, 0.95, -0.799, 0.799);
  });
}

/** Everything the bodies carry besides the kit's own. X takes d as in the tables above. */
export function carFittings(m: MeshBuilder, X: At, end: boolean): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope("marks", () => marks(m, X, s, end, -e * s));
  if (end) sill(m, X);
  m.scope("roof equipment", () => roof(m, X, end));
  m.scope("underfloor", () => underfloor(m, X, end));
  endWall(m, X(end ? END_BODY : MID_BODY), -e);
  if (!end) endWall(m, X(0), e);
}

// ---------------------------------------------------------------------------
// the bogies, from the square-on photograph of a joint: coil springs outboard of the axles over a low arm, the
// frame dropping deep between the axles, two long dampers from its ends to a bracket in the middle

/** A 16-sided wheel stands on a corner. */
const AXLE_Y = BOGIE.r;

/** A wheelset at x with its axle boxes, arms, springs; `ends` the ways (+1, -1) the arm's spring end looks. */
function wheelset(m: MeshBuilder, x: number, w: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(5, 0.08, 0, x, AXLE_Y);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9);
    for (const s of [1, -1]) {
      extrude(m, "tread", "z", ngon(16, BOGIE.r, 0, x, AXLE_Y), side(s, 0.67, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, 0.3, 0, x, AXLE_Y), side(s, 0.8, 0.82));
    }
  });
  for (const s of [1, -1]) m.scope("axle box", () => {
    extrude(m, "bogieF", "z", ngon(10, 0.15, 0, x, AXLE_Y), side(s, 0.88, 1.15));
    extrude(m, "boxLid", "z", ngon(8, 0.085, 0, x, AXLE_Y), side(s, 1.15, 1.18));
    // the low arm: out to the spring's seat, in to the frame
    plate(m, "bogieF", [[x - w * 0.36, 0.33], [x + w * 0.4, 0.33]], [[x - w * 0.24, 0.15], [x + w * 0.3, 0.17]], ...side(s, 0.92, 1.12));
    for (const k of [-0.24, 0.27]) {
      const h = k < 0 ? 0.605 : 0.655;
      m.rod("springG", [x + w * k, 0.32, s * 1.02], [x + w * k, h, s * 1.02], 0.07, 6);
      for (let q = 0; q < 3; q++) m.rod("springG", [x + w * k, 0.36 + q * 0.09, s * 1.02], [x + w * k, 0.405 + q * 0.09, s * 1.02], 0.115, 8);
    }
    // the frame's end over it: a bracket plate hanging down outside the spring, the upright damper
    block(m, "bogieF", Math.min(x + w * 0.42, x + w * 0.62), Math.max(x + w * 0.42, x + w * 0.62), 0.22, 0.69, ...side(s, 0.92, 1.14));
    m.rod("damperG", [x + w * 0.05, 0.5, s * 1.2], [x + w * 0.05, 0.7, s * 1.2], 0.05, 6);
  });
}

/** A two-axle bogie at xc, its axles `half` either side. */
function bogie(m: MeshBuilder, xc: number, half: number, motor: boolean): void {
  for (const w of [-1, 1]) wheelset(m, xc + w * half, w);
  m.scope("frame", () => {
    const u = half - 0.66, top = 0.66;
    for (const s of [1, -1]) {
      // the side beam: deep between the axles, thin over the boxes
      plate(m, "bogieF", [[xc - half - 0.4, top], [xc - u - 0.38, top], [xc - u, top], [xc + u, top], [xc + u + 0.38, top], [xc + half + 0.4, top]], [[xc - half - 0.4, 0.61], [xc - u - 0.38, 0.58], [xc - u, 0.24], [xc + u, 0.24], [xc + u + 0.38, 0.58], [xc + half + 0.4, 0.61]], ...side(s, 0.9, 1.06));
      block(m, "bogieF", xc - u + 0.02, xc + u - 0.02, 0.215, 0.25, ...side(s, 0.88, 1.12));
      // the dampers and their bracket
      const z = s * 1.17;
      block(m, "bracket", xc - 0.08, xc + 0.08, 0.36, 0.54, ...side(s, 1.061, 1.24));
      for (const w of [-1, 1]) {
        m.rod("damperG", [xc + w * 0.1, 0.44, z], [xc + w * (u + 0.05), 0.53, z], 0.075, 8);
        m.rod("rail", [xc + w * (u + 0.05), 0.53, z], [xc + w * (u + 0.17), 0.545, z], 0.035, 5);
        block(m, "bracket", Math.min(xc + w * (u + 0.17), xc + w * (u + 0.25)), Math.max(xc + w * (u + 0.17), xc + w * (u + 0.25)), 0.44, 0.65, ...side(s, 1.061, 1.23));
        m.rod("hose", [xc + w * (half - 0.32), 0.68, s * 1.1], [xc + w * (half - 0.2), 0.34, s * 1.17], 0.022, 4);
      }
    }
    block(m, "bogieF", xc - 0.3, xc + 0.3, 0.3, 0.64, -0.899, 0.899);
    if (motor) for (const w of [-1, 1]) { const q = ngon(8, 0.23, 0, xc + w * (half - 0.5), 0.45); m.sweep("box", "z", q, -0.5, q, 0.5); }
  });
  m.scope("air springs", () => {
    for (const s of [1, -1]) for (const w of half > 1.2 ? [-0.36, 0.36] : [0]) m.rod("rubberS", [xc + w, 0.661, s * 0.86], [xc + w, BODY.B + 0.02, s * 0.86], 0.27, 10);
  });
}
/** The end bogie under the cab, the joints' Jacobs bogies, and a lone car's half of one. */
export const endBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, BOGIE.half, true);
export const jointBogie = (m: MeshBuilder, xc: number): void => bogie(m, xc, BOGIE.joint, true);
/** k is the way to the joint: the bogie's frame cut off short of the wheelset's inner side. */
export function loneAxle(m: MeshBuilder, x: number, k: number): void {
  wheelset(m, x, -k);
  m.scope("frame", () => {
    for (const s of [1, -1]) block(m, "bogieF", x - 0.5, x + 0.5, 0.58, 0.66, ...side(s, 0.9, 1.06));
    block(m, "bogieF", x + k * 0.5 - 0.06, x + k * 0.5 + 0.06, 0.45, 0.66, -0.899, 0.899);
  });
}
