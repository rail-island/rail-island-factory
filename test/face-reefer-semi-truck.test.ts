// The reefer semi-truck's recognisable features: a MAN TGA with the high roof and a refrigerated box
// semi-trailer (generator/manTgaReefer.ts, generator/manTgaCab.ts, docs/models/trucks.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { reeferSemiTruck, reeferSemiTruckLod } from "../generator/manTgaReefer";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(reeferSemiTruck());

/** The material met first at (z, y) from ahead, and its x. */
function ahead(z: number, y: number): { material: string; at: number } {
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[2] - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (q[1] - p[1]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((z - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (y - p[1])) / den;
    const v = ((q[2] - p[2]) * (y - p[1]) - (z - p[2]) * (q[1] - p[1])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[0] + (q[0] - p[0]) * u + (r[0] - p[0]) * v;
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
const points = (mat: string) => all.filter((t) => t.material === mat).flatMap((t) => t.p);
const extent = (v: number[]): number => Math.max(...v) - Math.min(...v);
/** The materials met along a row across the front. */
const row = (y: number, half: number): Set<string> => new Set(Array.from({ length: 41 }, (_, i) => ahead(-half + (i * half) / 20 + 0.003, y).material));

describe("the reefer semi-truck", () => {
  it("fills the cab's width with a tall screen under a tinted visor standing off it", () => {
    for (const z of [-0.95, 0.1, 0.95]) expect(ahead(z, 2.5).material).toBe("glass");
    for (const z of [-1.0, 0.1, 1.0]) expect(ahead(z, 2.95).material).toBe("tint");
    expect(ahead(0.1, 2.83).at - ahead(0.1, 2.79).at).toBeGreaterThan(0.08);
  });

  it("has a wide dark slatted grille over two lower intakes in a stepped white bumper", () => {
    expect([...row(1.6, 0.66)].every((m) => m === "grille" || m === "seam")).toBe(true);
    expect(ahead(0.8, 1.6).material).toBe("cab");
    let slats = 0;
    for (let y = 1.52, was = ""; y < 1.88; y += 0.004) { const now = ahead(0.3, y).material; if (now === "seam" && was !== now) slats++; was = now; }
    expect(slats).toBe(5);
    for (const y of [0.65, 1.0]) expect([...row(y, 0.42)]).toEqual(["seam"]);
    // the ledge between the two: the lower half stands ahead
    expect(ahead(0.1, 0.75).at - ahead(0.1, 0.8).at).toBeGreaterThan(0.015);
  });

  it("wraps wide framed lamps round the bumper's corners, fog lamp and indicator below", () => {
    for (const s of [-1, 1]) {
      const lamp = points("lampHead").filter((p) => p[2] * s > 0 && p[1] > 0.9);
      expect(extent(lamp.map((p) => p[2]))).toBeGreaterThan(0.28);
      expect(extent(lamp.map((p) => p[0]))).toBeGreaterThan(0.06);
      expect(ahead(s * 0.86, 0.67).material).toBe("lampHead");
      expect(ahead(s * 1.03, 0.67).material).toBe("lampAmber");
    }
  });

  it("has open steps, a round tank in two straps, and a roof deflector higher than its roof", () => {
    for (const s of [-1, 1]) {
      const treads = points("steel").filter((p) => p[0] > 7.3 && p[2] * s > 1.1 && p[1] < 1.3).map((p) => p[1]);
      expect(new Set(treads.filter((y) => y > 0.4).map((y) => Math.round(y * 3))).size).toBe(3);
      const strap = points("art").filter((p) => p[0] < 5.8 && p[0] > 3.9 && p[2] * s > 1).map((p) => Math.round(p[0]));
      expect(new Set(strap).size).toBe(2);
    }
    expect(Math.max(...points("cab").map((p) => p[1]))).toBeCloseTo(3.9, 2);
    expect(Math.min(...points("cab").filter((p) => p[1] > 3.85).map((p) => p[0]))).toBeLessThan(6);
  });

  it("tows a white box with a refrigerating unit ahead, a pallet box below and doors behind", () => {
    expect(extent(points("body").map((p) => p[0]))).toBeGreaterThan(13.5);
    const unit = points("body").filter((p) => p[0] > 5.3);
    expect(extent(unit.map((p) => p[1]))).toBeGreaterThan(1.7);
    expect(extent(points("canvas").map((p) => p[0]))).toBeGreaterThan(2);
    expect(points("lampTail").some((p) => p[0] < -8.2 && p[1] < 1)).toBe(true);
  });

  it("turns about the king pin and stays in budget without flicker, near and far", () => {
    const [m, lod] = [reeferSemiTruck(), reeferSemiTruckLod()];
    for (const b of [m, lod]) {
      expect(findCoplanarOverlaps(b.toGlb("t"))).toEqual([]);
      expect(b.rig!.sections!.map((s) => s.pivot)[1]).toEqual([3.73, 1.14, 0]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(200);
  });
});
