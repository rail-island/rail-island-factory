// A building's superlod (docs/models/lod.md, "Superlod"): the simplest stand-in
// the game draws before the building's LOD is built - a convex ground polygon
// extruded to the height of the main mass, in one colour. Measured on the
// design's own LOD, for its defaults and for each of its city size presets, and
// written into the building's meta entry.

import type { MaterialSpec } from "./meshCore.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";

/**
 * One superlod: the ground polygon (x, z; convex, counter-clockwise seen from
 * above as a Ring is, centred in plan on the LOD's bounding box), the height of
 * the main mass above the LOD's floor, and the wall colour (sRGB hex).
 */
export interface Superlod {
  polygon: Array<[number, number]>;
  height: number;
  color: string;
}

/** A building's superlods: its defaults', and one per city size preset (`game.city.variants` with params). */
export interface SuperlodSet {
  default: Superlod;
  variants?: Array<{ params: ParamValues } & Superlod>;
}

/** The most points a superlod polygon keeps. */
export const SUPERLOD_MAX_POINTS = 12;
/** The share of the covered footprint the main mass reaches at least: a spire or a mast covers less. */
export const SUPERLOD_HEIGHT_PERCENTILE = 0.85;
/** Cells along the longer side of the footprint grid the height is sampled on. */
const GRID = 32;

type Groups = Map<string, { pos: number[] }>;

/**
 * The builder's triangles per material and its palette. Read through the
 * protected fields rather than a new accessor: meshCore.ts is bundled into every
 * model's JS module, so a method there would rewrite them all.
 */
function trianglesOf(model: MeshBuilder): { groups: Groups; palette: Record<string, MaterialSpec> } {
  const m = model as unknown as { groups: Groups; palette: Record<string, MaterialSpec> };
  return { groups: m.groups, palette: m.palette };
}

const r2 = (n: number): number => Math.round(n * 100) / 100 + 0;

/** The convex hull of points (x, z), counter-clockwise seen from above (+y): Andrew's monotone chain. */
export function convexHull(points: ReadonlyArray<readonly [number, number]>): Array<[number, number]> {
  const pts = [...new Map(points.map((p) => [`${p[0]},${p[1]}`, [p[0], p[1]] as [number, number]])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  // seen from above with x right and z down the screen, counter-clockwise is a negative cross in (x, z)
  const cross = (o: readonly number[], a: readonly number[], b: readonly number[]): number => (a[0]! - o[0]!) * (b[1]! - o[1]!) - (a[1]! - o[1]!) * (b[0]! - o[0]!);
  const lower: Array<[number, number]> = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) >= 0) lower.pop();
    lower.push(p);
  }
  const upper: Array<[number, number]> = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) >= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** A polygon's area (unsigned). */
export function polygonArea(poly: ReadonlyArray<readonly [number, number]>): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}

/**
 * A convex polygon cut down to at most `max` points: the point whose removal
 * loses the least area goes first (the polygon stays convex, inside the hull).
 */
export function simplifyConvex(poly: ReadonlyArray<readonly [number, number]>, max = SUPERLOD_MAX_POINTS): Array<[number, number]> {
  const out = poly.map((p) => [p[0], p[1]] as [number, number]);
  while (out.length > max) {
    let best = 0;
    let loss = Infinity;
    for (let i = 0; i < out.length; i++) {
      const tri = [out[(i + out.length - 1) % out.length]!, out[i]!, out[(i + 1) % out.length]!];
      const a = polygonArea(tri);
      if (a < loss) {
        loss = a;
        best = i;
      }
    }
    out.splice(best, 1);
  }
  return out;
}

/** The superlod of one built LOD. Throws for an empty model. */
export function superlodOf(model: MeshBuilder): Superlod {
  const { groups, palette } = trianglesOf(model);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, floor = Infinity;
  const points: Array<[number, number]> = [];
  for (const g of groups.values()) {
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i]!, y = g.pos[i + 1]!, z = g.pos[i + 2]!;
      points.push([r2(x), r2(z)]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      if (y < floor) floor = y;
    }
  }
  if (!points.length) throw new Error("superlod of an empty model");

  // the wall colour: the material with the most wall area (faces standing within 60 degrees of upright)
  const wallArea = new Map<string, number>();
  // the top surface: the highest point over each cell of a grid on the footprint
  const span = Math.max(maxX - minX, maxZ - minZ, 1e-6);
  const cell = span / GRID;
  const nx = Math.max(1, Math.ceil((maxX - minX) / cell));
  const nz = Math.max(1, Math.ceil((maxZ - minZ) / cell));
  const top = new Float64Array(nx * nz).fill(-Infinity);
  for (const [mat, g] of [...groups.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    for (let t = 0; t < g.pos.length; t += 9) {
      const a = [g.pos[t]!, g.pos[t + 1]!, g.pos[t + 2]!];
      const b = [g.pos[t + 3]!, g.pos[t + 4]!, g.pos[t + 5]!];
      const c = [g.pos[t + 6]!, g.pos[t + 7]!, g.pos[t + 8]!];
      const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
      const v = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
      const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const len = Math.hypot(n[0]!, n[1]!, n[2]!);
      if (len === 0) continue;
      const area = len / 2;
      const ny = n[1]! / len;
      if (Math.abs(ny) < 0.5) wallArea.set(mat, (wallArea.get(mat) ?? 0) + area);
      // every triangle's height over the cells whose centres its plan covers
      const det = u[0]! * v[2]! - u[2]! * v[0]!;
      if (Math.abs(det) < 1e-12) continue;
      const lo = (k: number, o: number): number => Math.max(0, Math.floor((Math.min(a[k]!, b[k]!, c[k]!) - o) / cell));
      const hi = (k: number, o: number, s: number): number => Math.min(s - 1, Math.floor((Math.max(a[k]!, b[k]!, c[k]!) - o) / cell));
      for (let i = lo(0, minX); i <= hi(0, minX, nx); i++) {
        for (let j = lo(2, minZ); j <= hi(2, minZ, nz); j++) {
          const px = minX + (i + 0.5) * cell - a[0]!;
          const pz = minZ + (j + 0.5) * cell - a[2]!;
          const s = (px * v[2]! - pz * v[0]!) / det;
          const w = (u[0]! * pz - u[2]! * px) / det;
          if (s < -1e-9 || w < -1e-9 || s + w > 1 + 1e-9) continue;
          const y = a[1]! + s * u[1]! + w * v[1]!;
          if (y > top[i * nz + j]!) top[i * nz + j] = y;
        }
      }
    }
  }
  const heights = [...top].filter((h) => h > -Infinity).map((h) => h - floor).sort((p, q) => p - q);
  const height = heights.length ? heights[Math.min(heights.length - 1, Math.floor(heights.length * SUPERLOD_HEIGHT_PERCENTILE))]! : 0;
  let wall = "";
  let most = -1;
  for (const [mat, area] of [...wallArea.entries()].sort((p, q) => (p[0] < q[0] ? -1 : 1))) {
    if (area > most) {
      most = area;
      wall = mat;
    }
  }
  const color = (palette[wall]?.color ?? "#c9c4bb").toLowerCase();
  // centred in plan on the LOD's bounds, as the game anchors a building on its plot
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const polygon = simplifyConvex(convexHull(points)).map(([x, z]) => [r2(x - cx), r2(z - cz)] as [number, number]);
  return { polygon, height: r2(height), color };
}

/**
 * A building's superlods: its defaults' LOD and the LOD of each city size preset
 * the export lists (`presets`, the `params` of `game.city.variants`).
 */
export function superlodSet(design: ProceduralDesign, presets: readonly ParamValues[] = []): SuperlodSet {
  const variants = presets.filter((p) => Object.keys(p).length).map((params) => ({ params: { ...params }, ...superlodOf(design.buildLod(params)) }));
  return { default: superlodOf(design.buildLod()), ...(variants.length ? { variants } : {}) };
}
