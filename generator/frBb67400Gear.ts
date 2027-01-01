// The running gear, the underframe and the headstocks of the SNCF BB 67400 (frBb67400.ts), measured with the cameras
// of frBb67400Body.ts on the near bogies of 67587, 67579 and 67611 (assets/sncf-bb67400/SOURCES.md):
//
// - Y 217 bogies: centres 9.9 m apart, axles 1.25 m either side, 1.26 m wheels showing under the frame; a big round axle
//   box (1.2 m out) on a cast arm with a coil either side; the body carried beside the middle on two laminated rubber
//   blocks (0.5 - 0.77 m) under the skirt's plate, a wedge-shaped casting between them, the frame's low beam at 0.21 - 0.32 m;
// - the step ladder under each cab door, its front stile raked forward; the sand pipe ahead of the leading wheel;
// - the headstock: wide buffer heads, square inside and round outside, 1.02 m up; the hook and screw, the brake hoses
//   hanging in loops outside the buffers, the shunters' handles over them, the two legs under the drawgear (67628, 67587);
//   467579 carries a curved snow plough instead.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sweepZ } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { CUT, FACE_FOOT, FOOT, type Scheme } from "./frBb67400Body.ts";

export const BOGIE_X = 4.95;
export const HALF_BASE = 1.25;
export const WHEEL_R = 0.63;
const N = 20;
const AY = WHEEL_R * Math.cos(Math.PI / N);

function bogie(m: MeshBuilder, e: number): void {
  const X = (r: number): number => e * (BOGIE_X + r);
  const ring = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map((p): [number, number] => [X(p[0]), p[1]]);
  const box = (mt: string, r0: number, r1: number, y0: number, y1: number, s: number, a: number, b: number): void => block(m, mt, Math.min(X(r0), X(r1)), Math.max(X(r0), X(r1)), y0, y1, ...side(s, a, b));
  for (const d of [HALF_BASE, -HALF_BASE])
    m.scope("wheelset", () => {
      const x = X(d), axle = ngon(6, 0.09, 0, x, AY);
      m.sweep("steel", "z", axle, -0.98, axle, 0.98, false);
      for (const s of [1, -1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, AY), side(s, 0.665, 0.8));
        sweepZ(m, "wheel", ngon(16, WHEEL_R * 0.84, 0, x, AY), side(s, 0.8, 0.82));
      }
    });
  m.scope("motor", () => {
    const q = ngon(12, 0.42, 0, X(0), AY + 0.06);
    m.sweep("underframe", "z", q, -0.6, q, 0.6);
    for (const r of [2.0, -2.0, 0.6, -0.6]) box("bogie", r - 0.07, r + 0.07, 0.53, 0.84, 1, -0.94, 0.94);
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right" : "left", () => {
      m.scope("frame", () => {
        // the side frame over the boxes, coming down deep between the wheels
        const top: Ring = ring([[-2.05, 0.86], [2.05, 0.86]]);
        plate(m, "bogie", top, ring([[-2.05, 0.74], [2.05, 0.74]]), ...side(s, 0.9, 1.06));
        sweepZ(m, "bogie", ring([[-0.78, 0.24], [0.78, 0.24], [0.66, 0.74], [-0.66, 0.74]]), side(s, 0.9, 1.06));
        // the low beam and its end blocks
        box("casting", -0.72, 0.72, 0.21, 0.32, s, 1.0, 1.3);
        for (const k of [1, -1]) {
          box("casting", k * 0.9 - 0.11, k * 0.9 + 0.11, 0.24, 0.52, s, 0.98, 1.26);
          // the brackets carrying the rubber blocks
          sweepZ(m, "casting", ring([[k * 0.72, 0.3], [k * 0.72, 0.5], [k * 0.2, 0.5], [k * 0.42, 0.3]]), side(s, 1.06, 1.36));
        }
      });
      m.scope("rubber blocks", () => {
        for (const k of [1, -1]) {
          box("casting", k * 0.42 - 0.26, k * 0.42 + 0.26, 0.725, 0.765, s, 1.06, 1.42);
          for (let i = 0; i < 5; i++) box(i % 2 ? "spring" : "rubberBlock", k * 0.42 - (i % 2 ? 0.215 : 0.235), k * 0.42 + (i % 2 ? 0.215 : 0.235), 0.5 + i * 0.045, 0.5 + (i + 1) * 0.045, s, 1.09, i % 2 ? 1.375 : 1.395);
        }
      });
      m.scope("casting", () => {
        const at = (q: number, y0: number, y1: number, a: number, b: number): void => { m.loft("castingLight", r4(X(-q), X(q), s * a, s * b), y0, r4(X(-q * 1.7), X(q * 1.7), s * a, s * b), y1); };
        at(0.12, 0.33, 0.6, 1.06, 1.24);
        box("casting", -0.2, 0.2, 0.6, 0.7, s, 1.0, 1.22);
        box("castingLight", -0.15, 0.15, 0.68, 0.76, s, 1.1, 1.3);
      });
      for (const k of [1, -1])
        m.scope(k > 0 ? "outer axle" : "inner axle", () => {
          const r = k * HALF_BASE, c = X(r);
          m.scope("axle box", () => {
            sweepZ(m, "casting", ngon(14, 0.285, 0, c, AY), side(s, 0.83, 1.13));
            sweepZ(m, "castingLight", ngon(12, 0.225, 0, c, AY), side(s, 1.13, 1.2));
            sweepZ(m, "casting", ngon(10, 0.13, 0, c, AY), side(s, 1.2, 1.25));
            // the arm under the box reaching out below both coils
            sweepZ(m, "casting", ring([[r - 0.58, 0.31], [r - 0.4, 0.22], [r + 0.4, 0.22], [r + 0.58, 0.31], [r + 0.58, 0.39], [r - 0.58, 0.39]]), side(s, 0.94, 1.22));
          });
          m.scope("springs", () => {
            for (const d of [0.42, -0.42]) {
              coil(m, "spring", X(r + d), s * 1.1, 0.38, 0.84, 0.115, 3, 5);
              box("bogie", r + d - 0.15, r + d + 0.15, 0.82, 0.875, s, 0.96, 1.24);
            }
          });
          // the brake blocks at the wheel's treads
          for (const d of [-0.68, 0.68]) box("bogie", r + d - 0.045, r + d + 0.045, 0.42, 0.84, s, 0.68, 0.79);
          m.scope("cables", () => {
            const z = s * 1.27;
            m.rod("hose", [X(r), AY, z], [X(r - 0.26), 0.56, s * 1.3], 0.018, 5, false);
            m.rod("hose", [X(r - 0.26), 0.56, s * 1.3], [X(r - 0.33), 0.74, s * 1.3], 0.018, 5, false);
            m.rod("hose", [X(r - 0.33), 0.74, s * 1.3], [X(r - 0.2), 0.89, s * 1.28], 0.018, 5, false);
          });
        });
      // the guard iron and the sand pipe ahead of the leading wheel
      m.rod("casting", [X(1.95), 0.8, s * 0.98], [X(2.2), 0.42, s * 0.92], 0.024, 5, false);
      m.rod("casting", [X(2.2), 0.42, s * 0.92], [X(1.98), 0.14, s * 0.76], 0.024, 5);
      box("bogie", 2.05, 2.13, 0.12, 0.82, s, 0.7, 0.76);
      box("bogie", 1.95, 2.13, 0.74, 0.86, s, 0.7, 1.0);
    });
}

const r4 = (x0: number, x1: number, z0: number, z1: number): Ring => {
  const [a, b, c, d] = [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)];
  return [[b, d], [b, c], [a, c], [a, d]];
};

function underframe(m: MeshBuilder): void {
  m.scope("underframe", () => {
    // the floor over the bogies, the solebars behind the skirts, the tank between the bogies
    block(m, "underframe", -7.75, 7.75, 1.3, 1.4, -1.38, 1.38);
    for (const s of [1, -1]) block(m, "underframe", -7.7, 7.7, CUT + 0.005, 1.305, ...side(s, 1.27, 1.375));
    block(m, "tank", -1.95, 1.95, 0.33, FOOT + 0.005, -1.02, 1.02);
    for (const x of [-1.2, 0, 1.2]) block(m, "underframe", x - 0.04, x + 0.04, 0.31, FOOT, -1.04, 1.04);
    for (const e of [1, -1]) block(m, "underframe", Math.min(e * 2.0, e * 2.7), Math.max(e * 2.0, e * 2.7), 0.38, FOOT + 0.004, -0.8, 0.8);
  });
  m.scope("cab ladders", () => {
    for (const e of [1, -1])
      for (const s of [1, -1])
        m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
          // the rear stile upright, the front one raked forward toward its foot
          const stile = (a: number, b: number): void => sweepZ(m, "castingLight", [[a - 0.03, 0.905], [b - 0.03, 0.49], [b + 0.03, 0.49], [a + 0.03, 0.905]].map((p): [number, number] => [e * p[0]!, p[1]!]), side(s, 1.36, 1.4));
          stile(6.66, 6.66);
          stile(6.97, 7.25);
          const step = (a: number, b: number, y: number): void => block(m, "castingLight", Math.min(e * a, e * b), Math.max(e * a, e * b), y, y + 0.03, ...side(s, 1.27, 1.43));
          step(6.64, 7.28, 0.485);
          step(6.64, 7.06, 0.76);
        });
  });
}

function headstock(m: MeshBuilder, e: number, k: Scheme): void {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  const path = (mat: string, r: number, pts: ReadonlyArray<Vec3>): void => { for (let i = 1; i < pts.length; i++) m.rod(mat, [e * pts[i - 1]![0], pts[i - 1]![1], pts[i - 1]![2]], [e * pts[i]![0], pts[i]![1], pts[i]![2]], r, 5, false); };
  m.scope("beam", () => {
    const q: Ring = [[-1.3, 0.86], [1.3, 0.86], [1.3, FACE_FOOT - 0.006], [-1.3, FACE_FOOT - 0.006]];
    m.sweep("headstock", "x", q, e * 7.74, q, e * 8.03);
    const c: Ring = [[-0.98, 0.84], [0.98, 0.84], [0.98, FACE_FOOT - 0.008], [-0.98, FACE_FOOT - 0.008]];
    m.sweep("headstock", "x", c, e * 7.8, c, e * 8.08);
    // the riveted plate round the drawgear
    block(m, "gear", ...x(8.07, 8.1), 0.94, 1.17, -0.27, 0.27);
  });
  for (const s of [1, -1])
    m.scope(s * e < 0 ? "left buffer" : "right buffer", () => {
      const c = s * 0.875, y = 1.02, o = s;
      const base = ngon(10, 0.17, 0, c, y), stem = ngon(10, 0.115, 0, c, y);
      m.sweep("gear", "x", base, e * 8.06, base, e * 8.27);
      m.sweep("steel", "x", stem, e * 8.26, stem, e * 8.5, false);
      // square toward the coupling, round on the outside
      const q: Ring = [[-0.29, -0.17], [-0.25, -0.185], [0.16, -0.185], [0.26, -0.13], [0.31, -0.05], [0.31, 0.05], [0.26, 0.13], [0.16, 0.185], [-0.25, 0.185], [-0.29, 0.17]].map((p): [number, number] => [c + o * p[0]!, y + p[1]!]);
      const head: Ring = o > 0 ? q : [...q].reverse();
      m.sweep("bufferHead", "x", head, e * 8.495, head, e * 8.545);
      m.scope("shunter's handle", () => path("steel", 0.018, [[8.07, 1.3, c - 0.2], [8.24, 1.3, c - 0.2], [8.24, 1.3, c + 0.2], [8.07, 1.3, c + 0.2]]));
      m.scope("hoses", () => {
        block(m, "gear", ...x(8.05, 8.16), 1.1, 1.22, c + s * 0.35 - 0.05, c + s * 0.35 + 0.05);
        path("hose", 0.024, [[8.14, 1.12, s * 1.225], [8.22, 0.9, s * 1.245], [8.26, 0.66, s * 1.22], [8.27, 0.51, s * 1.14], [8.25, 0.46, s * 1.03], [8.21, 0.52, s * 0.92], [8.12, 0.7, s * 0.86], [8.06, 0.88, s * 0.84]]);
        path("hose", 0.026, [[8.1, 1.2, s * 0.44], [8.2, 1.1, s * 0.43], [8.22, 0.86, s * 0.42], [8.16, 0.66, s * 0.5], [8.1, 0.58, s * 0.66]]);
      });
    });
  m.scope("coupling", () => {
    block(m, "steel", ...x(8.08, 8.3), 1.02, 1.1, -0.035, 0.035);
    block(m, "steel", ...x(8.28, 8.36), 1.0, 1.17, -0.04, 0.04);
    for (const z of [-0.06, 0.06]) m.rod("steel", [e * 8.2, 1.06, z], [e * 8.22, 0.72, z], 0.02, 5);
    m.rod("steel", [e * 8.22, 0.76, -0.12], [e * 8.22, 0.76, 0.12], 0.03, 6);
    for (const z of [-0.06, 0.06]) m.rod("steel", [e * 8.22, 0.76, z], [e * 8.2, 0.48, z * 0.6], 0.016, 5);
    m.rod("steel", [e * 8.2, 0.48, -0.06], [e * 8.2, 0.48, 0.06], 0.022, 5);
  });
  m.scope("under the drawgear", () => {
    m.sweep("headstock", "x", [[-0.3, 0.6], [0.3, 0.6], [0.6, 0.845], [-0.6, 0.845]], e * 7.8, [[-0.3, 0.6], [0.3, 0.6], [0.6, 0.845], [-0.6, 0.845]], e * 8.05);
    if (k === "blue") {
      for (const z of [-0.2, 0.2]) m.sweep("headstock", "x", [[z - 0.1, 0.33], [z + 0.1, 0.33], [z + 0.1, 0.605], [z - 0.1, 0.605]], e * 7.9, [[z - 0.1, 0.33], [z + 0.1, 0.33], [z + 0.1, 0.605], [z - 0.1, 0.605]], e * 8.04);
    }
  });
  if (k === "fret") m.scope("snow plough", () => {
    // 467579's snow plough: one plate curving back to both sides
    const c: ReadonlyArray<readonly [number, number, number, number]> = [[-1.34, 7.82, 0.3, 0.7], [-0.9, 8.0, 0.19, 0.6], [-0.45, 8.1, 0.17, 0.58], [0, 8.13, 0.17, 0.58], [0.45, 8.1, 0.17, 0.58], [0.9, 8.0, 0.19, 0.6], [1.34, 7.82, 0.3, 0.7]];
    for (let i = 1; i < c.length; i++) {
      const a = c[i - 1]!, b = c[i]!;
      const p = (t: readonly [number, number, number, number], y: number, back: number): Vec3 => [e * (t[1] - back), y, t[0]];
      const F: Vec3[] = [p(a, a[2], -0.05), p(b, b[2], -0.05), p(b, b[3], 0), p(a, a[3], 0)], B: Vec3[] = [p(a, a[2], 0), p(b, b[2], 0), p(b, b[3], 0.05), p(a, a[3], 0.05)];
      m.facets("plough", [F[0]!, F[1]!, F[2]!, F[0]!, F[2]!, F[3]!], [e, 0, 0]);
      m.facets("plough", [B[0]!, B[1]!, B[2]!, B[0]!, B[2]!, B[3]!], [-e, 0, 0]);
      m.facets("plough", [F[3]!, F[2]!, B[2]!, F[3]!, B[2]!, B[3]!], [0, 1, 0]);
      m.facets("plough", [F[0]!, F[1]!, B[1]!, F[0]!, B[1]!, B[0]!], [0, -1, 0]);
      if (i === 1) m.facets("plough", [F[0]!, F[3]!, B[3]!, F[0]!, B[3]!, B[0]!], [0, 0, -1]);
      if (i === c.length - 1) m.facets("plough", [F[1]!, F[2]!, B[2]!, F[1]!, B[2]!, B[1]!], [0, 0, 1]);
    }
    for (const z of [-0.7, 0.7]) m.sweep("headstock", "x", [[z - 0.05, 0.5], [z + 0.05, 0.5], [z + 0.05, 0.85], [z - 0.05, 0.85]], e * 7.75, [[z - 0.05, 0.5], [z + 0.05, 0.5], [z + 0.05, 0.85], [z - 0.05, 0.85]], e * 7.98);
  });
}

/** The bogies, the underframe with the ladders, the headstocks. */
export function bb67400Gear(m: MeshBuilder, k: Scheme): void {
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e))); });
  underframe(m);
  for (const e of [1, -1]) m.scope(e > 0 ? "front headstock" : "rear headstock", () => headstock(m, e, k));
}
