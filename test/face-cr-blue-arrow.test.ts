// What tells the DJJ1 Blue Arrow from China's other power-car trains: the upright windscreens low in a
// grey canopy that dips round them in a bowl, the broad navy band, the company's large name, the
// coaches' one long window band (docs/models/china-units-3.md; generator/cnBlueArrowNose.ts, cnBlueArrowCar.ts).

import { describe, expect, it } from "vitest";
import { BOWL, LAMP, nosePoint, SCREEN } from "../generator/cnBlueArrowNose";
import { COACH_BANDS, COACH_WINDOWS } from "../generator/cnBlueArrowCar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";

const ID = "proc-vehicle-cr-blue-arrow";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's materials as points [d behind the front, height, side]. */
function car(unit: string) {
  const tris = readTriangles(designGlb(ID, { unit })).filter((t) => !t.interior);
  const front = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  return (mat: string, from = 0, to = 99): P[] => tris.filter((t: Tri) => t.material === mat).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]])).filter((p) => p[0] >= from && p[0] <= to);
}
const power = car("endCar"), coach = car("middleCar"), trailer = car("drivingTrailer");

describe("the Blue Arrow's nose", () => {
  it("rises straight and smooth from a round bumper to the roof within 5 m", () => {
    for (let d = 0; d < 4.9; d += 0.05) expect(nosePoint(0, d + 0.05)[1]).toBeGreaterThanOrEqual(nosePoint(0, d)[1]);
    expect(nosePoint(0, 4.95)[1]).toBeCloseTo(3.95, 2);
    // the bumper's front about a metre up, three quarters of the car's width a metre back
    expect(nosePoint(0, 0)[1]).toBeCloseTo(1.07, 2);
    expect(2 * nosePoint(2, 1)[2]).toBeGreaterThan(2.2);
    // the face between the lamps and the windscreen's head is one plane
    const slope = (a: number, b: number): number => (nosePoint(0, b)[1] - nosePoint(0, a)[1]) / (b - a);
    expect(Math.abs(slope(1.3, 1.9) - slope(2.1, 2.7))).toBeLessThan(0.12);
  });

  it("carries two upright windscreen panes, not slits high in the roof", () => {
    for (const c of [power, trailer]) for (const s of [1, -1]) {
      const ps = c("rubber", 1.5, 3.1).filter((p) => p[2] * s > 0 && Math.abs(p[2]) < 1), [y0, y1] = span(ps, 1), [z0, z1] = span(ps, 2);
      expect(y0).toBeLessThan(2.75);
      expect(y1).toBeLessThan(3.35);
      expect(y1 - y0).toBeGreaterThan(0.5);
      // seen from ahead at most half as wide again as high
      expect((z1 - z0) / (y1 - y0)).toBeLessThan(1.6);
    }
  });

  it("dips the grey canopy in a round curve well below the panes", () => {
    const sill = Math.min(...SCREEN.map((p) => p[1]));
    expect(sill - BOWL[0]![1]).toBeGreaterThan(0.35);
    // the bowl: lowest on the centre line, ever steeper toward the flanks, over the lamps' windows
    const slope = BOWL.slice(1).map((p, i) => (p[1] - BOWL[i]![1]) / (p[0] - BOWL[i]![0]));
    for (let i = 1; i < slope.length; i++) expect(slope[i]!).toBeGreaterThan(slope[i - 1]! - 0.05);
    expect(Math.min(...LAMP.map((p) => p[1]))).toBeGreaterThan(1.2);
    for (const c of [power, trailer]) expect(span(c("canopy").filter((p) => Math.abs(p[2]) < 0.05), 1)[0]).toBeLessThan(2.35);
  });
});

describe("the Blue Arrow's paint", () => {
  it("runs a broad navy band along every car, down the nose to a teal line on the hatch", () => {
    for (const c of [power, coach, trailer]) {
      const [y0, y1] = span(c("navy", 14, 14.8).concat(c("navy").filter((p) => Math.abs(p[2]) > 1.53 && p[1] < 1.75)).filter((p) => p[1] > 1.3 && p[1] < 1.75), 1);
      expect(y1 - y0).toBeGreaterThan(0.3);
    }
    expect(span(power("teal"), 0)[1]).toBeLessThan(0.9);
    expect(coach("teal")).toHaveLength(0);
  });

  it("writes the company's name large behind a red logo on both sides of the power car", () => {
    for (const s of [1, -1]) {
      const name = power("navy", 9.9, 16.3).filter((p) => p[2] * s > 0 && p[1] > 1.8);
      expect(span(name, 0)[1] - span(name, 0)[0]).toBeGreaterThan(5.5);
      expect(span(name, 1)[1] - span(name, 1)[0]).toBeGreaterThan(0.75);
      const logo = span(power("logoRed").filter((p) => p[2] * s > 0), 0);
      expect(logo[0]).toBeGreaterThan(8.5);
      expect(logo[1]).toBeLessThan(9.95);
    }
    expect(trailer("logoRed")).toHaveLength(0);
  });
});

describe("the Blue Arrow's cars", () => {
  it("show one long row of wide windows in one dark band on a coach", () => {
    expect(COACH_BANDS).toHaveLength(1);
    expect(COACH_BANDS[0]![1] - COACH_BANDS[0]![0]).toBeGreaterThan(20);
    expect(COACH_WINDOWS.filter(([a, b]) => b - a > 1.3)).toHaveLength(9);
    // the pillars between the wide windows are narrower than half a window
    for (let i = 2; i < 10; i++) expect(COACH_WINDOWS[i]![0] - COACH_WINDOWS[i - 1]![1]).toBeLessThan(0.67);
  });

  it("keep the bogies clear of the skirts and one pantograph of two raised", () => {
    const wheels = power("tread").map((p) => p[0]);
    for (const [a, b] of [[3.2, 8.55], [13.8, 18.85]] as const) expect(wheels.filter((d) => d > a && d < b).length).toBeGreaterThan(0);
    expect(wheels.every((d) => (d > 3.2 && d < 8.55) || (d > 13.8 && d < 18.85))).toBe(true);
    expect(span(power("pantograph", 3, 9), 1)[1]).toBeLessThan(5);
    expect(span(power("pantograph", 13, 20), 1)[1]).toBeGreaterThan(5.4);
  });

  it("lay no face on another", () => {
    for (const unit of ["endCar", "middleCar", "drivingTrailer"]) expect(findCoplanarOverlaps(designGlb(ID, { unit })), unit).toEqual([]);
  }, 120_000);
});
