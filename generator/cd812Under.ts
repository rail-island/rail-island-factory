// What hangs under the floor of the CD 812 "Esmeralda" and its driving trailer 912 (dmu812.ts), after the
// photographs of 812 613-8 from both sides (assets/cd-812/SOURCES.md): the underframe stands open between the short
// skirts at the doors and the bulged covers over the engine, with the coil springs, the dampers, the sand boxes on
// their funnels, the air tank and the louvred battery box in view. Model metres, x along the car.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./csdCoachParts.ts";
import { block } from "./vehicleParts.ts";
import type { Car } from "./dmuKit.ts";

export const WHEEL_R = 0.42;
/** The axles, either side of the car's middle: the wheelbase written on the side, 8.00 m. */
export const AXLE_HALF = 4.0;
/** The floor line between the skirts. */
export const SOLE = 0.94;

const sideZ = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);

/** One axle at model x `x`; `out` points to the car's nearer end. */
export function axle812(car: Car, x: number, out: number): void {
  const m = car.m;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  m.scope("wheelset", () => car.c.wheelset(x, WHEEL_R));
  m.scope("suspension", () => {
    for (const s of [-1, 1]) {
      // the axle box with its round cover, the arms carrying the springs
      const box = ngon(8, 0.16, Math.PI / 8, x, ay), lid = ngon(10, 0.1, 0, x, ay);
      const [b0, b1] = sideZ(s, 0.84, 1.14), [l0, l1] = sideZ(s, 1.14, 1.19);
      m.sweep("bogie", "z", box, b0, box, b1);
      m.sweep("grimeLight", "z", lid, l0, lid, l1);
      block(m, "bogie", x - 0.42, x + 0.42, ay - 0.15, ay - 0.07, ...sideZ(s, 0.88, 1.12));
      for (const d of [-0.3, 0.3]) {
        // the coil as light and dark turns between the arm and the frame
        const y0 = ay - 0.07, y1 = 0.8;
        for (let i = 0; i < 7; i++) m.prism(i % 2 === 0 ? "coil" : "underframe", ngon(6, i % 2 === 0 ? 0.095 : 0.075, 0, x + d, s * 1.02), y0 + ((y1 - y0) * i) / 7, y0 + ((y1 - y0) * (i + 1)) / 7, false);
      }
      block(m, "underframe", x - 0.6, x + 0.6, 0.8, SOLE - 0.008, ...sideZ(s, 0.86, 1.14));
      for (const d of [-0.53, 0.53]) block(m, "underframe", x + d - 0.045, x + d + 0.045, 0.34, 0.82, ...sideZ(s, 0.94, 1.06));
      // the tubular damper toward the car's middle, standing at a slant
      m.rod("grimeLight", [x - out * 0.5, 0.36, s * 1.16], [x - out * 0.62, 0.62, s * 1.16], 0.035, 6);
      m.rod("damper", [x - out * 0.6, 0.58, s * 1.16], [x - out * 0.7, 0.9, s * 1.16], 0.055, 8);
      m.rod("grimeLight", [x - out * 0.54, 0.37, s * 1.16], [x, ay - 0.1, s * 1.14], 0.03, 5);
      // the brake shoe and its hanger
      block(m, "coupler", x - out * 0.46 - 0.025, x - out * 0.46 + 0.025, 0.28, 0.56, ...sideZ(s, 0.68, 0.79));
      m.rod("coupler", [x - out * 0.47, 0.5, s * 0.735], [x - out * 0.5, 0.92, s * 0.735], 0.02, 5);
    }
  });
}

/** The bulged covers over the engine on side s: out to 1.525 m under the floor line, curving in to their foot at 0.45 m. */
function covers(m: MeshBuilder, s: number): void {
  const OUT: Pt[] = [[1.492, SOLE + 0.002], [1.518, 0.9], [1.527, 0.81], [1.51, 0.69], [1.455, 0.575], [1.37, 0.49], [1.26, 0.45]];
  // cut square with a slight lean at the -X end, rolled in round the corner at the +X one
  const st: Array<readonly [number, number, number]> = [[-2.5, -2.38, 1], [2.02, 1.98, 1], [2.2, 2.17, 0.96], [2.33, 2.3, 0.82], [2.4, 2.38, 0.6]];
  const at = (i: number, j: number): Vec3 => {
    const [top, foot, t] = st[i]!, [z, y] = OUT[j]!;
    const k = (SOLE - y) / (SOLE - 0.45);
    return [top + (foot - top) * k, y, s * (1.1 + (z - 1.1) * t)];
  };
  for (let i = 0; i + 1 < st.length; i++)
    for (let j = 0; j + 1 < OUT.length; j++) {
      const a = OUT[j]!, b = OUT[j + 1]!;
      const [A, B, C, D] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      m.facets("skirtGrey", [A, B, C, A, C, D], [i > 0 ? 0.35 : 0, b[0] - a[0], s * (a[1] - b[1])]);
    }
  // the floor, and the plates closing the ends
  const last = OUT.length - 1;
  for (let i = 0; i + 1 < st.length; i++) {
    const a = at(i, last), b = at(i + 1, last);
    m.facets("underframe", [a, [a[0], a[1], 0], [b[0], b[1], 0], a, [b[0], b[1], 0], b], [0, -1, 0]);
  }
  for (const [i, mat, e] of [[0, "underframe", -1], [st.length - 1, "skirtGrey", 1]] as Array<[number, string, number]>) {
    const face: Vec3[] = OUT.map((_q, j) => at(i, j));
    const a = face[0]!, b = face[last]!;
    face.push([b[0], b[1], s * 0.9], [a[0], a[1], s * 0.9]);
    const tris: Vec3[] = [];
    for (let j = 1; j + 1 < face.length; j++) tris.push(face[face.length - 1]!, face[j - 1]!, face[j]!);
    m.facets(mat, tris, [e, 0, 0]);
  }
  /** A strip on the bulge between two stations along x, from row j0 to row j1. */
  const laid = (mat: string, x0: number, x1: number, rows: readonly Pt[], k: number) => {
    for (let j = 0; j + 1 < rows.length; j++) {
      const a = rows[j]!, b = rows[j + 1]!;
      const ny = b[0] - a[0], nz = a[1] - b[1], l = Math.hypot(ny, nz);
      const p = (q: Pt, x: number): Vec3 => [x, q[1] + (ny / l) * k, s * (q[0] + (nz / l) * k)];
      m.facets(mat, [p(a, x0), p(b, x0), p(b, x1), p(a, x0), p(b, x1), p(a, x1)], [0, ny, s * nz]);
    }
  };
  for (const x of [-1.36, -0.12, 1.33]) laid("coverJoint", x - 0.008, x + 0.008, OUT.slice(1), 0.004);
  // the cooler's grille in one cover of the left side (812 613 in 2005 and 2008), the covers' strap on the other
  if (s < 0) {
    const g: Pt[] = [[1.5222, 0.858], [1.527, 0.81], [1.51, 0.69], [1.4836, 0.635]];
    laid("louvre", -1.23, -0.42, g, 0.006);
    for (let i = 0; i < 6; i++) laid("coverJoint", -1.19 + i * 0.13, -1.155 + i * 0.13, g, 0.011);
    m.rod("black", [0.28, 0.84, -1.532], [0.28, 0.66, -1.516], 0.012, 5);
  } else m.rod("black", [1.02, 0.78, 1.532], [1.06, 0.6, 1.49], 0.012, 5);
}

/** The belly closing the body from below along its lower edge `bottom` (x ascending, height). */
export function belly(m: MeshBuilder, bottom: readonly Pt[]): void {
  m.scope("belly", () => {
    for (let i = 0; i + 1 < bottom.length; i++) {
      const a = bottom[i]!, b = bottom[i + 1]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
      const q = (t: Pt, z: number): Vec3 => [t[0] + nx * 0.005, t[1] + ny * 0.005, z];
      m.facets("underframe", [q(a, -1.49), q(a, 1.49), q(b, 1.49), q(a, -1.49), q(b, 1.49), q(b, -1.49)], [nx, ny, 0]);
    }
  });
}

/** The lifting hook in the sole at x on both sides. */
function hooks(m: MeshBuilder, xs: readonly number[]): void {
  m.scope("lifting hooks", () => {
    for (const s of [-1, 1])
      for (const x of xs) {
        const z = s * 1.44;
        m.rod("white", [x, 0.94, z], [x, 0.845, z], 0.022, 4);
        m.slab("white", [[x - 0.085, 0.885, z + 0.014], [x, 0.825, z + 0.014], [x + 0.085, 0.885, z + 0.014], [x, 0.855, z + 0.014]], [0, 0, -0.028]);
      }
  });
}

/** The motor car's equipment between its skirts. */
export function under812(m: MeshBuilder): void {
  for (const s of [-1, 1]) m.scope(s > 0 ? "right covers" : "left covers", () => covers(m, s));
  m.scope("engine", () => block(m, "engine", -2.3, 2.3, 0.43, SOLE - 0.008, -1.0, 1.0));
  m.scope("sills", () => { for (const s of [-1, 1]) block(m, "underframe", -4.25, 4.25, 0.83, SOLE - 0.006, ...sideZ(s, 1.16, 1.3)); });
  m.scope("sand boxes", () => {
    for (const s of [-1, 1]) {
      const z = (k: number): [number, number] => sideZ(s, 1.02, 1.02 + 0.36 * k);
      block(m, "sandBox", 2.95, 3.58, 0.62, SOLE - 0.011, ...z(1));
      block(m, "grimeLight", 3.02, 3.5, 0.84, 0.9, ...sideZ(s, 1.38, 1.395));
      for (const x of [3.1, 3.42]) {
        const [a, b] = z(1), [c, d] = z(0.45);
        // a funnel under each half, its pipe to the rail
        const top: Vec3[] = [[x - 0.15, 0.62, a], [x + 0.15, 0.62, a], [x + 0.15, 0.62, b], [x - 0.15, 0.62, b]];
        const low: Vec3[] = [[x - 0.05, 0.42, c], [x + 0.05, 0.42, c], [x + 0.05, 0.42, d], [x - 0.05, 0.42, d]];
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4, p = top[i]!, q = top[j]!, r = low[j]!, t = low[i]!;
          m.facets("sandBox", [p, q, r, p, r, t], [(p[0] + q[0]) / 2 - x, -0.1, (p[2] + q[2]) / 2 - (a + b) / 2]);
        }
        m.rod("grimeLight", [x, 0.43, s * 1.12], [x + 0.03, 0.33, s * 1.16], 0.035, 6);
      }
      m.rod("rubber", [3.45, 0.34, s * 1.16], [3.75, 0.2, s * 1.1], 0.024, 5);
      m.rod("rubber", [3.75, 0.2, s * 1.1], [4.7, 0.22, s * 1.1], 0.024, 5);
      m.rod("rubber", [4.7, 0.22, s * 1.1], [4.9, 0.4, s * 1.0], 0.024, 5);
    }
  });
  m.scope("air tanks", () => {
    for (const s of [-1, 1]) {
      const can = ngon(12, 0.135, 0, 3.82, s * 1.25);
      m.prism("damper", can, 0.44, 0.84);
      m.prism("grimeLight", ngon(8, 0.05, 0, 3.82, s * 1.25), 0.37, 0.44);
    }
  });
  m.scope("battery boxes", () => {
    for (const s of [-1, 1]) {
      block(m, "engine", -3.2, -2.56, 0.42, SOLE - 0.008, ...sideZ(s, 1.0, 1.36));
      for (let i = 0; i < 4; i++) block(m, "louvre", -3.14, -2.62, 0.5 + i * 0.1, 0.545 + i * 0.1, ...sideZ(s, 1.36, 1.376));
      block(m, "grimeLight", -3.2, -2.5, 0.395, 0.42, ...sideZ(s, 1.3, 1.38));
    }
  });
  hooks(m, [-3.68, 3.68]);
}

/** The driving trailer's: boxes over the wheels' openings, the low floor between them. */
export function under912(m: MeshBuilder, low: number): void {
  m.scope("floor", () => block(m, "tank", -2.9, 2.85, 0.4, low - 0.006, -1.2, 1.2));
  m.scope("sills", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[-4.9, -3.35], [3.2, 4.7]] as Pt[]) block(m, "underframe", a, b, 0.83, SOLE - 0.006, ...sideZ(s, 1.16, 1.3));
  });
  m.scope("brake gear", () => {
    for (const x of [-3.3, 3.25]) m.rod("grimeLight", [x, 0.62, -0.5], [x, 0.62, 0.5], 0.15, 10);
    for (const s of [-1, 1]) {
      const pipe: Vec3[] = [[4.35, 0.62, s * 1.1], [4.6, 0.3, s * 1.1], [5.2, 0.34, s * 1.0], [5.42, 0.6, s * 1.0]];
      for (let i = 0; i + 1 < pipe.length; i++) m.rod("rubber", pipe[i]!, pipe[i + 1]!, 0.024, 5);
    }
  });
}
