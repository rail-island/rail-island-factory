// What makes the NS 1600 / 1700 recognisable, measured on photographs (generator/ns1700Front.ts,
// assets/ns-1700/SOURCES.md): the broken nose with one round lamp facing ahead over its crease and two paired
// ones in long housings, the lip over forward-leaning panes, the footplate, the tall louvred boxes on the cabs'
// roofs, a resistor hood with two different flanks, and bogies full of springs, stacks and boxes.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { NS1700_LIVERIES, ns1700, ns1700Lod } from "../generator/nl1700.ts";
import { BEAM, CREASE, EAVE, FOOT, FOOTPLATE, HEAD_Y, PAIR, SHELF, TOP_LAMP } from "../generator/ns1700Front.ts";
import { BEAM_Y, GRILLE, SILL } from "../generator/ns1700Body.ts";
import { BUFFERS } from "../generator/ns1700Under.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front", 1], ["rear", -1]] as const;

for (const [livery, l] of Object.entries(NS1700_LIVERIES))
  describe(`NS 1600 / 1700, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], skin: LeafNode[], tris: Tri[];
    const of = (re: RegExp, mat?: string): LeafNode[] => nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
    const box = (re: RegExp, mat?: string) => {
      const g = of(re, mat);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    /** How far a box reaches ahead at end e. */
    const ahead = (e: number, b: { min: number[]; max: number[] }): number => (e > 0 ? b.max[0]! : -b.min[0]!);
    /** How far the nose's and the cab's paint reaches ahead at height y on the middle line of end e. */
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
      const m = ns1700({ livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      skin = of(/^body\/shell\/(front|rear)-end\//);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/ns-1700/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("breaks its nose at a crease ahead of its foot, its top and the cab", () => {
      for (const [, e] of ENDS) {
        const crease = reach(e, CREASE);
        expect(crease - reach(e, FOOT + 0.01)).toBeGreaterThan(0.12);
        expect(crease - reach(e, 2.38)).toBeGreaterThan(0.06);
        expect(crease - reach(e, SHELF + 0.03)).toBeGreaterThan(0.55);
        // the cab front leans out over the shelf
        expect(reach(e, 3.2) - reach(e, SHELF + 0.03)).toBeGreaterThan(0.1);
      }
    });

    it("carries the roof's lip out over the windscreens and along the cab, with a dark underside", () => {
      const shade = box(/^body\/shell\/lip\//, "lipShade"), lip = box(/^body\/shell\/lip\//);
      for (const [, e] of ENDS) expect(ahead(e, shade) - reach(e, HEAD_Y - 0.01)).toBeGreaterThan(0.035);
      expect(shade.max[1]!).toBeCloseTo(HEAD_Y, 3);
      expect(lip.max[1]!).toBeCloseTo(EAVE, 3);
      expect(shade.max[2]!).toBeGreaterThan(box(/^body\/shell\/front-end\//).max[2]! + 0.012);
    });

    it("has one round lamp over the crease, upright and facing ahead", () => {
      for (const [end, e] of ENDS) {
        const lens = box(new RegExp(`^${end}-cab/lamps/top-lamp/`), "lampHead");
        expect(lens.max[0]! - lens.min[0]!).toBeLessThan(0.002);
        expect(lens.max[1]! - lens.min[1]!).toBeGreaterThan(0.16);
        expect((lens.min[1]! + lens.max[1]!) / 2).toBeCloseTo(TOP_LAMP.y, 2);
        expect(ahead(e, lens) - reach(e, TOP_LAMP.y)).toBeGreaterThan(0.06);
      }
    });

    it("pairs a white and a red lamp of one size on each side in one housing", () => {
      for (const [end, e] of ENDS)
        for (const s of ["left", "right"]) {
          const at = `^${end}-cab/lamps/${s}-pair/`, head = box(new RegExp(`${at}headlight/`), "lampHead"), tail = box(new RegExp(`${at}tail-lamp/`), "lampRed");
          expect(Math.abs(head.min[2]! + head.max[2]!) / 2).toBeCloseTo(PAIR.head, 2);
          expect(Math.abs(tail.min[2]! + tail.max[2]!) / 2).toBeCloseTo(PAIR.tail, 2);
          expect(ahead(e, head) - reach(e, PAIR.y)).toBeGreaterThan(0.02);
          const housing = box(new RegExp(`${at}housing/`));
          expect(housing.max[2]! - housing.min[2]!).toBeGreaterThan(0.55);
        }
    });

    it("stands a tall narrow louvred box on each cab's roof, and the fan housing only on the yellow engine", () => {
      for (const [end] of ENDS) {
        const b = box(new RegExp(`^roof-equipment/${end}-cab-roof/air-conditioner/`), "cooler");
        expect(b.max[1]! - b.min[1]!).toBeGreaterThan(0.33);
        expect(b.max[2]! - b.min[2]!).toBeLessThan(0.65);
        expect(of(new RegExp(`^roof-equipment/${end}-cab-roof/fan-housing/`)).length > 0).toBe(livery === "yellowGrey");
      }
    });

    it("gives the resistor hood low upright louvres on the left and a tall flank of them on the right", () => {
      const left = box(/^roof-equipment\/resistor-hood\/left-louvres\//), right = box(/^roof-equipment\/resistor-hood\/right-louvres\//);
      expect(left.max[2]! - left.min[2]!).toBeLessThan(0.05);
      expect(right.max[1]! - right.min[1]!).toBeGreaterThan(1.4 * (left.max[1]! - left.min[1]!));
    });

    it("covers the headstock with a footplate and drops the sill from the cab doors to it", () => {
      for (const [end, e] of ENDS) {
        const plate = box(new RegExp(`^${end}-cab/footplate/`), "tread");
        expect(ahead(e, plate)).toBeCloseTo(FOOTPLATE, 3);
        expect(FOOTPLATE - BEAM).toBeGreaterThan(0.15);
        expect(plate.max[2]! - plate.min[2]!).toBeGreaterThan(2.9);
      }
      expect(box(/^body\/shell\/sill\//, "sill").min[1]!).toBeCloseTo(BEAM_Y, 3);
      expect(SILL - BEAM_Y).toBeGreaterThan(0.2);
      const grille = box(/^body\/right-side\/grille\//);
      expect(grille.max[0]! - grille.min[0]!).toBeCloseTo(2 * GRILLE.x, 2);
    });

    it("fills the bogies with coil springs, and the space under the sill with rubber stacks and boxes", () => {
      for (const [end] of ENDS) {
        const spring = box(new RegExp(`^underframe/bogies/${end}-bogie/`), "spring");
        expect(spring.max[1]! - spring.min[1]!).toBeGreaterThan(0.28);
        expect(spring.max[2]!).toBeGreaterThan(1.1);
        box(new RegExp(`^underframe/bogies/${end}-bogie/arch/`), "box");
        for (const s of ["left", "right"]) box(new RegExp(`^underframe/body-gear/${end}-${s}-brackets/rubber-stack/`), "rubberStack");
      }
    });

    it("is as long as the real one and centred across", () => {
      const all = box(/./);
      expect(all.max[0]!).toBeCloseTo(BUFFERS, 3);
      expect(all.min[0]!).toBeCloseTo(-BUFFERS, 3);
      expect(all.max[2]!).toBeCloseTo(-all.min[2]!, 3);
    });

    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

    it("has a distant model within 100 triangles", () => {
      expect(ns1700Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    });
  });

describe("NS 1600 / 1700 numbers", () => {
  it("are those of the photographs the paint is read from", () => {
    expect(Object.values(NS1700_LIVERIES).map((l) => l.number)).toEqual(["1768", "1616"]);
  });
});
