// The OBB 1189 Krokodil's running animation (generator/atObb1189.ts): the "running"
// clip turns every wheelset and both jackshafts by distance and carries each side's
// coupling rods and vertical link round the crank circle in parallel motion.
// See docs/models/austria-locos.md and docs/models/animation.md.

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { poseGlb } from "../generator/glbPose";
import { glbStats } from "../generator/glbStats";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { RUNNING_CLIP } from "../generator/steamGear";
import { ROLLING_SAMPLES, ROLLING_SPEED } from "../generator/rolling";

const design = DESIGNS.get("proc-vehicle-obb-1189")!;

describe("the OBB 1189's lights", () => {
  it("lights its headlights and the top light at both ends (regression: its lamp lens was untagged)", () => {
    const m = design.build();
    const lamps = m.lamps()!;
    expect(lamps).not.toBeNull();
    expect(lamps.materials.lampHead?.role).toBe("head");
    // both hoods' lenses and both cabs' top lights: lamp triangles at either end of the model
    const { json, bin } = parseGlb(m.toGlb("t", "vehicle"));
    const xs = collectTriangles(json, bin).filter((t) => t.material === "lampHead").map((t) => (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3);
    expect(xs.some((x) => x > lamps.midX + 8)).toBe(true);
    expect(xs.some((x) => x < lamps.midX - 8)).toBe(true);
  });
});

describe("the OBB 1189's running gear", () => {
  it("turns its wheelsets and jackshafts and moves its rods by distance, one driver turn a cycle", () => {
    const m = design.build();
    const clip = m.animations().find((a) => a.name === RUNNING_CLIP)!;
    expect(clip).toBeDefined();
    expect(m.clipDrives()![RUNNING_CLIP]).toEqual({ drive: "distance", speed: ROLLING_SPEED });
    expect(clip.times).toHaveLength(ROLLING_SAMPLES + 1);
    expect(clip.times.at(-1)).toBeCloseTo((Math.PI * 1.35) / ROLLING_SPEED, 5);
    const rot = clip.tracks.filter((t) => t.path === "rotation").map((t) => t.node).sort();
    expect(rot).toEqual(["driver-front-1", "driver-front-2", "driver-front-3", "driver-rear-1", "driver-rear-2", "driver-rear-3", "jackshaft-front", "jackshaft-rear", "pony-front", "pony-rear"].sort());
    const moved = clip.tracks.filter((t) => t.path === "translation");
    expect(moved.map((t) => t.node).sort()).toEqual(["rods-front-left", "rods-front-right", "rods-rear-left", "rods-rear-right"]);
    // parallel motion: each rod part runs round a circle of the crank radius and closes the loop
    for (const t of moved) {
      const p = (k: number) => t.values.slice(k * 3, k * 3 + 3);
      const c = [0, 1].map((j) => (p(0)[j]! + p(ROLLING_SAMPLES / 2)[j]!) / 2);
      for (let k = 0; k <= ROLLING_SAMPLES; k++) expect(Math.hypot(p(k)[0]! - c[0]!, p(k)[1]! - c[1]!)).toBeCloseTo(0.3, 6);
      expect(p(ROLLING_SAMPLES)[0]).toBeCloseTo(p(0)[0]!, 6);
      expect(p(ROLLING_SAMPLES)[1]).toBeCloseTo(p(0)[1]!, 6);
    }
  });

  it("stays free of flicker and on its wheels through the cycle (the liveries share the running gear)", () => {
    const glb = design.build().toGlb("t", "vehicle");
    const clip = (parseGlb(glb).json as { animations: Array<{ name: string }> }).animations.findIndex((a) => a.name === RUNNING_CLIP);
    const rest = glbStats(glb);
    for (const k of [1, 4, 7, 11]) {
      const posed = poseGlb(glb, k, clip);
      expect(findCoplanarOverlaps(posed), `sample ${k}`).toEqual([]);
      const s = glbStats(posed);
      expect(s.min[1]).toBeGreaterThan(rest.min[1] - 0.012);
      expect(s.triangles).toBe(rest.triangles);
    }
  });
});
