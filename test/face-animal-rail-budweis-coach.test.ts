import { describe, expect, it } from "vitest";
import { animalRailBudweisCoach, animalRailBudweisCoachLod } from "../generator/animalRail";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, triBounds } from "../generator/glbTriangles";
import type { VehicleRig } from "../generator/rig";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const model = animalRailBudweisCoach({ team: "none" });
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodes = leaves(model.sourceTree("proc-vehicle-animal-rail-budweis-coach", "Coach").root);
const at = (part: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && n.min);
  expect(ns.length, part).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};
const glb = parseGlb(model.toGlb("t"));
const tris = collectTriangles(glb.json, glb.bin);
/** The furthest reach (x, z) of the points of the materials between two heights, in front of x0. */
const reach = (mats: RegExp, y0: number, y1: number, x0: number) => {
  const pts = tris.filter((t) => mats.test(t.material)).flatMap((t) => t.p).filter((p) => p[0] > x0 && p[1] >= y0 && p[1] <= y1);
  expect(pts.length).toBeGreaterThan(0);
  return [Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[2]))] as const;
};

describe("the Budweis-Linz coach Hannibal, drawn from its photographs", () => {
  // regression: level tunnels as deep at the foot as at the top
  it("has hoods that flare upward and outward from a narrow foot, the front edge hollow", () => {
    const [foot, footZ] = reach(/beading/, 2.0, 2.12, 1.4);
    const [mid] = reach(/beading/, 2.7, 2.8, 1.4);
    const [lip, lipZ] = reach(/beading/, 3.2, 3.32, 1.4);
    expect(lip - foot).toBeGreaterThan(0.5);
    expect(lipZ - footZ).toBeGreaterThan(0.1);
    expect(mid).toBeLessThan((foot + lip) / 2 - 0.03);
  });

  it("has a sagging apron from the hood's front edge out to its lip, and none of it below the seat's shell", () => {
    const apron = at("front-end/apron/cover");
    expect(apron.hi[0]!).toBeGreaterThan(2.15);
    expect(apron.lo[1]!).toBeGreaterThan(1.5);
    const hem = at("front-end/apron/hem");
    expect(hem.hi[1]! - hem.lo[1]!).toBeGreaterThan(0.12);
    expect(at("front-end/apron/shell").lo[1]!).toBeGreaterThan(1.35);
  });

  // regression: a thin angular strip
  it("hangs on four heavy C-springs standing on the frame beside the body's ends", () => {
    for (const e of ["front-end", "rear-end"]) for (const s of ["right", "left"]) {
      const c = at(`${e}/c-springs/${s}-spring/leaves`);
      expect(c.hi[1]! - c.lo[1]!).toBeGreaterThan(0.6);
      expect(c.hi[2]! - c.lo[2]!).toBeGreaterThan(0.1);
      expect(Math.max(Math.abs(c.lo[0]!), Math.abs(c.hi[0]!))).toBeGreaterThan(1.6);
    }
    expect(at("front-end/c-springs/right-spring/clips").lo[1]!).toBeLessThan(at("right-beam").hi[1]!);
  });

  // regression: a flat bottom 1.4 m long between two rounded corners
  it("has a belly that is one arc from end to end", () => {
    const green = tris.filter((t) => t.material === "coachGreen").flatMap((t) => t.p);
    const low = Math.min(...green.map((p) => p[1]));
    const flat = green.filter((p) => p[1] < low + 0.012).map((p) => p[0]);
    expect(Math.max(...flat) - Math.min(...flat)).toBeLessThan(0.7);
    const half = green.filter((p) => Math.abs(p[0]) > 0.72 && Math.abs(p[0]) < 0.9 && p[1] < 1.4).map((p) => p[1]);
    expect(Math.min(...half) - low).toBeGreaterThan(0.12);
  });

  it("is centred across, stands on the rail and keeps its hitch and size", () => {
    const { min, max } = triBounds(tris);
    expect(Math.abs(max[2] + min[2])).toBeLessThan(1e-5);
    expect(min[1]).toBeGreaterThanOrEqual(-0.001);
    expect(max[0] - min[0]).toBeCloseTo(4.44, 1);
    expect(max[1]).toBeCloseTo(3.35, 2);
    expect((animalRailBudweisCoach().rig as VehicleRig).sections![1]!.pivot).toEqual([2.12, 0.69, 0]);
  });

  it("has no flicker, near or far", () => {
    expect(findCoplanarOverlaps(model.toGlb("t"))).toEqual([]);
    const lod = animalRailBudweisCoachLod({ team: "none" });
    expect(findCoplanarOverlaps(lod.toGlb("t"))).toEqual([]);
    expect(lod.triangleCount()).toBeLessThanOrEqual(300);
  });
});
