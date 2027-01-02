// What the SNCF CC 7100 (frCc7100.ts) stands on and carries on its roof, measured with the same cameras as the body
// (frCc7100Body.ts). Metres over the rail and from the middle; both bogies are mirrored about the middle:
//
// - three axles a bogie, unevenly set at 7.06, 4.81 and 2.25, on 1,250 mm wheels, in a deep outside frame (up to 1.18)
//   whose arches hold the round cast axle boxes, 1.39 out. From the front of a bogie: the rail guard, the bevelled sand
//   box (7.85 - 8.33), a coil on its rubber stack (7.75) under the bolted beam, the leaf spring under the axle box
//   (0.40 at its ends, 0.21 in the middle), the open step box under the cab's door (6.03 - 6.47), the tall body springs
//   on their posts (5.88 and 3.44), the crank discs and rods of the brake, its cylinder (3.5 - 3.95), the last coil;
// - the equipment box between the bogies (-0.74 to 0.90), 0.42 up; the door's U-shaped step;
// - the headstock: a beam between two corner boxes standing out of the cheeks, each with a flap down to 0.79; no apron under
//   it; fat buffer stocks 0.97 out with heads straight inside and round outside, the cable socket and its loop;
// - the roof: diamond pantographs at 4.67, their knees 1.74 either way, the 1,500 V line on its discs along the right edge.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { coil } from "./cd163.ts";
import { boss } from "./cd130Body.ts";
import { sweepZ } from "./czElectricKit.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";
import { BEAM_X, LID, W, Y0, nub } from "./frCc7100Body.ts";

type Pt = readonly [number, number];

export const AXLES: readonly number[] = [7.06, 4.81, 2.25];
export const WHEEL_R = 0.625;
/** Half the length over the buffers (18.92 m). */
export const HALF = 9.46;

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** One bogie, the one at end e, every x given as the distance from the locomotive's middle. `plain` (the NS 1300's, whose skirt covers it) leaves out the sand boxes, the step box, the tall coils with their posts, the crank discs behind the sole bar and the rail guards. */
export function cc7100Bogie(m: MeshBuilder, e: number, plain = false): void {
  // eighteen sides from 0 degrees on: the wheel stands on a flat
  const r = WHEEL_R, N = 18, ay = r * Math.cos(Math.PI / N);
  const X = (x: number): number => e * x;
  const box = (mat: string, x0: number, x1: number, y0: number, y1: number, z: [number, number]): void => block(m, mat, ...pair(e, x0, x1), y0, y1, ...z);
  const lug = (mat: string, x0: number, x1: number, y0: number, y1: number, s: number, z0: number, z1: number): void => nub(m, mat, ...pair(e, x0, x1), y0, y1, s, z0, z1);
  const poly = (mat: string, q: ReadonlyArray<Pt>, z: [number, number]): void => sweepZ(m, mat, q.map((p): [number, number] => [e * p[0], p[1]]), z);
  const bar = (mat: string, a: Vec3, b: Vec3, rr: number, n: number, ends = true): void => m.rod(mat, [e * a[0], a[1], a[2]], [e * b[0], b[1], b[2]], rr, n, ends);
  for (const ax of AXLES)
    m.scope("wheelset", () => {
      const x = X(ax), axle = ngon(6, 0.09, 0, x, ay);
      m.sweep("wheel", "z", axle, -0.68, axle, 0.68, false);
      for (const s of [-1, 1]) {
        const w = ngon(N, r, 0, x, ay), zz = side(s, 0.665, 0.8);
        m.sweep("steel", "z", w, zz[0], w, zz[1]);
        boss(m, "wheel", "z", ngon(10, 0.53, 0, x, ay), s * 0.79, s * 0.81);
      }
    });
  m.scope("axle boxes", () => {
    for (const ax of AXLES) for (const s of [-1, 1]) {
      const x = X(ax), g = (q: number): Ring => ngon(10, q, Math.PI / 10, x, ay);
      m.sweep("boxCover", "z", g(0.27), s * 0.82, g(0.24), s * 1.3, false);
      disc(m, "boxCover", s, g(0.24), 1.3);
      boss(m, "boxCover", "z", ngon(8, 0.14, 0, x, ay), s * 1.3, s * 1.37);
      // the lugs of the cover's bolts, the earthing lead's box on top
      for (const a of [0.45, 2.69, 3.75, 5.67]) {
        const cx = x + 0.25 * Math.cos(a), cy = ay + 0.25 * Math.sin(a);
        nub(m, "boxCover", cx - 0.035, cx + 0.035, cy - 0.035, cy + 0.035, s, 1.2, 1.325);
      }
      nub(m, "boxCover", x - 0.07, x + 0.07, ay + 0.22, ay + 0.31, s, 1.08, 1.27);
      // its arms in the frame
      lug("bogie", ax - 0.46, ax + 0.46, 0.55, 0.7, s, 1.0, 1.19);
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.96, 1.07);
      // the deep plate over the axles and the webs hanging between them, cut up over every box
      poly("bogie", [[1.43, 0.94], [7.86, 0.94], [7.86, 1.12], [7.6, 1.165], [1.43, 1.16]], z);
      for (const w of [[6.72, 6.38, 5.5, 5.16], [4.46, 4.1, 2.95, 2.61]] as const) poly("bogie", [[w[3], 0.94], [w[0], 0.94], [w[0], 0.8], [w[1], 0.34], [w[2], 0.34], [w[3], 0.8]], z);
      poly("bogie", [[1.43, 0.5], [1.75, 0.5], [1.9, 0.94], [1.43, 0.94]], z);
      poly("bogie", [[7.4, 0.94], [7.55, 0.5], [7.86, 0.5], [7.86, 0.94]], z);
    }
    // the low beam under the middle box
    for (const s of [-1, 1]) box("bogie", 4.2, 5.55, 0.27, 0.34, side(s, 0.99, 1.22));
    for (const x of [7.8, 1.5]) box("bogie", x - 0.06, x + 0.06, 0.55, 0.95, [-1.0, 1.0]);
    // the traction motors on the axles
    for (const x of [6.35, 4.1, 2.95]) box("underframe", x - 0.33, x + 0.33, 0.28, 0.9, [-0.63, 0.63]);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right gear" : "left gear", () => {
    if (!plain) m.scope("sand box", () => {
      // flat in the middle, its upper and lower edges bevelled, a hinged lid on top
      const q = (k: number): Ring => ([[0.95, 0.46 + k], [1.2, 0.42 + k], [1.4 - k, 0.58], [1.4 - k, 0.74], [1.28 - k, 0.865], [0.95, 0.865]] as const).map((p): [number, number] => [s * p[0], p[1]]);
      m.sweep("sandBox", "x", q(0), X(7.85), q(0.05), X(8.33));
      box("sandBox", 7.98, 8.2, 0.84, 0.895, side(s, 1.05, 1.3));
    });
    m.scope("springs", () => {
      // the leading coil on its rubber stack, the beam over it with its studs
      coil(m, "spring", X(7.75), s * 1.25, 0.42, 0.78, 0.11, 3, 5);
      m.prism("leafDark", ngon(8, 0.115, 0, X(7.75), s * 1.25), 0.3, 0.426);
      lug("bogie", 7.28, 7.88, 0.78, 0.88, s, 1.05, 1.36);
      for (const x of [7.84, 7.66, 7.48, 7.3]) bar("bogie", [x, 0.87, s * 1.24], [x, 1.0, s * 1.22], 0.02, 3);
      // the leaf springs under the boxes: the buckle lowest, the leaves shorter downwards
      for (const c of [[7.06, 0.72, 0.66], [2.25, 0.62, 0.66]] as const) {
        for (let i = 0; i < 4; i++) {
          const h = 1 - i * 0.21, y = 0.356 - i * 0.038;
          const a = X(c[0] - c[2] * h), b = X(c[0]), d = X(c[0] + c[1] * h), y0 = y + 0.03 * h, y1 = y0 + 0.034, mat = i % 2 ? "leafDark" : "leaf";
          const z1 = s * (1.27 - (i % 2) * 0.015), z0 = s * 1.08;
          // its edge, its underside and its ends; only the top leaf's back is open to view
          m.facets(mat, [[a, y0, z1], [b, y - 0.02, z1], [b, y1, z1], [a, y0, z1], [b, y1, z1], [a, y1, z1], [b, y - 0.02, z1], [d, y0, z1], [d, y1, z1], [b, y - 0.02, z1], [d, y1, z1], [b, y1, z1]], [0, 0, s]);
          m.facets(mat, [[a, y0, z0], [b, y - 0.02, z0], [b, y - 0.02, z1], [a, y0, z0], [b, y - 0.02, z1], [a, y0, z1], [b, y - 0.02, z0], [d, y0, z0], [d, y0, z1], [b, y - 0.02, z0], [d, y0, z1], [b, y - 0.02, z1]], [0, -1, 0]);
          for (const q of [[a, Math.sign(a - b)], [d, Math.sign(d - b)]] as const) m.facets(mat, [[q[0], y0, z0], [q[0], y0, z1], [q[0], y1, z1], [q[0], y0, z0], [q[0], y1, z1], [q[0], y1, z0]], [q[1], 0, 0]);
          if (i === 0) m.facets(mat, [[a, y1, z0], [d, y1, z0], [d, y1, z1], [a, y1, z0], [d, y1, z1], [a, y1, z1]], [0, 1, 0]);
        }
      }
      // the body's tall coils on their posts
      for (const c of [[5.87, 0.86], [3.44, 0.72]] as const) {
        if (plain) continue;
        coil(m, "spring", X(c[0]), s * 1.3, c[1], Y0 - 0.01, 0.105, c[0] > 5 ? 3 : 2, 5);
        lug("bogie", c[0] - 0.12, c[0] + 0.12, c[1] - 0.05, c[1], s, 1.06, 1.42);
        lug("bogie", c[0] - 0.09, c[0] + 0.09, 0.46, c[1] - 0.05, s, 1.06, 1.38);
      }
      coil(m, "spring", X(1.58), s * 1.2, 0.5, 0.82, 0.09, 2, 5);
      lug("bogie", 1.45, 2.0, 0.82, 0.89, s, 1.06, 1.32);
    });
    m.scope("arms", () => {
      // the arms spread from the posts' feet on their rubber feet
      poly("bogie", [[5.78, 0.58], [5.78, 0.7], [5.24, 0.56], [5.24, 0.46]], side(s, 1.07, 1.3));
      poly("bogie", [[3.36, 0.56], [3.36, 0.68], [3.0, 0.54], [3.0, 0.46]], side(s, 1.07, 1.3));
    });
    if (!plain) m.scope("step box", () => {
      // open to the outside, the frame its back: a floor, a top and two cheeks (CC 7107, CC 7121)
      const z = side(s, 1.06, 1.45);
      box("bogie", 6.03, 6.47, 0.37, 0.39, z);
      box("bogie", 6.03, 6.47, 0.71, 0.73, z);
      box("bogie", 6.03, 6.05, 0.39, 0.71, z);
      box("bogie", 6.45, 6.47, 0.39, 0.71, z);
      const a = X(6.05), b = X(6.45), d = s * 1.08;
      m.facets("underframe", [[a, 0.39, d], [b, 0.39, d], [b, 0.71, d], [a, 0.39, d], [b, 0.71, d], [a, 0.71, d]], [0, 0, s]);
    });
    m.scope("brake gear", () => {
      // the crank discs on the frame, the levers, the cylinder along the side in its cradle
      if (!plain) for (const c of [[5.46, 1.06], [4.2, 1.07]] as const) boss(m, "boxCover", "z", ngon(8, 0.085, 0, X(c[0]), c[1]), s * 1.06, s * 1.2);
      if (!plain) poly("boxCover", [[5.5, 0.99], [5.5, 1.12], [5.24, 1.01], [5.24, 0.95]], side(s, 1.06, 1.14));
      poly("bogie", [[4.24, 1.13], [4.1, 1.13], [4.02, 0.72], [4.12, 0.72]], side(s, 1.19, 1.25));
      bar("bogie", [4.15, 1.0, s * 1.24], [3.56, 1.1, s * 1.16], 0.024, 4);
      bar("bogie", [4.3, 0.76, s * 1.26], [3.9, 0.78, s * 1.25], 0.035, 5);
      const g = ngon(10, 0.155, 0, s * 1.25, 0.78);
      m.sweep("boxCover", "x", g, X(3.57), g, X(3.93));
      box("bogie", 3.63, 3.87, 0.58, 0.7, side(s, 1.06, 1.33));
      // the long lever behind the middle box
      poly("bogie", [[4.2, 0.32], [4.3, 0.32], [4.34, 0.78], [4.24, 0.78]], side(s, 1.28, 1.34));
    });
    if (!plain) m.scope("rail guard", () => {
      poly("bogie", [[8.02, 0.12], [8.16, 0.12], [8.22, 0.46], [8.06, 0.46]], side(s, 0.69, 0.86));
    });
  });
}

/** The flat face of a boss on the side s at |z| = z. */
function disc(m: MeshBuilder, mat: string, s: number, q: Ring, z: number): void {
  m.facets(mat, q.slice(2).flatMap((p, i): Vec3[] => [[q[0]![0], q[0]![1], s * z], [q[i + 1]![0], q[i + 1]![1], s * z], [p[0], p[1], s * z]]), [0, 0, s]);
}

/** The right half of a buffer's head: straight inside, round outside [out, up]. */
const HEAD: ReadonlyArray<Pt> = (() => {
  const out: Pt[] = [[0.632, 0.865], [0.632, 1.165], [0.672, 1.215], [0.95, 1.222]];
  for (const a of [60, 30, 0, -30, -60]) { const t = (a * Math.PI) / 180; out.push([1.11 + 0.207 * Math.cos(t), 1.015 + 0.205 * Math.sin(t)]); }
  out.push([0.95, 0.808], [0.672, 0.815]);
  return out;
})();

/** The draw hook and the screw coupling on the beam's face f at end e. */
export function cc7100Coupling(m: MeshBuilder, e: number, f: number): void {
  m.scope("coupling", () => {
    const P = (x: number, h: number, z: number): Vec3 => [e * x, h, z];
    block(m, "bogie", ...pair(e, f - 0.005, f + 0.045), 0.88, 1.12, -0.15, 0.15);
    m.rod("plunger", P(f + 0.03, 1.0, 0), P(9.2, 1.0, 0), 0.05, 6);
    m.rod("plunger", P(9.18, 0.99, 0), P(9.27, 1.1, 0), 0.042, 6);
    for (const z of [-0.075, 0.075]) { m.rod("plunger", P(9.12, 0.96, z), P(9.15, 0.72, z), 0.022, 4, false); m.rod("plunger", P(9.15, 0.72, z), P(9.2, 0.45, z * 0.6), 0.02, 4); }
    m.rod("plunger", P(9.15, 0.72, -0.13), P(9.15, 0.72, 0.13), 0.032, 6);
    m.rod("plunger", P(9.15, 0.72, -0.12), P(9.15, 0.4, -0.14), 0.016, 4, false);
    m.prism("plunger", ngon(6, 0.045, 0, e * 9.15, -0.14), 0.33, 0.42);
    m.rod("plunger", P(9.2, 0.45, -0.05), P(9.2, 0.45, 0.05), 0.022, 5);
  });
}

function headstock(m: MeshBuilder, e: number): void {
  const f = BEAM_X, y = 1.015;
  m.scope("beam", () => {
    block(m, "body", ...pair(e, f - 0.14, f), 0.87, 1.19, -1.14, 1.14);
    block(m, "underframe", ...pair(e, 8.05, f - 0.1), 0.92, Y0 - 0.005, -1.3, 1.3);
    for (const s of [-1, 1]) {
      // the corner box standing out of the cheek, the flap with its step hung on it
      const ear: Ring = [[s * 1.1, 0.885], [s * 1.47, 0.885], [s * 1.492, 0.91], [s * 1.492, 1.19], [s * 1.47, 1.215], [s * 1.1, 1.215]];
      m.sweep("body", "x", ear, e * 8.55, ear, e * 8.9);
      block(m, "body", ...pair(e, 8.62, 8.86), 0.795, 1.05, ...side(s, 1.28, 1.502));
      block(m, "shade", ...pair(e, 8.66, 8.82), 0.98, 1.0, ...side(s, 1.5, 1.508));
    }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
      const z = s * 0.97, g = (q: number, n: number): Ring => ngon(n, q, 0, z, y);
      block(m, "stock", ...pair(e, f - 0.005, f + 0.02), y - 0.17, y + 0.165, z - 0.19, z + 0.19);
      m.sweep("stock", "x", g(0.16, 10), e * (f + 0.02), g(0.155, 10), e * 9.27);
      m.sweep("plunger", "x", g(0.12, 10), e * 9.27, g(0.11, 10), e * (HALF - 0.05), false);
      m.scope("head", () => {
        const q = HEAD.map((p): [number, number] => [s * p[0], p[1]]), c = HEAD.map((p): [number, number] => [s * (0.97 + (p[0] - 0.97) * 0.94), y + (p[1] - y) * 0.94]);
        m.sweep("buffer", "x", q, e * (HALF - 0.055), q, e * (HALF - 0.012), false);
        m.sweep("bufferFace", "x", q, e * (HALF - 0.012), c, e * HALF, false);
        for (const k of [[q, -e, HALF - 0.055, "buffer"], [c, e, HALF, "bufferFace"]] as const)
          m.facets(k[3], k[0].slice(2).flatMap((p, i): Vec3[] => [k[0][0]!, k[0][i + 1]!, p].map((u): Vec3 => [e * k[2], u[1]!, u[0]!])), [k[1], 0, 0]);
      });
    });
  });
  cc7100Coupling(m, e, f);
  m.scope("hoses", () => {
    // the two brake hoses over the beam with their yellow cocks, hanging beside the coupling
    for (const z0 of [0.28, -0.24]) {
      const q: Vec3[] = ([[8.96, 1.215, 1], [9.08, 1.235, 1.02], [9.18, 1.12, 1.1], [9.2, 0.85, 1.25], [9.12, 0.66, 1.4]] as const).map((p): Vec3 => [e * p[0], p[1], e * z0 * p[2]]);
      for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.027, 4, i === q.length - 1);
      m.rod("hoseWhite", [e * 9.02, 1.228, e * z0], [e * 9.1, 1.225, e * z0 * 1.03], 0.034, 5, false);
      for (const k of [-1, 1]) m.rod("yellow", [e * 8.97, 1.22, e * (z0 + k * 0.01)], [e * 8.95, 1.365, e * (z0 + k * 0.05)], 0.01, 3);
      block(m, "body", ...pair(e, 8.9, 8.99), 1.18, 1.225, ...pair(e * Math.sign(z0), Math.abs(z0) - 0.045, Math.abs(z0) + 0.045));
    }
    // the heating cable's socket on the beam and the cable looped from its red plug
    const z = -e * 1.16, q: Vec3[] = ([[9.0, 1.12, 1.0], [9.05, 0.95, 1.02], [9.06, 0.6, 1.02], [9.05, 0.42, 0.95], [9.04, 0.36, 0.85], [9.04, 0.43, 0.74], [9.0, 0.66, 0.68], [8.9, 0.8, 0.68]] as const).map((p): Vec3 => [e * p[0], p[1], z * p[2]]);
    m.prism("body", ngon(8, 0.065, 0, e * 8.9, z), 1.17, 1.35);
    m.rod("red", [e * 8.92, 1.19, z], [e * 9.01, 1.1, z], 0.04, 5);
    for (let i = 1; i < q.length; i++) m.rod("rubber", q[i - 1]!, q[i]!, 0.022, 4, i === q.length - 1);
  });
}

/** Everything under the body; the bogies turn, the headstocks and the box between stay with the body. */
export function cc7100Gear(m: MeshBuilder): void {
  m.scope("bogies", () => {
    m.scope("rear bogie", () => m.bogie(() => cc7100Bogie(m, -1)));
    m.scope("front bogie", () => m.bogie(() => cc7100Bogie(m, 1)));
  });
  m.scope("equipment box", () => {
    for (const s of [-1, 1]) {
      const q: Ring = [[s * 0.9, 0.42], [s * 1.37, 0.42], [s * 1.42, 0.47], [s * 1.42, 1.1], [s * 1.3, Y0 - 0.005], [s * 0.9, Y0 - 0.005]];
      m.sweep("equipment", "x", q, -0.74, q, 0.9);
      // its doors' joint, hinges and catches
      block(m, "underframe", 0.07, 0.08, 0.46, 1.09, ...side(s, 1.418, 1.424));
      for (const x of [-0.66, 0.8]) for (const y of [0.56, 0.98]) block(m, "equipment", x - 0.02, x + 0.04, y - 0.025, y + 0.025, ...side(s, 1.418, 1.438));
      block(m, "equipment", -0.02, 0.17, 0.74, 0.77, ...side(s, 1.418, 1.444));
    }
    block(m, "underframe", -0.7, 0.86, 0.5, 1.1, -0.92, 0.92);
  });
  m.scope("underframe", () => {
    block(m, "underframe", -7.6, 7.6, 1.17, Y0 + 0.005, -1.4, 1.4);
    for (const s of [-1, 1]) {
      m.rod("bogie", [-7.5, 1.14, s * 1.15], [7.5, 1.14, s * 1.15], 0.025, 5);
      for (const e of [-1, 1]) m.scope(e > 0 ? "front door step" : "rear door step", () => {
        // the U of flat bar under the cab's door (CC 7107, CC 7121)
        const ab = pair(e, 6.1, 6.62), z = side(s, 1.2, W - 0.02);
        block(m, "bogie", ab[0], ab[1], 1.0, 1.025, ...z);
        block(m, "bogie", ab[0], ab[0] + 0.025, 1.025, Y0, ...side(s, 1.33, W - 0.02));
        block(m, "bogie", ab[1] - 0.025, ab[1], 1.025, Y0, ...side(s, 1.33, W - 0.02));
      });
    }
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front headstock" : "rear headstock", () => headstock(m, e));
}

// --- the pantographs and the line ---------------------------------------------------------------------

export const PANTO = 4.67;
const BASE = 3.99, FOOT = 0.32, ARM = 1.422, FOLD = 0.14;

/** The Faiveley diamond: wide knee tubes, doubled lower arms, upper arms with a brace, the broad head. */
export function cc7100Diamond(m: MeshBuilder, xc: number, lift: number): void {
  const mat = "pantograph", h = FOLD + (RAIL_COLLECTOR_TOP - 0.05 - BASE - FOLD) * lift, top = BASE + h;
  const w = FOOT + Math.sqrt(ARM * ARM - (h / 2) * (h / 2)), ky = BASE + h / 2;
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const foot = xc + k * FOOT, knee = xc + k * w;
      m.rod(mat, [knee, ky, -0.72], [knee, ky, 0.72], 0.036, 5);
      for (const s of [-1, 1]) {
        m.rod(mat, [foot, BASE, s * 0.5], [knee, ky, s * 0.66], 0.034, 5, false);
        m.rod(mat, [foot, BASE, s * 0.36], [knee, ky, s * 0.58], 0.02, 3, false);
        m.rod(mat, [knee, ky, s * 0.62], [foot, top, s * 0.4], 0.022, 4, false);
      }
      m.rod(mat, [knee, ky, -k * 0.6], [foot, top, k * 0.36], 0.015, 3, false);
      m.rod(mat, [foot, top, -0.46], [foot, top, 0.46], 0.026, 4);
    }
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, mat, xc - FOOT, xc + FOOT, top - 0.03, top - 0.002, ...side(s, 0.37, 0.43));
    for (const d of [-0.16, 0.16]) {
      block(m, "carbon", xc + d - 0.035, xc + d + 0.035, top - 0.001, top + 0.05, -0.62, 0.62);
      for (const s of [-1, 1]) {
        m.rod(mat, [xc + d, top + 0.02, s * 0.61], [xc + d, top - 0.02, s * 0.8], 0.022, 4, false);
        m.rod(mat, [xc + d, top - 0.02, s * 0.8], [xc + d * 0.95, top - 0.13, s * 0.95], 0.02, 4);
      }
    }
  });
}

export function cc7100PantographBase(m: MeshBuilder, e: number): void {
  const xc = e * PANTO;
  m.scope("insulators", () => {
    for (const d of [-0.66, 0.66]) for (const z of [-0.58, 0.58]) {
      m.loft("insulatorGrey", ngon(4, 0.07, 0, xc + d, z), LID - 0.03, ngon(4, 0.07, 0, xc + d, z), BASE - 0.05, false);
      m.loft("insulatorPale", ngon(8, 0.14, 0, xc + d, z), LID + 0.035, ngon(8, 0.08, 0, xc + d, z), LID + 0.095);
      m.cap("insulatorPale", ngon(8, 0.14, 0, xc + d, z), LID + 0.035, false);
    }
  });
  m.scope("base", () => {
    for (const z of [-0.58, 0.58]) block(m, "pantograph", xc - 0.78, xc + 0.78, BASE - 0.09, BASE - 0.04, z - 0.04, z + 0.04);
    for (const d of [-FOOT, FOOT]) {
      m.rod("pantograph", [xc + d, BASE, -0.62], [xc + d, BASE, 0.62], 0.05, 6);
      block(m, "pantograph", xc + d - 0.05, xc + d + 0.05, BASE - 0.1, BASE - 0.045, -0.53, 0.53);
    }
    for (const z of [-0.24, 0.24]) for (const k of [-1, 1]) m.rod("pantograph", [xc + k * 0.38, BASE + 0.02, z], [xc + k * 0.95, BASE - 0.03, z], 0.045, 5);
    m.rod("pantograph", [xc - 0.3, BASE - 0.02, 0], [xc + 0.3, BASE - 0.02, 0], 0.07, 6);
  });
}

/** Both pantographs, the front folded and the rear raised, and the line along the roof's right edge. */
export function cc7100RoofGear(m: MeshBuilder): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
    cc7100PantographBase(m, e);
    if (e < 0) liftable(m, "pantograph", (mm, lift) => cc7100Diamond(mm, -PANTO, lift));
    else cc7100Diamond(m, PANTO, 0);
  });
  m.scope("high voltage line", () => {
    for (const x of [4.2, 3.33, 2.46, 1.59, 0.69, -0.2, -1.03, -2.3, -3.65]) {
      m.prism("insulatorPale", ngon(6, 0.095, 0, x, 1.12), 3.78, 3.82);
      m.prism("insulatorGrey", ngon(4, 0.025, 0, x, 1.12), 3.82, 3.88, false);
    }
    m.rod("copper", [-3.75, 3.885, 1.12], [4.3, 3.885, 1.12], 0.018, 4);
    for (const e of [-1, 1]) m.rod("copper", [e * (e > 0 ? 4.28 : 3.73), 3.885, 1.12], [e * 4.48, BASE - 0.03, 0.6], 0.016, 5);
  });
  m.scope("pipes", () => {
    // the air pipes bent up beside each pantograph's outer end
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const q: Vec3[] = [[e * 6.9, 3.78, s * 0.95], [e * 6.85, 3.95, s * 0.95], [e * 5.93, 3.95, s * 0.95], [e * 5.88, 3.78, s * 0.95]];
      for (let i = 1; i < q.length; i++) m.rod("body", q[i - 1]!, q[i]!, 0.02, 3, false);
    }
  });
}
