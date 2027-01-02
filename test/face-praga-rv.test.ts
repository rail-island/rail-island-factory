// The Praga RV's recognisable features: the army's three-axle bonnet truck of 1935 (generator/pragaRv.ts,
// docs/models/trucks.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { pragaRv, pragaRvLod } from "../generator/pragaRv";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(pragaRv());

/** What is met first at (a, b) looking along axis `n` from the end `s`: the material and its coordinate. */
function first(n: 0 | 1 | 2, a: number, b: number, s = 1): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : n === 1 ? [0, 2] : [0, 1];
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = s * (p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v);
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const ahead = (z: number, y: number) => first(0, z, y);
const beside = (x: number, y: number, s = 1) => first(2, x, y, s);
const above = (x: number, z: number) => first(1, x, z);
const points = (mat: string) => all.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the Praga RV", () => {
  it("has the real truck's size and stands on the road", () => {
    const p = all.flatMap((t) => t.p);
    const size = (i: number): [number, number] => [Math.min(...p.map((q) => q[i])), Math.max(...p.map((q) => q[i]))];
    expect(size(0)[1] - size(0)[0]).toBeCloseTo(5.68, 1);
    expect(size(1)[0]).toBeCloseTo(0, 6);
    expect(size(1)[1]).toBeCloseTo(2.5, 2);
    expect(size(2)[1]).toBeCloseTo(1, 2);
    expect(size(2)[0]).toBeCloseTo(-size(2)[1], 2);
  });

  it("splits its windscreen and leaves the post between the panes", () => {
    for (const z of [-0.3, 0.3]) expect(ahead(z, 1.7).material).toBe("glass");
    expect(ahead(0, 1.7).material).toBe("paint");
  });

  it("stands six round radiator elements in a painted surround", () => {
    const crest = (z: number): boolean => ahead(z, 1.0).material === "grille";
    let bars = 0;
    for (let z = -0.45; z < 0.45; z += 0.002) if (crest(z) && !crest(z - 0.002)) bars++;
    expect(bars).toBe(6);
    expect(ahead(0.36, 1.0).material).toBe("paint");
  });

  it("widens its long bonnet from the radiator back to the cab, under a hinge line", () => {
    const half = (x: number): number => beside(x, 1.12, -1).at;
    expect(half(1.72) - half(2.55)).toBeGreaterThan(0.15);
    expect(above(2.1, 0.1).at).toBeGreaterThan(1.3);
    expect(above(2.1, 0.1).at).toBeLessThan(1.5);
  });

  it("stands its lamps free of the mudguards, left and right of the radiator", () => {
    for (const s of [-1, 1]) {
      expect(ahead(s * 0.58, 0.938).material).toBe("light");
      expect(ahead(s * 0.58, 0.938).at).toBeGreaterThan(2.7);
    }
  });

  it("shows the steering wheel on the right through the open door windows", () => {
    for (const s of [-1, 1]) expect(beside(1.2, 1.8, s).material).not.toBe("glass");
    const wheel = points("trim").filter((p) => p[0] > 0.95 && p[0] < 1.35 && p[1] > 1.42 && p[1] < 1.7 && Math.abs(p[2]) < 0.6);
    expect(wheel.length).toBeGreaterThan(50);
    expect(wheel.reduce((a, p) => a + p[2], 0) / wheel.length).toBeGreaterThan(0.2);
  });

  it("carries two rear axles 0.92 m apart on twin tyres", () => {
    for (const x of [-0.94, -1.86]) for (const s of [-1, 1]) {
      const tyre = points("tread").filter((p) => Math.hypot(p[0] - x, p[1] - 0.405) < 0.42 && p[2] * s > 0.5);
      const between = tyre.filter((p) => p[2] * s > 0.75 && p[2] * s < 0.78);
      expect(Math.max(...tyre.map((p) => p[2] * s)) - Math.min(...tyre.map((p) => p[2] * s))).toBeGreaterThan(0.3);
      expect(between).toEqual([]);
    }
  });

  it("sags its canvas between the bows above boarded sides", () => {
    const bows = [0.22, -0.62, -1.515, -2.36];
    for (let i = 0; i < 3; i++) {
      const middle = above((bows[i] + bows[i + 1]) / 2, 0.02);
      expect(middle.material).toBe("canvas");
      expect(Math.min(above(bows[i], 0.02).at, above(bows[i + 1], 0.02).at) - middle.at).toBeGreaterThan(0.03);
    }
    expect(beside(-1.2, 1.28).material).toBe("bed");
  });

  it("stays in budget without flicker, near and far", () => {
    const [m, lod] = [pragaRv(), pragaRvLod()];
    for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
  });
});
