// The export contract: skyscrapers.meta.json (what the game will import) and
// catalog.json (what the site lists), both built from the designs themselves.

import { describe, expect, it } from "vitest";
import { parseGlb } from "../generator/glbTriangles";
import { glbStats } from "../generator/glbStats";
import { PNG } from "pngjs";
import { SIDE_MAX_PX, SIDE_PX_PER_M, glbSideFrame } from "../generator/renderGlbThumb";
import { built, glbOf, lodGlbOf } from "./catalogCache";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { AIRCRAFT_CATALOG } from "../generator/aircraft";
import type { ProceduralDesign } from "../generator/design";
import { SKYSCRAPERS } from "../generator/skyscrapers";
import { materialPositions } from "../generator/meshAudit";
import { VEHICLES } from "../generator/vehicles";
import { countryName } from "../generator/factTable";
import { ALL_VEHICLES, BUILDINGS, DESIGNS, buildExport, generateReferences, vehicleSeat, withLodFacts } from "../generator/generate";
import { VILLAGE_HOUSES } from "../generator/village";
import { COUNTRY_NAMES, countryOf } from "../generator/factTable";
import { HISTORIC_COUNTRY_LABELS, exportedText } from "../generator/text";
import {
  CATALOG_FILE, META_FILE, VEHICLE_META_FILE, VILLAGE_META_FILE, catalogRecord, exportMeta, exportVehicleMeta, isSideViewCategory, metaEntry,
  vehicleCabs, type ExportMeta, type ModelCatalog, type VehicleExportMeta,
} from "../generator/catalog";

describe("exportMeta", () => {
  it("has one game-catalog entry per design, in the webapp's buildings.meta.json shape", () => {
    const meta = exportMeta(SKYSCRAPERS);
    expect(meta.count).toBe(SKYSCRAPERS.length);
    expect(meta.buildings.map((b) => b.id)).toEqual(SKYSCRAPERS.map((d) => d.id));
    for (const { game, ...b } of meta.buildings) {
      // the city variants (cityVariants.ts, test/cityVariants.test.ts) and the passengers and cargo
      // (traffic.ts, test/traffic.test.ts) are the only game properties a skyscraper has
      const keys = Object.keys(game ?? {});
      expect(keys.at(-1), b.id).toBe("traffic");
      if (keys.length > 1) expect(keys.slice(0, -1), b.id).toEqual(b.id === "proc-building-sky-glass-office" ? ["city", "helipad"] : ["city"]);
      expect(b).toEqual({
        id: b.id,
        title: SKYSCRAPERS.find((d) => d.id === b.id)!.title,
        params: SKYSCRAPERS.find((d) => d.id === b.id)!.params,
        category: "Skyscrapers",
        js: `${b.id}.js`,
        thumb: `${b.id}.png`,
        defaultScale: 1,
        license: "CC0",
        author: "Rail Island",
        source: "Rail Island",
      });
    }
  });
});

describe("exportMeta for the village houses", () => {
  // the houses go to village.meta.json in the same buildings shape, each entry
  // with the village catalog fields and the design's parameters
  it("has one entry per house, with the Village fields and the params", () => {
    const meta = exportMeta(VILLAGE_HOUSES);
    expect(meta.count).toBe(VILLAGE_HOUSES.length);
    for (const { game, ...b } of meta.buildings) {
      const d = VILLAGE_HOUSES.find((x) => x.id === b.id)!;
      // every house a city builds carries its city variants; the alpine hut is placed by hand only
      // (and every house its passengers and cargo: traffic.ts)
      const traffic = expect.objectContaining({ residents: expect.any(Number) });
      if (d.id === "proc-building-village-alpine-hut") expect(game).toEqual({ traffic });
      // the row house also names the sides it can stand against its neighbours
      // what a block type's hosts select it by: a rural house, a cottage, a timbered one tagged so
      const facts = { use: "house", style: "rural", tags: d.id.startsWith("proc-building-village-timber-") ? ["cottage", "timber"] : ["cottage"] };
      if (d.id === "proc-building-village-alpine-hut") { /* checked above */ }
      else if (d.id === "proc-building-village-narrow-house") expect(game, d.id).toEqual({ city: { ...facts, variants: expect.any(Array), colours: expect.any(Array), party: ["left", "right"] }, traffic });
      else expect(game, d.id).toEqual({ city: { ...facts, variants: expect.any(Array), colours: expect.any(Array) }, traffic });
      expect(b).toEqual({
        id: d.id,
        title: d.title,
        category: "Village",
        js: `${d.id}.js`,
        thumb: `${d.id}.png`,
        defaultScale: 1,
        license: "CC0",
        author: "Rail Island",
        source: "Rail Island",
        params: d.params,
      });
    }
  });
});

describe("the buildings' meta", () => {
  // The landmarks and stations share skyscrapers.meta.json with the skyscrapers,
  // each with its own family's category and scale -- not the skyscrapers'. The catalog
  // family (group) is the factory's own: a city selects a building by its city facts.
  it("lists every building once, each with its own catalog fields", () => {
    const meta = exportMeta(BUILDINGS);
    expect(meta.buildings.map((b) => b.id)).toEqual(BUILDINGS.map((d) => d.id));
    expect(new Set(meta.buildings.map((b) => b.id)).size).toBe(BUILDINGS.length);
    for (const b of meta.buildings) {
      const d = BUILDINGS.find((x) => x.id === b.id)!;
      if (b.id.startsWith("proc-building-sky-")) expect(b.category).toBe("Skyscrapers");
      else expect([b.category, b.defaultScale]).toEqual([d.catalog!.category, d.catalog!.defaultScale]);
      expect(b).not.toHaveProperty("group");
    }
    expect(meta.buildings.find((b) => b.id === "proc-building-prague-main-station")).toMatchObject({ category: "Station", defaultScale: 1 });
    expect(meta.buildings.find((b) => b.id === "proc-building-white-house")).toMatchObject({ category: "Historical", defaultScale: 1 });
  });
});

describe("exportVehicleMeta", () => {
  // The vehicles go to their own file under "vehicles", so the game's building
  // import never picks up a truck.
  it("has one entry per vehicle, with the vehicles' catalog fields", () => {
    const meta = exportVehicleMeta(VEHICLES);
    expect(meta.count).toBe(VEHICLES.length);
    expect(meta).not.toHaveProperty("buildings");
    expect(meta.vehicles.map((v) => v.id)).toEqual(VEHICLES.map((d) => d.id));
    // the sounds are soundMapping.ts's (test/soundMapping.test.ts), the capacity traffic.ts's
    // (test/traffic.test.ts): set apart here; the cabs are cabMapping.ts's (test/cabs.test.ts)
    const noSounds = (game: (typeof meta.vehicles)[number]["game"]) => {
      const { sounds, variants, capacity, ...rest } = game!;
      expect(sounds).toBeDefined();
      expect(capacity).toBeDefined();
      return variants ? { ...rest, variants: variants.map(({ sounds: _s, ...x }) => x) } : rest;
    };
    for (const v of meta.vehicles) {
      expect({ ...v, game: noSounds(v.game) }).toEqual({
        id: v.id,
        title: VEHICLES.find((d) => d.id === v.id)!.title,
        category: VEHICLES.find((d) => d.id === v.id)!.catalog?.category ?? "Road vehicles",
        group: VEHICLES.find((d) => d.id === v.id)!.catalog?.group ?? "truck",
        ...(VEHICLES.find((d) => d.id === v.id)!.catalog?.traction ? { traction: VEHICLES.find((d) => d.id === v.id)!.catalog!.traction } : {}),
        js: `${v.id}.js`,
        thumb: `${v.id}.png`,
        license: "CC0",
        author: "Rail Island",
        source: "Rail Island",
        // a parametric vehicle lists its enum parameters; a fixed one has no key
        ...(VEHICLES.find((d) => d.id === v.id)!.params ? { params: VEHICLES.find((d) => d.id === v.id)!.params } : {}),
        game: VEHICLES.find((d) => d.id === v.id)!.game,
        ...(countryOf(v.id) ? { country: countryOf(v.id) } : {}),
        cab: vehicleCabs(v),
      });
    }
  });

  // The game's vehicle pickers filter by country: the fact table's code, never its name.
  it("carries the fact table's country code, and none for a generic model", () => {
    const meta = exportVehicleMeta(ALL_VEHICLES);
    const withCountry = meta.vehicles.filter((v) => v.country);
    expect(withCountry.length).toBeGreaterThan(100);
    for (const v of meta.vehicles) {
      expect(v.country).toBe(countryOf(v.id));
      if (v.country) {
        expect(v.country).toMatch(/^[a-z]{2}$/);
        expect(COUNTRY_NAMES[v.country]).toBeDefined();
      }
    }
    // the site's record still names the country in English
    const entry = withCountry[0]!;
    const record = catalogRecord(entry, { jsBytes: 1, jsGzipBytes: 1, thumbBytes: 1, triangles: 1, vertices: 1, primitives: 1, materials: 1, min: [0, 0, 0], max: [1, 1, 1] });
    expect(record.country).toBe(COUNTRY_NAMES[entry.country!]);
  });

  // A browser names every ISO code; the two historical ones need the factory's text.
  it("exports a name for every country code a browser cannot name", () => {
    const codes = new Set(Object.values(exportVehicleMeta(ALL_VEHICLES).vehicles).map((v) => v.country).filter(Boolean));
    const text = exportedText();
    for (const code of Object.keys(HISTORIC_COUNTRY_LABELS)) expect(text.get(`country.${code}`)).toBe(COUNTRY_NAMES[code]);
    for (const code of codes) if (!/^[a-z]{2}$/.test(code!) || code === "su" || code === "dd") expect(HISTORIC_COUNTRY_LABELS[code!]).toBeDefined();
  });

  it("lists a rigged vehicle's rig, and no rig key for the others", () => {
    const rig = { steer: { axles: [{ nodes: ["wheel-front-left", "wheel-front-right"] as [string, string], wheelbase: 5 }], maxAngleDeg: 40, track: 2 } };
    const meta = exportVehicleMeta(VEHICLES, new Map([["proc-vehicle-american-truck", rig]]));
    expect(meta.vehicles.find((v) => v.id === "proc-vehicle-american-truck")!.rig).toEqual(rig);
    expect(meta.vehicles.filter((v) => v.rig).map((v) => v.id)).toEqual(["proc-vehicle-american-truck"]);
  });
});

describe("game properties", () => {
  // What the game needs beyond geometry is the factory's: every vehicle states its
  // running figures, and the build refuses one that does not.
  it("are in every vehicle's meta entry, and only plaza/block/city/sounds/helipad/offshore/traffic in a building's", () => {
    for (const v of exportVehicleMeta(ALL_VEHICLES).vehicles) {
      expect(v.game, v.id).toBeDefined();
      for (const k of ["weight", "power", "maxspeed", "accel"] as const) expect(v.game, `${v.id} ${k}`).toHaveProperty(k);
    }
    for (const b of exportMeta(BUILDINGS).buildings) {
      if (b.game) expect(Object.keys(b.game).every((k) => ["plaza", "block", "city", "sounds", "helipad", "offshore", "traffic"].includes(k)), b.id).toBe(true);
    }
    expect(exportMeta(BUILDINGS).buildings.find((b) => b.id === "proc-building-brandenburg-gate")!.game).toEqual({
      // the city style a landmark suggests when a city is founded round it
      plaza: { cities: ["city"], layouts: ["rect"], fit: "footprint", style: "historic" },
      city: { use: "landmark", style: "historic", variants: [{ size: expect.any(Array), height: expect.any(Number) }] },
      traffic: expect.objectContaining({ jobs: expect.any(Number) }),
    });
    // the per-variant figures: the CD 162 runs at 140 km/h, the 163 at 120
    const cd163 = exportVehicleMeta(ALL_VEHICLES).vehicles.find((v) => v.id === "proc-vehicle-cd-163")!.game!;
    expect(cd163.maxspeed).toBe(120);
    expect(cd163.variants!.find((x) => x.params.livery === "cd162")!.maxspeed).toBe(140);
  });

  it("leave a train's acceleration to the game", () => {
    // Regression: the DB 474 stated its real 1 m/s2. The game holds a stated figure at every
    // speed and takes the grade off it, so the unit crept away and stalled on a 10 % climb.
    for (const v of exportVehicleMeta(ALL_VEHICLES).vehicles) {
      if (v.category === "Ships" || v.category === "Aircraft") continue;
      expect(v.game!.accel, v.id).toBeNull();
      for (const x of v.game!.variants ?? []) expect(x.accel ?? null, `${v.id} ${JSON.stringify(x.params)}`).toBeNull();
    }
  });

  it("refuse a vehicle without them, or with a figure or variant that is wrong", () => {
    const base = { id: "proc-vehicle-test", title: "Test", build: SKYSCRAPERS[0]!.build, buildLod: SKYSCRAPERS[0]!.buildLod };
    const params = [{ name: "livery", title: "Livery", default: "red", values: [{ value: "red", title: "Red" }, { value: "blue", title: "Blue" }] }];
    const physics = { weight: 80, power: 3000, maxspeed: 120, accel: null };
    expect(() => exportVehicleMeta([base])).toThrow(/proc-vehicle-test: game properties missing/);
    expect(() => exportVehicleMeta([{ ...base, game: { weight: 80, power: 3000, maxspeed: 120 } }])).toThrow(/lack "accel"/);
    expect(() => exportVehicleMeta([{ ...base, game: { ...physics, power: Number.NaN } }])).toThrow(/invalid "power"/);
    const rail = { ...base, catalog: { category: "Rail vehicles" } as ProceduralDesign["catalog"] };
    expect(() => exportVehicleMeta([{ ...rail, game: { ...physics, accel: 1 } }])).toThrow(/"accel", which is for ships and aircraft only/);
    expect(() => exportVehicleMeta([{ ...rail, params, game: { ...physics, variants: [{ params: { livery: "blue" }, accel: 1 }] } }])).toThrow(/"accel", which is for ships and aircraft only/);
    expect(() => exportVehicleMeta([{ ...base, params, game: { ...physics, variants: [{ params: { livery: "green" }, maxspeed: 140 }] } }])).toThrow(/does not resolve/);
    expect(() => exportVehicleMeta([{ ...base, params, game: { ...physics, variants: [{ params: { livery: "red" }, maxspeed: 140 }] } }])).toThrow(/at the default/);
    expect(() => exportVehicleMeta([{ ...base, params, game: { ...physics, variants: [{ params: { livery: "blue" } }, { params: { livery: "blue" } }] } }])).toThrow(/twice/);
    expect(exportVehicleMeta([{ ...base, params, game: { ...physics, variants: [{ params: { livery: "blue" }, maxspeed: 140 }] } }]).vehicles[0]!.game!.variants).toHaveLength(1);
    expect(() => exportMeta([{ ...base, id: "proc-building-test", game: { ...physics } }])).toThrow(/of a building may hold only plaza, block, city, helipad and offshore/);
    // offshore is a building's, and only ever true
    expect(() => exportMeta([{ ...base, id: "proc-building-test", game: { offshore: false as unknown as true } }])).toThrow(/invalid "offshore"/);
    expect(() => exportVehicleMeta([{ ...base, game: { ...physics, offshore: true } }])).toThrow(/"offshore", which is for buildings only/);
  });

  it("carry an aircraft's passenger seat, a fraction of its length, and refuse one elsewhere", () => {
    // The game's Passenger camera sits where the factory says the best window is.
    for (const v of exportVehicleMeta(ALL_VEHICLES).vehicles.filter((x) => x.category === "Aircraft")) {
      const seat = v.game!.seatFrac;
      if (seat === undefined) continue;
      expect(seat, v.id).toBeGreaterThanOrEqual(0);
      expect(seat, v.id).toBeLessThanOrEqual(1);
    }
    expect(exportVehicleMeta(ALL_VEHICLES).vehicles.find((v) => v.id === "proc-vehicle-boeing-737")!.game!.seatFrac).toBe(0.3);
    const base = { id: "proc-vehicle-test", title: "Test", build: SKYSCRAPERS[0]!.build, buildLod: SKYSCRAPERS[0]!.buildLod };
    const physics = { weight: 80, power: 3000, maxspeed: 120, accel: null };
    const plane = { ...base, catalog: AIRCRAFT_CATALOG };
    expect(exportVehicleMeta([{ ...plane, game: { ...physics, seatFrac: 0.3 } }]).vehicles[0]!.game!.seatFrac).toBe(0.3);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, seatFrac: 1.5 } }])).toThrow(/invalid "seatFrac"/);
    expect(() => exportVehicleMeta([{ ...base, game: { ...physics, seatFrac: 0.3 } }])).toThrow(/for aircraft only/);
  });

  it("carry a helicopter's kind and flight figures, without an airport class, and refuse them elsewhere", () => {
    // The game flies a helicopter off pads by its flight figures; sizeClass is for runways.
    const heli = exportVehicleMeta(ALL_VEHICLES).vehicles.find((v) => v.id === "proc-vehicle-airbus-h145");
    if (heli) {
      expect(heli.game).toMatchObject({ aircraftKind: "helicopter", flight: { pad: "small" } });
      expect(heli.game!.sizeClass).toBeUndefined();
    }
    const base = { id: "proc-vehicle-test", title: "Test", build: SKYSCRAPERS[0]!.build, buildLod: SKYSCRAPERS[0]!.buildLod };
    const physics = { weight: 3, power: 1500, maxspeed: 240, accel: null };
    const plane = { ...base, catalog: AIRCRAFT_CATALOG };
    const flight = { climb: 8, cruiseHeight: 150, pad: "small" as const };
    expect(exportVehicleMeta([{ ...plane, game: { ...physics, aircraftKind: "helicopter", flight } }]).vehicles[0]!.game!.flight).toEqual(flight);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, aircraftKind: "helicopter" } }])).toThrow(/lack "flight"/);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, aircraftKind: "helicopter", flight, sizeClass: "small" } }])).toThrow(/hold a "sizeClass"/);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, aircraftKind: "helicopter", flight: { ...flight, climb: 0 } } }])).toThrow(/invalid "flight.climb"/);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, aircraftKind: "helicopter", flight: { ...flight, pad: "huge" as "small" } } }])).toThrow(/invalid "flight.pad"/);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, flight } }])).toThrow(/for helicopters only/);
    expect(() => exportVehicleMeta([{ ...base, game: { ...physics, aircraftKind: "helicopter", flight } }])).toThrow(/for aircraft only/);
    expect(() => exportVehicleMeta([{ ...plane, game: { ...physics, helipad: { material: "helipad", pad: "small" } } }])).toThrow(/for buildings only/);
  });
});

describe("helipads", () => {
  // docs/models/game-properties.md, "Helipads": a building declares the material of its pad, the export measures it
  it("measure the glass office's rooftop deck where its helipad parameter draws it, and refuse a pad the model does not draw", () => {
    const office = exportMeta(SKYSCRAPERS).buildings.find((b) => b.id === "proc-building-sky-glass-office")!;
    const pad = office.game!.helipad!;
    expect(pad).toMatchObject({ pad: "small", when: { helipad: "roof" }, size: 17 });
    // on the deck, above the crown, centred on the tower
    const design = SKYSCRAPERS.find((d) => d.id.endsWith("sky-glass-office"))!;
    const top = Math.max(...design.build({ helipad: "roof" }).positions().filter((_, i) => i % 3 === 1));
    expect(pad.centre[0]).toBeCloseTo(0, 3);
    expect(pad.centre[2]).toBeCloseTo(0, 3);
    expect(pad.centre[1]).toBeGreaterThan(top - 1);
    // the default tower keeps its mast and has no pad
    expect(materialPositions(design.build(), "helipad")).toEqual([]);
    const fake = { ...design, id: "proc-building-test", game: { helipad: { material: "helipad", pad: "small" as const } } };
    expect(() => exportMeta([fake])).toThrow(/helipad material "helipad" is not drawn/);
    expect(() => exportMeta([{ ...design, id: "proc-building-test", game: { helipad: { material: "helipad", pad: "small" as const, when: { helipad: "deck" } } } }])).toThrow(/does not resolve/);
  });
  it("measure the hospital's rooftop pad and the offshore platform's helideck on every build, each at least its class's D-value", () => {
    const ids = ["proc-building-hospital", "proc-building-industry-offshore-platform"];
    const pads = exportMeta(ids.map((id) => DESIGNS.get(id)!)).buildings.map((b) => b.game!.helipad!);
    expect(pads.map((p) => [p.pad, p.when])).toEqual([["small", undefined], ["large", undefined]]);
    expect(pads[0]!.size).toBeGreaterThanOrEqual(16);
    expect(pads[1]!.size).toBeGreaterThanOrEqual(26);
  });
});

describe("catalogRecord", () => {
  it("joins the meta entry with the built facts and the site URLs", () => {
    const r = catalogRecord(metaEntry(SKYSCRAPERS[0]!), {
      jsBytes: 80, jsGzipBytes: 50, thumbBytes: 200, triangles: 12, vertices: 36, primitives: 2, materials: 2,
      min: [-1.0004, 0, -2], max: [1, 30.1234567, 2],
    });
    expect(r.jsUrl).toBe(`js/${SKYSCRAPERS[0]!.id}.js`);
    expect([r.jsBytes, r.jsGzipBytes]).toEqual([80, 50]);
    expect(r).not.toHaveProperty("glbUrl");
    expect(r).not.toHaveProperty("glbBytes");
    expect(r.thumbUrl).toBe(`thumbs/${SKYSCRAPERS[0]!.id}.png`);
    expect([r.sizeX, r.sizeY, r.sizeZ]).toEqual([2, 30.123, 4]);
    expect(r.triangles).toBe(12);
  });
});

describe("buildExport", () => {
  // A few designs stand for the catalog: a skyscraper, a village house, a rigged
  // road vehicle and a rail vehicle with source images (the build exports them all).
  const SAMPLE = ["proc-building-sky-pyramid", "proc-building-village-cottage", "proc-vehicle-american-truck", "proc-vehicle-cd-150"].map((id) => DESIGNS.get(id)!);
  const inSample = <T extends { id: string }>(list: readonly T[]) => list.filter((d) => SAMPLE.some((x) => x.id === d.id));

  it("writes the meta.json files and catalog.json that agree with the files beside them", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "factory-export-"));
    try {
      const { models } = await buildExport(dir, SAMPLE);
      const meta = JSON.parse(fs.readFileSync(path.join(dir, META_FILE), "utf8")) as ExportMeta;
      const catalog = JSON.parse(fs.readFileSync(path.join(dir, CATALOG_FILE), "utf8")) as ModelCatalog;
      const vehicles = JSON.parse(fs.readFileSync(path.join(dir, VEHICLE_META_FILE), "utf8")) as VehicleExportMeta;
      const village = JSON.parse(fs.readFileSync(path.join(dir, VILLAGE_META_FILE), "utf8")) as ExportMeta;
      // the entries with the LOD facts the export adds (test/lodParams.test.ts and test/superlod.test.ts check them)
      expect(meta).toEqual(withLodFacts(exportMeta(inSample(BUILDINGS)), "buildings"));
      expect(village).toEqual(withLodFacts(exportMeta(inSample(VILLAGE_HOUSES)), "buildings"));
      // a rigged vehicle's entry carries its rig, the one its built model holds
      const rigs = new Map(inSample(ALL_VEHICLES).flatMap((d) => {
        const rig = built(d.id).rig;
        return rig ? [[d.id, rig] as const] : [];
      }));
      // a road or rail vehicle's thumbnail is a side view, framed as its meta says
      const sides = new Map(inSample(ALL_VEHICLES).flatMap((d) =>
        isSideViewCategory(d.catalog?.category ?? "Road vehicles") ? [[d.id, glbSideFrame(glbOf(d.id))] as const] : []));
      // every vehicle's entry carries its rider seat, measured on its built model (docs/models/rider-seat.md)
      const seats = new Map(inSample(ALL_VEHICLES).map((d) => [d.id, vehicleSeat(d, glbOf(d.id))] as const));
      // its rail-token price is worked out from its default build's extent (docs/models/token-prices.md)
      const sizes = new Map(inSample(ALL_VEHICLES).map((d) => {
        const st = glbStats(glbOf(d.id));
        return [d.id, st.max.map((v, i) => v - st.min[i]!)] as const;
      }));
      // the passenger doors, counted on the built model (test/passengerDoors.test.ts checks the count)
      const doorCounts = new Map(models.flatMap((m) => (m.passengerDoors ? [[m.id, m.passengerDoors] as const] : [])));
      expect(vehicles).toEqual(withLodFacts(exportVehicleMeta(inSample(ALL_VEHICLES), rigs, sides, seats, new Map(), sizes, doorCounts), "vehicles"));
      for (const v of vehicles.vehicles) expect(v.tokenPrice).toBeGreaterThan(0);
      for (const v of vehicles.vehicles) expect(v.rider).toHaveLength(3);
      expect(vehicles.vehicles.map((v) => v.id).sort()).toEqual(["proc-vehicle-american-truck", "proc-vehicle-cd-150"]);
      for (const v of vehicles.vehicles) {
        const png = PNG.sync.read(fs.readFileSync(path.join(dir, "thumbs", v.thumb)));
        if (isSideViewCategory(v.category)) {
          expect(v.thumbSide).toBeDefined();
          const { widthM, heightM } = v.thumbSide!;
          const ppm = Math.min(SIDE_PX_PER_M, SIDE_MAX_PX / widthM);
          expect([png.width, png.height]).toEqual([Math.round(widthM * ppm), Math.round(heightM * ppm)]);
        } else {
          expect(v.thumbSide).toBeUndefined();
          expect(png.width).toBe(png.height);
        }
      }
      expect(meta.buildings.every((b) => !b.thumbSide)).toBe(true);
      // no GLB is exported; the in-memory one carries the rig the meta lists
      expect(fs.existsSync(path.join(dir, "glb"))).toBe(false);
      for (const v of vehicles.vehicles) {
        const { json } = parseGlb(glbOf(v.id));
        expect((json.scenes![0] as { extras?: { rig?: unknown } }).extras?.rig).toEqual(v.rig);
      }
      expect(vehicles.vehicles.find((v) => v.id === "proc-vehicle-american-truck")!.rig!.steer!.axles[0]!.nodes).toEqual(["wheel-front-left", "wheel-front-right"]);
      expect(catalog.version).toBe(1);
      expect(catalog.records.map((r) => r.id)).toEqual(SAMPLE.map((d) => d.id));
      for (const r of catalog.records) {
        expect(fs.statSync(path.join(dir, r.thumbUrl)).size).toBe(r.thumbBytes);
        expect(fs.statSync(path.join(dir, r.jsUrl)).size).toBe(r.jsBytes);
        expect(r.jsBytes).toBeLessThan(glbOf(r.id).length + lodGlbOf(r.id).length);
        expect(r.triangles).toBeGreaterThan(0);
        const listed = meta.buildings.find((b) => b.id === r.id)
          ?? village.buildings.find((b) => b.id === r.id)
          ?? vehicles.vehicles.find((v) => v.id === r.id);
        // the record is the meta entry but for what only the game reads -- the LOD facts, the
        // cab and the counted doors -- and the country, a code there and its name on the site
        const { lodParams, superlod, entrances, cab, passengerDoors, country, ...shared } = listed!;
        const vehicle = r.id.startsWith("proc-vehicle-");
        expect(lodParams).toBeDefined();
        expect(superlod !== undefined).toBe(!vehicle);
        expect(entrances === undefined || !vehicle).toBe(true);
        expect(cab !== undefined).toBe(vehicle);
        expect(passengerDoors !== undefined).toBe(vehicle);
        expect(r.country).toBe(country && countryName(country));
        expect(r).toMatchObject(shared);
        // a skyscraper is tall (the twin towers' podium is the widest); the landmarks and stations need not be
        if (r.id.startsWith("proc-building-sky-")) expect(r.sizeY).toBeGreaterThan(1.5 * Math.max(r.sizeX, r.sizeZ));
        for (const ref of r.references) expect(fs.statSync(path.join(dir, ref.url)).size).toBe(ref.bytes);
      }
      // the CD 150's native BMPs reach the site
      expect(catalog.records.find((r) => r.id === "proc-vehicle-cd-150")!.references.map((x) => x.name)).toContain("native/z_inc.bmp");
      // deterministic: a second build writes the same documents
      const before = fs.readFileSync(path.join(dir, CATALOG_FILE), "utf8");
      await buildExport(dir, SAMPLE);
      expect(fs.readFileSync(path.join(dir, CATALOG_FILE), "utf8")).toBe(before);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("generateReferences", () => {
  it("copies only the images of a design's assets folder and removes stale ones", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "factory-refs-"));
    try {
      const assets = path.join(root, "assets");
      const out = path.join(root, "export");
      fs.mkdirSync(path.join(assets, "loco", "native"), { recursive: true });
      fs.writeFileSync(path.join(assets, "loco", "photo.JPG"), "jpg");
      fs.writeFileSync(path.join(assets, "loco", "native", "side.bmp"), "bmp");
      fs.writeFileSync(path.join(assets, "loco", "SOURCES.md"), "text");
      fs.writeFileSync(path.join(assets, "loco", "model.glb"), "glb");
      fs.mkdirSync(path.join(out, "refs", "gone"), { recursive: true });
      fs.writeFileSync(path.join(out, "refs", "gone", "old.png"), "png");
      const designs = [
        { id: "veh-loco", title: "Loco", build: SKYSCRAPERS[0]!.build, buildLod: SKYSCRAPERS[0]!.buildLod, references: "loco" },
        { id: "sky-plain", title: "Plain", build: SKYSCRAPERS[0]!.build, buildLod: SKYSCRAPERS[0]!.buildLod },
      ];
      const refs = generateReferences(out, designs, assets);
      expect(refs.get("veh-loco")).toEqual([
        { name: "native/side.bmp", url: "refs/veh-loco/native/side.bmp", bytes: 3 },
        { name: "photo.JPG", url: "refs/veh-loco/photo.JPG", bytes: 3 },
      ]);
      expect(refs.get("sky-plain")).toEqual([]);
      expect(fs.readFileSync(path.join(out, "refs/veh-loco/native/side.bmp"), "utf8")).toBe("bmp");
      expect(fs.existsSync(path.join(out, "refs", "gone"))).toBe(false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
