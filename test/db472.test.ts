// DB class 472 / 473 (generator/db472.ts): its cars, liveries, budget, gauge and paint. See docs/models/db-472.md.
import { describe, expect, it } from "vitest";
import { DB472, DB472_DESIGNS, DB472_END_DOORS, DB472_END_LENGTH, DB472_MID_DOORS, DB472_MID_LENGTH } from "../generator/db472";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = DB472_DESIGNS[0]!;

describe("the DB 472 / 473 unit", () => {
  it("is the end car by default, three cars of 65.82 m, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-db-472");
    expect(d.references).toBe("db-472");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "livery")!.values.map((v) => v.value)).toEqual(["original", "red"]);
    const cars = d.params!.find((p) => p.name === "cars")!;
    expect(cars.default).toBe("3");
    expect(Math.max(...cars.values.map((v) => Number(v.value)))).toBe(3);
    expect(2 * DB472_END_LENGTH + DB472_MID_LENGTH).toBeCloseTo(65.82, 6);
    expect(d.game).toMatchObject({ maxspeed: 100 });
    // conductor rail: no pantograph; every car powered, 1,500 kW for the unit
    expect(DB472.metro).toBe(true);
    const v = d.game!.variants!;
    expect(v.find((x) => x.params.unit === "train" && !x.params.cars && !x.params.livery)!.power).toBe(1500);
    // four doors a side on the end car, three on the middle car
    expect(DB472_END_DOORS).toHaveLength(4);
    expect(DB472_MID_DOORS).toHaveLength(3);
  });

  it("draws every car in both liveries within the gauge, in budget, without z-fighting", () => {
    for (const livery of ["original", "red"]) {
      for (const unit of ["endCar", "middleCar"]) {
        const glb = d.build({ unit, livery }).toGlb(unit);
        const st = glbStats(glb);
        expect(st.triangles).toBeLessThanOrEqual(16000);
        expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
        expect(st.max[2] - st.min[2]).toBeGreaterThan(3.0);
        // the roof at 3.8 m, the red cab's aerial over it
        expect(st.max[1]).toBeLessThanOrEqual(4.0);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
      }
    }
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [2, 3]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * DB472_END_LENGTH + (n - 2) * DB472_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
  it("puts one window on each door leaf, inside the leaf (the doors are drawn leaf by leaf)", () => {
    // a window pair per span would put two windows on each leaf and spill them past its edges
    expect(DB472.doorGlassPair).toBeUndefined();
    const leaves = DB472.layout!.end.doors.concat(DB472.layout!.middle.doors);
    for (const [a, e] of leaves) {
      expect(e - a).toBeCloseTo(DB472.doorW / 2, 6);
      expect(DB472.doorGlassW!).toBeLessThan(e - a - 0.2);
    }
    expect(DB472.door[2]).toBeGreaterThan(DB472.door[0] + 0.8);
    expect(DB472.door[3]).toBeLessThan(DB472.door[1] - 0.2);
  });

  it("has no gangways between the cars; the red cars have end-wall windows and a white top stripe", () => {
    // the unit has no gangways: no bellows over the joints, no diaphragm frame on a lone car's end
    expect(DB472.noGangways).toBe(true);
    for (const livery of ["original", "red"]) {
      const t = d.build({ unit: "train", livery });
      expect(t.rig?.joints ?? []).toEqual([]);
      const mats = (unit: string) => {
        const { json, bin } = parseGlb(d.build({ unit, livery }).toGlb(unit));
        return collectTriangles(json, bin);
      };
      const train = mats("train");
      expect(train.some((x) => x.material === "bellows")).toBe(false);
      const middle = mats("middleCar");
      expect(middle.some((x) => x.material === "diaphragm")).toBe(false);
      // the red middle car: a window in both end walls (glass at both ends of the car), the stripe under the roof
      const ends = middle.filter((x) => x.material === "glass" && x.p.every((p) => p[1] > 1.9 && p[1] < 2.9 && Math.abs(p[2]) < 0.5));
      const xs = ends.flatMap((x) => x.p.map((p) => p[0]));
      if (livery === "red") {
        expect(Math.min(...xs)).toBeLessThan(-9);
        expect(Math.max(...xs)).toBeGreaterThan(9);
        expect(middle.some((x) => x.material === "stripe" && x.p.every((p) => p[1] > 3.0))).toBe(true);
      } else expect(ends).toEqual([]);
    }
  });
  it("runs the original livery's ocean blue band over the doors, as on the real unit", () => {
    // the doors kept the beige body colour, breaking the blue window band at every door
    const { json, bin } = parseGlb(d.build({ unit: "middleCar", livery: "original" }).toGlb("m"));
    const tris = collectTriangles(json, bin);
    for (const dc of DB472_MID_DOORS) {
      const x = DB472_MID_LENGTH / 2 - dc;
      // the door leaves' outer face stands proud of the body side
      const onDoor = (t: (typeof tris)[number]) => t.p.every((p) => Math.abs(p[0] - x) < DB472.doorW / 2 + 0.01 && Math.abs(p[2]) > 1.515);
      const ys = (t: (typeof tris)[number]) => t.p.map((p) => p[1]);
      expect(tris.some((t) => onDoor(t) && t.material === "panel" && Math.min(...ys(t)) < 2.4 && Math.max(...ys(t)) > 2.4)).toBe(true);
      expect(tris.some((t) => onDoor(t) && t.material === "body" && Math.min(...ys(t)) < 2.4 && Math.max(...ys(t)) > 2.4)).toBe(false);
    }
  });
});
