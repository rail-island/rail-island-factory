// Every tree species on the tree kit (generator/treeKit.ts): every seed at every
// level within its budgets, grounded, deterministic, free of flicker and the same
// size; low masses held by wood; the standalone JS. The full tree's leaf cards: treeCards.test.ts.
// The oak's 80 combinations are checked in oak.test.ts. Docs: docs/models/trees.md.
import { describe, expect, it } from "vitest";
import { SPECIES, TREES, treeModelOf, treeOptions, treeParts, type Species } from "../generator/trees";
import { TREE_SEED } from "../generator/treeKit";
import type { Geo } from "../generator/treeGeo";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { bundleDesign } from "../generator/jsModel";
import { parseGlb, collectTriangles } from "../generator/glbTriangles";
import baseline from "./fixtures/tree-baseline.json";

const SEEDS = TREE_SEED.values.map((v) => v.value);
const design = (species: Species) => TREES.find((d) => d.id === treeModelOf(species).id)!;
const ref = baseline as Record<string, { tris: number }>;
const KIT = SPECIES.filter((s) => s !== "oak");

describe.each(KIT)("the kit's %s", (species) => {
  // The shipped coarse allowance stays; low may grow 5%, within the family's 300.
  const budgets = {
    high: 1300, low: Math.min(300, Math.floor(ref[`${species}:low`]!.tris * 1.05)),
    coarse: ref[`${species}:coarse`]!.tris,
  };
  const values = (seed: string) => ({ ...treeModelOf(species).params, seed });

  it.each(SEEDS)("keeps seed %s in budget, grounded, deterministic and free of flicker at all levels", (seed) => {
    const d = design(species);
    let lowBox: ReturnType<typeof glbStats> | undefined;
    for (const [build, budget] of [[d.build, budgets.high], [d.buildLod, budgets.low], [d.buildCoarse!, budgets.coarse]] as const) {
      const glb = build(values(seed)).toGlb(species), stats = glbStats(glb);
      expect(stats.triangles).toBeLessThanOrEqual(budget);
      expect(stats.materials).toBe(2);
      expect(stats.primitives).toBe(2);
      expect(stats.min[1]).toBeCloseTo(0, 6);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(build(values(seed)).toGlb(species)).toEqual(glb);
      // the far levels are one size, the full tree's leaves theirs (trees.test.ts)
      if (build === d.buildLod) lowBox = stats;
      for (let k = 0; lowBox && k < 3; k++) {
        expect(stats.min[k]).toBeCloseTo(lowBox.min[k]!, 4);
        expect(stats.max[k]).toBeCloseTo(lowBox.max[k]!, 4);
      }
      // one expect per level: an expect per triangle cost most of the test's time
      const { json, bin } = parseGlb(glb);
      const bad = collectTriangles(json, bin).filter((tri) => !tri.p.flat().every(Number.isFinite) || tri.n.some((n) => Math.abs(Math.hypot(...n) - 1) > 1e-5));
      expect(bad).toHaveLength(0);
    }
  });

  it("draws five different trees, one per seed", () => {
    const shapes = SEEDS.map((seed) => JSON.stringify(design(species).build(values(seed)).positions()));
    expect(new Set(shapes).size).toBe(5);
  });

  // The palm's low fronds are ribbons and the dead tree has no leaves: no masses.
  const massed = species !== "palm" && species !== "deadtree";
  it.runIf(massed)("holds every low mass on wood", () => {
    const corners = (g: Geo) => Array.from({ length: g.count }, (_, i) => [g.x(i), g.y(i), g.z(i)] as const);
    for (const seed of SEEDS) {
      const low = treeParts(species, "low", treeOptions(species, { seed }));
      const boxes = low.foliage.filter((g) => (g.count / 3) % 4 === 0).map((g) => g.box()!);
      const within = (b: { min: number[]; max: number[] }) => (p: readonly number[]) => [0, 1, 2].every((k) => p[k]! >= b.min[k]! && p[k]! <= b.max[k]!);
      // Points spread over every face: a long trunk face can cross a mass between its corners.
      const samples = (g: Geo) => corners(g).flatMap((_, i, all) => i % 3 ? [] : [0, 0.25, 0.5, 0.75, 1].flatMap((u) => [0, 0.5, 1].map((v) =>
        [0, 1, 2].map((k) => all[i]![k]! + (all[i + 1]![k]! - all[i]![k]!) * u + (all[i + 2]![k]! - all[i + 1]![k]!) * u * v))));
      // Every limb ends in a mass, and every mass holds wood: nothing floats.
      for (const wood of low.trunk.slice(1)) expect(boxes.some((b) => samples(wood).some(within(b))), `low limb, seed ${seed}`).toBe(true);
      // A mass may instead rest in another supported mass (the bush's top on its mound).
      const held = boxes.map((b) => low.trunk.some((wood) => samples(wood).some(within(b))));
      const overlap = (a: typeof boxes[0], b: typeof boxes[0]) => [0, 1, 2].every((k) => a.min[k]! <= b.max[k]! && b.min[k]! <= a.max[k]!);
      for (let pass = 0; pass < boxes.length; pass++)
        boxes.forEach((b, i) => { held[i] ||= boxes.some((o, j) => held[j] && j !== i && overlap(b, o)); });
      expect(held.every(Boolean), `low mass, seed ${seed}`).toBe(true);
    }
  });

  it("exports the seeded tree as two merged meshes matching the generator", async () => {
    const THREE = await import("three");
    const source = await bundleDesign(design(species), "trees.ts");
    const mod = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
    expect(mod.buildMax).toBeUndefined();
    for (const seed of SEEDS) {
      const group = mod.default(THREE, { seed });
      const meshes: import("three").Mesh[] = [];
      group.traverse((o: import("three").Object3D) => { if ((o as import("three").Mesh).isMesh) meshes.push(o as import("three").Mesh); });
      expect(meshes).toHaveLength(2);
      const want = design(species).build({ seed }).triangleCount();
      expect(meshes.reduce((n, m) => n + m.geometry.getAttribute("position").count / 3, 0)).toBe(want);
    }
  }, 60_000);
});

describe("the redrawn species' own marks", () => {
  it("marks the birch's and aspen's bark at full detail, just off the trunk", () => {
    for (const species of ["birch", "aspen"] as const)
      for (const seed of SEEDS) {
        const { trunk } = treeParts(species, "high", treeOptions(species, { seed }));
        const stem = trunk[0]!, dashes = trunk[trunk.length - 1]!;
        expect(dashes.count / 6).toBeGreaterThanOrEqual(12);
        expect(Math.max(...dashes.col!)).toBeLessThan(0.1);
        const box = stem.box()!;
        for (let i = 0; i < dashes.count; i++) {
          expect(dashes.y(i)).toBeGreaterThan(0);
          for (const [v, k] of [[dashes.x(i), 0], [dashes.z(i), 2]] as const) {
            expect(v).toBeGreaterThan(box.min[k]! - 0.05);
            expect(v).toBeLessThan(box.max[k]! + 0.05);
          }
        }
      }
  });

  // The five palms once differed only by a turn and a little jitter.
  it("grows five palms of different habits, each with coconuts in sight", () => {
    const palms = SEEDS.map((seed) => treeParts("palm", "high", treeOptions("palm", { seed })).trunk);
    const tips = palms.map(([stem]) => {
      const top = stem!.box()!.max[1];
      const ring = Array.from({ length: stem!.count }, (_, i) => [stem!.x(i), stem!.y(i), stem!.z(i)]).filter((p) => p[1]! > top - 0.3);
      return { height: top, lean: Math.hypot(...[0, 2].map((k) => ring.reduce((n, p) => n + p[k]!, 0) / ring.length)) };
    });
    const heights = tips.map((t) => t.height), leans = tips.map((t) => t.lean);
    expect(Math.max(...heights) / Math.min(...heights)).toBeGreaterThan(1.5);
    expect(Math.max(...leans)).toBeGreaterThan(2);
    expect(Math.min(...leans)).toBeLessThan(0.6);
    for (const trunk of palms) {
      const nuts = trunk.slice(2);
      expect(nuts.length).toBeGreaterThanOrEqual(3);
      // golden, not bark: far more red than blue
      for (const n of nuts) expect(n.box()!.max[1] - n.box()!.min[1]).toBeGreaterThan(0.4);
      for (const n of nuts) expect(n.col![0]! / n.col![2]!).toBeGreaterThan(1.5);
    }
  });

  it("dresses the orchard tree in apples, blossom or leaves without changing its shape", () => {
    const parts = (crown: string, seed = "1") => treeParts("orchard", "high", treeOptions("orchard", { crown, seed }));
    expect(treeOptions("orchard")).toEqual(treeOptions("orchard", { crown: "fruit" }));
    for (const seed of SEEDS) {
      const [fruit, leaves] = [parts("fruit", seed), parts("leaves", seed)];
      // the apples are the last of the wood's material: four of eight faces a clump, each touching a card
      expect(fruit.trunk).toHaveLength(leaves.trunk.length + 1);
      const apples = fruit.trunk.at(-1)!, cards = fruit.foliage[0]!;
      expect(apples.count).toBe(9 * 4 * 24);
      for (let i = 0; i < apples.count; i += 24) {
        const c = [0, 1, 2].map((k) => Array.from({ length: 24 }, (_, j) => apples.pos[(i + j) * 3 + k]!).reduce((n, v) => n + v, 0) / 24);
        expect(cards.pos.some((_, j) => j % 3 === 0 && Math.hypot(cards.pos[j]! - c[0]!, cards.pos[j + 1]! - c[1]!, cards.pos[j + 2]! - c[2]!) < 0.6)).toBe(true);
      }
    }
    const blossom = parts("blossom"), leaves = parts("leaves");
    expect(blossom.trunk).toHaveLength(leaves.trunk.length);
    expect(blossom.foliage.map((g) => g.pos)).toEqual(leaves.foliage.map((g) => g.pos));
    expect(blossom.foliage.map((g) => g.col)).not.toEqual(leaves.foliage.map((g) => g.col));
    expect(() => treeOptions("orchard", { crown: "pears" })).toThrow();
  });
});
