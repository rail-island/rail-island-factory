// The small gondola (generator/gondolaCabin.ts): the features that name it in its photographs -- the
// barrel on a wide flat floor, the low roof, the deeper door panes, the arm bent out to the
// door's side with its rungs -- and the datums the game hangs it by.
import { describe, expect, it } from "vitest";
import { CABLE_CABINS } from "../generator/cableCabins";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, triBounds, type Tri } from "../generator/glbTriangles";

const design = CABLE_CABINS.find((d) => d.id === "proc-vehicle-gondola-cabin")!;
const model = design.build();
const glb = model.toGlb(design.id);
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
const box = triBounds(tris);
const of = (mat: string, where: (p: readonly number[]) => boolean = () => true): Tri[] => tris.filter((t) => t.material === mat && t.p.every((p) => where(p)));

describe("the small gondola", () => {
  it("is a barrel on a wide flat floor under a low roof", () => {
    const width = (y0: number, y1: number): number => {
      const b = triBounds(of("red", (p) => p[1]! >= y0 && p[1]! <= y1 && p[2]! < 0.4));
      return b.max[0]! - b.min[0]!;
    };
    const waist = width(0.7, 1.06);
    expect(width(0.08, 0.125) / waist).toBeCloseTo(0.78, 1);
    expect(width(2.14, 2.3) / waist).toBeCloseTo(0.73, 1);
    // the red ends low, under a grey cap
    expect(triBounds(of("red")).max[1]).toBeLessThan(2.36);
    expect(triBounds(of("steel", (p) => p[1]! < 2.44)).max[1]).toBeCloseTo(2.43, 1);
  });

  it("has panes reaching lower in the door than beside it", () => {
    const foot = (where: (p: readonly number[]) => boolean): number => triBounds(of("tint", where)).min[1]!;
    const door = foot((p) => p[2]! > Math.abs(p[0]!) + 0.05);
    const others = foot((p) => p[2]! < Math.abs(p[0]!) - 0.05);
    expect(others - door).toBeGreaterThan(0.12);
    for (const spec of [model.materials().tint!]) expect(spec.glass).toBe(true);
  });

  it("hangs from an arm that leaves the roof's middle and bends out to the door's side, with rungs", () => {
    const mid = (y0: number, y1: number): number => {
      const b = triBounds(tris.filter((t) => t.material === "steel" && t.p.every((p) => Math.abs(p[0]) < 0.075) && Math.min(...t.p.map((p) => p[1])) < y1 && Math.max(...t.p.map((p) => p[1])) > y0));
      return (b.min[2]! + b.max[2]!) / 2;
    };
    expect(mid(2.48, 2.5)).toBeLessThan(0.1);
    expect(mid(3.5, 3.6)).toBeCloseTo(0.42, 1);
    const rungs = new Set(of("zinc", (p) => Math.abs(p[0]!) > 0.155 && Math.abs(p[0]!) < 0.18 && p[1]! > 2.6 && p[1]! < 3.88).map((t) => Math.round((t.p[0][1] - 2.72) / 0.27)));
    expect(rungs.size).toBe(5);
  });

  it("keeps the datums: height, rope through the jaws, door sill, centred about the rope", () => {
    const height = box.max[1]! - box.min[1]!;
    expect(box.min[1]).toBeCloseTo(-0.1, 3);
    expect(box.max[1]).toBeCloseTo(4.791, 3);
    for (const k of [0, 2]) expect(box.min[k]! + box.max[k]!).toBeCloseTo(0, 2);
    const game = design.game!;
    if (!("ropeFrac" in game)) throw new Error("no rope datum");
    const rope = box.min[1]! + game.ropeFrac! * height;
    const jaws = tris.filter((t) => t.material === "zinc" && t.p.every((p) => Math.abs(p[2]) < 0.05 && p[1] > 3.9 && p[1] < 4.3));
    expect(triBounds(jaws).min[1]).toBeLessThan(rope);
    expect(triBounds(jaws).max[1]).toBeGreaterThan(rope);
    // nothing stands in the rope's own place beside the grip
    for (const t of tris) for (const p of t.p) if (Math.abs(p[0]) > 0.25) expect(Math.hypot(p[1] - 4.14, p[2])).toBeGreaterThan(0.05);
    const sill = triBounds(of("sill"));
    expect(sill.max[1]).toBeCloseTo(box.min[1]! + game.boardFrac! * height, 1);
  });

  it("stays within the cabins' budget, without flicker, near and far", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(8000);
    expect(findCoplanarOverlaps(glb, 1e-4)).toEqual([]);
    const far = design.buildLod!();
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(far.toGlb("far"), 1e-4)).toEqual([]);
  });
});
