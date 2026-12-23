// The RhB Ge 6/6 I "Krokodil" redrawn from photographs (generator/chGe66.ts):
// docs/models/recognisable-locos.md "rhb-ge66" and docs/models/switzerland-trains.md.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { GE66_AXLES, GE66_CRANK, GE66_HALF } from "../generator/chGe66";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb } from "../generator/glbPose";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { RUNNING_CLIP } from "../generator/steamGear";
import { ROLLING_SAMPLES, ROLLING_SPEED } from "../generator/rolling";
import { wheelOffsets } from "./railCurve";

const design = DESIGNS.get("proc-vehicle-rhb-ge66")!;
const LIVERIES = ["brown", "green"];
const trisOf = (livery: string): Tri[] => { const { json, bin } = parseGlb(design.build({ livery }).toGlb("t", "vehicle")); return collectTriangles(json, bin); };
/** The extent along one axis of the paint whose every corner lies in the x span. */
const paint = (tris: Tri[], axis: 0 | 1 | 2, a: number, b: number) => {
  const v = tris.filter((t) => t.material === "paint" && t.p.every((p) => p[0] >= a - 1e-3 && p[0] <= b + 1e-3)).flatMap((t) => t.p.map((p) => p[axis]));
  return [Math.min(...v), Math.max(...v)] as const;
};

describe("the Ge 6/6 I's body", () => {
  it.each(LIVERIES)("%s: has short low hoods ahead of a tall body whose cabs taper in", (livery) => {
    const tris = trisOf(livery);
    const s = glbStats(design.build({ livery }).toGlb("t", "vehicle"));
    expect(s.max[0] - s.min[0]).toBeCloseTo(2 * GE66_HALF, 2);
    for (const e of [-1, 1]) {
      const [a, b] = e > 0 ? [3.4, 6] : [-6, -3.4];
      const [, top] = paint(tris, 1, a, b);
      expect(top).toBeGreaterThan(2.4);
      expect(top).toBeLessThan(2.65);
      const wall = tris.filter((t) => t.material === "paint" && t.p.every((p) => Math.abs(p[0] - e * 3.34) < 1e-3)).flatMap((t) => t.p);
      expect(Math.max(...wall.map((p) => p[2]))).toBeCloseTo(0.97, 3);
      expect(Math.max(...wall.map((p) => p[1]))).toBeGreaterThan(3.1);
    }
    expect(paint(tris, 2, -2, 2)[1]).toBeGreaterThan(1.35);
  });

  it("is the same engine turned by 180 degrees: grilles on one side of each hood, louvres on the other", () => {
    const tris = trisOf("brown");
    const on = (mat: string, e: number, s: number) => tris.filter((t) => t.material === mat && t.p.every((p) => e * p[0] > 3.4 && s * p[2] > 0.9)).length;
    for (const e of [-1, 1]) {
      expect(on("mesh", e, e)).toBeGreaterThan(0);
      expect(on("mesh", e, -e)).toBe(0);
      expect(on("slat", e, -e)).toBeGreaterThan(0);
      expect(on("slat", e, e)).toBe(0);
    }
  });

  it("couples by one centre buffer, with no side buffers", () => {
    const tip = trisOf("brown").flatMap((t) => t.p).filter((p) => Math.abs(p[0]) > 6.6);
    expect(tip.length).toBeGreaterThan(0);
    for (const p of tip) { expect(Math.abs(p[2])).toBeLessThan(0.3); expect(Math.abs(p[1] - 0.62)).toBeLessThan(0.2); }
  });

  it("lights three head lamps at either end", () => {
    expect(design.build().lamps()!.materials.lampHead?.role).toBe("head");
    const lens = trisOf("brown").filter((t) => t.material === "lampHead");
    for (const e of [-1, 1])
      for (const [z, y] of [[0, 2.24], [1.06, 1.49], [-1.06, 1.49]] as const)
        expect(lens.some((t) => e * t.p[0][0] > 6.2 && t.p.every((p) => Math.hypot(p[2] - z, p[1] - y) < 0.2)), `${e} ${z}`).toBe(true);
  });

  it("raises the rear pantograph and folds the front one", () => {
    const tris = trisOf("green").filter((t) => t.material === "carbon");
    expect(Math.max(...tris.filter((t) => t.p[0][0] < 0).map((t) => t.p[0][1]))).toBeGreaterThan(5.7);
    expect(Math.max(...tris.filter((t) => t.p[0][0] > 0).map((t) => t.p[0][1]))).toBeLessThan(4.3);
  });

  it.each(LIVERIES)("%s: keeps its triangle budget and has no flickering faces", (livery) => {
    const m = design.build({ livery });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(m.toGlb("t", "vehicle"))).toEqual([]);
    expect(findCoplanarOverlaps(design.buildLod({ livery }).toGlb("t", "vehicle"))).toEqual([]);
  });
});

describe("the Ge 6/6 I's running gear", () => {
  it("stands on two three-axle units over 10.35 m, no carrying axles", () => {
    expect(GE66_AXLES[0] * 2).toBeCloseTo(10.35, 6);
    expect(GE66_AXLES[0] - GE66_AXLES[2]).toBeCloseTo(3.275, 6);
    const m = design.build();
    expect(m.rig!.supports!.map((s) => s.node).sort()).toEqual(["bogie0", "bogie1"]);
    const names = m.animations().find((a) => a.name === RUNNING_CLIP)!.tracks.map((t) => t.node);
    expect(names.filter((n) => n.startsWith("wheelset-")).sort()).toEqual(Array.from({ length: 6 }, (_, i) => `wheelset-${i + 1}`));
    expect(names.filter((n) => n.startsWith("jackshaft-")).sort()).toEqual(["jackshaft-front", "jackshaft-rear"]);
  });

  it("keeps its wheels on the rails of the game's 40-stud curve", () => {
    const offsets = wheelOffsets(design.build(), 40);
    expect(offsets).toHaveLength(6);
    for (const o of offsets) expect(Math.abs(o.offset)).toBeLessThan(0.35);
  });

  it("runs the slanted and coupling rods round the crank circle in parallel motion", () => {
    const m = design.build();
    const clip = m.animations().find((a) => a.name === RUNNING_CLIP)!;
    expect(m.clipDrives()![RUNNING_CLIP]).toEqual({ drive: "distance", speed: ROLLING_SPEED });
    expect(clip.times.at(-1)).toBeCloseTo((Math.PI * 1.07) / ROLLING_SPEED, 5);
    const moved = clip.tracks.filter((t) => t.path === "translation");
    expect(moved.map((t) => t.node).sort()).toEqual(["rods-front-left", "rods-front-right", "rods-rear-left", "rods-rear-right"]);
    for (const t of moved) {
      const p = (k: number) => t.values.slice(k * 3, k * 3 + 3);
      const mid = [0, 1].map((j) => (p(0)[j]! + p(ROLLING_SAMPLES / 2)[j]!) / 2);
      for (let k = 0; k <= ROLLING_SAMPLES; k++) expect(Math.hypot(p(k)[0]! - mid[0]!, p(k)[1]! - mid[1]!)).toBeCloseTo(GE66_CRANK, 6);
      expect(p(ROLLING_SAMPLES)[0]).toBeCloseTo(p(0)[0]!, 6);
    }
  });

  it("stays free of flicker and off the ground through the cycle", () => {
    const glb = design.build().toGlb("t", "vehicle");
    const clip = (parseGlb(glb).json as { animations: Array<{ name: string }> }).animations.findIndex((a) => a.name === RUNNING_CLIP);
    for (const k of [0, 1, 4, 7, 11]) {
      const posed = poseGlb(glb, k, clip);
      expect(findCoplanarOverlaps(posed), `sample ${k}`).toEqual([]);
      expect(glbStats(posed).min[1]).toBeGreaterThan(-0.012);
    }
  });
});
