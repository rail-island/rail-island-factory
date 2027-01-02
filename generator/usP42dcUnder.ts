// The GE P42DC's running gear (usP42dc.ts; docs/models/us-carbodies.md): two GE bolsterless
// trucks on 40 in wheels, 9 ft wheelbase, 43 ft 2.5 in apart, the reservoirs under the tank,
// the vented boxes beside the trucks and the ladders under the doors. The truck was measured
// on a square-on photograph at 304 px/m (assets/ge-p42dc/photo-p42dc-truck.jpg).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { P42_FOOT, p42X } from "./usP42dcShell.ts";

/** The truck centres behind the nose's tip. */
export const P42_TRUCKS: readonly number[] = [3.9, 17.07];
const R = 0.508, AXLE = 1.3715, N = 18; // stands on a flat
const AY = R * Math.cos(Math.PI / N);

/** Half the side frame, centre outward: [from the truck's centre, bottom, top]. */
const FRAME: ReadonlyArray<readonly [number, number, number]> = [[0, 0.623, 1.067], [0.45, 0.623, 1.067], [0.87, 0.886, 1.067], [1.62, 0.886, 1.067], [1.77, 0.93, 1.02]];

/** A coil spring as one turned column. */
function coil(m: MeshBuilder, x: number, z: number): void {
  const r = [0.122, 0.092, 0.122, 0.092, 0.122];
  for (let i = 0; i + 1 < r.length; i++) m.loft("springSteel", ngon(7, r[i]!, 0, x, z), 0.57 + i * 0.08, ngon(7, r[i + 1]!, 0, x, z), 0.57 + (i + 1) * 0.08);
}

/** A truck at model x; `e` the end its yaw damper points to. */
function truck(m: MeshBuilder, x: number, e: number): void {
  m.bogie(() => {
    for (const dx of [-AXLE, AXLE])
      m.scope("wheelset", () => {
        const axle = ngon(8, 0.09, 0, x + dx, AY);
        m.sweep("steel", "z", axle, -0.9, axle, 0.9);
        for (const s of [-1, 1]) {
          extrude(m, "wheelRim", "z", ngon(N, R, 0, x + dx, AY), side(s, 0.665, 0.8));
          extrude(m, "truckDark", "z", ngon(12, R * 0.86, 0, x + dx, AY), side(s, 0.8, 0.812));
        }
      });
    m.scope("side frames", () => {
      for (const s of [-1, 1]) for (const d of [-1, 1]) plate(m, "truckGrey", FRAME.map(([a, , t]) => [x + d * a, t]), FRAME.map(([a, b]) => [x + d * a, b]), ...side(s, 0.97, 1.1));
      for (const s of [-1, 1]) {
        // the builder's plates on the beam
        block(m, "sash", x - e * 0.62 - 0.05, x - e * 0.62 + 0.05, 0.9, 1.0, ...side(s, 1.1, 1.108));
        block(m, "truckBox", x - e * 0.36 - 0.05, x - e * 0.36 + 0.05, 0.8, 0.9, ...side(s, 1.1, 1.13));
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) for (const dx of [-AXLE, AXLE]) {
        const c = x + dx;
        m.sweep("truckGrey", "z", [[c - 0.42, 0.47], [c - 0.2, 0.3], [c + 0.2, 0.3], [c + 0.42, 0.47], [c + 0.42, 0.56], [c + 0.16, 0.74], [c - 0.16, 0.74], [c - 0.42, 0.56]], side(s, 0.84, 1.08)[0], [[c - 0.42, 0.47], [c - 0.2, 0.3], [c + 0.2, 0.3], [c + 0.42, 0.47], [c + 0.42, 0.56], [c + 0.16, 0.74], [c - 0.16, 0.74], [c - 0.42, 0.56]], side(s, 0.84, 1.08)[1]);
        extrude(m, "truckBox", "z", ngon(12, 0.19, 0, c, AY), side(s, 1.08, 1.13));
        extrude(m, "wheelRim", "z", ngon(8, 0.085, 0, c, AY), side(s, 1.13, 1.142));
        for (const o of [-0.285, 0.285]) { coil(m, c + o, s * 0.99); block(m, "truckBox", c + o - 0.13, c + o + 0.13, 0.545, 0.575, ...side(s, 0.86, 1.12)); }
        // the upright damper over the box
        m.rod("truckBox", [c, 0.72, s * 1.15], [c, 0.92, s * 1.15], 0.055, 6);
        m.rod("truckGrey", [c, 0.92, s * 1.15], [c, 1.1, s * 1.15], 0.038, 5);
        block(m, "truckGrey", c - 0.07, c + 0.07, 1.06, 1.12, ...side(s, 1.05, 1.21));
      }
    });
    m.scope("centre", () => {
      for (const s of [-1, 1]) {
        // the box the traction rods meet at, its rods to both axle boxes
        block(m, "truckGrey", x - 0.24, x + 0.24, 0.278, 0.59, ...side(s, 0.92, 1.1));
        block(m, "truckBox", x - 0.17, x + 0.17, 0.33, 0.54, ...side(s, 1.1, 1.125));
        for (const d of [-1, 1]) m.rod("truckBox", [x + d * 0.24, 0.42, s * 1.02], [x + d * (AXLE - 0.36), 0.47, s * 1.02], 0.035, 6);
        // the body's damper in its bracket, the yaw damper along the beam
        for (const d of [-0.11, 0.11]) block(m, "truckGrey", x + d - 0.025, x + d + 0.025, 0.58, 1.03, ...side(s, 1.1, 1.24));
        m.rod("truckBox", [x, 0.62, s * 1.18], [x, 1.02, s * 1.18], 0.06, 6);
        m.rod("truckBox", [x + e * 0.2, 0.9, s * 1.19], [x + e * 0.72, 0.95, s * 1.19], 0.055, 6);
        m.rod("wheelRim", [x + e * 0.72, 0.95, s * 1.19], [x + e * 1.05, 0.98, s * 1.19], 0.03, 5);
        block(m, "truckGrey", x + e * 1.05 - 0.06, x + e * 1.05 + 0.06, 0.92, 1.06, ...side(s, 1.1, 1.24));
      }
      for (const d of [-0.42, 0.42]) block(m, "truckDark", x + d - 0.14, x + d + 0.14, 0.64, 1.0, -0.97, 0.97);
      block(m, "truckDark", x - 0.3, x + 0.3, 0.5, 1.15, -0.3, 0.3);
      // the traction motors hung on the axles, the frame's ends
      for (const d of [-1, 1]) { block(m, "truckDark", x + d * 0.93 - 0.36, x + d * 0.93 + 0.36, 0.2, 0.86, -0.6, 0.6); block(m, "truckDark", x + d * 1.69 - 0.05, x + d * 1.69 + 0.05, 0.9, 1.02, -0.97, 0.97); }
    });
    m.scope("brakes", () => {
      for (const s of [-1, 1]) for (const d of [-1, 1]) {
        block(m, "truckBox", x + d * 0.79 - 0.05, x + d * 0.79 + 0.05, 0.34, 0.7, ...side(s, 0.67, 0.8));
        // the sand pipe's bracket before the outer wheel's tread
        m.rod("truckBox", [x + d * 1.76, 0.94, s * 0.9], [x + d * 1.97, 0.3, s * 0.75], 0.022, 5);
      }
    });
  });
}

/** The side ladders: [stile, stile, rungs]. */
export const P42_LADDERS: ReadonlyArray<{ d: readonly [number, number]; rungs: readonly number[] }> = [{ d: [3.17, 3.6], rungs: [1.045, 0.748, 0.435] }, { d: [19.44, 19.84], rungs: [0.96, 0.7, 0.435] }];

export function drawP42Under(m: MeshBuilder): void {
  const X = p42X;
  m.scope("front truck", () => truck(m, X(P42_TRUCKS[0]!), -1));
  m.scope("rear truck", () => truck(m, X(P42_TRUCKS[1]!), 1));
  m.scope("reservoirs", () => {
    for (const s of [1, -1]) {
      const at = (x: number, r: number): [number, Array<[number, number]>] => [x, ngon(10, r, 0, s * 1.14, 0.47)];
      const [x0, q0] = at(X(12.53), 0.12), [x1, q1] = at(X(12.45), 0.178), [x2, q2] = at(X(10.05), 0.178), [x3, q3] = at(X(9.97), 0.12);
      m.sweep("tankGrey", "x", q0, x0, q1, x1);
      m.sweep("tankGrey", "x", q1, x1, q2, x2);
      m.sweep("tankGrey", "x", q2, x2, q3, x3);
      for (const d of [10.3, 12.2]) { const q = ngon(10, 0.186, 0, s * 1.14, 0.47); m.sweep("truckDark", "x", q, X(d) - 0.025, q, X(d) + 0.025); block(m, "truckDark", X(d) - 0.03, X(d) + 0.03, 0.62, 0.79, ...side(s, 1.1, 1.18)); }
      m.rod("truckBox", [X(12.5), 0.52, s * 1.14], [X(13.8), 0.62, s * 1.1], 0.022, 5);
      m.rod("truckBox", [X(10.0), 0.52, s * 1.14], [X(9.4), 0.79, s * 1.1], 0.022, 5);
    }
  });
  m.scope("boxes", () => {
    for (const s of [1, -1]) {
      // the vented box ahead of the rear truck, its lower front corner cut away
      const q: Array<[number, number]> = [[X(14.84), 0.24], [X(14.05), 0.24], [X(13.74), 0.6], [X(13.74), 0.84], [X(14.5), 1.18], [X(14.84), 1.18]];
      const [z0, z1] = side(s, 0.86, 1.4);
      m.sweep("tankGrey", "z", q, z0, q, z1);
      for (let i = 0; i < 5; i++) block(m, "truckDark", X(14.62), X(14.2), 0.72 + i * 0.05, 0.742 + i * 0.05, ...side(s, 1.4, 1.408));
      block(m, "tankGrey", X(6.66), X(6.32), 0.42, 1.0, ...side(s, 1.0, 1.36));
      block(m, "truckDark", X(6.55), X(6.42), 1.0, 1.18, ...side(s, 1.0, 1.3));
    }
    // the draft gear's frame under the rear
    block(m, "truckDark", X(20.38), X(19.3), 0.72, P42_FOOT, -0.62, 0.62);
  });
  m.scope("ladders", () => {
    for (const s of [1, -1]) for (const l of P42_LADDERS) {
      for (const d of l.d) block(m, "ladder", X(d) - 0.022, X(d) + 0.022, l.rungs[2]! - 0.04, P42_FOOT + 0.02, ...side(s, 1.45, 1.515));
      for (const y of l.rungs) { block(m, "truckDark", X(l.d[1]), X(l.d[0]), y - 0.03, y, ...side(s, 1.36, 1.515)); block(m, "treadPale", X(l.d[1]) + 0.02, X(l.d[0]) - 0.02, y - 0.026, y + 0.004, ...side(s, 1.5, 1.528)); }
    }
  });
}
