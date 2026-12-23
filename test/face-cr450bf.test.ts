// What tells the CR450BF from the other Fuxing trains (docs/models/china-units-2.md;
// generator/cnCr450bfNose.ts, cnCr450bfCar.ts). Its tip has a suite of its own, cnCr450bfNose.test.ts.

import { describe, expect, it } from "vitest";
import { crCr450bfLod } from "../generator/cnUnits";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-cr450bf";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's triangles, and its materials' points as [d behind the front, height, side]. */
function car(unit: string) {
  const tris = readTriangles(designGlb(ID, { unit })).filter((t) => !t.interior);
  const front = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The heights at which the plane d back cuts a material's triangles on the +Z side. */
  const cut = (mat: string, d: number): number[] => tris.filter((t) => t.material === mat && t.p.every((p) => p[2] > 0.3)).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!], x = front - d;
    return (a[0] - x) * (b[0] - x) < 0 ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [];
  }));
  return { points, cut };
}
/** Runs of d with no gap over `gap` between points. */
function runs(ps: readonly P[], gap = 0.2): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  // a pane's corners alone: its straight edges are bridged by the triangles' own spans
  for (let i = 0; i + 2 < ps.length; i += 3) out.push(span(ps.slice(i, i + 3), 0));
  out.sort((a, b) => a[0] - b[0]);
  const joined: Array<[number, number]> = [];
  for (const [a, b] of out) {
    const last = joined[joined.length - 1];
    if (last && a - last[1] < gap) last[1] = Math.max(last[1], b); else joined.push([a, b]);
  }
  return joined;
}

describe("the CR450BF's end car", () => {
  const { points, cut } = car("endCar");

  it("has a windscreen of its own in a dark canopy bounded by silver, not a hood merged into the roof", () => {
    const [d0, d1] = span(points("clearPane"), 0);
    expect(d0).toBeCloseTo(3.36, 1);
    expect(d1).toBeCloseTo(5.38, 1);
    const canopy = points("canopy");
    // from the point over the coupler cover to a tail closing on the crown, never down to the side's shoulder
    expect(span(canopy, 0)[0]).toBeCloseTo(0.79, 1);
    expect(span(canopy, 0)[1]).toBeLessThan(12.6);
    expect(span(canopy, 2)[1]).toBeLessThan(1.35);
    // beside the screen the silver stands over the dark band
    for (const d of [3, 4, 5, 6]) expect(Math.max(...cut("silver", d)), `silver ${d} m back`).toBeGreaterThan(Math.max(...cut("band", d)) + 0.25);
  });

  it("runs the window band on as a wedge beside the windscreen down to the coupler cover", () => {
    const thick = [1.8, 3.2, 4.8].map((d) => { const y = cut("band", d); return Math.max(...y) - Math.min(...y); });
    expect(thick[0]).toBeGreaterThan(0.04);
    expect(thick[1]).toBeGreaterThan(thick[0]!);
    expect(thick[2]).toBeLessThan(0.2);
    expect(Math.abs(Math.max(...cut("band", 1.8)) - 1.37)).toBeLessThan(0.05);
    // the driver's window and the red stripe's point stand in it, ahead of the crew door
    expect(span(points("cabGlass"), 0)[0]).toBeLessThan(5.5);
    const red = points("red").filter((p) => p[0] > 5);
    expect(span(red, 0)[0]).toBeCloseTo(6.25, 1);
  });

  it("carries long pointed headlamps at the windscreen's lower corners", () => {
    const lamp = points("lampHead").filter((p) => p[2] > 0), [d0, d1] = span(lamp, 0);
    expect(d1 - d0).toBeGreaterThan(1.4);
    const across = (d: number): number => { const r = lamp.filter((p) => Math.abs(p[0] - d) < 0.16); return span(r, 2)[1] - span(r, 2)[0]; };
    expect(across(2.8)).toBeGreaterThan(0.12);
    expect(d0).toBeGreaterThan(2);
    expect(d1).toBeLessThan(4);
  });

  it("has six windows, the last narrow, and one passenger door between the second and the third", () => {
    const panes = runs(points("glass").filter((p) => p[2] > 0 && p[0] > 9.5));
    const windows = panes.filter(([a, b]) => b - a > 0.5), door = panes.filter(([a, b]) => b - a < 0.5);
    expect(windows).toHaveLength(6);
    expect(windows[5]![1] - windows[5]![0]).toBeLessThan(0.75);
    expect(door).toHaveLength(1);
    expect(door[0]![0]).toBeGreaterThan(windows[1]![1]);
    expect(door[0]![1]).toBeLessThan(windows[2]![0]);
  });
});

describe("the CR450BF's distant model", () => {
  it("fits its budget at every train length (the bellows' full outline once left no room for eight cars)", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCr450bfLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});

describe("the CR450BF's skirts", () => {
  for (const unit of ["endCar", "middleCar"]) it(`hide the ${unit}'s wheels down to 0.22 m over the rail`, () => {
    const { points } = car(unit);
    const skirt = points("gunmetal").filter((p) => p[1] < 1.1), tread = points("tread");
    expect(span(skirt, 1)[0]).toBeCloseTo(0.22, 2);
    expect(span(tread, 1)[0]).toBeCloseTo(0, 2);
    const [w0, w1] = span(tread, 0);
    // whole over both bogies, outside the wheels
    expect(span(skirt, 0)[0]).toBeLessThan(w0 - 0.5);
    expect(span(skirt, 0)[1]).toBeGreaterThan(w1 + 0.5);
    expect(span(tread, 2)[1]).toBeLessThan(1.3);
    expect(span(skirt, 2)[1]).toBeGreaterThan(1.6);
  });

  it("an intermediate car has a door at each end, two windows apart and seven in a row", () => {
    const { points } = car("middleCar");
    const panes = runs(points("glass").filter((p) => p[2] > 0));
    expect(panes).toHaveLength(11);
    expect(panes[0]![1]).toBeLessThan(1.7);
    expect(panes[10]![0]).toBeGreaterThan(23.9);
    expect(panes[3]![0] - panes[2]![1]).toBeGreaterThan(1.4);
  });
});
