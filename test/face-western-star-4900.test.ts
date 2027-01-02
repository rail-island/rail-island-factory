// The Western Star 4900's recognisable features (generator/westernStar4900.ts,
// generator/usTruckParts.ts, docs/models/world-trucks.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { westernStar4900, westernStar4900Lod } from "../generator/worldTrucks";
import { WS4900 } from "../generator/westernStar4900";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(westernStar4900());
const points = (mats: readonly string[], inside: (p: readonly number[]) => boolean) => all.filter((t) => mats.includes(t.material) && t.p.every(inside)).flatMap((t) => t.p);
const range = (ps: ReadonlyArray<readonly number[]>, i: number): [number, number] => [Math.min(...ps.map((p) => p[i]!)), Math.max(...ps.map((p) => p[i]!))];
/** x of the bumper's face: its chrome is the foremost at the centre line, low down. */
const NOSE = range(points(["chrome"], (p) => p[1]! < 0.82 && p[0]! > 5), 0)[1];
const near = (p: readonly number[], u: number, z: number, r: number): boolean => Math.hypot(NOSE - p[0]! - u, p[2]! - z) < r;

describe("the Western Star 4900", () => {
  it.each([-1, 1])("carries wide low twin lamps in a chrome bezel in the fender's front (side %i)", (s) => {
    const lamps = all.filter((t) => t.material === "lampHead" && t.p.every((p) => p[2] * s > 0));
    const ps = lamps.flatMap((t) => t.p);
    const [y, z] = [range(ps, 1), range(ps, 2)];
    // the pair is well over twice as wide as tall; it used to be two upright blocks
    expect((z[1] - z[0]) / (y[1] - y[0])).toBeGreaterThan(2.6);
    // two lamps with a gap between them
    const mid = (z[0] + z[1]) / 2;
    expect(lamps.every((t) => t.p.every((p) => p[2] > mid + 0.003) || t.p.every((p) => p[2] < mid - 0.003))).toBe(true);
    // chrome all round them, behind the bumper's face
    const bezel = points(["chrome"], (p) => p[1]! > 0.95 && p[1]! < 1.2 && p[2]! * s > 0.7 && NOSE - p[0]! < 0.16);
    expect(range(bezel, 1)[0]).toBeLessThan(y[0]);
    expect(range(bezel, 1)[1]).toBeGreaterThan(y[1]);
    expect(NOSE - range(ps, 0)[1]).toBeGreaterThan(0.03);
  });

  it.each([-1, 1])("stands thick slotted heat shields round its stacks, the tips curved back (side %i)", (s) => {
    const T = WS4900.stack;
    const slots = all.filter((t) => t.material === "seam" && t.p.every((p) => near(p, T.u, s * T.shield.z, 0.2) && !near(p, T.u, s * T.shield.z, 0.17) && p[1] > 1.2 && p[1] < 2.7));
    expect(slots.length).toBeGreaterThan(100);
    // the slots look ahead and outward, not back
    expect(Math.min(...slots.flatMap((t) => t.p).map((p) => p[0]))).toBeGreaterThan(NOSE - T.u - 0.01);
    const pipe = points(["chrome"], (p) => p[1]! > 2.9 && p[2]! * s > 0.95 && p[2]! * s < 1.15);
    expect(T.shield.r).toBeGreaterThan(2.5 * T.pipe);
    expect(range(pipe, 1)[1]).toBeGreaterThan(3.8);
    // the open end is behind the pipe
    const tip = points(["seam"], (p) => p[1]! > 3.6 && p[2]! * s > 0);
    expect(tip.length).toBeGreaterThan(0);
    expect(NOSE - range(tip, 0)[1]).toBeGreaterThan(T.u + T.pipe);
  });

  it.each([-1, 1])("has round air cleaners with a clamp, an intake screen and a domed cap (side %i)", (s) => {
    const A = WS4900.cleaner;
    const can = points(["chrome"], (p) => p[1]! > A.y0 + 0.01 && p[1]! < A.clamp + 0.01 && near(p, A.u, s * A.z, A.r + 0.002));
    const [x, z] = [range(can, 0), range(can, 2)];
    expect(Math.abs((x[1] - x[0]) / (z[1] - z[0]) - 1)).toBeLessThan(0.05);
    // round: many directions about its axis
    const turns = new Set(can.filter((p) => !near(p, A.u, s * A.z, A.r - 0.01)).map((p) => Math.round(Math.atan2(p[2] - s * A.z, NOSE - A.u - p[0]) * 10)));
    expect(turns.size).toBeGreaterThanOrEqual(12);
    expect(points(["steel"], (p) => p[1]! > A.clamp && p[1]! < A.y1 && near(p, A.u, s * A.z, A.r)).length).toBeGreaterThan(20);
    // the cap rises to its middle
    const cap = points(["chrome"], (p) => p[1]! > A.y1 && near(p, A.u, s * A.z, A.r));
    const top = range(cap, 1)[1];
    expect(cap.filter((p) => p[1] > top - 0.001).every((p) => near(p, A.u, s * A.z, 0.01))).toBe(true);
  });

  it("raises a ridged grille between the fenders, taller than wide between its posts, over a full-width bumper", () => {
    const bars = points(["alloy"], (p) => NOSE - p[0]! < 0.09);
    const [y, z] = [range(bars, 1), range(bars, 2)];
    expect(new Set(bars.map((p) => p[2].toFixed(3))).size).toBeGreaterThan(60);
    expect(y[1] - y[0]).toBeGreaterThan(0.75);
    expect(z[1]).toBeLessThan(WS4900.lamps.z0);
    const bumper = points(["chrome"], (p) => p[1]! < 0.82 && NOSE - p[0]! < 0.13 && p[1]! > 0.36);
    expect(range(bumper, 2)[1]).toBeGreaterThan(1.19);
  });

  it.each(["dryVan", "flatbed"])("stays in budget and without flicker, near and far (%s)", (body) => {
    const [m, lod] = [westernStar4900({ body }), westernStar4900Lod({ body })];
    for (const b of [m, lod]) {
      const glb = b.toGlb("t");
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      for (const c of loadCommodities(glb)) expect(findCoplanarOverlaps(glb, undefined, { loads: c }), c).toEqual([]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(200);
  });
});
