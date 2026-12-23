// What tells the E4 Max from the other Shinkansen (docs/models/shinkansen.md, "The E4 Max").

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { shinkansenE4, shinkansenE4Lod } from "../generator/shinkansen";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
/** The end car's tip. */
const TIP = 12.85;

describe("the E4's nose", () => {
  const ts = tris(shinkansenE4());
  const skin = ["white", "line", "blue"].flatMap((q) => points(ts, q));
  const near = (d: number, r = 0.4) => skin.filter((p) => Math.abs(TIP - p[0]! - d) < r);
  it("carries almond lamps low and wide apart on the cheeks, well under the windscreen", () => {
    const screen = points(ts, "cabGlass").map((p) => p[1]!);
    for (const s of [1, -1]) {
      const lens = points(ts, "lampLens").filter((p) => p[2]! * s > 0), z = lens.map((p) => Math.abs(p[2]!));
      expect(Math.min(...z)).toBeGreaterThan(0.85);
      expect(Math.max(...z)).toBeGreaterThan(1.3);
      expect(Math.max(...lens.map((p) => p[1]!))).toBeLessThan(Math.min(...screen) - 0.3);
    }
  });
  it("runs from the snout to the windscreen without a ledge", () => {
    // along the centre line the surface never falls, nor steps up by more than a slope
    const top = [0.4, 1, 1.6, 2.2, 2.8, 3.4, 4].map((d) => Math.max(...near(d, 0.35).filter((p) => Math.abs(p[2]!) < 0.12).map((p) => p[1]!)));
    for (let i = 1; i < top.length; i++) { expect(top[i]! - top[i - 1]!).toBeGreaterThan(0); expect(top[i]! - top[i - 1]!).toBeLessThan(0.45); }
  });
  it("stands as a full-width wall behind the windscreen, its shoulders high beside the canopy", () => {
    expect(Math.max(...near(8.5).filter((p) => p[1]! > 3).map((p) => p[2]!))).toBeGreaterThan(1.5);
    expect(Math.max(...near(9.2).filter((p) => Math.abs(p[2]!) > 1.1).map((p) => p[1]!))).toBeGreaterThan(3.7);
  });
});

describe("the E4's cars", () => {
  it("raises pantographs on two cars of the eight", () => {
    const x = points(tris(shinkansenE4({ unit: "train", cars: "8" })), "carbon").map((p) => Math.round(p[0]! / 10));
    expect(new Set(x).size).toBe(2);
  });
  it("carries the ibises on the pink livery only, the big blue Max on the yellow one", () => {
    for (const s of [1, -1]) {
      expect(points(tris(shinkansenE4({ livery: "toki" })), "ibis").some((p) => p[2]! * s > 0)).toBe(true);
      expect(points(tris(shinkansenE4({ livery: "max" })), "logoBlue").some((p) => p[2]! * s > 0)).toBe(true);
    }
    expect(points(tris(shinkansenE4({ livery: "max" })), "ibis")).toEqual([]);
  });
  it("stays in its budget with nothing flickering, in every unit and livery", () => {
    for (const livery of ["max", "toki"]) for (const unit of ["endCar", "middleCar", "train"]) {
      const m = shinkansenE4({ unit, livery });
      if (unit !== "train") {
        expect(m.exteriorTriangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16_000);
        expect(shinkansenE4Lod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100);
      }
      expect(findCoplanarOverlaps(m.toGlb("t", "vehicle")), `${unit} ${livery}`).toEqual([]);
    }
  });
});
