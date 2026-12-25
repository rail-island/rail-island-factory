import { describe, expect, it } from "vitest";
import { drgSvt877, drgSvt877Lod } from "../generator/deUnits";
import { noseD } from "../generator/deSvt877Nose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const cache = new Map<string, LeafNode[]>();
const model = (params: Record<string, string>): LeafNode[] => {
  const key = JSON.stringify(params);
  if (!cache.has(key)) cache.set(key, leaves(drgSvt877(params).sourceTree("x", "x").root).filter((n) => n.min));
  return cache.get(key)!;
};
const at = (nodes: LeafNode[], part: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.includes(part) && (!mat || n.material === mat));
  expect(ns.length, `${part} ${mat ?? ""}`).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { lo, hi, size: hi.map((h, k) => h - lo[k]!) };
};
const SKIN = "cab-face/skin";

describe("the Fliegender Hamburger, drawn from its photographs", () => {
  // regression: the band over the windows ran straight and level
  it("dips the violet brow behind the corner panes and climbs to the roof's edge", () => {
    const brow = at(model({ unit: "endCar" }), SKIN, "violet"), dome = at(model({ unit: "endCar" }), SKIN, "roofG");
    expect(brow.hi[1]!).toBeGreaterThan(3.1);
    // the silver dome comes down over the front, far below the roof's edge
    expect(dome.lo[1]!).toBeLessThan(2.85);
    expect(dome.hi[1]!).toBeCloseTo(3.65, 2);
  });

  // regression: a short blunt nose under a low hood
  it("rounds the nose in one long half ellipse to a crease behind the cab", () => {
    expect(noseD(0, 2)).toBeLessThan(0.05);
    expect(noseD(0.7, 2)).toBeGreaterThan(0.3);
    expect(noseD(1.1, 2)).toBeGreaterThan(0.8);
    expect(noseD(1.415, 2)).toBeCloseTo(2.42, 1);
    // the dome over the panes leans back, then runs level into the roof
    expect(noseD(0, 3.15)).toBeLessThan(0.8);
    expect(noseD(0, 3.62)).toBeGreaterThan(1.8);
  });

  // regression: a tight row of 17 narrow panes
  it("spaces a few wide windows with cream panels as broad between them", () => {
    const text = (unit: string) => new Set(model({ unit }).filter((n) => n.material.toLowerCase().includes("glass") && !n.id.includes(SKIN) && n.min![2]! > 1.2 && !n.id.includes("door") && n.max![0]! - n.min![0]! > 0.5 && n.max![0]! - n.min![0]! < 0.85).map((n) => Math.round(((n.min![0]! + n.max![0]!) / 2) * 5) / 5));
    const xs = [...text("endCar")].sort((a, b) => b - a);
    // the cab window and six in the saloon
    expect(xs).toHaveLength(7);
    for (let i = 2; i < xs.length; i++) expect(xs[i - 1]! - xs[i]!, `window ${i}`).toBeGreaterThan(1.3);
    // and the second car the cab window and eight
    expect([...text("train")].filter((x) => x < 0)).toHaveLength(9);
  });

  // regression: the cab side window was a big trapezoid
  it("keeps the cab's side window narrow behind the crease, a long blank panel before it", () => {
    const front = Math.max(...model({ unit: "endCar" }).filter((n) => !n.id.includes("cab-face")).filter((n) => n.material.toLowerCase().includes("glass")).map((n) => n.max![0]!));
    const tip = Math.max(...model({ unit: "endCar" }).map((n) => n.max![0]!));
    expect(tip - front).toBeGreaterThan(2.4);
    // the corner panes end 0.75 m from the centre line
    expect(at(model({ unit: "endCar" }), SKIN, "cabGlass").hi[2]!).toBeLessThan(0.78);
  });

  it("carries the bumper's two horns, and DB's coupler and dome lamp instead of them", () => {
    const drg = model({ unit: "endCar" }), db = model({ unit: "endCar", livery: "dbVt04" });
    expect(at(drg, "bumper/horn-left", "black").hi[2]!).toBeGreaterThan(1.1);
    expect(db.some((n) => n.id.includes("bumper"))).toBe(false);
    expect(at(db, "dome-lamp", "lampHead").lo[1]!).toBeGreaterThan(3.2);
    expect(at(db, SKIN, "cabGlass").hi[1]!).toBeGreaterThan(at(drg, SKIN, "cabGlass").hi[1]! + 0.25);
  });

  it("keeps the coupling planes and the budgets, with no flickering faces near or far", () => {
    for (const livery of ["drg", "dbVt04"]) for (const unit of ["endCar", "train"]) {
      const m = drgSvt877({ unit, livery }), lod = drgSvt877Lod({ unit, livery }), cars = unit === "train" ? 2 : 1;
      expect(at(model({ unit, livery }), "").size[0]!, unit).toBeCloseTo(20.96 * cars, 2);
      expect(m.exteriorTriangleCount(), unit).toBeLessThanOrEqual(16_000 * cars);
      expect(lod.triangleCount(), unit).toBeLessThanOrEqual(100 * cars);
      for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("x")), `${livery} ${unit}`).toEqual([]);
    }
  });
});
