// The Metrans Sggmrss 90' (generator/metransSggmrss.ts, docs/models/metrans-sggmrss.md): its
// published figures, the two sections on three bogies with the Jacobs bogie under the
// articulation, the boxes on the spigots as stepped loads, the running number's check digit.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { SGGMRSS, SGGMRSS_NUMBER, metransSggmrss, uicCheckDigit } from "../generator/metransSggmrss";

const ID = "proc-vehicle-metrans-sggmrss";

describe("Metrans Sggmrss 90'", () => {
  const m = metransSggmrss();
  const glb = m.toGlb(ID);

  it("is a draft wagon registered with its figures", () => {
    const d = DESIGNS.get(ID)!;
    expect(d.catalog?.group).toBe("wagon");
    expect(d.references).toBe("metrans-sggmrss");
    expect(d.game).toMatchObject({ weight: 29.5, power: 0, maxspeed: 120 });
  });

  it("spans 29.59 m over its buffers at rest, its frame to the loading plane", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(SGGMRSS.overBuffers, 2);
    expect(s.max[1]).toBeLessThan(1.3);
  });

  it("rides two sections on three bogies 12.025 m apart, the middle one under the articulation", () => {
    const rig = m.rig!;
    expect(rig.sections!.map((s) => s.node)).toEqual(["section0", "section1"]);
    expect(rig.joints).toHaveLength(1);
    expect(rig.supports!.map((s) => s.x)).toEqual([-SGGMRSS.pivots, 0, SGGMRSS.pivots]);
    expect(rig.supports!.map((s) => s.sections)).toEqual([[1], [0, 1], [0]]);
    for (const s of rig.supports!) expect(s.axles).toBe(2);
  });

  it("carries a 40 ft box and two 20 ft boxes on the spigots, each unit's load stepped", () => {
    expect(m.loadParts!.map((l) => [l.part, l.steps])).toEqual([["load-goods-section0", 2], ["load-goods-section1", 2]]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin, { loads: "goods" }).filter((t) => t.load);
    const ys = tris.flatMap((t) => t.p.map((p) => p[1]));
    // on the loading plane (corner castings a few mm proud), 2.591 m high boxes
    expect(Math.min(...ys)).toBeGreaterThan(SGGMRSS.deck - 0.01);
    expect(Math.max(...ys)).toBeCloseTo(SGGMRSS.deck + 0.005 + 2.591, 2);
  });

  it("shows a valid UIC running number", () => {
    const digits = SGGMRSS_NUMBER.replace(/\D/g, "");
    expect(digits).toHaveLength(12);
    expect(uicCheckDigit(digits)).toBe(Number(digits[11]));
    // the type photographed: CD Cargo's 31 54 4961 092-4
    expect(uicCheckDigit("31544961092")).toBe(4);
  });
});
