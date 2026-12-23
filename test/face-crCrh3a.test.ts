// What tells the CRH3A from the other Hexie trains (docs/models/china-units-3.md; generator/cnCrh3aNose.ts,
// cnCrh3aCar.ts): the compact windscreen ending ahead of the gold panel's tail, the coupler cover's ring of
// seam, the deep white skirts with brown grilles, open only over the bogies, and two unlike end cars.

import { describe, expect, it } from "vitest";
import { crCrh3aLod } from "../generator/cnUnits";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh3a";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A model's triangles by material, the points as [d behind the front, height, side]. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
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

describe("the CRH3A's face", () => {
  const { tris, points } = car({ unit: "endCar" });

  it("has a compact windscreen that stays on the front, ahead of the gold panel's tail", () => {
    const [d0, d1] = span(points("screenGlass"), 0), [z0, z1] = span(points("screenGlass"), 2);
    expect(d0).toBeCloseTo(2.1, 1);
    expect(d1).toBeGreaterThan(3.9);
    expect(d1).toBeLessThan(4.3);
    // narrower than the body (1.62 m a side): it does not wrap round onto the cab's sides
    expect(z1).toBeLessThan(0.95);
    expect(z0).toBeCloseTo(-z1, 3);
    const gold = points("gold").filter((p) => p[2] > 0);
    expect(span(gold, 0)[0]).toBeCloseTo(2.9, 1);
    expect(span(gold, 0)[1]).toBeCloseTo(6.25, 1);
    const pane = span(points("cabGlass").filter((p) => p[2] > 0), 0);
    expect(pane[0]).toBeGreaterThan(3.7);
    expect(pane[1]).toBeLessThan(4.6);
  });

  it("closes the coupler cover with a ring of seam wider than it is tall", () => {
    const seam = points("seam").filter((p) => p[0] < 0.92);
    expect(span(seam, 2)[1]).toBeCloseTo(0.94, 1);
    expect(span(seam, 1)[0]).toBeLessThan(0.48);
    expect(span(seam, 1)[1]).toBeCloseTo(1.56, 1);
  });

  it("has angular lamp clusters with a head and a tail lamp each", () => {
    const lens = points("lampLens").filter((p) => p[2] > 0);
    expect(span(lens, 0)[0]).toBeLessThan(0.85);
    expect(span(lens, 0)[1]).toBeGreaterThan(1.7);
    for (const s of [1, -1]) {
      const [red, head] = [points("lampRed"), points("lampHead")].map((l) => span(l.filter((p) => p[2] * s > 0), 0));
      expect(red![1]).toBeLessThan(head![0]);
    }
  });

  it("carries white skirts down to 0.3 m, open over both bogies", () => {
    const low = tris("body").filter((t) => t.every((p) => p[2] > 0.7)).filter((t) => span(t, 1)[0] < 0.3).map((t) => span(t, 0));
    const covered = (d: number): boolean => low.some(([a, b]) => a <= d && b >= d);
    for (const d of [2.5, 3.9, 9, 14, 21, 27]) expect(covered(d), `${d} m back`).toBe(true);
    for (const d of [4.9, 6.1, 7.3, 22.7, 23.9, 25.1]) expect(covered(d), `${d} m back`).toBe(false);
    // brown grilles in them
    expect(panes(tris("grille").filter((t) => t.every((p) => p[0] > 8.6)))).toHaveLength(5);
  });
});

describe("the CRH3A's cars", () => {
  it("have the leading end car's door and six windows", () => {
    const row = panes(car({ unit: "endCar" }).tris("glass"));
    expect(row.map(([a, b]) => b - a > 1)).toEqual([false, true, true, true, true, true, true]);
  });
  it("have a door at each end of an intermediate car and nine windows between them", () => {
    const row = panes(car({ unit: "middleCar" }).tris("glass"));
    expect(row.map(([a, b]) => b - a > 1)).toEqual([false, ...Array.from({ length: 9 }, () => true), false]);
  });
  it("have a narrow pane ahead of the rear end car's six windows", () => {
    const { tris, points } = car({ unit: "train", cars: "2" });
    const [, end] = span(points("body"), 0);
    const row = panes(tris("glass").filter((t) => t.every((p) => p[0] > end / 2))).map(([a, b]) => b - a);
    expect(row).toHaveLength(8);
    expect(row[7]!).toBeLessThan(0.5);
    expect(row[6]!).toBeLessThan(0.6);
    expect(Math.min(...row.slice(0, 6))).toBeGreaterThan(1);
  });
});

describe("the CRH3A's distant model", () => {
  it("fits its budget at every train length (its eight cars once broke the fitting)", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCrh3aLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
