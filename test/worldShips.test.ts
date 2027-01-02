// The world ships on the hull kit (generator/hullKit.ts, generator/worldShips*.ts,
// docs/models/world-ships.md): each at its real length and beam, standing on its
// keel at y = 0, its waterline (draftFrac of its height) on the edge between the
// bottom paint and the boot top, in its budget (25,000 triangles over 150 m, 4,000
// for small craft, else 15,000) with a distant model of at most 100 triangles that
// does not flicker; every ship has its OpenTTD entry with the cargo of its type.

import { describe, expect, it } from "vitest";
import { CARGO_SHIP_SPECS } from "../generator/worldShipsCargo";
import { SERVICE_SHIP_SPECS } from "../generator/worldShipsService";
import { PASSENGER_SHIP_SPECS } from "../generator/worldShipsPassenger";
import { SMALL_SHIP_SPECS } from "../generator/worldShipsSmall";
import { shipBudget, shipLength } from "../generator/hullKit";
import { DESIGNS } from "../generator/generate";
import { OPENTTD_TABLE } from "../generator/openttdTable";
import { proceduralId } from "../generator/modelId";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { coverageCombinations, type ParamValues } from "../generator/design";
import { sample } from "./catalogCache";
import { UNPOWERED_ACCEL } from "../generator/worldShips";
import { posable } from "../generator/rig";

const ALL = [...CARGO_SHIP_SPECS, ...SERVICE_SHIP_SPECS, ...PASSENGER_SHIP_SPECS, ...SMALL_SHIP_SPECS];

/** One build per design and parameters, shared by the tests below (the suite stays inside its time). */
const builds = new Map<string, ReturnType<(typeof ALL)[number]["build"]>>();
function built(s: (typeof ALL)[number], params: ParamValues = {}): ReturnType<(typeof ALL)[number]["build"]> {
  const key = `${s.id} ${JSON.stringify(params)}`;
  let m = builds.get(key);
  if (!m) builds.set(key, (m = s.build(params)));
  return m;
}

/** The sampled parameter combinations of a design, the defaults first. */
function combos(s: (typeof ALL)[number]): ParamValues[] {
  return sample(coverageCombinations(s.params, s.finishParams));
}

/** Each axis's [min, max] over the corners of the given materials (all when none). */
function bounds(pos: number[]): [number[], number[]] {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3]!, pos[i]!); hi[i % 3] = Math.max(hi[i % 3]!, pos[i]!); }
  return [lo, hi];
}

/** The corners of one material of a built model. */
function cornersOf(m: unknown, mat: string): number[] {
  return (m as { groups: Map<string, { pos: number[] }> }).groups.get(mat)?.pos ?? [];
}

describe("the world ships", () => {
  it("are on the spec's list, each once, in the catalog's ships with an OpenTTD entry", () => {
    const ids = ALL.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of ALL) {
      const id = proceduralId(s.id);
      const d = DESIGNS.get(id);
      expect(d, id).toBeDefined();
      expect(d!.catalog).toMatchObject({ category: "Ships", group: "ship", yaw: 180 });
      expect(OPENTTD_TABLE[id], id).toBeDefined();
      expect(OPENTTD_TABLE[id]!.capacity).toBeGreaterThan(0);
      expect(d!.references).toBe(s.id.replace(/^veh-/, ""));
    }
  });

  it("carry the cargo of their type: containers goods, tankers oil, bulkers bulk, reefers food, passenger ships passengers", () => {
    const cargo = (id: string): string => OPENTTD_TABLE[proceduralId(id)]!.cargo!;
    for (const id of ["veh-ship-triple-e", "veh-ship-emma-maersk", "veh-ship-msc-gulsun", "veh-ship-panamax-container", "veh-ship-feeder-container"]) expect(cargo(id), id).toBe("GOOD");
    for (const id of ["veh-ship-vlcc", "veh-ship-seawise-giant", "veh-ship-aframax", "veh-ship-product-tanker", "veh-ship-chemical-tanker"]) expect(cargo(id), id).toBe("OIL_");
    for (const id of ["veh-ship-capesize", "veh-ship-valemax", "veh-ship-handysize"]) expect(OPENTTD_TABLE[proceduralId(id)]!.refitClasses, id).toContain("bulk");
    expect(cargo("veh-ship-reefer")).toBe("FOOD");
    for (const s of PASSENGER_SHIP_SPECS) expect(cargo(s.id), s.id).toBe("PASS");
  });

  for (const s of ALL) {
    describe(s.id, () => {
      it.each(combos(s).map((p) => [JSON.stringify(p), p] as const))("is its real size, on its keel, in budget, its waterline on a paint edge (%s)", (_n, params: ParamValues) => {
        const spec = s.spec(params);
        const m = built(s, params);
        expect(m.triangleCount()).toBeLessThanOrEqual(shipBudget(spec));
        const [lo, hi] = bounds(m.positions());
        expect(lo[1]).toBeCloseTo(0, 5);
        if (spec.hull) {
          // the hull: as long as the ship (its spars aside), as wide as its beam
          const hull = ["bottom", "boot", "hull", "stripe"].flatMap((mat) => cornersOf(m, mat));
          const [hl, hh] = bounds(hull);
          expect(hh[0]! - hl[0]!, "length").toBeCloseTo(spec.hull.length, 0);
          expect(hh[2]! - hl[2]!, "beam").toBeLessThanOrEqual(spec.hull.beam + 0.05);
          expect(hh[2]! - hl[2]!, "beam").toBeGreaterThan(spec.hull.beam * 0.9);
          // the waterline: draftFrac of the model's height, where the bottom paint ends
          const d = DESIGNS.get(proceduralId(s.id))!;
          const variant = d.game!.variants?.find((v) => JSON.stringify(v.params) === JSON.stringify(Object.fromEntries(Object.entries(params).filter(([k, v]) => (s.params ?? []).find((p) => p.name === k)?.default !== v))));
          const frac = variant?.draftFrac ?? d.game!.draftFrac!;
          expect(frac * hi[1]!, "waterline").toBeCloseTo(spec.hull.draft, 1);
          const bottom = cornersOf(m, "bottom");
          let top = 0;
          for (let i = 1; i < bottom.length; i += 3) if (bottom[i]! <= spec.hull.draft + 1e-6) top = Math.max(top, bottom[i]!);
          expect(top).toBeCloseTo(spec.hull.draft, 3);
        } else {
          expect(hi[0]! - lo[0]!).toBeCloseTo(shipLength(spec), 0);
        }
        const lod = s.buildLod(params);
        expect(lod.triangleCount()).toBeGreaterThan(0);
        expect(lod.triangleCount()).toBeLessThanOrEqual(100);
        expect(findCoplanarOverlaps(lod.toGlb(s.id))).toEqual([]);
      });
    });
  }

  it("states where each ship meets the water: stem ahead of stern on the waterline, a half-breadth inside the beam, its screws and wheels", () => {
    for (const s of ALL) {
      const spec = s.spec();
      const w = built(s).rig?.water;
      expect(w, s.id).toBeDefined();
      const draft = spec.hull ? spec.hull.draft : 0;
      expect(w!.draft, s.id).toBeCloseTo(draft, 3);
      expect(w!.bow[1], s.id).toBeCloseTo(draft, 3);
      expect(w!.stern[1], s.id).toBeCloseTo(draft, 3);
      expect(w!.bow[0] - w!.stern[0], s.id).toBeGreaterThan(shipLength(spec) * 0.5);
      expect(w!.halfBeam, s.id).toBeGreaterThan(0);
      if (spec.hull) expect(w!.halfBeam, s.id).toBeLessThanOrEqual(spec.hull.beam / 2 + 7);
      const paddles = spec.items.filter((it) => it.k === "paddle").reduce((n, it) => n + (it.k === "paddle" && it.stern ? 1 : 2), 0);
      expect(w!.churn.filter((c) => c.kind === "paddle"), s.id).toHaveLength(paddles);
      for (const c of w!.churn) {
        expect(c.at[1], s.id).toBeCloseTo(draft, 3);
        expect(c.width, s.id).toBeGreaterThan(0);
      }
    }
  });

  it("turns the paddle wheels as parts on their shafts, not the rest of the ship", () => {
    for (const id of ["veh-ship-swiss-paddle", "veh-ship-elbe-paddle"]) {
      const s = ALL.find((x) => x.id === id)!;
      const m = built(s);
      const clip = m.animations().find((a) => a.name === "rolling");
      expect(clip, id).toBeDefined();
      expect(clip!.tracks.map((t) => t.node), id).toEqual(["paddle-wheel-0", "paddle-wheel-1"]);
      expect(m.clipDrives()!.rolling, id).toEqual({ drive: "distance", speed: 5 });
      // a water rig alone is nothing pose() moves: the bundle does not carry the rig code
      expect(posable(m.rig), id).toBe(false);
    }
  });

  it("gives a ship without an engine an acceleration of its own, and leaves the rest to the game", () => {
    for (const s of ALL) {
      const g = DESIGNS.get(proceduralId(s.id))!.game!;
      if (s.game.power > 0) expect(g.accel, s.id).toBeNull();
      else expect(g.accel, s.id).toBe(UNPOWERED_ACCEL);
    }
    expect(ALL.find((s) => s.id === "veh-ship-cutty-sark")!.game.power).toBe(0);
  });

  it("budgets 25,000 triangles for the ocean ships over 150 m, 15,000 below, 4,000 for small craft", () => {
    for (const s of ALL) {
      const spec = s.spec();
      const want = spec.small ? 4000 : shipLength(spec) > 150 ? 25_000 : 15_000;
      expect(shipBudget(spec), s.id).toBe(want);
    }
    // real sizes: the largest container ship and the largest ship ever built
    expect(shipLength(CARGO_SHIP_SPECS.find((s) => s.id === "veh-ship-triple-e")!.spec())).toBe(399);
    expect(shipLength(CARGO_SHIP_SPECS.find((s) => s.id === "veh-ship-seawise-giant")!.spec())).toBeCloseTo(458.45, 2);
  });

  it("gives every world ship its detail (the list's 100 in four batches) their fittings, detailed houses and a fair share of their budget", () => {
    for (const s of CARGO_SHIP_SPECS.slice(0, 25)) {
      const spec = s.spec();
      const kinds = new Set(spec.items.map((it) => it.k));
      expect(spec.hull?.fine, s.id).toBe(true);
      // the product tanker and the Moss carrier draw their own, in bolsters (face-product-tanker, face-ship-lng-moss)
      expect(kinds.has("anchors") || ["veh-ship-product-tanker", "veh-ship-lng-moss"].includes(s.id), `${s.id} anchors`).toBe(true);
      expect(kinds.has("bulwark") || kinds.has("mooring"), `${s.id} bulwark or mooring gear`).toBe(true);
      // every house deck has its deck edge
      expect(spec.items.some((it) => it.k === "tier" && it.lip), `${s.id} deck edges`).toBe(true);
      expect(built(s, combos(s)[0]).triangleCount(), s.id).toBeGreaterThan(shipBudget(spec) * (shipLength(spec) > 150 ? 0.15 : 0.35));
    }
    // the second batch (the list's 26th to 50th): service ships, river cargo and traditional craft
    const second = ["cable-layer", "ocean-tug", "harbour-tug", "towboat", "europaschiff", "rhine-tanker", "push-barge", "yangtze-cargo", "volga-don", "narrowboat", "thames-barge", "dhow", "junk", "felucca", "stern-trawler", "purse-seiner", "shrimp-trawler", "lobster-boat", "arktika", "polarstern", "attenborough", "hopper-dredger", "supply-vessel", "anchor-handler", "crane-vessel"];
    for (const name of second) {
      const s = ALL.find((x) => x.id === `veh-ship-${name}`)!;
      const spec = s.spec();
      expect(spec.hull?.fine, s.id).toBe(true);
      expect(spec.items.some((it) => ["anchors", "bulwark", "mooring", "fender", "strakes", "marks"].includes(it.k)), `${s.id} fittings`).toBe(true);
      expect(built(s, combos(s)[0]).triangleCount(), s.id).toBeGreaterThan(shipBudget(spec) * (spec.small ? 0.35 : shipLength(spec) > 150 ? 0.15 : 0.25));
    }
    // the third batch (the list's 51st to 75th): the last service craft and the ferries, fast craft and river boats; the Swiss
    // paddle steamer draws her rails and houses in her own module (test/face-ship-swiss-paddle.test.ts)
    const third = ["drillship", "fireboat", "rnli-shannon", "pilot-boat", "staten-island", "star-ferry", "bc-spirit", "wsf-jumbo", "sydney-first-fleet", "manly-freshwater", "bosphorus-vapur", "vaporetto", "amsterdam-ijveer", "stena-hss", "incat", "channel-ropax", "tallink-megastar", "jp-overnight-ferry", "srn4", "raketa", "jetfoil", "sternwheeler", "elbe-paddle", "bateau-mouche"];
    for (const name of third) {
      const s = ALL.find((x) => x.id === `veh-ship-${name}`)!;
      const spec = s.spec();
      if (spec.hull) expect(spec.hull.fine, s.id).toBe(true);
      expect(spec.items.some((it) => it.k === "rail"), `${s.id} railings`).toBe(true);
      expect(spec.items.some((it) => it.k === "tier" && it.lip), `${s.id} deck edges`).toBe(true);
      expect(built(s, combos(s)[0]).triangleCount(), s.id).toBeGreaterThan(shipBudget(spec) * (spec.small ? 0.4 : spec.hull ? 0.15 : 0.12));
    }
    // the last batch (the list's 76th to 100th): cruise ships and liners, river boats, tall ships, traditional and small craft;
    // SS Great Britain and the Cutty Sark draw the whole ship in their own modules (test/face-ship-ss-great-britain.test.ts, face-ship-cutty-sark.test.ts)
    const fourth = ["nile-cruiser", "kettuvallam", "amazon-riverboat", "hurtigruten", "oasis", "icon", "queen-mary-2", "olympic", "ss-united-states", "normandie", "expedition-cruise", "river-cruise", "sedov", "bluenose", "viking-longship", "voyaging-canoe", "gondola", "longtail", "superyacht", "sailing-yacht", "riva-aquarama", "fishing-cutter", "sampan"];
    for (const name of fourth) {
      const s = ALL.find((x) => x.id === `veh-ship-${name}`)!;
      const spec = s.spec();
      expect(spec.hull?.fine, s.id).toBe(true);
      expect(spec.items.some((it) => ["rail", "edgeRail", "bulwark", "strakes"].includes(it.k)), `${s.id} rails, bulwark or strakes`).toBe(true);
      expect(built(s, combos(s)[0]).triangleCount(), s.id).toBeGreaterThan(shipBudget(spec) * 0.25);
    }
    // a container ship's load draws a stack per row of boxes and its lashing bridges
    const load = CARGO_SHIP_SPECS[0]!.spec().items.flatMap((it) => (it.k === "load" ? it.items : []));
    expect(load.filter((it) => it.k === "containers").length).toBeGreaterThan(0);
    expect(load.filter((it) => it.k === "containers").every((it) => it.k === "containers" && it.rows === 2.5)).toBe(true);
    expect(load.some((it) => it.k === "lashing")).toBe(true);
  });

  it("draws a container ship's containers as a hidden stepped load part, and changes only colours with a livery", () => {
    const t = CARGO_SHIP_SPECS.find((s) => s.id === "veh-ship-triple-e")!;
    const m = t.build();
    // anything boxed or bagged; three bands of tiers, bottom first, each in five groups of bays from the stern
    expect(m.loads()).toEqual([{ part: "load-goods", commodities: ["goods", "steel", "lumber", "cement", "grain"], steps: 15 }]);
    const { json, bin } = parseGlb(m.toGlb("t", "t"));
    const tops = (fill: number) => collectTriangles(json, bin, { loads: "goods", fill }).filter((t) => t.load);
    // a third full: the bottom band only, the whole ship's length; full: the stacks' tops
    const third = tops(1 / 3), full = tops(1);
    const height = (ts: typeof full) => Math.max(...ts.flatMap((t) => t.p.map((p) => p[1])));
    const along = (ts: typeof full) => { const xs = ts.flatMap((t) => t.p.map((p) => p[0])); return Math.max(...xs) - Math.min(...xs); };
    expect(height(third)).toBeLessThan(height(full) - 10);
    expect(along(third)).toBeCloseTo(along(full), 0);
    // the ro-ro's trailers stand for what a road trailer carries, the heavy-lift's rig is one unit in two steps
    expect(CARGO_SHIP_SPECS.find((s) => s.id === "veh-ship-roro")!.build().loads()).toEqual([{ part: "load-goods", commodities: ["goods", "steel", "lumber", "cement"], steps: 9 }]);
    expect(CARGO_SHIP_SPECS.find((s) => s.id === "veh-ship-heavy-lift")!.build().loads()).toEqual([{ part: "load-goods", commodities: ["goods"], steps: 2 }]);
    // the model at rest is the empty ship: the stacks are most of the loaded one
    expect(m.exteriorTriangleCount()).toBeLessThan(m.triangleCount() * 0.7);
    for (const s of ALL.filter((x) => x.finishParams?.includes("livery"))) {
      const p = s.params!.find((q) => q.name === "livery")!;
      expect(new Set(p.values.map((v) => s.build({ livery: v.value }).triangleCount())).size, s.id).toBe(1);
    }
  });
});
