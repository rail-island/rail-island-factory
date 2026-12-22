// The street doors of the buildings that glaze them (generator/entrances.ts,
// docs/models/entrances.md): the game leads its door steps to them.

import { describe, expect, it } from "vitest";
import { BUILDINGS, VILLAGE_DESIGNS, withLodFacts } from "../generator/generate";
import { exportMeta } from "../generator/catalog";
import { resolveParams, type ParamValues, type ProceduralDesign } from "../generator/design";
import { ENTRANCE_RULES, entranceSet, entrancesOf, type EntranceSet } from "../generator/entrances";

const short = (d: ProceduralDesign): string => d.id.replace(/^proc-building-/, "");
const ruled = [...BUILDINGS, ...VILLAGE_DESIGNS].filter((d) => ENTRANCE_RULES[short(d)]);

/** The doors the export gives a combination: its variant's, else the default's. */
function exported(set: EntranceSet, design: ProceduralDesign, values: ParamValues) {
  const all = resolveParams(design.params ?? [], values);
  return set.variants?.find((v) => {
    const moved = Object.keys(set.variants!.reduce((o, x) => ({ ...o, ...x.params }), {}));
    const want = resolveParams(design.params ?? [], v.params);
    return moved.every((name) => want[name] === all[name]);
  })?.doors ?? set.default;
}

describe("a building's street doors", () => {
  it("has a rule for existing designs only", () => {
    expect(ruled.map(short).sort()).toEqual(Object.keys(ENTRANCE_RULES).sort());
  });

  it.each(ruled.map((d) => [short(d), d] as const))("%s: a walk-in door in the front, in every combination", (_id, design) => {
    const set = entranceSet(design)!;
    const specs = design.params ?? [];
    // every value of every parameter, each against a different mix of the others
    const n = Math.max(1, ...specs.map((p) => p.values.length)) * 3;
    for (let i = 0; i < n; i++) {
      const values = Object.fromEntries(specs.map((p, k) => [p.name, p.values[(i * (k + 1) + Math.floor(i / 3)) % p.values.length]!.value]));
      const doors = entrancesOf(design, ENTRANCE_RULES[short(design)]!, values);
      expect(exported(set, design, values), JSON.stringify(values)).toEqual(doors);
      for (const d of doors) {
        expect(d.x1 - d.x0).toBeGreaterThan(0.9);
        expect(d.x1 - d.x0).toBeLessThan(5);
        expect(d.sill).toBeGreaterThanOrEqual(0);
        expect(d.sill).toBeLessThan(1.2);
        expect(d.z).toBeGreaterThan(0);
      }
    }
  });

  it("follows the facade: a wider house has its door elsewhere", () => {
    const shop = entranceSet(ruled.find((d) => short(d) === "comm-corner-shop")!)!;
    expect(shop.default).toHaveLength(1);
    expect(shop.variants!.map((v) => v.params)).toEqual([{ width: "broad" }]);
    expect(shop.variants![0]!.doors[0]!.x0).toBeLessThan(shop.default[0]!.x0);
  });

  it("is written into the meta entry, and only where there is a rule", () => {
    const other = BUILDINGS.find((d) => short(d) === "commercial-brick")!;
    const { buildings } = withLodFacts(exportMeta([ruled[0]!, other]), "buildings");
    expect(buildings[0]!.entrances).toEqual(entranceSet(ruled[0]!));
    expect(buildings[1]!.entrances).toBeUndefined();
  });
});
