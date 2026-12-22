// The Kometa hydrofoil (generator/kometa.ts): what makes it recognisable in the
// photographs, not a box on a hull -- docs/models/ships.md.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { hydrofoilFerry, hydrofoilFerryLod, KOMETA_DRAFT_FRAC } from "../generator/kometa";
import { SHIPS } from "../generator/ships";

const m = hydrofoilFerry();
const glb = m.toGlb("kometa");
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
const pts = (mat: RegExp) => tris.filter((t) => mat.test(t.material)).flatMap((t) => t.p as number[][]);
const near = (ps: number[][], x: number, d: number) => ps.filter((p) => Math.abs(p[0]! - x) <= d);
const maxOf = (ps: number[][], k: number) => Math.max(...ps.map((p) => p[k]!));
const minOf = (ps: number[][], k: number) => Math.min(...ps.map((p) => p[k]!));

describe("the Kometa hydrofoil", () => {
  it("keeps the game's draftFrac, its waterline just under the blue paint's edge", () => {
    const d = SHIPS.find((s) => s.id === "proc-vehicle-hydrofoil-ferry")!;
    expect(d.game!.draftFrac).toBe(KOMETA_DRAFT_FRAC);
    const water = maxOf(pts(/./), 1) * KOMETA_DRAFT_FRAC;
    expect(m.rig!.water!.draft).toBeCloseTo(water, 2);
    const edge = maxOf(near(pts(/^bottomBlue$/), 4, 3), 1);
    expect(edge - water).toBeGreaterThan(0);
    expect(edge - water).toBeLessThan(0.25);
  });

  it("has a glazed bow saloon rounding to the middle, its roof falling towards the stem", () => {
    const front = pts(/^saloonGlass$/).filter((p) => p[0]! > 13.9);
    expect(minOf(front.map((p) => [0, 0, Math.abs(p[2]!)]), 2)).toBeLessThan(0.05);
    expect(maxOf(front, 2)).toBeGreaterThan(1);
    const roof = pts(/^(roofRed|hullWhite)$/);
    expect(maxOf(near(roof, 13.4, 0.3), 1)).toBeLessThan(maxOf(near(roof, 8.7, 0.3), 1) - 0.9);
  });

  it("leans the cabin's walls in to the roof", () => {
    const wall = pts(/^(roofRed|hullWhite)$/).filter((p) => p[0]! > -4.1 && p[0]! < 2.1);
    const half = (y0: number, y1: number) => maxOf(wall.filter((p) => p[1]! > y0 && p[1]! < y1), 2);
    expect(half(5.9, 6)).toBeLessThan(half(4.5, 4.6) * 0.85);
  });

  it("rakes the mast aft and stands on foils reaching y = 0 under bow and stern", () => {
    const top = pts(/^hullWhite$/).filter((p) => p[1]! > 9.4);
    expect(maxOf(top, 0)).toBeLessThan(3.6);
    const foil = pts(/^foilBlue$/).filter((p) => p[1]! < 0.01);
    expect(near(foil, 7.8, 0.7).length).toBeGreaterThan(0);
    expect(near(foil, -13.8, 0.7).length).toBeGreaterThan(0);
    expect(maxOf(foil, 2)).toBeCloseTo(-minOf(foil, 2), 5);
  });

  it("stays in the small ship's budget, the distant model in its own, without flicker", () => {
    expect(m.triangleCount()).toBeLessThanOrEqual(15000);
    const low = hydrofoilFerryLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("low"))).toEqual([]);
  });
});
