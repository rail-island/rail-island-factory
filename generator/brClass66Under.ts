// What the Class 66 (brClass66.ts) stands on and couples with, read off the photographs
// (assets/br-class-66/SOURCES.md): the wide valance with round lower corners under the buffers, EMD's
// radial Co bogies - a cast frame high over the outer axles, bellied down between them, its links and
// dampers outside - the ladders under the cab doors, the drum of the fuel tank with its battery box,
// two louvred hoppers and a run of pipes under the sill.
//
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { rect, roundRect, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { doorAt, FOOT, HALF, face, order, type Class66Paint } from "./brClass66Body.ts";

/** Half the length over the buffers, the pivots, the axles from each, the wheel's radius. */
export const BUFFERS = 10.675, PIVOT = 6.63, AXLE = 2.07, WHEEL = 0.533;
export const TANK = [-2.73, 1.73] as const;

const onPlane = (s: number, z: number): Place => (x, y, d) => [x, y, s * (z + d)];
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, onPlane(s, z1), [0, 0, s], [q], 0);
}

function endGear(m: MeshBuilder, p: Class66Paint, e: number): void {
  const N: Vec3 = [e, 0, 0], on: Place = (z, y, d) => [e * (face(y) + d), y, z];
  const X = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = order(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  m.scope("valance", () => {
    const plate: Ring = [[0.7, 0.2], [0.9, 0.235], [1.06, 0.34], [1.155, 0.5], [1.19, 0.72], [1.19, 1.38]];
    const ring: Ring = [...plate, ...plate.map(([z, y]): [number, number] => [-z, y]).reverse()];
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = [ring[i]!, ring[(i + 1) % ring.length]!];
      const q: Vec3[] = [on(a[0], a[1], 0), on(b[0], b[1], 0), on(b[0], b[1], -0.09), on(a[0], a[1], -0.09)];
      m.facets("valance", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, (a[1] + b[1]) / 2 - 0.9, (a[0] + b[0]) / 2]);
    }
    surfaceDecal(m, "valance", on, N, [ring], 0);
    surfaceDecal(m, "under", on, [-e, 0, 0], [ring], -0.09);
    // the lower face's colour runs on down it
    for (let i = 1; i < p.chin.length; i++) {
      const [a, b] = [p.chin[i - 1]!, p.chin[i]!];
      surfaceDecal(m, p.lower, on, N, [-1, 1].map((s): Ring => [[s * a[0], a[1]], [s * b[0], b[1]], [s * b[0], 1.38], [s * a[0], 1.38]]), 0.004);
    }
    surfaceDecal(m, "black", on, N, [rect(-0.185, 0.76, 0.185, 1.24)], 0.008);
    block(m, "under", ...order(e, 9.3, 10.0), 0.62, FOOT - 0.01, -1.0, 1.0);
    // closes the lower face behind
    block(m, "under", ...order(e, 9.9, 10.05), 1.4, FOOT - 0.015, -1.165, 1.165);
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.865, y = 1.03;
      X("valance", rect(z - 0.2, y - 0.23, z + 0.2, y + 0.23), 10.08, 10.17);
      X("underLight", ngon(10, 0.115, 0, z, y), 10.17, 10.45);
      X("under", ngon(10, 0.085, 0, z, y), 10.45, 10.6);
      m.scope("head", () => X("buffer", roundRect(z - 0.265, z + 0.265, y - 0.17, y + 0.17, 0.13, 3), BUFFERS - 0.07, BUFFERS));
    }
  });
  m.scope("coupling", () => {
    X("underLight", rect(-0.05, 0.98, 0.05, 1.1), 10.12, 10.33);
    X("underLight", rect(-0.04, 1.0, 0.04, 1.19), 10.33, 10.39);
    for (const z of [-0.07, 0.07]) { m.rod("underLight", [e * 10.25, 1.03, z], [e * 10.2, 0.6, z], 0.02, 4, false); m.rod("underLight", [e * 10.2, 0.6, z], [e * 10.18, 0.33, z * 0.8], 0.018, 4, false); }
    m.rod("underLight", [e * 10.2, 0.6, -0.13], [e * 10.2, 0.6, 0.13], 0.036, 6);
    m.rod("underLight", [e * 10.18, 0.33, -0.08], [e * 10.18, 0.33, 0.08], 0.026, 5);
  });
  m.scope("hoses", () => {
    // the brake pipe on the viewer's right of the hook, its red cock over it
    const z = -e, run: Vec3[] = [[e * 10.12, 1.3, z * 0.27], [e * 10.25, 1.27, z * 0.27], [e * 10.33, 1.05, z * 0.31], [e * 10.3, 0.66, z * 0.36], [e * 10.2, 0.42, z * 0.26]];
    m.rod("cockRed", run[0]!, run[1]!, 0.04, 5);
    m.rod("cockRed", [e * 10.2, 1.28, z * 0.27], [e * 10.22, 1.42, z * 0.3], 0.014, 4);
    for (let i = 2; i < run.length; i++) m.rod("black", run[i - 1]!, run[i]!, 0.03, 5);
    m.rod("cockRed", run[4]!, [e * 10.16, 0.34, z * 0.22], 0.036, 5);
    const r2: Vec3[] = [[e * 10.1, 0.95, z * 0.24], [e * 10.2, 0.92, z * 0.24], [e * 10.22, 0.6, z * 0.22], [e * 10.18, 0.4, z * 0.12]];
    for (let i = 1; i < r2.length; i++) m.rod("black", r2[i - 1]!, r2[i]!, 0.024, 4);
  });
  for (const s of [-1, 1])
    m.scope("sand box and guard", () => {
      // behind the valance: the tapered box, and the plate slanting down to the rail
      const q: Ring = [[9.52, 1.42], [10.03, 1.42], [10.03, 0.72], [9.72, 0.72], [9.52, 0.98]];
      sweepZ(m, "underLight", q.map(([x, y]): [number, number] => [e * x, y]), side(s, 0.98, 1.25));
      const g: Ring = [[9.62, 0.9], [9.75, 0.94], [10.06, 0.15], [9.94, 0.1]];
      sweepZ(m, "under", g.map(([x, y]): [number, number] => [e * x, y]), side(s, 0.74, 0.96));
    });
}

function ladder(m: MeshBuilder, e: 1 | -1, s: number): void {
  const [a, b] = order(e, doorAt(e)[0], doorAt(e)[1]), z = HALF - 0.015;
  // the upper pair of rungs hangs from the sill, the lower ladder from the bogie's side
  for (const x of [a + 0.0, b - 0.0]) m.rod("steel", [x, FOOT, s * (z - 0.02)], [x, 1.2, s * (z - 0.02)], 0.016, 4);
  for (const [y, w] of [[1.36, 0.0], [1.02, 0.09], [0.62, 0.09], [0.28, 0.09]] as const) {
    block(m, "under", a + w, b - w, y, y + 0.025, ...side(s, z - 0.2, z - 0.01));
    block(m, "tread", a + w, b - w, y - 0.004, y + 0.032, ...side(s, z - 0.01, z + 0.005));
  }
  for (const x of [a + 0.07, b - 0.07]) block(m, "underLight", x - 0.02, x + 0.02, 0.28, 1.2, ...side(s, z - 0.195, z - 0.012));
  block(m, "under", a + 0.05, b - 0.05, 1.2, 1.26, ...side(s, 0.9, z - 0.012));
}

function underframe(m: MeshBuilder): void {
  m.scope("solebar", () => {
    block(m, "under", -9.3, 9.3, 1.36, FOOT - 0.01, -1.02, 1.02);
    for (const s of [-1, 1]) {
      // cross members' ends and the pipe runs under the sill
      for (let i = 0; i < 17; i++) { const x = -8.9 + i * 1.11; if (Math.abs(Math.abs(x) - 7.2) < 0.42 || Math.abs(Math.abs(x) - 7.98) < 0.42) continue; block(m, "underLight", x - 0.035, x + 0.035, 1.44, FOOT - 0.005, ...side(s, 1.0, 1.24)); }
      for (const [y, z] of [[1.56, 1.13], [1.47, 1.1], [1.39, 1.12]] as const) m.rod("pipe", [-6.4, y, s * z], [6.4, y, s * z], 0.02, 4);
    }
  });
  m.scope("fuel tank", () => {
    // a drum, flattened on top, its sides round
    const q: Ring = [[-0.55, 0.26], [0.55, 0.26], [0.95, 0.36], [1.19, 0.58], [1.27, 0.86], [1.19, 1.12], [1.0, 1.24], [-1.0, 1.24], [-1.19, 1.12], [-1.27, 0.86], [-1.19, 0.58], [-0.95, 0.36]];
    m.sweep("tank", "x", q, TANK[0], q, TANK[1]);
    for (const s of [-1, 1]) {
      const at = onPlane(s, 1.255);
      block(m, "black", -1.72, -1.52, 0.84, 1.04, ...side(s, 1.1, 1.262));
      surfaceDecal(m, "steel", at, [0, 0, s], [ngon(8, 0.045, 0, -1.62, 0.94)], 0.012);
      boss(m, "underLight", 10, 0.09, -1.02, 0.95, s, 1.1, 1.275);
      surfaceDecal(m, "white", at, [0, 0, s], [rect(-1.42, 0.9, -1.28, 1.0)], 0.02);
      // straps hold it to the frame
      for (const x of [-2.2, -0.4, 1.2]) block(m, "under", x - 0.05, x + 0.05, 1.2, 1.37, ...side(s, 0.7, 1.0));
    }
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1]) {
      block(m, "underLight", 1.95, 2.8, 0.36, 1.2, ...side(s, 0.5, 1.24));
      const at = onPlane(s, 1.24), n: Vec3 = [0, 0, s];
      surfaceDecal(m, "under", at, n, [rect(1.95, 0.78, 2.8, 0.795), rect(2.36, 0.38, 2.375, 0.78)], 0.004);
      surfaceDecal(m, "white", at, n, [rect(2.04, 0.94, 2.08, 1.02), rect(2.66, 0.94, 2.7, 1.02)], 0.004);
      surfaceDecal(m, "warning", at, n, [[[2.31, 0.5], [2.45, 0.5], [2.38, 0.63]]], 0.008);
      block(m, "under", 2.0, 2.75, 1.2, 1.37, ...side(s, 0.6, 1.0));
      block(m, "under", 2.86, 3.08, 0.6, 1.2, ...side(s, 0.7, 1.15));
      block(m, "under", 2.9, 3.04, 1.2, 1.37, ...side(s, 0.75, 1.0));
    }
  });
  m.scope("hoppers", () => {
    for (const s of [-1, 1])
      for (const x of [-1.62, 0.36]) {
        const q: Ring = [[1.0, 1.6], [1.17, 1.6], [1.27, 1.42], [1.24, 1.34], [1.0, 1.3]].map(([z, y]): [number, number] => [s * z!, y!]);
        m.sweep("underLight", "x", q, x - 0.6, q, x + 0.6);
        for (const k of [0.25, 0.5, 0.75]) { const [y, z] = [1.6 - 0.18 * k, 1.17 + 0.1 * k]; m.rod("under", [x - 0.58, y, s * (z + 0.005)], [x + 0.58, y, s * (z + 0.005)], 0.013, 4); }
      }
  });
  m.scope("bogie hoses", () => {
    // from the sill down round the bogie's inner end
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const run: Vec3[] = [[e * 3.3, 1.5, s * 1.08], [e * 3.22, 1.2, s * 1.12], [e * 3.24, 0.6, s * 1.12], [e * 3.45, 0.38, s * 1.1], [e * 3.9, 0.42, s * 1.0]];
      for (let i = 1; i < run.length; i++) m.rod("pipe", run[i - 1]!, run[i]!, 0.03, 5);
    }
  });
}

/** The bogie; u runs from the pivot toward the locomotive's end. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * PIVOT, N = 20, ay = WHEEL * Math.cos(Math.PI / N);
  const X = (q: Ring): Ring => q.map(([u, y]): [number, number] => [xc + e * u, y]);
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => { const [a, b] = [xc + e * u0, xc + e * u1]; block(m, mat, Math.min(a, b), Math.max(a, b), y0, y1, z[0], z[1]); };
  for (const u of [-AXLE, 0, AXLE])
    m.scope("wheelset", () => {
      const x = xc + e * u;
      m.sweep("steel", "z", ngon(6, 0.09, 0, x, ay), -0.7, ngon(6, 0.09, 0, x, ay), 0.7, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "tyre", ngon(N, WHEEL, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", onPlane(s, 0.8), [0, 0, s], [ngon(16, WHEEL * 0.9, 0, x, ay)], 0.004);
        m.scope("axle box", () => {
          sweepZ(m, "bogieEdge", X([[u - 0.2, 0.34], [u + 0.2, 0.34], [u + 0.23, 0.55], [u + 0.13, 0.74], [u - 0.13, 0.74], [u - 0.23, 0.55]]), side(s, 0.86, 1.094));
          boss(m, "bogie", 10, 0.155, x, ay, s, 1.094, 1.17);
          boss(m, "bogieEdge", 8, 0.085, x, ay, s, 1.17, 1.205);
          B("bogieEdge", u - 0.27, u + 0.27, 0.27, 0.34, side(s, 0.88, 1.12));
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.98, 1.1);
      // high over the outer axles, stepped down between them, bellied to the links; the inner end a guard
      const parts: Ring[] = [
        [[1.62, 0.93], [2.84, 0.93], [2.84, 1.28], [2.72, 1.34], [1.66, 1.34], [1.62, 1.3]],
        [[1.24, 0.42], [1.62, 0.93], [1.62, 1.2], [0.42, 1.2], [0.42, 0.86], [0.66, 0.42]],
        [[-0.42, 0.86], [0.42, 0.86], [0.42, 1.2], [-0.42, 1.2]],
        [[-1.24, 0.42], [-0.66, 0.42], [-0.42, 0.86], [-0.42, 1.2], [-1.5, 1.2], [-1.66, 0.86]],
        [[-1.66, 0.86], [-1.5, 1.2], [-1.62, 1.34], [-2.5, 1.34], [-2.44, 0.86]],
        [[-2.44, 0.86], [-2.5, 1.34], [-2.72, 1.24], [-2.98, 0.94], [-2.98, 0.66]],
        [[-2.98, 0.66], [-2.98, 0.94], [-3.08, 0.78], [-3.08, 0.4]],
      ];
      for (const q of parts) sweepZ(m, "bogie", X(q), z);
      // the flanges along its top, and the arches' lips
      for (const [u0, u1, y] of [[1.6, 2.86, 1.34], [-2.52, -1.6, 1.34], [-1.5, 1.61, 1.2]] as const) B("bogieEdge", u0, u1, y - 0.03, y + 0.012, side(s, 0.94, 1.135));
      // the end beam's box face, bolted plates over the boxes
      B("bogie", 1.72, 2.82, 0.95, 1.28, side(s, 1.1, 1.18));
      for (const u of [-AXLE, 0, AXLE]) { B("bogieEdge", u - 0.17, u + 0.17, 0.78, 0.94, side(s, 1.1, 1.15)); for (const k of [-0.1, 0, 0.1]) surfaceDecal(m, "under", onPlane(s, 1.15), [0, 0, s], [rect(xc + e * (u + k) - 0.018, 0.88, xc + e * (u + k) + 0.018, 0.916), rect(xc + e * (u + k) - 0.018, 0.81, xc + e * (u + k) + 0.018, 0.846)], 0.006); }
      // the radial gear: a link from each box to the belly, the damper beside it
      for (const [u0, u1] of [[AXLE - 0.2, 1.3], [-0.2, -0.72], [0.2, 0.62], [-AXLE + 0.2, -1.3]] as const) {
        m.rod("bogieEdge", [xc + e * u0, 0.52, s * 1.13], [xc + e * u1, 0.46, s * 1.13], 0.042, 5);
      }
      for (const c of [0.95, -0.95]) {
        m.sweep("bogieEdge", "x", ngon(8, 0.075, 0, s * 1.17, 0.5), xc + e * (c - 0.17), ngon(8, 0.075, 0, s * 1.17, 0.5), xc + e * (c + 0.17));
        for (const k of [-0.24, 0.24]) B("bogieEdge", c + k - 0.05, c + k + 0.05, 0.36, 0.62, side(s, 1.1, 1.21));
        B("bogieEdge", c - 0.34, c + 0.34, 0.31, 0.36, side(s, 0.98, 1.2));
        // the rubber stack that carries the body
        const disc = (i: number) => ngon(8, i % 2 ? 0.14 : 0.18, 0, xc + e * c, s * 1.04);
        m.cap("spring", disc(0), 1.205, false);
        for (let i = 0; i < 4; i++) m.loft("spring", disc(i), i ? 1.212 + i * 0.037 : 1.205, disc(i + 1), 1.212 + (i + 1) * 0.037, i === 3);
      }
      // the brake pipe drooping along the frame, and the sand pipe at the outer wheel
      const run: Vec3[] = ([[1.4, 1.16], [0.9, 1.04], [0.2, 1.1], [-0.6, 1.02], [-1.4, 1.08], [-2.5, 0.98], [-3.0, 0.8]] as const).map(([u, y]) => [xc + e * u, y, s * 1.17]);
      for (let i = 1; i < run.length; i++) m.rod("pipe", run[i - 1]!, run[i]!, 0.013, 3);
      sweepZ(m, "bogieEdge", X([[2.52, 0.62], [2.68, 0.7], [2.98, 0.22], [2.84, 0.14]]), side(s, 0.74, 0.97));
      B("bogie", 2.42, 2.7, 0.63, 0.94, side(s, 0.8, 1.02));
      m.rod("pipe", [xc - e * (AXLE + 0.45), 0.8, s * 0.86], [xc - e * (AXLE + 0.62), 0.12, s * 0.76], 0.025, 4);
    }
    // inside: motors, transoms and end beams
    B("under", -2.9, 2.8, 0.66, 1.2, [-0.62, 0.62]);
    for (const u of [-AXLE + 0.62, -0.62, AXLE - 0.62]) B("under", u - 0.4, u + 0.4, 0.2, 0.66, [-0.58, 0.58]);
    for (const u of [-0.98, 0.98]) B("bogie", u - 0.2, u + 0.2, 0.5, 1.18, [-0.98, 0.98]);
    for (const u of [-2.86, 2.72]) B("bogie", u - 0.06, u + 0.06, 0.78, 1.14, [-0.98, 0.98]);
  });
}

export function class66Under(m: MeshBuilder, p: Class66Paint): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end gear" : "rear end gear", () => endGear(m, p, e));
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e))); });
  m.scope("underframe", () => {
    underframe(m);
    m.scope("steps", () => { for (const e of [1, -1] as const) for (const s of [-1, 1]) ladder(m, e, s); });
  });
}
