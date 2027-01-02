// What tells Hankyu's 9000 series (docs/models/jp-emus.md, "Hankyu 9000 series"; generator/hankyu9000Nose.ts,
// hankyu9000Car.ts): the roof coming down over the front windows, the headlamps in their arch, the tapered skirt.

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-hankyu-9000";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);

for (const livery of ["maroon", "allMaroon"]) describe(`the 9000's driving end, ${livery}`, () => {
  const tris = exterior({ unit: "endCar", livery });
  // the gangway door's frame stands 0.27 m behind the coupling plane
  const face = 9.5 - 0.27;
  /** A material's points as [d behind the frame, height, side], over the first `to` metres. */
  const points = (mat: string, to = 1.2): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [face - p[0], p[1], p[2]])).filter((p) => p[0] < to);

  it("brings the ivory roof down over the front windows as an eave ahead of the maroon", () => {
    const at = (mat: string, z0: number, z1: number): P[] => points(mat, 0.3).filter((p) => p[2] > z0 && p[2] < z1);
    // at 0.8 m out the maroon ends at 3.57 m, and the roof's lip stands 4 cm ahead of it
    const lip = at("roofG", 0.75, 0.85).filter((p) => p[1] < 3.6), skin = at("body", 0.75, 0.85);
    expect(span(skin, 1)[1]).toBeLessThan(3.58);
    expect(span(skin.filter((p) => p[0] > 0.1), 0)[0] - span(lip, 0)[0]).toBeGreaterThan(0.03);
    expect(points("roofShade", 0.4).length).toBeGreaterThan(20);
    // the roof falls outward with the window's head: down to the side's eaves at the corner
    expect(span(points("body", 0.1), 1)[1]).toBeCloseTo(3.608, 2);
    expect(span(points("body", 0.48).filter((p) => Math.abs(p[2]) > 1.34), 1)[1]).toBeLessThan(3.32);
  });

  it("swells from the headlamps' arch into a dome higher than the windows", () => {
    const top = (d0: number, d1: number): number => span(points("roofG", 2).filter((p) => p[0] >= d0 && p[0] <= d1), 1)[1];
    expect(top(0, 0.02)).toBeCloseTo(3.795, 2);
    expect(top(0.3, 0.5)).toBeGreaterThan(3.87);
    expect(top(1.1, 1.2)).toBeCloseTo(3.97, 2);
  });

  it("sets two square units of two lamps in a wide grey panel", () => {
    const plate = points("lampPlate"), lamps = points("lampHead");
    expect(span(plate, 2)[1] - span(plate, 2)[0]).toBeGreaterThan(0.55);
    expect(span(plate, 1)[0]).toBeGreaterThan(3.38);
    expect(span(lamps.filter((p) => p[2] > 0), 2)[1]).toBeCloseTo(0.23, 1);
    expect(new Set(lamps.map((p) => Math.sign(p[2]))).size).toBe(2);
  });

  it("keeps the outer windows' foot above the hand rail and the door's tall window lower", () => {
    const panes = points("screenGlass"), outer = panes.filter((p) => Math.abs(p[2]) > 0.45), door = panes.filter((p) => Math.abs(p[2]) < 0.35);
    expect(span(outer, 1)[0]).toBeGreaterThan(1.96);
    expect(span(outer, 1)[1]).toBeGreaterThan(3.45);
    expect(span(door, 1)[0]).toBeLessThan(1.85);
    // the lobes bend back round their windows
    const pane = outer.filter((p) => p[2] > 0);
    expect(span(pane.filter((p) => p[2] > 1.2), 0)[0] - span(pane.filter((p) => p[2] < 0.55), 0)[1]).toBeGreaterThan(0.12);
  });

  it("tapers the skirt inward to its foot round the coupler", () => {
    const skirt = [...points("skirtL"), ...points("skirtLow")];
    const at = (y0: number, y1: number): number => span(skirt.filter((p) => p[1] > y0 && p[1] < y1), 2)[1];
    expect(at(0.85, 0.95)).toBeGreaterThan(1.3);
    expect(at(0.1, 0.2)).toBeLessThan(1.2);
    expect(span(points("roller"), 2)[1] - span(points("roller"), 2)[0]).toBeCloseTo(0.4, 2);
  });
});

describe("the 9000 series' cars", () => {
  it("raises both pantographs of the motor car", () => {
    const car = exterior({ unit: "endCar" }).filter((t) => t.material === "carbon").flatMap((t) => t.p) as unknown as P[];
    expect(span(car.filter((p) => p[0] > 0), 1)[1]).toBeCloseTo(5.88, 2);
    expect(span(car.filter((p) => p[0] < 0), 1)[1]).toBeCloseTo(5.88, 2);
    expect(span(car, 0)[1] - span(car, 0)[0]).toBeGreaterThan(12);
  });

  it("gives every door leaf a slender window in a bright frame, sunk behind the skin", () => {
    const glass = exterior({ unit: "middleCar" }).filter((t) => t.material === "glass").flatMap((t) => t.p).filter((p) => p[2] > 1.2 && p[2] < 1.37) as unknown as P[];
    const one = glass.filter((p) => Math.abs(p[0] - 0) < 0.65 && p[0] > 0);
    expect(span(one, 1)[1] - span(one, 1)[0]).toBeGreaterThan(2.5 * (span(one, 0)[1] - span(one, 0)[0]));
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const livery of ["maroon", "allMaroon"]) for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat) && !mat.startsWith("interior")) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
    }
  });
});
