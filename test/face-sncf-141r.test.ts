// What makes the SNCF 141 R 1199 recognisable (docs/models/france-trains.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { sncf141rSpec } from "../generator/fr141r";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { sncf141r, sncf141rLod } from "../generator/worldSteamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-sncf-141r", sncf141r({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the SNCF 141 R", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [14.64 / 2, 9.49 / 2];
  const on = (mat: string, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);

  it("stands its short deflectors clear of the smokebox, folds them in over it and opens them below", () => {
    const smokebox = triBounds(on("smokebox", [2, 4.6], [2.2, 3.6]));
    for (const s of [-1, 1]) {
      const plate = on("paint", [1.3, 4.6], [1.2, 4.2], side(s, [0.9, 1.5]));
      const pts = plate.flatMap((t) => t.p).filter((q) => E - q[0] < 4.45 || q[1] > 3.4);
      const reach = (lo: number, hi: number) => pts.filter((q) => q[1] > lo && q[1] < hi).map((q) => Math.abs(q[2]));
      expect(Math.min(...pts.map((q) => E - q[0]))).toBeCloseTo(1.35, 1);
      expect(Math.max(...pts.map((q) => E - q[0]))).toBeLessThan(4.55);
      // daylight beside the drum; the top edge in over the smokebox
      expect(Math.max(...reach(3.2, 3.4)) - smokebox.max[2]).toBeGreaterThan(0.45);
      expect(Math.max(...reach(4.05, 4.2))).toBeLessThan(1.1);
      // the ladder's treads inside, one over another between deck and platform
      const treads = new Set(on("tread", [1.3, 2.7], [1.4, 2.4], side(s, [0.9, 1.45])).map((t) => Math.max(...t.p.map((q) => q[1])).toFixed(1)));
      expect(treads.size).toBeGreaterThanOrEqual(3);
    }
  });

  it("closes the smokebox with a domed door in a bolted ring, the roundel at its centre", () => {
    const door = triBounds(on("door", [1.6, 2.1], [2, 3.9]));
    expect(door.max[2] - door.min[2]).toBeGreaterThan(1.5);
    expect(door.max[0] - door.min[0]).toBeGreaterThan(0.18);
    const ring = triBounds(on("ring", [1.9, 2.2], [1.9, 3.95]));
    expect(ring.max[2] - ring.min[2]).toBeCloseTo(1.96, 1);
    // three triangles a bolt round the ring
    const bolts = on("bolt", [2.0, 2.06], [1.9, 3.95]).filter((t) => { const r = Math.hypot(t.p[0][1] - 2.93, t.p[0][2]); return r > 0.85 && r < 0.98; });
    expect(bolts.length).toBeGreaterThanOrEqual(75);
    const disc = triBounds(on("plate", [1.6, 1.8], [2.6, 3.3]));
    expect((disc.max[1] + disc.min[1]) / 2).toBeCloseTo((door.max[1] + door.min[1]) / 2, 1);
  });

  it("carries bulging cylinder casings with two covers in front and cans on top", () => {
    for (const s of [-1, 1]) {
      const casing = triBounds(on("paint", [2.8, 3.95], [0.4, 1.9], side(s, [0.6, 1.6])));
      expect(casing.max[1] - casing.min[1]).toBeGreaterThan(1.3);
      expect(Math.max(...casing.max.slice(2).concat(casing.min.slice(2)).map(Math.abs))).toBeCloseTo(1.53, 2);
      expect(on("can", [2.8, 3.95], [1.8, 2.3], side(s, [1, 1.45])).length).toBeGreaterThan(40);
      expect(on("smokebox", [2.4, 2.85], [0.4, 1.9], side(s, [0.7, 1.55])).length).toBeGreaterThan(40);
    }
  });

  it("runs on pierced Boxpok drivers 1.78 m apart, with a cast truck outside the trailing wheels only", () => {
    const wheels = sncf141rSpec("locomotive").gear.wheels;
    expect(wheels).toHaveLength(6);
    const drivers = wheels.slice(1, 5);
    for (const w of drivers) expect([w.box, w.spokes, w.ovals !== undefined]).toEqual([true, 10, true]);
    expect((drivers[3]!.x - drivers[0]!.x) / 3).toBeCloseTo(1.78, 2);
    for (const s of [-1, 1]) {
      const frame = size(on("cast", [11.6, 14.1], [0.2, 1.1], side(s, [0.9, 1.2])));
      expect(frame[0]).toBeGreaterThan(2);
      expect(frame[1]).toBeGreaterThan(0.7);
      expect(engine.tris.filter((t) => t.material !== "tread" && t.p.every((q) => E - q[0] > 1.8 && E - q[0] < 2.3 && q[1] > 0.2 && q[1] < 0.8 && q[2] * s > 0.95))).toEqual([]);
    }
  });

  it("wears its number on the beam and the red plates of cab and tender", () => {
    expect(on("white", [0.6, 0.72], [1.0, 1.2]).length).toBeGreaterThan(40);
    for (const s of [-1, 1]) {
      expect(size(on("plate", [13.3, 14.3], [1.9, 2.4], side(s, [1.4, 1.55])))[0]).toBeCloseTo(0.56, 1);
      expect(within(tender.tris, T, "gilt", [2, 3], [1.9, 2.4], side(s, [1.4, 1.55])).length).toBeGreaterThan(20);
      expect(size(on("glass", [13.4, 14.6], [2.5, 3.4], side(s, [1.2, 1.5])))[0]).toBeGreaterThan(0.85);
    }
  });

  it("pulls an oil tender: a rounded bunker over a 3.06 m tank, dropping before the rear, no coal", () => {
    expect(tender.tris.some((t) => t.material === "coal")).toBe(false);
    const top = (a: number, b: number) => Math.max(...tender.tris.filter((t) => t.material === "paint").flatMap((t) => t.p).filter((q) => T - q[0] > a && T - q[0] < b).map((q) => q[1]));
    expect(top(1.2, 6.75)).toBeCloseTo(3.94, 1);
    expect(top(8.6, 9)).toBeCloseTo(3.07, 1);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 14.64], ["tender", tender, 9.49]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 1);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", sncf141rLod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      // rays from the side over the running gear: a few may slip into an open pipe or rod end
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1).length, `${unit} ${dir}`).toBeLessThanOrEqual(12);
    }
  });
});
