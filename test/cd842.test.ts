// The CD 842 railcar (generator/cd842.ts). See docs/models/cd-842.md.
import { describe, expect, it } from "vitest";
import { cd842, cd842Lod, cd842Number, CD842_DESIGN, DOORS_842, LOB_842, PIVOTS_842, WHEELBASE_842 } from "../generator/cd842";
import { tractionCheckDigit } from "../generator/emuParts";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = CD842_DESIGN.id;
const LIVERIES = ["red", "cdBlue"] as const;

function leaves(n: TreeNode): LeafNode[] {
  return isLeaf(n) ? [n] : n.children.flatMap(leaves);
}

describe("CD 842", () => {
  it("is a draft railcar with game figures and a livery parameter", () => {
    expect(ID).toBe("proc-vehicle-cd-842");
    expect(CD842_DESIGN.game).toMatchObject({ weight: 46, power: 484, maxspeed: 100 });
    expect((CD842_DESIGN.params ?? []).map((p) => p.name)).toEqual(["livery"]);
  });

  it("carries valid running numbers", () => {
    for (const l of LIVERIES) {
      const n = cd842Number(l);
      const [cls, rest] = n.split(" ");
      const [serial, check] = rest!.split("-");
      expect(tractionCheckDigit(cls! + serial!)).toBe(Number(check));
    }
    expect(cd842Number("red")).toBe("842 033-3");
    expect(cd842Number("cdBlue")).toBe("842 030-9");
  });

  for (const livery of LIVERIES)
    it(`${livery}: within budget and gauge, 25.2 m over the buffers, on its rails, no z-fighting`, () => {
      const m = cd842({ livery });
      const glb = m.toGlb(ID);
      const s = glbStats(glb);
      // about 15,000 a rail vehicle, the cap 16,000 (railroad-vehicle skill): the rounded windows cost about 3,000
      expect(s.triangles).toBeLessThanOrEqual(16_000);
      expect(s.min[0]).toBeCloseTo(-LOB_842 / 2, 2);
      expect(s.max[0]).toBeCloseTo(LOB_842 / 2, 2);
      expect(s.min[1]).toBeCloseTo(0, 3);
      expect(s.max[1]).toBeLessThanOrEqual(4.7);
      expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      // two bogies 17.3 m apart, 2.3 m wheelbase
      const nodes = leaves(m.sourceTree(ID, ID).root);
      const axles = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id)).map((n) => (n.min![0] + n.max![0]) / 2).sort((a, b) => a - b);
      const h = PIVOTS_842 / 2, w = WHEELBASE_842 / 2;
      expect(axles.map((x) => Math.round(x * 1000) / 1000)).toEqual([-h - w, -h + w, h - w, h + w].map((x) => Math.round(x * 1000) / 1000));
      // a cab at each end with its windscreens; three doors a side that open
      expect(nodes.filter((n) => /front-end\/cab\/windscreen/.test(n.id)).length).toBeGreaterThan(0);
      expect(nodes.filter((n) => /rear-end\/cab\/windscreen/.test(n.id)).length).toBeGreaterThan(0);
      expect(DOORS_842).toHaveLength(3);
      expect(m.toGlb(ID)).toEqual(glb);
    });

  for (const livery of LIVERIES)
    it(`${livery}: the distant model stays within 100 triangles`, () => {
      expect(glbStats(cd842Lod({ livery }).toGlb(ID)).triangles).toBeLessThanOrEqual(100);
    });
});
