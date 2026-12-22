// The Ulriksbanen car (generator/ulriksbanenCabin.ts): the features that name it in its
// photographs -- the short rounded body, the red hoops and the lower band, the one cranked arm
// beside the rope -- and the datums the game hangs it by.
import { describe, expect, it } from "vitest";
import { CABLE_CABINS } from "../generator/cableCabins";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, triBounds, type Tri } from "../generator/glbTriangles";

const design = CABLE_CABINS.find((d) => d.id === "proc-vehicle-cablecar-cabin")!;
const model = design.build();
const glb = model.toGlb(design.id);
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
const of = (mat: string, where: (y: number) => boolean = () => true): Tri[] => tris.filter((t) => t.material === mat && t.p.every((p) => where(p[1])));

describe("the Ulriksbanen car", () => {
  it("is twice as long as it is high and wide, with rounded ends", () => {
    const body = triBounds(tris.filter((t) => ["shell", "glass", "hoop"].includes(t.material)));
    const [w, h, l] = [0, 1, 2].map((k) => body.max[k]! - body.min[k]!);
    expect(w! / h!).toBeCloseTo(1, 1);
    expect(l! / h!).toBeGreaterThan(1.9);
    expect(l! / h!).toBeLessThan(2.1);
    // the ends lean in: the glass is widest near the waist, the roof half a metre and more shorter
    expect(triBounds(of("roof", (y) => y > 2.49)).max[2]).toBeLessThan(body.max[2]! - 0.8);
  });

  it("wears a red hoop over each side's edge and a band under its windows, none across the ends", () => {
    const red = triBounds(of("hoop"));
    expect(red.max[1]).toBeGreaterThan(2.5);
    for (const t of of("hoop")) for (const p of t.p) expect(Math.abs(p[0])).toBeGreaterThan(1.1);
  });

  it("hangs from one arm that leans out from the roof and stands beside the rope", () => {
    const mid = (a: number, b: number): number => {
      const box = triBounds(tris.filter((t) => t.material === "arm" && Math.min(...t.p.map((p) => p[1])) < b && Math.max(...t.p.map((p) => p[1])) > a && t.p.every((p) => Math.abs(p[2]) < 0.45)));
      return (box.min[0]! + box.max[0]!) / 2;
    };
    expect(mid(5.5, 6.0)).toBeLessThan(-0.9);
    expect(mid(3.3, 3.35)).toBeGreaterThan(-0.75);
    // clear of the track rope at x 0
    expect(triBounds(tris.filter((t) => t.material === "arm" && t.p.every((p) => p[1] > 4.85))).max[0]).toBeLessThan(-0.6);
  });

  it("keeps the datums: sheaves standing on the rope, the grip round the haul rope, the same height", () => {
    const box = triBounds(tris);
    const height = box.max[1]! - box.min[1]!;
    expect(box.min[1]).toBeCloseTo(0, 3);
    expect(height).toBeCloseTo(6.93, 2);
    const game = design.game!;
    if (!("ropeFrac" in game)) throw new Error("no rope datum");
    const rope = game.ropeFrac! * height;
    // the sheaves' flanges reach down to the rope, eight of them on x 0
    const flanges = tris.filter((t) => t.material === "steel" && t.p.every((p) => Math.abs(p[0]) < 0.06 && p[1] > 6.6));
    expect(triBounds(flanges).min[1]).toBeCloseTo(rope, 1);
    const haul = game.ropes!.find((r) => r.kind === "haul")!;
    const [x, y] = [-haul.zFrac * height, rope + haul.dyFrac * height];
    const grip = triBounds(tris.filter((t) => t.p.every((p) => p[0] > 0.6 && p[0] < 0.9 && p[1] > 6)));
    expect(grip.min[0]).toBeLessThan(x);
    expect(grip.max[0]).toBeGreaterThan(x);
    expect(grip.min[1]).toBeLessThan(y);
    expect(grip.max[1]).toBeGreaterThan(y);
  });

  it("boards at the door's sill, where the red band begins", () => {
    const y = design.game!.boardFrac! * triBounds(tris).max[1]!;
    const door = tris.filter((t) => t.p.every((p) => Math.abs(p[2]) < 1.1 && Math.abs(p[0]) > 1.1 && p[1] < 0.6));
    expect(door.some((t) => t.p.some((p) => Math.abs(p[1] - y) < 0.04))).toBe(true);
  });

  it("stays within the cabins' budget, without flicker, its panes marked as glass", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(8000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(model.materials().glass!.glass).toBe(true);
  });
});
