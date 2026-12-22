// What makes the CD 740 / 742 / 743 recognisable (docs/models/recognisable-trains.md,
// "cd-742"): the windowless hood as high as the cab, the cab standing out of it
// with a door in its front wall, the sides, the ends and what tells the classes apart.
import { beforeAll, describe, expect, it } from "vitest";
import { cd742, cd742Lod, CD742_VARIANTS } from "../generator/cd742.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const variant of Object.keys(CD742_VARIANTS))
  describe(`CD 740 / 742 / 743, ${variant}`, () => {
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    const box = (re: RegExp) => {
      const g = of(re);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = cd742({ variant });
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("has a short hood as high as the long one and the cab, with chamfered corners and no window in its face", () => {
      const short = box(/^body\/short-hood\//), long = box(/^body\/long-hood\//), cab = box(/^body\/cab\/shell\//);
      expect(short.max[1]).toBeCloseTo(long.max[1]!, 5);
      expect(short.max[1]).toBeGreaterThanOrEqual(cab.max[1]!);
      const side = box(/^body\/short-hood\/side-right\/band-0/);
      expect(short.max[0]! - side.max[0]!).toBeGreaterThan(0.2);
      for (const n of nodes.filter((l) => l.material === "glass")) expect(n.max![0]).toBeLessThan(4.7);
      expect(box(/short-hood-face\/top-lamp/).min[1]).toBeGreaterThan(3.7);
    });

    it("lets the cab stand out of the hood under an overhanging sloped roof, a door in its front wall", () => {
      const hood = box(/^body\/long-hood\//), cab = box(/^body\/cab\/shell\//), roof = box(/^body\/cab\/roof\//);
      expect(cab.max[2]! - hood.max[2]!).toBeGreaterThan(0.4);
      expect(roof.max[2]).toBeGreaterThan(cab.max[2]!);
      expect(roof.min[0]).toBeLessThan(cab.min[0]!);
      expect(roof.max[1]! - roof.min[1]!).toBeGreaterThan(0.4);
      const front = box(/cab\/front-walls\/right\/window\//);
      expect(front.min[2]).toBeGreaterThan(hood.max[2]!);
      const panes = [1, 2, 3].map((i) => box(new RegExp(`cab/right-side/window-${i}/frame`))).sort((a, b) => a.min[0]! - b.min[0]!);
      for (const p of panes) expect(p.max[0]! - p.min[0]!).toBeGreaterThan(0.4);
      for (const i of [1, 2]) expect(panes[i]!.min[0]! - panes[i - 1]!.max[0]!).toBeLessThan(0.12);
    });

    it("carries louvred doors, two tall shutters and seams on the hood, a narrow louvre on the long end only", () => {
      expect(new Set(of(/hood-left\/louvres\/louvre/).map((n) => n.id.split("/")[3])).size).toBeGreaterThanOrEqual(10);
      const shutter = box(/hood-left\/radiator-shutters\/shutter\//);
      expect(shutter.max[1]! - shutter.min[1]!).toBeGreaterThan(1);
      expect(of(/hood-left\/door-seams/).length).toBeGreaterThan(0);
      expect(of(/short-hood-face\/grille/)).toHaveLength(0);
      const grille = box(/long-hood-face\/grille/);
      expect(grille.max[1]! - grille.min[1]!).toBeGreaterThan(4 * (grille.max[2]! - grille.min[2]!));
    });

    it("runs the walkway rails down beside the steps and keeps them in the loading gauge", () => {
      const rails = box(/underframe\/railings\//);
      expect(rails.min[1]).toBeLessThan(1.1);
      expect(rails.max[1]).toBeLessThan(3);
      expect(rails.max[2]).toBeLessThanOrEqual(1.55);
      expect(of(/front-end\/steps/).length).toBeGreaterThan(0);
    });

    it("has no flicker and no hole in the body, and a distant model with the full-height hoods", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const { json, bin } = parseGlb(glb);
      const tris = collectTriangles(json, bin).map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
        expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.1), dir.join()).toEqual([]);
      const low = parseGlb(cd742Lod({ variant }).toGlb("low"));
      const xs = collectTriangles(low.json, low.bin).flatMap((t) => t.p).filter((p) => p[1]! > 4.2).map((p) => p[0]!);
      expect(Math.max(...xs)).toBeGreaterThan(5.6);
      expect(Math.min(...xs)).toBeLessThan(-5.6);
    });
  });

describe("the three classes", () => {
  const ids = (variant: string) => leaves(cd742({ variant }).sourceTree("x", "x").root);
  it("differ where the photographs differ", () => {
    const [c740, c742, c743] = ["viamont740", "viamont742", "cd743"].map(ids) as [LeafNode[], LeafNode[], LeafNode[]];
    const has = (n: LeafNode[], re: RegExp) => n.some((l) => re.test(l.id));
    expect([c740, c742, c743].map((n) => has(n, /air-reservoir/))).toEqual([true, false, false]);
    expect([c740, c742, c743].map((n) => has(n, /fan-cover/))).toEqual([false, true, true]);
    expect([c740, c742, c743].map((n) => has(n, /cab\/left-side\/ribs/))).toEqual([false, true, true]);
    expect([c740, c742, c743].map((n) => has(n, /sand-box/))).toEqual([false, false, true]);
  });
  it("paint 743 002 white over blue at the cab end and blue over white at the far end", () => {
    const n = ids("cd743");
    const at = (end: string, y: number) => n.find((l) => l.id.startsWith(`body/${end}/`) && /\/(front|rear)\//.test(l.id) && l.min![1]! < y && l.max![1]! > y)!.material;
    expect([at("short-hood", 3.3), at("short-hood", 2.2)]).toEqual(["white", "body"]);
    expect([at("long-hood", 3.3), at("long-hood", 2.2)]).toEqual(["body", "white"]);
  });
});
