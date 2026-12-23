// What makes the NS SNG recognisable (docs/models/netherlands-trains.md, assets/ns-sng/SOURCES.md): the
// yellow front between tall wedge lamps, the clean white band round the pointed cab window, the cab door
// close behind it, and under the blue the white band over the yellow line, both stepping up over the bogies.
import { beforeAll, describe, expect, it } from "vitest";
import { SNG } from "../generator/nlSng.ts";
import { END_DOORS, MIDDLE_DOORS } from "../generator/nlSngCar.ts";
import { JOIN, REACH } from "../generator/nlSngFace.ts";
import { DESIGNS } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { toGlb } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-sng";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the bumper's crest on an end car. */
const TIP = SNG.endLength / 2 - REACH;

describe("NS SNG", () => {
  let end: LeafNode[], middle: LeafNode[];
  const car = (unit: string) => leaves(DESIGNS.get(ID)!.build({ unit }).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string, keep: (n: LeafNode) => boolean = () => true) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && keep(n));
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const right = (n: LeafNode): boolean => n.min![2]! > 0;
  beforeAll(() => { end = car("endCar"); middle = car("middleCar"); });

  it("wraps tall wedge lamps round the nose's corners", () => {
    const lamp = box("skin/lamp-rims", end, "black", right);
    expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.42);
    expect(lamp.max[2]! - lamp.min[2]!).toBeGreaterThan(0.4);
    // it climbs back along the corner
    expect(lamp.max[0]! - lamp.min[0]!).toBeGreaterThan(0.35);
    // the headlight sits low toward the middle, the tail light high outside
    const head = box("lamps/headlight", end, "lampHead", right), tail = box("lamps/tail-light", end, "lampRed", right);
    expect(tail.min[1]!).toBeGreaterThan(head.min[1]!);
    expect(tail.max[2]!).toBeGreaterThan(head.max[2]!);
  });

  it("keeps the white band between the pointed cab window and the blue wedge", () => {
    const pane = box("skin/side-window-surround", end, "black", right), wedge = box("skin/blue-wedge", end, "blue", right);
    expect(TIP - pane.max[0]!).toBeGreaterThan(0.9);
    expect(pane.min[1]!).toBeGreaterThan(1.95);
    // the wedge's point stands behind the window's and never reaches the lamp or the yellow front
    expect(wedge.max[0]!).toBeLessThan(pane.max[0]! - 0.2);
    expect(wedge.max[0]!).toBeLessThan(box("skin/lamp-rims", end, "black", right).min[0]! - 0.3);
    expect(wedge.min[1]!).toBeGreaterThan(1.0);
  });

  it("puts the cab door with its rails directly behind the cab window", () => {
    const door = box("right-paint/cab-door", end, "glass");
    expect(TIP - JOIN - door.max[0]!).toBeLessThan(0.5);
    expect(door.max[0]! - door.min[0]!).toBeLessThan(0.45);
    const rail = box("right-paint/cab-door", end, "handrail");
    expect(rail.max[1]! - rail.min[1]!).toBeGreaterThan(1.4);
  });

  it("carries the white band over the yellow line, low between the bogies", () => {
    for (const from of [end, middle]) {
      const white = box("right-paint/sill", from, "white"), yellow = box("right-paint/sill", from, "yellow");
      expect(white.min[1]!).toBeLessThan(0.81);
      expect(yellow.min[1]!).toBeLessThan(0.69);
      expect(yellow.min[1]!).toBeLessThan(white.min[1]! - 0.1);
    }
  });

  it("draws the emblem on the front and between the doors of every car", () => {
    const front = box("fittings/emblem", end, "logoGrey");
    expect((front.min[2]! + front.max[2]!) / 2).toBeCloseTo(0, 1);
    for (const [from, tip, doors] of [[end, TIP, END_DOORS], [middle, SNG.midLength / 2, MIDDLE_DOORS]] as const) {
      const e = box("right-paint/emblem", from, "logoBlue"), d = tip - (e.min[0]! + e.max[0]!) / 2;
      expect(d).toBeGreaterThan(doors[0]! + 1);
      expect(d).toBeLessThan(doors[1]! - 1);
      expect((e.max[0]! - e.min[0]!) / (e.max[1]! - e.min[1]!)).toBeGreaterThan(1.8);
    }
  });

  it("stays within its budget with no face lying on another", () => {
    for (const params of [{ unit: "endCar" }, { unit: "middleCar" }]) {
      const m = DESIGNS.get(ID)!.build(params);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(toGlb(ID, m))).toEqual([]);
    }
  });
});
