// What makes the CSD 498.1 "Albatros" recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd498Spec, CSD498_NUMBER } from "../generator/csd498";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd498, csd498Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-csd-498-1", csd498({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 498.1", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [16.56 / 2, 9.009 / 2];
  const on = (mat: string, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);
  const behind = (mat: string, x: Range, y: Range, z?: Range) => within(tender.tris, T, mat, x, y, z);

  it("hangs its curled deflectors high beside the smokebox", () => {
    const smokebox = triBounds(on("smokebox", [2, 4.5], [2.2, 4.3]));
    for (const s of [-1, 1]) {
      const plate = on("paint", [1.2, 3.75], [2.84, 4.12], side(s, [0.9, 1.55]));
      const { min, max } = triBounds(plate);
      expect(E - max[0]).toBeCloseTo(1.25, 1);
      expect(E - min[0]).toBeCloseTo(3.73, 1);
      expect(min[1]).toBeCloseTo(2.86, 1);
      expect(max[1]).toBeCloseTo(4.1, 1);
      const reach = (lo: number, hi: number) => plate.flatMap((t) => t.p).filter((q) => q[1] > lo && q[1] < hi).map((q) => Math.abs(q[2]));
      expect(Math.max(...reach(3.2, 3.5))).toBeCloseTo(1.49, 1);
      expect(Math.max(...reach(4.08, 4.12))).toBeLessThan(1.05);
      expect(Math.min(...reach(2.9, 3.5)) - smokebox.max[2]).toBeGreaterThan(0.3);
      // nothing carries them from below, the roundel and the red line lie on them
      expect(on("plateFrame", [2.1, 2.6], [2.9, 3.4], side(s, [1.45, 1.55])).length).toBeGreaterThan(20);
      expect(size(on("lining", [1.2, 3.75], [2.86, 4.12], side(s, [0.95, 1.55])))[0]).toBeGreaterThan(2.2);
    }
  });

  it("wears the red star over the number plate on a domed door", () => {
    const door = triBounds(on("door", [1.7, 2.1], [2.3, 4.2]));
    expect(door.max[2] - door.min[2]).toBeGreaterThan(1.55);
    expect(door.max[0] - door.min[0]).toBeGreaterThan(0.12);
    const star = triBounds([...on("star", [1.6, 2], [2.9, 3.7]), ...on("starDark", [1.6, 2], [2.9, 3.7])]);
    const plate = triBounds(on("plate", [1.6, 2.1], [2.5, 3]));
    expect(star.max[2] - star.min[2]).toBeCloseTo(0.45, 1);
    expect(plate.max[2] - plate.min[2]).toBeCloseTo(0.56, 1);
    expect(plate.max[1]).toBeLessThan(star.min[1]);
    // the white hinge strap is on the engine's left only, on the right a slim rail
    expect(size(on("white", [1.6, 2.1], [2.8, 3.7], [-1, -0.4]))[2]).toBeGreaterThan(0.3);
    expect(size(on("white", [1.6, 2.1], [2.8, 3.8], [0.4, 1]))[2]).toBeLessThan(0.06);
  });

  it("shows three headlights, the large one over the smokebox", () => {
    const top = size(on("lampHead", [1.4, 1.6], [3.8, 4.3]));
    for (const s of [-1, 1]) {
      const low = on("lampHead", [0.7, 1], [1.3, 1.7], side(s, [0.6, 0.95]));
      expect(low.length).toBeGreaterThan(4);
      expect(top[2]).toBeGreaterThan(1.5 * size(low)[2]);
      // a white hoop rail beside each
      expect(size(on("white", [0.7, 0.95], [0.9, 2], side(s, [0.9, 1.3])))[1]).toBeGreaterThan(0.85);
    }
  });

  it("carries the white-edged board to the cab and the lined casing over the cylinder", () => {
    for (const s of [-1, 1]) {
      const edge = triBounds(on("white", [2.3, 13.8], [2.5, 2.7], side(s, [1.4, 1.5])));
      expect(edge.max[0] - edge.min[0]).toBeGreaterThan(11.2);
      expect(on("lining", [2.6, 3.6], [0.6, 1.72], side(s, [1.2, 1.55])).length).toBeGreaterThan(20);
      expect(on("plate", [2.8, 3.4], [1, 1.3], side(s, [1.45, 1.55])).length).toBeGreaterThan(0);
      expect(on("plateText", [14.3, 15], [2, 2.4], side(s, [1.4, 1.52])).length).toBeGreaterThan(20);
    }
    expect(CSD498_NUMBER).toBe("498.106");
  });

  it("stands on the drawing's wheelbase, a 2'D1' engine and a tender on 2 + 3 axles", () => {
    const wheels = (u: string) => csd498Spec(u).gear.wheels;
    expect(wheels("locomotive").map((w) => w.x)).toEqual([1.8, 4.1, 5.66, 7.59, 9.52, 11.45, 14.35]);
    expect(wheels("locomotive").map((w) => w.d)).toEqual([0.88, 0.88, 1.83, 1.83, 1.83, 1.83, 1.15]);
    expect(wheels("tender").map((w) => w.x)).toEqual([0.759, 2.559, 4.139, 5.559, 6.979]);
  });

  it("slopes the tender's coal body to the rear between two lamps and a ladder", () => {
    const crown = (x: Range) => triBounds(behind("paint", x, [2.9, 4.3])).max[1];
    expect(crown([0, 6.4])).toBeCloseTo(4.2, 1);
    expect(crown([7, 8.1])).toBeLessThan(3.45);
    expect(behind("coalLump", [0, 6.2], [4, 4.7]).length).toBeGreaterThan(100);
    for (const s of [-1, 1]) expect(behind("lampHead", [8.2, 8.5], [1.3, 1.7], side(s, [0.6, 1.1])).length).toBeGreaterThan(4);
    expect(size(behind("beam", [8.1, 8.4], [0.8, 1.3]))[2]).toBeGreaterThan(2.1);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 16.56], ["tender", tender, 9.009]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", csd498Lod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
