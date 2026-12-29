// The drawing of Taiwan Railway's blue ordinary coaches (traBlueCoach.ts says which cars it shows): the
// welded body with its arched roof and rounded roof ends, the sliding and the hinged doors, the step wells
// under the wide doors, the roof ventilators, the end walls with their gangway, the underframe and the
// two bogies, the Indian TR-40 and the Japanese TR-35.
//
// Positions are d, metres from the body's +X end (the toilet end), y over the rail, z off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sideDecal, type SliceBody } from "./sliceBody.ts";
import { roundedOutline } from "./usTransit.ts";
import { doorLeaves, openable } from "./doors.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { Pt } from "./sliceLoft.ts";

export type Along = (d: number) => number;
export type Span = readonly [number, number];

/** The body between its end walls and the coupling planes beyond them: 20.0 m over the couplers. */
export const L = 19.5;
export const GAP = 0.25;
/** Half of the published 2.865 m; the eaves and the crown; the foot of the side. */
export const HALF = 1.4325;
export const EAVES = 3.22;
export const CROWN = 3.765;
export const FOOT = 0.95;
/** The crease under which the Indian car's side folds in, and how far. */
export const CREASE = 1.107;
export const TUCK = 0.075;
/** The foot of the step wells under the wide doors. */
export const WELL = 0.555;
/** The roof between the eaves and the crown: [z, y]. */
const ROOF: readonly Pt[] = [[1.42, 3.27], [1.37, 3.335], [1.27, 3.42], [1.12, 3.505], [0.92, 3.59], [0.7, 3.67], [0.45, 3.73], [0.2, 3.76]];
/** The roof's rounded edge over the end walls: how far the crown lies lower at d. */
const HOOD: readonly Pt[] = [[0, 0.06], [0.05, 0.02], [0.13, 0]];

const table = (t: readonly Pt[], d: number): number => {
  if (d <= t[0]![0]) return t[0]![1];
  for (let i = 0; i + 1 < t.length; i++) {
    const p = t[i]!, q = t[i + 1]!;
    if (d <= q[0]) return p[1] + ((q[1] - p[1]) * (d - p[0])) / (q[0] - p[0]);
  }
  return t[t.length - 1]![1];
};
const drop = (d: number): number => 1 - table(HOOD, Math.min(d, L - d)) / (CROWN - EAVES);

/** The kit's lofted shell with these coaches' roof; `crease` folds the side in under the crease. */
export function reshapeBlue(b: SliceBody, crease: boolean): SliceBody {
  const stations = [...HOOD.map(([d]) => d), ...HOOD.map(([d]) => L - d), 3.3, 6.5, 9.75, 13, 16.2].map((d) => Math.round(d * 1000) / 1000).sort((p, q) => p - q);
  const foot = crease ? HALF - TUCK : HALF - 0.012;
  return {
    ...b, stations, w: () => HALF, B: () => FOOT, wl: () => foot, A: () => FOOT + 0.006, wa: () => foot + 0.004, Y: () => (crease ? CREASE : FOOT + 0.03), S: () => EAVES,
    C: (d) => EAVES + (CROWN - EAVES) * drop(d),
    arcProfile: (d) => ROOF.map(([z, y]): Pt => [z, EAVES + (y - EAVES) * drop(d)]),
  };
}

/** The roof's height at z on the full arch. */
export const archY = (z: number): number => table([[0, CROWN], ...[...ROOF].reverse(), [HALF, EAVES]], Math.abs(z));

// --- small helpers --------------------------------------------------------------------------------

/** A flat polygon as a fan facing n. */
export function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], n: Vec3): void {
  const out: Vec3[] = [];
  for (let k = 1; k + 1 < pts.length; k++) out.push(pts[0]!, pts[k]!, pts[k + 1]!);
  m.facets(mat, out, n);
}

/** A block between two d stations. */
export const slabX = (m: MeshBuilder, mat: string, X: Along, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void =>
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));

export const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];

/** A flat convex patch on side s, its corners in (d, y). */
export function patch(m: MeshBuilder, b: SliceBody, X: Along, s: number, mat: string, pts: readonly Pt[], proud: number): void {
  const tris: Pt[] = [];
  for (let k = 1; k + 1 < pts.length; k++) tris.push(pts[0]!, pts[k]!, pts[k + 1]!);
  sideDecal(m, b, X, s, mat, tris, proud);
}

/** A prism along the car. */
const along = (m: MeshBuilder, mat: string, ring: Pt[], X: Along, d0: number, d1: number): void => m.sweep(mat, "x", ring, Math.min(X(d0), X(d1)), ring, Math.max(X(d0), X(d1)));

/** A prism across the car on side s between |z| = z0 and z1. */
export function across(m: MeshBuilder, mat: string, ring: Pt[], s: number, z0: number, z1: number): void {
  const [a, c] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, c);
}

/** A standing coil spring: stacked rings, waist and belly. */
export function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, turns: number): void {
  const t = (y1 - y0) / turns, thin = ngon(7, r * 0.76, 0, x, z), wide = ngon(7, r, 0, x, z);
  for (let k = 0; k < turns; k++) {
    m.loft("spring", thin, y0 + k * t, wide, y0 + (k + 0.5) * t, false);
    m.loft("spring", wide, y0 + (k + 0.5) * t, thin, y0 + (k + 1) * t, false);
  }
}

// --- the doors ------------------------------------------------------------------------------------

/** A door's opening and its leaves' windows. */
export interface DoorSpec {
  y: Span;
  glass: Span;
  glassW: number;
  /** Two leaves sliding into the wall, or one hinged at its inner jamb. */
  sliding: boolean;
}

/** How far the leaves stand behind the skin. */
const SUNK = 0.03;

/** One door: the leaves behind the skin, drawn wider than the opening so that no light passes them. */
export function blueDoor(m: MeshBuilder, X: Along, s: number, d0: number, d1: number, spec: DoorSpec, bands: ReadonlyArray<readonly [number, number, string]>): void {
  const xs: Span = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const [y0, y1] = spec.y;
  const near = (d0 + d1) / 2 < L / 2;
  // the hinge on the jamb toward the middle of the car
  const lap = 0.018, jambs: Span = [xs[0] - lap, xs[1] + lap];
  const leaves = spec.sliding
    ? doorLeaves(jambs[0], jambs[1], s, { kind: "pocket", leaves: 2, in: 0.002 })
    : doorLeaves(jambs[0], jambs[1], s, { kind: "swing", leaves: 1, from: near ? "low" : "high" });
  const z = s * (HALF - SUNK);
  openable(m, (mm, o) => {
    leaves.forEach((leaf, i) =>
      mm.moved(leaf.move(o, z), () => {
        // the rubber lip that closes the gap between two leaves
        if (spec.sliding && i === 0) mm.scope("lip", () => block(mm, "seam", leaf.x1 - 0.004, leaf.x1 + 0.016, y0, y1, ...side(s, HALF - SUNK - 0.01, HALF - SUNK + 0.002)));
        mm.scope("leaf", () => {
          for (const [a, c, mat] of bands) {
            const lo = Math.max(a, y0), hi = Math.min(c, y1 + lap);
            if (hi - lo > 1e-6) block(mm, mat, leaf.x0, leaf.x1, lo, hi, ...side(s, HALF - SUNK - 0.014, HALF - SUNK));
          }
        });
        const c = (Math.max(leaf.x0, xs[0]) + Math.min(leaf.x1, xs[1])) / 2, w = spec.glassW / 2, [g0, g1] = spec.glass;
        const pane = (mat: string, k: number, proud: number) =>
          fan(mm, mat, roundedOutline(c - w - k, c + w + k, g0 - k, g1 + k, 0.09 + k).map(([x, y]): Vec3 => [x, y, s * (HALF - SUNK + proud)]), [0, 0, s]);
        mm.scope("rim", () => pane("rubber", 0.028, 0.003));
        mm.scope("glass", () => pane("glass", 0, 0.006));
      }));
  });
  // the shadow the sunk leaves lie in: a dark edge along the head and the jambs
  m.scope("outline", () => {
    const k = 0.018, edge = (a: number, c: number, p: number, q: number) => block(m, "seam", a, c, p, q, ...side(s, HALF - SUNK + 0.0005, HALF + 0.003));
    edge(xs[0], xs[0] + k, y0, y1);
    edge(xs[1] - k, xs[1], y0, y1);
    edge(xs[0] + k, xs[1] - k, y1 - k * 1.6, y1);
  });
}

/** The step well under a wide door: the plate hanging from the crease in the side's own plane, the box behind it, the doors' lower half on it. */
export function stepWell(m: MeshBuilder, X: Along, s: number, door: Span, well: readonly [number, number, number, number], mat: string): void {
  const [t0, t1, f0, f1] = well;
  const ring: Pt[] = [[X(t1), CREASE], [X(t0), CREASE], [X(f0), WELL], [X(f1), WELL]];
  across(m, mat, ring, s, HALF - 0.05, HALF - 0.001);
  slabX(m, "under", X, f0 + 0.12, f1 - 0.12, WELL + 0.01, FOOT + 0.01, s * 0.83, s * (HALF - 0.05));
  const mid = (door[0] + door[1]) / 2;
  const line = (d0: number, d1: number, y0: number, y1: number, m0: string) =>
    fan(m, m0, rect(X(d1), X(d0), y0, y1).map(([x, y]): Vec3 => [x, y, s * (HALF + 0.002)]), [0, 0, s]);
  line(door[0], door[0] + 0.012, WELL + 0.03, CREASE, "seam");
  line(door[1] - 0.012, door[1], WELL + 0.03, CREASE, "seam");
  line(mid - 0.008, mid + 0.008, WELL + 0.05, CREASE, "seam");
  // the bright edge of the lowest step
  line(door[0], door[1], WELL + 0.008, WELL + 0.03, "edgeGrey");
}

/** The folding steps under an end door: two dark treads with their risers, the lower one on hangers. */
export function endSteps(m: MeshBuilder, X: Along, s: number, door: Span): void {
  const [a, c] = door;
  // the open sill under the door, dark down to the side's foot
  slabX(m, "stepDark", X, a, c, 0.99, 1.142, s * (HALF - 0.01), s * (HALF + 0.004));
  slabX(m, "stepDark", X, a - 0.01, c + 0.01, 0.87, 1.15, s * 1.12, s * 1.27);
  slabX(m, "stepDark", X, a - 0.01, c + 0.01, 0.85, 0.88, s * 1.12, s * 1.385);
  slabX(m, "edgeGrey", X, a - 0.01, c + 0.01, 0.85, 0.88, s * 1.385, s * 1.395);
  // the lower tread between its two slanting cheeks, its back plate behind it
  slabX(m, "stepDark", X, a, c, 0.56, 0.85, s * 1.14, s * 1.17);
  slabX(m, "tread", X, a, c, 0.56, 0.585, s * 1.17, s * 1.44);
  slabX(m, "edgeGrey", X, a, c, 0.56, 0.6, s * 1.44, s * 1.455);
  for (const d of [a, c]) {
    const cheek: Pt[] = [[s * 1.155, 0.555], [s * 1.46, 0.555], [s * 1.46, 0.62], [s * 1.36, 0.845], [s * 1.155, 0.845]];
    along(m, "tread", s > 0 ? cheek : [...cheek].reverse(), X, d - 0.012, d + 0.012);
  }
}

// --- the roof -------------------------------------------------------------------------------------

/** A box ventilator: a dark throat under a pale tray with turned-down ends. */
function smallVent(m: MeshBuilder, X: Along, d: number): void {
  const top = CROWN + 0.185;
  slabX(m, "ventDark", X, d - 0.2, d + 0.2, archY(0.34) - 0.03, top - 0.05, -0.34, 0.34);
  slabX(m, "vent", X, d - 0.3, d + 0.3, top - 0.05, top, -0.39, 0.39);
  for (const k of [-1, 1]) slabX(m, "vent", X, d + k * 0.3, d + k * 0.235, CROWN + 0.055, top - 0.05, -0.39, 0.39);
}

/** A large ventilator: a long tray across the roof with a row of slots along each side. */
function largeVent(m: MeshBuilder, X: Along, d: number): void {
  const top = CROWN + 0.185, half = 0.56, low = archY(half);
  const ring: Pt[] = [[X(d + 0.43), low - 0.02], [X(d + 0.5), CROWN + 0.03], [X(d + 0.46), top - 0.03], [X(d - 0.46), top - 0.03], [X(d - 0.5), CROWN + 0.03], [X(d - 0.43), low - 0.02]];
  m.sweep("vent", "z", ring, -half, ring, half);
  slabX(m, "vent", X, d - 0.46, d + 0.46, top - 0.03, top, -half - 0.03, half + 0.03);
  for (const s of [1, -1])
    for (let k = 0; k < 9; k++) {
      const c = d - 0.36 + k * 0.09;
      fan(m, "ventDark", rect(X(c + 0.028), X(c - 0.028), CROWN - 0.02, top - 0.045).map(([x, y]): Vec3 => [x, y, s * (half + 0.003)]), [0, 0, s]);
    }
}

export function roofFittings(m: MeshBuilder, X: Along, small: readonly number[], large: readonly number[], filler: number): void {
  m.scope("small ventilators", () => small.forEach((d) => smallVent(m, X, d)));
  m.scope("large ventilators", () => large.forEach((d) => largeVent(m, X, d)));
  // the toilet's own ventilator, on the roof's slope beside the row
  m.scope("toilet ventilator", () => {
    const P = (z: number, k: number): Pt => [z, archY(z) + k];
    const dark: Pt[] = [P(0.55, -0.02), P(0.98, -0.02), P(0.96, 0.12), P(0.58, 0.12)];
    const tray: Pt[] = [P(0.5, 0.1), P(1.04, 0.1), P(1.03, 0.15), P(0.52, 0.15)];
    along(m, "ventDark", dark, X, filler - 0.2, filler + 0.2);
    along(m, "vent", tray, X, filler - 0.31, filler + 0.31);
  });
}

/** The gutter along the eaves and the rain pipe down each corner. */
export function gutters(m: MeshBuilder, X: Along, mat: string): void {
  for (const s of [1, -1]) {
    slabX(m, "gutter", X, 0.005, L - 0.005, EAVES - 0.012, EAVES + 0.03, s * (HALF - 0.03), s * (HALF + 0.018));
    for (const d of [0.018, L - 0.018]) {
      m.rod(mat, [X(d), 0.86, s * (HALF + 0.012)], [X(d), EAVES - 0.02, s * (HALF + 0.012)], 0.02, 6);
      for (const y of [1.3, 2.2, 3.0]) slabX(m, mat, X, d - 0.016, d + 0.03, y, y + 0.03, s * (HALF - 0.01), s * (HALF + 0.03));
    }
  }
}

// --- the ends -------------------------------------------------------------------------------------

/** One end wall: the canvas gangway with its flat face plate and six lugs, the end door, the tail lamps, the hoses, the sill. */
export function endWall(m: MeshBuilder, X0: Along, e: number, blue: string): void {
  const wall = X0(e > 0 ? 0 : L);
  const x = (out: number): number => wall + e * out;
  const box = (mat: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x(a), x(c)), Math.max(x(a), x(c)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const face = (mat: string, pts: readonly Pt[], out: number) => fan(m, mat, pts.map(([z, y]): Vec3 => [x(out), y, z]), [e, 0, 0]);
  const reach = GAP - 0.02, foot = 1.16, head = 3.22;
  /** A gangway frame between two depths: half width w, its head h, the opening left clear. */
  const hoop = (mat: string, a: number, c: number, w: number, h: number) => {
    // the rounded shoulders in one piece with the lintel
    const r = 0.16, arc = Array.from({ length: 4 }, (_, k): Pt => { const t = (k / 3) * (Math.PI / 2); return [w - r + r * Math.cos(t), h - r + r * Math.sin(t)]; });
    const lintel: Pt[] = [...arc, ...[...arc].reverse().map(([z, y]): Pt => [-z, y])];
    const ring: Pt[] = [[w, 2.98], ...lintel, [-w, 2.98]];
    m.sweep(mat, "x", ring, Math.min(x(a), x(c)), ring, Math.max(x(a), x(c)));
    for (const s of [1, -1]) box(mat, a, c, foot, 2.98, s * 0.39, s * w);
  };
  m.scope("gangway", () => {
    m.scope("canvas", () => {
      const n = 3, step = (reach - 0.035) / n;
      for (let k = 0; k < n; k++) {
        hoop("canvas", k * step, (k + 0.6) * step, 0.535, head - 0.02);
        hoop("canvasDark", (k + 0.6) * step, (k + 1) * step, 0.5, head - 0.055);
      }
    });
    m.scope("face plate", () => {
      hoop("plate", reach - 0.035, reach, 0.555, head);
      for (const s of [1, -1]) for (const [y0, y1, w] of [[1.16, 1.36, 0.74], [1.83, 2.02, 0.81], [2.68, 2.88, 0.74]] as const) box("plate", reach - 0.03, reach - 0.005, y0, y1, s * 0.5, s * w);
    });
    m.scope("foot plate", () => {
      box("steelDark", 0, reach - 0.01, 1.08, foot - 0.004, -0.48, 0.48);
      box("steelDark", 0, reach - 0.08, 0.97, 1.08, -0.34, 0.34);
    });
  });
  // the end door in the gangway, set toward the -Z side, a fixed panel beside it
  m.scope("end door", () => {
    face(blue, [[-0.39, foot], [0.39, foot], [0.39, 2.98], [-0.39, 2.98]], 0.004);
    for (const z of [0.2, -0.36]) face("seam", [[z - 0.008, foot], [z + 0.008, foot], [z + 0.008, 2.98], [z - 0.008, 2.98]], 0.007);
    face("rubber", roundedOutline(-0.28, 0.12, 1.98, 2.88, 0.1), 0.0075);
    m.scope("glass", () => face("glass", roundedOutline(-0.25, 0.09, 2.01, 2.85, 0.075), 0.011));
    box("steelDark", 0.004, 0.05, 1.86, 1.89, 0.08, 0.16);
  });
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      const disc = (mat: string, r: number, a: number, c: number, sides: number) => { const g = ngon(sides, r, Math.PI / sides, s * 1.03, 1.45); m.sweep(mat, "x", g, Math.min(x(a), x(c)), g, Math.max(x(a), x(c))); };
      disc("lampRim", 0.14, -0.01, 0.015, 16);
      disc("steelDark", 0.075, 0.015, 0.04, 12);
      disc("lampRed", 0.055, 0.04, 0.07, 10);
      // the bracket for a hand lamp over it
      box(blue, 0, 0.03, 1.7, 1.82, s * 1.0, s * 1.05);
      box(blue, 0, 0.025, 1.08, 1.2, s * 0.99, s * 1.05);
    }
  });
  m.scope("end sill", () => {
    // the sill under the wall, tapering to the draw gear
    const ring: Pt[] = [[-1.32, 0.948], [-1.32, 0.88], [-0.42, 0.66], [0.42, 0.66], [1.32, 0.88], [1.32, 0.948]];
    m.sweep("sill", "x", ring, Math.min(x(-0.34), x(-0.03)), ring, Math.max(x(-0.34), x(-0.03)));
    for (const s of [1, -1]) box("steelDark", -0.02, 0.06, 0.72, 0.94, s * 0.3, s * 0.36);
    // the cable sockets under the corners
    for (const s of [1, -1]) box("steelDark", -0.03, 0.07, 0.72, 0.88, s * 0.86, s * 0.98);
  });
  m.scope("hoses", () => {
    for (const [z, z1] of [[-0.42, -0.3], [0.45, 0.36], [0.62, 0.5]] as const) {
      const p: Vec3[] = [[x(-0.02), 0.8, z], [x(0.09), 0.62, z], [x(0.12), 0.46, (z + z1) / 2], [x(0.17), 0.42, z1]];
      for (let k = 0; k + 1 < p.length; k++) m.rod("rubber", p[k]!, p[k + 1]!, 0.024, 5);
    }
    m.rod("cockRed", [x(0.0), 0.8, 0.45], [x(0.05), 0.72, 0.45], 0.03, 5);
    m.rod("steelDark", [x(0.05), 0.6, -1.15], [x(0.05), 0.6, 0.0], 0.014, 5);
  });
}

// --- under the body -------------------------------------------------------------------------------

/** A case hanging under the body: d0..d1, y0..y1, from |z| z0 out to z1 on one side; `lid` its door's seams. */
export interface Case { s: number; d: Span; y: Span; z: Span; lids: number }
export interface Under { cases: readonly Case[]; tank: Span; drum: Span; generator: number; brake: Span; brakeSide: number }

export function underframe(m: MeshBuilder, X: Along, u: Under): void {
  // the longitudinal beams between the bogies, and the cross beams
  m.scope("frame", () => {
    for (const s of [1, -1]) slabX(m, "under", X, 0.35, L - 0.35, 0.84, FOOT + 0.004, s * 0.28, s * 0.4);
    for (let d = 6.4; d < 13.5; d += 1.65) slabX(m, "under", X, d, d + 0.1, 0.86, FOOT + 0.004, -1.28, 1.28);
  });
  m.scope("water tank", () => {
    const [a, c] = u.tank;
    slabX(m, "caseGrey", X, a, c, 0.24, 0.86, -1.24, 1.24);
    const low: Pt[] = [[-1.18, 0.24], [-1.08, 0.15], [1.08, 0.15], [1.18, 0.24]];
    along(m, "under", low, X, a + 0.03, c - 0.03);
    for (const s of [1, -1]) {
      for (const d of [a, (a + c) / 2, c - 0.03]) slabX(m, "under", X, d, d + 0.03, 0.2, FOOT, s * 1.24, s * 1.262);
      slabX(m, "plateWhite", X, (a + c) / 2 - 0.14, (a + c) / 2 - 0.02, 0.63, 0.68, s * 1.24, s * 1.25);
      along(m, "under", ngon(10, 0.24, Math.PI / 10, s * 0.95, 0.42), X, u.drum[0] < a ? u.drum[0] : a + 0.1, u.drum[1] > c ? u.drum[1] : c - 0.1);
    }
  });
  m.scope("cases", () => {
    for (const c of u.cases) {
      slabX(m, "caseGrey", X, c.d[0], c.d[1], c.y[0], c.y[1], c.s * c.z[0], c.s * c.z[1]);
      for (const d of [c.d[0] + 0.08, c.d[1] - 0.12]) slabX(m, "under", X, d, d + 0.04, c.y[1], FOOT, c.s * (c.z[1] - 0.12), c.s * (c.z[1] - 0.06));
      for (let k = 1; k < c.lids; k++) { const d = c.d[0] + ((c.d[1] - c.d[0]) * k) / c.lids; slabX(m, "seam", X, d - 0.012, d + 0.012, c.y[0] + 0.02, c.y[1] - 0.02, c.s * c.z[1], c.s * (c.z[1] + 0.006)); }
      slabX(m, "under", X, c.d[0] - 0.015, c.d[1] + 0.015, c.y[1] - 0.05, c.y[1] - 0.02, c.s * (c.z[1] - 0.01), c.s * (c.z[1] + 0.014));
    }
  });
  // the brake cylinder and its valve, the pipes along the frame
  m.scope("brake gear", () => {
    const [a, c] = u.brake, s = u.brakeSide, mid = (a + c) / 2;
    along(m, "under", ngon(12, 0.2, Math.PI / 12, s * 0.95, 0.6), X, a, mid + 0.1);
    along(m, "caseGrey", ngon(12, 0.225, Math.PI / 12, s * 0.95, 0.6), X, a + 0.05, a + 0.1);
    along(m, "under", ngon(8, 0.09, Math.PI / 8, s * 0.95, 0.6), X, mid + 0.1, c);
    slabX(m, "under", X, a + 0.2, a + 0.5, 0.76, FOOT, s * 0.82, s * 1.08);
    slabX(m, "caseGrey", X, c + 0.12, c + 0.42, 0.42, 0.78, s * 0.9, s * 1.16);
    m.rod("cockRed", [X(c + 0.5), 0.72, s * 1.1], [X(c + 0.5), 0.72, s * 1.18], 0.035, 6);
    for (const q of [1, -1]) m.rod("steelDark", [X(5.2), 0.78, q * 0.62], [X(14.3), 0.78, q * 0.62], 0.024, 5);
  });
  // the axle generator slung beside the rear bogie
  m.scope("generator", () => {
    const d = u.generator, g = ngon(12, 0.15, Math.PI / 12, X(d), 0.44);
    m.sweep("under", "z", g, -0.42, g, 0.42);
    const cap = ngon(8, 0.09, Math.PI / 8, X(d), 0.44);
    m.sweep("caseGrey", "z", cap, -0.46, cap, 0.46);
    slabX(m, "under", X, d - 0.04, d + 0.04, 0.55, FOOT, -0.2, 0.2);
  });
}

// --- the bogies -----------------------------------------------------------------------------------

/** 860 mm wheels; the wheelbases: the TR-40's from the side photographs, the TR-35's. */
export const WHEEL = 0.43;
export const TR40_BASE = 2.4;
export const TR35_BASE = 2.1;

/** The two wheelsets of a bogie at xc: a facet of each wheel lies on the rail. */
export function wheelsets(m: MeshBuilder, xc: number, base: number): void {
  const N = 20, ay = WHEEL * Math.cos(Math.PI / N);
  for (const q of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + (q * base) / 2, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        across(m, "wheelRim", ngon(N, WHEEL, Math.PI / N, x, ay), s, 0.665, 0.8);
        across(m, "wheelDisc", ngon(14, WHEEL * 0.82, Math.PI / 14, x, ay), s, 0.8, 0.815);
        across(m, "wheelDisc", ngon(10, 0.15, 0, x, ay), s, 0.815, 0.88);
      }
    });
}

/** The brake shoes both sides of each wheel. */
export function shoes(m: MeshBuilder, xc: number, base: number): void {
  m.scope("brake shoes", () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) for (const k of [-1, 1]) {
      const x = xc + (q * base) / 2 + k * (WHEEL + 0.045);
      across(m, "steelDark", [[x - 0.03, 0.28], [x + 0.03, 0.28], [x + 0.03, 0.56], [x - 0.03, 0.56]], s, 0.68, 0.785);
      m.rod("steelDark", [x, 0.42, s * 0.74], [x + k * 0.02, 0.78, s * 0.74], 0.018, 5);
    }
  });
}

/** The bolster between two coil springs a side on a plank slung from the frame, the damper between them. */
function secondary(m: MeshBuilder, xc: number, z: number, coilTop: number): void {
  m.scope("bolster", () => {
    block(m, "bogie", xc - 0.22, xc + 0.22, 0.74, 0.86, -1.12, 1.12);
    for (const s of [-1, 1]) {
      block(m, "bogie", xc - 0.34, xc + 0.34, coilTop, 0.74, ...side(s, z - 0.14, z + 0.14));
      block(m, "bogie", xc - 0.56, xc + 0.56, 0.1, 0.165, ...side(s, z - 0.13, z + 0.13));
      for (const q of [-1, 1]) coil(m, xc + q * 0.19, s * z, 0.135, 0.165, coilTop, 4);
      m.rod("caseGrey", [xc, 0.13, s * (z + 0.17)], [xc, 0.42, s * (z + 0.17)], 0.042, 7);
      m.rod("steel", [xc, 0.42, s * (z + 0.17)], [xc, 0.7, s * (z + 0.17)], 0.024, 5);
      block(m, "bogie", xc - 0.06, xc + 0.06, 0.66, 0.74, ...side(s, z + 0.13, z + 0.23));
      block(m, "bogie", xc - 0.05, xc + 0.05, 0.1, 0.15, ...side(s, z + 0.12, z + 0.22));
      // the swing links that carry the plank, in pairs
      for (const q of [-1, 1]) for (const k of [-0.045, 0.045]) m.rod("steelDark", [xc + q * 0.55 + k, 0.09, s * (z + 0.13)], [xc + q * 0.55 + k, 0.72, s * (z + 0.13)], 0.018, 5);
    }
  });
}

/** The axle box's round cover. */
function boxCover(m: MeshBuilder, x: number, y: number, s: number, z: number, r: number): void {
  across(m, "bogie", ngon(10, r, Math.PI / 10, x, y), s, 0.88, z);
  across(m, "caseGrey", ngon(8, r * 0.62, Math.PI / 8, x, y), s, z, z + 0.025);
}

/** The TR-40 of the Indian car: a straight side beam on a coil spring each side of every axle box. */
export function tr40(m: MeshBuilder, xc: number): void {
  const h = TR40_BASE / 2, z = 1.0;
  wheelsets(m, xc, TR40_BASE);
  shoes(m, xc, TR40_BASE);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      block(m, "bogie", xc - h - 0.5, xc + h + 0.5, 0.615, 0.755, ...side(s, z - 0.09, z + 0.09));
      // the beam's flanges
      for (const y of [0.6, 0.755]) block(m, "bogie", xc - h - 0.5, xc + h + 0.5, y, y + 0.015, ...side(s, z - 0.12, z + 0.12));
      for (const q of [-1, 1]) m.rod("steelDark", [xc + q * (h + 0.47), 0.2, s * z], [xc + q * (h + 0.47), 0.62, s * z], 0.02, 5);
    }
    for (const q of [-1, 1]) {
      block(m, "bogie", xc + q * 0.36 - 0.08, xc + q * 0.36 + 0.08, 0.62, 0.75, -0.92, 0.92);
      block(m, "bogie", xc + q * (h + 0.46) - 0.05, xc + q * (h + 0.46) + 0.05, 0.63, 0.73, -0.92, 0.92);
    }
  });
  m.scope("axle boxes", () => {
    const ay = WHEEL * Math.cos(Math.PI / 20);
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      const x = xc + q * h;
      boxCover(m, x, ay, s, 1.13, 0.165);
      // the box's wings, the seats of its two springs
      across(m, "bogie", [[x - 0.4, 0.2], [x + 0.4, 0.2], [x + 0.36, 0.265], [x - 0.36, 0.265]], s, z - 0.1, z + 0.1);
      across(m, "bogie", [[x - 0.2, 0.265], [x + 0.2, 0.265], [x + 0.13, 0.44], [x - 0.13, 0.44]], s, 0.94, 1.08);
      for (const k of [-1, 1]) coil(m, x + k * 0.27, s * z, 0.115, 0.265, 0.6, 4);
    }
  });
  secondary(m, xc, 1.0, 0.52);
}

/** The TR-35 of the Japanese car: a cast side frame arched over each axle box between two cupped springs, one big coil a side under the bolster's yoke, the damper beside it, the anchor rod. */
export function tr35(m: MeshBuilder, xc: number): void {
  const h = TR35_BASE / 2, z = 1.0, ay = WHEEL * Math.cos(Math.PI / 20);
  wheelsets(m, xc, TR35_BASE);
  shoes(m, xc, TR35_BASE);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const ring: Pt[] = [[xc - h - 0.44, 0.62], [xc - h - 0.3, 0.57], [xc + h + 0.3, 0.57], [xc + h + 0.44, 0.62], [xc + h + 0.44, 0.7], [xc + h + 0.3, 0.77], [xc - h - 0.3, 0.77], [xc - h - 0.44, 0.7]];
      across(m, "bogieGrey", ring, s, z - 0.09, z + 0.09);
      for (const q of [-1, 1]) {
        const x = xc + q * h;
        // the opening over the axle box, and the cups the springs stand up into
        const arch: Pt[] = [[x - 0.13, 0.575], [x + 0.13, 0.575], [x + 0.11, 0.67], [x + 0.05, 0.7], [x - 0.05, 0.7], [x - 0.11, 0.67]];
        fan(m, "ventDark", arch.map(([u, y]): Vec3 => [u, y, s * (z + 0.094)]), [0, 0, s]);
        for (const k of [-1, 1]) {
          const u = x + k * 0.27, wide = ngon(8, 0.125, Math.PI / 8, u, s * z);
          m.loft("bogieGrey", wide, 0.47, ngon(8, 0.105, Math.PI / 8, u, s * z), 0.6, false);
          fan(m, "bogieGrey", wide.map(([px, pz]): Vec3 => [px, 0.47, pz]), [0, -1, 0]);
        }
      }
    }
    for (const q of [-1, 1]) block(m, "bogie", xc + q * 0.42 - 0.08, xc + q * 0.42 + 0.08, 0.6, 0.73, -0.92, 0.92);
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      const x = xc + q * h;
      across(m, "bogieGrey", [[x - 0.38, 0.19], [x + 0.38, 0.19], [x + 0.37, 0.255], [x + 0.15, 0.3], [x + 0.13, 0.55], [x - 0.13, 0.55], [x - 0.15, 0.3], [x - 0.37, 0.255]], s, z - 0.08, z + 0.1);
      across(m, "caseGrey", ngon(8, 0.1, Math.PI / 8, x, ay), s, z + 0.1, z + 0.14);
      for (const k of [-1, 1]) coil(m, x + k * 0.27, s * z, 0.1, 0.25, 0.475, 3);
    }
  });
  m.scope("bolster", () => {
    block(m, "bogie", xc - 0.2, xc + 0.2, 0.78, 0.92, -1.1, 1.1);
    for (const s of [-1, 1]) {
      // the yoke over the coil, wider at its head
      across(m, "bogieGrey", [[xc - 0.13, 0.52], [xc + 0.2, 0.52], [xc + 0.24, 0.8], [xc + 0.2, 0.9], [xc - 0.2, 0.9], [xc - 0.24, 0.8]], s, 1.1, 1.26);
      coil(m, xc + 0.03, s * 1.13, 0.15, 0.28, 0.52, 3);
      // the plank and the links it hangs by
      across(m, "bogieGrey", [[xc - 0.5, 0.17], [xc + 0.42, 0.17], [xc + 0.42, 0.22], [xc + 0.2, 0.28], [xc - 0.36, 0.28], [xc - 0.5, 0.24]], s, 0.98, 1.24);
      for (const q of [-1, 1]) m.rod("bogieGrey", [xc + q * 0.4, 0.2, s * 1.14], [xc + q * 0.36, 0.72, s * 1.12], 0.03, 5);
      m.rod("caseGrey", [xc - 0.23, 0.36, s * 1.2], [xc - 0.21, 0.84, s * 1.2], 0.05, 8);
      // the anchor rod to the frame's end
      m.rod("steelDark", [xc + 0.2, 0.64, s * 1.2], [xc + 0.98, 0.66, s * 1.2], 0.032, 6);
      block(m, "bogieGrey", xc + 0.94, xc + 1.02, 0.6, 0.72, ...side(s, z + 0.09, 1.23));
    }
  });
}

// --- the marks ------------------------------------------------------------------------------------

/** "Guard's car" as it is painted, right to left: two characters as strokes in a unit cell. */
const CAR: ReadonlyArray<ReadonlyArray<Pt>> = [[[0.12, 0.88], [0.88, 0.88]], [[0.2, 0.74], [0.8, 0.74], [0.8, 0.36], [0.2, 0.36], [0.2, 0.74]], [[0.2, 0.55], [0.8, 0.55]], [[0.02, 0.2], [0.98, 0.2]], [[0.5, 1], [0.5, 0]]];
const GUARD: ReadonlyArray<ReadonlyArray<Pt>> = [[[0.5, 1], [0.5, 0.86]], [[0.06, 0.66], [0.06, 0.84], [0.94, 0.84], [0.94, 0.66]], [[0.08, 0.5], [0.95, 0.5]], [[0.66, 0.7], [0.66, 0.04], [0.5, 0.1]], [[0.26, 0.36], [0.38, 0.2]]];

/** Strokes in a cell w by h at (d, y) on side s, read from outside. */
function glyph(m: MeshBuilder, b: SliceBody, X: Along, s: number, mat: string, strokes: ReadonlyArray<ReadonlyArray<Pt>>, d: number, y: number, w: number, h: number, t: number, proud: number): void {
  const tris: Pt[] = [];
  const at = ([u, v]: Pt): Pt => [d - s * (u - 0.5) * w, y + v * h];
  for (const line of strokes)
    for (let k = 0; k + 1 < line.length; k++) {
      const p = at(line[k]!), q = at(line[k + 1]!), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const nx = (-(q[1] - p[1]) / l) * t, ny = ((q[0] - p[0]) / l) * t;
      const a: Pt = [p[0] + nx, p[1] + ny], c: Pt = [q[0] + nx, q[1] + ny], e: Pt = [q[0] - nx, q[1] - ny], f: Pt = [p[0] - nx, p[1] - ny];
      tris.push(a, c, e, a, e, f);
    }
  sideDecal(m, b, X, s, mat, tris, proud);
}

export function guardMark(m: MeshBuilder, b: SliceBody, X: Along, s: number, d: number, mat: string): void {
  glyph(m, b, X, s, mat, CAR, d + s * 0.14, 1.755, 0.12, 0.115, 0.006, 0.005);
  glyph(m, b, X, s, mat, GUARD, d - s * 0.14, 1.755, 0.12, 0.115, 0.006, 0.005);
}

/** The running number: small class letters, tall digits, a small suffix, centred at d. */
export function runningNumber(m: MeshBuilder, b: SliceBody, X: Along, s: number, d: number, y: number, parts: ReadonlyArray<{ text: string; h: number }>, mat: string): void {
  const sizes = parts.map(({ text, h }) => strokeWidth(text, h * 0.72, h * 0.2));
  const gap = 0.025, total = sizes.reduce((p, q) => p + q, 0) + gap * (parts.length - 1);
  let u = -total / 2;
  parts.forEach(({ text, h }, i) => {
    sideDecal(m, b, X, s, mat, strokeText(text, u, y, h, h * 0.72, h * 0.2, false, h * 0.17).map(([p, v]): Pt => [d - s * p, v]), 0.004);
    u += sizes[i]! + gap;
  });
}

/** The table of data at a side's right end as lines and frames of paint, the brake's name at its left end, a filler cock's ring. */
export function dataMarks(m: MeshBuilder, b: SliceBody, X: Along, s: number, right: number, left: number, ring: number, brake: string, mat: string): void {
  // u runs to the reader's right
  const at = (d: number, u: number): number => d - s * u;
  const bar = (d: number, u: number, w: number, y: number, h: number) => patch(m, b, X, s, mat, rect(Math.min(at(d, u), at(d, u + w)), Math.max(at(d, u), at(d, u + w)), y, y + h), 0.004);
  for (let k = 0; k < 2; k++) { bar(right, 0, 0.12, 1.63 - k * 0.05, 0.028); bar(right, 0.15, 0.22, 1.63 - k * 0.05, 0.028); }
  for (let k = 0; k < 2; k++) { bar(right, 0.05, 0.05, 1.53 - k * 0.05, 0.028); bar(right, 0.25, 0.07, 1.53 - k * 0.05, 0.028); }
  const frame = (u: number, w: number, y: number, h: number) => { const t = 0.009; bar(right, u, w, y, t); bar(right, u, w, y + h - t, t); bar(right, u, t, y + t, h - 2 * t); bar(right, u + w - t, t, y + t, h - 2 * t); };
  frame(-0.03, 0.07, 1.28, 0.1);
  frame(0.07, 0.13, 1.27, 0.14);
  frame(0.24, 0.15, 1.26, 0.16);
  for (let k = 0; k < 3; k++) bar(right, 0.265, 0.1, 1.285 + k * 0.042, 0.022);
  bar(left, 0, 0.16, 1.2, 0.02);
  bar(left, 0, 0.16, 1.235, 0.02);
  sideDecal(m, b, X, s, mat, strokeText(brake, 0.24, 1.2, 0.055, 0.045, 0.012, false, 0.01).map(([p, v]): Pt => [at(left, p), v]), 0.004);
  const N = 10;
  const disc: Pt[] = [];
  for (let k = 0; k < N; k++) {
    const p = (k / N) * 2 * Math.PI, q = ((k + 1) / N) * 2 * Math.PI;
    const o = (a: number, r: number): Pt => [ring + r * Math.cos(a), 1.23 + r * Math.sin(a)];
    disc.push(o(p, 0.045), o(q, 0.045), o(q, 0.03), o(p, 0.045), o(q, 0.03), o(p, 0.03));
  }
  sideDecal(m, b, X, s, mat, disc, 0.004);
}

/** The destination board on the white line: a frame with four characters as blocks of strokes. */
export function boardMark(m: MeshBuilder, b: SliceBody, X: Along, s: number, d: number): void {
  patch(m, b, X, s, "plateWhite", rect(d - 0.46, d + 0.46, 1.725, 1.9), 0.004);
  for (const y of [1.725, 1.888]) patch(m, b, X, s, "seam", rect(d - 0.46, d + 0.46, y, y + 0.012), 0.007);
  for (let k = 0; k < 4; k++) {
    const c = d - s * (k - 1.5) * 0.21;
    for (const y of [1.755, 1.795, 1.835]) patch(m, b, X, s, "ink", rect(c - 0.05, c + 0.05, y, y + 0.016), 0.007);
    patch(m, b, X, s, "ink", rect(c - 0.008, c + 0.008, 1.75, 1.865), 0.0095);
  }
}
