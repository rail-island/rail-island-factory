// What tells the 500 series Shinkansen from the others (docs/models/shinkansen.md, "The 500 series").

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { shinkansen500, shinkansen500Lod } from "../generator/shinkansen";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
/** The end car's tip. */
const TIP = 13.5;

describe("the 500 series' nose", () => {
  const ts = tris(shinkansen500());
  it("rises in one long line to the canopy: under 1.9 m high 2.8 m behind the tip, full height past the first door", () => {
    const top = (d: number) => Math.max(...ts.flatMap((t) => t.p).filter((p) => Math.abs(TIP - p[0]! - d) < 0.35).map((p) => p[1]!));
    expect(top(1)).toBeLessThan(1.45);
    expect(top(2.4)).toBeLessThan(1.95);
    expect(top(9.3)).toBeLessThan(3.4);
    expect(top(16)).toBeGreaterThan(3.65);
  });
  it("has two long slanted lamp units under the windscreen, each over a metre long", () => {
    for (const s of [1, -1]) {
      const lens = points(ts, "lampLens").filter((p) => p[2]! * s > 0), d = lens.map((p) => TIP - p[0]!);
      expect(Math.min(...d)).toBeGreaterThan(2.8);
      expect(Math.max(...d)).toBeLessThan(4.3);
      expect(Math.max(...d) - Math.min(...d)).toBeGreaterThan(1.1);
      expect(Math.max(...lens.map((p) => Math.abs(p[2]!))) - Math.min(...lens.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.45);
    }
  });
  it("carries the blue JR 500 between the first door and the canopy on both sides", () => {
    for (const s of [1, -1]) {
      const name = points(ts, "jrBlue").filter((p) => p[2]! * s > 0 && p[1]! > 2), d = name.map((p) => TIP - p[0]!);
      expect(Math.min(...d)).toBeGreaterThan(8);
      expect(Math.max(...d)).toBeLessThan(9.65);
      expect(points(ts, "nameGrey").some((p) => p[2]! * s > 0)).toBe(true);
    }
  });
  it("covers the leading bogie's wheels: only their feet show under the long fairing", () => {
    // seen from the side, the skin and its fairing stand outside the wheels down to 0.3 m
    const skin = points(ts, "silver").filter((p) => Math.abs(TIP - p[0]! - 5.75) < 1.7 && p[1]! < 0.5);
    expect(Math.max(...skin.map((p) => p[2]!))).toBeGreaterThan(1.5);
    expect(Math.min(...skin.map((p) => p[1]!))).toBeLessThan(0.3);
  });
});

describe("the 500 series' cars", () => {
  it("raises the W sets' wing and the V sets' single arm out of the same long fairing", () => {
    for (const livery of ["original", "kodama"]) {
      const x = points(tris(shinkansen500({ unit: "middleCar", livery })), "cowl").map((p) => p[0]!);
      expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(9.5);
    }
  });
  it("stays in its budget with nothing flickering, in every unit and livery", () => {
    for (const unit of ["endCar", "middleCar"]) for (const livery of ["original", "kodama"]) {
      const m = shinkansen500({ unit, livery });
      expect(m.exteriorTriangleCount(), `${unit} ${livery}`).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(m.toGlb("t", "vehicle"))).toEqual([]);
      expect(shinkansen500Lod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
