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

/** Whether paint `mat` lies in the flat side plane |z| = 11.7 of side s behind (x, y). */
const plated = (mat: string, s: number): ((x: number, y: number) => boolean) => {
  const flat = of(mat).filter((t) => t.p.every((p) => Math.abs(p[2] * s - 11.7) < 0.002));
  return (x, y) => flat.some((t) => {
    const d = t.p.map((a, i) => {
      const b = t.p[(i + 1) % 3]!;
      return ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1], 1e-9);
    });
    return d.every((v) => v > -0.002) || d.every((v) => v < 0.002);
  });
};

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

  it("carries its line's name flat on both red sides, and reads from the V on each", () => {
    for (const s of [1, -1]) {
      const name = of("whitePaint").filter((t) => t.p.every((p) => p[2] * s > 11.72 && p[2] * s < 11.76 && p[1] > 8.5 && p[1] < 15));
      const pts = name.flatMap((t) => t.p);
      const [lo, hi] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
      expect(lo).toBeCloseTo(-60.6, 0);
      expect(hi).toBeCloseTo(-13.6, 0);
      const behind = plated("hullRed", s);
      expect(pts.filter((p) => !behind(p[0], p[1]))).toEqual([]);
      // the capitals are the photograph's, not one-weight strokes: half way up, the V's first stroke is the thick one
      const vEnd = s > 0 ? lo : hi;
      const cuts = name.flatMap((t) => {
        const xs = t.p.flatMap((a, i) => {
          const b = t.p[(i + 1) % 3]!;
          return (a[1] - 11.85) * (b[1] - 11.85) < 0 ? [a[0] + ((b[0] - a[0]) * (11.85 - a[1])) / (b[1] - a[1])] : [];
        }).map((x) => (x - vEnd) * s);
        return xs.length === 2 && Math.max(...xs) < 5.2 ? [[Math.min(...xs), Math.max(...xs)] as const] : [];
      });
      const stroke = (from: number, to: number): number => {
        const c = cuts.filter(([a, b]) => (a + b) / 2 > from && (a + b) / 2 < to);
        return Math.max(...c.map((q) => q[1])) - Math.min(...c.map((q) => q[0]));
      };
      expect(stroke(0, 2.9)).toBeGreaterThan(1.4 * stroke(2.9, 5.2));
      // the V stands on its point: nothing at the foot where the word starts; the last E has its foot at the end
      const foot = pts.filter((p) => p[1] < 9.6).map((p) => p[0]);
      const [start, end] = s > 0 ? [lo, hi] : [hi, lo];
      expect(Math.min(...foot.map((x) => Math.abs(x - start)))).toBeGreaterThan(1.2);
      expect(Math.min(...foot.map((x) => Math.abs(x - end)))).toBeLessThan(1);
    }
  });

  it("carries its own name on the white side, on the flat of the plating", () => {
    for (const s of [1, -1]) {
      const pts = of("blackTrim").filter((t) => t.p.every((p) => p[2] * s > 11.72 && p[2] * s < 11.76 && p[1] > 18.9 && p[1] < 20.5)).flatMap((t) => t.p);
      const xs = pts.map((p) => p[0]);
      expect(Math.min(...xs)).toBeGreaterThan(48);
      const behind = plated("whitePaint", s);
      expect(pts.filter((p) => !behind(p[0], p[1]))).toEqual([]);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(6.5);
    }
  });

  it("stays in the ship budget, near and far", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(25_000);
    expect(cruiseFerryLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
