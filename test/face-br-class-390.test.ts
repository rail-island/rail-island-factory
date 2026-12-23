// What tells the Class 390 Pendolino from other high-speed trains (docs/models/uk-trains.md;
// generator/brClass390Nose.ts, brClass390Car.ts): the short domed cab, the teardrop lamps round the
// corners, Avanti's teal meeting the black mask over the yellow, the small separate windows.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { brClass390Lod } from "../generator/ukUnits";

const ID = "proc-vehicle-br-class-390";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's triangles by material, the points as [d behind the front, height, side]. */
function car(livery: string, unit = "endCar") {
  const all = readTriangles(designGlb(ID, { unit, livery })).filter((t) => !t.interior);
  const front = Math.max(...all.flatMap((t) => t.p.map((p) => p[0])));
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.length === 0 || mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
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

for (const livery of ["virgin", "avanti"]) describe(`the Pendolino's face, ${livery}`, () => {
  const { points } = car(livery);

  it("is short and domed: the roof is up at its full height five metres behind the tip", () => {
    const skin = points("smile", "cabMask", "screenGlass", "domeG", "cantLine");
    const top = (d0: number, d1: number): number => span(skin.filter((p) => p[0] >= d0 && p[0] <= d1), 1)[1];
    expect(top(0, 0.8)).toBeGreaterThan(2.2);
    expect(top(0, 2.3)).toBeGreaterThan(3.3);
    expect(top(4, 5.6)).toBeGreaterThan(3.85);
    // and it falls to the well behind it
    expect(span(points("domeG").filter((p) => p[0] > 7.3), 1)[1]).toBeLessThan(3.8);
  });

  it("has large teardrop lamps that sweep round the corners, a head and a tail lamp in each", () => {
    const lens = points("lampGlass", "lampFrame").filter((p) => p[2] > 0);
    const [d0, d1] = span(lens, 0), [y0, y1] = span(lens, 1);
    expect(d1 - d0).toBeGreaterThan(0.5);
    expect(y1 - y0).toBeGreaterThan(0.4);
    // it rises toward the side
    const high = lens.reduce((a, b) => (b[1] > a[1] ? b : a)), low = lens.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(high[0]).toBeGreaterThan(low[0] + 0.2);
    for (const mat of ["lampHead", "lampRed"]) for (const s of [1, -1]) expect(points(mat).filter((p) => p[2] * s > 0).length, mat).toBeGreaterThan(0);
  });
});

describe("the Pendolino's paint", () => {
  it("keeps Avanti's yellow on the lower nose: beside the windscreen teal meets the black", () => {
    // the yellow's surface over the lamps, but for the thin line over the windscreen
    const beside = (livery: string): P[] => car(livery).points("smile").filter((p) => p[1] > 2.4 && Math.abs(p[2]) > 0.9);
    expect(beside("avanti")).toHaveLength(0);
    expect(beside("virgin").length).toBeGreaterThan(0);
  });
});

describe("the Pendolino's cars", () => {
  it("has a door behind the cab, five windows and a door at the inner end", () => {
    const row = panes(car("avanti").tris("glass")).map(([a, b]) => b - a);
    expect(row.map((w) => w > 1)).toEqual([false, true, true, true, true, true, false]);
  });
  it("has a door at each end of an intermediate car and eight windows between them", () => {
    const row = panes(car("virgin", "middleCar").tris("glass")).map(([a, b]) => b - a);
    expect(row.map((w) => w > 1)).toEqual([false, ...Array.from({ length: 8 }, () => true), false]);
  });
  it("leans its sides in over the waist and under it", () => {
    const side = car("virgin", "middleCar").points("vSilver", "vRed");
    const wide = (y0: number, y1: number): number => span(side.filter((p) => p[1] > y0 && p[1] < y1), 2)[1];
    expect(wide(1.75, 1.85)).toBeGreaterThan(1.35);
    expect(wide(3.2, 3.35)).toBeLessThan(1.18);
    expect(wide(1.05, 1.12)).toBeLessThan(1.23);
  });
});

describe("the Pendolino's distant model", () => {
  it("fits its budget at every train length", () => {
    for (const livery of ["virgin", "avanti"]) for (let cars = 2; cars <= 8; cars++) expect(brClass390Lod({ unit: "train", cars: String(cars), livery }).triangleCount(), `${livery}, ${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
