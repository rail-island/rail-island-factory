// The Sqns container wagon and its Maersk box (generator/sqnsWagon.ts, docs/models/freight-wagons.md): what the
// photographs in assets/wagon-sqns/ show and an earlier, plainer model lacked.
import { describe, expect, it } from "vitest";
import { sqnsContainerWagon, sqnsContainerWagonLod } from "../generator/sqnsWagon";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Sqns container wagon drawn from its photographs", () => {
  const m = sqnsContainerWagon();
  const nodes = leaves(m.sourceTree("sqns", "sqns").root);
  const box = (re: RegExp) => {
    const hit = nodes.filter((n) => re.test(n.id));
    expect(hit.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...hit.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...hit.map((n) => n.max![i]!))) };
  };

  it("hangs a belly 0.84 m under the frame top between the bogies, with stiffeners and hinged spigot housings", () => {
    const belly = box(/frame\/right-side\/lower-flange/);
    expect(1.2 - belly.min[1]!).toBeCloseTo(0.84, 2);
    expect(belly.max[0]! - belly.min[0]!).toBeCloseTo(10.4, 1);
    for (const side of ["right", "left"]) {
      expect(box(new RegExp(`frame/${side}-side/stiffeners`)).max[1]).toBeCloseTo(1.18, 2);
      expect(box(new RegExp(`frame/${side}-side/spigot-housings`)).min[1]).toBeLessThan(1.1);
      const wheel = box(new RegExp(`frame/${side}-side/handbrake`));
      expect((wheel.min[0]! + wheel.max[0]!) / 2).toBeCloseTo(-2.75, 1);
    }
  });

  it("carries the bogies' springs and axle boxes outside the wheels", () => {
    for (const k of [1, 2]) {
      const wheels = box(new RegExp(`bogie-${k}/wheelset`));
      const boxes = box(new RegExp(`bogie-${k}/frame/axle-box`));
      expect(boxes.max[2]!).toBeGreaterThan(wheels.max[2]! + 0.1);
      expect(nodes.some((n) => n.id.includes(`bogie-${k}/`) && n.material === "spring")).toBe(true);
    }
  });

  it("fills the box's side with MAERSK in bold capitals, on both sides, the star square before it", () => {
    const { json, bin } = parseGlb(m.toGlb("sqns", "vehicle"));
    const tris = collectTriangles(json, bin, { loads: "goods" }).filter((t) => t.load);
    for (const s of [1, -1]) {
      const pts = (mat: string) => tris.filter((t) => t.material === mat && t.p.every((p) => p[2] * s > 1.2)).flatMap((t) => t.p.map((p) => [p[0] * s, p[1]] as const));
      const [ink, star] = [pts("ink"), pts("maerskBlue")];
      const u = ink.map((p) => p[0]), y = ink.map((p) => p[1]);
      expect(Math.max(...u) - Math.min(...u)).toBeGreaterThan(7);
      expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(1);
      expect(Math.max(...star.map((p) => p[0]))).toBeLessThan(Math.min(...u));
      // bold: the letters cover more than half of the rectangle they stand in
      const area = tris.filter((t) => t.material === "ink" && t.p.every((p) => p[2] * s > 1.2)).reduce((a, { p: [a0, b, c] }) => a + Math.abs((b[0] - a0[0]) * (c[1] - a0[1]) - (c[0] - a0[0]) * (b[1] - a0[1])) / 2, 0);
      expect(area / 7.3 / 1.1).toBeGreaterThan(0.5);
      expect(pts("warning").length).toBeGreaterThan(0);
    }
  });

  it("stays within its budget, without flicker, near and far, empty and loaded", () => {
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(16_000);
    const low = sqnsContainerWagonLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    for (const b of [m.toGlb("sqns", "vehicle"), low.toGlb("sqns", "vehicle")]) for (const loads of [false, "goods"]) expect(findCoplanarOverlaps(b, undefined, { loads })).toEqual([]);
  });
});
