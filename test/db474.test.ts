// DB class 474 / 874 (generator/db474.ts): its cars, power supply, budget, gauge and paint. See docs/models/db-474.md.
import { describe, expect, it } from "vitest";
import { DB474, DB474_DESIGNS, DB474_DUAL, DB474_END_DOORS, DB474_END_LENGTH, DB474_MID_DOORS, DB474_MID_LENGTH, DB474_WHITE_STRIPE, DB474_WINDOWS } from "../generator/db474";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = DB474_DESIGNS[0]!;

describe("the DB 474 / 874 unit", () => {
  it("is the end car by default, three cars of 65.56 m, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-db-474");
    expect(d.references).toBe("db-474");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "system")!.values.map((v) => v.value)).toEqual(["single", "dual"]);
    expect(2 * DB474_END_LENGTH + DB474_MID_LENGTH).toBeCloseTo(65.56, 6);
    expect(d.game).toMatchObject({ maxspeed: 100 });
    // a stated 1 m/s2 stalled it on a 10 % climb: the game derives it (docs/models/game-properties.md)
    expect(d.game!.accel).toBeNull();
    // only the end cars are motored: 920 kW for the unit, the middle car none
    const v = d.game!.variants!;
    expect(v.find((x) => x.params.unit === "train" && !x.params.system)!.power).toBe(920);
    expect(v.find((x) => x.params.unit === "middleCar" && !x.params.system)!.power).toBe(0);
    expect(v.find((x) => x.params.unit === "train" && x.params.system === "dual")!.weight).toBe(106);
    // the conductor rail alone, or the 474.3's pantograph on the middle car as well
    expect(DB474.metro).toBe(true);
    expect(DB474_DUAL.metro).toBe(false);
    expect(DB474_END_DOORS).toHaveLength(3);
    expect(DB474_MID_DOORS).toHaveLength(3);
  });

  it("draws every car in both power supplies within the gauge, in budget, without z-fighting", () => {
    for (const system of ["single", "dual"]) {
      for (const unit of ["endCar", "middleCar"]) {
        const glb = d.build({ unit, system }).toGlb(unit);
        const st = glbStats(glb);
        expect(st.triangles).toBeLessThanOrEqual(16000);
        expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
        expect(st.max[2] - st.min[2]).toBeGreaterThan(3.0);
        // the folded pantograph stands over the crown on the 474.3's middle car only
        if (system === "dual" && unit === "middleCar") expect(st.max[1]).toBeGreaterThan(3.9);
        else expect(st.max[1]).toBeLessThanOrEqual(3.85);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
      }
    }
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const system of ["single", "dual"]) {
      const st = glbStats(d.build({ unit: "train", system }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * DB474_END_LENGTH + DB474_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", system }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("paints the white stripe over the windows and ribs the grey roof", () => {
    const red = DB474.liveries.red!;
    for (const sides of [red.bands, red.lodSides!]) {
      const white = sides.find((b) => b[2] === "white");
      expect(white).toBeDefined();
      // just over the windows' heads, red again above it
      expect(white![0]).toBeGreaterThanOrEqual(DB474_WINDOWS[1]);
      expect(white![0]).toBeCloseTo(DB474_WHITE_STRIPE[0], 6);
      expect(sides.find((b) => b[0] === DB474_WHITE_STRIPE[1])![2]).toBe("body");
    }
    const { json, bin } = parseGlb(d.build().toGlb("e"));
    expect(collectTriangles(json, bin).some((t) => t.material === "roofRib")).toBe(true);
    expect(red.palette.roofRib).toBeDefined();
  });
});
