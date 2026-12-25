// What makes the CRH380D itself (docs/models/china-units-2.md, "The CRH380D's body"; generator/cnCrh380dNose.ts,
// cnCrh380dCar.ts): long slanted lamp units inside the dark cab window, a white arch between that window and the
// windscreen, the CRH mark on white behind the last window and the name over the band. The first drawing had white
// slivers and a red patch for lamps, one broad dark band round the glass, and the mark lost on black.

import { describe, expect, it } from "vitest";
import { crCrh380dLod } from "../generator/cnUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh380d";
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

describe("the CRH380D's face", () => {
  it("holds the headlamp and the LED unit in one long slanted dark field on each side", () => {
    for (const s of [1, -1]) {
      const on = (...mats: string[]): P[] => car.points(...mats).filter((p) => p[2] * s > 0);
      const mask = on("cabMask"), led = on("ledLens"), lens = on("lens", "lampHead");
      // the field runs from a point ahead of the LEDs to behind the cab window
      expect(min(mask, 0)).toBeLessThan(1.7);
      expect(max(mask, 0)).toBeGreaterThan(6.5);
      for (const lamp of [led, lens]) {
        expect(max(lamp, 0) - min(lamp, 0), "a long lens").toBeGreaterThan(0.5);
        expect(max(lamp, 1) - min(lamp, 1), "rising backwards").toBeGreaterThan(0.2);
      }
      expect(min(lens, 0), "the headlamp behind the LEDs").toBeGreaterThan(min(led, 0) + 0.5);
      expect(min(led, 1)).toBeGreaterThan(1.5);
    }
  });

  it("leaves a white arch between the cab window and the windscreen", () => {
    const at = (tris: readonly P[][], d: number): number[] => tris.filter((t) => t.every((p) => p[2] > -0.01)).flatMap((t) => [0, 1, 2].flatMap((i) => {
      const [a, b] = [t[i]!, t[(i + 1) % 3]!];
      if ((a[0] - d) * (b[0] - d) > 0 || a[0] === b[0]) return [];
      return [a[2] + ((d - a[0]) / (b[0] - a[0])) * (b[2] - a[2])];
    }));
    for (const d of [3.4, 4, 4.6, 5.2, 5.8]) {
      const top = Math.min(...at(car.of("cabMask", "cabGlass"), d)), glass = Math.max(...at(car.of("canopy", "border", "screen", "cap"), d));
      expect(top - glass, `${d} m back`).toBeGreaterThan(0.03);
      expect(at(car.of("white"), d).filter((z) => z > glass - 0.01 && z < top + 0.01).length, `${d} m back`).toBeGreaterThan(0);
    }
  });
});

describe("the CRH380D's cars", () => {
  it("wear deep skirts, open round the bogies", () => {
    const skirt = car.of("white");
    for (const d of [3, 8.5, 12, 16, 20, 27]) expect(cut(skirt, d)![0], `${d} m back`).toBeLessThan(0.45);
    for (const d of [4.7, 5.6, 23.6, 24.4]) expect(cut(skirt, d)![0], `${d} m back`).toBeGreaterThan(0.6);
  });

  it("carry the mark on white behind the last window, the name and emblem over the band", () => {
    for (const s of [1, -1]) {
      const side = (mat: string, d0: number, d1: number, y0: number, y1: number): P[] => car.points(mat).filter((p) => p[2] * s > 1 && p[0] > d0 && p[0] < d1 && p[1] > y0 && p[1] < y1);
      const letters = side("letterBlack", 25, 27.4, 1.9, 2.7), swoosh = side("blue", 23.8, 25.4, 1.85, 2.8), name = side("letterBlack", 17, 20, 2.75, 3.3);
      expect(max(letters, 0) - min(letters, 0)).toBeGreaterThan(1.5);
      expect(max(swoosh, 1) - min(swoosh, 1)).toBeGreaterThan(0.7);
      expect(max(name, 0) - min(name, 0)).toBeGreaterThan(2);
      expect(side("blue", 16.7, 17.4, 2.75, 3.3).length).toBeGreaterThan(0);
      // the white field covers the band behind the last window
      const white = car.points("white").filter((p) => p[2] * s > 1 && p[0] > 23.7 && p[1] > 1.85 && p[1] < 2.75);
      expect(max(white, 0) - min(white, 0)).toBeGreaterThan(3);
    }
  });

  it("have a different layout at each end of the train", () => {
    // the leading car's door stands 11.85 m behind its tip, the rear car's 14.19 m: the panes in the band tell
    const two = unit({ unit: "train", cars: "2" }), L = max(two.points("white"), 0);
    const has = (d: number): boolean => cut(two.of("glass"), d) !== null;
    expect([12.4, 13.4, 14.7].map(has)).toEqual([true, false, true]);
    expect([12.4, 13.4, 14.75, 15.7, 17].map((d) => has(L - d))).toEqual([false, false, true, false, true]);
  });

  it("have no faces lying on each other", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const u of sets) expect(findCoplanarOverlaps(designGlb(ID, u)), JSON.stringify(u)).toEqual([]);
  });
});

describe("the CRH380D's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCrh380dLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
