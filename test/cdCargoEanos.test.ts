// CD Cargo's Eanos open wagon, the Eas's `type` eanos (generator/cdCargoEanos.ts, wagons.ts;
// docs/models/wagons.md "The Eanos"): its published measures, the Y25 bogies at the 10.70 m pivots, the running number's check digit,
// the loads it can show, the budget with its largest load, no coplanar faces and its LOD.
import { describe, expect, it } from "vitest";
import { DESIGNS, designSource } from "../generator/generate";
import { WAGON_DESIGNS } from "../generator/wagons";
import { EANOS, EANOS_NUMBER, uicCheckDigitOk } from "../generator/cdCargoEanos";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { readTriangles } from "../generator/renderGlbThumb";
import { loadCommodities } from "../generator/glbTriangles";
import { lodBudget } from "../generator/lod";
import { buildLodModel } from "../generator/lodModel";

const ID = "proc-vehicle-eas-open-wagon";
const EANOS_TYPE = { type: "eanos" };

describe("the Eas open wagon's type Eanos", () => {
  const d = DESIGNS.get(ID)!;
  const m = d.build(EANOS_TYPE);
  const glb = m.toGlb(ID);

  it("is the Eas's second type, the Eas staying its default", () => {
    expect(d).toBeDefined();
    expect(DESIGNS.has("proc-vehicle-cd-cargo-eanos")).toBe(false);
    expect(designSource(ID)).toBe("vehicles.ts");
    expect(d.catalog?.group).toBe("wagon");
    expect(d.params?.map((p) => [p.name, p.default, p.values.map((v) => v.value)])).toEqual([["type", "eas", ["eas", "eanos"]]]);
    expect(d.references).toEqual(["wagon-eas", "cd-cargo-eanos"]);
    expect(WAGON_DESIGNS.find((w) => w.id === ID)!.build().toGlb(ID)).toEqual(d.build({ type: "eas" }).toGlb(ID));
    // the game's figures of each type
    expect(d.game?.variants?.find((v) => v.params.type === "eanos")).toMatchObject({ weight: 24, maxspeed: 100 });
  });

  it("spans 15.74 m over its buffers inside the UIC gauge, its top at 3.34 m", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(15.74, 3);
    expect(s.max[1]).toBeCloseTo(EANOS.top, 3);
    expect(s.min[1]).toBeCloseTo(0, 5);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("rides two Y25 bogies at the painted 10.70 m pitch", () => {
    const sup = m.rig?.supports ?? [];
    expect(sup.map((x) => x.x)).toEqual([-5.35, 5.35]);
    expect(sup.every((x) => x.axles === 2)).toBe(true);
  });

  it("carries a valid UIC number", () => {
    expect(EANOS_NUMBER).toBe("31 54 5380 496-7"); // the photographed wagon
    expect(uicCheckDigitOk(EANOS_NUMBER)).toBe(true);
    expect(uicCheckDigitOk("31 54 5377 100-1")).toBe(false);
  });

  it("shows coal, ore, grain, stone, sand and logs, within the budget with the largest", () => {
    expect(loadCommodities(glb).sort()).toEqual(["coal", "grain", "iron-ore", "sand", "stone", "wood"]);
    const rest = readTriangles(glb, { loads: false }).length;
    expect(rest).toBeLessThanOrEqual(14_500);
    for (const c of ["coal", "wood"]) expect(readTriangles(glb, { loads: c }).length, c).toBeLessThanOrEqual(16_000);
    // the loads stay under the gauge's 4.7 m
    expect(Math.max(...readTriangles(glb, { loads: true }).flatMap((t) => t.p.map((p) => p[1])))).toBeLessThan(4.0);
  });

  it("has a distant model within its budget", () => {
    const lod = buildLodModel(d, EANOS_TYPE);
    expect(findCoplanarOverlaps(lod.toGlb(ID))).toEqual([]);
    // what shows at a time: the wagon with one of its loads, the others hidden
    for (const c of ["coal", "iron-ore", "grain", "stone", "sand", "wood"]) expect(readTriangles(lod.toGlb(ID), { loads: c }).length, c).toBeLessThanOrEqual(lodBudget(d));
  });
});
