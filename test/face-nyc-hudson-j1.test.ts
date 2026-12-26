// What makes the J-1 Hudson and its streamlined 5344 recognisable (docs/models/recognisable-trains.md, "nyc-hudson-j1"),
// each held where the photographs in assets/nyc-hudson-j1 show it.
import { describe, expect, it } from "vitest";
import { COMMODORE_ARCH, COMMODORE_PROFILE, HUDSON_J1_AXLES } from "../generator/nycHudsonJ1";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { nycHudsonJ1 } from "../generator/usSteam";

const tris = (params: Record<string, string>) => { const { json, bin } = parseGlb(nycHudsonJ1(params).toGlb("j1") as never); return collectTriangles(json, bin); };
/** The locomotive's X of a distance from its front coupler. */
const X = (x: number) => 8.6 - x;
/** Whether something at least `y` high covers the whole stretch from x0 to x1. */
const covered = (t: ReturnType<typeof tris>, x0: number, x1: number, y: number) =>
  t.some((q) => Math.min(...q.p.map((p) => p[1]!)) > y && Math.max(...q.p.map((p) => p[0]!)) >= X(x0) && Math.min(...q.p.map((p) => p[0]!)) <= X(x1));

describe("the J-1 Hudson", () => {
  it("stands on the published wheelbases", () => {
    const { lead, drivers, trailing } = HUDSON_J1_AXLES;
    expect(drivers[2] - drivers[0]).toBeCloseTo(14 * 0.3048, 2);
    expect(trailing[1] - lead[0]).toBeCloseTo(12.29, 2);
  });
  it("has two round domes with a gap between them as built, one long dome after the war", () => {
    const early = tris({ version: "j1b" }), late = tris({ version: "j1d" });
    expect(covered(early, 7.0, 7.9, 4.45)).toBe(false);
    expect(covered(late, 7.0, 7.9, 4.45)).toBe(true);
  });
  it("wears white lining as delivered only", () => {
    // the line along the front beam
    const line = (version: string) => tris({ version }).filter((t) => t.material === "trim" && t.p.every((p) => p[0]! > X(0.65))).length;
    expect(line("j1b")).toBeGreaterThan(0);
    expect(line("j1d")).toBe(0);
  });
});

describe("Commodore Vanderbilt", () => {
  const loco = tris({ version: "commodore" });
  it("has an upright front that rounds back into the roof", () => {
    expect(COMMODORE_PROFILE[0]![0]).toBeLessThan(1.5);
    expect(COMMODORE_PROFILE[1]![1]).toBe(COMMODORE_PROFILE[0]![1]);
    for (let i = 1; i < COMMODORE_PROFILE.length; i++) expect(COMMODORE_PROFILE[i]![1]).toBeGreaterThanOrEqual(COMMODORE_PROFILE[i - 1]![1]);
  });
  it("arches its skirt over the drivers and hangs low at both ends", () => {
    const peak = COMMODORE_ARCH.reduce((a, p) => (p[1] > a[1] ? p : a));
    expect(peak[0]).toBeGreaterThan(HUDSON_J1_AXLES.drivers[0]);
    expect(peak[0]).toBeLessThan(HUDSON_J1_AXLES.drivers[2]);
    expect(COMMODORE_ARCH[0]![1]).toBeLessThan(0.3);
    expect(COMMODORE_ARCH[COMMODORE_ARCH.length - 1]![1]).toBeLessThan(1);
  });
  it("shows the herald on the front, and the cab's window and number clear of the skirt", () => {
    expect(loco.filter((t) => t.material === "herald" && t.p.every((p) => p[0]! > X(1))).length).toBeGreaterThan(0);
    const over = loco.filter((t) => t.material === "paint" && t.p.every((p) => p[0]! < X(15) && p[0]! > X(16.9) && p[1]! > 2.1 && p[1]! < 3.5 && Math.abs(p[2]!) > 1.525));
    expect(over).toEqual([]);
  });
});
