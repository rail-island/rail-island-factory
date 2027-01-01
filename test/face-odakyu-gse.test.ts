// What tells Odakyu's Romancecar GSE from the other Japanese units (docs/models/jp-emus.md, "The GSE";
// generator/odakyuGseNose.ts, odakyuGseCar.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-odakyu-gse";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const ends = (tris: readonly Tri[]): [number, number] => span(tris.flatMap((t) => t.p as unknown as P[]), 0);

for (const livery of ["rose", "lse"]) describe(`the GSE's observation car, ${livery}`, () => {
  const tris = exterior({ unit: "endCar", livery });
  const front = ends(tris)[1];
  /** The points of a material as [d behind the nose, height, side], over the first `to` metres. */
  const points = (mat: string, to = 6): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]])).filter((p) => p[0] < to);
  const width = (ps: readonly P[]): number => { const [a, b] = span(ps, 2); return b - a; };

  it("arches the cab's windscreen nearly as wide as the body into a dome over the roof", () => {
    const pane = points("cabGlass"), [y0, y1] = span(pane, 1);
    // once a narrow trapezoid
    expect(width(pane.filter((p) => p[1] < y0 + 0.15))).toBeGreaterThan(2.0);
    expect(width(pane.filter((p) => p[1] > y1 - 0.06))).toBeLessThan(1.5);
    expect(span(tris.flatMap((t) => t.p as unknown as P[]), 1)[1]).toBeCloseTo(4.057, 1);
  });

  it("has the saloon's tall raked windscreen under it, over the orange panel that narrows downward", () => {
    const pane = points("screenGlass"), [y0, y1] = span(pane, 1), [d0, d1] = span(pane, 0);
    expect(y1 - y0).toBeGreaterThan(1.1);
    expect((d1 - d0) / (y1 - y0)).toBeGreaterThan(0.8);
    expect(y1).toBeLessThan(span(points("cabGlass"), 1)[0]);
    const panel = points("facePanel"), [a, b] = span(panel, 1);
    expect(b).toBeLessThan(y0 + 0.1);
    expect(width(panel.filter((p) => p[1] > b - 0.15))).toBeGreaterThan(width(panel.filter((p) => p[1] < a + 0.05)) + 0.1);
  });

  it("slants the silver skirt's end toward the leading bogie", () => {
    const skirt = points("silver", 4).filter((p) => p[1] < 0.5), [y0, y1] = span(skirt, 1);
    const back = (y: number): number => span(skirt.filter((p) => Math.abs(p[1] - y) < 0.04), 0)[1];
    expect(back(y1)).toBeGreaterThan(back(y0) + 0.05);
  });

  it("recesses the doors behind the skin, each with a narrow rounded window", () => {
    const leaf = points("glass", 7.2).filter((p) => p[2] > 0 && p[0] > 6.4 && p[1] > 2.2 && p[1] < 2.75);
    const [d0, d1] = span(leaf, 0), [y0, y1] = span(leaf, 1);
    expect(d1 - d0).toBeLessThan(0.3);
    expect(y1 - y0).toBeGreaterThan(1.5 * (d1 - d0));
    const top = leaf.filter((p) => p[1] > y1 - 0.01);
    expect(span(top, 0)[1] - span(top, 0)[0]).toBeLessThan(0.8 * (d1 - d0));
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat) && !mat.startsWith("interior")) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      for (const mat of unit === "endCar" ? ["screenGlass", "cabGlass", "saloonGlass", "glass"] : ["glass"]) expect(model.groups.has(mat), `${unit} ${mat}`).toBe(true);
    }
  });
});

describe("the GSE's distant train", () => {
  it("stays in the body's colour at every length", () => {
    // long trains once came out in the windows' black, and eight cars did not build
    const d = DESIGNS.get(ID)!;
    for (const livery of ["rose", "lse"]) for (const cars of ["3", "4", "5", "6", "7", "8"]) {
      const m = d.buildLod!({ unit: "train", cars, livery }) as unknown as { groups: Map<string, { pos: number[] }> };
      const n = (mat: string): number => (m.groups.get(mat)?.pos.length ?? 0) / 9;
      expect(n("body"), `${livery} ${cars}`).toBeGreaterThanOrEqual(8 * Number(cars));
      expect(n("black"), `${livery} ${cars}`).toBe(0);
    }
  });
});

describe("the GSE's seven-car train", () => {
  const tris = exterior({ unit: "train", cars: "7", livery: "rose" });
  const front = ends(tris)[1];
  const carOf = (x: number): number => Math.floor((front - x - 21.3) / 20) + 2;

  it("carries pantographs on cars 2, 4 and 6 and raises the first", () => {
    const at = (y: number): number[] => [...new Set(tris.filter((t) => t.material === "carbon").flatMap((t) => t.p).filter((p) => p[1] > y).map((p) => carOf(p[0])))].sort();
    expect(at(0)).toEqual([2, 4, 6]);
    expect(at(5)).toEqual([2]);
  });

  it("lowers the roof between the fairings at each middle car's ends", () => {
    const top = (car: number, d: number): number => { const x = front - 21.3 - (car - 2) * 20 - d; return Math.max(...tris.filter((t) => (t.material === "roof" || t.material === "fairing") && t.p.some((p) => p[0] >= x) && t.p.some((p) => p[0] <= x)).flatMap((t) => t.p.map((p) => p[1]))); };
    expect(top(3, 3)).toBeGreaterThan(top(3, 10) + 0.1);
    expect(top(3, 17.5)).toBeGreaterThan(top(3, 10) + 0.1);
  });
});
