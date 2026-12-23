// CP series 3500 "Fertagus" (generator/cp3500.ts): its cars, budget, gauge and paint. See docs/models/cp-3500.md.
import { describe, expect, it } from "vitest";
import { CP3500, CP3500_DESIGNS, CP3500_END_LENGTH, CP3500_MID_LENGTH, CP3500_MOTOR_DOORS, CP3500_W } from "../generator/cp3500";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = CP3500_DESIGNS[0]!;

describe("the CP 3500 Fertagus unit", () => {
  it("is the motor car by default, four cars, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-cp-3500");
    expect(d.references).toBe("cp-3500");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    // one livery: no livery parameter
    expect(d.params!.find((p) => p.name === "livery")).toBeUndefined();
    expect(d.params!.find((p) => p.name === "cars")!.default).toBe("4");
    expect(d.game).toMatchObject({ maxspeed: 140 });
    // 3,475 kW from the two motor cars, the trailers unpowered; tare 225.2 t
    const v = d.game!.variants!;
    expect(v.find((x) => x.params.unit === "middleCar")!.power).toBe(0);
    expect(v.find((x) => x.params.unit === "train" && x.params.cars === "4")?.power ?? 2 * CP3500.power).toBe(3475);
    expect(2 * CP3500.weight.end + 2 * CP3500.weight.middle).toBeCloseTo(225.2, 6);
    // two doors a side on the motor car
    expect(CP3500_MOTOR_DOORS).toEqual([6.2, 19.15]);
  });

  it("draws both cars within the gauge, in budget, without z-fighting", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const glb = d.build({ unit }).toGlb(unit);
      const st = glbStats(glb);
      expect(st.triangles).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(2 * CP3500_W + 0.12);
      expect(st.max[2] - st.min[2]).toBeGreaterThan(2 * CP3500_W - 0.01);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [2, 4]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * CP3500_END_LENGTH + (n - 2) * CP3500_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
