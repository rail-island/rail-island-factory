// What makes the JNR EF58 recognisable (docs/models/jnr-ef58.md; generator/jnrEf58.ts): the shallow vee of its face
// under one big headlamp, the moustache, the dropped skirts and the 2-C+C-2 running gear.

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-jnr-ef58";
const LIVERIES = ["standard", "brown", "sleeper", "aodaisho"] as const;
type P = readonly [number, number, number];
const built = new Map(LIVERIES.map((livery) => [livery, readTriangles(designGlb(ID, { livery }))]));
const of = (livery: (typeof LIVERIES)[number], mat?: string): P[] =>
  built.get(livery)!.filter((t) => !mat || t.material === mat).flatMap((t) => t.p.map((p): P => [p[0]!, p[1]!, p[2]!]));
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((a, p) => Math.max(a, p[k]), -Infinity);
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((a, p) => Math.min(a, p[k]), Infinity);

describe("the EF58", () => {
  it("meets in a vee at the keel and leans back over the screens", () => {
    const glass = of("brown", "glass").filter((p) => p[0] > 9);
    const inner = max(glass.filter((p) => Math.abs(p[2]) < 0.25 && p[1] < 2.8), 0);
    expect(inner).toBeGreaterThan(max(glass.filter((p) => Math.abs(p[2]) > 0.9 && p[1] < 2.9), 0) + 0.1);
    expect(inner).toBeGreaterThan(max(glass.filter((p) => p[1] > 3.1), 0) + 0.04);
  });

  it("wears the moustache: a point on the keel, level round the corners to the cab door", () => {
    const trim = of("brown", "trim").filter((p) => p[0] > 7.8);
    const point = trim.reduce((a, p) => (p[1] < a[1] ? p : a));
    expect(Math.abs(point[2])).toBeLessThan(0.02);
    expect(point[1]).toBeCloseTo(1.49, 1);
    const side = trim.filter((p) => Math.abs(p[2]) > 1.39);
    expect(min(side, 1)).toBeGreaterThan(1.9);
    expect(min(side, 0)).toBeLessThan(8.1);
  });

  it("carries one headlamp in the middle of each brow and two tail lamps below", () => {
    const head = of("standard", "lampHead");
    expect(head.every((p) => Math.abs(p[2]) < 0.2 && p[1] > 3.3)).toBe(true);
    expect(new Set(head.map((p) => Math.sign(p[0])))).toEqual(new Set([1, -1]));
    const tail = of("standard", "lampRed").filter((p) => p[0] > 0);
    expect(min(tail, 1)).toBeGreaterThan(1.6);
    expect(tail.every((p) => Math.abs(p[2]) > 0.85)).toBe(true);
  });

  it("stands on two leading trucks and two frames of three drivers", () => {
    const supports = DESIGNS.get(ID)!.build().rig!.supports!;
    expect(supports.map((s) => s.axles)).toEqual([2, 3, 3, 2]);
    expect(supports.map((s) => s.x)).toEqual([-7.55, -2.75, 2.75, 7.55]);
  });

  it("keeps the published length and raises the rear pantograph", () => {
    const all = of("standard");
    expect(max(all, 0) - min(all, 0)).toBeCloseTo(19.9, 2);
    expect(max(all.filter((p) => p[1] > 5), 0)).toBeLessThan(0);
  });

  it("paints each livery's own panel: the cream face, the cream skirt, the yellow skirt", () => {
    const cream = of("standard", "cream").filter((p) => p[0] > 0);
    expect(min(cream, 0)).toBeGreaterThan(8.8);
    expect(max(cream, 1)).toBeCloseTo(2.45, 2);
    for (const [livery, mat] of [["sleeper", "creamPale"], ["aodaisho", "yellow"]] as const) {
      const skirt = of(livery, mat);
      expect(max(skirt, 1)).toBeLessThan(1.6);
      expect(skirt.some((p) => Math.abs(p[0]) < 5)).toBe(true);
    }
  });

  it("stays within its budget, near and far", () => {
    for (const livery of LIVERIES) {
      const d = DESIGNS.get(ID)!;
      expect(d.build({ livery }).exteriorTriangleCount(), livery).toBeLessThanOrEqual(16_000);
      expect(d.buildLod({ livery }).triangleCount(), livery).toBeLessThanOrEqual(200);
    }
  });
});
