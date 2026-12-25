// What makes the NS Mat '46 the "Muizenneus" (docs/models/netherlands-trains.md, assets/ns-mat46/SOURCES.md):
// the high silver dome, seven panes with strongly slanted posts round the nose, the pantograph standing on two
// streamlined humps, the silver skirt curving in under the car - and the green and the yellow unit kept apart.
import { beforeAll, describe, expect, it } from "vitest";
import { MAT46, mat46Series } from "../generator/nlMat46.ts";
import { FOOT, POSTS, QUARTER, SHOULDER, SIDE_WINDOW, sweepBack } from "../generator/nlMat46Face.ts";
import { SKIRT_SECTION } from "../generator/nlMat46Car.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-mat46";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the face's tip on a lone car. */
const TIP = MAT46.endLength / 2 - 0.4;

describe("NS Mat '46", () => {
  let green: LeafNode[], yellow: LeafNode[], train: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat?: string) => {
    const g = from.filter((n) => n.id.includes(part) && (!mat || n.material === mat) && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { green = car({ unit: "endCar" }); yellow = car({ unit: "endCar", livery: "yellowGrey" }); train = car({ unit: "train" }); });

  it("rises to a high dome behind the front, not to a low flat roof", () => {
    const dome = box("cab-face/skin", green, "roofG");
    // 0.5 m of dome over the red band already at the cab's door, the crown higher still behind it
    expect(dome.max[1]! - SHOULDER).toBeGreaterThan(0.45);
    expect(MAT46.C).toBeGreaterThan(3.9);
    expect(TIP - dome.max[0]!).toBeLessThan(0.55);
  });

  it("stands the pantograph on two humps beside the crown, with no slab under it", () => {
    for (const side of ["left-hump", "right-hump"]) {
      const h = box(side, green, "roofG");
      expect(h.max[1]!).toBeGreaterThan(4.05);
      expect(h.max[0]! - h.min[0]!).toBeGreaterThan(3);
      expect(Math.min(Math.abs(h.min[2]!), Math.abs(h.max[2]!))).toBeGreaterThan(0.3);
    }
    expect(box("frame", green, "pantographFrame").min[1]!).toBeGreaterThan(4.05);
  });

  it("wraps seven panes round the nose, the outer posts leaning outward", () => {
    expect(POSTS.outer[1] - POSTS.outer[0]).toBeGreaterThan(0.13);
    expect(POSTS.outer[1] - POSTS.outer[0]).toBeGreaterThan(2 * (POSTS.inner[1] - POSTS.inner[0]));
    // the side window is a pane of its own behind a green post, narrower than it is high
    expect(SIDE_WINDOW.front[0] - QUARTER.back[0]).toBeGreaterThan(0.05);
    const glass = box("cab-face/skin", green, "screen");
    expect(glass.max[1]! - glass.min[1]!).toBeCloseTo(0.74, 1);
    expect(TIP - glass.min[0]!).toBeLessThan(1.35);
    // round in plan: the front falls back from the centre line on
    expect(sweepBack(0.5)).toBeGreaterThan(0.15);
  });

  it("hangs a silver skirt curving in under the car, over the red line's hem", () => {
    const skirt = box("skirt", green, "silver");
    expect(skirt.min[1]!).toBeLessThan(0.4);
    expect(skirt.max[1]!).toBeLessThan(FOOT + 0.01);
    expect(skirt.max[0]! - skirt.min[0]!).toBeGreaterThan(12);
    expect(SKIRT_SECTION[0]![1] - SKIRT_SECTION[SKIRT_SECTION.length - 1]![1]).toBeGreaterThan(0.5);
    const line = box("body/shell", green, "red");
    expect(line.min[1]!).toBeCloseTo(1.03, 2);
  });

  it("keeps units 273 and 279 apart", () => {
    expect(mat46Series().liveries["green"]!.number).toBe("273");
    expect(mat46Series({ livery: "yellowGrey" }).liveries["yellowGrey"]!.number).toBe("279");
    expect(green.some((n) => n.id.includes("headlamps"))).toBe(true);
    expect(yellow.some((n) => n.id.includes("headlamps"))).toBe(false);
    expect(yellow.some((n) => n.id.includes("lamp-panels"))).toBe(true);
    // the passenger doors grey, the luggage room's door yellow like the body
    expect(yellow.filter((n) => n.id.includes("door-1/leaf")).some((n) => n.material === "grey")).toBe(false);
    expect(yellow.filter((n) => n.id.includes("door-2/leaf")).some((n) => n.material === "grey")).toBe(true);
    // the second class figures of the Bk are in the train only
    expect(train.length).toBeGreaterThan(green.length);
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const livery of ["green", "yellowGrey"]) for (const [unit, cars] of [["endCar", 1], ["train", 2]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(findCoplanarOverlaps(toGlb(ID, m)), `${livery} ${unit}`).toEqual([]);
    }
    const all = box("", green);
    expect(all.max[2]! + all.min[2]!).toBeCloseTo(0, 3);
  });
});
