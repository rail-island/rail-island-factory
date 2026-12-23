// What tells the CR200J from the other Fuxing trains, and its two versions from each other
// (docs/models/china-units.md; generator/cnCr200jNose.ts, cnCr200jCar.ts).

import { describe, expect, it } from "vitest";
import { ARCH, HOOK, LOW_GREEN, LOW_WAVE, nosePoint, WAVE_TOP } from "../generator/cnCr200jNose";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-cr200j";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's materials as points [d behind the front, height, side]. */
function car(unit: string, livery: string) {
  const tris = readTriangles(designGlb(ID, { unit, livery })).filter((t) => !t.interior);
  const front = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The heights at which the plane d back cuts a material's triangles on the +Z side, lowest and highest. */
  const cut = (mat: string, d: number): [number, number] | null => {
    const ys = tris.filter((t) => t.material === mat && t.p.every((p) => p[2] > 0.3)).flatMap((t) => [0, 1, 2].flatMap((i) => {
      const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!], x = front - d;
      return (a[0] - x) * (b[0] - x) < 0 ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [];
    }));
    return ys.length ? [Math.min(...ys), Math.max(...ys)] : null;
  };
  return { points, cut };
}
const green = car("endCar", "green"), white = car("endCar", "whiteRed");

describe("the CR200J's nose", () => {
  it("is a deep round chin with a tall face over it, not a long ramp to a beak", () => {
    for (const v of ["A", "C"] as const) {
      const crown = (d: number): number => nosePoint(v, 0, d)[1], half = (d: number): number => nosePoint(v, 2, d)[2];
      // the chin already stands a metre high and more than a metre and a half wide 0.4 m behind the tip
      expect(crown(0.4) - nosePoint(v, 4, 0.4)[1], v).toBeGreaterThan(0.95);
      expect(2 * half(0.4), v).toBeGreaterThan(1.5);
      // and the roof is reached within 5 m
      expect(crown(5), v).toBeGreaterThan(4);
      for (let d = 0.2; d < 6; d += 0.1) expect(crown(d + 0.1), `${v} ${d}`).toBeGreaterThanOrEqual(crown(d));
    }
  });

  it("is rounder and shorter over the lamps on the white sets, on a wider body", () => {
    expect(nosePoint("C", 0, 1.2)[1]).toBeGreaterThan(nosePoint("A", 0, 1.2)[1] - 0.02);
    expect(nosePoint("C", 0, 0)[1]).toBeLessThan(nosePoint("A", 0, 0)[1]);
    expect(span(white.points("body"), 2)[1]).toBeGreaterThan(span(green.points("body"), 2)[1] + 0.05);
  });

  it("carries a slanted glazed cluster with two round lamps beside each lower corner of the windscreen", () => {
    for (const c of [green, white]) {
      const screen = span(c.points("clearPane"), 0), glass = c.points("lampLens");
      for (const s of [1, -1]) {
        const g = glass.filter((p) => p[2] * s > 0), [d0, d1] = span(g, 0);
        expect(d1 - d0).toBeGreaterThan(0.5);
        expect(d0).toBeLessThan(screen[0]);
        expect(d1).toBeGreaterThan(screen[0] - 0.1);
        // the rear, upper end stands farther out than the front, lower one
        const rear = g.filter((p) => p[0] > d1 - 0.1), fore = g.filter((p) => p[0] < d0 + 0.1);
        expect(Math.abs(rear[0]![2])).toBeGreaterThan(Math.abs(fore[0]![2]) + 0.1);
        expect(Math.min(...g.map((p) => Math.abs(p[2])))).toBeGreaterThan(0.8);
        const lamps = c.points("lampHead").filter((p) => p[2] * s > 0.7);
        expect(span(lamps, 0)[0]).toBeGreaterThan(d0);
        expect(span(lamps, 0)[1]).toBeLessThan(d1);
      }
    }
  });
});

describe("the CR200J's paint", () => {
  it("hooks the green sets' yellow line back over the band's arched front in a curve", () => {
    expect(span(green.points("yellow"), 0)[0]).toBeCloseTo(HOOK.point[0], 1);
    // the upper leg climbs to the band's top, bending, clear of the arch below it
    const at = (d: number): number => green.cut("yellow", d)![1];
    expect(at(7.6)).toBeGreaterThan(3);
    expect((at(5) - at(4)) - (at(7.6) - at(6.6))).toBeGreaterThan(0.12);
    for (const d of [6, 6.7, 7.4]) expect(green.cut("dark", d)![1]).toBeLessThan(at(d) - 0.15);
    expect((ARCH[1]![1] - ARCH[0]![1]) / (ARCH[1]![0] - ARCH[0]![0])).toBeGreaterThan(5 * ((ARCH[7]![1] - ARCH[6]![1]) / (ARCH[7]![0] - ARCH[6]![0])));
    // one unbroken line to the car's end
    for (let d = 3.4; d < 19.5; d += 0.23) expect(green.cut("yellow", d), `${d}`).not.toBeNull();
  });

  it("runs the white sets' red line unbroken into a smooth double wave under the cab window", () => {
    for (let d = 2.6; d < 19.5; d += 0.23) expect(white.cut("red", d), `${d}`).not.toBeNull();
    // each wave is one hump: up, then down, never a corner
    for (const w of [WAVE_TOP, LOW_WAVE]) {
      const slope = w.slice(1).map((p, i) => (p[1] - w[i]![1]) / (p[0] - w[i]![0])), turn = slope.findIndex((k) => k < 0);
      expect(turn).toBeGreaterThan(0);
      for (let i = 1; i < slope.length; i++) expect(Math.abs(slope[i]! - slope[i - 1]!)).toBeLessThan(0.25);
      for (let i = turn; i < slope.length; i++) expect(slope[i]!).toBeLessThanOrEqual(1e-9);
    }
    // two separate stripes where they overlap, over the green arch above the leading bogie
    expect(white.cut("red", 5)![1] - white.cut("red", 5)![0]).toBeGreaterThan(0.2);
    expect(Math.max(...LOW_GREEN.map((p) => p[1]))).toBeCloseTo(1.62, 2);
  });

  it("does not mix the versions: no yellow or orange on the white face, no red or green chin on the green one", () => {
    expect(white.points("yellow")).toHaveLength(0);
    expect(green.points("red")).toHaveLength(0);
    // the deep green front lies between the white cover's top and the grey visor
    expect(span(white.points("chin"), 0)[0]).toBeLessThan(0.4);
    expect(span(white.points("chin"), 0)[1]).toBeGreaterThan(3);
  });
});

describe("the CR200J's cars", () => {
  /** Panes on the +Z side: runs of d with a gap over 0.3 m between them. */
  const panes = (unit: string, livery: string): Array<[number, number]> => {
    const ps = car(unit, livery).points("glass").filter((p) => p[2] > 1), out: Array<[number, number]> = [];
    const spans: Array<[number, number]> = [];
    for (let i = 0; i + 2 < ps.length; i += 3) spans.push(span(ps.slice(i, i + 3), 0));
    spans.sort((a, b) => a[0] - b[0]);
    for (const [a, b] of spans) { const last = out[out.length - 1]; if (last && a - last[1] < 0.3) last[1] = Math.max(last[1], b); else out.push([a, b]); }
    return out;
  };

  it("have a layout each: none on the power car, eleven and two doors on a coach, eight and two doors on the control car", () => {
    for (const livery of ["green", "whiteRed"]) {
      expect(panes("endCar", livery)).toHaveLength(0);
      expect(panes("middleCar", livery)).toHaveLength(13);
      expect(panes("drivingTrailer", livery)).toHaveLength(10);
    }
  });

  it("keep the doors of the drum-shaped cars on the body where it draws in below the belly", () => {
    // the leaf's foot once hung 13 cm out from the side, straight under the widest line
    const foot = car("middleCar", "whiteRed").points("body", "red", "green", "slot").filter((p) => p[1] < 1.35);
    expect(span(foot, 2)[1]).toBeLessThan(1.56);
  });
});
