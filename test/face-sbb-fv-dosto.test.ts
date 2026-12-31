import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { sbbFvDosto, sbbFvDostoLod } from "../generator/sbbFvDosto";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(sbbFvDosto({ unit }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, `${prefix} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const SKIN = "cab-face/fittings/nose/skin", TIP = 13.4;

describe("SBB FV-Dosto (RABe 502), drawn from its photographs", () => {
  // the rake measured on the side view: about 45 degrees, the roof reached nearly 4 m behind the tip
  it("rakes its windscreen back about 45 degrees up to a long low dome", () => {
    const m = car("endCar"), s = at(m, SKIN, "screenGlass"), dome = at(m, SKIN, "dome");
    expect(s.size[1]!).toBeGreaterThan(0.9);
    expect(s.size[0]! / s.size[1]!).toBeGreaterThan(0.8);
    expect(s.size[0]! / s.size[1]!).toBeLessThan(1.25);
    expect(TIP - dome.lo[0]!).toBeCloseTo(3.95, 1);
    expect(dome.hi[1]!).toBeCloseTo(4.33, 1);
  });

  // regression: the headlamps were grey boxes with round dots
  it("tucks clear lamp wedges with a round lamp over LEDs under the screen's corners", () => {
    const m = car("endCar"), clear = at(m, SKIN, "lampClear"), led = at(m, SKIN, "led"), tail = at(m, SKIN, "lampTail"), screen = at(m, SKIN, "screenGlass");
    expect(clear.hi[1]!).toBeLessThan(screen.lo[1]!);
    expect(clear.hi[2]!).toBeLessThan(0.8);
    expect(led.hi[1]!).toBeLessThan(clear.hi[1]! - 0.15);
    expect(tail.hi[2]!).toBeLessThan(led.hi[2]!);
  });

  // regression: the upper windows were small upright rectangles
  it("bends the tall upper windows with the sides into the roof", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const g = at(car(unit), "", "upperGlass");
      expect(g.size[1]!, unit).toBeGreaterThan(0.6);
      const top = car(unit).filter((n) => n.material === "upperGlass").map((n) => Math.min(Math.abs(n.min![2]!), Math.abs(n.max![2]!)));
      expect(Math.min(...top), unit).toBeLessThan(1.3);
    }
  });

  it("stands a pantograph on the lowered roof behind each cab, none on the cars between", () => {
    const seat = at(car("endCar"), "pantograph/base");
    expect(TIP - seat.lo[0]!).toBeLessThan(7);
    expect(seat.lo[1]!).toBeLessThan(4.6);
    expect(car("middleCar").some((n) => n.id.startsWith("pantograph/"))).toBe(false);
  });

  it("keeps the wheels on the rail and the budgets, with no flickering faces near or far", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = sbbFvDosto({ unit }), lod = sbbFvDostoLod({ unit });
      expect(at(car(unit), "running-gear", "tread").lo[1]!, unit).toBeCloseTo(0, 5);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), unit).toEqual([]);
    }
  });
});
