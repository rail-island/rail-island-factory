import { describe, expect, it } from "vitest";
import { animalRailTrolley, animalRailTrolleyLod } from "../generator/animalRail";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { VehicleRig } from "../generator/rig";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodes = leaves(animalRailTrolley({ team: "none" }).sourceTree("proc-vehicle-animal-rail-trolley", "Platelayers' Trolley").root);
const at = (part: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && n.min);
  expect(ns.length, part).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};

describe("the platelayers' trolley, drawn from its photographs", () => {
  // regression: the platform was two layers of thick timber
  it("has a thin platform in a shallow steel edge", () => {
    const p = at("platform/");
    expect(p.hi[1]! - p.lo[1]!).toBeLessThanOrEqual(0.06);
    expect(new Set(at("platform/edge").ns.map((n) => n.material))).toEqual(new Set(["edgeSteel"]));
  });

  // regression: six lengthwise planks with gaps
  it("lays two plain sheets with one crosswise joint", () => {
    const sheets = nodes.filter((n) => n.id.includes("platform/sheets") && n.material === "deckSheet");
    const joints = nodes.filter((n) => n.id.includes("platform/sheets") && n.material === "joint");
    expect(joints.length).toBeGreaterThan(0);
    const joint = joints[0]!;
    expect(joint.max![0]! - joint.min![0]!).toBeLessThan(0.05);
    expect(joint.max![2]! - joint.min![2]!).toBeGreaterThan(1.5);
    for (const s of sheets) expect(s.max![2]! - s.min![2]!).toBeGreaterThan(1.5);
  });

  // regression: the wheels were hidden far under the deck
  it("stands on flanged wheels clear below the platform and close to its sides", () => {
    const w = at("right-wheel/");
    const p = at("platform/");
    expect(w.lo[1]!).toBeGreaterThanOrEqual(-0.001);
    expect(p.lo[1]! - w.hi[1]!).toBeGreaterThan(0.03);
    expect(p.hi[2]! - w.hi[2]!).toBeLessThan(0.07);
  });

  it("keeps the hitch, the seats' height and the distant model's platform", () => {
    const rig = animalRailTrolley().rig as VehicleRig;
    expect(rig.sections![1]!.pivot[0]).toBeCloseTo(1.22, 3);
    expect(at("front-bench/").hi[1]).toBeCloseTo(1.04, 3);
    expect(at("rear-bench/").hi[1]).toBeCloseTo(1.04, 3);
    expect(animalRailTrolleyLod({ team: "none" }).triangleCount()).toBeLessThanOrEqual(200);
  });
});
