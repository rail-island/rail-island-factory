// What makes the AVE S-103 itself (docs/models/spain-trains.md, "S-103"; generator/esS103Nose.ts, esS103Car.ts):
// the long clear lamp lenses slanting up to the windscreen, the lounge window falling in one arch to a sloping
// wedge, the apron and the skirts down near the rail. The first drawing had small grey lamp boxes, a blunt
// rounded window end and bare bogies.

import { describe, expect, it } from "vitest";
import { renfeS103Lod } from "../generator/esUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-renfe-s103";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);

/** The outside of a unit: its materials' triangles with points as [d behind the front, height, side: + the train's right]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.filter((t) => t.material === "white").flatMap((t) => t.p as unknown as P[]), 0);
  const of = (...mats: string[]) => tris.filter((t) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { of, points: (...mats: string[]): P[] => of(...mats).flat() };
}
/** The highest place of a material's skin on the +z side where the plane d back cuts it. */
function topAt(tris: readonly P[][], d: number): number {
  return Math.max(...tris.filter((t) => t.every((p) => p[2] > -0.01)).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const [a, b] = [t[i]!, t[(i + 1) % 3]!];
    return (a[0] - d) * (b[0] - d) > 0 || a[0] === b[0] ? [] : [a[1] + ((d - a[0]) / (b[0] - a[0])) * (b[1] - a[1])];
  })));
}

const car = unit({ unit: "endCar" });

describe("the S-103's face", () => {
  it("has long clear lamp lenses rising and leaning out toward the windscreen", () => {
    const lens = car.points("lens").filter((p) => p[2] > 0), [low, high] = [min(lens, 1), max(lens, 1)];
    expect(high - low).toBeGreaterThan(0.3);
    expect(max(lens, 0) - min(lens, 0)).toBeGreaterThan(0.45);
    const outer = (y: number): number => max(lens.filter((p) => Math.abs(p[1] - y) < 0.05), 2);
    expect(outer(high)).toBeGreaterThan(outer(low) + 0.08);
  });

  it("holds an upper lamp and a lower one with the red tail lamp round it in each lens", () => {
    const right = (mat: string): P[] => car.points(mat).filter((p) => p[2] > 0.3 && p[0] < 1.3), white = right("lampClear"), red = right("tailLens");
    const upper = white.filter((p) => p[1] > 1.62), lower = white.filter((p) => p[1] < 1.62);
    expect(upper.length).toBeGreaterThan(0);
    expect(lower.length).toBeGreaterThan(0);
    expect(min(red, 1)).toBeLessThan(min(lower, 1));
    expect(max(red, 1)).toBeGreaterThan(max(lower, 1));
    expect(max(red, 1)).toBeLessThan(max(upper, 1) - 0.08);
  });

  it("lets the lounge window fall in one arch to a sloping wedge at its front", () => {
    const field = car.of("darkField", "cabGlass").filter((t) => t.every((p) => p[0] < 7.6)), points = field.flat();
    const tops = [2.3, 2.7, 3.2, 3.8, 4.4, 5.2, 5.9].map((d) => topAt(field, d));
    for (let i = 1; i < tops.length; i++) expect(tops[i]!).toBeGreaterThan(tops[i - 1]!);
    expect(tops[0]!).toBeLessThan(2.25);
    expect(tops[6]!).toBeGreaterThan(2.75);
    // the front edge slopes: its foot stands behind its top, and there is no upright end
    const front = points.reduce((a, b) => (b[0] < a[0] ? b : a)), foot = points.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(foot[1]).toBeLessThan(front[1] - 0.3);
    expect(foot[0]).toBeGreaterThan(front[0] + 0.2);
  });

  it("wears the grey from the collar over the glass into the roof, and the purple across the front", () => {
    const roof = car.points("roofG");
    expect(min(roof, 0)).toBeLessThan(1.2);
    expect(max(roof, 0)).toBeGreaterThan(24);
    expect(min(car.points("purple"), 0)).toBeLessThan(0.05);
  });
});

describe("the S-103's cars", () => {
  it("have the apron near the rail and skirts down the side", () => {
    const apron = car.points("white").filter((p) => p[0] < 2.4 && p[0] > 1);
    expect(min(apron, 1)).toBeLessThan(0.3);
    const skirt = car.of("belly").filter((t) => min(t, 0) < 13 && max(t, 0) > 13).flat();
    expect(min(skirt, 1)).toBeLessThan(0.45);
    expect(max(skirt, 2)).toBeGreaterThan(1.3);
  });

  it("carry the mark on the end car's blank side, behind a window field longer on the left", () => {
    const rear = (side: number): number => max(car.points("glass").filter((p) => p[0] > 11 && p[2] * side > 0.5), 0);
    expect(rear(-1)).toBeGreaterThan(rear(1) + 1);
    for (const side of [1, -1]) {
      const word = car.points("purple").filter((p) => p[2] * side > 0.5 && p[1] > 2);
      expect(min(word, 0)).toBeGreaterThan(rear(side));
    }
  });

  it("carry the raised pantograph in a sunk well behind a dome", () => {
    const { points } = unit({ unit: "middleCar" });
    expect(max(points("wellFloor"), 1)).toBeLessThan(3.95);
    expect(max(points("roofG"), 1)).toBeGreaterThan(4.3);
  });

  it("have no faces lying on each other", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const u of sets) expect(findCoplanarOverlaps(designGlb(ID, u)), JSON.stringify(u)).toEqual([]);
  });
});

describe("the S-103's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(renfeS103Lod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
