// What makes the EMD SD40-2 recognisable (docs/models/us-diesels.md, "The SD40-2's own body"): the cab's bevelled roof
// and flat front wall, the number boards flush in the two planes of the brow, the unlike sides, the flared intakes, the
// fans standing clear of the roof, the liveries.
import { beforeAll, describe, expect, it } from "vitest";
import { SD40_2_PAINT, buildSd40_2, sd40_2Lod } from "../generator/usSd40.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const span = (g: LeafNode[]) => {
  expect(g.length).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};

for (const [livery, l] of Object.entries(SD40_2_PAINT))
  describe(`EMD SD40-2, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    beforeAll(() => {
      const m = buildSd40_2(l);
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has a cab roof bevelled down to the eaves, with no visor ahead of it", () => {
      const roof = span(of(/^cab\/roof\//)), brow = span(of(/^cab\/brow\//));
      expect(roof.max[1]! - roof.min[1]!).toBeGreaterThan(0.45);
      expect(roof.max[0]!).toBeLessThan(6.95);
      // the brow comes to a ridge ahead of the wall, narrower than the cab
      expect(brow.max[0]!).toBeCloseTo(7.25, 1);
      expect(brow.max[2]!).toBeLessThan(1);
    });

    it("sets the number boards flush in the brow and the corner windows in the flat front wall", () => {
      const brow = span(of(/^cab\/brow\//)), boards = span(of(/^cab\/number-boards\//));
      for (const i of [1, 2]) {
        expect(boards.min[i]!).toBeGreaterThan(brow.min[i]!);
        expect(boards.max[i]!).toBeLessThan(brow.max[i]!);
      }
      const panes = of(/^cab\/windscreen\//).filter((n) => n.material === "glass");
      expect(panes).toHaveLength(4);
      for (const p of panes) expect(p.max![0]! - p.min![0]!).toBeLessThan(0.02);
      // no door on the right of the front wall: the corner's window ends well above the floor
      expect(span(panes).min[1]!).toBeGreaterThan(3.1);
      expect(span(of(/^cab\/front-door\//)).max[2]!).toBeLessThan(0);
    });

    it("bulges the blower's duct out over the raised walkway on the left only", () => {
      const duct = span(of(/^long-hood\/blower-duct\//));
      expect(duct.max[2]!).toBeLessThan(-1);
      expect(duct.min[2]!).toBeLessThan(-1.45);
      expect(span(of(/^frame\/raised-walkway\//)).max[2]!).toBeLessThan(-1);
    });

    it("flares the radiator intakes and the brake's housing out of the hood", () => {
      expect(span(of(/^long-hood\/radiator-intakes\//)).max[2]!).toBeGreaterThan(1.17);
      expect(span(of(/^long-hood\/dynamic-brake\//)).max[2]!).toBeGreaterThan(1.27);
    });

    it("stands five fans clear of the roof", () => {
      const tops = nodes.filter((n) => /^long-hood\/fans\//.test(n.id) && n.material === "screen");
      expect(tops).toHaveLength(5);
      for (const t of tops) expect(t.min![1]!).toBeGreaterThan(4.7);
    });

    it("has no surfaces fighting in one plane", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

    it("has a distant model in budget with its tank and windows", () => {
      const lod = sd40_2Lod(l);
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      const kept = leaves(lod.sourceTree("x", "x").root);
      expect(kept.some((n) => /fuel-tank/.test(n.id))).toBe(true);
      expect(kept.some((n) => n.material === "lodGlass" || /glass/i.test(n.material))).toBe(true);
    });
  });

describe("EMD SD40-2 paint", () => {
  it("runs the photographed units' numbers", () => {
    expect(Object.values(SD40_2_PAINT).map((l) => l.number)).toEqual(["7812", "6469", "3741"]);
  });

  it("keeps Burlington Northern's herald and name on the cab's side", () => {
    const marks = leaves(buildSd40_2(SD40_2_PAINT.burlingtonNorthern!).sourceTree("x", "x").root).filter((n) => /^long-hood\/lettering\/(herald|name)\//.test(n.id));
    const b = span(marks);
    expect(b.min[0]!).toBeGreaterThan(4.8);
    expect(b.max[0]!).toBeLessThan(6.82);
    expect(b.min[1]!).toBeGreaterThan(1.7);
  });
});
