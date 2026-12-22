// The vehicle cabs (docs/models/cabs.md): every drawing keeps the contract the game reads,
// and every vehicle resolves to its cabs.

import { describe, expect, it } from "vitest";
import { cabsFor, schemeFor, unknownCabTableIds, type CabFacts } from "../generator/cabMapping.ts";
import { CAB_LAYOUTS } from "../generator/cabs/contract.ts";
import { cabPageHtml, cabsUsed } from "../generator/cabs/cabPage.ts";
import { CABS, CAB_BY_ID, cabFile, cabProblems } from "../generator/cabs/index.ts";
import { previewSvg } from "../generator/cabs/preview.ts";
import { exportVehicleMeta, metaEntry, vehicleCabs } from "../generator/catalog.ts";
import { ALL_VEHICLES } from "../generator/generate.ts";
import { proceduralId } from "../generator/modelId.ts";
import { VEHICLE_CATALOG } from "../generator/vehicles.ts";

const entries = ALL_VEHICLES.map((d) => metaEntry(d, d.catalog ?? VEHICLE_CATALOG));
const cabs = new Map(entries.map((e) => [e.id, vehicleCabs(e)]));
const of = (id: string) => cabs.get(`proc-vehicle-${id}`)!;
const facts = (over: Partial<CabFacts>): CabFacts => ({ id: "proc-vehicle-x", category: "Rail vehicles", group: "loco", seats: () => false, ...over });

describe("the drawings", () => {
  it("are 22 driver's cabs and 7 interiors, the cable car's cabin being both", () => {
    expect(CABS).toHaveLength(28);
    expect(CABS.filter((c) => c.kind !== "passenger")).toHaveLength(22);
    expect(CABS.filter((c) => c.kind !== "driver")).toHaveLength(7);
    expect(CAB_BY_ID.size).toBe(CABS.length);
  });

  it("keep the contract in every layout and scheme", () => {
    expect(CABS.flatMap(cabProblems)).toEqual([]);
  });

  it("reports what breaks the contract", () => {
    const c = CABS[0]!;
    const with_ = (over: object) => cabProblems({ ...c, layouts: { ...c.layouts, desktop: { ...c.layouts.desktop, ...over } } });
    expect(with_({ surface: "<text>93</text>" }).join()).toMatch(/plain shapes/);
    expect(with_({ surface: '<rect fill="{pink}"/>' }).join()).toMatch(/unknown colour/);
    expect(with_({ slots: c.layouts.desktop.slots.filter((s) => s.kind !== "horn") }).join()).toMatch(/one horn/);
    expect(cabProblems({ ...c, schemes: c.schemes.slice(0, 2) }).join()).toMatch(/colour schemes/);
  });

  it("export without a title and leave no colour token in a preview", () => {
    for (const c of CABS) {
      expect(cabFile(c)).not.toHaveProperty("title");
      for (const l of CAB_LAYOUTS) expect(previewSvg(c, c.schemes[0]!.id, l)).not.toMatch(/\{\w+\}/);
    }
  });
});

describe("the assignment", () => {
  it("gives every vehicle that is driven a cab with one of its schemes", () => {
    for (const e of entries) {
      const m = cabs.get(e.id)!;
      const { driver, passenger } = cabsUsed(m);
      const hauled = e.category === "Cable car" || (["coach", "wagon"].includes(e.group) && e.traction !== "animal");
      if (!hauled) expect(driver, e.id).not.toBeNull();
      if (e.group === "wagon" && e.traction !== "animal") expect([driver, passenger], e.id).toEqual([null, null]);
      for (const r of [driver, passenger]) if (r) expect(CAB_BY_ID.get(r.id)!.schemes.map((s) => s.id), e.id).toContain(r.scheme);
    }
  });

  it("uses every drawing", () => {
    const used = new Set([...cabs.values()].flatMap((m) => Object.values(cabsUsed(m)).flatMap((r) => (r ? [r.id] : []))));
    expect([...CAB_BY_ID.keys()].filter((id) => !used.has(id))).toEqual([]);
  });

  it("follows traction, group, age, speed and country", () => {
    const driver = (id: string) => cabsUsed(of(id)).driver?.id;
    expect(driver("drg-01")).toBe("steam");
    expect(driver("cd-150")).toBe("electric-classic");
    expect(driver("vectron")).toBe("loco-modern");
    expect(driver("emd-gp9")).toBe("diesel-us");
    expect(driver("shinkansen-0")).toBe("highspeed");
    expect(driver("tatra-t3")).toBe("tram-classic");
    expect(driver("mb-citaro")).toBe("bus-modern");
    expect(driver("peterbilt-379")).toBe("truck-us");
    expect(driver("cessna-172")).toBe("plane-small");
    expect(driver("airbus-a320")).toBe("airliner");
    expect(driver("mil-mi8")).toBe("helicopter");
    expect(driver("ship-olympic")).toBe("ship-historic");
    expect(driver("animal-bus-stagecoach")).toBe("coachman");
  });

  it("knows which cars of a train have a desk and which have seats", () => {
    const at = (id: string, value: string) => {
      const m = of(id);
      return m.variants?.find((v) => Object.values(v.params).includes(value)) ?? m;
    };
    expect(at("tgv", "powerCar")).toMatchObject({ driver: { id: "highspeed" }, passenger: null });
    expect(at("tgv", "set")).toMatchObject({ driver: null, passenger: { id: "coach-classic" } });
    expect(at("shinkansen-0", "motorCar").driver).toBeNull();
    expect(at("shinkansen-0", "endCar").driver).not.toBeNull();
    expect(at("db-dosto", "drivingTrailer").driver).toMatchObject({ id: "unit-modern" });
    expect(at("db-dosto", "firstClass").driver).toBeNull();
    expect(at("obb-railjet", "restaurant").driver).toBeNull();
  });

  it("does not depend on anything but the model", () => {
    expect(schemeFor("steam", { id: "proc-vehicle-drg-01", country: "de" })).toBe(schemeFor("steam", { id: "proc-vehicle-drg-01", country: "de" }));
  });

  it("stops the build on a gap, naming the model", () => {
    expect(() => cabsFor(facts({ category: "Hovercars" }), {})).toThrow(/proc-vehicle-x: no driver's cab/);
    expect(() => cabsFor(facts({ category: "Road vehicles", group: "scooter" }), {})).toThrow(/proc-vehicle-x: no driver's cab/);
    const params = [{ name: "unit", title: "Unit", default: "endCar", values: [{ value: "endCar", title: "End car" }, { value: "jacuzzi", title: "Jacuzzi car" }] }];
    expect(() => cabsFor(facts({ group: "unit", params }), {})).toThrow(/"jacuzzi" car/);
  });

  it("refuses a table entry that names nothing", () => {
    const table = (d: object) => ({ "proc-vehicle-x": d });
    expect(() => cabsFor(facts({}), table({ driver: "submarine" }))).toThrow(/no cab "submarine"/);
    expect(() => cabsFor(facts({}), table({ driver: "saloon" }))).toThrow(/no driver's place/);
    expect(() => cabsFor(facts({}), table({ driver: "steam", driverScheme: "plaid" }))).toThrow(/no colour scheme "plaid"/);
    expect(unknownCabTableIds(["proc-vehicle-a"], { "proc-vehicle-a": {}, "proc-vehicle-typo": {} })).toEqual(["proc-vehicle-typo"]);
    expect(unknownCabTableIds(ALL_VEHICLES.map((d) => proceduralId(d.id)))).toEqual([]);
  });

  it("is on every exported vehicle", () => {
    const some = ALL_VEHICLES.slice(0, 5);
    for (const v of exportVehicleMeta(some).vehicles) expect(v.cab).toEqual(cabs.get(v.id));
  });
});

describe("the review page", () => {
  it("lists every cab and vehicle, escaped", () => {
    const html = cabPageHtml([{ id: "proc-vehicle-a", title: 'A <b> "x"', confirmed: false, cab: { driver: { id: "steam", scheme: "black" }, passenger: null } }]);
    for (const c of CABS) expect(html).toContain(`<section id="${c.id}">`);
    expect(html).toContain("A &lt;b> &quot;x&quot;");
    expect(html).toContain("not in the game");
  });
});
