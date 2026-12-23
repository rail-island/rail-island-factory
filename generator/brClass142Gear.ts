// The running gear, the underframe and the roof of the British Rail Class 142 "Pacer"
// (brClass142.ts): two long-travel axles 9.0 m apart, each side of each on two coil springs with
// their dampers over a low cradle; between them the deep channel of the underframe with the
// engine, the exhaust and the reservoirs under it; cabinets at both ends; the roof pod with its
// combs of slots. Positions along the car (source x, 0 at the inner end wall) from
// photo-142080-at-cardiff-central (its right side at 70 to 100 px/m) and photo-142075 at
// Treforest. The far side is not photographed: the left side repeats the right. No `node:` imports.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Coach, Pt } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";

const box = (m: MeshBuilder, mat: string, xa: number, xb: number, y0: number, y1: number, z: [number, number]): void =>
  block(m, mat, Math.min(xa, xb), Math.max(xa, xb), y0, y1, z[0], z[1]);

/** A cylinder along x between xa and xb about (z, y). */
const barrel = (m: MeshBuilder, mat: string, xa: number, xb: number, y: number, z: number, r: number, n = 10): void => {
  const ring = ngon(n, r, Math.PI / n, z, y);
  m.sweep(mat, "x", ring, Math.min(xa, xb), ring, Math.max(xa, xb));
};

/** A plate of side elevation `poly` (model x, y), between two z. */
const plate = (m: MeshBuilder, mat: string, poly: Pt[], z: [number, number]): void => m.sweep(mat, "z", poly, z[0], poly, z[1]);

/**
 * One axle at model x `x`; `out` is the way to the car's nearer end. On each side the axle box in
 * its cradle, a coil spring either side of it up to the frame, two upright dampers before the
 * springs, the guide post and the crank between them, and the brake blocks on the tread.
 */
export function axle142(c: Coach, x: number, out: number, r: number, top: number): void {
  const m = c.m;
  const ay = r * Math.cos(Math.PI / 24);
  const X = (d: number): number => x + out * d;
  m.scope("wheelset", () => c.wheelset(x, r));
  m.scope("suspension", () => {
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left" : "right", () => {
        m.scope("axle box", () => {
          box(m, "gear", X(-0.17), X(0.17), ay - 0.15, ay + 0.17, side(s, 0.86, 1.08));
          const cap = ngon(8, 0.1, Math.PI / 8, x, ay);
          const [z0, z1] = side(s, 1.08, 1.115);
          m.sweep("gearLight", "z", cap, z0, cap, z1);
        });
        m.scope("cradle", () => {
          // a low trough under the box, its ends turned up under the springs
          plate(m, "gear", [[X(-0.74), 0.36], [X(-0.62), 0.24], [X(0.66), 0.24], [X(0.78), 0.36], [X(0.78), 0.42], [X(-0.74), 0.42]], side(s, 0.88, 1.1));
          box(m, "underframe", X(-0.3), X(0.34), 0.19, 0.24, side(s, 0.92, 1.06));
        });
        m.scope("spring", () => { for (const d of [-0.52, 0.55]) coil(m, "spring", X(d), s * 0.985, 0.42, top - 0.05, 0.145, 5, 8); });
        m.scope("spring seat", () => { for (const d of [-0.52, 0.55]) box(m, "gear", X(d) - 0.17, X(d) + 0.17, top - 0.05, top, side(s, 0.82, 1.14)); });
        m.scope("damper", () => {
          for (const d of [-0.28, 0.26]) {
            m.prism("gearLight", ngon(8, 0.05, Math.PI / 8, X(d), s * 1.1), 0.44, 0.72);
            m.prism("steel", ngon(6, 0.026, 0, X(d), s * 1.1), 0.72, top);
            box(m, "gear", X(d) - 0.05, X(d) + 0.05, 0.36, 0.44, side(s, 1.02, 1.15));
          }
        });
        m.scope("guide post", () => box(m, "gear", X(0.32), X(0.4), 0.42, top, side(s, 0.98, 1.14)));
        m.scope("crank", () => plate(m, "gearLight", [[X(-0.2), 0.42], [X(0.08), 0.42], [X(0.1), 0.66], [X(0.02), 0.72], [X(-0.06), 0.62]], side(s, 1.085, 1.12)));
        m.scope("brakes", () => {
          for (const d of [-1, 1]) {
            const xb = x + d * (r + 0.05);
            box(m, "underframe", xb - 0.045, xb + 0.045, ay - 0.15, ay + 0.15, side(s, 0.67, 0.8));
            box(m, "underframe", xb - 0.03, xb + 0.03, ay + 0.15, top, side(s, 0.7, 0.75));
          }
          m.rod("gearLight", [X(0.62), 0.33, s * 0.86], [X(-0.6), 0.3, s * 0.86], 0.018, 6);
        });
      });
  });
}

/** Everything under the floor but the axles: X maps source x to model x, `B` the body's foot, `L` the body's length. */
export function underframe142(m: MeshBuilder, X: (x: number) => number, B: number, L: number): void {
  const top = B + 0.005;
  m.scope("solebars", () => { for (const s of [-1, 1]) box(m, "underframe", X(0.06), X(L - 0.62), 0.86, top, side(s, 1.0, 1.1)); });
  m.scope("spine", () => {
    box(m, "underframe", X(0.1), X(2.2), 0.6, top, [-0.56, 0.56]);
    box(m, "underframe", X(3.9), X(11.2), 0.66, top, [-0.6, 0.6]);
    box(m, "underframe", X(12.9), X(L - 0.62), 0.6, top, [-0.56, 0.56]);
  });
  m.scope("engine", () => {
    // the horizontal engine and its gearbox, hung low between the frames
    box(m, "engine", X(5.1), X(7.5), 0.3, 0.72, [-0.82, 0.82]);
    box(m, "engine", X(7.5), X(8.4), 0.36, 0.72, [-0.42, 0.42]);
    for (const s of [-1, 1]) for (const d of [5.5, 6.1, 6.7]) box(m, "gear", X(d), X(d + 0.34), 0.36, 0.64, side(s, 0.82, 0.88));
  });
  m.scope("final drive", () => barrel(m, "gear", X(8.4), X(11.7), 0.46, 0, 0.06, 8));
  m.scope("radiator", () => {
    box(m, "gear", X(4.25), X(4.95), 0.34, 0.74, [-0.95, 0.95]);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(m, "underframe", X(4.31), X(4.89), 0.39 + k * 0.085, 0.43 + k * 0.085, side(s, 0.945, 0.958));
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left side" : "right side", () => {
      const z = (a: number, b: number): [number, number] => side(s, a, b);
      m.scope("frame channel", () => {
        // the deep girder between the axles, its ends cut back, its flanges standing out
        plate(m, "frameGrey", [[X(3.72), top + 0.003], [X(3.72), 0.9], [X(4.05), 0.72], [X(11.15), 0.72], [X(11.45), 0.86], [X(11.45), top + 0.003]], z(1.06, 1.13));
        box(m, "frameGrey", X(4.05), X(11.15), 0.7, 0.735, z(1.06, 1.18));
        for (const d of [4.6, 5.9, 7.2, 8.5, 9.8, 10.9]) box(m, "gear", X(d), X(d + 0.05), 0.735, top - 0.004, z(1.125, 1.165));
        for (const d of [5.2, 9.1]) box(m, "plateLight", X(d), X(d + 0.16), 0.8, 0.85, z(1.125, 1.142));
      });
      m.scope("hangers", () => {
        for (const d of [5.35, 6.45, 7.8]) plate(m, "gear", [[X(d), 0.72], [X(d + 0.3), 0.72], [X(d + 0.24), 0.46], [X(d + 0.06), 0.46]], z(1.0, 1.08));
      });
      m.scope("stays", () => {
        // the pale struts leaning up to the doors' steps
        m.rod("stay", [X(11.42), 0.74, s * 1.12], [X(11.66), 1.03, s * 1.17], 0.024, 6);
        m.rod("stay", [X(3.76), 0.78, s * 1.12], [X(3.98), 1.0, s * 1.16], 0.02, 6);
      });
      m.scope("exhaust", () => {
        barrel(m, "rust", X(6.55), X(7.7), 0.46, s * 0.93, 0.15);
        m.rod("rust", [X(6.6), 0.46, s * 0.93], [X(5.7), 0.6, s * 0.8], 0.06, 7);
      });
      m.scope("reservoirs", () => {
        barrel(m, "tank", X(7.8), X(9.05), 0.45, s * 0.9, 0.2, 12);
        for (const d of [8.05, 8.75]) barrel(m, "gearLight", X(d), X(d + 0.05), 0.45, s * 0.9, 0.21, 12);
        barrel(m, "tank", X(9.2), X(9.75), 0.46, s * 0.92, 0.14);
        box(m, "gear", X(9.75), X(10.25), 0.34, 0.66, z(0.7, 1.04));
      });
      m.scope("compressor", () => {
        box(m, "tank", X(10.35), X(10.85), 0.38, 0.72, z(0.62, 1.0));
        barrel(m, "gearLight", X(10.4), X(10.8), 0.55, s * 1.02, 0.07, 8);
      });
      m.scope("pipes", () => {
        m.rod("rust", [X(8.4), 0.3, s * 1.05], [X(11.25), 0.3, s * 1.05], 0.016, 6);
        m.rod("hose", [X(10.9), 0.7, s * 1.08], [X(11.1), 0.42, s * 1.1], 0.016, 6);
        m.rod("hose", [X(11.1), 0.42, s * 1.1], [X(11.32), 0.34, s * 1.09], 0.016, 6);
      });
      m.scope("end cabinets", () => {
        // at the inner end, down to 0.47 m
        box(m, "cabinet", X(0.12), X(0.78), 0.47, top + 0.006, z(0.56, 1.15));
        box(m, "cabinet", X(0.86), X(1.5), 0.47, top + 0.006, z(0.56, 1.15));
        for (const d of [0.12, 0.86]) for (const e of [0.12, 0.46]) box(m, "underframe", X(d + e), X(d + e + 0.05), 0.8, 0.85, z(1.145, 1.162));
        box(m, "cabinet", X(1.58), X(2.12), 0.5, 0.78, z(0.62, 1.12));
        box(m, "hazard", X(1.74), X(1.84), 0.56, 0.64, z(1.115, 1.126));
      });
      m.scope("cab cabinet", () => {
        // behind the plough: the box with its slanting lid, then the cocks and cables
        plate(m, "cabinet", [[X(13.26), 0.45], [X(13.85), 0.45], [X(14.0), 0.62], [X(13.88), 0.9], [X(13.36), 0.9], [X(13.26), 0.74]], z(0.6, 1.12));
        box(m, "plateLight", X(13.52), X(13.7), 0.8, 0.87, z(1.115, 1.13));
        for (const d of [13.5, 13.68]) box(m, "underframe", X(d), X(d + 0.06), 0.55, 0.7, z(1.115, 1.14));
        box(m, "gear", X(14.06), X(14.3), 0.58, 0.94, z(0.7, 1.08));
        for (const [i, y] of [0.88, 0.76, 0.65].entries()) box(m, i === 1 ? "hazard" : "plateLight", X(14.1), X(14.2), y, y + 0.05, z(1.075, 1.095));
        for (const y of [0.66, 0.78]) m.rod("hose", [X(14.28), y, s * 1.03], [X(14.42), y - 0.06, s * 1.03], 0.018, 6);
      });
    });
}

/** The roof pod's section over the roof, [z, y], closed below it. */
const POD: Pt[] = [[-0.93, 3.45], [0.93, 3.45], [0.88, 3.66], [0.66, 3.79], [0.36, 3.848], [0, 3.86], [-0.36, 3.848], [-0.66, 3.79], [-0.88, 3.66]];
/** Its section where it dies into the roof. */
const POD_END: Pt[] = [[-0.84, 3.45], [0.84, 3.45], [0.8, 3.51], [0.6, 3.6], [0.33, 3.63], [0, 3.645], [-0.33, 3.63], [-0.6, 3.6], [-0.8, 3.51]];
/** The pod's ends and shoulders along the car. */
const POD_X = { rear: 5.35, rearTop: 6.75, frontTop: 9.72, front: 9.86 };

/** The pod: a long slope at its inner end, a comb of slots along both edges and across its steep front. */
export function roofPod142(m: MeshBuilder, X: (x: number) => number, mat: string): void {
  m.scope("shell", () => {
    m.sweep(mat, "x", POD_END, X(POD_X.rear), POD, X(POD_X.rearTop), false);
    m.sweep(mat, "x", POD, X(POD_X.rearTop), POD, X(POD_X.frontTop), false);
    const foot = POD.map(([z, y]): Pt => [z * 0.985, 3.45 + (y - 3.45) * 0.86]);
    m.sweep(mat, "x", POD, X(POD_X.frontTop), foot, X(POD_X.front));
  });
  m.scope("side slots", () => {
    // on the edge between (0.88, 3.66) and (0.66, 3.79)
    const l = Math.hypot(0.22, 0.13);
    const [ny, nz] = [0.22 / l, 0.13 / l];
    for (const s of [-1, 1])
      for (let k = 0; k < 11; k++) {
        const x = 7.95 + k * 0.16;
        const P = (dx: number, t: number): Vec3 => [X(x + dx), 3.66 + 0.13 * t + ny * 0.004, s * (0.88 - 0.22 * t + nz * 0.004)];
        m.slab("black", [P(0, 0.14), P(0.075, 0.14), P(0.075, 0.9), P(0, 0.9)], [0, -ny * 0.004, -s * nz * 0.004]);
      }
  });
  m.scope("front slots", () => {
    const x = X(POD_X.front);
    for (let k = 0; k < 11; k++) {
      const z = -0.6 + k * 0.12;
      m.slab("black", [[x + 0.004, 3.655, z - 0.03], [x + 0.004, 3.655, z + 0.03], [x + 0.004, 3.735, z + 0.03], [x + 0.004, 3.735, z - 0.03]], [-0.004, 0, 0]);
    }
  });
  m.scope("rear vents", () => {
    // two scoops on the long slope
    for (const z of [-0.42, 0.42]) block(m, "black", X(5.95), X(6.15), 3.6, 3.75, z - 0.12, z + 0.12);
  });
}
