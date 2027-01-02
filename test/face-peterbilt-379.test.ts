// The Peterbilt 379's recognisable features (generator/peterbilt379Cab.ts, generator/peterbilt379Gear.ts,
// docs/models/world-trucks-detail.md): what the earlier drawing lacked against the photographs.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { P379 } from "../generator/peterbilt379Cab";
import { peterbilt379, peterbilt379Lod } from "../generator/worldTrucks";
import { streetBudgetOf } from "../generator/triangleBudget";

const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const BODIES = ["dryVan", "flatbed"] as const;
const all = tris(peterbilt379());
const NOSE = Math.max(...all.flatMap((t) => t.p).map((p) => p[0]));
/** The front axle: the cab's measures count from it, forward positive. */
const AX = NOSE - 0.797;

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
const above = (x: number, z: number) => first(1, AX + x, z);
const beside = (x: number, y: number) => first(2, AX + x, y);

describe("the Peterbilt 379", () => {
  it("fills its tall chrome shell with a fine mesh behind three slim uprights", () => {
    let wires = 0;
    let was = "";
    for (let y = 0.87; y < 1.74; y += 0.001) { const m = ahead(0.13, y).material; if (m === "steel" && was !== "steel") wires++; was = m; }
    expect(wires).toBeGreaterThanOrEqual(30);
    let uprights = 0;
    was = "";
    for (let z = -0.5; z < 0.5; z += 0.004) { const m = ahead(z, 1.3).material; if (m === "chrome" && was !== "chrome") uprights++; was = m; }
    expect(uprights).toBe(3);
    for (const s of [-1, 1]) for (const y of [0.95, 1.3, 1.7]) expect(ahead(s * 0.57, y).material, `${s} ${y}`).toBe("chrome");
    expect(ahead(0, 1.813).material).toBe("reflector");
  });

  it("rounds the shell's edges and upper corners", () => {
    // the front face falls back toward the sides in more than one step
    const back = [0.54, 0.595, 0.618].map((z) => ahead(z, 1.4).at);
    expect(back[0]! - back[1]!).toBeGreaterThan(0.005);
    expect(back[1]! - back[2]!).toBeGreaterThan(0.01);
    const top = (z: number): number => { let y = 2.1; while (ahead(z, y).at < AX + 0.55) y -= 0.005; return y; };
    expect(top(0.3) - top(0.56)).toBeGreaterThan(0.015);
    expect(top(0.56) - top(0.605)).toBeGreaterThan(0.02);
  });

  it("carries the twin lamps in chrome pods beside the shell, clear of round fenders", () => {
    for (const s of [-1, 1]) {
      for (const z of [0.79, 1.0]) expect(ahead(s * z, 1.15).material, `${s * z}`).toBe("lampHead");
      expect(ahead(s * 1.12, 1.15).material).toBe("lampAmber");
      expect(ahead(s * 0.9, 1.235).material).toBe("chrome");
      // nothing of the fender rises right behind the pod
      expect(ahead(s * 0.9, 1.15).at - ahead(s * 0.9, 1.275).at).toBeGreaterThan(0.25);
    }
    // the fender's outer edge follows the wheel: high over the axle, falling away in front and behind
    const crown = [0.55, 0.35, 0.05, -0.3, -0.55].map((x) => above(x, 1.18).at);
    expect(crown[2]!).toBeGreaterThan(crown[0]! + 0.12);
    expect(crown[2]!).toBeGreaterThan(crown[4]! + 0.12);
    expect(crown[1]!).toBeGreaterThan(crown[0]!);
    expect(crown[3]!).toBeGreaterThan(crown[4]!);
  });

  it("has a long, high hood reaching the foot of the windscreen", () => {
    const line = [0.5, 0, -0.4, -0.8].map((x) => above(x, 0.3));
    for (const l of line) expect(l.material).toBe("cab");
    expect(Math.min(...line.map((l) => l.at))).toBeGreaterThan(1.87);
    for (let i = 1; i < line.length; i++) expect(line[i]!.at).toBeGreaterThan(line[i - 1]!.at);
    let y = 1.9;
    while (ahead(0.3, y).material !== "glass") y += 0.005;
    expect(y - line[3]!.at).toBeLessThan(0.12);
  });

  it("drops the door window's front corner, with a vent pane before the post", () => {
    for (const [x, y] of [[-1.8, 2.2], [-1.9, 2.05], [-2.0, 2.4], [-1.45, 2.02], [-1.5, 2.2]] as const) expect(beside(x, y).material, `${x} ${y}`).toBe("glass");
    // the front edge leans back: glass low down, the cab's skin above it
    expect(beside(-1.39, 2.0).material).toBe("glass");
    expect(beside(-1.39, 2.4).material).not.toBe("glass");
    expect(beside(-1.575, 2.2).material).toBe("chrome");
  });

  it("sets its front axle right behind the bumper", () => {
    const { json } = parseGlb(peterbilt379().toGlb("t"));
    const wheel = json.nodes!.find((n) => n.name === "wheel-front-left") as { translation: number[] };
    expect(NOSE - wheel.translation[0]!).toBeCloseTo(0.797, 2);
    expect(P379.front).toBeLessThan(0.85);
  });

  it.each(BODIES)("stands centred across, in budget, with no overlapping faces, near and far: %s", (body) => {
    const m = peterbilt379({ body });
    const z = tris(m).flatMap((t) => t.p).map((p) => p[2]);
    expect(Math.abs(Math.max(...z) + Math.min(...z))).toBeLessThan(1e-5);
    expect(Math.max(...z) - Math.min(...z)).toBeCloseTo(2.87, 2);
    expect(m.budgetTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    const glb = m.toGlb("t");
    const loads = loadCommodities(glb);
    expect(loads.length).toBe(body === "flatbed" ? 5 : 0);
    for (const c of loads.length ? loads : [undefined]) expect(findCoplanarOverlaps(glb, undefined, c === undefined ? {} : { loads: c })).toEqual([]);
    const far = peterbilt379Lod({ body });
    expect(far.exteriorTriangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(far.toGlb("t"))).toEqual([]);
  });
});
