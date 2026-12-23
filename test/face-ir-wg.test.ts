// What makes the Indian WG 10491 recognisable (docs/models/india-trains.md, "WG"): the small door on the bolted silver
// front, the boiler down behind a continuous board, the cylinder and its valve in one tall casing, the full motion.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { FRONT, SB } from "../generator/inWg";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { irWg, irWgLod } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof irWg>;
const parts = (m: Model): LeafNode[] => {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  return leaves(m.sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
};
const box = (m: Model, id: string) => {
  const ps = parts(m).filter((p) => p.id.includes(id));
  expect(ps.length, id).toBeGreaterThan(0);
  const of = (f: (...v: number[]) => number, k: "min" | "max") => [0, 1, 2].map((i) => f(...ps.map((p) => p[k]![i]!)));
  return { min: of(Math.min, "min"), max: of(Math.max, "max") };
};
/** The engine's source x (from the buffer heads) of a model X. */
const x = (X: number) => 7.525 - X;

describe("the Indian WG", () => {
  const m = irWg();
  it("has a small round door with its hinge on a bolted silver front", () => {
    const front = box(m, "smokebox-front"), door = box(m, "smokebox-door"), hinge = box(m, "door-hinge");
    expect(front.max[1]! - front.min[1]!).toBeGreaterThan(2.1);
    expect(door.max[1]! - door.min[1]!).toBeLessThan(1.3);
    expect(parts(m).filter((p) => p.id.includes("smokebox-front") && p.material === "bolt").length).toBeGreaterThanOrEqual(32);
    // the hinge is on the engine's left
    expect(hinge.max[2]!).toBeLessThan(-0.3);
    expect(hinge.min[2]!).toBeLessThan(-0.55);
  });
  it("shows no daylight between the boiler and the board, which runs unbroken from the front plates to the cab", () => {
    const board = box(m, "running-board"), barrel = box(m, "barrel");
    expect(barrel.min[1]!).toBeLessThan(board.min[1]! - 0.2);
    expect(SB.y - SB.r).toBeLessThan(2);
    expect(x(board.max[0]!)).toBeCloseTo(FRONT[0]![0], 2);
    expect(x(board.min[0]!)).toBeGreaterThan(12.6);
  });
  it("carries the piston valve over the cylinder in one tall casing, a steam pipe up to the board", () => {
    const c = box(m, "cylinder-right");
    expect(c.min[1]!).toBeLessThan(0.42);
    expect(c.max[1]!).toBeGreaterThan(2.2);
    const casing = parts(m).filter((p) => p.id.includes("cylinder-right") && p.material === "maroon");
    expect(Math.max(...casing.map((p) => p.max![1]! - p.min![1]!))).toBeGreaterThan(1.3);
  });
  it("has rods on all four drivers and the Walschaerts gear on both sides", () => {
    for (const side of ["right", "left"]) {
      const rod = box(m, `coupling-rod-${side}`);
      expect(rod.max[0]! - rod.min[0]!).toBeGreaterThan(5.4);
      for (const id of ["main-rod", "crosshead", "expansion-link", "eccentric-rod", "radius-rod", "combination-lever"]) box(m, `${id}-${side}`);
    }
  });
  it("keeps the silver front, the headlamp and the board in the distant model, and a tender on two bogies", () => {
    const low = irWgLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    const ids = parts(low).map((p) => p.id).join(" ");
    for (const id of ["smokebox-front", "headlamp", "beam", "board-edge"]) expect(ids).toContain(id);
    expect(irWg({ unit: "tender" }).rig!.supports!.map((s) => s.axles)).toEqual([2, 2]);
  });
  it("stays free of flicker as its rods turn", () => {
    const glb = m.toGlb("wg") as never, n = sampleCount(glb);
    expect(n).toBeGreaterThan(4);
    for (let k = 0; k < n; k++) expect(findCoplanarOverlaps(poseGlb(glb, k)), `sample ${k}`).toEqual([]);
  });
});
