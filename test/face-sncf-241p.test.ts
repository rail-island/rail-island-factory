// What makes the SNCF 241 P recognisable (docs/models/france-trains.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { sncf241pSpec } from "../generator/fr241p";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { sncf241p, sncf241pLod } from "../generator/worldSteamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-sncf-241p", sncf241p({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the SNCF 241 P", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [17.17 / 2, 9.95 / 2];
  const on = (mat: string, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);

  it("stands its smoke deflectors clear of the smokebox, upright below and folded in above", () => {
    const smokebox = triBounds(on("smokebox", [1.9, 3.9], [2.2, 3.6]));
    for (const s of [-1, 1]) {
      const plate = on("front", [1.3, 4.4], [2.4, 3.9], side(s, [1, 1.5]));
      const reach = (lo: number, hi: number) => plate.flatMap((t) => t.p).filter((q) => q[1] > lo && q[1] < hi).map((q) => Math.abs(q[2]));
      expect(triBounds(plate).max[1]).toBeCloseTo(3.84, 1);
      expect(Math.max(...reach(3.0, 3.2))).toBeCloseTo(1.42, 1);
      expect(Math.max(...reach(3.75, 3.9))).toBeLessThan(1.15);
      // daylight between the upright plate and the drum
      expect(Math.min(...reach(2.5, 3.1)) - smokebox.max[2]).toBeGreaterThan(0.3);
    }
  });

  it("closes the smokebox with a domed door, the large roundel at its centre", () => {
    const door = triBounds(on("door", [1.6, 2.1], [2, 3.9]));
    expect(door.max[2] - door.min[2]).toBeGreaterThan(1.5);
    expect(door.max[0] - door.min[0]).toBeGreaterThan(0.18);
    const disc = triBounds(on("plate", [1.6, 1.8], [2.6, 3.3]));
    expect((disc.max[1] + disc.min[1]) / 2).toBeCloseTo((door.max[1] + door.min[1]) / 2, 1);
    expect((disc.max[2] + disc.min[2]) / 2).toBeCloseTo(0, 2);
    expect(disc.max[2] - disc.min[2]).toBeGreaterThan(0.28);
  });

  it("carries the crest over a red beam with its number, between round lamps", () => {
    expect(on("crestBlue", [0.4, 1.4], [1.3, 2.2]).length).toBeGreaterThan(0);
    expect(on("crestGold", [0.4, 1.4], [1.3, 2.4]).length).toBeGreaterThan(0);
    expect(size(on("beam", [0.4, 1], [0.7, 1.4]))[2]).toBeGreaterThan(2.4);
    expect(on("white", [0.4, 1], [0.8, 1.3]).length).toBeGreaterThan(20);
    for (const s of [-1, 1]) expect(on("lampHead", [0.4, 1.3], [1.3, 1.9], side(s, [0.6, 1.4])).length).toBeGreaterThan(0);
  });

  it("wears two feed water drums, the oblong chimney and the long dome along its crown", () => {
    for (const s of [-1, 1]) {
      const drum = triBounds(on("smokebox", [4.1, 6.2], [3.8, 4.28], side(s, [0.2, 0.75])).concat(on("black", [4.1, 6.2], [3.8, 4.28], side(s, [0.2, 0.75]))));
      expect(drum.max[0] - drum.min[0]).toBeGreaterThan(1.8);
    }
    const dome = triBounds(on("paint", [7.8, 10.2], [3.98, 4.3]));
    expect(dome.max[0] - dome.min[0]).toBeGreaterThan(1.5);
    expect(dome.max[1]).toBeGreaterThan(4.2);
    expect(triBounds(engine.tris).max[1]).toBeLessThanOrEqual(4.3);
  });

  it("covers its low-pressure cylinders with green casings and fills the board with fittings", () => {
    for (const s of [-1, 1]) {
      const casing = size(on("paint", [2.8, 3.95], [0.9, 2.4], side(s, [0.9, 1.5])));
      expect(casing[1]).toBeGreaterThan(1.2);
      expect(casing[0]).toBeGreaterThan(0.95);
      // lubricators, pumps and pipes over the low board, beside the boiler
      expect(engine.tris.filter((t) => ["fitting", "black", "steel"].includes(t.material) && t.p.every((q) => E - q[0] > 5.1 && E - q[0] < 13.5 && q[1] > 1.72 && q[1] < 3 && q[2] * s > 0.9)).length).toBeGreaterThan(100);
    }
    const spec = sncf241pSpec("locomotive");
    expect(spec.gear.engines.map((e) => e.valveGear)).toEqual([true]);
    expect(spec.gear.wheels).toHaveLength(7);
  });

  it("puts a sliding window and the red number plate on each cab side", () => {
    for (const s of [-1, 1]) {
      const near = (mat: string) => on(mat, [15.3, 17.17], [1.7, 3.8], side(s, [1.2, 1.55]));
      expect(size(near("glass"))[0]).toBeGreaterThan(0.9);
      expect(size(near("plate"))[0]).toBeGreaterThan(0.3);
      expect(near("lining").length).toBeGreaterThan(0);
    }
  });

  it("pulls the bogie tender 34 P: a tank stepped down behind the raised coal hopper, on cast frames", () => {
    const tank = tender.tris.filter((t) => t.material === "paint").flatMap((t) => t.p).filter((q) => Math.abs(q[2]) > 1.2);
    const top = (a: number, b: number) => Math.max(...tank.filter((q) => T - q[0] > a && T - q[0] < b).map((q) => q[1]));
    expect(top(1, 6.95) - top(7.2, 9.7)).toBeCloseTo(0.2, 1);
    const all = triBounds(tender.tris);
    expect(all.max[1]).toBeGreaterThan(4.1);
    // two frames a side, each spanning both its axles
    for (const s of [-1, 1]) for (const [a, b] of [[1.7, 4.13], [6.15, 8.58]] as Range[]) {
      const frame = triBounds(within(tender.tris, T, "cast", [a - 0.9, b + 0.9], [0.1, 1.4], side(s, [0.8, 1.4])));
      expect(T - frame.max[0]).toBeLessThan(a);
      expect(T - frame.min[0]).toBeGreaterThan(b);
      expect(frame.max[1] - frame.min[1]).toBeGreaterThan(0.8);
    }
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 17.17], ["tender", tender, 9.95]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", sncf241pLod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
