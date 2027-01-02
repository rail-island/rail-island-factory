// The American truck's recognisable features: a long-nose Peterbilt 379 with a high-roof sleeper and a
// 53 ft dry van (generator/americanTruck.ts, generator/americanTruckCab.ts, docs/models/vehicles.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { americanTruck, americanTruckLod } from "../generator/americanTruck";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(americanTruck());

/** The material met first looking along axis `k` from its positive end (or, `s` -1, its negative) at (u, y), and where. */
function meet(k: 0 | 2, s: number, u: number, y: number): { material: string; at: number } {
  const o = k === 0 ? 2 : 0;
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
    if (Math.abs(den) < 1e-9) continue;
    const a = ((u - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / den;
    const b = ((q[o] - p[o]) * (y - p[1]) - (u - p[o]) * (q[1] - p[1])) / den;
    if (a < 0 || b < 0 || a + b > 1) continue;
    const at = s * (p[k] + (q[k] - p[k]) * a + (r[k] - p[k]) * b);
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const ahead = (z: number, y: number) => meet(0, 1, z, y);
const points = (mat: string) => all.filter((t) => t.material === mat).flatMap((t) => t.p);
/** The top of the painted body on the centre line at x. */
const crown = (x: number): number => Math.max(...points("paint").filter((p) => Math.abs(p[0] - x) < 0.3 && Math.abs(p[2]) < 0.3).map((p) => p[1]));

describe("the American truck", () => {
  it("has a tall narrow grille of eight bars in a thick chrome shell", () => {
    let bars = 0;
    for (let z = -0.5, was = ""; z <= 0.5; z += 0.004) { const now = ahead(z, 1.3).material; if (now === "chrome" && was === "mesh") bars++; was = now; }
    expect(bars).toBe(8);
    for (const z of [-0.57, 0.57]) expect(ahead(z, 1.3).material).toBe("chrome");
    expect(ahead(0.1, 1.82).material).toBe("chrome");
    expect(ahead(0.66, 1.4).material).not.toBe("chrome");
  });

  it("carries two square lamps and an indicator in a housing on each fender, over a bumper rounded at its ends", () => {
    for (const s of [-1, 1]) {
      for (const z of [0.765, 0.963]) expect(ahead(s * z, 1.15).material).toBe("lampHead");
      expect(ahead(s * 1.12, 1.15).material).toBe("lampAmber");
      expect(ahead(0.3, 0.6).at - ahead(s * 1.2, 0.6).at).toBeGreaterThan(0.08);
    }
    expect(ahead(0.3, 0.6).material).toBe("chrome");
  });

  it("has a split screen and a door with a large window and a quarter vent, a mirror out beside it", () => {
    for (const z of [-0.6, -0.1, 0.1, 0.6]) expect(ahead(z, 2.3).material).toBe("glass");
    expect(ahead(0, 2.3).material).not.toBe("glass");
    for (const s of [-1, 1]) {
      expect(meet(2, s, 6.12, 2.1).material).toBe("glass");
      expect(meet(2, s, 6.066, 2.1).material).toBe("chrome");
      expect(meet(2, s, 5.75, 2.3).material).toBe("glass");
      expect(ahead(s * 1.25, 2.2).material).toBe("chrome");
    }
  });

  it("rises in one curve from the cab's brow to the sleeper's tail, the stacks just over it", () => {
    const heights = [6.0, 5.2, 4.7, 4.2, 3.6].map(crown);
    for (let i = 1; i < heights.length; i++) expect(heights[i]!).toBeGreaterThan(heights[i - 1]!);
    expect(heights[0]!).toBeLessThan(3.2);
    expect(heights[4]!).toBeGreaterThan(3.75);
    const top = Math.max(...points("chrome").map((p) => p[1]));
    expect(top).toBeGreaterThan(3.85);
    expect(top).toBeLessThan(4.05);
  });

  it("covers the tandem with chrome guards that dip between the wheels, clear of the van", () => {
    const guard = points("chrome").filter((p) => p[0] > 0 && p[0] < 2.8 && p[1] > 0.9 && Math.abs(p[2]) > 0.5);
    const top = (x: number): number => Math.max(...guard.filter((p) => Math.abs(p[0] - x) < 0.12).map((p) => p[1]));
    for (const x of [0.7, 2.02]) {
      expect(top(x)).toBeGreaterThan(1.07);
      expect(top(x)).toBeLessThan(1.16);
    }
    expect(top(1.36)).toBeLessThan(1.02);
  });

  it("sets the wheels' dishes back in their rims", () => {
    // the drive wheel's disc between its hub and its rim lies deep behind the tyre's face
    for (const s of [-1, 1]) expect(meet(2, s, 0.7 + 0.18, 0.51).at).toBeLessThan(1.05);
  });

  it("turns about the king pin and stays in budget without flicker, near and far", () => {
    const [m, lod] = [americanTruck(), americanTruckLod()];
    for (const b of [m, lod]) {
      expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
      expect(b.rig!.sections!.map((s) => s.pivot)[1]).toEqual([1.05, 1.18, 0]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(200);
  });
});
