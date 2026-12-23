// What makes the CD 704 / T 238.0 recognisable (assets/cd-704/PHOTOS.md): the radiator
// grille and the lamp boxes on its square hoods, the big lamps on their edges, tall
// horizontal louvres, the overhanging cab roof, and the open running gear between deep end plates.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { CD704_LIVERIES, cd704, cd704Lod } from "../generator/cd704.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of Object.keys(CD704_LIVERIES))
  describe(`CD 704, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const box = (re: RegExp) => {
      const g = nodes.filter((n) => re.test(n.id));
      expect(g.length, String(re)).toBeGreaterThan(0);
      const min = [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max = [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!)));
      return { min, max, size: max.map((v, i) => v - min[i]!) };
    };
    beforeAll(() => {
      const m = cd704({ livery });
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has one large grille off the middle of the long end and two louvred doors in the short one", () => {
      const long = box(/^body\/rear-end\/grille\//), short = box(/^body\/front-end\/grille\//);
      expect(long.size[1]).toBeGreaterThan(0.75);
      expect(long.size[2]).toBeGreaterThan(0.7);
      expect((long.min[2]! + long.max[2]!) / 2).toBeGreaterThan(0.1);
      expect(short.size[1]).toBeLessThan(0.5);
      expect(short.min[2]! + short.max[2]!).toBeCloseTo(0, 3);
    });

    it("carries white over red in a box standing off each corner, and the big lamp over the hood's edge", () => {
      const hood = box(/^body\/hood\//);
      for (const end of ["front-end", "rear-end"]) {
        for (const s of ["right", "left"]) {
          const lamps = `^body/${end}/lamps/${s}/`;
          const lampBox = box(new RegExp(`${lamps}box/`));
          expect(lampBox.size[1]! / lampBox.size[2]!).toBeGreaterThan(1.4);
          expect(end === "front-end" ? lampBox.max[0]! - hood.max[0]! : hood.min[0]! - lampBox.min[0]!).toBeGreaterThan(0.1);
          expect(box(new RegExp(`${lamps}white/`)).min[1]).toBeGreaterThan(box(new RegExp(`${lamps}red/`)).max[1]!);
        }
        const top = box(new RegExp(`^body/${end}/top-lamp/`));
        expect(top.max[1]).toBeGreaterThan(hood.max[1]! + 0.2);
        expect(top.min[1]).toBeLessThan(2.6);
      }
    });

    it("has hoods three quarters of the cab's width, tall louvres on the long one", () => {
      const hood = box(/^body\/hood\//), cab = box(/^body\/cab\/shell\//), roof = box(/^body\/cab\/roof\//);
      expect(hood.size[2]! / cab.size[2]!).toBeCloseTo(0.75, 2);
      for (let i = 1; i <= 4; i++) {
        const l = box(new RegExp(`^body/right-hood-side/louvres/tall-${i}/`));
        expect(l.size[1]! / l.size[0]!).toBeGreaterThan(2.5);
      }
      expect(cab.min[0]! - roof.min[0]!).toBeGreaterThan(0.35);
      expect(roof.max[0]! - cab.max[0]!).toBeGreaterThan(0.35);
    });

    it("shows arms, springs, tanks and cut-out steps between the end plates", () => {
      for (const end of ["front", "rear"])
        for (const s of ["right", "left"]) {
          const arm = `^underframe/running-gear/${end}-${s}-axle-arm/`, corner = `^underframe/${end}-end/${s}-corner/`;
          expect(box(new RegExp(arm)).size[0]).toBeGreaterThan(1.2);
          expect(box(new RegExp(`${arm}spring/`)).size[1]).toBeGreaterThan(0.7);
          const steps = nodes.filter((n) => new RegExp(`${corner}steps/`).test(n.id));
          expect(steps.some((n) => n.material === "yellowEdge")).toBe(true);
          expect(box(new RegExp(`${corner}air-tank/`)).size[1]).toBeGreaterThan(0.45);
        }
      for (const s of ["right", "left"]) expect(box(new RegExp(`^underframe/${s}-middle/equipment-box/`)).size[0]).toBeGreaterThan(1);
      const plate = box(/^underframe\/front-end\/buffer-beam\/plate\//);
      expect(plate.min[1]).toBeLessThan(0.4);
      expect(plate.size[2]).toBeGreaterThan(2.9);
    });

    it("has no flicker, no hole, and a distant model with a deep frame", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        expect(insideSeen(tris as never, dir as never, 0.06), dir.join()).toEqual([]);
      const low = cd704Lod({ livery });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low.toGlb("low"))).toEqual([]);
    });
  });
