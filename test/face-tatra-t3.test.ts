// What makes the Tatra T3 recognisable (docs/models/recognisable-trams.md "tatra-t3").

import { describe, expect, it } from "vitest";
import { tatraT3, tatraT3Lod } from "../generator/trams";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { streetBudgetOf } from "../generator/triangleBudget";

const built = (p: Record<string, string> = {}) => {
  const m = tatraT3(p);
  const glb = toGlb("proc-vehicle-tatra-t3", m);
  return { m, glb, tris: readTriangles(glb) };
};

describe("the Tatra T3's face", () => {
  const { m, glb, tris } = built();
  const front = tris.filter((t) => t.p.every((q) => q[0] > 6));

  it("bows one windscreen round both corners and leans it back into the dome", () => {
    const glass = front.filter((t) => t.material === "glass").flatMap((t) => t.p);
    const tip = (y0: number, y1: number, z0: number, z1: number) =>
      Math.max(...glass.filter(([, y, z]) => y >= y0 && y <= y1 && Math.abs(z) >= z0 && Math.abs(z) <= z1).map((q) => q[0]));
    const { min, max } = triBounds(front.filter((t) => t.material === "glass"));
    expect(max[2] - min[2]).toBeGreaterThan(1.9);
    // the corner lies well behind the middle, the head behind the foot
    expect(tip(1.6, 1.85, 0, 0.3) - tip(1.6, 1.85, 0.95, 1.3)).toBeGreaterThan(0.25);
    expect(tip(1.6, 1.85, 0, 0.3) - tip(2.5, 2.75, 0, 0.3)).toBeGreaterThan(0.1);
  });

  it("carries the route plate on the dome and round lamps in the belt", () => {
    const plate = triBounds(front.filter((t) => t.material === "routeBlue" && t.p.every((q) => Math.abs(q[2]) < 0.4)));
    expect(plate.min[1]).toBeGreaterThan(2.6);
    for (const side of [-1, 1]) {
      const { min, max } = triBounds(front.filter((t) => t.material === "lampHead" && t.p.every((q) => q[2] * side > 0)));
      expect(max[1] - min[1]).toBeCloseTo(max[2] - min[2], 1);
      expect((min[1] + max[1]) / 2).toBeCloseTo(1.08, 1);
    }
  });

  it("stays within the budget, without overlaps", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(tatraT3Lod({}).triangleCount()).toBeLessThanOrEqual(100);
  });

  it("gives the rebuilt Liberec cars the LED display instead of the plate", () => {
    const mats = new Set(built({ variant: "t3rpv" }).tris.map((t) => t.material));
    expect(mats.has("ledYellow")).toBe(true);
    expect(mats.has("routeBlue")).toBe(false);
  });
});
