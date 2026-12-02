// The OBB 1099's running gear (generator/atObb1099.ts): the prototype runs on 760 mm,
// but the game lays one standard-gauge track, so its tyres must cover both rail heads.
// See docs/models/austria-locos.md.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

/** The standard-gauge rail heads, metres off the centreline (the game's running rail profile). */
const HEAD_IN = 0.7177;
const HEAD_OUT = 0.7897;

describe("the OBB 1099's wheels", () => {
  it("run with both rail heads under their tyres (regression: tyres on the 760 mm gauge)", () => {
    const m = DESIGNS.get("proc-vehicle-obb-1099")!.build();
    const { json, bin } = parseGlb(m.toGlb("t", "vehicle"));
    const zs = collectTriangles(json, bin).filter((t) => t.material === "tyre").flatMap((t) => t.p.map((q) => q[2]));
    for (const side of [-1, 1]) {
      const az = zs.filter((z) => z * side > 0).map(Math.abs);
      expect(az.length, `side ${side}`).toBeGreaterThan(0);
      expect(Math.min(...az), `side ${side}`).toBeLessThanOrEqual(HEAD_IN);
      expect(Math.max(...az), `side ${side}`).toBeGreaterThanOrEqual(HEAD_OUT);
    }
  });
});
