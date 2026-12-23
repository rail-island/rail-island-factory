// What names the MUV 69 (generator/muv69.ts, muv69Crane.ts), each measured on photographs
// (assets/muv-69/SOURCES.md): the radiator box on an upright cab front, the flat roof plate, the lashing posts
// where a wagon has buffers, open wheels under a plain sill, and the crane on the deck.
import { describe, expect, it } from "vitest";
import { muv69 } from "../generator/muv69.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const mesh = muv69();
const glb = mesh.toGlb("muv-69");
const nodes = leaves(mesh.sourceTree("proc-vehicle-muv-69", "MUV 69").root);
const box = (part: string) => {
  const of = nodes.filter((n) => n.id.includes(part));
  expect(of.length, part).toBeGreaterThan(0);
  return {
    min: [0, 1, 2].map((k) => Math.min(...of.map((n) => n.min![k]!))),
    max: [0, 1, 2].map((k) => Math.max(...of.map((n) => n.max![k]!))),
  };
};

describe("the MUV 69's own shapes", () => {
  it("carries the radiator box with its mesh and number ahead of the cab front", () => {
    const wall = box("cab/front/wall"), grille = box("radiator-box/grille");
    expect(grille.min[0]! - wall.max[0]!).toBeGreaterThan(0.15);
    expect(grille.max[1]! - grille.min[1]!).toBeGreaterThan(0.6);
    expect(box("grille/number").max[0]!).toBeGreaterThan(wall.max[0]! + 0.2);
  });

  it("has a nearly upright front under a flat roof plate that stands out all round", () => {
    const wall = box("cab/front/wall"), roof = box("cab/roof"), left = box("left-side/wall"), right = box("right-side/wall");
    expect(wall.max[0]! - wall.min[0]!).toBeLessThan(0.25);
    expect(roof.max[1]! - roof.min[1]!).toBeLessThan(0.1);
    expect(roof.max[0]!).toBeGreaterThan(wall.min[0]! + 0.05);
    expect(roof.min[0]!).toBeLessThan(left.min[0]! - 0.05);
    expect(roof.max[2]!).toBeGreaterThan(right.max[2]! + 0.05);
    expect(roof.min[2]!).toBeLessThan(left.min[2]! - 0.05);
  });

  it("has tall posts on the front beam and no buffers", () => {
    expect(nodes.some((n) => /buffer/.test(n.id))).toBe(false);
    for (const s of ["left-post", "right-post"]) {
      const post = box(`front-end/${s}`);
      expect(post.min[1]!).toBeLessThan(0.3);
      expect(post.max[1]!).toBeGreaterThan(1.0);
    }
  });

  it("leaves the wheels open: nothing but the step hangs before them", () => {
    const tris = collectTriangles(parseGlb(glb).json, parseGlb(glb).bin);
    for (const x of [1.87, -2.33])
      for (const s of [-1, 1]) {
        const over = tris.filter((t) => t.p.some((p) => s * p[2] > 1.1) && t.p.every((p) => Math.abs(p[0] - x) < 0.36 && p[1] < 0.54 && p[1] > 0.33));
        expect(over, `axle ${x}, side ${s}`).toHaveLength(0);
      }
  });

  it("carries the crane at the tail, its jib hanging clear of the cab, nothing past the couplers", () => {
    const crane = box("crane/"), cab = box("cab/rear/wall");
    expect(crane.max[1]!).toBeGreaterThan(3.3);
    expect(crane.max[0]!).toBeLessThan(cab.min[0]!);
    expect(crane.min[0]!).toBeGreaterThan(-3.38);
  });

  it("does not flicker", () => expect(findCoplanarOverlaps(glb)).toEqual([]));
});
