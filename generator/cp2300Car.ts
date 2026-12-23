// The sides, roof and running gear of the CP 2300 / 2400's cars (cp2300.ts; its cab is
// cp2300Face.ts). See docs/models/cp-2300.md.
//
// The layout, measured on photo-urbano-rego (the trailers between their joints, 23.4 m) and
// photo-2309 at Campolide (a projective fit over the first two doors): three double doors a side
// 6.5 m apart on every car, three windows at a 1.3 m pitch between them and two at each end; on the
// motor car the first door 5.45 m behind the tip, one window ahead of it, and right behind the
// hood's seam a narrow windowed cab door with two handrails on the right side (photo-12-178,
// photo-2309), a window alone on the left (photo-2314, photo-train-back-to-lisbon). Heights
// on photo-2309: sill 0.91 m, ribs 1.16 - 1.86 m, windows 2.0 - 2.88 m, doors 1.1 - 3.0 m, louvres 3.12 - 3.37 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { bodyHalf, edgeAt } from "./seriesCab.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { bogieGeometry } from "./dieselParts.ts";
import { CP2300_CROWN, CP2300_JOIN, CP2300_REACH, CP2300_SEAM, CP2300_SHOULDER, cp2300Aerial } from "./cp2300Face.ts";

/** Lengths over the couplers (95.6 m for the unit; the split between the cars is an estimate) and half the width. */
export const CP2300_END_LENGTH = 24.4;
export const CP2300_MID_LENGTH = 23.4;
export const CP2300_W = 1.508;
/** The bodies' lengths: the motor car's behind the face's join, both less the coupling gaps (0.25 m at each inner end). */
export const CP2300_END_BODY = CP2300_END_LENGTH - CP2300_JOIN - CP2300_REACH - 0.25;
export const CP2300_MID_BODY = CP2300_MID_LENGTH - 0.5;

export const CP2300_RIB_TOP = 1.86;
/** The red panels' and the windows' foot and head. */
export const CP2300_PANEL: readonly [number, number] = [1.88, 3.04];
export const CP2300_WINDOWS: readonly [number, number] = [1.98, 2.89];
/** The side: the painted sill, the stainless ribs up to the window band, plain stainless steel over it. */
const RIB_FOOT = 1.16;
const RIB = 0.1;
const RIBS: Array<readonly [number, number, string]> = [];
for (let i = 0; i < 7; i++) RIBS.push([RIB_FOOT + i * RIB, RIB_FOOT + i * RIB + 0.066, "steel"], [RIB_FOOT + i * RIB + 0.066, RIB_FOOT + (i + 1) * RIB, "steelD"]);
export const CP2300_SIDE_BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, RIB_FOOT, "sill"], ...RIBS, [RIBS[RIBS.length - 1]![1], 9, "steel"]];
/** The red rises beside the cab door up to here, just under the gutter. */
export const CP2300_RISE_TOP = CP2300_SHOULDER - 0.05;
/** A door's width over its two leaves, its sill and head, the leaves' windows. */
export const CP2300_DOOR = { w: 1.4, y: [1.1, 3.0], glass: [1.96, 2.89] } as const;

/** Door centres: d behind the tip on the motor car, behind the +X end of the body on the trailer. */
export const CP2300_MOTOR_DOORS = [5.45, 11.95, 18.45];
export const CP2300_TRAILER_DOORS = [CP2300_MID_BODY / 2 - 6.5, CP2300_MID_BODY / 2, CP2300_MID_BODY / 2 + 6.5];
/** The cab door on the right side, the cab's window on the left and the passenger window behind them, d behind the tip. */
export const CP2300_CREW: readonly [number, number] = [1.9, 2.42];
const CAB_WINDOW: readonly [number, number] = [1.86, 2.36];
const FIRST_WINDOW = 3.52;
const BOGIE_HALF = 1.25;
export const CP2300_MOTOR_BOGIES: readonly [number, number] = [3.05 - CP2300_JOIN, 21.3 - CP2300_JOIN];
export const CP2300_TRAILER_BOGIES: readonly [number, number] = [2.95, CP2300_MID_BODY - 2.95];

const door = (d: number): Array<readonly [number, number, number]> => [[d - CP2300_DOOR.w / 2, d, -1], [d, d + CP2300_DOOR.w / 2, 1]];
const win = (d: number): readonly [number, number] => [d - 0.41, d + 0.41];
/** Three windows between two doors, the first door at d. */
const three = (d: number) => [win(d + 1.95), win(d + 3.25), win(d + 4.55)];

const md = CP2300_MOTOR_DOORS.map((d) => d - CP2300_JOIN);
/** The motor car (d behind the face's join). */
export const CP2300_MOTOR: SeriesLayout = {
  doors: md.flatMap(door),
  windows: [win(FIRST_WINDOW - CP2300_JOIN), ...three(md[0]!), ...three(md[1]!), win(md[2]! + 1.95), win(md[2]! + 3.25)],
};
const td = CP2300_TRAILER_DOORS;
/** The trailer (d behind its +X end). */
export const CP2300_TRAILER: SeriesLayout = {
  doors: td.flatMap(door),
  windows: [win(td[0]! - 3.25), win(td[0]! - 1.95), ...three(td[0]!), ...three(td[1]!), win(td[2]! + 1.95), win(td[2]! + 3.25)],
};

type Place = (d: number) => number;

/** An air-conditioning unit on the roof between d0 and d1: sides and ends sloping in, two grilles in each sloping end. */
function acUnit(m: MeshBuilder, X: Place, d0: number, d1: number, h: number, slope: number, cab = false): void {
  const [y0, y1] = [CP2300_CROWN - 0.09, CP2300_CROWN + h], [w0, w1] = [0.82, 0.68];
  const [x0, x1] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const ring = (a: number, b: number, w: number): Pt[] => [[a, w], [b, w], [b, -w], [a, -w]];
  m.scope("case", () => m.loft("ac", ring(x0, x1, w0), y0, ring(x0 + slope, x1 - slope, w1), y1));
  m.scope("lid", () => block(m, "ac", x0 + slope + 0.12, x1 - slope - 0.12, y1, y1 + 0.03, -w1 + 0.12, w1 - 0.12));
  m.scope("grilles", () => {
    for (const s of [1, -1]) {
      // a point on the sloping end: t from the foot (0) to the top (1)
      const base = s > 0 ? x1 : x0, l = Math.hypot(y1 - y0, slope);
      const n: Vec3 = [(s * (y1 - y0)) / l, slope / l, 0];
      const at = (z: number, t: number): Vec3 => [base - s * slope * t + n[0] * 0.006, y0 + (y1 - y0) * t + n[1] * 0.006, z];
      for (const z of [-1, 1]) {
        // two wide grilles; the unit over the cab has two small ones at its corners (photo-12-178)
        const [a, b] = cab ? [z * 0.42, z * 0.63] : [z * 0.08, z * 0.58];
        m.facets("acGrille", [at(a, 0.34), at(b, 0.34), at(b, 0.86), at(a, 0.34), at(b, 0.86), at(a, 0.86)], n);
      }
    }
  });
}

/** A louvred outlet over a window: a dark field with bright slats. */
function louvres(m: MeshBuilder, b: SliceBody, X: Place, d: number): void {
  const [d0, d1, y0, y1] = [d - 0.25, d + 0.25, 3.13, 3.36];
  const quad = (a: number, e: number, p: number, q: number): Pt[] => [[a, p], [e, p], [e, q], [a, p], [e, q], [a, q]];
  for (const s of [1, -1]) {
    sideDecal(m, b, X, s, "recess", quad(d0, d1, y0, y1), 0.004);
    sideDecal(m, b, X, s, "steel", [0, 1, 2, 3].flatMap((i) => quad(d0 + 0.02, d1 - 0.02, y0 + 0.03 + i * 0.052, y0 + 0.055 + i * 0.052)), 0.008);
  }
}

/**
 * The body's own side and roof ahead of its square end, up to the hood's leaning seam and the grey
 * sealing strip along it: strips between the section's paint edges, each ending on the seam.
 */
function besideHood(m: MeshBuilder, b: SliceBody, X: Place): void {
  const half = bodyHalf(b, 0);
  const cuts = [CP2300_PANEL[0], CP2300_PANEL[1], CP2300_RISE_TOP, 1.32].filter((y) => !half.some(([h]) => Math.abs(h - y) < 1e-6));
  const ys = [...half.map(([y]) => y), ...cuts].sort((p, q) => p - q);
  const paint = (y: number) => (y > CP2300_SHOULDER ? "roofG" : y > CP2300_PANEL[0] && y < CP2300_RISE_TOP ? "red" : CP2300_SIDE_BANDS.find(([, hi]) => hi > y)![2]);
  const seam = (y: number) => edgeAt(CP2300_SEAM, y);
  for (const s of [1, -1]) for (let i = 0; i + 1 < ys.length; i++) {
    const [ya, yb] = [ys[i]!, ys[i + 1]!], [za, zb] = [s * edgeAt(half, ya), s * edgeAt(half, yb)];
    const strip = (mat: string, a0: number, a1: number, b0: number, b1: number) => {
      const P = (d: number, y: number, z: number): Vec3 => [X(d - CP2300_JOIN), y, z];
      m.facets(mat, [P(a0, ya, za), P(a1, ya, za), P(b1, yb, zb), P(a0, ya, za), P(b1, yb, zb), P(b0, yb, zb)], [0, ya >= CP2300_SHOULDER - 1e-6 ? 1 : 0, s]);
    };
    const [fa, fb, k] = [seam(ya), seam(yb), ya >= 1.32 - 1e-6 ? 0.045 : 0];
    if (k > 0) strip("seal", fa, fa + k, fb, fb + k);
    strip(paint((ya + yb) / 2), fa + k, CP2300_JOIN, fb + k, CP2300_JOIN);
  }
}

/** The cab's sides: the door with its handrails on the right, a window on the left, a mirror housing on both. */
function cabSides(m: MeshBuilder, b: SliceBody, X: Place): void {
  const [d0, d1] = [CP2300_CREW[0] - CP2300_JOIN, CP2300_CREW[1] - CP2300_JOIN], [y0, y1, k] = [1.17, 3.2, 0.013];
  m.scope("cab door", () => {
    sidePanel(m, b, X, 1, "rubber", d0, d0 + k, y0, y1, 0.0095, 0.02);
    sidePanel(m, b, X, 1, "rubber", d1 - k, d1, y0, y1, 0.0095, 0.02);
    sidePanel(m, b, X, 1, "rubber", d0 + k, d1 - k, y1 - k, y1, 0.0095, 0.02);
    sidePanel(m, b, X, 1, "rubber", d0 + k, d1 - k, y0, y0 + k, 0.0095, 0.02);
    sidePanel(m, b, X, 1, "rubber", d0 + 0.09, d1 - 0.09, 2.38, 3.12, 0.0105, 0.03);
    sidePanel(m, b, X, 1, "glass", d0 + 0.12, d1 - 0.12, 2.41, 3.09, 0.014, 0.004);
    // the foot hole in the ribs
    sidePanel(m, b, X, 1, "recess", d0 + 0.1, d1 - 0.1, y0 + 0.05, y0 + 0.17, 0.0105, 0.02);
    for (const d of [d0 - 0.07, d1 + 0.07]) {
      const x = X(d), z = CP2300_W + 0.012;
      block(m, "rail", x - 0.011, x + 0.011, 1.3, 2.66, z + 0.004, z + 0.024);
      for (const y of [1.3, 2.63]) block(m, "rail", x - 0.012, x + 0.012, y, y + 0.028, z - 0.05, z + 0.004);
    }
  });
  m.scope("cab window", () => {
    const [a, e] = [CAB_WINDOW[0] - CP2300_JOIN, CAB_WINDOW[1] - CP2300_JOIN];
    sidePanel(m, b, X, -1, "rubber", a, e, 2.4, 3.24, 0.0095, 0.03);
    sidePanel(m, b, X, -1, "glass", a + 0.035, e - 0.035, 2.435, 3.205, 0.014, 0.004);
  });
  m.scope("mirrors", () => {
    for (const s of [1, -1]) {
      const [x0, x1] = [X(1.68 - CP2300_JOIN), X(1.5 - CP2300_JOIN)];
      block(m, "boxG", x0, x1, 2.32, 2.9, ...side(s, CP2300_W - 0.02, CP2300_W + 0.038));
      block(m, "rubber", x0 + 0.03, x1 - 0.06, 2.2, 2.32, ...side(s, CP2300_W - 0.02, CP2300_W + 0.02));
    }
  });
}

/** Everything on a car beside its body: roof, louvres, cab sides, door treads, underfloor. */
export function cp2300Fittings(m: MeshBuilder, b: SliceBody, X: Place, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const J = car.end ? CP2300_JOIN : 0;
  const doors = car.end ? md : td;
  const blk = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("roof equipment", () => {
    if (car.end) {
      // the cab's own unit right behind the hood, the big one just ahead of the second door (photo-urbano-rego)
      m.scope("cab air conditioning", () => acUnit(m, X, 1.84 - J, 3.75 - J, 0.3, 0.12, true));
      m.scope("air conditioning", () => acUnit(m, X, 8.1 - J, 11.4 - J, 0.48, 0.34));
      m.scope("aerial", () => cp2300Aerial(m, X(1.9 - J), -0.98));
      // the main switch's insulators behind the pantograph (photo-12-178)
      m.scope("switch gear", () => {
        for (const [d, z, r] of [[17.3, -0.25, 0.1], [17.3, 0.25, 0.1], [17.75, 0, 0.07]] as const) {
          const x = X(d - J);
          for (let i = 0; i < 3; i++) m.loft("insulatorB", ngon(6, r, 0, x, z), CP2300_CROWN - 0.04 + i * 0.12, ngon(6, r * 0.62, 0, x, z), CP2300_CROWN + 0.08 + i * 0.12);
        }
        blk("pantograph", 17.2 - J, 17.85 - J, CP2300_CROWN + 0.32, CP2300_CROWN + 0.35, -0.02, 0.02);
      });
    } else m.scope("air conditioning", () => acUnit(m, X, doors[1]! - 3.85, doors[1]! - 0.55, 0.48, 0.34));
  });
  m.scope("louvres", () => {
    const at = car.end ? [FIRST_WINDOW - J + 0.05, md[0]! + 4.55, md[1]! + 1.95, car.length - 0.75] : [0.75, td[0]! + 4.55, td[1]! + 1.95, car.length - 0.75];
    for (const d of at) louvres(m, b, X, d);
  });
  if (car.end) m.scope("side beside the hood", () => besideHood(m, b, X));
  if (car.end) cabSides(m, b, X);
  m.scope("window transoms", () => {
    // the hinged top lights' bar across every passenger window
    const y = 2.6;
    for (const s of [1, -1]) sideDecal(m, b, X, s, "rubber", (car.end ? CP2300_MOTOR : CP2300_TRAILER).windows.flatMap(([a, e]): Pt[] => [[a + 0.05, y], [e - 0.05, y], [e - 0.05, y + 0.035], [a + 0.05, y], [e - 0.05, y + 0.035], [a + 0.05, y + 0.035]]), 0.0145);
  });
  m.scope("door treads", () => {
    for (const s of [1, -1]) for (const d of doors) blk("tread", d - 0.68, d + 0.68, 0.955, 1.0, ...side(s, 1.3, 1.545));
  });
  m.scope("underfloor", () => {
    const [t0, t1] = [car.trucks[0]! + 2.05, car.trucks[1]! - 2.05], y1 = 0.885;
    // the centre sill, then the cases hung under it to near the rail (photo-2309, photo-urbano-rego)
    blk("under", t0, t1, 0.66, 0.9, -0.75, 0.75);
    const bays = car.end ? [[0, 0.33, 0.34, "under"], [0.36, 0.43, 0.5, "boxG"], [0.46, 0.63, 0.4, "under"], [0.66, 0.79, 0.36, "boxG"], [0.83, 0.96, 0.46, "under"]] as const
      : [[0.02, 0.12, 0.5, "boxG"], [0.16, 0.36, 0.42, "under"], [0.41, 0.52, 0.36, "boxG"], [0.57, 0.8, 0.44, "under"], [0.85, 0.97, 0.52, "boxG"]] as const;
    for (const [a, e, y0, mat] of bays) {
      const [d0, d1] = [t0 + (t1 - t0) * a, t0 + (t1 - t0) * e];
      blk(mat, d0, d1, y0, y1, -1.36, 1.36);
      // the lids' joints down the case
      const n = Math.max(1, Math.round((d1 - d0) / 0.95));
      for (const s of [1, -1]) for (let i = 1; i < n; i++) { const d = d0 + ((d1 - d0) * i) / n; blk("recess", d - 0.012, d + 0.012, y0 + 0.05, y1 - 0.03, ...side(s, 1.35, 1.37)); }
    }
    // a compressed-air reservoir across the gap
    const x = X(t0 + (t1 - t0) * 0.395);
    m.sweep("couplerG", "z", ngon(8, 0.13, Math.PI / 8, x, 0.42), -1.2, ngon(8, 0.13, Math.PI / 8, x, 0.42), 1.2);
  });
}

/** The AEG motor bogie at xc: the kit's frame and wheels made deep - boxed side beams, horn guides over the axle boxes, dampers and the bolster beam. */
export function cp2300Bogie(m: MeshBuilder, xc: number): void {
  bogieGeometry(m, xc, {
    axles: [-BOGIE_HALF, BOGIE_HALF], wheelR: 0.46, frameHalf: BOGIE_HALF + 0.55, frameTop: 0.83, frameBottom: 0.5, frameZ: [0.9, 1.06], primary: "coil", secondary: [-0.3, 0.3], secondaryZ: 1.16, bolster: 0.9,
  });
  m.scope("side beams", () => {
    for (const s of [1, -1]) {
      block(m, "bogie", xc - 0.62, xc + 0.62, 0.4, 0.66, ...side(s, 0.86, 1.14));
      // the damper and the brake rigging hung on the frame
      block(m, "spring", xc - 0.95, xc - 0.88, 0.42, 0.86, ...side(s, 1.1, 1.17));
      block(m, "spring", xc + 0.88, xc + 0.95, 0.42, 0.86, ...side(s, 1.1, 1.17));
      for (const dx of [-BOGIE_HALF, BOGIE_HALF]) block(m, "bogie", xc + dx - 0.13, xc + dx + 0.13, 0.56, 0.79, ...side(s, 1.05, 1.13));
    }
    block(m, "bogie", xc - 0.24, xc + 0.24, 0.5, 0.86, -0.9, 0.9);
  });
}
