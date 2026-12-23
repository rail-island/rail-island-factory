// Every tree species on the tree kit (generator/treeKit.ts): every seed at every
// level within its budgets, grounded, deterministic, free of flicker and the same
// size; leaves rooted in their clumps, low masses held by wood; the standalone JS.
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

// Redrawn with leaves over every clump: the 2,000 triangles of a new tree at full detail.
const REDRAWN = ["birch", "aspen", "hazel", "orchard", "scotspine", "willow"];

describe.each(KIT)("the kit's %s", (species) => {
  // The shipped full and coarse allowances stay; low may grow 5%, within the family's 300.
  const budgets = {
    high: REDRAWN.includes(species) ? 2000 : ref[`${species}:high`]!.tris, low: Math.min(300, Math.floor(ref[`${species}:low`]!.tris * 1.05)),
    coarse: ref[`${species}:coarse`]!.tris, max: 10000,
  };
  const values = (seed: string) => ({ ...treeModelOf(species).params, seed });

  it.each(SEEDS)("keeps seed %s in budget, grounded, deterministic and free of flicker at all levels", (seed) => {
    const d = design(species);
    let highBox: ReturnType<typeof glbStats> | undefined;
    for (const [build, budget] of [[d.build, budgets.high], [d.buildLod, budgets.low], [d.buildCoarse!, budgets.coarse], [d.buildMax!, budgets.max]] as const) {
      const glb = build(values(seed)).toGlb(species), stats = glbStats(glb);
      expect(stats.triangles).toBeLessThanOrEqual(budget);
      expect(stats.materials).toBe(2);
      expect(stats.primitives).toBe(2);
      expect(stats.min[1]).toBeCloseTo(0, 6);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(build(values(seed)).toGlb(species)).toEqual(glb);
      if (!highBox) highBox = stats;
      for (let k = 0; k < 3; k++) {
        expect(stats.min[k]).toBeCloseTo(highBox.min[k]!, 4);
        expect(stats.max[k]).toBeCloseTo(highBox.max[k]!, 4);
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

  // The palm's leaflets hang from fronds and the dead tree has none: no clumps, no
  // masses. The whorled conifers carry needle sprays instead of clumps.
  const sprayed = ["pine", "spruce", "larch", "autumnlarch"].includes(species);
  const massed = species !== "palm" && species !== "deadtree";
  it.runIf(sprayed)("draws its needles as closed spray volumes", () => {
    for (const seed of SEEDS)
      for (const level of ["high", "max"] as const) {
        const { foliage } = treeParts(species, level, treeOptions(species, { seed }));
        expect(foliage.length).toBeGreaterThan(20);
        for (const g of foliage) {
          const key = (i: number) => [g.x(i), g.y(i), g.z(i)].map((n) => Math.round(n * 1e5)).join(",");
          const edges = new Map<string, number>();
          for (let i = 0; i < g.count; i += 3)
            for (const [a, b] of [[i, i + 1], [i + 1, i + 2], [i + 2, i]] as const) {
              const ka = key(a), kb = key(b), id = ka < kb ? `${ka}/${kb}` : `${kb}/${ka}`;
              edges.set(id, (edges.get(id) ?? 0) + 1);
            }
          expect([...edges.values()].every((n) => n === 2), `${level} seed ${seed}`).toBe(true);
        }
      }
  });

  it.runIf(massed)("roots every leaf in a clump core and holds every low mass on wood", () => {
    const corners = (g: Geo) => Array.from({ length: g.count }, (_, i) => [g.x(i), g.y(i), g.z(i)] as const);
    for (const seed of SEEDS) {
      for (const level of sprayed ? [] : ["high", "max"] as const) {
        const { foliage } = treeParts(species, level, treeOptions(species, { seed }));
        const cores = foliage.filter((g) => g.count === 60).map((g) => {
          const pts = corners(g), c = [0, 1, 2].map((k) => pts.reduce((n, p) => n + p[k]!, 0) / pts.length);
          return { c, r: Math.max(...pts.map((p) => Math.hypot(p[0] - c[0]!, p[1] - c[1]!, p[2] - c[2]!))) };
        });
        expect(cores.length).toBeGreaterThan(0);
        const reach = level === "max" ? 1.15 : 1;
        // (an apple, 8 faces, is checked below)
        for (const leaf of foliage.filter((g) => g.count !== 60 && g.count !== 24)) {
          const base = [leaf.x(0), leaf.y(0), leaf.z(0)];
          const rooted = cores.some(({ c, r }) => Math.hypot(base[0]! - c[0]!, base[1]! - c[1]!, base[2]! - c[2]!) <= r * reach);
          // Willow curtains and a birch's twig tips hang by design: straight under a clump, never beside the crown.
          const hanging = (species === "willow" || species === "birch") && cores.some(({ c, r }) => base[1]! < c[1]! && Math.hypot(base[0]! - c[0]!, base[2]! - c[2]!) <= r * 1.9);
          expect(rooted || hanging, `${level} seed ${seed}`).toBe(true);
        }
      }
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

  it("exports the seeded tree and its Max detail as two merged meshes matching the generator", async () => {
    const THREE = await import("three");
    const source = await bundleDesign(design(species), "trees.ts");
    const mod = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
    expect(mod.maxTriangleBudget).toBe(10000);
    for (const seed of SEEDS) for (const max of [false, true]) {
      const group = max ? mod.buildMax(THREE, { seed }) : mod.default(THREE, { seed });
      const meshes: import("three").Mesh[] = [];
      group.traverse((o: import("three").Object3D) => { if ((o as import("three").Mesh).isMesh) meshes.push(o as import("three").Mesh); });
      expect(meshes).toHaveLength(2);
      const want = (max ? design(species).buildMax! : design(species).build)({ seed }).triangleCount();
      expect(meshes.reduce((n, m) => n + m.geometry.getAttribute("position").count / 3, 0)).toBe(want);
    }
  }, 60_000);
});

describe("the redrawn species' own marks", () => {
  const leafy = ["birch", "aspen", "hazel", "orchard", "scotspine", "willow"] as const;
  // The bare dark cores these crowns once showed: at least twelve tufts of four leaves
  // cover every clump at full detail.
  it.each(leafy)("covers every clump of the %s with leaves", (species) => {
    const { foliage } = treeParts(species, "high", treeOptions(species, { seed: "1" }));
    const cores = foliage.filter((g) => g.count === 60).length, leaves = foliage.filter((g) => g.count === 6).length;
    expect(leaves / cores).toBeGreaterThanOrEqual(12 * 4);
  });

  it("marks the birch's and aspen's bark at full and Max detail, just off the trunk", () => {
    for (const species of ["birch", "aspen"] as const)
      for (const seed of SEEDS)
        for (const level of ["high", "max"] as const) {
          const { trunk } = treeParts(species, level, treeOptions(species, { seed }));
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
    const apples = (p: ReturnType<typeof parts>) => p.foliage.filter((g) => g.count === 24);
    expect(treeOptions("orchard")).toEqual(treeOptions("orchard", { crown: "fruit" }));
    for (const seed of SEEDS) {
      const fruit = parts("fruit", seed), cores = fruit.foliage.filter((g) => g.count === 60).map((g) => g.box()!);
      expect(apples(fruit)).toHaveLength(cores.length * 4);
      // every apple sits among the leaves of a clump: none floats
      for (const a of apples(fruit)) {
        const b = a.box()!, c = [0, 1, 2].map((k) => (b.min[k]! + b.max[k]!) / 2);
        expect(cores.some((q) => Math.hypot(...[0, 1, 2].map((k) => c[k]! - (q.min[k]! + q.max[k]!) / 2)) < (q.max[0] - q.min[0]) * 0.8)).toBe(true);
      }
    }
    const blossom = parts("blossom"), leaves = parts("leaves");
    expect(apples(blossom)).toHaveLength(0);
    expect(blossom.foliage.map((g) => g.pos)).toEqual(leaves.foliage.map((g) => g.pos));
    expect(blossom.foliage.map((g) => g.col)).not.toEqual(leaves.foliage.map((g) => g.col));
    expect(() => treeOptions("orchard", { crown: "pears" })).toThrow();
  });
});
