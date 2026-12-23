// What makes the streamlined CSD 386.001 recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { casingNose, CSD386_NUMBER, csd386Spec, skirtNose } from "../generator/csd386";
import { CSD386_TENDER_NUMBER } from "../generator/csd386Tender";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd386, csd386Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-csd-386", csd386({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 386.001", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [15.22 / 2, 8.59 / 2];
  const on = (mat: string, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);
  const behind = (mat: string, x: Range, y: Range, z?: Range) => within(tender.tris, T, mat, x, y, z);

  it("has a round skirt under a leaning cone and dome", () => {
    // the tip furthest forward at buffer height, the cone set back and leaning
    expect(skirtNose(0, 1)[0]).toBeCloseTo(0.27, 1);
    expect(casingNose(0, 2.36)[0]).toBeCloseTo(0.6, 1);
    expect(casingNose(0, 3.53)[0]).toBeCloseTo(0.9, 1);
    expect(casingNose(0, 4.38)[0]).toBeCloseTo(1.8, 1);
    expect(skirtNose(90, 1.6)[2] - casingNose(90, 2.5)[2]).toBeGreaterThan(0.3);
  });

  it("runs five orange stripes a side together into an arrow on the nose, red between them", () => {
    for (const s of [-1, 1]) {
      for (const [y0, y1, x1] of [[3.27, 3.46, 11.78], [3.03, 3.09, 14.23], [2.77, 2.83, 14.23], [2.5, 2.565, 14.23], [2.19, 2.36, 14.23]] as const) {
        const { min, max } = triBounds(on("lining", [1.6, 15.3], [y0 - 0.005, y1 + 0.005], side(s, [0.9, 1.6])));
        expect(E - min[0], `${y0}`).toBeCloseTo(x1, 1);
        expect(max[1] - min[1], `${y0}`).toBeCloseTo(y1 - y0, 2);
      }
      // the red ends in steps, the upper field reaching furthest back
      const reds = ([[3.09, 3.27], [2.83, 3.03], [2.56, 2.77]] as Range[]).map(([a, b]) => E - triBounds(on("red", [1.8, 6], [a - 0.005, b + 0.005], side(s, [0.9, 1.3]))).min[0]);
      expect(reds[0]!).toBeGreaterThan(reds[1]! + 0.3);
      expect(reds[1]!).toBeGreaterThan(reds[2]! + 0.3);
    }
    const arrow = triBounds(on("lining", [0, 0.6], [0.5, 1.2]));
    expect(arrow.min[1]).toBeCloseTo(0.55, 1);
    expect(arrow.max[2]).toBeLessThan(0.3);
  });

  it("sinks the chimney between two plates, black inside", () => {
    for (const s of [-1, 1]) expect(size(on("black", [1.7, 4.75], [3.7, 4.67], side(s, [0.5, 0.97])))[0]).toBeGreaterThan(2.7);
    expect(triBounds(on("smokebox", [2.8, 3.6], [4.29, 4.7], [-0.4, 0.4])).max[1]).toBeLessThan(4.66);
  });

  it("shows one headlight and two glazed lamps in white rings", () => {
    expect(on("lampHead", [0.7, 1], [3.5, 3.8], [-0.2, 0.2]).length).toBeGreaterThan(8);
    for (const s of [-1, 1]) {
      expect(on("lampHead", [0.2, 0.9], [1.3, 1.7], side(s, [0.5, 1.1])).length).toBeGreaterThan(8);
      expect(size(on("white", [0.2, 1], [1.2, 1.8], side(s, [0.4, 1.2])))[1]).toBeCloseTo(0.44, 1);
    }
  });

  it("opens the skirt over the drivers, and only there", () => {
    const skin = (x: Range) => [-1, 1].map((s) => on("paint", x, [0.2, 2.2], side(s, [1.15, 1.6])).length);
    expect(skin([4.35, 10.9])).toEqual([0, 0]);
    for (const x of [[1.2, 3.99], [11.26, 14.24]] as Range[]) for (const n of skin(x)) expect(n).toBeGreaterThan(4);
  });

  it("carries the compressor's lid and the reversing rod on its right only", () => {
    expect(on("steel", [7, 12], [2.5, 2.75], [1.2, 1.4]).length).toBeGreaterThan(4);
    expect(on("steel", [7, 12], [2.5, 2.75], [-1.4, -1.2]).length).toBe(0);
    expect(on("paint", [1.9, 2.9], [3, 3.5], [0.9, 1.4]).length).toBeGreaterThan(on("paint", [1.9, 2.9], [3, 3.5], [-1.4, -0.9]).length);
  });

  it("looks out of a big oval window in each slanting cab wall", () => {
    for (const s of [-1, 1]) {
      const w = size(on("glass", [11.7, 12.55], [3, 3.8], side(s, [1, 1.6])));
      expect(w[1]).toBeCloseTo(0.62, 1);
      expect(w[2]).toBeGreaterThan(0.25);
      expect(on("plateText", [13, 13.7], [2.2, 2.45], side(s, [1.5, 1.55])).length).toBeGreaterThan(20);
    }
    expect(CSD386_NUMBER).toBe("386.001");
    expect(CSD386_TENDER_NUMBER).toBe("923.003");
  });

  it("stands on the drawn wheelbase, 23.8 m over the buffers with its tender", () => {
    const wheels = (u: string) => csd386Spec(u).gear.wheels;
    expect(wheels("locomotive").map((w) => w.x)).toEqual([2.1, 4.6, 6.16, 8.14, 10.12, 13.37]);
    expect(wheels("locomotive").slice(2, 5).map((w) => w.d)).toEqual([1.85, 1.85, 1.85]);
    expect(wheels("tender").map((w) => w.x)).toEqual([0.6, 2.53, 4.76, 6.71]);
    expect(size(engine.tris)[0] + size(tender.tris)[0]).toBeCloseTo(23.81, 1);
  });

  it("steps the tender's covers down to a drawn-in rear behind the same skirt", () => {
    const top = (x: Range) => triBounds(behind("paint", x, [3.4, 4.6]).filter((t) => size([t])[0] > 0.15)).max[1];
    const tops = [top([-0.01, 0.53]), top([0.51, 2.75]), top([2.73, 4.98]), top([4.96, 7.4]), top([7.38, 8.11])];
    for (let i = 1; i < tops.length; i++) expect(tops[i]!).toBeLessThan(tops[i - 1]!);
    for (const s of [-1, 1]) {
      expect(size(behind("lining", [-0.01, 8.11], [2.18, 2.37], side(s, [1.1, 1.6])))[0]).toBeCloseTo(8.08, 1);
      for (const x of [0.6, 2.53, 4.76, 6.71]) expect(behind("inside", [x - 0.3, x + 0.3], [0.25, 0.86], side(s, [1.2, 1.6])).length).toBeGreaterThan(3);
    }
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 15.22], ["tender", tender, 8.59]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", csd386Lod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
