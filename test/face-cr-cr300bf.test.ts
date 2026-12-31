// What makes the CR300BF itself (docs/models/china-units-2.md, "The CR300BF's body"; generator/cnCr300bfHull.ts,
// cnCr300bfNose.ts, cnCr300bfCar.ts): the drop-shaped cab window filling a slim pointed wing, the wide low
// windscreen, the grey that runs on under the nose, and the cars' own doors, windows and pantographs.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { crCr300bfLod } from "../generator/cnUnits";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-cr300bf";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);
const size = (ps: readonly P[], k: 0 | 1 | 2): number => max(ps, k) - min(ps, k);

/** The outside of a unit: its materials' triangles as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.flatMap((t) => t.p as unknown as P[]), 0);
  return (...mats: string[]): P[][] => tris.filter((t) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
}
const right = (tris: readonly P[][]): P[][] => tris.filter((t) => t.every((p) => p[2] > 0));
/** The area of triangles seen from the side. */
const area = (tris: ReadonlyArray<readonly P[]>): number => tris.reduce((s, [a, b, c]) => s + Math.abs((b![0] - a![0]) * (c![1] - a![1]) - (c![0] - a![0]) * (b![1] - a![1])) / 2, 0);

const car = unit({ unit: "endCar" });

describe("the CR300BF's nose", () => {
  // regression: the cab window was a small flat pane inside a blunt block of gold
  it("has a large drop-shaped cab window that all but fills its wing", () => {
    const pane = right(car("cabGlass"));
    expect(size(pane.flat(), 0)).toBeGreaterThan(1.4);
    expect(size(pane.flat(), 1)).toBeGreaterThan(0.55);
    const wing = right(car("line")).filter((t) => t.every((p) => p[0] < 6.6 && p[1] > 1.76 && p[2] > 0.9) && min(t, 1) > (min(t, 0) > 4.6 ? 1.95 : 0));
    const black = [...pane, ...right(car("cabMask")).filter((t) => t.every((p) => p[0] > 2.5 && p[0] < 5.4 && p[2] > 1.2 && p[1] < 3.1))];
    expect(area(black) / area(wing)).toBeGreaterThan(0.8);
    // the slim arm runs up to a sharp point behind the window
    const back = wing.flat().filter((p) => p[0] > 6);
    expect(max(back, 0)).toBeGreaterThan(6.2);
    expect(size(back, 1)).toBeLessThan(0.3);
    expect(min(back, 1)).toBeGreaterThan(3);
  });

  // regression: the windscreen was a long narrow oval
  it("has a wide low windscreen with a level foot", () => {
    const glass = car("bfGlass").flat(), top = max(glass, 0), foot = min(glass, 0);
    expect(size(glass, 2)).toBeGreaterThan(1.4);
    expect(top - foot).toBeLessThan(1.5);
    // the foot runs level nearly as wide as the glass itself
    const low = glass.filter((p) => p[0] < foot + 0.08);
    expect(size(low, 2)).toBeGreaterThan(1.1);
  });

  // regression: the grey skirt ended before the nose
  it("sweeps the grey of the skirts down under the nose to the plough plate", () => {
    const grey = car("skirtG").flat(), plate = car("lip").flat();
    expect(min(grey, 0)).toBeLessThan(0.75);
    expect(max(grey.filter((p) => p[0] < 1.5), 1)).toBeLessThan(0.75);
    expect(max(grey.filter((p) => p[0] > 5 && p[0] < 7), 1)).toBeGreaterThan(1);
    expect(min(plate, 1)).toBeLessThan(0.2);
    expect(min(plate, 0)).toBeGreaterThan(1.2);
  });

  it("carries its number on both sides under the lines", () => {
    const number = car("lettering").flat().filter((p) => p[0] < 5);
    expect(min(number, 2)).toBeLessThan(-1.3);
    expect(max(number, 2)).toBeGreaterThan(1.3);
    expect(max(number, 1)).toBeLessThan(1.6);
  });
});

describe("the CR300BF's cars", () => {
  it("have the leading bogie under the cab window, the bogies 17.5 m apart", () => {
    const d = car("tread").flat().map((p) => p[0]), lead = d.filter((v) => v < 12), rear = d.filter((v) => v > 12);
    const mid = (v: number[]): number => (Math.min(...v) + Math.max(...v)) / 2;
    expect(mid(lead)).toBeCloseTo(5.75, 1);
    expect(mid(rear) - mid(lead)).toBeCloseTo(17.5, 1);
  });

  it("have tall oval door windows half over the dark band", () => {
    const pane = right(unit({ unit: "middleCar" })("glass")).flat().filter((p) => p[0] < 1.65);
    expect(size(pane, 1) / size(pane, 0)).toBeGreaterThan(1.4);
    expect(max(pane, 1)).toBeGreaterThan(2.95);
    const high = pane.filter((p) => p[1] > max(pane, 1) - 0.05);
    expect(size(high, 0)).toBeLessThan(0.75 * size(pane, 0));
  });

  it("raise one pantograph at every train length, over its own car", () => {
    for (const cars of ["2", "3", "4", "8"]) {
      const high = unit({ unit: "train", cars })("pantograph", "carbon").flat().filter((p) => p[1] > 5.4);
      expect(high.length, `${cars} cars`).toBeGreaterThan(0);
      expect(size(high, 0), `${cars} cars`).toBeLessThan(3);
      const from = 27.35 + (cars === "8" ? 25.7 : 0);
      expect(min(high, 0)).toBeGreaterThan(from + 0.5);
      expect(max(high, 0)).toBeLessThan(from + 26);
    }
  });

  it("have no faces lying in one plane over each other", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const p of sets) expect(findCoplanarOverlaps(designGlb(ID, p)), JSON.stringify(p)).toEqual([]);
  });

  it("fit the distant model's budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCr300bfLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
