// What names the TRA DR1000 at a glance (docs/models/tra-dr1000.md; generator/traDr1000.ts, traDr1000Cab.ts).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { DR1000_OVER_COUPLERS, DR1000_ROW } from "../generator/traDr1000";
import { DR1000_TIP } from "../generator/traDr1000Cab";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-tra-dr1000";
type P = readonly [number, number, number];
const glb = designGlb(ID);
const tris: Tri[] = readTriangles(glb).filter((t) => !t.interior);
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const points = (mat: string, where: (p: P) => boolean): P[] => tris.filter((t) => t.material === mat && t.p.every((p) => where(p))).flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
/** The runs of a material along the car on side s (+1 the right one), as distances behind the +X end face. */
function runs(mat: string, y: readonly [number, number], s: 1 | -1): Array<[number, number]> {
  const on = tris.filter((t) => t.material === mat && t.p.every((p) => p[2] * s > 1.34 && p[1] > y[0] && p[1] < y[1])).map((t): [number, number] => span(t.p.map((p): P => [DR1000_TIP - p[0], p[1], p[2]]), 0)).sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const q of on) { const l = out[out.length - 1]; if (l && q[0] < l[1] + 0.02) l[1] = Math.max(l[1], q[1]); else out.push([q[0], q[1]]); }
  return out;
}

describe("the DR1000's ends", () => {
  it("is 19.774 m over the couplers, 2.69 m wide and 3.89 m high", () => {
    const all = tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]])), x = span(all, 0);
    expect(x[1] - x[0]).toBeCloseTo(DR1000_OVER_COUPLERS, 2);
    expect(span(points("inox", () => true), 2)[1]).toBeCloseTo(1.345, 2);
    expect(span(all, 1)[1]).toBeGreaterThan(3.84);
    expect(span(all, 1)[1]).toBeLessThan(3.92);
  });

  for (const e of [1, -1] as const) {
    const ahead = (p: P): boolean => p[0] * e > DR1000_TIP - 0.4;

    it(`${e > 0 ? "front" : "rear"}: two tall windscreens with the headlamps in their black tops`, () => {
      for (const k of [1, -1]) {
        const pane = points("cabGlass", (p) => ahead(p) && p[2] * k > 0.4), lamp = points("lampWhite", (p) => ahead(p) && p[2] * k > 0.4), top = points("mask", (p) => ahead(p) && p[2] * k > 0.4 && p[1] > 2);
        expect(span(pane, 1)[0]).toBeCloseTo(2.0, 1);
        expect(span(pane, 2)[1] - span(pane, 2)[0]).toBeGreaterThan(0.65);
        expect(span(lamp, 1)[0]).toBeGreaterThan(span(pane, 1)[1]);
        expect(span(lamp, 1)[1]).toBeLessThan(span(top, 1)[1]);
      }
    });

    it(`${e > 0 ? "front" : "rear"}: an orange brow and belt on a yellow face, a yellow gangway door`, () => {
      const orange = points("orange", ahead);
      expect(span(orange, 1)[1]).toBeGreaterThan(3.4);
      expect(orange.some((p) => p[1] > 2.05 && p[1] < 3.09)).toBe(false);
      const door = points("yellow", (p) => p[0] * e > DR1000_TIP + 0.015 && Math.abs(p[2]) < 0.47);
      expect(span(door, 1)[0]).toBeLessThan(1.15);
      expect(span(door, 1)[1]).toBeGreaterThan(3.2);
    });

    it(`${e > 0 ? "front" : "rear"}: a plough striped yellow and black, up to the hem at the corners`, () => {
      for (const mat of ["yellow", "plough"]) {
        const low = points(mat, (p) => p[0] * e > 8.6 && p[1] < 0.95);
        expect(span(low, 1)[0]).toBeCloseTo(0.1, 2);
        expect(span(low, 1)[1]).toBeGreaterThan(0.85);
      }
    });

    it(`${e > 0 ? "front" : "rear"}: the number at the viewer's left`, () => {
      const plate = points("plateWhite", (p) => p[0] * e > DR1000_TIP - 0.25);
      expect(plate.length).toBeGreaterThan(0);
      // seen from ahead of the end, the viewer's left is z of the end's own sign
      expect(plate.every((p) => p[2] * e > 0.5)).toBe(true);
    });
  }

  it("carries the rubber gangway hood on the -X end alone", () => {
    const rear = span(points("hood", () => true), 0);
    expect(rear[1]).toBeLessThan(-9.5);
    expect(rear[0]).toBeCloseTo(-DR1000_TIP - 0.23, 2);
  });
});

describe("the DR1000's sides", () => {
  it("has six windows alike on both sides, one ahead of door 1 on the left and two on the right", () => {
    const ahead = { [-1]: [[2.37, 3.08]], 1: [[1.75, 2.45], [3.35, 4.15]] } as const;
    for (const s of [1, -1] as const) {
      const want = [[0.7, 1.18], ...ahead[s], [4.84, 5.37], ...DR1000_ROW, [13.58, 14.09], [18.07, 18.55]].sort((a, b) => a[0]! - b[0]!);
      const got = runs("glass", [1.95, 2.8], s);
      expect(got.length).toBe(want.length);
      got.forEach((g, i) => { expect(Math.abs(g[0] - want[i]![0]!)).toBeLessThan(0.05); expect(Math.abs(g[1] - want[i]![1]!)).toBeLessThan(0.05); });
    }
  });

  it("runs the orange belt the whole length under them, on into both faces", () => {
    for (const s of [1, -1] as const) {
      const r = runs("orange", [1.77, 1.98], s);
      expect(r[0]![0]).toBeLessThan(0.4);
      expect(r[r.length - 1]![1]).toBeGreaterThan(18.8);
    }
  });

  it("hangs the grey doors below the hem", () => {
    for (const s of [1, -1] as const) expect(runs("doorSteel", [0.85, 1.0], s).length).toBe(2);
  });
});

describe("the DR1000's mesh", () => {
  it("has no flicker and at most a grazed edge of a hole", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.04).length).toBeLessThanOrEqual(3);
  });
});
