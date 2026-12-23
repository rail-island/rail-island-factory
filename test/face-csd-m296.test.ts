import { describe, expect, it } from "vitest";
import { M296_VARIANTS, m296, m296Lod } from "../generator/dmuM296";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(M296_VARIANTS)("CSD M 296.1 / CD 853 / 854 (%s), drawn from its photographs", (variant) => {
  const mesh = m296({ variant });
  const nodes = leaves(mesh.sourceTree("proc-vehicle-csd-m296", "CSD M 296.1").root);
  const at = (prefix: string, mat?: string) => {
    const ns = nodes.filter((n) => n.id.startsWith(prefix) && n.min && (!mat || n.material === mat));
    expect(ns.length, prefix).toBeGreaterThan(0);
    const lo = [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!)));
    const hi = [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!)));
    return { ns, lo, hi, size: [0, 1, 2].map((k) => hi[k]! - lo[k]!) };
  };
  const rebuilt = variant === "cd854" || variant === "cd854Blue";

  // regression: the headlight was a tiny flat square on the dome
  it("has a large round headlight in a cowl between slots, the 854's engine end a lamp box", () => {
    for (const end of rebuilt ? ["front-end"] : ["front-end", "rear-end"]) {
      const lens = at(`${end}/top-lamp/lens/`), cowl = at(`${end}/top-lamp/cowl/`);
      expect(lens.size[1]).toBeGreaterThan(0.4);
      expect(lens.size[1]).toBeCloseTo(lens.size[2]!, 1);
      expect(cowl.size[2]).toBeGreaterThan(1.1);
      expect(at(`${end}/top-lamp/face/`, "black").size[2]).toBeGreaterThan(0.85);
    }
    if (rebuilt) {
      expect(at("rear-end/top-lamp/box/").size[2]).toBeGreaterThan(1);
      expect(at("rear-end/top-lamp/box/").lo[0]).toBeLessThan(-12.1);
      expect(at("rear-end/air-conditioning/cap/").hi[1]).toBeCloseTo(4.18, 2);
    }
  });

  // regression: the lower lamps were flat rectangles
  it("has paired round lamps in raised housings at both ends", () => {
    for (const [end, e] of [["front-end", 1], ["rear-end", -1]] as const)
      for (const i of [1, 2]) {
        const housing = at(`${end}/lamps/lamps-${i}/housing/`);
        expect(Math.max(e * housing.lo[0]!, e * housing.hi[0]!)).toBeGreaterThan(12.05);
        for (const j of [1, 2]) {
          const bezel = at(`${end}/lamps/lamps-${i}/lamp-${j}/bezel/`);
          expect(bezel.size[1]).toBeGreaterThan(0.24);
          expect(bezel.size[1]).toBeCloseTo(bezel.size[2]!, 1);
        }
      }
  });

  // regression: the intakes were plain black slabs on the roof
  it("recesses the air intakes in the roof, slats and fins across them", () => {
    for (const side of ["right-side", "left-side"]) {
      const recess = at(`body/${side}/radiator-grille/recess/`), slats = at(`body/${side}/radiator-grille/slats/`);
      expect(recess.size[0]).toBeCloseTo(3.03, 2);
      expect(recess.size[2]).toBeGreaterThan(0.4);
      expect(Math.max(Math.abs(slats.lo[2]!), Math.abs(slats.hi[2]!))).toBeLessThan(1.46);
      expect(at(`body/${side}/radiator-grille/fins/`).size[0]).toBeGreaterThan(0.9);
    }
  });

  it("wraps the outer windscreens round the corners", () => {
    for (const end of ["front-end", "rear-end"])
      for (const i of [1, 2]) {
        const glass = at(`${end}/skin/windscreen-${i}-glass`);
        expect(glass.size[0]).toBeGreaterThan(0.4);
        expect(glass.size[1]).toBeGreaterThan(0.7);
      }
  });

  it("keeps the budget, nothing flickering and no hole in the body", () => {
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(m296Lod({ variant }).triangleCount()).toBeLessThanOrEqual(100);
    const glb = mesh.toGlb("x");
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.4, -1]] as Array<[number, number, number]>) expect(insideSeen(tris, dir, 0.08).filter((p) => p[1]! > 1.1)).toEqual([]);
  });
});
