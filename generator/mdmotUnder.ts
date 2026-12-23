// What hangs below the floor of the MAV MDmot set (mavMdmot.ts), from the same photographs as
// mdmotCab.ts: the welded bogies with coil springs beside every axle box, the engine and its boxes
// and the air tank under the motor car, the battery boxes under the trailers, the ladders under the
// motor car's doors and the step pods under the coaches' doors. Metres, model x, y over the rail.
//   motor car: box x 0.05..1.75, y 0.43..0.94; tank x -1.25..0.0, y 0.49..0.92; ladders y 0.45..0.8
//   Btx: boxes 9.3..11.4 and 13.8..14.8 m behind the buffers; step pod 6.3..7.6 m, foot y 0.50

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { coil } from "./cd163.ts";
import { block, side } from "./vehicleParts.ts";

export const WHEEL_R = 0.46;

export interface MdmotBogie {
  wb: number;
  /** Driven: final drives and a cardan shaft. */
  motor: boolean;
  /** The body's underside, which the bolster carries. */
  top: number;
}

/** A bogie at x: box side beams, deeper in the middle, horn guides and springs at each axle box, the bolster between. */
export function mdmotBogie(c: Coach, x: number, o: MdmotBogie): void {
  const m = c.m;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  const wb = o.wb / 2;
  m.bogie(() => {
    for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, WHEEL_R));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const Z = (a: number, b: number) => side(s, a, b);
        const plate = (mat: string, r: Ring, a: number, b: number) => { const [z0, z1] = Z(a, b); m.sweep(mat, "z", r, z0, r, z1); };
        // the side beam: high over the axle boxes, a deep belly between them
        plate("bogieFrame", [[x - wb - 0.52, 0.72], [x + wb + 0.52, 0.72], [x + wb + 0.52, 0.8], [x + wb + 0.44, 0.88], [x - wb - 0.44, 0.88], [x - wb - 0.52, 0.8]], 0.93, 1.12);
        plate("bogieFrame", [[x - wb + 0.42, 0.73], [x - wb + 0.6, 0.47], [x + wb - 0.6, 0.47], [x + wb - 0.42, 0.73]], 0.94, 1.11);
        for (const d of [-wb, wb]) {
          const X = x + d;
          block(m, "bogieFrame", X - 0.17, X + 0.17, ay - 0.15, ay + 0.17, ...Z(0.83, 1.13));
          const cap = ngon(12, 0.125, 0, X, ay);
          const [a, b] = Z(1.125, 1.19);
          m.sweep("axleBox", "z", cap, a, cap, b);
          // the box's wings carry a coil spring on each side, tied under the axle
          block(m, "bogieFrame", X - 0.4, X + 0.4, ay - 0.2, ay - 0.13, ...Z(0.92, 1.12));
          for (const k of [-1, 1]) coil(m, "springDark", X + k * 0.29, s * 1.02, ay - 0.135, 0.725, 0.095, 2, 6);
          for (const k of [-1, 1]) block(m, "bogieFrame", X + k * 0.525 - 0.05, X + k * 0.525 + 0.05, 0.27, 0.74, ...Z(0.66, 0.8));
        }
        // the secondary springs on their plank, and the damper beside them
        block(m, "bogieFrame", x - 0.48, x + 0.48, 0.27, 0.35, ...Z(0.92, 1.12));
        for (const k of [-1, 1]) block(m, "bogieFrame", x + k * 0.45 - 0.04, x + k * 0.45 + 0.04, 0.3, 0.6, ...Z(1.1, 1.15));
        m.rod("springDark", [x - 0.3, 0.6, s * 1.16], [x + 0.62, 0.68, s * 1.16], 0.045, 6);
        block(m, "bogieFrame", x - 0.42, x + 0.42, 0.86, o.top - 0.002, ...Z(0.7, 1.13));
      }
      block(m, "bogieFrame", x - 0.3, x + 0.3, 0.5, o.top - 0.01, -0.94, 0.94);
      for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.46) - 0.05, x + k * (wb + 0.46) + 0.05, 0.71, 0.85, -0.94, 0.94);
      block(m, "bogieFrame", x - 0.44, x + 0.44, 0.28, 0.34, -0.93, 0.93);
    });
    if (o.motor) m.scope("final drives", () => {
      for (const d of [-wb, wb]) block(m, "engine", x + d - 0.2, x + d + 0.2, 0.22, 0.7, -0.36, 0.36);
      m.rod("engine", [x - wb + 0.18, 0.46, 0], [x + wb - 0.18, 0.46, 0], 0.05, 8);
    });
  });
}

/** A rung ladder hung from the floor at x0..x1 on side s. */
export function ladder(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, top: number, rungs: number): void {
  for (const x of [x0, x1 - 0.045]) block(m, mat, x, x + 0.045, y0, top, ...side(s, 1.3, 1.36));
  for (let i = 0; i < rungs; i++) {
    const y = y0 + ((top - 0.1 - y0) * i) / Math.max(1, rungs - 0.5);
    block(m, mat, x0 + 0.02, x1 - 0.02, y + 0.004, y + 0.034, ...side(s, 1.2, 1.4));
  }
}

/** The step pod under a coach's door: two cheeks tapering to the foot, a dark back and three treads. */
export function stepPod(m: MeshBuilder, s: number, x0: number, x1: number, top: number, wide: boolean): void {
  const Z = (a: number, b: number) => side(s, a, b);
  const g = wide ? 0.32 : 0.05;
  for (const [a, k] of [[x0, -1], [x1, 1]] as const) {
    const r: Ring = [[a, 0.5], [a + k * 0.05, 0.5], [a + k * g, top - 0.002], [a, top - 0.002]];
    const [z0, z1] = Z(1.1, 1.4);
    m.sweep(wide ? "sill" : "underframe", "z", r, z0, r, z1);
  }
  block(m, "underframe", x0 + 0.004, x1 - 0.004, 0.5, top - 0.004, ...Z(1.075, 1.126));
  for (const y of [0.505, 0.76]) block(m, "sill", x0 + 0.004, x1 - 0.004, y, y + 0.035, ...Z(1.115, 1.41));
}

/** A box with a lid line and two latches, under the floor on side s. */
function chest(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, top: number, depth: number, out = 1.3): void {
  block(m, mat, x0, x1, y0, top, ...side(s, out - depth, out));
  block(m, "underframe", x0 + 0.03, x1 - 0.03, top - 0.09, top - 0.075, ...side(s, out - 0.01, out + 0.006));
  for (const t of [0.22, 0.78]) { const x = x0 + (x1 - x0) * t; block(m, "underframe", x - 0.03, x + 0.03, top - 0.17, top - 0.05, ...side(s, out - 0.01, out + 0.014)); }
}

/** Under the motor car's floor, between its bogies. */
export function motorUnderframe(m: MeshBuilder, floor: number): void {
  const top = floor - 0.004;
  m.scope("frame", () => { for (const z of [-1.25, 1.17]) block(m, "underframe", -5.7, 5.7, 0.9, top, z, z + 0.08); block(m, "underframe", -5.7, 5.7, 0.955, top, -1.2, 1.2); });
  m.scope("engine", () => {
    block(m, "engine", -2.1, 2.2, 0.36, 0.96, -0.72, 0.72);
    block(m, "engine", -1.5, 1.5, 0.27, 0.37, -0.5, 0.5);
  });
  for (const s of [-1, 1]) m.scope(s > 0 ? "right boxes" : "left boxes", () => {
    chest(m, "sill", s, 0.05, 1.75, 0.43, 0.945, 0.55);
    block(m, "underframe", 0.25, 0.32, 0.38, 0.95, ...side(s, 1.29, 1.33));
    block(m, "underframe", 1.45, 1.52, 0.38, 0.95, ...side(s, 1.29, 1.33));
    // the air tank on its straps, and the pipes along the sole bar
    const r = ngon(14, 0.215, 0, s * 1.06, 0.705);
    m.sweep("tank", "x", r, -1.2, r, -0.05);
    for (const x of [-1.0, -0.3]) { const q = ngon(14, 0.226, 0, s * 1.06, 0.705); m.sweep("underframe", "x", q, x, q, x + 0.05); block(m, "underframe", x, x + 0.05, 0.9, 0.96, ...side(s, 0.98, 1.14)); }
    chest(m, "underframe", s, -2.15, -1.4, 0.5, 0.945, 0.5, 1.26);
    for (const y of [0.965, 0.925]) m.rod("tank", [-2.2, y, s * 1.35], [2.4, y, s * 1.35], 0.013, 4);
  });
}

/** Under a trailer's floor between its bogies, boxes given as model x spans [x0, x1, foot y]. */
export function trailerUnderframe(m: MeshBuilder, floor: number, x0: number, x1: number, boxes: ReadonlyArray<readonly [number, number, number]>): void {
  const top = floor - 0.004;
  m.scope("frame", () => { for (const z of [-1.25, 1.17]) block(m, "underframe", x0, x1, 0.86, top, z, z + 0.08); block(m, "underframe", x0, x1, 0.95, top, -1.2, 1.2); });
  m.scope("boxes", () => { for (const s of [-1, 1]) for (const [a, b, y] of boxes) chest(m, "underframeBox", s, a, b, y, 0.97, 0.75, 1.27); });
  m.scope("air tank", () => {
    const mid = (boxes[0]![0] + boxes[boxes.length - 1]![1]) / 2;
    const r = ngon(12, 0.19, 0, 0, 0.72);
    m.sweep("tank", "x", r, mid - 0.9, r, mid + 0.9);
    for (const x of [mid - 0.6, mid + 0.6]) block(m, "underframe", x - 0.03, x + 0.03, 0.88, 0.955, -0.1, 0.1);
  });
  m.scope("brake rigging", () => { for (const z of [-0.45, 0.45]) m.rod("underframe", [x0 + 0.3, 0.55, z], [x1 - 0.3, 0.55, z], 0.022, 5); });
}
