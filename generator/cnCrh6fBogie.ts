// The CRH6F's bogie as its shallow skirt openings show it (photo-crh6f-0475, -0477): a welded frame
// with drooped side beams, coil springs over the axle boxes, air springs, yaw dampers along the beams,
// disc-braked 0.86 m wheels on a 2.5 m wheelbase. The Fuxing bogie of cnCr450bfCar.ts on smaller wheels.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { BODY } from "./cnCrh6fNose.ts";

export function drawCrh6fBogie(m: MeshBuilder, xc: number): void {
  const N = 16, half = 1.25, r = 0.43, ay = r * Math.cos(Math.PI / N);
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, Math.PI / N, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "wheel", "z", ngon(8, r * 0.42, 0, x, ay), side(s, 0.825, 0.86));
      extrude(m, "brakeDisc", "z", ngon(7, 0.3, 0, x, ay), side(s, 0.2, 0.28));
    }
  });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: top and bottom lines, down between the axles
      const top: Pt[] = [[0, 0.6], [0.5, 0.62], [0.85, 0.86], [half + 0.3, 0.88], [half + 0.42, 0.8]];
      const low: Pt[] = [[0, 0.36], [0.55, 0.38], [0.9, 0.66], [half + 0.3, 0.7], [half + 0.42, 0.68]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => p.map(([x, y]): [number, number] => [xc + e * x, y]);
        const [t, l] = [at(top), at(low)], x = xc + e * half;
        if (e > 0) plate(m, "bogieFrame", t, l, ...side(s, 0.9, 1.06)); else plate(m, "bogieFrame", [...t].reverse(), [...l].reverse(), ...side(s, 0.9, 1.06));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.19, Math.PI / 8, x, ay), side(s, 0.88, 1.1));
          extrude(m, "steel", "z", ngon(8, 0.11, 0, x, ay), side(s, 1.1, 1.13));
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.12], [xc + e * 0.62, 0.56], [xc + e * 0.62, 0.4]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.93, 1.03));
        });
        m.scope("primary suspension", () => {
          m.prism("spring", ngon(8, 0.11, Math.PI / 8, x, s * 0.98), 0.62, 0.72);
          m.rod("damper", [x + e * 0.24, 0.42, s * 1.1], [x + e * 0.24, 0.84, s * 1.1], 0.035, 5);
        });
        // the brake's caliper inside the wheel's rim
        block(m, "spring", ...(e > 0 ? [x - 0.6, x - 0.48] : [x + 0.48, x + 0.6]) as [number, number], 0.4, 0.6, ...side(s, 0.68, 0.88));
      }
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.6, 0.72, s * 1.11], [xc + 0.1, 0.72, s * 1.11], 0.05, 6);
        m.rod("steel", [xc + 0.1, 0.72, s * 1.11], [xc + 0.62, 0.72, s * 1.11], 0.03, 6);
        for (const dx of [-0.6, 0.62]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, 0.56, 0.78, ...side(s, 1.05, 1.16));
      });
    }
    for (const dx of [-0.32, 0.32]) block(m, "bogieFrame", xc + dx - 0.12, xc + dx + 0.12, 0.4, 0.6, -0.95, 0.95);
  });
  m.scope("secondary suspension", () => {
    for (const s of [-1, 1]) {
      m.cap("spring", ngon(8, 0.27, 0, xc, s * 0.85), 0.6, false);
      m.prism("spring", ngon(8, 0.27, 0, xc, s * 0.85), 0.6, 0.7);
      m.loft("rubberSpring", ngon(8, 0.27, 0, xc, s * 0.85), 0.7, ngon(8, 0.31, 0, xc, s * 0.85), 0.85, false);
      m.prism("spring", ngon(8, 0.31, 0, xc, s * 0.85), 0.85, BODY.B - 0.012);
    }
  });
  m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const c = ngon(8, 0.24, 0, xc + e * (half - 0.48), 0.5);
      m.sweep("bogieFrame", "z", c, -0.5, c, 0.45);
      extrude(m, "axleBox", "z", ngon(6, 0.26, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}
