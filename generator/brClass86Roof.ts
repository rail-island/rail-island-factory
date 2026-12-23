// The roof well of the British Rail Class 86 (brClass86.ts): the one pantograph over the -X end, its
// insulators, the circuit breaker and the box beside it, all standing on a floor below the roof's edge.
// Places solved from pairs of photographs (assets/br-class-86/SOURCES.md, "Measured on photographs").
//
// Metres, +X forward (the end away from the pantograph), +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { pushRod } from "./cd163.ts";
import { liftable } from "./liftable.ts";
import { RAIL_COLLECTOR_TOP } from "./collector.ts";
import { EDGE, WELL } from "./brClass86Body.ts";

export interface Class86RoofGear {
  /** The equipment of the 1980s, or that of the last years with the red cable and the air reservoir. */
  late: boolean;
}

/** The pantograph: its hinge, the arms' lengths, the head's x at every lift and its height folded. */
export const PANTOGRAPH = { hinge: [-4.0, 3.66], lower: 1.5, upper: 2.4, head: -4.905, folded: 3.8 } as const;

/** The knee and the head at `lift`: the knee points to the middle of the locomotive. */
function pose(lift: number): { knee: [number, number]; head: [number, number] } {
  const { hinge: [xh, yh], lower: a, upper: b, head: hx, folded } = PANTOGRAPH;
  const hy = folded + (RAIL_COLLECTOR_TOP - 0.07 - folded) * lift, dx = hx - xh, dy = hy - yh, d = Math.hypot(dx, dy);
  const along = (a * a - b * b + d * d) / (2 * d), across = Math.sqrt(Math.max(0, a * a - along * along));
  return { knee: [xh + (along * dx + across * dy) / d, yh + (along * dy - across * dx) / d], head: [hx, hy] };
}

function insulator(m: MeshBuilder, x: number, z: number, y1: number, y0: number = WELL.y, sheds = 3): void {
  // each shed a flat cone, one skin from the floor to the cap
  const h = (y1 - 0.025 - y0) / sheds, wide = ngon(6, 0.118, 0, x, z), core = ngon(6, 0.055, 0, x, z);
  for (let i = 0; i < sheds; i++) { const y = y0 + h * i; m.loft("insulator", core, y, wide, y + h * 0.4, false); m.loft("insulator", wide, y + h * 0.4, core, y + h, false); }
  m.prism("steel", ngon(4, 0.06, 0, x, z), y1 - 0.025, y1);
}

function pantographAt(m: MeshBuilder, lift: number): void {
  const { knee: [kx, ky], head: [hx, hy] } = pose(lift), [xh, yh] = PANTOGRAPH.hinge;
  m.scope("lower arm", () => {
    const shaft = ngon(8, 0.05, 0, xh, yh);
    m.sweep("pantograph", "z", shaft, -0.42, shaft, 0.42);
    m.rod("pantograph", [xh, yh, 0], [kx, ky, 0], 0.062, 8);
    pushRod(m, "pantograph", 0.02, [-4.72, 3.72], (l) => { const { knee: [x, y] } = pose(l); return [x + (xh - x) * 0.05, y + (yh - y) * 0.05]; }, lift);
  });
  m.scope("knee", () => { const q = ngon(8, 0.105, Math.PI / 8, kx, ky); m.sweep("pantograph", "z", q, -0.17, q, 0.17); });
  m.scope("upper arm", () => {
    // a braced frame: two tubes a side from the knee, spread toward the head
    const l = Math.hypot(hx - kx, hy - ky), t: [number, number] = [(hx - kx) / l, (hy - ky) / l], n: [number, number] = [t[1], -t[0]], up = n[1] < 0 ? 1 : -1;
    const P = (f: number, o: number, z: number): Vec3 => [kx + (hx - kx) * f - up * n[0] * o, ky + (hy - ky) * f - up * n[1] * o, z];
    const zAt = (f: number): number => 0.13 + 0.3 * f;
    for (const s of [-1, 1]) {
      m.rod("pantograph", P(0, 0.05, s * zAt(0)), P(1, 0, s * zAt(1)), 0.022, 5);
      m.rod("pantograph", P(0.02, -0.09, s * zAt(0)), P(0.94, -0.02, s * zAt(0.94)), 0.016, 4);
      m.rod("pantograph", P(0.34, -0.065, s * zAt(0.34)), P(0.62, 0.02, s * zAt(0.62)), 0.011, 4, false);
      m.rod("pantograph", P(0.36, 0.03, s * zAt(0.36)), P(0.64, 0.017, -s * zAt(0.64)), 0.011, 4, false);
    }
    for (const f of [0.35, 0.65, 0.98]) m.rod("pantograph", P(f, 0.02, -zAt(f)), P(f, 0.02, zAt(f)), 0.014, 4);
  });
  m.scope("head", () => {
    // two strips on a sprung frame with long drooping horns
    for (const s of [-1, 1]) block(m, "pantograph", hx - 0.17, hx + 0.17, hy - 0.01, hy + 0.02, ...side(s, 0.38, 0.46));
    for (const d of [-0.15, 0.15]) {
      const x = hx + d, bar = (y: number, h: number): Ring => [[x - 0.024, y], [x + 0.024, y], [x + 0.024, y + h], [x - 0.024, y + h]];
      block(m, "carbon", x - 0.028, x + 0.028, hy + 0.02, hy + 0.07, -0.55, 0.55);
      m.rod("pantograph", [x, hy - 0.045, -0.5], [x, hy - 0.045, 0.5], 0.01, 4);
      for (const s of [-1, 1]) {
        const steps: Array<[number, number]> = [[0.55, hy + 0.022], [0.74, hy + 0.002], [0.88, hy - 0.07], [0.95, hy - 0.17]];
        for (let i = 1; i < steps.length; i++) {
          const [[z0, y0], [z1, y1]] = [steps[i - 1]!, steps[i]!];
          m.sweep("pantograph", "z", bar(s > 0 ? y0 : y1, 0.038), s > 0 ? z0 : -z1, bar(s > 0 ? y1 : y0, 0.038), s > 0 ? z1 : -z0, i === 3);
        }
        m.rod("pantograph", [x, hy - 0.045, s * 0.5], [x, hy - 0.045 - 0.12, s * 0.9], 0.01, 4);
      }
    }
    for (const s of [-1, 1]) m.rod("pantograph", [hx - 0.15, hy - 0.15, s * 0.95], [hx + 0.15, hy - 0.15, s * 0.95], 0.012, 4);
  });
}

export function class86Roof(m: MeshBuilder, g: Class86RoofGear): void {
  m.scope("roof well", () => {
    const { y, foot, edge, end } = WELL;
    m.facets("well", [[-end, y, -foot], [end, y, -foot], [end, y, foot], [-end, y, -foot], [end, y, foot], [-end, y, foot]], [0, 1, 0]);
    for (const s of [-1, 1]) m.facets("wellWall", [[-end, y, s * foot], [end, y, s * foot], [end, EDGE, s * edge], [-end, y, s * foot], [end, EDGE, s * edge], [-end, EDGE, s * edge]], [0, 0.4, -s]);
  });
  m.scope("pantograph base", () => {
    for (const x of [-5.62, -3.32]) for (const z of [-0.45, 0.45]) insulator(m, x, z, 3.56);
    for (const s of [-1, 1]) block(m, "panBase", -5.75, -3.2, 3.56, 3.62, ...side(s, 0.41, 0.49));
    for (const x of [-5.62, -4.0, -3.32]) block(m, "panBase", x - 0.045, x + 0.045, 3.55, 3.61, -0.41, 0.41);
    for (const s of [-1, 1]) block(m, "panBase", -4.07, -3.93, 3.62, 3.72, ...side(s, 0.42, 0.47));
    // the raising motor beside the hinge
    m.sweep("panBase", "x", ngon(8, 0.09, 0, 0, 3.71), -5.05, ngon(8, 0.09, 0, 0, 3.71), -4.72);
    block(m, "panBase", -5.0, -4.78, 3.6, 3.66, -0.1, 0.1);
  });
  liftable(m, "pantograph", (mm, lift) => pantographAt(mm, lift));
  const cable = (mat: string, run: Vec3[], r = 0.016): void => { for (let i = 1; i < run.length; i++) m.rod(mat, run[i - 1]!, run[i]!, r, 3); };
  m.scope("air blast breaker", () => {
    // a porcelain lying on two posts, its head to the pantograph
    const X = (mat: string, x0: number, x1: number, r: number, y: number, z: number): void => { const q = ngon(8, r, 0, z, y); m.sweep(mat, "x", q, x0, q, x1); };
    const y = g.late ? 3.77 : 3.76, z = 0.08, [a, b] = g.late ? [-0.45, 0.62] : [0.3, 1.1];
    X("breaker", a, a + 0.28, 0.1, y, z);
    const n = 6, step = (b - a - 0.38) / n, q = (r: number): Ring => ngon(8, r, 0, z, y);
    for (let i = 0; i < n; i++) { const x = a + 0.28 + step * i; m.sweep("insulator", "x", q(0.05), x, q(0.09), x + step * 0.5, false); m.sweep("insulator", "x", q(0.09), x + step * 0.5, q(0.05), x + step, false); }
    X("breaker", b - 0.1, b, 0.075, y, z);
    for (const x of [a + 0.14, b - 0.05]) insulator(m, x, z, y - 0.07);
    insulator(m, g.late ? 1.08 : 1.52, z, g.late ? 3.8 : 3.82, WELL.y, 4);
    cable(g.late ? "cableRed" : "conductor", g.late ? [[b, y + 0.05, z], [0.85, 3.9, z], [1.08, 3.81, z], [1.35, 3.84, z]] : [[b, y + 0.05, z], [1.3, 3.86, z], [1.52, 3.83, z]]);
  });
  if (g.late) {
    m.scope("transformer switch", () => {
      block(m, "panBase", -1.55, -0.62, WELL.y, 3.72, -0.62, 0.3);
      m.prism("panBase", ngon(10, 0.2, 0, -1.05, -0.12), 3.72, 3.86);
    });
    // the row of insulators along the well's right edge carries the red cable
    m.scope("busbar", () => {
      const xs = [-5.0, -3.92, -2.67, -1.45, -0.2];
      for (const x of xs) insulator(m, x, 0.77, 3.67, WELL.y, 2);
      cable("cableRed", [[-5.0, 3.69, 0.77], [-4.4, 3.66, 0.77], [-3.92, 3.69, 0.77], [-3.3, 3.65, 0.77], [-2.67, 3.69, 0.77], [-2.05, 3.65, 0.77], [-1.45, 3.69, 0.77], [-0.8, 3.66, 0.77], [-0.2, 3.69, 0.77], [-0.35, 3.8, 0.4], [-0.35, 3.84, 0.14]]);
      cable("cableRed", [[-5.0, 3.69, 0.77], [-5.3, 3.68, 0.6], [-5.62, 3.59, 0.47]]);
    });
    m.scope("air reservoir", () => {
      const q = (r: number): Ring => ngon(10, r, 0, 0.72, 3.53);
      m.sweep("reservoir", "x", q(0.14), 4.05, q(0.14), 5.6);
      for (const x of [4.35, 5.25]) { m.sweep("panBase", "x", q(0.147), x, q(0.147), x + 0.04); block(m, "panBase", x - 0.02, x + 0.06, WELL.y, 3.42, 0.6, 0.84); }
      m.sweep("wornEnd", "x", q(0.1), 5.6, q(0.09), 5.625);
    });
  } else {
    m.scope("transformer switch", () => {
      // the long box with a flat lid beside the centre line
      block(m, "panBase", -1.75, 0.08, WELL.y, 3.8, -0.62, 0.12);
      block(m, "roofBox", -1.78, 0.11, 3.8, 3.84, -0.65, 0.15);
      for (const x of [-1.5, -0.2]) block(m, "panBase", x - 0.05, x + 0.05, 3.84, 3.88, -0.3, -0.2);
    });
    m.scope("busbar", () => {
      const xs = [-2.1, -3.2, -4.4, -5.5];
      for (const x of xs) insulator(m, x, -0.76, 3.58, WELL.y, 2);
      cable("conductor", [[-1.7, 3.62, -0.5], ...xs.map((x): Vec3 => [x, 3.595, -0.76])]);
    });
  }
}
