// The feeder container ship's recognisable features (generator/feederShip.ts, docs/models/world-ships-cargo.md): a
// narrow, mostly blank tower under a bridge deck of the ship's whole width, the stair trunk beside the engine casing,
// a wide flat transom with the name, port and IMO number, and the game's waterline.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { shipFeeder, shipFeederLod } from "../generator/feederShip";
import { collectTriangles, loadCommodities, parseGlb, type Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-ship-feeder-container";
const AFT = -139.1 / 2;
const model = shipFeeder();
const glb = model.toGlb(ID);
const lod = shipFeederLod();
const lodGlb = lod.toGlb(ID);
const { json, bin } = parseGlb(glb);
const all: Tri[] = collectTriangles(json, bin);
const of = (...mats: string[]): Tri[] => all.filter((t) => mats.includes(t.material));
const xs = (ts: Tri[], axis: 0 | 1 | 2): number[] => ts.flatMap((t) => t.p.map((p) => p[axis]!));
const area = (t: Tri): number => {
  const [a, b, c] = t.p;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
};

describe("the feeder container ship", () => {
  it("has a narrow tower under a bridge deck of the ship's whole width", () => {
    // the walls that rise from the poop to the bridge, against the bridge deck's own
    const tower = xs(of("house").filter((t) => t.p.some((p) => p[1] < 15) && t.p.some((p) => p[1] > 30)), 2);
    const bridge = xs(of("house").filter((t) => t.p.every((p) => p[1] > 30.5 && p[1] < 33.7)), 2);
    expect(Math.max(...tower) - Math.min(...tower)).toBeLessThan(18.5);
    expect(Math.max(...bridge) - Math.min(...bridge)).toBeGreaterThan(22.4);
  });

  it("keeps the tower's walls nearly blank and the bridge's glazed", () => {
    const below = of("glass").filter((t) => t.p.every((p) => p[1] > 19.5 && p[1] < 30.5 && p[0] < AFT + 15));
    const above = of("glass").filter((t) => t.p.every((p) => p[1] > 31.9 && p[1] < 33.5 && p[0] < AFT + 16));
    expect(below.length / 2).toBeLessThan(42);
    expect(below.every((t) => area(t) < 0.35)).toBe(true);
    expect(above.reduce((s, t) => s + area(t), 0)).toBeGreaterThan(20);
    // no window at all between the few columns of the port side
    expect(below.filter((t) => t.p.every((p) => p[2] < -7.85)).length / 2).toBeLessThanOrEqual(8);
  });

  it("has open platforms down the stair trunk beside the engine casing", () => {
    for (const y of [17.15, 19.8, 22.45, 25.15, 27.9]) {
      const deck = of("deck").filter((t) => t.p.every((p) => Math.abs(p[1] - y) < 0.01 && p[2] < -3.4 && p[2] > -5.8));
      expect(deck.length, `platform at ${y}`).toBeGreaterThan(0);
    }
  });

  it("carries the name, port and IMO number on a wide flat transom, centred and read from port", () => {
    const flat = of("hull").filter((t) => t.p.every((p) => Math.abs(p[0] - AFT) < 0.01));
    const z = xs(flat, 2);
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(22.4);
    const text = of("white").filter((t) => t.p.every((p) => p[0] < AFT - 0.02 && p[0] > AFT - 0.08));
    for (const [lo, hi, w] of [[12.6, 13.55, 8.6], [11.5, 12.25, 4.2], [10.8, 11.35, 4.1]] as const) {
      const row = xs(text.filter((t) => t.p.every((p) => p[1] > lo && p[1] < hi)), 2);
      expect(Math.max(...row) - Math.min(...row)).toBeCloseTo(w, 0);
      expect(Math.abs(Math.max(...row) + Math.min(...row))).toBeLessThan(0.6);
    }
    // the V stands at the port end: nothing at its foot where the word starts
    const name = text.filter((t) => t.p.every((p) => p[1] > 12.6));
    const foot = name.flatMap((t) => t.p).filter((p) => p[1] < 12.75).map((p) => p[2]);
    expect(Math.min(...foot) - Math.min(...xs(name, 2))).toBeGreaterThan(0.15);
  });

  it("floats at 8.8 m with the red paint up to the waterline", () => {
    expect(model.rig!.water!.draft).toBeCloseTo(8.8, 6);
    expect(Math.max(...xs(of("bottom").filter((t) => t.p.some((p) => Math.abs(p[2]) > 3)), 1))).toBeCloseTo(8.8, 1);
    expect(Math.max(...xs(all, 1))).toBeCloseTo(41.55, 1);
  });

  it("has no overlapping faces, near or far, whatever it carries", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lodGlb)).toEqual([]);
    const loads = loadCommodities(glb);
    expect(loads).toEqual(["goods", "steel", "lumber", "cement", "grain"]);
    for (const c of loads) {
      expect(findCoplanarOverlaps(glb, undefined, { loads: c }), c).toEqual([]);
      expect(findCoplanarOverlaps(lodGlb, undefined, { loads: c }), c).toEqual([]);
    }
  });

  it("stays in the ship budget, near and far", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(15_000);
    expect(model.triangleCount()).toBeGreaterThan(7_500);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
  });
});
