// What makes the CSD 456.0 "Krasin" recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd456Spec, CSD456_NUMBER } from "../generator/csd456";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd456, csd456Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

type Range = [number, number];
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 456.0", () => {
  const glb = toGlb("proc-vehicle-csd-456-0", csd456());
  const tris = readTriangles(glb);
  const H = 14.905 / 2;
  /** Triangles of a material wholly inside a box of source metres: x behind the front buffers, y, z. */
  const on = (mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
    tris.filter((t) => t.material === mat && t.p.every((q) => H - q[0] >= x[0] && H - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
  const box = (t: typeof tris) => { const { min, max } = triBounds(t); return { x0: H - max[0], x1: H - min[0], y0: min[1], y1: max[1], z0: min[2], z1: max[2] }; };

  it("shows a big dished door with its hinge on the engine's left, a small star over it and the plate below the wheel", () => {
    const door = box(on("door", [1.0, 1.4], [2.2, 4.2]));
    expect(door.z1 - door.z0).toBeCloseTo(1.7, 1);
    expect(door.x0).toBeLessThan(1.1);
    expect(on("strap", [1.1, 1.4], [2.7, 3.7], [-1, -0.88]).length).toBeGreaterThan(5);
    expect(on("strap", [1.1, 1.28], [2.75, 3.65], [0.88, 1])).toEqual([]);
    const star = box(on("star", [0.9, 1.1], [3.8, 4.2]));
    expect(star.z1 - star.z0).toBeCloseTo(0.25, 1);
    const plate = box(on("plate", [1.0, 1.2], [2.4, 2.8]));
    expect(plate.z1 - plate.z0).toBeCloseTo(0.55, 1);
    // no white strap or ring on the door
    expect(on("white", [0.9, 1.4], [2.7, 4.2])).toEqual([]);
  });

  it("sweeps a closed apron from the smokebox down to the beam, between two bent white rails", () => {
    const at = (y0: number, y1: number) => box(on("grey", [0.62, 1.95], [y0, y1], [-0.73, 0.73])).x0;
    expect(at(2.0, 2.5)).toBeGreaterThan(1.8);
    expect(at(1.24, 1.65)).toBeCloseTo(0.66, 1);
    for (const s of [-1, 1]) {
      const rail = box(on("white", [0.6, 2.3], [1.2, 2.6], side(s, [0.8, 1.2])));
      expect(rail.y1).toBeCloseTo(2.48, 1);
      expect(rail.y0).toBeCloseTo(1.235, 1);
      expect(on("lampHead", [0.5, 0.75], [1.35, 1.7], side(s, [0.75, 1.1])).length).toBeGreaterThan(4);
    }
  });

  it("waists the cylinder casing over the chest", () => {
    const pts = tris.filter((t) => t.material === "paint").flatMap((t) => t.p).filter((q) => H - q[0] > 2.3 && H - q[0] < 3.29 && q[1] < 2.04);
    const reach = (lo: number, hi: number) => Math.max(...pts.filter((q) => q[1] > lo && q[1] < hi).map((q) => Math.abs(q[2])));
    expect(reach(0.8, 1.3)).toBeCloseTo(1.52, 1);
    expect(reach(1.75, 2.04)).toBeCloseTo(1.24, 1);
  });

  it("covers sand boxes and dome with one long casing", () => {
    const dome = box(on("lagging", [3.8, 6.8], [4.19, 4.6]));
    expect(dome.x0).toBeCloseTo(4.05, 1);
    expect(dome.x1).toBeCloseTo(6.42, 1);
    expect(dome.y1).toBeCloseTo(4.55, 1);
    expect(box(on("smokebox", [1.9, 2.8], [4.2, 4.7])).y1).toBeCloseTo(4.63, 1);
  });

  it("starts the left tank behind the compressor", () => {
    const start = (s: number) => box(on("paint", [3.29, 10.2], [1.4, 2.68], side(s, [0.7, 1.48]))).x0;
    expect(start(1)).toBeCloseTo(3.3, 1);
    expect(start(-1)).toBeCloseTo(4.85, 1);
    expect(on("smokebox", [3.6, 4.1], [1.7, 2.8], [-1.45, -0.95]).length).toBeGreaterThan(30);
  });

  it("overhangs the bunker over its rear wall and narrows it above", () => {
    const wall = box(on("paint", [12.1, 14.8], [1.4, 2.45]));
    expect(wall.x1).toBeCloseTo(14.36, 1);
    expect(box(on("paint", [12.6, 14.8], [2.49, 3.01])).x1).toBeCloseTo(14.65, 1);
    const top = box(on("plank", [12.6, 14.8], [3.9, 4.35]));
    expect(top.z1).toBeCloseTo(0.98, 1);
    expect(top.y1).toBeCloseTo(4.3, 1);
    expect(on("plate", [14.6, 14.75], [3.4, 3.8]).length).toBeGreaterThan(0);
    for (const s of [-1, 1]) expect(on("plateText", [10.4, 11.3], [2.1, 2.4], side(s, [1.4, 1.54])).length).toBeGreaterThan(20);
    expect(CSD456_NUMBER).toBe("456.025");
  });

  it("stands on the published wheelbase, 1'D2'", () => {
    const { wheels } = csd456Spec().gear;
    expect(wheels.map((w) => w.x)).toEqual([1.575, 4.325, 6.045, 7.765, 9.485, 11.135, 13.135]);
    expect(wheels.map((w) => w.d)).toEqual([1, 1.625, 1.625, 1.625, 1.625, 1, 1]);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    expect(tris.length).toBeLessThanOrEqual(16000);
    const b = box(tris);
    expect(b.x1 - b.x0).toBeCloseTo(14.905, 2);
    expect(b.z1 - b.z0).toBeLessThanOrEqual(3.1);
    expect(b.y1).toBeLessThanOrEqual(4.7);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const lod = readTriangles(toGlb("lod", csd456Lod()));
    expect(lod.length).toBeGreaterThanOrEqual(50);
    expect(lod.length).toBeLessThanOrEqual(100);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${dir}`).toEqual([]);
  });
});
