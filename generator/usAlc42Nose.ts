// The Siemens Charger's cab end (usAlc42.ts; docs/models/us-carbodies.md): one smooth raked surface from
// the vee over the lamps up to the roof - the black mask with the windscreen in the middle, the pillars
// curving round into the cab roof on either side - over an upright lower skin, the flat cab sides ending
// under the arch. The ALC-42 has the vee, the bowed lower skin and the slanted lamp housings; the SC-44 the
// flatter skin with round lamps and the mask reaching down round the destination display.
//
// d is metres back from the nose tip, z across (+z the locomotive's right), y over the rail. The rails
// below were measured with cameras solved together from seven photographs (assets/siemens-alc42/SOURCES.md:
// 304, 314, 315, 363, 374, 4603, 4610), most points within 5 px, the truck centres' 12.44 m as the scale.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { line } from "./emdF7Nose.ts";

export const ALC_LENGTH = 21.79;
/** The nose tip behind the front coupler's face; the tip's model x. */
const REACH = 0.3;
export const ALC_TIP = ALC_LENGTH / 2 - REACH;
export const alcX = (d: number): number => ALC_TIP - d;
/** Half width of the flat side, its foot, its top crease, the roof and the half width of its flat middle. */
export const ALC_W = 1.524;
export const ALC_FOOT = 1.08;
export const ALC_CREASE = 3.96;
export const ALC_ROOF = 4.39;
export const ALC_ROOF_W = 0.93;
/** The cab's joint with the body, and the front edge of the flat sides. */
export const ALC_JOIN = 3.42;
export const ALC_FRONT = 0.574;
/** The seam under the lower skin, over the sockets. */
export const ALC_SEAM = 1.6;

const lerp = (t: readonly Pt[], x: number): number => {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [a, b] = [t[i - 1]!, t[i]!];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return t[t.length - 1]![1];
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

// --- the rails, station by station from the vee to the joint --------------------------------------

/** The mask's edge beside the windscreen: d, y, z. */
const EDGE: readonly Vec3[] = [
  [0.25, 2.67, 0.965], [0.5, 3.02, 1.01], [0.84, 3.43, 1.04], [1.15, 3.73, 1.05], [1.43, 3.96, 1.05],
  [1.73, 4.17, 1.04], [2.06, 4.315, 1.01], [2.43, 4.38, 0.96], [2.9, ALC_ROOF, ALC_ROOF_W], [ALC_JOIN, ALC_ROOF, ALC_ROOF_W],
];
/** The arch over the cab's side: d, y at z = ALC_W. */
const ARCH: readonly Pt[] = [
  [ALC_FRONT, 2.71], [0.93, 3.03], [1.26, 3.36], [1.55, 3.61], [1.8, 3.755], [2.05, 3.84], [2.35, 3.895], [2.7, 3.93], [3.08, 3.952], [ALC_JOIN, ALC_CREASE],
];
/** The middle: d, y at z = 0. The SC-44 differs at the foot only. */
const MIDDLE: readonly Pt[] = [
  [0, 2.441], [0.46, 3.035], [0.79, 3.45], [1.09, 3.76], [1.36, 3.99], [1.65, 4.195], [1.98, 4.335], [2.35, 4.4], [2.9, 4.41], [ALC_JOIN, 4.41],
];
/** The station where the mask ends at the open well behind the cab roof. */
const WELL = 7;
/** Stations drawn between the measured ones. */
const FINE = 2;
const LAST = (EDGE.length - 1) * FINE;

/** A smooth table: Catmull-Rom through the measured stations. */
function smooth(at: (i: number) => number, n: number, k: number): number {
  const i = Math.min(n - 2, Math.floor(k)), t = k - i;
  const p1 = at(i), p2 = at(i + 1);
  if (t < 1e-9) return p1;
  const p0 = i > 0 ? at(i - 1) : 2 * p1 - p2, p3 = i + 2 < n ? at(i + 2) : 2 * p2 - p1;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
}

export type AlcFace = "alc" | "sc";
const middle = (f: AlcFace, i: number): Pt => (f === "sc" && i === 0 ? [0.17, 2.65] : MIDDLE[i]!);

/** The arch at a station: [d, y]. */
export const arch = (k: number): Pt => [smooth((i) => ARCH[i]![0], ARCH.length, k), smooth((i) => ARCH[i]![1], ARCH.length, k)];
const edge = (k: number): Vec3 => [smooth((i) => EDGE[i]![0], EDGE.length, k), smooth((i) => EDGE[i]![1], EDGE.length, k), smooth((i) => EDGE[i]![2], EDGE.length, k)];

/** The pillar at station k, s from the mask's edge (0) round to the side's arch (1): a curve whose middle bulges into the corner. */
function pillar(k: number, s: number): Vec3 {
  const b = edge(k), a = arch(k), w = 1 - s, t = Math.min(1, k / 9);
  const q: Vec3 = [mix(b[0], a[0], mix(0.25, 0.4, t)), mix(b[1], a[1], mix(0.45, 0.4, t)), mix(1.4, 1.42, t)];
  return [w * w * b[0] + 2 * w * s * q[0] + s * s * a[0], w * w * b[1] + 2 * w * s * q[1] + s * s * a[1], w * w * b[2] + 2 * w * s * q[2] + s * s * ALC_W];
}
/** The mask at station k, q from the middle (0) to its edge (1). */
function mask(f: AlcFace, k: number, q: number): Vec3 {
  const c: Pt = [smooth((i) => middle(f, i)[0], MIDDLE.length, k), smooth((i) => middle(f, i)[1], MIDDLE.length, k)], b = edge(k);
  // the foot is a straight vee, the screen above it bowed a little
  const v = mix(q, q * q, Math.min(1, k));
  return [mix(c[0], b[0], q * q), mix(c[1], b[1], v), q * b[2]];
}
/** The section of the body behind the joint: the pillar's last curve, [y, z] at s. */
export const cove = (s: number): Pt => { const p = pillar(9, s); return [p[1], p[2]]; };

const QS = [0, 0.35, 0.7, 1] as const;
export const SS = [0, 0.2, 0.4, 0.6, 0.8, 1] as const;

// --- the lower skin ----------------------------------------------------------------------------------

/** The plan at the lamps, d by z: the middle bows forward, the corners run back to the flat sides. */
const PLAN: Record<AlcFace, readonly Pt[]> = {
  alc: [[0, 0], [0.3, 0.004], [0.6, 0.03], [0.88, 0.125], [1.12, 0.235], [1.35, 0.375], [1.46, 0.465], [ALC_W, ALC_FRONT]],
  sc: [[0, 0.1], [0.5, 0.12], [0.8, 0.18], [1.08, 0.285], [1.22, 0.35], [1.4, 0.455], [ALC_W, ALC_FRONT]],
};
/** The profile against the plan by height: fullest a little under the lamps, tucked in at the seam. */
const BOW: Record<AlcFace, readonly Pt[]> = {
  alc: [[ALC_SEAM, 0.085], [1.7, 0.02], [1.85, -0.04], [2.0, -0.05], [2.2, -0.035], [2.4, 0], [2.6, 0.02]],
  sc: [[ALC_SEAM, 0.0], [1.85, -0.015], [2.1, -0.02], [2.4, 0], [2.6, 0.02]],
};
const fade = (z: number): number => Math.max(0, Math.min(1, (1.5 - z) / 0.35));
/** The white stripe's depth under the skin's top edge, by z. */
const STRIPE: readonly Pt[] = [[0, 0.068], [0.965, 0.062], [ALC_W, 0.075]];
/** The skin's rows under its top edge. */
const ROWS = [2.3, 2.08, 1.88, 1.72, ALC_SEAM] as const;

// --- triangles with a place in the paint's plane ---------------------------------------------------------

/** A triangle of the surface: its corners and their coordinates (u, v) in the plane its paint is cut in. */
export interface Facet { p: [Vec3, Vec3, Vec3]; uv: [Pt, Pt, Pt] }
const area = (a: Vec3, b: Vec3, c: Vec3): number => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
};
type Corner = { p: Vec3; uv: Pt };
/** Two triangles of a quad given in order round it. */
function quad(out: Facet[], a: Corner, b: Corner, c: Corner, d: Corner): void {
  for (const [i, j, k] of [[a, b, c], [a, c, d]] as const) if (area(i.p, j.p, k.p) > 1e-7) out.push({ p: [i.p, j.p, k.p], uv: [i.uv, j.uv, k.uv] });
}
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** The part of a polygon of corners where f >= 0 (f linear over it). */
function cut(poly: readonly Corner[], f: (q: Pt) => number): Corner[] {
  const out: Corner[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, fa = f(a.uv), fb = f(b.uv);
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) {
      const t = fa / (fa - fb);
      out.push({ p: lerp3(a.p, b.p, t), uv: [mix(a.uv[0], b.uv[0], t), mix(a.uv[1], b.uv[1], t)] });
    }
  }
  return out;
}
/** Triangles of a convex polygon of corners. */
const fan = (poly: readonly Corner[]): Vec3[] => {
  const out: Vec3[] = [];
  for (let i = 1; i + 1 < poly.length; i++) if (area(poly[0]!.p, poly[i]!.p, poly[i + 1]!.p) > 1e-7) out.push(poly[0]!.p, poly[i]!.p, poly[i + 1]!.p);
  return out;
};
const corners = (f: Facet): Corner[] => [0, 1, 2].map((i) => ({ p: f.p[i]!, uv: f.uv[i]! }));

function normal(f: Facet, out: Vec3): Vec3 {
  const [a, b, c] = f.p;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n: Vec3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  const l = Math.hypot(n[0], n[1], n[2]) * (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1);
  return [n[0] / l, n[1] / l, n[2] / l];
}
const OUT: Vec3 = [1, 0.6, 0];

/** A point of the face moved `h` off it, the way out given by the place alone: neighbouring triangles stay joined over a fold. */
function lifted(p: Vec3, h: number): Vec3 {
  const l = Math.hypot(1, 0.5, 0.7 * p[2]);
  return [p[0] + h / l, p[1] + (0.5 * h) / l, p[2] + (0.7 * p[2] * h) / l];
}
/** A convex outline in (z, y) laid on the face's triangles, `proud` off them, following every fold. */
export function drape(m: MeshBuilder, mat: string, skin: readonly Facet[], poly: readonly Pt[], proud = 0.004): void {
  let ccw = 0;
  for (let i = 0; i < poly.length; i++) { const a = poly[i]!, b = poly[(i + 1) % poly.length]!; ccw += a[0] * b[1] - b[0] * a[1]; }
  const q = ccw < 0 ? [...poly].reverse() : [...poly];
  const lo = [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1]))], hi = [Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
  for (const f of skin) {
    if (Math.max(f.uv[0][0], f.uv[1][0], f.uv[2][0]) < lo[0]! || Math.min(f.uv[0][0], f.uv[1][0], f.uv[2][0]) > hi[0]!) continue;
    if (Math.max(f.uv[0][1], f.uv[1][1], f.uv[2][1]) < lo[1]! || Math.min(f.uv[0][1], f.uv[1][1], f.uv[2][1]) > hi[1]!) continue;
    let c = corners(f);
    for (let i = 0; i < q.length && c.length > 2; i++) {
      const a = q[i]!, b = q[(i + 1) % q.length]!;
      c = cut(c, (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    }
    if (c.length < 3) continue;
    const tris = fan(c.map((k) => ({ uv: k.uv, p: lifted(k.p, proud) })));
    if (tris.length) m.facets(mat, tris, normal(f, OUT));
  }
}
/** A line `w` wide draped on the face. */
export function drapeLine(m: MeshBuilder, mat: string, skin: readonly Facet[], path: readonly Pt[], w: number, proud = 0.005, closed = false): void {
  for (const q of line(path, w, closed)) drape(m, mat, skin, q, proud);
}
/** The face at (z, y): the point and the outward normal. */
export function onFace(skin: readonly Facet[], z: number, y: number): { p: Vec3; n: Vec3 } {
  for (const f of skin) {
    const [a, b, c] = f.uv;
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(D) < 1e-12) continue;
    const s = ((z - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, t = ((b[0] - a[0]) * (y - a[1]) - (z - a[0]) * (b[1] - a[1])) / D;
    if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
    const [p, q, r] = f.p;
    return { p: [p[0] + s * (q[0] - p[0]) + t * (r[0] - p[0]), p[1] + s * (q[1] - p[1]) + t * (r[1] - p[1]), p[2] + s * (q[2] - p[2]) + t * (r[2] - p[2])], n: normal(f, OUT) };
  }
  throw new Error(`no face at ${z}, ${y}`);
}

// --- the surface -------------------------------------------------------------------------------------------

/** The pillar's place in its paint's plane is (station, s); everything else's is (z, y). */
export interface AlcSurface { mask: Facet[]; pillars: Array<{ s: number; facets: Facet[] }>; stripe: Facet[]; skin: Facet[]; apron: Facet[] }

export function alcSurface(f: AlcFace): AlcSurface {
  const out: AlcSurface = { mask: [], pillars: [], stripe: [], skin: [], apron: [] };
  const at = (p: Vec3, s: number): Vec3 => [alcX(p[0]), p[1], s * p[2]];
  for (const s of [1, -1]) {
    const face = (p: Vec3): Corner => ({ p: at(p, s), uv: [s * p[2], p[1]] });
    for (let i = 0; i < WELL * FINE; i++)
      for (let j = 0; j + 1 < QS.length; j++) {
        const [k0, k1, a, b] = [i / FINE, (i + 1) / FINE, QS[j]!, QS[j + 1]!];
        quad(out.mask, face(mask(f, k0, a)), face(mask(f, k0, b)), face(mask(f, k1, b)), face(mask(f, k1, a)));
      }
    const facets: Facet[] = [];
    for (let i = 0; i < LAST; i++)
      for (let j = 0; j + 1 < SS.length; j++) {
        const [k0, k1, a, b] = [i / FINE, (i + 1) / FINE, SS[j]!, SS[j + 1]!];
        const c = (k: number, t: number): Corner => ({ p: at(pillar(k, t), s), uv: [k, t] });
        quad(facets, c(k0, a), c(k0, b), c(k1, b), c(k1, a));
      }
    out.pillars.push({ s, facets });
    // the lower skin hangs from the same points
    const tops = [...QS.map((q) => mask(f, 0, q)), ...SS.slice(1).map((t) => pillar(0, t))];
    const low = (t: Vec3, y: number): Vec3 => {
      const z = t[2], base = (h: number) => lerp(PLAN[f], z) + lerp(BOW[f], h) * fade(z);
      const y1 = Math.min(2.4, t[1] - 0.09);
      return [y >= y1 ? mix(base(y1), t[0], (y - y1) / (t[1] - y1)) : base(y), y, z];
    };
    for (let j = 0; j + 1 < tops.length; j++) {
      const [a, b] = [tops[j]!, tops[j + 1]!];
      const [ya, yb] = [a[1] - lerp(STRIPE, a[2]), b[1] - lerp(STRIPE, b[2])];
      quad(out.stripe, face(a), face(b), face(low(b, yb)), face(low(a, ya)));
      let pa = low(a, ya), pb = low(b, yb);
      for (const y of ROWS) {
        const [na, nb] = [low(a, y), low(b, y)];
        quad(out.skin, face(pa), face(pb), face(nb), face(na));
        pa = na; pb = nb;
      }
      quad(out.apron, face(pa), face(pb), face([pb[0], ALC_FOOT, pb[2]]), face([pa[0], ALC_FOOT, pa[2]]));
    }
  }
  return out;
}

/** Facets in one paint. */
export function paintFacets(m: MeshBuilder, mat: string, fs: readonly Facet[], out: Vec3 = OUT): void {
  for (const f of fs) m.facets(mat, [...f.p], normal(f, out));
}
/** Facets in two paints parted along v = edge(u), the edge straight between the stations of the grid: `under` where v is less. */
export function paintSplit(m: MeshBuilder, under: string, over: string, fs: readonly Facet[], at: (u: number) => number, out: Vec3): void {
  for (const f of fs) {
    const u0 = Math.min(f.uv[0][0], f.uv[1][0], f.uv[2][0]), u1 = Math.max(f.uv[0][0], f.uv[1][0], f.uv[2][0]);
    const e0 = at(u0), e1 = at(u1), n = normal(f, out);
    const g = (q: Pt): number => mix(e0, e1, (q[0] - u0) / (u1 - u0)) - q[1];
    const a = fan(cut(corners(f), g)), b = fan(cut(corners(f), (q) => -g(q)));
    if (a.length) m.facets(under, a, n);
    if (b.length) m.facets(over, b, n);
  }
}
/** The stations of the pillars' grid, front to back. */
export const STATIONS: readonly number[] = Array.from({ length: LAST + 1 }, (_, i) => i / FINE);
/** The edge of the pillar beside the open well, from the mask's end to the joint: [d, y, z]. */
export const WELL_EDGE: readonly Vec3[] = STATIONS.filter((k) => k >= WELL).map((k) => edge(k));
/** The mask's rear edge at the well: [d, y, z] from the middle out. */
export const WELL_FRONT = (f: AlcFace): Vec3[] => QS.map((q) => mask(f, WELL, q));
export { lerp as alcLerp, pillar as alcPillar };
