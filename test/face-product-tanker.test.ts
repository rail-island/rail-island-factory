// The product tanker's recognisable features (generator/productTanker.ts, docs/models/world-ships-cargo.md): the
// upright stem under a flared bow with its anchor bolsters, the white house with few small windows under a
// wheelhouse between long open wings, the tall funnel, the masts, the piped deck, and the game's waterline.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { PRODUCT_PARAMS, shipProductTanker, shipProductTankerLod } from "../generator/productTanker";

/** The bridge deck. */
const BRIDGE = 31.1;
const ID = "proc-vehicle-ship-product-tanker";
const model = shipProductTanker();
const glb = model.toGlb(ID);
const lod = shipProductTankerLod();
const lodGlb = lod.toGlb(ID);
const tris = (bytes: typeof glb): Tri[] => {
  const { json, bin } = parseGlb(bytes);
  return collectTriangles(json, bin);
};
const all = tris(glb);
/** Corners of the materials' triangles, metres from the stern, over the keel and to starboard. */
const corners = (ts: Tri[]): number[][] => ts.flatMap((t) => t.p.map((p) => [p[0] + 91.5, p[1], p[2]]));
const of = (...mats: string[]): Tri[] => all.filter((t) => mats.includes(t.material));
const max = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.max(a, p[k]!), -Infinity);
const min = (ps: number[][], k: number): number => ps.reduce((a, p) => Math.min(a, p[k]!), Infinity);

describe("the product tanker", () => {
  it("has an upright stem to the knuckle and a flared bow 8 m ahead of it, without a step in the deck", () => {
    const hull = corners(of("hull")).filter((p) => p[0]! > 120);
    expect(max(hull.filter((p) => p[1]! < 15.9 && Math.abs(p[2]!) < 0.5), 0)).toBeCloseTo(175, 1);
    expect(max(hull, 0)).toBeCloseTo(183, 2);
    // the topsides' width at u 170 grows by metres from the waterline to the deck
    const at = (lo: number, hi: number): number => max(hull.filter((p) => Math.abs(p[0]! - 170.5) < 0.05 && p[1]! > lo && p[1]! < hi), 2);
    expect(at(20.3, 20.8) - at(11.9, 12.1)).toBeGreaterThan(1.8);
    const deck = corners(of("deck")).filter((p) => p[0]! > 100 && p[1]! < 21.3).sort((a, b) => a[0]! - b[0]!);
    deck.slice(1).forEach((p, i) => expect(p[1]! - deck[i]![1]!).toBeLessThan(0.6));
  });

  it("has a house front with few small windows, and open bridge wings to the ship's side", () => {
    const front = of("glass").filter((t) => t.p.every((p) => p[0] + 91.5 > 34.4 && p[1] < BRIDGE));
    expect(front.length / 2).toBe(20);
    const wings = corners(of("house")).filter((p) => p[1]! > 29 && p[0]! > 30.9 && p[0]! < 34.6);
    expect(max(wings, 2)).toBeCloseTo(16.1, 1);
    expect(min(wings, 2)).toBeCloseTo(-16.1, 1);
    // the wheelhouse stands well inside them
    expect(max(corners(of("glass")).filter((p) => p[1]! > BRIDGE + 0.8 && p[1]! < 34.2), 2)).toBeLessThan(7.7);
  });

  it("has a tall funnel with louvres and two uptakes, and masts at both ends", () => {
    expect(max(corners(of("cap")), 1)).toBeCloseTo(38, 1);
    expect(max(corners(of("black")).filter((p) => p[0]! < 20), 1)).toBeGreaterThan(40.3);
    expect(max(corners(all), 1)).toBeCloseTo(47.4, 2);
    expect(max(corners(of("foremast")), 1)).toBeCloseTo(34.4, 1);
  });

  it("carries its cargo lines along the deck and across to a manifold on each side", () => {
    const pipes = corners(of("pipe"));
    expect(max(pipes, 0) - min(pipes, 0)).toBeGreaterThan(115);
    expect(max(pipes, 2)).toBeGreaterThan(14);
    expect(min(pipes, 2)).toBeLessThan(-14);
  });

  it("carries no lettering: the white paint on the hull is draught marks and upright tug marks", () => {
    const marks = corners(of("white").filter((t) => t.p.every((p) => p[1] < 17)));
    expect(marks.length).toBeGreaterThan(0);
    for (const t of of("white").filter((q) => q.p.every((p) => p[1] < 17))) {
      expect(max(corners([t]), 0) - min(corners([t]), 0)).toBeLessThan(0.3);
    }
    expect(corners(of("white", "red", "blue")).filter((p) => p[0]! < 1)).toEqual([]);
  });

  it("floats at 12 m with the bottom paint up to the waterline", () => {
    expect(model.rig!.water!.draft).toBeCloseTo(12, 6);
    expect(max(corners(of("bottom")), 1)).toBeCloseTo(12, 3);
  });

  it("has no overlapping faces and stays in the ship budget, near and far, in every livery", () => {
    for (const v of PRODUCT_PARAMS[0]!.values) {
      const m = shipProductTanker({ livery: v.value });
      expect(m.triangleCount(), String(v.value)).toBe(model.triangleCount());
    }
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lodGlb)).toEqual([]);
    expect(model.triangleCount()).toBeLessThanOrEqual(25_000);
    expect(model.triangleCount()).toBeGreaterThan(12_500);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    // the distant model keeps the house, the wings and the mast
    const far = corners(tris(lodGlb));
    expect(max(far, 1)).toBeCloseTo(47.4, 1);
    expect(max(far.filter((p) => p[1]! > 29), 2)).toBeCloseTo(16.1, 0);
  });
});
