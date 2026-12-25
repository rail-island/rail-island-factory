// What makes the CRH380B itself (docs/models/china-units-2.md, "The CRH380B's body"; generator/cnCrh380b.ts,
// cnCrh380bCar.ts): the CRH3C's nose with a plain panel beside each lens, the longer lounge window closing in a
// smooth arc to a low point by the chevron, deep skirts with bogie openings and the lip under the round hatch,
// the CRH mark and the name on the sides. The first drawing had a stepped window, bare wheels and a bare side.

import { describe, expect, it } from "vitest";
import { crCrh380bLod } from "../generator/cnUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh380b";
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

describe("the CRH380B's face", () => {
  it("closes the lounge window in one smooth arc to a low point by the chevron", () => {
    const field = car.of("darkField", "cabGlass");
    const at = [2.15, 2.4, 2.8, 3.2, 3.6, 4.0, 4.5, 5, 5.6, 6.3, 7.2].map((d) => { const c = cut(field, d); expect(c, `${d} m back`).not.toBeNull(); return [d, ...c!] as const; });
    for (let i = 1; i < at.length; i++) expect(at[i]![2]).toBeGreaterThan(at[i - 1]![2]);
    for (let i = 2; i < at.length; i++) {
      const slope = (k: number): number => (at[k]![2] - at[k - 1]![2]) / (at[k]![0] - at[k - 1]![0]);
      expect(slope(i), `${at[i]![0]} m back`).toBeLessThan(slope(i - 1) + 0.03);
    }
    expect(at[0]![2] - at[0]![1], "a point at the front").toBeLessThan(0.35);
    // it runs on over the join to 8.95 m, past the CRH3C's, with a last pane there
    expect(cut(field, 8.6)).not.toBeNull();
    expect(cut(car.of("glass"), 8.4)).not.toBeNull();
    expect(cut(field, 9.1)).toBeNull();
    // and without a white gap where the body begins
    for (let d = 7.7; d < 8.1; d += 0.01) expect(cut(field, d), `${d.toFixed(2)} m back`).not.toBeNull();
  });

  it("holds the lamps under one leaning lens beside a plain panel", () => {
    const lens = car.points("lens", "lampHead", "lampRed").filter((p) => p[2] > 0 && p[1] < 1.85);
    expect(car.points("louvreDark").filter((p) => p[0] < 1.2 && p[1] > 1.3)).toEqual([]);
    const high = lens.filter((p) => p[1] > max(lens, 1) - 0.05), low = lens.filter((p) => p[1] < min(lens, 1) + 0.05);
    expect(max(high, 2)).toBeGreaterThan(max(low, 2) + 0.08);
    expect(min(car.points("lampHead").filter((p) => p[1] < 1.85), 1)).toBeGreaterThan(min(car.points("lampRed"), 1) + 0.08);
  });

  it("splits the round hatch on the centre line down to a lip under the nose", () => {
    const split = car.points("hatchSeam").filter((p) => Math.abs(p[2]) < 0.006 && p[0] < 0.5);
    expect(max(split, 1)).toBeGreaterThan(1.25);
    expect(min(split, 1)).toBeLessThan(0.6);
    const lip = car.points("white").filter((p) => p[0] < 1 && p[1] < 0.45);
    expect(lip.length).toBeGreaterThan(0);
    expect(min(lip, 1)).toBeLessThan(0.32);
  });
});

describe("the CRH380B's cars", () => {
  it("wear deep skirts, open round the bogies", () => {
    const skirt = car.of("white");
    for (const d of [8.6, 11, 14, 17, 24.6]) expect(cut(skirt, d)![0], `${d} m back`).toBeLessThan(0.45);
    for (const d of [4.8, 21, 22]) expect(cut(skirt, d)![0], `${d} m back`).toBeGreaterThan(0.6);
  });

  it("carry the mark, the name and the emblem on both sides of the end car", () => {
    for (const s of [1, -1]) {
      const side = (mat: string, d0: number, d1: number, y0: number, y1: number): P[] => car.points(mat).filter((p) => p[2] * s > 1 && p[0] > d0 && p[0] < d1 && p[1] > y0 && p[1] < y1);
      const letters = side("letterBlack", 22.7, 24.8, 2, 2.8), swoosh = side("blue", 21.5, 22.9, 1.9, 2.9), name = side("letterBlack", 13.8, 16.6, 2.9, 3.5);
      expect(max(letters, 0) - min(letters, 0)).toBeGreaterThan(1.5);
      expect(max(swoosh, 1) - min(swoosh, 1)).toBeGreaterThan(0.75);
      expect(max(name, 0) - min(name, 0)).toBeGreaterThan(2);
      expect(side("blue", 13.3, 14, 2.9, 3.5).length).toBeGreaterThan(0);
    }
  });

  it("put a window beside the joint ahead of the second car's door", () => {
    const { of } = unit({ unit: "middleCar" });
    const field = of("darkField", "display");
    expect(cut(field, 1.4)).not.toBeNull();
    expect(cut(field, 2.7)).toBeNull();
    expect(cut(field, 23.2)).toBeNull();
  });

  it("have no faces lying on each other", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const u of sets) expect(findCoplanarOverlaps(designGlb(ID, u)), JSON.stringify(u)).toEqual([]);
  });
});

describe("the CRH380B's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCrh380bLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
