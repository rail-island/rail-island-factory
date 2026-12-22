// The Stanserhorn CabriO's features (generator/stanserhornCabrio.ts): two decks, the
// upper one open, and a white yoke at mid-height on ropes that run beside the cabin.

import { describe, expect, it } from "vitest";
import { cabrioSpec, stanserhornCabrio, stanserhornCabrioLod } from "../generator/stanserhornCabrio";
import { cabinDatums } from "../generator/cabinKit";
import { cabinLine } from "../generator/cableCarLine";
import { DESIGNS, toGlb } from "../generator/generate";
import { buildPylon, WHEEL_RADIUS } from "../generator/sets/cableCarStation";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const { json, bin } = parseGlb(toGlb("cabrio", stanserhornCabrio()));
const tris: Tri[] = collectTriangles(json, bin);
const pts = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const d = cabinDatums(cabrioSpec());

describe("the Stanserhorn CabriO", () => {
  it("is a tall two-deck cabin with an open upper deck round a stairwell", () => {
    expect(Math.min(...pts("glass").map((p) => p[1]))).toBeLessThan(0.7);
    expect(Math.max(...pts("upperGlass").map((p) => p[1]))).toBeGreaterThan(4.8);
    const deck = tris.filter((t) => t.material === "deck");
    expect(deck.length).toBeGreaterThan(20);
    // nothing lies over the middle of the deck but its railing
    const over = tris.filter((t) => t.material !== "steel" && t.p.every((p) => p[1] > 4 && Math.abs(p[0]) < 1.7 && Math.abs(p[2]) < 1.3));
    expect(over).toHaveLength(0);
  });

  it("hangs in a white beam along each side at mid-height and a cross beam ahead of the uphill end", () => {
    const beam = pts("white").filter((p) => p[1] > d.rope - 0.01 && p[1] < 4.4);
    for (const s of [1, -1]) {
      const xs = beam.filter((p) => p[2] * s > 1.8).map((p) => p[0]);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(5.5);
    }
    expect(beam.some((p) => p[0] > 2.9 && Math.abs(p[2]) < 0.7)).toBe(true);
    expect(beam.some((p) => p[0] < -2.9)).toBe(false);
    expect(d.ropeFrac).toBeGreaterThan(0.6);
    expect(d.ropeFrac).toBeLessThan(0.7);
  });

  it("stands its sheaves on the track ropes, outside the cabin at both ends of the beams", () => {
    for (const s of [1, -1]) for (const e of [1, -1]) {
      const wheel = pts("tread").filter((p) => p[2] * s > 2.29 && p[2] * s < 2.41 && p[0] * e > 1.3);
      expect(Math.min(...wheel.map((p) => p[1]))).toBeCloseTo(d.rope + 0.015, 1);
    }
  });

  it("passes under the beam of the game's portal pylon", () => {
    const line = cabinLine(DESIGNS.get("proc-vehicle-stanserhorn-cabrio")!);
    const height = 31.5, over = height + line.height - line.drop;
    const low = buildPylon(height, line.ropes).filter((b) => Math.abs(Math.abs(b.x) - WHEEL_RADIUS) < b.sx / 2 && b.y > height);
    expect(low.length).toBeGreaterThan(0);
    for (const b of low) expect(b.y - b.sy / 2).toBeGreaterThanOrEqual(over - 1e-3);
  });

  it("keeps the yoke and the pillars from afar, in 100 triangles", () => {
    const m = stanserhornCabrioLod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
  });
});
