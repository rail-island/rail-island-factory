// The well car's 70-ton three-piece trucks (usWellCar.ts): 33 in wheels on a 5 ft 8 in wheelbase, as the
// wheels' span on DTTX 455501 (2.52 m) and its load limit ask for; the 125-ton trucks of the articulated
// cars have 38 in wheels on 6 ft. The frame follows assets/us-well-car/photo-dttx-724681-*.jpg: two
// triangular windows beside the spring nest, the diagonals worn bright. Metres, +X forward, +Y up.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil, extrude } from "./dieselParts.ts";
import type { UV } from "./usCabooseParts.ts";

const WHEEL = { r: 0.419, a: 0.8635, n: 18 };
const AXLE_Y = WHEEL.r * Math.cos(Math.PI / WHEEL.n);

/** A cast plate in the side frame's plane: its convex outline (u, y), u from the truck's centre toward the end k. */
function cast(m: MeshBuilder, xc: number, k: number, pts: readonly UV[], z: [number, number], mat = "wcTruck"): void {
  const q = pts.map(([u, y]): [number, number] => [xc + k * u, y]);
  extrude(m, mat, "z", k > 0 ? q : [...q].reverse(), z);
}

/** A wheel at x on side s, a flat of its 18 sides on the rail: the tread with its rim, the plate dished in behind the rim, the hub; its back plain. */
function wheel(m: MeshBuilder, x: number, s: number): void {
  const { r, n } = WHEEL, rim = r * 0.84;
  const P = (q: number, i: number, z: number): Vec3 => {
    const a = (i * 2 * Math.PI) / n;
    return [x + q * Math.cos(a), AXLE_Y + q * Math.sin(a), s * z];
  };
  for (let i = 0; i < n; i++) {
    const am = (2 * Math.PI * (i + 0.5)) / n, out: Vec3 = [Math.cos(am), Math.sin(am), 0];
    const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, normal: Vec3): void => m.facets(mat, [a, b, c, a, c, d], normal);
    quad("wcTread", P(r, i, 0.665), P(r, i + 1, 0.665), P(r, i + 1, 0.8), P(r, i, 0.8), out);
    quad("wcTread", P(r, i, 0.8), P(r, i + 1, 0.8), P(rim, i + 1, 0.8), P(rim, i, 0.8), [0, 0, s]);
    // the plate falls from the rim to a ring beside the hub: a cone, no step to close
    quad("wcWheelPlate", P(rim, i, 0.8), P(rim, i + 1, 0.8), P(0.13, i + 1, 0.755), P(0.13, i, 0.755), [0, 0, s]);
    m.facets("wcWheelPlate", [P(r, i, 0.665), P(r, i + 1, 0.665), [x, AXLE_Y, s * 0.665]], [0, 0, -s]);
  }
  const hub = ngon(8, 0.14, 0, x, AXLE_Y);
  m.sweep("wcWheelPlate", "z", hub, s * 0.74, hub, s * 0.83);
}

/** A truck at xc. */
export function wellTruck(m: MeshBuilder, xc: number): void {
  const { a } = WHEEL, ay = AXLE_Y;
  for (const k of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + k * a, axle = ngon(8, 0.083, 0, x, ay);
      m.sweep("wcTruck", "z", axle, -0.94, axle, 0.94, false);
      for (const s of [-1, 1]) wheel(m, x, s);
    });
  m.scope("bearings", () => {
    for (const k of [-1, 1]) for (const s of [-1, 1]) {
      const x = xc + k * a;
      extrude(m, "wcTruck", "z", ngon(8, 0.112, Math.PI / 8, x, ay), side(s, 0.93, 1.1));
      // the turning end cap, three-cornered
      extrude(m, "wcCast", "z", ngon(6, 0.085, 0, x, ay), side(s, 1.1, 1.14));
    }
  });
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.93, 1.07);
      for (const k of [-1, 1]) {
        // the top member out over the bearing, the pedestal's roof and its outer jaw
        cast(m, xc, k, [[0.34, 0.69], [0.66, 0.655], [0.745, 0.575], [0.745, 0.75], [0.66, 0.765], [0.34, 0.785]], z);
        cast(m, xc, k, [[0.745, 0.575], [1.07, 0.575], [1.055, 0.66], [0.96, 0.735], [0.745, 0.75]], z);
        cast(m, xc, k, [[0.985, 0.4], [1.04, 0.4], [1.07, 0.575], [0.985, 0.575]], z);
        // the diagonal from the jaw down to the spring seat, its worn edge, the column beside the window
        cast(m, xc, k, [[0.36, 0.135], [0.7, 0.36], [0.745, 0.575], [0.66, 0.6], [0.36, 0.33]], z);
        cast(m, xc, k, [[0.37, 0.16], [0.69, 0.375], [0.7, 0.42], [0.37, 0.2]], side(s, 1.07, 1.085), "wcCast");
        cast(m, xc, k, [[0.285, 0.135], [0.36, 0.135], [0.36, 0.69], [0.285, 0.69]], z);
      }
      block(m, "wcTruck", xc - 0.34, xc + 0.34, 0.69, 0.785, ...side(s, 0.92, 1.085));
      block(m, "wcTruck", xc - 0.34, xc + 0.34, 0.135, 0.22, ...side(s, 0.92, 1.1));
      m.scope("springs", () => { for (const d of [-0.18, 0, 0.18]) coil(m, "wcSpring", xc + d, s * 1.015, 0.22, 0.47, 0.08, 2, 5); });
      // the spring nest's inner coils, dark behind the outer ones
      block(m, "wcTruck", xc - 0.285, xc + 0.285, 0.22, 0.47, ...side(s, 0.925, 0.945));
      // the bolster's end over the springs, its wedges against the columns, the side bearing
      block(m, "wcTruck", xc - 0.235, xc + 0.235, 0.47, 0.66, ...side(s, 0.9, 1.11));
      for (const k of [-1, 1]) cast(m, xc, k, [[0.235, 0.49], [0.283, 0.47], [0.283, 0.66], [0.235, 0.64]], side(s, 0.95, 1.06), "wcCast");
      block(m, "wcTruck", xc - 0.12, xc + 0.12, 0.66, 0.815, ...side(s, 0.56, 0.72));
    }
  });
  m.scope("bolster", () => {
    block(m, "wcTruck", xc - 0.2, xc + 0.2, 0.42, 0.66, -0.9, 0.9);
    m.prism("wcTruck", ngon(8, 0.2, Math.PI / 8, xc, 0), 0.66, 0.82);
  });
  m.scope("brake beams", () => {
    for (const k of [-1, 1]) {
      block(m, "wcTruck", xc + k * 0.4 - 0.035, xc + k * 0.4 + 0.035, 0.33, 0.42, -0.78, 0.78);
      // the shoes' heads against the treads
      for (const s of [-1, 1]) cast(m, xc, k, [[0.4, 0.24], [0.455, 0.24], [0.43, 0.36], [0.45, 0.52], [0.39, 0.52]], side(s, 0.67, 0.79), "wcCast");
    }
  });
}
