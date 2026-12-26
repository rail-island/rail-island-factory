// The GE 2-C+C-2 "V8" (generator/geV8.ts): its liveries, figures, length, gauge, budget, pantographs, ends and paint. See docs/models/ge-v8.md.
import { describe, expect, it } from "vitest";
import { GE_V8_DESIGNS, V8_LENGTH } from "../generator/geV8";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { RAIL_COLLECTOR_TOP } from "../generator/collector";
import { parseGlb } from "../generator/glbParse";
import { collectTriangles } from "../generator/glbTriangles";

const d = GE_V8_DESIGNS[0]!;
const LIVERIES = ["paulista", "fepasa", "olive", "fepasaBlue", "fepasaWhite"];

describe("the GE 2-C+C-2 V8 electric locomotive", () => {
  it("has the published figures and five liveries, the Companhia Paulista's the default", () => {
    expect(d.id).toBe("proc-vehicle-ge-v8");
    expect(d.references).toBe("ge-v8-paulista");
    const livery = d.params!.find((p) => p.name === "livery")!;
    expect(livery.default).toBe("paulista");
    expect(livery.values.map((v) => v.value)).toEqual(LIVERIES);
    // 165 t, 3,817 hp, 145 km/h
    expect(d.game).toMatchObject({ weight: 165, power: 2846, maxspeed: 145 });
    expect(V8_LENGTH).toBeCloseTo(23.101, 6);
  });

  it("draws every livery at 23.101 m over the couplers, on the rail, within the gauge and the budget, without z-fighting", () => {
    for (const livery of LIVERIES) {
      const glb = d.build({ livery }).toGlb(livery);
      const st = glbStats(glb);
      expect(st.max[0]).toBeCloseTo(V8_LENGTH / 2, 3);
      expect(st.min[0]).toBeCloseTo(-V8_LENGTH / 2, 3);
      expect(st.min[1]).toBeCloseTo(0, 4);
      expect(st.triangles).toBeLessThanOrEqual(16000);
      expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(3.1 + 1e-6);
      expect(st.max[1]).toBeCloseTo(RAIL_COLLECTOR_TOP, 1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(buildLodModel(d, { livery }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });

  it("carries one headlight an end as delivered, a pair in the later liveries", () => {
    // how near the lamp glass comes to the centre line: across it for the single lamp, clear of it for the pair
    const nearest = (livery: string): number => {
      const { json, bin } = parseGlb(d.build({ livery }).toGlb(livery));
      const lamp = json.materials!.find((m: { name?: string }) => m.name === "lampHead")!.pbrMetallicRoughness!.baseColorFactor!;
      const glass = collectTriangles(json, bin).filter((t) => t.color.every((c, i) => Math.abs(c - lamp[i]!) < 1e-6));
      expect(glass.length).toBeGreaterThan(0);
      return Math.min(...glass.flatMap((t) => t.p.map((p) => Math.abs(p[2]))));
    };
    expect(nearest("olive")).toBeLessThan(0.01);
    for (const livery of LIVERIES.filter((l) => l !== "olive")) expect(nearest(livery)).toBeGreaterThan(0.04);
  });

  it("stands on two driving frames and two guiding trucks", () => {
    expect(d.build().rig?.supports?.length).toBe(4);
  });

  it("wears the light field in the Paulista's blue only, the black foot in FEPASA's red only", () => {
    const names = (livery: string): string[] => (parseGlb(d.build({ livery }).toGlb(livery)).json.materials ?? []).map((m: { name?: string }) => m.name ?? "");
    expect(names("paulista")).toEqual(expect.arrayContaining(["v8Blue", "v8Cream"]));
    expect(names("paulista")).not.toContain("v8Red");
    expect(names("fepasa")).toEqual(expect.arrayContaining(["v8Red", "v8Black"]));
    expect(names("fepasa")).not.toContain("v8Cream");
    expect(names("olive")).toEqual(expect.arrayContaining(["v8Olive", "v8Stripe"]));
    expect(names("fepasaBlue")).toEqual(expect.arrayContaining(["v8Blue", "v8Cream"]));
    expect(names("fepasaWhite")).toEqual(expect.arrayContaining(["v8White", "v8Dark", "v8Orange", "v8Roof"]));
  });
});
