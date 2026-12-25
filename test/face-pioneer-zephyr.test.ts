// What tells the Pioneer Zephyr from the later Zephyrs and from a plain streamliner: the round
// shovel nose with its mesh grilles and big lamp, unbroken flutes, the glazed lounge end
// (docs/models/pioneer-zephyr.md).

import { describe, expect, it } from "vitest";
import { pioneerZephyr, ZEPHYR_LENGTH } from "../generator/pioneerZephyr";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const load = (unit: string): Tri[] => readTriangles(pioneerZephyr({ unit }).toGlb("z"));
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the Pioneer Zephyr's nose", () => {
  const ts = load("powerCar"), tip = ZEPHYR_LENGTH.powerCar / 2;
  const glass = points(ts, "cabGlass");

  it("is round in plan: the windscreen's foot curves back all the way from the centre post", () => {
    const back = (z: number) => tip - Math.max(...glass.filter((p) => p[1] < 2.12 && Math.abs(Math.abs(p[2]) - z) < 0.12).map((p) => p[0]));
    expect(back(0.55) - back(0.15)).toBeGreaterThan(0.05);
    expect(back(1.1) - back(0.55)).toBeGreaterThan(0.25);
  });

  it("stands its windscreen steep, under 20 degrees from upright", () => {
    const mid = glass.filter((p) => Math.abs(p[2]) < 0.2);
    const foot = mid.filter((p) => p[1] < 2.12), head = mid.filter((p) => p[1] > 2.7);
    const lean = Math.max(...foot.map((p) => p[0])) - Math.max(...head.map((p) => p[0]));
    expect(lean).toBeGreaterThan(0.1);
    expect(lean / 0.62).toBeLessThan(Math.tan((20 * Math.PI) / 180));
  });

  it("has a big headlight standing out over grilles of at least ten level slats", () => {
    const lamp = points(ts, "lampHead"), grille = points(ts, "grille");
    expect(Math.max(...lamp.map((p) => p[1])) - Math.min(...lamp.map((p) => p[1]))).toBeGreaterThan(0.36);
    const crown = Math.max(...grille.filter((p) => p[1] > 3.45).map((p) => p[0]));
    expect(Math.max(...lamp.map((p) => p[0]))).toBeGreaterThan(crown + 0.2);
    const slats = new Set(points(ts, "ss").filter((p) => p[0] > tip - 1.6 && p[1] > 2.84 && p[1] < 3.5 && Math.abs(p[2]) > 0.08 && Math.abs(p[2]) < 0.3).map((p) => p[1].toFixed(3)));
    // two edges to a slat, on top of the few rows of the dome itself
    expect(slats.size).toBeGreaterThanOrEqual(26);
  });
});

describe("the Pioneer Zephyr's sides", () => {
  it("run eight flutes unbroken along each car but for the doors and the names, which stop two or fewer", () => {
    for (const unit of ["powerCar", "coach", "observation"]) {
      const crest = load(unit).filter((t) => t.material === "ssRib" && t.p.every((p) => p[2] > 1.36 && p[1] > 1.24 && p[1] < 2.03));
      const long = crest.filter((t) => Math.max(...t.p.map((p) => p[0])) - Math.min(...t.p.map((p) => p[0])) > 3.5);
      expect(new Set(long.map((t) => ((t.p[0]![1] + t.p[1]![1] + t.p[2]![1]) / 3 - 1.235) / 0.0981 | 0)).size, unit).toBe(8);
    }
  });
});

describe("the Pioneer Zephyr's lounge end", () => {
  const ts = load("observation"), tail = -ZEPHYR_LENGTH.observation / 2;

  it("wraps one tall band of glass round the end", () => {
    const glass = points(ts, "glass").filter((p) => p[0] < tail + 3);
    expect(Math.max(...glass.map((p) => p[1])) - Math.min(...glass.map((p) => p[1]))).toBeGreaterThan(0.6);
    // glass on the end itself, on the corner and on the side
    for (const [z0, z1] of [[0, 0.3], [0.9, 1.15], [1.3, 1.4]]) for (const s of [1, -1]) expect(glass.some((p) => p[2] * s >= z0! && p[2] * s <= z1!), `${z0}`).toBe(true);
    // the end window alone is over 1.4 m wide
    const end = glass.filter((p) => p[0] < tail + 0.5);
    expect(Math.max(...end.map((p) => p[2])) - Math.min(...end.map((p) => p[2]))).toBeGreaterThan(1.4);
  });

  it("keeps the tail panel of 1934 blank, the name on the sides running on round the curve", () => {
    const ink = points(ts, "zBlack");
    expect(ink.some((p) => p[0] < tail + 1.4)).toBe(false);
    expect(ink.some((p) => p[0] < tail + 2 && p[2] > 1.1)).toBe(true);
    expect(ink.some((p) => p[0] < tail + 2 && p[2] < -1.1)).toBe(true);
  });
});
