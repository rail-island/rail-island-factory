// The trees' leaf cards (generator/treeCards.ts, treeTwigs.ts, docs/models/leaf-cards.md): the
// cards of every species with leaves, the twigs on them, the standalone module, the
// thumbnail's leaves and the site's preview.

import { beforeAll, describe, expect, it } from "vitest";
import { Group, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { CARD_SPECIES, treeCards } from "../generator/treeCards";
import { bundleTreeCards, cardFields } from "../generator/treeCardsExport";
import { collectTriangles, parseGlb, triBounds } from "../generator/glbTriangles";
import { leafyGlb } from "../generator/leafyPicture";
import { TWIG_NAMES, twigPicture } from "../generator/treeTwigs";
import { bundleDesign } from "../generator/jsModel";
import { SPECIES, TREES, treeModelOf, treeOptions, treeParts } from "../generator/trees";
import { leafCardTree, rasterTwig, type TreeCardsModule } from "../src/leafCardTree";
import { buildPreview, type JsModule } from "../src/modelModule";

const SEEDS = ["1", "2", "3", "4", "5"];
const valuesOf = (species: (typeof SPECIES)[number], seed: string) => ({ ...treeModelOf(species).params, seed });
const topOf = (pos: readonly number[]) => pos.reduce((m, v, i) => (i % 3 === 1 ? Math.max(m, v) : m), -Infinity);
/** The height of the low tree, whose foliage is one closed mass. */
const heightOf = (species: (typeof SPECIES)[number], values: Record<string, string>) => {
  const parts = treeParts(species, "low", treeOptions(species, values));
  return Math.max(...[...parts.trunk, ...parts.foliage].map((g) => topOf(g.pos)));
};

describe("the leaf cards", () => {
  it("dress every species but the dead tree", () => {
    expect(SPECIES.filter((s) => !CARD_SPECIES.includes(s))).toEqual(["deadtree"]);
    expect(treeCards("deadtree")).toBeNull();
    expect(TREES.filter((d) => !cardFields(d.id).leafCards).map((d) => d.id)).toEqual(["proc-tree-deadtree"]);
  });

  it.each(CARD_SPECIES)("%s: as tall as the low tree, off the ground, in five shapes, and the full tree's own foliage", (species) => {
    const shapes = new Set<string>();
    for (const seed of SEEDS) {
      const values = valuesOf(species, seed), cards = treeCards(species, values)!, { position, normal, uv, color } = cards.foliage;
      const full = treeParts(species, "high", treeOptions(species, values)), corners = position.length / 3;
      // the design draws these very cards, bare
      expect(full.foliage.map((g) => g.pos)).toEqual([position]);
      expect([normal.length, color.length, uv.length]).toEqual([corners * 3, corners * 3, corners * 2]);
      expect([...position, ...normal, ...color].every(Number.isFinite)).toBe(true);
      expect(uv.every((v) => v >= 0 && v <= 1)).toBe(true);
      for (let i = 0; i < normal.length; i += 3) expect(Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!)).toBeCloseTo(1, 5);
      const ratio = topOf(position) / heightOf(species, values);
      expect(ratio).toBeGreaterThan(0.85);
      expect(ratio).toBeLessThan(1.15);
      expect(position.every((v, i) => i % 3 !== 1 || v > 0)).toBe(true);
      expect(treeCards(species, values)).toEqual(cards);
      shapes.add(JSON.stringify(position));
    }
    expect(shapes.size).toBe(5);
  });

  it("follows the design's own parameters", () => {
    const corners = (values: Record<string, string>) => treeCards("oak", values)!.foliage.position;
    expect(topOf(corners({ height: "tall" }))).toBeCloseTo(topOf(corners({})) * 1.15, 5);
    expect(corners({ foliage: "airy" }).length).toBeLessThan(corners({}).length);
    // the crown changes the orchard tree's leaves, never its shape
    const [blossom, leaves] = ["blossom", "leaves"].map((crown) => treeCards("orchard", { crown })!);
    expect(blossom!.foliage.position).toEqual(leaves!.foliage.position);
    expect(blossom!.foliage.color).not.toEqual(leaves!.foliage.color);
  });

  it("winds the apples outward, for the trunk's single-sided material", () => {
    const apples = treeParts("orchard", "high", treeOptions("orchard", { seed: "2" })).trunk.at(-1)!.pos;
    for (let i = 0; i < apples.length; i += 72) {
      const p = apples.slice(i, i + 72), mid = [0, 1, 2].map((k) => p.reduce((n, v, j) => n + (j % 3 === k ? v / 24 : 0), 0));
      for (let t = 0; t < 72; t += 9) {
        const [a, b] = [3, 6].map((k) => [0, 1, 2].map((j) => p[t + k + j]! - p[t + j]!)) as [number[], number[]];
        const face = [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
        expect(face.reduce((s, v, j) => s + v * (p[t + j]! - mid[j]!), 0)).toBeGreaterThan(0);
      }
    }
  });

  it.each(TWIG_NAMES)("draws the %s twig inside its frame", (name) => {
    // a leaf moved twice (its corners are shared) lands outside, and draws hollow
    const { position, color } = twigPicture(name);
    const reach = position.reduce((m, v, i) => (i % 3 === 2 ? m : Math.max(m, Math.abs(v))), 0);
    expect(reach).toBeGreaterThan(0.9);
    expect(reach).toBeLessThanOrEqual(1.001);
    expect(color).toHaveLength(position.length);
  });
});

describe("export/tree-cards.js and its preview", () => {
  let module: TreeCardsModule;
  beforeAll(async () => {
    const text = await bundleTreeCards();
    expect(text).not.toMatch(/\bimport\s*[{*"(]/);
    module = (await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(text).toString("base64")}`)) as TreeCardsModule;
  });

  it("holds the generator's cards and twigs, and names each design's species", () => {
    expect(module.CARD_SPECIES).toEqual(CARD_SPECIES);
    for (const species of CARD_SPECIES) {
      const { id, params } = treeModelOf(species);
      expect(module.speciesOf(id, params)).toBe(species);
      expect(module.treeCards(species, valuesOf(species, "3"))).toEqual(treeCards(species, valuesOf(species, "3")));
    }
    expect(module.treeCards("deadtree")).toBeNull();
    expect(module.treeCards("constructor")).toBeNull();
    expect(module.twigPicture("pine")).toEqual(twigPicture("pine"));
  });

  /** The design's own JS model at full detail, as the site builds it. */
  const full = async (id: string) => {
    const text = await bundleDesign(TREES.find((d) => d.id === id)!, "trees.ts");
    return buildPreview((await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(text).toString("base64")}`)) as JsModule, {});
  };
  const meshes = (o: Object3D) => { const out: Mesh[] = []; o.traverse((m) => { if (m instanceof Mesh) out.push(m); }); return out; };

  it("dresses the bare cards with leaves over the design's own trunk", async () => {
    const bare = await full("proc-tree-orchard"), trunk = meshes(bare).find((m) => (m.material as MeshStandardMaterial).name === "trunk")!;
    const tree = leafCardTree(bare, module, "proc-tree-orchard", {}), all = meshes(tree);
    expect(all).toHaveLength(2); // the wood with its apples, the cards
    expect(all[0]).toBe(trunk);
    expect(tree.userData.lod).toBe(false);
    expect((all[1]!.material as MeshStandardMaterial).map).not.toBeNull();
    const dead = await full("proc-tree-deadtree");
    expect(leafCardTree(dead, module, "proc-tree-deadtree", {})).toBe(dead);
    expect(dead).toBeInstanceOf(Group);
  });

  it("rasterises a twig: partly covered, its empty texels in the leaves' mean colour", () => {
    const size = 64, px = rasterTwig(twigPicture("oak"), size);
    let covered = 0;
    const empty = new Set<string>();
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3]) covered++;
      else empty.add(`${px[i]},${px[i + 1]},${px[i + 2]}`);
    }
    expect(covered / (size * size)).toBeGreaterThan(0.3);
    expect(covered / (size * size)).toBeLessThan(0.95);
    expect(empty.size).toBe(1);
    expect([...empty][0]).not.toBe("0,0,0");
  });
});

describe("a tree's thumbnail", () => {
  it("draws the twig's leaves on every card, inside the card", () => {
    const { json, bin } = parseGlb(leafyGlb("proc-tree-oak", { seed: "2" })!), tris = collectTriangles(json, bin);
    const leaves = tris.filter((t) => t.material === "foliage"), { position } = treeCards("oak", { seed: "2" })!.foliage;
    expect(leaves.length).toBeGreaterThan((position.length / 18) * 50);
    const box = (p: number[], k: number) => [Math.min(...p.filter((_, i) => i % 3 === k)), Math.max(...p.filter((_, i) => i % 3 === k))];
    const points = triBounds(leaves);
    for (let k = 0; k < 3; k++) {
      const [lo, hi] = box(position, k);
      expect(points.min[k]).toBeGreaterThan(lo! - 0.1);
      expect(points.max[k]).toBeLessThan(hi! + 0.1);
    }
    expect(tris.length - leaves.length).toBe(treeParts("oak", "high", treeOptions("oak", { seed: "2" })).trunk.reduce((n, g) => n + g.count / 3, 0));
  });

  it("is a tree's alone, and only one with leaves", () => {
    expect(leafyGlb("proc-tree-deadtree")).toBeNull();
    expect(leafyGlb("proc-woods-mixed")).toBeNull();
    expect(leafyGlb("proc-tree-larch", { season: "autumn" })).not.toEqual(leafyGlb("proc-tree-larch"));
  });
});
