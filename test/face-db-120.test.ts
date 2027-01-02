// What makes the DB class 120 look like its photographs (generator/deBr120*.ts): faults the model once had.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { db120 } from "../generator/deBr120";
import { CHAMFER_FIELDS, HEADLAMP, SCREEN, TOP_LAMP } from "../generator/deBr120Body";
import { BROW, CROWN, SLOPE, noseX } from "../generator/deBr120Skin";
import { PIVOT, SPRINGS } from "../generator/deBr120Under";

const LIVERIES = ["orientRed", "trafficRed"];
const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(db120({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], ...mats: string[]) => ts.filter((t) => mats.includes(t.material!)).flatMap((t) => t.p);
const max = (v: number[]): number => v.reduce((a, b) => Math.max(a, b), -Infinity), min = (v: number[]): number => v.reduce((a, b) => Math.min(a, b), Infinity);

describe("the DB class 120", () => {
  const all = new Map(LIVERIES.map((l) => [l, tris(l)] as const));

  it("rolls the face into the roof within a hand's breadth and no part of the roof stands over the windscreens", () => {
    expect(noseX(SCREEN.y[1]) - BROW[0]).toBeGreaterThan(0);
    expect(noseX(SCREEN.y[1]) - BROW[0]).toBeLessThan(0.25);
    for (const ts of all.values()) {
      // from the brow straight up to the crown: no dome over the cab
      for (const p of points(ts, "roof").filter((q) => q[0]! > SLOPE)) expect(p[1]!).toBeLessThan(CROWN - ((CROWN - BROW[1]) * (p[0]! - SLOPE)) / (BROW[0] - SLOPE) + 0.005);
      const pane = max(points(ts, "glass").filter((p) => p[1]! > 3.3 && Math.abs(p[2]!) < 0.6).map((p) => p[0]!));
      expect(max(points(ts, "body", "roof").filter((p) => p[1]! > SCREEN.y[1]).map((p) => p[0]!))).toBeLessThan(pane + 0.06);
    }
  });

  it("carries every lamp in a round bezel that stands proud of its glass and of the face", () => {
    for (const ts of all.values())
      for (const [lat, y, ring] of [[0, TOP_LAMP.y, TOP_LAMP.ring], [HEADLAMP.lat, HEADLAMP.y, HEADLAMP.ring], [-HEADLAMP.lat, HEADLAMP.y, HEADLAMP.ring]] as const) {
        const near = (mat: string) => points(ts, mat).filter((p) => p[0]! > 8 && Math.hypot(p[2]! - lat, p[1]! - y) < 0.2), rim = near("bezel"), lens = near("lampHead");
        expect(max(rim.map((p) => p[1]!)) - min(rim.map((p) => p[1]!))).toBeGreaterThan(2 * ring * 0.9);
        expect(max(rim.map((p) => p[0]!))).toBeGreaterThan(max(lens.map((p) => p[0]!)) + 0.01);
        expect(min(lens.map((p) => p[0]!))).toBeGreaterThan(noseX(y) - 0.12);
      }
  });

  it("leaves the buffer beam open over two separate rail guards", () => {
    for (const ts of all.values())
      for (const e of [1, -1]) {
        const guard = points(ts, "guard").filter((p) => p[0]! * e > 8);
        // nothing of them before the coupling, one on each rail, below the beam
        expect(min(guard.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(0.4);
        for (const s of [1, -1]) expect(guard.some((p) => p[2]! * s > 1)).toBe(true);
        expect(max(guard.map((p) => p[1]!))).toBeLessThan(0.7);
        expect(points(ts, "hose").filter((p) => p[0]! * e > 8).length).toBeGreaterThan(100);
      }
  });

  it("shows three tall coil springs over each bogie's middle on both sides", () => {
    for (const ts of all.values())
      for (const e of [1, -1]) for (const s of [1, -1]) for (const u of SPRINGS.x) {
        const coil = points(ts, "spring").filter((p) => Math.abs(p[0]! - e * PIVOT - u) < SPRINGS.r + 0.005 && p[2]! * s > SPRINGS.z - 0.001);
        expect(max(coil.map((p) => p[1]!)) - min(coil.map((p) => p[1]!))).toBeGreaterThan(0.4);
      }
  });

  it("stands the louvre on the left half of each side as somebody faces it", () => {
    const louvre = CHAMFER_FIELDS.find((f) => f.kind === "louvre")!;
    for (const ts of all.values())
      for (const s of [1, -1]) {
        const x = points(ts, "louvre").filter((p) => p[2]! * s > 0).map((p) => p[0]! * -s);
        expect(min(x)).toBeCloseTo(louvre.x[0], 1);
        expect(max(x)).toBeCloseTo(louvre.x[1], 1);
      }
  });

  it("raises the rear pantograph only", () => {
    for (const ts of all.values()) {
      const top = (e: number) => max(points(ts, "pantograph", "pantographStrip").filter((p) => p[0]! * e > 0).map((p) => p[1]!));
      expect(top(1)).toBeLessThan(4.8);
      expect(max(ts.flatMap((t) => t.p).map((p) => p[1]!))).toBeCloseTo(5.88, 2);
      expect(top(-1)).toBeGreaterThan(5.5);
    }
  });
});
