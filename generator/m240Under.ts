// What hangs below the floor of the CSD M 240.0 (dmuM240.ts), from the same photographs and cameras as
// m240Cab.ts: the cream skirts, tucked in from 1.5 m at 0.91 m over the rail to 1.255 m at their foot
// (0.41 m), cut up over the bogies in an arch from |x| 4.42 (foot) to 8.07; the passenger doors' step
// wells in them; the engine's grilles and hatches; the hanging steps under the cab and luggage doors;
// and the bogies, 12.7 m apart (the XML's pivots; 12.7 +-0.1 m on the photographs) and 2.3 m in
// wheelbase (2.32 and 2.34 m there, the XML's 2.0 m is short), the driven one under the luggage room.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Coach, Pt } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import { FACE_JOIN, RED0, TIP, TUCK } from "./m240Cab.ts";

type P3 = [number, number, number];
export const PIVOT = 6.35, WHEELBASE = 2.3, WHEEL_R = 0.45;
/** The step wells [x0, x1] under the passenger doors. */
export const WELLS: ReadonlyArray<readonly [number, number]> = [[-4.1, -3.24], [3.07, 3.93]];

const at = (t: Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};
const zAt = (y: number) => at(TUCK, y);
/** The arch's inner edge: |x| by height, rounded at the top. */
const INNER: Pt[] = [[0.41, 4.42], [0.6, 4.58], [0.66, 4.64], [0.71, 4.74], [0.745, 4.9]];
const ROWS = [0.41, 0.5, 0.6, 0.66, 0.71, 0.745, RED0];
const T = 0.035;

/** A panel of the skirt on side s between two edges x(y), over the heights ys: skin, lining and rim. */
export function panel(m: MeshBuilder, s: number, xa: (y: number) => number, xb: (y: number) => number, ys: readonly number[]): void {
  const p = (x: number, y: number, t = 0): P3 => [x, y, s * (zAt(y) - t)];
  const quad = (mat: string, a: P3, b: P3, c: P3, d: P3, n: P3) => m.facets(mat, [a, b, c, a, c, d], n);
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!];
    const slope = (zAt(y1) - zAt(y0)) / (y1 - y0);
    const n: P3 = [0, -slope, s];
    quad("cream", p(xa(y0), y0), p(xb(y0), y0), p(xb(y1), y1), p(xa(y1), y1), n);
    quad("underframe", p(xa(y0), y0, T), p(xb(y0), y0, T), p(xb(y1), y1, T), p(xa(y1), y1, T), [0, slope, -s]);
    quad("cream", p(xa(y0), y0), p(xa(y1), y1), p(xa(y1), y1, T), p(xa(y0), y0, T), [-1, 0, 0]);
    quad("cream", p(xb(y0), y0), p(xb(y1), y1), p(xb(y1), y1, T), p(xb(y0), y0, T), [1, 0, 0]);
  }
  const y = ys[0]!;
  quad("cream", p(xa(y), y), p(xb(y), y), p(xb(y), y, T), p(xa(y), y, T), [0, -1, 0]);
}

/** A flat patch laid on the skirt, `proud` off it. */
export function onSkirt(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, proud = 0.006): void {
  const ys = [y0, ...[...ROWS, 0.545].sort((a, b) => a - b).filter((y) => y > y0 + 0.004 && y < y1 - 0.004), y1];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const q = (x: number, y: number): P3 => [x, y, s * (zAt(y) + proud)];
    m.facets(mat, [q(x0, a), q(x1, a), q(x1, b), q(x0, a), q(x1, b), q(x0, b)], [0, -(zAt(b) - zAt(a)) / (b - a), s]);
  }
}

/** A mesh grille in its frame on the skirt. */
export function grille(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number): void {
  onSkirt(m, "creamSeam", s, x0 - 0.018, x1 + 0.018, y0 - 0.018, y1 + 0.018, 0.005);
  onSkirt(m, "grille", s, x0, x1, y0, y1, 0.009);
  const n = Math.max(2, Math.round((y1 - y0) / 0.045));
  for (let i = 1; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n; onSkirt(m, "grilleBar", s, x0, x1, y - 0.006, y + 0.006, 0.013); }
}

/** The hanging steps under a cab or luggage door: a foothold cut in the skirt's edge, two hangers and a tread. */
function hangingStep(m: MeshBuilder, s: number, x0: number, x1: number): void {
  onSkirt(m, "black", s, x0 + 0.06, x1 - 0.06, 0.785, 0.9, 0.006);
  block(m, "cream", x0 + 0.05, x1 - 0.05, 0.765, 0.785, ...side(s, 1.36, 1.515));
  for (const x of [x0, x1 - 0.045]) {
    const ring = ([[1.3, 0.52], [1.44, 0.52], [1.475, 0.76], [1.36, 0.76]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
    m.sweep("cream", "x", ring, x, ring, x + 0.045);
  }
  block(m, "cream", x0 - 0.02, x1 + 0.02, 0.495, 0.525, ...side(s, 1.28, 1.46));
}

function skirts(m: MeshBuilder): void {
  const all = ROWS;
  const low = (e: number) => (y: number) => e * at(INNER, y);
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right skirt" : "left skirt", () => {
      m.scope("panels", () => {
        const [[a0, a1], [b0, b1]] = WELLS as [readonly [number, number], readonly [number, number]];
        panel(m, s, () => a1, () => b0, all);
        panel(m, s, low(-1), () => a0, all);
        panel(m, s, () => b1, low(1), all);
        // the narrow strip over each bogie, out to the cab end
        const join = TIP - FACE_JOIN;
        for (const e of [-1, 1]) { const [p, q] = [e * 4.9, e * join].sort((u, v) => u - v) as [number, number]; panel(m, s, () => p, () => q, [0.745, RED0]); }
      });
      m.scope("step wells", () => {
        for (const [x0, x1] of WELLS) {
          block(m, "creamDark", x0 + 0.03, x1 - 0.03, 0.52, 0.902, ...side(s, 1.075, 1.12));
          for (const x of [x0, x1 - 0.03]) {
            const ring = ([[1.1, 0.45], [1.25, 0.45], [1.4, 0.62], [1.47, 0.76], [1.485, 0.9], [1.1, 0.9]] as Pt[]).map(([z, y]): [number, number] => [s * z, y]);
            m.sweep("creamDark", "x", ring, x, ring, x + 0.03);
          }
          block(m, "cream", x0 + 0.025, x1 - 0.025, 0.695, 0.725, ...side(s, 1.115, 1.47));
          block(m, "cream", x0 - 0.02, x1 + 0.02, 0.475, 0.525, ...side(s, 1.105, 1.5));
        }
      });
      m.scope("hatches", () => {
        // seams of the hinged covers between the doors, hairlines in the paint's shade
        for (const x of [1.6, 0.8, -0.72, -1.55, -2.95]) onSkirt(m, "creamSeam", s, x - 0.007, x + 0.007, 0.43, 0.875, 0.004);
        onSkirt(m, "creamSeam", s, -3.2, 3.03, 0.868, 0.88, 0.0045);
        if (s < 0) { grille(m, s, 0.98, 1.47, 0.51, 0.77); grille(m, s, -0.55, 0.02, 0.655, 0.76); }
        else { grille(m, s, -2.75, -2.05, 0.5, 0.8); grille(m, s, -0.45, 0.1, 0.62, 0.78); grille(m, s, 0.94, 1.5, 0.5, 0.8); }
        // the filler's round recess
        const y = 0.67, x = -1.85, ring = ngon(12, 0.085, 0, 0, 0);
        const disc = (mat: string, k: number, proud: number) => m.facets(mat, ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]!; return ([[0, 0], p, q] as Pt[]).map(([u, v]): P3 => [x + u * k, y + v * k, s * (zAt(y + v * k) + proud)]); }), [0, -0.4, s]);
        disc("creamSeam", 1.15, 0.006); disc("black", 1, 0.009); disc("red", 0.4, 0.013);
      });
      // the hanging steps: at each side's left-hand cab door as seen from outside, and under the luggage doors
      m.scope("hanging steps", () => { hangingStep(m, s, -s * 7.6 - 0.2, -s * 7.6 + 0.2); hangingStep(m, s, -6.4, -6.0); });
    });
}

/** Engine and gear between the skirts, closed below by a dark pan. */
function machinery(m: MeshBuilder): void {
  m.scope("floor", () => block(m, "underframe", -7.8, 7.8, 0.83, 0.895, -1.42, 1.42));
  m.scope("engine pan", () => {
    block(m, "engine", -4.36, 4.36, 0.44, 0.5, -1.19, 1.19);
    for (const e of [-1, 1]) block(m, "engine", e > 0 ? 4.3 : -4.36, e > 0 ? 4.36 : -4.3, 0.5, 0.83, -1.2, 1.2);
    block(m, "engine", -1.6, 1.5, 0.3, 0.45, -0.75, 0.75);
    block(m, "tank", -3.3, -2.1, 0.33, 0.45, -0.95, 0.95);
  });
  m.scope("silencer", () => { const r = ngon(12, 0.13, 0, -0.7, 0.35); m.sweep("tank", "x", r, 1.9, r, 3.6); });
}

/** A bogie at x on wheels of radius r (the Balm trailer's, csdBalm.ts, are smaller): H frame, horn guides tied under each axle box, coil springs, the swung bolster in the middle. */
export function bogie(c: Coach, x: number, driven: boolean, r = WHEEL_R): void {
  const m = c.m;
  const ay = r * Math.cos(Math.PI / 24);
  const wb = WHEELBASE / 2;
  for (const d of [-wb, wb]) m.scope("wheelset", () => c.wheelset(x + d, r));
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      const Z = (a: number, b: number) => side(s, a, b);
      // the side beam, deeper in the middle
      const beam: Ring = [[x - wb - 0.4, 0.6], [x - 0.75, 0.6], [x - 0.6, 0.53], [x + 0.6, 0.53], [x + 0.75, 0.6], [x + wb + 0.4, 0.6], [x + wb + 0.34, 0.76], [x - wb - 0.34, 0.76]];
      const [z0, z1] = Z(0.9, 1.07);
      m.sweep("bogieFrame", "z", beam, z0, beam, z1);
      for (const d of [-wb, wb]) {
        const X = x + d;
        // horn guides, broad at the frame and tied by a bar at the foot
        for (const k of [-1, 1]) {
          const g: Ring = [[X + k * 0.17, 0.25], [X + k * 0.28, 0.25], [X + k * 0.36, 0.62], [X + k * 0.17, 0.62]];
          const [a, b] = Z(0.93, 1.1);
          m.sweep("bogieFrame", "z", g, a, g, b);
        }
        block(m, "bogieFrame", X - 0.3, X + 0.3, 0.215, 0.26, ...Z(0.95, 1.08));
        block(m, "bogieFrame", X - 0.165, X + 0.165, ay - 0.13, ay + 0.15, ...Z(0.84, 1.09));
        const cap = ngon(12, 0.12, 0, X, ay);
        const [a, b] = Z(1.08, 1.15);
        m.sweep("axleBox", "z", cap, a, cap, b);
        // brake shoes against the treads
        for (const k of [-1, 1]) block(m, "bogieFrame", X + k * (r + 0.055) - 0.05, X + k * (r + 0.055) + 0.05, 0.28, 0.62, ...Z(0.66, 0.79));
      }
      // the bolster's spring plank on its links, the coil springs between, the gusset under it
      for (const d of [-0.44, 0.44]) {
        m.prism("bogieFrame", ngon(10, 0.085, 0, x + d * 0.62, s * 1.0), 0.33, 0.54);
        block(m, "bogieFrame", x + d - 0.04, x + d + 0.04, 0.24, 0.56, ...Z(1.02, 1.11));
      }
      block(m, "bogieFrame", x - 0.6, x + 0.6, 0.275, 0.34, ...Z(0.92, 1.095));
      const gus: Ring = [[x - 0.2, 0.16], [x + 0.06, 0.16], [x + 0.36, 0.28], [x - 0.42, 0.28]];
      const [g0, g1] = Z(0.97, 1.03);
      m.sweep("bogieFrame", "z", gus, g0, gus, g1);
    }
    // the bolster and the end cross members, which close the frame
    block(m, "bogieFrame", x - 0.24, x + 0.24, 0.5, 0.82, -1.1, 1.1);
    for (const k of [-1, 1]) block(m, "bogieFrame", x + k * (wb + 0.33) - 0.05, x + k * (wb + 0.33) + 0.05, 0.61, 0.74, -0.91, 0.91);
    block(m, "bogieFrame", x - 0.55, x + 0.55, 0.29, 0.33, -0.93, 0.93);
  });
  if (driven)
    m.scope("final drives", () => {
      for (const d of [-wb, wb]) block(m, "engine", x + d - 0.19, x + d + 0.19, 0.24, 0.66, -0.34, 0.34);
      m.rod("steelDark", [x - wb + 0.18, 0.46, 0], [x + wb - 0.18, 0.46, 0], 0.045, 8);
    });
}

export function m240Under(c: Coach): void {
  const m = c.m;
  m.scope("skirts", () => skirts(m));
  m.scope("underframe", () => machinery(m));
  m.scope("running gear", () => {
    m.scope("bogie 1", () => m.bogie(() => bogie(c, -PIVOT, true)));
    m.scope("bogie 2", () => m.bogie(() => bogie(c, PIVOT, false)));
  });
}
