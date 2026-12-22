// The Mil Mi-8's recognisable features (generator/mi8.ts, docs/models/world-aircraft.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { milMi8, milMi8Lod } from "../generator/worldRotorcraft";

const LIVERIES = ["aeroflot", "utair"];
const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof tris>[number];
/** Metres behind the nose. */
const d = (x: number): number => 18.17 / 2 - x;
const within = (t: T, d0: number, d1: number, y0: number, y1: number): boolean => t.p.every((p) => d(p[0]) >= d0 && d(p[0]) <= d1 && p[1] >= y0 && p[1] <= y1);
const ys = (ts: T[]): number[] => ts.flatMap((t) => t.p.map((p) => p[1]));

describe("the Mil Mi-8", () => {
  const all = tris(milMi8());
  const solid = all.filter((t) => t.material !== "blur");

  it("ends its deep cabin in a rounded rear under a slim boom", () => {
    const depth = (d0: number, d1: number): number => {
      const y = ys(solid.filter((t) => t.p.some((p) => d(p[0]) > d0 && d(p[0]) < d1) && t.p.every((p) => Math.abs(p[2]) < 1.3 && p[1] > 0.5 && p[1] < 3.4 && d(p[0]) > d0 - 2.2 && d(p[0]) < d1 + 2.2)));
      return Math.max(...y) - Math.min(...y);
    };
    expect(depth(7.2, 8.0)).toBeGreaterThan(2.5);
    expect(depth(12.8, 14.4)).toBeLessThan(1.05);
    // nothing of the cabin hangs below the boom behind the clamshell doors
    expect(solid.filter((t) => within(t, 10.3, 14.5, 0, 1.9))).toEqual([]);
  });

  it("sets the head straight on the stepped engine housing, not on a bare mast", () => {
    const top = (d0: number, d1: number): number => Math.max(...ys(solid.filter((t) => t.material === "white" && t.p.every((p) => d(p[0]) >= d0 && d(p[0]) <= d1))));
    expect(top(2.0, 3.6)).toBeGreaterThan(3.5);
    expect(top(3.88, 6.4)).toBeGreaterThan(top(2.0, 3.6) + 0.25);
    const head = ys(solid.filter((t) => t.p.every((p) => Math.hypot(d(p[0]) - 5.5, p[2]) < 0.45 && p[1] > 3.95)));
    expect(Math.max(...head)).toBeLessThan(4.8);
    expect(Math.min(...head) - top(3.88, 6.4)).toBeLessThan(0.15);
  });

  it("has two round engine intakes side by side over the cockpit", () => {
    for (const side of [-1, 1]) {
      const face = all.filter((t) => t.material === "slot" && within(t, 1.9, 2.2, 2.9, 3.7) && t.p.every((p) => p[2] * side > 0));
      expect(face.length).toBeGreaterThan(8);
    }
  });

  it("glazes a blunt nose with separate framed panes", () => {
    const glass = all.filter((t) => t.material === "glass" && within(t, -0.1, 1.2, 1, 2.7));
    // panes above and below the band at the windscreen's foot, none across it, on the centre line
    const centre = glass.filter((t) => t.p.every((p) => Math.abs(p[2]) < 0.25));
    expect(centre.some((t) => Math.min(...ys([t])) >= 1.99)).toBe(true);
    expect(centre.some((t) => Math.max(...ys([t])) <= 1.93)).toBe(true);
    expect(centre.filter((t) => Math.min(...ys([t])) < 1.93 && Math.max(...ys([t])) > 1.99)).toEqual([]);
    // the posts either side of the centre panes
    expect(glass.filter((t) => t.p.some((p) => Math.abs(p[2]) > 0.25 && Math.abs(p[2]) < 0.268))).toEqual([]);
    // blunt: over a metre wide 0.3 m behind the tip
    expect(Math.max(...solid.filter((t) => within(t, 0, 0.31, 1, 2.2)).flatMap((t) => t.p.map((p) => Math.abs(p[2]))))).toBeGreaterThan(0.55);
  });

  it("has five round windows to starboard and a sixth in the port door", () => {
    const at = (side: number, dd: number): boolean => all.some((t) => t.material === "glass" && within(t, dd - 0.21, dd + 0.21, 1.4, 2.2) && t.p.every((p) => p[2] * side > 1));
    for (const w of [3.3, 4.3, 5.2, 5.9, 6.9]) for (const side of [-1, 1]) expect(at(side, w), `${side} ${w}`).toBe(true);
    expect([at(-1, 2.57), at(1, 2.57)]).toEqual([true, false]);
  });

  it("turns its tail rotor to starboard and stands on a fixed tricycle gear", () => {
    const red = all.filter((t) => t.material === "tipRed" && t.p.every((p) => d(p[0]) > 15.5));
    expect(red.length).toBeGreaterThan(0);
    expect(red.every((t) => t.p.every((p) => p[2] > 0.4))).toBe(true);
    const ground = all.filter((t) => t.material === "tyre").flatMap((t) => t.p).filter((p) => p[1] < 0.01);
    const feet = new Set(ground.map((p) => `${d(p[0]) < 4 ? "nose" : "main"} ${Math.sign(p[2])}`));
    expect([...feet].sort()).toEqual(["main -1", "main 1", "nose -1", "nose 1"]);
  });

  it.each(LIVERIES)("stays in budget without flicker or stray points in %s", (livery) => {
    for (const m of [milMi8({ livery }), milMi8Lod({ livery })]) {
      expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
      expect(tris(m).every((t) => t.p.every((p) => p.every(Number.isFinite)))).toBe(true);
    }
    expect(milMi8({ livery }).triangleCount()).toBeLessThanOrEqual(10_000);
    expect(milMi8Lod({ livery }).triangleCount()).toBeLessThanOrEqual(200);
  });
});
