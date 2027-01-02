// The Citroen H van's recognisable features (generator/typeHVan.ts, docs/models/world-trucks.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { citroenHVan } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const all = tris(citroenHVan());
const points = (material: string) => all.filter((t) => t.material === material).flatMap((t) => t.p);
const span = (ps: ReadonlyArray<readonly [number, number, number]>, n: 0 | 1 | 2) => Math.max(...ps.map((p) => p[n])) - Math.min(...ps.map((p) => p[n]));

/** What is met first at (a, b), looking along axis n from its side s: the material and how far out it stands. */
function first(n: 0 | 2, s: 1 | -1, a: number, b: number): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : [0, 1];
  let best = { material: "", at: -Infinity };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = s * (p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v);
    if (at > best.at) best = { material: t.material, at };
  }
  return best;
}
/** How many pressings a vertical line crosses: the crests standing at least 8 mm over the line's own trend. */
function crests(n: 0 | 2, s: 1 | -1, a: number, y0: number, y1: number): number {
  const at: number[] = [];
  for (let y = y0; y < y1; y += 0.003) at.push(first(n, s, a, y).at);
  let count = 0;
  let on = false;
  for (let i = 0; i < at.length; i++) {
    const near = at.slice(Math.max(0, i - 9), i + 10);
    const high = at[i]! > Math.min(...near) + 0.008;
    if (high && !on) count++;
    on = high;
  }
  return count;
}

describe("the Citroen H van", () => {
  it("narrows its cab forwards to a wedge nose", () => {
    // half the width at the door's ribs, from the pillar to the front corner
    const half = (x: number) => first(2, 1, x, 1.3).at;
    expect(half(0.7)).toBeGreaterThan(0.93);
    expect(half(1.4)).toBeLessThan(half(0.7) - 0.1);
    // the cheeks run back from the grille's shell
    expect(first(0, 1, 0, 0.6).at - first(0, 1, 0.6, 0.72).at).toBeGreaterThan(0.12);
  });

  it("is ribbed on its cheeks, doors, body and tail, and smooth on the body's upper panel", () => {
    for (const s of [-1, 1]) expect(crests(0, 1, s * 0.52, 0.68, 0.95)).toBeGreaterThanOrEqual(5);
    for (const s of [-1, 1] as const) expect(crests(2, s, 1.0, 1.0, 1.32)).toBeGreaterThanOrEqual(6);
    for (const s of [-1, 1] as const) expect(crests(2, s, -1.0, 0.92, 1.28)).toBeGreaterThanOrEqual(7);
    expect(crests(2, 1, 0.2, 0.5, 1.8)).toBeGreaterThanOrEqual(24);
    for (const s of [-1, 1] as const) expect(crests(2, s, -1.0, 1.4, 1.85)).toBe(0);
    for (const z of [-0.5, 0.5]) expect(crests(0, -1, z, 0.4, 0.95)).toBeGreaterThanOrEqual(9);
  });

  it("has a tall door window with round corners in a black rubber", () => {
    for (const s of [-1, 1] as const) {
      let tall = 0;
      for (let y = 1.2; y < 1.95; y += 0.01) if (first(2, s, 0.8, y).material === "glass") tall += 0.01;
      expect(tall).toBeGreaterThan(0.38);
      expect(first(2, s, 0.635, 1.6).material).toBe("rubber");
      // the corner is cut round: paint where a square window would show its rubber
      expect(first(2, s, 0.655, 1.772).material).not.toBe("glass");
    }
  });

  it("carries small round lamps on its corner pillars and a thin bumper", () => {
    const tail = points("lampTail");
    for (const s of [-1, 1]) {
      const lamp = tail.filter((p) => p[2] * s > 0);
      expect(span(lamp, 1)).toBeLessThan(0.09);
      expect(Math.abs(span(lamp, 1) - span(lamp, 2))).toBeLessThan(0.01);
    }
    expect(span(points("bumper").filter((p) => p[0] > 0), 1)).toBeLessThan(0.15);
    expect(span(points("bumper").filter((p) => p[0] < 0), 1)).toBeLessThan(0.08);
  });

  it("wears a light warm grey on cream wheels", () => {
    const colour = (name: string): number[] => {
      const { json } = parseGlb(citroenHVan().toGlb("t")) as unknown as { json: { materials: Array<{ name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }> } };
      return json.materials.find((m) => m.name === name)!.pbrMetallicRoughness.baseColorFactor;
    };
    const [r, g, b] = colour("cab") as [number, number, number];
    expect(r).toBeGreaterThan(b);
    expect(Math.min(r, g, b)).toBeGreaterThan(0.3);
    expect(Math.min(...colour("rim").slice(0, 3))).toBeGreaterThan(0.6);
  });

  it.each(["grey", "red", "blue"] as const)("stays in budget with no overlapping faces: %s", (colour) => {
    const m = citroenHVan({ colour });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    const glb = m.toGlb("t");
    const loads = loadCommodities(glb);
    for (const c of loads.length ? loads : [undefined]) expect(findCoplanarOverlaps(glb, undefined, c === undefined ? {} : { loads: c })).toEqual([]);
  });
});
