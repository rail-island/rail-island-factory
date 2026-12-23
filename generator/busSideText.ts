// Paint and lettering laid on a kit bus's shell along its bent sides, for the buses drawn in their own
// shapes (exquiCity.ts, biarticulado.ts). u is metres from the nose, y metres above the road.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./cabNose.ts";
import type { CityCtx } from "./cityBuses.ts";
import { halfWidth } from "./busBody.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** A convex outline [u, y] on side `s`, within one straight piece of the section, `proud` off it. */
export function onPiece(c: CityCtx, s: number, mat: string, pts: readonly Pt[], proud: number): void {
  const z = (y: number): number => halfWidth(c.frame.section, y);
  const ys = pts.map((p) => p[1]);
  const [a, b] = [Math.min(...ys), Math.max(...ys)];
  const lean = b > a ? (z(a) - z(b)) / (b - a) : 0;
  const k = 1 / Math.hypot(1, lean);
  const p = pts.map(([u, y]): Vec3 => [c.x(u), y + proud * lean * k, s * (z(y) + proud * k)]);
  c.m().facets(mat, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, lean, s]);
  // walled down into the shell round its edge
  const mid = p.reduce((m, q): Vec3 => [m[0] + q[0] / p.length, m[1] + q[1] / p.length, 0], [0, 0, 0] as Vec3);
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length]!;
    const [ql, rl] = [q, r].map((v): Vec3 => [v[0], v[1], v[2] - s * (proud + 0.004)]) as [Vec3, Vec3];
    const out = [r[1] - q[1], q[0] - r[0]] as const;
    const sign = out[0] * ((q[0] + r[0]) / 2 - mid[0]) + out[1] * ((q[1] + r[1]) / 2 - mid[1]) < 0 ? -1 : 1;
    c.m().facets(mat, [q, r, rl, q, rl, ql], [out[0] * sign, out[1] * sign, 0]);
  });
}

/** The part of a convex polygon [a, y] at or over y0 (`k` 1), or at or under it (-1). */
export function clip(poly: readonly Pt[], y0: number, k: 1 | -1): Pt[] {
  return poly.flatMap((p, i): Pt[] => {
    const q = poly[(i + 1) % poly.length]!;
    const [a, b] = [k * (p[1] - y0), k * (q[1] - y0)];
    const cut: Pt[] = a * b < 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), y0]] : [];
    return a >= 0 ? [p, ...cut] : cut;
  });
}

/** Lettering in `mat` along side `s` centred on `mid`, read from outside, its foot at y, `w` a letter's width; cut where the section bends, so that it lies on the shell. */
export function sideText(c: CityCtx, s: number, mat: string, text: string, mid: number, y: number, h: number, w: number, proud: number, bold = 0.18): void {
  const gap = w * 0.3;
  const pts = strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, h * bold);
  const bends = [...new Set(c.frame.section.map((p) => p[1]))].filter((v) => v > y && v < y + h).sort((a, b) => a - b);
  const edges = [y - h, ...bends, y + 2 * h];
  for (let i = 0; i + 1 < edges.length; i++) {
    const tris: Vec3[] = [];
    for (let t = 0; t < pts.length; t += 3) {
      const p = clip(clip(pts.slice(t, t + 3).map(([a, v]): Pt => [a!, v!]), edges[i]!, 1), edges[i + 1]!, -1)
        .map(([a, v]): Vec3 => [c.x(mid) + s * a, v, s * (halfWidth(c.frame.section, v) + proud)]);
      for (let k = 1; k + 1 < p.length; k++) tris.push(p[0]!, p[k]!, p[k + 1]!);
    }
    if (tris.length) c.m().facets(mat, tris, [0, 0.3, s]);
  }
}
