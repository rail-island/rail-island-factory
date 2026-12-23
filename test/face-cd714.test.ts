// What makes the CD 714 recognisable (docs/models/small-diesels.md, assets/cd-714/SOURCES.md):
// the wide cab towering over low narrow hoods, its windows, the flat red roof, the
// stack before it and the white arrow with the grille set to one side.
import { beforeAll, describe, expect, it } from "vitest";
import { CD714_NUMBER, cd714, cd714Lod } from "../generator/cd714.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CD 714", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: ReturnType<typeof box>, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = cd714();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("raises a wide cab over low narrow hoods", () => {
    const hood = box(/^body\/hood\//), cab = box(/^body\/cab\/shell\//), roof = box(/^body\/cab\/roof\//);
    expect(size(hood, 2)).toBeLessThan(1.9);
    expect(hood.max[1]).toBeLessThan(3.15);
    expect(size(cab, 2)).toBeGreaterThan(2.9);
    expect(roof.max[1]! - hood.max[1]!).toBeGreaterThan(1);
  });

  it("has a flat red roof reaching out past the cab at both ends", () => {
    const roof = box(/^body\/cab\/roof\//), cab = box(/^body\/cab\/shell\//);
    expect(roof.min[0]).toBeLessThan(cab.min[0]! - 0.4);
    expect(roof.max[0]).toBeGreaterThan(cab.max[0]! + 0.3);
    expect(new Set(of(/^body\/cab\/roof\//).map((n) => n.material))).not.toContain("roof");
    expect(of(/^body\/cab\/roof\//).some((n) => n.material === "redRoof" && n.max![1] > 4.15)).toBe(true);
  });

  it("fills the upper cab with glass, the door changing sides at the two ends", () => {
    for (const s of ["left", "right"]) for (const i of [1, 2, 3]) expect(size(box(new RegExp(`cab/${s}-side/window-${i}/glass`)), 1)).toBeGreaterThan(0.65);
    for (const end of ["front", "rear"]) {
      const wide = box(new RegExp(`cab/${end}-windows/wide-window/glass`));
      expect(size(wide, 2)).toBeGreaterThan(1.9);
      expect(size(wide, 1)).toBeGreaterThan(1);
    }
    const hood = box(/^body\/hood\//);
    expect(box(/cab\/rear-windows\/door-window/).min[2]).toBeGreaterThan(hood.max[2]!);
    expect(box(/cab\/front-windows\/door-window/).max[2]).toBeLessThan(hood.min[2]!);
  });

  it("paints a broad white arrow on both ends, the grille off the middle of the long one only", () => {
    for (const end of ["front", "rear"]) {
      const v = box(new RegExp(`${end}-end/white-v`));
      expect(size(v, 2)).toBeGreaterThan(1.6);
      expect(size(v, 1)).toBeGreaterThan(0.9);
    }
    const g = box(/^body\/rear-end\/grille\/slats/);
    expect(size(g, 2)).toBeGreaterThan(0.9);
    expect(size(g, 1)).toBeGreaterThan(0.7);
    expect((g.min[2]! + g.max[2]!) / 2).toBeGreaterThan(0.2);
    expect(of(/^body\/front-end\/grille/)).toHaveLength(0);
    expect(CD714_NUMBER).toBe("714 017-1");
  });

  it("stands a tall thick stack before the cab, above its roof", () => {
    const stack = box(/^body\/exhaust\//), roof = box(/^body\/cab\/roof\//), cab = box(/^body\/cab\/shell\//);
    expect(stack.max[1]! - roof.max[1]!).toBeGreaterThan(0.25);
    expect(stack.max[0]).toBeLessThan(cab.min[0]!);
    expect(stack.min[2]).toBeGreaterThan(0.4);
    expect(size(stack, 0)).toBeGreaterThan(0.4);
  });

  it("stands on deep bogies with a battery box between, inside the loading gauge", () => {
    for (const b of ["front", "rear"]) {
      const f = box(new RegExp(`bogies/${b}-bogie/frame`));
      expect(f.min[1]).toBeLessThan(0.4);
      expect(f.max[1]).toBeGreaterThan(0.85);
      expect(size(f, 0)).toBeGreaterThan(3.4);
    }
    expect(box(/^underframe\/battery-box/).min[1]).toBeLessThan(0.3);
    expect(size(box(/./), 2)).toBeLessThanOrEqual(3.1);
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1), dir.join()).toEqual([]);
  });

  it("keeps the cab, the arrow and the stack in the distant model", () => {
    const m = cd714Lod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low"));
    const tris = collectTriangles(low.json, low.bin);
    const top = (re: RegExp) => Math.max(...tris.filter((t) => re.test(t.material)).flatMap((t) => t.p.map((p) => p[1]!)));
    expect(top(/^exhaust$/)).toBeGreaterThan(top(/^redRoof$/) + 0.2);
    expect(top(/^redRoof$/)).toBeGreaterThan(top(/^blueRoof$/) + 1);
    expect(tris.some((t) => t.material === "white")).toBe(true);
  });
});
