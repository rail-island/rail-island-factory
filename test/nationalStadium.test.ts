// The National Stadium in Warsaw (docs/models/national-stadium.md): a draft large
// landmark in its own family - the landmark budget, grounded, deterministic, clean
// geometry with no z-fighting, a dedicated LOD that keeps its silhouette, its traffic
// and its committed references.

import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { STADIUMS } from "../generator/nationalStadium";
import { DESIGNS } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { proceduralId } from "../generator/modelId";
import { BUILDING_TRAFFIC } from "../generator/trafficTable";

describe("national stadium", () => {
  const d = DESIGNS.get("proc-building-national-stadium-warsaw")!;

  it("is registered as a building in its own family", () => {
    expect(STADIUMS.map((s) => proceduralId(s.id))).toEqual(["proc-building-national-stadium-warsaw"]);
    expect(d).toBe(STADIUMS[0]);
    expect(BUILDING_TRAFFIC[d.id]?.visitors?.capacity).toBeGreaterThan(0);
    expect(fs.existsSync(`assets/${d.references}/SOURCES.md`)).toBe(true);
  });

  it("meets the landmark budget, grounded, deterministic, clean and free of z-fighting", () => {
    const m = d.build();
    const glb = m.toGlb("stadium");
    const stats = glbStats(glb);
    expect(stats.triangles).toBeGreaterThanOrEqual(20000);
    expect(stats.triangles).toBeLessThanOrEqual(30000);
    expect(stats.min[1]).toBeCloseTo(0, 6);
    expect(stats.max[1]).toBeCloseTo(100, 3);
    expect(stats.primitives).toBeLessThanOrEqual(12);
    expect(Buffer.from(glb).equals(Buffer.from(d.build().toGlb("stadium")))).toBe(true);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    for (const t of collectTriangles(json, bin)) {
      expect(t.p.flat().every(Number.isFinite)).toBe(true);
      const [a, b, c] = t.p;
      const u = [b![0] - a![0], b![1] - a![1], b![2] - a![2]], v = [c![0] - a![0], c![1] - a![1], c![2] - a![2]];
      expect(Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!)).toBeGreaterThan(1e-8);
    }
  });

  it("keeps a grounded LOD within 500 triangles with the full model's height and plan", () => {
    const low = buildLodModel(d);
    const glb = low.toGlb("low");
    expect(low.triangleCount()).toBeGreaterThan(100);
    expect(low.triangleCount()).toBeLessThanOrEqual(500);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const full = glbStats(d.build().toGlb("full"));
    const lod = glbStats(glb);
    expect(lod.min[1]).toBeCloseTo(0, 3);
    expect(lod.max[1]).toBeGreaterThan(full.max[1] * 0.93);
    expect(lod.max[1]).toBeLessThanOrEqual(full.max[1] + 0.01);
    for (const k of [0, 2]) {
      expect(lod.max[k]! - lod.min[k]!).toBeGreaterThan((full.max[k]! - full.min[k]!) * 0.8);
      expect(lod.max[k]! - lod.min[k]!).toBeLessThanOrEqual(full.max[k]! - full.min[k]! + 0.01);
    }
  });
});
