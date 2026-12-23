// The body of the British Rail Class 47 (brClass47.ts), measured on photographs through solved cameras
// (assets/br-class-47/SOURCES.md, "Measured on photographs"). What makes it: a flat lower face standing
// ahead of a waist ledge, over it two big screens in a shallow vee leaning back under a gutter, the dome
// of the cab roof with the louvred air intake riding on its brow; a cab narrower than the body, one
// porthole behind each cab, a door and three small vents in the middle, and the grilles up in the roof's
// shoulder - one alone at the +X end, three together, then the two shutters of the radiator at the -X end.
//
// Metres, +X forward (the end away from the radiator), +Y up, +Z right, rail top at y = 0.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { lerpTable, rect, surfaceDecal, type Place } from "./czElectricKit.ts";
import { letters } from "./letters.ts";
import { clip, order, rounded, surfaceText } from "./brClass66Body.ts";

type Pt = [number, number];
type Table = ReadonlyArray<readonly [number, number]>;

/** The body's foot, the waist (the top of the lower face), the cab's gutter, the body's eaves and the crown. */
export const FOOT = 1.35, WAIST = 2.45, GUTTER = 3.24, EAVES = 3.1, CROWN = 3.88;
/** Where the cab's shell joins the body, |x|. */
export const CAB = 7.06;
/** The body's half width by height. */
export const HALF: Table = [[FOOT, 1.29], [1.75, 1.325], [2.45, 1.335], [2.9, 1.318], [EAVES, 1.285]];
/** The body's roof: height and half width from the eaves up. */
export const ROOF: Table = [[EAVES, 1.285], [3.2, 1.262], [3.4, 1.175], [3.62, 0.957], [3.74, 0.74], [3.82, 0.5], [3.865, 0.25], [CROWN, 0]];
/** The lower face's plan: |z| and |x|, and where its corner to the side ends. */
export const FACE: Table = [[0, 9.3], [0.35, 9.296], [0.76, 9.274], [1.08, 9.245]];
const CORNER = 8.97;
/** The cab's upper part stands in from the body's side by this much, by |x|. */
const INSET: Table = [[CAB, 0.03], [7.3, 0.05], [7.79, 0.09], [8.0, 0.1], [9, 0.1]];
/** The upper cab: its foot and head, half width at both before the inset. */
const UP = { y: [2.54, GUTTER], half: [1.333, 1.268] } as const;
/** A windscreen, |z| and y. */
export const SCREEN = { z: [0.07, 1.045], y: [2.575, 3.185] } as const;
/** The upper face on the centre line, |x| at height y; it falls back 0.095 a metre to the sides. */
const upperX = (y: number): number => 9.177 - 0.31 * (y - 2.57);
const VEE = 0.095;
/** The cab door's edges, foot and head, the side window's, the porthole's; |x|. */
export const DOOR = { x: [7.3, 7.79], y: [1.56, 3.18] } as const;
export const PORTHOLE = { x: [5.28, 5.98], y: [2.62, 2.9] } as const;
/** The roof's grilles (x from, to) and the radiator's shutters. */
export const GRILLES = [[4.6, 6.74], [1.65, 3.71], [-0.62, 1.42], [-2.95, -0.88]] as const;
export const SHUTTERS = [[-5.07, -3.36], [-6.89, -5.17]] as const;
/** The body-side door and the three vents beside it. */
export const SIDE_DOOR = { x: [0.11, 0.72], y: [1.55, 2.95] } as const;
const VENTS = { x: [-0.73, -0.46], y: [2.87, 2.35, 1.68] } as const;
/** The air intake on the cab's brow: its mouth's |x|, half width at the top and foot. */
export const INTAKE = { x: 8.6, top: 0.55, foot: 0.59 } as const;

export interface Class47Paint {
  /** The side's bands from the foot up: [top, colour]. */
  bands: Array<[number, string]>;
  /** The face: colour of its panel, whether it runs round the corner to the side and down to the foot. */
  face: string;
  wrap: boolean;
  /** The colour round the screens, and over the cab's sides above the waist (null: the bands). */
  surround: string;
  cabTop: string | null;
  roof: string;
  /** The shade of the body's seams on the side. */
  seam: string;
  /** Slats of the grilles and the shutters. */
  slat: string;
  /** Four characters in the box, or the plated panel with two marker lights. */
  headcode: string | null;
  rail: string; grab: string; iron: string;
  /** The overhead line warnings on the face, and the orange cantrail line. */
  signs: boolean;
  line: boolean;
}

const hypot = (a: number, b: number): number => Math.hypot(a, b) || 1;
export const halfAt = (y: number): number => lerpTable(HALF, y);
/** The body narrows toward the face from the cab door on. */
export const taper = (x: number): number => 0.1 * Math.min(1, Math.max(0, (Math.abs(x) - 7.79) / (CORNER - 7.79)));
export const onWall = (s: number): Place => (x, y, d) => [x, y, s * (halfAt(y) - taper(x) + d)];
const bandAt = (p: Class47Paint, y: number): string => (p.bands.find(([top]) => y < top) ?? p.bands[p.bands.length - 1]!)[1];

/** The cab's half width at |x| and y over the waist. */
const cabHalf = (x: number, y: number): number => {
  const k = (y - UP.y[0]) / (UP.y[1] - UP.y[0]);
  return UP.half[0] + (UP.half[1] - UP.half[0]) * k - lerpTable(INSET, x);
};
/** The cab's side over the waist, on side s: |x| mirrored to end e. */
const onCab = (s: number, e: number): Place => (x, y, d) => [e * x, y, s * (cabHalf(x, y) + d)];
/** The cab door's leaf: the body's wall below the waist, the cab's above it. */
const onDoor = (s: number, e: number): Place => (x, y, d) => {
  const k = Math.min(1, Math.max(0, (y - WAIST) / (UP.y[0] - WAIST)));
  return [e * x, y, s * ((halfAt(Math.min(y, WAIST)) - taper(x)) * (1 - k) + cabHalf(x, Math.max(y, UP.y[0])) * k + d)];
};
const faceX = (z: number): number => lerpTable(FACE, Math.abs(z));
/** The lower face at end e, and the plane of a windscreen. */
export const onFace = (e: number): Place => (z, y, d) => [e * (faceX(z) + d), y, z];
export const onScreen = (e: number): Place => (z, y, d) => [e * (upperX(y) - VEE * Math.abs(z) + d), y, z];

// --- the cab's shell -----------------------------------------------------------------

const STATIONS = [CAB, 7.3, 7.79, 8.0, 8.6] as const;
const ANGLES = [0, 20, 40, 65, 90].map((a) => (a * Math.PI) / 180);
/** The cab's plan at a height of the lower part (k 0) or the upper (k 1): |x|, |z| from the body round to the middle. */
function plan(y: number, k: number): Pt[] {
  const lower = (): Pt[] => {
    const w = halfAt(Math.min(y, WAIST));
    return [
      ...STATIONS.map((x): Pt => [x, w - taper(x)]),
      ...ANGLES.map((a): Pt => [CORNER + (FACE[3]![1] - CORNER) * Math.sin(a), 1.08 + (w - taper(9) - 1.08) * Math.cos(a)]),
      ...[...FACE].reverse().slice(1).map(([z, x]): Pt => [x, z]),
    ];
  };
  const upper = (): Pt[] => {
    const v = Math.max(y, UP.y[0]), z0 = 1.08, x1 = upperX(v) - VEE * z0, w = cabHalf(9, v), x0 = x1 - 0.13;
    return [
      ...STATIONS.map((x): Pt => [x, cabHalf(x, v)]),
      ...ANGLES.map((a): Pt => [x0 + (x1 - x0) * Math.sin(a), z0 + (w - z0) * Math.cos(a)]),
      ...[0.76, 0.35, 0].map((z): Pt => [upperX(v) - VEE * z, z]),
    ];
  };
  if (k <= 0) return lower();
  if (k >= 1) return upper();
  const [a, b] = [lower(), upper()];
  return a.map(([x, z], i): Pt => [x + (b[i]![0] - x) * k, z + (b[i]![1] - z) * k]);
}

function cabShell(m: MeshBuilder, p: Class47Paint, e: number): void {
  // the ledge: a rounded edge, then a slope back to the screens' foot
  const rows: Array<[number, number]> = [
    ...[...new Set([FOOT, 1.75, ...p.bands.map(([y]) => y).filter((y) => y > FOOT && y < 2.38), 2.38])].sort((a, b) => a - b).map((y): [number, number] => [y, 0]),
    [WAIST, 0.07], [2.5, 0.42], [UP.y[0], 1], [GUTTER + 0.012, 1],
  ];
  const rings = rows.map(([y, k]) => plan(y, k));
  const round = STATIONS.length, front = round + ANGLES.length - 1;
  for (const s of [-1, 1])
    for (let r = 1; r < rows.length; r++) {
      const [y0, y1] = [rows[r - 1]![0], rows[r]![0]], mid = (y0 + y1) / 2, upper = rows[r - 1]![1] >= 1;
      for (let i = 1; i < rings[0]!.length; i++) {
        const onFront = i > front, corner = i > round;
        let mat = bandAt(p, mid);
        if (upper) mat = corner ? p.surround : i > 1 && p.cabTop ? p.cabTop : mat;
        else if (y0 >= WAIST - 1e-9) mat = onFront || (p.wrap && i > round + 1) ? p.face : corner ? bandAt(p, WAIST - 0.02) : i > 1 && p.cabTop ? p.cabTop : bandAt(p, i === round ? WAIST - 0.02 : 2.6);
        else if (p.wrap ? i > round + 1 : onFront && mid > p.bands[0]![0]) mat = p.face;
        const [a, b, c, d] = [rings[r - 1]![i - 1]!, rings[r - 1]![i]!, rings[r]![i]!, rings[r]![i - 1]!];
        const q = [[a, y0], [b, y0], [c, y1], [d, y1]].map(([g, y]): Vec3 => [e * (g as Pt)[0], y as number, s * (g as Pt)[1]]);
        m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e * (a[1] - b[1]), 0.02, s * (b[0] - a[0])]);
      }
    }
}

/** The cab roof's height at |x| and |z|. */
const DOME = 0.64;
const gutterX = (z: number): number => upperX(GUTTER) + 0.045 - VEE * z;
const domeHalf = (x: number): number => cabHalf(x, GUTTER) + 0.022;
function domeY(x: number, z: number): number {
  return domeAt(Math.min(1, z / domeHalf(x)), Math.min(1, Math.max(0, (x - CAB) / (gutterX(z) - CAB))));
}
/** The dome by its fractions a (across) and b (forward): the body's roof section at the joint, rounder ahead of it. */
function domeAt(a: number, b: number): number {
  const w = a * domeHalf(CAB), i = Math.max(1, ROOF.findIndex(([, h]) => h <= w)), [y0, w0] = ROOF[i - 1]!, [y1, w1] = ROOF[i]!;
  const flat = Math.max(0, (y0 + ((y1 - y0) * (w0 - w)) / (w0 - w1) - GUTTER) / DOME), full = Math.sqrt(Math.max(0, 1 - a ** 2.15)), k = Math.min(1, b * 2.5);
  return GUTTER + DOME * (a >= 1 ? 0 : flat + (full - flat) * k) * Math.sqrt(Math.max(0, 1 - b ** 1.6));
}

function dome(m: MeshBuilder, p: Class47Paint, e: number): void {
  const A = [...ROOF.map(([, h]) => h / domeHalf(CAB)).filter((a) => a < 0.95).reverse(), 0.975, 1], B = [0, 0.18, 0.36, 0.52, 0.66, 0.77, 0.86, 0.93, 0.98, 1];
  const at = (a: number, b: number, s: number): Vec3 => {
    // the front corner is rounded in plan
    const z0 = a * domeHalf(CAB + b * 1.9), x = CAB + b * (gutterX(z0) - CAB) - 0.09 * Math.max(0, (a - 0.8) / 0.2) ** 2 * Math.max(0, (b - 0.7) / 0.3), z = a * domeHalf(x);
    return [e * x, domeAt(a, b), s * z];
  };
  for (const s of [-1, 1]) {
    for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) {
      const q = [at(A[i - 1]!, B[j - 1]!, s), at(A[i]!, B[j - 1]!, s), at(A[i]!, B[j]!, s), at(A[i - 1]!, B[j]!, s)];
      m.facets(p.roof, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e * 0.2, 1, s * 0.2]);
    }
    // the gutter's lip under it, and its underside
    const rim = [...B.map((b) => at(1, b, s)), ...[...A].reverse().slice(1).map((a) => at(a, 1, s))];
    for (let i = 1; i < rim.length; i++) {
      const [a, b] = [rim[i - 1]!, rim[i]!], lo = (v: Vec3): Vec3 => [v[0], GUTTER - 0.028, v[2]];
      m.facets(p.line ? "cantrail" : p.seam, [a, b, lo(b), a, lo(b), lo(a)], [e * Math.abs(b[2] - a[2]), 0, s * Math.abs(b[0] - a[0])]);
      m.facets(p.surround, [lo(a), lo(b), [e * 8, GUTTER - 0.028, 0]], [0, -1, 0]);
    }
    m.facets(p.surround, [[e * CAB, GUTTER - 0.028, 0], [e * 8, GUTTER - 0.028, 0], [e * CAB, GUTTER - 0.028, s * domeHalf(CAB)]], [0, -1, 0]);
  }
}

/** The louvred air intake standing up from the dome's brow. */
function intake(m: MeshBuilder, p: Class47Paint, e: number): void {
  const { x, top, foot } = INTAKE, back = 7.62;
  const zs = [-1, -0.5, 0, 0.5, 1], crest = (k: number) => 3.785 - 0.04 * k * k;
  const F = zs.map((k): Vec3 => [e * x, crest(k), k * top]), R = zs.map((k): Vec3 => [e * back, domeY(back, Math.abs(k) * top * 0.9) + 0.004, k * top * 0.9]);
  const low = zs.map((k): Vec3 => [e * x, domeY(x, Math.abs(k) * foot) - 0.012, k * foot]);
  for (let i = 1; i < 5; i++) {
    m.facets(p.roof, [F[i - 1]!, F[i]!, R[i]!, F[i - 1]!, R[i]!, R[i - 1]!], [0, 1, 0]);
    // the mouth: dark, with the body's rim round it
    m.facets("deep", [low[i - 1]!, low[i]!, F[i]!, low[i - 1]!, F[i]!, F[i - 1]!], [e, 0, 0]);
  }
  for (const i of [0, 4]) {
    const mid: Vec3 = [e * 8.1, domeY(8.1, foot) - 0.01, zs[i]! * foot];
    m.facets(p.roof, [F[i]!, low[i]!, mid, F[i]!, mid, R[i]!], [0, 0, zs[i]!]);
    m.rod(p.roof, low[i]!, F[i]!, 0.018, 4);
  }
  for (let i = 1; i < 5; i++) m.rod(p.roof, F[i - 1]!, F[i]!, 0.018, 4, false);
  for (let r = 1; r <= 4; r++) {
    const f = r / 5, P = (i: number): Vec3 => [e * (x + 0.012), low[i]![1] + (F[i]![1] - low[i]![1]) * f, low[i]![2] + (F[i]![2] - low[i]![2]) * f];
    for (let i = 1; i < 5; i++) { const [a, b] = [P(i - 1), P(i)]; m.facets("fin", [a, b, [b[0], b[1] + 0.012, b[2]], a, [b[0], b[1] + 0.012, b[2]], [a[0], a[1] + 0.012, a[2]]], [e, 0, 0]); }
  }
}

// --- the ends ------------------------------------------------------------------------

function face(m: MeshBuilder, p: Class47Paint, e: number): void {
  const at = onFace(e), glass = onScreen(e), N: Vec3 = [e, 0, 0];
  const box = (mat: string, q: Ring, a: number, b: number) => { const [x0, x1] = order(e, a, b); m.sweep(mat, "x", q, x0, q, x1); };
  for (const s of [-1, 1]) m.scope(s === -e ? "right windscreen" : "left windscreen", () => {
    const q = (d: number, r: number): Ring => {
      const [z0, z1] = SCREEN.z, [y0, y1] = SCREEN.y;
      return rounded([[z0 - d, y0 - d], [z1 + d, y0 - d], [z1 - 0.012 + d, y1 + d], [z0 - d, y1 + d]], r, 4).map(([z, y]): Pt => [s * z, y]);
    };
    surfaceDecal(m, "rubber", glass, N, [q(0.012, 0.12)], 0.002);
    surfaceDecal(m, "glass", glass, N, [q(-0.022, 0.095)], 0.005);
    // its wiper hangs from the gutter, both parked the same way
    const z = s * 0.6 - e * 0.1, k = e;
    m.rod("rubber", glass(z, 3.2, 0), glass(z, 3.2, 0.075), 0.024, 5);
    m.rod("rubber", glass(z, 3.2, 0.06), glass(z + k * 0.17, 2.93, 0.045), 0.013, 4);
    m.rod("rubber", glass(z + k * 0.09, 3.1, 0.03), glass(z + k * 0.25, 2.74, 0.03), 0.012, 4);
  });
  m.scope("handrail", () => {
    const y = 2.375, r = (z: number): Vec3 => at(z, y, 0.075), zs = [-1.02, -0.64, 0, 0.64, 1.02];
    for (let i = 1; i < zs.length; i++) m.rod(p.rail, r(zs[i - 1]!), r(zs[i]!), 0.016, 5, i === 1 || i === 4);
    for (const z of [-1.0, -0.42, 0.42, 1.0]) m.rod(p.rail, at(z, y - 0.01, 0), r(z), 0.012, 4);
  });
  m.scope("lamp iron", () => {
    box(p.iron, rect(-0.075, 2.352, 0.075, 2.372), 9.29, 9.42);
    box(p.iron, rect(-0.028, 2.352, 0.028, 2.6), 9.4, 9.415);
  });
  for (const s of [-1, 1]) {
    m.scope("grab rail", () => {
      const z = s * 1.0, P = (y: number, d: number): Vec3 => at(z, y, d);
      m.rod(p.grab, P(1.56, 0.07), P(1.98, 0.07), 0.015, 5, false);
      m.rod(p.grab, P(1.56, 0.07), P(1.53, 0), 0.015, 5);
      m.rod(p.grab, P(1.98, 0.07), P(2.01, 0), 0.015, 5);
    });
    m.scope("tail lamp", () => {
      const c = s * 0.865, ring = (r: number, n = 12): Ring => ngon(n, r, 0, c, 1.908);
      box(p.face, ring(0.108), 9.24, 9.283);
      surfaceDecal(m, "rubber", (z, y, d) => [e * (9.283 + d), y, z], N, [ring(0.083)], 0.004);
      m.sweep("lampTail", "x", ring(0.066, 10), e * 9.28, ring(0.05, 10), e * 9.305);
    });
    if (!p.signs || s === -e) m.scope("lamp iron", () => {
      box("fitting", rect(s * 0.86 - 0.025, 1.306, s * 0.86 + 0.025, 1.56), 9.28, 9.3);
      box("fitting", rect(s * 0.86 - 0.025, 1.306, s * 0.86 + 0.025, 1.33), 9.2, 9.28);
    });
    if (!p.signs) m.scope("footstep", () => {
      const c = s * 0.45;
      box("fitting", rect(c - 0.18, 1.356, c + 0.18, 1.374), 9.25, 9.4);
      for (const k of [-1, 1]) m.rod("fitting", [e * 9.4, 1.362, c + k * 0.17], [e * 9.29, 1.42, c + k * 0.13], 0.011, 4);
      m.rod("fitting", [e * 9.4, 1.362, c - 0.17], [e * 9.4, 1.362, c + 0.17], 0.013, 4);
    });
  }
  const flat: Place = (z, y, d) => [e * (9.3 + d), y, z];
  if (p.headcode) m.scope("headcode box", () => {
    const q = (d: number, r: number): Ring => rounded([[-0.625 - d, 1.82 - d], [0.625 + d, 1.82 - d], [0.625 + d, 2.305 + d], [-0.625 - d, 2.305 + d]], r, 3);
    m.sweep("rubber", "x", q(0, 0.06), e * 9.26, q(0, 0.06), e * 9.308);
    surfaceDecal(m, "blind", flat, N, [q(-0.03, 0.04)], 0.012);
    // four blinds, each its own character
    const h = 0.33, w = 0.28;
    [...p.headcode!].forEach((ch, i) => {
      const c = -e * (i - 1.5) * w, st = { width: 0.66, weight: 0.11, gap: 0 };
      surfaceText(m, "blindWhite", flat, N, letters(ch, c + (e * 0.205) / 2, 1.9, h, e > 0, st), 0.018);
      if (i) surfaceDecal(m, "rubber", flat, N, [rect(c + (e * w) / 2 - 0.004, 1.86, c + (e * w) / 2 + 0.004, 2.27)], 0.016);
    });
  });
  else m.scope("marker panel", () => {
    // the plated-over box: a shallow raised edge, two marker lights in it, the sealed beam lamp below on the driver's side
    for (const q of [rect(-0.64, 1.835, 0.64, 1.847), rect(-0.64, 2.298, 0.64, 2.31), rect(-0.64, 1.847, -0.628, 2.298), rect(0.628, 1.847, 0.64, 2.298)]) m.sweep("faceShade", "x", q, e * 9.28, q, e * 9.304);
    for (const s of [-1, 1]) {
      const ring = (r: number): Ring => ngon(14, r, 0, s * 0.417, 2.046);
      m.sweep(p.face, "x", ring(0.108), e * 9.285, ring(0.1), e * 9.34);
      m.sweep("lampClear", "x", ring(0.08), e * 9.33, ring(0.068), e * 9.354);
      if (!p.signs) continue;
      // the overhead line warning
      surfaceDecal(m, "white", at, N, [rect(s * 0.86 - 0.06, 2.07, s * 0.86 + 0.06, 2.27)], 0.012);
      surfaceDecal(m, "warning", at, N, [[[s * 0.86 - 0.05, 2.15], [s * 0.86 + 0.05, 2.15], [s * 0.86, 2.25]], rect(s * 0.86 - 0.05, 2.085, s * 0.86 + 0.05, 2.13)], 0.017);
      surfaceDecal(m, "rubber", at, N, [[[s * 0.86 - 0.012, 2.165], [s * 0.86 + 0.01, 2.195], [s * 0.86 + 0.012, 2.225], [s * 0.86 - 0.01, 2.2]]], 0.021);
    }
    // the push-pull socket of the InterCity units
    if (p.signs) {
      box("jumper", rect(-0.075, 1.95, 0.075, 2.12), 9.29, 9.36);
      m.rod("jumper", [e * 9.34, 2.05, 0], [e * 9.43, 1.93, 0], 0.062, 8);
    }
    const c = -e * 0.2;
    box(p.face, rect(c - 0.125, 1.47, c + 0.125, 1.7), 9.27, 9.375);
    m.sweep("lampHead", "x", ngon(14, 0.085, 0, c, 1.585), e * 9.37, ngon(14, 0.078, 0, c, 1.585), e * 9.388);
  });
}

// --- the sides -----------------------------------------------------------------------

function cabSide(m: MeshBuilder, p: Class47Paint, s: number, e: number): void {
  const n: Vec3 = [0, 0, s], cab = onCab(s, e), door = onDoor(s, e);
  m.scope("cab window", () => {
    const [y0, y1] = [2.565, 3.105], q = (d: number, r: number): Ring => rounded([[8.05 - d, y0 - d], [8.91 + d, y0 - d], [8.77 + d, y1 + d], [8.05 - d, y1 + d]], r, 3);
    surfaceDecal(m, "rubber", cab, n, [q(0.028, 0.09)], 0.002);
    surfaceDecal(m, "sideGlass", cab, n, [clip(q(0, 0.07), 8, 8.555), clip(q(0, 0.07), 8.59, 9)], 0.005);
    surfaceDecal(m, "sash", cab, n, [rect(8.54, y0, 8.555, y1)], 0.008);
  });
  m.scope("cab door", () => {
    const [x0, x1] = DOOR.x, [y0, y1] = DOOR.y, g = 0.007;
    const line = (a: number, b: number, c: number, d: number): Ring[] => {
      // cut where the leaf leans in over the waist
      const ys = [b, ...[1.75, WAIST, UP.y[0]].filter((y) => y > b && y < d), d];
      return ys.slice(1).map((y, i) => rect(a, ys[i]!, c, y));
    };
    surfaceDecal(m, p.seam, door, n, [...line(x0 - g, y0, x0 + g, y1), ...line(x1 - g, y0, x1 + g, y1), ...line(x0 + g, y0, x1 - g, y0 + 0.016), ...line(x0 + g, y1 - 0.014, x1 - g, y1)], 0.006);
    const q = (d: number, r: number): Ring => rounded([[7.36 - d, 2.59 - d], [7.72 + d, 2.59 - d], [7.72 + d, 3.12 + d], [7.36 - d, 3.12 + d]], r, 3);
    surfaceDecal(m, "rubber", door, n, [q(0.014, 0.075)], 0.004);
    surfaceDecal(m, "sideGlass", door, n, [q(-0.008, 0.06)], 0.008);
    // the lock in its hollow, the kick louvres at the foot
    surfaceDecal(m, "deep", door, n, [ngon(8, 0.055, Math.PI / 8, 7.69, 2.33)], 0.006);
    m.rod("sash", door(7.63, 2.345, 0.018), door(7.72, 2.345, 0.018), 0.012, 4);
    surfaceDecal(m, p.seam, door, n, Array.from({ length: 9 }, (_, i) => rect(7.35 + i * 0.047, 1.59, 7.362 + i * 0.047, 1.735)), 0.006);
  });
  m.scope("door handrails", () => {
    for (const x of [7.19, 7.93]) {
      const P = (y: number, d: number): Vec3 => door(x, y, d);
      m.rod(p.rail, P(1.6, 0.052), [e * x, 2.57, s * (halfAt(1.6) - taper(x) + 0.052)], 0.017, 5, false);
      m.rod(p.rail, P(1.6, 0.052), P(1.55, -0.005), 0.017, 5);
      m.rod(p.rail, [e * x, 2.57, s * (halfAt(1.6) - taper(x) + 0.052)], [e * x, 2.61, s * (cabHalf(x, 2.61) - 0.005)], 0.017, 5);
    }
  });
  // the seam where the cab joins the body
  m.scope("cab joint", () => {
    const [a, b] = order(e, CAB - 0.012, CAB + 0.012), at = onWall(s);
    for (const [y0, y1] of [[FOOT, 1.75], [1.75, 2.45], [2.45, 2.9], [2.9, EAVES]] as const) surfaceDecal(m, p.seam, at, n, [rect(a, y0, b, y1)], 0.006);
  });
}

function walls(m: MeshBuilder, p: Class47Paint): void {
  const ys = [...new Set([...HALF.map((h) => h[0]), ...p.bands.map(([y]) => y).filter((y) => y > FOOT && y < EAVES)])].sort((a, b) => a - b);
  for (const s of [-1, 1]) {
    const at = onWall(s), n: Vec3 = [0, 0, s];
    m.scope("side walls", () => {
      for (let i = 1; i < ys.length; i++) surfaceDecal(m, bandAt(p, (ys[i - 1]! + ys[i]!) / 2), at, n, [rect(-CAB, ys[i - 1]!, CAB, ys[i]!)], 0);
      // the body's end where it stands out from the cab
      for (const e of [-1, 1]) {
        const out: Array<[number, number, number, string]> = [];
        for (const [y0, y1] of [[WAIST, UP.y[0]], [UP.y[0], 2.9], [2.9, EAVES]] as const) out.push([y0, y1, 0.09, bandAt(p, 2.7)]);
        for (const [y0, y1, d, mat] of out) m.facets(mat, [at(e * CAB, y0, 0), at(e * CAB, y1, 0), at(e * CAB, y1, -d), at(e * CAB, y0, 0), at(e * CAB, y1, -d), at(e * CAB, y0, -d)], [e, 0, 0]);
      }
      // and under the cab's gutter
      for (const e of [-1, 1]) { const w = lerpTable(ROOF, GUTTER); m.facets(bandAt(p, 2.7), [[e * CAB, EAVES, s * 1.285], [e * CAB, GUTTER, s * w], [e * CAB, GUTTER, s * 1.15], [e * CAB, EAVES, s * 1.285], [e * CAB, GUTTER, s * 1.15], [e * CAB, EAVES, s * 1.15]], [e, 0, 0]); }
    });
    m.scope("cantrail", () => {
      if (p.line) surfaceDecal(m, "cantrail", at, n, [rect(-CAB, 3.045, CAB, 3.08)], 0.004);
      m.sweep(p.seam, "x", [[s * 1.27, 3.09], [s * 1.303, 3.09], [s * 1.3, 3.112], [s * 1.27, 3.112]], -CAB, [[s * 1.27, 3.09], [s * 1.303, 3.09], [s * 1.3, 3.112], [s * 1.27, 3.112]], CAB);
    });
    m.scope("portholes", () => {
      for (const e of [-1, 1]) {
        const [a, b] = order(e, PORTHOLE.x[0], PORTHOLE.x[1]), [y0, y1] = PORTHOLE.y;
        const q = (d: number, r: number): Ring => rounded([[a - d, y0 - d], [b + d, y0 - d], [b + d, y1 + d], [a - d, y1 + d]], r, 3);
        surfaceDecal(m, p.seam, at, n, [q(0.025, 0.06)], 0.005);
        surfaceDecal(m, "sideGlass", at, n, [q(-0.01, 0.045)], 0.009);
      }
    });
    m.scope("side door", () => {
      const [x0, x1] = SIDE_DOOR.x, [y0, y1] = SIDE_DOOR.y, g = 0.006;
      const cut = (a: number, b: number, c: number, d: number): Ring[] => { const k = [b, ...HALF.map((h) => h[0]).filter((y) => y > b && y < d), d]; return k.slice(1).map((y, i) => rect(a, k[i]!, c, y)); };
      surfaceDecal(m, p.seam, at, n, [...cut(x0 - g, y0, x0 + g, y1), ...cut(x1 - g, y0, x1 + g, y1), ...cut(x0 + g, y0, x1 - g, y0 + 0.012), ...cut(x0 + g, y1 - 0.012, x1 - g, y1)], 0.005);
      for (const y of [1.78, 2.72]) surfaceDecal(m, "deep", at, n, [rect(x1 - 0.035, y, x1 - 0.012, y + 0.08)], 0.009);
      for (const y of VENTS.y) {
        const h = y < 2 ? 0.095 : 0.055, [a, b] = VENTS.x;
        surfaceDecal(m, "deep", at, n, [rect(a, y - h, b, y + h)], 0.006);
        block(m, "ventLip", a, b, y - 0.012, y + 0.014, ...side(s, halfAt(y) - 0.005, halfAt(y) + 0.02));
      }
    });
    for (const e of [-1, 1]) cabSide(m, p, s, e);
  }
  m.scope("floor", () => {
    const w = halfAt(FOOT), at = (x: number, z: number): Vec3 => [x, FOOT, z];
    m.facets("deep", [at(-CAB, -w), at(CAB, -w), at(CAB, w), at(-CAB, -w), at(CAB, w), at(-CAB, w)], [0, -1, 0]);
    // each cab's own outline, so that no gap is left at its corners
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      const q = plan(FOOT, 0);
      for (let i = 1; i < q.length; i++) m.facets("deep", [at(e * CAB, 0), at(e * q[i - 1]![0], s * q[i - 1]![1]), at(e * q[i]![0], s * q[i]![1])], [0, -1, 0]);
    }
  });
}

// --- the roof ------------------------------------------------------------------------

/** A convex (x, y) polygon laid on the body's roof at side s, cut at its folds. */
function onRoof(m: MeshBuilder, mat: string, s: number, poly: Ring, d: number): void {
  for (let i = 1; i < ROOF.length; i++) {
    const [y0, w0] = ROOF[i - 1]!, [y1, w1] = ROOF[i]!;
    // clip() cuts along the first coordinate, so the polygon is turned for it
    const q = clip(poly.map(([x, y]): Pt => [y, x]), y0, y1).map(([y, x]): Pt => [x, y]);
    if (!q.length || Math.max(...q.map((v) => v[1])) - Math.min(...q.map((v) => v[1])) < 1e-6) continue;
    const l = hypot(y1 - y0, w0 - w1), [ny, nz] = [(w0 - w1) / l, (y1 - y0) / l];
    surfaceDecal(m, mat, (x, y, o) => [x, y + ny * o, s * (w0 + ((w1 - w0) * (y - y0)) / (y1 - y0) + nz * o)], [0, ny, s * nz], [q], d);
  }
}

/** A raised strap over the roof from eaves to eaves. */
function strap(m: MeshBuilder, mat: string, x0: number, x1: number, h: number, top = CROWN): void {
  const pts = ROOF.filter(([y]) => y <= top + 1e-9), grow = (y: number, w: number): Pt => { const l = hypot(w / 1.285, (y - 2.9) / 1); return [y + (h * (y - 2.9)) / l, w + (h * (w / 1.285)) / l]; };
  for (const s of [-1, 1])
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!], [A, B] = [grow(a[0], a[1]), grow(b[0], b[1])];
      const P = (x: number, [y, w]: readonly [number, number]): Vec3 => [x, y, s * w];
      m.facets(mat, [P(x0, A), P(x1, A), P(x1, B), P(x0, A), P(x1, B), P(x0, B)], [0, 1, s * 0.5]);
      if (i === 1) m.facets(mat, [P(x0, a), P(x1, a), P(x1, A), P(x0, a), P(x1, A), P(x0, A)], [0, -1, 0]);
      for (const [x, k] of [[x0, -1], [x1, 1]] as const) m.facets(mat, [P(x, a), P(x, A), P(x, B), P(x, a), P(x, B), P(x, b)], [k, 0, 0]);
    }
}

function roof(m: MeshBuilder, p: Class47Paint): void {
  const lo = 3.2, hi = 3.62;
  m.scope("roof", () => { for (const s of [-1, 1]) onRoof(m, p.roof, s, rect(-CAB, EAVES, CAB, CROWN), 0); });
  m.scope("roof joints", () => {
    for (const e of [-1, 1]) strap(m, "roofShade", ...order(e, CAB - 0.035, CAB + 0.03), 0.03);
    for (const x of [3.9, -3.17]) strap(m, "roofShade", x - 0.03, x + 0.03, 0.02);
    strap(m, "roofShade", -5.14, -5.1, 0.03);
    // the engine room's removable hatches between the grilles
    for (const x of [1.54, -0.75]) for (const s of [-1, 1]) onRoof(m, "roofShade", s, rect(x - 0.01, 3.2, x + 0.01, CROWN), 0.006);
  });
  m.scope("grilles", () => {
    for (const s of [-1, 1])
      for (const [x0, x1] of GRILLES) {
        onRoof(m, "deep", s, rect(x0, lo, x1, hi), 0.004);
        for (let i = 0; i <= 8; i++) { const y = lo + ((hi - lo - 0.02) * i) / 8; onRoof(m, p.slat, s, rect(x0, y, x1, y + 0.02), 0.007); }
        for (let i = 0; i <= 5; i++) { const x = x0 + ((x1 - x0 - 0.03) * i) / 5; onRoof(m, p.slat, s, rect(x, lo, x + 0.03, hi), 0.01); }
      }
  });
  m.scope("radiator shutters", () => {
    for (const s of [-1, 1])
      for (const [x0, x1] of SHUTTERS) {
        onRoof(m, "deep", s, rect(x0, lo, x1, 3.74), 0.004);
        for (const [y0, y1, n] of [[lo, 3.4, 3], [3.4, hi, 3], [hi, 3.74, 2]] as const) for (let i = 0; i < n; i++) { const h = (y1 - y0) / n, y = y0 + h * i; onRoof(m, p.slat, s, rect(x0 + 0.03, y + 0.005, x1 - 0.03, y + h - 0.006), 0.006); }
        for (const x of [x0, x1 - 0.03]) onRoof(m, "roofShade", s, rect(x, lo, x + 0.03, 3.74), 0.007);
      }
  });
  m.scope("radiator fans", () => {
    for (const x of [-4.32, -6.02]) {
      m.prism("roofShade", ngon(20, 0.54, 0, x, 0), 3.76, 3.892, false);
      m.cap("roofShade", ngon(20, 0.54, 0, x, 0), 3.892);
      m.cap("deep", ngon(20, 0.49, 0, x, 0), 3.897);
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 6, [c, q] = [Math.cos(a) * 0.49, Math.sin(a) * 0.49], w = 0.008; const nx = -Math.sin(a) * w, nz = Math.cos(a) * w; m.cap("fin", [[x - c - nx, -q - nz], [x + c - nx, q - nz], [x + c + nx, q + nz], [x - c + nx, -q + nz]], 3.902 + i * 0.0035); }
    }
  });
  m.scope("engine hatch", () => {
    // the lifted panel over the engine, clipped down along both edges, and the exhaust's mouth in it
    const [x0, x1, w] = [-2.75, 1.35, 0.66], q: Ring = [[-w, 3.7], [w, 3.7], [w, 3.815], [0.35, 3.895], [0, 3.91], [-0.35, 3.895], [-w, 3.815]];
    m.sweep("roofShade", "x", q, x0, q, x1);
    for (const s of [-1, 1]) for (const x of [-2.5, -1.5, -0.4, 0.7, 1.15]) block(m, "fitting", x - 0.035, x + 0.035, 3.79, 3.83, ...side(s, 0.64, 0.72));
    m.prism("fitting", [[-1.3, -0.16], [-0.7, -0.16], [-0.7, 0.16], [-1.3, 0.16]], 3.85, 3.94, false);
    m.cap("fitting", [[-1.3, -0.16], [-0.7, -0.16], [-0.7, 0.16], [-1.3, 0.16]], 3.94);
    m.cap("deep", [[-1.26, -0.12], [-0.74, -0.12], [-0.74, 0.12], [-1.26, 0.12]], 3.945);
    m.emit("smoke", [-1.0, 3.95, 0], 0.16);
  });
  m.scope("cab vents", () => { for (const e of [-1, 1]) m.prism("roofShade", ngon(10, 0.14, 0, e * 7.34, 0), 3.8, 3.915); });
}

export function class47Body(m: MeshBuilder, p: Class47Paint, lettering: (m: MeshBuilder, s: -1 | 1) => void): void {
  walls(m, p);
  roof(m, p);
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => {
    m.scope("cab", () => cabShell(m, p, e));
    m.scope("cab roof", () => dome(m, p, e));
    m.scope("air intake", () => intake(m, p, e));
    m.scope("face", () => face(m, p, e));
  });
  for (const s of [-1, 1] as const) m.scope("lettering", () => lettering(m, s));
}
