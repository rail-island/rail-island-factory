// The cistern semi-truck's recognisable features: a MAN TGS 18.480 of the 2020 generation with a
// polished tank semi-trailer (generator/manTgsTanker.ts, generator/manTgs2020Cab.ts, docs/models/trucks.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { cisternSemiTruck, cisternSemiTruckLod } from "../generator/manTgsTanker";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(cisternSemiTruck());

/** The material met first at (z, y) from ahead, and its x. */
function ahead(z: number, y: number): { material: string; at: number } {
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[2] - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (q[1] - p[1]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((z - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (y - p[1])) / den;
    const v = ((q[2] - p[2]) * (y - p[1]) - (z - p[2]) * (q[1] - p[1])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[0] + (q[0] - p[0]) * u + (r[0] - p[0]) * v;
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const points = (mat: string) => all.filter((t) => t.material === mat).flatMap((t) => t.p);
const extent = (v: number[]): number => Math.max(...v) - Math.min(...v);

describe("the cistern semi-truck", () => {
  it("fills the cab's width with a raked screen under a dark visor", () => {
    for (const z of [-0.85, 0.1, 0.85]) expect(ahead(z, 2.3).material).toBe("glass");
    expect(ahead(0.1, 2.2).at - ahead(0.1, 2.65).at).toBeGreaterThan(0.05);
    for (const z of [-0.8, 0.1, 0.8]) expect(ahead(z, 2.84).material).toBe("art2");
  });

  it("has a wide black grille narrowing downwards under a chrome bow, lettered MAN", () => {
    const half = (y: number): number => { let z = 0.02; while (z < 1.2 && ahead(z, y).material !== "cab") z += 0.01; return z; };
    expect(half(1.5)).toBeGreaterThan(0.68);
    expect(half(1.5)).toBeGreaterThan(half(0.85) + 0.1);
    expect(ahead(0.6, 1.4).material).toBe("grille");
    expect(ahead(0.4, 1.6).material).toBe("chrome");
    const letters = new Set<string>();
    for (let z = -0.25; z <= 0.25; z += 0.01) letters.add(ahead(z, 1.35).material);
    expect(letters.size).toBeGreaterThan(1);
  });

  it("wraps large lamps round the bumper's corners", () => {
    for (const s of [-1, 1]) {
      const lamp = points("lampHead").filter((p) => p[2] * s > 0 && p[0] > 7);
      expect(extent(lamp.map((p) => p[2]))).toBeGreaterThan(0.3);
      expect(extent(lamp.map((p) => p[0]))).toBeGreaterThan(0.04);
    }
  });

  it("steps its one side window's sill down, and carries camera arms instead of mirrors", () => {
    const pane = all.filter((t) => t.material === "glass" && t.p.every((p) => p[2] > 1.0)).flatMap((t) => t.p);
    expect(pane.length).toBeGreaterThan(0);
    // one window: nothing glazed behind the door
    expect(Math.min(...pane.map((p) => p[0]))).toBeGreaterThan(6.2);
    expect(extent(pane.map((p) => p[1]))).toBeGreaterThan(0.6);
    for (const s of [-1, 1]) {
      const arm = all.flatMap((t) => t.p).filter((p) => p[0] > 5.4 && p[2] * s > 1.27 && p[1] > 1.6);
      expect(Math.max(...arm.map((p) => p[2] * s))).toBeGreaterThan(1.4);
      expect(extent(arm.map((p) => p[1]))).toBeLessThan(0.3);
    }
  });

  it("tows a round polished tank with a blue-grey head, five dome boxes and a ladder behind", () => {
    const barrel = points("body");
    expect(extent(barrel.map((p) => p[2]))).toBeCloseTo(2.24, 1);
    expect(Math.min(...points("art").map((p) => p[0]))).toBeGreaterThan(3);
    // five lids along the ridge, each 1.15 m long: their ten ends
    const lids = [...new Set(all.flatMap((t) => t.p).filter((p) => p[0] < 4 && p[1] > 3.64).map((p) => Math.round(p[0] * 100)))].sort((a, b) => a - b);
    expect(lids.filter((x, i) => i === 0 || x - lids[i - 1]! > 60).length).toBe(10);
    const ladder = points("steel").concat(points("alloy")).filter((p) => p[0] < -6.75 && p[1] > 1.3);
    expect(extent(ladder.map((p) => p[1]))).toBeGreaterThan(1.5);
  });

  it("turns about the king pin and stays in budget without flicker, near and far", () => {
    const [m, lod] = [cisternSemiTruck(), cisternSemiTruckLod()];
    for (const b of [m, lod]) {
      expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
      expect(b.rig!.sections!.map((s) => s.pivot)[1]).toEqual([3.1, 1.15, 0]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(200);
  });
});
