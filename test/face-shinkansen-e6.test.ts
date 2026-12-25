// What makes the E6 itself (docs/models/shinkansen.md, "The E6"; generator/shinkansenE6Nose.ts,
// shinkansenE6Car.ts): measured on photographs of sets S12, Z5, Z8 and Z14.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-shinkansen-e6";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points by material as [d behind the front, height, side], and its outline at a place. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = all.reduce((x, t) => Math.max(x, t.p[0][0], t.p[1][0], t.p[2][0]), -Infinity);
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The skin's cut at d, as [height, side]. */
  const cut = (d: number): Array<[number, number]> => tris("red", "white", "silver", "roofG", "skirtG", "cabFrame", "e6Glass", "seam").flatMap((t) => [0, 1, 2].flatMap((i): Array<[number, number]> => {
    const [a, b] = [t[i]!, t[(i + 1) % 3]!];
    if ((a[0] - d) * (b[0] - d) >= 0) return [];
    const k = (d - a[0]) / (b[0] - a[0]);
    return [[a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]];
  }));
  return { all, tris, points: (...mats: string[]): P[] => tris(...mats).flat(), cut };
}
/** Separate groups of points along the car. */
const groups = (ps: readonly P[], gap = 0.15): number => { const d = ps.map((p) => p[0]).sort((a, b) => a - b); return d.filter((v, i) => i === 0 || v - d[i - 1]! > gap).length; };

describe("the E6's face", () => {
  const { points, cut } = car({ unit: "endCar" });
  const top = (d: number): number => Math.max(...cut(d).map((p) => p[0]));

  it("has a deep round bulb, not a flat bill", () => {
    const at = cut(0.45), y = at.map((p) => p[0]), z = at.map((p) => Math.abs(p[1]));
    expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.9);
    // about as wide as 1.8 times its depth, never a bill three times as wide
    expect((2 * Math.max(...z)) / (Math.max(...y) - Math.min(...y))).toBeLessThan(2.1);
  });

  it("closes the coupler with one round seam in an upright plane", () => {
    const seam = points("seam"), [d0, d1] = span(seam, 0), [y0, y1] = span(seam, 1), z = span(seam, 2);
    expect(d1 - d0).toBeLessThan(0.03);
    expect(y0).toBeLessThan(0.65);
    expect(y1).toBeGreaterThan(1.6);
    expect(z[1]).toBeCloseTo(0.98, 1);
    expect(-z[0]).toBeCloseTo(z[1], 3);
  });

  it("carries a canopy narrower than the nose, flowing into the roof without a step", () => {
    const [, z1] = span(points("cabFrame"), 2);
    expect(z1).toBeLessThan(0.82);
    for (let d = 3.4; d < 12; d += 0.4) { const r = top(d + 0.4) - top(d); expect(r, `at ${d}`).toBeGreaterThan(-0.02); expect(r, `at ${d}`).toBeLessThan(0.24); }
  });

  it("stands exactly as far to the left as to the right", () => {
    const [a, b] = span(points(...new Set(car({ unit: "endCar" }).all.map((t) => t.material))), 2);
    expect(-a).toBeCloseTo(b, 4);
  });
});

describe("the E6's sides", () => {
  it("gives each car its own windows: eight on E621, seven on set Z8, fifteen on an intermediate car", () => {
    // each frame's two rounded ends
    const row = (p: Record<string, string>): number => groups(car(p).points("paneRim").filter((q) => q[0] > (p.unit === "endCar" ? 13 : 0) && q[1] > 2.1 && q[1] < 2.6)) / 2;
    expect(row({ unit: "endCar" })).toBe(8);
    expect(row({ unit: "endCar", livery: "akita" })).toBe(7);
    expect(row({ unit: "middleCar" })).toBe(15);
  });

  it("rounds the windows' corners", () => {
    // no glass reaches the corner of its window's box
    const pane = car({ unit: "middleCar" }).points("paneRim").filter((p) => p[2] > 0 && p[0] < 3.9 && p[1] < 2.7), [d0] = span(pane, 0), [y0] = span(pane, 1);
    expect(Math.min(...pane.map((p) => p[0] - d0 + p[1] - y0))).toBeGreaterThan(0.06);
  });

  it("raises the pantographs on the cars beside the end cars", () => {
    const { all } = car({ unit: "train", cars: "7" }), x = all.filter((t) => t.material === "emblem").map((t) => t.p[0]![0]);
    expect(groups(x.map((v): P => [v, 0, 0]), 5)).toBe(2);
    expect(Math.max(...x)).toBeGreaterThan(45);
    expect(Math.min(...x)).toBeLessThan(-25);
  });

  it("lays no face on another", () => {
    for (const p of [{ unit: "endCar" }, { unit: "endCar", livery: "akita" }, { unit: "middleCar" }] as Array<Record<string, string>>) expect(findCoplanarOverlaps(designGlb(ID, p))).toEqual([]);
  });
});
