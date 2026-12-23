// What makes the LMS Black Five recognisable (docs/models/uk-trains.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { lmsBlackFiveSpec } from "../generator/lmsBlackFive";
import { readTriangles } from "../generator/renderGlbThumb";
import { lmsBlackFive, lmsBlackFiveLod } from "../generator/worldSteamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-lms-black-five", lmsBlackFive({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: [number, number], y: [number, number], z: [number, number] = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));

describe("the LMS Black Five", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [12 / 2, 7.4 / 2];
  const on = (mat: string, x: [number, number], y: [number, number], z?: [number, number]) => within(engine.tris, E, mat, x, y, z);

  it("closes the smokebox with a dished door on two straps, hinged on the engine's left, and its number", () => {
    const door = triBounds(on("door", [1.3, 1.6], [1.9, 3.6]));
    expect(door.max[2] - door.min[2]).toBeGreaterThan(1.35);
    // the door stands 0.1 m proud of its rim
    expect(door.max[0] - door.min[0]).toBeGreaterThan(0.1);
    for (const y of [[2.35, 2.55], [3.0, 3.2]] as [number, number][]) {
      const strap = triBounds(on("strap", [1.3, 1.6], y));
      expect(strap.min[2]).toBeLessThan(-0.65);
      expect(strap.max[2]).toBeLessThan(0.12);
    }
    expect(size(on("white", [1.3, 1.45], [2.88, 3.08], [-0.3, 0.3]))[2]).toBeGreaterThan(0.4);
  });

  it("tapers the boiler up to a square-shouldered Belpaire firebox", () => {
    const paint = engine.tris.filter((t) => t.material === "paint").flatMap((t) => t.p);
    const at = (a: number, b: number) => paint.filter((q) => E - q[0] > a && E - q[0] < b);
    const crown = (a: number, b: number) => Math.max(...at(a, b).filter((q) => Math.abs(q[2]) < 0.3).map((q) => q[1]));
    expect(crown(7.6, 7.7) - crown(3.4, 3.6)).toBeGreaterThan(0.2);
    expect(Math.max(...at(7.6, 7.7).filter((q) => Math.abs(q[2]) > 0.87).map((q) => q[1]))).toBeGreaterThan(3.5);
    // dome, top feed and chimney stand over it, all under the gauge
    for (const [mat, x] of [["trim", [6.3, 7.6]], ["trim", [5.3, 6.3]], ["smokebox", [2, 3.1]]] as [string, [number, number]][]) expect(triBounds(on(mat, x, [3.4, 4])).max[1]).toBeGreaterThan(3.85);
    expect(triBounds(engine.tris).max[1]).toBeLessThanOrEqual(4);
  });

  it("brings slanting steam pipes out to slab-sided cylinder casings, with Walschaerts gear", () => {
    for (const s of [-1, 1]) {
      const side = (r: [number, number]): [number, number] => (s > 0 ? r : [-r[1], -r[0]]);
      const pipe = triBounds(on("casing", [2.2, 2.9], [1.9, 2.9], side([0.5, 1.3])));
      expect(pipe.max[1] - pipe.min[1]).toBeGreaterThan(0.8);
      const casing = size(on("paint", [2.1, 3.1], [0.8, 1.9], side([0.55, 1.31])));
      expect(casing[1]).toBeGreaterThan(1);
      expect(casing[0]).toBeCloseTo(0.92, 2);
    }
    expect(lmsBlackFiveSpec("locomotive").gear.engines.map((e) => e.valveGear)).toEqual([true]);
  });

  it("drops the running plate in a curve to the front platform behind the red beam", () => {
    const top = (x: number) => { const p = on("platform", [0, 9], [1.2, 2.1]).flatMap((t) => t.p).filter((q) => Math.abs(q[2]) > 1.2 && Math.abs(E - q[0] - x) < 0.02); return Math.max(...p.map((q) => q[1])); };
    expect(top(1.1)).toBeCloseTo(1.31, 2);
    expect(top(1.39)).toBeCloseTo(1.4, 2);
    expect(top(1.53)).toBeCloseTo(2, 2);
    expect(size(on("beam", [0.4, 0.6], [0.8, 1.35]))[2]).toBeGreaterThan(2.5);
    const lamps = on("lampHead", [0.3, 0.8], [1.3, 1.7]);
    expect(lamps.some((t) => t.p[0]![2] > 0.8) && lamps.some((t) => t.p[0]![2] < -0.8)).toBe(true);
  });

  it("has two windows and the lined number panel on each cab side", () => {
    for (const s of [-1, 1]) {
      const near = (mat: string) => engine.tris.filter((t) => t.material === mat && t.p.every((q) => q[2] * s > 1.31 && E - q[0] > 10.1 && E - q[0] < 11.7));
      expect(size(near("glass"))[0]).toBeGreaterThan(1.1);
      expect(size(near("figure"))[0]).toBeGreaterThan(0.7);
      expect(size(near("cream"))[1]).toBeGreaterThan(0.9);
    }
  });

  it("pulls a six-wheel tender, its sides turned in at the top and stepped down at the rear, with the crest", () => {
    const top = (a: number, b: number) => Math.max(...within(tender.tris, T, "paint", [a, b], [1, 4]).flatMap((t) => t.p).filter((q) => Math.abs(q[2]) > 1.25).map((q) => q[1]));
    expect(top(0.5, 5.5) - top(6, 7)).toBeGreaterThan(0.4);
    const turned = triBounds(within(tender.tris, T, "sheen", [0, 6], [3, 4], [0, 2]));
    expect(turned.min[2]).toBeLessThan(1.05);
    expect(turned.max[1]).toBeCloseTo(3.48, 2);
    for (const s of [-1, 1]) {
      const lion = triBounds(tender.tris.filter((t) => t.material === "crestGold" && t.p[0]![2] * s > 0));
      // the head looks forward on both sides
      const head = tender.tris.filter((t) => t.material === "crestGold" && t.p.every((q) => q[2] * s > 0 && q[1] > lion.max[1] - 0.08) && t.p.some((q) => q[0] > (lion.min[0] + lion.max[0]) / 2 + 0.1));
      expect(head.length).toBeGreaterThan(0);
    }
    expect(lmsBlackFiveSpec("tender").gear.wheels).toHaveLength(3);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 12], ["tender", tender, 7.4]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(2.82);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", lmsBlackFiveLod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
