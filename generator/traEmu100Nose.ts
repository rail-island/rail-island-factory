// The TRA EMU100's body section, the paint laid on it and the flat cab front with its gangway: the corner
// drained by a pipe, the roof's rounded edge, the vee stripes, the headlamp hood, the round marker lamps,
// the plough and hoses, measured on the photographs in assets/tra-emu100/SOURCES.md. d is metres behind the
// front (or a car's end wall), y metres above the rail, z across.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { block, side } from "./vehicleParts.ts";

export type At = (d: number) => number;

/** The section: half width W at the belly Y, the gutter S where the grey roof starts, the crown C, the hem B turned under. */
export const BODY = { W: 1.4, Y: 1.4, S: 3.0, C: 3.8, lean: 0.975, B: 0.94, A: 1.08, wa: 1.325 / 1.4, wl: 1.23 / 1.4 } as const;
/** The roof between gutter and crown, [z, y]. */
export const ROOF: readonly Pt[] = [[1.355, 3.12], [1.32, 3.25], [1.23, 3.38], [1.08, 3.49], [0.85, 3.6], [0.58, 3.695], [0.3, 3.765]];
/** The half width by height, [y, z], hem to crown. */
export const HALF: readonly Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean],
  ...ROOF.map((p): Pt => [p[1], p[0]]), [BODY.C, 0],
];
/** Where the kit's body takes over from the front. */
export const JOIN = 0.3;
/** The caramel's edge, the stone line over it. */
export const LINE: Pt = [1.81, 1.9];

/** The roof's edge at a car's ends, rounded back over ROUND metres: how far the outline draws in, t metres behind the end wall. */
const ROUND = 0.28;
export const drawnIn = (t: number, r: number = ROUND): number => (t >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - t) * (r - t))));
/** A roof point drawn in by `by`: along the roof's normal, nothing at the gutter. */
export function roofPoint(p: Pt, by: number): Pt {
  const k = Math.min(1, (p[1] - BODY.S) / 0.35), z = p[0] / 1.355;
  return [p[0] - by * k * z * 0.8, p[1] - by * k * (1 - 0.45 * z)];
}

// ---------------------------------------------------------------------------
// paint on the sides

const facing = (i: number): Pt => { const y0 = HALF[i]![0], z0 = HALF[i]![1], y1 = HALF[i + 1]![0], z1 = HALF[i + 1]![1], l = Math.hypot(y1 - y0, z1 - z0); return [(z0 - z1) / l, (y1 - y0) / l]; };
/** At fold i the offset that keeps paint on both its facets joined. */
const foldAt = (i: number): Pt => {
  const a = facing(Math.max(0, i - 1)), b = facing(Math.min(HALF.length - 2, i)), k = 1 + a[0] * b[0] + a[1] * b[1];
  return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
};
/** The part of a convex polygon between two heights. */
export function between(poly: readonly Pt[], y0: number, y1: number): Pt[] {
  let p: Pt[] = poly.map((q) => q);
  for (const up of [1, -1]) {
    const lim = up > 0 ? y0 : y1, q: Pt[] = [];
    for (let k = 0; k < p.length; k++) {
      const a = p[k]!, b = p[(k + 1) % p.length]!, f = (a[1] - lim) * up, g = (b[1] - lim) * up;
      if (f >= -1e-9) q.push(a);
      if ((f > 1e-9 && g < -1e-9) || (f < -1e-9 && g > 1e-9)) q.push([a[0] + ((b[0] - a[0]) * f) / (f - g), lim]);
    }
    p = q;
  }
  return p;
}
const area = (a: Pt, b: Pt, c: Pt): number => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
/** A convex polygon [d, y] painted on side s of the body, `proud` off it, cut where the side folds; `walls` closes its edges down to the side. */
export function paint(m: MeshBuilder, X: At, s: number, mat: string, poly: readonly Pt[], proud: number, walls = false): void {
  for (let i = 0; i + 1 < HALF.length; i++) {
    const y0 = HALF[i]![0], z0 = HALF[i]![1], y1 = HALF[i + 1]![0], z1 = HALF[i + 1]![1];
    const p = between(poly, y0, y1);
    if (p.length < 3) continue;
    const n = facing(i), n0 = foldAt(i), n1 = foldAt(i + 1);
    const at = (q: Pt, off: number = proud): Vec3 => {
      const k = (q[1] - y0) / (y1 - y0);
      return [X(q[0]), q[1] + (n0[0] + (n1[0] - n0[0]) * k) * off, s * (z0 + (z1 - z0) * k + (n0[1] + (n1[1] - n0[1]) * k) * off)];
    };
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < p.length; k++) if (area(p[0]!, p[k]!, p[k + 1]!) > 1e-7) pts.push(at(p[0]!), at(p[k]!), at(p[k + 1]!));
    if (pts.length) m.facets(mat, pts, [0, n[0], s * n[1]]);
    if (!walls) continue;
    const mid: Pt = [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
    for (let k = 0; k < p.length; k++) {
      const a = p[k]!, b = p[(k + 1) % p.length]!, level = Math.abs(a[1] - b[1]) < 1e-9;
      // not along a fold, where the paint runs on
      const fold = level && ((Math.abs(a[1] - y0) < 1e-9 && poly.some((q) => q[1] < y0 - 1e-9)) || (Math.abs(a[1] - y1) < 1e-9 && poly.some((q) => q[1] > y1 + 1e-9)));
      if (fold || Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
      const u = (a[0] + b[0]) / 2 - mid[0], v = (a[1] + b[1]) / 2 - mid[1];
      m.facets(mat, [at(a), at(b), at(b, 0), at(a), at(b, 0), at(a, 0)], level ? [0, v * n[1], -s * v * n[0]] : [X(u) - X(0), 0, 0]);
    }
  }
}
export const rect = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** A rectangle with rounded corners, `k` pieces each. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number, k = 3): Pt[] {
  const out: Pt[] = [];
  const at: ReadonlyArray<readonly [number, number, number]> = [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2], [u1 - r, v0 + r, 3]];
  for (const [cu, cv, a] of at) for (let i = 0; i <= k; i++) { const t = ((a + i / k) * Math.PI) / 2; out.push([cu + r * Math.cos(t), cv + r * Math.sin(t)]); }
  return out;
}

// ---------------------------------------------------------------------------
// the front

/** The stripes' edges at the corner of the front, bottom up, and their heights beside the gangway. */
export const VEE: readonly Pt[] = [[1.82, 1.575], [1.98, 1.735], [2.14, 1.915]];
const BANDS: readonly string[] = ["orange", "yellow", "orange", "yellow"];
/** The colour of the front field at a height on its side. */
export const frontBand = (y: number): string => (y > BODY.S ? "orange" : BANDS[VEE.filter((v) => y > v[0]).length]!);

/** The outline t behind the front, hem to crown, [z, y]: the side's corner sharp, the roof's edge round. */
function outline(t: number): Pt[] {
  const out: Pt[] = [], corner = drawnIn(t, 0.06);
  const ys = [BODY.B, BODY.A, BODY.Y, ...VEE.map((v) => v[0]), BODY.S];
  for (const y of ys) {
    let z = 0;
    for (let i = 0; i < 3; i++) { const a = HALF[i]!, b = HALF[i + 1]!; if (y >= a[0] - 1e-9 && y <= b[0] + 1e-9) z = a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); }
    out.push([z - corner, y]);
  }
  for (const p of ROOF) { const q = roofPoint(p, drawnIn(t)); out.push([q[0] - corner * Math.max(0, 1 - (p[1] - BODY.S) / 0.35), q[1]]); }
  out.push([0, BODY.C - drawnIn(t)]);
  return out;
}

/** A convex polygon [z, y] on the plane of the front, `out` ahead of it. */
function plane(m: MeshBuilder, X: At, e: number, mat: string, poly: readonly Pt[], out: number): void {
  const pts: Vec3[] = [], x = X(-out);
  for (let k = 1; k + 1 < poly.length; k++) if (area(poly[0]!, poly[k]!, poly[k + 1]!) > 1e-7) pts.push([x, poly[0]![1], poly[0]![0]], [x, poly[k]![1], poly[k]![0]], [x, poly[k + 1]![1], poly[k + 1]![0]]);
  if (pts.length) m.facets(mat, pts, [e, 0, 0]);
}
/** The part of a convex polygon over (up 1) or under (-1) the line through a and b. */
function cut(poly: readonly Pt[], a: Pt, b: Pt, up: number): Pt[] {
  const f = (p: Pt): number => (p[1] - (a[1] + ((b[1] - a[1]) * (p[0] - a[0])) / (b[0] - a[0]))) * up, out: Pt[] = [];
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k]!, q = poly[(k + 1) % poly.length]!, u = f(p), v = f(q);
    if (u >= -1e-9) out.push(p);
    if ((u > 1e-9 && v < -1e-9) || (u < -1e-9 && v > 1e-9)) out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
  }
  return out;
}
/** A ring of paint between two outlines of as many points. */
function ringOf(m: MeshBuilder, X: At, e: number, mat: string, a: readonly Pt[], b: readonly Pt[], out: number): void {
  for (let k = 0; k < a.length; k++) { const j = (k + 1) % a.length; plane(m, X, e, mat, [a[k]!, a[j]!, b[j]!, b[k]!], out); }
}
const circle = (z: number, y: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [z + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);

/** The skin: the round edge back to the body and the painted plane. */
function skin(m: MeshBuilder, X: At, e: number): void {
  const ts: readonly number[] = [0, 0.018, 0.06, 0.15, JOIN], rings = ts.map(outline);
  m.scope("edge", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) for (let j = 0; j + 1 < rings[0]!.length; j++) {
      const P = (k: number, l: number): Vec3 => [X(ts[k]!), rings[k]![l]![1], s * rings[k]![l]![0]];
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), ym = (a[1] + d[1]) / 2;
      const p = rings[1]![j]!, q = rings[1]![j + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      m.facets(ym > BODY.S - 0.001 ? "orange" : frontBand(ym), [a, b, c, a, c, d], [e * 0.15, (p[0] - q[0]) / l, (s * (q[1] - p[1])) / l]);
    }
    // the edge's underside
    for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) {
      const p = rings[i]![0]!, q = rings[i + 1]![0]!;
      m.facets("under", [[X(ts[i]!), BODY.B, 0], [X(ts[i]!), BODY.B, s * p[0]], [X(ts[i + 1]!), BODY.B, s * q[0]], [X(ts[i]!), BODY.B, 0], [X(ts[i + 1]!), BODY.B, s * q[0]], [X(ts[i + 1]!), BODY.B, 0]], [0, -1, 0]);
    }
  });
  m.scope("plane", () => {
    const half = rings[0]!, corner = half[0]![0], low: Pt = [corner + ((half[1]![0] - corner) * (1.04 - BODY.B)) / (BODY.A - BODY.B), 1.04];
    // over the head stock the plane stops higher; its corners run down beside it
    const parts: ReadonlyArray<readonly Pt[]> = [[[0, 1.04], low, ...half.filter((p) => p[1] > 1.04)], [[1.15, BODY.B], [corner, BODY.B], low, [1.19, 1.04]]];
    for (const s of [1, -1]) {
      parts.forEach((part, k) => {
        let rest: Pt[] = part.map((p) => p);
        for (let i = 0; i <= VEE.length; i++) {
          const a: Pt = [1.34, i < VEE.length ? VEE[i]![0] : BODY.S], b: Pt = [0.6, i < VEE.length ? VEE[i]![1] : BODY.S];
          const own = k > 0 ? rest : cut(rest, a, b, -1);
          plane(m, X, e, BANDS[i]!, own.map((p): Pt => [s * p[0], p[1]]), 0);
          if (k > 0) return;
          rest = cut(rest, a, b, 1);
        }
        plane(m, X, e, "orange", rest.map((p): Pt => [s * p[0], p[1]]), 0);
      });
    }
  });
}

/** The gangway's surround standing off the front, cut out below over the coupler, and the door in it. */
const SURROUND = 0.225;
const OUTER: readonly Pt[] = [[0, 1.05], [0.3, 1.05], [0.36, 0.99], [0.365, 0.88], [0.52, 0.88], [0.6, 0.99], [0.6, 2.98], [0.585, 3.12], [0.53, 3.24], [0.43, 3.31], [0.3, 3.335], [0, 3.335]];
const INNER: readonly Pt[] = [[0, 1.13], [0.3, 1.13], [0.4, 1.13], [0.42, 1.13], [0.44, 1.13], [0.44, 1.16], [0.44, 2.95], [0.435, 3.0], [0.415, 3.035], [0.38, 3.055], [0.3, 3.06], [0, 3.06]];
function gangway(m: MeshBuilder, X: At, e: number): void {
  const x0 = X(0.005), x1 = X(-SURROUND);
  m.scope("surround", () => {
    for (const s of [1, -1]) for (let k = 0; k + 1 < OUTER.length; k++) {
      const a = OUTER[k]!, b = OUTER[k + 1]!, c = INNER[k + 1]!, d = INNER[k]!;
      plane(m, X, e, "yellow", [[s * a[0], a[1]], [s * b[0], b[1]], [s * c[0], c[1]], [s * d[0], d[1]]], SURROUND);
      const wall = (p: Pt, q: Pt, out: number, mat: string, xa: number, xb: number): void => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 1e-6) return;
        const A: Vec3 = [xa, p[1], s * p[0]], B: Vec3 = [xa, q[1], s * q[0]], C: Vec3 = [xb, q[1], s * q[0]], D: Vec3 = [xb, p[1], s * p[0]];
        m.facets(mat, [A, B, C, A, C, D], [0, (-(q[0] - p[0]) / l) * out, (s * out * (q[1] - p[1])) / l]);
      };
      wall(a, b, 1, "yellow", x0, x1);
      wall(d, c, -1, "yellowDeep", x0, x1);
    }
    // the rubber flaps turned out from its shoulders
    for (const s of [1, -1]) {
      const q = side(s, 0.6, 0.74);
      m.slab("flap", [[X(-0.06), 2.93, q[0]], [X(-0.06), s > 0 ? 2.93 : 2.98, q[1]], [X(-0.06), s > 0 ? 3.05 : 3.12, q[1]], [X(-0.06), s > 0 ? 3.12 : 3.05, q[0]]].map((p): Vec3 => [p[0]!, p[1]!, p[2]!]), [-e * 0.03, 0, 0]);
    }
  });
  m.scope("door", () => {
    plane(m, X, e, "yellowDeep", rect(-0.44, 0.44, 1.13, 3.06), 0.004);
    // the leaf in its frame: post and stops at both sides
    for (const [a, b] of [[-0.44, -0.34], [0.38, 0.44]] as readonly Pt[]) block(m, "yellow", Math.min(X(0), X(-0.05)), Math.max(X(0), X(-0.05)), 1.13, 3.05, Math.min(e * a, e * b), Math.max(e * a, e * b));
    plane(m, X, e, "yellowShade", rect(-0.32, 0.32, 2.975, 2.987), 0.008);
    for (const z of [-0.315 * e, 0.35 * e]) plane(m, X, e, "yellowShade", rect(z - 0.005, z + 0.005, 1.16, 2.98), 0.008);
    plane(m, X, e, "yellowShade", rounded(-0.24, 0.24, 2.265, 2.905, 0.12), 0.009);
    plane(m, X, e, "cabGlass", rounded(-0.225, 0.225, 2.28, 2.89, 0.105), 0.013);
    // the handle and the lock on the viewer's left
    m.rod("steel", [X(0), 1.93, e * 0.27], [X(-0.06), 1.93, e * 0.27], 0.018, 6);
    plane(m, X, e, "yellowShade", circle(e * 0.27, 2.15, 0.012, 6), 0.009);
  });
}

function lamps(m: MeshBuilder, X: At, e: number): void {
  m.scope("marker lamps", () => {
    for (const s of [1, -1]) {
      const z = s * 1.01, y = 1.51;
      plane(m, X, e, "orangeShade", circle(z, y, 0.162, 18), 0.006);
      plane(m, X, e, "orangeShade", rounded(Math.min(z - s * 0.21, z - s * 0.12), Math.max(z - s * 0.21, z - s * 0.12), y - 0.022, y + 0.022, 0.02, 2), 0.007);
      const ring = circle(z, y, 0.148, 18), inner = circle(z, y, 0.12, 18);
      ringOf(m, X, e, "orange", ring, inner, 0.02);
      for (const [r, off] of [[ring, 1], [inner, -1]] as ReadonlyArray<readonly [Pt[], number]>) for (let k = 0; k < r.length; k++) {
        const p = r[k]!, q = r[(k + 1) % r.length]!;
        m.facets("orange", [[X(-0.006), p[1], p[0]], [X(-0.006), q[1], q[0]], [X(-0.02), q[1], q[0]], [X(-0.006), p[1], p[0]], [X(-0.02), q[1], q[0]], [X(-0.02), p[1], p[0]]], [0, off * ((p[1] + q[1]) / 2 - y), off * ((p[0] + q[0]) / 2 - z)]);
      }
      plane(m, X, e, "orange", inner, 0.012);
      const a = ngon(12, 0.07, 0, z, y), b = ngon(12, 0.045, 0, z, y);
      if (e > 0) m.sweep("tailLens", "x", a, X(-0.012), b, X(-0.05)); else m.sweep("tailLens", "x", b, X(-0.05), a, X(-0.012));
    }
  });
  m.scope("headlamp hood", () => {
    // flush with the front, its top drawn back level into the crown
    const face: readonly Pt[] = [[-0.3, 3.4], [0.3, 3.4], [0.3, 3.66], [0.23, 3.805], [-0.23, 3.805], [-0.3, 3.66]];
    const a = face.map((p): [number, number] => [p[0], p[1]]), b = face.map((p): [number, number] => [p[0] * 1.12, Math.min(p[1], 3.785)]);
    if (e > 0) m.sweep("orange", "x", b, X(0.5), a, X(-0.02)); else m.sweep("orange", "x", a, X(-0.02), b, X(0.5));
    plane(m, X, e, "orangeShade", rounded(-0.235, 0.235, 3.485, 3.685, 0.099, 4), 0.025);
    plane(m, X, e, "lampWell", rounded(-0.215, 0.215, 3.503, 3.667, 0.081, 4), 0.029);
    for (const z of [-0.105, 0.105]) {
      plane(m, X, e, "lampRim", circle(z, 3.585, 0.079, 14), 0.033);
      const p = ngon(14, 0.066, 0, z, 3.585), q = ngon(14, 0.04, 0, z, 3.585);
      if (e > 0) m.sweep("lampHead", "x", p, X(-0.033), q, X(-0.047)); else m.sweep("lampHead", "x", q, X(-0.047), p, X(-0.033));
    }
  });
}

function trim(m: MeshBuilder, X: At, e: number): void {
  m.scope("cab windows", () => {
    for (const s of [1, -1]) {
      const at = (g: number, r: number): Pt[] => rounded(s > 0 ? 0.69 - g : -1.13 - g, s > 0 ? 1.13 + g : -0.69 + g, 2.283 - g, 2.888 + g, r, 4);
      plane(m, X, e, "yellowShade", at(0.07, 0.18), 0.004);
      ringOf(m, X, e, "yellow", at(0.06, 0.17), at(0.018, 0.14), 0.014);
      plane(m, X, e, "gasket", at(0.02, 0.142), 0.008);
      plane(m, X, e, "cabGlass", at(0, 0.125), 0.013);
    }
  });
  m.scope("wiper", () => {
    // over the window on the viewer's right
    const p = (z: number, y: number, out: number): Vec3 => [X(-out), y, -e * z];
    m.rod("wiper", p(0.88, 3.02, 0.0), p(0.88, 3.02, 0.05), 0.022, 6);
    m.rod("wiper", p(0.88, 3.02, 0.045), p(0.76, 2.62, 0.035), 0.009, 5);
    m.rod("wiper", p(0.79, 2.78, 0.03), p(0.735, 2.44, 0.03), 0.011, 5);
  });
  m.scope("notices", () => {
    for (const s of [1, -1]) {
      const z = s * 0.915;
      plane(m, X, e, "notice", rect(z - 0.065, z + 0.065, 3.07, 3.265), 0.004);
      if (s * e < 0) plane(m, X, e, "noticeRed", [[z - 0.03, 3.16], [z + 0.012, 3.24], [z + 0.026, 3.232], [z + 0.004, 3.175]], 0.007);
      if (s * e < 0) plane(m, X, e, "noticeRed", [[z + 0.034, 3.18], [z - 0.02, 3.1], [z - 0.03, 3.112], [z - 0.004, 3.165]], 0.007);
      else plane(m, X, e, "noticeRed", rect(z - 0.04, z + 0.04, 3.1, 3.112), 0.007);
    }
  });
  m.scope("drain pipes", () => {
    // down each corner in the paint it crosses
    const z = (y: number): number => { let v = 0; for (let i = 0; i < 3; i++) { const a = HALF[i]!, b = HALF[i + 1]!; if (y >= a[0] - 1e-9 && y <= b[0] + 1e-9) v = a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); } return v - 0.015; };
    const ys = [BODY.B, BODY.A, BODY.Y, 1.82, 1.98, 2.14, 2.99];
    for (const s of [1, -1]) {
      for (let k = 0; k + 1 < ys.length; k++) m.rod(frontBand((ys[k]! + ys[k + 1]!) / 2), [X(-0.012), ys[k]!, s * z(ys[k]!)], [X(-0.012), ys[k + 1]!, s * z(ys[k + 1]!)], 0.017, 6, k === 0);
      for (const y of [1.12, 1.62, 2.36, 2.88]) block(m, frontBand(y), Math.min(X(0.02), X(-0.034)), Math.max(X(0.02), X(-0.034)), y - 0.016, y + 0.016, ...side(s, z(y) - 0.03, z(y) + 0.028));
      block(m, "orange", Math.min(X(0.06), X(-0.036)), Math.max(X(0.06), X(-0.036)), 2.985, 3.06, ...side(s, z(2.99) - 0.03, z(2.99) + 0.035));
      // the lifting lugs over the head stock
      block(m, "orange", Math.min(X(0.01), X(-0.03)), Math.max(X(0.01), X(-0.03)), 1.045, 1.2, ...side(s, 1.05, 1.09));
    }
  });
}

function below(m: MeshBuilder, X: At, e: number): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  m.scope("head stock", () => {
    m.sweep("headstock", "x", [[-1.05, 0.7], [1.05, 0.7], [1.2, 0.82], [1.2, 1.06], [-1.2, 1.06], [-1.2, 0.82]], Math.min(X(0.03), X(0.28)), [[-1.05, 0.7], [1.05, 0.7], [1.2, 0.82], [1.2, 1.06], [-1.2, 1.06], [-1.2, 0.82]], Math.max(X(0.03), X(0.28)));
    box("headstock", -0.02, 0.05, 0.62, 0.72, -0.42, 0.42);
    for (const s of [1, -1]) box("headstock", 0.06, 0.24, 0.5, 0.95, ...side(s, 1.1, 1.19));
  });
  m.scope("coupler", () => {
    box("headstock", -0.02, 0.05, 0.74, 0.97, -0.3, 0.3);
    box("coupler", -0.2, 0.04, 0.72, 0.98, -0.2, 0.2);
    // the knuckle and the guard arm with the gap between them
    box("coupler", -0.24, -0.18, 0.735, 0.965, ...side(e, 0.05, 0.21));
    box("coupler", -0.215, -0.18, 0.76, 0.94, ...side(-e, 0.03, 0.2));
  });
  m.scope("plough", () => {
    // a bent plate, its foot ahead of its top, the wings folded back; eight slots
    const at = (z: number, v: number, off: number): Vec3 => {
      const back = Math.max(0, Math.abs(z) - 0.6) * 0.9;
      return [X(0.2 - 0.24 * v + back - off), 0.61 - 0.49 * v - Math.abs(z) * 0.02, z];
    };
    const zs = [-0.78, -0.6, 0, 0.6, 0.78];
    for (let i = 0; i + 1 < zs.length; i++) {
      m.slab("plough", [at(zs[i]!, 0, 0), at(zs[i + 1]!, 0, 0), at(zs[i + 1]!, 1, 0), at(zs[i]!, 1, 0)], [-e * 0.025, 0, 0]);
      const p = at(zs[i]!, 1, 0), q = at(zs[i + 1]!, 1, 0);
      m.slab("plough", [p, q, [q[0], q[1] - 0.045, q[2]], [p[0], p[1] - 0.045, p[2]]], [-e * 0.025, 0, 0]);
    }
    for (let k = 0; k < 8; k++) {
      const z = (k - 3.5) * 0.153, a = at(z - 0.012, 0.3, 0.005), b = at(z + 0.012, 0.3, 0.005), c = at(z + 0.018, 0.82, 0.005), d = at(z - 0.006, 0.82, 0.005);
      m.facets("slot", [a, b, c, a, c, d], [e, 0.4, 0]);
    }
    for (const s of [1, -1]) box("headstock", 0.2, 0.28, 0.5, 0.72, ...side(s, 0.4, 0.5));
  });
  m.scope("hoses", () => {
    // [side of the viewer's left, y] by out ahead: the jumper in its yellow sleeve, the brake hoses
    const run = (mat: string, r: number, pts: ReadonlyArray<readonly [number, number, number]>): void => { for (let k = 0; k + 1 < pts.length; k++) m.rod(mat, [X(-pts[k]![2]), pts[k]![1], e * pts[k]![0]], [X(-pts[k + 1]![2]), pts[k + 1]![1], e * pts[k + 1]![0]], r, 6); };
    for (const z of [0.96, 0.79, -0.98]) { m.rod("socket", [X(0.05), 0.99, e * z], [X(-0.08), 0.93, e * z], 0.045, 8); m.rod("socket", [X(-0.07), 0.95, e * z], [X(-0.08), 0.8, e * z], 0.036, 8); }
    run("hoseBrown", 0.02, [[0.96, 0.81, 0.08], [1.03, 0.62, 0.09], [1.04, 0.52, 0.09]]);
    run("hoseYellow", 0.027, [[1.04, 0.52, 0.09], [1.02, 0.4, 0.09], [0.96, 0.33, 0.09], [0.88, 0.32, 0.09], [0.81, 0.37, 0.09], [0.775, 0.47, 0.09]]);
    run("hose", 0.022, [[0.775, 0.47, 0.09], [0.77, 0.62, 0.09], [0.79, 0.81, 0.08]]);
    run("hoseBrown", 0.02, [[-0.98, 0.81, 0.08], [-1.0, 0.6, 0.07], [-0.99, 0.4, 0.05]]);
    run("hose", 0.024, [[0.55, 0.9, 0.06], [0.54, 0.7, 0.1], [0.5, 0.58, 0.12], [0.44, 0.5, 0.12]]);
    run("hose", 0.026, [[-0.36, 0.74, 0.12], [-0.3, 0.61, 0.13], [-0.16, 0.54, 0.13], [0.04, 0.53, 0.13]]);
    run("cockRed", 0.032, [[-0.44, 0.82, 0.08], [-0.36, 0.74, 0.12]]);
    run("cockRed", 0.032, [[0.04, 0.53, 0.13], [0.16, 0.54, 0.12]]);
  });
}

/** The whole front, X the place of d behind its plane. */
export function drawEmu100Front(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("front", () => { skin(m, X, e); gangway(m, X, e); lamps(m, X, e); trim(m, X, e); below(m, X, e); });
}
