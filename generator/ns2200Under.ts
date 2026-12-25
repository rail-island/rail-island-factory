// The frame and running gear of the NS 2200 (nl2200.ts), measured with the cameras of ns2200Body.ts. Metres over the
// rail and from the middle:
//
// - the sill 1.23 to 1.36 with the walkway on it, 2.90 wide, its corners taken in at the hood's end (from 5.92 to 6.10);
//   the buffer beam a plate of its own 2.62 wide at 6.365, 0.31 to 1.42 with an ear at each corner and an arch cut in its
//   foot; between them the well with three steps. The skirts at both ends fold in below 1.0, from 1.45 to 1.337 out;
// - the bogies 6.74 apart, wheelbase 2.55, wheels 0.95: a heavy trough between the wheels, its foot at 0.13, whose ends
//   rise as goose necks to the frame over the axle boxes; on it two pairs of coils; brake cylinders lie on both ends;
// - the tank from -0.70 to 0.62 with its gauge; the lockers behind the cab to -1.95 with two steps before them;
// - the handrails at 2.26, 2.80 along the lockers, bent down outside the sill at the hood's end, and the separate loops at
//   the corners of the beam.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { coil } from "./cd163.ts";
import { sweepZ } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { CAB_END, CAB_REAR, DOOR, HOOD_W, SILL, STEPS, W, WALK, pipe } from "./ns2200Body.ts";

export const PIVOT = 3.37, HALF_BASE = 1.275, WHEEL_R = 0.475;
const HALF = 7.005;
const BUFFER_Y = 1.0;
/** The buffer beam's face, half its width; the sill's end. */
const BEAM = 6.365, BEAM_W = 1.31;
const SILL_END = 6.1;

export interface Ns2200Under {
  sill: string;
  /** The skirts at the cab and at the hood's end, the cab end's apron. */
  skirt: string;
  apron: string;
  /** The beam and its foot. */
  beam: string;
  beamFoot: string;
  locker: string;
  rail: string;
}

// --- the bogies --------------------------------------------------------------------------------------

/** The trough in one piece between its outer and inner line [u, y], from z0 to z1 out on side s. */
function trough(m: MeshBuilder, xc: number, s: number, outer: ReadonlyArray<readonly [number, number]>, inner: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const P = (q: readonly [number, number], z: number): Vec3 => [xc + q[0], q[1], s * z];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets("bogie", [a, b, c, a, c, d], n);
  for (let i = 1; i < outer.length; i++) {
    const [a, b, c, d] = [outer[i - 1]!, outer[i]!, inner[i]!, inner[i - 1]!];
    quad(P(a, z1), P(b, z1), P(c, z1), P(d, z1), [0, 0, s]);
    quad(P(a, z0), P(b, z0), P(c, z0), P(d, z0), [0, 0, -s]);
    quad(P(a, z0), P(b, z0), P(b, z1), P(a, z1), [b[1] - a[1], a[0] - b[0], 0]);
    quad(P(d, z0), P(c, z0), P(c, z1), P(d, z1), [d[1] - c[1], c[0] - d[0], 0]);
  }
  for (const [i, k] of [[0, -1], [outer.length - 1, 1]] as const) quad(P(outer[i]!, z0), P(inner[i]!, z0), P(inner[i]!, z1), P(outer[i]!, z1), [k, 0, 0]);
}

function bogie(m: MeshBuilder, xc: number): void {
  const r = WHEEL_R, N = 20, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx, k = Math.sign(dx), axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9, false);
      for (const s of [-1, 1]) {
        const w = ngon(N, r, Math.PI / N, x, ay), [w0, w1] = side(s, 0.665, 0.8);
        m.sweep("tyre", "z", w, w0, w, w1);
        boss(m, "wheel", "z", ngon(12, r * 0.82, 0, x, ay), s * 0.79, s * 0.815);
        m.scope("axle box", () => {
          sweepZ(m, "bogie", [[x - 0.17, 0.32], [x + 0.17, 0.32], [x + 0.2, 0.6], [x + 0.12, 0.7], [x - 0.12, 0.7], [x - 0.2, 0.6]], side(s, 0.86, 1.13));
          boss(m, "boxCover", "z", ngon(12, 0.155, 0, x, ay), s * 1.12, s * 1.2);
          boss(m, "boxCover", "z", ngon(8, 0.09, 0, x, ay), s * 1.19, s * 1.265);
          // the horn guide outside the box and the tie under it
          sweepZ(m, "bogie", [[x + k * 0.21, 0.2], [x + k * 0.36, 0.2], [x + k * 0.36, 0.93], [x + k * 0.21, 0.93]], side(s, 0.95, 1.12));
          sweepZ(m, "bogie", [[x - 0.26, 0.21], [x + 0.26, 0.21], [x + 0.26, 0.275], [x - 0.26, 0.275]], side(s, 0.97, 1.1));
          block(m, "bogie", x - 0.12, x + 0.12, 0.69, 0.86, ...side(s, 0.94, 1.1));
        });
      }
      const motor = ngon(10, 0.33, 0, x - k * 0.5, 0.52);
      m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
      for (const s of [-1, 1]) block(m, "underframe", x + k * 0.51 - 0.04, x + k * 0.51 + 0.04, 0.3, 0.68, ...side(s, 0.68, 0.79));
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = side(s, 0.96, 1.1);
      sweepZ(m, "bogie", [[xc - 1.68, 0.84], [xc + 1.68, 0.84], [xc + 1.6, 0.985], [xc - 1.6, 0.985]], z);
      sweepZ(m, "bogie", [[xc - 0.86, 0.72], [xc + 0.86, 0.72], [xc + 0.86, 0.845], [xc - 0.86, 0.845]], side(s, 0.96, 1.2));
      for (const u of [-0.56, 0.56]) sweepZ(m, "bogie", [[xc + u - 0.2, 0.84], [xc + u + 0.2, 0.84], [xc + u + 0.2, 0.96], [xc + u - 0.2, 0.96]], side(s, 1.09, 1.17));
      // the dark inside behind the coils
      block(m, "underframe", xc - 0.86, xc + 0.86, 0.3, 0.73, ...side(s, 0.9, 0.95));
      m.scope("trough", () => {
        const outer: Array<[number, number]> = [[-1.21, 0.74], [-1.1, 0.72], [-1.04, 0.6], [-1.04, 0.32], [-0.97, 0.2], [-0.84, 0.135], [0.84, 0.135], [0.97, 0.2], [1.04, 0.32], [1.04, 0.6], [1.1, 0.72], [1.21, 0.74]];
        const inner: Array<[number, number]> = [[-1.19, 0.86], [-1.02, 0.905], [-0.86, 0.82], [-0.83, 0.55], [-0.82, 0.42], [-0.78, 0.37], [0.78, 0.37], [0.82, 0.42], [0.83, 0.55], [0.86, 0.82], [1.02, 0.905], [1.19, 0.86]];
        trough(m, xc, s, outer, inner, 1.09, 1.25);
        // the shelf the coils stand on, the bolts
        block(m, "bogie", xc - 0.8, xc + 0.8, 0.33, 0.369, ...side(s, 0.94, 1.1));
        for (const u of [-0.66, 0.66]) boss(m, "underframe", "z", ngon(6, 0.03, 0, xc + u, 0.25), s * 1.245, s * 1.262);
      });
      m.scope("coils", () => { for (const u of [-0.67, -0.44, 0.44, 0.67]) coil(m, "coil", xc + u, s * 1.1, 0.37, 0.72, 0.106, 3, 6); });
      m.scope("link", () => {
        m.rod("bogie", [xc - 0.3, 0.585, s * 1.08], [xc + 0.26, 0.585, s * 1.08], 0.05, 7);
        for (const u of [-0.24, 0.22]) block(m, "bogie", xc + u - 0.015, xc + u + 0.015, 0.36, 0.58, ...side(s, 1.05, 1.09));
      });
      m.scope("brake cylinders", () => {
        for (const k of [-1, 1]) {
          const y = 1.055, zc = s * 1.18, g = (q: number) => ngon(10, q, 0, zc, y), X = (u: number) => xc + k * u;
          m.sweep("cylinder", "x", g(0.095), X(1.08), g(0.13), X(1.15));
          m.sweep("cylinder", "x", g(0.13), X(1.149), g(0.13), X(1.42), false);
          m.sweep("cylinder", "x", g(0.13), X(1.419), g(0.075), X(1.49));
          m.rod("steel", [X(0.7), y, zc], [X(1.09), y, zc], 0.045, 6, false);
          block(m, "bogie", Math.min(X(0.66), X(0.74)), Math.max(X(0.66), X(0.74)), 0.94, y + 0.05, ...side(s, 1.1, 1.215));
        }
      });
    });
    for (const u of [-1.66, 1.66]) block(m, "bogie", xc + u - 0.05, xc + u + 0.05, 0.85, 0.97, -0.97, 0.97);
    block(m, "bogie", xc - 0.3, xc + 0.3, 0.45, 0.95, -0.91, 0.91);
  });
}

// --- plates bent over a surface ------------------------------------------------------------------------

/**
 * A plate `t` thick on a surface: columns between the edge points `lo` and `hi` [u, v], cut at the heights `cuts`,
 * with its back and its edges. A cut has to lie under or over a column's whole foot.
 */
function sheet(m: MeshBuilder, mat: string, at: (u: number, v: number, d: number) => Vec3, n: Vec3, lo: ReadonlyArray<readonly [number, number]>, hi: ReadonlyArray<readonly [number, number]>, t: number, cuts: readonly number[]): void {
  const face: Vec3[] = [], back: Vec3[] = [], foot: Vec3[] = [], head: Vec3[] = [];
  const quad = (o: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3) => o.push(a, b, c, a, c, d);
  const edge = (i: number): Array<readonly [number, number]> => {
    const a = lo[i]!, b = hi[i]!;
    return [a, ...cuts.filter((y) => y > a[1] + 1e-6 && y < b[1] - 1e-6).map((y): [number, number] => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]), b];
  };
  for (let i = 1; i < lo.length; i++) {
    const a = edge(i - 1), b = edge(i), k = Math.max(a.length, b.length);
    const p = (e: Array<readonly [number, number]>, j: number) => e[Math.max(0, j - (k - e.length))]!;
    for (let j = 1; j < k; j++) {
      const [q0, q1, q2, q3] = [p(a, j - 1), p(b, j - 1), p(b, j), p(a, j)];
      quad(face, at(q0[0], q0[1], 0), at(q1[0], q1[1], 0), at(q2[0], q2[1], 0), at(q3[0], q3[1], 0));
      quad(back, at(q0[0], q0[1], -t), at(q1[0], q1[1], -t), at(q2[0], q2[1], -t), at(q3[0], q3[1], -t));
    }
    const [l0, l1, h0, h1] = [lo[i - 1]!, lo[i]!, hi[i - 1]!, hi[i]!];
    quad(foot, at(l0[0], l0[1], 0), at(l1[0], l1[1], 0), at(l1[0], l1[1], -t), at(l0[0], l0[1], -t));
    quad(head, at(h0[0], h0[1], 0), at(h1[0], h1[1], 0), at(h1[0], h1[1], -t), at(h0[0], h0[1], -t));
  }
  m.facets(mat, face, n);
  m.facets("underframe", back, [-n[0], -n[1], -n[2]]);
  m.facets(mat, foot, [0, -1, 0]);
  m.facets(mat, head, [0, 1, 0]);
  for (const i of [0, lo.length - 1]) {
    const e = edge(i), o = edge(i === 0 ? 1 : lo.length - 2), wall: Vec3[] = [];
    for (let j = 1; j < e.length; j++) quad(wall, at(e[j - 1]![0], e[j - 1]![1], 0), at(e[j]![0], e[j]![1], 0), at(e[j]![0], e[j]![1], -t), at(e[j - 1]![0], e[j - 1]![1], -t));
    const p = at(e[0]![0], 1, 0), q = at(o[0]![0], 1, 0);
    m.facets(mat, wall, [p[0] - q[0], 0, p[2] - q[2]]);
  }
}

/** The skirts' fold: half the width at height y. */
const FOLD = 1.0, FOOT_W = 1.337, FOOT = 0.32;
const foldW = (y: number): number => (y >= FOLD ? W : W - ((FOLD - y) * (W - FOOT_W)) / (FOLD - FOOT));

/** The skirt under the cab: its end with the arch, the corners, the sides cut away over the bogie; the steps on the right. */
function cabSkirt(m: MeshBuilder, u: Ns2200Under): void {
  const c = 0.07, top = SILL;
  // across the end u runs as a share of the folded width, so that its edges follow the fold
  const end = (a: number, v: number, d: number): Vec3 => [-(CAB_END + d), v, a * (foldW(v) - c)];
  const zs = [-1, -0.62, -0.5, -0.4, 0.4, 0.5, 0.62, 1], ys = [FOOT, FOOT, 0.43, 0.53, 0.53, 0.43, FOOT, FOOT];
  m.scope("apron", () => sheet(m, u.apron, end, [-1, 0, 0], zs.map((z, i): [number, number] => [z, ys[i]!]), zs.map((z): [number, number] => [z, top]), 0.03, [FOLD]));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    m.facets(u.skirt, [[FOOT, FOLD], [FOLD, top]].flatMap(([y0, y1]): Vec3[] => {
      const a: Vec3 = [-CAB_END, y0!, s * (foldW(y0!) - c)], b: Vec3 = [-CAB_END + c, y0!, s * foldW(y0!)];
      const p: Vec3 = [-CAB_END, y1!, s * (foldW(y1!) - c)], q: Vec3 = [-CAB_END + c, y1!, s * foldW(y1!)];
      return [a, b, q, a, q, p];
    }), [-1, 0, s]);
    // its back between the backs of the two sheets, and its foot
    const e = (y: number): Vec3 => [-CAB_END + 0.03, y, s * (foldW(y) - c)], f = (y: number): Vec3 => [-CAB_END + c, y, s * (foldW(y) - 0.03)];
    m.facets("underframe", [e(FOOT), f(FOOT), f(FOLD), e(FOOT), f(FOLD), e(FOLD), e(FOLD), f(FOLD), f(top), e(FOLD), f(top), e(top)], [1, 0, -s]);
    const o0: Vec3 = [-CAB_END, FOOT, s * (foldW(FOOT) - c)], o1: Vec3 = [-CAB_END + c, FOOT, s * foldW(FOOT)];
    m.facets(u.skirt, [o0, o1, f(FOOT), o0, f(FOOT), e(FOOT)], [0, -1, 0]);
    const at = (x: number, v: number, d: number): Vec3 => [x, v, s * (foldW(v) + d)];
    const lo: Array<[number, number]> = [[-CAB_END + c, FOOT], [DOOR[0], FOOT], [DOOR[1], FOOT], [-5.55, 0.37], [-5.36, 0.54], [-5.17, 0.76], [-4.98, FOLD], [-4.8, 1.165], [-4.6, 1.215], [-4.45, SILL - 0.01]];
    sheet(m, u.skirt, at, [0, 0, s], lo, lo.map(([x]): [number, number] => [x, top]), 0.03, [FOLD]);
  });
  // the steps sunk under the driver's door: the dark well and the treads
  m.scope("steps", () => {
    const at = (x: number, v: number, d: number): Vec3 => [x, v, foldW(v) + d];
    const [a, b] = [DOOR[0] + 0.015, DOOR[1] - 0.015];
    const wells: ReadonlyArray<readonly [number, number]> = [[STEPS[0]!, 1.7], [STEPS[1]!, 1.44], [STEPS[2]!, STEPS[1]! - 0.035], [STEPS[3]!, STEPS[2]! - 0.035]];
    const pts: Vec3[] = [];
    for (const [y0, y1] of wells) for (const [p, q] of y0 < FOLD && y1 > FOLD ? [[y0, FOLD], [FOLD, y1]] : [[y0, y1]]) {
      const A = at(a, p!, 0.005), B = at(b, p!, 0.005), C = at(b, q!, 0.005), D = at(a, q!, 0.005);
      pts.push(A, B, C, A, C, D);
    }
    m.facets("well", pts, [0, 0, 1]);
    for (const y of STEPS) block(m, "steel", a, b, y - 0.03, y, foldW(y) - 0.02, foldW(y) + 0.035);
  });
}

/** The hood end's skirts: the sill's corner taken in, the fold below, the foot rising in a curve over the bogie. */
function hoodSkirt(m: MeshBuilder, u: Ns2200Under, s: number): void {
  const T = 5.92, taper = (x: number) => (x > T ? ((x - T) / (SILL_END - T)) * 0.09 : 0);
  const at = (x: number, v: number, d: number): Vec3 => [x, v, s * (foldW(v) + d - taper(x))];
  const lo: Array<[number, number]> = [[4.45, SILL - 0.01], [4.65, 1.215], [4.85, 1.16], [5.03, FOLD], [5.25, 0.73], [5.47, 0.48], [5.64, 0.36], [5.8, FOOT], [T, FOOT], [6.02, FOOT]];
  sheet(m, u.skirt, at, [0, 0, s], lo, lo.map(([x], i): [number, number] => [i === lo.length - 1 ? SILL_END : x, SILL]), 0.03, [FOLD]);
}

// --- the frame ----------------------------------------------------------------------------------------

function frame(m: MeshBuilder, u: Ns2200Under): void {
  m.scope("sill", () => {
    // counter-clockwise from above in (x, z), as the loft wants it
    const ring: Ring = [[-CAB_REAR - 0.1, W], [5.92, W], [SILL_END, W - 0.09], [SILL_END, -W + 0.09], [5.92, -W], [-CAB_REAR - 0.1, -W]];
    m.prism(u.sill, ring, SILL, WALK - 0.006, false);
    m.cap("deck", ring, WALK - 0.006);
    m.cap("underframe", ring, SILL, false);
  });
  m.scope("underframe", () => {
    block(m, "underframe", -6.3, 6.2, 1.12, SILL + 0.001, -0.62, 0.62);
    for (const s of [-1, 1]) block(m, "underframe", -2.0, 2.0, 1.03, SILL + 0.001, ...side(s, 0.6, 0.95));
    m.scope("tank", () => {
      block(m, "tank", -0.7, 0.62, 0.24, 1.06, -1.2, 1.2);
      for (const s of [-1, 1]) {
        for (const x of [-0.69, -0.04, 0.59]) block(m, "underframe", x, x + 0.02, 0.26, 1.04, ...side(s, 1.19, 1.212));
        block(m, "gauge", s * 0.16 - 0.022, s * 0.16 + 0.022, 0.3, 1.12, ...side(s, 1.2, 1.225));
        // the boxes hung under the sill beside it
        block(m, "tank", -1.02, -0.74, 0.98, SILL - 0.002, ...side(s, 1.0, 1.25));
        block(m, "tank", 0.72, 1.0, 1.0, SILL - 0.002, ...side(s, 1.0, 1.25));
      }
    });
    m.scope("reservoirs", () => {
      for (const x of [-1.38, 1.38]) for (const s of [-1, 1]) {
        const g = ngon(10, 0.19, 0, x, 0.64);
        m.sweep("cylinder", "z", g, s * 0.2, g, s * 1.05);
        block(m, "underframe", x - 0.03, x + 0.03, 0.8, 1.04, ...side(s, 0.6, 0.66));
      }
    });
  });
  m.scope("skirts", () => {
    m.scope("cab", () => cabSkirt(m, u));
    m.scope("hood", () => { for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => hoodSkirt(m, u, s)); });
  });
  m.scope("lockers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = side(s, HOOD_W + 0.004, W - 0.008), Z = s * (W - 0.004);
      block(m, u.locker, -CAB_REAR + 0.002, -1.95, WALK - 0.004, 1.895, ...z);
      block(m, "deck", -CAB_REAR + 0.002, -1.93, 1.896, 1.912, ...side(s, HOOD_W + 0.004, W));
      for (const x of [-3.15, -2.55]) block(m, "rubber", x, x + 0.014, WALK + 0.03, 1.88, ...side(s, W - 0.012, W - 0.005));
      for (const x of [-3.6, -3.3, -3.0, -2.7, -2.4, -2.1]) m.facets("rubber", [[x - 0.03, 1.76, Z], [x + 0.03, 1.76, Z], [x + 0.03, 1.82, Z], [x - 0.03, 1.76, Z], [x + 0.03, 1.82, Z], [x - 0.03, 1.82, Z]], [0, 0, s]);
      // two open steps up to it
      const t = side(s, HOOD_W + 0.01, 1.38);
      block(m, "deck", -1.94, -1.62, 1.83, 1.86, ...t);
      block(m, "deck", -1.94, -1.32, 1.6, 1.63, ...t);
      for (const zz of [HOOD_W + 0.01, 1.35]) {
        block(m, u.locker, -1.945, -1.6, 1.63, 1.83, ...side(s, zz, zz + 0.028));
        block(m, u.locker, -1.945, -1.3, WALK - 0.004, 1.6, ...side(s, zz, zz + 0.028));
      }
      block(m, "well", -1.94, -1.7, WALK, 1.6, ...side(s, HOOD_W + 0.04, 1.34));
    });
  });
}

function handrails(m: MeshBuilder, u: Ns2200Under): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    const y = 2.26, z = s * 1.42, k = s > 0 ? 0.2 : 0, P = (x: number, h: number, w: number): Vec3 => [x, h, s * w];
    // down from the cab along the locker, then level, at the hood's end round and down outside the sill
    pipe(m, u.rail, [
      P(-CAB_REAR, 2.8, 1.42), P(-2.05 + k, 2.8, 1.42), P(-1.62 + k, y, 1.42), P(5.52, y, 1.42), P(5.66, y - 0.03, 1.43), P(5.745, y - 0.12, 1.45),
      P(5.76, y - 0.24, 1.473), P(5.76, 1.04, 1.473), P(5.79, 0.96, 1.46), P(5.86, 0.93, 1.4),
    ], 0.02);
    for (const x of [5.5, 4.15, 2.8, 1.45, 0.1, -1.27]) {
      m.rod(u.rail, [x, WALK - 0.008, z], [x, y, z], 0.017, 6, false);
      m.loft(u.rail, ngon(6, 0.029, 0, x, z), WALK - 0.007, ngon(6, 0.029, 0, x, z), WALK + 0.13);
    }
    m.rod(u.rail, [-3.0 + k, 1.9, z], [-3.0 + k, 2.8, z], 0.017, 6, false);
    m.scope("corner loop", () => {
      pipe(m, u.rail, [P(6.16, 2.27, HOOD_W - 0.03), P(6.22, 2.29, 1.05), P(6.29, 2.27, 1.3), P(6.325, 2.18, 1.41), P(6.33, 2.06, 1.44), P(6.33, 1.05, 1.44), P(6.335, 0.95, 1.4), P(6.335, 0.92, 1.29)], 0.02);
      // the post up to it from its black socket on the beam's ear
      m.rod(u.rail, [6.325, 1.6, s * 1.2], [6.27, 2.275, s * 1.2], 0.017, 6, false);
      block(m, "bufferBlack", 6.29, 6.36, 1.495, 1.63, ...side(s, 1.15, 1.25));
    });
  });
}

// --- the ends ------------------------------------------------------------------------------------------

/** The hood end's buffer beam: the plate with the arch in its foot and an ear at each corner; the steps behind its ends. */
function beam(m: MeshBuilder, u: Ns2200Under): void {
  const zs = [-BEAM_W, -0.84, -0.7, -0.55, 0.55, 0.7, 0.84, BEAM_W], ys = [0.31, 0.31, 0.46, 0.555, 0.555, 0.46, 0.31, 0.31], split = 0.72;
  const at = (z: number, v: number, d: number): Vec3 => [BEAM + d, v, z];
  m.scope("foot", () => sheet(m, u.beamFoot, at, [1, 0, 0], zs.map((z, i): [number, number] => [z, ys[i]!]), zs.map((z): [number, number] => [z, split]), 0.04, []));
  m.scope("plate", () => {
    const top: ReadonlyArray<readonly [number, number]> = [[-BEAM_W, 1.505], [-1.1, 1.505], [-1.04, 1.42], [1.04, 1.42], [1.1, 1.505], [BEAM_W, 1.505]];
    sheet(m, u.beam, at, [1, 0, 0], top.map(([z]): [number, number] => [z, split]), top, 0.04, []);
    for (const s of [-1, 1]) m.facets("rubber", [[0.76, 1.3], [0.93, 1.3], [0.93, 1.35], [0.76, 1.3], [0.93, 1.35], [0.76, 1.35]].map(([z, y]): Vec3 => [BEAM + 0.004, y!, s * z!]), [1, 0, 0]);
  });
  m.scope("steps", () => {
    block(m, "underframe", SILL_END - 0.02, BEAM - 0.045, 0.75, WALK - 0.01, -0.95, 0.95);
    block(m, "underframe", SILL_END - 0.06, BEAM - 0.045, 0.6, 0.76, -0.55, 0.55);
    for (const s of [-1, 1]) for (const y of [1.08, 0.76, 0.44]) block(m, "steel", SILL_END - 0.12, BEAM - 0.045, y - 0.03, y, ...side(s, 0.96, 1.285));
  });
}

/** Buffers, coupling, brake hoses and the jumper with its cable at end e, on the plate at |x| = f. */
function draft(m: MeshBuilder, e: number, f: number, u: Ns2200Under): void {
  const y = BUFFER_Y, P = (x: number, h: number, z: number): Vec3 => [e * (f + x), h, -e * z];
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.875, g = (r: number, n = 12) => ngon(n, r, 0, z, y);
      block(m, "bufferBlack", Math.min(e * f, e * (f + 0.03)), Math.max(e * f, e * (f + 0.03)), y - 0.16, y + 0.16, z - 0.16, z + 0.16);
      boss(m, "bufferBlack", "x", g(0.125), e * (f + 0.02), e * (HALF - 0.24));
      m.sweep("steel", "x", g(0.085, 8), e * (HALF - 0.25), g(0.085, 8), e * (HALF - 0.05), false);
      m.sweep("bufferBlack", "x", g(0.205, 18), e * (HALF - 0.055), g(0.232, 18), e * (HALF - 0.03));
      m.sweep("bufferFace", "x", g(0.232, 18), e * (HALF - 0.0301), g(0.21, 18), e * (HALF - 0.006), false);
      m.sweep("bufferFace", "x", g(0.21, 18), e * (HALF - 0.0061), g(0.09, 18), e * HALF);
    });
  });
  m.scope("coupling", () => {
    block(m, "bogie", Math.min(e * f, e * (f + 0.04)), Math.max(e * f, e * (f + 0.04)), y - 0.16, y + 0.12, -0.12, 0.12);
    m.rod("hook", P(0.03, y, 0), P(0.27, y, 0), 0.06, 6);
    m.rod("hook", P(0.25, y - 0.01, 0), P(0.31, y + 0.11, 0), 0.05, 6);
    for (const z of [-0.08, 0.08]) { m.rod("hook", P(0.2, y - 0.02, z), P(0.21, 0.68, z), 0.022, 5); m.rod("hook", P(0.21, 0.68, z), P(0.2, 0.47, z * 0.5), 0.018, 5); }
    m.rod("hook", P(0.21, 0.68, -0.13), P(0.21, 0.68, 0.13), 0.032, 6);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.4;
      m.rod(u.beam, P(-0.01, 1.05, z), P(0.1, 1.05, z), 0.035, 6);
      m.rod("hoseRed", P(0.08, 1.07, z + s * 0.05), P(0.08, 1.19, z + s * 0.06), 0.011, 4);
      pipe(m, "rubber", [P(0.09, 1.05, z), P(0.14, 0.94, z + s * 0.01), P(0.15, 0.72, z), P(0.13, 0.56, z - s * 0.06), P(0.07, 0.47, z - s * 0.12)], 0.028, 5);
    }
    // the one between the headlamps, hung across to the beam
    const x = e > 0 ? 0.03 : 0;
    m.rod("hoseEnd", P(x - 0.03, 1.72, -0.03), P(x + 0.09, 1.72, -0.03), 0.035, 6);
    m.rod("hoseRed", P(x + 0.06, 1.73, 0.03), P(x + 0.06, 1.86, 0.03), 0.011, 4);
    pipe(m, "rubber", [P(x + 0.07, 1.72, -0.03), P(x + 0.12, 1.66, -0.07), P(x + 0.13, 1.5, -0.13), P(x + 0.09, 1.34, -0.2), P(0.05, 1.27, -0.25), P(0, 1.26, -0.27)], 0.026, 5);
  });
  // the jumper at the viewer's right, its cable hanging in a loop
  m.scope("jumper", () => {
    const g = (r: number, h: number): Ring => ngon(12, r, 0, -e * 1.07, h);
    m.sweep("bufferBlack", "x", g(0.13, 1.23), e * (f - 0.005), g(0.13, 1.23), e * (f + 0.1));
    m.sweep("bufferBlack", "x", g(0.09, 1.23), e * (f + 0.1), g(0.105, 1.23), e * (f + 0.17));
    m.rod("bufferBlack", P(0.1, 1.18, 1.0), P(0.12, 0.98, 0.96), 0.055, 7);
    m.rod(u.beam, P(-0.01, 0.92, 1.17), P(0.07, 0.86, 1.17), 0.045, 6);
    pipe(m, "cable", [P(0.12, 0.99, 0.96), P(0.14, 0.7, 0.94), P(0.14, 0.42, 0.97), P(0.13, 0.29, 1.05), P(0.12, 0.31, 1.13), P(0.1, 0.5, 1.18), P(0.06, 0.85, 1.17)], 0.024, 5);
  });
}

/** Everything under the cab and the hood; the bogies turn. */
export function ns2200Under(m: MeshBuilder, u: Ns2200Under): void {
  m.scope("frame", () => frame(m, u));
  m.scope("handrails", () => handrails(m, u));
  m.scope("hood end", () => { m.scope("beam", () => beam(m, u)); draft(m, 1, BEAM, u); });
  m.scope("cab end", () => draft(m, -1, CAB_END, u));
  m.scope("bogies", () => {
    m.scope("front bogie", () => m.bogie(() => bogie(m, PIVOT)));
    m.scope("rear bogie", () => m.bogie(() => bogie(m, -PIVOT)));
  });
}
