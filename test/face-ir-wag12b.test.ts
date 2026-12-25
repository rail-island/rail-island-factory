// What makes the Indian WAG-12B recognisable (assets/ir-wag12b/SOURCES.md): the raked guarded screen over an
// upright face with the whole class and number beside the lamp panel, the full-width plough closed to the
// frame, the bright blue sides with large names, and sides that differ in their hatch and louvre.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { irWag12b, irWag12bLod } from "../generator/inWag12b.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("IR WAG-12B", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => n.id.includes("front-section") && re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: { min: number[]; max: number[] }, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = irWag12b();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(30000);
  });

  it("rakes the windscreen back over an upright face", () => {
    expect(size(box(/cab\/windscreen-left\/glass\//), 0)).toBeGreaterThan(0.3);
    expect(size(box(/cab\/flag\//), 0)).toBeLessThan(0.05);
  });

  it("keeps the class and the number clear of the lamp panel between them", () => {
    const panel = box(/cab\/lamp-panel\//), cls = box(/cab\/class\//), number = box(/cab\/number\//);
    // the viewer's left is +z
    expect(cls.min[2]).toBeGreaterThan(0.29);
    expect(number.max[2]).toBeLessThan(-0.29);
    expect(cls.max[2]! - cls.min[2]!).toBeGreaterThan(0.5);
    expect(panel.max[1]).toBeGreaterThan(cls.max[1]!);
  });

  it("closes the upright plough to the frame across the whole width", () => {
    const p = box(/lower-end\/plough\//);
    expect(p.max[1]).toBeGreaterThanOrEqual(1.17);
    expect(p.min[1]).toBeLessThan(0.2);
    expect(size(p, 2)).toBeGreaterThan(3);
    expect(size(box(/lower-end\/plough\/.*face/), 0)).toBeLessThan(0.4);
  });

  it("paints the side hardly darker than the face", () => {
    const sum = (name: string) => {
      const h = irWag12b().materials()[name]!.color as string;
      return [1, 3, 5].reduce((a, i) => a + parseInt(h.slice(i, i + 2), 16), 0);
    };
    expect(sum("body") / sum("face")).toBeGreaterThan(0.85);
  });

  it("names the railway large in Hindi on one side and in English on the other, the hatch at opposite ends", () => {
    const hindi = box(/right-side\/railway-name\//), english = box(/left-side\/railway-name\//);
    expect(size(hindi, 0)).toBeGreaterThan(3);
    expect(size(hindi, 1)).toBeGreaterThan(0.6);
    expect(size(english, 0)).toBeGreaterThan(4);
    expect(box(/right-side\/hatch\//).max[0]).toBeLessThan(hindi.min[0]!);
    expect(box(/left-side\/hatch\//).min[0]).toBeGreaterThan(english.max[0]!);
    expect(nodes.some((n) => /left-side\/louvre\//.test(n.id))).toBe(false);
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05]] as const)
      expect(insideSeen(tris, [...dir], 0.04).filter((p) => p[1]! > 1.2).length, String(dir)).toBeLessThan(20);
  });

  it("keeps the distant model in its budget, with the face and the black mask", () => {
    const low = irWag12bLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(200);
    const mats = leaves(low.sourceTree("x", "x").root).map((n) => n.material);
    expect(mats).toContain("face");
    expect(mats).toContain("mask");
  });
});
