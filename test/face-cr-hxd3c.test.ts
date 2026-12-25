// The HXD3C (docs/models/china-locos.md "The HXD3C's body"): closed, without flicker and in its budget, and
// keeping what its photographs show and the old drawing missed.

import { describe, expect, it } from "vitest";
import { HXD3C_CORNER, HXD3C_FACE, HXD3C_FACE_W, HXD3C_LAMPS, HXD3C_NUMBER, HXD3C_PANEL, crHxd3c, crHxd3cLod } from "../generator/cnHxd3c";
import { HXD3C_AXLES, HXD3C_HALF, HXD3C_PIVOT } from "../generator/cnHxd3cGear";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: readonly V3[] = [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]];

describe("CR HXD3C", () => {
  const m = crHxd3c();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  /** The front half's points in `mat`, [x, y, z]. */
  const points = (mat: string, keep: (p: V3) => boolean = () => true): V3[] =>
    tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): V3 => [p[0]!, p[1]!, p[2]!])).filter((p) => p[0] > 0 && keep(p));
  const span = (ps: V3[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];

  it("closes, does not flicker and stays in the budget", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(crHxd3cLod().triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of DIRS) expect(insideSeen(tris.map((t) => t.p as Tri), dir, 0.07)).toEqual([]);
  });

  it("is HXD3C 0736 with a wide face, upright to the panel's top and raked above it", () => {
    expect(HXD3C_NUMBER).toBe("HXD3C0736");
    const panel = points("panel");
    expect(span(panel, 2)[1] - span(panel, 2)[0]).toBeGreaterThan(2.4);
    // the whole panel stands within the depth of its bow and step
    expect(span(panel, 0)[1] - span(panel, 0)[0]).toBeLessThan(0.05);
    expect(HXD3C_FACE[0]![1] - HXD3C_FACE[2]![1]).toBeGreaterThan(0.4);
    // the corners are shallow: under 0.3 m across, 0.4 m back
    expect(1.5 - HXD3C_FACE_W[0]![1]).toBeLessThan(0.3);
    expect(HXD3C_FACE[0]![1] - HXD3C_CORNER[0]![1]).toBeLessThan(0.4);
  });

  it("sets tall lamp units at the panel's edges", () => {
    const { z, y } = HXD3C_LAMPS;
    expect(y[1] - y[0]).toBeGreaterThan(1.8 * (z[1] - z[0]));
    expect(HXD3C_FACE_W[0]![1] - z[1]).toBeLessThan(0.15);
    for (const mat of ["lampHead", "lampRed"]) {
      const lens = points(mat, (p) => p[2] > 0 && p[1] < HXD3C_PANEL[1]);
      expect(span(lens, 2)[0]).toBeGreaterThan(z[0]);
      expect(span(lens, 2)[1]).toBeLessThan(z[1]);
      expect(span(lens, 1)[0]).toBeGreaterThan(y[0]);
      expect(span(lens, 1)[1]).toBeLessThan(y[1]);
    }
  });

  it("covers its wheels with frames, springs and boxes", () => {
    const outside = (x: number) => tris.filter((t) => t.p.every((p) => Math.abs(p[0]! - x) < 0.5 && p[1]! < 1 && p[2]! > 0.85));
    for (const a of HXD3C_AXLES) expect(outside(HXD3C_PIVOT + a).length).toBeGreaterThan(150);
    // the boxes between the bogies reach out to the skirt
    expect(span(points("boxPale"), 2)[1]).toBeGreaterThan(1.4);
    expect(span(points("knuckle"), 0)[1]).toBeCloseTo(HXD3C_HALF, 2);
  });
});
