// What makes the CSD T 679.0 recognisable (docs/models/diesel-locos.md, assets/csd-t679/SOURCES.md):
// a round nose bowed forward under two panes and two that wrap the corners, the cream cab with
// one curved whisker coming to a point, the brown band between steel rails, one big headlight.
import { beforeAll, describe, expect, it } from "vitest";
import { T679_NUMBER, csdT6790, csdT6790Lod } from "../generator/csdT679.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CSD T 679.0", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** What a viewer ahead sees at (z, y): the material and x of the foremost surface. */
  const ahead = (z: number, y: number): { mat: string; x: number } => {
    let best = { mat: "", x: -Infinity };
    for (const { p: [a, b, c], material } of tris) {
      const d = (b![2]! - a![2]!) * (c![1]! - a![1]!) - (c![2]! - a![2]!) * (b![1]! - a![1]!);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((z - a![2]!) * (c![1]! - a![1]!) - (c![2]! - a![2]!) * (y - a![1]!)) / d;
      const v = ((b![2]! - a![2]!) * (y - a![1]!) - (z - a![2]!) * (b![1]! - a![1]!)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const x = a![0]! + u * (b![0]! - a![0]!) + v * (c![0]! - a![0]!);
      if (x > best.x) best = { mat: material, x };
    }
    return best;
  };
  beforeAll(() => {
    const m = csdT6790();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("bows its nose forward and leans it back over the windows", () => {
    const at = (z: number, y: number) => ahead(z, y).x;
    expect(at(0.3, 1.85) - at(1.05, 1.85)).toBeGreaterThan(0.1);
    expect(at(0.3, 1.85) - at(1.4, 1.85)).toBeGreaterThan(0.35);
    expect(at(0.3, 1.85) - at(0.3, 3.2)).toBeGreaterThan(0.18);
    expect(at(0.5, 3.5) - at(0.5, 3.75)).toBeGreaterThan(0.15);
  });

  it("paints the cab cream down to one curved whisker over orange, and a brown band under it", () => {
    for (const s of [-1, 1]) {
      expect([1.72, 1.9, 2.04, 2.2, 2.3].map((y) => ahead(s * 0.07, y).mat)).toEqual(["orange", "orange", "cream", "cream", "cream"]);
      expect([1.9, 2.15, 2.3, 2.45, 2.52].map((y) => ahead(s * 0.8, y).mat)).toEqual(["orange", "orange", "cream", "orange", "orange"]);
      expect(ahead(s * 0.5, 1.42).mat).toBe("brown");
    }
    expect(new Set(tris.map((t) => t.material)).has("blue")).toBe(false);
  });

  it("wraps a quarter pane round each corner beside the two windscreens", () => {
    for (const s of [-1, 1]) expect([0, 0.5, 1.0, 1.3].map((z) => ahead(s * z, 3.1).mat)).toEqual(["cream", "glass", "glass", "glass"]);
    for (const e of ["front", "rear"]) for (const side of ["left", "right"]) {
      const q = box(new RegExp(`^body/${e}-cab/nose/skin/${side}-quarter-pane`));
      expect(q.max[0]! - q.min[0]!).toBeGreaterThan(0.25);
      expect(q.max[2]! - q.min[2]!).toBeGreaterThan(0.15);
    }
  });

  it("puts the eaves where the photographs have them, half a metre under the drawing's", () => {
    const frame = box(/^body\/sides\/right-side\/filter-window\/frame/);
    expect(frame.max[1]).toBeCloseTo(3.25, 1);
    expect(box(/^body\/shell\/crown/).max[1]).toBeLessThan(4);
    expect(box(/^body\/front-cab\/headlight\/lens/).max[1]).toBeGreaterThan(3.88);
  });

  it("has its shutters at one cab on both sides and the ladder on one side only", () => {
    for (const side of ["left", "right"]) expect(box(new RegExp(`^body/sides/${side}-side/shutters`)).max[0]).toBeLessThan(-4);
    expect(box(/^body\/sides\/ladder/).min[2]).toBeGreaterThan(1);
  });

  it("carries the photographed number", () => {
    expect(T679_NUMBER).toBe("T 679.019");
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      // at most a stray sample at a sheet's or rod's edge, never a gap
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).length, dir.join()).toBeLessThanOrEqual(3);
  });

  it("keeps the livery in the distant model", () => {
    const m = csdT6790Lod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low"));
    const mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["orange", "cream", "brown", "filterMesh"]) expect(mats.has(x), x).toBe(true);
  });
});
