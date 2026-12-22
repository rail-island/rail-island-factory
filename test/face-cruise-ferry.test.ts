// The cruise ferry's recognisable features (generator/cruiseFerry.ts, docs/models/ships.md): one raked front under a
// full-width bridge, a block that keeps its height to the stern, grouped saloon windows, and the game's waterline.
import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { cruiseFerry, cruiseFerryLod } from "../generator/ships";

const tris = (glb: Uint8Array): Tri[] => {
  const { json, bin } = parseGlb(glb);
  return collectTriangles(json, bin);
};
const model = cruiseFerry();
const all = tris(model.toGlb("proc-vehicle-cruise-ferry"));
const of = (mat: string): Tri[] => all.filter((t) => t.material === mat);

/** The foremost point of the white paint on the centreline plane's strip |z| < 3 between two heights. */
const front = (y0: number, y1: number): number =>
  Math.max(...of("whitePaint").filter((t) => t.p.every((p) => p[1] >= y0 - 0.01 && p[1] <= y1 + 0.01) && t.p.some((p) => Math.abs(p[2]) < 3)).map((t) => Math.max(...t.p.map((p) => p[0]))));

describe("the cruise ferry", () => {
  it("has one raked front, not terraces", () => {
    // each deck starts within a metre of where the one below ends on the same rake
    const x = [front(20.9, 24), front(24, 26.6), front(26.6, 29.8)];
    for (let i = 1; i < x.length; i++) {
      expect(x[i - 1]! - x[i]!).toBeGreaterThan(1.5);
      expect(x[i - 1]! - x[i]!).toBeLessThan(3.5);
    }
  });

  it("carries the bridge across the ship's whole width, and the white block to the stern", () => {
    const wide = all.filter((t) => t.p.some((p) => Math.abs(p[2]) > 12));
    expect(wide.every((t) => t.p.some((p) => p[0] > 46 && p[1] > 31) || t.p.every((p) => p[1] > 24))).toBe(true);
    const side = of("whitePaint").filter((t) => t.p.some((p) => p[0] < -75.5 && p[1] > 23.9));
    expect(side.length).toBeGreaterThan(0);
  });

  it("groups its saloon windows and keeps the cabins' small", () => {
    const area = (t: Tri): number => {
      const [a, b, c] = t.p;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      return Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!);
    };
    const side = of("glassDark").filter((t) => t.p.every((p) => p[2] > 11.7 && p[1] < 24));
    const groups = side.filter((t) => area(t) > 3).length / 2;
    const single = side.filter((t) => area(t) < 0.8).length / 2;
    expect(groups).toBe(24 + 13);
    expect(single).toBeGreaterThan(80);
  });

  it("floats on its white line and keeps the old model's draught", () => {
    const draft = model.rig!.water!.draft;
    expect(draft).toBeGreaterThan(7.6);
    expect(draft).toBeLessThan(8.1);
    expect(Math.max(...of("bootBlue").flatMap((t) => t.p.map((p) => p[1])))).toBeCloseTo(7.6, 3);
  });

  it("stays in the ship budget, near and far", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(25_000);
    expect(cruiseFerryLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
