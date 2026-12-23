// What makes the DB 474 the Hamburg unit of its photographs (generator/db474Face.ts, db474Car.ts;
// docs/models/db-474.md): the apron, the red hump under the glass, the headlight, the lit destination.
import { describe, expect, it } from "vitest";
import { db474 } from "../generator/db474";
import { APRON, HEADLIGHT, SCREEN } from "../generator/db474Face";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const tris = (v?: Record<string, string>): Tri[] => { const { json, bin } = parseGlb(db474(v).toGlb("t")); return collectTriangles(json, bin); };
const points = (ts: readonly Tri[], mat: string): number[][] => ts.filter((t) => t.material === mat).flatMap((t) => t.p.map((q) => [...q]));
const min = (ps: number[][], k: number): number => Math.min(...ps.map((p) => p[k]!));
const max = (ps: number[][], k: number): number => Math.max(...ps.map((p) => p[k]!));

describe("the DB 474's face", () => {
  const ts = tris();
  const front = max(points(ts, "cabGlass"), 0);

  it("carries a deep silver apron tapering down almost to the rail", () => {
    const apron = points(ts, "silver");
    expect(min(apron, 1)).toBeCloseTo(APRON[1], 2);
    expect(max(apron, 1) - min(apron, 1)).toBeGreaterThan(0.5);
    expect(min(apron, 0)).toBeGreaterThan(front - 0.6);
    // far narrower at its foot than under the coupler
    const foot = apron.filter((p) => p[1]! < APRON[1] + 0.02), top = apron.filter((p) => p[1]! > APRON[0] - 0.02);
    expect(max(foot, 2)).toBeLessThan(max(top, 2) - 0.25);
    expect(min(foot, 2)).toBeCloseTo(-max(foot, 2), 3);
  });

  it("lifts the red panel into the windscreen in a hump under the DB emblem", () => {
    const glass = [...points(ts, "cabGlass"), ...points(ts, "deskGlass")];
    const middle = glass.filter((p) => Math.abs(p[2]!) < 0.3), side = glass.filter((p) => Math.abs(p[2]!) > 0.55);
    expect(min(middle, 1)).toBeCloseTo(SCREEN.hump, 2);
    expect(min(side, 1)).toBeCloseTo(SCREEN.foot, 2);
    expect(SCREEN.hump - SCREEN.foot).toBeGreaterThan(0.12);
  });

  it("stands a large round headlight in the brow over a lit destination, and lamps in pairs", () => {
    const lens = points(ts, "lampHead").filter((p) => p[1]! > SCREEN.head);
    expect(max(lens, 1) - min(lens, 1)).toBeGreaterThan(0.18);
    expect((max(lens, 1) + min(lens, 1)) / 2).toBeCloseTo(HEADLIGHT.y, 2);
    expect(max(lens, 2)).toBeCloseTo(-min(lens, 2), 3);
    const sign = points(ts, "signLit");
    expect(max(sign, 2) - min(sign, 2)).toBeGreaterThan(1.2);
    expect(min(sign, 1)).toBeGreaterThan(3);
    for (const s of [1, -1]) for (const mat of ["lampHead", "lampTail"]) expect(points(ts, mat).some((p) => p[1]! < 1.9 && p[2]! * s > 0.6)).toBe(true);
  });

  it("puts the red collector shoes under the leading bogie of an end car only", () => {
    const shoes = points(ts, "shoeRed").filter((p) => p[1]! < 1);
    expect(shoes.length).toBeGreaterThan(0);
    expect(min(shoes, 0)).toBeGreaterThan(front - 6);
    expect(points(tris({ unit: "middleCar" }), "shoeRed").filter((p) => p[1]! < 1)).toHaveLength(0);
  });

  it("sinks a well into the roof at both ends of the 474.3's middle car only", () => {
    const wells = points(tris({ unit: "middleCar", system: "dual" }), "wellG");
    expect(min(wells, 0)).toBeLessThan(-6);
    expect(max(wells, 0)).toBeGreaterThan(6);
    expect(points(tris({ unit: "middleCar", system: "single" }), "wellG")).toHaveLength(0);
  });
});
