// The MTR Airport Express (generator/mtrAirportExpress.ts): its cars, budget, gauge and paint. See docs/models/mtr-airport-express.md.
import { describe, expect, it } from "vitest";
import { AEL_END_LENGTH, AEL_MID_LENGTH, MTR_AIRPORT_EXPRESS, MTR_AIRPORT_EXPRESS_DESIGNS } from "../generator/mtrAirportExpress";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = MTR_AIRPORT_EXPRESS_DESIGNS[0]!;

describe("the MTR Airport Express", () => {
  it("is the E car by default, with the published lengths and the 1998 figures", () => {
    expect(d.id).toBe("proc-vehicle-mtr-airport-express");
    expect(d.references).toBe("mtr-airport-express");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "cars")!.default).toBe("4");
    expect(Math.max(...d.params!.find((p) => p.name === "cars")!.values.map((v) => Number(v.value)))).toBe(8);
    // 184.2 m for eight cars: two E/K cars of 24.6 m and six of 22.5 m
    expect(2 * AEL_END_LENGTH + 6 * AEL_MID_LENGTH).toBeCloseTo(184.2, 6);
    expect(d.game).toMatchObject({ maxspeed: 135 });
    expect(MTR_AIRPORT_EXPRESS.cabFace).toBeDefined();
  });

  it("has light blue glass, a wiper upright on each side pane and the white board halfway up the centre pane", () => {
    const face = MTR_AIRPORT_EXPRESS.cabFace!;
    const pal = MTR_AIRPORT_EXPRESS.liveries.airportExpress!.palette;
    // the glass is light: its colour's lightness well above the dark mask's
    const light = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    for (const k of ["screen", "glass"]) expect(light(pal[k]!.color!)).toBeGreaterThan(3 * 0x70);
    // two wipers, each a narrow upright strip over most of its side pane's height (0.66 .. 1.28 across)
    const wipers = face.decals!.filter((x) => x.mat === "wiper");
    expect(wipers).toHaveLength(2);
    for (const w of wipers) {
      const lats = w.pts.map(([l]) => Math.abs(l)), ys = w.pts.map(([, y]) => y);
      expect(Math.min(...lats)).toBeGreaterThan(0.66);
      expect(Math.max(...lats) - Math.min(...lats)).toBeLessThan(0.1);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1.0);
    }
    // the destination board centred on the centre pane (1.62 .. 3.02 high)
    const board = face.decals!.find((x) => x.mat === "display")!;
    const ys = board.pts.map(([, y]) => y);
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo((1.62 + 3.02) / 2, 1);
  });

  it("draws every car 3.1 m wide, in budget, without z-fighting", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const glb = d.build({ unit }).toGlb(unit);
      const st = glbStats(glb);
      expect(st.triangles).toBeLessThanOrEqual(16000);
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
