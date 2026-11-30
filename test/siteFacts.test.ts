// The text the pages build from a model's facts (src/pageMeta.ts, docs/site/seo-pages.md):
// what a model is, its fact list, its summary and its description. The facts table
// itself is test/factTable.test.ts's.

import { describe, expect, it } from "vitest";
import type { CatalogRecord } from "../generator/catalog";
import { countryMeta, kindNoun, listIntro, listOverview, makerMeta, modelFacts, modelMeta, modelSummary, namedKind, pluralNoun } from "../src/pageMeta";

function rec(extra: Partial<CatalogRecord>): CatalogRecord {
  return {
    id: "proc-vehicle-x", title: "X", category: "Rail vehicles", group: "loco", traction: "electric", js: "x.js", thumb: "x.png",
    license: "CC0", author: "Rail Island", source: "Rail Island", thumbUrl: "thumbs/x.png", jsUrl: "js/x.js",
    jsBytes: 1, jsGzipBytes: 1, thumbBytes: 1, triangles: 1000, vertices: 1, primitives: 1, materials: 1, sizeX: 10, sizeY: 4, sizeZ: 3, references: [],
    ...extra,
  };
}

describe("the model text", () => {
  it("says what a model is in plain words", () => {
    expect(kindNoun(rec({}))).toBe("electric locomotive");
    expect(kindNoun(rec({ group: "unit", traction: "diesel" }))).toBe("diesel multiple unit");
    expect(kindNoun(rec({ group: "tram" }))).toBe("tram");
    expect(kindNoun(rec({ category: "Road vehicles", group: "bus", traction: undefined }))).toBe("bus");
    expect(kindNoun(rec({ category: "Aircraft", group: "aircraft", traction: undefined, airframe: "helicopter" }))).toBe("helicopter");
    expect(kindNoun(rec({ category: "Towers", group: "towers", traction: undefined }))).toBe("tower");
    // the title already says what it is
    expect(namedKind(rec({ title: "Tatra T3 tram", group: "tram" }))).toBe("Tatra T3 tram");
    expect(namedKind(rec({ title: "CD 163" }))).toBe("CD 163 electric locomotive");
  });

  it("lists the real-world facts the record states, and only those", () => {
    expect(modelFacts(rec({ category: "Towers", group: "towers", traction: undefined }))).toEqual([]);
    const facts = modelFacts(rec({ year: 1950, yearApprox: true, maker: "Skoda", country: "Czechia", game: { weight: 85, power: 3480, maxspeed: 120, accel: null } }));
    expect(facts).toEqual([
      { label: "Type", value: "Electric locomotive" },
      { label: "In service from", value: "c. 1950" },
      { label: "Maker", value: "Skoda", path: "/maker/skoda/" },
      { label: "Country", value: "Czechia", path: "/country/czechia/" },
      { label: "Length", value: "10.0 m" },
      { label: "Top speed", value: "120 km/h" },
      { label: "Power", value: "3,480 kW (4,670 hp)" },
      { label: "Weight", value: "85 t" },
      { label: "OpenTTD", value: "GRF download", path: "/openttd/" },
    ]);
  });

  // "db111 specs" had 25 Google impressions in three months at position 15: a model page
  // answers a specs search with the figures the record holds, in a labelled table.
  it("states a vehicle's running gear and what it carries", () => {
    const bogies = { supports: [{ x: -4, node: "b0", axles: 2, sections: [0] }, { x: 4, node: "b1", axles: 2, sections: [0] }] };
    const loco = modelFacts(rec({ rig: bogies as CatalogRecord["rig"] }));
    expect(loco).toContainEqual({ label: "Axles", value: "4 axles on 2 bogies" });
    const coach = rec({ group: "coach", traction: undefined, game: { weight: 40, power: 0, maxspeed: 140, accel: null, capacity: { seats: 54 } } as CatalogRecord["game"] });
    expect(modelFacts(coach)).toContainEqual({ label: "Passengers", value: "54" });
    const wagon = rec({ group: "wagon", traction: undefined, game: { weight: 20, power: 0, maxspeed: 100, accel: null, capacity: { tonnes: 30, commodities: ["coal", "iron-ore"] } } as CatalogRecord["game"] });
    expect(modelFacts(wagon)).toContainEqual({ label: "Cargo", value: "30 t (coal, iron ore)" });
    // a bus has no axles fact, and a tower no length
    expect(modelFacts(rec({ category: "Road vehicles", group: "bus", traction: undefined, rig: bogies as CatalogRecord["rig"] })).map((f) => f.label)).not.toContain("Axles");
    expect(modelFacts(rec({ category: "Towers", group: "towers", traction: undefined, country: "France" })).map((f) => f.label)).toEqual(["Type", "Country"]);
  });

  it("writes a summary and a description a search engine shows in full", () => {
    const r = rec({ title: "CD 163", year: 1984, maker: "Skoda", country: "Czechia" });
    const running = rec({ title: "DB 111", year: 1974, country: "Germany", game: { weight: 86, power: 3060, maxspeed: 120, accel: null } });
    expect(modelSummary(running)).toContain("The DB 111 is an electric locomotive from Germany, in service from 1974. It weighs 86 t, has 3,060 kW (4,100 hp) and reaches 120 km/h. ");
    expect(modelMeta(running).description).toBe("Free CC0 3D model of the DB 111, an electric locomotive from Germany (1974): 120 km/h, 3,060 kW. View it in 3D and download it as GLB or as an OpenTTD GRF.");
    expect(modelSummary(r)).toBe(
      "The CD 163 is an electric locomotive from Czechia built by Skoda, in service from 1984. This procedural 3D model measures 10.0 x 3.0 x 4.0 m and has 1,000 triangles. It is free under CC0. View it in 3D and download it as GLB or as an OpenTTD GRF.",
    );
    const long = rec({ title: "Very Long Name Of A Locomotive Class 12345 / 67890", year: 1984, maker: "Chittaranjan Locomotive Works", country: "United Kingdom" });
    expect(modelMeta(long).description.length).toBeLessThanOrEqual(160);
    expect(modelMeta(long).title).not.toContain("|");
    // a title that names its kind is not followed by it again
    const tower = rec({ title: "Eiffel Tower", category: "Towers", group: "towers", traction: undefined, country: "France" });
    expect(modelMeta(tower).description).toBe("Free CC0 3D model of the Eiffel Tower, from France. View it in 3D and download it as GLB.");
  });

  // A list page had only its one-line description (the Siemens page 80 words, at position
  // 16.6; the category pages 143 impressions and one click in three months): it now
  // introduces its models from their facts.
  it("introduces a list page from the facts of its models", () => {
    expect(pluralNoun("bus")).toBe("buses");
    expect(pluralNoun("passenger coach")).toBe("passenger coaches");
    expect(pluralNoun("electric locomotive")).toBe("electric locomotives");
    const models = [
      rec({ id: "a", title: "CD 163", year: 1984, maker: "Skoda", makerNative: "\u0160koda", country: "Czechia" }),
      rec({ id: "b", title: "CD 150", year: 1978, maker: "Skoda", makerNative: "\u0160koda", country: "Czechia" }),
      rec({ id: "c", title: "T3", group: "tram", traction: undefined, year: 1960, yearApprox: true, maker: "CKD Tatra", country: "Czechia" }),
    ];
    const [text] = listOverview(models, "country");
    expect(text).toContain("They are 2 electric locomotives and 1 tram.");
    expect(text).toContain("They were built by \u0160koda (2) and CKD Tatra (1).");
    expect(text).not.toContain("They come from");
    expect(text).toContain("The oldest entered service in about 1960 (T3), the newest in 1984 (CD 163).");
    expect(text).toContain("All 3 can be downloaded for OpenTTD");
    const country = countryMeta("Czechia", models);
    expect(listIntro(country)).toEqual([country.intro![0], text]);
    // a maker page names its countries, in the maker's own spelling
    const maker = makerMeta("Skoda", models.slice(0, 2));
    expect(maker.heading).toBe("3D models by \u0160koda");
    expect(listIntro(maker)[1]).toContain("They come from Czechia (2).");
    expect(listIntro(maker)[1]).toContain("All 2 are electric locomotives.");
  });
});
