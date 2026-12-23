// CP series 2300 / 2400 (generator/cp2300.ts): its cars, liveries, budget, gauge and paint. See docs/models/cp-2300.md.
import { describe, expect, it } from "vitest";
import { CP2300, CP2300_DESIGNS, CP2300_END_LENGTH, CP2300_MID_LENGTH, CP2300_MOTOR_DOORS } from "../generator/cp2300";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = CP2300_DESIGNS[0]!;

describe("the CP 2300 / 2400 unit", () => {
  it("is the motor car by default, four cars of 95.6 m at most, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-cp-2300");
    expect(d.references).toBe("cp-2300");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "livery")!.values.map((v) => v.value)).toEqual(["original", "usgl"]);
    const cars = d.params!.find((p) => p.name === "cars")!;
    expect(cars.default).toBe("4");
    expect(Math.max(...cars.values.map((v) => Number(v.value)))).toBe(4);
    // 95.6 m over the couplers: two motor cars and two trailers
    expect(2 * CP2300_END_LENGTH + 2 * CP2300_MID_LENGTH).toBeCloseTo(95.6, 6);
    expect(d.game).toMatchObject({ maxspeed: 120 });
    // 3,100 kW from the two motor cars, the trailers unpowered
    const v = d.game!.variants!;
    expect(v.find((x) => x.params.unit === "middleCar" && !x.params.livery)!.power).toBe(0);
    expect(v.find((x) => x.params.unit === "train" && x.params.cars === "4" && !x.params.livery)?.power ?? 2 * CP2300.power).toBe(3100);
    // three doors a side 6.5 m apart, the first 5.45 m behind the tip
    expect(CP2300_MOTOR_DOORS).toEqual([5.45, 11.95, 18.45]);
  });

  it("draws every car in both liveries within the gauge, in budget, without z-fighting", () => {
    for (const livery of ["original", "usgl"]) {
      for (const unit of ["endCar", "middleCar"]) {
        const glb = d.build({ unit, livery }).toGlb(unit);
        const st = glbStats(glb);
        expect(st.triangles).toBeLessThanOrEqual(16000);
        expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
        expect(st.max[2] - st.min[2]).toBeGreaterThan(3.0);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
      }
    }
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [2, 4]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * CP2300_END_LENGTH + (n - 2) * CP2300_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
