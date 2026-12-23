// What tells the enhanced CRH5G from the CRH5A and the other Chinese trains (docs/models/china-units-3.md;
// generator/cnCrh5gNose.ts, cnCrh5gCar.ts): a compact windscreen ending well above short, tall lamp
// clusters, the name between them, a lower body that runs smooth behind the cab, a faired roof hump.

import { describe, expect, it } from "vitest";
import { crh5gLod, crh5g } from "../generator/cnCrh5g";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS, designGlb, toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh5g";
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

describe("the CRH5G's face", () => {
  const car = unit({ unit: "endCar" });
  const screen = car.points("screen"), lamp = car.points("lampRim", "lens").filter((p) => p[2] > 0 && p[0] < 3);

  it("has a compact windscreen that ends well above the coupler cover and does not wrap to a point", () => {
    expect(min(screen, 0)).toBeGreaterThan(1.7);
    expect(max(screen, 0)).toBeLessThan(4.2);
    expect(min(screen, 1)).toBeGreaterThan(2.4);
    expect(max(screen, 2)).toBeLessThan(1.0);
    // its foot stands over the lamps' middle, its glass well inside the face's half width
    expect(min(screen, 1)).toBeGreaterThan((min(lamp, 1) + max(lamp, 1)) / 2 + 0.3);
  });

  it("has short, tall lamp clusters, widest at their outer top", () => {
    const tall = max(lamp, 1) - min(lamp, 1), wide = max(lamp, 2) - min(lamp, 2);
    expect(tall).toBeGreaterThan(0.4);
    expect(tall / wide).toBeGreaterThan(0.75);
    const low = lamp.filter((p) => p[1] < min(lamp, 1) + 0.1 * tall), high = lamp.filter((p) => p[1] > max(lamp, 1) - 0.1 * tall);
    expect(min(high, 2)).toBeGreaterThan(max(low, 2));
  });

  it("carries the name between the lamps", () => {
    const name = car.points("lettering").filter((p) => p[0] < 1.1);
    expect(name.length).toBeGreaterThan(100);
    expect(max(name, 2)).toBeLessThan(max(lamp, 2));
    // three characters: two gaps wider than 0.15 m across the face
    const zs = [...new Set(name.map((p) => p[2]))].sort((a, b) => a - b);
    expect(zs.filter((z, i) => i > 0 && z - zs[i - 1]! > 0.15)).toHaveLength(2);
  });

  it("lets the lower body run smooth from the nose into the car", () => {
    const white = car.of("white");
    /** The half width of the white side at height y, d back. */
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
    for (const y of [1.25, 1.5, 1.75]) for (let d = 4.1; d < 8.1; d += 0.2) {
      const a = half(d, y), b = half(d + 0.2, y);
      expect(a, `the side stands at ${d.toFixed(1)} m, ${y} m up`).toBeGreaterThan(1.4);
      expect(Math.abs(b - a), `no step at ${d.toFixed(1)} m, ${y} m up`).toBeLessThan(0.035);
    }
  });

  it("has a low faired hump behind the cab: its front rises gently", () => {
    const top = (d: number): number => max(car.points("white", "roofG").filter((p) => Math.abs(p[0] - d) < 0.16 && Math.abs(p[2]) < 0.8), 1);
    const hump = car.points("white", "roofG").filter((p) => p[0] > 5 && p[0] < 12);
    expect(max(hump, 1)).toBeLessThan(4.3);
    const roof = max(hump.filter((p) => p[0] < 5.5), 1);
    expect(max(hump, 1) - roof).toBeGreaterThan(0.12);
    let last = top(5.7);
    for (let d = 5.9; d < 8; d += 0.2) { const y = top(d); if (y > 0) { expect(y - last, `the hump's rise at ${d.toFixed(1)} m`).toBeLessThan(0.2); last = y; } }
  });
});

describe("the CRH5G's cars", () => {
  it("have nine windows on a side of an intermediate car and doors with a tall oval window", () => {
    const { of } = unit({ unit: "middleCar" });
    const panes = of("glass").filter((t) => t.every((p) => p[2] > 0)).map((t) => [min(t, 0), max(t, 0)] as const).sort((a, b) => a[0] - b[0]);
    const spans: [number, number][] = [];
    for (const [a, b] of panes) { const s = spans[spans.length - 1]; if (s && a <= s[1] + 0.01) s[1] = Math.max(s[1], b); else spans.push([a, b]); }
    expect(spans.filter(([a, b]) => b - a > 1)).toHaveLength(9);
    expect(spans.filter(([a, b]) => b - a < 0.6)).toHaveLength(2);
  });

  it("raise one pantograph at every train length", () => {
    for (const cars of ["2", "4", "8"]) {
      const high = unit({ unit: "train", cars }).points("gunmetal", "wiperArm", "steel", "pantograph", "dark").filter((p) => p[1] > 5.5);
      expect(high.length, cars).toBeGreaterThan(0);
      expect(max(high, 0) - min(high, 0), cars).toBeLessThan(3);
    }
  });
});

describe("the CRH5G's surfaces", () => {
  it("lie on one another nowhere, near and far", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "6" }] as Record<string, string>[]) {
      expect(findCoplanarOverlaps(toGlb(ID, crh5g(params, v))), JSON.stringify(v)).toEqual([]);
      expect(findCoplanarOverlaps(toGlb(ID, crh5gLod(params, v))), `${JSON.stringify(v)} far`).toEqual([]);
    }
  });

  it("fit the distant model's budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crh5gLod(params, { unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
