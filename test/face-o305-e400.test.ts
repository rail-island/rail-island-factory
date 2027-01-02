// The O 305's and the Enviro400's own shapes (generator/mbO305.ts, generator/enviro400.ts,
// docs/models/recognisable-buses.md): the windscreens, the lamps, the tails, the doors, the paint.

import { enviro400Spec } from "../generator/worldBuses";
import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const load = (id: string, params?: Record<string, string>) => {
  const m = DESIGNS.get(id)!.build(params);
  const glb = toGlb(id, m);
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  /** What a ray along axis k meets first from beyond its `end`, at height y and `w` on the other axis. */
  const ray = (k: 0 | 2, end: 1 | -1, y: number, w: number): string | undefined => {
    const o = 2 - k;
    let best: { d: number; mat: string } | undefined;
    for (const t of tris) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const det = (b[1] - a[1]) * (c[o]! - a[o]!) - (c[1] - a[1]) * (b[o]! - a[o]!);
      if (Math.abs(det) < 1e-12) continue;
      const u = ((y - a[1]) * (c[o]! - a[o]!) - (c[1] - a[1]) * (w - a[o]!)) / det;
      const v = ((b[1] - a[1]) * (w - a[o]!) - (y - a[1]) * (b[o]! - a[o]!)) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = a[k]! + u * (b[k]! - a[k]!) + v * (c[k]! - a[k]!);
      if (!best || d * end > best.d * end) best = { d, mat: t.material };
    }
    return best?.mat;
  };
  return { m, glb, tris, from: (end: 1 | -1, y: number, z: number) => ray(0, end, y, z), ray };
};

const o305 = load("proc-vehicle-mb-o305");
const red = load("proc-vehicle-adl-enviro400");
const stage = load("proc-vehicle-adl-enviro400", { livery: "stagecoach" });

describe.each([["O 305", o305], ["Enviro400", red], ["Enviro400 (Stagecoach)", stage]] as const)("%s", (_n, b) => {
  it("closes, does not flicker and keeps the budget", () => {
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as Tri), d, 0.06), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    expect(b.m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(b.m));
  });
});

describe("the O 305", () => {
  it("divides the windscreen under a red visor, its upper corners round", () => {
    for (const s of [1, -1]) expect([o305.from(1, 1.9, 0.5 * s), o305.from(1, 2.34, 1.02 * s)]).toEqual(["glass", "body"]);
    expect([o305.from(1, 1.7, 0), o305.from(1, 2.6, 0.9)]).toEqual(["black", "red"]);
  });

  it("has one round lamp a side over fog lamps in the red bumper", () => {
    for (const s of [1, -1]) expect([0.86, 0.565].map((y) => o305.from(1, y, 0.93 * s))).toEqual(["lampHead", "lampHead"]);
  });

  it("glazes the tail round its corners, between posts", () => {
    expect([0.4, 0.845, 1.05].map((z) => o305.from(-1, 2.2, z))).toEqual(["glass", "body", "glass"]);
  });
});

describe("the Enviro400", () => {
  it("curves the windscreen's foot up towards the pillars", () => {
    expect([red.from(1, 1.22, 0), red.from(1, 1.22, 0.95)]).toEqual(["glass", "body"]);
  });

  it("holds the route in a shield narrowing downwards, three fans on the driver's half above it", () => {
    expect([red.from(-1, 2.6, 0.7), red.from(-1, 1.95, 0.7), red.from(-1, 1.95, 0.4)]).toEqual(["glass", "body", "glass"]);
    expect([red.from(-1, 3.22, -0.29), red.from(-1, 3.22, 0.29)].sort()).toEqual(["black", "fan"]);
  });

  it("is the short bus of the photographs: 10.1 m on a 5.2 m wheelbase", () => {
    const s = enviro400Spec();
    expect(s.length).toBe(10.1);
    expect(s.axles[1]!.at - s.axles[0]!.at).toBeCloseTo(5.21, 2);
  });

  it("changes only colours with the livery: the sweeps at the tail", () => {
    // 9.45 m behind the nose, above and below the lower deck's last window
    const x = red.tris.reduce((a, t) => Math.max(a, ...(t.material === "plate" ? t.p.map((p) => p[0]!) : [])), -Infinity) - 0.05;
    expect([red.ray(2, 1, 2.6, x - 9.4), stage.ray(2, 1, 2.6, x - 9.4), stage.ray(2, 1, 0.45, x - 9.1)]).toEqual(["body", "orange", "blue"]);
  });
});
