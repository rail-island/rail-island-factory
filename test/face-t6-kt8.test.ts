// What makes the Tatra T6A5 and KT8D5 recognisable (docs/models/recognisable-trams.md "tatra-t6", "tatra-kt8").

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import type { TreeNode } from "../generator/sourceTree";
import { tatraKt8, tatraKt8Lod, tatraT6, tatraT6Lod } from "../generator/trams";
import { streetBudgetOf } from "../generator/triangleBudget";

const t6 = tatraT6();
const kt8 = tatraKt8({ livery: "redWhite" });
const cars = [
  { name: "T6A5", m: t6, tris: readTriangles(toGlb("t6", t6)), nose: 6.6, lod: tatraT6Lod(), lodBudget: 100 },
  { name: "KT8D5", m: kt8, tris: readTriangles(toGlb("kt8", kt8)), nose: 14.3, lod: tatraKt8Lod({ livery: "redWhite" }), lodBudget: 300 },
];

describe.each(cars)("the $name's face", ({ m, tris, nose, lod, lodBudget }) => {
  const ahead = ([a, b, c]: number[][]) => {
    const [u, v] = [b!, c!].map((q) => q.map((x, i) => x - a![i]!)) as [number[], number[]];
    return Math.abs(u[1]! * v[2]! - u[2]! * v[1]!) > 2 * Math.abs(u[0]! * v[1]! - u[1]! * v[0]!);
  };
  const end = (e: number) => tris.filter((t) => t.p.every((q) => q[0] * e > nose));

  it("rakes one flat windscreen back from the crease, at both ends", () => {
    for (const e of [1, -1]) {
      // the pane between the posts, not the cab sides' windows
      const pane = end(e).filter((t) => t.material === "glass" && ahead(t.p)).flatMap((t) => t.p);
      const tip = (lo: number, hi: number, z = 1) => Math.max(...pane.filter(([, y, w]) => y >= lo && y <= hi && Math.abs(w) <= z).map((q) => q[0] * e));
      expect(Math.min(...pane.map((q) => q[1]))).toBeCloseTo(1.67, 1);
      expect(Math.max(...pane.map((q) => q[1]))).toBeCloseTo(2.88, 1);
      expect(tip(1.6, 1.8) - tip(2.8, 2.95)).toBeGreaterThan(0.2);
      // flat: at one height every point stands equally far out
      const foot = pane.filter((q) => q[1] < 1.68).map((q) => q[0] * e);
      expect(Math.max(...foot) - Math.min(...foot)).toBeLessThan(0.02);
    }
  });

  it("carries round lamps 1.14 m apart in the red belt", () => {
    for (const side of [-1, 1]) {
      const { min, max } = triBounds(end(1).filter((t) => t.material === "lampHead" && t.p.every((q) => q[2] * side > 0)));
      expect(max[1] - min[1]).toBeCloseTo(max[2] - min[2], 1);
      expect(((min[2] + max[2]) / 2) * side).toBeCloseTo(0.57, 1);
      expect((min[1] + max[1]) / 2).toBeCloseTo(1.05, 1);
    }
  });

  it("stays within the budgets, without overlaps", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(m.toGlb("car"))).toEqual([]);
    expect(lod.triangleCount()).toBeLessThanOrEqual(lodBudget);
  });
});

describe("their sides and roofs", () => {
  const ids = (m: typeof t6) => {
    const out: string[] = [];
    const walk = (n: TreeNode): void => { out.push(n.id); if ("children" in n) n.children.forEach(walk); };
    walk(m.sourceTree("x", "x").root);
    return out;
  };

  it("gives the T6A5 six windows on the left and four with three doors on the right", () => {
    const count = (re: RegExp) => ids(t6).filter((id) => re.test(id)).length;
    expect(count(/^left-side\/windows\/window-\d$/)).toBe(6);
    expect(count(/^right-side\/windows\/window-\d$/)).toBe(4);
    expect(count(/^right-side\/doors\/door-\d$/)).toBe(3);
    expect(count(/^left-side\/doors/)).toBe(0);
  });

  it("puts a route box on both of the KT8D5's cabs and the ribbed cover on its middle section", () => {
    const all = ids(kt8);
    for (const s of ["section0", "section2"]) expect(all).toContain(`${s}/roof-equipment/route-box`);
    expect(all).toContain("section1/roof-equipment/resistor-box");
  });
});
