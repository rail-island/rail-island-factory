// What makes the SNCF Grand Confort recognisable (generator/frGrandConfort.ts), as measured on the photographs
// in assets/sncf-grand-confort: the roof in full section to a flat red end wall, the gangway's rolls clear of
// it, the windows filling the red band, the window stack outside the door, the TEE board over the windows.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { SNCF_GRAND_CONFORT, coachParams, sncfGrandConfort } from "../generator/worldCoaches";

const ID = "proc-vehicle-sncf-grand-confort";
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const COMBOS = Object.keys(SNCF_GRAND_CONFORT.types).flatMap((unit) => Object.keys(SNCF_GRAND_CONFORT.liveries).map((livery) => ({ unit, livery })));
const build = (unit: string, livery: string) => {
  const mesh = sncfGrandConfort({ unit, livery });
  const leaves = walk(mesh.sourceTree(ID, "SNCF Grand Confort").root).filter((n) => n.min && n.max);
  const all = (re: RegExp, material?: string) => leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
  const bounds = (re: RegExp, material?: string) => {
    const own = all(re, material);
    expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
    const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
    return { min, max, size: max.map((v, k) => v - min[k]!) };
  };
  return { mesh, all, bounds };
};
const A8U = build("a8u", "tee"), BAR = build("a7d", "capitole");

describe("SNCF Grand Confort", () => {
  it("keeps its parameters", () => {
    expect(coachParams(SNCF_GRAND_CONFORT).map((p) => [p.name, p.values.map((v) => v.value)])).toEqual([["unit", ["a8u", "a7d"]], ["livery", ["capitole", "tee"]]]);
  });

  it("runs its roof in full section to the end wall", () => {
    const roof = A8U.bounds(/^body\/shell\//, "roofG");
    expect(roof.max[0]).toBeCloseTo(12.1, 2);
    // the crown at the wall itself drops no more than the edge's round
    const cap = A8U.bounds(/^body\/shell\/end-caps/);
    expect(roof.max[1]! - cap.max[1]!).toBeLessThan(0.11);
  });

  it("stands the gangway's rolls clear of the red wall at each side", () => {
    const roll = A8U.bounds(/^front-end\/gangway\//, "rubberRoll");
    expect(roll.max[2]).toBeLessThan(0.85);
    const lamp = A8U.bounds(/^front-end\/tail-lamps\//, "lampRed");
    expect(lamp.max[2]).toBeGreaterThan(1.1);
    expect((lamp.min[1]! + lamp.max[1]!) / 2).toBeCloseTo(2.46, 1);
  });

  it("fills the red band with eight windows a side", () => {
    for (const [c, pitch] of [[A8U, 2.19], [BAR, 2.055]] as const) {
      const panes = c.all(/^body\/right-side\/windows-1\//, "glass");
      expect(panes.length).toBe(8);
      const mids = panes.map((p) => (p.min![0]! + p.max![0]!) / 2).sort((a, b) => a - b);
      for (let i = 1; i < 8; i++) expect(mids[i]! - mids[i - 1]!).toBeCloseTo(pitch, 2);
      const row = c.bounds(/^body\/right-side\/windows-1\//, "rubber");
      expect(row.min[1]! - 1.955).toBeLessThan(0.1);
      expect(3.15 - row.max[1]!).toBeLessThan(0.1);
    }
  });

  it("has the window stack outside the door, one tall window at the bar car's far end", () => {
    expect(A8U.all(/^body\/right-side\/windows-3\//, "frosted").length).toBe(2);
    expect(BAR.all(/^body\/right-side\/windows-3\//, "frosted").length).toBe(1);
    expect(BAR.bounds(/^body\/right-side\/windows-4\//, "glass").max[0]).toBeLessThan(-10);
    expect(A8U.bounds(/^body\/right-side\/windows-2\//, "glass").max[0]).toBeGreaterThan(11);
  });

  it("carries TRANS EUROP EXPRESS on a board over the windows of the TEE A8u alone", () => {
    const board = A8U.bounds(/^right-side\/tee-board\//, "teeRed");
    expect(board.size[0]).toBeCloseTo(8.16, 1);
    expect(board.min[1]).toBeGreaterThan(3.15);
    expect(A8U.bounds(/^right-side\/tee-board\//, "gold").size[1]).toBeGreaterThan(0.12);
    for (const c of [BAR, build("a7d", "tee"), build("a8u", "capitole")]) expect(c.all(/tee-board/).length).toBe(0);
  });

  it.each(COMBOS)("$unit $livery: clean and within the budget", ({ unit, livery }) => {
    const { mesh } = build(unit, livery);
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(mesh.toGlb(ID))).toEqual([]);
  });
});
