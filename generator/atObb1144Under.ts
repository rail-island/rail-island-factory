// What the OBB 1044 / 1144 (atObb1144.ts) stands on and carries on its roof, from the same photographs as the
// body (atObb1144Body.ts): bogies 8.0 m apart with wheels of 1.3 m, nearly hidden in the shade under the plain
// skirt; before them stand the lit parts - the discs on the axle boxes, the flat strut from the skirt to the
// spring's pan, the damper lying along the frame, the steps, and the equipment boxes, which differ side to side.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, singleArm, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { BEAM, BEAM_Y, DECK, FOOT, W, pair } from "./atObb1144Body.ts";

export const BUFFERS = 8.05, PIVOT = 4, HALF_BASE = 1.45, WHEEL_R = 0.65;
const BUFFER_Y = 1.066, BUFFER_Z = 0.877;

// --- the ends under the lip -----------------------------------------------------------------------------

function endGear(m: MeshBuilder, e: number, skirt: string): void {
  const n: Vec3 = [e, 0, 0], X = (x: number): number => e * x;
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z, y = BUFFER_Y;
        block(m, skirt, ...pair(e, 7.4, BEAM), y - 0.17, y + 0.17, ...side(s, BUFFER_Z - 0.21, BUFFER_Z + 0.21));
        m.sweep("bufferCase", "x", ngon(12, 0.14, 0, z, y), X(BEAM - 0.02), ngon(12, 0.125, 0, z, y), X(BUFFERS - 0.17));
        m.sweep("steel", "x", ngon(12, 0.095, 0, z, y), X(BUFFERS - 0.17), ngon(12, 0.095, 0, z, y), X(BUFFERS - 0.035), false);
        const plate = (u: number, v: number, k: number): Ring => [[z - u + k, y - v], [z + u - k, y - v], [z + u, y - v + k], [z + u, y + v - k], [z + u - k, y + v], [z - u + k, y + v], [z - u, y + v - k], [z - u, y - v + k]];
        m.scope("head", () => {
          m.sweep("bufferHead", "x", plate(0.26, 0.175, 0.05), X(BUFFERS - 0.035), plate(0.26, 0.175, 0.05), X(BUFFERS - 0.004));
          surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [plate(0.18, 0.12, 0.06)], 0);
        });
      });
  });
  m.scope("coupling", () => {
    const y = 1.045, x = BEAM + 0.05;
    boss(m, "coupling", "x", ngon(12, 0.225, Math.PI / 12, 0, y), X(BEAM - 0.03), X(x));
    const bolts: Ring[] = [];
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; bolts.push(ngon(4, 0.02, 0, 0.188 * Math.cos(a), y + 0.188 * Math.sin(a))); }
    surfaceDecal(m, "bolt", faceAt(e, x), n, bolts, 0.004);
    surfaceDecal(m, "pocket", faceAt(e, x), n, [ngon(8, 0.13, Math.PI / 8, 0, y)], 0.004);
    block(m, "bogieLight", ...pair(e, x - 0.01, x + 0.19), y - 0.045, y + 0.04, -0.04, 0.04);
    m.rod("bogieLight", [X(x + 0.16), y, 0], [X(x + 0.25), y + 0.13, 0], 0.04, 6);
    for (const z of [-0.075, 0.075]) m.rod("coupling", [X(x + 0.13), y - 0.01, z], [X(x + 0.17), 0.7, z], 0.022, 5);
    m.rod("coupling", [X(x + 0.17), 0.75, 0], [X(x + 0.17), 0.5, 0], 0.045, 6);
    m.rod("coupling", [X(x + 0.17), 0.73, -0.12], [X(x + 0.17), 0.73, 0.12], 0.026, 6);
    for (const z of [-0.07, 0.07]) m.rod("coupling", [X(x + 0.17), 0.54, z], [X(x + 0.18), 0.37, z * 0.6], 0.02, 5);
  });
  m.scope("hoses", () => {
    for (const [i, z] of [-0.5, -0.4, 0.4, 0.5].entries()) {
      bentRod(m, "hose", ([[BEAM - 0.03, 1.13, z], [BEAM + 0.09, 1.11, z], [BEAM + 0.17, 0.88, z * 1.04], [BEAM + 0.15, 0.7, z * 1.02], [BEAM + 0.05, 0.64, z * 0.97]] as const).map(([x, y, w]): Vec3 => [X(x), y, w]), 0.028, 4);
      block(m, "bogieLight", ...pair(e, BEAM - 0.03, BEAM + 0.1), 1.1, 1.18, z - 0.035, z + 0.035);
      m.rod(i % 3 === 0 ? "hoseYellow" : "hoseRed", [X(BEAM + 0.06), 1.17, z], [X(BEAM + 0.06), 1.23, z], 0.014, 4, false);
    }
  });
  m.scope("under the beam", () => {
    for (const s of [-1, 1]) {
      // the shunter's step on its broad hanger, the box behind the corner
      block(m, skirt, ...pair(e, 7.16, 7.36), 0.53, BEAM_Y, ...side(s, 1.36, 1.4));
      block(m, "step", ...pair(e, 7.06, 7.42), 0.48, 0.53, ...side(s, 1.14, 1.43));
      block(m, "bogieLight", ...pair(e, 6.42, 6.82), 0.62, BEAM_Y + 0.02, ...side(s, 1.12, 1.36));
    }
  });
  m.scope("plough", () => {
    // one broad sheet straight across, its wings swept back: upright below the beam, from the knee drawn in to its foot
    const ROWS: ReadonlyArray<readonly [number, ReadonlyArray<readonly [number, number]>]> = [
      [0.19, [[7.08, -1.24], [7.54, -1.06], [7.54, 1.06], [7.08, 1.24]]],
      [0.56, [[6.86, -1.42], [7.42, -1.3], [7.42, 1.3], [6.86, 1.42]]],
      [0.76, [[6.82, -1.42], [7.38, -1.3], [7.38, 1.3], [6.82, 1.42]]],
    ];
    const v = (r: number, k: number, d: number): Vec3 => [X(ROWS[r]![1][k]![0] - d), ROWS[r]![0], ROWS[r]![1][k]![1]];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
    for (let i = 1; i < 4; i++) {
      const o: Vec3 = [e, 0, (i - 2) * 1.5];
      for (const r of [1, 2]) {
        m.facets("plough", quad(v(r - 1, i - 1, 0), v(r - 1, i, 0), v(r, i, 0), v(r, i - 1, 0)), o);
        m.facets("underframe", quad(v(r - 1, i - 1, 0.02), v(r - 1, i, 0.02), v(r, i, 0.02), v(r, i - 1, 0.02)), [-o[0], 0, -o[2]]);
      }
      m.facets("plough", quad(v(0, i - 1, 0), v(0, i, 0), v(0, i, 0.02), v(0, i - 1, 0.02)), [0, -1, 0]);
      m.facets("plough", quad(v(2, i - 1, 0), v(2, i, 0), v(2, i, 0.02), v(2, i - 1, 0.02)), [0, 1, 0]);
    }
    for (const [k, o] of [[0, -1], [3, 1]] as const) for (const r of [1, 2]) m.facets("plough", quad(v(r - 1, k, 0), v(r, k, 0), v(r, k, 0.02), v(r - 1, k, 0.02)), [-e * 0.1, 0, o]);
    // the dark behind the gap over it
    block(m, "underframe", ...pair(e, 7.02, 7.12), 0.6, BEAM_Y + 0.02, -1.1, 1.1);
    for (const z of [-0.7, 0.7]) sweepZ(m, "underframe", ([[6.95, BEAM_Y], [7.2, BEAM_Y], [7.4, 0.45], [7.28, 0.4]] as const).map(([a, y]): [number, number] => [X(a), y]), [z - 0.04, z + 0.04]);
  });
}

// --- the bogies ---------------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number, inward: number): void {
  const r = WHEEL_R, ay = r * Math.cos(Math.PI / 20), axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(20, r, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
    surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(20, 0.61, Math.PI / 20, x, ay)], 0.006);
    m.scope("axle box", () => {
      // the guide arm along the frame, the box, the bright disc on its end
      sweepZ(m, "bogie", [[x - 0.62, ay - 0.1], [x + 0.62, ay - 0.1], [x + 0.62, ay + 0.04], [x + 0.2, ay + 0.2], [x - 0.2, ay + 0.2], [x - 0.62, ay + 0.04]], side(s, 0.98, 1.16));
      boss(m, "bogie", "z", ngon(10, 0.21, Math.PI / 10, x, ay), s * 0.8, s * 1.27);
      boss(m, "axleDisc", "z", ngon(10, 0.115, Math.PI / 10, x, ay), s * 1.27, s * 1.34);
      surfaceDecal(m, "bogie", wallAt(s, 1.34), [0, 0, s], [ngon(6, 0.05, 0, x, ay)], 0.004);
      for (const d of [-0.44, 0.44]) m.prism("spring", ngon(8, 0.1, 0, x + d, s * 1.07), ay + 0.03, 0.9);
    });
  }
  const motor = ngon(8, 0.38, 0, x + inward * 0.62, 0.68);
  m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
}

function bogie(m: MeshBuilder, xc: number): void {
  const k = Math.sign(xc);
  for (const d of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, xc + d, -Math.sign(d)));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // a deep side beam over the axles, dropped to a trough between them
      sweepZ(m, "bogie", [[xc - 2.05, 0.8], [xc + 2.05, 0.8], [xc + 2.05, 0.93], [xc - 2.05, 0.93]], side(s, 0.84, 1.2));
      sweepZ(m, "bogie", [[xc - 0.7, 0.34], [xc + 0.7, 0.34], [xc + 0.86, 0.8], [xc - 0.86, 0.8]], side(s, 0.84, 1.1));
      block(m, "bogieLight", xc - 0.7, xc + 0.7, 0.34, 0.375, ...side(s, 1.1, 1.17));
    }
    for (const d of [-2.0, -0.4, 0.4, 2.0]) block(m, "bogie", xc + d - 0.07, xc + d + 0.07, 0.5, 0.9, -0.85, 0.85);
  });
  m.scope("body springs", () => {
    for (const s of [-1, 1]) {
      // the pan carrying the coil springs, the flat strut standing on it
      const x = k * 3.94, y = 0.47;
      block(m, "bogieLight", x - 0.42, x + 0.34, y - 0.05, y + 0.05, ...side(s, 1.1, 1.36));
      block(m, "bogieLight", ...pair(k, 3.54, 3.58), y + 0.05, y + 0.14, ...side(s, 1.12, 1.35));
      for (const d of [-0.25, 0.23]) for (let i = 0; i < 5; i++) { const u = y + 0.05 + i * 0.082, c = ngon(8, 0.115, 0, x + d, s * 1.2), q = ngon(8, 0.085, 0, x + d, s * 1.2); m.loft("spring", i % 2 ? c : q, u, i % 2 ? q : c, u + 0.082, false); }
    }
  });
  m.scope("damper", () => {
    // lying along the frame between the strut and the inner axle, its bracket hung from the frame
    for (const s of [-1, 1]) {
      const [y, z] = [0.76, s * 1.28];
      m.rod("bogieLight", [k * 3.5, y, z], [k * 3.12, y, z], 0.03, 6);
      m.rod("bogieLight", [k * 3.32, y, z], [k * 2.98, y - 0.005, z], 0.055, 8);
      sweepZ(m, "bogieLight", [[k * 2.82, 0.56], [k * 2.94, 0.56], [k * 2.99, 0.93], [k * 2.8, 0.93]], side(s, 1.2, 1.33));
    }
  });
}

/** The equipment boxes under the skirt between the bogies, by side: [x0, x1, y0, its material, a chamfered foot]. */
const BOXES: ReadonlyArray<readonly [number, readonly [number, number], number, string, boolean]> = [
  [-1, [1.2, 1.64], 0.42, "boxLight", true], [-1, [-0.1, 1.06], 0.38, "box", false], [-1, [-1.06, -0.4], 0.4, "box", false], [-1, [-2.38, -1.97], 0.42, "boxLight", true],
  [1, [-1.06, -0.14], 0.57, "box", false], [1, [0.04, 0.61], 0.45, "boxLight", false], [1, [0.65, 1.6], 0.43, "boxLight", false], [1, [-2.2, -1.75], 0.5, "boxLight", true],
];

export function obb1144Under(m: MeshBuilder, skirt: string): void {
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT))); });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, skirt));
  m.scope("body gear", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          m.scope("strut", () => {
            const x = e * 3.94, z = s * 1.4;
            for (const y of [0.9, 0.55]) m.sweep("axleDisc", "z", ngon(8, 0.05, 0, x, y), z - 0.05, ngon(8, 0.05, 0, x, y), z + 0.05);
            sweepZ(m, "bogieLight", [[x - 0.045, 0.55], [x + 0.045, 0.55], [x + 0.06, 0.72], [x + 0.045, 0.9], [x - 0.045, 0.9], [x - 0.06, 0.72]], side(s, 1.375, 1.425));
          });
          m.scope("ladder", () => {
            const [a, b] = pair(e, 4.36, 4.9);
            for (const u of [a, b - 0.05]) block(m, "ladder", u, u + 0.05, 0.47, FOOT, ...side(s, W - 0.14, W - 0.03));
            for (const y of [0.47, 0.76]) block(m, "ladder", a + 0.05, b - 0.05, y, y + 0.035, ...side(s, 1.22, W - 0.03));
          });
        });
    m.scope("belly", () => block(m, "underframe", -2.1, 2.1, 0.515, 0.942, -1.02, 1.02));
    m.scope("equipment boxes", () => {
      for (const [s, [a, b], y, mat, cut] of BOXES) {
        const z: [number, number] = side(s, 1.05, 1.36);
        sweepZ(m, mat, cut ? [[a + 0.16, y], [b, y], [b, 0.945], [a, 0.945], [a, y + 0.14]] : rect(a, y, b, 0.945), z);
        surfaceDecal(m, "seam", wallAt(s, 1.36), [0, 0, s], cut ? [rect(a + 0.07, 0.72, b - 0.07, 0.732)] : [rect(a + 0.03, 0.82, b - 0.03, 0.832), rect(a + 0.03, y + 0.1, b - 0.03, y + 0.112)], 0.004);
      }
    });
  });
}

// --- the roof ------------------------------------------------------------------------------------------------

function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, k = 3): void {
  const mat = "insulator", h = (y1 - y0) / k, wide = ngon(6, r, 0, x, z), core = ngon(6, r * 0.55, 0, x, z);
  for (let i = 0; i < k; i++) { m.loft(mat, core, y0 + h * i, wide, y0 + h * (i + 0.35), false); m.loft(mat, wide, y0 + h * (i + 0.35), core, y0 + h * (i + 1), i === k - 1); }
}

export function obb1144Roof(m: MeshBuilder, later: boolean): void {
  m.scope("cab roofs", () => {
    for (const e of [-1, 1]) {
      // the pair of whistles beside the middle, the aerial
      for (const z of [0, -e * 0.18]) {
        m.sweep("whistle", "x", ngon(8, 0.03, 0, z, 3.98), e * 6.45, ngon(8, 0.04, 0, z, 3.98), e * 6.6, false);
        m.sweep("whistle", "x", ngon(8, 0.04, 0, z, 3.98), e * 6.6, ngon(8, 0.08, 0, z, 3.98), e * 6.78);
        surfaceDecal(m, "pocket", faceAt(e, 6.78), [e, 0, 0], [ngon(8, 0.06, 0, z, 3.98)], 0.004);
      }
      block(m, "whistle", ...pair(e, 6.42, 6.54), 3.88, 4.06, ...pair(-e, -0.06, 0.24));
      m.prism("white", ngon(6, 0.035, 0, e * 6.85, e * 0.28), 3.85, 4.03);
    }
  });
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        // hinged toward the middle of the roof, the knee out over the cab
        singleArm(m, { xc: e * 4.5, ownInsulators: true, roofY: DECK, baseY: DECK + 0.25, h: -e, raised: e < 0, lower: 1.7, upper: 2.42, armMat: "pantoArm" });
        for (const [x, z] of [[3.97, -0.45], [3.97, 0.45], [4.85, 0]] as const) insulator(m, e * x, e * z, DECK - 0.005, DECK + 0.255, 0.09);
        // the drive's drum and the springs along the base
        m.sweep("breaker", "x", ngon(8, 0.09, 0, 0, DECK + 0.42), e * 4.62, ngon(8, 0.09, 0, 0, DECK + 0.42), e * 5.02);
        for (const z of [-0.17, 0.17]) m.rod("spring", [e * 4.05, DECK + 0.33, z], [e * 4.75, DECK + 0.33, z], 0.05, 6);
      });
  });
  m.scope("roof line", () => {
    // seen from the right: the bushing's wide ribbed drum, its post, the breaker standing on its insulator, the posts to the front pantograph
    const z = later ? -0.5 : 0.35, y = DECK + 0.32;
    m.scope("bushing", () => {
      const wide = ngon(10, 0.22, 0, -1.02, z), core = ngon(10, 0.18, 0, -1.02, z);
      for (let i = 0; i < 4; i++) { const y0 = DECK - 0.005 + i * 0.11; m.loft("bushing", core, y0, wide, y0 + 0.035, false); m.loft("bushing", wide, y0 + 0.035, core, y0 + 0.11, i === 3); }
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; m.rod("steel", [-1.02 + 0.13 * Math.cos(a), DECK + 0.43, z + 0.13 * Math.sin(a)], [-1.02 + 0.13 * Math.cos(a), DECK + 0.54, z + 0.13 * Math.sin(a)], 0.014, 4); }
    });
    for (const x of (later ? [-3.3, -0.66, 0.07, 2.85] : [-3.3, -0.66, 0.07, 0.95, 2.85])) insulator(m, x, z, DECK - 0.005, y, 0.09, 4);
    m.scope("main breaker", () => {
      if (later) {
        // a drum lying before its drive, on two posts
        for (const x of [0.6, 1.08]) insulator(m, x, z, DECK - 0.005, DECK + 0.37, 0.1, 4);
        m.sweep("breaker", "x", ngon(10, 0.1, 0, z, DECK + 0.46), 0.8, ngon(10, 0.1, 0, z, DECK + 0.46), 1.25);
        block(m, "bogieLight", 0.45, 0.8, DECK + 0.36, DECK + 0.55, z - 0.09, z + 0.09);
        return;
      }
      m.prism("breaker", ngon(8, 0.13, 0, 0.5, z), DECK - 0.005, DECK + 0.07);
      insulator(m, 0.5, z, DECK + 0.07, DECK + 0.56, 0.13, 5);
      m.prism("steel", ngon(8, 0.07, 0, 0.5, z), DECK + 0.56, DECK + 0.62);
    });
    const lead = (q: ReadonlyArray<readonly [number, number]>): void => bentRod(m, "pantoArm", q.map(([x, v]): Vec3 => [x, v, z]), 0.018, 4);
    lead([[-3.95, DECK + 0.29], [-3.6, y + 0.1], [-3.3, y - 0.02]]);
    lead([[-3.3, y - 0.02], [-3.05, y + 0.05], [-1.35, y + 0.08], [-1.08, DECK + 0.43]]);
    lead([[-0.96, DECK + 0.43], [-0.66, y - 0.01], [0.07, y - 0.01], [later ? 0.47 : 0.42, later ? y + 0.12 : y + 0.02]]);
    if (later) lead([[1.24, DECK + 0.46], [1.5, y + 0.12], [2.6, y + 0.08], [2.85, y - 0.01]]);
    else lead([[0.56, DECK + 0.58], [0.95, y - 0.01], [1.2, y + 0.02], [2.85, y - 0.01]]);
    lead([[2.85, y - 0.01], [3.3, y + 0.1], [3.95, DECK + 0.29]]);
  });
}
