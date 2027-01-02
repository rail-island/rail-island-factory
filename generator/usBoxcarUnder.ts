// Below the floor of the 50 ft boxcars (usBoxcar.ts): the 70-ton three-piece trucks, the
// centre sill with the brake gear hung round it, and the couplers with their hoses.
// Measured on QGRY 75103's truck (434 px/m) and RBOX 33023 (assets/us-boxcar/SOURCES.md).
// Metres, +X forward, +Y up, +Z right.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil, extrude } from "./dieselParts.ts";
import type { UV } from "./usCabooseParts.ts";

/** 33 in wheels on a 5 ft 8 in wheelbase. */
const WHEEL = { r: 0.419, a: 0.8635, n: 20 };
const AXLE_Y = WHEEL.r * Math.cos(Math.PI / WHEEL.n);

/** A cast plate in the side frame's plane: its convex outline (u, y), u from the truck's centre toward the end k. */
function cast(m: MeshBuilder, xc: number, k: number, pts: readonly UV[], z: [number, number], mat = "bxTruck"): void {
  const q = pts.map(([u, y]): [number, number] => [xc + k * u, y]);
  extrude(m, mat, "z", k > 0 ? q : [...q].reverse(), z);
}

/** A bearing's end cap: a triangle with rounded corners and three bolts. */
function bearing(m: MeshBuilder, x: number, s: number): void {
  const y = AXLE_Y;
  extrude(m, "bxTruck", "z", ngon(10, 0.112, 0, x, y), side(s, 0.9, 1.1));
  const cap: Array<[number, number]> = [];
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 3;
    for (const d of [-0.42, 0.42]) cap.push([x + 0.102 * Math.cos(a + d), y + 0.102 * Math.sin(a + d)]);
  }
  extrude(m, "bxCap", "z", cap, side(s, 1.1, 1.135));
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 3;
    extrude(m, "bxTruck", "z", ngon(4, 0.022, 0, x + 0.066 * Math.cos(a), y + 0.066 * Math.sin(a)), side(s, 1.135, 1.15));
  }
}

/** A bent pipe: rods from point to point, each closed, so no bend opens. */
function pipe(m: MeshBuilder, mat: string, pts: readonly Vec3[], r: number, n: number): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, pts[i]!, pts[i + 1]!, r, n);
}

/** A truck at xc: wheelsets, the cast side frames with their windows, spring nests, bolster, wedges and brake beams. */
export function boxcarTruck(m: MeshBuilder, xc: number): void {
  const { r, a, n } = WHEEL, ay = AXLE_Y;
  for (const k of [-1, 1])
    m.scope("wheelset", () => {
      const x = xc + k * a, axle = ngon(10, 0.083, 0, x, ay);
      m.sweep("bxTruck", "z", axle, -0.9, axle, 0.9, false);
      for (const s of [-1, 1]) {
        // the bright tread and rim, the dished plate set back inside them, the hub
        m.tube("bxTread", "z", x, ay, r, r * 0.83, ...side(s, 0.665, 0.8), n, Math.PI / n);
        extrude(m, "bxWheel", "z", ngon(n, r * 0.84, Math.PI / n, x, ay), side(s, 0.69, 0.765));
        extrude(m, "bxWheel", "z", ngon(10, 0.125, 0, x, ay), side(s, 0.765, 0.83));
      }
    });
  m.scope("bearings", () => { for (const k of [-1, 1]) for (const s of [-1, 1]) bearing(m, xc + k * a, s); });
  m.scope("side frames", () => {
    for (const s of [-1, 1]) {
      const z = side(s, 0.93, 1.07);
      for (const k of [-1, 1]) {
        // the top member running out over the bearing, the roof of the pedestal and its two jaws
        cast(m, xc, k, [[0.34, 0.69], [0.66, 0.69], [0.66, 0.765], [0.5, 0.78], [0.34, 0.78]], z);
        cast(m, xc, k, [[0.66, 0.62], [0.745, 0.575], [0.745, 0.75], [0.66, 0.765]], z);
        cast(m, xc, k, [[0.745, 0.575], [1.07, 0.575], [1.055, 0.66], [0.96, 0.735], [0.745, 0.75]], z);
        cast(m, xc, k, [[0.985, 0.4], [1.04, 0.4], [1.07, 0.575], [0.985, 0.575]], z);
        cast(m, xc, k, [[0.69, 0.3], [0.745, 0.33], [0.745, 0.575], [0.69, 0.604]], z);
        // the tension member from the jaw down to the spring seat, the column beside the window
        cast(m, xc, k, [[0.36, 0.135], [0.69, 0.37], [0.69, 0.6], [0.655, 0.6], [0.36, 0.36]], z);
        cast(m, xc, k, [[0.285, 0.135], [0.36, 0.135], [0.36, 0.69], [0.285, 0.69]], z);
        // the bearing adapter under the pedestal's roof, the column's guide rib
        block(m, "bxCap", xc + k * a - 0.1, xc + k * a + 0.1, ay + 0.1, 0.575, ...side(s, 0.945, 1.055));
        cast(m, xc, k, [[0.3, 0.24], [0.335, 0.24], [0.335, 0.69], [0.3, 0.69]], side(s, 1.07, 1.09));
      }
      block(m, "bxTruck", xc - 0.34, xc + 0.34, 0.69, 0.78, ...z);
      block(m, "bxTruck", xc - 0.285, xc + 0.285, 0.135, 0.2, ...z);
      // the flanges along the top and under the spring seat
      block(m, "bxTruck", xc - 0.5, xc + 0.5, 0.755, 0.785, ...side(s, 0.915, 1.09));
      block(m, "bxTruck", xc - 0.34, xc + 0.34, 0.195, 0.225, ...side(s, 0.915, 1.1));
      m.scope("springs", () => { for (const d of [-0.175, 0, 0.175]) coil(m, "bxSpring", xc + d, s * 1.015, 0.225, 0.47, 0.078, 3, 6); });
      // the bolster's end over the springs, its wedges against the columns, the side bearing
      block(m, "bxTruck", xc - 0.235, xc + 0.235, 0.47, 0.53, ...side(s, 0.9, 1.11));
      block(m, "bxTruck", xc - 0.16, xc + 0.16, 0.53, 0.66, ...side(s, 0.9, 1.1));
      for (const k of [-1, 1]) cast(m, xc, k, [[0.16, 0.53], [0.28, 0.5], [0.28, 0.655], [0.2, 0.64]], side(s, 0.95, 1.06), "bxCap");
      block(m, "bxTruck", xc - 0.12, xc + 0.12, 0.66, 0.815, ...side(s, 0.56, 0.72));
    }
  });
  m.scope("bolster", () => {
    block(m, "bxTruck", xc - 0.2, xc + 0.2, 0.42, 0.66, -0.9, 0.9);
    m.prism("bxTruck", ngon(12, 0.2, 0, xc, 0), 0.66, 0.82);
  });
  m.scope("brake beams", () => {
    for (const k of [-1, 1]) {
      const x = xc + k * 0.4;
      block(m, "bxTruck", x - 0.035, x + 0.035, 0.33, 0.42, -0.78, 0.78);
      // the shoes' heads against the treads
      for (const s of [-1, 1]) cast(m, xc, k, [[0.4, 0.24], [0.455, 0.24], [0.43, 0.36], [0.45, 0.52], [0.39, 0.52]], side(s, 0.67, 0.79), "bxCap");
      m.rod("bxTruck", [x, 0.38, 0], [xc + k * 0.14, 0.52, 0.12], 0.02, 5);
    }
  });
}

/** What the car's underframe is hung between. */
export interface UnderSpec {
  /** The floor's underside, the centre sill's foot, the truck centres, the end sill's outer face, the half width between the side sills. */
  floor: number; low: number; centre: number; end: number; half: number;
  /** The side sill's foot between the trucks: no cross-bearer hangs below it. */
  sill: number;
}

/** The centre sill, bolsters and bearers, and the air brake's reservoir, valve, cylinder, levers, rods and pipe. */
export function boxcarUnderframe(m: MeshBuilder, u: UnderSpec): void {
  const hang = Math.max(u.low + 0.03, u.sill + 0.02);
  m.scope("sills", () => {
    block(m, "bxUnder", -u.end + 0.02, u.end - 0.02, u.low, u.floor, -0.2, 0.2);
    block(m, "bxUnder", -u.end + 0.02, u.end - 0.02, u.low - 0.02, u.low, -0.29, 0.29);
    for (const e of [1, -1]) {
      block(m, "bxUnder", e * u.centre - 0.24, e * u.centre + 0.24, 0.825, u.floor, -u.half, u.half);
      block(m, "bxUnder", e * u.centre - 0.13, e * u.centre + 0.13, 0.782, 0.825, -0.75, 0.75);
    }
    for (const x of [-4.35, -2.65, -0.95, 0.95, 2.65, 4.35]) for (const s of [-1, 1]) block(m, "bxUnder", x - 0.07, x + 0.07, hang, u.floor, ...side(s, 0.2, u.half));
  });
  m.scope("brake gear", () => {
    // the two-part reservoir (domed ends) and the control valve on its bracket on the right side
    const R = (r: number): Array<[number, number]> => ngon(12, r, 0, 0.82, 0.6);
    m.sweep("bxTank", "x", R(0.2), -2.3, R(0.2), -1.35, false);
    m.sweep("bxTank", "x", R(0.1), -2.39, R(0.2), -2.3);
    m.sweep("bxTank", "x", R(0.2), -1.35, R(0.1), -1.26);
    m.tube("bxUnder", "x", 0.82, 0.6, 0.215, 0.195, -1.85, -1.79, 12);
    for (const x of [-2.1, -1.55]) m.rod("bxUnder", [x, 0.74, 0.82], [x, u.floor, 0.82], 0.025, 5);
    block(m, "bxUnder", -0.72, -0.5, 0.48, 0.74, 0.62, 0.98);
    block(m, "bxTank", -0.7, -0.52, 0.52, 0.7, 0.98, 1.08);
    m.rod("bxUnder", [-0.61, 0.74, 0.8], [-0.61, u.floor, 0.8], 0.04, 6);
    pipe(m, "bxPipe", [[-1.28, 0.62, 0.86], [-0.95, 0.62, 0.9], [-0.72, 0.6, 0.82]], 0.016, 5);
    // the brake cylinder on the left side, its push rod, the live lever and the rods to both trucks
    const C = (r: number): Array<[number, number]> => ngon(12, r, 0, -0.72, 0.62);
    m.sweep("bxTank", "x", C(0.15), 0.2, C(0.15), 0.72);
    m.sweep("bxTank", "x", C(0.15), 0.72, C(0.07), 0.82);
    for (const x of [0.28, 0.62]) m.rod("bxUnder", [x, 0.74, -0.72], [x, u.floor, -0.72], 0.03, 5);
    m.rod("bxPipe", [0.82, 0.62, -0.72], [1.28, 0.62, -0.72], 0.024, 6);
    m.slab("bxUnder", [[1.25, 0.6, -0.95], [1.34, 0.6, -0.95], [1.34, 0.6, 0.35], [1.25, 0.6, 0.35]], [0, 0.03, 0]);
    m.rod("bxPipe", [1.3, 0.575, -0.3], [u.centre - 0.42, 0.52, -0.12], 0.018, 5);
    m.rod("bxPipe", [1.3, 0.575, 0.3], [-u.centre + 0.42, 0.52, 0.12], 0.018, 5);
    // the slack adjuster in the long rod, the hand brake's rod to the B end
    m.rod("bxTank", [-3.4, 0.5496, 0.1926], [-2.6, 0.5564, 0.2155], 0.042, 8);
    m.rod("bxPipe", [1.3, 0.645, -0.9], [-u.end + 0.35, 0.7, -0.72], 0.012, 4);
    // the brake pipe with its bends, along the whole car
    pipe(m, "bxPipe", [[-u.end + 0.1, 0.72, 0.36], [-u.centre + 1.35, 0.72, 0.36], [-u.centre + 1.6, 0.69, 0.52], [u.centre - 1.6, 0.69, 0.52], [u.centre - 1.35, 0.72, 0.36], [u.end - 0.1, 0.72, 0.36]], 0.021, 6);
    pipe(m, "bxPipe", [[-0.61, 0.69, 0.52], [-0.61, 0.66, 0.64]], 0.018, 5);
  });
}

/** A knuckle coupler on end e with its shank, lever, angle cock and hose: the end sill's face at |x| = sill, the coupler's at |x| = face. */
export function boxcarCoupler(m: MeshBuilder, e: number, sill: number, face: number, y: number): void {
  const piece = (pts: readonly UV[], y0: number, y1: number): void => {
    const ring = pts.map(([d, z]): [number, number] => [e * d, e * z]).reverse();
    m.prism("knuckle", ring, y0, y1);
    m.cap("knuckle", ring, y0, false);
  };
  const f = face;
  m.scope("knuckle", () => {
    piece([[sill - 0.3, -0.085], [f - 0.27, -0.085], [f - 0.27, 0.085], [sill - 0.3, 0.085]], y - 0.085, y + 0.075);
    // the head with its guard arm, the hub, the knuckle's nose
    piece([[f - 0.31, -0.11], [f - 0.2, -0.2], [f - 0.02, -0.215], [f - 0.02, -0.14], [f - 0.15, -0.01], [f - 0.31, -0.005]], y - 0.17, y + 0.14);
    piece([[f - 0.31, -0.007], [f - 0.15, -0.012], [f - 0.11, 0.055], [f - 0.11, 0.18], [f - 0.24, 0.13]], y - 0.14, y + 0.115);
    piece([[f - 0.14, 0.05], [f, 0.05], [f, 0.135], [f - 0.09, 0.185], [f - 0.14, 0.165]], y - 0.135, y + 0.11);
    m.rod("knuckle", [e * (f - 0.145), y + 0.11, e * 0.11], [e * (f - 0.145), y + 0.155, e * 0.11], 0.028, 6);
  });
  m.scope("uncoupling lever", () => {
    // from its handle at the car's left corner, seen from the end, along the end sill to the head
    const x = e * (sill + 0.075);
    pipe(m, "bxPipe", [[e * (sill + 0.14), 0.66, e * 1.36], [x, 0.92, e * 1.3], [x, 0.92, e * 0.24], [e * (f - 0.2), y + 0.16, e * 0.09]], 0.014, 5);
    block(m, "bxUnder", Math.min(e * sill, e * (sill + 0.095)), Math.max(e * sill, e * (sill + 0.095)), 0.9, 0.94, e * 1.13 - 0.02, e * 1.13 + 0.02);
  });
  m.scope("air hose", () => {
    const z = -e * 0.36, x = (d: number): number => e * (sill + d);
    pipe(m, "bxPipe", [[x(-0.1), 0.72, z], [x(0.13), 0.72, z]], 0.024, 6);
    block(m, "bxPipe", Math.min(x(0.1), x(0.17)), Math.max(x(0.1), x(0.17)), 0.69, 0.77, z - 0.04, z + 0.04);
    const hose: Vec3[] = [[x(0.15), 0.71, z], [x(0.2), 0.56, z + e * 0.02], [x(0.26), 0.43, z + e * 0.07], [x(0.31), 0.37, z + e * 0.14], [x(0.34), 0.38, z + e * 0.2]];
    pipe(m, "rubber", hose, 0.027, 5);
    m.rod("bxCap", hose[4]!, [x(0.365), 0.41, z + e * 0.24], 0.036, 6);
  });
}
