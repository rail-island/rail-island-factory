// The parameters each design's LOD depends on (generator/lodParams.ts,
// docs/models/lod.md "Shared LODs"): stated for every design the game's meta files
// list, and true of the LOD. The whole catalog's check is test/lodParamsSweep.test.ts.

import { describe, expect, it } from "vitest";
import { ALL_VEHICLES, BUILDINGS, DESIGNS, PROP_DESIGNS, VILLAGE_DESIGNS } from "../generator/generate";
import { deriveLodParams, lodParamsMismatch, lodParamsOf, lodParamsTable, lodSelection } from "../generator/lodParams";
import type { ParamSpec } from "../generator/design";

const META_DESIGNS = [...BUILDINGS, ...VILLAGE_DESIGNS, ...ALL_VEHICLES, ...PROP_DESIGNS];

describe("the LOD parameters table", () => {
  it("states every parametric design the meta files list, and nothing else", () => {
    const table = lodParamsTable();
    const parametric = META_DESIGNS.filter((d) => d.params?.length).map((d) => d.id).sort();
    expect(Object.keys(table).sort()).toEqual(parametric);
  });

  it("lists only the design's own parameters, in their order, the finish parameters always among them", () => {
    for (const d of META_DESIGNS) {
      if (!d.params?.length) continue;
      const listed = lodParamsTable()[d.id]!;
      const names = d.params.map((p) => p.name);
      expect(listed, d.id).toEqual(names.filter((n) => listed.includes(n)));
      for (const f of d.finishParams ?? []) expect(listed, `${d.id}: finish ${f}`).toContain(f);
    }
  });

  it("throws for a parametric design the table does not state", () => {
    const d = DESIGNS.get("proc-building-castle")!;
    expect(() => lodParamsOf({ ...d, id: "proc-building-no-such-design" })).toThrow(/pnpm lod:params/);
    expect(lodParamsOf({ ...d, params: [] })).toEqual([]);
  });
});

describe("a LOD selection", () => {
  const specs: ParamSpec[] = [
    { name: "size", title: "Size", default: "s", values: [{ value: "s", title: "S" }, { value: "l", title: "L" }] },
    { name: "door", title: "Door", default: "a", values: [{ value: "a", title: "A" }, { value: "b", title: "B" }] },
  ];

  it("puts every parameter outside the list back at its default", () => {
    expect(lodSelection(specs, { size: "l", door: "b" }, ["size"])).toEqual({ size: "l", door: "a" });
    expect(lodSelection(specs, { size: "l", door: "b" }, [])).toEqual({ size: "s", door: "a" });
  });
});

// A fixed handful the quick suite checks against the LOD itself: buildings whose
// party walls and entrances share a LOD, the castle, a vehicle and a village house.
const SAMPLE = [
  "proc-building-commercial-brick",
  "proc-building-sky-glass-office",
  "proc-building-castle",
  "proc-building-village-timber-cottage",
  "proc-vehicle-cd-163",
];

describe("the stated LOD parameters of a sample of designs", () => {
  for (const id of SAMPLE) {
    it(`hold for ${id}: a variant's LOD is its LOD selection's`, () => {
      const d = DESIGNS.get(id)!;
      expect(d, id).toBeDefined();
      expect(lodParamsMismatch(d, lodParamsOf(d))).toBeNull();
    });
  }

  it("leave out what the LOD does not show: a commercial house's party walls", () => {
    const d = DESIGNS.get("proc-building-commercial-brick")!;
    const listed = lodParamsOf(d);
    expect(listed.some((n) => n.startsWith("party"))).toBe(false);
    // and a list missing a parameter that shows fails the check
    const shown = listed.find((n) => !(d.finishParams ?? []).includes(n));
    if (shown) expect(lodParamsMismatch(d, listed.filter((n) => n !== shown))).not.toBeNull();
  });

  it("are what the derivation finds", () => {
    const d = DESIGNS.get("proc-building-commercial-brick")!;
    expect(deriveLodParams(d)).toEqual(lodParamsOf(d));
  });
});
