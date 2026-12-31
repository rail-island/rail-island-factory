// The HXD3D (docs/models/china-locos.md "The HXD3D's body"): closed, without flicker and in its budget, and
// keeping what its photographs show and the old drawing missed.

import { describe, expect, it } from "vitest";
import { HXD3D_CORNER, HXD3D_FACE, HXD3D_FACE_W, HXD3D_LAMPS, HXD3D_LOUVRES, HXD3D_NUMBER, HXD3D_PANEL, crHxd3dBody, crHxd3dBodyLod } from "../generator/cnHxd3d";
import { HXD3D_AXLES, HXD3D_HALF, HXD3D_PIVOT } from "../generator/cnHxd3dGear";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: readonly V3[] = [[0.6, 0.4, 1], [-0.6, 0.4, -1], [1, 0.3, 0.2], [-1, 0.3, -0.2], [0, 1, 0.1]];

describe("CR HXD3D", () => {
  const m = crHxd3dBody();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  /** The front half's points in `mat`, [x, y, z]. */
  const points = (mat: string, keep: (p: V3) => boolean = () => true): V3[] =>
    tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): V3 => [p[0]!, p[1]!, p[2]!])).filter((p) => p[0] > 0 && keep(p));
  const span = (ps: V3[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];
  const len = (r: [number, number]): number => r[1] - r[0];

  it("closes, does not flicker and stays in the budget", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(crHxd3dBodyLod().triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of DIRS) expect(insideSeen(tris.map((t) => t.p as Tri), dir, 0.07)).toEqual([]);
  });

  it("is HXD3D0080 with a flat face, upright to the panel's top and raked above it", () => {
    expect(HXD3D_NUMBER).toBe("HXD3D0080");
    expect(HXD3D_FACE[0]![1] - HXD3D_FACE[1]![1]).toBeLessThan(0.08);
    expect(HXD3D_FACE[1]![1] - HXD3D_FACE[2]![1]).toBeGreaterThan(0.6);
    // the corner is one facet: 0.26 m across, 0.4 m back
    expect(1.5 - HXD3D_FACE_W).toBeCloseTo(0.26, 1);
    expect(HXD3D_FACE[0]![1] - HXD3D_CORNER[1]![1]).toBeCloseTo(0.39, 1);
  });

  it("stands the twin headlight's box out of the roof's front", () => {
    const lens = points("lampHead", (p) => p[1] > 3);
    expect(span(lens, 0)[0]).toBeGreaterThan(10.25);
    // the roof behind the lenses' top lies far back
    expect(span(points("headBox"), 1)[1]).toBeGreaterThan(3.9);
    expect(HXD3D_FACE.find(([y]) => y >= 3.86)![1]).toBeLessThan(9.9);
  });

  it("fills the red panel with the emblem, the characters and the number", () => {
    const white = points("white", (p) => p[0] > 10.9 && p[1] > HXD3D_PANEL[0]);
    expect(len(span(white, 1))).toBeGreaterThan(0.9 * (HXD3D_PANEL[1] - HXD3D_PANEL[0]));
    expect(len(span(white, 2))).toBeGreaterThan(1.2);
    const { z, y } = HXD3D_LAMPS;
    for (const mat of ["lampHead", "lampTail"]) {
      const lens = points(mat, (p) => p[2] > 0 && p[1] < HXD3D_PANEL[1]);
      expect(span(lens, 2)[0]).toBeGreaterThan(z[0]);
      expect(span(lens, 2)[1]).toBeLessThan(z[1]);
      expect(span(lens, 1)[0]).toBeGreaterThan(y[0]);
      expect(span(lens, 1)[1]).toBeLessThan(y[1]);
    }
  });

  it("carries sixteen red louvres a side, a grey deck and tall red insulators", () => {
    expect(HXD3D_LOUVRES).toHaveLength(16);
    expect(len(span(points("louvreMesh"), 0))).toBeGreaterThan(8);
    expect(span(points("deck"), 0)[1]).toBeGreaterThan(8);
    expect(span(points("panRed"), 1)[1]).toBeGreaterThan(4.6);
    // the fixed roof parts stay under the wire's envelope
    for (const mat of ["panRed", "arrester", "horn"]) expect(span(points(mat), 1)[1]).toBeLessThanOrEqual(4.7);
  });

  it("covers its wheels with frames, springs and boxes", () => {
    const outside = (x: number) => tris.filter((t) => t.p.every((p) => Math.abs(p[0]! - x) < 0.5 && p[1]! < 1 && p[2]! > 0.85));
    for (const a of HXD3D_AXLES) expect(outside(HXD3D_PIVOT + a).length).toBeGreaterThan(100);
    expect(span(points("boxPale"), 2)[1]).toBeGreaterThan(1.4);
    expect(span(points("knuckle"), 0)[1]).toBeCloseTo(HXD3D_HALF, 2);
  });
});
