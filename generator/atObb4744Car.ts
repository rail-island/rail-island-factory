// The OBB class 4744's cars behind the cab (atObb4744Nose.ts): the windows' dark fields, the letters, the roof with
// its housings and the high-voltage gear, the skirt, the underframe and the bogies, from the photographs in
// assets/obb-4744/SOURCES.md. An end car's d counts from the coupler's face, a middle car's from its body's front.
// The photographed distances are stretched 4 % behind the cab (shortened 4 % on the middle car) onto the cars' lengths.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";
import { extrude } from "./dieselParts.ts";
import { insulator } from "./czElectricKit.ts";
import { OBB_WIDTH, obbMark } from "./atObb5022Nose.ts";
import { BODY, flat, JOIN, rect, rounded, SECTION, type At } from "./atObb4744Nose.ts";

// ---------------------------------------------------------------------------
// layout

/** The bodies' ends: the end car's behind the coupler's face, the middle car's own length. */
export const END = 24.93, MID = 24.29;
/** The doorways: sill and head, the leaf's window (sill, head, width), the white stripe along each leaf's edge. */
export const DOOR_Y: Pt = [0.6, 3.07];
export const LEAF_GLASS = [1.58, 2.9, 0.5] as const;
export const STRIPE = 0.115;
export const END_DOOR: Pt = [7.42, 9.04];
const MID_DOOR: Pt = [5.77, 7.29];
export const MID_DOORS: Pt[] = [MID_DOOR, [MID - MID_DOOR[1], MID - MID_DOOR[0]]];
/** The windows over the high floor and over the low one: sill and head of the glass. */
export const HIGH: Pt = [1.74, 2.72], LOW: Pt = [1.345, 2.32];
/** The dark fields the panes lie in; between the bogies one unbroken strip. */
const END_HIGH: Pt[] = [[4.45, 6.48], [19.68, 24.07]], END_LOW: Pt = [9.92, 18.05];
const MID_HIGH: Pt[] = [[0.78, 4.85], [MID - 4.85, MID - 0.78]], MID_LOW: Pt = [8.15, MID - 8.15];
export const END_HIGH_PANES: Pt[] = [[4.5, 6.43], [19.73, 21.75], [21.98, 24.02]];
export const END_LOW_PANES: Pt[] = [[9.97, 11.98], [12.2, 13.75], [13.97, 16.18], [16.4, 18.0]];
export const MID_HIGH_PANES: Pt[] = [[0.83, 2.7], [2.93, 4.8], [MID - 4.8, MID - 2.93], [MID - 2.7, MID - 0.83]];
export const MID_LOW_PANES: Pt[] = [[8.2, 10.05], [10.27, 12.035], [12.255, 14.02], [14.24, MID - 8.2]];
/** The bogies: the middle car's stand nearer its ends than the end cars' 16.24 m centres. */
export const MID_BOGIES: Pt = [3.2, MID - 3.2];
/** The raised arm's hinge stands over the rear bogie. */
export const PANTOGRAPH = 22.15;

// ---------------------------------------------------------------------------
// paint

/** Triangles read from the left, [u, v] from (d, y) on side s of a car whose front lies at e. */
function read(m: MeshBuilder, X: At, e: number, s: number, mat: string, tris: readonly Pt[], d: number, y: number, proud = 0.005): void {
  m.facets(mat, tris.map((t): Vec3 => [X(d - s * e * t[0]), y + t[1], s * (BODY.W + proud)]), [0, 0, s]);
}

/** The brand's outlined letters in metres from the left foot, upright; `SLANT` leans them. */
const SLANT = 0.11, BRAND_W = 3.12;
const BRAND: ReadonlyArray<readonly Pt[]> = [
  [[0.06, 0], [0.57, 0], [0.57, 0.09], [0.17, 0.09], [0.17, 0.28], [0.57, 0.28], [0.57, 0.37], [0.06, 0.37], [0, 0.31], [0, 0.06]],
  [[0.66, 0], [0.83, 0], [0.83, 0.35], [0.66, 0.35]], [[0.66, 0.41], [0.83, 0.41], [0.83, 0.48], [0.66, 0.48]],
  [[0.91, 0], [1.08, 0], [1.08, 0.26], [1.21, 0.26], [1.21, 0.35], [1.08, 0.35], [1.08, 0.48], [0.91, 0.48]],
  [[1.29, 0.06], [1.35, 0], [1.67, 0], [1.67, -0.06], [1.36, -0.06], [1.36, -0.15], [1.77, -0.15], [1.84, -0.08], [1.84, 0.35], [1.67, 0.35], [1.67, 0.09], [1.46, 0.09], [1.46, 0.35], [1.29, 0.35]],
  [[1.92, -0.15], [2.03, -0.15], [2.09, -0.09], [2.09, 0.35], [1.92, 0.35]], [[1.92, 0.41], [2.09, 0.41], [2.09, 0.48], [1.92, 0.48]],
  [[2.23, 0], [2.7, 0], [2.7, 0.08], [2.34, 0.08], [2.34, 0.14], [2.7, 0.14], [2.7, 0.31], [2.64, 0.37], [2.23, 0.37], [2.17, 0.31], [2.17, 0.06]], [[2.34, 0.22], [2.54, 0.22], [2.54, 0.29], [2.34, 0.29]],
  [[2.79, 0], [2.96, 0], [2.96, 0.26], [3.09, 0.26], [3.09, 0.35], [2.96, 0.35], [2.96, 0.48], [2.79, 0.48]],
];
/** Each letter's outline as thin bars, mitred at the corners. */
function brand(w: number): Pt[] {
  const out: Pt[] = [];
  for (const glyph of BRAND) {
    const p = glyph.map((q): Pt => [q[0] + q[1] * SLANT - BRAND_W / 2, q[1]]), n = p.length;
    const off = p.map((_, i): Pt => {
      const a = p[(i + n - 1) % n]!, b = p[i]!, c = p[(i + 1) % n]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const u: Pt = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], v: Pt = [(c[1] - b[1]) / k, -(c[0] - b[0]) / k], q = 1 + u[0] * v[0] + u[1] * v[1];
      return [((u[0] + v[0]) / q) * (w / 2), ((u[1] + v[1]) / q) * (w / 2)];
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = p[i]!, b = p[j]!, u = off[i]!, v = off[j]!;
      const q: Pt[] = [[a[0] - u[0], a[1] - u[1]], [a[0] + u[0], a[1] + u[1]], [b[0] + v[0], b[1] + v[1]], [b[0] - v[0], b[1] - v[1]]];
      for (const k of [0, 1, 2, 0, 2, 3]) out.push(q[k]!);
    }
  }
  return out;
}

/** Everything on one side of a car. */
function sidePaint(m: MeshBuilder, X: At, e: number, s: number, end: boolean): void {
  m.scope("window fields", () => {
    for (const w of end ? END_HIGH : MID_HIGH) flat(m, X, s, "band", rounded(w[0], w[1], 1.7, 2.765, 0.09), 0.0035);
    const l = end ? END_LOW : MID_LOW;
    flat(m, X, s, "band", rounded(l[0], l[1], 1.305, 2.36, 0.07), 0.0035);
  });
  m.scope("hoppers", () => {
    // the hinged upper lights: a frame lying on the glass
    for (const w of end ? [[4.68, 6.25], [22.2, 23.8]] : [[1.0, 2.5], [MID - 2.5, MID - 1.0]]) {
      const p = 0.017, a = w[0]!, b = w[1]!;
      flat(m, X, s, "frameBlack", rect(a, b, 2.43, 2.465), p); flat(m, X, s, "frameBlack", rect(a, b, 2.635, 2.66), p);
      flat(m, X, s, "frameBlack", rect(a, a + 0.03, 2.465, 2.635), p); flat(m, X, s, "frameBlack", rect(b - 0.03, b, 2.465, 2.635), p);
    }
  });
  m.scope("letters", () => {
    const h = 0.235, mark = (d: number, y: number, k: number, mat: string, proud: number): void => read(m, X, e, s, mat, obbMark().map((p): Pt => [(p[0] - OBB_WIDTH / 2) * k, p[1] * k]), d, y, proud);
    if (end) {
      mark(4.84, 2.805, 0.3, "logoRed", 0.005);
      read(m, X, e, s, "brandGrey", brand(0.027), 11.66, 2.68, 0.005);
    } else for (const d of [1.12, MID - 1.12]) mark(d, 2.81, h, "logoRed", 0.005);
  });
  m.scope("door surrounds", () => {
    for (const d of end ? [END_DOOR] : MID_DOORS) {
      flat(m, X, s, "frameBlack", rect(d[0] - 0.04, d[0], DOOR_Y[0], DOOR_Y[1]), 0.004); flat(m, X, s, "frameBlack", rect(d[1], d[1] + 0.04, DOOR_Y[0], DOOR_Y[1]), 0.004);
      flat(m, X, s, "frameBlack", rect(d[0] - 0.04, d[1] + 0.04, DOOR_Y[1], DOOR_Y[1] + 0.03), 0.004);
      // the drip rail reaching past the doorway
      const x0 = Math.min(X(d[0] - 0.85), X(d[1] + 0.9)), x1 = Math.max(X(d[0] - 0.85), X(d[1] + 0.9));
      block(m, "equipG", x0, x1, 3.115, 3.135, ...side(s, BODY.W - 0.005, BODY.W + 0.022));
      // the leaves' pictograms and lines (outside the glass)
      for (const k of [0.27, 0.73]) {
        const c = d[0] + (d[1] - d[0]) * k - (k < 0.5 ? 0.03 : -0.03);
        flat(m, X, s, "signBlue", rect(c - 0.17, c + 0.17, 1.67, 1.7), 0.021);
        read(m, X, e, s, "signWhite", k < 0.5 ? PRAM : BICYCLE, c, 2.62, 0.021);
      }
    }
  });
  m.scope("side marks", () => {
    // jacking marks, plates and inscriptions of the dark foot
    for (const d of end ? [5.0, 7.0, 19.0, 22.0] : [1.2, 5.2, MID - 5.2, MID - 1.2]) flat(m, X, s, "signPale", [[d - 0.05, 0.945], [d, 0.89], [d + 0.05, 0.945]], 0.004);
    const a = end ? 9.6 : 8.3;
    flat(m, X, s, "red", rect(a, a + 0.28, 0.835, 0.935), 0.004);
    for (const d of [0.6, 0.98, 1.36, 5.7, 6.6]) { flat(m, X, s, "signPale", rect(a + d, a + d + 0.3, 0.89, 0.91), 0.004); flat(m, X, s, "signPale", rect(a + d, a + d + 0.22, 0.84, 0.856), 0.004); }
    for (const d of end ? [18.75] : []) flat(m, X, s, "seamDark", rect(d, d + 0.012, BODY.A, 3.14), 0.004);
  });
}
const line = (a: Pt, b: Pt, w: number): Pt[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)]; const q: Pt[] = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]; };
const hoop = (u: number, v: number, r: number, w: number): Pt[] => { const out: Pt[] = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI, b = ((i + 1) / 8) * 2 * Math.PI; out.push(...line([u + r * Math.cos(a), v + r * Math.sin(a)], [u + r * Math.cos(b), v + r * Math.sin(b)], w)); } return out; };
const PRAM: Pt[] = [...hoop(-0.045, 0.0, 0.022, 0.012), ...hoop(0.05, 0.0, 0.022, 0.012), [-0.06, 0.05], [0.07, 0.05], [0.09, 0.12], [-0.06, 0.05], [0.09, 0.12], [-0.08, 0.12], [0, 0.125], [0.09, 0.125], [0.06, 0.18], ...line([-0.08, 0.12], [-0.13, 0.16], 0.014)];
const BICYCLE: Pt[] = [...hoop(-0.085, 0.03, 0.05, 0.012), ...hoop(0.085, 0.03, 0.05, 0.012), ...line([-0.085, 0.03], [-0.03, 0.11], 0.012), ...line([-0.03, 0.11], [0.06, 0.11], 0.012), ...line([0.06, 0.11], [0.0, 0.03], 0.012), ...line([0.05, 0.14], [0.085, 0.03], 0.012)];

// ---------------------------------------------------------------------------
// the roof

type Cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z: readonly [number, number]) => void;
const cubes = (m: MeshBuilder, X: At): Cube => (mat, d0, d1, y0, y1, z) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z[0], z[1]);

/** The roof's shape over the upright side, the white slope and the dark deck, from d0 to d1; its closed inner ends. */
function roofSkin(m: MeshBuilder, X: At, d0: number, d1: number, walls: readonly number[]): void {
  const e = Math.sign(X(0) - X(1));
  for (const s of [1, -1]) m.scope(s > 0 ? "slope right" : "slope left", () => {
    for (let i = 0; i + 1 < SECTION.length; i++) {
      const p: Pt = i === 0 ? [BODY.S - 0.015, BODY.W + 0.0015] : SECTION[i]!, q = SECTION[i + 1]!, a: Vec3 = [X(d0), p[0], s * p[1]], b: Vec3 = [X(d1), p[0], s * p[1]], c: Vec3 = [X(d1), q[0], s * q[1]], d: Vec3 = [X(d0), q[0], s * q[1]];
      m.facets(i < 2 ? "white" : "roofG", [a, b, c, a, c, d], [0, p[1] - q[1], s * (q[0] - p[0])]);
    }
  });
  m.scope("end wall", () => {
    for (const w of walls) {
      const k = w > (d0 + d1) / 2 ? -1 : 1, x = X(w - k * 0.004), half = SECTION.slice(0, -1);
      const ring: Pt[] = [[BODY.A, BODY.W], ...half, [BODY.deck, 0], ...half.map((_, i): Pt => { const p = half[half.length - 1 - i]!; return [p[0], -p[1]]; }), [BODY.A, -BODY.W]], pts: Vec3[] = [];
      for (let i = 1; i + 1 < ring.length; i++) for (const j of [0, i, i + 1]) pts.push([x, ring[j]![0], ring[j]![1]]);
      m.facets("endDark", pts, [k * e, 0, 0]);
      // the dark collar standing out into the gap
      const cube = cubes(m, X);
      for (const s of [1, -1]) cube("rubber", w, w - k * 0.12, 1.0, 3.2, side(s, 1.3, 1.36));
      cube("rubber", w, w - k * 0.12, 3.4, 3.48, [-1.1, 1.1]);
    }
  });
}

/** A roof housing: upright foot, chamfered shoulders, sloped ends (`in0`, `in1` how far they lean in). */
function housing(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, in0: number, in1: number, ys: readonly [number, number, number], hw: number, top: number): void {
  const foot = ys[0], mid = ys[1], y1 = ys[2], e = Math.sign(X(0) - X(1));
  const ring = (a: number, b: number, w: number, y: number): Vec3[] => [[X(a), y, w], [X(b), y, w], [X(b), y, -w], [X(a), y, -w]];
  const r0 = ring(d0, d1, hw, foot), r1 = ring(d0 + in0 * 0.25, d1 - in1 * 0.25, hw, mid), r2 = ring(d0 + in0, d1 - in1, top, y1);
  const out: Vec3[] = [[0, 0, 1], [-e, 0, 0], [0, 0, -1], [e, 0, 0]];
  for (const [a, b] of [[r0, r1], [r1, r2]] as const) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, up = a === r1 ? 0.6 : 0.05, n = out[i]!; m.facets(a === r1 && i % 2 === 0 ? "housingTop" : mat, [a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!], [n[0], up, n[2]]); }
  m.facets("housingTop", [r2[0]!, r2[1]!, r2[2]!, r2[0]!, r2[2]!, r2[3]!], [0, 1, 0]);
}
/** A pale lifting bracket at the roof's edge on both sides. */
function bracket(m: MeshBuilder, X: At, d: number, y: number): void {
  for (const s of [1, -1]) {
    const p: Array<[number, number]> = [[X(d), 3.52], [X(d + 0.42), 3.52], [X(d + 0.36), y], [X(d + 0.08), y]];
    extrude(m, "latchPale", "z", X(0) > X(1) ? [p[1]!, p[0]!, p[3]!, p[2]!] : p, side(s, 0.98, 1.09));
  }
}
const slats = (cube: Cube, d0: number, d1: number, y0: number, y1: number, hw: number, n: number): void => {
  for (const s of [1, -1]) {
    cube("slotDark", d0, d1, y0, y1, side(s, hw - 0.01, hw + 0.012));
    for (let i = 1; i < n; i++) { const d = d0 + ((d1 - d0) * i) / n; cube("equipG", d - 0.025, d + 0.025, y0 + 0.01, y1 - 0.01, side(s, hw, hw + 0.022)); }
  }
};

function endRoof(m: MeshBuilder, X: At, lead: boolean): void {
  const cube = cubes(m, X), F = 3.56;
  m.scope("vent and compressor", () => {
    cube("latchPale", 3.7, 4.04, F, 3.93, [-0.98, 0.98]);
    housing(m, X, "equipG", 4.1, 5.05, 0.1, 0.05, [F, 3.86, 3.98], 0.86, 0.75);
    for (const s of [1, -1]) {
      cube("equipDark", 4.1, 5.0, 3.62, 3.67, side(s, 0.88, 1.06));
      for (let i = 0; i < 3; i++) m.rod("equipDark", [X(4.12), 3.72 + i * 0.07, s * 0.8], [X(4.12), 3.72 + i * 0.07, s * 0.98], 0.025, 6);
      cube("housingTop", 4.45, 4.75, 3.72, 3.86, side(s, 0.85, 0.875));
      extrude(m, "slotDark", "z", ngon(10, 0.13, 0, X(4.95), 3.74), side(s, 0.86, 0.93));
    }
  });
  m.scope("converter", () => {
    housing(m, X, "equipDark", 5.1, 8.15, 0.12, 0.5, [F, 3.98, 4.07], 0.98, 0.72);
    slats(cube, 7.05, 7.7, 3.66, 3.9, 0.98, 7);
    // the lid with its ribs over the forced ventilation
    cube("equipG", 5.5, 7.4, 4.06, 4.1, [-0.6, 0.6]);
    for (let i = 0; i < 5; i++) cube("slotDark", 5.7 + i * 0.34, 5.86 + i * 0.34, 4.095, 4.104, [-0.5, 0.5]);
  });
  m.scope("transformer cooler", () => {
    housing(m, X, "equipDark", 8.55, 14.1, 0.3, 0.4, [F, 3.92, 4.15], 1.0, 0.62);
    slats(cube, 9.27, 10.45, 3.7, 3.87, 1.0, 2);
    slats(cube, 12.9, 13.5, 3.68, 3.86, 1.0, 8);
    for (const d of [10.6, 11.9]) for (const s of [1, -1]) cube("seamDark", d, d + 0.015, 3.6, 3.91, side(s, 0.995, 1.004));
    for (const d of [10.9, 12.0]) extrudeTop(m, X, "equipG", d, 0, 0.36);
  });
  for (const [d, y] of [[8.18, 3.92], [14.12, 3.87], [20.55, 3.92]] as const) m.scope("lifting bracket", () => bracket(m, X, d, y));
  m.scope("roof boxes", () => {
    for (const s of [1, -1]) {
      for (const d of [5.4, 6.7, 9.4, 12.2]) cube("latchPale", d, d + 0.08, 3.57, 3.64, side(s, 1.02, 1.12));
      m.rod("equipDark", [X(14.6), 3.68, s * 0.98], [X(18.2), 3.68, s * 0.98], 0.03, 5);
      m.rod("latchPale", [X(14.6), 3.62, s * 1.06], [X(20.4), 3.62, s * 1.06], 0.018, 5);
      // the surge arresters and couplers of the gear
      for (const d of [14.95, 15.7]) { m.rod("latchPale", [X(d), 3.8, s * 0.9], [X(d + 0.3), 3.8, s * 0.9], 0.075, 7); m.rod("slotDark", [X(d + 0.3), 3.8, s * 0.9], [X(d + 0.34), 3.8, s * 0.9], 0.05, 6); }
    }
    cube("equipDark", 14.7, 16.4, F, 4.06, [-0.8, 0.8]);
    cube("equipG", 14.85, 16.25, 4.05, 4.09, [-0.6, 0.6]);
    for (const d of [16.6, 17.0, 17.4, 17.8]) cube("equipDark", d, d + 0.22, F, 3.86, [-0.55, 0.55]);
    m.rod("equipG", [X(16.4), 3.95, 0.35], [X(18.3), 3.95, 0.35], 0.05, 6);
    m.rod("equipG", [X(16.4), 3.9, -0.4], [X(18.3), 3.9, -0.4], 0.05, 6);
  });
  m.scope("transformer", () => {
    housing(m, X, "equipDark", 18.35, 20.5, 0.2, 0.12, [F, 3.95, 4.12], 0.92, 0.72);
    for (const s of [1, -1]) { m.rod("equipG", [X(18.7), 3.78, s * 0.98], [X(20.2), 3.78, s * 0.98], 0.055, 7); m.rod("equipG", [X(18.7), 3.78, s * 0.98], [X(18.5), 3.6, s * 0.98], 0.055, 7); }
  });
  m.scope("high-voltage line", () => {
    // from the breaker's insulators to the arm and on over the joint
    const posts: ReadonlyArray<readonly [number, number]> = lead ? [[23.3, 0.5], [23.75, -0.35], [24.3, -0.35]] : [[21.2, 0.45], [21.2, -0.45], [21.8, 0.45], [21.8, -0.45], [22.4, 0], [23.2, -0.35], [24.2, -0.35]];
    for (const [d, z] of posts) insulator(m, X(d), z, 3.6, 3.95);
    const a = posts.map((p): Vec3 => [X(p[0]), 3.97, p[1]]);
    for (let i = 0; i + 1 < a.length; i++) m.rod("steelPale", a[i]!, a[i + 1]!, 0.018, 5);
    cube("equipDark", 23.05, 23.55, F, 3.74, [-0.15, 0.95]);
    cube("equipG", 24.05, 24.45, F, 3.7, [0.1, 0.7]);
    if (!lead) { cube("equipDark", 21.0, 22.0, F, 3.66, [-0.7, 0.7]); m.prism("equipDark", ngon(12, 0.17, 0, X(22.9), 0.5), 3.6, 3.98); }
  });
  m.scope("aerials", () => { for (const [d, z] of [[17.9, 0], [24.65, 0]] as const) m.prism("latchPale", ngon(8, 0.09, 0, X(d), z), 3.6, d > 20 ? 3.72 : 3.98); });
}
function extrudeTop(m: MeshBuilder, X: At, mat: string, d: number, z: number, r: number): void {
  m.prism(mat, ngon(10, r, 0, X(d), z), 4.14, 4.165);
  m.prism("slotDark", ngon(8, r * 0.82, 0, X(d), z), 4.16, 4.17);
}

function middleRoof(m: MeshBuilder, X: At): void {
  const cube = cubes(m, X), F = 3.56;
  m.scope("air conditioning", () => {
    // the housing with its wide chamfers, the grille in one, the pale curved bracket behind it
    housing(m, X, "equipDark", 5.5, 11.6, 1.0, 0.75, [F, 3.78, 4.16], 1.0, 0.55);
    for (const s of [1, -1]) for (const [d0, d1] of [[6.9, 8.0], [9.2, 9.8]] as const) {
      const n = Math.round((d1 - d0) / 0.1), at = (d: number, y: number, p: number): Vec3 => [X(d), y + p * 0.76, s * (1.0 - ((y - 3.78) / 0.38) * 0.45 + p * 0.65)];
      const pane = (mat: string, a: number, b: number, y0: number, y1: number, p: number): void => m.facets(mat, [at(a, y0, p), at(b, y0, p), at(b, y1, p), at(a, y0, p), at(b, y1, p), at(a, y1, p)], [0, 0.45, s * 0.38]);
      pane("slotDark", d0, d1, 3.86, 4.06, 0.005);
      for (let i = 0; i < n; i++) pane("equipG", d0 + (i + 0.62) * ((d1 - d0) / n), d0 + (i + 0.95) * ((d1 - d0) / n), 3.865, 4.055, 0.009);
    }
    for (const s of [1, -1]) for (const d of [6.4, 8.0, 9.6, 11.0]) cube("equipDark", d, d + 0.22, 3.55, 3.66, side(s, 1.0, 1.12));
    for (const d of [8.3, 10.2]) extrudeTop(m, X, "equipG", d, 0, 0.3);
  });
  for (const [d, y] of [[11.7, 3.98], [4.6, 3.68], [MID - 5.0, 3.68]] as const) m.scope("lifting bracket", () => bracket(m, X, d, y));
  m.scope("cable run", () => {
    cube("equipDark", 12.6, MID - 0.6, F, 3.69, [0.3, 0.55]);
    cube("equipDark", 0.6, 5.3, F, 3.69, [0.3, 0.55]);
    for (let d = 13.2; d < MID - 1; d += 1.35) { cube("equipG", d, d + 0.16, F, 3.72, [-0.62, -0.46]); cube("equipG", d + 0.4, d + 0.56, F, 3.72, [0.72, 0.88]); }
    m.rod("steelPale", [X(0.3), 3.92, -0.35], [X(5.2), 3.92, -0.35], 0.018, 5);
    for (const d of [0.6, 2.7, 5.0]) insulator(m, X(d), -0.35, 3.6, 3.9);
    cube("latchPale", 13.0, 13.35, F, 3.72, [0.75, 1.05]);
  });
}

// ---------------------------------------------------------------------------
// under the floor

/** The tucked-in pan between the bogies with its cases, and the drawgear's ends. */
function underfloor(m: MeshBuilder, X: At, a: number, b: number): void {
  const cube = cubes(m, X), W = BODY.W, B = BODY.B, y0 = 0.4, z = 1.2;
  for (const s of [1, -1]) m.scope("skirt foot", () => {
    const p = (d: number, y: number, zz: number): Vec3 => [X(d), y, s * zz];
    const q = [p(a, B, W), p(b, B, W), p(b - 0.12, y0, z), p(a + 0.12, y0, z)];
    m.facets("under", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -0.2, s * 0.2]);
    // the panels' joints, the lids along the foot
    const n = Math.round((b - a) / 1.35);
    for (let i = 1; i < n; i++) { const d = a + ((b - a) * i) / n; flat(m, X, s, "seamDark", rect(d, d + 0.012, B + 0.01, 0.83), 0.0025); }
  });
  m.scope("pan", () => {
    const e = Math.sign(X(0) - X(1)), q: Vec3[] = [[X(a + 0.12), y0, -z], [X(b - 0.12), y0, -z], [X(b - 0.12), y0, z], [X(a + 0.12), y0, z]];
    m.facets("under", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, 0]);
    for (const [d, i, k] of [[a, a + 0.12, 1], [b, b - 0.12, -1]] as const) {
      const w: Vec3[] = [[X(d), B, -W], [X(d), B, W], [X(i), y0, z], [X(i), y0, -z]];
      m.facets("under", [w[0]!, w[1]!, w[2]!, w[0]!, w[2]!, w[3]!], [k * e, -0.4, 0]);
      cube("under", d - k * 0.03, d + k * 0.004, B, BODY.A, [-W + 0.02, W - 0.02]);
    }
    cube("caseDark", a + 0.8, a + 3.6, 0.3, y0 + 0.01, [-1.0, 1.0]);
    cube("caseDark", b - 3.4, b - 0.8, 0.32, y0 + 0.01, [-0.95, 0.95]);
  });
}

/** All an end car carries behind its cab: XB the place of d behind its body's front end; `lead` with the raised arm. */
export function endFittings(m: MeshBuilder, XB: At, trucks: readonly number[], lead: boolean): void {
  const X: At = (d) => XB(d - JOIN), e = Math.sign(XB(0) - XB(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, true)); });
  m.scope("roof", () => { roofSkin(m, X, JOIN, END, [END]); endRoof(m, X, lead); });
  m.scope("underfloor", () => underfloor(m, X, trucks[0]! + JOIN + OPEN, trucks[1]! + JOIN - OPEN));
}
export function middleFittings(m: MeshBuilder, X: At, trucks: readonly number[]): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("side paint", () => { for (const s of [1, -1]) m.scope(s > 0 ? "right" : "left", () => sidePaint(m, X, e, s, false)); });
  m.scope("roof", () => { roofSkin(m, X, 0, MID, [0, MID]); middleRoof(m, X); });
  m.scope("underfloor", () => underfloor(m, X, trucks[0]! + OPEN, trucks[1]! - OPEN));
}

// ---------------------------------------------------------------------------
// the bogies: 2.3 m between the axles, 850 mm motor wheels, 760 mm trailing ones; outside coil springs

export const HALF = 1.15, WHEEL = 0.425, TRAILER_WHEEL = 0.38;
/** The skirt's opening either side of a bogie. */
const OPEN = HALF + WHEEL + 0.25;

function wheelset(m: MeshBuilder, x: number, r: number, discs: boolean): void {
  const N = 18, ay = r * Math.cos(Math.PI / N);
  m.scope("wheelset", () => {
    const axle = ngon(8, 0.085, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheelPlate", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.82));
      if (discs) extrude(m, "damper", "z", ngon(12, 0.27, 0, x, ay), side(s, 0.3, 0.42));
    }
  });
}
/** The axle's swing arm: its box outside the wheel, the big coil spring standing on its outer end, the damper beside it. */
function swingArm(m: MeshBuilder, x: number, s: number, k: number, r: number, top: number): void {
  const at = (p: ReadonlyArray<readonly [number, number]>): Array<[number, number]> => { const q = p.map((v): [number, number] => [x + k * v[0], v[1]]); return k > 0 ? q : q.map((_, i): [number, number] => q[q.length - 1 - i]!); };
  m.scope("swing arm", () => {
    extrude(m, "bogieLight", "z", at([[-0.55, r + 0.02], [-0.55, r - 0.14], [-0.12, r - 0.2], [0.05, r - 0.26], [0.42, r - 0.26], [0.42, r - 0.1], [0.16, r - 0.06], [0.12, r + 0.14], [-0.14, r + 0.14]]), side(s, 0.93, 1.14));
    extrude(m, "caseDark", "z", ngon(8, 0.125, 0, x, r), side(s, 1.135, 1.19));
    // the spring in its cups, coil by coil
    const xs = x + k * 0.27, y0 = r - 0.1, ring = (q: number): Ring => ngon(8, q, 0, xs, s * 1.04), n = 3, h = (top - 0.02 - y0) / n;
    for (let i = 0; i < n; i++) { m.loft("springDark", ring(0.125), y0 + h * i, ring(0.155), y0 + h * (i + 0.5), false); m.loft("springDark", ring(0.155), y0 + h * (i + 0.5), ring(0.125), y0 + h * (i + 1), false); }
    m.prism("bogieFrame", ring(0.17), top - 0.02, top + 0.05);
    // the upright damper with its pale label
    const xd = x + k * 0.04;
    m.rod("damper", [xd, r - 0.02, s * 1.24], [xd, r + 0.24, s * 1.24], 0.046, 6);
    m.rod("signPale", [xd, r + 0.08, s * 1.24], [xd, r + 0.17, s * 1.24], 0.054, 6);
    m.rod("rail", [xd, r + 0.24, s * 1.24], [xd, top + 0.03, s * 1.24], 0.026, 6);
    block(m, "bogieFrame", xd - 0.06, xd + 0.06, top - 0.02, top + 0.07, ...side(s, 1.05, 1.3));
    block(m, "bogieLight", xd - 0.05, xd + 0.05, r - 0.06, r + 0.02, ...side(s, 1.115, 1.29));
  });
}

/** The bogie at xc: a middle car, alone or in the train, stands centred on x = 0 on its trailing bogies; every other is a motor bogie. */
export function carBogie(m: MeshBuilder, xc: number): void {
  const motors = Math.abs(Math.abs(xc) - (MID / 2 - MID_BOGIES[0])) > 0.01;
  const r = motors ? WHEEL : TRAILER_WHEEL, top = 0.84, low = 0.5;
  for (const k of [-1, 1]) wheelset(m, xc + k * HALF, r, !motors);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the welded side beam, deep in the middle, rising over the axles to the springs
      const hi: ReadonlyArray<readonly [number, number]> = [[0, 0.68], [0.42, 0.68], [0.72, top + 0.05], [1.62, top + 0.05]], lo: ReadonlyArray<readonly [number, number]> = [[1.62, top - 0.06], [0.98, top - 0.1], [0.62, 0.36], [0, 0.34]];
      for (const k of [-1, 1]) {
        const p = [...hi, ...lo].map((q): [number, number] => [xc + k * q[0], q[1]]);
        extrude(m, "bogieFrame", "z", k < 0 ? p : p.map((_, i): [number, number] => p[p.length - 1 - i]!), side(s, 0.9, 1.12));
        swingArm(m, xc + k * HALF, s, k, r, top - 0.02);
        // the cable to the axle
        const x = xc + k * (HALF - 0.1), run: Vec3[] = [[x - k * 0.24, 0.72, s * 1.17], [x + k * 0.08, r + 0.02, s * 1.21]];
        m.rod("hose", run[0]!, run[1]!, 0.017, 4);
      }
      // the air spring under the body, its seat on the beam
      const at = (q: number): Ring => ngon(8, q, 0, xc, s * 1.0);
      m.prism("bogieFrame", at(0.29), 0.62, 0.71);
      m.loft("rubberSpring", at(0.24), 0.71, at(0.3), 0.78, false); m.loft("rubberSpring", at(0.3), 0.78, at(0.24), 0.88, false);
      m.prism("caseDark", at(0.3), 0.88, BODY.A + 0.05);
      // the body's bracket, the yaw damper sloping from it to the frame, the levelling rod
      const x0 = xc - 0.12, x1 = xc + 0.62;
      block(m, "caseGrey", x0 - 0.09, x0 + 0.09, 0.66, BODY.A + 0.03, ...side(s, 1.16, 1.34));
      m.rod("damper", [x0, 0.72, s * 1.27], [x0 + 0.42, 0.63, s * 1.27], 0.07, 8);
      m.rod("rail", [x0 + 0.42, 0.63, s * 1.27], [x1, 0.58, s * 1.27], 0.035, 7);
      block(m, "bogieLight", x1 - 0.06, x1 + 0.06, 0.46, 0.66, ...side(s, 1.1, 1.34));
      m.rod("signPale", [xc - 0.42, 0.62, s * 1.2], [xc - 0.42, BODY.A, s * 1.2], 0.02, 6);
      // the sand pipe and the rail guard ahead of the outer wheels
      for (const k of [-1, 1]) m.rod("bogieLight", [xc + k * 1.58, top - 0.02, s * 0.98], [xc + k * (HALF + r + 0.03), 0.16, s * 0.76], 0.022, 4);
    }
    // motors and gears, or the brake beam, across the frame
    if (motors) for (const k of [-1, 1]) { block(m, "caseDark", xc + k * 0.5 - 0.27, xc + k * 0.5 + 0.27, 0.32, 0.86, -0.56, 0.56); const c = ngon(10, 0.27, 0, xc + k * HALF, 0.42); m.sweep("caseDark", "z", c, 0.2, c, 0.5); }
    for (const x of [-0.2, 0.2]) block(m, "bogieFrame", xc + x - 0.15, xc + x + 0.15, low - 0.16, 0.66, -0.9, 0.9);
    for (const k of [-1, 1]) block(m, "bogieFrame", xc + k * 1.58 - 0.05, xc + k * 1.58 + 0.05, top - 0.08, top + 0.04, -0.9, 0.9);
  });
}
