// What tells Taiwan's General Electric E200, E300 and E400 from other electrics, and from one another
// (docs/models/tra-e200.md; generator/traE200.ts, traE200Face.ts, traE200Body.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-e200";
const SERIES = ["e200", "e300", "e400"] as const;
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const corners = (tris: readonly Tri[]): P[] => tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
const built = new Map(SERIES.map((series) => [series, readTriangles(designGlb(ID, { series }))]));
const of = (series: (typeof SERIES)[number], mat: string): P[] => corners(built.get(series)!.filter((t) => t.material === mat));

describe("the GE electrics' front", () => {
  /** The cream V on the front end. */
  const cream = of("e200", "cream").filter((p) => p[0] > 7.3 && p[1] < 2.7);

  it("wears a cream V, its point at the skirt and its arms level with the side's line", () => {
    const [low, high] = span(cream, 1);
    expect(low).toBeCloseTo(1.6, 1);
    expect(high).toBeCloseTo(2.69, 1);
    const near = (z: number): number => Math.min(...cream.filter((p) => Math.abs(Math.abs(p[2]) - z) < 0.12).map((p) => p[1]));
    expect(near(0)).toBeLessThan(near(0.7) - 0.4);
    expect(near(0.7)).toBeLessThan(near(1.2) - 0.15);
  });

  it("folds along the middle: the corners stand well behind the crease", () => {
    const orange = of("e200", "orange").filter((p) => p[0] > 0 && p[1] > 1.8 && p[1] < 2.6);
    const at = (a: number, b: number): number => Math.max(...orange.filter((p) => Math.abs(p[2]) >= a && Math.abs(p[2]) <= b).map((p) => p[0]));
    expect(at(0, 0.05) - at(1.1, 1.3)).toBeGreaterThan(0.28);
  });

  it("sets two separate raked windscreens either side of it", () => {
    const glass = of("e200", "screenGlass").filter((p) => p[0] > 0);
    expect(glass.some((p) => Math.abs(p[2]) < 0.06)).toBe(false);
    expect(span(glass, 2)[1]).toBeGreaterThan(1.2);
    expect(span(glass, 0)[1] - span(glass, 0)[0]).toBeGreaterThan(0.45);
  });

  it("stripes the plough at both ends", () => {
    const x = span(of("e200", "hazard"), 0);
    expect(x[0]).toBeLessThan(-7.5);
    expect(x[1]).toBeGreaterThan(7.5);
  });
});

describe("the three classes", () => {
  it("gives the E200 and E400 three-phase jumpers, the E300 none", () => {
    expect(of("e200", "plugRed").length).toBeGreaterThan(0);
    expect(of("e400", "plugWhite").length).toBeGreaterThan(0);
    for (const mat of ["plugRed", "plugWhite", "lidRed", "cableYellow"]) expect(of("e300", mat).length, mat).toBe(0);
  });

  it("renews the cab side windows of the E200 alone", () => {
    // the first form's quarter light stands in rubber of its own on the cab's side
    const quarter = (s: (typeof SERIES)[number]): boolean => of(s, "rubber").some((p) => p[0] > 6.65 && p[0] < 7.2 && Math.abs(p[2]) > 1.38 && p[1] > 2.8 && p[1] < 3.4);
    expect(SERIES.map(quarter)).toEqual([false, true, true]);
  });

  it("weighs and runs as its class", () => {
    const g = DESIGNS.get(ID)!.game!;
    expect([g.weight, g.power, g.maxspeed]).toEqual([96, 2800, 110]);
    expect(g.variants).toEqual([{ params: { series: "e400" }, weight: 92, maxspeed: 130 }]);
  });
});

describe("the whole locomotive", () => {
  it("raises the rear pantograph, folds the front one and keeps the published length", () => {
    const all = corners(built.get("e200")!), high = all.filter((p) => p[1] > 5);
    expect(span(all, 0)[1] - span(all, 0)[0]).toBeCloseTo(17.049, 2);
    expect(span(high, 0)[1]).toBeLessThan(0);
    expect(of("e200", "pantograph").some((p) => p[0] > 3)).toBe(true);
  });

  it("stands on two bogies of three unevenly spaced axles", () => {
    const x = [...new Set(of("e200", "wheelPlate").filter((p) => p[2] > 0 && p[0] > 0).map((p) => p[0]))].sort((a, b) => a - b);
    const near = (c: number): boolean => x.some((v) => v < c) && x.some((v) => v > c);
    for (const c of [2.815, 4.66, 6.233]) expect(near(c)).toBe(true);
    // the treads on the game's rails, the frames outside them
    const z = span(of("e200", "tread").filter((p) => p[2] > 0), 2);
    expect(z[0]).toBeCloseTo(0.665, 3);
    expect(z[1]).toBeCloseTo(0.8, 3);
  });

  it("marks every pane as glass, names no opaque paint after one and stays within its budget", () => {
    for (const series of SERIES) {
      const m = DESIGNS.get(ID)!.build({ series });
      expect(m.exteriorTriangleCount(), series).toBeLessThan(15_800);
      const { groups, palette } = m as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(palette[mat]!.glass, `${series} ${mat}`).toBe(true);
    }
  });
});
