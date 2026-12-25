// The DF4B 2480 and 1787 (docs/models/china-locos.md "The CR DF4 Dongfeng's body"): closed, without flicker and
// in the budget, and keeping what their photographs show and the old drawing missed.

import { describe, expect, it } from "vitest";
import { crDf4, crDf4Lod } from "../generator/cnLocos";
import { DF4_EAVE, DF4_FOOT, onCab } from "../generator/cnDf4Cab";
import { DF4_LIVERIES } from "../generator/cnDf4";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { insideSeen, type Tri, type V3 } from "./collision";

const DIRS: readonly V3[] = [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.4, -1]];

describe.each(["orangeWhite", "green"])("CR DF4 %s", (livery) => {
  const m = crDf4({ livery });
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  const points = (mat: string, keep: (p: V3) => boolean): V3[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): V3 => [p[0]!, p[1]!, p[2]!])).filter(keep);
  const span = (ps: V3[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];

  it("closes, does not flicker and stays in the budget", () => {
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(crDf4Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    // the last crumbs are single rays between the plough and the fittings before it
    for (const dir of DIRS) expect(insideSeen(tris.map((t) => t.p as Tri), dir, 0.07).length).toBeLessThanOrEqual(3);
  });

  it.each([1, -1])("sweeps the stripe up from the emblem in a curve (cab at %i)", (e) => {
    const edge = [...points("stripe", (p) => p[0] * e > 9.9 && p[1] > 1.8 && p[1] < 2.8)];
    const top = (z: number): number => Math.max(...edge.filter((p) => Math.abs(Math.abs(p[2]) - z) < 0.09).map((p) => p[1]));
    // it climbs steeply beside the fork and is level at the corner
    expect(top(0.44) - top(0)).toBeGreaterThan(0.25);
    expect(top(1.3) - top(1.0)).toBeLessThan(0.12);
    expect(top(0.58)).toBeGreaterThan((top(0) + top(1.24)) / 2 + 0.03);
  });

  it("bulges, with the dome's lip standing out over the windscreens", () => {
    expect(onCab(0, 2.88, 0)[0]).toBeGreaterThan(onCab(0, DF4_FOOT, 0)[0] + 0.1);
    const lip = span(points("paint", (p) => p[1] > 3.72 && p[0] > 0), 0)[1];
    expect(lip - onCab(0, DF4_EAVE, 0)[0]).toBeGreaterThan(0.06);
    // the corner is rounded a long way back into the side
    expect(onCab(0, 2, 0)[0] - onCab(1.6, 2, 0)[0]).toBeGreaterThan(0.25);
  });

  it("wraps a large window round the corner", () => {
    const quarter = points("glass", (p) => p[0] > 9.62 && p[2] > 1.33);
    expect(span(quarter, 0)[1] - span(quarter, 0)[0]).toBeGreaterThan(0.3);
    expect(span(quarter, 1)[1] - span(quarter, 1)[0]).toBeGreaterThan(0.6);
  });

  it("sets a large dark tail lamp and a headlamp in each box, the head outboard", () => {
    const head = points("lampHead", (p) => p[0] > 0 && p[1] < 3 && p[2] > 0), tail = points("lampRed", (p) => p[0] > 0 && p[2] > 0);
    for (const l of [head, tail]) expect(span(l, 1)[1] - span(l, 1)[0]).toBeGreaterThan(0.17);
    expect(span(head, 2)[0]).toBeGreaterThan(span(tail, 2)[1]);
  });

  it("carries a photographed number", () => {
    expect(DF4_LIVERIES[livery]!.number).toBe(livery === "green" ? "1787" : "2480");
  });
});
