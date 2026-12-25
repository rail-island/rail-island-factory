// The cab of the NS ICNG (nlIcng.ts, assets/ns-icng/SOURCES.md), measured with cameras fitted jointly to
// six photographs of the class (3110, 3114, 3137, 3303 and 3146 twice; the residual 1.3 - 2.1 px). Heights
// over the rail, d metres behind the edge of the hood over the coupler (the tip), lateral positions from the
// centre line. The glass-fibre cab ends at an upright joint 2.58 m behind the tip, just ahead of the cab door.
//
// What makes it the ICNG's front: the coupler's open bay 1.35 m wide between the lamps, a smiling yellow lip
// under it; the large almond lamp housings, from 0.6 m beside the centre at 1.74 m round the corner to a
// point 1 m behind the tip; the black round the raked windscreen, its foot dipping in a deep rounded chin
// to 2.09 m, running round the pointed side window and back over the cab door; the yellow cap with the
// rounded triangle of the third headlight between two groups of three slanted vents.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { NOSE_HOLE, type CabNose, type NoseLayer, type NoseQuery } from "./cabNose.ts";
import { edgeAt, type SeriesCabFace } from "./seriesCab.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** Where the face meets the body: the joint ahead of the cab door. */
export const JOIN = 2.58;
/** The coupling plane ahead of the tip. */
export const REACH = 0.2;
/** The body's section: its foot, the hem over the bogies, the side's head, the shoulder over the tilted cantrail panel, the crown. */
export const FOOT = 0.57;
export const HEM = 0.94;
export const SIDE_TOP = 3.2;
export const SHOULDER = 3.52;
export const CROWN = 3.96;
/** The cab's cap stands higher than the roof behind it. */
export const CAP = 4.05;
/** The section over the side's head, [half width, height] with the crown at `CROWN`. */
export const ROOF_ARC: readonly Pt[] = [[1.283, SHOULDER], [1.15, 3.66], [0.95, 3.78], [0.65, 3.888], [0.3, 3.946]];
/** That section under another crown. */
export const roofArc = (crown: number): Pt[] => ROOF_ARC.map(([z, y]): Pt => [z, SHOULDER + ((y - SHOULDER) * (crown - SHOULDER)) / (CROWN - SHOULDER)]);

/** The centre line, d by height: the black underside, the lip, the hood's edge, the hood, the windscreen, the cap. */
export const PROFILE: Pt[] = [
  [0.54, 0.5], [0.57, 0.28], [0.605, 0.15], [0.64, 0.09], [0.72, 0.05], [1.25, 0.03], [1.6, 0], [1.69, 0.005], [1.8, 0.05], [1.95, 0.14], [2.135, 0.29], [2.299, 0.48],
  [2.414, 0.68], [2.7, 0.93], [3.02, 1.2], [3.58, 1.84], [3.74, 2.04], [3.85, 2.17], [3.94, 2.29], [4.01, 2.4], [CAP, 2.5],
];
/** The body's half width by height at the joint. */
export const HALF: Pt[] = [[FOOT, 1.34], [HEM, 1.41], [0.96, 1.42], [SIDE_TOP, 1.405], ...roofArc(CAP).map(([z, y]): Pt => [y, z]), [CAP, 0]];
/** Where the flat of the face gives way to its corner, the corner's depth back along the car, the face's bow over the flat. */
export const FLAT: Pt[] = [[0.54, 0.62], [1.0, 0.58], [2.4, 0.55], [3.69, 0.55], [3.845, 0.5], [3.966, 0.35], [4.032, 0.12], [CAP, 0]];
export const DEPTH: Pt[] = [
  [0.54, 1.75], [0.64, 2.1], [1.0, 2.1], [1.9, 2.05], [2.1, 1.6], [2.4, 1.5], [2.7, 1.42], [3.0, 1.16], [3.15, 1.0], [3.34, 0.8], [3.58, 0.5], [3.69, 0.42], [3.845, 0.3], [3.966, 0.15], [4.032, 0.05], [CAP, 0.001],
];
export const BULGE: Pt[] = [[0.54, 0.24], [0.7, 0.2], [0.86, 0.28], [1.3, 0.25], [1.6, 0.2], [3.2, 0.2], [3.69, 0.13], [3.845, 0.09], [3.966, 0.05], [4.032, 0.02], [CAP, 0]];
/** The lower front's plan, set forward of the elliptic corner: half width in metres, depth behind the centre line; full by 0.95 m up, blending out to 1.7 m. */
const LOWER_PLAN: Pt[] = [[0, 0], [0.4, 0.06], [0.62, 0.15], [0.8, 0.235], [0.95, 0.335], [1.08, 0.48], [1.18, 0.66], [1.27, 0.93], [1.34, 1.32], [1.385, 1.78], [1.41, 2.2], [1.42, 2.45]];
const reshape = (lat: number, y: number, d: number): number => {
  const k = Math.min(1, (1.7 - y) / 0.75);
  if (k <= 0) return d;
  return d + k * (edgeAt(PROFILE, y) + edgeAt(LOWER_PLAN, (lat * 1.42) / edgeAt(HALF, y)) - d);
};
const ROWS: number[] = [0.54, 0.57, 0.64, 0.72, 0.9, 1.25, 1.6, 1.69, 1.8, 1.95, 2.1, 2.299, 2.414, 2.7, 3.02, SIDE_TOP, SHOULDER, 3.69, 3.78, 3.86, 3.95, 4.01, CAP];

// ---------------------------------------------------------------------------
// the paint's edges

/** The dark skirt's top by d: a thin line under the lip, rising along the side to the joint. */
export const SKIRT_TOP: Pt[] = [[0.1, 0.632], [0.3, 0.632], [0.6, 0.664], [0.97, 0.712], [1.42, 0.812], [1.9, 0.945], [2.2, 1.005], [JOIN, 1.04]];
/** The black's foot: the chin under the windscreen by lateral position, then by d along the side to the joint. */
const CHIN: Pt[] = [[0, 2.085], [0.2, 2.09], [0.33, 2.112], [0.46, 2.15], [0.6, 2.2], [0.72, 2.25], [0.84, 2.315], [0.96, 2.39]];
const BLACK_FOOT: Pt[] = [[1.0, 2.385], [1.18, 2.445], [1.36, 2.495], [1.52, 2.528], [1.66, 2.54], [1.78, 2.53], [1.9, 2.5], [2.05, 2.455], [2.2, 2.41], [2.38, 2.37], [JOIN + 0.05, 2.33]];
/** The black's head under the yellow cap, by lateral position. */
const BLACK_HEAD: Pt[] = [[0, 3.715], [0.3, 3.708], [0.55, 3.685], [0.8, 3.633], [0.97, 3.575], [1.2, 3.445], [1.37, 3.29], [1.405, 3.245], [1.42, 3.24]];
/** The lamp housing, [lat, y]: full and round toward the middle, drawn out to a point round the corner; the lens in it. */
const LAMP: Pt[] = [[0.61, 1.742], [0.7, 1.744], [0.8, 1.757], [0.97, 1.84], [1.11, 1.975], [1.185, 2.075], [1.212, 2.125], [1.17, 2.16], [1.1, 2.18], [0.945, 2.195], [0.78, 2.172], [0.665, 2.115], [0.61, 2.02], [0.594, 1.9]];
const LENS: Pt[] = [[0.65, 1.8], [0.75, 1.795], [0.862, 1.815], [0.94, 1.885], [0.98, 1.98], [0.965, 2.05], [0.9, 2.095], [0.8, 2.09], [0.71, 2.045], [0.655, 1.96], [0.64, 1.87]];
/** The bay's right half, [lat, y], from the hood's edge round to the lip's middle. */
const BAY: Pt[] = [[0.6, 1.62], [0.67, 1.575], [0.71, 1.49], [0.705, 0.87], [0.68, 0.79], [0.55, 0.735], [0.36, 0.705], [0, 0.697]];
/** The clear part of the windscreen with its cut upper corners, and the destination's pane over it. */
const CLEAR: Pt[] = [[0, 2.455], [0.77, 2.445], [0.8, 2.475], [0.835, 2.94], [0.82, 2.985], [0.66, 3.165], [0.62, 3.185], [0, 3.195]];
const DISPLAY: Pt[] = [[0, 3.265], [0.71, 3.262], [0.735, 3.285], [0.685, 3.5], [0.65, 3.525], [0, 3.535]];
/** The cab's side window, [d, y]: its point high at the back. */
const SIDE_GLASS: Pt[] = [[1.39, 2.65], [1.6, 2.678], [1.77, 2.712], [1.85, 2.74], [1.92, 2.79], [2.0, 2.89], [2.19, 3.125], [2.185, 3.15], [1.965, 3.325], [1.94, 3.315]];
/** The third headlight's housing on the cap and its pane, [lat, y] of the right half. */
const CAP_LAMP: Pt[] = [[0, 3.775], [0.17, 3.768], [0.275, 3.752], [0.292, 3.768], [0.25, 3.845], [0.18, 3.93], [0.12, 3.98], [0.06, 3.995], [0, 3.997]];
const CAP_PANE: Pt[] = [[0, 3.8], [0.15, 3.794], [0.225, 3.785], [0.195, 3.845], [0.14, 3.915], [0.09, 3.955], [0, 3.966]];

const both = (half: readonly Pt[]): Pt[] => [...half, ...[...half].reverse().filter((p) => p[0] > 1e-9).map(([l, y]): Pt => [-l, y])];
/** Inside a polygon (ray casting). */
function within(x: number, y: number, pts: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i]![0], yi = pts[i]![1], xj = pts[j]![0], yj = pts[j]![1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const span = (pts: readonly Pt[]): readonly [number, number] => [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
/** A polygon seen from the side, on both sides of the cab. */
const onSide = (name: string, mat: string, pts: readonly Pt[]): NoseLayer => ({ name, mat, where: { y: span(pts) }, inside: (q: NoseQuery) => within(q.d, q.y, pts) });
/** A polygon seen from ahead (mirrored: its right half stands for both sides). */
const ahead = (name: string, mat: string, pts: readonly Pt[], mirror = false): NoseLayer => ({
  name, mat, where: { face: true, y: span(pts) }, inside: (q: NoseQuery) => !(q.side && Math.abs(q.u) > 2) && within(mirror ? Math.abs(q.lat) : q.lat, q.y, pts),
});

const LAYERS: NoseLayer[] = [
  { name: "skirt edge", mat: "skirtG", where: { y: [0.54, 1.05] }, inside: (q) => q.y < edgeAt(SKIRT_TOP, q.d) },
  {
    name: "black surround", mat: "black", where: { y: [2.08, 3.72] },
    inside: (q) => { const l = Math.abs(q.lat); return q.y < edgeAt(BLACK_HEAD, l) && q.y > (l < 0.96 ? edgeAt(CHIN, l) : edgeAt(BLACK_FOOT, q.d)); },
  },
  ahead("windscreen", "cabGlass", both(CLEAR)),
  ahead("display pane", "cabGlass", both(DISPLAY)),
  onSide("side window", "cabGlass", SIDE_GLASS),
  ahead("lamp housings", "lampCover", LAMP, true),
  ahead("lamp lenses", "lampLens", LENS, true),
  ahead("cap lamp housing", "black", both(CAP_LAMP)),
  ahead("cap lamp pane", "lampLens", both(CAP_PANE)),
  // the open coupler bay
  ahead("coupler bay", NOSE_HOLE, both(BAY)),
];

// ---------------------------------------------------------------------------
// what lies on the face

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The surface's column at depth d and height y on model side s (+1 the +Z side). */
export function columnAt(n: CabNose, s: number, d: number, y: number): number {
  let lo = 0.4, hi = 3.98;
  for (let i = 0; i < 26; i++) { const u = (lo + hi) / 2; if (n.at(u, y).d < d) lo = u; else hi = u; }
  return -n.s.e * s * lo;
}
/** The column of a lateral position in model z on model side s. */
const columnOf = (n: CabNose, s: number, lat: number, y: number): number => n.uAt(-n.s.e * s * lat, y);
const lifted = (n: CabNose, u: number, y: number, proud: number): Vec3 => { const p = n.at(u, y).p, k = n.normal(u, y); return [p[0] + k[0] * proud, p[1] + k[1] * proud, p[2] + k[2] * proud]; };

/** A thin line along the surface through points (column, height), `w` wide. */
export function line(m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], w: number, proud = 0.005, closed = false): void {
  const c = closed ? [...pts, pts[0]!, pts[1]!] : pts;
  const at = c.map(([u, y]) => ({ p: lifted(n, u, y, proud), n: n.normal(u, y) }));
  for (let i = closed ? 1 : 0; i + 1 < at.length; i++) {
    const a = at[i]!, b = at[i + 1]!;
    const dirOf = (k: number): Vec3 => {
      const p = at[Math.max(0, k - 1)]!.p, q = at[Math.min(at.length - 1, k + 1)]!.p;
      return [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    };
    const ea = unit(cross(a.n, dirOf(i))), eb = unit(cross(b.n, closed && i + 2 === at.length ? dirOf(1) : dirOf(i + 1)));
    const h = w / 2;
    const a0: Vec3 = [a.p[0] - ea[0] * h, a.p[1] - ea[1] * h, a.p[2] - ea[2] * h], a1: Vec3 = [a.p[0] + ea[0] * h, a.p[1] + ea[1] * h, a.p[2] + ea[2] * h];
    const b0: Vec3 = [b.p[0] - eb[0] * h, b.p[1] - eb[1] * h, b.p[2] - eb[2] * h], b1: Vec3 = [b.p[0] + eb[0] * h, b.p[1] + eb[1] * h, b.p[2] + eb[2] * h];
    m.facets(mat, [a0, b0, b1, a0, b1, a1], a.n);
  }
}
/** Triangles [d, y] laid on the cab's side s. */
function sideFacets(m: MeshBuilder, n: CabNose, s: number, mat: string, tris: readonly Pt[], proud: number): void {
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const t = [tris[i]!, tris[i + 1]!, tris[i + 2]!].map(([d, y]): Pt => [columnAt(n, s, d, y), y]);
    m.facets(mat, t.map(([u, y]) => lifted(n, u, y, proud)), n.normal(t[0]![0], t[0]![1]));
  }
}

/**
 * The NS logo on the cab's sides (3146: 0.62 m long, 0.27 m high, centred 1.88 m behind the tip at 1.885 m): the
 * two arrows, point-symmetric. Strokes [u0, v0, u1, v1] across the logo as seen with the nose to the left
 * (u 0 - 1 along the car, v 0 at the top), `LOGO_T` wide.
 */
const LOGO_D = 1.88, LOGO_Y = 1.888, LOGO_T = 0.042, LOGO_W = 0.62, LOGO_H = 0.27;
const LOGO_UV: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0.5, 0.19, 0], [0.19, 0, 0.44, 0], [0.44, 0, 0.6, 0.5], [0.6, 0.5, 1, 0.5], [0, 0.5, 0.24, 1],
  [1, 0.5, 0.81, 1], [0.81, 1, 0.56, 1], [0.56, 1, 0.4, 0.5], [0.4, 0.5, 0, 0.5], [1, 0.5, 0.76, 0],
];
/** The logo's triangles [along, up] about its centre, `k` times the cab's size, the nose to the left. */
export function logoTris(k = 1): Pt[] {
  const out: Pt[] = [], t = LOGO_T;
  for (const [u0, v0, u1, v1] of LOGO_UV) {
    const d0 = (u0 - 0.5) * (LOGO_W - t), y0 = (0.5 - v0) * (LOGO_H - t), d1 = (u1 - 0.5) * (LOGO_W - t), y1 = (0.5 - v1) * (LOGO_H - t);
    const q: Pt[] = Math.abs(y1 - y0) < 1e-6
      ? [[Math.min(d0, d1), y0 - t / 2], [Math.max(d0, d1), y0 - t / 2], [Math.max(d0, d1), y0 + t / 2], [Math.min(d0, d1), y0 + t / 2]]
      : [[d0 - t * 0.75, y0], [d0 + t * 0.75, y0], [d1 + t * 0.75, y1], [d1 - t * 0.75, y1]];
    out.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
  }
  return out.map(([d, y]): Pt => [d * k, y * k]);
}

/** The open bay: its walls lead from the hood's and the lip's edge back to a dark bulkhead. */
function bay(m: MeshBuilder, n: CabNose): void {
  const ring = both(BAY).map(([l, y]): Pt => [l * 1.012, y > 1.5 ? y + 0.012 : y - 0.008]);
  const edge = ring.map(([l, y]): Vec3 => n.at(n.uAt(l, y), y).p), xb = n.s.e * (n.s.xTip - 1.15);
  const back = edge.map((p): Vec3 => [xb, p[1], p[2]]);
  const cy = 1.1;
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length, a = edge[i]!, b = edge[j]!, c = back[j]!, d = back[i]!;
    let ny = b[2] - a[2], nz = a[1] - b[1];
    if (ny * (cy - (a[1] + b[1]) / 2) - nz * ((a[2] + b[2]) / 2) < 0) { ny = -ny; nz = -nz; }
    const l = Math.hypot(ny, nz);
    m.facets("recess", [a, b, c, a, c, d], [0, ny / l, nz / l]);
  }
  const wall: Vec3[] = [];
  for (let i = 1; i + 1 < back.length; i++) wall.push(back[0]!, back[i]!, back[i + 1]!);
  m.facets("recess", wall, [n.s.e, 0, 0]);
}

/** The Scharfenberg coupler in the bay: the shaft, the head plate with cone and cup, the electrical box over it, the hose and the lever. */
function coupler(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d), Y = 1.03;
  const cube = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): void => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, z0, z1);
  const ring = (z: number, y: number, r: number, d: number, k: number): Vec3[] => Array.from({ length: k }, (_, i): Vec3 => [X(d), y + r * Math.sin((2 * Math.PI * i) / k), z + r * Math.cos((2 * Math.PI * i) / k)]);
  m.rod("couplerDark", [X(1.1), Y, 0], [X(0.12), Y, 0], 0.13, 10);
  m.rod("couplerGrey", [X(0.42), Y, 0], [X(0.34), Y, 0], 0.17, 10);
  cube("couplerDark", 0.16, -0.06, 0.92, 1.15, -0.17, 0.17);
  cube("couplerPlate", -0.06, -0.14, 0.9, 1.165, -0.245, 0.245);
  // the electrical box, its lid rounded forward, two warning signs
  cube("couplerDark", 0.12, -0.15, 1.2, 1.3, -0.235, 0.235);
  cube("couplerDark", 0.06, -0.1, 1.3, 1.325, -0.225, 0.225);
  cube("couplerPlate", 0.02, -0.1, 1.165, 1.2, -0.2, 0.2);
  for (const z of [0.16, -0.16]) m.facets("yellow", ([[0, 0.034], [-0.032, -0.026], [0.032, -0.026]] as Pt[]).map(([u, v]): Vec3 => [X(-0.153), 1.25 + v, z + u]), [e, 0, 0]);
  m.scope("cone", () => { m.slab("couplerGrey", ring(0.118, Y, 0.098, -0.17, 14), [X(0.03) - X(0), 0, 0]); m.slab("couplerPlate", ring(0.118, Y, 0.055, -REACH, 10), [X(0.03) - X(0), 0, 0]); });
  m.scope("cup", () => { m.slab("couplerGrey", ring(-0.118, Y, 0.104, -0.16, 14), [X(0.02) - X(0), 0, 0]); m.slab("recess", ring(-0.118, Y, 0.082, -0.163, 14), [X(0.003) - X(0), 0, 0]); });
  // the uncoupling lever hanging forward, the red valve and the hoses at one side
  m.rod("couplerPlate", [X(-0.09), 0.93, -0.06], [X(-0.16), 0.69, -0.13], 0.02, 6);
  cube("couplerRed", 0.02, -0.06, 0.95, 1.1, -0.31, -0.262);
  const hose: Vec3[] = [[X(0.02), 1.27, -0.27], [X(0.12), 1.12, -0.33], [X(0.28), 0.94, -0.4], [X(0.5), 0.86, -0.5], [X(0.8), 0.95, -0.56]];
  for (let i = 0; i + 1 < hose.length; i++) m.rod("recess", hose[i]!, hose[i + 1]!, 0.024, 6);
  cube("couplerDark", 0.6, 0.4, 0.84, 0.92, -0.3, 0.3);
  // the bay's fittings: the retracted flap's roller under the hood, brackets on the walls
  m.rod("roller", [X(0.6), 1.45, -0.6], [X(0.6), 1.45, 0.6], 0.115, 10);
  for (const s of [1, -1]) { cube("couplerDark", 0.9, 0.6, 0.95, 1.25, s > 0 ? 0.48 : -0.62, s > 0 ? 0.62 : -0.48); cube("couplerPlate", 0.52, 0.42, 0.88, 1.0, s > 0 ? 0.61 : -0.67, s > 0 ? 0.67 : -0.61); }
}

/** A disc or a ring laid on the face. */
function disc(n: CabNose, mat: string, lat: number, y: number, r0: number, r1: number, sides: number, proud: number, flat = 1): void {
  const tris: Pt[] = [], p = (r: number, i: number): Pt => [lat + r * flat * Math.cos((2 * Math.PI * i) / sides), y + r * Math.sin((2 * Math.PI * i) / sides)];
  for (let i = 0; i < sides; i++) { tris.push(p(r0, i), p(r1, i), p(r1, i + 1)); if (r0 > 0) tris.push(p(r0, i), p(r1, i + 1), p(r0, i + 1)); }
  n.decal(mat, tris, proud);
}

/** The unit whose black surround dips deepest over the hood (3110 the same; 3146 has none of it). */
export const NUMBER = "3114";

function fittings(m: MeshBuilder, n: CabNose): void {
  const e = n.s.e, X = (d: number): number => e * (n.s.xTip - d);
  m.scope("bay", () => bay(m, n));
  m.scope("coupler", () => coupler(m, n));
  m.scope("lamps", () => {
    for (const s of [1, -1]) {
      // the lens' bright edge, the round cluster of the headlight in it, the tail light's red one beside it
      m.scope("lens rim", () => line(m, n, "chrome", LENS.map(([l, y]): Pt => [columnOf(n, s, l, y), y]), 0.012, 0.006, true));
      m.scope("headlight", () => { disc(n, "chrome", s * 0.77, 1.945, 0.07, 0.084, 14, 0.007); disc(n, "lampHead", s * 0.77, 1.945, 0, 0.07, 14, 0.007); });
      m.scope("tail light", () => disc(n, "lampRed", s * 0.9, 1.955, 0, 0.042, 10, 0.007));
    }
  });
  m.scope("cap lamp", () => { disc(n, "chrome", 0, 3.868, 0.066, 0.08, 14, 0.006); disc(n, "lampHead", 0, 3.868, 0, 0.066, 14, 0.006); });
  m.scope("cap vents", () => {
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
      const l = 0.375 + i * 0.09, pts = [0, 1, 2].map((k): Pt => { const y = 3.93 - k * 0.088, lat = l + k * (0.043 + i * 0.003); return [columnOf(n, s, lat, y), y]; });
      line(m, n, "recess", pts, 0.03, 0.005);
    }
  });
  m.scope("seams", () => {
    for (const s of [1, -1]) {
      const along = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => [columnAt(n, s, d, y), y]);
      const face = (pts: readonly Pt[]): Pt[] => pts.map(([l, y]): Pt => [columnOf(n, s, l, y), y]);
      // the bumper's seam, the hatch (lower on the right side: 3110, 3114), the hood's edge from the windscreen's corner to the lamp and on to the bay
      line(m, n, "seamYellow", along([[0.24, 0.864], [0.34, 0.88], [0.5, 0.913], [0.72, 0.96], [1.0, 1.01], [1.36, 1.058], [1.8, 1.1], [2.2, 1.13], [2.56, 1.155]]), 0.014);
      line(m, n, "seamYellow", along(([[1.07, 1.36], [1.12, 1.57], [1.17, 1.635], [1.3, 1.655], [1.6, 1.683], [1.62, 1.66], [1.575, 1.53], [1.5, 1.42], [1.4, 1.385], [1.1, 1.345]] as Pt[]).map(([d, y]): Pt => (s > 0 ? [d + 0.2, y - 0.2] : [d, y]))), 0.016, 0.005, true);
      if (s > 0) line(m, n, "recess", along([[1.31, 1.19], [1.335, 1.4]]), 0.045, 0.006);
      line(m, n, "seamYellow", face([[0.965, 2.385], [0.96, 2.29], [0.945, 2.2]]), 0.013);
      line(m, n, "seamYellow", face([[0.612, 1.735], [0.6, 1.68], [0.598, 1.626]]), 0.013);
      // the bead between the windscreen and the side's black panel
      line(m, n, "bead", face([2.4, 2.6, 2.8, 3.02, 3.2, 3.36, SHOULDER, 3.565].map((y): Pt => [0.972, y])), 0.022);
      // the two jacking marks
      for (const [d, y] of [[1.08, 0.862], [2.28, 1.09]] as const) {
        const u = columnAt(n, s, d, y), k = n.normal(u, y), t = unit(cross([0, 1, 0], k)), v = cross(k, t), c = lifted(n, u, y, 0.005);
        m.facets("seamYellow", Array.from({ length: 6 }, (_, i) => [0, i, i + 1].map((j, q): Vec3 => { const a = (2 * Math.PI * j) / 6, r = q === 0 ? 0 : 0.022; return [c[0] + r * (t[0] * Math.cos(a) + v[0] * Math.sin(a)), c[1] + r * (t[1] * Math.cos(a) + v[1] * Math.sin(a)), c[2] + r * (t[2] * Math.cos(a) + v[2] * Math.sin(a))]; })).flat(), k);
      }
    }
  });
  m.scope("logo", () => {
    // read the same way on both sides: with the nose to the right the logo is turned end for end
    for (const s of [1, -1]) sideFacets(m, n, s, "logo", logoTris().map(([d, y]): Pt => [LOGO_D - s * d, LOGO_Y + y]), 0.006);
  });
  m.scope("number", () => {
    const h = 0.118, w = 0.066, gap = 0.026;
    for (const s of [1, -1]) sideFacets(m, n, s, "signWhite", strokeText(NUMBER, -strokeWidth(NUMBER, w, gap) / 2, 0.868, h, w, gap, false, 0.019).map(([u, v]): Pt => [2.28 - s * u, v]), 0.006);
  });
  m.scope("destination", () => {
    // as 3146 shows it, in amber behind the dark pane
    const text = "Amsterdam Centraal", w = 0.036, gap = 0.012;
    n.decal("displayLit", strokeText(text, -strokeWidth(text, w, gap) / 2, 3.345, 0.066, w, gap, false, 0.01), 0.011);
  });
  m.scope("wiper", () => {
    // two rods from under the windscreen to the middle of an upright blade, left of the driver
    const at = (l: number, y: number, proud: number): Vec3 => lifted(n, columnOf(n, -1, l, y), y, proud);
    m.rod("wiperArm", at(0.02, 2.42, 0.03), at(0.44, 2.86, 0.05), 0.011, 5);
    m.rod("wiperArm", at(0.1, 2.42, 0.03), at(0.46, 2.82, 0.05), 0.009, 5);
    m.rod("wiperArm", at(0.5, 2.46, 0.03), at(0.46, 2.84, 0.034), 0.015, 5);
    m.rod("wiperArm", at(0.46, 2.84, 0.034), at(0.6, 3.1, 0.03), 0.013, 5);
  });
  m.scope("plough", () => {
    // the black plough under the cab, set back from the lip
    const plan: Pt[] = [[0.8, 0.42], [0.88, 0.58], [1.2, 1.02], [1.3, 1.04]];
    const ring: Pt[] = [...plan.map(([d, z]): Pt => [X(d), z]), ...[...plan].reverse().map(([d, z]): Pt => [X(d), -z])];
    m.slab("plough", ring.map(([x, z]): Vec3 => [x, 0.535, z]), [0, -0.2, 0]);
    for (const s of [1, -1]) block(m, "plough", Math.min(X(1.6), X(1.9)), Math.max(X(1.6), X(1.9)), 0.38, 0.535, s > 0 ? 0.8 : -1.05, s > 0 ? 1.05 : -0.8);
  });
}

export const ICNG_FACE: SeriesCabFace = {
  dJoin: JOIN, dSide: JOIN - 0.02, reach: REACH, first: 9.4, roofFrom: 9, tolerance: 0.035, rowCrossings: true, cols: [3, 4, 1, 1],
  profile: PROFILE, bulge: BULGE, cornerDepth: DEPTH, rows: ROWS,
  corner: [...new Set([...HALF, ...FLAT].map((p) => p[0]))].sort((a, b) => a - b).map((y): Pt => [y, Math.max(0.02, edgeAt(HALF, y) - edgeAt(FLAT, y))]),
  wrap: true, reshape,
  bands: () => [[0, 9, "yellow"]],
  panes: [],
  layers: LAYERS,
  lodBands: [[0, 0.72, "skirtG"], [0.72, 2.3, "yellow"], [2.3, 3.65, "black"], [3.65, 9, "yellow"]],
  lodGlass: { hw: 0.85, y: [2.45, 3.5] },
  fittings,
};
