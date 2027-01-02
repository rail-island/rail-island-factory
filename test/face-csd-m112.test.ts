// What makes the CSD M 112.0 recognisable (docs/models/recognisable-steam.md), and its own link motion.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csdM112Spec, linkMotion, M112_NUMBER } from "../generator/csdM112";
import { toGlb } from "../generator/generate";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csdM112, csdM112Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";
import { expectEmittersOnMouths } from "./emitterCheck";

type Range = [number, number];
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD M 112.0", () => {
  const model = csdM112();
  const glb = toGlb("proc-vehicle-csd-m112", model);
  const tris = readTriangles(glb);
  const H = 4.2;
  /** Triangles of a material wholly inside a box of source metres: x behind the front buffers, y, z. */
  const on = (mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
    tris.filter((t) => t.material === mat && t.p.every((q) => H - q[0] >= x[0] && H - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
  const box = (t: typeof tris) => { const { min, max } = triBounds(t); return { x0: H - max[0], x1: H - min[0], y0: min[1], y1: max[1], z0: min[2], z1: max[2] }; };

  it("keeps its length and stays within 16,000 triangles", () => {
    const b = box(tris);
    expect(b.x0).toBeCloseTo(0, 3);
    expect(b.x1).toBeCloseTo(8.4, 3);
    expect(b.z0 + b.z1).toBeCloseTo(0, 6);
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(model.exteriorTriangleCount()).toBeGreaterThan(14_000);
    expect(csdM112Lod().triangleCount()).toBeLessThanOrEqual(100);
  });

  it("smokes from one thin tall chimney ahead of a tall bell dome", () => {
    const chimney = box(on("smokebox", [0.8, 1.35], [2.43, 4]));
    expect(chimney.y1).toBeCloseTo(3.84, 2);
    expect(chimney.z1 - chimney.z0).toBeCloseTo(0.4, 1);
    const dome = box(on("paint", [2.05, 2.95], [2.2, 3.12], [-0.4, 0.4]));
    expect(dome.y1).toBeCloseTo(3.09, 2);
    expect(dome.x1 - dome.x0).toBeGreaterThan(0.65);
    // the drawing's second stack is in no photograph
    expect(tris.filter((t) => t.p.some((q) => H - q[0] > 1.35 && H - q[0] < 2.0 && q[1] > 2.45))).toEqual([]);
    expectEmittersOnMouths(model.emitters(), model.positions(), "csd-m112");
    expect(model.emitters().length).toBe(1);
  });

  it("opens the cab over a low side and boards the van", () => {
    for (const s of [-1, 1]) {
      const z = side(s, [1.02, 1.13]);
      // nothing but the two rounded corners and the controls between waist and header
      expect(on("paint", [3.75, 4.75], [2.15, 2.74], z)).toEqual([]);
      expect(box(on("wood", [3.1, 4.5], [2.0, 2.2], side(s, [1, 1.13]))).y1).toBeCloseTo(2.14, 2);
      expect(on("groove", [5, 8], [1.1, 3.1], side(s, [1.07, 1.09])).length).toBeGreaterThanOrEqual(36);
      const door = box(on("frameGreen", [5.9, 7.1], [1.0, 3], side(s, [1.12, 1.18])));
      expect(door.x1 - door.x0).toBeCloseTo(1.06, 1);
      expect(on("plateText", [3.4, 4.2], [1.3, 1.56], side(s, [1.1, 1.13])).length).toBeGreaterThan(20);
    }
    expect(M112_NUMBER).toBe("M 112.001");
    expect(on("glass", [3.1, 3.2], [2.2, 2.8]).length).toBeGreaterThanOrEqual(4);
    expect(on("glass", [7.9, 8], [2.1, 2.8]).length).toBeGreaterThanOrEqual(4);
  });

  it("carries one roof over cab and van, past the sides and the rear wall, darker below", () => {
    const roof = box(on("roof", [2.9, 8.4], [3, 3.5]));
    expect(roof.x0).toBeCloseTo(3.06, 2);
    expect(roof.x1).toBeCloseTo(8.18, 2);
    expect(roof.z1).toBeCloseTo(1.24, 2);
    const wall = box(on("coach", [7.9, 8.1], [1, 3.4]));
    expect(roof.x1 - wall.x1).toBeCloseTo(0.2, 1);
    expect(roof.z1 - 1.1).toBeGreaterThan(0.11);
    const under = on("ceiling", [2.9, 8.4], [3, 3.5]);
    expect(box(under).x1).toBeCloseTo(8.18, 2);
    expect(box(under).z1).toBeCloseTo(1.24, 2);
  });

  it("carries lamps, buffers and a number on both beams, footboards along the van only", () => {
    for (const s of [-1, 1]) {
      for (const x of [[0.4, 0.7], [7.9, 8.3]] as Range[]) {
        expect(on("lampHead", x, [1.2, 1.5], side(s, [0.6, 1.1])).length).toBeGreaterThan(4);
        expect(on("lampTail", x, [1.15, 1.25], side(s, [0.6, 1.1])).length).toBeGreaterThan(4);
      }
      const boards = on("wood", [4, 8.4], [0.4, 0.95], side(s, [1.05, 1.5]));
      expect(box(boards).x0).toBeCloseTo(4.44, 2);
      expect(s > 0 ? box(boards).z1 : -box(boards).z0).toBeCloseTo(1.46, 2);
    }
    expect(on("letter", [0.6, 0.66], [0.9, 1.1]).length).toBeGreaterThan(10);
    expect(on("letter", [7.79, 7.85], [0.9, 1.1]).length).toBeGreaterThan(10);
  });

  it("stands on two 1,015 mm wheelsets 3.8 m apart", () => {
    for (const x of [2.25, 6.05]) for (const s of [-1, 1]) {
      const tyre = box(on("tyre", [x - 0.52, x + 0.52], [-0.01, 1.1], side(s, [0.6, 0.9])));
      expect((tyre.x0 + tyre.x1) / 2).toBeCloseTo(x, 3);
      expect(tyre.y0).toBeCloseTo(0, 3);
      expect(tyre.y1).toBeGreaterThan(0.99);
      // a flat under the tread over the railhead
      const low = on("tyre", [x - 0.52, x + 0.52], [-0.01, 0.005], side(s, [0.6, 0.9]));
      expect(low.length).toBe(2);
    }
  });

  it("keeps every length of its link motion through a turn", () => {
    const axle: [number, number] = [H - 2.25, 0.5];
    const phis = Array.from({ length: 49 }, (_, i) => 2.44 - (i * Math.PI * 2) / 48);
    for (const s of [-1, 1]) {
      const parts = new Map(linkMotion(s, axle, phis).map((p) => [p.name, p]));
      const link = parts.get("link")!;
      const end = (k: number, v: number): [number, number] => [link.at[k]![0] - Math.sin(link.turn![k]!) * v, link.at[k]![1] + Math.cos(link.turn![k]!) * v];
      const d = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const travel = (v: number[]) => Math.max(...v) - Math.min(...v);
      for (const [name, v] of [["eccentric-rod-fore", 0.11], ["eccentric-rod-back", -0.11]] as const) {
        const rod = parts.get(name)!;
        for (let k = 0; k < phis.length; k++) {
          expect(d(rod.at[k]!, axle)).toBeCloseTo(0.05, 9);
          expect(d(rod.at[k]!, end(k, v))).toBeCloseTo(d(rod.at[0]!, end(0, v)), 7);
        }
      }
      const valve = parts.get("valve-rod")!;
      const spindle = parts.get("valve-spindle")!;
      for (let k = 0; k < phis.length; k++) {
        expect(d(link.at[k]!, parts.get("link-hanger")!.at[k]!)).toBeCloseTo(0.3, 7);
        expect(d(valve.at[k]!, spindle.at[k]!)).toBeCloseTo(d(valve.at[0]!, spindle.at[0]!), 7);
        expect(spindle.at[k]![1]).toBe(spindle.at[0]![1]);
      }
      expect(travel(spindle.at.map((p) => p[0]))).toBeGreaterThan(0.04);
      expect(travel(spindle.at.map((p) => p[0]))).toBeLessThan(0.12);
      // the cycle closes
      for (const p of parts.values()) {
        expect(d(p.at[0]!, p.at[48]!)).toBeLessThan(1e-7);
        if (p.turn) expect(p.turn[48]!).toBeCloseTo(p.turn[0]!, 7);
      }
    }
  });

  it("is closed and free of flicker, at rest and turning", () => {
    for (const k of [0, 9, 21, 33, 45]) {
      const posed = poseGlb(glb, k);
      expect(k).toBeLessThan(sampleCount(glb));
      expect(findCoplanarOverlaps(posed)).toEqual([]);
      const p = readTriangles(posed).map((t) => t.p);
      const seen = ([[0, 0.3, 1], [0, 0.3, -1], [1, 0.3, 0.4], [-1, 0.3, -0.4]] as V3[]).flatMap((dir) => insideSeen(p, dir, 0.05));
      expect(seen.length, JSON.stringify(seen.slice(0, 4))).toBeLessThanOrEqual(2);
    }
    expect(findCoplanarOverlaps(toGlb("proc-vehicle-csd-m112", csdM112Lod()))).toEqual([]);
    expect(csdM112Spec().heads).toEqual([0, 8.4]);
  });
});
