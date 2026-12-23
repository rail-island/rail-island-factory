// What hangs under the CSD M 296.1 / CD 853 / 854 (dmuM296.ts), read from the photographs of 854 032's two
// bogies square to the side (277 and 298 px/m, the wheelbase 2.4 m) and from 854 027: box frames 0.2 m deep
// close under the body, over each axle box a pair of coil springs on its winged arm, the body carried in the
// middle - the driven bogie's (-X) on two boxed springs either side of a damper, the trailing one's on flat
// coils - on a plank hung by links; the brake cylinder at the driven bogie's outer end; steps under the doors.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import { quad } from "./m296Shape.ts";

export const PIVOT = 8.6, WHEELBASE = 2.4;
/** The driven bogie's wheels and the trailing one's (the 854's are published as 920 and 840 mm). */
export const WHEEL_R = 0.46, TRAIL_R = 0.42;

/** The passenger doors' middles, the luggage doors' and the cab doors' (by side) that have steps. */
const PASSENGER = [-2.68, 9.53], LUGGAGE = -4.8;

/** One wheelset, its treads at +-0.665 to 0.8. */
function wheelset(m: MeshBuilder, x: number, r: number): void {
  const ay = r * Math.cos(Math.PI / 24);
  const wheel = ngon(24, r, Math.PI / 24, x, ay), web = ngon(16, r * 0.88, 0, x, ay), axle = ngon(8, 0.08, 0, x, ay);
  m.sweep("steel", "z", axle, -0.67, axle, 0.67, false);
  for (const s of [-1, 1]) {
    const [a, b] = side(s, 0.665, 0.8);
    m.sweep("steel", "z", wheel, a, wheel, b);
    m.facets("wheel", web.slice(1, -1).flatMap((p, i) => [web[0]!, p, web[i + 2]!]).map(([u, v]): [number, number, number] => [u, v, s * 0.806]), [0, 0, s]);
  }
}

function bogie(m: MeshBuilder, x: number, driven: boolean): void {
  const r = driven ? WHEEL_R : TRAIL_R;
  const ay = r * Math.cos(Math.PI / 24), wb = WHEELBASE / 2;
  // the frame reaches further past the inner axle of the driven bogie
  const [xa, xb] = driven ? [x - wb - 0.44, x + wb + 0.82] : [x - wb - 0.52, x + wb + 0.52];
  for (const d of [-wb, wb]) m.scope("wheelset", () => wheelset(m, x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.94, 1.12);
      const beam: Ring = [[xa + 0.05, 0.6], [xb - 0.05, 0.6], [xb, 0.64], [xb, 0.77], [xb - 0.06, 0.81], [xa + 0.06, 0.81], [xa, 0.77], [xa, 0.64]];
      m.sweep("frameDark", "z", beam, z0, beam, z1);
      // the inner frame closing the view between the wheels
      block(m, "underframe", x - wb - 0.3, x + wb + 0.3, 0.42, 0.8, ...side(s, 0.5, 0.6));
      if (driven) block(m, "frameDark", xb - 0.2, xb - 0.02, 0.3, 0.6, ...side(s, 0.9, 1.08));
    }
    for (const k of [xa + 0.12, xb - 0.12]) block(m, "frameDark", k - 0.06, k + 0.06, 0.62, 0.79, -0.95, 0.95);
    block(m, "frameDark", x - 0.3, x + 0.3, 0.32, 0.84, -0.94, 0.94);
  });
  m.scope("axle boxes", () => {
    for (const s of [-1, 1]) for (const d of [-wb, wb]) {
      const X = x + d;
      const [a, b] = side(s, 0.9, 1.1);
      const arm: Ring = [[X - 0.42, ay - 0.09], [X - 0.17, ay - 0.21], [X + 0.17, ay - 0.21], [X + 0.42, ay - 0.09], [X + 0.42, ay - 0.04], [X - 0.42, ay - 0.04]];
      m.sweep("frameDark", "z", arm, a, arm, b);
      block(m, "axleBox", X - 0.13, X + 0.13, ay - 0.05, ay + 0.15, ...side(s, 0.88, 1.126));
      const cap = ngon(12, 0.11, Math.PI / 12, X, ay + 0.03);
      const [p, q] = side(s, 1.11, 1.17);
      m.sweep("axleBox", "z", cap, p, cap, q);
      for (const k of [-0.27, 0.27]) {
        // the coil as a waisted column, its ends in the arm and the frame
        const [foot, step] = [ay - 0.05, (0.66 - ay) / 4];
        for (let i = 0; i < 4; i++) m.loft("spring", ngon(6, i % 2 ? 0.115 : 0.078, 0, X + k, s * 1.02), foot + i * step, ngon(6, i % 2 ? 0.078 : 0.115, 0, X + k, s * 1.02), foot + (i + 1) * step, false);
      }
      // the brake blocks on their hangers either side of the wheel
      for (const k of [-1, 1]) {
        block(m, "frameDark", X + k * (r + 0.05) - 0.045, X + k * (r + 0.05) + 0.045, 0.27, 0.6, ...side(s, 0.67, 0.92));
      }
    }
  });
  m.scope("suspension", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number): [number, number] => side(s, a, b);
      const sweep = (mat: string, ring: Ring, a: number, b: number): void => { const [p, q] = Z(a, b); m.sweep(mat, "z", ring, p, ring, q); };
      if (driven) {
        block(m, "underframe", x - 0.46, x + 0.46, 0.8, 0.865, ...Z(0.9, 1.24));
        block(m, "frameDark", x - 0.3, x + 0.3, 0.7, 0.81, ...Z(1.1, 1.22));
        for (const k of [-1, 1]) {
          const t = ([[0.06, 0.32], [0.38, 0.32], [0.38, 0.48], [0.29, 0.7], [0.06, 0.7]] as Array<[number, number]>).map(([u, y]): [number, number] => [x + k * u, y]);
          sweep("frameDark", t, 0.96, 1.2);
          block(m, "axleBox", Math.min(x + k * 0.05, x + k * 0.4), Math.max(x + k * 0.05, x + k * 0.4), 0.47, 0.495, ...Z(1.19, 1.215));
        }
        m.prism("frameDark", ngon(12, 0.3, 0, x, s * 0.98), 0.235, 0.325, false);
        block(m, "frameDark", x - 0.42, x + 0.42, 0.13, 0.235, ...Z(0.86, 1.14));
        m.rod("axleBox", [x, 0.2, s * 1.2], [x, 0.68, s * 1.2], 0.05, 8);
      } else {
        for (const k of [-0.18, 0.18]) m.prism("spring", ngon(10, 0.13, 0, x + k, s * 1.0), 0.35, 0.445, false);
        block(m, "frameDark", x - 0.36, x + 0.36, 0.44, 0.61, ...Z(0.94, 1.14));
        block(m, "frameDark", x - 0.4, x + 0.4, 0.235, 0.355, ...Z(0.86, 1.13));
        m.rod("axleBox", [x, 0.33, s * 1.2], [x, 0.84, s * 1.2], 0.05, 8);
      }
      // the plank's links
      for (const k of [-0.53, 0.53]) {
        block(m, "frameDark", x + k - 0.1, x + k + 0.1, 0.47, 0.61, ...Z(1.0, 1.15));
        for (const u of [-0.055, 0.055]) m.rod("axleBox", [x + k + u, 0.2, s * 1.12], [x + k + u, 0.5, s * 1.12], 0.02, 4);
        block(m, "frameDark", x + k - 0.09, x + k + 0.09, 0.16, 0.23, ...Z(0.9, 1.15));
      }
    }
  });
  if (driven)
    m.scope("drive", () => {
      for (const d of [-wb, wb]) block(m, "engine", x + d - 0.24, x + d + 0.24, 0.2, 0.72, -0.4, 0.4);
      m.rod("steelDark", [x - wb + 0.2, 0.5, 0], [x + wb - 0.2, 0.5, 0], 0.05, 8);
      // the brake cylinder at the outer end of each frame
      for (const s of [-1, 1]) {
        const drum = ngon(12, 0.165, Math.PI / 12, s * 1.05, 0.63), nose = ngon(8, 0.06, 0, s * 1.05, 0.63);
        m.sweep("axleBox", "x", drum, x - wb - 0.82, drum, x - wb - 0.48);
        m.sweep("frameDark", "x", nose, x - wb - 0.98, nose, x - wb - 0.82);
      }
    });
}

/** Steps under the doors: a hung frame with yellow-edged treads. */
function steps(m: MeshBuilder, x: number, s: number, w: number, treads: ReadonlyArray<readonly [number, number]>): void {
  const low = treads[treads.length - 1]![0];
  for (const k of [-1, 1]) block(m, "frameDark", x + k * w - 0.018, x + k * w + 0.018, low - 0.015, 0.93, ...side(s, 1.32, 1.425));
  for (const [y, z] of treads) {
    block(m, "frameDark", x - w + 0.018, x + w - 0.018, y - 0.03, y, ...side(s, z - 0.24, z - 0.003));
    const [a, b] = [x - w + 0.022, x + w - 0.022];
    quad(m, "tread", [a, y - 0.032, s * z], [b, y - 0.032, s * z], [b, y + 0.004, s * z], [a, y + 0.004, s * z], [0, 0, s]);
    quad(m, "tread", [a, y + 0.004, s * (z - 0.045)], [b, y + 0.004, s * (z - 0.045)], [b, y + 0.004, s * z], [a, y + 0.004, s * z], [0, 1, 0]);
  }
}

export function m296Under(c: Coach): void {
  const m = c.m;
  m.scope("floor", () => block(m, "underframe", -11.0, 11.0, 0.87, 0.94, -1.38, 1.38));
  m.scope("steps", () => {
    for (const s of [-1, 1]) m.scope(s > 0 ? "right steps" : "left steps", () => {
      for (const x of PASSENGER) {
        steps(m, x, s, 0.42, [[0.76, 1.42], [0.47, 1.42]]);
        // the mesh behind the treads
        block(m, "underframe", x - 0.39, x + 0.39, 0.45, 0.87, ...side(s, 1.17, 1.19));
      }
      steps(m, LUGGAGE, s, 0.21, [[0.83, 1.42], [0.56, 1.42]]);
      steps(m, s > 0 ? -10.62 : 10.4, s, 0.2, [[0.885, 1.42], [0.56, 1.42]]);
    });
  });
  m.scope("underframe", () => {
    const boxes: Array<[string, string, number, number, number, number, number]> = [
      // name, paint, x0, x1, y0, half widths from, to
      ["transmission", "engine", -6.3, -5.35, 0.42, 0, 0.95],
      ["cooler", "frameDark", -6.55, -5.75, 0.55, 1.0, 1.3],
      ["fuel tank", "tank", -1.7, 0.9, 0.36, 0, 1.12],
      ["battery box", "frameDark", 1.45, 2.8, 0.42, 0.3, 1.3],
      ["battery box", "frameDark", 3.0, 4.25, 0.33, 0.3, 1.3],
      ["heater", "engine", 4.55, 6.1, 0.36, 0, 1.24],
      ["compressor", "engine", -4.1, -3.4, 0.45, 0.2, 1.15],
    ];
    for (const [name, mat, x0, x1, y0, z0, z1] of boxes)
      m.scope(name, () => {
        if (z0 === 0) return block(m, mat, x0, x1, y0, 0.88, -z1, z1);
        for (const s of [-1, 1]) {
          block(m, mat, x0, x1, y0, 0.88, ...side(s, z0, z1));
          // lid seams
          for (let x = x0 + 0.42; x < x1 - 0.2; x += 0.42) block(m, "black", x - 0.008, x + 0.008, y0 + 0.03, 0.85, ...side(s, z1 - 0.01, z1 + 0.004));
        }
      });
    m.scope("air tanks", () => {
      for (const s of [-1, 1]) for (const [x0, x1] of [[-3.2, -1.95], [6.2, 6.75]] as Array<[number, number]>) { const ring = ngon(8, 0.175, Math.PI / 8, s * 1.0, 0.62); m.sweep("tank", "x", ring, x0, ring, x1); }
    });
    m.scope("shaft", () => m.rod("steelDark", [-7.6, 0.55, 0], [-5.3, 0.6, 0], 0.07, 8));
    m.scope("sills", () => { for (const s of [-1, 1]) block(m, "underframe", -7.0, 7.0, 0.74, 0.89, ...side(s, 0.7, 0.8)); });
  });
  m.scope("running gear", () => {
    m.scope("bogie 1", () => m.bogie(() => bogie(m, -PIVOT, true)));
    m.scope("bogie 2", () => m.bogie(() => bogie(m, PIVOT, false)));
  });
}
