import { describe, expect, it } from "vitest";
import { westbahnKiss, westbahnKissLod } from "../generator/atWestbahnKiss";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(westbahnKiss({ unit }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, `${prefix} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const SKIN = "cab-face/fittings/nose/skin";

describe("WESTbahn KISS, drawn from its photographs", () => {
  // regression: the face raked back like a wedge
  it("stands its windscreen nearly upright under a rounded dome", () => {
    const s = at(car("endCar"), SKIN, "screenGlass"), dome = at(car("endCar"), SKIN, "dome");
    expect(s.size[1]!).toBeGreaterThan(1);
    expect(s.size[0]! / s.size[1]!).toBeLessThan(0.45);
    expect(dome.hi[1]!).toBeCloseTo(4.6, 1);
    expect(dome.lo[1]!).toBeGreaterThan(s.hi[1]!);
  });

  // regression: the cab side window was a separate upright trapezoid
  it("joins the cab's side window to a low black wedge that ends in a flash rising to the roof", () => {
    const m = car("endCar"), pane = at(m, SKIN, "cabGlass"), wedge = at(m, SKIN, "wedge");
    expect(wedge.lo[0]!).toBeLessThan(pane.lo[0]!);
    expect(wedge.hi[0]!).toBeGreaterThan(pane.hi[0]!);
    expect(pane.hi[1]!).toBeLessThan(3.2);
    const flash = at(m, "", "flash");
    expect(flash.hi[1]!).toBeGreaterThan(wedge.hi[1]!);
    expect(flash.lo[0]!).toBeLessThan(wedge.lo[0]! - 2);
  });

  // regression: the side was one flat teal area
  it("paints two blues and lime on the end car, and the tall cab louvre on the left side only", () => {
    const m = car("endCar");
    for (const mat of ["blue", "swoosh", "green", "white"]) for (const s of [-1, 1]) {
      expect(m.some((n) => n.material === mat && (s > 0 ? n.max![2]! > 1.3 : n.min![2]! < -1.3)), `${mat} ${s}`).toBe(true);
    }
    const louvre = at(m.filter((n) => n.material === "louvreG" && n.min![0]! > 8 && n.max![1]! - n.min![1]! > 1), "");
    expect(louvre.hi[2]!).toBeLessThan(-1.3);
  });

  it("draws each middle car's own paint: only the third and fourth cars of six carry the blue stripe", () => {
    const xs = leaves(westbahnKiss({ unit: "train", cars: "6" }).sourceTree("x", "x").root).filter((n) => n.min && n.material === "swoosh").map((n) => (n.min![0]! + n.max![0]!) / 2);
    const cars = new Set(xs.map((x) => Math.floor((75 - x) / 25)));
    expect([...cars].sort()).toEqual([0, 2, 3, 5]);
  });

  it("keeps the coupling planes and the budgets, with no flickering faces near or far", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = westbahnKiss({ unit }), lod = westbahnKissLod({ unit });
      expect(at(car(unit), "").size[0]!, unit).toBeCloseTo(unit === "endCar" ? 25.36 : 24.82, 2);
      expect(at(car(unit), "running-gear", "tread").lo[1]!, unit).toBeCloseTo(0, 5);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), unit).toEqual([]);
    }
  });
});
