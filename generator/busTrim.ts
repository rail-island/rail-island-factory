// Small shapes laid on a bus's curved ends and sides, shared by mbO305.ts and enviro400.ts
// (docs/models/recognisable-buses.md). Outlines on an end are [lat, y] (lat the viewer's right
// positive), on a side [u, y] (u metres from the nose).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { CabNose, NoseLayer, NoseQuery, Pt } from "./cabNose.ts";
import { sidePoint, sideSlab } from "./busKit.ts";
import type { CityCtx } from "./cityBuses.ts";
import { disc, patch, rounded, toU } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

export const rect = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** A convex outline on an end's skin. */
export const lay = (m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], proud: number): void => patch(m, n, mat, toU(n, pts), proud);

export const bar = (m: MeshBuilder, n: CabNose, mat: string, lat: readonly [number, number], y: readonly [number, number], proud: number): void =>
  lay(m, n, mat, [[lat[0], y[0]], [lat[1], y[0]], [lat[1], y[1]], [lat[0], y[1]]], proud);

/** A seam `w` wide along points on an end. */
export function seam(m: MeshBuilder, n: CabNose, pts: readonly Pt[], w = 0.012, mat = "seam", proud = 0.003): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ox, oy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    lay(m, n, mat, [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]], proud);
  }
}

/** Paint on an end between two edges given by |lat|, [|lat|, y]. */
export const between = (name: string, mat: string, lo: Pt[], hi: Pt[], half: number): NoseLayer => {
  const ys = [...lo, ...hi].map((p) => p[1]);
  return { name, mat, where: { face: true, y: [Math.min(...ys), Math.max(...ys)] }, inside: (q: NoseQuery) => { const a = Math.abs(q.lat); return Math.abs(q.u) < 2 && a <= half && q.y >= edgeAt(lo, a) && q.y <= edgeAt(hi, a); } };
};

/** A round lamp nearly flush with an end's skin: its bezel, and the lens on it. */
export function roundLamp(n: CabNose, lat: number, y: number, r: number, lens: string, bezel = "chrome", sides = 10, proud = 0.018, of = 0.8): void {
  n.plate(bezel, lat, y, disc(r, sides), proud, proud + 0.02);
  const f = n.frameAt(lat, y);
  const p = disc(r * of, sides).map(([a, b]): Vec3 => [0, 1, 2].map((k) => f.p[k]! + f.n[k]! * (proud + 0.005) + f.t[k]! * a + f.b[k]! * b) as Vec3);
  n.m.facets(lens, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), f.n);
}

/** The face's u at `s` metres along its skin from the centre line (signed) at height y. */
export function alongU(n: CabNose, s: number, y: number): number {
  const a = Math.abs(s);
  let [at, p] = [0, n.at(0, y).p];
  for (let i = 1; i <= 80; i++) {
    const q = n.at((i / 80) * 4, y).p;
    const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
    if (at + l >= a) return Math.sign(s) * ((i - 1 + (a - at) / l) / 80) * 4;
    [at, p] = [at + l, q];
  }
  return Math.sign(s) * 4;
}

/** A convex outline given in metres along the skin from the centre line, so that it may run round a corner. */
export const wrap = (m: MeshBuilder, n: CabNose, mat: string, pts: readonly Pt[], proud: number): void => patch(m, n, mat, pts.map(([s, y]): Pt => [alongU(n, s, y), y]), proud);

/** A strip along side `sd`. */
export const strip = (c: CityCtx, group: string, mat: string, sd: number, u: readonly [number, number], y: readonly [number, number], proud: number): void =>
  c.d.fit(group, c.x((u[0] + u[1]) / 2), () => sideSlab(c.m(), mat, c.frame, sd, c.x(u[1]), c.x(u[0]), y[0], y[1], proud));

/** Paint on side `sd`: a convex outline within one plane of it; noted for the distant model with `far`. */
export function shape(c: CityCtx, group: string, mat: string, sd: number, pts: readonly Pt[], proud: number, far = false): void {
  const at = pts.map(([u, y]): Pt => [c.x(u), y]);
  if (far) c.d.sideShape(sd, mat, at);
  c.d.fit(group, at.reduce((s, p) => s + p[0], 0) / at.length, () => {
    const p = at.map(([x, y]) => sidePoint(c.frame, sd, x, y, proud));
    c.m().facets(mat, p.slice(1, -1).flatMap((q, i): Vec3[] => [p[0]!, q, p[i + 2]!]), [0, 0, sd]);
  });
}

/** A framed side window with corners of its own, radii along and up from the front lower corner round (front lower, rear lower, rear upper, front upper). */
export function sideWindow(c: CityCtx, sd: number, u: readonly [number, number], y: readonly [number, number], ru: readonly [number, number, number, number], ry: readonly [number, number, number, number], frame = 0.035, k = 3): void {
  c.d.lod.glass.push({ s: sd, x: [c.x(u[1]), c.x(u[0])], y: [y[0], y[1]] });
  // no radius: a plain rectangle
  const outline = (g: number): Pt[] => (k > 0 ? rounded(u, y, ru, ry, k, [g, g]) : [[u[0] - g, y[0] - g], [u[1] + g, y[0] - g], [u[1] + g, y[1] + g], [u[0] - g, y[1] + g]]);
  const group = sd > 0 ? "right windows" : "left windows";
  shape(c, group, "frame", sd, outline(frame), 0.007);
  shape(c, group, "glass", sd, outline(0), 0.011);
}

/** Lettering on side `sd` centred on u, its foot at y. */
export function sideText(c: CityCtx, mat: string, text: string, sd: number, u: number, y: number, h: number, proud: number): void {
  const [w, gap] = [h * 0.6, h * 0.18];
  const half = strokeWidth(text, w, gap) / 2;
  c.d.fit("lettering", c.x(u), () => c.m().facets(mat, strokeText(text, -half, y, h, w, gap, false, h * 0.17).map(([a, b]): Vec3 => sidePoint(c.frame, sd, c.x(u) + sd * a, b, proud)), [0, 0, sd]));
}
