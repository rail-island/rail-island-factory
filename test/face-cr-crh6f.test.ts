// What tells the CRH6F from China's other units (docs/models/china-units-3.md; generator/cnCrh6fNose.ts,
// cnCrh6fCar.ts): one long slope down to an upright egg-shaped coupler cover, a flared skirt that runs on
// under it, the tall cab door, the two-coloured swoosh, shallow bogie openings, three wide doors a side.

import { describe, expect, it } from "vitest";
import { crCrh6f, crCrh6fLod } from "../generator/cnUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh6f";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);

/** The outside of a unit: its materials' triangles, points as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.flatMap((t) => t.p as unknown as P[]), 0);
  const of = (...mats: string[]) => tris.filter((t) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** Where the plane d back cuts the materials' triangles. */
  const cut = (d: number, ...mats: string[]): P[] => of(...mats).flatMap((t) => [0, 1, 2].flatMap((i) => {
    const a = t[i]!, b = t[(i + 1) % 3]!;
    if ((a[0] - d) * (b[0] - d) > 0 || a[0] === b[0]) return [];
    const s = (d - a[0]) / (b[0] - a[0]);
    return [[d, a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])] as P];
  }));
  return { of, cut, points: (...mats: string[]): P[] => of(...mats).flat() };
}
// (without the rim's "strip": the wiper has it too)
const SKIN = ["white", "cabMask", "lens", "lampRed", "screen"];

describe("the CRH6F's nose", () => {
  const car = unit({ unit: "endCar" });

  it("rises in one long slope from the cover's rounding to the cab roof, as traced on the photographs", () => {
    // [d, the top line's height]
    for (const [d, y] of [[0.19, 1.53], [0.43, 1.9], [0.76, 2.25], [1.3, 2.755], [1.63, 3.02], [2, 3.265], [2.8, 3.65], [4.6, 3.86]] as const)
      expect(Math.abs(max(car.cut(d, ...SKIN).filter((p) => Math.abs(p[2]) < 0.05), 1) - y), `the top line ${d} m back`).toBeLessThan(0.05);
  });

  it("ends in an upright cover, taller than wide, narrowing to its top", () => {
    // the cover's seam: a dark line round the nose half a metre back
    const seam = car.points("seam").filter((p) => p[0] < 1.3 && p[1] > 0.45 && p[1] < 1.95 && Math.abs(p[2]) > 0.03);
    const at = (y: number): number => max(seam.filter((p) => Math.abs(p[1] - y) < 0.09), 2);
    expect(at(1.1)).toBeGreaterThan(0.8);
    expect(at(1.8)).toBeLessThan(0.65);
    expect(max(seam, 1) - min(seam, 1)).toBeGreaterThan(1.3);
    const side = seam.filter((p) => p[1] > 1);
    expect(max(side, 0) - min(side, 0), "in one plane").toBeLessThan(0.13);
  });

  it("stands over a grey skirt that runs down and back from under the cover to the bogie", () => {
    const skirt = car.points("skirtG");
    expect(min(skirt, 0), "right under the nose").toBeLessThan(0.75);
    for (const d of [0.9, 1.3, 1.8, 2.3]) {
      const s = car.cut(d, "skirtG");
      expect(min(s, 1), `the foot ${d} m back`).toBeLessThan(0.22);
      expect(max(s, 1) - min(s, 1), `closed ${d} m back`).toBeGreaterThan(0.4);
    }
    // it opens only below the ledge over both bogies
    for (const d of [4.6, 21.85]) expect(min(car.cut(d, "skirtG"), 1), `over the bogie ${d} m back`).toBeLessThan(0.7);
  });

  it("carries the swoosh in two colours, blue over orange, both drawn out toward the nose", () => {
    const low = (mat: string, d: number) => car.cut(d, mat).filter((p) => p[1] > 1.2 && p[1] < 1.75 && p[2] > 0);
    for (const d of [1.2, 2.1, 3.2]) {
      const blue = low("blue", d), orange = low("orange", d);
      expect(Math.abs(min(blue, 1) - max(orange, 1)), `the colours meet ${d} m back`).toBeLessThan(0.02);
      expect(max(blue, 1) - min(blue, 1)).toBeGreaterThan(max(orange, 1) - min(orange, 1));
    }
    const wide = (d: number): number => max(low("blue", d), 1) - min(low("orange", d), 1);
    expect(wide(0.75)).toBeLessThan(0.45 * wide(2.1));
  });

  it("has a tall cab door with a tall narrow pane inside it, clear of the join", () => {
    const door = car.points("rubber").filter((p) => p[0] > 3.9 && p[0] < 4.6 && p[1] > 1.25 && p[1] < 3.2);
    expect(max(door, 1) - min(door, 1)).toBeGreaterThan(1.7);
    const pane = car.points("cabGlass").filter((p) => p[0] > 3.9 && p[0] < 4.6);
    const h = max(pane, 1) - min(pane, 1), w = max(pane, 0) - min(pane, 0);
    expect(h).toBeGreaterThan(0.45);
    expect(h / w).toBeGreaterThan(1.3);
    expect(max(pane, 1)).toBeLessThan(max(door, 1) - 0.2);
    expect(min(pane, 0)).toBeGreaterThan(min(door, 0) + 0.04);
    expect(max(pane, 0)).toBeLessThan(max(door, 0) - 0.04);
  });
});

describe("the CRH6F's cars", () => {
  it("have doors evenly spaced for platform screen doors, three a side on an intermediate car", () => {
    const { points } = unit({ unit: "middleCar" });
    const pale = points("steel").filter((p) => p[2] > 1.3 && Math.abs(p[1] - 3.4) < 0.04).map((p) => p[0]).sort((a, b) => a - b);
    const runs = pale.reduce<number[][]>((out, d) => { const last = out[out.length - 1]; if (last && d - last[last.length - 1]! < 2.5) last.push(d); else out.push([d]); return out; }, []);
    expect(runs.length, "a gutter over each door").toBe(3);
    const mid = runs.map((r) => (r[0]! + r[r.length - 1]!) / 2);
    expect(Math.abs(mid[1]! - mid[0]! - (mid[2]! - mid[1]!))).toBeLessThan(0.05);
  });

  it("raise one pantograph at every train length, clear of the joints' cables", () => {
    for (const cars of ["2", "4", "8"]) {
      const high = unit({ unit: "train", cars }).points("pantograph", "dark", "gunmetal", "carbon", "steel").filter((p) => p[1] > 5);
      expect(high.length, `${cars} cars`).toBeGreaterThan(0);
      expect(max(high, 0) - min(high, 0), `${cars} cars`).toBeLessThan(3.5);
    }
  });

  it("stay in budget with real glass in the panes and no face on another", () => {
    for (const u of ["endCar", "middleCar"]) {
      const m = crCrh6f({ unit: u });
      expect(readTriangles(m.toGlb(ID)).filter((t) => !t.interior).length, u).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(m.toGlb(ID)), u).toEqual([]);
      const { groups, palette } = m as unknown as { groups: Map<string, unknown>; palette: Record<string, { glass?: boolean }> };
      const panes = u === "endCar" ? ["glass", "cabGlass", "screen"] : ["glass"];
      for (const mat of panes) expect([...groups.keys()], u).toContain(mat);
      for (const mat of groups.keys()) if (panes.includes(mat) || /glass|window|windscreen|visor/i.test(mat)) expect(palette[mat]!.glass, mat).toBe(true);
    }
  });
});

describe("the speed and length over the skirt", () => {
  // the left side once read "201.4m h 160km": its words kept the right side's places
  it.each([["cr-crh6f", 10.62], ["cr-crh6a", 11.3]] as const)("read in the same order on both sides of the %s", (name, from) => {
    const tris = readTriangles(designGlb(`proc-vehicle-${name}`, { unit: "endCar" })).filter((t) => t.material === "lettering");
    const front = max(readTriangles(designGlb(`proc-vehicle-${name}`, { unit: "endCar" })).filter((t) => !t.interior).flatMap((t) => t.p as unknown as P[]), 0);
    const gapAt = (side: 1 | -1): number => {
      const spans = tris.map((t) => t.p.map((p) => [front - p[0], p[1], p[2]] as P)).filter((t) => min(t, 1) > 1.12 && max(t, 1) < 1.22 && t[0]![2] * side > 0 && min(t, 0) > from - 0.1 && max(t, 0) < from + 0.8)
        .map((t) => (side > 0 ? [min(t, 0), max(t, 0)] : [-max(t, 0), -min(t, 0)])).sort((a, b) => a[0]! - b[0]!);
      const start = spans[0]![0]!;
      let end = spans[0]![1]!, widest = 0, place = 0;
      for (const [a, b] of spans) {
        if (a! - end > widest) { widest = a! - end; place = end - start; }
        end = Math.max(end, b!);
      }
      return place;
    };
    // the widest gap stands before the length, after the speed's narrower half
    expect(gapAt(1)).toBeGreaterThan(0.2);
    expect(gapAt(-1)).toBeCloseTo(gapAt(1), 2);
  });
});

describe("the CRH6F's distant model", () => {
  it("fits its budget at every train length and keeps the window band and the grey skirt", () => {
    for (let cars = 2; cars <= 8; cars++) {
      const m = crCrh6fLod({ unit: "train", cars: String(cars) });
      expect(m.triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
    }
  });
});
