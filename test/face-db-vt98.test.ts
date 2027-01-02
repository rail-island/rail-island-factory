import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { dbVt98, dbVt98Lod } from "../generator/deUnits";
import { toGlb } from "../generator/generate";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LIVERIES = ["dbRed", "orientRed"];
const cars = new Map(LIVERIES.map((livery) => [livery, leaves(dbVt98({ livery }).sourceTree("x", "x").root).filter((n) => n.min)]));
const at = (livery: string, part: string, mat?: string) => {
  const ns = cars.get(livery)!.filter((n) => `/${n.id}`.includes(`/${part}`) && (!mat || n.material === mat));
  expect(ns.length, `${livery} ${part} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const TIP = 12.65 / 2;

describe("Uerdingen railbus VT 98, drawn from its photographs", () => {
  // regression: the buffers were round plates on long thin stems
  it.each(LIVERIES)("%s has wide buffer heads cut flat over and under, on thick housings", (livery) => {
    const head = at(livery, "cab-face/fittings/buffers/right-buffer", "bufferFace"), b = at(livery, "cab-face/fittings/buffers/right-buffer");
    expect(head.size[2]! / head.size[1]!).toBeGreaterThan(1.25);
    expect(b.hi[0]!).toBeCloseTo(6.975, 2);
    const housing = cars.get(livery)!.filter((n) => n.id.startsWith("cab-face/fittings/buffers/right-buffer") && n.material === "plunger");
    expect(Math.min(...housing.map((n) => n.max![1]! - n.min![1]!))).toBeGreaterThan(0.2);
  });

  // regression: the top headlamp was a flat disc sunk in the roof
  it.each(LIVERIES)("%s carries the third headlamp as a drum standing out of the dome", (livery) => {
    const ring = at(livery, "cab-face/fittings/roof-lamp/ring", "chrome"), drum = at(livery, "cab-face/fittings/roof-lamp", "roofR");
    expect(ring.size[1]!).toBeCloseTo(0.26, 1);
    expect(ring.hi[0]!).toBeGreaterThan(TIP);
    expect(drum.size[0]!).toBeGreaterThan(0.25);
    expect(ring.lo[1]!).toBeGreaterThan(2.8);
  });

  // regression: the class figures and the solebar's lettering were missing
  it.each(LIVERIES)("%s is lettered: the class by every door, its number and the lines on the black band", (livery) => {
    for (const s of ["left", "right"]) {
      const two = at(livery, `sides/${s}/class`, "white"), sill = at(livery, `sides/${s}/sill-lettering`, "white");
      expect(two.size[1]!).toBeCloseTo(0.24, 1);
      expect(two.hi[1]!).toBeLessThan(1.8);
      expect(two.size[0]!).toBeGreaterThan(8.5);
      expect(sill.hi[1]!).toBeLessThan(0.77);
      expect(sill.lo[1]!).toBeGreaterThan(0.58);
      at(livery, `sides/${s}/number`, "white");
    }
  });

  // regression: nothing hung under the ends and the floor, and no stack stood behind the lamp
  it.each(LIVERIES)("%s has hoses, a screw coupling, the engines under its floor and a stack behind each dome", (livery) => {
    for (const end of ["cab-face", "rear-cab-face"]) {
      expect(at(livery, `${end}/fittings/hoses`).lo[1]!).toBeLessThan(0.4);
      expect(at(livery, `${end}/fittings/coupling`).size[1]!).toBeGreaterThan(0.6);
    }
    for (const e of ["front", "rear"]) {
      expect(at(livery, `underfloor/${e}-engine`).lo[1]!).toBeLessThan(0.16);
      expect(at(livery, `roof/${e}-stack`, "stack").hi[1]!).toBeCloseTo(3.43, 2);
    }
  });

  it.each(LIVERIES)("%s has a gutter standing out over the windows all round the car", (livery) => {
    const g = at(livery, "cab-face/fittings/gutter", "gutter"), side = at(livery, "sides/right/gutter", "gutter"), pane = at(livery, "cab-face/skin/pane-1");
    expect(g.hi[0]! - pane.hi[0]!).toBeGreaterThan(0.035);
    expect(g.lo[1]!).toBeGreaterThan(2.72);
    expect(side.hi[2]!).toBeCloseTo(1.505, 3);
    // the end's gutter and the side's meet without a gap
    expect(g.lo[0]!).toBeCloseTo(side.hi[0]!, 3);
  });

  it("gives each livery its photographed unit's strip, rims and lamps", () => {
    expect(at("dbRed", "cab-face/fittings/buffers", "white").size[1]!).toBeGreaterThan(0.35);
    expect(cars.get("orientRed")!.some((n) => n.id.includes("buffers") && n.material === "white")).toBe(false);
    expect(cars.get("dbRed")!.some((n) => n.material === "stripGroove")).toBe(false);
    at("orientRed", "cab-face/fittings/waist-strip", "stripGroove");
    at("orientRed", "cab-face/fittings/tail-lamps", "lampRed");
    at("dbRed", "cab-face/fittings/headlamps/red-insert", "lampRed");
  });

  it.each(LIVERIES)("%s lies nowhere on itself, near or far", (livery) => {
    expect(findCoplanarOverlaps(toGlb("x", dbVt98({ livery })))).toEqual([]);
    expect(findCoplanarOverlaps(toGlb("x", dbVt98Lod({ livery })))).toEqual([]);
  });
});
