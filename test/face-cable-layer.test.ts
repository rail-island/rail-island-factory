// The cable layer's recognisable features (generator/cableLayer.ts, docs/models/world-ships-cargo.md): three rounded
// chutes under the stern, a long low house, two bridges as wide as the ship with panes leaning out, two teal casings, the
// white strake over the red hull, the boats, and the game's waterline.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { shipCableLayer, shipCableLayerLod } from "../generator/cableLayer";

const ID = "proc-vehicle-ship-cable-layer";
const model = shipCableLayer();
const glb = model.toGlb(ID);
const lod = shipCableLayerLod();
const lodGlb = lod.toGlb(ID);
const tris = (bytes: typeof glb): Tri[] => {
  const { json, bin } = parseGlb(bytes);
  return collectTriangles(json, bin);
};
const all = tris(glb);
/** Corners of the triangles, metres from the stern, over the keel and to starboard. */
const corners = (ts: Tri[]): number[][] => ts.flatMap((t) => t.p.map((p) => [p[0] + 72.75, p[1], p[2]]));
const of = (...mats: string[]): Tri[] => all.filter((t) => mats.includes(t.material));
const max = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);
const min = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);

describe("the cable layer", () => {
  it("ends in three chutes side by side that stand upright aft and round under the stern", () => {
    const aft = corners(of("hull")).filter((p) => p[0]! < 5);
    const faces = new Set(aft.filter((p) => p[0]! < 0.01).map((p) => Math.round(p[2]! / 4) * 4));
    expect([...faces].map((z) => z + 0).sort((a, b) => a - b)).toEqual([-4, 0, 4]);
    expect(max(aft.filter((p) => p[0]! < 0.01), 1) - min(aft.filter((p) => p[0]! < 0.01), 1)).toBeGreaterThan(1);
    expect(min(aft, 1)).toBeCloseTo(7.7, 1);
    // between two of them the plating lies deeper
    const groove = aft.filter((p) => Math.abs(p[2]! - 2) < 0.01 && p[1]! > 10.5 && p[1]! < 12.5);
    expect(min(groove, 0)).toBeGreaterThan(0.5);
  });

  it("has a bridge across the whole ship facing forward and one facing aft, their panes leaning outwards", () => {
    const panes = of("glass").filter((t) => t.p.every((p) => p[1] > 24.2 && p[1] < 26.7 && Math.abs(p[2]) > 8.5));
    const ps = corners(panes);
    expect(max(ps, 2)).toBeGreaterThan(12.5);
    expect(min(ps, 2)).toBeLessThan(-12.5);
    for (const [k, sign] of [[max(ps, 0), 1], [min(ps, 0), -1]] as Array<[number, number]>) {
      const front = ps.filter((p) => Math.abs(p[0]! - k) < 1.2);
      const top = front.filter((p) => p[1]! > 26.4).map((p) => p[0]! * sign);
      const foot = front.filter((p) => Math.abs(p[1]! - 25.3) < 0.01).map((p) => p[0]! * sign);
      expect(Math.max(...top) - Math.max(...foot)).toBeGreaterThan(0.3);
    }
    expect(max(ps, 0) - min(ps, 0)).toBeGreaterThan(20);
  });

  it("has a long low house forward of the bridge", () => {
    const fore = corners(of("house")).filter((p) => p[0]! > 80 && p[0]! < 90 && Math.abs(p[2]!) < 10.1);
    expect(max(fore, 1)).toBeLessThan(24.5);
    expect(max(corners(of("house")).filter((p) => p[1]! > 18.5), 0)).toBeGreaterThan(120);
  });

  it("has a casing on each side, dark over a light foot, with a boat on each side forward", () => {
    for (const mat of ["teal", "tealLight", "boat"]) {
      const c = corners(of(mat));
      expect(max(c, 2), mat).toBeGreaterThan(9.7);
      expect(min(c, 2), mat).toBeLessThan(-9.7);
    }
    expect(min(corners(of("teal")), 1)).toBeGreaterThan(max(corners(of("tealLight")), 1));
    expect(max(corners(all), 1)).toBeCloseTo(39.6, 2);
  });

  it("carries no lettering: the white paint on the hull is small marks", () => {
    const marks = of("white").filter((t) => t.p.every((p) => p[1] < 14.4 && Math.abs(p[2]) > 1));
    expect(marks.length).toBeGreaterThan(0);
    for (const t of marks) expect(max(corners([t]), 0) - min(corners([t]), 0)).toBeLessThan(1.6);
    expect(corners(of("white")).filter((p) => p[0]! < 3 && p[1]! < 13)).toEqual([]);
  });

  it("floats at 7.5 m with the bottom paint up to the waterline and the red up to the white strake", () => {
    expect(model.rig!.water!.draft).toBeCloseTo(7.5, 6);
    expect(max(corners(of("bottom")).filter((p) => Math.abs(p[2]!) > 0.1), 1)).toBeCloseTo(7.5, 3);
    expect(max(corners(of("hull")), 1)).toBeCloseTo(14.5, 3);
    const strake = corners(of("stripe"));
    expect(max(strake, 0)).toBeCloseTo(145.5, 2);
    expect(max(strake.filter((p) => p[0]! > 110), 1)).toBeCloseTo(17.1, 2);
  });

  it("has no overlapping faces and stays in the ship budget, near and far", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lodGlb)).toEqual([]);
    expect(model.triangleCount()).toBeLessThanOrEqual(15_000);
    expect(model.triangleCount()).toBeGreaterThan(7_500);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    // the distant model keeps both casings, the bridges' span and the mast
    for (const s of [1, -1]) expect(tris(lodGlb).some((t) => t.material === "teal" && t.p[0][2] * s > 0)).toBe(true);
    const far = corners(tris(lodGlb));
    expect(max(far, 1)).toBeCloseTo(39.6, 1);
    expect(max(far.filter((p) => p[1]! > 25), 2)).toBeCloseTo(12.7, 0);
  });
});
