// What tells the Strasbourg Eurotram and the Zurich Cobra from the other trams
// (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { checkSpec } from "../generator/worldTramKit";
import { strasbourgEurotram, strasbourgEurotramSpec, zurichCobra, zurichCobraSpec } from "../generator/worldTramsEurope";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const near = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe("the Strasbourg Eurotram", () => {
  const ts = tris(strasbourgEurotram());
  const tip = 16.55;
  it("runs its windscreen from the lamp panel far back up into the roof", () => {
    const glass = points(ts, "glass").filter((p) => p[0]! > tip - 2.7 && Math.abs(p[2]!) < 1.1);
    const foot = glass.reduce((a, p) => (p[1]! < a[1]! ? p : a)), head = glass.reduce((a, p) => (p[1]! > a[1]! ? p : a));
    near(foot[1]!, 1.13, 0.06);
    expect(head[1]!).toBeGreaterThan(2.87);
    expect(foot[0]! - head[0]!).toBeGreaterThan(1.5);
  });
  it("alternates long sections with two one-leaf doors a side and short ones over the bogies", () => {
    const s = strasbourgEurotramSpec();
    expect(checkSpec(s)).toEqual([]);
    expect(s.sections).toHaveLength(7);
    expect(s.doors).toHaveLength(6);
    expect(s.doorLeaves).toBe(1);
    expect(s.sections[1]! / s.sections[2]!).toBeGreaterThan(2.5);
  });
  it("is the first series' published size: 33.1 x 2.4 x 3.0 m, 324 kW", () => {
    const body = points(ts, "body").concat(points(ts, "arch"), points(ts, "roof"));
    const xs = ts.flatMap((t) => t.p.map((p) => p[0]!));
    near(Math.max(...xs) - Math.min(...xs), 33.1, 0.12);
    expect(strasbourgEurotramSpec().height).toBe(3);
    expect(Math.max(...body.filter((p) => p[0]! > tip - 3).map((p) => p[1]!))).toBeLessThan(3.05);
    expect(DESIGNS.get("proc-vehicle-strasbourg-eurotram")!.game).toMatchObject({ power: 324 });
  });
  it("keeps its running gear inside the nose", () => {
    const out = points(ts, "bogie").filter((p) => p[0]! > tip - 1);
    expect(out.length).toBeLessThan(200);
    expect(Math.max(...points(ts, "bogie").map((p) => p[0]!))).toBeLessThan(tip - 0.9);
  });
});

describe("the Zurich Cobra", () => {
  const ts = tris(zurichCobra());
  const tip = 18;
  it("is a one-way car with seven doors on the right, on six single axles", () => {
    const s = zurichCobraSpec();
    expect(checkSpec(s)).toEqual([]);
    expect(s.doubleEnded).toBe(false);
    expect(s.doors).toHaveLength(7);
    expect(s.trucks.map((t) => t.kind)).toEqual(["axle", "portal", "portal", "portal", "portal", "axle"]);
    expect(Math.min(...points(ts, "doorLeaf").map((p) => p[2]!))).toBeGreaterThan(1);
  });
  it("has the black hood and blue cap at both ends, red lamps at the tail only, and a mirror on the right", () => {
    for (const mat of ["hood", "cap"]) for (const e of [1, -1]) expect(points(ts, mat).some((p) => e * p[0]! > tip - 1.6), mat).toBe(true);
    expect(points(ts, "lampClear").every((p) => p[0]! > tip - 1)).toBe(true);
    expect(points(ts, "lampRed").every((p) => p[0]! < -tip + 1)).toBe(true);
    const wide = points(ts, "body").filter((p) => Math.abs(p[2]!) > 1.3);
    expect(wide.length).toBeGreaterThan(0);
    expect(wide.every((p) => p[2]! > 0 && p[0]! > tip - 1.6)).toBe(true);
  });
  it("is the published 36 m long, 39.2 t, 625 kW and 70 km/h", () => {
    const xs = ts.flatMap((t) => t.p.map((p) => p[0]!));
    near(Math.max(...xs) - Math.min(...xs), 36, 0.12);
    expect(DESIGNS.get("proc-vehicle-zurich-cobra")!.game).toMatchObject({ weight: 39.2, power: 625, maxspeed: 70 });
  });
  it("leans its screen back from the tip of the jaw", () => {
    const nose = points(ts, "band").filter((p) => p[0]! > 0).reduce((a, p) => Math.max(a, p[0]!), 0);
    const screen = points(ts, "glass").filter((p) => p[0]! > tip - 1.3 && p[1]! > 2.7).reduce((a, p) => Math.max(a, p[0]!), 0);
    near(nose, tip, 0.15);
    expect(nose - screen).toBeGreaterThan(0.8);
  });
});
