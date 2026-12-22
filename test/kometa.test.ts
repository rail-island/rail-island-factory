// The Kometa hydrofoil (generator/kometa.ts): what makes it recognisable in the
// photographs, not a box on a hull -- docs/models/ships.md.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { hydrofoilFerry, hydrofoilFerryLod, KOMETA_DRAFT_FRAC, roofPaintEdge } from "../generator/kometa";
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

  it("ends the red roof over the bow saloon in one smooth curve, not a sawtooth", () => {
    const curve = roofPaintEdge();
    // every point where red meets white on the forward roof lies on the stated curve, and all of the curve is used
    const key = (p: number[]) => `${p[0]!.toFixed(3)},${p[1]!.toFixed(3)},${Math.abs(p[2]!).toFixed(3)}`;
    const roof = (mat: RegExp) => new Set(pts(mat).filter((p) => p[0]! > 9.95 && p[1]! > 5.951 && p[1]! < 6.4).map(key));
    const white = roof(/^hullWhite$/);
    const shared = [...roof(/^roofRed$/)].filter((k) => white.has(k));
    expect(shared.sort()).toEqual(curve.filter((p) => p[0]! > 9.95 && p[1]! > 5.951).map(key).sort());
    // in plan it turns one way, by small steps (the outline's window pillars bend it back 2 degrees at most)
    for (let i = 1; i + 1 < curve.length; i++) {
      const [a, b, c] = [curve[i - 1]!, curve[i]!, curve[i + 1]!];
      const h = (p: number[], q: number[]) => Math.atan2(p[2]! - q[2]!, q[0]! - p[0]!);
      const turn = ((h(b, c) - h(a, b)) * 180) / Math.PI;
      expect(turn, `at x ${b[0]!.toFixed(2)}`).toBeGreaterThan(-3);
      expect(turn, `at x ${b[0]!.toFixed(2)}`).toBeLessThan(35);
    }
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
