// What the streamlined CSD 386.001 (csd386.ts) and its tender (csd386Tender.ts) share: the
// section of the skirt that runs from one to the other, and the sheets drawn on it.

import { fitParts, lodPolygon, LOD_PALETTE } from "./lodKit.ts";
import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { STEAM_PALETTE, type Pt, type Steam } from "./steamParts.ts";

export type Table = readonly Pt[];
/** Linear interpolation in a table of (height, value). */
export const at = (t: Table, y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [a, b] = [t[i - 1]!, t[i]!];
    if (y <= b[0]) return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  }
  return t.at(-1)![1];
};

/** The ledge between the skirt and the casing. */
export const LEDGE = 2.36;
export const HALF = 1.525;
/** The skirt's flank, rounded in at its foot: (height, out). Engine and tender share it. */
export const FLANK: Table = [[0.26, 1.2], [0.42, 1.39], [0.62, 1.49], [0.86, HALF], [1.17, HALF], [1.6, HALF], [2.0, HALF], [LEDGE, HALF]];
/** A sheet through the source points a, b, c, d on side s (z outward), seen from `n`. */
export function quad(t: Steam, mt: string, s: number, p: readonly Vec3[], n: Vec3): void {
  const [a, b, c, d] = p.map(([x, y, z]): Vec3 => [t.X(x), y, s * z]) as [Vec3, Vec3, Vec3, Vec3];
  t.m.facets(mt, [a, b, c, a, c, d], [n[0], n[1], s * n[2]]);
}

/** A strip of a side between two heights: its ends by height, its flank from `table`, split at the table's bends. */
export function strip(t: Steam, mt: string, s: number, table: Table, y0: number, y1: number, x0: (y: number) => number, x1: (y: number) => number): void {
  const ys = [y0, ...table.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const [za, zb] = [at(table, a), at(table, b)];
    quad(t, mt, s, [[x0(a), a, za], [x1(a), a, za], [x1(b), b, zb], [x0(b), b, zb]], [0, za - zb, b - a]);
  }
}

/** How thick the skirt's sheet is drawn. */
export const SHEET = 0.035;

/** The dark back of a side's sheet between two heights and two stations, with its foot and its ends. */
export function back(t: Steam, s: number, table: Table, y0: number, y1: number, x0: number, x1: number): void {
  const ys = [y0, ...table.map((p) => p[0]).filter((y) => y > y0 + 1e-6 && y < y1 - 1e-6), y1];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [a, b] = [ys[i]!, ys[i + 1]!];
    const [za, zb] = [at(table, a), at(table, b)];
    const [ia, ib] = [za - SHEET, zb - SHEET];
    quad(t, "inside", s, [[x0, a, ia], [x1, a, ia], [x1, b, ib], [x0, b, ib]], [0, zb - za, a - b]);
    for (const [x, d] of [[x0, 1], [x1, -1]] as const) quad(t, "seam", s, [[x, a, za], [x, b, zb], [x, b, ib], [x, a, ia]], [d, 0, 0]);
  }
  const z = at(table, y0);
  quad(t, "seam", s, [[x0, y0, z], [x1, y0, z], [x1, y0, z - SHEET], [x0, y0, z - SHEET]], [0, -1, 0]);
}

/** One convex face of a distant model: its points in source metres on the right side, drawn on both. */
export type Face = [mat: string, points: readonly Vec3[], normal: Vec3];

/** The distant model of a unit `length` long out of faces mirrored to both sides and faces drawn once. */
export function farModel(palette: Record<string, MaterialSpec>, length: number, faces: readonly Face[], once: readonly Face[]): MeshBuilder {
  const place = (m: MeshBuilder, [mat, p, n]: Face, s: number) => lodPolygon(m, mat, p.map(([x, y, z]): Vec3 => [length / 2 - x, y, s * z]), [-n[0], n[1], s * n[2]]);
  return fitParts({ ...STEAM_PALETTE, ...palette, ...LOD_PALETTE }, [
    { draw: (m) => m.scope("body", () => { for (const f of faces) for (const s of [-1, 1]) place(m, f, s); for (const f of once) place(m, f, 1); }) },
  ], 100);
}
