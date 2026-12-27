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
const LIVERIES = ["paulista", "fepasa", "olive", "fepasaBlue", "fepasaWhite", "papoAmarelo", "rffsa"];
/** The liveries of the years before the second headlight. */
const SINGLE_LAMP = ["olive", "papoAmarelo"];

describe("the GE 2-C+C-2 V8 electric locomotive", () => {
  it("has the published figures and seven liveries, the Companhia Paulista's the default", () => {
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

  it("carries one headlight an end in the early liveries, a pair in the later ones", () => {
    // how near the lamp glass comes to the centre line: across it for the single lamp, clear of it for the pair
    const nearest = (livery: string): number => {
      const { json, bin } = parseGlb(d.build({ livery }).toGlb(livery));
      const lamp = json.materials!.find((m: { name?: string }) => m.name === "lampHead")!.pbrMetallicRoughness!.baseColorFactor!;
      const glass = collectTriangles(json, bin).filter((t) => t.color.every((c, i) => Math.abs(c - lamp[i]!) < 1e-6));
      expect(glass.length).toBeGreaterThan(0);
      return Math.min(...glass.flatMap((t) => t.p.map((p) => Math.abs(p[2]))));
    };
    for (const livery of SINGLE_LAMP) expect(nearest(livery)).toBeLessThan(0.01);
    for (const livery of LIVERIES.filter((l) => !SINGLE_LAMP.includes(l))) expect(nearest(livery)).toBeGreaterThan(0.04);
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
    expect(names("papoAmarelo")).toEqual(expect.arrayContaining(["v8Blue", "v8Yellow", "v8Metal"]));
    expect(names("rffsa")).toEqual(expect.arrayContaining(["v8Red", "v8Yellow", "v8Metal", "v8Grey"]));
  });

  it("paints the Central's whole door fairing yellow, and the RFFSA's stripes down to a V on the door", () => {
    /** The paint's corners on the fairing's face at the +x end, within `half` of the centre line and under the headlights. */
    const heights = (livery: string, half: number): number[] => {
      const { json, bin } = parseGlb(d.build({ livery }).toGlb(livery));
      const yellow = json.materials!.find((m: { name?: string }) => m.name === "v8Yellow")!.pbrMetallicRoughness!.baseColorFactor!;
      return collectTriangles(json, bin).filter((t) => t.color.every((c, i) => Math.abs(c - yellow[i]!) < 1e-6))
        .flatMap((t) => t.p).filter((p) => p[0] > V8_LENGTH / 2 - 1.3 && p[1] >= 1.5 - 1e-6 && p[1] < 2.5 && Math.abs(p[2]) <= half).map((p) => p[1]);
    };
    expect(Math.min(...heights("papoAmarelo", 0.371))).toBeCloseTo(1.5, 3);
    expect(Math.min(...heights("rffsa", 0.01))).toBeCloseTo(1.66, 3);
    // the upper stripe's foot at the centre line, well under its height at the fairing's edge (2.5)
    expect(heights("rffsa", 0.01).some((y) => Math.abs(y - 2.08) < 1e-3)).toBe(true);
  });
});
