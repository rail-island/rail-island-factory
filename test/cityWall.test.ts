// The city wall set (generator/sets/cityWall.ts, docs/models/city-walls.md): every type and
// parameter combination builds, the tower rules the game places towers by, a gate leaves its
// opening clear below the clearance, the triangle budgets of the contract, the far level, and
// that a build depends on its inputs alone. The pins (test/setPins.test.ts) hold the shapes.

import { describe, expect, it } from "vitest";
import * as wall from "../generator/sets/cityWall";
import { SURFACES } from "../generator/surfaces";

const TYPES = Object.keys(wall.TYPE_META);

/** Every combination of a type's parameters. */
function combos(type: string): wall.WallParams[] {
  let out: Record<string, string>[] = [{}];
  for (const p of wall.TYPE_PARAMS[type]!) out = out.flatMap((c) => p.values.map((v) => ({ ...c, [p.name]: v.value })));
  return out;
}

/** A run of `length` studs sampled every `step`, along heading `yaw`, over `groundAt` (distance -> height). */
function stations(length: number, groundAt: (d: number) => number, yaw = 0.4, step = 2, bend = 0): wall.WallStation[] {
  const out: wall.WallStation[] = [];
  let x = 3, z = -7, h = yaw;
  for (let d = 0; d <= length + 1e-9; d += step) {
    const g = groundAt(d);
    out.push({ x, z, ground: g, low: g - 0.3 });
    x += Math.sin(h) * step; z += Math.cos(h) * step; h += bend;
  }
  return out;
}
const HILLY = (d: number): number => 4 + 2 * Math.sin(d / 5) + 0.15 * d;
const FLAT = (d: number): number => 2 + 0.05 * d;
const SITE: wall.WallSite = { x: 12, z: -4, ground: 3, low: 2.2, yaw: 0.7 };

/** Every point a piece reaches (a box's corners, a wall's corners per station, a prism's rings). */
function corners(b: wall.WallBox): wall.Vec3[] {
  if (b.shape === "box") {
    const out: wall.Vec3[] = [];
    const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const k = sy > 0 ? (b.topScale ?? 1) : 1;
      const lx = (sx * b.size.x * k) / 2, lz = (sz * b.size.z * k) / 2;
      out.push({ x: b.center.x + lx * c + lz * s, y: b.center.y + (sy * b.size.y) / 2, z: b.center.z - lx * s + lz * c });
    }
    return out;
  }
  if (b.shape === "span") {
    const dx = b.b.x - b.a.x, dz = b.b.z - b.a.z, len = Math.hypot(dx, dz) || 1;
    const px = (dz / len) * (b.w / 2), pz = (-dx / len) * (b.w / 2);
    return [b.a, b.b].flatMap((p) => [-1, 1].flatMap((s) => [-1, 1].map((t) => ({ x: p.x + s * px, y: p.y + (t * b.h) / 2, z: p.z + s * pz }))));
  }
  if (b.shape === "wall") {
    const out: wall.Vec3[] = [];
    b.points.forEach((p, i) => {
      const q = b.points[Math.min(i + 1, b.points.length - 1)]!, o = b.points[Math.max(i - 1, 0)]!;
      const tx = q.x - o.x, tz = q.z - o.z, len = Math.hypot(tx, tz) || 1;
      for (const u of [b.u0, b.u1]) for (const y of [b.bottoms[i]!, b.tops[i]!]) out.push({ x: p.x + (u * tz) / len, y, z: p.z - (u * tx) / len });
    });
    return out;
  }
  return Array.from({ length: b.sides }, (_, k) => b.yaw + (2 * Math.PI * k) / b.sides).flatMap((a) => [
    { x: b.center.x + Math.sin(a) * b.radius, y: b.center.y, z: b.center.z + Math.cos(a) * b.radius },
    { x: b.center.x + Math.sin(a) * b.topRadius, y: b.center.y + b.height, z: b.center.z + Math.cos(a) * b.topRadius },
  ]);
}

/** The pieces of a wall shape, one per segment, so a test can bound each on its own. */
function pieces(b: wall.WallBox): wall.WallBox[] {
  if (b.shape !== "wall") return [b];
  return b.points.slice(1).map((_, i) => ({ ...b, points: [b.points[i]!, b.points[i + 1]!], bottoms: [b.bottoms[i]!, b.bottoms[i + 1]!], tops: [b.tops[i]!, b.tops[i + 1]!] }));
}

/** Whether a piece is well formed: finite numbers, a part, a colour, arrays in lockstep, a known surface. */
function wellFormed(b: wall.WallBox, part: wall.WallPart): void {
  expect(b.part).toBe(part);
  expect(b.color).toHaveLength(3);
  for (const v of b.color) expect(v >= 0 && v <= 255).toBe(true);
  if (b.surface) expect(Object.keys(SURFACES)).toContain(b.surface);
  expect(JSON.stringify(b)).not.toMatch(/null|NaN|Infinity/);
  if (b.shape === "wall") {
    expect(b.points.length).toBeGreaterThanOrEqual(2);
    expect(b.bottoms).toHaveLength(b.points.length);
    expect(b.tops).toHaveLength(b.points.length);
    b.bottoms.forEach((y, i) => expect(b.tops[i]!).toBeGreaterThan(y));
    expect(b.u1).toBeGreaterThan(b.u0);
  }
  if (b.shape === "box") for (const v of [b.size.x, b.size.y, b.size.z]) expect(v).toBeGreaterThan(0);
  if (b.shape === "prism") {
    expect(b.sides).toBeGreaterThanOrEqual(3);
    expect(b.height).toBeGreaterThan(0);
  }
}

describe("the city wall set", () => {
  it("builds every type and parameter combination, at both levels", () => {
    const run = stations(40, HILLY, 0.4, 2, 0.02);
    for (const type of TYPES) {
      for (const params of combos(type)) {
        for (const detail of ["high", "low"] as const) {
          const curtain = wall.buildCurtain(type, params, run, { start: true, end: true }, detail);
          expect(curtain.length, `${type} ${JSON.stringify(params)}`).toBeGreaterThan(0);
          for (const b of curtain) wellFormed(b, "curtain");
          for (const role of ["end", "junction", "corner", "interval"] as const) {
            const tower = wall.buildTower(type, params, SITE, role, detail);
            expect(tower.length > 0).toBe(wall.TYPE_META[type]!.towers);
            for (const b of tower) wellFormed(b, "tower");
          }
          const gate = wall.buildGate(type, params, SITE, { width: 10, clearance: 9 }, detail);
          expect(gate.length).toBeGreaterThan(0);
          for (const b of gate) wellFormed(b, "gate");
        }
      }
    }
  });

  it("offers each type its own parameters, with a default among the values, and no tower parameters without towers", () => {
    expect(Object.keys(wall.TYPE_PARAMS).sort()).toEqual([...TYPES].sort());
    for (const type of TYPES) {
      const names = wall.TYPE_PARAMS[type]!.map((p) => p.name);
      for (const p of wall.TYPE_PARAMS[type]!) expect(p.values.map((v) => v.value)).toContain(p.default);
      if (!wall.TYPE_META[type]!.towers) for (const n of ["towerSpacing", "endTowers", "towerShape"]) expect(names).not.toContain(n);
    }
    expect(wall.TYPE_PARAMS.stone_medieval!.map((p) => p.name)).toEqual(["stone", "towerShape", "towerSpacing", "endTowers"]);
    expect(wall.TYPE_PARAMS.garden_wall!.map((p) => p.name)).toEqual(["finish"]);
  });

  it("reads the tower rules from the type and its parameters", () => {
    expect(wall.towerRules("garden_wall", { towerSpacing: "dense", endTowers: "yes" })).toEqual({ spacing: null, endTowers: false, junctionTowers: false });
    expect(wall.towerRules("stone_medieval")).toEqual({ spacing: 45, endTowers: true, junctionTowers: true });
    expect(wall.towerRules("stone_medieval", { towerSpacing: "dense" }).spacing).toBe(30);
    expect(wall.towerRules("stone_medieval", { towerSpacing: "sparse" }).spacing).toBe(70);
    // `none`: no interval towers, but the ends and junctions keep theirs
    expect(wall.towerRules("brick_town", { towerSpacing: "none" })).toEqual({ spacing: null, endTowers: true, junctionTowers: true });
    expect(wall.towerRules("brick_town", { endTowers: "no" })).toEqual({ spacing: 45, endTowers: false, junctionTowers: true });
    // no interval towers and no end towers: no towers at all
    expect(wall.towerRules("palisade", { towerSpacing: "none", endTowers: "no" })).toEqual({ spacing: null, endTowers: false, junctionTowers: false });
    // an unknown value builds as the default, an unknown type as the stone wall
    expect(wall.towerRules("palisade", { towerSpacing: "weekly" }).spacing).toBe(32);
    expect(wall.towerRules("no_such_wall")).toEqual(wall.towerRules("stone_medieval"));
    expect(wall.buildTower("no_such_wall", undefined, SITE, "end", "high")).toEqual(wall.buildTower("stone_medieval", {}, SITE, "end", "high"));
  });

  it("leaves a gate's opening clear below its clearance, within the wall's thickness", () => {
    for (const type of TYPES) {
      const meta = wall.TYPE_META[type]!;
      for (const params of combos(type).filter((_, i) => i % 3 === 0)) {
        for (const width of [4, 10, 18, meta.gateMaxWidth]) for (const clearance of [9, 15]) for (const detail of ["high", "low"] as const) {
          const site = { ...SITE, yaw: 2.1 };
          const sn = Math.sin(site.yaw), cs = Math.cos(site.yaw);
          // the gate's frame: along the wall, across it, up from its ground
          const frame = (p: wall.Vec3) => ({ a: (p.x - site.x) * sn + (p.z - site.z) * cs, u: (p.x - site.x) * cs - (p.z - site.z) * sn, y: p.y - site.ground });
          const label = `${type} ${JSON.stringify(params)} ${width}x${clearance} ${detail}`;
          for (const b of wall.buildGate(type, params, site, { width, clearance }, detail)) {
            for (const piece of pieces(b)) {
              const f = corners(piece).map(frame);
              const lo = (k: "a" | "u" | "y") => Math.min(...f.map((p) => p[k])), hi = (k: "a" | "u" | "y") => Math.max(...f.map((p) => p[k]));
              const inside = lo("a") < width / 2 - 1e-6 && hi("a") > -width / 2 + 1e-6
                && lo("y") < clearance - 1e-6 && hi("y") > 1e-6
                && lo("u") < meta.thickness / 2 - 1e-6 && hi("u") > -meta.thickness / 2 + 1e-6;
              expect(inside, `${label}: ${b.shape} ${b.material}`).toBe(false);
              // the gate stands within width / 2 + gateExtra, mouldings and eaves at most half a stud past it
              expect(Math.max(-lo("a"), hi("a")), label).toBeLessThanOrEqual(width / 2 + meta.gateExtra + 0.5);
            }
          }
        }
      }
    }
  });

  it("accepts at least a four-track opening on the masonry types", () => {
    expect(wall.TYPE_META.stone_medieval!.gateMaxWidth).toBeGreaterThanOrEqual(34);
    expect(wall.TYPE_META.brick_town!.gateMaxWidth).toBeGreaterThanOrEqual(34);
    for (const t of TYPES) expect(wall.TYPE_META[t]!.towerHalf > 0).toBe(wall.TYPE_META[t]!.towers);
  });

  it("follows the ground: a curtain's foundation reaches below the lowest ground, its top the type's height over it", () => {
    for (const type of TYPES) {
      const run = stations(60, HILLY);
      const boxes = wall.buildCurtain(type, {}, run, { start: false, end: false }, "high");
      const ys = boxes.flatMap((b) => corners(b).map((p) => p.y));
      expect(Math.min(...ys)).toBeLessThanOrEqual(Math.min(...run.map((s) => s.low)));
      // the highest point over each station is the type's height (logs a little over or under)
      const slab = boxes.find((b) => b.shape === "wall")!;
      if (slab && slab.shape === "wall") slab.points.forEach((p, i) => expect(slab.tops[i]! - p.y).toBeLessThanOrEqual(wall.TYPE_META[type]!.height + 1e-9));
      expect(Math.max(...ys) - Math.max(...run.map((s) => s.ground))).toBeLessThanOrEqual(wall.TYPE_META[type]!.height + 0.6);
    }
  });

  it("keeps within the triangle budgets, the far level within a tenth of them", () => {
    for (const type of TYPES) {
      for (const params of combos(type)) {
        for (const [name, ground, bend] of [["hilly", HILLY, 0.01], ["flat", FLAT, 0]] as const) {
          const run = stations(100, ground, 0.3, 2, bend);
          const high = wall.wallTriangles(wall.buildCurtain(type, params, run, { start: true, end: true }, "high"));
          const low = wall.wallTriangles(wall.buildCurtain(type, params, run, { start: true, end: true }, "low"));
          expect(high, `${type} ${name} curtain`).toBeLessThanOrEqual(2500);
          expect(low, `${type} ${name} curtain low`).toBeLessThanOrEqual(250);
          expect(low).toBeLessThan(high);
        }
        for (const role of ["end", "junction"] as const) {
          const high = wall.wallTriangles(wall.buildTower(type, params, SITE, role, "high"));
          const low = wall.wallTriangles(wall.buildTower(type, params, SITE, role, "low"));
          expect(high, `${type} tower`).toBeLessThanOrEqual(1500);
          expect(low, `${type} tower low`).toBeLessThanOrEqual(150);
          if (high) expect(low).toBeLessThan(high);
        }
        const meta = wall.TYPE_META[type]!;
        for (const width of [6, meta.gateMaxWidth]) {
          const high = wall.wallTriangles(wall.buildGate(type, params, SITE, { width, clearance: 15 }, "high"));
          const low = wall.wallTriangles(wall.buildGate(type, params, SITE, { width, clearance: 15 }, "low"));
          expect(high, `${type} gate ${width}`).toBeLessThanOrEqual(2500);
          expect(low, `${type} gate ${width} low`).toBeLessThanOrEqual(250);
          expect(low).toBeLessThan(high);
        }
      }
    }
  });

  it("builds from its inputs alone: the same pieces every time, whatever was built before", () => {
    const run = stations(50, HILLY, 1.1, 2, 0.03);
    const all = () => TYPES.map((t) => [
      wall.buildCurtain(t, { towerShape: "round" }, run, { start: true, end: false }, "high"),
      wall.buildTower(t, { towerShape: "round" }, SITE, "corner", "high"),
      wall.buildGate(t, undefined, SITE, { width: 12, clearance: 15 }, "high"),
    ]);
    const first = JSON.stringify(all());
    wall.buildCurtain("palisade", { timber: "dark" }, stations(20, FLAT), { start: false, end: true }, "low");
    expect(JSON.stringify(all())).toBe(first);
    // an unknown parameter value builds as the default
    expect(wall.buildCurtain("brick_town", { brick: "purple" }, run, { start: true, end: true }, "high"))
      .toEqual(wall.buildCurtain("brick_town", { brick: "red" }, run, { start: true, end: true }, "high"));
  });

  it("draws nothing for a stretch too short to stand, and a round tower that closes on the curtain's corners", () => {
    expect(wall.buildCurtain("stone_medieval", {}, [{ x: 0, z: 0, ground: 0, low: 0 }], { start: true, end: true }, "high")).toEqual([]);
    expect(wall.buildCurtain("stone_medieval", {}, [{ x: 0, z: 0, ground: 0, low: 0 }, { x: 0, z: 0.001, ground: 0, low: 0 }], { start: true, end: true }, "high")).toEqual([]);
    const meta = wall.TYPE_META.stone_medieval!;
    const drum = wall.buildTower("stone_medieval", { towerShape: "round" }, SITE, "end", "high").filter((b) => b.shape === "prism" && b.material === "masonry");
    const r = Math.max(...drum.map((b) => (b.shape === "prism" ? Math.min(b.radius, b.topRadius) : 0)));
    expect(r).toBeGreaterThanOrEqual(Math.hypot(meta.towerHalf, meta.thickness / 2));
  });
});
