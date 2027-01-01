// What makes the China Railways HXN5 recognisable (docs/models/china-locos.md, "The CR HXN5's body"):
// the wide gabled radiator roof over the rear platform, the lamps set into the raked cab's brow, the
// cab's rear edge leaning back over the steps, sprung bogies under a deep frame.
import { beforeAll, describe, expect, it } from "vitest";
import { buildHxn5, buildHxn5Lod, HXN5_LENGTH, HXN5_LIVERIES } from "../generator/cnHxn5.ts";
import { HXN5_PIVOT } from "../generator/cnHxn5Gear.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("CR HXN5", () => {
  const livery = HXN5_LIVERIES.orange!;
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = buildHxn5(livery);
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("is 22.295 m over the couplers and 4.775 m high", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(HXN5_LENGTH, 2);
    expect(all.max[1]!).toBeLessThan(4.85);
  });

  it("carries the radiator under a gable that stands out over the walkways and the rear platform", () => {
    const gable = box(/^radiator\/gable\//), room = box(/^radiator\/room\//), hood = box(/^hood\/shell\//);
    expect(gable.max[2]! - hood.max[2]!).toBeGreaterThan(0.35);
    expect(room.min[0]! - gable.min[0]!).toBeGreaterThan(0.45);
    // at the gable's height the ridge is narrow: the slopes take up most of the width
    const ridge = nodes.filter((n) => /^radiator\/roof-mesh\//.test(n.id));
    expect(ridge.length).toBeGreaterThan(0);
    const end = buildHxn5(livery).positions();
    let top = 0;
    for (let i = 0; i < end.length; i += 3) if (end[i]! < -10.4 && end[i + 1]! > 4.65) top = Math.max(top, Math.abs(end[i + 2]!));
    expect(top).toBeGreaterThan(0.15);
    expect(top).toBeLessThan(0.45);
  });

  it("sets the roof lamps into the brow, not above the cab", () => {
    const lamps = box(/^cab\/roof-lamps\//), shell = box(/^cab\/shell\//);
    expect(lamps.max[1]!).toBeLessThanOrEqual(shell.max[1]!);
    expect(lamps.max[0]!).toBeLessThan(shell.max[0]! - 0.25);
  });

  it("runs the cab's roof and side edges back over the steps", () => {
    expect(box(/^cab\/canopy\//).min[0]!).toBeLessThan(box(/^cab\/shell\//).min[0]! - 1);
  });

  it("has a deep frame and springs on each bogie, 13.1 m apart, air tanks on the right only", () => {
    for (const b of ["front", "rear"]) {
      const f = box(new RegExp(`^trucks/${b}-bogie/frame/`)), s = box(new RegExp(`^trucks/${b}-bogie/springs/`));
      expect(Math.abs((f.min[0]! + f.max[0]!) / 2)).toBeCloseTo(HXN5_PIVOT, 1);
      expect(s.min[1]!).toBeLessThan(0.35);
      expect(s.max[1]!).toBeGreaterThan(f.min[1]! + 0.3);
    }
    expect(box(/^underframe\/air-tanks\//).min[2]!).toBeGreaterThan(1);
    expect(box(/^underframe\/equipment-cabinet\//).max[2]!).toBeLessThan(-1);
  });

  it("has no overlapping faces, near or far", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const lod = buildHxn5Lod(livery);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
  });
});
