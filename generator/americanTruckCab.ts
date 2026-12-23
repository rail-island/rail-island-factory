// The cab of the American truck (americanTruck.ts, docs/models/vehicles.md): a long-nose conventional of
// the Peterbilt 379 type with the extended hood, a flat split windscreen and the 63 in sleeper under a
// streamlined high roof. No maker's badge is drawn.
//
// Measured on assets/american-truck/ (SOURCES.md) through six cameras solved together from the wheels
// (tandem spread 52 in, 1.32 m; tyres 1.03 m) and 25 shared points, mostly within 2 to 8 px. Metres,
// `x` from the front axle, forward positive:
// - bumper x 0.75, 0.35 to 0.76 m, z 1.22, its lower corners raised to 0.45; radiator shell x 0.77,
//   0.78 to 1.90 m, z 0.62, the opening z 0.51, 0.86 to 1.74 m;
// - hood z 0.62 at the shell to 0.80 at the cowl (x -0.88), 1.89 to 1.97 m; crease 1.655 m; fenders'
//   crown 1.27 m, lip 1.195, z 1.23; lamp housings z 0.68 to 1.14, 1.06 to 1.24 m;
// - screen foot 1.99 m (x -1.08 in the middle, -1.24 at z 0.76), head 2.50 (x -1.37); cab side z 0.87;
//   door window x -1.39 to -2.09, 1.96 to 2.43 m, the vent's post at -1.62; door bottom 1.17 m;
// - air cleaners x -1.12, z 0.985, 1.09 to 1.89 m; heat shields x -2.09 to -2.46, 1.0 to 2.48 m; stacks
//   0.15 m thick, z 1.03, to 3.9 m; mirrors x -1.7, z 1.17 to 1.34, 2.0 to 2.43 m;
// - sleeper x -2.46 (3.21 m behind the bumper: the maker's 127 in) to -4.26, z 1.17, seam 2.47, its
//   shoulders 3.1 m; the roof from x -1.5, 2.8 m, over 3.45 at -2.5 to 3.85 m at the tail.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";

/** The front axle's x in the model: the drawing counts from it. */
export const FRONT_AXLE = 7.7;
/** The sleeper's rear wall. */
export const SLEEPER_BACK = -4.26;

type P2 = [number, number];
export const X = (x: number): number => FRONT_AXLE + x;
const V = (x: number, y: number, z: number): Vec3 => [X(x), y, z];

/** A box, x from the front axle. */
export function box(m: MeshBuilder, mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, X(x0), X(x1), y0, y1, z0, z1);
}
/** A box on side `s`, |z| from a to b. */
export function across(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void {
  const [z0, z1] = side(s, a, b);
  box(m, mat, x0, x1, y0, y1, z0, z1);
}
/** A four-sided face looking along `out`, its diagonal mirrored on the left. */
export function face(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, out: Vec3): void {
  if (a[2] + b[2] + c[2] + d[2] >= 0) m.facets(mat, [a, b, c, a, c, d], out);
  else m.facets(mat, [b, c, d, b, d, a], out);
}
/** A bar flat on a wall that faces +x or -x (`k` 0) or +z or -z (`k` 2): its front and two sides, `u` its middle, `w` half its width. */
export function batten(m: MeshBuilder, mat: string, k: 0 | 2, d: number, wall: number, front: number, u: number, w: number, y0: number, y1: number): void {
  const P = (a: number, y: number, b: number): Vec3 => (k === 0 ? [a, y, b] : [b, y, a]);
  m.facets(mat, [P(front, y0, u - w), P(front, y0, u + w), P(front, y1, u + w), P(front, y0, u - w), P(front, y1, u + w), P(front, y1, u - w)], P(d, 0, 0));
  for (const e of [-1, 1]) m.facets(mat, [P(wall, y0, u + e * w), P(front, y0, u + e * w), P(front, y1, u + e * w), P(wall, y0, u + e * w), P(front, y1, u + e * w), P(wall, y1, u + e * w)], P(0, 0, e));
}
/** The sheet between two lines of points, each piece looking away from `from`. */
export function strip(m: MeshBuilder, mat: string, p: readonly Vec3[], q: readonly Vec3[], from: (mid: Vec3) => Vec3): void {
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [p[i]!, p[i + 1]!, q[i + 1]!, q[i]!];
    const mid: Vec3 = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
    const o = from(mid);
    face(m, mat, a, b, c, d, [mid[0] - o[0], mid[1] - o[1], mid[2] - o[2]]);
  }
}
/** A flat convex face as a fan. */
export function fan(m: MeshBuilder, mat: string, pts: readonly Vec3[], out: Vec3): void {
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < pts.length; i++) tris.push(pts[0]!, pts[i]!, pts[i + 1]!);
  m.facets(mat, tris, out);
}
/** A half line of points, centre first, continued to the left: left end, centre, right end. */
function whole(half: readonly Vec3[]): Vec3[] {
  const left = half.slice(1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]]);
  return left.concat(half);
}
/** An upright rounded rectangle (z, y), `n` steps a corner, the lower left first. */
function roundRect(hw: number, y0: number, y1: number, low: number, high: number, n: number): P2[] {
  const out: P2[] = [];
  const corners: Array<[number, number, number, number]> = [[-hw + low, y0 + low, low, 180], [hw - low, y0 + low, low, 270], [hw - high, y1 - high, high, 0], [-hw + high, y1 - high, high, 90]];
  for (const [z, y, r, a0] of corners) for (let i = 0; i <= n; i++) {
    const a = ((a0 + (90 * i) / n) * Math.PI) / 180;
    out.push([z + r * Math.cos(a), y + r * Math.sin(a)]);
  }
  return out;
}

// --- the front --------------------------------------------------------------------------------

/** The chrome bumper: a bowed face rolled over at the top, turned back at the ends, its lower corners cut up. */
function bumper(m: MeshBuilder): void {
  const plan: P2[] = [[0.75, 0], [0.748, 0.45], [0.737, 0.9], [0.71, 1.09], [0.655, 1.185], [0.57, 1.22]];
  const low = (z: number): number => 0.35 + (0.1 * Math.max(0, z - 0.85)) / 0.37;
  /** The line at a height, drawn in by `g`. */
  const line = (g: number, y: (z: number) => number): Vec3[] => whole(plan.map(([x, z], i): Vec3 => V(i === 5 ? x : x - g, y(z), z * (1 - g / 1.22))));
  const rows = [line(0.05, low), line(0, (z) => low(z) + 0.03), line(0, () => 0.71), line(0.012, () => 0.745), line(0.05, () => 0.762)];
  const from = (p: Vec3): Vec3 => [X(0.3), 0.55, p[2] * 0.6];
  m.scope("bumper", () => {
    for (let j = 0; j + 1 < rows.length; j++) strip(m, "chrome", rows[j]!, rows[j + 1]!, from);
    const back = (r: Vec3[]): Vec3[] => r.map((p): Vec3 => [X(0.57), p[1], p[2]]);
    const [foot, top] = [rows[0]!, rows[4]!];
    strip(m, "chrome", top, back(top), (p) => [p[0], 0, p[2]]);
    strip(m, "darkMetal", foot, back(foot), (p) => [p[0], 1, p[2]]);
    strip(m, "darkMetal", back(foot), back(top), (p) => [X(1), p[1], p[2]]);
    for (const e of [0, 10]) fan(m, "darkMetal", rows.map((r): Vec3 => [X(0.57), r[e]![1], r[e]![2]]), [-1, 0, 0]);
    // the tow pin's slot, the bolts, the plate on the right
    fan(m, "seam", [V(0.7525, 0.535, -0.095), V(0.7525, 0.535, 0.095), V(0.7525, 0.65, 0.095), V(0.7525, 0.65, -0.095)], [1, 0, 0]);
    m.slab("plate", [V(0.753, 0.52, 0.6), V(0.746, 0.52, 0.905), V(0.746, 0.672, 0.905), V(0.753, 0.672, 0.6)], [-0.02, 0, 0]);
  });
}

/** The radiator shell: a thick chrome frame rounded all round, the opening set back in it, eight polished bars before the mesh. */
function grille(m: MeshBuilder): void {
  const ring = (x: number, hw: number, y0: number, y1: number, low: number, high: number): Vec3[] => {
    const r = roundRect(hw, y0, y1, low, high, 3).map(([z, y]): Vec3 => V(x, y, z));
    r.push(r[0]!);
    return r;
  };
  m.scope("grille", () => {
    m.scope("shell", () => {
      const rows = [ring(0.6, 0.625, 0.78, 1.9, 0.04, 0.125), ring(0.71, 0.625, 0.78, 1.9, 0.04, 0.125), ring(0.752, 0.608, 0.795, 1.884, 0.04, 0.115), ring(0.772, 0.572, 0.822, 1.85, 0.035, 0.09), ring(0.775, 0.525, 0.85, 1.755, 0.03, 0.04)];
      for (let j = 0; j + 1 < rows.length; j++) strip(m, "chrome", rows[j]!, rows[j + 1]!, (p) => [X(0.45), 1.34 + (p[1] - 1.34) * 0.4, p[2] * 0.4]);
      strip(m, "chrome", rows[4]!, ring(0.725, 0.512, 0.862, 1.743, 0.03, 0.04), (p) => [p[0], 1.3 + (p[1] - 1.3) * 3, p[2] * 3]);
    });
    m.scope("mesh", () => fan(m, "mesh", roundRect(0.515, 0.859, 1.746, 0.03, 0.04, 1).map(([z, y]): Vec3 => V(0.728, y, z)), [1, 0, 0]));
    m.scope("bars", () => {
      for (let i = 0; i < 8; i++) {
        const z = -0.4375 + i * 0.125;
        batten(m, "chrome", 0, 1, X(0.726), X(0.762), z, 0.022, 0.852, 1.752);
      }
    });
  });
}

/** The hood's section at x: [z, y] from the foot over the shoulder to the centre line. */
function hoodHalf(x: number, grow = 0): Vec3[] {
  const t = (0.62 - x) / 1.5;
  const hw = 0.615 + 0.185 * t + grow;
  const top = 1.883 + 0.05 * t + grow;
  const pts: P2[] = [[hw, 1.0], [hw, 1.655], [hw - 0.012, top - 0.11], [hw - 0.043, top - 0.043], [hw - 0.12, top], [hw * 0.45, top + 0.006 + 0.03 * t], [0, top + 0.008 + 0.036 * t]];
  return pts.map(([z, y]): Vec3 => V(x, y, z));
}
const hoodLine = (x: number, grow = 0): Vec3[] => {
  const h = hoodHalf(x, grow);
  return h.concat(h.slice(0, -1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]]));
};
const HOOD_BACK = -0.88;

function hood(m: MeshBuilder): void {
  const inside = (p: Vec3): Vec3 => [p[0], 1.35, p[2] * 0.3];
  m.scope("hood", () => {
    strip(m, "paint", hoodLine(0.62), hoodLine(-0.1), inside);
    strip(m, "paint", hoodLine(-0.1), hoodLine(HOOD_BACK), inside);
    // the riveted joint along its side, the gap before the cowl
    for (const s of [-1, 1]) {
      const [a, b] = [hoodHalf(0.6)[1]!, hoodHalf(HOOD_BACK + 0.02)[1]!];
      const at = (p: Vec3, y: number): Vec3 => [p[0], y, s * (p[2] + 0.003)];
      face(m, "paintDark", at(a, 1.648), at(b, 1.648), at(b, 1.655), at(a, 1.655), [0, 0, s]);
    }
    strip(m, "seam", hoodLine(HOOD_BACK - 0.012, 0.004), hoodLine(HOOD_BACK + 0.004, 0.004), inside);
    // the engine behind the wheels, clear of them at lock
    box(m, "darkMetal", -0.85, 0.55, 0.62, 1.2, -0.42, 0.42);
    box(m, "darkMetal", 0.61, 0.72, 0.8, 1.79, -0.6, 0.6); // the radiator
    fan(m, "darkMetal", [V(0.62, 1.005, -0.6), V(0.62, 1.005, 0.6), V(HOOD_BACK, 1.005, 0.78), V(HOOD_BACK, 1.005, -0.78)], [0, -1, 0]);
  });
}

/** A fender: its arch round the wheel, crowned across, with a rolled lip, and its rubber flap. */
function fender(m: MeshBuilder, s: number): void {
  const outer: P2[] = [[0.69, 0.79], [0.7, 0.93], [0.645, 1.05], [0.52, 1.155], [0.3, 1.235], [0.05, 1.272], [-0.2, 1.255], [-0.42, 1.17], [-0.58, 1.02], [-0.685, 0.8], [-0.73, 0.5]];
  const inner: P2[] = [[0.63, 0.79], [0.632, 0.9], [0.585, 0.985], [0.47, 1.085], [0.27, 1.165], [0.03, 1.195], [-0.19, 1.175], [-0.375, 1.095], [-0.51, 0.965], [-0.61, 0.78], [-0.655, 0.5]];
  /** Across the fender: how far towards the lip, and |z|. */
  const cross: P2[] = [[-0.12, 0.62], [0, 0.96], [0.12, 1.1], [0.45, 1.195], [1, 1.232]];
  const line = ([f, z]: P2): Vec3[] => outer.map(([x, y], i): Vec3 => {
    const q = inner[i]!;
    return V(x + (q[0] - x) * f, y + (q[1] - y) * f, s * z);
  });
  const centre = (p: Vec3): Vec3 => [X(0), 0.6, p[2] * 0.75];
  m.scope(s > 0 ? "right front fender" : "left front fender", () => {
    for (let j = 0; j + 1 < cross.length; j++) strip(m, "paint", line(cross[j]!), line(cross[j + 1]!), centre);
    // the lip turned in, the dark lining
    const lip = line([1, 1.232]);
    const under = line([1.02, 1.2]);
    strip(m, "paint", lip, under, (p) => [p[0] * 2 - X(0), p[1] * 2 - 0.5, p[2]]);
    strip(m, "darkMetal", under, line([1.0, 0.6]), (p) => [p[0] * 2 - X(0), p[1] * 2 - 0.5, p[2]]);
    // the inner edge, where the hood does not close it
    const [o, u] = [line([0, 0.62]), line([1.0, 0.6])];
    for (const [a, b] of [[0, 3], [7, 11]] as Array<[number, number]>) strip(m, "darkMetal", o.slice(a, b), u.slice(a, b), (p) => [p[0], p[1], p[2] * 2]);
    // its two ends
    for (const i of [0, outer.length - 1]) {
      const pts = cross.map((c) => line(c)[i]!);
      fan(m, "paint", pts.concat([line([1, 0.62])[i]!]), [i === 0 ? 0.2 : 0, -1, 0]);
    }
    across(m, "rubber", s, -0.735, -0.71, 0.18, 0.56, 0.84, 1.2);
    // the inner panel behind the wheel closes the cowl's foot
    across(m, "paint", s, -0.87, -0.68, 0.98, 1.09, 0.45, 0.83);
  });
}

/** A lamp housing on its bracket beside the shell: two square lamps in chrome, the wrap-round indicator outside. */
function headlight(m: MeshBuilder, s: number): void {
  const [y0, y1] = [1.062, 1.242];
  /** Its plan from the inner end round the front to the outer. */
  const body = (g: number): Ring => {
    const r: Ring = [[X(0.38), s * (0.64 + g)], [X(0.665 - g), s * (0.66 + g)], [X(0.665 - g), s * (1.068 - g)], [X(0.4), s * (1.068 - g)]];
    return s < 0 ? r : r.slice().reverse();
  };
  m.cap("chrome", body(0.012), y0, false);
  m.loft("chrome", body(0.012), y0, body(0), y0 + 0.02, false);
  m.loft("chrome", body(0), y0 + 0.02, body(0), y1 - 0.02, false);
  m.loft("chrome", body(0), y1 - 0.02, body(0.012), y1);
  for (const z of [0.765, 0.963]) {
    fan(m, "seam", [V(0.668, y0 + 0.026, s * (z - 0.094)), V(0.668, y0 + 0.026, s * (z + 0.094)), V(0.668, y1 - 0.026, s * (z + 0.094)), V(0.668, y1 - 0.026, s * (z - 0.094))], [1, 0, 0]);
    m.slab("lampHead", [V(0.676, y0 + 0.036, s * (z - 0.082)), V(0.676, y0 + 0.036, s * (z + 0.082)), V(0.676, y1 - 0.036, s * (z + 0.082)), V(0.676, y1 - 0.036, s * (z - 0.082))], [-0.02, 0, 0]);
  }
  const amber: Ring = [[X(0.52), s * 1.06], [X(0.655), s * 1.06], [X(0.648), s * 1.11], [X(0.58), s * 1.148], [X(0.52), s * 1.148]];
  if (s > 0) amber.reverse();
  m.prism("lampAmber", amber, y0 + 0.016, y1 - 0.018);
  m.cap("lampAmber", amber, y0 + 0.016, false);
  // the bracket to the shell, the step rail over the bumper
  across(m, "chrome", s, 0.5, 0.63, 1.085, 1.22, 0.6, 0.67);
  m.slab("chrome", [V(0.76, 0.812, s * 0.63), V(0.755, 0.812, s * 1.03), V(0.755, 0.852, s * 1.03), V(0.76, 0.852, s * 0.63)], [-0.09, 0, 0]);
}

// --- the cab ----------------------------------------------------------------------------------

/** Half the cab's skin by rows, five points each: front centre, screen edge, corner, side's front, side's rear; [x, y, z]. */
const CAB: Array<Array<[number, number, number]>> = [
  [[-0.89, 1.04, 0], [-0.89, 1.04, 0.73], [-0.91, 1.04, 0.8], [-1.2, 1.04, 0.872], [-2.47, 1.04, 0.872]],
  [[-0.89, 1.925, 0], [-0.89, 1.9, 0.73], [-0.91, 1.87, 0.8], [-1.2, 1.9, 0.872], [-2.47, 1.9, 0.872]],
  [[-1.065, 1.99, 0], [-1.23, 1.985, 0.765], [-1.3, 1.975, 0.842], [-1.36, 1.95, 0.872], [-2.47, 1.95, 0.872]],
  [[-1.2, 2.5, 0], [-1.365, 2.5, 0.75], [-1.43, 2.5, 0.823], [-1.485, 2.5, 0.85], [-2.47, 2.5, 0.85]],
  [[-1.26, 2.62, 0], [-1.42, 2.62, 0.735], [-1.5, 2.62, 0.795], [-1.58, 2.62, 0.82], [-2.47, 2.62, 0.83]],
  [[-1.37, 2.72, 0], [-1.51, 2.715, 0.64], [-1.61, 2.71, 0.69], [-1.71, 2.705, 0.715], [-2.47, 2.705, 0.74]],
  [[-1.58, 2.785, 0], [-1.69, 2.77, 0.42], [-1.78, 2.765, 0.47], [-1.88, 2.76, 0.5], [-2.47, 2.76, 0.52]],
];
/** The cab's side wall at a height, `by` out of it. */
const cabZ = (y: number, by: number): number => 0.872 - 0.04 * Math.max(0, y - 1.95) + by;

/** A hairline or a plate on a side wall whose |z| `at` gives by height. */
function onSide(m: MeshBuilder, mat: string, s: number, pts: readonly P2[], at: (y: number) => number): void {
  fan(m, mat, pts.map(([x, y]): Vec3 => V(x, y, s * at(y))), [0, 0, s]);
}
/** A closed line of hairlines `w` wide through the points of a side wall. */
function outline(m: MeshBuilder, mat: string, s: number, pts: readonly P2[], w: number, at: (y: number) => number): void {
  const n = pts.length;
  const c: P2 = [pts.reduce((a, p) => a + p[0], 0) / n, pts.reduce((a, p) => a + p[1], 0) / n];
  const inn = pts.map(([x, y]): P2 => {
    const l = Math.hypot(x - c[0], y - c[1]);
    return [x + ((c[0] - x) * w * 1.3) / l, y + ((c[1] - y) * w * 1.3) / l];
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    onSide(m, mat, s, [pts[i]!, pts[j]!, inn[j]!, inn[i]!], at);
  }
}

function cab(m: MeshBuilder): void {
  m.scope("cab", () => {
    m.scope("shell", () => {
      const rows = CAB.map((r) => whole(r.map(([x, y, z]): Vec3 => V(x, y, z))));
      for (let j = 0; j + 1 < rows.length; j++) strip(m, "paint", rows[j]!, rows[j + 1]!, (p) => [X(-2.1), Math.min(p[1], 2.2), p[2] * 0.3]);
      fan(m, "paint", rows[6]!, [0, 1, 0]);
      fan(m, "darkMetal", rows[0]!, [0, -1, 0]);
    });
    m.scope("windscreen", () => {
      for (const s of [-1, 1]) {
        const [a, b, c, d] = [CAB[2]![0]!, CAB[2]![1]!, CAB[3]![1]!, CAB[3]![0]!];
        /** On the pane's plane, t out from the middle, h up, `by` proud. */
        const at = (t: number, h: number, by: number): Vec3 => {
          const p = [0, 1, 2].map((k) => (a[k]! * (1 - t) + b[k]! * t) * (1 - h) + (d[k]! * (1 - t) + c[k]! * t) * h);
          return V(p[0]! + by, p[1]! + by * 0.25, s * (p[2]! + by * 0.2));
        };
        const pane = (mat: string, t0: number, t1: number, h0: number, h1: number, by: number): void =>
          m.slab(mat, [at(t0, h0, by), at(t1, h0, by), at(t1, h1, by), at(t0, h1, by)], [-0.03, -0.008, s * -0.006]);
        pane("seam", 0.004, 0.985, 0.03, 0.99, 0.006);
        pane("glass", 0.035, 0.96, 0.075, 0.96, 0.014);
        // the wiper
        m.rod("seam", at(0.62, 0.0, 0.03), at(0.16, 0.13, 0.03), 0.009, 3, false);
      }
    });
    m.scope("visor", () => {
      // the drop visor: from the roof's brow out over the screen's head, peaked in the middle
      const lip = [V(-1.0, 2.515, 0), V(-1.18, 2.5, 0.775), V(-1.3, 2.492, 0.855)];
      const root = [V(-1.31, 2.7, 0), V(-1.44, 2.675, 0.7), V(-1.56, 2.62, 0.832)];
      const down = (p: Vec3): Vec3 => [p[0] - 0.006, p[1] - 0.014, p[2]];
      const [l, r] = [whole(lip), whole(root)];
      strip(m, "steel", l, r, (p) => [p[0] - 0.3, 0, p[2]]);
      strip(m, "steel", l.map(down), r.map(down), (p) => [p[0] + 0.3, 5, p[2]]);
      strip(m, "chrome", l, l.map(down), (p) => [p[0] - 1, p[1], p[2]]);
      for (const i of [0, l.length - 1]) fan(m, "chrome", [l[i]!, r[i]!, down(r[i]!), down(l[i]!)], [0, 0, i === 0 ? -1 : 1]);
    });
    for (const s of [-1, 1]) m.scope(s > 0 ? "right door" : "left door", () => {
      const at = (by: number) => (y: number): number => cabZ(y, by);
      // the door's gap, square above, round below behind
      outline(m, "paintDark", s, [[-1.235, 1.17], [-1.98, 1.17], [-2.06, 1.2], [-2.095, 1.28], [-2.095, 2.47], [-1.53, 2.47], [-1.395, 1.93], [-1.235, 1.9]], 0.012, at(0.003));
      // the window in its rubber, the quarter vent ahead of its chrome post
      const pane = (mat: string, pts: readonly P2[], by: number): void => m.slab(mat, pts.map(([x, y]): Vec3 => V(x, y, s * cabZ(y, by))), [0, 0, -s * 0.03]);
      pane("seam", [[-1.42, 1.965], [-2.055, 1.965], [-2.07, 1.985], [-2.07, 2.415], [-2.05, 2.435], [-1.55, 2.435], [-1.525, 2.42], [-1.41, 1.985]], 0.008);
      pane("glass", [[-1.445, 1.99], [-1.62, 1.99], [-1.62, 2.41], [-1.555, 2.41]], 0.014);
      pane("glass", [[-1.648, 1.99], [-2.045, 1.99], [-2.045, 2.41], [-1.648, 2.41]], 0.014);
      pane("chrome", [[-1.622, 1.975], [-1.646, 1.975], [-1.646, 2.425], [-1.622, 2.425]], 0.022);
      // the handle in its cup
      pane("seam", [[-1.93, 1.3], [-2.005, 1.3], [-2.005, 1.42], [-1.93, 1.42]], 0.006);
      pane("chrome", [[-1.95, 1.32], [-1.985, 1.32], [-1.985, 1.405], [-1.95, 1.405]], 0.02);
    });
    m.scope("roof lights", () => {
      for (const z of [-0.65, -0.22, 0, 0.22, 0.65]) {
        const y = z === 0 || Math.abs(z) < 0.3 ? 2.765 : 2.715;
        const x = Math.abs(z) < 0.3 ? -1.53 : -1.6;
        m.slab("marker", [V(x + 0.05, y - 0.02, z - 0.05), V(x + 0.05, y - 0.02, z + 0.05), V(x + 0.03, y + 0.045, z + 0.042), V(x + 0.03, y + 0.045, z - 0.042)], [-0.1, 0, 0]);
      }
      // two square work lamps on their posts, a round one at each end of the visor
      for (const s of [-1, 1]) {
        across(m, "chrome", s, -1.72, -1.63, 2.77, 2.915, 0.35, 0.53);
        fan(m, "lens", [V(-1.627, 2.83, s * 0.365), V(-1.627, 2.83, s * 0.515), V(-1.627, 2.9, s * 0.515), V(-1.627, 2.9, s * 0.365)], [1, 0, 0]);
        const round = (r: number): Ring => ngon(8, r, 0, s * 0.95, 2.6);
        m.sweep("chrome", "x", round(0.03), X(-1.52), round(0.068), X(-1.41));
        fan(m, "lens", ngon(8, 0.056, 0, s * 0.95, 2.6).map(([z, y]): Vec3 => [X(-1.406), y, z]), [1, 0, 0]);
        across(m, "chrome", s, -1.49, -1.465, 2.555, 2.58, 0.82, 0.95);
      }
    });
  });
}

/** The mirrors on their tube frames: a tall one, a round one under it. */
function mirrors(m: MeshBuilder, s: number): void {
  const rod = (a: Vec3, b: Vec3): void => m.rod("chrome", a, b, 0.012, 4, false);
  const [xm, zi, zo] = [-1.7, 1.17, 1.322];
  across(m, "chrome", s, xm - 0.035, xm + 0.03, 2.03, 2.42, zi, zo);
  fan(m, "glass", [V(xm - 0.037, 2.045, s * (zi + 0.012)), V(xm - 0.037, 2.045, s * (zo - 0.012)), V(xm - 0.037, 2.405, s * (zo - 0.012)), V(xm - 0.037, 2.405, s * (zi + 0.012))], [-1, 0, 0]);
  // the bow round it, its arms to the door's front edge above and below, the stay between them
  rod(V(xm, 2.45, s * 0.85), V(xm, 2.45, s * 1.337));
  rod(V(xm, 2.455, s * 1.336), V(xm, 2.0, s * 1.336));
  rod(V(xm, 2.005, s * 1.337), V(xm, 2.005, s * 1.13));
  rod(V(xm, 2.46, s * 1.145), V(xm, 2.0, s * 1.145));
  rod(V(xm, 2.455, s * 1.15), V(-1.47, 2.47, s * 0.845));
  rod(V(xm, 2.01, s * 1.15), V(-1.34, 1.935, s * 0.865));
  rod(V(xm, 2.03, s * 1.145), V(-1.45, 2.42, s * 0.85));
  const disc = (r: number): Ring => ngon(8, r, 0, s * 1.24, 1.9);
  m.sweep("chrome", "x", disc(0.088), X(xm - 0.03), disc(0.055), X(xm + 0.02));
  rod(V(xm, 1.93, s * 1.24), V(xm, 2.02, s * 1.24));
}

/** The chrome air cleaner on the cowl, its perforated head, its bands; the column of amber lamps between it and the hood. */
function airCleaner(m: MeshBuilder, s: number): void {
  const [cx, cz] = [X(-1.125), s * 0.99];
  const n = 12;
  const can = (r: number): Ring => ngon(n, r, 0, cx, cz);
  m.cap("steel", can(0.165), 1.085, false);
  m.loft("chrome", can(0.165), 1.085, can(0.182), 1.105, false);
  m.prism("chrome", can(0.182), 1.105, 1.69, false);
  m.prism("perforated", can(0.182), 1.69, 1.865, false);
  m.loft("chrome", can(0.182), 1.865, can(0.165), 1.893);
  for (const y of [1.36, 1.685]) m.prism("steel", can(0.187), y - 0.011, y + 0.011, false);
  across(m, "steel", s, -1.17, -1.08, 1.6, 1.64, 0.78, 0.86);
  m.scope("lamp column", () => {
    across(m, "steel", s, -0.94, -0.92, 1.24, 1.755, 0.79, 0.905);
    for (let i = 0; i < 6; i++) fan(m, "marker", ngon(6, 0.034, Math.PI / 6, s * 0.857, 1.285 + i * 0.085).map(([z, y]): Vec3 => [X(-0.916), y, z]), [1, 0, 0]);
  });
}

// --- the sleeper ------------------------------------------------------------------------------

/** The sleeper's rows: height, front, half width, rear, how round its front corner is. */
const SLEEPER: Array<[number, number, number, number, number]> = [
  [1.06, -2.46, 1.165, -4.02, 0.1], [1.17, -2.46, 1.17, SLEEPER_BACK, 0.1], [2.47, -2.46, 1.165, SLEEPER_BACK, 0.1], [2.7, -2.475, 1.15, SLEEPER_BACK, 0.13],
  [2.87, -2.52, 1.11, SLEEPER_BACK, 0.18], [2.99, -2.61, 1.04, SLEEPER_BACK, 0.22], [3.07, -2.76, 0.94, SLEEPER_BACK, 0.25], [3.1, -2.95, 0.84, SLEEPER_BACK, 0.25],
];
/** Its side's |z| at a height below the shoulder, `by` out. */
const sleeperZ = (by: number) => (y: number): number => (y < 2.47 ? 1.17 - (0.005 * (y - 1.17)) / 1.3 : 1.165 - (0.015 * (y - 2.47)) / 0.23) + by;

function sleeper(m: MeshBuilder): void {
  m.scope("sleeper", () => {
    const row = ([y, xf, hw, xr, r]: readonly [number, number, number, number, number]): Vec3[] =>
      whole([V(xf, y, 0), V(xf, y, hw - 2 * r), V(xf - r * 0.45, y, hw - r * 0.45), V(xf - r * 1.6, y, hw), V(xr, y, hw)]);
    const rows = SLEEPER.map(row);
    m.scope("box", () => {
      for (let j = 0; j + 1 < rows.length; j++) {
        strip(m, "paint", rows[j]!, rows[j + 1]!, (p) => [X(-3.4), Math.min(p[1], 2.4), p[2] * 0.4]);
        const [a, b] = [rows[j]!, rows[j + 1]!];
        const e = a.length - 1;
        m.facets("paint", [a[0]!, a[e]!, b[e]!, a[0]!, b[e]!, b[0]!], [-1, -0.2, 0]);
      }
      fan(m, "paint", rows[7]!, [0, 1, 0]);
      fan(m, "darkMetal", rows[0]!, [0, -1, 0]);
    });
    roof(m);
    for (const s of [-1, 1]) m.scope(s > 0 ? "right side" : "left side", () => {
      const at = sleeperZ(0.003);
      const line = (a: P2, b: P2): void => {
        const w = 0.005;
        const flat = Math.abs(a[1] - b[1]) < 1e-6;
        onSide(m, "paintDark", s, flat ? [[a[0], a[1] - w], [b[0], b[1] - w], [b[0], b[1] + w], [a[0], a[1] + w]] : [[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + w, b[1]], [b[0] - w, b[1]]], at);
      };
      line([-2.64, 2.46], [SLEEPER_BACK + 0.005, 2.46]);
      line([-3.9, 1.18], [-3.9, 2.45]);
      line([-3.9, 2.471], [-3.9, 2.69]);
      // the tall bunk door on the left, the baggage hatch on the right
      const [x0, x1, y0, y1] = s < 0 ? [-3.38, -3.84, 1.2, 2.36] : [-3.42, -3.82, 1.2, 1.72];
      const r = 0.06;
      outline(m, "steel", s, [[x0 - r, y0], [x1 + r, y0], [x1, y0 + r], [x1, y1 - r], [x1 + r, y1], [x0 - r, y1], [x0, y1 - r], [x0, y0 + r]], 0.012, at);
      const plate = (mat: string, x: number, y: number, w: number, h: number): void => m.slab(mat, [V(x - w, y - h, s * sleeperZ(0.016)(y - h)), V(x + w, y - h, s * sleeperZ(0.016)(y - h)), V(x + w, y + h, s * sleeperZ(0.016)(y + h)), V(x - w, y + h, s * sleeperZ(0.016)(y + h))], [0, 0, -s * 0.03]);
      plate("seam", s < 0 ? -3.72 : -3.52, 1.36, 0.032, 0.06);
      plate("chrome", -3.72, 2.1, 0.035, 0.1);
      plate("chrome", -3.72, 2.62, 0.03, 0.075);
    });
    m.scope("back", () => {
      const x = SLEEPER_BACK - 0.003;
      for (const y of [1.75, 2.46, 3.09]) fan(m, "paintDark", [V(x, y - 0.006, -1.1), V(x, y - 0.006, 1.1), V(x, y + 0.006, 1.1), V(x, y + 0.006, -1.1)], [-1, 0, 0]);
      m.rod("steel", V(SLEEPER_BACK - 0.06, 1.95, -0.45), V(SLEEPER_BACK - 0.06, 1.95, 0.45), 0.018, 5);
      for (const s of [-1, 1]) {
        across(m, "steel", s, SLEEPER_BACK - 0.06, SLEEPER_BACK + 0.01, 1.93, 1.97, 0.4, 0.44);
        m.rod("steel", V(SLEEPER_BACK - 0.05, 1.45, s * 1.02), V(SLEEPER_BACK - 0.05, 2.1, s * 1.02), 0.016, 5);
        for (const y of [1.46, 2.09]) m.rod("steel", V(SLEEPER_BACK - 0.05, y, s * 1.02), V(SLEEPER_BACK, y, s * 1.02), 0.014, 4, false);
      }
    });
  });
}

/** The streamlined roof: it rises from the cab's brow in one curve and widens at its tail to the sleeper's full width. */
function roof(m: MeshBuilder): void {
  /** x, half width at the foot, foot, crown, how square its section is (1 an ellipse, less is squarer). */
  const at: Array<[number, number, number, number, number]> = [
    [-1.5, 0.56, 2.73, 2.8, 0.7], [-1.58, 0.65, 2.68, 2.93, 0.7], [-1.76, 0.735, 2.66, 3.1, 0.7], [-2.05, 0.8, 2.6, 3.27, 0.66], [-2.47, 0.84, 2.55, 3.445, 0.62], [-2.95, 0.92, 3.0, 3.6, 0.6], [-3.5, 0.95, 3.06, 3.74, 0.55],
    [-3.86, 0.99, 3.0, 3.81, 0.45], [-4.02, 1.09, 2.9, 3.835, 0.3], [SLEEPER_BACK - 0.012, 1.145, 2.74, 3.86, 0.2],
  ];
  const line = ([x, b, y0, y1, p]: readonly [number, number, number, number, number]): Vec3[] => {
    const half: Vec3[] = [];
    for (let i = 0; i <= 6; i++) {
      const a = (i * Math.PI) / 12;
      half.push(V(x, y0 + (y1 - y0) * Math.pow(Math.max(0, Math.cos(a)), p), i === 6 ? b : b * Math.pow(Math.sin(a), p)));
    }
    return whole(half);
  };
  m.scope("high roof", () => {
    const rows = at.map(line);
    for (let j = 0; j + 1 < rows.length; j++) strip(m, "paint", rows[j]!, rows[j + 1]!, (p) => [p[0] - 0.15, 2.6, p[2] * 0.5]);
    fan(m, "paint", rows[0]!, [1, 0, 0]);
    fan(m, "paint", rows[at.length - 1]!, [-1, 0, 0]);
    fan(m, "paint", [V(SLEEPER_BACK, 2.74, -1.145), V(SLEEPER_BACK, 2.74, 1.145), V(SLEEPER_BACK - 0.012, 2.74, 1.145), V(SLEEPER_BACK - 0.012, 2.74, -1.145)], [0, -1, 0]);
    // clearance lamps along its brow
    for (const s of [-1, 1]) for (const z of [0.18, 0.5]) {
      const y = 3.44 + 0.02 - z * z * 0.32;
      across(m, "marker", s, -2.6, -2.48, y - 0.03, y + 0.035, z - 0.045, z + 0.045);
    }
  });
}

/** The stack in its polished heat shield beside the cab's back, the grab handle on it, the elbow below. */
function stack(m: MeshBuilder, s: number): void {
  const shield: Ring = [[X(-2.472), s * 0.86], [X(-2.472), s * 1.185], [X(-2.25), s * 1.185], [X(-2.15), s * 1.14], [X(-2.095), s * 1.05], [X(-2.085), s * 0.86]];
  if (s < 0) shield.reverse();
  m.prism("chrome", shield, 1.0, 2.485);
  m.cap("steel", shield, 1.0, false);
  const pipe = ngon(10, 0.075, 0, X(-2.33), s * 1.03);
  m.prism("chrome", pipe, 2.4, 3.76, false);
  // its mouth cut on the slant
  const mouth = pipe.map(([x, z]): Vec3 => [x, 3.87 - (x - X(-2.33)) * 0.9, z]);
  const foot = pipe.map(([x, z]): Vec3 => [x, 3.76, z]);
  strip(m, "chrome", foot.concat([foot[0]!]), mouth.concat([mouth[0]!]), (p) => [X(-2.33), p[1], s * 1.03]);
  fan(m, "seam", mouth, [0.6, 1, 0]);
  m.rod("steel", V(-2.33, 1.25, s * 1.235), V(-2.33, 2.25, s * 1.235), 0.016, 6);
  for (const y of [1.27, 2.23]) across(m, "steel", s, -2.345, -2.315, y - 0.015, y + 0.015, 1.18, 1.235);
  m.rod("steel", V(-2.28, 1.01, s * 1.0), V(-2.24, 0.88, s * 0.94), 0.072, 7, true);
  m.rod("steel", V(-2.245, 0.9, s * 0.95), V(-2.12, 0.8, s * 0.6), 0.072, 7, true);
}

/** The polished sill under cab and sleeper with its amber lamps. */
function sill(m: MeshBuilder, s: number): void {
  across(m, "chrome", s, -2.08, -0.9, 0.965, 1.05, 0.7, 0.885);
  across(m, "chrome", s, -3.98, -2.475, 0.975, 1.07, 0.9, 1.175);
  const lamp = (x: number, z: number): void => batten(m, "marker", 2, s, s * z, s * (z + 0.018), X(x), 0.045, 0.992, 1.034);
  for (const x of [-1.05, -1.5, -1.95]) lamp(x, 0.885);
  for (let i = 0; i < 5; i++) lamp(-2.62 - i * 0.31, 1.175);
}

/** The whole cab, hood and sleeper of the tractor. */
export function truckCab(m: MeshBuilder): void {
  hood(m);
  grille(m);
  bumper(m);
  for (const s of [-1, 1]) fender(m, s);
  m.scope("headlights", () => { for (const s of [-1, 1]) headlight(m, s); });
  cab(m);
  m.scope("mirrors", () => { for (const s of [-1, 1]) mirrors(m, s); });
  m.scope("air cleaners", () => { for (const s of [-1, 1]) airCleaner(m, s); });
  sleeper(m);
  m.scope("exhaust stacks", () => { for (const s of [-1, 1]) stack(m, s); });
  m.scope("sills", () => { for (const s of [-1, 1]) sill(m, s); });
}
