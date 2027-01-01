// The SS8's bogies and the equipment between them (cnSs8.ts), placed through the cameras solved for cnSs8Body.ts
// on the side views of SS8 0077, 0228 and 0191: axles 3.07 and 5.97 m from the middle (bogie centres 9.04 m, wheelbase
// 2.90 m), 1.25 m wheels. Outside each frame: a coil each side of every axle box with a slim damper, one
// upright damper and the lying brake cylinder in the middle, the yaw damper toward a pale bracket that
// hangs from the sill, the steps under the cab door at the outer end. Between the bogies four grey boxes a side.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sweepZ } from "./czElectricKit.ts";
import { pipe } from "./cnSs8Body.ts";
import { block, side } from "./vehicleParts.ts";

export const BOGIE_X = 4.52;
export const HALF_BASE = 1.45;
export const WHEEL_R = 0.625;
const SIDES = 20;
/** A flat down: the wheel's lowest points lie on the rail. */
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);

/** A drum standing out on side `s` from z0 to z1, open at the back, where something carries it. */
function drum(m: MeshBuilder, mat: string, x: number, y: number, r: number, n: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, Math.PI / n, x, y);
  const wall: Vec3[] = [], face: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [q[i]!, q[(i + 1) % n]!];
    wall.push([a[0], a[1], s * z0], [b[0], b[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z1]);
    if (i > 0 && i < n - 1) face.push([q[0]![0], q[0]![1], s * z1], [a[0], a[1], s * z1], [b[0], b[1], s * z1]);
  }
  for (let i = 0; i < wall.length; i += 6) {
    const [a, b] = [wall[i]!, wall[i + 1]!];
    m.facets(mat, wall.slice(i, i + 6), [(a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y, 0]);
  }
  m.facets(mat, face, [0, 0, s]);
}

/** A coil spring as it reads between the frame's parts: rims swelling out, dark where the turns part. */
function spring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const p = (y1 - y0) / turns;
  const a = ngon(6, r, 0, x, z), b = ngon(6, r * 0.72, 0, x, z);
  for (let i = 0; i < turns; i++) {
    m.loft("springDark", b, y0 + p * i, a, y0 + p * (i + 0.45), false);
    m.loft("spring", a, y0 + p * (i + 0.45), b, y0 + p * (i + 1), false);
  }
}

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, AXLE_Y);
    m.sweep("steel", "z", axle, -0.9, axle, 0.9, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tyre", ngon(SIDES, WHEEL_R, Math.PI / SIDES, x, AXLE_Y), side(s, 0.665, 0.8));
      drum(m, "wheel", x, AXLE_Y, WHEEL_R * 0.88, 14, s, 0.79, 0.81);
      
    }
  });
}

function bogieSide(m: MeshBuilder, xc: number, o: number, s: number): void {
  // d: outward from the bogie's centre
  const X = (d: number): number => xc + o * d;
  const xs = (a: number, b: number): [number, number] => (o > 0 ? [xc + a, xc + b] : [xc - b, xc - a]);
  const at = (d: number, y: number, z: number): Vec3 => [X(d), y, s * z];
  m.scope("frame", () => {
    // a deep box side: high over the axle boxes, down to the middle's belly
    const line: ReadonlyArray<readonly [number, number, number]> = [[-1.98, 0.98, 1.12], [-1.1, 0.94, 1.14], [-0.78, 0.6, 1.1], [0.78, 0.6, 1.1], [1.1, 0.94, 1.14], [1.98, 0.93, 1.06]];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const q: Ring = [[X(a[0]), a[1]], [X(b[0]), b[1]], [X(b[0]), b[2]], [X(a[0]), a[2]]];
      const [z0, z1] = side(s, 0.94, 1.14);
      m.sweep("gear", "z", q, z0, q, z1, true);
    }
    // the bolster's seat over the side, its two springs
    block(m, "gear", ...xs(-0.62, 0.62), 0.5, 0.62, ...side(s, 0.98, 1.3));
    for (const d of [-0.33, 0.33]) spring(m, X(d), s * 1.17, 0.62, 1.22, 0.13, 2);
  });
  m.scope("axle boxes", () => {
    for (const e of [-1, 1]) {
      const d = e * HALF_BASE;
      const box: Ring = [[X(d) - 0.2, 0.46], [X(d) - 0.12, 0.38], [X(d) + 0.12, 0.38], [X(d) + 0.2, 0.46], [X(d) + 0.2, 0.84], [X(d) - 0.2, 0.84]];
      const [z0, z1] = side(s, 0.88, 1.16);
      m.sweep("gearLight", "z", box, z0, box, z1);
      drum(m, "gearLight", X(d), AXLE_Y, 0.15, 10, s, 1.15, 1.22);
      
      // the wings the coils stand on
      block(m, "gear", ...xs(d - 0.48, d + 0.48), 0.36, 0.43, ...side(s, 0.95, 1.24));
      for (const k of [-0.34, 0.34]) spring(m, X(d + k), s * 1.08, 0.43, 0.97, 0.115, 3);
      // the damper from the box up to the frame, outside the coil toward the middle
      const p = e * 1.25;
      m.rod("gearLight", at(p, 0.4, 1.28), at(p, 0.76, 1.28), 0.05, 6);
      m.rod("steel", at(p, 0.75, 1.28), at(p, 0.98, 1.28), 0.026, 4, false);
      block(m, "gear", ...xs(p - 0.06, p + 0.06), 0.97, 1.03, ...side(s, 1.1, 1.33));
    }
  });
  m.scope("dampers", () => {
    // upright beside the bolster, and the lying yaw damper to the bracket under the sill
    m.rod("gearPale", at(0.05, 0.5, 1.36), at(0.05, 0.84, 1.36), 0.055, 6);
    m.rod("steel", at(0.05, 0.83, 1.36), at(0.05, 1.05, 1.36), 0.028, 4, false);
    block(m, "gear", ...xs(-0.05, 0.15), 0.46, 0.52, ...side(s, 1.25, 1.42));
    m.rod("gearPale", at(-0.3, 0.65, 1.34), at(-0.62, 0.65, 1.34), 0.05, 6);
    m.rod("steel", at(-0.61, 0.65, 1.34), at(-0.9, 0.65, 1.34), 0.028, 4, false);
    block(m, "gear", ...xs(-0.32, -0.2), 0.57, 0.73, ...side(s, 1.12, 1.4));
  });
  m.scope("brake cylinder", () => {
    m.rod("gearPale", at(0.52, 0.62, 1.27), at(0.84, 0.62, 1.27), 0.115, 8);
    m.rod("gear", at(0.45, 0.62, 1.27), at(0.53, 0.62, 1.27), 0.07, 6);
    m.rod("steel", at(0.83, 0.62, 1.27), at(0.95, 0.56, 1.24), 0.03, 5);
    block(m, "gear", ...xs(0.62, 0.7), 0.62, 0.9, ...side(s, 1.1, 1.27));
  });
  m.scope("brake rigging", () => {
    // the hangers and shoes at each wheel's inner side
    for (const e of [-1, 1]) {
      const d = e * 0.76;
      const shoe: Ring = [[X(d), 0.34], [X(d + e * 0.07), 0.34], [X(d + e * 0.05), 0.6], [X(d + e * 0.07), 0.86], [X(d), 0.86], [X(d - e * 0.05), 0.6]];
      const [z0, z1] = side(s, 0.68, 0.79);
      m.sweep("gearLight", "z", shoe, z0, shoe, z1);
    }
  });
  m.scope("sand pipe", () => {
    for (const e of [-1, 1]) pipe(m, "gearLight", [at(e * 2.02, 0.95, 0.98), at(e * 2.14, 0.5, 0.9), at(e * 2.0, 0.14, 0.76)], 0.022, 3);
  });
  m.scope("steps", () => {
    // the treads under the cab door, hung from the frame's outer end (SS8 0077, 0228)
    for (const d of [1.62, 1.94]) block(m, "gearLight", ...xs(d - 0.012, d + 0.012), 0.32, 0.8, ...side(s, 1.3, 1.34));
    for (const y of [0.33, 0.7]) block(m, "tread", ...xs(1.6, 1.96), y, y + 0.045, ...side(s, 1.26, 1.4));
    block(m, "gearLight", ...xs(1.6, 1.96), 0.78, 0.82, ...side(s, 1.0, 1.34));
  });
}

function bogie(m: MeshBuilder, xc: number, o: number): void {
  m.bogie(() => {
    for (const e of [-1, 1]) wheelset(m, xc + e * HALF_BASE);
    m.scope("motors", () => {
      for (const e of [-1, 1]) {
        const q = ngon(8, 0.36, Math.PI / 8, xc + e * 0.86, 0.66);
        m.sweep("gear", "z", q, -0.58, q, 0.58);
      }
      block(m, "gear", xc - 0.5, xc + 0.5, 0.4, 1.12, -0.95, 0.95);
      for (const e of [-1, 1]) block(m, "gear", xc + e * 1.93 - 0.05, xc + e * 1.93 + 0.05, 0.94, 1.04, -0.95, 0.95);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, xc, o, s));
  });
}

/** The boxes that hang on the +z side between the bogies, and the sill's brackets. */
function boxes(m: MeshBuilder): void {
  const top = 1.29;
  m.scope("battery box", () => {
    block(m, "boxGrey", -1.18, 0.42, 0.37, 1.0, 0.5, 1.34);
    block(m, "boxGrey", -1.24, 0.48, 1.0, 1.05, 0.5, 1.37);
    for (const x of [-1.05, -0.38, 0.29]) {
      block(m, "gearPale", x - 0.03, x + 0.03, 0.39, 0.46, 1.33, 1.375);
      block(m, "gear", x - 0.015, x + 0.015, 0.88, 1.0, 1.33, 1.36);
    }
    for (const x of [-0.85, 0.1]) block(m, "gear", x - 0.03, x + 0.03, 0.82, 0.86, 1.33, 1.35);
  });
  m.scope("switch cabinet", () => {
    block(m, "boxGrey", 0.67, 1.43, 0.23, top, 0.5, 1.34);
    for (const [a, b, c, d] of [[0.82, 1.3, 0.69, 0.7], [0.82, 1.3, 0.28, 0.29], [0.82, 0.83, 0.29, 0.69], [1.29, 1.3, 0.29, 0.69]] as const) block(m, "gear", a, b, c, d, 1.33, 1.345);
  });
  for (const x of [-2.09, 1.74])
    m.scope(x < 0 ? "rear tool box" : "front tool box", () => {
      block(m, "boxGrey", x, x + 0.62, 0.5, 0.84, 0.98, 1.36);
      for (const d of [0.03, 0.59]) block(m, "gear", x + d - 0.02, x + d + 0.02, 0.83, top, 1.0, 1.3);
      block(m, "gear", x + 0.29, x + 0.33, 0.72, 0.86, 1.35, 1.375);
    });
  m.scope("junction box", () => block(m, "gearPale", -2.47, -2.24, 0.87, 1.04, 1.18, 1.37));
  m.scope("junction box strap", () => block(m, "gear", -2.38, -2.33, 1.03, top, 1.22, 1.3));
  m.scope("air pipe", () => m.rod("gearLight", [-2.9, 1.16, 1.24], [2.9, 1.16, 1.24], 0.022, 5));
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front damper bracket" : "rear damper bracket", () => {
      // the pale V under the sill, the yaw damper's fixed end
      const q: Ring = [[e * 3.46, top], [e * 3.72, top], [e * 3.64, 0.56], [e * 3.55, 0.56]];
      m.sweep("gearPale", "z", q, 1.385, q, 1.41);
    });
}

export function gear(m: MeshBuilder): void {
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X, e));
  });
  m.scope("equipment", () => {
    m.scope("spine", () => {
      block(m, "underframe", -2.35, 2.35, 0.62, 1.295, -0.49, 0.49);
      for (const z of [-0.72, 0.72]) m.rod("gear", [1.5, 0.95, z], [2.3, 0.95, z], 0.17, 10);
    });
    m.scope("right", () => boxes(m));
    m.scope("left", () => m.turned(0, () => boxes(m)));
  });
}
