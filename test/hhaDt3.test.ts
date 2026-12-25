// Hamburger Hochbahn type DT3 (generator/hhaDt3.ts): its cars, versions, budget, gauge and paint. See docs/models/hha-dt3.md.
import { describe, expect, it } from "vitest";
import { DT3, DT3_DESIGNS, dt3OldFace, DT3_END_DOORS, DT3_END_LENGTH, DT3_LENGTH, DT3_MID_DOORS, DT3_MID_LENGTH } from "../generator/hhaDt3";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = DT3_DESIGNS[0]!;

describe("the HHA DT3 unit", () => {
  it("is the end car by default, three cars of 39.52 m, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-hha-dt3");
    expect(d.references).toBe("hha-dt3");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "livery")!.values.map((v) => v.value)).toEqual(["dt3", "dt3e"]);
    expect(2 * DT3_END_LENGTH + DT3_MID_LENGTH).toBeCloseTo(DT3_LENGTH, 6);
    expect(d.game).toMatchObject({ maxspeed: 80 });
    // conductor rail: no pantograph; every axle powered, about 640 kW for the unit
    expect(DT3.metro).toBe(true);
    const train = d.game!.variants!.find((x) => x.params.unit === "train" && !x.params.cars && !x.params.livery)!;
    expect(train.power).toBeGreaterThanOrEqual(635);
    expect(train.power).toBeLessThanOrEqual(645);
    // two double doors a side on every car
    expect(DT3_END_DOORS).toHaveLength(2);
    expect(DT3_MID_DOORS).toHaveLength(2);
  });

  it("draws every car in both versions within the gauge, in budget, without z-fighting", () => {
    for (const livery of ["dt3", "dt3e"]) {
      for (const unit of ["endCar", "middleCar"]) {
        const glb = d.build({ unit, livery }).toGlb(unit);
        const st = glbStats(glb);
        expect(st.triangles).toBeLessThanOrEqual(16000);
        expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(2.58);
        expect(st.max[2] - st.min[2]).toBeGreaterThan(2.45);
        expect(st.max[1]).toBeLessThanOrEqual(3.5);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
      }
    }
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const livery of ["dt3", "dt3e"]) {
      const st = glbStats(d.build({ unit: "train", livery }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(DT3_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", livery }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("sets the original front's three windows as the photo shows them: high, the wide one centred under the display", () => {
    const panes = dt3OldFace().panes!;
    const glass = panes.filter((p) => p.mat !== "signLit");
    const display = panes.find((p) => p.mat === "signLit")!;
    // a narrow window each side of the wide middle one (the player's note on the second draft)
    expect(glass).toHaveLength(3);
    const [left, big, right] = [...glass].sort((a, b) => a.lat[0] - b.lat[0]);
    for (const p of [left!, big!, right!]) {
      expect(p.y[0]).toBeGreaterThanOrEqual(1.8);
      expect(p.y[1]).toBeGreaterThanOrEqual(2.75);
    }
    expect(big!.lat[0] + big!.lat[1]).toBeCloseTo(0, 6);
    expect(left!.lat[0] + right!.lat[1]).toBeCloseTo(0, 6);
    expect(big!.lat[1] - big!.lat[0]).toBeGreaterThan(2 * (left!.lat[1] - left!.lat[0]));
    expect(display.lat[0] + display.lat[1]).toBeCloseTo(0, 6);
    expect(display.y[0]).toBeGreaterThan(big!.y[1]);
    expect(display.y[1] - display.y[0]).toBeGreaterThanOrEqual(0.13);
  });

  it("has nothing over the crown of the roof and no gangways between its cars, in both versions", () => {
    expect(DT3.noGangways).toBe(true);
    for (const livery of ["dt3", "dt3e"]) {
      // the low ventilators stay under the crown (3.35 m)
      for (const unit of ["endCar", "middleCar"]) expect(glbStats(d.build({ unit, livery }).toGlb(unit)).max[1]).toBeLessThanOrEqual(3.36);
      // the unit hinges car to car with no bellows joint between them
      const rig = d.build({ unit: "train", livery }).rig!;
      expect(rig.sections).toHaveLength(3);
      expect(rig.joints ?? []).toEqual([]);
    }
  });
});
