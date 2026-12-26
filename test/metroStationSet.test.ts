// The metro station set's geometry (docs/models/metro-stations.md): the decks, the halls
// and the street entrances, at every width the game asks for and with every parameter.

import { describe, expect, it } from "vitest";
import { findCoplanarTriangles } from "../generator/coplanar.ts";
import { platformItemBox } from "../generator/previews/platforms.ts";
import { metroSite } from "../generator/previews/metroStations.ts";
import * as metro from "../generator/sets/metroStation.ts";
import * as platform from "../generator/sets/platform.ts";
import { stationBoxBounds, stationBoxMesh, type StationBox } from "../generator/sets/station.ts";

type V3 = [number, number, number];
type Piece = { strips: readonly metro.MetroStrip[]; items: readonly metro.MetroItem[] };
const D = metro.DECK_HEIGHT;
const boxOf = (it: metro.MetroItem): StationBox => platformItemBox(it as Parameters<typeof platformItemBox>[0]);

/**
 * Every two colours' faces of a build lying in one plane, but for the ones nobody can see:
 * those facing down onto what they stand on, and those a `hidden` test names.
 */
function fights(build: Piece, hidden: (normal: V3, offset: number) => boolean = () => false): string[] {
  const tris: Array<{ p: [V3, V3, V3]; mat: string; name: string }> = [];
  const add = (b: StationBox, mat: string): void => {
    const pos = stationBoxMesh(b).positions;
    for (let i = 0; i < pos.length; i += 9) tris.push({ p: [pos.slice(i, i + 3) as V3, pos.slice(i + 3, i + 6) as V3, pos.slice(i + 6, i + 9) as V3], mat, name: mat });
  };
  for (const it of build.items) add(boxOf(it), `${it.material}#${it.color.join(",")}`);
  for (const s of build.strips) {
    if (s.slope) continue;
    const run = s.u1 - s.u0, rise = s.rise ?? 0, a = Math.atan2(rise, run);
    add({ cx: (s.s0 + s.s1) / 2, cy: (s.y0 + s.y1 + rise) / 2, cz: (s.u0 + s.u1) / 2, sx: s.s1 - s.s0, sy: (s.y1 - s.y0) * Math.cos(a), sz: Math.hypot(run, rise), rotX: -a, color: s.color, material: "steel" }, `${s.material}#${s.color.join(",")}`);
  }
  return findCoplanarTriangles(tris, 0.02).filter((f) => !hidden(f.normal as V3, f.offset)).map((f) => `${f.materials.join(" / ")} at ${f.normal.map((v) => v.toFixed(2))} ${f.offset.toFixed(3)} (${f.area.toFixed(2)})`);
}

/** Every value of every parameter of a type, each alone. */
const variants = (type: string): Array<Record<string, string>> => [{}, ...metro.TYPE_PARAMS[type]!.flatMap((p) => p.values.map((v) => ({ [p.name]: v.value })))];

describe("metro station types", () => {
  it("share no id with the platform types: one stored field names either", () => {
    for (const id of metro.TYPES) expect(platform.TYPES).not.toContain(id);
  });
  it("offer parameters whose default is one of their values, unknown values drawn as it", () => {
    for (const type of metro.TYPES) {
      const params = metro.TYPE_PARAMS[type]!;
      expect(params.map((p) => p.name)).toContain("colour");
      for (const p of params) expect(p.values.map((v) => v.value)).toContain(p.default);
      const site = metroSite(type, "two", 60);
      expect(metro.hall(type, site, { colour: "no-such", nothing: "x" })).toEqual(metro.hall(type, site));
      // every value draws something else somewhere
      const all = (v: Record<string, string>): string => JSON.stringify([metro.hall(type, site, v), metro.furnish(type, "island", 60, 10, v)]);
      for (const p of params) expect(new Set(p.values.map((v) => all({ [p.name]: v.value }))).size, `${type} ${p.name}`).toBe(p.values.length);
    }
  });
});

describe("metro platforms", () => {
  const SIZES = metro.TYPES.flatMap((type) => [
    ...(["side", "island"] as const).flatMap((kind) => [30, 40, 60, 79, 120, 194, 330].map((length) => ({ type, kind, length, width: metro.platformWidth(type, kind) }))),
    // a ground platform's own width, an island fitted between two existing tracks
    { type, kind: "side" as const, length: 60, width: 4 },
    ...[3, 4, 4.7, 5.5, 7, 12].map((width) => ({ type, kind: "island" as const, length: 120, width })),
  ]);
  for (const { type, kind, length, width } of SIZES) {
    const name = `${type} ${kind} ${length} x ${width}`;
    const build = metro.furnish(type, kind, length, width);
    const [u0, u1] = kind === "side" ? [0, width] : [-width / 2, width / 2];

    it(`${name}: stays over its own deck, under the ceiling and in its budget`, () => {
      for (const s of build.strips) {
        expect([s.u1 > s.u0, s.s1 > s.s0, s.u0 >= u0 - 1e-9, s.u1 <= u1 + 1e-9, s.y1 <= metro.HALL_CEILING + 1e-9], JSON.stringify(s)).toEqual([true, true, true, true, true]);
      }
      for (const it of build.items) {
        const [min, max] = stationBoxBounds(boxOf(it));
        expect(min[2]!, JSON.stringify(it)).toBeGreaterThanOrEqual(u0 - 1e-6);
        expect(max[2]!, JSON.stringify(it)).toBeLessThanOrEqual(u1 + 1e-6);
        expect(min[0]!).toBeGreaterThanOrEqual(metro.END_RAMP - 0.01);
        expect(max[0]!).toBeLessThanOrEqual(length - metro.END_RAMP + 0.01);
        expect(max[1]!).toBeLessThanOrEqual(metro.HALL_CEILING + 1e-6);
      }
      expect(metro.metroTriangles(build)).toBeLessThanOrEqual(metro.metroBudget(length));
    });

    it(`${name}: is left up an escalator from every lane, and nothing stands in the way`, () => {
      const exits = metro.exits(type, kind, length, width);
      const walk = metro.walkways(type, kind, length, width);
      expect(exits.length).toBeGreaterThan(0);
      const solid = [
        ...build.items.map((it) => ({ s0: it.s - it.ss / 2, s1: it.s + it.ss / 2, u0: it.u - it.su / 2, u1: it.u + it.su / 2, y0: it.y - it.sy / 2, y1: it.y + it.sy / 2 })),
        ...build.strips.filter((s) => s.y0 > 0),
      ].filter((b) => b.y1 > D + 0.25 && b.y0 < D + 2);
      const hits = (a: number, b: number, c: number, d: number) => solid.filter((x) => x.s0 < b - 1e-6 && x.s1 > a + 1e-6 && x.u0 < d - 1e-6 && x.u1 > c + 1e-6);
      for (const e of exits) {
        expect(walk.lanes.some((l) => l.u === e.at.u && e.at.s > l.s0 && e.at.s < l.s1)).toBe(true);
        expect(e.to.y).toBeGreaterThan(D + 4);
        expect(hits(e.at.s - 0.4, e.at.s + 0.4, Math.min(e.at.u, e.to.u), Math.max(e.at.u, e.to.u))).toEqual([]);
      }
      for (const l of walk.lanes) expect(hits(l.s0, l.s1, l.u - 0.3, l.u + 0.3)).toEqual([]);
      for (const g of walk.gaps) expect(hits(g.s - 0.4, g.s + 0.4, -width / 2, width / 2)).toEqual([]);
      for (const z of walk.zones) expect(hits(z.s0, z.s1, z.u0, z.u1).filter((b) => b.s1 - b.s0 > 4)).toEqual([]);
    });
  }
  for (const type of metro.TYPES) {
    it(`${type}: lays no two colours' faces in one plane, whatever its parameters`, () => {
      for (const v of variants(type)) for (const kind of ["side", "island"] as const) {
        expect(fights(metro.furnish(type, kind, 60, metro.platformWidth(type, kind), v), (n) => n[1] < -0.99), `${JSON.stringify(v)} ${kind}`).toEqual([]);
      }
    });
  }
});

describe("metro halls", () => {
  const C = metro.HALL_CEILING;
  // one rail, two, a second platform on one side only, a narrow fitted island
  const SITES: Array<[string, metro.MetroHallSite]> = [
    ...metro.TYPES.map((t): [string, metro.MetroHallSite] => [`${t}'s two rails`, metroSite(t, "two", 60)]),
    ["one rail", metroSite("tiled_hall", "one", 60)],
    ["one side", { length: 45, halfWidth: 6.5, ceiling: C, tracks: [2.5], platforms: [[-6.5, -1.5]] }],
    ["a narrow island", { length: 80, halfWidth: 9, ceiling: C, tracks: [-5.5, 5.5], platforms: [[-1.5, 1.5]] }],
    ["a short one", { length: 12, halfWidth: 13, ceiling: C, tracks: [-9, 9], platforms: [[-5, 5]] }],
  ];
  for (const type of metro.TYPES) for (const [what, site] of SITES) {
    it(`${type}, ${what}: closes the hall and leaves the trains and passengers their room`, () => {
      for (const v of variants(type)) {
        const h = metro.hall(type, site, v);
        const solids = [
          ...h.items.map((it) => { const [a, b] = stationBoxBounds(boxOf(it)); return { s0: a[0]!, s1: b[0]!, u0: a[2]!, u1: b[2]!, y0: a[1]!, y1: b[1]!, it: JSON.stringify(it) }; }),
          ...h.strips.map((s) => ({ s0: s.s0, s1: s.s1, u0: s.u0, u1: s.u1, y0: s.y0 + Math.min(0, s.rise ?? 0), y1: s.y1 + Math.max(0, s.rise ?? 0), it: JSON.stringify(s), ...(s.rise ? { rise: s.rise } : {}) })),
        ];
        for (const b of solids) {
          expect([b.s0 >= -0.02, b.s1 <= site.length + 0.02], b.it).toEqual([true, true]);
          for (const { height, half } of metro.TRACK_CLEARANCE) for (const t of site.tracks) {
            if (b.u1 > t - half + 0.01 && b.u0 < t + half - 0.01 && !("rise" in b)) expect(b.y0, `${JSON.stringify(v)} over a track: ${b.it}`).toBeGreaterThanOrEqual(height);
          }
          for (const [p, q] of site.platforms) if (b.u1 > p + 1.05 && b.u0 < q - 1.05) expect(b.y0, `${JSON.stringify(v)} over a platform: ${b.it}`).toBeGreaterThan(D + 4);
        }
        // a slope of the vault, where the clearance's own edge meets it
        for (const s of h.strips) if (s.rise) for (const { height, half } of metro.TRACK_CLEARANCE) for (const t of site.tracks) for (const u of [t - half, t, t + half]) {
          if (u >= s.u0 && u <= s.u1) expect(s.y0 + (s.rise * (u - s.u0)) / (s.u1 - s.u0), `${JSON.stringify(v)} vault over a track at ${u}`).toBeGreaterThanOrEqual(height);
        }
        // the shell: a wall each side and something overhead at every u
        const shell = h.strips.filter((s) => s.s0 <= 0 && s.s1 >= site.length);
        for (let u = -site.halfWidth + 0.1; u < site.halfWidth; u += 0.5) expect(shell.some((s) => s.u0 <= u && s.u1 >= u && s.y0 > 4), `open above ${u}`).toBe(true);
        for (const k of [-1, 1]) for (let y = 0; y < C; y += 0.5) expect(shell.some((s) => s.y0 <= y && s.y1 >= y && (k < 0 ? s.u0 < -site.halfWidth && s.u1 >= -site.halfWidth - 1e-9 : s.u1 > site.halfWidth && s.u0 <= site.halfWidth + 1e-9)), `open wall at ${y}`).toBe(true);
        expect(metro.metroTriangles(h)).toBeLessThanOrEqual(metro.metroBudget(site.length));
      }
    });
  }
  for (const type of metro.TYPES) {
    it(`${type}: names the station on both walls, whatever its length`, () => {
      for (const length of [30, 60, 200]) {
        const boards = metro.hall(type, { ...metroSite(type, "two", length) }).items.filter((it) => it.label && it.ss > 1);
        for (const k of [-1, 1]) expect(boards.filter((b) => Math.sign(b.u) === k).length).toBeGreaterThan(0);
        for (const b of boards) expect(b.ink).toBeDefined();
      }
    });
    it(`${type}: hangs nothing of the wall across a name`, () => {
      // regression: the vault's ribs stood out over the boards and cut the name in two
      for (const v of variants(type)) for (const rails of ["one", "two"]) {
        const h = metro.hall(type, metroSite(type, rails, 90), v), half = metroSite(type, rails, 90).halfWidth;
        const boxes = h.items.map((it) => ({ it, b: stationBoxBounds(boxOf(it)) }));
        for (const { it: name, b: [a, b] } of boxes.filter(({ it }) => it.label && it.ss > 1)) {
          const face = Math.min(Math.abs(a[2]!), Math.abs(b[2]!));
          for (const { it, b: [p, q] } of boxes) {
            if (it === name || Math.sign(it.u) !== Math.sign(name.u)) continue;
            const inner = Math.min(Math.abs(p[2]!), Math.abs(q[2]!)), outer = Math.max(Math.abs(p[2]!), Math.abs(q[2]!));
            const over = p[0]! < b[0]! - 0.01 && q[0]! > a[0]! + 0.01 && p[1]! < b[1]! - 0.01 && q[1]! > a[1]! + 0.01;
            expect(over && outer > half - 0.6 && inner < face - 0.005, `${JSON.stringify(v)} ${rails}: ${JSON.stringify(it)}`).toBe(false);
          }
        }
      }
    });
    it(`${type}: lays no two colours' faces in one plane, whatever its parameters`, () => {
      for (const v of variants(type)) for (const rails of ["one", "two"]) {
        // a fixture's back lies against the wall or the ceiling it hangs on
        const site = metroSite(type, rails, 60);
        const back = (n: V3, at: number): boolean => (Math.abs(n[2]) > 0.99 && at > site.halfWidth - 0.03) || (n[1] > 0.99 && at > C - 0.01);
        expect(fights(metro.hall(type, site, v), back), `${JSON.stringify(v)} ${rails}`).toEqual([]);
      }
    });
  }
});

describe("metro entrances", () => {
  for (const type of metro.TYPES) for (const width of [metro.ENTRANCE.slim, metro.ENTRANCE.full]) {
    it(`${type} ${width}: stands on its own ground, its stairs open to the street, with its name`, () => {
      const boxes = metro.entrance(type, width) as StationBox[];
      expect(boxes.some((b) => b.label)).toBe(true);
      expect(boxes.length * 12).toBeLessThan(1200);
      for (const b of boxes) {
        const [min, max] = stationBoxBounds(b);
        // the pole's sign may reach over the pavement, above a head
        const over = min[1]! > 3 ? 0.7 : 0.05;
        expect(Math.max(-min[0]!, max[0]!), JSON.stringify(b)).toBeLessThanOrEqual(width / 2 + over);
        expect(Math.max(-min[2]!, max[2]!), JSON.stringify(b)).toBeLessThanOrEqual(metro.ENTRANCE.length / 2 + 0.7);
        // the way down: a head's height clear from the pavement to the stairs' middle
        if (min[0]! < 0.4 && max[0]! > -0.4 && max[2]! > 0.5) expect(max[1]! < 0.2 || min[1]! > 2.4, JSON.stringify(b)).toBe(true);
      }
    });
  }
});
