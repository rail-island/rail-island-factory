// What the Renfe 354 (es354.ts) carries below and above its skin (es354Body.ts), measured through the same cameras: the cream
// boxes 0.15 m proud of the bumper with the large oblong buffer plates (0.79 x 0.42 m, the axis nearer their pointed inner end),
// the blue apron that curves in under the bumper over the front half of the leading wheel to a flat plough, the bogies 11.24 m
// apart with a 3.22 m wheelbase, open to the wheels, the blue tank skirt between them with raked ends, and on the roof one
// spine of trapezoid section at 3.40 m from cab to cab whose upright ends carry the twin headlight.
// Metres, +X forward, wheel contact at y = 0. No `node:` imports.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { lerpTable, sweepZ } from "./czElectricKit.ts";
import { coil } from "./cd163.ts";
import { exhaust } from "./dieselParts.ts";
import { FOOT_Y, HW, NOSE, PLAN, arcAtX, on, skin } from "./es354Body.ts";

type Pt = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;

/** Over the buffers; the buffers' axis. */
export const HALF = 9.96;
export const BUFFER = { y: 1.025, z: 0.94 } as const;

const quad = (out: Vec3[], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void => { out.push(a, b, c, a, c, d); };

// --- the apron ---------------------------------------------------------------------------------

/** How far the apron draws in under the body, by height; its rear edge down over the leading wheel [x, y]. */
const INSET: Table = [[0.3, 0.23], [0.38, 0.12], [0.47, 0.05], [0.62, 0.012], [0.97, 0]];
const REAR_EDGE: Table = [[7.36, 0.97], [7.76, 0.45], [7.93, 0.3]];
/** The apron's half width at the leading wheel. */
const halfAt = (y: number): number => HW - 0.004 - lerpTable(INSET, y);
const ROWS = [0.3, 0.38, 0.47, 0.62, 0.97];

function apron(m: MeshBuilder): void {
  const end = arcAtX(REAR_EDGE[0]![0]);
  const plan: number[] = [0];
  for (let i = 1; i < PLAN.length; i++) plan.push(plan[i - 1]! + Math.hypot(PLAN[i]![0] - PLAN[i - 1]![0], PLAN[i]![1] - PLAN[i - 1]![1]));
  const cols = [...plan, end, ...[7.52, 7.76, 7.93, 8.1, 8.85].map(arcAtX)].sort((a, b) => a - b).filter((a, i, all) => i === 0 || a - all[i - 1]! > 1e-6);
  const xAt = (a: number): number => (a < plan[2]! ? NOSE : skin(a, 2, 0).p[0]);
  for (const g of [1, -1])
    m.scope(g > 0 ? "left" : "right", () => {
      const back: Vec3[] = [];
      for (let i = 1; i < cols.length; i++) {
        const a = cols[i - 1]!, b = cols[i]!, xa = xAt(a), xb = xAt(b), n = skin((g * (a + b)) / 2, 2, 0).n;
        const topA = lerpTable(FOOT_Y, xa), topB = lerpTable(FOOT_Y, xb), lowA = lerpTable(REAR_EDGE, xa), lowB = lerpTable(REAR_EDGE, xb);
        for (let r = 1; r < ROWS.length; r++) {
          const clamp = (y: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, y));
          const ya0 = clamp(ROWS[r - 1]!, lowA, topA), ya1 = clamp(ROWS[r]!, lowA, topA), yb0 = clamp(ROWS[r - 1]!, lowB, topB), yb1 = clamp(ROWS[r]!, lowB, topB);
          if (ya1 - ya0 < 1e-6 && yb1 - yb0 < 1e-6) continue;
          const at = (u: number, y: number, d: number): Vec3 => on(g * u, y, d - lerpTable(INSET, y));
          const face: Vec3[] = [];
          if (yb1 - yb0 > 1e-6) face.push(at(a, ya0, 0), at(b, yb0, 0), at(b, yb1, 0));
          if (ya1 - ya0 > 1e-6) face.push(at(a, ya0, 0), at(b, yb1, 0), at(a, ya1, 0));
          const slope = (lerpTable(INSET, ROWS[r - 1]!) - lerpTable(INSET, ROWS[r]!)) / (ROWS[r]! - ROWS[r - 1]!);
          m.facets("blue", face, [n[0], -slope, n[2]]);
          // its inside, seen past the wheel
          if (xb < 7.94) for (let k = 0; k < face.length; k++) { const p = face[k]!; back.push([p[0] - n[0] * 0.03, p[1], p[2] - n[2] * 0.03]); }
        }
      }
      m.scope("inside", () => m.facets("underframe", back, [-0.2, 0, g]));
      // the edge's thickness over the wheel
      m.scope("edge", () => {
        const pts: Vec3[] = [];
        for (let i = 1; i < REAR_EDGE.length; i++) {
          const [x0, y0] = REAR_EDGE[i - 1]!, [x1, y1] = REAR_EDGE[i]!;
          const p = (x: number, y: number, d: number): Vec3 => on(g * arcAtX(x), y, d - lerpTable(INSET, y));
          quad(pts, p(x0, y0, 0), p(x1, y1, 0), p(x1, y1, -0.03), p(x0, y0, -0.03));
        }
        m.facets("blueDark", pts, [-1, -0.7, 0]);
      });
    });
  // a bulkhead ahead of the wheel closes it behind
  m.scope("bulkhead", () => {
    const x = 7.94, r = [0.3, 0.38, 0.47, 0.62, 1.115].map((y): Pt => [halfAt(y), y]);
    const pts: Vec3[] = [];
    for (let i = 1; i < r.length; i++) quad(pts, [x, r[i - 1]![1], -r[i - 1]![0]], [x, r[i - 1]![1], r[i - 1]![0]], [x, r[i]![1], r[i]![0]], [x, r[i]![1], -r[i]![0]]);
    m.facets("underframe", pts, [-1, 0, 0]);
  });
  // closed below, and the plough: a flat blade running out from the apron's foot
  const foot = (u: number): Vec3 => on(u, 0.3, -0.23);
  m.scope("floor", () => {
    const ring: Vec3[] = [], stop = arcAtX(7.93);
    const us = cols.filter((a) => a <= stop + 1e-6);
    for (const a of [...us].reverse()) ring.push(foot(-a));
    for (const a of us.slice(1)) ring.push(foot(a));
    m.facets("underframe", ring.flatMap((p, i) => (i > 0 && i + 1 < ring.length ? [ring[0]!, p, ring[i + 1]!] : [])), [0, -1, 0]);
  });
  m.scope("plough", () => {
    const inner: Pt[] = [[8.62, 1.13], [8.86, 1.04], [9.0, 0.72], [9.1, 0.32], [9.12, 0]], outer: Pt[] = [[8.8, 1.12], [9.04, 1.0], [9.3, 0.72], [9.46, 0.32], [9.5, 0]];
    const line = (q: readonly Pt[], y: number): Vec3[] => [...q.map(([x, z]): Vec3 => [x, y, z]), ...q.slice(0, -1).reverse().map(([x, z]): Vec3 => [x, y, -z])];
    const a = line(inner, 0.315), b = line(outer, 0.155), b2 = line(outer, 0.125), a2 = line(inner, 0.285);
    const up: Vec3[] = [], down: Vec3[] = [], rim: Vec3[] = [];
    for (let i = 1; i < a.length; i++) {
      quad(up, a[i - 1]!, b[i - 1]!, b[i]!, a[i]!);
      quad(down, a2[i - 1]!, b2[i - 1]!, b2[i]!, a2[i]!);
      quad(rim, b[i - 1]!, b2[i - 1]!, b2[i]!, b[i]!);
    }
    m.facets("blue", up, [0, 1, 0]);
    m.facets("underframe", down, [0, -1, 0]);
    m.facets("blue", rim, [1, 0, 0]);
    for (const s of [0, a.length - 1]) { const e: Vec3[] = []; quad(e, a[s]!, b[s]!, b2[s]!, a2[s]!); m.facets("blue", e, [0, 0, s === 0 ? 1 : -1]); }
  });
}

// --- bumper, buffers, coupling -------------------------------------------------------------------

function buffers(m: MeshBuilder): void {
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right" : "left", () => {
      const { y, z } = BUFFER;
      m.scope("beam box", () => {
        const q: Pt[] = [[9.42, 0.62 * s], [9.42, 1.15 * s], [8.87, 1.275 * s], [8.8, 1.2 * s], [9.1, 0.62 * s]];
        const ring = s < 0 ? q : [...q].reverse();
        m.prism("cream", ring, 0.8, 1.238);
        m.cap("creamSeam", ring, 0.8, false);
        // the seam along the box
        m.facets("creamSeam", ([[9.423, 0.99, 0.64 * s], [9.423, 0.99, 1.14 * s], [9.423, 0.998, 1.14 * s], [9.423, 0.99, 0.64 * s], [9.423, 0.998, 1.14 * s], [9.423, 0.998, 0.64 * s]] as Vec3[]), [1, 0, 0]);
      });
      m.scope("sleeve", () => {
        const f = ngon(14, 0.172, 0, z * s, y), a = ngon(14, 0.142, 0, z * s, y), b = ngon(12, 0.112, 0, z * s, y);
        m.sweep("ink", "x", f, 9.41, f, 9.45);
        m.sweep("ink", "x", a, 9.45, a, 9.7);
        m.sweep("steelDark", "x", b, 9.7, b, 9.93);
      });
      m.scope("plate", () => {
        // blunt outside, drawn to a point inside
        const q: Pt[] = [[0.595, 1.02], [0.7, 0.845], [1.32, 0.812], [1.375, 0.86], [1.388, 1.03], [1.375, 1.19], [1.32, 1.238], [0.7, 1.212]];
        const o = q.map(([a, b]): Pt => [a * s, b]);
        const inset = q.map(([a, b]): Pt => [(a + (a < 1 ? 0.03 : -0.03)) * s, b + (b < 1.02 ? 0.02 : b > 1.03 ? -0.02 : 0)]);
        m.sweep("plateBlue", "x", inset, HALF - 0.055, o, HALF - 0.025, true);
        m.sweep("plateBlue", "x", o, HALF - 0.025, inset, HALF, true);
        m.facets("hollow", ngon(6, 0.022, 0, z * s, y).flatMap((p, i, r) => (i > 0 && i < 5 ? [r[0]!, p, r[i + 1]!] : [])).map(([a, b]): Vec3 => [HALF - 0.0005, b, a]), [1, 0, 0]);
      });
    });
}

function coupling(m: MeshBuilder): void {
  // the opening in the bumper and what hangs in it
  m.scope("opening", () => {
    const f = (z0: number, z1: number, y0: number, y1: number, x: number, mat: string): void => m.facets(mat, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]], [1, 0, 0]);
    f(-0.3, 0.3, 0.8, 1.205, NOSE + 0.004, "hollow");
    f(-0.3, 0.3, 1.205, 1.216, NOSE + 0.005, "creamSeam");
  });
  m.scope("hook", () => {
    block(m, "ink", NOSE, 9.52, 0.95, 1.07, -0.05, 0.05);
    m.sweep("steelDark", "z", [[9.5, 0.93], [9.62, 0.95], [9.66, 1.06], [9.6, 1.13], [9.5, 1.09]], -0.04, [[9.5, 0.93], [9.62, 0.95], [9.66, 1.06], [9.6, 1.13], [9.5, 1.09]], 0.04);
  });
  m.scope("screw", () => {
    for (const z of [-0.075, 0.075]) m.rod("steelDark", [9.6, 1.02, z], [9.55, 0.68, z * 1.1], 0.018, 5);
    m.rod("steelDark", [9.55, 0.68, -0.12], [9.55, 0.68, 0.12], 0.032, 6);
    m.rod("steelDark", [9.55, 0.7, 0], [9.51, 0.5, 0], 0.026, 6);
    m.rod("steelDark", [9.51, 0.5, -0.1], [9.51, 0.5, 0.1], 0.028, 6);
    m.rod("steelDark", [9.51, 0.5, 0], [9.5, 0.36, 0], 0.015, 5);
  });
  // two hoses a side with their cocks, blue and red as on 354 001
  m.scope("hoses", () => {
    for (const s of [-1, 1])
      for (const [i, z] of [0.42, 0.54].entries()) {
        const cock = i === 0 ? "cockRed" : "cockBlue";
        const line: Vec3[] = [[9.36, 0.77, s * z], [9.5, 0.76, s * z], [9.62, 0.66, s * z], [9.65, 0.5, s * (z - 0.02)], [9.58, 0.36, s * (z - 0.06)], [9.44, 0.28, s * (z - 0.1)]];
        for (let k = 1; k < line.length; k++) m.rod(k === 1 ? cock : "hose", line[k - 1]!, line[k]!, k === 1 ? 0.034 : 0.024, 5, k === 1 || k === line.length - 1);
        m.rod(cock, [9.47, 0.77, s * z], [9.49, 0.9, s * (z + 0.02)], 0.014, 4);
        m.rod(cock, [9.46, 0.3, s * (z - 0.09)], [9.4, 0.25, s * (z - 0.12)], 0.036, 5);
      }
  });
}

/** Everything below the bumper at the +X end. */
export function lowerFront(m: MeshBuilder): void {
  m.scope("apron", () => apron(m));
  m.scope("buffers", () => buffers(m));
  m.scope("coupling", () => coupling(m));
}

// --- running gear ------------------------------------------------------------------------------

/** The bogies' centres, half their wheelbase, the wheels. */
export const PIVOT = 5.62, HALF_BASE = 1.61, WHEEL_R = 0.5;
/** The tank skirt's outline [x, y], its raked end over the inner wheels. */
export const TANK: ReadonlyArray<Pt> = [[3.76, 0.97], [3.5, 0.6], [3.46, 0.4]];
const TANK_HW: Table = [[0.4, 1.4], [0.6, 1.49], [0.97, 1.5]];

/** The bogie under x = PIVOT: the wheels bare in front of an inside frame, the springs and dampers between them. */
function bogieGear(m: MeshBuilder): void {
  const N = 20, ay = WHEEL_R * Math.cos(Math.PI / N);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = PIVOT + dx, axle = ngon(8, 0.085, 0, x, ay);
      sweepZ(m, "steel", axle, [-0.68, 0.68]);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.81));
        sweepZ(m, "rust", ngon(16, WHEEL_R * 0.84, 0, x, ay), side(s, 0.81, 0.822));
        sweepZ(m, "rustDark", ngon(12, 0.2, 0, x, ay), side(s, 0.822, 0.85));
        sweepZ(m, "steelDark", ngon(8, 0.095, 0, x, ay), side(s, 0.85, 0.9));
        // the brake block and its hanger before the tread
        const k = -Math.sign(dx);
        m.scope("brake", () => {
          block(m, "bogie", Math.min(x + k * 0.51, x + k * 0.59), Math.max(x + k * 0.51, x + k * 0.59), 0.36, 0.66, ...side(s, 0.68, 0.82));
          m.rod("bogie", [x + k * 0.57, 0.5, s * 0.9], [x + k * 0.6, 0.98, s * 0.9], 0.03, 5);
        });
      }
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // the side frame between the wheels, deep in the middle, its horns over the wheels behind their faces
      const q: Ring = [[-1.0, 0.92], [-0.98, 0.64], [-0.62, 0.42], [0.62, 0.42], [0.98, 0.64], [1.0, 0.92]].map(([a, b]): Pt => [PIVOT + a!, b!]);
      sweepZ(m, "bogie", q, side(s, 0.86, 1.02));
      const top: Ring = [[PIVOT - 2.25, 1.02], [PIVOT + 2.25, 1.02], [PIVOT + 2.25, 1.09], [PIVOT - 2.25, 1.09]];
      sweepZ(m, "bogie", top, side(s, 0.7, 0.98));
    }
    for (const x of [-0.5, 0.5]) block(m, "bogie", PIVOT + x - 0.12, PIVOT + x + 0.12, 0.5, 0.9, -0.86, 0.86);
    for (const x of [-2.2, 2.2]) block(m, "bogie", PIVOT + x - 0.05, PIVOT + x + 0.05, 0.82, 1.06, -0.95, 0.95);
  });
  m.scope("springs", () => {
    for (const s of [-1, 1]) {
      // two spring pots on their trays, one a side of the middle
      for (const d of [-0.36, 0.36]) {
        coil(m, "spring", PIVOT + d, s * 1.17, 0.6, 1.02, 0.15, 3, 8);
        m.prism("steelDark", ngon(10, 0.185, 0, PIVOT + d, s * 1.17), 0.54, 0.6);
        m.prism("bogie", ngon(8, 0.11, 0, PIVOT + d, s * 1.17), 0.36, 0.54, false);
      }
      block(m, "bogie", PIVOT - 0.62, PIVOT + 0.62, 0.44, 0.52, ...side(s, 1.02, 1.12));
      // the axle guides with their light rods, the slanted dampers
      for (const k of [-1, 1]) {
        m.rod("steel", [PIVOT + k * 0.55, 0.5, s * 1.08], [PIVOT + k * 1.28, 0.55, s * 1.08], 0.032, 5);
        m.rod("bogie", [PIVOT + k * 0.6, 0.33, s * 0.98], [PIVOT + k * 1.3, 0.36, s * 0.98], 0.026, 5);
        m.rod("spring", [PIVOT + k * 0.92, 1.0, s * 1.3], [PIVOT + k * 0.78, 0.62, s * 1.26], 0.05, 6);
        m.rod("steel", [PIVOT + k * 0.78, 0.62, s * 1.26], [PIVOT + k * 0.72, 0.36, s * 1.22], 0.03, 5);
        block(m, "bogie", PIVOT + k * 0.72 - 0.06, PIVOT + k * 0.72 + 0.06, 0.32, 0.42, ...side(s, 1.0, 1.26));
        // the sand pipe behind each wheel
        const xw = PIVOT + k * (HALF_BASE + 0.44);
        m.rod("bogie", [xw + k * 0.1, 1.05, s * 0.74], [xw, 0.32, s * 0.74], 0.022, 4);
        m.rod("bogie", [xw, 0.32, s * 0.74], [xw - k * 0.12, 0.12, s * 0.74], 0.022, 4);
      }
    }
  });
}

/** One whole length: the floor, the lips behind the walls' foot, the tank skirt. The bogies are drawn once at each end. */
export function underframe(m: MeshBuilder): void {
  m.scope("floor", () => {
    const L = 8.05;
    m.facets("underframe", [[-L, 1.11, -1.46], [L, 1.11, -1.46], [L, 1.11, 1.46], [-L, 1.11, -1.46], [L, 1.11, 1.46], [-L, 1.11, 1.46]], [0, -1, 0]);
    for (const s of [-1, 1]) block(m, "underframe", -L, L, 0.975, 1.13, ...side(s, 1.36, HW - 0.012));
  });
  m.scope("tank skirt", () => {
    const z = (y: number): number => lerpTable(TANK_HW, y);
    const q = TANK;
    for (const s of [-1, 1])
      for (let i = 1; i < q.length; i++) {
        const [x0, y0] = q[i - 1]!, [x1, y1] = q[i]!, pts: Vec3[] = [];
        quad(pts, [-x0, y0, s * z(y0)], [x0, y0, s * z(y0)], [x1, y1, s * z(y1)], [-x1, y1, s * z(y1)]);
        m.facets("blue", pts, [0, -(z(y0) - z(y1)), s * (y0 - y1)]);
      }
    for (const e of [-1, 1])
      for (let i = 1; i < q.length; i++) {
        const [x0, y0] = q[i - 1]!, [x1, y1] = q[i]!, pts: Vec3[] = [];
        quad(pts, [e * x0, y0, -z(y0)], [e * x0, y0, z(y0)], [e * x1, y1, z(y1)], [e * x1, y1, -z(y1)]);
        m.facets("blueDark", pts, [e * (y0 - y1), x1 - x0, 0]);
      }
    const [x, y] = q[q.length - 1]!, pts: Vec3[] = [];
    quad(pts, [-x, y, -z(y)], [x, y, -z(y)], [x, y, z(y)], [-x, y, z(y)]);
    m.facets("underframe", pts, [0, -1, 0]);
    // the hooked arrows in yellow, the drain covers
    for (const s of [-1, 1]) {
      const zz = (yy: number): number => s * (z(yy) + 0.004);
      const bar = (a: Pt, b: Pt): void => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = ((b[0] - a[0]) / l) * 0.024, dy = ((b[1] - a[1]) / l) * 0.024;
        const r: Pt[] = [[a[0] - dx + dy, a[1] - dy - dx], [b[0] + dx + dy, b[1] + dy - dx], [b[0] + dx - dy, b[1] + dy + dx], [a[0] - dx - dy, a[1] - dy + dx]];
        const p: Vec3[] = [];
        quad(p, [r[0]![0], r[0]![1], zz(r[0]![1])], [r[1]![0], r[1]![1], zz(r[1]![1])], [r[2]![0], r[2]![1], zz(r[2]![1])], [r[3]![0], r[3]![1], zz(r[3]![1])]);
        m.facets("yellow", p, [0, 0, s]);
      };
      const cx = -0.7 * s, cy = 0.785;
      for (const k of [1, -1]) {
        const h: Pt[] = [[-0.13, 0.15], [-0.01, 0.15], [0.09, 0.09], [0.09, 0.035], [-0.02, 0.035]].map(([a, b]): Pt => [cx + a! * k * s, cy + b! * k]);
        for (let i = 1; i < h.length; i++) bar(h[i - 1]!, h[i]!);
      }
    }
  });
}

export function bogieAt(m: MeshBuilder): void {
  m.bogie(() => bogieGear(m));
}

// --- the roof ----------------------------------------------------------------------------------

/** The spine: its section [half width, y] and the x of its upright ends. */
export const SPINE = { foot: [0.65, 2.905], top: [0.31, 3.4], x: 9.215 } as const;
const slope = (SPINE.foot[0] - SPINE.top[0]) / (SPINE.top[1] - SPINE.foot[1]);
const spineZ = (y: number): number => SPINE.top[0] + (SPINE.top[1] - y) * slope;

/** The spine from cab to cab with what stands on it once. */
export function roof(m: MeshBuilder): void {
  m.scope("spine", () => {
    const sec: Ring = [[-SPINE.foot[0], SPINE.foot[1]], [SPINE.foot[0], SPINE.foot[1]], [SPINE.top[0], SPINE.top[1]], [-SPINE.top[0], SPINE.top[1]]];
    m.sweep("blueRoof", "x", sec, -SPINE.x, sec, SPINE.x);
  });
  m.scope("horn", () => {
    // the blue siren between the exhausts, looking forward
    const [y, z] = [3.56, 0.16];
    m.sweep("blueRoof", "x", ngon(10, 0.09, 0, z, y), -1.5, ngon(10, 0.09, 0, z, y), -0.95);
    m.sweep("blueRoof", "x", ngon(12, 0.06, 0, z, y), -0.95, ngon(12, 0.2, 0, z, y), -0.52);
    m.sweep("blueDark", "x", ngon(12, 0.2, 0, z, y), -0.52, ngon(12, 0.17, 0, z, y), -0.5);
    for (const x of [-1.35, -0.85]) block(m, "blueRoof", x - 0.03, x + 0.03, 3.39, 3.52, z - 0.05, z + 0.05);
  });
}

/** The spine's fittings over the +X half: the twin headlight in its pod, the vents, seams, the hatches, the exhaust hoods. */
export function roofHalf(m: MeshBuilder): void {
  const X = SPINE.x;
  m.scope("vents", () => {
    for (const s of [-1, 1]) {
      const tri = (g: number): Vec3[] => [[X + 0.004 + g, 2.99, s * 0.33], [X + 0.004 + g, 2.99, s * 0.55], [X + 0.004 + g, 3.27, s * 0.33]];
      m.facets("hollow", tri(0), [1, 0, 0]);
      const bars: Vec3[] = [];
      for (let i = 0; i < 4; i++) {
        const y = 3.03 + i * 0.05, z1 = 0.55 - ((y - 2.99) / 0.28) * 0.22;
        quad(bars, [X + 0.008, y, s * 0.33], [X + 0.008, y, s * z1], [X + 0.008, y + 0.012, s * (z1 - 0.009)], [X + 0.008, y + 0.012, s * 0.33]);
      }
      m.facets("blueRoof", bars, [1, 0, 0]);
    }
  });
  m.scope("headlight", () => {
    // a rounded box on the spine's end, the pair of lamps behind one glass
    const [y, w, h] = [3.225, 0.205, 0.128];
    const box = (k: number): Ring => [[-w + 0.06, -h], [w - 0.06, -h], [w, -h + 0.07], [w, h - 0.07], [w - 0.06, h], [-w + 0.06, h], [-w, h - 0.07], [-w, -h + 0.07]].map(([a, b]): Pt => [a! * k, y + b! * k]);
    m.sweep("blueRoof", "x", box(1.12), X - 0.05, box(1), 9.33);
    m.sweep("blueDark", "x", box(1), 9.33, box(1), 9.4);
    const face = (q: Ring, x: number, mat: string): void => m.facets(mat, q.flatMap((p, i) => (i > 0 && i + 1 < q.length ? [q[0]!, p, q[i + 1]!] : [])).map(([a, b]): Vec3 => [x, b, a]), [1, 0, 0]);
    face(box(0.9), 9.404, "lampRim");
    for (const z of [-0.09, 0.09]) face(ngon(12, 0.08, 0, z, y), 9.408, "lampHead");
  });
  m.scope("whistle", () => m.rod("blueDark", [9.1, 3.38, 0.17], [9.1, 3.52, 0.17], 0.03, 6));
  m.scope("seams", () => {
    // the covers' joints over the spine's slope and top
    for (const x of [7.05, 5.9, 4.75, 1.9, 0.9]) {
      const w = 0.007, pts: Vec3[] = [], y0 = 3.24, y1 = SPINE.top[1];
      quad(pts, [x - w, y1 + 0.004, -spineZ(y1)], [x + w, y1 + 0.004, -spineZ(y1)], [x + w, y1 + 0.004, spineZ(y1)], [x - w, y1 + 0.004, spineZ(y1)]);
      m.facets("blueDark", pts, [0, 1, 0]);
      for (const s of [-1, 1]) {
        const q: Vec3[] = [];
        quad(q, [x - w, y0, s * (spineZ(y0) + 0.005)], [x + w, y0, s * (spineZ(y0) + 0.005)], [x + w, y1, s * (spineZ(y1) + 0.005)], [x - w, y1, s * (spineZ(y1) + 0.005)]);
        m.facets("blueDark", q, [0, slope, s]);
      }
    }
  });
  m.scope("hatches", () => {
    // low covers with lifting eyes along the crown
    for (const [a, b] of [[4.9, 5.75], [6.05, 6.9]] as Pt[]) {
      m.loft("blueRoof", [[b, -0.26], [a, -0.26], [a, 0.26], [b, 0.26]], 3.395, [[b - 0.03, -0.23], [a + 0.03, -0.23], [a + 0.03, 0.23], [b - 0.03, 0.23]], 3.425);
      for (const x of [a + 0.12, b - 0.12]) for (const z of [-0.16, 0.16]) block(m, "steelDark", x - 0.03, x + 0.03, 3.42, 3.45, z - 0.012, z + 0.012);
    }
  });
  m.scope("exhaust hoods", () => {
    // rusty hoods over the engine's two outlets, the forward one the larger
    for (const [x, w, h] of [[3.22, 0.18, 0.27], [2.9, 0.14, 0.2]] as Array<[number, number, number]>) {
      const q: Ring = [[x - w * 0.8, 3.39], [x + w * 0.8, 3.39], [x + w, 3.39 + h * 0.4], [x + w * 0.65, 3.39 + h], [x - w * 0.65, 3.39 + h], [x - w, 3.39 + h * 0.4]];
      m.sweep("rustDark", "z", q, -0.27, q, 0.27);
      exhaust(m, x, 0, 3.38 + h, 3.415 + h, w, 0.36);
    }
  });
}
