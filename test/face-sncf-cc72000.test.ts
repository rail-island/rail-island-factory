// What makes the SNCF CC 72000 recognisable, measured on photographs (generator/frCc72000Nose.ts,
// frCc72000Car.ts, assets/sncf-cc72000/SOURCES.md): the faceted broken nose with the flat bonnet, big panes
// under a deep visor, the domed cab roof, deep bogies close under the body, the full-width tank.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { CC72000_LIVERIES, sncfCc72000, sncfCc72000Lod } from "../generator/frCc72000.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(CC72000_LIVERIES))
  describe(`SNCF CC 72000, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const box = (re: RegExp) => {
      const g = nodes.filter((n) => re.test(n.id));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = sncfCc72000({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      // the engine's two outlets, on the roof's middle
      expect(m.emitters().length).toBe(2);
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/sncf-cc72000/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("is 20.19 m over the buffers, centred", () => {
      const all = box(/./);
      expect(all.max[0]! - all.min[0]!).toBeCloseTo(20.19, 3);
      expect(Math.abs(all.max[2]! + all.min[2]!)).toBeLessThan(1e-5);
    });

    it("leans the face out to a sharp brow and runs a flat bonnet back to the panes", () => {
      const face = box(/^body\/nose-face\/front\//), bonnet = box(/^body\/bonnet\/front\//), bevel = box(/^body\/nose-corner\/front\//);
      expect(face.max[0]! - box(/^body\/lower-front\/front\//).max[0]!).toBeGreaterThan(0.1);
      expect(face.max[2]!).toBeLessThan(1.3);
      expect(bevel.max[2]!).toBeCloseTo(1.476, 3);
      expect(bonnet.max[0]! - bonnet.min[0]!).toBeGreaterThan(0.45);
      expect(bonnet.max[1]! - bonnet.min[1]!).toBeLessThan(0.25);
      expect(face.max[0]! - box(/^ends\/windscreens\/front-right\/glass\//).min[0]!).toBeGreaterThan(0.65);
    });

    it("has big panes with a narrow pillar under a visor standing out over them", () => {
      const visor = box(/^body\/visor\/front\//);
      for (const [side, s] of [["right", 1], ["left", -1]] as const) {
        const p = box(new RegExp(`^ends/windscreens/front-${side}/frame/`));
        const z = [p.min[2]! * s, p.max[2]! * s].sort((a, b) => a - b);
        expect(z[0]).toBeLessThan(0.16);
        expect(z[1]).toBeGreaterThan(1.2);
        expect(p.max[1]! - p.min[1]!).toBeGreaterThan(0.58);
        expect(visor.max[0]!).toBeGreaterThan(p.max[0]!);
      }
    });

    it("curves the cab roof back 1.3 m and more from its sloping front to the shoulder", () => {
      const front = box(/^body\/roof-front\/front\//), slope = box(/^body\/roof-slope\/front\//);
      expect(front.max[1]!).toBeLessThan(3.8);
      expect(box(/^body\/cab-roof-3\/front\//).max[1]!).toBeLessThan(4.1);
      expect(front.max[0]! - slope.max[0]!).toBeGreaterThan(1.7);
      expect(slope.max[1]! - slope.min[1]!).toBeCloseTo(0.65, 2);
      expect(slope.max[2]!).toBeCloseTo(1.44, 2);
    });

    it("fills the space under the body: frames up to the sill, coils at every axle, the full-width tank", () => {
      const frame = box(/^running-gear\/bogies\/front-bogie\/right\/frame\//), tank = box(/^running-gear\/underframe\/fuel-tank\//);
      expect(frame.max[1]!).toBeGreaterThan(1.0);
      expect(frame.min[1]!).toBeLessThan(0.35);
      expect(tank.max[2]! - tank.min[2]!).toBeGreaterThan(2.5);
      expect(tank.min[1]!).toBeLessThan(0.3);
      for (const a of [1, 2, 3]) box(new RegExp(`^running-gear/bogies/rear-bogie/left/axle-${a}/springs/`));
    });

    it("has no flicker and no hole in the body, and a distant model with the broken nose", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        // the paint stands 4 mm off the walls: its edge at a corner is no hole
        expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1 && p[1]! < 3.9 && Math.abs(p[2]!) < 1.478), dir.join()).toEqual([]);
      const far = sncfCc72000Lod({ livery });
      expect(far.triangleCount()).toBeLessThanOrEqual(100);
      const low = far.toGlb("low");
      expect(findCoplanarOverlaps(low)).toEqual([]);
      const g = parseGlb(low);
      const at = (y0: number, y1: number) => Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p as unknown as number[][]).filter((p) => p[1]! > y0 && p[1]! < y1).map((p) => p[0]!));
      expect(at(2.15, 2.3) - at(2.65, 2.78)).toBeGreaterThan(0.5);
    });
  });
