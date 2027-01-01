// What makes the Renfe 269 recognisable (docs/models/spain-trains.md): each livery is its own photographed unit.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { renfe269 } from "../generator/es269";

const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(renfe269({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const taxi = tris("taxi"), estrella = tris("estrella");
/** The windscreens' glass: what lies ahead of the cab side windows, over the rail. */
const screens = (ts: Tri[]) => points(ts, "glass").filter((p) => p[0]! > 7.7 && p[1]! > 3);

describe("the Renfe 269", () => {
  it("leaves a painted pillar beside 269-038's flat windscreens and wraps 269-307's round the corner", () => {
    expect(Math.max(...screens(taxi).map((p) => Math.abs(p[2]!)))).toBeLessThan(1.25);
    expect(Math.max(...screens(estrella).map((p) => Math.abs(p[2]!)))).toBeGreaterThan(1.4);
  });
  it.each([["taxi", taxi], ["estrella", estrella]] as const)("%s hangs the jumper cable on one side of each face, over a wide low plough", (_, ts) => {
    const cable = points(ts, "hose").filter((p) => p[0]! > 8 && p[1]! > 1.55 && p[2]! > 0.5);
    expect(Math.max(...cable.map((p) => p[1]!))).toBeGreaterThan(2.4);
    expect(points(ts, "hose").filter((p) => p[0]! > 8 && p[1]! > 1.9 && p[2]! < 0)).toHaveLength(0);
    const plough = points(ts, "plough");
    expect(Math.max(...plough.map((p) => p[2]!))).toBeGreaterThan(1.35);
    expect(Math.max(...plough.map((p) => p[1]!))).toBeLessThan(0.6);
  });
  it("stands on paired coil springs taller than half a metre, 5.28 m from the centre", () => {
    const tall = points(taxi, "spring").filter((p) => p[2]! > 1.2);
    expect(Math.max(...tall.map((p) => p[1]!)) - Math.min(...tall.map((p) => p[1]!))).toBeGreaterThan(0.6);
    const front = tall.filter((p) => p[0]! > 0).map((p) => p[0]!);
    expect((Math.max(...front) + Math.min(...front)) / 2).toBeCloseTo(5.28, 1);
  });
  it("raises the front pantograph only", () => {
    for (const ts of [taxi, estrella]) {
      const carbon = points(ts, "carbon");
      expect(Math.max(...carbon.filter((p) => p[0]! > 0).map((p) => p[1]!))).toBeCloseTo(5.88, 2);
      expect(Math.max(...carbon.filter((p) => p[0]! < 0).map((p) => p[1]!))).toBeLessThan(4.5);
    }
  });
});
