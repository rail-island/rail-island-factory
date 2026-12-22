// CP series 3400 (generator/cp3400.ts): its cars, figures, gauge, door leaves and pantograph. See docs/models/cp-3400.md.
import { describe, expect, it } from "vitest";
import { CP3400, CP3400_DESIGNS, CP3400_END_DOORS, CP3400_END_LENGTH, CP3400_MID_DOORS, CP3400_MID_LENGTH } from "../generator/cp3400";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { shinkansenTrain } from "../generator/shinkansen";

const d = CP3400_DESIGNS[0]!;

describe("the CP 3400 unit", () => {
  it("is the end car by default, four cars of 66.8 m and 116 t with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-cp-3400");
    expect(d.references).toBe("cp-3400");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    const cars = d.params!.find((p) => p.name === "cars")!;
    expect(cars.default).toBe("4");
    expect(cars.values.map((v) => v.value)).toEqual(["3", "4"]);
    expect(2 * CP3400_END_LENGTH + 2 * CP3400_MID_LENGTH).toBeCloseTo(66.8, 6);
    expect(d.game!.maxspeed).toBe(140);
    expect(d.game!.variants!.find((v) => v.params.unit === "train" && !v.params.cars)).toMatchObject({ weight: 116, power: 1400 });
    // a door 3.1 m from every joint
    expect(CP3400_END_LENGTH - CP3400_END_DOORS[1]).toBeCloseTo(3.1, 6);
    expect(CP3400_MID_DOORS[0]).toBeCloseTo(CP3400_MID_LENGTH - CP3400_MID_DOORS[1], 6);
  });

  it("draws both cars within the gauge, in budget, without z-fighting", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const glb = d.build({ unit }).toGlb(unit), st = glbStats(glb);
      expect(st.triangles).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      expect(st.max[2] - st.min[2]).toBeGreaterThan(3.0);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("splits the red lens over the two leaves, the inner half higher", () => {
    const shapes = Object.values(CP3400.liveries)[0]!.leafShapes!;
    const top = (inner: boolean) => Math.max(...shapes.find((q) => q.inner === inner)!.pts.map((p) => p[1]));
    expect(top(true) - top(false)).toBeCloseTo(0.5, 6);
    // inside the leaf: clear of the doorway's frame
    for (const q of shapes) for (const [u, y] of q.pts) { expect(u).toBeLessThan(0.73); expect(y).toBeGreaterThan(CP3400.door[0]); expect(y).toBeLessThan(CP3400.door[1]); }
  });

  it("raises one pantograph, on the second car, and keeps the distant model in its budget", () => {
    for (const n of [3, 4]) {
      expect(shinkansenTrain(CP3400, n).map((s) => s.pantograph)).toEqual(Array.from({ length: n }, (_, k) => k === 1));
      const params = { unit: "train", cars: String(n) };
      const glb = d.build(params).toGlb("t"), st = glbStats(glb);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * CP3400_END_LENGTH + (n - 2) * CP3400_MID_LENGTH, 0);
      expect(buildLodModel(d, params).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
