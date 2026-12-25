// What makes the Renfe 141F 2413 recognisable, held where the photographs in assets/renfe-141f show it: thin smoke
// deflectors clear of the smokebox with a cut front corner, the oval chimney, one casing round cylinder and valve
// chest, the long sand casing apart from the round dome, red counterweights, and heavy outside-framed tender trucks.
import { describe, expect, it } from "vitest";
import { BR, BY, COUPLED, CYL, DEF, RB, TANK } from "../generator/es141fParts";
import { designGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-141f";
const tris = (unit: string) => { const { json, bin } = parseGlb(designGlb(ID, { unit }) as never); return collectTriangles(json, bin); };
const engine = tris("locomotive");
const tender = tris("tender");
/** Model X of a distance from the front buffer heads. */
const X = (x: number) => 7.05 - x;
const T = (x: number) => 4.48 - x;
const points = (from: typeof engine, mat: string) => from.filter((t) => t.material === mat).flatMap((t) => t.p);
/** Whether the view from the side at (x, y) meets a triangle of `mat` beyond |z| > zMin. */
const covers = (from: typeof engine, mat: string, x: number, y: number, zMin: number) => from.some((t) => {
  if (t.material !== mat || t.p.some((p) => p[2]! < zMin)) return false;
  const s = t.p.map((p, i) => { const q = t.p[(i + 1) % 3]!; return (q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!); });
  return s.every((d) => d > 0) || s.every((d) => d < 0);
});

describe("the Renfe 141F's front", () => {
  it("has thin deflectors standing clear of the smokebox", () => {
    const sheet = points(engine, "sheet").map((p) => Math.abs(p[2]!));
    expect(Math.min(...sheet)).toBeGreaterThan(BR + 0.3);
    expect(DEF.t).toBeLessThan(0.03);
    // between the smokebox and the plate only the thin stays
    const between = engine.filter((t) => t.p.every((p) => p[0]! < X(2.4) && p[0]! > X(3.7) && p[1]! > RB + 0.2 && p[1]! < DEF.top && Math.abs(p[2]!) > BR + 0.06 && Math.abs(p[2]!) < DEF.z - DEF.t - 0.02));
    expect(between).toHaveLength(0);
  });
  it("cuts the deflector's upper front corner by a long slant", () => {
    expect(covers(engine, "sheet", X(DEF.x0 + 0.1), DEF.cut, 1.2)).toBe(true);
    expect(covers(engine, "sheet", X(DEF.x0 + 0.1), DEF.top - 0.1, 1.2)).toBe(false);
    expect(covers(engine, "sheet", X(DEF.cutX + 0.2), DEF.top - 0.1, 1.2)).toBe(true);
  });
  it("carries an oval chimney, twice as long as wide", () => {
    const rim = points(engine, "smokebox").filter((p) => p[1]! > 4.47);
    const span = (k: number) => Math.max(...rim.map((p) => p[k]!)) - Math.min(...rim.map((p) => p[k]!));
    expect(span(0) / span(2)).toBeGreaterThan(1.6);
  });
});

describe("the Renfe 141F's sides", () => {
  it.each(["locomotive", "tender"])("is centred across: the %s", (unit) => {
    const z = tris(unit).flatMap((t) => t.p.map((v) => v![2]!));
    expect(z.reduce((m, v) => Math.max(m, v), -9)).toBeCloseTo(-z.reduce((m, v) => Math.min(m, v), 9), 5);
  });
  it("wraps cylinder and valve chest in one casing taller than the cylinder alone", () => {
    for (const y of [0.65, CYL.y, 1.15, CYL.valveY]) expect(covers(engine, "cylinder", X(3.4), y, 1.3), `${y}`).toBe(true);
  });
  it("has a gap between the long sand casing and the round dome", () => {
    const top = (a: number, b: number) => Math.max(0, ...points(engine, "casing").filter((p) => Math.abs(p[2]!) < 0.5 && p[0]! < X(a) && p[0]! > X(b)).map((p) => p[1]!));
    expect(top(5, 6.6)).toBeGreaterThan(4.35);
    expect(top(6.7, 7.4)).toBe(0);
    expect(top(7.4, 8.7)).toBeGreaterThan(4.4);
  });
  it("paints crescent counterweights and wheel centres red, the wheels black", () => {
    for (const x of COUPLED) {
      const red = points(engine, "red").filter((p) => Math.hypot(p[0]! - X(x), p[1]! - 0.8) < 0.78 && Math.abs(p[2]!) < 0.84);
      expect(red.length, `${x}`).toBeGreaterThan(20);
    }
    expect(points(engine, "wheel").length).toBeGreaterThan(100);
  });
  it("keeps the door's middle on the boiler's axis", () => {
    const y = points(engine, "door").map((p) => p[1]!);
    expect((Math.max(...y) + Math.min(...y)) / 2).toBeCloseTo(BY, 1);
  });
});

describe("the Renfe 141F's tender", () => {
  it("has outside-framed trucks with boxes ahead of the wheels", () => {
    for (const x of [1.5, 3.15, 5.57, 7.22]) expect(covers(tender, "steelDark", T(x) + 0.16, 0.49, 1.13), `${x}`).toBe(true);
  });
  it("slopes down behind the bunker to a low rear part", () => {
    const top = (a: number, b: number) => Math.max(...points(tender, "paint").filter((p) => p[2]! > 1.4 && p[0]! < T(a) && p[0]! > T(b)).map((p) => p[1]!));
    expect(top(TANK.x0 - 0.01, 6)).toBeGreaterThan(TANK.side - 0.05);
    expect(top(7, 8.4)).toBeLessThan(TANK.low + 0.2);
  });
});
