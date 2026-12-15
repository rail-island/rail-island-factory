// The rail platform set's furnished geometry (docs/models/platform-types.md): the end
// ramps every type's deck runs down to the track's base, and nothing standing on them.

import { describe, expect, it } from "vitest";
import * as platform from "../generator/sets/platform.ts";

const CASES = platform.TYPES.flatMap((type) => (["side", "island"] as const).flatMap((kind) => [40, 120].map((length) => ({ type, kind, length }))));

describe("platform end ramps", () => {
  for (const { type, kind, length } of CASES) {
    const width = platform.platformWidth(type, kind);
    const build = platform.furnish(type, kind, length, width);
    it(`${type} ${kind} ${length}: a ramp at each end, down to the track's base`, () => {
      // regression: the deck ended in a square cut at full height
      const ramps = build.strips.filter((s) => s.slope);
      expect(ramps.map((s) => [s.slope, s.s0, s.s1])).toEqual([[1, 0, platform.END_RAMP], [-1, length - platform.END_RAMP, length]]);
      for (const r of ramps) expect([r.y0, r.u0, r.u1]).toEqual([0, ...(kind === "side" ? [0, width] : [-width / 2, width / 2])]);
      // every level strip stays between the ramps
      for (const s of build.strips.filter((st) => !st.slope)) {
        expect(s.s0).toBeGreaterThanOrEqual(platform.END_RAMP - 1e-9);
        expect(s.s1).toBeLessThanOrEqual(length - platform.END_RAMP + 1e-9);
      }
    });
    it(`${type} ${kind} ${length}: nothing stands on a ramp and no lane runs onto one`, () => {
      for (const item of build.items) {
        expect(item.s - item.ss / 2).toBeGreaterThanOrEqual(platform.END_RAMP);
        expect(item.s + item.ss / 2).toBeLessThanOrEqual(length - platform.END_RAMP);
      }
      for (const lane of platform.walkways(type, kind, length, width).lanes) {
        expect(lane.s0).toBeGreaterThan(platform.END_RAMP);
        expect(lane.s1).toBeLessThan(length - platform.END_RAMP);
      }
    });
  }
});
