// What tells the CR450AF from the other Fuxing trains (docs/models/china-units-2.md;
// generator/cnCr450afNose.ts, cnCr450afCar.ts).

import { describe, expect, it } from "vitest";
import { crCr450afLod } from "../generator/cnUnits";
import { CHART, NARROW } from "../generator/cnCr450afNose";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-cr450af";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's triangles, and its materials' points as [d behind the front, height, side]. */
function car(unit: string) {
  const tris = readTriangles(designGlb(ID, { unit })).filter((t) => !t.interior);
  const front = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  const near = (p: readonly number[]): P => [front - p[0]!, p[1]!, p[2]!];
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => mats.includes(t.material)).flatMap((t) => t.p.map(near));
  /** The heights at which the plane d back cuts a material's triangles on the +Z side. */
  const cut = (mat: string, d: number): number[] => tris.filter((t) => t.material === mat && t.p.every((p) => p[2] > 0.05)).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!], x = front - d;
    return (a[0] - x) * (b[0] - x) < 0 ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [];
  }));
  return { points, cut };
}
/** Runs of d with no gap over `gap` between triangles. */
function runs(ps: readonly P[], gap = 0.2): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 2 < ps.length; i += 3) out.push(span(ps.slice(i, i + 3), 0));
  out.sort((a, b) => a[0] - b[0]);
  const joined: Array<[number, number]> = [];
  for (const [a, b] of out) {
    const last = joined[joined.length - 1];
    if (last && a - last[1] < gap) last[1] = Math.max(last[1], b); else joined.push([a, b]);
  }
  return joined;
}

describe("the CR450AF's nose", () => {
  const { points, cut } = car("endCar");

  it("grows from a round tip in one convex curve: no knob, lip or neck", () => {
    const ds = [0.1, 0.35, 0.6, 0.85, 1.1, 1.35, 1.6], at = (d: number) => ({ top: CHART.point(0, d)[1], low: CHART.point(8, d)[1], half: Math.max(CHART.point(3, d)[2], CHART.point(4, d)[2]) });
    for (const f of [(d: number) => at(d).top, (d: number) => -at(d).low, (d: number) => at(d).half]) {
      const slope = ds.slice(1).map((d, i) => (f(d) - f(ds[i]!)) / 0.25);
      slope.forEach((v, i) => { expect(v).toBeGreaterThan(0); if (i) expect(v).toBeLessThan(slope[i - 1]! + 0.03); });
    }
    expect(CHART.point(0, 0)[1]).toBeCloseTo(1.05, 2);
  });

  it("is folded sharply along the flank: a bright band over a hollow, the arrow standing out under it", () => {
    // 3 m back the side steps in under the crease and out again to the arrow's lower edge
    const crease = CHART.point(3, 3), over = CHART.point(4, 3), under = CHART.point(5, 3);
    expect(crease[2] - over[2]).toBeGreaterThan(0.12);
    expect(under[2] - over[2]).toBeGreaterThan(0.05);
    expect(crease[1] - over[1]).toBeGreaterThan(0.4);
    // the arrow springs from a point about 2.07 m back and widens
    const wide = (d: number): number => CHART.point(4, d)[1] - CHART.point(5, d)[1];
    expect(wide(2.07)).toBeLessThan(0.02);
    expect(wide(4.2)).toBeGreaterThan(0.55);
    expect(CHART.point(5, 7.4)[2] / NARROW).toBeCloseTo(1.61, 1);
  });

  it("carries a long three-cornered lamp in a dark panel under the red line, two windows behind it", () => {
    const lens = points("lampLens").filter((p) => p[2] > 0), [d0, d1] = span(lens, 0);
    expect(d1 - d0).toBeGreaterThan(2.1);
    const tall = (d: number): number => { const y = cut("lampLens", d); return Math.max(...y) - Math.min(...y); };
    expect(tall(3.9)).toBeGreaterThan(2 * tall(2.45));
    for (const d of [2.6, 3.4, 4.1]) {
      expect(Math.max(...cut("lampLens", d)), `lamp ${d} m back`).toBeLessThan(Math.min(...cut("red", d).filter((y) => y > 1.7 && y > Math.max(...cut("lampLens", d)) - 0.1)));
    }
    expect(span(points("lampHead").filter((p) => p[2] > 0 && p[0] < 5), 1)[1]).toBeLessThan(2.5);
    const upper = points("cabGlass").filter((p) => p[2] > 0 && p[1] > 2.45 && p[0] < 6.4);
    expect(span(upper, 0)[1] - span(upper, 0)[0]).toBeGreaterThan(1.3);
    expect(span(points("slat").filter((p) => p[2] > 0), 0)[0]).toBeGreaterThan(span(upper, 0)[1]);
  });

  it("draws the red line unbroken along the canopy from the cover to the crew door", () => {
    const top = (d: number): number[] => cut("red", d).filter((y) => y > 1.61 + (d - 1.6) * 0.27);
    let last = 0;
    for (let d = 1.63; d < 8.4; d += 0.15) {
      const y = top(d);
      expect(y.length, `red line ${d.toFixed(2)} m back`).toBeGreaterThan(0);
      const mid = (Math.min(...y) + Math.max(...y)) / 2;
      expect(Math.max(...y) - Math.min(...y), `its width ${d.toFixed(2)} m back`).toBeLessThan(0.13);
      if (last) { expect(mid).toBeGreaterThan(last); expect(mid - last).toBeLessThan(0.08); }
      last = mid;
    }
  });

  it("runs the canopy and the lamp panel back over the roof, closing 12.5 m and in a point 11.5 m back", () => {
    const canopy = points("canopy");
    expect(span(canopy, 0)[0]).toBeCloseTo(0.77, 1);
    expect(span(canopy, 0)[1]).toBeCloseTo(12.5, 1);
    expect(span(canopy.filter((p) => p[2] > 1.14), 0)[1]).toBeCloseTo(11.5, 1);
    expect(span(points("screenGlass"), 0)[0]).toBeCloseTo(2.24, 1);
    expect(span(points("screenGlass"), 0)[1]).toBeCloseTo(4.97, 1);
  });

  it("has three windows, one door and four more windows", () => {
    const panes = runs(points("glass").filter((p) => p[2] > 0 && p[0] > 9));
    expect(panes).toHaveLength(8);
    expect(panes.map(([a, b]) => b - a < 0.5)).toEqual([false, false, false, true, false, false, false, false]);
  });
});

describe("the CR450AF's cars", () => {
  for (const unit of ["endCar", "middleCar"]) it(`hide the ${unit}'s wheels behind closed skirts down to 0.2 m over the rail`, () => {
    const { points } = car(unit);
    const skirt = points("skirtG"), tread = points("tread");
    expect(span(skirt, 1)[0]).toBeCloseTo(0.2, 2);
    expect(span(skirt, 1)[1]).toBeCloseTo(0.75, 1);
    expect(span(tread, 1)[0]).toBeCloseTo(0, 2);
    expect(span(skirt, 0)[0]).toBeLessThan(span(tread, 0)[0] - 0.5);
    expect(span(skirt, 0)[1]).toBeGreaterThan(span(tread, 0)[1] + 0.5);
    expect(span(tread, 2)[1]).toBeLessThan(span(skirt, 2)[1] - 0.3);
  });

  it("an intermediate car has a door at each end in orange, two windows and seven more", () => {
    const { points } = car("middleCar"), panes = runs(points("glass").filter((p) => p[2] > 0));
    expect(panes).toHaveLength(11);
    expect(panes[3]![0] - panes[2]![1]).toBeGreaterThan(1.5);
    const orange = points("orange").filter((p) => p[1] > 1.85 && p[2] > 0);
    expect(span(orange, 0)[0]).toBeLessThan(0.3);
    expect(span(orange, 0)[1]).toBeGreaterThan(25);
  });
});

describe("the CR450AF's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCr450afLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
