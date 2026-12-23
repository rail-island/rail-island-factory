// The Bmo's running gear and ends (bmoCoach.ts): the Goerlitz VI K bogie, the gangway between its
// rubber tubes, the square buffers and what hangs under the body.
//
// The bogie is measured on photo-bmto-bogie-goerlitz-vi-1997.jpg from its 2.5 m wheelbase (310 px/m at the
// near axle, 270 at the middle): the pressed side beam 0.66..0.96 at the middle, tapering to tips 0.8 m
// beyond the axles; a coil spring each side of every axle box, 0.33 m out; the swing plank with two
// springs, its hangers 0.62 m out, the upright dampers over the box and before the plank.
// The end is read from photo-bmto-end-three-quarter-branik-2014.jpg.

import { ngon, type Vec3 } from "./meshCore.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import type { Coach, Pt } from "./csdCoachParts.ts";

/** The wheels' radius. */
export const BMO_WHEEL = 0.46;

/** A coil spring of `n` turns on its core, between two seats. */
function coil(m: MeshBuilder, x: number, z: number, r: number, y0: number, y1: number, n: number): void {
  const p = (y1 - y0) / n;
  m.prism("bogieDark", ngon(5, r * 0.62, 0, x, z), y0, y1, false);
  for (let k = 0; k < n; k++) {
    m.prism("spring", ngon(6, r, 0, x, z), y0 + (k + 0.14) * p, y0 + (k + 0.74) * p);
    m.cap("spring", ngon(6, r, 0, x, z), y0 + (k + 0.14) * p, false);
  }
}

/** An upright cylinder closed at both ends: a damper, a can, a post. */
function can(m: MeshBuilder, mat: string, n: number, r: number, x: number, z: number, y0: number, y1: number): void {
  m.prism(mat, ngon(n, r, 0, x, z), y0, y1);
  m.cap(mat, ngon(n, r, 0, x, z), y0, false);
}

/** The Goerlitz VI K bogie centred at source x `xc`. */
export function bmoBogie(c: Coach, xc: number): void {
  const m = c.m;
  const x = c.X(xc);
  const ay = BMO_WHEEL * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const d of [-1.25, 1.25]) m.scope("wheelset", () => c.wheelset(x + d, BMO_WHEEL));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const [z0, z1] = side(s, 0.96, 1.1);
        for (const e of [-1, 1]) {
          const ax = x + e * 1.25;
          // half the side beam: deep at the middle, thinner over the axle, a drooping tip
          const mid: Pt[] = [[x, 0.66], [x + e * 0.95, 0.67], [x + e * 0.95, 0.9], [x + e * 0.5, 0.935], [x, 0.935]];
          m.sweep("bogie", "z", mid, z0, mid, z1);
          const tip: Pt[] = [[x + e * 0.95, 0.67], [x + e * 2.05, 0.65], [x + e * 2.05, 0.76], [x + e * 0.95, 0.9]];
          m.sweep("bogie", "z", tip, z0, tip, z1);
          // the beam's flanges, proud of its web
          const lip: Pt[] = [[0, 0.935], [0.5, 0.935], [2.05, 0.76]];
          for (let k = 0; k + 1 < lip.length; k++) {
            const [p, q] = [lip[k]!, lip[k + 1]!];
            const piece: Pt[] = [[x + e * p[0], p[1]], [x + e * q[0], q[1]], [x + e * q[0], q[1] + 0.03], [x + e * p[0], p[1] + 0.03]];
            m.sweep("bogie", "z", piece, side(s, 0.94, 1.15)[0], piece, side(s, 0.94, 1.15)[1]);
          }
          for (const d of [-0.33, 0.33]) coil(m, ax + d, s * 1.03, 0.13, 0.46, 0.68, 3);
          // the axle box with its spring wings and round cover
          const box: Pt[] = [[ax - 0.15, 0.27], [ax + 0.15, 0.27], [ax + 0.19, 0.38], [ax + 0.19, 0.5], [ax + 0.1, 0.62], [ax - 0.1, 0.62], [ax - 0.19, 0.5], [ax - 0.19, 0.38]];
          m.sweep("bogie", "z", box, side(s, 0.9, 1.15)[0], box, side(s, 0.9, 1.15)[1]);
          for (const d of [-1, 1]) block(m, "bogie", Math.min(ax + d * 0.18, ax + d * 0.47), Math.max(ax + d * 0.18, ax + d * 0.47), 0.42, 0.47, ...side(s, 0.92, 1.14));
          const cover = ngon(10, 0.12, 0, ax, ay);
          m.sweep("bogieDark", "z", cover, s * 1.15, cover, s * 1.2);
          // the damper over the box, the stop beside it on the beam
          can(m, "bogieDark", 8, 0.06, ax, s * 1.13, 0.6, 0.82);
          const stop = ngon(8, 0.06, 0, ax - e * 0.34, 0.8);
          m.sweep("bogieDark", "z", stop, s * 1.1, stop, s * 1.17);
          // the guide link under the beam's tip
          block(m, "bogie", x + e * 1.9 - 0.03, x + e * 1.9 + 0.03, 0.36, 0.7, ...side(s, 0.98, 1.08));
          block(m, "bogieDark", Math.min(x + e * 1.7, x + e * 2.0), Math.max(x + e * 1.7, x + e * 2.0), 0.4, 0.45, ...side(s, 0.95, 1.12));
          // the swing hanger, the guard outside it, and the brake block before the wheel
          block(m, "bogie", x + e * 0.6 - 0.05, x + e * 0.6 + 0.05, 0.2, 0.7, ...side(s, 0.99, 1.1));
          block(m, "bogieDark", x + e * 0.46 - 0.025, x + e * 0.46 + 0.025, 0.26, 0.69, ...side(s, 1.0, 1.08));
          block(m, "bogieDark", x + e * 0.74 - 0.045, x + e * 0.74 + 0.045, 0.28, 0.62, ...side(s, 0.68, 0.82));
          // the secondary spring
          coil(m, x + e * 0.24, s * 1.01, 0.17, 0.3, 0.52, 2);
        }
        const plank: Pt[] = [[x - 0.72, 0.2], [x - 0.42, 0.16], [x + 0.42, 0.16], [x + 0.72, 0.2], [x + 0.72, 0.28], [x + 0.5, 0.31], [x - 0.5, 0.31], [x - 0.72, 0.28]];
        m.sweep("bogie", "z", plank, side(s, 0.88, 1.09)[0], plank, side(s, 0.88, 1.09)[1]);
        // the bolster's end over the springs, the damper before it
        block(m, "bogie", x - 0.44, x + 0.44, 0.53, 0.66, ...side(s, 0.84, 1.13));
        can(m, "bogieDark", 8, 0.055, x + 0.02, s * 1.19, 0.5, 0.8);
        can(m, "bogie", 6, 0.04, x + 0.02, s * 1.19, 0.24, 0.5);
        block(m, "bogie", x - 0.05, x + 0.09, 0.8, 0.86, ...side(s, 1.1, 1.25));
      }
      block(m, "bogieDark", x - 0.32, x + 0.32, 0.42, 0.9, -0.95, 0.95);
      for (const d of [-0.74, 0.74]) block(m, "bogieDark", x + d - 0.04, x + d + 0.04, 0.38, 0.48, -0.67, 0.67);
      for (const d of [-1.98, 1.98]) block(m, "bogieDark", x + d - 0.05, x + d + 0.05, 0.66, 0.74, -0.955, 0.955);
    });
  });
}

/** The gangway on end e: two upright rubber tubes, the roller over them, the plate it hangs on and the recessed door's sill. */
export function bmoGangway(c: Coach, e: number, wall: number, face: number): void {
  const m = c.m;
  const w = c.X(wall);
  const f = c.X(face);
  const [a, b] = [Math.min(w, f), Math.max(w, f)];
  for (const s of [-1, 1]) {
    // a tube flattened by its neighbour, half in the wall
    const cx = f - e * 0.13;
    can(m, "rubber", 12, 0.13, cx, s * 0.7, 1.16, 3.02);
    block(m, "rubber", a + 0.002, b - 0.05, 1.18, 3.0, ...side(s, 0.56, 0.68));
  }
  const roll: Pt[] = ngon(12, 0.13, 0, f - e * 0.135, 3.13);
  m.sweep("rubber", "z", roll, -0.93, roll, 0.93);
  // the plate over the roller and the tread plate at the foot
  block(m, "gangwayPlate", Math.min(w - e * 0.02, f - e * 0.04), Math.max(w - e * 0.02, f - e * 0.04), 3.27, 3.3, -0.97, 0.97);
  block(m, "gangwayPlate", Math.min(w - e * 0.02, f - e * 0.03), Math.max(w - e * 0.02, f - e * 0.03), 1.1, 1.15, -0.6, 0.6);
}

/** The square buffers of end e, their outer lower corners cut, on round stocks. */
export function bmoBuffers(c: Coach, e: number, head: number, beam: number): void {
  const m = c.m;
  for (const [i, s] of [-1, 1].entries())
    m.scope(`buffer ${i + 1}`, () => {
      const z = s * 0.875;
      const plate: Pt[] = [[z - 0.31, 1.22], [z + 0.31, 1.22], [z + 0.31, 0.95], [z + 0.24, 0.83], [z - 0.24, 0.83], [z - 0.31, 0.95]];
      const x = c.X(head);
      const inner = plate.map(([u, v]): Pt => [z + (u - z) * 0.97, 1.02 + (v - 1.02) * 0.97]);
      m.sweep("bufferPlate", "x", inner, x, plate, x - e * 0.05);
      const rod = ngon(10, 0.09, 0, z, 1.03);
      m.sweep("steel", "x", rod, x - e * 0.05, rod, x - e * 0.2);
      const stock = ngon(10, 0.14, 0, z, 1.03);
      m.sweep("underframe", "x", stock, x - e * 0.2, stock, c.X(beam) - e * 0.4);
    });
}

/** The screw coupling on its hook, the hoses and the heating cable's plug between the buffers of end e. */
export function bmoCoupling(c: Coach, e: number, head: number, beam: number): void {
  const m = c.m;
  const x = c.X(head);
  const at = (d: number) => x - e * d;
  const bar = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, z0, z1);
  bar("underframe", 0.1, beam > head ? beam - head + 0.3 : head - beam + 0.3, 0.92, 1.1, -0.07, 0.07);
  bar("steel", 0.06, 0.13, 0.86, 1.05, -0.035, 0.035);
  // the shackle and screw hanging from the hook
  for (const z of [-0.075, 0.055]) bar("steel", 0.09, 0.12, 0.5, 0.95, z, z + 0.02);
  bar("steel", 0.08, 0.13, 0.46, 0.52, -0.1, 0.1);
  for (const z of [-0.5, -0.32, 0.34, 0.52]) {
    m.rod("hose", [at(0.2), 0.98, z], [at(0.1), 0.72, z], 0.025, 6);
    m.rod("hose", [at(0.1), 0.72, z], [at(0.16), 0.5, z * 0.94], 0.025, 6);
  }
}

/** What hangs under the end sections: the step on its post, the towing ring and the brake cylinder's tank. */
export function bmoEndUnder(c: Coach, e: number): void {
  const m = c.m;
  const X = (d: number) => c.X(e > 0 ? 26.8 - d : d);
  const span = (d0: number, d1: number): [number, number] => [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => { const [a, b] = span(d0, d1); block(m, mat, a, b, y0, y1, z0, z1); };
  // the headstock behind the buffers and the frame over the bogie
  m.scope("frame", () => {
    box("underframe", 0.24, 0.56, 0.86, 1.19, -1.42, 1.42);
    box("underframe", 0.56, 1.25, 0.9, 1.05, -1.2, 1.2);
  });
  for (const s of [-1, 1])
    m.scope("steps", () => {
      box("underframe", 0.6, 0.68, 0.5, 0.98, ...side(s, 1.32, 1.4));
      box("treadEdge", 0.56, 1.06, 0.47, 0.5, ...side(s, 1.12, 1.44));
      const ring = X(1.26);
      m.rod("steel", [ring, 1.06, s * 1.36], [ring - 0.07, 0.94, s * 1.36], 0.018, 5);
      m.rod("steel", [ring, 1.06, s * 1.36], [ring + 0.07, 0.94, s * 1.36], 0.018, 5);
      m.rod("steel", [ring - 0.07, 0.94, s * 1.36], [ring + 0.07, 0.94, s * 1.36], 0.018, 5);
    });
  m.scope("tank", () => {
    const [a, b] = span(0.72, 1.22);
    const ring: Pt[] = ngon(12, 0.17, 0, 0.62, 0.62);
    m.sweep("bogieDark", "x", ring, a, ring, b);
  });
}

/** The panel's outline on the end wall: the cover over the gangway, its shoulders cut by the arch. */
export function bmoEndCover(c: Coach, e: number, wall: number, mat: string, half: (y: number) => number): void {
  const m = c.m;
  const x = c.X(wall) + e * 0.012;
  const rows = [3.38, 4.15, 4.28, 4.36];
  const w = (y: number) => Math.min(0.66, half(y) - 0.12);
  const outline: Vec3[] = [...rows.map((y): Vec3 => [x, y, w(y)]), ...[...rows].reverse().map((y): Vec3 => [x, y, -w(y)])];
  m.scope("gap", () => m.slab("seam", outline.map(([, y, z]): Vec3 => [c.X(wall) + e * 0.006, y + (y > 4 ? 0.015 : -0.015), z * 1.02]), [-e * 0.02, 0, 0]));
  m.scope("cover", () => m.slab(mat, outline, [-e * 0.02, 0, 0]));
  m.scope("latches", () => { for (const z of [-0.3, 0.3]) block(m, "steel", Math.min(x, x + e * 0.02), Math.max(x, x + e * 0.02), 4.3, 4.4, z - 0.02, z + 0.02); });
}
