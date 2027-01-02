// What tells the San Francisco cable cars from other trams (docs/models/recognisable-trams.md),
// and the faults their redraw removed.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { cableCar, cableCarLod, CABLE_CAR_LENGTHS } from "../generator/sfCableCar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { cableCar as reExported } from "../generator/usFreight";

const LIVERIES = ["powell", "california"] as const;
const read = (livery: string): Tri[] => { const { json, bin } = parseGlb(cableCar({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const cars = { powell: read("powell"), california: read("california") };
type P = readonly number[];
const points = (ts: readonly Tri[], mat: string, keep: (p: P) => boolean = () => true): P[] => ts.filter((t) => t.material === mat).flatMap((t) => t.p as unknown as P[]).filter(keep);
const max = (ps: P[], k: number): number => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);
const min = (ps: P[], k: number): number => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);

describe("the San Francisco cable car", () => {
  it("is exported through usFreight.ts as before", () => expect(reExported).toBe(cableCar));

  it.each(LIVERIES)("%s uses most of the street budget and never more, its distant model at most 100", (livery) => {
    const m = cableCar({ livery }), budget = streetBudgetOf(m);
    expect(m.triangleCount()).toBeLessThanOrEqual(budget);
    expect(m.triangleCount()).toBeGreaterThan(0.9 * budget);
    expect(cableCarLod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
  });

  it.each(LIVERIES)("%s has four tall saloon windows under flat arches, close together between narrow white posts", (livery) => {
    const wall = (p: P): boolean => Math.abs(p[2]! - 1.064) < 0.002 && p[1]! > 1.5;
    const xs = [...new Set(points(cars[livery], "glass", wall).filter((p) => p[1]! < 1.62).map((p) => Math.round(p[0]! * 1000) / 1000))].sort((a, b) => a - b);
    expect(xs).toHaveLength(8);
    for (let i = 1; i < 7; i += 2) expect(xs[i + 1]! - xs[i]!).toBeLessThan(0.17);
    const pane = points(cars[livery], "glass", (p) => wall(p) && p[0]! > xs[0]! - 0.01 && p[0]! < xs[1]! + 0.01);
    // the arch rises a few centimetres only, over upright sides
    const shoulder = max(pane.filter((p) => p[0]! < xs[0]! + 0.01), 1), crown = max(pane, 1);
    expect(crown - shoulder).toBeLessThan(0.09);
    expect(crown - shoulder).toBeGreaterThan(0.04);
    expect(crown - min(pane, 1)).toBeGreaterThan(0.7);
  });

  it.each(LIVERIES)("%s fills its end with three near-rectangular framed windows", (livery) => {
    const half = CABLE_CAR_LENGTHS[livery]! / 2;
    const end = points(cars[livery], "glass", (p) => p[0]! > half - 0.25);
    expect(min(end, 2)).toBeLessThan(-0.9);
    expect(max(end, 2)).toBeGreaterThan(0.9);
    expect(max(end, 1) - min(end, 1)).toBeGreaterThan(0.7);
    const middle = end.filter((p) => Math.abs(p[2]!) < 0.26);
    const corner = max(middle.filter((p) => Math.abs(p[2]!) > 0.25), 1);
    expect(max(middle, 1) - corner).toBeLessThan(0.05);
  });

  it.each(LIVERIES)("%s carries its roof out over the end windows and the sides, the running boards wider than the body", (livery) => {
    const roof = points(cars[livery], "ccRoof", (p) => p[1]! < 2.62);
    const panes = points(cars[livery], "glass", (p) => p[0]! > 3.5);
    expect(max(roof, 0) - max(panes, 0)).toBeGreaterThan(0.07);
    expect(max(roof, 2)).toBeCloseTo(1.15, 2);
    // the fascia under the eave reaches the roof's arched edge in the middle: no slit between them
    const half = CABLE_CAR_LENGTHS[livery]! / 2, middle = (p: P): boolean => p[0]! > half - 0.05 && Math.abs(p[2]!) < 0.05 && p[1]! > 2.4;
    expect(max(points(cars[livery], "ccBody", middle), 1)).toBeGreaterThan(min(points(cars[livery], "ccRoof", middle), 1));
    // the 8 ft are over the boards and the bumper, the body is narrower
    expect(max(points(cars[livery], "ccPole", (p) => p[1]! < 0.4), 2)).toBeCloseTo(1.219, 2);
    expect(max(points(cars[livery], "ccBody", (p) => p[1]! < 1.4), 2)).toBeLessThan(1.07);
  });

  it("steps the Powell clerestory down over a hood at each end; California's stands alone, longer", () => {
    // a hood's roof stands between the lower roof and the clerestory
    const at = (car: keyof typeof cars, x0: number, x1: number): number => max(points(cars[car], "ccRoof", (p) => p[0]! > x0 && p[0]! < x1), 1);
    expect(at("powell", 3.2, 3.5)).toBeGreaterThan(2.82);
    expect(at("powell", -3.7, -3.4)).toBeGreaterThan(2.82);
    expect(at("powell", 3.2, 3.5)).toBeLessThan(2.95);
    expect(at("california", 4.05, 4.5)).toBeLessThan(2.8);
  });

  it("seats the grip section's riders facing outward on both sides", () => {
    for (const livery of LIVERIES) for (const s of [-1, 1]) {
      const wood = points(cars[livery], "ccWood", (p) => p[0]! > 2 && p[0]! < 4.5 && p[2]! * s > 0);
      const back = wood.filter((p) => p[1]! > 1.4), seat = wood.filter((p) => p[1]! > 1 && p[1]! < 1.1);
      expect(back.length).toBeGreaterThan(0);
      expect(Math.max(...back.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.3);
      expect(Math.max(...seat.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.68);
    }
  });

  it("closes only the left side of the Powell platform with the folding gate", () => {
    const upper = points(cars.powell, "black", (p) => p[0]! < -3.05 && p[0]! > -3.9 && p[1]! > 1.45 && p[1]! < 1.6);
    expect(min(upper, 2)).toBeLessThan(-0.95);
    expect(max(upper, 2)).toBeLessThan(0);
  });

  it("names the line on the Powell roof boards and on California's eaves", () => {
    const board = points(cars.powell, "black", (p) => p[1]! > 2.75 && p[1]! < 2.93 && Math.abs(p[2]!) > 0.86);
    expect(board.some((p) => p[2]! > 0) && board.some((p) => p[2]! < 0)).toBe(true);
    const eave = points(cars.california, "ccGold", (p) => p[1]! > 2.4);
    expect(min(eave, 2)).toBeLessThan(-1.15);
    expect(max(eave, 2)).toBeGreaterThan(1.15);
  });
});
