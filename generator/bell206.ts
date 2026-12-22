// The Bell 206B JetRanger (docs/models/world-aircraft.md), drawn from its three-view
// drawing and photographs (assets/bell-206/SOURCES.md): one lofted skin from the nose
// to the tail cone, painted by cutting its triangles along the exact edges of the
// glazing and the livery's stripes; the engine cowling with the mast fairing on the
// roof; the chevron fin on the boom's starboard side; the teetering two-blade rotor.
//
// Measured on the drawing's side view (149 px/m, the fuselage 9.5 m) and on N503W's
// side photograph (93.2 px/m); `d` is metres behind the nose tip, y above the ground:
//   roof 1.92, belly 0.52, nose tip 0.94, windscreen foot d 0.5 and head d 1.55;
//   cowling from d 1.6, flat top 2.46 from d 2.98 to 4.45, down to the boom at d 5.45;
//   boom 0.39 m deep at its root, 0.27 at its end; fin from 1.13 to 3.23 m, d 8.75 to 9.60;
//   mast d 2.80, hub top 3.27; tail rotor d 9.02, r 0.83; skids d 0.93 to 3.71.
// The published height (2.91 m) is less than every photograph and the drawing show with
// the hub on the mast (3.2 to 3.3 m): the model follows the pictures.
//
// Axes as the rotor kit's: nose at +X, +Y up, the skids on y = 0, port is -Z.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { airframePalette } from "./airframeKit.ts";
import { ccw, circle, cross3, fanTris, lerp, plate, rod, splitLong, sub3, unit, wing, type P2 } from "./airframeShapes.ts";
import { airLod, lodBar } from "./lodAir.ts";
import { LOD_GLASS, lodPolygon } from "./lodKit.ts";
import { blurDisc, lodBlurDisc, spinClip, type DroopNode } from "./propellers.ts";
import { ROTOR_PERIOD, type RotorSpec } from "./rotorKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const LENGTH = 9.5;
const X = (d: number): number => LENGTH / 2 - d;
const MAST_D = 2.8;
const ROTOR_Y = 3.12;
const TAIL_HUB: Vec3 = [X(9.02), 2.1, -0.36];

// --- the skin ------------------------------------------------------------------------------

type Knots = ReadonlyArray<readonly [number, number]>;

/** A smooth curve through the knots that never overshoots them (monotone cubic). */
function curve(k: Knots, t: number): number {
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
function line(k: Knots, t: number): number {
  if (t <= k[0]![0]) return k[0]![1];
  for (let i = 0; i + 1 < k.length; i++) if (t <= k[i + 1]![0]) return lerp(k[i]![1], k[i + 1]![1], (t - k[i]![0]) / (k[i + 1]![0] - k[i]![0]));
  return k[k.length - 1]![1];
}

const CROWN: Knots = [[0, 0.95], [0.04, 1.01], [0.21, 1.12], [0.47, 1.215], [0.52, 1.25], [0.8, 1.52], [1.0, 1.7], [1.22, 1.84], [1.62, 1.916], [2.0, 1.92], [5.2, 1.92], [5.45, 1.91], [8.74, 2.1], [9.0, 2.12], [9.25, 2.1], [9.5, 2.04]];
const KEEL: Knots = [[0, 0.93], [0.04, 0.87], [0.12, 0.8], [0.28, 0.69], [0.55, 0.594], [0.886, 0.547], [1.15, 0.52], [3.17, 0.53], [3.7, 0.614], [4.3, 0.73], [4.85, 0.85], [5.03, 0.96], [5.23, 1.23], [5.45, 1.52], [5.65, 1.545], [8.74, 1.835], [9.0, 1.88], [9.25, 1.94], [9.5, 2.0]];
const HALF: Knots = [[0, 0.01], [0.04, 0.17], [0.12, 0.29], [0.28, 0.43], [0.5, 0.545], [0.8, 0.63], [1.15, 0.665], [1.6, 0.67], [3.2, 0.67], [3.9, 0.59], [4.6, 0.44], [5.03, 0.33], [5.45, 0.215], [5.65, 0.205], [8.74, 0.11], [9.25, 0.075], [9.5, 0.015]];
/** The height of the section's widest point. */
const WAIST: Knots = [[0, 0.94], [0.5, 0.98], [1.2, 1.15], [3.3, 1.17], [4.3, 1.27], [4.85, 1.42], [5.2, 1.58], [5.45, 1.715], [8.74, 1.97], [9.5, 2.02]];
/** The section's superellipse exponent: round at the nose, a rounded box at the cabin. */
const SQUARE: Knots = [[0, 2], [0.5, 2.4], [1.2, 3], [1.6, 3.3], [3.3, 3.3], [4.6, 2.8], [5.45, 2.5], [8.74, 2.2]];

const STATIONS = [0.008, 0.04, 0.09, 0.16, 0.26, 0.38, 0.5, 0.62, 0.78, 0.95, 1.15, 1.35, 1.6, 2.0, 2.6, 3.265, 3.62, 3.98, 4.34, 4.7, 4.9, 5.05, 5.2, 5.33, 5.45, 5.65, 7.2, 8.4, 8.74, 9.05, 9.3, 9.45];
/** Section points from the crown's centre line to the keel's. */
const HALF_SIDES = 18;

/** The skin's half section at d, from the crown (z = 0) down to the keel (z = 0): (z, y). */
function halfSection(d: number, n = HALF_SIDES): P2[] {
  const [top, bot, hw, cy, e] = [curve(CROWN, d), curve(KEEL, d), curve(HALF, d), curve(WAIST, d), curve(SQUARE, d)];
  return Array.from({ length: n + 1 }, (_, k): P2 => {
    const t = Math.PI / 2 - (k / n) * Math.PI;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    const r = Math.pow(Math.pow(c, e) + Math.pow(Math.abs(s), e), -1 / e);
    return [k === 0 || k === n ? 0 : hw * r * c, cy + (s >= 0 ? top - cy : cy - bot) * r * s];
  });
}

/** The skin's half width at (d, y). */
function skinZ(d: number, y: number): number {
  const [top, bot, hw, cy, e] = [curve(CROWN, d), curve(KEEL, d), curve(HALF, d), curve(WAIST, d), curve(SQUARE, d)];
  const v = Math.min(1, Math.abs(y - cy) / (y >= cy ? top - cy : cy - bot));
  return hw * Math.pow(1 - Math.pow(v, e), 1 / e);
}

type Surface = (d: number, y: number) => number;

/** The point of a side surface at (d, y) on `side`, `off` proud of it along its normal. */
function onSkin(z: Surface, d: number, y: number, side: number, off: number): Vec3 {
  const h = 0.01;
  const n = unit([(z(d + h, y) - z(d - h, y)) / (2 * h), -(z(d, y + h) - z(d, y - h)) / (2 * h), 1]);
  return [X(d) + n[0] * off, y + n[1] * off, side * (z(d, y) + n[2] * off)];
}

// --- exact paint: triangles cut along the regions' edges --------------------------------------

/** A half space of (d, y, |z|): a d + b y + c |z| >= e. */
type Half = readonly [a: number, b: number, c: number, e: number];
interface Region { mat: string; d0: number; d1: number; halves: Half[] }

/** The half plane left of p -> q in (d, y) as drawn with d rising to the right (counter-clockwise outlines). */
const edge = (p: P2, q: P2): Half => {
  const [a, b] = [p[1] - q[1], q[0] - p[0]];
  return [a, b, 0, a * p[0] + b * p[1]];
};
/** A convex outline in (d, y), either way round, as a region; `more` cuts it further. */
function area(mat: string, pts: P2[], more: Half[] = []): Region {
  const turn = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const o = turn > 0 ? pts : [...pts].reverse();
  return { mat, d0: Math.min(...pts.map((p) => p[0])), d1: Math.max(...pts.map((p) => p[0])), halves: [...o.map((p, i) => edge(p, o[(i + 1) % o.length]!)), ...more] };
}
/** The band between two curves over the breaks `ds`. */
const band = (mat: string, ds: number[], up: (d: number) => number, low: (d: number) => number): Region[] =>
  ds.slice(1).map((d1, i) => area(mat, [[ds[i]!, low(ds[i]!)], [d1, low(d1)], [d1, up(d1)], [ds[i]!, up(ds[i]!)]]));

type Poly = Vec3[]; // points in (d, y, |z|)

function cut(poly: Poly, [a, b, c, e]: Half): [Poly, Poly] {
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

/** The material a point (d, y, |z|) takes. */
function materialAt(regions: readonly Region[], base: string, p: Vec3): string {
  return regions.find((r) => p[0] >= r.d0 && p[0] <= r.d1 && r.halves.every(([a, b, c, e]) => a * p[0] + b * p[1] + c * p[2] >= e))?.mat ?? base;
}

/** The faces of a lofted half shell between half sections (z, y) at stations d (four-sided: cut, they make far fewer triangles). */
function shell(st: ReadonlyArray<{ d: number; sec: P2[] }>): Poly[] {
  const out: Poly[] = [];
  for (let i = 0; i + 1 < st.length; i++) {
    const [s, t] = [st[i]!, st[i + 1]!];
    const p = (q: { d: number; sec: P2[] }, k: number): Vec3 => [q.d, q.sec[k]![1], q.sec[k]![0]];
    for (let k = 0; k + 1 < s.sec.length; k++) out.push([p(s, k), p(t, k), p(t, k + 1), p(s, k + 1)]);
  }
  return out;
}

// --- the glazing (N503W's side photograph, the drawing's front view) --------------------------

/** The windscreen: above its foot line, ahead of the door post, either side of the centre post. */
const SCREEN = area("glass", [[0.46, 1.225], [1.02, 1.05], [1.12, 1.045], [1.19, 1.1], [1.49, 1.7], [1.53, 1.82], [1.54, 2.1], [0.46, 2.1]], [[0, 0, 1, 0.03]]);
/** The tinted panes in the roof over the front seats. */
const ROOF_PANE = area("glass", [[1.68, 1.8], [2.2, 1.8], [2.2, 2.1], [1.68, 2.1]], [[0, 0, 1, 0.42 / 2 + 0.03], [0, 0, -1, -0.52]]);
/** The chin windows, either side of the nose's centre strip with the landing light. */
const CHIN = area("glass", [[0.012, 0.87], [0.05, 0.7], [0.3, 0.535], [0.8, 0.535], [0.775, 0.835]], [[0, 0, 1, 0.07]]);
const FRONT_WINDOW: P2[] = [[1.41, 1.12], [1.92, 1.12], [2.04, 1.76], [1.66, 1.76]];
const REAR_WINDOW: P2[] = [[2.2, 1.12], [2.93, 1.12], [3.04, 1.76], [2.29, 1.76]];
const FRAME = 0.05;
const DOORS: P2[][] = [
  [[1.2, 0.68], [2.06, 0.66], [2.2, 1.81], [1.64, 1.81], [1.2, 1.0]],
  [[2.12, 0.66], [2.98, 0.68], [3.1, 0.8], [3.2, 1.81], [2.26, 1.81]],
];

/** A convex quad with each corner rounded by `r` in `n` steps, counter-clockwise as given, moved in by `inset`. */
function rounded(q: P2[], r: number, inset: number, n = 3): P2[] {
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

/** A raised window frame: its face and its outer and inner walls. */
function windowFrame(m: MeshBuilder, mat: string, q: P2[], side: number): void {
  const [outer, inner] = [rounded(q, 0.09, -FRAME / 2), rounded(q, 0.06, FRAME / 2)];
  const c: P2 = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length];
  const at = (p: P2, off: number): Vec3 => onSkin(skinZ, p[0], p[1], side, off);
  outer.forEach((o0, i) => {
    const j = (i + 1) % outer.length;
    const [o1, i0, i1] = [outer[j]!, inner[i]!, inner[j]!];
    const quad = (a: Vec3, b: Vec3, d: Vec3, e: Vec3, n: Vec3): void => m.facets(mat, [a, b, d, a, d, e], n);
    quad(at(o0, 0.022), at(o1, 0.022), at(i1, 0.022), at(i0, 0.022), [0, 0, side]);
    quad(at(o0, 0.022), at(o1, 0.022), at(o1, -0.01), at(o0, -0.01), [-(o0[0] - c[0]), o0[1] - c[1], 0]);
    quad(at(i0, 0.022), at(i1, 0.022), at(i1, -0.01), at(i0, -0.01), [i0[0] - c[0], -(i0[1] - c[1]), 0]);
  });
}

/** A flat strip `w` wide along a polyline in (d, y), `off` proud of a side surface. */
function strip(m: MeshBuilder, mat: string, z: Surface, pts: P2[], w: number, off: number, side: number, step = 0.4): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [nd, ny] = [(-(q[1] - p[1]) / l) * w / 2, ((q[0] - p[0]) / l) * w / 2];
    const n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) {
      const at = (t: number, s: number): Vec3 => onSkin(z, lerp(p[0], q[0], t) + s * nd, lerp(p[1], q[1], t) + s * ny, side, off);
      const [a, b, c, d] = [at(k / n, -1), at((k + 1) / n, -1), at((k + 1) / n, 1), at(k / n, 1)];
      m.facets(mat, [a, b, c, a, c, d], [0, 0, side]);
    }
  }
}

/** Lettering on both sides, from d0 (nearer the nose) to its length, its foot at y (a slope along the boom). */
function lettering(m: MeshBuilder, mat: string, z: Surface, text: string, d0: number, y: number, h: number, bar: number, slope = 0): void {
  const [w, gap] = [h * 0.66, h * 0.16];
  const width = strokeWidth(text, w, gap);
  for (const side of [-1, 1]) {
    const uv = strokeText(text, side > 0 ? X(d0 + width) : X(d0), 0, h, w, gap, side < 0, bar);
    m.facets(mat, splitLong(uv, 0.12).map(([u, v]) => { const d = X(0) - u; return onSkin(z, d, y + slope * (d - d0) + v, side, 0.014); }), [0, 0, side]);
  }
}

// --- the cowling on the roof --------------------------------------------------------------------

/** The cowling's stations: d, top, half width at its foot and at its shoulder. */
const FRONT_COWL = [[1.6, 1.93, 0.24, 0.18], [1.72, 2.05, 0.31, 0.23], [1.88, 2.15, 0.36, 0.27], [2.06, 2.22, 0.39, 0.29], [2.3, 2.245, 0.41, 0.3], [3.05, 2.25, 0.43, 0.31]] as const;
const REAR_COWL = [[2.98, 2.465, 0.43, 0.31], [3.7, 2.445, 0.43, 0.31], [4.4, 2.41, 0.4, 0.29], [4.52, 2.37, 0.385, 0.275], [4.75, 2.26, 0.34, 0.24], [5.1, 2.115, 0.235, 0.155], [5.44, 1.985, 0.12, 0.075]] as const;
const COWL_FOOT = 1.74;

/** A cowling's half section: a rounded shoulder on leaning sides. */
function cowlSection([, top, foot, shoulder]: readonly [number, number, number, number]): P2[] {
  const r = Math.min(0.17, (top - COWL_FOOT) * 0.6);
  const w = (y: number): number => lerp(foot, shoulder, (y - COWL_FOOT) / (top - COWL_FOOT));
  const corner = Array.from({ length: 6 }, (_, k): P2 => {
    const t = Math.PI / 2 - (k / 5) * (Math.PI / 2);
    const y = top - r + r * Math.sin(t);
    return [k === 0 ? w(top) - r * 0.9 : w(y) - r * 0.9 * (1 - Math.cos(t)), y];
  });
  return [[0, top + 0.012], ...corner, [foot, COWL_FOOT]];
}

/** The side of the cowling at (d, y): the sections' leaning side, below the shoulder. */
const cowlZ: Surface = (d, y) => {
  const st = d < 3.02 ? FRONT_COWL : REAR_COWL;
  const v = (k: 1 | 2 | 3): number => line(st.map((s) => [s[0], s[k]] as const), d);
  return lerp(v(2), v(3), (y - COWL_FOOT) / (v(1) - COWL_FOOT));
};

/** The cooling and compartment screens in the cowling's side, and the intake slot behind the mast fairing. */
const SCREENS: Region[] = [
  ...([[3.37, 3.63], [3.68, 3.8], [3.84, 3.98], [4.03, 4.17], [4.21, 4.35]] as const).map(([a, b]) => area("grille", [[a, 1.94], [b, 1.94], [b, 2.2], [a, 2.2]])),
  area("grille", [[4.57, 1.91], [4.71, 1.88], [4.71, 2.03], [4.57, 2.09]]),
  area("darkGrey", [[3.1, 2.11], [3.18, 2.11], [3.1, 2.4], [3.02, 2.4]]),
];

// --- the liveries -------------------------------------------------------------------------------

interface Paint {
  /** The fuselage's, the cowling's, the fin's regions; what none holds is white. */
  body: Region[];
  cowl: Region[];
  fin: Region[];
  /** The drive shaft cover on the boom and the stabilizer. */
  cover: string;
  stab: string;
  letters: Array<{ text: string; mat: string; on: "body" | "cowl"; d: number; y: number; h: number; slope?: number }>;
}

const BREAKS = [0, 0.78, 2, 2.6, 3.265, 3.62, 3.98, 4.34, 4.7, 5.05, 5.45, 5.65, 8.4, 9.6];
const until = (d: number, from = 0): number[] => BREAKS.filter((b) => b <= d && b >= from);
/** N503W's stripes read off its side photograph: the blue field's upper edge, the white lines in it, the red line's edges. */
const UPPER: Knots = [[0, 1.075], [2, 1.05], [2.6, 1.042], [3.265, 1.053], [3.62, 1.116], [3.98, 1.214], [4.34, 1.33], [4.7, 1.48], [5.05, 1.642], [5.45, 1.82], [5.65, 1.95], [5.66, 2.4]];
const LINE1: Knots = [[0, 1.02], [2, 1.0], [3.265, 0.99], [3.62, 1.035], [3.98, 1.133], [4.34, 1.244], [4.7, 1.357], [5.05, 1.473], [5.45, 1.59], [6.4, 2.06]];
const LINE2: Knots = [[0, 0.94], [2, 0.93], [3.265, 0.919], [3.62, 0.946], [3.98, 1.008], [4.34, 1.089], [4.7, 1.169], [5.05, 1.25], [5.45, 1.35]];
const LINE3: Knots = [[0, 0.875], [3.265, 0.872], [3.62, 0.898], [3.98, 0.935], [4.34, 0.988], [4.7, 1.05], [5.05, 1.11], [5.45, 1.19]];
const RED_FOOT: Knots = [[0, 0.845], [3.265, 0.825], [3.62, 0.842], [3.98, 0.868], [4.34, 0.895], [4.7, 0.93], [5.05, 0.985], [5.45, 1.05]];
const on = (k: Knots, off = 0) => (d: number): number => line(k, d) + off;
const pinline = (mat: string, k: Knots, ds: number[], w = 0.02): Region[] => band(mat, ds, on(k, w / 2), on(k, -w / 2));
/** A slanted line across the fin or the boom's end: through (d, y), rising aft. */
const slant = (mat: string, d: number, y: number, slope: number, w: number, d0 = 8, d1 = 10): Region =>
  area(mat, [[d0, y + (d0 - d) * slope - w / 2], [d1, y + (d1 - d) * slope - w / 2], [d1, y + (d1 - d) * slope + w / 2], [d0, y + (d0 - d) * slope + w / 2]]);
const GLASS = [SCREEN, ROOF_PANE, CHIN];
const windows = (): Region[] => [area("glass", FRONT_WINDOW), area("glass", REAR_WINDOW)];

/** White with a coloured sweep over the waist, boom and fin (N503W); `accent` its lowest line and the fin's lower band. */
function sweep(trim: string, accent: string, number: string | null): Paint {
  const tailLine = 0.235; // the white line round the tail cone, its slope
  return {
    body: [
      ...pinline("white", LINE1, [...until(5.45), 6.4]), ...pinline("white", LINE2, until(5.45)), ...pinline("white", LINE3, until(5.45), 0.022),
      slant("white", 6.03, 1.57, 0.295, 0.022, 5.95, 8.0), slant("white", 8.45, 1.81, tailLine, 0.022, 8.3, 9.6),
      area(accent, [[8.3, 1.5], [9.6, 1.5], [9.6, 1.81 + 1.15 * tailLine], [8.3, 1.81 - 0.15 * tailLine]]),
      ...band(trim, BREAKS, on(UPPER), (d) => (d > 5.5 ? 1.3 : line(LINE3, d))),
      ...band(accent, until(5.45, 0.78), on(LINE3), on(RED_FOOT)),
    ],
    cowl: [],
    fin: [
      slant("white", 8.88, 2.495, 0.31, 0.03), slant("white", 9.2, 3.04, 0.31, 0.03), slant("white", 8.45, 1.81, tailLine, 0.022),
      area(trim, [[8, 1.704], [10, 2.174], [10, 4], [8, 4]]), area(accent, [[8, 1.5], [10, 1.88], [10, 2.174], [8, 1.704]]),
    ],
    cover: trim, stab: trim,
    letters: number === null ? [] : [{ text: number, mat: "white", on: "body", d: 5.5, y: 1.64, h: 0.2, slope: 0.07 }, { text: number, mat: trim, on: "body", d: 1.24, y: 0.605, h: 0.215 }],
  };
}

/** White over a coloured belly that sweeps up to the boom's lower half, white lines in it (G-DOFY). */
function belly(trim: string, number: string): Paint {
  const edgeOf: Knots = [[0, 1.0], [2.6, 0.99], [3.265, 1.0], [3.62, 1.09], [3.98, 1.2], [4.34, 1.33], [4.7, 1.47], [5.05, 1.595], [5.45, 1.7], [8.4, 1.94], [9.6, 2.03]];
  const below = (a: number, b: number): Knots => BREAKS.filter((d) => d <= 5.45).map((d) => [d, line(edgeOf, d) - lerp(a, b, Math.min(1, Math.max(0, (d - 2.6) / 2.85)))] as const);
  return {
    body: [
      ...pinline("white", below(0.055, 0.11), until(5.45), 0.022), ...pinline("white", below(0.11, 0.24), until(5.45), 0.022), ...pinline("white", below(0.15, 0.39), until(5.45), 0.022),
      ...band(trim, BREAKS, on(edgeOf), () => 0.4),
    ],
    cowl: [...band(trim, [1.8, 2.14], () => 2.115, () => 2.085), ...band(trim, [3.2, 5.4], () => 2.115, () => 2.085)],
    fin: [area(trim, [[8, 0.5], [10, 0.5], [10, 1.95], [8, 1.95]])],
    cover: "white", stab: trim,
    letters: [{ text: number, mat: trim, on: "cowl", d: 2.2, y: 2.02, h: 0.15 }],
  };
}

/** White with a level dark stripe at the waist, broken by a slash, the boom's cover and the fin's foot dark (G-OCST). */
function waistline(trim: string, number: string): Paint {
  const slash = (mat: string, d: number, w: number): Region => area(mat, [[d, 0.9], [d + w, 0.9], [d + w + 0.1, 1.05], [d + 0.1, 1.05]]);
  const leaning = (mat: string, d: number, w: number): Region => area(mat, [[d, 1.7], [d + w, 1.7], [d + w + 0.45, 2.5], [d + 0.45, 2.5]]);
  return {
    body: [
      slash("white", 2.3, 0.05), slash("accentRed", 2.35, 0.06), slash("white", 2.41, 0.04), slash("band", 2.45, 0.2), slash("white", 2.65, 0.05),
      ...band(trim, [0, 0.78, 5.45], () => 1.045, () => 0.92), ...band(trim, [0, 0.78, 5.45], () => 0.9, () => 0.882),
    ],
    cowl: [leaning("band", 3.95, 0.16), leaning("accentRed", 4.16, 0.05), leaning("band", 4.26, 0.08)],
    fin: [
      area(trim, [[8, 1.9], [10, 1.9], [10, 2.98], [8, 2.36]]), area("white", [[8, 2.36], [10, 2.98], [10, 3.02], [8, 2.4]]),
      area("band", [[8, 2.4], [10, 3.02], [10, 3.14], [8, 2.52]]), area("white", [[8, 2.52], [10, 3.14], [10, 3.19], [8, 2.57]]), area("accentRed", [[8, 2.57], [10, 3.19], [10, 3.23], [8, 2.61]]),
    ],
    cover: "band", stab: "white",
    letters: [{ text: number, mat: "accentRed", on: "body", d: 5.62, y: 1.63, h: 0.2, slope: 0.07 }],
  };
}

function livery(s: RotorSpec): Paint {
  const trim = `${s.schemeKey}Trim`;
  if (s.schemeKey === "red") return belly(trim, "G-DOFY");
  if (s.schemeKey === "black") return waistline(trim, "G-OCST");
  return s.schemeKey === "blue" ? sweep(trim, "accentRed", "N503W") : sweep(trim, trim, null);
}

const palette = (s: RotorSpec): Record<string, MaterialSpec> => {
  const p = airframePalette({ scheme: s.scheme, schemeKey: s.schemeKey } as never);
  return {
    ...p, glass: { ...p.glass!, color: "#243440" }, accentRed: { color: "#c0202e", roughness: 0.4 }, band: { color: "#77797d", roughness: 0.45 },
    grille: { color: "#85837d", roughness: 0.7 }, seam: { color: "#b4b7bb", roughness: 0.6 }, pipe: { color: "#4b3d34", metallic: 0.2, roughness: 0.6 },
    blade: { color: "#dcdee0", roughness: 0.5 }, lens: { color: "#f4ecd0", roughness: 0.3 },
  };
};

// --- the fin, on the boom's starboard side --------------------------------------------------------

/** The fin's rings: height, leading and trailing edge (d), thickness. */
const FIN = [[1.13, 9.12, 9.47, 0.045], [1.835, 8.75, 9.24, 0.07], [2.3, 8.77, 9.25, 0.07], [3.23, 9.31, 9.6, 0.045]] as const;
const FIN_Z = 0.115;

function drawFin(m: MeshBuilder, regions: readonly Region[]): void {
  const prof: P2[] = [[0, 0], [0.08, 0.4], [0.35, 0.5], [1, 0.06]];
  for (const side of [-1, 1]) {
    const p = (r: (typeof FIN)[number], [f, t]: P2): Vec3 => [lerp(r[1], r[2], f), r[0], FIN_Z + side * t * r[3]];
    const polys: Poly[] = [];
    for (let i = 0; i + 1 < FIN.length; i++) for (let k = 0; k + 1 < prof.length; k++) {
      const [a, b, c, d] = [p(FIN[i]!, prof[k]!), p(FIN[i]!, prof[k + 1]!), p(FIN[i + 1]!, prof[k + 1]!), p(FIN[i + 1]!, prof[k]!)];
      polys.push([a, b, c, d]);
    }
    paint(m, regions, "white", polys, 1, () => [0, 0, side]);
  }
  for (const [r, up] of [[FIN[0], -1], [FIN[3], 1]] as const) {
    const ring = [...prof.map(([f, t]): P2 => [f, t]), ...prof.slice(1).reverse().map(([f, t]): P2 => [f, -t])];
    paint(m, regions, "white", [ring.map(([f, t]): Vec3 => [lerp(r[1], r[2], f), r[0], FIN_Z + t * r[3]])], 1, () => [0, up, 0]);
  }
  // the trailing edge
  for (let i = 0; i + 1 < FIN.length; i++) {
    const q = (r: (typeof FIN)[number], s: number): Vec3 => [r[2], r[0], FIN_Z + s * 0.06 * r[3]];
    paint(m, regions, "white", [[q(FIN[i]!, -1), q(FIN[i]!, 1), q(FIN[i + 1]!, 1), q(FIN[i + 1]!, -1)]], 1, () => [1, 0, 0]);
  }
}

// --- the undercarriage ----------------------------------------------------------------------------

const SKID = { z: 0.97, r: 0.045, toe: 0.93, heel: 3.71 };
/** The two arched cross tubes: d on the belly and on the skid. */
const TUBES = [[1.86, 1.77], [3.33, 3.2]] as const;
/** A cross tube's arch from under the belly out to the skid: z, y. */
const ARCH: P2[] = [[0, 0.5], [0.52, 0.5], [0.66, 0.475], [0.78, 0.41], [0.87, 0.31], [0.93, 0.19], [SKID.z, 0.06]];

function drawSkids(m: MeshBuilder): void {
  for (const [d0, d1] of TUBES) {
    const p = (k: number, side: number): Vec3 => [X(lerp(d0, d1, Math.max(0, (0.5 - ARCH[k]![1]) / 0.44))), ARCH[k]![1], side * ARCH[k]![0]];
    rod(m, "white", p(1, -1), p(1, 1), 0.043, 8);
    for (const side of [-1, 1]) {
      for (let k = 1; k + 1 < ARCH.length; k++) {
        // each piece runs a little into the next, so the bend has no gap
        const [a, b] = [p(k, side), p(k + 1, side)];
        const u = unit(sub3(b, a));
        rod(m, "white", a, [b[0] + u[0] * 0.012, b[1] + u[1] * 0.012, b[2] + u[2] * 0.012], 0.043 - k * 0.0006, 8);
      }
      rod(m, "darkGrey", [X(d0), 0.5, side * 0.36], [X(d0), 0.6, side * 0.36], 0.065, 8); // the clamp under the belly
      rod(m, "white", [X(d1) - 0.09, SKID.r + 0.003, side * SKID.z], [X(d1) + 0.09, SKID.r + 0.003, side * SKID.z], SKID.r + 0.016, 8); // the saddle
    }
  }
  for (const side of [-1, 1]) {
    const z = side * SKID.z;
    const y = SKID.r * Math.cos(Math.PI / 8);
    rod(m, "white", [X(SKID.heel), y, z], [X(SKID.toe + 0.22), y, z], SKID.r, 8);
    rod(m, "white", [X(SKID.toe + 0.225), y, z], [X(SKID.toe + 0.1), y + 0.03, z], SKID.r - 0.001, 8);
    rod(m, "white", [X(SKID.toe + 0.105), y + 0.028, z], [X(SKID.toe), y + 0.11, z], SKID.r - 0.002, 8);
    // the boarding step along the arches
    plate(m, "white", [X(2.49), 0.33, side * 0.885], [1, 0, 0], [0, 0, 1], [[-1.18, -0.065], [1.18, -0.065], [1.18, 0.065], [-1.18, 0.065]], -0.022);
    plate(m, "steel", [X(2.49), 0.3525, side * 0.885], [1, 0, 0], [0, 0, 1], [[-1.15, -0.05], [1.15, -0.05], [1.15, 0.05], [-1.15, 0.05]], -0.008);
  }
}

// --- the helicopter -------------------------------------------------------------------------------

const quat = (axis: Vec3, t: number): number[] => [axis[0] * Math.sin(t / 2), axis[1] * Math.sin(t / 2), axis[2] * Math.sin(t / 2), Math.cos(t / 2)];

/** Builds the JetRanger; the rotors' parts, pivots' order and clips are the rotor kit's. */
export function jetRanger(s: RotorSpec): MeshBuilder {
  const m = new MeshBuilder(palette(s));
  const lv = livery(s);
  const away = (cy: (d: number) => number) => ([d, y, z]: Vec3): Vec3 => [d < 1.2 ? -0.6 : 0, y - cy(d), z];
  m.part("airframe", [0, 0, 0], () => {
    m.scope("fuselage", () => {
      const st = STATIONS.map((d) => ({ d, sec: halfSection(d) }));
      const regions = [...GLASS, ...windows(), ...lv.body];
      const [first, last] = [st[0]!, st[st.length - 1]!];
      const caps: Poly[] = [];
      for (let k = 0; k < HALF_SIDES; k++) {
        caps.push([[first.d, first.sec[k]![1], first.sec[k]![0]], [first.d, first.sec[k + 1]![1], first.sec[k + 1]![0]], [0, 0.94, 0]]);
        caps.push([[last.d, last.sec[k]![1], last.sec[k]![0]], [last.d, last.sec[k + 1]![1], last.sec[k + 1]![0]], [LENGTH, 2.02, 0]]);
      }
      for (const side of [-1, 1]) {
        m.scope("skin", () => paint(m, regions, "white", shell(st), side, away((d) => curve(WAIST, d))));
        m.scope("nose and tail cone", () => paint(m, regions, "white", caps, side, ([d, y, z]) => [d < 1 ? -1 : 1, y - (d < 1 ? 0.94 : 2.02), z]));
        m.scope("window frames", () => {
          windowFrame(m, "white", FRONT_WINDOW, side);
          windowFrame(m, "white", REAR_WINDOW, side);
          strip(m, "white", skinZ, [[1.56, 1.42], [1.96, 1.42]], 0.032, 0.016, side);
          strip(m, "white", skinZ, [[2.26, 1.42], [2.97, 1.42]], 0.032, 0.016, side);
        });
        m.scope("doors", () => {
          for (const door of DOORS) strip(m, "seam", skinZ, [...door, door[0]!], 0.013, 0.007, side);
          for (const d of [1.98, 2.2]) strip(m, "darkGrey", skinZ, [[d - 0.06, 0.99], [d + 0.06, 0.99]], 0.035, 0.02, side);
          strip(m, "seam", skinZ, [[3.3, 1.8], [3.3, 0.7]], 0.01, 0.007, side);
        });
      }
      m.scope("landing light", () => {
        const p = (d: number, z: number): Vec3 => [X(d) + 0.012, curve(KEEL, d) - 0.012, z];
        m.facets("lens", [p(0.14, -0.06), p(0.14, 0.06), p(0.27, 0.06), p(0.14, -0.06), p(0.27, 0.06), p(0.27, -0.06)], [1, -1, 0]);
      });
      m.scope("cowling", () => {
        for (const part of [FRONT_COWL, REAR_COWL]) {
          const cs = part.map((c) => ({ d: c[0], sec: cowlSection(c) }));
          const front = cs[0]!;
          for (const side of [-1, 1]) {
            paint(m, [...SCREENS, ...lv.cowl], "white", shell(cs), side, ([, y, z]) => [0, y - 1.8, z * 1.5]);
            paint(m, [], part === REAR_COWL ? "darkGrey" : "white", [[[front.d, COWL_FOOT, 0], ...front.sec.map(([z, y]): Vec3 => [front.d, y, z])]], side, () => [-1, 0, 0]);
          }
        }
      });
      m.scope("mast fairing", () => {
        // a waisted pillar under an overhanging lip, open to the intakes behind
        const ring = (d0: number, w: number, d1: number): Ring => ccw([...Array.from({ length: 13 }, (_, k): [number, number] => {
          const t = -Math.PI / 2 + (k / 12) * Math.PI;
          return [X(d0 + 0.3) + 0.3 * Math.cos(t), w * Math.sin(t)];
        }), [X(d1), w], [X(d1), -w]]);
        const [a, b, c, d] = [ring(2.56, 0.255, 2.96), ring(2.555, 0.26, 2.96), ring(2.49, 0.31, 2.97), ring(2.46, 0.33, 2.97)];
        m.loft("white", a, 2.22, b, 2.34, false);
        m.loft("white", b, 2.34, c, 2.42, false);
        m.loft("white", c, 2.42, d, 2.43, false);
        m.loft("white", d, 2.43, d, 2.468);
      });
      m.scope("exhausts", () => {
        for (const side of [-1, 1]) {
          const [p, q, r]: Vec3[] = [[X(3.74), 2.3, side * 0.17], [X(3.8), 2.5, side * 0.21], [X(3.91), 2.585, side * 0.28]];
          rod(m, "pipe", p!, q!, 0.088, 10);
          const u = unit(sub3(r!, q!));
          rod(m, "pipe", [q![0] - u[0] * 0.05, q![1] - u[1] * 0.05, q![2] - u[2] * 0.05], r!, 0.092, 10);
          rod(m, "slot", r!, [r![0] + u[0] * 0.004, r![1] + u[1] * 0.004, r![2] + u[2] * 0.004], 0.075, 10);
        }
      });
      m.scope("mast", () => {
        const mx = X(MAST_D);
        const at = (r: number): Ring => ngon(12, r, 0, mx, 0);
        m.loft("darkGrey", at(0.15), 2.44, at(0.13), 2.52);
        m.loft("metalGrey", at(0.2), 2.52, at(0.2), 2.56);
        m.loft("darkGrey", at(0.2), 2.515, at(0.2), 2.52, false);
        m.loft("metalGrey", at(0.05), 2.56, at(0.05), 3.02);
      });
      m.scope("boom cover", () => {
        const st2 = [[5.15, 2.012], [8.74, 2.165], [8.9, 2.12]].map(([d, top]) => ({ d: d!, sec: [[0, top!], [0.055, top!], [0.075, top! - 0.025], [0.075, top! - 0.13]] as P2[] }));
        // the sweep's white lines run on over the cover
        const over = lv.body.filter((r) => r.mat === "white" && r.d1 > 5.9);
        const white = lv.cover === "band" ? [] : [area("white", [[5.3, 1.9], [5.55, 1.9], [5.75, 2.1], [5.3, 2.1]])];
        for (const side of [-1, 1]) paint(m, [...over, ...white], lv.cover, shell(st2), side, ([, y, z]) => [0, y - 2.0, z * 2]);
      });
      m.scope("aerials", () => {
        rod(m, "white", [X(2.0), 2.2, 0.08], [X(2.33), 2.72, 0.08], 0.009, 4);
        rod(m, "darkGrey", [X(5.0), 2.12, 0], [X(5.25), 2.33, 0], 0.008, 4);
        rod(m, "darkGrey", [X(0.06), 0.945, 0], [X(-0.07), 0.945, 0], 0.012, 6);
        // the wire cutters over the windscreen and under the chin
        plate(m, "white", [X(1.42), 1.87, 0], [1, 0, 0], [0, 1, 0], [[-0.1, 0], [0.08, 0], [0.5, 0.46], [0.47, 0.47]], 0.016);
        plate(m, "metalGrey", [X(0.86), 0.57, 0], [1, 0, 0], [0, 1, 0], [[-0.06, 0], [0.06, 0], [0.42, -0.3], [0.39, -0.31]], 0.016);
      });
    });
    m.scope("letters", () => {
      for (const l of lv.letters) lettering(m, l.mat, l.on === "body" ? skinZ : cowlZ, l.text, l.d, l.y, l.h, l.h * 0.19, l.slope);
    });
    m.scope("tail", () => {
      m.scope("fin", () => drawFin(m, lv.fin));
      m.scope("stabilizer", () => {
        for (const side of [-1, 1]) wing(m, lv.stab, "z", [0, 1.0].map((sp) => ({ s: side * sp, lead: X(6.6), chord: 0.52, thick: 0.065, mid: 1.8 })));
      });
      m.scope("tail rotor gearbox", () => {
        const c = circle(10, TAIL_HUB[0], TAIL_HUB[1], 0.085);
        m.sweep("darkGrey", "z", c, -0.16, c, 0.02);
        const n = circle(10, TAIL_HUB[0], TAIL_HUB[1], 0.035);
        m.sweep("metalGrey", "z", n, -0.33, n, -0.16);
      });
      m.scope("stinger", () => {
        rod(m, "metalGrey", [X(9.35), 1.17, FIN_Z], [X(9.48), 1.04, FIN_Z], 0.014, 6);
        rod(m, "metalGrey", [X(9.475), 1.045, FIN_Z], [X(9.68), 1.02, FIN_Z], 0.013, 6);
      });
      m.scope("beacon", () => { const r = ngon(8, 0.04, 0, X(9.45), FIN_Z); m.loft("white", r, 3.2, r, 3.245); m.loft("accentRed", ngon(8, 0.034, 0, X(9.45), FIN_Z), 3.245, ngon(8, 0.02, 0, X(9.45), FIN_Z), 3.31); });
    });
    m.scope("undercarriage", () => drawSkids(m));
  });

  const droops: DroopNode[] = [];
  const mast: Vec3 = [X(MAST_D), ROTOR_Y, 0];
  m.part("rotor", mast, () => m.scope("main rotor", () => {
    const [mx, my] = [mast[0], mast[1]];
    const at = (r: number): Ring => ngon(12, r, 0, mx, 0);
    m.loft("metalGrey", at(0.085), my - 0.13, at(0.1), my - 0.05);
    m.loft("white", at(0.105), my - 0.05, at(0.105), my + 0.065);
    m.loft("metalGrey", at(0.06), my + 0.065, at(0.045), my + 0.15);
    for (let i = 0; i < 2; i++) {
      const t = i * Math.PI + Math.PI / 4;
      const dir: Vec3 = [Math.cos(t), 0, Math.sin(t)];
      const across: Vec3 = [-Math.sin(t), 0, Math.cos(t)];
      const p = (r: number, a: number, y: number): Vec3 => [mx + dir[0] * r + across[0] * a, my + y, dir[2] * r + across[2] * a];
      // the counterweight arm on the cap, the pitch link from the swashplate up to the grip's horn
      rod(m, "darkGrey", p(0, 0, 0.13), p(0.02, 0.13, 0.17), 0.016, 6);
      rod(m, "metalGrey", p(0.02, 0.17, 2.54 - my), p(0.05, 0.19, -0.02), 0.016, 6);
      rod(m, "darkGrey", p(0.05, 0.215, -0.015), p(0.3, 0.07, -0.01), 0.026, 6);
      const node = `rotor-blade-${i + 1}`;
      droops.push({ node, axis: [Math.sin(t), 0, -Math.cos(t)] });
      m.spin(node, [mx, my - 0.02, 0], () => {
        // the yoke, the pitch-change grip and the latch bolts of the blade's root
        rod(m, "white", p(0.08, 0, 0), p(0.36, 0, 0), 0.06, 10);
        rod(m, "white", p(0.3, 0, 0), p(0.62, 0, 0), 0.078, 10);
        for (const a of [-0.062, 0.062]) rod(m, "metalGrey", p(0.6, a * 0.8, 0), p(0.86, a, 0), 0.034, 6);
        rod(m, "darkGrey", p(0.8, 0, -0.085), p(0.8, 0, 0.085), 0.035, 8);
        const e2: Vec3 = [across[0], 0.06, across[2]];
        const root: P2[] = [[0.7, -0.06], [0.95, -0.165], [4.98, -0.165], [5.08, -0.08], [5.08, 0.165], [0.95, 0.165], [0.7, 0.06]];
        plate(m, "blade", [mx, my + 0.002, 0], dir, e2, root, 0.018 * (cross3(dir, e2)[1] > 0 ? 1 : -1));
        plate(m, "prop", [mx, my - 0.002, 0], dir, e2, root, 0.018 * (cross3(dir, e2)[1] > 0 ? -1 : 1));
      });
    }
    blurDisc(m, "rotor-disc", [mx, my, 0], [0, 1, 0], s.main.r, 0.07);
  }));
  m.part("tailrotor", TAIL_HUB, () => m.scope("tail rotor", () => {
    const [hx, hy, hz] = TAIL_HUB;
    const hub = circle(8, hx, hy, 0.06);
    m.sweep("metalGrey", "z", hub, hz - 0.07, hub, hz + 0.05);
    for (let i = 0; i < 2; i++) {
      const t = i * Math.PI;
      const dir: Vec3 = [Math.cos(t), Math.sin(t), 0];
      const e2: Vec3 = [-Math.sin(t) * 0.97, Math.cos(t) * 0.97, 0.24];
      rod(m, "darkGrey", [hx, hy, hz], [hx + dir[0] * 0.2, hy, hz], 0.035, 6);
      // the warning bands of N503W's blades
      ([[0.15, 0.4], [0.4, 0.48], [0.48, 0.56], [0.56, 0.64], [0.64, 0.72], [0.72, 0.83]] as const).forEach(([a, b], k) => {
        plate(m, k % 2 ? "accentRed" : "blade", [hx, hy, hz], dir, e2, [[a, -0.065], [b, -0.065], [b, 0.065], [a, 0.065]], 0.022);
      });
    }
    blurDisc(m, "tailrotor-disc", TAIL_HUB, [0, 0, 1], s.tail.r, -0.09);
  }));
  const [samples, tailTurns] = [12, 4];
  const times = Array.from({ length: samples + 1 }, (_, i) => (i * ROTOR_PERIOD) / samples);
  m.animate({
    name: "rotor", times, drive: { drive: "time" },
    tracks: [
      { node: "rotor", path: "rotation", values: times.flatMap((_, i) => quat([0, 1, 0], (s.main.dir * i * 2 * Math.PI) / samples)) },
      { node: "tailrotor", path: "rotation", values: times.flatMap((_, i) => quat([0, 0, 1], (i * tailTurns * 2 * Math.PI) / samples)) },
    ],
  });
  spinClip(m, ["rotor-disc", "tailrotor-disc"], droops);
  return m;
}

/** The distant JetRanger: the same skin and paint resampled, the cowling, the chevron fin, both rotors, the skids. */
export function jetRangerLod(s: RotorSpec): MeshBuilder {
  const lv = livery(s);
  const regions = [...GLASS, ...lv.body.filter((r) => r.mat !== "white")];
  const lod = (mat: string): string => (mat === "glass" ? LOD_GLASS : mat);
  // the doors' windows as one band; elsewhere the paint under the face's centre
  const skin = (p: Vec3): string => (p[0] > 1.57 && p[0] < 3.1 && p[1] > 1.02 ? (p[1] < 1.55 ? LOD_GLASS : "white") : lod(materialAt(regions, "white", p)));
  const at = (p: Vec3): Vec3 => [LENGTH / 2 - p[0], p[1], Math.abs(p[2])];
  const sec = (half: P2[]): P2[] => [...half.map(([z, y]): P2 => [z, y]), ...half.slice(1, -1).reverse().map(([z, y]): P2 => [-z, y])].reverse();
  const cowl = [FRONT_COWL[0], FRONT_COWL[3], [2.55, 2.45, 0.42, 0.31] as const, REAR_COWL[2], REAR_COWL[6]];
  const finMat = (y: number, d: number): string => materialAt(lv.fin.filter((r) => r.mat !== "white"), "white", [d, y, 0]);
  return airLod({
    palette: palette(s), axis: "x",
    fuselage: [...STATIONS].reverse().map((d) => ({ a: X(d), sec: sec(halfSection(d)) })),
    nose: [LENGTH / 2, 0.94, 0], tail: [-LENGTH / 2, 2.02, 0],
    paint: (_s, _a, p) => skin(at(p)),
    keep: [X(0.5), X(1.57), X(3.1), X(4.85), X(5.45)],
    wings: [{ axis: "z", stations: [0, 1.0].map((sp) => ({ s: sp, lead: X(6.6), chord: 0.52, thick: 0.065, mid: 1.8 })), mirror: true, mat: lv.stab }],
    fins: [{ chordAxis: "x", rings: [FIN[0], [2.05, 8.75, 9.24, 0.08] as const, FIN[3]].map(([y, a, b, t]) => [y, X(a), b - a, t, FIN_Z] as const), bands: [[0, finMat(1.4, 9.2)], [2.05, finMat(2.4, 9.0)]] }],
    engines: [],
    pods: [{ axis: "x", stations: [...cowl].reverse().map((c) => ({ a: X(c[0]), sec: sec(cowlSection(c)) })), mat: "white", sides: 5 }],
    parts: [
      { draw: (m) => {
        const [mx, my] = [X(MAST_D), ROTOR_Y];
        lodBar(m, "metalGrey", [mx, 2.4, 0], [mx, 3.27, 0], 0.07, 3);
        const [c, w] = [Math.SQRT1_2, 0.165];
        const q = (r: number, a: number, y: number): Vec3 => [mx + (r - a) * c, my + y, (r + a) * c];
        lodPolygon(m, "blade", [q(-5.08, -w, 0), q(5.08, -w, 0), q(5.08, w, 0), q(-5.08, w, 0)], [0, 1, 0]);
        lodPolygon(m, "prop", [q(-5.08, -w, -0.01), q(5.08, -w, -0.01), q(5.08, w, -0.01), q(-5.08, w, -0.01)], [0, -1, 0]);
      } },
      { optional: 2, draw: (m) => lodBlurDisc(m, [X(MAST_D), ROTOR_Y, 0], [0, 1, 0], s.main.r, 0.07, 10) },
      { optional: 3, draw: (m) => {
        const [hx, hy, hz] = TAIL_HUB;
        for (const [dz, nz] of [[0.02, 1], [-0.02, -1]] as const) lodPolygon(m, "blade", [[hx - 0.83, hy - 0.065, hz + dz], [hx + 0.83, hy - 0.065, hz + dz], [hx + 0.83, hy + 0.065, hz + dz], [hx - 0.83, hy + 0.065, hz + dz]], [0, 0, nz]);
      } },
      { draw: (m) => {
        for (const side of [-1, 1]) {
          lodBar(m, "white", [X(SKID.heel), 0.05, side * SKID.z], [X(SKID.toe), 0.05, side * SKID.z], 0.055, 3);
          for (const [d0, d1] of TUBES) lodBar(m, "white", [X(d1), 0.05, side * SKID.z], [X(d0), 0.56, side * 0.6], 0.05, 3);
        }
      } },
    ],
  });
}
