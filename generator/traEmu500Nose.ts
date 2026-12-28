// The TRA EMU500's body section, the paint laid on it and the flat blue front: the gangway standing ahead
// of it on its bellows, the white bands turned down at the gangway, the lamps on their raised plates, the
// twin headlamps on the roof, the striped plough and the jumper cables, measured on the photographs in
// assets/tra-emu500/SOURCES.md. d is metres behind the front (or a car's end wall), y metres above the
// rail, z across.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

export type At = (d: number) => number;

/** The section: half width W at the belly Y, the gutter S where the roof starts, the crown C, the hem B. */
export const BODY = { W: 1.4265, Y: 1.4, S: 3.4, C: 3.62, lean: 0.988, B: 1.02, A: 1.1, wa: 1, wl: 0.994 } as const;
/** The low roof between gutter and crown, [z, y]. */
export const ROOF: readonly Pt[] = [[1.39, 3.435], [1.33, 3.48], [1.19, 3.53], [0.95, 3.573], [0.65, 3.601], [0.32, 3.615]];
/** The half width by height, [y, z], hem to crown. */
export const HALF: readonly Pt[] = [
  [BODY.B, BODY.W * BODY.wl], [BODY.A, BODY.W * BODY.wa], [BODY.Y, BODY.W], [BODY.S, BODY.W * BODY.lean],
  ...ROOF.map((p): Pt => [p[1], p[0]]), [BODY.C, 0],
];
/** Where the kit's body takes over from the front. */
export const JOIN = 0.3;
/** The front's three white bands, bottom up: the block, the line that turns down at the lamp, the band under the windscreens. */
export const WHITE: readonly Pt[] = [[1.85, 1.93], [1.975, 2.025], [2.075, 2.17]];

/** The roof's edge at the front, rounded back over ROUND metres: how far the outline draws in, t metres behind the front. */
const ROUND = 0.28;
export const drawnIn = (t: number, r: number = ROUND): number => (t >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - t) * (r - t))));
/** A roof point drawn in by `by`: down along the crown, little at the gutter. */
function roofPoint(p: Pt, by: number): Pt {
  const k = Math.min(1, (p[1] - BODY.S) / 0.16), z = p[0] / 1.39;
  return [p[0] - by * k * z * 0.35, p[1] - by * k * (1 - 0.5 * z)];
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

/** The outline t behind the front, hem to crown, [z, y]: the side's corner sharp, the roof's edge round. */
function outline(t: number): Pt[] {
  const out: Pt[] = [], corner = drawnIn(t, 0.13);
  for (const y of [BODY.B, BODY.A, BODY.Y, ...WHITE.flatMap((w): number[] => [w[0], w[1]]), BODY.S]) out.push([edge(y) - corner, y]);
  for (const p of ROOF) { const q = roofPoint(p, drawnIn(t)); out.push([q[0] - corner * Math.max(0, 1 - (p[1] - BODY.S) / 0.16), q[1]]); }
  out.push([0, BODY.C - drawnIn(t)]);
  return out;
}
/** The half width at height y on the side. */
export function edge(y: number): number {
  for (let i = 0; i + 1 < HALF.length; i++) { const a = HALF[i]!, b = HALF[i + 1]!; if (y >= a[0] - 1e-9 && y <= b[0] + 1e-9) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); }
  return y < BODY.B ? HALF[0]![1] : 0;
}
const isWhite = (y: number): boolean => WHITE.some((w) => y > w[0] && y < w[1]);

/** How far a face lies back by its distance from the middle: [z, d] corners, straight between them. */
type Plan = readonly Pt[];
/** The front, flat behind the gangway and swept a little back toward its corners. */
const FACE_PLAN: Plan = [[0, 0], [0.6, 0], [1.5, 0.144]];
/** The plough: its beam straight across, its side plates folded back. */
const PLOUGH_PLAN: Plan = [[0, 0], [1.15, 0.05], [1.45, 0.33]];
const FLAT: Plan = [[0, 0], [9, 0]];
const back = (plan: Plan, z: number): number => { const a = Math.abs(z); for (let i = 0; i + 1 < plan.length; i++) { const p = plan[i]!, q = plan[i + 1]!; if (a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); } return plan[plan.length - 1]![1]; };
/** The place of d behind the front's surface at z. */
const onFace = (X: At, z: number): At => (d) => X(d + back(FACE_PLAN, z));
/** A convex polygon [z, y] on the face, `out` ahead of it, cut where the face folds. */
export function plane(m: MeshBuilder, X: At, e: number, mat: string, poly: readonly Pt[], out: number, plan: Plan = FACE_PLAN): void {
  for (let i = 0; i + 1 < plan.length; i++) for (const s of i === 0 ? [0] : [1, -1]) {
    const lo = i === 0 ? -plan[1]![0] : s > 0 ? plan[i]![0] : -plan[i + 1]![0], hi = i === 0 ? plan[1]![0] : s > 0 ? plan[i + 1]![0] : -plan[i]![0];
    if (poly.every((p) => p[0] <= lo + 1e-9) || poly.every((p) => p[0] >= hi - 1e-9)) continue;
    // the first field is folded at the middle only where it slopes, which it nowhere does by more than the beam's sweep
    for (const half of i === 0 && plan[1]![1] > 0 ? [1, -1] : [0]) {
      const a = half > 0 ? 0 : lo, b = half < 0 ? 0 : hi, turned = poly.map((p): Pt => [p[1], p[0]]), part = between(turned, a, b).map((p): Pt => [p[1], p[0]]);
      if (part.length < 3) continue;
      const at = (p: Pt): Vec3 => [X(back(plan, p[0]) - out), p[1], p[0]], pts: Vec3[] = [];
      for (let k = 1; k + 1 < part.length; k++) if (area(part[0]!, part[k]!, part[k + 1]!) > 1e-7) pts.push(at(part[0]!), at(part[k]!), at(part[k + 1]!));
      const side0 = i === 0 ? half : s, slope = (plan[i + 1]![1] - plan[i]![1]) / (plan[i + 1]![0] - plan[i]![0]);
      if (pts.length) m.facets(mat, pts, [e, 0, side0 * slope * Math.abs(e)]);
    }
  }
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

/** Walls round a closed outline [z, y] between two depths, `out` 1 facing away from it, -1 into it; the outline runs counter-clockwise seen with z to the right. */
function wall(m: MeshBuilder, X: At, mat: string, ring: readonly Pt[], d0: number, d1: number, out: number, closed = true, plan: Plan = FACE_PLAN): void {
  for (let k = 0; k < (closed ? ring.length : ring.length - 1); k++) {
    const p = ring[k]!, q = ring[(k + 1) % ring.length]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6) continue;
    const bp = back(plan, p[0]), bq = back(plan, q[0]);
    const A: Vec3 = [X(d0 + bp), p[1], p[0]], B: Vec3 = [X(d0 + bq), q[1], q[0]], C: Vec3 = [X(d1 + bq), q[1], q[0]], D: Vec3 = [X(d1 + bp), p[1], p[0]];
    m.facets(mat, [A, B, C, A, C, D], [0, (-(q[0] - p[0]) / l) * out, ((q[1] - p[1]) / l) * out]);
  }
}
/** A box by depth, height and width. */
function boxAt(m: MeshBuilder, X: At, mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
}
/** A rod through [z, y, out ahead of the front]; `k` turns z to the viewer's right. */
function run(m: MeshBuilder, X: At, k: number, mat: string, r: number, pts: ReadonlyArray<readonly [number, number, number]>, n = 5): void {
  for (let i = 0; i + 1 < pts.length; i++) m.rod(mat, [X(-pts[i]![2]), pts[i]![1], k * pts[i]![0]], [X(-pts[i + 1]![2]), pts[i + 1]![1], k * pts[i + 1]![0]], r, n);
}
/** A drum along the car: from `d0` back to `d1` ahead. */
function drum(m: MeshBuilder, X: At, e: number, mat: string, z: number, y: number, r0: number, r1: number, out0: number, out1: number, n: number): void {
  const a = ngon(n, r0, 0, z, y), b = ngon(n, r1, 0, z, y);
  if (e > 0) m.sweep(mat, "x", a, X(-out0), b, X(-out1)); else m.sweep(mat, "x", b, X(-out1), a, X(-out0));
}

/** The skin: the round edge back to the body and the flat plane, the white bands round the corner. */
function skin(m: MeshBuilder, X: At, e: number): void {
  const ts: readonly number[] = [0, 0.012, 0.045, 0.13, JOIN], rings = ts.map(outline);
  // the face's sweep fades into the straight side by the join
  const depth = (t: number, z: number): number => t + back(FACE_PLAN, z) * (1 - t / JOIN);
  m.scope("edge", () => {
    for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) for (let j = 0; j + 1 < rings[0]!.length; j++) {
      const P = (k: number, l: number): Vec3 => { const p = rings[k]![l]!; return [X(depth(ts[k]!, p[0])), p[1], s * p[0]]; };
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      const p = rings[1]![j]!, q = rings[1]![j + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      m.facets(isWhite((a[1] + d[1]) / 2) ? "white" : "blue", [a, b, c, a, c, d], [e * [1.6, 0.9, 0.35, 0.05][i]!, (p[0] - q[0]) / l, (s * (q[1] - p[1])) / l]);
    }
    for (const s of [1, -1]) for (let i = 0; i + 1 < ts.length; i++) {
      const p = rings[i]![0]!, q = rings[i + 1]![0]!;
      m.facets("under", [[X(ts[i]!), BODY.B, 0], [X(depth(ts[i]!, p[0])), BODY.B, s * p[0]], [X(depth(ts[i + 1]!, q[0])), BODY.B, s * q[0]], [X(ts[i]!), BODY.B, 0], [X(depth(ts[i + 1]!, q[0])), BODY.B, s * q[0]], [X(ts[i + 1]!), BODY.B, 0]], [0, -1, 0]);
    }
  });
  m.scope("plane", () => { for (const s of [1, -1]) plane(m, X, e, "blue", [[0, BODY.B], ...rings[0]!].map((p): Pt => [s * p[0]!, p[1]!]), 0); });
  m.scope("white bands", () => {
    const z = (y: number): number => rings[0]!.reduce((t, p, i) => { if (i + 1 >= rings[0]!.length) return t; const q = rings[0]![i + 1]!; return y >= p[1] && y <= q[1] && q[1] > p[1] ? p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) : t; }, 0);
    for (const s of [1, -1]) {
      const at = (poly: readonly Pt[]): void => plane(m, X, e, "white", poly.map((p): Pt => [s * p[0], p[1]]), 0.004);
      const [b0, b1] = WHITE[0]!, [l0, l1] = WHITE[1]!, [t0, t1] = WHITE[2]!;
      // the block, its inner end rounded
      at([[z(b0), b0], [z(b1), b1], [0.855, b1], [0.84, b1 - 0.02], [0.84, b0 + 0.02], [0.855, b0]]);
      // the line, turned down past the headlamp to the hem
      at([[z(l0), l0], [z(l1), l1], [0.785, l1], [0.785, l0]]);
      at([[0.785, l0], [0.785, l1], [0.752, l1], [0.735, l1 - 0.017], [0.735, l0]]);
      at([[0.735, 1.032], [0.785, 1.032], [0.785, l0], [0.735, l0]]);
      // the band, running down beside the gangway
      at([[z(t0), t0], [z(t1), t1], [0.555, t1], [0.555, t0]]);
      at([[0.555, t0], [0.735, t0], [0.555, 1.915]]);
    }
  });
}

/** How far the gangway's frame stands ahead of the front. */
const STAND = 0.385;
// the frame's outline and its opening from the middle of the foot round to the middle of the head, as many points each
const OUTER: readonly Pt[] = [[0, 1.16], [0.3, 1.16], [0.4, 1.03], [0.735, 1.03], [0.735, 1.13], [0.61, 1.35], [0.61, 3.1], [0.595, 3.2], [0.545, 3.285], [0.46, 3.335], [0.38, 3.35], [0, 3.35]];
const INNER: readonly Pt[] = [[0, 1.22], [0.3, 1.22], [0.4, 1.22], [0.44, 1.22], [0.47, 1.22], [0.47, 1.35], [0.47, 3.1], [0.47, 3.13], [0.47, 3.155], [0.46, 3.155], [0.38, 3.155], [0, 3.155]];
/** The bellows and the blue lining between the front and the frame. */
const FOLD: readonly Pt[] = [[-0.5, 1.2], [0.5, 1.2], [0.5, 3.22], [-0.5, 3.22]];
const LINING: readonly Pt[] = [[-0.47, 1.23], [0.47, 1.23], [0.47, 3.15], [-0.47, 3.15]];
function gangway(m: MeshBuilder, X: At, e: number): void {
  m.scope("frame", () => {
    for (const s of [1, -1]) for (let k = 0; k + 1 < OUTER.length; k++) {
      const q = [OUTER[k]!, OUTER[k + 1]!, INNER[k + 1]!, INNER[k]!].map((p): Pt => [s * p[0], p[1]]);
      plane(m, X, e, k < 5 ? "frameSteel" : "frameBrown", q, STAND, FLAT);
      plane(m, X, -e, "frameBrown", q, 0.32, FLAT);
      wall(m, X, "frameSteel", s > 0 ? [q[0]!, q[1]!] : [q[1]!, q[0]!], -STAND, -0.32, 1, false, FLAT);
      wall(m, X, "blueDeep", s > 0 ? [q[3]!, q[2]!] : [q[2]!, q[3]!], -STAND, -0.32, -1, false, FLAT);
    }
    // the plates' joints and rivets on the shoes
    for (const s of [1, -1]) for (const y of [1.36, 2.2, 3.09]) plane(m, X, e, "seam", rect(s > 0 ? 0.475 : -0.605, s > 0 ? 0.605 : -0.475, y, y + 0.008), STAND + 0.004, FLAT);
    plane(m, X, e, "seam", rect(-0.004, 0.004, 3.16, 3.345), STAND + 0.004);
  });
  m.scope("bellows", () => {
    // three folds, dark outside, the blue lining inside
    const big = (g: number): Pt[] => FOLD.map((p): Pt => [p[0] + Math.sign(p[0]) * g, p[1] + (p[1] < 2 ? -g : g) * 0.6]);
    const cuts: readonly Pt[] = [[0, 0.02], [0.055, 0.075], [0.11, 0.02], [0.165, 0.075], [0.22, 0.02], [0.275, 0.075], [0.325, 0.02]];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = big(cuts[i]![1]), b = big(cuts[i + 1]![1]), da = cuts[i]![0], db = cuts[i + 1]![0], g = (cuts[i + 1]![1] - cuts[i]![1]) / (db - da);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4, l = Math.hypot(a[j]![0] - a[k]![0], a[j]![1] - a[k]![1]), n: Pt = [(a[j]![1] - a[k]![1]) / l, -(a[j]![0] - a[k]![0]) / l];
        const A: Vec3 = [X(-da), a[k]![1], a[k]![0]], B: Vec3 = [X(-da), a[j]![1], a[j]![0]], C: Vec3 = [X(-db), b[j]![1], b[j]![0]], D: Vec3 = [X(-db), b[k]![1], b[k]![0]];
        m.facets("bellows", [A, B, C, A, C, D], [-e * g, n[1], n[0]]);
      }
    }
    wall(m, X, "blueDeep", LINING, 0, -0.325, -1);
    // the blue struts that carry the frame
    for (const s of [1, -1]) { m.rod("blue", [X(-0.03), 3.05, s * 0.68], [X(-0.12), 2.6, s * 0.665], 0.03, 7); m.rod("blue", [X(-0.12), 2.6, s * 0.665], [X(-0.31), 1.5, s * 0.63], 0.017, 6); }
    for (const s of [1, -1]) boxAt(m, X, "bracket", 0.01, -0.33, 3.12, 3.17, s * 0.6, s * 0.66);
  });
  m.scope("door", () => {
    // the leaf between its jambs, the white field and the builder's plate on it
    for (const z of [-0.4, 0.345]) boxAt(m, X, "blue", 0.002, -0.05, 1.235, 3.145, -e * z, -e * (z + 0.055));
    plane(m, X, e, "blue", rect(-0.47, 0.47, 1.23, 3.15), 0.004);
    const at = (mat: string, p: readonly Pt[], out: number): void => plane(m, X, e, mat, p.map((q): Pt => [-e * q[0], q[1]]), out);
    at("white", rect(-0.342, 0.342, 1.745, 2.175), 0.008);
    at("gasket", rounded(-0.195, 0.195, 2.255, 3.02, 0.15, 4), 0.012);
    at("cabGlass", rounded(-0.165, 0.165, 2.285, 2.99, 0.125, 4), 0.016);
    at("blueDeep", rounded(-0.2, 0.2, 1.95, 2.15, 0.075, 4), 0.012);
    const word = strokeText("DAEWOO", -strokeWidth("DAEWOO", 0.042, 0.012) / 2, 2.035, 0.045, 0.042, 0.012, false, 0.01);
    m.facets("white", word.map(([u, v]): Vec3 => [X(-0.016), v, -e * u]), [e, 0, 0]);
    m.rod("steel", [X(-0.005), 2.15, -e * 0.29], [X(-0.06), 2.15, -e * 0.29], 0.016, 6);
    m.rod("steel", [X(-0.06), 2.15, -e * 0.3], [X(-0.06), 2.15, -e * 0.19], 0.011, 6);
  });
}

function lamps(m: MeshBuilder, X: At, e: number): void {
  m.scope("marker lamps", () => {
    for (const s of [1, -1]) {
      const y = 1.6, P = (z: number): number => s * z;
      // the raised plate the two lamps share, the white line running over it
      const plateAt = rounded(0.63, 1.245, y - 0.19, y + 0.19, 0.18, 4).map((p): Pt => [P(p[0]), p[1]]);
      plane(m, X, e, "blue", plateAt, 0.03);
      wall(m, X, "blueDeep", s > 0 ? plateAt : [...plateAt].reverse(), 0, -0.03, 1);
      plane(m, X, e, "white", [[P(0.735), y - 0.187], [P(0.785), y - 0.187], [P(0.785), y + 0.187], [P(0.735), y + 0.187]], 0.034);
      drum(m, onFace(X, 0.745), e, "lampRim", P(0.745), y, 0.115, 0.108, 0.034, 0.075, 16);
      drum(m, onFace(X, 0.745), e, "lampHead", P(0.745), y, 0.088, 0.06, 0.075, 0.088, 14);
      for (const dz of [-0.045, 0.045]) boxAt(m, onFace(X, 0.745), "lampRim", -0.076, -0.1, y - 0.1, y + 0.1, P(0.745) + dz - 0.006, P(0.745) + dz + 0.006);
      // the tail lamp deep in its round hood
      const ring = rounded(1.065 - 0.158, 1.065 + 0.158, y - 0.158, y + 0.158, 0.158, 4).map((p): Pt => [P(p[0]), p[1]]);
      const mouth = rounded(1.065 - 0.115, 1.065 + 0.115, y - 0.115, y + 0.115, 0.115, 4).map((p): Pt => [P(p[0]), p[1]]);
      ringOf(m, X, e, "blue", ring, mouth, 0.075);
      wall(m, X, "blueDeep", s > 0 ? ring : [...ring].reverse(), -0.03, -0.075, 1);
      wall(m, X, "blueDeep", s > 0 ? mouth : [...mouth].reverse(), -0.034, -0.075, -1);
      plane(m, X, e, "blueDeep", mouth, 0.034);
      drum(m, onFace(X, 1.065), e, "tailLens", P(1.065), y, 0.06, 0.035, 0.034, 0.075, 12);
    }
  });
  m.scope("headlamps", () => {
    // the box on the dome, its top running back level into the roof
    const face: readonly Pt[] = [[-0.29, 3.4], [0.29, 3.4], [0.335, 3.45], [0.335, 3.67], [0.29, 3.72], [-0.29, 3.72], [-0.335, 3.67], [-0.335, 3.45]];
    const a = face.map((p): [number, number] => [p[0], p[1]]), b = face.map((p): [number, number] => [p[0] * 0.94, Math.min(p[1], 3.66)]);
    if (e > 0) m.sweep("blue", "x", b, X(0.5), a, X(-0.07)); else m.sweep("blue", "x", a, X(-0.07), b, X(0.5));
    for (const z of [-0.15, 0.15]) {
      drum(m, X, e, "lampRim", z, 3.565, 0.122, 0.114, 0.07, 0.095, 16);
      drum(m, X, e, "lampHead", z, 3.565, 0.094, 0.064, 0.095, 0.11, 14);
      for (const dz of [-0.05, 0.05]) boxAt(m, X, "lampRim", -0.096, -0.118, 3.565 - 0.108, 3.565 + 0.108, z + dz - 0.006, z + dz + 0.006);
    }
    boxAt(m, X, "bracket", 0.05, 0.16, 3.7, 3.775, -0.045, 0.045);
  });
}

function trim(m: MeshBuilder, X: At, e: number): void {
  const at = (mat: string, p: readonly Pt[], out: number, s = -e): void => plane(m, X, e, mat, p.map((q): Pt => [s * q[0], q[1]]), out);
  m.scope("windscreens", () => {
    for (const s of [1, -1]) {
      at("gasket", rounded(0.605, 1.275, 2.185, 3.035, 0.13, 4), 0.012, s);
      at("cabGlass", rounded(0.64, 1.24, 2.22, 3.0, 0.1, 4), 0.017, s);
    }
  });
  m.scope("wipers", () => {
    for (const k of [1, -1]) {
      boxAt(m, onFace(X, 0.945), "steel", 0.0, -0.022, 3.075, 3.12, k * 0.89, k * 1.0);
      run(m, onFace(X, 0.86), k, "wiper", 0.013, [[0.945, 3.1, 0.02], [0.93, 3.02, 0.05], [0.76, 2.56, 0.045]]);
      run(m, onFace(X, 0.76), k, "wiper", 0.011, [[0.765, 2.8, 0.034], [0.75, 2.36, 0.034]], 4);
    }
  });
  m.scope("notices", () => {
    for (const k of [1, -1]) {
      at("notice", rect(0.655, 0.775, 3.14, 3.335), 0.005, k);
      at("noticeRed", [[0.7, 3.23], [0.735, 3.3], [0.747, 3.295], [0.725, 3.24]], 0.009, k);
      at("noticeRed", [[0.733, 3.25], [0.69, 3.18], [0.682, 3.19], [0.705, 3.24]], 0.009, k);
      at("noticeRed", rect(0.675, 0.755, 3.152, 3.162), 0.009, k);
    }
    // the train's class in its oval over the driver's windscreen
    at("silver", rounded(0.855, 1.155, 3.2, 3.35, 0.07, 4), 0.006);
    at("plateWhite", rounded(0.872, 1.138, 3.217, 3.333, 0.055, 4), 0.01);
    for (const u of [0.93, 1.005, 1.08]) for (const [a, b, c, d] of [[-0.027, 0.027, 0.028, 0.036], [-0.027, 0.027, -0.004, 0.004], [-0.027, 0.027, -0.036, -0.028], [-0.027, -0.019, -0.036, 0.036], [0.019, 0.027, -0.036, 0.036], [-0.004, 0.004, -0.036, 0.036]] as ReadonlyArray<readonly [number, number, number, number]>) at("ink", rect(u + a, u + b, 3.275 + c, 3.275 + d), 0.014);
  });
  m.scope("brackets", () => {
    for (const k of [1, -1]) {
      // the lamp bracket on the band
      boxAt(m, onFace(X, 0.96), "steel", 0.0, -0.03, 2.03, 2.135, k * 0.935, k * 0.985);
      boxAt(m, onFace(X, 0.96), "steel", 0.0, -0.018, 1.99, 2.032, k * 0.895, k * 1.025);
      for (const y of [1.36, 1.79, 2.4]) boxAt(m, onFace(X, 1.3), "bracket", 0.02, -0.02, y - 0.04, y + 0.04, k * 1.29, k * 1.33);
    }
  });
}
/** The set's number on its white card behind the windscreen at the viewer's left. */
export function drawFrontNumber(m: MeshBuilder, X: At, text: string): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("front number", () => {
    plane(m, X, e, "white", rect(-0.21, 0.21, 2.845, 2.965).map((p): Pt => [e * (0.94 + p[0]), p[1]]), 0.021);
    const w = 0.038, g = 0.017, half = strokeWidth(text, w, g) / 2;
    m.facets("numberRed", strokeText(text, -half, 2.865, 0.08, w, g, false, 0.015).map(([u, v]): Vec3 => [X(back(FACE_PLAN, 0.94 - u) - 0.025), v, e * (0.94 - u)]), [e, 0, 0]);
  });
}

/** The plough's plates, [z, y] on one half: the side plate swept in at its foot, the beam across. */
const PLOUGH: ReadonlyArray<readonly Pt[]> = [
  [[1.15, 0.3], [1.4, 0.55], [1.41, 1.02], [1.15, 1.02]],
  [[0, 0.17], [1.02, 0.17], [1.15, 0.3], [1.15, 0.47], [0, 0.47]],
];
function below(m: MeshBuilder, X: At, e: number): void {
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => boxAt(m, X, mat, d0, d1, y0, y1, z0, z1);
  m.scope("plough", () => {
    const F = 0.02, R = 0.075;
    for (const s of [1, -1]) PLOUGH.forEach((poly, i) => {
      const flat = poly.map((p): Pt => [s * p[0], p[1]]);
      plane(m, X, e, "stripeBlack", flat, -F, PLOUGH_PLAN);
      plane(m, X, -e, "stripeBlack", flat, -R, PLOUGH_PLAN);
      // its edges but the ones where the two plates and the two halves meet
      poly.forEach((p, k) => {
        const q = poly[(k + 1) % poly.length]!;
        if ((p[0] === 0 && q[0] === 0) || (p[0] === 1.15 && q[0] === 1.15 && i === 1)) return;
        const a: Pt = [s * p[0], p[1]], b: Pt = [s * q[0], q[1]];
        wall(m, X, "stripeBlack", s > 0 ? [a, b] : [b, a], F, R, 1, false, PLOUGH_PLAN);
      });
      // the yellow stripes, rising outward from the middle's chevron
      const pitch = 0.26, slope = 1.1, line = (n: number): readonly [Pt, Pt] => { const c = 0.17 + n * pitch; return [[0, c], [1, c + slope]]; };
      for (let n = -7; n < 2; n += 2) {
        const [a, b] = line(n), [c, d] = line(n + 1), p = cut(cut(poly, a, b, 1), c, d, -1);
        if (p.length > 2) plane(m, X, e, "stripeYellow", p.map((q): Pt => [s * q[0], q[1]]), -F + 0.005, PLOUGH_PLAN);
      }
    });
    // the stays that hold it to the frame
    for (const s of [1, -1]) box("under", 0.2, 0.6, 0.8, 0.9, s * 1.17, s * 1.25);
  });
  m.scope("coupler", () => {
    box("under", 0.42, 0.5, 0.5, BODY.B + 0.002, -1.15, 1.15);
    m.slab("stripeYellow", [[X(0.3), 0.5, -0.45], [X(0.3), 0.5, 0.45], [X(0.3), 1.0, 0.62], [X(0.3), 1.0, -0.62]], [-e * 0.03, 0, 0]);
    box("under", 0.33, 0.43, 0.6, 0.9, -0.3, 0.3);
    box("coupler", -0.2, 0.4, 0.72, 0.98, -0.19, 0.19);
    box("coupler", -0.3, -0.2, 0.7, 1.0, -0.23, -0.05);
    box("coupler", -0.27, -0.2, 0.7, 1.0, 0.06, 0.23);
    box("headstock", -0.17, 0.0, 0.66, 0.72, -0.26, 0.26);
    for (const s of [1, -1]) { m.rod("frameSteel", [X(0.1), 1.03, s * 0.36], [X(-0.33), 1.1, s * 0.4], 0.02, 6); }
  });
  m.scope("hoses", () => {
    for (const k of [1, -1]) {
      // the yellow warning horn boxes behind the plough's openings
      box("under", 0.2, 0.3, 0.52, 0.97, k * 0.78, k * 1.1);
      drum(m, X, e, "stripeYellow", k * 0.95, 0.76, 0.085, 0.075, -0.2, -0.13, 10);
      box("stripeYellow", 0.13, 0.2, 0.62, 0.68, k * 0.85, k * 1.05);
      // the jumper cable's socket on its bracket, the two cables hanging from it
      const z = k === e ? 0.88 : 0.95;
      box("bracket", 0.0, -0.03, 1.12, 1.37, k * (z - 0.08), k * (z + 0.08));
      run(m, X, k, "bracket", 0.055, [[z, 1.26, 0.03], [z, 1.17, 0.14]], 8);
      run(m, X, k, "socket", 0.075, [[z, 1.17, 0.13], [z, 1.08, 0.15], [z, 1.0, 0.14]], 8);
    }
    // the viewer's left: the two cables in their yellow spirals, looped down to the plough and back up
    for (const [dz, mat, low] of [[0, "hoseYellow", 0.25], [0.12, "hoseYellow", 0.33]] as ReadonlyArray<readonly [number, string, number]>) {
      run(m, X, e, "hose", 0.026, [[0.88 + dz * 0.3, 1.0, 0.13], [0.9 + dz * 0.5, 0.85, 0.16]]);
      run(m, X, e, mat, 0.028, [[0.9 + dz * 0.5, 0.85, 0.16], [0.98 + dz, 0.6, 0.18], [1.0 + dz, 0.42, 0.18], [0.94 + dz * 0.5, low, 0.17], [0.84, low - 0.03, 0.16], [0.75, low + 0.06, 0.13]]);
      run(m, X, e, "hose", 0.026, [[0.75, low + 0.06, 0.13], [0.7 - dz, 0.62, 0.05], [0.68 - dz, 0.86, -0.05]]);
    }
    // the viewer's right: they hang straight to the beam
    for (const dz of [-0.05, 0.05]) run(m, X, -e, "hose", 0.028, [[0.95 + dz * 0.6, 1.0, 0.13], [0.94 + dz, 0.8, 0.15], [0.93 + dz, 0.42, 0.12], [0.96 + dz, 0.29, 0.1], [0.99 + dz, 0.36, 0.05]]);
    // the brake hoses either side of the coupler with their silver cocks
    for (const k of [1, -1]) {
      run(m, X, k, "steel", 0.028, [[0.5, 0.98, 0.02], [0.52, 0.9, 0.12]]);
      run(m, X, k, "hose", 0.026, [[0.52, 0.9, 0.12], [0.54, 0.7, 0.16], [0.47, 0.52, 0.17], [0.36, 0.44, 0.16]]);
      run(m, X, k, "cockRed", 0.03, [[0.36, 0.44, 0.16], [0.27, 0.44, 0.15]]);
    }
    run(m, X, 1, "hose", 0.026, [[-0.27, 0.44, 0.15], [0.0, 0.4, 0.15], [0.27, 0.44, 0.15]]);
  });
}

/** The whole front, X the place of d behind its plane. */
export function drawEmu500Front(m: MeshBuilder, X: At): void {
  const e = Math.sign(X(0) - X(1));
  m.scope("front", () => { skin(m, X, e); gangway(m, X, e); lamps(m, X, e); trim(m, X, e); below(m, X, e); });
}
