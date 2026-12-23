// What the British Rail Class 55 Deltic (brClass55.ts) stands on, measured through the solved cameras of its
// photographs (assets/br-class-55/SOURCES.md): buffers in round casings on the nose's skirt, the coupling and
// its hoses in the skirt's opening; Co bogies with a straight frame, paired coils between the axles, the brake
// cylinders over the boxes and a step frame beside the middle one; and two long tanks a side.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, type C55Livery } from "./brClass55Body.ts";

/** Half the length over the buffers, the pivots (13.72 m apart), the axles from each pivot, the wheels' radius. */
export const BUFFERS = 10.592, PIVOT = 6.858, AXLES = [-2.057, 0, 2.057] as const, WHEEL = 0.5715;

const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
/** The pocket behind the skirt's opening is closed a hair above the skirt's foot. */
const NOSE_FOOT_IN = 0.912;
const onWall = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];

function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, onWall(s, z1), [0, 0, s], [q], 0);
}

function endGear(m: MeshBuilder, l: C55Livery, e: number): void {
  const green = l.mark === "roundel", X = (mat: string, q: Ring, a: number, b: number, caps = true) => { const [x0, x1] = span(e, a, b); m.sweep(mat, "x", q, x0, q, x1, caps); };
  m.scope("drawgear pocket", () => {
    block(m, "under", ...span(e, 9.56, 9.95), NOSE_FOOT_IN, 1.36, -0.7, 0.7);
    block(m, green ? "bufferPaint" : "beam", ...span(e, 9.95, 9.99), 0.94, 1.3, -0.67, 0.67);
  });
  for (const z of [-0.864, 0.864])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const y = 1.06;
      X(green ? "band" : "yellow", ngon(16, 0.2, 0, z, y), 9.95, 10.15);
      X("bufferPaint", ngon(12, 0.155, 0, z, y), 10.15, 10.22);
      X("bufferPaint", ngon(12, 0.115, 0, z, y), 10.22, 10.4);
      X("steel", ngon(10, 0.08, 0, z, y), 10.4, BUFFERS - 0.05, false);
      m.scope("head", () => {
        // round heads on the green locomotive, wide oval ones on the blue
        const oval = (w: number, h: number, n = 18): Ring => ngon(n, 1, 0, 0, 0).map(([a, b]): [number, number] => [z + a * w, y + b * h]);
        const [w, h] = green ? [0.235, 0.235] : [0.3, 0.2];
        X("buffer", oval(w, h), BUFFERS - 0.05, BUFFERS - 0.012);
        surfaceDecal(m, "bufferWorn", (w2, v, d) => [e * (BUFFERS - 0.012 + d), v, w2], [e, 0, 0], [oval(w * 0.65, h * 0.65, 10)], 0.012);
      });
    });
  m.scope("coupling", () => {
    const x0 = 9.99;
    block(m, "bogieEdge", ...span(e, x0, x0 + 0.03), 0.95, 1.2, -0.15, 0.15);
    block(m, "steel", ...span(e, x0 + 0.03, x0 + 0.34), 1.03, 1.1, -0.03, 0.03);
    block(m, "steel", ...span(e, x0 + 0.28, x0 + 0.34), 1.1, 1.17, -0.03, 0.03);
    for (const z of [-0.06, 0.06]) m.rod("steel", [e * (x0 + 0.24), 1.06, z], [e * (x0 + 0.18), 0.73, z], 0.018, 4, false);
    m.rod("steel", [e * (x0 + 0.18), 0.73, -0.11], [e * (x0 + 0.18), 0.73, 0.11], 0.035, 6);
    for (const z of [-0.05, 0.05]) m.rod("steel", [e * (x0 + 0.18), 0.73, z], [e * (x0 + 0.15), 0.47, z], 0.017, 4, false);
    m.rod("steel", [e * (x0 + 0.15), 0.47, -0.06], [e * (x0 + 0.15), 0.47, 0.06], 0.02, 4);
  });
  m.scope("hoses", () => {
    const x = 9.99, hose = (mat: string, z: number, k: number, y1: number, r: number) => {
      const p: Vec3[] = [[e * x, 1.16, z], [e * (x + 0.16), 1.15, z], [e * (x + 0.24), 0.95, z + k * 0.02], [e * (x + 0.24), 0.66, z + k * 0.05], [e * (x + 0.17), y1, z + k * 0.11]];
      m.rod("cockRed", p[0]!, p[1]!, r + 0.012, 5);
      for (let i = 2; i < p.length; i++) m.rod(mat, p[i - 1]!, p[i]!, r, 4);
      m.rod("steel", p[4]!, [p[4]![0], y1 - 0.08, p[4]![2]], r + 0.01, 5);
    };
    hose("black", -0.3, -1, 0.36, 0.033);
    hose("black", 0.3, 1, 0.36, 0.033);
    hose("hosePale", 0.44, 1, 0.42, 0.025);
    hose("hosePale", -0.44, -1, 0.42, 0.025);
  });
}

function tanks(m: MeshBuilder): void {
  const q = (w: number): Ring => [[-w, 0.47], [-w + 0.13, 0.37], [w - 0.13, 0.37], [w, 0.47], [w, 0.85], [-w, 0.85]];
  m.scope("tanks", () => {
    // seen square on, the longer tank is at the reader's right on both sides
    for (const s of [-1, 1]) for (const [a, b] of [[-3.5, -0.1], [0.1, 3.95]] as const)
      m.scope("tank", () => {
        const [x0, x1] = [Math.min(s * a, s * b), Math.max(s * a, s * b)], r = q(1.18).map(([z, y]): [number, number] => [z * s > 0 ? z : s * 0.02, y]);
        m.sweep("tank", "x", r, x0, r, x1);
        const at = onWall(s, 1.18), n: Vec3 = [0, 0, s];
        surfaceDecal(m, "bogieEdge", at, n, [rect(x0, 0.79, x1, 0.805), ...[0.25, 0.5, 0.75].map((k) => { const c = x0 + (x1 - x0) * k; return rect(c - 0.02, 0.475, c + 0.02, 0.845); })], 0.004);
      });
    for (const s of [-1, 1]) {
      boss(m, "bogieEdge", 12, 0.1, s * -0.7, 0.62, s, 1.18, 1.215);
      surfaceDecal(m, "white", onWall(s, 1.215), [0, 0, s], [ngon(10, 0.07, 0, s * -0.7, 0.62)], 0.004);
      boss(m, "bogieEdge", 10, 0.075, s * 0.55, 0.62, s, 1.18, 1.21);
      m.scope("pipes", () => {
        for (const [y, z, r] of [[0.95, 1.1, 0.03]] as const) m.rod("bogieEdge", [-3.9, y, s * z], [3.9, y, s * z], r, 5);
        for (const u of [-2.6, 1.5, 3.0]) block(m, "bogie", s * u - 0.12, s * u + 0.12, 0.85, FOOT + 0.01, ...side(s, 0.98, 1.16));
      });
    }
    block(m, "under", -4.0, 4.0, 0.85, FOOT + 0.01, -0.95, 0.95);
  });
}

/** A Co bogie; u runs from the pivot toward the locomotive's end. */
function bogie(m: MeshBuilder, e: number, white: boolean): void {
  const xc = e * PIVOT, R = WHEEL, N = 16, ay = R * Math.cos(Math.PI / N);
  const X = (q: Ring): Ring => {
    const out: Ring = q.map(([u, y]): [number, number] => [xc + e * u, y]);
    return e > 0 ? out : [...out].reverse();
  };
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => {
    const [a, b] = [xc + e * u0, xc + e * u1];
    block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, z[0], z[1]);
  };
  for (const u of AXLES)
    m.scope("wheelset", () => {
      const x = xc + e * u;
      m.sweep("steel", "z", ngon(6, 0.08, 0, x, ay), -0.7, ngon(6, 0.08, 0, x, ay), 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", onWall(s, 0.8), [0, 0, s], [ngon(N, R * 0.92, Math.PI / N, x, ay)], 0.004);
        m.scope("axle box", () => {
          sweepZ(m, "bogie", [[x - 0.2, ay - 0.17], [x + 0.2, ay - 0.17], [x + 0.2, ay + 0.2], [x - 0.2, ay + 0.2]], side(s, 0.81, 1.12));
          boss(m, "bogieEdge", 10, 0.135, x, ay, s, 1.12, 1.2);
          surfaceDecal(m, "bogie", onWall(s, 1.2), [0, 0, s], [ngon(8, 0.06, 0, x, ay)], 0.005);
          // the keep under the box
          sweepZ(m, "bogieEdge", [[x - 0.14, 0.33], [x + 0.14, 0.33], [x + 0.24, 0.395], [x - 0.24, 0.395]], side(s, 1.0, 1.13));
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.98, 1.1);
      B("bogie", -2.62, 2.62, 0.74, 0.93, z);
      for (const u of AXLES) for (const o of [-1, 1]) B("bogie", u + o * 0.25 - 0.065, u + o * 0.25 + 0.065, 0.4, 0.74, z);
      B("bogieEdge", -2.02, 2.02, 0.405, 0.455, side(s, 1.13, 1.165));
      for (const [a, b] of [[1.23, 1.45], [-1.3, -1.53]] as const)
        m.scope("coil", () => {
          for (const k of [a, b]) coil(m, "spring", xc + e * k, s * 1.13, 0.375, 0.7, 0.085, 2, 5);
          const [p, q] = [Math.min(a, b) - 0.12, Math.max(a, b) + 0.12];
          B("bogieEdge", p, q, 0.345, 0.375, side(s, 1.02, 1.23));
          B("bogieEdge", p, q, 0.7, 0.745, side(s, 1.02, 1.24));
        });
      for (const [a, b, t, y] of [[0.02, 0.48, 0.7, 0.875], [1.72, 2.0, 1.4, 0.845], [-2.05, -1.85, -1.55, 0.845]] as const)
        m.scope("brake cylinder", () => {
          const q = ngon(7, 0.085, 0, s * 1.19, y), c = (u: number) => xc + e * u;
          m.sweep("cylinder", "x", q, c(a), q, c(b));
          m.rod("bogieEdge", [c(Math.abs(t - a) < Math.abs(t - b) ? a : b), y, s * 1.19], [c(t), y - 0.03, s * 1.17], 0.024, 4, false);
        });
      m.scope("step", () => {
        // the ladder frame beside the middle axle box
        for (const u of [-0.73, -0.37]) B("bogieEdge", u - 0.018, u + 0.018, 0.33, 0.83, side(s, 1.16, 1.21));
        for (const y of [0.33, 0.56]) B("bogieEdge", -0.712, -0.388, y, y + 0.035, side(s, 1.14, 1.25));
        B("bogieEdge", 0.62, 0.86, 0.47, 0.74, side(s, 1.1, 1.17));
      });
      // the frame comes down round the outer axle box
      sweepZ(m, "bogie", X([[2.32, 0.4], [2.42, 0.4], [2.62, 0.74], [2.32, 0.74]]), z);
      if (white) m.scope("brake pipes", () => { for (const [a, b] of [[2.0, 2.45], [-0.3, 0.02]] as const) m.rod("hosePale", [xc + e * a, a > 0 ? 0.86 : 0.98, s * 1.2], [xc + e * b, a > 0 ? 0.97 : 0.88, s * 1.2], 0.014, 3, false); });
      m.scope("guard iron", () => sweepZ(m, "bogie", X([[2.6, 0.2], [2.655, 0.2], [2.71, 0.74], [2.6, 0.74]]), side(s, 0.72, 0.76)));
    }
    B("under", -2.56, 2.56, 0.66, 1.0, [-0.62, 0.62]);
    for (const u of [-1.05, 1.05]) B("under", u - 0.4, u + 0.4, 0.24, 0.66, [-0.58, 0.58]);
    for (const u of [-1.04, 1.04]) B("bogie", u - 0.14, u + 0.14, 0.5, 0.92, [-0.98, 0.98]);
    for (const u of [-2.6, 2.6]) B("bogie", u - 0.05, u + 0.05, 0.74, 0.925, [-0.98, 0.98]);
  });
}

export function brClass55Under(m: MeshBuilder, l: C55Livery): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, l, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e, l.mark === "roundel"))); });
  m.scope("underframe", () => tanks(m));
}
