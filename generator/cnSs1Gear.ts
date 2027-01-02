// The running gear, the underframe's equipment, the drawgear and the pilot of the SS1 (cnSs1.ts), placed through
// the cameras solved for cnSs1Body.ts: the bogies on SS1 0681, the rest on SS1 008. Bogie centres 10.7 m apart,
// 2.3 m between the axles, 1.25 m wheels; metres:
//
// - at each axle the round axle-box cover, a link from it to a low triangular plank (foot at 0.10 m, apex 0.27 m)
//   and a coil standing on each of the plank's ends; an upright damper beside the cover; two more coils high up
//   between the middle and the outer axle;
// - under the cab door a stirrup of two treads hung in front of the bogie, ahead of the bogie a battery box;
// - between the bogies the long main reservoir in two straps, a hopper-shaped box at each end of it;
// - the pilot: three red tubes under the skirt, drawn up to its foot behind the corners, on four posts over a
//   red blade with a step at each end;
// - the coupler in a dark opening, the brake hose on one side, the uncoupling lever on the other.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, sweepZ, type Place } from "./czElectricKit.ts";
import { COUPLER_Y, FOOT, SILL, SS1_HALF, faceX } from "./cnSs1Body.ts";
import { boss, drum, fan, patch, pipe, strip } from "./cnSs4Kit.ts";
import { block, side } from "./vehicleParts.ts";

export const BOGIE_X = 5.35;
export const AXLE_PITCH = 2.3;
export const WHEEL_R = 0.625;
const SIDES = 14;
/** A flat down: the wheel's lowest points lie on the rail. */
const AXLE_Y = WHEEL_R * Math.cos(Math.PI / SIDES);

function wheelset(m: MeshBuilder, x: number): void {
  m.scope("wheelset", () => {
    const axle = ngon(4, 0.085, 0, x, AXLE_Y);
    m.sweep("gearLight", "z", axle, -0.9, axle, 0.9, false);
    for (const s of [-1, 1]) {
      sweepZ(m, "tyre", ngon(SIDES, WHEEL_R, 0, x, AXLE_Y), side(s, 0.665, 0.8));
      fan(m, "wheel", ngon(10, WHEEL_R * 0.86, 0, x, AXLE_Y).map(([u, v]): Vec3 => [u, v, s * 0.806]), [0, 0, s]);
    }
  });
}

/** A coil as it reads from outside: its turns, each a band leaning out of a dark core. */
function coil(m: MeshBuilder, x: number, s: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const p = (y1 - y0) / turns, lit: Vec3[] = [], dark: Vec3[] = [];
  const at = (k: number, q: number, y: number): Vec3 => { const a = (k - 1.5) * 1.15; return [x + Math.sin(a) * q, y, s * (z + Math.cos(a) * q)]; };
  const quad = (to: Vec3[], k: number, q0: number, a: number, q1: number, b: number): void => { to.push(at(k, q0, a), at(k + 1, q0, a), at(k + 1, q1, b), at(k, q0, a), at(k + 1, q1, b), at(k, q1, b)); };
  for (let k = 0; k < 3; k++) {
    quad(dark, k, r * 0.78, y0, r * 0.78, y1);
    for (let i = 0; i < turns; i++) quad(lit, k, r, y0 + p * (i + 0.3), r * 0.94, y0 + p * (i + 0.85));
  }
  fan(m, "springDark", [at(0, r * 0.78, y0), at(3, r * 0.78, y0), at(3, r * 0.78, y1), at(0, r * 0.78, y1)], [0, 0, -s]);
  m.facets("springDark", dark, [0, 0, s]);
  m.facets("spring", lit, [0, 0, s]);
}

function bogieSide(m: MeshBuilder, xc: number, s: number): void {
  const at = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
  m.scope("frame", () => {
    block(m, "gear", xc - 3.0, xc + 3.0, 0.62, 0.86, ...side(s, 0.9, 1.06));
  });
  for (const e of [-1, 0, 1])
    m.scope(e === 0 ? "middle axle box" : e > 0 ? "front axle box" : "rear axle box", () => {
      const x = xc + e * AXLE_PITCH, k = e === 0 ? 1 : e;
      drum(m, "gearLight", x, AXLE_Y, 0.235, 10, s, 0.88, 1.21);
      drum(m, "gearPale", x, AXLE_Y, 0.16, 6, s, 1.2, 1.26);
      fan(m, "gear", ngon(6, 0.07, 0, x, AXLE_Y).map(([u, v]): Vec3 => [u, v, s * 1.264]), [0, 0, s]);
      // the plank: a shallow triangle, hung from the box by the tapering link at its apex
      const plank: Ring = [[x - 0.82, 0.1], [x + 0.82, 0.1], [x + 0.82, 0.16], [x + 0.13, 0.33], [x - 0.13, 0.33], [x - 0.82, 0.16]];
      sweepZ(m, "gearLight", plank, side(s, 1.13, 1.2));
      block(m, "gearLight", x - 0.82, x + 0.82, 0.1, 0.13, ...side(s, 1.0, 1.3));
      fan(m, "gearPale", [at(x - 0.045, 0.19, 1.23), at(x + 0.045, 0.19, 1.23), at(x + 0.14, 0.5, 1.23), at(x - 0.14, 0.5, 1.23)], [0, 0, s]);
      for (const d of [-0.68, 0.68]) {
        coil(m, x + d, s, 1.15, 0.13, 0.62, 0.125, 4);
        fan(m, "gear", [at(x + d - 0.1, 0.62, 1.05), at(x + d + 0.1, 0.62, 1.05), at(x + d + 0.1, 0.62, 1.3), at(x + d - 0.1, 0.62, 1.3)], [0, 1, 0]);
      }
      // the upright damper on the box's inner side
      const p = x - k * 0.33;
      m.rod("gearPale", at(p, 0.36, 1.28), at(p, 0.72, 1.28), 0.052, 5);
      m.rod("gear", at(p, 0.7, 1.28), at(p, 0.9, 1.27), 0.038, 4, false);
    });
  m.scope("body springs", () => {
    // only between the middle and the outer axle; the inner gap holds the frame's upright stay
    const o = Math.sign(xc);
    for (const d of [-0.32, 0.32]) coil(m, xc + o * 1.15 + d, s, 1.24, 0.56, 0.88, 0.14, 3);
    block(m, "gear", xc + o * 1.15 - 0.47, xc + o * 1.15 + 0.47, 0.5, 0.565, ...side(s, 1.07, 1.38));
    block(m, "gearLight", xc - o * 1.15 - 0.16, xc - o * 1.15 + 0.16, 0.52, 0.88, ...side(s, 1.05, 1.18));
  });
  m.scope("brake gear", () => {
    for (const k of [-1, 1]) {
      const d = xc + k * (AXLE_PITCH + 0.66);
      sweepZ(m, "gearLight", [[d, 0.36], [d + k * 0.06, 0.36], [d + k * 0.06, 0.83], [d, 0.83]], side(s, 0.68, 0.79));
    }
  });
  m.scope("sand pipes", () => { const e = Math.sign(xc); pipe(m, "gearLight", [at(xc + e * 3.02, 0.82, 1.0), at(xc + e * 3.1, 0.45, 0.94), at(xc + e * 2.98, 0.13, 0.76)], 0.022, 4); });
}

function bogie(m: MeshBuilder, xc: number): void {
  m.bogie(() => {
    for (const e of [-1, 0, 1]) wheelset(m, xc + e * AXLE_PITCH);
    m.scope("motors", () => {
      for (const e of [-1, 1]) {
        const c = xc + e * (AXLE_PITCH - 0.55);
        block(m, "gear", c - 0.3, c + 0.3, 0.3, 1.0, -0.56, 0.56);
      }
      for (const e of [-1, 1]) block(m, "gear", xc + e * 2.97 - 0.04, xc + e * 2.97 + 0.04, 0.68, 0.84, -0.91, 0.91);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => bogieSide(m, xc, s));
  });
}

/** A box tapering like a hopper below its middle, a lid on top. */
function hopper(m: MeshBuilder, s: number, x0: number, x1: number): void {
  const z0 = Math.min(s * 0.62, s * 1.33), z1 = Math.max(s * 0.62, s * 1.33), zm = s * 0.9;
  const r = (a: number, b: number, u: number, v: number): Ring => [[a, u], [a, v], [b, v], [b, u]];
  const rim = r(x0, x1, z0, z1), foot = r(x0 + 0.2, x1 - 0.2, zm - 0.06, zm + 0.06);
  m.loft("boxGrey", rim, 0.38, r(x0 + 0.03, x1 - 0.03, z0 + 0.03, z1 - 0.03), 0.7);
  m.loft("boxDim", foot, 0.16, rim, 0.38, false);
  m.cap("boxDim", foot, 0.16, false);
  const c = (x0 + x1) / 2;
  block(m, "gearPale", c - 0.2, c + 0.2, 0.695, 0.73, ...side(s, 0.95, 1.22));
  block(m, "gear", x0 + 0.1, x1 - 0.1, 0.69, SILL + 0.005, ...side(s, 0.75, 0.9));
}

/** What hangs between the bogies and under the cab doors. */
function equipment(m: MeshBuilder): void {
  for (const left of [true, false]) {
    // SS1 008's left side; the right one is taken to be the same, turned
    const s = -1;
    const row = (): void => {
      m.scope("main reservoir", () => {
        const y = 0.46, z = s * 1.06, r = 0.255;
        const ring = (q: number, n = 10): Ring => ngon(n, q, Math.PI / n, z, y);
        m.sweep("boxGrey", "x", ring(r), -0.62, ring(r), 1.4, false);
        m.sweep("boxGrey", "x", ring(r * 0.72), -0.72, ring(r), -0.62);
        m.sweep("boxGrey", "x", ring(r), 1.4, ring(r * 0.72), 1.5);
        for (const x of [-0.45, 1.2]) {
          m.sweep("gearPale", "x", ring(r + 0.008), x - 0.03, ring(r + 0.008), x + 0.03, false);
        }
        block(m, "gear", 0.33, 0.45, 0.71, 0.74, ...side(s, 1.02, 1.1));
      });
      m.scope("front hopper box", () => hopper(m, s, 1.6, 2.35));
      m.scope("rear hopper box", () => hopper(m, s, -1.55, -0.8));
    };
    m.scope(left ? "left" : "right", () => (left ? row() : m.turned(0, row)));
  }
}

function underCab(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const at = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
      m.scope("door steps", () => {
        // two sloping arms from the sill, two flat uprights, a tread at their head and foot
        for (const x of [6.88, 7.34]) {
          m.slab("stepGrey", [at(x - 0.03, 0.87, 1.36), at(x + 0.03, 0.87, 1.36), at(x + 0.03, 0.71, 1.49), at(x - 0.03, 0.71, 1.49)], [0, 0.02, s * 0.015]);
          block(m, "stepGrey", x - 0.035, x + 0.035, 0.26, 0.73, ...side(s, 1.475, 1.495));
        }
        for (const y of [0.685, 0.27]) block(m, "tread", 6.915, 7.305, y, y + 0.035, ...side(s, 1.38, 1.495));
      });
      m.scope("battery box", () => {
        const q: Ring = [[8.3, 0.26], [8.84, 0.26], [8.84, 0.56], [8.3, 0.56]];
        sweepZ(m, "boxGrey", q, side(s, 0.95, 1.36));
        block(m, "gearPale", 8.27, 8.87, 0.555, 0.58, ...side(s, 0.93, 1.39));
        block(m, "gear", 8.4, 8.74, 0.578, 0.735, ...side(s, 1.02, 1.24));
        m.sweep("boxDim", "z", [[8.84, 0.3], [9.14, 0.19], [9.14, 0.57], [8.84, 0.56]], side(s, 0.98, 1.3)[0], [[8.84, 0.3], [9.14, 0.19], [9.14, 0.57], [8.84, 0.56]], side(s, 0.98, 1.3)[1]);
      });
    });
}

/** The pilot's tubes, [height, half width ahead of the corners]. */
export const PILOT_TUBES: ReadonlyArray<readonly [number, number]> = [[0.515, 1.22], [0.385, 1.19], [0.255, 1.15]];
/** Its blade: foot, head, front. */
export const PILOT_BLADE = { y: [0.08, 0.245], x: 9.97 } as const;

function tube(y: number, w: number): Vec3[] {
  const half: Vec3[] = [[9.9, y, 0], [9.87, y, w * 0.8], [9.74, y, w], [9.22, FOOT - (FOOT - y) * 0.06, 1.36]];
  return [...half.slice(1).map((p): Vec3 => [p[0], p[1], -p[2]]).reverse(), ...half];
}

function pilot(m: MeshBuilder): void {
  m.scope("tubes", () => { for (const [y, w] of PILOT_TUBES) pipe(m, "pilotRed", tube(y, w), 0.034, 5); });
  m.scope("posts", () => { for (const z of [-0.95, -0.35, 0.35, 0.95]) m.rod("pilotRed", [9.9 - z * z * 0.05, 0.2, z], [9.8 - z * z * 0.09, FOOT + 0.01, z], 0.028, 4, false); });
  m.scope("blade", () => {
    const [y0, y1] = PILOT_BLADE.y, line = (y: number, x: number, w: number): Vec3[] => {
      const half: Vec3[] = [[x, y, 0], [x - 0.01, y, w * 0.5], [x - 0.05, y, w * 0.85], [x - 0.16, y, w]];
      return [...half.slice(1).map((p): Vec3 => [p[0], p[1], -p[2]]).reverse(), ...half];
    };
    const top = line(y1, PILOT_BLADE.x, 1.14), low = line(y0, PILOT_BLADE.x - 0.03, 1.05);
    const back = (p: Vec3): Vec3 => [p[0] - 0.07, p[1], p[2]];
    strip(m, "pilotRed", low, top, [1, 0, 0]);
    strip(m, "pilotRed", low.map(back), top.map(back), [-1, 0, 0]);
    strip(m, "pilotRed", top, top.map(back), [0, 1, 0]);
    strip(m, "pilotRed", low, low.map(back), [0, -1, 0]);
    for (const i of [0, top.length - 1]) fan(m, "pilotRed", [low[i]!, top[i]!, back(top[i]!), back(low[i]!)], [0, 0, i === 0 ? -1 : 1]);
  });
  // the shunter's step at each end, standing out ahead
  m.scope("steps", () => { for (const s of [-1, 1]) { block(m, "pilotRed", 9.72, 10.02, 0.2, 0.25, ...side(s, 0.96, 1.33)); } });
}

function drawgear(m: MeshBuilder): void {
  const y = COUPLER_Y, h = SS1_HALF, ahead: Vec3 = [1, 0, 0];
  const f = faceX(y), at: Place = (z, v, d) => [faceX(v) - lerpTable([[0, 0], [0.5, 0.025], [0.98, 0.1], [1.25, 0.165]], Math.abs(z)) + d, v, z];
  m.scope("coupler", () => {
    block(m, "ssDark", f - 0.06, f + 0.05, 0.62, 1.03, -0.36, 0.36);
    patch(m, "rubber", (z, v, d) => [f + 0.05 + d, v, z], ahead, [[-0.27, 0.645], [0.27, 0.645], [0.27, 0.975], [-0.27, 0.975]], 0.005);
    block(m, "knuckle", f, h - 0.27, y - 0.085, y + 0.085, -0.1, 0.1);
    const ring = (w: number, t: number): Ring => [[-w, y - t + 0.05], [-w + 0.05, y - t], [w - 0.05, y - t], [w, y - t + 0.05], [w, y + t - 0.05], [w - 0.05, y + t], [-w + 0.05, y + t], [-w, y + t - 0.05]];
    m.sweep("knuckle", "x", ring(0.14, 0.12), h - 0.32, ring(0.2, 0.165), h - 0.22, false);
    m.sweep("knuckle", "x", ring(0.2, 0.165), h - 0.22, ring(0.2, 0.165), h - 0.13);
    block(m, "knuckle", h - 0.135, h - 0.02, y - 0.15, y + 0.15, 0.1, 0.19);
    block(m, "knuckle", h - 0.135, h, y - 0.13, y + 0.13, -0.19, -0.04);
    m.rod("knuckle", [h - 0.15, y + 0.1, 0.02], [h - 0.15, y + 0.24, 0.02], 0.035, 6);
  });
  m.scope("brake hose", () => {
    boss(m, "gear", at, ahead, -0.44, 0.72, 0.06, -0.02, 0.07, 6);
    m.rod("gear", [f + 0.02, 0.72, -0.44], [f + 0.14, 0.7, -0.38], 0.042, 5);
    m.rod("pilotRed", [f + 0.1, 0.75, -0.4], [f + 0.13, 0.84, -0.52], 0.016, 4);
    pipe(m, "hose", [[f + 0.13, 0.71, -0.38], [f + 0.25, 0.58, -0.32], [f + 0.28, 0.38, -0.14], [f + 0.22, 0.22, 0.04]], 0.03, 5);
  });
  m.scope("uncoupling lever", () => {
    patch(m, "gear", at, ahead, [[0.92, 0.94], [1.02, 0.94], [1.02, 1.06], [0.92, 1.06]], 0.012);
    m.rod("gear", [f - 0.12, 1.0, 0.97], [f + 0.05, 1.0, 0.97], 0.03, 5);
    pipe(m, "knuckle", [[f + 0.05, 1.01, 1.0], [f + 0.09, 1.01, 0.5], [h - 0.17, 1.02, 0.05]], 0.014, 4);
    pipe(m, "pilotRed", [[f - 0.02, 0.72, 1.13], [f - 0.01, 0.9, 1.11], [f + 0.05, 1.01, 1.0]], 0.018, 4);
  });
}

export function gear(m: MeshBuilder): void {
  m.scope("bogies", () => { for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => bogie(m, e * BOGIE_X)); });
  m.scope("equipment", () => {
    m.scope("spine", () => block(m, "underframe", -2.2, 2.2, 0.45, SILL + 0.005, -0.55, 0.55));
    equipment(m);
  });
  for (const e of [1, -1]) {
    const lower = (): void => { m.scope("pilot", () => pilot(m)); m.scope("drawgear", () => drawgear(m)); m.scope("under the cab", () => underCab(m)); };
    m.scope(e > 0 ? "front lower end" : "rear lower end", () => (e > 0 ? lower() : m.turned(0, lower)));
  }
}
