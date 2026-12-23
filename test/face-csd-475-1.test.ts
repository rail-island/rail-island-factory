// What makes the CSD 475.1 "Slechticna" recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd475Spec, CSD475_NUMBER } from "../generator/csd475";
import { CSD475_TENDER_NUMBER } from "../generator/csd475Tender";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd475, csd475Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-csd-475-1", csd475({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 475.1", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [15.72 / 2, 9.08 / 2];
  const on = (mat: string, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);
  const behind = (mat: string, x: Range, y: Range, z?: Range) => within(tender.tris, T, mat, x, y, z);

  it("folds its deflectors in over the boiler, from a toe on the platform", () => {
    for (const s of [-1, 1]) {
      const plate = on("paint", [1.45, 5.45], [1.2, 4.36], side(s, [0.85, 1.485])).filter((t) => t.p.every((q) => Math.abs(q[2]) > 1.4 || q[1] > 3.4));
      const { min, max } = triBounds(plate);
      expect(E - max[0]).toBeCloseTo(1.5, 1);
      expect(E - min[0]).toBeCloseTo(5.43, 1);
      expect(min[1]).toBeCloseTo(1.22, 1);
      expect(max[1]).toBeCloseTo(4.34, 1);
      const reach = (lo: number, hi: number) => plate.flatMap((t) => t.p).filter((q) => q[1] > lo && q[1] < hi).map((q) => Math.abs(q[2]));
      // upright below the fold, leaning in above it
      expect(Math.min(...reach(1.2, 3.4))).toBeGreaterThan(1.45);
      expect(Math.max(...reach(4.3, 4.4))).toBeLessThan(0.95);
      expect(on("plateFrame", [2.8, 3.3], [3, 3.5], side(s, [1.45, 1.52])).length).toBeGreaterThan(20);
      expect(size(on("lining", [1.5, 5.45], [1.3, 4.2], side(s, [1, 1.5])))[0]).toBeGreaterThan(3.4);
    }
  });

  it("wears a broad red star in a white ring over the number plate", () => {
    const door = size(on("door", [1.8, 2.15], [2.2, 4.2]));
    expect(door[2]).toBeGreaterThan(1.7);
    const star = triBounds([...on("star", [1.7, 2], [2.7, 3.9]), ...on("starDark", [1.7, 2], [2.7, 3.9])]);
    const plate = triBounds(on("plate", [1.7, 2.1], [2.5, 2.8]));
    expect(star.max[2] - star.min[2]).toBeCloseTo(1.05, 1);
    expect(plate.max[2] - plate.min[2]).toBeCloseTo(0.51, 1);
    expect(plate.max[1]).toBeLessThan(star.min[1]);
    // two white hinge straps on the engine's left, the long bent rail round the right
    for (const y of [2.8, 3.59]) expect(size(on("white", [1.8, 2.1], [y - 0.05, y + 0.05], [-0.9, -0.42]))[2]).toBeCloseTo(0.44, 1);
    expect(size(on("white", [1.8, 2.1], [2.3, 4], [0.45, 0.9]))[1]).toBeGreaterThan(1);
  });

  it("shows three headlights, white hoop rails and the box with the depot's badge on one side", () => {
    expect(size(on("lampHead", [1.5, 1.6], [3.8, 4.3]))[2]).toBeGreaterThan(0.25);
    for (const s of [-1, 1]) {
      expect(on("lampHead", [0.6, 0.7], [1.3, 1.7], side(s, [0.6, 0.95])).length).toBeGreaterThan(4);
      expect(size(on("white", [0.6, 0.8], [0.9, 2.1], side(s, [0.9, 1.2])))[1]).toBeGreaterThan(0.95);
    }
    expect(on("crest", [1.6, 1.7], [1.7, 2.1], [-1.1, -0.5]).length).toBeGreaterThan(0);
    expect(on("crest", [1.6, 1.7], [1.7, 2.1], [0.5, 1.1]).length).toBe(0);
  });

  it("carries the white-edged board from the deflectors to the cab over red wheels", () => {
    for (const s of [-1, 1]) {
      expect(size(on("white", [2.5, 13.3], [2.55, 2.7], side(s, [1.4, 1.5])))[0]).toBeCloseTo(10.7, 1);
      expect(on("plate", [2.8, 3.3], [1.1, 1.35], side(s, [1.45, 1.52])).length).toBeGreaterThan(0);
      expect(on("plateText", [13.8, 14.4], [2.27, 2.47], side(s, [1.45, 1.52])).length).toBeGreaterThan(20);
    }
    expect(CSD475_NUMBER).toBe("475.179");
    expect(CSD475_TENDER_NUMBER).toBe("932.394");
  });

  it("stands on the photographed wheelbase, a 2'D1' engine and a tender on two bogies", () => {
    const wheels = (u: string) => csd475Spec(u).gear.wheels;
    expect(wheels("locomotive").map((w) => w.x)).toEqual([1.87, 4.07, 5.72, 7.62, 9.52, 11.42, 14.17]);
    expect(wheels("locomotive").map((w) => w.d)).toEqual([0.88, 0.88, 1.75, 1.75, 1.75, 1.75, 1.15]);
    expect(wheels("tender").map((w) => w.x)).toEqual([0.57, 2.42, 4.91, 6.76]);
    // the published 20,610 mm over all axles and 24,800 mm over the buffers
    expect(15.72 + 6.76 - 1.87).toBeCloseTo(20.61, 2);
    expect(15.72 + 9.08).toBeCloseTo(24.8, 2);
  });

  it("closes the tender's coal body with a bulkhead between two hollow-curved sheets", () => {
    const crown = (x: Range) => triBounds(behind("paint", x, [2.75, 4.3])).max[1];
    expect(crown([0, 5.1])).toBeCloseTo(4.17, 1);
    expect(crown([6, 7.95])).toBeLessThan(3.1);
    expect(behind("plateText", [4.95, 5.05], [3.7, 4]).length).toBeGreaterThan(20);
    expect(behind("coalLump", [0.8, 5], [4, 4.7]).length).toBeGreaterThan(100);
    // three lamps, two of them on the beam, the red rails and the maker's plates
    expect(behind("lampHead", [7.4, 7.6], [2.7, 3.2]).length).toBeGreaterThan(4);
    for (const s of [-1, 1]) {
      expect(behind("lampHead", [8.5, 8.7], [1.3, 1.7], side(s, [0.6, 1.1])).length).toBeGreaterThan(4);
      expect(size(behind("lining", [8.12, 8.3], [1.1, 2.3], side(s, [1.09, 1.17])))[1]).toBeGreaterThan(0.95);
      expect(behind("brass", [8.1, 8.2], [2.2, 2.5], side(s, [0.8, 1.3])).length).toBeGreaterThan(0);
    }
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 15.72], ["tender", tender, 9.08]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", csd475Lod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
