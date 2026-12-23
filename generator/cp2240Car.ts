// The sides, roof and running gear of the CP 2240's cars (cp2240.ts; its cab is cp2240Face.ts).
// See docs/models/cp-2240.md.
//
// The layout is a projective fit of two views at once, photo-portuguese-railways-2243 and
// photo-regional-3702 (unit 2274): 56 door, window and joint edges along both sides, the unit symmetric
// about its middle, the joints at the published lengths (71.07 m over the couplers, 22.89 m the
// intermediate car); the edges fall within 3 px in most places. End car: doors 9.1 m and 16.4 m behind
// the coupling plane, one window strip ahead of, between and behind them. Middle car: one door in its
// middle, a strip either side. Heights on photo 2243, by the moulding's foot (1.34 m) and the bumper's
// (0.76 m): windows 2.05 - 2.85 m, doors 1.08 - 3.04 m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { SeriesLayout } from "./shinkansen.ts";
import type { Pt } from "./sliceLoft.ts";
import { sideDecal, sidePanel, type SliceBody } from "./sliceBody.ts";
import { block, side } from "./vehicleParts.ts";
import { CP2240_CROWN, CP2240_JOIN, CP2240_REACH, cp2240Emblem } from "./cp2240Face.ts";

export const CP2240_END_LENGTH = 24.09;
export const CP2240_MID_LENGTH = 22.89;
/** Half width (3.04 m: the published 3,204 mm over all is beyond the 3.1 m gauge the doors and steps must stay in). */
export const CP2240_W = 1.52;
/** The coupling gap at each inner end. */
const GAP = 0.25;
/** Where the end car's body begins, behind the coupling plane. */
const START = CP2240_JOIN + CP2240_REACH;
export const CP2240_END_BODY = CP2240_END_LENGTH - START - GAP;
export const CP2240_MID_BODY = CP2240_MID_LENGTH - 2 * GAP;
const E = (d: number) => d - START, M = (d: number) => d - GAP;

export const CP2240_WINDOWS: readonly [number, number] = [2.05, 2.85];
export const CP2240_DOOR = { w: 1.2, y: [1.08, 3.04], glass: [2.02, 2.8] } as const;
/** The body's lower edge between the bogies and the belly the ribs start at. */
export const CP2240_BELLY = 1.1;
/** Door centres behind each car's front coupling plane. */
export const CP2240_END_DOORS = [9.1, 16.4] as const;
export const CP2240_MID_DOOR = CP2240_MID_LENGTH / 2;
/** Bogie centres behind the body's front end: 16.6 m apart on the end car, 16.0 m on the middle car. */
export const CP2240_END_BOGIES: readonly [number, number] = [E(3.75), E(20.35)];
export const CP2240_MID_BOGIES: readonly [number, number] = [M(CP2240_MID_LENGTH / 2 - 8), M(CP2240_MID_LENGTH / 2 + 8)];

const leaf = (d: number, slide: number): readonly [number, number, number] => [d - CP2240_DOOR.w / 2, d + CP2240_DOOR.w / 2, slide];
export const CP2240_END: SeriesLayout = {
  doors: [leaf(E(CP2240_END_DOORS[0]), 1), leaf(E(CP2240_END_DOORS[1]), -1)],
  windows: [[E(1.58), E(7.78)], [E(10.2), E(15.1)], [E(17.55), E(23.62)]],
};
export const CP2240_MIDDLE: SeriesLayout = {
  doors: [leaf(M(CP2240_MID_DOOR), 1)],
  windows: [[M(0.6), M(10.36)], [M(CP2240_MID_LENGTH - 10.36), M(CP2240_MID_LENGTH - 0.6)]],
};

/** The stainless side's ribs: a light band and its shade, pitch p, from y0 up to y1. */
const ribs = (y0: number, y1: number, n: number): Array<readonly [number, number, string]> =>
  Array.from({ length: n }, (_, i) => { const p = (y1 - y0) / n, a = y0 + i * p; return [[a, a + p * 0.62, "steel"], [a + p * 0.62, a + p, "steelD"]] as Array<readonly [number, number, string]>; }).flat();
/** Ribs low on the side, a plain rail with the moulding's foot, ribs up to the window rail, plain steel over it. */
export const CP2240_SIDE_BANDS: ReadonlyArray<readonly [number, number, string]> = [[0, 1.3, "steel"], [1.3, 1.36, "rail"], ...ribs(1.36, 1.96, 6), [1.96, 9, "steel"]];

type Place = (d: number) => number;
type Box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => void;

/** The cab's own small air conditioner: a grey box with every face leaning in, louvres on its flanks. */
function cabUnit(m: MeshBuilder, X: Place, d0: number, d1: number): void {
  const ring = (a: number, b: number, w: number): Pt[] => { const [p, q] = [Math.min(X(a), X(b)), Math.max(X(a), X(b))]; return [[p, w], [q, w], [q, -w], [p, -w]]; };
  const [y0, y1] = [CP2240_CROWN - 0.09, CP2240_CROWN + 0.22];
  m.scope("case", () => m.loft("ac", ring(d0, d1, 0.5), y0, ring(d0 + 0.18, d1 - 0.18, 0.36), y1));
  m.scope("fan", () => m.prism("boxG", ngon(8, 0.2, 0, X((d0 + d1) / 2 + 0.3), 0), y1 - 0.01, y1 + 0.05));
}

/**
 * The saloon's air conditioner between d0 and d1: a painted wedge rising out of the roof at its front
 * (the livery's `acFront`), the grey machine with its louvred flanks, a painted lip at its rear.
 */
function saloonUnit(m: MeshBuilder, X: Place, d0: number, d1: number): void {
  const [y0, h] = [CP2240_CROWN - 0.12, CP2240_CROWN + 0.42], [w0, w1] = [1.08, 0.84];
  const t = [d0, d0 + 1.5, d0 + 2.7, d1 - 1.0, d1], dir = Math.sign(X(0) - X(1));
  const foot = (d: number, s: number): Vec3 => [X(d), y0, s * w0], top = (d: number, s: number): Vec3 => [X(d), h, s * w1];
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("wedge", () => {
    quad("acFront", foot(t[0]!, -1), foot(t[0]!, 1), top(t[1]!, 1), top(t[1]!, -1), [dir * 0.4, 1, 0]);
    for (const s of [1, -1]) {
      m.facets("acFront", [foot(t[0]!, s), foot(t[2]!, s), top(t[1]!, s)], [0, 0.3, s]);
      m.facets("acFront", [foot(t[2]!, s), top(t[2]!, s), top(t[1]!, s)], [0, 0.3, s]);
    }
  });
  m.scope("machine", () => {
    quad("ac", top(t[1]!, -1), top(t[1]!, 1), top(t[3]!, 1), top(t[3]!, -1), [0, 1, 0]);
    quad("acFront", top(t[3]!, -1), top(t[3]!, 1), foot(t[4]!, 1), foot(t[4]!, -1), [-dir * 0.5, 1, 0]);
    for (const s of [1, -1]) {
      quad("ac", foot(t[2]!, s), foot(t[3]!, s), top(t[3]!, s), top(t[2]!, s), [0, 0.3, s]);
      m.facets("ac", [foot(t[3]!, s), foot(t[4]!, s), top(t[3]!, s)], [0, 0.3, s]);
    }
  });
  m.scope("louvres", () => {
    // four dark grilles high on each flank
    const l = Math.hypot(h - y0, w0 - w1), at = (d: number, k: number, s: number): Vec3 => [X(d), y0 + (h - y0) * k + ((w0 - w1) / l) * 0.006, s * (w0 - (w0 - w1) * k + ((h - y0) / l) * 0.006)];
    const [a, e] = [t[2]! + 0.25, t[3]! - 0.1], w = (e - a) / 4;
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) quad("acGrille", at(a + i * w, 0.45, s), at(a + (i + 1) * w - 0.12, 0.45, s), at(a + (i + 1) * w - 0.12, 0.88, s), at(a + i * w, 0.88, s), [0, 0.3, s]);
  });
}

/** The corner columns' tongues running back over the cab's shoulders onto the ribbed roof (photo 2243, photo-train-type-2240). */
function shoulders(m: MeshBuilder, b: SliceBody, X: Place): void {
  // the section's outline from the cantrail over the roof's edge, standing a little off it
  const at = (d: number, q: Pt): Vec3 => [X(d), q[1], q[0]];
  const S = b.S(1), C = b.C(1), z0 = b.w(1) * b.lean, p = b.arcPower ?? 2;
  const roof = (z: number, off: number): Pt => { const k = z / z0; return [z + off * 0.7, S + (C - S) * Math.pow(Math.max(0, 1 - Math.pow(k, p)), 1 / p) + off]; };
  const line: Pt[] = [[z0 + 0.022, 3.12], [z0 + 0.026, S], roof(z0 * 0.985, 0.022), roof(z0 * 0.95, 0.024), roof(z0 * 0.9, 0.024), roof(z0 * 0.84, 0.022)];
  // the tongue's rear edge by point: longest at the cantrail, its corner cut
  const rear = [0.86, 0.96, 0.96, 0.88, 0.7, 0.42];
  // ahead of the join the tongue runs out flush into the face's own corner
  const flush: Pt[] = line.map(([z, y], i): Pt => (i < 2 ? [z - 0.028, y] : [z - 0.02, y - 0.026]));
  for (const s of [1, -1]) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [f, g] = [flush[i]!, flush[i + 1]!].map((v): Pt => [s * v[0], v[1]]) as [Pt, Pt], [o, w] = [line[i]!, line[i + 1]!].map((v): Pt => [s * v[0], v[1]]) as [Pt, Pt];
      m.facets("shell", [at(-0.12, f), at(0, o), at(0, w), at(-0.12, f), at(0, w), at(-0.12, g)], [0, Math.abs(w[0] - o[0]), s * Math.abs(w[1] - o[1])]);
    }
    for (let i = 0; i + 1 < line.length; i++) {
      const [q, r] = [line[i]!, line[i + 1]!].map((v): Pt => [s * v[0], v[1]]) as [Pt, Pt];
      const n: Vec3 = [0, Math.abs(r[0] - q[0]), s * Math.abs(r[1] - q[1])];
      m.facets("shell", [at(0, q), at(rear[i]!, q), at(rear[i + 1]!, r), at(0, q), at(rear[i + 1]!, r), at(0, r)], n);
      // its edge down to the body
      const inn = (v: Pt): Pt => [v[0] - s * 0.03, v[1] - 0.035];
      const back: Vec3 = [X(1) - X(0), 0, 0];
      m.facets("shellD", [at(rear[i]!, q), at(rear[i + 1]!, r), at(rear[i + 1]!, inn(r)), at(rear[i]!, q), at(rear[i + 1]!, inn(r)), at(rear[i]!, inn(q))], back);
    }
    const q: Pt = [s * line[0]![0], line[0]![1]];
    m.facets("shellD", [at(0, q), at(rear[0]!, q), at(rear[0]!, [q[0] - s * 0.05, q[1]]), at(0, q), at(rear[0]!, [q[0] - s * 0.05, q[1]]), at(0, [q[0] - s * 0.05, q[1]])], [0, -1, 0]);
  }
}

/** Everything on a car beside its body: roof, side details, door steps, underfloor. */
export function cp2240Fittings(m: MeshBuilder, b: SliceBody, X: Place, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  const C = CP2240_CROWN, layout = car.end ? CP2240_END : CP2240_MIDDLE, L = car.length;
  const blk: Box = (mat, d0, d1, y0, y1, z0, z1) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const sides = (f: (s: number) => void) => { for (const s of [1, -1]) f(s); };
  m.scope("roof equipment", () => {
    // the walkway's rails along the flat of the roof, broken by the machines
    const rails: Pt[] = car.end ? [[E(4.3), E(7.6)], [E(14.2), L - 0.5]] : [[M(12.2), M(17.2)]];
    m.scope("walkway", () => { for (const [a, e] of rails) { sides((s) => blk("rail", a, e, C - 0.08, C + 0.035, s * 0.66 - 0.03, s * 0.66 + 0.03)); blk("deck", a, e, C - 0.05, C + 0.012, -0.63, 0.63); } });
    if (car.end) {
      m.scope("cab air conditioning", () => cabUnit(m, X, E(2.3), E(4.0)));
      m.scope("saloon air conditioning", () => saloonUnit(m, X, E(7.7), E(14.1)));
      m.scope("aerial", () => { const x = X(E(1.95)), z = -Math.sign(X(0) - X(1)) * 0.98; m.prism("boxG", ngon(6, 0.028, 0, x, z), C - 0.2, C + 0.42); });
    } else {
      m.scope("saloon air conditioning", () => saloonUnit(m, X, M(5.6), M(12.0)));
      m.scope("brake resistor", () => { blk("boxG", M(17.4), M(19.6), C - 0.06, C + 0.2, -0.62, 0.62); for (let i = 0; i < 6; i++) blk("recess", M(17.55) + i * 0.34, M(17.75) + i * 0.34, C + 0.19, C + 0.206, -0.55, 0.55); });
      m.scope("switch gear", () => {
        for (const [d, z, r] of [[4.55, -0.5, 0.09], [4.55, 0.1, 0.09], [4.95, -0.2, 0.07], [0.95, 0.45, 0.08]] as const) {
          const x = X(M(d));
          for (let i = 0; i < 3; i++) m.loft("insulatorB", ngon(6, r, 0, x, z), C - 0.04 + i * 0.11, ngon(6, r * 0.62, 0, x, z), C + 0.07 + i * 0.11);
        }
        m.rod("pantograph", [X(M(4.55)), C + 0.3, -0.5], [X(M(4.55)), C + 0.3, 0.1], 0.02, 6);
      });
    }
  });
  if (car.end) m.scope("cab shoulders", () => shoulders(m, b, X));
  m.scope("window bars", () => {
    // the pillars behind each strip of glass, about 1.5 m apart; the cab's own window ends at the first
    const [y0, y1] = [CP2240_WINDOWS[0] + 0.04, CP2240_WINDOWS[1] - 0.04];
    layout.windows.forEach(([a, e], i) => {
      const cab = car.end && i === 0, from = cab ? E(2.75) : a, n = Math.round((e - from) / 1.5);
      for (let k = cab ? 0 : 1; k < n; k++) { const d = from + ((e - from) * k) / n, w = cab && k === 0 ? 0.045 : 0.018; sides((s) => sidePanel(m, b, X, s, "rubber", d - w, d + w, y0, y1, 0.0155, 0.004)); }
    });
  });
  m.scope("window rails", () => sides((s) => { for (const [a, e] of layout.windows) sidePanel(m, b, X, s, "rail", a, e, CP2240_WINDOWS[0] - 0.05, CP2240_WINDOWS[0] - 0.015, 0.012, 0.02); }));
  m.scope("door frames", () => {
    // the bright posts either side of each door, the hood over it and the green button plate beside it
    for (const [a, e] of layout.doors) sides((s) => {
      for (const [p, q] of [[a - 0.09, a - 0.02], [e + 0.02, e + 0.09]] as const) sidePanel(m, b, X, s, "rail", p, q, CP2240_BELLY, 3.1, 0.016, 0.02);
      sidePanel(m, b, X, s, "rail", a - 0.02, e + 0.02, CP2240_DOOR.y[1] + 0.01, 3.1, 0.016, 0.02);
      sidePanel(m, b, X, s, "sign", a - 0.24, a - 0.13, 2.15, 2.72, 0.008, 0.004);
      blk("stepG", a - 0.04, e + 0.04, 0.8, 1.05, ...side(s, 1.2, 1.5));
      blk("stepEdge", a, e, 0.86, 0.93, ...side(s, 1.45, 1.545));
    });
  });
  m.scope("side display", () => {
    // the destination window under the gutter ahead of the second door (the middle car's beside its door)
    const d = car.end ? E(12.6) : M(9.2);
    sides((s) => { sidePanel(m, b, X, s, "screenRim", d - 0.5, d + 0.5, 2.9, 3.1, 0.012, 0.02); });
  });
  if (car.end) {
    m.scope("mirrors", () => sides((s) => { blk("boxG", E(1.62), E(1.86), 2.32, 2.76, ...side(s, 1.46, 1.545)); }));
    m.scope("side emblem", () => {
      const ink = m.materials()["blue"] !== undefined, dir = Math.sign(X(0) - X(1));
      // CP's red emblem low on the first door of the red and blue units
      if (ink) sides((s) => sideDecal(m, b, X, s, "shell", cp2240Emblem(0.24).flatMap((q) => q.slice(1, -1).flatMap((p, i) => [q[0]!, p, q[i + 2]!])).map(([u, v]): Pt => [E(CP2240_END_DOORS[0]) - dir * s * u, 1.72 + v]), 0.024));
    });
  }
  m.scope("underfloor", () => {
    const [t0, t1] = [car.trucks[0]! + 2.1, car.trucks[1]! - 2.1], top = 0.86;
    blk("under", t0, t1, 0.62, top + 0.02, -0.75, 0.75);
    const bays = car.end ? [[0.03, 0.2, 0.42, "boxG"], [0.25, 0.42, 0.5, "under"], [0.52, 0.72, 0.36, "boxG"], [0.8, 0.95, 0.46, "under"]] as const
      : [[0.01, 0.3, 0.3, "boxG"], [0.33, 0.44, 0.42, "under"], [0.56, 0.68, 0.38, "under"], [0.71, 0.99, 0.3, "boxG"]] as const;
    for (const [p, q, y0, mat] of bays) {
      const [d0, d1] = [t0 + (t1 - t0) * p, t0 + (t1 - t0) * q], n = Math.max(1, Math.round((d1 - d0) / 0.9));
      blk(mat, d0, d1, y0, top, -1.3, 1.3);
      sides((s) => { for (let i = 1; i < n; i++) { const d = d0 + ((d1 - d0) * i) / n; blk("recess", d - 0.012, d + 0.012, y0 + 0.05, top - 0.03, ...side(s, 1.29, 1.31)); } });
    }
  });
}
