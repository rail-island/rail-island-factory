import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-ir-lhb-coach";
const design = DESIGNS.get(ID)!;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const UNITS = ["ac3", "chairCar"], LIVERIES = ["rajdhani", "shatabdi", "humsafar", "tejas"];
const COACHES = UNITS.flatMap((unit) => LIVERIES.map((livery) => [unit, livery] as const));
const coach = (unit: string, livery: string) => {
  const m = design.build({ unit, livery }), nodes = leaves(m.sourceTree(ID, "Coach").root);
  const at = (part: string, mat?: RegExp) => {
    const ns = nodes.filter((n) => n.id.includes(part) && n.min && (!mat || mat.test(n.material)));
    expect(ns.length, part).toBeGreaterThan(0);
    return { ns, lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
  };
  return { m, nodes, at, has: (part: string) => nodes.some((n) => n.id.includes(part)) };
};

describe("the LHB coach, each livery drawn from one photographed coach", () => {
  // regression: the class and the boards were missing or tiny
  it("carries its class in both scripts and two route boards over the windows", () => {
    for (const [unit, livery] of COACHES) {
      const c = coach(unit, livery), head = unit === "ac3" ? 2.7 : 2.96;
      const text = c.at("right-lettering/class"), boards = c.at("right-lettering/route-boards");
      expect(text.lo[1]!).toBeGreaterThan(head);
      expect(text.hi[1]!).toBeLessThan(3.34);
      // the Hindi toward one end, the English toward the other
      expect(text.hi[0]! - text.lo[0]!).toBeGreaterThan(8);
      expect(boards.lo[1]!).toBeGreaterThan(head);
      expect(c.has("left-lettering/route-boards")).toBe(true);
    }
  });

  // regression: straight stripes along the Humsafar
  it("lets the Humsafar's yellow and green hills rise and fall along the side", () => {
    for (const unit of UNITS) {
      const c = coach(unit, "humsafar"), y = c.at("right-lettering/hills", /^yellow$/), g = c.at("right-lettering/hills", /^green$/);
      expect(y.hi[1]!).toBeGreaterThan(1.74);
      expect(y.lo[1]!).toBeLessThan(1.3);
      expect(g.hi[1]!).toBeLessThan(y.hi[1]! - 0.1);
    }
    expect(coach("ac3", "rajdhani").has("hills")).toBe(false);
  });

  it("fades the Tejas in eight steps and shuts it with flush plug doors", () => {
    const c = coach("ac3", "tejas");
    expect(new Set(c.nodes.map((n) => n.material).filter((k) => /^fade\d$/.test(k))).size).toBe(8);
    expect(c.has("grab-rails")).toBe(false);
    expect(coach("ac3", "rajdhani").has("grab-rails")).toBe(true);
  });

  // regression: thin bars and small wheels
  it("stands on FIAT bogies with broad coils and yaw dampers", () => {
    const c = coach("ac3", "rajdhani"), s = c.at("truck-1", /^spring$/), d = c.at("truck-1", /^damper$/);
    expect(s.hi[1]! - s.lo[1]!).toBeGreaterThan(0.25);
    expect(d.hi[0]! - d.lo[0]!).toBeGreaterThan(1);
    expect(c.at("truck-1/", /^wheel/).lo[1]!).toBeCloseTo(0, 2);
  });

  // regression: plain dark boxes only
  it("hangs two round reservoirs across the underframe", () => {
    const t = coach("ac3", "rajdhani").at("underfloor/equipment", /^tankEnd$/);
    expect(t.hi[2]! - t.lo[2]!).toBeGreaterThan(2.4);
    expect(t.hi[1]! - t.lo[1]!).toBeCloseTo(0.63, 1);
  });

  it("keeps the drip rails over its doors within a hand of the side and the loading gauge", () => {
    for (const unit of UNITS) {
      const lip = coach(unit, "rajdhani").at("roof/door-canopies", /^lip$/);
      expect(lip.hi[2]!).toBeGreaterThan(1.62);
      expect(lip.hi[2]!).toBeLessThan(1.65);
    }
  });

  it("couples at 24 m through a centre buffer coupler, lamps and tubes at both ends", () => {
    const c = coach("chairCar", "shatabdi");
    for (const [e, k] of [["front-end", 1], ["rear-end", -1]] as const) {
      const face = c.at(`${e}/coupler`, /^couplerFace$/);
      expect(Math.max(k * face.lo[0]!, k * face.hi[0]!)).toBeCloseTo(12, 2);
      for (const part of ["gangway", "tail-lamps", "brake-hoses", "cabinets"]) expect(c.has(`${e}/${part}`), part).toBe(true);
    }
  });

  it("stays in its budgets with no overlapping faces in every choice", () => {
    for (const [unit, livery] of COACHES) {
      const m = design.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(design.buildLod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(designGlb(ID, { unit, livery }))).toEqual([]);
    }
  });
});
