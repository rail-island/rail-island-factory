// Hamburger Hochbahn type DT1 (generator/hhaDt1.ts): its cars, budget, gauge and front. See docs/models/hha-dt1.md.
import { describe, expect, it } from "vitest";
import { DT1, DT1_BOGIES, DT1_CAR, DT1_DESIGNS, DT1_LENGTH, DT1_SIDES } from "../generator/hhaDt1";
import { DT1_BUMPER, DT1_LAMPS, DT1_SCREEN, DT1_SIGN, dt1Face } from "../generator/hhaDt1Face";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = DT1_DESIGNS[0]!;

describe("the HHA DT1 unit", () => {
  it("is one car by default and two for the unit, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-hha-dt1");
    expect(d.references).toBe("hha-dt1");
    const unit = d.params!.find((p) => p.name === "unit")!;
    expect(unit.default).toBe("endCar");
    expect(unit.values.map((v) => v.value)).toEqual(["endCar", "train"]);
    const train = d.game!.variants!.find((v) => v.params.unit === "train")!;
    expect(train.weight).toBeCloseTo(50.53, 6);
    expect(train.power).toBe(592);
    expect(d.game!.maxspeed).toBe(80);
    expect(DT1.metro).toBe(true);
  });

  it("draws the car and the unit over their couplers, within the gauge and the budget, without z-fighting", () => {
    for (const [unit, cars, length] of [["endCar", 1, DT1_CAR], ["train", 2, DT1_LENGTH]] as const) {
      const m = d.build({ unit }), glb = m.toGlb(unit), st = glbStats(glb);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(st.max[0] - st.min[0]).toBeCloseTo(length, 1);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(2.62);
      expect(st.max[1]).toBeLessThanOrEqual(3.45);
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      expect(buildLodModel(d, { unit }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("stands each car on two bogies of its own, 7.7 m apart, with no gangway", () => {
    expect(DT1_BOGIES[1] - DT1_BOGIES[0]).toBeCloseTo(7.7, 6);
    expect(DT1.jacobs).toBeUndefined();
    expect(DT1.noGangways).toBe(true);
    const rig = d.build({ unit: "train" }).rig!;
    expect(rig.sections).toHaveLength(2);
    expect(rig.joints ?? []).toEqual([]);
  });

  it("has three double doors a side with two windows between each pair", () => {
    expect(DT1_SIDES.doors).toHaveLength(3);
    for (let i = 0; i < 2; i++) {
      const between = DT1_SIDES.windows.filter(([a, e]) => a > DT1_SIDES.doors[i]![1] && e < DT1_SIDES.doors[i + 1]![0]);
      expect(between).toHaveLength(2);
    }
  });

  it("has the DT1's face: three windows under the sign, the tail lamp over the head lamp, the bumper below", () => {
    const glass = dt1Face().panes.filter((p) => p.mat !== "signDark");
    expect(glass).toHaveLength(3);
    expect(DT1_SIGN.y[0]).toBeGreaterThan(DT1_SCREEN.y[1]);
    expect(DT1_LAMPS.tail.y - DT1_LAMPS.tail.r).toBeGreaterThan(DT1_LAMPS.head.y + DT1_LAMPS.head.r);
    expect(DT1_LAMPS.head.y - DT1_LAMPS.head.r).toBeGreaterThan(DT1_BUMPER.y[1]);
  });
});
