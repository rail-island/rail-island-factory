// The running gear and the underfloor of the British Railways Mark 1 coach (gbMk1CoachBody.ts):
//   BR1 bogie (photo-tso-4614.jpg, photo-br-mk-i-tso-no-s4224-51161170453.jpg): a riveted plate frame
//     0.56 - 0.92 with a flange, long leaf springs bowed down over every axle box and hung on cups at
//     their ends, two short coils and their swing links in the middle, a tie bar between the boxes
//   Commonwealth bogie (photo-commonwealth-bogie-52420980516.jpg): a cast frame arched over the boxes,
//     low equalising beams on two coils a side, the bolster's coils between its hangers, yellow covers
//   underfloor: solebars, truss, battery box, dynamo, vacuum cylinders, footboards

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side as zs } from "./vehicleParts.ts";
import type { Pt } from "./csdCoachParts.ts";
import { bent } from "./coachKit.ts";
import { coil, fan, plug } from "./deIcCoachBody.ts";
import { FOOT, MK1_L, WHEEL_R, X, type Mk1Unit } from "./gbMk1CoachShape.ts";

const HALF_WB = 1.295;
const WHEEL_N = 20;
/** The axle's height: the wheel stands on a flat. */
const AXLE = WHEEL_R * Math.cos(Math.PI / WHEEL_N);

function wheelset(m: MeshBuilder, x: number): void {
  const axle = ngon(8, 0.08, 0, x, AXLE);
  m.sweep("gear", "z", axle, -1.0, axle, 1.0, false);
  for (const s of [-1, 1]) {
    const wheel = ngon(WHEEL_N, WHEEL_R, Math.PI / WHEEL_N, x, AXLE);
    const [a, b] = zs(s, 0.665, 0.8);
    m.sweep("tread", "z", wheel, a, wheel, b);
    fan(m, "wheel", ngon(14, WHEEL_R * 0.9, 0, x, AXLE).map(([u, h]): Vec3 => [u, h, s * 0.803]), [0, 0, s]);
    fan(m, "gear", ngon(10, 0.16, 0, x, AXLE).map(([u, h]): Vec3 => [u, h, s * 0.807]), [0, 0, s]);
    // the block of the clasp brake on the rim's outer side
    for (const d of [-Math.sign(x) || 1]) {
      const shoe: Pt[] = [[x + d * 0.44, 0.3], [x + d * 0.53, 0.3], [x + d * 0.53, 0.62], [x + d * 0.455, 0.62]];
      const ring = d > 0 ? shoe : shoe.slice().reverse();
      const [e, f] = zs(s, 0.68, 0.79);
      m.sweep("gear", "z", ring, e, ring, f);
    }
  }
}

type Bar = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => void;

/** One side of a BR1 bogie, on the right. */
function br1Side(m: MeshBuilder, x: number): void {
  const bar: Bar = (mat, a, b, y0, y1, z0, z1) => block(m, mat, x + a, x + b, y0, y1, z0, z1);
  m.scope("frame", () => {
    const plate: Pt[] = [[-2.18, 0.6], [-1.9, 0.57], [1.9, 0.57], [2.18, 0.6], [2.18, 0.82], [1.95, 0.915], [-1.95, 0.915], [-2.18, 0.82]];
    const ring = plate.map(([u, y]): Pt => [x + u, y]);
    m.sweep("bogie", "z", ring, 0.96, ring, 0.985);
    bar("bogie", -1.95, 1.95, 0.916, 0.936, 0.9, 1.1);
    for (const s of [-1, 1]) {
      // the flange along the falling end, the headstock's end
      const fall: Pt[] = [[x + s * 1.95, 0.916], [x + s * 2.2, 0.813], [x + s * 2.2, 0.833], [x + s * 1.95, 0.936]];
      m.sweep("bogie", "z", s < 0 ? fall : fall.slice().reverse(), 0.9, s < 0 ? fall : fall.slice().reverse(), 1.1);
      bar("bogie", s * 2.18 - 0.02, s * 2.18 + 0.02, 0.6, 0.82, 0.9, 1.09);
      // the stiffeners of the plate
      bar("bogie", s * 0.68 - 0.012, s * 0.68 + 0.012, 0.74, 0.918, 0.983, 1.07);
    }
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const c = s * HALF_WB;
      const u = x + c;
      bar("axleBox", c - 0.13, c + 0.13, 0.3, 0.6, 0.86, 1.15);
      bar("axleBox", c - 0.105, c + 0.105, 0.34, 0.56, 1.145, 1.17);
      // the guides either side, toothed by their bolts, the keep under them
      for (const d of [-1, 1]) {
        const g: Pt[] = [[u + d * 0.16, 0.2], [u + d * 0.235, 0.2], [u + d * 0.3, 0.58], [u + d * 0.16, 0.58]];
        const ring = d > 0 ? g : g.slice().reverse();
        m.sweep("bogie", "z", ring, 0.95, ring, 1.03);
        bar("gear", c + d * 0.2 - 0.02, c + d * 0.2 + 0.02, 0.26, 0.52, 1.02, 1.048);
      }
      bar("bogie", c - 0.27, c + 0.27, 0.17, 0.202, 0.95, 1.04);
      // the leaf spring bowed down over the box, its plates in steps, the buckle round them
      for (const [k, half] of [0.79, 0.6, 0.4].entries()) {
        const top = 0.655 - k * 0.026;
        bent(m, "spring", (k ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1]).map((t): [number, number, number, number] => [u + t * half, top + 0.19 * (t * half) ** 2, 1.0, 1.09]), 0.022);
      }
      bar("gear", c - 0.065, c + 0.065, 0.585, 0.675, 0.99, 1.105);
      // its ends' cups and hangers
      for (const d of [-0.79, 0.79]) {
        m.rod("gear", [u + d, 0.5, 1.045], [u + d, 0.8, 1.045], 0.024, 4, false);
        plug(m, "gear", "z", 6, 0.048, u + d, 0.785, 1.0, 1.1);
        const [low, up] = [ngon(6, 0.05, 0, u + d, 1.045), ngon(6, 0.072, 0, u + d, 1.045)];
        m.loft("gear", low, 0.5, up, 0.615);
        m.cap("gear", low, 0.5, false);
      }
    });
  m.scope("bolster", () => {
    for (const d of [-0.28, 0.28]) {
      coil(m, x + d, 1.07, 0.1, 0.285, 0.53, 3);
      // the swing link from its cup at the frame's head to the spring's seat
      m.rod("gear", [x + d, 0.53, 1.07], [x + d, 0.84, 1.07], 0.026, 6, false);
      bar("gear", d - 0.085, d + 0.085, 0.83, 0.9, 0.984, 1.14);
      bar("gear", d - 0.1, d + 0.1, 0.53, 0.56, 0.97, 1.17);
    }
    bar("bogie", -0.45, 0.45, 0.262, 0.287, 0.9, 1.17);
    bar("bogie", -0.16, 0.16, 0.36, 0.5, 0.95, 1.14);
    bar("axleBox", -0.12, 0.12, 0.385, 0.475, 1.14, 1.155);
  });
  m.rod("gear", [x - HALF_WB - 0.25, 0.186, 1.03], [x + HALF_WB + 0.25, 0.186, 1.03], 0.02, 5);
}

/** One side of a Commonwealth bogie, on the right. */
function commonwealthSide(m: MeshBuilder, x: number): void {
  const bar: Bar = (mat, a, b, y0, y1, z0, z1) => block(m, mat, x + a, x + b, y0, y1, z0, z1);
  const cast = (pts: readonly Pt[], z0: number, z1: number, mat = "bogie") => { const ring = pts.map(([u, y]): Pt => [x + u, y]); m.sweep(mat, "z", ring, z0, ring, z1); };
  /** Mirrored for the other axle. */
  const pair = (pts: readonly Pt[], z0: number, z1: number, mat = "bogie") => { cast(pts, z0, z1, mat); cast(pts.map(([u, y]): Pt => [-u, y]).reverse(), z0, z1, mat); };
  m.scope("frame", () => {
    cast([[-1.02, 0.64], [1.02, 0.64], [1.02, 0.8], [-1.02, 0.8]], 0.95, 1.1);
    // over the boxes, falling to the thin ends
    pair([[1.02, 0.6], [1.5, 0.62], [1.62, 0.7], [1.45, 0.8], [1.02, 0.8]], 0.95, 1.1);
    pair([[1.5, 0.56], [2.07, 0.56], [2.07, 0.675], [1.62, 0.7], [1.5, 0.62]], 0.95, 1.1);
    pair([[1.03, 0.17], [1.1, 0.17], [1.1, 0.605], [0.9, 0.64], [0.86, 0.64]], 0.97, 1.09);
    pair([[1.49, 0.17], [1.56, 0.17], [1.74, 0.56], [1.49, 0.62]], 0.97, 1.09);
  });
  for (const s of [-1, 1])
    m.scope(s < 0 ? "axle box 1" : "axle box 2", () => {
      const c = s * HALF_WB;
      bar("gear", c - 0.155, c + 0.155, 0.25, 0.53, 0.86, 1.1);
      bar("axleBox", c - 0.1, c + 0.1, 0.53, 0.58, 0.9, 1.09);
      bar("gear", c - 0.19, c + 0.19, 0.172, 0.215, 0.98, 1.1);
      plug(m, "axleCover", "z", 10, 0.115, x + c, AXLE - 0.03, 1.1, 1.15);
      fan(m, "axleLid", ngon(7, 0.06, 0, x + c, AXLE - 0.03).map(([u, y]): Vec3 => [u, y, 1.154]), [0, 0, 1]);
      // the coil on the equalising beam, its seats
      const k = s * 0.76;
      coil(m, x + k, 1.03, 0.115, 0.335, 0.6, 3);
      bar("bogie", k - 0.13, k + 0.13, 0.6, 0.642, 0.92, 1.14);
      const seat: Pt[] = [[k - 0.14, 0.3], [k - 0.05, 0.18], [k + 0.05, 0.18], [k + 0.14, 0.3], [k + 0.14, 0.335], [k - 0.14, 0.335]];
      cast(seat, 0.93, 1.13, "gear");
    });
  m.scope("equalising beam", () => {
    cast([[-0.86, 0.09], [0.86, 0.09], [0.94, 0.2], [-0.94, 0.2]], 0.9, 0.96, "gear");
    pair([[0.86, 0.09], [1.02, 0.25], [1.06, 0.48], [0.95, 0.48], [0.88, 0.2]], 0.9, 0.96, "gear");
  });
  m.scope("bolster", () => {
    cast([[-0.37, 0.16], [0.37, 0.16], [0.4, 0.24], [0.4, 0.28], [-0.4, 0.28], [-0.4, 0.24]], 0.85, 1.14, "gear");
    bar("bogie", -0.33, 0.33, 0.28, 0.325, 0.9, 1.12);
    for (const d of [-0.17, 0.15]) coil(m, x + d, 1.0, 0.12, 0.325, 0.56, 3);
    bar("bogie", -0.34, 0.26, 0.56, 0.6, 0.9, 1.12);
    bar("bogie", -0.14, 0.16, 0.6, 0.77, 1.09, 1.15);
    for (const d of [-0.42, 0.4]) {
      bar("gear", d - 0.022, d + 0.022, 0.16, 0.74, 1.1, 1.13);
      plug(m, "gear", "z", 6, 0.065, x + d, 0.76, 1.09, 1.15);
    }
    // the damper upright and the lying traction rod
    m.rod("damper", [x + 0.27, 0.53, 1.19], [x + 0.27, 0.78, 1.19], 0.045, 7);
    m.rod("gear", [x + 0.27, 0.34, 1.19], [x + 0.27, 0.53, 1.19], 0.032, 6);
    bar("gear", 0.2, 0.34, 0.3, 0.345, 1.1, 1.22);
    m.rod("gear", [x - 0.66, 0.49, 1.2], [x + 0.04, 0.49, 1.2], 0.026, 6);
    for (const d of [-0.66, 0.02]) plug(m, "gear", "z", 7, 0.07, x + d, 0.49, 1.12, 1.235);
    bar("bogie", -0.75, -0.57, 0.52, 0.76, 1.1, 1.17);
  });
}

/** A bogie at Factory x: `cast` the Commonwealth's, else the BR1. */
export function mk1Bogie(m: MeshBuilder, x: number, cast: boolean): void {
  const half = cast ? commonwealthSide : br1Side;
  m.bogie(() => {
    for (const d of [-HALF_WB, HALF_WB]) m.scope("wheelset", () => wheelset(m, x + d));
    m.scope("side 1", () => half(m, x));
    m.scope("side 2", () => m.turned(x, () => half(m, x)));
    m.scope("cross beams", () => {
      for (const d of [-0.62, 0.62]) block(m, "bogie", x + d - 0.08, x + d + 0.08, 0.58, 0.8, -0.96, 0.96);
      for (const d of [-2.1, 2.1]) block(m, "bogie", x + d - 0.04, x + d + 0.04, 0.6, 0.78, -0.95, 0.95);
      block(m, "gear", x - 0.3, x + 0.3, 0.36, 0.56, -0.9, 0.9);
      block(m, "gear", x - 0.22, x + 0.22, 0.56, 1.0, -0.6, 0.6);
    });
  });
}

/** A footboard under a door, on its brackets. */
function board(m: MeshBuilder, s: number, d0: number, d1: number, y: number, brackets = true): void {
  block(m, "board", X(d0), X(d1), y - 0.035, y, ...zs(s, 1.2, 1.405));
  if (brackets) for (const d of [d0 + 0.12, d1 - 0.15]) block(m, "underframe", X(d), X(d + 0.03), y - 0.09, y - 0.034, ...zs(s, 1.2, 1.37));
}

/** What hangs under the floor between the bogies. */
export function mk1Underfloor(m: MeshBuilder, unit: Mk1Unit): void {
  const bsk = unit === "bsk";
  m.scope("solebars", () => {
    block(m, "underframe", X(0.19), X(MK1_L - 0.19), 1.06, FOOT - 0.002, -1.285, 1.285);
    // the channel's lower flange
    for (const s of [-1, 1]) block(m, "underframe", X(0.19), X(MK1_L - 0.19), 1.05, 1.066, ...zs(s, 1.2, 1.3));
  });
  m.scope("frame under the floor", () => {
    for (const s of [-1, 1]) block(m, "dark", X(4.95), X(MK1_L - 4.95), 0.94, 1.062, ...zs(s, 0.42, 0.52));
    for (const d of [5.6, 8.1, 11.6, 14.1]) block(m, "dark", X(d), X(d + 0.08), 0.9, 1.0605, -1.1, 1.1);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "truss 1" : "truss 2", () => {
      const z: [number, number] = zs(s, 1.0, 1.07) as [number, number];
      const [a, b] = [7.25, 12.41];
      const sway = (q: readonly Pt[]) => { const ring = q.map(([d, y]): Pt => [X(d), y]); m.sweep("underframe", "z", ring, z[0], ring, z[1]); };
      sway([[a, 0.6], [b, 0.6], [b, 0.675], [a, 0.675]]);
      sway([[b, 0.6], [14.25, 0.985], [14.25, 1.061], [b, 0.675]]);
      sway([[5.41, 0.985], [a, 0.6], [a, 0.675], [5.41, 1.061]]);
      for (const d of [a, 9.83, b]) block(m, "underframe", X(d) - 0.035, X(d) + 0.035, 0.675, 1.061, z[0] + 0.01, z[1] - 0.01);
    });
  // the battery box either side: two lids with their hinges and handles
  const at = bsk ? 8.45 : 10.33;
  for (const s of [-1, 1])
    m.scope(s > 0 ? "battery box 1" : "battery box 2", () => {
      const out = (d0: number, d1: number, y0: number, y1: number, e: number, mat: string) => block(m, mat, X(at + d0), X(at + d1), y0, y1, ...zs(s, mat === "gear" ? 1.214 : 1.21, 1.22 + e));
      block(m, "box", X(at), X(at + 1.46), 0.4, 1.04, ...zs(s, 0.62, 1.22));
      for (const d of [0.05, 0.75]) {
        out(d, d + 0.66, 0.44, 0.98, 0.012, "boxLid");
        out(d + 0.2, d + 0.46, 0.73, 0.765, 0.035, "gear");
        for (const h of [0.1, 0.53]) out(d + h, d + h + 0.04, 0.84, 1.0, 0.025, "gear");
      }
      // the hangers of the box
      for (const d of [0.02, 1.4]) block(m, "underframe", X(at + d), X(at + d + 0.05), 1.03, 1.062, ...zs(s, 0.7, 1.24));
    });
  m.scope("vacuum cylinders", () => {
    for (const [d, z] of [[6.92, 0.66], [12.9, -0.66]] as const) {
      const drum = ngon(10, 0.27, 0, X(d), z);
      const low = ngon(10, 0.2, 0, X(d), z);
      m.loft("drum", drum, 0.56, drum, 0.99);
      m.loft("drum", low, 0.5, drum, 0.56, false);
      m.cap("drum", low, 0.5, false);
      m.rod("gear", [X(d), 0.3, z], [X(d), 0.5, z], 0.03, 6);
      // the V hanger beside it and the brake shaft in its foot
      const g = d - 0.5;
      const o = Math.sign(z);
      for (const e of [-1, 1]) m.slab("underframe", [[X(g) + e * 0.25, 1.062, o * 1.1], [X(g) + e * 0.31, 1.062, o * 1.1], [X(g) + e * 0.035, 0.43, o * 1.1], [X(g) - e * 0.025, 0.43, o * 1.1]], [0, 0, -o * 0.03]);
      plug(m, "gear", "z", 8, 0.06, X(g), 0.45, o * 1.06, o * 1.13);
      m.rod("gear", [X(g), 0.45, -0.6 * o], [X(g), 0.45, o * 1.08], 0.035, 6);
      m.rod("gear", [X(g), 0.4, o * 0.3], [X(d < MK1_L / 2 ? 4.3 : 15.3), 0.33, o * 0.3], 0.018, 5);
    }
  });
  m.scope("dynamo", () => {
    const d = bsk ? 14.4 : 13.85;
    fan(m, "drum", ngon(12, 0.2, Math.PI / 12, X(d), 0.56).map(([u, y]): Vec3 => [u, y, 0.3]), [0, 0, -1]);
    plug(m, "drum", "z", 12, 0.2, X(d), 0.56, 0.3, 0.96);
    plug(m, "drum", "z", 10, 0.13, X(d), 0.56, 0.96, 1.02);
    plug(m, "gear", "z", 7, 0.05, X(d), 0.56, 1.02, 1.06);
    for (const z of [0.45, 0.8]) block(m, "underframe", X(d) - 0.05, X(d) + 0.05, 0.72, 1.056, z, z + 0.05);
    // the belt to the inner axle
    for (const y of [0.4, 0.72]) m.rod("dark", [X(d), y, 0.25], [X(15.62), y > 0.5 ? 0.57 : 0.31, 0.25], 0.016, 4);
  });
  m.scope("footboards", () => {
    for (const s of [-1, 1]) {
      if (bsk) {
        board(m, s, 0.1, 1.0, 1.05, false);
        board(m, s, 9.85, 11.65, 1.05, false);
        board(m, s, 13.6, 14.9, 1.05, false);
        board(m, s, 16.62, 17.9, 1.05, false);
        // the long low step under the guard's and the passengers' doors, on its hangers
        block(m, "board", X(10.02), X(11.81), 0.445, 0.485, ...zs(s, 1.14, 1.36));
        for (const d of [10.12, 10.9, 11.66]) block(m, "underframe", X(d), X(d + 0.045), 0.48, 1.062, ...zs(s, 1.15, 1.19));
      } else {
        board(m, s, 0.1, 1.0, 1.05);
        board(m, s, 8.72, 9.54, 1.05);
        board(m, s, 17.38, 18.3, 1.05);
      }
    }
  });
}
