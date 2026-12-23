// The SBB Ce 6/8 II "Krokodil" redrawn from photographs (generator/chCe68.ts):
// docs/models/recognisable-locos.md "sbb-ce68" and docs/models/switzerland-trains.md.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { CE68_AXLES, CE68_HALF } from "../generator/chCe68";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb } from "../generator/glbPose";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { RUNNING_CLIP } from "../generator/steamGear";
import { ROLLING_SAMPLES, ROLLING_SPEED } from "../generator/rolling";
import { wheelOffsets } from "./railCurve";

const design = DESIGNS.get("proc-vehicle-sbb-ce68")!;
const LIVERIES = ["brown", "green"];
const trisOf = (livery: string): Tri[] => { const { json, bin } = parseGlb(design.build({ livery }).toGlb("t", "vehicle")); return collectTriangles(json, bin); };
/** The extent of `tris` along one axis, of those whose every corner lies in the x span. */
const extent = (tris: Tri[], axis: 0 | 1 | 2, x: readonly [number, number], mats: string[]) => {
  const v = tris.filter((t) => mats.includes(t.material) && t.p.every((p) => p[0] >= x[0] - 1e-3 && p[0] <= x[1] + 1e-3)).flatMap((t) => t.p.map((p) => p[axis]));
  return [Math.min(...v), Math.max(...v)] as const;
};

describe("the Ce 6/8 II's body", () => {
  it.each(LIVERIES)("%s: has low narrow hoods sloping down to both ends of a short tall body", (livery) => {
    const tris = trisOf(livery);
    const s = glbStats(design.build({ livery }).toGlb("t", "vehicle"));
    expect(s.max[0] - s.min[0]).toBeCloseTo(2 * CE68_HALF, 2);
    for (const e of [-1, 1]) {
      const span = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      const [, back] = extent(tris, 1, span(4, 6.45), ["paint", "roof"]);
      const [, tip] = extent(tris, 1, span(8.65, 8.8), ["paint"]);
      const [z0, z1] = extent(tris, 2, span(4, 8.8), ["paint"]);
      expect(back).toBeLessThan(3.0);
      expect(back - tip).toBeGreaterThan(0.4);
      expect(z1 - z0).toBeLessThan(2.2); // the walkways run beside it
      expect(z1).toBeCloseTo(-z0, 3);
    }
    const [, crown] = extent(tris, 1, [-3.2, 3.2], ["roof", "paint"]);
    expect(crown).toBeGreaterThan(3.8);
  });

  it("has a middle window on the right side only, and the plain wall's number higher", () => {
    const tris = trisOf("brown");
    const wall = (s: number, m: string) => tris.filter((t) => t.material === m && t.p.every((p) => Math.abs(p[0]) < 0.5 && s * p[2] > 1.4 && p[1] > 2.6 && p[1] < 3.6));
    expect(wall(1, "glass").length).toBeGreaterThan(0);
    expect(wall(-1, "glass")).toHaveLength(0);
    expect(wall(-1, "plate").length).toBeGreaterThan(0);
    expect(wall(1, "plate")).toHaveLength(0);
  });

  it("draws the two photographed engines apart: hood fronts, rods and platform fittings", () => {
    const [brown, green] = LIVERIES.map(trisOf);
    const slats = (t: Tri[]) => t.filter((k) => k.material === "slat" && k.p.every((p) => Math.abs(p[0]) > 8.74)).length;
    expect(slats(brown!)).toBeGreaterThan(0);
    expect(slats(green!)).toBe(0);
    const hoops = (t: Tri[]) => t.filter((k) => k.material === "yellow" && k.p.some((p) => p[1] > 2.4)).length;
    expect(hoops(brown!)).toBe(0);
    expect(hoops(green!)).toBeGreaterThan(0);
  });

  it("lights three head lamps at either end", () => {
    const m = design.build();
    expect(m.lamps()!.materials.lampHead?.role).toBe("head");
    const lens = trisOf("brown").filter((t) => t.material === "lampHead");
    for (const e of [-1, 1])
      for (const [z, y] of [[0, 2.49], [0.9, 1.765], [-0.9, 1.765]] as const)
        expect(lens.some((t) => e * t.p[0][0] > 8.7 && t.p.every((p) => Math.hypot(p[2] - z, p[1] - y) < 0.2)), `${e} ${z}`).toBe(true);
  });

  it("raises the rear pantograph and folds the front one", () => {
    const tris = trisOf("green").filter((t) => t.material === "carbon");
    expect(Math.max(...tris.filter((t) => t.p[0][0] < 0).map((t) => t.p[0][1]))).toBeGreaterThan(5.7);
    expect(Math.max(...tris.filter((t) => t.p[0][0] > 0).map((t) => t.p[0][1]))).toBeLessThan(4.6);
  });

  it.each(LIVERIES)("%s: keeps its triangle budget and has no flickering faces", (livery) => {
    const m = design.build({ livery });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(m.toGlb("t", "vehicle"))).toEqual([]);
    expect(findCoplanarOverlaps(design.buildLod({ livery }).toGlb("t", "vehicle"))).toEqual([]);
  });
});

describe("the Ce 6/8 II's running gear", () => {
  it("stands on eight axles over 16.5 m, the leading axles in units of their own", () => {
    const m = design.build();
    expect(CE68_AXLES[0] * 2).toBeCloseTo(16.5, 6);
    const names = m.animations().find((a) => a.name === RUNNING_CLIP)!.tracks.map((t) => t.node);
    expect(names.filter((n) => n.startsWith("wheelset-")).sort()).toEqual(Array.from({ length: 8 }, (_, i) => `wheelset-${i + 1}`));
    expect(names.filter((n) => n.includes("shaft")).sort()).toEqual(["front-shaft-front", "front-shaft-rear", "jackshaft-front", "jackshaft-rear"]);
  });

  it("keeps its wheels on the rails of the game's 40-stud curve", () => {
    const offsets = wheelOffsets(design.build(), 40);
    expect(offsets).toHaveLength(8);
    for (const o of offsets) expect(Math.abs(o.offset)).toBeLessThan(0.35);
  });

  it("runs the triangular and coupling rods round the crank circle in parallel motion", () => {
    const m = design.build();
    const clip = m.animations().find((a) => a.name === RUNNING_CLIP)!;
    expect(m.clipDrives()![RUNNING_CLIP]).toEqual({ drive: "distance", speed: ROLLING_SPEED });
    expect(clip.times.at(-1)).toBeCloseTo((Math.PI * 1.35) / ROLLING_SPEED, 5);
    const moved = clip.tracks.filter((t) => t.path === "translation");
    expect(moved.map((t) => t.node).sort()).toEqual(["rods-front-left", "rods-front-right", "rods-rear-left", "rods-rear-right"]);
    for (const t of moved) {
      const p = (k: number) => t.values.slice(k * 3, k * 3 + 3);
      const mid = [0, 1].map((j) => (p(0)[j]! + p(ROLLING_SAMPLES / 2)[j]!) / 2);
      for (let k = 0; k <= ROLLING_SAMPLES; k++) expect(Math.hypot(p(k)[0]! - mid[0]!, p(k)[1]! - mid[1]!)).toBeCloseTo(0.3, 6);
      expect(p(ROLLING_SAMPLES)[0]).toBeCloseTo(p(0)[0]!, 6);
    }
  });

  it("stays free of flicker and off the ground through the cycle", () => {
    const glb = design.build().toGlb("t", "vehicle");
    const clip = (parseGlb(glb).json as { animations: Array<{ name: string }> }).animations.findIndex((a) => a.name === RUNNING_CLIP);
    const rest = glbStats(glb);
    for (const k of [0, 1, 4, 7, 11]) {
      const posed = poseGlb(glb, k, clip);
      expect(findCoplanarOverlaps(posed), `sample ${k}`).toEqual([]);
      expect(glbStats(posed).min[1]).toBeGreaterThan(rest.min[1] - 0.012);
      expect(glbStats(posed).max[2]).toBeLessThan(1.56);
    }
  });
});
