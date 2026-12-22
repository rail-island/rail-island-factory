// What tells the GM Scenicruiser and the Blue Bird Vision from the other buses
// (docs/models/recognisable-buses.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { blueBirdVision, blueBirdVisionLod, gmScenicruiser, gmScenicruiserLod, scenicruiserSpec, visionSpec } from "../generator/worldBuses3";

type Model = { toGlb(n: string): Uint8Array };
/** The points [u from the nose, y, z] of one material. */
const reader = (m: Model, length: number) => {
  const { json, bin } = parseGlb(m.toGlb("t") as never);
  const ts = collectTriangles(json, bin);
  return (mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p).map(([x, y, z]) => [length - x!, y!, z!] as const);
};
type P = readonly [number, number, number];
const range = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

describe("the GM Scenicruiser", () => {
  const s = scenicruiserSpec();
  const m = gmScenicruiser();
  const of = reader(m, s.length);

  it("raises its deck behind a second windscreen, over a blue-domed front", () => {
    // the deck's raked panes stand behind the low roof's front, above its crown at their top
    const second = of("glassDark").filter(([u, y, z]) => u > 3.2 && u < 4.1 && Math.abs(z) < 0.9 && y > 2.6);
    expect(range(second, 1)[1]).toBeGreaterThan(3.1);
    expect(range(second, 0)[1] - range(second, 0)[0]).toBeGreaterThan(0.3);
    // nothing ahead of the deck stands higher than the lower roof
    expect(Math.max(...of("blue").map(([, y]) => y))).toBeLessThanOrEqual(s.height + 1e-6);
    expect(Math.max(...of("body").map(([, y]) => y))).toBeCloseTo(3.4, 2);
  });

  it("rides on a tandem behind a long wheelbase", () => {
    expect(s.axles.map((a) => a.at)).toEqual([1.67, 8.38, 9.69]);
  });

  it("carries the greyhound on both sides and the tail, the name in flutes and paint", () => {
    const ink = of("ink");
    for (const sd of [-1, 1]) expect(ink.some(([u, , z]) => u < 6 && z * sd > 1)).toBe(true);
    expect(ink.some(([u, , z]) => u > s.length - 0.2 && Math.abs(z) < 0.5)).toBe(true);
    expect(of("flute").length).toBeGreaterThan(300);
    // two round red lamps a side low on the tail
    expect(of("lampRed").filter(([u]) => u > 12).length).toBeGreaterThan(0);
  });

  it("keeps its deck and colours from afar", () => {
    const lod = gmScenicruiserLod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    const far = reader(lod, s.length);
    expect(range(far("blue"), 1)[1]).toBeGreaterThan(2.6);
    expect(range(far("body"), 1)[1]).toBeCloseTo(3.4, 1);
  });
});

describe("the Blue Bird Vision", () => {
  const s = visionSpec();
  const m = blueBirdVision();
  const of = reader(m, s.length);

  it("has a low hood in one piece with its wings, a trapezoid grille and a round badge", () => {
    const yellow = of("body").filter(([u]) => u < 0.6);
    expect(range(yellow, 1)[1]).toBeLessThan(1.6);
    expect(range(yellow, 2)[1]).toBeGreaterThan(1.1);
    const slats = of("slat");
    const half = (lo: number, hi: number) => Math.max(...slats.filter(([, y]) => y > lo && y < hi).map(([, , z]) => Math.abs(z)));
    expect(half(1.1, 1.3)).toBeGreaterThan(half(0.8, 0.9) + 0.05);
    expect(range(of("badge"), 1)[0]).toBeGreaterThan(1.1);
  });

  it("carries two red and two amber warning lamps on each cap", () => {
    for (const mat of ["warnRed", "warnAmber"]) for (const end of [(u: number) => u < 1.6, (u: number) => u > 10.4]) {
      const lamps = of(mat).filter(([u, y]) => end(u) && y > 2.6);
      expect(range(lamps, 2)[0]).toBeLessThan(-0.6);
      expect(range(lamps, 2)[1]).toBeGreaterThan(0.6);
    }
  });

  it("folds the stop arm on the left only, rails both sides, and has the emergency door's lower window", () => {
    expect(range(of("stop"), 2)[1]).toBeLessThan(-1.2);
    const [lo, hi] = range(of("rub").filter(([u]) => u > 4 && u < 10), 2);
    expect(lo).toBeLessThan(-1.2);
    expect(hi).toBeGreaterThan(1.2);
    expect(of("glassDark").some(([u, y, z]) => u > 10.5 && y < 1.2 && Math.abs(z) < 0.4)).toBe(true);
  });

  it("keeps the hood from afar", () => {
    const lod = blueBirdVisionLod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(range(reader(lod, s.length)("body").filter(([u]) => u < 1), 1)[1]).toBeLessThan(1.7);
  });
});

it.each([["the Scenicruiser", gmScenicruiser], ["the Vision", blueBirdVision]] as const)("%s has no flickering faces", (_n, build) => {
  expect(findCoplanarOverlaps(build().toGlb("t"))).toEqual([]);
});
