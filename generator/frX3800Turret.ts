// The driver's turret ("kiosque") of the SNCF X 3800 (frX3800.ts): it stands on the right (+Z) half of the
// roof alone, behind the cab door, where the driver sits over the engine. Its outer wall rises flush out of
// the side and rolls over in one big curve to the top near the car's middle; its inner wall is upright. Both
// ends are cut by a plane leaning in toward the middle (27 degrees), each filled by one arched windscreen
// inside a rounded cream rim, so that the side view is a trapezium 2.7 m long at the foot and 1.7 m at the top.
//
// Measured (camera fits over the known side layout): X 4042 and X 3817 the outer foot 1.86 - 4.7 m behind
// the front's tip; X 3853 the inner wall 0.5 m off the middle, 2.1 - 4.4 m at its foot and 2.4 - 4.15 m at
// its top, with two tall windows; X 3998 the arch: its top 3.95 m high 0.75 m off the middle, the outer wall
// 1.5 m off it up to 3.2 m. X 4042 the two pairs of windows in the outer wall, 2.9 - 3.9 m.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { cross, dot, sub } from "./sliceLoft.ts";
import type { Pt } from "./sliceLoft.ts";

/** The section across the car, [z, y] from the outer foot over the top to the inner foot. */
const SECTION: Pt[] = [
  [1.45, 2.7], [1.485, 2.86], [1.495, 3.05], [1.487, 3.2], [1.452, 3.35], [1.392, 3.5], [1.305, 3.64], [1.19, 3.76], [1.05, 3.85],
  [0.89, 3.915], [0.73, 3.95], [0.57, 3.935], [0.495, 3.87], [0.475, 3.6], [0.455, 2.98],
];
export const TURRET_TOP = 3.95;
/** The leaning planes of the two ends, behind the front's tip at height y. */
const LEAN = 0.47;
const front = (y: number): number => 2.02 + LEAN * (y - 3.05);
const rear = (y: number): number => 4.57 - LEAN * (y - 3.05);

/** The section moved in by `inset` along its own normals. */
function inner(inset: number): Pt[] {
  const n = SECTION.length;
  return SECTION.map(([z, y], i): Pt => {
    const a = SECTION[Math.max(0, i - 1)]!, b = SECTION[Math.min(n - 1, i + 1)]!;
    const [dz, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dz, dy);
    // walking over the top from the outer foot, the inside lies to the left
    return [z - (dy / l) * inset, y + (dz / l) * inset];
  });
}

/** The point of a polyline [z, y] on its outer side (before the top) at height y. */
function outerAt(y: number): { z: number; n: Pt } {
  for (let i = 0; i + 1 < SECTION.length; i++) {
    const [a, b] = [SECTION[i]!, SECTION[i + 1]!];
    if (y >= a[1] && y <= b[1]) {
      const k = (y - a[1]) / (b[1] - a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { z: a[0] + k * (b[0] - a[0]), n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] };
    }
  }
  return { z: 1, n: [0, 1] };
}

const CENTRE: Pt = [0.95, 3.2];

/** The turret: `X` maps a distance behind the front's tip to model x. */
export function picassoTurret(m: MeshBuilder, X: (t: number) => number): void {
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3) => {
    const n = cross(sub(c, a), sub(d, b));
    m.facets(mat, [a, b, c, a, c, d], dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n);
  };
  const xMid = X((front(3.4) + rear(3.4)) / 2);
  m.scope("turret", () => {
    m.scope("shell", () => {
      // rings along the car: the face's edge, the rounded rim, the full section, and the same at the rear
      const rings: Vec3[][] = [];
      for (const [inset, off] of [[0.07, 0], [0.025, 0.025], [0, 0.09]] as const) rings.push(inner(inset).map(([z, y]): Vec3 => [X(front(y) + off), y, z]));
      for (const [inset, off] of [[0, 0.09], [0.025, 0.025], [0.07, 0]] as const) rings.push(inner(inset).map(([z, y]): Vec3 => [X(rear(y) - off), y, z]));
      for (let r = 0; r + 1 < rings.length; r++)
        for (let k = 0; k + 1 < SECTION.length; k++) {
          const [a, b, c, d] = [rings[r]![k]!, rings[r]![k + 1]!, rings[r + 1]![k + 1]!, rings[r + 1]![k]!];
          const mid: Vec3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
          quad("cream", a, b, c, d, [(mid[0] - xMid) * 0.2, mid[1] - CENTRE[1], mid[2] - CENTRE[0]]);
        }
      // the two end planes inside the rims
      for (const [ring, e] of [[rings[0]!, 1], [rings[rings.length - 1]!, -1]] as const)
        for (let k = 1; k + 1 < ring.length; k++) m.facets("cream", [ring[0]!, ring[k]!, ring[k + 1]!], [e, LEAN, 0]);
    });
    // an arched pane on a leaning end: the section inset, from a level foot up
    const pane = (mat: string, e: number, inset: number, foot: number, proud: number) => {
      const at = e > 0 ? front : rear, s = inner(inset), pts: Pt[] = [];
      for (let k = 0; k + 1 < s.length; k++) {
        const [a, b] = [s[k]!, s[k + 1]!];
        if (a[1] >= foot) pts.push(a);
        if ((a[1] < foot) !== (b[1] < foot)) pts.push([a[0] + ((foot - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), foot]);
      }
      const p = pts.map(([z, y]): Vec3 => [X(at(y)) + e * proud, y, z]);
      for (let k = 1; k + 1 < p.length; k++) m.facets(mat, [p[0]!, p[k]!, p[k + 1]!], [e, LEAN, 0]);
    };
    for (const e of [1, -1]) m.scope(e > 0 ? "front windscreen" : "rear windscreen", () => {
      const at = e > 0 ? front : rear;
      pane("rubber", e, 0.085, 3.11, 0.004);
      pane("cabGlass", e, 0.112, 3.137, 0.009);
      // the wiper from the top of the arch down toward the car's middle
      const w = (y: number, z: number, proud: number): Vec3 => [X(at(y)) + e * proud, y, z];
      m.rod("wiper", w(3.83, 0.95, 0.03), w(3.42, 0.72, 0.03), 0.013, 5);
      m.rod("rubber", w(3.62, 0.8, 0.022), w(3.27, 0.66, 0.022), 0.011, 4);
    });
    m.scope("side windows", () => {
      // the outer wall: two panes low on the upright part, two above them where it rolls over, slanted at the front
      const strip = (mat: string, t0: number, t1: number, y0: number, y1: number, proud: number, slant: number) => {
        const ys = [y0, ...SECTION.map((p) => p[1]).filter((y, i) => i < 10 && y > y0 + 1e-6 && y < y1 - 1e-6), y1];
        // each facet offset along its own normal at the pane's middle, so the pane stands clear of the shell
        const P = (t: number, y: number): Vec3 => { const q = outerAt(y); return [X(t + slant * (y - y0)), y + q.n[1] * proud, q.z + q.n[0] * proud]; };
        for (let k = 0; k + 1 < ys.length; k++) {
          const [a, b, c, d] = [P(t0, ys[k]!), P(t1, ys[k]!), P(t1, ys[k + 1]!), P(t0, ys[k + 1]!)];
          quad(mat, a, b, c, d, [0, 0.3, 1]);
        }
      };
      for (const [t0, t1, y0, y1, s] of [[2.93, 3.38, 3.1, 3.33, 0], [3.44, 3.89, 3.1, 3.33, 0], [2.93, 3.38, 3.43, 3.72, 0.35], [3.44, 3.89, 3.43, 3.72, 0.35]] as const) {
        strip("rubber", t0, t1, y0, y1, 0.007, s);
        strip("glass", t0 + 0.025, t1 - 0.025, y0 + 0.025, y1 - 0.025, 0.015, s);
      }
      // the inner wall: two tall panes looking over the roof
      const [z0, z1] = [0.457, 0.492], zi = (y: number): number => z0 + ((y - 3.05) / 0.8) * (z1 - z0);
      for (const [t0, t1] of [[2.72, 3.1], [3.36, 3.74]] as const)
        for (const [mat, k, proud] of [["rubber", 0, 0.012], ["glass", 0.03, 0.02]] as const) {
          const [y0, y1] = [3.3 + k, 3.84 - k];
          quad(mat, [X(t0 + k), y0, zi(y0) - proud], [X(t1 - k), y0, zi(y0) - proud], [X(t1 - k), y1, zi(y1) - proud], [X(t0 + k), y1, zi(y1) - proud], [0, 0, -1]);
        }
    });
  });
}
