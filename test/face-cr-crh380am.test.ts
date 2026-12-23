// What makes the CRH380AM-0204 itself (docs/models/china-units-3.md; generator/cnCrh380amNose.ts,
// cnCrh380amCar.ts): the full bullet nose with its lower edge near the rail, the tall oval windscreen
// with the lamps behind it, the cab side windows in the dark wedge, the deep skirts round the bogies,
// and a window layout that differs from side to side and from car to car.

import { describe, expect, it } from "vitest";
import { crCrh380amLod } from "../generator/cnUnits";
import { carLayout, END_CAR } from "../generator/cnCrh380amCar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-crh380am";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points as [d behind the front, height, side]: by material, and all those where the plane d back cuts it. */
function car(unit: string) {
  const tris = readTriangles(designGlb(ID, { unit })).filter((t) => !t.interior);
  const front = tris.reduce((x, t) => Math.max(x, t.p[0][0], t.p[1][0], t.p[2][0]), -Infinity);
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  const cut = (d: number, mat?: string): P[] => tris.filter((t) => mat === undefined || t.material === mat).flatMap((t) => [0, 1, 2].flatMap((i): P[] => {
    const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!], x = front - d;
    if ((a[0] - x) * (b[0] - x) >= 0) return [];
    const k = (x - a[0]) / (b[0] - a[0]);
    return [[d, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]];
  }));
  return { tris, points, cut };
}
/** The separate panes of a material on one side, as d spans. */
function panes(ps: readonly P[], s: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 2 < ps.length; i += 3) if (ps[i]![2] * s > 0) out.push(span(ps.slice(i, i + 3), 0));
  out.sort((a, b) => a[0] - b[0]);
  const joined: Array<[number, number]> = [];
  for (const [a, b] of out) {
    const last = joined[joined.length - 1];
    if (last && a - last[1] < 0.1) last[1] = Math.max(last[1], b); else joined.push([a, b]);
  }
  return joined;
}

describe("the CRH380AM's end car", () => {
  const { tris, points, cut } = car("endCar");

  it("stays inside a rail car's 16,000 triangles", () => {
    expect(tris.length).toBeLessThanOrEqual(15_500);
  });

  it("has a tall, deep, full bullet nose, not a flat duck bill", () => {
    // [d, top line, half width] followed in four photographs
    for (const [d, top, half] of [[0.5, 0.8, 0.54], [1.3, 1.4, 0.8], [3, 1.92, 1.14], [6.05, 2.63, 1.49], [8.2, 3.33, 1.56]] as const) {
      const c = cut(d).filter((p) => p[1] < top + 0.1);
      expect(Math.abs(span(c, 1)[1] - top), `top ${d} m back`).toBeLessThan(0.08);
      expect(Math.abs(span(c, 2)[1] - half), `half width ${d} m back`).toBeLessThan(0.08);
      // the lower edge runs near the rail from the very tip
      if (d < 3.4) expect(span(c, 1)[0], `lower edge ${d} m back`).toBeLessThan(0.16);
    }
    // the foremost point is the foot of the nose
    const tip = cut(0.02);
    expect(span(tip, 1)[1]).toBeLessThan(0.3);
  });

  // the next three were in cnCrh380amNose.test.ts, written for the former nose
  const ds = Array.from({ length: 12 }, (_, i) => 0.26 + 0.25 * i);
  const cuts = ds.map((d) => { const c = cut(d).filter((p) => p[1] < 2.2), y = span(c, 1); return { top: y[1], height: y[1] - y[0], half: span(c, 2)[1] }; });

  it("only grows going back over its first 3 m: the height and the width never shrink", () => {
    for (let i = 1; i < cuts.length; i++) {
      expect(cuts[i]!.height, `height ${ds[i]} m back`).toBeGreaterThanOrEqual(cuts[i - 1]!.height - 0.005);
      expect(cuts[i]!.half, `half width ${ds[i]} m back`).toBeGreaterThanOrEqual(cuts[i - 1]!.half - 0.005);
    }
  });

  it("is one convex curve in the side view and the plan: no neck behind the tip", () => {
    for (const key of ["top", "height", "half"] as const) {
      const slope = ds.slice(1).map((_, i) => (cuts[i + 1]![key] - cuts[i]![key]) / 0.25);
      for (let i = 1; i < slope.length; i++) expect(slope[i]!, `${key} slope ${ds[i + 1]} m back`).toBeLessThanOrEqual(Math.min(...slope.slice(0, i)) + 0.02);
    }
  });

  it("is the body's silver at the tip, not a grey cover", () => {
    const front = tris.reduce((x, t) => Math.max(x, t.p[0][0], t.p[1][0], t.p[2][0]), -Infinity);
    const tip = tris.filter((t) => t.p.every((p) => p[0] > front - 0.3));
    expect(tip.length).toBeGreaterThan(0);
    for (const t of tip) expect(t.material).toBe("white");
  });

  it("carries a tall oval windscreen in the silver nose, the lamps behind its lower edge", () => {
    const pane = points("screenGlass", "lampTray", "lampHead"), [d0, d1] = span(pane, 0);
    expect(d1 - d0).toBeGreaterThan(2.5);
    expect(span(pane, 2)[1]).toBeGreaterThan(0.95);
    // rounded: narrow at both ends, widest between them
    const half = (d: number): number => span(pane.filter((p) => Math.abs(p[0] - d) < 0.2), 2)[1];
    expect(half(d0)).toBeLessThan(0.8);
    expect(half(d1)).toBeLessThan(0.8);
    // no visor round the front: silver stands between the pane and the dark band
    for (const d of [6.5, 7.2, 8.2]) expect(Math.max(...cut(d, "white").map((p) => p[1])), `silver ${d} m back`).toBeGreaterThan(Math.max(...cut(d, "dark").map((p) => p[1])) + 0.12);
    const lamps = points("lampHead");
    expect(span(lamps, 0)[0]).toBeGreaterThan(d0);
    expect(span(lamps, 0)[1]).toBeLessThan(7.2);
  });

  it("has both cab side windows in the dark band ahead of the CRH mark, on both sides", () => {
    for (const s of [1, -1]) {
      const cab = panes(points("cabGlass"), s), mark = span(points("mark").filter((p) => p[2] * s > 0), 0);
      expect(cab).toHaveLength(2);
      expect(cab[0]![0]).toBeCloseTo(8.6, 1);
      expect(cab[1]![1]).toBeLessThan(mark[0]);
      expect(mark[1]).toBeLessThan(12.7);
    }
  });

  it("runs the dark band and the blue stripe down to points at the coupler cover", () => {
    for (const mat of ["dark", "blue"]) {
      expect(span(points(mat), 0)[0], mat).toBeGreaterThan(1.25);
      expect(span(points(mat), 0)[0], mat).toBeLessThan(1.45);
      const thick = [2, 5, 9.2].map((d) => { const y = span(cut(d, mat).filter((p) => p[2] > 0), 1); return y[1] - y[0]; });
      expect(thick[0]!, mat).toBeLessThan(thick[1]!);
      expect(thick[1]!, mat).toBeLessThan(thick[2]!);
    }
  });

  it("wraps the leading bogie in a deep skirt, the nose's apron ahead of it", () => {
    const skirt = points("skirtG");
    for (const d of [2.5, 3.2, 7.8, 11]) expect(span(cut(d, "skirtG"), 1)[0], `skirt ${d} m back`).toBeLessThan(0.25);
    // open over the wheels only
    expect(span(cut(5.65, "skirtG"), 1)[0]).toBeGreaterThan(0.7);
    const wheels = points("tread").filter((p) => p[0] < 9);
    expect(span(wheels, 0)[0]).toBeGreaterThan(3.5);
    expect(span(wheels, 0)[1]).toBeLessThan(7.43);
    expect(span(skirt, 2)[1]).toBeGreaterThan(span(wheels, 2)[1] + 0.4);
  });

  it("has four windows on its right side, two on its left, one door", () => {
    const at = (s: number) => panes(points("glass"), s).filter(([a]) => a > 14);
    expect(at(1)).toHaveLength(4);
    expect(at(-1)).toHaveLength(2);
    expect(at(-1)[0]![0]).toBeCloseTo(at(1)[1]![0], 3);
    expect(END_CAR.doors).toHaveLength(1);
  });
});

describe("the CRH380AM's train", () => {
  it("draws each intermediate car with its own windows and doors", () => {
    const six = [1, 2, 3, 4].map((k) => carLayout(6, k));
    expect(six.map((c) => [c.right.length, c.left.length, c.doors.length])).toEqual([[5, 5, 0], [8, 10, 0], [12, 12, 1], [12, 12, 0]]);
    // a shorter train keeps the pantograph cars beside its ends
    expect(carLayout(5, 1)).toBe(six[0]);
    expect(carLayout(5, 3)).toBe(six[3]);
  });

  it("keeps its distant model in its budget at every length", () => {
    for (let cars = 2; cars <= 6; cars++) expect(crCrh380amLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
