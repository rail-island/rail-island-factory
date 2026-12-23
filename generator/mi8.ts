// The Mil Mi-8T (docs/models/world-aircraft.md), drawn from its photographs and two-view
// silhouette (assets/mil-mi8/SOURCES.md): the deep cabin with its rounded clamshell rear as
// one lofted skin, painted by cutting its triangles along the exact edges of the cockpit's
// panes and the livery's stripes; the slim boom that sets off above it; the stepped engine
// and gearbox housing on the roof with the low five-blade head straight on top of it.
//
// Measured on 12411's side photograph (49.4 px/m, checked by the 4.26 m wheelbase and the
// 0.865 m main wheels) and the silhouette (17.8 px/m); `d` is metres behind the nose glass,
// y above the ground, the helicopter standing 2 degrees nose up as on its wheels:
//   cabin roof 2.93, belly 0.95 at d 1.8 falling to 0.55 at d 7.9, the clamshell doors up to
//   the boom at d 10.1; boom 0.93 m deep at its root, 0.49 at d 16.4;
//   intakes d 2.0, centres 0.33 either side at y 3.27; the step up at d 3.85 to 3.91; down to
//   the boom at d 7.5; exhausts d 4.75, y 3.28; mast d 5.5, blades 4.43, head's cap 4.72;
//   windows (0.4 m) at d 3.3, 4.3, 5.2, 5.9 and 6.9, a sixth in the port door at d 2.55;
//   wheels d 2.29 and 6.55, track 4.5 m; tail rotor to starboard, d 18.1, y 3.8, r 1.95.
// The published 5.65 m is the height over the tail rotor; the main head's top is at 4.7 m.
//
// Axes as the rotor kit's: nose at +X, +Y up, the wheels on y = 0, port is -Z.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { airframePalette } from "./airframeKit.ts";
import { annulus, axleY, body, circle, fan, fanTris, lerp, plate, rod, unit, wing, type P2, type Sec, type Station } from "./airframeShapes.ts";
import { airLod, lodAxleWheel, lodBar, type AirWingStation } from "./lodAir.ts";
import { LOD_GLASS, lodPolygon } from "./lodKit.ts";
import { blurDisc, lodBlurDisc, spinClip, type DroopNode } from "./propellers.ts";
import { ROTOR_PERIOD, type RotorSpec } from "./rotorKit.ts";
import { strokeText } from "./strokeFont.ts";

const LENGTH = 18.17;
const X = (d: number): number => LENGTH / 2 - d;
const MAST_D = 5.5;
const ROTOR_Y = 4.43;
const TAIL_HUB: Vec3 = [X(18.1), 3.8, 0.66];

// --- the shapes --------------------------------------------------------------------------------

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

type Surface = (d: number, y: number) => number;

/** The cabin's crown and keel on the centre line, its half width, the height of its widest point, its superellipse exponent. */
const CROWN: Knots = [[0, 1.68], [0.02, 1.82], [0.08, 1.91], [0.2, 2.0], [0.5, 2.33], [0.8, 2.63], [1.0, 2.74], [1.4, 2.83], [2.0, 2.89], [3.0, 2.93], [8.0, 2.93], [9.0, 2.78], [9.7, 2.52], [10.12, 2.3]];
const KEEL: Knots = [[0, 1.62], [0.03, 1.44], [0.1, 1.31], [0.25, 1.19], [0.45, 1.1], [0.7, 1.045], [1.2, 0.99], [1.8, 0.945], [3.0, 0.85], [4.2, 0.75], [5.85, 0.64], [6.9, 0.56], [7.7, 0.55], [8.3, 0.61], [8.7, 0.75], [9.1, 0.98], [9.5, 1.32], [9.8, 1.66], [10.0, 1.97], [10.12, 2.24]];
const HALF: Knots = [[0, 0.02], [0.03, 0.26], [0.1, 0.43], [0.25, 0.63], [0.45, 0.8], [0.7, 0.94], [1.1, 1.08], [1.7, 1.2], [2.4, 1.25], [7.3, 1.25], [8.0, 1.22], [8.7, 1.1], [9.2, 0.94], [9.6, 0.74], [9.9, 0.48], [10.05, 0.28], [10.12, 0.1]];
const WAIST: Knots = [[0, 1.65], [0.5, 1.6], [1.5, 1.66], [7.5, 1.66], [9.0, 1.9], [9.7, 2.08], [10.12, 2.27]];
const SQUARE: Knots = [[0, 2.05], [1.0, 2.15], [2.2, 2.5], [7.6, 2.5], [9.0, 2.3], [10.1, 2]];
const STATIONS = [0.01, 0.045, 0.1, 0.18, 0.3, 0.46, 0.64, 0.82, 1.02, 1.3, 1.8, 2.6, 4.2, 5.85, 7.1, 7.9, 8.5, 9.0, 9.4, 9.75, 9.98, 10.08];
/** Section points from the crown's centre line to the keel's. */
const HALF_SIDES = 14;

interface Loft { top: Knots; bot: Knots; half: Knots; waist: Knots; square: Knots }
const CABIN: Loft = { top: CROWN, bot: KEEL, half: HALF, waist: WAIST, square: SQUARE };
const mid = (d: number): number => (curve(BOOM_TOP, d) + curve(BOOM_FOOT, d)) / 2;
const BOOM_TOP: Knots = [[6.8, 3.25], [7.4, 3.32], [8.0, 3.28], [10.3, 3.1], [12.7, 2.93], [15.2, 2.71], [16.4, 2.63], [17.1, 2.6], [17.36, 2.5]];
const BOOM_FOOT: Knots = [[6.8, 2.0], [8.0, 2.12], [9.0, 2.16], [10.3, 2.175], [14.0, 2.14], [16.8, 2.14], [17.15, 2.2], [17.36, 2.34]];
const BOOM_STATIONS = [6.8, 7.6, 8.5, 9.5, 10.6, 12.7, 14.6, 16.4, 16.8, 17.1, 17.35];
const BOOM_SIDES = 9;
const BOOM: Loft = {
  top: BOOM_TOP, bot: BOOM_FOOT, half: [[6.8, 0.72], [7.4, 0.68], [8.0, 0.62], [9.0, 0.54], [10.3, 0.47], [12.7, 0.39], [15.2, 0.285], [16.4, 0.25], [17.1, 0.17], [17.36, 0.09]],
  waist: BOOM_STATIONS.map((d) => [d, mid(d)] as const), square: [[0, 2]],
};

/** A loft's half section at d, from the crown (z = 0) down to the keel (z = 0): (z, y). */
function halfSection(l: Loft, d: number, n: number): P2[] {
  const [top, bot, hw, cy, e] = [curve(l.top, d), curve(l.bot, d), curve(l.half, d), curve(l.waist, d), curve(l.square, d)];
  return Array.from({ length: n + 1 }, (_, k): P2 => {
    const t = Math.PI / 2 - (k / n) * Math.PI;
    const [c, s] = [Math.max(0, Math.cos(t)), Math.sin(t)];
    const r = Math.pow(Math.pow(c, e) + Math.pow(Math.abs(s), e), -1 / e);
    return [k === 0 || k === n ? 0 : hw * r * c, cy + (s >= 0 ? top - cy : cy - bot) * r * s];
  });
}

/** The half width at (d, y) of a loft as drawn: on the flat faces between its stations, so that a decal lies on them. */
function surface(l: Loft, ds: readonly number[], n: number): Surface {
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
const cabinZ = /* @__PURE__ */ surface(CABIN, STATIONS, HALF_SIDES);
const boomZ = /* @__PURE__ */ surface(BOOM, BOOM_STATIONS, BOOM_SIDES);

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

/** Draws decals given in (d, y) `off` proud of a loft's side: cut along the edges of its flat faces, they never sink into it. */
type Decal = (m: MeshBuilder, mat: string, polys: readonly P2[][], side: number, off: number) => void;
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
const onCabin = /* @__PURE__ */ decals(CABIN, STATIONS, HALF_SIDES, cabinZ);
const onBoom = /* @__PURE__ */ decals(BOOM, BOOM_STATIONS, BOOM_SIDES, boomZ);

/** The flat strip `w` wide along a polyline in (d, y). */
const strip = (pts: P2[], w: number): P2[][] => pts.slice(1).map((q, i) => {
  const p = pts[i]!;
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [nd, ny] = [(-(q[1] - p[1]) / l) * w / 2, ((q[0] - p[0]) / l) * w / 2];
  return [[p[0] - nd, p[1] - ny], [q[0] - nd, q[1] - ny], [q[0] + nd, q[1] + ny], [p[0] + nd, p[1] + ny]];
});

// --- the glazing and the openings ----------------------------------------------------------------

/** A convex pane of the nose drawn head-on, (|z|, y), as far aft as d1; `more` cuts it further. */
function pane(pts: P2[], d1: number, more: Half[] = []): Region {
  const flat = area("glass", pts);
  return { mat: "glass", d0: -1, d1, halves: [...flat.halves.map(([a, b, , e]): Half => [0, b, a, e]), [-1, 0, 0, -d1], ...more] };
}
/** The post between the windscreen's two outer panes, as raked as the windscreen: (d, y) on its centre line. */
const POST: readonly [P2, P2] = [[0.43, 1.8], [0.87, 2.6]];
const beside = (p: P2, q: P2, ahead: boolean, off: number): Half => { const [a, b, , e] = ahead ? edge(p, q) : edge(q, p); const l = Math.hypot(a, b); return [a / l, b / l, 0, e / l + off]; };
/** The windscreen's centre pane, its two raked panes a side; the nose's two centre panes and the big one beside them. */
const PANES: Region[] = [
  pane([[-0.01, 2.01], [0.21, 2.0], [0.205, 2.6], [-0.01, 2.6]], 0.86),
  pane([[0.27, 1.985], [1.1, 1.72], [1.1, 2.5], [0.27, 2.6]], 0.95, [beside(POST[0], POST[1], true, 0.035)]),
  pane([[0.27, 1.97], [1.3, 1.6], [1.3, 2.47], [0.27, 2.6]], 1.2, [beside(POST[0], POST[1], false, 0.035), beside([0.72, 1.6], [1.09, 2.5], true, 0)]),
  pane([[-0.01, 1.55], [0.245, 1.55], [0.245, 1.91], [-0.01, 1.92]], 0.6),
  pane([[-0.01, 1.17], [0.245, 1.17], [0.245, 1.485], [-0.01, 1.485]], 0.6),
  pane([[0.31, 1.22], [0.58, 1.25], [0.8, 1.42], [1.1, 1.75], [0.31, 1.895]], 0.7, [edge([0.55, 1.2], [0.4, 1.87])]),
];
/** The pilots' sliding windows. */
const SLIDING: P2[] = [[0.95, 1.63], [1.66, 1.59], [1.68, 2.42], [1.23, 2.44]];
const WINDOWS = [3.3, 4.3, 5.2, 5.9, 6.9] as const;
/** The line through the cabin windows' centres: level with the belly, not the ground. */
const windowLine = (d: number): number => 2.01 - 0.045 * d;
const DOOR: P2[] = [[2.12, 0.98], [3.02, 0.94], [3.02, 2.33], [2.12, 2.36]];

/** A decal ring between two outlines in (d, y) on a side surface, or, without the inner one, a disc. */
function porthole(m: MeshBuilder, z: Surface, d: number, y: number, side: number): void {
  const n = 12;
  const ring = (r: number, off: number): Vec3[] => Array.from({ length: n }, (_, k) => onSkin(z, d + r * Math.cos((k / n) * 2 * Math.PI), y + r * Math.sin((k / n) * 2 * Math.PI), side, off));
  const [rim, inner] = [ring(0.225, 0.008), ring(0.2, 0.012)];
  m.facets("glass", fanTris(inner), [0, 0, side]);
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    m.facets("frame", [rim[k]!, rim[j]!, inner[j]!, rim[k]!, inner[j]!, inner[k]!], [0, 0, side]);
  }
}

/** The flat frame round a pane, `width` wide on its edge. */
function windowFrame(q: P2[], width: number): P2[][] {
  const [outer, inner] = [rounded(q, 0.08, -width / 2, 2), rounded(q, 0.05, width / 2, 2)];
  return outer.map((o, i) => { const j = (i + 1) % outer.length; return [o, outer[j]!, inner[j]!, inner[i]!]; });
}

// --- lettering -------------------------------------------------------------------------------------

/** The Cyrillic capitals the stroke font has not, in its unit cell. */
const CYRILLIC: Record<string, P2[][]> = {
  "\u042d": [[[0.15, 0.85], [0.3, 1], [0.7, 1], [0.85, 0.85], [0.85, 0.15], [0.7, 0], [0.3, 0], [0.15, 0.15]], [[0.4, 0.5], [0.85, 0.5]]],
  "\u0424": [[[0.5, 0], [0.5, 1]], [[0.25, 0.25], [0.75, 0.25], [0.92, 0.4], [0.92, 0.7], [0.75, 0.85], [0.25, 0.85], [0.08, 0.7], [0.08, 0.4], [0.25, 0.25]]],
  "\u041b": [[[0.08, 0], [0.22, 0.1], [0.36, 1], [0.86, 1], [0.86, 0]]],
  "\u0418": [[[0.15, 1], [0.15, 0], [0.85, 1], [0.85, 0]]],
  "\u042e": [[[0.08, 0], [0.08, 1]], [[0.08, 0.5], [0.38, 0.5]], [[0.52, 0], [0.8, 0], [0.92, 0.15], [0.92, 0.85], [0.8, 1], [0.52, 1], [0.38, 0.85], [0.38, 0.15], [0.52, 0]]],
  "\u044d": [[[0.18, 0.53], [0.32, 0.65], [0.68, 0.65], [0.82, 0.51], [0.82, 0.14], [0.68, 0], [0.32, 0], [0.18, 0.12]], [[0.42, 0.33], [0.82, 0.33]]],
  "\u0439": [[[0.2, 0.65], [0.2, 0], [0.8, 0.65], [0.8, 0]], [[0.38, 0.88], [0.62, 0.88]]],
};

interface Letters { text: string; mat: string; on: "cabin" | "boom"; d: number; y: number; h: number; w?: number; bar?: number; slope?: number; lean?: number; ends?: number }

/** Lettering on both sides, read from the nose aft to port and from the tail forward to starboard; `d` its end nearer the nose; a title in two pieces gives the sum of its two `ends`' d. */
function lettering(m: MeshBuilder, l: Letters): void {
  const w = l.h * (l.w ?? 0.72);
  const pitch = w + l.h * 0.17;
  const bar = l.h * (l.bar ?? 0.2);
  const chars = [...l.text];
  const width = chars.length * pitch - l.h * 0.17;
  const flat = chars.flatMap((ch, i): P2[] => {
    const g = CYRILLIC[ch];
    if (!g) return strokeText(ch, i * pitch, 0, l.h, w, 0, false, bar);
    return g.flatMap((poly) => poly.slice(1).flatMap((q, j): P2[] => {
      const [p0, p1]: P2[] = [[i * pitch + poly[j]![0] * w, poly[j]![1] * l.h], [i * pitch + q[0] * w, q[1] * l.h]];
      const len = Math.hypot(p1![0] - p0![0], p1![1] - p0![1]);
      const [a, b] = [((p1![0] - p0![0]) / len) * bar / 2, ((p1![1] - p0![1]) / len) * bar / 2];
      const [q0, q1, q2, q3]: P2[] = [[p0![0] - a - b, p0![1] - b + a], [p0![0] - a + b, p0![1] - b - a], [p1![0] + a + b, p1![1] + b - a], [p1![0] + a - b, p1![1] + b + a]];
      return [q0!, q1!, q2!, q0!, q2!, q3!];
    }));
  });
  // the triangles in pairs, each pair one stroke's four corners
  const strokes: P2[][] = [];
  const same = (p?: P2, q?: P2): boolean => !!p && !!q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9;
  for (let i = 0; i < flat.length;) {
    const t = flat.slice(i, i + 6);
    if (same(t[0], t[3]) && same(t[2], t[4])) { strokes.push([t[0]!, t[1]!, t[2]!, t[5]!]); i += 6; } else { strokes.push(t.slice(0, 3)); i += 3; }
  }
  for (const side of [-1, 1]) {
    const at = ([u, v]: P2): P2 => {
      const t = u + (l.lean ?? 0) * v;
      const d = side < 0 ? l.d + t : (l.ends === undefined ? l.d + width : l.ends - l.d) - t;
      return [d, l.y + (l.slope ?? 0) * (d - l.d) + v];
    };
    (l.on === "cabin" ? onCabin : onBoom)(m, l.mat, strokes.map((q) => q.map(at)), side, 0.012);
  }
}

// --- the engine and gearbox housing --------------------------------------------------------------------

const NACELLE = { z: 0.333, y: 3.27, r: 0.326 };
/** The two engines' cowls side by side: a half section, an arch on a straight foot in the roof. */
const nacelleSection = (r: number): P2[] => [
  ...Array.from({ length: 10 }, (_, k): P2 => { const t = Math.PI * (1 - k / 9); return [k === 0 ? 0 : NACELLE.z + r * Math.cos(t), NACELLE.y + r * Math.sin(t)]; }),
  [NACELLE.z + r + 0.015, 3.0], [0.72, 2.7],
];
/** The gearbox housing behind the step: its half section at full height. */
const HUMP: P2[] = [[0, 3.915], [0.2, 3.9], [0.34, 3.84], [0.45, 3.7], [0.58, 3.55], [0.7, 3.38], [0.77, 3.15], [0.82, 2.9], [0.88, 2.55]];
/** Its stations: d, top, width factor. */
const HUMP_AT = [[3.85, 3.88, 0.97], [3.92, 3.915, 1], [5.6, 3.915, 1], [6.3, 3.88, 0.98], [6.7, 3.78, 0.93], [7.1, 3.62, 0.85], [7.45, 3.42, 0.75], [7.8, 3.2, 0.62]] as const;
const humpSection = ([, top, w]: readonly [number, number, number]): P2[] => HUMP.map(([z, y]): P2 => [z * w, 2.55 + ((y - 2.55) * (top - 2.55)) / (3.915 - 2.55)]);
const EXHAUST = { d: 4.75, y: 3.28 };

/** A round intake facing forward: a rounded lip, the duct, a dark face with the bullet in it. */
function intake(m: MeshBuilder, mat: string, d: number, z: number, y: number, r: number, bullet: number): void {
  const n = 14;
  const at = (dd: number, rr: number): Station => ({ a: X(dd), sec: circle(n, z, y, rr) });
  const st = [at(d + 0.16, r), at(d + 0.03, r), at(d, r * 0.9)];
  body(m, mat, "x", st);
  annulus(m, mat, "x", st[2]!.sec, circle(n, z, y, r * 0.8), st[2]!.a, 1);
  const out: Vec3[] = [];
  const [i0, i1] = [circle(n, z, y, r * 0.8), circle(n, z, y, r * 0.7)];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const [a, b, c, e]: Vec3[] = [[X(d), i0[k]![1], i0[k]![0]], [X(d), i0[j]![1], i0[j]![0]], [X(d + 0.12), i1[j]![1], i1[j]![0]], [X(d + 0.12), i1[k]![1], i1[k]![0]]];
    m.facets("duct", [a!, b!, c!, a!, c!, e!], [0, y - i0[k]![1], z - i0[k]![0]]);
    out.push(e!, c!, [X(d + 0.12), y, z]);
  }
  m.facets("slot", out, [1, 0, 0]);
  if (bullet > 0) fan(m, "duct", "x", circle(10, z, y, bullet), X(d + 0.115), 1, [X(d + 0.01), y, z]);
}

// --- the liveries ------------------------------------------------------------------------------------

interface Paint {
  cabin: Region[]; cabinBase: string;
  boom: Region[]; boomBase: string;
  fin: Region[]; finBase: string;
  housing: string; tank: string; stab: string; gear: string; blade: string;
  /** The frames between the cockpit's panes, the seams, the fan's box under the boom. */
  frame: string; seam: string; radar: string | null;
  letters: Letters[];
  emblem?: string;
}

const lined = (off: number) => (d: number): number => windowLine(d) + off;

/** CCCP-25269: white over a blue band with two white lines, a light grey belly, the nose blue. */
function aeroflot(): Paint {
  const [blue, grey] = ["aeroflotBlue", "aeroflotGrey"];
  /** The nose's blue block, up to the roof over the cockpit; the lines and the belly's grey end on its raked lower edge. */
  const nose = [
    area(blue, [[-0.1, 0.8], [0.52, 0.8], [0.98, 1.44], [0.98, 2.6], [0.8, 2.68], [-0.1, 2.68]]),
    area(blue, [[0.98, 1.6], [1.86, 1.6], [1.86, 2.54], [0.98, 2.6]]),
    area("white", [[0.5, 0.8], [0.62, 0.8], [1.07, 1.42], [0.98, 1.44]]),
  ];
  const along2 = (mat: string, a: number, b: number, d0: number, d1: number): Region[] => {
    const ds = [d0, ...[8.5, 16.4].filter((d) => d > d0 && d < d1), d1];
    const y = (f: number) => (d: number): number => lerp(curve(BOOM_TOP, d), curve(BOOM_FOOT, d), f);
    return band(mat, ds, y(a), y(b));
  };
  return {
    cabinBase: "white", boomBase: "white", finBase: "white",
    cabin: [
      ...nose,
      ...band(blue, [0, 10.3], lined(0.4), lined(-0.47)), ...band("white", [0, 10.3], lined(-0.46), lined(-0.55)),
      ...band(blue, [0, 10.3], lined(-0.55), lined(-0.63)), ...band("white", [0, 10.3], lined(-0.62), lined(-0.7)),
      ...band(grey, [0, 10.3], lined(-0.7), () => 0.3),
    ],
    boom: [...along2(blue, 0.2, 0.43, 7, 11.2), ...along2(blue, 0.3, 0.46, 14.6, 16.4), ...along2(blue, 0.56, 0.72, 14.6, 17.36)],
    fin: [area("aeroflotRed", [[17.12, 2.95], [17.5, 2.95], [17.68, 3.2], [17.33, 3.2]])],
    housing: "white", tank: grey, stab: "white", gear: grey, blade: "blade",
    frame: blue, seam: "seam", radar: null, emblem: blue,
    letters: [
      { text: "A\u042dPO\u0424\u041bOT", mat: blue, on: "cabin", d: 3.65, y: 2.36, h: 0.27, w: 0.95, bar: 0.24, slope: -0.03, lean: 0.12 },
      { text: "M\u0418-8", mat: "white", on: "cabin", d: 1.73, y: 2.0, h: 0.115, w: 0.58, bar: 0.24 },
      { text: "CCCP-25269", mat: "slot", on: "boom", d: 11.42, y: 2.43, h: 0.33, w: 0.66, bar: 0.19, slope: -0.045 },
    ],
  };
}

/** RA-22841: a yellow cabin, black above and behind a line falling aft, the boom and fin red. */
function utair(): Paint {
  const [yellow, black, red, navy] = ["utairYellow", "utairBlack", "utairRed", "utairNavy"];
  const fall: Knots = [[3.2, 2.98], [4.2, 2.9], [5.5, 2.71], [6.9, 2.38], [7.6, 2.07], [8.1, 1.7], [8.5, 1.27], [8.9, 0.6], [8.95, 0.3], [10.3, 0.3]];
  return {
    cabinBase: yellow, boomBase: black, finBase: red,
    cabin: band(black, fall.map((k) => k[0]), () => 3.2, (d) => line(fall, d)),
    boom: [area(red, [[11.15, 2.0], [18, 2.0], [18, 3.5], [10.2, 3.5]])],
    fin: [
      area("white", [[17.05, 2.98], [18.2, 2.98], [18.2, 3.12], [17.05, 3.12]], [beside([16.9, 2.78], [17.46, 3.4], false, 0)]),
      area("flagBlue", [[17.0, 2.84], [18.2, 2.84], [18.2, 2.98], [17.0, 2.98]], [beside([16.9, 2.78], [17.46, 3.4], false, 0)]),
    ],
    housing: black, tank: yellow, stab: black, gear: "darkGrey", blade: "bladeDark",
    frame: yellow, seam: black, radar: red,
    letters: [
      { text: "UT", mat: navy, on: "cabin", d: 2.5, y: 2.42, h: 0.3, w: 0.8, bar: 0.27, slope: -0.03, lean: 0.2, ends: 6.16 },
      { text: "air", mat: navy, on: "cabin", d: 3.06, y: 2.41, h: 0.3, w: 0.55, bar: 0.16, slope: -0.03, lean: 0.2, ends: 6.16 },
      { text: "\u042eT", mat: navy, on: "cabin", d: 1.0, y: 1.24, h: 0.16, w: 0.85, bar: 0.25, lean: 0.2, ends: 2.69 },
      { text: "\u044d\u0439p", mat: navy, on: "cabin", d: 1.34, y: 1.24, h: 0.16, w: 0.62, bar: 0.19, lean: 0.2, ends: 2.69 },
      { text: "M\u0418-8", mat: navy, on: "cabin", d: 1.73, y: 2.0, h: 0.115, w: 0.58, bar: 0.24 },
      { text: "RA-22841", mat: "slot", on: "boom", d: 11.95, y: 2.42, h: 0.32, w: 0.66, bar: 0.19, slope: -0.045 },
    ],
  };
}

const livery = (s: RotorSpec): Paint => (s.schemeKey === "utair" ? utair() : aeroflot());

const palette = (s: RotorSpec): Record<string, MaterialSpec> => {
  const p = airframePalette({ scheme: s.scheme, schemeKey: s.schemeKey } as never);
  // the colours of the photographed helicopters
  const own: Record<string, MaterialSpec> = s.schemeKey === "utair"
    ? { utairYellow: { color: "#e6de2c", roughness: 0.4 }, utairBlack: { color: "#2b2a2b", roughness: 0.4 }, utairRed: { color: "#d0311f", roughness: 0.4 }, utairNavy: { color: "#1c3a6e", roughness: 0.4 }, flagBlue: { color: "#2450a8", roughness: 0.45 } }
    : { aeroflotBlue: { color: "#2450b4", roughness: 0.4 }, aeroflotGrey: { color: "#c2c6c9", roughness: 0.45 } };
  return {
    ...p, ...own, glass: { ...p.glass!, color: "#2b3a45" }, frame: { color: "#8d9296", metallic: 0.2, roughness: 0.5 }, seam: { color: "#8f959b", roughness: 0.6 },
    exhaust: { color: "#8b8e90", metallic: 0.3, roughness: 0.45 }, duct: { color: "#54575b", metallic: 0.3, roughness: 0.5 }, blade: { color: "#c3c7ca", roughness: 0.5 }, bladeDark: { color: "#3c3d40", roughness: 0.5 },
    tipRed: { color: "#cf2a36", roughness: 0.45 }, head: { color: "#4b4d50", metallic: 0.3, roughness: 0.5 },
  };
};

// --- the fin -------------------------------------------------------------------------------------------

/** The pylon's rings: height, leading and trailing edge (d), thickness. */
const FIN = [[2.24, 16.25, 17.18, 0.24], [2.5, 16.3, 17.48, 0.27], [2.66, 16.5, 17.6, 0.26], [3.14, 17.08, 17.88, 0.23], [3.5, 17.5, 18.0, 0.21], [3.78, 17.83, 18.1, 0.2]] as const;

function drawFin(m: MeshBuilder, lv: Paint): void {
  const prof: P2[] = [[0, 0], [0.06, 0.3], [0.22, 0.48], [0.5, 0.5], [1, 0.1]];
  for (const side of [-1, 1]) {
    const p = (r: (typeof FIN)[number], [f, t]: P2): Vec3 => [lerp(r[1], r[2], f), r[0], side * t * r[3]];
    const polys: Poly[] = [];
    for (let i = 0; i + 1 < FIN.length; i++) for (let k = 0; k + 1 < prof.length; k++) polys.push([p(FIN[i]!, prof[k]!), p(FIN[i]!, prof[k + 1]!), p(FIN[i + 1]!, prof[k + 1]!), p(FIN[i + 1]!, prof[k]!)]);
    paint(m, lv.fin, lv.finBase, polys, 1, ([, , z]) => [z * side < 0.06 ? -0.3 : 0, 0, side]);
  }
  for (const [r, up] of [[FIN[0], -1], [FIN[FIN.length - 1]!, 1]] as const) {
    const ring = [...prof, ...prof.slice(1).reverse().map(([f, t]): P2 => [f, -t])];
    paint(m, [], lv.finBase, [ring.map(([f, t]): Vec3 => [lerp(r[1], r[2], f), r[0], t * r[3]])], 1, () => [0, up, 0]);
  }
  for (let i = 0; i + 1 < FIN.length; i++) {
    const q = (r: (typeof FIN)[number], s: number): Vec3 => [r[2], r[0], s * 0.1 * r[3]];
    paint(m, lv.fin, lv.finBase, [[q(FIN[i]!, -1), q(FIN[i]!, 1), q(FIN[i + 1]!, 1), q(FIN[i + 1]!, -1)]], 1, () => [1, 0, 0]);
  }
}

// --- tanks and undercarriage -------------------------------------------------------------------------------

/** The external tanks: d, radius, height of the axis. Starboard carries the cabin heater ahead of the tank in one long fairing. */
const TANKS: Record<"port" | "starboard", ReadonlyArray<readonly [number, number, number]>> = {
  port: [[3.7, 0.08, 1.12], [3.74, 0.17, 1.12], [3.86, 0.255, 1.12], [4.05, 0.31, 1.12], [6.3, 0.31, 1.04], [6.6, 0.285, 1.03], [6.85, 0.21, 1.02], [7.0, 0.1, 1.02]],
  starboard: [[2.08, 0.15, 1.17], [2.12, 0.17, 1.17], [2.7, 0.225, 1.15], [3.2, 0.29, 1.13], [3.7, 0.31, 1.12], [6.2, 0.31, 1.04], [6.55, 0.28, 1.03], [6.8, 0.2, 1.02], [6.95, 0.1, 1.02]],
};
const TANK_Z = 1.27;

function drawTanks(m: MeshBuilder, lv: Paint): void {
  for (const side of [-1, 1]) {
    const own = side > 0 ? TANKS.starboard : TANKS.port;
    const st = [...own].reverse().map(([d, r, y]): Station => ({ a: X(d), sec: circle(10, side * TANK_Z, y, r) }));
    body(m, lv.tank, "x", st);
    fan(m, lv.tank, "x", st[0]!.sec, st[0]!.a, -1);
    const front = st[st.length - 1]!;
    fan(m, lv.tank, "x", front.sec, front.a, 1);
    const yAt = (d: number): number => line(own.map(([a, , y]) => [a, y] as const), d);
    // the straps that hold the tank, and the saddle between it and the cabin
    for (const d of side > 0 ? [4.0, 4.65, 5.75] : [4.55, 5.15, 6.1]) {
      const [a, b] = [circle(10, side * TANK_Z, yAt(d), 0.322), circle(10, side * TANK_Z, yAt(d + 0.05), 0.322)];
      m.sweep("strap", "x", b, X(d + 0.05), a, X(d), false);
    }
    for (const d of [4.4, 5.6]) rod(m, lv.tank, [X(d), yAt(d) + 0.1, side * 1.0], [X(d), yAt(d) + 0.1, side * 1.24], 0.16, 4);
    if (side > 0) {
      // the heater's round inlet with its three struts
      m.facets("slot", fanTris(circle(12, TANK_Z, 1.17, 0.12).map(([z, y]): Vec3 => [front.a + 0.006, y, z])), [1, 0, 0]);
      for (let k = 0; k < 3; k++) { const t = (k * 2 * Math.PI) / 3 + Math.PI / 2; rod(m, lv.tank, [front.a + 0.012, 1.17, TANK_Z], [front.a + 0.012, 1.17 + 0.13 * Math.sin(t), TANK_Z + 0.13 * Math.cos(t)], 0.01, 4); }
    }
  }
}

const NOSE = { d: 2.29, r: 0.2975, z: 0.17, w: 0.15 };
const MAIN = { d: 6.55, r: 0.4325, z: 2.25, w: 0.26 };

/** A tyre with rounded shoulders and a dished hub on an axle across the helicopter. */
function tyre(m: MeshBuilder, d: number, z: number, r: number, w: number, hub: string): void {
  const n = 12;
  const y = axleY(0, r, n);
  const ring = (rr: number): Sec => ngon(n, rr, Math.PI / n, X(d), y) as Sec;
  const st = ([[-w / 2, r * 0.86], [-w * 0.28, r], [w * 0.28, r], [w / 2, r * 0.86]] as const).map(([a, rr]): Station => ({ a: z + a, sec: ring(rr) }));
  body(m, "tyre", "z", st);
  for (const s of [-1, 1]) {
    const a = z + (s * w) / 2;
    annulus(m, "tyre", "z", ring(r * 0.86), ring(r * 0.6), a, s);
    fan(m, hub, "z", ring(r * 0.6), a, s, [X(d), y, a - s * w * 0.18]);
    const cap = circle(6, X(d), y, r * 0.2);
    body(m, hub, "z", [{ a: a - s * w * 0.18, sec: cap }, { a: a + s * 0.012, sec: cap }]);
    fan(m, hub, "z", cap, a + s * 0.012, s);
  }
}

function drawGear(m: MeshBuilder, lv: Paint): void {
  m.scope("nose gear", () => {
    const y = axleY(0, NOSE.r, 12);
    for (const s of [-1, 1]) tyre(m, NOSE.d, s * NOSE.z, NOSE.r, NOSE.w, "metalGrey");
    rod(m, "steel", [X(NOSE.d), y, -0.1], [X(NOSE.d), y, 0.1], 0.045, 6);
    // the castor's fork behind the leg, the leg, its collar and scissors, the drag struts to the belly
    rod(m, "metalGrey", [X(NOSE.d), y, 0], [X(2.06), 0.47, 0], 0.05, 6);
    rod(m, "metalGrey", [X(2.05), 0.42, 0], [X(2.03), 0.68, 0], 0.05, 6);
    rod(m, lv.gear, [X(2.03), 0.66, 0], [X(2.0), 1.0, 0], 0.075, 6);
    rod(m, "steel", [X(2.032), 0.645, 0], [X(2.03), 0.685, 0], 0.095, 6);
    rod(m, "steel", [X(1.98), 0.68, 0], [X(1.85), 0.56, 0], 0.022, 4);
    rod(m, "steel", [X(1.85), 0.57, 0], [X(2.02), 0.44, 0], 0.022, 4);
    for (const s of [-1, 1]) rod(m, lv.gear, [X(2.05), 0.7, s * 0.05], [X(2.95), 0.88, s * 0.3], 0.028, 6);
  });
  for (const side of [-1, 1]) m.scope(side > 0 ? "right main gear" : "left main gear", () => {
    const y = axleY(0, MAIN.r, 12);
    const z = side * MAIN.z;
    const x = X(MAIN.d);
    tyre(m, MAIN.d, z, MAIN.r, MAIN.w, "metalGrey");
    const knee: Vec3 = [x, y + 0.02, side * 2.0];
    rod(m, "steel", [x, y, side * 1.97], [x, y, z], 0.06, 6);
    // the shock strut from the axle up to the cabin's side between the last windows: the piston, the cylinder, its collar and foot
    const head: Vec3 = [X(6.2), 2.28, side * 1.21];
    const on2 = (t: number): Vec3 => [lerp(knee[0], head[0], t), lerp(knee[1], head[1], t), lerp(knee[2], head[2], t)];
    rod(m, "metalGrey", knee, on2(0.35), 0.043, 6);
    rod(m, lv.gear, on2(0.3), on2(0.9), 0.066, 6);
    rod(m, "steel", on2(0.285), on2(0.325), 0.08, 6);
    rod(m, "steel", on2(0.6), on2(0.625), 0.08, 6);
    rod(m, "metalGrey", on2(0.88), head, 0.04, 6);
    rod(m, "steel", [head[0], head[1] - 0.09, side * 1.17], [head[0], head[1] + 0.09, side * 1.13], 0.075, 6);
    // the faired half axle aft, the brace ahead
    const wingAt = (sp: number, d0: number, chord: number, yy: number) => ({ s: side * sp, lead: X(d0), chord, thick: 0.075, mid: yy });
    wing(m, lv.gear, "z", [wingAt(0.35, 6.45, 0.72, 0.66), wingAt(2.05, 6.44, 0.22, y)]);
    rod(m, lv.gear, [X(6.48), y, side * 2.02], [X(5.25), 0.76, side * 0.5], 0.04, 6);
    rod(m, "steel", [X(5.25), 0.78, side * 0.42], [X(5.25), 0.7, side * 0.55], 0.06, 6);
  });
}

// --- the helicopter -----------------------------------------------------------------------------------------

const quat = (axis: Vec3, t: number): number[] => [axis[0] * Math.sin(t / 2), axis[1] * Math.sin(t / 2), axis[2] * Math.sin(t / 2), Math.cos(t / 2)];

/** A painted loft of half shells on both sides, closed at both ends. */
function drawLoft(m: MeshBuilder, l: Loft, ds: readonly number[], n: number, regions: readonly Region[], base: string, nose: Vec3, tail: Vec3): void {
  const st = ds.map((d) => ({ d, sec: halfSection(l, d, n) }));
  const [first, last] = [st[0]!, st[st.length - 1]!];
  const cap = (s: { d: number; sec: P2[] }, tip: Vec3): Poly[] => s.sec.slice(1).map((q, k): Poly => [[s.d, s.sec[k]![1], s.sec[k]![0]], [s.d, q[1], q[0]], tip]);
  for (const side of [-1, 1]) {
    paint(m, regions, base, shell(st), side, ([d, y, z]) => [d < 1.2 ? -0.6 : d > 9 && l === CABIN ? 0.5 : 0, y - curve(l.waist, d), z]);
    paint(m, regions, base, cap(first, nose), side, () => [-1, 0, 0]);
    paint(m, regions, base, cap(last, tail), side, () => [1, 0, 0]);
  }
}

/** Builds the Mi-8; the rotors' parts, pivots' order and clips are the rotor kit's. */
export function mi8(s: RotorSpec): MeshBuilder {
  const m = new MeshBuilder({ ...palette(s), strap: { color: "#3a3c40", roughness: 0.6 } });
  const lv = livery(s);
  m.part("airframe", [0, 0, 0], () => {
    m.scope("fuselage", () => {
      const sliding = area("glass", SLIDING);
      // the clamshell doors meet on the centre line
      const meet: Region = { mat: lv.seam, d0: 8.02, d1: 10.05, halves: [[1, 0, 0, 8.02], [0, 0, -1, -0.012], [0, -1, 0, -2.15]] };
      m.scope("skin", () => drawLoft(m, CABIN, STATIONS, HALF_SIDES, [...PANES, sliding, meet, ...lv.cabin], lv.cabinBase, [0, 1.64, 0], [10.125, 2.27, 0]));
      m.scope("boom", () => drawLoft(m, BOOM, BOOM_STATIONS, BOOM_SIDES, lv.boom, lv.boomBase, [6.79, 2.7, 0], [17.37, 2.42, 0]));
      m.scope("cabin windows", () => {
        for (const side of [-1, 1]) {
          for (const d of side < 0 ? [2.57, ...WINDOWS] : WINDOWS) porthole(m, cabinZ, d, windowLine(d), side);
          onCabin(m, lv.frame, windowFrame(SLIDING, 0.07), side, 0.012);
        }
      });
      m.scope("doors", () => {
        // the sliding door is to port only, the clamshell doors' edges on both sides
        onCabin(m, lv.seam, strip([DOOR[1]!, DOOR[2]!, DOOR[3]!], 0.024), -1, 0.01);
        onCabin(m, "strap", strip([DOOR[0]!, DOOR[3]!], 0.05), -1, 0.012);
        onCabin(m, "darkGrey", strip([[2.22, 1.5], [2.22, 1.64]], 0.06), -1, 0.02);
        for (const side of [-1, 1]) onCabin(m, lv.seam, strip([[9.9, 2.14], [8.6, 2.16], [8.02, 0.78]], 0.022), side, 0.01);
      });
      m.scope("letters", () => {
        for (const l of lv.letters) lettering(m, l);
        // the winged emblem over the port door and ahead of the starboard windows
        if (lv.emblem) for (const side of [-1, 1]) {
          const at = (p: P2): Vec3 => onSkin(cabinZ, 2.75 + p[0], 2.52 + p[1], side, 0.012);
          for (const q of [[[0, 0.1], [-0.05, 0.03], [0, -0.07], [0.05, 0.03]], ...[-1, 1].flatMap((f) => [[[f * 0.06, 0.02], [f * 0.33, 0.075], [f * 0.3, 0.035], [f * 0.06, -0.015]], [[f * 0.06, -0.025], [f * 0.24, 0.02], [f * 0.21, -0.015], [f * 0.06, -0.055]]])] as P2[][]) m.facets(lv.emblem, fanTris(q.map(at)), [0, 0, side]);
        }
      });
      m.scope("engine housing", () => {
        const front = [2.1, 3.9].map((d) => ({ d, sec: nacelleSection(NACELLE.r) }));
        const rear = HUMP_AT.map((h) => ({ d: h[0], sec: humpSection(h) }));
        const louvres = [0, 1, 2, 3].map((k) => area("slot", [[6.95 + k * 0.11, 3.14 - k * 0.01], [7.0 + k * 0.11, 3.14 - k * 0.01], [6.86 + k * 0.11, 3.42 - k * 0.055], [6.81 + k * 0.11, 3.42 - k * 0.055]]));
        for (const side of [-1, 1]) {
          paint(m, [], lv.housing, shell(front), side, ([, y, z]) => [0, y - NACELLE.y, (z - NACELLE.z) || 0.01]);
          paint(m, [], lv.housing, [[[front[0]!.d, 2.7, 0], ...front[0]!.sec.map(([z, y]): Vec3 => [front[0]!.d, y, z])]], side, () => [-1, 0, 0]);
          paint(m, louvres, lv.housing, shell(rear), side, ([d, y, z]) => [d > 6 ? 0.3 : 0, y - 2.9, z * 1.6]);
          paint(m, [], lv.housing, [[[rear[0]!.d, 2.55, 0], ...rear[0]!.sec.map(([z, y]): Vec3 => [rear[0]!.d, y, z])]], side, () => [-1, 0, 0]);
          intake(m, lv.housing, 1.97, side * NACELLE.z, NACELLE.y, NACELLE.r - 0.006, 0.075);
          // the exhaust: a pipe out of the side, open to its dark duct
          const pipe = (r: number, z: number): Station => ({ a: side * z, sec: circle(14, X(EXHAUST.d), EXHAUST.y, r) });
          const [p0, p1, p2] = [pipe(0.39, 0.5), pipe(0.37, 0.93), pipe(0.345, 0.93)];
          body(m, "exhaust", "z", [p0, p1]);
          annulus(m, "exhaust", "z", p1.sec, p2.sec, p1.a, side);
          const back = pipe(0.33, 0.8);
          for (let k = 0; k < 14; k++) {
            const j = (k + 1) % 14;
            const v = (st: Station, i: number): Vec3 => [st.sec[i]![0], st.sec[i]![1], st.a];
            m.facets("duct", [v(p2, k), v(p2, j), v(back, j), v(p2, k), v(back, j), v(back, k)], [X(EXHAUST.d) - p2.sec[k]![0], EXHAUST.y - p2.sec[k]![1], 0]);
          }
          fan(m, "slot", "z", back.sec, back.a, side);
        }
        intake(m, lv.housing, 3.7, 0, 3.62, 0.275, 0.05); // the oil cooler's fan over the engines
      });
      m.scope("mast", () => {
        // the gearbox's collar, the swashplate that stands still and its three jacks
        const at = (r: number): Ring => ngon(10, r, 0, X(MAST_D), 0);
        m.loft("head", at(0.36), 3.86, at(0.27), 3.98);
        m.loft("metalGrey", at(0.13), 3.98, at(0.12), 4.35);
        m.loft("head", at(0.27), 3.98, at(0.13), 4.0);
        m.loft("head", at(0.2), 4.0, at(0.32), 4.04);
        m.loft("head", at(0.32), 4.04, at(0.32), 4.09);
        m.loft("head", at(0.32), 4.09, at(0.125), 4.1);
        for (let k = 0; k < 3; k++) { const t = (k * 2 * Math.PI) / 3 + 0.4; rod(m, "steel", [X(MAST_D) + 0.4 * Math.cos(t), 3.8, 0.4 * Math.sin(t)], [X(MAST_D) + 0.29 * Math.cos(t), 4.06, 0.29 * Math.sin(t)], 0.03, 6); }
      });
      m.scope("tanks", () => drawTanks(m, lv));
      m.scope("aerials", () => {
        plate(m, lv.housing, [X(8.75), 3.2, 0], [-1, 0, 0], [0, 1, 0], [[0, 0], [0.09, 0], [0.33, 0.62], [0.27, 0.62]], 0.03);
        plate(m, lv.housing, [X(10.3), 3.06, 0], [-1, 0, 0], [0, 1, 0], [[0, 0], [0.09, 0], [0.27, 0.45], [0.21, 0.45]], 0.03);
        const b = (r: number): Ring => ngon(8, r, 0, X(10.95), 0);
        m.loft("metalGrey", b(0.07), 3.0, b(0.07), 3.07);
        m.loft("tipRed", b(0.06), 3.07, b(0.035), 3.19);
        for (const side of [-1, 1]) {
          // the pitot heads either side of the nose
          const [p, q]: Vec3[] = [[X(0.55), 1.3, side * 0.72], [X(0.38), 0.96, side * 0.98]];
          rod(m, "metalGrey", p!, q!, 0.018, 4);
          rod(m, "metalGrey", [q![0] - 0.05, q![1], q![2]], [q![0] + 0.12, q![1], q![2]], 0.022, 4);
        }
        if (lv.radar) {
          const box = (hx: number, hz: number, cx: number): Ring => ccwRect(X(cx), hx, hz);
          m.loft(lv.radar, box(0.24, 0.17, 13.4), 1.95, box(0.32, 0.2, 13.4), 2.2);
          m.facets(lv.radar, fanTris(box(0.24, 0.17, 13.4).map(([x, z]): Vec3 => [x, 1.95, z])), [0, -1, 0]);
        }
      });
    });
    m.scope("tail", () => {
      m.scope("fin", () => drawFin(m, lv));
      m.scope("stabilizer", () => { for (const side of [-1, 1]) wing(m, lv.stab, "z", STAB.map((w) => ({ ...w, s: side * w.s }))); });
      m.scope("tail rotor gearbox", () => {
        const [hx, hy] = TAIL_HUB;
        const ring = (r: number): Sec => circle(10, hx, hy, r);
        const st: Station[] = [[-0.27, 0.06], [-0.24, 0.12], [-0.19, 0.13], [-0.15, 0.19], [-0.05, 0.215], [0.06, 0.2], [0.14, 0.13], [0.4, 0.12], [0.44, 0.16], [0.49, 0.16]].map(([a, r]) => ({ a: a!, sec: ring(r!) }));
        body(m, lv.finBase, "z", st);
        fan(m, lv.finBase, "z", st[0]!.sec, st[0]!.a, -1);
        fan(m, "head", "z", st[st.length - 1]!.sec, st[st.length - 1]!.a, 1);
      });
      m.scope("tail skid", () => {
        const foot: Vec3 = [X(16.12), 1.26, 0];
        for (const side of [-1, 1]) rod(m, lv.stab === "white" ? "alloy" : lv.finBase, [X(16.25), 2.2, side * 0.1], foot, 0.024, 5);
        rod(m, lv.stab === "white" ? "alloy" : lv.finBase, [X(15.45), 2.2, 0], foot, 0.024, 5);
        plate(m, "steel", [foot[0], 1.25, 0], [1, 0, 0], [0, 0, 1], [[-0.16, -0.05], [0.12, -0.05], [0.12, 0.05], [-0.16, 0.05]], 0.03);
      });
    });
    m.scope("undercarriage", () => drawGear(m, lv));
  });

  const droops: DroopNode[] = [];
  const mast: Vec3 = [X(MAST_D), ROTOR_Y, 0];
  m.part("rotor", mast, () => m.scope("main rotor", () => drawHead(m, s, lv, droops, mast)));
  m.part("tailrotor", TAIL_HUB, () => m.scope("tail rotor", () => {
    const [hx, hy, hz] = TAIL_HUB;
    const hub = circle(10, hx, hy, 0.11);
    m.sweep("head", "z", hub, hz - 0.13, hub, hz + 0.08);
    const nut = circle(8, hx, hy, 0.06);
    m.sweep("metalGrey", "z", nut, hz + 0.05, nut, hz + 0.17);
    for (let i = 0; i < s.tail.blades; i++) {
      const t = (i * 2 * Math.PI) / s.tail.blades + 0.35;
      const dir: Vec3 = [Math.cos(t), Math.sin(t), 0];
      const e2: Vec3 = [-Math.sin(t) * 0.98, Math.cos(t) * 0.98, 0.2];
      const p = (r: number): Vec3 => [hx + dir[0] * r, hy + dir[1] * r, hz];
      rod(m, "head", p(0.02), p(0.36), 0.055, 6);
      rod(m, "metalGrey", p(0.3), p(0.52), 0.04, 6);
      // the wide blade from its cut-out root, the red field at its tip
      plate(m, "blade", TAIL_HUB, dir, e2, [[0.46, -0.05], [0.6, -0.14], [1.68, -0.14], [1.68, 0.13], [0.6, 0.13], [0.46, 0.05]], 0.03);
      plate(m, "tipRed", TAIL_HUB, dir, e2, [[1.68, -0.14], [1.88, -0.14], [1.88, 0.13], [1.68, 0.13]], 0.03);
      plate(m, "blade", TAIL_HUB, dir, e2, [[1.88, -0.14], [s.tail.r, -0.14], [s.tail.r, 0.13], [1.88, 0.13]], 0.03);
    }
    blurDisc(m, "tailrotor-disc", TAIL_HUB, [0, 0, 1], s.tail.r, 0.09);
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

const ccwRect = (cx: number, hx: number, hz: number): Ring => [[cx + hx, -hz], [cx - hx, -hz], [cx - hx, hz], [cx + hx, hz]];
/** The stabilizer's half span, its chord from the boom to the tip. */
const STAB: readonly AirWingStation[] = [{ s: 0.1, lead: X(14.95), chord: 0.9, thick: 0.1, mid: 2.5 }, { s: 1.85, lead: X(15.12), chord: 0.62, thick: 0.06, mid: 2.47 }];

/** The five-blade head: the barrel under its oil tank, a hinge block, damper and pitch grip a blade, the links up from the turning swashplate. */
function drawHead(m: MeshBuilder, s: RotorSpec, lv: Paint, droops: DroopNode[], [mx, my]: Vec3): void {
  const at = (r: number): Ring => ngon(12, r, 0, mx, 0);
  m.loft("head", at(0.17), my - 0.2, at(0.21), my - 0.11);
  m.loft("head", at(0.21), my - 0.11, at(0.21), my + 0.09);
  m.loft("steel", at(0.13), my + 0.09, at(0.13), my + 0.14);
  m.loft("metalGrey", at(0.155), my + 0.14, at(0.165), my + 0.25);
  m.loft("metalGrey", at(0.165), my + 0.25, at(0.11), my + 0.3);
  // the turning swashplate's star
  m.loft("steel", at(0.27), my - 0.325, at(0.25), my - 0.27);
  for (let i = 0; i < s.main.blades; i++) {
    const t = (i * 2 * Math.PI) / s.main.blades + Math.PI / 4;
    const dir: Vec3 = [Math.cos(t), 0, Math.sin(t)];
    const across: Vec3 = [-Math.sin(t), 0, Math.cos(t)];
    const p = (r: number, a: number, y: number): Vec3 => [mx + dir[0] * r + across[0] * a, my + y, dir[2] * r + across[2] * a];
    // clockwise from above the blades lead with +across: the links and horns are ahead of them
    rod(m, "head", p(0.2, 0.05, -0.295), p(0.37, 0.24, -0.29), 0.03, 4);
    rod(m, "steel", p(0.365, 0.24, -0.31), p(0.45, 0.235, -0.02), 0.02, 4);
    rod(m, "head", p(0.1, 0, 0), p(0.3, 0, 0), 0.1, 8);
    const node = `rotor-blade-${i + 1}`;
    droops.push({ node, axis: [Math.sin(t), 0, -Math.cos(t)] });
    m.spin(node, [mx, my - 0.02, 0], () => {
      // the flapping hinge across the arm, the drag hinge upright with the damper beside it, the grip, the blade's fork
      rod(m, "steel", p(0.31, -0.14, 0), p(0.31, 0.14, 0), 0.07, 6);
      rod(m, "head", p(0.3, 0, 0), p(0.56, 0, 0), 0.07, 6);
      rod(m, "steel", p(0.52, 0, -0.11), p(0.52, 0, 0.12), 0.06, 6);
      rod(m, "metalGrey", p(0.26, -0.13, 0.07), p(0.6, -0.12, 0.05), 0.035, 4);
      rod(m, "head", p(0.55, 0, 0), p(0.98, 0, 0), 0.085, 6);
      rod(m, "head", p(0.62, 0.05, -0.005), p(0.44, 0.25, -0.01), 0.03, 4);
      rod(m, "steel", p(0.97, 0, 0), p(1.03, 0, 0), 0.105, 6);
      // the bare spar out to the first pocket, then the full chord with a trimmed tip
      const e2: Vec3 = [across[0] * 0.995, 0.09, across[2] * 0.995];
      const o: Vec3 = [mx, my, 0];
      plate(m, lv.blade, o, dir, e2, [[1.0, -0.07], [1.3, -0.02], [2.05, -0.02], [2.05, 0.26], [1.25, 0.22], [1.0, 0.07]], 0.06);
      plate(m, lv.blade, o, dir, e2, [[2.05, -0.26], [s.main.r, -0.26], [s.main.r, 0.18], [s.main.r - 0.12, 0.26], [2.05, 0.26]], 0.045);
    });
  }
  blurDisc(m, "rotor-disc", [mx, my, 0], [0, 1, 0], s.main.r, 0.07);
}

/** The distant Mi-8: cabin and boom as one skin with their paint, the stepped housing, the raked pylon, tanks, both rotors, the gear. */
export function mi8Lod(s: RotorSpec): MeshBuilder {
  const lv = livery(s);
  const lod = (mat: string): string => (mat === "glass" ? LOD_GLASS : mat);
  const joined = (d: number): P2[] => {
    if (d >= 10.1) return halfSection(BOOM, d, HALF_SIDES);
    const own = halfSection(CABIN, d, HALF_SIDES);
    if (d < 7.4) return own;
    // the boom's back over the closing cabin
    const [t0, t1] = [curve(CROWN, d), curve(BOOM_TOP, d)];
    const [w, y0] = [curve(HALF, d), curve(WAIST, d)];
    return own.map(([z, y]): P2 => { const u = Math.max(0, (y - y0) / (t0 - y0)); return [lerp(z, z * Math.min(1, curve(BOOM.half, d) / w), u), y + u * (t1 - t0)]; });
  };
  const skin = (p: Vec3): string => {
    const q: Vec3 = [LENGTH / 2 - p[0], p[1], Math.abs(p[2])];
    if (q[0] < 1.75) return q[1] > 1.95 && q[1] < 2.72 && q[0] < 1.7 ? LOD_GLASS : q[0] < 0.22 ? LOD_GLASS : lod(materialAt(lv.cabin, lv.cabinBase, q));
    if (q[0] > 10.1 || (q[0] > 7.6 && q[1] > 2.45)) return lod(materialAt(lv.boom, lv.boomBase, q));
    return lod(materialAt(lv.cabin, lv.cabinBase, q));
  };
  const sec = (half: P2[]): P2[] => [...half.map(([z, y]): P2 => [z, y]), ...half.slice(1, -1).reverse().map(([z, y]): P2 => [-z, y])].reverse();
  const ds = [...STATIONS.filter((d) => d < 10), ...BOOM_STATIONS.filter((d) => d > 10.1)];
  const nacelles = (d: number, top: number): { d: number; sec: P2[] } => ({ d, sec: [[0, top], [0.4, top], [0.66, 3.3], [0.7, 2.5]] });
  const housing = [nacelles(2.0, 3.55), nacelles(3.8, 3.6), ...[HUMP_AT[0], HUMP_AT[3], HUMP_AT[6]].map((h) => ({ d: h[0], sec: humpSection(h) }))];
  const pod = (st: Array<{ d: number; sec: P2[] }>) => [...st].reverse().map((c) => ({ a: X(c.d), sec: sec(c.sec) }));
  return airLod({
    palette: palette(s), axis: "x",
    fuselage: [...ds].reverse().map((d) => ({ a: X(d), sec: sec(joined(d)) })),
    nose: [LENGTH / 2, 1.64, 0], tail: [X(17.37), 2.42, 0],
    paint: (_s, _a, p) => skin(p),
    keep: [X(1.8), X(7.8), X(10.4)],
    wings: [{ axis: "z", stations: STAB, mirror: true, mat: lv.stab }],
    fins: [{ chordAxis: "x", rings: [FIN[1], FIN[5]].map(([y, a, b, t]) => [y, X(a), b - a, t, 0] as const), bands: [[0, lv.finBase]] }],
    engines: [],
    pods: [{ axis: "x", stations: pod(housing), mat: lv.housing, sides: 5 }],
    parts: [
      { draw: (m) => {
        const [mx, my] = [X(MAST_D), ROTOR_Y];
        for (let i = 0; i < s.main.blades; i++) {
          const t = (i * 2 * Math.PI) / s.main.blades + Math.PI / 4;
          const [c, sn] = [Math.cos(t), Math.sin(t)];
          const q = (r: number, a: number, y: number): Vec3 => [mx + r * c - a * sn, my + y, r * sn + a * c];
          const y = i * 0.012;
          lodPolygon(m, lv.blade, [q(0.1, -0.2, y), q(s.main.r, -0.26, y), q(s.main.r, 0.26, y), q(0.1, 0.2, y)], [0, 1, 0]);
          lodPolygon(m, lv.blade, [q(0.1, -0.2, y - 0.005), q(s.main.r, -0.26, y - 0.005), q(s.main.r, 0.26, y - 0.005), q(0.1, 0.2, y - 0.005)], [0, -1, 0]);
        }
      } },
      { optional: 1, draw: (m) => lodBar(m, "darkGrey", [X(MAST_D), 3.8, 0], [X(MAST_D), 4.6, 0], 0.22, 3) },
      { optional: 3, draw: (m) => lodBlurDisc(m, [X(MAST_D), ROTOR_Y, 0], [0, 1, 0], s.main.r, 0.1, 10) },
      { optional: 4, draw: (m) => {
        const [hx, hy, hz] = TAIL_HUB;
        for (const [dz, nz] of [[0.02, 1], [-0.02, -1]] as const) lodPolygon(m, "blade", [[hx - 1.9, hy - 0.13, hz + dz], [hx + 1.9, hy - 0.13, hz + dz], [hx + 1.9, hy + 0.13, hz + dz], [hx - 1.9, hy + 0.13, hz + dz]], [0, 0, nz]);
      } },
      { optional: 0, draw: (m) => { for (const side of [-1, 1]) lodBar(m, lv.gear, [X(MAIN.d), 0.45, side * 2.1], [X(6.2), 2.28, side * 1.2], 0.09, 3); } },
      { draw: (m) => {
        lodAxleWheel(m, "darkGrey", "z", X(NOSE.d), NOSE.r, NOSE.r, -0.24, 0.24, 4);
        for (const side of [-1, 1]) {
          lodAxleWheel(m, "darkGrey", "z", X(MAIN.d), MAIN.r, MAIN.r, side * 2.12, side * 2.38, 4);
          lodBar(m, lv.tank, [X(6.9), 1.05, side * TANK_Z], [X(side > 0 ? 2.3 : 3.8), 1.13, side * TANK_Z], 0.36, 3);
        }
      } },
    ],
  });
}
