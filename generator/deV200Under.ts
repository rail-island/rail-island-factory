// Below the DB V 200.0's body (deV200.ts): the buffers under their shelves, coupling, hoses and red cocks, the steps and the plate
// under the nose, the tank whose barrelled flanks hang between the bogies with its row of openings, the steps under the
// cab doors, and the bogies as photographed: bare wheels outside an inner frame, between them the spring pots under the skirt, a low
// beam, brake cylinders and pipes. Positions measured through solved cameras (assets/db-v200/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { FOOT, HW, facePoint, onFace, type P2 } from "./deV200Skin.ts";

/** The buffers' heads, the bogies' pivots, half their wheelbase, the wheels' radius. */
export const BUFFERS = 9.265, PIVOT = 5.75, HALF_BASE = 1.6, WHEEL_R = 0.475;

const run = (m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number): void => {
  for (let i = 1; i < pts.length; i++) {
    // each piece runs a little past the bend, so that the pieces close there
    const [a, b] = [pts[i - 1]!, pts[i]!], g = (r * 0.45) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    m.rod(mat, a, [b[0] + (b[0] - a[0]) * g, b[1] + (b[1] - a[1]) * g, b[2] + (b[2] - a[2]) * g], r, 4, false);
  }
};

// --- the ends ---------------------------------------------------------------------------------------

export function v200End(m: MeshBuilder): void {
  const bx = (mat: string, q: Ring, a: number, b: number): void => m.sweep(mat, "x", q, a, q, b);
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, y = 1.06;
        bx("shelf", roundRect(z - 0.19, z + 0.19, y - 0.19, y + 0.19, 0.05, 1), 8.4, 8.72);
        bx("buffer", ngon(10, 0.14, 0, z, y), 8.7, 9.12);
        bx("bufferRod", ngon(10, 0.115, 0, z, y), 9.11, 9.19);
        bx("bufferRing", ngon(14, 0.235, 0, z, y), 9.18, 9.225);
        m.sweep("bufferHead", "x", ngon(14, 0.178, 0, z, y), 9.224, ngon(14, 0.1, 0, z, y), BUFFERS);
        // the shelf over the buffer on its gussets
        bx("shelf", rect(z - 0.27, 1.3, z + 0.27, 1.32), 8.35, 8.88);
        for (const g of [-0.2, 0.2]) m.slab("shelf", [[8.5, 1.305, z + g], [8.84, 1.305, z + g], [8.5, 1.14, z + g]], [0, 0, 0.018]);
      });
  });
  m.scope("coupling", () => {
    bx("hollow", roundRect(-0.21, 0.21, 0.92, 1.21, 0.04, 1), 8.6, 8.785);
    bx("shelf", rect(-0.17, 1.12, 0.17, 1.16), 8.7, 8.9);
    bx("black", rect(-0.05, 0.98, 0.05, 1.11), 8.75, 9.0);
    bx("black", rect(-0.06, 1.07, 0.06, 1.18), 8.94, 9.03);
    for (const z of [-0.08, 0.08]) m.rod("black", [8.92, 1.05, z], [8.95, 0.7, z], 0.022, 5);
    bx("black", rect(-0.13, 0.66, 0.13, 0.73), 8.9, 8.99);
    for (const z of [-0.055, 0.055]) m.rod("black", [8.94, 0.68, z], [8.88, 0.44, z], 0.02, 5);
    bx("black", rect(-0.09, 0.4, 0.09, 0.45), 8.84, 8.9);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      run(m, "hose", [[8.7, 1.0, s * 0.34], [8.86, 0.98, s * 0.36], [8.92, 0.82, s * 0.4], [8.9, 0.64, s * 0.43], [8.83, 0.53, s * 0.39], [8.74, 0.56, s * 0.32]], 0.03);
      run(m, "hose", [[8.7, 0.97, s * 0.5], [8.86, 0.95, s * 0.53], [8.92, 0.77, s * 0.57], [8.9, 0.6, s * 0.58], [8.82, 0.49, s * 0.53], [8.73, 0.52, s * 0.46]], 0.03);
      for (const z of [s * 0.34, s * 0.5]) { bx("shelf", rect(z - 0.035, 0.95, z + 0.035, 1.06), 8.68, 8.82); m.rod("red", [8.8, 1.05, z], [8.83, 1.2, z], 0.015, 4); }
      // the heating line's socket and its cable hanging in a loop outside the buffer
      block(m, "shelf", 8.2, 8.52, 0.92, 1.02, ...side(s, 1.12, 1.3));
      run(m, "hose", [[8.4, 0.95, s * 1.18], [8.44, 0.74, s * 1.2], [8.47, 0.56, s * 1.14], [8.5, 0.46, s * 1.02], [8.52, 0.47, s * 0.88], [8.53, 0.6, s * 0.78]], 0.024);
    }
  });
  m.scope("nose steps", () => {
    for (const s of [-1, 1]) {
      const u = (a: number): number => -s * a, q: P2[] = s > 0 ? [[u(1.28), 0.57], [u(1.0), 0.57], [u(1.0), 0.76], [u(1.28), 0.76]] : [[1.0, 0.57], [1.28, 0.57], [1.28, 0.76], [1.0, 0.76]];
      onFace(m, 1, false, "hollow", [q], 0.005);
      const P = (a: number, d: number): Vec3 => facePoint(1, false, u(a), 0.54, d);
      m.slab("stepEdge", [P(1.26, -0.02), P(1.26, 0.09), P(0.98, 0.11), P(0.98, -0.02)], [0, 0.022, 0]);
    }
  });
  m.scope("rail guard", () => {
    const q: Ring = [[8.0, 1.12], [8.24, 1.02], [8.34, 0.6], [8.34, -0.6], [8.24, -1.02], [8.0, -1.12], [7.96, -1.08], [8.2, -0.99], [8.29, -0.58], [8.29, 0.58], [8.2, 0.99], [7.96, 1.08]];
    // six straight pieces: the bent plate is not convex
    for (let i = 0; i < 5; i++) { const [a, b, c, d] = [q[i]!, q[i + 1]!, q[10 - i]!, q[11 - i]!]; m.prism("guard", [a, b, c, d], 0.19, 0.31); m.cap("guard", [a, b, c, d], 0.19, false); }
    for (const z of [-0.85, 0.85]) block(m, "shelf", 8.14, 8.23, 0.3, 0.5, z - 0.05, z + 0.05);
    block(m, "underframe", 8.0, 8.28, 0.3, 0.47, -0.7, 0.7);
  });
}

// --- between the bogies ---------------------------------------------------------------------------------

/** The flank's section [half width, height], from the skirt's foot down round the barrel to the flat bottom. */
const FLANK: readonly P2[] = [[HW, FOOT + 0.002], [HW - 0.004, 0.68], [1.45, 0.5], [1.34, 0.36], [1.14, 0.27]];
export function v200Tank(m: MeshBuilder): void {
  // the ends rake in toward the foot: x of the end at each height of the section
  const X = [3.76, 3.65, 3.57, 3.5, 3.45];
  m.scope("tank", () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < FLANK.length; i++) {
        const [a, b] = [FLANK[i]!, FLANK[i + 1]!];
        m.facets("skirt", [[X[i]!, a[1], s * a[0]], [-X[i]!, a[1], s * a[0]], [-X[i + 1]!, b[1], s * b[0]], [X[i]!, a[1], s * a[0]], [-X[i + 1]!, b[1], s * b[0]], [X[i + 1]!, b[1], s * b[0]]], [0, -0.1, s]);
      }
      const at = (y: number, d: number): number => {
        for (let i = 0; i + 1 < FLANK.length; i++) { const [a, b] = [FLANK[i]!, FLANK[i + 1]!]; if (y >= b[1]) return s * (b[0] + ((a[0] - b[0]) * (y - b[1])) / (a[1] - b[1]) + d); }
        return s * FLANK[FLANK.length - 1]![0];
      };
      // the row of openings over the barrel, the drain covers under it
      const holes: Ring[] = [];
      for (const x of [-2.36, -1.8, -1.24, -0.68, 0.35, 0.85, 1.36, 1.86]) holes.push(roundRect(x - 0.13, x + 0.13, 0.69, 0.79, 0.045, 2));
      surfaceDecal(m, "hollow", (x, y, d) => [x, y, at(y, d)], [0, 0, s], holes, 0.005);
      surfaceDecal(m, "skirtSeam", (x, y, d) => [x, y, at(y, d)], [0, 0, s], [rect(-3.62, 0.675, 3.62, 0.682), ...[-2.9, -0.15, 2.7].map((x) => rect(x, 0.69, x + 0.01, 0.87))], 0.004);
    }
    const b = FLANK[FLANK.length - 1]!;
    m.facets("skirt", [[X[4]!, b[1], b[0]], [-X[4]!, b[1], b[0]], [-X[4]!, b[1], -b[0]], [X[4]!, b[1], b[0]], [-X[4]!, b[1], -b[0]], [X[4]!, b[1], -b[0]]], [0, -1, 0]);
    for (const e of [1, -1]) {
      const pts: Vec3[] = [];
      for (let i = 0; i + 1 < FLANK.length; i++) {
        const [a, c] = [FLANK[i]!, FLANK[i + 1]!], [p, q, r, t]: [Vec3, Vec3, Vec3, Vec3] = [[e * X[i]!, a[1], a[0]], [e * X[i]!, a[1], -a[0]], [e * X[i + 1]!, c[1], -c[0]], [e * X[i + 1]!, c[1], c[0]]];
        pts.push(p, q, r, p, r, t);
      }
      m.facets("underframe", pts, [e, 0, 0]);
      block(m, "underframe", ...(e > 0 ? [3.5, 3.762] : [-3.762, -3.5]) as [number, number], FOOT - 0.02, 1.03, -1.38, 1.38);
    }
  });
  m.scope("door steps", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const v = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      for (const x of [5.24, 5.72]) block(m, "skirt", ...v(x - 0.03, x + 0.03), 0.49, FOOT + 0.01, ...side(s, 1.28, 1.46));
      block(m, "stepEdge", ...v(5.18, 5.78), 0.47, 0.495, ...side(s, 1.24, 1.485));
      block(m, "hollow", ...v(5.27, 5.69), 0.5, FOOT + 0.01, ...side(s, 1.25, 1.28));
    }
  });
}

// --- the bogies ------------------------------------------------------------------------------------------------

/** The bogie at the +X end; the other is the same one turned half round. */
export function v200Bogie(m: MeshBuilder): void {
  const F = 20, ay = WHEEL_R * Math.cos(Math.PI / F), B = HALF_BASE, xc = PIVOT;
  const P = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]): [number, number] => [xc + u, y]);
  for (const dx of [-B, B])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.7, axle, 0.7);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(F, WHEEL_R, Math.PI / F, x, ay), side(s, 0.67, 0.805));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.805 + d)], [0, 0, s], [ngon(16, WHEEL_R * 0.86, 0, x, ay)], 0.004);
        sweepZ(m, "wheelHub", ngon(8, 0.15, 0, x, ay), side(s, 0.8, 0.85));
        sweepZ(m, "bogieLight", ngon(6, 0.085, 0, x, ay), side(s, 0.85, 0.93));
        // a cable to the axle's end, the flange's white marks
        m.rod("hose", [x, ay, s * 0.92], [x - 0.3, 0.72, s * 0.96], 0.014, 4);
        surfaceDecal(m, "mark", (u, v, d) => [u, v, s * (0.805 + d)], [0, 0, s], [rect(x - 0.02, ay + 0.415, x + 0.02, ay + 0.465), rect(x - 0.02, ay - 0.465, x + 0.02, ay - 0.415)], 0.008);
      }
      sweepZ(m, "bogie", ngon(6, 0.26, 0, x, ay + 0.02), [-0.45, 0.45]);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the inner side member and, between the wheels, the deep box that carries springs and brakes
      sweepZ(m, "bogie", P([[-2.05, 0.6], [2.05, 0.6], [2.05, 0.9], [-2.05, 0.9]]), side(s, 0.46, 0.64));
      sweepZ(m, "bogie", P([[-1.06, 0.5], [-0.85, 0.3], [0.85, 0.3], [1.06, 0.5], [1.06, 0.94], [-1.06, 0.94]]), side(s, 0.6, 0.98));
      for (const u of [-0.82, 0.62])
        m.scope("spring pot", () => {
          m.loft("bogieLight", ngon(10, 0.2, 0, xc + u, s * 1.12), 0.54, ngon(10, 0.2, 0, xc + u, s * 1.12), 0.8, false);
          m.cap("bogie", ngon(10, 0.2, 0, xc + u, s * 1.12), 0.54, false);
          m.loft("rimGrey", ngon(10, 0.2, 0, xc + u, s * 1.12), 0.71, ngon(10, 0.216, 0, xc + u, s * 1.12), 0.74, false);
          m.loft("bogie", ngon(8, 0.15, 0, xc + u, s * 1.12), 0.8, ngon(8, 0.15, 0, xc + u, s * 1.12), 1.0, false);
        });
      // the low beam with its drop in the middle, two uprights, the brake cylinder at its front end
      sweepZ(m, "bogieLight", P([[-0.62, 0.36], [0.7, 0.36], [0.86, 0.43], [0.86, 0.53], [-0.86, 0.53], [-0.86, 0.43]]), side(s, 0.97, 1.24));
      sweepZ(m, "bogie", P([[-0.4, 0.26], [0.18, 0.26], [0.28, 0.37], [-0.5, 0.37]]), side(s, 0.975, 1.18));
      for (const u of [-0.28, 0.02, 0.3]) block(m, "bogieLight", xc + u - 0.045, xc + u + 0.045, 0.52, 0.93, ...side(s, 0.97, 1.1));
      for (const u of [-0.24, -0.08]) sweepZ(m, "bogieLight", ngon(8, 0.055, 0, xc + u, 0.3), side(s, 1.17, 1.24));
      m.sweep("bogieLight", "x", ngon(10, 0.115, 0, s * 1.02, 0.36), xc + 0.62, ngon(10, 0.115, 0, s * 1.02, 0.36), xc + 0.98);
      m.sweep("bogie", "x", ngon(8, 0.05, 0, s * 1.02, 0.36), xc + 0.97, ngon(8, 0.05, 0, s * 1.02, 0.36), xc + 1.1);
      m.scope("pipes and sockets", () => {
        for (const [u, y] of [[-1.1, 0.8], [-1.0, 0.8], [1.02, 0.8]] as P2[]) block(m, "socket", xc + u - 0.035, xc + u + 0.035, y - 0.06, y + 0.08, ...side(s, 1.2, 1.29));
        run(m, "hose", [[xc + 1.02, 0.75, s * 1.24], [xc + 1.04, 0.58, s * 1.22], [xc + 1.16, 0.55, s * 1.12], [xc + 1.24, 0.72, s * 1.02]], 0.017);
        run(m, "hose", [[xc - 1.05, 0.75, s * 1.24], [xc - 1.0, 0.6, s * 1.22], [xc - 0.84, 0.56, s * 1.24]], 0.017);
        run(m, "hose", [[xc - 1.25, 0.78, s * 1.1], [xc - 1.5, 0.6, s * 1.06], [xc - 1.85, 0.56, s * 1.02], [xc - 2.1, 0.7, s * 0.9]], 0.02);
      });
      m.scope("brakes", () => {
        for (const dx of [-B, B]) for (const k of [-1, 1]) m.slab("bogieLight", [[xc + dx + k * 0.5, ay - 0.17, s * 0.68], [xc + dx + k * 0.5, ay - 0.17, s * 0.79], [xc + dx + k * 0.49, ay + 0.17, s * 0.79], [xc + dx + k * 0.49, ay + 0.17, s * 0.68]], [k * 0.07, 0, 0]);
        // the pick-up's low shoe outside the inner wheel
        sweepZ(m, "guard", P([[-2.05, 0.17], [-0.95, 0.17], [-0.9, 0.25], [-2.1, 0.25]]), side(s, 1.0, 1.2));
        block(m, "socket", xc - 1.62, xc - 1.5, 0.25, 0.37, ...side(s, 1.04, 1.12));
        block(m, "bogieLight", xc - 1.42, xc - 1.2, 0.25, 0.4, ...side(s, 1.03, 1.14));
        for (const u of [-1.0, -1.98]) block(m, "bogie", xc + u - 0.03, xc + u + 0.03, 0.24, 0.62, ...side(s, 0.9, 1.04));
        block(m, "bogie", xc - 2.02, xc - 0.98, 0.56, 0.62, ...side(s, 0.86, 1.0));
      });
    }
    for (const u of [-2.02, 2.02]) block(m, "bogie", xc + u - 0.06, xc + u + 0.06, 0.62, 0.88, -0.6, 0.6);
    block(m, "bogie", xc - 0.5, xc + 0.5, 0.32, 0.92, -0.62, 0.62);
  });
}
