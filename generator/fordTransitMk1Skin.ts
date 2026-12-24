// The Ford Transit Mk1's surfaces (fordTransitMk1.ts draws on them): the short-nosed petrol
// van of 1965, as skins for truckSkin.ts - the nose's face with its cheeks, the bonnet
// between the wing tops, the windscreen with the roof's front, a side from the nose to the
// rear corner, the rear wall. Measured in six photographs (assets/ford-transit-mk1/SOURCES.md)
// whose cameras were solved together from 28 shared points at the 2.692 m wheelbase (rms 2 to
// 7 px, about 1 cm).
//
// Metres: `u` back from a plane 0.70 m ahead of the front axle (the bonnet's edge; the bumper
// stands 0.06 m ahead of it), `y` above the road, `z` from the centre line. The side's and the
// rear's second coordinate `v` is the height, except where the pressings bend: over the front
// wing (where 1.30 is the wing's crest) and behind the rear wheel (where the swage drops).

import type { Vec3 } from "./meshCore.ts";
import { knotAt, type Knots, type Skin } from "./truckSkin.ts";

type Line = readonly number[];

/** The body's half width by v, ahead of its rearward taper: the swage at 0.87, the crease at 1.02, the waist's shoulder at 1.30, the leaning upper body, the rounded roof. */
const HALF: Knots = [
  [0.345, 0.925], [0.42, 0.938], [0.5, 0.945], [0.7, 0.95], [0.858, 0.943], [0.885, 0.957], [1.02, 0.957], [1.035, 0.946], [1.1, 0.946], [1.17, 0.94], [1.24, 0.925], [1.3, 0.897],
  [1.325, 0.86], [1.8, 0.785], [1.86, 0.752], [1.91, 0.7], [1.95, 0.62], [1.975, 0.5], [1.99, 0.31],
];
/** The side's rows; 1.765 is the head of the pressed panel behind the cab door. */
const SIDE_V: Line = [...HALF.map((h) => h[0]).filter((v) => v < 1.7), 1.765, ...HALF.map((h) => h[0]).filter((v) => v > 1.7)];
/** The rear wall by v: its u and the half width of its flat. */
const REAR_U: Knots = [[0.345, 4.225], [0.42, 4.275], [0.5, 4.3], [0.7, 4.32], [1.02, 4.32], [1.1, 4.31], [1.24, 4.285], [1.3, 4.262], [1.325, 4.252], [1.8, 4.152], [1.86, 4.125], [1.91, 4.06], [1.95, 3.93], [1.975, 3.7], [1.99, 3.35]];
const REAR_Z: Knots = [[0.345, 0.7], [0.5, 0.74], [1.24, 0.74], [1.3, 0.71], [1.325, 0.7], [1.8, 0.645], [1.86, 0.61], [1.91, 0.55], [1.95, 0.46], [1.975, 0.35], [1.99, 0.2]];
/** The half width of the rear wall in its own `t`. */
export const REAR_T = 0.74;

/** The wing's crest from the lamp's pod to the windscreen pillar's foot: [u, y, z]. */
const CREST: ReadonlyArray<readonly [number, number, number]> = [
  [0.08, 1.15, 0.828], [0.11, 1.16, 0.828], [0.16, 1.174, 0.83], [0.24, 1.183, 0.833], [0.34, 1.187, 0.838], [0.5, 1.193, 0.848], [0.73, 1.222, 0.868], [0.93, 1.262, 0.885], [1, 1.3, 0.897],
];
const CREST_Y: Knots = CREST.map(([u, y]) => [u, y] as const);
const CREST_Z: Knots = CREST.map(([u, , z]) => [u, z] as const);

/** The bonnet by columns from the centre line out to the valley beside the wing, and the wing's inner slope; each [u, y] from the front edge to under the windscreen. */
const BONNET: ReadonlyArray<{ z: number; row: ReadonlyArray<readonly [number, number]> }> = [
  { z: 0, row: [[0.02, 0.995], [0.03, 1.033], [0.07, 1.078], [0.15, 1.124], [0.26, 1.17], [0.39, 1.212], [0.5, 1.24], [0.555, 1.259], [0.62, 1.262]] },
  { z: 0.37, row: [[0.037, 0.995], [0.047, 1.031], [0.085, 1.074], [0.16, 1.119], [0.27, 1.164], [0.4, 1.205], [0.51, 1.236], [0.57, 1.259], [0.64, 1.262]] },
  { z: 0.6, row: [[0.062, 0.995], [0.073, 1.027], [0.108, 1.066], [0.18, 1.108], [0.28, 1.15], [0.41, 1.19], [0.53, 1.227], [0.605, 1.259], [0.68, 1.262]] },
  { z: 0.655, row: [[0.075, 0.995], [0.088, 1.025], [0.122, 1.062], [0.19, 1.104], [0.29, 1.146], [0.42, 1.184], [0.55, 1.222], [0.635, 1.259], [0.71, 1.262]] },
  { z: 0.71, row: [[0.08, 1.06], [0.1, 1.08], [0.14, 1.1], [0.2, 1.126], [0.3, 1.156], [0.43, 1.186], [0.6, 1.222], [0.685, 1.259], [0.76, 1.264]] },
  { z: 0.765, row: [[0.08, 1.125], [0.1, 1.135], [0.15, 1.15], [0.22, 1.164], [0.32, 1.175], [0.45, 1.191], [0.64, 1.22], [0.78, 1.26], [0.85, 1.268]] },
];

/** The nose's face: u by the lateral t up to the cheek's corner, added to u by height. */
const FACE_U: Knots = [[0, 0.032], [0.37, 0.049], [0.6, 0.074], [0.72, 0.093], [0.8, 0.108], [0.88, 0.13], [0.925, 0.155], [0.95, 0.2]];
const FACE_Y: Knots = [[0.42, 0.03], [0.5, 0.004], [0.7, 0], [0.858, 0], [0.96, -0.008], [0.995, -0.012]];
/** Where the side's skin takes over from the face, the pod standing over the joint. */
export const SIDE_U = 0.2;

/** The windscreen, its pillars and the roof's front: by v the columns' z, u (and y on the scuttle). */
export const SCREEN_T: Line = [0, 0.2, 0.4, 0.6, 0.75, 0.9, 1];
const SCREEN: ReadonlyArray<{ v: number; z: Line; u: Line; y?: Line }> = [
  { v: 1.26, z: [0, 0.33, 0.6, 0.74, 0.81, 0.845, 0.86], u: [0.57, 0.582, 0.62, 0.7, 0.82, 0.92, 1.02], y: [1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2] },
  { v: 1.3, z: [0, 0.33, 0.6, 0.74, 0.835, 0.875, 0.897], u: [0.55, 0.562, 0.6, 0.68, 0.8, 0.9, 1], y: [1.262, 1.262, 1.263, 1.266, 1.272, 1.283, 1.3] },
  { v: 1.325, z: [0, 0.32, 0.585, 0.72, 0.805, 0.845, 0.86], u: [0.6, 0.612, 0.65, 0.725, 0.815, 0.89, 0.985] },
  { v: 1.8, z: [0, 0.28, 0.5, 0.615, 0.695, 0.75, 0.785], u: [1.075, 1.085, 1.11, 1.135, 1.16, 1.19, 1.262] },
  { v: 1.86, z: [0, 0.265, 0.475, 0.58, 0.65, 0.705, 0.752], u: [1.12, 1.13, 1.155, 1.18, 1.21, 1.245, 1.31] },
  { v: 1.91, z: [0, 0.24, 0.43, 0.53, 0.6, 0.65, 0.7], u: [1.19, 1.2, 1.225, 1.25, 1.285, 1.33, 1.4] },
  { v: 1.95, z: [0, 0.21, 0.38, 0.465, 0.53, 0.575, 0.62], u: [1.31, 1.32, 1.345, 1.375, 1.41, 1.455, 1.52] },
  { v: 1.975, z: [0, 0.17, 0.31, 0.38, 0.43, 0.47, 0.5], u: [1.49, 1.5, 1.53, 1.56, 1.6, 1.65, 1.72] },
  { v: 1.99, z: [0, 0.11, 0.19, 0.235, 0.27, 0.29, 0.31], u: [1.78, 1.79, 1.82, 1.85, 1.89, 1.93, 1.98] },
];
export const ROOF_V = 1.99;
/** The front edge of the side above the waist: where the windscreen's skin ends. */
const EDGE: Knots = SCREEN.slice(1).map((r) => [r.v, r.u[6]!] as const);
export const edgeU = (v: number): number => knotAt(EDGE, v);

/** The rear corner: its first column, its length in `t`, and its facets' way towards the rear wall and in from the side. */
const BEND_T = 4.02;
const BEND = 0.3;
const CORNER: ReadonlyArray<readonly [number, number, number]> = [[0, 0, 0], [0.33, 0.55, 0.06], [0.62, 0.83, 0.25], [0.85, 0.96, 0.62], [1, 1, 1]];
/** The pressed panel behind the cab door ends here, and the swage starts to drop. */
const PANEL_END = 3.92;
const DROP_FROM = 3.96;
const DROP: Knots = [[0.6, 0], [0.872, 0.165], [1.02, 0]];

const mirrored = (right: Line): number[] => [...[...right].reverse().filter((t) => t > 0).map((t) => -t), ...right];
const between = (a: number, b: number, f: number): number => a + (b - a) * f;
/** How far the pressings sink at v, `k` of the way into the rear's drop. */
const drop = (v: number, k: number): number => (v > 0.6 && v < 1.02 ? k * knotAt(DROP, v) : 0);

/** A point of the right side: [u, y, z]. */
function flank(t: number, v: number): Vec3 {
  const wide = knotAt(HALF, v);
  if (t < 1 && v > 1.02 && v <= 1.3 + 1e-9) {
    // over the front wing: from the crease round to the crest, the door's shoulder growing into the wing's roundness
    const [yc, zc] = [knotAt(CREST_Y, t), knotAt(CREST_Z, t)];
    const s = (v - 1.02) / 0.28;
    const a = (s * Math.PI) / 2;
    const w = Math.min(1, Math.max(0, (1 - t) / 0.45));
    const round: readonly [number, number] = [1.02 + (yc - 1.02) * Math.sin(a), zc + (0.957 - zc) * Math.cos(a)];
    const door: readonly [number, number] = [1.02 + (yc - 1.02) * s, wide + (zc - 0.897) * s];
    return [t, between(door[0], round[0], w), between(door[1], round[1], w)];
  }
  const wall = knotAt(REAR_U, v);
  const bend = wall - BEND;
  const straight = Math.min(t, BEND_T);
  const u = straight <= 2.5 ? straight : 2.5 + ((straight - 2.5) * (bend - 2.5)) / (BEND_T - 2.5);
  const taper = straight <= 1.9 ? 1 : 1 - ((v > 1.24 ? 0.045 : 0.02) * (straight - 1.9)) / (BEND_T - 1.9);
  const pressed = v > 1.32 && v < 1.77 && t >= 1.9 && t <= PANEL_END + 1e-9 ? 0.014 : 0;
  const z = wide * taper - pressed;
  const y = v - drop(v, Math.min(1, Math.max(0, (t - DROP_FROM) / (BEND_T - DROP_FROM))));
  if (t <= BEND_T) return [u, y, z];
  const f = (t - BEND_T) / BEND;
  let i = 0;
  while (i + 2 < CORNER.length && f > CORNER[i + 1]![0]) i++;
  const [a, b] = [CORNER[i]!, CORNER[i + 1]!];
  const g = (f - a[0]) / (b[0] - a[0]);
  return [bend + BEND * between(a[1], b[1], g), y, z + (knotAt(REAR_Z, v) - z) * between(a[2], b[2], g)];
}

export interface TransitSkins {
  /** The nose between and under the lamps, round the cheeks: [z on the flat front, y]. */
  face: Skin;
  /** The bonnet and the wings' inner slopes: [z, row 0..8 from the front edge]. */
  bonnet: Skin;
  /** The scuttle, the windscreen, its pillars and the roof's front: [SCREEN_T, v]. */
  screen: Skin;
  /** One side (d = 1 right, -1 left): [d u, v]. */
  side: (d: number) => Skin;
  /** The rear wall: [towards the van's left to REAR_T, v]. */
  rear: Skin;
  /** The outline of the roof's flat top, counter-clockwise from above. */
  roof: Array<[number, number]>;
  /** The rear wall's u at the height v. */
  rearU: (v: number) => number;
}

/** The skins with u = 0 at x = `x0`. */
export function transitSkins(x0: number): TransitSkins {
  const ts = [0.2, 0.24, 0.34, 0.5, 0.73, 0.93, 1, 1.9, 3, PANEL_END, DROP_FROM, BEND_T, ...CORNER.slice(1).map((c) => BEND_T + BEND * c[0])];
  const side = (d: number): Skin => ({
    ts: d > 0 ? ts : [...ts].reverse().map((t) => -t),
    ys: SIDE_V,
    at: (t, v): Vec3 => {
      const [u, y, z] = flank(Math.abs(t), v);
      return [x0 - u, y, d * z];
    },
  });
  const cols = BONNET.map((c) => c.z);
  const bonnetT = mirrored([...cols, 0.828]);
  const bonnetAt = (i: number, j: number): Vec3 => {
    if (i === cols.length) return [CREST[j]![0], CREST[j]![1], CREST[j]![2]];
    const [u, y] = BONNET[i]!.row[j]!;
    return [u, y, cols[i]!];
  };
  const bonnetZ = [...cols, 0.828];
  const screenAt = (t: number, v: number): Vec3 => {
    let j = 0;
    while (j + 2 < SCREEN.length && v > SCREEN[j + 1]!.v) j++;
    let i = 0;
    while (i + 2 < SCREEN_T.length && t > SCREEN_T[i + 1]!) i++;
    const [r, s] = [SCREEN[j]!, SCREEN[j + 1]!];
    const [f, g] = [(t - SCREEN_T[i]!) / (SCREEN_T[i + 1]! - SCREEN_T[i]!), (v - r.v) / (s.v - r.v)];
    const mix = (a: Line, b: Line): number => between(between(a[i]!, a[i + 1]!, f), between(b[i]!, b[i + 1]!, f), g);
    const flat = (q: { v: number }): Line => SCREEN_T.map(() => q.v);
    return [mix(r.u, s.u), mix(r.y ?? flat(r), s.y ?? flat(s)), mix(r.z, s.z)];
  };
  const roofRight: Array<[number, number]> = [];
  for (const t of ts) if (t > edgeU(ROOF_V)) {
    const q = flank(t, ROOF_V);
    roofRight.push([x0 - q[0], q[2]]);
  }
  const roofFront = mirrored(SCREEN_T).map((t): [number, number] => {
    const q = screenAt(Math.abs(t), ROOF_V);
    return [x0 - q[0], Math.sign(t) * q[2]];
  });
  const roofLeft = roofRight.map(([x, z]): [number, number] => [x, -z]);
  return {
    face: {
      ts: mirrored(FACE_U.map((f) => f[0])),
      ys: [0.42, 0.5, 0.7, 0.858, 0.885, 0.96, 0.995],
      at: (t, y): Vec3 => {
        const a = Math.abs(t);
        // the outermost column is the side's front edge, at its own width
        const w = a <= 0.925 ? a : between(0.925, knotAt(HALF, y), (a - 0.925) / 0.025);
        const k = a <= 0.925 ? 1 : 1 - (a - 0.925) / 0.025;
        return [x0 - knotAt(FACE_U, a) - k * knotAt(FACE_Y, y), y, Math.sign(t) * w];
      },
    },
    bonnet: {
      ts: bonnetT,
      ys: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      at: (t, r): Vec3 => {
        const a = Math.abs(t);
        let i = 0;
        while (i + 2 < bonnetZ.length && a > bonnetZ[i + 1]!) i++;
        const j = Math.min(7, Math.max(0, Math.floor(r)));
        const [f, g] = [(a - bonnetZ[i]!) / (bonnetZ[i + 1]! - bonnetZ[i]!), r - j];
        const [p, q, s, w] = [bonnetAt(i, j), bonnetAt(i + 1, j), bonnetAt(i, j + 1), bonnetAt(i + 1, j + 1)];
        const mix = (n: 0 | 1 | 2): number => between(between(p[n], q[n], f), between(s[n], w[n], f), g);
        return [x0 - mix(0), mix(1), Math.sign(t) * mix(2)];
      },
    },
    screen: {
      ts: mirrored(SCREEN_T),
      ys: SCREEN.map((r) => r.v),
      at: (t, v): Vec3 => {
        const q = screenAt(Math.abs(t), v);
        return [x0 - q[0], q[1], Math.sign(t) * q[2]];
      },
    },
    side,
    rear: {
      ts: [-REAR_T, 0, REAR_T],
      ys: SIDE_V,
      at: (t, v): Vec3 => [x0 - knotAt(REAR_U, v), v - drop(v, 1), (-t * knotAt(REAR_Z, v)) / REAR_T],
    },
    // front edge from the right to the left, back along the left, forward along the right
    roof: [...[...roofFront].reverse(), ...roofLeft, ...[...roofRight].reverse()],
    rearU: (v) => knotAt(REAR_U, v),
  };
}
