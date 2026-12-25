// What the Renfe 252 runs on (es252.ts): the bogies and the transformer's tank, measured on 252 066 and 064 through
// their fitted cameras (assets/renfe-252/SOURCES.md). Outside the 1.25 m wheels each axle hangs in a cast plate with
// two coil springs, the outer one low on its foot, the inner one high; between the axles a low carrier under a pair of
// large springs reaching to the body (0.47 - 1.0 up); the body's grey brackets hang down beside them with the yaw
// damper. The tank fills the space between the bogies, upright to 0.64 and drawn in below.
// The published 10.5 m pivots and 3.0 m wheelbase stand (the photographs give 10.3 +- 0.2).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { sweepZ } from "./czElectricKit.ts";
import { boss } from "./cd130Body.ts";
import { block, side } from "./vehicleParts.ts";

export const BOGIE = { x: 5.25, half: 1.5, R: 0.625 } as const;
/** The body's floor over the bogies. */
const FLOOR = 1.0;

/** A coil spring: a dark core with the wire's turns standing off it on the half turned outward (side s). */
function coil(m: MeshBuilder, mat: string, x: number, s: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const pitch = (y1 - y0) / turns, at = (i: number, k: number, y: number): Vec3 => { const a = (Math.PI * i) / 4; return [x + r * k * Math.cos(a), y, s * (z + r * k * Math.sin(a))]; };
  m.prism("springCore", ngon(6, r * 0.8, 0, x, s * z), y0, y1, false);
  for (let j = 0; j < 4; j++) {
    const t: Vec3[] = [];
    for (let i = 0; i < turns; i++) {
      const u = y0 + pitch * (i + 0.03), v = y0 + pitch * (i + 0.45), w = y0 + pitch * (i + 0.87);
      for (const q of [[at(j, 0.78, u), at(j + 1, 0.78, u), at(j + 1, 1, v), at(j, 1, v)], [at(j, 1, v), at(j + 1, 1, v), at(j + 1, 0.78, w), at(j, 0.78, w)]]) t.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
    }
    const a = (Math.PI * (j + 0.5)) / 4;
    m.facets(mat, t, [Math.cos(a), 0, s * Math.sin(a)]);
  }
}

function bogie(m: MeshBuilder, e: number): void {
  const xc = e * BOGIE.x, R = BOGIE.R, N = 18, ay = R * Math.cos(Math.PI / N);
  const bx = (mat: string, u0: number, u1: number, y0: number, y1: number, z: [number, number]): void => block(m, mat, Math.min(xc + e * u0, xc + e * u1), Math.max(xc + e * u0, xc + e * u1), y0, y1, z[0], z[1]);
  const P = (q: readonly Pt[]): Ring => q.map((p): [number, number] => [xc + e * p[0], p[1]]);
  // eighteen sides stand on a flat with no turn (N = 2 mod 4)
  m.bogie(() => {
    for (const u of [-BOGIE.half, BOGIE.half])
      m.scope("wheelset", () => {
        const x = xc + e * u, axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("bogie", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(N, R, 0, x, ay), side(s, 0.665, 0.8));
          sweepZ(m, "wheel", ngon(12, R * 0.86, 0, x, ay), side(s, 0.795, 0.815));
        }
      });
    for (const u of [-BOGIE.half, BOGIE.half]) {
      const k = Math.sign(u);
      // offsets from the axle, k toward the bogie's end
      const A = (q: readonly Pt[]): Ring => P(q.map((p): Pt => [u + k * p[0], ay + p[1]]));
      for (const s of [-1, 1])
        m.scope("axle box", () => {
          const z = side(s, 1.0, 1.13);
          sweepZ(m, "cast", A([[0.12, -0.05], [0.32, 0.3], [0.17, 0.33], [-0.08, 0.12]]), z);
          sweepZ(m, "cast", A([[0.2, 0.02], [0.02, -0.16], [0.26, -0.45], [0.42, -0.42]]), z);
          sweepZ(m, "cast", A([[0.05, -0.1], [-0.08, 0.12], [-0.52, -0.24], [-0.42, -0.36]]), z);
          const hub = ngon(10, 0.2, 0, xc + e * u, ay);
          boss(m, "cast", "z", hub, s * 0.82, s * 1.2);
          boss(m, "axleCap", "z", ngon(8, 0.115, 0, xc + e * u, ay), s * 1.195, s * 1.25);
          // the outer spring on its foot, the inner one higher over the carrier
          bx("cast", u + k * 0.28, u + k * 0.62, ay - 0.47, ay - 0.4, side(s, 0.98, 1.3));
          coil(m, "spring", xc + e * (u + k * 0.44), s, 1.17, ay - 0.4, 0.8, 0.125, 5);
          bx("cast", u + k * 0.27, u + k * 0.61, 0.8, 0.86, side(s, 0.98, 1.31));
          bx("cast", u - k * 0.62, u - k * 0.28, 0.46, 0.51, side(s, 1.0, 1.31));
          coil(m, "spring", xc + e * (u - k * 0.45), s, 1.17, 0.51, 0.88, 0.12, 4);
          // the bracket and upright damper at the bogie's end
          bx("bogie", u + k * 0.68, u + k * 0.73, 0.36, 0.95, side(s, 1.0, 1.3));
          m.rod("bogie", [xc + e * (u + k * 0.64), 0.34, s * 1.29], [xc + e * (u + k * 0.6), 0.93, s * 1.29], 0.035, 5);
        });
    }
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        bx("bogie", -2.24, 2.24, 0.84, 0.97, side(s, 0.86, 1.2));
        bx("bogie", -0.95, 0.95, 0.5, 0.86, side(s, 0.86, 1.02));
        // the low carrier between the axle plates, its ends drawn up
        const z = side(s, 1.02, 1.36);
        sweepZ(m, "cast", P([[-0.72, 0.29], [0.72, 0.29], [0.62, 0.46], [-0.62, 0.46]]), z);
        sweepZ(m, "cast", P([[0.72, 0.29], [1.04, 0.25], [1.06, 0.36], [0.62, 0.46]]), side(s, 1.02, 1.24));
        sweepZ(m, "cast", P([[-1.04, 0.25], [-0.72, 0.29], [-0.62, 0.46], [-1.06, 0.36]]), side(s, 1.02, 1.24));
        // the pair of large springs in their seat
        bx("cast", -0.36, 0.36, 0.455, 0.5, side(s, 1.02, 1.42));
        for (const u of [-0.172, 0.172]) coil(m, "springPale", xc + e * u, s, 1.255, 0.5, FLOOR, 0.16, 6);
        // the upright damper beside them
        m.rod("bogie", [xc + e * 0.46, 0.46, s * 1.32], [xc + e * 0.46, 0.76, s * 1.32], 0.05, 6);
        m.rod("steel", [xc + e * 0.46, 0.76, s * 1.32], [xc + e * 0.46, FLOOR, s * 1.32], 0.028, 5);
      }
      for (const u of [-2.18, 2.18]) bx("bogie", u - 0.06, u + 0.06, 0.6, 0.94, [-0.9, 0.9]);
      bx("bogie", -0.55, 0.55, 0.4, 0.92, [-0.87, 0.87]);
    });
  });
}

/** What hangs from the floor beside a bogie. */
function hangers(m: MeshBuilder, e: number): void {
  const xc = e * BOGIE.x;
  const P = (q: readonly Pt[]): Ring => q.map((p): [number, number] => [xc + e * p[0], p[1]]);
  for (const s of [-1, 1]) {
    // the grey bracket tapering down ahead of the springs, the other one with the yaw damper
    sweepZ(m, "skirt", P([[0.62, 0.56], [0.76, 0.56], [0.88, FLOOR + 0.01], [0.52, FLOOR + 0.01]]), side(s, 1.38, 1.46));
    sweepZ(m, "skirt", P([[-1.62, 0.58], [-1.48, 0.58], [-1.36, FLOOR + 0.01], [-1.72, FLOOR + 0.01]]), side(s, 1.38, 1.46));
    m.scope("yaw damper", () => {
      const z = s * 1.4, x = (u: number): number => xc + e * u;
      m.rod("damper", [x(-0.8), 0.83, z], [x(-1.18), 0.83, z], 0.062, 8);
      m.rod("steel", [x(-1.18), 0.83, z], [x(-1.5), 0.83, z], 0.03, 6);
      m.rod("steel", [x(-0.52), 0.83, z], [x(-0.8), 0.83, z], 0.04, 6);
      block(m, "bogie", Math.min(x(-0.6), x(-0.5)), Math.max(x(-0.6), x(-0.5)), 0.44, 0.9, ...side(s, 1.3, 1.43));
    });
    m.scope("ladder", () => {
      const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      for (const x of [7.02, 7.32]) block(m, "steel", ...X(x, x + 0.03), 0.4, FLOOR - 0.08, ...side(s, 1.4, 1.44));
      for (const y of [0.4, 0.68]) block(m, "tread", ...X(7.0, 7.37), y, y + 0.03, ...side(s, 1.3, 1.46));
    });
  }
}

export function es252Under(m: MeshBuilder): void {
  m.scope("floor", () => {
    block(m, "underframe", -9.1, 9.1, FLOOR - 0.06, FLOOR + 0.12, -1.3, 1.3);
    m.facets("underframe", [[-5.9, FLOOR, -1.5], [5.9, FLOOR, -1.5], [5.9, FLOOR, 1.5], [-5.9, FLOOR, -1.5], [5.9, FLOOR, 1.5], [-5.9, FLOOR, 1.5]], [0, -1, 0]);
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front bogie" : "rear bogie", () => {
      bogie(m, e);
      m.scope("hangers", () => hangers(m, e));
    });
  m.scope("transformer tank", () => {
    // each side's half; the one turned round is the other
    const half = (): void => {
      const q: Ring = [[0, 0.32], [1.16, 0.32], [1.42, 0.64], [1.42, FLOOR - 0.005], [0, FLOOR - 0.005]];
      m.sweep("tank", "x", q, -2.29, q, 2.69);
      for (const x of [-1.2, 1.62]) m.facets("seam", [[x, 0.645, 1.423], [x + 0.014, 0.645, 1.423], [x + 0.014, 0.985, 1.423], [x, 0.645, 1.423], [x + 0.014, 0.985, 1.423], [x, 0.985, 1.423]], [0, 0, 1]);
      block(m, "underframe", -3.05, -2.35, 0.5, FLOOR, 0.3, 1.15);
      block(m, "bogie", 2.78, 3.1, 0.62, FLOOR, 0.3, 1.25);
    };
    m.scope("right", half);
    m.scope("left", () => m.turned(0, half));
  });
}
