// What makes the CD 771 recognisable (docs/models/diesel-locos.md, assets/cd-771/SOURCES.md):
// the hood ends' one tall narrow louvre under a visor with the big headlamp, separate
// grilles between plain doors, the round cab roof with its visors, and bogies with the
// rhombic beam hung outside.
import { beforeAll, describe, expect, it } from "vitest";
import { CD771_LIVERIES, cd771, cd771Lod } from "../generator/cd771.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const liveries = Object.keys(CD771_LIVERIES);

describe("CD 771", () => {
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
    const m = cd771();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
  });

  it("keeps every livery within the budget", () => {
    for (const livery of liveries) expect(cd771({ livery }).triangleCount(), livery).toBeLessThanOrEqual(16000);
  });

  it("has one tall narrow louvre in each hood end, under a headlamp and between two low lamps", () => {
    for (const hood of ["short", "long"]) {
      const g = box(new RegExp(`^${hood}-hood/end/grille/`)), lamp = box(new RegExp(`^${hood}-hood/end/headlight/`)), low = box(new RegExp(`^${hood}-hood/end/lamps/`));
      expect(size(g, 2)).toBeLessThan(0.42);
      expect(size(g, 1)).toBeGreaterThan(1.3);
      expect(g.max[2]! + g.min[2]!).toBeCloseTo(0, 5);
      expect(lamp.min[1]).toBeGreaterThan(g.max[1]!);
      expect(size(lamp, 2)).toBeGreaterThan(0.4);
      expect(low.max[1]).toBeLessThan(2.25);
      expect(size(low, 2)).toBeGreaterThan(1.6);
    }
  });

  it("reaches out over the hood's face and leans the face out toward it", () => {
    const roof = box(/^short-hood\/roof\//), face = box(/^short-hood\/band-(green|cream)\/face/);
    expect(roof.max[0]).toBeGreaterThan(7.85);
    expect(face.max[0]! - face.min[0]!).toBeGreaterThan(0.15);
  });

  it("sets a few separate grilles between plain doors, not louvres along the whole band", () => {
    for (const side of ["left", "right"]) {
      const g = of(new RegExp(`^hood-${side}/louvres/`)), s = box(new RegExp(`^hood-${side}/shutters/`));
      const wide = g.reduce((sum, n) => sum + n.max![0]! - n.min![0]!, 0);
      expect(wide).toBeGreaterThan(2.5);
      expect(wide).toBeLessThan(4);
      for (const n of g) expect(n.max![0]! < -3.6 || n.min![0]! > -0.8, n.id).toBe(true);
      expect(s.max[0]).toBeLessThan(-3.7);
      expect(size(s, 1)).toBeGreaterThan(0.95);
    }
  });

  it("rounds the cab's roof and flares it past the walls at both ends", () => {
    const roof = box(/^cab\/roof\//), body = box(/^cab\/body\//);
    expect(roof.max[0]! - body.max[0]!).toBeGreaterThan(0.3);
    expect(body.min[0]! - roof.min[0]!).toBeGreaterThan(0.3);
    expect(roof.max[1]! - body.max[1]!).toBeGreaterThan(0.85);
    const { json, bin } = parseGlb(glb);
    const slopes = new Set(collectTriangles(json, bin).filter((t) => t.material === "cabGreen").flatMap((t) => t.p).filter((p) => Math.abs(p[2]!) > 0.01).map((p) => p[1]!.toFixed(2)));
    expect(slopes.size).toBeGreaterThanOrEqual(6);
    for (const w of ["front-left", "front-right", "rear-left", "rear-right"]) {
      const pane = box(new RegExp(`^cab/end-windows/${w}/glass`));
      expect(size(pane, 1)).toBeGreaterThan(0.7);
      expect(Math.min(Math.abs(pane.min[2]!), Math.abs(pane.max[2]!))).toBeGreaterThan(0.98);
    }
  });

  it("hangs the rhombic beam outside deep bogies", () => {
    for (const b of ["short", "long"]) {
      const beam = box(new RegExp(`^bogies/${b}-hood-bogie/beam/`)), frame = box(new RegExp(`^bogies/${b}-hood-bogie/frame/`));
      expect(size(beam, 0)).toBeGreaterThan(2.4);
      expect(beam.max[2]).toBeGreaterThan(frame.max[2]! + 0.03);
      expect(frame.min[1]).toBeLessThan(0.45);
      expect(frame.max[1]).toBeGreaterThan(1.15);
      expect(size(frame, 0)).toBeGreaterThan(5.4);
    }
  });

  it("carries photographed numbers", () => {
    expect(Object.values(CD771_LIVERIES).map((l) => l.number)).toEqual(["771 099-9", "771 172-4", "771 078-3"]);
  });

  it("has no flicker and no hole in the body", () => {
    for (const livery of liveries) expect(findCoplanarOverlaps(cd771({ livery }).toGlb("test")), livery).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.25), dir.join()).toEqual([]);
  });

  it("keeps the pale band and the cab's glass in every distant model", () => {
    for (const livery of liveries) {
      const m = cd771Lod({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(100);
      const low = parseGlb(m.toGlb("low"));
      const mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
      expect(mats.has(livery === "cd771No421" ? "yellow" : "cream"), livery).toBe(true);
      expect([...mats].some((x) => /glass/i.test(x)), livery).toBe(true);
    }
  });
});
