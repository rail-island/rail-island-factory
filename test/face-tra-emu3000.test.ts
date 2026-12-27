// What names the TRA EMU3000 at a glance (docs/models/tra-emu3000.md; generator/traEmu3000Nose.ts,
// traEmu3000Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-emu3000";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const pointsOf = (tris: readonly Tri[], mat: string): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
/** The runs of a material's triangles along x on the +Z side: how many separate shapes. */
function shapes(tris: readonly Tri[], mat: string, y: readonly [number, number]): Array<[number, number]> {
  const on = tris.filter((t) => t.material === mat && t.p.every((p) => p[2] > 1.2 && p[1] > y[0] && p[1] < y[1])).map((t): [number, number] => span(t.p as unknown as P[], 0)).sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const s of on) { const l = out[out.length - 1]; if (l && s[0] < l[1] + 0.05) l[1] = Math.max(l[1], s[1]); else out.push([s[0], s[1]]); }
  return out;
}

describe("the EMU3000's nose", () => {
  const tris = exterior({ unit: "endCar" });
  const front = span(pointsOf(tris, "white"), 0)[1];
  /** A material's points as [d behind the tip, height, side]. */
  const points = (mat: string): P[] => pointsOf(tris, mat).map((p): P => [front - p[0], p[1], p[2]]);

  it("pulls a black canopy from the dome down over a white bumper", () => {
    const black = points("canopy"), [y0, y1] = span(black, 1);
    expect(y0).toBeGreaterThan(1.2);
    expect(y0).toBeLessThan(1.35);
    // the dome stands above the coach's roof
    expect(y1).toBeGreaterThan(3.7);
    // its edge on the flank climbs steadily from the bumper to the roof
    const edge = (d: number): number => Math.min(...black.filter((p) => Math.abs(p[0] - d) < 0.25 && Math.abs(p[2]) > 0.8).map((p) => p[1]));
    expect(edge(1.0)).toBeLessThan(edge(2.0) - 0.4);
    expect(edge(2.0)).toBeLessThan(edge(3.4) - 0.3);
    // the bumper is the foremost thing, white from the chin up
    expect(span(points("white"), 0)[0]).toBeCloseTo(0, 2);
    expect(span(points("white").filter((p) => p[0] < 0.6), 1)[0]).toBeLessThan(0.45);
  });

  it("has a raked windscreen wider at its head than at its foot, the number in its corner", () => {
    const pane = points("screenGlass"), [y0, y1] = span(pane, 1), [d0, d1] = span(pane, 0);
    const wide = (a: number, b: number): number => { const [l, h] = span(pane.filter((p) => p[1] >= a && p[1] <= b), 2); return h - l; };
    expect(wide(y1 - 0.2, y1)).toBeGreaterThan(wide(y0, y0 + 0.05) + 0.4);
    expect((d1 - d0) / (y1 - y0)).toBeGreaterThan(0.8);
    expect(span(points("numberInk"), 2)[0]).toBeGreaterThan(0.2);
  });

  it("carries two lamps a side on the apron and two more in the dome", () => {
    const heads = points("lampHead");
    expect(heads.some((p) => p[1] > 3.3)).toBe(true);
    const low = heads.filter((p) => p[1] < 2.3 && p[2] > 0), small = points("lampRed").filter((p) => p[2] > 0);
    // the small lamp lies under the big one, nearer the middle
    expect(span(small, 1)[1]).toBeLessThan(span(low, 1)[0] + 0.02);
    expect(span(small, 2)[1]).toBeLessThan(span(low, 2)[1] - 0.1);
  });

  it("has a cab window like a fin, sharp ahead and tall behind", () => {
    const pane = points("cabGlass").filter((p) => p[2] > 0 && p[0] < 3.35), [d0, d1] = span(pane, 0);
    const tall = (a: number, b: number): number => { const [l, h] = span(pane.filter((p) => p[0] >= a && p[0] <= b), 1); return h - l; };
    expect(d1 - d0).toBeGreaterThan(1.0);
    expect(tall(d1 - 0.35, d1)).toBeGreaterThan(tall(d0, d0 + 0.2) + 0.2);
  });
});

describe("the EMU3000's cars", () => {
  it("each has its own row of separate windows", () => {
    const count = (unit: string): number => shapes(exterior({ unit }), "glass", [1.95, 2.72]).filter((s) => s[1] - s[0] > 0.6).length;
    expect(count("endCar")).toBe(10);
    expect(count("middleCar")).toBe(13);
    expect(count("pantographCar")).toBe(12);
    expect(count("businessClass")).toBe(12);
  });

  it("colours only the ends of the roof's edge", () => {
    const at = shapes(exterior({ unit: "middleCar" }), "strip", [3.1, 3.5]);
    expect(at.length).toBe(2);
    expect(at.reduce((l, s) => l + s[1] - s[0], 0)).toBeLessThan(10);
    const model = (livery: string): string => (DESIGNS.get(ID)!.build({ unit: "middleCar", livery }) as unknown as { palette: Record<string, MaterialSpec> }).palette.strip!.color;
    expect(new Set(["red", "blue"].map(model)).size).toBe(2);
  });

  it("keeps the short strip on the viewer's left from either side, and no strip near the cab", () => {
    const strip = (unit: string, side: number): number[][] => { const xs = pointsOf(exterior({ unit }), "strip").filter((p) => p[2] * side > 0).map((p) => p[0]); return [xs.filter((x) => x > 0), xs.filter((x) => x < 0)]; };
    const length = (xs: number[]): number => Math.max(...xs) - Math.min(...xs);
    for (const unit of ["middleCar", "pantographCar", "businessClass"]) {
      const [leftFront, leftRear] = strip(unit, -1), [rightFront, rightRear] = strip(unit, 1);
      expect(length(leftRear!), unit).toBeGreaterThan(3 * length(leftFront!));
      expect(length(rightFront!), unit).toBeGreaterThan(3 * length(rightRear!));
    }
    const [leftFront, leftRear] = strip("endCar", -1), [rightFront, rightRear] = strip("endCar", 1);
    expect([leftFront!.length, rightFront!.length]).toEqual([0, 0]);
    expect(length(leftRear!)).toBeGreaterThan(3 * length(rightRear!));
  });

  it("carries air conditioners 3.85 m long, two a car", () => {
    for (const unit of ["endCar", "middleCar", "pantographCar", "businessClass"]) {
      // the two units stand over 4.5 m apart, start to start
      const xs = pointsOf(exterior({ unit }), "coolerSide").map((p) => p[0]).sort((a, b) => a - b);
      const first = xs.filter((x) => x < xs[0]! + 4.5), second = xs.filter((x) => x >= xs[0]! + 4.5);
      for (const u of [first, second]) expect(u[u.length - 1]! - u[0]!, unit).toBeCloseTo(3.85, 1);
    }
  });

  it("carries a pantograph on the pantograph car alone, toward one end", () => {
    for (const unit of ["endCar", "middleCar", "businessClass"]) expect(span(pointsOf(exterior({ unit }), "carbon"), 1)[1], unit).toBe(-Infinity);
    const [x0, x1] = span(pointsOf(exterior({ unit: "pantographCar" }), "carbon"), 0);
    expect(Math.abs((x0 + x1) / 2)).toBeGreaterThan(5);
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "pantographCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      expect(model.groups.has("glass"), unit).toBe(true);
    }
  });
});

describe("the EMU3000's train", () => {
  it("keeps the set's order: a pantograph on car 3, and on car 7 of eight", () => {
    const cars = (n: string): number[] => {
      const carbon = pointsOf(exterior({ unit: "train", cars: n }), "carbon"), half = (2 * 21.35 + (Number(n) - 2) * 20.3) / 2;
      return [...new Set(carbon.map((p) => Math.floor((half - p[0] - 21.35) / 20.3) + 2))].sort();
    };
    expect(cars("4")).toEqual([3]);
    expect(cars("8")).toEqual([3, 7]);
  });
});
