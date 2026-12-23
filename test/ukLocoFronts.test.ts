// The British diesels' own cab fronts (generator/ukLocos.ts FRONTS): the Class 55
// Deltic's short sloping nose, headcode box and raked windscreen, and the Class
// 47's raked end with the headcode panel over its windscreen; the cab door and side
// window stay on the side wall. The Class 37: test/face-br-class-37.test.ts.
// See docs/models/uk-trains.md.
import { describe, expect, it } from "vitest";
import { ukLocoSpec } from "../generator/ukLocos";
import { lerpTable } from "../generator/czElectricKit";
import type { LocoSpec } from "../generator/boxLocoKit";

const roofOf = (s: LocoSpec) => s.hw[s.hw.length - 1]![0];
/** How far the end's centre line at height y stands back from the buffer beam. */
const back = (s: LocoSpec, y: number) => s.beam - lerpTable(s.tip, y);
const wallAt = (s: LocoSpec, y: number) => {
  const plan = s.endPlan(y, lerpTable(s.hw, y));
  return lerpTable(s.tip, y) - plan[plan.length - 1]![1];
};

describe("British diesel cab fronts", () => {
  const c55 = ukLocoSpec("c55"), c47 = ukLocoSpec("c47");

  it("leans the Deltic's windscreen well back", () => {
    expect(back(c55, roofOf(c55) - 0.2) - back(c55, 3.0)).toBeGreaterThan(0.25);
  });

  it("slopes the Deltic's bonnet down to the front", () => {
    expect(lerpTable(c55.tip, 2.8)).toBeLessThan(c55.beam - 0.5);
    expect(lerpTable(c55.tip, 2.8)).toBeGreaterThan(c55.beam - 1.4);
  });

  it("puts a headcode box on the Deltic's bonnet at both ends, and the panel over the Class 47's windscreens", () => {
    const boxes = c55.roofItems.filter((r) => r.name.startsWith("headcode box"));
    expect(boxes.map((r) => Math.sign(r.x[0])).sort()).toEqual([-1, 1]);
    expect(c47.endItems.some((i) => i.name === "headcode panel")).toBe(true);
    expect(c47.endItems.some((i) => i.name === "top headlight")).toBe(false);
  });

  it("keeps the cab door and side window on the side wall in every livery", () => {
    for (const [k, liveries] of [["c55", ["twoToneGreen", "brBlue"]], ["c47", ["twoToneGreen", "brBlue", "intercity"]]] as const)
      for (const livery of liveries) {
        const s = ukLocoSpec(k, { livery });
        for (const it of s.sideItems.filter((i) => i.name === "cab door" || i.name === "cab window"))
          for (const y of [it.y[0], (it.y[0] + it.y[1]) / 2, it.y[1]]) expect(it.x[1], `${k} ${livery} ${it.name}`).toBeLessThanOrEqual(wallAt(s, y) - 0.12 + 1e-9);
      }
  });
});
