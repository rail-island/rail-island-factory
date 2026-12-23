// The Iveco Daily's surface (sixth generation, 2014; ivecoDaily.ts draws on it): the
// whole outside of the van or of its cab as one skin (truckSkin.ts) from the nose's
// centre line round both front corners along the sides, by rows of heights. Measured in
// four photographs (assets/iveco-daily/SOURCES.md) whose cameras were solved together
// from some twenty shared points at the 3.52 m wheelbase (rms about 2 px, 1 cm): the
// numbers below are metres, `u` back from the nose, `y` above the road, `z` from the
// centre line.

import type { Vec3 } from "./meshCore.ts";
import { knotAt, type Knots, type Skin } from "./truckSkin.ts";

/** `t` of the columns round the front: the nose's centre 0, where the side starts 1. */
export const FRONT_T = [0, 0.3, 0.5, 0.62, 0.72, 0.82, 0.9, 0.96, 1] as const;
/** The side's `t`: from 2 on it is u, from 2.30 m back; between 1 and 2 it runs from the front corner's end to there. */
export const SIDE_U = 2.3;

/** One height of the front: the centre line's u, then each column's z and how far it stands back of the centre. */
interface Row { y: number; u: number; z: readonly number[]; d: readonly number[] }

/** The bumper's and bonnet's plan: a flat middle and corners sweeping back 0.62 m. */
const LOW_Z = [0, 0.3, 0.5, 0.62, 0.72, 0.82, 0.9, 0.96, 1] as const;
const LOW_D = [0, 0.006, 0.028, 0.062, 0.115, 0.205, 0.31, 0.44, 0.62] as const;
const low = (y: number, u: number, k = 1, w = 1): Row => ({ y, u, z: LOW_Z.map((z) => z * w), d: LOW_D.map((d) => d * k) });

/** Up to the windscreen's head: the bumper, the white panel, the grille set back under the bonnet's lip, the bonnet, the screen. */
const FACE: readonly Row[] = [
  low(0.33, 0.03, 1, 0.985),
  low(0.45, 0, 1, 0.997),
  low(0.6, 0),
  low(0.68, 0.012),
  low(0.8, 0.045),
  low(0.92, 0.078),
  low(0.945, 0.06),
  low(1.01, 0.088),
  low(1.1, 0.15),
  low(1.2, 0.255, 0.95),
  low(1.28, 0.375, 0.82, 0.998),
  { y: 1.35, u: 0.58, z: [0, 0.3, 0.5, 0.62, 0.72, 0.82, 0.9, 0.96, 0.993], d: [0, 0.003, 0.014, 0.03, 0.065, 0.12, 0.2, 0.3, 0.43] },
  { y: 1.4, u: 0.86, z: [0, 0.3, 0.5, 0.62, 0.72, 0.82, 0.892, 0.957, 0.987], d: [0, 0.002, 0.006, 0.01, 0.02, 0.045, 0.08, 0.15, 0.25] },
  { y: 1.42, u: 0.96, z: [0, 0.3, 0.5, 0.62, 0.72, 0.82, 0.89, 0.955, 0.985], d: [0, 0, 0.002, 0.004, 0.008, 0.014, 0.025, 0.07, 0.17] },
  { y: 2.05, u: 1.5, z: [0, 0.26, 0.45, 0.56, 0.65, 0.73, 0.8, 0.86, 0.892], d: [0, 0, 0.003, 0.006, 0.01, 0.018, 0.03, 0.075, 0.16] },
];
const CAP_D = [0, 0.004, 0.012, 0.022, 0.038, 0.06, 0.1, 0.2, 0.36] as const;
/** The van's H2 high roof over it, and the chassis cab's low roof. */
const HIGH: readonly Row[] = [
  { y: 2.1, u: 1.54, z: [0, 0.256, 0.443, 0.551, 0.64, 0.72, 0.79, 0.85, 0.884], d: [0, 0, 0.003, 0.006, 0.01, 0.018, 0.03, 0.075, 0.17] },
  { y: 2.33, u: 1.73, z: [0, 0.24, 0.41, 0.51, 0.59, 0.66, 0.73, 0.8, 0.846], d: [0, 0.003, 0.01, 0.018, 0.03, 0.05, 0.08, 0.15, 0.27] },
  { y: 2.5, u: 1.86, z: [0, 0.22, 0.38, 0.47, 0.54, 0.6, 0.66, 0.74, 0.81], d: CAP_D },
  { y: 2.57, u: 1.94, z: [0, 0.2, 0.35, 0.44, 0.5, 0.56, 0.62, 0.7, 0.77], d: CAP_D },
  { y: 2.62, u: 2.1, z: [0, 0.19, 0.33, 0.41, 0.47, 0.52, 0.57, 0.64, 0.7], d: CAP_D },
  { y: 2.642, u: 2.35, z: [0, 0.16, 0.28, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6], d: CAP_D },
];
const LOW: readonly Row[] = [
  { y: 2.12, u: 1.58, z: [0, 0.254, 0.44, 0.548, 0.636, 0.715, 0.784, 0.843, 0.876], d: [0, 0, 0.003, 0.006, 0.01, 0.018, 0.03, 0.075, 0.17] },
  { y: 2.2, u: 1.7, z: [0, 0.24, 0.42, 0.52, 0.605, 0.68, 0.745, 0.8, 0.835], d: [0, 0, 0.003, 0.006, 0.01, 0.018, 0.03, 0.075, 0.17] },
  { y: 2.265, u: 1.9, z: [0, 0.2, 0.36, 0.45, 0.52, 0.58, 0.64, 0.69, 0.72], d: [0, 0, 0.003, 0.006, 0.01, 0.018, 0.03, 0.075, 0.17] },
];

/** The rear corner: where the side starts turning in, and by height the rear wall's u and the z where its flat starts (the doors' outer edge). */
export const REAR_U: Knots = [[0.33, 5.86], [1.3, 5.86], [2.48, 5.825], [2.57, 5.79], [2.62, 5.72], [2.642, 5.6]];
export const REAR_Z: Knots = [[0.33, 0.865], [1.3, 0.86], [2.48, 0.765], [2.57, 0.69], [2.62, 0.6], [2.642, 0.5]];
const TURN = 0.12;

/** The skin with its own coordinates: `t` of a point u metres back on the side at height y, and the half width there. */
export interface DailySkin extends Skin {
  sideT: (u: number, y: number) => number;
  hw: (y: number) => number;
  /** u of the centre line. */
  nose: (y: number) => number;
  /** t of the rear edge. */
  end: number;
  /** u of the side's front edge at height y: where the front corner has come round. */
  edge: (y: number) => number;
  /** One side alone (d = 1 right, -1 left), [d u, y]: flat between the rows, so a straight line drawn on it is straight. */
  side: (d: number) => Skin;
}

export function dailySkin(ox: number, van: boolean, back: number): DailySkin {
  const rows = [...FACE, ...(van ? HIGH : LOW)];
  const ys = rows.map((r) => r.y);
  const bend = van ? REAR_U[0]![1] - TURN : back;
  const cols = van ? [bend, bend + TURN * 0.45, bend + TURN] : [back];
  const right = [...FRONT_T.slice(1), 2, ...cols.map((u) => 2 + u - SIDE_U)];
  const end = right[right.length - 1]!;
  const mix = (y: number, f: (r: Row) => number): number => {
    let i = 0;
    while (i + 2 < rows.length && y > rows[i + 1]!.y) i++;
    const [a, b] = [rows[i]!, rows[i + 1]!];
    return f(a) + ((f(b) - f(a)) * (y - a.y)) / (b.y - a.y);
  };
  const edge = (y: number): number => mix(y, (r) => r.u + r.d[8]!);
  // up on the high roof the front's corner ends behind SIDE_U: the side starts there
  const from = (y: number): number => Math.max(SIDE_U, edge(y));
  const hw = (y: number): number => mix(y, (r) => r.z[8]!);
  // the side by u: the rear corner's two facets round to the rear wall's flat
  const flank = (u: number, y: number): [number, number] => {
    const w = hw(y);
    if (!van || u <= bend) return [u, w];
    const [ru, rz] = [knotAt(REAR_U, y), knotAt(REAR_Z, y)];
    const f = (u - bend) / TURN;
    const g = f < 0.45 ? (f / 0.45) * 0.7 : 0.7 + ((f - 0.45) / 0.55) * 0.3;
    const h = f < 0.45 ? (f / 0.45) * 0.3 : 0.3 + ((f - 0.45) / 0.55) * 0.7;
    return [bend + (ru - bend) * g, w + (rz - w) * h];
  };
  return {
    edge,
    side: (d) => ({
      ts: d > 0 ? [0, ...cols] : [...[...cols].reverse().map((u) => -u), 0],
      ys,
      at: (t, y): Vec3 => {
        const [u, z] = flank(Math.abs(t), y);
        return [ox - u, y, d * z];
      },
    }),
    ts: [...[...right].reverse().map((t) => -t), 0, ...right],
    ys,
    end,
    hw,
    nose: (y) => mix(y, (r) => r.u),
    sideT: (u, y) => {
      if (u >= SIDE_U) return 2 + u - SIDE_U;
      const e = edge(y);
      if (u >= e) return 1 + (u - e) / (SIDE_U - e);
      for (let i = 8; i > 0; i--) {
        const a = mix(y, (r) => r.u + r.d[i - 1]!);
        const b = mix(y, (r) => r.u + r.d[i]!);
        if (u >= a && b > a) return FRONT_T[i - 1]! + ((FRONT_T[i]! - FRONT_T[i - 1]!) * (u - a)) / (b - a);
      }
      return 0;
    },
    at: (t, y): Vec3 => {
      const a = Math.abs(t);
      const s = t < 0 ? -1 : 1;
      if (a <= 1) {
        let i = 0;
        while (i < 7 && a > FRONT_T[i + 1]!) i++;
        const f = (a - FRONT_T[i]!) / (FRONT_T[i + 1]! - FRONT_T[i]!);
        const u = mix(y, (r) => r.u + r.d[i]! + (r.d[i + 1]! - r.d[i]!) * f);
        return [ox - u, y, s * mix(y, (r) => r.z[i]! + (r.z[i + 1]! - r.z[i]!) * f)];
      }
      if (a <= 2) return [ox - (edge(y) + (a - 1) * (from(y) - edge(y))), y, s * hw(y)];
      const [u, z] = flank(Math.max(SIDE_U + a - 2, edge(y)), y);
      return [ox - u, y, s * z];
    },
  };
}
