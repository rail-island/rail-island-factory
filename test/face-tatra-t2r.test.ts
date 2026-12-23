// What tells the Tatra T2R from the kit's other trams (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { checkSpec, tramLength } from "../generator/worldTramKit";
import { tatraT2rSpec } from "../generator/worldTramsEurope";

const ID = "proc-vehicle-tatra-t2r";

describe.each(["liberec", "liberec90", "brno"])("the Tatra T2R, %s", (livery) => {
  const m = DESIGNS.get(ID)!.build({ livery });
  const glb = toGlb(ID, m);
  const { json, bin } = parseGlb(glb as never);
  const ts = collectTriangles(json, bin);
  const points = (mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

  it("is a sound spec within a single car's budget, without overlaps", () => {
    expect(checkSpec(tatraT2rSpec({ livery }))).toEqual([]);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(10_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("carries two head lamps at the front only and red lamps at the tail", () => {
    const lamps = points("lampHead").filter((p) => p[0]! > 6.5);
    for (const s of [1, -1]) expect(lamps.some((p) => s * p[2]! > 0.6 && s * p[2]! < 0.85)).toBe(true);
    for (const s of [1, -1]) expect(points("lampRed").some((p) => p[0]! < -6 && s * p[2]! > 0.9)).toBe(true);
  });

  it("leans the screen back under the brow", () => {
    const x = (mat: string, y0: number, y1: number) => Math.max(...points(mat).filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) < 0.6).map((p) => p[0]!));
    expect(x("glass", 1.6, 1.7) - x("glass", 2.3, 2.36)).toBeGreaterThan(0.12);
    expect(x("signBox", 2.4, 2.6)).toBeGreaterThan(x("glass", 2.3, 2.36) + 0.05);
  });
});

describe("the Tatra T2R's layout", () => {
  it("is 14 m long with a wide front door and two narrow ones, on the right only", () => {
    const s = tatraT2rSpec();
    expect(tramLength(s)).toBeCloseTo(14, 6);
    expect(s.doubleEnded).toBe(false);
    const w = s.doors.map(([a, b]) => b - a);
    expect(w).toHaveLength(3);
    expect(w[0]!).toBeGreaterThan(1.5 * Math.max(w[1]!, w[2]!));
    expect(s.sideWindows!(1)).toHaveLength(5);
    expect(s.sideWindows!(-1)).toHaveLength(8);
  });

  it("is a metre-gauge car in Liberec", () => {
    expect(tatraT2rSpec().gauge).toBe(1000);
    expect(tatraT2rSpec({ livery: "brno" }).gauge).toBe(1435);
  });
});
