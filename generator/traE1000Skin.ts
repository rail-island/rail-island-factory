// The E1000's body section, the skin of its nose as a grid of triangles, and the paint, openings and
// lines laid on that skin. d is metres behind the front coupling plane plus 0.03 (the nose's skin
// starts at d 0.43), y metres above the rail, z across. Used by traE1000Nose.ts and traE1000Loco.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { triangulate } from "./cdLogo.ts";
import { areaOf, cells, clip, type At, type Tri } from "./traTemu2000Skin.ts";

/** The nose meets the straight body here, at the edge of the smooth dome over the cab. */
export const NOSE_JOIN = 4.4;
/** The body's half width by height, hem to crown. */
export const HALF: Pt[] = [[0.9, 1.355], [0.98, 1.395], [1.12, 1.43], [1.4, 1.4425], [2.9, 1.4425], [3.15, 1.425], [3.3, 1.375], [3.42, 1.29], [3.55, 1.13], [3.67, 0.91], [3.77, 0.65], [3.85, 0.36], [3.88, 0]];

export const at = (t: readonly Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) { const [a, u] = t[i - 1]!, [b, v] = t[i]!; if (y <= b) return u + ((v - u) * (y - a)) / (b - a); }
  return t[t.length - 1]![1];
};
/** A smooth (monotone cubic) curve through a table, read at y. */
function smooth(t: readonly Pt[], y: number): number {
  const n = t.length;
  if (y <= t[0]![0]) return t[0]![1];
  if (y >= t[n - 1]![0]) return t[n - 1]![1];
  let i = 0;
  while (y > t[i + 1]![0]) i++;
  const slope = (k: number): number => (t[k + 1]![1] - t[k]![1]) / (t[k + 1]![0] - t[k]![0]);
  const tangent = (k: number): number => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const a = slope(k - 1), b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = t[i + 1]![0] - t[i]![0], s = (y - t[i]![0]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * t[i]![1] + (s3 - 2 * s2 + s) * h * tangent(i) + (3 * s2 - 2 * s3) * t[i + 1]![1] + (s3 - s2) * h * tangent(i + 1);
}

/** The middle line [y, d] of the nose, and how far behind it its elliptic corner meets the side [y, depth]. */
const MIDDLE: Pt[] = [[0.24, 0.66], [0.42, 0.54], [0.6, 0.47], [0.82, 0.435], [1.03, 0.45], [1.28, 0.5], [1.48, 0.58], [1.77, 0.86], [2.05, 1.2], [2.38, 1.6], [3.02, 2.15], [3.26, 2.4], [3.46, 2.68], [3.58, 2.9], [3.69, 3.17], [3.78, 3.48], [3.85, 3.86], [3.88, 4.36]];
const CORNER: Pt[] = [[0.24, 0.57], [0.42, 0.7], [0.78, 0.8], [1.7, 0.8], [2.05, 0.72], [2.38, 0.62], [3.02, 0.62], [3.3, 0.8], [3.58, 0.95], [3.69, 0.9], [3.78, 0.75], [3.85, 0.45], [3.88, 0.02]];
export const middleAt = (y: number): number => smooth(MIDDLE, y);
export const cornerAt = (y: number): number => smooth(CORNER, y);

/** The skirt below the lip: its half width and its raked rear edge by height. */
const SKIRT_HALF: Pt[] = [[0.24, 1.08], [0.3, 1.15], [0.42, 1.23], [0.6, 1.295], [0.76, 1.325], [0.9, 1.335]];
const SKIRT_REAR: Pt[] = [[0.24, 1.6], [0.3, 1.69], [0.42, 1.775], [0.6, 1.835], [0.76, 1.88], [0.9, 1.93]];
const SKIRT_ROWS = [0.24, 0.3, 0.42, 0.6, 0.76, 0.9] as const;
const ROWS = [0.9, 0.98, 1.05, 1.12, 1.4, 1.52, 1.64, 1.77, 1.9, 2.05, 2.21, 2.38, 2.65, 2.9, 3.02, 3.15, 3.3, 3.42, 3.48, 3.55, 3.61, 3.67, 3.72, 3.77, 3.81, 3.85, 3.88] as const;
/** The angles round the corner, close where the front turns into the side. */
const TURN = [0, 11, 22, 33, 43, 52, 60, 68, 76, 83, 90] as const;

const contour = (y: number, w: number, rear: number): Vec3[] => {
  const c = middleAt(y), depth = Math.min(cornerAt(y), rear - c - 0.01);
  const row = TURN.map((deg): Vec3 => { const a = (deg * Math.PI) / 180; return [c + depth * (1 - Math.cos(a)), y, deg === 90 ? w : w * Math.sin(a)]; });
  row.push([rear, y, w]);
  return row;
};
const UPPER = ROWS.map((y) => contour(y, at(HALF, y), NOSE_JOIN));
const LOWER = SKIRT_ROWS.map((y) => contour(y, at(SKIRT_HALF, y), at(SKIRT_REAR, y)));

/** One half (z over 0) of the nose's skin, front, side and dome, in the silver it is painted, and of the skirt under it. */
export const upperSkin = (mat: string): Tri[] => cells(UPPER, () => mat);
export const skirtSkin = (mat: string): Tri[] => cells(LOWER, () => mat);

/** What closes the nose below and behind: the lip over the skirt, the skirt's foot and rear edge, the floor behind it. */
export function closeNose(m: MeshBuilder, X: At, e: number, lip: string, dark: string): void {
  const top = LOWER[LOWER.length - 1]!, hem = UPPER[0]!, foot = LOWER[0]!;
  for (const s of [1, -1]) {
    const P = (p: Vec3): Vec3 => [X(p[0]), p[1], s * p[2]];
    // the lip: from the hem's front and corner in to the skirt's top edge
    const under: Vec3[] = [];
    const hemAt = (j: number): Vec3 => (j < hem.length - 1 ? hem[j]! : [top[j]![0], 0.9, at(HALF, 0.9)]);
    for (let j = 1; j + 1 < top.length; j++) under.push(P(hemAt(j)), P(top[j]!), P(top[j + 1]!), P(hemAt(j)), P(top[j + 1]!), P(hemAt(j + 1)));
    m.facets(lip, under, [0, -1, 0]);
    // the skirt's foot, closed from the middle line out
    const sole: Vec3[] = [];
    for (let j = 0; j + 1 < foot.length; j++) { const a = foot[j]!, b = foot[j + 1]!, rear = foot[foot.length - 1]![0]; sole.push(P(a), P(b), [X(rear), a[1], s * b[2]], P(a), [X(rear), a[1], s * b[2]], [X(rear), a[1], s * a[2]]); }
    m.facets(dark, sole, [0, -1, 0]);
    // its rear, from the raked edge in to the middle
    const back: Vec3[] = [];
    for (let i = 0; i + 1 < LOWER.length; i++) { const a = LOWER[i]![foot.length - 1]!, b = LOWER[i + 1]![foot.length - 1]!; back.push(P(a), P(b), [X(b[0]), b[1], 0], P(a), [X(b[0]), b[1], 0], [X(a[0]), a[1], 0]); }
    m.facets(dark, back, [-e, 0, 0]);
    const rear = top[top.length - 1]![0], w = at(HALF, 0.9);
    m.facets(dark, [[X(rear), 0.9, 0], [X(rear), 0.9, s * w], [X(NOSE_JOIN), 0.9, s * w], [X(rear), 0.9, 0], [X(NOSE_JOIN), 0.9, s * w], [X(NOSE_JOIN), 0.9, 0]], [0, -1, 0]);
  }
}

// ---------------------------------------------------------------------------
// paint

/** How a shape's points name places on the skin: from ahead as [z, y], from the side as [d, y], or round the corner as [u, y], u the way across plus the way back. */
export type View = "ahead" | "side" | "round";
const flatOf = (p: Vec3, v: View): Pt => (v === "ahead" ? [p[2], p[1]] : v === "side" ? [p[0], p[1]] : [p[2] + p[0] - middleAt(p[1]), p[1]]);

/** The width of the nose at y. */
const widthAt = (y: number): number => at(HALF, y);
/** A place seen from ahead, and one measured along the side, as [u, y]. */
export const fromAhead = (z: number, y: number): Pt => { const k = Math.min(1, z / widthAt(y)); return [z + cornerAt(y) * (1 - Math.sqrt(1 - k * k)), y]; };
export const fromSide = (d: number, y: number): Pt => {
  const back = d - middleAt(y), k = back / cornerAt(y);
  return k >= 1 ? [widthAt(y) + back, y] : [widthAt(y) * Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k))) + back, y];
};

/** A flat polygon's corner on the skin: its place and the skin's normal there. */
interface Spot { p: Vec3; n: Vec3 }
const mix = (a: Vec3, b: Vec3, c: Vec3, i: number, j: number, k: number): Vec3 => [a[0] * i + b[0] * j + c[0] * k, a[1] * i + b[1] * j + c[1] * k, a[2] * i + b[2] * j + c[2] * k];
const spot = (t: Tri, flat: readonly Pt[], whole: number, q: Pt): Spot => {
  const k1 = areaOf([flat[0]!, q, flat[2]!]) / whole, k2 = areaOf([flat[0]!, flat[1]!, q]) / whole, k0 = 1 - k1 - k2;
  return { p: mix(t.p[0]!, t.p[1]!, t.p[2]!, k0, k1, k2), n: mix(t.at[0]!, t.at[1]!, t.at[2]!, k0, k1, k2) };
};
const apart = (a: readonly Pt[], b: readonly Pt[]): boolean => {
  for (const k of [0, 1]) if (Math.max(...a.map((p) => p[k]!)) <= Math.min(...b.map((p) => p[k]!)) + 1e-7 || Math.min(...a.map((p) => p[k]!)) >= Math.max(...b.map((p) => p[k]!)) - 1e-7) return true;
  return false;
};
const inside = (poly: readonly Pt[], by: readonly Pt[]): Pt[] => {
  let q: Pt[] = poly.map((p) => p);
  for (let k = 0; k < by.length && q.length > 2; k++) q = clip(q, by[k]!, by[(k + 1) % by.length]!);
  return q.length > 2 && Math.abs(areaOf(q)) > 1e-7 ? q : [];
};
const wound = (p: readonly Pt[]): Pt[] => (areaOf(p) > 0 ? p.map((q) => q) : p.map((q) => q).reverse());

/** Convex pieces of any simple outline. */
export function pieces(outline: readonly Pt[]): Pt[][] {
  const p = wound(outline), t = triangulate(p), out: Pt[][] = [];
  for (let i = 0; i + 2 < t.length; i += 3) out.push([p[t[i]!]!, p[t[i + 1]!]!, p[t[i + 2]!]!]);
  return out;
}

/**
 * The half-skin with an outline painted on it: a triangle wholly inside it takes the colour, one it
 * crosses is left and the part inside laid `proud` over it on side s (the outlines in convex pieces).
 */
export function tint(m: MeshBuilder, X: At, e: number, skin: readonly Tri[], s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, view: View): Tri[] {
  return skin.map((t): Tri => {
    const flat = t.p.map((p) => flatOf(p, view)), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-7) return t;
    const own = wound(flat), cut: Pt[][] = [];
    let covered = 0;
    for (const poly of polys) {
      if (apart(poly, own)) continue;
      const q = inside(poly, own);
      if (q.length) { cut.push(q); covered += Math.abs(areaOf(q)); }
    }
    if (!cut.length) return t;
    if (covered > Math.abs(whole) * 0.9995) return { mat, p: t.p, n: t.n, at: t.at };
    for (const q of cut) stick(m, X, e, t, flat, whole, s, mat, q, proud);
    return t;
  });
}
/** The half-skin with an outline set into it: a triangle the outline crosses is divided along it, so no step shows at the paint's edge. */
export function inlay(skin: readonly Tri[], mat: string, polys: ReadonlyArray<readonly Pt[]>, view: View): Tri[] {
  const out: Tri[] = [];
  for (const t of skin) {
    const flat = t.p.map((p) => flatOf(p, view)), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-7) { out.push(t); continue; }
    const piece = (colour: string, q: readonly Pt[]): void => {
      const c = q.map((v) => spot(t, flat, whole, v));
      for (let i = 1; i + 1 < c.length; i++) if (Math.abs(areaOf([q[0]!, q[i]!, q[i + 1]!])) > 1e-7) out.push({ mat: colour, p: [c[0]!.p, c[i]!.p, c[i + 1]!.p], n: t.n, at: [c[0]!.n, c[i]!.n, c[i + 1]!.n] });
    };
    const own = wound(flat), cut = polys.filter((p) => !apart(p, own)).map((p) => inside(p, own)).filter((q) => q.length > 0);
    const covered = cut.reduce((sum, q) => sum + Math.abs(areaOf(q)), 0);
    if (covered < Math.abs(whole) * 5e-4) { out.push(t); continue; }
    if (covered > Math.abs(whole) * 0.9995) { out.push({ mat, p: t.p, n: t.n, at: t.at }); continue; }
    let rest: Pt[][] = [own];
    for (const q of cut) {
      const w = wound(q), left: Pt[][] = [];
      piece(mat, w);
      for (const r of rest) {
        let core = r;
        for (let k = 0; k < w.length && core.length > 2; k++) {
          const a = w[k]!, b = w[(k + 1) % w.length]!, off = clip(core, b, a);
          if (off.length > 2 && Math.abs(areaOf(off)) > 1e-7) left.push(off);
          core = clip(core, a, b);
        }
      }
      rest = left;
    }
    for (const r of rest) piece(t.mat, r);
  }
  return out;
}
/** One flat convex polygon inside the triangle t, drawn `proud` over it. */
function stick(m: MeshBuilder, X: At, e: number, t: Tri, flat: readonly Pt[], whole: number, s: number, mat: string, q: readonly Pt[], proud: number): void {
  const up = q.map((c): Vec3 => { const o = spot(t, flat, whole, c); return [X(o.p[0] + o.n[0] * proud), o.p[1] + o.n[1] * proud, s * (o.p[2] + o.n[2] * proud)]; });
  const pts: Vec3[] = [];
  for (let k = 1; k + 1 < up.length; k++) if (Math.abs(areaOf([q[0]!, q[k]!, q[k + 1]!])) > 1e-7) pts.push(up[0]!, up[k]!, up[k + 1]!);
  if (pts.length) m.facets(mat, pts, [-e * t.n[0], t.n[1], s * t.n[2]]);
}
/** Convex polygons laid `proud` over the half-skin on side s; seen from ahead those over the middle line reach the other side too. */
export function lay(m: MeshBuilder, X: At, e: number, skin: readonly Tri[], s: number, mat: string, polys: ReadonlyArray<readonly Pt[]>, proud: number, view: View): void {
  for (const half of view === "ahead" ? [1, -1] : [1]) for (const t of skin) {
    const flat = t.p.map((p): Pt => { const f = flatOf(p, view); return [half * f[0], f[1]]; }), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-7) continue;
    const own = wound(flat);
    for (const poly of polys) {
      if (apart(poly, own)) continue;
      const q = inside(poly, own);
      if (q.length) stick(m, X, e, t, flat, whole, s * half, mat, q, proud);
    }
  }
}

/** The half-skin with a convex hole cut in it, seen from ahead, and the hole's edge on the skin as pairs of points. */
export function pierce(skin: readonly Tri[], outline: readonly Pt[]): { skin: Tri[]; edge: Array<[Vec3, Vec3]> } {
  const hole = wound(outline), out: Tri[] = [], edge: Array<[Vec3, Vec3]> = [];
  for (const t of skin) {
    const flat = t.p.map((p) => flatOf(p, "ahead")), whole = areaOf(flat);
    if (Math.abs(whole) < 1e-7 || apart(hole, flat) || !inside(flat, hole).length) { out.push(t); continue; }
    let rest: Pt[] = wound(flat);
    for (let k = 0; k < hole.length && rest.length > 2; k++) {
      const a = hole[k]!, b = hole[(k + 1) % hole.length]!;
      // what lies outside this side of the hole stays
      const off = clip(rest, b, a);
      if (off.length > 2 && Math.abs(areaOf(off)) > 1e-8) {
        const c = off.map((q) => spot(t, flat, whole, q));
        for (let i = 1; i + 1 < c.length; i++) if (Math.abs(areaOf([off[0]!, off[i]!, off[i + 1]!])) > 1e-8) out.push({ mat: t.mat, p: [c[0]!.p, c[i]!.p, c[i + 1]!.p], n: t.n, at: [c[0]!.n, c[i]!.n, c[i + 1]!.n] });
      }
      rest = clip(rest, a, b);
    }
    // the hole's own edge inside this triangle
    if (rest.length > 2) for (let i = 0; i < rest.length; i++) {
      const p = rest[i]!, q = rest[(i + 1) % rest.length]!;
      for (let k = 0; k < hole.length; k++) {
        const a = hole[k]!, b = hole[(k + 1) % hole.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const far = (r: Pt): number => Math.abs((b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0])) / l;
        if (far(p) < 1e-6 && far(q) < 1e-6 && Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-6) { edge.push([spot(t, flat, whole, p).p, spot(t, flat, whole, q).p]); break; }
      }
    }
  }
  return { skin: out, edge };
}

/** A line of width w along points, as convex pieces with mitred joints. */
export function ribbon(pts: readonly Pt[], w: number, closed = false): Pt[][] {
  const n = pts.length, out: Pt[][] = [];
  const side = (i: number): [Pt, Pt] => {
    const p = pts[i]!, a = closed ? pts[(i + n - 1) % n]! : pts[Math.max(0, i - 1)]!, b = closed ? pts[(i + 1) % n]! : pts[Math.min(n - 1, i + 1)]!;
    const u1: Pt = [p[0] - a[0], p[1] - a[1]], u2: Pt = [b[0] - p[0], b[1] - p[1]];
    const l1 = Math.hypot(u1[0], u1[1]), l2 = Math.hypot(u2[0], u2[1]);
    const n1: Pt = l1 > 0 ? [-u1[1] / l1, u1[0] / l1] : [-u2[1] / l2, u2[0] / l2], n2: Pt = l2 > 0 ? [-u2[1] / l2, u2[0] / l2] : n1;
    const k = (w / 2) / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]), o: Pt = [(n1[0] + n2[0]) * k, (n1[1] + n2[1]) * k];
    return [[p[0] + o[0], p[1] + o[1]], [p[0] - o[0], p[1] - o[1]]];
  };
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
    const [a, b] = side(i), [c, d] = side((i + 1) % n);
    out.push(wound([a, b, d, c]));
  }
  return out;
}
/** A box with corners of radius r. */
export function rounded(u0: number, u1: number, v0: number, v1: number, r: number, n = 3): Pt[] {
  const out: Pt[] = [];
  for (const [u, v, a] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]] as const) for (let i = 0; i <= n; i++) { const t = ((a + (90 * i) / n) * Math.PI) / 180; out.push([u + r * Math.cos(t), v + r * Math.sin(t)]); }
  return out;
}
/** An outline's corners cut round, r back along each side. */
export function softened(p: readonly Pt[], r: number, n = 3): Pt[] {
  return p.flatMap((b, i): Pt[] => {
    const a = p[(i + p.length - 1) % p.length]!, c = p[(i + 1) % p.length]!;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const q = Math.min(r, la * 0.45, lc * 0.45);
    const s: Pt = [b[0] + ((a[0] - b[0]) * q) / la, b[1] + ((a[1] - b[1]) * q) / la], t: Pt = [b[0] + ((c[0] - b[0]) * q) / lc, b[1] + ((c[1] - b[1]) * q) / lc];
    return Array.from({ length: n + 1 }, (_, k): Pt => { const f = k / n, g = 1 - f; return [g * g * s[0] + 2 * f * g * b[0] + f * f * t[0], g * g * s[1] + 2 * f * g * b[1] + f * f * t[1]]; });
  });
}
/** An outline drawn in by w. */
export function inset(p: readonly Pt[], w: number): Pt[] {
  const c = wound(p), n = c.length;
  return c.map((b, i): Pt => {
    const a = c[(i + n - 1) % n]!, d = c[(i + 1) % n]!;
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(d[0] - b[0], d[1] - b[1]);
    const n1: Pt = [-(b[1] - a[1]) / l1, (b[0] - a[0]) / l1], n2: Pt = [-(d[1] - b[1]) / l2, (d[0] - b[0]) / l2];
    const k = w / Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [b[0] + (n1[0] + n2[0]) * k, b[1] + (n1[1] + n2[1]) * k];
  });
}
