// The sounds a model makes (generator/soundMapping.ts, docs/models/sounds.md):
// the checks against the imported designs, the defaults derived from traction,
// weight and hull length, the variants' overrides, and what the export carries.

import { describe, expect, it } from "vitest";
import { ALL_VEHICLES, BUILDINGS, catalogFields } from "../generator/generate.ts";
import { exportMeta, exportVehicleMeta, type ExportedGame } from "../generator/catalog.ts";
import type { ProceduralDesign } from "../generator/design.ts";
import {
  SOUNDS_CATALOG,
  checkDesignSounds,
  declaredSounds,
  derivedSounds,
  dieselEngine,
  electricEngine,
  HIGH_SPEED_KMH,
  MAINLINE_TONNES,
  aeroplaneEngine,
  railDoors,
  railHorn,
  railRolling,
  shipEngine,
  shipHorn,
  slotProblems,
  tramBell,
  tramEngine,
  soundIdsOf,
  soundsFor,
  unknownTableIds,
  withSounds,
} from "../generator/soundMapping.ts";
import { DESIGNS } from "../generator/generate.ts";
import { SOUND_TABLE } from "../generator/soundTable.ts";

const vehicles = exportVehicleMeta(ALL_VEHICLES).vehicles;
const byId = (id: string) => vehicles.find((v) => v.id === id)!;

describe("a slot's check", () => {
  it("passes a design of the slot's kind with character parameters in range", () => {
    expect(slotProblems("horn", { id: "loco-horn", params: { pitch: 300 } })).toEqual([]);
    expect(slotProblems("bell", { id: "big-ben", params: { chime: "hour", strikes: 6 } })).toEqual([]);
  });

  it("refuses an unknown design, the wrong kind, a runtime parameter and a value out of range", () => {
    expect(slotProblems("horn", { id: "foghorn" })[0]).toMatch(/no sound design "foghorn"/);
    expect(slotProblems("engine", { id: "loco-horn" })[0]).toMatch(/is a oneShot, the slot plays a loop/);
    expect(slotProblems("horn", { id: "loco-horn", params: { call: "tunnel" } })[0]).toMatch(/set by the game/);
    expect(slotProblems("engine", { id: "diesel-engine-mainline", params: { rpm: 0.5 } })[0]).toMatch(/set by the game/);
    // whether a diesel runs is the game's too
    expect(slotProblems("engine", { id: "diesel-engine-bus", params: { state: "off" } })[0]).toMatch(/set by the game/);
    // the old engine with its choice of profiles is gone
    expect(slotProblems("engine", { id: "diesel-engine" })[0]).toMatch(/no sound design "diesel-engine"/);
    expect(slotProblems("horn", { id: "loco-horn", params: { pitch: 9000 } })[0]).toMatch(/outside 150..500/);
    expect(slotProblems("bell", { id: "big-ben", params: { chime: "noon" } })[0]).toMatch(/no value "noon"/);
    expect(slotProblems("bell", { id: "church-bell", params: { tone: 1 } })[0]).toMatch(/no parameter "tone"/);
  });

  it("takes a horn's calls the game makes by itself, and nothing else", () => {
    expect(slotProblems("horn", { id: "loco-horn", calls: ["crossing", "tunnel"] })).toEqual([]);
    expect(slotProblems("horn", { id: "loco-horn", calls: [] })).toEqual([]);
    expect(slotProblems("horn", { id: "loco-horn", calls: ["player"] })[0]).toMatch(/not one the game makes by itself/);
    expect(slotProblems("horn", { id: "loco-horn", calls: ["honk"] })[0]).toMatch(/not one the game makes by itself/);
    expect(slotProblems("horn", { id: "loco-horn", calls: ["tunnel", "tunnel"] })[0]).toMatch(/listed twice/);
    expect(slotProblems("horn", { id: "ship-horn", calls: ["departure"] })[0]).toMatch(/has no call/);
    expect(slotProblems("bell", { id: "church-bell", calls: ["crossing"] })[0]).toMatch(/has no call/);
  });

  it("names the design, and keeps a building to its bell", () => {
    const d = { id: "x", title: "X", build: () => null } as unknown as ProceduralDesign;
    const table = { "proc-building-x": { sounds: { horn: { id: "loco-horn" } } } };
    expect(() => checkDesignSounds(d, false, undefined, table)).toThrow(/^x: sounds horn: not a building slot/);
    expect(() => checkDesignSounds(d, true, undefined, { "proc-vehicle-x": table["proc-building-x"] })).not.toThrow();
  });

  it("refuses sounds stated on the design itself, and a variant that is no real selection", () => {
    const own = { id: "x", title: "X", build: () => null, game: { sounds: { horn: { id: "loco-horn" } } } } as unknown as ProceduralDesign;
    expect(() => checkDesignSounds(own, true, undefined, {})).toThrow(/stated in generator\/soundTable.ts/);
    const d = { id: "proc-vehicle-y", title: "Y", build: () => null, params: [{ name: "livery", title: "L", default: "a", values: [{ value: "a", title: "A" }, { value: "b", title: "B" }] }] } as unknown as ProceduralDesign;
    const table = (params: Record<string, string>) => ({ "proc-vehicle-y": { variants: [{ params, sounds: { horn: null } }] } });
    expect(() => checkDesignSounds(d, true, undefined, table({ livery: "b" }))).not.toThrow();
    expect(() => checkDesignSounds(d, true, undefined, table({ livery: "a" }))).toThrow(/non-default/);
    expect(() => checkDesignSounds(d, true, undefined, table({ livery: "z" }))).toThrow(/has no value "z"/);
  });

  it("finds no table entry for a model that does not exist", () => {
    expect(unknownTableIds([...DESIGNS.values()])).toEqual([]);
    expect(unknownTableIds([], { "proc-building-gone": {} })).toEqual(["proc-building-gone"]);
  });
});

describe("the derived defaults", () => {
  it("give a steam locomotive a whistle and its beat, a diesel and an electric a horn and its engine, a tram its bell, the rest a horn", () => {
    expect(derivedSounds({ category: "Rail vehicles", traction: "steam" }, 90)).toEqual({ rolling: railRolling(null), horn: railHorn(true, 90), engine: { id: "steam-chuff" } });
    expect(derivedSounds({ category: "Rail vehicles", traction: "diesel" }, 90)).toEqual({ rolling: railRolling(null), horn: railHorn(false, 90), engine: dieselEngine(90) });
    expect(derivedSounds({ category: "Rail vehicles", group: "unit", traction: "diesel" }, 45)).toEqual({ rolling: railRolling(null), doors: railDoors("unit", undefined), horn: railHorn(false, 45), engine: dieselEngine(45, "unit") });
    expect(derivedSounds({ category: "Rail vehicles", group: "loco", traction: "electric" }, 90, 120)).toEqual({
      rolling: railRolling(120),
      horn: railHorn(false, 90),
      engine: { id: "electric-engine-resistor" },
    });
    expect(derivedSounds({ category: "Rail vehicles", group: "unit", traction: "electric", year: 1997 }, 60, 160)).toEqual({
      rolling: railRolling(160),
      doors: railDoors("unit", 1997),
      horn: railHorn(false, 60),
      engine: { id: "electric-engine-converter" },
    });
    expect(derivedSounds({ category: "Rail vehicles", group: "unit", traction: "electric", year: 1981 }, 60, HIGH_SPEED_KMH)).toEqual({
      rolling: railRolling(HIGH_SPEED_KMH),
      doors: railDoors("unit", 1981),
      horn: railHorn(false, 60),
      engine: { id: "electric-engine-shinkansen" },
    });
    expect(derivedSounds({ category: "Rail vehicles", group: "tram", traction: "electric", year: 1962 }, 17, 50)).toEqual({ horn: tramBell(), engine: tramEngine(1962), rolling: railRolling(50), doors: railDoors("tram", 1962) });
    // a cable tram has no motor, and no doors
    expect(derivedSounds({ category: "Rail vehicles", group: "tram", traction: "cable" }, 17, 15)).toEqual({ horn: tramBell(), rolling: railRolling(15) });
    expect(tramBell()).toEqual({ id: "tram-bell", calls: ["departure"] });
    expect(derivedSounds({ category: "Rail vehicles" }, 30)).toEqual({ rolling: railRolling(null), horn: railHorn(false, 30) });
    expect(derivedSounds({ category: "Road vehicles", group: "bus" }, 12)).toEqual({ engine: { id: "diesel-engine-bus" }, doors: { id: "doors-bus", calls: ["open", "close"] } });
    expect(derivedSounds({ category: "Road vehicles", group: "truck" }, 36)).toEqual({ engine: { id: "diesel-engine-truck" } });
    expect(derivedSounds({ category: "Road vehicles" }, 12)).toEqual({});
    expect(derivedSounds({ category: "Ships", hullStuds: 70 }, 500)).toEqual({ horn: shipHorn(70), engine: shipEngine(70) });
    expect(derivedSounds({ category: "Aircraft" }, 80, 880)).toEqual({ engine: aeroplaneEngine(80, 880) });
    expect(derivedSounds({ category: "Cable car" }, null, 20)).toEqual({ engine: { id: "cable-car-cabin" } });
  });

  it("go by the year for a train's doors and a tram's motors", () => {
    expect(railDoors("coach", 1970)).toEqual({ id: "doors-coach", calls: ["open", "close"] });
    expect(railDoors("coach", 2014)!.calls).toContain("warn");
    expect(railDoors("unit", 1949)!.id).toBe("doors-coach");
    expect(railDoors("unit", 1964)).toEqual({ id: "doors-sliding", calls: ["open", "close"] });
    expect(railDoors("metro", 1938)).toEqual({ id: "doors-sliding", calls: ["open", "close"] });
    expect(railDoors("metro", 1996)!.calls).toContain("warn");
    expect(railDoors("loco", 2000)).toBeUndefined();
    expect(railDoors("wagon", 2000)).toBeUndefined();
    expect(tramEngine(1962).params).toEqual({ drive: "classic" });
    expect(tramEngine(2009).params).toEqual({ drive: "modern" });
  });

  it("smooth a fast train's wheels, and tell a jet from a propeller", () => {
    expect(railRolling(60).params!.smooth).toBe(0);
    expect(railRolling(300).params!.smooth).toBe(0.9);
    expect(aeroplaneEngine(0.6, 220)).toEqual({ id: "propeller-engine", params: { size: 0, cylinders: 4 } });
    expect(aeroplaneEngine(10, 700).id).toBe("jet-engine-small");
    expect(aeroplaneEngine(560, 1020)).toEqual({ id: "jet-engine-airliner", params: { size: 1 } });
    expect(shipEngine(20).params!.size).toBe(0);
    expect(shipEngine(300).params!.size).toBe(1);
  });

  it("deepen with weight and hull length as the game's rules did", () => {
    // the values rail-island-webapp's hornSpecFor / dieselDriveFor / shipHornFor gave
    expect(railHorn(false, 40).params!.pitch).toBe(370);
    expect(railHorn(false, 140).params!.pitch).toBe(220);
    expect(railHorn(false, 90).params!.pitch).toBe(295);
    expect(railHorn(true, 40).params!.pitch).toBe(880);
    expect(railHorn(true, 140).params!.pitch).toBe(520);
    // only steam sounds as it leaves a platform; every other rail vehicle leaves quietly
    expect(railHorn(true, 90).calls).toEqual(["departure", "crossing", "tunnel"]);
    expect(railHorn(false, 90).calls).toEqual(["crossing", "tunnel"]);
    expect(dieselEngine(115).params!.size).toBe(0.75);
  });

  it("give a railcar its underfloor six, a light locomotive the shunter's six and a heavy one the mainline V12", () => {
    expect(dieselEngine(45, "unit").id).toBe("diesel-engine-railcar");
    expect(dieselEngine(120, "unit").id).toBe("diesel-engine-railcar");
    expect(dieselEngine(MAINLINE_TONNES - 1, "loco").id).toBe("diesel-engine-shunter");
    expect(dieselEngine(MAINLINE_TONNES, "loco").id).toBe("diesel-engine-mainline");
    expect(dieselEngine(115).id).toBe("diesel-engine-mainline");
    expect(shipHorn(20).params).toEqual({ pitch: 196, seconds: 0.7 });
    expect(shipHorn(120).params).toEqual({ pitch: 70, seconds: 2.2 });
  });
});

describe("a design's exported sounds", () => {
  it("take the declared slot over the derived one, and re-derive the others per variant", () => {
    const design = {
      id: "proc-vehicle-loco",
      game: { weight: 60, power: 1, maxspeed: 1, accel: null, variants: [{ params: { livery: "heavy" }, weight: 140 }] },
    } as unknown as ProceduralDesign;
    const table = {
      "proc-vehicle-loco": {
        sounds: { engine: { id: "diesel-engine-two-stroke", params: { size: 1 } } },
        variants: [{ params: { livery: "mute" }, sounds: { horn: null } }],
      },
    };
    expect(declaredSounds(design, table)).toBe(table["proc-vehicle-loco"]);
    const out = withSounds(design.game as ExportedGame, design, { category: "Rail vehicles", traction: "diesel" }, table)!;
    expect(out.sounds).toEqual({ horn: railHorn(false, 60), engine: { id: "diesel-engine-two-stroke", params: { size: 1 } }, rolling: railRolling(1) });
    // the heavier variant's horn is deeper; its engine stays the declared one
    expect(out.variants![0]!.sounds).toEqual({ horn: railHorn(false, 140) });
    // a variant only the table lists is appended with its parameters and sounds alone
    expect(out.variants![1]).toEqual({ params: { livery: "mute" }, sounds: { horn: null } });
    expect(soundsFor(out, { livery: "heavy" }).horn).toEqual(railHorn(false, 140));
    expect(soundsFor(out, { livery: "mute" })).toEqual({ engine: { id: "diesel-engine-two-stroke", params: { size: 1 } }, rolling: railRolling(1) });
    expect(soundsFor(out, {})).toEqual(out.sounds);
  });

  it("are on every exported vehicle, and every one plays", () => {
    for (const v of vehicles) {
      expect(v.game?.sounds, v.id).toBeDefined();
      for (const [slot, value] of Object.entries(v.game!.sounds!)) expect(slotProblems(slot as "horn", value!), v.id).toEqual([]);
      for (const variant of v.game!.variants ?? [])
        for (const [slot, value] of Object.entries(variant.sounds ?? {})) if (value) expect(slotProblems(slot as "horn", value), v.id).toEqual([]);
    }
  });

  it("let only a steam locomotive whistle and a tram ring as it leaves a platform or a stop", () => {
    const rail = vehicles.filter((v) => v.category === "Rail vehicles");
    expect(rail.some((v) => v.traction === "steam")).toBe(true);
    expect(rail.some((v) => v.group === "tram")).toBe(true);
    for (const v of rail) {
      const horns = [v.game!.sounds!.horn, ...(v.game!.variants ?? []).map((x) => x.sounds?.horn)].filter((h) => h);
      for (const h of horns) expect(h!.calls?.includes("departure") ?? false, v.id).toBe(v.traction === "steam" || v.group === "tram");
    }
  });

  it("ring every tram's bell on departure only", () => {
    // the steam tram's engine whistles and beats instead (soundTable.ts)
    // an animal-drawn tram rings it too, and has its team's hoof beat and call besides (teamSounds)
    const trams = vehicles.filter((v) => v.group === "tram" && v.id !== "proc-vehicle-steam-tram");
    for (const t of trams) {
      expect(t.game!.sounds!.horn, t.id).toEqual(tramBell());
    }
    const steam = vehicles.find((v) => v.id === "proc-vehicle-steam-tram")!;
    expect(steam.game!.sounds!.horn!.id).toBe("steam-whistle");
    expect(steam.game!.sounds!.engine!.id).toBe("steam-chuff");
  });

  it("follow traction and weight on the real vehicles", () => {
    const steam = vehicles.find((v) => v.traction === "steam")!;
    expect(steam.game!.sounds!.horn!.id).toBe("steam-whistle");
    expect(steam.game!.sounds!.engine!.id).toBe("steam-chuff");
    const diesel = vehicles.find((v) => v.traction === "diesel" && v.group === "loco")!;
    expect(diesel.game!.sounds).toEqual({ horn: railHorn(false, diesel.game!.weight!), engine: dieselEngine(diesel.game!.weight!, "loco"), rolling: railRolling(diesel.game!.maxspeed) });
    const railcar = vehicles.find((v) => v.traction === "diesel" && v.group === "unit")!;
    expect(railcar.game!.sounds!.engine!.id).toBe("diesel-engine-railcar");
    expect(byId("proc-vehicle-cd-781").game!.sounds!.engine!.id).toBe("diesel-engine-mainline");
    expect(byId("proc-vehicle-cd-749").game!.sounds!.engine!.id).toBe("diesel-engine-shunter");
    // an electric's motors: a locomotive's resistors, a unit's converters, a high-speed train's wind,
    // and the table's exceptions (three-phase locomotives, the ICE, an old resistor unit)
    const engineOf = (id: string) => byId(id).game!.sounds!.engine!.id;
    expect(engineOf("proc-vehicle-cd-150")).toBe("electric-engine-resistor");
    expect(engineOf("proc-vehicle-cd-471")).toBe("electric-engine-converter");
    expect(engineOf("proc-vehicle-tgv")).toBe("electric-engine-shinkansen");
    expect(engineOf("proc-vehicle-shinkansen-0")).toBe("electric-engine-shinkansen");
    expect(engineOf("proc-vehicle-cd-169")).toBe("electric-engine-converter");
    expect(engineOf("proc-vehicle-ice-1")).toBe("electric-engine-converter");
    expect(engineOf("proc-vehicle-cd-451")).toBe("electric-engine-resistor");
    // an electric tram runs its own motors by its year, a cable tram none
    for (const v of vehicles.filter((x) => x.group === "tram" && !SOUND_TABLE[x.id])) {
      if (v.traction === "electric") expect(v.game!.sounds!.engine!.id, v.id).toBe("electric-engine-tram");
      if (v.traction === "cable") expect(v.game!.sounds!.engine, v.id).toBeUndefined();
      expect(v.game!.sounds!.horn!.id, v.id).toBe("tram-bell");
    }
    expect(byId("proc-vehicle-tatra-t3").game!.sounds!.engine!.params).toEqual({ drive: "classic" });
    expect(byId("proc-vehicle-skoda-15t").game!.sounds!.engine!.params).toEqual({ drive: "modern" });
    for (const v of vehicles.filter((x) => x.traction === "electric" && x.group !== "tram")) {
      expect(v.game!.sounds!.engine, v.id).toBeDefined();
      if (!SOUND_TABLE[v.id]?.sounds?.engine) expect(v.game!.sounds!.engine, v.id).toEqual(electricEngine(v.group, v.game!.maxspeed));
    }
    const bus = vehicles.find((v) => v.group === "bus")!;
    expect(bus.game!.sounds).toEqual({ engine: { id: "diesel-engine-bus" }, doors: { id: "doors-bus", calls: ["open", "close"] } });
    const truck = vehicles.find((v) => v.group === "truck")!;
    expect(truck.game!.sounds).toEqual({ engine: { id: "diesel-engine-truck" } });
    // a livery that weighs more blows a different horn (CD 163's cd362 variant: 87 t)
    const cd163 = byId("proc-vehicle-cd-163");
    const heavy = cd163.game!.variants!.find((x) => x.params.livery === "cd362")!;
    expect(heavy.sounds?.horn).toEqual(railHorn(false, 87));
  });

  // Regression (rail-island-webapp issue 247): a metro's catalog fields state no traction, so the
  // DB 472 and 474, the DT3, the DT4 and eight others were exported with a horn and no running sound.
  it("give every metro train an electric engine and electric traction", () => {
    const metros = vehicles.filter((v) => v.group === "metro");
    expect(metros.length).toBeGreaterThanOrEqual(14);
    for (const m of metros) {
      expect(m.traction, m.id).toBe("electric");
      expect(m.game!.sounds!.engine?.id, m.id).toMatch(/^electric-engine-/);
    }
    const engineOf = (id: string) => byId(id).game!.sounds!.engine!.id;
    for (const id of ["hha-dt1", "hha-dt2", "hha-dt3", "db-472", "metro-81-71", "lu-1938-stock"]) expect(engineOf(`proc-vehicle-${id}`), id).toBe("electric-engine-resistor");
    for (const id of ["hha-dt4", "db-474", "nyc-r160", "cta-5000", "taipei-c301", "prague-metro-m1", "prague-metro-81-71m", "lisbon-metro-ml95"])
      expect(engineOf(`proc-vehicle-${id}`), id).toBe("electric-engine-converter");
  });

  it("give every ship a horn by its hull, the bigger the deeper, but a steamship its stated whistle", () => {
    const ships = vehicles.filter((v) => v.category === "Ships");
    expect(ships.length).toBeGreaterThan(0);
    for (const s of ships) expect(s.game!.sounds!.horn!.id).toBe(SOUND_TABLE[s.id]?.sounds?.horn?.id ?? "ship-horn");
    // the world fleet's steamships (soundTable.ts) whistle
    expect(byId("proc-vehicle-ship-olympic").game!.sounds!.horn!.id).toBe("steam-whistle");
    const pitch = (id: string) => byId(id).game!.sounds!.horn!.params!.pitch as number;
    // the liner stands in for a long old model; the hydrofoil is small
    expect(pitch("proc-vehicle-cruise-ferry")).toBeLessThan(pitch("proc-vehicle-hydrofoil-ferry"));
    // a ship standing in for an old model is heard at that model's length: the old
    // hydrofoil was 26.67 m long, so 40 studs, whatever the new model measures
    expect(byId("proc-vehicle-hydrofoil-ferry").game!.sounds!.horn).toEqual(shipHorn(40));
    expect(byId("proc-vehicle-passenger-ferry").game!.sounds!.horn).toEqual(shipHorn(48));
  });
});

describe("the vehicles that were silent", () => {
  const slots = (id: string) => byId(id).game!.sounds!;

  it("have an engine: every aircraft, ship and cabin, and no train is without its wheels", () => {
    for (const v of vehicles) {
      if (["Aircraft", "Ships", "Cable car"].includes(v.category)) expect(v.game!.sounds!.engine, v.id).toBeDefined();
      if (v.category === "Rail vehicles" && v.traction !== "animal") expect(v.game!.sounds!.rolling?.id, v.id).toBe("rail-rolling");
      if (v.category === "Rail vehicles" && ["unit", "metro"].includes(v.group!)) expect(v.game!.sounds!.doors, v.id).toBeDefined();
    }
  });

  it("sound like what they are", () => {
    expect(slots("proc-vehicle-concorde").engine!.id).toBe("jet-engine-supersonic");
    expect(slots("proc-vehicle-airbus-a380").engine).toEqual({ id: "jet-engine-airliner", params: { size: 1 } });
    expect(slots("proc-vehicle-light-jet").engine!.id).toBe("jet-engine-small");
    for (const id of ["small-airplane", "aero-a10"]) expect(slots(`proc-vehicle-${id}`).engine!.id, id).toBe("propeller-engine");
    for (const id of ["ship-swiss-paddle", "ship-elbe-paddle"]) expect(slots(`proc-vehicle-${id}`).engine!.id, id).toBe("ship-engine-paddle");
    for (const id of ["ship-olympic", "ship-ss-great-britain"]) expect(slots(`proc-vehicle-${id}`).engine!.id, id).toBe("ship-engine-steam");
    expect(slots("proc-vehicle-ship-cutty-sark").engine!.id).toBe("ship-sail");
    // a tug fires faster than a big tanker
    expect(slots("proc-vehicle-ship-harbour-tug").engine!.params!.size).toBeLessThan(slots("proc-vehicle-ship-product-tanker").engine!.params!.size as number);
  });

  it("refuse a door's call the design lacks, and its call pinned", () => {
    expect(slotProblems("doors", { id: "doors-sliding", calls: ["open", "close", "warn"] })).toEqual([]);
    expect(slotProblems("doors", { id: "doors-bus", calls: ["warn"] })).toHaveLength(1);
    expect(slotProblems("doors", { id: "doors-bus", calls: ["departure"] })).toHaveLength(1);
    expect(slotProblems("rolling", { id: "rail-rolling", params: { kmh: 50 } })).toHaveLength(1);
  });
});

describe("the bells", () => {
  const buildings = exportMeta(BUILDINGS).buildings;
  const bells = buildings.filter((b) => b.game?.sounds?.bell);

  it("ring from every church, cathedral and bell tower", () => {
    expect(bells.map((b) => b.id).sort()).toEqual(
      [
        "proc-building-baroque-church",
        "proc-building-church-vrchlabi",
        "proc-building-notre-dame",
        "proc-building-prague-castle-st-vitus",
        "proc-building-st-basils-cathedral",
        "proc-building-st-nicholas-church",
        "proc-building-twin-tower-baroque-church",
        "proc-building-tower-bell",
        "proc-building-tower-bigben",
      ].sort(),
    );
    expect(buildings.find((b) => b.id === "proc-building-tower-bigben")!.game!.sounds!.bell!.id).toBe("big-ben");
    expect(buildings.find((b) => b.id === "proc-building-notre-dame")!.game!.sounds!.bell!.id).toBe("notre-dame-bell");
  });

  it("leave every other building without sounds", () => {
    for (const b of buildings) if (!bells.includes(b)) expect(b.game?.sounds, b.id).toBeUndefined();
  });
});

describe("the catalog's Sounds column", () => {
  it("lists every design id a model names, its variants' included", () => {
    expect(soundIdsOf({ sounds: { horn: { id: "loco-horn" }, engine: { id: "diesel-engine-mainline" } }, variants: [{ sounds: { horn: { id: "steam-whistle" } } }] })).toEqual([
      "loco-horn",
      "diesel-engine-mainline",
      "steam-whistle",
    ]);
    expect(soundIdsOf(undefined)).toEqual([]);
  });

  it("names only designs the factory imported", () => {
    const known = new Set(SOUNDS_CATALOG.sounds.map((s) => s.id));
    for (const e of [...vehicles, ...exportMeta(BUILDINGS).buildings]) for (const id of soundIdsOf(e.game)) expect(known.has(id), `${e.id} ${id}`).toBe(true);
    expect(catalogFields(ALL_VEHICLES[0]!).category).toBeTruthy();
  });
});

describe("the helicopters' sound", () => {
  // docs/models/sounds.md: each helicopter runs rail-island-music's `helicopter` loop in its
  // engine slot, its rotor size and blade count pinned; the game sets `spin` and `load`
  it("is the helicopter loop, its character pinned and its rotor speed left to the game", () => {
    const vehicles = exportVehicleMeta(ALL_VEHICLES).vehicles;
    const expected: Record<string, { size: number; blades: number }> = {
      "proc-vehicle-bell-206": { size: 0, blades: 2 }, "proc-vehicle-airbus-h145": { size: 0.07, blades: 5 },
      "proc-vehicle-sikorsky-s92": { size: 0.63, blades: 4 }, "proc-vehicle-mil-mi8": { size: 1, blades: 5 },
    };
    for (const [id, params] of Object.entries(expected)) {
      const v = vehicles.find((x) => x.id === id);
      if (!v) continue; // a draft is not in the game's meta
      expect(v.game!.sounds!.engine, id).toEqual({ id: "helicopter", params });
      expect(v.game!.sounds!.horn, id).toBeUndefined();
    }
    for (const [id, d] of Object.entries(SOUND_TABLE)) {
      if (d.sounds?.engine?.id === "helicopter") expect(Object.keys(d.sounds.engine.params ?? {}), id).not.toContain("spin");
    }
  });
});
