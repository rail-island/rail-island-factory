// The harbour tug's recognisable features (generator/harbourTug.ts, docs/models/world-ships-cargo.md): a wheelhouse of eight
// walls with panes leaning out all round, a rounded stern with a roller let into its bulwark, a tall mast with monitors and
// radars, bent exhausts, the bow's fenders, three whole paint schemes, no lettering, and the game's waterline.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { harbourTugSpec, shipHarbourTug, shipHarbourTugLod } from "../generator/harbourTug";
import { shipDraftFrac } from "../generator/hullKit";

const ID = "proc-vehicle-ship-harbour-tug";
const LIVERIES = ["red", "black", "green"];
const model = shipHarbourTug();
const glb = model.toGlb(ID);
const lod = shipHarbourTugLod();
const lodGlb = lod.toGlb(ID);
const tris = (bytes: typeof glb): Tri[] => {
  const { json, bin } = parseGlb(bytes);
  return collectTriangles(json, bin);
};
const all = tris(glb);
/** Corners of the triangles, metres from the stern fenders, over the keel and to starboard. */
const corners = (ts: Tri[]): number[][] => ts.flatMap((t) => t.p.map((p) => [p[0] + 16.875, p[1], p[2]]));
const of = (...mats: string[]): Tri[] => all.filter((t) => mats.includes(t.material));
const max = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);
const min = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);

describe("the harbour tug", () => {
  it("has a wheelhouse of eight walls, every pane leaning outwards and as tall as a man", () => {
    const panes = of("glass").filter((t) => t.p.every((p) => p[1] > 11.6 && p[1] < 13.5));
    const facing = new Set<number>();
    for (const t of panes) {
      const n = t.n[0];
      expect(n[1]).toBeLessThan(-0.05);
      facing.add(Math.round(Math.atan2(n[2], n[0]) / (Math.PI / 4)) & 7);
    }
    expect(facing.size).toBe(8);
    expect(max(corners(panes), 1) - min(corners(panes), 1)).toBeGreaterThan(1.5);
  });

  it("has roof lights over the panes on every side", () => {
    const lights = of("glass").filter((t) => t.p.every((p) => p[1] > 13.6));
    expect(lights.length).toBeGreaterThan(15);
    for (const t of lights) expect(t.n[0][1]).toBeGreaterThan(0.3);
  });

  it("ends in rounded stern fenders with a roller between them, the bulwark falling to it", () => {
    const stern = corners(of("rubber")).filter((p) => p[0]! < 3.5 && p[1]! > 5.3 && p[1]! < 6.9);
    const reach = (z0: number, z1: number): number => min(stern.filter((p) => Math.abs(p[2]!) >= z0 && Math.abs(p[2]!) < z1), 0);
    expect(reach(2.5, 3.5)).toBeLessThan(0.05);
    expect(reach(4.7, 5.2)).toBeGreaterThan(0.35);
    expect(reach(6, 6.3)).toBeGreaterThan(1.4);
    const roller = corners(of("roller"));
    expect(max(roller, 2) - min(roller, 2)).toBeCloseTo(3.96, 2);
    // nothing of the bulwark stands across the roller
    expect(corners(of("hull")).filter((p) => p[0]! < 2 && p[1]! > 7.1 && Math.abs(p[2]!) < 1.9)).toEqual([]);
    const wall = corners(of("hull")).filter((p) => p[0]! < 3.3 && p[1]! > 7.1);
    expect(max(wall.filter((p) => Math.abs(p[2]!) < 2.4), 1)).toBeLessThan(7.3);
    expect(max(wall.filter((p) => Math.abs(p[2]!) > 5.5), 1)).toBeGreaterThan(8);
  });

  it("wears a round fender over ribbed blocks at the bow, and leaning ones down each side", () => {
    const bow = corners(of("rubber")).filter((p) => p[0]! > 32);
    expect(max(bow, 0)).toBeCloseTo(33.2, 1);
    expect(min(bow, 1)).toBeCloseTo(6.94, 1);
    expect(max(bow, 1)).toBeGreaterThan(9.9);
    expect(min(bow, 2)).toBeCloseTo(-max(bow, 2), 1);
  });

  it("has a tall mast with two monitors halfway up, two on the roof, two scanners and bent exhausts", () => {
    const pipe = corners(of("pipe"));
    for (const s of [1, -1]) {
      expect(pipe.some((p) => p[1]! > 19 && p[2]! * s > 0.9)).toBe(true);
      expect(pipe.some((p) => p[1]! > 15.2 && p[1]! < 16 && p[2]! * s > 2)).toBe(true);
      const ex = corners(of("exhaust")).filter((p) => p[2]! * s > 3.8);
      expect(max(ex, 1)).toBeGreaterThan(15);
      expect(min(ex.filter((p) => p[1]! > 14.9), 0)).toBeLessThan(min(ex.filter((p) => p[1]! < 11.6 && p[0]! > 17.7), 0) - 0.15);
    }
    const heights = new Set(corners(of("radar")).map((p) => (p[1]! > 19 ? "upper" : "lower")));
    expect(heights.size).toBe(2);
    expect(max(corners(of("mast")), 1)).toBeCloseTo(24.1, 2);
  });

  it("paints hull, house, casings, roof edge and mast as one scheme a livery, on the same triangles", () => {
    const schemes = LIVERIES.map((livery) => harbourTugSpec({ livery }).livery as Record<string, unknown>);
    for (const k of ["hull", "deck", "gear", "mast", "eaves"]) expect(new Set(schemes.map((s) => JSON.stringify(s[k]))).size, k).toBe(3);
    expect(schemes[0]!.house).toBe(schemes[0]!.hull);
    expect(schemes[2]!.casing).toBe(schemes[2]!.hull);
    for (const livery of LIVERIES) expect(shipHarbourTug({ livery }).triangleCount()).toBe(model.triangleCount());
  });

  it("carries no lettering: no light paint lies on the hull's sides or the casings", () => {
    const light = all.filter((t) => Math.min(...t.color) > 0.35 && t.material !== "strap" && t.material !== "rope");
    const flat = light.filter((t) => Math.abs(t.n[0][2]) > 0.8 && t.p.every((p) => p[1] < 9 && Math.abs(p[2]) > 5.6));
    expect(flat).toEqual([]);
  });

  it("floats at 5.3 m, the red paint a hand over the water, its drives on y = 0", () => {
    expect(model.rig!.water!.draft).toBeCloseTo(5.3, 6);
    expect(model.rig!.water!.churn).toHaveLength(2);
    expect(max(corners(of("bottom")).filter((p) => Math.abs(p[2]!) > 0.1 && p[0]! < 30), 1)).toBeCloseTo(5.3, 3);
    expect(max(corners(of("boot")).filter((p) => p[0]! < 30), 1)).toBeCloseTo(5.75, 3);
    expect(min(corners(all), 1)).toBeCloseTo(0, 6);
    expect(shipDraftFrac(harbourTugSpec())).toBeCloseTo(5.3 / 24.1, 4);
  });

  it("has no overlapping faces and stays in the ship budget, near and far", () => {
    for (const livery of LIVERIES) {
      expect(findCoplanarOverlaps(shipHarbourTug({ livery }).toGlb(ID)), livery).toEqual([]);
      expect(findCoplanarOverlaps(shipHarbourTugLod({ livery }).toGlb(ID)), livery).toEqual([]);
    }
    expect(model.triangleCount()).toBeLessThanOrEqual(15_000);
    expect(model.triangleCount()).toBeGreaterThan(9_000);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    const far = corners(tris(lodGlb));
    expect(max(far, 1)).toBeCloseTo(24.1, 1);
    expect(max(far, 0) - min(far, 0)).toBeGreaterThan(31);
  });
});
