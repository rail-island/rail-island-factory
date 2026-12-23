// Curved, painted skins for a truck cab's front (docs/models/world-trucks-detail.md):
// a surface given by rows of heights and columns of a lateral parameter, painted by
// cutting its triangles along the exact edges of convex fields (a windscreen, a lamp, a
// grille), and raised panels that follow the same surface with closed edges (a grille's
// shelf, a bumper's hoop). Used by the Volvo FMX (worldTruckVolvoFmx.ts); nothing in it
// is that truck's own.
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

/** Draws a skin in `base`, the later fields over the earlier ones; one-sided, looking outwards. */
export function paintedSkin(k: Kit, s: Skin, base: string, fields: readonly Field[]): void {
  for (const { mat, pts, lift } of pieces(s, base, fields)) {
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
