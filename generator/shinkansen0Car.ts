// The Shinkansen 0 series' cars behind the nose (shinkansen0Nose.ts): each car kind's doors and
// windows, the roof's cowl with its louvres, the pantograph's shield, the skirts, the car ends and
// the DT200 bogies. Body d runs back from the body's front end (an end car's from its nose tip).
//
// Measured (assets/shinkansen-0/SOURCES.md; pitch 0.94 m a seat row, the Green car's 1.16 m):
//   21-1, 22-1, 21-120: doors 5.28-6.06 and 21.02-21.76, a narrow window 6.81-7.44, seven of 1.48 m
//     every 1.88 m from 7.70, a blank wall behind; pane y 2.19-2.78, door y 1.35-3.15
//   35-1: one door 3.24-3.94, four windows from 4.40, a narrow one 13.42-13.98, the buffet's four
//     from 14.82, a service hatch 22.78-23.42; 37-2523 the later buffet car with small windows
//   16-1: a door at each end, the clover and GREEN CAR beside it, a pane to two rows
//   22-7951 and R61: fourteen small panes, one a row; 922-26: one door, three panes and fourteen
//   roof: blue edge y 3.38-3.51, the cowl's louvres y 3.65-3.82 in groups of three to seven

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring, Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { sideDecal, sideLettering, type SliceBody } from "./sliceBody.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { arcPoint, BODY, JOIN, SKIRT, type At } from "./shinkansen0Nose.ts";

export type CarKind = "endCar" | "motorCar" | "pantographCar" | "greenCar" | "buffetCar";
/** Which of the series' builds a livery shows: a pane to two seat rows (1964), one a row (from 1976), the test train. */
export type Build = "large" | "small" | "test";

export interface CarLayout {
  /** The panes and the doors' frames, [d0, d1]. */
  windows: Pt[];
  doors: Pt[];
  /** A service hatch or door without a window, [d0, d1]. */
  hatches?: Pt[];
  /** The Green car's clovers. */
  clover?: number[];
}

/** The panes' sill and head by build. */
export const PANE_Y: Record<Build, Pt> = { large: [2.19, 2.78], small: [2.25, 2.83], test: [2.2, 2.8] };
export const DOOR_Y: Pt = [1.35, 3.14];

const run = (first: number, n: number, pitch: number, width: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [first + i * pitch, first + i * pitch + width]);
const LEN = 24.5;
const ENDS: Pt[] = [[0.4, 1.14], [LEN - 1.14, LEN - 0.4]];

export function carLayout(car: CarKind, build: Build): CarLayout {
  if (car === "endCar") {
    if (build === "large") return { windows: [[6.81, 7.44], ...run(7.7, 7, 1.88, 1.48)], doors: [[5.28, 6.06], [21.02, 21.76]] };
    if (build === "small") return { windows: run(6.98, 14, 0.98, 0.56), doors: [[5.28, 6.06], [21.02, 21.76]] };
    return { windows: [...run(5.74, 3, 0.96, 0.62), ...run(9.5, 14, 0.943, 0.62)], doors: [] };
  }
  if (car === "buffetCar") {
    if (build === "large") return { windows: [...run(4.4, 4, 1.88, 1.46), [13.42, 13.98], ...run(14.82, 4, 1.88, 1.46)], doors: [[3.22, 3.96]], hatches: [[22.74, 23.44]] };
    return { windows: [...run(4.64, 5, 1.07, 0.77), ...run(11.1, 8, 0.97, 0.7), [21.1, 21.72]], doors: [[0.4, 1.14], [19.1, 19.84]], hatches: [[2.68, 4.22]] };
  }
  if (car === "greenCar") {
    if (build === "large") return { windows: [...run(2.62, 8, 2.32, 1.9), [21.24, 21.8]], doors: ENDS, clover: [1.52, LEN - 1.52] };
    return { windows: run(2.62, 17, 1.16, 0.7), doors: ENDS, clover: [1.52, LEN - 1.52] };
  }
  if (build === "test") return { windows: [...run(4.36, 2, 0.98, 0.56), ...run(7.7, 2, 1.04, 0.56), ...run(11.58, 2, 1.04, 0.56), ...run(17.0, 2, 1.1, 0.56), ...run(20.6, 2, 1.1, 0.56)], doors: [[3.14, 3.86], [14.24, 14.96]] };
  if (build === "small") return car === "motorCar" ? { windows: run(2.7, 20, 0.98, 0.56), doors: ENDS } : { windows: [[1.72, 2.16], ...run(2.68, 20, 0.98, 0.56)], doors: ENDS };
  if (car === "motorCar") return { windows: run(LEN / 2 - 9.2, 10, 1.88, 1.48), doors: ENDS };
  return { windows: [[2.4, 2.93], ...run(3.2, 10, 1.88, 1.48), [21.9, 22.43]], doors: ENDS };
}

// --- the sides ---------------------------------------------------------------------------------------

/** The straight car's section as a slice body of length L (sliceBody.ts), its paint edges on the side at `edges`. */
export function carBody(L: number, edges: readonly number[]): SliceBody {
  return {
    length: L, B: () => BODY.A - 0.02, wl: () => BODY.W * BODY.wa - 0.02, A: () => BODY.A, wa: () => BODY.W * BODY.wa,
    Y: () => BODY.Y, w: () => BODY.W, S: () => BODY.S, C: () => BODY.C, edges: () => [...edges],
    lean: BODY.lean, arc: BODY.arc, arcPower: BODY.power, stations: [0, L],
  };
}

/** A pane with rounded corners, its metal frame round it, laid on the side. */
export function sideWindow(m: MeshBuilder, p: SliceBody, X: At, s: number, [d0, d1]: Pt, [y0, y1]: Pt, frame = "frame"): void {
  const outline = (g: number, r: number): Pt[] => {
    const out: Pt[] = [];
    const corner = (cd: number, cy: number, a0: number): void => { for (const a of [0, 45, 90]) out.push([cd + r * Math.cos(((a0 + a) * Math.PI) / 180), cy + r * Math.sin(((a0 + a) * Math.PI) / 180)]); };
    corner(d1 - g - r, y1 - g - r, 0); corner(d0 + g + r, y1 - g - r, 90); corner(d0 + g + r, y0 + g + r, 180); corner(d1 - g - r, y0 + g + r, 270);
    return out;
  };
  const [o, i, gl] = [outline(-0.03, 0.12), outline(0.005, 0.09), outline(-0.004, 0.1)];
  m.scope("frame", () => sideDecal(m, p, X, s, frame, o.flatMap((a, k): Pt[] => { const n = (k + 1) % o.length; return [a, o[n]!, i[n]!, a, i[n]!, i[k]!]; }), 0.013));
  m.scope("glass", () => { const c: Pt = [(d0 + d1) / 2, (y0 + y1) / 2]; sideDecal(m, p, X, s, "glass", gl.flatMap((a, k): Pt[] => [c, a, gl[(k + 1) % gl.length]!]), 0.008); });
}

/** The Green car's mark: the four-leaf clover, veined, its lettering under it. */
export function clover(m: MeshBuilder, p: SliceBody, X: At, s: number, d: number): void {
  const y = 2.6, tris: Pt[] = [];
  for (let q = 0; q < 4; q++) {
    // a heart-shaped leaf on each diagonal: its tip in the middle
    const a0 = Math.PI / 4 + (q * Math.PI) / 2;
    const ring: Pt[] = [-0.72, -0.62, -0.36, -0.14, 0, 0.14, 0.36, 0.62, 0.72].map((da, i): Pt => { const r = [0.1, 0.17, 0.2, 0.19, 0.165, 0.19, 0.2, 0.17, 0.1][i]!; return [d + r * Math.cos(a0 + da), y + r * Math.sin(a0 + da)]; });
    for (let i = 0; i + 1 < ring.length; i++) tris.push([d, y], ring[i]!, ring[i + 1]!);
  }
  sideDecal(m, p, X, s, "green", tris, 0.008);
  const vein: Pt[] = [];
  for (let q = 0; q < 4; q++) {
    const a = Math.PI / 4 + (q * Math.PI) / 2, [c, t] = [Math.cos(a), Math.sin(a)], w = 0.005;
    vein.push([d - t * w, y + c * w], [d + t * w, y - c * w], [d + c * 0.13, y + t * 0.13]);
  }
  sideDecal(m, p, X, s, "lettering2", vein, 0.011);
  sideLettering(m, p, X, s, "GREEN CAR", d, 2.24, 0.062, "lettering2", 0.008);
}

/** A service door or hatch drawn shut: its joint and a handle. */
export function hatch(m: MeshBuilder, p: SliceBody, X: At, s: number, [d0, d1]: Pt, y0 = DOOR_Y[0], y1 = DOOR_Y[1]): void {
  const g = 0.018;
  for (const [a, b, c, e] of [[d0, d0 + g, y0, y1], [d1 - g, d1, y0, y1], [d0 + g, d1 - g, y0, y0 + g], [d0 + g, d1 - g, y1 - g, y1]] as Array<[number, number, number, number]>)
    sideDecal(m, p, X, s, "seam", [[a, c], [b, c], [b, e], [a, c], [b, e], [a, e]], 0.006);
}

/** Small things on a car's side: the sign windows over the band, the filler flaps low down. */
export function sideMarks(m: MeshBuilder, p: SliceBody, X: At, s: number, lay: CarLayout): void {
  const quad = (mat: string, a: number, b: number, c: number, e: number, proud: number): void => sideDecal(m, p, X, s, mat, [[a, c], [b, c], [b, e], [a, c], [b, e], [a, e]], proud);
  for (const [a, b] of lay.doors) {
    const t = (a + b) / 2 < p.length / 2 ? b + 0.32 : a - 0.54;
    quad("frame", t, t + 0.22, 3.02, 3.13, 0.007);
    quad("glass", t + 0.02, t + 0.2, 3.035, 3.115, 0.01);
    quad("rubber", t - 0.14, t - 0.08, 3.0, 3.13, 0.007);
  }
}

// --- the roof ----------------------------------------------------------------------------------------

/** A patch on the roof's arc over d0..d1 (shifted by `slant` a point) and arc points u0..u1. */
function arcPatch(m: MeshBuilder, X: At, s: number, mat: string, d0: number, d1: number, u0: number, u1: number, proud: number, slant = 0): void {
  const at = (d: number, u: number): Vec3 => {
    const i = Math.min(BODY.arc - 1, Math.floor(u + 1e-9)), f = u - i, a = arcPoint(i), b = arcPoint(i + 1);
    // the normal at a fold is the mean of its facets', so patches on both meet
    const face = (j: number): Pt => { const [p, q] = [arcPoint(j), arcPoint(j + 1)], l = Math.hypot(q[1] - p[1], p[0] - q[0]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; };
    const n = f < 1e-6 && i > 0 ? [(face(i - 1)[0] + face(i)[0]) / 2, (face(i - 1)[1] + face(i)[1]) / 2] : face(i);
    return [X(d + slant * (u - u0)), a[1] + (b[1] - a[1]) * f + n[1]! * proud, s * (a[0] + (b[0] - a[0]) * f + n[0]! * proud)];
  };
  const cuts = [u0];
  for (let i = Math.floor(u0) + 1; i < u1 - 1e-6; i++) cuts.push(i);
  cuts.push(u1);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!];
    m.facets(mat, [at(d0, a), at(d1, a), at(d1, b), at(d0, a), at(d1, b), at(d0, b)], [0, 1, s * 0.6]);
  }
}

/** The cowl's louvre groups: [first opening, how many]; the openings stand 0.5 m apart. */
const LOUVRES: Record<"end" | "middle", ReadonlyArray<readonly [number, number]>> = {
  end: [[5.3, 4], [8.05, 3], [9.95, 3], [11.85, 3], [13.8, 7], [17.5, 3], [19.45, 3], [21.4, 6]],
  middle: [[2.0, 3], [3.9, 3], [5.8, 3], [7.75, 3], [9.7, 7], [13.45, 3], [15.35, 3], [17.25, 3], [19.2, 3], [21.15, 5]],
};

export function roofCowl(m: MeshBuilder, X: At, end: boolean, L: number): void {
  const from = end ? JOIN : 0;
  m.scope("cowl", () => {
    for (const s of [1, -1]) {
      // its lower edge stands proud of the painted roof
      arcPatch(m, X, s, "slot", from, L, 2.0, 2.09, 0.006);
      for (const [d0, n] of LOUVRES[end ? "end" : "middle"]) {
        arcPatch(m, X, s, "slot", d0 - 0.2, d0 - 0.185, 2.12, BODY.arc, 0.005);
        for (let i = 0; i < n; i++) {
          const d = d0 + i * 0.5;
          arcPatch(m, X, s, "slot", d, d + 0.4, 3.05, 4.95, 0.006, 0.05);
          for (const u of [3.5, 4.4]) arcPatch(m, X, s, "roof", d + 0.05 * (u - 3.05), d + 0.4 + 0.05 * (u - 3.05), u, u + 0.16, 0.013);
        }
      }
    }
  });
}

/** Where the pantograph stands, d back from its car's front end. */
export const PANTOGRAPH_D = 2.95;

/** The pantograph's surroundings: ribbed insulators, the cable's hood and the tall wind shield at the car's end, louvred on its flanks. */
export function pantographShield(m: MeshBuilder, X: At): void {
  const top = 4.62;
  m.scope("shield", () => {
    const sec = (d: number, hw: number, y: number): Vec3[] => [[X(d), y, hw], [X(d), y, -hw]];
    const base: Vec3[] = [...sec(0.12, 1.14, 3.6), ...sec(1.62, 1.14, 3.6)], head: Vec3[] = [...sec(0.34, 0.86, top), ...sec(1.12, 0.86, top)];
    const e = Math.sign(X(0) - X(1));
    const q = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
    q("shield", base[0]!, base[1]!, head[1]!, head[0]!, [e, 0.2, 0]);
    q("shield", base[2]!, base[3]!, head[3]!, head[2]!, [-e, 0.3, 0]);
    q("shield", head[0]!, head[1]!, head[3]!, head[2]!, [0, 1, 0]);
    q("shield", base[0]!, base[2]!, head[2]!, head[0]!, [0, 0.2, 1]);
    q("shield", base[1]!, base[3]!, head[3]!, head[1]!, [0, 0.2, -1]);
    // four louvred openings on each flank
    const at = (d: number, y: number, s: number, o: number): Vec3 => { const t = (y - 3.6) / (top - 3.6); return [X(d), y + 0.27 * o, s * (1.14 - 0.28 * t + o)]; };
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      const d = 0.42 + i * 0.22;
      q("slot", at(d, 3.95, s, 0.006), at(d + 0.17, 3.95, s, 0.006), at(d + 0.16, 4.3, s, 0.006), at(d + 0.01, 4.3, s, 0.006), [0, 0.2, s]);
      for (const y of [4.03, 4.12, 4.21]) q("shield", at(d, y, s, 0.012), at(d + 0.17, y, s, 0.012), at(d + 0.17, y + 0.03, s, 0.012), at(d, y + 0.03, s, 0.012), [0, 0.2, s]);
    }
  });
  m.scope("cable head", () => {
    m.rod("insulatorDark", [X(1.85), 3.9, 0], [X(1.85), 4.4, 0], 0.06, 8);
    for (let i = 0; i < 5; i++) m.rod("insulatorDark", [X(1.85), 3.98 + i * 0.08, 0], [X(1.85), 4.01 + i * 0.08, 0], 0.12, 10);
    m.rod("pantograph", [X(1.85), 4.36, 0], [X(2.35), 4.34, 0], 0.025, 6);
  });
  m.scope("bus duct", () => {
    // the long black cable box beside the crown
    const [a, b] = [Math.min(X(2.1), X(4.6)), Math.max(X(2.1), X(4.6))];
    block(m, "slot", a, b, 3.9, 4.06, -0.16, 0.16);
  });
}

// --- under the floor ---------------------------------------------------------------------------------

/** The skirts from d0 to the body's end: hung to 0.62 m over the bogies, deeper between them, with their joints, bolts and louvres. */
export function skirts(m: MeshBuilder, X: At, d0: number, L: number, bogies: readonly [number, number]): void {
  const span = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const reach = 2.12, [b1, b2] = bogies;
  // [d, lower edge] along the car
  const edge: Pt[] = [[d0, SKIRT.y], [b1 + reach, SKIRT.y], [b1 + reach + 0.12, SKIRT.deep], [b2 - reach - 0.12, SKIRT.deep], [b2 - reach, SKIRT.y], [L, SKIRT.y]].filter((p) => p[0] >= d0 - 1e-9).map((p): Pt => [p[0]!, p[1]!]);
  const zTop = BODY.W * BODY.wa - 0.008, zAt = (y: number): number => SKIRT.w + ((zTop - SKIRT.w) * (y - SKIRT.y)) / (BODY.A - SKIRT.y);
  m.scope("sheets", () => {
    for (const s of [1, -1]) {
      for (let i = 0; i + 1 < edge.length; i++) {
        const [[a, ya], [b, yb]] = [edge[i]!, edge[i + 1]!], y1 = BODY.A - 0.002;
        const o = (d: number, y: number, g: number): Vec3 => [X(d), y, s * (zAt(y) - g)];
        m.facets("skirt", [o(a, ya, 0), o(b, yb, 0), o(b, y1, 0), o(a, ya, 0), o(b, y1, 0), o(a, y1, 0)], [0, 0, s]);
        m.facets("under", [o(a, ya, 0.04), o(b, yb, 0.04), o(b, y1, 0.04), o(a, ya, 0.04), o(b, y1, 0.04), o(a, y1, 0.04)], [0, 0, -s]);
        m.facets("skirt", [o(a, ya, 0), o(b, yb, 0), o(b, yb, 0.04), o(a, ya, 0), o(b, yb, 0.04), o(a, ya, 0.04)], [0, -1, 0]);
      }
      for (const [d, e] of d0 > 0.1 ? [[L, 1]] : [[0, -1], [L, 1]]) {
        const y0 = SKIRT.y, y1 = BODY.A - 0.002, o = (y: number, g: number): Vec3 => [X(d!), y, s * (zAt(y) - g)];
        m.facets("skirt", [o(y0, 0), o(y1, 0), o(y1, 0.04), o(y0, 0), o(y1, 0.04), o(y0, 0.04)], [e! * Math.sign(X(1) - X(0)), 0, 0]);
      }
    }
  });
  m.scope("sheet joints", () => {
    for (const s of [1, -1]) {
      const strip = (mat: string, a: number, b: number, y0: number, y1: number, g: number): void => { const o = (d: number, y: number): Vec3 => [X(d), y, s * (zAt(y) + g)]; m.facets(mat, [o(a, y0), o(b, y0), o(b, y1), o(a, y0), o(b, y1), o(a, y1)], [0, 0, s]); };
      for (let d = Math.ceil(d0) + 0.4; d < L - 0.5; d += 1.55) {
        strip("seam", d, d + 0.012, SKIRT.y + 0.01, BODY.A - 0.012, 0.004);
        for (const q of [d + 0.1, d + 0.55, d + 1.0, d + 1.42]) if (q < L - 0.1) strip("bolt", q, q + 0.026, 0.945, 0.971, 0.006);
      }
      // cooling louvres between the bogies
      for (const d of [b1 + 3.3, b1 + 7.9, b2 - 4.4]) {
        strip("slot", d, d + 0.62, 0.66, 0.84, 0.004);
        for (const y of [0.7, 0.75, 0.8]) strip("skirt", d, d + 0.62, y, y + 0.016, 0.008);
      }
    }
  });
  m.scope("belly", () => {
    // the closed equipment bay between the bogies and what hangs below it
    block(m, "under", ...span(b1 + reach + 0.15, b2 - reach - 0.15), 0.47, BODY.A - 0.03, -(SKIRT.w - 0.06), SKIRT.w - 0.06);
    const cases: Array<[number, number, number, number]> = [[2.5, 3.9, 0.36, 1.28], [4.3, 5.1, 0.4, 1.3], [5.6, 7.7, 0.33, 1.24], [8.2, 9.0, 0.4, 1.3], [9.5, 11.4, 0.36, 1.26], [11.9, 12.8, 0.41, 1.3], [13.3, 14.9, 0.35, 1.26]];
    for (const [a, b, y, z] of cases) {
      const [x0, x1] = span(b1 + a, b1 + b), r: Ring = [[-z + 0.06, y], [z - 0.06, y], [z, y + 0.05], [z, 0.475], [-z, 0.475], [-z, y + 0.05]];
      m.sweep("equipment", "x", r, x0, r, x1);
    }
    // the floor's beams over the bogies, out to the ends
    for (const z of [-0.62, 0.62]) for (const [a, b] of [[Math.max(d0 > 0.1 ? 1.5 : 0.1, 0.1), b1 + reach], [b2 - reach, L - 0.1]] as Array<[number, number]>) block(m, "under", ...span(a, b), 0.965, BODY.A - 0.025, z - 0.09, z + 0.09);
  });
}

// --- the car's ends ----------------------------------------------------------------------------------

/** An inner end at body end d `wall`, e +1 toward +X: the gangway's doorway, its frame, posts, cables, the hand brake, steps. */
export function carEnd(m: MeshBuilder, X: At, e: number, wall: number): void {
  const x = X(wall), out = (o: number): [number, number] => (e > 0 ? [x + 0.001, x + o] : [x - o, x - 0.001]);
  m.scope("end wall", () => {
    // the dark vestibule door in its frame
    block(m, "gangwayDoor", ...out(0.012), 1.36, 3.1, -0.4, 0.4);
    block(m, "glass", ...(e > 0 ? [x + 0.013, x + 0.018] : [x - 0.018, x - 0.013]) as [number, number], 2.2, 2.85, -0.2, 0.2);
    for (const s of [1, -1]) {
      block(m, "body", ...out(0.07), 1.2, 3.3, ...side(s, 0.42, 0.52));
      // the outer fairing over the joint, upright beside the end
      block(m, "body", ...out(0.12), 1.12, 3.02, ...side(s, 1.4, 1.46));
      m.rod("under", [x + e * 0.05, 1.05, s * 0.98], [x + e * 0.05, 3.3, s * 0.98], 0.03, 6);
      block(m, "under", ...out(0.1), 1.5, 1.72, ...side(s, 0.86, 1.1));
      block(m, "under", ...out(0.09), 2.7, 2.86, ...side(s, 0.88, 1.08));
      m.rod("rail", [x + e * 0.05, 1.5, s * 1.25], [x + e * 0.05, 2.7, s * 1.25], 0.013, 4);
      // the jumper cables hanging beside the coupler
      const run: Vec3[] = [[x - e * 0.05, 1.0, s * 0.6], [x + e * 0.1, 0.78, s * 0.62], [x + e * 0.17, 0.55, s * 0.6]];
      for (let i = 0; i + 1 < run.length; i++) m.rod("rubber", run[i]!, run[i + 1]!, 0.03, 6);
    }
    block(m, "body", ...out(0.07), 3.1, 3.3, -0.419, 0.419);
    block(m, "under", ...out(0.14), 1.19, 1.3, -0.4, 0.4);
    // the end beam under the wall
    block(m, "under", ...(e > 0 ? [x - 0.16, x - 0.002] : [x + 0.002, x + 0.16]) as [number, number], 0.72, BODY.A - 0.022, -1.2, 1.2);
  });
}

// --- the bogie ---------------------------------------------------------------------------------------

export const BOGIE = { half: 1.25, r: 0.455 } as const;

/**
 * The DT200: a deep welded side frame, high over the axles and dropped between them, a coil spring
 * either side of every round axle box, the big air spring on the frame's middle, the anchor rod under it.
 */
export function drawBogie(m: MeshBuilder, xc: number): void {
  const N = 20, { half, r } = BOGIE, ay = r;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.08, 0, x, ay);
    m.sweep("steel", "z", axle, -0.98, axle, 0.98);
    for (const s of [-1, 1]) {
      extrude(m, "steel", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "wheel", "z", ngon(12, r * 0.8, 0, x, ay), side(s, 0.8, 0.818));
      extrude(m, "steel", "z", ngon(8, r * 0.36, 0, x, ay), side(s, 0.818, 0.86));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const top: Pt[] = [[0, 0.68], [0.36, 0.7], [0.62, 0.86], [0.9, 0.92], [half + 0.34, 0.92], [half + 0.55, 0.86]];
      const low: Pt[] = [[0, 0.4], [0.42, 0.42], [0.68, 0.6], [0.9, 0.7], [half + 0.34, 0.7], [half + 0.55, 0.62]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)];
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.12)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.12));
        const x = xc + e * half;
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(12, 0.185, Math.PI / 12, x, ay), side(s, 0.88, 1.14));
          extrude(m, "spring", "z", ngon(10, 0.1, 0, x, ay), side(s, 1.14, 1.18));
          // the spring seats' wings on both sides of the box, the leaf links back to the frame
          block(m, "axleBox", x - 0.42, x + 0.42, 0.37, 0.44, ...side(s, 0.93, 1.13));
          block(m, "bogieFrame", ...(e > 0 ? [xc + 0.5, x - 0.18] : [x + 0.18, xc - 0.5]) as [number, number], 0.475, 0.51, ...side(s, 0.96, 1.08));
        });
        m.scope("coil springs", () => {
          for (const dx of [-0.31, 0.31]) {
            const c = (q: number): Ring => ngon(8, q, Math.PI / 8, x + dx, s * 1.03);
            m.prism("bogieFrame", c(0.062), 0.44, 0.72, false);
            for (let i = 0; i < 4; i++) { m.loft("spring", c(0.085), 0.45 + i * 0.062, c(0.108), 0.471 + i * 0.062, false); m.loft("spring", c(0.108), 0.471 + i * 0.062, c(0.085), 0.492 + i * 0.062, false); }
          }
        });
        // the axle damper on the frame's outside, the life guard at its end
        m.rod("bogieFrame", [x + e * 0.02, ay + 0.17, s * 1.15], [x + e * 0.02, 0.86, s * 1.15], 0.042, 8);
        block(m, "bogieFrame", ...(e > 0 ? [x + 0.42, x + 0.53] : [x - 0.53, x - 0.42]) as [number, number], 0.3, 0.64, ...side(s, 0.98, 1.08));
        // the brake's calliper at the wheel
        block(m, "axleBox", ...(e > 0 ? [x - 0.66, x - 0.5] : [x + 0.5, x + 0.66]) as [number, number], 0.36, 0.66, ...side(s, 0.68, 0.88));
      }
      m.scope("anchor rod", () => {
        m.rod("axleBox", [xc - 0.72, 0.6, s * 1.2], [xc + 0.5, 0.6, s * 1.2], 0.045, 8);
        for (const dx of [-0.72, 0.5]) block(m, "bogieFrame", xc + dx - 0.07, xc + dx + 0.07, 0.5, 0.7, ...side(s, 1.1, 1.26));
      });
    }
    for (const x of [-0.36, 0.36]) block(m, "bogieFrame", xc + x - 0.13, xc + x + 0.13, 0.46, 0.7, -0.92, 0.92);
    for (const x of [-half - 0.5, half + 0.5]) block(m, "bogieFrame", xc + x - 0.05, xc + x + 0.05, 0.66, 0.82, -0.92, 0.92);
  });
  m.scope("air springs", () => {
    for (const s of [-1, 1]) {
      const c = (q: number): Ring => ngon(14, q, 0, xc, s * 1.02);
      m.loft("bogieFrame", c(0.2), 0.68, c(0.24), 0.76, false);
      m.loft("airSpring", c(0.27), 0.76, c(0.3), 0.82, false);
      m.cap("airSpring", c(0.27), 0.76, false);
      m.prism("airSpring", c(0.3), 0.82, 0.95, true);
      m.prism("spring", c(0.24), 0.95, 0.985, true);
    }
    block(m, "bogieFrame", xc - 0.24, xc + 0.24, 0.7, 0.94, -0.72, 0.72);
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(12, 0.25, 0, xc + e * (half - 0.5), 0.5);
      m.sweep("motor", "z", c, -0.56, c, 0.56);
    }
  });
}
