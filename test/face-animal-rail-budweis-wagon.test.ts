import { describe, expect, it } from "vitest";
import { animalRailBudweisWagon, animalRailBudweisWagonLod } from "../generator/animalRail";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { VehicleRig } from "../generator/rig";
import { findCoplanarOverlaps } from "../generator/coplanar";

const model = animalRailBudweisWagon({ team: "none" });
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodes = leaves(model.sourceTree("proc-vehicle-animal-rail-budweis-wagon", "Wagon").root);
const at = (part: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && n.min);
  expect(ns.length, part).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};

describe("the Budweis-Linz goods wagon, drawn from its photographs", () => {
  // regression: a tall straight plank box with three posts
  it("has low sides of close stakes leaning outward to a round rail, wide over the wheels", () => {
    for (const s of ["right", "left"]) expect(at(`${s}-side/stakes`).ns.length).toBe(11);
    const stakes = at("right-side/stakes");
    expect(stakes.hi[1]! - stakes.lo[1]!).toBeLessThan(0.4);
    // a stake is 0.055 m thick: the rest of its reach across is its lean
    expect(stakes.hi[2]! - stakes.lo[2]!).toBeGreaterThan(0.1);
    expect(at("right-side/rail").hi[2]! - 0.768).toBeGreaterThan(0.2);
  });

  // regression: axles 1.6 m apart near the body's ends
  it("stands on wheels close together under the middle", () => {
    const front = at("wheelset-1/");
    const rear = at("wheelset-2/");
    const gap = front.lo[0]! - rear.hi[0]!;
    expect(gap).toBeGreaterThan(0.1);
    expect(gap).toBeLessThan(0.25);
    expect(at("right-sill").hi[0]! - front.hi[0]!).toBeGreaterThan(0.8);
    expect(front.lo[1]!).toBeGreaterThanOrEqual(-0.001);
  });

  // regression: closed plank ends
  it("is open at both ends but for one bar between the rails", () => {
    for (const e of ["front-end", "rear-end"]) {
      const bar = at(`${e}/end-bar`);
      expect(bar.lo[1]!).toBeGreaterThan(1.55);
      expect(bar.hi[2]! - bar.lo[2]!).toBeGreaterThan(1.8);
    }
    const inEnd = nodes.filter((n) => n.min && n.min[0]! > 1.72 && n.max![1]! > 1.35 && n.min[1]! < 1.55 && Math.abs(n.min[2]! + n.max![2]!) < 0.2);
    expect(inEnd).toEqual([]);
  });

  // regression: bare axles with a gap above them
  it("fills the space between axles and deck with timber", () => {
    const [cross, beams, bolster] = [at("underframe/cross-beams"), at("underframe/longitudinal-beams"), at("underframe/front-bolster")];
    expect(cross.hi[1]!).toBeGreaterThanOrEqual(at("right-sill").lo[1]!);
    expect(beams.hi[1]!).toBeGreaterThanOrEqual(cross.lo[1]!);
    expect(bolster.hi[1]!).toBeGreaterThanOrEqual(beams.lo[1]!);
    expect(bolster.lo[1]!).toBeLessThan(0.45);
  });

  it("has the bent brake lever on its left side only, down to a block between the wheels", () => {
    const lever = at("brake/lever");
    expect(lever.hi[2]!).toBeLessThan(0);
    expect(lever.hi[0]!).toBeGreaterThan(1.6);
    expect(lever.lo[1]!).toBeLessThan(0.35);
    const block = at("brake/block");
    expect(block.lo[0]!).toBeGreaterThan(at("wheelset-2/").hi[0]! - 0.09);
  });

  it("keeps the hitch and the size over couplings, without flicker", () => {
    const rig = animalRailBudweisWagon().rig as VehicleRig;
    expect(rig.sections![1]!.pivot).toEqual([1.91, 0.88, 0]);
    const draw = at("draw-iron");
    expect(draw.hi[0]! - draw.lo[0]!).toBeCloseTo(3.86, 1);
    expect(findCoplanarOverlaps(model.toGlb("t"))).toEqual([]);
    expect(findCoplanarOverlaps(animalRailBudweisWagonLod({ team: "none" }).toGlb("t"))).toEqual([]);
    expect(animalRailBudweisWagonLod({ team: "none" }).triangleCount()).toBeLessThanOrEqual(350);
  });
});
