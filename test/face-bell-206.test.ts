// The Bell 206 JetRanger's recognisable features (generator/bell206.ts, docs/models/world-aircraft.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { bell206, bell206Lod } from "../generator/worldRotorcraft";

const COLOURS = ["blue", "red", "green", "gold", "black"];
const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof tris>[number];
/** Metres behind the nose tip. */
const d = (x: number): number => 4.75 - x;
const within = (t: T, d0: number, d1: number, y0: number, y1: number): boolean => t.p.every((p) => d(p[0]) >= d0 && d(p[0]) <= d1 && p[1] >= y0 && p[1] <= y1);
const area = (ts: T[]): number => ts.reduce((s, t) => {
  const [a, b, c] = t.p;
  return s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
}, 0);

describe("the Bell 206 JetRanger", () => {
  const all = tris(bell206());
  const glass = all.filter((t) => t.material === "glass");

  it("has two large four-sided door windows a side, a windscreen in two halves and chin windows", () => {
    for (const side of [-1, 1]) {
      const own = glass.filter((t) => t.p.every((p) => p[2] * side > 0));
      // seen from the side: about 0.33 and 0.48 square metres, not portholes
      expect(area(own.filter((t) => within(t, 1.4, 2.06, 1.1, 1.78)))).toBeGreaterThan(0.28);
      expect(area(own.filter((t) => within(t, 2.18, 3.06, 1.1, 1.78)))).toBeGreaterThan(0.45);
      expect(area(own.filter((t) => within(t, 0.4, 1.6, 1.0, 2.0)))).toBeGreaterThan(0.4);
      expect(area(own.filter((t) => within(t, 0, 0.85, 0.4, 0.9)))).toBeGreaterThan(0.1);
    }
    // the centre post between the windscreen's halves
    expect(glass.filter((t) => t.p.some((p) => Math.abs(p[2]) < 0.028))).toEqual([]);
  });

  it("carries a fin far above and below the slim boom, beside it to starboard, the tail rotor to port", () => {
    const tail = all.filter((t) => t.material !== "blur" && within(t, 8.7, 9.65, 0, 4));
    const fin = tail.filter((t) => t.p.every((p) => p[2] > 0.05)).flatMap((t) => t.p);
    expect(Math.max(...fin.map((p) => p[1]))).toBeGreaterThan(3.1);
    expect(Math.min(...fin.map((p) => p[1]))).toBeLessThan(1.2);
    const blades = tail.filter((t) => t.material === "accentRed" && t.p.every((p) => p[2] < -0.25));
    expect(blades.length).toBeGreaterThan(0);
  });

  it("breaks from a deep cabin and cowling to the boom", () => {
    const depth = (d0: number, d1: number): number => {
      const ys = all.filter((t) => t.material !== "blur" && t.p.every((p) => d(p[0]) >= d0 && d(p[0]) <= d1 && Math.abs(p[2]) < 0.6 && p[1] > 0.45 && p[1] < 2.6)).flatMap((t) => t.p.map((p) => p[1]));
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(depth(3.25, 4.45)).toBeGreaterThan(1.8);
    expect(depth(5.45, 8.4)).toBeLessThan(0.75);
  });

  it.each(COLOURS)("stays in budget without flicker or stray points in %s", (colour) => {
    for (const m of [bell206({ colour }), bell206Lod({ colour })]) {
      const glb = m.toGlb("t");
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(tris(m).every((t) => t.p.every((p) => p.every(Number.isFinite)))).toBe(true);
    }
    expect(bell206({ colour }).triangleCount()).toBeLessThanOrEqual(10_000);
    expect(bell206Lod({ colour }).triangleCount()).toBeLessThanOrEqual(200);
  });
});
