import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-db-ice4";
const build = (params: Record<string, string>) => DESIGNS.get(ID)!.build(params);
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const car = (unit: string, livery = "dbIce"): LeafNode[] => {
  const key = `${unit}/${livery}`;
  if (!cache.has(key)) cache.set(key, leaves(build({ unit, livery }).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(key)!;
};
const at = (nodes: LeafNode[], part: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && (!mat || n.material === mat));
  expect(ns.length, `${part} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const SKIN = "nose/skin", TIP = 29.106 / 2;

describe("DB ICE 4 (class 412), drawn from its photographs", () => {
  // regression: the dark mask ran up over the roof; at Hannover it ends 3.4 m behind the tip under a white dome
  it("ends the windscreen's mask under a white dome with a lamp at its head", () => {
    const m = car("endCar"), mask = at(m, SKIN, "mask"), glass = at(m, SKIN, "screenGlass"), lamp = at(m, SKIN, "lampHead"), nose = at(m, SKIN, "body");
    expect(TIP - mask.lo[0]!).toBeCloseTo(3.44, 1);
    expect(mask.hi[1]!).toBeLessThan(3.55);
    expect(nose.hi[1]!).toBeCloseTo(3.87, 1);
    expect(glass.size[0]!).toBeCloseTo(1.16, 1);
    expect(lamp.hi[1]!).toBeGreaterThan(glass.hi[1]!);
  });

  // regression: the headlamps were loose round dots
  it("sets two lamps under slats in one dark framed panel a side", () => {
    const m = car("endCar"), rim = at(m, SKIN, "lampRim"), head = at(m, SKIN, "lampHead"), tail = at(m, SKIN, "lampTail"), slats = at(m, SKIN, "slatG");
    expect(rim.hi[2]!).toBeLessThan(0.85);
    expect(tail.lo[1]!).toBeGreaterThan(rim.lo[1]!);
    expect(tail.hi[1]!).toBeLessThan(rim.hi[1]!);
    expect(head.lo[1]!).toBeLessThan(tail.lo[1]!);
    expect(slats.lo[1]!).toBeGreaterThan(tail.lo[1]!);
  });

  // regression: the front bogie stood free; an arched fairing stands off the skirt over both of the end car's bogies
  it("covers the end car's bogies with arched fairings and leaves the other cars' free", () => {
    const m = car("endCar"), f = at(m, "bogie-fairing");
    expect(TIP - f.hi[0]!).toBeCloseTo(3.26, 1);
    expect(TIP - f.lo[0]!).toBeCloseTo(24.48 + 1.44, 1);
    expect(f.lo[1]!).toBeGreaterThan(0.4);
    expect(f.hi[1]!).toBeLessThan(0.75);
    expect(car("middleCar").some((n) => n.id.includes("bogie-fairing"))).toBe(false);
  });

  it("runs the stripe round the hatch, green on the end cars of the second livery alone", () => {
    expect(at(car("endCar"), SKIN, "stripe").hi[0]!).toBeCloseTo(TIP, 1);
    expect(at(car("endCar", "greenStripe"), SKIN, "green").hi[0]!).toBeCloseTo(TIP, 1);
    expect(car("middleCar", "greenStripe").some((n) => n.material === "green")).toBe(false);
  });

  it("stands the pantograph on a lowered roof", () => {
    const seat = at(car("middleCar"), "pantograph", "pantograph");
    expect(seat.lo[1]!).toBeLessThan(4.1);
    expect(at(car("endCar"), "", "roofG").hi[1]!).toBeCloseTo(4.1, 2);
  });

  it("puts a restaurant car without doors into the train", () => {
    const m = build({ unit: "train", cars: "4", livery: "dbIce" });
    const lettered = leaves(m.sourceTree("x", "x").root).filter((n) => n.material === "logoRed" && n.min && n.max![0]! - n.min[0]! > 2);
    expect(lettered.length).toBeGreaterThan(0);
  });

  it("keeps the wheels on the rail and the budgets, with no flickering faces near or far", () => {
    for (const livery of ["dbIce", "greenStripe"]) for (const unit of ["endCar", "middleCar"]) {
      const m = build({ unit, livery }), lod = DESIGNS.get(ID)!.buildLod({ unit, livery }), name = `${unit} ${livery}`;
      expect(at(car(unit, livery), "", "tread").lo[1]!, name).toBeCloseTo(0, 5);
      expect(m.exteriorTriangleCount(), name).toBeLessThanOrEqual(16_000);
      expect(lod.triangleCount(), name).toBeLessThanOrEqual(100);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), name).toEqual([]);
      // regression: a body reshaped without its crown gave the distant model corners that are not numbers
      const far = leaves(lod.sourceTree("x", "x").root).filter((n) => n.min);
      expect(far.every((n) => [...n.min!, ...n.max!].every((v) => Number.isFinite(v))), name).toBe(true);
    }
  });
});
