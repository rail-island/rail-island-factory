// The Medellin Metrocable gondola's recognisable features (generator/medellinMetrocable.ts, measured on
// assets/medellin-metrocable/): the waisted body, one pane in each end, the ribbed panel under the yellow
// and green lines, the arm curving out to the door side, and extents that keep the rope over the middle.

import { describe, expect, it } from "vitest";
import { cabinDatums } from "../generator/cabinKit";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { WORLD_CABIN_SPECS } from "../generator/worldCabins";

const CABIN = WORLD_CABIN_SPECS.find((c) => c.id === "veh-medellin-metrocable")!;
const glb = CABIN.build().toGlb(CABIN.id);
const lod = CABIN.buildLod().toGlb(CABIN.id);
const trisOf = (b: Uint8Array): Tri[] => {
  const { json, bin } = parseGlb(b);
  return collectTriangles(json, bin);
};
const tris = trisOf(glb);
/** The extents along an axis of some materials' points between two heights. */
const reach = (mats: readonly string[], axis: 0 | 2, y0: number, y1: number): [number, number] => {
  const v = tris.filter((t) => mats.includes(t.material)).flatMap((t) => t.p).filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[axis]);
  return [Math.min(...v), Math.max(...v)];
};
const width = (axis: 0 | 2, y: number): number => { const [a, b] = reach(["body"], axis, y - 0.005, y + 0.005); return b - a; };

describe("the Medellin Metrocable cabin", () => {
  it("widens to the waist and tapers clearly to the roof, wider across the rope than along it", () => {
    for (const axis of [0, 2] as const) {
      expect(width(axis, 2.47) / width(axis, 1.14)).toBeCloseTo(0.7, 1);
      expect(width(axis, 0.05) / width(axis, 1.14)).toBeLessThan(0.88);
    }
    expect(width(2, 1.14) / width(0, 1.14)).toBeGreaterThan(1.2);
  });

  it("has one undivided pane in each end and in the closed side", () => {
    const clear = (inside: (p: readonly number[]) => boolean): string[] =>
      [...new Set(tris.filter((t) => t.p.some((p) => p[1]! > 0.8 && p[1]! < 2.05 && inside(p))).map((t) => t.material))];
    const allowed = ["glass", "glassHigh", "seam", "badge", "white", "stripeGreen", "stripeYellow"];
    for (const s of [-1, 1]) expect(clear((p) => s * p[0]! > 0.55 && Math.abs(p[2]!) < 0.45).filter((m) => !allowed.includes(m))).toEqual([]);
    expect(clear((p) => p[2]! < -0.7 && Math.abs(p[0]!) < 0.35).filter((m) => !allowed.includes(m))).toEqual([]);
    const pane = tris.filter((t) => t.material === "glass" && t.p.every((p) => p[0] > 0.6));
    expect(Math.max(...pane.flatMap((t) => t.p.map((p) => p[2])))).toBeGreaterThan(0.7);
  });

  it("carries the yellow line over the green one on both ends, over the ribbed panel", () => {
    for (const s of [-1, 1]) {
      const ys = (mat: string): number[] => tris.filter((t) => t.material === mat && t.p.every((p) => s * p[0] > 0.5)).flatMap((t) => t.p.map((p) => p[1])).filter((y) => y < 0.8);
      expect(Math.min(...ys("stripeYellow"))).toBeCloseTo(Math.max(...ys("stripeGreen")), 3);
      expect(Math.max(...ys("groove"))).toBeLessThan(Math.min(...ys("stripeGreen")));
    }
  });

  it("hangs on an arm that curves from the roof's middle to an upright on the door side", () => {
    const mid = (y0: number, y1: number): number => { const v = tris.filter((t) => t.material === "arm" && t.p.every((p) => Math.abs(p[0]) < 0.08)).flatMap((t) => t.p).filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[2]); return (Math.min(...v) + Math.max(...v)) / 2; };
    expect(mid(2.28, 2.45)).toBeLessThan(0.2);
    expect(mid(4, 4.1)).toBeCloseTo(0.45, 1);
    const [g0, g1] = reach(["grip"], 0, 4.3, 4.4);
    expect(g1 - g0).toBeGreaterThan(1);
  });

  it("keeps the rope over its middle at 4.35 m, the sill at 0.4 m and no surface on another", () => {
    const pts = tris.flatMap((t) => t.p);
    for (const axis of [0, 2]) {
      const v = pts.map((p) => p[axis]!);
      expect(Math.min(...v) + Math.max(...v)).toBeCloseTo(0, 3);
    }
    const d = cabinDatums(CABIN.spec());
    expect([d.rope, d.sill]).toEqual([4.35, 0.4]);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lod)).toEqual([]);
  });
});
