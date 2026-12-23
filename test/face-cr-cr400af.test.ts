// What tells the CR400AF, the red-striped "Red Dolphin", from the other Fuxing trains
// (docs/models/china-units.md; generator/cnCr400afNose.ts, cnCr400afCar.ts).

import { describe, expect, it } from "vitest";
import { crCr400afLod } from "../generator/cnUnits";
import { CHART } from "../generator/cnCr400afNose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-cr400af";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's triangles, and its materials' points as [d behind the front, height, side]. */
function car(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The heights at which the plane d back cuts a material's triangles on the +Z side. */
  const cut = (mat: string, d: number): number[] => tris.filter((t) => t.material === mat && t.p.every((p) => p[2] > 0.05)).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!], x = front - d;
    return (a[0] - x) * (b[0] - x) < 0 ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [];
  }));
  return { tris, points, cut };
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

describe("the CR400AF's nose", () => {
  const { tris, points, cut } = car({ unit: "endCar" });

  it("has a large windscreen high in the visor: 2.6 m long, 1.2 m across, up to the crown", () => {
    const glass = points("screenGlass"), [d0, d1] = span(glass, 0), [y0, y1] = span(glass, 1), [z0, z1] = span(glass, 2);
    expect(d0).toBeCloseTo(2.63, 1);
    expect(d1 - d0).toBeGreaterThan(2.4);
    expect(z1 - z0).toBeGreaterThan(1.15);
    expect(y0).toBeGreaterThan(2);
    expect(y1).toBeGreaterThan(3.2);
    // it fills the upper part of the grey visor, its rim thin
    const rim = points("screenRim").filter((p) => Math.abs(p[2]) < 0.1);
    expect(span(rim, 0)[0]).toBeGreaterThan(d0 - 0.06);
  });

  it("draws the red line round the visor thin, smooth and unbroken", () => {
    let last = 0;
    for (let d = 1.9; d < 5.5; d += 0.15) {
      const edge = CHART.point(1, d)[1], y = cut("red", d).filter((v) => Math.abs(v - edge) < 0.09);
      expect(y.length, `red line ${d.toFixed(2)} m back`).toBeGreaterThan(0);
      expect(Math.max(...y) - Math.min(...y), `its height ${d.toFixed(2)} m back`).toBeLessThan(0.06);
      if (last) { expect(Math.max(...y)).toBeGreaterThan(last); expect(Math.max(...y) - last).toBeLessThan(0.1); }
      last = Math.max(...y);
    }
    // its foot is a bowl across the nose, lowest in the middle
    const foot = points("red").filter((p) => p[0] < 1.45 && Math.abs(p[2]) < 0.45), front = (z: number) => Math.min(...foot.filter((p) => Math.abs(Math.abs(p[2]) - z) < 0.06).map((p) => p[0]));
    expect(front(0)).toBeCloseTo(1.1, 1);
    expect(front(0.4)).toBeGreaterThan(front(0) + 0.08);
  });

  it("closes the coupler with a round cap whose joint is one thin ring", () => {
    const seam = points("seam").filter((p) => p[0] < 0.75 && Math.abs(p[2]) > 0.05), [y0, y1] = span(seam, 1), [z0, z1] = span(seam, 2);
    expect(y1).toBeGreaterThan(1.4);
    expect(y0).toBeLessThan(0.6);
    expect(z1 - z0).toBeGreaterThan(1.4);
    // unbroken: every direction from its middle meets it
    const seen = new Set(seam.map((p) => Math.floor(((Math.atan2(p[1] - 1, p[2]) + Math.PI) / (2 * Math.PI)) * 24) % 24));
    expect(seen.size).toBeGreaterThanOrEqual(22);
    expect(span(seam.filter((p) => Math.abs(p[1] - 1) < 0.15 && p[2] > 0.5), 0)[1] - span(seam.filter((p) => Math.abs(p[1] - 1) < 0.15 && p[2] > 0.5), 0)[0]).toBeLessThan(0.08);
  });

  it("lays the wedge on the flank as one shape that tapers into the stripe and out over the band", () => {
    const wide = (d: number): number => { const y = cut("red", d).filter((v) => v < CHART.point(1, d)[1] - 0.15); return y.length ? Math.max(...y) - Math.min(...y) : 0; };
    expect(wide(1.45)).toBe(0);
    for (let d = 1.7; d < 3.2; d += 0.2) expect(wide(d + 0.2), `${d.toFixed(1)} m back`).toBeGreaterThan(wide(d));
    // its upper edge climbs without a step until it ends 7.9 m back
    let last = 0;
    for (let d = 1.7; d < 7.6; d += 0.2) {
      const top = Math.max(...cut("red", d).filter((v) => v < CHART.point(1, d)[1] - 0.15));
      if (last) { expect(top).toBeGreaterThan(last); expect(top - last).toBeLessThan(0.12); }
      last = top;
    }
  });

  it("carries a kite-shaped lamp, a long cab window and seven panes round one door", () => {
    expect(span(points("lampLens", "paneRim").filter((p) => p[2] > 0 && p[0] < 4.5), 0)[0]).toBeCloseTo(2.49, 1);
    const cab = span(points("cabGlass").filter((p) => p[2] > 0), 0);
    expect(cab[0]).toBeCloseTo(4.05, 1);
    expect(cab[1]).toBeCloseTo(6.5, 1);
    const panes = runs(points("glass").filter((p) => p[2] > 0));
    expect(panes).toHaveLength(8);
    expect(panes.map(([a, b]) => b - a < 0.6)).toEqual([false, false, false, true, false, false, false, false]);
  });

  it("lays no face on another", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "endCar", livery: "smart" }, { unit: "middleCar" }, { unit: "train", cars: "2" }];
    for (const p of sets) expect(findCoplanarOverlaps(designGlb(ID, p)), JSON.stringify(p)).toEqual([]);
    expect(tris.length).toBeLessThan(15_100);
  });
});

describe("the CR400AF's cars", () => {
  it("shows the wheels in open bays between the skirts", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const { points, cut } = car({ unit }), wheels = runs(points("tread").filter((p) => p[2] > 0));
      expect(wheels).toHaveLength(4);
      for (const [a, b] of wheels) for (const y of cut("skirtG", (a + b) / 2)) expect(y).toBeGreaterThan(0.6);
    }
  });

  it("an intermediate car has nine panes between two doors", () => {
    const panes = runs(car({ unit: "middleCar" }).points("glass").filter((p) => p[2] > 0));
    expect(panes).toHaveLength(11);
  });

  it("the smart livery swaps the wedge and the white line for the ribbon in three colours", () => {
    const { points } = car({ unit: "endCar", livery: "smart" });
    expect(points("white").filter((p) => p[0] < 24)).toHaveLength(0);
    for (const mat of ["yellow", "orange"]) {
      const [a, b] = span(points(mat).filter((p) => p[2] > 0.7), 0);
      expect(a, mat).toBeLessThan(2.2);
      expect(b, mat).toBeGreaterThan(26);
    }
  });
});

describe("the CR400AF's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCr400afLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
