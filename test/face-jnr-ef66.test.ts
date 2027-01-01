// What makes the JNR EF66 recognisable (docs/models/jnr-locos.md, "The EF66"): each livery is its own photographed locomotive.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { jnrEf66 } from "../generator/jnrEf66";

const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(jnrEf66({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], ...mats: string[]) => ts.filter((t) => mats.includes(t.material)).flatMap((t) => t.p);
const maxX = (ps: ReadonlyArray<readonly number[]>): number => Math.max(...ps.map((p) => p[0]!));
const jnr = tris("jnr"), freight = tris("jrFreight");
const both = [["jnr", jnr], ["jrFreight", freight]] as const;

describe("the JNR EF66", () => {
  it("shades EF66 27's windscreens under a hood with a dark underside; EF66 20 was built without it", () => {
    const head = maxX(points(jnr, "cabGlass").filter((p) => p[1]! > 3.45));
    const over = (ts: Tri[]) => maxX(points(ts, "browShade"));
    expect(over(jnr) - head).toBeGreaterThan(0.25);
    expect(over(freight) - head).toBeLessThan(0.12);
    // it runs back along the cab's sides too, outside the wall
    expect(points(jnr, "browShade").some((p) => p[0]! < 7.3 && p[0]! > 6 && Math.abs(p[2]!) > 1.28)).toBe(true);
  });
  it.each(both)("%s folds its nose about a keel, foremost at the brow and leaning back below and above it", (_, ts) => {
    const skin = ts.flatMap((t) => (["efBlue", "efCream", "jfGrey", "jfBlue"].includes(t.material) ? t.p : []));
    const at = (y: number, z: number) => maxX(skin.filter((p) => Math.abs(p[1]! - y) < 0.011 && Math.abs(Math.abs(p[2]!) - z) < 0.02));
    expect(at(2.585, 0)).toBeCloseTo(8.55, 1);
    expect(at(2.585, 0) - at(2.585, 1)).toBeGreaterThan(0.25);
    expect(at(2.585, 0) - at(1.25, 0)).toBeGreaterThan(0.2);
    expect(at(2.585, 0) - maxX(points(ts, "frameSilver").filter((p) => p[1]! > 3.5))).toBeGreaterThan(0.7);
  });
  it.each(both)("%s has bright blades in its seven louvres and bright frames round the windows over them", (_, ts) => {
    const blades = points(ts, "louvre").filter((p) => p[2]! > 1.3);
    expect(new Set(blades.map((p) => Math.round((5.67 - p[0]!) / 1.654 - 0.43))).size).toBe(7);
    expect(Math.min(...blades.map((p) => p[1]!))).toBeGreaterThan(2.2);
    expect(points(ts, "frameSilver").some((p) => Math.abs(p[0]!) < 0.75 && p[1]! > 3.1)).toBe(true);
  });
  it.each(both)("%s fills the underframe: frames, tanks and brackets leave no gap of half a metre under the body's edge", (_, ts) => {
    const gear = ts.filter((t) => Math.min(...t.p.map((p) => p[1]!)) < 1.05 && Math.max(...t.p.map((p) => p[1]!)) > 0.9 && t.p.every((p) => Math.abs(p[0]!) < 7.5));
    const spans = gear.map((t): [number, number] => [Math.min(...t.p.map((p) => p[0]!)), Math.max(...t.p.map((p) => p[0]!))]).sort((a, b) => a[0] - b[0]);
    let reach = -7.3, gap = 0;
    for (const [a, b] of spans) { gap = Math.max(gap, a - reach); reach = Math.max(reach, b); }
    expect(gap).toBeLessThan(0.5);
    expect(reach).toBeGreaterThan(7.2);
  });
  it.each(both)("%s raises the rear pantograph only", (_, ts) => {
    const carbon = points(ts, "carbon");
    expect(Math.max(...carbon.filter((p) => p[0]! < 0).map((p) => p[1]!))).toBeCloseTo(5.88, 2);
    expect(Math.max(...carbon.filter((p) => p[0]! > 0).map((p) => p[1]!))).toBeCloseTo(4.19, 1);
  });
});
