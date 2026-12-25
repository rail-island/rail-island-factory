// What makes the China-built 25T coach (generator/cnCoach25Body.ts) recognisable, as measured on the
// photographs in assets/cr-25t-coach: the low rounded air-conditioning unit let into a tall arched roof,
// the deep skirt between the bogies with its slanted cut-outs, the end door's tall window, each side's windows.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-cr-25t-coach";
const UNITS = ["softSleeper", "hardSeat"] as const;
const LIVERIES = ["z25t", "green25b"] as const;
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const build = (unit: string, livery: string) => {
  const mesh = DESIGNS.get(ID)!.build({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "CR 25-series coach").root).filter((n) => n.min && n.max);
  const bounds = (re: RegExp, material?: string) => {
    const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, leaves, bounds };
};
const COACH = { softSleeper: build("softSleeper", "green25b"), hardSeat: build("hardSeat", "green25b") };

describe("CR 25T coach", () => {
  it.each(UNITS)("%s: the roof arches to 4.43 m and the air conditioning stands little above it", (unit) => {
    const { bounds } = COACH[unit];
    const roof = bounds(/^body\/shell\//, "roofG");
    expect(roof.min[1]).toBeCloseTo(3.6, 2);
    expect(roof.max[1]).toBeCloseTo(4.433, 2);
    const casing = bounds(/^front-air-conditioning\/casing\//);
    expect(casing.max[1]! - roof.max[1]!).toBeGreaterThan(0.05);
    expect(casing.max[1]! - roof.max[1]!).toBeLessThan(0.2);
    // let into the roof, narrower than the body
    expect(casing.min[1]).toBeLessThan(4.0);
    expect(casing.size[2]).toBeLessThan(2.7);
  });

  it("has the air conditioning over one end of the soft sleeper, over both ends of the hard seat", () => {
    const has = (unit: "softSleeper" | "hardSeat", end: string) => COACH[unit].leaves.some((l) => l.id.startsWith(`${end}-air-conditioning/`));
    expect([has("softSleeper", "front"), has("softSleeper", "rear"), has("hardSeat", "front"), has("hardSeat", "rear")]).toEqual([true, false, true, true]);
  });

  it.each(UNITS)("%s: a skirt in the body colour to 0.45 m between the bogies, slanted at its ends", (unit) => {
    const { mesh } = COACH[unit];
    const pts: Array<readonly [number, number]> = [];
    const { json, bin } = parseGlb(mesh.toGlb(ID));
    for (const t of collectTriangles(json, bin)) if (t.material === "green") for (const p of t.p) pts.push([Math.abs(p[0]!), p[1]!]);
    const low = pts.filter((p) => p[1] < 0.46);
    expect(low.length).toBeGreaterThan(0);
    // the foot's corner, 6.65 m from the body's end; 0.5 m on, over the bogie, the side ends at 0.955 m
    expect(Math.max(...low.map((p) => p[0]))).toBeCloseTo(12.75 - 6.65, 1);
    expect(Math.min(...pts.filter((p) => p[0] > 6.7 && p[0] < 11.3).map((p) => p[1]))).toBeGreaterThan(0.9);
  });

  it.each(UNITS)("%s: a tall narrow window in each end door", (unit) => {
    for (const end of ["front", "rear"]) {
      const glass = COACH[unit].bounds(new RegExp(`^${end}-gangway/end-door/window/glass/`), "glass");
      expect(glass.size[1]).toBeCloseTo(0.9, 1);
      expect(glass.size[1]! / glass.size[2]!).toBeGreaterThan(2);
    }
  });

  it("gives each side its own windows", () => {
    const count = (unit: "softSleeper" | "hardSeat", side: string) => new Set(COACH[unit].leaves.flatMap((l) => new RegExp(`^body/${side}-side/(windows(?:-\\d+)?/window(?:-\\d+)?)/`).exec(l.id)?.[1] ?? [])).size;
    expect([count("softSleeper", "right"), count("softSleeper", "left"), count("hardSeat", "right"), count("hardSeat", "left")]).toEqual([13, 12, 13, 14]);
  });

  it.each(UNITS.flatMap((u) => LIVERIES.map((l) => [u, l] as const)))("%s in %s: 16,000 triangles at most, no face on another", (unit, livery) => {
    const { mesh } = build(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
