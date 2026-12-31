import { describe, expect, it } from "vitest";
import { obbCityShuttle, obbCityShuttleLod } from "../generator/atCityShuttle";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const car = (v: Record<string, string>): LeafNode[] => leaves(obbCityShuttle(v).sourceTree("x", "x").root).filter((n) => n.min);
const shuttle = car({}), jet = car({ livery: "cityjet" }), coach = car({ unit: "coach" }), jetCoach = car({ unit: "coach", livery: "cityjet" });
const at = (nodes: LeafNode[], prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && (!mat || n.material === mat));
  expect(ns.length, `${prefix} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const NOSE = "cab-face/fittings/nose/", SKIN = `${NOSE}skin`;

describe("OBB CityShuttle double-deck stock, drawn from its photographs", () => {
  // regression: the Cityjet's cab side window was a dark square
  it("slants the Cityjet's cab window: a black field wider than high whose foot runs towards the windscreen", () => {
    const pane = at(jet, SKIN, "cabGlass"), black = jet.filter((n) => n.id.startsWith(SKIN) && n.material === "frameBlack" && n.max![2]! > 1.3 && n.max![1]! < 3.3);
    expect(pane.size[0]!).toBeGreaterThan(1.4 * pane.size[1]!);
    const front = (y0: number, y1: number) => Math.max(...black.filter((n) => n.max![1]! > y0 && n.min![1]! < y1).map((n) => n.max![0]!));
    expect(front(2.14, 2.4)).toBeGreaterThan(front(3, 3.2) + 0.3);
  });

  // regression: black reached below the windscreen's sides
  it("flanks the Cityjet's windscreen with the red line and white, the black cap above it", () => {
    const glass = at(jet, SKIN, "screenGlass");
    const beside = (mat: string) => jet.some((n) => n.id.startsWith(SKIN) && n.material === mat && n.max![2]! > glass.hi[2]! && n.min![1]! < glass.lo[1]! + 0.3 && n.max![1]! > glass.lo[1]! && n.max![0]! > 11.9);
    expect(beside("red")).toBe(true);
    expect(beside("body")).toBe(true);
    expect(at(jet, SKIN, "frameBlack").hi[1]!).toBeGreaterThan(4.5);
  });

  // regression: the lamps sat small and high on a flat face
  it("sets square lamps low in a recessed panel", () => {
    for (const m of [shuttle, jet]) {
      const head = at(m, `${NOSE}lamps`, "lampHead"), tail = at(m, `${NOSE}lamps`, "lampTail");
      expect(head.hi[1]!).toBeLessThan(1.8);
      expect(head.hi[2]!).toBeGreaterThan(tail.hi[2]!);
      expect(head.hi[0]!).toBeLessThan(at(m, SKIN, "red").hi[0]! - 0.03);
    }
  });

  // regression: the face tapered to a point; it is wide up to the round dome
  it("keeps the face wide under a round roof", () => {
    const cap = at(shuttle, SKIN, "red");
    expect(cap.hi[1]!).toBeCloseTo(4.11, 1);
    const top = shuttle.filter((n) => n.id.startsWith(SKIN) && n.material === "red" && n.max![1]! > 4.05);
    expect(Math.max(...top.map((n) => n.max![2]!))).toBeGreaterThan(1);
  });

  // regression: the large lettering was missing
  it("letters every car of its livery on both sides", () => {
    for (const side of ["lettering/", "lettering-2/"]) {
      const large = (m: LeafNode[], mat: string) => Math.max(0, ...m.filter((n) => `${n.id.replace(/\/[^/]*$/, "")}/` === side && n.material === mat).map((n) => n.max![0]! - n.min![0]!));
      for (const m of [shuttle, coach]) expect(large(m, "white"), side).toBeGreaterThan(2);
      for (const m of [jet, jetCoach]) expect(large(m, "ink"), side).toBeGreaterThan(2);
      expect(large(coach, "ink"), side).toBeGreaterThan(1.2);
    }
    expect(at(coach, "lettering/weasel", "weasel").size[0]!).toBeGreaterThan(1.5);
    expect(shuttle.some((n) => n.material === "weasel")).toBe(false);
    expect(jetCoach.some((n) => n.material === "weasel")).toBe(false);
  });

  it("keeps the coupling planes and the budgets, with no flickering faces near or far", () => {
    for (const livery of ["cityShuttle", "cityjet"]) for (const unit of ["drivingTrailer", "coach", "train"]) {
      const m = obbCityShuttle({ unit, livery, cars: "3" }), lod = obbCityShuttleLod({ unit, livery, cars: "3" }), n = unit === "train" ? 3 : 1;
      const box = at(car({ unit, livery, cars: "3" }), "");
      expect(box.size[0]!, unit).toBeCloseTo(unit === "drivingTrailer" ? 27.1 : unit === "coach" ? 26.8 : 80.7, 2);
      expect(box.lo[1]!, unit).toBeCloseTo(0, 5);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000 * n);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100 * n);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), `${unit} ${livery}`).toEqual([]);
    }
  });
});
