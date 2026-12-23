// The RhB Ge 4/4 III redrawn from photographs (generator/rhbGe443.ts):
// docs/models/recognisable-locos.md "rhb-ge443".

import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { GE443_BASE, GE443_FRONT, GE443_HALF, GE443_PIVOT, GE443_W, GE443_Y } from "../generator/rhbGe443";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { insideSeen } from "./collision";

const design = DESIGNS.get("proc-vehicle-rhb-ge443")!;
const model = design.build();
const glb = model.toGlb("t", "vehicle");
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
type P = readonly number[];
/** The triangles of one material whose every corner passes. */
const of = (mat: string, ok: (p: P) => boolean): Tri[] => tris.filter((t) => t.material === mat && t.p.every(ok));
const span = (ts: Tri[], axis: 0 | 1 | 2) => { const v = ts.flatMap((t) => t.p.map((p) => p[axis])); return [Math.min(...v), Math.max(...v)] as const; };

describe("the Ge 4/4 III's body", () => {
  it("has the real length, width and roof height", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(2 * GE443_HALF, 2);
    expect(span(of("line", (p) => p[2]! > 0 && p[1]! < 1.3), 2)[1]).toBeCloseTo(GE443_W.fold, 1);
    expect(span(of("roof", () => true), 1)[1]).toBeCloseTo(GE443_Y.ridge, 3);
    expect(span(of("roofPan", () => true), 1)[1]).toBeCloseTo(GE443_Y.pan, 3);
  });

  it("wears the folded wedge face: a flat lower front, then one raked plane from the screen's foot to the brow", () => {
    for (const e of [-1, 1]) {
      const flat = of("paint", (p) => Math.abs(e * p[0]! - GE443_FRONT.x) < 1e-3 && p[1]! > 1.2);
      expect(span(flat, 2)[1]).toBeCloseTo(GE443_FRONT.w, 3);
      const screen = of("glass", (p) => e * p[0]! > 6.85 && Math.abs(p[2]!) < 0.9);
      expect(screen.length).toBeGreaterThan(0);
      const { screen: a, brow: b } = GE443_FRONT;
      for (const p of screen.flatMap((t) => t.p)) expect(e * p[0]).toBeCloseTo(a.x + ((b.x - a.x) * (p[1] - a.y)) / (b.y - a.y), 1);
      // one pane, wrapping round the corner folds
      expect(span(of("glass", (p) => e * p[0]! > 6.8 && Math.abs(p[2]!) < 1.38), 2)[1]).toBeGreaterThan(1.2);
    }
  });

  it("couples by one centre buffer, with no side buffers", () => {
    const tip = tris.flatMap((t) => t.p).filter((p) => Math.abs(p[0]) > 7.93);
    expect(tip.length).toBeGreaterThan(0);
    for (const p of tip) { expect(Math.abs(p[2])).toBeLessThan(0.45); expect(p[1]).toBeLessThan(0.8); }
  });

  it("lights a white lamp outside a red one in either corner box, and the lamp on the brow", () => {
    expect(model.lamps()!.materials.lampHead?.role).toBe("head");
    expect(model.lamps()!.materials.lampRed?.role).toBe("tail");
    const near = (mat: string, e: number, z: number, y: number) => tris.some((t) => t.material === mat && t.p.every((p) => e * p[0] > 6.8 && Math.hypot(p[2] - z, p[1] - y) < 0.1));
    for (const e of [-1, 1]) {
      for (const s of [-1, 1]) { expect(near("lampHead", e, s * 1.08, 0.985)).toBe(true); expect(near("lampRed", e, s * 0.9, 0.985)).toBe(true); }
      expect(near("lampHead", e, -e * 0.04, 3.17)).toBe(true);
    }
  });

  it("has its cab door at the reader's left on both sides, never behind the right cab window", () => {
    for (const s of [-1, 1]) {
      const tall = (x0: number, x1: number) => of("glass", (p) => s * p[2]! > 1.3 && s * p[0]! > x0 && s * p[0]! < x1);
      const door = span(tall(-5.5, -4.7), 1);
      expect(door[1] - door[0]).toBeGreaterThan(1.2);
      expect(tall(-4.7, 5.8)).toEqual([]);
      expect(tall(5.8, 7).length).toBeGreaterThan(0);
    }
  });

  it("carries eight mesh grilles on either roof slope", () => {
    for (const s of [-1, 1]) {
      const mesh = of("mesh", (p) => s * p[2]! > 0.9);
      expect(new Set(mesh.map((t) => Math.round(Math.min(...t.p.map((p) => p[0])) * 100))).size).toBe(8);
    }
  });

  it("letters both sides and shows the unit's arms", () => {
    for (const s of [-1, 1]) {
      const name = of("white", (p) => s * p[2]! > 1.3 && p[1]! > 2.15 && s * p[0]! > -1);
      expect(span(name, 0)[1] - span(name, 0)[0]).toBeCloseTo(5.32, 1);
      expect(of("blue", (p) => s * p[2]! > 1.3).length).toBeGreaterThan(0);
    }
  });

  it("raises the rear pantograph, folds the front one, and points both knees to the middle", () => {
    const carbon = tris.filter((t) => t.material === "carbon");
    const rear = carbon.filter((t) => t.p[0][0] < 0), front = carbon.filter((t) => t.p[0][0] > 0);
    expect(span(rear, 1)[1]).toBeGreaterThan(5.7);
    expect(span(front, 1)[1]).toBeLessThan(4.3);
    const arm = of("pantograph", (p) => p[0]! < -2 && p[1]! > 4.3 && p[1]! < 4.8).flatMap((t) => t.p.map((p) => p[0]));
    expect(Math.max(...arm)).toBeGreaterThan(Math.max(...rear.flatMap((t) => t.p.map((p) => p[0]))));
  });

  it("keeps its triangle budget, with no flickering faces and no open seams", () => {
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const low = design.buildLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(low.toGlb("t", "vehicle"))).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, -0.4, 1], [1, 0.1, 0.05], [0.6, -0.6, -1]] as Array<[number, number, number]>) expect(insideSeen(tris.map((t) => t.p), dir, 0.06)).toEqual([]);
  });
});

describe("the Ge 4/4 III's running gear", () => {
  it("stands on two two-axle bogies", () => {
    expect(model.rig!.supports!.length).toBe(2);
    const wheels = of("tyre", () => true);
    for (const e of [-1, 1]) for (const d of [-1, 1]) {
      const x = e * GE443_PIVOT + d * GE443_BASE;
      expect(wheels.some((t) => t.p.every((p) => Math.abs(p[0] - x) < 0.54))).toBe(true);
    }
  });
});
