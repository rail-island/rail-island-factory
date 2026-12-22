// CP series 2500 (generator/cp2500.ts): its liveries, figures, length, gauge, budget, pantographs and paint. See docs/models/cp-2500.md.
import { describe, expect, it } from "vitest";
import { CP2500_DESIGNS, CP2500_HALF } from "../generator/cp2500";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { RAIL_COLLECTOR_TOP } from "../generator/collector";
import { parseGlb } from "../generator/glbParse";

const d = CP2500_DESIGNS[0]!;

describe("the CP 2500 electric locomotive", () => {
  it("has the published figures and two liveries, CP orange the default", () => {
    expect(d.id).toBe("proc-vehicle-cp-2500");
    expect(d.references).toBe("cp-2500");
    const livery = d.params!.find((p) => p.name === "livery")!;
    expect(livery.default).toBe("orange");
    expect(livery.values.map((v) => v.value)).toEqual(["orange", "original"]);
    // 72 t, 2,053 kW at the wheels, 120 km/h
    expect(d.game).toMatchObject({ weight: 72, power: 2053, maxspeed: 120 });
    expect(2 * CP2500_HALF).toBeCloseTo(15.38, 6);
  });

  it("draws both liveries at 15.38 m over the buffers, within the gauge and the budget, without z-fighting", () => {
    for (const livery of ["orange", "original"]) {
      const glb = d.build({ livery }).toGlb(livery);
      const st = glbStats(glb);
      expect(st.max[0] - st.min[0]).toBeCloseTo(15.38, 2);
      expect(st.triangles).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      // the raised pantograph reaches the game's contact wire
      expect(st.max[1]).toBeCloseTo(RAIL_COLLECTOR_TOP, 1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(buildLodModel(d, { livery }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("stands on the rail: no wheel reaches below it", () => {
    for (const livery of ["orange", "original"]) expect(glbStats(d.build({ livery }).toGlb(livery)).min[1]).toBeCloseTo(0, 4);
  });

  it("paints the white stripes on the orange faces only, the winged emblem on the original only", () => {
    const names = (livery: string): string[] => (parseGlb(d.build({ livery }).toGlb(livery)).json.materials ?? []).map((m: { name?: string }) => m.name ?? "");
    expect(names("orange")).toContain("stripe");
    expect(names("orange")).not.toContain("bronze");
    expect(names("original")).toContain("bronze");
    expect(names("original")).not.toContain("stripe");
  });
});
