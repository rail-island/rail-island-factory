// The cars of the 20th Century Limited of 1938 (generator/nycCentury.ts): the features docs/models/nyc-20th-century-limited.md lists.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { CENTURY_CARS, NYC_CENTURY_DESIGNS } from "../generator/nycCentury";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";

const d = NYC_CENTURY_DESIGNS[0]!;
const UNITS = ["sleeper", "roomette", "roomette17", "bedroom", "mail", "lounge", "dining", "observation"];
const models = Object.fromEntries(UNITS.map((unit) => {
  const mesh = d.build({ unit });
  const glb = mesh.toGlb(d.id);
  const { json, bin } = parseGlb(glb);
  return [unit, { mesh, glb, tris: collectTriangles(json, bin) }];
}));
const points = (unit: string, mat?: string) => models[unit]!.tris.filter((t) => !mat || t.material === mat).flatMap((t) => t.p);
const span = (ps: ReadonlyArray<readonly number[]>, k: number) => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))] as const;

describe("20th Century Limited", () => {
  it.each(UNITS)("%s: 85 ft over the couplers, within the US gauge, on the rail", (unit) => {
    const all = points(unit);
    const [x0, x1] = span(all, 0), [z0, z1] = span(all, 2), [y0, y1] = span(all, 1);
    expect(x1 - x0).toBeCloseTo(25.905, 2);
    expect(x1 + x0).toBeCloseTo(0, 2);
    expect(z1 - z0).toBeLessThanOrEqual(3.3);
    expect(y1).toBeLessThan(4.35);
    expect(y0).toBeCloseTo(0, 2);
  });

  it.each(UNITS)("%s: its windows on each side, a door that opens on both", (unit) => {
    const car = CENTURY_CARS[unit]!;
    for (const [s, spans] of [[1, car.right], [-1, car.left]] as const) {
      for (const [a, e] of spans) {
        const x = 12.6 - (a + e) / 2;
        const pane = models[unit]!.tris.filter((t) => t.material === "glass" && t.p.every((p) => p[2] * s > 1.45 && Math.abs(p[0] - x) < (e - a) / 2));
        expect(pane.length, `${unit} ${s} ${a}`).toBeGreaterThan(0);
      }
    }
    expect(models[unit]!.mesh.animations().filter((c) => c.name.startsWith("doors-")).map((c) => c.name).sort()).toEqual(["doors-left", "doors-right"]);
  });

  it("has more windows on the sleeper's rooms than along its corridor", () => {
    expect([CENTURY_CARS.sleeper!.right.length, CENTURY_CARS.sleeper!.left.length]).toEqual([13, 9]);
  });

  it("gives the 13 bedrooms their windows in pairs, and seven along the corridor", () => {
    const { right, left } = CENTURY_CARS.bedroom!;
    expect([right.length, left.length]).toEqual([15, 7]);
    expect(CENTURY_CARS.roomette17!.right).toHaveLength(10);
  });

  it("stops the mail car's stripes round the post office's lettering, and gives it three doors a side", () => {
    const [d0, d1] = CENTURY_CARS.mail!.mail!;
    const inGap = (mat: string) => points("mail", mat).filter((p) => p[0] < 12.6 - d0 - 0.01 && p[0] > 12.6 - d1 + 0.01 && p[1] > 2.1 && p[1] < 2.75);
    expect(inGap("silver")).toHaveLength(0);
    expect(inGap("letter").length).toBeGreaterThan(100);
    expect(CENTURY_CARS.mail!.doors).toHaveLength(3);
    // no letter of the letterboard under a door
    for (const t of models.mail!.tris.filter((q) => q.material === "letter" && q.p[0]![1]! > 2.9))
      for (const [a, e] of CENTURY_CARS.mail!.doors) for (const p of t.p) expect(12.6 - p[0]! > a && 12.6 - p[0]! < e).toBe(false);
  });

  it("carries the band's stripes round the lounge end, with the lighted name sign on it", () => {
    const tail = (mat: string) => points("observation", mat).filter((p) => p[0] < -12.3);
    for (const [y0, y1] of [[2.27, 2.37], [2.465, 2.565]] as const) {
      const ring = tail("silver").filter((p) => p[1] > y0 - 0.001 && p[1] < y1 + 0.001);
      expect(span(ring, 2)[0]).toBeLessThan(-0.45);
      expect(span(ring, 2)[1]).toBeGreaterThan(0.45);
    }
    expect(tail("sign").length).toBeGreaterThan(0);
    expect(tail("signInk").length).toBeGreaterThan(100);
    for (const unit of UNITS.filter((u) => u !== "observation")) expect(points(unit, "sign")).toHaveLength(0);
  });

  it.each(UNITS)("%s: in budget, no face on another, its distant model too", (unit) => {
    expect(models[unit]!.mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(models[unit]!.glb)).toEqual([]);
    expect(buildLodModel(d, { unit }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
  });
});
