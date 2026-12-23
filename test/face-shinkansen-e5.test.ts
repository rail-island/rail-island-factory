// What makes the E5 / H5 itself (docs/models/shinkansen.md, "The E5's nose"; generator/shinkansenE5Nose.ts,
// shinkansenE5Car.ts): measured on photographs of sets S11, U2, U15, U44, E514-1 and H514-1.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-shinkansen-e5";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points by material as [d behind the front, height, side], and its outline at a place. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = Math.max(...all.flatMap((t) => t.p.map((p) => p[0])));
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** The skin's cut at d, as [height, side]. */
  const cut = (d: number): Array<[number, number]> => tris("green", "white", "stripe", "roofG").flatMap((t) => [0, 1, 2].flatMap((i): Array<[number, number]> => {
    const [a, b] = [t[i]!, t[(i + 1) % 3]!];
    if ((a[0] - d) * (b[0] - d) >= 0) return [];
    const k = (d - a[0]) / (b[0] - a[0]);
    return [[a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]];
  }));
  const color = (mat: string): readonly number[] => all.find((t) => t.material === mat)!.color;
  return { tris, points: (...mats: string[]): P[] => tris(...mats).flat(), cut, color };
}

describe("the E5's face", () => {
  const { points, cut } = car({ unit: "endCar" });
  const top = (d: number): number => Math.max(...cut(d).map((p) => p[0]));
  /** The skin's half width between two heights at d. */
  const half = (d: number, y0: number, y1: number): number => Math.max(...cut(d).filter((p) => p[0] >= y0 && p[0] <= y1).map((p) => Math.abs(p[1])));

  it("has a deep round tip, not a flat bill", () => {
    // half a metre behind the tip the nose is already over 0.8 m deep and over 1.3 m wide
    const y = cut(0.5).map((p) => p[0]);
    expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.8);
    expect(half(0.5, 1, 1.5)).toBeGreaterThan(0.65);
  });

  it("flares its white fenders out behind the hatch, the green hood narrower over them", () => {
    expect(half(3.5, 0.6, 1.2) - half(1.4, 0.6, 1.2)).toBeGreaterThan(0.4);
    expect(half(3.5, 0.6, 1.2) - half(3.5, 1.7, 2.6)).toBeGreaterThan(0.3);
  });

  it("carries a short tall canopy: glass from 5.2 to 8 m back, rising over half a metre", () => {
    const glass = points("e5Glass"), [d0, d1] = span(glass, 0), [y0, y1] = span(glass, 1);
    expect(d0).toBeCloseTo(5.25, 1);
    expect(d1).toBeGreaterThan(7.7);
    expect(d1).toBeLessThan(8.1);
    expect(y1 - y0).toBeGreaterThan(0.5);
    expect(top(8)).toBeGreaterThan(top(5) + 0.6);
  });

  it("closes the coupler with one round hatch about 2 m wide", () => {
    const seam = points("seam").filter((p) => p[0] < 2);
    expect(span(seam, 2)[1]).toBeCloseTo(0.98, 1);
    expect(span(seam, 1)[1] - span(seam, 1)[0]).toBeGreaterThan(1);
  });

  it("covers the bogies with skirts nearly to the rail", () => {
    for (const d of [4.3, 5.5, 6.7, 23]) expect(Math.min(...cut(d).map((p) => p[0]))).toBeLessThan(0.3);
  });

  it("gives each railway its stripe and emblem", () => {
    const h5 = car({ unit: "endCar", livery: "h5" }), e5 = car({ unit: "endCar", livery: "hayabusa" });
    const [er, , eb] = e5.color("stripe"), [hr, , hb] = h5.color("stripe");
    expect(er!).toBeGreaterThan(eb!);
    expect(hb!).toBeGreaterThan(hr!);
    expect(h5.tris("mark").length).not.toBe(e5.tris("mark").length);
  });

  it("stands two tall screens beside the middle car's pantograph", () => {
    const screens = car({ unit: "middleCar" }).points("screen");
    expect(span(screens, 1)[1]).toBeGreaterThan(4.3);
    expect(span(screens, 2)[0]).toBeLessThan(-1);
    expect(span(screens, 2)[1]).toBeGreaterThan(1);
  });
});
