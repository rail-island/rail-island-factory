// What makes the Tatra KT4 and the GT4 recognisable (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { gt4Tram, gt4TramLod } from "../generator/gt4Stuttgart";
import { tatraKt4, tatraKt4Lod } from "../generator/tatraKt4";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { streetBudgetOf } from "../generator/triangleBudget";

const built = (name: string, m: ReturnType<typeof gt4Tram>) => {
  const glb = toGlb(name, m);
  const leaves: LeafNode[] = [];
  const walk = (n: TreeNode): void => { if (isLeaf(n)) leaves.push(n); else n.children.forEach(walk); };
  walk(m.sourceTree(name, name).root);
  const box = (re: RegExp) => {
    const l = leaves.filter((n) => n.triangles > 0 && re.test(n.id));
    expect(l.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...l.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...l.map((n) => n.max![i]!))) };
  };
  return { m, glb, tris: readTriangles(glb), box };
};
const mid = (b: { min: number[]; max: number[] }, i: number) => (b.min[i]! + b.max[i]!) / 2;

describe("the Tatra KT4", () => {
  const { m, glb, tris, box } = built("proc-vehicle-tatra-kt4", tatraKt4());

  it("leans one wide screen back over an upright red belt with a round lamp in each half", () => {
    const glass = tris.filter((t) => t.material === "glass").flatMap((t) => t.p).filter((p) => Math.abs(p[2]) < 0.6 && p[0] > 8);
    const tip = (y0: number, y1: number) => Math.max(...glass.filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[0]));
    expect(tip(1.6, 1.8) - tip(2.8, 3)).toBeGreaterThan(0.2);
    const screen = box(/front-cab\/screen/);
    expect(screen.max[2]! - screen.min[2]!).toBeGreaterThan(1.25);
    const lamps = triBounds(tris.filter((t) => t.material === "lampHead"));
    expect(lamps.max[2] - lamps.min[2]).toBeGreaterThan(1);
    expect((lamps.min[1] + lamps.max[1]) / 2).toBeCloseTo(1, 1);
  });

  it("puts a ventilation panel over each of its four doors", () => {
    for (const [s, d] of [[0, 1], [0, 2], [1, 1], [1, 2]]) {
      const at = `section${s}/right-side/doors/door-${d}/`;
      expect(box(new RegExp(`${at}ventilation-panel`)).min[1]).toBeGreaterThanOrEqual(box(new RegExp(`${at}outline`)).max[1]! - 0.05);
    }
  });

  it("stays within the budget, without overlaps", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(tatraKt4Lod().triangleCount()).toBeLessThanOrEqual(200);
  });
});

describe("the GT4", () => {
  const { m, glb, tris, box } = built("proc-vehicle-kvag-gt4", gt4Tram());

  it("narrows to round ends with two head lamps one over the other at the front only", () => {
    const end = tris.filter((t) => t.material === "yellow" && t.p.every((p) => p[0] > 8.6)).flatMap((t) => t.p);
    expect(Math.max(...end.map((p) => Math.abs(p[2])))).toBeLessThan(0.85);
    const [up, low, rear] = [/front-end\/lamps\/upper/, /front-end\/lamps\/lower/, /rear-end\/lamps\/head/].map(box);
    expect(mid(up!, 2)).toBeCloseTo(mid(low!, 2), 2);
    expect(mid(up!, 1) - mid(low!, 1)).toBeGreaterThan(0.22);
    expect(rear!.max[0]).toBeLessThan(-8);
  });

  it("stands a route number box on the roof at both ends", () => {
    for (const e of ["front", "rear"]) expect(box(new RegExp(`${e}-end/route-number/housing`)).max[1]).toBeGreaterThan(3.3);
  });

  it("has both front section doors ahead of the joint, on the right only", () => {
    const joint = box(/^joint0/);
    expect(box(/section0\/right-side\/doors\/door-2/).min[0]).toBeGreaterThan(joint.max[0]!);
    expect(() => box(/left-side\/doors/)).toThrow();
  });

  it("stays within the budget, without overlaps", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(gt4TramLod().triangleCount()).toBeLessThanOrEqual(200);
  });
});
