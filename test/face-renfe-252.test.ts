// What makes the Renfe 252 recognisable (assets/renfe-252/SOURCES.md): the face folded forward to an edge above
// the lamps, lamp boxes with ribbed inserts beside the number, the windscreen's cut upper corners, the side window
// right ahead of the cab door, an open dark buffer beam with big housings, coil springs outside the wheels.
import { beforeAll, describe, expect, it } from "vitest";
import { renfe252, renfe252Lod } from "../generator/es252.ts";
import { EDGE, FOOT, HALF, W } from "../generator/es252Nose.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";

const LIVERIES = ["ave", "mercancias"];

describe("Renfe 252", () => {
  const glbs: Record<string, Uint8Array> = {}, all: Record<string, Tri[]> = {};
  const points = (livery: string, mats: readonly string[]) => all[livery]!.filter((t) => mats.includes(t.material)).flatMap((t) => t.p);
  const size = (pts: ReadonlyArray<readonly number[]>, k: number): [number, number] => {
    expect(pts.length).toBeGreaterThan(0);
    return [Math.min(...pts.map((p) => p[k]!)), Math.max(...pts.map((p) => p[k]!))];
  };
  beforeAll(() => {
    for (const livery of LIVERIES) {
      const m = renfe252({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      const glb = m.toGlb("test");
      glbs[livery] = glb;
      const { json, bin } = parseGlb(glb as never);
      all[livery] = collectTriangles(json, bin);
    }
  });

  it("is 20.38 m long and exactly centred across, inside the loading gauge, its wheels on the rail", () => {
    for (const livery of LIVERIES) {
      const pts = all[livery]!.flatMap((t) => t.p), x = size(pts, 0), z = size(pts, 2);
      expect(x[1] - x[0]).toBeCloseTo(2 * HALF, 3);
      expect(Math.abs(x[0] + x[1])).toBeLessThan(1e-5);
      expect(Math.abs(z[0] + z[1])).toBeLessThan(1e-5);
      expect(z[1]).toBeLessThanOrEqual(1.55);
      expect(size(pts, 1)[0]).toBeCloseTo(0, 5);
    }
  });

  it("leans forward from its foot to the edge above the lamps, then back", () => {
    // the furthest point of the face in the middle at each height
    const middle = points("ave", ["body"]).filter((p) => p[0]! > 9 && Math.abs(p[2]!) < 0.05);
    const at = (y: number) => size(middle.filter((p) => Math.abs(p[1]! - y) < 0.01), 0)[1];
    expect(at(EDGE) - at(FOOT)).toBeGreaterThan(0.1);
    expect(at(EDGE) - at(2.505)).toBeGreaterThan(0.18);
    expect(size(middle, 0)[1]).toBeCloseTo(at(EDGE), 5);
  });

  it("sets the lamps in oblong boxes with ribbed inserts towards the number, or in one band", () => {
    const front = (livery: string, mat: string) => points(livery, [mat]).filter((p) => p[0]! > 9 && p[1]! < 2);
    const box = front("ave", "lampBox").filter((p) => p[2]! > 0), z = size(box, 2), y = size(box, 1);
    expect(z[0]).toBeCloseTo(0.575, 2);
    expect(z[1] - z[0]).toBeGreaterThan(1.8 * (y[1] - y[0]));
    const ribs = size(front("ave", "ribGap").filter((p) => p[2]! > 0), 2);
    expect(ribs[0]).toBeGreaterThan(0.36);
    expect(ribs[1]).toBeLessThanOrEqual(z[0] + 0.005);
    // the freight engine's band runs through the middle
    expect(front("mercancias", "lampBox").some((p) => Math.abs(p[2]!) < 0.01)).toBe(true);
  });

  it("cuts the windscreen's upper corners and keeps its lower ones", () => {
    for (const livery of LIVERIES) {
      const pane = points(livery, ["glass"]).filter((p) => p[0]! > 8.9 && Math.abs(p[2]!) < 1.2);
      const y = size(pane, 1), wide = (v: number) => size(pane.filter((p) => Math.abs(p[1]! - v) < 0.01), 2)[1];
      expect(wide(y[0])).toBeGreaterThan(1.05);
      expect(wide(y[0]) - wide(y[1])).toBeGreaterThan(0.07);
    }
  });

  it("puts the cab's side window right ahead of the door, its rear edge upright", () => {
    const pane = points("ave", ["glass"]).filter((p) => p[0]! > 7 && p[2]! > W && p[2]! < W + 0.02), x = size(pane, 0), y = size(pane, 1);
    expect(x[0]).toBeGreaterThan(7.58);
    expect(x[0]).toBeLessThan(8.0);
    expect(x[1]).toBeLessThan(8.62);
    const rear = pane.filter((p) => p[0]! < x[0] + 0.001);
    const r = size(rear, 1);
    expect(r[1] - r[0]).toBeGreaterThan(0.8 * (y[1] - y[0]));
  });

  it("opens the buffer beam between two big housings under a dark recess", () => {
    for (const livery of LIVERIES) {
      const plate = points(livery, ["bufferHead"]).filter((p) => p[0]! > 0 && p[2]! > 0), z = size(plate, 2), y = size(plate, 1);
      expect(z[1] - z[0]).toBeGreaterThan(0.8);
      expect(y[1] - y[0]).toBeGreaterThan(0.4);
      // between the housings the beam stands well back from the plates
      const beam = points(livery, ["beam", "beamEdge"]).filter((p) => p[0]! > 0 && Math.abs(p[2]!) < 0.5);
      expect(size(beam, 0)[1]).toBeLessThan(HALF - 0.4);
      expect(size(points(livery, ["recess"]).filter((p) => p[0]! > 9.2 && p[1]! > 1.3), 1)[1]).toBeCloseTo(FOOT, 5);
    }
  });

  it("hangs its axles and body on coil springs outside the wheels", () => {
    const big = points("ave", ["springPale"]).filter((p) => p[2]! > 0), y = size(big, 1);
    expect(size(big, 2)[0]).toBeGreaterThan(0.85);
    expect(y[1] - y[0]).toBeGreaterThan(0.45);
    // beside every axle one spring on either side
    for (const axle of [-6.75, -3.75, 3.75, 6.75])
      for (const k of [-0.445, 0.445]) expect(points("ave", ["spring"]).some((p) => Math.abs(p[0]! - axle - k) < 0.02 && p[2]! > 1)).toBe(true);
  });

  it("raises the rear pantograph alone and lies clean, near and far", () => {
    for (const livery of LIVERIES) {
      expect(findCoplanarOverlaps(glbs[livery]! as never)).toEqual([]);
      const low = renfe252Lod({ livery });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low.toGlb("lod") as never)).toEqual([]);
      const high = points(livery, ["carbon"]).filter((p) => p[1]! > 5.5);
      expect(size(high, 0)[1]).toBeLessThan(0);
    }
  });
});
