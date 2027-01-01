import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-ir-icf-coach";
const design = DESIGNS.get(ID)!;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const COACHES = [["sleeper", "blue"], ["general", "blue"], ["sleeper", "maroon"], ["general", "maroon"]] as const;
const coach = (unit: string, livery: string) => {
  const m = design.build({ unit, livery }), nodes = leaves(m.sourceTree(ID, "Coach").root);
  const at = (part: string, mat?: RegExp) => {
    const ns = nodes.filter((n) => n.id.includes(part) && n.min && (!mat || mat.test(n.material)));
    expect(ns.length, part).toBeGreaterThan(0);
    return { ns, lo: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), hi: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))) };
  };
  return { m, nodes, at, has: (part: string) => nodes.some((n) => n.id.includes(part)), mats: new Set(nodes.map((n) => n.material)) };
};
const luminance = (hex: string): number => [1, 3, 5].reduce((t, i, k) => t + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k]!, 0);

describe("the ICF coach, each choice drawn from one photographed coach", () => {
  // regression: no number on the side, only SLEEPER and a route board
  it("carries the railway's code and number high on the side, the class only where it is painted", () => {
    for (const [unit, livery] of COACHES) {
      const c = coach(unit, livery), n = c.at("right-lettering/number");
      expect(n.lo[1]!).toBeGreaterThan(2.6);
      expect(n.hi[1]!).toBeLessThan(3.3);
      expect(n.hi[0]! - n.lo[0]!).toBeGreaterThan(1.5);
      expect(c.has("right-lettering/class")).toBe(unit === "sleeper" && livery === "blue");
      expect(c.has("right-lettering/name-board")).toBe(unit === "general" && livery === "blue");
    }
  });

  // regression: the maroon coach with the blue coach's stripe and its small windows
  it("shows the maroon coach with nine wide windows and no end stripe", () => {
    const maroon = coach("sleeper", "maroon"), blue = coach("sleeper", "blue");
    const wide = (c: typeof blue, k: number) => { const w = c.at(`right-windows/window-${k}/`, /^rim/); return w.hi[0]! - w.lo[0]!; };
    expect(maroon.has("right-windows/window-9/")).toBe(true);
    expect(maroon.has("right-windows/window-10/")).toBe(false);
    expect(blue.has("right-windows/window-18/")).toBe(true);
    expect(wide(maroon, 5)).toBeGreaterThan(1.8 * wide(blue, 5));
    expect(maroon.has("end-stripes")).toBe(false);
    expect(blue.has("end-stripes")).toBe(true);
  });

  // regression: a dark navy
  it("is painted a mid blue with a light turquoise band", () => {
    const t = design.build({}).sourceTree(ID, "Coach"), hex = (k: string): string => t.colors[t.materials.indexOf(k)]!;
    expect(luminance(hex("blue"))).toBeGreaterThan(80);
    expect(luminance(hex("pale"))).toBeGreaterThan(200);
  });

  // regression: thin small springs
  it("stands on two broad coils under each bolster end with an upright damper before them", () => {
    const c = coach("sleeper", "blue"), s = c.at("truck-1/side-1/bolster-springs", /^spring$/), d = c.at("truck-1/side-1/bolster-springs", /^damper$/);
    expect(s.hi[1]! - s.lo[1]!).toBeGreaterThan(0.3);
    expect(s.hi[0]! - s.lo[0]!).toBeGreaterThan(0.8);
    expect(d.hi[1]! - d.lo[1]!).toBeGreaterThan(0.4);
    expect(d.hi[2]!).toBeGreaterThan(s.hi[2]!);
    expect(c.at("truck-1/side-1/axle-box-1", /^spring$/).ns.length).toBeGreaterThanOrEqual(2);
  });

  it("has a middle door only on the general coach", () => {
    expect(coach("general", "blue").has("door-3")).toBe(true);
    expect(coach("sleeper", "blue").has("door-3")).toBe(false);
  });

  it("ends in a gangway between two tubes, buffers, a screw coupling and a tail lamp", () => {
    const c = coach("sleeper", "blue");
    for (const e of ["front-end", "rear-end"]) {
      expect(c.at(`${e}/vestibule`).hi[1]!).toBeGreaterThan(3.4);
      for (const part of ["ladder", "tail-lamp", "screw-coupling", "brake-hoses"]) expect(c.has(`${e}/${part}`) || c.has(`${e}/draw-gear/${part}`), part).toBe(true);
    }
    const b = c.at("front-end/draw-gear", /^bufferFace$/);
    expect(b.hi[0]!).toBeCloseTo(11.15, 3);
    expect((b.hi[2]! - b.lo[2]!) - 0.45).toBeCloseTo(1.956, 1);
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
