// What the Renfe 277 (es277.ts) stands on and carries in its roof's well, measured with the body (es277Body.ts):
// the red beam between 0.90 and 1.24 with its four brackets, buffers 0.98 out with plates 0.56 by 0.36; bogies
// 10.4 apart, axles 2.4 apart; outside the wheels the two long equalising arms of each bogie with their eyes and
// feet, the leaf springs hanging between the wheels, a brake cylinder over each axle, the pipe along them and
// the tall sand boxes at both ends of the bogie; two diamonds at 3.35 either side of the resistors' box.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { tubeX } from "./cd163.ts";
import { diamond, rect, roundRect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { WELL_FLOOR } from "./es277Body.ts";
import { block, side } from "./vehicleParts.ts";

/** Half the length over the buffers (20.567 m). */
export const HALF = 10.2835;
export const PIVOT = 5.2, AXLE = 2.4, WHEEL_R = 0.61;
/** The wheels across, inner and outer face: the game lays one standard-gauge track, not the prototype's 1,668 mm. */
const WHEEL_IN = 0.665, WHEEL_OUT = 0.805;
export const PANTO_X = 3.35;

/** One end's beam with everything on it, the +x end. */
export function es277Beam(m: MeshBuilder): void {
  const F = 9.8;
  m.scope("beam", () => {
    block(m, "red", 9.3, F, 0.9, 1.24, -1.25, 1.25);
    for (const s of [-1, 1]) {
      // the brackets: lugs on the top edge, two fingers below
      const [a, b] = side(s, 0.38, 0.86);
      block(m, "red", 9.6, F + 0.05, 0.96, 1.2, a, b);
      for (const z of [a + 0.13, b - 0.13]) {
        m.sweep("red", "z", [[9.6, 1.23], [F + 0.03, 1.23], [F - 0.02, 1.34], [9.66, 1.34]], z - 0.09, [[9.6, 1.23], [F + 0.03, 1.23], [F - 0.02, 1.34], [9.66, 1.34]], z + 0.09);
        m.sweep("red", "z", [[9.68, 0.74], [F + 0.04, 0.76], [F + 0.05, 0.97], [9.6, 0.97]], z - 0.025, [[9.68, 0.74], [F + 0.04, 0.76], [F + 0.05, 0.97], [9.6, 0.97]], z + 0.025);
      }
    }
  });
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.977, y = 1.05, ring = (r: number) => ngon(10, r, 0, z, y);
        block(m, "bufferBlack", F - 0.01, F + 0.035, y - 0.16, y + 0.16, z - 0.19, z + 0.19);
        m.sweep("bufferBlack", "x", ring(0.15), F + 0.03, ring(0.135), F + 0.3, true);
        m.sweep("steel", "x", ring(0.1), F + 0.29, ring(0.1), HALF - 0.045, false);
        const plate = roundRect(z - 0.28, z + 0.28, y - 0.18, y + 0.18, 0.045, 2);
        m.scope("head", () => m.sweep("bufferBlack", "x", plate, HALF - 0.05, plate, HALF));
      });
  });
  m.scope("coupling", () => {
    block(m, "frame", F - 0.01, F + 0.045, 0.97, 1.17, -0.24, 0.24);
    block(m, "steel", F, F + 0.3, 1.02, 1.11, -0.045, 0.045);
    m.rod("steel", [F + 0.27, 1.08, 0], [F + 0.33, 1.2, 0], 0.038, 6);
    for (const z of [-0.085, 0.085]) m.rod("steel", [F + 0.22, 1.05, z], [F + 0.24, 0.68, z], 0.022, 5);
    m.rod("steel", [F + 0.24, 0.7, 0], [F + 0.24, 0.42, 0], 0.042, 6);
    m.rod("steel", [F + 0.24, 0.68, -0.12], [F + 0.24, 0.68, 0.12], 0.026, 6);
    for (const z of [-0.075, 0.075]) m.rod("steel", [F + 0.24, 0.46, z], [F + 0.25, 0.27, z * 0.6], 0.018, 5);
    block(m, "steel", F + 0.225, F + 0.275, 0.24, 0.28, -0.06, 0.06);
  });
  m.scope("hoses", () => {
    const hose = (mat: string, r: number, pts: Vec3[]) => { for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, 5, false); };
    // the ribbed main pipe on the face from the door's sill to the beam, its cock beside it
    hose("hose", 0.045, [[9.66, 1.85, 0.03], [9.74, 1.82, -0.02], [9.78, 1.68, -0.06], [9.77, 1.5, -0.07], [9.73, 1.36, -0.05]]);
    hose("frame", 0.034, [[9.7, 1.38, 0.05], [9.7, 1.84, 0.05]]);
    block(m, "frame", 9.62, 9.76, 1.32, 1.39, -0.11, 0.09);
    for (const s of [-1, 1]) hose("frame", 0.026, [[F - 0.01, 0.95, s * 0.29], [F + 0.13, 0.84, s * 0.3], [F + 0.12, 0.62, s * 0.36]]);
    // the heating cable looping under the viewer's right buffer
    hose("frame", 0.028, [[9.72, 1.0, -1.0], [9.84, 0.72, -1.02], [9.86, 0.55, -1.12], [9.82, 0.55, -1.22], [9.74, 0.8, -1.3]]);
    block(m, "frame", 9.5, 9.6, 1.24, 1.5, -1.33, -1.23);
  });
}

function sandBox(m: MeshBuilder, x: number, e: number, s: number): void {
  // seen from outside: a tall flat plate, its outer corner cut back, sloping to a lid with an oval handle
  const ring = (a: number, b: number, c: number, z0: number, z1: number, z2: number): Ring => {
    const q: Array<[number, number]> = [[x + e * a, s * z0], [x + e * b, s * z0], [x + e * c, s * z1], [x + e * c, s * z2], [x + e * a, s * z2]];
    return e * s > 0 ? q : q.reverse();
  };
  const lo = ring(0, 0.62, 0.95, 1.4, 1.2, 0.95), hi = ring(0.14, 0.42, 0.7, 1.3, 1.18, 1.0);
  m.prism("sand", lo, 0.5, 0.96, false);
  m.cap("sand", lo, 0.5, false);
  m.loft("sand", lo, 0.96, hi, 1.16);
  m.prism("steel", ngon(8, 0.095, 0, x + e * 0.3, s * 1.23), 1.15, 1.19);
  // its bracket on the bogie's frame
  block(m, "bogie", Math.min(x + e * 0.03, x + e * 0.6), Math.max(x + e * 0.03, x + e * 0.6), 0.75, 1.0, ...side(s, 0.82, 0.965));
}

function bogie(m: MeshBuilder, xc: number, first: number): string[] {
  const names: string[] = [], N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  for (const dx of [-AXLE, 0, AXLE])
    m.scope("wheelset", () => {
      const x = xc + dx, name = `wheelset-${first + names.length}`;
      names.push(name);
      m.spin(name, [x, ay, 0], () => {
        const axle = ngon(8, 0.09, 0, x, ay);
        m.sweep("wheel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          const tyre = ngon(N, WHEEL_R, Math.PI / N, x, ay), [a, b] = side(s, WHEEL_IN, WHEEL_OUT);
          m.sweep("tyre", "z", tyre, a, tyre, b);
          const at = (u: number, v: number, d: number): Vec3 => [u, v, s * (WHEEL_OUT + d)], n: Vec3 = [0, 0, s];
          surfaceDecal(m, "wheel", at, n, [ngon(16, 0.52, 0, x, ay)], 0.005);
          const q: Ring[] = [];
          for (let k = 0; k < 10; k++) {
            const t = (k * Math.PI) / 5, u = [Math.cos(t), Math.sin(t)] as const, w = [-u[1], u[0]] as const;
            q.push(([[0.13, -0.045], [0.515, -0.032], [0.515, 0.032], [0.13, 0.045]] as const).map(([a1, b1]): [number, number] => [x + u[0] * a1 + w[0] * b1, ay + u[1] * a1 + w[1] * b1]));
          }
          m.scope("spokes", () => { surfaceDecal(m, "spoke", at, n, q, 0.012); surfaceDecal(m, "spoke", at, n, [ngon(10, 0.15, 0, x, ay)], 0.02); });
        }
      });
      for (const s of [-1, 1])
        m.scope("axle box", () => {
          block(m, "bogie", x - 0.3, x + 0.3, 0.4, 1.03, ...side(s, 0.97, 1.12));
          boss(m, "bogie", "z", ngon(8, 0.15, 0, x, ay), s * 1.11, s * 1.2);
          surfaceDecal(m, "spoke", (u, v, d) => [u, v, s * (1.2 + d)], [0, 0, s], [ngon(8, 0.105, 0, x, ay)], 0.005);
        });
      const back = dx > 0 ? -1 : 1, motor = ngon(8, 0.4, 0, x + back * 0.72, 0.66);
      m.sweep("bogie", "z", motor, -0.74, motor, 0.74);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      block(m, "bogie", xc - 3.3, xc + 3.3, 1.02, 1.28, ...side(s, 0.97, 1.09));
      block(m, "bogie", xc - 2.7, xc + 2.7, 1.02, 1.055, ...side(s, 1.09, 1.22));
      // plates behind the arms, between the wheels
      for (const d of [-1.2, 1.2]) block(m, "underframe", xc + d - 0.62, xc + d + 0.62, 0.62, 1.04, ...side(s, 0.96, 1.03));
    }
    for (const d of [-3.25, -1.2, 1.2, 3.25]) block(m, "bogie", xc + d - 0.12, xc + d + 0.12, 0.72, 1.24, -0.98, 0.98);
  });
  m.scope("equalising arms", () => {
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const at = (q: ReadonlyArray<P>): Ring => { const r = q.map(([d, y]): [number, number] => [xc + e * d, y]); return e > 0 ? r : r.reverse(); };
        const z = side(s, 1.2, 1.265);
        // from the sand box over the eye with its foot below, tapering to the middle wheel
        sweepZ(m, "arm", at([[2.05, 0.8], [2.55, 0.84], [2.55, 0.94], [2.05, 1.0]]), z);
        sweepZ(m, "arm", at([[1.35, 0.76], [1.75, 0.76], [2.05, 0.8], [2.05, 1.0], [1.75, 1.03], [1.35, 0.99]]), z);
        sweepZ(m, "arm", at([[1.42, 0.66], [1.52, 0.6], [1.66, 0.6], [1.75, 0.68], [1.75, 0.76], [1.35, 0.76]]), z);
        sweepZ(m, "arm", at([[0.14, 0.86], [0.62, 0.79], [1.35, 0.76], [1.35, 0.99], [0.14, 0.94]]), z);
        const out = (u: number, v: number, d: number): Vec3 => [u, v, s * (1.265 + d)];
        surfaceDecal(m, "frame", out, [0, 0, s], [roundRect(xc + e * 1.66 - 0.1, xc + e * 1.66 + 0.1, 0.845, 0.93, 0.04, 2)], 0.004);
        for (const [d, r] of [[1.36, 0.055], [2.0, 0.05]] as const) boss(m, "steel", "z", ngon(6, r, 0, xc + e * d, 0.88), s * 1.26, s * 1.3);
        // the hanging leaf spring and its shackles
        const u = xc + e * 1.2;
        const [s0, s1] = side(s, 1.06, 1.18), leaf = (w: number, y0: number, y1: number, r0: number, r1: number): Ring => [[u - w, y0 + r0], [u - w * 0.5, y0], [u + w * 0.5, y0], [u + w, y0 + r0], [u + w, y1 + r1], [u, y1], [u - w, y1 + r1]];
        sweepZ(m, "spring", leaf(0.74, 0.455, 0.525, 0.11, 0.09), [s0, s1]);
        for (const [w, y] of [[0.52, 0.41], [0.3, 0.365]] as const) block(m, "spring", u - w, u + w, y, y + 0.047, s0, s1);
        const gaps: Ring[] = [];
        for (const [w, y] of [[0.52, 0.452], [0.52, 0.43], [0.3, 0.407], [0.3, 0.385]] as const) gaps.push(rect(u - w, y, u + w, y + 0.007));
        surfaceDecal(m, "frame", (a, b, d) => [a, b, s * (1.18 + d)], [0, 0, s], gaps, 0.004);
        block(m, "bogie", u - 0.08, u + 0.08, 0.34, 0.56, ...side(s, 1.04, 1.21));
        for (const d of [-0.7, 0.7]) m.rod("steel", [u + d, 0.56, s * 1.12], [u + d, 0.8, s * 1.12], 0.03, 4, false);
      }
  });
  m.scope("brake gear", () => {
    for (const s of [-1, 1]) {
      for (const d of [-2.4, 0, 2.4]) {
        const x = xc + d, o = d === 0 ? Math.sign(xc) : Math.sign(d), ring = (r: number) => ngon(8, r, 0, s * 1.2, 1.3);
        boss(m, "cylinder", "x", ring(0.115), x - o * 0.2, x + o * 0.2);
        boss(m, "steel", "x", ring(0.115), x - o * 0.2, x - o * 0.24);
        m.rod("steel", [x + o * 0.2, 1.3, s * 1.2], [x + o * 0.42, 1.27, s * 1.2], 0.03, 4, false);
      }
      // the bolted packs between them, the air pipe
      for (const d of [-1.3, 1.3]) {
        block(m, "bogie", xc + d - 0.34, xc + d + 0.34, 1.17, 1.4, ...side(s, 1.06, 1.18));
        const bolts: Ring[] = [];
        for (let i = 0; i < 4; i++) for (const y of [1.22, 1.33]) bolts.push(ngon(4, 0.03, 0, xc + d - 0.24 + i * 0.16, y));
        surfaceDecal(m, "steel", (u, v, k) => [u, v, s * (1.18 + k)], [0, 0, s], bolts, 0.012);
      }
      const p: Vec3[] = ([[-2.5, 1.2], [-2.2, 1.1], [-0.35, 1.1], [0, 1.18], [0.35, 1.1], [2.2, 1.1], [2.5, 1.2]] as P[]).map(([d, y]): Vec3 => [xc + d, y, s * 1.3]);
      for (let i = 1; i < p.length; i++) m.rod("pipe", p[i - 1]!, p[i]!, 0.02, 4, false);
    }
  });
  m.scope("sand boxes", () => { for (const s of [-1, 1]) for (const e of [-1, 1]) sandBox(m, xc + e * 2.55, e, s); });
  return names;
}
type P = readonly [number, number];

/** Both bogies; the wheelsets' part names, for the rolling clip. */
export function es277Bogies(m: MeshBuilder): string[] {
  const names: string[] = [];
  for (const [name, x] of [["rear bogie", -PIVOT], ["front bogie", PIVOT]] as const) m.scope(name, () => names.push(...m.bogie(() => bogie(m, x, names.length + 1))));
  return names;
}

/** Between the bogies: the reservoirs and the box behind the valance. */
export function es277Middle(m: MeshBuilder): void {
  block(m, "frame", -1.45, 1.45, 0.5, 1.01, -0.95, 0.95);
  for (const s of [-1, 1]) {
    m.sweep("bogie", "x", ngon(12, 0.19, 0, s * 1.14, 0.78), -1.15, ngon(12, 0.19, 0, s * 1.14, 0.78), 1.15);
    for (const x of [-0.8, 0.8]) block(m, "frame", x - 0.03, x + 0.03, 0.57, 1.01, ...side(s, 0.94, 1.345));
  }
}

/** The well's equipment: both diamonds, the resistors' box, the line. */
export function es277RoofGear(m: MeshBuilder): void {
  const base = 4.03;
  m.scope("raised pantograph", () => diamond(m, { xc: PANTO_X, roofY: WELL_FLOOR, baseY: base, raised: true, posts: false }));
  m.scope("folded pantograph", () => diamond(m, { xc: -PANTO_X, roofY: WELL_FLOOR, baseY: base, raised: false, posts: false }));
  m.scope("pantograph posts", () => {
    for (const e of [-1, 1]) for (const d of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) m.prism("insulator", ngon(6, 0.055, 0, e * PANTO_X + d, z), WELL_FLOOR - 0.01, base - 0.055, false);
  });
  m.scope("box", () => {
    block(m, "roofBox", -1.05, 0.56, WELL_FLOOR - 0.01, 4.26, -0.72, 0.72);
    block(m, "roofBox", -1.08, 0.59, 4.255, 4.28, -0.75, 0.75);
    for (const s of [-1, 1]) surfaceDecal(m, "louvre", (u, v, d) => [u, v, s * (0.72 + d)], [0, 0, s], [rect(-0.95, 4.1, -0.3, 4.2), rect(-0.2, 4.1, 0.46, 4.2)], 0.004);
  });
  m.scope("roof line", () => {
    const y = 4.12, z = 0.3;
    for (const x of [-1.45, 0.95, 1.55]) m.prism("insulator", ngon(6, 0.05, 0, x, z), WELL_FLOOR - 0.01, y);
    tubeX(m, "copper", 0.02, 0.6, y, z, PANTO_X - 0.7, y, z, 6);
    tubeX(m, "copper", 0.02, -PANTO_X + 0.7, y, z, -1.09, y, z, 6);
  });
}
