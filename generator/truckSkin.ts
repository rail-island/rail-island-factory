// Curved, painted skins for a truck cab's front (docs/models/world-trucks-detail.md):
// a surface given by rows of heights and columns of a lateral parameter, painted by
// cutting its triangles along the exact edges of convex fields (a windscreen, a lamp, a
// grille), and raised panels that follow the same surface with closed edges (a grille's
// shelf, a bumper's hoop). Used by the Volvo FMX (worldTruckVolvoFmx.ts), the Volvo
// FH16 (volvoFh16Cab.ts, with the cab fronts at the end) and the Iveco Daily (ivecoDaily.ts); nothing in it is one truck's own.
//
// `t` grows from the truck's left (-z) to its right (+z), `y` upwards; the surface looks
// ahead at t = 0 and outwards along the sides.

import type { Vec3 } from "./meshCore.ts";
import type { Kit } from "./truckKit.ts";

export type Pt = readonly [number, number];

export interface Skin {
  /** Column and row positions, ascending: the surface is flat between them. */
  ts: readonly number[];
  ys: readonly number[];
  at: (t: number, y: number) => Vec3;
}

/** A convex painted area of a skin, [t, y] points in either winding. */
export interface Field { mat: string; pts: readonly Pt[] }

const EPS = 1e-7;

const signed = (p: readonly Pt[]): number => p.reduce((s, [x, y], i) => {
  const [u, v] = p[(i + 1) % p.length]!;
  return s + x * v - u * y;
}, 0) / 2;
const ccw = (p: readonly Pt[]): readonly Pt[] => (signed(p) < 0 ? [...p].reverse() : p);

/** The parts of a convex polygon left (inside) and right (outside) of the line a -> b. */
function split(poly: readonly Pt[], a: Pt, b: Pt): [Pt[], Pt[]] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const side = (p: Pt): number => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / len;
  const [inside, outside]: [Pt[], Pt[]] = [[], []];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const [dp, dq] = [side(p), side(q)];
    if (dp >= -EPS) inside.push(p);
    if (dp <= EPS) outside.push(p);
    if ((dp > EPS && dq < -EPS) || (dp < -EPS && dq > EPS)) {
      const f = dp / (dp - dq);
      const c: Pt = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      inside.push(c);
      outside.push(c);
    }
  });
  const solid = (p: Pt[]): Pt[] => (p.length > 2 && Math.abs(signed(p)) > 1e-7 ? p : []);
  return [solid(inside), solid(outside)];
}

/** The part of `poly` inside the convex `cut`, and the pieces outside it. */
function cutOut(poly: readonly Pt[], cut: readonly Pt[]): { inside: Pt[]; outside: Pt[][] } {
  let rest: readonly Pt[] = poly;
  const outside: Pt[][] = [];
  for (let i = 0; i < cut.length && rest.length; i++) {
    const [a, b] = split(rest, cut[i]!, cut[(i + 1) % cut.length]!);
    if (b.length) outside.push(b);
    rest = a;
  }
  return { inside: [...rest] as Pt[], outside };
}

interface Piece { mat: string; pts: Pt[]; lift: (p: Pt) => Vec3 }

/** The painted pieces of a skin (of its part inside `region`), each flat, with the map onto its triangle. */
function pieces(s: Skin, base: string, fields: readonly Field[], region?: readonly Pt[]): Piece[] {
  const out: Piece[] = [];
  const cuts = fields.map((f) => ({ mat: f.mat, pts: ccw(f.pts) }));
  const keep = region ? ccw(region) : null;
  for (let i = 0; i + 1 < s.ts.length; i++) for (let j = 0; j + 1 < s.ys.length; j++) {
    const [t0, t1, y0, y1] = [s.ts[i]!, s.ts[i + 1]!, s.ys[j]!, s.ys[j + 1]!];
    // the diagonal runs the same way on both sides of the truck
    const [a, b, c, d]: [Pt, Pt, Pt, Pt] = [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
    for (const tri of (t0 + t1 > 0 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) as Pt[][]) {
      const [p, q, r] = tri as [Pt, Pt, Pt];
      const [P, Q, R] = [s.at(...p), s.at(...q), s.at(...r)];
      const den = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
      const lift = ([t, y]: Pt): Vec3 => {
        const u = ((t - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / den;
        const v = ((q[0] - p[0]) * (y - p[1]) - (t - p[0]) * (q[1] - p[1])) / den;
        return [0, 1, 2].map((k) => P[k]! + (Q[k]! - P[k]!) * u + (R[k]! - P[k]!) * v) as Vec3;
      };
      const start = keep ? cutOut(tri, keep).inside : [...tri];
      if (!start.length) continue;
      let parts = [{ mat: base, pts: start }];
      for (const f of cuts) parts = parts.flatMap((x) => {
        const { inside, outside } = cutOut(x.pts, f.pts);
        return inside.length ? [...outside.map((pts) => ({ mat: x.mat, pts })), { mat: f.mat, pts: inside }] : [x];
      });
      for (const x of parts) out.push({ ...x, lift });
    }
  }
  return out;
}

/** A field of this material is left out of a painted skin: an opening (the Iveco Daily's wheel arches). */
export const HOLE = "hole";

/** Draws a skin in `base`, the later fields over the earlier ones; one-sided, looking outwards. */
export function paintedSkin(k: Kit, s: Skin, base: string, fields: readonly Field[]): void {
  for (const { mat, pts, lift } of pieces(s, base, fields)) {
    if (mat === HOLE) continue;
    const v = pts.map(lift);
    for (let i = 1; i + 1 < v.length; i++) k.m.tri(mat, v[0]!, v[i + 1]!, v[i]!);
  }
}

/** The skin moved out by `by` metres along its own normals. */
export function offsetSkin(s: Skin, by: number): Skin {
  const e = 1e-3;
  return {
    ...s,
    at: (t, y) => {
      const p = s.at(t, y);
      const [a, b, c, d] = [s.at(t - e, y), s.at(t + e, y), s.at(t, y - e), s.at(t, y + e)];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as Vec3;
      const v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as Vec3;
      const n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]] as Vec3;
      const l = Math.hypot(...n) || 1;
      return [p[0] + (n[0] / l) * by, p[1] + (n[1] / l) * by, p[2] + (n[2] / l) * by];
    },
  };
}

/** A panel on a skin: the convex `outline`, `proud` metres out of it, its edges closed `depth` metres back. */
export function raisedPanel(k: Kit, s: Skin, base: string, outline: readonly Pt[], proud: number, depth: number, fields: readonly Field[] = [], edge = base): void {
  const ring = ccw(outline);
  const front = offsetSkin(s, proud);
  const back = pieces(offsetSkin(s, proud - depth), base, fields, ring);
  pieces(front, base, fields, ring).forEach(({ mat, pts, lift }, i) => {
    const v = pts.map(lift);
    for (let j = 1; j + 1 < v.length; j++) k.m.tri(mat, v[0]!, v[j + 1]!, v[j]!);
    // the edge's wall wherever the piece ends on the outline
    pts.forEach((p, j) => {
      const q = pts[(j + 1) % pts.length]!;
      const onEdge = ring.some((a, n) => {
        const b = ring[(n + 1) % ring.length]!;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const off = (x: Pt): number => Math.abs((b[0] - a[0]) * (x[1] - a[1]) - (b[1] - a[1]) * (x[0] - a[0])) / len;
        return off(p) < 1e-6 && off(q) < 1e-6;
      });
      if (onEdge) k.m.quad(edge, lift(p), lift(q), back[i]!.lift(q), back[i]!.lift(p));
    });
  });
}

/** A field and its mirror image on the other side. */
export const bothSides = (mat: string, pts: readonly Pt[]): Field[] => [{ mat, pts }, { mat, pts: pts.map(([t, y]) => [-t, y] as const) }];

/** A small round field (n sides). */
export const disc = (mat: string, t: number, y: number, r: number, n = 6): Field =>
  ({ mat, pts: Array.from({ length: n }, (_, i): Pt => [t + r * Math.cos(((i + 0.5) * 2 * Math.PI) / n), y + r * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]) });

/** A painted line of width `w` through the points: a field per segment. */
export function stroke(mat: string, pts: readonly Pt[], w: number): Field[] {
  return pts.slice(1).map((b, i) => {
    const a = pts[i]!;
    return { mat, pts: [[a[0], a[1] - w / 2], [b[0], b[1] - w / 2], [b[0], b[1] + w / 2], [a[0], a[1] + w / 2]] as Pt[] };
  });
}

// ---------------------------------------------------------------------------
// a cab's front as a skin

/** [height, value] pairs, ascending; the value between them is linear, the ends carried on. */
export type Knots = ReadonlyArray<readonly [number, number]>;
export function knotAt(k: Knots, y: number): number {
  let i = 0;
  while (i + 2 < k.length && y > k[i + 1]![0]) i++;
  const [a, b] = [k[i]!, k[i + 1]!];
  return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
}

/**
 * A cab's front, corners and sides by height, `u` metres back from the nose: the centre line, the
 * half width and where the corner has come round into the side; the sides run on to `back`. `t` is
 * the lateral metre on the flat front to `flat`, the quarter-ellipse corner over the next `corner`,
 * then the side over the last `SIDE_LENGTH` (sideT); a narrower height draws the whole front in.
 */
export interface CabFront { u: Knots; hw: Knots; round: Knots; back: number; bow: number; flat: number; corner: number; ys: readonly number[] }
const SIDE_LENGTH = 1.5;

/** `t` of the side's point at u and height y (on the right; negate it for the left). */
export function sideT(f: CabFront, u: number, y: number): number {
  const r = knotAt(f.round, y);
  return f.flat + f.corner + (SIDE_LENGTH * (u - r)) / (f.back - r);
}

export function cabFrontSkin(ox: number, f: CabFront): Skin {
  const side = f.flat + f.corner;
  const wide = Math.max(...f.hw.map((h) => h[1]));
  const right = [f.flat * 0.52, f.flat, side - (f.corner * 2) / 3, side - f.corner / 3, side, side + SIDE_LENGTH];
  const left = right.map((_, i) => -right[right.length - 1 - i]!);
  return {
    ts: [...left, 0, ...right],
    ys: f.ys,
    at: (t, y) => {
      const a = Math.abs(t);
      const hw = knotAt(f.hw, y);
      const flat = (f.flat * hw) / wide;
      const u0 = knotAt(f.u, y);
      const round = knotAt(f.round, y);
      let u = u0 + f.bow * (a / f.flat) ** 2;
      let z = (a * hw) / wide;
      if (a > side) {
        u = round + ((a - side) / SIDE_LENGTH) * (f.back - round);
        z = hw;
      } else if (a > f.flat) {
        const w = ((a - f.flat) / f.corner) * (Math.PI / 2);
        u = u0 + f.bow + (round - u0 - f.bow) * (1 - Math.cos(w));
        z = flat + (hw - flat) * Math.sin(w);
      }
      return [ox - u, y, Math.sign(t) * z];
    },
  };
}

/** Closes a cab front behind: a wall between its two rear edges. */
export function closeSkin(k: Kit, mat: string, s: Skin): void {
  const e = s.ts[s.ts.length - 1]!;
  for (let j = 0; j + 1 < s.ys.length; j++) k.m.quad(mat, s.at(-e, s.ys[j]!), s.at(e, s.ys[j]!), s.at(e, s.ys[j + 1]!), s.at(-e, s.ys[j + 1]!));
}

/** The flat cap over (or under) a cab front at height y. */
export function capSkin(k: Kit, mat: string, s: Skin, y: number, up: boolean): void {
  const n = s.ts.length;
  k.m.cap(mat, s.ts.map((_, i): [number, number] => {
    const p = s.at(s.ts[n - 1 - i]!, y);
    return [p[0], p[2]];
  }), y, up);
}

/** A thin convex marking laid `by` metres over a skin, one-sided and without edges: a shut line, a grille's hole. */
export function layOn(k: Kit, mat: string, s: Skin, pts: readonly Pt[], by = 0.004): void {
  const o = offsetSkin(s, by);
  const [t, y] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  const a = offsetSkin(s, 0).at(t, y);
  const b = offsetSkin(s, 1).at(t, y);
  const v = pts.map((p) => o.at(p[0], p[1]));
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < v.length; i++) tris.push(v[0]!, v[i]!, v[i + 1]!);
  k.m.facets(mat, tris, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
}

/** A marking of any extent laid `by` metres over a skin, following its bends, one-sided and without edges; the skin under it stays uncut. */
export function decal(k: Kit, mat: string, s: Skin, pts: readonly Pt[], by = 0.004): void {
  for (const x of pieces(offsetSkin(s, by), mat, [], pts)) {
    const v = x.pts.map(x.lift);
    for (let i = 1; i + 1 < v.length; i++) k.m.tri(mat, v[0]!, v[i + 1]!, v[i]!);
  }
}
