// What tells Raven's A2 from Gresley's Pacifics (docs/models/recognisable-trains.md, "lner-a2-raven"): the long boiler of one
// diameter, the cylinders between the bogie wheels that drive the first coupled axle, no outside valve gear, the arched
// cab windows, the six-wheeled tender - and what each engine's state had.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { RAVEN_A2_AXLES, RAVEN_A2_TENDER_AXLES, ravenA2Spec } from "../generator/lnerA2Raven";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { lnerA2Raven, lnerA2RavenLod, lnerA3 } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof lnerA2Raven>;
const LIVERIES = ["lner", "lner1930", "ner", "worksGrey"] as const;
function parts(m: Model, id?: string): LeafNode[] {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  const find = (n: TreeNode): LeafNode[] => (n.id.split("/").pop()!.replace(/-\d+$/, "") === id ? leaves(n) : isLeaf(n) ? [] : n.children.flatMap(find));
  const root = m.sourceTree("x", "x").root;
  return (id ? find(root) : leaves(root)).filter((n) => n.tri[1] > 0);
}
const box = (ps: LeafNode[]) => {
  expect(ps.length).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...ps.map((p) => p.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...ps.map((p) => p.max![i]!))) };
};
const size = (ps: LeafNode[], i: number): number => { const b = box(ps); return b.max[i]! - b.min[i]!; };

describe("Raven's LNER A2", () => {
  it("stands on the published wheelbases, engine and tender together", () => {
    const { lead, coupled, trail } = RAVEN_A2_AXLES;
    expect(coupled[2] - coupled[0]).toBeCloseTo(4.572, 2);
    expect(trail - lead[0]).toBeCloseTo(11.328, 2);
    expect(RAVEN_A2_TENDER_AXLES[2] - RAVEN_A2_TENDER_AXLES[0]).toBeCloseTo(3.861, 2);
    expect(14.9 + RAVEN_A2_TENDER_AXLES[2] - lead[0]).toBeCloseTo(18.967, 2);
  });

  it("drives the first coupled axle from cylinders between the bogie wheels, without outside valve gear", () => {
    const [e] = ravenA2Spec("locomotive", "lner").gear.engines;
    expect(e!.main).toBe(e!.coupled[0]);
    expect(e!.valveGear ?? false).toBe(false);
    const mid = (e!.cylinder.x0 + e!.cylinder.x1) / 2;
    expect(mid).toBeGreaterThan(RAVEN_A2_AXLES.lead[0]);
    expect(mid).toBeLessThan(RAVEN_A2_AXLES.lead[1]);
  });

  it("carries a boiler of one diameter, longer than the A3's, under a rimmed chimney 13 ft 3 in high", () => {
    const m = lnerA2Raven();
    expect(size(parts(m, "barrel"), 0)).toBeGreaterThan(size(parts(lnerA3(), "barrel"), 0) + 0.15);
    expect(size(parts(m, "barrel"), 1)).toBeCloseTo(1.88, 1);
    expect(box(parts(m, "chimney")).max[1]).toBeCloseTo(4.04, 2);
    expect(box(parts(m, "domes")).max[1]).toBeLessThanOrEqual(4.0);
  });

  it("numbers the tender when new, the cab later", () => {
    const letters = (livery: string, unit: string, scope: string) => parts(lnerA2Raven({ livery, unit }), scope).filter((p) => p.material === "letter");
    // the beam's number always stands under "numbers", low at the front; the cab's reaches higher
    const cab = (livery: string) => letters(livery, "locomotive", "numbers").some((p) => p.max![1]! > 1.6);
    expect(cab("lner")).toBe(false);
    expect(cab("lner1930")).toBe(true);
    const foot = (livery: string) => box(letters(livery, "tender", "sides")).min[1]!;
    expect(foot("lner")).toBeLessThan(foot("lner1930") - 0.2);
  });

  it("carries the North Eastern's plate and lettering before it had a name", () => {
    for (const livery of ["ner", "worksGrey"]) {
      const m = lnerA2Raven({ livery });
      expect(parts(m, "number-plate").length).toBeGreaterThan(0);
      expect(parts(m, "name-plate")).toEqual([]);
      const tender = lnerA2Raven({ livery, unit: "tender" });
      // the arms stand in the middle of the words
      const [arms, words] = [box(parts(tender, "arms")), box(parts(tender, "sides").filter((p) => p.material === "letter"))];
      expect(arms.min[0]! - words.min[0]!).toBeCloseTo(words.max[0]! - arms.max[0]!, 1);
    }
    expect(parts(lnerA2Raven({ livery: "lner" }), "name-plate").length).toBeGreaterThan(0);
  });

  it.each(LIVERIES)("%s: inside the budget, no flickering faces, inside 2.75 m, the distant model as high", (livery) => {
    for (const unit of ["locomotive", "tender"]) {
      const m = lnerA2Raven({ livery, unit });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(size(parts(m), 2)).toBeLessThan(2.75);
      expect(findCoplanarOverlaps(toGlb("x", m))).toEqual([]);
      const low = lnerA2RavenLod({ livery, unit });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(Math.abs(box(parts(m)).max[1]! - box(parts(low)).max[1]!)).toBeLessThan(0.15);
    }
  });
});
