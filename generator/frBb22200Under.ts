// What the SNCF BB 22200 (frBb22200.ts) stands on and carries on its roof, measured with the body.
//
// Under each bogie's middle the body comes down in two tapering brackets with an arch between them, each on a
// stack of rubber; the outer axle's box sits in a step frame of bright bars, a coil spring stands outboard of
// every axle, one motor's gear case fills the middle. Tanks hang along both sides. On the roof the resistors'
// louvred hood stands off the middle, with the breakers, their ribbed insulators and a line on posts along
// the whole roof between the two single-arm pantographs; the horns look out over each cab.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { boss } from "./cd130Body.ts";
import { rect, singleArm, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import { faceAt, wallAt } from "./smallDieselKit.ts";
import { block, plate, side } from "./vehicleParts.ts";
import { bentRod } from "./atObb1142Body.ts";
import { BEAM, BEAM_Y, CROWN, SILL, TANK, type Bb22200Paint } from "./frBb22200Body.ts";

export const BUFFERS = 8.74, PIVOT = 4.847, HALF_BASE = 1.4, WHEEL_R = 0.625;
const BUFFER_Z = 0.92, BUFFER_Y = 0.985;

// --- the ends ----------------------------------------------------------------------------------------

function endGear(m: MeshBuilder, e: number, p: Bb22200Paint): void {
  const n: Vec3 = [e, 0, 0], X = (x: number): number => e * x;
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * BUFFER_Z, y = BUFFER_Y, tube = (mat: string, r0: number, r1: number, a: number, b: number) => m.sweep(mat, "x", ngon(12, r0, Math.PI / 12, z, y), X(a), ngon(12, r1, Math.PI / 12, z, y), X(b));
        block(m, p.beam[1], ...side(e, BEAM, BEAM + 0.03), y - 0.16, y + 0.17, z - 0.2, z + 0.2);
        tube(p.scheme === "enVoyage" ? "bracket" : "bufferCase", 0.15, 0.135, BEAM + 0.03, 8.44);
        tube("steel", 0.105, 0.105, 8.44, BUFFERS - 0.06);
        const head = (u: number, v: number, k: number): Ring => [[z - u + k, y - v], [z + u - k, y - v], [z + u, y - v + k], [z + u, y + v - k], [z + u - k, y + v], [z - u + k, y + v], [z - u, y + v - k], [z - u, y - v + k]];
        m.sweep("bufferHead", "x", head(0.31, 0.185, 0.08), X(BUFFERS - 0.065), head(0.342, 0.207, 0.09), X(BUFFERS - 0.004));
        surfaceDecal(m, "bufferWear", faceAt(e, BUFFERS), n, [head(0.23, 0.14, 0.09)], 0);
      });
  });
  m.scope("coupling", () => {
    block(m, "coupling", ...side(e, BEAM, BEAM + 0.05), 0.79, 1.06, -0.2, 0.2);
    m.rod("steel", [X(BEAM + 0.03), 0.92, 0], [X(BEAM + 0.3), 0.92, 0], 0.045, 6);
    m.rod("rust", [X(BEAM + 0.28), 0.9, 0], [X(BEAM + 0.36), 1.06, 0], 0.045, 6);
    for (const z of [-0.075, 0.075]) m.rod("coupling", [X(BEAM + 0.22), 0.93, z], [X(BEAM + 0.25), 0.62, z], 0.024, 5);
    m.rod("coupling", [X(BEAM + 0.25), 0.66, -0.13], [X(BEAM + 0.25), 0.66, 0.13], 0.03, 6);
    m.rod("rust", [X(BEAM + 0.25), 0.7, 0], [X(BEAM + 0.25), 0.42, 0], 0.04, 6);
  });
  m.scope("hoses", () => {
    for (const z of [-0.47, -0.3, 0.3, 0.47]) {
      block(m, "bracket", ...side(e, BEAM, BEAM + 0.09), 1.05, 1.12, z - 0.035, z + 0.035);
      bentRod(m, "hose", ([[BEAM + 0.05, 1.09, z], [BEAM + 0.2, 1.1, z * 0.97], [BEAM + 0.3, 0.92, z * 0.9], [BEAM + 0.27, 0.68, z * 0.92], [BEAM + 0.14, 0.62, z * 1.05]] as const).map(([x, y, w]): Vec3 => [X(x), y, w]), 0.029, 4);
    }
    for (const s of [-1, 1]) {
      // the heating cable, slung from the headstock's corner round under the buffer
      bentRod(m, "hose", ([[BEAM + 0.02, 1.02, 1.3], [BEAM + 0.13, 0.95, 1.31], [BEAM + 0.17, 0.62, 1.22], [BEAM + 0.2, 0.5, 0.98], [BEAM + 0.16, 0.6, 0.72], [BEAM + 0.02, 0.78, 0.6]] as const).map(([x, y, w]): Vec3 => [X(x), y, s * w]), 0.022, 4);
      block(m, "coupling", ...side(e, BEAM - 0.02, BEAM + 0.09), 0.93, 1.1, ...side(s, 1.25, 1.33));
      m.rod("signal", [X(BEAM + 0.06), 1.1, s * 0.62], [X(BEAM + 0.06), 1.2, s * 0.62], 0.018, 5);
    }
  });
  m.scope("plough", () => {
    // the curved blade by station: z, x of its lip, foot and head; the lip stands forward of the sheet
    const st: ReadonlyArray<readonly [number, number, number, number]> = [[-1.4, 8.02, 0.36, 0.58], [-1.2, 8.22, 0.25, 0.54], [-0.9, 8.38, 0.17, 0.5], [-0.45, 8.47, 0.14, 0.47], [0, 8.5, 0.14, 0.47], [0.45, 8.47, 0.14, 0.47], [0.9, 8.38, 0.17, 0.5], [1.2, 8.22, 0.25, 0.54], [1.4, 8.02, 0.36, 0.58]];
    const rows = (q: readonly [number, number, number, number], d: number): Vec3[] => [[X(q[1] - 0.12 - d), q[3], q[0]], [X(q[1] - 0.1 - d), q[2] + (q[3] - q[2]) * 0.4, q[0]], [X(q[1] - d), q[2], q[0]]];
    for (let i = 1; i < st.length; i++) {
      const out: Vec3[] = [], back: Vec3[] = [], rim: Vec3[] = [], a = rows(st[i - 1]!, 0), b = rows(st[i]!, 0), c = rows(st[i - 1]!, 0.025), d = rows(st[i]!, 0.025);
      for (let k = 1; k < 3; k++) {
        out.push(a[k - 1]!, b[k - 1]!, b[k]!, a[k - 1]!, b[k]!, a[k]!);
        back.push(c[k - 1]!, d[k - 1]!, d[k]!, c[k - 1]!, d[k]!, c[k]!);
      }
      rim.push(a[0]!, b[0]!, d[0]!, a[0]!, d[0]!, c[0]!);
      const o: Vec3 = [e, 0.1, (i - 4.5) * 0.35];
      m.facets("plough", out, o);
      m.facets("underframe", back, [-e, -0.1, -(i - 4.5) * 0.35]);
      m.facets("plough", rim, [0, 1, 0]);
      m.facets("plough", [a[2]!, b[2]!, d[2]!, a[2]!, d[2]!, c[2]!], [0, -1, 0]);
    }
    block(m, "underframe", ...side(e, 7.1, 8.04), 0.55, 1.18, -0.8, 0.8);
    for (const [k, o] of [[0, -1], [8, 1]] as const) {
      const a = rows(st[k]!, 0), c = rows(st[k]!, 0.025);
      m.facets("plough", [a[0]!, a[1]!, c[1]!, a[0]!, c[1]!, c[0]!, a[1]!, a[2]!, c[2]!, a[1]!, c[2]!, c[1]!], [0, 0, o]);
    }
    for (const z of [-0.62, 0.62]) sweepZ(m, "underframe", ([[8.0, BEAM_Y - 0.002], [8.14, BEAM_Y - 0.002], [8.36, 0.36], [8.28, 0.32]] as const).map(([a, y]): [number, number] => [X(a), y]), [z - 0.04, z + 0.04]);
    for (const s of [-1, 1]) sweepZ(m, "underframe", ([[7.75, 0.95], [7.88, 0.92], [7.99, 0.42], [7.9, 0.4]] as const).map(([a, y]): [number, number] => [X(a), y]), side(s, 1.2, 1.26));
  });
}

// --- the bogies --------------------------------------------------------------------------------------

function wheelset(m: MeshBuilder, x: number): void {
  const r = WHEEL_R, ay = r * Math.cos(Math.PI / 20), axle = ngon(8, 0.09, 0, x, ay);
  m.sweep("steel", "z", axle, -0.7, axle, 0.7, false);
  for (const s of [-1, 1]) {
    sweepZ(m, "tyre", ngon(20, r, Math.PI / 20, x, ay), side(s, 0.665, 0.8));
    surfaceDecal(m, "wheel", wallAt(s, 0.8), [0, 0, s], [ngon(20, 0.585, Math.PI / 20, x, ay)], 0.006);
    m.scope("axle box", () => {
      boss(m, "bogie", "z", ngon(12, 0.225, Math.PI / 12, x, ay), s * 0.806, s * 1.13);
      boss(m, "bogieLight", "z", ngon(10, 0.15, Math.PI / 10, x, ay), s * 1.13, s * 1.2);
      boss(m, "steel", "z", ngon(8, 0.075, Math.PI / 8, x, ay), s * 1.2, s * 1.27);
    });
  }
}

/** A coil spring as a stack of rounds, wide and narrow by turns. */
function spring(m: MeshBuilder, x: number, z: number, y0: number, y1: number, turns: number): void {
  const k = turns * 2, ring = (i: number): Ring => ngon(6, i % 2 ? 0.13 : 0.085, Math.PI / 6, x, z), y = (i: number): number => y0 + ((y1 - y0) * i) / k;
  for (let i = 0; i < k; i++) m.loft("spring", ring(i), y(i), ring(i + 1), y(i + 1), false);
}

function bogie(m: MeshBuilder, xc: number): void {
  const out = Math.sign(xc), at = (d: number): number => xc + out * d, cell = (a: number, b: number): [number, number] => { const [p, q] = [at(a), at(b)]; return p < q ? [p, q] : [q, p]; };
  for (const d of [-HALF_BASE, HALF_BASE]) m.scope("wheelset", () => wheelset(m, xc + d));
  const poly = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([d, y]): [number, number] => [at(d), y]);
  for (const s of [-1, 1]) {
    m.scope("frame", () => {
      // the side beam: deep between the axles, rising over them, with a flange along its foot
      sweepZ(m, "bogie", poly([[-0.85, 0.27], [0.85, 0.27], [1.02, 0.6], [-1.02, 0.6]]), side(s, 0.83, 1.02));
      sweepZ(m, "bogie", poly([[-2.0, 0.87], [2.0, 0.87], [2.0, 1.0], [-2.0, 1.0]]), side(s, 0.83, 0.95));
      sweepZ(m, "bogie", poly([[-0.6, 0.6], [0.6, 0.6], [0.75, 0.87], [-0.75, 0.87]]), side(s, 0.83, 0.95));
      block(m, "bogieLight", ...cell(-0.86, 0.86), 0.25, 0.285, ...side(s, 0.835, 1.12));
      for (const d of [-0.62, 0.58]) sweepZ(m, "bogieLight", poly([[d - 0.03, 0.29], [d + 0.03, 0.29], [d + 0.03, 0.44], [d - 0.03, 0.44]]), side(s, 1.02, 1.3));
      // the gear case bulging out between the stacks
      sweepZ(m, "gear", poly([[-0.3, 0.27], [0.33, 0.27], [0.36, 0.55], [0.22, 0.7], [-0.18, 0.7], [-0.3, 0.6]]), side(s, 1.02, 1.2));
    });
    for (const k of [-1, 1])
      m.scope(k > 0 ? "outer axle" : "inner axle", () => {
        const a = k * HALF_BASE;
        // the arm from under the box out to the spring's pan
        sweepZ(m, "bogie", poly([[a - k * 0.18, 0.36], [a + k * 0.3, 0.27], [a + k * 0.72, 0.36], [a + k * 0.72, 0.41], [a + k * 0.2, 0.47], [a - k * 0.18, 0.47]]), side(s, 0.9, 1.22));
        spring(m, at(a + k * 0.5), s * 1.07, 0.41, 0.93, 3);
        block(m, "bogie", ...cell(a + k * 0.5 - 0.15, a + k * 0.5 + 0.15), 0.93, 0.98, ...side(s, 0.92, 1.22));
      });
    m.scope("step frame", () => {
      // two bright posts, a tread at the foot and one at the head round the outer box
      for (const d of [1.1, 1.7]) {
        sweepZ(m, "stepBar", poly([[d - 0.03, 0.42], [d + 0.03, 0.42], [d + 0.03, 0.86], [d - 0.03, 0.86]]), side(s, 1.3, 1.36));
        sweepZ(m, "stepBar", poly([[d - 0.02, 0.4], [d + 0.02, 0.4], [d + 0.02, 0.58], [d - 0.02, 0.46]]), side(s, 1.12, 1.3));
        block(m, "bogie", ...cell(d - 0.03, d + 0.03), 0.84, 0.9, ...side(s, 0.95, 1.3));
      }
      block(m, "stepBar", ...cell(1.05, 1.76), 0.395, 0.425, ...side(s, 1.14, 1.39));
      block(m, "stepBar", ...cell(1.02, 1.78), 0.875, 0.905, ...side(s, 1.16, 1.39));
    });
    m.scope("dampers", () => {
      const v = (d: number, y: number): Vec3 => [at(d), y, s * 1.22];
      m.rod("steel", v(-1.02, 0.42), v(-1.05, 0.68), 0.02, 5);
      m.rod("bogieLight", v(-1.05, 0.66), v(-1.08, 1.0), 0.036, 6);
      m.rod("rust", [at(-0.25), 0.9, s * 1.05], [at(0.27), 0.92, s * 1.05], 0.055, 6);
    });
  }
  for (const d of [-2.02, 2.02]) block(m, "bogie", ...cell(d - 0.06, d + 0.06), 0.86, 0.99, -0.85, 0.85);
  // the motors and cross members between the wheels, as one dark mass
  block(m, "underframe", xc - 2.15, xc + 2.15, 0.34, 1.0, -0.62, 0.62);
  const motor = ngon(8, 0.38, Math.PI / 8, xc, 0.62);
  m.sweep("underframe", "z", motor, -0.78, motor, 0.78);
}

function bodyGear(m: MeshBuilder): void {
  for (const e of [-1, 1])
    for (const s of [-1, 1])
      m.scope(`${e > 0 ? "front" : "rear"} ${s > 0 ? "right" : "left"}`, () => {
        const x = (d: number): number => e * (PIVOT + d);
        m.scope("brackets", () => {
          for (const k of [-1, 1]) {
            const c = k > 0 ? 0.53 : 0.65, o = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([d, y]): [number, number] => [x(k * d), y]);
            plate(m, "hanger", o([[c + 0.2, 0.73], [c + 0.23, 0.9], [c + 0.27, SILL + 0.03], [c - 0.12, SILL + 0.03], [0, SILL + 0.03]]), o([[c - 0.19, 0.73], [c - 0.2, 0.86], [c - 0.26, 0.97], [c - 0.37, 1.04], [0, 1.06]]), ...side(s, 1.1, 1.4));
            m.scope("rubber stack", () => {
              const cell = (h: number): [number, number] => { const [a, b] = [x(k * c) - h, x(k * c) + h]; return [a, b]; };
              for (const [y0, y1, h, z1, mat] of [[0.69, 0.728, 0.24, 1.43, "stepBar"], [0.65, 0.68, 0.23, 1.42, "hanger"], [0.475, 0.65, 0.2, 1.38, "rubberStack"], [0.44, 0.475, 0.24, 1.42, "stepBar"]] as const) block(m, mat, ...cell(h), y0, y1, ...side(s, 1.1, z1));
              surfaceDecal(m, "bogieLight", wallAt(s, 1.38), [0, 0, s], [0.51, 0.545, 0.58, 0.615].map((y) => rect(x(k * c) - 0.19, y, x(k * c) + 0.19, y + 0.007)), 0.004);
            });
          }
        });
        m.scope("pipes", () => {
          // two brake pipes bent down ahead of the outer spring
          for (const [y, d] of [[0.62, 0], [0.5, 0.05]] as const) bentRod(m, "pipe", [[e * (7.02 + d), y - 0.02, s * 1.22], [e * (7.4 + d), y, s * 1.22], [e * (7.52 + d), y + 0.12, s * 1.2], [e * (7.52 + d), 0.98, s * 1.2]], 0.026, 4);
          bentRod(m, "hose", [[x(-1.55), 1.06, s * 1.3], [x(-1.62), 0.72, s * 1.32], [x(-1.5), 0.6, s * 1.3], [x(-1.32), 0.66, s * 1.26]], 0.016, 4);
        });
      });
  m.scope("tanks", () => {
    const { x: [a, b], y, z, r } = TANK;
    for (const s of [-1, 1]) m.scope(s > 0 ? "right tank" : "left tank", () => {
      const at = (k: number): Ring => ngon(12, r * k, Math.PI / 12, s * z, y);
      m.sweep("tank", "x", at(1), a + 0.07, at(1), b - 0.07, false);
      m.sweep("tank", "x", at(0.6), a, at(1), a + 0.07);
      m.sweep("tank", "x", at(1), b - 0.07, at(0.6), b);
      for (const u of [a + 0.35, (a + b) / 2, b - 0.35]) {
        m.sweep("tankStrap", "x", at(1.035), u - 0.022, at(1.035), u + 0.022);
        if (Math.abs(u - (a + b) / 2) > 0.1) block(m, "underframe", u - 0.03, u + 0.03, y + r * 0.8, SILL + 0.03, ...side(s, z - 0.09, z + 0.09));
      }
      // the tapering posts by the tanks' ends
      for (const q of [-2.09, 2.52]) {
        sweepZ(m, "hanger", [[q - 0.14, SILL + 0.03], [q + 0.14, SILL + 0.03], [q + 0.06, 0.7], [q - 0.06, 0.7]], side(s, 1.2, 1.38));
      }
    });
    block(m, "underframe", -1.7, 1.9, 0.5, 1.12, -0.7, 0.7);
  });
}

export function bb22200Under(m: MeshBuilder, p: Bb22200Paint): void {
  m.scope("bogies", () => {
    for (const e of [-1, 1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * PIVOT)));
  });
  for (const e of [-1, 1]) m.scope(e > 0 ? "front end" : "rear end", () => endGear(m, e, p));
  m.scope("body gear", () => bodyGear(m));
}

// --- the roof -----------------------------------------------------------------------------------------

/** The resistors' hood: its ends, its section (z, y) and the foot of its sloping end over cab 2's side. */
export const HOOD = { x: [-2.4, 2.1], slope: -2.92, section: [[0.82, CROWN - 0.07], [0.72, 4.07], [0.4, 4.31]] } as const;
/** The posts of the line along the right of the roof: x. */
export const POSTS = [-5.59, -4.73, -4.39, -2.66, -0.93, 1.27, 1.6, 2.94, 4.26, 5.59] as const;

/** A ribbed insulator standing on the roof. */
function post(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, k = 3): void {
  const h = (y1 - y0) / k, wide = ngon(6, r, 0, x, z), core = ngon(6, r * 0.55, 0, x, z);
  for (let i = 0; i < k; i++) { m.loft("insulator", core, y0 + h * i, wide, y0 + h * (i + 0.35), false); m.loft("insulator", wide, y0 + h * (i + 0.35), core, y0 + h * (i + 1), i === k - 1); }
}
/** One lying along the roof. */
function lying(m: MeshBuilder, x0: number, x1: number, z: number, y: number, r: number, k: number): void {
  const h = (x1 - x0) / k, wide = ngon(8, r, Math.PI / 8, z, y), core = ngon(8, r * 0.62, Math.PI / 8, z, y);
  for (let i = 0; i < k; i++) { m.sweep("insulator", "x", core, x0 + h * i, wide, x0 + h * (i + 0.45), i === 0); m.sweep("insulator", "x", wide, x0 + h * (i + 0.45), core, x0 + h * (i + 1), i === k - 1); }
}

export function bb22200Roof(m: MeshBuilder): void {
  const top = CROWN;
  m.scope("resistor hood", () => {
    const sec = (k: number): Ring => { const h = HOOD.section.map(([z, y]): [number, number] => [z, CROWN - 0.07 + (y - CROWN + 0.07) * k]); return [...h, ...h.map(([z, y]): [number, number] => [-z, y]).reverse()]; };
    const [x0, x1] = HOOD.x;
    m.sweep("hood", "x", sec(1), x0, sec(1), x1);
    m.sweep("hood", "x", sec(0.35), HOOD.slope, sec(1), x0);
    for (const s of [-1, 1]) {
      const flank = (lo: readonly [number, number], hi: readonly [number, number]): Place => {
        const l = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
        return (u, t, d) => [u, lo[1] + (hi[1] - lo[1]) * t + ((lo[0] - hi[0]) / l) * d, s * (lo[0] + (hi[0] - lo[0]) * t + ((hi[1] - lo[1]) / l) * d)];
      };
      const [a, b, c] = HOOD.section, low = flank(a, b), high = flank(b, c), n: Vec3 = [0, 0.5, s];
      m.scope(s > 0 ? "right louvres" : "left louvres", () => {
        for (let i = 0; i < 4; i++) {
          const u = -1.3 + i * 0.77, v = u + 0.7;
          surfaceDecal(m, "louvre", low, n, [rect(u, 0.38, v, 0.97)], 0.004);
          for (const t of [0.5, 0.68, 0.86]) {
            const p = low(0, t, 0);
            block(m, "slat", u + 0.02, v - 0.02, p[1] - 0.008, p[1] + 0.014, ...side(s, Math.abs(p[2]) - 0.01, Math.abs(p[2]) + 0.03));
          }
        }
        surfaceDecal(m, "roofSeam", high, n, [-1.65, -0.55, 0.6, 1.75].map((u) => rect(u - 0.01, 0.02, u + 0.01, 0.98)), 0.004);
        surfaceDecal(m, "roofSeam", low, n, [-2.36, -1.65].map((u) => rect(u - 0.01, 0.1, u + 0.01, 0.98)), 0.004);
      });
    }
  });
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () => {
        // hinged toward the middle, the knee out over its cab, the head back over the hinge
        const xc = e * 6.2, y = 3.96;
        singleArm(m, { xc, ownInsulators: true, roofY: top, baseY: y, h: -e, raised: e < 0, lower: 1.53, upper: 2.75, armMat: "pantoArm" });
        for (const [d, z] of [[-0.55, -0.45], [-0.55, 0.45], [0.55, -0.45], [0.55, 0.45]] as const) post(m, xc + d, z, top - 0.005, y + 0.002, 0.11, 3);
        // its springs and the drive's cylinder between the rails
        for (const z of [-0.2, 0.2]) m.rod("spring", [xc - e * 0.42, y + 0.1, z], [xc + e * 0.35, y + 0.1, z], 0.05, 6);
        block(m, "pantograph", ...side(e, 5.62, 5.95), y + 0.06, y + 0.2, -0.24, 0.24);
      });
  });
  m.scope("breakers", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front breaker" : "rear breaker", () => {
        const z = -0.5, y = 4.0, [a, b] = side(e, 4.05, 4.52), [c, d] = side(e, 4.52, 5.12);
        // the breaker's drum lying along the left of the roof, its ribbed insulator toward the pantograph
        m.sweep("breaker", "x", ngon(8, 0.15, Math.PI / 8, z, y), a, ngon(8, 0.15, Math.PI / 8, z, y), b);
        lying(m, c, d, z, y, 0.14, 4);
        for (const x of [4.16, 4.42]) block(m, "roofBox", e * x - 0.05, e * x + 0.05, top - 0.01, y - 0.1, z - 0.16, z + 0.16);
        post(m, e * 5.2, z, top - 0.005, y + 0.12, 0.12, 3);
        for (const x of [4.2, 4.45]) block(m, "breaker", e * x - 0.07, e * x + 0.07, y + 0.12, y + 0.2, z - 0.07, z + 0.07);
        bentRod(m, "bar", [[e * 5.2, y + 0.12, z], [e * 5.3, y + 0.2, z], [e * 5.55, 4.06, -0.42]], 0.018, 4);
        // the box beside the hood, the arrester across the roof
        block(m, "roofBox", ...side(e, 3.28, 3.95), top - 0.01, 3.96, -0.88, -0.2);
        block(m, "roofBox", ...side(e, 3.25, 3.98), 3.96, 3.985, -0.91, -0.17);
        for (const x of [3.35, 3.88]) post(m, e * x, 0.1, top - 0.005, 4.0, 0.085, 2);
        m.rod("bar", [e * 3.3, 4.02, 0.1], [e * 4.5, 4.02, 0.1], 0.022, 5);
        post(m, e * 4.5, 0.1, top - 0.005, 4.02, 0.085, 2);
      });
  });
  m.scope("roof line", () => {
    const z = 0.6, y = 4.07;
    for (const x of POSTS) { post(m, x, Math.abs(x) < 2.5 ? 0.92 : z, Math.abs(x) < 2.5 ? 3.68 : top - 0.005, y, 0.1, 2); }
    // along the posts, stepping out round the hood
    bentRod(m, "bar", [[-5.62, y + 0.02, z], [-4.39, y + 0.02, z], [-2.95, y + 0.03, z], [-2.55, y + 0.04, 0.92], [2.0, y + 0.04, 0.92], [2.55, y + 0.03, z], [4.26, y + 0.02, z], [5.62, y + 0.02, z]], 0.024, 5);
    for (const e of [-1, 1]) {
      m.scope("isolator", () => {
        // a knife switch's arm across to the pantograph and a clamp on each pair of posts
        m.rod("bar", [e * 4.39, y + 0.05, z], [e * 4.5, 4.03, 0.1], 0.018, 4);
        block(m, "breaker", ...side(e, 4.28, 4.84), y - 0.01, y + 0.06, z - 0.05, z + 0.05);
        m.rod("bar", [e * 5.59, y + 0.02, z], [e * 5.62, 4.02, 0.45], 0.018, 4);
      });
      lying(m, ...side(e, 2.98, 3.32), z, y - 0.02, 0.095, 3);
    }
  });
  m.scope("cab roofs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front" : "rear", () => {
        for (const [z, len] of [[-0.06, 0.45], [0.18, 0.36]] as const) {
          const x = e * 7.32, y = 3.86, bell = ngon(8, 0.095, Math.PI / 8, z * -e, y), pipe = ngon(8, 0.038, Math.PI / 8, z * -e, y);
          m.sweep("horn", "x", pipe, x, pipe, x + e * len * 0.55, false);
          m.sweep("horn", "x", pipe, x + e * len * 0.55, bell, x + e * len);
          surfaceDecal(m, "pocket", faceAt(e, 7.32 + len), [e, 0, 0], [ngon(8, 0.075, Math.PI / 8, z * -e, y)], 0.004);
        }
        block(m, "roofBox", ...side(e, 7.3, 7.42), top - 0.05, 3.83, -0.3, 0.3);
        // the filter's drum behind the horns, the radio's aerial before them
        m.sweep("roofBox", "x", ngon(8, 0.1, Math.PI / 8, e * 0.42, 3.83), e * 6.98, ngon(8, 0.1, Math.PI / 8, e * 0.42, 3.83), e * 7.24);
        m.prism("roofBox", ngon(8, 0.06, 0, e * 7.5, e * 0.55), 3.66, 3.76);
        m.rod("steel", [e * 7.5, 3.75, e * 0.55], [e * 7.5, 3.98, e * 0.55], 0.012, 4);
      });
  });
}
