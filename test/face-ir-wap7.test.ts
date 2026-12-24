// What makes the Indian WAP-7 and WAG-9 recognisable (assets/ir-wap7/SOURCES.md): a leaning face under a sloping
// hood, windscreens in bulging bar cages, a narrow raked cab window close to the door, a deep framed cattle guard
// joined to the buffer beam; and what tells the two classes apart.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { irWap7, irWap7Lod } from "../generator/inWap7.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["redWhite", "blue", "wag9"])("IR WAP-7 / WAG-9 %s", (livery) => {
  const goods = livery === "wag9";
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp, mat?: string) => {
    const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const size = (b: { min: number[]; max: number[] }, i: number) => b.max[i]! - b.min[i]!;
  beforeAll(() => {
    const m = irWap7({ livery });
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  // Once drawn at the real 1,676 mm gauge, outside the rails of the game's track.
  it("runs on the game's standard-gauge wheelset", () => {
    const tyres = nodes.filter((n) => n.material === "tyre");
    expect(tyres.length).toBeGreaterThan(0);
    for (const n of tyres) {
      const z = [Math.abs(n.min![2]!), Math.abs(n.max![2]!)].sort((a, b) => a - b);
      expect(z[0]).toBeCloseTo(0.665, 4);
      expect(z[1]).toBeCloseTo(0.8, 4);
    }
  });

  it("has a narrow upright cab window close in front of the door", () => {
    for (const side of ["right-side", "left-side"]) {
      const w = box(new RegExp(`^sides/${side}/front-cab/window/`), "glass"), d = box(new RegExp(`^sides/${side}/front-cab/door/window/`), "glass");
      expect(size(w, 0)).toBeLessThan(0.65);
      expect(w.min[0]! - d.max[0]!).toBeGreaterThan(0.1);
      expect(w.min[0]! - d.max[0]!).toBeLessThan(0.45);
      expect(Math.abs(size(w, 1) - size(d, 1))).toBeLessThan(0.12);
    }
  });

  it("carries bar cages bulging clear of the rounded windscreens", () => {
    for (const s of ["left", "right"]) {
      const cage = box(new RegExp(`^front-cab/windscreen-${s}/cage/`)), glass = box(new RegExp(`^front-cab/windscreen-${s}/glass/`));
      expect(cage.max[0]! - glass.max[0]!).toBeGreaterThan(0.05);
      expect(size(cage, 2)).toBeGreaterThan(size(glass, 2) + 0.05);
      expect(size(cage, 1)).toBeGreaterThan(size(glass, 1) + 0.03);
    }
  });

  it("leans its face back and slopes a grey hood from the windscreens to the roof lamp", () => {
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin);
    const front = (mat: string, y0: number, y1: number) => Math.max(...tris.filter((t) => t.material === mat).flatMap((t) => t.p).filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) < 1.2).map((p) => p[0]!));
    expect(front("skirt", 1.5, 1.6) - front("wRoof", 3.4, 3.45)).toBeGreaterThan(0.35);
    expect(front("wRoof", 3.4, 3.45) - front("wRoof", 3.9, 3.95)).toBeGreaterThan(1);
    expect(box(/^front-cab\/headlight\//).min[1]).toBeLessThan(3.75);
  });

  it("joins a deep framed cattle guard to the buffer beam", () => {
    const guard = box(/^front-cab\/cattle-guard\/side-plate/), all = box(/^front-cab\/cattle-guard\//), beam = box(/^front-cab\/beam\//);
    expect(guard.max[1]).toBeGreaterThan(1.2);
    expect(size(guard, 0)).toBeGreaterThan(0.45);
    expect(size(all, 1)).toBeGreaterThan(1.05);
    expect(beam.min[1]).toBeLessThan(0.75);
    expect(nodes.some((n) => /^front-cab\/cattle-guard\/sheet\//.test(n.id))).toBe(goods);
    expect(nodes.some((n) => /^front-cab\/cattle-guard\/bars\//.test(n.id))).toBe(!goods);
  });

  it("keeps the WAP-7's louvres and air conditioner off the WAG-9", () => {
    expect(nodes.some((n) => n.id.includes("/louvre-pairs/"))).toBe(!goods);
    expect(nodes.some((n) => n.id.includes("/air-conditioner/"))).toBe(!goods);
    for (const part of ["large-grille", "narrow-grille", "railway-name", "number"]) box(new RegExp(`^sides/left-side/${part}/`));
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris, [...dir], 0.04).filter((p) => p[1]! > 1.1).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the windscreen, the stripe and the hood in the distant model", () => {
    const m = irWap7Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
    for (const mat of ["lodGlass", "stripe", "wRoof"]) expect(mats.has(mat), mat).toBe(true);
  });
});
