// The photographed features of the CP series 3500 (generator/cp3500Nose.ts, cp3500Car.ts). See docs/models/cp-3500.md.
import { describe, expect, it } from "vitest";
import { cp3500, cp3500Lod } from "../generator/cp3500";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string): LeafNode[] => {
  if (!cache.has(unit)) cache.set(unit, leaves(cp3500({ unit }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(unit)!;
};
const at = (nodes: LeafNode[], prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, `${prefix} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const NOSE = "cab-face/fittings/nose";

describe("CP 3500 Fertagus, drawn from its photographs", () => {
  // regression: each deck had four separate small windows
  it("glazes each deck in one long band, the upper one leaning in under the roof", () => {
    for (const [unit, long] of [["endCar", 8.8], ["middleCar", 14.8]] as const) {
      const upper = at(car(unit), "side-paint", "bandGlass"), lower = at(car(unit), "body/right-side/windows", "glass");
      expect(upper.size[0]!, unit).toBeGreaterThan(long);
      expect(lower.size[0]!, unit).toBeGreaterThan(long);
      expect(upper.hi[1]!, unit).toBeGreaterThan(3.4);
      const pane = car(unit).filter((n) => n.id.startsWith("side-paint") && n.material === "bandGlass" && n.min![2]! > 0);
      expect(Math.min(...pane.map((n) => n.min![2]!)), unit).toBeLessThan(1.35);
      expect(Math.max(...pane.map((n) => n.max![2]!)), unit).toBeGreaterThan(1.42);
    }
  });

  // regression: the lamps were tiny and too low, the coupler opening small
  it("sets large oval lamp units midway between the windscreen and a wide black coupler opening", () => {
    const m = car("endCar"), lamp = at(m, `${NOSE}/right-skin`, "frameW"), screen = at(m, `${NOSE}/right-skin`, "screenGlass"), bay = at(m, `${NOSE}/coupler-bay`, "bay");
    expect(lamp.size[2]!).toBeGreaterThan(0.6);
    expect(lamp.size[1]!).toBeGreaterThan(0.28);
    expect(bay.size[2]!).toBeGreaterThan(1.25);
    expect(bay.size[1]!).toBeGreaterThan(0.75);
    const mid = (lamp.lo[1]! + lamp.hi[1]!) / 2;
    expect(mid).toBeGreaterThan(bay.hi[1]!);
    expect(mid).toBeLessThan(screen.lo[1]! - 0.4);
    for (const mat of ["lampHead", "lampRed", "lampAmber"]) at(m, `${NOSE}/left-skin`, mat);
  });

  // regression: the name was a row of illegible white blocks
  it("writes the name across the blue band under the cap", () => {
    const m = car("endCar"), name = at(m, `${NOSE}/name`), glass = at(m, `${NOSE}/right-skin`, "displayGlass"), gap = at(m, `${NOSE}/right-skin`, "capGap");
    expect(name.size[2]!).toBeGreaterThan(1.6);
    expect(name.lo[1]!).toBeGreaterThan(glass.hi[1]!);
    expect(name.hi[1]!).toBeLessThan(gap.hi[1]!);
    expect(name.hi[0]!).toBeGreaterThan(at(m, `${NOSE}/right-skin`, "capGap").lo[0]!);
  });

  it("differs from side to side behind the cab: a wide shutter on the left, a tall one on the right", () => {
    const m = car("endCar"), left = at(m, "left-fittings/shutter"), right = at(m, "right-fittings/shutter");
    expect(left.size[0]!).toBeGreaterThan(1.7);
    expect(right.size[0]!).toBeLessThan(0.9);
  });

  it("draws the whole unit without flickering faces", () => {
    const m = cp3500({ unit: "train", cars: "4" });
    expect(findCoplanarOverlaps(m.toGlb("x"))).toEqual([]);
  });

  it("keeps the coupling planes and the budgets, with no flickering faces near or far", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const m = cp3500({ unit }), lod = cp3500Lod({ unit });
      expect(at(car(unit), "").size[0]!, unit).toBeCloseTo(unit === "endCar" ? 25.6 : 26.4, 2);
      expect(at(car(unit), "running-gear", "tread").lo[1]!, unit).toBeCloseTo(0, 5);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), unit).toEqual([]);
    }
  });
});
