// The Kenworth W900L's recognisable features (generator/kenworthW900Cab.ts, generator/kenworthW900.ts,
// docs/models/world-trucks-detail.md): what the earlier drawing lacked against the photographs.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { kenworthW900, kenworthW900Lod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const BODIES = ["dryVan", "tank"] as const;
const all = tris(kenworthW900());
/** The bumper's zero line; u is measured back from it. */
const OX = Math.max(...all.flatMap((t) => t.p).map((p) => p[0])) + 0.02;

/** What is met first along axis n from its positive side, at (a, b) on the other two axes: the material and its coordinate. */
function first(n: 0 | 1 | 2, a: number, b: number): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : n === 1 ? [0, 2] : [0, 1];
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
const above = (u: number, z: number) => first(1, OX - u, z);
const beside = (u: number, y: number) => first(2, OX - u, y);

describe("the Kenworth W900", () => {
  it("frames its grille in thick chrome with a peaked, rounded top", () => {
    for (const s of [-1, 1]) for (const y of [1.0, 1.4, 1.75]) expect(ahead(s * 0.565, y).material, `${s} ${y}`).toBe("chrome");
    // the frame stands well ahead of the mesh
    expect(ahead(0.565, 1.4).at - ahead(0.06, 1.4).at).toBeGreaterThan(0.04);
    expect(ahead(0.06, 1.4).material).toBe("grille");
    // the top edge climbs to the middle and falls away round the corners
    const top = (z: number): number => { let y = 2.3; while (ahead(z, y).at < OX - 0.3) y -= 0.005; return y; };
    expect(top(0.12)).toBeGreaterThan(top(0.5) + 0.04);
    expect(top(0.5)).toBeGreaterThan(top(0.595) + 0.03);
    let vanes = 0;
    let was = "";
    for (let z = -0.5; z < 0.5; z += 0.004) { const m = ahead(z, 1.3).material; if (m === "alloy" && was !== "alloy") vanes++; was = m; }
    expect(vanes).toBe(7);
  });

  it("carries the red emblem over the grille's peak", () => {
    let red = 0;
    for (let z = -0.05; z <= 0.05; z += 0.01) if (ahead(z, 2.03).material === "reflector") red++;
    expect(red).toBeGreaterThan(3);
    expect(ahead(0, 2.13).material).toBe("chrome");
  });

  it("has a long hood nearly level with the grille's top", () => {
    const line = [0.35, 0.8, 1.2, 1.65].map((u) => above(u, 0.3));
    for (const l of line) expect(l.material).toBe("cab");
    expect(Math.min(...line.map((l) => l.at))).toBeGreaterThan(1.94);
    expect(Math.max(...line.map((l) => l.at)) - Math.min(...line.map((l) => l.at))).toBeLessThan(0.14);
    // it never falls behind the grille
    for (let i = 1; i < line.length; i++) expect(line[i]!.at).toBeGreaterThan(line[i - 1]!.at);
  });

  it("shows its door in outline with a large side window", () => {
    for (const [u, y] of [[2.45, 1.93], [2.7, 2.15], [2.9, 2.3]] as const) expect(beside(u, y).material, `${u}`).toBe("glass");
    expect(beside(2.7, 1.259).material).toBe("alloy");
    expect(beside(2.7, 1.8).material).toBe("cab");
    expect(beside(4.75, 2.0).material).toBe("glass");
  });

  it("rolls on polished rims with ten round holes round a deep hub", () => {
    for (const [u, q] of [[0.85, 0.472], [6.8, 0.458]] as const) {
      const at = (g: number) => first(2, OX - u + q * 0.52 * Math.cos(g), 0.52 * Math.cos(Math.PI / 24) + q * 0.52 * Math.sin(g));
      let holes = 0;
      let was = at(-0.01).material;
      for (let i = 0; i < 400; i++) { const m = at((i * Math.PI) / 200).material; if (m === "seam" && was !== "seam") holes++; was = m; }
      expect(holes, `${u}`).toBe(10);
    }
  });

  it.each(BODIES)("stays in budget with no overlapping faces, near and far: %s", (body) => {
    const m = kenworthW900({ body });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    const glb = m.toGlb("t");
    const loads = loadCommodities(glb);
    for (const c of loads.length ? loads : [undefined]) expect(findCoplanarOverlaps(glb, undefined, c === undefined ? {} : { loads: c })).toEqual([]);
    const far = kenworthW900Lod({ body });
    expect(far.exteriorTriangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(far.toGlb("t"))).toEqual([]);
  });
});
