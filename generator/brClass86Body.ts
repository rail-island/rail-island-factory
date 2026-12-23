// The body of the British Rail Class 86 (brClass86.ts), measured on photographs through solved cameras
// (assets/br-class-86/SOURCES.md, "Measured on photographs"). What makes it: a flat lower face with a
// level top edge, over it three screens leaning back under a projecting brow; the cab roof a dome that
// stands higher than the body and ends in an open arch over the roof well; the door between two long
// handrails behind the cab's two side windows; the grilles high in the wall - nine on the -Z side, two
// pairs and two windows on the +Z side. The body's roof is only a shoulder either side of the well
// (brClass86Roof.ts).
//
// Metres, +X forward (the end away from the pantograph), +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { clip, order, rounded } from "./brClass66Body.ts";

type Pt = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;

/** The body's foot, the waist (the lower face's top), the cab's gutter, the wall's top, the roof shoulder's edge, the dome's crown. */
export const FOOT = 1.29, WAIST = 2.44, GUTTER = 3.25, EAVES = 3.08, EDGE = 3.45, CROWN = 3.805;
/** Where the cab begins, |x|: the plane of the dome's open arch. */
export const CAB = 6.07;
/** The body's half width by height, and where a wall folds. */
export const HALF: Table = [[FOOT, 1.3], [1.42, 1.325], [2.45, 1.325], [EAVES, 1.3], [GUTTER, 1.235]];
const FOLDS = [1.42, 2.45, EAVES];
/** The dome's open arch, height and half width from the wall's top; the body's roof follows it up to EDGE. */
export const ARCH: Table = [[EAVES, 1.3], [GUTTER, 1.235], [3.36, 1.17], [EDGE, 1.08], [3.535, 0.96], [3.615, 0.83], [3.69, 0.66], [3.75, 0.46], [3.79, 0.24], [CROWN, 0]];
/** The roof well: its floor, half width there and at the edge. */
export const WELL = { y: 3.22, foot: 0.92, edge: 1.03, end: 6.42 } as const;
/** The lower face's plan, |z| and |x|, and where its corner to the side ends. */
export const FACE: Table = [[0, 8.46], [0.43, 8.455], [0.87, 8.43], [1.12, 8.395]];
const CORNER = 8.21;
/** The upper cab stands in from the side from here on. */
const STEP = [7.045, 7.075] as const;
/** The screens, |z| and y: the outer pair's edges and the middle one's half width. */
export const SCREEN = { y: [2.53, 3.155], outer: [0.39, 1.024], middle: 0.246 } as const;
/** The cab door's leaf, the handrails', the side window's edges, |x|. */
export const DOOR = { x: [6.3, 6.92], y: [1.31, 3.22], rails: [6.245, 7.0] } as const;
export const CAB_WINDOW = { rear: [7.125, 7.565], front: [7.69, 8.14], y: [2.505, 3.165] } as const;
/** The grilles and the windows in the walls, x from and to: the -Z side has nine grilles, the +Z side four. */
const GRILLES_LEFT: ReadonlyArray<readonly [number, number]> = [[4.83, 5.61], [3.94, 4.72], [1.58, 2.39], [0.37, 1.45], [-0.27, 0.25], [-1.48, -0.4], [-2.41, -1.61], [-4.72, -3.94], [-5.61, -4.83]];
const GRILLES_RIGHT: ReadonlyArray<readonly [number, number]> = [[4.83, 5.61], [3.94, 4.72], [-4.72, -3.94], [-5.61, -4.83]];
export const WINDOWS = [[1.59, 2.38], [-2.41, -1.64]] as const;
const ROOM = [2.505, 3.02] as const;

export interface Class86Paint {
  /** The side's bands from the foot up: [top, colour]. */
  bands: Array<[number, string]>;
  face: string;
  /** Round the screens and the cab's side windows. */
  surround: string;
  /** The rim of the screens and side windows. */
  rim: string;
  roof: string;
  /** The gutter's lip over the cab and the line along the body's shoulder. */
  lip: string;
  line: string;
  seam: string;
  /** The grilles' rims and slats. */
  frame: string; slat: string;
  rail: string; grab: string;
  /** The headlight box and the overhead line warnings of the later years. */
  late: boolean;
}

export const halfAt = (y: number): number => lerpTable(HALF, y);
const taper = (x: number): number => 0.03 * Math.max(0, (Math.abs(x) - CAB) / (CORNER - CAB));
/** The wall on side s, from the foot to the wall's top; over the waist it holds as far as the cab's step. */
export const onWall = (s: number): Place => (x, y, d) => [x, y, s * (halfAt(y) - taper(x) + d)];
/** The upper cab's half width at |x| and y. */
const cabHalf = (x: number, y: number): number => 1.275 - (0.055 * (y - 2.47)) / 0.78 - 0.045 * Math.max(0, (x - STEP[1]) / 1.06);
const onCab = (s: number, e: number): Place => (x, y, d) => [e * x, y, s * (cabHalf(x, y) + d)];
/** The upper face on the centre line; it falls back 0.24 a metre of height and 0.068 a metre of width. */
const upperX = (y: number): number => 8.41 - 0.24 * (y - 2.5);
export const onFace = (e: number): Place => (z, y, d) => [e * (lerpTable(FACE, Math.abs(z)) + d), y, z];
export const onScreen = (e: number): Place => (z, y, d) => [e * (upperX(y) - 0.068 * Math.abs(z) + d), y, z];
const bandAt = (p: Class86Paint, y: number): string => (p.bands.find(([top]) => y < top) ?? p.bands[p.bands.length - 1]!)[1];

/** Upright strips and blocks on the wall, cut where it folds. */
export const cuts = (a: number, b: number, c: number, d: number): Ring[] => {
  const ys = [b, ...FOLDS.filter((y) => y > b + 1e-6 && y < d - 1e-6), d];
  return ys.slice(1).map((y, i) => rect(a, ys[i]!, c, y));
};
/** A polygon in (x, y) on the wall, cut where it folds. */
export const folded = (q: Ring): Ring[] => {
  const ys = [0, ...FOLDS, 9], t = q.map(([u, v]): Pt => [v, u]);
  return ys.slice(1).map((y, i) => clip(t, ys[i]!, y).map(([v, u]): Pt => [u, v])).filter((r) => r.length > 2 && Math.max(...r.map((v) => v[1])) - Math.min(...r.map((v) => v[1])) > 1e-5);
};

// --- the cab's shell -----------------------------------------------------------------

const ANGLES = [0, 22.5, 45, 67.5, 90].map((a) => (a * Math.PI) / 180);
/** The cab's plan at a height, |x| and |z| from the body round to the middle: the lower part, or the upper. */
function plan(y: number, upper: boolean): Pt[] {
  if (!upper) {
    const w = (x: number): number => halfAt(Math.min(y, 2.45)) - taper(x), foot = 0.025 * Math.max(0, (1.42 - y) / 0.13), [z0, x1] = FACE[3]!;
    return [
      ...[CAB, STEP[0], STEP[1]].map((x): Pt => [x, w(x)]),
      ...ANGLES.map((a): Pt => [CORNER + (x1 - foot - CORNER) * Math.sin(a), z0 + (w(CORNER) - z0) * Math.cos(a)]),
      ...[...FACE].reverse().slice(1).map(([z, x]): Pt => [x - foot, z]),
    ];
  }
  const f = upperX(y), z0 = 1.075, x1 = f - 0.068 * z0, x0 = f - 0.25;
  return [
    ...[CAB, STEP[0]].map((x): Pt => [x, halfAt(y) - taper(x)]),
    [STEP[1], cabHalf(STEP[1], y)],
    ...ANGLES.map((a): Pt => [x0 + (x1 - x0) * Math.sin(a), z0 + (cabHalf(x0, y) - z0) * Math.cos(a)]),
    ...[0.87, 0.43, 0].map((z): Pt => [f - 0.068 * z, z]),
  ];
}

function cabShell(m: MeshBuilder, p: Class86Paint, e: number): void {
  const low = [...new Set([FOOT, 1.42, ...p.bands.map(([y]) => y).filter((y) => y > 1.42 && y < WAIST), WAIST])].sort((a, b) => a - b);
  const rows: Array<[number, boolean]> = [...low.map((y): [number, boolean] => [y, false]), [2.468, true], [EAVES, true], [GUTTER + 0.01, true]];
  const rings = rows.map(([y, k]) => plan(y, k));
  for (const s of [-1, 1])
    for (let r = 1; r < rows.length; r++) {
      const [y0, y1] = [rows[r - 1]![0], rows[r]![0]], upper = rows[r - 1]![1], ledge = rows[r]![1] && !upper;
      for (let i = 1; i < rings[0]!.length; i++) {
        // 1 the door, 2 the step, 3 the side windows, 4 on the corner and the face
        const mat = i > 3 ? (upper ? p.surround : p.face) : upper && i > 1 ? p.surround : ledge && i > 1 ? p.surround : bandAt(p, (y0 + y1) / 2);
        const [a, b, c, d] = [rings[r - 1]![i - 1]!, rings[r - 1]![i]!, rings[r]![i]!, rings[r]![i - 1]!];
        const q = ([[a, y0], [b, y0], [c, y1], [d, y1]] as Array<[Pt, number]>).map(([g, y]): Vec3 => [e * g[0], y, s * g[1]]);
        m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e * (a[1] - b[1]), 0.02, s * (b[0] - a[0])]);
      }
    }
}

/** The brow's plan at |z|, the dome's half width at |x|. */
const browX = (z: number): number => 8.4 - 0.05 * z - 0.24 * (z / 1.2) ** 7;
const domeHalf = (x: number): number => 1.235 - 0.04 * Math.max(0, (x - 7) / 1.2);
/** The dome by its fractions a (across) and b (forward). */
function domeAt(a: number, b: number): number {
  const w = a * 1.235, i = Math.max(1, ARCH.findIndex(([, h]) => h <= w + 1e-9)), [y0, w0] = ARCH[i - 1]!, [y1, w1] = ARCH[i]!;
  const arch = a >= 1 ? GUTTER : y0 + ((y1 - y0) * (w0 - w)) / (w0 - w1);
  return GUTTER + (arch - GUTTER) * Math.max(0, 1 - b ** 2.2) ** 0.4;
}
/** The dome's height at |x| and |z|. */
export const domeY = (x: number, z: number): number => domeAt(Math.min(1, z / domeHalf(x)), Math.min(1, Math.max(0, (x - CAB) / (browX(z) - CAB))));

function dome(m: MeshBuilder, p: Class86Paint, e: number): void {
  const A = ARCH.slice(1).map(([, w]) => w / 1.235).reverse(), B = [0, 0.36, 0.62, 0.8, 0.91, 0.975, 1];
  const at = (a: number, b: number, s: number): Vec3 => {
    const z0 = a * domeHalf(CAB + 2.1 * b), x = CAB + b * (browX(z0) - CAB);
    return [e * x, domeAt(a, b), s * a * domeHalf(x)];
  };
  for (const s of [-1, 1]) {
    for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) {
      const q = [at(A[i - 1]!, B[j - 1]!, s), at(A[i]!, B[j - 1]!, s), at(A[i]!, B[j]!, s), at(A[i - 1]!, B[j]!, s)];
      m.facets(p.roof, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e * 0.2, 1, s * 0.2]);
    }
    // the gutter's lip under it, and its underside back to the cab
    const rim = [...B.map((b) => at(1, b, s)), ...[...A].reverse().slice(1).map((a) => at(a, 1, s))];
    for (let i = 1; i < rim.length; i++) {
      const [a, b] = [rim[i - 1]!, rim[i]!], lo = (v: Vec3): Vec3 => [v[0], GUTTER - 0.03, v[2]];
      m.facets(p.lip, [a, b, lo(b), a, lo(b), lo(a)], [e * Math.abs(b[2] - a[2]), 0, s * Math.abs(b[0] - a[0])]);
      m.facets(p.surround, [lo(a), lo(b), [e * 7.6, GUTTER - 0.03, 0]], [0, -1, 0]);
    }
  }
  // the louvre in the slope over the middle screen
  m.scope("dome louvre", () => {
    const P = (x: number, z: number, d: number): Vec3 => [e * (x + d * 0.5), domeY(x, Math.abs(z)) + d, z], N: Vec3 = [e * 0.4, 1, 0];
    const quad = (mat: string, x0: number, x1: number, d: number): void => { for (const k of [-1, 1]) { const w = k * 0.23; m.facets(mat, [P(x0, 0, d), P(x1, 0, d), P(x1, w, d), P(x0, 0, d), P(x1, w, d), P(x0, w, d)], N); } };
    const xs = [7.93, 8.0, 8.07, 8.14, 8.21];
    for (let i = 1; i < xs.length; i++) { quad("deep", xs[i - 1]!, xs[i]!, 0.006); quad(p.slat, xs[i - 1]! + 0.02, xs[i - 1]! + 0.042, 0.012); }
  });
}

/** The dark hollow behind the dome's arch, open to the roof well. */
function hollow(m: MeshBuilder, p: Class86Paint, e: number): void {
  const inner = ARCH.slice(3).map(([y, z]): Pt => [Math.min(z, WELL.edge), y - 0.03]);
  inner[0] = [WELL.edge, EDGE];
  const outer = ARCH.slice(3).map(([y, z]): Pt => [z, y]);
  for (const s of [-1, 1]) {
    for (let i = 1; i < inner.length; i++) {
      const [a, b, c, d] = [inner[i - 1]!, inner[i]!, outer[i]!, outer[i - 1]!], P = (q: Pt, x: number): Vec3 => [e * x, q[1], s * q[0]];
      m.facets(p.seam, [P(a, CAB), P(b, CAB), P(c, CAB), P(a, CAB), P(c, CAB), P(d, CAB)], [-e, 0, 0]);
      m.facets("hollow", [P(a, CAB), P(b, CAB), P(b, WELL.end), P(a, CAB), P(b, WELL.end), P(a, WELL.end)], [0, -1, -s * 0.5]);
      m.facets("deep", [P(a, WELL.end), P(b, WELL.end), [e * WELL.end, WELL.y, 0]], [-e, 0, 0]);
    }
    m.facets("deep", [[e * WELL.end, EDGE, s * WELL.edge], [e * WELL.end, WELL.y, s * WELL.foot], [e * WELL.end, WELL.y, 0]], [-e, 0, 0]);
  }
}

// --- the ends ------------------------------------------------------------------------

function face(m: MeshBuilder, p: Class86Paint, e: number): void {
  const at = onFace(e), glass = onScreen(e), N: Vec3 = [e, 0, 0];
  const box = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = order(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  const lamp = (mat: string, z: number, y: number, r: number, x: number, out: number): void => {
    const ring = (k: number, n: number): Ring => ngon(n, k, 0, z, y);
    m.sweep(p.face, "x", ring(r + 0.045, 10), e * (x - 0.03), ring(r + 0.035, 10), e * (x + out));
    m.sweep(mat, "x", ring(r, 8), e * (x + out - 0.01), ring(r * 0.75, 8), e * (x + out + 0.025));
  };
  const [y0, y1] = SCREEN.y;
  for (const k of [-1, 0, 1]) m.scope(k === 0 ? "middle windscreen" : k === -e ? "right windscreen" : "left windscreen", () => {
    const [a, b] = k ? SCREEN.outer : [0, SCREEN.middle], halves = k ? [k] : [-1, 1];
    for (const h of halves) {
      // a middle pane is two halves, each on its own side of the shallow vee
      const q = (d: number, r: number): Ring => {
        const [c, f] = [k ? a - d : -0.4, b + d], ring = rounded([[c, y0 - d], [f, y0 - d], [f, y1 + d], [c, y1 + d]], r, 2);
        return (k ? ring : clip(ring, 0, 9)).map(([z, y]): Pt => [h * z, y]);
      };
      surfaceDecal(m, p.rim, glass, N, [q(0.045, 0.1)], 0.003);
      surfaceDecal(m, "rubber", glass, N, [q(0.018, 0.08)], 0.006);
      surfaceDecal(m, "glass", glass, N, [q(-0.008, 0.065)], 0.009);
    }
    if (!k) return;
    // the wiper hangs from the brow and parks toward the middle
    const P = (z: number, y: number, d: number): Vec3 => glass(k * z, y, d);
    m.rod("rubber", P(0.73, 3.2, -0.01), P(0.73, 3.19, 0.06), 0.022, 5);
    m.rod("steel", P(0.73, 3.19, 0.05), P(0.46, 2.93, 0.04), 0.014, 4);
    m.rod("rubber", P(0.42, 3.06, 0.028), P(0.47, 2.72, 0.028), 0.014, 4);
  });
  m.scope("handrail", () => {
    const y = 2.39, r = (z: number): Vec3 => at(z, y, 0.065), zs = [-1.13, -0.65, 0, 0.65, 1.13];
    for (let i = 1; i < zs.length; i++) m.rod(p.rail, r(zs[i - 1]!), r(zs[i]!), 0.017, 5);
    for (const z of [-1.0, -0.33, 0.33, 1.0]) m.rod(p.rail, at(z, y, 0), r(z), 0.011, 4);
  });
  m.scope("marker panel", () => {
    // the plate over the old headcode box, two marker lights in it
    const q = (z0: number, y_: number, z1: number, y2: number): void => { m.sweep("faceShade", "x", rect(z0, y_, z1, y2), e * 8.44, rect(z0, y_, z1, y2), e * 8.468); };
    for (const s of [-1, 1]) { const [a, b] = order(s, 0.555, 0.567); q(a, 1.91, b, 2.32); }
    q(-0.555, 1.91, 0.555, 1.922); q(-0.555, 2.308, 0.555, 2.32);
    for (const s of [-1, 1]) lamp("lampClear", s * 0.426, 2.124, 0.07, 8.455, 0.05);
  });
  for (const s of [-1, 1]) {
    m.scope("tail lamp", () => lamp("lampTail", s * 0.87, 1.5, 0.07, 8.43, 0.055));
    m.scope("lamp iron", () => surfaceDecal(m, "fitting", at, N, [rect(s * 0.87 - 0.022, FOOT + 0.01, s * 0.87 + 0.022, 1.375)], 0.012));
    m.scope("grab rail", () => {
      const P = (y: number, d: number): Vec3 => at(s * 1.11, y, d);
      m.rod(p.grab, P(1.45, 0.05), P(1.69, 0.05), 0.014, 3);
      m.rod(p.grab, P(1.45, 0.05), P(1.42, 0), 0.014, 3);
      m.rod(p.grab, P(1.69, 0.05), P(1.72, 0), 0.014, 3);
    });
    m.scope("jumper", () => {
      // the multiple working cable from its plate by the screens down to its dummy socket
      surfaceDecal(m, "jumper", at, N, [rounded(rect(s * 0.805 - 0.06, 2.04, s * 0.805 + 0.06, 2.255) as Pt[], 0.055, 3)], 0.012);
      const down: Array<[number, number]> = p.late ? [[0.805, 2.06], [0.79, 1.86], [0.7, 1.8], [0.6, 1.78], [0.52, 1.68], [0.5, 1.52]] : [[0.805, 2.06], [0.79, 1.93], [0.68, 1.84], [0.61, 1.78], [0.6, 1.55], [0.53, 1.5], [0.47, 1.58]];
      const P = ([z, y]: [number, number]): Vec3 => at(s * z, y, 0.025);
      for (let i = 1; i < down.length; i++) m.rod("rubber", P(down[i - 1]!), P(down[i]!), 0.014, 3);
      box(p.face, rect(s * 0.61 - 0.03, 1.76, s * 0.61 + 0.03, 1.8), 8.44, 8.49);
      if (p.late) {
        box(p.face, rect(s * 0.48 - 0.055, 1.37, s * 0.48 + 0.055, 1.535), 8.44, 8.52);
        const flat: Place = (z, y, d) => [e * (8.52 + d), y, z];
        surfaceDecal(m, "white", flat, N, [rect(s * 0.48 - 0.05, 1.375, s * 0.48 + 0.05, 1.53)], 0.004);
        for (const y of [1.375, 1.427, 1.479]) surfaceDecal(m, "stripe", flat, N, [[[s * 0.48 - 0.05, y], [s * 0.48 + 0.05, y + 0.035], [s * 0.48 + 0.05, y + 0.052], [s * 0.48 - 0.05, y + 0.022]]], 0.008);
      } else {
        box("jumper", rect(s * 0.47 - 0.075, 1.6, s * 0.47 + 0.075, 1.775), 8.44, 8.52);
        box("jumper", rect(s * 0.47 - 0.045, 1.55, s * 0.47 + 0.045, 1.6), 8.45, 8.5);
      }
    });
    if (p.late) m.scope("warning sign", () => {
      const z = s * 1.035, y = 2.18;
      surfaceDecal(m, "white", at, N, [rect(z - 0.055, y - 0.105, z + 0.055, y + 0.105)], 0.008);
      surfaceDecal(m, "warning", at, N, [[[z - 0.045, y - 0.02], [z + 0.045, y - 0.02], [z, y + 0.09]], rect(z - 0.045, y - 0.095, z + 0.045, y - 0.04)], 0.013);
      surfaceDecal(m, "rubber", at, N, [[[z - 0.012, y - 0.008], [z + 0.012, y + 0.02], [z + 0.008, y + 0.06], [z - 0.008, y + 0.03]]], 0.017);
    });
  }
  if (p.late) m.scope("headlight", () => {
    box(p.face, rect(-0.12, 1.42, 0.12, 1.7), 8.44, 8.48);
    box(p.face, rect(-0.1, 1.44, 0.1, 1.68), 8.48, 8.56);
    surfaceDecal(m, "deep", (z, y, d) => [e * (8.56 + d), y, z], N, [ngon(8, 0.112, 0, 0, 1.566)], 0.004);
    m.sweep("lampHead", "x", ngon(10, 0.085, 0, 0, 1.566), e * 8.55, ngon(10, 0.068, 0, 0, 1.566), e * 8.575);
  });
}

// --- the sides -----------------------------------------------------------------------

function cabSide(m: MeshBuilder, p: Class86Paint, s: number, e: number): void {
  const n: Vec3 = [0, 0, s], cab = onCab(s, e), wall = onWall(s), door: Place = (x, y, d) => wall(e * x, y, d);
  m.scope("cab window", () => {
    const [y0, y1] = CAB_WINDOW.y;
    const pane = (a0: number, b0: number, lean: number): void => {
      const q = (d: number, r: number): Ring => rounded([[a0 - d, y0 - d], [b0 + d, y0 - d], [b0 - lean + d, y1 + d], [a0 - d, y1 + d]], r, 2);
      surfaceDecal(m, p.rim, cab, n, [q(0.034, 0.07)], 0.003);
      surfaceDecal(m, "rubber", cab, n, [q(0.012, 0.06)], 0.006);
      surfaceDecal(m, "sideGlass", cab, n, [q(-0.008, 0.05)], 0.009);
    };
    pane(...CAB_WINDOW.rear, 0);
    pane(...CAB_WINDOW.front, 0.185);
  });
  m.scope("cab door", () => {
    const [x0, x1] = DOOR.x, [y0, y1] = DOOR.y, g = 0.006;
    const lines = (list: Ring[], mat: string, d: number): void => surfaceDecal(m, mat, door, n, list, d);
    lines([...cuts(x0 - g, y0, x0 + g, y1), ...cuts(x1 - g, y0, x1 + g, y1), ...cuts(x0 + g, y1 - 0.012, x1 - g, y1), ...cuts(6.19 - g, y0, 6.19 + g, y1), ...cuts(7.05 - g, y0, 7.05 + g, WAIST)], p.seam, 0.005);
    const [a, b] = [6.38, 6.84], w = (d: number, r: number): Ring => rounded([[a - d, 2.475 - d], [b + d, 2.475 - d], [b + d, 3.06 + d], [a - d, 3.06 + d]], r, 3);
    lines([w(0.022, 0.05)], p.seam, 0.006);
    lines([w(-0.004, 0.035)], "sideGlass", 0.01);
    // the lock, the ribbed kick plate at the foot
    lines([rounded(rect(6.335, 2.22, 6.42, 2.37) as Pt[], 0.03, 2)], "deep", 0.006);
    m.rod("chrome", door(6.36, 2.31, 0.02), door(6.45, 2.325, 0.02), 0.012, 4);
    lines([...Array.from({ length: 8 }, (_, i) => rect(6.4 + i * 0.05, 1.44, 6.415 + i * 0.05, 1.7)), rect(6.31, 1.555, 6.91, 1.563)], p.seam, 0.008);
  });
  m.scope("door handrails", () => {
    for (const x of DOOR.rails) {
      surfaceDecal(m, "hollow", door, n, cuts(x - 0.032, 1.33, x + 0.032, 3.16), 0.003);
      const P = (y: number, d: number): Vec3 => door(x, y, d);
      m.rod(p.rail, P(1.42, 0.032), P(2.45, 0.032), 0.016, 4);
      m.rod(p.rail, P(2.45, 0.032), P(3.05, 0.032), 0.016, 4);
      m.rod(p.rail, P(1.42, 0.032), P(1.36, 0), 0.016, 4);
      m.rod(p.rail, P(3.05, 0.032), P(3.1, -0.01), 0.016, 4);
    }
  });
  m.scope("cab locker", () => {
    // the small hatch by the corner
    const [x0, x1] = [7.87, 8.12], [y0, y1] = [1.56, 1.81], g = 0.008;
    surfaceDecal(m, p.seam, door, n, [rect(x0, y0, x0 + g, y1), rect(x1 - g, y0, x1, y1), rect(x0, y0, x1, y0 + g), rect(x0, y1 - g, x1, y1), rect(x0 + 0.03, 1.65, x0 + 0.055, 1.74)], 0.005);
  });
  // the gutter runs back over the door
  m.scope("door gutter", () => surfaceDecal(m, p.lip, door, n, [rect(CAB, 3.222, STEP[0], 3.246)], 0.004));
  if (p.late) m.scope("warning sign", () => {
    const x = 6.13;
    surfaceDecal(m, "white", door, n, [rect(x - 0.04, 2.87, x + 0.04, 3.07)], 0.006);
    surfaceDecal(m, "warning", door, n, [[[x - 0.033, 2.95], [x + 0.033, 2.95], [x, 3.05]], rect(x - 0.033, 2.88, x + 0.033, 2.93)], 0.01);
  });
}

function walls(m: MeshBuilder, p: Class86Paint): void {
  const ys = [...new Set([FOOT, ...FOLDS, ...p.bands.map(([y]) => y).filter((y) => y > FOOT && y < EAVES)])].sort((a, b) => a - b);
  for (const s of [-1, 1] as const) {
    const at = onWall(s), n: Vec3 = [0, 0, s];
    m.scope("side walls", () => { for (let i = 1; i < ys.length; i++) surfaceDecal(m, bandAt(p, (ys[i - 1]! + ys[i]!) / 2), at, n, [rect(-CAB, ys[i - 1]!, CAB, ys[i]!)], 0); });
    m.scope("roof shoulder", () => {
      const prof: Pt[] = [...ARCH.slice(0, 4).map(([y, z]): Pt => [z, y]), [WELL.edge, EDGE]];
      for (let i = 1; i < prof.length; i++) {
        const [a, b] = [prof[i - 1]!, prof[i]!], P = (x: number, q: Pt): Vec3 => [x, q[1], s * q[0]];
        m.facets(p.roof, [P(-CAB, a), P(CAB, a), P(CAB, b), P(-CAB, a), P(CAB, b), P(-CAB, b)], [0, a[0] - b[0], s * (b[1] - a[1] + 0.001)]);
      }
      // the line along the cantrail and the joints of the roof's sections
      const slope: Place = (x, y, d) => { const l = Math.hypot(0.11, 0.065); return [x, y + (d * 0.065) / l, s * (lerpTable(ARCH, y) + (d * 0.11) / l)]; };
      surfaceDecal(m, p.line, slope, [0, 0.4, s], [rect(-CAB, 3.27, CAB, 3.295)], 0.004);
      for (const x of [3.35, 2.05, 0.6, -0.85, -2.1, -3.35, -4.6]) for (let i = 1; i < 4; i++) {
        const [[ya, za], [yb, zb]] = [ARCH[i - 1]!, ARCH[i]!], l = Math.hypot(yb - ya, za - zb), o = 0.007, P = (u: number, y: number, z: number): Vec3 => [u, y + (o * (za - zb)) / l, s * (z + (o * (yb - ya)) / l)];
        m.facets(p.seam, [P(x - 0.007, ya, za), P(x + 0.007, ya, za), P(x + 0.007, yb, zb), P(x - 0.007, ya, za), P(x + 0.007, yb, zb), P(x - 0.007, yb, zb)], [0, za - zb, s * (yb - ya)]);
      }
    });
    m.scope("panel joints", () => surfaceDecal(m, p.seam, at, n, [rect(-CAB, 2.455, CAB, 2.462), rect(-CAB, 3.068, CAB, 3.078)], 0.004));
    m.scope("grilles", () => {
      const [y0, y1] = ROOM;
      for (const [x0, x1] of s < 0 ? GRILLES_LEFT : GRILLES_RIGHT) {
        const q = (d: number, r: number): Ring => rounded([[x0 - d, y0 - d], [x1 + d, y0 - d], [x1 + d, y1 + d], [x0 - d, y1 + d]], r, 2);
        surfaceDecal(m, p.frame, at, n, [q(0.012, 0.05)], 0.008);
        surfaceDecal(m, "deep", at, n, [rect(x0 + 0.012, y0 + 0.012, x1 - 0.012, y1 - 0.012)], 0.012);
        const k = Math.round((x1 - x0) / 0.095), w = (x1 - x0 - 0.05) / k;
        surfaceDecal(m, p.slat, at, n, Array.from({ length: k }, (_, i) => rect(x0 + 0.045 + i * w, y0 + 0.02, x0 + 0.045 + i * w + 0.026, y1 - 0.02)), 0.016);
      }
    });
    if (s > 0) m.scope("machine room windows", () => {
      const [y0, y1] = ROOM;
      for (const [x0, x1] of WINDOWS) {
        const q = (d: number, r: number): Ring => rounded([[x0 - d, y0 - d], [x1 + d, y0 - d], [x1 + d, y1 + d], [x0 - d, y1 + d]], r, 2);
        surfaceDecal(m, "steel", at, n, [q(0.012, 0.05)], 0.008);
        surfaceDecal(m, "sideGlass", at, n, [q(-0.012, 0.035)], 0.012);
      }
    });
    m.scope("sill fittings", () => {
      // the lifting brackets' pads by each bogie, the holes over the springs
      for (const e of [-1, 1]) {
        surfaceDecal(m, "deep", at, n, [ngon(8, 0.03, 0, e * 4.86, 1.45)], 0.005);
        for (const x of [5.72, 5.86]) surfaceDecal(m, p.seam, at, n, cuts(...order(e, x, x + 0.022).flatMap((v, i) => [v, i ? 1.47 : 1.3]) as [number, number, number, number]), 0.005);
      }
    });
    for (const e of [-1, 1]) cabSide(m, p, s, e);
  }
  m.scope("floor", () => {
    const at = (x: number, z: number): Vec3 => [x, FOOT, z];
    m.facets("deep", [at(-CAB, -1.3), at(CAB, -1.3), at(CAB, 1.3), at(-CAB, -1.3), at(CAB, 1.3), at(-CAB, 1.3)], [0, -1, 0]);
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const q = plan(FOOT, false);
      for (let i = 1; i < q.length; i++) m.facets("deep", [at(e * CAB, 0), at(e * q[i - 1]![0], s * q[i - 1]![1]), at(e * q[i]![0], s * q[i]![1])], [0, -1, 0]);
    }
  });
}

export function class86Body(m: MeshBuilder, p: Class86Paint, lettering: (m: MeshBuilder, s: -1 | 1) => void): void {
  walls(m, p);
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => {
    m.scope("cab", () => cabShell(m, p, e));
    m.scope("cab roof", () => dome(m, p, e));
    m.scope("dome arch", () => hollow(m, p, e));
    m.scope("face", () => face(m, p, e));
  });
  for (const s of [-1, 1] as const) m.scope("lettering", () => lettering(m, s));
}
