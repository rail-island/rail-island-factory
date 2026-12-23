// The crane vessel's recognisable features (generator/craneVessel.ts, docs/models/world-ships-cargo.md): A-frames whose legs lean
// together to a narrow cap, two-legged booms ending in one head, a stepped house on the port bow with rounded corners and its
// wheelhouse aft, the helideck out over the bow, nine boats, eight columns on two pontoons, and the game's waterline.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { craneVesselSpec, shipCraneVessel, shipCraneVesselLod } from "../generator/craneVessel";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { shipDraftFrac } from "../generator/hullKit";

const ID = "proc-vehicle-ship-crane-vessel";
const model = shipCraneVessel();
const glb = model.toGlb(ID);
const lod = shipCraneVesselLod();
const lodGlb = lod.toGlb(ID);
const tris = (bytes: typeof glb): Tri[] => {
  const { json, bin } = parseGlb(bytes);
  return collectTriangles(json, bin);
};
const all = tris(glb);
/** Corners of the triangles: metres from the deck box's stern, over the keel and to starboard. */
const corners = (ts: Tri[]): number[][] => ts.flatMap((t) => t.p.map((p) => [p[0] + 91, p[1], p[2]]));
const of = (...mats: string[]): number[][] => corners(all.filter((t) => mats.includes(t.material)));
const max = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);
const min = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);
const span = (ps: number[][], k: number): number => max(ps, k) - min(ps, k);

describe("the crane vessel", () => {
  it("has A-frames that narrow from the drum to a small cap", () => {
    for (const s of [1, -1]) {
      const frame = of("crane").filter((p) => Math.abs(p[2]! - s * 33.2) < 17 && p[0]! < 40);
      const foot = frame.filter((p) => p[1]! > 71 && p[1]! < 76);
      const cap = frame.filter((p) => p[1]! > 133.9 && p[1]! < 136.1 && p[0]! < 14);
      expect(span(foot, 0)).toBeGreaterThan(30);
      expect(span(foot, 2)).toBeGreaterThan(26);
      expect(span(cap, 0)).toBeLessThan(13);
      expect(span(cap, 2)).toBeLessThan(15);
    }
  });

  it("raises both booms, the starboard one to the ship's height, with a red jib on each", () => {
    for (const [s, top] of [[1, 184.5], [-1, 155]] as Array<[number, number]>) {
      const jib = of("red").filter((p) => p[2]! * s > 20 && p[1]! > 120);
      expect(Math.abs(max(jib, 1) - top)).toBeLessThan(6);
      expect(max(jib, 0)).toBeGreaterThan(125);
    }
  });

  it("steps the house on the port bow and puts the wheelhouse at its after end", () => {
    const house = of("house").filter((p) => p[2]! < -9 && p[2]! > -37 && p[0]! > 112 && p[0]! < 181);
    const fore = (y: number): number => max(house.filter((p) => Math.abs(p[1]! - y) < 0.4 && p[0]! < 180.5), 0);
    expect(fore(69.2)).toBeGreaterThan(fore(56) + 1);
    expect(fore(69.2)).toBeGreaterThan(fore(72.5) + 2);
    const bridge = of("glass").filter((p) => p[1]! > 74 && p[1]! < 77 && p[2]! < 0);
    expect(bridge.length).toBeGreaterThan(60);
    expect(max(bridge, 0)).toBeLessThan(133);
    expect(min(bridge, 0)).toBeLessThan(114);
  });

  it("carries the helideck out over the bow and nine boats", () => {
    const pad = of("pad");
    expect(max(pad, 0)).toBeGreaterThan(212);
    expect(max(pad, 2)).toBeLessThan(-18);
    // three on each side, three over the bow and the rescue boat
    const boats = of("boat");
    for (const u of [133.4, 139.2, 145]) for (const [du, s] of [[4.5, 1], [0, -1]] as Array<[number, number]>) expect(boats.some((p) => Math.abs(p[0]! - u - du) < 1 && p[2]! * s > 45), `${u} ${s}`).toBe(true);
    for (const z of [-17, -25, -33]) expect(boats.some((p) => p[0]! > 185 && Math.abs(p[2]! - z) < 1), `${z}`).toBe(true);
    expect(boats.some((p) => p[0]! > 160 && p[0]! < 172 && p[2]! < -45)).toBe(true);
  });

  it("stands on eight columns with open water between them", () => {
    const hull = of("hull").filter((p) => p[1]! > 20 && p[1]! < 36.7);
    for (const s of [1, -1]) for (const [a, b] of [[0, 28], [45, 79], [93, 127], [143, 175.5]] as Array<[number, number]>) {
      expect(hull.some((p) => p[2]! * s > 23 && p[0]! >= a && p[0]! <= b)).toBe(true);
    }
    for (const u of [36, 86, 135]) expect(hull.some((p) => Math.abs(p[0]! - u) < 6)).toBe(false);
  });

  it("is 220 m over all, 102 m in the beam, and floats at 12 m", () => {
    expect(span(corners(all), 0)).toBeCloseTo(220, 0);
    expect(span(of("box"), 2)).toBeCloseTo(102, 1);
    expect(model.rig!.water!.draft).toBeCloseTo(12, 6);
    expect(shipDraftFrac(craneVesselSpec()) * max(corners(all), 1)).toBeCloseTo(12, 1);
  });

  it("has no overlapping faces and stays in the ship budget, near and far", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lodGlb)).toEqual([]);
    expect(model.triangleCount()).toBeLessThanOrEqual(25_000);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    // the distant model keeps the booms' height, the house to port and the funnel wall to starboard
    const far = tris(lodGlb);
    expect(max(corners(far), 1)).toBeGreaterThan(180);
    expect(max(corners(far.filter((t) => t.material === "house")), 2)).toBeLessThan(0);
    expect(max(corners(far.filter((t) => t.material === "red")), 0)).toBeCloseTo(135, 0);
  });
});
