// The FIAT bogie of Indian Railways' LHB coach (inLhbCoach.ts): a welded frame bent like a gull's wings, high over the
// axle boxes and low between them, the body on a pair of nested coils standing in the dip, a coil over each axle box's arm,
// an upright damper and a long level yaw damper whose other end hangs on a V-shaped bracket from the body.
//
// Measured on the Howrah - Barmer coach (assets/ir-lhb-coach, 355 px/m on the 2.56 m wheelbase) and the Tejas' right bogie:
// - the dip's pan from 0.27 m over the rail, 0.7 m long; the frame 0.24 m deep, its arms' top 0.92
// - the body's coils 0.56 m across their stack at the pivot, 0.55 - 0.84, a flanged beam 1.1 m long over them
// - the V 0.62 m wide at the body's foot, its point 0.8 m from the pivot toward the car's middle, 0.55 over the rail
// - the yaw damper at 0.62 from there to 0.4 m beyond the pivot, the upright damper beside its end
// The wheels are published at 915 mm.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import type { Pt } from "./sliceLoft.ts";

export const WHEEL_R = 0.4575;
export const WHEELBASE = 2.56;
/** Where the body's bracket meets the yaw damper: from the pivot toward the car's middle, and its height. */
export const YAW = { x: 0.8, y: 0.62, z: 1.385 } as const;

/** One side of the bogie at xc on side s; `mid` (+1 or -1) is the direction in x toward the car's middle. */
function bogieSide(m: MeshBuilder, xc: number, s: number, mid: number): void {
  const half = WHEELBASE / 2;
  const prism = (mat: string, pts: readonly Pt[], z0: number, z1: number): void => { const ring = pts.map(([u, y]): Pt => [xc + u, y]), [a, q] = side(s, z0, z1); m.sweep(mat, "z", ring, a, ring, q); };
  const bar = (mat: string, a: number, q: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, xc + Math.min(a, q), xc + Math.max(a, q), y0, y1, ...side(s, z0, z1));
  const drum = (mat: string, u: number, y: number, r: number, z0: number, z1: number, n: number): void => prism(mat, ngon(n, r, Math.PI / n, u, y).map(([a, b]): Pt => [a, b]), z0, z1);
  m.scope("side frame", () => {
    // the dip, then on each side the rise, the arm over the axle and its end falling away
    prism("bogie", [[-0.36, 0.27], [0.36, 0.27], [0.4, 0.5], [-0.4, 0.5]], 0.9, 1.12);
    for (const k of [-1, 1]) {
      prism("bogie", [[k * 0.36, 0.27], [k * 0.88, 0.6], [k * 0.78, 0.86], [k * 0.4, 0.5]], 0.9, 1.12);
      prism("bogie", [[k * 0.88, 0.6], [k * 1.06, 0.74], [k * 1.06, 0.93], [k * 0.78, 0.86]], 0.9, 1.12);
      prism("bogie", [[k * 1.06, 0.8], [k * 1.52, 0.8], [k * 1.46, 0.93], [k * 1.06, 0.93]], 0.9, 1.12);
      prism("bogie", [[k * 1.52, 0.8], [k * 1.74, 0.62], [k * 1.74, 0.76], [k * 1.6, 0.9], [k * 1.46, 0.93]], 0.92, 1.1);
      // the bush the arm swings on, seen as a round boss on the rise
      drum("bogieLight", k * 0.72, 0.52, 0.085, 1.12, 1.17, 8);
    }
    // the ribs on the pan
    for (const u of [-0.2, 0.2]) bar("bogieLight", u - 0.02, u + 0.02, 0.29, 0.5, 1.12, 1.15);
  });
  for (const k of [-1, 1])
    m.scope(k < 0 ? "axle box 1" : "axle box 2", () => {
      const u = k * half;
      prism("bogieLight", [[u - k * 0.02, 0.33], [k * 0.7, 0.42], [k * 0.7, 0.58], [u - k * 0.02, 0.6]], 0.98, 1.14);
      drum("bogieLight", u, WHEEL_R, 0.175, 0.88, 1.17, 8);
      drum("axleCap", u, WHEEL_R, 0.13, 1.17, 1.23, 10);
      drum("bogie", u, WHEEL_R, 0.05, 1.23, 1.245, 6);
      // the coil over the box under its cup
      coil(m, "spring", xc + u - k * 0.04, s * 1.05, 0.6, 0.8, 0.15, 2, 8);
      bar("bogieLight", u - 0.2, u + 0.14, 0.585, 0.62, 0.96, 1.2);
      // its damper outside the axle
      post(m, "damper", xc + u + k * 0.24, s * 1.16, 0.042, 0.42, 0.66, 6);
      post(m, "bogieLight", xc + u + k * 0.24, s * 1.16, 0.055, 0.66, 0.84, 6);
      bar("bogie", u + k * 0.1, u + k * 0.28, 0.38, 0.43, 1.06, 1.2);
    });
  m.scope("bolster springs", () => {
    const Z = s * 1.05;
    post(m, "rubberPad", xc, Z, 0.27, 0.5, 0.56, 10);
    coil(m, "spring", xc, Z, 0.56, 0.82, 0.25, 3, 10);
    post(m, "rubberPad", xc, Z, 0.25, 0.82, 0.86, 10);
    // the bolster's flanged end over them, its ribs
    bar("bogieLight", -0.55, 0.55, 0.86, 0.885, 0.9, 1.3);
    bar("bogie", -0.5, 0.5, 0.885, 0.955, 0.9, 1.24);
    bar("bogieLight", -0.55, 0.55, 0.955, 0.975, 0.9, 1.3);
    for (const u of [-0.4, -0.13, 0.13, 0.4]) bar("bogieLight", u - 0.012, u + 0.012, 0.885, 0.955, 1.24, 1.29);
  });
  m.scope("dampers", () => {
    const x = xc - mid * 0.47, z = s * 1.24;
    post(m, "damper", x, z, 0.05, 0.36, 0.64, 8);
    post(m, "bogieLight", x, z, 0.066, 0.64, 0.86, 8);
    block(m, "bogie", x - 0.07, x + 0.07, 0.31, 0.36, ...side(s, 1.1, 1.31));
    // the yaw damper, its near end on a bracket of the frame
    const [u0, u1] = [xc + mid * (YAW.x - 0.06), xc - mid * 0.3], w = s * YAW.z;
    const q = u0 + (u1 - u0) * 0.62;
    m.rod("damper", [u0, YAW.y, w], [q, YAW.y - 0.01, w], 0.062, 8);
    m.rod("bogieLight", [q, YAW.y - 0.01, w], [u1, YAW.y - 0.02, w], 0.035, 7);
    const a = u1 - mid * 0.1;
    block(m, "bogieLight", Math.min(u1 + mid * 0.03, a), Math.max(u1 + mid * 0.03, a), YAW.y - 0.1, YAW.y + 0.06, ...side(s, 1.1, YAW.z + 0.05));
  });
}

/** An upright round post of n sides, both ends closed. */
export function post(m: MeshBuilder, mat: string, x: number, z: number, r: number, y0: number, y1: number, n: number): void {
  const ring = ngon(n, r, Math.PI / n, x, z);
  m.prism(mat, ring, y0, y1);
  m.cap(mat, ring, y0, false);
}

/** An upright prism with both its ends, whichever way its outline (x, z) winds. */
export function upright(m: MeshBuilder, mat: string, outline: readonly Pt[], y0: number, y1: number): void {
  let area = 0;
  outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]!; area += p[0] * q[1] - q[0] * p[1]; });
  const ring = area > 0 ? outline.map((_, i) => outline[outline.length - 1 - i]!) : [...outline];
  m.prism(mat, ring, y0, y1);
  m.cap(mat, ring, y0, false);
}

/** The whole bogie round x = xc. */
export function fiatBogie(m: MeshBuilder, xc: number): void {
  const half = WHEELBASE / 2, mid = xc > 0 ? -1 : 1;
  for (const k of [-1, 1]) m.scope("wheelset", () => {
    // on a flat of the tread
    const x = xc + k * half, y = WHEEL_R * Math.cos(Math.PI / 24), axle = ngon(8, 0.085, 0, x, y);
    m.sweep("bogie", "z", axle, -0.95, axle, 0.95, false);
    for (const s of [1, -1]) {
      const tyre = ngon(24, WHEEL_R, Math.PI / 24, x, y), [a, q] = side(s, 0.665, 0.8);
      m.sweep("wheelRim", "z", tyre, a, tyre, q);
      const web = ngon(14, WHEEL_R * 0.86, 0, x, y).map(([u, h]): Vec3 => [u, h, s * 0.803]);
      m.facets("wheelDark", web.slice(1, -1).flatMap((v, i) => [web[0]!, v, web[i + 2]!]), [0, 0, s]);
      // the brake disc inside it
      const disc = ngon(10, 0.32, 0, x, y), [c0, c1] = side(s, 0.3, 0.41);
      m.sweep("axleCap", "z", disc, c0, disc, c1);
    }
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "side 1" : "side 2", () => bogieSide(m, xc, s, mid));
  m.scope("cross members", () => {
    for (const k of [-1, 1]) {
      const tube = ngon(8, 0.085, 0, xc + k * 0.3, 0.42);
      m.sweep("bogie", "z", tube, -0.92, tube, 0.92, false);
    }
    block(m, "bogie", xc - 0.34, xc + 0.34, 0.7, 0.955, -0.9, 0.9);
  });
}

/** The brackets on the body's foot that hold the yaw dampers: a V on each side of each bogie, toward the car's middle. */
export function yawBrackets(m: MeshBuilder, pivots: readonly number[], top: number): void {
  for (const xc of pivots) for (const s of [1, -1]) {
    const mid = xc > 0 ? -1 : 1, x = xc + mid * YAW.x, [z0, z1] = side(s, YAW.z - 0.03, YAW.z + 0.07);
    for (const k of [-1, 1]) {
      const leg: Pt[] = [[x + k * 0.03, YAW.y - 0.02], [x + k * 0.3, top], [x + k * 0.17, top], [x - k * 0.03, YAW.y + 0.1]];
      m.sweep("bracket", "z", leg, k > 0 ? z0 : z0 + 0.004, leg, k > 0 ? z1 : z1 - 0.004);
    }
    block(m, "bracket", x - 0.075, x + 0.075, YAW.y - 0.11, YAW.y + 0.07, ...side(s, YAW.z - 0.05, YAW.z + 0.085));
  }
}
