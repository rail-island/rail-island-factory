// What tells the CD 812 / 912 Esmeralda: the deep screen down to the silver lamp mask, the white sweeping up round the
// corner, the remote-control socket and the step recessed in the front corners, the skirts only beside the doors with
// the springs and the bulged covers in the open, and the trailer's single cab, tall narrow windows and low middle
// (docs/models/czech-dmus.md; measured on 812 613-8 and 912 001-5).

import { describe, expect, it } from "vitest";
import { cd812, cd812Lod } from "../generator/dmu812";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const TIP = 14.47 / 2 - 0.4335;
const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const span = (v: number[]): [number, number] => [Math.min(...v), Math.max(...v)];
/** The paints met on side s at (x, y), outermost first. */
function paintAt(ts: Tri[], s: number, x: number, y: number): string | undefined {
  let best = -Infinity, mat: string | undefined;
  for (const t of ts) {
    const [a, b, c] = t.p;
    const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const z = s * (a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
    if (z > best) [best, mat] = [z, t.material];
  }
  return mat;
}

const motor = tris(cd812());
const trailer = tris(cd812({ unit: "drivingTrailer" }));
const ends = [["812 front", motor, 1], ["812 rear", motor, -1], ["912 front", trailer, 1]] as const;

describe("the Esmeralda's cab end", () => {
  it.each(ends)("%s: the screen runs from the mask to the cap, wider at its raked head", (_n, ts, e) => {
    const pane = points(ts, "glass").filter((p) => e * p[0]! > TIP - 0.4 && Math.abs(p[2]!) < 1.22);
    const [foot, head] = span(pane.map((p) => p[1]!));
    expect(foot).toBeLessThan(2.08);
    expect(head).toBeGreaterThan(3.05);
    const near = (y: number) => pane.filter((p) => Math.abs(p[1]! - y) < 0.1);
    expect(Math.max(...near(foot).map((p) => p[2]!))).toBeGreaterThan(1.03);
    expect(Math.max(...near(head).map((p) => p[2]!))).toBeGreaterThan(1.13);
    expect(Math.max(...near(foot).map((p) => e * p[0]!)) - Math.max(...near(head).map((p) => e * p[0]!))).toBeGreaterThan(0.17);
    const silver = points(ts, "silver").filter((p) => e * p[0]! > 5).map((p) => p[1]!);
    expect(Math.min(...silver)).toBeLessThan(1.42);
    expect(silver.some((y) => y > 2.0 && y < 2.03)).toBe(true);
    expect(silver.some((y) => y > 3.3)).toBe(true);
  });
  it.each(ends)("%s: the white sweeps from the door's sill line down round the corner", (_n, ts, e) => {
    for (const s of [1, -1]) {
      const at = (d: number, y: number) => paintAt(ts, s, e * (TIP - d), y);
      expect(at(1.2, 1.78)).toBe("white");
      expect(at(0.3, 1.78)).toBe("green");
      expect(at(0.3, 1.4)).toBe("white");
      expect(at(0.1, 1.38)).toBe("green");
    }
  });
  it.each(ends)("%s: four lamps in the mask, the upper two with a red half, one over the screen", (_n, ts, e) => {
    const white = points(ts, "lampWhite").filter((p) => e * p[0]! > TIP - 0.5);
    for (const [lat, y] of [[0.88, 1.83], [-0.88, 1.83], [0.85, 1.57], [-0.85, 1.57], [0, 3.235]] as const) expect(white.some((p) => Math.hypot(p[2]! - lat, p[1]! - y) < 0.11)).toBe(true);
    const red = points(ts, "lampTail").filter((p) => e * p[0]! > 0);
    expect(span(red.map((p) => p[2]!))[0]).toBeLessThan(-0.85);
    expect(span(red.map((p) => p[2]!))[1]).toBeGreaterThan(0.85);
  });
  it("sinks the remote-control socket into the viewer's left corner alone: two red caps on the 812, a grey lid on the 912", () => {
    for (const e of [1, -1]) {
      const caps = points(motor, "socketRed").filter((p) => e * p[0]! > 0);
      expect(caps.length).toBeGreaterThan(0);
      expect(caps.every((p) => e * p[2]! > 1.0 && p[1]! > 0.75 && p[1]! < 0.96)).toBe(true);
    }
    expect(points(trailer, "socketRed")).toEqual([]);
    expect(points(trailer, "lidGrey").every((p) => p[2]! > 1.0 && p[0]! > 6)).toBe(true);
  });
  it("sets the front panel back between the cheeks and sweeps the lower edge up to the door", () => {
    const panel = points(motor, "skirtGrey").filter((p) => p[0]! > 6 && Math.abs(p[2]!) < 1.0);
    expect(Math.max(...panel.filter((p) => p[1]! > 1.0).map((p) => p[0]!))).toBeLessThan(TIP - 0.15);
    expect(Math.min(...points(motor, "apronYellow").filter((p) => p[1]! < 0.3).map((p) => p[1]!))).toBeLessThan(0.2);
    const skin = points(motor, "skirtGrey").filter((p) => p[0]! > 5.52 && p[2]! > 1.495);
    const lowest = (d0: number, d1: number) => Math.min(...skin.filter((p) => TIP - p[0]! > d0 && TIP - p[0]! < d1).map((p) => p[1]!));
    expect(lowest(0.35, 0.55)).toBeLessThan(0.5);
    expect(lowest(0.9, 1.29)).toBeGreaterThan(0.5);
  });
  it("carries the gutter on over the cab side window as a strip standing out of the side", () => {
    for (const ts of [motor, trailer]) for (const s of [1, -1]) {
      const g = points(ts, "gutter").filter((p) => p[0]! > 5.6 && p[2]! * s > 0);
      expect(Math.max(...g.map((p) => p[0]!))).toBeGreaterThan(TIP - 0.45);
      expect(Math.max(...g.map((p) => p[2]! * s))).toBeCloseTo(1.53, 2);
    }
  });
});

describe("the Esmeralda's sides", () => {
  it("812: the running gear stands open between the skirts and the bulged covers", () => {
    for (const s of [1, -1]) {
      for (const x of [-4.1, -3.3, -2.7, 2.7, 3.3, 4.1]) expect(["skirtGrey", "white"], `x ${x}`).not.toContain(paintAt(motor, s, x, 0.7));
      for (const x of [-4.6, 4.6]) expect(paintAt(motor, s, x, 0.7), `x ${x}`).toBe("skirtGrey");
      const cover = points(motor, "skirtGrey").filter((p) => Math.abs(p[0]!) < 2.6 && p[2]! * s > 0);
      expect(Math.max(...cover.map((p) => p[2]! * s))).toBeGreaterThan(1.52);
      expect(Math.min(...cover.map((p) => p[1]!))).toBeCloseTo(0.45, 2);
      for (const e of [1, -1]) expect(points(motor, "coil").some((p) => e * p[0]! > 3.5 && p[2]! * s > 1)).toBe(true);
    }
  });
  it("912: a tall narrow window before the cab, one beside the double door on the right, low ones between", () => {
    for (const s of [1, -1]) {
      expect(paintAt(trailer, s, 4.94, 2.3)).toBe("glass");
      expect(paintAt(trailer, s, 4.5, 2.3)).toBe("green");
      expect(paintAt(trailer, s, 2.1, 1.7)).toBe("glass");
      expect(paintAt(trailer, s, -2.0, 1.7)).toBe("glass");
      expect(paintAt(trailer, s, 1.6, 1.7)).toBe(s > 0 ? "white" : "glass");
    }
  });
  it("912: one cab; the other end is the coupled end, without mask or cap, and the roof is bare", () => {
    expect(points(trailer, "silver").every((p) => p[0]! > 5)).toBe(true);
    expect(points(trailer, "lampRed").some((p) => p[0]! < -6.5)).toBe(true);
    expect(Math.max(...trailer.flatMap((t) => t.p.map((p) => p[1])))).toBeLessThan(3.45);
  });
});

it.each(["motorCar", "drivingTrailer"])("%s keeps its budgets and has no flickering faces", (unit) => {
  const m = cd812({ unit });
  expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
  expect(cd812Lod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
  expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
  expect(findCoplanarOverlaps(cd812Lod({ unit }).toGlb("t"))).toEqual([]);
});
