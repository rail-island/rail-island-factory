// Below the DB class 120's body (deBr120.ts): the buffer beam in the face's open cut-out with its treads, the oblong
// buffers, coupling and hoses, a separate curved rail guard before each rail, the corner steps; the cases between the
// bogies and the grey brackets for the jacks; the two bogies as photographed: three tall coil springs side by side over each
// bogie's middle, a lying damper from them to a hanging plate, round axle bearings with their cables.
// The damper stands on the same hand of somebody facing either side, so a bogie is the same turned half round.
// Positions measured through solved cameras (assets/db-120/SOURCES.md).
// Metres, +X forward, +Y up, +Z right. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { FOOT, pipe } from "./deBr120Skin.ts";

/** The buffers' heads, the bogies' pivots, half their wheelbase, the wheels' radius. */
export const BUFFERS = 9.6, PIVOT = 5.1, HALF_BASE = 1.4, WHEEL_R = 0.625;
/** The buffers' middle height and distance from the centre line, the beam's front. */
export const BUFFER = { y: 1.05, z: 0.876, half: [0.229, 0.165], beam: 8.98 } as const;
/** The spring group of a bogie: the coils' places along it, their distance out, heights and radius. */
export const SPRINGS = { x: [-0.31, 0, 0.31], z: 1.27, y: [0.5, 0.975], r: 0.132 } as const;

/** A round or other boss standing out from side s, without the face that lies on what carries it. */
function stud(m: MeshBuilder, mat: string, q: Ring, s: number, a: number, b: number): void {
  const [z0, z1] = side(s, a, b);
  m.sweep(mat, "z", q, z0, q, z1, false);
  surfaceDecal(m, mat, (x, y) => [x, y, s * b], [0, 0, s], [q], 0);
}

// --- the ends ---------------------------------------------------------------------------------

export function br120End(m: MeshBuilder): void {
  const bx = (mat: string, q: Ring, a: number, b: number): void => m.sweep(mat, "x", q, a, q, b), B = BUFFER.beam;
  m.scope("beam", () => {
    bx("beam", rect(-1.05, 0.84, 1.05, 1.262), 8.5, B);
    for (const s of [-1, 1]) {
      const [a, b] = side(s, 0.28, 1.03);
      block(m, "tread", 8.9, 9.2, 1.262, 1.285, a, b);
      for (const z of [0.34, 0.97]) m.slab("beam", [[B - 0.01, 1.262, s * z], [9.18, 1.262, s * z], [B - 0.01, 1.2, s * z]], [0, 0, 0.02]);
      // the white data plate, the bolts
      const [c, d] = side(s, 0.34, 0.44), y = 1.165;
      m.facets("smallText", [[B + 0.004, y, c], [B + 0.004, y, d], [B + 0.004, y + 0.045, d], [B + 0.004, y, c], [B + 0.004, y + 0.045, d], [B + 0.004, y + 0.045, c]], [1, 0, 0]);
      for (const y0 of [0.9, 1.1]) surfaceDecal(m, "bolt", (u, v, d) => [B + d, v, u], [1, 0, 0], [rect(s * 0.55 - 0.018, y0 - 0.018, s * 0.55 + 0.018, y0 + 0.018)], 0.005);
    }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER.z, y = BUFFER.y, [a, b] = BUFFER.half;
        bx("buffer", roundRect(z - 0.17, z + 0.17, y - 0.16, y + 0.16, 0.03, 1), B - 0.005, B + 0.03);
        const collar = ngon(10, 0.13, 0, z, y), rod = ngon(8, 0.1, 0, z, y);
        bx("buffer", collar, B + 0.025, 9.3);
        m.sweep("bufferRod", "x", rod, 9.295, rod, 9.53, false);
        // the oblong head, a little domed
        const head = (g: number): Ring => roundRect(z - a + g, z + a - g, y - b + g, y + b - g, 0.05, 2);
        bx("bufferHead", head(0), 9.525, 9.58);
        m.sweep("bufferHead", "x", head(0), 9.579, head(0.06), BUFFERS);
      });
  });
  m.scope("coupling", () => {
    bx("buffer", rect(-0.25, 0.878, 0.25, 1.215), B - 0.005, B + 0.03);
    bx("hollow", roundRect(-0.14, 0.14, 0.95, 1.16, 0.05, 2), B + 0.02, B + 0.034);
    for (const z of [-0.21, -0.07, 0.07, 0.21]) for (const y of [0.91, 1.185]) surfaceDecal(m, "bolt", (u, v, d) => [B + 0.03 + d, v, u], [1, 0, 0], [rect(z - 0.018, y - 0.018, z + 0.018, y + 0.018)], 0.005);
    // the hook, the links and the screw hanging from it
    bx("coupler", rect(-0.035, 1.0, 0.035, 1.1), B, 9.24);
    sweepZ(m, "coupler", [[9.18, 0.98], [9.29, 1.0], [9.33, 1.08], [9.27, 1.15], [9.24, 1.1], [9.18, 1.1]], [-0.035, 0.035]);
    for (const z of [-0.06, 0.06]) m.rod("coupler", [9.25, 1.07, z], [9.23, 0.74, z], 0.018, 5);
    bx("coupler", rect(-0.13, 0.7, 0.13, 0.76), 9.19, 9.27);
    pipe(m, "coupler", [[9.22, 0.72, 0.07], [9.2, 0.53, 0.07], [9.2, 0.47, 0.03], [9.2, 0.47, -0.03], [9.2, 0.53, -0.07], [9.22, 0.72, -0.07]], 0.018);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1])
      for (const z of [0.46, 0.63]) {
        const k = (d: number): number => s * (z + d);
        block(m, "hoseCock", B - 0.01, 9.07, 0.845, 0.875, s * z - 0.03, s * z + 0.03);
        m.rod("cock", [9.05, 0.86, k(-0.05)], [9.07, 0.98, k(-0.05)], 0.012, 4);
        pipe(m, "hose", [[9.05, 0.865, k(0)], [9.12, 0.82, k(0)], [9.17, 0.64, k(0.01)], [9.11, 0.43, k(-0.01)], [8.97, 0.39, k(-0.07)]], 0.029, 4);
      }
  });
  m.scope("stirrups", () => {
    for (const s of [-1, 1]) {
      const [a, b] = side(s, 1.02, 1.185);
      block(m, "beam", 8.9, 9.08, 0.76, 0.865, a, b);
      for (const z of [a + 0.015, b - 0.015]) m.rod("beam", [9.06, 0.78, z], [9.09, 0.5, z], 0.013, 4);
      m.rod("cock", [9.09, 0.5, a], [9.09, 0.5, b], 0.016, 5);
    }
  });
  m.scope("corner steps", () => {
    for (const s of [-1, 1]) {
      const P = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
      // an upper tread, a wide plate leaning outward, the lower tread
      block(m, "stepEdge", 8.68, 8.9, 0.92, 0.938, ...side(s, 0.99, 1.26));
      m.slab("step", [P(8.74, 0.925, 1.12), P(8.74, 0.925, 1.25), P(8.79, 0.545, 1.33), P(8.79, 0.545, 1.2)], [0.022, 0, 0]);
      for (const x of [8.7, 8.86]) m.slab("step", [P(x, 0.985, 1.22), P(x, 0.985, 1.25), P(x, 0.53, 1.335), P(x, 0.53, 1.305)], [0.014, 0, 0]);
      block(m, "stepEdge", 8.68, 8.91, 0.522, 0.542, ...side(s, 1.13, 1.345));
    }
  });
  m.scope("rail guards", () => {
    // each a blade curled forward at its foot, its outer end further back; the bars between them stand lower and behind
    const rows: ReadonlyArray<readonly [number, number, number, number]> = [[8.76, 0.6, 0.46, 1.06], [8.73, 0.45, 0.46, 1.08], [8.77, 0.31, 0.47, 1.11], [8.88, 0.2, 0.5, 1.15]];
    for (const s of [-1, 1]) {
      const P = (i: number, outer: boolean): Vec3 => { const r = rows[i]!; return [r[0] - (outer ? 0.22 : 0), r[1], s * (outer ? r[3] : r[2])]; };
      for (let i = 0; i + 1 < rows.length; i++) m.slab("guard", [P(i, false), P(i, true), P(i + 1, true), P(i + 1, false)], [-0.018, 0, 0]);
      for (const z of [0.56, 0.9]) m.slab("beam", [[8.62 - (z - 0.5) * 0.35, 0.86, s * z], [8.74 - (z - 0.5) * 0.35, 0.86, s * z], [8.72 - (z - 0.5) * 0.35, 0.46, s * z], [8.64 - (z - 0.5) * 0.35, 0.46, s * z]], [0, 0, 0.03]);
    }
    block(m, "beam", 8.6, 8.68, 0.4, 0.46, -0.52, 0.52);
    block(m, "beam", 8.66, 8.74, 0.235, 0.275, -0.53, 0.53);
    // the dark boxes that hang between the end and the bogie
    block(m, "underframe", 7.66, 8.52, 0.6, FOOT - 0.004, -1.0, 1.0);
    block(m, "underframe", 7.8, 8.44, 0.3, 0.61, -0.46, 0.46);
    for (const z of [-0.2, 0.2]) block(m, "beam", 8.62, 8.7, 0.27, 0.41, z - 0.025, z + 0.025);
  });
}

// --- between the bogies --------------------------------------------------------------------------

export function br120Middle(m: MeshBuilder): void {
  const top = FOOT - 0.002;
  m.scope("transformer", () => {
    block(m, "tank", -0.64, 0.64, 0.38, top, -1.27, 1.27);
    for (const s of [-1, 1]) {
      const at = (x: number, y: number, d: number): Vec3 => [x, y, s * (1.27 + d)];
      surfaceDecal(m, "tankSeam", at, [0, 0, s], [rect(-0.62, 0.42, 0.62, 0.435), rect(-0.22, 0.435, -0.208, 0.97), rect(0.2, 0.435, 0.212, 0.97)], 0.004);
      // the oil pipe down the tank's end and along the sole
      pipe(m, "pipe", [[0.76, top, s * 1.2], [0.76, 0.5, s * 1.2], [0.7, 0.42, s * 1.2], [0.5, 0.42, s * 1.3]], 0.035, 6);
      pipe(m, "pipe", [[0.2, 0.8, s * 1.27], [0.1, 0.8, s * 1.34], [-0.5, 0.86, s * 1.34], [-0.85, top, s * 1.25]], 0.04, 6);
      sweepZ(m, "pipe", ngon(8, 0.06, 0, 0.18, 0.8), side(s, 1.26, 1.36));
      block(m, "box", 0.36, 0.5, 0.72, 0.87, ...side(s, 1.25, 1.34));
    }
  });
  m.scope("cases", () => {
    block(m, "underframe", -2.5, 2.4, 0.56, top - 0.01, -1.0, 1.0);
    for (const s of [-1, 1]) {
      const z = side(s, 0.9, 1.33), at = (x: number, y: number, d: number): Vec3 => [x, y, s * (1.33 + d)];
      // the oil cooler's thick fins on the right, a louvred case on the left; louvred ones behind on both sides
      if (s > 0) {
        block(m, "underframe", 1.42, 2.3, 0.49, top - 0.005, 0.9, 1.22);
        for (let i = 0; i < 6; i++) { const y = 0.52 + i * 0.078; block(m, "fin", 1.4, 2.28, y, y + 0.042, 1.2, 1.36); }
      }
      for (const [a, b] of (s > 0 ? [[-2.44, -1.62]] : [[1.36, 2.2], [-2.44, -1.62]]) as Array<[number, number]>) {
        block(m, "box", a, b, 0.53, top, ...z);
        surfaceDecal(m, "tankSeam", at, [0, 0, s], [rect(a + 0.06, 0.58, b - 0.06, 0.585), rect(a + 0.06, 0.93, b - 0.06, 0.935)], 0.004);
        for (const y of [0.87, 0.64]) sweepZ(m, "fin", rect(a + 0.05, y, b - 0.05, y + 0.035), side(s, 1.325, 1.36));
      }
      for (const x of [1.0, -1.1]) {
        block(m, "box", x - 0.08, x + 0.08, 0.72, 0.93, ...side(s, 0.98, 1.3));
        block(m, "box", x - 0.16, x - 0.06, 0.52, 0.72, ...side(s, 0.98, 1.22));
        m.rod("pipe", [x + 0.16, top, s * 1.18], [x + 0.16, 0.56, s * 1.18], 0.025, 5);
      }
    }
  });
  m.scope("jack brackets", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const q = (pts: ReadonlyArray<readonly [number, number]>): Ring => { const r = pts.map(([x, y]): [number, number] => [e * x, y]); return e > 0 ? r : r.reverse() as Ring; };
      const plate = (pts: ReadonlyArray<readonly [number, number]>): void => sweepZ(m, "bracket", q(pts), side(s, 1.34, 1.37));
      plate([[2.47, 0.585], [2.66, 0.585], [2.97, FOOT + 0.01], [2.25, FOOT + 0.01]]);
      plate([[7.49, 0.56], [7.63, 0.56], [8.13, 0.87], [8.13, FOOT + 0.01], [7.49, FOOT + 0.01]]);
      // the webs behind them and the bracket's turned light edge
      block(m, "bracket", Math.min(e * 2.5, e * 2.62), Math.max(e * 2.5, e * 2.62), 0.6, top, ...side(s, 0.9, 1.35));
      block(m, "bracket", Math.min(e * 7.5, e * 7.6), Math.max(e * 7.5, e * 7.6), 0.57, top, ...side(s, 0.95, 1.35));
      for (const [a, b] of [[[2.25, 0.985], [2.47, 0.585]], [[2.97, 0.985], [2.66, 0.585]]] as Array<[[number, number], [number, number]]>) {
        const z = s * 1.374, i = a[0] < b[0] ? 0.022 : -0.022;
        m.facets("bracketEdge", [[e * a[0], a[1], z], [e * (a[0] + i), a[1], z], [e * (b[0] + i), b[1], z], [e * a[0], a[1], z], [e * (b[0] + i), b[1], z], [e * b[0], b[1], z]], [0, 0, s]);
      }
    }
  });
  m.scope("ladders", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const v = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      for (const x of [6.68, 7.25]) block(m, "step", ...v(x - 0.016, x + 0.016), 0.51, FOOT + 0.004, ...side(s, 1.375, 1.445));
      for (const y of [0.515, 0.86]) block(m, "stepEdge", ...v(6.7, 7.23), y, y + 0.022, ...side(s, 1.37, 1.455));
    }
  });
}

// --- the bogies --------------------------------------------------------------------------------------

/** An upright coil spring: every turn a leaning ridge round a dark core; its far half is left out, where the frame hides it. */
function coil(m: MeshBuilder, x: number, z: number, s: number, y0: number, y1: number, r: number, turns: number): void {
  const h = (y1 - y0) / turns, N = 4, g = r * 0.76, core: Array<readonly [number, number]> = [[-g, 0], [-g / 2, g * 0.9], [g / 2, g * 0.9], [g, 0]];
  const wall = (u: number, w: number, u1: number, w1: number, n: Vec3): void => {
    const top = y1 + 0.02;
    m.facets("hollow", [[x + u, y0, z + s * w], [x + u1, y0, z + s * w1], [x + u1, top, z + s * w1], [x + u, y0, z + s * w], [x + u1, top, z + s * w1], [x + u, top, z + s * w]], n);
  };
  for (let i = 0; i < 3; i++) { const a = core[i]!, b = core[i + 1]!; wall(a[0], a[1], b[0], b[1], [(a[0] + b[0]) / g, 0, s * 0.5]); }
  // the plate behind closes the half turns, seen from either side
  for (const k of [1, -1]) wall(-r, k * 0.0005, r, k * 0.0005, [0, 0, k * s]);
  // point j of a half ring of radius q, lowered along x by the turn's pitch
  const P = (j: number, q: number, y: number): Vec3 => { const a = (j / N) * Math.PI; return [x + q * Math.cos(a), y - h * 0.16 * Math.cos(a) * s, z + s * q * Math.sin(a)]; };
  for (let i = 0; i < turns; i++) {
    const a = y0 + (i + 0.5) * h, lo = a - h * 0.36, hi = a + h * 0.36;
    for (let j = 0; j < N; j++) {
      const k = ((j + 0.5) / N) * Math.PI, nx = Math.cos(k), nz = s * Math.sin(k);
      m.facets("spring", [P(j, g, lo), P(j + 1, g, lo), P(j + 1, r, a), P(j, g, lo), P(j + 1, r, a), P(j, r, a)], [nx, -0.5, nz]);
      m.facets("spring", [P(j, r, a), P(j + 1, r, a), P(j + 1, g, hi), P(j, r, a), P(j + 1, g, hi), P(j, g, hi)], [nx, 0.5, nz]);
    }
  }
}

export function br120Bogie(m: MeshBuilder, xc: number): void {
  const F = 18, ay = WHEEL_R * Math.cos(Math.PI / F), B = HALF_BASE;
  const P = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]): [number, number] => [xc + u, y]);
  for (const dx of [-B, B])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(6, 0.1, 0, x, ay), out = Math.sign(dx);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(F, WHEEL_R, 0, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(14, WHEEL_R * 0.87, 0, x, ay)], 0.004);
        m.scope("bearing", () => {
          sweepZ(m, "bogie", P([[dx - 0.2, 0.44], [dx + 0.2, 0.44], [dx + 0.27, 0.6], [dx + 0.2, 0.82], [dx - 0.2, 0.82], [dx - 0.27, 0.6]]), side(s, 0.83, 1.13));
          stud(m, "bogieLight", ngon(10, 0.175, 0, x, ay), s, 1.13, 1.19);
          stud(m, "bogieLight", ngon(6, 0.1, 0, x, ay), s, 1.19, 1.27);
          // the earthing cable hanging in a loop toward the middle
          pipe(m, "cable", [[x - out * 0.03, ay - 0.05, s * 1.24], [x - out * 0.19, ay - 0.27, s * 1.25], [x - out * 0.36, ay - 0.16, s * 1.2], [x - out * 0.4, 0.84, s * 1.15]], 0.016, 4);
        });
        m.scope("brake", () => {
          for (const k of [-1, 1]) m.slab("bogieLight", [[x + k * 0.645, ay - 0.16, s * 0.68], [x + k * 0.645, ay - 0.16, s * 0.79], [x + k * 0.635, ay + 0.14, s * 0.79], [x + k * 0.635, ay + 0.14, s * 0.68]], [k * 0.07, 0, 0]);
          m.rod("bogie", [x + out * 0.7, ay + 0.1, s * 0.74], [x + out * 0.68, 0.86, s * 0.9], 0.03, 5);
          // the sand pipe down to the rail
          pipe(m, "underframe", [[x + out * 0.72, 0.8, s * 1.0], [x + out * 0.74, 0.36, s * 0.9], [x + out * 0.66, 0.16, s * 0.74]], 0.018, 4);
        });
      }
      // the drive and its motor beside the axle
      sweepZ(m, "underframe", ngon(7, 0.36, 0, x - out * 0.15, ay + 0.02), [-0.62, 0.62]);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side member over the bearings, drawn down between the wheels to the springs' seat
      sweepZ(m, "bogie", P([[-2.3, 0.84], [2.3, 0.84], [2.3, 0.965], [-2.3, 0.965]]), side(s, 0.86, 1.14));
      sweepZ(m, "bogie", P([[-0.7, 0.5], [-0.5, 0.36], [0.5, 0.36], [0.7, 0.5], [0.78, 0.84], [-0.78, 0.84]]), side(s, 0.86, 1.12));
      for (const e of [-1, 1]) {
        // the small bearing spring outside the wheel, its seat and the rail guard under the frame's end
        coil(m, xc + e * 2.18, s * 1.05, s, 0.46, 0.84, 0.095, 3);
        sweepZ(m, "bogie", P([[e * 2.18 - 0.12, 0.4], [e * 2.18 + 0.12, 0.4], [e * 2.18 + 0.12, 0.46], [e * 2.18 - 0.12, 0.46]]), side(s, 0.84, 1.16));
        sweepZ(m, "bogie", P(e > 0 ? [[1.62, 0.42], [2.1, 0.4], [2.1, 0.46], [1.62, 0.54]] : [[-2.1, 0.4], [-1.62, 0.42], [-1.62, 0.54], [-2.1, 0.46]]), side(s, 0.88, 1.08));
        // the brake's triangle hanging between the wheel and the springs
        sweepZ(m, "bogieLight", P([[e * 0.66 - 0.05, 0.14], [e * 0.66 + 0.05, 0.14], [e * 0.62 + 0.13, 0.4], [e * 0.62 - 0.13, 0.4]]), side(s, 0.82, 0.88));
      }
      m.scope("springs", () => {
        const [y0, y1] = SPRINGS.y;
        sweepZ(m, "bogieLight", P([[-0.5, 0.41], [0.5, 0.41], [0.54, 0.46], [0.54, y0], [-0.54, y0], [-0.54, 0.46]]), side(s, 1.1, 1.42));
        for (const u of SPRINGS.x) coil(m, xc + u, s * SPRINGS.z, s, y0, y1, SPRINGS.r, 6);
        // the leaning guard at the group's other end
        m.slab("bogieLight", [[xc - s * 0.58, 0.5, s * 1.16], [xc - s * 0.52, 0.5, s * 1.16], [xc - s * 0.6, 0.965, s * 1.16], [xc - s * 0.68, 0.965, s * 1.16]], [0, 0, s * 0.18]);
      });
      m.scope("damper", () => {
        const y = 0.79, z = s * 1.3, k = s;
        m.rod("bogie", [xc + k * 0.49, y, z], [xc + k * 0.58, y, z], 0.07, 8);
        m.rod("damper", [xc + k * 0.56, y, z], [xc + k * 0.96, y, z], 0.055, 8);
        m.rod("bogie", [xc + k * 0.95, y, z], [xc + k * 1.1, y, z], 0.032, 6);
        // the plates it is tied to, hanging from the body's edge
        for (const [a, b, foot] of [[1.06, 1.18, 0.7], [-1.04, -0.86, 0.68]] as Array<[number, number, number]>) {
          const [p, q] = k > 0 ? [a, b] : [-b, -a];
          sweepZ(m, "bogieLight", P([[p + 0.02, foot], [q - 0.02, foot], [q, 0.972], [p, 0.972]]), side(s, 1.27, 1.33));
        }
      });
    }
    for (const u of [-2.24, 2.24]) block(m, "bogie", xc + u - 0.05, xc + u + 0.05, 0.82, 0.96, -0.87, 0.87);
    block(m, "bogie", xc - 0.5, xc + 0.5, 0.4, 0.96, -0.87, 0.87);
  });
}
