// What tells the TGV M from the older TGVs (docs/models/france-trains.md; generator/frTgvMNose.ts,
// frTgvMCar.ts): the one rising line to a deep blunt tip, the lamps inside the black mask, the skirt
// arched over the leading bogie, the trailer beside a power car.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { sncfTgvM, sncfTgvMLod } from "../generator/frUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-sncf-tgv-m";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A unit's triangles and its materials' points as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = span(tris.flatMap((t) => [...t.p]), 0)[1];
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => !mats.length || mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The heights at which the plane d back cuts the triangles of some materials between two sides. */
  const cut = (d: number, z: readonly [number, number], ...mats: string[]): number[] => tris.filter((t) => mats.includes(t.material) && t.p.every((p) => p[2] >= z[0] && p[2] <= z[1])).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const a = t.p[i]!, b = t.p[(i + 1) % 3]!, x = front - d;
    return (a[0] - x) * (b[0] - x) < 0 ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [];
  }));
  /** The highest surface over the point d back, z to the side. */
  const top = (d: number, z: number, ...mats: string[]): number => {
    let y = -Infinity;
    for (const t of tris) {
      if (!mats.includes(t.material)) continue;
      const [a, b, c] = t.p, x = front - d, det = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / det, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) y = Math.max(y, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
    }
    return y;
  };
  return { points, cut, top };
}
/** Panes along the car on the +Z side in a band of heights, as runs of d. */
function panes(ps: readonly P[], y: readonly [number, number]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 2 < ps.length; i += 3) { const t = ps.slice(i, i + 3); if (t.every((p) => p[2] > 1 && p[1] > y[0] && p[1] < y[1])) out.push(span(t, 0)); }
  out.sort((a, b) => a[0] - b[0]);
  const joined: Array<[number, number]> = [];
  for (const [a, b] of out) { const last = joined[joined.length - 1]; if (last && a - last[1] < 0.05) last[1] = Math.max(last[1], b); else joined.push([a, b]); }
  return joined;
}

describe.each(["inoui", "ouigo"])("the TGV M's power car in %s", (livery) => {
  const { points, cut, top: over } = unit({ livery });
  const SKIN = ["mask", "maskSeam", "apron", "cabGlass", "clearPane", "roofLamp", "lampRim", "lampHead", "carmine", "body"];
  const top = (d: number): number => over(d, 0.05, ...SKIN);

  it("rises in one line from a deep, blunt tip, with no shelf in it", () => {
    // half a metre deep 5 cm behind the tip, over a metre within 0.6 m
    const near = points("body", "mask", "seam", "maskSeam").filter((p) => p[0] < 0.07);
    expect(span(near, 1)[1] - span(near, 1)[0]).toBeGreaterThan(0.45);
    expect(top(0.6)).toBeCloseTo(1.57, 1);
    for (let d = 0.6; d < 5.2; d += 0.4) {
      const rise = (top(d + 0.4) - top(d)) / 0.4;
      expect(rise, `${d.toFixed(1)} m back`).toBeGreaterThan(0.3);
      expect(rise, `${d.toFixed(1)} m back`).toBeLessThan(0.75);
    }
  });

  it("holds the headlamps inside the black mask, over the white flank", () => {
    for (const d of [1, 1.2, 1.4]) {
      const lamp = cut(d, [0.2, 1.5], "lampRim"), mask = cut(d, [0.2, 1.5], "mask");
      expect(Math.min(...lamp), `${d} m back`).toBeGreaterThan(Math.min(...mask) + 0.02);
      expect(Math.max(...lamp), `${d} m back`).toBeLessThan(Math.max(...mask));
    }
    // the mask closes behind the roof lamp, ahead of the cab door
    expect(span(points("mask"), 0)[1]).toBeGreaterThan(5.3);
    expect(span(points("mask"), 0)[1]).toBeLessThan(5.7);
  });

  it("arches the grey skirt over the leading bogie and hangs it over the wheels' tops", () => {
    const skirt = (d: number): [number, number] => { const y = cut(d, [0.5, 1.6], "skirtG"); return [Math.min(...y), Math.max(...y)]; };
    expect(skirt(4.4)[1]).toBeGreaterThan(skirt(2.5)[1] + 0.2);
    expect(skirt(4.4)[1]).toBeGreaterThan(skirt(5.9)[1] + 0.15);
    for (const d of [3, 4.2, 5.5, 7.2, 14, 16.9]) expect(skirt(d)[0], `${d} m back`).toBeLessThan(0.6);
  });

  it("has a crew door without a window and no passenger windows", () => {
    expect(points("glass", "doorPaint")).toHaveLength(0);
  });
});

describe("the TGV M's trailers", () => {
  it("carry five windows over four, the lone trailer", () => {
    const g = unit({ unit: "middleCar" }).points("glass");
    const upper = panes(g, [2.8, 3.7]), lower = panes(g, [0.98, 1.85]).filter(([a, b]) => b - a > 0.8); // not the door's pane
    expect(upper).toHaveLength(6);
    expect(lower).toHaveLength(4);
    // the first upper window has none under it; the small one stands behind the door
    expect(lower[0]![0]).toBeGreaterThan(upper[0]![1]);
    expect(upper[5]![1] - upper[5]![0]).toBeLessThan(1);
  });

  it("turn a windowless equipment section to the power car at both ends of the train", () => {
    const g = unit({ unit: "train", cars: "5" }).points("glass");
    const at = panes(g, [2.8, 3.7]), first = at.filter(([a]) => a < 18.25 + 17.7), last = at.filter(([a]) => a > 18.25 + 2 * 17.7), mid = at.filter(([a]) => a > 18.25 + 17.7 && a < 18.25 + 2 * 17.7);
    expect([first.length, mid.length, last.length]).toEqual([5, 6, 5]);
    expect(first[0]![0] - 18.25).toBeGreaterThan(2.8);
    expect(18.25 + 3 * 17.7 - last[4]![1]).toBeGreaterThan(2.8);
  });
});

describe("the TGV M's triangles", () => {
  it("stay in the budget, near and far", () => {
    expect(sncfTgvM().exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    for (let cars = 3; cars <= 8; cars++) expect(sncfTgvMLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
