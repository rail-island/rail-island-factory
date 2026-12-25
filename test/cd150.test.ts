import { describe, it, expect } from "vitest";
import { cd150, CD150_NUMBER } from "../generator/cd150.ts";
import { cd150Comparison } from "../generator/cd150Comparison.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import {
  isLeaf,
  type TreeNode,
  type LeafNode,
} from "../generator/sourceTree.ts";
import { RAIL_COLLECTOR_TOP } from "../generator/collector.ts";

function leaves(n: TreeNode): LeafNode[] {
  return isLeaf(n) ? [n] : n.children.flatMap(leaves);
}
describe("CD 150 transfer", () => {
  it("matches the native front and side elevations, corrected where the photographs measure otherwise", () => {
    const rows = cd150Comparison();
    expect(rows).toHaveLength(39);
    expect(new Set(rows.map((r) => r.id)).size).toBe(39);
    for (const row of rows) {
      for (let i = 0; i < 4; i++) {
        expect(
          Math.abs(row.model[i]! - row.source[i]!),
          `${row.id} component ${i}`,
        ).toBeLessThanOrEqual(row.tolerancePixels);
      }
    }
  });
  it("stands on the lettered 8.30 m between pivots and 3.20 m wheelbase, on standard gauge", () => {
    const nodes = leaves(cd150().sourceTree("test", "Test").root);
    const treads = nodes.filter((n) => n.id.startsWith("bogies/") && n.material === "steel" && n.max![1] - n.min![1] > 1.2);
    expect(treads).toHaveLength(8);
    const axleX = [...new Set(treads.map((n) => ((n.min![0] + n.max![0]) / 2).toFixed(3)))].map(Number).sort((a, b) => a - b);
    expect(axleX).toEqual([-5.75, -2.55, 2.55, 5.75]);
    for (const n of treads) {
      expect(n.min![1]).toBeCloseTo(0, 5);
      expect(Math.min(Math.abs(n.min![2]), Math.abs(n.max![2]))).toBeCloseTo(0.665, 4);
    }
  });
  it("raises the rear collector to the contact wire and folds the front one over the roof", () => {
    const nodes = leaves(cd150().sourceTree("test", "Test").root);
    const top = (name: string) => Math.max(...nodes.filter((n) => n.id.startsWith(`roof-equipment/pantographs/${name}/`)).map((n) => n.max![1]));
    expect(top("rear-pantograph")).toBeCloseTo(RAIL_COLLECTOR_TOP, 2);
    expect(top("front-pantograph")).toBeLessThan(4.75);
    expect(top("front-pantograph")).toBeGreaterThan(4.3);
  });
  it("hangs the body on two thick coils a side and each box between dampers", () => {
    const nodes = leaves(cd150().sourceTree("test", "Test").root);
    for (const [bogie, xc] of [["rear-bogie", -4.15], ["front-bogie", 4.15]] as const) {
      const within = (scope: string) => nodes.filter((n) => n.id.startsWith(`bogies/${bogie}/`) && new RegExp(`/${scope}(-\\d+)?/`).test(n.id));
      expect(within("axle-box").filter((n) => n.material === "boxCover")).toHaveLength(4);
      const coils = within("secondary-suspension").filter((n) => n.material === "spring");
      const centres = new Set(coils.map((n) => ((n.min![0] + n.max![0]) / 2 - xc).toFixed(2)));
      expect([...centres].sort()).toEqual(["-0.20", "0.20"]);
      expect(Math.min(...coils.map((n) => n.min![1]))).toBeCloseTo(0.29, 1);
      expect(Math.max(...coils.map((n) => n.max![1]))).toBeLessThan(0.7);
    }
  });
  it("carries a full running number with a valid check digit", () => {
    expect(CD150_NUMBER).toMatch(/^150 \d{3}-\d$/);
    const digits = [...CD150_NUMBER.replace(/\D/g, "")].map(Number);
    // Weights 2, 1, 2, ... from the right of the six digits; digit sums of products.
    const sum = digits
      .slice(0, 6)
      .reverse()
      .reduce((a, d, i) => a + (i % 2 === 0 ? ((2 * d) % 10) + Math.floor((2 * d) / 10) : d), 0);
    expect((10 - (sum % 10)) % 10).toBe(digits[6]);
  });
  it("hangs the green side skirt to 0.92 m and lowers it between the bogies", () => {
    const { json, bin } = parseGlb(cd150().toGlb("test"));
    const green = collectTriangles(json, bin).filter((t) => t.material === "green" && Math.min(...t.p.map((p) => Math.abs(p[2]!))) > 1.4).flatMap((t) => t.p);
    const lowest = (x0: number, x1: number) => Math.min(...green.filter((p) => Math.abs(p[0]) >= x0 - 1e-4 && Math.abs(p[0]) <= x1 + 1e-4).map((p) => p[1]));
    expect(lowest(0, 1.1)).toBeCloseTo(0.715, 3);
    expect(lowest(1.84, 5.95)).toBeCloseTo(0.92, 3);
  });
  it("sets the front plate and lamps level, just below the cream", () => {
    const nodes = leaves(cd150().sourceTree("test", "Test").root);
    const box = (id: string) => {
      const ns = nodes.filter((n) => n.id === id || n.id.startsWith(id + "/"));
      return [Math.min(...ns.map((n) => n.min![1])), Math.max(...ns.map((n) => n.max![1]))];
    };
    const [p0, p1] = box("front-cab/number-plate/housing");
    expect(p1!).toBeLessThan(1.77);
    expect(p1! - p0!).toBeCloseTo(0.2, 2);
    for (const lamp of ["right-marker-0", "right-marker-1", "left-marker-0", "left-marker-1"]) {
      const [l0, l1] = box(`front-cab/lamps/${lamp}`);
      expect((l0! + l1!) / 2).toBeCloseTo((p0! + p1!) / 2, 1);
    }
  });
});
