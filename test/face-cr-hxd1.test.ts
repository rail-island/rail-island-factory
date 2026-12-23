// The HXD1 of the first batch (docs/models/china-locos.md "The HXD1's body"): closed, without flicker and in its
// budget, and keeping what tells it from the later batches and from other box locomotives.

import { describe, expect, it } from "vitest";
import { HXD1_NUMBER, crHxd1, crHxd1Lod } from "../generator/cnHxd1";
import { HXD1_HALF } from "../generator/cnHxd1Gear";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: readonly V3[] = [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]];

describe("CR HXD1", () => {
  const m = crHxd1();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  /** The points `mat` paints, in the front section's own x (0 its middle). */
  const points = (mat: string, keep: (p: V3) => boolean = () => true): V3[] =>
    tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): V3 => [p[0]! - HXD1_HALF, p[1]!, p[2]!])).filter((p) => p[0] > -HXD1_HALF && keep(p));
  const span = (ps: V3[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];

  it("closes, does not flicker and stays in the budget", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(32_000);
    expect(crHxd1Lod().triangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of DIRS) expect(insideSeen(tris.map((t) => t.p as Tri), dir, 0.07)).toEqual([]);
  });

  it("carries a first-batch number and the silver trapezoid up to the shoulder", () => {
    expect(HXD1_NUMBER).toBe("HXD10151");
    const side = points("cnSilver", (p) => p[0] < 5 && Math.abs(p[2]) > 1.4);
    expect(span(side, 1)[0]).toBeCloseTo(1.43, 1);
    expect(span(side, 1)[1]).toBeCloseTo(3.57, 1);
    const at = (y: number) => { const [a, b] = span(side.filter((p) => Math.abs(p[1] - y) < 0.05), 0); return b - a; };
    expect(at(1.43)).toBeGreaterThan(at(3.57) + 1.5);
  });

  it("is open under the face, with a recessed apron over a low plough", () => {
    // nothing of the face's paint in the middle under the lamps
    expect(span(points("cnSilver", (p) => p[0] > 8 && Math.abs(p[2]) < 0.9), 1)[0]).toBeGreaterThan(1.5);
    const stripes = points("hazard", (p) => p[0] > 8);
    expect(span(stripes, 1)[0]).toBeLessThan(0.15);
    expect(span(stripes, 1)[1]).toBeLessThan(0.4);
    // the coupler reaches the coupling plane, ahead of the plough
    expect(span(points("knuckle", (p) => p[0] > 8), 0)[1]).toBeCloseTo(HXD1_HALF, 2);
    expect(span(stripes, 0)[1]).toBeLessThan(HXD1_HALF - 0.2);
  });

  it("wears different louvres on its two leaning shoulders", () => {
    const long = (s: number) => new Set(points("grid", (p) => p[2] * s > 1).map((p) => p[0].toFixed(2))).size / 2;
    expect(long(-1)).toBe(4);
    expect(long(1)).toBe(8);
    for (const p of points("grid")) { expect(p[1]).toBeGreaterThan(3.57); expect(p[1]).toBeLessThan(4.06); }
  });
});
