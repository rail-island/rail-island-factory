// What makes the GWR Castle recognisable (docs/models/recognisable-trains.md "gwr-castle").

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { gwrCastleSpec } from "../generator/gwrCastle";
import { readTriangles } from "../generator/renderGlbThumb";
import { gwrCastle, gwrCastleLod } from "../generator/worldSteamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const m = gwrCastle({ unit });
  const glb = toGlb("proc-vehicle-gwr-castle", m);
  return { m, glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front buffer heads, y, |z|. */
const within = (tris: Tris, half: number, mat: string, x: [number, number], y: [number, number], z: [number, number] = [0, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && Math.abs(q[2]) >= z[0] && Math.abs(q[2]) <= z[1]));

describe("the GWR Castle", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [12.42 / 2, 7.44 / 2];
  const on = (mat: string, x: [number, number], y: [number, number], z?: [number, number]) => within(engine.tris, E, mat, x, y, z);

  it("has a tall chimney with a copper cap and a brass bonnet, not a dome, on the barrel", () => {
    const cap = triBounds(on("copper", [2, 3.3], [3.6, 4]));
    expect((cap.min[1] + cap.max[1]) / 2).toBeGreaterThan(3.75);
    expect(size(on("copper", [2, 3.3], [3.6, 4]))[0]).toBeGreaterThan(0.6);
    expect(triBounds(engine.tris).max[1]).toBeGreaterThan(3.95);
    expect(triBounds(engine.tris).max[1]).toBeLessThanOrEqual(4);
    // the bonnet stands over the barrel's crown between chimney and firebox, narrower at its waist
    const bonnet = triBounds(on("brass", [6, 6.9], [3.5, 4]));
    expect(bonnet.max[1]).toBeGreaterThan(3.9);
    expect(E - (bonnet.min[0] + bonnet.max[0]) / 2).toBeCloseTo(6.42, 1);
  });

  it("tapers the boiler into a square-shouldered Belpaire firebox", () => {
    // the drum and the box, not the band or the top feed: the highest paint near the centre line at each end
    const paint = engine.tris.filter((t) => t.material === "paint").flatMap((t) => t.p);
    const crown = (a: number, b: number) => Math.max(...paint.filter((q) => E - q[0] > a && E - q[0] < b && Math.abs(q[2]) < 0.3).map((q) => q[1]));
    expect(crown(8.2, 8.5) - crown(3.2, 3.6)).toBeGreaterThan(0.2);
    // the shoulder: at 0.88 m out the firebox still stands high, where the round barrel has fallen away
    const shoulder = paint.filter((q) => E - q[0] > 8.2 && E - q[0] < 10.4 && Math.abs(q[2]) > 0.87);
    expect(Math.max(...shoulder.map((q) => q[1]))).toBeGreaterThan(3.6);
  });

  it("brings steam pipes out to black cylinders and shows no valve gear outside", () => {
    for (const s of [-1, 1]) {
      const pipe = engine.tris.filter((t) => t.material === "smokebox" && t.p.every((q) => q[2] * s > 0.85 && q[1] < 2.4 && q[1] > 1.6 && E - q[0] > 3 && E - q[0] < 4));
      expect(pipe.length).toBeGreaterThan(20);
    }
    const spec = gwrCastleSpec("locomotive");
    expect(spec.gear.engines.map((e) => e.valveGear)).toEqual([false]);
    expect(spec.gear.cylinderMat).toBe("black");
    expect(within(engine.tris, E, "paint", [3.1, 4.4], [0.4, 1.6])).toHaveLength(0);
  });

  it("beads three splashers in brass and arches the name over the middle one, on both sides", () => {
    for (const s of [-1, 1]) {
      const brass = engine.tris.filter((t) => t.material === "brass" && t.p.every((q) => q[2] * s > 0.95 && q[1] > 1.6 && q[1] < 2.5));
      const top = (x: number) => Math.max(...brass.flatMap((t) => t.p).filter((q) => Math.abs(E - q[0] - x) < 0.15).map((q) => q[1]));
      expect(top(5.29)).toBeCloseTo(2.12, 1);
      expect(top(9.786)).toBeCloseTo(2.12, 1);
      expect(top(7.424)).toBeGreaterThan(2.35);
      // the plate falls away toward its ends
      expect(top(7.424) - top(8.15)).toBeGreaterThan(0.12);
    }
  });

  it("carries its number on the red beam and the cab side", () => {
    expect(size(on("beam", [0.4, 0.7], [0.7, 1.25]))[2]).toBeGreaterThan(2.4);
    const digits = on("gold", [0.3, 0.5], [0.8, 1.2]);
    // on the viewer's right of the hook: the engine's left
    expect(digits.length).toBeGreaterThan(20);
    expect(triBounds(digits).max[2]).toBeLessThan(0);
    for (const s of [-1, 1]) expect(engine.tris.filter((t) => t.material === "plate" && t.p.every((q) => q[2] * s > 1.28 && E - q[0] > 10.8 && E - q[0] < 11.6)).length).toBeGreaterThan(0);
  });

  it("pulls a six-wheel tender with a flared top, stepped down at the rear, and lettering on both sides", () => {
    const half = (y0: number, y1: number) => Math.max(...tender.tris.filter((t) => t.material === "paint").flatMap((t) => t.p).filter((q) => q[1] >= y0 && q[1] <= y1).map((q) => Math.abs(q[2])));
    expect(half(2.85, 3.2) - half(1.4, 2.6)).toBeGreaterThan(0.07);
    const top = (a: number, b: number) => Math.max(...tender.tris.filter((t) => t.material === "paint" && t.p.every((q) => T - q[0] >= a && T - q[0] <= b)).flatMap((t) => t.p).map((q) => q[1]));
    expect(top(0, 5) - top(6.2, 7.4)).toBeGreaterThan(0.1);
    for (const s of [-1, 1]) {
      const words = triBounds(tender.tris.filter((t) => t.material === "gold" && t.p.every((q) => q[2] * s > 1.28)));
      expect(words.max[0] - words.min[0]).toBeGreaterThan(3.5);
    }
    expect(gwrCastleSpec("tender").gear.wheels).toHaveLength(3);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 12.42], ["tender", tender, 7.44]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(2.82);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", gwrCastleLod({ unit })));
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0.6, 0.6, -1], [-1, 0.1, 0.05]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
