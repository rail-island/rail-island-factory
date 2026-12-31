import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { crCrh1a, crCrh1aLod } from "../generator/cnUnits";
import { toGlb } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(crCrh1a({ unit, cars: "4" }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], part: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && (!mat || n.material === mat));
  expect(ns.length, `${part} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const SKIN = "nose/skin", TIP = 13.475;

describe("CRH1A-1003, drawn from its photographs", () => {
  // regression: the nose was raked and pointed; the photographs show an upright cover under a steep face
  it("stands steep: the windscreen's foot half a metre behind the tip, its head a metre and a half", () => {
    const s = at(car("endCar"), SKIN, "screenGlass");
    expect(TIP - s.hi[0]!).toBeGreaterThan(0.55);
    expect(TIP - s.hi[0]!).toBeLessThan(0.75);
    expect(s.size[0]! / s.size[1]!).toBeLessThan(1.05);
  });

  // regression: the lamps were round dots on light plates, clear of the mask's corners
  it("sets the lamps in the mask's corners, the red tail lamp above the white ones", () => {
    const m = car("endCar"), cover = at(m, SKIN, "lampBowl"), tail = at(m, SKIN, "lampTail"), panel = at(m, SKIN, "panel");
    expect(cover.hi[2]!).toBeGreaterThan(0.8);
    expect(cover.hi[2]!).toBeLessThan(panel.hi[2]!);
    expect(tail.lo[1]!).toBeGreaterThan(2);
    expect(tail.hi[1]!).toBeLessThan(cover.hi[1]!);
  });

  // regression: the low skirt under the nose was missing and the first wheel stood free
  it("runs the plough apron back under the cab in front of the leading wheels", () => {
    const m = car("endCar"), skin = at(m, SKIN, "white"), floor = at(m, "apron-floor");
    expect(skin.lo[1]!).toBeLessThan(0.21);
    expect(floor.size[0]!).toBeGreaterThan(1.1);
    expect(floor.size[2]!).toBeGreaterThan(2.2);
  });

  // regression: a tall hump stood behind the cab
  it("keeps the roof behind the cab low and puts the hood over the middle of the car", () => {
    const m = car("endCar"), plate = at(m, "cab-roof-plate", "plateG"), hood = at(m, "roof/air-conditioning");
    expect(plate.hi[1]!).toBeLessThan(4.12);
    expect(TIP - hood.hi[0]!).toBeGreaterThan(14);
    expect(hood.hi[1]!).toBeLessThan(4.32);
  });

  it("carries the pantographs on the Tp cars next to the end cars, at their outer ends", () => {
    expect(car("endCar").some((n) => n.id.includes("pantograph/"))).toBe(false);
    const m = car("train"), front = at(m, "car-2/pantograph"), rear = at(m, "car-3/pantograph");
    expect(front.hi[1]!).toBeCloseTo(5.88, 1);
    expect(rear.hi[1]!).toBeLessThan(4.9);
    expect(front.lo[0]!).toBeGreaterThan(15);
    expect(rear.hi[0]!).toBeLessThan(-15);
  });

  it("stays in the budget without flickering faces, near and far", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = crCrh1a({ unit }), lod = crCrh1aLod({ unit });
      expect(m.exteriorTriangleCount(), unit).toBeLessThan(16_000);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(toGlb("x", m)), unit).toEqual([]);
      expect(findCoplanarOverlaps(toGlb("x", lod)), unit).toEqual([]);
    }
  });
});
