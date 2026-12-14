// The Nankai 50000 rapi:t (generator/nankai50000.ts): its cars, nose, budget, gauge and train. See docs/models/nankai-50000.md.
import { describe, expect, it } from "vitest";
import { NANKAI_50000, NANKAI_50000_DESIGNS, RAPIT_END_LENGTH, RAPIT_LAMPS, RAPIT_MID_LENGTH, RAPIT_STEP } from "../generator/nankai50000";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = NANKAI_50000_DESIGNS[0]!;

describe("the Nankai 50000 rapi:t", () => {
  it("is the cab car by default, with the published lengths and figures", () => {
    expect(d.id).toBe("proc-vehicle-nankai-50000");
    expect(d.references).toBe("nankai-50000");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    const cars = d.params!.find((p) => p.name === "cars")!;
    expect(cars.default).toBe("4");
    expect(Math.max(...cars.values.map((v) => Number(v.value)))).toBe(6);
    // 125.5 m for the six-car set: two cab cars of 21.75 m and four of 20.5 m
    expect(2 * RAPIT_END_LENGTH + 4 * RAPIT_MID_LENGTH).toBeCloseTo(125.5, 6);
    expect(d.game).toMatchObject({ maxspeed: 120 });
  });

  it("draws the nose's own shape: the cab pod set in, the lamps on the step behind it", () => {
    const face = NANKAI_50000.cabFace!;
    expect(face.relat).toBeDefined();
    expect(face.planInset!.some(([, inset]) => inset > 0.15)).toBe(true);
    // head, tail and head lamp from the top, all on the step between the ledge and the pod's head
    expect(RAPIT_LAMPS.map(([, mat]) => mat)).toEqual(["lampDark", "lampRed", "lampDark"]);
    const ys = RAPIT_STEP.map(([y]) => y);
    for (const [y] of RAPIT_LAMPS) {
      expect(y).toBeGreaterThan(Math.min(...ys));
      expect(y).toBeLessThan(Math.max(...ys));
    }
  });

  it("draws every car within the gauge, in budget, without z-fighting", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const glb = d.build({ unit }).toGlb(unit);
      const st = glbStats(glb);
      expect(st.triangles).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      expect(st.max[2] - st.min[2]).toBeGreaterThan(2.8);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("stands the lone cab car's bogies under its body", () => {
    const st = glbStats(d.build({ unit: "endCar" }).toGlb("e"));
    // the nose tip to the rear coupling plane: no bogie reaching past the car's rear end
    expect(st.max[0] - st.min[0]).toBeLessThan(RAPIT_END_LENGTH + 0.3);
  });

  it("lays the train out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [4, 6]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * RAPIT_END_LENGTH + (n - 2) * RAPIT_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
