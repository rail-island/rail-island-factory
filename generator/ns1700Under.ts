// What the NS 1600 / 1700 (nl1700.ts) stands on and couples with, measured with the body (ns1700Body.ts).
//
// The space under the sill is full: on each side the body comes down on a bogie in two tapering grey brackets,
// each on a stack of rubber with a wedge shoe under it; a box and a brake cylinder fill the arch between them,
// every axle box stands between two coil springs on a deep arm, the outer one behind the step frame under the
// cab door. Between the bogies hangs the transformer's trough with its brackets, posts and compressors. The
// headstock carries the big rectangular buffers on square plates, the boxed draw hook, the air hoses with their
// red cocks, the heating cable on one side and its slack loop on the other, and a guard plate before each rail.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { BEAM } from "./ns1700Front.ts";
import { BEAM_Y, SILL } from "./ns1700Body.ts";

export const BUFFERS = 8.82, PIVOT = 4.847, HALF_BASE = 1.4, WHEEL_R = 0.625;
export const BUFFER = { z: 0.875, y: 0.985, w: 0.235, h: 0.168 } as const;

// --- the ends ----------------------------------------------------------------------------------------

function endGear(m: MeshBuilder, e: number): void {
  const n: Vec3 = [e, 0, 0], X = (x: number): number => e * x, line = (q: ReadonlyArray<readonly [number, number, number]>): Vec3[] => q.map(([x, y, z]): Vec3 => [X(x), y, e * z]);
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER.z, y = BUFFER.y, { w, h } = BUFFER;
        const tube = (mat: string, r0: number, r1: number, a: number, b: number, ends: boolean): void => m.sweep(mat, "x", ngon(12, r0, Math.PI / 12, z, y), X(a), ngon(12, r1, Math.PI / 12, z, y), X(b), ends);
        block(m, "beamGear", ...side(e, BEAM, BEAM + 0.045), y - 0.185, y + 0.185, z - 0.185, z + 0.185);
        for (const a of [-0.145, 0.145]) for (const b of [-0.145, 0.145]) surfaceDecal(m, "bolt", faceAt(e, BEAM + 0.045), n, [ngon(4, 0.026, 0, z + a, y + b)], 0.006);
        tube("bufferCase", 0.152, 0.136, BEAM + 0.045, 8.5, true);
        tube("rust", 0.12, 0.112, 8.5, 8.57, false);
        tube("bufferCase", 0.112, 0.112, 8.57, BUFFERS - 0.06, false);
        const head = (k: number, r: number): Ring => { const a = w - k, b = h - k; return [[z - a + r, y - b], [z + a - r, y - b], [z + a, y - b + r], [z + a, y + b - r], [z + a - r, y + b], [z - a + r, y + b], [z - a, y + b - r], [z - a, y - b + r]]; };
        m.sweep("bufferHead", "x", head(0.012, 0.05), X(BUFFERS - 0.06), head(0, 0.05), X(BUFFERS - 0.004));
        surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [ngon(12, 0.115, 0, z, y)], 0);
      });
  });
  m.scope("coupling", () => {
    // the raised cover over the draw gear with its slot, the hook through it, the screw coupling hanging
    block(m, "beamGear", ...side(e, BEAM, BEAM + 0.06), 0.795, 1.2, -0.24, 0.24);
    surfaceDecal(m, "pocket", faceAt(e, BEAM + 0.06), n, [rect(-0.205, 0.925, 0.205, 1.025)], 0.004);
    m.sweep("beam", "x", [[-0.33, BEAM_Y + 0.002], [-0.19, 0.47], [0.19, 0.47], [0.33, BEAM_Y + 0.002]], X(8.06), [[-0.33, BEAM_Y + 0.002], [-0.19, 0.47], [0.19, 0.47], [0.33, BEAM_Y + 0.002]], X(BEAM - 0.03));
    sweepZ(m, "coupling", [[X(8.2), 0.93], [X(8.45), 0.9], [X(8.53), 0.97], [X(8.52), 1.08], [X(8.46), 1.07], [X(8.43), 1.01], [X(8.2), 1.02]], [-0.035, 0.035]);
    for (const z of [-0.075, 0.075]) m.rod("coupling", [X(8.47), 1.0, z], [X(8.42), 0.69, z * 0.9], 0.022, 5);
    m.rod("coupling", [X(8.47), 0.99, -0.1], [X(8.47), 0.99, 0.1], 0.028, 6);
    m.rod("coupling", [X(8.42), 0.7, -0.13], [X(8.42), 0.7, 0.13], 0.034, 6);
    m.rod("steel", [X(8.42), 0.7, 0], [X(8.4), 0.5, 0], 0.03, 6);
    for (const z of [-0.07, 0.07]) m.rod("coupling", [X(8.42), 0.68, z], [X(8.38), 0.44, z], 0.018, 4);
    block(m, "coupling", ...side(e, 8.35, 8.42), 0.4, 0.45, -0.1, 0.1);
  });
  m.scope("air hoses", () => {
    for (const [z, y0, low] of [[0.7, 1.13, 0.5], [0.55, 1.06, 0.53], [-0.49, 1.08, 0.5], [-0.62, 1.16, 0.48]] as const) {
      const out = z > 0.6 || z < -0.6 ? 0.05 : -0.05;
      block(m, "valve", ...side(e, BEAM - 0.012, BEAM + 0.1), y0 - 0.05, y0 + 0.045, ...side(e, z - 0.045, z + 0.045));
      bentRod(m, "hose", line([[BEAM + 0.07, y0, z], [BEAM + 0.17, y0 - 0.03, z], [BEAM + 0.2, y0 - 0.25, z + out * 0.4], [BEAM + 0.17, low + 0.1, z], [BEAM + 0.1, low, z - out]]), 0.03, 4);
      // the cock's red lever
      m.rod("signal", [X(BEAM + 0.09), y0 + 0.03, e * (z + out * 1.5)], [X(BEAM + 0.07), y0 + 0.21, e * (z + out * 2)], 0.012, 4);
    }
  });
  m.scope("heating cable", () => {
    // the socket at the reader's right with its cable up again under the buffer, the slack loop at the left
    block(m, "beamGear", ...side(e, BEAM, BEAM + 0.1), 1.23, 1.35, ...side(e, -1.28, -1.16));
    boss(m, "valve", "x", ngon(8, 0.055, 0, e * -1.22, 1.13), X(BEAM - 0.012), X(BEAM + 0.11));
    block(m, "valve", ...side(e, BEAM + 0.02, BEAM + 0.1), 1.17, 1.23, ...side(e, -1.25, -1.19));
    bentRod(m, "hose", line([[BEAM + 0.08, 1.1, -1.22], [BEAM + 0.13, 0.75, -1.27], [BEAM + 0.16, 0.45, -1.25], [BEAM + 0.17, 0.31, -1.12], [BEAM + 0.15, 0.37, -0.95], [BEAM + 0.1, 0.56, -0.87], [BEAM + 0.05, 0.72, -0.85]]), 0.027, 4);
    block(m, "valve", ...side(e, 8.05, BEAM + 0.08), 0.66, 0.79, ...side(e, -0.93, -0.77));
    block(m, "beamGear", ...side(e, BEAM, BEAM + 0.12), 1.17, 1.28, ...side(e, 1.14, 1.3));
    bentRod(m, "hose", line([[8.1, 0.86, 1.24], [BEAM + 0.05, 0.72, 1.25], [BEAM + 0.1, 0.4, 1.29], [BEAM + 0.11, 0.2, 1.24], [BEAM + 0.11, 0.18, 1.16], [BEAM + 0.1, 0.38, 1.1], [BEAM + 0.05, 0.72, 1.1], [8.1, 0.86, 1.08]]), 0.023, 4);
  });
  m.scope("guards", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.72, plateOf = (k: number): Ring => [[z - 0.2 * k, 0.16], [z + 0.2 * k, 0.16], [z + 0.2 * k, 0.29], [z + 0.15 * k, 0.5], [z - 0.15 * k, 0.5], [z - 0.2 * k, 0.29]];
      m.sweep("guard", "x", plateOf(1), X(7.86), plateOf(1), X(7.9));
      surfaceDecal(m, "pocket", faceAt(e, 7.9), n, [rect(z - 0.06, 0.35, z + 0.06, 0.42)], 0.004);
      // the hanger down to it, the cocks and pipes crowded under the headstock
      sweepZ(m, "bogie", [[X(7.72), 1.15], [X(7.84), 1.15], [X(7.855), 0.34], [X(7.78), 0.34]], side(s, 0.62, 0.82));
      block(m, "bogie", ...side(e, 7.84, 8.0), 0.55, 0.83, ...side(s, 0.44, 0.7));
      m.rod("bogie", [X(8.0), 0.66, s * 0.35], [X(8.0), 0.66, s * 1.15], 0.035, 5);
      m.rod("bogie", [X(7.9), 0.45, s * 0.45], [X(7.25), 0.42, s * 0.95], 0.03, 4);
    }
    block(m, "underframe", ...side(e, 7.1, 7.8), 0.55, 1.18, -0.85, 0.85);
  });
}

// --- the bogies --------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  const r = WHEEL_R, ay = r * Math.cos(Math.PI / 20);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(20, r, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
    surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(20, 0.57, Math.PI / 20, x, ay)], 0.006);
    m.scope("axle box", () => {
      boss(m, "bogie", "z", ngon(10, 0.215, Math.PI / 10, x, ay), s * 0.806, s * 1.14);
      boss(m, "bogieLight", "z", ngon(10, 0.165, Math.PI / 10, x, ay), s * 1.14, s * 1.195);
      boss(m, "bogie", "z", ngon(6, 0.08, 0, x, ay), s * 1.195, s * 1.255);
    });
  }
}

/** A coil spring as a stack of rounds, wide and narrow by turns. */
function spring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, turns: number): void {
  const k = turns * 2, ring = (i: number): Ring => ngon(6, i % 2 ? 0.116 : 0.08, Math.PI / 6, x, z), y = (i: number): number => y0 + ((y1 - y0) * i) / k;
  for (let i = 0; i < k; i++) m.loft(i % 2 ? "spring" : "springLight", ring(i), y(i), ring(i + 1), y(i + 1), false);
}

function bogie(m: MeshBuilder, xc: number): void {
  const out = Math.sign(xc), at = (d: number): number => xc + out * d, cell = (a: number, b: number): [number, number] => { const p = at(a), q = at(b); return p < q ? [p, q] : [q, p]; };
  const poly = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([d, y]): [number, number] => [at(d), y]);
  for (const d of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, xc + d));
  for (const s of [-1, 1]) {
    m.scope("frame", () => {
      // the side beam, deep between the axles and carried over them, with the flange along its foot
      sweepZ(m, "bogie", poly([[-0.95, 0.24], [0.95, 0.24], [1.08, 0.5], [0.98, 0.9], [-0.98, 0.9], [-1.08, 0.5]]), side(s, 0.83, 1.02));
      sweepZ(m, "bogie", poly([[-2.06, 0.84], [2.06, 0.84], [2.06, 1.02], [-2.06, 1.02]]), side(s, 0.83, 1.06));
      block(m, "bogieLight", ...cell(-1.0, 1.0), 0.205, 0.245, ...side(s, 0.835, 1.26));
      for (const d of [-0.98, 0.94]) block(m, "bogieLight", ...cell(d, d + 0.04), 0.25, 0.6, ...side(s, 1.02, 1.212));
    });
    for (const k of [-1, 1])
      m.scope(k > 0 ? "outer axle" : "inner axle", () => {
        const a = k * HALF_BASE;
        // the arm under the box out to both springs' pans
        sweepZ(m, "bogie", poly([[a - 0.5, 0.33], [a - 0.3, 0.265], [a + 0.3, 0.265], [a + 0.5, 0.33], [a + 0.5, 0.385], [a - 0.5, 0.385]]), side(s, 0.88, 1.2));
        for (const d of [-0.365, 0.365]) {
          spring(m, at(a + d), s * 1.06, 0.385, 0.8, 3.5);
          block(m, "bogie", ...cell(a + d - 0.13, a + d + 0.13), 0.8, 0.842, ...side(s, 0.92, 1.19));
        }
      });
    m.scope("step frame", () => {
      // two slanting bars, a tread at the head and one at the foot, before the outer axle box
      for (const [h, f] of [[1.3, 1.36], [1.86, 1.94]] as const) sweepZ(m, "stepBar", poly([[h, 0.88], [h + 0.045, 0.88], [f + 0.045, 0.39], [f, 0.39]]), side(s, 1.34, 1.39));
      block(m, "bogieLight", ...cell(1.28, 1.93), 0.86, 0.9, ...side(s, 1.06, 1.42));
      block(m, "bogieLight", ...cell(1.34, 2.0), 0.365, 0.4, ...side(s, 1.1, 1.42));
      for (const d of [1.36, 1.94]) block(m, "bogie", ...cell(d, d + 0.045), 0.4, 0.47, ...side(s, 1.1, 1.34));
    });
    m.scope("arch", () => {
      // the box between the brackets with its lid, the brake cylinder over it, the plate behind
      block(m, "box", ...cell(-0.25, 0.27), 0.42, 0.62, ...side(s, 1.02, 1.32));
      surfaceDecal(m, "pocket", wallAt(s, 1.32), [0, 0, s], [[-0.085], [0.09]].map(([d]) => { const [p, q] = cell(d! - 0.006, d! + 0.006); return rect(p, 0.43, q, 0.61); }), 0.004);
      const y = 0.79, [p, q] = [at(-0.18), at(0.2)];
      m.sweep("bogieLight", "x", ngon(8, 0.068, Math.PI / 8, s * 1.13, y), Math.min(p, q), ngon(8, 0.068, Math.PI / 8, s * 1.13, y), Math.max(p, q));
      m.rod("steel", [at(0.2), y, s * 1.13], [at(0.34), y, s * 1.13], 0.026, 5);
    });
    m.scope("pipes", () => {
      // sand and brake pipes bent round the inner axle box
      bentRod(m, "pipe", [[at(-1.72), 1.0, s * 1.12], [at(-1.78), 0.72, s * 1.24], [at(-1.7), 0.5, s * 1.26], [at(-1.5), 0.47, s * 1.24]], 0.022, 4);
      bentRod(m, "pipe", [[at(2.03), 0.9, s * 0.98], [at(2.3), 0.62, s * 0.98], [at(2.26), 0.28, s * 0.86], [at(2.12), 0.2, s * 0.75]], 0.026, 4);
      m.rod("steel", [at(-1.95), 0.98, s * 1.18], [at(-1.95), 0.46, s * 1.18], 0.034, 6);
    });
  }
  for (const d of [-2.06, 2.06]) block(m, "bogie", ...cell(d - 0.06, d + 0.06), 0.85, 1.01, -0.85, 0.85);
  // the motor and the cross members between the wheels as one dark mass
  block(m, "underframe", xc - 2.15, xc + 2.15, 0.34, 1.03, -0.62, 0.62);
}

// --- what hangs from the body ------------------------------------------------------------------------

function bodyGear(m: MeshBuilder): void {
  for (const e of [-1, 1])
    for (const s of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} brackets`, () => {
        for (const k of [-1, 1]) {
          const c = k > 0 ? 0.66 : 0.555, x = (d: number): number => e * (PIVOT + k * (c + d));
          // tapering, curved away into the arch on its inner side
          const q: Ring = [[x(-0.13), 0.75], [x(0.13), 0.75], [x(0.165), SILL + 0.02], [x(-0.36), SILL + 0.02], [x(-0.27), 1.01], [x(-0.18), 0.91]];
          // as two convex pieces: the leg and the web running into the sill
          sweepZ(m, "hanger", [q[0]!, q[1]!, q[2]!, [x(-0.18), SILL + 0.02], q[5]!], side(s, 1.08, 1.41));
          sweepZ(m, "hanger", [q[5]!, [x(-0.18), SILL + 0.02], q[3]!, q[4]!], side(s, 1.08, 1.405));
          m.scope("rubber stack", () => {
            const cell = (h: number): [number, number] => side(1, Math.min(x(-h), x(h)), Math.max(x(-h), x(h)));
            for (const [y0, y1, h, z1, mat] of [[0.72, 0.752, 0.165, 1.445, "bogieLight"], [0.545, 0.72, 0.145, 1.4, "rubberStack"], [0.51, 0.545, 0.18, 1.45, "bogieLight"]] as const) block(m, mat, ...cell(h), y0, y1, ...side(s, 1.08, z1));
            surfaceDecal(m, "bogieLight", wallAt(s, 1.4), [0, 0, s], [0.6, 0.66].map((y) => { const [a, b] = cell(0.135); return rect(a, y, b, y + 0.009); }), 0.004);
            const [a, b] = cell(0.15), shoe: Ring = [[s * 1.03, 0.25], [s * 1.28, 0.25], [s * 1.47, 0.4], [s * 1.47, 0.44], [s * 1.32, 0.512], [s * 1.03, 0.512]];
            m.sweep("bogie", "x", shoe, a, shoe, b);
          });
        }
      });
  m.scope("trough", () => {
    // the transformer: wide under the sill, its deep tank off the middle
    block(m, "trough", -0.76, 0.78, 0.66, 1.09, -1.2, 1.2);
    for (const s of [-1, 1]) {
      sweepZ(m, "troughLight", [[-0.77, 0.64], [0.79, 0.64], [0.72, 0.99], [0.62, 1.085], [-0.6, 1.085], [-0.7, 0.99]], side(s, 1.2, 1.24));
      block(m, "trough", ...side(s, -0.32, 0.78), 0.27, 0.66, ...side(s, 0.02, 1.14));
      block(m, "underframe", ...side(s, -0.78, -0.33), 0.33, 0.66, ...side(s, 0.02, 1.05));
      block(m, "bogieLight", ...side(s, -0.33, 0.79), 0.59, 0.62, ...side(s, 1.1, 1.17));
      m.scope("brackets", () => {
        for (const k of [-1, 1]) {
          sweepZ(m, "box", [[k * 0.83, 0.77], [k * 1.06, 0.77], [k * 1.19, 1.09], [k * 0.74, 1.09]], side(s, 1.2, 1.38));
          const [a, b] = side(k, 0.87, 1.03);
          surfaceDecal(m, "pocket", wallAt(s, 1.38), [0, 0, s], [rect(a, 0.85, b, 1.04)], 0.004);
          block(m, "bogieLight", ...side(k, 0.8, 1.09), 0.74, 0.772, ...side(s, 1.16, 1.42));
          // the posts before the bogies, pointed at the foot
          sweepZ(m, "hanger", [[k * 2.24, 0.68], [k * 2.38, 0.59], [k * 2.57, 0.72], [k * 2.58, 1.09], [k * 2.24, 1.09]], side(s, 1.2, 1.39));
          block(m, "box", ...side(k, 1.45, 1.71), 0.67, 1.09, ...side(s, 1.06, 1.36));
          // the compressor's and the fan's drums across the engine
          m.sweep("trough", "z", ngon(10, 0.25, Math.PI / 10, k * 1.38, 0.83), s * 0.82, ngon(10, 0.25, Math.PI / 10, k * 1.38, 0.83), s * 1.05);
          surfaceDecal(m, "pocket", wallAt(s, 1.05), [0, 0, s], [ngon(10, 0.16, 0, k * 1.38, 0.8)], 0.004);
          bentRod(m, "pipe", [[k * 1.9, 1.08, s * 1.25], [k * 1.92, 0.62, s * 1.27], [k * 1.75, 0.5, s * 1.25], [k * 1.35, 0.52, s * 1.1]], 0.024, 4);
        }
      });
    }
  });
  m.scope("floor gear", () => {
    for (const k of [-1, 1]) block(m, "underframe", ...side(k, 1.0, 2.62), 0.68, 1.12, -0.85, 0.85);
  });
}

export function ns1700Under(m: MeshBuilder): void {
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e));
  m.scope("body gear", () => bodyGear(m));
}
