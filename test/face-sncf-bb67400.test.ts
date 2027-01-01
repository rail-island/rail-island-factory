// What makes the SNCF BB 67400 recognisable, measured on photographs (generator/frBb67400.ts, frBb67400Body.ts,
// frBb67400Gear.ts, assets/sncf-bb67400/SOURCES.md): the lamp box let into the domed cab roof, big panes under its
// overhanging edge, the skirt cut up over the bogies, the grille with its front upper corner cut off.
import { beforeAll, describe, expect, it } from "vitest";
import { sncfBb67400, sncfBb67400Lod } from "../generator/frBb67400.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of ["blueWhite", "fret"])
  describe(`SNCF BB 67400, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    let points: number[][];
    let slats: number[][];
    const box = (re: RegExp) => {
      const g = nodes.filter((n) => re.test(n.id));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = sncfBb67400({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin);
      points = tris.flatMap((t) => t.p as unknown as number[][]);
      slats = tris.filter((t) => t.material === "grilleSlat").flatMap((t) => t.p as unknown as number[][]);
    });

    it("is 17.09 m over the buffers and centred", () => {
      const all = box(/./);
      expect(all.max[0]! - all.min[0]!).toBeCloseTo(17.09, 2);
      expect(Math.abs(all.max[2]! + all.min[2]!)).toBeLessThan(1e-5);
    });

    it("lets the roof headlight's box into the dome at both ends, below the crown", () => {
      for (const [end, e] of [["front", 1], ["rear", -1]] as const) {
        const b = box(new RegExp(`^roof/${end}-cab-roof/roof-headlight/`)), skin = box(new RegExp(`^body/${end}-cab/skin/`));
        // its back is buried in the cab's skin, its top is under the roof's
        expect(Math.min(b.min[0]! * e, b.max[0]! * e)).toBeLessThan(Math.max(skin.min[0]! * e, skin.max[0]! * e) - 0.5);
        expect(b.max[1]!).toBeLessThan(4.0);
        expect(b.min[1]!).toBeLessThan(3.42);
      }
    });

    it("has big panes reaching round to a metre out, under the roof's overhanging edge", () => {
      const w = box(/^body\/front-cab\/windscreens\//);
      expect(w.max[2]!).toBeGreaterThan(1.0);
      expect(w.max[1]! - w.min[1]!).toBeGreaterThan(0.58);
      const reach = (y0: number, y1: number) => Math.max(...points.filter((p) => p[1]! > y0 && p[1]! < y1 && Math.abs(Math.abs(p[2]!) - 1.0) < 0.35).map((p) => p[0]!));
      expect(reach(3.17, 3.3)).toBeGreaterThan(reach(3.08, 3.16));
    });

    it("cuts the skirt up over the bogies and brings it down between them", () => {
      const side = /^body\/right-side\/skirt\//;
      expect(box(side).min[1]!).toBeCloseTo(0.5, 2);
      const low = points.filter((p) => p[1]! < 0.84 && p[2]! > 1.37 && p[2]! < 1.475 && Math.abs(p[0]!) < 3.2);
      expect(low.length).toBeGreaterThan(0);
      // the axle boxes show under the cutout's head
      const axle = box(/^bogies\/front-bogie\/right\/outer-axle\/axle-box\//);
      expect(axle.max[1]!).toBeLessThan(0.92);
      expect(axle.max[2]!).toBeGreaterThan(1.2);
    });

    it("cuts the front upper corner off the radiator grille on both sides", () => {
      for (const side of ["right", "left"]) {
        const g = box(new RegExp(`^body/${side}-side/grilles/radiator-grille/`));
        expect(g.min[0]!).toBeGreaterThan(3.4);
        expect(g.max[0]!).toBeLessThan(5.9);
        const s = side === "right" ? 1 : -1;
        const at = slats.filter((p) => p[2]! * s > 0);
        const top = Math.max(...at.filter((p) => p[1]! > 3.0).map((p) => p[0]!));
        const front = Math.max(...at.map((p) => p[0]!));
        expect(front - top).toBeGreaterThan(0.3);
      }
    });

    it(livery === "fret" ? "carries 467579's snow plough and no white bands" : "wears two white bands at cab 1 and one at cab 2", () => {
      if (livery === "fret") {
        expect(nodes.some((n) => /^front-headstock\/(.*\/)?snow-plough/.test(n.id))).toBe(true);
        expect(nodes.some((n) => /-cab\/bands\//.test(n.id))).toBe(false);
        return;
      }
      const height = (end: string) => { const b = box(new RegExp(`^body/${end}-cab/bands/`)); return b.max[1]! - b.min[1]!; };
      expect(height("rear")).toBeGreaterThan(height("front") + 0.2);
    });

    it("has no flicker, no hole in the body and a distant model with the deep skirt", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.4 && p[1]! < 3.4 && Math.abs(p[0]!) < 8 && Math.abs(p[2]!) < 1.4), dir.join()).toEqual([]);
      const far = sncfBb67400Lod({ livery });
      expect(far.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(far.toGlb("low"))).toEqual([]);
    });
  });
