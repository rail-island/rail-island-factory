// The JNR EF58's running gear, buffer beams and roof (jnrEf58.ts), from the cameras solved for EF58 122 and
// EF58 93 (assets/jnr-ef58/SOURCES.md) and EF58 150's side:
//
// - 2-C+C-2: two frames of three driving axles (wheels 1.25 m) and under each cab a leading truck of two axles
//   (0.86 m, 2.2 m apart) with a bar frame outside its wheels;
// - a sandbox hopper between every two drivers, a tall brake cylinder ahead of the first, the ladder under the
//   cab door, two reservoirs end to end along the middle;
// - the buffer beams stand on the frames, 0.69 - 1.07 m up, with the coupler between two springs; under them the
//   winged pilot plate. The couplers' faces are 19.9 m apart.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { diamond, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";

export const COUPLER = 9.95;
/** Driving axles and the leading truck's, from the middle. */
export const DRIVERS = [0.9, 2.75, 4.6], LEADING = [6.45, 8.65];
const DRIVER_R = 0.625, LEADING_R = 0.43;
const SIDES = 18;
const axleY = (r: number, n: number): number => r * Math.cos(Math.PI / n);

function wheelset(m: MeshBuilder, x: number, r: number, n: number): void {
  const y = axleY(r, n);
  m.scope("wheelset", () => {
    m.rod("iron", [x, y, -0.95], [x, y, 0.95], 0.08, 6, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tread", ngon(n, r, Math.PI / n, x, y), side(s, 0.665, 0.8));
      surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(n - 4, r * 0.86, 0, x, y)], 0.004);
    }
  });
}

/** The three driving axles of the front frame (e = 1) or the rear one. */
function drivingFrame(m: MeshBuilder, e: number): void {
  const X = (d: number): number => e * d;
  const span = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
  m.bogie(() => {
    for (const d of DRIVERS) wheelset(m, X(d), DRIVER_R, SIDES);
    m.scope("frame", () => {
      const [f0, f1] = span(0.2, 5.35);
      for (const s of [-1, 1]) {
        block(m, "frame", f0, f1, 0.78, 1.06, ...side(s, 0.9, 1.0));
        block(m, "frame", f0, f1, 0.3, 0.4, ...side(s, 0.92, 1.0));
        // the pipes along the foot
        m.rod("iron", [f0, 0.2, s * 1.1], [f1, 0.2, s * 1.1], 0.025, 5);
      }
      for (const d of [0.25, 1.825, 3.675, 5.3]) block(m, "frame", X(d) - 0.05, X(d) + 0.05, 0.42, 1.0, -0.9, 0.9);
    });
    m.scope("axle boxes", () => {
      for (const d of DRIVERS) for (const s of [-1, 1]) {
        const x = X(d), y = axleY(DRIVER_R, SIDES);
        for (const k of [-1, 1]) block(m, "frame", x + k * 0.27 - 0.06, x + k * 0.27 + 0.06, 0.34, 0.8, ...side(s, 0.93, 1.05));
        block(m, "box", x - 0.2, x + 0.2, 0.42, 0.84, ...side(s, 0.88, 1.1));
        sweepZ(m, "boxPale", ngon(8, 0.145, 0, x, y), side(s, 1.1, 1.15));
        // the leaf spring over the box
        sweepZ(m, "iron", [[x - 0.5, 0.86], [x + 0.5, 0.86], [x + 0.22, 0.99], [x - 0.22, 0.99]], side(s, 1.01, 1.1));
      }
    });
    m.scope("sandboxes", () => {
      for (const d of [1.825, 3.675]) for (const s of [-1, 1]) {
        const x = X(d), [z0, z1] = side(s, 1.02, 1.3), [y0, y1] = side(s, 1.02, 1.16);
        const top: Ring = [[x + 0.33, z1], [x + 0.33, z0], [x - 0.33, z0], [x - 0.33, z1]], low: Ring = [[x + 0.16, y1], [x + 0.16, y0], [x - 0.16, y0], [x - 0.16, y1]];
        m.loft("box", low, 0.47, top, 0.82, false);
        m.cap("box", low, 0.47, false);
        // its lid slopes outward
        m.slab("boxPale", [[x - 0.35, 0.9, s * 1.0], [x + 0.35, 0.9, s * 1.0], [x + 0.35, 0.84, s * 1.33], [x - 0.35, 0.84, s * 1.33]], [0, -0.035, 0]);
        m.rod("iron", [x + 0.1, 0.49, s * 1.06], [x + 0.28, 0.16, s * 0.86], 0.022, 5);
      }
    });
    m.scope("brake cylinders", () => {
      const x = X(5.72);
      for (const s of [-1, 1]) {
        m.prism("box", ngon(10, 0.23, 0, x, s * 1.1), 0.56, 1.06);
        m.cap("box", ngon(10, 0.23, 0, x, s * 1.1), 0.56, false);
        m.prism("boxPale", ngon(10, 0.25, 0, x, s * 1.1), 0.62, 0.66);
        m.cap("boxPale", ngon(10, 0.25, 0, x, s * 1.1), 0.62, false);
        m.rod("iron", [x, 0.58, s * 1.1], [x, 0.26, s * 1.1], 0.04, 6);
        block(m, "frame", ...span(5.3, 5.52), 0.78, 0.92, ...side(s, 0.9, 1.06));
      }
    });
  });
}

/** The two-axle truck under a cab. */
function leadingTruck(m: MeshBuilder, e: number): void {
  const N = 16, y = axleY(LEADING_R, N), [a, b] = e > 0 ? [LEADING[0]!, LEADING[1]!] : [-LEADING[1]!, -LEADING[0]!], mid = (a + b) / 2;
  m.bogie(() => {
    wheelset(m, a, LEADING_R, N);
    wheelset(m, b, LEADING_R, N);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right frame" : "left frame", () => {
      // the bar between the boxes, dropped in the middle, and the equalizer over it
      const bar: Ring = [[a + 0.2, 0.5], [mid - 0.45, 0.38], [mid + 0.45, 0.38], [b - 0.2, 0.5], [b - 0.2, 0.62], [a + 0.2, 0.62]];
      sweepZ(m, "frame", bar, side(s, 0.9, 1.0));
      block(m, "box", a - 0.34, b + 0.34, 0.7, 0.8, ...side(s, 0.9, 0.98));
      for (const x of [a, b]) {
        block(m, "box", x - 0.19, x + 0.19, 0.24, 0.725, ...side(s, 0.88, 1.06));
        sweepZ(m, "boxPale", ngon(10, 0.15, 0, x, y), side(s, 1.06, 1.12));
        sweepZ(m, "box", ngon(6, 0.07, 0, x, y), side(s, 1.12, 1.145));
      }
    });
    m.scope("bolster", () => { block(m, "frame", mid - 0.3, mid + 0.3, 0.5, 0.9, -0.64, 0.64); for (const x of [mid - 0.3, mid + 0.3]) block(m, "frame", x - 0.04, x + 0.04, 0.52, 0.66, -0.9, 0.9); });
  });
}

/** Buffer beam, coupler, rails, hoses, steps and the pilot plate at +X. */
export function beamEnd(m: MeshBuilder): void {
  const F = 9.44;
  m.scope("buffer beam", () => {
    block(m, "beam", F - 0.1, F, 0.69, 1.07, -0.86, 0.86);
    // the frame behind it, over the truck
    for (const s of [-1, 1]) block(m, "frame", 5.6, F - 0.1, 0.92, 1.08, ...side(s, 0.42, 0.52));
    block(m, "frame", 8.95, 9.2, 0.9, FLOOR - 0.03, -0.42, 0.42);
  });
  m.scope("coupler", () => {
    block(m, "knuckle", F, F + 0.3, 0.77, 0.95, -0.11, 0.11);
    // the knuckle: a heavy jaw on the viewer's right, the guard arm on the left
    const head: Ring = [[F + 0.27, 0.2], [COUPLER - 0.06, 0.2], [COUPLER, 0.13], [COUPLER, 0.0], [F + 0.34, -0.14], [F + 0.27, -0.14]];
    m.prism("knuckle", head, 0.7, 0.99);
    m.cap("knuckle", head, 0.7, false);
    const arm: Ring = [[F + 0.3, -0.13], [F + 0.42, -0.11], [COUPLER - 0.04, -0.17], [COUPLER - 0.04, -0.23], [F + 0.3, -0.23]];
    m.prism("knuckle", arm, 0.76, 0.93);
    m.cap("knuckle", arm, 0.76, false);
    for (const s of [-1, 1]) {
      m.rod("iron", [F + 0.08, 0.86, s * 0.1], [F + 0.08, 0.86, s * 0.37], 0.05, 6);
      for (const z of [0.18, 0.25, 0.32]) m.rod("box", [F + 0.08, 0.86, s * z], [F + 0.08, 0.86, s * (z + 0.03)], 0.068, 6);
    }
    m.rod("iron", [F + 0.34, 0.98, 0.04], [F + 0.02, 1.25, 0.04], 0.016, 4);
  });
  m.scope("front rail", () => {
    const x = F + 0.06;
    m.rod("beam", [x, 1.27, -0.62], [x, 1.27, 0.62], 0.02, 5);
    for (const s of [-1, 1]) {
      m.rod("beam", [x, 1.27, s * 0.62], [x, 0.78, s * 0.62], 0.02, 5);
      m.rod("beam", [x, 0.78, s * 0.62], [F - 0.01, 0.78, s * 0.62], 0.02, 5);
      block(m, "beam", F, F + 0.05, 0.88, 1.29, ...side(s, 0.3, 0.35));
    }
  });
  m.scope("marker posts", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.83, x = F + 0.05;
      m.rod("post", [x, 0.96, z], [x, 1.78, z], 0.017, 5);
      m.rod("post", [x, 0.78, z], [x, 1.02, z], 0.034, 6);
      m.rod("post", [x, 1.775, z], [x, 1.83, z], 0.032, 7);
      block(m, "beam", F - 0.02, x, 0.84, 0.92, z - 0.03, z + 0.03);
    }
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const p: Vec3[] = s > 0
        ? [[F - 0.02, 0.98, 0.72], [F + 0.1, 1.0, 0.72], [F + 0.16, 0.7, 0.7], [F + 0.12, 0.42, 0.82], [F + 0.06, 0.42, 1.0], [F - 0.02, 0.66, 1.08], [F - 0.08, 0.9, 1.0]]
        : [[F - 0.02, 0.92, -0.58], [F + 0.12, 0.94, -0.58], [F + 0.16, 0.76, -0.54], [F + 0.17, 0.6, -0.36], [F + 0.15, 0.53, -0.14]];
      for (let i = 1; i < p.length; i++) m.rod("hose", p[i - 1]!, p[i]!, 0.03, 5);
      m.rod("steel", p[0]!, p[1]!, 0.042, 6);
    }
  });
  m.scope("pilot", () => {
    const X = F + 0.02;
    const face = (q: ReadonlyArray<readonly [number, number]>): Vec3[] => q.map(([z, y]): Vec3 => [X, y, z]);
    m.slab("beam", face([[-0.63, 0.46], [-0.36, 0.63], [0.36, 0.63], [0.63, 0.46], [0.63, 0.34], [0.11, 0.1], [-0.11, 0.1], [-0.63, 0.34]]), [-0.05, 0, 0]);
    for (const s of [-1, 1]) {
      block(m, "beam", X - 0.06, X + 0.02, 0.33, 0.47, ...side(s, 0.62, 0.94));
      // brackets back to the truck's height, the shunter's step and the rail guard
      block(m, "frame", 9.1, X - 0.06, 0.36, 0.44, ...side(s, 0.86, 0.94));
      block(m, "frame", 9.12, 9.2, 0.4, 0.95, ...side(s, 0.86, 0.94));
      block(m, "frame", 9.14, 9.42, 0.27, 0.31, ...side(s, 0.72, 1.3));
      block(m, "post", 9.15, 9.41, 0.311, 0.34, ...side(s, 0.98, 1.3));
      block(m, "beam", X - 0.05, X + 0.01, 0.09, 0.34, ...side(s, 0.66, 0.74));
    }
    block(m, "beam", X - 0.02, X + 0.03, 0.66, 0.7, -0.3, 0.3);
    m.rod("beam", [X - 0.03, 0.13, -0.68], [X - 0.03, 0.13, 0.68], 0.032, 6);
  });
}
/** The middle body's underside, and the cabs'. */
const FLOOR = 1.19;

/** What hangs from the body: the sills, the reservoirs and the cab ladders. */
function hangers(m: MeshBuilder, tank: string): void {
  m.scope("sills", () => {
    block(m, "under", -5.6, 5.6, 1.12, 1.47, -0.85, 0.85);
    for (const e of [-1, 1]) block(m, "under", e * 7.6 - 1.4, e * 7.6 + 1.4, 1.06, FLOOR, -0.8, 0.8);
  });
  m.scope("reservoirs", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[-3.45, -0.95], [-0.75, 1.75]] as const) {
      const r = (k: number): Ring => ngon(10, 0.17 * k, 0, s * 1.16, 1.27);
      m.sweep(tank, "x", r(1), a + 0.1, r(1), b - 0.1, false);
      m.sweep(tank, "x", r(0.6), a, r(1), a + 0.1, false);
      m.sweep(tank, "x", r(1), b - 0.1, r(0.6), b, false);
      for (const [x, k] of [[a, -1], [b, 1]] as const) surfaceDecal(m, tank, (u, v, d) => [x + k * d, v, u], [k, 0, 0], [r(0.6)], 0);
      for (const x of [a + 0.35, b - 0.35]) m.sweep("iron", "x", r(1.06), x - 0.02, r(1.06), x + 0.02, false);
    }
  });
  m.scope("hanger brackets", () => { for (const e of [-1, 1]) for (const s of [-1, 1]) sweepZ(m, "frame", [[e * 4.52, 1.47], [e * 4.3, 1.47], [e * 4.36, 1.2], [e * 4.46, 1.2]], side(s, 1.22, 1.34)); });
  m.scope("cab ladders", () => {
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      for (const d of [7.26, 7.72]) block(m, "frame", e * d - 0.025, e * d + 0.025, 0.3, FLOOR, ...side(s, 1.16, 1.24));
      for (const y of [0.3, 0.6, 0.9]) block(m, "steel", e * 7.49 - 0.205, e * 7.49 + 0.205, y, y + 0.03, ...side(s, 1.14, 1.32));
    }
  });
}

export function runningGear(m: MeshBuilder, tank: string): void {
  m.scope("running gear", () => {
    m.scope("front truck", () => leadingTruck(m, 1));
    m.scope("front frame", () => drivingFrame(m, 1));
    m.scope("rear frame", () => drivingFrame(m, -1));
    m.scope("rear truck", () => leadingTruck(m, -1));
    hangers(m, tank);
  });
}

const CROWN = 3.61, PANTO = 4.6;

/** A post insulator with one shed. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number): void {
  m.prism("insulator", ngon(6, 0.045, 0, x, z), y0, y1, false);
  m.loft("insulator", ngon(6, 0.085, 0, x, z), y0 + (y1 - y0) * 0.45, ngon(6, 0.05, 0, x, z), y0 + (y1 - y0) * 0.75, false);
  m.cap("insulator", ngon(6, 0.085, 0, x, z), y0 + (y1 - y0) * 0.45, false);
}

/** Two diamonds (the rear raised), the steam generator's funnel at the front end, cable runs and boards. */
export function roofGear(m: MeshBuilder): void {
  m.scope("roof", () => {
    m.scope("front pantograph", () => diamond(m, { xc: PANTO, roofY: CROWN, baseY: 3.92, raised: false, arm: 1.34, posts: false }));
    m.scope("rear pantograph", () => diamond(m, { xc: -PANTO, roofY: CROWN, baseY: 3.92, raised: true, arm: 1.34, posts: false }));
    m.scope("insulators", () => { for (const x of [PANTO, -PANTO]) for (const d of [-0.6, 0.6]) for (const z of [-0.42, 0.42]) post(m, x + d, z, 3.58, 3.865); });
    m.scope("funnel", () => {
      m.prism("funnel", ngon(14, 0.24, 0, 7.02, 0), CROWN - 0.01, 3.7);
      m.prism("funnel", ngon(14, 0.17, 0, 7.02, 0), 3.69, 4.08);
      m.prism("funnel", ngon(14, 0.27, 0, 6.42, -0.3), CROWN - 0.08, 3.9);
    });
    m.scope("boards", () => {
      for (const s of [-1, 1]) {
        block(m, "board", -6.1, 6.1, 3.625, 3.655, ...side(s, 0.72, 0.98));
        for (const x of [-5.9, 0, 5.9]) block(m, "iron", x - 0.03, x + 0.03, 3.48, 3.63, ...side(s, 0.74, 0.96));
      }
    });
    m.scope("monitors", () => {
      for (const [a, b] of [[-2.75, -1.0], [-0.85, 0.85], [1.0, 2.75]] as const) {
        const r = (k: number): Ring => [[b - k, 0.5 - k], [b - k, -0.5 + k], [a + k, -0.5 + k], [a + k, 0.5 - k]];
        m.loft("roofBox", r(0), 3.58, r(0.05), 3.78);
      }
    });
    m.scope("high voltage", () => {
      for (const x of [-2.9, -0.95, 0.95, 2.9]) post(m, x, 0.62, 3.58, 3.86);
      m.rod("copper", [-3.85, 3.875, 0.62], [3.85, 3.875, 0.62], 0.016, 5);
      block(m, "roofBox", 5.55, 5.95, CROWN - 0.03, 3.82, 0.1, 0.5);
    });
  });
}
