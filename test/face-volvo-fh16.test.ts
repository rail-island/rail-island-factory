// The Volvo FH16's recognisable features (generator/volvoFh16Cab.ts, generator/volvoFh16.ts,
// docs/models/world-trucks-detail.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { volvoFh16, volvoFh16Lod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const BODIES = ["lowLoader", "curtain"] as const;
const all = tris(volvoFh16());
/** The bumper's front, about 1 cm behind the plate's. */
const NOSE = Math.max(...all.flatMap((t) => t.p).map((p) => p[0])) - 0.015;
const REAR = Math.min(...all.flatMap((t) => t.p).map((p) => p[0]));

/** What is met first at (a, b) looking along axis `n` from its positive (dir 1) or negative end: the material and its coordinate. */
function first(n: 0 | 2, a: number, b: number, dir: 1 | -1 = 1): { material: string; at: number } {
  const [i, j] = n === 0 ? [2, 1] : [0, 1];
  let best = { material: "", at: -Infinity * dir };
  for (const t of all) {
    const [p, q, r] = t.p;
    const den = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
    if (Math.abs(den) < 1e-9) continue;
    const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / den;
    const v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = p[n] + (q[n] - p[n]) * u + (r[n] - p[n]) * v;
    if ((at - best.at) * dir > 0) best = { material: t.material, at };
  }
  return best;
}
const ahead = (z: number, y: number) => first(0, z, y);

describe("the Volvo FH16", () => {
  it("wears silver grilles under a dark panel with the iron mark's diagonal rising to the viewer's right", () => {
    // looking at the face, the viewer's right is -z
    expect(ahead(-0.25, 2.18).material).toBe("alloy");
    expect(ahead(0.25, 2.06).material).toBe("alloy");
    expect(ahead(0.25, 2.18).material).toBe("cab2");
    expect(ahead(-0.25, 2.06).material).toBe("cab2");
    const row = (y: number): Set<string> => new Set(Array.from({ length: 121 }, (_, i) => ahead(-0.6 + i * 0.01, y).material));
    for (const y of [1.49, 1.314]) for (const m of ["alloy", "grille"]) expect(row(y), `${y}`).toContain(m);
    // the inlets' chrome frames, each narrower at its foot
    const frame = (y: number): number => { let z = 1; while (z > 0 && ahead(z, y).material !== "steel") z -= 0.01; return z; };
    expect(frame(1.15)).toBeGreaterThan(frame(0.95) + 0.05);
    expect(frame(1.15)).toBeGreaterThan(frame(0.82) + 0.05);
  });

  it("sweeps its lamps round the corners, the light strip slanting in towards the bumper", () => {
    for (const s of [-1, 1]) {
      const strip = (y: number): number => { let z = 0.7; while (z < 1.2 && ahead(s * z, y).material !== "plate") z += 0.005; return z; };
      expect(strip(1.12)).toBeGreaterThan(strip(0.8) + 0.06);
      expect(NOSE - ahead(s * 1.15, 1.12).at).toBeGreaterThan(0.12);
      expect(ahead(s * 1.05, 0.64).material).toBe("lampHead");
    }
  });

  it("stands a black visor and lit sign over a tall windscreen", () => {
    for (const y of [2.6, 3.1]) expect(ahead(0.3, y).material).toBe("glass");
    expect(ahead(0.3, 3.39).material).toBe("alloy");
    expect(ahead(1.0, 3.39).material).toBe("seam");
    // the visor's lip stands ahead of the windscreen's head
    expect(ahead(1.0, 3.27).at - ahead(1.0, 3.15).at).toBeGreaterThan(0.08);
  });

  it("draws the low loader's trough, planked neck frame, arched sides and tail", () => {
    // from behind: the red band across the tail, the deck's beams higher than the trough between them
    expect(first(0, 0, 0.97, -1).material).toBe("reflector");
    expect(first(0, 1.0, 1.4, -1).at).toBeLessThan(REAR + 0.15);
    expect(first(0, 0, 1.4, -1).at).toBeGreaterThan(REAR + 4);
    // the wheels show in arches: tyre between two teeth of the side plate
    const x0 = REAR + 1.35;
    const low = Array.from({ length: 34 }, (_, i) => first(2, x0 + i * 0.1, 0.75).material);
    expect(low).toContain("body");
    expect(low.some((m) => m === "rubber" || m === "rim")).toBe(true);
    const deck = all.filter((t) => t.material === "deck").flatMap((t) => t.p);
    expect(Math.max(...deck.map((p) => p[1]))).toBeGreaterThan(1.6);
  });

  it.each(BODIES)("stays closed, in budget and without flicker, near and far (%s)", (body) => {
    const [m, lod] = [volvoFh16({ body }), volvoFh16Lod({ body })];
    for (const b of [m, lod]) {
      const glb = b.toGlb("t");
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      // the excavator's cab step lay on the underside of its house
      for (const c of loadCommodities(glb)) expect(findCoplanarOverlaps(glb, undefined, { loads: c }), c).toEqual([]);
    }
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(lod.budgetTriangleCount()).toBeLessThanOrEqual(200);
    const near = tris(m).map((t) => t.p as Tri);
    for (const d of [[0, 0.4, 1], [0.6, 0.6, -1], [-0.6, 0.4, -1]] as V3[]) expect(insideSeen(near, d, 0.1).length, d.join()).toBeLessThanOrEqual(2);
  });
});
