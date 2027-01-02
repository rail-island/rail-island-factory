// The Volvo FMX tipper's recognisable features (generator/worldTruckVolvoFmx.ts, generator/volvoFmxTipper.ts,
// docs/models/world-trucks-detail.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { volvoFmxTipper, volvoFmxTipperLod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(volvoFmxTipper());
/** The bumper's front. */
const NOSE = 4.65;

/** What is met first at (a, b) looking along axis `n` from its positive end: the material and its coordinate. */
function first(n: 0 | 2, a: number, b: number): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : [0, 1];
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v;
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const ahead = (z: number, y: number) => first(0, z, y);

describe("the Volvo FMX tipper", () => {
  it("sweeps its lamps round the corners, slanting in towards the bumper", () => {
    for (const s of [-1, 1]) {
      const lamp = all.filter((t) => t.material === "lampHead" && t.p.every((p) => p[2] * s > 0)).flatMap((t) => t.p);
      const inner = (y0: number, y1: number): number => Math.min(...lamp.filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[2] * s));
      expect(inner(1.04, 1.25)).toBeGreaterThan(inner(0.8, 0.95) + 0.04);
      // the outer edge lies well back of the inner one
      expect(Math.max(...lamp.map((p) => p[0])) - Math.min(...lamp.map((p) => p[0]))).toBeGreaterThan(0.12);
    }
  });

  it("narrows its stepped grille to a V between cab-coloured corners, over a thick bumper", () => {
    const dark = (y: number): number => { let z = 0; while (z < 1.2 && ahead(z, y).material !== "cab") z += 0.01; return z; };
    expect(dark(1.3)).toBeGreaterThan(dark(0.85) + 0.1);
    const [shelf, inlet, hoop] = [ahead(0.4, 1.2).at, ahead(0.37, 1.02).at, ahead(0.45, 0.8).at];
    expect(shelf - inlet).toBeGreaterThan(0.04);
    expect(hoop - inlet).toBeGreaterThan(0.04);
    expect(ahead(1.0, 0.6).material).toBe("bumper");
    expect(ahead(0.3, 0.52).material).toBe("alloy");
  });

  it("carries a tall bin with sunk panels between its ribs and a canopy over the cab's back", () => {
    const u = (d: number): number => NOSE - d;
    const [rib, panel] = [first(2, u(5.92), 2.2), first(2, u(6.7), 2.2)];
    expect(rib.at - panel.at).toBeGreaterThan(0.06);
    const bin = all.filter((t) => t.material === "body").flatMap((t) => t.p);
    expect(Math.min(...bin.map((p) => p[1]))).toBeLessThan(1.45);
    // steep sides: the foot of the side barely narrower than the rail
    expect(first(2, u(5), 1.6).at).toBeGreaterThan(1.1);
    expect(first(2, u(5), 2.9).at).toBeGreaterThan(1.2);
    const lip = bin.filter((p) => p[1] > 3.4);
    expect(Math.max(...lip.map((p) => p[0]))).toBeGreaterThan(u(2.05));
  });

  it("stays in budget without flicker, near and far", () => {
    const [m, lod] = [volvoFmxTipper(), volvoFmxTipperLod()];
    for (const b of [m, lod]) expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
  });
});
