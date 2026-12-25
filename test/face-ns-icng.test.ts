// What makes the NS ICNG recognisable (docs/models/netherlands-trains.md, assets/ns-icng/SOURCES.md): the
// large black lamp housings wrapped round the nose's corners, the wide coupler opening between them, the
// black round the windscreen dipping deep into the yellow, the big lamp in the cap, and the dark skirt
// arched over full bogie frames.
import { beforeAll, describe, expect, it } from "vitest";
import { ICNG } from "../generator/nlIcng.ts";
import { REACH } from "../generator/nlIcngFace.ts";
import { END_BOGIE } from "../generator/nlIcngCar.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-icng";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the nose's tip on an end car. */
const TIP = ICNG.endLength / 2 - REACH;

describe("NS ICNG", () => {
  let end: LeafNode[], middle: LeafNode[];
  const car = (unit: string) => leaves(DESIGNS.get(ID)!.build({ unit }).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string, keep: (n: LeafNode) => boolean = () => true) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && keep(n));
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const right = (n: LeafNode): boolean => n.min![2]! > 0;
  beforeAll(() => { end = car("endCar"); middle = car("middleCar"); });

  it("wraps large black lamp housings round the nose's corners", () => {
    const lamp = box("skin/lamp-housings", end, "lampCover", right);
    expect(lamp.max[2]! - lamp.min[2]!).toBeGreaterThan(0.55);
    expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.4);
    expect(lamp.max[0]! - lamp.min[0]!).toBeGreaterThan(0.7);
    // the headlight inside, the tail light on its outer side
    const head = box("lamps/headlight", end, "lampHead", right), tail = box("lamps/tail-light", end, "lampRed", right);
    expect(head.max[2]! - head.min[2]!).toBeGreaterThan(0.12);
    expect(tail.min[2]!).toBeGreaterThan(head.max[2]!);
  });

  it("opens a wide coupler bay between the lamps", () => {
    const bay = box("fittings/bay", end, "recess");
    const width = bay.max[2]! - bay.min[2]!;
    expect(width).toBeGreaterThan(1.3);
    expect(width / (bay.max[1]! - bay.min[1]!)).toBeGreaterThan(1.4);
    // its edge reaches under the lamp housings, its top stays below them
    const lamp = box("skin/lamp-housings", end, "lampCover", right);
    expect(bay.max[2]!).toBeGreaterThan(lamp.min[2]!);
    expect(bay.max[1]!).toBeLessThan(lamp.min[1]!);
  });

  it("dips the black surround into the yellow under the windscreen", () => {
    const black = box("skin/black-surround", end, "black"), pane = box("skin/windscreen", end, "cabGlass");
    expect(pane.min[1]! - black.min[1]!).toBeGreaterThan(0.3);
    // lowest on the centre line, higher at the corners
    const low = (n: LeafNode): boolean => n.min![1]! < 2.15;
    expect(box("skin/black-surround", end, "black", low).max[2]!).toBeLessThan(0.7);
  
  });

  it("carries a prominent rounded lamp in the yellow cap", () => {
    const cap = box("skin/cap-lamp-housing", end, "black", right);
    expect(2 * cap.max[2]!).toBeGreaterThan(0.5);
    expect(cap.max[1]! - cap.min[1]!).toBeGreaterThan(0.2);
    expect(box("fittings/cap-lamp", end, "lampHead").max[2]!).toBeGreaterThan(0.06);
  });

  it("arches the skirt over full bogie frames", () => {
    const mid = TIP - END_BOGIE;
    const over = (n: LeafNode): boolean => n.min![2]! > 1 && n.min![0]! < mid && n.max![0]! > mid;
    expect(box("body/shell", end, "skirtG", over).min[1]!).toBeGreaterThan(0.85);
    expect(box("body/shell", end, "skirtG").min[1]!).toBeLessThan(0.6);
    for (const [from, part] of [[end, "truck-1/frame"], [middle, "axle-1/frame"]] as const) {
      expect(box(part, from, "airbag").max[2]!).toBeGreaterThan(1.1);
      expect(box(part, from, "damper").max[2]!).toBeGreaterThan(1.2);
    }
  });

  it("covers the roof with housings, mesh and cable loops", () => {
    for (const from of [end, middle]) for (const mat of ["mesh", "equipLight", "insulator", "cable"]) box("roof/roof-equipment", from, mat);
  });

  it("gives the five- and eight-car units their published doors, six and nine a side", () => {
    for (const [cars, doors] of [["5", 6], ["8", 9]] as const) {
      const ids = new Set(leaves(DESIGNS.get(ID)!.build({ unit: "train", cars }).sourceTree("x", "x").root).filter((n) => n.id.includes("right-side/doors") && n.id.includes("/leaf")).map((n) => n.id.replace(/\/leaf.*$/, "")));
      expect(ids.size).toBe(doors);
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
