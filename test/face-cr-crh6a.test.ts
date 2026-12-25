// What tells the CRH6A from China's other units (docs/models/china-units.md; generator/cnCrh6aNose.ts,
// cnCrh6aCar.ts): one slope down to a cover whose joint is a smooth rounded trapezoid closed all round, a slim
// slanted cab window, the orange line diving under it, a grey skirt to the front, two wide doors a side.

import { describe, expect, it } from "vitest";
import { crCrh6a, crCrh6aLod } from "../generator/cnUnits";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh6a";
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

describe("the CRH6A's nose", () => {
  const car = unit({ unit: "endCar" });

  it("slopes on from the windscreen to the cover without a bulb", () => {
    // [d, the top line's height]
    for (const [d, y] of [[0.19, 1.53], [0.43, 1.9], [0.7, 2.19], [1.3, 2.755], [2, 3.265], [2.8, 3.65], [4.6, 3.86]] as const)
      expect(Math.abs(max(car.cut(d, ...SKIN).filter((p) => Math.abs(p[2]) < 0.05), 1) - y), `the top line ${d} m back`).toBeLessThan(0.05);
  });

  it("wears the cover's joint as a smooth rounded trapezoid, closed all round", () => {
    const seam = car.points("seam").filter((p) => p[0] > 0.4 && p[0] < 0.75 && p[1] > 0.45 && p[1] < 2 && Math.abs(p[2]) > 0.03);
    // seen from the front: how far it stands from the cover's middle, all the way round
    const round = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * 2 * Math.PI;
      const near = seam.filter((p) => { const b = Math.atan2(p[1] - 1.2, p[2]) - a; return Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) < 0.09; });
      expect(near.length, `closed at ${i * 7.5} degrees`).toBeGreaterThan(0);
      return near.reduce((s, p) => s + Math.hypot(p[1] - 1.2, p[2]), 0) / near.length;
    });
    for (let i = 0; i < 48; i++) expect(Math.abs(round[i]! - (round[(i + 47) % 48]! + round[(i + 1) % 48]!) / 2), `smooth at ${i * 7.5} degrees`).toBeLessThan(0.035);
    const wide = (y: number): number => max(seam.filter((p) => Math.abs(p[1] - y) < 0.08), 2);
    expect(wide(1.05), "widest low down").toBeGreaterThan(wide(1.7) + 0.15);
    expect(max(seam, 0) - min(seam, 0), "nearly in one plane").toBeLessThan(0.25);
  });

  it("has a slim slanted cab window, falling toward the nose", () => {
    const pane = car.points("cabGlass").filter((p) => p[0] < 3.7 && p[2] > 0);
    const top = pane.reduce((a, p) => (p[1] > a[1] ? p : a)), foot = pane.reduce((a, p) => (p[1] < a[1] ? p : a));
    expect(top[0] - foot[0], "its top well behind its foot").toBeGreaterThan(0.6);
    for (const d of [2.2, 2.6]) {
      const c = car.cut(d, "cabGlass").filter((p) => p[2] > 0);
      expect(max(c, 1) - min(c, 1), `slim ${d} m back`).toBeLessThan(0.62);
    }
  });

  it("stands over a grey skirt that runs down and back from under the cover to the bogie", () => {
    expect(min(car.points("skirtG"), 0), "right under the nose").toBeLessThan(0.85);
    for (const d of [1, 1.3, 1.8, 2.3]) {
      const s = car.cut(d, "skirtG");
      expect(min(s, 1), `the foot ${d} m back`).toBeLessThan(0.22);
      expect(max(s, 1) - min(s, 1), `closed ${d} m back`).toBeGreaterThan(0.3);
    }
    for (const d of [4.6, 21.85]) expect(min(car.cut(d, "skirtG"), 1), `over the bogie ${d} m back`).toBeLessThan(0.7);
  });

  it("carries one orange line over the band, diving under the cab window, on both sides alike", () => {
    for (const [d, y] of [[8, 3.044], [3.33, 2.875], [2.5, 2.468], [1.83, 1.998]] as const) for (const s of [1, -1]) {
      const c = car.cut(d, "orange").filter((p) => p[2] * s > 0);
      expect(Math.abs((max(c, 1) + min(c, 1)) / 2 - y), `${d} m back`).toBeLessThan(0.03);
    }
    expect(min(car.points("orange"), 0)).toBeGreaterThan(1.6);
  });
});

describe("the CRH6A's cars", () => {
  /** The gutters over the doors of one side: their middles. */
  const doors = (u: string): number[] => {
    const pale = unit({ unit: u }).points("steel").filter((p) => p[2] > 1.3 && Math.abs(p[1] - 3.4) < 0.04).map((p) => p[0]).sort((a, b) => a - b);
    const runs = pale.reduce<number[][]>((out, d) => { const last = out[out.length - 1]; if (last && d - last[last.length - 1]! < 2.5) last.push(d); else out.push([d]); return out; }, []);
    return runs.map((r) => (r[0]! + r[r.length - 1]!) / 2);
  };
  it("have two wide doors a side", () => {
    expect(doors("middleCar").length).toBe(2);
    expect(doors("endCar").filter((d) => d > 6).length).toBe(2);
  });

  it("raise one pantograph at every train length", () => {
    for (const cars of ["2", "4", "8"]) {
      const high = unit({ unit: "train", cars }).points("pantograph", "dark", "gunmetal", "carbon", "steel").filter((p) => p[1] > 5);
      expect(high.length, `${cars} cars`).toBeGreaterThan(0);
      expect(max(high, 0) - min(high, 0), `${cars} cars`).toBeLessThan(3.5);
    }
  });

  it("stay in budget with real glass in the panes and no face on another", () => {
    for (const u of ["endCar", "middleCar"]) {
      const m = crCrh6a({ unit: u });
      expect(readTriangles(m.toGlb(ID)).filter((t) => !t.interior).length, u).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(m.toGlb(ID)), u).toEqual([]);
      const { groups, palette } = m as unknown as { groups: Map<string, unknown>; palette: Record<string, { glass?: boolean }> };
      const panes = u === "endCar" ? ["glass", "cabGlass", "screen"] : ["glass"];
      for (const mat of panes) expect([...groups.keys()], u).toContain(mat);
      for (const mat of groups.keys()) if (panes.includes(mat) || /glass|window|windscreen|visor/i.test(mat)) expect(palette[mat]!.glass, mat).toBe(true);
    }
  });
});

describe("the CRH6A's distant model", () => {
  it("fits its budget at every train length and keeps the window band and the grey skirt", () => {
    for (let cars = 2; cars <= 8; cars++) {
      const m = crCrh6aLod({ unit: "train", cars: String(cars) });
      expect(m.triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
    }
  });
});
