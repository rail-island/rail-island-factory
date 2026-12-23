import { describe, expect, it } from "vitest";
import { M131_NUMBERS, m131, m131Lod } from "../generator/dmuM131";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodesOf = (unit: string) => leaves(m131({ unit }).sourceTree("proc-vehicle-csd-m131", "CSD M 131.1").root);
const nodes = nodesOf("motorCar");
const at = (prefix: string, mat?: string) => {
  const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min && (!mat || n.material === mat));
  expect(ns.length, prefix).toBeGreaterThan(0);
  const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
  return { ns, lo, hi };
};
const size = (b: { lo: number[]; hi: number[] }, k: number) => b.hi[k]! - b.lo[k]!;

describe("CSD M 131.1 Hurvinek, drawn from its photographs", () => {
  // regression: the roof headlamp was a small white block
  it("carries a big drum headlamp with a rim on each end's roof edge", () => {
    for (const end of ["front-end", "rear-end"]) {
      const rim = at(`${end}/roof-headlamp/rim/`), lens = at(`${end}/roof-headlamp/lens/`), drum = at(`${end}/roof-headlamp/housing/`);
      expect(size(rim, 1)).toBeCloseTo(0.33, 1);
      expect(size(rim, 2)).toBeCloseTo(size(rim, 1), 1);
      expect(size(lens, 1)).toBeLessThan(size(rim, 1) - 0.08);
      expect(size(drum, 0)).toBeGreaterThan(0.8);
      expect((rim.lo[1]! + rim.hi[1]!) / 2).toBeCloseTo(3.127, 2);
    }
  });

  // regression: the lower lamps were square boxes
  it("has round rimmed headlamps with smaller round marker lamps over them", () => {
    for (const end of ["front-end", "rear-end"])
      for (const i of [1, 2]) {
        const head = at(`${end}/headlamp-${i}/rim/`, "chrome"), mark = at(`${end}/marker-${i}/rim/`, "chrome");
        for (const [b, d] of [[head, 0.25], [mark, 0.175]] as const) {
          expect(size(b, 1)).toBeCloseTo(d, 1);
          expect(Math.abs(size(b, 1) - size(b, 2))).toBeLessThan(0.01);
        }
        expect(size(mark, 1)).toBeLessThan(size(head, 1) - 0.05);
        expect(mark.lo[1]).toBeGreaterThan(head.hi[1]!);
        expect(at(`${end}/headlamp-${i}/lens/`).ns.every((n) => n.material === "lampWhite")).toBe(true);
        expect(at(`${end}/marker-${i}/lens/`).ns.every((n) => n.material === "tailLens")).toBe(true);
      }
  });

  // regression: a long dark radiator box ran along the roof
  it("has a clean curved roof: only the four low ventilators stand on its middle", () => {
    const crown = at("roof/crown");
    expect(crown.hi[1]).toBeCloseTo(3.377, 3);
    const middle = nodes.filter((n) => n.max && n.max[1]! > 3.4 && Math.abs((n.min![2]! + n.max[2]!) / 2) < 0.9);
    expect(new Set(middle.map((n) => n.id.split("/").slice(0, 2).join("/")))).toEqual(new Set([1, 2, 3, 4].map((i) => `roof/ventilator-${i}`)));
    for (const i of [1, 2, 3, 4]) expect(size(at(`roof/ventilator-${i}/`), 0)).toBeLessThan(0.6);
    expect(at("roof-equipment/exhaust-1/").hi[1]).toBeLessThan(3.5);
  });

  it("is the same turned end for end: a lone door left, a door and an end window right", () => {
    const right = at("body/right-side/windows/end-window-1/"), left = at("body/left-side/windows/end-window-1/");
    expect(right.lo[0]).toBeGreaterThan(4.7);
    expect(left.hi[0]).toBeLessThan(-4.7);
    for (const part of ["doors/door-1/", "doors/door-2/", "windows/window-3/", "louvres"]) {
      const a = at(`body/right-side/${part}`), b = at(`body/left-side/${part}`);
      for (const k of [0, 2]) {
        expect(b.lo[k], part).toBeCloseTo(-a.hi[k]!, 3);
        expect(b.hi[k], part).toBeCloseTo(-a.lo[k]!, 3);
      }
    }
    expect(M131_NUMBERS.motorCar).toBe("M 131.1238");
  });

  it("hangs each axle in its guards on a leaf spring with coil springs at its ends", () => {
    for (const i of [1, 2])
      for (const s of ["right", "left"]) {
        const gear = `running-gear/axle-${i}/${s}-suspension`;
        expect(size(at(`${gear}/spring/`), 0)).toBeGreaterThan(1.8);
        expect(at(`${gear}/spring/`).ns.filter((n) => n.kind === "rod" && n.material === "springIron")).toHaveLength(6);
        expect(at(`${gear}/axle-guard/`).lo[1]).toBeCloseTo(0.2, 2);
        expect(at(`${gear}/axle-box/`).ns.length).toBeGreaterThan(2);
      }
  });

  it("shows no open face from outside, stays in its budgets and strips the trailer", () => {
    for (const unit of ["motorCar", "trailer"]) {
      const m = m131({ unit });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      expect(m131Lod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
      const { json, bin } = parseGlb(m.toGlb("m131"));
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.06).length, dir.join()).toBeLessThanOrEqual(2);
    }
    const trailer = nodesOf("trailer");
    for (const p of ["roof-equipment/", "underframe/engine", "underframe/gearbox", "underframe/right-side/tank", "underframe/right-side/cooling-pipes"]) expect(trailer.some((n) => n.id.startsWith(p)), p).toBe(false);
  });
});
