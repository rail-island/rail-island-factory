// The "nez casse", Paul Arzens's broken nose of the French electrics and diesels, as one skin.
//
// The technique (any engine of the family passes its own numbers): the body is a stack of horizontal
// outlines, every one with the same number of points, joined row by row. An outline runs from the nose's
// middle along its face, round its corner, back along its flank to the cab front, out along that and round
// the cab's corner to the wall. Up to the crease the nose is as wide as the body, so its flank lies in the
// wall and the cab's points lie on the wall too. Over the crease the flank draws in and the cab's corner
// comes out behind it; over the nose's top the nose's points have run back into the cab front. So the
// crease, the shelf under the windscreens and the shoulder between nose and cab come from the tables alone,
// with no seam to close and nothing standing inside anything else.
//
// Both faces are shallow wedges in plan: a point |z| off the middle stands back by `rake * |z|`.
// Metres over the rail and from the middle of the engine; the two ends are alike.

import type { MeshBuilder, Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, type Place } from "./czElectricKit.ts";

/** One height of the nose: y, how far its middle reaches, half its width, its corner's radius in plan. */
export type NoseRow = readonly [y: number, tip: number, half: number, radius: number];
type Table = ReadonlyArray<readonly [number, number]>;

export interface NezCasse {
  /** Half the body's width, and where the cab's corner ends and the plain wall begins. */
  wall: number;
  wallEnd: number;
  /** The nose from its foot to the edge of its top, bottom first. The crease is where `tip` is greatest. */
  nose: readonly NoseRow[];
  noseRake: number;
  /** The cab front's middle [y, x] from the nose's foot to the cab's head, and where the front ends in z. */
  cab: Table;
  cabRake: number;
  cabEdge: number;
  /** Where the nose's top meets the cab front. */
  shelf: number;
  /** The cab's corner: [share of the way out to the wall, share of the way back to `wallEnd`]. */
  cabCorner: Table;
}

/** Paint by height: [from, to, material], bottom first. */
export type NezBand = readonly [number, number, string];
export interface NezPaint { nose: readonly NezBand[]; cab: readonly NezBand[]; wall: readonly NezBand[] }

/** The cab front and its corner at height y, z off the middle. */
export function cabX(n: NezCasse, y: number, z: number): number {
  const edge = lerpTable(n.cab, y) - n.cabRake * Math.min(z, n.cabEdge);
  if (z <= n.cabEdge) return edge;
  return edge + (n.wallEnd - edge) * lerpTable(n.cabCorner, (z - n.cabEdge) / (n.wall - n.cabEdge));
}

const ARC = [0, 30, 60, 90];
/** The nose's points in an outline (its middle, the corner's four, its flank's end); the cab's follow. */
export const NOSE_POINTS = 6;

/** Half the outline at height y from the nose's middle to the wall: [x, z]. */
export function nezCasseOutline(n: NezCasse, y: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const last = n.nose[n.nose.length - 1]!;
  let half = n.cabEdge;
  if (y <= last[0] + 1e-9) {
    const at = (k: 1 | 2 | 3): number => lerpTable(n.nose.map((r): [number, number] => [r[0], r[k]]), y);
    const tip = at(1), r = at(3);
    half = at(2);
    const flat = half - r;
    out.push([tip, 0]);
    for (const a of ARC) {
      const t = (a * Math.PI) / 180;
      out.push([tip - n.noseRake * flat - r * (1 - Math.cos(t)), flat + r * Math.sin(t)]);
    }
    out.push([cabX(n, y, half), half]);
  } else {
    // over the nose's top its points lie spread along the cab front
    const flat = (last[2] - last[3]) / last[2];
    out.push([lerpTable(n.cab, y), 0]);
    for (const a of ARC) {
      const z = n.cabEdge * (flat + (1 - flat) * 0.9 * Math.sin((a * Math.PI) / 180));
      out.push([cabX(n, y, z), z]);
    }
    out.push([cabX(n, y, half), half]);
  }
  for (const [s] of n.cabCorner) if (s > 0) {
    const z = half + (n.wall - half) * s;
    out.push([cabX(n, y, z), z]);
  }
  return out;
}

const bandAt = (bands: readonly NezBand[], y: number): string => {
  for (const b of bands) if (y >= b[0] && y < b[1]) return b[2];
  throw new Error(`no paint at ${y}`);
};

/** The skin from the nose's foot to the cab's head at both ends, with the walls between them. */
export function nezCasseSkin(m: MeshBuilder, n: NezCasse, p: NezPaint): void {
  const y0 = n.nose[0]![0], y1 = n.cab[n.cab.length - 1]![0];
  const marks = [...n.nose.map((r) => r[0]), n.shelf, ...n.cab.map((r) => r[0]), ...[...p.nose, ...p.cab, ...p.wall].flatMap((b) => [b[0], b[1]])];
  const ys = [...new Set(marks)].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (const e of [-1, 1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      for (let i = 1; i < ys.length; i++) {
        const [ya, yb] = [ys[i - 1]!, ys[i]!], ym = (ya + yb) / 2;
        const lo = nezCasseOutline(n, ya), hi = nezCasseOutline(n, yb);
        // outward everywhere: ahead, aside, and up over the nose's top
        const up = ya >= n.nose[n.nose.length - 1]![0] - 1e-9 && yb <= n.shelf + 1e-9 ? 4 : 0.2;
        for (let k = 1; k < lo.length; k++) {
          const nose = k < NOSE_POINTS && ym < n.shelf, mat = bandAt(nose ? p.nose : p.cab, ym);
          for (const s of [-1, 1]) {
            const v = (q: [number, number], y: number): Vec3 => [e * q[0], y, s * q[1]];
            const a = v(lo[k - 1]!, ya), b = v(lo[k]!, ya), c = v(hi[k]!, yb), d = v(hi[k - 1]!, yb);
            const run = Math.hypot(b[0] - a[0] + c[0] - d[0], b[2] - a[2] + c[2] - d[2]);
            if (run < 1e-6) continue;
            const dx = Math.abs(a[0] - b[0] + d[0] - c[0]) / run, dz = Math.abs(b[2] - a[2] + c[2] - d[2]) / run;
            m.scope(nose ? "nose" : "cab", () => m.facets(mat, [a, b, c, a, c, d], [e * dz, up, s * (dx + 0.02)]));
          }
        }
      }
      m.scope("nose", () => {
        const q = nezCasseOutline(n, y0), foot: Vec3[] = [];
        const ring: Vec3[] = [...[...q].reverse().map(([x, z]): Vec3 => [e * x, y0, -z]), ...q.slice(1).map(([x, z]): Vec3 => [e * x, y0, z])];
        for (let k = 2; k < ring.length; k++) foot.push(ring[0]!, ring[k - 1]!, ring[k]!);
        m.facets("underframe", foot, [0, -1, 0]);
      });
    });
  m.scope("walls", () => {
    for (let i = 1; i < ys.length; i++) {
      const [ya, yb] = [ys[i - 1]!, ys[i]!], x = n.wallEnd;
      for (const s of [-1, 1]) {
        const z = s * n.wall;
        m.facets(bandAt(p.wall, (ya + yb) / 2), [[-x, ya, z], [x, ya, z], [x, yb, z], [-x, ya, z], [x, yb, z], [-x, yb, z]], [0, 0, s]);
      }
    }
  });
}

/** A place on the nose's face at end e, (z, y) and d ahead of the skin. */
export function onNose(n: NezCasse, e: number): Place {
  return (z, y, d) => {
    const q = nezCasseOutline(n, y), a = Math.abs(z);
    let k = 1;
    while (k < NOSE_POINTS - 2 && q[k]![1] < a) k++;
    const [p0, p1] = [q[k - 1]!, q[k]!], w = p1[1] - p0[1];
    return [e * (p0[0] + (w > 1e-9 ? ((p1[0] - p0[0]) * (a - p0[1])) / w : 0) + d), y, z];
  };
}
/** A place on the cab front over the nose, (z, y) and d ahead of it. */
export const onCab = (n: NezCasse, e: number): Place => (z, y, d) => [e * (cabX(n, y, Math.abs(z)) + d), y, z];

/** The nose's own folds between its middle and its corner at height y, both ways: where paint across it must break. */
export function noseFolds(n: NezCasse, y: number): number[] {
  return nezCasseOutline(n, y).slice(0, NOSE_POINTS - 1).flatMap(([, z]) => (z > 1e-9 ? [-z, z] : [0])).sort((a, b) => a - b);
}

function clip(q: Ring, axis: 0 | 1, at: number, keep: 1 | -1): Ring {
  const out: Ring = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i]!, b = q[(i + 1) % q.length]!, da = keep * (a[axis] - at), db = keep * (b[axis] - at);
    if (da >= -1e-9) out.push(a);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** Convex outlines (z, y) laid as paint d off the nose, broken at its folds and rows. */
export function nosePaint(m: MeshBuilder, mat: string, n: NezCasse, e: number, polys: readonly Ring[], d: number): void {
  const at = onNose(n, e), pts: Vec3[] = [];
  for (const poly of polys) {
    const ys = poly.map((p) => p[1]), [lo, hi] = [Math.min(...ys), Math.max(...ys)];
    const rows = [lo, ...n.nose.map((r) => r[0]).filter((y) => y > lo + 1e-6 && y < hi - 1e-6), hi];
    for (let i = 1; i < rows.length; i++) {
      const strip = clip(clip(poly, 1, rows[i - 1]!, 1), 1, rows[i]!, -1), folds = [-9, ...noseFolds(n, (rows[i - 1]! + rows[i]!) / 2), 9];
      for (let k = 1; k < folds.length; k++) {
        const q = clip(clip(strip, 0, folds[k - 1]!, 1), 0, folds[k]!, -1);
        for (let j = 2; j < q.length; j++) pts.push(at(q[0]![0], q[0]![1], d), at(q[j - 1]![0], q[j - 1]![1], d), at(q[j]![0], q[j]![1], d));
      }
    }
  }
  m.facets(mat, pts.length ? pts : [], [e, 0, 0]);
}
