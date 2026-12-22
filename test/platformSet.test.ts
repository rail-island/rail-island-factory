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

describe("platform stairwells", () => {
  const ALL = [
    ...platform.TYPES.flatMap((type) => (["side", "island"] as const).flatMap((kind) => [30, 40, 60, 99, 120, 194, 330].map((length) => ({ type, kind, length, width: platform.platformWidth(type, kind) })))),
    // islands fitted between two existing tracks
    ...platform.TYPES.flatMap((type) => [3, 4, 4.7, 5.5, 7, 12].map((width) => ({ type, kind: "island" as const, length: 120, width }))),
  ];
  for (const { type, kind, length, width } of ALL) {
    const name = `${type} ${kind} ${length} x ${width}`;
    const build = platform.furnish(type, kind, length, width);
    const walk = platform.walkways(type, kind, length, width);
    const exits = platform.exits(type, kind, length, width);
    const lanes = kind === "side" ? 1 : 2;
    /** Whether the level deck covers a point (its slab and paving). */
    const decked = (s: number, u: number): boolean => build.strips.some((st) => !st.slope && st.material === "platform" && st.y0 === 0 && s > st.s0 && s < st.s1 && u > st.u0 && u < st.u1);

    it(`${name}: is left down its stairwells, from every lane`, () => {
      // regression: a rail platform had no stairs at all, its passengers left by the ends
      const heads = new Set(exits.map((e) => e.to.s));
      expect(heads.size).toBe(length < 100 ? 1 : Math.max(2, Math.floor(length / 100)));
      expect(exits).toHaveLength(heads.size * lanes);
      for (const e of exits) {
        expect(walk.lanes.some((l) => l.u === e.at.u && e.at.s > l.s0 && e.at.s < l.s1)).toBe(true);
        // the way in is on the deck, the flight in an opening of it, ending below
        for (const p of [e.at, e.via[0]!]) expect(decked(p.s, p.u)).toBe(true);
        for (const s of [e.via[1]!.s, (e.via[1]!.s + e.to.s) / 2, e.to.s]) expect(decked(s, e.to.u)).toBe(false);
        expect(e.to.y).toBeLessThan(0);
      }
    });

    it(`${name}: nothing stands in a stairwell, its way in, a lane, a gap or a zone`, () => {
      const solid = [
        ...build.items.map((it) => ({ s0: it.s - it.ss / 2, s1: it.s + it.ss / 2, u0: it.u - it.su / 2, u1: it.u + it.su / 2, y0: it.y - it.sy / 2, y1: it.y + it.sy / 2 })),
        ...build.strips.filter((st) => !st.slope),
      ].filter((b) => b.y1 > platform.DECK_HEIGHT + 0.25 && b.y0 < platform.DECK_HEIGHT + 2);
      const hits = (s0: number, s1: number, u0: number, u1: number) => solid.filter((b) => b.s0 < s1 - 1e-6 && b.s1 > s0 + 1e-6 && b.u0 < u1 - 1e-6 && b.u1 > u0 + 1e-6);
      for (const e of exits) {
        expect(hits(e.to.s, e.at.s, e.to.u - 0.4, e.to.u + 0.4)).toEqual([]);
        expect(hits(e.at.s - 0.4, e.at.s + 0.4, Math.min(e.at.u, e.to.u), Math.max(e.at.u, e.to.u))).toEqual([]);
      }
      for (const l of walk.lanes) expect(hits(l.s0, l.s1, l.u - 0.3, l.u + 0.3)).toEqual([]);
      for (const g of walk.gaps) expect(hits(g.s - 0.4, g.s + 0.4, -width / 2, width / 2)).toEqual([]);
      if (kind === "island") expect(walk.gaps.length).toBeGreaterThan(0);
      // the zones are clear of the stairwells, and reach both ends of the level deck
      for (const z of walk.zones) for (const e of exits) {
        const apart = z.s1 <= e.to.s || z.s0 >= e.via[1]!.s || z.u1 < e.to.u - 0.5 || z.u0 > e.to.u + 0.5;
        expect(apart).toBe(true);
      }
      expect(Math.min(...walk.zones.map((z) => z.s0))).toBeLessThanOrEqual(4);
      expect(Math.max(...walk.zones.map((z) => z.s1))).toBeGreaterThanOrEqual(length - 4);
    });

    it(`${name}: stays inside its span and its triangle budget`, () => {
      const [u0, u1] = kind === "side" ? [0, width] : [-width / 2, width / 2];
      for (const st of build.strips) {
        expect(st.u1).toBeGreaterThan(st.u0);
        expect(st.s1).toBeGreaterThan(st.s0);
        expect(st.u0).toBeGreaterThanOrEqual(u0 - 1e-9);
        expect(st.u1).toBeLessThanOrEqual(u1 + 1e-9);
      }
      expect(platform.platformTriangles(build)).toBeLessThanOrEqual(platform.platformBudget(length));
    });
  }
});
