// What tells the Fyra V250 from other high-speed trains (docs/models/netherlands-trains.md;
// generator/nlV250Nose.ts, nlV250Car.ts): the bonnet with its break at the upright windscreen, the
// lens-shaped cab side window behind a white pillar, the red that runs out in a point just ahead of
// the front bogie, the round lamps over a wide coupler opening, and every car's own fields of paint.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { CHART, JOIN, NOSE_BOGIE } from "../generator/nlV250Nose";
import { nsV250Lod } from "../generator/nlUnits";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-ns-v250";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A model's triangles by material, the points as [d behind the front, height, side]. */
function drawn(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = all.reduce((m, t) => Math.max(m, t.p[0][0], t.p[1][0], t.p[2][0]), -Infinity);
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { tris, points: (...mats: string[]): P[] => tris(...mats).flat() };
}

describe("the V250's face", () => {
  const { tris, points } = drawn({ unit: "endCar" });

  it("has a long bonnet and a windscreen that breaks sharply up out of it", () => {
    const y = (d: number): number => CHART.point(0, d)[1], rake = (a: number, b: number): number => (Math.atan2(y(b) - y(a), b - a) * 180) / Math.PI;
    expect(rake(1.4, 3)).toBeLessThan(16);
    expect(rake(3.1, 4.6)).toBeGreaterThan(30);
    expect(span(points("screenGlass"), 0)[0]).toBeGreaterThan(2.9);
    // full in plan: the bonnet keeps most of the body's width
    expect(CHART.point(2, 1.4)[2]).toBeGreaterThan(1.25);
  });

  it("has a cab side window of its own, pointed at both ends, a white pillar from the windscreen", () => {
    const eye = points("eyeField", "cabGlass", "paneRim").filter((p) => p[2] > 0.5 && p[0] < JOIN && p[1] < 3.6), [d0, d1] = span(eye, 0);
    expect(d0).toBeCloseTo(3.96, 1);
    expect(d1).toBeCloseTo(7.28, 1);
    const [front, rear] = [eye.filter((p) => p[0] < d0 + 0.02), eye.filter((p) => p[0] > d1 - 0.02)];
    expect(span(front, 1)[1]).toBeLessThan(2.75);
    expect(span(rear, 1)[0]).toBeGreaterThan(3.35);
    // at the lens's front point the windscreen's edge is far inboard and above it
    const glass = points("screenGlass", "screenRim").filter((p) => p[2] > 0);
    expect(span(glass, 2)[1]).toBeLessThan(1.0);
    expect(span(eye, 2)[0]).toBeGreaterThan(1.15);
  });

  it("runs the red out in a point at the front bogie's opening, not at the nose's tip", () => {
    const red = points("red").filter((p) => p[2] > 0 && p[0] < JOIN), [d0] = span(red, 0);
    expect(d0).toBeCloseTo(2.88, 1);
    expect(d0).toBeGreaterThan(NOSE_BOGIE - 2.75);
    const at = red.filter((p) => p[0] < d0 + 0.1);
    expect(span(at, 1)[1] - span(at, 1)[0]).toBeLessThan(0.08);
  });

  it("has four big round lamps standing out of their scoops over a wide coupler opening", () => {
    const rings = points("lampRing").filter((p) => p[2] > 0.75), upper = rings.filter((p) => p[1] > 1.9), lower = rings.filter((p) => p[1] <= 1.9);
    for (const r of [upper, lower]) expect(span(r, 1)[1] - span(r, 1)[0]).toBeGreaterThan(0.24);
    expect(span(upper, 0)[0]).toBeGreaterThan(span(lower, 0)[0] + 0.3);
    // outboard they are proud of the shell beside them
    const shell = CHART.ofFront(1.02, 1.745)[1];
    expect(span(lower, 0)[0]).toBeLessThan(shell - 0.05);
    const box = points("recess").filter((p) => p[0] > 1.2 && p[0] < 1.4);
    expect(span(box, 2)[1] - span(box, 2)[0]).toBeGreaterThan(1.6);
    expect(tris("lampHead").length).toBeGreaterThan(0);
  });
});

describe("the V250's train", () => {
  it("paints every car its own fields", () => {
    const { tris } = drawn({ unit: "train", cars: "8" });
    // how much of each material a car's side shows under the windows
    const share = (mat: string, from: number, to: number): number => tris(mat).filter((t) => t.every((p) => p[0] >= from - 0.1 && p[0] <= to + 0.1 && p[1] > 1 && p[1] < 2.2 && p[2] > 1.3))
      .reduce((s, [a, b, c]) => s + Math.abs((b![0] - a![0]) * (c![1] - a![1]) - (c![0] - a![0]) * (b![1] - a![1])) / 2, 0);
    const car = (k: number): [number, number] => (k === 0 ? [0, 26.95] : k === 7 ? [173.95, 200.9] : [26.95 + (k - 1) * 24.5, 26.95 + k * 24.5]);
    const most = (k: number): string => ["white", "red", "magenta", "pink"].map((m): [string, number] => [m, share(m, ...car(k))]).sort((a, b) => b[1] - a[1])[0]![0];
    // car 2 magenta running into pink, car 3 white, the rear half the same from its own end
    expect([0, 1, 2, 3].map(most)).toEqual(["red", "magenta", "white", "red"]);
    expect([5, 6, 7].map(most)).toEqual(["white", "magenta", "red"]);
    expect(share("pink", ...car(1))).toBeGreaterThan(5);
    expect(share("white", ...car(3))).toBeGreaterThan(2);
  });

  it("raises its pantographs over the outer ends of the second and the next-to-last car", () => {
    const { points } = drawn({ unit: "train", cars: "8" }), high = points("pantograph").filter((p) => p[1] > 4.9).map((p) => p[0]);
    expect(high.length).toBeGreaterThan(0);
    for (const d of high) expect(Math.min(Math.abs(d - 30.3), Math.abs(200.9 - 30.3 - d))).toBeLessThan(2);
  });

  it("keeps the distant model's budget at every length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(nsV250Lod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
