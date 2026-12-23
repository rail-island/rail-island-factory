// The British diesels' own cab fronts (generator/ukLocos.ts FRONTS): the Class
// 47's raked end with the headcode panel over its windscreen; the cab door and side
// window stay on the side wall. The Classes 37 and 55: test/face-br-class-37.test.ts,
// test/face-br-class-55.test.ts.
// See docs/models/uk-trains.md.
import { describe, expect, it } from "vitest";
import { ukLocoSpec } from "../generator/ukLocos";
import { lerpTable } from "../generator/czElectricKit";
import type { LocoSpec } from "../generator/boxLocoKit";

const wallAt = (s: LocoSpec, y: number) => {
  const plan = s.endPlan(y, lerpTable(s.hw, y));
  return lerpTable(s.tip, y) - plan[plan.length - 1]![1];
};

describe("British diesel cab fronts", () => {
  const c47 = ukLocoSpec("c47");

  it("puts the headcode panel over the Class 47's windscreens", () => {
    expect(c47.endItems.some((i) => i.name === "headcode panel")).toBe(true);
    expect(c47.endItems.some((i) => i.name === "top headlight")).toBe(false);
  });

  it("keeps the cab door and side window on the side wall in every livery", () => {
    for (const [k, liveries] of [["c47", ["twoToneGreen", "brBlue", "intercity"]]] as const)
      for (const livery of liveries) {
        const s = ukLocoSpec(k, { livery });
        for (const it of s.sideItems.filter((i) => i.name === "cab door" || i.name === "cab window"))
          for (const y of [it.y[0], (it.y[0] + it.y[1]) / 2, it.y[1]]) expect(it.x[1], `${k} ${livery} ${it.name}`).toBeLessThanOrEqual(wallAt(s, y) - 0.12 + 1e-9);
      }
  });
});
