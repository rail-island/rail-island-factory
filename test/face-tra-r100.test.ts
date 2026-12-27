import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { TRA_EMD } from "../generator/traEmdDesigns";
import type { MeshBuilder } from "../generator/meshBuilder";

// What the photographs of R134 show and the R20 does not have (docs/models/tra-emd.md).

type P3 = [number, number, number];
type Tri = { mat: string; p: P3[] };
function trisOf(m: MeshBuilder): Tri[] {
  const { json, bin } = parseGlb(m.toGlb("r100"));
  const names: string[] = (json.materials ?? []).map((x) => x.name ?? "");
  return collectTriangles(json, bin).map((t: { p: number[][]; material?: string | number }) => ({
    mat: typeof t.material === "number" ? names[t.material]! : String(t.material), p: t.p.map((q): P3 => [q[0]!, q[1]!, q[2]!]),
  }));
}
const mid = (t: Tri, k: number): number => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
const within = (ts: Tri[], x: [number, number], y: [number, number], z: [number, number], mat?: string): Tri[] =>
  ts.filter((t) => (!mat || t.mat === mat) && mid(t, 0) > x[0] && mid(t, 0) < x[1] && mid(t, 1) > y[0] && mid(t, 1) < y[1] && mid(t, 2) > z[0] && mid(t, 2) < z[1]);
const top = (ts: Tri[]): number => Math.max(...ts.flatMap((t) => t.p.map((p) => p[1])));

const design = TRA_EMD[1]!;
const built = design.build(), r100 = trisOf(built);

describe("the TRA R100 as R134", () => {
  it("keeps its nose low, with two wide screens over it and two windows beside", () => {
    expect(top(within(r100, [6.5, 7.2], [1.8, 3.1], [-0.85, 0.85], "orange"))).toBeLessThan(2.95);
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      const screen = within(r100, [6.1, 6.4], [2.95, 3.45], z(0.1, 0.8), "glass").flatMap((t) => t.p.map((p) => Math.abs(p[2])));
      expect(Math.max(...screen) - Math.min(...screen)).toBeGreaterThan(0.55);
      expect(within(r100, [6.1, 6.4], [2.6, 3.4], z(0.9, 1.4), "glass").length).toBeGreaterThan(0);
    }
  });

  it("folds the nose to a prow over an apron that ends in a point on the striped plate", () => {
    const nose = r100.filter((t) => t.mat === "orange").flatMap((t) => t.p).filter((p) => p[0] > 6.9 && p[1] > 1.8 && p[1] < 2.6);
    const reach = (z0: number, z1: number) => Math.max(...nose.filter((p) => Math.abs(p[2]) >= z0 && Math.abs(p[2]) <= z1).map((p) => p[0]));
    expect(reach(0, 0.02)).toBeGreaterThan(reach(0.7, 0.88) + 0.1);
    const apron = r100.filter((t) => t.mat === "orange").flatMap((t) => t.p).filter((p) => p[0] > 7.1 && p[1] < 1.77);
    const low = apron.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(low[1]).toBeLessThan(1.6);
    expect(Math.abs(low[2])).toBeLessThan(0.02);
  });

  it("sets its marker lamps in the band on the nose and low under the housing at the rear", () => {
    for (const s of [-1, 1]) {
      const z: [number, number] = s > 0 ? [0.4, 0.85] : [-0.85, -0.4];
      expect(within(r100, [6.9, 7.5], [2.45, 2.65], z, "markerLens").length).toBeGreaterThan(0);
      expect(within(r100, [-7.5, -7.1], [3.3, 3.55], z, "markerLens").length).toBeGreaterThan(0);
    }
  });

  it("has a door between two upright rails at the rear, screens low at the end and a horn on the right alone", () => {
    for (const s of [-1, 1]) expect(within(r100, [-7.4, -7.15], [2.75, 3.3], s > 0 ? [0.25, 0.33] : [-0.33, -0.25], "railWhite").length).toBeGreaterThan(5);
    expect(within(r100, [-7, -5.1], [1.8, 2.8], [0.95, 1.0], "louvre").length).toBeGreaterThan(0);
    expect(within(r100, [6.3, 7], [3.55, 3.85], [0.8, 1.1], "orange").length).toBeGreaterThan(20);
    expect(within(r100, [6.3, 7], [3.55, 3.85], [-1.1, -0.8], "orange").length).toBeLessThan(5);
  });

  it("runs on A1A trucks: the middle wheel smaller, treads on the game's rails", () => {
    const wheels = r100.filter((t) => t.mat === "wheel").flatMap((t) => t.p);
    const at = (x: number) => Math.max(...wheels.filter((p) => Math.abs(p[0] - x) < 0.3).map((p) => p[1]));
    for (const s of [-1, 1]) { expect(at(s * 4.45)).toBeLessThan(0.86); for (const x of [2.8, 6.07]) expect(at(s * x)).toBeGreaterThan(0.98); }
    for (const p of wheels) { expect(Math.abs(p[2])).toBeGreaterThan(0.66); expect(Math.abs(p[2])).toBeLessThan(0.81); }
  });

  it("keeps the published length, its budgets and clean faces", () => {
    const xs = r100.flatMap((t) => t.p.map((p) => p[0]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(15.8, 2);
    expect(built.triangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(built.toGlb("r100"))).toEqual([]);
    expect(design.buildLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
