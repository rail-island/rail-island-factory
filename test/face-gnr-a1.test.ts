// What tells the GNR A1 from the A3 it grew into (docs/models/recognisable-trains.md, "gnr-a1"): the round dome and the
// single chimney without deflectors, taller on 1470 as built, its brown valances, the tender with coal rails and its letters;
// and what Thompson made of 1470 in 1945 (thompsonA1.ts).
import { describe, expect, it } from "vitest";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { gnrA1, gnrA1Lod, lnerA3 } from "../generator/worldSteamLocos";

type Model = ReturnType<typeof gnrA1>;
const LIVERIES = ["gnr", "lner1470", "lner"] as const;
const ALL = [...LIVERIES, "thompson"] as const;
function parts(m: Model, id?: string): LeafNode[] {
  const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
  const find = (n: TreeNode): LeafNode[] => (n.id.split("/").pop()!.replace(/-\d+$/, "") === id ? leaves(n) : isLeaf(n) ? [] : n.children.flatMap(find));
  const root = m.sourceTree("x", "x").root;
  return (id ? find(root) : leaves(root)).filter((n) => n.tri[1] > 0);
}
const top = (ps: LeafNode[]): number => {
  expect(ps.length).toBeGreaterThan(0);
  return Math.max(...ps.map((p) => p.max![1]!));
};
const has = (m: Model, id: string): boolean => parts(m, id).length > 0;
const uses = (m: Model, id: string, material: string): boolean => parts(m, id).some((p) => p.material === material);

describe("the GNR A1", () => {
  it("stands 13 ft 4 in high as built, 13 ft 1 in once cut down", () => {
    expect(top(parts(gnrA1({ livery: "gnr" })))).toBeCloseTo(4.06, 2);
    expect(top(parts(gnrA1({ livery: "lner1470" })))).toBeCloseTo(4.06, 2);
    expect(top(parts(gnrA1({ livery: "lner" })))).toBeLessThanOrEqual(4.0);
    for (const id of ["chimney", "domes"]) expect(top(parts(gnrA1(), id)) - top(parts(lnerA3(), id)), id).toBeCloseTo(0.075, 3);
  });

  it("has none of the A3's later fittings", () => {
    for (const livery of LIVERIES) for (const id of ["smoke-deflectors", "superheater-covers", "headboard", "pilot"]) expect(has(gnrA1({ livery }), id), `${livery} ${id}`).toBe(false);
  });

  it("paints 1470's valances brown and numbers its cab; 4474 is black below and numbered on the tender", () => {
    expect(uses(gnrA1(), "valance", "brown")).toBe(true);
    expect(uses(gnrA1({ livery: "lner" }), "valance", "brown")).toBe(false);
    const cabLetters = (livery: string) => parts(gnrA1({ livery }), "numbers").filter((p) => p.material === "letter" && p.max![1]! > 1.9).length;
    expect(cabLetters("gnr")).toBeGreaterThan(0);
    expect(cabLetters("lner")).toBe(0);
    const foot = (livery: string) => Math.min(...parts(gnrA1({ livery, unit: "tender" }), "sides").filter((p) => p.material === "letter").map((p) => p.min![1]!));
    expect(foot("lner")).toBeLessThan(foot("gnr") - 0.3);
  });

  it("couples the tender with coal rails, without a corridor", () => {
    for (const livery of LIVERIES) {
      const m = gnrA1({ livery, unit: "tender" });
      expect(has(m, "coal-rails")).toBe(true);
      expect(has(m, "corridor-connection")).toBe(false);
    }
  });

  it("rebuilds 4470 in 1945 with a longer wheelbase, the cylinders behind the bogie and deflectors, without splashers", () => {
    const m = gnrA1({ livery: "thompson" });
    for (const id of ["smoke-deflectors", "superheater-covers"]) expect(has(m, id), id).toBe(true);
    for (const id of ["splasher", "raised-plates"]) expect(has(m, id), id).toBe(false);
    expect(has(gnrA1(), "splasher")).toBe(true);
    const length = (v: Model) => Math.max(...parts(v).map((p) => p.max![0]!)) - Math.min(...parts(v).map((p) => p.min![0]!));
    expect(length(m) - length(gnrA1())).toBeCloseTo(0.813, 2);
    // the board clears the 2.03 m drivers it runs over
    expect(top(parts(m, "running-board"))).toBeCloseTo(2.17, 2);
    const tender = gnrA1({ livery: "thompson", unit: "tender" });
    for (const id of ["coal-rails", "corridor-connection"]) expect(has(tender, id), id).toBe(false);
  });

  it.each(ALL)("%s: inside the budget, no flickering faces, the distant model as high", (livery) => {
    for (const unit of ["locomotive", "tender"]) {
      const m = gnrA1({ livery, unit });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(toGlb("x", m))).toEqual([]);
      expect(Math.abs(top(parts(m)) - top(parts(gnrA1Lod({ livery, unit }))))).toBeLessThan(0.12);
    }
  });
});
