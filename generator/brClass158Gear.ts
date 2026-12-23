// The running gear, the underfloor equipment and the roof units of the British Rail
// Class 158 (brClass158.ts). Positions along the car from the photographs in
// assets/br-class-158/ by a projective fit over the nine equal saloon windows: the
// right side (+Z) from photo-british-rail-class-158-158774 and photo-20230929-...-158784,
// the left from photo-class-158-express-sprinter and photo-barmouth-...-158823. The two
// sides differ behind the engine's guards. No `node:` imports.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Coach, Pt } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";

const box = (m: MeshBuilder, mat: string, xa: number, xb: number, y0: number, y1: number, z: [number, number]): void =>
  block(m, mat, Math.min(xa, xb), Math.max(xa, xb), y0, y1, z[0], z[1]);

/** A cylinder along x between xa and xb about (z, y). */
const barrel = (m: MeshBuilder, mat: string, xa: number, xb: number, y: number, z: number, r: number, n = 10): void => {
  const ring = ngon(n, r, Math.PI / n, z, y);
  m.sweep(mat, "x", ring, Math.min(xa, xb), ring, Math.max(xa, xb));
};

/** A plate of side elevation `poly` (offset along `out`, y) about model x, between two z. */
const plateZ = (m: MeshBuilder, mat: string, x: number, out: number, poly: Pt[], z: [number, number]): void => {
  const p = poly.map(([dx, y]): Pt => [x + out * dx, y]);
  m.sweep(mat, "z", p, z[0], p, z[1]);
};

/**
 * The BREL air-sprung bogie at model x `x`: swan-necked side frames outside the wheels, a pile of
 * broad primary springs over each axle box, the large air bag across the middle, the yaw damper
 * and the slotted bracket ahead of it. `out` is the way to the car's nearer end; `guards` draws
 * the slanting lifeguards before the outer wheels.
 */
export function bogie158(c: Coach, x: number, out: number, wb: number, r: number, guards: boolean): void {
  const m = c.m;
  const ay = r * Math.cos(Math.PI / 24);
  const h = wb / 2;
  m.bogie(() => {
    for (const d of [-h, h]) m.scope("wheelset", () => c.wheelset(x + d, r));
    for (const s of [-1, 1])
      m.scope(s < 0 ? "left frame" : "right frame", () => {
        const z = side(s, 0.93, 1.07);
        // the dropped middle, its necks and the ends over the axle boxes
        plateZ(m, "bogie", x, out, [[-0.62, 0.34], [0.62, 0.34], [0.62, 0.6], [-0.62, 0.6]], z);
        for (const k of [-1, 1]) {
          plateZ(m, "bogie", x, out * k, [[0.62, 0.34], [0.98, 0.5], [0.98, 0.84], [0.62, 0.6]], z);
          plateZ(m, "bogie", x, out * k, [[0.98, 0.72], [1.72, 0.72], [1.66, 0.86], [0.98, 0.86]], z);
          const xa = x + out * k * h;
          m.scope("axle box", () => {
            box(m, "bogie", xa - 0.2, xa + 0.2, ay - 0.17, ay + 0.1, side(s, 0.88, 1.12));
            const cap = ngon(8, 0.11, 0, xa, ay);
            const [z0, z1] = side(s, 1.12, 1.16);
            m.sweep("spring", "z", cap, z0, cap, z1);
          });
          m.scope("primary springs", () => {
            for (let j = 0; j < 3; j++) {
              const coil = ngon(6, 0.19, 0, xa, s * 1.02);
              m.prism("spring", coil, ay + 0.1 + j * 0.07, ay + 0.15 + j * 0.07);
              if (j > 0) m.cap("spring", coil, ay + 0.1 + j * 0.07, false);
            }
            m.prism("bogie", ngon(6, 0.13, 0, xa, s * 1.02), ay + 0.09, 0.725, false);
          });
        }
        m.scope("air bag", () => {
          // a broad flattened bag lying on the frame, bulging past it
          const cx = x + out * 0.12;
          const rings = ([[0.25, 0.6], [0.35, 0.7], [0.34, 0.82], [0.23, 0.92]] as Pt[]);
          m.cap("bag", ngon(10, 0.25, 0, cx, s * 0.86), 0.6, false);
          for (let j = 0; j + 1 < rings.length; j++) m.loft("bag", ngon(10, rings[j]![0], 0, cx, s * 0.86), rings[j]![1], ngon(10, rings[j + 1]![0], 0, cx, s * 0.86), rings[j + 1]![1], j === rings.length - 2);
        });
        m.scope("yaw damper", () => {
          barrel(m, "spring", x - out * 0.28, x + out * 0.2, 0.5, s * 1.13, 0.065, 8);
          barrel(m, "steel", x + out * 0.2, x + out * 0.62, 0.5, s * 1.13, 0.035, 6);
          box(m, "bogie", x - out * 0.42, x - out * 0.28, 0.4, 0.62, side(s, 1.06, 1.19));
        });
        m.scope("slotted bracket", () => {
          const zb = side(s, 1.13, 1.18);
          const xs = [0.5, 0.65, 0.8, 0.95];
          for (const d of xs) box(m, "spring", x + out * d, x + out * (d + 0.05), 0.35, 0.87, zb);
          box(m, "bogie", x + out * 0.5, x + out * 1.0, 0.87, 0.93, side(s, 1.0, 1.18));
          box(m, "bogie", x + out * 0.5, x + out * 1.0, 0.29, 0.35, zb);
        });
        if (guards)
          m.scope("lifeguard", () => {
            plateZ(m, "bogie", x, out, [[1.56, 0.85], [1.76, 0.85], [2.0, 0.17], [1.87, 0.17]], side(s, 0.9, 1.0));
          });
      });
    m.scope("transoms", () => {
      for (const d of [-0.42, 0.42]) box(m, "bogie", x + d - 0.09, x + d + 0.09, 0.42, 0.58, [-0.94, 0.94]);
      box(m, "bogie", x - 0.2, x + 0.2, 0.6, 0.9, [-0.5, 0.5]);
    });
  });
}

/** The equipment under one car: X maps source x (0 at the inner end wall) to model x; the bogies stand at x 2.945 and 18.945. */
export function underfloor158(m: MeshBuilder, X: (x: number) => number, bottom: number): void {
  const B = bottom + 0.005;
  const guard = (s: number, poly: Pt[], mat: string): void => {
    const p = poly.map(([x, y]): Pt => [X(x), y]);
    const [z0, z1] = side(s, 1.06, 1.17);
    m.sweep(mat, "z", p, z0, p, z1);
  };
  m.scope("solebars", () => { for (const s of [-1, 1]) box(m, "underframe", X(0.08), X(20.9), 0.9, B + 0.02, side(s, 1.025, 1.14)); });
  // the engine raft's body between the guards, then the trunk of pipes and frames down the middle
  m.scope("engine", () => box(m, "engine", X(14.15), X(16.9), 0.33, B, [-1.05, 1.05]));
  m.scope("transmission", () => box(m, "engine", X(12.6), X(14.15), 0.42, B, [-0.6, 0.6]));
  m.scope("centre trunk", () => box(m, "engine", X(5.1), X(12.6), 0.5, B, [-0.62, 0.62]));
  for (const s of [-1, 1])
    m.scope(s < 0 ? "left engine guards" : "right engine guards", () => {
      // two plates, their joint and front edge leaning towards the cab at the foot
      guard(s, [[15.62, 0.27], [17.12, 0.27], [16.82, B], [15.32, B]], "guard");
      guard(s, [[14.05, 0.27], [15.57, 0.27], [15.27, B], [14.05, B]], "guard");
      m.scope("ribs", () => { for (const d of [14.35, 14.7, 15.05]) box(m, "underframe", X(d), X(d + 0.07), 0.62, 0.86, side(s, 1.165, 1.18)); });
    });
  m.scope("right side", () => {
    const z = (a: number, b: number): [number, number] => side(1, a, b);
    m.scope("filter boxes", () => {
      box(m, "grey", X(13.3), X(13.9), 0.36, 0.93, z(0.6, 1.12));
      box(m, "underframe", X(12.8), X(13.2), 0.45, B, z(0.6, 1.1));
    });
    m.scope("cooler frame", () => {
      // an open bracket: two posts, a top rail and a slanting stay
      for (const d of [11.65, 12.55]) box(m, "bogie", X(d), X(d + 0.09), 0.34, B, z(1.02, 1.12));
      box(m, "bogie", X(11.74), X(12.55), 0.84, 0.92, z(1.02, 1.12));
      const st: Pt[] = [[X(11.74), 0.36], [X(11.86), 0.36], [X(12.55), 0.8], [X(12.55), 0.9]];
      m.sweep("bogie", "z", st, 1.04, st, 1.1);
      box(m, "guard", X(11.72), X(12.57), 0.38, 0.82, z(0.6, 0.98));
    });
    m.scope("cooler group", () => {
      box(m, "grey", X(8.75), X(11.55), 0.72, 0.95, z(0.6, 1.13));
      box(m, "tank", X(8.75), X(10.1), 0.3, 0.72, z(0.6, 1.1));
      for (let k = 0; k < 6; k++) box(m, "underframe", X(8.85 + k * 0.2), X(8.85 + k * 0.2 + 0.1), 0.36, 0.66, z(1.095, 1.112));
      box(m, "engine", X(10.25), X(11.5), 0.4, 0.72, z(0.6, 0.98));
    });
    m.scope("batteries", () => {
      box(m, "tank", X(6.65), X(8.55), 0.36, 0.93, z(0.6, 1.12));
      for (const d of [7.25, 7.9]) box(m, "underframe", X(d), X(d + 0.05), 0.4, 0.89, z(1.115, 1.132));
    });
    m.scope("air reservoir", () => barrel(m, "tank", X(5.15), X(6.5), 0.72, 0.93, 0.18));
  });
  m.scope("left side", () => {
    const z = (a: number, b: number): [number, number] => side(-1, a, b);
    // two drums side on, the silencer with its elbow, a reservoir
    m.scope("drums", () => {
      for (const [d, r] of [[13.55, 0.3], [12.65, 0.3]] as Pt[]) {
        const ring = ngon(12, r, Math.PI / 12, X(d), 0.63);
        const [z0, z1] = z(0.6, 1.12);
        m.sweep("tank", "z", ring, z0, ring, z1);
        const cap = ngon(12, r * 0.72, Math.PI / 12, X(d), 0.63);
        const [c0, c1] = z(1.12, 1.14);
        m.sweep("grey", "z", cap, c0, cap, c1);
      }
    });
    m.scope("silencer", () => {
      barrel(m, "silencer", X(8.0), X(10.6), 0.55, -0.9, 0.22, 12);
      for (const d of [8.5, 10.0]) barrel(m, "underframe", X(d), X(d + 0.07), 0.55, -0.9, 0.235, 12);
      const a: Vec3 = [X(10.55), 0.55, -0.9];
      const b: Vec3 = [X(11.5), 0.8, -0.7];
      m.rod("silencer", a, b, 0.09, 8);
    });
    m.scope("equipment case", () => {
      box(m, "grey", X(8.1), X(11.9), 0.82, 0.955, z(0.6, 1.13));
      box(m, "underframe", X(11.4), X(12.1), 0.36, 0.82, z(0.6, 1.08));
    });
    m.scope("fuel tank", () => box(m, "tank", X(6.75), X(7.8), 0.34, 0.93, z(0.6, 1.12)));
    m.scope("air reservoir", () => barrel(m, "tank", X(5.15), X(6.6), 0.7, -0.92, 0.2));
  });
  m.scope("hangers", () => {
    for (const s of [-1, 1]) for (const d of [5.4, 6.3, 8.62, 11.98]) box(m, "underframe", X(d), X(d + 0.06), 0.7, B, side(s, 1.0, 1.15));
  });
}

/** One roof unit over a door, on the roof's slope on side s about model x `x`: a plate, the hood and its louvres. */
export function roofUnit158(m: MeshBuilder, x: number, s: number): void {
  // the slope between (z 0.42, y 3.745) and (z 1.0, y 3.52)
  const [z0, y0, z1, y1] = [0.44, 3.735, 1.0, 3.515];
  const l = Math.hypot(z1 - z0, y1 - y0);
  const [ny, nz] = [(z1 - z0) / l, (y0 - y1) / l];
  const P = (dx: number, t: number, up: number): Vec3 => [x + dx, y0 + (y1 - y0) * t + ny * up, s * (z0 + (z1 - z0) * t + nz * up)];
  const slab = (mat: string, dx: number, t0: number, t1: number, up: number, deep: number, cx = 0): void =>
    m.slab(mat, [P(cx - dx, t0, up), P(cx + dx, t0, up), P(cx + dx, t1, up), P(cx - dx, t1, up)], [0, -ny * deep, -s * nz * deep]);
  m.scope("plate", () => slab("roofDark", 0.58, 0, 1, 0.045, 0.1));
  m.scope("hood", () => slab("roofUnit", 0.44, 0.06, 0.78, 0.115, 0.08));
  m.scope("louvres", () => { for (let k = 0; k < 6; k++) slab("black", 0.045, 0.12, 0.72, 0.124, 0.02, -0.34 + k * 0.136); });
}
