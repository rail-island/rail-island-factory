// What tells the first Acela Express from the other high-speed trains: the upright windscreen over
// four lamps, the nose cover down to the red line, the leaf, and the tilting coaches
// (docs/models/us-carbodies.md).

import { describe, expect, it } from "vitest";
import { ACELA_LENGTH, acela, acelaLod } from "../generator/amtrakAcela";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const CARS = ["powerCar", "businessClass", "firstClass", "cafe"] as const;
const TIP = ACELA_LENGTH.powerCar / 2;
const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the Acela Express's face", () => {
  const ts = tris(acela());
  const cabGlass = points(ts, "cabGlass").filter((p) => p[0]! > 0 && Math.abs(p[2]!) < 1.1);
  it("stands its windscreen at more than 30 degrees, above the lamps", () => {
    const foot = Math.min(...cabGlass.map((p) => p[1]!)), head = Math.max(...cabGlass.map((p) => p[1]!));
    const run = Math.max(...cabGlass.map((p) => p[0]!)) - Math.min(...cabGlass.map((p) => p[0]!));
    expect(Math.atan2(head - foot, run) * 180 / Math.PI).toBeGreaterThan(30);
    const lamps = points(ts, "lampHead").filter((p) => p[1]! > 1.8);
    expect(Math.max(...lamps.map((p) => p[1]!))).toBeLessThan(foot);
  });
  it("carries its nose cover down to a red line under 0.9 m, the skirt flush below and no coupler ahead", () => {
    const red = points(ts, "acRed").filter((p) => p[0]! > TIP - 0.6);
    expect(red.length).toBeGreaterThan(0);
    expect(Math.max(...red.map((p) => p[1]!))).toBeLessThan(0.9);
    const front = Math.max(...ts.flatMap((t) => t.p).map((p) => p[0]!));
    const cover = Math.max(...points(ts, "acSilver").map((p) => p[0]!));
    expect(front - cover).toBeLessThan(0.02);
  });
  it("wears the leaf on both sides, large behind the louvres", () => {
    for (const s of [1, -1]) {
      const leaf = points(ts, "acLeaf").filter((p) => p[2]! * s > 0 && p[0]! < 0);
      expect(Math.max(...leaf.map((p) => p[1]!)) - Math.min(...leaf.map((p) => p[1]!))).toBeGreaterThan(1);
    }
  });
});

describe("the Acela Express's cars", () => {
  it.each(CARS)("%s keeps its budgets, its length and has no flickering faces", (unit) => {
    const m = acela({ unit });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(acelaLod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    const xs = tris(m).flatMap((t) => t.p.map((p) => p[0]!));
    const real = unit === "powerCar" ? ACELA_LENGTH.powerCar : ACELA_LENGTH.coach;
    expect(Math.abs(Math.max(...xs) - Math.min(...xs) - real)).toBeLessThan(0.1);
  });
  it("dresses the first class in blue leaves and the others in teal", () => {
    expect(points(tris(acela({ unit: "firstClass" })), "acLeaf")).toHaveLength(0);
    expect(points(tris(acela({ unit: "businessClass" })), "acLeaf").length).toBeGreaterThan(0);
  });
});
