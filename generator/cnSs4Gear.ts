// The running gear, the underframe's boxes, the drawgear and the pilot of one SS4G section (cnSs4.ts), placed
// through the cameras solved for cnSs4Body.ts, most of it on SS4 1072's near side. Bogie centres 8.2 m apart
// (3.9 and 12.1 m from the joint), wheelbase 2.9 m, 1.25 m wheels. x ahead of the plane between the sections:
//
// - each bogie side: box frame, a coil each side of the axle boxes, the upright damper on their inner side with
//   the axle's copper earthing ring beside it, two coils and a window in the middle, under it the low traction
//   bar that runs from a bracket behind the bogie (the same way at both) down to 0.24 m;
// - between the bogies the transformer's box flush with the sides (7.66 - 9.2 m), a smaller one either end;
// - under the cab door a ladder with an open step at 0.42 and 0.86 m; an air vessel ahead of it and at the joint;
// - the pilot: three red tubes bowed round under the skirt, each shorter than the one above, drawn together
//   behind the corners, on four posts over a tapering red blade with a step at each end.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { sweepZ } from "./czElectricKit.ts";
import { COUPLER_Y, FRONT, INNER, SKIRT_X, SILL } from "./cnSs4Body.ts";
import { boss, drum, fan, glyphs, pipe, spring, strip, type Glyph } from "./cnSs4Kit.ts";
import type { Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";

export const BOGIES = [12.1, 3.9] as const;
export const HALF_BASE = 1.45;
export const WHEEL_R = 0.625;
const SIDES = 20;
/** A flat down: the wheel's lowest points lie on the rail. */
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(6, 0.085, 0, x, AXLE_Y);
    m.sweep("gearLight", "z", axle, -0.9, axle, 0.9, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tyre", ngon(SIDES, WHEEL_R, Math.PI / SIDES, x, AXLE_Y), side(s, 0.665, 0.8));
      drum(m, "wheel", x, AXLE_Y, WHEEL_R * 0.88, 14, s, 0.79, 0.81);
    }
  });
}

function bogieSide(m: MeshBuilder, xc: number, s: number): void {
  const at = (d: number, y: number, z: number): Vec3 => [xc + d, y, s * z];
  const plate = (mat: string, line: ReadonlyArray<readonly [number, number, number]>, z0: number, z1: number): void => {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!;
      const q: Ring = [[xc + a[0], a[1]], [xc + b[0], b[1]], [xc + b[0], b[2]], [xc + a[0], a[2]]];
      const z = side(s, z0, z1);
      m.sweep(mat, "z", q, z[0], q, z[1], true);
    }
  };
  m.scope("frame", () => plate("gear", [[-2.12, 0.86, 1.04], [-1.02, 0.86, 1.08], [-0.66, 0.66, 1.06], [0.66, 0.66, 1.06], [1.02, 0.86, 1.08], [2.12, 0.86, 1.04]], 0.94, 1.13));
  m.scope("middle", () => {
    // the cast seat with its window, a coil each side of it up to the sill
    block(m, "gearPale", xc - 0.72, xc + 0.72, 0.56, 0.64, ...side(s, 1.1, 1.3));
    for (const d of [-0.28, 0.28]) block(m, "gearPale", xc + d - 0.06, xc + d + 0.06, 0.63, 0.9, ...side(s, 1.14, 1.28));
    block(m, "gearPale", xc - 0.34, xc + 0.34, 0.86, 0.96, ...side(s, 1.12, 1.3));
    for (const d of [-0.52, 0.52]) spring(m, xc + d, s * 1.2, 0.64, 1.06, 0.115, 3);
    for (const d of [-0.52, 0.52]) block(m, "gear", xc + d - 0.13, xc + d + 0.13, 1.05, 1.1, ...side(s, 1.05, 1.32));
  });
  m.scope("axle boxes", () => {
    for (const e of [-1, 1]) {
      const d = e * HALF_BASE, x = xc + d;
      const box: Ring = [[x - 0.2, 0.46], [x - 0.12, 0.38], [x + 0.12, 0.38], [x + 0.2, 0.46], [x + 0.2, 0.84], [x - 0.2, 0.84]];
      sweepZ(m, "gearLight", box, side(s, 0.88, 1.17));
      drum(m, "gearLight", x, AXLE_Y, 0.16, 10, s, 1.16, 1.24);
      drum(m, e < 0 ? "copper" : "gearPale", x, AXLE_Y, 0.1, 8, s, 1.23, 1.3);
      block(m, "gear", x - 0.5, x + 0.5, 0.36, 0.43, ...side(s, 0.95, 1.22));
      for (const k of [-0.34, 0.34]) spring(m, x + k, s * 1.07, 0.43, 0.88, 0.115, 3);
      // the thick upright damper on the axle's inner side
      const p = d - e * 0.5;
      m.rod("gearPale", at(p, 0.43, 1.29), at(p, 0.84, 1.29), 0.075, 8);
      m.rod("gear", at(p, 0.83, 1.29), at(p, 0.98, 1.27), 0.055, 6, false);
      block(m, "gearLight", xc + p - 0.1, xc + p + 0.1, 0.96, 1.06, ...side(s, 1.1, 1.36));
    }
  });
  m.scope("brake gear", () => {
    for (const e of [-1, 1]) {
      const d = xc + e * 0.77;
      const shoe: Ring = [[d, 0.34], [d + e * 0.07, 0.34], [d + e * 0.07, 0.86], [d, 0.86], [d - e * 0.05, 0.6]];
      sweepZ(m, "gearLight", shoe, side(s, 0.68, 0.79));
      // the cylinder lying at each bogie's outer corner
      m.rod("gearLight", at(e * 1.98, 0.62, 1.2), at(e * 2.2, 0.62, 1.2), 0.13, 8);
      block(m, "gear", xc + e * 2.04 - 0.05, xc + e * 2.04 + 0.05, 0.7, 0.92, ...side(s, 1.08, 1.24));
    }
  });
  m.scope("sand pipes", () => { for (const e of [-1, 1]) pipe(m, "pipeGrey", [at(e * 2.1, 0.92, 1.0), at(e * 2.2, 0.5, 0.94), at(e * 2.06, 0.13, 0.76)], 0.024, 4); });
  m.scope("traction bar", () => {
    // from the bracket behind the bogie down under its middle; the dampers stand on the plate over it
    plate("gearLight", [[-2.44, 0.37, 0.47], [-1.3, 0.2, 0.32], [-0.62, 0.2, 0.34], [-0.3, 0.4, 0.47]], 1.24, 1.33);
    plate("gear", [[-1.5, 0.39, 0.435], [1.5, 0.39, 0.435]], 1.22, 1.36);
    block(m, "gearLight", xc - 0.78, xc - 0.66, 0.3, 0.42, ...side(s, 1.2, 1.35));
  });
}

function bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    for (const e of [-1, 1]) wheelset(m, xc + e * HALF_BASE);
    m.scope("motors", () => {
      for (const e of [-1, 1]) {
        const q = ngon(8, 0.36, Math.PI / 8, xc + e * 0.86, 0.66);
        m.sweep("gear", "z", q, -0.58, q, 0.58);
      }
      block(m, "gear", xc - 0.5, xc + 0.5, 0.4, 1.09, -0.95, 0.95);
      for (const e of [-1, 1]) block(m, "gear", xc + e * 2.07 - 0.05, xc + e * 2.07 + 0.05, 0.88, 1.02, -0.95, 0.95);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, xc, s));
  });
}

/** What hangs from the sill on side s. */
function boxes(m: MeshBuilder, s: number): void {
  const top = SILL + 0.005;
  m.scope("transformer box", () => {
    const x0 = 7.66, x1 = 9.2, z1 = 1.45;
    block(m, "boxGrey", x0, x1, 0.42, 1.1, ...side(s, 0.55, z1));
    block(m, "gearLight", x0 - 0.03, x1 + 0.03, 0.4, 0.44, ...side(s, 0.5, z1 + 0.02));
    block(m, "gear", x0 + 0.03, x1 - 0.03, 1.09, top, ...side(s, 0.6, z1 - 0.06));
    for (const x of [8.17, 8.69]) block(m, "gear", x - 0.008, x + 0.008, 0.46, 1.08, ...side(s, z1 - 0.01, z1 + 0.006));
    for (const x of [7.78, 9.08]) for (const y of [0.49, 1.04]) block(m, "gear", x - 0.025, x + 0.025, y - 0.02, y + 0.02, ...side(s, z1 - 0.01, z1 + 0.025));
    for (const x of [7.95, 8.9]) block(m, "gearPale", x - 0.02, x + 0.02, 0.72, 0.82, ...side(s, z1 - 0.01, z1 + 0.03));
  });
  m.scope("front box", () => {
    block(m, "boxGrey", 9.34, 9.98, 0.45, 0.86, ...side(s, 0.6, 1.3));
    block(m, "gearLight", 9.32, 10.0, 0.85, 0.89, ...side(s, 0.58, 1.33));
    for (const x of [9.42, 9.9]) block(m, "gear", x - 0.025, x + 0.025, 0.88, top, ...side(s, 0.9, 1.2));
  });
  m.scope("rear box", () => {
    block(m, "boxGrey", 6.18, 6.8, 0.46, 0.86, ...side(s, 0.6, 1.3));
    block(m, "gearLight", 6.16, 6.82, 0.85, 0.89, ...side(s, 0.58, 1.33));
    for (const x of [6.27, 6.71]) block(m, "gear", x - 0.025, x + 0.025, 0.88, top, ...side(s, 0.9, 1.2));
  });
  m.scope("air pipe", () => m.rod("gearLight", [1.95, 1.11, s * 1.38], [7.6, 1.11, s * 1.38], 0.02, 5));
  m.scope("air vessels", () => {
    for (const x of [14.42, 1.62]) {
      const r = 0.17, z = s * 1.27;
      m.loft("boxGrey", ngon(8, r * 0.6, 0, x, z), 0.66, ngon(8, r, 0, x, z), 0.71, false);
      m.cap("boxGrey", ngon(8, r * 0.6, 0, x, z), 0.66, false);
      m.prism("boxGrey", ngon(8, r, 0, x, z), 0.71, 0.9);
      m.prism("gearPale", ngon(6, 0.035, 0, x, z), 0.89, 1.14, false);
    }
  });
  m.scope("ladder", () => {
    // leans in to the sill at its head, the lowest step a closed box
    const q = (x: number): void => m.slab("gearLight", [[x, 1.16, s * 1.12], [x, 1.16, s * 1.26], [x, 0.95, s * 1.44], [x, 0.9, s * 1.3]], [0.055, 0, 0]);
    const upright = (x: number): void => m.slab("gearLight", [[x, 0.95, s * 1.44], [x, 0.3, s * 1.44], [x, 0.3, s * 1.3], [x, 0.9, s * 1.3]], [0.055, 0, 0]);
    for (const x of [13.69, 14.15]) { q(x); upright(x); }
    for (const y of [0.42, 0.86]) block(m, "tread", 13.74, 14.155, y, y + 0.03, ...side(s, 1.28, 1.44));
    block(m, "gearLight", 13.68, 14.21, 0.17, 0.32, ...side(s, 1.28, 1.45));
  });
  m.scope("bracket", () => {
    // the grey gusset behind the pilot
    m.slab("boxGrey", [[14.84, 0.72, s * 1.2], [15.18, 0.72, s * 1.2], [15.34, 0.42, s * 1.2], [14.84, 0.42, s * 1.2]], [0, 0, s * 0.06]);
  });
}

/** One red tube of the pilot, from behind the left corner round the front to behind the right one. */
function tube(y: number, w: number): Vec3[] {
  const half: Vec3[] = [[15.95, y, 0], [15.92, y, w * 0.45], [15.82, y, w * 0.78], [15.68, y, w * 0.95], [15.5, y, w], [14.98, 0.72 - (0.72 - y) * 0.3, w * 0.55 + 0.56]];
  return [...half.slice(1).map((p): Vec3 => [p[0], p[1], -p[2]]).reverse(), ...half];
}
export const PILOT_TUBES: ReadonlyArray<readonly [number, number]> = [[0.61, 1.37], [0.475, 1.27], [0.345, 1.16]];

function pilot(m: MeshBuilder): void {
  m.scope("tubes", () => { for (const [y, w] of PILOT_TUBES) pipe(m, "pilotRed", tube(y, w), 0.036, 6); });
  m.scope("posts", () => {
    for (const z of [-0.75, -0.3, 0.3, 0.75]) m.rod("pilotRed", [15.88 - z * z * 0.12, 0.3, z], [15.84 - z * z * 0.12, 0.71, z], 0.03, 5, false);
  });
  m.scope("blade", () => {
    const line = (y: number, w: number, x: number): Vec3[] => {
      const half: Vec3[] = [[x, y, 0], [x - 0.03, y, w * 0.45], [x - 0.13, y, w * 0.78], [x - 0.42, y, w]];
      return [...half.slice(1).map((p): Vec3 => [p[0], p[1], -p[2]]).reverse(), ...half];
    };
    const top = line(0.305, 1.13, 15.96), low = line(0.11, 1.0, 15.88);
    strip(m, "pilotRed", low, top, [1, 0, 0]);
    const back = (p: Vec3): Vec3 => [p[0] - 0.07, p[1], p[2]];
    strip(m, "pilotRed", low.map(back), top.map(back), [-1, 0, 0]);
    strip(m, "pilotRed", top, top.map(back), [0, 1, 0]);
    strip(m, "pilotRed", low, low.map(back), [0, -1, 0]);
    for (const i of [0, top.length - 1]) fan(m, "pilotRed", [low[i]!, top[i]!, back(top[i]!), back(low[i]!)], [0, 0, i === 0 ? -1 : 1]);
  });
  // the shunter's step at each end
  m.scope("steps", () => { for (const s of [-1, 1]) block(m, "pilotRed", 15.5, 15.74, 0.262, 0.3, ...side(s, 0.95, 1.38)); });
}

const LABELS: readonly Glyph[] = [
  [[[0.1, 0.9], [0.9, 0.9]], [[0.05, 0.45], [0.95, 0.45]], [[0.5, 0.9], [0.5, 0]]],
  [[[0.05, 0.6], [0.4, 0.6]], [[0.22, 0.95], [0.22, 0.15]], [[0.55, 0.95], [0.5, 0.6], [0.95, 0.6], [0.9, 0.05], [0.7, 0.1]]],
  [[[0.1, 0.85], [0.9, 0.85]], [[0.3, 0.6], [0.7, 0.6], [0.7, 0.35], [0.3, 0.35], [0.3, 0.6]], [[0.3, 0.1], [0.75, 0.1]]],
];

function drawgear(m: MeshBuilder): void {
  const f = SKIRT_X, ahead: Vec3 = [1, 0, 0];
  const y = COUPLER_Y, h = FRONT;
  m.scope("coupler", () => {
    block(m, "rubber", f - 0.04, f + 0.02, y - 0.17, y + 0.17, -0.24, 0.24);
    block(m, "knuckle", f, h - 0.3, y - 0.09, y + 0.09, -0.1, 0.1);
    // the type 13 head: a cast block, its guard arm one side, the knuckle the other
    const ring = (w: number, t: number): Ring => [[-w, y - t + 0.05], [-w + 0.05, y - t], [w - 0.05, y - t], [w, y - t + 0.05], [w, y + t - 0.05], [w - 0.05, y + t], [-w + 0.05, y + t], [-w, y + t - 0.05]];
    m.sweep("knuckle", "x", ring(0.14, 0.12), h - 0.38, ring(0.2, 0.17), h - 0.25);
    m.sweep("knuckle", "x", ring(0.2, 0.17), h - 0.25, ring(0.2, 0.17), h - 0.14);
    block(m, "knuckle", h - 0.145, h - 0.02, y - 0.15, y + 0.15, 0.1, 0.19);
    block(m, "knuckle", h - 0.145, h, y - 0.13, y + 0.13, -0.19, -0.04);
    m.rod("knuckle", [h - 0.16, y + 0.1, 0.02], [h - 0.16, y + 0.25, 0.02], 0.035, 6);
  });
  m.scope("shelf", () => {
    block(m, "ssBlue", f - 0.05, f + 0.15, 1.02, 1.165, -0.425, 0.425);
    for (const z of [-0.4, 0.4]) block(m, "ssBlue", f - 0.05, f + 0.1, 0.78, 1.025, z - 0.02, z + 0.02);
  });
  const skirt: Place = (z, v, d) => [f - 0.06 * Math.abs(z) + d, v, z];
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right hoses" : "left hoses", () => {
      const at = (d: number, v: number, z: number): Vec3 => [f + d, v, s * z];
      // the brake pipe's cock and hose hanging to the blade's middle, its red tap
      boss(m, "gear", skirt, ahead, s * 0.52, 0.86, 0.06, -0.01, 0.1, 8);
      m.rod("gear", at(0.0, 0.86, 0.5), at(0.14, 0.83, 0.43), 0.045, 6);
      m.rod(s > 0 ? "cock" : "pilotRed", at(0.1, 0.9, 0.46), at(0.12, 0.99, 0.56), 0.016, 4);
      pipe(m, "hose", [at(0.13, 0.84, 0.43), at(0.22, 0.72, 0.4), at(0.26, 0.5, 0.3), at(0.23, 0.33, 0.14), at(0.2, 0.27, 0.05)], 0.028, 6);
      // the reservoir pipe's shorter cock further out
      boss(m, "gear", skirt, ahead, s * 0.72, 0.86, 0.045, -0.01, 0.13, 8);
      m.rod("housing", [f - 0.06 * 0.72 + 0.11, 0.86, s * 0.72], [f - 0.06 * 0.72 + 0.15, 0.82, s * 0.7], 0.03, 5);
      glyphs(m, "ssWhite", skirt, ahead, LABELS, s > 0 ? 0.77 : -0.5, 0.955, 0.06, 0.06, 0.07, 0.009, true, 0.006);
    });
  m.scope("socket", () => boss(m, "gear", skirt, ahead, 0.92, 0.99, 0.06, -0.02, 0.1, 8));
  m.scope("uncoupling rod", () => {
    const bx = f + 0.02;
    block(m, "ssBlue", bx - 0.12, bx - 0.02, 0.77, 0.95, 1.02, 1.1);
    pipe(m, "railBlue", [[bx + 0.05, 0.47, 1.2], [bx + 0.03, 0.69, 1.2], [bx + 0.05, 0.735, 1.12], [bx + 0.09, 0.735, 0.6], [bx + 0.16, 0.7, 0.24]], 0.014, 5);
  });
}

export function gear(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const [i, xc] of BOGIES.entries()) m.scope(i === 0 ? "front bogie" : "rear bogie", () => bogie(m, xc)); });
  m.scope("equipment", () => {
    m.scope("spine", () => block(m, "underframe", 6.2, 9.95, 0.5, SILL + 0.01, -0.62, 0.62));
    for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => boxes(m, s));
  });
  m.scope("pilot", () => pilot(m));
  m.scope("drawgear", () => drawgear(m));
  m.scope("inner drawbar", () => {
    block(m, "rubber", INNER - 0.02, INNER + 0.01, COUPLER_Y - 0.17, COUPLER_Y + 0.17, -0.26, 0.26);
    block(m, "knuckle", 0.004, INNER, COUPLER_Y - 0.11, COUPLER_Y + 0.11, -0.15, 0.15);
  });
}
