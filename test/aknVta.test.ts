// AKN VTA (generator/aknVta.ts): its parts, budget, gauge, front and paint. See docs/models/akn-vta.md.
import { describe, expect, it } from "vitest";
import { VTA, VTA_CAR, VTA_DESIGNS, VTA_LENGTH, VTA_PIVOTS, VTA_SIDES } from "../generator/aknVta";
import { VTA_BODY, VTA_JOIN, VTA_LAMPS, VTA_REACH, VTA_RECESS, VTA_SCREEN, VTA_SIGN, VTA_WAIST } from "../generator/aknVtaFace";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = VTA_DESIGNS[0]!;

describe("the AKN VTA unit", () => {
  it("is one part by default and two for the unit, a diesel with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-akn-vta");
    expect(d.references).toBe("akn-vta");
    const unit = d.params!.find((p) => p.name === "unit")!;
    expect(unit.default).toBe("endCar");
    expect(unit.values.map((v) => v.value)).toEqual(["endCar", "train"]);
    expect(VTA.traction).toBe("diesel");
    expect(d.game).toMatchObject({ weight: 27.7, power: 242.5, maxspeed: 105 });
    const train = d.game!.variants!.find((v) => v.params.unit === "train")!;
    expect(train.weight).toBeCloseTo(55.4, 6);
    expect(train.power).toBe(485);
    // the cab bogie stands 12.46 m from the joint's
    expect(VTA_CAR - VTA_REACH - VTA_JOIN - VTA.endBogies![0]).toBeCloseTo(VTA_PIVOTS, 6);
  });

  it("draws the part and the unit over their couplers, within the gauge and the budget, without z-fighting", () => {
    for (const [unit, cars, length] of [["endCar", 1, VTA_CAR], ["train", 2, VTA_LENGTH]] as const) {
      const m = d.build({ unit }), glb = m.toGlb(unit), st = glbStats(glb);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      expect(st.max[0] - st.min[0]).toBeCloseTo(length, 1);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.04);
      expect(st.max[1]).toBeLessThanOrEqual(3.9);
      expect(findCoplanarOverlaps(glb), unit).toEqual([]);
      expect(buildLodModel(d, { unit }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("hinges the two parts over one shared bogie", () => {
    expect(d.build({ unit: "train" }).rig!.sections).toHaveLength(2);
    expect(VTA.jacobs).toBe(true);
  });

  it("has two double doors a side, four windows between them and two behind", () => {
    const [front, rear] = VTA_SIDES.doors;
    expect(VTA_SIDES.windows.filter(([a, e]) => a > front![1] && e < rear![0])).toHaveLength(4);
    expect(VTA_SIDES.windows.filter(([a]) => a > rear![1])).toHaveLength(2);
  });

  it("has the VTA's face: the sign over a wide screen, square lamp units over an open coupler recess", () => {
    expect(VTA_SCREEN.lat[1] - VTA_SCREEN.lat[0]).toBeGreaterThan(2.4);
    expect(VTA_SIGN.y[0]).toBeGreaterThan(VTA_SCREEN.y[1]);
    expect(VTA_LAMPS.tail).toBeLessThan(VTA_LAMPS.head);
    expect(VTA_RECESS.top).toBeLessThan(VTA_LAMPS.y[0]);
    const { json, bin } = parseGlb(d.build().toGlb("t")), tris = collectTriangles(json, bin), tip = VTA_CAR / 2 - VTA_REACH;
    // no white skin stands across the recess in front
    const across = tris.filter((t) => t.material === "white" && t.p.every((p) => p[0] > tip - 0.05 && Math.abs(p[2]) < VTA_RECESS.hw - 0.02 && p[1] < VTA_RECESS.top - 0.02));
    expect(across).toEqual([]);
    // red over the waist, the livery's lines on the face's corners as well as the sides
    expect(tris.some((t) => t.material === "red" && t.p.every((p) => p[0] > tip - 0.1 && p[1] >= VTA_WAIST - 1e-6))).toBe(true);
    for (const mat of ["stripeBlue", "stripeRed"]) for (const s of [1, -1]) {
      const x = tris.filter((t) => t.material === mat).flatMap((t) => t.p.filter((p) => p[2] * s > VTA_BODY.W - 0.15).map((p) => p[0]));
      expect(Math.max(...x)).toBeGreaterThan(tip - 0.2);
      expect(Math.min(...x)).toBeLessThan(tip - 1.4);
    }
  });
});
