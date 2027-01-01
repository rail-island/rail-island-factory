// What makes the Settebello recognisable (docs/models/fs-etr300.md): the lounge glazed right round its front, the driver's dome on the roof
// behind it, green cheeks with black buffer blocks and a red panel between them, and seven cars in three groups on ten bogies.
import { describe, expect, it } from "vitest";
import { ETR300_CARS, ETR300_LENGTHS, etr300Train, FS_ETR300_DESIGNS, fsEtr300, fsEtr300Lod } from "../generator/fsEtr300.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { toGlb } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const TIP = ETR300_LENGTHS.end / 2;
const UNITS = ["endCar", "middleCar", "kitchenCar"];

describe("FS ETR 300 Settebello", () => {
  const end = leaves(fsEtr300().sourceTree("x", "x").root);
  const box = (re: RegExp, mat?: string) => {
    const g = end.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };

  it("glazes the lounge right round its front and far back along both sides", () => {
    const g = box(/^cab-face\/skin/, "cabGlass");
    expect(g.max[0]).toBeGreaterThan(TIP - 0.6);
    expect(g.min[0]).toBeLessThan(TIP - 4.1);
    expect(g.min[2]).toBeLessThan(-1.3);
    expect(g.max[2]).toBeGreaterThan(1.3);
  });

  it("puts the driver's dome on the roof behind the lounge", () => {
    const g = box(/^dome\/panes/, "cabGlass");
    expect(g.min[1]).toBeGreaterThan(3.6);
    expect(g.max[1]).toBeGreaterThan(4.1);
    expect(g.max[0]).toBeLessThan(TIP - 3.5);
  });

  it("swells its green cheeks out past the side, a red panel and black buffer blocks at their front", () => {
    const cheeks = box(/^cheeks/, "green"), red = box(/^red-panel/, "red"), blocks = box(/^buffers/, "rubberBlock");
    expect(cheeks.max[2]).toBeGreaterThan(1.5);
    expect(cheeks.max[0]! - cheeks.min[0]!).toBeGreaterThan(6);
    expect(red.max[1]).toBeLessThan(1.4);
    expect(red.max[0]).toBeLessThan(cheeks.max[0]!);
    expect(blocks.max[0]).toBeCloseTo(TIP, 2);
  });

  it("makes the real train of 165.5 m in three groups on ten bogies", () => {
    const t = etr300Train(7);
    expect(t.map((s) => s.kind)).toEqual(["end", "side", "side", "kitchen", "side", "side", "end"]);
    expect(t[0]!.hi - t[6]!.lo).toBeCloseTo(165.5, 6);
    // a bogie under every joint inside a group and one at each group's ends
    const shared = t.filter((s) => s.shared[1]).length, own = t.reduce((a, s) => a + s.shared.filter((x) => !x).length, 0);
    expect([shared, own]).toEqual([4, 6]);
    expect(t.map((s) => s.pantograph)).toEqual([false, false, false, false, "lowered", "raised", false]);
    expect(fsEtr300({ unit: "train", cars: "7" }).rig?.sections?.length).toBe(7);
  });

  it("shares a bogie only with the neighbour that shares it too, at every length", () => {
    for (const n of ETR300_CARS) {
      const t = etr300Train(n);
      expect(t.length).toBe(n);
      for (let k = 0; k + 1 < n; k++) expect(t[k]!.shared[1], `${n} cars, joint ${k + 1}`).toBe(t[k + 1]!.shared[0]);
      for (const s of t) if (s.kind === "kitchen") expect(s.shared).toEqual([true, true]);
    }
  });

  it("keeps every car within its budget, without coplanar faces, its bogies under its body", () => {
    for (const unit of UNITS) {
      const m = fsEtr300({ unit });
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(toGlb("x", m)), unit).toEqual([]);
      expect(fsEtr300Lod({ unit }).triangleCount(), unit).toBeLessThanOrEqual(100);
    }
    expect(FS_ETR300_DESIGNS[0]!.game!.variants!.at(-1)).toMatchObject({ weight: 328, power: 2616 });
  });
});
