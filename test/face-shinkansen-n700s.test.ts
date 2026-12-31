// What makes the N700S itself (docs/models/shinkansen.md, "The N700S"; generator/shinkansenN700sNose.ts,
// shinkansenN700sCar.ts): measured on photographs of sets J2, J22, J30, Y2 and Y4.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-shinkansen-n700s";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points by material as [d behind the front, height, side], and its skin's height at a place. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = Math.max(...all.flatMap((t) => t.p.map((p) => p[0])));
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  const top = (d: number, z: number): number => Math.max(...tris("body", "blue", "red", "skirtG").map((t) => {
    const [a, b, c] = [t[0]!, t[1]!, t[2]!], k = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(k) < 1e-9) return -1;
    const u = ((d - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / k, v = ((b[0] - a[0]) * (z - a[2]) - (d - a[0]) * (b[2] - a[2])) / k;
    return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? -1 : a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
  }));
  const color = (mat: string): readonly number[] => all.find((t) => t.material === mat)!.color;
  return { all, tris, points: (...mats: string[]): P[] => tris(...mats).flat(), top, color };
}

describe("the N700S's face", () => {
  const { points, top } = car({ unit: "endCar" });

  it("raises a ridge on each side over a hollow beside the centre bonnet", () => {
    const across = Array.from({ length: 27 }, (_, i) => top(2.6, 0.02 + i * 0.05)), low = across.indexOf(Math.min(...across.slice(0, 22)));
    // the hollow lies between the bonnet and the ridge
    expect(low).toBeGreaterThan(4);
    expect(Math.max(...across.slice(low)) - across[low]!).toBeGreaterThan(0.015);
    expect(across[0]! - across[low]!).toBeGreaterThan(0.05);
  });

  it("has a wide blunt tip", () => {
    const near = points("body", "skirtG").filter((p) => p[0] < 0.45);
    expect(span(near, 2)[1]).toBeGreaterThan(0.85);
  });

  it("glazes short lamps with two headlamps and a tail lamp in each", () => {
    const pane = points("lampPane").filter((p) => p[2] > 0), [d0, d1] = span(pane, 0), [y0, y1] = span(pane, 1);
    expect(d1 - d0).toBeLessThan(1.1);
    expect(y1 - y0).toBeGreaterThan(0.18);
    for (const mat of ["lampHead", "lampTail"]) for (const s of [1, -1]) expect(points(mat).filter((p) => p[2] * s > 0 && p[0] < 2).length, mat).toBeGreaterThan(0);
  });

  it("rounds its windows' corners", () => {
    // a pane's outline has more corners than a rectangle's four
    const one = points("glass").filter((p) => p[2] > 0 && p[1] < 2.63 && p[0] > 10.4 && p[0] < 11);
    expect(new Set(one.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`)).size).toBeGreaterThan(8);
  });
});

describe("the N700S's two trains", () => {
  const j30 = car({ unit: "endCar", livery: "jrCentral" }), y4 = car({ unit: "endCar", livery: "jrKyushu" });

  it("wears blue bands and a grey skirt, or red ones and a black canopy", () => {
    expect(j30.points("blue").length).toBeGreaterThan(0);
    expect(j30.points("red", "canopy").length).toBe(0);
    expect(y4.points("blue").length).toBe(0);
    expect(y4.points("canopy").length).toBeGreaterThan(0);
    const [r, g] = y4.color("skirtG");
    expect(r!).toBeGreaterThan(g! + 0.3);
  });

  it("letters the Kamome's front, flank and side", () => {
    expect(y4.points("gold").some((p) => p[0] < 0.3)).toBe(true);
    const rings = y4.points("ringRed");
    expect(rings.some((p) => p[0] > 4 && p[0] < 7.2)).toBe(true);
    expect(rings.some((p) => p[0] > 17 && p[0] < 18.5)).toBe(true);
    expect(y4.points("whiteText").some((p) => p[0] < 1 && p[1] < 0.95)).toBe(true);
  });

  it("gives each train its own row of windows", () => {
    const first = (c: typeof j30): number => span(c.points("glass").filter((p) => p[1] < 2.3 && p[0] > 9.5), 0)[0];
    expect(first(y4) - first(j30)).toBeGreaterThan(1.5);
  });
});
