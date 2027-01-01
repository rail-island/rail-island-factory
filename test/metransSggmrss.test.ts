// The CD Cargo Sggmrss 90' (generator/metransSggmrss.ts, docs/models/metrans-sggmrss.md): its
// published figures, the two sections on three bogies with the Jacobs bogie under the
// articulation, the boxes on the spigots as stepped loads, the running number's check digit.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { SGGMRSS, SGGMRSS_NUMBER, metransSggmrss, uicCheckDigit } from "../generator/metransSggmrss";

const ID = "proc-vehicle-metrans-sggmrss";

describe("CD Cargo Sggmrss 90'", () => {
  const m = metransSggmrss();
  const glb = m.toGlb(ID);

  it("is a wagon registered with its figures", () => {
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

  it("carries a 45 ft box and two 20 ft boxes on the spigots, each unit's load stepped", () => {
    expect(m.loadParts!.map((l) => [l.part, l.steps])).toEqual([["load-goods-section0", 2], ["load-goods-section1", 2]]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin, { loads: "goods" }).filter((t) => t.load);
    const ys = tris.flatMap((t) => t.p.map((p) => p[1]));
    // on the loading plane (corner castings a few mm proud): the 45 ft box 9 ft 6 in high, the 20 ft ones 8 ft 6 in
    expect(Math.min(...ys)).toBeGreaterThan(SGGMRSS.deck - 0.01);
    const top = (front: boolean) => Math.max(...tris.flatMap((t) => t.p).filter((p) => p[0] > 0 === front).map((p) => p[1]));
    expect(top(true)).toBeCloseTo(SGGMRSS.deck + 0.005 + 2.896, 2);
    expect(top(false)).toBeCloseTo(SGGMRSS.deck + 0.005 + 2.591, 2);
    // the boxes keep to the published loading length of each unit, and the 20 ft pair stands where it is photographed
    const xs = (front: boolean) => tris.flatMap((t) => t.p).map((p) => p[0]).filter((x) => x > 0 === front).map(Math.abs);
    expect(Math.max(...xs(true)) - Math.min(...xs(true))).toBeLessThan(SGGMRSS.loadingLength);
    // (1.6..13.8 m, the door bars 0.08 m proud at both ends)
    expect(Math.abs(Math.min(...xs(false)) - 1.52)).toBeLessThan(0.03);
    expect(Math.abs(Math.max(...xs(false)) - 13.87)).toBeLessThan(0.03);
  });

  it("curves the side beam down from arches over the bogies, with coil springs bare beside the axle boxes", () => {
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin);
    // the lowest point of the web's plane near d on the +z side
    const edge = (d: number) => Math.min(...tris.filter((t) => t.material === "frame" && t.p.every((p) => p[2] > 1.19 && p[2] < 1.305) && Math.min(...t.p.map((p) => p[0])) <= d && Math.max(...t.p.map((p) => p[0])) >= d)
      .flatMap((t) => t.p.map((p) => p[1])));
    expect(edge(6)).toBeCloseTo(0.32, 2);
    expect(edge(1)).toBeGreaterThan(0.85);
    expect(edge(11.5)).toBeGreaterThan(0.85);
    // each half of the curve drops in several steps, no straight slant
    const steps = [1.7, 2.1, 2.5, 2.9, 3.3, 3.6].map(edge);
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeLessThan(steps[i - 1]!);
    expect(tris.filter((t) => t.material === "spring").length).toBeGreaterThan(3000);
  });

  it("shows the photographed wagon's number with its valid check digit", () => {
    const digits = SGGMRSS_NUMBER.replace(/\D/g, "");
    expect(digits).toHaveLength(12);
    expect(uicCheckDigit(digits)).toBe(Number(digits[11]));
    expect(digits).toBe("315449610924");
  });
});
