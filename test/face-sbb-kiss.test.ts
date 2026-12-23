import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { sbbKiss, sbbKissLod } from "../generator/sbbKiss";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(sbbKiss({ unit }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, `${prefix} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const NOSE = "cab-face/fittings/nose", SKIN = `${NOSE}/skin`;

describe("SBB KISS (RABe 511), drawn from its photographs", () => {
  // regression: the face was a long flat wedge
  it("stands its windscreen nearly upright under a high slate dome", () => {
    const s = at(car("endCar"), SKIN, "screenGlass"), dome = at(car("endCar"), SKIN, "slate");
    expect(s.size[1]!).toBeGreaterThan(1);
    expect(s.size[0]! / s.size[1]!).toBeLessThan(0.45);
    expect(dome.hi[1]!).toBeCloseTo(4.6, 1);
  });

  // regression: the cab's side window was one huge trapezoid
  it("keeps the cab's side window low, under the red shoulder", () => {
    const pane = at(car("endCar"), SKIN, "cabGlass"), red = at(car("endCar"), SKIN, "red");
    expect(pane.hi[1]!).toBeLessThan(3.2);
    expect(pane.size[0]!).toBeLessThan(1.8);
    expect(red.hi[1]!).toBeGreaterThan(pane.hi[1]! + 0.8);
  });

  // regression: the skirt was a closed bowl with flat black patches
  it("opens the apron for the coupler between crash absorbers that stand proud, over a dark plough", () => {
    const m = car("endCar"), navy = at(m, SKIN, "navy"), ribs = at(m, NOSE, "crashRib"), plough = at(m, NOSE, "plough");
    expect(ribs.hi[0]!).toBeGreaterThan(navy.hi[0]! + 0.2);
    expect(at(m, NOSE, "couplerG").hi[0]!).toBeGreaterThan(navy.hi[0]! + 0.2);
    expect(plough.hi[1]!).toBeLessThan(navy.lo[1]! + 0.01);
    expect(plough.lo[1]!).toBeLessThan(0.3);
  });

  it("has the louvred locker behind the cab on the left side only", () => {
    const locker = at(car("endCar"), "", "louvreP");
    expect(locker.hi[2]!).toBeLessThan(-1.3);
  });

  it("marks one first class car, the second of four to six, in yellow", () => {
    for (const cars of ["3", "4", "6"]) {
      const n = Number(cars), xs = leaves(sbbKiss({ unit: "train", cars }).sourceTree("x", "x").root)
        .filter((l) => l.min && l.material === "yellow" && l.max![1]! > 3.5).map((l) => (l.min![0]! + l.max![0]!) / 2);
      expect([...new Set(xs.map((x) => Math.floor((n * 12.5 - x) / 25)))], cars).toEqual(n >= 4 ? [1] : []);
    }
  });

  it("keeps the wheels on the rail and the budgets, with no flickering faces near or far", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = sbbKiss({ unit }), lod = sbbKissLod({ unit });
      expect(at(car(unit), "running-gear", "tread").lo[1]!, unit).toBeCloseTo(0, 5);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), unit).toEqual([]);
    }
  });
});
