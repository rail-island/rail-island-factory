// What makes the Indian WDG-4G recognisable (assets/ir-wdg4g/SOURCES.md): two wide windscreens with a thin post between
// them behind bar grilles, twin horns over the roof lamp in front of the roof box, tall radiator openings up to the
// hood's roof edge, a hood narrow between walkways, and deep continuous bogie side beams on coil springs.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { irWdg4g, irWdg4gLod } from "../generator/inLocos.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("IR WDG-4G", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp, mat?: string) => {
    const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = irWdg4g();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it.each([["cab-1", 1], ["cab-2", -1]] as const)("gives %s wide windscreens with a thin post, behind grilles", (cab, e) => {
    const panes = ["left", "right"].map((s) => box(new RegExp(`^${cab}/windscreens/${s}/`), "glass")).sort((a, b) => a.min[2]! - b.min[2]!);
    for (const p of panes) expect(p.max[2]! - p.min[2]!).toBeGreaterThan(1);
    expect(panes[1]!.min[2]! - panes[0]!.max[2]!).toBeLessThan(0.3);
    const grille = box(new RegExp(`^${cab}/windscreens/left/grille/`));
    expect(grille.max[2]! - grille.min[2]!).toBeGreaterThan(1.2);
    // the bars stand ahead of the glass
    const front = (b: { min: number[]; max: number[] }) => (e > 0 ? b.max[0]! : -b.min[0]!);
    expect(front(grille) - front(panes[0]!)).toBeGreaterThan(0.03);
  });

  it.each([["cab-1", 1], ["cab-2", -1]] as const)("carries %s's twin horns over the roof lamp, ahead of the roof box", (cab, e) => {
    const horns = box(new RegExp(`^${cab}/horns/`)), lamp = box(new RegExp(`^${cab}/lamps/`), "lampRim"), roof = box(new RegExp(`^${cab}/roof-box/`), "irRed");
    const front = (b: { min: number[]; max: number[] }) => (e > 0 ? b.max[0]! : -b.min[0]!);
    expect(front(horns) - front(roof)).toBeGreaterThan(0.25);
    expect(horns.max[1]).toBeGreaterThan(lamp.max[1]! + 0.1);
    expect(horns.max[1]).toBeLessThan(roof.max[1]!);
  });

  it("has tall radiator openings behind cab 1, up to the roof edge of a narrow hood", () => {
    for (const s of ["left", "right"]) {
      const o = box(new RegExp(`^hood/radiator/${s}-openings/`), "openings");
      expect(o.max[1]! - o.min[1]!).toBeGreaterThan(0.5);
      expect(o.max[0]! - o.min[0]!).toBeGreaterThan(3);
      expect(o.max[1]).toBeGreaterThan(3.8);
    }
    const engine = box(/^hood\/engine-room\//), cab = box(/^cab-1\/shell\//);
    expect(engine.max[2]).toBeLessThan(cab.max[2]! - 0.45);
    expect(box(/^hood\/filter-room\/dynamic-brake\//).max[2]).toBeGreaterThan(engine.max[2]! + 0.25);
  });

  it("rides on deep continuous side beams with coil springs at every axle", () => {
    for (const t of ["cab-1-truck", "cab-2-truck"])
      for (const s of ["left", "right"]) {
        const beam = nodes.filter((n) => new RegExp(`^trucks/${t}/(.*/)?${s}-side-frame/`).test(n.id) && n.max![0]! - n.min![0]! > 5 && n.max![1]! - n.min![1]! > 0.2);
        expect(beam.length, `${t} ${s}`).toBeGreaterThan(0);
        expect(nodes.filter((n) => new RegExp(`^trucks/${t}/(.*/)?${s}-side-frame/`).test(n.id) && n.material === "spring").length).toBeGreaterThanOrEqual(6);
      }
  });

  it("smokes from the stack housing ahead of the radiator", () => {
    const smoke = irWdg4g().emitters().filter((x) => x.kind === "smoke");
    expect(smoke).toHaveLength(1);
    const stack = box(/^hood\/radiator\/exhaust\//);
    expect(smoke[0]!.at[0]).toBeGreaterThan(stack.min[0]!);
    expect(smoke[0]!.at[0]).toBeLessThan(stack.max[0]!);
    expect(Math.abs(smoke[0]!.at[1] - stack.max[1]!)).toBeLessThan(0.02);
  });

  it("has no flicker and no holes in its body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris, [...dir], 0.04).filter((p) => p[1]! > 1.1).length, String(dir)).toBeLessThan(40);
  });

  it("keeps the windscreens, the stripes and the openings in the distant model", () => {
    const m = irWdg4gLod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const mats = new Set(leaves(m.sourceTree("x", "x").root).map((n) => n.material));
    for (const mat of ["lodGlass", "irRed", "irOrange", "openings"]) expect(mats.has(mat), mat).toBe(true);
  });
});
