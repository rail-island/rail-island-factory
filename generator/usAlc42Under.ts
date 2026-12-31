// The Siemens Charger's running gear (usAlc42.ts; docs/models/us-carbodies.md): two trucks on 44 in
// wheels, 2.987 m wheelbase, 12.44 m apart, the fuel tank with its sloping flanks between them, the steps.
// The truck is traced from a square-on photograph of an SC-44's front truck, right side (Pacific Surfliner,
// assets/siemens-alc42), 300 px/m by the wheelbase: a coil spring on either side of each round axle box with
// an upright damper over the box, the goose-necked frame, the secondary spring in its middle with a damper
// behind it and the long yaw damper slanting up to the body, the bright bolted wheel discs.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import { extrude } from "./dieselParts.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { ALC_FOOT, ALC_W, alcX } from "./usAlc42Nose.ts";

/** The truck centres behind the nose tip. */
export const ALC_TRUCKS: readonly number[] = [4.377, 16.813];
const AXLE = 1.4935, R = 0.559, N = 20;
const AY = R * Math.cos(Math.PI / N);

/** The side frame, rear to front: [from the truck's centre, bottom, top]. */
const FRAME: ReadonlyArray<readonly [number, number, number]> = [
  [-1.0, 0.86, 1.03], [-0.9, 0.62, 1.03], [-0.76, 0.5, 1.03], [-0.52, 0.47, 1.03], [-0.38, 0.46, 0.88], [-0.18, 0.46, 0.83],
  [0.18, 0.46, 0.83], [0.38, 0.46, 0.88], [0.52, 0.47, 1.03], [0.76, 0.5, 1.03], [0.9, 0.62, 1.03], [1.0, 0.86, 1.03],
];

/** An upright coil spring at (x, z): its turns round a dark core. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  m.prism("alcTruckDark", ngon(6, r * 0.62, 0, x, z), y0, y1, false);
  const p = (y1 - y0) / turns;
  for (let i = 0; i < turns; i++) m.rod("alcSpring", [x, y0 + p * (i + 0.22), z], [x, y0 + p * (i + 0.78), z], r, 6);
}

/** A small flat plate facing out at half width z. */
function label(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z: number): void {
  m.facets(mat, [[x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y0, s * z], [x1, y1, s * z], [x0, y1, s * z]], [0, 0, s]);
}

/** A truck at model x; `e` the end its yaw damper rises to. */
function truck(m: MeshBuilder, x: number, e: number): void {
  m.bogie(() => {
    for (const dx of [-AXLE, AXLE])
      m.scope("wheelset", () => {
        const axle = ngon(8, 0.09, 0, x + dx, AY);
        m.sweep("steel", "z", axle, -1.0, axle, 1.0);
        for (const s of [-1, 1]) {
          extrude(m, "alcTyre", "z", ngon(N, R, Math.PI / N, x + dx, AY), side(s, 0.665, 0.8));
          // the bright brake disc on the wheel, its bolts and the hub
          const q = ngon(16, R * 0.84, 0, x + dx, AY);
          for (let i = 1; i + 1 < q.length; i++) m.facets("alcDisc", [[q[0]![0], q[0]![1], s * 0.806], [q[i]![0], q[i]![1], s * 0.806], [q[i + 1]![0], q[i + 1]![1], s * 0.806]], [0, 0, s]);
          extrude(m, "alcTruck", "z", ngon(10, R * 0.52, 0, x + dx, AY), side(s, 0.8, 0.83));
          for (let k = 0; k < 8; k++) {
            const a = (2 * Math.PI * k) / 8 + 0.2;
            m.facets("alcTruckDark", [0, 1, 2, 0, 2, 3].map((i) => [x + dx + R * 0.68 * Math.cos(a) + 0.017 * Math.cos((i * Math.PI) / 2), AY + R * 0.68 * Math.sin(a) + 0.017 * Math.sin((i * Math.PI) / 2), s * 0.812]), [0, 0, s]);
          }
        }
      });
    m.scope("side frames", () => {
      for (const s of [-1, 1]) {
        plate(m, "alcTruck", FRAME.map(([a, , t]) => [x + a, t]), FRAME.map(([a, b]) => [x + a, b]), ...side(s, 0.94, 1.1));
        // the lip along the frame's foot
        block(m, "alcTruckLight", x - 0.74, x + 0.74, 0.462, 0.492, ...side(s, 1.1, 1.13));
        // the arms over the springs
        for (const d of [-1, 1]) block(m, "alcTruck", x + d * AXLE - 0.5, x + d * AXLE + 0.5, 1.0, 1.045, ...side(s, 0.9, 1.24));
      }
    });
    m.scope("journals", () => {
      for (const s of [-1, 1]) for (const dx of [-AXLE, AXLE]) {
        const c = x + dx;
        // the box: round with its cover, the wings the springs stand on
        block(m, "alcTruck", c - 0.48, c + 0.48, 0.635, 0.69, ...side(s, 0.92, 1.2));
        extrude(m, "alcTruck", "z", ngon(10, 0.185, 0, c, AY + 0.04), side(s, 0.86, 1.2));
        extrude(m, "alcTruckLight", "z", ngon(12, 0.15, 0, c, AY + 0.04), side(s, 1.2, 1.255));
        label(m, "alcPlate", s, c - 0.085, c + 0.085, AY + 0.02, AY + 0.066, 1.26);
      }
    });
    m.scope("springs", () => {
      for (const s of [-1, 1]) {
        for (const dx of [-AXLE, AXLE]) for (const o of [-0.3, 0.3]) coil(m, x + dx + o, s * 1.07, 0.69, 1.0, 0.165, 4);
        // the body's spring in the frame's dip
        coil(m, x, s * 1.02, 0.83, 1.05, 0.2, 3);
      }
    });
    m.scope("dampers", () => {
      for (const s of [-1, 1]) {
        for (const dx of [-AXLE, AXLE]) {
          m.rod("alcTruck", [x + dx, 0.74, s * 1.2], [x + dx, 1.06, s * 1.2], 0.048, 6);
          label(m, "alcLabel", s, x + dx - 0.035, x + dx + 0.035, 0.94, 0.98, 1.25);
        }
        const v = x - e * 0.36;
        m.rod("alcTruckLight", [v, 0.62, s * 1.2], [v, 0.95, s * 1.2], 0.058, 7);
        m.rod("steel", [v, 0.54, s * 1.2], [v, 1.05, s * 1.2], 0.025, 6);
        for (const y of [0.5, 1.0]) block(m, "alcTruck", v - 0.075, v + 0.075, y, y + 0.05, ...side(s, 1.08, 1.27));
        // the yaw damper: its barrel, its rod, the frame's lug and the body's bracket
        m.rod("alcTruckLight", [x - e * 0.03, 0.735, s * 1.29], [x + e * 0.58, 0.845, s * 1.29], 0.066, 8);
        m.rod("alcTruck", [x + e * 0.58, 0.845, s * 1.29], [x + e * 0.83, 0.885, s * 1.29], 0.034, 6);
        label(m, "alcLabel", s, x + e * 0.5 - 0.03, x + e * 0.5 + 0.03, 0.81, 0.85, 1.36);
        block(m, "alcTruck", x - e * 0.09 - 0.05, x - e * 0.09 + 0.05, 0.64, 0.84, ...side(s, 1.1, 1.36));
        plate(m, "alcTruckLight", [[x + e * 0.7, 1.09], [x + e * 1.02, 1.09]], [[x + e * 0.79, 0.8], [x + e * 0.93, 0.76]], ...side(s, 1.24, 1.36));
      }
    });
    m.scope("track brakes", () => {
      // the hanger over the rail at the axle away from the yaw damper's end
      const c = x - e * AXLE;
      for (const s of [-1, 1]) {
        for (const o of [-0.27, 0.27]) {
          block(m, "alcTruck", c + o - 0.05, c + o + 0.05, 0.28, 0.72, ...side(s, 1.2, 1.29));
          block(m, "alcTruckLight", c + o * 1.12 - 0.07, c + o * 1.12 + 0.07, 0.125, 0.29, ...side(s, 1.12, 1.29));
        }
        block(m, "alcTruckLight", c - 0.19, c + 0.19, 0.15, 0.3, ...side(s, 1.14, 1.25));
      }
    });
    m.scope("transoms", () => {
      block(m, "alcTruckDark", x - 0.45, x + 0.45, 0.5, 0.98, -0.93, 0.93);
      for (const d of [-1, 1]) block(m, "alcTruckDark", x + d * 0.96 - 0.32, x + d * 0.96 + 0.32, 0.26, 0.9, -0.6, 0.6);
      for (const d of [-2.0, 2.0]) block(m, "alcTruckDark", x + d - 0.06, x + d + 0.06, 0.9, 1.0, -1.2, 1.2);
    });
    m.scope("pipes", () => {
      for (const s of [-1, 1]) {
        m.rod("alcTruckDark", [x - 0.95, 0.72, s * 1.13], [x - 0.6, 0.6, s * 1.13], 0.016, 4, false);
        m.rod("alcTruckDark", [x - 0.6, 0.6, s * 1.13], [x + 0.62, 0.55, s * 1.13], 0.016, 4, false);
        m.rod("alcTruckDark", [x + 0.62, 0.55, s * 1.13], [x + 0.95, 0.7, s * 1.13], 0.016, 4, false);
      }
    });
  });
}

/** The tank's section at half width w and foot y0: upright flanks, then sloping under. */
const tank = (w: number, y0: number): Array<[number, number]> => [[-w * 0.68, y0], [w * 0.68, y0], [w, y0 + 0.4], [w, 1.06], [-w, 1.06], [-w, y0 + 0.4]];

export function drawAlc42Under(m: MeshBuilder, rear: number, tankMat: string): void {
  const X = alcX;
  m.scope("front truck", () => truck(m, X(ALC_TRUCKS[0]!), 1));
  m.scope("rear truck", () => truck(m, X(ALC_TRUCKS[1]!), -1));
  m.scope("frame", () => {
    block(m, "alcUnder", X(rear) + 0.004, X(0.72), 1.045, ALC_FOOT + 0.02, -1.515, 1.515);
    block(m, "alcUnder", X(rear) + 0.3, X(0.75), 0.99, 1.045, -0.85, 0.85);
  });
  m.scope("fuel tank", () => {
    // its flanks stand flush under the body sides
    const a = tank(ALC_W - 0.006, 0.34), b = tank(1.4, 0.62);
    m.sweep(tankMat, "x", b, X(13.4), a, X(13.0));
    m.sweep(tankMat, "x", a, X(13.0), a, X(8.7));
    m.sweep(tankMat, "x", a, X(8.7), b, X(8.3));
    for (const s of [1, -1]) {
      for (const d of [9.3, 10.85, 12.4]) block(m, "alcTruck", X(d) - 0.025, X(d) + 0.025, 0.76, 1.04, ...side(s, 1.51, 1.53));
      // the filler and the gauge
      extrude(m, "alcTruckLight", "z", ngon(12, 0.085, 0, X(9.9), 0.9), side(s, 1.51, 1.535));
      extrude(m, "alcSocketRed", "z", ngon(8, 0.05, 0, X(9.9), 0.9), side(s, 1.535, 1.545));
      block(m, "alcTruckLight", X(10.35), X(10.2), 0.82, 1.0, ...side(s, 1.51, 1.528));
    }
  });
  m.scope("reservoirs", () => {
    for (const s of [1, -1]) {
      // the boxes and the air pipe between tank and trucks
      block(m, "alcTruckDark", X(7.95), X(7.1), 0.62, 1.045, ...side(s, 0.9, 1.38));
      block(m, "alcTruckDark", X(14.4), X(13.65), 0.62, 1.045, ...side(s, 0.9, 1.38));
      m.rod("alcTruckDark", [X(19.0), 0.98, s * 1.36], [X(6.7), 0.98, s * 1.36], 0.024, 6);
    }
  });
  m.scope("steps", () => {
    for (const s of [1, -1])
      for (const [d0, d1] of [[2.18, 2.72], [rear - 0.62, rear - 0.12]] as const) {
        for (const d of [d0, d1]) block(m, "alcTruck", X(d) - 0.018, X(d) + 0.018, 0.55, 1.05, ...side(s, 1.36, 1.5));
        for (const y of [0.56, 0.86]) { block(m, "alcTruckDark", X(d1) + 0.018, X(d0) - 0.018, y, y + 0.03, ...side(s, 1.24, 1.485)); label(m, "alcTread", s, X(d1) + 0.018, X(d0) - 0.018, y + 0.004, y + 0.028, 1.49); }
      }
  });
}
