// The Ford Transit Mk1's recognisable features (generator/fordTransitMk1.ts, generator/fordTransitMk1Skin.ts,
// docs/models/world-trucks.md): the 1965 petrol van's bonnet and face, its leaning sides, its rear doors.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { fordTransitMk1, fordTransitMk1Lod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const van = (() => { const { json, bin } = parseGlb(fordTransitMk1().toGlb("t")); return collectTriangles(json, bin, {}); })();
/** x of the bonnet's edge; u is metres back from it. */
const X0 = 4.43 / 2 - 0.06;

/** What is met first at (a, b), the two axes left in x, y, z order, looking along axis `n` from its positive (dir 1) or negative end. */
function first(n: 0 | 1 | 2, a: number, b: number, dir: 1 | -1 = 1): { material: string; at: number } {
  const [i, j] = n === 0 ? [1, 2] : n === 1 ? [0, 2] : [0, 1];
  let best = { material: "", at: -Infinity * dir };
  for (const t of van) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v;
    if ((at - best.at) * dir > 0) best = { material: t.material, at };
  }
  return best;
}
const top = (u: number, z: number): number => first(1, X0 - u, z).at;
const side = (u: number, y: number, d: 1 | -1) => first(2, X0 - u, y, d);

describe("the Ford Transit Mk1", () => {
  it("has a gently rounded bonnet lying between raised wing tops", () => {
    // near level behind a rounded edge: once one steep wedge
    expect(top(0.5, 0.05) - top(0.2, 0.05)).toBeLessThan(0.12);
    expect(top(0.07, 0.05) - top(0.03, 0.05)).toBeGreaterThan(0.03);
    for (const d of [-1, 1]) {
      expect(top(0.2, d * 0.83)).toBeGreaterThan(top(0.2, d * 0.64) + 0.05);
      expect(top(0.12, d * 0.83)).toBeGreaterThan(top(0.12, d * 0.05) + 0.05);
    }
  });

  it("wears FORD in the black panel over five rows of six slots, lamps at the corners", () => {
    const ahead = (z: number, y: number) => first(0, y, z).material;
    const count = (v: readonly boolean[]) => v.filter((c, i) => c && !v[i - 1]).length;
    const across = Array.from({ length: 700 }, (_, i) => ahead(-0.7 + i * 0.002, 0.7345) === "grille");
    expect(count(across)).toBe(6);
    const down = Array.from({ length: 220 }, (_, i) => ahead(0.11, 0.56 + i * 0.001) === "grille");
    expect(count(down)).toBe(5);
    // F, O (two), R and D (two) at half height
    const letters = Array.from({ length: 500 }, (_, i) => ahead(-0.5 + i * 0.002, 0.836) === "chrome");
    expect(count(letters)).toBeGreaterThanOrEqual(6);
    for (const d of [-1, 1]) {
      expect(ahead(d * 0.822, 0.988)).toBe("lampHead");
      expect(ahead(d * 0.822, 0.64)).toBe("lampAmber");
      expect(ahead(d * 0.63, 1.03)).toBe("cab");
    }
  });

  it("leans in above the waist's shoulder and rounds into the roof", () => {
    for (const d of [-1, 1] as const) {
      const w = (y: number): number => Math.abs(side(3.2, y, d).at);
      expect(w(1.29) - w(1.34)).toBeGreaterThan(0.03);
      expect(w(1.0) - w(1.7)).toBeGreaterThan(0.12);
      expect(w(1.0) - w(1.06)).toBeGreaterThan(0.006);
      expect(top(3, d * 0.7)).toBeLessThan(top(3, 0) - 0.06);
      // the sliding door stands proud of the side behind it, no load door behind that
      expect(Math.abs(side(1.86, 1.15, d).at) - Math.abs(side(1.92, 1.15, d).at)).toBeGreaterThan(0.012);
      expect(side(1.6, 1.55, d).material).toBe("glass");
      expect(side(2.6, 1.55, d).material).toBe("cab");
    }
  });

  it("has short rear windows with rounded corners, well above the handle", () => {
    const back = (z: number, y: number) => first(0, y, z, -1).material;
    for (const d of [-1, 1]) {
      expect(back(d * 0.33, 1.55)).toBe("glass");
      expect(back(d * 0.33, 1.3)).toBe("cab");
      expect(back(d * 0.095, 1.365)).not.toBe("glass");
      expect(back(d * 0.66, 1.55)).toBe("cab");
      expect(back(d * 0.8, 0.8)).toBe("lampTail");
      expect(back(d * 0.8, 1.02)).toBe("lampAmber");
    }
    expect(back(0.05, 1.156)).toBe("chrome");
    // single rear wheels: nothing inboard of the one tyre
    const tyre = van.filter((t) => t.material === "rubber" && t.p.every((p) => p[0] < -0.8)).flatMap((t) => t.p.map((p) => Math.abs(p[2])));
    expect(Math.min(...tyre)).toBeGreaterThan(0.68);
  });

  it("stays closed, in budget and without flicker, near and far", () => {
    const [m, lod] = [fordTransitMk1(), fordTransitMk1Lod()];
    for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
    const near = van.map((t) => t.p as Tri);
    for (const d of [[0, 0.4, 1], [0.6, 0.6, -1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[]) {
      expect(insideSeen(near, d, 0.06).filter((p) => p[1] > 0.8), d.join()).toEqual([]);
    }
  });
});
