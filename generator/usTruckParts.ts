// Fittings the American conventional tractors share (docs/models/world-trucks.md):
// exhaust stacks in perforated heat shields with curved tips, canister air cleaners,
// sealed-beam twin head lamps in a bezel, polished ten-hole wheels, West Coast mirrors,
// cab light bars and strapped round tanks. Measured on the Western Star 4900EX's two
// photographs (westernStar4900.ts, the first design drawn with them); every size is an
// argument, so that another tractor can use them with its own.
//
// Metres, +X forward, +Y up, +Z right; `s` is the side (-1 left, +1 right).

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { axleY, ord, TYRE_SIDES, type Kit, type WheelPlace } from "./truckKit.ts";

/** A round tube of radius `r` along a bent path, one ring at each point square to the path; the last end in `endMat`. */
export function tubePath(k: Kit, mat: string, pts: readonly Vec3[], r: number, n: number, endMat = mat): void {
  const last = pts.length - 1;
  const rings = pts.map((p, i): Vec3[] => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(last, i + 1)]!;
    const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const u = unit(cross(d, Math.abs(d[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]));
    const v = cross(d, u);
    return Array.from({ length: n }, (_, j): Vec3 => {
      const [c, e] = [r * Math.cos((2 * Math.PI * j) / n), r * Math.sin((2 * Math.PI * j) / n)];
      return [p[0] + c * u[0] + e * v[0], p[1] + c * u[1] + e * v[1], p[2] + c * u[2] + e * v[2]];
    });
  });
  for (let i = 0; i < last; i++) for (let j = 0; j < n; j++) {
    const q = (j + 1) % n;
    k.m.quad(mat, rings[i]![j]!, rings[i]![q]!, rings[i + 1]![q]!, rings[i + 1]![j]!);
  }
  for (let j = 1; j + 1 < n; j++) {
    k.m.tri(mat, rings[0]![0]!, rings[0]![j + 1]!, rings[0]![j]!);
    k.m.tri(endMat, rings[last]![0]!, rings[last]![j]!, rings[last]![j + 1]!);
  }
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function unit(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** A plan ring wound as `prism`, `loft` and `cap` want it (counter-clockwise from above), whichever way it is given. */
export function wound(ring: ReadonlyArray<[number, number]>): Array<[number, number]> {
  let a = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  });
  const out = [...ring];
  if (a > 0) out.reverse();
  return out;
}

/** An upright surface of revolution about (x, z): rows of [y, radius], bottom to top, closed where a row's radius is 0. */
export function turned(k: Kit, mat: string, x: number, z: number, rows: ReadonlyArray<readonly [number, number]>, n: number): void {
  for (let i = 1; i < rows.length; i++) {
    const [y0, r0] = [rows[i - 1]![0], rows[i - 1]![1]];
    const [y1, r1] = [rows[i]![0], rows[i]![1]];
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const m = (a + b) / 2;
      const at = (r: number, y: number, g: number): Vec3 => [x + r * Math.cos(g), y, z + r * Math.sin(g)];
      const out: Vec3 = [(y1 - y0) * Math.cos(m), r0 - r1, (y1 - y0) * Math.sin(m)];
      if (r0 > 0) k.m.facets(mat, [at(r0, y0, a), at(r0, y0, b), at(r1, y1, b)], out);
      if (r1 > 0) k.m.facets(mat, [at(r0, y0, a), at(r1, y1, b), at(r1, y1, a)], out);
    }
  }
}

/** A stack: its pipe's and shield's axes, radii and heights, how far its tip curves back. */
export interface StackSpec { x: number; z: number; pipe: number; top: number; tipBack: number; shield: { r: number; y0: number; y1: number; z: number } }

/**
 * An exhaust stack: the polished heat shield, slotted over the sector looking
 * ahead and outward, the pipe out of its top and the curved tip opening to the rear.
 */
export function shieldedStack(k: Kit, s: number, o: StackSpec): void {
  const h = o.shield;
  const n = 16;
  const zc = s * h.z;
  k.m.scope("stack shield", () => {
    turned(k, "chrome", o.x, zc, [[h.y0, 0], [h.y0, h.r * 0.93], [h.y0 + 0.03, h.r], [h.y1, h.r], [h.y1, 0]], n);
    // the slots, row by row, staggered, on the four facets from straight ahead round to outboard
    const flat = h.r * Math.cos(Math.PI / n) + 0.004;
    const half = h.r * Math.sin(Math.PI / n);
    const rows = Math.floor((h.y1 - h.y0 - 0.32) / 0.07);
    for (let f = 0; f < 4; f++) {
      const g = s * ((f * 2 * Math.PI) / n);
      const [c, e] = [Math.cos(g), Math.sin(g)];
      for (let i = 0; i < rows; i++) {
        const y = h.y0 + 0.13 + i * 0.07;
        const shift = (i % 2 ? 0.2 : -0.2) * half;
        const at = (t: number, v: number): Vec3 => [o.x + flat * c - t * e, v, zc + flat * e + t * c];
        const [t0, t1] = [shift - 0.72 * half, shift + 0.72 * half];
        k.m.facets("seam", [at(t0, y), at(t1, y), at(t1, y + 0.036), at(t0, y), at(t1, y + 0.036), at(t0, y + 0.036)], [c, 0, e]);
      }
    }
  });
  k.m.scope("stack pipe", () => {
    const z = s * o.z;
    const [b, t] = [o.tipBack, o.top - o.pipe];
    tubePath(k, "chrome", [[o.x, h.y1 - 0.05, z], [o.x, t - 1.35 * b, z], [o.x - 0.07 * b, t - 0.8 * b, z], [o.x - 0.3 * b, t - 0.32 * b, z], [o.x - 0.62 * b, t - 0.06 * b, z], [o.x - b, t, z]], o.pipe, 8, "seam");
  });
}

/** An air cleaner: its axis, radius, foot, the clamp between canister and intake screen, its top. */
export interface CleanerSpec { x: number; z: number; r: number; y0: number; clamp: number; y1: number }

/** A round polished canister: the clamp band, the darker intake screen with its slots, the domed cap; `lamps` amber lamps stand on a bracket ahead of it. */
export function airCleaner(k: Kit, s: number, o: CleanerSpec, lamps: number): void {
  const z = s * o.z;
  const r = o.r;
  const n = 12;
  k.m.scope("air cleaner", () => {
    turned(k, "chrome", o.x, z, [[o.y0 - 0.02, 0], [o.y0 - 0.02, r * 0.86], [o.y0 + 0.02, r], [o.clamp - 0.012, r], [o.clamp, r * 1.05], [o.clamp + 0.035, r * 1.05], [o.clamp + 0.035, r * 0.97]], n);
    turned(k, "steel", o.x, z, [[o.clamp + 0.035, r * 0.97], [o.y1 - 0.045, r * 0.97]], n);
    turned(k, "chrome", o.x, z, [[o.y1 - 0.045, r * 0.97], [o.y1 - 0.045, r * 1.02], [o.y1 - 0.015, r * 1.02], [o.y1 + 0.02, r * 0.72], [o.y1 + 0.03, 0]], n);
    // the screen's upright slots
    for (let i = 0; i < n; i++) {
      const g = (i * 2 * Math.PI) / n;
      const f = r * 0.97 * Math.cos(Math.PI / n) + 0.004;
      const w = r * 0.97 * Math.sin(Math.PI / n) * 0.55;
      const at = (t: number, y: number): Vec3 => [o.x + f * Math.cos(g) - t * Math.sin(g), y, z + f * Math.sin(g) + t * Math.cos(g)];
      const [a, b] = [o.clamp + 0.055, o.y1 - 0.062];
      k.m.facets("hub", [at(-w, a), at(w, a), at(w, b), at(-w, a), at(w, b), at(-w, b)], [Math.cos(g), 0, Math.sin(g)]);
    }
  });
  if (lamps < 1) return;
  k.m.scope("air cleaner lamps", () => {
    const xf = o.x + r + 0.02;
    const zl = z - s * 0.055;
    const [a, b] = [o.y0 + 0.07, o.clamp - 0.02];
    k.blk("chrome", xf - 0.05, xf, a, b, zl - 0.055, zl + 0.055);
    for (let i = 0; i < lamps; i++) roundLamp(k, "marker", [xf, a + ((b - a) * (i + 0.5)) / lamps, zl], [1, 0, 0], 0.034, 0.022);
  });
}

/** A small round lamp standing `h` off the point `c` along the axis `d` (x or z). */
export function roundLamp(k: Kit, mat: string, c: Vec3, d: Vec3, r: number, h: number): void {
  const n = 6;
  const at = (g: number, e: number, q: number): Vec3 => d[0] !== 0
    ? [c[0] + d[0] * e, c[1] + q * Math.sin(g), c[2] + q * Math.cos(g)]
    : [c[0] + q * Math.cos(g), c[1] + q * Math.sin(g), c[2] + d[2] * e];
  // a low dome: a six-sided cone from just inside the plate it stands on
  for (let i = 0; i < n; i++) {
    const [a, b] = [((i - 0.5) * 2 * Math.PI) / n, ((i + 0.5) * 2 * Math.PI) / n];
    k.m.facets(mat, [at(a, 0.004, r), at(b, 0.004, r), at(0, h, 0)], d);
  }
}

/**
 * Two wide rectangular sealed beams side by side in one chrome bezel on a face
 * looking ahead at x, |z| from za (inboard) to zb; the bezel's outer end turns
 * back `wrap` metres round the corner.
 */
export function twinRectLamps(k: Kit, s: number, x: number, za: number, zb: number, y0: number, y1: number, wrap: number): void {
  k.m.scope("head lamps", () => {
    const f = x + 0.035;
    const plan: Array<[number, number]> = [[x - 0.03, s * za], [f, s * za], [f, s * (zb - 0.045)], [f - wrap, s * zb], [x - 0.03, s * zb]];
    k.m.prism("chrome", wound(plan), y0, y1);
    k.m.cap("chrome", wound(plan), y0, false);
    // a dark surround and the two lamps, each wider than tall
    const [a, b] = [za + 0.018, zb - 0.055];
    k.endPanel("seam", 1, f, ...ord(s * a, s * b), y0 + 0.02, y1 - 0.02, 0.004, 0.012);
    const mid = (a + b) / 2;
    k.endPanel("lampHead", 1, f, ...ord(s * (a + 0.01), s * (mid - 0.012)), y0 + 0.03, y1 - 0.03, 0.014, 0.016);
    k.endPanel("lampHead", 1, f, ...ord(s * (mid + 0.012), s * (b - 0.01)), y0 + 0.03, y1 - 0.03, 0.014, 0.016);
  });
}

/** A chrome bar of `n` round amber lamps along a side at z, x0 to x1. */
export function sideLightBar(k: Kit, s: number, z: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  k.sidePanel("chrome", s, z, x0, x1, y0, y1, 0.012, 0.03);
  for (let i = 0; i < n; i++) roundLamp(k, "marker", [x0 + ((x1 - x0) * (i + 0.5)) / n, (y0 + y1) / 2, s * (z + 0.012)], [0, 0, s], 0.03, 0.02);
}

/**
 * A West Coast mirror: the tall head (centre x, y; |z| from z0 to z1), its glass
 * to the rear, the round convex mirror under it, and the tube bracket from the
 * door's wall at |z| = wall (its feet `ahead` metres ahead of the head).
 */
export function westCoastMirror(k: Kit, s: number, x: number, y: number, h: number, z0: number, z1: number, wall: number, ahead: number): void {
  k.m.scope("mirror", () => {
    const zz = ord(s * z0, s * z1);
    const plan: Array<[number, number]> = [[x - 0.05, zz[0]], [x + 0.025, zz[0]], [x + 0.06, zz[0] + 0.04], [x + 0.06, zz[1] - 0.04], [x + 0.025, zz[1]], [x - 0.05, zz[1]]];
    const ring = wound(plan);
    k.m.prism("chrome", ring, y - h / 2, y + h / 2);
    k.m.cap("chrome", ring, y - h / 2, false);
    k.endPanel("glass", -1, x - 0.05, zz[0] + 0.012, zz[1] - 0.012, y - h / 2 + 0.015, y + h / 2 - 0.015, 0.006, 0.012);
    const zm = s * (z0 - 0.025);
    const yc = y - h / 2 - 0.1;
    k.cylX("chrome", x - 0.05, x + 0.01, yc, s * (z0 + 0.065), 0.095, 9);
    k.endPanel("glass", -1, x - 0.05, ...ord(s * (z0 + 0.005), s * (z0 + 0.125)), yc - 0.06, yc + 0.06, 0.006, 0.012);
    // the pole beside the head, the arms to the door, the brace
    const px = x + 0.085;
    const [lo, hi] = [y - h / 2 - 0.02, y + h / 2 + 0.03];
    k.rod("chrome", [px, lo, zm], [px, hi, zm], 0.012, 4);
    k.rod("chrome", [px, hi, zm], [px, hi, s * (z0 + 0.1)], 0.012, 4);
    k.rod("chrome", [px, hi, zm], [x + ahead * 0.5, hi - 0.1, s * (wall - 0.01)], 0.012, 4);
    k.rod("chrome", [px, lo, s * (z0 + 0.1)], [px, lo, zm], 0.012, 4);
    k.rod("chrome", [px, lo, zm], [x + ahead, lo - 0.2, s * (wall - 0.01)], 0.014, 4);
    k.rod("chrome", [px, lo, zm], [x + ahead * 0.5, hi - 0.1, s * (wall - 0.01)], 0.01, 4);
  });
}

/** A polished round tank along the frame, its ends domed, held by black straps at the given x. */
export function strappedTank(k: Kit, s: number, x0: number, x1: number, y: number, z: number, r: number, straps: readonly number[]): void {
  k.m.scope("tank", () => {
    const n = 14;
    const ring = (q: number): Array<[number, number]> => ngon(n, q, Math.PI / n, s * z, y);
    k.m.sweep("chrome", "x", ring(r), x0 + 0.03, ring(r), x1 - 0.03, false);
    k.m.sweep("chrome", "x", ring(r - 0.045), x0, ring(r), x0 + 0.03, false);
    k.m.sweep("chrome", "x", ring(r), x1 - 0.03, ring(r - 0.045), x1, false);
    const cap = (x: number, e: number): void => {
      const c = ring(r - 0.045).map((q): Vec3 => [x, q[1], q[0]]);
      const t: Vec3[] = [];
      for (let i = 1; i + 1 < n; i++) t.push(c[0]!, c[i]!, c[i + 1]!);
      k.m.facets("chrome", t, [e, 0, 0]);
    };
    cap(x0, -1);
    cap(x1, 1);
    // a strap is a thin band; its edges are too low to show
    for (const x of straps) k.m.sweep("seam", "x", ring(r + 0.006), x - 0.024, ring(r + 0.006), x + 0.024, false);
  });
}

/** Surfaces of revolution about a wheel's axle: rows of depth out from the inner face, radius and the material filling up to the row. */
function lathe(k: Kit, x: number, y: number, zi: number, face: number, rows: ReadonlyArray<{ d: number; r: number; mat: string }>, n: number): void {
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1]!;
    const q = rows[i]!;
    for (let j = 0; j < n; j++) {
      const [a, b] = [((j - 0.5) * 2 * Math.PI) / n, ((j + 0.5) * 2 * Math.PI) / n];
      const at = (d: number, r: number, g: number): Vec3 => [x + r * Math.cos(g), y + r * Math.sin(g), zi + face * d];
      const m = (a + b) / 2;
      const out: Vec3 = [(q.d - p.d) * Math.cos(m), (q.d - p.d) * Math.sin(m), face * (p.r - q.r)];
      if (p.r > 0) k.m.facets(q.mat, [at(p.d, p.r, a), at(p.d, p.r, b), at(q.d, q.r, b)], out);
      if (q.r > 0) k.m.facets(q.mat, [at(p.d, p.r, a), at(q.d, q.r, b), at(q.d, q.r, a)], out);
    }
  }
}

/** The rolling node of a wheel. */
export const usSpinName = (steer: boolean, nth: number, side: number): string => (steer ? `wheel-front-${side < 0 ? "left" : "right"}-spin` : `wheel-rear-${nth}-${side < 0 ? "left" : "right"}`);

/**
 * A wheel (TruckSpec.ownWheel): the tyre with its shoulders and, rolling in it, a
 * polished aluminium disc with ten round hand holes - the steered one's bulging out
 * to ten capped nuts and a hub cap, a drive wheel's deep in its rim.
 */
export function tenHoleWheel(k: Kit, x: number, r: number, z0: number, z1: number, at: WheelPlace): void {
  const ay = axleY(r);
  const W = z1 - z0;
  const f = at.side;
  const zi = f > 0 ? z0 : z1;
  const row = (d: number, rr: number, mat: string): { d: number; r: number; mat: string } => ({ d, r: rr * r, mat });
  if (!at.outer) {
    lathe(k, x, ay, zi, f, [row(0, 0, "rubber"), row(0, 1, "rubber"), row(W + 0.05, 1, "rubber")], TYRE_SIDES);
    return;
  }
  const wall = at.steer ? [row(0, 0, "rubber")] : [];
  lathe(k, x, ay, zi, f, [...wall, row(0, 1, "rubber"), row(W - 0.045, 1, "rubber"), row(W, 0.9, "rubber"), row(W - 0.008, 0.55, "rubber")], TYRE_SIDES);
  k.m.spin(usSpinName(at.steer, at.nth, at.side), [x, ay, (z0 + z1) / 2], () => {
    // the disc's depth at its holes and at its nuts
    const face = at.steer ? W - 0.012 : W - 0.15;
    const n = 16;
    lathe(k, x, ay, zi, f, at.steer
      ? [row(W - 0.02, 0.57, "chrome"), row(W + 0.012, 0.56, "chrome"), row(W - 0.028, 0.52, "steel"), row(face, 0.37, "chrome"), row(W + 0.02, 0.34, "chrome"), row(W + 0.02, 0.19, "chrome")]
      : [row(W - 0.004, 0.57, "chrome"), row(W - 0.13, 0.48, "steel"), row(face, 0.46, "chrome"), row(face, 0.2, "chrome")], n);
    const hub = at.steer ? W + 0.02 : face;
    lathe(k, x, ay, zi, f, [row(hub - 0.004, 0.2, "chrome"), row(hub + (at.steer ? 0.05 : 0.1), 0.175, "chrome"), row(hub + (at.steer ? 0.07 : 0.115), 0.1, "chrome"), row(hub + (at.steer ? 0.076 : 0.12), 0, "chrome")], at.steer ? 10 : 8);
    const nut = at.steer ? W + 0.02 : face;
    // the disc's depth at the holes' centres, on its cone
    const [hr, hd] = at.steer ? [0.445, (W - 0.028 + face) / 2] : [0.385, face];
    const slope = at.steer ? (face - (W - 0.028)) / (0.15 * r) : 0;
    for (let i = 0; i < 10; i++) {
      const g = (i * Math.PI) / 5;
      const [c, e] = [Math.cos(g), Math.sin(g)];
      // a hand hole: a dark hexagon laid on the disc
      const q = 0.055 * r;
      const p = Array.from({ length: 6 }, (_, j): Vec3 => {
        const [u, v] = [q * Math.cos((j * Math.PI) / 3), q * Math.sin((j * Math.PI) / 3)];
        return [x + (hr * r + u) * c - v * e, ay + (hr * r + u) * e + v * c, zi + f * (hd - slope * u + 0.006)];
      });
      for (let j = 1; j < 5; j++) k.m.facets("seam", [p[0]!, p[j]!, p[j + 1]!], [0, 0, f]);
      // a nut under its pointed cap
      const h = g + Math.PI / 10;
      const [cx, cy] = [x + 0.275 * r * Math.cos(h), ay + 0.275 * r * Math.sin(h)];
      const foot = [0, 1, 2].map((j): Vec3 => [cx + 0.026 * Math.cos(h + (j * 2 * Math.PI) / 3), cy + 0.036 * Math.sin(h + (j * 2 * Math.PI) / 3), zi + f * (nut - 0.003)]);
      for (let j = 0; j < 3; j++) k.m.facets("steel", [foot[j]!, foot[(j + 1) % 3]!, [cx, cy, zi + f * (nut + 0.045)]], [Math.cos(h + ((2 * j + 1) * Math.PI) / 3), Math.sin(h + ((2 * j + 1) * Math.PI) / 3), f * 0.5]);
    }
  });
}
