// The Airbus Beluga's recognisable features (generator/airbusBeluga.ts, docs/models/aircraft.md).

import { describe, expect, it } from "vitest";
import { airbusBeluga, airbusBelugaLod } from "../generator/aircraft";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { insideSeen } from "./collision";

const load = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
const full = load(airbusBeluga());
type T = (typeof full)[number];
/** Metres behind the nose. */
const d = (x: number): number => 56.15 / 2 - x;
/** The surfaces of `tris` met by the line across the aeroplane at (d, y): half widths with their materials, outermost first. */
const across = (dd: number, y: number, tris: readonly T[] = full): Array<[number, string]> => {
  const out: Array<[number, string]> = [];
  for (const t of tris) {
    const [a, b, c] = t.p.map((p) => [d(p[0]), p[1], p[2]]) as [number[], number[], number[]];
    const det = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((dd - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (y - a[1]!)) / det;
    const v = ((b[0]! - a[0]!) * (y - a[1]!) - (dd - a[0]!) * (b[1]! - a[1]!)) / det;
    if (u >= 0 && v >= 0 && u + v <= 1) out.push([a[2]! + u * (b[2]! - a[2]!) + v * (c[2]! - a[2]!), t.material]);
  }
  return out.sort((p, q) => q[0] - p[0]);
};
/** The skin's half width, and the colour seen from starboard. */
const half = (dd: number, y: number): number => across(dd, y).filter(([, m]) => /white|airbusBlue/.test(m))[0]?.[0] ?? 0;
const seen = (dd: number, y: number): string => across(dd, y)[0]?.[1] ?? "nothing";
const crown = (dd: number): number => Math.max(...[...Array(260)].map((_, i) => 2 + i * 0.05).filter((y) => half(dd, y) > 0.05));

describe("the Airbus Beluga", () => {
  it("carries a round bulge over the A300's tube, with a crease between them", () => {
    for (const dd of [14, 18, 32]) {
      expect(half(dd, 8.46)).toBeCloseTo(3.7, 1);
      expect(half(dd, 5.5)).toBeLessThan(2.9);
      expect(half(dd, 5.5)).toBeGreaterThan(2.7);
      expect(half(dd, 6.5)).toBeGreaterThan(3);
    }
  });

  it("starts its steep forehead right over the lowered windscreen", () => {
    expect(crown(1.2)).toBeLessThan(4.3);
    const [low, high] = [crown(2.8), crown(4.8)];
    const slope = (Math.atan2(high - low, 2) * 180) / Math.PI;
    expect(slope).toBeGreaterThan(50);
    expect(slope).toBeLessThan(62);
    const panes = full.filter((t) => t.material === "glass" && t.p.every((p) => d(p[0]) < 4)).flatMap((t) => t.p);
    expect(Math.max(...panes.map((p) => p[1]))).toBeLessThan(4.85);
    expect(Math.min(...panes.map((p) => p[1]))).toBeGreaterThan(4);
    // two windscreens either side of a centre post, two side panes a side
    for (const x of [-0.5, 0.5]) expect(panes.some((p) => Math.abs(p[2] - x) < 0.5 && d(p[0]) < 2)).toBe(true);
    expect([seen(2.6, 4.4), seen(2.92, 4.4), seen(3.2, 4.4)]).toEqual(["glass", "white", "glass"]);
  });

  it("draws the cargo door's seam: up over the crown, slanting down to the crease and forward", () => {
    for (const [dd, y] of [[10.78, 9], [10.78, 7.2], [9.56, 6.05], [6, 5.525], [4, 5.525]] as const) expect(seen(dd, y), `${dd},${y}`).toBe("seam");
    const front = full.filter((t) => t.material === "airbusBlue" && t.p.every((p) => d(p[0]) < 8 && p[1] > 7));
    expect(front.length, "the number on the forehead").toBeGreaterThan(5);
  });

  it("wears a blue band between a white body and a white tail cone", () => {
    for (const [y, blue] of [[5, 43], [7, 46], [8.5, 47]] as const) {
      expect(seen(36 + y - 1, y)).toBe("white");
      expect(seen(blue, y)).toBe("airbusBlue");
      expect(seen(45.52 + (y - 4.1) * 1.075 + 0.5, y)).not.toBe("airbusBlue");
    }
    // the tail cone, inside the endplates
    expect(across(54, 7.7).find(([x]) => x < 2)?.[1]).toBe("white");
    // the fin: white leading edge, blue rudder, the net of arcs between them
    expect(seen(48.75, 13)).toBe("white");
    expect(seen(54.3, 15)).toBe("airbusBlue");
    expect(new Set(full.map((t) => t.material).filter((m) => /^fin(Pale|Light|Mid|Steel)$/.test(m))).size).toBe(4);
  });

  it("has a dorsal strake, endplate fins with its number and wingtip fences", () => {
    expect(crown(45.5)).toBeGreaterThan(11.4);
    for (const s of [1, -1]) {
      const plate = full.flatMap((t) => t.p).filter((p) => s * p[2] > 7.6 && d(p[0]) > 52.4);
      expect(Math.max(...plate.map((p) => p[1]))).toBeCloseTo(10.8, 1);
      expect(Math.min(...plate.map((p) => p[1]))).toBeCloseTo(6.46, 1);
      expect(full.some((t) => t.material === "airbusBlue" && t.p.every((p) => s * p[2] > 8))).toBe(true);
      expect(full.some((t) => t.material === "airbusBlue" && t.p.every((p) => s * p[2] > 22.2))).toBe(true);
    }
  });

  it("shows no hole from eye level", () => {
    for (const dir of [[0, 0.02, 1], [0, 0.02, -1], [0.7, 0.05, 0.7], [0.7, 0.05, -0.7], [-0.7, 0.05, 0.7], [-0.7, 0.05, -0.7]] as Array<[number, number, number]>) {
      expect(insideSeen(full.map((t) => t.p), dir, 0.08).length, dir.join()).toBeLessThan(6);
    }
  });

  it("keeps the bulge, the band and the white tail cone far away", () => {
    const m = airbusBelugaLod();
    expect(m.triangleCount()).toBeLessThanOrEqual(200);
    const low = load(m);
    expect(across(20, 8.9, low).some(([x]) => Math.abs(x - 3.7) < 0.15)).toBe(true);
    expect(across(42, 5, low)[0]?.[1]).toBe("airbusBlue");
    expect(across(53, 7.5, low).some(([, mat]) => mat === "white")).toBe(true);
  });
});
