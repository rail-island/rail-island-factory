// What makes the DB V 200 look like its photographs (generator/deV200Body.ts): faults the model once had.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { dbV200 } from "../generator/deV200";
import { LAMPS, VEE } from "../generator/deV200Body";

const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(dbV200({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the DB V 200", () => {
  const all = new Map(["dbRed", "orientRed"].map((l) => [l, tris(l)] as const));

  it("looks out through two windscreens either side of one narrow post, wrapping back at their outer edge", () => {
    for (const ts of all.values()) {
      // the glass that faces forward, away from the cabs' side windows
      const front = ts.filter((t) => t.material === "glass" && t.p.every((p) => p[0]! > 7.2 && Math.abs(p[2]!) < 1.17));
      const z = front.flatMap((t) => t.p.map((p) => p[2]!));
      expect(Math.min(...z.map(Math.abs))).toBeLessThan(0.15);
      expect(Math.max(...z)).toBeGreaterThan(1.1);
      // no second post: every 0.1 m from the middle one outward holds glass
      for (let u = 0.2; u < 0.95; u += 0.1) for (const s of [1, -1]) expect(front.some((t) => { const q = t.p.map((p) => s * p[2]!); return Math.min(...q) <= u && Math.max(...q) >= u; }), `${s} ${u}`).toBe(true);
      const foot = (a: number, b: number) => Math.max(...front.flatMap((t) => t.p).filter((p) => Math.abs(p[2]!) > a && Math.abs(p[2]!) < b).map((p) => p[0]!));
      expect(foot(0.1, 0.3) - foot(1.08, 1.17)).toBeGreaterThan(0.12);
    }
  });

  it("carries dark grilled ovals close above the lamp pairs, and none on the pre-series engine", () => {
    const oval = points(all.get("dbRed")!, "ovalField");
    expect(oval.length).toBeGreaterThan(0);
    expect(LAMPS.oval.y - LAMPS.oval.b - (LAMPS.tail.y + LAMPS.tail.b)).toBeLessThan(0.03);
    expect(LAMPS.tail.y - LAMPS.tail.b - (LAMPS.head.y + LAMPS.head.b)).toBeLessThan(0.03);
    // the lit lenses are the round ones below them and the one between the windscreens
    for (const p of points(all.get("dbRed")!, "lampHead")) expect(p[1]! < 1.75 || p[1]! > 3.9).toBe(true);
    expect(points(all.get("orientRed")!, "ovalField")).toHaveLength(0);
  });

  it("letters the emblem over the nose number, V included", () => {
    const ink = points(all.get("dbRed")!, "white").filter((p) => p[0]! > 8.3);
    const mark = ink.filter((p) => p[1]! > 1.8 && p[1]! < 2.06), number = ink.filter((p) => p[1]! < 1.76);
    // letters inside the frame, not an empty rectangle
    expect(mark.filter((p) => Math.abs(p[2]!) < 0.1 && Math.abs(p[1]! - 1.925) < 0.065).length).toBeGreaterThan(30);
    const z = number.map((p) => p[2]!);
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(0.7);
    // the V tapers to its foot at the reader's left (+z on the front end)
    const v = number.filter((p) => p[2]! > Math.max(...z) - 0.085), foot = v.filter((p) => p[1]! < 1.62).map((p) => p[2]!), head = v.filter((p) => p[1]! > 1.74).map((p) => p[2]!);
    expect(Math.max(...head) - Math.max(...foot)).toBeGreaterThan(0.015);
  });

  it("cuts the deep skirt out over the bogies, with the tank down between them", () => {
    for (const ts of all.values()) {
      const lowest = (a: number, b: number) => Math.min(...ts.filter((t) => t.material === "skirt" && t.p.every((p) => Math.abs(p[2]!) > 1.47)).flatMap((t) => t.p).filter((p) => p[0]! > a && p[0]! < b).map((p) => p[1]!));
      expect(lowest(4, 7.3)).toBeGreaterThan(0.85);
      const skirt = points(ts, "skirt");
      expect(Math.min(...skirt.filter((p) => Math.abs(p[0]!) < 3.6).map((p) => p[1]!))).toBeLessThan(0.3);
      expect(Math.min(...skirt.filter((p) => p[0]! > 8).map((p) => p[1]!))).toBeLessThan(0.5);
    }
  });

  it("points the silver V down at the nose door", () => {
    for (let i = 1; i < VEE.length - 1; i++) expect(VEE[i]![1]).toBeGreaterThan(VEE[i - 1]![1]);
    expect(VEE[0]![0]).toBe(0);
    expect(VEE[0]![1]).toBeLessThan(2.45);
  });
});
