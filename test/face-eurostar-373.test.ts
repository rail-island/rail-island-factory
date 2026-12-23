// What tells the Eurostar e300 (docs/models/uk-trains.md; generator/eurostar373Nose.ts, eurostar373Car.ts):
// the short, tall nose with its bulging coupler hatch over a recess and the plough, the lamps well
// above the hatch, the small windscreen inside the dark cap, the paint of each scheme.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-eurostar-373";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A unit's points by material as [d behind the front, height, side], and its highest skin over a place. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = span(tris.flatMap((t) => [...t.p]), 0)[1];
  const points = (...mats: string[]): P[] => tris.filter((t) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  const top = (d: number, z: number): number => {
    let y = -Infinity;
    for (const t of tris) {
      const [a, b, c] = t.p, x = front - d, det = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / det, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) y = Math.max(y, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
    }
    return y;
  };
  return { points, top };
}

describe.each(["eurostar", "eurostar2011"])("the Eurostar's power car in %s", (livery) => {
  const { points, top } = unit({ livery });

  it("has a short, tall nose, not a flat duckbill", () => {
    // photographs: 1.48 m high 0.42 m behind the tip, 2.4 m at the visor's foot, 3.6 m at the roof lamp
    expect(top(0.42, 0.1)).toBeGreaterThan(1.42);
    expect(top(1.3, 0.1)).toBeCloseTo(2.08, 1);
    expect(top(3.7, 0.5)).toBeGreaterThan(3.45);
  });

  it("bulges its coupler hatch over a recess and the plough", () => {
    const skin = points("faceBase"), at = (y0: number, y1: number): number => Math.min(...skin.filter((p) => p[1] >= y0 && p[1] <= y1).map((p) => p[0]));
    // the hatch stands well ahead of the recess under it, and is over half a metre deep
    expect(at(0.62, 0.66) - at(0.9, 1.1)).toBeGreaterThan(0.35);
    const near = skin.filter((p) => p[0] < 0.3);
    expect(span(near, 1)[1] - span(near, 1)[0]).toBeGreaterThan(0.55);
    // the plough's foot reaches forward again, near the rails
    const plough = points("plough");
    expect(span(plough, 1)[0]).toBeLessThan(0.25);
    expect(plough.filter((p) => p[1] < 0.3).reduce((d, p) => Math.min(d, p[0]), 9)).toBeLessThan(0.4);
  });

  it("carries tall glazed lamps above the hatch, not strips at its lip", () => {
    const [y0, y1] = span(points("lampBowl"), 1);
    expect(y0).toBeGreaterThan(1.5);
    expect(y1 - y0).toBeGreaterThan(0.24);
    expect(span(points("lampBowl"), 0)[1]).toBeGreaterThan(1.2);
  });

  it("sets a small windscreen inside the dark cap", () => {
    const pane = points("cabGlass"), cap = points("canopy");
    const [z0, z1] = span(pane, 2);
    expect(z1 - z0).toBeLessThan(1.3);
    expect(span(cap, 2)[1] - z1).toBeGreaterThan(0.5);
    expect(span(cap, 0)[0]).toBeLessThan(span(pane, 0)[0]);
    expect(span(cap, 0)[1]).toBeGreaterThan(span(pane, 0)[1] + 1);
  });

  it("stands its crew door without a window behind the porthole", () => {
    expect(points("glass").filter((p) => p[0] < 8)).toHaveLength(0);
    expect(span(points("cabPane"), 0)[1]).toBeLessThan(4.8);
  });
});

describe("the Eurostar's paint", () => {
  it("covers the original's face in yellow from under the lamps, and no cantrail band along the cars", () => {
    const yellow = unit({ livery: "eurostar" }).points("noseYellow");
    expect(span(yellow, 1)[0]).toBeLessThan(1.56);
    expect(span(yellow, 0)[1]).toBeLessThan(6.1);
    // the yellow foot is a narrow band
    const foot = span(unit({ livery: "eurostar", unit: "middleCar" }).points("lowYellow"), 1);
    expect(foot[1] - foot[0]).toBeLessThan(0.3);
    expect(foot[1]).toBeLessThan(1.4);
  });
  it("keeps the 2011 nose grey round and under the lamps", () => {
    const front = unit({ livery: "eurostar2011" }).points("noseYellow").filter((p) => p[0] < 1.5);
    expect(span(front, 1)[0]).toBeGreaterThan(1.85);
  });
});
