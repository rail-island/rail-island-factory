// A vehicle's distant model is paint, a few dark masses and the one LOD glass
// (docs/models/lod.md). The catalog sweep checks a family's first design; this
// checks every vehicle, over an even sample of its combinations.
import { expect, it } from "vitest";
import { ALL_VEHICLES } from "../generator/generate";
import { buildLodModel } from "../generator/lodModel";
import { LOD_GLASS } from "../generator/lodKit";
import { paramCombinations } from "../generator/design";

const DETAIL = /glass|window|rubber|tyre|lamp|logo|badge|number/i;
/** The most combinations of one vehicle to build. */
const MOST = 12;

it("draws no detail material on any vehicle's LOD", () => {
  const found = new Set<string>();
  for (const d of ALL_VEHICLES) {
    const all = paramCombinations(d.params);
    const step = Math.max(1, all.length / MOST);
    for (let i = 0; i < all.length; i += step) {
      const model = buildLodModel(d, all[Math.floor(i)]!) as unknown as { groups: Map<string, { pos: number[] }> };
      for (const [mat, g] of model.groups) if (g.pos.length && mat !== LOD_GLASS && DETAIL.test(mat)) found.add(`${d.id}: ${mat}`);
    }
  }
  expect([...found]).toEqual([]);
});
