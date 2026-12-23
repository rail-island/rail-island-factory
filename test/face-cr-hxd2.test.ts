// The HXD2 of the first batch (docs/models/china-locos.md "The HXD2's body"): closed, without flicker and in its
// budget, and keeping what its photographs show and the old drawing missed.

import { describe, expect, it } from "vitest";
import { HXD2_CAB_DOOR, HXD2_HALF, HXD2_NUMBER, crHxd2, crHxd2Lod } from "../generator/cnHxd2";
import { HXD2_OUTLETS } from "../generator/cnHxd2Roof";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: readonly V3[] = [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]];

describe("CR HXD2", () => {
  const m = crHxd2();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  /** The front section's points in `mat`, as [d behind its coupler face, y, z]. */
  const points = (mat: string, keep: (p: V3) => boolean = () => true): V3[] =>
    tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): V3 => [2 * HXD2_HALF - p[0]!, p[1]!, p[2]!])).filter((p) => p[0] < 2 * HXD2_HALF && keep(p));
  const span = (ps: V3[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];

  it("closes, does not flicker and stays in the budget", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(32_000);
    expect(crHxd2Lod().triangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of DIRS) expect(insideSeen(tris.map((t) => t.p as Tri), dir, 0.07)).toEqual([]);
  });

  it("is HXD2 0021 with the cab door close behind the face", () => {
    expect(HXD2_NUMBER).toBe("HXD20021");
    expect(HXD2_CAB_DOOR[0]).toBeLessThan(2.8);
    const door = points("glass", (p) => p[0] > 2.5 && p[0] < 5);
    expect(span(door, 0)[0]).toBeGreaterThan(HXD2_CAB_DOOR[0]);
    expect(span(door, 0)[1]).toBeLessThan(HXD2_CAB_DOOR[1]);
  });

  it("sinks two wide lamps in the brow, under the roof line", () => {
    const lamps = points("lampHead", (p) => p[1] > 3);
    const [y0, y1] = span(lamps, 1);
    expect(y0).toBeGreaterThan(4);
    expect(y1).toBeLessThan(span(points("hood", (p) => p[0] < 3.5), 1)[1]);
    // they lean with the slope
    expect(span(lamps, 0)[1] - span(lamps, 0)[0]).toBeGreaterThan(0.1);
  });

  it("bows the lamp panel and rounds its top over", () => {
    const silver = points("cnSilver", (p) => p[0] < 1.2);
    const front = (keep: (p: V3) => boolean) => span(silver.filter(keep), 0)[0];
    expect(front((p) => Math.abs(p[2]) > 1.1 && p[1] < 2.3)).toBeGreaterThan(front((p) => Math.abs(p[2]) < 0.1 && p[1] < 2.3) + 0.1);
    expect(front((p) => Math.abs(p[2]) < 0.1 && p[1] > 2.63)).toBeGreaterThan(front((p) => Math.abs(p[2]) < 0.1 && p[1] < 2.3) + 0.2);
  });

  it("is open under the face, with a recessed apron over a shallow plough", () => {
    expect(span(points("cnSilver", (p) => p[0] < 1), 1)[0]).toBeGreaterThan(1.5);
    const stripes = points("hazard");
    expect(span(stripes, 1)[0]).toBeLessThan(0.15);
    expect(span(stripes, 1)[1]).toBeLessThan(0.5);
    expect(span(points("knuckle", (p) => p[0] < 1), 0)[0]).toBeCloseTo(0, 2);
    expect(span(stripes, 0)[0]).toBeGreaterThan(0.5);
  });

  it("carries the staggered slanted outlets and the insulators on the roof", () => {
    for (const [s, [d0, d1]] of HXD2_OUTLETS) {
      const bars = points("grilleBar", (p) => p[2] * s > 0);
      expect(span(bars, 0)[0]).toBeGreaterThan(d0);
      expect(span(bars, 0)[1]).toBeLessThan(d1);
      // leaning in from the roof's edge
      expect(Math.max(...bars.map((p) => Math.abs(p[2]))) - Math.min(...bars.map((p) => Math.abs(p[2])))).toBeGreaterThan(0.4);
    }
    expect(new Set(points("insulator", (p) => p[1] < 3.9).map((p) => p[0].toFixed(1))).size).toBeGreaterThan(12);
  });
});
