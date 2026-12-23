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
    // the flag hangs clear of the bulwark, the after deck's benches and the awning
    expect(flag.u[0]).toBeGreaterThan(0);
    expect(flag.u[1]).toBeLessThan(3.7);
    expect(flag.y[0]).toBeGreaterThan(4.55);
  });

  it("keeps her 63.5 m over all, flag and staffs included, in both levels of detail", () => {
    const low = parseGlb(toGlb("lod", shipSwissPaddleLod()));
    for (const tris of [TRIS, collectTriangles(low.json, low.bin)]) {
      const x = tris.flatMap((t) => t.p.map((p) => p[0]));
      expect(Math.min(...x)).toBeCloseTo(-31.75, 3);
      expect(Math.max(...x)).toBeCloseTo(31.75, 3);
    }
  });

  it("rails every open deck edge and edges the decks in red, on both sides", () => {
    /** Whether a material spans u at a height, near a half-width on one side. */
    const spans = (mat: string, u: number, y: Range, z: Range, side: number): boolean => TRIS.some((t) => {
      if (t.material !== mat) return false;
      const us = t.p.map((p) => p[0] + 31.75);
      const c = centre(t);
      return Math.min(...us) <= u && Math.max(...us) >= u && t.p.every((p) => within(p[1], y)) && within(c[2] * side, z);
    });
    // stretches of deck edge: from, to, the deck's height, the half-widths the rail keeps to
    const decks: ReadonlyArray<readonly [string, number, number, Range, Range]> = [
      ["after promenade", 6, 19, [5.65, 5.8], [2, 4.6]],
      ["promenade by the house door", 27.5, 29.5, [5.65, 5.8], [4.3, 4.6]],
      ["foredeck", 46, 57, [5.75, 6.3], [1, 4.5]],
      ["paddle box roof", 39, 44.2, [5.78, 5.78], [6.4, 7.6]],
      ["bridge deck", 41, 44.8, [8.25, 8.25], [1.9, 4]],
    ];
    for (const [name, from, to, deck, z] of decks) {
      for (let u = from; u <= to; u += 0.5) for (const side of [1, -1]) {
        for (const h of [0.43, 0.7, 0.95]) expect(spans("white", u, [deck[0] + h - 0.06, deck[1] + h + 0.08], z, side), `${name} rail at ${u}, ${h} m up, side ${side}`).toBe(true);
      }
    }
    for (let u = 5; u <= 57; u += 0.5) for (const side of [1, -1]) expect(spans("edge", u, [5.55, 6.3], [0.9, 4.7], side), `deck edge at ${u}, side ${side}`).toBe(true);
    for (let u = 30.5; u <= 44; u += 0.5) for (const side of [1, -1]) expect(spans("edge", u, [5.6, 5.8], [7, 7.7], side), `paddle box edge at ${u}, side ${side}`).toBe(true);
  });
});
