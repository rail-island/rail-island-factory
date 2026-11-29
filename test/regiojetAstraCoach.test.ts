// RegioJet's Astra coach (generator/regiojetAstraCoach.ts, docs/models/regiojet-astra-coach.md):
// its stencilled figures, its running number's check digit, the measured layout and paint, and
// a clean, deterministic build within the coach budget.
import { describe, expect, it } from "vitest";
import { designGlb, DESIGNS } from "../generator/generate";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { LEFT_LAYOUT, RIGHT_LAYOUT, RJ_ASTRA_BANDS, RJ_ASTRA_BOGIE, RJ_ASTRA_LENGTH, RJ_ASTRA_NUMBER, regiojetAstraSpec } from "../generator/regiojetAstraCoach";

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
    const spec = regiojetAstraSpec();
    expect(spec.body.length).toBe(26.4);
    expect(spec.body.bogies[1] - spec.body.bogies[0]).toBeCloseTo(19.0, 6);
    // the Astra bogie, not the kit's: the stencilled 2.56 m wheelbase on 920 mm wheels
    expect(spec.bogie).toBeDefined();
    expect(RJ_ASTRA_BOGIE.wb).toBe(2.56);
    expect(2 * RJ_ASTRA_BOGIE.r).toBeCloseTo(0.92, 6);
    const supports = DESIGNS.get(ID)!.build().rig?.supports ?? [];
    expect(supports.map((x) => x.x)).toEqual([3.7 - 13.2, 22.7 - 13.2].map((x) => expect.closeTo(x, 3)));
    expect(DESIGNS.get(ID)!.game).toMatchObject({ weight: 46, power: 0, maxspeed: 200 });
    const s = glbStats(designGlb(ID));
    expect(s.max[0] - s.min[0]).toBeCloseTo(RJ_ASTRA_LENGTH, 1);
    expect(s.max[1]).toBeLessThanOrEqual(4.7);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
    expect(s.triangles).toBeLessThanOrEqual(16_000);
  });

  it("lays out nine big windows at the seat-pair pitch on each side, a narrow one at each end", () => {
    for (const lay of [RIGHT_LAYOUT, LEFT_LAYOUT]) {
      const bigs = lay.windows.filter(([a, b]) => b - a > 1.2);
      expect(bigs.length).toBe(9);
      for (let k = 1; k < bigs.length; k++) expect(bigs[k]![0] - bigs[k - 1]![0]).toBeCloseTo(1.92, 6);
      expect(lay.windows.filter(([a, b]) => b - a < 1).length).toBe(2);
      // the windows stay clear of the doors (0.72 - 1.68 m from either end) and of each other
      const all = [...lay.windows].sort((p, q) => p[0] - q[0]);
      expect(all[0]![0]).toBeGreaterThan(1.68);
      expect(all[all.length - 1]![1]).toBeLessThan(RJ_ASTRA_LENGTH - 1.68);
      for (let k = 1; k < all.length; k++) expect(all[k]![0]).toBeGreaterThan(all[k - 1]![1]);
    }
  });

  it("paints yellow under and over the anthracite window band", () => {
    const bands = regiojetAstraSpec().bands;
    const at = (y: number) => bands.find(([a, b]) => y >= a && y < b)![2];
    expect(at(1.5)).toBe("rjYellow");
    expect(at(2.5)).toBe("grey");
    expect(at(3.4)).toBe("rjYellow");
    expect(at(3.9)).toBe("roof");
    expect(RJ_ASTRA_BANDS.band).toBeCloseTo(1.99, 6);
  });

  it("builds without z-fighting, the same bytes twice, and a distant model within budget", () => {
    const glb = designGlb(ID);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(glb, 1e-3, { interiors: true })).toEqual([]);
    expect(Buffer.from(designGlb(ID)).equals(Buffer.from(glb))).toBe(true);
    expect(DESIGNS.get(ID)!.buildLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
