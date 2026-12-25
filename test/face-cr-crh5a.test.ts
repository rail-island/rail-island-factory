// What tells the CRH5A from the CRH5G and the other Chinese trains (docs/models/china-units.md, "The
// CRH5A's body"; generator/cnCrh5aNose.ts, cnCrh5aCar.ts): the bulbous coupler cover, short broad lamps
// curving up from it, the leading bogie in the open behind the skirt, a nose flush with the body, a
// roof with grilles, wells and raised plates. Regression: the bogie stood behind the skirt, the nose
// ended in a step, the lamps were thin straight strips and the roof was bare.

import { describe, expect, it } from "vitest";
import { crh5a, crh5aLod } from "../generator/cnCrh5a";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS, designGlb, toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh5a";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);

/** The outside of a unit: its materials' triangles as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.flatMap((t) => t.p as unknown as P[]), 0);
  const of = (...mats: string[]) => tris.filter((t) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { of, points: (...mats: string[]): P[] => of(...mats).flat() };
}
const params = DESIGNS.get(ID)!.params!;

describe("the CRH5A's face", () => {
  const car = unit({ unit: "endCar" });
  const lamp = car.points("lampRim", "lens").filter((p) => p[2] > 0), white = car.of("white");
  /** The outermost white surface at (d, y): its half width, 0 where there is none. */
  const half = (d: number, y: number): number => {
    let best = 0;
    for (const t of white) {
      const [a, b, c] = t as [P, P, P], q = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(q) < 1e-9) continue;
      const u = ((d - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / q, v = ((b[0] - a[0]) * (y - a[1]) - (d - a[0]) * (b[1] - a[1])) / q;
      if (u >= 0 && v >= 0 && u + v <= 1) best = Math.max(best, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
    }
    return best;
  };

  it("shows the whole leading bogie behind the skirt", () => {
    // the skirt ends 3.6 - 4.1 m behind the tip and starts again behind the bay
    for (const y of [0.6, 0.8]) {
      expect(half(3.2, y), `the skirt at ${y} m`).toBeGreaterThan(1);
      expect(half(8.2, y), `the cars' skirt at ${y} m`).toBeGreaterThan(1);
      for (let d = 4.2; d < 7.4; d += 0.2) expect(half(d, y), `open at ${d.toFixed(1)} m, ${y} m up`).toBe(0);
    }
    const wheels = car.points("wheel").filter((p) => p[0] < 10);
    expect(min(wheels, 0)).toBeGreaterThan(3.4);
    expect(max(wheels, 0)).toBeLessThan(7.2);
  });

  it("runs flush from the nose into the body", () => {
    for (const y of [1.3, 1.6, 2.3, 3, 3.4]) for (let d = 6; d < 7.5; d += 0.1) {
      const a = half(d, y), b = half(d + 0.1, y);
      if (a > 0 && b > 0) expect(Math.abs(b - a), `no step at ${d.toFixed(1)} m, ${y} m up`).toBeLessThan(0.04);
    }
  });

  it("has a blunt, bulbous coupler cover", () => {
    const front = car.points("white").filter((p) => p[0] < 0.26);
    // a quarter of a metre behind the tip it is already more than 0.9 m wide and 0.5 m tall
    expect(max(front, 2) - min(front, 2)).toBeGreaterThan(0.9);
    expect(max(front, 1) - min(front, 1)).toBeGreaterThan(0.5);
  });

  it("has short, broad lamps curving up and out from the cover", () => {
    const long = max(lamp, 0) - min(lamp, 0), wide = max(lamp, 2) - min(lamp, 2), tall = max(lamp, 1) - min(lamp, 1);
    expect(long).toBeLessThan(1.4);
    expect(min(lamp, 0)).toBeGreaterThan(0.75);
    expect(wide).toBeGreaterThan(0.3);
    expect(tall).toBeGreaterThan(0.45);
    const top = lamp.filter((p) => p[1] > max(lamp, 1) - 0.1), foot = lamp.filter((p) => p[1] < min(lamp, 1) + 0.1);
    expect(min(top, 0)).toBeGreaterThan(max(foot, 0));
  });

  it("carries the name between the lamps", () => {
    const name = car.points("lettering").filter((p) => p[0] < 1.6);
    expect(name.length).toBeGreaterThan(100);
    const zs = [...new Set(name.map((p) => p[2]))].sort((a, b) => a - b);
    expect(zs.filter((z, i) => i > 0 && z - zs[i - 1]! > 0.12)).toHaveLength(2);
  });

  it("has every facet of the hollow under the windscreen facing out", () => {
    // the pillars' inner sides look at the opposite pillar: they were turned inward once and left holes
    const up = readTriangles(designGlb(ID, { unit: "endCar" })).filter((t) => t.material === "cabMask" && !t.interior);
    for (const t of up) {
      const [a, b, c] = t.p as unknown as [P, P, P];
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      expect(ny).toBeGreaterThan(-1e-6);
    }
  });
});

describe("the CRH5A's cars", () => {
  it("carry grilles and a raised plate on every roof, more grilles behind the cab: one on the right, two on the left", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }]) {
      const car = unit(v), end = v.unit === "endCar", right = car.of("louvreDark").filter((t) => t.every((p) => p[2] > 0));
      const starts = [...new Set(right.map((t) => min(t, 0).toFixed(2)))];
      expect(starts, v.unit).toHaveLength(end ? 5 : 4);
      if (end) expect([...new Set(car.of("louvreDark").filter((t) => t.every((p) => p[2] < 0)).map((t) => min(t, 0).toFixed(2)))]).toHaveLength(6);
      expect(max(car.points("roofG").filter((p) => Math.abs(p[2]) < 0.7), 1), v.unit).toBeGreaterThan(4.33);
    }
  });

  it("have nine windows and a narrow pane on a side of an intermediate car, oval ones in its doors", () => {
    const panes = unit({ unit: "middleCar" }).of("glass").filter((t) => t.every((p) => p[2] > 0)).map((t) => [min(t, 0), max(t, 0)] as const).sort((a, b) => a[0] - b[0]);
    const spans: [number, number][] = [];
    for (const [a, b] of panes) { const s = spans[spans.length - 1]; if (s && a <= s[1] + 0.01) s[1] = Math.max(s[1], b); else spans.push([a, b]); }
    expect(spans.filter(([a, b]) => b - a > 1)).toHaveLength(9);
    expect(spans.filter(([a, b]) => b - a > 0.5 && b - a < 1)).toHaveLength(1);
    expect(spans.filter(([a, b]) => b - a < 0.5)).toHaveLength(2);
  });

  it("raise one pantograph at every train length", () => {
    for (const cars of ["2", "4", "8"]) {
      const high = unit({ unit: "train", cars }).points("gunmetal", "wiperArm", "steel", "pantograph", "carbon", "dark").filter((p) => p[1] > 5.5);
      expect(high.length, cars).toBeGreaterThan(0);
      expect(max(high, 0) - min(high, 0), cars).toBeLessThan(3);
    }
  });
});

describe("the CRH5A's surfaces", () => {
  it("lie on one another nowhere, near and far", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "6" }] as Record<string, string>[]) {
      expect(findCoplanarOverlaps(toGlb(ID, crh5a(params, v))), JSON.stringify(v)).toEqual([]);
      expect(findCoplanarOverlaps(toGlb(ID, crh5aLod(params, v))), `${JSON.stringify(v)} far`).toEqual([]);
    }
  });

  it("fit the distant model's budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crh5aLod(params, { unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
