// What the Class 47 (brClass47.ts) stands on and couples with, read off the photographs
// (assets/br-class-47/SOURCES.md): the cowl that sweeps down from the cab's sides round the buffer
// beam, the Co bogies - a deep beam with a pedestal over the middle axle, coil springs standing on
// boat-shaped equalisers between the boxes, the step box hanging under the cab door - and the two
// battery boxes with their hopper tops between the bogies.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { FOOT, halfAt, taper } from "./brClass47Body.ts";
import { order } from "./brClass66Body.ts";

/** Half the length over the buffers, the pivots, the axles from each, the wheel's radius. */
export const BUFFERS = 9.69, PIVOT = 5.64, AXLE = 2.21, WHEEL = 0.5715;

export interface Class47Gear {
  /** The cowl, the beam's face and the buffers' housings, the axle boxes' covers and the brake pipes. */
  cowl: string; beam: string; housing: string; cover: string; pipe: string;
  /** The orange lifting bar under the sill, the multiple working jumpers on the beam. */
  jumpers: boolean;
}

const onPlane = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, onPlane(s, z1), [0, 0, s], [q], 0);
}
const chain = (m: MeshBuilder, mat: string, run: Vec3[], r: number, n = 5): void => { for (let i = 1; i < run.length; i++) m.rod(mat, run[i - 1]!, run[i]!, r, n, i === 1 || i === run.length - 1); };

function endGear(m: MeshBuilder, g: Class47Gear, e: number): void {
  const X = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = order(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  m.scope("cowl", () => {
    for (const s of [-1, 1]) {
      const w = halfAt(FOOT) - 0.006, front = 9.235, turn = 8.95, zf = 1.095;
      const z = (x: number) => (x > turn ? w - 0.1 + ((zf - w + 0.1) * (x - turn)) / (front - turn) : w - taper(x));
      const P = (x: number, y: number): Vec3 => [e * x, y, s * z(x)], in_: Vec3 = [0, 0, -s * 0.045];
      // round the beam's corner, then back along the sill, its lower edge sweeping up over the bogie
      m.slab(g.cowl, [P(front, 0.86), P(front, FOOT - 0.004), P(turn, FOOT - 0.004), P(turn, 0.875)], in_);
      m.slab(g.cowl, [P(turn, 0.875), P(turn, FOOT - 0.004), P(8.6, FOOT - 0.004), P(8.6, 0.9)], in_);
      m.slab(g.cowl, [P(8.6, 0.9), P(8.6, FOOT - 0.004), P(7.84, FOOT - 0.004), P(7.9, 1.31), P(8.15, 1.19)], in_);
      // its front edge frames the beam
      X(g.cowl, rect(...order(s, zf - 0.075, zf - 0.02).map((v, i) => [v, i ? FOOT - 0.045 : 0.86] as const).flat() as [number, number, number, number]), 9.1, front - 0.004);
      m.scope("access plate", () => m.slab(g.cowl, [P(8.88, 1.02), P(8.88, 1.22), P(8.66, 1.22), P(8.66, 1.02)].map(([x, y, q]): Vec3 => [x, y, q + s * 0.008]), [0, 0, -s * 0.004]));
    }
    X(g.cowl, rect(-1.075, FOOT - 0.05, 1.075, FOOT - 0.004), 9.1, 9.262);
  });
  m.scope("buffer beam", () => {
    X(g.beam, rect(-1.02, 0.86, 1.02, FOOT - 0.05), 9.08, 9.15);
    for (const z of [-0.52, 0.52]) X(g.beam, rect(z - 0.03, 0.9, z + 0.03, FOOT - 0.06), 9.15, 9.17);
    X("under", rect(-0.17, 0.92, 0.17, 1.2), 9.15, 9.175);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.865, y = 1.055;
      X(g.housing, rect(z - 0.175, y - 0.18, z + 0.175, y + 0.18), 9.15, 9.18);
      X(g.housing, ngon(12, 0.125, 0, z, y), 9.18, 9.42);
      X("fitting", ngon(10, 0.085, 0, z, y), 9.42, 9.65);
      m.scope("head", () => {
        const q = ngon(18, 0.255, 0, z, y);
        X("buffer", q, BUFFERS - 0.04, BUFFERS - 0.012);
        m.sweep("bufferWorn", "x", ngon(10, 0.17, 0, z, y), e * (BUFFERS - 0.013), ngon(10, 0.13, 0, z, y), e * BUFFERS);
      });
    }
  });
  m.scope("coupling", () => {
    X("fitting", rect(-0.05, 1.0, 0.05, 1.1), 9.17, 9.4);
    X("fitting", rect(-0.038, 1.02, 0.038, 1.2), 9.4, 9.46);
    for (const z of [-0.07, 0.07]) { m.rod("fitting", [e * 9.32, 1.05, z], [e * 9.27, 0.62, z], 0.02, 4, false); m.rod("fitting", [e * 9.27, 0.62, z], [e * 9.24, 0.36, z * 0.8], 0.018, 4, false); }
    m.rod("fitting", [e * 9.27, 0.62, -0.13], [e * 9.27, 0.62, 0.13], 0.036, 6);
    m.rod("fitting", [e * 9.24, 0.36, -0.08], [e * 9.24, 0.36, 0.08], 0.026, 5);
  });
  m.scope("hoses", () => {
    // the vacuum bag and the air pipes either side of the hook
    const z = e, P = (x: number, y: number, k: number): Vec3 => [e * x, y, z * k];
    chain(m, "hosePale", [P(9.17, 1.12, 0.34), P(9.36, 1.08, 0.36), P(9.4, 0.82, 0.38), P(9.33, 0.56, 0.34), P(9.24, 0.5, 0.3)], 0.045, 6);
    chain(m, "cockRed", [P(9.15, 1.2, -0.26), P(9.27, 1.18, -0.28)], 0.042, 6);
    chain(m, "hose", [P(9.27, 1.18, -0.28), P(9.35, 0.95, -0.32), P(9.32, 0.66, -0.36), P(9.22, 0.52, -0.3)], 0.026);
    chain(m, "cockYellow", [P(9.15, 1.14, -0.5), P(9.28, 1.12, -0.5)], 0.035, 6);
    chain(m, "hose", [P(9.28, 1.12, -0.5), P(9.35, 0.86, -0.54), P(9.28, 0.6, -0.5)], 0.026);
    chain(m, "hose", [P(9.15, 1.02, 0.22), P(9.24, 0.98, 0.2), P(9.26, 0.7, 0.2), P(9.2, 0.55, 0.16)], 0.02, 4);
    if (g.jumpers) for (const s of [-1, 1]) {
      block(m, "jumper", ...order(e, 9.15, 9.3), 1.0, 1.29, ...side(s, 0.56, 0.68));
      m.rod("jumper", [e * 9.27, 1.27, s * 0.62], [e * 9.27, 1.27, s * 0.3], 0.018, 5);
    }
  });
}

const N = 20, ay = WHEEL * Math.cos(Math.PI / N);
/** The bogie; u runs from the pivot toward the locomotive's end. */
function bogie(m: MeshBuilder, g: Class47Gear, e: number): void {
  const xc = e * PIVOT;
  const X = (q: Ring): Ring => q.map(([u, y]): [number, number] => [xc + e * u, y]);
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => block(m, mat, ...order(1, Math.min(xc + e * u0, xc + e * u1), Math.max(xc + e * u0, xc + e * u1)), y0, y1, z[0], z[1]);
  for (const u of [-AXLE, 0, AXLE])
    m.scope("wheelset", () => {
      const x = xc + e * u;
      m.sweep("wheel", "z", ngon(6, 0.09, 0, x, ay), -0.7, ngon(6, 0.09, 0, x, ay), 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(N, WHEEL, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", onPlane(s, 0.8), [0, 0, s], [ngon(12, WHEEL * 0.88, 0, x, ay)], 0.004);
        m.scope("axle box", () => {
          sweepZ(m, "bogieEdge", X([[u - 0.2, 0.33], [u + 0.2, 0.33], [u + 0.2, 0.69], [u + 0.13, 0.8], [u - 0.13, 0.8], [u - 0.2, 0.69]]), side(s, 0.84, 1.03));
          boss(m, g.cover, 10, 0.118, x, ay, s, 1.03, 1.1);
          B("fitting", u - 0.24, u + 0.24, 0.27, 0.33, side(s, 0.86, 1.06));
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.95, 1.06), wide = side(s, 0.9, 1.09);
      const parts: Ring[] = [
        // the plate frame: arched over the inner axle's box, straight past the middle one's, down to the outer's
        [[-2.53, 0.7], [-1.98, 0.7], [-1.62, 0.85], [-1.23, 0.85], [-1.23, 1.09], [-2.33, 0.98]],
        [[-1.23, 0.86], [1.55, 0.86], [1.55, 1.09], [-1.23, 1.09]],
        [[1.55, 0.86], [1.98, 0.7], [2.7, 0.7], [2.55, 0.92], [2.25, 1.05], [1.55, 1.09]],
        // the horns either side of each box
        [[-2.53, 0.42], [-2.41, 0.42], [-2.41, 0.7], [-2.53, 0.7]], [[-2.01, 0.42], [-1.9, 0.42], [-1.76, 0.792], [-1.98, 0.7], [-2.01, 0.7]],
        [[-0.32, 0.42], [-0.2, 0.42], [-0.2, 0.86], [-0.56, 0.86]], [[0.2, 0.42], [0.32, 0.42], [0.56, 0.86], [0.2, 0.86]],
        [[1.9, 0.42], [2.01, 0.42], [2.01, 0.7], [1.98, 0.7], [1.76, 0.782]], [[2.41, 0.42], [2.53, 0.42], [2.53, 0.7], [2.41, 0.7]],
        // the outer arm toward the guard irons
        [[2.53, 0.52], [3.06, 0.54], [3.06, 0.66], [2.53, 0.69]],
      ];
      for (const q of parts) sweepZ(m, "bogie", X(q), z);
      B("bogieEdge", -1.22, 1.54, 1.07, 1.1, wide);
      B("bogieEdge", -1.22, -0.56, 0.835, 0.862, wide);
      B("bogieEdge", 0.56, 1.54, 0.835, 0.862, wide);
      // the bosses the outer springs' hangers turn on, the beam's lightening holes
      for (const u of [-1.28, 1.2]) sweepZ(m, "bogieEdge", X([[u - 0.13, 0.87], [u + 0.13, 0.87], [u + 0.06, 1.065], [u - 0.06, 1.065]]), side(s, 1.05, 1.13));
      for (const u of [-0.74, 0.76]) surfaceDecal(m, "deep", onPlane(s, 1.06), [0, 0, s], [ngon(10, 0.07, 0, xc + e * u, 0.97).map(([x, y]): [number, number] => [x + (x - (xc + e * u)) * 0.5, y])], 0.004);
      // the equalisers: boat-shaped bars from box to box; two coils stand on each, the one toward the bogie's middle set in
      for (const k of [-1, 1]) {
        const E = (q: Ring): Ring => X(q.map(([u, y]): [number, number] => [k * u, y]));
        sweepZ(m, "bogie", E([[0.35, 0.44], [0.62, 0.235], [1.45, 0.185], [1.95, 0.44]]), side(s, 0.95, 0.985));
        for (const q of [[[0.3, 0.44], [1.98, 0.44], [1.98, 0.47], [0.3, 0.47]], [[0.33, 0.44], [0.61, 0.21], [0.62, 0.24], [0.38, 0.44]], [[0.61, 0.21], [1.45, 0.16], [1.45, 0.19], [0.62, 0.24]], [[1.45, 0.16], [1.99, 0.44], [1.94, 0.44], [1.45, 0.19]]] as Ring[]) sweepZ(m, "bogieEdge", E(q), side(s, 0.9, 1.05));
        for (const [u, zc] of [[1.36, 0.99], [0.84, 0.86]] as const) {
          coil(m, "spring", xc + e * k * u, s * zc, 0.47, 0.84, 0.125, u > 1 ? 4 : 3, u > 1 ? 7 : 6);
          const foot = ngon(u > 1 ? 7 : 6, 0.125, 0, xc + e * k * u, s * zc);
          for (let i = 2; i < foot.length; i++) m.facets("spring", [foot[0]!, foot[i - 1]!, foot[i]!].map(([x, q]): Vec3 => [x, 0.468, q]), [0, -1, 0]);
          if (u < 1) B("bogie", k * u - 0.15, k * u + 0.15, 0.7, 0.85, side(s, zc - 0.13, 0.99));
        }
      }
      // the step box under the cab door, its gusset, open between the two treads
      m.scope("step box", () => {
        sweepZ(m, "bogieEdge", X([[1.98, 0.7], [2.25, 0.9], [2.3, 1.065], [1.98, 1.065]]), side(s, 1.07, 1.2));
        B("bogieEdge", 1.55, 1.98, 1.03, 1.07, side(s, 1.07, 1.2));
        for (const u of [1.55, 1.935]) B("bogieEdge", u, u + 0.045, 0.36, 1.03, side(s, 1.07, 1.2));
        for (const y of [0.36, 0.67]) B("bogieEdge", 1.595, 1.935, y, y + 0.035, side(s, 1.06, 1.205));
      });
      m.scope("brake gear", () => {
        for (const u of [-0.72, 0.72]) B("bogieEdge", u - 0.06, u + 0.06, 0.34, 0.82, side(s, 0.72, 0.84));
        m.rod("fitting", [xc + e * 2.6, 0.42, s * 0.95], [xc + e * 3.25, 0.4, s * 0.95], 0.035, 5);
        boss(m, "bogieEdge", 10, 0.09, xc + e * 2.78, 0.6, s, 1.05, 1.14);
        boss(m, "bogieEdge", 10, 0.075, xc - e * 2.72, 0.7, s, 0.94, 1.08);
        m.rod("bogieEdge", [xc - e * 2.45, 0.78, s * 1.0], [xc - e * 2.95, 0.74, s * 1.0], 0.05, 6);
      });
      m.scope("guard iron", () => {
        sweepZ(m, "bogieEdge", X([[3.07, 0.68], [3.14, 0.68], [3.18, 0.3], [3.12, 0.3]]), side(s, 0.78, 0.975));
        chain(m, g.pipe, [[xc + e * 3.17, 0.5, s * 0.99], [xc + e * 3.19, 0.14, s * 0.99], [xc + e * 3.3, 0.09, s * 0.93]], 0.02, 3);
      });
      // the white pipes run on one side of each bogie only
      if (s === -e) m.scope("brake pipes", () => {
        const P = (u: number, y: number): Vec3 => [xc + e * u, y, s * 1.125];
        chain(m, g.pipe, [P(1.3, 1.02), P(0.4, 0.99), P(-1.05, 1.0), P(-1.2, 1.15), P(-1.62, 1.13), P(-2.15, 0.96), P(-2.3, 0.76), P(-2.62, 0.72)], 0.016, 3);
        chain(m, g.pipe, [P(-0.62, 1.17), P(-0.6, 1.08), P(0.55, 1.08), P(0.75, 1.2), P(1.0, 1.24)], 0.016, 3);
        B(g.pipe, -0.12, 0.12, 1.0, 1.07, side(s, 1.1, 1.15));
        chain(m, g.pipe, [P(2.44, 1.0), P(2.66, 0.9), P(2.76, 0.6), P(3.0, 0.52), P(3.35, 0.56)], 0.016, 3);
      });
    }
    // inside: motors, transoms and end beams
    B("under", -2.7, 2.7, 0.62, 1.12, [-0.62, 0.62]);
    for (const u of [-AXLE + 0.66, -0.66, AXLE - 0.66]) B("under", u - 0.4, u + 0.4, 0.2, 0.62, [-0.58, 0.58]);
    for (const u of [-1.1, 1.1]) B("bogie", u - 0.16, u + 0.16, 0.5, 1.05, [-0.96, 0.96]);
    B("bogie", 2.98, 3.05, 0.5, 0.64, [-0.945, 0.945]);
  });
}

function underframe(m: MeshBuilder): void {
  m.scope("solebar", () => block(m, "under", -8.7, 8.7, 1.13, FOOT - 0.01, -0.98, 0.98));
  m.scope("tanks", () => {
    // the fuel and water tanks between the boxes' backs, the hoppers at either end
    block(m, "under", -1.9, 2.08, 0.3, 1.15, -0.78, 0.78);
    for (const s of [-1, 1]) {
      block(m, "tank", -1.94, -1.62, 0.42, 1.17, ...side(s, 0.7, 1.08));
      block(m, "tank", 2.1, 2.42, 0.62, 0.92, ...side(s, 0.7, 1.15));
      sweepZ(m, "tank", [[2.12, 0.92], [2.3, 0.92], [2.3, 1.06], [2.2, 1.15], [2.12, 1.05]], side(s, 0.8, 1.0));
    }
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1]) {
      const at = onPlane(s, 1.2), n: Vec3 = [0, 0, s], back = onPlane(s, 1.13);
      for (const [a, b] of [[0.62, 1.74], [-1.6, -0.49]] as const) {
        block(m, "tank", a, b, 0.39, 0.94, ...side(s, 0.7, 1.2));
        // the lid's edge halfway, two pressed louvres over it
        surfaceDecal(m, "deep", at, n, [rect(a, 0.69, b, 0.704), rect(a, 0.39, a + 0.014, 0.69), rect(b - 0.014, 0.39, b, 0.69)], 0.005);
        surfaceDecal(m, "tankEdge", at, n, [[0.24, 0.84], [0.24, 0.79], [0.68, 0.84], [0.68, 0.79]].map(([u, y]) => rect(a + u!, y!, a + u! + 0.2, y! + 0.014)), 0.007);
      }
      // the fittings' boxes beside them, set back
      for (const [a, b] of [[0.12, 0.62], [-0.49, -0.02], [1.74, 2.1]] as const) block(m, "tank", a, b, 0.42, 0.9, ...side(s, 0.7, 1.13));
      surfaceDecal(m, "deep", back, n, [ngon(10, 0.05, 0, 0.36, 0.55)], 0.005);
      // the hangers up to the sill
      for (const x of [-1.2, -0.3, 0.75, 1.6]) block(m, "under", x - 0.04, x + 0.04, 0.9, 1.18, ...side(s, 0.82, 0.96));
    }
  });
  m.scope("lifting bar", () => {
    // the orange bar and the red-framed gauge under the sill by the +X bogie
    for (const s of [-1, 1]) {
      m.rod("cockOrange", [1.78, 1.27, s * 1.18], [3.2, 1.27, s * 1.18], 0.022, 5);
      for (const x of [1.8, 3.1]) m.rod("cockOrange", [x, 1.27, s * 1.18], [x, 1.33, s * 1.1], 0.018, 4);
      block(m, "cockRed", 2.84, 3.0, 1.03, 1.23, ...side(s, 0.98, 1.1));
      surfaceDecal(m, "white", onPlane(s, 1.1), [0, 0, s], [rect(2.87, 1.06, 2.97, 1.2)], 0.005);
    }
  });
}

export function class47Under(m: MeshBuilder, g: Class47Gear): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, g, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, g, e))); });
  m.scope("underframe", () => underframe(m));
}
