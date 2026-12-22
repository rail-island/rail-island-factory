// The road types' choices and cross-sections (generator/sets/roadType.ts).
import { describe, expect, it } from "vitest";
import { KINDS, LEGACY, TYPE_META, allSpecs, crossSection, isValidSpec } from "../generator/sets/roadType.ts";
import { setDef } from "../generator/sets/registry.ts";

const name = (s: { kind: string; width: string; sidewalk?: string; surface: string; tram: boolean }): string => `${s.kind} ${s.width} ${s.sidewalk ?? "-"} ${s.surface}${s.tram ? " tram" : ""}`;

describe("road types", () => {
  it("lists exactly the valid combinations", () => {
    const all = allSpecs();
    expect(new Set(all.map(name)).size).toBe(all.length);
    for (const s of all) expect(isValidSpec(s), name(s)).toBe(true);
    expect(isValidSpec({ kind: "pedestrian", width: "narrow", surface: "asphalt", tram: false })).toBe(false);
    expect(isValidSpec({ kind: "track", width: "narrow", surface: "gravel", tram: true })).toBe(false);
    expect(isValidSpec({ kind: "tramway", width: "wide", surface: "gravel", tram: false })).toBe(false);
    // a sidewalk size on every kind that has sidewalks, and only there
    expect(isValidSpec({ kind: "road", width: "wide", sidewalk: "normal", surface: "asphalt", tram: false })).toBe(false);
    expect(isValidSpec({ kind: "street", width: "wide", surface: "asphalt", tram: false })).toBe(false);
  });

  it("gives every shipped id one of them, at the width saved maps were built with", () => {
    const ids = setDef("roadType").types.map((t) => t.id);
    expect(Object.keys(TYPE_META)).toEqual(ids);
    for (const id of ids) {
      expect(isValidSpec(LEGACY[id]!), id).toBe(true);
      expect(TYPE_META[id]!.width, id).toBe(/^(wide|tram_double)/.test(id) ? 16 : 8);
    }
  });

  it("adds the sidewalk to the roadway, the narrowest street exactly as wide as the old road", () => {
    const widths = (kind: "street" | "pedestrian" | "boulevard", width: "narrow" | "wide"): number[] =>
      KINDS[kind].sidewalks.map((sidewalk) => crossSection({ kind, width, sidewalk, surface: "paved", tram: false }).width);
    for (const kind of ["street", "pedestrian"] as const) {
      expect(widths(kind, "narrow")).toEqual([8, 12, 16, 20]);
      expect(widths(kind, "wide")).toEqual([16, 20, 24, 28]);
    }
    expect(widths("boulevard", "wide")).toEqual([24, 28, 32, 36]);
  });

  it("changes nothing but the sidewalk with its size", () => {
    for (const kind of ["street", "boulevard"] as const) for (const width of KINDS[kind].widths) {
      const [first, ...rest] = KINDS[kind].sidewalks.map((sidewalk) => crossSection({ kind, width, sidewalk, surface: "asphalt", tram: true }));
      const roadway = (t: typeof first): number => t!.width - 2 * t!.shoulder.width;
      for (const t of rest) {
        expect(roadway(t)).toBeCloseTo(roadway(first), 6);
        expect([t.laneOffset, t.tramTracks, t.median]).toEqual([first!.laneOffset, first!.tramTracks, first!.median]);
      }
    }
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
      // the inner edge of its tightest curve does not fold over
      expect(t.minArcRadius).toBeGreaterThanOrEqual(t.width / 2);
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
      for (const v of k.sidewalks) expect(ids.has(`sidewalk_${v}`)).toBe(true);
      for (const v of k.surfaces) expect(ids.has(`surface_${v}`)).toBe(true);
    }
  });
});
