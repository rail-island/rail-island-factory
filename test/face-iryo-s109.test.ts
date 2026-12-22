// What tells Iryo's Frecciarossa 1000 from the other high-speed trains
// (docs/models/recognisable-trains.md, "iryo-s109").

import { describe, expect, it } from "vitest";
import { iryoS109, iryoS109Lod } from "../generator/esUnits";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";
import { LINE_HEAD, SILVER_HEAD, tabAt, TOP } from "../generator/iryoNose";

const tris = (m: { toGlb(n: string): Uint8Array }): Tri[] => { const { json, bin } = parseGlb(m.toGlb("t") as never); return collectTriangles(json, bin); };
const ts = tris(iryoS109());
const TIP = 27.6 / 2;
/** One material's points as [d behind the tip, y, z], on the nose (d < 9). */
const nose = (mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p).map((p) => [TIP - p[0]!, p[1]!, p[2]!] as const).filter((p) => p[0] < 9);

describe("the Iryo S-109's nose", () => {
  it("runs from the cap to the roof in one line that never steps out or steepens", () => {
    const slope = TOP.slice(1).map((p, i) => (p[1] - TOP[i]![1]) / (p[0] - TOP[i]![0]));
    expect(Math.min(...slope)).toBeGreaterThan(0);
    // past the lamp every stretch is at most as steep as the one before it, to within the tables' rounding
    for (let i = 13; i < slope.length; i++) expect(slope[i]!).toBeLessThan(slope[i - 1]! + 0.02);
    // the skin, the glass and the surround stand on that line (the draw-in to the body lifts it 4 cm at most): nothing hangs over the windscreen
    for (const mat of ["red", "cabMask", "screenGlass"]) for (const [d, y] of nose(mat)) expect(y).toBeLessThan(tabAt(TOP, d) + 0.05);
  });
  it("has a swept dark lamp unit on each shoulder of the hood, standing on the silver line, with its lamps", () => {
    for (const s of [1, -1]) {
      const cover = [...nose("lampCover"), ...nose("lampLens")].filter((p) => p[2] * s > 0);
      const d = cover.map((p) => p[0]);
      expect(Math.max(...d) - Math.min(...d)).toBeGreaterThan(1.5);
      for (const p of cover) expect(p[1]).toBeGreaterThan(tabAt(LINE_HEAD, p[0]));
      expect(nose("lampHead").some((p) => p[2] * s > 0.6)).toBe(true);
      expect(nose("lampRed").some((p) => p[2] * s > 0.6)).toBe(true);
    }
    // the round lamp on the centre line at the foot of the windscreen
    expect(nose("lampHead").some((p) => Math.abs(p[2]) < 0.15 && p[0] > 1.7 && p[0] < 2.2)).toBe(true);
  });
  it("is silver all round below the lower red band", () => {
    for (const [d, y] of nose("red")) expect(y).toBeGreaterThan(tabAt(SILVER_HEAD, d) - 0.03);
    const silver = nose("silver");
    expect(Math.min(...silver.map((p) => p[1]))).toBeLessThan(0.3);
    expect(Math.min(...silver.map((p) => p[0]))).toBeLessThan(0.02);
  });
  it("draws its panes as window glass", () => {
    const { groups, palette } = iryoS109() as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
    for (const mat of ["glass", "cabGlass", "screenGlass"]) {
      expect(groups.has(mat), mat).toBe(true);
      expect(palette[mat]!.glass, mat).toBe(true);
    }
    // and no opaque paint is named like a pane
    for (const mat of groups.keys()) if (/glass|window|windscreen|visor/i.test(mat)) expect(palette[mat]!.glass, mat).toBe(true);
  });
});

describe("the Iryo S-109's distant model", () => {
  it("stays red with a dark roof in its longest train", () => {
    const m = iryoS109Lod({ unit: "train", cars: "8" });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(500);
    const mats = tris(m).map((t) => t.material);
    expect(mats).toContain("red");
    expect(mats).toContain("roofD");
    expect(mats).not.toContain("black");
  });
});
