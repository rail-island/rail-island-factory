// What makes the CSD 556.0 "Stokr" recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd556Spec, CSD556_NUMBER } from "../generator/csd556";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd556, csd556Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-csd-556-0", csd556({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 556.0", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [14.665 / 2, 9.009 / 2];
  const on = (mat: string, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);
  const behind = (mat: string, x: Range, y: Range, z?: Range) => within(tender.tris, T, mat, x, y, z);

  it("hangs its long deflectors high and ahead of the smokebox", () => {
    const ring = E - triBounds(on("smokebox", [1.3, 4.5], [2, 4.3])).max[0];
    for (const s of [-1, 1]) {
      const { min, max } = triBounds(on("paint", [0.5, 3.1], [2.5, 3.9], side(s, [1.2, 1.55])));
      expect(E - max[0]).toBeCloseTo(0.61, 1);
      expect(E - min[0]).toBeCloseTo(3.05, 1);
      expect(min[1]).toBeCloseTo(2.6, 1);
      expect(max[1]).toBeCloseTo(3.84, 1);
      expect(ring - (E - max[0])).toBeGreaterThan(0.7);
      expect(size(on("lining", [0.6, 3.1], [2.5, 3.9], side(s, [1.2, 1.55])))[0]).toBeGreaterThan(2);
    }
  });

  it("wears a long low chimney, twice as long as wide", () => {
    const stack = size(engine.tris.filter((t) => t.p.every((q) => E - q[0] > 1.9 && E - q[0] < 3.2 && q[1] > 4.2)));
    expect(stack[0]).toBeGreaterThan(0.95);
    expect(stack[0]).toBeLessThan(1.2);
    expect(stack[2]).toBeLessThan(0.7);
    expect(triBounds(engine.tris).max[1]).toBeLessThan(4.55);
  });

  it("wears the red star over the number plate on its door", () => {
    const star = triBounds([...on("star", [1, 1.6], [2.7, 3.5]), ...on("starDark", [1, 1.6], [2.7, 3.5])]);
    const plate = triBounds(on("plate", [1, 1.7], [2.3, 2.8]));
    expect((star.max[1] + star.min[1]) / 2).toBeCloseTo(3.09, 1);
    expect((plate.max[1] + plate.min[1]) / 2).toBeCloseTo(2.57, 1);
    expect(plate.max[1]).toBeLessThan(star.min[1]);
    expect(CSD556_NUMBER).toBe("556.0506");
  });

  it("shows two banded drums behind white-legged hoops and three lamps", () => {
    const top = size(on("lampHead", [0.8, 1.6], [3.4, 4]));
    for (const s of [-1, 1]) {
      expect(on("gilt", [0.9, 1.6], [1.3, 2.2], side(s, [0.5, 1.2])).length).toBeGreaterThan(5);
      expect(on("white", [0.6, 1.1], [1.2, 2], side(s, [0.4, 1.3])).length).toBeGreaterThan(4);
      const low = on("lampHead", [0.5, 1], [1.2, 1.8], side(s, [0.5, 1.1]));
      expect(low.length).toBeGreaterThan(4);
      expect(top[2]).toBeGreaterThan(1.3 * size(low)[2]);
    }
    expect(size(on("beam", [0.5, 0.9], [0.8, 1.3]))[2]).toBeGreaterThan(2);
  });

  it("carries the white-edged board to the cab and plates on both cab sides", () => {
    for (const s of [-1, 1]) {
      expect(size(on("white", [1.8, 12], [2.1, 2.4], side(s, [1.4, 1.6])))[0]).toBeGreaterThan(9.5);
      expect(on("plateText", [12.3, 13.2], [2, 2.3], side(s, [1.4, 1.55])).length).toBeGreaterThan(20);
      expect(on("lining", [2.9, 3.95], [0.4, 1.7], side(s, [1.2, 1.55])).length).toBeGreaterThan(10);
    }
  });

  it("stands on five coupled axles 1.65 m apart, the tender on 2 + 3", () => {
    const wheels = (u: string) => csd556Spec(u).gear.wheels;
    expect(wheels("locomotive").map((w) => w.x)).toEqual([2.3, 4.9, 6.55, 8.2, 9.85, 11.5]);
    expect(wheels("locomotive").map((w) => w.d)).toEqual([0.9, 1.4, 1.4, 1.4, 1.4, 1.4]);
    expect(wheels("tender").map((w) => w.x)).toEqual([0.759, 2.559, 4.139, 5.559, 6.979]);
  });

  it("slopes the tender's coal body to a plated rear with a ladder and two lamps", () => {
    expect(behind("plateText", [6.3, 7.5], [3.8, 4.3], [-0.5, 0.4]).length).toBeGreaterThan(20);
    for (const s of [-1, 1]) expect(behind("lampHead", [8, 8.7], [1.2, 1.7], side(s, [0.6, 1.1])).length).toBeGreaterThan(4);
    expect(size(behind("beam", [8.1, 8.6], [0.7, 1.3]))[2]).toBeGreaterThan(2);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 14.665], ["tender", tender, 9.009]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 1);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", csd556Lod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
