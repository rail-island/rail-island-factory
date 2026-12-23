// The EMD F40PH's running gear (usF40ph.ts; docs/models/us-carbodies.md): two Blomberg
// trucks on 40 in wheels, 9 ft wheelbase, 33 ft apart, the fuel tank with the locker and the
// air filters behind it, the sill beams and the hanging steps. The truck's side frame is
// traced from a square-on photograph (assets/emd-f40ph, the MBTA F40PH's truck) at 243 px/m.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { F40_FOOT, F40_W } from "./usF40phNose.ts";

/** The truck centres behind the nose tip. */
export const F40_TRUCKS: readonly number[] = [3.52, 13.58];
const R = 0.508, AXLE = 1.3715, N = 20;
const AY = R * Math.cos(Math.PI / N);

/** Half the side frame, centre outward: [from the truck's centre, bottom, top]. */
const FRAME: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0.72, 1.05], [0.36, 0.72, 1.06], [0.62, 0.7, 1.08], [0.8, 0.62, 1.09], [0.92, 0.46, 1.1], [1.0, 0.2, 1.1], [1.17, 0.2, 1.11],
  [1.19, 0.76, 1.11], [1.55, 0.76, 1.11], [1.57, 0.2, 1.11], [1.73, 0.2, 1.1], [1.79, 0.55, 1.03], [1.86, 0.68, 0.96], [2.04, 0.74, 0.91],
];

/** A Blomberg truck at model x; `e` the end its brake cylinder leads on. */
function blomberg(m: MeshBuilder, x: number, e: number): void {
  m.bogie(() => {
    for (const dx of [-AXLE, AXLE])
      m.scope("wheelset", () => {
        const axle = ngon(8, 0.085, 0, x + dx, AY);
        m.sweep("steel", "z", axle, -0.9, axle, 0.9);
        for (const s of [-1, 1]) {
          extrude(m, "wheelRim", "z", ngon(N, R, Math.PI / N, x + dx, AY), side(s, 0.665, 0.8));
          extrude(m, "truckDark", "z", ngon(16, R * 0.84, 0, x + dx, AY), side(s, 0.8, 0.815));
          extrude(m, "truckIron", "z", ngon(10, 0.16, 0, x + dx, AY), side(s, 0.815, 0.86));
        }
      });
    m.scope("side frames", () => {
      for (const s of [-1, 1]) for (const d of [-1, 1]) {
        plate(m, "truckIron", FRAME.map(([a, , t]) => [x + d * a, t]), FRAME.map(([a, b]) => [x + d * a, b]), ...side(s, 0.96, 1.12));
        // the shelf over the box, the strap under the pedestal's legs
        block(m, "truckIron", x + d * AXLE - 0.44, x + d * AXLE + 0.42, 0.81, 0.86, ...side(s, 1.12, 1.17));
        block(m, "truckBox", x + d * AXLE - 0.38, x + d * AXLE + 0.37, 0.165, 0.2, ...side(s, 0.98, 1.13));
        // the liners beside the box
        for (const o of [-0.27, 0.27]) block(m, "truckBox", x + d * AXLE + o - 0.045, x + d * AXLE + o + 0.045, 0.26, 0.66, ...side(s, 1.12, 1.14));
      }
    });
    m.scope("journals", () => {
      for (const s of [-1, 1]) for (const dx of [-AXLE, AXLE]) {
        block(m, "truckDark", x + dx - 0.18, x + dx + 0.18, 0.3, 0.72, ...side(s, 0.82, 1.1));
        extrude(m, "truckBox", "z", ngon(12, 0.15, Math.PI / 12, x + dx, AY), side(s, 1.1, 1.17));
        extrude(m, "wheelRim", "z", ngon(8, 0.055, Math.PI / 8, x + dx, AY), side(s, 1.17, 1.185));
        // the rubber springs on the box
        for (const o of [-0.09, 0.09]) block(m, "hoseRubber", x + dx + o - 0.075, x + dx + o + 0.075, 0.72, 0.76, ...side(s, 0.98, 1.13));
      }
    });
    m.scope("swing hangers", () => {
      for (const s of [-1, 1]) {
        for (const d of [-1, 1]) {
          block(m, "truckIron", x + d * 0.38 - 0.035, x + d * 0.38 + 0.035, 0.26, 1.08, ...side(s, 1.17, 1.25));
          block(m, "truckBox", x + d * 0.38 - 0.08, x + d * 0.38 + 0.08, 1.0, 1.13, ...side(s, 1.12, 1.27));
        }
        block(m, "truckIron", x - 0.415, x + 0.415, 0.19, 0.26, ...side(s, 1.02, 1.25));
        // the rubber and steel pack the body stands on
        for (const [k, w] of [0.3, 0.29, 0.27, 0.26].entries()) block(m, k % 2 ? "truckBox" : "hoseRubber", x - w, x + w, 0.29 + k * 0.095, 0.37 + k * 0.095, ...side(s, 1.0, 1.2 - k * 0.015));
      }
    });
    m.scope("transoms", () => {
      for (const d of [-0.5, 0.5]) block(m, "truckDark", x + d - 0.1, x + d + 0.1, 0.62, 0.98, -0.96, 0.96);
      for (const d of [-1.94, 1.94]) block(m, "truckDark", x + d - 0.05, x + d + 0.05, 0.76, 0.9, -0.96, 0.96);
      block(m, "truckDark", x - 0.42, x + 0.42, 0.42, 1.16, -0.62, 0.62);
      // the traction motors hung on the axles
      for (const d of [-1, 1]) block(m, "truckDark", x + d * 0.95 - 0.34, x + d * 0.95 + 0.34, 0.24, 0.86, -0.6, 0.6);
    });
    m.scope("brakes", () => {
      for (const s of [-1, 1]) {
        // the cylinder on the frame's shoulder with its piston, the damper across the other half
        const c = ngon(12, 0.12, 0, s * 1.2, 1.09), p = ngon(8, 0.035, 0, s * 1.2, 1.06);
        m.sweep("truckBox", "x", c, x + e * 1.4, c, x + e * 1.02);
        m.sweep("wheelRim", "x", p, x + e * 1.02, p, x + e * 0.76);
        block(m, "truckIron", x + e * 1.3 - 0.05, x + e * 1.3 + 0.05, 1.0, 1.16, ...side(s, 1.05, 1.16));
        m.rod("truckBox", [x - e * 0.1, 1.13, s * 1.19], [x - e * 0.82, 1.2, s * 1.19], 0.045, 8);
        // the upright damper at the outer box
        m.rod("truckBox", [x - e * 1.45, 1.05, s * 1.19], [x - e * 1.45, 0.55, s * 1.19], 0.045, 8);
        // the shoes against the wheels' inner edges and their hangers
        for (const d of [-1, 1]) {
          block(m, "truckBox", x + d * 0.79 - 0.05, x + d * 0.79 + 0.05, 0.34, 0.66, ...side(s, 0.67, 0.8));
          block(m, "truckIron", x + d * 0.72 - 0.03, x + d * 0.72 + 0.03, 0.3, 0.72, ...side(s, 0.82, 0.94));
        }
      }
    });
  });
}

type XOf = (d: number) => number;

/** The fuel tank: rounded flanks, its ends in shadow, straps, gauge and filler. */
function fuelTank(m: MeshBuilder, X: XOf): void {
  const q: Array<[number, number]> = [[-1.0, 0.24], [1.0, 0.24], [1.24, 0.3], [1.4, 0.46], [1.45, 0.7], [1.42, 0.95], [1.3, 1.16], [-1.3, 1.16], [-1.42, 0.95], [-1.45, 0.7], [-1.4, 0.46], [-1.24, 0.3]];
  m.sweep("tankBlack", "x", q, X(8.75), q, X(5.8));
  for (const s of [1, -1]) {
    for (const d of [6.05, 7.3, 8.5]) block(m, "truckDark", X(d) - 0.03, X(d) + 0.03, 0.6, 0.86, ...side(s, 1.4, 1.462));
    // the filler's red ring and the sight gauge
    extrude(m, "beacon", "z", ngon(12, 0.1, 0, X(7.75), 0.78), side(s, 1.4, 1.475));
    extrude(m, "tankBlack", "z", ngon(10, 0.06, 0, X(7.75), 0.78), side(s, 1.475, 1.48));
    extrude(m, "wheelRim", "z", ngon(10, 0.06, 0, X(6.5), 0.86), side(s, 1.4, 1.46));
    block(m, "rail", X(7.42), X(7.02), 0.44, 0.47, ...side(s, 1.36, 1.5));
    // the emergency valves over the tank
    for (const d of [8.0, 8.35]) { m.rod("beacon", [X(d), 1.3, s * 1.32], [X(d), 1.3, s * 1.42], 0.05, 8); m.rod("truckBox", [X(d), 1.12, s * 1.34], [X(d), 1.3, s * 1.34], 0.02, 4); }
  }
}

export function drawF40Under(m: MeshBuilder, X: XOf, rear: number): void {
  m.scope("front truck", () => blomberg(m, X(F40_TRUCKS[0]!), -1));
  m.scope("rear truck", () => blomberg(m, X(F40_TRUCKS[1]!), 1));
  m.scope("sills", () => {
    // the floor, and the deep beams along the middle the trucks and tanks hang from
    const w = F40_W - 0.004;
    block(m, "underframe", X(rear) + 0.01, X(0.62), F40_FOOT - 0.09, F40_FOOT + 0.062, -w, w);
    // under the nose, up to the apron
const z = w - 0.07;
    const nose: Vec3[] = [[X(0), 1.61, 0], [X(0.42), 1.61, z], [X(0.53), 1.61, w], [X(0.7), 1.61, w], [X(0.7), 1.61, -w], [X(0.53), 1.61, -w], [X(0.42), 1.61, -z]];
    for (let i = 1; i + 1 < nose.length; i++) m.facets("underframe", [nose[0]!, nose[i]!, nose[i + 1]!], [0, -1, 0]);
    block(m, "underframe", X(rear) + 0.25, X(0.78), 1.18, F40_FOOT - 0.09, -1.18, 1.18);
    for (const s of [1, -1]) m.rod("truckDark", [X(rear - 0.3), 1.36, s * 1.3], [X(1.4), 1.36, s * 1.3], 0.03, 6);
  });
  m.scope("fuel tank", () => fuelTank(m, X));
  m.scope("equipment locker", () => {
    // the long locker behind the tank on the left
    block(m, "tankBlack", X(11.1), X(8.95), 0.36, 1.24, -1.44, -0.72);
    for (const d of [9.5, 10.05, 10.6]) block(m, "truckIron", X(d) - 0.012, X(d) + 0.012, 0.42, 1.2, -1.452, -1.438);
    block(m, "truckIron", X(11.0), X(9.05), 1.24, 1.27, -1.46, -0.72);
  });
  m.scope("air reservoirs", () => {
    // the filters and the main reservoir behind the tank on the right
    for (const d of [9.35, 10.2]) {
      const x = X(d);
      block(m, "truckBox", x - 0.22, x + 0.22, 1.08, 1.2, 0.95, 1.4);
      m.prism("truckIron", ngon(12, 0.17, 0, x - 0.12, 1.22), 0.62, 1.08);
      m.loft("truckIron", ngon(12, 0.08, 0, x - 0.12, 1.22), 0.5, ngon(12, 0.17, 0, x - 0.12, 1.22), 0.62, false);
      m.cap("truckIron", ngon(12, 0.08, 0, x - 0.12, 1.22), 0.5, false);
      m.prism("truckBox", ngon(10, 0.09, 0, x + 0.16, 1.24), 0.74, 1.08);
      m.cap("truckBox", ngon(10, 0.09, 0, x + 0.16, 1.24), 0.74, false);
    }
    const c = ngon(12, 0.2, 0, 0.72, 0.68);
    m.sweep("tankBlack", "x", c, X(11.0), c, X(8.95));
    m.rod("hoseRubber", [X(10.75), 1.18, 1.3], [X(11.1), 0.55, 1.28], 0.025, 6);
  });
  m.scope("steps", () => {
    for (const s of [1, -1]) {
      // under the nose's corner: two treads between hangers
      for (const d of [0.86, 1.28]) block(m, "truckDark", X(d) - 0.02, X(d) + 0.02, 0.42, F40_FOOT - 0.01, ...side(s, 1.44, 1.5));
      // under the cab door: a frame reaching down past the truck; the left side's engine room door has its own
      const frames: Array<[number, number, number[]]> = [[0.86, 1.28, [0.45, 0.95]], [3.38, 3.76, [0.36, 0.78, 1.2]]];
      if (s < 0) frames.push([6.8, 7.2, [0.52, 1.03]]);
      for (const [d0, d1, ys] of frames) {
        for (const y of ys) { block(m, "truckDark", X(d1), X(d0), y, y + 0.035, ...side(s, 1.29, 1.5)); block(m, "rail", X(d1), X(d0), y + 0.004, y + 0.035, ...side(s, 1.502, 1.525)); }
        if (d0 > 1) for (const d of [d0, d1]) block(m, "truckDark", X(d) - 0.02, X(d) + 0.02, ys[0]!, F40_FOOT - 0.01, ...side(s, 1.44, 1.5));
      }
    }
  });
}
