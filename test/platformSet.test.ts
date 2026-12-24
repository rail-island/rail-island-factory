// The rail platform set's furnished geometry (docs/models/platform-types.md): the end
// ramps every type's deck runs down to the track's base, and nothing standing on them.

import { describe, expect, it } from "vitest";
import { findCoplanarTriangles } from "../generator/coplanar.ts";
import { platformItemBox } from "../generator/previews/platforms.ts";
import * as platform from "../generator/sets/platform.ts";
import { stationBoxBounds, stationBoxMesh } from "../generator/sets/station.ts";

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

describe("platform parts", () => {
  const D = platform.DECK_HEIGHT;
  const SIZES = platform.TYPES.flatMap((type) => [
    ...(["side", "island"] as const).flatMap((kind) => [30, 40, 60, 90, 120, 180, 300].map((length) => ({ type, kind, length, width: platform.platformWidth(type, kind) }))),
    ...[3, 4, 5.5, 12].map((width) => ({ type, kind: "island" as const, length: 120, width })),
  ]);
  type Solid = { min: number[]; max: number[]; it: platform.PlatformItem };
  const solids = (b: platform.PlatformBuild): Solid[] => b.items.map((it) => { const [min, max] = stationBoxBounds(platformItemBox(it)); return { min, max, it }; });
  for (const { type, kind, length, width } of SIZES) {
    const name = `${type} ${kind} ${length} x ${width}`;
    const build = platform.furnish(type, kind, length, width);
    const parts = solids(build);
    const [u0, u1] = kind === "side" ? [0, width] : [-width / 2, width / 2];

    it(`${name}: no part hangs over the track or past the back`, () => {
      for (const p of parts) {
        expect(p.min[2]!, JSON.stringify(p.it)).toBeGreaterThanOrEqual(u0 - 1e-6);
        expect(p.max[2]!, JSON.stringify(p.it)).toBeLessThanOrEqual(u1 + 1e-6);
      }
    });

    it(`${name}: no post, lamp or board stands through a bench or a shelter`, () => {
      // regression: a glass shelter's lamp stood through its bench (and an island's roof),
      // long platforms' lamps and posts through benches, name board posts through the first one
      const slats = parts.filter((p) => p.it.material === "bench");
      const upright = parts.filter((p) => (p.it.material === "column" || p.it.shape === "cylinder") && p.it.sy > 0.8 && !p.it.pitch);
      for (const a of slats) for (const b of upright) {
        const apart = [0, 1, 2].some((i) => Math.min(a.max[i]!, b.max[i]!) - Math.max(a.min[i]!, b.min[i]!) <= 1e-6);
        expect(apart, `${JSON.stringify(a.it)} meets ${JSON.stringify(b.it)}`).toBe(true);
      }
      const roofs = parts.filter((p) => p.it.material === "roof");
      for (const r of roofs) for (const b of upright) {
        const inside = b.min[0]! > r.min[0]! + 0.5 && b.max[0]! < r.max[0]! - 0.5 && b.max[1]! > r.max[1]! + 0.1;
        expect(inside, `${JSON.stringify(b.it)} stands through a shelter`).toBe(false);
      }
    });

    it(`${name}: every lamp hangs on something`, () => {
      // regression: the heritage lanterns hung in the air 0.45 under the canopy
      const touch = (a: Solid, b: Solid): boolean => [0, 1, 2].every((i) => Math.min(a.max[i]!, b.max[i]!) - Math.max(a.min[i]!, b.min[i]!) >= -0.02);
      const steady = new Set(parts.filter((p) => p.min[1]! <= D + 0.02));
      const roofs = build.strips.filter((s) => s.y0 > D + 3);
      const underRoof = (p: Solid): boolean => roofs.some((r) => p.max[0]! > r.s0 && p.min[0]! < r.s1 && p.max[2]! > r.u0 && p.min[2]! < r.u1 && p.max[1]! >= Math.min(r.y0, r.y0 + (r.rise ?? 0)) - 0.05);
      for (const p of parts) if (underRoof(p)) steady.add(p);
      for (let grew = true; grew;) {
        grew = false;
        for (const p of parts) if (!steady.has(p) && [...steady].some((q) => touch(p, q))) { steady.add(p); grew = true; }
      }
      expect(parts.filter((p) => p.it.material === "lamp" && !steady.has(p)).map((p) => p.it)).toEqual([]);
    });

    it(`${name}: lays no two colours' faces in one plane`, () => {
      // the game draws a platform's pieces exactly as given: flush faces would flicker
      type V3 = [number, number, number];
      const tris: Array<{ p: [V3, V3, V3]; mat: string; name: string }> = [];
      const add = (pos: readonly number[], mat: string): void => {
        for (let i = 0; i < pos.length; i += 9) tris.push({ p: [pos.slice(i, i + 3) as V3, pos.slice(i + 3, i + 6) as V3, pos.slice(i + 6, i + 9) as V3], mat, name: mat });
      };
      for (const it of build.items) add(stationBoxMesh({ ...platformItemBox(it) }).positions, `${it.material}#${it.color.join(",")}`);
      for (const s of build.strips) {
        if (s.slope) continue;
        const run = s.u1 - s.u0, rise = s.rise ?? 0;
        // (a tilted strip as the box that lies in its top and bottom planes)
        const a = Math.atan2(rise, run);
        add(stationBoxMesh({ cx: (s.s0 + s.s1) / 2, cy: (s.y0 + s.y1 + rise) / 2, cz: (s.u0 + s.u1) / 2, sx: s.s1 - s.s0, sy: (s.y1 - s.y0) * Math.cos(a), sz: Math.hypot(run, rise), rotX: -a, color: s.color, material: "steel" }).positions, `${s.material}#${s.color.join(",")}`);
      }
      const fights = findCoplanarTriangles(tris, 0.01).filter((f) => f.normal[1] > -0.99);
      expect(fights.map((f) => `${f.materials.join(" / ")} at ${f.normal.map((v) => v.toFixed(2))} ${f.offset.toFixed(3)} (${f.area.toFixed(2)})`)).toEqual([]);
    });
  }

  it("roofs every glass shelter, on a side platform too", () => {
    // regression: a side platform's shelter roofs were wider than the platform and dropped
    for (const { type, kind, length, width } of SIZES.filter((s) => s.type === "glass_shelters")) {
      const { items } = platform.furnish(type, kind, length, width);
      const backs = items.filter((it) => it.material === "glass" && !it.detail);
      expect(items.filter((it) => it.material === "roof"), `${kind} ${length} x ${width}`).toHaveLength(backs.length);
      if (length >= 40) expect(backs.length).toBeGreaterThan(0);
    }
  });

  it("names every platform at least once, and seats its passengers", () => {
    for (const { type, kind, length, width } of SIZES.filter((s) => s.length >= 40)) {
      const { items } = platform.furnish(type, kind, length, width);
      expect(items.some((it) => it.material === "sign" && it.ss > 3), `${type} ${kind} ${length}: a name board`).toBe(true);
      expect(items.some((it) => it.material === "bench"), `${type} ${kind} ${length}: a bench`).toBe(true);
    }
  });
});
