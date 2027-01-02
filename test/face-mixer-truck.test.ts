// The concrete mixer truck's recognisable features: a MAN TGS 32.430 8x4 (generator/manTgsMixer.ts,
// generator/manTgsCab.ts, docs/models/trucks.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { mixerTruck, mixerTruckLod } from "../generator/manTgsMixer";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(mixerTruck());

/** What is met first at (a, b) looking along axis `n` from its positive end: the material and its coordinate. */
function first(n: 0 | 2, a: number, b: number): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : [0, 1];
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v;
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const ahead = (z: number, y: number) => first(0, z, y);
const points = (mat: string) => all.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the concrete mixer truck", () => {
  it("rakes its windscreen and rounds it into the corners", () => {
    expect(ahead(0.1, 2.3).material).toBe("glass");
    expect(ahead(0.1, 2.3).at - ahead(0.1, 2.85).at).toBeGreaterThan(0.07);
    expect(ahead(0, 2.5).at - ahead(-0.92, 2.5).at).toBeGreaterThan(0.05);
  });

  it("steps its side window's sill down towards the mirror", () => {
    const pane = all.filter((t) => t.material === "glass" && t.p.every((p) => p[2] > 1.02 && p[0] < 4.5)).flatMap((t) => t.p);
    const sill = (x0: number, x1: number): number => Math.min(...pane.filter((p) => p[0] > x0 && p[0] < x1).map((p) => p[1]));
    expect(sill(3.4, 3.8) - sill(4.0, 4.4)).toBeGreaterThan(0.1);
  });

  it("carries tall black mirrors out beyond the cab on both sides", () => {
    for (const s of [-1, 1]) {
      const housing = points("trim").filter((p) => p[2] * s > 1.3 && p[1] > 1.9);
      expect(Math.max(...housing.map((p) => p[1])) - Math.min(...housing.map((p) => p[1]))).toBeGreaterThan(0.55);
      expect(Math.max(...housing.map((p) => p[2] * s))).toBeGreaterThan(1.45);
    }
  });

  it("wraps its lamps round the bumper's corners beside a grille that narrows downwards", () => {
    for (const s of [-1, 1]) {
      const lamp = points("lampHead").filter((p) => p[2] * s > 0);
      expect(Math.max(...lamp.map((p) => p[0])) - Math.min(...lamp.map((p) => p[0]))).toBeGreaterThan(0.04);
    }
    const dark = (y: number): number => { let z = 0; while (z < 1.2 && ahead(z, y).material !== "cab") z += 0.01; return z; };
    expect(dark(1.62)).toBeGreaterThan(dark(1.33) + 0.08);
  });

  it("turns a fat, blunt drum up towards its hopper", () => {
    const drum = points("body").filter((p) => p[0] < 1.3 && p[0] > -2 && p[1] > 1.4);
    const top = (x: number, w: number): number => Math.max(...drum.filter((p) => Math.abs(p[0] - x) < w).map((p) => p[1]));
    const half = Math.max(...drum.filter((p) => p[0] > -0.8 && p[0] < 0.4).map((p) => p[2]));
    expect(half).toBeGreaterThan(1.15);
    // most of the girth is reached within half a metre of the front end
    expect(Math.max(...drum.filter((p) => p[0] > 0.7 && p[0] < 1.3).map((p) => p[2]))).toBeGreaterThan(0.8 * half);
    expect(top(-1.8, 0.3)).toBeGreaterThan(top(0.9, 0.3));
    expect(Math.max(...points("rubber").map((p) => p[1]))).toBeCloseTo(3.88, 1);
  });

  it("stays in budget without flicker, near and far", () => {
    const [m, lod] = [mixerTruck(), mixerTruckLod()];
    for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
  });
});
