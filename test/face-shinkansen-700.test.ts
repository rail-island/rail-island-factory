// What makes the 700 and the 923 themselves (docs/models/shinkansen.md, "The 700"; generator/shinkansen700Nose.ts,
// shinkansen700Car.ts): measured on photographs of sets C1, C37, C54, C55, T4 and T5.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-shinkansen-700";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

/** A car's points by material as [d behind the front, height, side], and its skin's cut at a place. */
function car(params: Record<string, string>) {
  const all = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = Math.max(...all.flatMap((t) => t.p.map((p) => p[0])));
  const tris = (...mats: string[]): P[][] => all.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  const cut = (d: number): Array<[number, number]> => tris("body", "blue", "skirtG").flatMap((t) => [0, 1, 2].flatMap((i): Array<[number, number]> => {
    const [a, b] = [t[i]!, t[(i + 1) % 3]!];
    if ((a[0] - d) * (b[0] - d) >= 0) return [];
    const k = (d - a[0]) / (b[0] - a[0]);
    return [[a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]];
  }));
  const color = (mat: string): readonly number[] => all.find((t) => t.material === mat)!.color;
  return { tris, points: (...mats: string[]): P[] => tris(...mats).flat(), cut, color };
}

describe("the 700's face", () => {
  const { points, cut } = car({ unit: "endCar" });
  /** The skin's half width between two heights at d. */
  const half = (d: number, y0: number, y1: number): number => Math.max(...cut(d).filter((p) => p[0] >= y0 && p[0] <= y1).map((p) => Math.abs(p[1])));

  it("has a wide rounded bill, not a square tip", () => {
    expect(half(0.15, 0.3, 1.4)).toBeLessThan(half(1, 0.3, 1.4) - 0.3);
    expect(half(2.1, 0.6, 1.3)).toBeGreaterThan(1.3);
  });

  it("pinches its flanks beside the cab, over a wider bill", () => {
    expect(half(3.6, 0.7, 1.2) - half(3.6, 2.0, 2.3)).toBeGreaterThan(0.25);
  });

  it("sweeps two side panes up and back from the centre glass", () => {
    const glass = points("s700Glass").filter((p) => p[0] < 6), side = glass.filter((p) => Math.abs(p[2]) > 0.95), middle = glass.filter((p) => Math.abs(p[2]) < 0.4);
    expect(span(side, 0)[1]).toBeGreaterThan(span(middle, 0)[1] + 0.5);
    expect(span(side, 1)[1] - span(side, 1)[0]).toBeGreaterThan(0.3);
    expect(span(side, 1)[1]).toBeGreaterThan(3);
  });

  it("glazes its lamps: two headlamps and a tail lamp in a pane on each side", () => {
    const pane = points("lampPane").filter((p) => p[2] > 0), head = points("lampHead").filter((p) => p[2] > 0), tail = points("lampTail").filter((p) => p[2] > 0);
    const [z0, z1] = span(pane, 2);
    expect(z1 - z0).toBeGreaterThan(0.4);
    for (const lamp of [head, tail]) {
      expect(span(lamp, 2)[0]).toBeGreaterThan(z0);
      expect(span(lamp, 2)[1]).toBeLessThan(z1);
    }
    // the tail lamp stands inward of the headlamps
    expect(span(tail, 2)[1]).toBeLessThanOrEqual(span(head, 2)[0] + 0.02);
  });

  it("ends both blue bands on the nose, the thin one behind the thick one", () => {
    const thin = points("blue").filter((p) => p[1] < 1.62 && p[0] < 12), thick = points("blue").filter((p) => p[1] > 1.68 && p[0] < 12);
    expect(span(thick, 0)[0]).toBeGreaterThan(5);
    expect(span(thin, 0)[0]).toBeGreaterThan(span(thick, 0)[0] + 0.4);
  });
});

describe("the 923", () => {
  const doctor = car({ unit: "endCar", livery: "doctorYellow" }), central = car({ unit: "endCar", livery: "jrCentral" });

  it("is yellow and carries its tail lamps in the camera hatch below the headlamps", () => {
    const [r, , b] = doctor.color("body");
    expect(r!).toBeGreaterThan(b! + 0.4);
    expect(span(doctor.points("lampTail"), 0)[1]).toBeLessThan(span(doctor.points("lampHead"), 0)[0]);
  });

  it("has its own windows: fewer than the 700, and other ones on each side", () => {
    const panes = (c: typeof doctor, s: number): number => c.tris("glass").filter((t) => t[0]![2] * s > 0).length;
    expect(panes(doctor, 1)).toBeLessThan(panes(central, 1));
    expect(panes(doctor, 1)).not.toBe(panes(doctor, -1));
  });

  it("raises longer shields beside its pantograph than the 700", () => {
    const length = (livery: string): number => { const [a, b] = span(car({ unit: "middleCar", livery }).points("shield"), 0); return b - a; };
    expect(length("doctorYellow")).toBeGreaterThan(length("jrCentral") + 3);
  });
});
