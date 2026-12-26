// What makes the LMS Coronation recognisable (docs/models/recognisable-trains.md, "lms-coronation"): the bulbous nose
// with the bands fanning out from one point, the shoulder, the skirt open over the drivers only, and the tender whose
// sheets run on toward the coach, each held where the photographs in assets/lms-coronation show it.
import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { CORONATION_AXLES, CORONATION_FAN, CORONATION_NOSE, CORONATION_SKIRT, CORONATION_TENDER_AXLES, noseX } from "../generator/lmsCoronation";
import { at } from "../generator/lnerA4";
import { DUCHESS_BOARD, DUCHESS_DEFLECTOR, DUCHESS_LIVERIES, DUCHESS_SMOKEBOX, DUCHESS_TENDER_SIDE } from "../generator/lmsDuchess";
import { WORLD_STEAM, lmsCoronation, lmsCoronationLod } from "../generator/worldSteamLocos";
import { insideSeen } from "./collision";

type Model = ReturnType<typeof lmsCoronation>;
const tris = (m: Model) => { const { json, bin } = parseGlb(m.toGlb("coronation") as never); return collectTriangles(json, bin); };
const DUCHESSES = Object.keys(DUCHESS_LIVERIES);
const LIVERIES = Object.keys(WORLD_STEAM["proc-vehicle-lms-coronation"]!.liveries!);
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

describe("the LMS Coronation without its casing", () => {
  it("draws the bands on the lined streamliners only", () => {
    const bandArea = (livery: string) => tris(lmsCoronation({ livery })).filter((t) => t.material === "band" && t.p.some((p) => p[0]! > X(1.5))).length;
    expect(bandArea("crimson")).toBeGreaterThan(100);
    expect(bandArea("black")).toBe(0);
  });
  it.each(DUCHESSES)("%s: a round smokebox between deflectors that stand clear of it", (livery) => {
    const seen = tris(lmsCoronation({ livery }));
    const S = DUCHESS_SMOKEBOX;
    const front = seen.filter((t) => t.material === "smokebox").flatMap((t) => t.p).filter((p) => p[0]! < X(S.x0) && p[0]! > X(S.x1) && Math.abs(p[2]!) < 1);
    expect(Math.max(...front.map((p) => p[1]!))).toBeGreaterThan(S.y + S.r - 0.03);
    expect(Math.max(...seen.filter((t) => t.material === "smokebox").flatMap((t) => t.p.map((p) => Math.abs(p[2]!))))).toBeGreaterThan(S.r + 0.25);
    // the streamlined nose is not there: nothing of the paint ahead of the smokebox over the platform
    expect(seen.filter((t) => t.material === "paint").flatMap((t) => t.p).filter((p) => p[0]! > X(1.2) && p[1]! > 1.4)).toHaveLength(0);
  });
  it("rounds the deflector back at the top and drops the board to the front platform", () => {
    const top = Math.max(...DUCHESS_DEFLECTOR.map(([, y]) => y));
    const xAt = (lo: number, hi: number) => Math.min(...DUCHESS_DEFLECTOR.filter(([, y]) => y >= lo && y <= hi).map(([x]) => x));
    expect(xAt(top - 0.01, top)).toBeGreaterThan(xAt(0, 2.9) + 0.6);
    expect(DUCHESS_BOARD[DUCHESS_BOARD.length - 1]![1] - DUCHESS_BOARD[0]![1]).toBeGreaterThan(0.6);
  });
  it("paints the cab's stripe on the maroon engine alone, and a second straw line on the lined black", () => {
    const area = (livery: string, material: string) => tris(lmsCoronation({ livery })).filter((t) => t.material === material).length;
    for (const l of DUCHESSES) expect(area(l, "stripe") > 0, l).toBe(l === "brMaroon");
    expect(area("lmsBlack", "line")).toBeGreaterThan(area("duchess", "line"));
  });
  it("lowers the tender's rear behind the coal", () => {
    const { rear } = DUCHESS_TENDER_SIDE;
    expect(rear[0]![1] - rear[rear.length - 1]![1]).toBeGreaterThan(0.4);
    const paint = tris(lmsCoronation({ unit: "tender", livery: "duchess" })).filter((t) => t.material === "paint").flatMap((t) => t.p);
    expect(Math.max(...paint.filter((p) => 3.75 - p[0]! > 6.6 && Math.abs(p[2]!) > 1.2).map((p) => p[1]!))).toBeLessThan(2.75);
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
