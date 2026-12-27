// Hamburger Hochbahn type DT2 (generator/hhaDt2.ts): its cars, budget, gauge and front. See docs/models/hha-dt2.md.
import { describe, expect, it } from "vitest";
import { DT2, DT2_CAR, DT2_DESIGNS, DT2_LENGTH, DT2_SIDES, DT2_VENTS } from "../generator/hhaDt2";
import { DT2_BUMPER, DT2_LAMPS, DT2_SCREEN, DT2_SIGN, dt2eFace } from "../generator/hhaDt2Face";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = DT2_DESIGNS[0]!;

describe("the HHA DT2 unit", () => {
  it("is one car by default and two for the unit, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-hha-dt2");
    expect(d.references).toBe("hha-dt2");
    const unit = d.params!.find((p) => p.name === "unit")!;
    expect(unit.default).toBe("endCar");
    expect(unit.values.map((v) => v.value)).toEqual(["endCar", "train"]);
    expect(d.game).toMatchObject({ weight: 17.2, power: 160, maxspeed: 70 });
    const train = d.game!.variants!.find((v) => v.params.unit === "train")!;
    expect(train.weight).toBeCloseTo(34.4, 6);
    expect(train.power).toBe(320);
    expect(DT2.metro).toBe(true);
    expect(DT2_SIDES.doors).toHaveLength(2);
    expect(DT2_VENTS.left.length + DT2_VENTS.right.length).toBe(8);
  });

  it("draws the car and the unit over their couplers, within the gauge and the budget, without z-fighting", () => {
    for (const [unit, cars, length] of [["endCar", 1, DT2_CAR], ["train", 2, DT2_LENGTH]] as const) {
      const m = d.build({ unit }), glb = m.toGlb(unit), st = glbStats(glb);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(st.max[0] - st.min[0]).toBeCloseTo(length, 1);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(2.6);
      expect(st.max[1]).toBeLessThanOrEqual(3.45);
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      expect(buildLodModel(d, { unit }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("hinges the two cars over one shared bogie, with no gangway between them", () => {
    const rig = d.build({ unit: "train" }).rig!;
    expect(rig.sections).toHaveLength(2);
    expect(rig.joints ?? []).toEqual([]);
    expect(DT2.noGangways).toBe(true);
    expect(DT2.jacobs).toBe(true);
  });

  it("has the DT2-E's face: one broad windscreen under a round-ended sign, a lamp unit a side over the bumper", () => {
    const panes = dt2eFace().panes!, glass = panes.filter((p) => p.mat !== "signLit");
    expect(glass).toEqual([DT2_SCREEN]);
    expect(DT2_SCREEN.lat[1] - DT2_SCREEN.lat[0]).toBeGreaterThan(1.6);
    expect(DT2_SIGN.y[0]).toBeGreaterThan(DT2_SCREEN.y[1]);
    expect(2 * DT2_SIGN.r).toBeGreaterThan(0.95 * (DT2_SIGN.y[1] - DT2_SIGN.y[0]));
    expect(DT2_LAMPS.y[1]).toBeLessThan(DT2_SCREEN.y[0]);
    expect(DT2_LAMPS.y[0]).toBeGreaterThan(DT2_BUMPER.y[1]);
  });
});
