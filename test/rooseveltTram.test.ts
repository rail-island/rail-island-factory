// The Roosevelt Island tram's 2010 cabin (generator/rooseveltTram.ts, docs/models/world-cabins.md):
// the features that name it in its photographs.

import { describe, expect, it } from "vitest";
import { cabinRopes } from "../generator/cabinKit";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { halfLengthAt, LETTERS, WHEELS } from "../generator/rooseveltTram";
import { rooseveltIslandTram, rooseveltIslandTramLod, rooseveltSpec } from "../generator/worldCabins";

const read = (glb: Uint8Array): Tri[] => { const { json, bin } = parseGlb(glb); return collectTriangles(json, bin); };
const full = read(rooseveltIslandTram().toGlb("t"));
const low = read(rooseveltIslandTramLod().toGlb("t"));
const reach = (ts: readonly Tri[], y0: number, y1: number): number => Math.max(...ts.flatMap((t) => t.p).filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => Math.abs(p[0])));
const mid = (t: Tri): number[] => [0, 1, 2].map((i) => (t.p[0]![i]! + t.p[1]![i]! + t.p[2]![i]!) / 3);

describe("the Roosevelt Island tram", () => {
  it("is widest at the waist, its ends leaning in above and below, near and far", () => {
    expect(halfLengthAt(0.95) - halfLengthAt(2.85)).toBeGreaterThan(0.7);
    expect(halfLengthAt(0.95) - halfLengthAt(0)).toBeGreaterThan(0.6);
    for (const ts of [full, low]) {
      expect(reach(ts, 0.9, 1)).toBeCloseTo(3.43, 1);
      expect(reach(ts, 0, 0.03)).toBeLessThan(2.8);
    }
  });

  it("carries ROOSEVELT ISLAND in white on both sides, reading left to right from outside", () => {
    expect(LETTERS.map((l) => l[0]).join("")).toBe("ROOSEVELTISLAND");
    for (const s of [-1, 1]) {
      const white = full.filter((t) => t.material === "white" && t.p.every((p) => p[2] * s > 1.6 && p[1] > 0.6)).map(mid);
      for (const [c, u0, u1] of LETTERS) expect(white.filter((p) => p[0]! * s > u0 && p[0]! * s < u1).length, `${c} at ${u0}`).toBeGreaterThan(3);
      // the gap between the two words
      expect(white.filter((p) => p[0]! * s > 0.5 && p[0]! * s < 0.85)).toHaveLength(0);
    }
  });

  it("hangs by open frames beside the cabin's middle, not by one mast through it", () => {
    const gear = full.filter((t) => mid(t)[1]! > 3.5 && mid(t)[1]! < 5.8);
    expect(gear.length).toBeGreaterThan(0);
    for (const t of gear) for (const p of t.p) if (p[1] > 3.5 && p[1] < 5.8) expect(Math.abs(p[2])).toBeGreaterThan(1.2);
    // each frame is open between its legs but for the ladder and the ties
    const legs = gear.filter((t) => t.material === "hanger" && mid(t)[1]! < 5);
    for (const t of legs) for (const p of t.p) if (p[1] < 4.5) expect(Math.abs(p[0])).toBeGreaterThan(0.7);
  });

  it("splits its carriage over two track ropes, eight wheels on each", () => {
    const tracks = cabinRopes(rooseveltSpec()).filter((r) => r.kind === "track");
    expect(tracks.map((r) => r.z)).toEqual([-1.8, 1.8]);
    for (const { z } of tracks) for (const k of [-1, 1]) for (const x of WHEELS) {
      const tread = full.filter((t) => t.material === "wheel" && t.p.every((p) => Math.abs(p[2] - z) < 0.06 && Math.abs(Math.hypot(p[0] - k * x, p[1] - 7.635)) < 0.21));
      expect(tread.length, `wheel at ${k * x}, ${z}`).toBeGreaterThan(20);
    }
  });

  it("has grey ends between the red sides", () => {
    const end = full.filter((t) => t.p.every((p) => p[1] > 0.02 && p[1] < 0.93 && Math.abs(p[0]) > 2.6 && Math.abs(p[2]) < 1.5));
    expect(end.some((t) => t.material === "fascia")).toBe(true);
    expect(low.some((t) => t.material === "fascia")).toBe(true);
  });
});
