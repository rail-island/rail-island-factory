// What makes the EMD GP9 recognisable (docs/models/us-diesels.md, "The GP9"): hood ends of three planes with the number
// boards in the swept ones, hoods much narrower than the cab, the cabinets under it, the flared brake hatch, the numbers.
import { beforeAll, describe, expect, it } from "vitest";
import { GP9_PAINT, buildGp9, gp9Lod } from "../generator/usGp9.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const span = (g: LeafNode[]) => {
  expect(g.length).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};

for (const [livery, l] of Object.entries(GP9_PAINT))
  describe(`EMD GP9, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    beforeAll(() => {
      const m = buildGp9(l);
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("is centred across", () => {
      const all = span(nodes);
      expect(all.max[2]! + all.min[2]!).toBeCloseTo(0, 5);
    });

    it("has hoods 1.2 m narrower than the cab and the cabinets under it", () => {
      const width = (re: RegExp) => { const b = span(of(re)); return b.max[2]! - b.min[2]!; };
      expect(width(/^front\/short-hood\/walls\//)).toBeCloseTo(1.83, 2);
      expect(width(/^long-hood\/hood\/walls\//)).toBeCloseTo(1.83, 2);
      expect(width(/^cab\/shell\//)).toBeGreaterThan(3.04);
      const boxes = span(of(/^cabinets\/beside-the-short-hood\//));
      expect(boxes.max[2]! - boxes.min[2]!).toBeCloseTo(3.06, 2);
      expect(boxes.max[0]!).toBeGreaterThan(7);
      expect(boxes.max[1]!).toBeLessThan(2.4);
    });

    it("sweeps the number boards back round the corners of both hood ends", () => {
      for (const [re, e] of [[/^front\/headlight\/number-boards\//, 1], [/^long-hood\/rear-headlight\/number-boards\//, -1]] as const) {
        const b = span(of(re));
        // each reaches from beside the headlights out toward the hood's side and 0.4 m back along it
        expect(b.max[2]!).toBeGreaterThan(0.75);
        expect(b.max[0]! - b.min[0]!).toBeGreaterThan(0.4);
        expect(e > 0 ? b.max[0]! : -b.min[0]!).toBeGreaterThan(7.1);
      }
    });

    it("overhangs the brake hatch's intakes on the roads that had it", () => {
      const hatch = of(/^long-hood\/dynamic-brake\//);
      expect(hatch.length > 0).toBe(l.dynamicBrake);
      if (!l.dynamicBrake) return;
      const roof = span(of(/^long-hood\/dynamic-brake\/roof\//));
      expect(roof.max[2]!).toBeCloseTo(1.075, 2);
      expect(roof.max[0]! - roof.min[0]!).toBeLessThan(2);
      expect(roof.min[1]!).toBeGreaterThan(4.2);
    });

    it("has no surfaces fighting in one plane", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

    it("has a distant model in budget with its tank and cab windows", () => {
      const lod = gp9Lod(l);
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      const kept = leaves(lod.sourceTree("x", "x").root);
      expect(kept.some((n) => /fuel-tank/.test(n.id))).toBe(true);
      expect(kept.some((n) => /glass/i.test(n.material))).toBe(true);
    });
  });

it("the EMD GP9 runs the photographed units' numbers", () => {
  expect(Object.values(GP9_PAINT).map((l) => l.number)).toEqual(["211", "7006", "2879"]);
});
