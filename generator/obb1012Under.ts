// What the OBB 1012 (obb1012.ts) stands on, measured on the same photographs
// (assets/obb-1012/SOURCES.md, "Measurements"): the deep dark grey skirt, cut away
// over the bogies and hanging low between them and under the cabs, with its jacking
// holes; the buffer beam with wide rectangular buffers, hoses and coupling; the red
// plough; and the bogies: low axle box castings carrying a coil spring either side
// of the axle, a deep frame, dampers, and the rail brake between the wheels.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";

export const BUFFERS = 19.3 / 2, PIVOT = 5.15, HALF_BASE = 1.4, WHEEL_R = 0.575;
/** The skirt: its half width, its top under the body's edge, the heights of the cut-out's head, the front block's foot and the bottom. */
const Z = 1.494, TOP = 1.3, CUT = 0.95, STEP = 0.89, LOW = 0.42;
/** The bogie cut-out along |x|, at its head and at the skirt's bottom. */
export const CUTOUT = { head: [2.86, 7.32], foot: [2.74, 7.44] } as const;
/** The buffer beam's face. */
const BEAM = 9.32;

/** A level's plan of one end apron, counter-clockwise from above for the +X end: back edge, corner, front. */
const apron = (back: number, front: number, w: number, corner: number, zc: number): Ring => {
  const half: Ring = [[back, Z], [front - 0.8, Z], [front - corner, zc], [front, w]];
  return [...half, ...[...half].reverse().map(([x, z]): [number, number] => [x, -z])];
};
const turn = (e: number, r: Ring): Ring => (e > 0 ? r : r.map(([x, z]): [number, number] => [-x, -z]));

function skirt(m: MeshBuilder): void {
  m.scope("belt", () => {
    const x = CUTOUT.head[1] + 0.02;
    m.prism("skirt", [[x, Z], [x, -Z], [-x, -Z], [-x, Z]], CUT + 0.2, TOP);
    m.cap("underframe", [[x, Z], [x, -Z], [-x, -Z], [-x, Z]], CUT + 0.2, false);
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [CUTOUT.head[0] - 0.02, x] : [-x, -CUTOUT.head[0] + 0.02];
      block(m, "skirt", a, b, CUT, CUT + 0.2, ...side(s, 1.43, Z));
    }
  });
  m.scope("middle apron", () => {
    const [h, f] = [CUTOUT.head[0], CUTOUT.foot[0]];
    const q: Ring = [[-f, LOW], [f, LOW], [h, CUT + 0.2], [-h, CUT + 0.2]];
    sweepZ(m, "skirt", q, [-Z, Z]);
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front apron" : "rear apron", () => {
      const lo = turn(e, apron(CUTOUT.foot[1], 8.96, 0.95, 0.22, 1.27)), hi = turn(e, apron(CUTOUT.head[1], 9.1, 1.0, 0.24, 1.33));
      m.loft("skirt", lo, LOW + 0.03, hi, STEP + 0.005, false);
      m.cap("underframe", lo, LOW + 0.03, false);
      // the front block over it, standing out to the buffer beam
      const a = turn(e, apron(CUTOUT.head[1], BEAM - 0.05, 1.12, 0.28, 1.38)), b = turn(e, apron(CUTOUT.head[1], BEAM, 1.14, 0.28, 1.4));
      m.loft("skirt", a, STEP, b, TOP);
      m.cap("skirt", a, STEP, false);
    });
  m.scope("fittings", () => {
    for (const s of [-1, 1]) {
      const at: Place = (x, y, d) => [x, y, s * (Z + d)], n: Vec3 = [0, 0, s];
      const [z0, z1] = side(s, Z - 0.01, Z + 0.012);
      for (const e of [-1, 1]) {
        m.scope("jacking points", () => { for (const x of [PIVOT, 7.68]) { const c = [e * x, 1.135] as const; sweepZ(m, "skirtLight", ngon(10, 0.095, 0, ...c), [z0, z1]); surfaceDecal(m, "black", at, n, [ngon(10, 0.072, 0, ...c)], 0.016); } });
        m.scope("hatch", () => { const f = (a: number, b: number, c: number, d: number): Ring => rect(...(e > 0 ? [a, c, b, d] : [-b, c, -a, d]) as [number, number, number, number]); surfaceDecal(m, "skirtDark", at, n, [f(7.5, 7.51, 0.66, 0.935), f(7.83, 7.84, 0.66, 0.935), f(7.51, 7.83, 0.925, 0.935), f(7.51, 7.83, 0.66, 0.67)], 0.003); });
        m.scope("drain", () => surfaceDecal(m, "black", at, n, [ngon(8, 0.05, 0, e * 8.06, 0.7)], 0.004));
      }
      m.scope("panel joints", () => surfaceDecal(m, "skirtDark", at, n, [rect(-2.8, 0.945, 2.8, 0.955), ...[-1.75, -0.3, 1.2].map((x) => rect(x - 0.005, LOW + 0.02, x + 0.005, 0.945))], 0.003));
      m.scope("maker plate", () => {
        surfaceDecal(m, "white", at, n, [rect(-0.28, 1.06, 0.28, 1.21)], 0.004);
        surfaceDecal(m, "red", at, n, [rect(-0.28, 1.04, 0.28, 1.065), rect(-0.28, 1.205, 0.28, 1.23)], 0.006);
      });
      // the steps into the door, at the end on the viewer's left
      const xd = -s * 5.92;
      m.scope("door step", () => {
        surfaceDecal(m, "black", at, n, [roundRect(xd - 0.21, xd + 0.21, 1.07, 1.2, 0.06, 2)], 0.004);
        m.rod("rail", [xd - 0.17, 1.11, s * (Z + 0.012)], [xd + 0.17, 1.11, s * (Z + 0.012)], 0.012, 5);
        for (const x of [xd - 0.19, xd + 0.19]) block(m, "bogieLight", x - 0.02, x + 0.02, 0.5, CUT + 0.02, ...side(s, 1.35, 1.45));
        for (const y of [0.52, 0.78]) block(m, "bogieLight", xd - 0.19, xd + 0.19, y, y + 0.03, ...side(s, 1.24, 1.47));
      });
    }
  });
}

function ends(m: MeshBuilder): void {
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const along = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      const face = (z: number, y: number, d: number): Vec3 => [e * (BEAM + d), y, z];
      const n: Vec3 = [e, 0, 0];
      const bx = (mat: string, q: Ring, a: number, b: number) => { const [u, v] = along(a, b); m.sweep(mat, "x", q, u, q, v); };
      m.scope("drawgear", () => {
        bx("black", rect(-0.56, 0.76, 0.56, 1.27), 9.0, BEAM + 0.012);
        bx("skirt", roundRect(-0.24, 0.24, 0.83, 1.23, 0.08, 2), BEAM, BEAM + 0.035);
        surfaceDecal(m, "bolt", (z, y, d) => face(z, y, d), n, [-0.19, 0, 0.19].flatMap((z) => [0.88, 1.18].map((y) => ngon(4, 0.018, 0, z, y))), 0.039);
      });
      m.scope("buffers", () => {
        for (const z of [-0.875, 0.875])
          m.scope(z > 0 ? "right" : "left", () => {
            bx("skirt", roundRect(z - 0.2, z + 0.2, 0.86, 1.24, 0.06, 1), BEAM - 0.1, BEAM + 0.03);
            bx("buffer", ngon(10, 0.13, 0, z, 1.05), BEAM + 0.02, BUFFERS - 0.14);
            bx("steel", ngon(8, 0.1, 0, z, 1.05), BUFFERS - 0.14, BUFFERS - 0.04);
            m.scope("head", () => {
              bx("bufferHead", roundRect(z - 0.29, z + 0.29, 0.875, 1.225, 0.07, 2), BUFFERS - 0.045, BUFFERS);
              surfaceDecal(m, "bufferWear", (u, v, d) => [e * (BUFFERS + d), v, u], n, [ngon(12, 0.12, 0, z, 1.05)], 0.0035 - 0.004);
            });
            // the shunter's step over the buffer
            m.scope("tread", () => block(m, "skirtLight", ...along(BEAM - 0.06, BEAM + 0.15), 1.27, 1.295, z - 0.27, z + 0.27));
          });
      });
      m.scope("coupling", () => {
        bx("black", rect(-0.045, 0.99, 0.045, 1.11), BEAM + 0.03, BUFFERS - 0.2);
        const [h0, h1] = along(BUFFERS - 0.24, BUFFERS - 0.13);
        block(m, "black", h0, h1, 0.98, 1.17, -0.04, 0.04);
        for (const z of [-0.07, 0.07]) m.rod("bogieLight", [e * (BUFFERS - 0.2), 1.05, z], [e * (BUFFERS - 0.24), 0.68, z * 0.8], 0.017, 5);
        block(m, "bogieLight", ...along(BUFFERS - 0.28, BUFFERS - 0.2), 0.63, 0.69, -0.1, 0.1);
        m.rod("bogieLight", [e * (BUFFERS - 0.24), 0.66, 0], [e * (BUFFERS - 0.26), 0.45, 0], 0.02, 4);
      });
      m.scope("hoses", () => {
        for (const s of [-1, 1]) for (const [i, z] of [0.36, 0.5].entries()) {
          const pts: Vec3[] = [face(s * z, 1.16, 0), face(s * z, 1.12, 0.1), face(s * (z + 0.03), 0.92, 0.15), face(s * (z - 0.02), 0.66, 0.13), face(s * (z - 0.09), 0.58, 0.03 - 0.05 * i)];
          for (let k = 1; k < pts.length; k++) m.rod("black", pts[k - 1]!, pts[k]!, k === 1 ? 0.035 : 0.024, 4);
        }
      });
      m.scope("tow hooks", () => { for (const z of [-0.8, 0.8]) bx("black", ngon(8, 0.09, 0, z, 0.68), 8.9, 9.1); });
      // the plough's blade in three facets, leaning forward to its foot
      m.scope("plough", () => {
        const top: Array<[number, number]> = [[8.4, 1.22], [8.8, 0.72], [8.88, 0]], foot: Array<[number, number]> = [[8.52, 0.98], [8.95, 0.6], [9.03, 0]];
        for (const s of [-1, 1])
          for (let i = 1; i < 3; i++) {
            const p = (t: [number, number], y: number): Vec3 => [e * t[0], y, s * t[1]];
            for (const [a, b, c] of [[p(top[i - 1]!, 0.5), p(top[i]!, 0.5), p(foot[i]!, 0.15)], [p(top[i - 1]!, 0.5), p(foot[i]!, 0.15), p(foot[i - 1]!, 0.15)]] as Array<[Vec3, Vec3, Vec3]>)
              m.slab("plough", [a, b, c], [-e * 0.035, 0, 0]);
          }
        for (const z of [-0.6, 0.6]) block(m, "underframe", ...along(8.45, 8.85), 0.3, 0.49, z - 0.05, z + 0.05);
      });
    });
}

function bogie(m: MeshBuilder, xc: number): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  const P = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]) => [xc + u, y]);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx;
      const axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        sweepZ(m, "wheel", ngon(14, WHEEL_R * 0.84, 0, x, ay), side(s, 0.8, 0.825));
        m.scope("axle box", () => {
          // the low casting the two springs stand on, reaching in to its bush by the frame's middle
          const z = side(s, 0.96, 1.2), k = -Math.sign(dx);
          sweepZ(m, "bogieLight", P([[dx - 0.62, 0.38], [dx - 0.4, 0.25], [dx - 0.2, 0.2], [dx + 0.2, 0.2], [dx + 0.4, 0.25], [dx + 0.62, 0.38], [dx + 0.55, 0.43], [dx - 0.55, 0.43]]), z);
          const arm: Ring = P([[dx + k * 0.5, 0.36], [dx + k * 0.72, 0.36], [dx + k * 0.72, 0.52], [dx + k * 0.42, 0.44]]);
          sweepZ(m, "bogie", k > 0 ? arm : [...arm].reverse(), side(s, 0.98, 1.16));
          sweepZ(m, "bogieLight", ngon(6, 0.08, 0, xc + dx + k * 0.73, 0.44), side(s, 0.96, 1.22));
          sweepZ(m, "bogie", P([[dx - 0.17, 0.42], [dx + 0.17, 0.42], [dx + 0.14, 0.86], [dx - 0.14, 0.86]]), side(s, 0.9, 1.12));
          sweepZ(m, "bogieLight", ngon(10, 0.17, 0, x, ay + 0.04), side(s, 1.1, 1.24));
          sweepZ(m, "steel", ngon(8, 0.085, 0, x, ay + 0.04), side(s, 1.24, 1.29));
        });
        m.scope("primary suspension", () => {
          for (const d of [-0.34, 0.34]) {
            coil(m, "spring", x + d, s * 1.08, 0.425, 0.89, 0.135, 2, 6);
          }
          m.rod("bogieLight", [x + Math.sign(dx) * 0.6, 0.4, s * 1.14], [x + Math.sign(dx) * 0.58, 0.84, s * 1.14], 0.045, 6);
        });
      }
      const motor = ngon(10, 0.32, 0, x - Math.sign(dx) * 0.55, ay + 0.06);
      m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.17);
      sweepZ(m, "bogie", P([[-2.14, 0.88], [2.14, 0.88], [2.1, 1.02], [-2.1, 1.02]]), z);
      // the frame's belly between the wheels, hanging to the castings
      sweepZ(m, "bogie", P([[-0.42, 0.4], [0.42, 0.4], [0.82, 0.89], [-0.82, 0.89]]), z);
      sweepZ(m, "bogie", P([[-2.12, 0.62], [-2.02, 0.62], [-1.98, 0.89], [-2.12, 0.89]]), z);
      sweepZ(m, "bogie", P([[2.02, 0.62], [2.12, 0.62], [2.12, 0.89], [1.98, 0.89]]), z);
    }
    for (const x of [-2.07, 2.07]) block(m, "bogie", xc + x - 0.06, xc + x + 0.06, 0.8, 0.98, -0.91, 0.91);
    block(m, "bogie", xc - 0.32, xc + 0.32, 0.45, 0.98, -0.91, 0.91);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      // the bracket round the stop, the upright damper beside it, the lying one and its boxes
      const z = side(s, 1.17, 1.27);
      sweepZ(m, "bogieLight", P([[-0.18, 0.58], [0.18, 0.58], [0.25, 0.67], [-0.25, 0.67]]), z);
      for (const k of [-1, 1]) sweepZ(m, "bogieLight", k > 0 ? P([[0.15, 0.67], [0.25, 0.67], [0.27, 1.0], [0.18, 1.0]]) : P([[-0.25, 0.67], [-0.15, 0.67], [-0.18, 1.0], [-0.27, 1.0]]), z);
      sweepZ(m, "bogieLight", P([[-0.06, 0.8], [0.06, 0.8], [0.06, 1.02], [-0.06, 1.02]]), z);
      block(m, "orange", xc - 0.45 - 0.13, xc - 0.45 - 0.01, 0.78, 0.86, ...side(s, 1.2, 1.31));
      m.rod("damper", [xc - 0.52, 0.42, s * 1.24], [xc - 0.52, 0.72, s * 1.24], 0.05, 6);
      m.rod("damper", [xc - 0.52, 0.7, s * 1.24], [xc - 0.52, 1.0, s * 1.24], 0.062, 7);
      m.rod("damper", [xc + 0.44, 0.8, s * 1.25], [xc + 0.72, 0.83, s * 1.25], 0.04, 6);
      m.rod("damper", [xc + 0.7, 0.83, s * 1.25], [xc + 1.16, 0.88, s * 1.25], 0.062, 7);
      block(m, "damper", xc + 1.28, xc + 1.48, 0.89, 1.02, ...side(s, 1.19, 1.32));
      block(m, "damper", xc + 1.8, xc + 1.95, 0.8, 0.98, ...side(s, 1.19, 1.31));
      block(m, "yellow", xc - 0.98, xc - 0.8, 0.94, 0.99, ...side(s, 1.19, 1.3));
      block(m, "yellow", xc + 0.66, xc + 0.74, 0.9, 0.98, ...side(s, 1.22, 1.3));
    }
  });
  m.scope("rail brakes", () => {
    for (const s of [-1, 1]) {
      block(m, "damper", xc - 0.52, xc + 0.52, 0.09, 0.2, ...side(s, 0.69, 0.82));
      for (const d of [-0.36, 0.36]) block(m, "bogie", xc + d - 0.04, xc + d + 0.04, 0.19, 0.46, ...side(s, 0.72, 0.8));
    }
  });
  m.scope("sand pipes", () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) m.rod("black", [xc + k * 2.07, 0.84, s * 0.82], [xc + k * 1.99, 0.1, s * 0.74], 0.022, 4);
  });
}

/** The skirt and the ends (scope "body" of the design); the bogies are drawn by `obb1012Bogies`. */
export function obb1012Under(m: MeshBuilder): void {
  m.scope("frame", () => skirt(m));
  ends(m);
}

export function obb1012Bogies(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
}
