// CP series 2240 (generator/cp2240.ts): its figures, cars, gauge, face and liveries. See docs/models/cp-2240.md.
import { describe, expect, it } from "vitest";
import { CP2240, CP2240_DESIGNS } from "../generator/cp2240";
import { CP2240_END, CP2240_END_LENGTH, CP2240_MID_LENGTH, CP2240_MIDDLE } from "../generator/cp2240Car";
import { CP2240_OPENING, cp2240Chevrons } from "../generator/cp2240Face";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { shinkansenTrain } from "../generator/shinkansen";

const d = CP2240_DESIGNS[0]!;

describe("the CP 2240 unit", () => {
  it("is the driving trailer by default and three cars of 71.07 m, 135.7 t and 1,281 kW as a unit", () => {
    expect(d.id).toBe("proc-vehicle-cp-2240");
    expect(d.params!.map((p) => [p.name, p.default])).toEqual([["unit", "endCar"], ["livery", "regional"]]);
    expect(2 * CP2240_END_LENGTH + CP2240_MID_LENGTH).toBeCloseTo(71.07, 6);
    expect(d.game).toMatchObject({ weight: 40, power: 0, maxspeed: 120 });
    for (const livery of [undefined, "original"]) {
      const of = (unit: string) => d.game!.variants!.find((v) => v.params.unit === unit && v.params.livery === livery)!;
      expect(of("middleCar").power).toBe(1281);
      expect(of("train").power).toBe(1281);
      expect(of("train").weight).toBeCloseTo(135.7, 6);
    }
    expect(shinkansenTrain(CP2240, 3).map((s) => s.pantograph)).toEqual([false, true, false]);
  });

  it("draws every car in both liveries within the gauge, in budget and without flicker", () => {
    for (const livery of ["regional", "original"]) for (const [unit, length] of [["endCar", CP2240_END_LENGTH], ["middleCar", CP2240_MID_LENGTH]] as const) {
      const m = d.build({ unit, livery }), glb = m.toGlb(unit), st = glbStats(glb);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      expect(st.max[0] - st.min[0]).toBeCloseTo(length, 1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });

  it("couples the unit at its published length and keeps the distant model in budget", () => {
    const glb = d.build({ unit: "train" }).toGlb("t"), st = glbStats(glb);
    expect(st.max[0] - st.min[0]).toBeCloseTo(71.07, 1);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const unit of ["endCar", "middleCar", "train"]) expect(buildLodModel(d, { unit }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
  });

  it("sinks the windscreen behind its frame", () => {
    const g = parseGlb(d.build({}).toGlb("t")), pts = (mat: string) => collectTriangles(g.json, g.bin).filter((t) => t.material === mat).flatMap((t) => t.p);
    // the foremost points at mid height near the centre: the glass; and the moulding just over the opening
    const glass = Math.max(...pts("cabGlass").map((p) => p[0]));
    const sill = Math.max(...pts("shell").filter((p) => Math.abs(p[1] - CP2240_OPENING.y[0]) < 0.02 && Math.abs(p[2]) < 0.7).map((p) => p[0]));
    expect(sill - glass).toBeGreaterThan(0.06);
  });

  it("cuts the chevrons off over the lamp panel", () => {
    const bars = cp2240Chevrons();
    expect(bars).toHaveLength(5);
    for (const [lat, y] of bars.flat()) { expect(Math.abs(lat)).toBeLessThan(1.27); expect(y).toBeGreaterThan(1.67); }
  });

  it("sets two doors a side on a driving trailer and one on the motor car, a window strip between each", () => {
    for (const [l, doors] of [[CP2240_END, 2], [CP2240_MIDDLE, 1]] as const) {
      expect(l.doors).toHaveLength(doors);
      expect(l.windows).toHaveLength(doors + 1);
      l.doors.forEach(([a, e], i) => { expect(l.windows[i]![1]).toBeLessThan(a); expect(l.windows[i + 1]![0]).toBeGreaterThan(e); });
    }
  });
});
