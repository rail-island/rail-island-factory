// The road types' choices and cross-sections (generator/sets/roadType.ts).
import { describe, expect, it } from "vitest";
import { KINDS, LEGACY, TYPE_META, allSpecs, crossSection, isValidSpec } from "../generator/sets/roadType.ts";
import { setDef } from "../generator/sets/registry.ts";

const name = (s: { kind: string; width: string; surface: string; tram: boolean }): string => `${s.kind} ${s.width} ${s.surface}${s.tram ? " tram" : ""}`;

describe("road types", () => {
  it("lists exactly the valid combinations", () => {
    const all = allSpecs();
    expect(new Set(all.map(name)).size).toBe(all.length);
    for (const s of all) expect(isValidSpec(s), name(s)).toBe(true);
    expect(isValidSpec({ kind: "pedestrian", width: "narrow", surface: "asphalt", tram: false })).toBe(false);
    expect(isValidSpec({ kind: "track", width: "narrow", surface: "gravel", tram: true })).toBe(false);
    expect(isValidSpec({ kind: "tramway", width: "wide", surface: "gravel", tram: false })).toBe(false);
    expect(isValidSpec({ kind: "road", width: "compactWide", surface: "asphalt", tram: false })).toBe(false);
  });

  it("gives every shipped id one of them, at the width saved maps were built with", () => {
    const ids = setDef("roadType").types.map((t) => t.id);
    expect(Object.keys(TYPE_META)).toEqual(ids);
    for (const id of ids) {
      expect(isValidSpec(LEGACY[id]!), id).toBe(true);
      expect(TYPE_META[id]!.width, id).toBe(/^(wide|tram_double)/.test(id) ? 16 : 8);
    }
  });

  it("builds each width of the spec, a compact one exactly as wide as the old road", () => {
    const width = (kind: "street" | "pedestrian", w: "compactNarrow" | "narrow" | "compactWide" | "wide"): number =>
      crossSection({ kind, width: w, surface: "paved", tram: false }).width;
    for (const kind of ["street", "pedestrian"] as const) expect((["compactNarrow", "narrow", "compactWide", "wide"] as const).map((w) => width(kind, w))).toEqual([8, 12, 16, 20]);
    expect(crossSection({ kind: "boulevard", width: "wide", surface: "asphalt", tram: false }).width).toBe(28);
  });

  for (const s of allSpecs()) {
    it(`${name(s)}: its parts fit its width, and what drives on it stays on the carriageway`, () => {
      const t = crossSection(s);
      const edge = t.width / 2 - t.shoulder.width;
      const middle = t.median ? t.median.width / 2 : 0;
      expect(edge - middle).toBeGreaterThan(2.5);
      if (t.laneOffset) {
        expect(t.laneOffset - 1.7).toBeGreaterThan(t.median ? middle : 0);
        expect(t.laneOffset + 1.7).toBeLessThan(edge);
      }
      for (const z of t.tramTracks) expect(Math.abs(z) + 1.7).toBeLessThan(t.median ? middle : edge);
      expect(t.tramTracks.length > 0).toBe(s.tram);
      expect(t.corridorHalf).toBeGreaterThan(t.requiredHalf);
      // white lines are asphalt's alone, a sidewalk is raised behind a kerb
      if (s.surface !== "asphalt") expect([t.centerLine, t.edgeLine, t.crossings]).toEqual([null, null, false]);
      expect(t.shoulder.kerb !== null).toBe(t.shoulder.rise > 0);
    });
  }

  it("names every choice it offers", () => {
    const ids = new Set(setDef("roadType").options!.map((o) => o.id));
    for (const [kind, k] of Object.entries(KINDS)) {
      expect(ids.has(`kind_${kind}`)).toBe(true);
      for (const w of k.widths) expect(ids.has(`width_${w}`)).toBe(true);
      for (const v of k.surfaces) expect(ids.has(`surface_${v}`)).toBe(true);
    }
  });
});
