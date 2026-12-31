// What tells the CD 814 / 914 Regionova: the raked screen under the silver cap, the mask with four lamps, the
// narrow cab side window close to the door, the 814's green hump over its bulged apron and the 914's yellow
// bowl between two green points (docs/models/cd-814.md; measured on 814 060-0 and 914 060-9).

import { describe, expect, it } from "vitest";
import { cd814, cd814Lod } from "../generator/cd814";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const TIP = 6.6765;
const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const span = (v: number[]): [number, number] => [Math.min(...v), Math.max(...v)];

/** The upper edge of a paint on side s near the station x: the highest point its triangles reach there. */
function topAt(ts: Tri[], mat: string, s: number, x: number): number {
  let top = -Infinity;
  for (const t of ts) {
    if (t.material !== mat || t.p[0][2]! * s < 1.4) continue;
    for (let i = 0; i < 3; i++) {
      const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
      if ((a[0]! - x) * (b[0]! - x) > 0 || Math.abs(a[0]! - b[0]!) < 1e-6) continue;
      top = Math.max(top, a[1]! + ((x - a[0]!) / (b[0]! - a[0]!)) * (b[1]! - a[1]!));
    }
  }
  return top;
}

const motor = tris(cd814());
const control = tris(cd814({ unit: "drivingTrailer" }));

describe("the Regionova's cab end", () => {
  it.each([["814", motor], ["914", control]] as const)("%s: the screen is wider at its head and raked, the silver mask and cap under and over it", (_n, ts) => {
    const pane = points(ts, "glass").filter((p) => p[0]! > TIP - 0.4 && Math.abs(p[2]!) < 1.25);
    const [foot, head] = span(pane.map((p) => p[1]!));
    expect(foot).toBeGreaterThan(2.05);
    expect(head).toBeGreaterThan(2.95);
    const wide = (y: number) => Math.max(...pane.filter((p) => Math.abs(p[1]! - y) < 0.12).map((p) => p[2]!));
    expect(wide(head)).toBeGreaterThan(wide(foot) + 0.05);
    const x = (y: number) => Math.max(...pane.filter((p) => Math.abs(p[1]! - y) < 0.12).map((p) => p[0]!));
    expect(x(foot) - x(head)).toBeGreaterThan(0.15);
    const silver = points(ts, "silver").map((p) => p[1]!);
    expect(silver.some((y) => y > 1.4 && y < 2.04)).toBe(true);
    expect(silver.some((y) => y > 3.15)).toBe(true);
  });
  it.each([["814", motor], ["914", control]] as const)("%s: the cab side window is narrow and tall with round corners, close behind the corner", (_n, ts) => {
    for (const s of [1, -1]) {
      const w = points(ts, "glass").filter((p) => p[0]! > TIP - 1.05 && p[0]! < TIP - 0.33 && p[2]! * s > 1.38);
      const [x0, x1] = span(w.map((p) => p[0]!));
      const [y0, y1] = span(w.map((p) => p[1]!));
      expect(x1 - x0).toBeLessThan(0.65);
      expect(y1 - y0).toBeGreaterThan(0.72);
      // the rear upper corner is rounded off
      expect(w.some((p) => p[0]! < x0 + 0.02 && p[1]! > y1 - 0.02)).toBe(false);
    }
  });
  it("sets the front panel back under the bumper and sweeps the lower edge up to the door", () => {
    const skin = points(motor, "yellow").filter((p) => p[0]! > TIP - 1.29);
    const low = (d0: number, d1: number) => Math.min(...skin.filter((p) => TIP - p[0]! > d0 && TIP - p[0]! < d1 && Math.abs(p[2]!) > 1.45).map((p) => p[1]!));
    expect(low(0.25, 0.5)).toBeLessThan(0.68);
    expect(low(1.0, 1.28)).toBeGreaterThan(0.76);
    expect(Math.min(...skin.map((p) => p[1]!))).toBeLessThan(0.22);
  });
});

describe("the Regionova's sides", () => {
  it("814: the green rises to one hump behind the middle, on both sides", () => {
    for (const s of [1, -1]) {
      expect(topAt(motor, "green", s, -0.19)).toBeCloseTo(1.965, 1);
      expect(topAt(motor, "green", s, 3.5)).toBeLessThan(1.3);
      expect(topAt(motor, "green", s, -4.2)).toBeLessThan(1.35);
    }
  });
  it("814: the apron bulges past the side between the axles and curves in to its foot", () => {
    for (const s of [1, -1]) {
      const ap = points(motor, "green").filter((p) => p[2]! * s > 0 && p[1]! < 0.94);
      expect(Math.max(...ap.map((p) => p[2]! * s))).toBeGreaterThan(1.52);
      const foot = Math.min(...ap.map((p) => p[1]!));
      expect(foot).toBeLessThan(0.5);
      expect(Math.max(...ap.filter((p) => p[1]! < foot + 0.01).map((p) => p[2]! * s))).toBeLessThan(1.35);
    }
  });
  it("914: the yellow sags between two green points, across the door's leaves", () => {
    for (const s of [1, -1]) {
      expect(topAt(control, "green", s, 4.3)).toBeGreaterThan(1.95);
      expect(topAt(control, "green", s, -4.8)).toBeGreaterThan(1.95);
      expect(topAt(control, "green", s, 1.0)).toBeLessThan(1.15);
      const door = topAt(control, "green", s, 0.3);
      expect(door).toBeGreaterThan(0.95);
      expect(door).toBeLessThan(1.1);
    }
  });
});

describe("the Regionova's cars", () => {
  it.each(["motorCar", "drivingTrailer", "trailer", "train"].flatMap((unit) => ["regionova", "cdBlue"].map((livery) => [unit, livery] as const)))("%s %s keeps its budgets and has no flickering faces", (unit, livery) => {
    const m = cd814({ unit, livery });
    const cars = unit === "train" ? 2 : 1;
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
    expect(cd814Lod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100 * cars);
    expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
  });
});
