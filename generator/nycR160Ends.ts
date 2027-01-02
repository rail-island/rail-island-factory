// The R160's two kinds of end (nycR160.ts; docs/models/us-transit.md), each in (v, y): v metres to the left of
// someone looking at the end from outside, y over the rail, c metres out of the end wall.
// The cab end after the F trains at Kings Highway and 21 St: a white moulding with black fields round the lamps and
// over the whole crown, the storm door 0.11 m deep in its white frame. The inner end after 9183 - 9185 and 8539.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { block } from "./vehicleParts.ts";
import { line } from "./emdF7Nose.ts";
import { box, discOn, field, grab, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import { strokeText } from "./strokeFont.ts";
import { CAP, CROWN_EDGE, R160_BODY, R160_GAP, endFlat, lettering, r160Outline } from "./nycR160Body.ts";

/** The storm door's opening: v, sill and head; how deep its leaf stands. */
const CAB_DOOR = { v: [-0.4, 0.43] as const, y: [1.08, 3.125] as const, deep: 0.11 };
const INNER_DOOR = { v: [-0.41, 0.41] as const, y: [1.08, 3.1] as const, deep: 0.115 };
/** The operator's windscreen in its gasket (the right corner leans with the side). */
export const CAB_SCREEN: Pt[] = [[0.612, 2.02], [1.342, 2.02], [1.318, 3.045], [0.612, 3.045]];
/** The lamps: v, y; the headlamps inside, the markers outside and a little higher. */
export const CAB_LAMPS = { head: [[0.748, 1.543], [-0.748, 1.543]] as Pt[], marker: [[1.113, 1.643], [-1.113, 1.643]] as Pt[], r: 0.114 };
/** The route sign: its middle, half width, foot and head. */
export const ROUTE_SIGN = { v: 0.022, half: 0.248, y: [3.255, 3.602] as const };
/** The heights of the clamps on each corner, where the barriers between two cars are hung. */
const CLAMPS = [1.25, 1.82, 2.33];

/** The outline drawn in by `a` along its normals: the end wall's own edge. */
function inset(a: (y: number) => number): { at: Pt; n: Pt; a: number }[] {
  const q = r160Outline();
  return q.map((p, i) => {
    const b = q[Math.max(0, i - 1)]!, c = q[Math.min(q.length - 1, i + 1)]!, l = Math.hypot(c[0] - b[0], c[1] - b[1]);
    // the crown's middle looks straight up, the foot straight out
    const n: Pt = i === q.length - 1 ? [0, 1] : i === 0 ? [1, 0] : [(c[1] - b[1]) / l, -(c[0] - b[0]) / l];
    return { at: p, n, a: a(p[1]) };
  });
}

/**
 * The end's rolled edge from the end wall back to the body, and the wall with the door's opening left out.
 * Returns the wall's own outline, one half, foot to crown.
 */
function cap(m: MeshBuilder, e: number, mat: string, a: (y: number) => number, door: typeof CAB_DOOR | typeof INNER_DOOR, crown?: string): Pt[] {
  const ring = inset(a), R = 4, x = (c: number) => e * (R160_BODY / 2 - c);
  const rows = Array.from({ length: R + 1 }, (_, k) => {
    const t = (k / R) * (Math.PI / 2), into = 1 - Math.sin(t), d = CAP * (1 - Math.cos(t));
    return { d, q: ring.map((g): Pt => [g.at[0] - g.n[0] * g.a * into, g.at[1] - g.n[1] * g.a * into]) };
  });
  m.scope("rolled edge", () => {
    for (const s of [1, -1])
      for (let k = 0; k < R; k++)
        for (let i = 0; i + 1 < ring.length; i++) {
          const [f, b] = [rows[k]!, rows[k + 1]!];
          const P = (r: typeof f, j: number): Vec3 => [x(r.d), r.q[j]![1], s * r.q[j]![0]];
          const g = P(f, i), h = P(f, i + 1), o = P(b, i + 1), q = P(b, i);
          // the black crown stops short of the roof
          const black = crown && k < R - 1 && ring[i]!.at[0] <= CROWN_EDGE + 1e-6;
          m.facets(black ? crown : mat, [g, h, o, g, o, q], [e * 0.3, (g[1] + o[1]) / 2 - 2.3, (g[2] + o[2]) / 2]);
        }
    // closed underneath
    const [f, b] = [rows[0]!.q[0]!, rows[R]!.q[0]!];
    m.facets("under", [[x(0), f[1], -f[0]], [x(0), f[1], f[0]], [x(CAP), b[1], b[0]], [x(0), f[1], -f[0]], [x(CAP), b[1], b[0]], [x(CAP), b[1], -b[0]]], [0, -1, 0]);
  });
  const edge = rows[0]!.q, F = endFlat(e), [v0, v1] = door.v, [y0, y1] = door.y;
  m.scope("end wall", () => {
    const shoulder = edge.findIndex((q) => q[1] >= 3.1);
    const top = edge[shoulder]![1];
    for (const s of [1, -1]) {
      const inner = s > 0 ? v1 : v0;
      field(m, mat, F, [[inner, edge[0]![1]], ...edge.slice(0, shoulder + 1).map((q): Pt => [s * q[0], q[1]]), [inner, top]]);
    }
    field(m, mat, F, box(v0, v1, edge[0]![1], y0));
    field(m, mat, F, box(v0, v1, y1, top));
    // the crown: black itself at a cab end, so that no white edge shows between the field on it and the roll behind it
    const black = ring.findIndex((g) => g.at[0] <= CROWN_EDGE + 1e-6), c = edge[black]!;
    for (const s of [1, -1]) field(m, mat, F, [[s * c[0], top], ...edge.slice(shoulder, black + 1).map((q): Pt => [s * q[0], q[1]])]);
    field(m, crown ?? mat, F, [[-c[0], top], [c[0], top], ...edge.slice(black).map((q): Pt => [q[0], q[1]]), ...edge.slice(black, -1).reverse().map((q): Pt => [-q[0], q[1]])]);
  });
  return edge;
}

/** The recess of the end door: jambs, head (the anticlimber is its floor), and the leaf at its back with its window. */
function stormDoor(m: MeshBuilder, e: number, door: typeof CAB_DOOR | typeof INNER_DOOR, pane: readonly [number, number, number, number], leafMat: string): void {
  const [v0, v1] = door.v, [y0, y1] = door.y, D = -door.deep, F = endFlat(e), L = endFlat(e, D);
  const wall = (mat: string, a: Pt, b: Pt, n: Vec3) => {
    const q = [on(F, a[0], a[1], 0), on(F, b[0], b[1], 0), on(F, b[0], b[1], D), on(F, a[0], a[1], D)];
    m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], n);
  };
  m.scope("recess", () => {
    wall("ssLeaf", [v0, y0], [v0, y1], [0, 0, e]);
    wall("ssLeaf", [v1, y0], [v1, y1], [0, 0, -e]);
    wall("r160Recess", [v0, y1], [v1, y1], [0, -1, 0]);
  });
  m.scope("leaf", () => {
    field(m, leafMat, L, box(v0, v1, y0, y1));
    lineOn(m, "r160Seam", L, [[v0 + 0.03, y0 + 0.02], [v0 + 0.03, y1 - 0.04], [v1 - 0.03, y1 - 0.04], [v1 - 0.03, y0 + 0.02]], 0.012, 0.004, true);
    const [g0, g1, h0, h1] = pane, k = 0.05;
    plateOn(m, "ssBright", L, rounded(box(g0 - k, g1 + k, h0 - k, h1 + k), 0.13), -0.01, 0.014);
    field(m, "r160Gasket", L, rounded(box(g0 - 0.014, g1 + 0.014, h0 - 0.014, h1 + 0.014), 0.1), 0.017);
    field(m, "cabGlass", L, rounded(box(g0, g1, h0, h1), 0.09), 0.021);
  });
}

/** The flag as it is carried on the front: the stars at the reader's left. `w` runs from a0 in `dir`. */
export function flag(m: MeshBuilder, f: Flat, a0: number, dir: number, w: number, y0: number, h: number, p = 0.005): void {
  const at = (u: number) => a0 + dir * u * w, bar = (u0: number, u1: number, k0: number, k1: number): Pt[] => [[at(u0), y0 + k0 * h], [at(u1), y0 + k0 * h], [at(u1), y0 + k1 * h], [at(u0), y0 + k1 * h]];
  // stripe beside stripe in one plane, the seven lowest full across
  for (let k = 0; k < 13; k++) field(m, k % 2 ? "logoWhite" : "flagRed", f, bar(k < 6 ? 0 : 0.4, 1, k / 13, (k + 1) / 13), p);
  field(m, "flagBlue", f, bar(0, 0.4, 6 / 13, 1), p);
  // the stars, five rows
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const u = at(0.05 + c * 0.075), y = y0 + (0.53 + r * 0.1) * h, q = 0.0085;
    field(m, "logoWhite", f, [[u - q, y], [u, y - q], [u + q, y], [u, y + q]], p + 0.003);
  }
}

/** The MTA roundel: a pale disc, the blue one in its upper left with the white letters running out of it, two lines of lettering (without `words` the two lines as bars: on the sides). `dir` as for lettering. */
export function roundel(m: MeshBuilder, f: Flat, a: number, y: number, r: number, dir: number, words = true): void {
  const disc = (q: number, b: number, c: number, n: number): Pt[] => ngon(n, q, 0, b, c).map((t): Pt => [t[0], t[1]]);
  field(m, "logoWhite", f, disc(r, a, y, 20), 0.004);
  const k = r / 0.23, left = a - dir * 0.145 * k;
  field(m, "mtaBlue", f, disc(0.075 * k, a - dir * 0.072 * k, y + 0.083 * k, 14), 0.007);
  lettering(m, "logoWhite", f, "MTA", a - dir * 0.137 * k, dir, y + 0.053 * k, 0.058 * k, 0.04 * k, 0.005 * k, 0.011 * k, 0.01);
  if (!words) { for (const [y0, l] of [[-0.05, 0.3], [-0.113, 0.15]] as const) field(m, "mtaBlue", f, [[left, y + y0 * k], [left + dir * l * k, y + y0 * k], [left + dir * l * k, y + (y0 + 0.026) * k], [left, y + (y0 + 0.026) * k]], 0.007); return; }
  const w = 0.021 * k, gap = 0.004 * k, say = (text: string, a0: number, y0: number, h: number) => lettering(m, "mtaBlue", f, text, a0, dir, y0, h, w, gap, 0.0065 * k, 0.007);
  // the font has no small w: the capital at the small letters' height
  const line2 = y - 0.113 * k, line1 = y - 0.05 * k, after = (n: number) => left + dir * n * (w + gap);
  say("Ne", left, line1, 0.04 * k);
  say("W", after(2), line1, 0.027 * k);
  say("York City", after(4), line1, 0.04 * k);
  say("Sub", left, line2, 0.04 * k);
  say("W", after(3), line2, 0.027 * k);
  say("ay", after(4), line2, 0.04 * k);
}

/** A lamp sunk in its bright ring: the ring stands off the field, the lens lies at the bottom of a cone. */
function lamp(m: MeshBuilder, e: number, v: number, y: number, lens: string, base: number): void {
  const F = endFlat(e), N = 14, r = CAB_LAMPS.r;
  const P = (q: number, c: number, i: number): Vec3 => on(F, v + q * Math.cos((2 * Math.PI * i) / N), y + q * Math.sin((2 * Math.PI * i) / N), c);
  const band = (mat: string, r0: number, c0: number, r1: number, c1: number, out: (i: number) => Vec3) => {
    for (let i = 0; i < N; i++) m.facets(mat, [P(r0, c0, i), P(r0, c0, i + 1), P(r1, c1, i + 1), P(r0, c0, i), P(r1, c1, i + 1), P(r1, c1, i)], out(i));
  };
  const radial = (i: number, k: number, x: number): Vec3 => { const t = (2 * Math.PI * (i + 0.5)) / N; return [e * x, k * Math.sin(t), k * e * Math.cos(t)]; };
  band("ssBright", r, base - 0.01, r, base + 0.026, (i) => radial(i, 1, 0));
  band("ssBright", r, base + 0.026, r - 0.024, base + 0.034, (i) => radial(i, 0.3, 1));
  band("r160Bowl", r - 0.024, base + 0.034, lens === "lampHead" ? 0.078 : 0.058, base + 0.006, (i) => radial(i, -1, 1));
  const q = lens === "lampHead" ? 0.078 : 0.058;
  field(m, lens, F, Array.from({ length: N }, (_, i): Pt => [v + q * Math.cos((2 * Math.PI * i) / N), y + q * Math.sin((2 * Math.PI * i) / N)]), base + 0.006);
}

/** A bar on the end in (v, y), standing `out` off it. */
const bar = (m: MeshBuilder, e: number, mat: string, a: Pt, b: Pt, out = 0.05, r = 0.012): void => { const F = endFlat(e); grab(m, mat, on(F, a[0], a[1]), on(F, b[0], b[1]), [e, 0, 0], out, r); };

/** The stainless post down each corner with the three clamps of the barriers between cars (folded away at a cab end). */
function cornerPosts(m: MeshBuilder, e: number, full: boolean): void {
  // the corner's chamfer in plan: in front inside the wall's edge, behind at the side
  const half = (y: number) => (y < 1.9 ? 1.485 + (0.025 * (y - 1.0)) / 0.9 : 1.51 - (0.08 * (y - 1.9)) / 1.3);
  for (const s of [1, -1]) {
    const P = (t: number, y: number, p: number): Vec3 => [e * (R160_BODY / 2 - 0.005 - 0.135 * t + p * 0.55), y, s * (half(y) - 0.085 + 0.09 * t + p * 0.83)];
    if (full) m.scope("corner post", () => {
      for (const [y0, y1] of [[1.16, 1.9], [1.9, 2.92]] as const) m.slab("ss", [P(0, y0, 0.022), P(1, y0, 0.022), P(1, y1, 0.022), P(0, y1, 0.022)], [-e * 0.022, 0, -s * 0.035]);
    });
    m.scope("clamps", () => {
      for (const y of CLAMPS) {
        const p = full ? 0.032 : 0.02, t0 = full ? -0.06 : 0.1, t1 = full ? 1.05 : 0.8;
        m.slab(full ? "mask" : "r160Seam", [P(t0, y - 0.035, p), P(t1, y - 0.035, p), P(t1, y + 0.035, p), P(t0, y + 0.035, p)], [-e * 0.03, 0, -s * 0.045]);
        const q = [P(0.24, y - 0.014, p + 0.003), P(0.4, y - 0.014, p + 0.003), P(0.4, y + 0.014, p + 0.003), P(0.24, y + 0.014, p + 0.003)];
        m.facets("ssBright", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e * 0.55, 0, s * 0.83]);
      }
    });
  }
}

/** The anticlimber over the whole width with its three ribs and the yellow line on its tread. */
function anticlimber(m: MeshBuilder, e: number): void {
  m.scope("anticlimber", () => {
    const F = endFlat(e), sec: Pt[] = [[-0.12, 0.89], [0.085, 0.89], [0.12, 0.915], [0.12, 0.945], [0.09, 0.955], [0.09, 0.972], [0.12, 0.982], [0.12, 1.012], [0.09, 1.022], [0.09, 1.037], [0.12, 1.047], [0.12, 1.08], [-0.12, 1.08]];
    extrude(m, "anticlimber", "z", sec.map((q): Pt => [e * (R160_BODY / 2 + q[0]), q[1]]), [-1.51, 1.51]);
    const a = on(F, -1.5, 1.083, 0.085), b = on(F, 1.5, 1.083, 0.11);
    for (const [p, q] of [[-1.5, -0.45], [0.47, 1.5]] as const) m.facets("r160Hazard", [[a[0], 1.083, e * p], [a[0], 1.083, e * q], [b[0], 1.083, e * q], [a[0], 1.083, e * p], [b[0], 1.083, e * q], [b[0], 1.083, e * p]], [0, 1, 0]);
  });
}

/** Under the anticlimber: the coupler's head in front of its drawbar, the electric coupler, the steps, the radial bars and the cables. */
function couplerAndSteps(m: MeshBuilder, e: number): void {
  const F = endFlat(e), ax = (a: number, b: number): [number, number] => { const o = R160_BODY / 2; return e > 0 ? [o + a, o + b] : [-o - b, -o - a]; };
  const crate = (mat: string, a: number, b: number, y0: number, y1: number, v0: number, v1: number) => block(m, mat, ...ax(a, b), y0, y1, Math.min(e * v0, e * v1), Math.max(e * v0, e * v1));
  m.scope("coupler", () => {
    m.rod("r160Truck", on(F, 0, 0.62, -0.75), on(F, 0, 0.62, 0.1), 0.075, 8);
    crate("r160Bracket", 0.08, 0.215, 0.46, 0.8, -0.2, 0.2);
    // the plate's frame round its pocket, the cone in it
    for (const [v0, v1, y0, y1] of [[-0.2, 0.2, 0.74, 0.8], [-0.2, 0.2, 0.46, 0.53], [-0.2, -0.135, 0.53, 0.74], [0.135, 0.2, 0.53, 0.74]] as const) crate("r160Bracket", 0.205, R160_GAP, y0, y1, v0, v1);
    field(m, "r160Slot", endFlat(e, 0.215), box(-0.135, 0.135, 0.53, 0.74), 0.002);
    const C = (v: number, y: number, c: number) => on(F, v, y, c), q = [C(-0.07, 0.57, 0.217), C(0.07, 0.57, 0.217), C(0.07, 0.7, 0.217), C(-0.07, 0.7, 0.217)], t = C(0, 0.635, 0.246);
    for (let i = 0; i < 4; i++) { const a = q[i]!, b = q[(i + 1) % 4]!; m.facets("r160Bracket", [a, b, t], [e * 0.5, (a[1] + b[1]) / 2 - t[1], (a[2] + b[2]) / 2 - t[2]]); }
    for (const v of [-0.165, 0.165]) for (const y of [0.5, 0.77]) discOn(m, "r160Slot", F, v, y, 0.016, R160_GAP - 0.01, R160_GAP - 0.002 + 0.002, 6);
    crate("r160Bracket", 0.0, 0.23, 0.29, 0.44, -0.2, 0.2);
    crate("r160Truck", 0.02, 0.2, 0.25, 0.3, -0.12, 0.1);
  });
  m.scope("steps", () => {
    // the crew's stirrup steps under the corner at the left
    for (const v of [1.02, 1.235]) m.rod("r160TruckLight", on(F, v, 0.9, 0.05), on(F, v, 0.4, 0.05), 0.014, 5);
    for (const y of [0.405, 0.66]) crate("r160TruckLight", 0.02, 0.08, y - 0.012, y + 0.012, 1.02, 1.235);
  });
  m.scope("bars", () => {
    crate("r160Truck", -0.14, 0.02, 0.6, 0.72, 0.28, 0.82);
    crate("r160Truck", -0.16, 0.0, 0.64, 0.76, -0.95, -0.35);
    crate("under", -0.1, 0.04, 0.72, 0.9, -1.35, 1.35);
  });
  m.scope("cables", () => {
    for (let i = 0; i < 3; i++) {
      const v = -1.07 - i * 0.095;
      crate("r160Bracket", 0.03, 0.09, 0.8, 0.865, v - 0.027, v + 0.027);
      m.rod("barrier", on(F, v, 0.81, 0.07), on(F, v + 0.03, 0.66, 0.06), 0.011, 4, false);
      m.rod("barrier", on(F, v + 0.03, 0.66, 0.06), on(F, v + 0.07, 0.6, -0.02), 0.011, 4, false);
    }
    // the air hose
    m.rod("chain", on(F, -0.32, 0.8, 0.03), on(F, -0.36, 0.5, 0.12), 0.018, 6);
    m.rod("chain", on(F, -0.36, 0.5, 0.12), on(F, -0.28, 0.36, 0.14), 0.018, 6);
  });
}

/** The cab end, at the front. */
export function r160CabEnd(m: MeshBuilder, e: number): void {
  const F = endFlat(e), at = (v: number, y: number, c: number) => on(F, v, y, c);
  const edge = cap(m, e, "r160Cab", (y) => (y > 3.35 ? 0.045 : y > 3.25 ? 0.055 : 0.07), CAB_DOOR, "mask");
  m.scope("black fields", () => {
    const arc = edge.filter((q, i) => i > 0 && q[1] > 3.25 && q[0] < CROWN_EDGE);
    const over = (lo: number, hi: number): Pt[] => {
      const y = (v: number) => { let k = 0; while (k + 2 < edge.length && edge[k + 1]![0] > v) k++; const [a, b] = [edge[k]!, edge[k + 1]!]; return a[1] + ((a[0] - v) / (a[0] - b[0])) * (b[1] - a[1]); };
      return [[hi, y(hi)], ...arc.filter((q) => q[0] > lo + 1e-4 && q[0] < hi - 1e-4).map((q): Pt => [q[0], q[1]]), [lo, y(lo)]];
    };
    const outer = Math.max(...arc.map((q) => q[0]));
    for (const s of [1, -1]) {
      // one field from the lamps to the crown: its lower edge rises outward, all its corners round
      const q: Pt[] = [[0.5, 1.46], [0.535, 1.38], [0.6, 1.325], [0.72, 1.302], [1.24, 1.428], [1.335, 1.495], [1.388, 1.6], [1.397, 1.72], [1.388, 2.1], ...over(0.5, outer)];
      field(m, "mask", F, q.map((t): Pt => [s * t[0], t[1]]), 0.004);
    }
    const top = over(0, 0.5);
    field(m, "mask", F, [[-0.5, 3.12], [0.5, 3.12], ...top, ...top.slice(0, -1).reverse().map((t): Pt => [-t[0], t[1]])], 0.004);
  });
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      // the glazed pod both lamps of a side stand in
      plateOn(m, "r160Pod", F, rounded([[0.56, 1.34], [0.73, 1.318], [1.25, 1.445], [1.36, 1.6], [1.3, 1.79], [1.1, 1.81], [0.62, 1.69]].map((q): Pt => [s * q[0], q[1]]), 0.05, 2), -0.004, 0.016);
    }
    for (const q of CAB_LAMPS.head) lamp(m, e, q[0], q[1], "lampHead", 0.016);
    for (const q of CAB_LAMPS.marker) lamp(m, e, q[0], q[1], "r160Marker", 0.016);
  });
  m.scope("windscreen", () => {
    const grow = (k: number): Pt[] => CAB_SCREEN.map((q, i): Pt => [q[0] + (i === 0 || i === 3 ? k : -k), q[1] + (i < 2 ? k : -k)]);
    plateOn(m, "r160Gasket", F, rounded(CAB_SCREEN, 0.1), -0.004, 0.022);
    field(m, "ssBright", F, rounded(grow(0.032), 0.085), 0.025);
    field(m, "r160Pane", F, rounded(grow(0.046), 0.075), 0.029);
    // the wiper: two arms from the spindle over the gasket, the blade hanging upright from them
    discOn(m, "black", F, 0.95, 3.15, 0.032, 0, 0.045, 8);
    m.rod("black", at(0.96, 3.15, 0.045), at(0.765, 2.53, 0.05), 0.009, 4);
    m.rod("black", at(0.925, 3.14, 0.045), at(0.74, 2.53, 0.05), 0.009, 4);
    m.rod("black", at(0.765, 2.75, 0.046), at(0.735, 2.16, 0.046), 0.011, 4);
    // the long handle under it with its stirrup
    bar(m, e, "ssBright", [1.262, 1.925], [0.672, 1.925], 0.055);
    for (const [a, b] of [[[1.05, 1.925], [0.995, 1.83]], [[0.995, 1.83], [0.805, 1.83]], [[0.805, 1.83], [0.755, 1.925]]] as const) m.rod("ssBright", at(a[0], a[1], 0.055), at(b[0], b[1], 0.055), 0.01, 5);
  });
  m.scope("end door", () => {
    stormDoor(m, e, CAB_DOOR, [-0.205, 0.25, 2.2, 2.97], "ssLeaf");
    m.scope("frame", () => {
      // the raised white frame, round over the head
      const w = 0.075, [v0, v1] = [CAB_DOOR.v[0] - w / 2 + 0.008, CAB_DOOR.v[1] + w / 2 - 0.008], h = CAB_DOOR.y[1] + w / 2 - 0.008;
      const path: Pt[] = [[v0, 1.082], [v0, h - 0.13], [v0 + 0.017, h - 0.065], [v0 + 0.065, h - 0.017], [v0 + 0.13, h], [v1 - 0.13, h], [v1 - 0.065, h - 0.017], [v1 - 0.017, h - 0.065], [v1, h - 0.13], [v1, 1.082]];
      for (const q of line(path, w)) plateOn(m, "r160Cab", F, q, -0.01, 0.03);
    });
    m.scope("levers", () => { for (const y of [2.855, 1.56]) m.rod("black", at(0.34, y, -0.07), at(0.21, y - 0.01, -0.07), 0.012, 5); });
    m.scope("chains", () => {
      // three chains in black sleeves, strung from the frame down to the post in the middle
      for (const [top, low] of [[2.444, 1.95], [2.104, 1.62], [1.783, 1.293]] as const) {
        for (const v of [0.455, -0.43]) {
          const a = at(v, top, 0.05), b = at(0.012, low, 0.045), mix = (t: number, sag: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag, a[2] + (b[2] - a[2]) * t];
          m.rod("ssBright", a, mix(0.16, 0.012), 0.008, 4, false);
          m.rod("chain", mix(0.16, 0.012), mix(0.55, 0.03), 0.0145, 4, false);
          m.rod("chain", mix(0.55, 0.03), b, 0.0145, 4, false);
          plateOn(m, "ss", F, box(v - 0.03, v + 0.03, top - 0.03, top + 0.03), 0.02, 0.05);
        }
      }
      m.rod("ss", at(0.012, 1.96, 0.035), at(0.012, 1.28, 0.035), 0.012, 6);
    });
    m.scope("gate handles", () => {
      bar(m, e, "ssBright", [0.492, 1.4], [0.492, 1.7], 0.075);
      bar(m, e, "ssBright", [0.492, 2.58], [0.492, 3.03], 0.06);
      bar(m, e, "ssBright", [-0.457, 2.55], [-0.457, 3.03], 0.06);
    });
  });
  m.scope("route sign", () => {
    const { v, half, y } = ROUTE_SIGN, [y0, y1] = y, yc = (y0 + y1) / 2;
    // flush in the arch: a bronze rim round a dark pane, nothing over the roof
    field(m, "r160Bezel", F, rounded(box(v - half, v + half, y0, y1), 0.07), 0.009);
    field(m, "r160Gasket", F, rounded(box(v - half + 0.02, v + half - 0.02, y0 + 0.018, y1 - 0.018), 0.055), 0.012);
    field(m, "display", F, rounded(box(v - half + 0.036, v + half - 0.036, y0 + 0.03, y1 - 0.03), 0.045), 0.015);
    const N = 24, P = (r: number, i: number): Vec3 => on(F, v + r * Math.cos((2 * Math.PI * i) / N), yc + r * Math.sin((2 * Math.PI * i) / N), 0.018);
    const ring: Vec3[] = [];
    for (let i = 0; i < N; i++) ring.push(P(0.116, i), P(0.134, i), P(0.134, i + 1), P(0.116, i), P(0.134, i + 1), P(0.116, i + 1));
    m.facets("routeRed", ring, [e, 0, 0]);
    const tris = strokeText("F", 0, yc - 0.075, 0.15, 0.1, 0, false, 0.024).map(([a, b]): Vec3 => on(F, v + 0.055 - a, b, 0.018));
    m.facets("routeRed", tris, [e, 0, 0]);
  });
  m.scope("flag", () => flag(m, F, -0.527, -1, 0.588, 2.822, 0.313, 0.008));
  m.scope("logo", () => roundel(m, { ...F, o: [F.o[0] + e * 0.004, 0, 0] }, -0.822, 2.549, 0.23, -1));
  m.scope("grab irons", () => {
    bar(m, e, "ssBright", [-1.232, 2.42], [-1.2, 2.9]);
    bar(m, e, "ssBright", [-1.282, 1.89], [-1.262, 2.19]);
    bar(m, e, "ssBright", [1.345, 2.42], [1.325, 2.75], 0.055);
  });
  m.scope("toe pockets", () => {
    for (const s of [1, -1]) {
      field(m, "r160Recess", F, rounded([[0.56, 1.083], [1.4, 1.083], [1.3, 1.168], [0.66, 1.168]].map((q): Pt => [s * q[0], q[1]]), 0.035, 2), 0.004);
      field(m, "r160Seam", F, [[0.64, 1.16], [1.32, 1.16], [1.29, 1.17], [0.67, 1.17]].map((q): Pt => [s * q[0], q[1]]), 0.007);
      plateOn(m, "r160Cab", F, Array.from({ length: 7 }, (_, i): Pt => [s * 1.055 + 0.065 * Math.cos((i * Math.PI) / 6), 1.083 + 0.042 * Math.sin((i * Math.PI) / 6)]), 0, 0.03);
    }
  });
  cornerPosts(m, e, true);
  anticlimber(m, e);
  couplerAndSteps(m, e);
}

/** An end inside a set: a painted wall, its door, a window beside it on either hand, and its half of the sprung barriers to the next car. */
export function r160InnerEnd(m: MeshBuilder, e: number): void {
  const F = endFlat(e), at = (v: number, y: number, c: number) => on(F, v, y, c);
  cap(m, e, "r160End", (y) => (y > 3.35 ? 0.13 : y > 3.25 ? 0.11 : 0.09), INNER_DOOR);
  m.scope("end door", () => {
    stormDoor(m, e, INNER_DOOR, [-0.24, 0.24, 2.15, 2.96], "ssLeaf");
    for (const q of line([[-0.445, 1.082], [-0.445, 3.135], [0.445, 3.135], [0.445, 1.082]], 0.06)) plateOn(m, "r160End", F, q, -0.01, 0.018);
  });
  m.scope("end windows", () => {
    for (const s of [1, -1]) {
      const q = (k: number) => rounded(box(Math.min(s * (0.66 - k), s * (1.25 + k)), Math.max(s * (0.66 - k), s * (1.25 + k)), 2.06 - k, 2.94 + k), 0.11 + k * 0.5);
      plateOn(m, "ssFrame", F, q(0.05), -0.004, 0.012);
      field(m, "r160Gasket", F, q(0.014), 0.015);
      field(m, "glass", F, q(0), 0.019);
      // the handle under it
      bar(m, e, "ss", [s * 1.22, 1.9], [s * 0.66, 1.9], 0.05, 0.011);
      m.rod("ss", at(s * 0.72, 1.9, 0.05), at(s * 0.78, 1.82, 0.05), 0.01, 5);
      m.rod("ss", at(s * 0.78, 1.82, 0.05), at(s * 1.0, 1.82, 0.05), 0.01, 5);
      // by the door
      bar(m, e, "ss", [s * 0.5, 2.4], [s * 0.5, 2.95], 0.055);
      bar(m, e, "ss", [s * 0.5, 1.4], [s * 0.5, 2.0], 0.055);
    }
  });
  m.scope("barriers", () => {
    // each hangs from this car's corner to the next one's: half of it here, the lowest point at the coupling plane
    for (const s of [1, -1]) {
      for (const y of CLAMPS) {
        const P = (t: number): Vec3 => at(s * (1.43 - 0.04 * t), y - 0.17 * (1 - (1 - t) ** 2), 0.03 + (R160_GAP - 0.055) * t);
        m.rod("ssBright", at(s * 1.43, y, 0.0), P(0), 0.012, 5);
        for (let k = 0; k < 3; k++) m.rod("barrier", P(k / 3), P((k + 1) / 3), 0.022, 6, k !== 1);
      }
      m.rod("ss", at(s * 1.39, CLAMPS[1]! - 0.17, R160_GAP - 0.025), at(s * 1.39, CLAMPS[0]! - 0.17, R160_GAP - 0.025), 0.015, 6);
    }
  });
  cornerPosts(m, e, false);
  anticlimber(m, e);
  couplerAndSteps(m, e);
}
