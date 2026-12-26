// What makes the J-1 Hudson and its streamlined 5344 recognisable (docs/models/recognisable-trains.md, "nyc-hudson-j1"),
// each held where the photographs in assets/nyc-hudson-j1 show it.
import { describe, expect, it } from "vitest";
import { COMMODORE_ARCH, COMMODORE_PROFILE, HUDSON_J1_AXLES, HUDSON_J1_STEP, HUDSON_J3_AXLES } from "../generator/nycHudsonJ1";
import { PT_AXLES, PT_CROWN, PT_LENGTH } from "../generator/nycPtTender";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { nycHudsonJ1, usSteamSpec } from "../generator/usSteam";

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

describe("the J-1c with the long tender", () => {
  const tender = tris({ unit: "tender", version: "j1c" });
  /** The highest point over the stretch from x0 to x1 behind the drawbar face. */
  const top = (t: typeof tender, length: number, x0: number, x1: number) =>
    Math.max(...t.flatMap((q) => q.p).filter((p) => p[0]! <= length / 2 - x0 && p[0]! >= length / 2 - x1 && Math.abs(p[2]!) < 0.05).map((p) => p[1]!));
  const extent = (t: typeof tender) => { const xs = t.flatMap((q) => q.p.map((p) => p[0]!)); return Math.max(...xs) - Math.min(...xs); };
  it("rolls on a two-axle truck and five close, even axles, seven in all", () => {
    expect(usSteamSpec("proc-vehicle-nyc-hudson-j1", { unit: "tender", version: "j1c" }).gear.wheels).toHaveLength(7);
    const gaps = PT_AXLES.slice(1).map((x, i) => x - PT_AXLES[i]!);
    expect(gaps[0]).toBeGreaterThan(1.9);
    for (const g of gaps.slice(2)) expect(g).toBeCloseTo(1.325, 3);
  });
  it("is longer than the other versions' tender", () => {
    expect(extent(tender)).toBeCloseTo(PT_LENGTH, 1);
    for (const version of ["j1b", "j1d", "commodore"]) expect(extent(tender)).toBeGreaterThan(extent(tris({ unit: "tender", version })) + 1);
  });
  it("rounds down from the cap behind the coal to a low water deck", () => {
    for (let i = 1; i < PT_CROWN.length; i++) expect(PT_CROWN[i]![1]).toBeLessThanOrEqual(PT_CROWN[i - 1]![1]);
    expect(top(tender, PT_LENGTH, 9.3, 10.6)).toBeGreaterThan(4.4);
    expect(top(tender, PT_LENGTH, 12.6, 12.8)).toBeLessThan(3.6);
  });
});

describe("5344 without its streamlining", () => {
  const spec = usSteamSpec("proc-vehicle-nyc-hudson-j1", { version: "j1e" });
  it("runs on disc drivers where the other versions have spokes", () => {
    const drivers = (version: string) => usSteamSpec("proc-vehicle-nyc-hudson-j1", { version }).gear.wheels.filter((w) => w.d > 2).map((w) => w.spokes);
    expect(drivers("j1e")).toEqual([0, 0, 0]);
    expect(spec.gear.discOpenings).toBeGreaterThan(0);
    for (const version of ["j1b", "j1d", "j1c", "commodore"]) expect(Math.min(...drivers(version))).toBeGreaterThan(0);
  });
  it("steps its running board up further back than 5296, ahead of the reservoir", () => {
    expect(HUDSON_J1_STEP.j1e.board).toBeGreaterThan(HUDSON_J1_STEP.j1d.board + 1);
    expect(HUDSON_J1_STEP.j1e.board).toBeLessThan(HUDSON_J1_STEP.j1e.reservoir[0]);
  });
  it("pulls the fourteen-wheeled tender", () => {
    expect(usSteamSpec("proc-vehicle-nyc-hudson-j1", { unit: "tender", version: "j1e" }).gear.wheels).toHaveLength(7);
  });
});

describe("the J-3a without streamlining", () => {
  const spec = (version: string, unit = "locomotive") => usSteamSpec("proc-vehicle-nyc-hudson-j1", { version, unit });
  it("stands on the J-1's wheelbase with a longer lead truck", () => {
    const { lead, drivers, trailing } = HUDSON_J3_AXLES;
    expect(drivers[2] - drivers[0]).toBeCloseTo(14 * 0.3048, 2);
    expect(trailing[1] - lead[0]).toBeCloseTo(12.29, 2);
    expect(lead[1] - lead[0]).toBeGreaterThan(HUDSON_J1_AXLES.lead[1] - HUDSON_J1_AXLES.lead[0] + 0.15);
  });
  it("runs on cast drivers with oval openings", () => {
    for (const v of ["j3a", "j3late"]) expect(spec(v).gear.wheels.filter((w) => w.d > 2 && w.box && w.ovals)).toHaveLength(3);
  });
  it("has two domes with a gap between them", () => {
    for (const version of ["j3a", "j3late"]) {
      const t = tris({ version });
      expect(covered(t, 5.7, 6.5, 4.45)).toBe(true);
      expect(covered(t, 8.55, 8.9, 4.45)).toBe(true);
      expect(covered(t, 7.2, 8.0, 4.35)).toBe(false);
    }
  });
  it("has the second small stack and the straight board as delivered only", () => {
    const small = (version: string) => tris({ version }).some((q) => q.p.every((p) => p[1]! > 4.4 && p[0]! < X(2.35) && p[0]! > X(2.62)));
    expect(small("j3a")).toBe(true);
    expect(small("j3late")).toBe(false);
    const raised = (version: string) => tris({ version }).some((q) => q.material === "trim" && q.p.every((p) => p[1]! > 2.9 && p[1]! < 3.1));
    expect(raised("j3a")).toBe(false);
    expect(raised("j3late")).toBe(true);
  });
  it("pulls its own twelve-wheeled tender, later the fourteen-wheeled one", () => {
    expect(spec("j3a", "tender").gear.wheels).toHaveLength(6);
    expect(spec("j3late", "tender").gear.wheels).toHaveLength(7);
  });
  it("lays no wheel back on its tyre's", () => {
    expect(findCoplanarOverlaps(nycHudsonJ1({ version: "j3a" }).toGlb("j1") as never)).toEqual([]);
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
