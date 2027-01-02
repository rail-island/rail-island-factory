// The running gear of the SBB IC 2000 (sbbIc2000.ts). The bogie has its bearings inside the wheels, so the
// plain wheel discs show; between them hangs a deep dished trough, its foot 0.13 over the rail; the yaw
// damper runs from a bracket on the body's well to a block over the trough. Read at 73 px/m on the
// AD 86-94 029-0 (Brig) and on the A 16-94 082-4 (Visp); 20.00 m between the centres is lettered on the cars.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { IC_FLOOR } from "./sbbIc2000Shell.ts";

export const IC_BOGIE = 10;
const R = 0.46, AXLE = 1.25, N = 20;
/** Each wheel stands on a flat. */
const AY = R * Math.cos(Math.PI / N);

/** The trough between the wheels, along the car from the bogie's centre (+ toward the car's end). */
const TROUGH: readonly Pt[] = [[-0.86, 0.55], [-0.72, 0.33], [-0.56, 0.17], [-0.46, 0.13], [0.06, 0.13], [0.22, 0.19], [0.44, 0.42], [0.58, 0.58], [0.5, 0.64], [-0.8, 0.64]];

/** A bogie at model x; `q` points to the car's nearer end. */
function bogie(m: MeshBuilder, x: number, q: number): void {
  const at = (a: number): number => x + q * a;
  const ring = (pts: readonly Pt[]): Pt[] => pts.map(([a, y]): Pt => [at(a), y]);
  m.bogie(() => {
    for (const k of [-1, 1])
      m.scope("wheelset", () => {
        const c = at(k * AXLE);
        const axle = ngon(8, 0.09, 0, c, AY);
        m.sweep("icGear", "z", axle, -0.67, axle, 0.67);
        for (const s of [-1, 1]) {
          extrude(m, "icTyre", "z", ngon(N, R, Math.PI / N, c, AY), side(s, 0.665, 0.8));
          extrude(m, "icWheel", "z", ngon(16, R * 0.84, 0, c, AY), side(s, 0.79, 0.812));
          extrude(m, "icGear", "z", ngon(10, 0.11, 0, c, AY), side(s, 0.8, 0.85));
        }
        // the brake discs on the axle
        for (const z of [-0.3, 0.3]) extrude(m, "icDisc", "z", ngon(14, 0.31, 0, c, AY), [z - 0.05, z + 0.05]);
      });
    for (const s of [-1, 1]) {
      m.scope("trough", () => {
        extrude(m, "icTrough", "z", ring(TROUGH), side(s, 0.72, 1.06));
        // its upper edge's flange and the seam of its cover
        block(m, "icGear", Math.min(at(-0.84), at(0.56)), Math.max(at(-0.84), at(0.56)), 0.64, 0.68, ...side(s, 0.7, 1.09));
        extrude(m, "icGear", "z", ngon(10, 0.085, 0, at(-0.5), 0.32), side(s, 1.05, 1.075));
      });
      m.scope("frame", () => {
        // the inner frame over both axles, the bearings' boxes, the air spring under the floor
        block(m, "icGear", x - 1.6, x + 1.6, 0.62, 0.8, ...side(s, 0.44, 0.62));
        for (const k of [-1, 1]) block(m, "icGear", at(k * AXLE) - 0.15, at(k * AXLE) + 0.15, AY - 0.16, 0.63, ...side(s, 0.42, 0.63));
        const spring = ngon(14, 0.27, 0, x, s * 0.82);
        m.loft("icRollDark", spring, 0.68, spring, IC_FLOOR - 0.005);
        // the sensor and earthing units on the axles' ends
        extrude(m, "icGear", "z", ngon(10, 0.15, 0, at(AXLE - 0.28), AY - 0.02), side(s, 0.83, 0.98));
        extrude(m, "icGear", "z", ngon(10, 0.1, 0, at(-AXLE - 0.1), AY + 0.06), side(s, 0.84, 0.96));
        block(m, "icGear", Math.min(at(0.66), at(0.86)), Math.max(at(0.66), at(0.86)), 0.28, 0.62, ...side(s, 0.72, 0.94));
      });
      m.scope("yaw damper", () => {
        const z = s * 1.17;
        m.rod("icDamper", [at(-1.6), 0.83, z], [at(-1.38), 0.76, z], 0.075, 8);
        m.rod("icDamper", [at(-1.38), 0.76, z], [at(-0.7), 0.56, z], 0.058, 8);
        m.rod("icSteel", [at(-0.7), 0.56, z], [at(-0.3), 0.45, z], 0.035, 6);
        block(m, "icDamper", Math.min(at(-0.38), at(-0.12)), Math.max(at(-0.38), at(-0.12)), 0.38, 0.7, ...side(s, 1.03, 1.25));
        m.rod("icGear", [at(-0.14), 0.62, z], [at(0.3), 0.52, z], 0.028, 5);
      });
      m.scope("track brake", () => block(m, "icTyre", x - 0.5, x + 0.5, 0.07, 0.2, ...side(s, 0.665, 0.72)));
    }
    m.scope("transom", () => {
      block(m, "icGear", x - 0.36, x + 0.36, 0.5, 0.84, -0.7, 0.7);
      block(m, "icGear", x - 0.85, x + 0.85, 0.66, 0.86, -0.42, 0.42);
      for (const k of [-1, 1]) block(m, "icGear", x + k * 1.66 - 0.06, x + k * 1.66 + 0.06, 0.64, 0.78, -0.62, 0.62);
    });
  });
}

/** Everything under the body. */
export function icUnder(m: MeshBuilder): void {
  m.scope("front bogie", () => bogie(m, IC_BOGIE, 1));
  m.scope("rear bogie", () => bogie(m, -IC_BOGIE, -1));
  m.scope("underframe", () => {
    for (const e of [1, -1])
      for (const s of [1, -1]) {
        // the damper's bracket on the body, the equipment boxes behind the corner's aprons
        const X = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
        block(m, "icDamper", ...X(8.28, 8.48), 0.74, IC_FLOOR, ...side(s, 1.05, 1.26));
        block(m, "icUnder", ...X(11.92, 12.66), 0.6, IC_FLOOR, ...side(s, 0.92, 1.28));
      }
  });
}
