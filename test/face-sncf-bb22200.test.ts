// What makes the SNCF BB 22200 recognisable, measured on photographs (generator/frBb22200Front.ts,
// assets/sncf-bb22200/SOURCES.md): the broken nose leaning out to a sharp crease and back under it, the big
// panes over its shelf, one pair of round lamps a side in a bulging housing and no other, the crowded roof.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { BB22200_LIVERIES, sncfBb22200, sncfBb22200Lod } from "../generator/frBb22200.ts";
import { CREASE, FOOT, HEAD, SHELF, TAIL } from "../generator/frBb22200Front.ts";
import { BEAM_Y, CROWN, SILL } from "../generator/frBb22200Body.ts";
import { BUFFERS, POSTS } from "../generator/frBb22200Under.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front", 1], ["rear", -1]] as const;

for (const [livery, l] of Object.entries(BB22200_LIVERIES))
  describe(`SNCF BB 22200, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], skin: LeafNode[], tris: Tri[];
    const of = (re: RegExp, mat?: string): LeafNode[] => nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
    const box = (re: RegExp, mat?: string) => {
      const g = of(re, mat);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    /** How far the body's paint reaches ahead at height y on the middle line of end e. */
    const reach = (e: number, y: number): number => {
      const paints = new Set(skin.map((n) => n.material));
      let out = 0;
      for (const t of tris) {
        if (!paints.has(t.material!)) continue;
        for (let i = 0; i < 3; i++) {
          const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
          if (Math.abs(a[2]!) > 1e-6 || Math.abs(b[2]!) > 1e-6 || a[1] === b[1] || (a[1]! - y) * (b[1]! - y) > 0) continue;
          out = Math.max(out, e * (a[0]! + ((b[0]! - a[0]!) * (y - a[1]!)) / (b[1]! - a[1]!)));
        }
      }
      return out;
    };
    beforeAll(() => {
      const m = sncfBb22200({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      skin = of(/^body\/shell\/(front|rear)-end\//);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/sncf-bb22200/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("breaks its nose at a crease ahead of its foot, its top and the cab", () => {
      for (const [, e] of ENDS) {
        const crease = reach(e, CREASE);
        expect(crease - reach(e, FOOT + 0.01)).toBeGreaterThan(0.1);
        expect(crease - reach(e, 2.4)).toBeGreaterThan(0.05);
        // the shelf: the cab front stands well behind the crease, and leans out over it
        expect(crease - reach(e, SHELF + 0.03)).toBeGreaterThan(0.6);
        expect(reach(e, 3.2) - reach(e, SHELF + 0.03)).toBeGreaterThan(0.1);
      }
    });

    it("fills the cab front with two big dark panes beside a narrow pillar", () => {
      for (const [end] of ENDS) {
        const [a, b] = ["left", "right"].map((s) => box(new RegExp(`^${end}-cab/windscreen/${s}-pane/frame/`)));
        expect(b!.min[2]! - a!.max[2]!).toBeLessThan(0.33);
        expect(b!.max[2]! - b!.min[2]!).toBeGreaterThan(1.05);
        expect(b!.max[1]! - b!.min[1]!).toBeGreaterThan(0.58);
      }
    });

    it("has one pair of round lamps a side, rimmed, in a housing standing out, and no other lamp", () => {
      for (const [end, e] of ENDS) {
        const lamps = of(new RegExp(`^${end}-cab/`)).filter((n) => n.material === "lampHead" || n.material === "lampRed");
        expect(lamps.every((n) => /lamps\/(left|right)-pair\/(headlight|tail-lamp)\//.test(n.id))).toBe(true);
        for (const s of ["left", "right"]) {
          const at = `^${end}-cab/lamps/${s}-pair/`, head = box(new RegExp(`${at}headlight/`), "lampHead"), tail = box(new RegExp(`${at}tail-lamp/`), "lampRed");
          expect(Math.abs(head.min[2]! + head.max[2]!) / 2).toBeCloseTo(HEAD.z, 2);
          expect(Math.abs(tail.min[2]! + tail.max[2]!) / 2).toBeCloseTo(TAIL.z, 2);
          expect(box(new RegExp(`${at}headlight/rim/`), "chrome").max[1]! - box(new RegExp(`${at}headlight/rim/`), "chrome").min[1]!).toBeGreaterThan(0.29);
          const x = e > 0 ? head.max[0]! : -head.min[0]!;
          expect(x - reach(e, HEAD.y)).toBeGreaterThan(0.02);
        }
      }
    });

    it("crowds its roof with insulators, breakers and the line between the pantographs", () => {
      expect(of(/^roof-equipment\/roof-line\//, "insulator").length).toBeGreaterThan(0);
      const line = box(/^roof-equipment\/roof-line\//, "bar");
      expect(line.max[0]! - line.min[0]!).toBeGreaterThan(11);
      expect(POSTS.length).toBeGreaterThanOrEqual(9);
      for (const [end] of ENDS) box(new RegExp(`^roof-equipment/breakers/${end}-breaker/`), "insulator");
      // the hood's published height
      expect(box(/^roof-equipment\/resistor-hood\//, "hood").max[1]!).toBeCloseTo(4.31, 2);
      expect(box(/^body\/shell\/roof\//).max[1]!).toBeCloseTo(CROWN, 3);
    });

    it("drops the wall's foot from the cab doors to the headstocks", () => {
      const foot = box(/^body\/shell\/wall-foot\//, l.foot);
      expect(foot.min[1]!).toBeCloseTo(BEAM_Y, 3);
      expect(SILL - BEAM_Y).toBeGreaterThan(0.25);
    });

    it("is as long as the real one and centred across", () => {
      const z = tris.flatMap((t) => t.p.map((v) => v![2]!)), hi = z.reduce((m, v) => Math.max(m, v), -9), lo = z.reduce((m, v) => Math.min(m, v), 9);
      expect(hi).toBeCloseTo(-lo, 5);
      const all = box(/./);
      expect(all.max[0]!).toBeCloseTo(BUFFERS, 3);
      expect(all.min[0]!).toBeCloseTo(-BUFFERS, 3);
    });
    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });
    it("has a distant model within 100 triangles", () => {
      expect(sncfBb22200Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    });
  });

describe("SNCF BB 22200 numbers", () => {
  it("are those of the photographs the paint is read from", () => {
    expect(Object.values(BB22200_LIVERIES).map((l) => l.number)).toEqual(["122342", "522266", "422369"]);
  });
});
