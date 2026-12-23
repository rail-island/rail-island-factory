import { describe, expect, it } from "vitest";
import { CD110_LIVERIES, cd110, cd110Lod } from "../generator/cd110.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

// What the photographs in assets/cd-110 show of the Skoda centre-cab shunters, held on the real GLB.
const KEYS = Object.keys(CD110_LIVERIES);

interface Leaf { id: string; material: string; min: number[]; max: number[] }

function leavesOf(livery: string): Leaf[] {
  const m = cd110({ livery });
  const nodes: LeafNode[] = [];
  const walk = (n: TreeNode): void => {
    if (isLeaf(n)) nodes.push(n);
    else n.children.forEach(walk);
  };
  walk(m.sourceTree("x", "x").root);
  const { json, bin } = parseGlb(m.toGlb("x"));
  const by = new Map<string, number[][][]>();
  for (const t of collectTriangles(json, bin)) {
    if (!by.has(t.material)) by.set(t.material, []);
    by.get(t.material)!.push(t.p as unknown as number[][]);
  }
  return nodes.map((n) => {
    const p = by.get(n.material)!.slice(n.tri[0], n.tri[0] + n.tri[1]).flat();
    return { id: n.id, material: n.material, min: [0, 1, 2].map((i) => Math.min(...p.map((q) => q[i]!))), max: [0, 1, 2].map((i) => Math.max(...p.map((q) => q[i]!))) };
  });
}
const all = new Map(KEYS.map((k) => [k, leavesOf(k)]));
const span = (ls: Leaf[], i: number): [number, number] => [Math.min(...ls.map((l) => l.min[i]!)), Math.max(...ls.map((l) => l.max[i]!))];

describe("the CD 110 / 111 / 210 against their photographs", () => {
  it.each(KEYS)("%s: keeps to the budget, without flicker near or far", (livery) => {
    const m = cd110({ livery }), low = cd110Lod({ livery });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(m.toGlb("x"))).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("x"))).toEqual([]);
  });

  it("gives the 111 two round lamps over each other on each side, the 110 and 210 one upright lamp", () => {
    for (const [key, ls] of all) {
      for (const side of ["right-lamp", "left-lamp"]) {
        const lenses = ls.filter((l) => l.id.startsWith(`front-hood/hood-end/lamps/${side}`) && /^lamp(Head|Tail|Low|LowTail)$/.test(l.material));
        expect(lenses.length, `${key} ${side}`).toBe(2);
        const [y0, y1] = span(lenses, 1);
        if (CD110_LIVERIES[key as keyof typeof CD110_LIVERIES].lamps === "pairs") {
          expect(y1 - y0).toBeGreaterThan(0.4);
          for (const l of lenses) expect(l.max[2]! - l.min[2]!).toBeGreaterThan(0.15);
        } else expect(y1 - y0).toBeLessThan(0.3);
      }
    }
  });

  it("paints the cream band of the 110 and the 210 on the hoods only: cabinets and lower cab keep the body colour", () => {
    for (const key of ["cd110", "cd210"]) {
      const ls = all.get(key)!;
      const cream = ls.filter((l) => l.material === "cream" && l.max[1]! < 2.89 && !/badge/.test(l.id));
      expect(cream.length).toBeGreaterThan(0);
      for (const l of cream) expect(l.id, key).toMatch(/^(front|rear)-hood\/(hood|hood-end|(right|left)-louvres\/end-grille)\//);
    }
  });

  it("fills the hood's side with louvred doors of level slats", () => {
    for (const hood of ["front-hood", "rear-hood"]) for (const side of ["right-louvres", "left-louvres"]) {
      const doors = all.get("cd110")!.filter((l) => l.id.startsWith(`${hood}/${side}/louvre-`));
      expect(new Set(doors.map((l) => l.id.split("/")[2])).size).toBe(8);
      const slats = doors.filter((l) => l.material === "slatPaint");
      expect(slats.length).toBeGreaterThan(60);
      for (const l of slats) expect(l.max[0]! - l.min[0]!).toBeGreaterThan(6 * (l.max[1]! - l.min[1]!));
      // the four upper doors stand edge to edge
      const upper = [1, 2, 3, 4].map((i) => span(doors.filter((l) => l.id.startsWith(`${hood}/${side}/louvre-${i}/`)), 0)).sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < 4; i++) expect(upper[i]![0] - upper[i - 1]![1]).toBeLessThan(0.05);
    }
  });

  it("looks the same turned end for end: the little hood window is on the half's own side", () => {
    const glass = all.get("cd110")!.filter((l) => l.material === "glassPale");
    expect(glass.length).toBe(2);
    for (const l of glass) expect(Math.sign(l.min[0]!)).toBe(Math.sign(l.min[2]!));
  });

  it("carries photographed numbers and the 210 alone the breaker, the grille and the hood cover", () => {
    expect(KEYS.map((k) => CD110_LIVERIES[k as keyof typeof CD110_LIVERIES].number)).toEqual(["110 038-7", "111 011-3", "210 021-2", "111 006-3"]);
    for (const [key, ls] of all)
      for (const part of ["roof-equipment/main-breaker", "front-hood/right-louvres/end-grille", "front-hood/hood-top/roof-cover"])
        expect(ls.some((l) => l.id.startsWith(part)), `${key} ${part}`).toBe(key === "cd210");
  });
});
