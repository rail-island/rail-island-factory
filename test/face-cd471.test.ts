// What makes the CD 471 CityElefant recognisable (docs/models/czech-emus.md, assets/cd-471/SOURCES.md):
// one tall windscreen with round corners, separate round lamps on the painted face, the smooth dome
// curving up from it, and three cars that each have their own doors, windows and stripes.
import { beforeAll, describe, expect, it } from "vitest";
import { cd471 } from "../generator/emu471.ts";
import { JOIN_471 } from "../generator/cd471Face.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const car = (unit: string, variant = "cd471"): LeafNode[] => leaves(cd471({ unit, variant }).sourceTree("x", "x").root).filter((n) => n.tri[1] > 0);
const box = (nodes: LeafNode[], re: RegExp) => {
  const g = nodes.filter((n) => re.test(n.id));
  expect(g.length, String(re)).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};
const size = (b: ReturnType<typeof box>, i: number): number => b.max[i]! - b.min[i]!;
const count = (nodes: LeafNode[], re: RegExp): number => new Set(nodes.map((n) => re.exec(n.id)?.[0]).filter((x) => x)).size;

describe("CD 471 face", () => {
  let early: LeafNode[], later: LeafNode[];
  beforeAll(() => { early = car("motorCar"); later = car("motorCar", "cdBlue"); });

  it("has one tall pane across the centre line, taller on the later units", () => {
    for (const [nodes, high] of [[early, 0.8], [later, 1]] as [LeafNode[], number][]) {
      const pane = box(nodes, /^cab\/mask\/windscreen\//);
      expect(size(pane, 1)).toBeGreaterThan(high);
      expect(size(pane, 2)).toBeGreaterThan(1.7);
      expect(size(pane, 2)).toBeLessThan(2);
      expect(pane.max[2]).toBeCloseTo(-pane.min[2]!, 2);
      // a thin rubber round it, no post in the middle
      expect(size(box(nodes, /^cab\/mask\/windscreen-frame\//), 2) - size(pane, 2)).toBeLessThan(0.12);
    }
  });

  it("carries large round lamps apart from each other under the windscreen: three a side, later two", () => {
    for (const [nodes, n] of [[early, 3], [later, 2]] as [LeafNode[], number][]) {
      const lamps = box(nodes, /^cab\/lamps\/lamp-1\//);
      expect(lamps.max[1]).toBeLessThan(box(nodes, /^cab\/mask\/windscreen-frame\//).min[1]!);
      expect(size(lamps, 1)).toBeGreaterThan(0.2);
      expect(size(lamps, 2)).toBeGreaterThan(n * size(lamps, 1));
    }
    expect(count(early, /^cab\/mask\/front-stripe\//)).toBe(1);
    expect(count(later, /^cab\/mask\/front-stripe\//)).toBe(0);
  });

  it("curves smoothly back into the roof", () => {
    // the join runs steadily back with height, each step flatter than the one before
    const slope = JOIN_471.slice(1).map(([y, d], i) => (d - JOIN_471[i]![1]) / (y - JOIN_471[i]![0]));
    for (let i = 1; i < slope.length; i++) expect(slope[i]!).toBeGreaterThanOrEqual(slope[i - 1]! - 1e-9);
    const top = box(early, /^cab\/top-lamp\//), pane = box(early, /^cab\/mask\/windscreen\//);
    expect(top.min[1]).toBeGreaterThan(pane.max[1]!);
    expect(top.max[0]).toBeLessThan(pane.max[0]!);
  });
});

describe("CD 471 cars", () => {
  it("gives each car its own window rows, a cab door on one side only and two doors a side", () => {
    const rows = ["motorCar", "trailer", "drivingTrailer"].map((unit) => {
      const n = car(unit);
      for (const s of ["right", "left"]) expect(count(n, new RegExp(`^body/${s}-side/doors/door-\\d+/`))).toBe(2);
      expect(n.some((x) => x.id.startsWith("cab/right-cab-side/cab-door/"))).toBe(unit !== "trailer");
      expect(n.some((x) => x.id.startsWith("cab/left-cab-side/cab-door/"))).toBe(false);
      return ["upper", "lower", "end"].map((w) => count(n, new RegExp(`^body/right-side/${w}-windows/window-\\d+/`))).join();
    });
    expect(new Set(rows).size).toBe(3);
  });

  it("has no flickering surfaces and stays within the budget in every car and livery", () => {
    for (const unit of ["motorCar", "trailer", "drivingTrailer"])
      for (const variant of ["cd471", "cd675", "cdBlue"]) {
        const m = cd471({ unit, variant });
        expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
        expect(findCoplanarOverlaps(m.toGlb("test")), `${unit} ${variant}`).toEqual([]);
      }
  });
});
