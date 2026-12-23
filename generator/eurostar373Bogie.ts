// The Eurostar e300's bogies: the wheels 920 mm on a 3 m wheelbase, a welded frame outside them with coil
// springs over the axle boxes, the tall dampers and the pair of big coil springs that carry a car's end,
// the dampers' brackets on the body over the frame (yellow in the original scheme, grey in the 2011 one).
// 3308, 3104 and 3211 in assets/eurostar-373/.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Ring } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";

export const BOGIE = { half: 1.5, r: 0.46 } as const;
/** How far a skirt's opening reaches from the bogie's centre (the series kit's rule). */
export const REACH = BOGIE.half + BOGIE.r + 0.25;

function wheelsets(m: MeshBuilder, xc: number, discs: boolean): void {
  // a corner of the polygon stands on the rail
  const N = 16, { half, r } = BOGIE, ay = r;
  for (const dx of [-half, half]) m.scope("wheelset", () => {
    const x = xc + dx, axle = ngon(6, 0.09, 0, x, ay);
    m.sweep("steel", "z", axle, -0.95, axle, 0.95);
    for (const s of [-1, 1]) {
      extrude(m, "tread", "z", ngon(N, r, 0, x, ay), side(s, 0.665, 0.8));
      extrude(m, "brakeDisc", "z", ngon(10, r * 0.8, 0, x, ay), side(s, 0.8, 0.825));
      extrude(m, "axleBox", "z", ngon(6, r * 0.4, 0, x, ay), side(s, 0.825, 0.88));
      if (discs) extrude(m, "brakeDisc", "z", ngon(10, 0.32, 0, x, ay), side(s, 0.24, 0.34));
    }
  });
}

/** An upright coil spring, n-sided: its dark core and the turns round it. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number, n: number): void {
  m.prism("springCore", ngon(n, r * 0.72, 0, x, z), y0, y1);
  const p = (y1 - y0) / turns;
  for (let k = 0; k < turns; k++) {
    // a turn seen from the side: out to its middle and in again
    m.loft("spring", ngon(n, r * 0.72, 0, x, z), y0 + (k + 0.1) * p, ngon(n, r, 0, x, z), y0 + (k + 0.5) * p, false);
    m.loft("spring", ngon(n, r, 0, x, z), y0 + (k + 0.5) * p, ngon(n, r * 0.72, 0, x, z), y0 + (k + 0.9) * p, false);
  }
}

function frame(m: MeshBuilder, xc: number, motored: boolean): void {
  const { half, r } = BOGIE, ay = r;
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // half the beam from its middle out: low between the axles, over the axle boxes at the ends
      const top: Pt[] = [[0, 0.62], [0.62, 0.64], [1.0, 0.86], [half + 0.3, 0.88], [half + 0.5, 0.8]];
      const low: Pt[] = [[0, 0.33], [0.62, 0.35], [1.04, 0.64], [half + 0.3, 0.7], [half + 0.5, 0.66]];
      for (const e of [-1, 1]) {
        const at = (p: readonly Pt[]): Ring => { const q = p.map(([x, y]): [number, number] => [xc + e * x, y]); return e > 0 ? q : [...q].reverse(); };
        const x = xc + e * half;
        plate(m, "bogieFrame", at(top), at(low), ...side(s, 0.92, 1.12));
        m.scope("axle box", () => {
          extrude(m, "axleBox", "z", ngon(8, 0.2, Math.PI / 8, x, ay), side(s, 0.88, 1.17));
          extrude(m, "steel", "z", ngon(6, 0.11, 0, x, ay), side(s, 1.17, 1.2));
          // the link from the box back to the frame
          const arm: Ring = [[x - e * 0.05, ay - 0.12], [x - e * 0.05, ay + 0.12], [xc + e * 0.68, 0.56], [xc + e * 0.68, 0.38]];
          extrude(m, "axleBox", "z", e > 0 ? arm : [...arm].reverse(), side(s, 0.96, 1.08));
        });
        coil(m, x, s * 1.03, 0.62, 0.98, 0.15, 3, 6);
        // the upright damper at the bogie's end
        m.rod("damper", [x + e * 0.36, 0.34, s * 1.17], [x + e * 0.36, 0.72, s * 1.17], 0.055, 6);
        m.rod("steel", [x + e * 0.36, 0.72, s * 1.17], [x + e * 0.36, 0.98, s * 1.17], 0.035, 4);
        // the brake's cylinder and hanger inside the wheel's rim
        const c0 = x - e * 0.62, c1 = x - e * 0.47;
        block(m, "springCore", Math.min(c0, c1), Math.max(c0, c1), 0.36, 0.64, ...side(s, 0.67, 0.9));
      }
      m.scope("secondary suspension", () => {
        for (const e of [-1, 1]) coil(m, xc + e * 0.27, s * 1.03, 0.62, 1.08, 0.19, 3, 8);
      });
      m.scope("yaw damper", () => {
        m.rod("damper", [xc - 0.95, 0.5, s * 1.2], [xc - 0.1, 0.5, s * 1.2], 0.06, 6);
        m.rod("steel", [xc - 0.1, 0.5, s * 1.2], [xc + 0.62, 0.5, s * 1.2], 0.034, 4);
        for (const dx of [-0.95, 0.62]) block(m, "bogieFrame", xc + dx - 0.05, xc + dx + 0.05, 0.4, 0.6, ...side(s, 1.1, 1.25));
      });
    }
    for (const dx of [-0.36, 0.36]) block(m, "bogieFrame", xc + dx - 0.15, xc + dx + 0.15, 0.36, 0.62, -0.95, 0.95);
  });
  if (motored) m.scope("motors", () => {
    for (const e of [-1, 1]) {
      const q = ngon(8, 0.27, 0, xc + e * (half - 0.56), 0.52);
      m.sweep("bogieFrame", "z", q, -0.5, q, 0.45);
      extrude(m, "axleBox", "z", ngon(6, 0.28, 0, xc + e * half, ay), [0.36, 0.5]);
    }
  });
}

/** The dampers' brackets on the body's side over the frame, each with its damper's rod down to the frame. */
function brackets(m: MeshBuilder, xc: number, at: readonly number[]): void {
  m.scope("damper brackets", () => {
    for (const s of [-1, 1]) for (const dx of at) {
      const x = xc + dx;
      m.slab("bracket", [[x - 0.13, 0.98, s * 1.2], [x + 0.13, 0.98, s * 1.2], [x + 0.13, 1.12, s * 1.2], [x + 0.06, 1.2, s * 1.2], [x - 0.06, 1.2, s * 1.2], [x - 0.13, 1.12, s * 1.2]], [0, 0, s * 0.205]);
      m.rod("damper", [x, 0.98, s * 1.36], [x, 0.66, s * 1.32], 0.05, 6);
      m.rod("steel", [x, 0.66, s * 1.32], [x, 0.42, s * 1.24], 0.03, 4);
    }
  });
}

/** A car's own bogie: a power car's, and the motored one under a trailer's end beside it. */
export function drawBogie(m: MeshBuilder, xc: number): void {
  wheelsets(m, xc, false);
  frame(m, xc, true);
  brackets(m, xc, [-0.72, 0.72]);
}
/** The bogie under a joint, carrying the ends of both trailers. */
export function drawJacobsBogie(m: MeshBuilder, xc: number): void {
  wheelsets(m, xc, true);
  frame(m, xc, false);
  brackets(m, xc, [-0.72, 0.72]);
}
