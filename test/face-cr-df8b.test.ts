// What makes the China Railways DF8B recognisable (docs/models/china-locos.md, "The CR DF8B"):
// tall louvres through the cream band, the roof louvre wrapped over the shoulder under the arched
// hood, the square box behind the headlight, the lower face leaning in over an upright apron.
import { beforeAll, describe, expect, it } from "vitest";
import { buildDf8b, buildDf8bLod, DF8B_LENGTH, DF8B_SLOTS } from "../generator/cnDf8b.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CR DF8B", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = buildDf8b();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("is 22.0 m over the couplers and within the US gauge's width", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(DF8B_LENGTH, 2);
    expect(all.max[2]! - all.min[2]!).toBeLessThanOrEqual(3.3);
  });

  it("runs its side louvres from the blue panel's top through the cream band almost to the sill", () => {
    for (const s of ["left", "right"]) {
      const l = box(new RegExp(`^${s}-side/louvres/`));
      expect(l.min[1]!).toBeLessThan(1.8);
      expect(l.max[1]!).toBeGreaterThan(3.38);
      const mats = new Set(of(new RegExp(`^${s}-side/louvres/`)).map((n) => n.material));
      for (const mat of ["slatBlue", "slatRed", "slatCream"]) expect(mats).toContain(mat);
    }
    expect(DF8B_SLOTS).toHaveLength(6);
  });

  it("wraps the electrical room's roof louvre over the shoulder, the arched hood above it", () => {
    const l = box(/^roof-equipment\/wrap-over-louvres\/right\//), hood = box(/^roof-equipment\/arched-hood\//);
    expect(l.max[1]! - l.min[1]!).toBeGreaterThan(0.6);
    expect(l.max[2]! - l.min[2]!).toBeGreaterThan(0.4);
    expect(hood.max[1]!).toBeGreaterThan(l.max[1]! + 0.25);
    expect(hood.min[0]!).toBeLessThan(l.min[0]!);
  });

  it("has a square box on the roof behind each headlight, itself set into the dome", () => {
    for (const cab of ["front", "rear"]) {
      const ac = box(new RegExp(`^${cab}-cab/air-conditioner/`)), lamp = box(new RegExp(`^${cab}-cab/headlight/`)), shell = box(new RegExp(`^${cab}-cab/shell/`));
      expect(ac.max[1]! - shell.max[1]!).toBeGreaterThan(0.25);
      expect(lamp.max[1]!).toBeLessThan(ac.max[1]!);
      const [l, a] = [lamp, ac].map((b) => Math.max(Math.abs(b.min[0]!), Math.abs(b.max[0]!)));
      expect(l!).toBeGreaterThan(a!);
    }
  });

  it("has no overlapping faces, near or far", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const lod = buildDf8bLod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
  });
});
