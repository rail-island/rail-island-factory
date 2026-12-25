// What tells the DJJ2 China Star from China's other power-car trains: the flat "platypus" bill over a
// flared lip, one windscreen inside a broad dark surround, the blue ending in a smooth bowl, almond
// lamp covers with reflectors, the large emblem, the trailers' black ribbon
// (docs/models/china-units-3.md; generator/cnChinaStarNose.ts, cnChinaStarCar.ts).

import { describe, expect, it } from "vitest";
import { CHART } from "../generator/cnChinaStarNose";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";

const ID = "proc-vehicle-cr-china-star";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's materials as points [d as the nose module counts it, height, side]: the blunt tip stands at 0.09. */
function car(unit: string) {
  const tris = readTriangles(designGlb(ID, { unit })).filter((t) => !t.interior);
  const front = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0]))) + (unit === "endCar" ? 0.09 : 0);
  return (mat: string, from = 0, to = 99): P[] => tris.filter((t: Tri) => t.material === mat).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]])).filter((p) => p[0] >= from && p[0] <= to);
}
const power = car("endCar"), coach = car("middleCar");

describe("the China Star's nose", () => {
  it("is a flat, broad bill rising in a straight hood", () => {
    for (let d = 0; d < 6.5; d += 0.05) expect(CHART.point(0, d + 0.05)[1]).toBeGreaterThanOrEqual(CHART.point(0, d)[1] - 1e-6);
    // 0.8 m back it is much wider than high
    expect(2 * CHART.point(2, 0.8)[2]).toBeGreaterThan(2.2 * (CHART.point(0, 0.8)[1] - CHART.point(4, 0.8)[1]));
  });

  it("sets the windscreen inside a broad dark surround, apart from the blue", () => {
    const [glass, rim] = [power("screenGlass"), power("surround")];
    for (const k of [0, 2] as const) { const [a, b] = [span(glass, k), span(rim, k)]; expect(a[0] - b[0]).toBeGreaterThan(0.06); expect(b[1] - a[1]).toBeGreaterThan(0.06); }
    expect(span(glass, 2)[1]).toBeGreaterThan(1.15);
    // no blue inside the surround on the centre line
    expect(power("blue", 2.6, 3.9).filter((p) => Math.abs(p[2]) < 0.6)).toHaveLength(0);
  });

  it("ends the blue in one smooth bowl under the windscreen", () => {
    // the foremost blue on each strip across the hood falls back evenly from the middle outward
    const at = [0, 0.3, 0.6, 0.85].map((z) => Math.min(...power("blue", 1, 3).filter((p) => Math.abs(Math.abs(p[2]) - z) < 0.12).map((p) => p[0])));
    expect(at[0]).toBeCloseTo(1.505, 1);
    for (let i = 1; i < at.length; i++) { expect(at[i]!).toBeGreaterThan(at[i - 1]! - 0.02); expect(at[i]! - at[i - 1]!).toBeLessThan(0.25); }
  });

  it("carries almond lamp covers with a reflector each and two in the middle one", () => {
    for (const s of [1, -1]) {
      const lens = power("lampLens").concat(power("lampLight")).filter((p) => p[2] * s > 0.75), [d0, d1] = span(lens, 0), [y0, y1] = span(lens, 1);
      expect(d1 - d0).toBeGreaterThan(1.2);
      expect(y1 - y0).toBeGreaterThan(0.24);
      expect(power("chrome", 1, 3).some((p) => p[2] * s > 1)).toBe(true);
      expect(power("chrome", 1, 3).some((p) => p[2] * s > 0.03 && p[2] * s < 0.3)).toBe(true);
    }
  });
});

describe("the China Star's cars", () => {
  it("write the large emblem on both sides of the power car", () => {
    for (const s of [1, -1]) {
      const of = (mat: string): P[] => power(mat, 11, 16).filter((p) => p[2] * s > 0);
      const [red, blue, text] = [of("emblemRed"), of("emblemBlue"), of("marking")];
      expect(span(red, 0)[1] - span(red, 0)[0]).toBeGreaterThan(3.2);
      expect(span(red, 1)[1] - span(red, 1)[0]).toBeGreaterThan(0.9);
      expect(span(blue, 1)[1] - span(blue, 1)[0]).toBeGreaterThan(0.55);
      expect(span(text, 0)[1] - span(text, 0)[0]).toBeGreaterThan(1.9);
    }
  });

  it("run one black window ribbon between the trailer's doors", () => {
    const [d0, d1] = span(coach("ribbon"), 0);
    expect(d1 - d0).toBeGreaterThan(21);
    expect(span(coach("ribbon"), 1)[0]).toBeGreaterThan(2);
  });

  it("lay no face on another", () => {
    for (const unit of ["endCar", "middleCar"]) expect(findCoplanarOverlaps(designGlb(ID, { unit })), unit).toEqual([]);
  }, 120_000);
});
