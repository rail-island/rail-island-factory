// The body of the SNCF BB 67400 (frBb67400.ts): the two cabs, the sides, the roof and what is fixed to them,
// measured with cameras fitted together over the photographs of 67587, 67579, 67611, 67628 and 67517
// (assets/sncf-bb67400/SOURCES.md; 2 - 3 px rms), metres over the rail and from the middle:
//
// - the cab in plan rings: the bowed face (8.175 at the centre, 8.01 at 1.0 m out) rounding into sides that draw in from
//   the door on; a ledge at 2.47 m; the screen frame set back 0.22 m on it, leaning back 0.2 m to the roof's edge, its
//   corners a wide sweep back to the door; the panes 0.13 - 1.035 m out, 2.52 - 3.15 m high;
// - the roof's deep rim 3.19 - 3.42 m, its sharp foot standing out past the head of the screen frame: 0.19 m at the front,
//   0.1 m round the corners, 0.05 m along the cab's sides to its end at 6.45 m, with a dark underside; and the dome from it up to 3.92 m at the arch
//   (6.45 m), where the machine room's roof stands 0.15 m higher; the headlight box let into the dome's front;
// - the sides: 1.455 m out, the skirt plate proud of them below a fold at 1.49 m that falls to 1.365 m at the cab's front;
//   the skirt's foot at 0.89 m over the bogies and 0.5 m between them, drawn in below the cutouts' heads;
// - the radiator grille 3.55 - 5.76 m at the +x end of both sides, its upper front corner cut off along the line of the
//   blue scheme's arrow; the small louvre, the hatch with its oval port, the tall door, the cab doors 6.585 - 7.09 m;
// - the roof: louvred slopes -4.85 .. 3.42 m in two groups of eight bays, the long cover over the exhaust, a scoop
//   on each slope behind the arches, the fan housing at the +x end (67587, 67611; round caps on 67579).

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { rect, roundRect, surfacePanel, type Place } from "./czElectricKit.ts";
import { block, side } from "./vehicleParts.ts";
import { letters, wordWidth, type LetterStyle } from "./letters.ts";

type Pt = readonly [number, number];
export type Scheme = "blue" | "fret";

/** The side wall, the skirt's plate, the ledge under the screens, the roof's edge, the arches, the crown of the long cover. */
export const WALL = 1.455;
export const SKIRT_Z = 1.47;
export const LEDGE = 2.47;
const HEAD = 3.185;
const CANT = 3.4;
/** Where the shadow of the roof's rim ends on the screen frame. */
const SHADE = 3.11;
export const ARCH = 6.45;
export const CROWN = 4.14;
/** The fold over the skirt, the face's foot, the skirt's front end, the cutouts' heads, the foot between the bogies. */
export const FOLD = 1.49;
export const FACE_FOOT = 1.345;
export const SKIRT_X = 8.06;
export const CUT = 0.893;
export const FOOT = 0.5;

// --- the cabs' skin --------------------------------------------------------------------------------

/** One height of the cab: nine points [z, |x|] from the centre line round to the side. */
interface CabRing { y: number; p: ReadonlyArray<Pt> }
const LOWER: ReadonlyArray<Pt> = [[0, 8.175], [0.35, 8.155], [0.7, 8.1], [1.0, 8.01], [1.18, 7.92], [1.31, 7.81], [1.39, 7.67], [1.435, 7.42], [WALL, 7.12]];
const LEDGE_RING: ReadonlyArray<Pt> = [[0, 8.145], [0.35, 8.125], [0.7, 8.07], [0.99, 7.98], [1.165, 7.895], [1.295, 7.785], [1.38, 7.65], [1.43, 7.41], [WALL, 7.12]];
const SCREEN_FOOT: ReadonlyArray<Pt> = [[0, 7.95], [0.13, 7.946], [0.58, 7.915], [1.036, 7.87], [1.2, 7.791], [1.327, 7.641], [1.404, 7.465], [1.44, 7.271], [WALL, 7.12]];
const SCREEN_HEAD: ReadonlyArray<Pt> = [[0, 7.725], [0.13, 7.72], [0.58, 7.69], [1.035, 7.64], [1.187, 7.565], [1.302, 7.444], [1.377, 7.313], [1.425, 7.197], [WALL, 7.12]];
const RINGS: ReadonlyArray<CabRing> = [
  { y: FACE_FOOT, p: LOWER },
  { y: 2.44, p: LOWER },
  { y: LEDGE, p: LEDGE_RING },
  { y: 2.5, p: SCREEN_FOOT },
  { y: HEAD, p: SCREEN_HEAD },
  { y: HEAD, p: [[0, 7.915], [0.352, 7.9], [0.706, 7.854], [1.021, 7.775], [1.227, 7.662], [1.373, 7.491], [1.475, 7.291], [1.505, 6.76], [1.49, ARCH]] },
  { y: 3.42, p: [[0, 7.845], [0.351, 7.83], [0.705, 7.779], [0.995, 7.691], [1.181, 7.573], [1.322, 7.407], [1.407, 7.215], [1.44, 6.76], [1.42, ARCH]] },
  { y: 3.5, p: [[0, 7.75], [0.341, 7.73], [0.673, 7.67], [0.939, 7.578], [1.121, 7.451], [1.246, 7.285], [1.324, 7.097], [1.36, 6.851], [1.365, ARCH]] },
  { y: 3.6, p: [[0, 7.605], [0.321, 7.585], [0.631, 7.525], [0.875, 7.419], [1.041, 7.29], [1.153, 7.127], [1.225, 6.943], [1.26, 6.711], [1.27, ARCH]] },
  { y: 3.7, p: [[0, 7.4], [0.3, 7.38], [0.57, 7.32], [0.79, 7.22], [0.94, 7.1], [1.04, 6.95], [1.1, 6.79], [1.135, 6.62], [1.145, ARCH]] },
  { y: 3.8, p: [[0, 7.15], [0.25, 7.13], [0.48, 7.07], [0.67, 6.98], [0.8, 6.88], [0.88, 6.77], [0.94, 6.66], [0.97, 6.55], [0.98, ARCH]] },
  { y: 3.87, p: [[0, 6.95], [0.18, 6.94], [0.35, 6.9], [0.5, 6.83], [0.6, 6.76], [0.67, 6.69], [0.71, 6.61], [0.73, 6.53], [0.74, ARCH]] },
  { y: 3.92, p: [[0, 6.72], [0.1, 6.715], [0.2, 6.69], [0.29, 6.66], [0.35, 6.62], [0.39, 6.58], [0.42, 6.53], [0.435, 6.49], [0.44, ARCH]] },
];

/** The cab's plan between the foot and the roof's edge at height y. */
function planAt(y: number): Pt[] {
  let i = 1;
  while (i < 4 && RINGS[i]!.y < y) i++;
  const a = RINGS[i - 1]!, b = RINGS[i]!;
  const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
  return a.p.map((p, k): Pt => [p[0] + t * (b.p[k]![0] - p[0]), p[1] + t * (b.p[k]![1] - p[1])]);
}

/** |x| of the face z from the centre line. */
export function faceX(z: number, y: number): number {
  const p = planAt(y), a = Math.abs(z);
  for (let i = 1; i < p.length; i++) if (a <= p[i]![0]) return p[i - 1]![1] + ((a - p[i - 1]![0]) * (p[i]![1] - p[i - 1]![1])) / (p[i]![0] - p[i - 1]![0]);
  return p[p.length - 1]![1];
}

/** The distance of the side from the centre line at x. */
function sideZ(x: number, y: number): number {
  const a = Math.abs(x);
  if (y > HEAD) return WALL - ((y - HEAD) / (CANT - HEAD)) * 0.035;
  if (a <= 7.12 || y < FACE_FOOT) return WALL;
  const p = planAt(y);
  for (let i = p.length - 1; i > 0; i--) if (a <= p[i - 1]![1]) return p[i]![0] + ((a - p[i]![1]) * (p[i - 1]![0] - p[i]![0])) / (p[i - 1]![1] - p[i]![1]);
  return p[0]![0];
}

/** Places on end e's face (u = z) and on side s (u = x), the corner included. */
// (both stand off the corner they share the same way, so paint running round it meets)
export const onFace = (e: number): Place => (z, y, d) => [e * (faceX(z, y) + d), y, z + Math.sign(z) * d * Math.max(0, Math.min(1, (Math.abs(z) - 1.18) / 0.13))];
export const onWall = (s: number): Place => (x, y, d) => [x + Math.sign(x) * d * Math.max(0, Math.min(1, (Math.abs(x) - 7.67) / 0.14)), y, s * (sideZ(x, y) + d)];
/** Where a panel on the face or along the side breaks: the rings' points. */
const FACE_U = [1.31, 1.18, 1.0, 0.7, 0.35].flatMap((z) => [-z, z]).concat([0]).sort((a, b) => a - b);
const SIDE_U = [7.12, 7.27, 7.42, 7.46, 7.63, 7.67, 7.81].flatMap((x) => [-x, x]).sort((a, b) => a - b);

/** Clips a convex outline to lo <= coordinate k <= hi. */
function clip(q: Ring, k: number, lo: number, hi: number): Ring {
  let out: Ring = q;
  for (const sign of [1, -1]) {
    const lim = sign > 0 ? lo : hi;
    const src: Ring = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i]!, b = src[(i + 1) % src.length]!;
      const da = sign * (a[k]! - lim), db = sign * (b[k]! - lim);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    }
  }
  return out;
}

/** A convex outline painted d off a surface, cut at the surface's breaks so that it follows the skin. */
function paint(m: MeshBuilder, mat: string, at: Place, n: Vec3, q: Ring, d: number, us: readonly number[], vs: readonly number[]): void {
  const cuts = (k: number, br: readonly number[]): number[] => {
    const c = q.map((p) => p[k]!), lo = Math.min(...c), hi = Math.max(...c);
    return [lo, ...br.filter((b) => b > lo + 1e-4 && b < hi - 1e-4), hi];
  };
  const U = cuts(0, us), V = cuts(1, vs), tris: Vec3[] = [];
  for (let i = 1; i < U.length; i++)
    for (let j = 1; j < V.length; j++) {
      const c = clip(clip(q, 0, U[i - 1]!, U[i]!), 1, V[j - 1]!, V[j]!);
      for (let k = 1; k + 1 < c.length; k++) tris.push(at(c[0]![0], c[0]![1], d), at(c[k]![0], c[k]![1], d), at(c[k + 1]![0], c[k + 1]![1], d));
    }
  m.facets(mat, tris, n);
}
const wallPaint = (m: MeshBuilder, mat: string, s: number, q: Ring, d: number): void => paint(m, mat, onWall(s), [0, 0, s], q, d, SIDE_U, [2.44, LEDGE, 2.5, HEAD]);
const facePaint = (m: MeshBuilder, mat: string, e: number, q: Ring, d: number): void => paint(m, mat, onFace(e), [e, 0, 0], q, d, FACE_U, []);
const skirtAt = (s: number): Place => (x, y, d) => [x, y, s * (skirtZ(x) + d)];
const mirror = (q: ReadonlyArray<Pt>): Ring => q.map((p): [number, number] => [-p[0], p[1]]).reverse();

/** The materials of a cab's zones between the rings: the face, the ledge, the screen frame, the roof's edge, the dome. */
export interface CabPaint { face: string; frame: string; edge: string; dome: string }

function cabSkin(m: MeshBuilder, e: number, c: CabPaint): void {
  const P = (r: CabRing, k: number, s: number): Vec3 => [e * r.p[k]![1], r.y, s * r.p[k]![0]];
  const zone = (i: number): string => (i <= 3 ? c.face : i === 4 ? c.frame : i === 5 ? "soffit" : i <= 6 ? c.edge : c.dome);
  for (let i = 1; i < RINGS.length; i++) {
    const a = RINGS[i - 1]!, b = RINGS[i]!;
    for (const s of [1, -1])
      for (let k = 1; k < a.p.length; k++) {
        const q: Vec3[] = [P(a, k - 1, s), P(a, k, s), P(b, k, s), P(b, k - 1, s)];
        // the roof's edge looks down where it stands out over the screens, the dome and the ledge look up
        const dy = i === 3 ? 1.5 : i > 6 ? 1 : 0;
        const dx = a.p[k - 1]![1] - a.p[k]![1], dz = a.p[k]![0] - a.p[k - 1]![0], l = Math.hypot(dx, dz);
        const n: Vec3 = i === 5 ? [0, -1, 0] : [(e * dz) / l, dy, (s * dx) / l];
        const quad = (mat: string, p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3): void => m.facets(mat, [p0, p1, p2, p0, p2, p3], n);
        if (i !== 4) { quad(zone(i), q[0]!, q[1]!, q[2]!, q[3]!); continue; }
        // the rim's shadow on the head of the screen frame
        const f = (SHADE - a.y) / (b.y - a.y), mid = (u: Vec3, v: Vec3): Vec3 => [u[0] + f * (v[0] - u[0]), SHADE, u[2] + f * (v[2] - u[2])];
        const h0 = mid(q[0]!, q[3]!), h1 = mid(q[1]!, q[2]!);
        quad(zone(i), q[0]!, q[1]!, h1, h0);
        quad("shade", h0, h1, q[2]!, q[3]!);
      }
  }
  // the joint between the rim and the dome
  const rim = RINGS[6]!, out = 0.004;
  for (const s of [1, -1])
    for (let k = 1; k < rim.p.length; k++) {
      const at = (i: number, y: number): Vec3 => [e * (rim.p[i]![1] + (i < 8 ? out : 0)), y, s * (rim.p[i]![0] + out)];
      const dx = rim.p[k - 1]![1] - rim.p[k]![1], dz = rim.p[k]![0] - rim.p[k - 1]![0], l = Math.hypot(dx, dz), y0 = rim.y - 0.009, y1 = rim.y + 0.003;
      m.facets("joint", [at(k - 1, y0), at(k, y0), at(k, y1), at(k - 1, y0), at(k, y1), at(k - 1, y1)], [(e * dz) / l, 0, (s * dx) / l]);
    }
  // the floor under the face, ahead of the headstock
  const f = RINGS[0]!, floor: Vec3[] = [];
  for (let k = 1; k < f.p.length; k++) floor.push(P(f, k - 1, 1), P(f, k, 1), P(f, k, -1), P(f, k - 1, 1), P(f, k, -1), P(f, k - 1, -1));
  m.facets("underframe", floor, [0, -1, 0]);
  // the rim's end where it runs out on the side wall, its underside there
  const [lo, hi] = [RINGS[5]!, RINGS[6]!], X = e * ARCH, [zl, zh] = [lo.p[8]![0], hi.p[8]![0]];
  for (const s of [1, -1]) {
    m.facets(c.edge, [[X, lo.y, s * zl], [X, hi.y, s * zh], [X, hi.y, s * 1.38], [X, lo.y, s * zl], [X, hi.y, s * 1.38], [X, lo.y, s * 1.38]], [-e, 0, 0]);
    m.facets("soffit", [[e * 7.12, HEAD, s * WALL], [X, lo.y, s * zl], [X, HEAD, s * WALL]], [0, -1, 0]);
  }
  const top = RINGS[RINGS.length - 1]!;
  const cap: Vec3[] = [];
  for (let k = 1; k < top.p.length; k++) cap.push(P(top, k - 1, 1), P(top, k, 1), P(top, k, -1), P(top, k - 1, 1), P(top, k, -1), P(top, k - 1, -1));
  m.facets(c.dome, cap, [0, 1, 0]);
}

// --- the sides and the skirt -----------------------------------------------------------------------

/** The skirt plate's distance from the centre line: it follows the cab's sides in. */
function skirtZ(x: number): number { const a = Math.abs(x); return a <= 7.1 ? SKIRT_Z : a <= 7.55 ? SKIRT_Z - ((a - 7.1) / 0.45) * 0.025 : SKIRT_Z - 0.025 - ((a - 7.55) / (SKIRT_X - 7.55)) * 0.095; }
/** The fold's height and the skirt's foot at x. */
const foldY = (x: number): number => { const a = Math.abs(x); return a <= 7.1 ? FOLD : FOLD - ((a - 7.1) / (SKIRT_X - 7.1)) * 0.125; };
const footY = (x: number): number => { const a = Math.abs(x); return a <= 6.6 ? CUT : a >= 7.05 ? 0.855 : CUT - ((a - 6.6) / 0.45) * (CUT - 0.855); };
/** The skirt between the bogies: |x| of its slanting ends at the cutouts' heads and at the foot; the foot's distance out. */
export const MID = [3.31, 3.075] as const;
const FOOT_Z = 1.382;

/** The skirt: its bands [y0, y1, material] from the foot up to the fold. */
function skirt(m: MeshBuilder, s: number, bands: ReadonlyArray<readonly [number, number, string]>, cabTop: string): void {
  const xs = [-SKIRT_X, -7.55, -7.1, -7.05, -6.6, 2.98, 6.6, 7.05, 7.1, 7.55, SKIRT_X];
  const p = (x: number, y: number): Vec3 => [x, y, s * skirtZ(x)];
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1]!, b = xs[i]!;
    for (const [y0, y1, mat] of bands) {
      const la = Math.max(y0, footY(a)), lb = Math.max(y0, footY(b)), ha = Math.min(y1, foldY(a)), hb = Math.min(y1, foldY(b));
      if (ha <= la && hb <= lb) continue;
      const A = Math.max(ha, la), B = Math.max(hb, lb);
      m.facets(mat, [p(a, la), p(b, lb), p(b, B), p(a, la), p(b, B), p(a, A)], [0, 0, s]);
    }
    const last = bands[bands.length - 1]![2];
    const inner = (x: number, y: number): Vec3 => [x, y, s * (skirtZ(x) - 0.1)];
    m.facets(a >= 2.98 || b <= -7.1 ? cabTop : last, [p(a, foldY(a)), p(b, foldY(b)), inner(b, foldY(b) + 0.01), p(a, foldY(a)), inner(b, foldY(b) + 0.01), inner(a, foldY(a) + 0.01)], [0, 1, 0]);
    m.facets("underframe", [p(a, footY(a)), p(b, footY(b)), inner(b, footY(b)), p(a, footY(a)), inner(b, footY(b)), inner(a, footY(a))], [0, -1, 0]);
    // the plate's back where it stands free beside the headstock, seen from under the other side
    if (a >= 7.05 || b <= -7.05) m.facets("underframe", [inner(a, footY(a)), inner(b, footY(b)), inner(b, foldY(b) + 0.01), inner(a, footY(a)), inner(b, foldY(b) + 0.01), inner(a, foldY(a) + 0.01)], [0, 0, -s]);
  }
  // the plates' front ends, standing free of the headstock
  for (const e of [1, -1])
    for (const [y0, y1, mat] of bands) {
      const x = e * SKIRT_X, [a, b] = [Math.max(y0, footY(x)), Math.min(y1, foldY(x))], z = skirtZ(x);
      if (b > a) m.facets(mat === "white" ? "skirt" : mat, [[x, a, s * z], [x, b, s * z], [x, b, s * (z - 0.12)], [x, a, s * z], [x, b, s * (z - 0.12)], [x, a, s * (z - 0.12)]], [e, 0, 0]);
    }
  m.scope("between the bogies", () => {
    const low = bands[0]![2], [h, f] = MID;
    const q = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
    m.facets(low, [q(-h, CUT, SKIRT_Z), q(h, CUT, SKIRT_Z), q(f, FOOT, FOOT_Z), q(-h, CUT, SKIRT_Z), q(f, FOOT, FOOT_Z), q(-f, FOOT, FOOT_Z)], [0, -0.2, s]);
    m.facets("underframe", [q(-f, FOOT, FOOT_Z), q(f, FOOT, FOOT_Z), q(f, FOOT, 0), q(-f, FOOT, FOOT_Z), q(f, FOOT, 0), q(-f, FOOT, 0)], [0, -1, 0]);
    for (const e of [1, -1]) m.facets("underframe", [q(e * h, CUT, SKIRT_Z), q(e * f, FOOT, FOOT_Z), q(e * f, FOOT, 0), q(e * h, CUT, SKIRT_Z), q(e * f, FOOT, 0), q(e * h, CUT, 0)], [e, -0.5, 0]);
  });
}

/** The outer edge of the blue scheme's arrow, counter-clockwise: the shaft's foot, the notch, the head's foot, its point, its top, the tail. */
const ARROW: ReadonlyArray<Pt> = [[-5.31, 2.537], [2.67, 2.59], [3.12, 2.065], [2.47, 1.505], [5.8, 1.505], [6.35, 2.086], [5.27, 3.15], [-5.81, 3.15]];
const EDGE = 0.055;

/** A simple polygon moved in by d: its edges' parallels, met at each corner. */
function inset(poly: ReadonlyArray<Pt>, d: number): Pt[] {
  const n = poly.length;
  const line = (i: number): readonly [number, number, number, number] => {
    const a = poly[i]!, b = poly[(i + 1) % n]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    return [a[0] - (dy / l) * d, a[1] + (dx / l) * d, dx, dy];
  };
  return poly.map((_, i): Pt => {
    const p = line((i + n - 1) % n), q = line(i), den = p[2] * q[3] - p[3] * q[2];
    const t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / den;
    return [p[0] + t * p[2], p[1] + t * p[3]];
  });
}

/** The arrow in convex pieces: the shaft, the head below the notch's tip, the head above it. */
function arrowPieces(a: ReadonlyArray<Pt>): Ring[] {
  const c = (...k: Pt[]): Ring => k.map((p): [number, number] => [p[0], p[1]]);
  const top: Pt = [a[1]![0], a[6]![1]];
  return [c(a[0]!, a[1]!, top, a[7]!), c(a[3]!, a[4]!, a[5]!, a[2]!), c(a[2]!, a[5]!, a[6]!, top, a[1]!)];
}

/** Fret's white field: its edges at height y, leaning back toward -x. */
const fieldX = (y: number): readonly [number, number] => [-0.068 - 0.535 * (y - 1.109), 3.196 - 0.535 * (y - 1.109)];

function sidePaint(m: MeshBuilder, s: number, k: Scheme): void {
  const L1 = 0.003, L2 = 0.006, B = 7.12;
  if (k === "blue") {
    // the face's two bands run on from the -x cab, their ends slanted; the one band of the +x cab ends in a point behind the corner
    wallPaint(m, "white", s, [[-7.81, 1.968], [-3.88, 1.968], [-3.64, 2.19], [-7.81, 2.19]], L1);
    wallPaint(m, "white", s, [[-7.81, 1.665], [-4.17, 1.665], [-3.93, 1.9], [-7.81, 1.9]], L1);
    wallPaint(m, "white", s, [[7.31, 1.665], [7.81, 1.665], [7.81, 1.96], [7.31, 1.96], [7.2, 1.8]], L1);
    for (const q of arrowPieces(ARROW)) wallPaint(m, "white", s, q, L1);
    for (const q of arrowPieces(inset(ARROW, EDGE))) wallPaint(m, "navy", s, q, L2);
    // the dark field round each cab side window: both ends lean the same way
    wallPaint(m, "navy", s, [[-B, 2.5], [-5.85, 2.5], [-6.54, HEAD], [-B, HEAD]], L1);
    wallPaint(m, "navy", s, [[6.53, 2.5], [B, 2.5], [B, HEAD], [5.78, HEAD]], L1);
    return;
  }
  const [r1, r2, r3] = [fieldX(FOLD)[1], fieldX(HEAD)[1], fieldX(CANT)[1]];
  const lean = (y: number): number => 6.555 - 0.507 * (y - 2.495);
  wallPaint(m, "green", s, [[r1, FOLD], [B, FOLD], [B, LEDGE], [lean(LEDGE), LEDGE], [lean(HEAD), HEAD], [r2, HEAD]], L1);
  wallPaint(m, "green", s, [[r2, HEAD], [lean(HEAD), HEAD], [lean(CANT), CANT], [r3, CANT]], L1);
  wallPaint(m, "cab", s, [[lean(2.5), 2.5], [B, 2.5], [B, HEAD], [lean(HEAD), HEAD]], L1);
  wallPaint(m, "cab", s, [[lean(HEAD), HEAD], [ARCH, HEAD], [ARCH, CANT], [lean(CANT), CANT]], L1);
  wallPaint(m, "cab", s, mirror([[lean(2.5) - 0.3, 2.5], [B, 2.5], [B, HEAD], [lean(HEAD) + 0.25, HEAD]]), L1);
  wallPaint(m, "green", s, [[-B, FOLD], [-7.11, FOLD], [-7.11, LEDGE], [-B, LEDGE]], L1);
  const f = (a: number, b: number): Ring => [[fieldX(a)[0], a], [fieldX(a)[1], a], [fieldX(b)[1], b], [fieldX(b)[0], b]];
  paint(m, "white", skirtAt(s), [0, 0, s], f(1.109, FOLD - 0.001), L1, [], []);
  for (const [a, b] of [[FOLD, HEAD], [HEAD, CANT]] as const) wallPaint(m, "white", s, f(a, b), L1);
}

/** The radiator grille with its upper front corner cut off: [x, y] of the foot, the cut and the head. */
export const GRILLE = { x0: 3.55, x1: 5.76, y0: 1.56, y1: 3.085, cutX: 5.24, cutY: 2.59 } as const;

function grille(m: MeshBuilder, s: number): void {
  const g = GRILLE, at = onWall(s), n: Vec3 = [0, 0, s];
  const out = (o: number): Ring => [[g.x0 - o, g.y0 - o], [g.x1 + o, g.y0 - o], [g.x1 + o, g.cutY + o * 0.4], [g.cutX + o * 0.4, g.y1 + o], [g.x0 - o, g.y1 + o]];
  m.scope("radiator grille", () => {
    surfacePanel(m, "grilleFrame", at, n, out(0.03), 0, 0.016);
    paint(m, "louvre", at, n, out(0), 0.019, [], []);
    const pitch = 0.0685;
    for (let i = 0; i < 32; i++) {
      const x = g.x0 + 0.022 + i * pitch, w = 0.03;
      const top = (u: number): number => Math.min(g.y1, g.y1 - ((u - g.cutX) / (g.x1 - g.cutX)) * (g.y1 - g.cutY)) - 0.012;
      const q: Ring = [[x, g.y0 + 0.012], [x + w, g.y0 + 0.012], [x + w, top(x + w)], [x, top(x)]];
      m.facets("grilleSlat", [at(q[0]![0], q[0]![1], 0.03), at(q[1]![0], q[1]![1], 0.03), at(q[2]![0], q[2]![1], 0.03), at(q[0]![0], q[0]![1], 0.03), at(q[2]![0], q[2]![1], 0.03), at(q[3]![0], q[3]![1], 0.03)], n);
    }
  });
  m.scope("small louvre", () => {
    paint(m, "louvre", at, n, rect(1.63, 2.69, 2.235, 3.01), 0.009, [], []);
    for (let i = 0; i < 9; i++) paint(m, "smallSlat", at, n, rect(1.655 + i * 0.065, 2.705, 1.69 + i * 0.065, 2.995), 0.014, [], []);
  });
}

/** An outline's hairline seam, w wide, d off the wall. */
function seam(m: MeshBuilder, at: Place, n: Vec3, x0: number, x1: number, y0: number, y1: number, d: number, w = 0.012): void {
  for (const q of [rect(x0, y0, x1, y0 + w), rect(x0, y1 - w, x1, y1), rect(x0, y0 + w, x0 + w, y1 - w), rect(x1 - w, y0 + w, x1, y1 - w)]) paint(m, "seam", at, n, q, d, SIDE_U, []);
}

/** A flat ring of n sides, as quads. */
function ringQuads(x: number, y: number, rx: number, ry: number, w: number, n: number): Ring[] {
  const out: Ring[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    out.push([[x + rx * Math.cos(a), y + ry * Math.sin(a)], [x + rx * Math.cos(b), y + ry * Math.sin(b)], [x + (rx - w) * Math.cos(b), y + (ry - w) * Math.sin(b)], [x + (rx - w) * Math.cos(a), y + (ry - w) * Math.sin(a)]]);
  }
  return out;
}

function sideFittings(m: MeshBuilder, s: number): void {
  const at = onWall(s), low = skirtAt(s), n: Vec3 = [0, 0, s];
  const D = 0.009;
  m.scope("tall door", () => seam(m, at, n, -3.42, -2.61, 1.65, 3.15, D));
  m.scope("hatch", () => {
    seam(m, at, n, -0.506, 1.39, 1.677, 2.052, D);
    for (const q of ringQuads(0.414, 1.864, 0.15, 0.135, 0.018, 12)) paint(m, "seam", at, n, q, D + 0.001, [], []);
  });
  m.scope("lifting hooks", () => {
    for (const x of [-7.62, -2.12, 2.06, 7.62]) {
      const z = at(x, 1.62, 0.02);
      m.rod("gear", [x - 0.085, 1.53, z[2]], [x, 1.78, z[2]], 0.012, 4, false);
      m.rod("gear", [x + 0.085, 1.53, z[2]], [x, 1.78, z[2]], 0.012, 4, false);
      block(m, "gear", x - 0.055, x + 0.055, 1.55, 1.68, ...side(s, at(x, 1.6, -0.02)[2] * s, at(x, 1.6, 0.045)[2] * s));
    }
  });
  m.scope("fillers", () => {
    // the same on both sides after half a turn (67587's right side, 67579's left)
    const x = -s * 0.883, x2 = -s * 0.292, cap = ngon(8, 0.055, 0, x, 1.25), [z0, z1] = side(s, SKIRT_Z, 1.5);
    paint(m, "louvre", low, n, ngon(10, 0.1, 0, x, 1.274), 0.008, [], []);
    m.sweep("gear", "z", cap, z0, cap, z1);
    paint(m, "louvre", low, n, rect(x2 - 0.04, 1.18, x2 + 0.04, 1.35), 0.008, [], []);
  });
  m.scope("covers", () => {
    for (const x of [-5.81, -4.95, 4.95, 5.81]) for (const q of ringQuads(x, 1.25, 0.2, 0.19, 0.011, 12)) paint(m, "seam", low, n, q, 0.0075, [], []);
    for (const x of [-s * 2.5, s * 2.15]) {
      const r = roundRect(x - 0.38, x + 0.38, 0.91, 1.24, 0.14, 2), c: Pt = [x, 1.075];
      for (let i = 0; i < r.length; i++) {
        const a = r[i]!, b = r[(i + 1) % r.length]!, k = 0.965;
        paint(m, "seam", low, n, [a, b, [c[0] + (b[0] - c[0]) * k, c[1] + (b[1] - c[1]) * k], [c[0] + (a[0] - c[0]) * k, c[1] + (a[1] - c[1]) * k]], 0.0075, [], []);
      }
    }
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab door" : "rear cab door", () => {
      const R = (x0: number, x1: number, y0: number, y1: number): Ring => (e > 0 ? rect(x0, y0, x1, y1) : rect(-x1, y0, -x0, y1));
      for (const q of [R(6.585, 6.599, 1.53, 2.5), R(7.08, 7.094, 1.53, 2.5), R(6.585, 7.094, 1.515, 1.532), R(6.58, 7.17, LEDGE - 0.006, LEDGE + 0.012)]) paint(m, "seam", at, n, q, 0.012, SIDE_U, []);
      m.scope("window", () => {
        surfacePanel(m, "doorFrame", at, n, R(6.59, 7.17, 2.515, 3.17), -0.004, 0.014, SIDE_U, []);
        paint(m, "shade", at, n, R(6.45, 7.12, 3.17, HEAD), 0.012, [], []);
        surfacePanel(m, "glass", at, n, R(6.665, 7.115, 2.55, 3.155), 0, 0.019, [], []);
        paint(m, "doorFrame", at, n, R(6.665, 7.115, 2.55, 2.575), 0.022, [], []);
      });
      // the long rails either side of the door, down over the skirt
      for (const x of [6.465, 7.1]) {
        const z = s * (SKIRT_Z + 0.045);
        m.rod("handrail", [e * x, 1.21, z], [e * x, 2.47, z], 0.016, 6);
        m.rod("handrail", [e * x, 2.46, z], [e * x, 2.46, s * (WALL - 0.01)], 0.013, 5, false);
        m.rod("handrail", [e * x, 1.22, z], [e * x, 1.22, s * (SKIRT_Z - 0.01)], 0.013, 5, false);
      }
      block(m, "handrail", ...along(e, 6.97, 7.05), 1.83, 1.85, ...side(s, WALL - 0.01, WALL + 0.045));
      // the step pocket under the door and the one ahead of it
      paint(m, "louvre", low, n, R(6.7, 6.96, 1.1, 1.215), 0.008, [7.1, -7.1], []);
      paint(m, "louvre", low, n, R(7.62, 7.94, 1.16, 1.28), 0.008, [], []);
      // the plate over the bogie's springs
      block(m, "skirt", ...along(e, 4.37, 5.59), 0.768, 1.0, ...side(s, SKIRT_Z - 0.04, SKIRT_Z + 0.014));
      block(m, "louvre", ...along(e, 4.93, 5.03), 0.86, 0.9, ...side(s, SKIRT_Z, SKIRT_Z + 0.017));
    });
}

/** Text on a side, its middle at x = c, reading left to right. */
function onSideText(m: MeshBuilder, s: number, mat: string, text: string, c: number, y: number, h: number, st: LetterStyle, d: number): void {
  const at = onWall(s), w = wordWidth(text, h, st);
  m.facets(mat, letters(text, c - (s * w) / 2, y, h, s < 0, st).map((p): Vec3 => at(p[0], p[1], d)), [0, 0, s]);
}

/** SNCF's 2005 emblem: the leaning red to purple field and the white letters; (u, v) its lower left corner as read, w wide. */
function carmillon(m: MeshBuilder, at: Place, n: Vec3, flip: boolean, u: number, v: number, w: number, d: number): void {
  const X = (t: number): number => (flip ? u - t * w : u + t * w);
  const h = w * 0.62;
  const q = (pts: ReadonlyArray<Pt>): Ring => pts.map((p): [number, number] => [X(p[0]), v + p[1] * h]);
  paint(m, "sncfPurple", at, n, q([[0, 0], [0.45, 0.0], [0.5, 0.98], [0.02, 1]]), d, FACE_U, []);
  paint(m, "sncfRed", at, n, q([[0.45, 0.0], [0.86, 0.04], [1, 0.6], [0.94, 0.78], [0.5, 0.98]]), d, FACE_U, []);
  const st: LetterStyle = { weight: 0.17, width: 0.56, gap: 0.08, slant: 0.18 }, lh = h * 0.4;
  m.facets("white", letters("SNCF", X(0.13), v + h * 0.28, lh, flip, st).map((p): Vec3 => at(p[0], p[1], d + 0.004)), n);
}

function sideLettering(m: MeshBuilder, s: number, k: Scheme, number: string): void {
  if (k === "blue") {
    onSideText(m, s, "white", `5${number}`, s > 0 ? -1.17 : -1.58, 1.668, 0.195, { weight: 0.14, width: 0.56, gap: 0.2 }, D_TEXT);
    carmillon(m, onWall(s), [0, 0, s], s < 0, s > 0 ? -2.25 : -0.56, 1.73, 0.46, D_TEXT);
    return;
  }
  // the tall leaning F, the smaller RET (67579), reading the same way on both sides
  const word = (t: string, c: number, h: number, width: number): void => onSideText(m, s, "fretGreen", t, c, 1.565, h, { weight: 0.2, width, slant: 0.26, gap: 0.12 }, D_TEXT);
  word("F", s > 0 ? 0.25 : 2.13, 0.74, 0.95);
  word("RET", s > 0 ? 1.47 : 0.91, 0.6, 0.93);
  const logo = -4.97, at = onWall(s);
  const P = (pts: ReadonlyArray<Pt>): Ring => pts.map((p): [number, number] => [logo + s * p[0], p[1]]);
  paint(m, "fretOrange", at, [0, 0, s], P([[-0.45, 2.235], [0.33, 2.235], [0.55, 2.33], [0.42, 2.34]]), D_TEXT, [], []);
  onSideText(m, s, "fretBlue", "SNCF", logo, 2.07, 0.13, { weight: 0.24, width: 1.05, gap: 0.08, slant: 0.1 }, D_TEXT);
  paint(m, "white", at, [0, 0, s], P([[-1.07, 1.955], [0.25, 1.955], [0.25, 2.02], [-1.07, 2.02]]), D_TEXT, [], []);
  // the number, its first two figures dark and the others blue
  const st: LetterStyle = { weight: 0.15, width: 0.66, gap: 0.16 }, h = 0.172, w2 = wordWidth(number.slice(0, 2), h, st), w = wordWidth(number, h, st);
  onSideText(m, s, "ink", number.slice(0, 2), logo + s * (w2 / 2 - w / 2), 1.582, h, st, D_TEXT);
  onSideText(m, s, "fretBlue", number.slice(2), logo + s * (w / 2 - (w - w2 - h * 0.16) / 2), 1.582, h, st, D_TEXT);
  // the cabs' numbers
  onSideText(m, s, "white", "2", 7.27, 1.86, 0.17, { weight: 0.18 }, 0.02);
  onSideText(m, s, "white", "1", -7.27, 1.86, 0.17, { weight: 0.18 }, 0.02);
}
const D_TEXT = 0.012;

// --- the faces -------------------------------------------------------------------------------------

const PANE = { z: [0.13, 1.035], y: [2.52, 3.15] } as const;

function screens(m: MeshBuilder, e: number): void {
  const at = onFace(e), n: Vec3 = [e, 0, 0];
  const U = [-1.035, -0.58, -0.13, 0.13, 0.58, 1.035];
  m.scope("windscreens", () => {
    for (const s of [1, -1]) {
      const [z0, z1] = side(s, PANE.z[0], PANE.z[1]);
      surfacePanel(m, "rubber", at, n, roundRect(z0 - 0.01, z1 + 0.01, PANE.y[0] - 0.01, PANE.y[1] + 0.015, 0.05), -0.004, 0.012, U, []);
      surfacePanel(m, "glass", at, n, roundRect(z0 + 0.025, z1 - 0.025, PANE.y[0] + 0.025, PANE.y[1] - 0.015, 0.035), 0, 0.018, U, []);
      // the heater strip and the wiper's spindle at each pane's inner foot, the blade leaning outward and up (67628, 67587)
      block(m, "rubber", ...along(e, 7.93, 7.985), 2.5, 2.535, ...side(s, 0.2, 0.52));
      // both blades lean the same way, up toward the cab's left as its driver sees it
      const lean = -e * s;
      const w = lean > 0 ? [0.34, 0.86] as const : [0.62, 0.28] as const;
      const a = at(s * w[0], 2.57, 0.04), b = at(s * w[1], 3.03, 0.03);
      m.rod("rubber", a, b, 0.013, 5);
      const c = at(s * (w[0] + (w[1] - w[0]) * 0.35), 2.73, 0.024), d = at(s * (w[1] + (w[1] - w[0]) * 0.12), 3.085, 0.024);
      m.rod("rubber", c, d, 0.02, 4);
    }
    // the hinges on the pillar
    for (const z of [-0.09, 0.09]) for (const y of [2.6, 2.98]) block(m, "rubber", ...along(e, faceX(z, y) - 0.02, faceX(z, y) + 0.018), y, y + 0.04, z - 0.013, z + 0.013);
  });
}

function along(e: number, a: number, b: number): [number, number] { return e > 0 ? [a, b] : [-b, -a]; }

/** A lamp in its barrel standing off the bowed face, its front in the plane |x| = x. */
function lamp(m: MeshBuilder, e: number, z: number, y: number, x: number, r: number, lens: number, mat: string, barrel: string): void {
  const at = (q: number, k: number): Ring => ngon(k, q, 0, z, y);
  const foot = faceX(Math.abs(z) + r, y) - 0.03;
  m.sweep(barrel, "x", at(r, 12), e * foot, at(r, 12), e * (x - 0.035), false);
  m.sweep("bezel", "x", at(r + 0.006, 12), e * (x - 0.035), at(r - 0.012, 12), e * x);
  m.sweep("rim", "x", at(lens + 0.018, 12), e * (x - 0.005), at(lens + 0.012, 12), e * (x + 0.006));
  m.sweep(mat, "x", at(lens, 12), e * x, at(lens * 0.75, 12), e * (x + 0.02));
}

function faceText(m: MeshBuilder, e: number, mat: string, text: string, y: number, h: number, st: LetterStyle, d: number): void {
  const w = wordWidth(text, h, st), at = onFace(e);
  m.facets(mat, letters(text, (e * w) / 2, y, h, e > 0, st).map((p): Vec3 => at(p[0], p[1], d)), [e, 0, 0]);
}

function faceFittings(m: MeshBuilder, e: number, k: Scheme, number: string): void {
  const at = onFace(e), n: Vec3 = [e, 0, 0];
  if (k === "blue") {
    m.scope("bands", () => {
      for (const [a, b] of e > 0 ? [[1.665, 1.96]] as const : [[1.968, 2.19], [1.665, 1.9]] as const) facePaint(m, "white", e, rect(-1.31, a, 1.31, b), 0.003);
    });
  }
  m.scope("lamps", () => {
    const barrel = k === "fret" ? "green" : "lampRing";
    for (const s of [1, -1]) {
      lamp(m, e, s * 0.825, 1.672, 8.175, 0.155, 0.105, "lampHead", barrel);
      lamp(m, e, s * 0.528, 1.672, 8.195, 0.112, 0.078, "lampRed", barrel);
    }
  });
  m.scope("cast plate", () => {
    surfacePanel(m, k === "fret" ? "greenDark" : e > 0 ? "navy" : "castGrey", at, n, roundRect(-0.25, 0.25, 1.995, 2.15, 0.035), 0, 0.016, [0]);
    surfacePanel(m, k === "fret" ? "green" : e > 0 ? "body" : "white", at, n, roundRect(-0.235, 0.235, 2.01, 2.135, 0.025), 0.01, 0.021, [0]);
    faceText(m, e, k === "fret" ? "greenDark" : e > 0 ? "white" : "castGrey", "SNCF", 2.025, 0.095, { weight: 0.24, width: 0.88, gap: 0.1, slant: 0.06 }, 0.027);
  });
  m.scope("number", () => {
    if (k === "blue") {
      faceText(m, e, "white", number, 1.53, 0.108, { weight: 0.16, width: 0.56, gap: 0.16 }, 0.008);
      if (e < 0) carmillon(m, at, n, false, -0.215, 1.66, 0.43, 0.01);
    } else {
      surfacePanel(m, "green", at, n, rect(-0.2, 1.535, 0.2, 1.68), 0, 0.02, [0]);
      faceText(m, e, "white", number, 1.557, 0.1, { weight: 0.16, width: 0.56, gap: 0.16 }, 0.026);
      // the white SNCF emblem over the plate
      facePaint(m, "white", e, rect(e * 0.1 - 0.29, 2.225, e * 0.1 + 0.29, 2.262), 0.008);
      const q: Ring = e > 0 ? [[-0.27, 2.392], [0.16, 2.345], [-0.2, 2.345]] : [[0.27, 2.392], [-0.16, 2.345], [0.2, 2.345]];
      facePaint(m, "white", e, q, 0.008);
      faceText(m, e, "white", "SNCF", 2.27, 0.07, { weight: 0.26, width: 0.9, gap: 0.08, slant: 0.1 }, 0.008);
    }
  });
  m.scope("grab rails", () => {
    const X = (z: number): number => faceX(z, 2.34) + 0.07;
    for (const s of [1, -1]) {
      const zs = [0.22, 0.74, 1.1, 1.36];
      for (let i = 1; i < zs.length; i++) m.rod("handrail", [e * X(zs[i - 1]!), 2.33, s * zs[i - 1]!], [e * X(zs[i]!), 2.33, s * zs[i]!], 0.0135, 5, i === 1 || i === 3);
      for (const z of [0.25, 0.74, 1.24]) m.rod("handrail", [e * X(z), 2.33, s * z], [e * (X(z) - 0.09), 2.3, s * z], 0.011, 4, false);
    }
    const x = 8.175;
    m.rod("handrail", [e * (x + 0.06), 1.44, -0.2], [e * (x + 0.06), 1.44, 0.2], 0.016, 5);
    for (const z of [-0.19, 0.19]) m.rod("handrail", [e * (x + 0.06), 1.44, z], [e * (x - 0.03), 1.44, z], 0.014, 4, false);
    // the lamp irons beside the headlights
    for (const s of [1, -1]) block(m, k === "fret" ? "green" : "body", ...along(e, 7.77, 7.9), 1.5, 1.66, ...side(s, 1.27, 1.4));
  });
}

// --- the roof --------------------------------------------------------------------------------------

/** The machine room's roof across: [z, y] from the cant to the crown. */
const SECTION: ReadonlyArray<Pt> = [[1.42, CANT], [1.4, 3.5], [1.315, 3.62], [1.2, 3.73], [1.03, 3.83], [0.75, 3.95], [0.42, 4.035], [0, 4.07]];
const secZ = (y: number): number => {
  for (let i = 1; i < SECTION.length; i++) if (y <= SECTION[i]![1]) { const a = SECTION[i - 1]!, b = SECTION[i]!; return a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]); }
  return 0;
};
/** The point d off side s's roof slope at height y. */
const onRoof = (s: number): Place => (x, y, d) => [x, y + d * 0.62, s * (secZ(y) + d * 0.78)];
const ROOF_V = SECTION.map((p) => p[1]);

function machineRoof(m: MeshBuilder, k: Scheme, roof: string): void {
  m.scope("roof shell", () => {
    for (const s of [1, -1])
      for (let i = 1; i < SECTION.length; i++) {
        const a = SECTION[i - 1]!, b = SECTION[i]!;
        const q = (x: number, p: Pt): Vec3 => [x, p[1], s * p[0]];
        m.facets(roof, [q(-ARCH, a), q(ARCH, a), q(ARCH, b), q(-ARCH, a), q(ARCH, b), q(-ARCH, b)], [0, 0.6, s]);
      }
    for (const e of [1, -1]) {
      const fan: Vec3[] = [];
      for (const s of [1, -1]) for (let i = 1; i < SECTION.length; i++) fan.push([e * ARCH, CANT, 0], [e * ARCH, SECTION[i - 1]![1], s * SECTION[i - 1]![0]], [e * ARCH, SECTION[i]![1], s * SECTION[i]![0]]);
      m.facets("arch", fan, [e, 0, 0]);
    }
  });
  for (const s of [1, -1])
    m.scope(s > 0 ? "right louvres" : "left louvres", () => {
      const at = onRoof(s), n: Vec3 = [0, 0.62, s * 0.78];
      for (const x0 of [-4.85, -0.7]) {
        const bay = 4.1 / 8;
        paint(m, "louvreFrame", at, n, rect(x0, 3.455, x0 + 4.1, 3.815), 0.01, [], ROOF_V);
        for (let b = 0; b < 8; b++) {
          const x = x0 + b * bay;
          paint(m, "louvre", at, n, rect(x + 0.03, 3.475, x + bay - 0.02, 3.795), 0.014, [], ROOF_V);
          for (let j = 0; j < 4; j++) paint(m, "louvreSlat", at, n, rect(x + 0.07 + j * 0.11, 3.48, x + 0.118 + j * 0.11, 3.79), 0.019, [], [3.62]);
          // the ribs between the bays stand up off the slope
          const r0 = at(x + 0.005, 3.46, 0.02), r1 = at(x + 0.005, 3.62, 0.034), r2 = at(x + 0.005, 3.81, 0.02);
          m.rod("louvreFrame", r0, r1, 0.018, 3, false);
          m.rod("louvreFrame", r1, r2, 0.018, 3, false);
        }
      }
      // the roof's joints, the gutter along the cant
      for (const x of [-6.0, -5.1, 3.55, 5.2]) paint(m, "seam", at, n, rect(x, CANT + 0.02, x + 0.014, 4.03), 0.006, [], ROOF_V);
      block(m, "seam", -ARCH, ARCH, CANT - 0.008, CANT + 0.012, ...side(s, 1.4, 1.434));
      for (const e of [1, -1])
        m.scope(e > 0 ? "front scoop" : "rear scoop", () => {
          // a flat-topped box growing out of the slope, its rear end slanting
          const [a, b, c] = [e * 5.55, e * 5.78, e * 6.3];
          const p = (x: number, y: number, z: number): Vec3 => [x, y, s * z];
          const foot = 3.45, top = 3.72, z0 = secZ(foot) + 0.012, z1 = 1.3, zi = secZ(top) - 0.03;
          m.facets("scoop", [p(a, foot, z0), p(c, foot, z0), p(c, top, z1), p(a, foot, z0), p(c, top, z1), p(b, top, z1)], [0, 0.2, s]);
          m.facets("scoop", [p(b, top, z1), p(c, top, z1), p(c, top + 0.03, zi), p(b, top, z1), p(c, top + 0.03, zi), p(b, top + 0.03, zi)], [0, 1, 0]);
          m.facets("arch", [p(a, foot, z0), p(b, top, z1), p(b, top + 0.03, zi)], [-e, 0.3, 0]);
          m.facets("scoop", [p(c, foot, z0), p(c, top, z1), p(c, top + 0.03, zi)], [e, 0, 0]);
        });
    });
  m.scope("exhaust cover", () => {
    const r: Ring = [[-0.46, 3.95], [0.46, 3.95], [0.43, 4.12], [0.3, CROWN], [-0.3, CROWN], [-0.43, 4.12]];
    m.sweep("cover", "x", r, -4.62, r, 3.72);
    for (const x of [-3.2, -1.1, 1.0, 2.6]) block(m, "seam", x - 0.008, x + 0.008, 4.115, CROWN + 0.003, -0.28, 0.28);
    for (const x of [0.25, 0.85]) {
      block(m, "soot", x - 0.2, x + 0.2, CROWN - 0.01, CROWN + 0.006, -0.16, 0.16);
      m.emit("smoke", [x, CROWN + 0.01, 0], 0.13);
    }
  });
  m.scope("fans", () => {
    if (k === "blue") {
      const r = (w: number, a: number, b: number): Ring => [[a, w], [b, w], [b, -w], [a, -w]];
      m.loft("cover", r(0.52, 3.95, 6.38), 4.0, r(0.42, 4.25, 6.2), 4.125);
      for (const x of [4.62, 5.3]) m.cap("louvre", ngon(12, 0.27, 0, x, 0), 4.129);
    } else {
      for (const x of [4.35, 5.15, 5.9]) {
        m.prism("cover", ngon(12, 0.32, 0, x, 0), 4.0, 4.085);
        m.loft("cap", ngon(12, 0.24, 0, x, 0), 4.084, ngon(12, 0.1, 0, x, 0), 4.125);
      }
    }
  });
  m.scope("lifting lugs", () => { for (const x of [-5.9, -5.0, 3.85]) for (const s of [1, -1]) block(m, "gear", x - 0.04, x + 0.04, 3.97, 4.05, s * 0.6 - 0.012, s * 0.6 + 0.012); });
}

/** The headlight box let into the dome, the horns on the arch, the aerial. */
function roofFront(m: MeshBuilder, e: number, k: Scheme, box: string): void {
  m.scope("roof headlight", () => {
    const r = (w: number, a: number, b: number): Ring => [[-w, a], [w, a], [w, b], [-w, b]];
    m.sweep(box, "x", r(0.33, 3.34, 3.7), e * 7.28, r(0.25, 3.31, 3.69), e * 7.93);
    m.sweep("lampRing", "x", r(0.225, 3.335, 3.665), e * 7.925, r(0.215, 3.345, 3.655), e * 7.945);
    const q = (d: number): Ring => ngon(14, d, 0, 0, 3.5);
    m.sweep("rim", "x", q(0.155), e * 7.94, q(0.15), e * 7.97);
    m.sweep("lampHead", "x", q(0.13), e * 7.965, q(0.1), e * 7.982);
    block(m, "rubber", ...along(e, 7.86, 7.925), 3.235, 3.3, -0.05, 0.05);
  });
  m.scope("horns", () => {
    for (const z of [-0.16, 0.16]) {
      const q = (d: number): Ring => ngon(8, d, 0, z, 4.0);
      m.sweep("gear", "x", q(0.05), e * 6.5, q(0.05), e * 6.78);
      m.sweep("gear", "x", q(0.045), e * 6.78, q(0.09), e * 6.98);
      m.sweep("louvre", "x", q(0.075), e * 6.975, q(0.075), e * 6.984);
      block(m, "gear", ...along(e, 6.6, 6.68), 3.88, 3.97, z - 0.03, z + 0.03);
    }
    block(m, "gear", ...along(e, 6.45, 6.56), 3.9, 4.06, -0.24, 0.24);
  });
  m.scope("aerial", () => {
    if (k === "blue") block(m, "lampRing", ...along(e, 7.38, 7.66), 3.6, 3.8, -0.11, 0.11);
    else m.loft("aerial", ngon(6, 0.045, 0, e * 7.58, 0), 3.68, ngon(6, 0.022, 0, e * 7.55, 0), 4.05);
  });
}

// --- everything ------------------------------------------------------------------------------------

/** The body in a scheme with its number. */
export function bb67400Body(m: MeshBuilder, k: Scheme, number: string): void {
  const blue = k === "blue";
  m.scope("body", () => {
    for (const e of [1, -1])
      m.scope(e > 0 ? "front cab" : "rear cab", () => {
        m.scope("skin", () => cabSkin(m, e, blue ? { face: "body", frame: "navy", edge: "body", dome: "dome" } : { face: "green", frame: "cab", edge: "cab", dome: "dome" }));
        screens(m, e);
        faceFittings(m, e, k, number);
      });
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("wall", () => {
          const q = (x: number, y: number): Vec3 => [x, y, s * sideZ(0, y)];
          for (const [x, a, b] of [[7.12, FACE_FOOT, HEAD], [ARCH, HEAD, CANT]] as const) m.facets("body", [q(-x, a), q(x, a), q(x, b), q(-x, a), q(x, b), q(-x, b)], [0, 0, s]);
        });
        m.scope("skirt", () => skirt(m, s, blue
          ? [[0, 1.027, "skirt"], [1.027, 1.279, "white"], [1.279, 2, "skirt"]]
          : [[0, FACE_FOOT, "skirt"], [FACE_FOOT, 2, "skirtTop"]], blue ? "skirt" : "green"));
        if (!blue) {
          // the green runs down over the skirt's head to the line of the face's foot
          const [, r] = fieldX(1.42), g: Ring = [[r, FACE_FOOT], [SKIRT_X, FACE_FOOT], [SKIRT_X, foldY(SKIRT_X)], [7.1, FOLD], [r - 0.07, FOLD]];
          paint(m, "green", skirtAt(s), [0, 0, s], g, 0.002, [7.1, 7.55], []);
          paint(m, "green", skirtAt(s), [0, 0, s], [[-SKIRT_X, FACE_FOOT], [-7.12, FACE_FOOT], [-7.12, foldY(7.12)], [-SKIRT_X, foldY(SKIRT_X)]], 0.002, [-7.55], []);
        }
        m.scope("paint", () => sidePaint(m, s, k));
        m.scope("grilles", () => grille(m, s));
        sideFittings(m, s);
        m.scope("lettering", () => sideLettering(m, s, k, number));
      });
  });
  m.scope("roof", () => {
    machineRoof(m, k, "roofBody");
    for (const e of [1, -1]) m.scope(e > 0 ? "front cab roof" : "rear cab roof", () => roofFront(m, e, k, blue ? "lampRing" : "cab"));
  });
}
