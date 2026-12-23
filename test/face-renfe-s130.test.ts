// What tells the Renfe S-130 from the other Talgos (docs/models/spain-trains.md; generator/esS130Nose.ts,
// esS130Car.ts): the coupler hatch flush under the lamps, one solid grey hood with small teardrop side
// windows behind a pillar, the lamps behind a pane over the windscreen, power cars and coaches unlike.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { renfeS130, renfeS130Lod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-s130";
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

describe("the S-130's power car", () => {
  const { faces, seen } = unit({}, 20);
  // d behind the tip: 7 cm behind the coupling plane
  const ahead = (y: number, z = 0.1): number => 10 - seen(0, z, y).at - 0.07;

  it("carries the hatch flush with the hood: no shelf, no lip", () => {
    // the front of the hatch stands upright, its lid runs on into the hood without a step
    for (const y of [0.9, 1.0, 1.1, 1.2]) expect(ahead(y), `${y} m up`).toBeLessThan(0.06);
    expect(ahead(0.62)).toBeGreaterThan(0.08);
    let last = seen(1, 0.12, 0.1).at;
    expect(last).toBeGreaterThan(1.3);
    for (let d = 0.27; d < 4.6; d += 0.15) {
      const y = seen(1, d, 0.1).at, rise = (y - last) / 0.15;
      expect(rise, `${d.toFixed(2)} m back`).toBeGreaterThan(0.1);
      expect(rise, `${d.toFixed(2)} m back`).toBeLessThan(1.1);
      last = y;
    }
  });

  it("is half round below: its foot narrows to the middle", () => {
    for (const [z, y] of [[0.95, 0.72], [0.75, 0.56]] as const) expect(ahead(y, z), `${z} m out`).toBeGreaterThan(0.44);
    expect(ahead(0.72, 0.5)).toBeLessThan(0.44);
  });

  it("has one solid grey hood: grey all round the windscreen and the side window, white under its curved edge", () => {
    for (const [d, z] of [[2.6, 0], [3.1, 0.85], [3.5, 0.88], [4.0, 0.9], [4.4, 0.95], [4.75, 0.3]] as const) expect(["hoodG", "shroudG", "hoodSeam"], `${d}, ${z}`).toContain(seen(1, d, z).mat);
    for (const [d, y] of [[3.3, 2.6], [3.8, 2.765], [4.3, 2.99], [4.6, 3.3]] as const) expect(seen(2, d, y).mat, `${d} back, ${y} up`).toBe("hoodG");
    for (const [d, y] of [[3.3, 2.35], [3.9, 2.65], [4.5, 2.6]] as const) expect(seen(2, d, y).mat, `${d} back, ${y} up`).toBe("white");
  });

  it("holds a small side window apart from the windscreen", () => {
    const glass = faces("cabGlass").filter((t) => t.every((p) => p[2] > 0)), side = glass.filter((t) => t.every((p) => p[2] > 0.95)).flat(), front = glass.filter((t) => t.every((p) => p[2] < 0.8)).flat();
    expect(side.length + front.length).toBe(glass.length * 3);
    expect(span(side, 0)[1] - span(side, 0)[0]).toBeLessThan(1.3);
    expect(span(side, 1)[1] - span(side, 1)[0]).toBeLessThan(0.75);
    expect(span(side, 2)[0] - span(front, 2)[1]).toBeGreaterThan(0.25);
  });

  it("has its three upper lamps flush behind the pane over the windscreen", () => {
    const lamps = faces("lampHead").flat().filter((p) => p[1] > 3), pane = faces("lampPane").flat();
    expect(span(lamps, 0)[0]).toBeGreaterThan(span(pane, 0)[0]);
    expect(span(lamps, 0)[1]).toBeLessThan(span(pane, 0)[1]);
    for (const z of [-0.21, 0, 0.21]) expect(seen(1, 4.27, z).mat).toBe("lampHead");
    expect(seen(1, 4.27, 0.21).at - seen(1, 4.27, 0.4).at).toBeLessThan(0.03);
  });

  it("differs from the coaches: no passenger window or door, a metre-high wheel", () => {
    expect(faces("glass")).toHaveLength(0);
    expect(span(faces("tread").flat(), 1)[1]).toBeCloseTo(1.03, 1);
  });
});

describe("the S-130's coaches", () => {
  const T = unit({ unit: "train", cars: "5" }, 2 * 20 + 3 * 13.14);
  /** The panes over 1 m long on the +Z side in a coach, front coach first. */
  const windows = (k: number): number => {
    const a = 20 + 13.14 * k, runs = T.faces("glass").filter((t) => t.every((p) => p[2] > 1 && p[0] > a && p[0] < a + 13.14)).map((t) => span(t, 0)).sort((p, q) => p[0] - q[0]);
    const out: Array<[number, number]> = [];
    for (const r of runs) { const l = out[out.length - 1]; if (l && r[0] < l[1] + 0.05) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); }
    return out.filter((r) => r[1] - r[0] > 1).length;
  };

  it("have five windows, the ones beside the power cars three", () => {
    expect([windows(0), windows(1), windows(2)]).toEqual([3, 5, 3]);
  });

  it("stand lower than the power cars, their roof raised only beside them", () => {
    const top = (d: number): number => T.seen(1, d, 0.5).at;
    expect(top(17.7)).toBeGreaterThan(3.9);
    expect(top(20 + 1.2)).toBeGreaterThan(3.7);
    for (const d of [20 + 6, 20 + 13.14 + 6, 20 + 2 * 13.14 + 6]) expect(top(d), `${d} m back`).toBeLessThan(3.37);
    expect(top(20 + 3 * 13.14 - 1.2)).toBeGreaterThan(3.7);
  });

  it("ride on single axles, one at each joint between coaches", () => {
    const at = [...new Set(T.faces("tread").filter((t) => t.every((p) => p[0] > 19.9 && p[0] < 59.5)).map((t) => Math.round(t.reduce((s, p) => s + p[0], 0) / 3)))].sort((a, b) => a - b);
    for (const d of [23.65, 33.14, 46.28, 55.77]) expect(at.some((x) => Math.abs(x - d) < 0.8), `${d}`).toBe(true);
    expect(at.every((x) => [23.65, 33.14, 46.28, 55.77].some((d) => Math.abs(x - d) < 1.1))).toBe(true);
  });
});

describe("the S-130's triangles", () => {
  it("stay in the budget, near and far", () => {
    expect(renfeS130().exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    for (const u of ["endCar", "middleCar"]) expect(renfeS130Lod({ unit: u }).triangleCount()).toBeLessThanOrEqual(100);
    for (let cars = 3; cars <= 8; cars++) expect(renfeS130Lod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
