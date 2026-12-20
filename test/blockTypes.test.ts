// Block types (generator/sets/blockType.ts): the eight archetypes the game's city
// generator fills its blocks by -- what each hosts (selectors over the buildings'
// own facts), its layout, its interior and where it wants to stand -- their
// parameters and the fill both the game and the site's previews run. Every registry
// type has its data and nothing else does; every host selects a building the
// catalog has; every size can always grow something; the retired types keep reading
// as their archetype with their old character. City styles (cityStyle.ts) name only
// block types that exist.
import { describe, expect, it } from "vitest";
import { BUILDINGS, VILLAGE_DESIGNS, catalogFields } from "../generator/generate.ts";
import { cityUseOf, inCities } from "../generator/cityVariants.ts";
import { setDef, resolveSetId } from "../generator/sets/registry.ts";
import { setMeta } from "../generator/sets/setsExport.ts";
import {
  BLOCK_HEIGHTS, CITY_TYPES, DECORATIONS, FEATURES, INTERIORS, PALETTES, RETIRED_PARAMS, ROLES, SPACINGS, STYLES, USES, ZONES,
  MIN_GAP, ROW_BIAS, LEAD_STEP, ACCENT_STEP, MAIN_BOOST, TYPE_META,
  blockParamValues, chooseColours, curveAt, decorates, eraFactor, fillRun, groundOf, heightWindow, hostLists, hostMatches, partyParam,
  partyValues, pickCandidate, presetOf, raisesDecoration, rollBlockParams, roleCandidates, siteFit, sizeAllows, storedBlockParams,
  touchingSides, type FillCandidate, type FillContext, type VariantReuse,
} from "../generator/sets/blockType.ts";
import * as cityStyle from "../generator/sets/cityStyle.ts";

const def = setDef("blockType");

/** Every building a city may stand, as the fill sees its facts (one candidate per design: its defaults). */
const catalogCandidates: FillCandidate[] = [...BUILDINGS, ...VILLAGE_DESIGNS].flatMap((d) => {
  const family = catalogFields(d).group;
  if (!inCities(d.id, family)) return [];
  const u = cityUseOf(d.id, family, d.game?.city);
  return [{ key: d.id, model: d.id, use: u.use, style: u.style, tags: u.tags, corner: u.corner, w: 10, d: 10, height: 8 }];
});

/** A seeded generator for the fill's draws. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const keyOf = (c: FillCandidate, colours: Readonly<Record<string, string>>): string => `${c.key}|${JSON.stringify(colours)}`;

describe("block types", () => {
  it("has data for exactly the registry's eight archetypes", () => {
    expect(Object.keys(TYPE_META).sort()).toEqual(def.types.map((t) => t.id).sort());
    expect(def.types.map((t) => t.id)).toEqual(["houses", "street", "highrise", "industrial", "towerblock", "panel_estate", "old_town", "landmark"]);
  });

  it("names only known zones, interiors, features, sizes, uses, styles, roles, decorations and parameters", () => {
    for (const [id, t] of Object.entries(TYPE_META)) {
      expect(ZONES, id).toContain(t.zone);
      expect(INTERIORS, id).toContain(t.interior);
      for (const f of Object.keys(t.fits)) expect(FEATURES as readonly string[], id).toContain(f);
      for (const curve of Object.values(t.fits)) for (let i = 1; i < curve!.length; i++) expect(curve![i]![0]).toBeGreaterThan(curve![i - 1]![0]);
      if (t.minSize) expect(CITY_TYPES, id).toContain(t.minSize);
      for (const c of Object.keys(t.limits ?? {})) expect(CITY_TYPES as readonly string[]).toContain(c);
      for (const c of t.landmarkIn ?? []) expect(CITY_TYPES as readonly string[]).toContain(c);
      for (const h of t.hosts) {
        if (h.match.use) expect(USES, id).toContain(h.match.use);
        for (const st of h.match.style ?? []) expect(STYLES, id).toContain(st);
        if (h.role) expect(ROLES, id).toContain(h.role);
        expect(h.weight).toBeGreaterThan(0);
      }
      if (t.decoration) {
        expect(DECORATIONS).toContain(t.decoration.kind);
        if (t.decoration.use) expect(USES).toContain(t.decoration.use);
      }
      for (const s of Object.keys(t.layout.spacing)) expect(Object.keys(SPACINGS), id).toContain(s);
      for (const h of Object.keys(t.layout.presets)) expect(BLOCK_HEIGHTS as readonly string[], id).toContain(h);
      expect(t.layout.height[0]).toBeLessThanOrEqual(t.layout.height[1]);
      expect(t.layout.lead).toBeGreaterThanOrEqual(0);
      expect(t.layout.lead).toBeLessThanOrEqual(1);
      expect(blockParamValues(id).spacing.length, id).toBeGreaterThan(0);
      if (t.placement === "perimeter") expect(t.hosts.some((h) => (h.role ?? "front") === "front"), id).toBe(true);
      else expect(t.hosts.some((h) => h.role === "solo") || !!t.landmarkIn, id).toBe(true);
    }
  });

  it("selects a building the catalog has with every host", () => {
    for (const [id, t] of Object.entries(TYPE_META)) {
      for (const h of t.hosts) expect(catalogCandidates.some((c) => hostMatches(h, c)), `${id} ${JSON.stringify(h.match)}`).toBe(true);
    }
  });

  it("lets every settlement size grow a type no exclusion can starve", () => {
    for (const size of CITY_TYPES) {
      const free = Object.keys(TYPE_META).filter((id) => sizeAllows(id, size) && !TYPE_META[id]!.exclusionKey && TYPE_META[id]!.placement === "perimeter");
      expect(free.length, size).toBeGreaterThan(0);
    }
    expect(sizeAllows("highrise", "town")).toBe(false);
    expect(sizeAllows("highrise", "city")).toBe(true);
    expect(sizeAllows("houses", "village")).toBe(true);
  });

  it("paves a courtyard, concretes a yard and leaves a garden to the biome", () => {
    expect(groundOf("street")).toBe("pavement");
    expect(groundOf("industrial")).toBe("concrete");
    expect(groundOf("houses")).toBeNull();
  });

  it("retires the fifteen old types as aliases, each read with its old character", () => {
    expect(Object.keys(def.retired).sort()).toEqual(Object.keys(RETIRED_PARAMS).sort());
    expect(resolveSetId(def, "comm_low")).toBe("street");
    expect(resolveSetId(def, "village_red")).toBe("houses");
    expect(resolveSetId(def, "historical")).toBe("landmark");
    expect(resolveSetId(def, "skyscraper_b")).toBe("highrise");
    for (const [old, params] of Object.entries(RETIRED_PARAMS)) {
      const target = def.retired[old]!;
      const valid = blockParamValues(target);
      if (params.height) expect(BLOCK_HEIGHTS as readonly string[], old).toContain(params.height);
      if (params.spacing) expect(Object.keys(SPACINGS), old).toContain(params.spacing);
      if (params.palette) expect(valid.colour, old).toContain(params.palette);
    }
    const [lo, hi] = heightWindow("street", "low");
    expect(storedBlockParams("street", "comm_low")).toEqual({ heightMin: lo, heightMax: hi });
    // a record's own value wins over the alias's, an old `colour` reads as its palette, unknown names are dropped
    expect(storedBlockParams("street", "comm_oldtown", { colour: "cool", other: "x" })).toEqual({ spacing: "touching", palette: "cool" });
    expect(storedBlockParams("street", "street", { palette: "warm", heightMin: 4, heightMax: 9 })).toEqual({ palette: "warm", heightMin: 4, heightMax: 9 });
  });

  it("exports the data in blockType.meta.json", () => {
    const meta = setMeta(def, TYPE_META as unknown as Record<string, Record<string, unknown>>);
    expect(meta.module).toBe("blockType.js");
    expect(meta.defaultId).toBe("street");
    expect(meta.types.find((t) => t.id === "street")).toMatchObject({ interior: "courtyard", zone: "commercial" });
  });
});

describe("site fit", () => {
  it("reads a curve piecewise, clamped to its ends", () => {
    const c: [number, number][] = [[0, 2], [0.5, 1], [1, 0]];
    expect(curveAt(c, -1)).toBe(2);
    expect(curveAt(c, 0.25)).toBeCloseTo(1.5, 9);
    expect(curveAt(c, 0.75)).toBeCloseTo(0.5, 9);
    expect(curveAt(c, 2)).toBe(0);
    expect(curveAt(undefined, 0.3)).toBe(1);
  });

  it("puts the old town round the square, industry at the edge, high-rise off the slopes", () => {
    expect(siteFit("old_town", { centre: 0 })).toBeGreaterThan(siteFit("old_town", { centre: 0.9 }) * 5);
    expect(siteFit("industrial", { centre: 1 })).toBeGreaterThan(siteFit("industrial", { centre: 0 }) * 5);
    expect(siteFit("highrise", { slope: 0 })).toBeGreaterThan(siteFit("highrise", { slope: 0.9 }) * 5);
    expect(siteFit("street", { mainRoad: 1 })).toBeGreaterThan(siteFit("street", { mainRoad: 0 }));
    expect(siteFit("industrial", { slope: 1 })).toBe(0);
  });
});

describe("block parameters", () => {
  it("roll from the type's weights and keep valid fixed values", () => {
    for (const id of Object.keys(TYPE_META)) {
      for (let seed = 1; seed < 40; seed++) {
        const p = rollBlockParams(id, seeded(seed));
        expect(blockParamValues(id).spacing, id).toContain(p.spacing);
        expect(blockParamValues(id).colour, id).toContain(p.palette);
        expect(p.heightMin, id).toBeLessThanOrEqual(p.heightMax);
      }
    }
    expect(rollBlockParams("street", seeded(3), {}, { spacing: "touching", palette: "brick", heightMin: 4, heightMax: 12 })).toEqual({ spacing: "touching", palette: "brick", heightMin: 4, heightMax: 12 });
    // an invalid fixed value is rolled instead
    expect(PALETTES as readonly string[]).toContain(rollBlockParams("street", seeded(3), {}, { palette: "plaid" }).palette);
    const bad = rollBlockParams("street", seeded(3), {}, { heightMin: 12, heightMax: 4 });
    expect(bad.heightMin).toBeLessThanOrEqual(bad.heightMax);
  });

  it("draw the same three numbers whatever is fixed", () => {
    const draws = (fixed: Record<string, string | number>): number => {
      let n = 0;
      const base = seeded(9);
      rollBlockParams("street", () => (n++, base()), {}, fixed);
      return n;
    };
    expect(draws({})).toBe(3);
    expect(draws({ spacing: "tight", palette: "warm", heightMin: 3, heightMax: 9 })).toBe(3);
  });

  it("scale the height window by the city and lower it toward the edge", () => {
    const [a0, b0] = heightWindow("street", "mixed", 1, 0);
    const [a1, b1] = heightWindow("street", "mixed", 1, 1);
    expect(b1).toBeLessThan(b0);
    expect(a1).toBeLessThan(a0);
    const [, big] = heightWindow("street", "mixed", 2, 0);
    expect(big).toBeCloseTo(b0 * 2, 0);
    expect(heightWindow("street", "low")[1]).toBeLessThan(heightWindow("street", "tall")[1]);
    // a stored window reads back as the preset it came from
    for (const p of BLOCK_HEIGHTS) {
      const [lo, hi] = heightWindow("panel_estate", p, 1.2, 0.4);
      expect(presetOf("panel_estate", { heightMin: lo, heightMax: hi }, 1.2, 0.4)).toBe(p);
    }
  });

  it("favour the city's dominant palettes and the neighbours' schemes", () => {
    const count = (bias: { palettes?: string[]; neighbours?: string[] }): number => {
      let hits = 0;
      for (let seed = 1; seed <= 600; seed++) if (rollBlockParams("street", seeded(seed), bias).palette === "brick") hits++;
      return hits;
    };
    const plain = count({});
    expect(count({ palettes: ["brick"] })).toBeGreaterThan(plain * 2.5);
    expect(count({ neighbours: ["brick", "brick"] })).toBeGreaterThan(plain * 1.8);
  });

  it("raise a decoration only where a type names one, from the buildings of its use", () => {
    expect(decorates("houses")).toBe(true);
    expect(decorates("industrial")).toBe(true);
    expect(decorates("highrise")).toBe(false);
    expect(raisesDecoration("industrial", "industry")).toBe(true);
    expect(raisesDecoration("industrial", "shop")).toBe(false);
    expect(raisesDecoration("houses", "house")).toBe(true);
  });

  // regression: a city walled its tall streets with noise walls, which read as
  // fences round nothing; no block type raises one now
  it("never walls a city street", () => {
    expect(DECORATIONS as readonly string[]).not.toContain("noise_wall");
    expect(decorates("street")).toBe(false);
    for (const t of Object.values(TYPE_META)) expect(t.decoration?.kind).not.toBe("noise_wall");
  });
});

describe("hosts", () => {
  const c = (key: string, extra: Partial<FillCandidate>): FillCandidate => ({ key, model: key, use: "house", style: "rural", w: 10, d: 10, height: 6, ...extra });

  it("match by model, use, style, tags, corner and narrowed values", () => {
    const a = c("a", { tags: ["panel", "tall"], shape: { storeys: "8" } });
    expect(hostMatches({ match: { model: "a" }, weight: 1 }, a)).toBe(true);
    expect(hostMatches({ match: { model: "b" }, weight: 1 }, a)).toBe(false);
    expect(hostMatches({ match: { use: "house", style: ["rural", "modern"] }, weight: 1 }, a)).toBe(true);
    expect(hostMatches({ match: { use: "shop" }, weight: 1 }, a)).toBe(false);
    expect(hostMatches({ match: { tags: ["panel"] }, weight: 1 }, a)).toBe(true);
    expect(hostMatches({ match: { tags: ["panel", "grand"] }, weight: 1 }, a)).toBe(false);
    expect(hostMatches({ match: { corner: true }, weight: 1 }, a)).toBe(false);
    expect(hostMatches({ match: {}, weight: 1, values: { storeys: ["4", "6"] } }, a)).toBe(false);
    expect(hostMatches({ match: {}, weight: 1, values: { storeys: ["8"] } }, a)).toBe(true);
  });

  it("split a type's hosts by role: the tower block's tower is its centre, the landmark block's building is solo", () => {
    expect(roleCandidates("towerblock", "center", catalogCandidates).every((x) => x.tags?.includes("tower"))).toBe(true);
    expect(roleCandidates("towerblock", "center", catalogCandidates).length).toBeGreaterThan(0);
    expect(roleCandidates("landmark", "solo", catalogCandidates).every((x) => x.use === "landmark")).toBe(true);
    expect(hostLists("old_town", "corner", catalogCandidates)[0]!.list.every((x) => x.corner)).toBe(true);
  });

  it("weigh the buildings by the city's era: old styles in an old city, new ones in a new city", () => {
    expect(eraFactor("historic", -1)).toBeGreaterThan(2);
    expect(eraFactor("modern", -1)).toBeLessThan(0.5);
    expect(eraFactor("socialist", 1)).toBeGreaterThan(2);
    expect(eraFactor("historic", 0)).toBe(1);
  });
});

describe("city styles", () => {
  const styles = setDef("cityStyle");

  it("has data for exactly the registry's styles, naming only block types and palettes that exist", () => {
    expect(Object.keys(cityStyle.TYPE_META).sort()).toEqual(styles.types.map((t) => t.id).sort());
    for (const [id, s] of Object.entries(cityStyle.TYPE_META)) {
      for (const t of Object.keys(s.types)) expect(Object.keys(TYPE_META), `${id} ${t}`).toContain(t);
      for (const p of s.palettes) expect(PALETTES as readonly string[], id).toContain(p);
      expect(s.era).toBeGreaterThanOrEqual(-1);
      expect(s.era).toBeLessThanOrEqual(1);
    }
    expect(styles.types.map((t) => t.id)).toContain(cityStyle.defaultStyleFor("village"));
    for (const st of Object.values(cityStyle.PROFILE_STYLES)) expect(styles.types.map((t) => t.id)).toContain(st);
  });

  it("scale by size and sliders, a city taller and denser than a village", () => {
    expect(cityStyle.heightScale("modern", "city")).toBeGreaterThan(cityStyle.heightScale("modern", "village"));
    expect(cityStyle.densityOffset("historic", "city")).toBeGreaterThan(cityStyle.densityOffset("historic", "village"));
    expect(cityStyle.heightScale("historic", "town", 1)).toBeCloseTo(cityStyle.heightScale("historic", "town", 0) * Math.pow(2, cityStyle.SLIDER_HEIGHT), 9);
    expect(cityStyle.eraOf("historic", 1)).toBeGreaterThan(cityStyle.eraOf("historic", 0));
    expect(cityStyle.eraOf("modern", 5)).toBe(1);
    expect(cityStyle.sliderValue("x")).toBe(0);
    expect(cityStyle.typeWeights("rural", { highrise: 3 }).highrise).toBe(3);
    expect(cityStyle.typeWeights("rural").highrise).toBeUndefined();
  });
});

describe("the fill", () => {
  const shop = (key: string, w: number, extra: Partial<FillCandidate> = {}): FillCandidate => ({ key, model: key, use: "shop", style: "modern", w, d: 10, height: 8, ...extra });
  const one = (list: FillCandidate[]) => [{ host: { match: {}, weight: 1 }, list }];

  it("keeps to the block's height window, falling back when nothing of it fits", () => {
    const both = one([shop("low", 10, { height: 5 }), shop("tall", 10, { height: 15 })]);
    for (let seed = 1; seed < 30; seed++) expect(pickCandidate(both, seeded(seed), 40, 20, { window: [12, 20] })!.key).toBe("tall");
    const onlyLow = one([shop("low", 10, { height: 5 })]);
    expect(pickCandidate(onlyLow, seeded(1), 40, 20, { window: [12, 20] })!.key).toBe("low");
    expect(pickCandidate(onlyLow, seeded(1), 5, 20, { window: [12, 20] })).toBeNull();
  });

  it("colours a building mostly from the block's palette", () => {
    const c = shop("a", 10, { colours: [{ name: "walls", values: [{ value: "rose", palettes: ["pastel"] }, { value: "charcoal", palettes: ["stone"] }] }] });
    let pastel = 0;
    for (let seed = 1; seed <= 200; seed++) if (chooseColours(c, "pastel", seeded(seed), keyOf).walls === "rose") pastel++;
    expect(pastel).toBeGreaterThan(170);
  });

  it("reuses variants already standing once the city's budget of new ones is spent", () => {
    const c = shop("a", 10, { colours: [{ name: "walls", values: [{ value: "rose", palettes: ["pastel"] }, { value: "charcoal", palettes: ["stone"] }] }] });
    const used = new Set([keyOf(c, { walls: "charcoal" })]);
    const spent: VariantReuse = { has: (k) => used.has(k), canAdd: () => false, note: () => {} };
    for (let seed = 1; seed <= 50; seed++) expect(chooseColours(c, "pastel", seeded(seed), keyOf, spent).walls).toBe("charcoal");
  });

  const ctx = (spacing: string, list: FillCandidate[]): FillContext => ({
    typeId: "street", params: { spacing, palette: "warm", heightMin: 0, heightMax: 99 }, candidates: list,
    density: 1, random: seeded(5), retryStep: 4, keyOf,
  });

  it("stands party-walled buildings wall to wall on a touching block", () => {
    const placed = fillRun({ length: 60, depthLimit: 20 }, ctx("touching", [shop("p", 10, { party: ["left", "right", "back"] })]), () => true);
    expect(placed.length).toBe(6);
    for (let i = 1; i < placed.length; i++) expect(placed[i]!.at).toBeCloseTo(placed[i - 1]!.at + 10, 6);
  });

  it("keeps a gap beside a building that draws no party wall, even on a touching block", () => {
    const placed = fillRun({ length: 60, depthLimit: 20 }, ctx("touching", [shop("n", 10)]), () => true);
    for (let i = 1; i < placed.length; i++) expect(placed[i]!.at - placed[i - 1]!.at - 10).toBeGreaterThanOrEqual(MIN_GAP - 1e-9);
  });

  it("stands a corner host at the start of a frontage, rarely further along", () => {
    const row = shop("row", 10, { use: "house", style: "historic", tags: ["burgher"], party: ["left", "right"] });
    const corner = shop("corner", 10, { use: "house", style: "historic", tags: ["burgher"], corner: true, party: ["left", "right"] });
    let first = 0, later = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const placed = fillRun({ length: 80, depthLimit: 20 }, { typeId: "old_town", params: { spacing: "touching", palette: "vivid", heightMin: 0, heightMax: 99 }, candidates: [row, corner], density: 1, random: seeded(seed), retryStep: 4, keyOf }, () => true);
      if (placed[0]!.candidate.key === "corner") first++;
      later += placed.slice(1).filter((pl) => pl.candidate.key === "corner").length;
    }
    expect(first).toBe(100);
    expect(later / 700).toBeLessThan(0.3);
  });

  it("stands the tallest fitting building at a corner when the type names no corner host", () => {
    const list = [shop("low", 10, { height: 6 }), shop("mid", 10, { height: 9 }), shop("hi", 10, { height: 12 }), shop("huge", 10, { height: 40 })];
    for (let seed = 1; seed <= 20; seed++) {
      const placed = fillRun({ length: 60, depthLimit: 20 }, { ...ctx("tight", list), params: { spacing: "tight", palette: "warm", heightMin: 5, heightMax: 13 }, random: seeded(seed) }, () => true);
      expect(placed[0]!.candidate.key).toBe("hi");
    }
  });

  it("leads a frontage with one model at the type's share, never standing one variant twice in a row", () => {
    const a1 = shop("a1", 10, { model: "a", height: 8 }), a2 = shop("a2", 10, { model: "a", height: 9 });
    const others = ["b", "c", "d", "e", "f", "g"].map((k) => shop(k, 10, { height: 8.5 }));
    let leadShare = 0, slots = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const placed = fillRun({ length: 300, depthLimit: 20 }, { ...ctx("tight", [a1, a2, ...others]), random: seeded(seed) }, () => true);
      const body = placed.slice(1);
      const leadModel = body[0]!.candidate.model;
      leadShare += body.filter((p) => p.candidate.model === leadModel).length;
      slots += body.length;
      for (let i = 1; i < placed.length; i++) {
        const same = placed[i]!.candidate.key === placed[i - 1]!.candidate.key && placed[i]!.key === placed[i - 1]!.key;
        expect(same, `seed ${seed} #${i}`).toBe(false);
      }
    }
    // the street's lead share (0.4) plus its share among the accents
    expect(leadShare / slots).toBeGreaterThan(TYPE_META.street!.layout.lead);
  });

  it("keeps neighbours' heights in step: a lead within LEAD_STEP, an accent within ACCENT_STEP", () => {
    const list = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30].map((h, i) => shop(`h${h}`, 10, { model: `m${i % 3}`, height: h }));
    for (let seed = 1; seed <= 30; seed++) {
      const placed = fillRun({ length: 400, depthLimit: 20 }, { ...ctx("tight", list), random: seeded(seed) }, () => true);
      for (let i = 2; i < placed.length; i++) {
        expect(Math.abs(placed[i]!.candidate.height - placed[i - 1]!.candidate.height), `seed ${seed} #${i}`).toBeLessThanOrEqual(ACCENT_STEP + 1e-9);
      }
    }
    expect(LEAD_STEP).toBeLessThan(ACCENT_STEP);
  });

  it("raises a main-street frontage's height window by MAIN_BOOST", () => {
    const list = [shop("low", 10, { height: 10 }), shop("high", 10, { height: 10 + MAIN_BOOST })];
    const params = { spacing: "tight", palette: "warm", heightMin: 9, heightMax: 11 };
    let high = 0, highMain = 0;
    for (let seed = 1; seed <= 30; seed++) {
      high += fillRun({ length: 100, depthLimit: 20 }, { ...ctx("tight", list), params, random: seeded(seed) }, () => true).filter((p) => p.candidate.key === "high").length;
      highMain += fillRun({ length: 100, depthLimit: 20, main: true }, { ...ctx("tight", list), params, random: seeded(seed) }, () => true).filter((p) => p.candidate.key === "high").length;
    }
    expect(highMain).toBeGreaterThan(high);
  });

  it("rolls an extra palette only on the types that list it, leaving the others' rolls alone", () => {
    expect(blockParamValues("old_town").colour).toEqual([...PALETTES, "vivid"]);
    for (const id of Object.keys(TYPE_META)) if (id !== "old_town") expect(blockParamValues(id).colour).toEqual([...PALETTES]);
    let vivid = 0;
    for (let seed = 1; seed <= 300; seed++) if (rollBlockParams("old_town", seeded(seed)).palette === "vivid") vivid++;
    // weight 3 against six palettes of weight 1: a third of the blocks
    expect(vivid).toBeGreaterThan(70);
    expect(vivid).toBeLessThan(130);
    expect(rollBlockParams("street", seeded(1), {}, { palette: "vivid" }).palette).not.toBe("vivid");
  });

  // regression: a tight street left half-stud slivers between buildings that could touch
  it("never leaves a gap narrower than MIN_GAP: it touches between party walls, else widens", () => {
    for (const spacing of Object.keys(SPACINGS)) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const list = [shop("p", 10, { party: ["left", "right"] }), shop("n", 9)];
        const placed = fillRun({ length: 200, depthLimit: 20 }, { ...ctx(spacing, list), random: seeded(seed) }, () => true);
        for (let i = 1; i < placed.length; i++) {
          const gap = placed[i]!.at - placed[i - 1]!.at - placed[i - 1]!.candidate.w;
          const both = placed[i]!.candidate.key === "p" && placed[i - 1]!.candidate.key === "p";
          if (Math.abs(gap) < 1e-9) expect(both, `${spacing} ${seed} #${i}`).toBe(true);
          else expect(gap, `${spacing} ${seed} #${i}`).toBeGreaterThanOrEqual(MIN_GAP - 1e-9);
        }
      }
    }
  });

  it("stands most party-walled neighbours wall to wall on a tight block", () => {
    let touching = 0, pairs = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const placed = fillRun({ length: 200, depthLimit: 20 }, { ...ctx("tight", [shop("p", 10, { party: ["left", "right"] })]), random: seeded(seed) }, () => true);
      for (let i = 1; i < placed.length; i++, pairs++) if (Math.abs(placed[i]!.at - placed[i - 1]!.at - 10) < 1e-9) touching++;
    }
    expect(touching / pairs).toBeGreaterThan(0.3);
    expect(touching).toBeLessThan(pairs); // the passages
  });

  it("does not retry a refused wall-to-wall slot forever", () => {
    const list = [shop("p", 10, { party: ["left", "right"] })];
    let calls = 0;
    const placed = fillRun({ length: 100, depthLimit: 20 }, ctx("touching", list), (at) => {
      calls++;
      return at < 1e-9 || at >= 30;
    });
    expect(calls).toBeLessThan(50);
    expect(placed[1]!.at).toBeGreaterThanOrEqual(10 + MIN_GAP - 1e-9);
  });

  it("favours the row builders on a block whose spacing builds rows", () => {
    // the share of row builders among what stands
    const share = (spacing: string): number => {
      let rows = 0, all = 0;
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        // three of each: a variant never stands twice in a row, so one of each would only alternate
        const list = [1, 2, 3].flatMap((i) => [shop(`p${i}`, 10, { party: ["left", "right"] }), shop(`n${i}`, 10)]);
        const placed = fillRun({ length: 200, depthLimit: 20 }, { ...ctx(spacing, list), random: seeded(seed) }, () => true);
        rows += placed.filter((p) => p.candidate.key.startsWith("p")).length;
        all += placed.length;
      }
      return rows / all;
    };
    expect(ROW_BIAS).toBeGreaterThan(1);
    expect(share("open")).toBeLessThan(0.65);
    expect(share("touching")).toBeGreaterThan(0.7);
    expect(share("tight")).toBeGreaterThan(0.7);
  });

  it("leaves the spacing's gap on other blocks", () => {
    const placed = fillRun({ length: 80, depthLimit: 20 }, ctx("open", [shop("n", 10)]), () => true);
    for (let i = 1; i < placed.length; i++) expect(placed[i]!.at - placed[i - 1]!.at - 10).toBeGreaterThanOrEqual(SPACINGS.open!.gap - 1e-9);
  });

  it("resumes past a building in its way, wall to wall when both draw party walls", () => {
    const list = [shop("p", 10, { party: ["left", "right"] })];
    const placed = fillRun({ length: 40, depthLimit: 20 }, ctx("touching", list), (at) => (at < 12 ? { skipTo: 12, party: true } : true));
    expect(placed[0]!.at).toBeCloseTo(12, 6);
  });
});

describe("party walls", () => {
  it("finds the faces neighbours share, flanks and backs, and nothing across a gap", () => {
    // two terraced houses side by side facing +Z, and one round the corner standing against the first's back
    const a = { x: 0, z: 0, rot: 0, w: 10, d: 8 };
    const b = { x: 10, z: 0, rot: 0, w: 10, d: 8 };
    const c = { x: -1, z: -9, rot: 270, w: 10, d: 8 };
    const sides = touchingSides([a, b, c]);
    expect(sides[0]).toEqual(["back", "right"]);
    expect(sides[1]).toEqual(["left"]);
    expect(sides[2]).toEqual(["right"]);
    expect(touchingSides([a, { ...b, x: 10.5 }])).toEqual([[], []]);
  });

  it("turns touched sides a design supports into its party parameters", () => {
    expect(partyParam("left")).toBe("partyLeft");
    expect(partyValues(["left", "back", "front"], ["left", "right"])).toEqual({ partyLeft: "yes" });
  });
});
