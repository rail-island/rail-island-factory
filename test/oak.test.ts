import { describe, expect, it } from "vitest";
import { paramCombinations, type ParamValues } from "../generator/design";
import { OAK_PARAMS, oakOptions, oakParts } from "../generator/oak";
import type { Geo } from "../generator/treeGeo";
import { treeOak, treeOakLow, treeOakCoarse, TREES } from "../generator/trees";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { bundleDesign } from "../generator/jsModel";
import { ALL_VARIANTS, sample } from "./catalogCache";
import { parseGlb, collectTriangles } from "../generator/glbTriangles";

const variants = paramCombinations(OAK_PARAMS);
// every seed at its defaults and the fixed sample of the rest (every one with
// TEST_ALL_VARIANTS=1): the whole list alone took five minutes of `pnpm test`
const atDefaults = (p: ParamValues) => OAK_PARAMS.every((s) => s.name === "seed" || p[s.name] === s.default);
const checked = ALL_VARIANTS ? variants : [...new Set([...variants.filter(atDefaults), ...sample(variants)])];

describe("reference oak", () => {
  it.each(checked)("keeps %j in budget, grounded, deterministic and free of flicker at all levels", (p) => {
    let lowBox: ReturnType<typeof glbStats> | undefined;
    for (const [build, budget] of [[treeOak, 1300], [treeOakLow, 218], [treeOakCoarse, 20]] as const) {
      const glb = build(p).toGlb("oak"), stats = glbStats(glb);
      expect(stats.triangles).toBeLessThanOrEqual(budget);
      expect(stats.materials).toBe(2);
      expect(stats.primitives).toBe(2);
      expect(stats.min[1]).toBe(0);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(build(p).toGlb("oak")).toEqual(glb);
      // one expect per level: an expect per triangle cost most of the test's time
      const { json, bin } = parseGlb(glb);
      const bad = collectTriangles(json, bin).filter((tri) => !tri.p.flat().every(Number.isFinite) || tri.n.some((n) => Math.abs(Math.hypot(...n) - 1) > 1e-5));
      expect(bad).toHaveLength(0);
      // the far levels are one size; the full tree's cards reach past the leaves on them
      if (build === treeOak) continue;
      lowBox ??= stats;
      for (let k = 0; k < 3; k++) {
        expect(stats.min[k]).toBeCloseTo(lowBox.min[k]!, 5);
        expect(stats.max[k]).toBeCloseTo(lowBox.max[k]!, 5);
      }
    }
  });

  it("offers five numbered seeds while preserving the two previously saved variants", () => {
    expect(OAK_PARAMS[0]!.values.map((v) => [v.value, v.title])).toEqual(["1", "2", "3", "4", "5"].map((s) => [s, s]));
    for (const [old, seed] of [["7", "1"], ["19", "2"]]) {
      // every level reads the seed through oakOptions, so the cheap levels prove the alias
      for (const build of [treeOak, treeOakLow, treeOakCoarse])
        expect(build({ seed: old! }).toGlb("oak")).toEqual(build({ seed: seed! }).toGlb("oak"));
    }
    const positions = OAK_PARAMS[0]!.values.map(({value}) => JSON.stringify(treeOak({ seed: value }).positions()));
    expect(new Set(positions).size).toBe(5);
  });

  it("hangs twenty leaf cards on each of its thirteen clumps, with an airy option of sixteen", () => {
    const full = oakParts("high"), airy = oakParts("high", oakOptions({ foliage: "airy" }));
    expect(full.foliage.reduce((n, g) => n + g.count / 6, 0)).toBe(13 * 20);
    expect(airy.foliage.reduce((n, g) => n + g.count / 6, 0)).toBe(13 * 16);
    expect(oakParts("low").foliage.length).toBeLessThanOrEqual(6);
    expect(treeOak().triangleCount()).toBe(898);
    expect(full.ribbons).toBe(true);
  });

  // Regression: low-detail limbs stopped short of floating clumps.
  it("runs every low limb into a foliage mass", () => {
    const corners = (g: Geo) => Array.from({ length: g.count }, (_, i) => [g.x(i), g.y(i), g.z(i)] as const);
    for (const { value: seed } of OAK_PARAMS[0]!.values) {
      const low = oakParts("low", oakOptions({ seed }));
      const boxes = low.foliage.map((g) => g.box()!);
      const inside = (p: readonly number[]) => boxes.some((b) => [0, 1, 2].every((k) => p[k]! >= b.min[k]! && p[k]! <= b.max[k]!));
      for (const branch of low.trunk.slice(1)) expect(corners(branch).some(inside), `low seed ${seed}`).toBe(true);
    }
  });

  it("makes every control effective and keeps the trunk foot at the origin", () => {
    const base = treeOak().positions();
    for (const p of [{ seed: "19" }, { height: "tall" }, { canopy: "compact" }, { branches: "upright" }, { foliage: "airy" }] as ParamValues[]) {
      expect(treeOak(p).positions()).not.toEqual(base);
    }
    for (const level of ["high", "low", "coarse"] as const) {
      const foot = oakParts(level).trunk[0]!;
      const bottom = Array.from({ length: foot.count }, (_, i) => i).filter((i) => foot.y(i) === 0);
      expect(Math.min(...bottom.map((i) => foot.x(i)))).toBeLessThan(0);
      expect(Math.max(...bottom.map((i) => foot.x(i)))).toBeGreaterThan(0);
    }
  });

  it("exports the parameterized oak as two merged meshes matching the generator", async () => {
    const THREE = await import("three");
    const design = TREES.find((d) => d.id === "proc-tree-oak")!;
    const source = await bundleDesign(design, "trees.ts");
    const mod = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
    for (const p of checked) {
      const group = mod.default(THREE, p);
      const meshes: import("three").Mesh[] = [];
      group.traverse((o: import("three").Object3D) => { if ((o as import("three").Mesh).isMesh) meshes.push(o as import("three").Mesh); });
      expect(meshes).toHaveLength(2);
      expect(meshes.reduce((n, m) => n + m.geometry.getAttribute("position").count / 3, 0)).toBe(treeOak(p).triangleCount());
      const leaves = meshes.find((m) => m.name === "foliage")!;
      expect((leaves.material as import("three").Material).side).toBe(THREE.DoubleSide);
    }
  });
});
