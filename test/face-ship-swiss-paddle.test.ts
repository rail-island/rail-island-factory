// The Swiss lake paddle steamer (generator/stadtLuzern.ts) as the photographs of the Stadt Luzern
// show her: the shaft ahead of amidships with the half-round window over it, the raked funnel
// behind it, the bulwark flush with the paddle boxes, the gilded bow, the red benches and the flag.

import { describe, expect, it } from "vitest";
import { shipSwissPaddle, shipSwissPaddleLod } from "../generator/worldShipsPassenger";
import { designGlb, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const { json, bin } = parseGlb(designGlb("proc-vehicle-ship-swiss-paddle"));
const TRIS = collectTriangles(json, bin);

type Range = readonly [number, number];
/** A triangle's centre as (metres from the stern, height, side). */
const centre = (t: Tri): [number, number, number] => [
  (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3 + 31.75, (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3, (t.p[0][2] + t.p[1][2] + t.p[2][2]) / 3,
];
const within = (v: number, r: Range): boolean => v >= r[0] && v <= r[1];
/** The box round the corners of a material's triangles whose centres lie in a range of u, y and z. */
function box(mat: string, u: Range, y: Range, z: Range): { n: number; u: Range; y: Range; z: Range } {
  const hit = TRIS.filter((t) => t.material === mat).filter((t) => { const c = centre(t); return within(c[0], u) && within(c[1], y) && within(c[2], z); });
  const axis = (k: number, d: number): Range => {
    const v = hit.flatMap((t) => t.p.map((p) => p[k]! + d));
    return [Math.min(...v), Math.max(...v)];
  };
  return { n: hit.length, u: axis(0, 31.75), y: axis(1, 0), z: axis(2, 0) };
}

describe("the Swiss lake paddle steamer's looks", () => {
  it("stands inside a ship's budget, with a distant model that keeps the funnel", () => {
    const n = shipSwissPaddle().triangleCount();
    expect(n).toBeGreaterThan(10_000);
    expect(n).toBeLessThanOrEqual(15_000);
    const low = shipSwissPaddleLod();
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    const g = parseGlb(toGlb("lod", low));
    expect(Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p.map((p) => p[1])))).toBeGreaterThan(14.5);
  });

  it("sets the half-round window over the shaft, between two pairs of tall windows a side", () => {
    for (const side of [[7.3, 7.8], [-7.8, -7.3]] as const) {
      const arch = box("glass", [35, 39], [4, 5.4], side);
      expect((arch.u[0] + arch.u[1]) / 2).toBeCloseTo(37, 1);
      expect(arch.u[1] - arch.u[0]).toBeGreaterThan(2.7);
      expect(box("glass", [30, 34], [4, 5.4], side).n).toBe(8);
      expect(box("glass", [40, 43], [4, 5.4], side).n).toBe(8);
      // the gold stars either side of the place of the name
      expect(box("gold", [33, 35], [3, 4], side).n).toBe(10);
      expect(box("gold", [39, 41], [3, 4], side).n).toBe(10);
    }
  });

  it("runs the bulwark round the whole hull, flush with the paddle boxes", () => {
    expect(box("house", [30, 44], [3, 4], [7, 8]).z[1]).toBeCloseTo(7.6, 1);
    expect(box("house", [57.5, 63.5], [4, 5.6], [0, 3]).u[1]).toBeCloseTo(63.5, 1);
  });

  it("rakes the funnel aft with a slanted top", () => {
    const top = box("black", [28, 33.5], [13.2, 15.2], [-0.8, 0.8]);
    const foot = box("house", [29.5, 33.5], [8.3, 10.6], [-0.87, 0.87]);
    expect(top.y[1]).toBeCloseTo(15.05, 1);
    expect((foot.u[0] + foot.u[1]) / 2 - (top.u[0] + top.u[1]) / 2).toBeGreaterThan(0.3);
    expect(top.u[1] - top.u[0]).toBeGreaterThan(2);
  });

  it("gilds the bow, benches the promenade in red and flies the Swiss flag astern", () => {
    for (const side of [[0, 3], [-3, 0]] as const) expect(box("gold", [59, 63.5], [4, 5.6], side).n).toBeGreaterThan(80);
    expect(box("bench", [45, 58], [6, 7.6], [-5, 5]).n).toBeGreaterThan(100);
    const flag = box("flag", [-6, 1], [4, 10], [-1, 1]);
    expect(flag.y[1] - flag.y[0]).toBeGreaterThan(3);
    expect(flag.u[1]).toBeLessThan(0);
  });
});
