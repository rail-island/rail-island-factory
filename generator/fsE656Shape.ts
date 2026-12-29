// The measured shape of the FS E.656 "Caimano" (fsE656.ts): every length here comes from cameras fitted to
// the photographs of E656 590 and E656 569 in assets/fs-e656 (root mean square 1.7 px of 1,280) on the published
// 18.29 m over the buffers, 3.0 m width, 5.2 m between bogie centres and 2.85 m bogie wheelbase
// (docs/models/fs-e656.md, "Measurements"). Metres, the front half: its cab at +x, the joint at x = 0,
// +y up, +z right, the rail's top at y = 0. The rear half is the same turned about the joint.

import type { Vec3 } from "./meshCore.ts";
import type { Ring } from "./meshBuilder.ts";
import type { Place } from "./czElectricKit.ts";

export type Table = ReadonlyArray<readonly [number, number]>;
/** Half the length over the buffers, the buffers' height and distance from the middle. */
export const BUFFER = { x: 9.145, y: 1.04, z: 0.875 } as const;
/** The body's inner end, the half width, where the cab starts to taper and by how much a metre. */
export const INNER = 0.18, W = 1.5, TAPER = 6.54, SLOPE = 0.189;
/** The machine room's foot, the cab's foot at the face, where the slanting foot between them starts and ends. */
export const SILL = 1.145, FOOT = 0.9, SLANT = [TAPER, 8.05] as const;
/** The beam's upper edge, the face's fold, the roof's edge. */
export const STEP = 1.445, FOLD = 2.491, EDGE = 3.527;
/** The face [y, x]: the beam, leaning out to the fold, back over the screens. */
export const FACE: Table = [[FOOT, 8.49], [STEP, 8.549], [FOLD, 8.793], [EDGE, 8.52]];
/** The bevel between face and side: back along the car, and in across it. */
export const BEVEL = 0.045;
/** The roof's rings: height and how far each stands inside the edge. */
export const ROOF: Table = [[EDGE, 0], [3.63, 0.07], [3.71, 0.2], [3.77, 0.45], [3.8, 0.8]];
export const CROWN = 3.8;
/** The bogies' centres, half the wheelbase, the wheel's radius. */
export const PIVOT = 5.2, HALF_BASE = 1.425, WHEEL_R = 0.625;

/** A [y, value] table read at y, held past its ends. */
export function at(t: Table, y: number): number {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1]!, b = t[i]!;
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t[t.length - 1]![1];
}
/** The half width at x: the cab narrows to its face. */
export const wide = (x: number): number => W - Math.max(0, x - TAPER) * SLOPE;
/** Where the side meets the bevel at height y. */
export const sideEnd = (y: number): number => at(FACE, y) - BEVEL;
/** The body's foot at x. */
export const footAt = (x: number): number => (x <= SLANT[0] ? SILL : x >= SLANT[1] ? FOOT : SILL + ((x - SLANT[0]) / (SLANT[1] - SLANT[0])) * (FOOT - SILL));

/** The point d off the face; u is the viewer's right, so -z. */
export const onFace: Place = (u, y, d) => [at(FACE, y) + d, y, -u];
/** The point d off side s (+1 right). */
export const onSide = (s: number): Place => (x, y, d) => [x, y, s * (wide(x) + d)];
/** Side s read by a viewer standing beside it: u to their right from the point x0. */
export const readSide = (s: number, x0: number): Place => (u, y, d) => onSide(s)(x0 + s * u, y, d);

export const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3[] => [a, b, c, a, c, d];
/** A convex outline as triangles. */
export function fan<T>(p: readonly T[]): T[] {
  const out: T[] = [];
  for (let i = 1; i + 1 < p.length; i++) out.push(p[0]!, p[i]!, p[i + 1]!);
  return out;
}
/** An outline mirrored in u, wound the same way. */
export const mirror = (q: Ring): Ring => q.map(([u, y]): [number, number] => [-u, y]).reverse();
