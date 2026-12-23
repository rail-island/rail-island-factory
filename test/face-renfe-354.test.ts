// What makes the Renfe 354 recognisable (docs/models/spain-trains.md): regression checks of the face in planes with its
// stepped bumper, the large panes that all but touch round it, the spine with the headlight, the wheels before the aprons,
// and the lettering.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { renfe354, renfe354Lod } from "../generator/es354";
import { HW, NOSE } from "../generator/es354Body";
import { HALF, HALF_BASE, PIVOT } from "../generator/es354Gear";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const model = renfe354();
const glb = toGlb("proc-vehicle-renfe-354", model);
const tris = readTriangles(glb);
type V = readonly number[];
/** The triangles of a material every corner of which passes. */
const of = (mats: readonly string[], keep: (p: V) => boolean) => tris.filter((t) => mats.includes(t.material!) && t.p.every(keep));

describe("the Renfe 354", () => {
  it("has a face in planes: the middle flat, the outer panes swept back, the corners far behind", () => {
    for (const e of [1, -1]) {
      const reach = (z0: number, z1: number) => Math.max(...of(["blue", "cream"], (p) => e * p[0]! > 6).flatMap((t) => t.p).filter((p) => p[1] > 1.74 && p[1] < 2.71 && Math.abs(p[2]) >= z0 && Math.abs(p[2]) <= z1).map((p) => e * p[0]));
      expect(reach(0, 0.35)).toBeCloseTo(NOSE, 1);
      expect(NOSE - reach(1.12, 1.2)).toBeGreaterThan(0.2);
      expect(NOSE - reach(HW - 0.02, HW + 0.02)).toBeGreaterThan(0.9);
    }
  });

  it("looks out of five large panes that all but touch round the curve", () => {
    for (const e of [1, -1]) {
      const pts = of(["glass"], (p) => e * p[0]! > 8.25).flatMap((t) => t.p);
      expect(Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]))).toBeGreaterThan(0.48);
      // walked round the face there is no gap in the glass wider than a pillar: angles seen from a point inside the cab
      const seen = new Set<number>();
      for (const t of of(["glass"], (p) => e * p[0]! > 8.25)) {
        const a = t.p.map((p) => (Math.atan2(p[2], e * p[0] - 7.9) * 180) / Math.PI);
        for (let d = Math.ceil(Math.min(...a)); d <= Math.max(...a); d++) seen.add(d);
      }
      let gap = 0, run = 0;
      for (let d = -65; d <= 65; d++) { run = seen.has(d) ? 0 : run + 1; gap = Math.max(gap, run); }
      expect(seen.size).toBeGreaterThan(100);
      expect(gap).toBeLessThanOrEqual(9);
    }
  });

  it("steps the cream bumper out at the buffers and gives them large oblong plates", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const plate = triBounds(of(["plateBlue"], (p) => e * p[0]! > 9.8 && s * p[2]! > 0));
      expect(plate.max[2] - plate.min[2]).toBeGreaterThan(0.75);
      expect(plate.max[1] - plate.min[1]).toBeGreaterThan(0.4);
      expect(Math.max(Math.abs(plate.max[0]), Math.abs(plate.min[0]))).toBeCloseTo(HALF, 2);
      const box = triBounds(of(["cream"], (p) => p[1]! < 1.25 && e * p[0]! > 8.7 && s * p[2]! > 0.6));
      expect(Math.max(e * box.max[0], e * box.min[0])).toBeGreaterThan(NOSE + 0.04);
    }
  });

  it("carries one low spine from cab to cab, the twin headlight on its upright end, no hump", () => {
    const spine = triBounds(of(["blueRoof"], (p) => p[1]! > 2.89 && p[1]! < 3.401));
    expect(spine.max[1]).toBeCloseTo(3.4, 2);
    expect(spine.max[0]).toBeGreaterThan(9.1);
    expect(spine.min[0]).toBeLessThan(-9.1);
    for (const e of [1, -1]) {
      const lamps = triBounds(of(["lampHead"], (p) => p[1]! > 3 && e * p[0]! > 9.3));
      expect(lamps.max[2] - lamps.min[2]).toBeGreaterThan(0.3);
      expect(lamps.max[1]).toBeLessThan(3.4);
    }
    // nothing in the first five metres behind the face stands taller than the spine and its small fittings
    expect(Math.max(...tris.flatMap((t) => t.p).filter((p) => Math.abs(p[0]) > 4.4).map((p) => p[1]))).toBeLessThan(3.55);
  });

  it("leaves the wheels bare but for the raked rear edge of the aprons", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const apron = of(["blue"], (p) => p[1]! < 0.98 && e * p[0]! > 7 && s * p[2]! > 1.2).flatMap((t) => t.p);
      const back = (y0: number, y1: number) => Math.min(...apron.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => e * p[0]));
      expect(back(0.44, 0.48) - back(0.9, 0.98)).toBeGreaterThan(0.25);
      // nothing blue beside the inner wheel
      const x = PIVOT - HALF_BASE;
      expect(of(["blue"], (p) => p[1]! < 0.9 && Math.abs(e * p[0]! - x) < 0.24)).toEqual([]);
    }
  });

  it("writes Talgo and the yellow panel by each cab, Krauss-Maffei on a broad cream foot, the name on each face", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const talgo = triBounds(of(["white"], (p) => s * p[2]! > HW - 0.03 && e * p[0]! > 5 && e * p[0]! < 7 && p[1]! > 1.4));
      expect(talgo.max[1] - talgo.min[1]).toBeGreaterThan(0.3);
      const maker = triBounds(of(["ink"], (p) => s * p[2]! > HW - 0.03 && e * p[0]! > 6 && e * p[0]! < 7.45 && p[1]! > 1 && p[1]! < 1.25));
      expect(maker.max[0] - maker.min[0]).toBeGreaterThan(0.95);
      const data = triBounds(of(["yellow"], (p) => p[1]! > 1.4 && p[1]! < 1.75 && e * p[0]! > 8.1 && s * p[2]! > 1.1));
      expect(data.max[0] - data.min[0]).toBeGreaterThan(0.65);
    }
    for (const e of [1, -1]) {
      const name = triBounds(of(["white"], (p) => e * p[0]! > 9.3 && p[1]! > 1.4 && p[1]! < 1.7));
      expect(name.max[2] - name.min[2]).toBeGreaterThan(1.1);
    }
  });

  it("keeps its budgets, its gauge and no overlapping faces", () => {
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
    expect(renfe354Lod().triangleCount()).toBeLessThanOrEqual(100);
    const b = triBounds(tris);
    expect(b.max[0] - b.min[0]).toBeCloseTo(19.92, 2);
    expect(b.max[2] - b.min[2]).toBeLessThanOrEqual(3.1);
expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});
