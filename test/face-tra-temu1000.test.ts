// What tells the TEMU1000 "Taroko" from other tilting trains, and its cars from one another
// (docs/models/tra-temu1000.md; generator/traTemu1000.ts, traTemu1000Nose.ts, traTemu1000Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-temu1000";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const corners = (tris: readonly Tri[]): P[] => tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));

describe("the Taroko's end car", () => {
  const tris = exterior({ unit: "endCar" });
  const tip = span(corners(tris), 0)[1];
  /** The points of a material as [d behind the tip, height, side], over the first `to` metres. */
  const points = (mat: string, to = 99): P[] => corners(tris.filter((t) => t.material === mat)).map((p): P => [tip - p[0], p[1], p[2]]).filter((p) => p[0] < to);

  it("is fullest at the coupler's cover, about a metre over the rail, and turns back under it", () => {
    const white = points("white", 1.5), at = (y0: number, y1: number): number => span(white.filter((p) => p[1] > y0 && p[1] < y1), 0)[0];
    expect(at(0.95, 1.1)).toBeLessThan(0.03);
    expect(at(1.6, 1.66)).toBeGreaterThan(0.25);
    expect(at(0.38, 0.45)).toBeGreaterThan(0.15);
  });

  it("carries the orange stripe up from the cover to the side on both sides", () => {
    for (const s of [1, -1]) {
      const own = points("orange").filter((p) => p[2] * s >= 0), at = (d0: number, d1: number): [number, number] => span(own.filter((p) => p[0] >= d0 && p[0] <= d1), 1);
      expect(at(0, 0.06)[0]).toBeCloseTo(0.99, 1);
      expect(at(3.6, 9)[0]).toBeCloseTo(1.71, 2);
      expect(at(3.6, 9)[1]).toBeCloseTo(1.95, 2);
      const mid = at(0.9, 1.1);
      expect(mid[0]).toBeGreaterThan(1.25);
      expect(mid[1]).toBeLessThan(1.6);
    }
  });

  it("begins the dark window band behind the green name", () => {
    expect(span(points("band"), 0)[0]).toBeCloseTo(3.7, 1);
    for (const s of [1, -1]) {
      const name = span(points("nameGreen").filter((p) => p[2] * s > 0), 0), lime = span(points("nameLime").filter((p) => p[2] * s > 0), 0);
      expect(name[0]).toBeLessThan(2.55);
      expect(span(points("nameLeaf").filter((p) => p[2] * s > 0), 0)[1]).toBeLessThan(3.71);
      // the mountains stand behind the word on both sides
      expect(lime[0]).toBeGreaterThan(3.1);
    }
  });

  it("sets one wide windscreen in a black mask under a hood with the twin headlamps", () => {
    const pane = points("screenGlass"), z = span(pane, 2);
    expect(z[1] - z[0]).toBeGreaterThan(2.1);
    // nearly flat across
    const low = pane.filter((p) => p[1] < 2.4);
    expect(span(low, 0)[1] - span(low, 0)[0]).toBeLessThan(0.3);
    const heads = points("lampHead").filter((p) => p[1] > 3.2);
    expect(span(heads, 2)[1] - span(heads, 2)[0]).toBeLessThan(0.45);
    expect(span(points("lampGlass"), 1)[1]).toBeLessThan(2.2);
  });
});

describe("the Taroko's intermediate cars", () => {
  const top = (unit: string): number => span(corners(exterior({ unit })), 1)[1];
  it("raises a pantograph on the pantograph car, none on the motor car", () => {
    expect(top("pantographCar")).toBeGreaterThan(5.5);
    expect(top("middleCar")).toBeLessThan(4.1);
  });

  it("drives the motor cars alone", () => {
    const g = DESIGNS.get(ID)!.game!;
    expect(g.power).toBe(0);
    const of = (params: Record<string, string>) => g.variants!.find((v) => JSON.stringify(v.params) === JSON.stringify(params));
    expect(of({ unit: "middleCar" })!.power).toBe(760);
    expect(of({ unit: "train", cars: "8" })!.power).toBe(3040);
  });
});

describe("the Taroko's train", () => {
  it("couples two units of TED, TEM, TEP and TEM, the second turned round", () => {
    const pts = corners(exterior({ unit: "train", cars: "8" }));
    const [x0, x1] = span(pts, 0);
    expect(x1 - x0).toBeGreaterThan(166);
    const heads = pts.filter((p) => p[1] > 5.5).map((p) => p[0]);
    const cars = new Set(heads.map((x) => Math.floor((x1 - x - 22) / 20.5) + 2));
    expect([...cars].sort()).toEqual([3, 6]);
    expect(Math.max(...heads) + Math.min(...heads)).toBeCloseTo(0, 1);
  });
});

it("keeps the orange stripe in the distant model of every car and train", () => {
  const all: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "pantographCar" }, { unit: "train", cars: "4" }, { unit: "train", cars: "8" }];
  for (const params of all) {
    const lod = DESIGNS.get(ID)!.buildLod!(params) as unknown as { groups: Map<string, unknown> };
    expect([...lod.groups.keys()], JSON.stringify(params)).toContain("orange");
  }
});

it("marks every pane as glass and names no opaque paint after one", () => {
  for (const unit of ["endCar", "middleCar", "pantographCar"]) {
    const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
    for (const mat of model.groups.keys()) if (/glass|windscreen|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
  }
});
