// What the DB class 103 (deBr103.ts) stands on, from the running gear in the reference photographs
// (assets/db-103/SOURCES.md): the buffers with their bullet shaped fairings and the curved apron as delivered, or the
// bare buffer beam, hoses, steps and plough plate after 1981; two three-axle bogies whose axle boxes stand on low
// triangular beams, with the coils, dampers, brake cylinders and sand boxes that fill the band under the skirt; the
// air tank and boxes between them. Metres, +X forward, +Y up, +Z right, the rail top at y = 0.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./cabNose.ts";
import { c, rect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { FOOT, TIP } from "./deBr103Body.ts";

/** Published: 20,200 mm over the buffers, pivots 9,600 mm apart, 2 x 2,250 mm in a bogie, wheels of 1,250 mm. */
export const BUFFERS = 10.1, PIVOT = 4.8, HALF_BASE = 2.25, WHEEL_R = 0.625;
const BUFFER_Y = 1.055, BUFFER_Z = 0.875;

export const UNDER_PALETTE: Record<string, MaterialSpec> = {
  black: c("#1a1b1c", 0.8), bogie: c("#2f3030", 0.85), gear: c("#434444", 0.8), gearLight: c("#545554", 0.8), spring: c("#3e3f3f", 0.75), tyre: c("#4b4c4e", 0.6),
  buffer: c("#2a2c2e", 0.6), steel: c("#66686b", 0.5), wheel: c("#333436", 0.75), cockRed: c("#c5281f", 0.5), hub: c("#38484b", 0.75),
};

/** A round boss on side s, from z0 out to z1, its hidden back left out. */
function boss(m: MeshBuilder, mat: string, n: number, r: number, x: number, y: number, s: number, z0: number, z1: number): void {
  const q = ngon(n, r, 0, x, y);
  m.sweep(mat, "z", q, s * z0, q, s * z1, false);
  surfaceDecal(m, mat, (u, v, d) => [u, v, s * (z1 + d)], [0, 0, s], [q], 0);
}

/** The outboard half of an upright coil spring on side s, ribbed; the frame hides the rest. */
function coil(m: MeshBuilder, x: number, s: number, z: number, y0: number, y1: number, r: number, turns: number, n: number): void {
  const steps = 2 * turns, at = (i: number, k: number): Vec3 => {
    const a = (-0.12 + (1.24 * k) / n) * Math.PI, q = i % 2 === 0 ? 0.74 * r : r;
    return [x + q * Math.cos(a), y0 + ((y1 - y0) * i) / steps, s * (z + q * Math.sin(a))];
  };
  for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) {
    const a = at(i, k), b = at(i, k + 1), d = at(i + 1, k + 1), f = at(i + 1, k);
    m.facets("spring", [a, b, d, a, d, f], [a[0] + b[0] - 2 * x, 0, a[2] + b[2] - 2 * s * z]);
  }
}

/** The apron's plan and edges: across, |x|, its foot. */
const APRON: ReadonlyArray<readonly [number, number, number]> = [[0, 9.6, 0.27], [0.5, 9.56, 0.27], [0.88, 9.45, 0.29], [1.05, 9.25, 0.335], [1.15, 8.95, 0.42], [1.22, 8.6, 0.55], [1.26, 8.3, 0.7], [1.28, 8.08, 0.84]];

function end(m: MeshBuilder, e: number, aprons: boolean, skirt: string): void {
  const along = (a: number, b: number): Pt => (e > 0 ? [a, b] : [-b, -a]);
  const bx = (mat: string, q: Ring, a: number, b: number): void => { const [u, v] = along(a, b); m.sweep(mat, "x", q, u, q, v); };
  const loft = (mat: string, qa: Ring, a: number, qb: Ring, b: number, caps = false): void => { const [u, v] = along(a, b); m.sweep(mat, "x", e > 0 ? qa : qb, u, e > 0 ? qb : qa, v, caps); };
  /** |x|, up, across to the viewer's right. */
  const P = (x: number, y: number, lat: number): Vec3 => [e * x, y, -e * lat];
  const F = TIP - 0.1;
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const o = (r: number, z = BUFFER_Z, n = 8, y = BUFFER_Y): Ring => ngon(n, r, 0, s * z, y);
        if (aprons) {
          // the fairing: a bullet along the skirt, its tail in the side
          const st: Array<[number, number, number]> = [[8.48, 1.485, 0.05], [8.72, 1.41, 0.11], [9.02, 1.27, 0.16], [9.32, 1.08, 0.188], [9.6, 0.94, 0.192], [9.96, BUFFER_Z, 0.172]];
          m.scope("fairing", () => {
            for (let i = 1; i < st.length; i++) { const a = st[i - 1]!, b = st[i]!; loft(skirt, o(a[2], a[1]), a[0], o(b[2], b[1]), b[0]); }
            surfaceDecal(m, skirt, (u, v, d) => [e * (9.96 + d), v, u], [e, 0, 0], [o(0.175)], 0);
          });
          bx("buffer", o(0.13, BUFFER_Z, 8), 9.95, BUFFERS - 0.05);
        } else {
          bx(skirt, rect(s * BUFFER_Z - 0.18, BUFFER_Y - 0.15, s * BUFFER_Z + 0.18, BUFFER_Y + 0.13), F - 0.2, F + 0.02);
          bx("gear", o(0.14, BUFFER_Z, 10), F + 0.02, F + 0.24);
          bx("steel", o(0.11, BUFFER_Z, 8), F + 0.24, BUFFERS - 0.05);
        }
        m.scope("head", () => { loft("buffer", o(0.225, BUFFER_Z, 14), BUFFERS - 0.05, o(0.225, BUFFER_Z, 14), BUFFERS - 0.015, true); loft("buffer", o(0.225, BUFFER_Z, 14), BUFFERS - 0.015, o(0.1, BUFFER_Z, 14), BUFFERS); surfaceDecal(m, "buffer", (u, v, d) => [e * (BUFFERS + d), v, u], [e, 0, 0], [o(0.1, BUFFER_Z, 14)], 0); });
      });
  });
  m.scope("coupling", () => {
    // the bolted plate in the skirt's opening, the hook, the hanging screw and links
    bx("black", rect(-0.25, 0.9, 0.25, 1.265), TIP - 0.3, TIP - 0.055);
    const at = (u: number, y: number, d: number): Vec3 => [e * (TIP - 0.055 + d), y, u];
    surfaceDecal(m, "gear", at, [e, 0, 0], [rect(-0.215, 0.93, 0.215, 1.235)], 0.004);
    surfaceDecal(m, "black", at, [e, 0, 0], [-1, 1].flatMap((k) => [0.96, 1.03, 1.13, 1.2].map((y): Ring => ngon(4, 0.02, 0, k * 0.18, y))), 0.008);
    bx("black", ngon(8, 0.1, 0, 0, 1.08), TIP - 0.055, TIP + 0.02);
    bx("gear", rect(-0.04, 1.02, 0.04, 1.13), TIP + 0.02, TIP + 0.2);
    bx("gear", rect(-0.045, 1.1, 0.045, 1.2), TIP + 0.12, TIP + 0.23);
    for (const k of [-1, 1]) m.rod("gear", P(TIP + 0.12, 1.07, 0.06 * k), P(TIP + 0.09, 0.76, 0.06 * k), 0.017, 4, false);
    bx("gear", rect(-0.1, 0.7, 0.1, 0.77), TIP + 0.04, TIP + 0.14);
    for (const k of [-1, 1]) m.rod("gear", P(TIP + 0.09, 0.72, 0.045 * k), P(TIP + 0.05, 0.47, 0.045 * k), 0.016, 4, false);
    bx("gear", rect(-0.06, 0.44, 0.06, 0.485), TIP + 0.03, TIP + 0.075);
  });
  m.scope("hoses", () => {
    for (const lat of [-0.56, -0.4, 0.4, 0.56]) {
      const k = Math.sign(lat);
      m.rod("gear", P(F - 0.02, 0.86, lat), P(F + 0.08, 0.83, lat), 0.035, 5);
      m.rod("cockRed", P(F + 0.03, 0.85, lat), P(F + 0.06, 0.99, lat + 0.02 * k), 0.014, 4);
      const p: Vec3[] = [P(F + 0.06, 0.84, lat), P(F + 0.17, 0.72, lat + 0.02 * k), P(F + 0.18, 0.52, lat + 0.04 * k), P(F + 0.12, 0.39, lat + 0.08 * k), P(F + 0.03, 0.37, lat + 0.11 * k)];
      for (let i = 1; i < p.length; i++) m.rod("black", p[i - 1]!, p[i]!, 0.028, 4, false);
    }
  });
  m.scope("steps", () => {
    for (const k of [-1, 1]) {
      // the shunter's stirrup under each buffer
      for (const u of [0.78, 0.98]) m.rod("gear", P(F - 0.04, FOOT, u * k), P(F + 0.06, 0.49, u * k), 0.018, 4, false);
      m.slab("gear", [P(F - 0.06, 0.49, 0.77 * k), P(F + 0.1, 0.49, 0.77 * k), P(F + 0.1, 0.49, 0.99 * k), P(F - 0.06, 0.49, 0.99 * k)], [0, -0.03, 0]);
      m.rod("cockRed", P(F + 0.112, 0.475, 0.78 * k), P(F + 0.112, 0.475, 0.98 * k), 0.012, 4);
    }
  });
  if (aprons)
    m.scope("apron", () => {
      const q = [...APRON.slice(1).map(([a, x, y]) => [-a, x, y] as const).reverse(), ...APRON];
      for (let i = 1; i < q.length; i++) {
        const a = q[i - 1]!, b = q[i]!, top = FOOT + 0.02;
        const out: Vec3 = [e * (Math.abs(a[0] + b[0]) < 1.9 ? 1 : 0.2), 0, -e * (Math.abs(a[0] + b[0]) < 0.6 ? 0 : a[0] + b[0])];
        const face = (o: number, n: Vec3): void => { const A = P(a[1] - o, a[2], a[0] * (1 - o)), B = P(b[1] - o, b[2], b[0] * (1 - o)), C = P(b[1] - o, top, b[0] * (1 - o)), D = P(a[1] - o, top, a[0] * (1 - o)); m.facets(skirt, [A, B, C, A, C, D], n); };
        face(0, out);
        face(0.025, [-out[0], 0, -out[2]]);
        const lip: Vec3[] = [P(a[1], a[2], a[0]), P(b[1], b[2], b[0]), P(b[1] - 0.025, b[2], b[0] * 0.975), P(a[1] - 0.025, a[2], a[0] * 0.975)];
        m.facets(skirt, [lip[0]!, lip[1]!, lip[2]!, lip[0]!, lip[2]!, lip[3]!], [0, -1, 0]);
      }
    });
  else
    m.scope("plough", () => {
      // the plate between the rails, its foot narrower; the rail guards; the step box at the corner
      bx("black", [[-0.4, 0.26], [0.4, 0.26], [0.62, 0.42], [0.62, 0.7], [-0.62, 0.7], [-0.62, 0.42]], F - 0.14, F - 0.09);
      bx("bogie", rect(-0.7, 0.68, 0.7, FOOT + 0.01), F - 0.3, F - 0.12);
      for (const k of [-1, 1]) {
        m.slab("black", [P(F - 0.42, FOOT, 0.7 * k), P(F - 0.2, FOOT, 0.7 * k), P(F - 0.24, 0.16, 0.7 * k), P(F - 0.38, 0.16, 0.7 * k)], [0, 0, -e * k * 0.09]);
        for (const x of [F - 0.5, F - 0.18]) block(m, "bogie", ...along(x - 0.02, x + 0.02), 0.41, FOOT + 0.01, ...side(k, 1.06, 1.14));
        for (const y of [0.4, 0.68]) block(m, "gear", ...along(F - 0.5, F - 0.18), y, y + 0.03, ...side(k, 0.98, 1.18));
      }
    });
}

function bogie(m: MeshBuilder, o: number): void {
  const N = 16, ay = WHEEL_R * Math.cos(Math.PI / N);
  /** u = |x| in the front bogie, y: the rear bogie is its mirror image. */
  const R = (q: readonly Pt[]): Ring => (o > 0 ? q.map(([u, y]): [number, number] => [u, y]) : [...q].reverse().map(([u, y]): [number, number] => [-u, y]));
  const X = (a: number, b: number): Pt => (o > 0 ? [a, b] : [-b, -a]);
  for (const ax of [PIVOT + HALF_BASE, PIVOT, PIVOT - HALF_BASE])
    m.scope("wheelset", () => {
      const x = o * ax, axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -0.9, axle, 0.9, false);
      for (const s of [-1, 1]) {
        const tread = ngon(N, WHEEL_R, Math.PI / N, x, ay);
        sweepZ(m, "tyre", tread, side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(10, WHEEL_R * 0.86, 0, x, ay)], 0.004);
        boss(m, "gear", 8, 0.2, x, ay, s, 0.88, 1.16);
        surfaceDecal(m, "hub", (u, v, d) => [u, v, s * (1.16 + d)], [0, 0, s], [ngon(6, 0.09, 0, x, ay)], 0.005);
        // the low triangular beam the axle box stands on, rounded at both ends
        m.scope("axle beam", () => {
          sweepZ(m, "gearLight", R([[ax - 0.61, 0.2], [ax - 0.5, 0.155], [ax + 0.5, 0.155], [ax + 0.61, 0.2], [ax + 0.61, 0.255], [ax + 0.1, 0.36], [ax - 0.1, 0.36], [ax - 0.61, 0.255]]), side(s, 1.0, 1.17));
          block(m, "gear", ...X(ax - 0.07, ax + 0.07), 0.35, 0.46, ...side(s, 1.02, 1.14));
        });
        m.scope("coils", () => { for (const d of [-0.5, 0.5]) coil(m, o * (ax + d), s, 1.08, 0.25, 0.66, 0.11, 2, 3); });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) sweepZ(m, "bogie", R([[1.75, 0.68], [7.85, 0.68], [7.95, 0.86], [1.65, 0.86]]), side(s, 0.88, 1.06));
    for (const x of [3.68, 5.92]) block(m, "bogie", ...X(x - 0.16, x + 0.16), 0.5, 0.86, -0.88, 0.88);
    for (const x of [1.75, 7.85]) block(m, "bogie", ...X(x - 0.06, x + 0.06), 0.6, 0.86, -0.9, 0.9);
    for (const x of [2.55, 4.8, 7.05]) block(m, "black", ...X(x + 0.7 > 7.6 ? x - 0.62 : x + 0.1, x + 0.7 > 7.6 ? x - 0.1 : x + 0.62), 0.3, 0.84, -0.6, 0.6);
  });
  m.scope("brake cylinders", () => {
    for (const s of [-1, 1]) for (const [a, b] of [[5.98, 6.38], [3.12, 3.5]] as Pt[]) {
      const r = (k: number): Ring => ngon(6, k, 0, s * 1.15, 0.62);
      const [u, v] = X(a, b), [p, q] = X(b, b + 0.05), [f, g] = X(a - 0.42, a);
      m.sweep("gear", "x", r(0.115), u, r(0.115), v);
      m.sweep("gearLight", "x", r(0.13), p, r(0.13), q);
      m.sweep("gear", "x", ngon(4, 0.03, 0, s * 1.15, 0.6), f, ngon(4, 0.03, 0, s * 1.15, 0.6), g, false);
      block(m, "gearLight", ...X(a, b + 0.1), 0.435, 0.465, ...side(s, 1.1, 1.2));
    }
  });
  m.scope("dampers", () => {
    for (const s of [-1, 1]) {
      // the yaw damper from the skirt's bracket to the frame, two hoses hanging under it
      const [a, b] = X(4.1, 4.56), r = (k: number): Ring => ngon(6, k, 0, s * 1.27, 0.66);
      m.sweep("gearLight", "x", r(0.07), a, r(0.07), b);
      const [f, g] = X(4.56, 4.9);
      m.sweep("steel", "x", r(0.035), f, r(0.035), g, false);
      sweepZ(m, "gear", R([[4.72, 0.56], [5.0, 0.56], [5.22, 0.86], [4.86, 0.86]]), side(s, 1.2, 1.36));
      sweepZ(m, "gear", R([[4.0, 0.6], [4.12, 0.6], [4.12, 0.9], [3.74, 0.9]]), side(s, 1.18, 1.34));
      for (const [k, low] of [[0, 0.36], [0.07, 0.42]] as Pt[]) {
        const p: Vec3[] = ([[4.2 + k, 0.6], [4.28 + k, low + 0.06], [4.45, low], [4.62 - k, low + 0.06], [4.7 - k, 0.6]] as Pt[]).map(([u, y]): Vec3 => [o * u, y, s * (1.27 + k * 0.3)]);
        for (let i = 1; i < p.length; i++) m.rod("black", p[i - 1]!, p[i]!, 0.02, 3, false);
      }
    }
  });
  m.scope("sand boxes", () => {
    for (const s of [-1, 1]) {
      const box = (a: number, b: number): void => sweepZ(m, "gearLight", R([[a, 0.56], [a + 0.05, 0.5], [b - 0.12, 0.5], [b, 0.6], [b, 0.76], [b - 0.08, 0.83], [a + 0.05, 0.83], [a, 0.79]]), side(s, 1.02, 1.34));
      box(7.4, 8.0);
      box(1.38, 1.96);
      for (const x of [7.62, 1.72]) m.prism("gear", ngon(6, 0.08, 0, o * x, s * 1.16), 0.34, 0.505, false); for (const x of [7.62, 1.72]) m.cap("gear", ngon(6, 0.08, 0, o * x, s * 1.16), 0.34, false);
      for (const [x0, x1] of [[7.62, 7.5], [1.72, 1.95]] as Pt[]) m.rod("gear", [o * x0, 0.36, s * 1.14], [o * x1, 0.12, s * 0.78], 0.025, 4);
    }
  });
}

/** Under the floor between the bogies: the air tank on each side, the box and valves beside it. */
function underframe(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const t = (r: number): Ring => ngon(10, r, 0, s * 1.05, 0.55);
      m.sweep("bogie", "x", t(0.2), -1.12, t(0.255), -1.05);
      m.sweep("gear", "x", t(0.255), -1.05, t(0.255), 0.72, false);
      m.sweep("bogie", "x", t(0.255), 0.72, t(0.2), 0.79);
      for (const x of [-0.8, 0.45]) block(m, "bogie", x - 0.03, x + 0.03, 0.78, FOOT + 0.01, ...side(s, 0.9, 1.2));
      block(m, "gear", 0.9, 1.22, 0.5, FOOT + 0.01, ...side(s, 0.98, 1.24));
      block(m, "cockRed", 0.84, 0.88, 0.7, 0.78, ...side(s, 1.2, 1.26));
    });
  block(m, "black", -1.2, 1.2, 0.35, FOOT + 0.01, -0.78, 0.78);
}

export function br103Under(m: MeshBuilder, aprons: boolean, skirt: string): void {
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => end(m, e, aprons, skirt));
  m.scope("underframe", () => underframe(m));
  m.scope("bogies", () => { for (const o of [1, -1]) m.scope(o > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, o))); });
}
