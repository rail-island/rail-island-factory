// The Mack Granite dump truck's recognisable features (generator/mackGranite.ts, generator/mackGraniteBody.ts,
// docs/models/world-trucks-detail.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { mackGraniteDump, mackGraniteDumpLod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(mackGraniteDump());
/** The bumper's front. */
const NOSE = 4.21;
const points = (material: string) => all.filter((t) => t.material === material).flatMap((t) => t.p);
/** The painted hood and cab's highest point near (u behind the bumper, z). */
const paint = (u: number, z: number): number => {
  let top = 0;
  for (const t of all) {
    if (t.material !== "cab") continue;
    const [p, q, r] = t.p;
    const x = NOSE - u;
    const den = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
    if (Math.abs(den) < 1e-9) continue;
    const a = ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (z - p[2])) / den;
    const b = ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / den;
    if (a >= 0 && b >= 0 && a + b <= 1) top = Math.max(top, p[1] + (q[1] - p[1]) * a + (r[1] - p[1]) * b);
  }
  return top;
};

describe("the Mack Granite dump truck", () => {
  it("slopes its hood down and forward, with round shoulders falling to wide fenders", () => {
    expect(paint(1.9, 0.02) - paint(0.6, 0.02)).toBeGreaterThan(0.15);
    for (const s of [-1, 1]) {
      const [crown, shoulder, fender] = [paint(1.38, 0.02), paint(1.38, s * 0.7), paint(1.38, s * 1.05)];
      expect(crown - shoulder).toBeGreaterThan(0.05);
      expect(shoulder - fender).toBeGreaterThan(0.35);
      expect(fender).toBeGreaterThan(1.5);
    }
  });

  it("wraps its head lamps round the fenders' corners, outboard of the grille", () => {
    for (const s of [-1, 1]) {
      const lamp = [...points("lampHead"), ...points("lampAmber").filter((p) => p[0] > NOSE - 1 && p[1] < 1.6)].filter((p) => p[2] * s > 0);
      const z = lamp.map((p) => p[2] * s);
      expect(Math.min(...z)).toBeGreaterThan(0.68);
      expect(Math.max(...z)).toBeGreaterThan(1.1);
      // the outer end lies well back of the inner one
      const at = (v: number) => lamp.find((p) => p[2] * s === v)![0];
      expect(at(Math.min(...z)) - at(Math.max(...z))).toBeGreaterThan(0.1);
    }
  });

  it("waves the cap over the grille and writes the name in letters, not blocks", () => {
    const cap = points("art2");
    const front = (z0: number, z1: number) => Math.min(...cap.filter((p) => Math.abs(p[2]) >= z0 && Math.abs(p[2]) <= z1).map((p) => p[1]));
    // the dip in the middle, the rise beside it, the fall at the corner
    expect(front(0.27, 0.3)).toBeGreaterThan(front(0, 0.01) + 0.05);
    expect(front(0.27, 0.3)).toBeGreaterThan(front(0.64, 0.7) + 0.1);
    const name = all.filter((t) => t.material === "plate" && t.p.every((p) => p[1] > 1.55 && p[1] < 1.71 && p[0] > NOSE - 0.3));
    expect(name.length).toBeGreaterThan(20);
  });

  it("stands its exhaust stack behind the cab on the right only", () => {
    const stack = (s: number) => points("steel").filter((p) => p[2] * s > 0.8 && p[0] < NOSE - 3.45 && p[0] > NOSE - 3.8 && p[1] > 2.45 && p[1] < 3).length;
    expect(stack(1)).toBeGreaterThan(stack(-1));
  });

  it("stays in budget without flicker, near and far, with every load", () => {
    const [m, lod] = [mackGraniteDump(), mackGraniteDumpLod()];
    for (const b of [m, lod]) {
      const glb = b.toGlb("t");
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      for (const loads of loadCommodities(glb)) expect(findCoplanarOverlaps(glb, undefined, { loads })).toEqual([]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(100);
  });
});
