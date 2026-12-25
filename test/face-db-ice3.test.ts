// What makes the ICE 3 itself (docs/models/germany-trains.md, "ICE 3"; generator/deIce3Nose.ts, deIce3Car.ts):
// the wide oval of glass with the dashboard behind its clear lower pane, the lounge window falling in one curve
// to a low front point, doors with tall oval windows. The first drawing had a narrow dark blob for a windscreen,
// a stepped window corner and rectangular door windows.

import { describe, expect, it } from "vitest";
import { dbIce3Lod } from "../generator/deUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-db-ice3";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);

/** The outside of a unit: its materials' triangles with points as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.filter((t) => t.material === "white").flatMap((t) => t.p as unknown as P[]), 0);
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

describe("the ICE 3's face", () => {
  it("has a wide oval of glass that closes at both ends", () => {
    const glass = car.points("canopy", "screen", "cabMask", "dash").filter((p) => p[0] < 7);
    const wide = (d: number, reach: number): number => max(glass.filter((p) => Math.abs(p[0] - d) < reach), 2);
    expect(min(glass, 0)).toBeGreaterThan(1.2);
    expect(max(glass, 0)).toBeLessThan(3.8);
    expect(wide(2.6, 0.15)).toBeGreaterThan(0.85);
    expect(wide(2.6, 0.15)).toBeGreaterThan(wide(1.4, 0.08) + 0.3);
    expect(wide(2.6, 0.15)).toBeGreaterThan(wide(3.7, 0.05) + 0.15);
  });

  it("shows the dashboard at the foot of the clear pane", () => {
    const pane = car.points("screen"), dash = car.points("dash");
    expect(max(pane, 0)).toBeLessThan(2.65);
    expect(min(dash, 0)).toBeLessThan(min(pane, 0) + 0.05);
    expect(max(dash, 0)).toBeLessThan(max(pane, 0) - 0.4);
  });

  it("holds the lamps and the louvres in one unit leaning out at its top", () => {
    const lens = car.points("lens").filter((p) => p[2] > 0), slats = car.points("louvreDark").filter((p) => p[2] > 0 && p[0] < 1.2 && p[1] > 1.2);
    expect(slats.length).toBeGreaterThan(0);
    expect(max(slats, 2)).toBeLessThan(max(lens, 2) - 0.1);
    const high = lens.filter((p) => p[1] > max(lens, 1) - 0.05), low = lens.filter((p) => p[1] < min(lens, 1) + 0.05);
    expect(max(high, 2)).toBeGreaterThan(max(low, 2) + 0.08);
  });

  it("lets the lounge window fall in one curve to a low front point", () => {
    const field = car.of("darkField", "cabGlass");
    const at = [2.3, 2.6, 3, 3.4, 3.8, 4.2, 4.7, 5.2, 5.8].map((d) => { const c = cut(field, d); expect(c, `${d} m back`).not.toBeNull(); return [d, ...c!] as const; });
    // rising all the way and ever more gently: no step, no straight top at the front
    for (let i = 1; i < at.length; i++) expect(at[i]![2], `${at[i]![0]} m back`).toBeGreaterThan(at[i - 1]![2]);
    for (let i = 2; i < at.length; i++) {
      const slope = (k: number): number => (at[k]![2] - at[k - 1]![2]) / (at[k]![0] - at[k - 1]![0]);
      expect(slope(i), `${at[i]![0]} m back`).toBeLessThan(slope(i - 1) + 0.03);
    }
    expect(at[0]![2]).toBeLessThan(2.25);
    expect(at[8]![2]).toBeGreaterThan(2.75);
  });
});

describe("the ICE 3's cars", () => {
  it("have doors with a tall window rounded at both ends", () => {
    const ring = car.points("ringSilver").filter((p) => p[2] > 0 && p[1] > 1.5), half = (y: number): number => { const r = ring.filter((p) => Math.abs(p[1] - y) < 0.04); return max(r, 0) - min(r, 0); };
    const [low, high] = [min(ring, 1), max(ring, 1)], across = max(ring, 0) - min(ring, 0);
    expect(high - low).toBeGreaterThan(1.5 * across);
    expect(half(high)).toBeLessThan(0.75 * across);
    expect(half(low)).toBeLessThan(0.75 * across);
  });

  it("carry the raised pantograph in a sunk well behind a dome", () => {
    const { points } = unit({ unit: "middleCar" });
    expect(max(points("wellFloor"), 1)).toBeLessThan(3.95);
    expect(max(points("white"), 1)).toBeGreaterThan(4.1);
  });

  it("wear each owner's mark", () => {
    expect(car.points("nsBlue")).toEqual([]);
    expect(unit({ unit: "endCar", livery: "nsInternational" }).points("nsBlue").length).toBeGreaterThan(0);
  });

  it("have no faces lying on each other", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "endCar", livery: "nsInternational" }, { unit: "middleCar" }, { unit: "middleCar", livery: "nsInternational" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const u of sets) expect(findCoplanarOverlaps(designGlb(ID, u)), JSON.stringify(u)).toEqual([]);
  });
});

describe("the ICE 3's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(dbIce3Lod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
