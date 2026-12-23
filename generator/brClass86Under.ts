// What the Class 86/2 (brClass86.ts) stands on and couples with, read off the photographs
// (assets/br-class-86/SOURCES.md): Bo bogies whose load comes down on sets of three tall flexicoil
// springs side by side, standing outside the frame on a tray over the deep bar between the axles; a
// brake cylinder and links on each axle's far side, the step frame under the cab door; the black skirt
// that slants down behind the buffers; and between the bogies an open frame with the compressor on the
// -Z side, the battery box and two blowers on the +Z side.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT } from "./brClass86Body.ts";
import { order } from "./brClass66Body.ts";

/** Half the length over the buffers, the pivots, the axles from each, the wheel's radius. */
export const BUFFERS = 8.915, PIVOT = 4.99, AXLE = 1.64, WHEEL = 0.578;
/** The three springs of a set, from the pivot toward the locomotive's end. */
export const SPRINGS = [-0.37, -0.08, 0.21] as const;

export interface Class86Gear {
  /** The jumpers beside the buffers, the cap of the flexicoils, the main reservoir pipe's flanges. */
  jumper: string;
  springCap: string;
  /** The later units' yellow labels and white hoses on the +Z side. */
  late: boolean;
}

const onPlane = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  sweepZ(m, mat, q, side(s, z0, z1));
}
const chain = (m: MeshBuilder, mat: string, run: Vec3[], r: number, n = 5): void => { for (let i = 1; i < run.length; i++) m.rod(mat, run[i - 1]!, run[i]!, r, n); };

function endGear(m: MeshBuilder, g: Class86Gear, e: number): void {
  const X = (mat: string, q: Ring, a: number, b: number): void => { const [x0, x1] = order(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  m.scope("skirt", () => {
    for (const s of [-1, 1]) {
      const z = 1.215, P = (x: number, y: number, d = 0): Vec3 => [e * x, y, s * (z - d)], depth: Vec3 = [0, 0, -s * 0.03];
      m.slab("skirt", [P(8.3, 0.87), P(8.3, FOOT - 0.003), P(7.95, FOOT - 0.003), P(7.95, 0.87)], depth);
      m.slab("skirt", [P(7.95, 0.87), P(7.95, FOOT - 0.003), P(7.05, FOOT - 0.003), P(7.05, 1.23)], depth);
    }
    X("skirt", rect(-1.215, 0.87, 1.215, FOOT - 0.003), 8.3, 8.33);
    X("under", rect(-1.1, 1.0, 1.1, FOOT - 0.003), 7.2, 8.3);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.87, y = 1.065;
      X("fitting", rect(z - 0.17, y - 0.17, z + 0.17, y + 0.17), 8.33, 8.37);
      X("fitting", ngon(8, 0.12, 0, z, y), 8.37, 8.62);
      X("buffer", ngon(8, 0.08, 0, z, y), 8.62, 8.88);
      m.scope("head", () => {
        X("buffer", ngon(16, 0.255, 0, z, y), BUFFERS - 0.045, BUFFERS - 0.012);
        surfaceDecal(m, "bufferWorn", (u, v, d) => [e * (BUFFERS - 0.012 + d), v, u], [e, 0, 0], [ngon(12, 0.16, 0, z, y)], 0.012);
      });
    }
  });
  m.scope("coupling", () => {
    X("fitting", rect(-0.12, 0.98, 0.12, 1.14), 8.33, 8.38);
    X("fitting", rect(-0.045, 1.0, 0.045, 1.1), 8.38, 8.62);
    X("fitting", rect(-0.035, 1.02, 0.035, 1.2), 8.62, 8.68);
    for (const z of [-0.07, 0.07]) { m.rod("fitting", [e * 8.54, 1.05, z], [e * 8.5, 0.64, z], 0.02, 4, false); m.rod("fitting", [e * 8.5, 0.64, z], [e * 8.47, 0.38, z * 0.8], 0.018, 4, false); }
    m.rod("fitting", [e * 8.5, 0.64, -0.13], [e * 8.5, 0.64, 0.13], 0.034, 6);
    m.rod("fitting", [e * 8.47, 0.38, -0.08], [e * 8.47, 0.38, 0.08], 0.024, 5);
  });
  m.scope("hoses", () => {
    const P = (x: number, y: number, k: number): Vec3 => [e * x, y, e * k];
    // the vacuum bag left of the hook as one faces it, the air pipe with its red and yellow cocks right
    chain(m, "hose", [P(8.35, 1.1, 0.33), P(8.52, 1.06, 0.35), P(8.58, 0.82, 0.38), P(8.52, 0.58, 0.32), P(8.44, 0.52, 0.27)], 0.045, 5);
    chain(m, "cockRed", [P(8.33, 1.17, -0.27), P(8.47, 1.14, -0.3)], 0.045, 6);
    chain(m, "hose", [P(8.47, 1.14, -0.3), P(8.54, 0.95, -0.34)], 0.028);
    chain(m, "cockYellow", [P(8.54, 0.95, -0.34), P(8.55, 0.86, -0.36)], 0.036, 6);
    chain(m, "hose", [P(8.55, 0.86, -0.36), P(8.53, 0.62, -0.44), P(8.46, 0.56, -0.56), P(8.4, 0.72, -0.6)], 0.028);
    chain(m, "hose", [P(8.33, 1.0, 0.18), P(8.42, 0.95, 0.17), P(8.43, 0.62, 0.17), P(8.38, 0.5, 0.15)], 0.02, 4);
    // the train heating jumper outside the right buffer, its cable looping to the socket at the left
    block(m, g.jumper, ...order(e, 8.335, 8.45), 1.02, 1.2, ...order(-e, 1.0, 1.14));
    block(m, g.jumper, ...order(e, 8.35, 8.43), 0.88, 1.02, ...order(-e, 1.03, 1.11));
    chain(m, "hose", [P(8.39, 0.88, -1.07), P(8.42, 0.62, -1.06), P(8.42, 0.44, -0.92), P(8.4, 0.46, -0.74), P(8.36, 0.72, -0.66), P(8.32, 0.9, -0.66)], 0.024);
    m.rod(g.jumper, P(8.12, 0.84, 0.94), P(8.42, 0.82, 0.96), 0.062, 6);
  });
  m.scope("guard irons", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.7, 0.8);
      sweepZ(m, "bogieEdge", [[7.86, 0.86], [8.0, 0.86], [8.02, 0.45], [7.98, 0.13], [7.86, 0.13], [7.88, 0.45]].map(([x, y]): [number, number] => [e * x!, y!]), [z0, z1]);
    }
  });
}

// 18 sides from angle 0: a flat, not a corner, stands on the rail
const N = 18, ay = WHEEL * Math.cos(Math.PI / N);
/** The bogie; u runs from the pivot toward the locomotive's end. */
function bogie(m: MeshBuilder, g: Class86Gear, e: number): void {
  const xc = e * PIVOT;
  const X = (q: Ring): Ring => q.map(([u, y]): [number, number] => [xc + e * u, y]);
  const P = (u: number, y: number, z: number): Vec3 => [xc + e * u, y, z];
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => block(m, mat, Math.min(xc + e * u0, xc + e * u1), Math.max(xc + e * u0, xc + e * u1), y0, y1, z[0], z[1]);
  for (const k of [-1, 1])
    m.scope("wheelset", () => {
      const u = k * AXLE, x = xc + e * u;
      m.sweep("wheel", "z", ngon(6, 0.09, 0, x, ay), -0.7, ngon(6, 0.09, 0, x, ay), 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(N, WHEEL, 0, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", onPlane(s, 0.8), [0, 0, s], [ngon(12, WHEEL * 0.88, 0, x, ay)], 0.004);
        m.scope("axle box", () => {
          // the box hangs on two links from the brake cylinder's bracket
          sweepZ(m, "bogieEdge", X([[u - 0.17, 0.36], [u + 0.17, 0.36], [u + 0.2, 0.6], [u + 0.1, 0.76], [u - 0.1, 0.76], [u - 0.2, 0.6]]), side(s, 0.84, 1.02));
          boss(m, "bogieEdge", 8, 0.12, x, ay, s, 1.02, 1.09);
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the deep bar between the axles, its flange, and the frame plate over it
      sweepZ(m, "bogie", X([[-1.42, 0.3], [-1.2, 0.2], [1.2, 0.2], [1.5, 0.27], [1.5, 0.42], [-1.42, 0.42]]), side(s, 1.0, 1.05));
      B("bogieEdge", -1.42, 1.5, 0.41, 0.435, side(s, 0.95, 1.12));
      sweepZ(m, "bogie", X([[-1.35, 0.76], [1.35, 0.76], [1.75, 1.0], [1.75, 1.16], [-1.75, 1.16], [-1.75, 1.0]]), side(s, 0.86, 0.93));
      m.scope("flexicoil springs", () => {
        for (const u of SPRINGS) coil(m, "spring", xc + e * u, s * 1.13, 0.71, 1.285, 0.127, 7, 6);
        // the tray under them, the cap at the sill
        sweepZ(m, "bogieEdge", X([[-0.62, 0.67], [0.66, 0.67], [0.86, 0.71], [-0.8, 0.71]]), side(s, 0.93, 1.285));
        B(g.springCap, -0.54, 0.38, 1.283, 1.312, side(s, 0.98, 1.29));
        for (const u of [-0.6, 0.48]) m.rod("damper", P(u, 0.72, s * 1.17), P(u, 1.1, s * 1.17), 0.045, 5);
        for (const u of [-0.6, 0.48]) m.rod("fitting", P(u, 1.1, s * 1.17), P(u, 1.28, s * 1.17), 0.025, 4, false);
      });
      m.scope("axle springs", () => { for (const u of [-0.66, 1.08]) { coil(m, "spring", xc + e * u, s * 1.06, 0.45, 0.68, 0.105, 2, 5); B("bogieEdge", u - 0.13, u + 0.13, 0.432, 0.455, side(s, 0.95, 1.17)); } });
      m.scope("brake cylinders", () => {
        for (const k of [-1, 1]) {
          // a cylinder lying beyond each axle, a slanting link under it, the hanger at its head
          const a = k * AXLE, U = (d: number): number => a + k * d, z = s * 1.12, y = k > 0 ? 0.84 : 0.9;
          m.rod("damper", P(U(0.03), y, z), P(U(0.42), y, z), 0.075, 6);
          m.rod("damper", P(U(0.42), y, z), P(U(0.82), y - 0.01, z), 0.04, 5);
          sweepZ(m, "bogieEdge", X([[U(0.8), 0.42], [U(0.88), 0.42], [U(0.9), 0.94], [U(0.8), 0.94]]), side(s, 1.06, 1.15));
          m.rod("damper", P(U(0.2), 0.7, z), P(U(0.8), 0.48, z), 0.045, 5);
          boss(m, "bogieEdge", 6, 0.075, xc + e * U(0.83), 0.47, s, 1.13, 1.2);
          B("bogieEdge", Math.min(U(-0.12), U(0.12)), Math.max(U(-0.12), U(0.12)), 0.72, 0.98, side(s, 0.93, 1.09));
        }
      });
      m.scope("yaw damper", () => {
        m.rod("damper", P(-0.82, 0.97, s * 1.16), P(-1.12, 0.97, s * 1.16), 0.07, 6);
        m.rod("damper", P(-1.12, 0.97, s * 1.16), P(-1.42, 0.97, s * 1.16), 0.035, 4);
        for (const u of [-0.86, -1.42]) B("bogieEdge", u - 0.03, u + 0.03, 0.72, 1.1, side(s, 1.0, 1.14));
      });
      m.scope("step frame", () => {
        for (const u of [1.3, 1.69]) B("bogieEdge", u - 0.025, u + 0.025, 0.27, 1.07, side(s, 1.13, 1.23));
        for (const y of [0.27, 0.66]) B("bogieEdge", 1.325, 1.665, y, y + 0.03, side(s, 1.08, 1.24));
        B("bogieEdge", 1.02, 2.0, 1.07, 1.1, side(s, 1.08, 1.23));
        for (const [a, b] of [[1.04, 1.28], [1.98, 1.71]] as const) m.rod("bogieEdge", P(a, 1.07, s * 1.18), P(b, 0.82, s * 1.18), 0.022, 4, false);
      });
      m.scope("sand pipes", () => {
        chain(m, "pipePale", [P(2.0, 1.2, s * 1.05), P(2.45, 0.86, s * 1.05), P(2.5, 0.72, s * 1.02)], 0.014, 3);
        chain(m, "pipePale", [P(0.9, 1.12, s * 1.2), P(1.02, 0.93, s * 1.2), P(1.28, 0.9, s * 1.2)], 0.014, 3);
      });
    }
    // inside: motors and transoms
    B("under", -1.8, 1.8, 0.62, 1.14, [-0.6, 0.6]);
    for (const u of [-0.86, 0.86]) B("under", u - 0.42, u + 0.42, 0.2, 0.62, [-0.58, 0.58]);
    for (const u of [-0.45, 0.45]) B("bogie", u - 0.12, u + 0.12, 0.3, 0.74, [-0.98, 0.98]);
  });
}

function underframe(m: MeshBuilder, g: Class86Gear): void {
  m.scope("solebar", () => block(m, "under", -7.2, 7.2, 1.15, FOOT - 0.01, -1.0, 1.0));
  m.scope("equipment core", () => block(m, "under", -1.9, 1.95, 0.5, 1.15, -0.5, 0.55));
  m.scope("equipment frame", () => {
    // -Z side: an open frame, two air tanks and the compressor in it, the box at the pantograph's end
    const s = -1, z = side(s, 1.12, 1.2), B = (mat: string, x0: number, x1: number, y0: number, y1: number, q: [number, number]) => block(m, mat, x0, x1, y0, y1, q[0], q[1]);
    B("bogieEdge", -0.85, 2.02, 0.34, 0.41, z);
    for (const x of [2.0, 0.6, -0.83]) sweepZ(m, "bogieEdge", [[x - 0.05, 0.41], [x + 0.05, 0.41], [x + 0.04, 0.85], [x + 0.11, 1.2], [x - 0.11, 1.2], [x - 0.04, 0.85]], z);
    for (const x of [1.62, 0.98]) boss(m, "tank", 14, 0.27, x, 0.86, s, 0.6, 1.02);
    m.scope("compressor", () => {
      B("damper", -0.36, 0.12, 0.5, 0.92, side(s, 0.6, 1.05));
      m.sweep("damper", "x", ngon(10, 0.17, 0, s * 0.92, 0.72), 0.12, ngon(10, 0.17, 0, s * 0.92, 0.72), 0.46);
      B("tank", -0.72, -0.36, 0.52, 0.84, side(s, 0.62, 1.03));
      chain(m, "pipeRust", [[-0.1, 0.92, s * 0.98], [-0.1, 1.04, s * 0.98], [0.3, 1.05, s * 0.98]], 0.03, 5);
      chain(m, "pipeRust", [[-0.62, 0.84, s * 0.98], [-0.58, 1.02, s * 0.98], [-0.52, 1.02, s * 0.98], [-0.5, 0.6, s * 1.07]], 0.02, 4);
    });
    boss(m, "tank", 10, 0.12, -1.04, 0.62, s, 0.7, 1.1);
    boss(m, "tank", 8, 0.09, -1.04, 0.94, s, 0.7, 1.08);
    B("tank", -2.1, -1.28, 0.47, 1.17, side(s, 0.55, 1.17));
    B("tankEdge", -2.13, -1.25, 1.17, 1.24, side(s, 0.8, 1.2));
    const box = onPlane(s, 1.17), n: Vec3 = [0, 0, s];
    surfaceDecal(m, "deep", box, n, [rect(-2.06, 0.5, -2.052, 1.14), rect(-1.33, 0.5, -1.322, 1.14), rect(-2.06, 1.13, -1.322, 1.138), rect(-1.4, 0.76, -1.36, 0.8)], 0.005);
    // the main reservoir pipe along the sill
    m.rod("jumper", [3.05, 1.225, s * 1.2], [-1.2, 1.225, s * 1.2], 0.024, 6);
    for (const x of [3.05, 1.45, 0.0, -1.12]) B("jumper", x - 0.075, x + 0.075, 1.175, 1.278, side(s, 1.14, 1.235));
  });
  m.scope("battery box", () => {
    const s = 1, at = onPlane(s, 1.18), n: Vec3 = [0, 0, s];
    block(m, "tank", -0.06, 1.76, 0.38, 1.16, 0.5, 1.18);
    surfaceDecal(m, "deep", at, n, [rect(0.52, 0.4, 0.528, 1.14), rect(1.14, 0.4, 1.148, 1.14), rect(-0.05, 1.12, 1.75, 1.128)], 0.005);
    if (g.late) surfaceDecal(m, "warning", at, n, [0.08, 0.72, 1.34].flatMap((x) => [rect(x, 1.0, x + 0.08, 1.03), rect(x, 0.68, x + 0.05, 0.76)]), 0.006);
    block(m, "jumper", 1.98, 2.12, 0.8, 1.14, 0.95, 1.12);
  });
  m.scope("blowers", () => {
    for (const x of [-0.72, -1.78]) {
      boss(m, "tank", 12, 0.235, x, 0.8, 1, 0.5, 1.02);
      boss(m, "damper", 8, 0.13, x, 0.8, 1, 1.02, 1.1);
      block(m, "tank", x - 0.2, x + 0.2, 0.27, 0.58, 0.55, 0.98);
      chain(m, g.late ? "pipePale" : "damper", [[x + 0.22, 1.12, 1.06], [x + 0.1, 0.98, 1.12], [x + 0.08, 0.72, 1.12], [x + 0.22, 0.62, 1.06]], 0.035, 5);
    }
    // the conduits under the sill
    for (const [y, z] of [[1.25, 1.12], [1.21, 1.17]] as const) m.rod(g.late ? "pipePale" : "damper", [-2.6, y, z], [-0.2, y, z], 0.014, 4);
    block(m, "cockRed", -1.42, -1.32, 1.05, 1.2, 1.05, 1.12);
  });
}

export function class86Under(m: MeshBuilder, g: Class86Gear): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, g, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, g, e))); });
  m.scope("underframe", () => underframe(m, g));
}
