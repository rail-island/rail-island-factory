// Below the DB class 218's body (deBr218.ts): the ledge round each end, the buffers, coupling and hoses, the fuel tank and the
// two bogies as photographed: a deep box frame, at its middle a cradle with a pair of large coil springs and the damper
// between them, on each axle a round bearing housing under an upright damper, a six-sided sandbox outside
// each wheel and the brake's low beam beside it. Positions measured through solved cameras (assets/db-218/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { FOOT, FOOT_END } from "./deBr218Skin.ts";

/** The buffers' heads, the bogies' pivots, half their wheelbase, the wheels' radius. */
export const BUFFERS = 8.2, PIVOT = 4.3, HALF_BASE = 1.4, WHEEL_R = 0.5;
/** The ledge: its heights, its front edge, where it runs out on the wall. */
export const LEDGE = { y: [1.495, 1.55], front: 7.97, half: 1.08, end: 7.12 } as const;

// --- the ends ---------------------------------------------------------------------------------

export function br218End(m: MeshBuilder, beamMat: string): void {
  const bx = (mat: string, q: Ring, a: number, b: number): void => m.sweep(mat, "x", q, a, q, b);
  m.scope("ledge", () => {
    const L = LEDGE;
    // counter-clockwise from above
    const ring: Ring = [[L.end, 1.49], [7.4, 1.52], [7.72, 1.43], [7.9, 1.22], [L.front, 0.98], [L.front, -0.98], [7.9, -1.22], [7.72, -1.43], [7.4, -1.52], [L.end, -1.49]];
    m.loft("ledge", ring, L.y[0], ring, L.y[1]);
    m.cap("ledgeShade", ring, L.y[0], false);
    // gussets under it and the two marker posts at its corners
    for (const z of [-0.95, -0.35, 0.35, 0.95]) m.slab("shelf", [[7.72, 1.495, z], [7.94, 1.495, z], [7.72, 1.36, z]], [0, 0, 0.02]);
    for (const s of [-1, 1]) {
      m.rod("shelf", [7.68, 1.54, s * 1.4], [7.68, 1.69, s * 1.4], 0.012, 4);
      block(m, "shelf", 7.67, 7.69, 1.68, 1.75, s * 1.4 - 0.032, s * 1.4 + 0.032);
    }
  });
  m.scope("beam", () => {
    // the plate the buffers stand on, the shelves over them
    bx(beamMat, rect(-1.22, 0.9, 1.22, 1.26), 7.5, 7.8);
    for (const s of [-1, 1]) bx("shelf", rect(Math.min(s * 0.62, s * 1.2), 1.26, Math.max(s * 0.62, s * 1.2), 1.285), 7.68, 7.98);
    for (const s of [-1, 1]) for (const z of [s * 0.7, s * 1.08]) m.slab("shelf", [[7.78, 1.28, z], [7.95, 1.28, z], [7.78, 1.44, z]], [0, 0, 0.02]);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, y = 1.05;
        bx("buffer", roundRect(z - 0.17, z + 0.17, y - 0.17, y + 0.17, 0.04, 1), 7.79, 7.83);
        bx("buffer", ngon(12, 0.125, 0, z, y), 7.82, 8.04);
        bx("bufferRod", ngon(12, 0.1, 0, z, y), 8.03, 8.155);
        // the round head, a little domed
        bx("bufferHead", ngon(16, 0.24, 0, z, y), 8.15, 8.175);
        m.sweep("bufferHead", "x", ngon(16, 0.24, 0, z, y), 8.174, ngon(16, 0.12, 0, z, y), BUFFERS);
      });
  });
  m.scope("coupling", () => {
    bx("hollow", rect(-0.2, 0.93, 0.2, 1.2), 7.78, 7.815);
    bx("black", rect(-0.05, 0.98, 0.05, 1.1), 7.8, 8.0);
    bx("black", rect(-0.055, 1.06, 0.055, 1.15), 7.94, 8.03);
    for (const z of [-0.075, 0.075]) m.rod("hose", [7.93, 1.05, z], [7.93, 0.72, z], 0.02, 5);
    bx("black", rect(-0.12, 0.68, 0.12, 0.75), 7.89, 7.97);
    for (const z of [-0.05, 0.05]) m.rod("hose", [7.92, 0.7, z], [7.88, 0.42, z], 0.018, 5);
    bx("hose", rect(-0.09, 0.38, 0.09, 0.43), 7.86, 7.91);
  });
  m.scope("hoses", () => {
    const run = (mat: string, pts: readonly Vec3[], r: number): void => { 
      for (let i = 1; i < pts.length; i++) {
        // each piece runs a little past the bend, so that the pieces close there
        const [a, b] = [pts[i - 1]!, pts[i]!], g = (r * 0.45) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        m.rod(mat, a, [b[0] + (b[0] - a[0]) * g, b[1] + (b[1] - a[1]) * g, b[2] + (b[2] - a[2]) * g], r, 5);
      }
    };
    for (const s of [-1, 1]) {
      run("hose", [[7.8, 0.98, s * 0.36], [7.92, 0.95, s * 0.38], [7.98, 0.76, s * 0.44], [7.97, 0.55, s * 0.47], [7.93, 0.42, s * 0.42], [7.88, 0.43, s * 0.32]], 0.028);
      run("hose", [[7.8, 0.95, s * 0.52], [7.92, 0.91, s * 0.55], [7.98, 0.7, s * 0.62], [7.97, 0.48, s * 0.63], [7.92, 0.36, s * 0.56], [7.87, 0.38, s * 0.46]], 0.028);
      for (const z of [s * 0.36, s * 0.52]) bx("hoseCock", rect(z - 0.035, 0.94, z + 0.035, 1.02), 7.8, 7.87);
      // the train heating line's cable hanging in a loop outside the buffer
      block(m, "shelf", 7.78, 7.9, 1.12, 1.27, s * 1.27 - 0.06, s * 1.27 + 0.06);
      run("hose", [[7.84, 1.13, s * 1.27], [7.88, 0.7, s * 1.28], [7.9, 0.45, s * 1.22], [7.9, 0.33, s * 1.12], [7.88, 0.36, s * 1.0], [7.84, 0.52, s * 0.94], [7.78, 0.9, s * 0.95]], 0.026);
    }
  });
  m.scope("shunter's steps", () => {
    for (const s of [-1, 1]) {
      const w = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      block(m, "bogie", 7.47, 7.56, 0.4, FOOT_END, ...w(1.18, 1.3));
      block(m, "bogie", 7.42, 7.86, 0.5, 0.525, ...w(1.0, 1.4));
      block(m, "stepEdge", 7.42, 7.86, 0.525, 0.54, ...w(1.0, 1.41));
      block(m, "stepEdge", 7.36, 7.7, 0.89, 0.905, ...w(1.2, 1.44));
      // the rail guard before the wheel
      m.slab("bogie", [[6.72, 0.62, s * 0.66], [6.72, 0.62, s * 0.8], [6.86, 0.13, s * 0.8], [6.86, 0.13, s * 0.66]], [-0.04, 0, 0]);
    }
  });
}

// --- between the bogies --------------------------------------------------------------------------

export function br218Tank(m: MeshBuilder): void {
  // upright sides over a hopper foot
  const [x0, x1] = [-1.25, 1.42], top = FOOT + 0.01;
  const q: Ring = [[-1.4, top], [-1.4, 0.66], [-0.95, 0.36], [0.95, 0.36], [1.4, 0.66], [1.4, top]];
  m.scope("tank", () => {
    m.sweep("tank", "x", q, x0, q, x1);
    for (const s of [-1, 1]) {
      surfaceDecal(m, "tankSeam", (x, y, d) => [x, y, s * (1.4 + d)], [0, 0, s], [rect(x0 + 0.01, 1.085, x1 - 0.01, 1.1), rect(x0 + 0.01, 0.665, x1 - 0.01, 0.68), rect(-0.4, 0.68, -0.385, 1.085)], 0.004);
      surfaceDecal(m, "smallText", (x, y, d) => [x, y, s * (1.4 + d)], [0, 0, s], [rect(-0.95, 0.96, -0.89, 1.02)], 0.004);
    }
  });
  m.scope("equipment", () => {
    // the boxes at the tank's ends, the pipes along the frame
    for (const s of [-1, 1]) {
      const w = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      block(m, "bogie", -1.75, -1.27, 0.5, top, ...w(0.5, 1.2));
      block(m, "bogieLight", -1.68, -1.36, 0.82, 1.06, ...w(1.18, 1.38));
      block(m, "bogie", 1.44, 1.78, 0.5, top, ...w(0.5, 1.22));
      for (const y of [0.72, 0.9]) sweepZ(m, "bogieLight", ngon(8, 0.05, 0, 1.6, y), w(1.2, 1.3));
    }
    block(m, "bogie", -1.8, 1.8, 0.62, top - 0.03, -0.6, 0.6);
  });
}

// --- the bogies --------------------------------------------------------------------------------------

/** An upright coil spring as a stack of leaning rings. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const h = (y1 - y0) / turns;
  m.loft("hollow", ngon(6, r * 0.66, 0, x, z), y0, ngon(6, r * 0.66, 0, x, z), y1, false);
  for (let i = 0; i < turns; i++) {
    const a = y0 + i * h;
    m.loft("spring", ngon(8, r * 0.8, 0, x, z), a + h * 0.1, ngon(8, r, 0, x, z), a + h * 0.38, false);
    m.loft("spring", ngon(8, r, 0, x, z), a + h * 0.38, ngon(8, r * 0.8, 0, x, z), a + h * 0.72, false);
  }
}

export function br218Bogie(m: MeshBuilder, xc: number): void {
  const F = 24, ay = WHEEL_R * Math.cos(Math.PI / F), B = HALF_BASE;
  const P = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]): [number, number] => [xc + u, y]);
  for (const dx of [-B, B])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay), out = Math.sign(dx);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(F, WHEEL_R, Math.PI / F, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(16, WHEEL_R * 0.86, 0, x, ay)], 0.004);
        m.scope("bearing", () => {
          sweepZ(m, "bogie", P([[dx - 0.24, 0.3], [dx + 0.24, 0.3], [dx + 0.24, 0.66], [dx + 0.12, 0.74], [dx - 0.12, 0.74], [dx - 0.24, 0.66]]), side(s, 0.82, 1.14));
          sweepZ(m, "bogieLight", ngon(12, 0.17, 0, x, ay), side(s, 1.14, 1.22));
          sweepZ(m, "bogie", ngon(10, 0.115, 0, x, ay), side(s, 1.22, 1.32));
          // the lubricator's or the clock's arm toward the middle
          sweepZ(m, "bogie", rect(Math.min(x - out * 0.2, x), ay - 0.05, Math.max(x - out * 0.2, x), ay + 0.05), side(s, 1.24, 1.34));
        });
        m.scope("damper", () => {
          m.prism("bogieLight", ngon(8, 0.055, 0, x, s * 1.27), 0.72, 0.98);
          m.cap("bogie", ngon(8, 0.055, 0, x, s * 1.27), 0.72, false);
          m.prism("bogie", ngon(6, 0.032, 0, x, s * 1.27), 0.6, 0.72, false);
          block(m, "bogie", x - 0.09, x + 0.09, 0.98, 1.04, ...side(s, 1.05, 1.34));
        });
        // the sandbox outside the wheel, six-sided, with its white label and red lid
        m.scope("sandbox", () => {
          const c = dx + out * 0.76, q = P([[c - 0.21, 0.94], [c - 0.24, 0.6], [c - 0.1, 0.47], [c + 0.12, 0.47], [c + 0.24, 0.6], [c + 0.22, 0.84], [c + 0.14, 0.94]]);
          sweepZ(m, "sandbox", q, side(s, 1.0, 1.4));
          surfaceDecal(m, "label", (u, v, d) => [u, v, s * (1.4 + d)], [0, 0, s], [rect(xc + c + 0.03, 0.66, xc + c + 0.075, 0.74)], 0.004);
          surfaceDecal(m, "hoseCock", (u, v, d) => [u, v, s * (1.4 + d)], [0, 0, s], [rect(xc + c - 0.14, 0.77, xc + c - 0.05, 0.815)], 0.004);
          m.rod("bogie", [xc + c, 0.48, s * 1.1], [xc + dx + out * 0.42, 0.14, s * 0.78], 0.025, 5);
        });
        m.scope("brake", () => {
          for (const k of [-1, 1]) m.slab("bogieLight", [[x + k * 0.52, ay - 0.16, s * 0.68], [x + k * 0.52, ay - 0.16, s * 0.79], [x + k * 0.51, ay + 0.16, s * 0.79], [x + k * 0.51, ay + 0.16, s * 0.68]], [k * 0.07, 0, 0]);
          // the low beam beside the wheel
          sweepZ(m, "bogie", P([[dx - 0.62, 0.23], [dx + 0.62, 0.23], [dx + 0.62, 0.31], [dx - 0.62, 0.31]]), side(s, 1.18, 1.28));
          for (const k of [-0.5, 0.5]) sweepZ(m, "bogie", P([[dx + k - 0.05, 0.31], [dx + k + 0.05, 0.31], [dx + k + 0.05, 0.6], [dx + k - 0.05, 0.6]]), side(s, 1.05, 1.2));
        });
      }
      sweepZ(m, "underframe", ngon(8, 0.3, 0, x, ay + 0.02), [-0.42, 0.42]);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the deep side member, arched over the bearings, drawn down between them to carry the cradle
      sweepZ(m, "bogie", P([[-2.12, 0.78], [2.12, 0.78], [2.12, 1.0], [-2.12, 1.0]]), side(s, 0.84, 1.08));
      sweepZ(m, "bogie", P([[-1.12, 0.62], [-0.8, 0.34], [0.8, 0.34], [1.12, 0.62], [1.12, 0.78], [-1.12, 0.78]]), side(s, 0.84, 1.06));
      for (const e of [-1, 1]) {
        surfaceDecal(m, "hollow", (u, v, d) => [u, v, s * (1.06 + d)], [0, 0, s], [ngon(10, 0.085, 0, xc + e * 0.86, 0.66)], 0.004);
        sweepZ(m, "bogie", P([[e * 2.02 - 0.1, 0.55], [e * 2.02 + 0.1, 0.55], [e * 2.02 + 0.1, 0.78], [e * 2.02 - 0.1, 0.78]]), side(s, 0.7, 1.0));
      }
      m.scope("spring cradle", () => {
        sweepZ(m, "bogieLight", P([[-0.36, 0.3], [0.36, 0.3], [0.56, 0.44], [0.56, 0.5], [-0.56, 0.5], [-0.56, 0.44]]), side(s, 1.05, 1.4));
        for (const e of [-1, 1]) {
          const leg = e > 0 ? P([[0.47, 0.5], [0.56, 0.5], [0.44, 0.86], [0.39, 0.86]]) : P([[-0.56, 0.5], [-0.47, 0.5], [-0.39, 0.86], [-0.44, 0.86]]);
          sweepZ(m, "bogieLight", leg, side(s, 1.35, 1.39));
          coil(m, xc + e * 0.25, s * 1.23, 0.5, 0.96, 0.135, 5);
        }
        m.prism("bogieLight", ngon(8, 0.06, 0, xc, s * 1.27), 0.5, 0.96, false);
        block(m, "bogie", xc - 0.46, xc + 0.46, 0.96, FOOT + 0.005, ...side(s, 1.06, 1.38));
      });
    }
    for (const u of [-2.06, 2.06]) block(m, "bogie", xc + u - 0.06, xc + u + 0.06, 0.8, 0.98, -0.85, 0.85);
    block(m, "bogie", xc - 0.42, xc + 0.42, 0.36, 0.98, -0.85, 0.85);
  });
}
