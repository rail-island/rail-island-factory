// Under the Chu-Kuang cars (traChuKuang.ts): the TR-52 bogie -- a frame low between the wheels and high over
// the axle boxes, chevron rubbers, trailing arms and one big air spring -- the older TR-50 with a pair of coil
// springs to every axle box, and each car's tanks and boxes. Measured on the photographs of 35FPK10525,
// 40FP10037 and a TR-52 close up (assets/tra-chu-kuang/SOURCES.md).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Car } from "./dmuKit.ts";
import { blockX } from "./emuParts.ts";
import { coil } from "./cd163.ts";
import { BODY } from "./traChuKuangSkin.ts";

/** The bogie centres from each body end, and the wheel. */
export const BOGIE_AT = 2.66;
const WHEEL = 0.43, AY = WHEEL * Math.cos(Math.PI / 24);
/** Half the wheelbase of the two bogies. */
export const HALF_BASE = { tr52: 1.27, tr50: 1.1 };

type Ring2 = Array<[number, number]>;
const circle = (n: number, r: number, x: number, y: number): Ring2 => ngon(n, r, Math.PI / n, x, y).map((p): [number, number] => [p[0], p[1]]);
const sideZ = (s: number, z0: number, z1: number): [number, number] => (s > 0 ? [z0, z1] : [-z1, -z0]);

export function tr52(car: Car, x: number): void {
  const m = car.m, a = HALF_BASE.tr52;
  m.bogie(() => {
    for (const e of [-1, 1]) m.scope("wheelset", () => car.c.wheelset(x + e * a, WHEEL));
    for (const s of [-1, 1]) {
      const plate = (mat: string, p: Ring2, z0: number, z1: number): void => { const z = sideZ(s, z0, z1); m.sweep(mat, "z", p, z[0], p, z[1]); };
      m.scope("frame", () => {
        plate("bogieGrey", [[x - 0.68, 0.49], [x + 0.68, 0.49], [x + 0.6, 0.68], [x - 0.6, 0.68]], 0.92, 1.12);
        for (const e of [-1, 1]) {
          plate("bogieGrey", [[x + e * 0.68, 0.49], [x + e * 0.8, 0.52], [x + e * 1.04, 0.76], [x + e * 1.0, 0.885], [x + e * 0.92, 0.885], [x + e * 0.6, 0.68]], 0.92, 1.12);
          plate("bogieGrey", [[x + e * 1.0, 0.77], [x + e * 1.55, 0.78], [x + e * 1.55, 0.85], [x + e * 1.4, 0.885], [x + e * 0.98, 0.885]], 0.92, 1.12);
        }
      });
      m.scope("axle boxes", () => {
        for (const e of [-1, 1]) {
          const c = x + e * a;
          // the arm: a round box, a slotted link to its pivot under the frame, a foot out to the damper
          plate("bogieGrey", [[c - e * 0.06, 0.53], [c - e * 0.52, 0.55], [c - e * 0.52, 0.5], [c - e * 0.1, 0.48]], 0.98, 1.08);
          plate("bogieGrey", [[c - e * 0.08, 0.4], [c - e * 0.52, 0.42], [c - e * 0.52, 0.37], [c - e * 0.08, 0.345]], 0.98, 1.08);
          plate("bogieGrey", circle(7, 0.1, c - e * 0.52, 0.46), 0.96, 1.1);
          plate("bogieGrey", [[c + e * 0.02, 0.56], [c + e * 0.2, 0.44], [c + e * 0.5, 0.335], [c + e * 0.5, 0.31], [c + e * 0.02, 0.32]], 0.99, 1.07);
          plate("boxGrey", circle(12, 0.135, c, AY), 1.0, 1.15);
          plate("bogieGrey", circle(10, 0.095, c, AY), 1.148, 1.172);
          // the rubber chevrons under the frame's high end
          for (let k = 0; k < 3; k++) blockX(m, k === 1 ? "bogieGrey" : "rubber", c - 0.2 + k * 0.02, c + 0.2 - k * 0.02, 0.73 - k * 0.045, 0.768 - k * 0.045, ...sideZ(s, 0.94, 1.09));
          blockX(m, "bogieGrey", c - 0.13, c + 0.13, 0.55, 0.642, ...sideZ(s, 0.95, 1.08));
        }
      });
      m.scope("air spring", () => {
        const z = s * 0.9;
        m.loft("airRubber", ngon(12, 0.33, 0, x, z), 0.735, ngon(12, 0.4, 0, x, z), 0.79, false); m.loft("airRubber", ngon(12, 0.4, 0, x, z), 0.79, ngon(12, 0.4, 0, x, z), 0.885, false); m.loft("airRubber", ngon(12, 0.4, 0, x, z), 0.885, ngon(12, 0.33, 0, x, z), 0.94, true);
        m.cap("airRubber", ngon(12, 0.33, 0, x, z), 0.735, false);
        m.prism("bogieGrey", ngon(10, 0.42, 0, x, z), 0.7, 0.722); m.cap("bogieGrey", ngon(10, 0.42, 0, x, z), 0.7, false); m.prism("bogieGrey", ngon(8, 0.2, 0, x, z), 0.65, 0.74, false);
        blockX(m, "bogieGrey", x - 0.42, x + 0.42, 0.945, 1.0, ...sideZ(s, 0.55, 1.2));
      });
      m.scope("dampers", () => {
        for (const e of [-1, 1]) {
          const d = x + e * (a + 0.36);
          m.prism("boxGrey", ngon(8, 0.045, 0, d, s * 1.1), 0.56, 0.9); m.cap("boxGrey", ngon(8, 0.045, 0, d, s * 1.1), 0.56, false); m.prism("bogieGrey", ngon(6, 0.03, 0, d, s * 1.1), 0.33, 0.56, false); m.cap("bogieGrey", ngon(6, 0.03, 0, d, s * 1.1), 0.33, false);
          blockX(m, "bogieGrey", d - 0.06, d + 0.06, 0.8, 0.84, ...sideZ(s, 1.0, 1.16));
        }
        m.rod("bogieGrey", [x + 0.62, 0.62, s * 1.16], [x + 0.62, 0.98, s * 1.16], 0.03, 6);
        m.rod("hose", [x - 0.62, 1.05, s * 1.15], [x - 0.5, 0.75, s * 1.17], 0.012, 5); m.rod("hose", [x - 0.5, 0.75, s * 1.17], [x - 0.75, 0.52, s * 1.14], 0.012, 5);
      });
      m.scope("brakes", () => { for (const e of [-1, 1]) blockX(m, "caseDark", x + e * (a - 0.62) - 0.09, x + e * (a - 0.62) + 0.09, 0.27, 0.47, ...sideZ(s, 0.6, 0.84)); });
    }
    m.scope("bolster", () => blockX(m, "bogieGrey", x - 0.28, x + 0.28, 0.46, 0.7, -0.93, 0.93));
  });
}

export function tr50(car: Car, x: number): void {
  const m = car.m, a = HALF_BASE.tr50;
  m.bogie(() => {
    for (const e of [-1, 1]) m.scope("wheelset", () => car.c.wheelset(x + e * a, WHEEL));
    for (const s of [-1, 1]) {
      const plate = (mat: string, p: Ring2, z0: number, z1: number): void => { const z = sideZ(s, z0, z1); m.sweep(mat, "z", p, z[0], p, z[1]); };
      m.scope("frame", () => {
        // dipped between the wheels, behind the bolster's cradle
        plate("bogieGrey", [[x - 0.4, 0.33], [x + 0.4, 0.33], [x + 0.5, 0.56], [x - 0.5, 0.56]], 0.84, 0.96);
        for (const e of [-1, 1]) {
          plate("bogieGrey", [[x + e * 0.4, 0.33], [x + e * 0.52, 0.38], [x + e * 0.78, 0.7], [x + e * 0.78, 0.86], [x + e * 0.7, 0.86], [x + e * 0.5, 0.56]], 0.84, 0.96);
          plate("bogieGrey", [[x + e * 0.76, 0.75], [x + e * 1.62, 0.75], [x + e * 1.62, 0.84], [x + e * 1.5, 0.86], [x + e * 0.76, 0.86]], 0.84, 1.12);
        }
      });
      m.scope("axle boxes", () => {
        for (const e of [-1, 1]) {
          const c = x + e * a;
          // a cradle under the box carrying a coil at each side
          plate("bogieGrey", [[c - 0.4, 0.4], [c - 0.34, 0.33], [c - 0.12, 0.26], [c + 0.12, 0.26], [c + 0.34, 0.33], [c + 0.4, 0.4]], 0.93, 1.09);
          plate("boxGrey", [[c - 0.15, 0.38], [c + 0.15, 0.38], [c + 0.15, 0.53], [c + 0.09, 0.61], [c - 0.09, 0.61], [c - 0.15, 0.53]], 0.92, 1.12);
          plate("boxGrey", circle(12, 0.1, c, AY), 1.12, 1.16);
          for (const d of [-0.27, 0.27]) { coil(m, "springGrey", c + d, s * 1.01, 0.4, 0.75, 0.115, 2, 7); m.rod("bogieGrey", [c + d * 1.6, 0.3, s * 1.03], [c + d * 1.6, 0.8, s * 1.03], 0.022, 5); }
        }
      });
      m.scope("bolster cradle", () => {
        blockX(m, "boxGrey", x - 0.28, x + 0.24, 0.63, 0.87, ...sideZ(s, 1.02, 1.2)); blockX(m, "bogieGrey", x - 0.24, x + 0.2, 0.66, 0.84, ...sideZ(s, 1.2, 1.206));
        for (const [y, w] of [[0.78, 0.17], [0.71, 0.12]] as const) blockX(m, "whiteWorn", x - 0.02 - w, x - 0.02 + w, y, y + 0.018, ...sideZ(s, 1.206, 1.209));
        // the swing hanger to one side, and the rod along the cradle's foot
        plate("boxGrey", [[x + 0.52, 0.46], [x + 0.66, 0.46], [x + 0.76, 0.98], [x + 0.42, 0.98]], 1.0, 1.16);
        plate("bogieGrey", [[x - 0.52, 0.42], [x - 0.34, 0.42], [x - 0.3, 0.62], [x - 0.5, 0.62]], 0.98, 1.14);
        blockX(m, "boxGrey", x - 0.4, x + 0.6, 0.45, 0.51, ...sideZ(s, 1.03, 1.11));
        for (const d of [-0.16, 0.16]) coil(m, "springGrey", x + d, s * 0.98, 0.5, 0.632, 0.11, 1, 6);
        blockX(m, "bogieGrey", x - 0.75, x + 0.75, 0.93, 1.0, ...sideZ(s, 0.7, 1.12));
      });
      m.scope("brakes", () => { for (const e of [-1, 1]) blockX(m, "caseDark", x + e * (a - 0.6) - 0.08, x + e * (a - 0.6) + 0.08, 0.27, 0.47, ...sideZ(s, 0.6, 0.8)); });
    }
    m.scope("bolster", () => blockX(m, "bogieGrey", x - 0.25, x + 0.25, 0.4, 0.64, -0.9, 0.9));
  });
}

// ---------------------------------------------------------------------------
// tanks and boxes, u from the reader's left on side s

export type Gear =
  | { kind: "box"; u: readonly [number, number]; y: readonly [number, number]; mat: string; doors: number }
  | { kind: "tank"; u: readonly [number, number]; y: number; r: number; z: number; mat: string }
  | { kind: "across"; u: number; y: number; r: number }
  | { kind: "frame"; u: readonly [number, number]; y: readonly [number, number] };

export function gear(m: MeshBuilder, s: number, sole: number, list: readonly Gear[]): void {
  const X = (u: number): number => s * (u - BODY / 2);
  for (const g of list) {
    if (g.kind === "box") m.scope("case", () => {
      const [a, b] = g.u, [y0, y1] = g.y, z0 = 0.5, z1 = 1.3;
      blockX(m, g.mat, X(a), X(b), y0, y1, ...sideZ(s, z0, z1));
      for (const u of [a + 0.12, b - 0.12]) blockX(m, "underframe", X(u - 0.02), X(u + 0.02), y1 - 0.02, sole, ...sideZ(s, 1.1, 1.24));
      const T = (mat: string, u0: number, u1: number, v0: number, v1: number, o: number): void => blockX(m, mat, X(u0), X(u1), v0, v1, ...sideZ(s, z1 - 0.004, z1 + o));
      for (let k = 0; k < g.doors; k++) {
        const w = (b - a) / g.doors, p = a + k * w, mid = p + w / 2;
        if (k > 0) T("caseDark", p - 0.012, p + 0.012, y0 + 0.01, y1 - 0.02, 0.006);
        for (const u of [p + w * 0.18, p + w * 0.82]) T("caseDark", u - 0.045, u + 0.045, y0 + 0.03, y0 + 0.06, 0.012);
        T("whiteWorn", mid - 0.06, mid + 0.06, y1 - 0.17, y1 - 0.14, 0.006);
        if (w > 0.9) T("caseDark", p + 0.02, p + w - 0.02, (y0 + y1) / 2 + 0.05, (y0 + y1) / 2 + 0.058, 0.005);
      }
    });
    else if (g.kind === "tank") m.scope("tank", () => {
      const [a, b] = g.u, x0 = Math.min(X(a), X(b)), x1 = Math.max(X(a), X(b)), z = s * g.z, c = circle(14, g.r, z, g.y), end = circle(14, g.r * 0.62, z, g.y);
      m.sweep(g.mat, "x", c, x0 + 0.07, c, x1 - 0.07, false); m.sweep(g.mat, "x", end, x0, c, x0 + 0.07); m.sweep(g.mat, "x", c, x1 - 0.07, end, x1);
      if (g.r > 0.14) for (const u of [a + 0.22, b - 0.22]) blockX(m, "caseDark", X(u - 0.02), X(u + 0.02), g.y, sole, z - g.r - 0.01, z + g.r + 0.01);
      else blockX(m, "caseDark", X((a + b) / 2 - 0.02), X((a + b) / 2 + 0.02), g.y, sole, z - 0.03, z + 0.03);
    });
    else if (g.kind === "across") m.scope("tank", () => {
      const c = circle(14, g.r, X(g.u), g.y), end = circle(14, g.r * 0.6, X(g.u), g.y), z = sideZ(s, 0.35, 1.2);
      m.sweep("tankPale", "z", c, z[0], c, z[1]); const f = s > 0 ? [z[1], z[1] + 0.06] : [z[0] - 0.06, z[0]];
      m.sweep("tankPale", "z", s > 0 ? c : end, f[0]!, s > 0 ? end : c, f[1]!);
      blockX(m, "caseDark", X(g.u) - 0.03, X(g.u) + 0.03, g.y, sole, ...sideZ(s, 0.8, 0.86));
    });
    else m.scope("hanger", () => {
      const [a, b] = g.u, [y0, y1] = g.y;
      for (const u of [a, b]) blockX(m, "caseGrey", X(u - 0.025), X(u + 0.025), y0, y1, ...sideZ(s, 1.12, 1.2));
      blockX(m, "caseGrey", X(a), X(b), y0, y0 + 0.05, ...sideZ(s, 1.125, 1.195)); blockX(m, "caseGrey", X(a), X(b), y0 + 0.14, y0 + 0.17, ...sideZ(s, 1.13, 1.19));
    });
  }
}

/** The frame's longitudinals between the bogies, and a pipe along each side. */
export function sills(m: MeshBuilder, sole: number): void {
  for (const s of [-1, 1]) { blockX(m, "underframe", -5.2, 5.2, sole - 0.14, sole - 0.005, ...sideZ(s, 0.85, 1.0)); m.rod("caseDark", [-4.6, sole - 0.09, s * 1.22], [4.6, sole - 0.09, s * 1.22], 0.028, 6); }
}
/** A step of rods and treads under a door: u0..u1, treads at the heights given, hung from y. */
export function stepLadder(m: MeshBuilder, s: number, u: readonly [number, number], y: number, treads: readonly number[]): void {
  const X = (d: number): number => s * (d - BODY / 2), low = treads[treads.length - 1]!;
  for (const d of [u[0], u[1]]) blockX(m, "stepGrey", X(d - 0.018), X(d + 0.018), low, y, ...sideZ(s, 1.3, 1.34));
  for (const t of treads) blockX(m, "stepGrey", X(u[0]), X(u[1]), t, t + 0.025, ...sideZ(s, 1.18, 1.42));
}
