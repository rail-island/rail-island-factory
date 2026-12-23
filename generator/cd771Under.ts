// What the CD 771 (cd771.ts) stands on, measured through the solved cameras of
// three photographs (assets/cd-771/SOURCES.md, "Measured on photographs"): the
// ribbed sills with the round jacking pads over the pivots, the end plates with
// their cut wings and the step wells behind them, the long rectangular buffers,
// the striped guard boards, the bogies with the big rhombic beam hung outside
// on a bracket, open coils beside every axle box, trailing arms and brake
// cylinders, the bevelled fuel tank and the walkway rails.
//
// Metres, +X toward the short hood, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, surfaceDecal, surfacePanel, sweepZ } from "./czElectricKit.ts";
import { faceAt, numberText, plate, span, wallAt } from "./smallDieselKit.ts";

/** Half the length over the buffers, the pivots, the walkway's top and the sill's foot. */
export const BUFFERS = 8.625, PIVOT = 4.33, DECK = 1.78, SILL = 1.31;
/** The end plate's |x| and half width, where the sill plates stop before the step wells, their |z|. */
export const HEAD = 8.02, HEAD_W = 1.47, SILL_X = 7.45, W = 1.5;
const WELL_Z = 1.07;

export interface Cd771UnderLook {
  number: string;
  /** The end plates; the sills; the end plates' wings under the buffers. */
  endPlate: string;
  sill: string;
  sillSeam: string;
  wing: string;
  /** The walkway rails; a middle rail; the end rails open for the fall plate. */
  rail: string;
  middleRail: boolean;
  gangway: boolean;
  /** The buffer heads' edge, where it is painted. */
  bufferRim?: string;
  /** The guard boards' two colours. */
  boards: readonly [string, string];
}

const ends = (e: number, a: number, b: number): [number, number] => span(e * a, e * b);

/** A round boss on side s from z0 out to z1: its rim and outer face, the hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number, rot = 0): void {
  const q = ngon(n, r, rot, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, wallAt(s, z1), [0, 0, s], [q], 0);
}

/** A plate standing along x between two polylines, its joints left open inside. */
function web(m: MeshBuilder, mat: string, top: Ring, foot: Ring, s: number, z0: number, z1: number): void {
  const p = (q: Ring, i: number, z: number): Vec3 => [q[i]![0], q[i]![1], s * z];
  const face = (n: Vec3, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => m.facets(mat, [a, b, c, a, c, d], n);
  const k = top.length - 1, o = Math.sign(top[k]![0] - top[0]![0]);
  for (let i = 0; i < k; i++) {
    for (const [z, f] of [[z1, s], [z0, -s]] as const) face([0, 0, f], p(foot, i, z), p(foot, i + 1, z), p(top, i + 1, z), p(top, i, z));
    for (const [q, f] of [[top, 1], [foot, -1]] as const) {
      const dx = q[i + 1]![0] - q[i]![0], dy = q[i + 1]![1] - q[i]![1];
      face([-f * o * dy, f * o * dx, 0], p(q, i, z0), p(q, i + 1, z0), p(q, i + 1, z1), p(q, i, z1));
    }
  }
  for (const [i, f] of [[0, -o], [k, o]] as const) face([f, 0, 0], p(foot, i, z0), p(foot, i, z1), p(top, i, z1), p(top, i, z0));
}

function sills(m: MeshBuilder, l: Cd771UnderLook): void {
  m.scope("deck", () => {
    block(m, l.sill, -SILL_X, SILL_X, SILL, DECK - 0.03, -W, W);
    block(m, "deck", -SILL_X, SILL_X, DECK - 0.03, DECK, -W - 0.02, W + 0.02);
    // the end platforms between the step wells
    for (const e of [-1, 1]) {
      block(m, "deck", ...ends(e, SILL_X, HEAD - 0.03), DECK - 0.03, DECK, -WELL_Z, WELL_Z);
    }
  });
  m.scope("platform beams", () => { for (const e of [-1, 1]) block(m, "under", ...ends(e, SILL_X, HEAD - 0.03), 0.95, DECK - 0.035, -WELL_Z, WELL_Z); });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "sill right" : "sill left", () => {
      const at = wallAt(s, W), n: Vec3 = [0, 0, s];
      const seams: Ring[] = [];
      // the pressed ribs, three a panel (the panels between the seams)
      m.scope("ribs", () => {
        for (const [a, b] of [[-7.25, -5.65], [-2.85, -1.6], [-1.4, -0.35], [-0.2, 0.55], [0.7, 1.55], [1.75, 3.0], [5.75, 7.25]] as const) {
          for (const y of [1.39, 1.52, 1.65]) {
            const p = (x: number, v: number, d: number) => at(x, v, d), [u, v] = [a + 0.05, b - 0.05];
            m.facets(l.sill, [p(u, y, 0.016), p(v, y, 0.016), p(v, y + 0.034, 0), p(u, y, 0.016), p(v, y + 0.034, 0), p(u, y + 0.034, 0)], n);
            m.facets(l.sill, [p(u, y, 0), p(v, y, 0), p(v, y, 0.016), p(u, y, 0), p(v, y, 0.016), p(u, y, 0.016)], [0, -1, 0]);
          }
          seams.push(...[1.383, 1.513, 1.643].map((y) => rect(a + 0.05, y - 0.012, b - 0.05, y)));
        }
      });
      m.scope("jacking pads", () => {
        for (const e of [-1, 1]) {
          const x = e * (PIVOT + 0.02);
          for (const d of [-0.68, 0.7]) {
            surfaceDecal(m, l.sillSeam, at, n, [roundRect(x + d - 0.25, x + d + 0.25, 1.36, 1.7, 0.06, 1)], 0.004);
            surfaceDecal(m, l.sill, at, n, [roundRect(x + d - 0.243, x + d + 0.243, 1.371, 1.693, 0.055, 1)], 0.009);
          }
          surfaceDecal(m, l.sillSeam, at, n, [rect(x - 0.2, SILL + 0.02, x + 0.2, DECK - 0.05)], 0.003);
          boss(m, l.sill, 12, 0.095, x, 1.54, s, W, W + 0.045);
          // the bracket the bogie's beam hangs on
          const q: Ring = [[x - 0.2, SILL], [x + 0.2, SILL], [x + 0.08, 1.02], [x - 0.08, 1.02]];
          sweepZ(m, "beam", q, side(s, 1.27, 1.37));
        }
      });
      for (const x of [-5.55, -3.0, -1.5, -0.28, 0.62, 1.65, 3.2, 5.6]) seams.push(rect(x - 0.008, SILL, x + 0.008, DECK - 0.04));
      m.scope("seams", () => surfaceDecal(m, l.sillSeam, at, n, seams, 0.004));
    });
}

function buffer(m: MeshBuilder, e: number, z: number, rim?: string): void {
  const y = 1.04, x = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = ends(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  x("under", rect(z - 0.17, y - 0.17, z + 0.17, y + 0.17), HEAD, HEAD + 0.035);
  x("bogie", ngon(10, 0.125, 0, z, y), HEAD + 0.035, 8.36);
  x("under", ngon(10, 0.1, 0, z, y), 8.36, BUFFERS - 0.045);
  m.scope("head", () => {
    x(rim ?? "buffer", roundRect(z - 0.31, z + 0.31, y - 0.185, y + 0.185, 0.045, 1), BUFFERS - 0.045, rim ? BUFFERS - 0.004 : BUFFERS);
    if (rim) surfaceDecal(m, "buffer", faceAt(e, BUFFERS - 0.004), [e, 0, 0], [roundRect(z - 0.285, z + 0.285, y - 0.16, y + 0.16, 0.04, 1)], 0.004);
  });
}

function endGear(m: MeshBuilder, e: number, l: Cd771UnderLook): void {
  const n: Vec3 = [e, 0, 0], at = faceAt(e, HEAD), back = faceAt(e, HEAD - 0.03);
  m.scope("end plate", () => {
    const top: Ring = [[-HEAD_W, 0.85], [HEAD_W, 0.85], [HEAD_W, 1.74], [HEAD_W - 0.06, 1.8], [-HEAD_W + 0.06, 1.8], [-HEAD_W, 1.74]];
    surfacePanel(m, l.endPlate, at, n, top, -0.03, 0);
    surfaceDecal(m, "under", back, [-e, 0, 0], [top], 0);
    for (const s of [-1, 1]) {
      const q: Ring = [[s * 1.04, 0.85], [s * 1.2, 0.5], [s * HEAD_W, 0.5], [s * HEAD_W, 0.85]];
      const wing: Ring = s > 0 ? q : [...q].reverse();
      surfacePanel(m, l.wing, at, n, wing, -0.03, 0);
      surfaceDecal(m, "under", back, [-e, 0, 0], [wing], 0);
    }
  });
  m.scope("number plate", () => {
    plate(m, "plateRim", at, n, -0.44, 0.44, 1.5, 1.715, 0.018);
    plate(m, "plate", at, n, -0.425, 0.425, 1.515, 1.7, 0.024);
    numberText(m, "white", at, n, l.number, 0, 1.6075, 0.13, 0.028, e > 0);
  });
  for (const z of [-0.875, 0.875]) m.scope(z * e < 0 ? "left buffer" : "right buffer", () => buffer(m, e, z, l.bufferRim));
  m.scope("coupling", () => {
    const x0 = (a: number) => e * (HEAD + a);
    block(m, "under", ...ends(e, HEAD, HEAD + 0.05), 0.9, 1.2, -0.13, 0.13);
    block(m, "bogie", ...ends(e, HEAD + 0.05, HEAD + 0.3), 0.98, 1.1, -0.045, 0.045);
    block(m, "bogie", ...ends(e, HEAD + 0.3, HEAD + 0.37), 0.98, 1.17, -0.045, 0.045);
    for (const z of [-0.06, 0.06]) m.rod("bogie", [x0(0.2), 1.02, z], [x0(0.13), 0.62, z], 0.022, 6);
    m.rod("bogie", [x0(0.13), 0.62, -0.1], [x0(0.13), 0.62, 0.1], 0.045, 6);
    m.rod("bogie", [x0(0.13), 0.62, 0], [x0(0.1), 0.42, 0], 0.03, 6);
  });
  m.scope("hoses", () => {
    for (const z of [-0.43, 0.43]) {
      const pts: Vec3[] = [[e * HEAD, 0.93, z], [e * (HEAD + 0.13), 0.9, z], [e * (HEAD + 0.16), 0.66, z * 1.03], [e * (HEAD + 0.06), 0.47, z * 1.12]];
      for (let i = 1; i < pts.length; i++) m.rod("hoseBlack", pts[i - 1]!, pts[i]!, 0.026, 5);
      m.rod(z > 0 ? "cockYellow" : "cockRed", pts[3]!, [e * (HEAD + 0.03), 0.41, z * 1.15], 0.036, 6);
    }
  });
  m.scope("guard boards", () => {
    const X = 7.98, K = 11, w = 2.24 / K;
    for (const [i, [y0, y1]] of ([[0.17, 0.335], [0.355, 0.42], [0.455, 0.525]] as const).entries()) {
      block(m, l.boards[0], ...ends(e, X - 0.035, X), y0, y1, -1.12, 1.12);
      const q: Ring[] = [];
      for (let k = 0; k < K; k++) if ((k + i) % 2 === 0) q.push(rect(-1.12 + k * w, y0, -1.12 + (k + 1) * w, y1));
      surfaceDecal(m, l.boards[1], faceAt(e, X), n, q, 0.004);
    }
    for (const z of [-0.74, 0.74]) block(m, "under", ...ends(e, X - 0.14, X - 0.035), 0.2, 0.96, z - 0.08, z + 0.08);
    block(m, "under", ...ends(e, X - 0.5, X - 0.36), 0.5, 0.96, -0.95, 0.95);
  });
  // the step wells: a dark box open to the side, three treads with yellow edges
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right steps" : "left steps", () => {
      block(m, "under", ...ends(e, SILL_X, HEAD - 0.03), 0.5, DECK - 0.04, ...side(s, WELL_Z - 0.04, WELL_Z));
      block(m, "under", ...ends(e, SILL_X - 0.02, SILL_X + 0.012), 0.5, DECK - 0.04, ...side(s, WELL_Z, 1.46));
      for (const y of [0.52, 0.95, 1.37]) {
        const [x0, x1] = ends(e, SILL_X + 0.012, HEAD - 0.03), q = (v: number, o: number) => m.facets("under", [[x0, v, s * WELL_Z], [x1, v, s * WELL_Z], [x1, v, s * 1.46], [x0, v, s * WELL_Z], [x1, v, s * 1.46], [x0, v, s * 1.46]], [0, o, 0]);
        q(y + 0.04, 1);
        q(y, -1);
        block(m, "stepYellow", ...ends(e, SILL_X + 0.012, HEAD - 0.03), y - 0.005, y + 0.045, ...side(s, 1.45, 1.48));
      }
    });
}

/** A Co bogie; the outer axle's coil stands outside its box, the other two on the inner side. */
function bogie(m: MeshBuilder, e: number): void {
  const xc = e * PIVOT, R = 0.525, N = 20, ay = R * Math.cos(Math.PI / N);
  // u runs from the pivot toward the locomotive's end
  const X = (q: Ring): Ring => q.map(([u, y]): [number, number] => [xc + e * u, y]);
  const B = (mat: string, u0: number, u1: number, y0: number, y1: number, z: readonly [number, number]) => block(m, mat, ...span(xc + e * u0, xc + e * u1), y0, y1, z[0], z[1]);
  for (const u of [-2, 0, 2])
    m.scope("wheelset", () => {
      const x = xc + e * u;
      m.sweep("steel", "z", ngon(6, 0.08, 0, x, ay), -0.7, ngon(6, 0.08, 0, x, ay), 0.7, false);
      const out = u === 2 ? 1 : -1;
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(16, R * 0.84, 0, x, ay)], 0.006);
        m.scope("axle box", () => {
          boss(m, "bogie", 12, 0.2, x, ay, s, 0.806, 1.2);
          boss(m, "bogieEdge", 8, 0.12, x, ay, s, 1.2, 1.225);
          // the link under the box and the lever it carries: the coil on one end, the arm's stop on the other
          B("bogieEdge", u - 0.09, u + 0.09, 0.2, 0.42, side(s, 1.03, 1.19));
          const lever: Ring = [[u + out * 0.46, 0.27], [u + out * 0.46, 0.345], [u, 0.36], [u - out * 0.6, 0.36], [u - out * 0.6, 0.3], [u, 0.23]];
          sweepZ(m, "bogie", X(lever), side(s, 0.97, 1.13));
        });
        m.scope("coil", () => {
          const cx = xc + e * (u + out * 0.32), z = s * 1.08;
          coil(m, "spring", cx, z, 0.345, 0.88, 0.125, 4, 6);
          B("bogieEdge", u + out * 0.32 - 0.14, u + out * 0.32 + 0.14, 0.88, 0.92, side(s, 0.95, 1.2));
        });
        m.scope("damper", () => {
          const dx = xc + e * (u - out * 0.27), z = s * 1.17;
          m.rod("bogieEdge", [dx, 0.4, z], [dx, 0.74, z], 0.045, 6);
          m.rod("steel", [dx, 0.74, z], [dx, 0.92, z], 0.025, 4);
        });
      }
    });
  m.scope("frame", () => {
    // the plate frame: a deep beam that drops between the axles and clears each box and coil
    const top: Ring = [[-2.75, 1.12], [-2.45, 1.2], [-1.42, 1.22], [-1.24, 1.22], [-0.75, 1.22], [-0.6, 1.22], [0.3, 1.22], [0.55, 1.22], [1.24, 1.22], [1.42, 1.22], [2.45, 1.2], [2.85, 1.12]];
    const foot: Ring = [[-2.75, 0.95], [-2.45, 0.92], [-1.42, 0.84], [-1.24, 0.44], [-0.75, 0.44], [-0.6, 0.86], [0.3, 0.86], [0.55, 0.42], [1.24, 0.44], [1.42, 0.84], [2.45, 0.92], [2.85, 0.95]];
    for (const s of [-1, 1]) {
      web(m, "bogie", X(top), X(foot), s, 0.98, 1.1);
      // the trailing arms from their round pivots to the boxes
      for (const [a, b] of [[1.18, 1.86], [-1.18, -1.86], [-0.68, -0.12]] as const) {
        const q: Ring = [[a, 0.4], [b, 0.37], [b, 0.7], [a, 0.66]];
        sweepZ(m, "bogieEdge", X(q), side(s, 1.05, 1.13));
      }
      for (const u of [1.22, -1.22, -0.66]) boss(m, "bogieEdge", 8, 0.1, xc + e * u, 0.53, s, 1.1, 1.17);
      // the brake levers at both ends, their rods and cylinders
      for (const o of [-1, 1]) {
        const q: Ring = [[o * 2.7, 1.12], [o * 2.82, 1.12], [o * 2.98, 0.5], [o * 2.92, 0.42], [o * 2.82, 0.46]];
        sweepZ(m, "bogieEdge", X(q), side(s, 1.1, 1.18));
        m.rod("steel", [xc + e * o * 2.3, 1.09, s * 1.2], [xc + e * o * 2.78, 1.09, s * 1.2], 0.03, 5);
        const cyl = ngon(10, 0.135, 0, s * 1.2, 1.09), nose = ngon(10, 0.08, 0, s * 1.2, 1.09);
        const c0 = xc + e * o * 1.98, c1 = xc + e * o * 2.32, c2 = xc + e * o * 2.4;
        m.sweep("bogieEdge", "x", cyl, c0, cyl, c1);
        m.sweep("bogieEdge", "x", cyl, c1, nose, c2);
      }
    }
    // inside: the motors and cross members close the view between the wheels
    B("bogie", -2.75, 2.85, 0.62, 1.12, [-0.62, 0.62]);
    for (const u of [-1.45, -0.55, 1.45]) B("bogie", u - 0.36, u + 0.36, 0.24, 0.62, [-0.58, 0.58]);
    for (const u of [-1, 1]) B("bogie", u - 0.13, u + 0.13, 0.5, 1.15, [-1.02, 1.02]);
    for (const u of [-2.72, 2.8]) B("bogie", u - 0.04, u + 0.04, 0.7, 1.08, [-1.02, 1.02]);
  });
  m.scope("side bearers", () => {
    for (const s of [-1, 1])
      for (const o of [-1, 1]) {
        const x = xc + e * o * 0.75, z = s * 1.17;
        // the rubber stack in its cup over the beam, the bolt and springs under it
        B("bogieEdge", o * 0.75 - 0.17, o * 0.75 + 0.17, 0.98, 1.09, side(s, 1.09, 1.27));
        m.prism("under", ngon(8, 0.13, 0, x, z), 1.09, SILL + 0.01, false);
        m.rod("bogieEdge", [x, 0.42, s * 1.32], [x, 0.68, s * 1.32], 0.045, 6);
        m.rod("spring", [x, 0.53, s * 1.32], [x, 0.66, s * 1.32], 0.1, 8);
        // the damper in its square cage
        const u = o * 1.18;
        m.prism("spring", ngon(6, 0.085, 0, xc + e * u, z), 0.93, SILL + 0.01, false);
        for (const y of [0.94, 1.2]) B("bogieEdge", u - 0.135, u + 0.135, y, y + 0.03, side(s, 1.06, 1.29));
        for (const d of [-0.12, 0.12]) m.rod("bogieEdge", [xc + e * (u + d), 0.95, s * 1.27], [xc + e * (u + d), 1.22, s * 1.27], 0.014, 3, false);
      }
  });
  m.scope("beam", () => {
    // the rhombic beam outside everything
    const q: Ring = [[-1.24, 0.77], [-0.86, 0.68], [0.86, 0.68], [1.24, 0.77], [1.24, 0.83], [0.14, 1.05], [-0.14, 1.05], [-1.24, 0.83]];
    for (const s of [-1, 1]) {
      sweepZ(m, "beam", X(q), side(s, 1.28, 1.36));
      block(m, "beam", xc - 0.86, xc + 0.86, 0.665, 0.69, ...side(s, 1.24, 1.42));
      B("bogie", -0.5, 0.5, 0.72, 0.95, side(s, 1.09, 1.28));
    }
  });
}

function tank(m: MeshBuilder): void {
  m.scope("fuel tank", () => {
    const q: Ring = [[-1.45, 0.66], [-0.95, 0.3], [0.95, 0.3], [1.45, 0.66], [1.45, 1.3], [-1.45, 1.3]];
    m.sweep("tank", "x", q, -1.07, q, 1.07);
  });
  m.scope("tank fittings", () => {
    for (const s of [-1, 1]) {
      for (const x of [-0.55, 0.5]) boss(m, "bogieEdge", 8, 0.055, x, 0.78, s, 1.45, 1.475);
      surfaceDecal(m, "under", wallAt(s, 1.45), [0, 0, s], [rect(-1.0, 1.24, 1.0, 1.25)], 0.004);
    }
    // pipes and the frame's floor close the view between the bogies
    block(m, "under", -1.45, 1.45, 0.85, 1.305, -1.0, 1.0);
  });
}

function railings(m: MeshBuilder, l: Cd771UnderLook): void {
  const T = 2.73, M = 2.28, Z = 1.505, r = 0.021;
  const run = (pts: Vec3[], rr = r, k = 5, caps = k > 4) => { for (let i = 1; i < pts.length; i++) m.rod(l.rail, pts[i - 1]!, pts[i]!, rr, k, caps); };
  for (const e of [-1, 1])
    m.scope(e > 0 ? "short hood end" : "long hood end", () => {
      const x = e * 7.95, o = e * 8.045;
      for (const s of [-1, 1]) {
        run([[o, 0.72, s * 1.44], [o, 2.12, s * 1.44], [x, T - 0.05, s * 1.16], [x, T, s * 1.07]]);
        if (l.gangway) {
          run([[x, T, s * 1.07], [x, T, s * 0.52], [x, T - 0.07, s * 0.45], [x, DECK, s * 0.45]]);
          run([[x, DECK, s * 0.8], [x, T, s * 0.8]], 0.018, 4, true);
          run([[x, DECK, s * 1.1], [x, T - 0.02, s * 1.1]], 0.018, 4, true);
        }
      }
      if (l.gangway) {
        m.scope("fall plate", () => {
          const q: Ring = [[-0.38, DECK + 0.02], [0.38, DECK + 0.02], [0.38, 2.36], [0.25, 2.52], [-0.25, 2.52], [-0.38, 2.36]];
          m.slab("fallPlate", q.map(([z, y]): Vec3 => [e * (7.99 - (y - DECK) * 0.05), y, z]), [-e * 0.025, 0, 0]);
        });
        return;
      }
      run([[x, T, -1.07], [x, T, 1.07]]);
      if (l.middleRail) run([[x, M, -1.08], [x, M, 1.08]], 0.016, 4);
      for (const z of [-1.08, -0.48, 0.48, 1.08]) run([[x, DECK, z], [x, T, z]], 0.018, 4, true);
    });
  for (const s of [-1, 1]) {
    const loop = (name: string, a: number, b: number, posts: readonly number[]) => m.scope(`${name} ${s > 0 ? "right" : "left"}`, () => {
      // from the pole beside the steps (a) to the bend down before the cab (b)
      const o = Math.sign(b - a), z = s * Z;
      run([[a, 0.62, z], [a, T - 0.08, z], [a + o * 0.08, T, z], [b - o * 0.08, T, z], [b, T - 0.08, z], [b, DECK, z]]);
      if (l.middleRail) run([[a, M, z], [b, M, z]], 0.016, 4);
      for (const x of posts) run([[x, DECK, z], [x, T, z]], 0.018, 4);
    });
    loop("long hood", -7.48, 3.4, [-7.13, -6.1, -5.05, -4.0, -2.95, -1.9, -0.85, 0.2, 1.25, 2.33]);
    loop("short hood", 7.48, 5.62, [7.1, 6.4]);
  }
}

export function cd771Under(m: MeshBuilder, l: Cd771UnderLook): void {
  m.scope("frame", () => {
    sills(m, l);
    for (const e of [-1, 1]) m.scope(e > 0 ? "short hood end" : "long hood end", () => endGear(m, e, l));
  });
  m.scope("bogies", () => { for (const e of [-1, 1]) m.scope(e > 0 ? "short hood bogie" : "long hood bogie", () => m.bogie(() => bogie(m, e))); });
  m.scope("underframe", () => tank(m));
  m.scope("walkways", () => railings(m, l));
}
