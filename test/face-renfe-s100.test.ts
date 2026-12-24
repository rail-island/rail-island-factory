// What tells the AVE S-100 (docs/models/spain-trains.md; generator/esS100Nose.ts, esS100Car.ts): the
// upright coupler cover and high bonnet, the deep lamp glasses tapering outward beside the punched
// panel, the small quarter pane at the canopy's corner, the crew door without a window.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-renfe-s100";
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

describe.each(["ave", "avlo"])("the S-100's power car in %s", (livery) => {
  const { points, top } = unit({ unit: "endCar", livery });

  it("has a tall blunt nose with a high bonnet", () => {
    // photographs: 1.5 m high 0.3 m behind the tip, 2.1 m at 1.4 m, the visor's head 2.66 m at 2.45 m
    expect(top(0.32, 0.1)).toBeGreaterThan(1.42);
    expect(top(1.4, 0.1)).toBeGreaterThan(2.0);
    expect(top(2.45, 0.1)).toBeGreaterThan(2.6);
    // the cover stands nearly upright and full to its corners
    const cover = points("faceBase").filter((p) => p[1] > 0.95 && p[1] < 1.3 && Math.abs(p[2]) < 0.6);
    expect(span(cover, 0)[1]).toBeLessThan(0.35);
  });

  it("sets each lamp glass deep, short and tapering outward, with a large round lamp", () => {
    const glass = points("lampBowl").filter((p) => p[2] > 0), [y0, y1] = span(glass, 1), [z0, z1] = span(glass, 2);
    expect(y1 - y0).toBeGreaterThan(0.25);
    expect((z1 - z0) / (y1 - y0)).toBeLessThan(3.3);
    expect(z0).toBeGreaterThan(0.18);
    // never round the corner and back along the side
    expect(span(glass, 0)[1]).toBeLessThan(1.35);
    // the inner end the full height, the outer tip less than half of it
    const tip = glass.filter((p) => p[2] > z1 - 0.05);
    expect(span(tip, 1)[1] - span(tip, 1)[0]).toBeLessThan((y1 - y0) / 2);
    const lamp = points("lampHead").filter((p) => p[2] > 0.3 && p[1] < 2);
    expect(span(lamp, 1)[1] - span(lamp, 1)[0]).toBeGreaterThan(0.14);
  });

  it("punches four rows of six holes in the panel between them", () => {
    const holes = points("slot").filter((p) => Math.abs(p[2]) < 0.19 && p[1] > 1.56 && p[1] < 1.84 && p[0] < 1);
    expect(new Set(holes.map((p) => Math.round((p[1] - 1.612) / 0.061))).size).toBe(4);
  });

  it("keeps the side pane a small quarter light and the crew door plain", () => {
    const side = points("cabGlass").filter((p) => p[2] > 1.06);
    const [d0, d1] = span(side, 0), [y0, y1] = span(side, 1);
    expect(d1 - d0).toBeLessThan(0.85);
    expect(y1 - y0).toBeLessThan(0.6);
    // no other glass anywhere on the power car's sides
    expect(span(points("cabGlass"), 0)[1]).toBeLessThan(3.9);
    expect(points("glass")).toHaveLength(0);
  });
});

it.each([{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "3" }, { unit: "train", cars: "4", livery: "avlo" }])("the S-100 has no overlapping faces: %o", (params) => {
  expect(findCoplanarOverlaps(designGlb(ID, params as Record<string, string>))).toEqual([]);
});
