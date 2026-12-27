// What tells the TRA DR2700 from other stainless railcars, and its cars from one another
// (docs/models/tra-dr2700.md; generator/traDr2700.ts, traDr2700Shell.ts, traDr2700Cab.ts, traDr2700Under.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-tra-dr2700";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const FRONT = 9.75;
const trisOf = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
/** A material's points as [d behind the front face, height, lateral]. */
const at = (t: Tri): P[] => t.p.map((p): P => [FRONT - p[0], p[1], p[2]]);
const pointsOf = (params: Record<string, string>): ((mat: string) => P[]) => {
  const tris = trisOf(params);
  return (mat) => tris.filter((t) => t.material === mat).flatMap(at);
};
/** The separate stretches along the car that a material's triangles cover on side s at height y. */
function stretches(tris: readonly Tri[], mat: string, s: number, y: number): Array<[number, number]> {
  const spans = tris.filter((t) => t.material === mat).map(at).filter((q) => q.every((p) => p[2] * s > 1.3) && span(q, 1)[0] <= y && span(q, 1)[1] >= y).map((q) => span(q, 0)).sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const [a, b] of spans) { const last = out[out.length - 1]; if (last && a - last[1] < 0.02) last[1] = Math.max(last[1], b); else out.push([a, b]); }
  return out;
}

describe("the DR2700 motor car", () => {
  const tris = trisOf({ unit: "motorCar" }), points = pointsOf({ unit: "motorCar" });

  it("wears yellow on its front alone, twin headlamps standing over the roof line", () => {
    const yellow = points("yellow");
    expect(span(yellow, 0)[1]).toBeLessThan(0.5);
    expect(span(yellow, 2)[1] - span(yellow, 2)[0]).toBeGreaterThan(2.7);
    expect(span(points("lampWhite"), 1)[1]).toBeGreaterThan(3.44);
    expect(span(points("lampWhite"), 2)[1]).toBeLessThan(0.25);
    const pane = points("cabGlass").filter((p) => p[0] < 0.2 && p[2] < -0.44);
    expect(span(pane, 1)[0]).toBeCloseTo(2.0, 1);
    expect(span(pane, 1)[1]).toBeCloseTo(2.8, 1);
  });

  it("has a gangway frame standing proud of the face and a dark valance down to the rail", () => {
    expect(span(points("gangway").filter((p) => p[0] < 1), 0)[0]).toBeLessThan(-0.13);
    expect(span(points("plough"), 1)[0]).toBeCloseTo(0.1, 2);
  });

  it("flutes its sides under and over the windows, leaving the window band smooth", () => {
    for (const s of [1, -1]) {
      // the flutes crossing the middle of a window pier's length, d 15
      const across = tris.filter((t) => t.material === "flute").map(at).filter((q) => q.every((p) => p[2] * s > 1.3) && span(q, 0)[0] < 15 && span(q, 0)[1] > 15);
      const crowns = (y0: number, y1: number): number => new Set(across.filter((q) => span(q, 1)[0] > y0 && span(q, 1)[1] < y1).map((q) => span(q, 1)[0].toFixed(3))).size;
      expect(crowns(1.05, 1.83)).toBe(2 * 19);
      expect(crowns(1.83, 2.66)).toBe(0);
      expect(crowns(2.66, 3.07)).toBe(2 * 8);
    }
  });

  it("puts the crew door on the left side and two passenger windows there on the right", () => {
    const [right, left] = [stretches(tris, "glass", 1, 2.35), stretches(tris, "glass", -1, 2.35)];
    // 17 windows and the two panes of the folding door; on the left the drop windows of the cab and the crew door's pane
    expect(right.length).toBe(19);
    expect(left.length).toBe(20);
    expect(left.some(([a, b]) => a > 1.4 && b < 1.7)).toBe(true);
    expect(right.some(([a, b]) => a > 1.4 && b < 1.7)).toBe(false);
  });

  it("carries the radiator hump forward of the middle, 0.5 m over the roof", () => {
    const top = points("roofRib").filter((p) => p[1] > 3.7);
    expect(span(top, 1)[1]).toBeCloseTo(3.965, 2);
    expect(span(top, 0)[0]).toBeGreaterThan(4.3);
    expect(span(top, 0)[1]).toBeLessThan(11.5);
    expect(points("roofBlack").some((p) => p[1] > 3.9)).toBe(true);
  });
});

describe("the DR2750 trailer", () => {
  const points = pointsOf({ unit: "trailer" });
  it("has the end's windows without paint, headlamps or hump", () => {
    expect(points("yellow").length).toBe(0);
    expect(points("lampWhite").length).toBe(0);
    expect(points("cabGlass").some((p) => p[0] < 0.2)).toBe(true);
    expect(Math.max(...["roof", "roofRib", "roofVent"].map((k) => span(points(k), 1)[1]))).toBeLessThan(3.65);
  });
});

describe("the DR2700's trains and budgets", () => {
  it("stands motor cars back to back, yellow at both ends", () => {
    for (const cars of ["2", "3"]) {
      const yellow = pointsOf({ unit: "train", cars })("yellow").map((p) => FRONT - p[0]);
      const half = (Number(cars) * 20.274) / 2 - 0.387;
      expect(Math.max(...yellow)).toBeGreaterThan(half);
      expect(Math.min(...yellow)).toBeLessThan(-half);
      expect(yellow.some((x) => Math.abs(x) < half - 0.6)).toBe(false);
    }
  });

  it("keeps each car under 16,000 triangles, the distant one to 100, without flicker", () => {
    const d = DESIGNS.get(ID)!;
    for (const [params, n] of [[{ unit: "motorCar" }, 1], [{ unit: "trailer" }, 1], [{ unit: "train" }, 3], [{ unit: "train", cars: "2" }, 2]] as const) {
      expect(d.build(params).exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * n);
      expect(d.buildLod(params).triangleCount()).toBeLessThanOrEqual(100 * n);
      expect(findCoplanarOverlaps(designGlb(ID, params))).toEqual([]);
    }
  });
});
