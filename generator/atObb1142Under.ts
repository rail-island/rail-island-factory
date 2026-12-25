// What the OBB 1042 / 1142 (atObb1142.ts) stands on and carries on its roof, from the same photographs as
// the body (atObb1142Body.ts; the running gear above all on 1142 621 and 694).
//
// Under each arch a cast saddle rides on the axle box with a domed spring cap on either side; the body hangs
// on a bracket under each tongue of the skirt, over a laminated spring; sand boxes at the bogies' ends, the
// ladder under each door, a pipe across behind the beam, the wide plough. On the roof the machine room's
// raised casing with sloping, grilled flanks, four tapering fan housings, the lead between the pantographs.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, side } from "./vehicleParts.ts";
import { ARCH, BEAM, BEAM_Y, PIVOT, W, bentRod } from "./atObb1142Body.ts";

export const BUFFERS = 8.11, HALF_BASE = 1.69, WHEEL_R = 0.625;
const BUFFER_Y = 1.04, BUFFER_Z = 0.875;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

// --- the ends under the beam ------------------------------------------------------------------------

function endGear(m: MeshBuilder, e: number, skirt: string): void {
  const n: Vec3 = [e, 0, 0], X = (x: number): number => e * x;
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z, y = BUFFER_Y;
        block(m, skirt, ...pair(e, BEAM - 0.02, BEAM + 0.03), y - 0.17, y + 0.17, z - 0.19, z + 0.19);
        const tube = (mat: string, r0: number, r1: number, a: number, b: number) => m.sweep(mat, "x", ngon(12, r0, 0, z, y), X(a), ngon(12, r1, 0, z, y), X(b), false);
        tube("bufferCase", 0.135, 0.125, BEAM + 0.03, BUFFERS - 0.2);
        m.facets("bufferCase", ngon(12, 0.125, 0, z, y).slice(2).flatMap((q, i): Vec3[] => { const o = ngon(12, 0.125, 0, z, y); return [[X(BUFFERS - 0.2), o[0]![1], o[0]![0]], [X(BUFFERS - 0.2), o[i + 1]![1], o[i + 1]![0]], [X(BUFFERS - 0.2), q[1], q[0]]]; }), n);
        tube("steel", 0.1, 0.1, BUFFERS - 0.2, BUFFERS - 0.035);
        const plate = (u: number, v: number, k: number): Ring => [[z - u + k, y - v], [z + u - k, y - v], [z + u, y - v + k], [z + u, y + v - k], [z + u - k, y + v], [z - u + k, y + v], [z - u, y + v - k], [z - u, y - v + k]];
        m.scope("head", () => {
          m.sweep("bufferHead", "x", plate(0.29, 0.17, 0.05), X(BUFFERS - 0.035), plate(0.29, 0.17, 0.05), X(BUFFERS - 0.004));
          surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [plate(0.2, 0.13, 0.07)], 0);
        });
      });
  });
  m.scope("coupling", () => {
    boss(m, "coupling", "x", ngon(8, 0.21, Math.PI / 8, 0, 1.03), X(BEAM - 0.01), X(BEAM + 0.05));
    const bolts: Ring[] = [];
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; bolts.push(ngon(4, 0.022, 0, 0.165 * Math.cos(a), 1.03 + 0.165 * Math.sin(a))); }
    surfaceDecal(m, "bolt", faceAt(e, BEAM + 0.05), n, bolts, 0.004);
    surfaceDecal(m, "pocket", faceAt(e, BEAM + 0.05), n, [ngon(8, 0.115, Math.PI / 8, 0, 1.03)], 0.004);
    block(m, "steel", ...pair(e, BEAM + 0.04, BEAM + 0.28), 0.98, 1.06, -0.04, 0.04);
    m.rod("steel", [X(BEAM + 0.25), 1.02, 0], [X(BEAM + 0.33), 1.15, 0], 0.04, 6);
    for (const z of [-0.075, 0.075]) m.rod("coupling", [X(BEAM + 0.2), 1.04, z], [X(BEAM + 0.23), 0.68, z], 0.022, 5, false);
    m.rod("coupling", [X(BEAM + 0.23), 0.72, 0], [X(BEAM + 0.23), 0.46, 0], 0.045, 6);
    m.rod("coupling", [X(BEAM + 0.23), 0.7, -0.12], [X(BEAM + 0.23), 0.7, 0.12], 0.026, 6);
    for (const z of [-0.07, 0.07]) m.rod("coupling", [X(BEAM + 0.23), 0.5, z], [X(BEAM + 0.25), 0.33, z * 0.6], 0.02, 5);
  });
  m.scope("hoses", () => {
    for (const [i, z] of [-0.47, -0.36, 0.36, 0.47].entries()) {
      bentRod(m, "hose", ([[BEAM - 0.02, 1.12, z], [BEAM + 0.09, 1.1, z], [BEAM + 0.17, 0.86, z * 1.05], [BEAM + 0.15, 0.62, z * 1.02], [BEAM + 0.05, 0.56, z * 0.96]] as const).map(([x, y, w]): Vec3 => [X(x), y, w]), 0.028, 4);
      block(m, "steel", ...pair(e, BEAM - 0.01, BEAM + 0.1), 1.09, 1.17, z - 0.035, z + 0.035);
      m.rod(i % 3 === 0 ? "hoseYellow" : "hoseRed", [X(BEAM + 0.06), 1.16, z], [X(BEAM + 0.06), 1.23, z], 0.014, 4, false);
    }
    // the electric sockets hung under the beam's corners, their red covers
    for (const s of [-1, 1]) {
      block(m, "coupling", ...pair(e, BEAM - 0.16, BEAM + 0.02), 0.64, 0.82, ...side(s, 0.98, 1.16));
      m.rod("coupling", [X(BEAM - 0.02), 0.72, s * 1.07], [X(BEAM + 0.1), 0.67, s * 1.07], 0.07, 6);
      m.rod("hoseRed", [X(BEAM + 0.09), 0.67, s * 1.07], [X(BEAM + 0.11), 0.55, s * 1.07], 0.022, 5);
    }
  });
  m.scope("under the beam", () => {
    // the pipe across, the tapering boxes behind the corners, the shunter's steps before them
    m.sweep("pipe", "z", ngon(10, 0.13, 0, X(7.32), 0.69), -1.05, ngon(10, 0.13, 0, X(7.32), 0.69), 1.05);
    for (const s of [-1, 1]) {
      const at = (a: number, b: number, z0: number, z1: number): Ring => { const [x0, x1] = pair(e, a, b), [u, v] = side(s, z0, z1); return [[x0, u], [x0, v], [x1, v], [x1, u]]; };
      m.loft(skirt, at(6.86, 7.1, 1.02, 1.14), 0.56, at(6.6, 7.35, 0.98, 1.24), BEAM_Y - 0.002, false);
      m.cap("underframe", at(6.86, 7.1, 1.02, 1.14), 0.56, false);
      block(m, skirt, ...pair(e, 7.2, 7.34), 0.49, BEAM_Y - 0.002, ...side(s, 1.2, 1.24));
      block(m, "step", ...pair(e, 7.08, 7.48), 0.45, 0.49, ...side(s, 1.06, 1.3));
    }
  });
  m.scope("plough", () => {
    // one wide sheet, straight across and swept back at the sides, narrower at the foot
    const top: Array<[number, number]> = [[6.72, -1.32], [7.3, -1.17], [7.3, 1.17], [6.72, 1.32]], foot: Array<[number, number]> = [[6.9, -1.24], [7.44, -1.08], [7.44, 1.08], [6.9, 1.24]];
    const [y1, y0] = [0.62, 0.135];
    for (let i = 1; i < 4; i++) {
      const v = (p: [number, number], y: number, d: number): Vec3 => [X(p[0] - d), y, p[1]];
      const q = (d: number): Vec3[] => [v(foot[i - 1]!, y0, d), v(foot[i]!, y0, d), v(top[i]!, y1, d), v(foot[i - 1]!, y0, d), v(top[i]!, y1, d), v(top[i - 1]!, y1, d)];
      const o: Vec3 = [e, 0, (i - 2) * 1.5];
      m.facets("plough", q(0), o);
      m.facets("underframe", q(0.02), [-o[0], 0, -o[2]]);
      m.facets("plough", [v(foot[i - 1]!, y0, 0), v(foot[i]!, y0, 0), v(foot[i]!, y0, 0.02), v(foot[i - 1]!, y0, 0), v(foot[i]!, y0, 0.02), v(foot[i - 1]!, y0, 0.02)], [0, -1, 0]);
      m.facets("plough", [v(top[i - 1]!, y1, 0), v(top[i]!, y1, 0), v(top[i]!, y1, 0.02), v(top[i - 1]!, y1, 0), v(top[i]!, y1, 0.02), v(top[i - 1]!, y1, 0.02)], [0, 1, 0]);
    }
    for (const [k, o] of [[0, -1], [3, 1]] as const) {
      const v = (p: [number, number], y: number, d: number): Vec3 => [X(p[0] - d), y, p[1]], [f, t] = [foot[k]!, top[k]!];
      m.facets("plough", [v(f, y0, 0), v(t, y1, 0), v(t, y1, 0.02), v(f, y0, 0), v(t, y1, 0.02), v(f, y0, 0.02)], [-e * 0.1, 0, o]);
    }
    for (const z of [-0.7, 0.7]) sweepZ(m, "underframe", ([[7.0, 0.83], [7.16, 0.83], [7.34, 0.45], [7.24, 0.4]] as const).map(([a, y]): [number, number] => [X(a), y]), [z - 0.04, z + 0.04]);
  });
}

// --- the bogies --------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number, inward: number): void {
  const r = WHEEL_R, ay = r * Math.cos(Math.PI / 20);
  const axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(20, r, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
    surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(20, 0.585, Math.PI / 20, x, ay)], 0.006);
    m.scope("axle box", () => {
      boss(m, "bogie", "z", ngon(10, 0.2, Math.PI / 10, x, ay + 0.03), s * 0.8, s * 1.27);
      boss(m, "bogieLight", "z", ngon(10, 0.15, Math.PI / 10, x, ay + 0.03), s * 1.27, s * 1.33);
      surfaceDecal(m, "bogie", wallAt(s, 1.33), [0, 0, s], [ngon(8, 0.09, 0, x, ay + 0.03)], 0.004);
    });
    m.scope("saddle", () => {
      // the cast arms to both sides, turned up at their ends, a flange along the foot
      for (const k of [-1, 1]) {
        const q: Ring = [[0.12, -0.12], [0.6, -0.1], [0.6, 0.1], [0.5, 0.12], [0.12, 0.1]];
        sweepZ(m, "bogie", q.map(([u, v]): [number, number] => [x + k * u, ay + v]), side(s, 1.0, 1.2));
        block(m, "bogieLight", ...pair(k, k * x + 0.13, k * x + 0.61), ay - 0.13, ay - 0.1, ...side(s, 1.01, 1.26));
        const dome = Array.from({ length: 5 }, (_, i): [number, number] => { const a = (i * Math.PI) / 4; return [x + k * 0.33 - 0.2 * Math.cos(a), ay + 0.075 + 0.13 * Math.sin(a)]; });
        sweepZ(m, "bogieLight", dome, side(s, 0.98, 1.265));
        m.prism("spring", ngon(6, 0.1, 0, x + k * 0.33, s * 1.12), ay + 0.19, 0.925);
      }
    });
  }
  const motor = ngon(8, 0.36, 0, x + inward * 0.62, 0.66);
  m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
}

function bogie(m: MeshBuilder, xc: number): void {
  const out = Math.sign(xc);
  for (const d of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, xc + d, -Math.sign(d)));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // a deep side beam over the axles, dropped between them
      sweepZ(m, "bogie", [[xc - 2.4, 0.76], [xc + 2.4, 0.76], [xc + 2.4, 0.93], [xc - 2.4, 0.93]], side(s, 0.84, 0.98));
      sweepZ(m, "bogie", [[xc - 0.62, 0.36], [xc + 0.62, 0.36], [xc + 0.9, 0.76], [xc - 0.9, 0.76]], side(s, 0.84, 1.02));
      for (const y of [0.36, 0.895]) { const h = y < 0.5 ? 0.62 : 2.4; block(m, "bogieLight", xc - h, xc + h, y, y + 0.035, ...side(s, y < 0.5 ? 1.02 : 0.98, 1.1)); }
    }
    for (const d of [-2.35, -0.4, 0.4, 2.35]) block(m, "bogie", xc + d - 0.07, xc + d + 0.07, 0.6, 0.9, -0.85, 0.85);
  });
  m.scope("body suspension", () => {
    for (const s of [-1, 1]) {
      // the laminated spring on its hangers, the pan over it
      const leaf: Ring = [[xc - 0.63, 0.35], [xc + 0.63, 0.35], [xc + 0.63, 0.385], [xc + 0.24, 0.5], [xc - 0.24, 0.5], [xc - 0.63, 0.385]];
      sweepZ(m, "bogieLight", leaf, side(s, 1.16, 1.32));
      surfaceDecal(m, "underframe", wallAt(s, 1.32), [0, 0, s], [[0.385, 0.6], [0.415, 0.5], [0.445, 0.4]].map(([y, h]) => rect(xc - h!, y!, xc + h!, y! + 0.009)), 0.004);
      for (const d of [-0.68, 0.68]) block(m, "bogie", xc + d - 0.07, xc + d + 0.07, 0.3, 0.5, ...side(s, 1.08, 1.34));
      sweepZ(m, "bogie", [[xc - 0.25, 0.45], [xc + 0.25, 0.45], [xc + 0.28, 0.66], [xc - 0.28, 0.66]], side(s, 1.1, 1.38));
    }
  });
  m.scope("sand boxes", () => {
    for (const s of [-1, 1]) for (const [d, y] of [[out * 2.68, 0.61], [-out * 2.66, 0.63]] as const) {
      const x = xc + d;
      sweepZ(m, "bogieLight", [[x - 0.2, y - 0.13], [x + 0.2, y - 0.13], [x + 0.22, y + 0.07], [x + 0.12, y + 0.13], [x - 0.12, y + 0.13], [x - 0.22, y + 0.07]], side(s, 0.98, 1.3));
    }
  });
}

export function obb1142Under(m: MeshBuilder, skirt: string): void {
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
  });
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, skirt));
  m.scope("body gear", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          const x = e * PIVOT;
          m.scope("hanger", () => {
            // the bracket on the skirt's tongue
            block(m, "bogieLight", x - 0.13, x + 0.13, 0.47, 0.86, ...side(s, W - 0.06, W + 0.03));
            block(m, "bogie", x - 0.28, x + 0.28, 0.67, 0.72, ...side(s, 1.3, W - 0.002));
            surfaceDecal(m, "bolt", wallAt(s, W + 0.03), [0, 0, s], [-0.05, 0.05].flatMap((d) => [ngon(5, 0.016, 0, x + d, 0.78)]), 0.004);
          });
          m.scope("damper", () => {
            // from the inner axle's box up to the body
            const a: Vec3 = [e * (PIVOT - HALF_BASE + 0.18), 0.64, s * 1.32], b: Vec3 = [e * (PIVOT - 0.62), 0.8, s * 1.32], q = (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]];
            m.rod("bogieLight", a, q(0.55), 0.022, 6);
            m.rod("spring", q(0.55), b, 0.05, 6);
            block(m, "bogie", ...pair(e, PIVOT - 0.68, PIVOT - 0.44), 0.72, 0.93, ...side(s, 1.24, W - 0.06));
          });
          m.scope("ladder", () => {
            const [x0, x1] = pair(e, 5.28, 5.83);
            for (const u of [x0, x1 - 0.05]) block(m, "ladder", u, u + 0.05, 0.45, ARCH + 0.02, ...side(s, W - 0.105, W - 0.055));
            for (const y of [0.47, 0.8]) block(m, "ladder", x0 + 0.05, x1 - 0.05, y, y + 0.035, ...side(s, 1.2, W - 0.06));
          });
        });
    // the transformer's belly inside the box, the frame's cross members over the bogies
    block(m, "underframe", -2.3, 2.3, 0.58, 1.06, -0.62, 0.62);
  });
}

// --- the roof -----------------------------------------------------------------------------------------

/** The machine room's raised casing: half its length at the foot and the top, half its width, its foot and top. */
export const CASING = { x: [5.28, 5.16], w: [1.21, 0.98], y: [3.7, 4.0] } as const;
/** The grilles in its flanks: [x0, x1] either way from the middle. */
export const CASING_GRILLES: ReadonlyArray<readonly [number, number]> = [[3.98, 5.08], [2.46, 3.8]];
/** The fan housings on it: their middle and half length. */
export const FANS: ReadonlyArray<readonly [number, number]> = [[4.79, 0.355], [1.22, 0.355]];
const DECK = CASING.y[1];

function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, k = 3): void {
  const mat = "insulator", h = (y1 - y0) / k, wide = ngon(6, r, 0, x, z), core = ngon(6, r * 0.55, 0, x, z);
  for (let i = 0; i < k; i++) { m.loft(mat, core, y0 + h * i, wide, y0 + h * (i + 0.35), false); m.loft(mat, wide, y0 + h * (i + 0.35), core, y0 + h * (i + 1), i === k - 1); }
}

export function obb1142Roof(m: MeshBuilder): void {
  m.scope("raised casing", () => {
    const { x, w, y } = CASING;
    const ring = (a: number, b: number): Ring => [[a, b], [a, -b], [-a, -b], [-a, b]];
    m.loft("casing", ring(x[0], w[0]), y[0], ring(x[1], w[1]), y[1]);
    const slope = Math.hypot(w[0] - w[1], y[1] - y[0]);
    for (const s of [-1, 1]) {
      const at: Place = (u, t, d) => [u, y[0] + (y[1] - y[0]) * t + ((w[0] - w[1]) / slope) * d, s * (w[0] + (w[1] - w[0]) * t + ((y[1] - y[0]) / slope) * d)];
      const n: Vec3 = [0, 1, s];
      m.scope(s > 0 ? "right flank" : "left flank", () => {
        for (const e of [-1, 1]) for (const [i, [a, b]] of CASING_GRILLES.entries())
          m.scope(`${e > 0 ? "front" : "rear"} grille ${i + 1}`, () => {
            const [u, v] = pair(e, a, b);
            surfacePanel(m, "casingRim", at, n, rect(u, 0.3, v, 0.93), 0, 0.02);
            surfaceDecal(m, "louvre", at, n, [rect(u + 0.035, 0.38, v - 0.035, 0.85)], 0.024);
            const ribs: Ring[] = [];
            for (let k = 1; k < 3; k++) { const c = u + ((v - u) * k) / 3; ribs.push(rect(c - 0.012, 0.38, c + 0.012, 0.85)); }
            surfaceDecal(m, "grate", at, n, ribs, 0.028);
          });
        // the seams between the flank's covers, and the hinges at its foot
        surfaceDecal(m, "roofSeam", at, n, [-2.2, -1.1, 0, 1.1, 2.2].map((u) => rect(u - 0.012, 0.14, u + 0.012, 0.98)), 0.006);
        for (let k = -4; k <= 4; k++) block(m, "drip", k * 1.12 - 0.04, k * 1.12 + 0.04, y[0] + 0.04, y[0] + 0.1, ...side(s, w[0] - 0.06, w[0] + 0.015));
      });
    }
    // the deck's boards
    surfaceDecal(m, "roofSeam", (u, v, d) => [u, DECK + d, v], [0, 1, 0], [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((z) => rect(-5.0, z - 0.008, 5.0, z + 0.008)), 0.004);
  });
  m.scope("fan housings", () => {
    for (const e of [-1, 1]) for (const [x, h] of FANS)
      m.scope(`${e > 0 ? "front" : "rear"} ${x > 3 ? "outer" : "inner"}`, () => {
        const [w, c, k, t] = [0.77, e * 0.08, 0.15, 0.022];
        const ring = (k: number): Ring => [[e * x + h - k, c + w - k], [e * x + h - k, c - w + k], [e * x - h + k, c - w + k], [e * x - h + k, c + w - k]];
        m.loft("hatch", ring(0), DECK - 0.01, ring(k), DECK + 0.17);
        m.prism("grate", ring(k - t), DECK + 0.17, DECK + 0.22);
        m.cap("grate", ring(k - t), DECK + 0.17, false);
        m.cap("louvre", ring(k + t), DECK + 0.224);
      });
  });
  m.scope("cab roofs", () => {
    for (const e of [-1, 1]) {
      // the whistles and the ventilator beside the middle
      for (const z of [0, -e * 0.18]) {
        m.sweep("casing", "x", ngon(6, 0.035, 0, z, 3.96), e * 5.55, ngon(6, 0.035, 0, z, 3.96), e * 5.72, false);
        m.sweep("casing", "x", ngon(6, 0.035, 0, z, 3.96), e * 5.72, ngon(6, 0.075, 0, z, 3.96), e * 5.86);
        surfaceDecal(m, "pocket", faceAt(e, 5.86), [e, 0, 0], [ngon(6, 0.055, 0, z, 3.96)], 0.004);
      }
      block(m, "casing", ...pair(e, 5.54, 5.66), 3.82, 3.94, ...pair(-e, -0.05, 0.23));
      m.prism("casing", ngon(8, 0.11, 0, e * 5.75, e * 0.5), 3.75, 3.95);
      m.rod("steel", [e * 6.1, 3.8, -e * 0.3], [e * 6.1, 4.25, -e * 0.3], 0.012, 4);
    }
  });
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        // hinged toward its cab, the knee toward the middle of the roof, the head back over the cab's end
        singleArm(m, { xc: e * 3.5, ownInsulators: true, roofY: DECK, baseY: DECK + 0.22, h: e, raised: e < 0, lower: 2.2, upper: 2.62, armMat: "pantoArm" });
        for (const [x, z] of [[3.05, -0.45], [3.05, 0.45], [3.88, 0]] as const) insulator(m, e * x, e * z, DECK - 0.005, DECK + 0.225, 0.085);
        for (const z of [-0.16, 0.16]) m.rod("spring", [e * 3.2, DECK + 0.3, z], [e * 3.85, DECK + 0.3, z], 0.045, 5);
      });
  });
  m.scope("roof line", () => {
    // seen from the right: the front pantograph's lead over its post to the breaker, a drum lying on its
    // post; the transformer's wide ribbed bushing; the lead over the last post to the rear pantograph
    const z = 0.45, y = DECK + 0.42;
    for (const x of [-2.5, 2.5]) insulator(m, x, z, DECK - 0.005, y, 0.1, 4);
    bentRod(m, "pantoArm", [[3.0, DECK + 0.25, z], [2.72, y + 0.2, z], [2.5, y - 0.02, z]], 0.018, 4);
    bentRod(m, "pantoArm", [[2.5, y - 0.02, z], [2.32, y + 0.16, z], [0.62, y + 0.16, z], [0.42, y, z]], 0.018, 4);
    m.scope("main breaker", () => {
      for (const x of [0.35, 1.0]) insulator(m, x, z, DECK - 0.005, DECK + 0.38, 0.1, 4);
      m.sweep("breaker", "x", ngon(8, 0.1, 0, z, DECK + 0.46), 0.22, ngon(8, 0.1, 0, z, DECK + 0.46), 1.15);
    });
    m.scope("bushing", () => {
      m.prism("casing", ngon(10, 0.2, 0, -0.4, z), DECK - 0.005, DECK + 0.08);
      const wide = ngon(10, 0.28, 0, -0.4, z), core = ngon(10, 0.22, 0, -0.4, z);
      for (let i = 0; i < 3; i++) { const y0 = DECK + 0.08 + i * 0.1; m.loft("bushing", core, y0, wide, y0 + 0.03, false); m.loft("bushing", wide, y0 + 0.03, core, y0 + 0.1, i === 2); }
    });
    bentRod(m, "pantoArm", [[-0.4, DECK + 0.37, z], [-0.75, y + 0.02, z], [-2.3, y + 0.12, z], [-2.5, y - 0.02, z]], 0.018, 4);
    bentRod(m, "pantoArm", [[-2.5, y - 0.02, z], [-2.72, y + 0.1, z], [-3.0, DECK + 0.25, z]], 0.018, 4);
  });
}
