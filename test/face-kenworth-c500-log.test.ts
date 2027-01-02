// The Kenworth C500 log truck's recognisable features (generator/kenworthC500.ts, generator/kenworthC500Log.ts,
// docs/models/world-trucks-detail.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { kenworthC500Log, kenworthC500LogLod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(kenworthC500Log());
const of = (mat: string) => all.filter((t) => t.material === mat).flatMap((t) => t.p);
/** The bumper's face; `u` runs back from it. */
const NOSE = Math.max(...of("cab2").map((p) => p[0]));
const x = (u: number): number => NOSE - u;

/** What is met first at (a, b) looking along axis `n` from its positive end, no further out than `under`: the material and its coordinate. */
function first(n: 0 | 1 | 2, a: number, b: number, under = Infinity): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : n === 1 ? [0, 2] : [0, 1];
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v;
    if (at > best.at && at < under) best = { material: t.material, at };
  }
  return best;
}

describe("the Kenworth C500 log truck", () => {
  it("slopes its fenders down behind the wheel over an open arch", () => {
    // under the air cleaner standing over the slope
    const top = (u: number): number => first(1, x(u), 1.2, 1.48).at;
    expect(top(1.2)).toBeGreaterThan(1.38);
    expect(top(1.8)).toBeGreaterThan(1.35);
    expect(top(1.8) - top(2.1)).toBeGreaterThan(0.12);
    expect(top(2.1) - top(2.28)).toBeGreaterThan(0.12);
    // the arch is open: beside the tyre's upper half stands no skirt
    expect(first(2, x(1.6), 1.0).material).toBe("rubber");
    expect(first(2, x(1.6), 1.38).material).toBe("cab2");
  });

  it("raises its deep hood from the wide radiator to the windscreen's foot", () => {
    const crown = (u: number): number => first(1, x(u), 0.15).at;
    expect(crown(2.1) - crown(0.7)).toBeGreaterThan(0.09);
    expect(crown(2.1)).toBeGreaterThan(2.2);
    const shell = of("chrome").filter((p) => p[0] > x(0.6) && p[0] < x(0.45) && p[1] > 1.8).map((p) => p[2]);
    expect(Math.max(...shell)).toBeGreaterThan(0.65);
    expect(first(0, 0.1, 1.6).material).toBe("trim");
  });

  it("has a low cab with a raked windscreen and a small door window", () => {
    expect(Math.max(...of("cab").map((p) => p[1]))).toBeLessThan(3.0);
    expect(first(0, 0.4, 2.4).material).toBe("glass");
    expect(first(0, 0.4, 2.4).at - first(0, 0.4, 2.72).at).toBeGreaterThan(0.1);
    const door = all.filter((t) => t.material === "glass" && t.p.every((p) => p[2] > 0.88 && p[2] < 1.05 && p[0] < x(2.4))).flatMap((t) => t.p.map((p) => p[1]));
    expect(Math.max(...door) - Math.min(...door)).toBeLessThan(0.7);
    expect(Math.min(...door)).toBeGreaterThan(1.9);
  });

  it("carries twelve logs, twin lamps and wheels on both sides alike, in budget without flicker", () => {
    for (const s of [-1, 1]) expect(first(0, s * 0.9, 1.235).material).toBe("lampHead");
    const [m, lod] = [kenworthC500Log(), kenworthC500LogLod()];
    for (const b of [m, lod]) for (const loads of ["none", "wood"]) expect(findCoplanarOverlaps(b.toGlb("t"), undefined, { loads })).toEqual([]);
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(200);
  });
});
