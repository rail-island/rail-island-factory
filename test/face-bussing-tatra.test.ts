// The Bussing D2U and the Tatra 500 HB (docs/models/recognisable-buses.md): their bodies
// close with no flicker within the bus budget, and keep what tells them from other buses.

import { describe, expect, it } from "vitest";
import { worldBus, worldBusLod } from "../generator/worldBusKit";
import { d2uSpec } from "../generator/worldBuses2";
import { tatra500Spec } from "../generator/worldBuses3";
import { D2U } from "../generator/bussingD2u";
import { TATRA_500 } from "../generator/tatra500";
import { cornered } from "../generator/oldBusParts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: readonly V3[] = [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]];

describe.each([["bussing-d2u", d2uSpec()], ["tatra-500-hb", tatra500Spec()]] as const)("%s", (_, s) => {
  const m = worldBus(s);
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  const L = s.length;
  /** The extent along u (0 the nose) of what `mat` paints within the heights. */
  const extent = (mat: string, y0: number, y1: number): [number, number] => {
    const us = tris.filter((t) => t.material === mat && t.p.every((p) => p[1]! > y0 && p[1]! < y1)).flatMap((t) => t.p.map((p) => L - p[0]!));
    return [Math.min(...us), Math.max(...us)];
  };

  it("closes, does not flicker and stays in the budget", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(worldBusLod(s).triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of DIRS) expect(insideSeen(tris.map((t) => t.p as Tri), dir, 0.07)).toEqual([]);
  });

  it("wears its maker's chrome or slats across the nose and no lit display", () => {
    expect(tris.some((t) => t.material === "sign")).toBe(false);
    const [mat, y0, y1] = s.upper ? ["chrome", 1.33, 1.39] : ["cream", 0.85, 0.91];
    const bar = tris.filter((t) => t.material === mat && t.p.every((p) => p[1]! > y0! && p[1]! < y1! && p[0]! > L - 0.5)).flatMap((t) => t.p.map((p) => p[2]!));
    expect(Math.max(...bar) - Math.min(...bar)).toBeGreaterThan(1);
  });

  it("stands on its own axles with its doors where the photographs show them", () => {
    if (s.upper) {
      expect(s.axles.map((a) => a.at)).toEqual([...D2U.axles]);
      // the rear door behind the rear wheels
      expect(s.doors[1]![0]).toBeGreaterThan(D2U.axles[1] + 1);
    } else {
      expect(s.axles.map((a) => a.at)).toEqual([...TATRA_500.axles]);
      expect(s.doors).toHaveLength(1);
      expect(s.doors[0]![1]).toBeLessThan(TATRA_500.axles[0]);
      const [a, b] = extent("orange", 1.5, 1.8);
      expect(a).toBeLessThan(0.9);
      expect(b).toBeGreaterThan(9.3);
    }
  });
});

it("rounds each corner of an outline by its own radius", () => {
  const pts = cornered([[0, 0, 0], [1, 0, 0.1], [1, 1, 0.3], [0, 1, 0]], 4);
  // two plain corners, a tight one in two pieces, a wide one in four
  expect(pts).toHaveLength(2 + 5 + 5);
  expect(pts.every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1)).toBe(true);
});
