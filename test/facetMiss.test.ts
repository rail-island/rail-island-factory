// The placers' bounding-box test (generator/facetMiss.ts) may only skip facets they would
// have rejected themselves, or a decal lands on another facet and a model's bytes change.
import { describe, expect, it } from "vitest";
import { facetMisses } from "../generator/facetMiss.ts";

describe("facetMisses", () => {
  it("never skips a facet the placers' own tolerance takes", () => {
    // a small deterministic generator: the test must not depend on Math.random
    let seed = 7;
    const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let taken = 0;
    for (let n = 0; n < 20000; n++) {
      const [au, av, bu, bv, cu, cv] = Array.from({ length: 6 }, () => next() * 4 - 2) as [number, number, number, number, number, number];
      const k1 = next() * 1.4 - 0.2, k2 = next() * 1.4 - 0.2, k0 = 1 - k1 - k2;
      if (k0 < -1e-6 || k1 < -1e-6 || k2 < -1e-6) continue;
      taken++;
      expect(facetMisses(au * k0 + bu * k1 + cu * k2, av * k0 + bv * k1 + cv * k2, au, av, bu, bv, cu, cv)).toBe(false);
    }
    expect(taken).toBeGreaterThan(1000);
  });

  it("skips a facet well clear of the point", () => {
    expect(facetMisses(2, 0.5, 0, 0, 1, 0, 0, 1)).toBe(true);
    expect(facetMisses(0.5, -1, 0, 0, 1, 0, 0, 1)).toBe(true);
  });
});
