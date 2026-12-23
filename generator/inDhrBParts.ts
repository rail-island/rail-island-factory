// The measures of the Darjeeling B class and the small drawing tools its modules share (inDhrB.ts,
// inDhrBFront.ts, inDhrBCab.ts, inDhrBMotion.ts). Lengths in metres, x from the front coupler head rearward, y up
// from the rail, z across (+z the right side).
//
// Measured on the side photograph of 782 at Siliguri shed (1280 px wide; assets/dhr-b-class): the 5 ft 6 in
// wheelbase is 310 px at the wheels, 185 px/m; the camera 6.5 m from the centre line at 1.5 m over the rail (the
// roof's near and far edges, the near and far rail), so 176 px/m on the centre line and 206 px/m on the side
// sheets. The photographs of 805 and 792 give the same heights within 5 cm.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt, Steam } from "./steamParts.ts";

export const DHRB = {
  /** Over the central couplers. */
  length: 5.75,
  axles: [2.07, 3.75],
  driver: 0.66,
  boiler: { y: 1.24, r: 0.4 },
  smokebox: { x0: 0.47, x1: 1.1, r: 0.43 },
  chimney: { x: 0.86, top: 2.66, r: 0.125 },
  /** The saddle tank: 1.7 m across, 0.87 m deep, its widest at the boiler's height. */
  tank: { x0: 1.1, x1: 2.12, half: 0.85, foot: 1.03, top: 1.9 },
  dome: { x: 2.48, r: 0.3, top: 2.2 },
  /** The side sheet: its front, the step of its foot behind the motion, its rear edge; the two foots and the bead's two heights. */
  sheet: { x0: 2.88, step: 4.06, x1: 5.285, high: 1.155, deck: 0.645, top: 1.655, waist: 1.545, half: 1.08 },
  /** The coal rails over the sheets. */
  rails: { x1: 4.76, top: 1.89 },
  /** The cab front with its two windows, the wings raked forward from it. */
  front: { x: 4.76, window: { z0: 0.3, z1: 0.66, y0: 1.88, y1: 2.24 }, wingTop: 2.27 },
  /** The roof: its eaves at the side, its crown, the front that droops, the rounded rear. */
  roof: { x0: 4.1, bend: 4.47, x1: 5.72, half: 1.12, eaves: 2.38, crown: 2.6, droop: 0.25 },
  /** The footplate: its top and foot, where it starts, its half width. */
  deck: { y0: 0.585, y1: 0.655, x0: 2.62, half: 1.12 },
  /** The low curved panel round the rear left corner. */
  panelTop: 0.95,
  /** The plate frames: the front pair, the pair outside the wheels, the rear pair. */
  frames: { front: [0.56, 0.585], outer: [0.822, 0.842], rear: [0.6, 0.625], foot: 0.17 },
  cylinder: { x0: 0.725, x1: 1.175, y: 0.55, z: 0.97 },
};

/** The rear end of the footplate in plan, from the right side round to the left: (x, z). */
export const REAR_EDGE: Pt[] = (() => {
  const right: Pt[] = [[5.2, 1.12], [5.33, 1.1], [5.44, 1.03], [5.52, 0.92], [5.575, 0.76], [5.605, 0.5], [5.62, 0.2]];
  return [...right, ...[...right].reverse().map(([x, z]): Pt => [x, -z])];
})();

/** The roof's underside over |z|, behind its drooping front. */
export function roofArch(z: number): number {
  const k = Math.min(1, Math.abs(z) / DHRB.roof.half);
  return DHRB.roof.crown - (DHRB.roof.crown - DHRB.roof.eaves) * k * k;
}

/** One station of a plate: x, its foot and its top there. Two stations at one x make a step. */
export type Station = [number, number, number];

/**
 * An upright plate along the engine on side s between |z| = z0 and z1, its foot and top given by stations:
 * both faces and every edge, with no wall between the stations.
 */
export function plate(t: Steam, mat: string, s: number, stations: Station[], z0: number, z1: number, inner = mat): void {
  const m = t.m;
  const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];
  const out: Vec3[] = [], back: Vec3[] = [];
  for (let i = 0; i + 1 < stations.length; i++) {
    const [a, b] = [stations[i]!, stations[i + 1]!];
    if (b[0] - a[0] < 1e-6) {
      // a step of the foot, or of the top
      for (const k of [1, 2]) {
        const [ya, yb] = [a[k]!, b[k]!];
        if (Math.abs(ya - yb) < 1e-6) continue;
        // the wall looks forward where the plate grows, rearward where it shrinks
        const grows = k === 1 ? yb < ya : yb > ya;
        m.facets(mat, [P(a[0], ya, z0), P(a[0], yb, z0), P(a[0], yb, z1), P(a[0], ya, z0), P(a[0], yb, z1), P(a[0], ya, z1)], [grows ? 1 : -1, 0, 0]);
      }
      continue;
    }
    out.push(P(a[0], a[1], z1), P(b[0], b[1], z1), P(b[0], b[2], z1), P(a[0], a[1], z1), P(b[0], b[2], z1), P(a[0], a[2], z1));
    back.push(P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[2], z0), P(a[0], a[1], z0), P(b[0], b[2], z0), P(a[0], a[2], z0));
    m.facets(mat, [P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)], [0, -1, 0]);
    m.facets(mat, [P(a[0], a[2], z0), P(b[0], b[2], z0), P(b[0], b[2], z1), P(a[0], a[2], z0), P(b[0], b[2], z1), P(a[0], a[2], z1)], [0, 1, 0]);
  }
  m.facets(mat, out, [0, 0, s]);
  m.facets(inner, back, [0, 0, -s]);
  const [f, l] = [stations[0]!, stations[stations.length - 1]!];
  m.facets(mat, [P(f[0], f[1], z0), P(f[0], f[2], z0), P(f[0], f[2], z1), P(f[0], f[1], z0), P(f[0], f[2], z1), P(f[0], f[1], z1)], [1, 0, 0]);
  m.facets(mat, [P(l[0], l[1], z0), P(l[0], l[2], z0), P(l[0], l[2], z1), P(l[0], l[1], z0), P(l[0], l[2], z1), P(l[0], l[1], z1)], [-1, 0, 0]);
}

/** A flat convex polygon standing across the engine, (z, y) points, between x0 and x1. */
export function across(t: Steam, mat: string, pts: Pt[], x0: number, x1: number): void {
  t.m.sweep(mat, "x", pts, t.X(x1), pts, t.X(x0));
}

/** The underside of a ring (model X, z) at y, for a cap or collar that overhangs what it stands on. */
export function under(t: Steam, mat: string, ring: ReadonlyArray<readonly [number, number]>, y: number): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) for (const p of [ring[0]!, ring[i]!, ring[i + 1]!]) pts.push([p[0], y, p[1]]);
  t.m.facets(mat, pts, [0, -1, 0]);
}

/** An upright round post or collar closed at both ends. */
export function collar(t: Steam, mat: string, x: number, z: number, y0: number, y1: number, r: number, n: number): void {
  t.cylY(mat, x, z, y0, y1, r, n);
  under(t, mat, ngon(n, r, 0, t.X(x), z), y0);
}

/** A flat plate lying at y0..y1, its outline (x, z) in the engine's own x: wound outward whichever way it is given. */
export function slabXZ(t: Steam, mat: string, outline: Pt[], y0: number, y1: number, foot = true): void {
  const ring: Pt[] = outline.map(([x, z]): Pt => [t.X(x), z]);
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % ring.length]!];
    area += a[0] * b[1] - b[0] * a[1];
  }
  // a ring running clockwise in (x, z) is the one the lofts wall outward from
  const r: Pt[] = area < 0 ? ring : ring.slice().reverse();
  t.m.prism(mat, r, y0, y1);
  if (foot) under(t, mat, r, y0);
}

const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vec3): Vec3 => {
  const L = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / L, a[1] / L, a[2] / L];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A bent pipe or rail through (x, y, z) points, `n`-sided, mitred at its bends and closed at both ends. */
export function pipe(t: Steam, mat: string, path: Vec3[], r: number, n = 6): void {
  const p = path.map((q): Vec3 => [t.X(q[0]), q[1], q[2]]);
  const dirs: Vec3[] = [];
  for (let i = 0; i + 1 < p.length; i++) dirs.push(unit(minus(p[i + 1]!, p[i]!)));
  const first = dirs[0]!;
  const seed: Vec3 = Math.abs(first[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
  const v0 = unit(cross(first, seed));
  const u0 = cross(v0, first);
  // the ring square to the first length, then slid along each length onto the mitre at its end
  let ring: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
    ring.push([p[0]![0] + u0[0] * c + v0[0] * s, p[0]![1] + u0[1] * c + v0[1] * s, p[0]![2] + u0[2] * c + v0[2] * s]);
  }
  const cap = (at: Vec3[], normal: Vec3) => {
    const pts: Vec3[] = [];
    for (let k = 1; k + 1 < n; k++) pts.push(at[0]!, at[k]!, at[k + 1]!);
    t.m.facets(mat, pts, normal);
  };
  cap(ring, [-first[0], -first[1], -first[2]]);
  for (let i = 0; i < dirs.length; i++) {
    const d = dirs[i]!;
    const next = i + 1 < dirs.length ? dirs[i + 1]! : d;
    const cut = unit([d[0] + next[0], d[1] + next[1], d[2] + next[2]]);
    const slope = d[0] * cut[0] + d[1] * cut[1] + d[2] * cut[2];
    const end = p[i + 1]!;
    const moved = ring.map((q): Vec3 => {
      const e = minus(end, q);
      const k = (e[0] * cut[0] + e[1] * cut[1] + e[2] * cut[2]) / slope;
      return [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k];
    });
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n;
      const [a, b, c, e] = [ring[k]!, ring[l]!, moved[l]!, moved[k]!];
      const mid: Vec3 = [(a[0] + b[0]) / 2 - p[i]![0], (a[1] + b[1]) / 2 - p[i]![1], (a[2] + b[2]) / 2 - p[i]![2]];
      const along = mid[0] * d[0] + mid[1] * d[1] + mid[2] * d[2];
      t.m.facets(mat, [a, b, c, a, c, e], [mid[0] - d[0] * along, mid[1] - d[1] * along, mid[2] - d[2] * along]);
    }
    ring = moved;
  }
  cap(ring, dirs[dirs.length - 1]!);
}

/** `pts` given for the right side, on side s. */
export const onSide = (s: number, pts: Vec3[]): Vec3[] => pts.map((p): Vec3 => [p[0], p[1], s * p[2]]);

/** A rivet head: a four-sided point `r` across standing on a face at (x, y, z) that looks along the unit normal n (model axes). */
export function rivet(t: Steam, mat: string, x: number, y: number, z: number, n: Vec3, r = 0.013): void {
  // two directions in the face
  const u: Vec3 = Math.abs(n[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
  const v: Vec3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const c: Vec3 = [t.X(x), y, z];
  const at = (a: number, b: number, h: number): Vec3 => [c[0] + u[0] * a + v[0] * b + n[0] * h, c[1] + u[1] * a + v[1] * b + n[1] * h, c[2] + u[2] * a + v[2] * b + n[2] * h];
  const top = at(0, 0, r * 0.75);
  const foot = [at(r, 0, -0.001), at(0, r, -0.001), at(-r, 0, -0.001), at(0, -r, -0.001)];
  for (let i = 0; i < 4; i++) t.m.facets(mat, [foot[i]!, foot[(i + 1) % 4]!, top], n);
}

/** Rivets at an even pitch along the line from a to b (x, y) on side s at |z| = z. */
export function sideRivets(t: Steam, mat: string, s: number, a: Pt, b: Pt, z: number, pitch = 0.075, r = 0.012): void {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pitch));
  for (let i = 0; i <= n; i++) rivet(t, mat, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, s * z, [0, 0, s], r);
}

/** Painted or cast strokes: polylines of (u, v) in metres from the lettering's foot on the left, read from outside, on side s with its middle at x. */
export function strokes(t: Steam, mat: string, s: number, x: number, y: number, z: number, lines: Pt[][], w: number): void {
  const pts: Vec3[] = [];
  // read from outside, the right side runs rear to front on the page's left to right
  const P = (u: number, v: number): Vec3 => [t.X(x) + s * u, y + v, s * z];
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ex, ey] = [((b[0] - a[0]) / L) * w * 0.5, ((b[1] - a[1]) / L) * w * 0.5];
      const c = [P(a[0] - ex - ey, a[1] - ey + ex), P(b[0] + ex - ey, b[1] + ey + ex), P(b[0] + ex + ey, b[1] + ey - ex), P(a[0] - ex + ey, a[1] - ey - ex)];
      pts.push(c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!);
    }
  }
  t.m.facets(mat, pts, [0, 0, s]);
}
