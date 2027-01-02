// What tells Lisbon's Articulado from the other trams (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { checkSpec, tramLength } from "../generator/worldTramKit";
import { lisbonArticulado, lisbonArticuladoSpec } from "../generator/worldTramsEurope";
import { streetBudgetOf } from "../generator/triangleBudget";

describe("the Lisbon Articulado", () => {
  const spec = lisbonArticuladoSpec();
  const model = lisbonArticulado();
  const glb = model.toGlb("t");
  const { json, bin } = parseGlb(glb as never);
  const ts = collectTriangles(json, bin);
  const TIP = 12.01;
  /** An end's points of a material, x as metres behind that end's tip. */
  const at = (mat: string, e: number, deep = 1.45) => ts.filter((t) => t.material === mat).flatMap((t) => t.p).map((p) => [TIP - e * p[0]!, p[1]!, p[2]!] as const).filter((p) => p[0] < deep);

  it("is a sound spec at the published length, in budget, without overlaps", () => {
    expect(checkSpec(spec)).toEqual([]);
    expect(tramLength(spec)).toBeCloseTo(24.02, 6);
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(model));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("wears one raked screen with a pair of lamps each side, under a yellow brow, at both ends", () => {
    for (const e of [1, -1]) {
      const glass = at("glass", e).filter((p) => Math.abs(p[2]) < 0.8);
      const d = (y0: number, y1: number) => Math.min(...glass.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[0]));
      expect(d(2.5, 2.6) - d(1.05, 1.1)).toBeGreaterThan(0.25);
      for (const mat of ["lampHead", "lampRed"]) for (const s of [1, -1]) expect(at(mat, e).some((p) => s * p[2] > 0.5 && s * p[2] < 0.9), `${mat} ${e} ${s}`).toBe(true);
      expect(at("body", e).some((p) => p[1] > 2.65 && Math.abs(p[2]) < 0.5)).toBe(true);
    }
  });

  it("drops the cab side window's foot toward the front", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const pane = at("glass", e, 1.3).filter((p) => s * p[2] > 0.98);
      const foot = (a: number, b: number) => Math.min(...pane.filter((p) => p[0] >= a && p[0] <= b).map((p) => p[1]));
      expect(foot(1.1, 1.3) - foot(0.15, 0.45)).toBeGreaterThan(0.12);
    }
  });

  it("has its four doors and its mirror on the right only", () => {
    expect(spec.doubleEnded).toBe(false);
    expect(spec.doors).toHaveLength(4);
    expect(spec.sideWindows!(-1).length).toBe(spec.sideWindows!(1).length + 4);
    const steel = at("steel", 1, 0.7).filter((p) => p[1] > 1.9);
    expect(steel.length).toBeGreaterThan(0);
    expect(steel.every((p) => p[2] > 1.2)).toBe(true);
  });
});
