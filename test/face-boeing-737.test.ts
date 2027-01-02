// The Boeing 737-800's recognisable features (generator/boeing737.ts, docs/models/aircraft.md).

import { describe, expect, it } from "vitest";
import { boeing737, boeing737Lod } from "../generator/aircraft";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { insideSeen } from "./collision";

const LIVERIES = ["neutral", "ryanair", "southwest", "united", "klm", "turkish"];
const load = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof load>[number];
/** Metres behind the nose. */
const d = (x: number): number => x + 19.74;
const mid = (t: T, k: number): number => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
const all = new Map(LIVERIES.map((l) => [l, load(boeing737({ livery: l }))]));
const neutral = all.get("neutral")!;
const of = (...mats: string[]): T[] => neutral.filter((t) => mats.includes(t.material));
/** The hull's height over its middle line, `dd` metres behind the nose: crown, keel. */
const profile = (dd: number): [number, number] => {
  const ys: number[] = [];
  for (const t of of("white", "glass", "strut")) for (let i = 0; i < 3; i++) {
    const [p, q] = [t.p[i]!, t.p[(i + 1) % 3]!];
    if (Math.abs(p[2]) > 0.01 || Math.abs(q[2]) > 0.01 || (d(p[0]) - dd) * (d(q[0]) - dd) > 0 || p[0] === q[0]) continue;
    ys.push(p[1] + ((q[1] - p[1]) * (dd - d(p[0]))) / (q[0] - p[0]));
  }
  return [Math.max(...ys), Math.min(...ys)];
};

describe("the Boeing 737-800", () => {
  it("has the pointed nose: a tip low over the keel, a break at the windscreen, a crown full only at the door", () => {
    expect(profile(0.5)[0]).toBeCloseTo(3.1, 1);
    expect(profile(1.5)[0]).toBeCloseTo(3.6, 1);
    // the windscreen is steeper than the nose before it and the roof behind it
    const slope = (a: number, b: number): number => (profile(b)[0] - profile(a)[0]) / (b - a);
    expect(slope(1.5, 1.86)).toBeGreaterThan(1.5 * slope(1, 1.45));
    expect(slope(1.5, 1.86)).toBeGreaterThan(1.5 * slope(2.4, 2.9));
    expect(profile(7.2)[0] - profile(4)[0]).toBeGreaterThan(0.3);
    // the tail cone rises to the crown
    expect(profile(36.4)[1] - profile(26)[1]).toBeGreaterThan(2);
  });

  it("looks out of six panes whose lower edge falls to the post between the side two", () => {
    const panes = of("glass").filter((t) => t.p.every((p) => d(p[0]) < 3.1));
    const low = (a: number, b: number): number => Math.min(...panes.flatMap((t) => t.p).filter((p) => d(p[0]) > a && d(p[0]) < b).map((p) => p[1]));
    expect(low(2.1, 2.4)).toBeLessThan(low(1.3, 1.9) - 0.08);
    expect(low(2.1, 2.4)).toBeLessThan(low(2.7, 3) - 0.15);
    // nothing but frame between the two windscreens
    expect(panes.some((t) => t.p.some((p) => Math.abs(p[2]) < 0.03))).toBe(false);
  });

  it("has 46 windows a side with the blank ahead of the wing, two exits over it and doors at the ends", () => {
    const at = [...new Set(of("glass").filter((t) => mid(t, 2) > 1 && d(mid(t, 0)) > 5.5 && d(mid(t, 0)) < 31).map((t) => Math.round(d(Math.min(...t.p.map((p) => p[0]))) * 2) / 2))];
    const centres = of("glass").filter((t) => mid(t, 2) > 1).map((t) => d(mid(t, 0)));
    expect(at.length).toBeGreaterThan(40);
    expect(centres.filter((x) => x > 14.75 && x < 15.2)).toEqual([]);
    for (const [dd, y] of [[4.75, 2.69], [17.08, 3.31], [17.82, 3.33], [32.1, 3.26]] as const) for (const s of [1, -1]) {
      expect(of("seam").filter((t) => s * mid(t, 2) > 0.5 && Math.abs(d(mid(t, 0)) - dd) < 0.5 && mid(t, 1) > y - 0.1 && mid(t, 1) < y + 2).length, `door ${dd}`).toBeGreaterThan(8);
    }
  });

  it("bends its wing tips up into blended winglets", () => {
    const tip = of("navy").filter((t) => t.p.every((p) => p[2] > 16.9)).flatMap((t) => t.p);
    expect(Math.max(...tip.map((p) => p[1])) - Math.min(...tip.map((p) => p[1]))).toBeGreaterThan(2.2);
    // a curve, not a corner: points at many heights within the bend
    expect(new Set(tip.filter((p) => p[1] < 5.2).map((p) => p[2].toFixed(1))).size).toBeGreaterThan(5);
  });

  it("carries engines flat underneath, close to the ground, and stands on six wheels without main gear doors", () => {
    const lip = of("lip").filter((t) => Math.abs(mid(t, 2) - 4.88) < 1.3 && d(mid(t, 0)) < 13.8).flatMap((t) => t.p);
    const [top, low] = [Math.max(...lip.map((p) => p[1])), Math.min(...lip.map((p) => p[1]))];
    expect(top - 1.5).toBeGreaterThan(1.5 - low + 0.05);
    expect(Math.min(...of("white").filter((t) => Math.abs(mid(t, 2) - 4.88) < 1.3 && d(mid(t, 0)) < 17.5).flatMap((t) => t.p.map((p) => p[1])))).toBeLessThan(0.65);
    const wheels = new Set(of("hub").filter((t) => Math.abs(t.n[0][2]) > 0.8).map((t) => `${Math.round(d(mid(t, 0)) / 3)},${Math.round(mid(t, 2) / 0.45)}`));
    expect(wheels.size).toBeGreaterThanOrEqual(6);
    expect(of("slot").some((t) => t.n[0][1] < -0.9 && Math.abs(d(mid(t, 0)) - 19.6) < 0.5 && Math.abs(mid(t, 2)) > 0.3)).toBe(true);
  });

  it.each(LIVERIES)("keeps %s in the box, the budget, closed and free of fighting faces", (l) => {
    const m = boeing737({ livery: l });
    const tris = all.get(l)!;
    expect(tris.length).toBeLessThanOrEqual(10_000);
    const axis = (k: number): number[] => { const v = tris.flatMap((t) => t.p.map((p) => p[k]!)); return [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]; };
    [[-19.74, 19.74], [0, 12.55], [-17.89, 17.89]].forEach((want, k) => axis(k).forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 2)));
    expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    for (const dir of [[0, 0.1, 1], [0, 0.1, -1]] as Array<[number, number, number]>) expect(insideSeen(tris.map((t) => t.p), dir, 0.05).length).toBeLessThan(4);
    expect(load(boeing737Lod({ livery: l })).length).toBeLessThanOrEqual(200);
  });
});
