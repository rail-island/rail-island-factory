// What makes the OBB 1099 recognisable, measured on photographs (generator/atObb1099Body.ts,
// assets/obb-1099/SOURCES.md): headlamps in drum housings on a rounded face, a round lamp standing on the
// roof's edge, two round-cornered screens in light frames, the deep truss hanging from the body's frame with
// pipes along it, and rod bogies whose middles stand 5.5 m apart.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { OBB1099_LIVERIES, obb1099, obb1099Lod } from "../generator/atObb1099.ts";
import { HEAD, TOP, W } from "../generator/atObb1099Body.ts";
import { BOGIE_X, HALF, SOLE, TRUSS, trussY } from "../generator/atObb1099Under.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(OBB1099_LIVERIES))
  describe(`OBB 1099, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[];
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = obb1099({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      glb = m.toGlb("test");
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/obb-1099/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("carries its headlamps in housings standing out of both faces, the top one on the roof's edge", () => {
      for (const [end, e] of [["front-cab", 1], ["rear-cab", -1]] as const) {
        const out = (b: { min: number[]; max: number[] }): number => (e > 0 ? b.max[0]! : -b.min[0]!);
        const face = out(box(new RegExp(`^${end}/number/`)));
        for (const side of ["left", "right"]) {
          const lamp = box(new RegExp(`^${end}/lamps/${side}-headlight/`)), lens = box(new RegExp(`^${end}/lamps/${side}-headlight/`), "lampHead");
          expect(out(lens) - face).toBeGreaterThan(0.08);
          expect(Math.abs(lens.min[2]! + lens.max[2]!) / 2).toBeCloseTo(HEAD.z, 2);
          expect(lamp.max[0]! - lamp.min[0]!).toBeGreaterThan(0.2);
        }
        const top = box(new RegExp(`^${end}/lamps/top-headlight/`));
        expect(top.max[1]! - top.min[1]!).toBeGreaterThan(1.9 * TOP.r);
        expect(top.max[0]! - top.min[0]!).toBeGreaterThan(0.2);
      }
    });

    it("frames two screens a face in light lines", () => {
      for (const end of ["front-cab", "rear-cab"]) {
        const g = box(new RegExp(`^${end}/windscreen/`), "glass"), f = box(new RegExp(`^${end}/windscreen/`), "paneRim");
        expect(f.max[2]! - f.min[2]!).toBeGreaterThan(g.max[2]! - g.min[2]!);
        expect(g.max[2]!).toBeGreaterThan(0.75);
      }
    });

    it("hangs a deep truss from the body's frame, outside the wheels", () => {
      for (const side of ["left", "right"]) {
        const bar = box(new RegExp(`^underframe/frame/${side}-truss/bar/`)), posts = box(new RegExp(`^underframe/frame/${side}-truss/posts/`), "frame");
        expect(bar.min[1]!).toBeCloseTo(TRUSS.low[1], 3);
        expect(bar.max[0]!).toBeCloseTo(TRUSS.end[0], 3);
        expect(posts.max[1]!).toBeGreaterThan(SOLE);
        expect(Math.min(Math.abs(bar.min[2]!), Math.abs(bar.max[2]!))).toBeGreaterThan(box(/wheelset/, "tyre").max[2]!);
      }
      expect(trussY(0)).toBeLessThan(trussY(3));
      box(/^underframe\/frame\/pipes\//, "pipe");
    });

    it("stands on two bogies 5.5 m apart with their wheels on the rails", () => {
      for (const [end, e] of [["front", 1], ["rear", -1]] as const) {
        const t = box(new RegExp(`^underframe/bogies/${end}-bogie/wheelset`), "tyre");
        expect((t.min[0]! + t.max[0]!) / 2).toBeCloseTo(e * BOGIE_X, 3);
        expect(t.max[0]! - t.min[0]!).toBeCloseTo(3.2, 1);
        expect(t.min[1]!).toBeCloseTo(0, 5);
      }
    });

    it("is as long as the real one and centred across", () => {
      const all = box(/./);
      expect(all.max[0]!).toBeCloseTo(HALF, 3);
      expect(all.min[0]!).toBeCloseTo(-HALF, 3);
      expect(all.max[2]!).toBeCloseTo(-all.min[2]!, 5);
      expect(all.max[2]! - W).toBeLessThan(0.065);
    });
    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });
    it("has a distant model within 100 triangles with the truss under it", () => {
      const lod = obb1099Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(leaves(lod.sourceTree("x", "x").root).some((n) => /truss/.test(n.id))).toBe(true);
    });
  });

describe("OBB 1099 numbers", () => {
  it("are those of the photographs the paint is read from", () => {
    expect(Object.values(OBB1099_LIVERIES).map((l) => l.number)).toEqual(["1099.011-7", "E 10"]);
  });
});
