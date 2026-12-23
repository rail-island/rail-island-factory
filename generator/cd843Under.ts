// What hangs below the floor of the CD 843 family (dmu843.ts), from the photographs listed in
// assets/cd-843/SOURCES.md: bogies 17.2 m apart (lettered on the cars) with a frame dropped between
// the axles, twin coil springs at every axle box, an air spring and dampers; the motor car's two power
// packs with their coolers and tanks, close along both sides; the trailers' boxes, air tanks and battery.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { coil } from "./cd163.ts";
import { FOOT_843 } from "./cd843Cab.ts";
import { block, side } from "./vehicleParts.ts";

type P3 = [number, number, number];
export const PIVOT_843 = 8.6, WHEELBASE_843 = 2.4, MOTOR_WHEEL = 0.46, TRAILER_WHEEL = 0.42;

/** A beam seen from the side, between an upper and a lower line of (x, y) at the same x, from z0 to z1. */
function beam(m: MeshBuilder, mat: string, rows: ReadonlyArray<readonly [x: number, lo: number, hi: number]>, z0: number, z1: number): void {
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [[xa, la, ha], [xb, lb, hb]] = [rows[i]!, rows[i + 1]!];
    for (const [z, n] of [[z0, -1], [z1, 1]] as const) quad([xa, la, z], [xb, lb, z], [xb, hb, z], [xa, ha, z], [0, 0, n]);
    quad([xa, ha, z0], [xb, hb, z0], [xb, hb, z1], [xa, ha, z1], [ha - hb, xb - xa, 0]);
    quad([xa, la, z0], [xb, lb, z0], [xb, lb, z1], [xa, la, z1], [lb - la, xa - xb, 0]);
  }
  for (const [r, n] of [[rows[0]!, -1], [rows[rows.length - 1]!, 1]] as const) quad([r[0], r[1], z0], [r[0], r[2], z0], [r[0], r[2], z1], [r[0], r[1], z1], [n, 0, 0]);
}

/** One bogie at x on wheels of radius r. */
function bogie(c: Coach, x: number, motor: boolean): void {
  const m = c.m;
  const r = motor ? MOTOR_WHEEL : TRAILER_WHEEL;
  const ay = r * Math.cos(Math.PI / 24), wb = WHEELBASE_843 / 2, top = FOOT_843 - 0.004;
  for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      beam(m, "bogieFrame", [[x - wb - 0.52, 0.61, 0.76], [x - wb - 0.44, 0.57, 0.8], [x - 0.68, 0.57, 0.8], [x - 0.44, 0.3, 0.57], [x + 0.44, 0.3, 0.57], [x + 0.68, 0.57, 0.8], [x + wb + 0.44, 0.57, 0.8], [x + wb + 0.52, 0.61, 0.76]], ...Z(0.93, 1.13));
      for (const d of [-wb, wb]) {
        const X = x + d;
        block(m, "bogieFrame", X - 0.15, X + 0.15, ay - 0.14, ay + 0.15, ...Z(0.83, 1.12));
        const cap = ngon(8, 0.125, Math.PI / 8, X, ay), [a, b] = Z(1.115, 1.18);
        m.sweep("axleBox", "z", cap, a, cap, b);
        // the box's wings, each under a coil spring
        block(m, "bogieFrame", X - 0.4, X + 0.4, ay - 0.2, ay - 0.13, ...Z(0.92, 1.12));
        for (const k of [-1, 1]) coil(m, "spring", X + k * 0.275, s * 1.03, ay - 0.135, 0.575, 0.092, 1, 6);
        // brake blocks inside the wheels' line
        block(m, "bogieFrame", X - Math.sign(d) * (r + 0.09) - 0.045, X - Math.sign(d) * (r + 0.09) + 0.045, 0.26, 0.6, ...Z(0.66, 0.81));
      }
      // the air spring in the dropped middle, a damper beside it and one along the frame
      m.slab("rubber", ngon(8, 0.21, Math.PI / 8, x, s * 1.02).map(([a, z]): P3 => [a, 0.565, z]), [0, 0.156, 0]);
      block(m, "bogieFrame", x - 0.3, x + 0.3, 0.72, top, ...Z(0.72, 1.2));
      m.rod("spring", [x + 0.34, 0.42, s * 1.17], [x + 0.34, 0.76, s * 1.17], 0.035, 4);
      m.rod("spring", [x - 1.0, 0.7, s * 1.18], [x - 0.3, 0.74, s * 1.18], 0.032, 4);
      m.rod("tank", [x - wb - 0.3, 0.83, s * 1.0], [x + wb + 0.3, 0.83, s * 1.0], 0.02, 4);
    }
    // the bolster, the plank under it and the end members close the frame
    block(m, "bogieFrame", x - 0.34, x + 0.34, 0.37, top - 0.02, -0.94, 0.94);
    block(m, "bogieFrame", x - 0.6, x + 0.6, 0.28, 0.36, -0.93, 0.93);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.49) - 0.05, x + k * (wb + 0.49) + 0.05, 0.6, 0.76, -0.94, 0.94);
  });
  if (motor)
    m.scope("traction motors", () => {
      for (const d of [-0.62, 0.62]) block(m, "engine", x + d - 0.26, x + d + 0.26, 0.2, 0.7, -0.6, 0.6);
    });
}

/** A box along the car on side s, its lower outer edge bevelled. */
function pod(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, zi: number, zo: number, bevel = 0.06): void {
  const r: Ring = ([[zi, y0], [zo - bevel, y0], [zo, y0 + bevel], [zo, y1], [zi, y1]] as Ring).map(([z, y]) => [s * z, y]);
  m.sweep(mat, "x", r, x0, r, x1);
}

/** A cooler: a leaning panel of vertical fins in a frame. */
function cooler(m: MeshBuilder, s: number, x0: number, x1: number): void {
  const r = (g: number): Ring => ([[0.74 + g, 0.24 - g / 5], [1.05 + g, 0.24 - g / 5], [1.33 + g, 0.798 - g / 5], [0.74 + g, 0.798 - g / 5]] as Ring).map(([z, y]) => [s * z, y]);
  m.sweep("tank", "x", r(0), x0, r(0), x1);
  const n = Math.round((x1 - x0) / 0.42);
  for (let i = 0; i <= n; i++) { const x = x0 + 0.02 + ((x1 - x0 - 0.08) * i) / n; m.sweep("engine", "x", r(0.025), x, r(0.025), x + 0.04); }
}

function ladder(m: MeshBuilder, s: number, x: number, w: number, y0: number): void {
  for (const d of [-w / 2, w / 2]) block(m, "underframe", x + d - 0.02, x + d + 0.02, y0, FOOT_843 - 0.004, ...side(s, 1.26, 1.36));
  for (const y of [y0, y0 + 0.25]) block(m, "yellow", x - w / 2 + 0.02, x + w / 2 - 0.02, y, y + 0.03, ...side(s, 1.2, 1.38));
}

function motorMachinery(m: MeshBuilder): void {
  // the two engines with their generators, side by side with everything they need
  for (const [i, x] of [-3.0, 1.4].entries())
    m.scope(`power pack ${i + 1}`, () => {
      block(m, "engine", x - 1.35, x + 1.35, 0.32, 0.8, -0.74, 0.74);
      block(m, "engine", x - 0.9, x + 0.7, 0.24, 0.32, -0.45, 0.45);
      for (const s of [-1, 1]) m.rod("exhaust", [x - 1.1, 0.4, s * 0.86], [x + 1.1, 0.4, s * 0.86], 0.07, 8);
    });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right boxes" : "left boxes", () => {
      cooler(m, s, -2.95, -0.85);
      pod(m, "tank", s, -4.55, -3.05, 0.28, 0.8, 0.75, 1.3, 0.2);
      pod(m, "engine", s, -0.75, 0.05, 0.27, 0.8, 0.75, 1.28);
      pod(m, "underframe", s, 0.15, 0.95, 0.34, 0.8, 0.75, 1.32);
      m.rod("tank", [1.05, 0.54, s * 1.08], [2.35, 0.54, s * 1.08], 0.22, 12);
      for (const x of [1.3, 2.05]) block(m, "underframe", x, x + 0.05, 0.6, 0.8, ...side(s, 0.98, 1.2));
      pod(m, "engine", s, 2.5, 3.25, 0.29, 0.8, 0.75, 1.27);
      // outside the doors, up to the bogies
      pod(m, "tank", s, 5.45, 6.5, 0.3, 0.8, 0.3, 1.28, 0.16);
      pod(m, "engine", s, -6.58, -6.03, 0.32, 0.8, 0.3, 1.25);
      m.rod("exhaust", [-5.9, 0.62, s * 0.7], [3.4, 0.62, s * 0.7], 0.035, 6);
      for (const x of [10.75, -11.15]) pod(m, "underframe", s, x, x + 0.4, 0.42, 0.8, 0.4, 1.2);
    });
  m.scope("rectifier", () => block(m, "engine", 4.0, 5.3, 0.38, 0.8, -0.7, 0.7));
}

function trailerMachinery(m: MeshBuilder): void {
  m.scope("equipment", () => {
    for (const s of [-1, 1]) {
      pod(m, "tank", s, -2.7, -1.35, 0.28, 0.79, 0.35, 1.27);
      pod(m, "engine", s, -1.25, -0.15, 0.34, 0.79, 0.35, 1.24);
      m.rod("tank", [0.0, 0.58, s * 1.02], [1.7, 0.58, s * 1.02], 0.19, 12);
      for (const x of [0.3, 1.35]) block(m, "underframe", x, x + 0.05, 0.6, 0.79, ...side(s, 0.92, 1.14));
      pod(m, "engine", s, 5.45, 6.3, 0.3, 0.79, 0.35, 1.26);
      pod(m, "underframe", s, -6.4, -5.55, 0.33, 0.79, 0.35, 1.24);
    }
  });
  m.scope("battery", () => {
    for (const s of [-1, 1]) {
      pod(m, "tank", s, 1.95, 3.75, 0.3, 0.79, 0.35, 1.3, 0.02);
      for (let k = 0; k < 5; k++) block(m, "engine", 2.0, 3.7, 0.36 + k * 0.08, 0.39 + k * 0.08, ...side(s, 1.29, 1.312));
      for (const x of [1.99, 2.84, 3.67]) block(m, "underframe", x, x + 0.04, 0.31, 0.785, ...side(s, 1.295, 1.32));
    }
  });
  m.scope("brake rigging", () => { for (const z of [-0.2, 0.2]) m.rod("underframe", [-6.4, 0.56, z], [6.4, 0.56, z], 0.025, 5); });
}

/** Bogies, floor frame and machinery; `cabs` the ends (+1, -1) with a driver's door on the reader's left side. */
export function under843(c: Coach, motor: boolean, cabs: readonly number[]): void {
  const m = c.m;
  m.scope("running gear", () => {
    for (const [i, x] of [-PIVOT_843, PIVOT_843].entries()) m.scope(`bogie ${i + 1}`, () => m.bogie(() => bogie(c, x, motor)));
  });
  m.scope("underframe", () => {
    m.scope("frame", () => {
      // the floor's cross frame, a hand lower than the sides' edge between the bogies
      block(m, "underframe", -6.6, 6.6, 0.76, FOOT_843 - 0.004, -1.36, 1.36);
      for (const e of [-1, 1]) {
        const [a, b] = [e * 10.55, e * 11.3].sort((p, q) => p - q) as [number, number];
        block(m, "underframe", a, b, 0.6, FOOT_843 - 0.004, -1.2, 1.2);
      }
    });
    if (motor) motorMachinery(m);
    else trailerMachinery(m);
  });
  m.scope("ladders", () => { for (const e of cabs) ladder(m, -e, e * 11.16, 0.42, 0.34); });
}
