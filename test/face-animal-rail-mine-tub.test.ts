import { describe, expect, it } from "vitest";
import { animalRailMineTub, animalRailMineTubLod } from "../generator/animalRail";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { VehicleRig } from "../generator/rig";
import { parseGlb, collectTriangles } from "../generator/glbTriangles";

const model = animalRailMineTub({ team: "none" });
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodes = leaves(model.sourceTree("proc-vehicle-animal-rail-mine-tub", "Mine Tub").root);
const at = (part: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && n.min);
  expect(ns.length, part).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};

describe("the mine tub, drawn from its photographs", () => {
  // regression: straight tapering sides and a flat bottom
  it("has upright sides turning round into a narrow trough-shaped bottom", () => {
    const { json, bin } = parseGlb(model.toGlb("t"));
    const skin = collectTriangles(json, bin).filter((t) => t.material === "tubSteel").flatMap((t) => t.p);
    const halfWidth = (y0: number, y1: number) => Math.max(...skin.filter((p) => p[1]! >= y0 && p[1]! <= y1).map((p) => Math.abs(p[2]!)));
    expect(halfWidth(0.59, 0.61)).toBeGreaterThan(0.42);
    const foot = halfWidth(0.335, 0.345);
    expect(foot).toBeGreaterThan(0.12);
    expect(foot).toBeLessThan(0.25);
  });

  // regression: a thin bar with wooden end beams
  it("stands on a deep steel plate frame whose foot rises to the ends", () => {
    const plate = at("right-plate/");
    expect(plate.hi[1]! - plate.lo[1]!).toBeGreaterThan(0.18);
    expect(plate.hi[0]!).toBeGreaterThan(0.75);
    expect(at("right-plate/rivets").ns.length).toBe(6);
  });

  // regression: the wheels stood on long bare axles
  it("carries its flanged wheels on housings that reach from the frame to them", () => {
    const housing = at("right-plate/axle-housings");
    const wheel = at("right-wheel/");
    expect(housing.lo[2]!).toBeLessThan(0.45);
    expect(wheel.lo[2]! - housing.hi[2]!).toBeLessThan(0.03);
    expect(wheel.lo[1]!).toBeGreaterThanOrEqual(-0.001);
  });

  it("has a humped buffer plate over the foot of each end, a ring and a hook, and two handles", () => {
    for (const e of ["front-end", "rear-end"]) {
      const b = at(`${e}/buffer-plate`);
      expect(b.hi[1]!).toBeGreaterThan(0.42);
      expect(b.hi[2]! - b.lo[2]!).toBeCloseTo(0.48, 2);
      expect(at(`${e}/coupling`).lo[1]!).toBeGreaterThan(0);
    }
    at("front-handles/");
    at("rear-handles/");
  });

  it("keeps its size, the hitch, the loads and a light distant model", () => {
    const rig = animalRailMineTub().rig as VehicleRig;
    expect(rig.sections![1]!.pivot).toEqual([0.86, 0.27, 0]);
    const rim = at("rim-band");
    expect(rim.hi[0]! - rim.lo[0]!).toBeCloseTo(1.6, 2);
    expect(rim.hi[2]! - rim.lo[2]!).toBeCloseTo(0.9, 2);
    expect(rim.hi[1]!).toBeCloseTo(1.08, 2);
    expect(model.loads()!.map((l) => l.commodities[0])).toEqual(["coal", "iron-ore", "stone", "sand"]);
    expect(animalRailMineTubLod({ team: "none" }).triangleCount()).toBeLessThanOrEqual(250);
  });
});
