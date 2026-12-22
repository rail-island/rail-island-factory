// The Peak 2 Peak cabin (generator/peak2PeakCabin.ts, docs/models/world-cabins.md): the features
// that name it in its photographs.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { armAt, PEAK_WHEELS, peakHalf } from "../generator/peak2PeakCabin";
import { peak2Peak, peak2PeakLod } from "../generator/worldCabins";

const read = (glb: Uint8Array): Tri[] => { const { json, bin } = parseGlb(glb); return collectTriangles(json, bin); };
const full = read(peak2Peak().toGlb("t"));
const silver = read(peak2Peak({ variant: "glassFloor" }).toGlb("t"));
const low = read(peak2PeakLod().toGlb("t"));
const points = (ts: readonly Tri[], y0: number, y1: number): number[][] => ts.flatMap((t) => t.p.map((p) => [...p])).filter((p) => p[1]! >= y0 && p[1]! <= y1);
const reach = (ts: readonly Tri[], y0: number, y1: number, axis: 0 | 2): number => Math.max(...points(ts, y0, y1).map((p) => Math.abs(p[axis]!)));

describe("the Peak 2 Peak cabin", () => {
  it("bulges on all four sides, widest below mid-height, near and far", () => {
    for (const i of [0, 1] as const) for (const h of [0, 1]) expect(peakHalf(0.42)[i] - peakHalf(h)[i]).toBeGreaterThan(0.15);
    for (const ts of [full.filter((t) => t.material === "body"), low.filter((t) => t.material === "body")]) for (const axis of [0, 2] as const) {
      expect(reach(ts, 1.1, 1.2, axis) - reach(ts, 0.23, 0.25, axis)).toBeGreaterThan(0.15);
      expect(reach(ts, 1.1, 1.2, axis) - reach(ts, 2.43, 2.45, axis)).toBeGreaterThan(0.15);
    }
  });

  it("is symmetric about the rope in its extents, so the game centres it there", () => {
    for (const axis of [0, 2] as const) {
      const v = points(full, 0, 9).map((p) => p[axis]!);
      expect(Math.max(...v) + Math.min(...v)).toBeCloseTo(0, 3);
    }
  });

  it("bends its arm out over the door side only and hangs it outside the sheaves", () => {
    const arm = full.filter((t) => t.material === "arm" && t.p.every((p) => p[1] > 3 && p[1] < 5));
    expect(arm.length).toBeGreaterThan(20);
    for (const t of arm) for (const p of t.p) expect(p[2]).toBeGreaterThan(0.45);
    expect(armAt(1.6).outer - armAt(2.36).outer).toBeGreaterThan(0.25);
    expect(points(low.filter((t) => t.material === "arm"), 3, 4.5).every((p) => p[2]! > 0.6)).toBe(true);
  });

  it("rides four sheaves on each track rope", () => {
    for (const z of [-0.4, 0.4]) for (const x of PEAK_WHEELS) {
      const tread = full.filter((t) => t.material === "sheave" && t.p.every((p) => Math.abs(p[2] - z) < 0.05 && Math.abs(Math.hypot(p[0] - x, p[1] - 5.605) - 0.17) < 0.002));
      expect(tread.length, `sheave at ${x}, ${z}`).toBeGreaterThan(20);
    }
  });

  it("keeps the body colour out of the glazing between the corner rims", () => {
    for (const ts of [full, silver]) {
      const inside = ts.filter((t) => t.material === "body" && t.p.every((p) => p[1] > 1 && p[1] < 2.3) && t.p.every((p) => Math.abs(p[0]) < 1.1 || Math.abs(p[2]) < 0.95));
      expect(inside).toHaveLength(0);
    }
  });

  it("carries its two names in white on all four faces of both variants", () => {
    const faces: Array<[string, (p: readonly number[]) => boolean]> = [["+x", (p) => p[0]! > 1.25], ["-x", (p) => p[0]! < -1.25], ["+z", (p) => p[2]! > 1.16], ["-z", (p) => p[2]! < -1.16]];
    for (const ts of [full, silver]) for (const [f, on] of faces) {
      const white = ts.filter((t) => t.material === "white" && t.p.every((p) => p[1] < 0.8 && on(p)));
      expect(white.filter((t) => t.p.every((p) => p[1] > 0.56)).length, `PEAK 2 PEAK on ${f}`).toBeGreaterThan(50);
      expect(white.filter((t) => t.p.every((p) => p[1] < 0.56)).length, `WHISTLER BLACKCOMB on ${f}`).toBeGreaterThan(80);
    }
  });

  it("has a glass floor in the silver cabins and a red one in the others", () => {
    const floor = (ts: readonly Tri[]): string[] => [...new Set(ts.filter((t) => t.p.every((p) => Math.abs(p[1] - 0.24) < 0.01) && [0, 2].every((i) => Math.max(...t.p.map((p) => p[i]!)) - Math.min(...t.p.map((p) => p[i]!)) > 0.8)).map((t) => t.material))];
    expect(floor(silver)).toContain("floorGlass");
    expect(floor(full)).toEqual(["belly"]);
  });
});
