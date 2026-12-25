// The WAM-4's roof equipment, underframe and trimount bogies (inWam4.ts draws the body), read
// from the photographs of 21319, 20652, 21219 and 21226 (assets/ir-wam4/SOURCES.md): deep cast side
// frames that belly down between the axles round a window with a coil spring, brake cylinders
// along their top, the louvred oil cooler and the equipment cases between the bogies, the
// resistor cages and the row of post insulators with its bar on the roof.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { coil } from "./cd163.ts";
import { rect, roundRect, singleArm, surfaceDecal, surfacePanel, sweepZ, type Place } from "./czElectricKit.ts";

/** Axles of a bogie (|x|): the outer gap 1.75 m, the inner 2.1 m, as on the WAP-4's trimount bogie. */
export const AXLES: readonly number[] = [7.15, 5.4, 3.3];
export const BOGIE_X = 5.25;
const WHEEL_R = 0.546;
/** The machine room's roof crown and its body's bottom edge. */
export const ROOM_ROOF = 3.52;
export const Y0 = 1.21;
const PANTO_X = 4.8;

// --- the roof --------------------------------------------------------------------------------

/** A brown post insulator with its sheds under a pale metal cap. */
function post(m: MeshBuilder, x: number, z: number, h: number): void {
  const y = ROOM_ROOF - 0.12;
  m.prism("insulator", ngon(6, 0.04, 0, x, z), y, ROOM_ROOF + h, false);
  for (const f of [0.26, 0.66]) m.loft("insulator", ngon(6, 0.045, 0, x, z), ROOM_ROOF + h * f, ngon(6, 0.095, 0, x, z), ROOM_ROOF + h * f + 0.06);
  m.prism("cap", ngon(6, 0.05, 0, x, z), ROOM_ROOF + h - 0.02, ROOM_ROOF + h + 0.05);
}

/** A resistor: banks of grids in an open frame on porcelain feet. */
function resistor(m: MeshBuilder, x0: number, x1: number): void {
  const y0 = ROOM_ROOF + 0.1, y1 = ROOM_ROOF + 0.5, w = 0.72;
  block(m, "cage", x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, -w + 0.04, w - 0.04);
  const n = 4;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    for (const s of [-1, 1]) block(m, "cageBar", x - 0.014, x + 0.014, y0, y1, ...side(s, w - 0.05, w));
    block(m, "cageBar", x - 0.014, x + 0.014, y1 - 0.04, y1 + 0.004, -w, w);
  }
  for (const s of [-1, 1]) {
    for (const y of [y0, y1 - 0.045]) block(m, "cageBar", x0 - 0.02, x1 + 0.02, y, y + 0.04, ...side(s, w - 0.03, w + 0.012));
    for (const x of [x0 + 0.1, x1 - 0.1]) m.prism("porcelain", ngon(4, 0.05, 0, x, s * (w - 0.14)), ROOM_ROOF - 0.04, y0 + 0.05, false);
  }
}

export function roofGear(m: MeshBuilder): void {
  m.scope("pantographs", () => {
    // the knees point to the middle, the collectors fold over the cabs' rear ends; the trailing one is raised
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        singleArm(m, { xc: e * PANTO_X, roofY: ROOM_ROOF, baseY: ROOM_ROOF + 0.3, h: e, raised: e < 0, lower: 1.35, upper: 1.95, armMat: "pantoArm", ownInsulators: true });
        for (const dx of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) {
          m.prism("insulator", ngon(5, 0.05, 0, e * PANTO_X + dx, z), ROOM_ROOF - 0.03, ROOM_ROOF + 0.3, false);
          m.prism("insulator", ngon(6, 0.095, 0, e * PANTO_X + dx, z), ROOM_ROOF + 0.09, ROOM_ROOF + 0.2);
        }
      });
  });
  m.scope("resistors", () => {
    m.scope("front", () => resistor(m, 2.35, 3.65));
    m.scope("rear", () => resistor(m, -1.75, 0.2));
  });
  m.scope("ventilator", () => {
    // the pale hatch with its slanting louvred end behind the front resistor
    const poly: Ring = [[2.2, ROOM_ROOF - 0.04], [2.2, ROOM_ROOF + 0.27], [1.0, ROOM_ROOF + 0.27], [0.62, ROOM_ROOF - 0.04]];
    sweepZ(m, "hatchGrey", poly, [-0.7, 0.7]);
    const k = Math.hypot(0.38, 0.31);
    const at: Place = (u, v, d) => [0.62 + 0.38 * v - (0.31 / k) * d, ROOM_ROOF - 0.04 + 0.31 * v + (0.38 / k) * d, u];
    surfaceDecal(m, "recess", at, [-0.6, 0.7, 0], [rect(-0.6, 0.2, 0.6, 0.94)], 0.006);
    surfaceDecal(m, "hatchGrey", at, [-0.6, 0.7, 0], [0.32, 0.5, 0.68, 0.86].map((v) => rect(-0.6, v - 0.04, 0.6, v + 0.04)), 0.014);
  });
  m.scope("circuit breaker", () => {
    block(m, "gear", -3.55, -2.45, ROOM_ROOF - 0.05, ROOM_ROOF + 0.09, -0.35, 0.35);
    m.prism("porcelain", ngon(8, 0.08, 0, -2.7, 0), ROOM_ROOF + 0.08, ROOM_ROOF + 0.48);
    for (let i = 0; i < 3; i++) m.prism("porcelain", ngon(10, 0.15, 0, -2.7, 0), ROOM_ROOF + 0.13 + i * 0.12, ROOM_ROOF + 0.18 + i * 0.12);
    m.rod("gear", [-3.45, ROOM_ROOF + 0.22, 0], [-3.0, ROOM_ROOF + 0.22, 0], 0.13, 8);
  });
  m.scope("high voltage line", () => {
    const z = -0.98, h = 0.44, y = ROOM_ROOF + h + 0.06;
    const xs: readonly number[] = [5.6, 4.1, 2.1, 0.55, -1.0, -2.4, -4.1, -5.6];
    for (const x of xs) post(m, x, z, h);
    for (let i = 1; i < xs.length; i++) m.rod("busBar", [xs[i - 1]!, y, z], [xs[i]!, y, z], 0.018, 5, i === 1 || i === xs.length - 1);
    for (const e of [-1, 1]) m.rod("busBar", [e * 5.4, y, z], [e * 5.4, ROOM_ROOF + 0.34, -0.45], 0.014, 5);
    m.rod("busBar", [-2.7, y - 0.03, z], [-2.7, ROOM_ROOF + 0.47, 0], 0.014, 5);
  });
}

// --- the underframe -------------------------------------------------------------------------------

export function underframe(m: MeshBuilder): void {
  m.scope("frame", () => block(m, "gearDark", -8.15, 8.15, 1.0, Y0 - 0.006, -1.3, 1.3));
  m.scope("transformer", () => block(m, "gearDark", -1.25, 1.5, 0.32, 1.01, -1.0, 1.0));
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right cases" : "left cases", () => {
      const out: Place = (u, y, d) => [u, y, s * (1.4 + d)];
      const n: Vec3 = [0, 0, s];
      m.scope("oil cooler", () => {
        block(m, "gear", 1.75, 2.45, 0.3, 0.98, ...side(s, 0.9, 1.33));
        for (let i = 0; i < 6; i++) sweepZ(m, "gearRust", [[1.78, 0.33 + i * 0.105], [2.42, 0.33 + i * 0.105], [2.42, 0.37 + i * 0.105], [1.78, 0.37 + i * 0.105]], side(s, 1.32, 1.42));
        for (const x of [1.75, 2.45]) block(m, "gearRust", x - 0.03, x + 0.03, 0.27, 1.0, ...side(s, 1.2, 1.43));
      });
      m.scope("equipment cases", () => {
        for (const [a, b] of [[0.18, 1.55], [-1.3, 0.1]] as const) {
          block(m, "gearRust", a, b, 0.28, 0.88, ...side(s, 0.9, 1.4));
          surfacePanel(m, "gear", out, n, rect(a + 0.08, 0.35, b - 0.08, 0.81), -0.01, 0.02);
          surfaceDecal(m, "recess", out, n, [rect((a + b) / 2 - 0.008, 0.36, (a + b) / 2 + 0.008, 0.8)], 0.024);
          for (const x of [a + 0.3, b - 0.3]) surfacePanel(m, "pipe", out, n, rect(x - 0.05, 0.6, x + 0.05, 0.64), 0.01, 0.045);
        }
      });
      // the frame's slanting stays over the cases, and the pipes
      m.scope("stays", () => {
        for (const x of [1.3, 0.75, -0.55, -1.1]) sweepZ(m, "gearRust", [[x - 0.28, 0.86], [x - 0.18, 0.86], [x + 0.22, Y0 + 0.02], [x + 0.1, Y0 + 0.02]], side(s, 1.305, 1.42));
        m.rod("pipe", [-2.2, 1.12, s * 1.46], [2.5, 1.12, s * 1.46], 0.024, 6);
        m.rod("pipe", [-1.5, 1.0, s * 1.45], [2.45, 1.0, s * 1.45], 0.018, 5);
        for (const x of [-2.15, -0.2, 1.65]) block(m, "gear", x - 0.02, x + 0.02, 1.08, Y0 + 0.02, ...side(s, 1.4, 1.5));
      });
      m.scope("reservoir", () => {
        m.rod("gear", [-2.15, 0.62, s * 1.14], [-1.42, 0.62, s * 1.14], 0.2, 10);
        for (const x of [-2.0, -1.58]) block(m, "gearDark", x - 0.03, x + 0.03, 0.7, 1.02, ...side(s, 1.08, 1.2));
      });
    });
}

// --- the bogies -----------------------------------------------------------------------------------

export function bogie(m: MeshBuilder, e: number): void {
  m.bogie(() => {
    const K = 16, R = WHEEL_R, ay = R * Math.cos(Math.PI / K);
    AXLES.forEach((a, i) =>
      m.scope("wheelset", () => {
        const x = e * a;
        const axle = ngon(6, 0.09, 0, x, ay);
        m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
        for (const s of [-1, 1]) {
          sweepZ(m, "tyre", ngon(K, R, Math.PI / K, x, ay), side(s, 0.665, 0.8));
          surfaceDecal(m, "wheel", (u, y, d) => [u, y, s * (0.8 + d)], [0, 0, s], [ngon(12, R * 0.8, 0, x, ay)], 0.004);
          m.scope("axle box", () => {
            block(m, "gearDark", x - 0.26, x + 0.26, 0.33, 0.84, ...side(s, 0.86, 1.12));
            // the big round cover between the frame's horns
            sweepZ(m, "barrel", ngon(8, 0.21, Math.PI / 8, x, ay), side(s, 1.11, 1.38));
            surfaceDecal(m, "pipe", (u, y, d) => [u, y, s * (1.38 + d)], [0, 0, s], [ngon(8, 0.14, Math.PI / 8, x, ay)], 0.005);
          });
        }
        const motor = ngon(6, 0.32, 0, x + e * (i === 0 ? -0.48 : 0.48), ay + 0.06);
        m.sweep("gearDark", "z", motor, -0.6, motor, 0.6);
      }));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        const poly = (mat: string, q: ReadonlyArray<readonly [number, number]>, a = 1.1, b = 1.29) => sweepZ(m, mat, q.map(([x, y]): [number, number] => [e * x, y]), side(s, a, b));
        // the top bar over the axle boxes, dropping to the headstocks
        poly("gearRust", [[2.72, 0.8], [7.72, 0.8], [7.72, 0.97], [2.72, 0.97]]);
        for (const [a, b] of [[7.44, 7.72], [2.72, 3.01]] as const) poly("gearRust", a > 5 ? [[a, 0.42], [b, 0.6], [b, 0.8], [a, 0.8]] : [[a, 0.6], [b, 0.42], [b, 0.8], [a, 0.8]]);
        // between two axles the casting bellies down to 0.27 m: two horns and a deep foot round the spring's window
        for (const [a, b] of [[AXLES[2]!, AXLES[1]!], [AXLES[1]!, AXLES[0]!]] as const) {
          const mid = (a + b) / 2, w = 0.24;
          poly("gearRust", [[a + 0.27, 0.81], [a + 0.28, 0.6], [a + 0.35, 0.44], [a + 0.47, 0.33], [mid - w, 0.27], [mid - w, 0.81]]);
          poly("gearRust", [[mid + w, 0.81], [mid + w, 0.27], [b - 0.47, 0.33], [b - 0.35, 0.44], [b - 0.28, 0.6], [b - 0.27, 0.81]]);
          poly("gearRust", [[mid - w, 0.27], [mid + w, 0.27], [mid + w, 0.44], [mid - w, 0.44]], 1.1, 1.31);
          for (const k of [1, -1]) surfaceDecal(m, "recess", (u, y) => [u, y, s * 1.09], [0, 0, s * k], [rect(e * mid - w, 0.4, e * mid + w, 0.82)], 0);
          coil(m, "spring", e * mid, s * 1.2, 0.44, 0.8, 0.115, 2, 6);
          surfaceDecal(m, "recess", (u, y, d) => [u, y, s * (1.31 + d)], [0, 0, s], [roundRect(e * mid - 0.05, e * mid + 0.05, 0.31, 0.39, 0.03, 1)], 0.004);
        }
      }
      for (const a of [4.35, 6.28]) block(m, "gearDark", e * a - 0.16, e * a + 0.16, 0.6, 0.98, -1.12, 1.12);
      for (const a of [2.78, 7.66]) block(m, "gearDark", e * a - 0.05, e * a + 0.05, 0.5, 0.95, -1.09, 1.09);
      m.prism("gearDark", ngon(8, 0.45, 0, e * BOGIE_X, 0), 0.9, 1.01, false);
      m.cap("gearDark", ngon(8, 0.45, 0, e * BOGIE_X, 0), 0.9, false);
    });
    m.scope("brake gear", () => {
      for (const s of [-1, 1]) {
        // the brake cylinders lie along the frame's top
        for (const a of [AXLES[2]! - 0.1, AXLES[1]! - 0.15, AXLES[0]! + 0.1]) {
          m.rod("barrel", [e * (a - 0.2), 1.05, s * 1.24], [e * (a + 0.2), 1.05, s * 1.24], 0.14, 8);
          m.rod("gear", [e * (a - 0.42), 1.05, s * 1.24], [e * (a - 0.21), 1.05, s * 1.24], 0.04, 5, false);
        }
        m.rod("pipe", [e * 2.75, 0.89, s * 1.32], [e * 7.65, 0.89, s * 1.32], 0.018, 5);
        // the sand pipe's bracket and the cab's step at the outer end
        block(m, "gear", e * 7.86 - 0.02, e * 7.86 + 0.02, 0.34, 0.98, ...side(s, 1.26, 1.32));
        block(m, "gear", e * 8.1 - 0.02, e * 8.1 + 0.02, 0.34, 0.98, ...side(s, 1.26, 1.32));
        for (const y of [0.34, 0.62]) block(m, "gear", e * 7.98 - 0.14, e * 7.98 + 0.14, y, y + 0.03, ...side(s, 1.18, 1.36));
        block(m, "gearDark", e * 7.9 - 0.2, e * 7.9 + 0.2, 0.86, 0.95, ...side(s, 1.0, 1.28));
      }
    });
  });
}
