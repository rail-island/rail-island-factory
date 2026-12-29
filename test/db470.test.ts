// DB class 470 / 870 (generator/db470.ts): its cars, liveries, sides, budget and gauge. See docs/models/db-470.md.
import { describe, expect, it } from "vitest";
import { DB470, DB470_DESIGNS, DB470_END_DOORS, DB470_END_LENGTH, DB470_MID_DOORS, DB470_MID_LENGTH } from "../generator/db470";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = DB470_DESIGNS[0]!;
const tris = (params: Record<string, string>) => {
  const { json, bin } = parseGlb(d.build(params).toGlb("t"));
  return collectTriangles(json, bin);
};
/** UIC check digit: weights 2, 1, 2, ... from the right, the products' digits added up. */
const check = (n: string): number => {
  const sum = [...n].reverse().reduce((a, ch, i) => { const p = Number(ch) * (i % 2 ? 1 : 2); return a + Math.floor(p / 10) + (p % 10); }, 0);
  return (10 - (sum % 10)) % 10;
};

describe("the DB 470 / 870 unit", () => {
  it("is the end car by default, three cars of 65.52 m, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-db-470");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "livery")!.values.map((v) => v.value)).toEqual(["blue", "oceanBlue"]);
    expect(2 * DB470_END_LENGTH + DB470_MID_LENGTH).toBeCloseTo(65.52, 6);
    expect(DB470.endBogies![1] - DB470.endBogies![0]).toBeCloseTo(14.48, 6);
    expect(DB470.midBogies![1] - DB470.midBogies![0]).toBeCloseTo(13.06, 6);
    // conductor rail: no pantograph; the middle car unpowered, 1,280 kW for the unit
    expect(DB470.metro).toBe(true);
    expect(d.game).toMatchObject({ weight: 40, power: 640, maxspeed: 100 });
    expect(d.game!.variants).toEqual([{ params: { unit: "middleCar" }, weight: 31, power: 0 }, { params: { unit: "train" }, weight: 111, power: 1280 }]);
    // four double doors a side on every car
    expect(DB470_END_DOORS).toHaveLength(4);
    expect(DB470_MID_DOORS).toHaveLength(4);
  });

  it("carries valid running numbers in both liveries, on the end and the middle car", () => {
    const middle = DB470.middleCarAt!(3, 1)!;
    const numbers = [...Object.values(DB470.liveries), ...Object.values(middle.liveries!)].map((l) => l.number);
    expect(numbers).toEqual(["470 426-8", "470 128-0", "870 126-0", "870 128-6"]);
    for (const n of numbers) expect(check(n.slice(0, 7).replace(" ", ""))).toBe(Number(n.at(-1)));
  });

  it("draws every car in both liveries within the gauge, in budget, without z-fighting", () => {
    for (const livery of ["blue", "oceanBlue"]) for (const unit of ["endCar", "middleCar"]) {
      const m = d.build({ unit, livery }), glb = m.toGlb(unit), st = glbStats(glb);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1);
      expect(st.max[0] - st.min[0]).toBeCloseTo(unit === "endCar" ? DB470_END_LENGTH : DB470_MID_LENGTH, 1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("has the crew's door on the left side alone and a window in its place on the right", () => {
    const all = tris({ unit: "endCar" });
    // the pier behind the cab, 2.2 to 3.4 m behind the tip, above the waist
    const tip = DB470_END_LENGTH / 2 - 0.25;
    const at = (s: number, mat: string) => all.some((t) => t.material === mat && t.p.every((p) => p[2] * s > 1.4 && p[0] < tip - 2.1 && p[0] > tip - 3.5 && p[1] > 1.0 && p[1] < 3.1));
    expect(at(1, "glass")).toBe(true);
    expect(at(-1, "glass")).toBe(true);
    expect(at(-1, "edge")).toBe(true);
    expect(at(1, "edge")).toBe(false);
  });

  it("bends the outer windscreen panes round the corners", () => {
    const tip = DB470_END_LENGTH / 2 - 0.25;
    const glass = tris({ unit: "endCar" }).filter((t) => t.material === "cabGlass" && t.p.every((p) => p[0] > tip - 0.61));
    for (const s of [1, -1]) {
      const lat = glass.flatMap((t) => t.p.map((p) => p[2] * s));
      expect(Math.max(...lat)).toBeGreaterThan(1.42);
      expect(glass.some((t) => t.p.some((p) => p[2] * s > 1.42 && p[0] < tip - 0.55))).toBe(true);
    }
  });

  it("marks the first-class middle car: a cream window band, or a yellow line", () => {
    const up = (livery: string, unit: string, mat: string) => tris({ livery, unit }).some((t) => t.material === mat && t.p.every((p) => Math.abs(p[2]) > 1.4 && p[1] > 2.0 && p[1] < 3.12));
    expect(up("blue", "middleCar", "line")).toBe(true);
    expect(up("blue", "endCar", "line")).toBe(false);
    expect(tris({ livery: "oceanBlue", unit: "middleCar" }).some((t) => t.material === "yellow")).toBe(true);
    expect(tris({ livery: "oceanBlue", unit: "endCar" }).some((t) => t.material === "yellow")).toBe(false);
  });

  it("lays the unit out over its couplers without gangways and keeps the distant model in its budget", () => {
    const t = d.build({ unit: "train" }), st = glbStats(t.toGlb("t"));
    expect(st.max[0] - st.min[0]).toBeCloseTo(65.52, 1);
    expect(t.rig?.joints ?? []).toEqual([]);
    expect(buildLodModel(d, { unit: "train" }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
  });
});
