// What makes the LMS Coronation recognisable (docs/models/recognisable-trains.md, "lms-coronation"): the bulbous nose
// with the bands fanning out from one point, the shoulder, the skirt open over the drivers only, and the tender whose
// sheets run on toward the coach, each held where the photographs in assets/lms-coronation show it.
import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { CORONATION_AXLES, CORONATION_FAN, CORONATION_NOSE, CORONATION_SKIRT, CORONATION_TENDER_AXLES, noseX } from "../generator/lmsCoronation";
import { at } from "../generator/lnerA4";
import { lmsCoronation, lmsCoronationLod } from "../generator/worldSteamLocos";
import { insideSeen } from "./collision";

type Model = ReturnType<typeof lmsCoronation>;
const tris = (m: Model) => { const { json, bin } = parseGlb(m.toGlb("coronation") as never); return collectTriangles(json, bin); };
const LIVERIES = ["crimson", "blue"] as const;
/** The locomotive's X of a distance from its front buffer heads. */
const X = (x: number) => 7.5 - x;

describe("the LMS Coronation's casing", () => {
  it("has a nose upright to the bands, then rounding back to the crown", () => {
    for (const y of [1.02, 1.5, 2.0]) expect(noseX(0, y)).toBeLessThan(0.26);
    let last = 0;
    for (const [y, x] of CORONATION_NOSE.filter(([v]) => v >= 1.57)) { expect(x, `${y}`).toBeGreaterThanOrEqual(last); last = x; }
    expect(last).toBeGreaterThan(2.3);
    // round in plan: the corner lies well behind the middle
    expect(noseX(1, 1.5) - noseX(0, 1.5)).toBeGreaterThan(1.3);
  });
  it("fans four bands out from one point over the coupling", () => {
    for (const { top, low } of CORONATION_FAN) {
      expect(at(low, 0)).toBeGreaterThan(1.5);
      expect(at(top, 0)).toBeLessThan(1.65);
      for (const u of [0.05, 0.2, 0.5, 0.9]) expect(at(top, u)).toBeGreaterThan(at(low, u));
    }
    for (let i = 0; i + 1 < CORONATION_FAN.length; i++) for (const u of [0.2, 0.5, 0.9]) expect(at(CORONATION_FAN[i]!.low, u)).toBeGreaterThan(at(CORONATION_FAN[i + 1]!.top, u));
    const band = tris(lmsCoronation()).filter((t) => t.material === "band").flatMap((t) => t.p);
    expect(Math.max(...band.map((p) => p[0]!))).toBeGreaterThan(X(0.2));
  });
  it("opens the skirt over the drivers only", () => {
    const [first, , third] = CORONATION_AXLES.coupled;
    for (const x of [first, third]) expect(at(CORONATION_SKIRT, x)).toBeGreaterThan(1.6);
    for (const x of [CORONATION_AXLES.lead[1] - 0.4, CORONATION_AXLES.trail]) expect(at(CORONATION_SKIRT, x)).toBeLessThan(1);
  });
});

describe("the LMS Coronation and its tender", () => {
  it("runs the tender's side sheets on past the tank, swept forward at the foot", () => {
    const paint = tris(lmsCoronation({ unit: "tender" })).filter((t) => t.material === "paint").flatMap((t) => t.p);
    const rear = (y0: number, y1: number) => Math.min(...paint.filter((p) => Math.abs(p[2]!) > 1.3 && p[1]! >= y0 && p[1]! <= y1).map((p) => p[0]!));
    expect(rear(2.3, 3)).toBeLessThan(rear(0.9, 1.4) - 0.15);
    expect(CORONATION_TENDER_AXLES).toHaveLength(3);
  });
  it.each(LIVERIES.flatMap((l) => ["locomotive", "tender"].map((u) => [l, u] as const)))("%s %s: within the budgets, no way through the body", (livery, unit) => {
    const m = lmsCoronation({ livery, unit });
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(lmsCoronationLod({ livery, unit }).triangleCount()).toBeLessThanOrEqual(100);
    const seen = insideSeen(tris(m).map((t) => t.p) as never, [0.6, 0.4, 1], 0.05).filter((p) => p[1]! > 1.1);
    expect(seen.length).toBeLessThan(12);
  });
});
