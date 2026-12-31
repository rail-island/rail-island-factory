import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { db423, db423Lod } from "../generator/deUnits";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(db423({ unit }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], part: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && (!mat || n.material === mat));
  expect(ns.length, `${part} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const SKIN = "nose/skin", TIP = 18.24 / 2 - 0.2;

describe("DB class 423, drawn from its photographs", () => {
  // regression: the headlamps were small round dots on the front
  it("lays big clear oval lamps round the corners, set back into the red", () => {
    const m = car("endCar"), ring = at(m, SKIN, "ringBlack"), clear = at(m, SKIN, "lampClear"), screen = at(m, SKIN, "screenGlass");
    expect(ring.hi[2]!).toBeGreaterThan(1.3);
    expect(TIP - ring.lo[0]!).toBeGreaterThan(0.35);
    expect(clear.size[1]!).toBeCloseTo(0.28, 1);
    expect(ring.hi[1]!).toBeLessThan(screen.lo[1]! - 0.3);
  });

  it("sinks the screen between red pillars standing ahead of it", () => {
    const m = car("endCar"), screen = at(m, SKIN, "screenGlass"), mask = at(m, SKIN, "cabMask");
    // about 22 degrees from the upright
    expect(screen.size[0]! / screen.size[1]!).toBeGreaterThan(0.33);
    expect(screen.size[0]! / screen.size[1]!).toBeLessThan(0.52);
    expect(mask.hi[1]!).toBeCloseTo(3.79, 2);
    expect(mask.hi[2]!).toBeLessThan(1.1);
  });

  // regression: the dark sill was missing along the side and round the nose
  it("runs the dark sill below the light band along the whole side and round the nose", () => {
    const m = car("endCar"), body = at(m, "body/shell", "dark"), nose = at(m, SKIN, "dark"), deep = at(m, "deep-sill", "dark");
    expect(body.size[0]!).toBeCloseTo(16.34, 1);
    expect(nose.hi[1]!).toBeCloseTo(body.hi[1]!, 3);
    expect(nose.hi[0]!).toBeGreaterThan(TIP - 0.1);
    expect(deep.lo[1]!).toBeLessThan(body.lo[1]! - 0.1);
  });

  // regression: the doors were narrow and stood apart from the light line
  it("has three wide double doors a side on every car, from the sill into the light line", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const right = car(unit).filter((n) => n.id.includes("right-side/doors/"));
      const doors = new Set(right.map((n) => /doors\/(door-\d+)/.exec(n.id)![1]!));
      expect(doors.size, unit).toBe(6);
      const one = at(right, "door-1/"), two = at(right, "door-2/");
      expect(one.hi[0]! - two.lo[0]!, unit).toBeCloseTo(1.6, 1);
      expect(one.hi[1]!, unit).toBeGreaterThan(3.15);
    }
  });

  it("letters S-Bahn Rhein-Main on both sides under the first window", () => {
    const s = at(car("endCar"), "lettering", "sGreen");
    expect(s.lo[2]!).toBeCloseTo(-s.hi[2]!, 3);
    expect(s.hi[1]!).toBeLessThan(1.8);
    expect(TIP - s.hi[0]!).toBeGreaterThan(2.3);
  });

  it("keeps the wheels on the rail and the budgets, with no flickering faces near or far", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = db423({ unit }), lod = db423Lod({ unit });
      expect(at(car(unit), "", "tread").lo[1]!, unit).toBeCloseTo(0, 2);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), unit).toEqual([]);
    }
  });
});
