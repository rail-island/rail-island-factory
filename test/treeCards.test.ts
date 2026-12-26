// The trees' leaf cards (generator/treeCards.ts, treeTwigs.ts, docs/models/leaf-cards.md): the
// cards of every species with leaves, the twigs on them, the standalone module, and the
// site's preview of both.

import { beforeAll, describe, expect, it } from "vitest";
import { Group, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { CARD_SPECIES, treeCards } from "../generator/treeCards";
import { bundleTreeCards, cardFields } from "../generator/treeCardsExport";
import { TWIG_NAMES, twigPicture } from "../generator/treeTwigs";
import { bundleDesign } from "../generator/jsModel";
import { SPECIES, TREES, treeModelOf, treeOptions, treeParts } from "../generator/trees";
import { previewLod } from "../src/catalogQuery";
import { leafCardTree, rasterTwig, type TreeCardsModule } from "../src/leafCardTree";
import { buildPreview, type JsModule } from "../src/modelModule";

const SEEDS = ["1", "2", "3", "4", "5"];
const valuesOf = (species: (typeof SPECIES)[number], seed: string) => ({ ...treeModelOf(species).params, seed });
const topOf = (pos: readonly number[]) => pos.reduce((m, v, i) => (i % 3 === 1 ? Math.max(m, v) : m), -Infinity);
const heightOf = (species: (typeof SPECIES)[number], values: Record<string, string>) => {
  const parts = treeParts(species, "high", treeOptions(species, values));
  return Math.max(...[...parts.trunk, ...parts.foliage].map((g) => topOf(g.pos)));
};

describe("the leaf cards", () => {
  it("dress every species but the dead tree", () => {
    expect(SPECIES.filter((s) => !CARD_SPECIES.includes(s))).toEqual(["deadtree"]);
    expect(treeCards("deadtree")).toBeNull();
    expect(TREES.filter((d) => !cardFields(d.id).leafCards).map((d) => d.id)).toEqual(["proc-tree-deadtree"]);
  });

  it.each(CARD_SPECIES)("%s: as tall as the solid tree in fewer triangles, off the ground, in five shapes", (species) => {
    const shapes = new Set<string>();
    for (const seed of SEEDS) {
      const values = valuesOf(species, seed), cards = treeCards(species, values)!, { position, normal, uv, color } = cards.foliage;
      const solid = treeParts(species, "high", treeOptions(species, values)), corners = position.length / 3;
      expect([normal.length, color.length, uv.length]).toEqual([corners * 3, corners * 3, corners * 2]);
      expect([...position, ...normal, ...color, ...cards.solids.position, ...cards.solids.color].every(Number.isFinite)).toBe(true);
      expect(uv.every((v) => v >= 0 && v <= 1)).toBe(true);
      for (let i = 0; i < normal.length; i += 3) expect(Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!)).toBeCloseTo(1, 5);
      expect((corners + cards.solids.position.length / 3) / 3).toBeLessThan(solid.foliage.reduce((n, g) => n + g.count / 3, 0));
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
    // the crown changes the orchard tree's leaves and fruit, never its shape
    const [fruit, blossom, leaves] = ["fruit", "blossom", "leaves"].map((crown) => treeCards("orchard", { crown })!);
    expect(fruit!.solids.position.length).toBeGreaterThan(0);
    expect(blossom!.solids.position.length + leaves!.solids.position.length).toBe(0);
    expect(blossom!.foliage.position).toEqual(leaves!.foliage.position);
    expect(blossom!.foliage.color).not.toEqual(leaves!.foliage.color);
  });

  it("winds the apples outward, for the trunk's single-sided material", () => {
    const { position: p, normal: n } = treeCards("orchard", { seed: "2" })!.solids;
    for (let i = 0; i < p.length; i += 9) {
      const [a, b] = [3, 6].map((k) => [0, 1, 2].map((j) => p[i + k + j]! - p[i + j]!)) as [number[], number[]];
      const face = [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
      expect(face.reduce((s, v, j) => s + v * (n[i + j]! + n[i + 3 + j]! + n[i + 6 + j]!), 0)).toBeGreaterThan(0);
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

  it("swaps the foliage for textured cards over the design's own trunk", async () => {
    const solid = await full("proc-tree-orchard"), trunk = meshes(solid).find((m) => (m.material as MeshStandardMaterial).name === "trunk")!;
    const tree = leafCardTree(solid, module, "proc-tree-orchard", {}), all = meshes(tree);
    expect(all).toHaveLength(3); // the trunk, the cards, the apples
    expect(all[0]).toBe(trunk);
    expect((all[1]!.material as MeshStandardMaterial).map).not.toBeNull();
    expect(all[2]!.material).toBe(trunk.material);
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

  it("is offered only where the record has it", () => {
    expect(previewLod({ leafCards: true }, "cards")).toBe("cards");
    expect(previewLod({}, "cards")).toBe(false);
  });
});
