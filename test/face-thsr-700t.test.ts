// What makes the Taiwan High Speed Rail 700T itself (docs/models/shinkansen.md, "The THSR 700T"; generator/thsr700tNose.ts,
// thsr700tCar.ts): measured on photographs of sets TR01, TR02, TR07, TR13 and TR26.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-thsr-700t";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points by material as [d behind the front, height, side], and its paint's lines at a place. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = all.reduce((m, t) => Math.max(m, ...t.p.map((p) => p[0])), -Infinity);
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The heights a material has where the plane d cuts it. */
  const heights = (d: number, mat: string): number[] => tris(mat).flatMap((t) => [0, 1, 2].flatMap((i): number[] => {
    const [a, b] = [t[i]!, t[(i + 1) % 3]!];
    return (a[0] - d) * (b[0] - d) >= 0 ? [] : [a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])];
  }));
  return { tris, points: (...mats: string[]): P[] => tris(...mats).flat(), heights, length: front - all.reduce((m, t) => Math.min(m, ...t.p.map((p) => p[0])), Infinity) };
}
const panes = (c: ReturnType<typeof car>): number => {
  // the passenger windows of one side, counted by the gaps between their panes (a door's narrow window is under half a metre wide)
  const xs = c.tris("glass").filter((t) => t[0]![2] > 1 && t.every((p) => p[1] < 2.7)).map((t) => span(t, 0)).sort((a, b) => a[0] - b[0]);
  const groups: Array<[number, number]> = [];
  for (const [a, b] of xs) { const last = groups[groups.length - 1]; if (last && a < last[1] + 0.05) last[1] = Math.max(last[1], b); else groups.push([a, b]); }
  return groups.filter(([a, b]) => b - a > 0.5).length;
};

describe("the 700T's face", () => {
  const end = car({ unit: "endCar" }), { points, heights } = end;
  const top = (ys: number[]): number => Math.max(...ys);

  it("wears one big black canopy that starts low on a short nose", () => {
    const [a, b] = span(points("canopy"), 0);
    expect(a).toBeGreaterThan(1.3);
    expect(a).toBeLessThan(1.7);
    expect(b).toBeGreaterThan(4.6);
    expect(b).toBeLessThan(5.1);
    expect(span(points("canopy"), 1)[0]).toBeLessThan(2.05);
  });

  it("glazes its lamps into the canopy's foot: two headlamps outside a narrow tail lamp on each side", () => {
    const right = (m: string): P[] => points(m).filter((p) => p[2] > 0), [pane, head, tail] = [right("lampPane"), right("lampHead"), right("lampTail")];
    expect(span(pane, 0)[1]).toBeLessThan(2.1);
    expect(span(tail, 2)[1]).toBeLessThan(span(head, 2)[0]);
    for (const l of [head, tail]) { expect(span(l, 2)[0]).toBeGreaterThan(span(pane, 2)[0]); expect(span(l, 2)[1]).toBeLessThan(span(pane, 2)[1]); }
  });

  it("has a lens-shaped side pane behind the centre glass", () => {
    const side = points("sidePane").filter((p) => p[2] > 0), centre = points("screen");
    expect(span(side, 0)[1]).toBeGreaterThan(span(centre, 0)[1] + 0.2);
    expect(span(side, 2)[0]).toBeGreaterThan(0.6);
    expect(span(centre, 2)[1]).toBeLessThan(0.65);
  });

  it("rims its white bill in orange that rises along the flank to the band's height", () => {
    const orange = points("orange");
    expect(span(orange, 0)[0]).toBeLessThan(0.01);
    expect(top(heights(0.35, "orange"))).toBeLessThan(1.25);
    expect(top(heights(2.4, "orange"))).toBeGreaterThan(1.6);
    expect(top(heights(6.55, "orange"))).toBeCloseTo(1.84, 1);
    expect(Math.min(...heights(6.55, "orange").filter((y) => y > 0.7))).toBeLessThan(1);
  });

  it("ends the orange in a black wedge behind the front door, the dark line in a point over it", () => {
    const low = points("navy").filter((p) => p[1] < 1.49), line = points("navy").filter((p) => p[1] > 1.85);
    expect(span(low, 0)[0]).toBeGreaterThan(8.5);
    expect(span(low, 0)[1]).toBeLessThan(12.5);
    expect(span(line, 0)[0]).toBeGreaterThan(10.7);
    expect(top(heights(11.3, "navy").filter((y) => y > 1.8))).toBeLessThan(1.95);
    expect(top(heights(14, "navy"))).toBeCloseTo(2.01, 1);
  });

  it("is 27 m long with fourteen windows a side and no crew door ahead of the passengers' own", () => {
    expect(end.length).toBeCloseTo(27, 1);
    expect(panes(end)).toBe(14);
    expect(span(points("sill"), 0)[0]).toBeGreaterThan(7.5);
  });
});

describe("the 700T's other cars", () => {
  it("have their own windows: twenty, eighteen on the pantograph car, seventeen farther apart in business class", () => {
    expect(panes(car({ unit: "middleCar" }))).toBe(20);
    expect(panes(car({ unit: "pantographCar" }))).toBe(18);
    expect(panes(car({ unit: "businessClass" }))).toBe(17);
  });

  it("raise a pantograph between two tall shields on the pantograph car alone", () => {
    expect(span(car({ unit: "pantographCar" }).points("shield"), 1)[1]).toBeGreaterThan(4.4);
    for (const unit of ["middleCar", "businessClass"]) expect(car({ unit }).points("shield")).toHaveLength(0);
  });

  it("run as 12-9-6-1 by default, one pantograph up, and with both pantograph cars from six cars on", () => {
    const shields = (cars: string): number => { const ds = car({ unit: "train", cars }).points("shield").map((p) => Math.floor(p[0] / 25)); return new Set(ds).size; };
    expect(car({ unit: "train" }).length).toBeCloseTo(104, 0);
    expect(shields("4")).toBe(1);
    expect(shields("6")).toBeGreaterThan(1);
  });
});
