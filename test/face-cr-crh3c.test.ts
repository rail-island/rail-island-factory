// What makes the CRH3C itself (docs/models/china-units.md, "The CRH3C's body"; generator/cnCrh3cNose.ts,
// cnCrh3cCar.ts): the dark oval of glass with a clear lower pane and a grey collar round its foot, the lamps
// and louvres in one slanted unit, the lounge window's smooth arc to a point, the sunk well with its dome.
// The first drawing had one black patch up to the roof, loose lamp discs and a stepped window edge.

import { describe, expect, it } from "vitest";
import { crCrh3cLod } from "../generator/cnUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh3c";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);

/** The outside of a unit: its materials' triangles with points as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.flatMap((t) => t.p as unknown as P[]), 0);
  const of = (...mats: string[]) => tris.filter((t) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { of, points: (...mats: string[]): P[] => of(...mats).flat() };
}
/** The [low, high] of a material's skin on the +z side where the plane d back cuts it. */
function cut(tris: readonly P[][], d: number): [number, number] | null {
  const ys = tris.filter((t) => t.every((p) => p[2] > -0.01)).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const [a, b] = [t[i]!, t[(i + 1) % 3]!];
    if ((a[0] - d) * (b[0] - d) > 0 || a[0] === b[0]) return [];
    return [a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1])];
  }));
  return ys.length ? [Math.min(...ys), Math.max(...ys)] : null;
}

const car = unit({ unit: "endCar" });

describe("the CRH3C's face", () => {
  it("has an oval of glass well short of the roof, its lower pane clear", () => {
    const glass = car.points("canopy", "screen", "cabMask"), pane = car.points("screen");
    expect(max(car.points("canopy"), 1)).toBeLessThan(3.45);
    expect(max(pane, 1)).toBeLessThan(2.95);
    expect(max(glass, 2)).toBeLessThan(0.95);
    // the oval is widest at half its length and closes at both ends
    const wide = (d: number, reach = 0.12): number => max(car.points("canopy", "screen", "cabMask").filter((p) => Math.abs(p[0] - d) < reach && p[1] > 2.1), 2);
    expect(wide(2.5)).toBeGreaterThan(wide(1.45) + 0.1);
    expect(wide(2.5)).toBeGreaterThan(wide(3.74, 0.05) + 0.1);
  });

  it("wears a grey collar round the glass's foot that ends beside it", () => {
    const collar = car.points("collar");
    expect(min(collar, 0)).toBeGreaterThan(0.8);
    expect(max(collar, 0)).toBeLessThan(2.6);
  });

  it("holds the lamps and the louvres in one unit leaning out at its top", () => {
    const lens = car.points("lens", "lampHead", "lampRed").filter((p) => p[2] > 0 && p[1] < 1.85), slats = car.points("louvreDark").filter((p) => p[2] > 0 && p[0] < 1 && p[1] > 1.3);
    expect(slats.length).toBeGreaterThan(0);
    // side by side at one height, the louvres inside
    expect(min(slats, 1)).toBeLessThan(min(lens, 1) + 0.12);
    expect(max(slats, 1)).toBeGreaterThan(max(lens, 1) - 0.12);
    expect(max(slats, 2)).toBeLessThan(max(lens, 2) - 0.15);
    const high = lens.filter((p) => p[1] > max(lens, 1) - 0.05), low = lens.filter((p) => p[1] < min(lens, 1) + 0.05);
    expect(max(high, 2)).toBeGreaterThan(max(low, 2) + 0.08);
    // the white lamp stands over the red one
    expect(min(car.points("lampHead").filter((p) => p[1] < 1.85), 1)).toBeGreaterThan(min(car.points("lampRed"), 1) + 0.08);
  });

  it("closes the lounge window in one smooth arc to a point", () => {
    const field = car.of("darkField", "cabGlass");
    const at = [2.15, 2.4, 2.8, 3.2, 3.6, 4.0, 4.5, 5, 5.6, 6.3, 7.2].map((d) => { const c = cut(field, d); expect(c, `${d} m back`).not.toBeNull(); return [d, ...c!] as const; });
    // rising all the way and ever more gently: no step, no straight run at the front
    for (let i = 1; i < at.length; i++) expect(at[i]![2]).toBeGreaterThan(at[i - 1]![2]);
    for (let i = 2; i < at.length; i++) {
      const slope = (k: number): number => (at[k]![2] - at[k - 1]![2]) / (at[k]![0] - at[k - 1]![0]);
      expect(slope(i), `${at[i]![0]} m back`).toBeLessThan(slope(i - 1) + 0.03);
    }
    expect(at[0]![2] - at[0]![1], "a point at the front").toBeLessThan(0.35);
    expect(at[10]![2] - at[10]![1]).toBeGreaterThan(0.8);
  });
});

describe("the CRH3C's cars", () => {
  it("carry the pantograph in a sunk well behind a dome on the second car", () => {
    const { points } = unit({ unit: "middleCar" });
    const floor = points("wellFloor"), dome = points("white").filter((p) => p[1] > 4.15);
    expect(max(floor, 1)).toBeLessThan(3.95);
    expect(max(points("wallInside"), 1)).toBeGreaterThan(4.08);
    expect(max(dome, 0)).toBeLessThan(min(floor, 0) + 0.3);
    expect(max(dome, 0) - min(dome, 0)).toBeGreaterThan(2);
  });

  it("have no faces lying on each other", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const u of sets) expect(findCoplanarOverlaps(designGlb(ID, u)), JSON.stringify(u)).toEqual([]);
  });
});

describe("the CRH3C's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCrh3cLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
