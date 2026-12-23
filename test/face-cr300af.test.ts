// What tells the CR300AF from the other Fuxing trains (docs/models/china-units-2.md;
// generator/cnCr300afNose.ts, cnCr300afCar.ts): the almond headlamps, the long flat cab side window
// over the arrow, the one closed hatch on the round tip. Plus the nose chart they are drawn in.

import { describe, expect, it } from "vitest";
import { CHART } from "../generator/cnCr300afNose";
import { crCr300afLod } from "../generator/cnUnits";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { strip } from "../generator/noseChart";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-cr300af";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's triangles by material, the points as [d behind the front, height, side]. */
function car(unit: string) {
  const all = readTriangles(designGlb(ID, { unit })).filter((t) => !t.interior);
  const front = Math.max(...all.flatMap((t) => t.p.map((p) => p[0])));
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { tris, points: (...mats: string[]): P[] => tris(...mats).flat() };
}
/** The d spans of the panes on the +Z side. */
function panes(tris: readonly P[][]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [a, b] of tris.filter((t) => t.every((p) => p[2] > 0)).map((t) => span(t, 0)).sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a - last[1] < 0.2) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
}

describe("the CR300AF's face", () => {
  const { tris, points } = car("endCar");

  it("has long almond headlamps of glass beside the windscreen's foot, not thin bars", () => {
    const lens = points("lampLens").filter((p) => p[2] > 0), [d0, d1] = span(lens, 0);
    expect(d0).toBeLessThan(1.2);
    expect(d1).toBeGreaterThan(2.6);
    // widest in the middle, pointed at both ends
    const across = (d: number): number => {
      const z = tris("lampLens", "lampHead").filter((t) => t.every((p) => p[2] > 0)).flatMap((t) => [0, 1, 2].flatMap((i) => { const [a, b] = [t[i]!, t[(i + 1) % 3]!]; return (a[0] - d) * (b[0] - d) < 0 ? [a[2] + ((b[2] - a[2]) * (d - a[0])) / (b[0] - a[0])] : []; }));
      return Math.max(...z) - Math.min(...z);
    };
    expect(across(1.6)).toBeGreaterThan(0.13);
    expect(across(1.12)).toBeLessThan(0.08);
    expect(across(2.65)).toBeLessThan(0.05);
    expect(span(points("screenGlass"), 0)[0]).toBeCloseTo(1.8, 1);
  });

  it("has a long flat diamond of a cab side window above the arrow, ahead of the band's point", () => {
    const pane = points("cabGlass").filter((p) => p[2] > 0), [d0, d1] = span(pane, 0), [y0, y1] = span(pane, 1);
    expect(d0).toBeCloseTo(3.7, 1);
    expect(d1).toBeCloseTo(5.85, 1);
    expect((d1 - d0) / (y1 - y0)).toBeGreaterThan(3.5);
    const arrow = points("red").filter((p) => p[2] > 0 && p[1] < 2.2);
    expect(span(arrow, 0)[0]).toBeCloseTo(1.8, 1);
    expect(span(points("band").filter((p) => p[0] < 8), 0)[0]).toBeCloseTo(4.6, 1);
  });

  it("closes the coupler with one hatch: a ring of seam without a gap round the tip", () => {
    const seam = points("seam").filter((p) => p[0] < 0.75 && Math.abs(p[2]) > 0.02);
    // seen from ahead round the hatch's middle, along the strokes' edges: no direction without seam
    const ring = tris("seam").filter((t) => t.every((p) => p[0] < 0.75)).flatMap((t) => [0, 1, 2].flatMap((i) => [0, 0.25, 0.5, 0.75].map((k): P => { const [a, b] = [t[i]!, t[(i + 1) % 3]!], at = (n: 0 | 1 | 2): number => a[n] + (b[n] - a[n]) * k; return [at(0), at(1), at(2)]; })))
      .filter((p) => Math.hypot(p[1] - 1.05, p[2]) > 0.4);
    const angles = ring.map((p) => Math.atan2(p[1] - 1.05, p[2])).sort((a, b) => a - b);
    const gaps = angles.map((a, i) => (i ? a - angles[i - 1]! : a + 2 * Math.PI - angles[angles.length - 1]!));
    expect(Math.max(...gaps)).toBeLessThan(0.15);
    expect(span(seam, 1)[0]).toBeCloseTo(0.6, 1);
    expect(span(seam, 1)[1]).toBeCloseTo(1.55, 1);
    expect(span(seam, 2)[1]).toBeCloseTo(0.77, 1);
  });

  it("has one passenger door behind the band's point, then six windows and a blank rear end", () => {
    const row = panes(tris("glass"));
    expect(row.filter(([a, b]) => b - a < 0.6)).toHaveLength(1);
    expect(row.filter(([a, b]) => b - a > 1)).toHaveLength(6);
    expect(row[0]![1] - row[0]![0]).toBeLessThan(0.6);
    expect(row[0]![0]).toBeGreaterThan(9);
    expect(27.3 - row[6]![1]).toBeGreaterThan(3.5);
  });
});

describe("the CR300AF's intermediate car", () => {
  it("has a door at each end and nine windows between them", () => {
    const row = panes(car("middleCar").tris("glass"));
    expect(row.map(([a, b]) => b - a > 1)).toEqual([false, ...Array.from({ length: 9 }, () => true), false]);
  });
});

describe("the CR300AF's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCr300afLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});

describe("the nose chart", () => {
  it("keeps a line straight across the skin's facets (the stripe once waved from row to row)", () => {
    const line = CHART.side([[4, 1.8], [8.7, 1.7]]);
    for (let d = 4.03; d < 8.7; d += 0.07) {
      let i = 0;
      while (line[i + 1]![1] < d) i++;
      const [a, b] = [line[i]!, line[i + 1]!], u = a[0] + ((b[0] - a[0]) * (d - a[1])) / (b[1] - a[1]);
      expect(Math.abs(CHART.skinY(u, d) - (1.8 - ((d - 4) * 0.1) / 4.7)), `${d.toFixed(2)} m back`).toBeLessThan(0.002);
    }
  });
  it("fills between two lines with different numbers of points without moving either", () => {
    const parts = strip([[0, 0], [0, 1], [0, 3]], [[1, 0], [1, 3]]);
    expect(parts).toHaveLength(3);
    expect(new Set(parts.flat().map((p) => p.join())).size).toBe(5);
  });
});
