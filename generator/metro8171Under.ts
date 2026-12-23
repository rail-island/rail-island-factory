// Under the floor and on the roof of the 81-71 metro cars (metro8171Car.ts), from the photographs in
// assets/metro-81-71/SOURCES.md: bogies with a long plate beam outside the wheels (3.67 m, 0.64-0.85 m
// over the rail), twin coil springs on each axle box, the sprung bolster between the wheels and the
// wooden beam of the third-rail shoe low between the axle boxes; the contactor boxes, the resistor
// bank with its rows of insulators and the air tank between the bogies; the round-headed automatic
// coupler with its cocks and hoses; and the row of ventilation scoops along the roof.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./cabNose.ts";

const quad = (m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);

/** A beam seen from the side, between a lower and an upper line of [x, low, high], from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly [x: number, lo: number, hi: number]>, z0: number, z1: number): void {
  for (let i = 0; i + 1 < rows.length; i++) {
    const [xa, la, ha] = rows[i]!, [xb, lb, hb] = rows[i + 1]!;
    for (const [z, n] of [[z0, -1], [z1, 1]] as Pt[]) quad(m, mat, [xa, la, z], [xb, lb, z], [xb, hb, z], [xa, ha, z], [0, 0, n]);
    quad(m, mat, [xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad(m, mat, [xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  const [p, q] = [rows[0]!, rows[rows.length - 1]!];
  quad(m, mat, [p[0], p[1], z0], [p[0], p[2], z0], [p[0], p[2], z1], [p[0], p[1], z1], [-1, 0, 0]);
  quad(m, mat, [q[0], q[1], z0], [q[0], q[2], z0], [q[0], q[2], z1], [q[0], q[1], z1], [1, 0, 0]);
}

/** A coil spring at (x, z) on side s, `turns` coils of outer radius r: round toward the outside, flat behind. */
function spring(m: MeshBuilder, x: number, z: number, s: number, y0: number, y1: number, r: number, turns: number): void {
  const h = (y1 - y0) / turns, out: Pt[] = [[-1, -0.35], [-0.55, 0.75], [0.55, 0.75], [1, -0.35]];
  const at = (k: number, rr: number, y: number): Vec3 => [x + rr * out[k % 4]![0], y, z + s * rr * out[k % 4]![1]];
  const N: Pt[] = [[-1, 0.45], [0, 1], [1, 0.45], [0, -1]];
  for (let t = 0; t < turns; t++)
    for (const [ra, rb, ya, yb] of [[r * 0.7, r, y0 + t * h, y0 + (t + 0.45) * h], [r, r * 0.7, y0 + (t + 0.45) * h, y0 + (t + 1) * h]] as Array<[number, number, number, number]>)
      for (let k = 0; k < 4; k++) quad(m, "spring", at(k, ra, ya), at(k + 1, ra, ya), at(k + 1, rb, yb), at(k, rb, yb), [N[k]![0], 0, s * N[k]![1]]);
}

/** A wheelset: bright treads, dished discs, no faces hidden inside. */
function wheelset(m: MeshBuilder, x: number, r: number): void {
  const N = 24, ay = r * Math.cos(Math.PI / N);
  const axle = ngon(8, 0.08, 0, x, ay), wheel = ngon(N, r, Math.PI / N, x, ay), rim = ngon(12, r * 0.82, 0, x, ay), hub = ngon(12, r * 0.42, 0, x, ay);
  m.sweep("wheel", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    const [w0, w1] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, w0, wheel, w1, false);
    for (const [mat, z, d] of [["steel", 0.8, 1], ["wheel", 0.665, -1]] as Array<[string, number, number]>)
      m.facets(mat, wheel.slice(1, -1).flatMap((p, i): Vec3[] => [[wheel[0]![0], wheel[0]![1], s * z], [p[0], p[1], s * z], [wheel[i + 2]![0], wheel[i + 2]![1], s * z]]), [0, 0, s * d]);
    const P = (ring: readonly (readonly [number, number])[], i: number, z: number): Vec3 => [ring[i % 12]![0], ring[i % 12]![1], s * z];
    for (let i = 0; i < 12; i++) quad(m, "wheel", P(rim, i, 0.804), P(rim, i + 1, 0.804), P(hub, i + 1, 0.84), P(hub, i, 0.84), [0, 0, s]);
    for (let i = 1; i < 11; i++) m.facets("wheel", [P(hub, 0, 0.84), P(hub, i, 0.84), P(hub, i + 1, 0.84)], [0, 0, s]);
  }
}

/** One bogie centred at model x on wheels of radius r, `wb` between its axles; `top` the body's underside. */
export function bogie8171(m: MeshBuilder, x: number, wb: number, r: number, top: number): void {
  const ay = r * Math.cos(Math.PI / 24), W = wb / 2;
  for (const d of [-W, W]) m.scope("wheelset", () => wheelset(m, x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      // the long plate beam outside the wheels, a flange along its head and foot
      beam(m, "bogie", [[x - 1.835, 0.665, 0.83], [x - 1.78, 0.655, 0.83], [x + 1.78, 0.655, 0.83], [x + 1.835, 0.665, 0.83]], ...Z(1.03, 1.13));
      for (const [y0, y1] of [[0.635, 0.664], [0.825, 0.852]] as Pt[]) block(m, "bogie", x - 1.84, x + 1.84, y0, y1, ...Z(1.0, 1.19));
      // the pressed holes along it
      for (const d of [-1.45, -0.62, 0.62, 1.45]) {
        for (const [mat, rr, z] of [["spring", 0.07, 1.133], ["seam", 0.047, 1.137]] as Array<[string, number, number]>) {
          const ring = ngon(8, rr, Math.PI / 8, x + d, 0.745).map(([u, v]): Vec3 => [u, v, s * z]);
          m.facets(mat, ring.slice(1, -1).flatMap((p, i): Vec3[] => [ring[0]!, p, ring[i + 2]!]), [0, 0, s]);
        }
      }
      // its hangers up to the body, over the axles and the bolster
      for (const d of [-1.3, 1.3]) block(m, "bogie", x + d - 0.13, x + d + 0.13, 0.85, top, ...Z(0.92, 1.1));
      for (const k of [-1, 1]) {
        const A = x + k * W;
        // the axle box with its two spring wings and its domed cover
        beam(m, "bogie", [[A - 0.4, 0.31, 0.375], [A - 0.18, 0.235, 0.375], [A - 0.13, 0.215, ay + 0.17], [A + 0.13, 0.215, ay + 0.17], [A + 0.18, 0.235, 0.375], [A + 0.4, 0.31, 0.375]], ...Z(0.87, 1.1));
        const ring = (rr: number, z: number): Vec3[] => ngon(8, rr, Math.PI / 8, A, ay).map(([u, v]): Vec3 => [u, v, s * z]);
        const rings = [ring(0.13, 1.085), ring(0.125, 1.15), ring(0.075, 1.185)];
        for (const [p, q, o] of [[rings[0]!, rings[1]!, 0], [rings[1]!, rings[2]!, 1]] as Array<[Vec3[], Vec3[], number]>)
          for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; quad(m, "axleBox", p[i]!, p[j]!, q[j]!, q[i]!, [p[i]![0] + p[j]![0] - 2 * A, p[i]![1] + p[j]![1] - 2 * ay, s * o * 0.2]); }
        m.facets("axleBox", rings[2]!.slice(1, -1).flatMap((p, i): Vec3[] => [rings[2]![0]!, p, rings[2]![i + 2]!]), [0, 0, s]);
        for (const d of [-0.275, 0.275]) {
          spring(m, A + d, s * 1.035, s, 0.375, 0.638, 0.1, 4);
        }
        // the guide rod from the box up to the beam, and the brake block and its hanger outside the wheel
        m.rod("steel", [A, ay + 0.16, s * 1.06], [A, 0.66, s * 1.06], 0.03, 6);
        beam(m, "bogie", [[A + k * 0.44 - 0.05, 0.3, 0.6], [A + k * 0.44 + 0.05, 0.3, 0.6]], ...Z(0.68, 0.79));
        // the outriggers at the beam's ends, with the shoe beam's strut under them
        beam(m, "bogie", k > 0 ? [[x + 1.42, 0.5, 0.64], [x + 1.78, 0.59, 0.64]] : [[x - 1.78, 0.59, 0.64], [x - 1.42, 0.5, 0.64]], ...Z(1.02, 1.1));
      }
      // the sprung bolster: two nested pairs of coils on a plank in its hangers
      block(m, "bogie", x - 0.42, x + 0.42, 0.24, 0.3, ...Z(0.72, 1.12));
      for (const d of [-0.2, 0.2]) spring(m, x + d, s * 0.98, s, 0.3, 0.6, 0.13, 3);
      for (const d of [-0.45, 0.45]) block(m, "bogie", x + d - 0.03, x + d + 0.03, 0.2, 0.66, ...Z(0.98, 1.08));
      // the damper before the coils
      m.rod("axleBox", [x, 0.3, s * 1.14], [x, 0.5, s * 1.14], 0.036, 6);
      m.rod("steel", [x, 0.5, s * 1.14], [x, 0.66, s * 1.14], 0.022, 6);
    }
    // bolster, side members inside the wheels, cross members and end beams
    block(m, "bogie", x - 0.3, x + 0.3, 0.6, top, -1.02, 1.02);
    block(m, "bogie", x - 0.36, x + 0.36, 0.42, 0.6, -0.7, 0.7);
    for (const s of [-1, 1]) block(m, "bogie", x - 1.62, x + 1.62, 0.6, 0.72, ...side(s, 0.5, 0.63));
    for (const k of [-1, 1]) {
      block(m, "bogie", x + k * 1.62 - 0.06, x + k * 1.62 + 0.06, 0.61, 0.79, -1.04, 1.04);
      block(m, "motor", x + k * 0.62 - 0.25, x + k * 0.62 + 0.25, 0.19, 0.66, -0.48, 0.48);
    }
  });
  m.scope("current collectors", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      // the wooden beam between the axle boxes, clamped to both, and the yellow shoe with its arm
      block(m, "shoeBeam", x - W + 0.12, x + W - 0.12, 0.215, 0.305, ...Z(1.13, 1.2));
      for (const d of [-W + 0.14, W - 0.14]) block(m, "bogie", x + d - 0.05, x + d + 0.05, 0.2, 0.33, ...Z(1.05, 1.215));
      block(m, "shoe", x - 0.17, x + 0.17, 0.195, 0.33, ...Z(1.195, 1.25));
      for (const d of [-0.12, 0.12]) block(m, "shoe", x + d - 0.03, x + d + 0.03, 0.2, 0.25, ...Z(1.245, 1.33));
      block(m, "steel", x - 0.16, x + 0.16, 0.185, 0.21, ...Z(1.29, 1.42));
    }
  });
}

/** The equipment between the bogies: `f` the front pivot's model x, `rear` the rear one's, T the body's underside. */
export function underframe8171(m: MeshBuilder, f: number, rear: number, T: number): void {
  const X = (d: number): number => f - d; // d metres behind the front pivot
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      block(m, "underframe", rear + 1.9, f - 1.9, 0.84, T, ...side(s, 1.12, 1.24));
      block(m, "underframe", rear - 1.95, f + 1.95, 0.9, T, ...side(s, 0.34, 0.5));
    }
    for (const d of [1.9, 4.41, 7.02, 8.68, 10.6]) block(m, "underframe", X(d) - 0.06, X(d) + 0.06, 0.8, T, -1.15, 1.15);
    m.rod("underframe", [rear + 1.7, 0.78, 0.2], [f - 1.7, 0.78, 0.2], 0.03, 5);
    m.rod("underframe", [rear + 1.7, 0.78, -0.2], [f - 1.7, 0.78, -0.2], 0.03, 5);
  });
  m.scope("equipment box", () => {
    // the deep line contactor box behind the front bogie
    block(m, "underframe", X(3.3), X(1.98), 0.27, 0.9, -1.12, 1.12);
    for (const s of [-1, 1]) {
      block(m, "boxPale", X(4.2), X(2.2), 0.83, 0.955, ...side(s, 1.05, 1.27));
      for (const d of [2.42]) block(m, "groove", X(d) - 0.012, X(d) + 0.012, 0.3, 0.8, ...side(s, 1.1, 1.128));
      block(m, "boxPale", X(3.16), X(2.72), 0.62, 0.8, ...side(s, 1.1, 1.17));
      // the pale tray and the switch box over it, the ladder of brackets behind
      for (const d of [4.35, 4.62]) block(m, "underframe", X(d) - 0.02, X(d) + 0.02, 0.5, T, ...side(s, 1.13, 1.19));
      for (const y of [0.52, 0.66, 0.8]) block(m, "underframe", X(4.62), X(4.35), y, y + 0.025, ...side(s, 1.14, 1.182));
    }
    // two sheet-metal boxes and the battery box, their lids and catches on the outside
    for (const [a, b, y] of [[6.98, 6.16, 0.4], [8.56, 7.06, 0.38]] as Array<[number, number, number]>) {
      block(m, "boxGrey", X(a), X(b), y, 0.86, -1.13, 1.13);
      for (const s of [-1, 1]) {
        block(m, "boxPale", X(a) + 0.03, X(b) - 0.03, 0.78, 0.82, ...side(s, 1.12, 1.153));
        for (const u of [0.25, 0.75]) block(m, "groove", X(a + (b - a) * u) - 0.03, X(a + (b - a) * u) + 0.03, y + 0.12, y + 0.2, ...side(s, 1.12, 1.142));
      }
    }
  });
  m.scope("resistors", () => {
    // the open resistor bank: grids between end frames, rows of white-capped insulators along its face
    block(m, "seam", X(6.05), X(3.4), 0.3, 0.86, -0.98, 0.98);
    for (const s of [-1, 1]) {
      for (const d of [3.4, 4.28, 5.17, 6.05]) block(m, "underframe", X(d) - 0.02, X(d) + 0.02, 0.25, T, ...side(s, 0.96, 1.12));
      for (const y of [0.262, 0.42, 0.57, 0.72, 0.838]) block(m, "underframe", X(6.05), X(3.4), y, y + 0.02, ...side(s, 0.975, 1.09));
      for (const y of [0.35, 0.5, 0.65]) for (let i = 0; i < 16; i++) {
        const [a, b, z] = [X(5.98) + i * 0.158, X(5.98) + 0.075 + i * 0.158, s * 0.99];
        quad(m, i % 3 === 1 ? "axleBox" : "resistor", [a, y - 0.024, z], [b, y - 0.024, z], [b, y + 0.03, z], [a, y + 0.03, z], [0, 0, s]);
      }
    }
  });
  m.scope("air tanks", () => {
    for (const s of [-1, 1]) {
      m.rod("axleBox", [X(10.3), 0.6, s * 0.86], [X(8.8), 0.6, s * 0.86], 0.2, 12);
      for (const d of [9.05, 10.05]) block(m, "underframe", X(d) - 0.03, X(d) + 0.03, 0.62, T, ...side(s, 0.64, 1.07));
      m.rod("underframe", [X(8.8), 0.6, s * 0.86], [X(8.62), 0.72, s * 0.86], 0.03, 5);
    }
    block(m, "motor", X(10.2), X(8.9), 0.36, 0.84, -0.42, 0.42);
  });
}

/** The automatic coupler on end e: its bar from model x `root`, its round flanged face at `head`; y the axis height. */
export function coupler8171(m: MeshBuilder, e: number, root: number, head: number, y: number, cab: boolean): void {
  const S = (mat: string, r0: number, x0: number, r1: number, x1: number, n = 12, yy = y, z = 0) => {
    const [a, b] = [ngon(n, r0, 0, z, yy), ngon(n, r1, 0, z, yy)];
    if (x0 < x1) m.sweep(mat, "x", a, x0, b, x1);
    else m.sweep(mat, "x", b, x1, a, x0);
  };
  S("underframe", 0.075, root, 0.075, head - e * 0.3, 8);
  S("coupler", 0.11, head - e * 0.32, 0.14, head - e * 0.1);
  S("coupler", 0.205, head - e * 0.1, 0.205, head - e * 0.045, 14);
  // the cone and the socket in the face, a bolt over and under them
  S("steel", 0.1, head - e * 0.05, 0.03, head, 8, y, e * 0.09);
  S("seam", 0.072, head - e * 0.054, 0.072, head - e * 0.04, 8, y, -e * 0.09);
  S("steel", 0.09, head - e * 0.058, 0.09, head - e * 0.042, 8, y, -e * 0.09);
  for (const d of [-0.155, 0.155]) S("steel", 0.028, head - e * 0.046, 0.028, head - e * 0.03, 6, y + d);
  // the electric contact box and the uncoupling gear under the head
  block(m, "underframe", ...side(e, e * head - 0.36, e * head - 0.12), y - 0.33, y - 0.13, -0.2, 0.2);
  for (const z of [-0.13, 0.13]) m.rod("coupler", [head - e * 0.2, y - 0.4, z], [head - e * 0.2, y - 0.12, z], 0.045, 6);
  m.rod("underframe", [head - e * 0.24, y - 0.24, -0.34], [head - e * 0.24, y - 0.24, 0.34], 0.022, 6);
  // the draw gear's pocket and the two cylinders hanging beside it
  block(m, "underframe", ...side(e, e * root - 0.3, e * root + 0.12), y - 0.16, y + 0.17, -0.34, 0.34);
  for (const z of [-0.52, 0.52]) {
    m.rod("underframe", [root, 0.42, z], [root, y + 0.17, z], 0.055, 6);
    m.rod("underframe", [root, 0.34, z], [root, 0.42, z], 0.03, 5);
  }
  block(m, "underframe", ...side(e, e * root - 0.08, e * root + 0.06), 0.88, 0.982, -0.76, 0.76);
  if (!cab) return;
  // the brake hoses' red ends and the two cocks, red on the viewer's left and blue on the right
  const p = root + e * 0.12;
  for (const z of [0.58, 0.68]) S("numberRed", 0.032, p - e * 0.05, 0.045, p + e * 0.03, 8, 0.78, e * z);
  m.rod("numberRed", [p, 0.9, e * 0.52], [p + e * 0.05, 0.965, e * 0.36], 0.016, 5);
  m.rod("cockBlue", [p, 0.92, -e * 0.6], [p + e * 0.05, 1.0, -e * 0.5], 0.016, 5);
}

/** The ventilation scoops: a low ridge along the crown between model x0 and x1, covers in turn left and right over dark mouths. */
export function roofScoops(m: MeshBuilder, x0: number, x1: number): void {
  const ridge: Pt[] = [[0.6, 3.5], [0.56, 3.632], [0.3, 3.672], [-0.3, 3.672], [-0.56, 3.632], [-0.6, 3.5]];
  m.sweep("roof", "x", ridge, x0, ridge, x1);
  const P = 1.345, count = Math.floor((x1 - x0) / P), at = (x1 + x0) / 2 - (count * P) / 2;
  for (let i = 0; i < count; i++) {
    const a = at + i * P;
    m.scope("vent", () => {
      for (const s of [-1, 1]) {
        // a scoop, high at its mouth and running down into the ridge
        const b = a + (s > 0 ? 0.08 : 0.08 + P / 2), L = 0.56;
        const [z0, z1] = side(s, 0.09, 0.545);
        const top = (x: number, y: number, z: number): Vec3 => [x, y, z];
        const low = 3.645, high = 3.7;
        quad(m, "roofBox", top(b, low, z0), top(b + L, high, z0), top(b + L, high - 0.012, z1), top(b, low, z1), [0, 1, 0]);
        for (const z of [z0, z1]) m.facets("roofBox", [top(b, low, z), top(b + L, low - 0.03, z), top(b + L, high - (z === z1 ? 0.012 : 0), z)], [0, 0, z === z0 ? -1 : 1]);
        quad(m, "seam", top(b + L, low - 0.03, z0), top(b + L, low - 0.03, z1), top(b + L, high - 0.012, z1), top(b + L, high, z0), [1, 0, 0]);
      }
    });
  }
}
