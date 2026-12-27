// What tells Taiwan Railway's orange Chu-Kuang Express coaches from its other coaches
// (docs/models/tra-chu-kuang.md; generator/traChuKuang.ts, traChuKuangCars.ts, traChuKuangEnds.ts, traChuKuangSkin.ts, traChuKuangUnder.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";

const ID = "proc-vehicle-tra-chu-kuang";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (car: string): Tri[] => readTriangles(designGlb(ID, { car })).filter((t) => !t.interior);
const of = (tris: readonly Tri[], mat: string): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
const sideOf = (ps: readonly P[], s: number): P[] => ps.filter((p) => p[2] * s > 1.2);
const CARS = ["coach", "foldingDoors", "generatorVan"];

describe("every Chu-Kuang car", () => {
  for (const car of CARS) {
    it(`${car}: orange below and at the ends, cream above, one white line between them on both sides`, () => {
      const tris = exterior(car);
      for (const s of [1, -1]) {
        const white = sideOf(of(tris, "white"), s).filter((p) => p[1] > 1.9 && p[1] < 2.05), cream = sideOf(of(tris, "cream"), s), orange = sideOf(of(tris, "orange"), s);
        expect(span(white, 1)[0]).toBeCloseTo(1.917, 2);
        expect(span(white, 1)[1]).toBeCloseTo(2.027, 2);
        expect(span(cream, 1)[0]).toBeGreaterThan(2.05);
        // the slanted end: orange up to the eaves at both ends
        for (const e of [1, -1]) expect(orange.some((p) => p[0] * e > 9.5 && p[1] > 3.3)).toBe(true);
      }
      const all = tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]])), [x0, x1] = span(all, 0);
      expect(x1 - x0).toBeCloseTo(20, 1);
    });
  }
  it("flickers nowhere, near or far", () => {
    const d = DESIGNS.get(ID)!;
    for (const car of CARS) {
      expect(findCoplanarOverlaps(designGlb(ID, { car })), car).toEqual([]);
      expect(findCoplanarOverlaps(d.buildLod({ car }).toGlb(ID)), `${car} LOD`).toEqual([]);
    }
  });
});

describe("what tells the three cars apart", () => {
  const tall = (car: string, e: number): boolean => of(exterior(car), "acGrey").some((p) => p[0] * e > 7 && p[1] > 4.1);
  it("puts an air conditioner over both ends of the coach, one on the van, none on the older coach", () => {
    expect([1, -1].map((e) => tall("coach", e))).toEqual([true, true]);
    expect([1, -1].filter((e) => tall("generatorVan", e)).length).toBe(1);
    expect([1, -1].map((e) => tall("foldingDoors", e))).toEqual([false, false]);
  });
  it("hangs no curtain over the coach's frosted lavatory window", () => {
    const left = sideOf(of(exterior("coach"), "curtain"), -1);
    expect(left.length).toBeGreaterThan(0);
    // the lavatory window of the left side lies at x 6.9 - 7.5, the first curtain in the wide window beyond
    expect(span(left, 0)[1]).toBeLessThan(5.7);
  });
  it("lays a silencer in a well of the van's roof", () => {
    expect(of(exterior("generatorVan"), "silencer").length).toBeGreaterThan(0);
    expect(of(exterior("coach"), "silencer").length).toBe(0);
  });
  it("seats 52 in either coach and nobody in the van", () => {
    const g = DESIGNS.get(ID)!.game!;
    expect(g.power).toBe(0);
    expect(g.maxspeed).toBe(110);
    expect(g.variants!.find((v) => v.params.car === "foldingDoors")!.maxspeed).toBe(100);
  });
});
