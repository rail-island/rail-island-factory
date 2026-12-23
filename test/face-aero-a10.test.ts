// The Aero A.10's recognisable features (generator/aeroA10.ts, docs/models/aircraft.md).

import { describe, expect, it } from "vitest";
import { aeroA10, aeroA10Lod } from "../generator/aircraft";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const load = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof load>[number];
/** Metres behind the spinner's tip. */
const d = (z: number): number => 4.64 - z;
const full = load(aeroA10());
const of = (mat: string, f: (p: readonly number[]) => boolean = () => true): T[] => full.filter((t) => t.material === mat && t.p.every(f));
const span = (ts: T[], k: number): [number, number] => {
  const v = ts.flatMap((t) => t.p.map((p) => (k === 2 ? d(p[2]) : p[k]!)));
  return [Math.min(...v), Math.max(...v)];
};
/** The groups of values further than `gap` apart. */
const groups = (v: number[], gap: number): number => [...v].sort((a, b) => a - b).filter((x, i, s) => i === 0 || x - s[i - 1]! > gap).length;

describe("the Aero A.10", () => {
  it("carries a big spinner before a deep, flat-sided cowling", () => {
    const [x0, x1] = span(of("spinner"), 0);
    expect(x1 - x0).toBeGreaterThan(0.58);
    const cowl = of("aluminium", (p) => d(p[2]) > 0.6 && d(p[2]) < 2.05 && Math.abs(p[0]) > 0.3);
    const [y0, y1] = span(cowl, 1);
    expect(y1 - y0).toBeGreaterThan(0.6);
    // its sides stand upright: the wide points reach from the lower edge almost to the top
    const side = span(cowl.filter((t) => t.p.every((p) => Math.abs(p[0]) > 0.48)), 1);
    expect(side[1]).toBeGreaterThan(y1 - 0.2);
  });

  it("has a split nose radiator and a ribbed radiator standing off each side ahead of the windows", () => {
    const nose = of("radiator", (p) => d(p[2]) < 0.5);
    expect(nose.some((t) => t.p.every((p) => p[0] > 0.1))).toBe(true);
    expect(nose.some((t) => t.p.every((p) => p[0] < -0.1))).toBe(true);
    for (const s of [-1, 1]) {
      const [d0, d1] = span(of("radiator", (p) => s * p[0] > 0.5), 2);
      expect(d0).toBeGreaterThan(1.1);
      expect(d1).toBeLessThan(1.8);
      const out = Math.max(...of("radiator", (p) => s * p[0] > 0.5).flatMap((t) => t.p.map((p) => Math.abs(p[0]))));
      expect(out).toBeGreaterThan(0.7);
    }
  });

  it("has three separate framed windows to port, and a door among them to starboard", () => {
    const panes = (s: number): number => {
      const at = of("glass", (p) => s * p[0] > 0.4).flatMap((t) => [0, 0.25, 0.5, 0.75, 1].flatMap((f) => [0, 1, 2].map((i) => d(t.p[i]![2] + (t.p[(i + 1) % 3]![2] - t.p[i]![2]) * f))));
      return groups(at, 0.12);
    };
    expect(panes(1)).toBe(3);
    expect(panes(-1)).toBe(4);
    expect(of("frame", (p) => Math.abs(p[0]) > 0.4).length).toBeGreaterThan(60);
    expect(span(of("glass", (p) => p[0] > 0.4), 2)[0]).toBeGreaterThan(1.9);
  });

  it("wears its registration on fuselage, rudder, tailplane and wings", () => {
    for (const s of [-1, 1]) {
      const [d0, d1] = span(of("letter", (p) => s * p[0] > 0.1 && Math.abs(p[0]) < 0.7 && p[1] > 1.6 && p[1] < 2.6 && d(p[2]) > 4.2 && d(p[2]) < 8.2), 2);
      expect(d1 - d0).toBeGreaterThan(3.3);
      expect(of("letter", (p) => s * p[0] > 0 && Math.abs(p[0]) < 0.06 && d(p[2]) > 9.4).length).toBeGreaterThan(4);
      expect(of("letter", (p) => s * p[0] > 1.8 && p[1] > 3.1).length).toBeGreaterThan(10);
      expect(of("letter", (p) => s * p[0] > 1.8 && p[1] < 1.5).length).toBeGreaterThan(10);
    }
  });

  it("opens the cockpit in the deck behind the cabin", () => {
    const [d0, d1] = span(of("leather", (p) => p[1] > 2.6), 2);
    expect(d0).toBeGreaterThan(4);
    expect(d1).toBeLessThan(5.7);
    // no deck over the opening
    const over = of("fabric", (p) => p[1] > 2.6 && p[1] < 2.95 && Math.abs(p[0]) < 0.25 && d(p[2]) > 4.5 && d(p[2]) < 5.2);
    expect(over).toEqual([]);
  });

  it("has two bays of struts and ailerons with horns on the longer upper wing", () => {
    const reach = (y0: number, y1: number): number => span(of("fabric", (p) => p[1] > y0 && p[1] < y1 && d(p[2]) < 4), 0)[1];
    expect(reach(3, 3.7)).toBeCloseTo(7.085, 2);
    expect(reach(1, 1.6)).toBeCloseTo(6.6, 1);
    const horn = span(of("fabric", (p) => p[1] > 3 && p[0] > 6.8), 2);
    expect(horn[0]).toBeGreaterThan(2.9);
    const struts = full.filter((t) => t.material === "fabric" && Math.abs(t.p[0]![1] - t.p[1]![1]) > 1.5 && t.p.every((p) => p[0] > 1));
    expect(groups(struts.flatMap((t) => t.p.map((p) => p[0])), 0.5)).toBe(2);
  });

  it("stands on its wheels, never flickers and keeps its budget", () => {
    expect(Math.min(...full.flatMap((t) => t.p.map((p) => p[1])))).toBeCloseTo(0, 3);
    expect(span(of("tyre"), 1)[0]).toBeCloseTo(0, 3);
    expect(full.length).toBeLessThanOrEqual(10_000);
    expect(findCoplanarOverlaps(aeroA10().toGlb("t"))).toEqual([]);
    expect(findCoplanarOverlaps(aeroA10Lod().toGlb("t"))).toEqual([]);
  });

  it("keeps cowling, struts and rudder in the distant model", () => {
    const low = load(aeroA10Lod());
    expect(low.length).toBeLessThanOrEqual(200);
    expect(low.some((t) => t.material === "aluminium" && t.p.some((p) => p[1] > 2.6))).toBe(true);
    expect(low.some((t) => t.material === "fabric" && Math.abs(t.p[0]![1] - t.p[1]![1]) > 1.5)).toBe(true);
    expect(Math.max(...low.filter((t) => t.p.every((p) => d(p[2]) > 8.9)).flatMap((t) => t.p.map((p) => p[1])))).toBeGreaterThan(3.2);
  });
});
