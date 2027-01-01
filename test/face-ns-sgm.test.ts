// What makes the NS SGM recognisable (docs/models/netherlands-trains.md, assets/ns-sgm/SOURCES.md): the
// outer windscreen panes wrapped round the corners to the cab door, the lamp housings under the crease,
// the red cover over the coupler in its open bay, the SGMm's blue front in one curve up to the roof's
// edge, five and four windows between three doors, and one pantograph on a unit.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { SGM, SGM_M } from "../generator/nlSgm.ts";
import { REACH, SHOULDER, SWEEP } from "../generator/nlSgmFace.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-sgm";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the face's crease on a lone end car. */
const TIP = SGM.endLength / 2 - REACH;

describe("NS SGM", () => {
  const cars = new Map<string, LeafNode[]>();
  const box = (from: LeafNode[], part: string, mat: string, keep: (n: LeafNode) => boolean = () => true) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && keep(n));
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const right = (n: LeafNode): boolean => n.min![2]! > 0;
  const car = (livery: string): LeafNode[] => cars.get(livery)!;
  beforeAll(() => { for (const livery of ["yellowGrey", "sprinter"]) cars.set(livery, leaves(DESIGNS.get(ID)!.build({ unit: "endCar", livery }).sourceTree("x", "x").root)); });

  it("wraps the outer panes round the corners to the cab door", () => {
    for (const livery of ["yellowGrey", "sprinter"]) {
      const pane = box(car(livery), "skin/outer-panes", "cabGlass", right), door = box(car(livery), "right-paint/cab-door", "glass");
      expect(pane.max[0]! - pane.min[0]!).toBeGreaterThan(0.6);
      expect(pane.max[2]!).toBeGreaterThan(1.25);
      expect(pane.min[0]! - door.max[0]!).toBeLessThan(0.85);
      // the narrow door window sits lower than the pane's head
      expect(door.max[1]!).toBeLessThan(pane.max[1]! - 0.4);
    }
  });

  it("carries a head and a tail lamp in each housing under the crease", () => {
    const head = box(car("sprinter"), "pods", "lampHead", right), tail = box(car("sprinter"), "pods", "lampRed", right);
    expect(tail.min[2]!).toBeGreaterThan(head.max[2]!);
    expect(tail.max[1]!).toBeLessThan(1.75);
    expect(box(car("sprinter"), "marker-lamp", "lampHead").min[1]!).toBeGreaterThan(2.2);
  });

  it("hangs the coupler under a wide red cover in an open bay", () => {
    for (const livery of ["yellowGrey", "sprinter"]) {
      const cover = box(car(livery), "coupler/cover", "couplerRed");
      expect(cover.max[2]! - cover.min[2]!).toBeGreaterThan(0.55);
      const wall = box(car(livery), "bay/walls", "recess");
      expect(wall.max[2]! - wall.min[2]!).toBeGreaterThan(1.0);
      expect(TIP - wall.min[0]!).toBeGreaterThan(0.8);
      // the skirt comes down round it, far below the body
      expect(box(car(livery), "bay/floor", "under").min[1]!).toBeLessThan(0.55);
    }
  });

  it("runs the SGMm's blue front up in one curve to the roof's edge behind the cab", () => {
    for (let i = 1; i < SWEEP.length; i++) { expect(SWEEP[i]![0]).toBeGreaterThan(SWEEP[i - 1]![0]); expect(SWEEP[i]![1]).toBeGreaterThan(SWEEP[i - 1]![1]); }
    expect(SWEEP[SWEEP.length - 1]![1]).toBe(SHOULDER);
    const cab = box(car("sprinter"), "skin/blue-front", "frontBlue"), behind = box(car("sprinter"), "side-fields", "roofEdge");
    expect(cab.min[1]!).toBeCloseTo(SWEEP[0]![1], 1);
    expect(TIP - behind.min[0]!).toBeGreaterThan(2.3);
    // white stands above the side windows, and the emblem and name below them
    expect(SGM_M.liveries.sprinter!.bands[2]).toEqual([1.455, SHOULDER, "white"]);
    const logo = box(car("sprinter"), "right-paint/logo", "logoBlue");
    expect(logo.max[0]! - logo.min[0]!).toBeGreaterThan(2.3);
    expect(logo.max[1]!).toBeLessThan(1.95);
  });

  it("keeps five and four windows between an end car's three doors, a third door in the SGMm's middle car", () => {
    const { doors, windows } = SGM.layout!.end, starts = doors.filter((_, i) => i % 2 === 0).map((d) => d[0]);
    expect(starts).toHaveLength(3);
    expect([0, 1].map((i) => windows.filter((w) => w[0] > starts[i]! && w[0] < starts[i + 1]!).length)).toEqual([5, 4]);
    expect(SGM.layout!.middle.doors).toHaveLength(4);
    expect(SGM_M.layout!.middle.doors).toHaveLength(6);
  });

  it("raises one pantograph a unit, over the leading car's inner end", () => {
    const train = leaves(DESIGNS.get(ID)!.build({ unit: "train", cars: "3" }).sourceTree("x", "x").root);
    const carbon = train.filter((n) => n.id.includes("pantograph") && n.max![1]! > 5);
    expect(carbon.length).toBeGreaterThan(0);
    const xs = carbon.flatMap((n) => [n.min![0]!, n.max![0]!]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(3);
    expect(SGM.endPantograph).toBe("lead");
  });

  it("stays within its budget with no face lying on another", () => {
    for (const livery of ["yellowGrey", "sprinter"]) for (const unit of ["endCar", "middleCar"]) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(toGlb(ID, m))).toEqual([]);
    }
  });
});
