// What makes the BR Standard 9F recognisable (docs/models/recognisable-steam.md, br-9f).

import { describe, expect, it } from "vitest";
import { br9fSpec } from "../generator/br9f";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { br9f, br9fLod } from "../generator/worldSteamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string, livery: string) => {
  const glb = toGlb("proc-vehicle-br-9f", br9f({ unit, livery }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Span = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles of a material wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string, x: Span, y: Span, z: Span = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));

describe("the BR 9F", () => {
  const black = built("locomotive", "brBlack");
  const star = built("locomotive", "eveningStar");
  const tender = built("tender", "eveningStar");
  const [E, T] = [13.1 / 2, 7.068 / 2];
  const on = (mat: string, x: Span, y: Span, z?: Span) => within(black.tris, E, mat, x, y, z);

  it("shows daylight between the high boiler and the frames over the coupled wheels", () => {
    // rays straight across, between the frames' top and the boiler's underside, behind the valve gear
    const across = (x: number, y: number) => black.tris.some((t) => {
      const [a, b, c] = t.p.map((q) => [E - q[0], q[1]] as const);
      const side = (p: readonly number[], q: readonly number[]) => (q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!);
      const s = [side(a!, b!), side(b!, c!), side(c!, a!)];
      return s.every((v) => v > 0) || s.every((v) => v < 0);
    });
    let open = 0;
    for (let x = 6.8; x < 8.8; x += 0.05) for (const y of [1.72, 1.8]) if (!across(x, y)) open++;
    expect(open).toBeGreaterThan(40);
  });

  it("closes the smokebox with a shallow door on two short straps, its number under the handrail", () => {
    const door = triBounds(on("door", [1.2, 1.5], [2, 3.7]));
    expect(door.max[2] - door.min[2]).toBeGreaterThan(1.4);
    for (const y of [[3.05, 3.2], [2.55, 2.7]] as Span[]) {
      const strap = triBounds(on("fitting", [1.2, 1.5], y, [-0.72, -0.1]));
      expect(strap.min[2]).toBeLessThan(-0.65);
    }
    const figures = triBounds(on("white", [1.2, 1.4], [3.0, 3.3], [-0.4, 0.4]));
    expect(figures.max[2] - figures.min[2]).toBeGreaterThan(0.4);
    expect(figures.min[1]).toBeGreaterThan(3.05);
  });

  it("stands the deflectors on the front platform, ahead of the smokebox door", () => {
    for (const s of [-1, 1]) {
      const plate = triBounds(on("shield", [0.5, 3], [1.28, 3.5], s > 0 ? [1.18, 1.21] : [-1.21, -1.18]));
      expect(E - plate.max[0]).toBeCloseTo(0.64, 2);
      expect(E - plate.min[0]).toBeCloseTo(2.93, 2);
      expect(plate.max[1]).toBeCloseTo(3.42, 2);
      expect(plate.min[1]).toBeLessThan(1.32);
    }
  });

  it("carries an oblong double chimney, copper on Evening Star, and a low dome under the gauge", () => {
    for (const [b, mat] of [[black, "smokebox"], [star, "copper"]] as const) {
      const rim = size(within(b.tris, E, mat, [2.1, 3.3], [3.85, 4]));
      expect(rim[0], mat).toBeGreaterThan(0.9);
      expect(rim[2], mat).toBeLessThan(0.7);
      expect(triBounds(b.tris).max[1]).toBeLessThanOrEqual(4);
    }
    expect(within(star.tris, E, "line", [3.8, 10], [2.4, 3.9]).length).toBeGreaterThan(100);
    expect(on("line", [0, 13.1], [0, 4])).toEqual([]);
  });

  it("widens to a square-shouldered firebox before a cab with angled front sheets and two panes a side", () => {
    const paint = black.tris.filter((t) => t.material === "paint").flatMap((t) => t.p);
    const shoulder = paint.filter((q) => Math.abs(E - q[0] - 11.02) < 0.01 && Math.abs(q[2]) > 0.98).map((q) => q[1]);
    expect(Math.max(...shoulder)).toBeGreaterThan(3.4);
    for (const s of [-1, 1]) {
      const near = black.tris.filter((t) => t.material === "glass" && t.p.every((q) => q[2] * s > 1.31 && E - q[0] > 11.3));
      expect(size(near)[0]).toBeGreaterThan(1.1);
      // the front light stands across the corner: its inner edge ahead of its outer one
      const light = black.tris.filter((t) => t.material === "glass" && t.p.every((q) => q[2] * s > 0.9 && E - q[0] < 11.35)).flatMap((t) => t.p);
      const x = (inner: boolean) => light.filter((q) => (Math.abs(q[2]) < 1.0) === inner).map((q) => q[0]);
      expect(Math.max(...x(true)) - Math.min(...x(false))).toBeGreaterThan(0.2);
    }
  });

  it("runs on a pony truck and five coupled axles, one Walschaerts gear a side", () => {
    const gear = br9fSpec("locomotive", "brBlack").gear;
    expect(gear.wheels.map((w) => w.d)).toEqual([0.914, 1.524, 1.524, 1.524, 1.524, 1.524]);
    expect(gear.engines.map((e) => [e.coupled.length, e.valveGear])).toEqual([[5, true]]);
  });

  it("pulls the BR1G tender: coal plates set in from the tank's sides, arched ends, a hooped ladder", () => {
    const paint = tender.tris.filter((t) => t.material === "paint").flatMap((t) => t.p);
    const wide = (y0: number, y1: number) => Math.max(...paint.filter((q) => T - q[0] > 0.3 && T - q[0] < 5.75 && q[1] > y0 && q[1] < y1).map((q) => Math.abs(q[2])));
    expect(wide(1.3, 2.9)).toBeCloseTo(1.35, 2);
    expect(wide(3.4, 3.5)).toBeLessThan(1.05);
    expect(triBounds(within(tender.tris, T, "paint", [4.5, 4.7], [2.9, 4])).max[1]).toBeCloseTo(3.79, 2);
    expect(triBounds(within(tender.tris, T, "black", [6, 6.5], [1.3, 4], [-0.8, -0.3])).max[1]).toBeGreaterThan(3.4);
    for (const s of [-1, 1]) expect(tender.tris.filter((t) => t.material === "crestRed" && t.p[0]![2] * s > 1.3).length).toBeGreaterThan(5);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", star, 13.1], ["tender", tender, 7.068]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(2.82);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", br9fLod({ unit, livery: "eveningStar" })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1).length, `${unit} ${dir}`).toBeLessThanOrEqual(1);
    }
  });
});
