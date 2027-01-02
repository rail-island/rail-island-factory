// Under the floor of the JNR 24 series coaches (blueTrain24.ts): the TR217 air-spring bogie, the equipment boxes,
// reservoirs and the dining car's long strapped water tanks, the stirrups under the ends. Same coordinates as
// blueTrain24Body.ts; positions from the three-quarter photographs of OHaNe 25 118, OHaNeFu 25 301 and OShi 24 101.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import { block, side } from "./vehicleParts.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { coil, wheelsets } from "./traBlueCoachBody.ts";
import { FOOT, L, across, along, fan, slabX, type Along, type BlueTrainCar, type Span } from "./blueTrain24Body.ts";

/** Bogie centres 14.15 m apart, wheelbase 2.1 m. */
export const BOGIES: readonly number[] = [L / 2 - 7.075, L / 2 + 7.075];
export const BASE = 2.1;

/** A flat plate facing side s at z. */
const plate = (m: MeshBuilder, mat: string, p: readonly Pt[], s: number, z: number): void => fan(m, mat, p.map(([x, y]): Vec3 => [x, y, s * z]), [0, 0, s]);
/** A prism across the car whose inner end is hidden: its walls and its outer face. */
function boss(m: MeshBuilder, mat: string, ring: Pt[], s: number, z0: number, z1: number): void {
  const [a, c] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, c, false);
  plate(m, mat, ring, s, z1);
}

/**
 * The TR217C, measured side-on (photo-jnr-truck-tr217c.jpg, 365 px/m): a deep fabricated arm over each axle with a
 * round hole, its winged guides running down both sides of the axle box, and between the arms an open middle where the
 * low plank carries the air spring, the bolster's end, the booted damper and the levelling valve.
 */
export function tr217(m: MeshBuilder, xc: number): void {
  const h = BASE / 2, z0 = 0.97, z1 = 1.11, ay = 0.43 * Math.cos(Math.PI / 20);
  wheelsets(m, xc, BASE);
  m.scope("frame", () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      /** u: metres outward from the axle. */
      const x = (u: number) => xc + q * (h + u);
      across(m, "bogie", [[x(-0.63), 0.64], [x(0.5), 0.64], [x(0.5), 0.79], [x(0.2), 0.9], [x(-0.63), 0.9]], s, z0, z1);
      // the guides: broad under the arm, curving in to the legs beside the axle box
      for (const k of [-1, 1]) {
        const g = (u: number) => x(k * u);
        across(m, "bogie", [[g(0.1), 0.64], [g(0.1), 0.45], [g(0.19), 0.45], [g(0.24), 0.53], [g(0.34), 0.64]], s, z0 + 0.02, z1);
        across(m, "bogie", [[g(0.1), 0.45], [g(0.1), 0.17], [g(0.175), 0.17], [g(0.19), 0.45]], s, z0 + 0.02, z1);
        // the flange along the wing's edge
        plate(m, "btFlange", [[g(0.155), 0.17], [g(0.175), 0.17], [g(0.19), 0.45], [g(0.165), 0.45]], s, z1 + 0.004);
        plate(m, "btFlange", [[g(0.165), 0.45], [g(0.19), 0.45], [g(0.34), 0.64], [g(0.305), 0.64]], s, z1 + 0.004);
      }
      across(m, "bogie", [[x(-0.63), 0.64], [x(0.5), 0.64], [x(0.5), 0.665], [x(-0.63), 0.665]], s, z1, z1 + 0.035);
      across(m, "bogie", [[x(-0.1), 0.18], [x(0.1), 0.18], [x(0.1), 0.26], [x(-0.1), 0.26]], s, z0 + 0.03, z1 - 0.01);
      plate(m, "btHole", ngon(10, 0.048, 0, x(0), 0.765), s, z1 + 0.004);
      plate(m, "btFlange", [[x(0.27), 0.69], [x(0.4), 0.69], [x(0.4), 0.76], [x(0.27), 0.76]], s, z1 + 0.004);
      // the end beam and the transom at the middle
      block(m, "bogie", Math.min(x(0.43), x(0.5)), Math.max(x(0.43), x(0.5)), 0.66, 0.78, ...side(s, 0, z0));
      block(m, "bogie", Math.min(x(-0.63), x(-0.53)), Math.max(x(-0.63), x(-0.53)), 0.56, 0.88, ...side(s, 0, z0));
      // the brake block hung at the end of the arm
      m.rod("steelDark", [x(0.52), 0.74, s * 1.0], [x(0.5), 0.33, s * 1.0], 0.025, 5, false);
      across(m, "steelDark", [[x(0.44), 0.26], [x(0.53), 0.28], [x(0.55), 0.46], [x(0.46), 0.5]], s, 0.69, 1.04);
      across(m, "steelDark", [[x(-0.44), 0.26], [x(-0.53), 0.28], [x(-0.55), 0.46], [x(-0.46), 0.5]], s, 0.69, 0.96);
    }
    block(m, "bogie", xc - 0.43, xc + 0.43, 0.62, 0.84, -0.9, -0.76);
    block(m, "bogie", xc - 0.43, xc + 0.43, 0.62, 0.84, 0.76, 0.9);
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      const x = xc + q * h;
      boss(m, "bogie", ngon(8, 0.145, Math.PI / 8, x, ay), s, 0.9, 1.12);
      boss(m, "caseGrey", ngon(12, 0.1, Math.PI / 12, x, ay), s, 1.12, 1.19);
      plate(m, "btFlange", ngon(6, 0.03, 0, x, ay), s, 1.193);
      coil(m, x, s * 1.02, 0.12, 0.55, 0.65, 1);
      for (const k of [-1, 1]) boss(m, "btFlange", [[x + k * 0.115, 0.36], [x + k * 0.15, 0.36], [x + k * 0.15, 0.48], [x + k * 0.115, 0.48]], s, z1, z1 + 0.05);
    }
  });
  m.scope("bolster", () => {
    for (const s of [-1, 1]) {
      // the plank on its hangers, the air spring on it, the bolster's end over that and its post up to the body
      block(m, "bogie", xc - 0.49, xc + 0.49, 0.125, 0.235, ...side(s, 0.72, 1.17));
      for (const q of [-1, 1]) block(m, "steelDark", xc + q * 0.4 - 0.03, xc + q * 0.4 + 0.03, 0.235, 0.9, ...side(s, 0.99, 1.06));
      const g = (r: number) => ngon(12, r, 0, xc, s * 0.95);
      m.scope("air spring", () => {
        m.loft("btAirSpring", g(0.19), 0.235, g(0.225), 0.275, false);
        m.loft("btAirSpring", g(0.225), 0.275, g(0.215), 0.34, false);
      });
      m.loft("btBolster", g(0.215), 0.34, g(0.215), 0.41);
      m.loft("btBolster", g(0.17), 0.41, g(0.15), 0.6);
      block(m, "btBolster", xc - 0.13, xc + 0.13, 0.6, 0.72, ...side(s, 0.8, 1.1));
      m.loft("btBolster", ngon(8, 0.1, 0, xc + 0.01, s * 1.0), 0.72, ngon(8, 0.13, 0, xc + 0.01, s * 1.0), 0.87);
      block(m, "bogie", xc - 0.21, xc + 0.23, 0.87, FOOT + 0.004, ...side(s, 0.9, 1.12));
    }
    block(m, "bogie", xc - 0.12, xc + 0.12, 0.42, 0.585, -0.9, 0.9);
  });
  m.scope("damper and levelling gear", () => {
    for (const s of [-1, 1]) {
      const c = (r: number) => ngon(6, r, 0, xc - 0.285, s * 1.14);
      m.loft("btBoot", c(0.056), 0.53, c(0.072), 0.56, false);
      m.loft("btBoot", c(0.072), 0.56, c(0.062), 0.59, false);
      m.loft("btBoot", c(0.062), 0.59, c(0.062), 0.76, false);
      m.loft("steelDark", c(0.05), 0.33, c(0.056), 0.53, false);
      m.loft("steelDark", c(0.03), 0.78, c(0.022), 0.83);
      block(m, "bogie", xc - 0.38, xc - 0.19, 0.235, 0.33, ...side(s, 1.07, 1.19));
      block(m, "bogie", xc - 0.37, xc - 0.2, 0.755, 0.785, ...side(s, 1.0, 1.2));
      // the valve box and its lever, the bright guard posts
      block(m, "caseGrey", xc + 0.01, xc + 0.23, 0.6, 0.76, ...side(s, 1.12, 1.19));
      m.rod("btFlange", [xc + 0.1, 0.67, s * 1.2], [xc + 0.27, 0.72, s * 1.2], 0.014, 4);
      m.rod("btFlange", [xc + 0.27, 0.72, s * 1.2], [xc + 0.27, 0.34, s * 1.2], 0.016, 4);
      block(m, "btBolster", xc + 0.35, xc + 0.39, 0.24, 0.73, ...side(s, 1.1, 1.16));
      block(m, "btBright", xc + 0.35, xc + 0.39, 0.73, 0.755, ...side(s, 1.1, 1.16));
      for (const u of [-0.17, -0.11]) block(m, "btBright", xc + u - 0.016, xc + u + 0.016, 0.34, 0.56, ...side(s, 1.17, 1.195));
      // the brake pipe coming down beside the far arm
      const pipe = [[0.47, 1.0], [0.47, 0.62], [0.44, 0.53], [0.37, 0.5]] as const;
      for (let k = 0; k + 1 < pipe.length; k++) m.rod("pipe", [xc + pipe[k]![0], pipe[k]![1], s * 1.15], [xc + pipe[k + 1]![0], pipe[k + 1]![1], s * 1.15], 0.022, 5, false);
    }
  });
}

/** A box: side (+1 the +Z side), d span, heights, |z| span, doors across its face. */
interface Case { s: number; d: Span; y: number; z: Span; lids: number }
/** A reservoir along the car: side, d span, radius, centre height and |z|, its strap positions. */
interface Tank { s: number; d: Span; r: number; y: number; z: number; straps: readonly number[]; mat: string }
const EQUIPMENT: Record<BlueTrainCar, { cases: readonly Case[]; tanks: readonly Tank[] }> = {
  sleeper: {
    // the berth side (-Z) of 118, the corridor side of 301
    cases: [
      { s: -1, d: [5.7, 6.32], y: 0.46, z: [0.45, 1.2], lids: 1 }, { s: -1, d: [6.44, 7.07], y: 0.5, z: [0.5, 1.16], lids: 1 }, { s: -1, d: [7.47, 8.22], y: 0.36, z: [0.4, 1.2], lids: 2 },
      { s: 1, d: [8.36, 8.85], y: 0.44, z: [0.5, 1.16], lids: 1 }, { s: 1, d: [9.32, 10.18], y: 0.4, z: [0.4, 1.2], lids: 1 }, { s: 1, d: [10.9, 11.15], y: 0.5, z: [0.5, 1.1], lids: 1 },
    ],
    tanks: [
      { s: -1, d: [9.35, 10.65], r: 0.2, y: 0.7, z: 0.85, straps: [9.65, 10.35], mat: "btUnder" }, { s: 1, d: [11.23, 14.2], r: 0.33, y: 0.63, z: 0.8, straps: [11.9, 12.8, 13.65], mat: "btTank" },
    ],
  },
  dining: {
    cases: [1, -1].flatMap((s): Case[] => [
      { s, d: [5.3, 6.45], y: 0.4, z: [0.3, 1.2], lids: 1 }, { s, d: [6.56, 7.4], y: 0.5, z: [0.4, 1.16], lids: 1 }, { s, d: [7.52, 8.4], y: 0.33, z: [0.35, 1.18], lids: 2 }, { s, d: [8.48, 9.25], y: 0.46, z: [0.45, 1.16], lids: 1 },
    ]),
    tanks: [1, -1].flatMap((s): Tank[] => [
      { s, d: [9.45, 10.85], r: 0.2, y: 0.74, z: 0.9, straps: [9.8, 10.5], mat: "btUnder" },
      { s, d: [11.45, 15.3], r: 0.355, y: 0.63, z: 0.8, straps: [12.3, 13.35, 14.4], mat: "btTank" },
    ]),
  },
};

export function underfloor(m: MeshBuilder, X: Along, u: BlueTrainCar): void {
  m.scope("frame", () => {
    for (const s of [1, -1]) slabX(m, "under", X, u === "sleeper" ? 1.3 : 0.3, L - 0.3, 0.86, FOOT + 0.004, s * 0.2, s * 0.32);
    for (const d of [5.1, 6.38, 7.3, 8.35, 9.3, 10.95, 13.9]) slabX(m, "under", X, d, d + 0.08, 0.9, FOOT + 0.004, -1.28, 1.28);
  });
  const g = EQUIPMENT[u];
  m.scope("cases", () => {
    for (const c of g.cases) {
      const [a, e] = c.d, [z0, z1] = c.z, top = 0.93;
      slabX(m, "btUnder", X, a, e, c.y, top, c.s * z0, c.s * z1);
      // hangers to the floor, the lid's edges and a latch
      for (const d of [a + 0.04, e - 0.1]) slabX(m, "under", X, d, d + 0.06, top, FOOT + 0.004, c.s * (z0 + 0.05), c.s * (z1 - 0.05));
      slabX(m, "btUnderLight", X, a + 0.03, e - 0.03, top - 0.05, top - 0.03, c.s * z1, c.s * (z1 + 0.012));
      for (let k = 0; k < c.lids; k++) {
        const h = (top - 0.07 - c.y) / c.lids, y = c.y + k * h;
        slabX(m, "btUnderLight", X, a + 0.04, e - 0.04, y + 0.025, y + h - 0.02, c.s * z1, c.s * (z1 + 0.014));
        slabX(m, "under", X, (a + e) / 2 - 0.03, (a + e) / 2 + 0.03, y + h - 0.1, y + h - 0.05, c.s * (z1 + 0.014), c.s * (z1 + 0.03));
      }
    }
  });
  m.scope("reservoirs", () => {
    for (const t of g.tanks) {
      const n = t.r > 0.3 ? 14 : 10, k = (f: number): Pt[] => ngon(n, t.r * f, Math.PI / n, t.s * t.z, t.y), cap = t.r * 0.35, [a, e] = t.d;
      m.sweep(t.mat, "x", k(1), X(a + cap), k(1), X(e - cap), false);
      for (const [p, q] of [[a, a + cap], [e, e - cap]] as const) {
        m.sweep(t.mat, "x", k(0.62), X(p), k(1), X(q), false);
        fan(m, t.mat, k(0.62).map(([z, y]): Vec3 => [X(p), y, z]), [X(p) - X(q), 0, 0]);
      }
      for (const d of t.straps) {
        const band = ngon(n, t.r + 0.007, Math.PI / n, t.s * t.z, t.y);
        m.sweep("btUnderLight", "x", band, X(d), band, X(d + 0.06), false);
        slabX(m, "under", X, d + 0.01, d + 0.05, t.y + t.r * 0.7, FOOT + 0.004, t.s * (t.z - 0.06), t.s * (t.z + 0.06));
      }
    }
  });
  m.scope("toilet tank", () => {
    // between the far bogie and the end: the sleeper's toilets on the berth side, with the flush unit over the tank
    if (u !== "sleeper") return;
    for (const s of [-1]) {
      along(m, "btTankPale", ngon(10, 0.13, Math.PI / 10, s * 1.05, 0.5), X, 19.0, 19.72);
      slabX(m, "btUnder", X, 19.05, 19.6, 0.66, 0.84, s * 0.9, s * 1.2);
      for (const d of [19.1, 19.5]) slabX(m, "under", X, d, d + 0.05, 0.6, FOOT + 0.004, s * 1.0, s * 1.08);
    }
  });
  m.scope("stirrups", () => {
    for (const s of [1, -1]) for (const near of [true, false]) {
      const at = (d: number) => X(near ? d : L - d), z = s * 1.27, top = near && u === "sleeper" ? 0.95 : FOOT + 0.01;
      for (const [d0, y0, d1, y1] of [[0.11, top, 0.11, 0.47], [0.11, 0.47, 0.44, 0.47], [0.44, 0.47, 0.44, 0.56], [0.44, 0.56, 0.3, 0.72], [0.3, 0.72, 0.3, top]] as const) m.rod("btStirrup", [at(d0), y0, z], [at(d1), y1, z], 0.014, 5, false);
      // the air cock beside it
      m.rod("steelDark", [at(0.58), top, s * 1.1], [at(0.62), 0.55, s * 1.1], 0.03, 5, false);
      across(m, "caseGrey", ngon(8, 0.075, 0, at(0.66), 0.5), s, 0.98, 1.18);
    }
  });
  // the ladder under the dining car's kitchen door, ahead of the bogie
  if (u === "dining") m.scope("kitchen ladder", () => {
    for (const s of [1, -1]) {
      for (const d of [1.1, 1.37]) m.rod("btStirrup", [X(d), 0.42, s * 1.28], [X(d), FOOT + 0.01, s * 1.28], 0.015, 5);
      for (const y of [0.44, 0.78]) m.rod("btStirrup", [X(1.1), y, s * 1.28], [X(1.37), y, s * 1.28], 0.015, 5);
    }
  });
}
