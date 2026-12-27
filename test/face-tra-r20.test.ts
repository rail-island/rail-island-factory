import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { TRA_EMD } from "../generator/traEmdDesigns";
import type { MeshBuilder } from "../generator/meshBuilder";

// What the photographs of R38 show (docs/models/tra-emd.md); the R100's own marks are in face-tra-r100.test.ts.

type P3 = [number, number, number];
type Tri = { mat: string; p: P3[] };
function trisOf(m: MeshBuilder): Tri[] {
  const { json, bin } = parseGlb(m.toGlb("r20"));
  const names: string[] = (json.materials ?? []).map((x) => x.name ?? "");
  return collectTriangles(json, bin).map((t: { p: number[][]; material?: string | number }) => ({
    mat: typeof t.material === "number" ? names[t.material]! : String(t.material), p: t.p.map((q): P3 => [q[0]!, q[1]!, q[2]!]),
  }));
}
const mid = (t: Tri, k: number): number => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
const within = (ts: Tri[], x: [number, number], y: [number, number], z: [number, number], mat?: string): Tri[] =>
  ts.filter((t) => (!mat || t.mat === mat) && mid(t, 0) > x[0] && mid(t, 0) < x[1] && mid(t, 1) > y[0] && mid(t, 1) < y[1] && mid(t, 2) > z[0] && mid(t, 2) < z[1]);
const top = (ts: Tri[]): number => Math.max(...ts.flatMap((t) => t.p.map((p) => p[1])));

const [design] = TRA_EMD;
const built = design!.build(), r20 = trisOf(built);

describe("the TRA R20 as R38", () => {
  it("carries its short hood as high as the long one, narrower than it", () => {
    const front = r20.filter((t) => mid(t, 0) > 5.2 && mid(t, 0) < 6.2 && Math.abs(mid(t, 2)) < 0.85 && (t.mat === "roofGrey"));
    expect(top(front)).toBeGreaterThan(3.6);
    const half = (x: [number, number]) => Math.max(...within(r20, x, [2.5, 3.3], [-1, 1], "orange").flatMap((t) => t.p.map((p) => Math.abs(p[2]))).filter((z) => z < 0.95));
    expect(half([5.2, 6.3])).toBeLessThan(half([-2, 2]) - 0.05);
  });

  it("has no glass over the hood: the cab looks out beside it", () => {
    const glass = r20.filter((t) => t.mat === "glass" && mid(t, 0) > 4.7);
    expect(glass.length).toBeGreaterThan(0);
    for (const t of glass) expect(Math.abs(mid(t, 2))).toBeGreaterThan(0.8);
  });

  it("points the white band down to the deck on the cab end, and carries a white foot round the other", () => {
    const v = within(r20, [6.4, 6.7], [1.6, 2.45], [-0.7, 0.7], "whitePaint").flatMap((t) => t.p);
    const low = v.reduce((a, b) => (b[1] < a[1] ? b : a));
    expect(low[1]).toBeCloseTo(1.646, 2);
    expect(Math.abs(low[2])).toBeLessThan(0.01);
    expect(within(r20, [-6.7, -6.3], [1.63, 1.77], [-0.92, 0.92], "whitePaint").length).toBeGreaterThan(5);
  });

  it("wears three grab irons, two number boards and turned-out marker lamps at both ends", () => {
    for (const e of [-1, 1]) {
      const x: [number, number] = e > 0 ? [6.4, 7] : [-7, -6.4];
      for (const s of [-1, 1]) {
        expect(within(r20, x, [3.0, 3.3], s > 0 ? [0.1, 0.7] : [-0.7, -0.1], "boardBlack").length).toBeGreaterThan(0);
        const lens = within(r20, x, [3.3, 3.5], s > 0 ? [0.5, 0.8] : [-0.8, -0.5], "markerLens");
        expect(lens.length).toBeGreaterThan(0);
        const xs = lens.flatMap((t) => t.p), out = xs.reduce((a, b) => (Math.abs(b[2]) > Math.abs(a[2]) ? b : a)), inn = xs.reduce((a, b) => (Math.abs(b[2]) < Math.abs(a[2]) ? b : a));
        expect(Math.abs(inn[0])).toBeGreaterThan(Math.abs(out[0]) + 0.03);
      }
      for (const y of [1.8, 2.27]) expect(within(r20, x, [y - 0.12, y + 0.12], [-0.3, 0.3], "railWhite").length).toBeGreaterThan(5);
    }
  });

  it("runs on A1A trucks: the middle wheel smaller, treads on the game's rails", () => {
    const wheels = r20.filter((t) => t.mat === "wheel").flatMap((t) => t.p);
    const at = (x: number) => Math.max(...wheels.filter((p) => Math.abs(p[0] - x) < 0.3).map((p) => p[1]));
    for (const s of [-1, 1]) { expect(at(s * 4.02)).toBeLessThan(0.86); for (const x of [2.52, 5.57]) expect(at(s * x)).toBeGreaterThan(0.98); }
    for (const p of wheels) { expect(Math.abs(p[2])).toBeGreaterThan(0.66); expect(Math.abs(p[2])).toBeLessThan(0.81); }
  });

  it("keeps the published length, its budgets and clean faces", () => {
    const xs = r20.flatMap((t) => t.p.map((p) => p[0]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(14.226, 2);
    expect(built.triangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(built.toGlb("r20"))).toEqual([]);
    expect(design!.buildLod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
