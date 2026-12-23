// What makes the OBB 1116 "Taurus" recognisable (assets/obb-1116/SOURCES.md): a broad rounded head over a
// full-width beam, a windscreen reaching the lamps, a quarter window under the head's red arch, and the
// Railjet's swoosh with its outlined word.
import { beforeAll, describe, expect, it } from "vitest";
import { obb1116, obb1116Lod } from "../generator/atObb1116.ts";
import { ARCH, HALF, W } from "../generator/atObb1116Nose.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";

const LIVERIES = ["obbRed", "railjet"];

describe("OBB 1116 Taurus", () => {
  const glbs: Record<string, Uint8Array> = {}, all: Record<string, Tri[]> = {};
  const points = (livery: string, mats: readonly string[]) => all[livery]!.filter((t) => mats.includes(t.material)).flatMap((t) => t.p);
  const size = (pts: ReadonlyArray<readonly number[]>, k: number): [number, number] => {
    expect(pts.length).toBeGreaterThan(0);
    return [Math.min(...pts.map((p) => p[k]!)), Math.max(...pts.map((p) => p[k]!))];
  };
  beforeAll(() => {
    for (const livery of LIVERIES) {
      const m = obb1116({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      const glb = m.toGlb("test");
      glbs[livery] = glb;
      const { json, bin } = parseGlb(glb as never);
      all[livery] = collectTriangles(json, bin);
    }
  });

  it("stands broad and upright: the head is still two thirds of the body's width at the windscreen's head", () => {
    // the head's paint ahead of |x| = 8 m, the corners rolling into the sides
    const head = points("obbRed", ["head"]).filter((p) => p[0]! > 7.8 && p[1]! > 3.3);
    expect(size(head, 2)[1]).toBeGreaterThan(W * 0.66);
    // under the windscreen the face leans back no more than 0.4 m
    const face = points("obbRed", ["face"]).filter((p) => p[0]! > 0 && Math.abs(p[2]!) < 0.01);
    const x = size(face, 0);
    expect(x[1] - x[0]).toBeLessThan(0.4);
  });

  it("carries a beam and a plough as wide as the body, not a block in the middle", () => {
    const beam = points("obbRed", ["beam"]).filter((p) => p[0]! > 8.6);
    expect(size(beam, 2)[1]).toBeGreaterThan(W * 0.93);
    for (const livery of LIVERIES) {
      const z = size(points(livery, ["plough"]), 2);
      expect(z[1]).toBeGreaterThan(W * 0.85);
      expect(z[0]).toBeCloseTo(-z[1], 5);
    }
    expect(size(points("obbRed", ["bufferHead"]), 0)[1]).toBeCloseTo(HALF, 3);
  });

  it("has a windscreen field reaching the lamp units, drawn back at its corners", () => {
    const field = points("obbRed", ["screenBlack", "glass"]).filter((p) => p[0]! > 8.2 && Math.abs(p[2]!) < 1.2);
    expect(size(field, 2)[1]).toBeGreaterThan(0.93);
    const middle = field.filter((p) => Math.abs(p[2]!) < 0.1 && p[1]! > 3.5), corner = field.filter((p) => p[2]! > 0.95 && p[1]! > 3.5);
    expect(size(middle, 0)[1] - size(corner, 0)[1]).toBeGreaterThan(0.2);
  });

  it("cuts the cab's side window along the arch: tall at its rear edge, a point at the arch's foot", () => {
    const pane = points("obbRed", ["glass", "blindPane"]).filter((p) => p[0]! > 7 && p[2]! > W && p[2]! < W + 0.02);
    const at = (x0: number, x1: number) => { const y = size(pane.filter((p) => p[0]! >= x0 && p[0]! <= x1), 1); return y[1] - y[0]; };
    expect(at(7.1, 7.4)).toBeGreaterThan(0.5);
    expect(at(8.3, 8.45)).toBeLessThan(0.2);
    // the arch falls all the way from the eaves to the split line
    for (let i = 1; i < ARCH.length; i++) expect(ARCH[i]![1]).toBeGreaterThanOrEqual(ARCH[i - 1]![1]);
  });

  it("starts the Railjet's swoosh right behind the front cab and outlines the word over it", () => {
    const stripe = size(points("railjet", ["stripe"]), 0), grey = size(points("railjet", ["greyLight"]), 0);
    expect(stripe[1]).toBeGreaterThan(7.5);
    expect(grey[1]).toBeGreaterThan(5.4);
    const word = points("railjet", ["outlinePale"]).filter((p) => p[1]! > 1.62);
    const x = size(word, 0), y = size(word, 1);
    expect(x[1] - x[0]).toBeGreaterThan(5);
    expect(y[1] - y[0]).toBeGreaterThan(1.1);
    expect(all.obbRed!.some((t) => t.material === "outlinePale" || t.material === "stripe")).toBe(false);
  });

  it("raises one pantograph and lies clean, near and far", () => {
    for (const livery of LIVERIES) {
      expect(findCoplanarOverlaps(glbs[livery]! as never)).toEqual([]);
      const low = obb1116Lod({ livery });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low.toGlb("lod") as never)).toEqual([]);
      const high = points(livery, ["carbon"]).filter((p) => p[1]! > 5.5);
      expect(size(high, 0)[1]).toBeLessThan(0);
    }
  });
});
