// The Grand Fond funitel's recognisable features (generator/pomaFunitel.ts, measured on assets/poma-funitel/):
// one pane an end over a tall white panel, blue corner bumpers, two legs at the sides up to a high beam, and
// two grips on each rope.

import { describe, expect, it } from "vitest";
import { cabinDatums } from "../generator/cabinKit";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { funitelHalf, GRIP_X, LEG_Z } from "../generator/pomaFunitel";
import { funitelSpec, pomaFunitel, pomaFunitelLod } from "../generator/worldCabins";

const read = (glb: Uint8Array): Tri[] => { const { json, bin } = parseGlb(glb); return collectTriangles(json, bin); };
const glb = pomaFunitel().toGlb("t");
const lodGlb = pomaFunitelLod().toGlb("t");
const full = read(glb);
const low = read(lodGlb);
const pts = (ts: readonly Tri[]) => ts.flatMap((t) => t.p);
const span = (ts: readonly Tri[], axis: number): [number, number] => { const v = pts(ts).map((p) => p[axis]!); return [Math.min(...v), Math.max(...v)]; };

describe("the Grand Fond funitel", () => {
  it("has one undivided pane in each end, with white either side of it", () => {
    for (const s of [-1, 1]) {
      const pane = full.filter((t) => t.material === "glass" && t.p.every((p) => s * p[0] > 1.1 && Math.abs(p[2]) < 1.08));
      const [z0, z1] = span(pane, 2);
      expect(z1 - z0).toBeGreaterThan(1.9);
      // nothing stands before it between the bumpers and the roof
      const before = full.filter((t) => t.material !== "glass" && t.p.every((p) => s * p[0] > funitelHalf(p[1])[0] + 0.007 && Math.abs(p[2]) < 0.85 && p[1] > 1.28 && p[1] < 2.15));
      expect(before).toHaveLength(0);
    }
  });

  it("keeps the lower third of each end white but for the lettering, blue bumpers over it at the four corners", () => {
    for (const s of [-1, 1]) {
      const lower = full.filter((t) => t.p.every((p) => s * p[0] > 1.13 && p[1] > 0.1 && p[1] < 0.83 && Math.abs(p[2]) < 1));
      expect([...new Set(lower.map((t) => t.material))].sort()).toEqual(["body", "frame", "orange", "sky"].filter((x) => lower.some((t) => t.material === x)));
      expect(lower.some((t) => t.material === "orange")).toBe(true);
      for (const k of [-1, 1]) for (const ts of [full, low]) expect(ts.some((t) => t.material === "bumper" && t.p.every((p) => s * p[0] > 1.4 && k * p[2] > 0.5))).toBe(true);
    }
  });

  it("hangs by a leg at each side with daylight between them, up to a beam as wide as the ropes", () => {
    for (const ts of [full, low]) {
      const between = pts(ts.filter((t) => t.p.every((p) => p[1] > 2.95 && p[1] < 3.08)));
      for (const p of between) expect(Math.abs(p[2])).toBeGreaterThan(0.7);
      const legs = ts.filter((t) => t.material === "leg");
      for (const k of [-1, 1]) expect(legs.some((t) => t.p.every((p) => k * p[2] > LEG_Z[0] - 0.1))).toBe(true);
      const [x0, x1] = span(legs, 0);
      expect(x1 - x0).toBeGreaterThan(2); // feet as long as the roof
    }
    const beam = full.filter((t) => t.material === "hanger");
    expect(span(beam, 2)[1]).toBeGreaterThan(1.45);
    expect(span(beam, 1)[0]).toBeGreaterThan(3.3);
  });

  it("grips each rope twice", () => {
    for (const z of [-1.6, 1.6]) for (const x of [-GRIP_X, GRIP_X]) {
      expect(full.filter((t) => t.p.every((p) => Math.hypot(p[1] - 3.55, p[2] - z) < 0.08 && Math.abs(p[0] - x) < 0.16)).length, `grip at ${x}, ${z}`).toBeGreaterThan(20);
    }
  });

  it("opens on the platform side only", () => {
    const sill = full.filter((t) => t.material === "steel");
    expect(span(sill, 2)[0]).toBeGreaterThan(1);
    const pane = (k: number): number => span(full.filter((t) => t.material === "glass" && t.p.every((p) => k * p[2] > 1.1)), 1)[0];
    expect(pane(1)).toBeLessThan(0.6);
    expect(pane(-1)).toBeGreaterThan(0.8);
  });

  it("keeps the ropes over its middle, the game's height and no surface on another", () => {
    for (const ts of [full, low]) {
      for (const axis of [0, 2]) { const [a, b] = span(ts, axis); expect(a + b).toBeCloseTo(0, 3); }
      expect(Math.abs(span(ts, 1)[1] - cabinDatums(funitelSpec()).y1)).toBeLessThan(0.01);
    }
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(lodGlb)).toEqual([]);
  });
});
