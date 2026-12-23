// The light jet's recognisable features: a Learjet 45XR (generator/lightJet.ts, docs/models/aircraft.md).

import { describe, expect, it } from "vitest";
import { lightJet, lightJetLod } from "../generator/aircraft";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const load = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof load>[number];
const full = lightJet();
const tris = load(full);
/** Metres behind the nose and above the ground. */
const d = (x: number): number => 8.78 - x;
const h = (y: number): number => y + 2.55;
const mid = (t: T, k: number): number => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
const points = (ts: T[]) => ts.flatMap((t) => t.p.map((p) => [d(p[0]!), h(p[1]!), p[2]!] as const));
const span = (v: number[]): [number, number] => [Math.min(...v), Math.max(...v)];

describe("the light jet", () => {
  it("has a two-piece windscreen wrapping round to the sides above a drooping nose", () => {
    const screen = tris.filter((t) => t.material === "glass" && d(mid(t, 0)) < 3.5);
    const p = points(screen);
    const [d0, d1] = span(p.map((q) => q[0]));
    expect(d0).toBeLessThan(2.1);
    expect(d1).toBeGreaterThan(3.3);
    for (const s of [-1, 1]) {
      const z = p.map((q) => q[2] * s);
      expect(Math.max(...z)).toBeGreaterThan(0.7);
      // up to the middle post
      expect(Math.min(...z.filter((v) => v > 0))).toBeLessThan(0.05);
    }
    const nose = points(tris.filter((t) => t.material === "paint")).filter((q) => q[0] < 0.1);
    expect(Math.max(...nose.map((q) => q[1]))).toBeLessThan(1.3);
  });

  it("has eight upright windows a side, the door to port behind the cockpit, the hatch to starboard", () => {
    for (const s of [-1, 1]) {
      const panes = tris.filter((t) => t.material === "glass" && mid(t, 2) * s > 0.5 && d(mid(t, 0)) > 4);
      const at = [4.78, 5.4, 6.02, 6.65, 7.25, 7.77, 8.32, 8.82];
      for (const w of at) {
        const p = points(panes.filter((t) => Math.abs(d(mid(t, 0)) - w) < 0.2));
        const [a, b] = span(p.map((q) => q[0]));
        const [y0, y1] = span(p.map((q) => q[1]));
        expect(b - a, `window ${w}`).toBeCloseTo(0.23, 1);
        expect((y1 - y0) / (b - a)).toBeGreaterThan(1.35);
      }
      expect(panes.every((t) => at.some((w) => Math.abs(d(mid(t, 0)) - w) < 0.2))).toBe(true);
    }
    const seam = tris.filter((t) => t.material === "seam" && Math.abs(mid(t, 2)) < 1);
    expect(span(points(seam.filter((t) => mid(t, 2) < 0 && d(mid(t, 0)) < 7)).map((q) => q[0]))[0]).toBeCloseTo(3.71, 1);
    expect(seam.filter((t) => mid(t, 2) > 0).every((t) => Math.abs(d(mid(t, 0)) - 7.77) < 0.35)).toBe(true);
  });

  it("stripes the winglets red and white inside and leaves them red outside", () => {
    for (const s of [-1, 1]) {
      const tip = tris.filter((t) => mid(t, 2) * s > 7.02 && h(mid(t, 1)) > 1.35);
      const white = points(tip.filter((t) => t.material === "paint"));
      expect(new Set(tip.map((t) => t.material))).toEqual(new Set(["paint", "finRed"]));
      expect(new Set(tip.filter((t) => t.material === "paint").map((t) => Math.floor((h(mid(t, 1)) - 1.3) / 0.1))).size).toBe(4);
      expect(span(white.map((q) => q[1]))[1]).toBeLessThan(2.15);
    }
  });

  it("stands on one nose wheel and two pairs of main wheels in the gear part", () => {
    const tyres = tris.filter((t) => t.material === "tyre");
    const nose = points(tyres.filter((t) => d(mid(t, 0)) < 3));
    expect(span(nose.map((q) => q[2]))[1]).toBeLessThan(0.1);
    for (const s of [-1, 1]) for (const z of [1.24, 1.56]) expect(tyres.some((t) => Math.abs(mid(t, 2) * s - z) < 0.09 && d(mid(t, 0)) > 9)).toBe(true);
    expect(Math.min(...points(tyres).map((q) => q[1]))).toBeCloseTo(0, 2);
  });

  it("carries a T-tail and two delta fins below the tail cone", () => {
    const p = points(tris.filter((t) => t.material === "paint" && d(mid(t, 0)) > 15));
    expect(Math.max(...p.filter((q) => q[1] > 3.8).map((q) => q[2]))).toBeCloseTo(2.62, 1);
    for (const s of [-1, 1]) expect(p.some((q) => q[1] < 1.4 && q[2] * s > 0.8)).toBe(true);
  });

  it("keeps the budgets, without fighting faces", () => {
    expect(tris.length).toBeLessThanOrEqual(10_000);
    expect(findCoplanarOverlaps(full.toGlb("t"))).toEqual([]);
    expect(load(lightJetLod()).length).toBeLessThanOrEqual(200);
  });
});
