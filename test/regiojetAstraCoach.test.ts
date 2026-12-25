// RegioJet's Astra coach (generator/regiojetAstraCoach.ts, docs/models/regiojet-astra-coach.md):
// its stencilled figures, its running number's check digit, the measured layout and paint, and
// a clean, deterministic build within the coach budget. What it looks like: face-regiojet-astra-coach.
import { describe, expect, it } from "vitest";
import { designGlb, DESIGNS } from "../generator/generate";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { RJ_ASTRA_BANDS, RJ_ASTRA_BOGIE, RJ_ASTRA_BOGIES, RJ_ASTRA_DOOR, RJ_ASTRA_LENGTH, RJ_ASTRA_NUMBER, RJ_ASTRA_WINDOWS } from "../generator/regiojetAstraCoach";

const ID = "proc-vehicle-regiojet-astra-coach";

/** The UIC check digit over the first eleven digits (weights 2, 1, 2, ... from the left). */
function uicCheck(num: string): number {
  const d = num.replace(/\D/g, "").slice(0, 11).split("").map(Number);
  const sum = d.reduce((acc, x, i) => acc + [...String(x * (i % 2 === 0 ? 2 : 1))].reduce((a, c) => a + Number(c), 0), 0);
  return (10 - (sum % 10)) % 10;
}

describe("RegioJet Astra coach", () => {
  it("carries the photographed coach's valid number", () => {
    expect(RJ_ASTRA_NUMBER).toBe("61 81 20-90 013-8");
    expect(uicCheck(RJ_ASTRA_NUMBER)).toBe(8);
  });

  it("has the stencilled length, bogie centres and game figures", () => {
    expect(RJ_ASTRA_LENGTH).toBe(26.4);
    expect(RJ_ASTRA_BOGIES[1] - RJ_ASTRA_BOGIES[0]).toBeCloseTo(19.0, 6);
    expect(RJ_ASTRA_BOGIE.wb).toBe(2.56);
    expect(2 * RJ_ASTRA_BOGIE.r).toBeCloseTo(0.92, 6);
    const supports = DESIGNS.get(ID)!.build().rig?.supports ?? [];
    expect(supports.map((x) => x.x)).toEqual([3.7 - 13.2, 22.7 - 13.2].map((x) => expect.closeTo(x, 3)));
    expect(DESIGNS.get(ID)!.game).toMatchObject({ weight: 46, power: 0, maxspeed: 200 });
    const s = glbStats(designGlb(ID));
    expect(s.max[0] - s.min[0]).toBeCloseTo(RJ_ASTRA_LENGTH, 2);
    expect(s.min[1]).toBeCloseTo(0, 3);
    expect(s.max[1]).toBeLessThanOrEqual(4.3);
    expect(s.max[2]).toBeCloseTo(-s.min[2]!, 4);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.0);
    expect(s.triangles).toBeLessThanOrEqual(16_000);
  });

  it("lays out nine big windows at the measured pitch, a narrow one and a blank wall at each end", () => {
    const bigs = RJ_ASTRA_WINDOWS.filter((w) => w.d1 - w.d0 > 1.2);
    expect(bigs.length).toBe(9);
    for (let k = 1; k < bigs.length; k++) expect(bigs[k]!.d0 - bigs[k - 1]!.d0).toBeCloseTo(1.917, 6);
    expect(RJ_ASTRA_WINDOWS.filter((w) => w.d1 - w.d0 < 1).length).toBe(2);
    // two metres of blank wall between each door and its nearest window
    expect(RJ_ASTRA_WINDOWS[0]!.d0 - RJ_ASTRA_DOOR.x1).toBeGreaterThan(1.9);
    expect(RJ_ASTRA_LENGTH - RJ_ASTRA_DOOR.x1 - RJ_ASTRA_WINDOWS[10]!.d1).toBeGreaterThan(1.9);
    for (let k = 1; k < RJ_ASTRA_WINDOWS.length; k++) expect(RJ_ASTRA_WINDOWS[k]!.d0).toBeGreaterThan(RJ_ASTRA_WINDOWS[k - 1]!.d1 + 0.2);
  });

  it("paints yellow under and over the anthracite window band", () => {
    expect(RJ_ASTRA_BANDS).toEqual({ foot: 0.965, band: 1.995, bandTop: 3.1, eave: 3.6 });
  });

  it("builds without z-fighting, the same bytes twice, and a distant model within budget", () => {
    const glb = designGlb(ID);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(glb, 1e-3, { interiors: true })).toEqual([]);
    expect(Buffer.from(designGlb(ID)).equals(Buffer.from(glb))).toBe(true);
    expect(DESIGNS.get(ID)!.buildLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
