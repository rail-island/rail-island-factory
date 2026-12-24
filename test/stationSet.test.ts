// The rail station set's furnished geometry (docs/models/sets.md, "Station types"):
// every type over every track count and length the game offers stays within its
// triangle budget, keeps the loading gauge over every track clear, and builds
// finite, non-degenerate boxes.
import { describe, expect, it } from "vitest";
import * as station from "../generator/sets/station.ts";
import { PLATFORM_HEIGHT, TYPE_META, buildLayout, stationExits, stationWalkways } from "../generator/sets/station.ts";
import { findCoplanarTriangles } from "../generator/coplanar.ts";

const TRACKS = [1, 2, 3, 4, 8];
const LENGTHS = [40, 60, 120, 240];
/** The rail heads' top above the station's terrain level (the game's running surface). */
const RAIL_TOP = 1.528;

/**
 * The triangle budget of every station type (docs/models/station-types.md, "Triangle
 * budgets"): a fixed part for what a station has once (end facades, boards, the
 * depot's buildings) plus a part per stud of length per track, counting one more
 * track for the outer platforms -- 30,000 for 4 tracks of 120 studs. A station grows
 * with its size the way the trains standing in it do, and stays far below them (a
 * coach is 16,000).
 */
const BUDGET = { ends: 6000, perStud: 40 } as const;

function budget(tracks: number, length: number): number {
  return BUDGET.ends + BUDGET.perStud * length * (tracks + 1);
}

/** A box's extent in the station frame, from the mesh the game draws (kept per box). */
const extents = new WeakMap<station.StationBox, { min: number[]; max: number[] }>();
function bounds(b: station.StationBox): { min: number[]; max: number[] } {
  let e = extents.get(b);
  if (!e) {
    const [min, max] = station.stationBoxBounds(b);
    e = { min, max };
    extents.set(b, e);
  }
  return e;
}

/** A furnished station, built once for every check that reads it. */
const built = new Map<string, station.StationBox[]>();
function furnished(type: string, tracks: number, length: number): station.StationBox[] {
  const key = `${type}|${tracks}|${length}`;
  let boxes = built.get(key);
  if (!boxes) {
    boxes = station.furnish(type, length, station.buildLayout(type, tracks));
    built.set(key, boxes);
  }
  return boxes;
}

/** The lowest point of a box's mesh over the x span [x0, x1] (Infinity if none of it lies there). */
const meshes = new WeakMap<station.StationBox, number[]>();
function lowestOver(b: station.StationBox, x0: number, x1: number): number {
  let p = meshes.get(b);
  if (!p) {
    p = station.stationBoxMesh(b).positions;
    meshes.set(b, p);
  }
  let low = Infinity;
  const inside = (x: number): boolean => x >= x0 && x <= x1;
  for (let t = 0; t < p.length; t += 9) {
    for (let i = 0; i < 3; i++) {
      const ax = p[t + i * 3]!, ay = p[t + i * 3 + 1]!;
      const j = (i + 1) % 3;
      const bx = p[t + j * 3]!, by = p[t + j * 3 + 1]!;
      if (inside(ax)) low = Math.min(low, ay);
      // where the edge crosses either end of the span
      for (const x of [x0, x1]) {
        if ((ax - x) * (bx - x) < 0) low = Math.min(low, ay + ((by - ay) * (x - ax)) / (bx - ax));
      }
    }
  }
  return low;
}

/** The ballast beds' X spans of a layout. */
function ballastSpans(layout: station.StationLayout): Array<[number, number]> {
  const width = layout.rows.reduce((w, r) => w + r.width, 0);
  const out: Array<[number, number]> = [];
  let x = -width / 2;
  for (const r of layout.rows) {
    const c = x + r.width / 2;
    if (r.type === "rail") out.push([c - station.BALLAST_WIDTH / 2, c + station.BALLAST_WIDTH / 2]);
    x += r.width;
  }
  return out;
}

describe("station set: triangle budgets", () => {
  it("holds 4 tracks of 120 studs to 30,000 triangles", () => {
    expect(budget(4, 120)).toBe(30000);
  });
  for (const type of Object.keys(station.TYPE_META)) {
    it(`${type}: within the budget at every size`, () => {
      for (const tracks of TRACKS) for (const length of LENGTHS) {
        const tris = station.stationTriangles(furnished(type, tracks, length));
        expect(tris, `${type} ${tracks}x${length}`).toBeLessThanOrEqual(budget(tracks, length));
      }
    });
  }
});

describe("station set: geometry", () => {
  for (const type of Object.keys(station.TYPE_META)) {
    it(`${type}: clear gauge, finite boxes`, () => {
      const clearY = station.PLATFORM_HEIGHT + station.ROOF_HEIGHT;
      for (const tracks of TRACKS) for (const length of LENGTHS) {
        const layout = station.buildLayout(type, tracks);
        const beds = ballastSpans(layout);
        for (const b of furnished(type, tracks, length)) {
          // (plain checks: thousands of boxes a station)
          if (![b.cx, b.cy, b.cz, b.sx, b.sy, b.sz].every(Number.isFinite)) throw new Error(`${type} ${tracks}x${length}: a ${b.material} box is not finite`);
          if (!(Math.min(b.sx, b.sy, b.sz) > 0.01)) throw new Error(`${type} ${tracks}x${length}: a ${b.material} box is degenerate`);
          if (b.shape) {
            // a shape (a curved vault, a round post): its true surface over the beds,
            // where its extent says it could reach into the gauge at all
            const { min, max } = bounds(b);
            if (min[1]! >= clearY - 0.05) continue;
            for (const [a, c] of beds) {
              if (max[0]! < a + 0.2 || min[0]! > c - 0.2) continue;
              const low = lowestOver(b, a + 0.2, c - 0.2);
              if (low < clearY - 0.05) throw new Error(`${type} ${tracks}x${length}: ${b.material} ${b.shape} at x=${b.cx.toFixed(2)} reaches down to y=${low.toFixed(2)} over a track`);
            }
            continue;
          }
          const { min, max } = bounds(b);
          // the village depot's barrow crossing: planks beside and between the rails,
          // flush with their heads (the game's running surface, 1.528 up), under the wheels
          if (b.material === "wood" && max[1]! <= RAIL_TOP && !b.rotZ && !b.rotX) continue;
          // 0.2: the lower corner of a tilted slab ending at the platform edge (the
          // shared V-roof's eave) reaches a fifth of a stud past it, outside the
          // gauge; an upright box may not reach over the ballast at all (the
          // passenger kit's coping once overhung it, which the game refuses)
          const slack = b.rotZ || b.rotX ? 0.2 : 0.01;
          const over = beds.some(([a, c]) => Math.min(max[0]!, c) - Math.max(min[0]!, a) > slack);
          if (over && min[1]! < clearY - 0.05) {
            throw new Error(`${type} ${tracks}x${length}: ${b.material} box at x=${b.cx.toFixed(2)} y=${min[1]!.toFixed(2)}..${max[1]!.toFixed(2)} hangs into a track's gauge`);
          }
        }
      }
    });
  }
});

describe("station set: end ramps", () => {
  // the open-ended types run their platforms down to the terrain over their last
  // 3.5 studs: nothing standing on the deck may stand over a ramp (a bench and the
  // end masts once did)
  const RAMPED = ["platforms_only", "platforms_shared", "cantilever_wings", "concourse", "village_depot", "heritage_canopy"];
  const RAMP = 3.5;
  for (const type of RAMPED) {
    it(`${type}: keeps what stands on the deck off the ramps`, () => {
      for (const tracks of TRACKS) for (const length of LENGTHS) {
        for (const b of furnished(type, tracks, length)) {
          if (["platform", "edge", "safety"].includes(b.material)) continue;
          const { min, max } = bounds(b);
          const standing = Math.abs(min[1]! - station.PLATFORM_HEIGHT) < 0.6;
          const onRamp = Math.max(Math.abs(min[2]!), Math.abs(max[2]!)) > length / 2 - RAMP + 0.01;
          if (standing && onRamp) throw new Error(`${type} ${tracks}x${length}: ${b.material} box at z=${b.cz.toFixed(2)} stands on a ramp`);
        }
      }
    });
  }
});

describe("station set: name boards", () => {
  // the game paints the station's name across a board's faces: no post, mast, tie
  // or column may share its volume (a cantilever wing's tie once crossed one)
  const OCCLUDERS = new Set(["column", "steel"]);
  for (const type of Object.keys(station.TYPE_META)) {
    it(`${type}: keeps every name board clear of posts, masts and ties`, () => {
      for (const tracks of TRACKS) for (const length of LENGTHS) {
        const boxes = furnished(type, tracks, length);
        for (const board of boxes.filter((b) => b.label)) {
          const bb = bounds(board);
          for (const o of boxes) {
            if (o === board || !OCCLUDERS.has(o.material)) continue;
            const ob = bounds(o);
            const overlap = Math.min(...[0, 1, 2].map((i) => Math.min(bb.max[i]!, ob.max[i]!) - Math.max(bb.min[i]!, ob.min[i]!)));
            if (overlap >= 0.05) throw new Error(`${type} ${tracks}x${length}: a ${o.material} box overlaps a name board by ${overlap.toFixed(2)}`);
          }
        }
      }
    });
  }
});

describe("station set: see-through glass", () => {
  // The game draws "glass" see-through (the factory's preview draws it opaque): a
  // dark pane laid on a solid wall or frame shows the wall through it, so a window
  // in a solid wall is drawn with an opaque material. (The village depot's windows
  // once read as pale cream panels in the game.)
  for (const type of Object.keys(station.TYPE_META)) {
    it(`${type}: lays no thin glass pane on a solid face`, () => {
      for (const tracks of TRACKS) for (const length of LENGTHS) {
        const boxes = furnished(type, tracks, length);
        for (const g of boxes) {
          // flat panes and walls: a tilted slab's bounds say little about its faces
          if (g.material !== "glass" || g.rotZ || g.rotX || g.shape) continue;
          const gb = bounds(g);
          const size = [0, 1, 2].map((i) => gb.max[i]! - gb.min[i]!);
          const thin = size.indexOf(Math.min(...size));
          if (size[thin]! > 0.5) continue;
          for (const o of boxes) {
            if (o === g || o.material === "glass" || o.material === "light" || o.rotZ || o.rotX || o.shape) continue;
            const ob = bounds(o);
            const covers = [0, 1, 2].every((i) => i === thin
              || (Math.min(gb.max[i]!, ob.max[i]!) - Math.max(gb.min[i]!, ob.min[i]!)) >= 0.9 * size[i]!);
            const gap = Math.max(ob.min[thin]! - gb.max[thin]!, gb.min[thin]! - ob.max[thin]!);
            if (covers && gap <= 0.35) {
              throw new Error(`${type} ${tracks}x${length}: a glass pane at (${g.cx.toFixed(2)}, ${g.cy.toFixed(2)}, ${g.cz.toFixed(2)}) lies on a solid ${o.material} face`);
            }
          }
        }
      }
    });
  }
});


describe("station set: primitives", () => {
  // The game builds a shape's geometry from stationBoxMesh and the budget counts it
  // with stationBoxTriangles: the two must agree, and a closed shape must face out.
  const base = { cx: 1, cy: 2, cz: 3, sx: 1, sy: 2, sz: 1.5, color: [1, 2, 3] as [number, number, number], material: "steel" as const };
  const SHAPES: station.StationBox[] = [
    { ...base },
    { ...base, profile: "gable" },
    { ...base, rotZ: 0.3, rotX: -0.2 },
    { ...base, shape: "cylinder", sides: 3 },
    { ...base, shape: "cylinder", sides: 12, rotZ: 0.4, rotX: 0.2 },
    { ...base, shape: "sphere", sides: 4 },
    { ...base, shape: "sphere", sides: 10 },
    { ...base, shape: "dome", sides: 4 },
    { ...base, shape: "dome", sides: 16 },
    { ...base, shape: "bar", from: [0, 0, 0], to: [2, 3, 1], sx: 0.2, sy: 0.3 },
    { ...base, shape: "bar", sides: 6, from: [0, 0, 0], to: [0, 3, 0], sx: 0.2, sy: 0.2 },
    { ...base, shape: "arc", sides: 12, arc: { rx: 5, ry: 4, a0: Math.PI, a1: 0, thick: 0.3 } },
    { ...base, shape: "arc", sides: 5, arc: { rx: 3, ry: 3, a0: 0.2, a1: 1.4, thick: 0.6 } },
    { ...base, rotY: 0.7 },
    { ...base, rotZ: 0.3, rotX: -0.2, rotY: -1.1 },
    { ...base, shape: "cylinder", sides: 10, rotX: Math.PI / 2, rotY: Math.PI / 2 },
    { ...base, shape: "arc", sides: 8, arc: { rx: 5, ry: 4, a0: Math.PI, a1: 0, thick: 0.3 }, rotY: Math.PI / 2 },
    { ...base, shape: "ring", sides: 32, ring: { rIn: 3, rOut: 4 } },
    { ...base, shape: "ring", sides: 12, ring: { rIn: 0, rOut: 4 } },
    { ...base, shape: "ring", sides: 6, ring: { rIn: 1, rOut: 3, a0: 0, a1: Math.PI / 2 } },
    { ...base, shape: "ring", sides: 6, ring: { rIn: 0, rOut: 3, a0: -2, a1: 0.5 } },
    { ...base, shape: "ring", sides: 6, ring: { rIn: 0, rOut: 3, a0: Math.PI, a1: 1.5 * Math.PI, fillet: true } },
    { ...base, shape: "ring", sides: 6, ring: { rIn: 1, rOut: 3, a0: 0.3, a1: 1.2 }, rotY: 0.4 },
  ];
  /** The signed volume of a triangle soup: positive when every face looks out. */
  function volume(pos: number[]): number {
    let v = 0;
    for (let i = 0; i < pos.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.slice(i, i + 9) as number[];
      v += (ax! * (by! * cz! - bz! * cy!) - ay! * (bx! * cz! - bz! * cx!) + az! * (bx! * cy! - by! * cx!)) / 6;
    }
    return v;
  }
  it("counts what it draws, and every closed shape faces out", () => {
    for (const b of SHAPES) {
      const mesh = station.stationBoxMesh(b);
      expect(mesh.positions.length / 9, b.shape ?? "box").toBe(station.stationBoxTriangles(b));
      expect(mesh.normals.length).toBe(mesh.positions.length);
      expect(volume(mesh.positions), b.shape ?? "box").toBeGreaterThan(0);
    }
  });
  it("turns a box about Y last, the way three.js does, and lays a ring flat in plan", () => {
    // three.js: a turn of +90 degrees about Y takes +X to -Z
    const turned = station.stationBoxBounds({ ...base, cx: 0, cy: 0, cz: 0, sx: 4, sy: 1, sz: 1, rotY: Math.PI / 2 });
    expect(turned[0][0]).toBeCloseTo(-0.5, 6);
    expect(turned[1][2]).toBeCloseTo(2, 6);
    const ring: station.StationBox = { ...base, cx: 0, cy: 0, cz: 0, sy: 0.2, shape: "ring", sides: 16, ring: { rIn: 3, rOut: 4 } };
    const [min, max] = station.stationBoxBounds(ring);
    expect(max[1]! - min[1]!).toBeCloseTo(0.2, 6);
    expect(max[0]).toBeCloseTo(4, 6);
    // a fillet fills the corner its two end tangents meet in, and no further
    const fillet: station.StationBox = { ...ring, ring: { rIn: 0, rOut: 2, a0: Math.PI, a1: 1.5 * Math.PI, fillet: true } };
    const [fmin, fmax] = station.stationBoxBounds(fillet);
    expect([fmin[0], fmax[0], fmin[2], fmax[2]].map((v) => Math.round(v! * 1e6) / 1e6 + 0)).toEqual([-2, 0, -2, 0]);
  });
  it("draws a thin chain-link pane as one sheet, as it does thin glass", () => {
    const pane: station.StationBox = { ...base, material: "netting", sx: 10, sy: 3, sz: 0.05 };
    expect(station.isGlassPane(pane)).toBe(true);
    expect(station.stationBoxTriangles(pane)).toBe(2);
    expect(station.stationBoxMesh(pane).positions.length / 9).toBe(2);
  });
  it("draws a thin glass arc as one sheet", () => {
    const sheet: station.StationBox = { ...base, material: "glass", shape: "arc", sides: 10, arc: { rx: 5, ry: 4, a0: Math.PI, a1: 0, thick: 0.1 } };
    expect(station.stationBoxTriangles(sheet)).toBe(20);
    expect(station.stationBoxMesh(sheet).positions.length / 9).toBe(20);
  });
  it("draws every type's boxes as counted", () => {
    for (const type of Object.keys(station.TYPE_META)) {
      for (const b of station.furnish(type, 120, station.buildLayout(type, 4))) {
        expect(station.stationBoxMesh(b).positions.length / 9).toBe(station.stationBoxTriangles(b));
      }
    }
  });
});

describe("station set: flicker", () => {
  // The game draws a station's boxes exactly as given (render/StationMesh.ts in the
  // webapp), with no coplanar step: two faces of two colours lying in one plane and
  // facing one way flicker. (The grand terminus' long side flickered at the bottom:
  // the deck slab's side lay in the outer trim's plane, all along the platform.) A
  // face looking down onto the deck or the terrain is never seen and is let be.
  type V3 = [number, number, number];
  function gameTriangles(boxes: readonly station.StationBox[]): Array<{ p: [V3, V3, V3]; mat: string; name: string }> {
    const out: Array<{ p: [V3, V3, V3]; mat: string; name: string }> = [];
    for (const b of boxes) {
      if (b.depthLayer) continue;
      const pos = station.stationBoxMesh(b).positions;
      const mat = `${b.material}#${b.color.join(",")}${b.label ? " (name board)" : ""}`;
      // the game draws a glass pane and a glazed arc from both sides
      const twoSided = station.isGlassPane(b) || (b.shape === "arc" && station.arcIsSheet(b));
      for (let i = 0; i < pos.length; i += 9) {
        const a: V3 = [pos[i]!, pos[i + 1]!, pos[i + 2]!], c: V3 = [pos[i + 3]!, pos[i + 4]!, pos[i + 5]!], d: V3 = [pos[i + 6]!, pos[i + 7]!, pos[i + 8]!];
        out.push({ p: [a, c, d], mat, name: mat });
        if (twoSided) out.push({ p: [d, c, a], mat, name: mat });
      }
    }
    return out;
  }
  const SIZES = [[1, 40], [2, 60], [4, 120], [3, 240], [8, 60]] as const;
  for (const type of Object.keys(station.TYPE_META)) {
    it(`${type}: lays no two colours' faces in one plane`, () => {
      for (const [tracks, length] of SIZES) {
        const fights = findCoplanarTriangles(gameTriangles(furnished(type, tracks, length)), 0.01)
          .filter((f) => !(f.normal[1] < -0.99 && f.offset > -station.PLATFORM_HEIGHT - 0.01));
        expect(fights.map((f) => `${f.materials.join(" / ")} at ${f.normal.map((v) => v.toFixed(2))} ${f.offset.toFixed(3)} (${f.area.toFixed(2)})`), `${type} ${tracks}x${length}`).toEqual([]);
      }
    });
  }
});

describe("station walkways and exits", () => {
  // The game's crowds walk along a deck's lanes, cross an island's furniture strip at
  // its gaps, wait in its zones and leave by its exits (docs/models/station-types.md,
  // "Walkways", "Exits"); everything standing on the deck stands in one furniture
  // strip, so none of those paths runs through a bench, a shelter or a lift.
  const WALK_TRACKS = [1, 2, 3, 4, 6];
  const PH = PLATFORM_HEIGHT;
  const SLACK = 1e-6;
  type Rect = { x0: number; x1: number; z0: number; z1: number };
  type Band = { row: number; type: string; minX: number; maxX: number; left: boolean; right: boolean };

  /** The standing decks of a layout: each row with the shoulders it borrows from the tracks beside it. */
  function decks(layout: station.StationLayout): Band[] {
    const width = layout.rows.reduce((t, r) => t + r.width, 0);
    let x = -width / 2;
    const spans = layout.rows.map((r) => { const s = { ...r, minX: x, maxX: x + r.width }; x += r.width; return s; });
    return spans.flatMap((s, i) => {
      if (s.type === "rail" || s.type === "gap") return [];
      const left = spans[i - 1]?.type === "rail", right = spans[i + 1]?.type === "rail";
      return [{ row: i, type: s.type, minX: s.minX - (left ? 1.5 : 0), maxX: s.maxX + (right ? 1.5 : 0), left, right }];
    });
  }

  /**
   * What a passenger may not walk through: every box standing on the deck between a
   * kerb's height and head height (a marking, a kerb or a step is walked over), and
   * every stairwell's opening (found by its passage floor), each grown by 0.3 studs.
   */
  const obstacleCache = new Map<string, { rects: Rect[]; wells: Rect[] }>();
  function obstacles(type: string, tracks: number, length: number): { rects: Rect[]; wells: Rect[] } {
    const key = `${type}|${tracks}|${length}`;
    let o = obstacleCache.get(key);
    if (o) return o;
    const rects: Rect[] = [];
    const wells: Rect[] = [];
    for (const b of furnished(type, tracks, length)) {
      const { min, max } = bounds(b);
      if (b.material === "platform" && b.color.join() === "74,72,70" && max[1]! < 0.5) {
        wells.push({ x0: min[0]! - 0.3, x1: max[0]! + 0.3, z0: min[2]! - 0.3, z1: max[2]! + 0.3 });
        continue;
      }
      if (!(max[1]! > PH + 0.25 && min[1]! < PH + 2)) continue;
      rects.push({ x0: min[0]! - 0.3, x1: max[0]! + 0.3, z0: min[2]! - 0.3, z1: max[2]! + 0.3 });
    }
    o = { rects, wells };
    obstacleCache.set(key, o);
    return o;
  }
  /** The first obstacle a rectangle (a segment when flat) overlaps. */
  const hit = (r: Rect, obs: readonly Rect[]): Rect | undefined =>
    obs.find((o) => Math.min(o.x1, r.x1) - Math.max(o.x0, r.x0) > SLACK && Math.min(o.z1, r.z1) - Math.max(o.z0, r.z0) > SLACK
      || (r.x0 === r.x1 && r.x0 > o.x0 && r.x0 < o.x1 && Math.min(o.z1, r.z1) > Math.max(o.z0, r.z0))
      || (r.z0 === r.z1 && r.z0 > o.z0 && r.z0 < o.z1 && Math.min(o.x1, r.x1) > Math.max(o.x0, r.x0)));
  const describeHit = (o: Rect | undefined) => (o ? `x ${o.x0.toFixed(2)}..${o.x1.toFixed(2)} z ${o.z0.toFixed(2)}..${o.z1.toFixed(2)}` : "");

  for (const type of Object.keys(TYPE_META)) {
    it(`${type}: clear lanes along every edge that faces a track, waiting zones beside them, gaps across every island`, () => {
      for (const tracks of WALK_TRACKS) for (const length of LENGTHS) {
        const at = `${type} ${tracks}x${length}`;
        const layout = buildLayout(type, tracks);
        const walk = stationWalkways(type, length, layout);
        const { rects, wells } = obstacles(type, tracks, length);
        const all = [...rects, ...wells];
        for (const deck of decks(layout)) {
          if (deck.type !== "platform" && deck.type !== "island" && deck.type !== "building") continue;
          const lanes = walk.lanes.filter((l) => l.row === deck.row);
          const mid = (deck.minX + deck.maxX) / 2;
          if (deck.left && deck.right) {
            // an island: a lane either side of its strip
            expect(lanes.length, `${at} row ${deck.row}`).toBe(2);
            expect(lanes[0]!.x).toBeLessThan(mid);
            expect(lanes[1]!.x).toBeGreaterThan(mid);
          } else {
            // a side platform (or the depot's house strip): one lane, on its track side
            expect(lanes.length, `${at} row ${deck.row}`).toBe(1);
            const edge = deck.right ? deck.maxX : deck.minX, back = deck.right ? deck.minX : deck.maxX;
            expect(Math.abs(lanes[0]!.x - edge), `${at} row ${deck.row}`).toBeLessThan(Math.abs(lanes[0]!.x - back));
          }
          for (const lane of lanes) {
            if (deck.left) expect(lane.x, `${at} row ${deck.row}`).toBeGreaterThanOrEqual(deck.minX + 0.9);
            if (deck.right) expect(lane.x, `${at} row ${deck.row}`).toBeLessThanOrEqual(deck.maxX - 0.9);
            expect(lane.z1 - lane.z0).toBeGreaterThan(length / 2);
            expect(Math.max(-lane.z0, lane.z1)).toBeLessThanOrEqual(length / 2);
            const o = hit({ x0: lane.x, x1: lane.x, z0: lane.z0, z1: lane.z1 }, all);
            if (o) throw new Error(`${at}: the lane at x=${lane.x.toFixed(2)} on row ${deck.row} runs into ${describeHit(o)}`);
          }
          // zones: on the deck, clear, beside (or round) a lane of their row
          const zones = walk.zones.filter((z) => z.row === deck.row);
          expect(zones.length, `${at} row ${deck.row}`).toBeGreaterThan(0);
          for (const z of zones) {
            expect(z.minX).toBeGreaterThanOrEqual(deck.minX);
            expect(z.maxX).toBeLessThanOrEqual(deck.maxX);
            expect(z.maxX).toBeGreaterThan(z.minX);
            expect(Math.max(-z.minZ, z.maxZ)).toBeLessThanOrEqual(length / 2);
            const o = hit({ x0: z.minX, x1: z.maxX, z0: z.minZ, z1: z.maxZ }, all);
            if (o) throw new Error(`${at}: a zone on row ${deck.row} at x ${z.minX.toFixed(2)}..${z.maxX.toFixed(2)} meets ${describeHit(o)}`);
            expect(lanes.some((l) => l.x >= z.minX - SLACK && l.x <= z.maxX + SLACK && Math.min(l.z1, z.maxZ) > Math.max(l.z0, z.minZ)), `${at} row ${deck.row}`).toBe(true);
          }
          // gaps: an island's strip can be crossed at least at every stairwell, and twice
          if (deck.left && deck.right) {
            const gaps = walk.gaps.filter((g) => g.row === deck.row);
            const own = wells.filter((w) => w.x0 > deck.minX && w.x1 < deck.maxX).length;
            expect(gaps.length, `${at} row ${deck.row}`).toBeGreaterThanOrEqual(Math.max(2, own));
            for (const g of gaps) {
              const o = hit({ x0: lanes[0]!.x, x1: lanes[1]!.x, z0: g.z, z1: g.z }, all);
              if (o) throw new Error(`${at}: the gap at z=${g.z.toFixed(2)} on row ${deck.row} runs into ${describeHit(o)}`);
            }
          } else {
            expect(walk.gaps.filter((g) => g.row === deck.row)).toEqual([]);
          }
        }
        // the same every time, in a fixed order
        expect(stationWalkways(type, length, layout)).toEqual(walk);
        const sorted = (xs: number[]) => xs.every((v, i) => i === 0 || v >= xs[i - 1]!);
        expect(sorted(walk.lanes.map((l) => l.row * 1e4 + l.x))).toBe(true);
        expect(sorted(walk.gaps.map((g) => g.row * 1e4 + g.z))).toBe(true);
      }
    });

    it(`${type}: every deck is left from its lanes by stairs, a tower or a door, never by its end`, () => {
      for (const tracks of WALK_TRACKS) for (const length of LENGTHS) {
        const at = `${type} ${tracks}x${length}`;
        const layout = buildLayout(type, tracks);
        const exits = stationExits(type, length, layout);
        const { lanes } = stationWalkways(type, length, layout);
        const { rects } = obstacles(type, tracks, length);
        for (const deck of decks(layout)) {
          if (deck.type !== "platform" && deck.type !== "island" && deck.type !== "building") continue;
          expect(exits.filter((e) => e.row === deck.row).length, `${at} row ${deck.row}`).toBeGreaterThan(0);
        }
        for (const e of exits) {
          expect(["stairs", "tower", "door"]).toContain(e.kind);
          expect(e.at[1]).toBeCloseTo(PH, 6);
          // on a lane of its own row
          const lane = lanes.find((l) => l.row === e.row && Math.abs(l.x - e.at[0]) < 1e-6 && e.at[2] >= l.z0 - SLACK && e.at[2] <= l.z1 + SLACK);
          expect(lane, `${at}: a ${e.kind} exit at (${e.at[0].toFixed(2)}, ${e.at[2].toFixed(2)}) on row ${e.row}`).toBeDefined();
          // the first step off the lane, across the strip to the stair head or the tower, is clear
          const first = e.via?.[0] ?? e.to;
          if (e.kind !== "door") {
            const o = hit({ x0: Math.min(e.at[0], first[0]), x1: Math.max(e.at[0], first[0]), z0: e.at[2], z1: e.at[2] }, rects);
            if (o) throw new Error(`${at}: the way from the lane to a ${e.kind} at z=${e.at[2].toFixed(2)} runs into ${describeHit(o)}`);
          }
          if (e.kind === "stairs") expect(e.to[1]).toBeLessThan(e.at[1]);
        }
        // the same every time, in a fixed order: by row, stairs before towers before doors, along the platform
        expect(stationExits(type, length, layout)).toEqual(exits);
        const rank = { stairs: 0, tower: 1, door: 2 } as const;
        const key = (e: station.StationExit) => [e.row, rank[e.kind], e.at[2], e.at[0]];
        for (let i = 1; i < exits.length; i++) {
          const a = key(exits[i - 1]!), b = key(exits[i]!);
          const cmp = a.map((v, k) => Math.sign(v! - b[k]!)).find((s) => s !== 0) ?? 0;
          expect(cmp, `${at}: exits out of order`).toBeLessThanOrEqual(0);
        }
      }
    });
  }

  // The plain deck's narrow platforms between two tracks had no stairwell, so the game's
  // passengers for a middle track could not wait by it: each now has its own narrow wells.
  it("platforms_only: every narrow platform between two tracks has its wells, two clear lanes past them, zones, gaps and exits", () => {
    for (const tracks of [2, 3, 4, 6]) for (const length of LENGTHS) {
      const at = `platforms_only ${tracks}x${length}`;
      const layout = buildLayout("platforms_only", tracks);
      const walk = stationWalkways("platforms_only", length, layout);
      const exits = stationExits("platforms_only", length, layout);
      const { rects, wells } = obstacles("platforms_only", tracks, length);
      const all = [...rects, ...wells];
      const width = layout.rows.reduce((t, r) => t + r.width, 0);
      let x = -width / 2;
      const spans = layout.rows.map((r) => { const sp = { ...r, minX: x, maxX: x + r.width }; x += r.width; return sp; });
      let strips = 0;
      spans.forEach((sp, i) => {
        if (sp.type !== "rail" || spans[i + 1]?.type !== "rail") return;
        strips++;
        // the 3 studs between the two ballast beds, the strip on the -X track's row
        const minX = sp.maxX - 1.5, maxX = sp.maxX + 1.5, mid = sp.maxX;
        const own = wells.filter((w) => w.x0 > minX && w.x1 < maxX);
        expect(own.length, `${at} row ${i}`).toBe(length < 100 ? 1 : 2);
        const lanes = walk.lanes.filter((l) => l.row === i);
        expect(lanes.length, `${at} row ${i}`).toBe(2);
        expect(lanes[0]!.x).toBeLessThan(mid);
        expect(lanes[1]!.x).toBeGreaterThan(mid);
        for (const lane of lanes) {
          // behind the coping, and clear of the wells' railings
          expect(Math.abs(lane.x - mid)).toBeLessThan(1.1);
          expect(lane.z1 - lane.z0).toBeGreaterThan(length / 2);
          const o = hit({ x0: lane.x, x1: lane.x, z0: lane.z0, z1: lane.z1 }, all);
          if (o) throw new Error(`${at}: the lane at x=${lane.x.toFixed(2)} on row ${i} runs into ${describeHit(o)}`);
        }
        const zones = walk.zones.filter((z) => z.row === i);
        expect(zones.length, `${at} row ${i}`).toBeGreaterThan(0);
        for (const z of zones) {
          expect(z.minX).toBeGreaterThan(lanes[0]!.x);
          expect(z.maxX).toBeLessThan(lanes[1]!.x);
          const o = hit({ x0: z.minX, x1: z.maxX, z0: z.minZ, z1: z.maxZ }, all);
          if (o) throw new Error(`${at}: a zone on row ${i} meets ${describeHit(o)}`);
        }
        const gaps = walk.gaps.filter((g) => g.row === i);
        expect(gaps.length, `${at} row ${i}`).toBeGreaterThanOrEqual(2);
        for (const g of gaps) {
          const o = hit({ x0: lanes[0]!.x, x1: lanes[1]!.x, z0: g.z, z1: g.z }, all);
          if (o) throw new Error(`${at}: the gap at z=${g.z.toFixed(2)} on row ${i} runs into ${describeHit(o)}`);
        }
        // down every well, from either lane
        const off = exits.filter((e) => e.row === i);
        expect(off.length, `${at} row ${i}`).toBe(2 * own.length);
        for (const e of off) {
          expect(e.kind).toBe("stairs");
          expect(e.to[1]).toBeLessThan(0);
          expect(lanes.some((l) => Math.abs(l.x - e.at[0]) < 1e-6)).toBe(true);
        }
      });
      expect(strips).toBe(tracks - 1);
    }
  });

  it("takes a stair down below the terrain, a tower up, and the far platform of the village depot over its crossing", () => {
    const shared = stationExits("platforms_shared", 120, buildLayout("platforms_shared", 4));
    const stair = shared.find((e) => e.kind === "stairs")!;
    expect(stair.to[1]).toBeLessThan(0);
    expect(stair.via![0]![0]).not.toBeCloseTo(stair.at[0], 3);
    // a side platform of every type has its own stairwell, the plain deck's narrow ones too
    for (const type of ["platforms_only", "platforms_shared", "arch_shed", "cantilever_wings", "heritage_canopy", "grand_terminus"]) {
      const exits = stationExits(type, 120, buildLayout(type, 2));
      expect(exits.filter((e) => e.row === 0 && e.kind === "stairs").length, type).toBe(2);
    }
    const plain = station.furnish("platforms_only", 120, buildLayout("platforms_only", 2));
    const floors = plain.filter((b) => b.material === "platform" && b.color.join() === "74,72,70");
    // two on each side platform, two down the narrow platform between the tracks
    expect(floors.length).toBe(6);
    for (const f of floors) expect(f.sx).toBeLessThan(2.1);
    const towers = stationExits("concourse", 120, buildLayout("concourse", 4)).filter((e) => e.kind === "tower");
    // two ends of a tower on each of three decks, from one lane on a side platform, two on the island
    expect(towers.length).toBe(8);
    const depotLayout = buildLayout("village_depot", 3);
    const depot = stationExits("village_depot", 120, depotLayout);
    expect(depot.every((e) => e.kind === "door")).toBe(true);
    const far = depot.find((e) => e.row === 0)!;
    const house = depot.find((e) => e.row === depotLayout.rows.length - 1)!;
    expect(far.to).toEqual(house.to);
    // over the crossing: down at the far platform's edge, at rail level across all three tracks
    const low = far.via!.filter((p) => p[1] < PH);
    expect(low.length).toBe(2);
    expect(low[0]![2]).toBeCloseTo(far.at[2], 6);
    expect(Math.abs(low[1]![0] - low[0]![0])).toBeGreaterThan(20);
    expect(house.via!.length).toBe(1);
  });
});

describe("station benches", () => {
  // The game seats waiting figures on the benches: every station of these types has at
  // least one, its back away from the nearest track (a short shared station once had none
  // once the stairwell took its strip).
  const SEATED: Array<[string, number]> = [
    ["platforms_only", 1], ["platforms_shared", 1], ["cantilever_wings", 1], ["village_depot", 1], ["heritage_canopy", 1], ["grand_terminus", 3],
  ];
  for (const [type, minTracks] of SEATED) {
    it(`${type}: has a bench at every size, its back to the track`, () => {
      for (let tracks = minTracks; tracks <= 6; tracks++) for (const length of [30, 80, 200]) {
        const at = `${type} ${tracks}x${length}`;
        const layout = buildLayout(type, tracks);
        const width = layout.rows.reduce((t, r) => t + r.width, 0);
        let x = -width / 2;
        const rails = layout.rows.flatMap((r) => { const c = x + r.width / 2; x += r.width; return r.type === "rail" ? [c] : []; });
        const boxes = furnished(type, tracks, length);
        const seats = boxes.filter((b) => Math.abs(b.sy - 0.1) < 1e-9 && Math.abs(b.cy - (PLATFORM_HEIGHT + 0.86)) < 1e-9 && b.sz > 2)
          // (of the three slats the middle one, whose neighbours lie either side of it)
          .filter((b, _, all) => [-1, 1].every((e) => all.some((o) => o.cz === b.cz && Math.abs(o.cx - b.cx - e * (b.sx + 0.07)) < 1e-6)));
        expect(seats.length, at).toBeGreaterThan(0);
        for (const s of seats) {
          const back = boxes.find((b) => Math.abs(b.sy - 0.26) < 1e-9 && Math.abs(b.cy - (PLATFORM_HEIGHT + 1.24)) < 1e-9 && b.cz === s.cz && b.sz === s.sz && Math.abs(b.cx - s.cx) < 3 * s.sx);
          expect(back, `${at}: the back of the bench at (${s.cx.toFixed(2)}, ${s.cz.toFixed(2)})`).toBeDefined();
          const track = rails.reduce((a, t) => (Math.abs(t - s.cx) < Math.abs(a - s.cx) ? t : a));
          expect(Math.abs(back!.cx - track), `${at}: the bench at (${s.cx.toFixed(2)}, ${s.cz.toFixed(2)}) turns its back to the track`).toBeGreaterThan(Math.abs(s.cx - track));
        }
      }
    });
  }
});

describe("station details", () => {
  const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol;

  it("arch_shed: stands no downpipe in front of an end pier", () => {
    // regression: the last valley downpipe stood 1 stud outside the +Z end pier
    for (let tracks = 3; tracks <= 8; tracks++) for (const length of LENGTHS) {
      const boxes = furnished("arch_shed", tracks, length);
      const piers = boxes.filter((b) => b.material === "brick" && b.lod === "support");
      const pipes = boxes.filter((b) => b.shape === "cylinder" && b.sx === 0.24 && b.sy > 4);
      expect(pipes.length).toBeGreaterThan(0);
      for (const pipe of pipes) {
        const line = piers.filter((p) => near(p.cx, pipe.cx, 0.01));
        expect(Math.abs(pipe.cz), `${tracks}x${length}`).toBeLessThan(Math.max(...line.map((p) => Math.abs(p.cz))));
      }
    }
  });

  it("village_depot: every awning bracket starts in a wall", () => {
    // regression: the brackets beside the waiting room stopped 0.2 short of its wall
    for (const tracks of TRACKS) for (const length of LENGTHS) {
      const boxes = furnished("village_depot", tracks, length);
      const walls = boxes.filter((b) => b.lod === "shell" && b.material === "brick" && !b.profile && b.sz > 4).map(bounds);
      const brackets = boxes.filter((b) => b.shape === "bar" && b.lod === "support");
      for (const b of brackets) {
        const [x, y, z] = b.from!;
        expect(walls.some((w) => x >= w.min[0]! && x <= w.max[0]! && y >= w.min[1]! && y <= w.max[1]! && z >= w.min[2]! && z <= w.max[2]!), `${tracks}x${length}: the bracket at z ${z.toFixed(2)}`).toBe(true);
      }
    }
  });

  it("village_depot: a window's pane stands clear of its frame", () => {
    // regression: 0.02 proud, a pane was buried in its frame by the preview's growth of
    // each material (up to 0.08), and every window read as a blank cream panel
    const boxes = furnished("village_depot", 4, 120);
    const frames = boxes.filter((b) => near(b.sx, 0.16, 1e-9) && b.material === "wood" && b.color[0] > 200 && b.sy > 1);
    const panes = boxes.filter((b) => !b.shape && b.material === "steel" && near(b.sx, 0.16, 1e-9) && b.sy > 1);
    expect(panes.length).toBeGreaterThan(10);
    for (const pane of panes) {
      const frame = frames.find((f) => f.cy === pane.cy && f.cz === pane.cz && near(f.cx, pane.cx, 0.3))!;
      expect(frame).toBeDefined();
      expect(Math.abs(pane.cx - frame.cx)).toBeGreaterThanOrEqual(0.055);
    }
  });

  it("grand_terminus: the gable's stone ends inside its archivolt, no step and no gap below it", () => {
    // regression: the gable climbed in steps under a smooth arch, dark gaps between them
    for (const tracks of TRACKS) for (const length of [40, 120]) {
      const boxes = furnished("grand_terminus", tracks, length);
      for (const arch of boxes.filter((b) => b.shape === "arc" && b.material === "brick")) {
        const { rx, ry, thick } = arch.arc!;
        const at = (x: number, r: number): number => arch.cy + (ry + r) * Math.sqrt(Math.max(0, 1 - ((x - arch.cx) / (rx + r)) ** 2));
        const wall = boxes.filter((b) => b.lod === "shell" && !b.shape && !b.rotZ && near(b.cz, arch.cz, 0.2) && near(b.cx, arch.cx, rx) && (b.material === "glass" || b.sz === 0.9) && b.cy > arch.cy);
        for (const b of wall) {
          const top = b.cy + b.sy / 2;
          // (a pane and the sill under it share a column: only the uppermost piece reaches the arch)
          if (wall.some((o) => o !== b && near(o.cx, b.cx, 0.01) && o.cy > b.cy)) continue;
          for (const x of [b.cx - b.sx / 2, b.cx + b.sx / 2]) {
            expect(top, `${tracks}x${length} at x ${x.toFixed(2)}: a gap under the arch`).toBeGreaterThanOrEqual(at(x, -thick / 2) - 0.02);
            if (Math.abs(x - arch.cx) < rx) expect(top, `${tracks}x${length} at x ${x.toFixed(2)}: a step over the arch`).toBeLessThanOrEqual(at(x, thick / 2) + 0.02);
          }
        }
      }
    }
  });

  it("concourse: lays no slab across a stair tower", () => {
    // the tower's transoms run round its glass; they once were solid plates through the flights
    for (const tracks of TRACKS) {
      const boxes = furnished("concourse", tracks, 120);
      for (const tower of boxes.filter((b) => b.material === "glass" && near(b.sz, 9.2, 1e-9) && b.sx > 2)) {
        const t = bounds(tower);
        for (const b of boxes) {
          if (b === tower || b.material !== "steel" || b.shape) continue;
          const o = bounds(b);
          if (o.min[1]! < t.min[1]! + 1 || o.max[1]! > t.max[1]! - 1) continue;
          expect(o.min[0]! < tower.cx && o.max[0]! > tower.cx && o.min[2]! < 0 && o.max[2]! > 0, `${tracks}: a plate at y ${b.cy.toFixed(2)}`).toBe(false);
        }
      }
    }
  });
});
