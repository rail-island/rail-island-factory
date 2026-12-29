// The drawing of the JNR OHaFu 33 (jnrOhafu33.ts says which car it shows): the riveted body whose ends draw in
// beside the recessed vestibule doors, the canvas roof with its low Garland ventilators, the end walls with
// their round tail lamps and gangway frame, the underframe and the TR23 pedestal bogies.
//
// Positions are d, metres from the body's +X end (the toilet's end), y over the rail, z off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { roundedOutline } from "./usTransit.ts";
import { doorLeaves, openable } from "./doors.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { Pt } from "./sliceLoft.ts";
import { across, coil, fan, patch, rect, shoes, slabX, wheelsets, type Along, type Span } from "./traBlueCoachBody.ts";

/** The body, 19.5 m, and the coupling planes 0.25 m beyond it: 20.0 m over the couplers. */
export const L = 19.5;
export const GAP = 0.25;
/** Half of the published 2,805 mm body, and of the vestibules drawn in at both ends. */
export const HALF = 1.4025;
export const NECK = 1.335;
/** Where the side ends and the neck begins (d from each end), and the length of the step. */
export const SIDE_END = 0.93;
const STEP = 0.03;
export const FOOT = 1.03;
export const EAVES = 3.14;
/** The published body height 3,885 mm; the ventilators reach the published 4,040 mm. */
export const CROWN = 3.885;
export const TOP = 4.04;
export const FLOOR = 1.185;
/** The passenger windows' sill and head; the riveted strips under and over them. */
export const ROW: Span = [1.95, 2.695];
export const WAIST: Span = [1.815, 1.935];
export const HEADER: Span = [2.715, 2.79];
export const DOOR: Span = [FLOOR + 0.01, 3.02];

/** The roof between the eaves and the crown: [z, y]. */
const ROOF: readonly Pt[] = [[1.395, 3.19], [1.33, 3.29], [1.21, 3.42], [1.03, 3.56], [0.8, 3.69], [0.53, 3.8], [0.25, 3.865]];
/** The roof's end drawn down over the last metre: how far the crown lies lower at d. */
const HOOD: readonly Pt[] = [[0, 0.17], [0.12, 0.13], [0.3, 0.085], [0.55, 0.04], [SIDE_END, 0]];

const table = (t: readonly Pt[], d: number): number => {
  if (d <= t[0]![0]) return t[0]![1];
  for (let i = 0; i + 1 < t.length; i++) {
    const p = t[i]!, q = t[i + 1]!;
    if (d <= q[0]) return p[1] + ((q[1] - p[1]) * (d - p[0])) / (q[0] - p[0]);
  }
  return t[t.length - 1]![1];
};
const inward = (d: number): number => Math.min(d, L - d);
const drop = (d: number): number => 1 - table(HOOD, inward(d)) / (CROWN - EAVES);
/** The body's half width: the full side, the neck beside the doors. */
export const halfAt = (d: number): number => {
  const e = inward(d);
  return e >= SIDE_END ? HALF : e <= SIDE_END - STEP ? NECK : NECK + ((HALF - NECK) * (e - SIDE_END + STEP)) / STEP;
};

/** The kit's lofted shell with this coach's roof and its necks. */
export function reshapeOhafu(b: SliceBody): SliceBody {
  const ends = [0, 0.12, 0.3, 0.55, SIDE_END - STEP, SIDE_END];
  const stations = [...ends, ...ends.map((d) => L - d), 3.9, 6.8, 9.75, 12.7, 15.6].map((d) => Math.round(d * 1000) / 1000).sort((p, q) => p - q);
  return {
    ...b, stations, w: halfAt, B: () => FOOT, wl: (d) => halfAt(d) - 0.012, A: () => FOOT + 0.006, wa: (d) => halfAt(d) - 0.008, Y: () => FOOT + 0.03, S: () => EAVES,
    C: (d) => EAVES + (CROWN - EAVES) * drop(d),
    arcProfile: (d) => ROOF.map(([z, y]): Pt => [(z * halfAt(d)) / HALF, EAVES + (y - EAVES) * drop(d)]),
  };
}

/** The roof's height at z on the full arch. */
const archY = (z: number): number => table([[0, CROWN], ...[...ROOF].reverse(), [HALF, EAVES]], Math.abs(z));

/** A prism along the car. */
const along = (m: MeshBuilder, mat: string, ring: Pt[], X: Along, d0: number, d1: number): void => m.sweep(mat, "x", ring, Math.min(X(d0), X(d1)), ring, Math.max(X(d0), X(d1)));

// --- the side -------------------------------------------------------------------------------------

/** The two riveted strips along the side, the edge plates where it ends, the light sill under each opening window. */
export function strips(m: MeshBuilder, b: SliceBody, X: Along, s: number, windows: readonly Span[]): void {
  const a = SIDE_END + 0.035, e = L - a;
  m.scope("riveted strips", () => {
    for (const [y0, y1] of [WAIST, HEADER]) sidePanel(m, b, X, s, "strip", a, e, y0, y1, 0.012, 0.02);
    // the drip edge over the strip under the windows
    sidePanel(m, b, X, s, "seam", a, e, WAIST[0] - 0.014, WAIST[0] - 0.002, 0.003, 0.004);
  });
  m.scope("sills", () => { for (const [d0, d1] of windows) sidePanel(m, b, X, s, "sillPale", d0 + 0.005, d1 - 0.005, ROW[0] - 0.008, ROW[0] + 0.008, 0.016, 0.02); });
}

/** The cornice that runs on at the full width over the drawn-in ends, and the gutter over the side. */
export function cornice(m: MeshBuilder, X: Along): void {
  for (const s of [1, -1]) {
    for (const end of [0, 1]) {
      const at = (d: number) => (end ? L - d : d);
      const ring: Pt[] = [[s * (NECK - 0.03), 3.05], [s * (HALF - 0.004), 3.05], [s * (HALF - 0.004), EAVES], [s * (NECK - 0.03), EAVES + 0.07]];
      along(m, "side", s > 0 ? ring : [...ring].reverse(), X, at(0.02), at(SIDE_END - 0.002));
    }
    slabX(m, "gutter", X, 0.02, L - 0.02, EAVES - 0.014, EAVES + 0.022, s * (HALF - 0.03), s * (HALF + 0.022));
  }
}

/** A hinged vestibule door: a framed leaf with two small panes one over the other, two tall panels under them, in the neck's plane. */
export function vestibuleDoor(m: MeshBuilder, X: Along, s: number, d0: number, d1: number): void {
  const xs: Span = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))], lap = 0.018, sunk = 0.035;
  const near = (d0 + d1) / 2 < L / 2, z = NECK - sunk, [y0, y1] = DOOR;
  const leaves = doorLeaves(xs[0] - lap, xs[1] + lap, s, { kind: "swing", leaves: 1, from: near ? "low" : "high" });
  const mid = (xs[0] + xs[1]) / 2;
  openable(m, (mm, o) => {
    for (const leaf of leaves)
      mm.moved(leaf.move(o, s * z), () => {
        mm.scope("leaf", () => block(mm, "door", leaf.x0, leaf.x1, y0, y1 + lap, ...side(s, z - 0.03, z)));
        const face = (mat: string, x0: number, x1: number, a: number, c: number, proud: number) =>
          fan(mm, mat, rect(x0, x1, a, c).map(([x, y]): Vec3 => [x, y, s * (z + proud)]), [0, 0, s]);
        mm.scope("panels", () => {
          face("seam", mid - 0.235, mid + 0.235, 1.33, 2.03, 0.003);
          for (const k of [-1, 1]) face("door", Math.min(mid + k * 0.015, mid + k * 0.225), Math.max(mid + k * 0.015, mid + k * 0.225), 1.34, 2.02, 0.006);
          face("seam", mid - 0.205, mid + 0.205, 2.195, 2.79, 0.003);
        });
        mm.scope("glass", () => { for (const [a, c] of [[2.215, 2.475], [2.51, 2.77]] as const) face("glass", mid - 0.185, mid + 0.185, a, c, 0.006); });
        // the handle on the side away from the hinge
        const h = near ? 1 : -1;
        mm.scope("handle", () => block(mm, "edgeGrey", mid + h * 0.27 - 0.045, mid + h * 0.27 + 0.045, 1.9, 1.925, ...side(s, z, z + 0.05)));
      });
  });
  m.scope("frame", () => {
    const k = 0.02, edge = (a: number, c: number, p: number, q: number) => block(m, "seam", a, c, p, q, ...side(s, z + 0.0005, NECK + 0.004));
    edge(xs[0], xs[0] + k, y0, y1);
    edge(xs[1] - k, xs[1], y0, y1);
    edge(xs[0] + k, xs[1] - k, y1 - 0.03, y1);
  });
}

/** The grab rails both sides of a door and the two treads under it on their hangers. */
export function entrance(m: MeshBuilder, X: Along, s: number, near: boolean): void {
  const at = (d: number) => (near ? d : L - d);
  m.scope("grab rails", () => {
    for (const [d, z] of [[0.965, HALF], [0.065, NECK]] as const) {
      m.rod("side", [X(at(d)), 1.56, s * (z + 0.045)], [X(at(d)), 2.28, s * (z + 0.045)], 0.014, 6);
      for (const y of [1.56, 2.28]) m.rod("side", [X(at(d)), y, s * (z - 0.01)], [X(at(d)), y, s * (z + 0.055)], 0.014, 6);
    }
  });
  m.scope("steps", () => {
    slabX(m, "stepDark", X, at(0.12), at(0.86), 0.9, 0.94, s * 0.98, s * 1.345);
    slabX(m, "stepDark", X, at(0.2), at(0.78), 0.54, 0.575, s * 1.06, s * 1.36);
    for (const d of [0.2, 0.755]) for (const z of [1.08, 1.33]) slabX(m, "stepDark", X, at(d), at(d + 0.025), 0.575, 0.9, s * z, s * (z + 0.025));
    // the hangers from the sill
    for (const d of [0.14, 0.815]) slabX(m, "stepDark", X, at(d), at(d + 0.03), 0.94, FOOT + 0.004, s * 1.0, s * 1.3);
  });
}

// --- the roof -------------------------------------------------------------------------------------

/** The Garland ventilators: low dark boxes across the ridge, their long sides sloping up to a flat lid. */
export function ventilators(m: MeshBuilder, X: Along, at: readonly number[]): void {
  m.scope("ventilators", () => {
    for (const d of at) {
      const half = 0.3, low = archY(half) - 0.02;
      const ring: Pt[] = [[-half, low], [half, low], [half, TOP - 0.075], [half - 0.09, TOP - 0.025], [-half + 0.09, TOP - 0.025], [-half, TOP - 0.075]];
      along(m, "vent", ring, X, d - 0.33, d + 0.33);
      slabX(m, "ventLid", X, d - 0.37, d + 0.37, TOP - 0.025, TOP, -half + 0.05, half - 0.05);
    }
  });
}

// --- the ends -------------------------------------------------------------------------------------

/** One end wall: the gangway's canvas and light-rimmed frame, the round tail lamps, the rain pipes, ladder, sill and hoses. */
export function ohafuEnd(m: MeshBuilder, X0: Along, e: number): void {
  const wall = X0(e > 0 ? 0 : L);
  const x = (out: number): number => wall + e * out;
  const box = (mat: string, a: number, c: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(x(a), x(c)), Math.max(x(a), x(c)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  const face = (mat: string, pts: readonly Pt[], out: number) => fan(m, mat, pts.map(([z, y]): Vec3 => [x(out), y, z]), [e, 0, 0]);
  const reach = GAP - 0.02, foot = 1.09, head = 3.16;
  /** A closed hoop round the passage between two depths: half width w, from y0 to h, its members t wide. */
  const hoop = (mat: string, a: number, c: number, w: number, y0: number, h: number, t: number) => {
    const r = 0.17, [p, q] = [Math.min(x(a), x(c)), Math.max(x(a), x(c))];
    const arc = Array.from({ length: 5 }, (_, k): Pt => { const u = (k / 4) * (Math.PI / 2); return [w - r + r * Math.cos(u), h - r + r * Math.sin(u)]; });
    const ring: Pt[] = [...arc, ...[...arc].reverse().map(([z, y]): Pt => [-z, y])];
    m.sweep(mat, "x", ring, p, ring, q);
    for (const s of [1, -1]) box(mat, a, c, y0, h - r, s * (w - t), s * w);
    box(mat, a, c, y0, y0 + t, -(w - t), w - t);
  };
  m.scope("gangway", () => {
    m.scope("canvas", () => {
      const n = 3, step = (reach - 0.05) / n;
      for (let k = 0; k < n; k++) {
        hoop("canvas", k * step, (k + 0.6) * step, 0.465, foot + 0.03, head - 0.03, 0.05);
        hoop("canvasDark", (k + 0.6) * step, (k + 1) * step, 0.44, foot + 0.05, head - 0.055, 0.03);
      }
    });
    m.scope("frame", () => hoop("rim", reach - 0.05, reach, 0.49, foot, head, 0.075));
    // the two rollers the frame hangs from, the foot plate folded up inside
    m.scope("fittings", () => {
      for (const s of [1, -1]) { const g = ngon(8, 0.04, Math.PI / 8, s * 0.2, 3.24); m.sweep("steelDark", "x", g, Math.min(x(0), x(0.14)), g, Math.max(x(0), x(0.14))); }
      box("steelDark", 0.02, 0.05, foot + 0.09, 1.52, -0.3, 0.3);
    });
  });
  m.scope("end door", () => {
    face("door", rect(-0.38, 0.38, foot + 0.08, 2.985), 0.005);
    face("seam", roundedOutline(-0.24, 0.24, 1.98, 2.78, 0.05), 0.008);
    m.scope("glass", () => face("glass", roundedOutline(-0.215, 0.215, 2.005, 2.755, 0.04), 0.011));
  });
  m.scope("tail lamps", () => {
    for (const s of [1, -1]) {
      const disc = (mat: string, r0: number, r1: number, a: number, c: number, sides: number) => {
        const g = ngon(sides, r0, Math.PI / sides, s * 0.95, 1.6), h = ngon(sides, r1, Math.PI / sides, s * 0.95, 1.6);
        if (e > 0) m.sweep(mat, "x", g, x(a), h, x(c)); else m.sweep(mat, "x", h, x(c), g, x(a));
      };
      disc("side", 0.115, 0.105, -0.01, 0.035, 16);
      disc("steelDark", 0.085, 0.08, 0.035, 0.05, 14);
      disc("lampRed", 0.07, 0.035, 0.05, 0.095, 12);
      // the bracket for a hand lamp or a tail board
      box("side", 0, 0.03, 1.2, 1.32, s * 0.93, s * 0.98);
    }
  });
  m.scope("rain pipes", () => {
    for (const s of [1, -1]) {
      const z = s * (NECK - 0.02);
      box("side", 0, 0.1, 3.0, EAVES - 0.016, s * (NECK - 0.13), s * (NECK + 0.035));
      m.rod("side", [x(0.045), 0.78, z], [x(0.045), 3.0, z], 0.027, 7);
      for (const y of [1.22, 2.05, 2.75]) box("side", -0.01, 0.08, y, y + 0.035, z - 0.04, z + 0.04);
    }
  });
  // the ladder to the roof beside the gangway, on the reader's right
  m.scope("ladder", () => {
    for (const z of [0.78, 1.1]) m.rod("side", [x(0.09), 1.98, -e * z], [x(0.09), 3.3, -e * z], 0.013, 5);
    for (let k = 0; k < 5; k++) m.rod("side", [x(0.09), 2.05 + k * 0.29, -e * 0.78], [x(0.09), 2.05 + k * 0.29, -e * 1.1], 0.011, 5);
    for (const z of [0.78, 1.1]) for (const y of [2.05, 3.1]) m.rod("side", [x(-0.01), y, -e * z], [x(0.09), y, -e * z], 0.011, 5);
  });
  // the plate of data beside the gangway
  m.scope("data plate", () => {
    const c = e * 1.12;
    face("letter", rect(Math.min(c, c - e * 0.2), Math.max(c, c - e * 0.2), 1.9, 2.06), 0.004);
    face("ink", rect(Math.min(c - e * 0.012, c - e * 0.188), Math.max(c - e * 0.012, c - e * 0.188), 1.912, 2.048), 0.0065);
    for (const y of [1.94, 2.0]) face("letter", rect(Math.min(c - e * 0.04, c - e * 0.16), Math.max(c - e * 0.04, c - e * 0.16), y, y + 0.028), 0.009);
  });
  m.scope("end sill", () => {
    const ring: Pt[] = [[-1.24, 1.028], [-1.24, 0.94], [-0.45, 0.7], [0.45, 0.7], [1.24, 0.94], [1.24, 1.028]];
    m.sweep("sill", "x", ring, Math.min(x(-0.3), x(-0.02)), ring, Math.max(x(-0.3), x(-0.02)));
    for (const s of [1, -1]) box("steelDark", -0.02, 0.06, 0.82, 1.0, s * 0.72, s * 0.86);
    m.rod("steelDark", [x(0.06), 0.68, e * 1.12], [x(0.06), 0.68, e * 0.2], 0.014, 5);
  });
  m.scope("hoses", () => {
    for (const [z, z1] of [[-0.36, -0.25], [0.42, 0.3]] as const) {
      const p: Vec3[] = [[x(-0.02), 0.8, z], [x(0.09), 0.62, z], [x(0.12), 0.45, (z + z1) / 2], [x(0.17), 0.4, z1]];
      for (let k = 0; k + 1 < p.length; k++) m.rod("rubber", p[k]!, p[k + 1]!, 0.026, 6);
    }
  });
}

// --- under the body -------------------------------------------------------------------------------

export function ohafuUnderframe(m: MeshBuilder, X: Along): void {
  m.scope("frame", () => {
    for (const s of [1, -1]) {
      slabX(m, "under", X, 0.32, L - 0.32, 0.86, FOOT + 0.004, s * 0.2, s * 0.32);
      // the side sill under the body's foot and the steam pipe along it
      slabX(m, "under", X, 0.96, L - 0.96, 0.955, FOOT + 0.004, s * 1.24, s * 1.36);
      m.rod("pipe", [X(4.5), 0.925, s * 1.27], [X(L - 4.5), 0.925, s * 1.27], 0.032, 6);
    }
    for (const d of [4.6, 7.15, 9.7, 12.4, 14.6]) slabX(m, "under", X, d, d + 0.1, 0.87, FOOT + 0.004, -1.24, 1.24);
  });
  // the battery box: two doors a side with their handles
  m.scope("battery box", () => {
    slabX(m, "caseGrey", X, 10.75, 12.0, 0.33, 0.9, -1.2, 1.2);
    for (const s of [1, -1]) {
      for (const d of [10.75, 11.36, 11.97]) slabX(m, "under", X, d, d + 0.03, 0.34, 0.89, s * 1.2, s * 1.216);
      for (const y of [0.33, 0.87]) slabX(m, "under", X, 10.75, 12.0, y, y + 0.03, s * 1.2, s * 1.222);
      for (const d of [11.2, 11.5]) slabX(m, "steelDark", X, d, d + 0.02, 0.5, 0.72, s * 1.216, s * 1.24);
    }
  });
  // the long air reservoirs, one a side, and the straps that hold them
  m.scope("reservoirs", () => {
    for (const [s, a, c, r] of [[1, 5.05, 7.05, 0.185], [-1, 5.3, 7.0, 0.185], [1, 7.45, 8.75, 0.15], [-1, 7.5, 9.4, 0.2]] as const) {
      const g = (k: number) => ngon(12, r * k, Math.PI / 12, s * 0.98, 0.64);
      along(m, "under", g(1), X, a + 0.08, c - 0.08);
      for (const [p, q] of [[a, a + 0.08], [c, c - 0.08]] as const) {
        const small = g(0.72), big = g(1), xp = X(p), xq = X(q);
        if (xp < xq) m.sweep("under", "x", small, xp, big, xq); else m.sweep("under", "x", big, xq, small, xp);
      }
      for (const d of [a + 0.35, c - 0.4]) {
        along(m, "caseGrey", ngon(12, r + 0.012, Math.PI / 12, s * 0.98, 0.64), X, d, d + 0.05);
        slabX(m, "under", X, d + 0.005, d + 0.045, 0.64 + r - 0.01, FOOT + 0.004, s * 0.94, s * 1.02);
      }
    }
  });
  // the brake cylinder with its levers, the switch boxes
  m.scope("brake gear", () => {
    along(m, "under", ngon(12, 0.2, Math.PI / 12, 0.0, 0.62), X, 8.2, 8.95);
    along(m, "caseGrey", ngon(12, 0.225, Math.PI / 12, 0.0, 0.62), X, 8.26, 8.31);
    for (const s of [1, -1]) {
      m.rod("steelDark", [X(4.4), 0.7, s * 0.5], [X(15.1), 0.7, s * 0.5], 0.022, 5);
      slabX(m, "caseGrey", X, 13.0, 13.45, 0.56, 0.86, s * 0.95, s * 1.2);
      slabX(m, "under", X, 13.05, 13.4, 0.86, FOOT, s * 1.02, s * 1.12);
    }
  });
  m.scope("generator", () => {
    const g = ngon(12, 0.16, Math.PI / 12, X(14.45), 0.56);
    m.sweep("caseGrey", "z", g, -0.36, g, 0.36);
    slabX(m, "under", X, 14.41, 14.49, 0.68, FOOT, -0.18, 0.18);
  });
}

// --- the bogie ------------------------------------------------------------------------------------

export const TR23_BASE = 2.45;

/** The TR23: a riveted I-beam between two cast pedestals, a coil over each axle box, the tie bar along the pedestals' feet, a bolster on leaf springs that lie across it. */
export function tr23(m: MeshBuilder, xc: number): void {
  const h = TR23_BASE / 2, z = 1.02, ay = 0.43 * Math.cos(Math.PI / 20);
  wheelsets(m, xc, TR23_BASE);
  shoes(m, xc, TR23_BASE);
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the beam's web and its flanges
      block(m, "bogie", xc - h + 0.27, xc + h - 0.27, 0.655, 0.815, ...side(s, z - 0.02, z + 0.02));
      for (const y of [0.635, 0.815]) block(m, "bogie", xc - h + 0.27, xc + h - 0.27, y, y + 0.02, ...side(s, z - 0.075, z + 0.075));
      // gussets with their rivets at the middle
      for (const q of [-1, 0, 1]) block(m, "caseGrey", xc + q * 0.62 - 0.07, xc + q * 0.62 + 0.07, 0.665, 0.805, ...side(s, z + 0.018, z + 0.032));
      for (const q of [-1, 1]) {
        const x = xc + q * h;
        // the pedestal: its head over the spring, two legs down beside the axle box
        // its arm reaches out past the axle, braced down to the foot
        const out = (u: number): number => x + q * u;
        const headRing: Pt[] = [[out(-0.29), 0.655], [out(0.5), 0.7], [out(0.5), 0.79], [out(0.2), 0.85], [out(-0.2), 0.85], [out(-0.29), 0.79]];
        across(m, "bogie", q > 0 ? headRing : [...headRing].reverse(), s, z - 0.09, z + 0.09);
        m.rod("bogie", [out(0.45), 0.71, s * z], [out(0.2), 0.19, s * z], 0.028, 6);
        across(m, "caseGrey", ngon(10, 0.05, Math.PI / 10, x, 0.765), s, z + 0.09, z + 0.1);
        for (const k of [-1, 1]) {
          const leg: Pt[] = k > 0
            ? [[x + 0.145, 0.2], [x + 0.2, 0.2], [x + 0.285, 0.655], [x + 0.145, 0.655]]
            : [[x - 0.2, 0.2], [x - 0.145, 0.2], [x - 0.145, 0.655], [x - 0.285, 0.655]];
          across(m, "bogie", leg, s, z - 0.06, z + 0.06);
        }
      }
      // the tie bar along the feet of the pedestals
      block(m, "bogie", xc - h - 0.24, xc + h + 0.24, 0.165, 0.2, ...side(s, z - 0.05, z + 0.05));
    }
    // the transoms and the end beams
    for (const q of [-1, 1]) {
      block(m, "bogie", xc + q * 0.33 - 0.06, xc + q * 0.33 + 0.06, 0.66, 0.81, -0.945, 0.945);
      block(m, "bogie", xc + q * (h + 0.44) - 0.035, xc + q * (h + 0.44) + 0.035, 0.71, 0.78, -0.93, 0.93);
    }
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      const x = xc + q * h;
      across(m, "bogie", [[x - 0.135, 0.27], [x + 0.135, 0.27], [x + 0.135, 0.53], [x + 0.07, 0.56], [x - 0.07, 0.56], [x - 0.135, 0.53]], s, z - 0.12, z + 0.1);
      across(m, "caseGrey", ngon(12, 0.112, Math.PI / 12, x, ay), s, z + 0.1, z + 0.145);
      across(m, "bogie", ngon(6, 0.035, 0, x, ay), s, z + 0.145, z + 0.16);
      coil(m, x, s * z, 0.1, 0.56, 0.655, 2);
    }
  });
  m.scope("bolster", () => {
    block(m, "bogie", xc - 0.19, xc + 0.19, 0.8, 0.95, -1.1, 1.1);
    for (const s of [-1, 1]) {
      // the leaf springs lie across the bogie: their five ends side by side between the bolster and the plank
      block(m, "bogie", xc - 0.2, xc + 0.2, 0.34, 0.6, ...side(s, z - 0.1, z + 0.03));
      for (let k = 0; k < 5; k++) block(m, "caseGrey", xc - 0.188 + k * 0.08, xc - 0.132 + k * 0.08, 0.35, 0.59, ...side(s, z + 0.028, z + 0.06));
      block(m, "bogie", xc - 0.27, xc + 0.27, 0.6, 0.634, ...side(s, z - 0.12, z + 0.08));
      block(m, "bogie", xc - 0.27, xc + 0.27, 0.27, 0.34, ...side(s, z - 0.12, z + 0.08));
      for (const q of [-1, 1]) m.rod("steelDark", [xc + q * 0.25, 0.28, s * (z + 0.1)], [xc + q * 0.27, 0.72, s * (z + 0.1)], 0.02, 6);
    }
  });
}

// --- the marks ------------------------------------------------------------------------------------

type Glyph = ReadonlyArray<ReadonlyArray<Pt>>;
/** The class letters O, Ha and Fu in katakana as strokes in a unit cell. */
const KANA: readonly Glyph[] = [
  [[[0.05, 0.72], [0.95, 0.72]], [[0.62, 1], [0.62, 0], [0.42, 0.08]], [[0.62, 0.72], [0.08, 0.12]]],
  [[[0.36, 0.82], [0.28, 0.42], [0.04, 0.06]], [[0.62, 0.86], [0.8, 0.45], [0.97, 0.06]]],
  [[[0.08, 0.88], [0.9, 0.88], [0.76, 0.42], [0.22, 0.02]]],
];

/** The running number: the three small class letters and the tall digits, centred at d. */
export function ohafuNumber(m: MeshBuilder, b: SliceBody, X: Along, s: number, d: number, y: number, digits: string): void {
  const w = 0.075, gap = 0.02, h = 0.12, dw = h * 0.6, dg = h * 0.2, t = 0.006;
  const total = 3 * (w + gap) + strokeWidth(digits, dw, dg);
  const at = (u: number): number => d - s * (u - total / 2);
  const tris: Pt[] = [];
  KANA.forEach((g, i) => {
    for (const line of g) for (let k = 0; k + 1 < line.length; k++) {
      const p = line[k]!, q = line[k + 1]!;
      const a: Pt = [i * (w + gap) + p[0] * w, y + p[1] * 0.075], c: Pt = [i * (w + gap) + q[0] * w, y + q[1] * 0.075];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (-(c[1] - a[1]) / len) * t, ny = ((c[0] - a[0]) / len) * t;
      const o: Pt[] = [[a[0] + nx, a[1] + ny], [c[0] + nx, c[1] + ny], [c[0] - nx, c[1] - ny], [a[0] - nx, a[1] - ny]];
      tris.push(o[0]!, o[1]!, o[2]!, o[0]!, o[2]!, o[3]!);
    }
  });
  const u0 = 3 * (w + gap);
  for (const [u, v] of strokeText(digits, u0, y, h, dw, dg, false, h * 0.16)) tris.push([u, v]);
  sideDecal(m, b, X, s, "letter", tris.map(([u, v]): Pt => [at(u), v]), 0.004);
}

/** The white plate with the car's number in the train over the end window, and the weight and depot marks low on the side. */
export function smallMarks(m: MeshBuilder, b: SliceBody, X: Along, s: number): void {
  for (const near of [true, false]) {
    const c = near ? 1.17 : L - 1.17;
    patch(m, b, X, s, "letter", rect(c - 0.07, c + 0.07, 2.86, 3.02), 0.004);
    patch(m, b, X, s, "ink", rect(c - 0.012, c + 0.012, 2.89, 2.99), 0.0065);
  }
  // the depot and seat marks stand at the reader's right end of the +Z side, the left one of the -Z side
  for (const [u, y, w] of [[1.1, 1.545, 0.11], [1.1, 1.5, 0.11], [1.29, 1.52, 0.06]] as const) patch(m, b, X, s, "letter", rect(u, u + w, y, y + 0.03), 0.004);
  // the frame for a destination card
  for (const [d0, d1, y0, y1] of [[1.09, 1.27, 1.68, 1.695], [1.09, 1.105, 1.695, 1.79], [1.255, 1.27, 1.695, 1.79]] as const) patch(m, b, X, s, "seam", rect(d0, d1, y0, y1), 0.004);
}
