// What tells the TEMU2000 "Puyuma" from other tilting trains, and its cars from one another
// (docs/models/tra-temu2000.md; generator/traTemu2000.ts, traTemu2000Nose.ts, traTemu2000Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-temu2000";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const corners = (tris: readonly Tri[]): P[] => tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));

describe("the Puyuma's end car", () => {
  const tris = exterior({ unit: "endCar" });
  const tip = span(corners(tris), 0)[1];
  /** The points of a material as [d behind the tip, height, side], over the first `to` metres. */
  const points = (mat: string, to = 99): P[] => corners(tris.filter((t) => t.material === mat)).map((p): P => [tip - p[0], p[1], p[2]]).filter((p) => p[0] < to);

  it("wears a red face, wide over the windscreen and narrow on the coupler's cover, between white corners", () => {
    const red = points("red", 3), wide = (y0: number, y1: number): number => { const r = span(red.filter((p) => p[1] > y0 && p[1] < y1), 2); return r[1] - r[0]; };
    expect(wide(2.8, 3.3)).toBeGreaterThan(2.5);
    expect(wide(0.65, 1.1)).toBeLessThan(1.15);
    // it runs over the crown, and stops above the cover's grey chin
    expect(span(red, 1)[1]).toBeGreaterThan(3.75);
    expect(span(red, 1)[0]).toBeCloseTo(0.7, 1);
    expect(span(points("coverGrey"), 1)[0]).toBeLessThan(0.45);
  });

  it("sets four lamp units and a destination display round a raked windscreen", () => {
    const pane = points("screenGlass"), lamps = points("lampGlass");
    expect(span(pane, 0)[1] - span(pane, 0)[0]).toBeGreaterThan(0.7);
    for (const s of [1, -1]) {
      const own = lamps.filter((p) => p[2] * s > 0);
      expect(own.some((p) => p[1] > 3.3), "upper").toBe(true);
      expect(own.some((p) => p[1] < 2.3), "lower").toBe(true);
    }
    const sign = points("signAmber");
    expect(span(sign, 1)[0]).toBeGreaterThan(span(pane, 1)[1]);
  });

  it("writes TRA in red brush strokes over the crew door and the first door, its own way on each side", () => {
    for (const s of [1, -1]) {
      const ink = [...points("script"), ...points("scriptDark")].filter((p) => p[2] * s > 0);
      expect(span(ink, 0)[0]).toBeLessThan(2.7);
      expect(span(ink, 0)[1]).toBeGreaterThan(8.9);
    }
    // the T's foot stands at the front on the left side alone; there it reads from the nose
    const low = (s: number): number => span(points("script", 2.6).filter((p) => p[2] * s > 0), 1)[0];
    expect(low(-1)).toBeLessThan(1.32);
    expect(low(1)).toBeGreaterThan(1.35);
  });

  it("starts the two stripes with slanted ends and breaks them for the emblem", () => {
    const stripe = points("red").filter((p) => p[0] > 4 && Math.abs(p[2]) > 1.3 && p[1] < 1.7);
    expect(span(stripe, 0)[0]).toBeCloseTo(4.7, 1);
    expect(stripe.some((p) => p[0] > 11.45 && p[0] < 12.55)).toBe(false);
    expect(points("emblemBlue").some((p) => p[0] > 11.8 && p[0] < 12.2 && p[1] > 1.7)).toBe(true);
  });
});

describe("the Puyuma's intermediate cars", () => {
  const top = (unit: string): number => span(corners(exterior({ unit })), 1)[1];
  it("raises a pantograph on the pantograph car, none on the motor car", () => {
    expect(top("pantographCar")).toBeGreaterThan(5.5);
    expect(top("middleCar")).toBeLessThan(4.2);
  });

  it("drives the motor cars alone", () => {
    const g = DESIGNS.get(ID)!.game!;
    expect(g.power).toBe(0);
    const of = (params: Record<string, string>) => g.variants!.find((v) => JSON.stringify(v.params) === JSON.stringify(params));
    expect(of({ unit: "middleCar" })!.power).toBe(880);
    expect(of({ unit: "train", cars: "8" })!.power).toBe(3520);
  });
});

describe("the Puyuma's train", () => {
  it("couples two halves of TED, TEMA, TEP and TEMB, the second turned round", () => {
    const tris = exterior({ unit: "train", cars: "8" }), pts = corners(tris);
    const [x0, x1] = span(pts, 0);
    expect(x1 - x0).toBeGreaterThan(168);
    const cars = new Set(pts.filter((p) => p[1] > 5.5).map((p) => Math.floor((x1 - p[0] - 22) / 20.7) + 2));
    expect([...cars].sort()).toEqual([3, 6]);
    // the pantographs stand the same way off the train's middle
    const heads = pts.filter((p) => p[1] > 5.5).map((p) => p[0]);
    expect(Math.max(...heads) + Math.min(...heads)).toBeCloseTo(0, 1);
  });
});

it("marks every pane as glass and names no opaque paint after one", () => {
  for (const unit of ["endCar", "middleCar", "pantographCar"]) {
    const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
    for (const mat of model.groups.keys()) if (/glass|windscreen|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
  }
});
