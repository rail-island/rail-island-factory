// The MTR Airport Express (generator/mtrAirportExpress.ts): its cars, budget, gauge and paint. See docs/models/mtr-airport-express.md.
import { describe, expect, it } from "vitest";
import { AEL_END_LENGTH, AEL_MID_LENGTH, MTR_AIRPORT_EXPRESS_DESIGNS } from "../generator/mtrAirportExpress";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = MTR_AIRPORT_EXPRESS_DESIGNS[0]!;

describe("the MTR Airport Express", () => {
  it("is an end car by default, with the published lengths and the 1998 figures", () => {
    expect(d.id).toBe("proc-vehicle-mtr-airport-express");
    expect(d.references).toBe("mtr-airport-express");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "cars")!.default).toBe("4");
    expect(Math.max(...d.params!.find((p) => p.name === "cars")!.values.map((v) => Number(v.value)))).toBe(8);
    // 184.2 m for eight cars: two E/K cars of 24.6 m and six of 22.5 m
    expect(2 * AEL_END_LENGTH + 6 * AEL_MID_LENGTH).toBeCloseTo(184.2, 6);
    expect(d.game).toMatchObject({ maxspeed: 135 });
  });

  it("draws every car 3.1 m wide, in budget, without z-fighting", () => {
    // the two-car train holds the E car, which no unit shows alone
    const each: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }];
    for (const v of each) {
      const glb = d.build(v).toGlb("t");
      const st = glbStats(glb);
      expect(st.triangles).toBeLessThanOrEqual(v.unit === "train" ? 32000 : 16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      expect(st.max[2] - st.min[2]).toBeGreaterThan(3.0);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("lays the train out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [4, 8]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * AEL_END_LENGTH + (n - 2) * AEL_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
