// Lisbon Metro ML95 (generator/lisbonMetroMl95.ts): its cars, budget, gauge, game figures and the unit. See docs/models/lisbon-metro-ml95.md.
import { describe, expect, it } from "vitest";
import { ML95, ML95_DESIGNS, ML95_END_LENGTH, ML95_LAYOUT, ML95_MID_LENGTH, ML95_MOTOR_DOORS, ML95_W } from "../generator/lisbonMetroMl95";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = ML95_DESIGNS[0]!;

describe("the Lisbon Metro ML95 unit", () => {
  it("is the motor car by default, the three-car unit, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-lisbon-metro-ml95");
    expect(d.references).toBe("lisbon-metro-ml95");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    // one livery: no livery parameter
    expect(d.params!.find((p) => p.name === "livery")).toBeUndefined();
    // the M-R-M unit, or a two-car set without its trailer
    const cars = d.params!.find((p) => p.name === "cars")!;
    expect(cars.default).toBe("3");
    expect(cars.values.map((v) => v.value)).toEqual(["2", "3"]);
    expect(d.game).toMatchObject({ maxspeed: 72, power: 780 });
    // the trailer unpowered, 1,560 kW from the two motor cars; 80.4 t a unit
    const v = d.game!.variants!;
    expect(v.find((x) => x.params.unit === "middleCar")!.power).toBe(0);
    for (const t of v.filter((x) => x.params.unit === "train")) expect(t.power).toBe(1560);
    expect(2 * ML95.weight.end + ML95.weight.middle).toBeCloseTo(80.4, 6);
    // 48.57 m a unit over the couplers
    expect(2 * ML95_END_LENGTH + ML95_MID_LENGTH).toBeCloseTo(48.57, 6);
    // three double doors a side on every car, 5.1 m apart
    expect(ML95_MOTOR_DOORS).toEqual([2.95, 8.05, 13.15]);
    expect(ML95_LAYOUT.end.doors.length).toBe(6);
    expect(ML95_LAYOUT.middle.doors.length).toBe(6);
  });

  it("draws both cars within the narrow Lisbon gauge, in budget, without z-fighting", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const glb = d.build({ unit }).toGlb(unit);
      const st = glbStats(glb);
      expect(st.triangles).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(2 * ML95_W + 0.06);
      expect(st.max[2] - st.min[2]).toBeGreaterThan(2 * ML95_W - 0.01);
      expect(st.max[1]).toBeLessThan(3.6);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [2, 3]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * ML95_END_LENGTH + (n - 2) * ML95_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
