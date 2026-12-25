// What makes the EMD SD70ACe recognisable (docs/models/us-diesels.md, "The SD70ACe"): the blunt nose as wide as the cab
// with its hump, the windscreens in the cab's two planes, the number boards proud of the roof, the size of the running
// numbers, the heavy BNSF on the nose, the unlike sides, the cut tail, the liveries.
import { beforeAll, describe, expect, it } from "vitest";
import { SD70_NUMBERS, buildSd70ace, sd70aceLod, type Sd70Key } from "../generator/sd70ace.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const span = (g: LeafNode[]) => {
  expect(g.length).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
};
const KEYS: Sd70Key[] = ["unionPacific", "norfolkSouthern", "bnsf"];

for (const livery of KEYS)
  describe(`EMD SD70ACe, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    let positions: number[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    beforeAll(() => {
      const m = buildSd70ace(livery);
      glb = m.toGlb("test");
      positions = m.positions();
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has a blunt nose as wide as the cab, its front a shallow prow", () => {
      const nose = span(of(/^front\/shell\//)), cab = span(of(/^cab\/shell\//));
      expect(nose.max[2]!).toBeCloseTo(cab.max[2]!, 3);
      // the corners set back half a metre from the ridge, no more
      const corner: number[] = [];
      for (let i = 0; i < positions.length; i += 3) if (Math.abs(positions[i + 2]! - 1.555) < 1e-3 && positions[i]! > 9) corner.push(positions[i]!);
      expect(nose.max[0]! - Math.max(...corner)).toBeGreaterThan(0.4);
      expect(nose.max[0]! - Math.max(...corner)).toBeLessThan(0.55);
      // the hump stands up to the windscreens' foot
      expect(nose.max[1]!).toBeCloseTo(3.8, 1);
    });

    it("sets a windscreen in either plane of the cab's front, lower at the outer corner", () => {
      const panes = of(/^cab\/windscreen\//).filter((n) => n.material === "glass");
      for (const s of [-1, 1]) {
        const p = span(panes.filter((n) => n.min![2]! * s > 0 || n.max![2]! * s > 0));
        expect(p.max[0]! - p.min[0]!).toBeGreaterThan(0.3);
      }
      const w = span(panes);
      expect(w.max[2]!).toBeGreaterThan(1.35);
      expect(w.max[1]! - w.min[1]!).toBeLessThan(0.5);
    });

    it("carries the number boards proud of the roof and the cab's front", () => {
      const boards = span(of(/^cab\/number-boards\//));
      expect(boards.max[0]!).toBeGreaterThan(9.25);
      expect(boards.max[1]!).toBeGreaterThan(4.7);
      expect(boards.max[2]!).toBeLessThan(0.85);
    });

    it("keeps the cab's numbers to the photographed height", () => {
      const n = of(/^markings\/number\//).filter((x) => x.min![0]! > 6.4 && x.max![0]! < 8.7 && x.min![1]! > 2.5);
      const box = span(n);
      expect(box.max[1]! - box.min[1]!).toBeLessThan(0.57);
      expect(box.max[1]! - box.min[1]!).toBeGreaterThan(0.33);
    });

    it("puts the cabinet with its catwalk on the left and low lockers on the right", () => {
      expect(span(of(/^long-hood\/electrical-cabinet\//)).max[2]!).toBeLessThan(-0.9);
      const right = span(of(/^long-hood\/lockers\//));
      expect(right.min[2]!).toBeGreaterThan(0.9);
      expect(right.max[1]!).toBeLessThan(2.7);
    });

    it("cuts the tail at both corners and lets the radiator's lips out over the walkways", () => {
      const tail = span(of(/^long-hood\/rear-end\//).filter((n) => n.max![1]! > 4.5));
      expect(tail.min[0]!).toBeCloseTo(-10.83, 1);
      expect(tail.max[2]!).toBeLessThan(1.1);
      expect(span(of(/^long-hood\/radiator\//)).max[2]!).toBeCloseTo(1.6, 2);
    });

    it("stands centred across", () => {
      let lo = 0, hi = 0;
      for (let i = 2; i < positions.length; i += 3) { lo = Math.min(lo, positions[i]!); hi = Math.max(hi, positions[i]!); }
      expect(Math.abs(hi + lo)).toBeLessThan(1e-5);
      expect(hi).toBeLessThan(1.65);
    });

    it("has no surfaces fighting in one plane", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

    it("has a distant model in budget with its tank and windows", () => {
      const lod = sd70aceLod(livery);
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      const kept = leaves(lod.sourceTree("x", "x").root);
      expect(kept.some((n) => /fuel-tank/.test(n.id))).toBe(true);
      expect(kept.some((n) => /glass/i.test(n.material))).toBe(true);
    });
  });

describe("EMD SD70ACe paint", () => {
  it("runs the photographed units' numbers", () => {
    expect(SD70_NUMBERS).toEqual(["8505", "1193", "9211"]);
  });

  it("writes BNSF heavily across the nose, wider than the hump", () => {
    const b = span(leaves(buildSd70ace("bnsf").sourceTree("x", "x").root).filter((n) => /^markings\/nose-lettering\//.test(n.id) && n.material === "bnsfBlack" && n.min![1]! > 2.75));
    expect(b.max[2]! - b.min[2]!).toBeGreaterThan(2.3);
    expect(b.max[1]! - b.min[1]!).toBeGreaterThan(0.25);
  });
});
