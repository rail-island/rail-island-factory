// What makes the SNCF CC 6500 recognisable, measured on photographs (generator/frCc6500Nose.ts,
// assets/sncf-cc6500/SOURCES.md): the faceted broken nose leaning out to its brow, the flat bonnet, big panes
// reaching the bevelled corners under a leaning cab front, close lamp pairs, the rail under the panes.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { CC6500_LIVERIES, sncfCc6500, sncfCc6500Lod } from "../generator/frCc6500.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(CC6500_LIVERIES))
  describe(`SNCF CC 6500, ${livery}`, () => {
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
      const m = sncfCc6500({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      const { json, bin } = parseGlb(glb);
      points = collectTriangles(json, bin).flatMap((t) => t.p as unknown as number[][]);
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/sncf-cc6500/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("is centred across to 0.01 mm and 20.19 m over the buffers", () => {
      const low = (i: number) => points.reduce((a, p) => Math.min(a, p[i]!), Infinity), top = (i: number) => points.reduce((a, p) => Math.max(a, p[i]!), -Infinity);
      expect(Math.abs(low(2) + top(2))).toBeLessThan(1e-5);
      expect(top(0) - low(0)).toBeCloseTo(20.19, 3);
      expect(top(2)).toBeLessThanOrEqual(1.55);
    });

    it("leans the face out to its brow between bevelled corners, the bonnet running back to the panes", () => {
      const face = box(/^body\/nose-face\/front\//), bonnet = box(/^body\/bonnet\/front\//);
      expect(face.max[0]! - face.min[0]!).toBeGreaterThan(0.25);
      expect(face.max[2]!).toBeCloseTo(1.29, 2);
      expect(bonnet.max[0]! - bonnet.min[0]!).toBeGreaterThan(0.5);
      expect(bonnet.max[1]! - bonnet.min[1]!).toBeLessThan(0.25);
      // the bevel: from the face's edge out to the full width, falling back
      const bevel = box(/^body\/nose-corner\/front\//);
      expect(bevel.max[2]!).toBeCloseTo(1.5, 3);
      // the brow stands ahead of the ledge and well ahead of the panes' foot
      expect(face.max[0]! - box(/^ends\/windscreens\/front-right\/glass\//).min[0]!).toBeGreaterThan(0.75);
    });

    it("fills the cab front with two panes reaching the corners, a narrow pillar between them", () => {
      for (const [side, s] of [["right", 1], ["left", -1]] as const) {
        const p = box(new RegExp(`^ends/windscreens/front-${side}/frame/`));
        const z = [p.min[2]! * s, p.max[2]! * s].sort((a, b) => a - b);
        expect(z[0]).toBeLessThan(0.16);
        expect(z[1]).toBeGreaterThan(1.2);
        expect(p.max[1]! - p.min[1]!).toBeGreaterThan(0.58);
        expect(p.max[0]! - p.min[0]!).toBeGreaterThan(0.2);
      }
    });

    it("pairs the lamps closely in one housing, no lamp outside them, and has the rail under the panes", () => {
      for (const end of ["front", "rear"]) {
        const head = box(new RegExp(`^ends/lamps/${end}-right/headlight/`)), red = box(new RegExp(`^ends/lamps/${end}-right/red-lamp/`)), pod = box(new RegExp(`^ends/lamps/${end}-right/housing/`));
        expect(Math.abs(head.min[2]! - red.max[2]!)).toBeLessThan(0.05);
        expect(pod.max[2]!).toBeGreaterThan(head.max[2]!);
        expect(pod.min[2]!).toBeLessThan(red.min[2]!);
        const rail = box(new RegExp(`^${"ends"}/${end}-rail/`));
        expect(rail.max[2]!).toBeGreaterThan(1.15);
        expect(rail.max[1]!).toBeLessThan(box(new RegExp(`^ends/windscreens/${end}-right/glass/`)).min[1]! + 0.05);
      }
      const lens = nodes.filter((n) => n.material === "lampRed" || n.material === "lampHead");
      expect(Math.max(...lens.map((n) => n.max![2]!))).toBeLessThan(1);
    });

    it("has no flicker and no hole in the body, and a distant model with the broken nose", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1 && p[1]! < 3.9), dir.join()).toEqual([]);
      const far = sncfCc6500Lod({ livery });
      expect(far.triangleCount()).toBeLessThanOrEqual(100);
      const low = far.toGlb("low");
      expect(findCoplanarOverlaps(low)).toEqual([]);
      const g = parseGlb(low);
      const at = (y0: number, y1: number) => Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p as unknown as number[][]).filter((p) => p[1]! > y0 && p[1]! < y1).map((p) => p[0]!));
      expect(at(2.2, 2.35) - at(2.75, 2.85)).toBeGreaterThan(0.5);
    });
  });
