// The shape the parts of the CSD M 131.1 (dmuM131.ts) share, metres, read from photographs of M 131.1238,
// .1228, .1463 and .1116 (assets/csd-m131/SOURCES.md): five cameras solved together from the buffers, wheels,
// windows, lamps and doors, about 2 px rms; +-0.02 m along the car, +-0.01 m in height.
//
// The car is the same turned end for end (one door alone at each side's left end as seen from outside, a door
// and a window at its right end), so a side is laid out once, for +Z, and turned half round for -Z (`turn`).

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export type Pt = [number, number];

/** |x| of the end walls, where the end's own shell meets the body, and where the sides start to draw in. */
export const TIP = 5.553, JOIN = 5.4, TAPER = 3.652;
/** Half widths: the saloon's, and the end's at the (unrounded) corner. */
export const HALF = 1.5, END_HALF = 1.124;
/** Heights: the sides' foot, the white line, the gutter, the crown. */
export const FOOT = 0.789, LINE0 = 1.84, LINE1 = 1.913, GUTTER = 2.905, CROWN = 3.377;
/** The sides' angle to the car's axis, and the vertical corners' radius. */
const SLOPE = (HALF - END_HALF) / (TIP - TAPER), RADIUS = 0.11;

/** The side's half width at x. */
export const halfAt = (x: number): number => HALF - Math.max(0, Math.abs(x) - TAPER) * SLOPE;

/** The +Z side's layout turned half round for s = -1. */
export const turn = (s: number, x: number, y: number, z: number): Vec3 => [s * x, y, s * z];

/** One end's outline seen from above, from the middle of the end wall round its corner: [d behind the tip, lat] and the outward normal there. */
export interface PlanPoint { d: number; lat: number; nd: number; nl: number }
export function cornerPlan(steps: number): PlanPoint[] {
  const full = Math.PI / 2 - Math.atan(SLOPE);
  const a = END_HALF - RADIUS * Math.tan(full / 2);
  const out: PlanPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (full * i) / steps;
    out.push({ d: RADIUS * (1 - Math.cos(t)), lat: a + RADIUS * Math.sin(t), nd: -Math.cos(t), nl: Math.sin(t) });
  }
  return out;
}

/** Half the flat part of the end wall. */
export const FLAT = cornerPlan(1)[0]!.lat;

const same = (a: Vec3, b: Vec3): boolean => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6;

/** Four corners as two triangles looking along `n`; a side of no length leaves its triangle out. */
export function quad(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  if (!same(a, b) && !same(b, c)) m.facets(mat, [a, b, c], n);
  if (!same(c, d) && !same(d, a)) m.facets(mat, [a, c, d], n);
}

/** An upright part turned about (x, z) of the +Z side's layout: stations [height, radius], bottom first, closed at both ends. */
export function post(m: MeshBuilder, mat: string, s: number, x: number, z: number, st: readonly Pt[], n: number): void {
  const [cx, , cz] = turn(s, x, 0, z);
  for (let i = 0; i + 1 < st.length; i++) m.loft(mat, ngon(n, st[i]![1], 0, cx, cz), st[i]![0], ngon(n, st[i + 1]![1], 0, cx, cz), st[i + 1]![0], i + 2 === st.length);
  const foot = ngon(n, st[0]![1], 0, cx, cz).map((q): Vec3 => [q[0], st[0]![0], q[1]]);
  const tris: Vec3[] = [];
  for (let i = 1; i + 1 < n; i++) tris.push(foot[0]!, foot[i]!, foot[i + 1]!);
  m.facets(mat, tris, [0, -1, 0]);
}

/** A box of the +Z side's layout, turned for s. */
export function box(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  const [a, b] = s > 0 ? [x0, x1] : [-x1, -x0];
  const [c, d] = s > 0 ? [z0, z1] : [-z1, -z0];
  m.sweep(mat, "x", [[c, y0], [d, y0], [d, y1], [c, y1]], a, [[c, y0], [d, y0], [d, y1], [c, y1]], b);
}

export function rod(m: MeshBuilder, mat: string, s: number, a: Vec3, b: Vec3, r: number, n = 6, ends = true): void {
  m.rod(mat, turn(s, a[0], a[1], a[2]), turn(s, b[0], b[1], b[2]), r, n, ends);
}

/** Lettering on the side, centred at x, its foot at y, following the drawn-in ends. */
export function sideText(m: MeshBuilder, mat: string, s: number, text: string, x: number, y: number, h: number, proud = 0.006, wide = 0.58): void {
  const [w, gap] = [h * wide, h * 0.17];
  const u0 = x - strokeWidth(text, w, gap) / 2;
  m.facets(mat, strokeText(text, u0, y, h, w, gap, false, h * 0.16).map(([u, v]): Vec3 => turn(s, u, v, halfAt(u) + proud)), [0, 0, s]);
}

/**
 * The roof's shoulder, [inset from its eave, height over the gutter]: the same rounding along the sides
 * and round the ends, so an end is a dome no deeper than the shoulder.
 */
const SHOULDER: Pt[] = [[0, 0], [0.006, 0.06], [0.03, 0.115], [0.075, 0.155], [0.14, 0.185]];
/** The crown's height over the shoulder's top by the distance behind the tip: the roof still climbs to where the sides are full. */
const ARCH: Pt[] = [[0, 0], [0.11, 0], [0.4, 0.075], [0.95, 0.17], [1.9, 0.255], [3.2, CROWN - GUTTER - 0.185], [TIP, CROWN - GUTTER - 0.185]];
/** How far the eave stands out over the walls. */
const EAVE = 0.03;

export function lerp(t: readonly Pt[], x: number): number {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (x <= t[i]![0]) return t[i - 1]![1] + ((x - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
}
const TOP = SHOULDER[SHOULDER.length - 1]!;
/** The roof's surface over (x, z), inside the shoulder. */
export function roofY(x: number, z: number): number {
  const f = Math.min(1, Math.abs(z) / (halfAt(x) + EAVE - TOP[0]));
  return GUTTER + TOP[1] + lerp(ARCH, TIP - Math.abs(x)) * (1 - f * f);
}

/** The roof: its shoulder swept round the car's whole outline, the arched crown inside it, the sheets' joints. */
export function m131Roof(m: MeshBuilder): void {
  // a quarter of the outline from the end's middle to the car's, then its three mirrors
  const across = [0, 0.34, 0.67];
  const quarter: PlanPoint[] = [
    ...across.map((f): PlanPoint => ({ d: 0, lat: f * FLAT, nd: -1, nl: 0 })),
    ...cornerPlan(4),
    ...[0.4, 0.95, 1.9, 3.2].map((d): PlanPoint => { const k = Math.hypot(1, SLOPE); return { d, lat: halfAt(TIP - d), nd: d < 1.9 ? -SLOPE / k : 0, nl: d < 1.9 ? 1 / k : 1 }; }),
  ];
  const at = (q: PlanPoint, inset: number): Pt => [TIP - q.d - q.nd * (EAVE - inset), q.lat + q.nl * (EAVE - inset)];
  const line = [...quarter.map((q) => ({ q, e: 1 })), ...quarter.slice().reverse().map((q) => ({ q, e: -1 }))];
  const point = (i: number, s: number, inset: number, y: number): Vec3 => { const [x, z] = at(line[i]!.q, inset); return [line[i]!.e * x, y, s * z]; };
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "right shoulder" : "left shoulder", () => {
      for (let i = 0; i + 1 < line.length; i++) {
        const [p, q] = [line[i]!, line[i + 1]!];
        const n: Vec3 = [-(p.e * p.q.nd + q.e * q.q.nd) / 2, 0.35, (s * (p.q.nl + q.q.nl)) / 2];
        // the eave's dark underside, its upright edge, the shoulder
        quad(m, "gutterShade", point(i, s, 0.04, GUTTER - 0.012), point(i + 1, s, 0.04, GUTTER - 0.012), point(i + 1, s, 0, GUTTER - 0.012), point(i, s, 0, GUTTER - 0.012), [0, -1, 0]);
        quad(m, "roofGrey", point(i, s, 0, GUTTER - 0.012), point(i + 1, s, 0, GUTTER - 0.012), point(i + 1, s, 0, GUTTER), point(i, s, 0, GUTTER), [n[0], 0, n[2]]);
        for (let k = 0; k + 1 < SHOULDER.length; k++) {
          const [[a, ya], [b, yb]] = [SHOULDER[k]!, SHOULDER[k + 1]!];
          quad(m, "roofGrey", point(i, s, a, GUTTER + ya), point(i + 1, s, a, GUTTER + ya), point(i + 1, s, b, GUTTER + yb), point(i, s, b, GUTTER + yb), n);
        }
      }
    });
  }
  // the crown: rows across the car from the end wall's flat to the other's, the same points as the shoulder's top edge
  const cross = [-1, -0.67, -0.34, 0, 0.34, 0.67, 1];
  // (the inset runs the rounded corner's points together, so its last one stands for them)
  const skip = quarter.length - 5;
  const rows = line.filter((_, i) => i >= skip && i < line.length - skip).map((l) => { const [x, z] = at(l.q, TOP[0]); return { x: l.e * x, z }; });
  const top = (r: { x: number; z: number }, f: number, edge: boolean): Vec3 => [r.x, edge ? GUTTER + TOP[1] : roofY(r.x, f * r.z), f * r.z];
  m.scope("crown", () => {
    for (let j = 0; j + 1 < rows.length; j++)
      for (let k = 0; k + 1 < cross.length; k++) {
        // the first and last rows lie on the shoulder's straight edge
        const [a, b] = [j === 0, j + 2 === rows.length];
        const p = (r: number, f: number, end: boolean) => top(rows[r]!, f, end || Math.abs(f) === 1);
        quad(m, "roofGrey", p(j, cross[k]!, a), p(j, cross[k + 1]!, a), p(j + 1, cross[k + 1]!, b), p(j + 1, cross[k]!, b), [0, 1, 0]);
      }
  });
  m.scope("joints", () => {
    for (const x of [-3.5, -1.95, -0.45, 0.45, 1.95, 3.5])
      for (let k = 0; k + 1 < cross.length; k++) {
        const z = halfAt(x) + EAVE - TOP[0];
        // laid on the crown's own facets: between the rows at 0.95, 1.9 and 3.2 m behind the tips
        const y = (f: number): number => {
          for (let j = 0; j + 1 < rows.length; j++) {
            const [r, q] = [rows[j]!, rows[j + 1]!];
            if (x <= r.x && x >= q.x) { const t = (r.x - x) / (r.x - q.x); return top(r, f, Math.abs(f) === 1)[1] * (1 - t) + top(q, f, Math.abs(f) === 1)[1] * t; }
          }
          return CROWN;
        };
        const p = (dx: number, f: number): Vec3 => [x + dx, y(f) + 0.007, f * z];
        quad(m, "roofJoint", p(-0.012, cross[k]!), p(-0.012, cross[k + 1]!), p(0.012, cross[k + 1]!), p(0.012, cross[k]!), [0, 1, 0]);
      }
  });
}

/** The four flat ventilators along the crown. */
export function m131Vents(m: MeshBuilder): void {
  [2.93, 1.48, -1.48, -2.93].forEach((x, i) => m.scope(`ventilator ${i + 1}`, () => {
    const y = roofY(x, 0);
    box(m, "roofJoint", 1, x - 0.25, x + 0.25, y - 0.03, y + 0.03, -0.075, 0.075);
    box(m, "roofLight", 1, x - 0.21, x + 0.21, y + 0.025, y + 0.065, -0.095, 0.095);
  }));
}

/** The motor car's roof cowls, one tall and one small at each end, on the shoulder. */
export function m131Cowls(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope(s > 0 ? "exhaust 1" : "exhaust 2", () => {
      const [x, z] = [-3.85, 1.33];
      // a socket on the shoulder, a flat collar, the pipe out of it bent inward over the roof
      post(m, "roofLight", s, x, z, [[2.98, 0.102], [3.17, 0.102]], 12);
      post(m, "roofLight", s, x, z, [[3.165, 0.14], [3.195, 0.14]], 14);
      rod(m, "roofLight", s, [x, 3.19, z], [x + 0.012, 3.31, z - 0.035], 0.086, 10);
      rod(m, "roofLight", s, [x + 0.008, 3.285, z - 0.02], [x + 0.032, 3.385, z - 0.125], 0.084, 10);
      rod(m, "black", s, [x + 0.031, 3.38, z - 0.12], [x + 0.033, 3.388, z - 0.129], 0.066, 8);
      const top = turn(s, x + 0.034, 3.39, z - 0.13);
      m.emit("smoke", top, 0.06);
    });
    m.scope(s > 0 ? "cowl 1" : "cowl 2", () => {
      const [x, z] = [3.6, 1.36];
      post(m, "roofLight", s, x, z, [[2.99, 0.09], [3.2, 0.042]], 10);
      rod(m, "roofLight", s, [x, 3.18, z], [x, 3.25, z], 0.04, 8);
      rod(m, "roofLight", s, [x, 3.235, z], [x + 0.06, 3.275, z], 0.034, 8);
    });
  }
}
