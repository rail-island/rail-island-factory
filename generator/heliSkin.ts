// The painted skin of a helicopter drawn from its photographs (docs/models/world-aircraft.md): lofts
// of smooth half sections, drawn once with their paint - each face cut along the exact edges of the
// panes and stripes - and the decals that lie on them. The way the Mi-8 (mi8.ts) and the Bell 206
// (bell206.ts) are drawn, for any length: `skinKit(length)` places it nose at +X, the fuselage
// centred on x = 0. `d` is metres behind the nose, y above the ground, |z| off the centre line.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { fanTris, lerp, unit, type P2 } from "./airframeShapes.ts";
import { strokeText } from "./strokeFont.ts";

// --- curves and lofts ------------------------------------------------------------------------------

export type Knots = ReadonlyArray<readonly [number, number]>;

/** A smooth curve through the knots that never overshoots them (monotone cubic). */
export function curve(k: Knots, t: number): number {
  const n = k.length;
  if (t <= k[0]![0]) return k[0]![1];
  if (t >= k[n - 1]![0]) return k[n - 1]![1];
  const slope = (i: number): number => (k[i + 1]![1] - k[i]![1]) / (k[i + 1]![0] - k[i]![0]);
  const tangent = (i: number): number => {
    if (i === 0) return slope(0);
    if (i === n - 1) return slope(n - 2);
    const [a, b] = [slope(i - 1), slope(i)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let i = 0;
  while (t > k[i + 1]![0]) i++;
  const h = k[i + 1]![0] - k[i]![0];
  const u = (t - k[i]![0]) / h;
  const [u2, u3] = [u * u, u * u * u];
  return (2 * u3 - 3 * u2 + 1) * k[i]![1] + (u3 - 2 * u2 + u) * h * tangent(i) + (3 * u2 - 2 * u3) * k[i + 1]![1] + (u3 - u2) * h * tangent(i + 1);
}

/** The polyline through the knots, extended flat. */
export function line(k: Knots, t: number): number {
  if (t <= k[0]![0]) return k[0]![1];
  for (let i = 0; i + 1 < k.length; i++) if (t <= k[i + 1]![0]) return lerp(k[i]![1], k[i + 1]![1], (t - k[i]![0]) / (k[i + 1]![0] - k[i]![0]));
  return k[k.length - 1]![1];
}

export type Surface = (d: number, y: number) => number;
/** A body by its crown and keel on the centre line, its half width, the height of its widest point and its superellipse exponent. */
export interface Loft { top: Knots; bot: Knots; half: Knots; waist: Knots; square: Knots }

/** A loft's half section at d, from the crown (z = 0) down to the keel (z = 0): (z, y). */
export function halfSection(l: Loft, d: number, n: number): P2[] {
  const [top, bot, hw, cy, e] = [curve(l.top, d), curve(l.bot, d), curve(l.half, d), curve(l.waist, d), curve(l.square, d)];
  return Array.from({ length: n + 1 }, (_, k): P2 => {
    const t = Math.PI / 2 - (k / n) * Math.PI;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    const r = Math.pow(Math.pow(c, e) + Math.pow(Math.abs(s), e), -1 / e);
    return [k === 0 || k === n ? 0 : hw * r * c, cy + (s >= 0 ? top - cy : cy - bot) * r * s];
  });
}

/** The half width at (d, y) of a loft as drawn: on the flat faces between its stations, so that a decal lies on them. */
export function surface(l: Loft, ds: readonly number[], n: number): Surface {
  const secs = ds.map((d) => halfSection(l, d, n));
  return (d, y) => {
    let i = 0;
    while (i + 2 < ds.length && d > ds[i + 1]!) i++;
    const u = Math.min(1, Math.max(0, (d - ds[i]!) / (ds[i + 1]! - ds[i]!)));
    const at = (k: number): P2 => [lerp(secs[i]![k]![0], secs[i + 1]![k]![0], u), lerp(secs[i]![k]![1], secs[i + 1]![k]![1], u)];
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(k), at(k + 1)];
      if (y >= q[1]) return y >= p[1] ? p[0] : lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1]));
    }
    return 0;
  };
}

// --- exact paint: faces cut along the regions' edges --------------------------------------------------

/** A half space of (d, y, |z|): a d + b y + c |z| >= e. */
export type Half = readonly [a: number, b: number, c: number, e: number];
export interface Region { mat: string; d0: number; d1: number; halves: Half[] }

/** The half plane left of p -> q in (d, y) as drawn with d rising to the right (counter-clockwise outlines). */
export const edge = (p: P2, q: P2): Half => {
  const [a, b] = [p[1] - q[1], q[0] - p[0]];
  return [a, b, 0, a * p[0] + b * p[1]];
};
/** A convex outline in (d, y), either way round, as a region; `more` cuts it further. */
export function area(mat: string, pts: P2[], more: Half[] = []): Region {
  const turn = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const o = turn > 0 ? pts : [...pts].reverse();
  return { mat, d0: Math.min(...pts.map((p) => p[0])), d1: Math.max(...pts.map((p) => p[0])), halves: [...o.map((p, i) => edge(p, o[(i + 1) % o.length]!)), ...more] };
}
/** The band between two curves over the breaks `ds`. */
export const band = (mat: string, ds: number[], up: (d: number) => number, low: (d: number) => number): Region[] =>
  ds.slice(1).map((d1, i) => area(mat, [[ds[i]!, low(ds[i]!)], [d1, low(d1)], [d1, up(d1)], [ds[i]!, up(ds[i]!)]]));

export type Poly = Vec3[]; // points in (d, y, |z|)

export function cut(poly: Poly, [a, b, c, e]: Half): [Poly, Poly] {
  const v = poly.map((p) => { const s = a * p[0] + b * p[1] + c * p[2] - e; return Math.abs(s) < 1e-7 ? 0 : s; });
  if (v.every((s) => s >= 0)) return [poly, []];
  if (v.every((s) => s <= 0)) return [[], poly];
  const inside: Poly = [];
  const outside: Poly = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    const [p, q] = [poly[i]!, poly[j]!];
    if (v[i]! >= 0) inside.push(p);
    if (v[i]! <= 0) outside.push(p);
    if (v[i]! * v[j]! < 0) {
      const t = v[i]! / (v[i]! - v[j]!);
      const w: Vec3 = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
      inside.push(w);
      outside.push(w);
    }
  }
  return [inside, outside];
}

/** The half plane ahead of (or behind) the line p -> q in (d, y), moved off it by `off`. */
export const beside = (p: P2, q: P2, ahead: boolean, off: number): Half => { const [a, b, , e] = ahead ? edge(p, q) : edge(q, p); const l = Math.hypot(a, b); return [a / l, b / l, 0, e / l + off]; };

/** The material a point (d, y, |z|) takes. */
export function materialAt(regions: readonly Region[], base: string, p: Vec3): string {
  return regions.find((r) => p[0] >= r.d0 && p[0] <= r.d1 && r.halves.every(([a, b, c, e]) => a * p[0] + b * p[1] + c * p[2] >= e))?.mat ?? base;
}

/** The faces of a lofted half shell between half sections (z, y) at stations d (four-sided: cut, they make far fewer triangles). */
export function shell(st: ReadonlyArray<{ d: number; sec: P2[] }>): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < st.length; i++) {
    const [s, t] = [st[i]!, st[i + 1]!];
    const p = (q: { d: number; sec: P2[] }, k: number): Vec3 => [q.d, q.sec[k]![1], q.sec[k]![0]];
    for (let k = 0; k + 1 < s.sec.length; k++) out.push([p(s, k), p(t, k), p(t, k + 1), p(s, k + 1)]);
  }
  return out;
}

/** A convex quad with each corner rounded by `r` in `n` steps, counter-clockwise as given, moved in by `inset`. */
export function rounded(q: P2[], r: number, inset: number, n = 3): P2[] {
  const k = q.length;
  const lines = q.map((p, i): Half => { const [a, b, , e] = edge(p, q[(i + 1) % k]!); const l = Math.hypot(a, b); return [a / l, b / l, 0, e / l + inset]; });
  const meet = (s: Half, t: Half): P2 => { const det = s[0] * t[1] - t[0] * s[1]; return [(s[3] * t[1] - t[3] * s[1]) / det, (s[0] * t[3] - t[0] * s[3]) / det]; };
  const c = lines.map((l, i) => meet(lines[(i + k - 1) % k]!, l));
  return c.flatMap((p, i) => {
    const [a, b] = [c[(i + k - 1) % k]!, c[(i + 1) % k]!];
    const to = (t: P2): P2 => { const l = Math.hypot(t[0] - p[0], t[1] - p[1]); return [p[0] + ((t[0] - p[0]) / l) * r, p[1] + ((t[1] - p[1]) / l) * r]; };
    const [s, e] = [to(a), to(b)];
    return Array.from({ length: n + 1 }, (_, j): P2 => { const u = j / n; return [(1 - u) ** 2 * s[0] + 2 * u * (1 - u) * p[0] + u * u * e[0], (1 - u) ** 2 * s[1] + 2 * u * (1 - u) * p[1] + u * u * e[1]]; });
  });
}

/** The flat strip `w` wide along a polyline in (d, y). */
export const strip = (pts: P2[], w: number): P2[][] => pts.slice(1).map((q, i) => {
  const p = pts[i]!;
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [nd, ny] = [(-(q[1] - p[1]) / l) * w / 2, ((q[0] - p[0]) / l) * w / 2];
  return [[p[0] - nd, p[1] - ny], [q[0] - nd, q[1] - ny], [q[0] + nd, q[1] + ny], [p[0] + nd, p[1] + ny]];
});

/** `text` as the four corners of each stroke, from (0, 0) toward +u, characters `h` tall. */
export function letterStrokes(text: string, h: number, w: number, gap: number, bar: number): P2[][] {
  const flat = strokeText(text, 0, 0, h, w, gap, false, bar);
  return Array.from({ length: flat.length / 6 }, (_, i): P2[] => [flat[i * 6]!, flat[i * 6 + 1]!, flat[i * 6 + 2]!, flat[i * 6 + 5]!]);
}

/** Draws decals given in (d, y) `off` proud of a loft's side. */
export type Decal = (m: MeshBuilder, mat: string, polys: readonly P2[][], side: number, off: number) => void;

export interface SkinKit {
  /** The model's x of a position d behind the nose. */
  X: (d: number) => number;
  onSkin: (z: Surface, d: number, y: number, side: number, off: number) => Vec3;
  paint: (m: MeshBuilder, regions: readonly Region[], base: string, polys: readonly Poly[], side: number, out: (c: Vec3) => Vec3) => void;
  decals: (l: Loft, ds: readonly number[], n: number, z: Surface) => Decal;
}

/** The skin's drawing in the frame of a helicopter `length` long. */
export function skinKit(length: number): SkinKit {
  const X = (d: number): number => length / 2 - d;

  /** The point of a side surface at (d, y) on `side`, `off` proud of it along its normal. */
  function onSkin(z: Surface, d: number, y: number, side: number, off: number): Vec3 {
    const h = 0.01;
    const n = unit([(z(d + h, y) - z(d - h, y)) / (2 * h), -(z(d, y + h) - z(d, y - h)) / (2 * h), 1]);
    return [X(d) + n[0] * off, y + n[1] * off, side * (z(d, y) + n[2] * off)];
  }

  /** Draws polygons given in (d, y, |z|) on `side`, each piece in the first region that holds it, else in `base`; `out` is roughly outward. */
  function paint(m: MeshBuilder, regions: readonly Region[], base: string, polys: readonly Poly[], side: number, out: (c: Vec3) => Vec3): void {
    for (const poly of polys) {
      if (poly.length < 3) continue;
      const c = [0, 1, 2].map((k) => poly.reduce((s, p) => s + p[k]!, 0) / poly.length) as Vec3;
      const o = out(c);
      const normal: Vec3 = [-o[0], o[1], side * o[2]];
      const emit = (mat: string, p: Poly): void => m.facets(mat, fanTris(p.map(([d, y, z]): Vec3 => [X(d), y, side * z])), normal);
      const [lo, hi] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0]))];
      let rest: Poly[] = [poly];
      for (const r of regions) {
        if (r.d1 <= lo || r.d0 >= hi) continue;
        const next: Poly[] = [];
        for (const piece of rest) {
          let held = piece;
          const left: Poly[] = [];
          for (const h of r.halves) {
            const [i, x] = cut(held, h);
            if (x.length >= 3) left.push(x);
            held = i;
            if (held.length < 3) break;
          }
          if (held.length < 3) next.push(piece);
          else { emit(r.mat, held); next.push(...left); }
        }
        rest = next;
      }
      for (const p of rest) emit(base, p);
    }
  }

  /** Decals given in (d, y) `off` proud of a loft's side: cut along the edges of its flat faces, they never sink into it. */
  function decals(l: Loft, ds: readonly number[], n: number, z: Surface): Decal {
    const secs = ds.map((d) => halfSection(l, d, n));
    const cells = ds.slice(1).map((d1, i) => Array.from({ length: n }, (_, k) => {
      const [a, b] = [secs[i]!, secs[i + 1]!];
      return area("", [[ds[i]!, a[k + 1]![1]], [d1, b[k + 1]![1]], [d1, b[k]![1]], [ds[i]!, a[k]![1]]]);
    })).flat();
    return (m, mat, polys, side, off) => {
      for (const poly of polys) for (const cell of cells) {
        if (Math.max(...poly.map((p) => p[0])) <= cell.d0 || Math.min(...poly.map((p) => p[0])) >= cell.d1) continue;
        let held: Poly = poly.map(([d, y]): Vec3 => [d, y, 0]);
        for (const h of cell.halves) if (held.length >= 3) held = cut(held, h)[0];
        if (held.length < 3) continue;
        m.facets(mat, fanTris(held.map(([d, y]) => onSkin(z, d, y, side, off))), [0, 0, side]);
      }
    };
  }

  return { X, onSkin, paint, decals };
}
