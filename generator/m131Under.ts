// What hangs below the floor of the CSD M 131.1 (dmuM131.ts), from the close-ups of M 131.1228's axles
// (photo-m-131-1228-praha-smichov-2018-09.jpg, -06.jpg, 450 px/m) and its side (-03.jpg). About each axle, 6.5 m
// apart (6.46 +-0.03 measured; the XML's 7.05 m contradicts every photograph) on 0.9 m wheels: two horn guides
// 0.25 m either side with a wide gusset under the frame, tied at the foot; an axle box 0.38 m wide with a round
// cover; a leaf spring over it whose ends hang on coil springs 0.88 m out; brake hangers; a rail guard outside.
// Each side, from its lone door to its other end: battery box, air reservoir, tank and cooling pipes, two steps.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { FOOT, box, halfAt, rod, turn } from "./m131Shape.ts";

export const AXLE = 3.25, WHEEL_R = 0.45;
const SOLE = 0.6;

/** A side-view polygon of the +Z side's layout, z0..z1, turned for s. */
function sheet(m: MeshBuilder, mat: string, s: number, poly: ReadonlyArray<readonly [number, number]>, z0: number, z1: number): void {
  const ring: Ring = poly.map((q): [number, number] => [s * q[0], q[1]]);
  const [a, b] = s > 0 ? [z0, z1] : [-z1, -z0];
  m.sweep(mat, "z", ring, a, ring, b);
}

/** A cylinder along the car. */
function drum(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y: number, z: number, r: number, n = 14): void {
  const ring = ngon(n, r, Math.PI / n, s * z, y);
  const [a, b] = s > 0 ? [x0, x1] : [-x1, -x0];
  m.sweep(mat, "x", ring, a, ring, b);
}

function axle(c: Coach, xa: number): void {
  const m = c.m;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  m.scope("wheelset", () => c.wheelset(xa, WHEEL_R));
  for (const s of [1, -1]) {
    // the layout's own x of this axle, and which way the car's end lies from it
    const x = s * xa;
    const out = Math.sign(x);
    m.scope(s > 0 ? "right suspension" : "left suspension", () => {
      m.scope("axle guard", () => {
        for (const k of [-1, 1]) {
          sheet(m, "frameIron", s, [[x + k * 0.215, 0.2], [x + k * 0.285, 0.2], [x + k * 0.285, 0.7], [x + k * 0.215, 0.7]], 1.02, 1.09);
          sheet(m, "frameIron", s, [[x + k * 0.28, 0.34], [x + k * 0.56, 0.62], [x + k * 0.56, 0.7], [x + k * 0.28, 0.7]], 1.035, 1.075);
          // the gusset's stiffening rib
          box(m, "frameIron", s, x + k * 0.25 - 0.012, x + k * 0.25 + 0.012, 0.42, 0.7, 1.085, 1.14);
        }
        rod(m, "frameIron", s, [x - 0.25, 0.217, 1.055], [x + 0.25, 0.217, 1.055], 0.018, 8);
      });
      m.scope("axle box", () => {
        box(m, "axleIron", s, x - 0.165, x + 0.165, ay - 0.115, ay + 0.125, 0.83, 1.11);
        const [cx, , cz] = turn(s, x, 0, 1.11);
        const cover = ngon(12, 0.088, 0, cx, ay);
        m.sweep("axleIron", "z", cover, s > 0 ? cz - 0.01 : cz - 0.04, cover, s > 0 ? cz + 0.04 : cz + 0.01);
        box(m, "axleIron", s, x - 0.13, x + 0.13, ay - 0.075, ay + 0.03, 1.1, 1.125);
        box(m, "frameIron", s, x - 0.055, x + 0.055, ay + 0.12, 0.67, 0.92, 1.05);
      });
      m.scope("spring", () => {
        box(m, "springIron", s, x - 0.9, x + 0.9, 0.655, 0.685, 0.94, 1.02);
        box(m, "springIron", s, x - 0.62, x + 0.62, 0.625, 0.66, 0.941, 1.019);
        box(m, "springIron", s, x - 0.36, x + 0.36, 0.595, 0.63, 0.942, 1.018);
        // a coil under each end, its foot leaning away from the axle, between two cups
        for (const k of [-1, 1]) {
          const at = (f: number): [number, number, number] => [x + k * (0.81 + 0.085 * f), 0.59 - 0.24 * f, 0.98];
          rod(m, "frameIron", s, at(-0.05), at(0.04), 0.11, 8);
          rod(m, "frameIron", s, at(0.04), at(1.02), 0.05, 6);
          for (let i = 0; i < 3; i++) rod(m, "springIron", s, at(0.13 + i * 0.28), at(0.31 + i * 0.28), 0.097, 8);
          rod(m, "frameIron", s, at(0.95), at(1.06), 0.08, 8);
        }
      });
      m.scope("brake", () => {
        for (const k of [-1, 1]) {
          sheet(m, "brakeIron", s, [[x + k * 0.462, 0.3], [x + k * 0.53, 0.28], [x + k * 0.55, 0.6], [x + k * 0.462, 0.58]], 0.675, 0.79);
          sheet(m, "frameIron", s, [[x + k * 0.5, 0.24], [x + k * 0.6, 0.24], [x + k * 0.62, 0.7], [x + k * 0.52, 0.7]], 0.84, 0.88);
          rod(m, "frameIron", s, [x + k * 0.55, 0.28, 0.7], [x + k * 0.55, 0.28, 0.92], 0.028, 6);
        }
      });
      m.scope("rail guard", () => {
        sheet(m, "frameIron", s, [[x + out * 0.72, 0.13], [x + out * 0.81, 0.13], [x + out * 1.04, 0.62], [x + out * 0.95, 0.62]], 0.7, 0.78);
        box(m, "frameIron", s, x + out * 1.0 - 0.05, x + out * 1.0 + 0.05, 0.6, 0.72, 0.68, 0.8);
      });
    });
  }
}

/** The steps of one side: a sill board under each door and a grating hung below it. */
function steps(m: MeshBuilder, s: number): void {
  ([[-5.27, -4.51, -5.32, -4.38], [3.945, 4.67, 3.92, 4.86]] as Array<[number, number, number, number]>).forEach(([d0, d1, x0, x1], i) =>
    m.scope(`step ${i + 1}`, () => {
      const h0 = Math.min(halfAt(d0), halfAt(d1));
      box(m, "frameIron", s, d0, d1, 0.665, 0.77, 0.9, h0 + 0.012);
      const [z0, z1] = [1.12, 1.5];
      box(m, "stepEdge", s, x0, x1, 0.535, 0.572, z0, z1);
      // the grating's bars on its top
      for (let k = 0; k < 4; k++) { const z = z0 + 0.045 + k * 0.085; box(m, "stepBar", s, x0 + 0.02, x1 - 0.02, 0.571, 0.579, z, z + 0.03); }
      for (const x of [x0 + 0.12, x1 - 0.16]) {
        box(m, "frameIron", s, x, x + 0.04, 0.5, 0.536, 0.85, 1.46);
        box(m, "frameIron", s, x, x + 0.04, 0.5, 0.71, 0.85, 0.89);
      }
    }));
}

export function m131Under(c: Coach, motor: boolean): void {
  const m = c.m;
  m.scope("running gear", () => [AXLE, -AXLE].forEach((x, i) => m.scope(`axle ${i + 1}`, () => axle(c, x))));
  m.scope("underframe", () => {
    m.scope("frame", () => {
      box(m, "underframe", 1, -5.25, 5.25, 0.7, FOOT - 0.004, -1.06, 1.06);
      for (const z of [-0.55, 0.55]) box(m, "underframe", 1, -5.2, 5.2, SOLE - 0.05, 0.705, z - 0.05, z + 0.05);
      for (const x of [-5.05, -1.95, -0.6, 0.6, 1.95, 5.05]) box(m, "underframe", 1, x - 0.05, x + 0.05, SOLE, 0.705, -1.05, 1.05);
    });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        box(m, "frameIron", s, -5.1, 5.1, 0.69, FOOT - 0.006, 1.055, 1.1);
        steps(m, s);
        m.scope("battery box", () => {
          box(m, "boxGrey", s, -2.2, -0.98, 0.21, 0.69, 0.72, 1.17);
          for (const y of [0.215, 0.335, 0.455, 0.6]) box(m, "boxEdge", s, -2.215, -0.965, y, y + 0.03, 1.16, 1.205);
          for (const x of [-2.05, -1.6, -1.15]) box(m, "boxEdge", s, x, x + 0.03, 0.48, 0.61, 1.165, 1.2);
          for (const x of [-2.3, -0.96]) box(m, "frameIron", s, x, x + 0.08, 0.3, 0.71, 0.75, 1.1);
        });
        m.scope("air reservoir", () => {
          drum(m, "tankGrey", s, -0.27, 0.6, 0.35, 1.02, 0.11);
          for (const x of [-0.12, 0.42]) box(m, "frameIron", s, x, x + 0.04, 0.33, 0.71, 0.89, 1.145);
        });
        box(m, "boxEdge", s, -0.2, -0.04, 0.53, 0.72, 1.0, 1.18);
        if (!motor) return;
        m.scope("tank", () => {
          drum(m, "tank", s, 0.95, 1.92, 0.49, 0.98, 0.14, 16);
          for (const x of [1.1, 1.72]) drum(m, "frameIron", s, x, x + 0.04, 0.49, 0.98, 0.147, 16);
        });
        m.scope("cooling pipes", () => {
          // the pair of pipes along the sill, dropping behind the step
          for (const [dy, dz] of [[0, 0], [-0.075, 0.004]] as Array<[number, number]>) {
            rod(m, "pipe", s, [0.72, 0.6 + dy, 1.12 + dz], [1.12, 0.735 + dy, 1.14 + dz], 0.023, 6);
            rod(m, "pipe", s, [1.11, 0.735 + dy, 1.14 + dz], [3.42, 0.735 + dy, 1.165 + dz], 0.023, 6);
            rod(m, "pipe", s, [3.41, 0.735 + dy, 1.165 + dz], [3.96, 0.625 + dy, 1.13 + dz], 0.023, 6);
          }
        });
      });
    if (motor) {
      m.scope("engine", () => {
        box(m, "engine", 1, -0.95, 0.85, 0.32, 0.71, -0.58, 0.58);
        box(m, "engine", 1, -0.75, 0.6, 0.24, 0.33, -0.32, 0.32);
      });
      m.scope("gearbox", () => {
        box(m, "engine", 1, 0.84, 1.75, 0.34, 0.68, -0.33, 0.33);
        rod(m, "frameIron", 1, [1.74, 0.47, 0], [AXLE - 0.2, 0.45, 0], 0.045, 8);
        box(m, "engine", 1, AXLE - 0.22, AXLE + 0.22, 0.2, 0.68, -0.24, 0.24);
      });
    }
  });
}
