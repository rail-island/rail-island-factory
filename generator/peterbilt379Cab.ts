// The Peterbilt 379's cab (docs/models/world-trucks-detail.md, "The Peterbilt 379 in detail"): the extended
// hood, the flat split windscreen and the 63 in sleeper with the raised roof, drawn through the world truck
// kit's CabSpec.cabDrawer. Its wheels and rear frame are peterbilt379Gear.ts's, its trailers peterbilt379.ts's.
//
// Measured on assets/peterbilt-379/ with cameras fitted to the black 2003 and the blue 1993 tractor (14 and 12
// points, mostly within 2 to 11 px), which agree with the 379 solved for the American truck
// (americanTruckCab.ts). Metres, `x` from the front axle, forward positive:
// - bumper x 0.78, 0.33 to 0.76 m, z 1.22, square ends turned back; the axle 0.8 m behind the nose;
// - radiator shell x 0.76 to 0.60, 0.78 to 1.90 m, z 0.62, all edges rounded; the opening z 0.52, 0.86 to
//   1.75 m, a fine mesh behind three slim uprights; the oval emblem 0.2 m wide on the band above it;
// - hood z 0.62 at the shell to 0.80 at the cowl (x -0.88), 1.89 to 1.97 m, riveted joint at 1.655 m;
// - fender lip: 0.81 m at x 0.67, 1.16 at 0.44, 1.27 at 0.08, 1.05 at -0.41, 0.72 at -0.62; z 1.23;
// - lamp pods x 0.67, z 0.68 to 1.13, 1.06 to 1.24 m, the turn signal outside them;
// - screen foot 1.99 m, head 2.50; door window x -1.28 (its low front corner) to -1.92, 1.96 to 2.45 m, the
//   vent pane's post at -1.56; door 1.18 to 2.53 m, back edge -2.09;
// - air cleaner x -1.125, z 0.99, 1.09 to 1.89 m; heat shield x -2.09 to -2.46, 1.0 to 2.48 m; the stack in it;
// - sleeper from x -2.46 (127 in behind the bumper), z 1.17, sides to 2.86, shoulder 3.13, crown 3.28 m; its
//   window 0.6 m long, 2.0 to 2.4 m, the baggage door 1.18 to 1.68 m under it;
// - step box x -1.39 to -2.12, 0.42 to 0.80 m, z 1.05, its tread 0.37 m; tanks 0.66 m thick behind it.

import { batten, face, fan, strip } from "./americanTruckCab.ts";
import { ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ord, type CabPlace, type CabResult, type CabSpec, type Kit } from "./truckKit.ts";

type P2 = [number, number];

/** How far the bumper's plane, the kit's nose, stands ahead of the front axle; the sleeper's back wall. */
export const P379 = { front: 0.805, back: -4.03 };

const SIDES: readonly number[] = [-1, 1];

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

/** An upright ellipse's points (a, y), half sizes `a` and `b`. */
const oval = (c: number, y: number, a: number, b: number, n: number): P2[] =>
  Array.from({ length: n }, (_, i): P2 => [c + a * Math.cos(((i + 0.5) * 2 * Math.PI) / n), y + b * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]);

/** A box on side s, |z| from a to b, x from the front axle. */
function across(k: Kit, ax: number, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number): void {
  k.blk(mat, ax + x0, ax + x1, y0, y1, ...ord(s * a, s * b));
}

// --- the front --------------------------------------------------------------------------------

/** The deep polished bumper: a flat face, its top rolled over, its square ends turned back. */
function bumper(k: Kit, ax: number): void {
  const plan: P2[] = [[0.785, 0], [0.78, 0.7], [0.77, 1.14], [0.747, 1.2], [0.705, 1.22], [0.57, 1.22]];
  /** The line at a height, drawn in by `g`. */
  const line = (g: number, y: number): Vec3[] => whole(plan.map(([x, z], i): Vec3 => [ax + (i === 5 ? x : x - g), y, z * (1 - g / 1.22)]));
  const rows = [line(0.02, 0.33), line(0, 0.345), line(0, 0.715), line(0.012, 0.745), line(0.045, 0.76)];
  k.m.scope("bumper", () => {
    for (let j = 0; j + 1 < rows.length; j++) strip(k.m, "chrome", rows[j]!, rows[j + 1]!, (p) => [ax + 0.3, 0.55, p[2] * 0.6]);
    const back = (r: Vec3[]): Vec3[] => r.map((p): Vec3 => [ax + 0.57, p[1], p[2]]);
    const [foot, top] = [rows[0]!, rows[4]!];
    strip(k.m, "chrome", top, back(top), (p) => [p[0], 0, p[2]]);
    strip(k.m, "trim", foot, back(foot), (p) => [p[0], 1, p[2]]);
    strip(k.m, "trim", back(foot), back(top), (p) => [ax + 1, p[1], p[2]]);
    // the two tow holes, the plate between them
    for (const s of SIDES) fan(k.m, "seam", [[ax + 0.788, 0.6, s * 0.4], [ax + 0.788, 0.6, s * 0.48], [ax + 0.788, 0.68, s * 0.48], [ax + 0.788, 0.68, s * 0.4]], [1, 0, 0]);
    k.endPanel("plate", 1, ax + 0.785, -0.155, 0.155, 0.47, 0.625, 0.012, 0.02);
    // the mounts to the frame
    for (const s of SIDES) across(k, ax, "chassis", s, 0.3, 0.58, 0.55, 0.72, 0.33, 0.42);
  });
  k.keep("chrome", ax + 0.57, ax + 0.785, 0.33, 0.76, -1.22, 1.22, 30);
}

/** The radiator shell: a deep chrome frame rounded all round, the fine wire mesh set back in it, three slim uprights, the emblem. */
function grille(k: Kit, ax: number): void {
  const ring = (x: number, hw: number, y0: number, y1: number, low: number, high: number): Vec3[] => {
    const r = roundRect(hw, y0, y1, low, high, 4).map(([z, y]): Vec3 => [ax + x, y, z]);
    r.push(r[0]!);
    return r;
  };
  k.m.scope("grille", () => {
    k.m.scope("shell", () => {
      const rows = [ring(0.6, 0.625, 0.78, 1.9, 0.04, 0.13), ring(0.695, 0.625, 0.78, 1.9, 0.04, 0.13), ring(0.733, 0.612, 0.792, 1.888, 0.04, 0.122), ring(0.755, 0.578, 0.82, 1.854, 0.035, 0.1), ring(0.76, 0.532, 0.848, 1.762, 0.03, 0.045)];
      for (let j = 0; j + 1 < rows.length; j++) strip(k.m, "chrome", rows[j]!, rows[j + 1]!, (p) => [ax + 0.45, 1.34 + (p[1] - 1.34) * 0.4, p[2] * 0.4]);
      strip(k.m, "steel", rows[4]!, ring(0.727, 0.52, 0.86, 1.75, 0.03, 0.045), (p) => [p[0], 1.3 + (p[1] - 1.3) * 3, p[2] * 3]);
    });
    k.m.scope("mesh", () => {
      fan(k.m, "grille", roundRect(0.523, 0.857, 1.753, 0.03, 0.045, 1).map(([z, y]): Vec3 => [ax + 0.729, y, z]), [1, 0, 0]);
      // the wires: fine lines close together
      const n = 38;
      for (let i = 0; i < n; i++) {
        const y = 0.878 + (0.854 * i) / (n - 1);
        fan(k.m, "steel", [[ax + 0.734, y - 0.005, -0.514], [ax + 0.734, y - 0.005, 0.514], [ax + 0.734, y + 0.005, 0.514], [ax + 0.734, y + 0.005, -0.514]], [1, 0, 0]);
      }
    });
    for (const z of [-0.26, 0, 0.26]) batten(k.m, "chrome", 0, 1, ax + 0.728, ax + 0.751, z, 0.01, 0.852, 1.758);
    // the red oval in its bright rim on the band over the mesh
    k.slab("chrome", oval(0, 1.813, 0.108, 0.052, 12).map(([z, y]): Vec3 => [ax + 0.769, y, z]), [-0.03, 0, 0]);
    fan(k.m, "reflector", oval(0, 1.813, 0.094, 0.041, 12).map(([z, y]): Vec3 => [ax + 0.773, y, z]), [1, 0, 0]);
  });
  k.keep("chrome", ax + 0.6, ax + 0.772, 0.78, 1.9, -0.62, 0.62, 60);
  k.keep("grille", ax + 0.68, ax + 0.78, 0.86, 1.75, -0.52, 0.52, 50);
}

/** The hood's section at x, `grow` out of it: from the foot over the shoulder to the centre line. */
function hoodHalf(ax: number, x: number, grow = 0): Vec3[] {
  const t = (0.62 - x) / 1.5;
  const hw = 0.615 + 0.185 * t + grow;
  const top = 1.883 + 0.05 * t + grow;
  const pts: P2[] = [[hw, 1.0], [hw, 1.655], [hw - 0.01, top - 0.13], [hw - 0.036, top - 0.055], [hw - 0.075, top - 0.016], [hw - 0.14, top], [hw * 0.45, top + 0.006 + 0.03 * t], [0, top + 0.008 + 0.036 * t]];
  return pts.map(([z, y]): Vec3 => [ax + x, y, z]);
}
const hoodLine = (ax: number, x: number, grow = 0): Vec3[] => {
  const h = hoodHalf(ax, x, grow);
  return h.concat(h.slice(0, -1).reverse().map((p): Vec3 => [p[0], p[1], -p[2]]));
};
const HOOD_BACK = -0.88;

function hood(k: Kit, ax: number): void {
  const inside = (p: Vec3): Vec3 => [p[0], 1.35, p[2] * 0.3];
  k.m.scope("hood", () => {
    strip(k.m, "cab", hoodLine(ax, 0.62), hoodLine(ax, HOOD_BACK), inside);
    strip(k.m, "seam", hoodLine(ax, HOOD_BACK - 0.012, 0.004), hoodLine(ax, HOOD_BACK + 0.004, 0.004), inside);
    for (const s of SIDES) {
      // the riveted joint between the hood's top and its side
      const [a, b] = [hoodHalf(ax, 0.6)[1]!, hoodHalf(ax, HOOD_BACK + 0.02)[1]!];
      const at = (p: Vec3, y: number): Vec3 => [p[0], y, s * (p[2] + 0.003)];
      face(k.m, "cab2", at(a, 1.647), at(b, 1.647), at(b, 1.655), at(a, 1.655), [0, 0, s]);
      // the emblem on the side
      const z = (x: number): number => 0.615 + (0.185 * (0.62 - x)) / 1.5;
      for (const [mat, e, by] of [["chrome", 1, 0.006], ["reflector", 0.84, 0.011]] as Array<[string, number, number]>) {
        fan(k.m, mat, oval(0, 1.585, 0.1 * e, 0.045 * e, 10).map(([x, y]): Vec3 => [ax + x, y, s * (z(x) + by)]), [0, 0, s]);
      }
    }
    // the radiator and the engine behind it, clear of the wheels at lock
    k.blk("trim", ax + 0.61, ax + 0.72, 0.8, 1.79, -0.6, 0.6);
    k.blk("chassis", ax - 0.85, ax + 0.55, 0.62, 1.02, -0.42, 0.42);
    fan(k.m, "trim", [[ax + 0.62, 1.005, -0.6], [ax + 0.62, 1.005, 0.6], [ax + HOOD_BACK, 1.005, 0.78], [ax + HOOD_BACK, 1.005, -0.78]], [0, -1, 0]);
  });
  k.keep("cab", ax + HOOD_BACK, ax + 0.61, 1.0, 1.93, -0.7, 0.7, 55);
}

/** A swept fender: round over the wheel and crowned across, a rolled lip, the splash plate at its front, the flap behind it. */
function fender(k: Kit, ax: number, s: number): void {
  const m = k.m;
  const outer: P2[] = [[0.69, 0.79], [0.7, 0.92], [0.655, 1.04], [0.55, 1.15], [0.39, 1.235], [0.2, 1.285], [0, 1.297], [-0.2, 1.27], [-0.38, 1.2], [-0.53, 1.08], [-0.64, 0.91], [-0.7, 0.7], [-0.735, 0.5]];
  const inner: P2[] = [[0.63, 0.79], [0.632, 0.9], [0.59, 0.985], [0.49, 1.08], [0.35, 1.15], [0.18, 1.195], [0, 1.207], [-0.18, 1.18], [-0.335, 1.115], [-0.47, 1.005], [-0.57, 0.86], [-0.625, 0.68], [-0.66, 0.5]];
  /** Across the fender: how far towards the lip, and |z|. */
  const cross: P2[] = [[-0.12, 0.62], [0, 0.93], [0.08, 1.06], [0.24, 1.15], [0.52, 1.208], [1, 1.234]];
  const line = ([f, z]: P2): Vec3[] => outer.map(([x, y], i): Vec3 => {
    const q = inner[i]!;
    return [ax + x + (q[0] - x) * f, y + (q[1] - y) * f, s * z];
  });
  m.scope(s > 0 ? "right front fender" : "left front fender", () => {
    for (let j = 0; j + 1 < cross.length; j++) strip(m, "cab", line(cross[j]!), line(cross[j + 1]!), (p) => [ax, 0.6, p[2] * 0.75]);
    const lip = line([1, 1.234]);
    const under = line([1.02, 1.2]);
    const away = (p: Vec3): Vec3 => [p[0] * 2 - ax, p[1] * 2 - 0.5, p[2]];
    strip(m, "cab", lip, under, away);
    strip(m, "trim", under, line([1.0, 0.6]), away);
    // the inner edge, where the hood does not close it
    const [o, u] = [line([0, 0.62]), line([1.0, 0.6])];
    for (const [a, b] of [[0, 4], [8, 13]] as Array<[number, number]>) strip(m, "trim", o.slice(a, b), u.slice(a, b), (p) => [p[0], p[1], p[2] * 2]);
    // a dark liner over the hood's side inside the arch
    const wall = (x: number, y: number): Vec3 => [ax + x, y, s * (0.615 + (0.185 * (0.62 - x)) / 1.5 + 0.008)];
    strip(m, "trim", inner.slice(3, 10).map((q) => wall(q[0], q[1])), inner.slice(3, 10).map((q) => wall(q[0], 0.996)), (p) => [p[0], p[1], 0]);
    for (const i of [0, outer.length - 1]) fan(m, "cab", cross.map((c) => line(c)[i]!).concat([line([1, 0.62])[i]!]), [i === 0 ? 0.2 : 0, -1, 0]);
    across(k, ax, "rubber", s, -0.74, -0.715, 0.18, 0.56, 0.84, 1.2);
    // the inner panel behind the wheel closes the cowl's foot
    across(k, ax, "cab", s, -0.87, -0.68, 0.98, 1.09, 0.45, 0.83);
    // the polished step over the bumper
    k.slab("chrome", [[ax + 0.765, 0.8, s * 0.64], [ax + 0.755, 0.8, s * 1.08], [ax + 0.74, 0.845, s * 1.08], [ax + 0.75, 0.845, s * 0.64]], [-0.07, 0, 0]);
    k.keep("cab", ax - 0.68, ax + 0.69, 0.98, 1.28, ...ord(s * 0.62, s * 1.23), 26);
  });
}

/** A lamp pod standing on its bracket beside the shell: two square lamps in chrome, the turn signal at its outer end. */
function headlight(k: Kit, ax: number, s: number): void {
  const m = k.m;
  const [y0, y1] = [1.062, 1.246];
  const f = 0.672;
  /** Its plan from the inner end round the front to the outer. */
  const body = (g: number): Ring => {
    const r: Ring = [[ax + 0.38, s * (0.655 + g)], [ax + f - g, s * (0.672 + g)], [ax + f - g, s * (1.082 - g)], [ax + 0.4, s * (1.082 - g)]];
    return s < 0 ? r : r.slice().reverse();
  };
  m.cap("chrome", body(0.012), y0, false);
  m.loft("chrome", body(0.012), y0, body(0), y0 + 0.02, false);
  m.loft("chrome", body(0), y0 + 0.02, body(0), y1 - 0.02, false);
  m.loft("chrome", body(0), y1 - 0.02, body(0.012), y1);
  for (const z of [0.779, 0.977]) {
    fan(m, "seam", [[ax + f + 0.003, y0 + 0.024, s * (z - 0.092)], [ax + f + 0.003, y0 + 0.024, s * (z + 0.092)], [ax + f + 0.003, y1 - 0.024, s * (z + 0.092)], [ax + f + 0.003, y1 - 0.024, s * (z - 0.092)]], [1, 0, 0]);
    m.slab("lampHead", [[ax + f + 0.012, y0 + 0.036, s * (z - 0.079)], [ax + f + 0.012, y0 + 0.036, s * (z + 0.079)], [ax + f + 0.012, y1 - 0.036, s * (z + 0.079)], [ax + f + 0.012, y1 - 0.036, s * (z - 0.079)]], [-0.02, 0, 0]);
  }
  const amber: Ring = [[ax + 0.545, s * 1.074], [ax + 0.66, s * 1.074], [ax + 0.65, s * 1.115], [ax + 0.605, s * 1.155], [ax + 0.545, s * 1.155]];
  if (s > 0) amber.reverse();
  m.prism("lampAmber", amber, y0 + 0.016, y1 - 0.018);
  m.cap("lampAmber", amber, y0 + 0.016, false);
  across(k, ax, "chrome", s, 0.5, 0.63, 1.09, 1.22, 0.6, 0.68);
}

// --- the cab ----------------------------------------------------------------------------------

/** Half the cab's skin by rows, five points each: front centre, screen edge, corner, side's front, side's rear; [x, y, z]. */
const CAB: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
  [[-0.89, 1.04, 0], [-0.89, 1.04, 0.73], [-0.91, 1.04, 0.8], [-1.2, 1.04, 0.872], [-2.47, 1.04, 0.872]],
  [[-0.89, 1.925, 0], [-0.89, 1.9, 0.73], [-0.91, 1.87, 0.8], [-1.2, 1.9, 0.872], [-2.47, 1.9, 0.872]],
  [[-1.065, 1.99, 0], [-1.2, 1.985, 0.765], [-1.25, 1.975, 0.842], [-1.32, 1.95, 0.872], [-2.47, 1.95, 0.872]],
  [[-1.2, 2.5, 0], [-1.335, 2.5, 0.75], [-1.39, 2.5, 0.823], [-1.45, 2.5, 0.85], [-2.47, 2.5, 0.85]],
  [[-1.26, 2.62, 0], [-1.39, 2.62, 0.735], [-1.46, 2.62, 0.795], [-1.54, 2.62, 0.82], [-2.47, 2.62, 0.83]],
  [[-1.37, 2.72, 0], [-1.5, 2.715, 0.64], [-1.6, 2.71, 0.69], [-1.7, 2.705, 0.715], [-2.47, 2.705, 0.74]],
  [[-1.58, 2.785, 0], [-1.69, 2.77, 0.42], [-1.78, 2.765, 0.47], [-1.88, 2.76, 0.5], [-2.47, 2.76, 0.52]],
];
/** The cab's side wall at a height, `by` out of it. */
const cabZ = (y: number, by: number): number => 0.872 - 0.04 * Math.max(0, y - 1.95) + by;
/** The sleeper's half width. */
const SLEEPER_Z = 1.17;

/** A flat marking on a side wall whose |z| `at` gives by height. */
function onSide(k: Kit, ax: number, mat: string, s: number, pts: readonly P2[], at: (y: number) => number): void {
  fan(k.m, mat, pts.map(([x, y]): Vec3 => [ax + x, y, s * at(y)]), [0, 0, s]);
}
/** A closed line `w` wide through the points of a side wall. */
function outline(k: Kit, ax: number, mat: string, s: number, pts: readonly P2[], w: number, at: (y: number) => number): void {
  const n = pts.length;
  const c: P2 = [pts.reduce((a, p) => a + p[0], 0) / n, pts.reduce((a, p) => a + p[1], 0) / n];
  const inn = pts.map(([x, y]): P2 => {
    const l = Math.hypot(x - c[0], y - c[1]);
    return [x + ((c[0] - x) * w * 1.3) / l, y + ((c[1] - y) * w * 1.3) / l];
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    onSide(k, ax, mat, s, [pts[i]!, pts[j]!, inn[j]!, inn[i]!], at);
  }
}
/** A rectangle with cut corners, x falling from x0 to x1. */
const rounded = (x0: number, x1: number, y0: number, y1: number, r: number): P2[] =>
  [[x0 - r, y0], [x1 + r, y0], [x1, y0 + r], [x1, y1 - r], [x1 + r, y1], [x0 - r, y1], [x0, y1 - r], [x0, y0 + r]];

function cab(k: Kit, ax: number): void {
  const m = k.m;
  const V = (x: number, y: number, z: number): Vec3 => [ax + x, y, z];
  m.scope("cab", () => {
    m.scope("shell", () => {
      const rows = CAB.map((r) => whole(r.map((p): Vec3 => V(p[0], p[1], p[2]))));
      for (let j = 0; j + 1 < rows.length; j++) strip(m, "cab", rows[j]!, rows[j + 1]!, (p) => [ax - 2.1, Math.min(p[1], 2.2), p[2] * 0.3]);
      fan(m, "cab", rows[6]!, [0, 1, 0]);
      fan(m, "trim", rows[0]!, [0, -1, 0]);
    });
    k.keep("cab", ax - 2.47, ax - 1.1, 1.04, 2.76, -0.87, 0.87, 70);
    k.lastShell = k.boxes.length - 1;
    k.pane("front", [ax - 1.07, ax - 1.33], [2.03, 2.48], [-0.76, 0.76]);
    k.pane("side", [ax - 2.07, ax - 1.36], [1.98, 2.43], [-0.87, 0.87], 20);
    m.scope("windscreen", () => {
      for (const s of SIDES) {
        const [a, b, c, d] = [CAB[2]![0]!, CAB[2]![1]!, CAB[3]![1]!, CAB[3]![0]!];
        /** On the pane's plane, t out from the middle, h up, `by` proud. */
        const at = (t: number, h: number, by: number): Vec3 => {
          const e = (i: 0 | 1 | 2): number => (a[i] * (1 - t) + b[i] * t) * (1 - h) + (d[i] * (1 - t) + c[i] * t) * h;
          return V(e(0) + by, e(1) + by * 0.25, s * (e(2) + by * 0.2));
        };
        const pane = (mat: string, t0: number, t1: number, h0: number, h1: number, by: number): void =>
          m.slab(mat, [at(t0, h0, by), at(t1, h0, by), at(t1, h1, by), at(t0, h1, by)], [-0.03, -0.008, s * -0.006]);
        pane("seam", 0.004, 0.985, 0.03, 0.99, 0.006);
        pane("glass", 0.035, 0.96, 0.075, 0.96, 0.014);
        m.rod("seam", at(0.62, 0.0, 0.03), at(0.16, 0.13, 0.03), 0.009, 3, false);
      }
    });
    m.scope("visor", () => {
      // the drop visor: from the roof's brow out over the screen's head, peaked in the middle
      const lip = [V(-0.98, 2.505, 0), V(-1.14, 2.49, 0.775), V(-1.25, 2.482, 0.86)];
      const root = [V(-1.31, 2.7, 0), V(-1.43, 2.675, 0.7), V(-1.53, 2.62, 0.835)];
      const down = (p: Vec3): Vec3 => [p[0] - 0.006, p[1] - 0.014, p[2]];
      const [l, r] = [whole(lip), whole(root)];
      strip(m, "chrome", l, r, (p) => [p[0] - 0.3, 0, p[2]]);
      strip(m, "steel", l.map(down), r.map(down), (p) => [p[0] + 0.3, 5, p[2]]);
      strip(m, "chrome", l, l.map(down), (p) => [p[0] - 1, p[1], p[2]]);
      for (const i of [0, l.length - 1]) fan(m, "chrome", [l[i]!, r[i]!, down(r[i]!), down(l[i]!)], [0, 0, i === 0 ? -1 : 1]);
    });
    for (const s of SIDES) m.scope(s > 0 ? "right door" : "left door", () => {
      const at = (by: number) => (y: number): number => cabZ(y, by);
      // the door in its bright seal, square above, round below behind
      outline(k, ax, "steel", s, [[-1.235, 1.18], [-1.98, 1.18], [-2.06, 1.21], [-2.095, 1.29], [-2.095, 2.5], [-1.5, 2.5], [-1.3, 1.93], [-1.235, 1.9]], 0.012, at(0.003));
      // the window: its sill reaching forward to the low front corner, the vent pane ahead of its bright post
      const pane = (mat: string, pts: readonly P2[], by: number): void => m.slab(mat, pts.map(([x, y]): Vec3 => V(x, y, s * cabZ(y, by))), [0, 0, -s * 0.03]);
      pane("seam", [[-1.335, 1.957], [-2.055, 1.957], [-2.07, 1.975], [-2.07, 2.445], [-2.05, 2.465], [-1.52, 2.465], [-1.495, 2.45], [-1.33, 1.98]], 0.008);
      pane("glass", [[-1.365, 1.985], [-1.56, 1.985], [-1.56, 2.44], [-1.525, 2.44]], 0.014);
      pane("glass", [[-1.588, 1.985], [-2.045, 1.985], [-2.045, 2.44], [-1.588, 2.44]], 0.014);
      pane("chrome", [[-1.562, 1.97], [-1.586, 1.97], [-1.586, 2.455], [-1.562, 2.455]], 0.022);
      // the handle in its cup
      pane("seam", [[-1.93, 1.31], [-2.005, 1.31], [-2.005, 1.43], [-1.93, 1.43]], 0.006);
      pane("chrome", [[-1.95, 1.33], [-1.985, 1.33], [-1.985, 1.415], [-1.95, 1.415]], 0.02);
    });
    m.scope("roof lights", () => {
      // five clearance lamps over the visor, a spot lamp at each end of it, the two horns
      for (const z of [-0.62, -0.2, 0, 0.2, 0.62]) {
        const [x, y] = Math.abs(z) < 0.3 ? [-1.52, 2.765] : [-1.58, 2.715];
        m.slab("marker", [V(x + 0.05, y - 0.02, z - 0.05), V(x + 0.05, y - 0.02, z + 0.05), V(x + 0.03, y + 0.045, z + 0.042), V(x + 0.03, y + 0.045, z - 0.042)], [-0.1, 0, 0]);
      }
      for (const s of SIDES) {
        const round = (r: number): Ring => ngon(8, r, 0, s * 0.95, 2.6);
        m.sweep("chrome", "x", round(0.03), ax - 1.5, round(0.075), ax - 1.4);
        fan(m, "plate", ngon(8, 0.06, 0, s * 0.95, 2.6).map(([z, y]): Vec3 => [ax - 1.396, y, z]), [1, 0, 0]);
        across(k, ax, "chrome", s, -1.485, -1.46, 2.555, 2.58, 0.8, 0.95);
        const bell = (r: number): Ring => ngon(8, r, 0, s * 0.4, 2.89);
        m.sweep("chrome", "x", bell(0.03), ax - 2.05, bell(0.034), ax - 1.68, true);
        m.sweep("chrome", "x", bell(0.034), ax - 1.68, bell(0.082), ax - 1.55, true);
        across(k, ax, "chrome", s, -1.76, -1.72, 2.72, 2.87, 0.385, 0.415);
      }
    });
  });
}

/** The mirrors on their tube frames: a tall one, a round one under it, the stays to the door's front edge. */
function mirror(k: Kit, ax: number, s: number): void {
  const V = (x: number, y: number, z: number): Vec3 => [ax + x, y, s * z];
  const rod = (a: Vec3, b: Vec3): void => k.m.rod("chrome", a, b, 0.012, 4, false);
  const [xm, zi, zo] = [-1.7, 1.25, 1.405];
  across(k, ax, "chrome", s, xm - 0.035, xm + 0.03, 2.03, 2.42, zi, zo);
  fan(k.m, "glass", [V(xm - 0.039, 2.045, zi + 0.012), V(xm - 0.039, 2.045, zo - 0.012), V(xm - 0.039, 2.405, zo - 0.012), V(xm - 0.039, 2.405, zi + 0.012)], [-1, 0, 0]);
  rod(V(xm, 2.45, 0.85), V(xm, 2.45, 1.423));
  rod(V(xm, 2.455, 1.423), V(xm, 2.0, 1.423));
  rod(V(xm, 2.005, 1.423), V(xm, 2.005, 1.2));
  rod(V(xm, 2.46, 1.222), V(xm, 2.0, 1.222));
  rod(V(xm, 2.455, 1.22), V(-1.45, 2.47, 0.845));
  rod(V(xm, 2.01, 1.22), V(-1.32, 1.935, 0.865));
  rod(V(xm, 2.03, 1.22), V(-1.43, 2.42, 0.85));
  const disc = (r: number): Ring => ngon(8, r, 0, s * 1.32, 1.9);
  k.m.sweep("chrome", "x", disc(0.088), ax + xm - 0.03, disc(0.055), ax + xm + 0.02);
}

/** The polished air cleaner on the cowl, its perforated head, its bands; the column of amber lamps between it and the hood. */
function airCleaner(k: Kit, ax: number, s: number): void {
  const m = k.m;
  const can = (r: number): Ring => ngon(12, r, 0, ax - 1.125, s * 0.99);
  m.cap("steel", can(0.165), 1.085, false);
  m.loft("chrome", can(0.165), 1.085, can(0.182), 1.105, false);
  m.prism("chrome", can(0.182), 1.105, 1.69, false);
  m.prism("steel", can(0.18), 1.69, 1.83, false);
  m.prism("chrome", can(0.185), 1.83, 1.87, false);
  m.loft("chrome", can(0.185), 1.87, can(0.16), 1.895);
  for (const y of [1.25, 1.42]) m.prism("steel", can(0.187), y - 0.009, y + 0.009, false);
  across(k, ax, "steel", s, -1.17, -1.08, 1.6, 1.64, 0.78, 0.86);
  k.keep("chrome", ax - 1.3, ax - 0.95, 1.085, 1.89, ...ord(s * 0.81, s * 1.17), 10);
  m.scope("lamp column", () => {
    across(k, ax, "chrome", s, -0.94, -0.92, 1.2, 1.82, 0.79, 0.885);
    for (let i = 0; i < 7; i++) fan(m, "marker", ngon(6, 0.031, Math.PI / 6, s * 0.842, 1.25 + i * 0.087).map(([z, y]): Vec3 => [ax - 0.915, y, z]), [1, 0, 0]);
  });
}

// --- the sleeper ------------------------------------------------------------------------------

/** Half a section of the sleeper or of the roof ahead of it at x: up the side from `foot`, round the shoulder to the crown. */
function rib(ax: number, x: number, hw: number, foot: number, side: number, crown: number): Vec3[] {
  const h = crown - side;
  const pts: P2[] = [[0, crown], [hw * 0.45, crown - h * 0.06], [hw - h * 0.42, crown - h * 0.28], [hw - h * 0.16, crown - h * 0.54], [hw - h * 0.03, crown - h * 0.8], [hw, side], [hw, foot]];
  return whole(pts.map(([z, y]): Vec3 => [ax + x, y, z]));
}

function sleeper(k: Kit, ax: number): void {
  const m = k.m;
  const back = P379.back;
  const V = (x: number, y: number, z: number): Vec3 => [ax + x, y, z];
  m.scope("sleeper", () => {
    // x, half width, the side's top, the crown
    const box: Array<[number, number, number, number]> = [[-2.46, 1.06, 2.66, 2.98], [-2.52, 1.13, 2.72, 3.08], [-2.64, SLEEPER_Z, 2.78, 3.17], [-2.86, SLEEPER_Z, 2.83, 3.24], [-3.15, SLEEPER_Z, 2.86, 3.28], [-3.84, SLEEPER_Z, 2.86, 3.28], [-3.97, 1.155, 2.82, 3.24], [back, 1.12, 2.74, 3.15]];
    const rows = box.map(([x, hw, side, crown]) => rib(ax, x, hw, 1.06, side, crown));
    const mid = (p: Vec3): Vec3 => [ax - 3.2 + (p[0] - ax + 3.2) * 0.5, Math.min(p[1], 2.5), p[2] * 0.4];
    for (let j = 0; j + 1 < rows.length; j++) strip(m, "cab", rows[j]!, rows[j + 1]!, mid);
    fan(m, "cab", rows[0]!, [1, 0, 0]);
    fan(m, "cab", rows[rows.length - 1]!, [-1, 0, 0]);
    for (let j = 0; j + 1 < rows.length; j++) {
      const [a, b] = [rows[j]!, rows[j + 1]!];
      const e = a.length - 1;
      m.facets("trim", [a[0]!, a[e]!, b[e]!, a[0]!, b[e]!, b[0]!], [0, -1, 0]);
    }
    // the roof rising over the cab from its brow into the sleeper's
    const top: Array<[number, number, number, number]> = [[-1.68, 0.44, 2.73, 2.79], [-1.85, 0.56, 2.76, 2.88], [-2.15, 0.7, 2.8, 3.0], [-2.46, 0.82, 2.84, 3.11], [-2.75, 0.92, 2.88, 3.2], [-3.0, 0.94, 2.9, 3.24]];
    const over = top.map(([x, hw, side, crown]) => rib(ax, x, hw, 2.68, side, crown));
    for (let j = 0; j + 1 < over.length; j++) strip(m, "cab", over[j]!, over[j + 1]!, (p) => [p[0] - 0.1, 2.5, p[2] * 0.5]);
    fan(m, "cab", over[0]!, [1, 0, 0]);
    for (const s of SIDES) m.scope(s > 0 ? "right side" : "left side", () => {
      const at = (by: number) => (): number => SLEEPER_Z + by;
      // the panel joints: across at the roof's foot, upright before the back corner
      onSide(k, ax, "cab2", s, [[-2.66, 2.455], [-3.85, 2.455], [-3.85, 2.465], [-2.66, 2.465]], at(0.003));
      onSide(k, ax, "cab2", s, [[-3.8, 1.08], [-3.79, 1.08], [-3.79, 2.45], [-3.8, 2.45]], at(0.003));
      // the window in its bright frame with the slider's post, the baggage door under it
      onSide(k, ax, "chrome", s, rounded(-3.07, -3.73, 1.98, 2.42, 0.06), at(0.006));
      onSide(k, ax, "glass", s, rounded(-3.095, -3.705, 2.005, 2.395, 0.05), at(0.011));
      onSide(k, ax, "steel", s, [[-3.39, 2.01], [-3.41, 2.01], [-3.41, 2.39], [-3.39, 2.39]], at(0.016));
      outline(k, ax, "chrome", s, rounded(-3.26, -3.73, 1.18, 1.67, 0.06), 0.014, at(0.004));
      onSide(k, ax, "chrome", s, rounded(-3.58, -3.66, 1.29, 1.41, 0.015), at(0.006));
      onSide(k, ax, "seam", s, rounded(-3.6, -3.64, 1.32, 1.39, 0.01), at(0.011));
    });
    // the hand rail and the lines to the trailer on the back wall
    for (const z of [-0.14, 0, 0.14]) {
      const mat = z < 0 ? "reflector" : z > 0 ? "art2" : "seam";
      m.rod(mat, V(back, 1.6, z), V(back - 0.12, 1.2, z * 1.2), 0.016, 4, false);
      m.rod(mat, V(back - 0.12, 1.2, z * 1.2), V(back - 0.45, 1.1, z), 0.016, 4, false);
    }
    k.endPanel("steel", -1, ax + back, -0.22, 0.22, 1.5, 1.72, 0.012, 0.02);
  });
  k.keep("cab", ax + back, ax - 2.46, 1.06, 2.96, -SLEEPER_Z, SLEEPER_Z, 72);
  k.keep("cab", ax + back + 0.08, ax - 2.6, 2.95, 3.27, -0.95, 0.95, 40);
  k.keep("cab", ax - 2.5, ax - 1.95, 2.74, 3.0, -0.68, 0.68, 12);
}

/** The stack in its polished heat shield beside the cab's back, the grab rail on it, the elbow below. */
function stack(k: Kit, ax: number, s: number): void {
  const m = k.m;
  const V = (x: number, y: number, z: number): Vec3 => [ax + x, y, s * z];
  const shield: Ring = [[ax - 2.472, s * 0.86], [ax - 2.472, s * 1.19], [ax - 2.27, s * 1.19], [ax - 2.17, s * 1.145], [ax - 2.105, s * 1.05], [ax - 2.095, s * 0.86]];
  if (s < 0) shield.reverse();
  m.prism("chrome", shield, 1.0, 2.485);
  m.cap("steel", shield, 1.0, false);
  const [x, r] = [ax - 2.33, 0.076];
  const pipe = ngon(10, r, 0, x, s * 1.05);
  m.prism("chrome", pipe, 2.4, 3.93, false);
  // its mouth cut on the slant, the front edge the higher
  const mouth = pipe.map(([a, b]): Vec3 => [a, 4.03 + ((a - x) * 0.07) / r, b]);
  const foot = pipe.map(([a, b]): Vec3 => [a, 3.93, b]);
  strip(m, "chrome", foot.concat([foot[0]!]), mouth.concat([mouth[0]!]), (p) => [x, p[1], s * 1.05]);
  fan(m, "seam", mouth, [-0.6, 1, 0]);
  m.rod("steel", V(-2.36, 1.25, 1.235), V(-2.36, 2.2, 1.235), 0.016, 4);
  for (const y of [1.27, 2.18]) across(k, ax, "steel", s, -2.375, -2.345, y - 0.015, y + 0.015, 1.185, 1.235);
  m.rod("steel", V(-2.3, 1.01, 1.02), V(-2.26, 0.86, 0.98), 0.072, 8);
  m.rod("steel", V(-2.265, 0.88, 0.99), V(-2.16, 0.76, 0.6), 0.072, 8);
  k.keep("chrome", ax - 2.47, ax - 2.1, 1.0, 2.48, ...ord(s * 0.9, s * 1.19), 18);
  k.keep("chrome", ax - 2.4, ax - 2.26, 2.48, 4.09, ...ord(s * 0.98, s * 1.12), 30);
}

/** What hangs under the cab's sides: the sill with its amber lamps, the air tank, the step box, the fuel tank. */
function skirts(k: Kit, ax: number, s: number): void {
  const m = k.m;
  across(k, ax, "chrome", s, -2.08, -0.9, 0.965, 1.05, 0.7, 0.885);
  across(k, ax, "chrome", s, P379.back + 0.04, -2.475, 0.975, 1.07, 0.9, 1.178);
  const lamp = (x: number, y: number, z: number): void => fan(m, "marker", oval(0, y, 0.055, 0.022, 6).map(([a, b]): Vec3 => [ax + x + a, b, s * (z + 0.006)]), [0, 0, s]);
  for (const x of [-1.22, -1.6, -1.97]) lamp(x, 1.008, 0.885);
  for (let i = 0; i < 5; i++) lamp(-2.66 - i * 0.3, 1.022, 1.178);
  // the polished panel behind the front wheel, three lamps down it
  k.slab("chrome", [[ax - 0.76, 1.045, s * 0.9], [ax - 1.06, 1.045, s * 0.9], [ax - 1.0, 0.68, s * 0.9], [ax - 0.78, 0.68, s * 0.9]], [0, 0, -s * 0.05]);
  for (const y of [0.98, 0.86, 0.74]) lamp(-0.89, y, 0.9);
  // the small air tank over the step
  k.cylX("chrome", ax - 1.98, ax - 1.12, 0.875, s * 0.9, 0.085, 10);
  // the step box: its lid, its polished face, the tread along its foot
  k.blk("alloy", ax - 2.12, ax - 1.36, 0.42, 0.77, ...ord(s * 0.62, s * 1.05));
  k.blk("chrome", ax - 2.135, ax - 1.345, 0.77, 0.8, ...ord(s * 0.62, s * 1.07));
  k.blk("chrome", ax - 2.16, ax - 1.33, 0.365, 0.405, ...ord(s * 0.8, s * 1.19));
  fan(m, "trim", [[ax - 2.12, 0.809, s * 0.86], [ax - 1.36, 0.809, s * 0.86], [ax - 1.36, 0.809, s * 1.03], [ax - 2.12, 0.809, s * 1.03]], [0, 1, 0]);
  fan(m, "trim", [[ax - 2.13, 0.411, s * 1.075], [ax - 1.36, 0.411, s * 1.075], [ax - 1.36, 0.411, s * 1.17], [ax - 2.13, 0.411, s * 1.17]], [0, 1, 0]);
  k.keep("alloy", ax - 2.12, ax - 1.36, 0.4, 0.8, ...ord(s * 0.62, s * 1.1), 14);
  // the fuel tank under the sleeper, its two dark straps
  const [y, z, r] = [0.655, 0.83, 0.32];
  const ring = (q: number): Ring => ngon(16, q, Math.PI / 16, s * z, y);
  const [a, b] = [ax - 4.12, ax - 2.52];
  m.sweep("chrome", "x", ring(r - 0.04), a, ring(r), a + 0.03);
  m.sweep("chrome", "x", ring(r), a + 0.03, ring(r), b - 0.03, false);
  m.sweep("chrome", "x", ring(r), b - 0.03, ring(r - 0.04), b);
  for (const u of [-2.9, -3.74]) m.sweep("trim", "x", ring(r + 0.007), ax + u - 0.03, ring(r + 0.007), ax + u + 0.03);
  k.keep("chrome", a, b, y - r, y + r, ...ord(s * (z - r), s * (z + r)), 13);
}

/** The whole cab, hood and sleeper of the 379 (CabSpec.cabDrawer): what the kit's chassis needs of it. */
export function peterbilt379Cab(k: Kit, c: CabSpec, p: CabPlace): CabResult {
  void c;
  const ax = p.wheelX;
  hood(k, ax);
  grille(k, ax);
  bumper(k, ax);
  for (const s of SIDES) fender(k, ax, s);
  k.m.scope("headlights", () => { for (const s of SIDES) headlight(k, ax, s); });
  cab(k, ax);
  sleeper(k, ax);
  k.m.scope("mirrors", () => { for (const s of SIDES) mirror(k, ax, s); });
  k.m.scope("air cleaners", () => { for (const s of SIDES) airCleaner(k, ax, s); });
  k.m.scope("exhaust stacks", () => { for (const s of SIDES) stack(k, ax, s); });
  k.m.scope("skirts", () => { for (const s of SIDES) skirts(k, ax, s); });
  return { back: ax + P379.back, top: 3.28, hw: 1.2, front: ax + 0.785, steps: ax - 4.12, roof: ax - 1.6 };
}
