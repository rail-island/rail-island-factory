// What makes the DB V 100 / 212 recognisable (assets/db-212/SOURCES.md): wide hoods
// without handrails, a radiator on one end and louvred doors on the other, the cab
// under a thin arched roof between two stacks, and each livery's own ends.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { DB212_LIVERIES, db212, db212Lod } from "../generator/db212.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodesOf = (livery: string) => leaves(db212({ livery }).sourceTree("x", "x").root);

for (const livery of Object.keys(DB212_LIVERIES))
  describe(`DB V 100 / 212, ${livery}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    const box = (re: RegExp) => {
      const g = of(re);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = db212({ livery });
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has hoods over two thirds of the deck's width, the long one longer, and no handrail beside them", () => {
      const long = box(/^body\/long-hood\//), short = box(/^body\/short-hood\//), deck = box(/^underframe\/frame\/deck\//);
      for (const h of [long, short]) expect((h.max[2]! - h.min[2]!) / (deck.max[2]! - deck.min[2]!)).toBeGreaterThan(0.7);
      expect(-long.min[0]! - short.max[0]!).toBeGreaterThan(0.5);
      // the only posts over the deck stand at its four corners
      for (const n of nodes.filter((l) => l.material === "rail" && l.id.startsWith("underframe/"))) expect(Math.min(Math.abs(n.min![0]!), Math.abs(n.max![0]!)), n.id).toBeGreaterThan(4.5);
    });

    it("carries the tall radiator on the long end only and two low louvres on the short end's doors", () => {
      expect(of(/door-end\/grille/)).toHaveLength(0);
      expect(of(/radiator-end\/louvres/)).toHaveLength(0);
      const grille = box(/radiator-end\/grille\//), louvre = box(/door-end\/louvres\/right\//);
      expect(grille.max[1]! - grille.min[1]!).toBeGreaterThan(1.2);
      expect(louvre.max[1]! - louvre.min[1]!).toBeLessThan(0.55);
      expect(louvre.max[1]).toBeLessThan(2.3);
      expect(of(/door-end\/louvres\/left\//).length).toBe(of(/door-end\/louvres\/right\//).length);
    });

    it("shows the red lamp over the white one on both ends and the big lamp in the middle", () => {
      for (const end of ["radiator-end", "door-end"]) {
        expect(box(new RegExp(`${end}/lamps/right/red/`)).min[1]).toBeGreaterThan(box(new RegExp(`${end}/lamps/right/white/`)).max[1]! - 0.02);
        expect(box(new RegExp(`${end}/top-lamp/`)).min[1]).toBeGreaterThan(2.9);
      }
    });

    it("covers the cab with a thin arched sheet whose eaves droop past the walls, a stack at each end", () => {
      const roof = box(/^body\/cab\/roof\/sheet\//), shell = box(/^body\/cab\/shell\//);
      expect(roof.min[0]).toBeLessThan(shell.min[0]!);
      expect(roof.max[0]).toBeGreaterThan(shell.max[0]!);
      const strips = of(/^body\/cab\/roof\/sheet\//);
      const crown = Math.max(...strips.map((n) => n.max![1]!)), eave = Math.min(...strips.map((n) => n.min![1]!));
      expect(crown - eave).toBeGreaterThan(0.25);
      // thin: no strip of the sheet is as deep as the arch
      for (const n of strips) expect(n.max![1]! - n.min![1]!, n.id).toBeLessThan(0.16);
      const stacks = nodes.filter((n) => n.material === "exhaust" && n.max![1]! > 4.27);
      expect(stacks.some((n) => n.min![0]! < -0.7)).toBe(true);
      expect(stacks.some((n) => n.max![0]! > 1.5)).toBe(true);
    });

    it("glazes one band a side parted by two posts, and two wide panes over each hood", () => {
      const band = box(/cab\/right-side\/glass\//);
      expect(band.max[0]! - band.min[0]!).toBeGreaterThan(1.5);
      for (const end of ["front", "rear"]) {
        const pane = box(new RegExp(`cab/${end}-windows/right/glass/`));
        expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(0.75);
      }
    });

    it("has no flicker and no hole in the body, and a distant model with both hoods", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1), dir.join()).toEqual([]);
      const low = parseGlb(db212Lod({ livery }).toGlb("low"));
      const xs = collectTriangles(low.json, low.bin).flatMap((t) => t.p).filter((p) => p[1]! > 3).map((p) => p[0]!);
      expect(Math.max(...xs)).toBeGreaterThan(4.6);
      expect(Math.min(...xs)).toBeLessThan(-5.2);
    });
  });

describe("the 212's liveries", () => {
  it("paint the ends as photographed", () => {
    const [red, blue, traffic] = ["oldRed", "oceanBlue", "trafficRed"].map(nodesOf) as [LeafNode[], LeafNode[], LeafNode[]];
    const all = [red, blue, traffic];
    const has = (re: RegExp) => all.map((n) => n.some((l) => re.test(l.id)));
    // beige ends on the ocean blue one alone
    const end = (n: LeafNode[]) => n.find((l) => l.id.startsWith("body/short-hood/front/band-0"))!.material;
    expect(all.map(end)).toEqual(["body", "face", "body"]);
    // the old red's line stops at the radiator end's corners; 714 010 has a strip in the number's place
    expect(has(/radiator-end\/line-ends\//)).toEqual([true, false, false]);
    expect(has(/radiator-end\/number\//)).toEqual([true, true, false]);
    expect(has(/radiator-end\/top-strip\//)).toEqual([false, false, true]);
  });
});
