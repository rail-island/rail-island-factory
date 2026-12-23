// What the CD 704 / T 238.0 (cd704.ts) stands on, measured on the photographs of 704
// 007-4, 704 006-6 and 704 011-6 (assets/cd-704/PHOTOS.md): the deep end plates with the
// corner steps cut in behind them and the round air tanks in the cut-outs, the sand boxes,
// each axle's long arm with its bolted cover, pivot and coil spring, the equipment box and
// the yellow-edged cab steps between the axles, oblong buffer plates, and the rails.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { DECK, rail } from "./cd704Body.ts";

export const BUFFERS = 7.5 / 2;
export const BEAM = 3.12;
export const AXLE = 1.6;
const HALF = 1.47, FACE = 1.45;
const BUFFER_Y = 0.98;

const pair = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
/** An (x, y) outline given for the +X end, at end e. */
const at = (e: number, q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([x, y]): [number, number] => [e * x, y]);

function frame(m: MeshBuilder): void {
  m.scope("deck", () => {
    block(m, "deck", -BEAM - 0.05, BEAM + 0.05, 1.25, DECK - 0.002, -HALF, HALF);
  });
  m.scope("girders", () => {
    // the box between the wheels, and the plates over and outside them
    block(m, "frameDark", -2.98, 2.98, 0.92, 1.25, -0.63, 0.63);
    for (const s of [-1, 1]) {
      block(m, "frameDark", -3.05, 3.05, 1.02, 1.252, ...side(s, 0.6, 0.98));
      // the frame plate outside the wheels
      block(m, "frameDark", -2.28, 2.28, 0.76, 1.02, ...side(s, 0.88, 0.955));
      block(m, "frameDark", -0.98, 0.98, 0.5, 1.02, ...side(s, 0.88, 0.98));
      for (const e of [-1, 1]) block(m, "frame", ...pair(e * 2.28, e * 3.07), 0.72, 1.256, ...side(s, 0.88, 0.99));
    }
    // the engine's and the gearbox's underside
    block(m, "frameDark", -0.85, 0.85, 0.36, 0.93, -0.52, 0.52);
  });
}

function runningGear(m: MeshBuilder): void {
  const R = 0.5, N = 20, ay = R * Math.cos(Math.PI / N);
  for (const e of [-1, 1])
    m.scope("wheelset", () => {
      const x = e * AXLE, axle = ngon(8, 0.08, 0, x, ay);
      m.sweep("steel", "z", axle, -0.97, axle, 0.97);
      m.scope("axle drive", () => sweepZ(m, "arm", ngon(10, 0.3, 0, x, ay), [-0.24, 0.24]));
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        // the white-painted tyre round a dark wheel disc
        sweepZ(m, "tyre", ngon(N, R - 0.008, Math.PI / N, x, ay), side(s, 0.798, 0.806));
        sweepZ(m, "wheel", ngon(18, R * 0.86, 0, x, ay), side(s, 0.8, 0.82));
      }
    });
  for (const e of [-1, 1])
    for (const s of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"} axle arm`, () => {
        const x = e * AXLE;
        // from its pivot near the middle out past the axle, deepest at the axle box
        sweepZ(m, "arm", at(e, [[0.66, 0.36], [1.36, 0.23], [1.74, 0.23], [1.74, 0.67], [1.68, 0.7], [1.36, 0.7], [0.66, 0.58]]), side(s, 0.96, 1.1));
        // the foot beyond the axle box that the spring stands on
        sweepZ(m, "arm", at(e, [[1.74, 0.23], [2.02, 0.25], [2.02, 0.35], [1.74, 0.42]]), side(s, 0.96, 1.22));
        m.scope("cover", () => {
          sweepZ(m, "arm", ngon(18, 0.225, 0, x, ay), side(s, 1.1, 1.14));
          sweepZ(m, "armDark", ngon(16, 0.165, 0, x, ay), side(s, 1.14, 1.165));
          surfaceDecal(m, "bolt", wallAt(s, 1.14), [0, 0, s], ngon(8, 0.195, 0.2, x, ay).map(([u, v]) => ngon(4, 0.017, 0, u, v)), 0.004);
          // the speed sender on two of the four covers
          if (e === s) { sweepZ(m, "armDark", ngon(8, 0.06, 0, x, ay), side(s, 1.165, 1.27)); m.rod("hose", [x + e * 0.02, ay, s * 1.25], [x - e * 0.2, 0.9, s * 0.95], 0.018, 5); }
        });
        m.scope("pivot", () => {
          sweepZ(m, "arm", ngon(8, 0.12, Math.PI / 8, e * 0.82, 0.47), side(s, 1.1, 1.14));
          sweepZ(m, "armDark", ngon(6, 0.05, 0, e * 0.82, 0.47), side(s, 1.14, 1.17));
          sweepZ(m, "frame", at(e, [[0.74, 0.55], [0.9, 0.55], [0.94, 1.1], [0.7, 1.1]]), side(s, 0.97, 1.03));
        });
        m.scope("spring", () => {
          coil(m, "spring", e * 1.875, s * 1.11, 0.36, 1.14, 0.105, 5, 7);
          sweepZ(m, "arm", ngon(8, 0.12, 0, e * 1.875, 0.35), side(s, 0.98, 1.2));
          block(m, "frame", ...pair(e * 1.72, e * 2.0), 1.13, 1.254, ...side(s, 0.95, 1.2));
        });
      });
}

/** The corner steps cut out behind the end plate, the sand box beside them and the jacking disc. */
function corner(m: MeshBuilder, e: number, s: number): void {
  const X = (a: number, b: number): [number, number] => pair(e * a, e * b);
  const n: Vec3 = [0, 0, s], face = wallAt(s, FACE);
  m.scope("sand box", () => {
    sweepZ(m, "frame", at(e, [[1.78, 0.97], [1.97, 0.72], [2.29, 0.72], [2.29, 1.252], [1.78, 1.252]]), side(s, 1.2, FACE));
    block(m, "frame", ...X(1.97, 2.29), 0.46, 0.72, ...side(s, 0.99, FACE));
    block(m, "frame", ...X(2.02, 2.29), 0.72, 1.252, ...side(s, 0.99, 1.2));
    m.scope("lid", () => {
      block(m, "frameLight", ...X(1.86, 2.16), 1.0, 1.2, ...side(s, FACE, FACE + 0.02));
      for (const x of [1.94, 2.08]) block(m, "cockRed", ...X(x - 0.012, x + 0.012), 1.13, 1.215, ...side(s, FACE + 0.02, FACE + 0.032));
      surfaceDecal(m, "white", face, n, [rect(...pairRect(e * 2.03, e * 1.99, 1.04, 1.08))], 0.024);
    });
  });
  m.scope("jacking disc", () => {
    block(m, "frame", ...X(1.42, 1.62), 0.95, 1.252, ...side(s, 1.2, 1.38));
    sweepZ(m, "frame", at(e, [[1.42, 0.95], [1.62, 0.95], [1.76, 0.78], [1.68, 0.72]]), side(s, 1.2, 1.3));
    sweepZ(m, "frameLight", ngon(14, 0.105, 0, e * 1.52, 1.1), side(s, 1.38, FACE));
    surfaceDecal(m, "white", face, n, [rect(e * 1.52 - 0.045, 1.115, e * 1.52 + 0.045, 1.127), [[e * 1.52 - 0.02, 1.07], [e * 1.52 + 0.02, 1.07], [e * 1.52, 1.11]]], 0.004);
  });
  m.scope("steps", () => {
    // the wide lowest tread with its yellow edge, two narrower ones behind it up to the deck
    block(m, "frameDark", ...X(2.29, 3.07), 0.38, 0.41, ...side(s, 0.95, FACE - 0.01));
    block(m, "yellowEdge", ...X(2.29, 3.07), 0.355, 0.435, ...side(s, FACE - 0.01, FACE + 0.02));
    for (const [y, x, z] of [[0.7, 2.68, 1.4], [0.99, 2.58, 1.36]] as Array<[number, number, number]>) {
      block(m, "frame", ...X(2.29, x), y - 0.03, y, ...side(s, 0.98, z));
      block(m, "frameDark", ...X(2.29, x), y, y + 0.012, ...side(s, 0.98, z - 0.01));
    }
  });
  m.scope("air tank", () => {
    // a tank across the frame, its domed end showing in the cut-out
    const c = e * 2.68, y = 0.5;
    const r = (v: number) => ngon(18, v, 0, c, y);
    const step = (p: Ring, a: number, q: Ring, b: number, caps: boolean) => (s > 0 ? m.sweep("tank", "z", p, a, q, b, caps) : m.sweep("tank", "z", q, -b, p, -a, caps));
    step(r(0.25), 0, r(0.25), 1.02, false);
    step(r(0.25), 1.02, r(0.225), 1.1, false);
    step(r(0.225), 1.1, r(0.16), 1.16, false);
    step(r(0.16), 1.16, r(0.07), 1.185, true);
  });
  m.scope("rails", () => {
    const z = s * 1.495;
    // each step's pair of hoops: one leg to the deck, the other down beside the step
    rail(m, [[e * 3.09, 0.94, z], [e * 3.09, 1.8, z], [e * 3.06, 1.88, z], [e * 2.99, 1.88, z], [e * 2.96, 1.8, z], [e * 2.96, DECK - 0.03, z]]);
    block(m, "frame", ...X(3.05, 3.12), 0.92, 1.0, ...side(s, 1.44, 1.515));
    if (e > 0) rail(m, [[2.2, 0.92, z], [2.2, 1.8, z], [2.17, 1.88, z], [2.05, 1.88, z], [2.02, 1.8, z], [2.02, DECK - 0.03, z]]);
    block(m, "frame", ...X(2.15, 2.25), 0.89, 0.97, ...side(s, 1.44, 1.515));
  });
}
function pairRect(a: number, b: number, y0: number, y1: number): [number, number, number, number] {
  const [x0, x1] = pair(a, b);
  return [x0, y0, x1, y1];
}

/** The walkway's rail beside the long hood, sloping down to the corner step. */
function walkwayRails(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right walkway rail" : "left walkway rail", () => {
      const z = s * 1.495;
      rail(m, [[-0.38, DECK - 0.03, z], [-0.38, 2.35, z], [-0.44, 2.42, z], [-1.78, 2.42, z], [-1.86, 2.39, z], [-2.24, 1.96, z], [-2.27, 1.88, z], [-2.27, 0.92, z]], 0.019);
      rail(m, [[-0.38, 1.67, z], [-2.27, 1.67, z]], 0.014);
      for (const x of [-1.02, -1.66]) rail(m, [[x, DECK - 0.03, z], [x, 2.42, z]], 0.017);
      for (const x of [-0.38, -1.02, -1.66]) block(m, "frame", x - 0.03, x + 0.03, 1.2, DECK, ...side(s, 1.46, 1.515));
    });
}

function middle(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right middle" : "left middle", () => {
      const n: Vec3 = [0, 0, s];
      m.scope("equipment box", () => {
        block(m, "frameLight", -0.88, -0.41, 0.6, 1.22, ...side(s, 0.965, 1.42));
        block(m, "frameLight", -0.39, 0.22, 0.56, 1.22, ...side(s, 0.965, 1.44));
        block(m, "frameDark", -0.42, -0.38, 0.58, 1.23, ...side(s, 0.97, 1.425));
        m.scope("scale", () => {
          surfaceDecal(m, "white", wallAt(s, 1.425), n, [rect(-0.415, 0.6, -0.395, 1.21)], 0.022);
          surfaceDecal(m, "slot", wallAt(s, 1.425), n, Array.from({ length: 9 }, (_, i) => rect(-0.415, 0.63 + i * 0.066, -0.402, 0.65 + i * 0.066)), 0.026);
        });
        m.scope("inscriptions", () => {
          const lines: Array<[number, number, number]> = [[-0.8, 1.12, 0.26], [-0.8, 1.02, 0.26]];
          surfaceDecal(m, "white", wallAt(s, 1.42), n, lines.map(([x, y, w]) => rect(x, y, x + w, y + 0.022)), 0.004);
          surfaceDecal(m, "white", wallAt(s, 1.44), n, [[-0.02, 1.08, 0.18], [0.02, 1.02, 0.1], [0.02, 0.97, 0.1], [0.02, 0.92, 0.1], [-0.31, 0.98, 0.2], [-0.31, 0.88, 0.2]].map(([x, y, w]) => rect(x!, y!, x! + w!, y! + 0.014)), 0.004);
        });
        block(m, "armDark", -0.7, -0.1, 0.42, 0.6, ...side(s, 0.97, 1.25));
      });
      m.scope("cab steps", () => {
        const [a, b] = [0.24, 0.7];
        for (const x of [a - 0.012, b - 0.012]) block(m, "frame", x, x + 0.024, 0.38, 1.252, ...side(s, 1.06, FACE));
        block(m, "frameDark", a, b, 0.4, 1.252, ...side(s, 1.04, 1.07));
        for (const y of [0.42, 0.74, 1.06]) {
          block(m, "frameDark", a, b, y - 0.02, y, ...side(s, 1.06, FACE - 0.01));
          block(m, "yellowEdge", a + 0.012, b - 0.012, y - 0.055, y + 0.02, ...side(s, FACE - 0.01, FACE + 0.02));
        }
      });
      m.scope("brake cylinder", () => {
        const q = ngon(12, 0.13, 0, s * 1.2, 0.98), small = ngon(12, 0.08, 0, s * 1.2, 0.98);
        m.sweep("arm", "x", q, 0.82, q, 1.14);
        m.sweep("armDark", "x", small, 1.14, small, 1.3);
        block(m, "frame", 0.72, 1.4, 1.1, 1.252, ...side(s, 1.0, 1.3));
      });
      m.scope("pipes", () => {
        m.rod("hose", [-1.36, 1.16, s * 1.25], [-0.86, 1.16, s * 1.25], 0.02, 5);
        m.rod("hose", [-1.36, 1.02, s * 1.2], [-0.88, 0.8, s * 1.2], 0.018, 5);
      });
    });
}

function ends(m: MeshBuilder): void {
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const n: Vec3 = [e, 0, 0], face = faceAt(e, BEAM);
      const X = (a: number, b: number): [number, number] => pair(e * a, e * b);
      m.scope("buffer beam", () => {
        // one plate the full width, down to the steps' treads, its lower corners cut
        const q: Ring = [[-1.4, 0.35], [1.4, 0.35], [HALF, 0.43], [HALF, 1.25], [-HALF, 1.25], [-HALF, 0.43]];
        m.scope("plate", () => { const [a, b] = X(BEAM - 0.05, BEAM); m.sweep("frame", "x", q, a, q, b); });
        surfaceDecal(m, "bolt", face, n, [-1.3, -0.45, 0.45, 1.3].flatMap((z) => [0.5, 0.72].map((y) => ngon(6, 0.018, 0, z, y))), 0.004);
        // the yellow bar hung under the plate on four brackets
        m.scope("stripe", () => block(m, "hazardYellow", ...X(3.03, 3.08), 0.17, 0.28, -1.1, 1.1));
        m.scope("brackets", () => { for (const z of [-0.85, -0.3, 0.3, 0.85]) block(m, "frameDark", ...X(3.0, 3.03), 0.19, 0.5, z - 0.05, z + 0.05); });
      });
      m.scope("buffers", () => {
        for (const s of [-1, 1])
          m.scope(s > 0 ? "right" : "left", () => {
            const z = s * 0.875, y = BUFFER_Y;
            const tube = (mat: string, r: number, a: number, b: number) => { const q = ngon(14, r, 0, z, y), [c, d] = X(a, b); m.sweep(mat, "x", q, c, q, d); };
            block(m, "frameDark", ...X(BEAM, BEAM + 0.025), y - 0.15, y + 0.15, z - 0.15, z + 0.15);
            tube("bufferDark", 0.13, BEAM + 0.02, 3.5);
            tube("steel", 0.095, 3.5, BUFFERS - 0.05);
            m.scope("head", () => {
              const q: Ring = [[-0.24, -0.17], [0.24, -0.17], [0.3, -0.1], [0.31, 0.12], [0.27, 0.18], [-0.27, 0.18], [-0.31, 0.12], [-0.3, -0.1]].map(([u, v]): [number, number] => [z + u!, y + v!]);
              const [a, b] = X(BUFFERS - 0.05, BUFFERS);
              m.sweep("bufferDark", "x", q, a, q, b);
            });
          });
      });
      m.scope("coupling", () => {
        const D = (d: number) => e * (BEAM + d), y = BUFFER_Y;
        block(m, "bufferDark", ...X(BEAM, BEAM + 0.04), y - 0.16, y + 0.16, -0.12, 0.12);
        block(m, "bufferDark", ...X(BEAM + 0.03, BEAM + 0.28), y - 0.05, y + 0.05, -0.04, 0.04);
        m.rod("bufferDark", [D(0.26), y, 0], [D(0.3), y + 0.12, 0], 0.035, 6);
        for (const z of [-0.07, 0.07]) m.rod("steel", [D(0.2), y - 0.02, z], [D(0.24), 0.66, z], 0.02, 5);
        m.rod("steel", [D(0.24), 0.66, -0.12], [D(0.24), 0.66, 0.12], 0.03, 6);
        for (const z of [-0.05, 0.05]) m.rod("steel", [D(0.24), 0.66, z], [D(0.2), 0.47, z], 0.018, 5);
        m.rod("steel", [D(0.2), 0.47, -0.065], [D(0.2), 0.47, 0.065], 0.02, 5);
      });
      m.scope("hoses", () => {
        for (const [z, mat] of [[-0.55, "cockRed"], [-0.38, "hazardYellow"], [0.38, "cockRed"], [0.55, "hazardYellow"]] as Array<[number, string]>) {
          const pts: Vec3[] = ([[0.04, 1.08], [0.13, 1.0], [0.14, 0.7], [0.07, 0.5]] as Array<[number, number]>).map(([d, y], i): Vec3 => [e * (BEAM + d), y, z + (i > 1 ? Math.sign(z) * 0.03 : 0)]);
          for (let i = 1; i < pts.length; i++) m.rod("hose", pts[i - 1]!, pts[i]!, 0.024, 6);
          block(m, mat, ...X(BEAM, BEAM + 0.08), 1.06, 1.16, z - 0.025, z + 0.025);
          block(m, mat, ...X(BEAM + 0.03, BEAM + 0.11), 0.44, 0.51, z + Math.sign(z) * 0.03 - 0.03, z + Math.sign(z) * 0.03 + 0.03);
        }
      });
      m.scope("hand bars", () => {
        for (const s of [-1, 1]) rail(m, [[e * BEAM, 0.76, s * 1.16], [e * (BEAM + 0.07), 0.7, s * 1.14], [e * (BEAM + 0.07), 0.7, s * 0.74], [e * BEAM, 0.76, s * 0.72]], 0.014);
      });
      for (const s of [-1, 1]) m.scope(s > 0 ? "right corner" : "left corner", () => corner(m, e, s));
    });
}

export function cd704Under(m: MeshBuilder): void {
  m.scope("frame", () => frame(m));
  m.scope("running gear", () => runningGear(m));
  ends(m);
  middle(m);
  walkwayRails(m);
}
