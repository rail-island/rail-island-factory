// The running gear and the pantographs of the NS 1200 (nl1200.ts), measured with the cameras of nl1200Nose.ts on the
// museum's 1201 and on 1205 (assets/ns-1200), metres over the rail and from the middle:
// - axles at 6.98, 4.42 and 2.22 (the outer ones 4.76 apart, unevenly divided), wheels of 1.1 m;
// - the cast frame from 7.47 to 1.73, its top at 0.98, a pedestal on each side of every axle box;
// - equalisers of plate from box to box, dropping to 0.14 in a trough behind the outer axle and ahead of the inner
//   one, a pair of coils 0.23 across standing in each trough (6.46 / 6.18 and 3.35 / 3.05);
// - three brake cylinders a side at 1.1 up with their rods, the driver's step box under the cab door (4.62 - 5.41);
// - the pantographs' knees 1.95 m from their middle at 4.4, joined by a tube across.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { block, plate, side } from "./vehicleParts.ts";

export const PIVOT = 4.6;
/** The axles from the pivot, outward. */
export const AXLES = [2.38, -0.18, -2.38];
export const WHEEL_R = 0.55;
export const FRAME_TOP = 0.98;
const N = 16;
const AY = WHEEL_R * Math.cos(Math.PI / N);

/** A post insulator with one shed. */
function insulator(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  const mid = (y0 + y1) / 2;
  m.prism("insulator", ngon(6, 0.045, 0, x, z), y0, y1, false);
  m.loft("insulator", ngon(8, 0.085, 0, x, z), mid - 0.02, ngon(8, 0.05, 0, x, z), mid + 0.03);
}

/** A coil spring: four turns standing out from a dark core. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number): void {
  const at = (rr: number) => ngon(6, rr, Math.PI / 6, x, z), d = (y1 - y0) / 4;
  m.prism("underframe", at(r * 0.72), y0, y1, false);
  for (let i = 0; i < 4; i++) {
    const y = y0 + (i + 0.5) * d;
    m.loft("spring", at(r * 0.72), y - 0.036, at(r), y - 0.008, false);
    m.loft("spring", at(r), y - 0.008, at(r * 0.72), y + 0.03, false);
  }
}

const pair = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);

/** The bogie under end e. */
function bogie(m: MeshBuilder, e: number, mat: string): void {
  const X = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([x, y]): [number, number] => [e * x, y]);
  const box = (x0: number, x1: number, y0: number, y1: number, s: number, a: number, b: number, mt = mat) => block(m, mt, ...pair(e, x0, x1), y0, y1, ...side(s, a, b));
  const xs = AXLES.map((a) => PIVOT + a);
  for (const [i, ax] of xs.entries())
    m.scope("wheelset", () => {
      const x = e * ax, axle = ngon(8, 0.09, 0, x, AY);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0, false);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, AY), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(14, WHEEL_R * 0.83, 0, x, AY)], 0.005);
        m.scope("axle box", () => {
          sweepZ(m, mat, ngon(8, 0.2, Math.PI / 8, x, AY + 0.02), side(s, 0.9, 1.19));
          sweepZ(m, "boxCover", ngon(8, 0.135, Math.PI / 8, x, AY + 0.02), side(s, 1.17, 1.235));
        });
      }
      const motor = ngon(8, 0.33, 0, x + e * (i === 0 ? -0.62 : i === 1 ? -0.62 : 0.62), AY + 0.04);
      m.sweep("underframe", "z", motor, -0.6, motor, 0.6);
    });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right side" : "left side", () => {
      m.scope("frame", () => {
        // the web, arched over the boxes and deep between them, and its flange
        const top: Array<[number, number]> = [[7.47, FRAME_TOP], [7.3, FRAME_TOP]], bottom: Array<[number, number]> = [[7.47, 0.74], [7.3, 0.72]];
        for (const a of xs) {
          top.push([a + 0.22, FRAME_TOP], [a - 0.22, FRAME_TOP], [a - 0.42, FRAME_TOP]);
          bottom.push([a + 0.22, 0.8], [a - 0.22, 0.8], [a - 0.42, 0.62]);
          if (a > 3) { top.push([a - 1.6, FRAME_TOP]); bottom.push([a - 1.6, 0.62]); }
        }
        // the last arch's end
        top.push([1.73, FRAME_TOP]);
        bottom.push([1.73, 0.74]);
        plate(m, mat, X(top), X(bottom), ...side(s, 0.92, 1.05));
        block(m, mat, ...pair(e, 1.7, 7.5), 0.935, FRAME_TOP + 0.012, ...side(s, 0.9, 1.17));
        // the pedestals, spread at the foot
        for (const a of xs) for (const k of [-1, 1]) sweepZ(m, mat, X([[a + k * 0.2, 0.36], [a + k * 0.36, 0.34], [a + k * 0.38, 0.5], [a + k * 0.33, 0.95], [a + k * 0.2, 0.95]]), side(s, 0.94, 1.13));
      });
      m.scope("equalisers", () => {
        const from = 1.07, to = 1.15;
        plate(m, mat, X([[7.12, 0.67], [6.82, 0.67], [6.68, 0.42], [6.58, 0.31], [5.95, 0.31], [5.65, 0.44], [5.42, 0.67], [4.28, 0.67]]),
          X([[7.12, 0.46], [6.88, 0.42], [6.72, 0.21], [6.52, 0.13], [6.08, 0.13], [5.66, 0.22], [5.34, 0.46], [4.28, 0.46]]), ...side(s, from, to));
        plate(m, mat, X([[4.26, 0.67], [4.14, 0.67], [3.95, 0.44], [3.72, 0.31], [2.95, 0.31], [2.78, 0.42], [2.6, 0.67], [2.08, 0.67]]),
          X([[4.26, 0.46], [4.2, 0.46], [3.92, 0.22], [3.62, 0.13], [3.02, 0.13], [2.72, 0.21], [2.52, 0.42], [2.08, 0.46]]), ...side(s, from, to));
      });
      m.scope("springs", () => {
        for (const [a, b] of [[6.46, 6.18], [3.35, 3.05]] as const) {
          const mid = (a + b) / 2;
          for (const x of [a, b]) coil(m, e * x, s * 1.21, 0.385, 0.8, 0.125);
          // the seats: a cast cap under the frame, a pan on its wedge in the trough
          box(mid - 0.3, mid + 0.3, 0.8, 0.9, s, 1.04, 1.33);
          box(mid - 0.29, mid + 0.29, 0.335, 0.385, s, 1.06, 1.33);
          sweepZ(m, mat, X([[mid - 0.1, 0.34], [mid, 0.2], [mid + 0.1, 0.34]]), side(s, 1.14, 1.27));
        }
        // the friction dampers beside them
        for (const [x0, x1] of [[5.62, 5.96], [3.62, 3.9]] as const) box(x0, x1, 0.5, 0.6, s, 1.13, 1.27);
      });
      m.scope("brake gear", () => {
        // [the cylinder's outer and inner end, the rod's end]
        for (const [a, b, r, y] of [[7.35, 6.82, 6.2, 1.1], [3.94, 4.52, 5.15, 1.115], [1.72, 2.12, 2.85, 1.11]] as const) {
          const z = s * 1.22, k = Math.sign(b - a), q = (rr: number) => ngon(7, rr, Math.PI / 14, z, y);
          m.sweep("cylinder", "x", q(0.11), e * a, q(0.11), e * (b - k * 0.12));
          m.sweep("cylinder", "x", q(0.13), e * (b - k * 0.12), q(0.13), e * (b - k * 0.05));
          m.sweep("cylinder", "x", q(0.075), e * (b - k * 0.05), q(0.045), e * (b + k * 0.12), false);
          m.rod("steel", [e * (b + k * 0.1), y, z], [e * r, y - 0.01, z], 0.025, 4, false);
          // its lever down to the brake rod, its hose
          box(r - 0.035, r + 0.035, 0.72, y + 0.05, s, 1.17, 1.21);
          m.rod("cylinder", [e * (a + k * 0.02), y, z], [e * (a - k * 0.09), y - 0.08, z], 0.014, 4, false);
          m.rod("cylinder", [e * (a - k * 0.09), y - 0.08, z], [e * (a + k * 0.06), 0.9, z], 0.014, 4, false);
        }
        for (const [a, b] of [[7.2, 5.44], [4.58, 1.9]] as const) m.rod(mat, [e * a, 0.9, s * 1.265], [e * b, 0.94, s * 1.265], 0.017, 4, false);
      });
      m.scope("step box", () => {
        // two plates carrying two treads under the cab door
        for (const [x, d] of [[5.38, 0.03], [4.6, 0.03]] as const) {
          const q: Ring = ([[1.06, 0.4], [1.3, 0.35], [1.385, 0.42], [1.385, 0.84], [1.28, 0.93], [1.06, 0.93]] as const).map(([z, y]): [number, number] => [s * z, y]);
          m.sweep(mat, "x", q, e * x, q, e * (x + d));
        }
        box(4.61, 5.4, 0.36, 0.385, s, 1.08, 1.375);
        box(4.61, 5.4, 0.8, 0.825, s, 1.08, 1.375);
      });
    });
  m.scope("transoms", () => {
    for (const x of [7.4, 5.62, 3.42, 1.8]) block(m, mat, ...pair(e, x - 0.09, x + 0.09), 0.66, 0.92, -0.93, 0.93);
    block(m, mat, ...pair(e, 4.3, 4.95), 0.86, 1.2, -0.7, 0.7);
  });
}

export function ns1200Bogies(m: MeshBuilder, mat: string): void {
  for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e, mat)));
}

// --- the pantographs ---------------------------------------------------------------------------

const PANTO_X = 4.4, BASE = 4.28, ARM = 1.54, FOOT = 0.42;

function pantographAt(m: MeshBuilder, xc: number, lift: number): void {
  const h = 0.2 + (RAIL_COLLECTOR_TOP - 0.05 - BASE - 0.2) * lift, w = FOOT + Math.sqrt(ARM * ARM - (h / 2) * (h / 2)), top = BASE + h, knee = BASE + h / 2;
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const x = xc + k * w;
      m.rod("pantograph", [x, knee, -0.8], [x, knee, 0.8], 0.032, 6);
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + k * FOOT, BASE, s * 0.5], [x, knee, s * 0.68], 0.028, 5, false);
        m.rod("pantograph", [xc + k * FOOT, top, s * 0.4], [x, knee, s * 0.68], 0.02, 5, false);
        m.rod("pantograph", [xc + k * FOOT, top, s * 0.4], [x, knee, -s * 0.5], 0.014, 4, false);
      }
    }
  });
  m.scope("head", () => {
    for (const d of [-0.16, 0.16]) {
      block(m, "carbon", xc + d - 0.035, xc + d + 0.035, top, top + 0.05, -0.62, 0.62);
      for (const s of [-1, 1]) {
        m.rod("pantograph", [xc + d, top + 0.02, s * 0.61], [xc + d, top - 0.03, s * 0.78], 0.02, 5);
        m.rod("pantograph", [xc + d, top - 0.03, s * 0.78], [xc + d, top - 0.15, s * 0.92], 0.02, 5);
      }
    }
    for (const s of [-1, 1]) block(m, "pantograph", xc - FOOT - 0.02, xc + FOOT + 0.02, top - 0.035, top - 0.005, s * 0.4 - 0.02, s * 0.4 + 0.02);
  });
}

/** Both pantographs on their frames, the rear one raised. */
export function ns1200Pantographs(m: MeshBuilder, roof: number): void {
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        const xc = e * PANTO_X;
        m.scope("base", () => {
          for (const s of [-1, 1]) block(m, "pantograph", xc - 0.95, xc + 0.95, BASE - 0.05, BASE - 0.005, s * 0.5 - 0.035, s * 0.5 + 0.035);
          for (const k of [-1, 1]) {
            m.rod("pantograph", [xc + k * FOOT, BASE, -0.56], [xc + k * FOOT, BASE, 0.56], 0.04, 6);
            block(m, "pantograph", xc + k * 0.9 - 0.03, xc + k * 0.9 + 0.03, BASE - 0.045, BASE - 0.01, -0.47, 0.47);
          }
          // the raising springs and the drive between the shafts
          for (const s of [-1, 1]) m.rod("spring", [xc - 0.36, BASE + 0.02, s * 0.2], [xc + 0.36, BASE + 0.02, s * 0.2], 0.045, 7);
          block(m, "pantograph", xc - 0.2, xc + 0.2, roof - 0.01, BASE - 0.04, -0.12, 0.12);
        });
        m.scope("insulators", () => { for (const k of [-1, 1]) for (const s of [-1, 1]) insulator(m, xc + k * 0.8, s * 0.5, roof - 0.07, BASE - 0.05); });
        if (e < 0) liftable(m, "pantograph", (mm, lift) => pantographAt(mm, xc, lift));
        else pantographAt(m, xc, 0);
      });
  });
}

/** The contact line's lead between the pantographs, along one shoulder of the roof on low posts, and pipes along both. */
export function ns1200RoofLine(m: MeshBuilder, roof: number): void {
  m.scope("roof line", () => {
    const pts: Vec3[] = [[-3.85, BASE - 0.02, 0.45], [-3.2, roof + 0.16, 0.45], [3.2, roof + 0.16, 0.45], [3.85, BASE - 0.02, 0.45]];
    for (let i = 1; i < pts.length; i++) m.rod("lead", pts[i - 1]!, pts[i]!, 0.02, 5, false);
    for (const x of [-3, -1, 1, 3]) insulator(m, x, 0.45, roof - 0.04, roof + 0.15);
    for (const s of [-1, 1]) {
      m.rod("lead", [-6.1, 3.99, s * 0.82], [6.1, 3.99, s * 0.82], 0.028, 5);
      for (let i = -6; i <= 6; i += 2) block(m, "lead", i - 0.025, i + 0.025, 3.92, 4.03, ...side(s, 0.77, 0.87));
    }
  });
  m.scope("whistles", () => {
    for (const e of [-1, 1]) { m.prism("lead", ngon(8, 0.05, 0, e * 6.05, 0), roof - 0.02, roof + 0.08); m.prism("lead", ngon(8, 0.085, 0, e * 6.05, 0), roof + 0.07, roof + 0.15); }
  });
}
