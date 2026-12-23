// What tells the Renfe S-106 Avril from the other Talgos (docs/models/spain-trains.md; generator/esS106Nose.ts,
// esS106Car.ts): a smooth tapering nose in two halves without a step, a small windscreen high in a large dark hood
// with its lamp window and grille, the livery's sweeps running up to the hood, coaches lower than the power cars.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { renfeS106, renfeS106Lod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-s106";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A unit's triangles, points as [d behind the coupling plane ahead, height, side]. */
function unit(params: Record<string, string>, length: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = length / 2;
  const faces = (...mats: string[]): P[][] => tris.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** What shows at the point (a, b) seen along axis k from its positive side. */
  const seen = (k: 0 | 1 | 2, a: number, b: number): { mat: string; at: number } => {
    const [i, j] = k === 0 ? [2, 1] as const : k === 1 ? [0, 2] as const : [0, 1] as const;
    let best = { mat: "", at: -Infinity };
    for (const t of tris) {
      const [p, q, r] = t.p.map((v): P => [k === 0 ? v[0] : front - v[0], v[1], v[2]]) as [P, P, P];
      const det = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / det, v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]);
      if (at > best.at) best = { mat: t.material, at };
    }
    return best;
  };
  return { faces, seen };
}

describe("the S-106's power car", () => {
  const { faces, seen } = unit({}, 19.4);
  const tip = (): number => Math.min(...faces("plum").flat().map((p) => p[0]));

  it("has a nose without a shelf or a lip: the slope runs on from the tip to the roof", () => {
    const t = tip();
    let last = seen(1, t + 0.15, 0.12).at;
    expect(last).toBeGreaterThan(1.1);
    for (let d = 0.3; d < 6.3; d += 0.15) {
      const y = seen(1, t + d, 0.12).at, rise = (y - last) / 0.15;
      if (d < 2.4 || d > 4.3) {
        expect(rise, `${d.toFixed(2)} m back`).toBeGreaterThan(-0.02);
        expect(rise, `${d.toFixed(2)} m back`).toBeLessThan(1.6);
      }
      last = y;
    }
  });

  it("tapers in plan: narrower at the coupler cover than at the lamps and the cab", () => {
    const t = tip(), half = (d: number): number => seen(2, t + d, 1.15).at;
    expect(half(0.3)).toBeLessThan(half(1) - 0.15);
    expect(half(1)).toBeLessThan(half(2.5) - 0.1);
    expect(half(2.5)).toBeLessThan(half(6));
  });

  it("shows the cover's seam between its halves and behind them", () => {
    const seams = faces("seam").flat(), t = tip();
    expect(seams.some((p) => Math.abs(p[2]) < 0.02 && p[0] < t + 0.3)).toBe(true);
    expect(seams.some((p) => p[2] > 0.8 && p[0] < t + 0.7 && p[1] > 1)).toBe(true);
  });

  it("sets a small windscreen high in the dark hood, the lamp window and the grille below it", () => {
    const t = tip(), glass = faces("screenGlass").flat(), hood = faces("hood").flat(), lamp = faces("lampPane").flat().filter((p) => Math.abs(p[2]) < 0.4), grille = faces("slot").flat().filter((p) => p[0] < t + 1.4 && Math.abs(p[2]) < 0.4 && p[1] > 1.5);
    expect(span(glass, 0)[1] - span(glass, 0)[0]).toBeLessThan(0.55 * (span(hood, 0)[1] - span(hood, 0)[0]));
    expect(span(glass, 0)[0] - span(hood, 0)[0]).toBeGreaterThan(1);
    expect(span(lamp, 0)[1]).toBeLessThan(span(glass, 0)[0]);
    expect(span(grille, 0)[1]).toBeLessThan(span(lamp, 0)[0] + 0.05);
    expect(span(glass, 2)[1]).toBeLessThan(1);
  });

  it("runs the turquoise and the orange sweep up to the hood's grey edge", () => {
    for (const [mat, low] of [["turquoise", 2.4], ["orange", 3]] as const) {
      const band = faces(mat).flat().filter((p) => p[2] > 0 && p[0] < 7), edge = faces("edge").flat().filter((p) => p[2] > 0 && p[0] < 7);
      const top = band.reduce((a, p) => (p[1] > a[1] ? p : a));
      expect(top[1], mat).toBeGreaterThan(low);
      expect(Math.min(...band.map((q) => Math.min(...edge.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))))), mat).toBeLessThan(0.02);
    }
  });

  it("carries no passenger window", () => {
    expect(faces("glass")).toHaveLength(0);
  });
});

describe("the S-106's coaches", () => {
  const T = unit({ unit: "train", cars: "5" }, 2 * 19.4 + 3 * 13.21);

  it("stand lower than the power cars, their roof raised only beside them", () => {
    const top = (d: number): number => T.seen(1, d, 0.5).at;
    expect(top(18.8)).toBeGreaterThan(3.95);
    for (const d of [19.4 + 9, 19.4 + 13.21 + 6, 19.4 + 2 * 13.21 + 4.2]) expect(top(d), `${d} m back`).toBeLessThan(3.8);
    for (const d of [19.4 + 2, 19.4 + 3 * 13.21 - 2]) expect(top(d), `${d} m back`).toBeGreaterThan(3.95);
  });

  it("keep the windows of the only car of a three-car set clear of both equipment bays", () => {
    const one = unit({ unit: "train", cars: "3", livery: "ave" }, 2 * 19.4 + 13.21), glass = one.faces("glass").flat();
    expect(span(glass, 0)[0]).toBeGreaterThan(19.4 + 2.8);
    expect(span(glass, 0)[1]).toBeLessThan(19.4 + 13.21 - 2.8);
  });

  it("ride on single axles, one at each joint between coaches", () => {
    const at = [...new Set(T.faces("tread").filter((t) => t.every((p) => p[0] > 19.4 && p[0] < 59)).map((t) => Math.round(t.reduce((s, p) => s + p[0], 0) / 3 * 2) / 2))];
    const axles = [19.4 + 2.35, 32.61, 45.82, 59.03 - 2.35];
    for (const d of axles) expect(at.some((x) => Math.abs(x - d) < 0.8), `${d}`).toBe(true);
    expect(at.every((x) => axles.some((d) => Math.abs(x - d) < 1.1))).toBe(true);
  });
});

describe("the S-106's triangles", () => {
  it("stay in the budget, near and far, in both liveries", () => {
    for (const livery of ["avlo", "ave"]) {
      expect(renfeS106({ livery }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      for (const u of ["endCar", "middleCar"]) expect(renfeS106Lod({ unit: u, livery }).triangleCount()).toBeLessThanOrEqual(100);
    }
    for (let cars = 3; cars <= 8; cars++) expect(renfeS106Lod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
