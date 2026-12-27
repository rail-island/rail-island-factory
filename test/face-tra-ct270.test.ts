import { describe, expect, it } from "vitest";
import { TRA_CT270, ct270Spec, traCt270, traCt270Lod } from "../generator/traCt270";
import { jnrC57 } from "../generator/jpLocos";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import type { MeshBuilder } from "../generator/meshBuilder";

// What the photographs of CT273 show and the JNR C57 does not have (docs/models/jnr-locos.md, "The CT270").

const ENGINE = 13.1, TENDER = 20.28 - ENGINE;
type P3 = [number, number, number];
type Tri = { mat: string; p: P3[] };

/** The model's triangles in metres from its front end (x rearward), by material name, in the pose at rest. */
function trisOf(m: MeshBuilder, length: number): Tri[] {
  const { json, bin } = parseGlb(m.toGlb("ct270"));
  const names: string[] = (json.materials ?? []).map((x) => x.name ?? "");
  return collectTriangles(json, bin).map((t: { p: number[][]; material?: string | number }) => ({
    mat: typeof t.material === "number" ? names[t.material]! : String(t.material),
    p: t.p.map((q): P3 => [length / 2 - q[0]!, q[1]!, q[2]!]),
  }));
}
const mid = (t: Tri): number[] => [0, 1, 2].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3);
const within = (ts: Tri[], x: [number, number], y: [number, number], z: [number, number], mat?: string): Tri[] =>
  ts.filter((t) => { const c = mid(t); return (!mat || t.mat === mat) && c[0]! > x[0] && c[0]! < x[1] && c[1]! > y[0] && c[1]! < y[1] && c[2]! > z[0] && c[2]! < z[1]; });
const side = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
const bounds = (ts: Tri[], k: number): [number, number] => { const v = ts.flatMap((t) => t.p.map((p) => p[k]!)); return [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]; };

const engine = trisOf(traCt270(), ENGINE);
const tender = trisOf(traCt270({ unit: "tender" }), TENDER);
const c57 = trisOf(jnrC57(), ENGINE);

describe("the TRA CT270 as CT273", () => {
  it("holds its door with six clamps at uneven places, where the C57 has none", () => {
    for (const a of [53, 105, 152, 220, 270, 317]) {
      const [z, y] = [-0.7 * Math.cos((a * Math.PI) / 180), 2.47 + 0.7 * Math.sin((a * Math.PI) / 180)];
      const at = (ts: Tri[]) => within(ts, [1.25, 1.41], [y - 0.09, y + 0.09], [z - 0.09, z + 0.09], "seam").length;
      expect(at(engine), `clamp at ${a}`).toBeGreaterThan(4);
      expect(at(c57)).toBe(0);
    }
  });

  it("reads CT273 on red in a pale frame: smokebox, both cab sides, the tender's back", () => {
    expect(bounds(within(engine, [1.2, 1.4], [2.6, 3], [-0.4, 0.4], "plate"), 2)[1]).toBeCloseTo(0.304, 2);
    for (const s of [-1, 1]) expect(within(engine, [11.8, 12.6], [2.1, 2.4], side(s, 1.38, 1.45), "plate").length).toBeGreaterThan(0);
    expect(within(tender, [6.6, 6.8], [1.9, 2.3], [-0.4, 0.4], "plate").length).toBeGreaterThan(0);
  });

  it("folds the tops of its unpierced deflectors inward, inside the white edge of a narrower board", () => {
    for (const s of [-1, 1]) {
      const sheet = engine.filter((t) => t.mat === "sheet" && t.p.every((p) => p[0] > 0.5 && p[0] < 2.6 && p[2] * s > 1.2 && p[1] > 2.96));
      const at = (y: number) => Math.max(...sheet.flatMap((t) => t.p).filter((p) => Math.abs(p[1] - y) < 0.005).map((p) => p[2] * s));
      expect(at(2.975) - at(3.12)).toBeCloseTo(0.05, 2);
      expect(within(engine, [0.95, 1.1], [2.6, 2.9], side(s, 1.24, 1.29), "warning").length).toBe(2);
    }
    expect(bounds(engine.filter((t) => t.mat === "lining" && mid(t)[0]! < 11), 2)[1]).toBeCloseTo(1.325, 2);
    expect(bounds(c57.filter((t) => t.mat === "lining" && mid(t)[0]! < 11), 2)[1]).toBeGreaterThan(1.4);
  });

  it("draws the edge as a weathered line, 64 mm on the level and no thicker on the slope, over a black engine in neutral steps", () => {
    const edge = engine.filter((t) => t.mat === "lining");
    for (const s of [-1, 1]) {
      const level = edge.filter((t) => t.p.every((p) => p[0] > 1.6 && p[0] < 7.5 && p[2] * s > 1.29));
      const [a, b] = bounds(level, 1);
      expect(b - a).toBeCloseTo(0.064, 3);
      // square across the slope, between the two bends' corners
      const at = (x: number, y: number) => edge.flatMap((t) => t.p).filter((p) => p[2] * s > 1.32 && Math.hypot(p[0] - x, p[1] - y) < 0.09 && p[1] < y - 0.02);
      const [top, low] = [[0.87, 1.169], at(0.87, 1.169)[0]!] as const;
      const n = Math.hypot(0.74, 0.905);
      const across = Math.abs((low[0] - top[0]!) * 0.905 - (low[1] - top[1]!) * 0.74) / n;
      expect(across).toBeGreaterThan(0.045);
      expect(across).toBeLessThan(0.064);
    }
    const c = (unit: string, k: string): number[] => [1, 3, 5].map((i) => parseInt(ct270Spec({ unit }).palette![k]!.color!.slice(i, i + 2), 16));
    const steps = [c("locomotive", "frame"), c("locomotive", "smokebox"), c("locomotive", "paint"), c("locomotive", "sheet"), c("tender", "paint")];
    for (const [r, g, b] of steps) expect(Math.max(r!, g!, b!) - Math.min(r!, g!, b!)).toBeLessThanOrEqual(2);
    for (let i = 1; i < steps.length; i++) expect(steps[i]![0]!).toBeGreaterThan(steps[i - 1]![0]!);
    expect(steps.at(-1)![0]!).toBeLessThan(0x50);
    expect(Math.max(...c("locomotive", "lining"))).toBeLessThan(0xd0);
    const [r, g] = c("locomotive", "flute");
    expect(r!).toBeLessThan(0x90);
    expect(r! / g!).toBeLessThan(2.6);
  });

  it("folds a cooler pipe down both flanks behind the steam pipes", () => {
    for (const s of [-1, 1]) {
      const n = (ts: Tri[]) => [2.7, 2.62, 2.5, 2.42, 2.29, 2.21].filter((y) => within(ts, [6.1, 7.8], [y - 0.04, y + 0.04], side(s, 0.75, 0.95), "rail").length > 0).length;
      expect(n(engine)).toBe(6);
      expect(n(c57)).toBe(0);
    }
  });

  it("carries the small hooded headlamp, the slim chimney and the black barred pilot", () => {
    const lamp = bounds(engine.filter((t) => t.mat === "lampHead"), 1);
    expect(lamp[1] - lamp[0]).toBeLessThan(0.2);
    const rim = engine.filter((t) => t.mat === "smokebox" && t.p.every((p) => p[1] > 3.88));
    expect(bounds(rim, 1)[1]).toBeCloseTo(3.945, 3);
    expect(bounds(rim, 2)[1]).toBeGreaterThan(0.27);
    expect(bounds(rim, 2)[1]).toBeLessThan(0.29);
    for (const z of [-0.72, -0.6, -0.48, -0.34, -0.17, 0, 0.17, 0.34, 0.48, 0.6, 0.72]) expect(within(engine, [0, 0.3], [0.2, 0.7], [z - 0.04, z + 0.04], "fitting").length, `bar at ${z}`).toBeGreaterThan(3);
    expect(within(engine, [0, 0.3], [0.3, 1.1], [-0.6, 0.2], "hoseRed").length).toBeGreaterThan(20);
  });

  it("lights the cab's front with a round and a tall pane a side over louvres, its side with one window", () => {
    for (const s of [-1, 1]) {
      const front = engine.filter((t) => t.mat === "glass" && t.p.every((p) => p[0] < 11.42 && p[2] * s > 0));
      const tall = front.filter((t) => t.p.every((p) => p[1] < 3.2));
      expect(bounds(tall, 1)[1] - bounds(tall, 1)[0]).toBeGreaterThan(0.5);
      expect(front.length - tall.length).toBeGreaterThan(8);
      expect(within(engine, [12, 12.9], [2.5, 3.2], side(s, 1.4, 1.43), "glass").length).toBe(4);
    }
  });

  it("drops the tender's coal sides to its low back in an S over a flat locker at each front corner", () => {
    const top = (x0: number, x1: number) => Math.max(...tender.filter((t) => t.mat === "paint").flatMap((t) => t.p).filter((p) => p[0] > x0 && p[0] < x1 && Math.abs(p[2]) > 1.38).map((p) => p[1]));
    expect(top(0.74, 6.1)).toBeCloseTo(3.1, 2);
    expect(top(6.6, 6.7)).toBeLessThan(2.55);
    for (const s of [-1, 1]) expect(within(tender, [0.6, 1.3], [2.1, 2.65], side(s, 1.44, 1.49), "fitting").length).toBeGreaterThan(4);
  });

  it("keeps the C57's drivers and length, its budgets and clean faces", () => {
    const g = ct270Spec().gear;
    expect(g.engines[0]!.coupled.map((i) => g.wheels[i]!.d)).toEqual([1.75, 1.75, 1.75]);
    expect(ENGINE + bounds(tender, 0)[1] - bounds(engine, 0)[0]).toBeCloseTo(20.28, 2);
    for (const unit of ["locomotive", "tender"]) {
      expect(traCt270({ unit }).triangleCount()).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(traCt270({ unit }).toGlb("ct270"))).toEqual([]);
      expect(traCt270Lod({ unit }).triangleCount()).toBeLessThanOrEqual(TRA_CT270[0]!.lodTriangles!);
    }
  });
});
