// What makes the Seegold (generator/seegold.ts, docs/models/ships.md) recognisable: low freeboard, tall glazing round
// the saloon's front under an overhanging solid bulwark, a forward-raked windscreen, a roof over an open deck.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { SEEGOLD_DRAFT_FRAC } from "../generator/seegold";
import { passengerFerry, passengerFerryLod, SHIPS } from "../generator/ships";

const model = passengerFerry();
const glb = model.toGlb("proc-vehicle-passenger-ferry");
const { json, bin } = parseGlb(glb);
const all = collectTriangles(json, bin);
const of = (mat: string): Tri[] => all.filter((t) => t.material === mat);
const pts = (ts: readonly Tri[]): number[][] => ts.flatMap((t) => t.p as number[][]);
const max = (ps: readonly number[][], k: number): number => Math.max(...ps.map((p) => p[k]!));
const min = (ps: readonly number[][], k: number): number => Math.min(...ps.map((p) => p[k]!));
const water = max(pts(all), 1) * SEEGOLD_DRAFT_FRAC;

describe("the passenger ferry Seegold", () => {
  it("floats at the game's draftFrac, on the foot of its red line", () => {
    expect(SHIPS.find((s) => s.id === "proc-vehicle-passenger-ferry")!.game!.draftFrac).toBe(SEEGOLD_DRAFT_FRAC);
    expect(model.rig!.water!.draft).toBeCloseTo(water, 2);
    expect(min(pts(of("bootRed")), 1)).toBeCloseTo(water, 2);
    expect(max(pts(of("bootRed")), 1) - water).toBeLessThan(0.15);
  });

  it("has a low freeboard: the saloon's glass starts close above the water", () => {
    const glass = pts(of("saloonGlass")).filter((p) => p[2]! > -10 && p[2]! < 6);
    const sill = min(glass, 1) - water;
    expect(sill).toBeLessThan(2.6);
    expect(sill).toBeLessThan((max(pts(all), 1) - water) * 0.22);
  });

  it("wraps tall glass round a faceted front, under the upper deck", () => {
    const front = of("saloonGlass").filter((t) => t.p.every((p) => p[2] > 6.3));
    expect(max(pts(front), 1) - min(pts(front), 1)).toBeGreaterThan(1.6);
    // panes facing ahead, two angles of corner panes on each side
    const angles = new Set(front.map((t) => Math.round((Math.atan2(t.n[0][0], t.n[0][2]) * 180) / Math.PI)));
    expect(angles.size).toBeGreaterThanOrEqual(5);
    const upper = pts(of("lakeWhite")).filter((p) => p[1]! > water + 4.3 && p[1]! < water + 5.4);
    expect(max(upper, 2) - max(pts(front), 2)).toBeGreaterThan(1);
  });

  it("closes the upper deck with a solid bulwark a metre high round the bow", () => {
    // white outside on the centreline forward, leaning in as it goes up
    const bow = pts(of("lakeWhite")).filter((p) => Math.abs(p[0]!) < 0.7 && p[2]! > 12 && p[1]! > water + 4.2 && p[1]! < water + 5.5);
    expect(max(bow, 1) - min(bow, 1)).toBeGreaterThan(0.9);
  });

  it("rakes the windscreen forward under an overhanging roof, over a deck open behind it", () => {
    const pane = pts(of("bridgeGlass")).filter((p) => Math.abs(p[0]!) < 0.9 && p[2]! > 5);
    const [lo, hi] = [min(pane, 1), max(pane, 1)];
    const z = (y: number): number => max(pane.filter((p) => Math.abs(p[1]! - y) < 0.02), 2);
    expect(z(hi) - z(lo)).toBeGreaterThan(0.3);
    const roof = pts(of("lakeWhite")).filter((p) => p[1]! > hi && p[1]! < hi + 0.5);
    expect(max(roof, 2) - z(hi)).toBeGreaterThan(1);
    // the covered deck: roof and posts reach 8 m behind the wheelhouse, with no wall across the ship there
    expect(min(roof, 2)).toBeLessThan(-6);
    const across = all.filter((t) => Math.abs(t.n[0][2]) > 0.9 && t.p.every((p) => p[2] > -6 && p[2] < 1.5 && p[1] > water + 6.2 && p[1] < water + 7) && t.p.some((p) => Math.abs(p[0]) < 1.5));
    expect(across).toEqual([]);
  });

  it("carries her name on both sides, reading from the bow to port and from the stern to starboard", () => {
    for (const s of [1, -1]) {
      const name = pts(of("nameGold").filter((t) => t.p.every((p) => p[0] * s > 4 && p[1] > water + 4)));
      expect(max(name, 2) - min(name, 2)).toBeGreaterThan(3);
      // the S has ink at the foot of its start, the D's last edge is upright: the L leaves its upper right empty
      const w = max(name, 2) - min(name, 2);
      const u = (p: number[]): number => (s > 0 ? max(name, 2) - p[2]! : p[2]! - min(name, 2)) / w;
      const top = min(name, 1) + (max(name, 1) - min(name, 1)) * 0.6;
      const ink = name.filter((p) => p[1]! > top).map(u);
      expect(ink.some((v) => v > 0.79 && v < 0.84)).toBe(false);
    }
  });

  it("stays in the budget without flicker, near and far", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(15_000);
    const lod = passengerFerryLod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
  });
});
