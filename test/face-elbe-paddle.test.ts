// The Elbe paddle steamer's recognisable features (generator/elbePaddle.ts, docs/models/world-ships-passenger.md):
// tall paddle boxes standing outboard over open wheels, a row of large hull windows fore and aft of them, two full
// decks under an awning, a funnel well above it, and no lettering.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { shipElbePaddle, shipElbePaddleLod } from "../generator/elbePaddle";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-ship-elbe-paddle";
const AFT = -68.7 / 2;
const model = shipElbePaddle();
const glb = model.toGlb(ID);
const lod = shipElbePaddleLod();
const { json, bin } = parseGlb(glb);
const all: Tri[] = collectTriangles(json, bin);
const of = (...mats: string[]): Tri[] => all.filter((t) => mats.includes(t.material));
const xs = (ts: Tri[], axis: 0 | 1 | 2): number[] => ts.flatMap((t) => t.p.map((p) => p[axis]!));
const inside = (ts: Tri[], u0: number, u1: number, y0: number, y1: number): Tri[] =>
  ts.filter((t) => t.p.every((p) => p[0] - AFT > u0 && p[0] - AFT < u1 && p[1] > y0 && p[1] < y1));

describe("the Elbe paddle steamer", () => {
  it("has tall paddle boxes standing 3 m outboard, their outer walls facing out", () => {
    for (const side of [1, -1]) {
      const wall = of("house").filter((t) => t.p.every((p) => Math.abs(p[2] - side * 6.45) < 1e-3));
      expect(Math.max(...xs(wall, 0)) - Math.min(...xs(wall, 0))).toBeCloseTo(10, 1);
      expect(Math.max(...xs(wall, 1)) - Math.min(...xs(wall, 1))).toBeGreaterThan(1.8);
      for (const t of wall) {
        const [a, b, c] = t.p;
        const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        expect(Math.sign(nz)).toBe(side);
      }
    }
  });

  it("carries the fan grille on the boxes and shows the wheels under them", () => {
    const fan = of("fanback");
    expect(Math.max(...xs(fan, 0)) - Math.min(...xs(fan, 0))).toBeGreaterThan(2.4);
    expect(Math.max(...xs(fan, 1)) - Math.min(...xs(fan, 1))).toBeGreaterThan(1);
    expect(Math.min(...xs(of("red"), 1))).toBeCloseTo(0.5, 1);
    expect(model.animations().find((a) => a.name === "rolling")!.tracks.map((t) => t.node)).toEqual(["paddle-wheel-0", "paddle-wheel-1"]);
  });

  it("has a row of large windows in the hull fore and aft of the boxes", () => {
    // each window is a six-triangle arched pane, about 0.87 m wide
    const row = (u0: number, u1: number): number => inside(of("glass"), u0, u1, 1.45, 2.45).filter((t) => t.p.every((p) => p[2] > 0) && Math.max(...t.p.map((p) => p[0])) - Math.min(...t.p.map((p) => p[0])) > 0.6).length;
    expect(row(11.5, 29.5)).toBeGreaterThanOrEqual(10);
    expect(row(46.5, 62)).toBeGreaterThanOrEqual(9);
  });

  it("stands two decks high under its awning, the funnel well above it", () => {
    const awning = xs(of("awning"), 1);
    expect(Math.max(...awning)).toBeCloseTo(7.27, 2);
    expect(Math.min(...awning)).toBeGreaterThan(6.5);
    expect(Math.max(...xs(all, 1))).toBeCloseTo(11.55, 2);
    expect(Math.max(...xs(all, 1)) - Math.max(...awning)).toBeGreaterThan(4);
  });

  it("carries one boat, to starboard, and is otherwise 12.9 m wide", () => {
    const cover = inside(of("paint"), 23, 29, 2.9, 3.4);
    expect(cover.length).toBeGreaterThan(0);
    expect(cover.every((t) => t.p.every((p) => p[2] > 3.4))).toBe(true);
    const z = xs(all, 2);
    expect(Math.max(...z)).toBeCloseTo(6.55, 1);
    expect(Math.min(...z)).toBeCloseTo(-Math.max(...z), 4);
  });

  it("floats at 1 m, stays in its budget and has no overlapping faces, near or far", () => {
    expect(model.rig!.water!.draft).toBeCloseTo(1, 6);
    expect(model.triangleCount()).toBeLessThanOrEqual(15_000);
    expect(model.triangleCount()).toBeGreaterThan(7_500);
    expect(lod.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lod.toGlb(ID))).toEqual([]);
  });
});
