// The curved ends of the world tram kit (docs/models/world-trams.md "Curved faces").

import { describe, expect, it } from "vitest";
import { worldTram, worldTramLod, checkSpec, type WorldTramSpec } from "../generator/worldTramKit";
import { combinoSupraSpec } from "../generator/worldTramsEurope";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import type { BusFace } from "../generator/busFace";

const face = (s: WorldTramSpec, dJoin = 1.5): BusFace => ({
  bands: [[s.floor, 0.8, "skirt"], [0.8, 3.0, "body"]], roof: "roof",
  face: {
    dJoin, dSide: 0.9, profile: [[s.floor, 0.1], [0.9, 0], [2.7, 0.3], [3.1, 0.6], [s.height, dJoin]], corner: [[s.floor, 0.5], [s.height, 0.6]], bulge: 0.06,
    rows: [0.6, 0.9, 1.3, 1.9, 2.5, 2.9, 3.1, 3.25], roofFrom: 3.0, panes: [{ lat: [-0.9, 0.9], y: [1.3, 2.6], r: 0.15 }], lamps: [[-0.8, 0.9, 0.08, "lampHead"], [0.8, 0.9, 0.08, "lampHead"]],
  },
});

/** A short faced car: one section, a door behind the join, two listed windows. */
function car(): WorldTramSpec {
  const s = combinoSupraSpec();
  return {
    ...s, sections: [12], doors: [[5.2, 6.5]], trucks: [{ at: 3, kind: "bogie", wb: 1.8 }, { at: 9, kind: "bogie", wb: 1.8 }], collector: { kind: "none" }, roofBoxes: [],
    faces: { front: face(s) }, sideWindows: () => [{ u: [1.8, 4.8], y: [1.1, 2.8] }, { u: [7, 10.2], y: [1.1, 2.8], round: 0.1 }],
  };
}

describe("a tram's curved faces", () => {
  it("replace both ends of a double-ended car at its true length, without overlaps", () => {
    const s = car();
    expect(checkSpec(s)).toEqual([]);
    const m = worldTram(s);
    const glb = toGlb("proc-vehicle-siemens-combino-supra", m);
    const { min, max } = triBounds(readTriangles(glb));
    // the bodies' 12 m and a coupler at each end
    expect(max[0]).toBeLessThan(6.3);
    expect(min[0]).toBeCloseTo(-max[0], 3);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(worldTramLod(s, 100).triangleCount()).toBeLessThanOrEqual(100);
  });

  it("refuse a door in the face and a join that leans back", () => {
    expect(checkSpec({ ...car(), doors: [[0.75, 2.05]] })).toContain("door 0.75: off the straight side");
    const f = face(car());
    expect(() => worldTram({ ...car(), faces: { front: { ...f, face: { ...f.face, joinBack: [[0.3, 1], [3.4, 1.5]] } } } })).toThrow("joinBack");
  });
});
