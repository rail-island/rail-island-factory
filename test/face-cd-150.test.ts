// What makes the CD 150 / 151 recognisable, measured on photographs (generator/cd150Body.ts,
// assets/cd-150/SOURCES.md): two short rows of dark filters in the upper half beside the shutters under the
// roof's hood, the hood in the roof's paint with four grilles down the window side's slope, the twin headlamp
// in a pod standing out over wide flat screens, the straight end with its facet beside the screens.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { cd150, cd150Lod, CD150_LIVERIES } from "../generator/cd150.ts";
import { noseX } from "../generator/cd150Body.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const [livery, l] of Object.entries(CD150_LIVERIES))
  describe(`CD 150, ${livery}`, () => {
    const is350 = livery.startsWith("zsr350"), blue = livery === "cdBlue";
    let glb: Uint8Array, nodes: LeafNode[], tris: Tri[], colors: Map<string, string>;
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    /** The paint first met on the right (+1) or left side at (x, y). */
    const sidePaint = (s: number, x: number, y: number): string => {
      let best = -Infinity, mat = "";
      for (const t of tris) {
        const [a, b, c] = t.p, d = (b![0]! - a![0]!) * (c![1]! - a![1]!) - (c![0]! - a![0]!) * (b![1]! - a![1]!);
        if (Math.abs(d) < 1e-9) continue;
        const u = ((x - a![0]!) * (c![1]! - a![1]!) - (c![0]! - a![0]!) * (y - a![1]!)) / d, v = ((b![0]! - a![0]!) * (y - a![1]!) - (x - a![0]!) * (b![1]! - a![1]!)) / d;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = s * (a![2]! + u * (b![2]! - a![2]!) + v * (c![2]! - a![2]!));
        if (z > best) { best = z; mat = t.material; }
      }
      return mat;
    };
    beforeAll(() => {
      const m = cd150({ livery }), tree = m.sourceTree("x", "x");
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
      nodes = leaves(tree.root).filter((n) => n.triangles > 0);
      colors = new Map(tree.materials.map((name, i) => [name, tree.colors[i]!]));
    });

    it("is read from a photograph in the repository", () => {
      expect(existsSync(new URL(`../assets/cd-150/${l.photo}`, import.meta.url)), l.photo).toBe(true);
    });

    it("sets short rows of filters high beside the shutters, under the gutter's strip", () => {
      for (const bank of [1, 2]) {
        const b = box(new RegExp(`^body/right-side/machine-room-grilles/bank-${bank}/`), "filter");
        expect(b.max[1]!).toBeCloseTo(3.435, 3);
        expect(b.max[1]!).toBeLessThan(3.45);
        expect(b.min[1]!).toBeCloseTo(is350 ? 1.87 : 2.465, 3);
        expect(b.max[0]! - b.min[0]!).toBeCloseTo(2.76, 2);
      }
      // body paint between the rows and under them
      for (const y of is350 ? [1.83] : [2.43, 2.2]) expect(sidePaint(1, 3.4, y)).not.toMatch(/^filter/);
      if (!is350) expect(sidePaint(1, 3.4, 2.91)).not.toMatch(/^filter/);
      const shutters = box(/^body\/cooler\/shutters\//, "louvre");
      expect(shutters.min[1]!).toBeCloseTo(2.735, 1);
      expect(shutters.max[1]!).toBeLessThan(3.55);
    });

    it("paints the hood like the roof and sets four grilles down its window side", () => {
      if (blue) expect(colors.get("cooler")).toBe(colors.get("roof"));
      const hood = box(/^body\/cooler\/housing\//);
      expect(hood.max[1]!).toBeCloseTo(4.48, 2);
      // the ridge stands off the middle, over the grilles' side
      for (const i of [1, 2, 3, 4]) {
        const g = box(new RegExp(`^body/cooler/grilles/panel-${i}/`));
        expect(g.max[2]!).toBeLessThan(-0.7);
        expect(g.max[1]! - g.min[1]!).toBeGreaterThan(0.75);
      }
    });

    it("carries the twin headlamp in a pod standing out over two wide flat screens", () => {
      for (const [end, e] of [["front-cab", 1], ["rear-cab", -1]] as const) {
        const pod = box(new RegExp(`^${end}/lamps/headlight/pod/`));
        const front = e > 0 ? pod.max[0]! : -pod.min[0]!;
        expect(front - noseX(3.7)).toBeGreaterThan(0.3);
        expect(pod.max[2]! - pod.min[2]!).toBeCloseTo(0.6, 2);
        expect(nodes.filter((n) => n.id.startsWith(`${end}/lamps/headlight/lenses/`) && n.material === "lampHead")).toHaveLength(2);
        for (const pane of ["left-pane", "right-pane"]) {
          const p = box(new RegExp(`^${end}/windscreen/${pane}/frame/`));
          expect(pod.min[1]!).toBeGreaterThan(p.max[1]!);
          expect(p.max[2]! - p.min[2]!).toBeCloseTo(1.255, 2);
          expect(p.max[1]! - p.min[1]!).toBeCloseTo(0.82, 1);
          expect(Math.min(Math.abs(p.min[2]!), Math.abs(p.max[2]!))).toBeLessThan(0.06);
        }
        for (const [k, z] of [[0, 0.82], [1, 1.08]] as const) for (const side of ["left", "right"]) {
          const lamp = box(new RegExp(`^${end}/lamps/${side}-marker-${k}/`));
          expect(Math.abs(lamp.min[2]! + lamp.max[2]!) / 2).toBeCloseTo(z, 2);
          expect((lamp.min[1]! + lamp.max[1]!) / 2).toBeCloseTo(1.655, 2);
        }
      }
    });

    it("rakes the end above a crease at 2.56 m and leans in under the lamps", () => {
      expect(noseX(2.56) - noseX(3.48)).toBeCloseTo(0.64, 2);
      expect(noseX(1.8)).toBe(noseX(2.56));
      expect(noseX(1.8) - noseX(1.5)).toBeCloseTo(0.18, 2);
    });

    it("has a distant model with the hood and no pantograph within 100 triangles", () => {
      const lod = cd150Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      const { json, bin } = parseGlb(lod.toGlb("lod"));
      expect(Math.max(...collectTriangles(json, bin).flatMap((t) => t.p.map((p) => p[1]!)))).toBeCloseTo(4.45, 2);
    });

    it("is centred across, its one-sided shutters inside the handrails' reach", () => {
      const z = tris.flatMap((t) => t.p.map((v) => v![2]!)), hi = z.reduce((m, v) => Math.max(m, v), -9), lo = z.reduce((m, v) => Math.min(m, v), 9);
      expect(hi).toBeCloseTo(-lo, 5);
    });
    it("has no faces lying on one another", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    });
  });

describe("CD 150 liveries after their photographs", () => {
  const paints = (livery: keyof typeof CD150_LIVERIES): string[] => CD150_LIVERIES[livery].bands.map(([, y1, mat]) => `${mat} ${y1}`);
  it("keep the measured paint edges", () => {
    expect(paints("cd150")).toEqual(["green 1.77", "cream 3.7"]);
    expect(paints("cd151")).toEqual(["green 1.77", "cream 3.7"]);
    expect(paints("cdBlue")).toEqual(["navy 1.5", "white 1.8", "skyBlue 3.4", "white 3.7"]);
    expect(paints("zsr350No002")).toEqual(["red 1.77", "pearl 2.56", "red 3.7"]);
    expect(CD150_LIVERIES.cd151Cez.teeth.tris).toHaveLength(12);
  });
  it("show numbers their photographs show", () => {
    expect(Object.values(CD150_LIVERIES).map((l) => l.number)).toEqual(["150 222-8", "151 023-9", "151 019-7", "350 020-4", "350 001-4", "350 002-2", "350 003-0", "350 004-8", "150 226-9"]);
  });
});
