// The pipe the British Railways Mark 1 coach is drawn with (gbMk1CoachEnd.ts, gbMk1CoachBody.ts).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A round pipe through `pts`, mitred at its bends so that no gap opens there, closed at both ends. */
export function tube(m: MeshBuilder, mat: string, r: number, pts: readonly Vec3[], n = 5): void {
  const dirs = pts.slice(1).map((b, i) => unit(sub(b, pts[i]!)));
  const first = dirs[0]!;
  const u = unit(cross(first, Math.abs(first[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(first, u);
  let ring = Array.from({ length: n }, (_, k): Vec3 => {
    const a = (2 * Math.PI * (k + 0.5)) / n;
    const [c, s] = [r * Math.cos(a), r * Math.sin(a)];
    return [pts[0]![0] + u[0] * c + v[0] * s, pts[0]![1] + u[1] * c + v[1] * s, pts[0]![2] + u[2] * c + v[2] * s];
  });
  const close = (q: readonly Vec3[], out: Vec3): void => {
    const t: Vec3[] = [];
    for (let k = 1; k + 1 < q.length; k++) t.push(q[0]!, q[k]!, q[k + 1]!);
    m.facets(mat, t, out);
  };
  close(ring, [-first[0], -first[1], -first[2]]);
  dirs.forEach((d, i) => {
    const next = dirs[i + 1] ?? d;
    const plane: Vec3 = [d[0] + next[0], d[1] + next[1], d[2] + next[2]];
    const end = pts[i + 1]!;
    const far = ring.map((p): Vec3 => { const t = dot(sub(end, p), plane) / dot(d, plane); return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]; });
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const a = pts[i]!;
      const mid: Vec3 = [(ring[k]![0] + ring[j]![0]) / 2 - a[0], (ring[k]![1] + ring[j]![1]) / 2 - a[1], (ring[k]![2] + ring[j]![2]) / 2 - a[2]];
      const along = dot(mid, d);
      m.facets(mat, [ring[k]!, ring[j]!, far[j]!, ring[k]!, far[j]!, far[k]!], [mid[0] - d[0] * along, mid[1] - d[1] * along, mid[2] - d[2] * along]);
    }
    ring = far;
  });
  close(ring, dirs[dirs.length - 1]!);
}
