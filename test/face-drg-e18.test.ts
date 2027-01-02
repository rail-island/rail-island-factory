// What makes the DRG E 18 recognisable (docs/models/germany-trains.md): the semicircular cab ends, the lamps,
// the white-rimmed buffers, the raised roof and a running gear hidden behind its frames.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { drgE18, drgE18Lod } from "../generator/deE18";
import { RIM, onFace } from "../generator/deE18Body";

const { json, bin } = parseGlb(drgE18().toGlb("t") as never);
const tris = collectTriangles(json, bin);
const points = (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const span = (v: number[]): number => Math.max(...v) - Math.min(...v);
/** How far forward a material reaches at |z| about z, over a height. */
const reach = (mat: string, z: number, y0: number, y1: number): number =>
  Math.max(...points(mat).filter((p) => Math.abs(Math.abs(p[2]!) - z) < 0.06 && p[1]! > y0 && p[1]! < y1).map((p) => p[0]!));

describe("the DRG E 18", () => {
  it("rounds its face in plan: the sill's light line falls back 0.3 m at 1 m out and over 1 m at the side", () => {
    const line = points("line").filter((p) => p[0]! > 6);
    const at = (z: number): number => Math.max(...line.filter((p) => p[2]! >= z).map((p) => p[0]!));
    expect(at(0) - at(0.9)).toBeGreaterThan(0.2);
    expect(at(0) - at(1.37)).toBeGreaterThan(0.85);
    expect(at(0) - at(1.37)).toBeLessThan(1.1);
  });

  it("carries three windows that lean back, over a ledge, under a rim that stands out of the wall", () => {
    const glass = points("glass").filter((p) => p[0]! > 7 && Math.abs(p[2]!) < 0.2);
    const top = glass.filter((p) => p[1]! > 3.2), foot = glass.filter((p) => p[1]! < 2.8);
    expect(Math.max(...foot.map((p) => p[0]!)) - Math.max(...top.map((p) => p[0]!))).toBeGreaterThan(0.12);
    expect(reach("black", 0, RIM[0] - 0.01, RIM[1])).toBeGreaterThan(onFace(0, RIM[0], 0)[0] + 0.03);
    expect(reach("black", 0, 2.56, 2.72)).toBeGreaterThan(Math.max(...foot.map((p) => p[0]!)) + 0.03);
  });

  it("shows a large lamp on the roof's edge and two in the corners, each with a red lens in its upper half", () => {
    const front = points("lampHead").filter((p) => p[0]! > 6.5);
    expect(span(front.filter((p) => p[1]! > 3).map((p) => p[1]!))).toBeGreaterThan(0.19);
    for (const s of [-1, 1]) {
      const lamp = front.filter((p) => p[1]! < 3 && p[2]! * s > 0.5).map((p) => p[1]!), tail = points("lampTail").filter((p) => p[0]! > 6.5 && p[2]! * s > 0.5).map((p) => p[1]!);
      expect(span(lamp)).toBeGreaterThan(0.27);
      expect(Math.min(...tail)).toBeGreaterThan((Math.max(...lamp) + Math.min(...lamp)) / 2);
    }
  });

  it("has round buffer plates 0.47 m across, a white rim round a dark middle", () => {
    for (const [mat, min, max] of [["bufferRim", 0.45, 0.48], ["bufferFace", 0.36, 0.4]] as const) {
      const ys = points(mat).filter((p) => p[0]! > 8 && p[2]! > 0).map((p) => p[1]!);
      expect(span(ys), mat).toBeGreaterThan(min);
      expect(span(ys), mat).toBeLessThan(max);
    }
  });

  it("raises the middle of its roof over a row of openings, with insulators under a red line", () => {
    const high = points("board").filter((p) => Math.abs(p[0]!) < 1.9 && p[1]! > 4.2);
    expect(span(high.map((p) => p[0]!))).toBeGreaterThan(3);
    expect(points("vent").filter((p) => Math.abs(p[0]!) < 1.9).length).toBeGreaterThan(20);
    expect(points("insulator").filter((p) => Math.abs(p[0]!) < 1.9).length).toBeGreaterThan(20);
  });

  it("fills the sides between its wheels: a drive cup and a spring at each driver, a sand box at each side of it", () => {
    for (const x of [-3.6, -1.5, 1.5, 3.6]) {
      const near = (mat: string, h: number) => points(mat).filter((p) => Math.abs(p[0]! - x) < h && p[2]! > 0.9);
      expect(Math.max(...near("cup", 0.25).map((p) => p[2]!)), `cup at ${x}`).toBeGreaterThan(1.1);
      expect(span(near("spring", 0.9).map((p) => p[0]!)), `spring at ${x}`).toBeGreaterThan(1.5);
      for (const d of [-1.06, 1.06]) expect(points("box").some((p) => Math.abs(p[0]! - x - d) < 0.3 && p[2]! > 1.28), `sand box at ${x + d}`).toBe(true);
    }
  });

  it("letters its cabs V at the front and H at the rear, and raises the rear pantograph only", () => {
    const letters = (e: number) => points("letter").filter((p) => p[0]! * e > 6 && p[0]! * e < 7.2 && p[1]! > 2.9);
    expect(letters(1).length).toBeGreaterThan(0);
    expect(letters(-1).length).toBeGreaterThan(letters(1).length);
    const carbon = points("carbon");
    expect(Math.max(...carbon.filter((p) => p[0]! < 0).map((p) => p[1]!))).toBeCloseTo(5.88, 2);
    expect(Math.max(...carbon.filter((p) => p[0]! > 0).map((p) => p[1]!))).toBeLessThan(4.8);
  });

  it("keeps the distant model at a hundred triangles", () => {
    expect(drgE18Lod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
