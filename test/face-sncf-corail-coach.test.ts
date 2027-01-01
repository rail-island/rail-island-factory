import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-sncf-corail-coach";
const design = DESIGNS.get(ID)!;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const COACHES = [["b11tu", "corail"], ["a10tu", "corail"], ["b11tu", "teoz"], ["a10tu", "teoz"]] as const;
const coach = (unit: string, livery: string) => {
  const m = design.build({ unit, livery }), nodes = leaves(m.sourceTree(ID, "Coach").root);
  const at = (part: string, mat?: RegExp) => {
    const ns = nodes.filter((n) => n.id.includes(part) && n.min && (!mat || mat.test(n.material)));
    expect(ns.length, part).toBeGreaterThan(0);
    return { ns, lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
  };
  return { m, nodes, at, has: (part: string) => nodes.some((n) => n.id.includes(part)), mats: new Set(nodes.map((n) => n.material)) };
};

describe("the Corail VTU, each choice drawn from one photographed coach", () => {
  // regression: the gangway was a deep black box standing far out from the end
  it("keeps the rubber tubes close to the end wall, behind the buffer faces", () => {
    for (const end of ["front-end", "rear-end"]) {
      const c = coach("b11tu", "corail"), g = c.at(`${end}/gangway`, /^rubberRoll$/);
      const out = end === "front-end" ? g.hi[0]! : -g.lo[0]!;
      expect(out - 13.05).toBeGreaterThan(0.1);
      expect(out).toBeLessThanOrEqual(13.2 + 1e-6);
      expect(g.hi[2]! - g.lo[2]!).toBeLessThan(1.9);
      expect(g.hi[1]!).toBeGreaterThan(3.4);
    }
  });

  // regression: small round discs on long stems
  it("has broad plate buffer heads 1.75 m apart at the car's ends", () => {
    const c = coach("b11tu", "corail"), l = c.at("front-end/draw-gear/left-buffer", /^bufferHead$/), r = c.at("front-end/draw-gear/right-buffer", /^bufferHead$/);
    expect(l.hi[2]! - l.lo[2]!).toBeCloseTo(0.65, 2);
    expect(l.hi[1]! - l.lo[1]!).toBeCloseTo(0.4, 2);
    expect(l.hi[0]!).toBeCloseTo(13.2, 3);
    expect(Math.abs(l.lo[2]! + l.hi[2]! - r.lo[2]! - r.hi[2]!) / 2).toBeCloseTo(1.75, 2);
  });

  // regression: the large numerals of the end bays were missing
  it("carries the metre-high class numeral in both end bays of the Teoz, a small board on the Corail", () => {
    for (const unit of ["a10tu", "b11tu"]) {
      const n = coach(unit, "teoz").at("right-marks/class", /^numeralG$/);
      expect(n.hi[1]! - n.lo[1]!).toBeGreaterThan(1);
      expect(n.hi[0]!).toBeGreaterThan(11.9);
      expect(n.lo[0]!).toBeLessThan(-11.9);
    }
    const old = coach("b11tu", "corail").at("right-marks/class", /^anthracite$/);
    expect(old.hi[1]! - old.lo[1]!).toBeLessThan(0.7);
  });

  it("paints the doors and the eaves as on each photographed car", () => {
    const [b, a, tb, ta] = COACHES.map(([u, l]) => coach(u, l));
    expect(b!.mats.has("doorOrange") && b!.mats.has("green") && !b!.mats.has("doorRed")).toBe(true);
    expect(a!.mats.has("doorRed") && !a!.mats.has("green") && !a!.mats.has("doorOrange")).toBe(true);
    for (const t of [tb!, ta!]) expect(t.mats.has("teozLime") && !t.mats.has("doorOrange") && !t.mats.has("bronze")).toBe(true);
    expect(tb!.mats.has("teozBlue") && !tb!.mats.has("teozOchre")).toBe(true);
    expect(ta!.mats.has("teozOchre") && !ta!.mats.has("teozBlue")).toBe(true);
  });

  // regression: point-symmetric sides with a toilet window in every end bay
  it("has toilet windows at one end only, the intake and the grille on one side only", () => {
    const c = coach("b11tu", "corail"), t = c.nodes.filter((n) => n.material === "frosted" && n.min);
    expect(t.length).toBeGreaterThan(0);
    for (const n of t) expect(n.max![0]!).toBeLessThan(-11);
    expect(c.at("air-intake").lo[2]!).toBeGreaterThan(0);
    expect(c.at("grille").lo[2]!).toBeGreaterThan(0);
  });

  it("stands on Y 32 bogies: a broad coil in the middle of each side, a low frame under it, wheels 2.56 m apart", () => {
    const c = coach("a10tu", "corail"), s = c.at("truck-1/side-1/secondary-spring", /^spring$/), f = c.at("truck-1/side-1/side-frame", /^bogie$/);
    expect(s.hi[0]! - s.lo[0]!).toBeGreaterThan(0.45);
    expect(f.lo[1]!).toBeLessThan(0.36);
    expect(f.hi[1]!).toBeGreaterThan(0.85);
    const w = c.at("truck-1", /^wheelRim$/);
    expect(w.hi[0]! - w.lo[0]!).toBeCloseTo(2.56 + 0.92, 1);
    expect(w.lo[1]!).toBeCloseTo(0, 3);
  });

  it("stays in its budgets with no overlapping faces in every choice", () => {
    for (const [unit, livery] of COACHES) {
      const { m } = coach(unit, livery);
      expect(m.exteriorTriangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(designGlb(ID, { unit, livery })), `${unit} ${livery}`).toEqual([]);
      expect(design.buildLod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
