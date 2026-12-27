import { describe, expect, it } from "vitest";
import { TRA_STEAM, dt650Spec, traDt650, traDt650Lod } from "../generator/traDt650";
import { jnrD51 } from "../generator/jpLocos";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import type { MeshBuilder } from "../generator/meshBuilder";

// What the photographs of DT668 show and the JNR D51 does not have (docs/models/jnr-locos.md, "The DT650").

const ENGINE = 12.4, TENDER = 19.73 - ENGINE;
type P3 = [number, number, number];
type Tri = { mat: string; p: P3[] };

/** The model's triangles in metres from its front end (x rearward), by material name, in the pose at rest. */
function trisOf(m: MeshBuilder, length: number): Tri[] {
  const { json, bin } = parseGlb(m.toGlb("dt650"));
  const names: string[] = (json.materials ?? []).map((x) => x.name ?? "");
  return collectTriangles(json, bin).map((t: { p: number[][]; material?: string | number }) => ({
    mat: typeof t.material === "number" ? names[t.material]! : String(t.material),
    p: t.p.map((q): P3 => [length / 2 - q[0]!, q[1]!, q[2]!]),
  }));
}
const mid = (t: Tri): number[] => [0, 1, 2].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3);
const within = (ts: Tri[], x: [number, number], y: [number, number], z: [number, number], mat?: string): Tri[] =>
  ts.filter((t) => { const c = mid(t); return (!mat || t.mat === mat) && c[0]! > x[0] && c[0]! < x[1] && c[1]! > y[0] && c[1]! < y[1] && c[2]! > z[0] && c[2]! < z[1]; });

const engine = trisOf(traDt650(), ENGINE);
const tender = trisOf(traDt650({ unit: "tender" }), TENDER);
const d51 = trisOf(jnrD51(), ENGINE);

describe("the TRA DT650 as DT668", () => {
  it("holds its smokebox door with six clamps and hinges it on two long straps", () => {
    for (const a of [30, 90, 150, 210, 270, 330]) {
      const [z, y] = [0.76 * Math.cos((a * Math.PI) / 180), 2.5 + 0.76 * Math.sin((a * Math.PI) / 180)];
      const at = (ts: Tri[]) => within(ts, [0.5, 0.9], [y - 0.09, y + 0.09], [z - 0.09, z + 0.09], "seam").length;
      expect(at(engine), `clamp at ${a}`).toBeGreaterThan(4);
      expect(at(d51)).toBe(0);
    }
    const strap = within(engine, [0.6, 0.8], [2.7, 2.85], [-0.8, -0.3], "seam").flatMap((t) => t.p.map((p) => p[2]));
    expect(Math.max(...strap)).toBeGreaterThan(-0.4);
  });

  it("carries a barred pilot under the beam, leaning out to a point at the middle, and the red-ended hose", () => {
    const foot = (z0: number, z1: number) => Math.min(...within(engine, [0, 0.4], [0.1, 0.2], [z0, z1], "fitting").flatMap((t) => t.p).filter((p) => p[2] > z0 && p[2] < z1).map((p) => p[0]));
    expect(foot(-0.1, 0.1)).toBeLessThan(foot(0.68, 0.84) - 0.05);
    for (const z of [-0.72, -0.6, -0.48, -0.34, -0.17, 0, 0.17, 0.34, 0.48, 0.6, 0.72]) expect(within(engine, [0, 0.3], [0.2, 0.7], [z - 0.03, z + 0.03], "fitting").length, `bar at ${z}`).toBeGreaterThan(3);
    expect(within(engine, [0, 0.3], [0.2, 1.1], [-0.6, 0.2], "hoseRed").length).toBeGreaterThan(20);
    expect(within(d51, [0, 0.3], [0.1, 0.45], [-0.6, 0.6]).length).toBeLessThan(30);
  });

  it("wears unpierced deflectors with white upright edges, where the D51 200 has an opening", () => {
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      expect(within(engine, [2.3, 2.42], [2.0, 3.2], z(1.26, 1.32), "lining").length).toBeGreaterThan(5);
      expect(within(engine, [0.4, 0.55], [1.2, 2.8], z(1.26, 1.32), "lining").length).toBeGreaterThan(5);
      expect(within(engine, [1.4, 2.4], [2.0, 2.55], z(1.26, 1.32), "band").length).toBe(0);
      expect(within(engine, [0.5, 0.75], [2.0, 2.4], z(1.28, 1.34), "warning").length).toBe(2);
    }
  });

  it("stands its chimney well clear of the heater, the headlamp's middle under the heater's top", () => {
    const top = (ts: Tri[]) => Math.max(...ts.flatMap((t) => t.p.map((p) => p[1])));
    const heater = top(within(engine, [0.95, 1.45], [3.3, 3.95], [-0.7, 0.7], "paint"));
    expect(heater).toBeCloseTo(3.72, 2);
    expect(top(within(engine, [1.5, 2.2], [3.5, 4.2], [-0.4, 0.4], "smokebox")) - heater).toBeGreaterThan(0.36);
    const lamp = engine.filter((t) => t.mat === "lampHead").flatMap((t) => t.p.map((p) => p[1]));
    expect((Math.max(...lamp) + Math.min(...lamp)) / 2).toBeLessThan(heater - 0.15);
  });

  it("puts two red lamps on the box under the smokebox and a small glass in the headlamp", () => {
    for (const z of [-0.44, 0.44]) expect(within(engine, [0.2, 0.3], [1.35, 1.55], [z - 0.1, z + 0.1], "marker").length).toBeGreaterThan(8);
    const glass = engine.filter((t) => t.mat === "lampHead").flatMap((t) => t.p.map((p) => p[1]));
    expect(Math.max(...glass) - Math.min(...glass)).toBeLessThan(0.25);
  });

  it("opens the cab's back under a mesh gable, white along the foot of its half-height sheets", () => {
    expect(within(engine, [12.3, 12.4], [3.38, 3.9], [-1.2, 1.2], "seam").length).toBeGreaterThan(30);
    for (const s of [-1, 1]) expect(within(engine, [12.2, 12.35], [1.75, 1.9], s > 0 ? [0.5, 1.4] : [-1.4, -0.5], "lining").length).toBeGreaterThan(3);
    expect(engine.some((t) => t.mat === "glass")).toBe(true);
  });

  it("shows its plates in gold on red: smokebox, both cab sides, the tender's back", () => {
    expect(within(engine, [0.5, 0.8], [2.8, 3.1], [-0.4, 0.4], "plate").length).toBeGreaterThan(0);
    for (const s of [-1, 1]) expect(within(engine, [11, 11.8], [2.3, 2.6], s > 0 ? [1.36, 1.45] : [-1.45, -1.36], "plate").length).toBeGreaterThan(0);
    expect(within(tender, [6.8, 6.9], [2.1, 2.4], [-0.4, 0.4], "plate").length).toBeGreaterThan(0);
  });

  it("raises the tender's coal sides 0.6 m nearly to its end, over a ribbed cover on either side", () => {
    const top = (x0: number, x1: number) => Math.max(...tender.filter((t) => t.mat === "lining").flatMap((t) => t.p).filter((p) => p[0] > x0 && p[0] < x1 && Math.abs(p[2]) > 1.36).map((p) => p[1]));
    expect(top(1.42, 6.45)).toBeCloseTo(3.4, 1);
    expect(top(0.5, 0.86)).toBeLessThan(2.8);
    expect(top(6.73, 6.85)).toBeLessThan(2.8);
    for (const s of [-1, 1]) expect(within(tender, [0.6, 1.3], [2.0, 2.75], s > 0 ? [1.4, 1.5] : [-1.5, -1.4], "seam").length).toBeGreaterThan(8);
  });

  it("keeps the D51's drivers and length, its budgets and clean faces", () => {
    const g = dt650Spec().gear;
    expect(g.engines[0]!.coupled.map((i) => g.wheels[i]!.d)).toEqual([1.4, 1.4, 1.4, 1.4]);
    const xs = (ts: Tri[]) => ts.flatMap((t) => t.p.map((p) => p[0]));
    let front = Infinity, rear = -Infinity;
    for (const x of xs(engine)) front = Math.min(front, x);
    for (const x of xs(tender)) rear = Math.max(rear, x);
    expect(ENGINE + rear - front).toBeCloseTo(19.73, 2);
    for (const unit of ["locomotive", "tender"]) {
      expect(traDt650({ unit }).triangleCount()).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(traDt650({ unit }).toGlb("dt650"))).toEqual([]);
      expect(traDt650Lod({ unit }).triangleCount()).toBeLessThanOrEqual(TRA_STEAM[0]!.lodTriangles!);
    }
  });
});
