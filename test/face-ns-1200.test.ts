// What makes the NS 1200 recognisable (docs/models/netherlands-trains.md): the
// vee of the nose either side of its door, the one wide cab window with the slanted
// front edge, the skirt between the bogies, the cast bogies with their coils.
import { beforeAll, describe, expect, it } from "vitest";
import { ns1200, ns1200Lod } from "../generator/nl1200.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of ["blue", "yellowGrey"])
  describe(`NS 1200, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    let points: number[][];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    const box = (re: RegExp) => {
      const g = of(re);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = ns1200({ livery });
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      const { json, bin } = parseGlb(glb);
      points = collectTriangles(json, bin).flatMap((t) => t.p);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("is centred across, 18.086 m over the buffers", () => {
      const z = points.map((p) => p[2]!), x = points.map((p) => p[0]!);
      const top = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity), low = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
      expect(Math.abs(top(z) + low(z))).toBeLessThan(1e-5);
      expect(top(x) - low(x)).toBeCloseTo(18.086, 3);
    });

    it("sweeps the nose back either side of the door panel, large headlights on it", () => {
      const face = points.filter((p) => p[0]! > 8.2 && p[1]! > 2.9 && p[1]! < 2.96);
      const at = (z0: number, z1: number) => Math.max(...face.filter((p) => Math.abs(p[2]!) >= z0 && Math.abs(p[2]!) <= z1).map((p) => p[0]!));
      expect(at(0, 0.4) - at(1.1, 1.15)).toBeGreaterThan(0.1);
      const lamp = box(/^front-end\/nose-fittings\/right\/headlight\//);
      expect(lamp.max[1]! - lamp.min[1]!).toBeGreaterThan(0.22);
      expect(of(/^front-end\/nose-fittings\/door\//).length).toBeGreaterThan(0);
    });

    it("has one wide cab window whose front edge slants, behind raked windscreens", () => {
      const w = box(/^side-fittings\/right\/front\/cab-window\/glass/);
      expect(w.max[0]! - w.min[0]!).toBeGreaterThan(1);
      expect(of(/^side-fittings\/right\/front\/cab-window\/glass/).length).toBeGreaterThan(0);
      const screen = box(/^front-end\/right-windscreen\/glass/);
      expect(screen.max[2]! - screen.min[2]!).toBeGreaterThan(0.95);
      expect(screen.min[1]).toBeGreaterThan(3.4);
    });

    it("hangs a skirt between the bogies, coils and cylinders on the cast frames", () => {
      const skirt = box(/^body[^/]*\/skirts/);
      expect(skirt.min[1]).toBeLessThan(0.7);
      expect(skirt.max[0]).toBeLessThan(1.3);
      const coils = box(/^bogies\/front-bogie\/right-side\/springs/);
      expect(coils.max[1]! - coils.min[1]!).toBeGreaterThan(0.5);
      expect(of(/^bogies\/front-bogie\/right-side\/(brake-gear|equalisers)/).length).toBeGreaterThan(8);
    });

    it("has no flicker and no hole in the body, and a distant model with the nose", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.3), dir.join()).toEqual([]);
      const far = ns1200Lod({ livery });
      expect(far.triangleCount()).toBeLessThanOrEqual(100);
      const low = parseGlb(far.toGlb("low"));
      expect(findCoplanarOverlaps(far.toGlb("low"))).toEqual([]);
      const nose = collectTriangles(low.json, low.bin).flatMap((t) => t.p).filter((p) => p[1]! > 2 && p[1]! < 3.3).map((p) => p[0]!);
      expect(Math.max(...nose)).toBeGreaterThan(8.3);
    });
  });
