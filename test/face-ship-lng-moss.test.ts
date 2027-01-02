// The Moss LNG carrier's recognisable features (generator/lngMoss.ts, docs/models/world-ships-cargo.md): five plain
// sphere covers, the pipe rack over them, the manifold between the third and the fourth, and the slim white tower with
// few round ports under a bridge deck standing on webs.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { lngMossSpec, shipLngMoss, shipLngMossLod } from "../generator/lngMoss";

const ID = "proc-vehicle-ship-lng-moss";
const HALF = 285.3 / 2;
const model = shipLngMoss();
const lod = shipLngMossLod();
const tris = (bytes: Uint8Array): Tri[] => {
  const { json, bin } = parseGlb(bytes);
  return collectTriangles(json, bin);
};
const glb = model.toGlb(ID);
const lodGlb = lod.toGlb(ID);
const all = tris(glb);
const low = tris(lodGlb);
/** Corners in metres from the stern, over the keel and to starboard. */
const corners = (ts: Tri[]): number[][] => ts.flatMap((t) => t.p.map((p) => [p[0] + HALF, p[1], p[2]]));
const of = (...mats: string[]): Tri[] => all.filter((t) => mats.includes(t.material!));
const max = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);
const min = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);
const COVERS = [68, 107.7, 147, 187.5, 225.7];

describe("the Moss LNG carrier", () => {
  it("has five equal plain covers, their crowns under the pipe rack, without a skirt or a walkway round them", () => {
    const tank = corners(of("tank"));
    for (const c of COVERS) {
      const own = tank.filter((p) => Math.abs(p[0]! - c) < 18.3 && Math.hypot(p[0]! - c, p[2]!) < 18.3);
      expect(max(own, 1)).toBeCloseTo(39.65, 2);
      // every corner lies on one sphere, down to the deck
      for (const p of own) expect(Math.hypot(p[0]! - c, p[1]! - 21.4, p[2]!)).toBeCloseTo(18.25, 2);
      expect(min(own, 1)).toBeLessThan(25);
    }
    const line = corners(of("line")).filter((p) => p[1]! > 39 && p[1]! < 40.1);
    expect(max(line, 0) - min(line, 0)).toBeGreaterThan(180);
    expect(min(line.filter((p) => p[0]! > 60 && p[0]! < 62), 2)).toBe(Infinity);
    for (const c of COVERS) expect(max(corners(of("vent")).filter((p) => Math.abs(p[0]! - c) < 8), 1)).toBeGreaterThan(45.9);
  });

  it("has a slim upright tower with few small round ports, windows in a band only at the bridge", () => {
    const walls = corners(of("house")).filter((p) => p[0]! > 34.2 && p[0]! < 46.2 && p[1]! > 32 && p[1]! < 40.8 && Math.abs(p[2]!) < 13.61);
    expect(max(walls, 2)).toBeCloseTo(13.6, 2);
    expect(min(walls, 0)).toBeCloseTo(34.3, 2);
    expect(max(walls, 0)).toBeCloseTo(46.1, 2);
    const front = corners(of("glass")).filter((p) => p[0]! > 46.1 && p[1]! < 44);
    // a port is four triangles: under two dozen on the whole front, none wider than 0.6 m
    expect(front.length / 12).toBeGreaterThan(10);
    expect(front.length / 12).toBeLessThan(24);
    const wing = corners(of("house")).filter((p) => p[1]! > 44.2 && p[1]! < 46.3);
    expect(max(wing, 2)).toBeCloseTo(21.95, 2);
    expect(min(wing, 2)).toBeCloseTo(-21.95, 2);
    // the open storey under the bridge deck: nothing on the centre line at the front between the roof and the deck
    const mid = of("house").filter((t) => t.p.every((p) => p[0] + HALF > 45.5 && p[1] > 41 && p[1] < 44.2 && Math.abs(p[2]) < 3));
    expect(mid).toEqual([]);
  });

  it("has its manifold on both sides between the third and the fourth cover, flanges over the side, the crane tower to starboard", () => {
    for (const s of [1, -1]) {
      const flanges = corners(of("steel", "vent")).filter((p) => p[0]! > 155 && p[0]! < 181 && p[1]! > 29 && p[1]! < 32 && p[2]! * s > 18);
      expect(max(flanges, 0) - min(flanges, 0), `side ${s}`).toBeGreaterThan(14);
      expect(max(flanges.map((p) => [0, 0, p[2]! * s]), 2)).toBeGreaterThan(20.5);
    }
    expect(max(corners(of("red")).filter((p) => p[0]! > 163 && p[0]! < 171 && p[2]! > 8), 1)).toBeGreaterThan(37.5);
    // the pipe gallery along the deck runs on that side only
    const gallery = corners(of("line")).filter((p) => p[1]! > 27.5 && p[1]! < 29.5 && Math.abs(p[2]!) > 19 && p[0]! < 150);
    expect(min(gallery, 2)).toBeGreaterThan(19);
  });

  it("has a raked stem and transom, the mast to port of the centre line and its top at 57.8 m", () => {
    const hull = corners(of("hull"));
    expect(max(hull.filter((p) => p[1]! < 11.6), 0)).toBeCloseTo(278.7, 1);
    expect(max(hull, 0)).toBeCloseTo(285.3, 2);
    expect(min(hull.filter((p) => p[1]! < 11.6), 0)).toBeCloseTo(4.2, 1);
    expect(min(hull, 0)).toBeCloseTo(0, 2);
    expect(max(corners(all), 1)).toBeCloseTo(57.8, 2);
    expect(max(corners(of("mast")).filter((p) => p[1]! > 57), 2)).toBeLessThan(0);
    expect(lngMossSpec().hull!.draft).toBe(11.5);
    expect(model.rig?.water?.churn.filter((c) => c.kind === "screw")).toHaveLength(1);
  });

  it("carries no lettering: the white paint on the hull is draught marks, tug marks and the bulb's sign", () => {
    const marks = of("white").filter((t) => t.p.every((p) => p[1] < 22.1));
    expect(marks.length).toBeGreaterThan(0);
    for (const t of marks) expect(max(corners([t]), 0) - min(corners([t]), 0)).toBeLessThan(1.6);
    // none on the transom, where the name and the port stand
    expect(corners(marks).filter((p) => p[0]! < 5)).toEqual([]);
  });

  it("keeps within the budget, without overlaps, and shows the covers, the tower and the funnel from afar", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(25_000);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lodGlb)).toEqual([]);
    for (const mat of ["bottom", "hull", "deck", "tank", "house", "funnel"]) expect(low.some((t) => t.material === mat), mat).toBe(true);
    expect(max(corners(low), 0) - min(corners(low), 0)).toBeCloseTo(285.3, 2);
    expect(max(corners(low.filter((t) => t.material === "house")), 1)).toBeGreaterThan(44);
  });
});
