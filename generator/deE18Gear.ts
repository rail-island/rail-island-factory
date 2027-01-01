// The DRG E 18's running gear (deE18.ts): 1'Do1', four 1600 mm drivers and two 1000 mm carrying
// wheels in red, 2.8 + 2.1 + 3.0 + 2.1 + 2.8 m apart. The drivers turn inside an outside plate frame:
// from the side only their lower half shows. Measured at 466 px/m on a photograph of one of
// E 18 31's own drivers and on the DR drawing (assets/drg-e18/SOURCES.md):
//
// - the plate's foot at 0.73 m, drawn down to 0.45 m round the axle, a hole each side at 0.98 m;
// - the cup of the spring drive 0.68 m across with a 0.44 m dome, standing out of the plate;
// - a leaf spring 1.62 m long at 1.32 m over it, two clamps and a buckle, a hanger at each end;
// - a sand box at each side of every pair, 0.38 m long, tapering from 1.05 m to 0.72 m.
//
// The game turns four units: each carrying axle and each pair of drivers is a rail bogie, as a steam
// locomotive's turning units are (docs/models/steam-locomotives.md, "On curves"), so every wheel stays on the
// rails in a curve. A pair's plates, springs and cups turn with it.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { pipe, plug } from "./es269Body.ts";
import { HALF, N, Y0 } from "./deE18Body.ts";
import { block, side } from "./vehicleParts.ts";
import { ROLLING_CLIP, ROLLING_SAMPLES, ROLLING_SPEED } from "./rolling.ts";

/** The axles, |x|: the carrying axles and the drivers. */
export const PONY_X = 6.4;
export const DRIVER_X = [1.5, 3.6] as const;
export const DRIVER_R = 0.8;
export const PONY_R = 0.5;
/** The spokes: six broad ones on a driver, with the drive's spring pots between them, ten on a carrying wheel. */
export const DRIVER_SPOKES = 6;
export const PONY_SPOKES = 10;
const FACETS = { driver: 20, pony: 20 };
/** The plate frame's planes, |z|, and its top, a little inside the body. */
const PLATE: readonly [number, number] = [0.87, 0.91];
const PLATE_TOP = 1.43;

const disc = (m: MeshBuilder, mat: string, n: number, x: number, y: number, s: number, r0: number, z0: number, r1: number, z1: number, phase = Math.PI / n): void => {
  const ring = (r: number, z: number): Vec3[] => ngon(n, r, phase, x, y).map(([a, b]): Vec3 => [a, b, s * z]);
  plug(m, mat, ring(r0, z0), ring(r1, z1), [0, 0, s]);
};

/** A flat round facing out on side s. */
const round = (m: MeshBuilder, mat: string, n: number, x: number, y: number, s: number, r: number, z: number): void => {
  const q = ngon(n, r, Math.PI / n, x, y).map(([a, b]): Vec3 => [a, b, s * z]);
  m.facets(mat, q.slice(2).flatMap((_, i) => [q[0]!, q[i + 1]!, q[i + 2]!]), [0, 0, s]);
};

/** A tyre from |z| 0.665 to 0.8, standing on a flat: tread, outer ring, a closed back and, where the disc lies deep, the bore. */
function tyre(m: MeshBuilder, x: number, ay: number, R: number, inner: number, s: number, f: number, back: number): void {
  const at = (r: number, i: number, z: number): Vec3 => { const a = ((i + 0.5) / f) * Math.PI * 2; return [x + r * Math.sin(a), ay - r * Math.cos(a), s * z]; };
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets("wheel", [a, b, c, a, c, d], n);
  for (let i = 0; i < f; i++) {
    const a = ((i + 1) / f) * Math.PI * 2, n: Vec3 = [Math.sin(a), -Math.cos(a), 0];
    quad(at(R, i, 0.665), at(R, i + 1, 0.665), at(R, i + 1, 0.8), at(R, i, 0.8), n);
    quad(at(R, i, 0.8), at(R, i + 1, 0.8), at(inner, i + 1, 0.8), at(inner, i, 0.8), [0, 0, s]);
    if (back < 0.75) quad(at(inner, i, 0.8), at(inner, i + 1, 0.8), at(inner, i + 1, back), at(inner, i, back), [-n[0], -n[1], 0]);
    if (i > 0 && i < f - 1) m.facets("wheelShade", [at(R, 0, 0.665), at(R, i, 0.665), at(R, i + 1, 0.665)], [0, 0, -s]);
  }
}

/** One side of a wheel: tyre, hub, spokes on a dark disc; a driver's spring pots between its broad spokes. */
function wheel(m: MeshBuilder, x: number, ay: number, R: number, s: number, driver: boolean): void {
  const f = driver ? FACETS.driver : FACETS.pony, n = driver ? DRIVER_SPOKES : PONY_SPOKES;
  const inner = R - (driver ? 0.13 : 0.085);
  // a driver shows its lower edge only, behind the plate frame: its disc stands close behind the spokes
  const back = driver ? 0.775 : 0.7;
  tyre(m, x, ay, R, inner, s, f, back);
  round(m, "gear", f, x, ay, s, inner + 0.01, back);
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * (k + (driver ? 0.5 : 0))) / n, c = Math.cos(t), v = Math.sin(t);
    const at = (r: number, w: number, z: number): Vec3 => [x + c * r - v * w, ay + v * r + c * w, s * z];
    const [w0, w1, r0] = driver ? [0.06, 0.15, 0.2] : [0.035, 0.024, 0.07];
    const ring = (z: number): Vec3[] => [at(r0, -w0, z), at(inner + 0.02, -w1, z), at(inner + 0.02, w1, z), at(r0, w0, z)];
    const top = ring(driver ? 0.79 : 0.78), foot = ring(back);
    m.facets("wheel", [top[0]!, top[1]!, top[2]!, top[0]!, top[2]!, top[3]!], [0, 0, s]);
    if (driver) {
      const p = (2 * Math.PI * k) / n;
      round(m, "wheel", 6, x + Math.cos(p) * 0.46, ay + Math.sin(p) * 0.46, s, 0.11, 0.785);
    } else {
      // the two long walls; the ends are in the hub and the rim
      m.facets("wheel", [foot[0]!, foot[1]!, top[1]!, foot[0]!, top[1]!, top[0]!], [v, -c, 0]);
      m.facets("wheel", [foot[3]!, foot[2]!, top[2]!, foot[3]!, top[2]!, top[3]!], [-v, c, 0]);
    }
  }
  disc(m, "wheel", 8, x, ay, s, driver ? 0.25 : 0.12, back, driver ? 0.24 : 0.1, driver ? 0.8 : 0.83);
}

/** One wheelset as a rolling part: the axle and both wheels. */
function wheelset(m: MeshBuilder, name: string, x: number, driver: boolean): void {
  const R = driver ? DRIVER_R : PONY_R, ay = R * Math.cos(Math.PI / (driver ? FACETS.driver : FACETS.pony));
  m.scope("wheelset", () =>
    m.spin(name, [x, ay, 0], () => {
      const axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("gear", "z", axle, -0.68, axle, 0.68, false);
      for (const s of [-1, 1]) m.scope(s > 0 ? "right wheel" : "left wheel", () => wheel(m, x, ay, R, s, driver));
    }));
}

/** A plate between two (x, y) lines of equal length: both faces and the lower edge. */
function sheetPlate(m: MeshBuilder, mat: string, s: number, top: Ring, foot: Ring, z0: number, z1: number): void {
  const at = (p: readonly [number, number], z: number): Vec3 => [p[0], p[1], s * z];
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < top.length; i++) {
    const [a, b, c, d] = [foot[i]!, foot[i + 1]!, top[i + 1]!, top[i]!];
    quad(at(a, z1), at(b, z1), at(c, z1), at(d, z1), [0, 0, s]);
    quad(at(a, z0), at(b, z0), at(c, z0), at(d, z0), [0, 0, -s]);
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.hypot(dx, dy) > 1e-6) quad(at(a, z0), at(b, z0), at(b, z1), at(a, z1), [dy, -dx, 0]);
  }
  for (const [i, k] of [[0, -1], [top.length - 1, 1]] as const) quad(at(foot[i]!, z0), at(foot[i]!, z1), at(top[i]!, z1), at(top[i]!, z0), [k, 0, 0]);
}

/** What stands before a driver on side s, in the plate frame's own plane and out: keep, cup, spring, hangers, holes. */
function driverBox(m: MeshBuilder, x: number, s: number): void {
  const ay = 0.795, [, z] = PLATE;
  m.scope("axle keep", () => {
    block(m, "gear", x - 0.49, x + 0.49, 0.43, 0.575, ...side(s, z - 0.01, z + 0.035));
  });
  m.scope("drive cup", () => {
    disc(m, "spring", 12, x, ay, s, 0.345, z - 0.01, 0.325, z + 0.11);
    disc(m, "cup", 8, x, ay, s, 0.235, z + 0.1, 0.12, z + 0.215);
    sheetPlate(m, "spring", s, [[x - 0.3, 0.63], [x + 0.3, 0.63]], [[x - 0.17, 0.44], [x + 0.17, 0.44]], z + 0.03, z + 0.1);
  });
  m.scope("spring", () => {
    // the pack, thick in the middle and stepped out to one leaf at its eyes
    const steps: ReadonlyArray<readonly [number, number]> = [[0.81, 1.265], [0.55, 1.18]];
    for (const [i, [h, y0]] of steps.entries()) block(m, i % 2 ? "gear" : "spring", x - h, x + h, y0, 1.325 - (i === 0 ? 0 : 0.002 * i), ...side(s, z + 0.02 + 0.003 * i, z + 0.1 + 0.006 * i));
    for (const d of [-0.43, 0.43]) block(m, "gear", x + d - 0.05, x + d + 0.05, 1.13, 1.385, ...side(s, z - 0.01, z + 0.14));
    block(m, "cup", x - 0.06, x + 0.06, 1.14, 1.345, ...side(s, z + 0.03, z + 0.135));
    for (const d of [-0.775, 0.775]) {
      m.rod("spring", [x + d, 0.86, s * (z + 0.07)], [x + d, 1.39, s * (z + 0.07)], 0.022, 4, false);
      round(m, "cup", 6, x + d, 0.85, s, 0.065, z + 0.1);
    }
  });
  // the round openings, the red wheel behind them
  for (const d of [-0.62, 0.62]) round(m, "wheelShade", 8, x + d, 0.985, s, 0.08, z + 0.004);
}

/** The plate frame of a pair of drivers on side s: one plate with a foot drawn down round each axle. */
function pairFrame(m: MeshBuilder, e: number, s: number): void {
  const foot: Ring = [], top: Ring = [];
  const add = (x: number, y: number): void => { foot.push([x, y]); top.push([x, PLATE_TOP]); };
  const xs = e > 0 ? [DRIVER_X[0], DRIVER_X[1]] : [-DRIVER_X[1], -DRIVER_X[0]];
  for (const x of xs) for (const [d, y] of [[-0.95, 0.86], [-0.74, 0.74], [-0.6, 0.71], [-0.53, 0.6], [-0.5, 0.5], [0.5, 0.5], [0.53, 0.6], [0.6, 0.71], [0.74, 0.74], [0.95, 0.86]] as const) add(x + d, y);
  m.scope("plate frame", () => sheetPlate(m, "gear", s, top, foot, PLATE[0], PLATE[1]));
}

/** The brakes of a driver: a block at each tread and its hanger. */
function brakes(m: MeshBuilder, x: number): void {
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      const a = x + d * 0.83, [z0, z1] = side(s, 0.68, 0.79);
      m.scope("brake block", () => {
        block(m, "gear", Math.min(a, a + d * 0.07), Math.max(a, a + d * 0.07), 0.5, 0.78, z0, z1);
        // the sand pipe from the box down to the rail
        m.rod("spring", [x + d * 0.96, 0.72, s * 0.97], [x + d * 0.64, 0.1, s * 0.745], 0.02, 4, false);
      });
    }
}

/** The four turning units, front first, and the clip that rolls their wheels. */
export function runningGear(m: MeshBuilder): void {
  const wheelsets: Array<{ name: string; d: number }> = [];
  const add = (x: number, driver: boolean): void => {
    const name = `wheelset-${wheelsets.length + 1}`;
    wheelset(m, name, x, driver);
    wheelsets.push({ name, d: 2 * (driver ? DRIVER_R : PONY_R) });
  };
  m.scope("running gear", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front carrying truck" : "rear carrying truck", () =>
        m.bogie(() => {
          add(e * PONY_X, false);
          // the truck's inside frame, its tail toward the drivers, and the brake blocks
          for (const s of [-1, 1]) {
            const [a, b] = e > 0 ? [PONY_X - 0.75, PONY_X + 0.62] : [-PONY_X - 0.62, -PONY_X + 0.75];
            block(m, "gear", a, b, 0.4, 0.66, ...side(s, 0.5, 0.58));
            for (const d of [-1, 1]) {
              const c = e * PONY_X + d * 0.515;
              block(m, "gear", Math.min(c, c + d * 0.06), Math.max(c, c + d * 0.06), 0.32, 0.66, ...side(s, 0.68, 0.79));
            }
          }
          block(m, "gear", e > 0 ? PONY_X - 0.75 : -PONY_X + 0.67, e > 0 ? PONY_X - 0.67 : -PONY_X + 0.75, 0.42, 0.64, -0.5, 0.5);
        }));
    for (const e of [1, -1])
      m.scope(e > 0 ? "front drivers" : "rear drivers", () =>
        m.bogie(() => {
          for (const x of [DRIVER_X[1], DRIVER_X[0]]) {
            add(e * x, true);
            for (const s of [-1, 1]) driverBox(m, e * x, s);
            brakes(m, e * x);
          }
          for (const s of [-1, 1]) pairFrame(m, e, s);
        }));
  });
  // the drivers turn once a cycle, the carrying wheels 1.6 times (ten spokes: the loop closes on a spoke)
  const big = 2 * DRIVER_R, duration = (Math.PI * big) / ROLLING_SPEED;
  const times = Array.from({ length: ROLLING_SAMPLES + 1 }, (_, i) => Math.round(((i * duration) / ROLLING_SAMPLES) * 1e6) / 1e6);
  const turn = (f: number): number[] => times.flatMap((_, i) => {
    const a = (-2 * Math.PI * f * i) / ROLLING_SAMPLES;
    return [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
  });
  m.animate({ name: ROLLING_CLIP, times, tracks: wheelsets.map((w) => ({ node: w.name, path: "rotation" as const, values: turn(big / w.d) })), drive: { drive: "distance", speed: ROLLING_SPEED } });
}

/** A sand box on side s: a square head, a cover on it, the hopper tapering to its valve. */
function sandBox(m: MeshBuilder, x: number, s: number): void {
  const [z0, z1] = [0.99, 1.34], h = 0.19;
  block(m, "box", x - h, x + h, 1.04, 1.3, ...side(s, z0, z1));
  // the cover on its top
  const at = (dx: number, z: number): Vec3 => [x + dx, 1.304, s * z];
  m.facets("spring", [at(-0.1, z0 + 0.08), at(0.1, z0 + 0.08), at(0.1, z1 - 0.06), at(-0.1, z0 + 0.08), at(0.1, z1 - 0.06), at(-0.1, z1 - 0.06)], [0, 1, 0]);
  const rect = (a: number, zi: number, zo: number): Ring => [[x - a, s * zi], [x + a, s * zi], [x + a, s * zo], [x - a, s * zo]];
  const ring = (a: number, zi: number, zo: number): Ring => (s > 0 ? rect(a, zi, zo).reverse() : rect(a, zi, zo));
  m.loft("box", ring(0.11, z0 + 0.02, z1 - 0.07), 0.72, ring(h, z0, z1), 1.04, false);
  m.cap("box", ring(0.11, z0 + 0.02, z1 - 0.07), 0.72, false);
}

/** What the body carries below the sill on the +x half: main frame, sand boxes, tanks, the steps, the beam and its gear. */
export function underBody(m: MeshBuilder): void {
  m.scope("main frame", () => {
    block(m, "gear", 0, 7.4, 0.9, Y0 + 0.01, -0.6, 0.6);
    for (const s of [-1, 1]) {
      // the plate frame past the drivers: over the carrying wheel and down to the buffer beam
      const top: Ring = [[4.62, 1.415], [5.7, 1.415], [5.95, 1.415], [6.85, 1.415], [7.1, 1.415], [7.4, 1.415]];
      const foot: Ring = [[4.62, 0.86], [5.7, 0.86], [5.95, 1.08], [6.85, 1.08], [7.1, 0.86], [7.4, 0.72]];
      sheetPlate(m, "gear", s, top, foot, 0.85, 0.89);
    }
  });
  m.scope("sand boxes", () => {
    for (const x of [0.42, 2.55, 4.67]) for (const s of [-1, 1]) sandBox(m, x, s);
  });
  m.scope("tanks", () => {
    for (const s of [-1, 1]) {
      // the air tanks between the sand box and the steps, and the truck's equalizer below them
      for (const y of [1.25, 0.99]) m.sweep("box", "x", ngon(8, 0.115, Math.PI / 8, s * 1.12, y), 4.98, ngon(8, 0.115, Math.PI / 8, s * 1.12, y), 5.56);
      block(m, "gear", 5.02, 5.14, 0.2, 0.9, ...side(s, 0.9, 1.0));
      m.rod("spring", [4.55, 0.78, s * 0.97], [5.9, 0.7, s * 0.97], 0.03, 6);
    }
  });
  m.scope("steps", () => {
    for (const s of [-1, 1]) {
      for (const y of [1.255, 0.875, 0.48]) block(m, "step", 5.62, 6.5, y, y + 0.035, ...side(s, 1.2, 1.46));
      for (const x of [5.63, 6.49]) block(m, "gear", x - 0.025, x + 0.025, 0.47, Y0 + 0.01, ...side(s, 1.41, 1.45));
    }
  });
  beam(m);
}

/** The buffer beam, buffers, coupling, hoses, the corner lamps' posts and the rail guards. */
function beam(m: MeshBuilder): void {
  const F = N + 0.015;
  m.scope("buffer beam", () => {
    const ring: Ring = [[F, -1.0], [F - 0.14, -1.24], [7.28, -1.24], [7.28, 1.24], [F - 0.14, 1.24], [F, 1.0]];
    m.prism("gear", ring, 0.86, 1.2);
    m.cap("gear", ring, 0.86, false);
    // the step plate on the beam, light along its edge
    const tread: Ring = [[F + 0.07, -0.98], [F - 0.1, -1.27], [7.28, -1.27], [7.28, 1.27], [F - 0.1, 1.27], [F + 0.07, 0.98]];
    m.prism("step", tread, 1.2, 1.222);
    m.cap("gear", tread, 1.2, false);
  });
  m.scope("buffers", () => {
    for (const z of [-0.875, 0.875])
      m.scope(z > 0 ? "right" : "left", () => {
        const y = 1.05, r = (k: number, n = 10): Ring => ngon(n, k, Math.PI / n, z, y);
        block(m, "gear", F - 0.01, F + 0.035, y - 0.17, y + 0.17, z - 0.17, z + 0.17);
        m.sweep("gear", "x", r(0.145), F + 0.03, r(0.125), HALF - 0.28);
        m.sweep("cup", "x", r(0.085, 6), HALF - 0.29, r(0.085, 6), HALF - 0.05, false);
        // the big round plate: a white ring round a dark, slightly domed middle
        m.sweep("bufferRim", "x", r(0.235, 15), HALF - 0.055, r(0.235, 15), HALF - 0.012);
        plug(m, "bufferFace", r(0.192, 15).map(([a, b]): Vec3 => [HALF - 0.013, b, a]), r(0.1, 15).map(([a, b]): Vec3 => [HALF, b, a]), [1, 0, 0]);
      });
  });
  m.scope("coupling", () => {
    block(m, "gear", F, F + 0.05, 0.93, 1.17, -0.2, 0.2);
    block(m, "cup", F + 0.04, F + 0.34, 1.0, 1.08, -0.035, 0.035);
    block(m, "cup", F + 0.27, F + 0.34, 1.07, 1.15, -0.03, 0.03);
    for (const z of [-0.07, 0.07]) m.rod("cup", [F + 0.2, 1.03, z], [F + 0.24, 0.72, z], 0.018, 4);
    m.rod("cup", [F + 0.24, 0.73, -0.13], [F + 0.24, 0.73, 0.13], 0.032, 5);
    for (const z of [-0.06, 0.06]) m.rod("cup", [F + 0.24, 0.72, z], [F + 0.18, 0.46, z * 0.6], 0.016, 4);
    block(m, "cup", F + 0.15, F + 0.21, 0.43, 0.48, -0.07, 0.07);
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      for (const [z, drop] of [[0.34, 0.42], [0.5, 0.36]] as const) {
        pipe(m, "gasket", [[F - 0.02, 0.98, s * z], [F + 0.12, 0.96, s * z], [F + 0.19, 0.7, s * (z + 0.02)], [F + 0.14, drop, s * (z + 0.06)], [F + 0.03, drop + 0.1, s * (z + 0.12)]], 0.024, 4);
        if (z < 0.4) block(m, "red", F + 0.05, F + 0.1, 0.99, 1.03, ...side(s, z - 0.03, z + 0.05));
      }
      // the heating cable's socket on its post at the beam's end, its cable hanging in a loop
      m.rod("gear", [F - 0.1, 1.2, s * 1.14], [F - 0.1, 1.5, s * 1.14], 0.03, 6);
      block(m, "gear", F - 0.16, F - 0.03, 1.36, 1.56, ...side(s, 1.08, 1.2));
      pipe(m, "gasket", [[F - 0.08, 1.38, s * 1.17], [F + 0.03, 1.05, s * 1.2], [F + 0.01, 0.56, s * 1.15], [F - 0.05, 0.47, s * 1.05], [F - 0.05, 0.62, s * 0.95], [F - 0.06, 0.88, s * 0.92]], 0.02, 4);
    }
  });
  m.scope("rail guards", () => {
    for (const s of [-1, 1]) {
      const [z0, z1] = side(s, 0.68, 0.79);
      m.sweep("guard", "z", [[7.54, 0.87], [7.34, 0.87], [7.42, 0.12], [7.47, 0.12]], z0, [[7.54, 0.87], [7.34, 0.87], [7.42, 0.12], [7.47, 0.12]], z1);
    }
    block(m, "guard", 7.42, 7.47, 0.36, 0.42, -0.69, 0.69);
  });
}

/** The magnet of the train control between the two middle sand boxes. */
export function controlMagnet(m: MeshBuilder): void {
  m.scope("control magnet", () => {
    block(m, "red", -0.28, 0.28, 0.12, 0.3, 0.98, 1.16);
    block(m, "gear", -0.05, 0.05, 0.29, 1.0, 1.02, 1.1);
  });
}
