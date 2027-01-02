// What makes the OBB 2016 recognisable, measured on photographs (generator/atObb2016Body.ts,
// assets/obb-2016/SOURCES.md): a flat face between two creases leaning back over a knee, one wide flush screen,
// the big OBB marks, grilles that differ from side to side, a slanted black field ahead of the cab side window,
// and a deep curved plough close under the buffers.
import { beforeAll, describe, expect, it } from "vitest";
import { OBB2016_NUMBER, obb2016, obb2016Lod } from "../generator/atObb2016.ts";
import { CREASE, EAVE, KNEE, SCREEN, SKIRT, W } from "../generator/atObb2016Body.ts";
import { BUFFERS } from "../generator/atObb2016Under.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front", 1], ["rear", -1]] as const;

describe("OBB 2016", () => {
  let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
  const box = (re: RegExp, mat?: string) => {
    const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
    expect(g.length, String(re)).toBeGreaterThan(0);
    const min = [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max = [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!)));
    return { min, max, size: max.map((v, i) => v - min[i]!) };
  };
  /** How far the red stands ahead at height y in the middle of end e. */
  const reach = (e: number, y: number): number => {
    let far = 0;
    for (const t of tris) if (t.material === "red") for (const p of t.p) if (Math.abs(p[1]! - y) < 0.011 && Math.abs(p[2]!) < 0.01) far = Math.max(far, e * p[0]!);
    return far;
  };
  beforeAll(() => {
    const m = obb2016();
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
    glb = m.toGlb("test");
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin);
  });

  it("leans back from a knee, more over the screen's foot, and has no brow over the screen", () => {
    for (const [, e] of ENDS) {
      const [lip, knee, foot, head, over] = [SKIRT, KNEE, SCREEN[0], SCREEN[1], 3.52].map((y) => reach(e, y));
      expect(knee! - lip!).toBeCloseTo(0.02, 2);
      const slope = (a: number, b: number, h: number): number => (a - b) / h;
      expect(slope(foot!, head!, SCREEN[1] - SCREEN[0])).toBeGreaterThan(1.4 * slope(knee!, foot!, SCREEN[0] - KNEE));
      expect(over!).toBeLessThan(head!);
    }
  });

  it("fills the face between its creases with one screen", () => {
    for (const [end] of ENDS) {
      const s = box(new RegExp(`^${end}-cab/windscreen/glass/`), "glass");
      expect(s.size[2]!).toBeGreaterThan(1.85 * CREASE);
      expect(s.size[2]! / (SCREEN[1] - SCREEN[0])).toBeGreaterThan(2.2);
    }
  });

  it("carries the mark nearly as wide as the gap between the grab rails, and about a third of the wall high on the sides", () => {
    for (const [end] of ENDS) {
      const f = box(new RegExp(`^${end}-cab/emblem/`));
      expect(f.size[2]!).toBeGreaterThan(0.66);
      expect(f.size[2]! / f.size[1]!).toBeGreaterThan(2.7);
    }
    for (const s of ["left", "right"]) {
      const b = box(new RegExp(`^body/${s}-side/emblem/`));
      expect(b.size[1]! / (EAVE - SKIRT)).toBeGreaterThan(0.33);
      expect(b.size[0]!).toBeGreaterThan(1.95);
    }
    // toward the rear cab on the right, ahead of the middle on the left
    expect(box(/^body\/right-side\/emblem\//).max[0]!).toBeLessThan(-2.5);
    expect(box(/^body\/left-side\/emblem\//).min[0]!).toBeGreaterThan(0.5);
  });

  it("has two grilles on the right and four on the left", () => {
    const n = (s: string): number => new Set(nodes.map((l) => new RegExp(`^body/${s}-side/grilles/(grille-\\d)`).exec(l.id)?.[1]).filter(Boolean)).size;
    expect([n("left"), n("right")]).toEqual([4, 2]);
    expect(box(/^body\/right-side\/grilles\//).min[0]!).toBeGreaterThan(3.5);
  });

  it("slants the black field ahead of the cab side window along the screen", () => {
    for (const [end, e] of ENDS) {
      const pts = tris.filter((t) => t.material === "field").flatMap((t) => t.p).filter((p) => e * p[0]! > 0);
      const at = (y: number): number => Math.max(...pts.filter((p) => Math.abs(p[1]! - y) < 0.005).map((p) => e * p[0]!));
      expect(at(SCREEN[0]) - at(EAVE), end).toBeCloseTo(0.31, 2);
    }
  });

  it("hangs a full-width curved plough close under the buffers, its head up against the beam", () => {
    for (const [end] of ENDS) {
      const p = box(new RegExp(`^underframe/${end}-end/plough/`), "plough"), beam = box(new RegExp(`^underframe/${end}-end/beam/`));
      expect(p.size[2]!).toBeGreaterThan(2.4);
      expect(p.size[1]!).toBeGreaterThan(0.6);
      expect(p.min[1]!).toBeLessThan(0.2);
      expect(beam.min[1]!).toBeLessThan(p.max[1]!);
      // it runs back along the side past the corner
      expect(p.size[0]!).toBeGreaterThan(1);
    }
  });

  it("fills the space between the bogies and keeps the dampers in the bogies", () => {
    expect(box(/^underframe\/body-gear\/fuel-tank\//).size[0]!).toBeGreaterThan(5);
    for (const [end] of ENDS) expect(box(new RegExp(`^underframe/bogies/${end}-bogie/links-and-dampers/`), "damper").size[2]!).toBeGreaterThan(2.4);
  });

  it("is as long and as wide as the real one, with the photographed number and no faces on one another", () => {
    const all = box(/./);
    expect(all.max[0]!).toBeCloseTo(BUFFERS, 2);
    expect(all.min[0]!).toBeCloseTo(-BUFFERS, 2);
    expect(2 * W).toBeCloseTo(2.87, 3);
    expect(OBB2016_NUMBER).toBe("2016 038-8");
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("has a distant model within 100 triangles in the same colours", () => {
    const lod = obb2016Lod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(lod.sourceTree("x", "x").root).map((n) => n.material));
    for (const k of ["red", "grey", "roof", "lodGlass"]) expect(mats.has(k), k).toBe(true);
  });
});
