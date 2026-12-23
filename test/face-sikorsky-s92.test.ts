// The Sikorsky S-92's recognisable features (generator/s92.ts, docs/models/world-aircraft.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { sikorskyS92, sikorskyS92Lod } from "../generator/worldRotorcraft";

const LIVERIES = ["offshore", "rescue"];
const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof tris>[number];
/** Metres behind the nose. */
const d = (x: number): number => 17.1 / 2 - x;
const within = (t: T, d0: number, d1: number, y0: number, y1: number): boolean => t.p.every((p) => d(p[0]) >= d0 && d(p[0]) <= d1 && p[1] >= y0 && p[1] <= y1);
const ys = (ts: T[]): number[] => ts.flatMap((t) => t.p.map((p) => p[1]));

describe("the Sikorsky S-92", () => {
  const all = tris(sikorskyS92());
  const solid = all.filter((t) => t.material !== "blur");

  it("carries deep sponsons over the lower half of the cabin", () => {
    for (const side of [-1, 1]) {
      const outer = solid.filter((t) => t.material === "white" && within(t, 4.4, 10.3, 0.6, 2) && t.p.every((p) => p[2] * side > 1.85));
      const y = ys(outer);
      expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.9);
      expect(Math.max(...y)).toBeGreaterThan(1.6);
      const x = outer.flatMap((t) => t.p.map((p) => p[0]));
      expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(4.5);
    }
  });

  it("sets a low domed head close above the engine housing", () => {
    const housing = Math.max(...ys(solid.filter((t) => t.material === "s92Black" && within(t, 2.6, 11.1, 2.6, 3.9))));
    const near = solid.filter((t) => t.p.every((p) => Math.hypot(d(p[0]) - 6.1, p[2]) < 0.7 && p[1] > housing));
    const plates = near.filter((t) => t.material === "head");
    expect(Math.min(...ys(plates)) - housing).toBeLessThan(0.1);
    const dome = near.filter((t) => t.material === "white" && Math.min(...ys([t])) > 4.6);
    expect(Math.max(...ys(dome))).toBeLessThan(4.96);
    expect(Math.max(...dome.flatMap((t) => t.p.map((p) => Math.abs(p[2]))))).toBeGreaterThan(0.6);
  });

  it("glazes a coloured nose with separate windscreens, side windows and chin windows", () => {
    const glass = all.filter((t) => t.material === "glass" && d(t.p[0]![0]) < 2.6);
    const screens = glass.filter((t) => within(t, 0.8, 1.9, 1.7, 2.7));
    for (const side of [-1, 1]) {
      const own = (ts: T[]): T[] => ts.filter((t) => t.p.every((p) => p[2] * side > 0));
      expect(own(screens).length, "windscreen").toBeGreaterThan(2);
      expect(own(glass.filter((t) => within(t, 0.3, 1.3, 0.8, 1.78))).length, "chin window").toBeGreaterThan(2);
      expect(own(glass.filter((t) => within(t, 1.4, 2.5, 1.7, 2.6) && t.p.every((p) => Math.abs(p[2]) > 0.85))).length, "side window").toBeGreaterThan(0);
    }
    // the centre post, and the coloured nose between the chin windows and the windscreens
    expect(glass.filter((t) => t.p.some((p) => Math.abs(p[2]) < 0.055))).toEqual([]);
    expect(all.some((t) => t.material === "s92Yellow" && within(t, 0, 1.1, 1.2, 2.05))).toBe(true);
  });

  it("closes the cabin in a ramp's wedge under the boom", () => {
    const belly = (dd: number): number => Math.min(...solid.flatMap((t) => t.p).filter((p) => Math.abs(d(p[0]) - dd) < 0.05 && Math.abs(p[2]) < 0.6 && p[1] > 0.55 && p[1] < 2.6).map((p) => p[1]));
    expect(belly(9.2)).toBeLessThan(0.75);
    expect(belly(11.8)).toBeGreaterThan(1.5);
  });

  it("turns its canted tail rotor to starboard and has a stabilizer on that side only", () => {
    const blades = all.filter((t) => t.material === "bladeTail").flatMap((t) => t.p);
    expect(blades.every((p) => p[2] > 0)).toBe(true);
    // the disc's top leans to port
    const mean = (ps: typeof blades): number => ps.reduce((s, p) => s + p[2], 0) / ps.length;
    expect(mean(blades.filter((p) => p[1] > 4.6))).toBeLessThan(mean(blades.filter((p) => p[1] < 3.4)) - 0.4);
    const stab = all.filter((t) => within(t, 14.4, 16, 1.9, 2.2)).flatMap((t) => t.p.map((p) => p[2]));
    expect(Math.max(...stab)).toBeGreaterThan(3.2);
    expect(Math.min(...stab)).toBeGreaterThan(-0.5);
  });

  it("sweeps and droops the main blades' tips away from the turning direction", () => {
    const [blade] = [all.filter((t) => t.material === "tipPaint" && t.p.every((p) => Math.hypot(d(p[0]) - 6.1, p[2]) > 8 && p[1] > 3.9 && d(p[0]) < 6))];
    expect(blade!.length).toBeGreaterThan(0);
    expect(Math.min(...ys(blade!))).toBeLessThan(4.2);
    // anticlockwise from above the angle toward +Z falls, so a trailing tip lies at a larger one than the blade's 45 degrees
    const lag = blade!.filter((t) => t.p[0]![2] > 0).flatMap((t) => t.p).map((p) => Math.atan2(p[2], p[0] - (8.55 - 6.1)) - Math.PI / 4);
    expect(lag.reduce((s, v) => s + v, 0) / lag.length).toBeGreaterThan(0.02);
  });

  it("has a small door to port and the big sliding door to starboard, and twin wheels on every leg", () => {
    const at = (side: number, dd: number): boolean => all.some((t) => t.material === "glass" && within(t, dd - 0.25, dd + 0.25, 1.8, 2.45) && t.p.every((p) => p[2] * side > 1));
    for (const w of [4.83, 5.5, 6.3, 7.14, 7.83, 8.73]) for (const side of [-1, 1]) expect(at(side, w), `${side} ${w}`).toBe(true);
    expect([at(-1, 4.14), at(-1, 3.65), at(1, 3.79)]).toEqual([true, false, true]);
    const ground = all.filter((t) => t.material === "tyre").flatMap((t) => t.p).filter((p) => p[1] < 0.01);
    const feet = new Set(ground.map((p) => `${d(p[0]) < 4 ? "nose" : "main"} ${Math.round(p[2] * 2.9)}`));
    expect(feet.size).toBeGreaterThanOrEqual(6);
  });

  it.each(LIVERIES)("stays in budget without flicker or stray points in %s", (livery) => {
    for (const m of [sikorskyS92({ livery }), sikorskyS92Lod({ livery })]) {
      expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
      expect(tris(m).every((t) => t.p.every((p) => p.every(Number.isFinite)))).toBe(true);
    }
    expect(sikorskyS92({ livery }).triangleCount()).toBeLessThanOrEqual(10_000);
    expect(sikorskyS92Lod({ livery }).triangleCount()).toBeLessThanOrEqual(200);
  });
});
