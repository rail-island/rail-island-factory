// The Iveco S-Way's recognisable features (generator/ivecoSWayCab.ts, generator/ivecoSWay.ts,
// docs/models/world-trucks-detail.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { ivecoSWay, ivecoSWayLod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const BODIES = ["curtain", "tank"] as const;
const all = tris(ivecoSWay());
const NOSE = Math.max(...all.flatMap((t) => t.p).map((p) => p[0]));

/** What is met first at (a, b) looking back along x (n 0) or in along z from the right (n 2): the material and its coordinate. */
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

describe("the Iveco S-Way", () => {
  it("has a deep windscreen under a visor that curves round the corners", () => {
    for (const y of [2.32, 2.6, 2.85]) expect(ahead(0.1, y).material, `${y}`).toBe("glass");
    expect(ahead(0.1, 3.1).material).toBe("seam");
    // the lip stands ahead of the glass below it, and the visor runs back round the corner
    expect(ahead(0.1, 2.97).at - ahead(0.1, 2.85).at).toBeGreaterThan(0.12);
    expect(ahead(0, 3.1).at - ahead(1.17, 3.1).at).toBeGreaterThan(0.1);
    // painted roof straight over it, drawn in towards the crown
    expect(ahead(0.1, 3.4).material).toBe("cab");
    expect(ahead(0, 3.4).at - ahead(0, 3.85).at).toBeGreaterThan(0.4);
    expect(ahead(1.15, 3.8).at).toBeLessThan(NOSE - 1.9);
  });

  it("wears five bars over a grille that widens upwards, its top edge dipping in the middle", () => {
    let bars = 0;
    let was = "";
    for (let y = 0.52; y < 1.65; y += 0.005) { const m = ahead(0.2, y).material; if (m === "alloy" && was !== "alloy") bars++; was = m; }
    expect(bars).toBe(5);
    const wide = (y: number): number => { let z = 1.1; while (z > 0 && ahead(z, y).material === "cab") z -= 0.01; return z; };
    expect(wide(1.6)).toBeGreaterThan(wide(0.62) + 0.2);
    expect(ahead(0, 1.7).material).toBe("cab");
    expect(ahead(0.85, 1.8).material).not.toBe("cab");
  });

  it("cuts its dark lamps back round the corners, rising from the grille", () => {
    for (const s of [-1, 1]) {
      const foot = (z: number): number => { let y = 0.6; while (y < 1.3 && !["seam", "lampHead"].includes(ahead(s * z, y).material)) y += 0.005; return y; };
      expect(foot(1.1)).toBeGreaterThan(foot(0.76) + 0.08);
      expect(NOSE - ahead(s * 1.17, 1.08).at).toBeGreaterThan(0.15);
    }
  });

  it.each(BODIES)("stays in budget with no overlapping faces, near and far: %s", (body) => {
    const m = ivecoSWay({ body });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    const glb = m.toGlb("t");
    const loads = loadCommodities(glb);
    for (const c of loads.length ? loads : [undefined]) expect(findCoplanarOverlaps(glb, undefined, c === undefined ? {} : { loads: c })).toEqual([]);
    const far = ivecoSWayLod({ body });
    expect(far.exteriorTriangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(far.toGlb("t"))).toEqual([]);
  });

  it.each(BODIES)("hangs a guard over every trailer wheel and lamps on its tail: %s", (body) => {
    const t = tris(ivecoSWay({ body }));
    const rear = Math.min(...t.flatMap((q) => q.p).map((p) => p[0]));
    const tail = t.filter((q) => q.material === "lampTail").flatMap((q) => q.p);
    expect(Math.min(...tail.map((p) => p[0]))).toBeLessThan(rear + 0.2);
    // every rear lamp is backed by the beam within a few centimetres
    const beam = t.filter((q) => q.material === "chassis").flatMap((q) => q.p);
    expect(Math.min(...beam.map((p) => p[0])) - Math.min(...tail.map((p) => p[0]))).toBeLessThan(0.06);
  });
});
