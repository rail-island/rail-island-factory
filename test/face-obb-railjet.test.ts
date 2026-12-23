// What makes the OBB Railjet's control car recognisable (docs/models/austria-units.md, assets/obb-railjet/SOURCES.md):
// the tall face under a domed brow, the dark hood round the windscreen, the small quarter-round cab window, the
// paint's one smooth curve round the leading bogie, and each car's and livery's own windows and doors.
import { beforeAll, describe, expect, it } from "vitest";
import { obbRailjet, obbRailjetLod } from "../generator/atRailjet.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { toGlb } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** The buffer plane of a lone control car. */
const TIP = 26.85 / 2;

describe("OBB Railjet control car", () => {
  let obb: LeafNode[], cd: LeafNode[];
  const tree = (v: ParamValues) => leaves(obbRailjet(v).sourceTree("x", "x").root).filter((n) => n.min && n.max);
  const of = (re: RegExp, from: LeafNode[], mat: string) => from.filter((n) => re.test(n.id) && n.material === mat);
  const box = (g: LeafNode[]) => {
    expect(g.length).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    obb = tree({ unit: "endCar", livery: "obb" });
    cd = tree({ unit: "endCar", livery: "cd" });
  });

  it("stands a steep, tall face under a domed brow", () => {
    const skin = obb.filter((n) => /\/face\/skin\//.test(n.id));
    /** How far behind the buffers the skin's foremost place lies near a height. */
    const back = (y: number) => TIP - Math.max(...skin.filter((n) => n.min![1]! <= y && n.max![1]! >= y).map((n) => n.max![0]!));
    // the lower face is nearly upright, the brow over 3.6 m still within 2 m of the buffers
    expect(back(2.2) - back(1.5)).toBeLessThan(0.4);
    expect(back(3.6)).toBeLessThan(2);
    expect(box(skin).max[1]).toBeGreaterThan(3.95);
  });

  it("wraps the windscreen in a dark hood that keeps the red off it", () => {
    const hood = box(of(/\/face\/skin\//, obb, "cap")), screen = box(of(/\/face\/skin\//, obb, "screenGlass"));
    expect(hood.max[2]! - screen.max[2]!).toBeGreaterThan(0.05);
    expect(hood.min[1]).toBeLessThan(screen.min[1]!);
    expect(hood.max[1]).toBeGreaterThan(screen.max[1]! + 0.2);
  });

  it("has a small cab side window beside the windscreen", () => {
    for (const t of [obb, cd]) {
      const w = box(of(/\/face\/skin\//, t, "cabGlass"));
      expect(w.max[0]! - w.min[0]!).toBeLessThan(1.3);
      expect(w.max[1]! - w.min[1]!).toBeLessThan(1.2);
    }
  });

  it("carries the paint round the bogie in many short steps, each livery its own", () => {
    const steps = (t: LeafNode[], mat: string) => new Set(of(/\/front-paint\//, t, mat).filter((n) => n.min![2]! > 0).map((n) => `${n.max![0]!.toFixed(1)} ${n.min![1]!.toFixed(1)}`)).size;
    expect(steps(obb, "greyL")).toBeGreaterThan(6);
    expect(steps(cd, "navy")).toBeGreaterThan(5);
    expect(of(/\/front-paint\//, cd, "greyL")).toHaveLength(0);
  });

  it("gives each car and livery its own windows and doors", () => {
    const n = (v: ParamValues, re: RegExp) => new Set(tree(v).flatMap((l) => { const m = re.exec(l.id); return m ? [m[0]] : []; })).size;
    const win = /right-side\/windows-\d\/window-\d+/, door = /right-side\/doors-\d+\/door-\d+|right-side\/doors\/door-\d+/;
    expect(n({ unit: "endCar", livery: "obb" }, win)).toBe(7);
    expect(n({ unit: "endCar", livery: "cd" }, win)).toBe(8);
    expect(n({ unit: "middleCar" }, win)).toBe(10);
    expect(n({ unit: "middleCar" }, door)).toBe(2);
    expect(n({ unit: "restaurant" }, door)).toBe(1);
  });

  it("keeps every car within its triangles and free of flicker", () => {
    for (const livery of ["obb", "cd"]) for (const unit of ["endCar", "middleCar", "restaurant"]) {
      const m = obbRailjet({ unit, livery });
      expect(m.exteriorTriangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(15_000);
      expect(findCoplanarOverlaps(toGlb("x", m)), `${unit} ${livery}`).toEqual([]);
      expect(obbRailjetLod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
