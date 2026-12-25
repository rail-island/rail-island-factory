// What makes the Prussian P 8 recognisable, held where the photographs in assets/kpev-p8 show it: a domed door nearly
// filling the smokebox front, big round lanterns on the platform, tall flat-sided cylinder blocks with the valve chest
// over them, daylight under the frames, and a tender with low plain coal boards set in from its sides, open at the rear.
import { describe, expect, it } from "vitest";
import { BOARDS, BY, COUPLED, CYL, DECK, END, PLATE, RB, TANK, T_END } from "../generator/deSteamP8Parts";
import { designGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

const tris = (unit: string, livery: string) => { const { json, bin } = parseGlb(designGlb("proc-vehicle-kpev-p8", { unit, livery }) as never); return collectTriangles(json, bin); };
const LIVERIES = ["kpev", "drBlack"] as const;
const engines = { kpev: tris("locomotive", "kpev"), drBlack: tris("locomotive", "drBlack") };
const tenders = { kpev: tris("tender", "kpev"), drBlack: tris("tender", "drBlack") };
type Tris = typeof engines.kpev;
/** Model X of a distance from the unit's own front buffer heads. */
const X = (x: number) => END / 2 - x;
const T = (x: number) => T_END / 2 - x;
const points = (from: Tris, mat: string) => from.filter((t) => t.material === mat).flatMap((t) => t.p);
const max = (p: number[][], k: number) => Math.max(...p.map((q) => q[k]!));
const min = (p: number[][], k: number) => Math.min(...p.map((q) => q[k]!));
/** Whether the view along `axis` at (u, v) meets a triangle passing `keep`. */
const meets = (from: Tris, axis: 0 | 2, u: number, v: number, keep: (t: Tris[number]) => boolean) => from.some((t) => {
  if (!keep(t)) return false;
  const a = axis === 0 ? 2 : 0;
  const s = t.p.map((p, i) => { const q = t.p[(i + 1) % 3]!; return (q[a]! - p[a]!) * (v - p[1]!) - (q[1]! - p[1]!) * (u - p[a]!); });
  return s.every((d) => d > 0) || s.every((d) => d < 0);
});

describe.each(LIVERIES)("the P 8's engine in %s", (l) => {
  const engine = engines[l];
  it("has a domed door that nearly fills the smokebox front", () => {
    const door = points(engine, "door");
    expect(max(door, 1) - min(door, 1)).toBeGreaterThan(1.45);
    expect((max(door, 1) + min(door, 1)) / 2).toBeCloseTo(BY, 1);
    // it bulges ahead of the ring round it
    expect(max(door, 0) - min(door, 0)).toBeGreaterThan(0.18);
  });
  it("stands two large lanterns on the platform and one high on the middle", () => {
    const lens = points(engine, "lampHead");
    for (const side of [lens.filter((p) => p[2]! > 0.5), lens.filter((p) => p[2]! < -0.5), lens.filter((p) => Math.abs(p[2]!) < 0.3)]) expect(max(side, 1) - min(side, 1)).toBeGreaterThan(0.2);
    expect(min(lens, 1)).toBeGreaterThan(DECK);
    expect(max(lens, 1)).toBeGreaterThan(3.2);
  });
  it("wraps each cylinder in a tall flat-sided block with the valve chest over the running board", () => {
    for (const s of [-1, 1]) {
      const outside = (mat: string) => (t: Tris[number]) => t.material === mat && t.p.every((p) => s * p[2]! > 1.4);
      for (const y of [0.95, 1.15, 1.45]) expect(meets(engine, 2, X(2.35), y, outside("cylinder")), `${y}`).toBe(true);
      expect(max(points(engine, "chest").filter((p) => s * p[2]! > 0), 1)).toBeGreaterThan(RB + 0.05);
    }
    expect(CYL.x1 - CYL.x0).toBeLessThan(1.2);
  });
  it("shows daylight between the drivers under the plate frames", () => {
    const [a, b] = [(COUPLED[1]! + COUPLED[2]!) / 2, 0.8];
    expect(meets(engine, 2, X(a), b, (t) => t.material === "frame" || t.material === "red")).toBe(false);
    expect(meets(engine, 2, X(a), 1.35, (t) => t.material === "frame")).toBe(true);
  });
});

describe("the P 8's two engines", () => {
  it("gives 2455 two round domes and a drum on the right only, 38 2267 one dome and two drums", () => {
    const top = (from: Tris, x: number) => max(points(from, "paint").filter((p) => Math.abs(p[0]! - X(x)) < 0.3), 1);
    expect(top(engines.kpev, 3.94)).toBeGreaterThan(4.2);
    expect(top(engines.drBlack, 3.94)).toBeLessThan(3.8);
    for (const l of LIVERIES) expect(top(engines[l], 5.87)).toBeGreaterThan(4.2);
    const drum = (from: Tris, s: number) => points(from, "paint").some((p) => s * p[2]! > 1.25 && p[1]! > 2.2 && p[1]! < 2.7);
    expect([drum(engines.kpev, 1), drum(engines.kpev, -1)]).toEqual([true, false]);
    expect([drum(engines.drBlack, 1), drum(engines.drBlack, -1)]).toEqual([true, true]);
  });
  it("puts the large smoke deflectors on 38 2267 alone", () => {
    expect(points(engines.kpev, "sheet")).toHaveLength(0);
    const sheet = points(engines.drBlack, "sheet");
    expect(max(sheet, 1)).toBeCloseTo(PLATE.top, 1);
    expect(min(sheet, 1)).toBeLessThan(DECK);
  });
});

describe.each(LIVERIES)("the P 8's tender in %s", (l) => {
  const tender = tenders[l];
  it("sets low plain coal boards in from the tank's sides", () => {
    const board = points(tender, "board").filter((p) => p[1]! > TANK.rim + 0.05);
    expect(max(board, 2)).toBeLessThan(TANK.half - 0.25);
    expect(max(board, 1)).toBeLessThan(TANK.rim + 0.45);
  });
  it("leaves the tank's rear open behind the boards", () => {
    const behind = tender.flatMap((t) => t.p).filter((p) => p[0]! < T(BOARDS.x1 + 0.1) && p[0]! > T(TANK.x1 - 0.3) && Math.abs(p[2]!) < 1.1);
    expect(max(behind, 1)).toBeLessThan(TANK.lid + 0.1);
  });
});
