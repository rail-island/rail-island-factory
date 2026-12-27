// What tells Taiwan Railway's E1000 push-pull train from its other expresses
// (docs/models/tra-e1000.md; generator/traE1000.ts, traE1000Nose.ts, traE1000Loco.ts, traE1000Coach.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";

const ID = "proc-vehicle-tra-e1000";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const corners = (tris: readonly Tri[]): P[] => tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
const of = (tris: readonly Tri[], mat: string): P[] => corners(tris.filter((t) => t.material === mat));

describe("the E1000 power car", () => {
  const tris = exterior({ unit: "endCar" }), front = 17.211 / 2 - 0.03;
  /** A material's points as [d behind the coupling plane, height, side]. */
  const points = (mat: string, to = 99): P[] => of(tris, mat).map((p): P => [front - p[0], p[1], p[2]]).filter((p) => p[0] < to);

  it("rakes two separate windscreens back over a long bonnet", () => {
    const glass = points("screenGlass");
    expect(span(glass, 0)[1] - span(glass, 0)[0]).toBeGreaterThan(0.6);
    expect(span(glass, 1)[0]).toBeGreaterThan(2.35);
    // a post between the panes
    expect(glass.some((p) => Math.abs(p[2]) < 0.05)).toBe(false);
    // the bonnet: a metre and more from the face to the screens
    expect(span(glass, 0)[0] - span(points("orange", 1), 0)[0]).toBeGreaterThan(1.0);
  });

  it("paints the face orange up to the bonnet, and lifts the orange over the cab window behind it", () => {
    const face = points("orange").filter((p) => Math.abs(p[2]) < 0.9 && p[0] < 1);
    expect(span(face, 1)[1]).toBeCloseTo(1.49, 1);
    expect(span(points("orange").filter((p) => p[0] > 3 && Math.abs(p[2]) > 1.3), 1)[1]).toBeCloseTo(2.825, 1);
  });

  it("runs two red lines along the side into one round the front", () => {
    const red = points("red"), at = (d0: number, d1: number): P[] => red.filter((p) => p[0] >= d0 && p[0] <= d1);
    const back = at(4.3, 16.8);
    expect(span(back, 1)[0]).toBeCloseTo(1.223, 1);
    expect(span(back, 1)[1]).toBeCloseTo(1.84, 1);
    expect(span(at(0, 1.6), 1)[1]).toBeLessThan(1.25);
    expect(span(at(0, 0.6), 1)[0]).toBeLessThan(0.75);
  });

  it("sinks a headlamp inboard of a red tail lamp on each side, over a striped plough", () => {
    for (const s of [1, -1]) {
      const head = points("lampHead", 1).filter((p) => p[2] * s > 0).map((p): P => [p[0], p[1], p[2] * s]), tail = points("lampRed", 1).filter((p) => p[2] * s > 0).map((p): P => [p[0], p[1], p[2] * s]);
      expect(span(head, 2)[1]).toBeLessThan(span(tail, 2)[1]);
      // behind the face's skin at the recess
      expect(span(head, 0)[0]).toBeGreaterThan(0.6);
    }
    expect(span(points("hazardYellow", 1.2), 1)[1]).toBeLessThan(0.4);
  });

  it("carries two boxes on the roof ahead of a raised pantograph, and none of it alike on the two sides' louvres", () => {
    const box = points("boxGrey");
    expect(span(box, 0)[0]).toBeCloseTo(6.6, 1);
    expect(span(box, 0)[1]).toBeCloseTo(11.6, 1);
    expect(span(points("carbon"), 1)[1]).toBeCloseTo(5.88, 2);
    const blades = (s: number): number => span(points("noseSilver").filter((p) => p[2] * s > 1.455 && p[0] > 10), 0)[0];
    expect(blades(-1) - blades(1)).toBeGreaterThan(1);
  });

  it("drives itself and seats nobody", () => {
    const g = DESIGNS.get(ID)!.game!;
    expect(g.power).toBe(2200);
    expect(g.variants!.find((v) => v.params.unit === "middleCar")!.power).toBe(0);
    expect(g.variants!.find((v) => v.params.cars === "8")!.power).toBe(4400);
  });
});

describe("the push-pull coach", () => {
  const tris = exterior({ unit: "middleCar" });
  it("has its doors at the very ends and a white lavatory window at one end of both sides", () => {
    const white = of(tris, "frosted");
    for (const s of [1, -1]) expect(span(white.filter((p) => p[2] * s > 0), 0)[1]).toBeLessThan(-7);
    expect(span(of(tris, "gasket"), 0)[1]).toBeGreaterThan(9.7);
  });
  it("puts the display at the reader's right on either side", () => {
    const sign = of(tris, "signGlass");
    expect(span(sign.filter((p) => p[2] > 0), 0)[0]).toBeGreaterThan(4);
    expect(span(sign.filter((p) => p[2] < 0), 0)[1]).toBeLessThan(-3);
  });
  it("wears a brown roof with a silver panel each side of both air conditioners", () => {
    const ac = of(tris, "acPanel");
    for (const e of [1, -1]) for (const s of [1, -1]) expect(ac.some((p) => p[0] * e > 7 && p[2] * s > 1)).toBe(true);
    expect(span(ac, 1)[1]).toBeLessThan(4.1);
    expect(of(tris, "roofBrown").length).toBeGreaterThan(0);
  });
});

describe("the push-pull train", () => {
  it("has a power car at each end, their pantographs the same way off the middle", () => {
    const pts = corners(exterior({ unit: "train", cars: "3" })), [x0, x1] = span(pts, 0);
    expect(x1 - x0).toBeCloseTo(2 * 17.211 + 20.3, 1);
    const heads = pts.filter((p) => p[1] > 5.8).map((p) => p[0]);
    expect(Math.max(...heads) + Math.min(...heads)).toBeCloseTo(0, 1);
    expect(Math.max(...heads)).toBeGreaterThan(10);
  });
  it("flickers nowhere, near or far", () => {
    const d = DESIGNS.get(ID)!;
    const all: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "3" }];
    for (const params of all) {
      expect(findCoplanarOverlaps(designGlb(ID, params)), JSON.stringify(params)).toEqual([]);
      expect(findCoplanarOverlaps(d.buildLod(params).toGlb(ID)), `${JSON.stringify(params)} LOD`).toEqual([]);
    }
  });
});
