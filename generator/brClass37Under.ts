// What the British Rail Class 37 (brClass37.ts) stands on, measured through the solved cameras of its
// photographs (assets/br-class-37/SOURCES.md): round buffers on long shanks from a beam under the nose, the
// cowl round it on an early locomotive and the miniature snowplough on a later one, hanging hoses; Co bogies
// with a straight frame, a low equaliser beam between the outer axle boxes, coils standing on it and brake
// cylinders over them; two groups of tanks with a gap between them.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, type C37Livery } from "./brClass37Body.ts";

/** Half the length over the buffers, the pivots (11.33 m apart), the axles from each pivot, the wheels' radius. */
export const BUFFERS = 9.3725, PIVOT = 5.664, AXLES = [-2.057, 0, 2.057] as const, WHEEL = 0.5715;

const span = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const onWall = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];

function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, onWall(s, z1), [0, 0, s], [q], 0);
}

function endGear(m: MeshBuilder, l: C37Livery, e: number): void {
  const X = (mat: string, q: Ring, a: number, b: number, caps = true) => { const [x0, x1] = span(e, a, b); m.sweep(mat, "x", q, x0, q, x1, caps); };
  m.scope("buffer beam", () => {
    block(m, "under", ...span(e, l.cowl ? 8.42 : 8.2, 8.74), l.cowl ? 0.99 : 0.87, FOOT + 0.01, l.cowl ? -1.24 : -1.1, l.cowl ? 1.24 : 1.1);
    block(m, "beam", ...span(e, 8.74, 8.84), l.cowl ? 0.88 : 0.84, 1.3, -1.12, 1.12);
  });
  if (l.cowl)
    m.scope("cowl", () => {
      // the nose carried down round the beam, its lower corners cut back
      const x0 = 8.98, P = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
      for (const s of [-1, 1]) {
        const q = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
        q("body", P(x0, 0.85, 0), P(x0, 0.85, s * 0.95), P(x0, 1.36, s * 0.95), P(x0, 1.36, 0), [e, 0, 0]);
        q("body", P(x0, 0.85, s * 0.95), P(8.76, 0.85, s * 1.25), P(8.76, 1.36, s * 1.3), P(x0, 1.36, s * 0.95), [e, 0, s]);
        q("body", P(8.76, 0.85, s * 1.25), P(8.4, 0.98, s * 1.27), P(8.4, 1.12, s * 1.29), P(8.76, 1.36, s * 1.3), [0, 0, s]);
        q("body", P(8.4, 0.98, s * 1.27), P(8.76, 0.85, s * 1.25), P(8.76, 1.36, s * 1.3), P(8.4, 1.12, s * 1.29), [0, 0, -s]);
        q("under", P(8.4, 0.98, 0), P(8.4, 0.98, s * 1.27), P(8.76, 0.85, s * 1.25), P(8.76, 0.85, 0), [0, -1, 0]);
        q("under", P(8.76, 0.85, 0), P(8.76, 0.85, s * 1.25), P(x0, 0.85, s * 0.95), P(x0, 0.85, 0), [0, -1, 0]);
      }
    });
  for (const z of [-0.864, 0.864])
    m.scope(z * e < 0 ? "left buffer" : "right buffer", () => {
      const y = 1.054;
      X("beam", ngon(8, 0.21, Math.PI / 8, z, y), 8.84, 9.0);
      X("bufferPaint", ngon(12, 0.125, 0, z, y), 9.0, 9.2);
      X("steel", ngon(10, 0.085, 0, z, y), 9.2, BUFFERS - 0.05, false);
      m.scope("head", () => {
        X("buffer", ngon(16, 0.235, 0, z, y), BUFFERS - 0.05, BUFFERS - 0.012);
        surfaceDecal(m, "bufferWorn", (w, v, d) => [e * (BUFFERS - 0.012 + d), v, w], [e, 0, 0], [ngon(10, 0.16, 0, z, y)], 0.012);
      });
    });
  m.scope("coupling", () => {
    const x0 = l.cowl ? 8.98 : 8.84;
    block(m, "bogieEdge", ...span(e, x0, x0 + 0.03), 0.93, 1.18, -0.14, 0.14);
    block(m, "steel", ...span(e, x0 + 0.03, x0 + 0.24), 1.02, 1.09, -0.03, 0.03);
    block(m, "steel", ...span(e, x0 + 0.19, x0 + 0.25), 1.09, 1.16, -0.03, 0.03);
    for (const z of [-0.06, 0.06]) m.rod("steel", [e * (x0 + 0.17), 1.05, z], [e * (x0 + 0.12), 0.72, z], 0.018, 4, false);
    m.rod("steel", [e * (x0 + 0.12), 0.72, -0.1], [e * (x0 + 0.12), 0.72, 0.1], 0.035, 6);
    m.rod("steel", [e * (x0 + 0.12), 0.72, 0], [e * (x0 + 0.1), 0.5, 0], 0.024, 4);
  });
  m.scope("hoses", () => {
    const x = l.cowl ? 9.0 : 8.88;
    const hose = (mat: string, cock: string, z: number, k: number, y1: number, r: number) => {
      const p: Vec3[] = [[e * (x - 0.02), 1.2, z], [e * (x + 0.12), 1.19, z], [e * (x + 0.2), 0.98, z + k * 0.02], [e * (x + 0.2), 0.7, z + k * 0.06], [e * (x + 0.13), y1, z + k * 0.14]];
      m.rod(cock, p[0]!, p[1]!, r + 0.012, 5);
      for (let i = 2; i < p.length; i++) m.rod(mat, p[i - 1]!, p[i]!, r, 4);
      m.rod(cock, p[4]!, [p[4]![0], y1 - 0.09, p[4]![2]], r + 0.01, 5);
    };
    hose("black", "cockRed", -0.38, -1, 0.33, 0.034);
    hose("black", "cockRed", 0.38, 1, 0.33, 0.034);
    if (l.form !== "split") hose("hosePale", "steel", 0.56, 1, 0.38, 0.028);
    if (l.plough) hose("black", "cockYellow", -0.24, 1, 0.55, 0.026);
    // the pipe that hangs from the corner outside the buffer
    for (const s of [-1, 1]) { m.rod("beam", [e * 8.86, 1.3, s * 1.17], [e * 8.86, 1.0, s * 1.17], 0.045, 5); m.rod("black", [e * 8.86, 1.0, s * 1.17], [e * 8.9, 0.5, s * 1.13], 0.026, 5); }
  });
  if (l.plough)
    m.scope("snowplough", () => {
      for (const s of [-1, 1]) {
        const P = (x: number, y: number, z: number): Vec3 => [e * x, y, s * z];
        const a = P(9.0, 0.82, 0.1), b = P(8.9, 0.84, 1.3), c = P(9.04, 0.32, 1.34), d = P(9.14, 0.15, 0.1);
        const back = (v: Vec3): Vec3 => [v[0] - e * 0.03, v[1], v[2]];
        const [A, B, C, D] = [back(a), back(b), back(c), back(d)];
        m.facets("yellow", [a, b, c, a, c, d], [e, 0.4, 0]);
        m.facets("yellowDark", [A, B, C, A, C, D], [-e, -0.4, 0]);
        for (const [p, q, r, t, n] of [[a, b, B, A, [0, 1, 0]], [b, c, C, B, [0, 0, s]], [c, d, D, C, [0, -1, 0]], [d, a, A, D, [0, 0, -s]]] as Array<[Vec3, Vec3, Vec3, Vec3, Vec3]>) m.facets("yellowDark", [p, q, r, p, r, t], n);
        block(m, "under", ...span(e, 8.7, 8.9), 0.5, 0.86, ...side(s, 0.55, 0.65));
      }
    });
}

function tanks(m: MeshBuilder): void {
  m.scope("tanks", () => {
    for (const [a, b] of [[0.62, 2.6], [-0.92, 0.08], [-2.2, -1.02]] as const)
      m.scope("tank", () => {
        const q: Ring = [[-1.2, 0.46], [-1.08, 0.33], [1.08, 0.33], [1.2, 0.46], [1.2, 1.04], [-1.2, 1.04]];
        m.sweep("tank", "x", q, a, q, b);
      });
    for (const s of [-1, 1]) {
      const at = onWall(s, 1.2), n: Vec3 = [0, 0, s];
      surfaceDecal(m, "bogieEdge", at, n, [rect(1.6, 0.5, 1.62, 1.03), rect(0.62, 0.93, 2.6, 0.945), rect(-0.92, 0.93, 0.08, 0.945), rect(-2.2, 0.93, -1.02, 0.945)], 0.004);
      surfaceDecal(m, "recess", at, n, [rect(1.92, 0.6, 2.32, 0.88), rect(-1.85, 0.6, -1.45, 0.88)], 0.004);
      boss(m, "bogieEdge", 12, 0.11, 1.12, 0.68, s, 1.2, 1.225);
      surfaceDecal(m, "white", onWall(s, 1.225), n, [ngon(10, 0.07, 0, 1.12, 0.68)], 0.004);
      boss(m, "bogieEdge", 10, 0.09, -0.42, 0.66, s, 1.2, 1.23);
    }
    block(m, "under", -2.5, 2.9, 0.62, FOOT - 0.006, -0.95, 0.95);
  });
}

/** A Co bogie; u runs from the pivot toward the locomotive's end. */
function bogie(m: MeshBuilder, e: number): void {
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
        surfaceDecal(m, "wheel", onWall(s, 0.8), [0, 0, s], [ngon(16, R * 0.93, 0, x, ay)], 0.004);
        m.scope("axle box", () => {
          const w = 0.2;
          sweepZ(m, "bogie", [[x - w, ay - 0.2], [x + w, ay - 0.2], [x + w, ay + 0.24], [x - w, ay + 0.24]], side(s, 0.81, 1.12));
          boss(m, "bogieEdge", 12, 0.155, x, ay, s, 1.12, 1.19);
          surfaceDecal(m, "bogie", onWall(s, 1.19), [0, 0, s], [ngon(8, 0.07, 0, x, ay)], 0.005);
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.98, 1.08);
      // the straight frame, its ends dropping to the headstocks
      const parts: Ring[] = [
        [[-2.72, 0.84], [-2.4, 0.8], [-2.4, 1.02], [-2.72, 1.0]],
        [[-2.4, 0.8], [2.4, 0.8], [2.4, 1.02], [-2.4, 1.02]],
        [[2.4, 0.8], [2.72, 0.84], [2.72, 1.0], [2.4, 1.02]],
      ];
      for (const q of parts) sweepZ(m, "bogie", X(q), z);
      // the horn guides either side of each box
      for (const u of AXLES) for (const o of [-1, 1]) B("bogie", u + o * 0.25 - 0.045, u + o * 0.25 + 0.045, 0.4, 0.8, z);
      // the equaliser: low between the boxes, its ends rising over the outer ones' feet
      const zz = side(s, 1.09, 1.17);
      for (const q of [
        [[-2.28, 0.32], [-1.72, 0.22], [-1.6, 0.36], [-2.28, 0.44]],
        [[-1.72, 0.22], [1.72, 0.22], [1.6, 0.36], [-1.6, 0.36]],
        [[1.72, 0.22], [2.28, 0.32], [2.28, 0.44], [1.6, 0.36]],
      ] as Ring[]) sweepZ(m, "bogieEdge", X(q), zz);
      for (const o of [-1, 1]) {
        m.scope("coil", () => {
          for (const k of [1.36, 1.6]) coil(m, "spring", xc + e * o * k, s * 1.13, 0.365, 0.79, 0.088, 3, 5);
          B("bogieEdge", Math.min(o * 1.24, o * 1.72), Math.max(o * 1.24, o * 1.72), 0.352, 0.38, side(s, 1.02, 1.24));
          B("bogieEdge", Math.min(o * 1.22, o * 1.74), Math.max(o * 1.22, o * 1.74), 0.785, 0.85, side(s, 1.02, 1.25));
        });
        m.scope("brake cylinder", () => {
          const c = (u: number) => xc + e * o * u, y = 0.93, q = ngon(9, 0.1, 0, s * 1.19, y);
          m.sweep("cylinder", "x", q, c(1.62), q, c(2.0));
          m.rod("bogieEdge", [c(2.0), y, s * 1.19], [c(2.42), y - 0.06, s * 1.17], 0.025, 4, false);
          sweepZ(m, "bogieEdge", X(o > 0 ? [[2.4, 0.4], [2.47, 0.4], [2.47, 0.95], [2.36, 0.95]] : [[-2.47, 0.4], [-2.4, 0.4], [-2.36, 0.95], [-2.47, 0.95]]), side(s, 1.14, 1.19));
        });
      }
      m.scope("bolster", () => {
        // the hanger bracket over the middle axle's flank and the spring plank under it
        B("bogieEdge", 0.36, 0.84, 0.46, 0.97, side(s, 1.08, 1.24));
        B("bogieEdge", -0.84, -0.36, 0.46, 0.97, side(s, 1.08, 1.24));
        for (const u of [-0.62, 0.62]) { const x = xc + e * u; surfaceDecal(m, "recess", onWall(s, 1.24), [0, 0, s], [rect(x - 0.16, 0.56, x + 0.16, 0.7)], 0.004); }
      });
    }
    B("under", -2.66, 2.66, 0.66, 1.0, [-0.62, 0.62]);
    for (const u of [-1.05, 1.05]) B("under", u - 0.4, u + 0.4, 0.24, 0.66, [-0.58, 0.58]);
    for (const u of [-1.04, 1.04]) B("bogie", u - 0.14, u + 0.14, 0.5, 0.98, [-0.98, 0.98]);
    for (const u of [-2.68, 2.68]) B("bogie", u - 0.04, u + 0.04, 0.72, 0.99, [-0.98, 0.98]);
  });
  // the shoes' shadow and the sand pipes ahead of the outer wheels
  m.scope("sand pipes", () => { for (const s of [-1, 1]) m.rod("bogieEdge", [xc + e * 2.72, 0.75, s * 0.86], [xc + e * 2.68, 0.14, s * 0.78], 0.02, 4); });
}

export function brClass37Under(m: MeshBuilder, l: C37Livery): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, l, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e))); });
  m.scope("underframe", () => tanks(m));
}
