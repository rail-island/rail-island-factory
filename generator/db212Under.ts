// What the DB V 100.20 / class 212 (db212.ts) stands on, measured on the same
// photographs: the frame with its light edge, sole plates that deepen toward the
// middle, the curved apron with the cab steps cut into it, the corner steps with
// their pairs of posts, buffer beams, ploughs, and the bogies with their
// trailing axle arms, bolted covers, sand boxes and deep side frames.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { lerpTable, rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt, wallAt, type Table } from "./smallDieselKit.ts";
import { DECK } from "./db212Body.ts";

export const BUFFERS = 12.3 / 2, PIVOT = 3.0;
/** The deck's ends: the long hood's end reaches nearer its buffers. */
export const FRAME = [-5.88, 5.46] as const;
const HALF = 1.5, EDGE = 1.365;
const APRON = [-1.03, 0.83] as const;
/** The apron's section: |z| by height, falling in below the sole plate. */
const CURVE: Table = [[0.28, 1.12], [0.33, 1.27], [0.42, 1.37], [0.58, 1.45], [0.78, 1.49], [1.0, 1.5]];

const pair = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

function frame(m: MeshBuilder): void {
  const [x0, x1] = FRAME;
  m.scope("deck", () => {
    // the bulkheads behind the buffer beams
    for (const [a, b] of [[x0 + 0.5, x0 + 0.54], [x1 - 0.5, x1 - 0.46]] as const) block(m, "underframe", a, b, 0.55, 1.0, -1.0, 1.0);
    block(m, "deck", x0 + 0.01, x1 - 0.01, DECK - 0.05, DECK - 0.002, -HALF + 0.02, HALF - 0.02);
    // the box girder and its cross bearers under the deck
    block(m, "underframe", x0 + 0.24, x1 - 0.2, 0.985, DECK - 0.04, -0.98, 0.98);
    for (const x of [-4.95, -4.3, -3.4, -2.4, -1.5, 1.5, 2.4, 3.4, 4.3]) block(m, "underframe", x - 0.05, x + 0.05, 1.12, DECK - 0.045, -1.455, 1.455);
  });
  m.scope("line", () => {
    for (const s of [-1, 1]) block(m, "frameLine", x0, x1, EDGE, DECK, ...side(s, HALF - 0.03, HALF));
    for (const [a, b] of [[x0, x0 + 0.03], [x1 - 0.03, x1]] as const) block(m, "frameLine", a, b, EDGE, DECK, -HALF + 0.03, HALF - 0.03);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right sole plate" : "left sole plate", () => {
      const z = side(s, 1.45, 1.492);
      sweepZ(m, "sill", [[-4.77, 1.19], [APRON[0], 1.03], [APRON[0], EDGE], [-4.77, EDGE]], z);
      sweepZ(m, "sill", [[APRON[0], 1.02], [APRON[1], 1.02], [APRON[1], EDGE], [APRON[0], EDGE]], z);
      sweepZ(m, "sill", [[APRON[1], 1.03], [4.72, 1.15], [4.72, EDGE], [APRON[1], EDGE]], z);
      const at = wallAt(s, 1.492), n: Vec3 = [0, 0, s];
      m.scope("openings", () => {
        surfaceDecal(m, "slot", at, n, [rect(-1.23, 1.13, -1.13, 1.3)], 0.004);
        // the crane eye over the far bogie
        surfaceDecal(m, "slot", at, n, [Array.from({ length: 9 }, (_, i): [number, number] => [1.86 + 0.15 * Math.cos((Math.PI * i) / 8), 1.2 + 0.1 * Math.sin((Math.PI * i) / 8)])], 0.004);
      });
      m.scope("inscriptions", () => surfaceDecal(m, "sillInk", at, n, [
        ...[[-3.9, -3.3], [-3.2, -2.6]].map(([a, b]) => rect(a!, 1.235, b!, 1.255)), rect(-0.95, 1.22, -0.72, 1.235), rect(-0.95, 1.17, -0.78, 1.185), rect(2.2, 1.27, 2.5, 1.285),
      ], 0.004));
    });
}

function tank(m: MeshBuilder): void {
  // the tank between the bogies fills the space between the two aprons
  m.scope("tank", () => {
    const half = CURVE.map(([y, z]): [number, number] => [z, y]);
    const ring: Ring = [...half, ...[...half].reverse().map(([z, y]): [number, number] => [-z, y])];
    m.sweep("tank", "x", ring, APRON[0], ring, APRON[1]);
  });
  m.scope("left apron end", () => {
    // on the left the steps stand beyond the tank, under the door at the short hood's end
    for (let i = 1; i < CURVE.length; i++) {
      const [ya, za] = CURVE[i - 1]!, [yb, zb] = CURVE[i]!;
      if (ya < 0.4) continue;
      const q: Ring = [[-za, ya], [-zb, yb], [-zb + 0.05, yb], [-za + 0.05, ya]];
      m.sweep("tank", "x", q, APRON[1], q, 1.36);
    }
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right steps" : "left steps", () => {
      const [a, b] = s > 0 ? [-0.31, 0.12] : [0.88, 1.31];
      const at: Place = (x, y, d) => [x, y, s * (Math.min(1.5, lerpTable(CURVE, y)) + d)];
      const flat = wallAt(s, 1.492);
      for (const [i, y] of [1.17, 0.84, 0.51].entries()) {
        const place = i === 0 ? flat : at;
        surfaceDecal(m, "slot", place, [0, 0, s], i === 0 ? [rect(a, y, b, y + 0.17)] : [rect(a, y, b, y + 0.08), rect(a, y + 0.08, b, y + 0.16)], 0.004);
        const z = i === 0 ? 1.492 : lerpTable(CURVE, y);
        block(m, "stepEdge", a, b, y - 0.025, y, ...side(s, z - 0.03, Math.max(z + 0.02, 1.5)));
      }
    });
}

/** The corner steps: two posts from the tread to hip height over the deck, the outer one kneed inward. */
function corners(m: MeshBuilder): void {
  for (const e of [-1, 1])
    for (const s of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} steps`, () => {
        const outer = e > 0 ? 5.41 : -5.84, inner = e > 0 ? 4.7 : -5.12, z = s * 1.515;
        const rod = (mat: string, pts: Vec3[], r = 0.02) => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, 6, mat === "railLow"); };
        const knee = outer - e * 0.07;
        m.scope("posts", () => {
          for (const x of [outer, inner]) {
            rod("rail", [[x, DECK, z], [x, 2.24, z]]);
            m.prism("rail", ngon(6, 0.027, 0, x, z), 2.235, 2.275);
            m.cap("rail", ngon(6, 0.027, 0, x, z), 2.235, false);
            block(m, "frameLine", x - 0.035, x + 0.035, EDGE + 0.005, DECK - 0.005, ...side(s, 1.49, 1.535));
          }
          rod("railLow", [[outer, DECK, z], [outer, 1.12, z], [knee, 0.9, z], [knee, 0.56, z]]);
          rod("railLow", [[inner, DECK, z], [inner, 0.56, z]]);
        });
        m.scope("treads", () => {
          const [a, b] = pair(knee, inner);
          block(m, "underframe", a - 0.02, b + 0.02, 0.535, 0.565, ...side(s, 1.16, 1.535));
          block(m, "stepEdge", a - 0.02, b + 0.02, 0.54, 0.572, ...side(s, 1.535, 1.545));
          block(m, "underframe", a + 0.06, b - 0.05, 0.98, 1.01, ...side(s, 1.0, 1.36));
          // the plates that carry them
          block(m, "underframe", ...pair(inner - e * 0.06, inner - e * 0.02), 0.56, EDGE, ...side(s, 0.98, 1.47));
          block(m, "underframe", a, b, 0.56, 1.2, ...side(s, 0.99, 1.02));
        });
      });
}

function ends(m: MeshBuilder): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const beam = e > 0 ? 5.36 : 5.66, n: Vec3 = [e, 0, 0];
      const tube = (mat: string, r: number, z: number, y: number, a: number, b: number, k = 10) => { const q = ngon(k, r, Math.PI / k, z, y); m.sweep(mat, "x", q, Math.min(e * a, e * b), q, Math.max(e * a, e * b)); };
      m.scope("buffer beam", () => {
        block(m, "underframe", ...pair(e * (beam - 0.24), e * beam), 0.8, EDGE - 0.004, -1.32, 1.32);
        block(m, "beamPlate", ...pair(e * (beam - 0.01), e * (beam + 0.02)), 0.88, 1.24, -0.6, 0.6);
        surfaceDecal(m, "bolt", faceAt(e, beam + 0.02), n, [-0.35, -0.15, 0.15, 0.35].flatMap((z) => [0.94, 1.06, 1.18].map((y) => ngon(6, 0.016, 0, z, y))), 0.004);
      });
      m.scope("buffers", () => {
        for (const s of [-1, 1])
          m.scope(s > 0 ? "right" : "left", () => {
            const z = s * 0.875, y = 1.05;
            tube("underframe", 0.19, z, y, beam - 0.01, beam + 0.04);
            tube("buffer", 0.125, z, y, beam + 0.03, BUFFERS - 0.17);
            tube("steel", 0.095, z, y, BUFFERS - 0.17, BUFFERS - 0.05);
            m.scope("head", () => {
              const q = ngon(20, 0.222, 0, z, y), c = ngon(20, 0.16, 0, z, y);
              const [a, b] = [e * (BUFFERS - 0.05), e * (BUFFERS - 0.012)];
              m.sweep("buffer", "x", q, Math.min(a, b), q, Math.max(a, b));
              const [f, g] = [e * (BUFFERS - 0.012), e * (BUFFERS - 0.002)];
              m.sweep("buffer", "x", f < g ? q : c, Math.min(f, g), f < g ? c : q, Math.max(f, g));
              surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [ngon(14, 0.11, 0, z, y)], 0);
            });
          });
      });
      m.scope("coupling", () => {
        const X = (d: number) => e * (beam + d);
        block(m, "underframe", ...pair(X(0.01), X(0.06)), 0.9, 1.22, -0.14, 0.14);
        block(m, "steel", ...pair(X(0.05), X(0.3)), 1.02, 1.12, -0.045, 0.045);
        m.rod("steel", [X(0.28), 1.1, 0], [X(0.31), 1.21, 0], 0.035, 6);
        for (const z of [-0.075, 0.075]) m.rod("steel", [X(0.2), 1.04, z], [X(0.24), 0.68, z], 0.02, 5);
        m.rod("steel", [X(0.24), 0.68, -0.13], [X(0.24), 0.68, 0.13], 0.032, 6);
        for (const z of [-0.055, 0.055]) m.rod("steel", [X(0.24), 0.68, z], [X(0.2), 0.42, z], 0.018, 5);
        m.rod("steel", [X(0.2), 0.42, -0.07], [X(0.2), 0.42, 0.07], 0.02, 5);
      });
      m.scope("hoses", () => {
        for (const z of [-0.6, -0.42, 0.42, 0.6]) {
          const pts: Vec3[] = [[0.02, 1.13, z], [0.13, 1.04, z], [0.1, 0.6, z * 0.97]].map(([d, y, w]) => [e * (beam + d!), y!, w!]);
          for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, 0.024, 5, false);
          block(m, "cock", ...pair(e * (beam + 0.03), e * (beam + 0.06)), 1.1, 1.22, z - 0.012, z + 0.012);
        }
        // the control cable hangs in a loop from its socket beside the buffer
        const s = e, loop: Array<[number, number]> = [[1.24, 1.18], [1.26, 0.8], [1.18, 0.5], [1.0, 0.4], [0.84, 0.5], [0.82, 0.74]];
        for (let i = 1; i < loop.length; i++) m.rod("hose", [e * (beam + 0.1), loop[i - 1]![1], s * loop[i - 1]![0]], [e * (beam + 0.1), loop[i]![1], s * loop[i]![0]], 0.024, 5, false);
        block(m, "underframe", ...pair(e * (beam - 0.01), e * (beam + 0.14)), 1.16, 1.3, ...side(s, 1.14, 1.31));
      });
      m.scope("plough", () => {
        const x = beam - 0.08, q: Ring = [[-1.1, 0.17], [1.1, 0.17], [1.43, 0.48], [1.43, 0.64], [-1.43, 0.64], [-1.43, 0.48]];
        const [a, b] = pair(e * x, e * (x + 0.04));
        m.sweep("plough", "x", q, a, q, b);
        const face = faceAt(e, x + 0.04);
        for (const s of [-1, 1]) {
          const r: Ring = [[0.2, 0.2], [0.24, 0.17], [0.74, 0.38], [0.72, 0.41]];
          surfaceDecal(m, "beamPlate", face, n, [r.map(([z, y]): [number, number] => [s * z, y + 0.02])], 0.006);
          block(m, "underframe", ...pair(e * (x - 0.12), e * x), 0.6, 0.86, ...side(s, 0.62, 0.7));
        }
      });
    });
}

function bogie(m: MeshBuilder, xc: number): void {
  const R = 0.475, N = 20, ay = R * Math.cos(Math.PI / N);
  for (const d of [-1, 1])
    m.scope("wheelset", () => {
      // d: which axle; the arm trails from its bolted cover toward the bogie's middle
      const x = xc + d * 1.1, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        sweepZ(m, "wheel", ngon(18, R * 0.84, 0, x, ay), side(s, 0.8, 0.82));
        m.scope("axle arm", () => {
          const arm: Ring = [[-0.34, 0.32], [0.12, 0.3], [0.78, 0.4], [0.78, 0.6], [0.2, 0.72], [-0.34, 0.7]];
          const q = arm.map(([u, y]): [number, number] => [x - d * u, y]);
          sweepZ(m, "bogieLight", d > 0 ? q.reverse() : q, side(s, 0.905, 1.12));
          sweepZ(m, "bogieLight", ngon(12, 0.185, 0, x, ay + 0.02), side(s, 1.11, 1.15));
          surfaceDecal(m, "bolt", wallAt(s, 1.15), [0, 0, s], ngon(6, 0.14, 0.2, x, ay + 0.02).map(([u, v]) => ngon(4, 0.016, 0, u, v)), 0.003);
          // the pivot at the arm's inner end and the spring over the box
          sweepZ(m, "bogie", ngon(8, 0.09, 0, x - d * 0.68, 0.5), side(s, 1.11, 1.16));
          coil(m, "spring", x + d * 0.02, s * 1.1, 0.7, 0.96, 0.13, 2, 6);
        });
        m.scope("brake shoe", () => block(m, "bogie", ...pair(x - d * (R + 0.02), x - d * (R + 0.1)), 0.32, 0.72, ...side(s, 0.68, 0.79)));
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.08);
      // a deep box beam, deepest between the axles
      const q: Ring = [[-0.62, 0.5], [0.62, 0.5], [0.86, 0.72], [0.86, 1.0], [-0.86, 1.0], [-0.86, 0.72]];
      sweepZ(m, "bogie", q.map(([u, y]): [number, number] => [xc + u, y]), z);
      for (const d of [-1, 1]) { const [a, b] = pair(xc + d * 0.86, xc + d * 1.6); sweepZ(m, "bogie", rect(a, 0.68, b, 1.0), z); }
      m.scope("bolster", () => {
        // the bracket under the sole plate, its two links and the spring plank they carry
        block(m, "bogieLight", xc - 0.24, xc + 0.24, 0.76, 0.93, ...side(s, 1.08, 1.24));
        surfaceDecal(m, "slot", wallAt(s, 1.24), [0, 0, s], [-0.11, 0.11].map((u) => rect(xc + u - 0.06, 0.82, xc + u + 0.06, 0.87)), 0.004);
        for (const d of [-1, 1]) {
          m.rod("bogieLight", [xc + d * 0.2, 0.78, s * 1.15], [xc + d * 0.33, 0.5, s * 1.15], 0.045, 6, false);
          sweepZ(m, "bogieLight", ngon(8, 0.075, 0, xc + d * 0.33, 0.48), side(s, 1.1, 1.2));
          m.rod("bogie", [xc + d * 0.33, 0.47, s * 1.15], [xc + d * 0.2, 0.3, s * 1.15], 0.035, 5, false);
        }
        coil(m, "spring", xc, s * 1.12, 0.33, 0.76, 0.115, 2, 7);
        block(m, "bogie", xc - 0.3, xc + 0.3, 0.22, 0.33, ...side(s, 0.98, 1.22));
        // the pipe along the frame
        m.rod("hose", [xc - 0.8, 0.9, s * 1.12], [xc - 0.3, 0.86, s * 1.12], 0.02, 5, false);
        m.rod("hose", [xc + 0.8, 0.9, s * 1.12], [xc + 0.3, 0.86, s * 1.12], 0.02, 5, false);
      });
      m.scope("sand box", () => {
        // over the outer axle's far side only
        const d = Math.sign(xc);
        const box: Ring = [[1.36, 0.5], [1.64, 0.5], [1.74, 0.7], [1.74, 0.9], [1.36, 0.9]];
        const r = box.map(([u, y]): [number, number] => [xc + d * u, y]);
        sweepZ(m, "bogieLight", d < 0 ? r.reverse() : r, side(s, 1.0, 1.3));
        sweepZ(m, "steel", ngon(8, 0.05, 0, xc + d * 1.55, 0.92), side(s, 1.1, 1.22));
        m.rod("bogie", [xc + d * 1.5, 0.52, s * 1.05], [xc + d * 1.54, 0.12, s * 0.76], 0.022, 6);
      });
    }
    for (const d of [-0.5, 0.5]) block(m, "bogie", xc + d - 0.09, xc + d + 0.09, 0.62, 0.93, -0.91, 0.91);
    for (const d of [-1.6, 1.6]) block(m, "bogie", xc + d - 0.04, xc + d + 0.04, 0.8, 0.95, -1.0, 1.0);
    // the axle drives and the cardan shaft between them
    for (const d of [-1.1, 1.1]) block(m, "bogie", xc + d - 0.24, xc + d + 0.24, 0.24, 0.76, -0.3, 0.3);
    { const q = ngon(8, 0.09, 0, 0, 0.52); m.sweep("bogie", "x", q, xc - 0.87, q, xc + 0.87); }
  });
}

function reservoirs(m: MeshBuilder): void {
  for (const s of [-1, 1])
    for (const [a, b] of [[-4.72, -3.6], [3.95, 4.62]] as const) {
      const q = ngon(10, 0.14, 0, s * 1.27, 1.08), end = ngon(10, 0.09, 0, s * 1.27, 1.08);
      m.sweep("tank", "x", end, a - 0.04, q, a);
      m.sweep("tank", "x", q, a, q, b, false);
      m.sweep("tank", "x", q, b, end, b + 0.04);
    }
}

export function db212Under(m: MeshBuilder): void {
  m.scope("frame", () => frame(m));
  m.scope("fuel tank", () => tank(m));
  m.scope("reservoirs", () => reservoirs(m));
  m.scope("corner steps", () => corners(m));
  ends(m);
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT))); });
}
