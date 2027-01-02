// The roof and the running gear of one half of the FS E.656 (fsE656.ts): the diamond pantograph over the
// outer bogie with its tapered red lower arms and cross-braced upper ones, the resistor hoods toward the
// joint, and the two-axle bogies with a leaf spring hung under every axle box.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { insulator, rect, surfaceDecal, sweepZ } from "./czElectricKit.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { liftable } from "./liftable.ts";
import { block, side } from "./vehicleParts.ts";
import { CROWN, HALF_BASE, INNER, PIVOT, SILL, WHEEL_R } from "./fsE656Shape.ts";

const BASE = CROWN + 0.27, ARM = 1.58, HINGE = 0.32;

/** The diamond at `lift` (0 folded, 1 raised) over xc (the E.646's stands elsewhere, fsE646.ts): four thick lower arms, thin upper ones, a cross brace in each half. */
export function diamondAt(m: MeshBuilder, lift: number, xc = PIVOT): void {
  const rise = 0.2 + (RAIL_COLLECTOR_TOP - 0.05 - BASE - 0.2) * lift;
  const w = HINGE + Math.sqrt(ARM * ARM - (rise / 2) * (rise / 2)), top = BASE + rise, mid = BASE + rise / 2;
  const [ZB, ZK, ZT] = [0.46, 0.54, 0.46];
  m.scope("arms", () => {
    for (const k of [-1, 1]) {
      const upper = k > 0 ? "armRed" : "armDark";
      for (const s of [-1, 1]) {
        m.rod("armRed", [xc + k * HINGE, BASE, s * ZB], [xc + k * w, mid, s * ZK], 0.042, 6);
        m.rod(upper, [xc + k * w, mid, s * ZK], [xc + k * HINGE, top, s * ZT], 0.02, 5);
      }
      m.rod("armRed", [xc + k * w, mid, -ZK - 0.03], [xc + k * w, mid, ZK + 0.03], 0.03, 6);
      m.rod(upper, [xc + k * w, mid, -k * ZK], [xc + k * HINGE, top, k * ZT], 0.014, 4);
    }
  });
  m.scope("head", () => {
    for (const s of [-1, 1]) block(m, "armRed", xc - HINGE - 0.03, xc + HINGE + 0.03, top - 0.035, top - 0.001, s * ZT - 0.03, s * ZT + 0.03);
    for (const d of [-0.16, 0.16]) {
      block(m, "carbon", xc + d - 0.035, xc + d + 0.035, top, top + 0.05, -0.6, 0.6);
      for (const s of [-1, 1]) { m.rod("carbon", [xc + d, top + 0.025, s * 0.6], [xc + d, top - 0.03, s * 0.8], 0.024, 5); m.rod("carbon", [xc + d, top - 0.03, s * 0.8], [xc + d, top - 0.14, s * 0.92], 0.022, 5); }
    }
  });
}

export function e656Roof(m: MeshBuilder, raised: boolean): void {
  m.scope("pantograph", () => {
    m.scope("base", () => {
      for (const dx of [-0.62, 0.62]) for (const z of [-0.46, 0.46]) insulator(m, PIVOT + dx, z, CROWN - 0.01, BASE - 0.06);
      for (const z of [-0.46, 0.46]) block(m, "armRed", PIVOT - 0.8, PIVOT + 0.8, BASE - 0.06, BASE - 0.005, z - 0.035, z + 0.035);
      for (const d of [-HINGE, HINGE]) block(m, "armRed", PIVOT + d - 0.03, PIVOT + d + 0.03, BASE - 0.055, BASE + 0.015, -0.42, 0.42);
    });
    if (raised) liftable(m, "pantograph", (mm, lift) => diamondAt(mm, lift));
    else diamondAt(m, 0);
  });
  // the blower's box with its louvred side, then the long low hood under loose cover sheets
  m.scope("blower", () => {
    block(m, "roofBox", 2.9, 3.62, CROWN - 0.01, 4.2, -0.62, 0.62);
    for (const s of [-1, 1]) surfaceDecal(m, "grilleGap", (u, y, d) => [u, y, s * (0.62 + d)], [0, 0, s], [0, 1, 2, 3, 4].map((i) => rect(2.98, 3.88 + i * 0.056, 3.54, 3.905 + i * 0.056)), 0.004);
    surfaceDecal(m, "grilleGap", (u, y, d) => [3.62 + d, y, u], [1, 0, 0], [0, 1, 2, 3, 4].map((i) => rect(-0.52, 3.88 + i * 0.056, 0.52, 3.905 + i * 0.056)), 0.004);
  });
  m.scope("resistor hood", () => {
    block(m, "roofBoxDark", INNER + 0.05, 2.86, CROWN - 0.01, 4.0, -0.68, 0.68);
    for (const [a, b] of [[INNER + 0.02, 1.48], [1.54, 2.88]] as const) for (const s of [-1, 1]) {
      const sec: Ring = [[s * 0.04, 4.09], [s * 0.04, 4.06], [s * 0.84, 4.0], [s * 0.84, 4.03]];
      m.sweep("roofBox", "x", sec, a, sec, b);
    }
    for (const x of [0.5, 1.5, 2.6]) block(m, "roofBoxDark", x - 0.03, x + 0.03, 3.99, 4.065, -0.03, 0.03);
  });
  m.scope("cable", () => {
    for (const x of [2.75, 3.75]) insulator(m, x, 0.85, CROWN - 0.06, 4.02);
    m.rod("carbon", [2.75, 4.03, 0.85], [3.75, 4.03, 0.85], 0.014, 5);
    m.rod("carbon", [3.75, 4.03, 0.85], [PIVOT - 0.8, BASE - 0.03, 0.47], 0.014, 5);
  });
  // the hand rail along both edges, the two horns and the grey aerials on the cab
  m.scope("rails", () => {
    for (const s of [-1, 1]) {
      m.rod("roofRail", [3.2, 3.86, s * 1.12], [6.7, 3.86, s * 1.12], 0.018, 5);
      for (const x of [3.22, 4.1, 4.97, 5.84, 6.68]) block(m, "roofRail", x - 0.02, x + 0.02, 3.72, 3.86, s * 1.12 - 0.015, s * 1.12 + 0.015);
    }
  });
  m.scope("horns", () => {
    for (const s of [-1, 1]) {
      const y = 3.92, q = (r: number): Ring => ngon(8, r, 0, s * 0.2, y);
      m.sweep("carbon", "x", q(0.03), 7.62, q(0.035), 7.86);
      m.sweep("carbon", "x", q(0.035), 7.86, q(0.085), 8.02);
      block(m, "carbon", 7.68, 7.72, CROWN - 0.01, y, s * 0.2 - 0.02, s * 0.2 + 0.02);
      m.loft("aerial", ngon(8, 0.05, 0, 7.75, s * 0.64), CROWN - 0.05, ngon(8, 0.032, 0, 7.75, s * 0.64), 3.98);
    }
  });
}

const N = 20, AXLE_Y = WHEEL_R * Math.cos(Math.PI / N);

/** One bogie centred at xc: the outer ones and the middle one under the joint are alike. */
export function e656Bogie(m: MeshBuilder, xc: number): void {
  for (const e of [-1, 1]) {
    const x = xc + e * HALF_BASE;
    m.scope("wheelset", () => {
      m.rod("iron", [x, AXLE_Y, -1.0], [x, AXLE_Y, 1.0], 0.085, 6);
      for (const s of [-1, 1]) {
        sweepZ(m, "tread", ngon(N, WHEEL_R, Math.PI / N, x, AXLE_Y), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(16, WHEEL_R * 0.86, 0, x, AXLE_Y)], 0.004);
      }
    });
    m.scope("axle boxes", () => {
      for (const s of [-1, 1]) {
        block(m, "bogie", x - 0.2, x + 0.2, 0.44, 0.82, ...side(s, 0.86, 1.1));
        sweepZ(m, "iron", ngon(10, 0.15, 0, x, AXLE_Y), side(s, 1.1, 1.18));
        // the leaf spring hung under the box: the long leaf on top, each one below it shorter
        const L = 5;
        for (let i = 0; i < L; i++) block(m, i % 2 ? "leafDark" : "leaf", x - 0.56 + i * 0.1, x + 0.56 - i * 0.1, 0.405 - i * 0.036, 0.441 - i * 0.036, ...side(s, 0.99, 1.11));
        block(m, "iron", x - 0.045, x + 0.045, 0.2, 0.46, ...side(s, 0.97, 1.13));
        for (const d of [-0.52, 0.52]) m.rod("iron", [x + d, 0.42, s * 1.05], [x + d, 0.84, s * 1.05], 0.032, 6);
      }
    });
    m.scope("brakes", () => { for (const s of [-1, 1]) for (const d of [-0.7, 0.7]) block(m, "bogie", x + d - 0.05, x + d + 0.05, 0.36, 0.86, ...side(s, 0.67, 0.8)); });
    const motor = ngon(8, 0.34, Math.PI / 8, xc + e * 0.62, 0.68);
    m.sweep("iron", "z", motor, -0.62, motor, 0.62);
  }
  m.scope("frame", () => {
    const X = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]): [number, number] => [xc + u, y]);
    for (const s of [-1, 1]) {
      sweepZ(m, "bogie", X([[-1.98, 0.83], [1.98, 0.83], [1.98, 0.97], [-1.98, 0.97]]), side(s, 0.94, 1.12));
      sweepZ(m, "bogie", X([[-0.62, 0.55], [0.62, 0.55], [0.86, 0.84], [-0.86, 0.84]]), side(s, 0.95, 1.1));
      // the body's own leaf spring over the bogie's middle, its apex up
      for (let i = 0; i < 5; i++) block(m, i % 2 ? "leafDark" : "leaf", xc - 0.62 + i * 0.115, xc + 0.62 - i * 0.115, 0.6 + i * 0.05, 0.65 + i * 0.05, ...side(s, 1.12, 1.27));
      block(m, "iron", xc - 0.05, xc + 0.05, 0.56, 1.02, ...side(s, 1.1, 1.29));
      m.rod("bogie", [xc - 0.55, 0.5, s * 1.18], [xc - 0.55, 0.66, s * 1.18], 0.03, 5);
      m.rod("bogie", [xc + 0.55, 0.5, s * 1.18], [xc + 0.55, 0.66, s * 1.18], 0.03, 5);
    }
    for (const u of [-1.93, 1.93]) block(m, "bogie", xc + u - 0.05, xc + u + 0.05, 0.84, 0.96, -0.95, 0.95);
    block(m, "bogie", xc - 0.24, xc + 0.24, 0.6, 1.0, -0.95, 0.95);
  });
}

/** What hangs under the half: the centre sill, the cases between the bogies, reservoirs, the red cylinders and the sand boxes. */
export function e656Under(m: MeshBuilder): void {
  m.scope("sill", () => block(m, "under", INNER + 0.02, 7.6, 1.02, SILL + 0.01, -0.85, 0.85));
  for (const s of [-1, 1]) m.scope(s > 0 ? "right" : "left", () => {
    block(m, "case", 2.2, 3.0, 0.5, SILL + 0.005, ...side(s, 0.75, 1.36));
    surfaceDecal(m, "iron", (u, y, d) => [u, y, s * (1.36 + d)], [0, 0, s], [rect(2.27, 0.58, 2.58, 1.05), rect(2.63, 0.58, 2.94, 1.05)], 0.004);
    m.rod("redHose", [4.62, 1.02, s * 1.36], [5.08, 1.04, s * 1.36], 0.085, 8);
    m.rod("redHose", [4.62, 0.95, s * 1.36], [4.62, 1.13, s * 1.36], 0.07, 6);
    // the sand box ahead of the outer bogie on the left, the pipes along the foot
    if (s < 0) m.loft("case", [[7.5, s * 1.28], [8.05, s * 1.2], [8.05, s * 0.8], [7.5, s * 0.8]], 0.95, [[7.62, s * 1.12], [7.92, s * 1.1], [7.92, s * 0.85], [7.62, s * 0.85]], 0.58, true);
    m.rod("iron", [0.4, 1.09, s * 1.4], [6.4, 1.09, s * 1.4], 0.025, 5);
    const hose = (p: ReadonlyArray<readonly [number, number]>): void => { for (let i = 1; i < p.length; i++) m.rod("rubber", [p[i - 1]![0], p[i - 1]![1], s * 1.34], [p[i]![0], p[i]![1], s * 1.34], 0.024, 4); };
    hose([[1.1, 1.13], [1.05, 0.8], [0.85, 0.62], [0.65, 0.7]]);
    hose([[3.35, 1.13], [3.3, 0.8], [3.45, 0.62], [3.7, 0.75]]);
    hose([[6.95, 1.05], [6.9, 0.72], [6.7, 0.58], [6.5, 0.7]]);
  });
}
