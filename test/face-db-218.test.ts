// What makes the DB class 218 look like its photographs (generator/deBr218Body.ts): faults the model once had.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { dbBr218 } from "../generator/deBr218";
import { BAND, BAND_Y, CAB_WINDOW, TOP_LAMP } from "../generator/deBr218Body";

const LIVERIES = ["purpleRed", "orientRed", "trafficRed"];
const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(dbBr218({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);

describe("the DB class 218", () => {
  const all = new Map(LIVERIES.map((l) => [l, tris(l)] as const));

  it("carries the top lamp clear above the windscreens, ahead of the roof behind it", () => {
    for (const ts of all.values()) {
      const lens = points(ts, "lampHead").filter((p) => p[1]! > 3 && p[0]! > 0), glass = points(ts, "glass").filter((p) => p[0]! > 7.3 && Math.abs(p[2]!) < 1);
      expect(Math.max(...lens.map((p) => Math.abs(p[2]!)))).toBeLessThan(0.12);
      expect(Math.min(...lens.map((p) => p[1]!))).toBeGreaterThan(Math.max(...glass.map((p) => p[1]!)) + 0.15);
      // no roof point beside the lamp stands ahead of its glass
      const roof = points(ts, "roof").filter((p) => p[1]! > TOP_LAMP.y - TOP_LAMP.r && p[0]! > 0);
      expect(Math.max(...roof.map((p) => p[0]!))).toBeLessThan(Math.min(...lens.map((p) => p[0]!)) + 0.001);
    }
  });

  it("letters the emblem upright and symmetric on the face, over a number wider than half a metre", () => {
    for (const [l, mat] of [["purpleRed", "cream"], ["orientRed", "white"]] as const) {
      const mark = points(all.get(l)!, mat).filter((p) => p[0]! > 7.6 && p[1]! > 2.17 && p[1]! < 2.55);
      const z = mark.map((p) => p[2]!), y = mark.map((p) => p[1]!);
      expect(Math.max(...z) + Math.min(...z)).toBeCloseTo(0, 2);
      expect((Math.max(...z) - Math.min(...z)) / (Math.max(...y) - Math.min(...y))).toBeGreaterThan(1.3);
      // letters, not an empty frame: ink near the middle
      expect(mark.filter((p) => Math.abs(p[2]!) < 0.1 && Math.abs(p[1]! - 2.36) < 0.06).length).toBeGreaterThan(20);
    }
    const n = points(all.get("orientRed")!, "digitsBlack").filter((p) => p[0]! > 7.5).map((p) => p[2]!);
    expect(Math.max(...n) - Math.min(...n)).toBeGreaterThan(0.6);
  });

  it("has one wide cab window with a raked front edge on the driver's side of each cab, a narrow one opposite", () => {
    expect(CAB_WINDOW.foot - CAB_WINDOW.head).toBeGreaterThan(0.25);
    for (const ts of all.values())
      for (const e of [1, -1]) for (const s of [1, -1]) {
        const x = points(ts, "glass").filter((p) => p[0]! * e > 5.3 && p[0]! * e < 7.21 && p[2]! * s > 1.27 && Math.abs(p[1]! - 3) < 0.2).map((p) => p[0]! * e);
        expect(Math.min(...x)).toBeCloseTo((s === e ? CAB_WINDOW.wide : CAB_WINDOW.narrow) + 0.05, 1);
      }
  });

  it("sets the machine room's panes and grilles flush in one band on each side", () => {
    for (const ts of all.values())
      for (const s of [1, -1]) {
        const band = points(ts, "band").filter((p) => p[2]! * s > 0), panes = ["glass", "louvre", "mesh"].flatMap((mat) => points(ts, mat)).filter((p) => p[2]! * s > 1.2 && Math.abs(p[0]!) < 5.2 && p[1]! > 2.8);
        const [a, b] = [Math.min(...band.map((p) => p[0]!)), Math.max(...band.map((p) => p[0]!))];
        expect(b - a).toBeGreaterThan(11.4);
        expect(panes.length).toBeGreaterThan(8 * 9);
        for (const p of panes) { expect(p[0]! > a && p[0]! < b && p[1]! > BAND_Y[0] && p[1]! < BAND_Y[1]).toBe(true); }
      }
    expect(BAND.right).toHaveLength(8);
    expect(BAND.left).toHaveLength(8);
  });

  it("fits the exhaust hoods only to the engines photographed with them", () => {
    const top = (l: string) => Math.max(...points(all.get(l)!, "exhaust").map((p) => p[1]!));
    expect(top("purpleRed")).toBeLessThan(4.25);
    expect(top("orientRed")).toBeGreaterThan(4.45);
    expect(top("trafficRed")).toBeGreaterThan(4.45);
  });
});
