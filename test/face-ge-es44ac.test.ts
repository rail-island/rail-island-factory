// What makes the GE ES44AC recognisable (docs/models/us-diesels.md, "The ES44AC in detail"): the nose's prow, the
// curved plough and open stairs under sloping rails, the two reservoirs on the right, the unlike sides, the liveries.
import { beforeAll, describe, expect, it } from "vitest";
import { ES44AC_LIVERIES, buildEs44ac, buildEs44acLod } from "../generator/geEs44ac.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(ES44AC_LIVERIES))
  describe(`GE ES44AC, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    const box = (g: LeafNode[]) => {
      expect(g.length).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = buildEs44ac(l);
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has a prow for a nose: the face comes forward to the centre line", () => {
      const face = box(of(/^front\/nose\//).filter((n) => n.material === l.face && n.max![1]! < 3.6));
      expect(face.max[0]! - face.min[0]!).toBeGreaterThan(0.25);
      expect(face.max[1]!).toBeCloseTo(3.58, 1);
    });

    it("carries a deep curved plough ahead of the front stairs only", () => {
      const p = box(of(/^frame\/front-end\/snow-plough\//));
      expect(p.max[1]! - p.min[1]!).toBeGreaterThan(1);
      expect(p.max[2]! - p.min[2]!).toBeGreaterThan(3);
      expect(p.max[0]! - p.min[0]!).toBeGreaterThan(0.35);
      expect(of(/^frame\/rear-end\/snow-plough\//)).toHaveLength(0);
    });

    it("slopes the corner rails down over the open stairs", () => {
      for (const e of ["front", "rear"]) {
        const r = box(of(new RegExp(`^frame/${e}-end/corner-rails/`)).filter((n) => n.material === l.cornerRails));
        expect(r.min[1]!).toBeLessThan(1);
        expect(r.max[1]!).toBeGreaterThan(2.6);
        // no square frame: a rail runs both down and outward
        expect(of(new RegExp(`^frame/${e}-end/corner-rails/`)).some((n) => n.max![1]! - n.min![1]! > 0.8 && n.max![2]! - n.min![2]! > 0.6)).toBe(true);
        expect(of(new RegExp(`^frame/${e}-end/stairs/`)).filter((n) => n.material === l.treads).length).toBeGreaterThanOrEqual(20);
      }
    });

    it("has a deep tank with two separate fat reservoirs on the right side only", () => {
      const tank = box(of(/^underframe\/fuel-tank\//).filter((n) => n.material === l.tank));
      expect(tank.max[1]! - tank.min[1]!).toBeGreaterThan(0.9);
      const res = of(/^underframe\/air-reservoirs\//).filter((n) => n.material === l.reservoir);
      expect(box(res).min[2]!).toBeGreaterThan(0.5);
      const rear = box(res.filter((n) => n.max![0]! < -0.5)), front = box(res.filter((n) => n.min![0]! > -0.1));
      expect(front.min[0]! - rear.max[0]!).toBeGreaterThan(0.4);
      for (const r of [rear, front]) expect(r.max[1]! - r.min[1]!).toBeGreaterThan(0.55);
    });

    it("has the inverter cabinet on the left, no roof fans, the horn on the engine hood", () => {
      const inv = box(of(/^long-hood\/inverter-cabinet\//));
      expect(inv.max[2]!).toBeLessThan(0);
      expect(inv.min[2]!).toBeLessThan(-1.5);
      expect(of(/fan/)).toHaveLength(0);
      const horn = box(of(/^long-hood\/horn\//));
      expect(horn.min[0]!).toBeGreaterThan(-2.4);
      expect(horn.max[0]!).toBeLessThan(0.6);
    });

    it("has no surfaces fighting in one plane", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });

    it("has a distant model in budget", () => {
      const lod = buildEs44acLod(l);
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      const kept = leaves(lod.sourceTree("x", "x").root);
      expect(kept.some((n) => /fuel-tank/.test(n.id))).toBe(true);
      expect(kept.some((n) => n.material === "lodGlass" || /glass/i.test(n.material))).toBe(true);
    });
  });

describe("GE ES44AC paint", () => {
  it("runs the photographed units' numbers", () => {
    expect(Object.values(ES44AC_LIVERIES).map((l) => l.number)).toEqual(["5824", "5304", "795"]);
  });

  it("paints CSX a grey-blue with solid slab letters 1.4 m tall and only the nose's face yellow", () => {
    const l = ES44AC_LIVERIES.csx!, blue = l.palette.csxBlue!.color;
    expect([l.face, l.noseTop, l.cabRoof, l.front[0]![2]]).toEqual(["csxYellow", "csxBlue", "csxBlue", "csxBlue"]);
    const rgb = [1, 3, 5].map((i) => parseInt(blue.slice(i, i + 2), 16));
    expect(rgb[2]! / rgb[0]!, "not a saturated navy").toBeLessThan(1.6);
    const letters = leaves(buildEs44ac(l).sourceTree("x", "x").root).filter((n) => /^long-hood\/lettering\//.test(n.id) && n.material === "csxYellow");
    expect(Math.max(...letters.map((n) => n.max![1]!)) - Math.min(...letters.map((n) => n.min![1]!))).toBeGreaterThan(1.4);
  });
});
