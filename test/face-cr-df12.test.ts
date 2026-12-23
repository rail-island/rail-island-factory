// What makes the China Railways DF12 recognisable (docs/models/china-locos.md, "The CR DF12"):
// the wide cab close behind the front, the open V with the script, the tall radiator shutters,
// body-coloured louvres, the two sides' different stripes.
import { beforeAll, describe, expect, it } from "vitest";
import { buildDf12, buildDf12Lod, DF12_LIVERIES } from "../generator/cnDf12.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of Object.keys(DF12_LIVERIES))
  describe(`CR DF12, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    const box = (re: RegExp) => {
      const g = of(re);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = buildDf12({ livery });
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has the cab close behind the front, wider than the hoods, its roof as high as theirs", () => {
      const cab = box(/^cab\/body/), short = box(/^short-hood\/body/), long = box(/^long-hood\/body/);
      expect(short.max[0]! - cab.max[0]!).toBeLessThan(1.5);
      expect(cab.max[0]! - cab.min[0]!).toBeCloseTo(2.02, 1);
      expect(cab.max[2]! - long.max[2]!).toBeGreaterThan(0.5);
      expect(cab.min[0]! - long.min[0]!).toBeGreaterThan(14);
    });

    it("carries an open V on both ends: nothing but its two arms, the script and the number between them", () => {
      for (const hood of ["long-hood", "short-hood"]) {
        const v = of(new RegExp(`^${hood}/v-stripe/`));
        expect(v).toHaveLength(4);
        const script = box(new RegExp(`^${hood}/script/`));
        expect(script.max[2]! - script.min[2]!).toBeGreaterThan(0.75);
        expect(script.max[1]! - script.min[1]!).toBeGreaterThan(0.35);
      }
    });

    it("has five tall shutters a side, and its low louvres in the body's paint", () => {
      for (const s of ["left", "right"]) {
        const sh = box(new RegExp(`^long-hood/${s}-side/radiator-shutters/`));
        expect(sh.max[1]! - sh.min[1]!).toBeGreaterThan(1.5);
        expect(sh.max[0]! - sh.min[0]!).toBeGreaterThan(3);
        const mats = new Set(of(new RegExp(`^long-hood/${s}-side/louvres/`)).map((n) => n.material));
        expect(mats).toContain("body");
        expect(mats).not.toContain("louvre");
        expect(mats).not.toContain("shutterBack");
      }
    });

    it("folds the left side's stripe down in a Z, the right side's up at the cab", () => {
      const bar = (s: string) => of(new RegExp(`^long-hood/${s}-side/stripes/`)).filter((n) => n.min![1]! > 3 && n.max![0]! > 0);
      expect(Math.max(...bar("left").map((n) => n.max![0]!))).toBeGreaterThan(5.5);
      expect(Math.max(...bar("right").map((n) => n.max![0]!))).toBeLessThan(2.2);
    });

    it("has no overlapping faces, near or far", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const lod = buildDf12Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
    });
  });
