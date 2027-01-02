// The Airbus H145's recognisable features (generator/h145.ts, docs/models/world-aircraft.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { airbusH145, airbusH145Lod, airbusH145Spec } from "../generator/worldRotorcraft";

const LIVERIES = ["airAmbulance", "police"];
const MAST_D = 3.77;
const tris = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof tris>[number];
/** Metres behind the nose. */
const d = (x: number): number => 11.69 / 2 - x;
const within = (t: T, d0: number, d1: number, y0: number, y1: number): boolean => t.p.every((p) => d(p[0]) >= d0 && d(p[0]) <= d1 && p[1] >= y0 && p[1] <= y1);
const own = (ts: T[], side: number): T[] => ts.filter((t) => t.p.every((p) => p[2] * side > 0));
const ys = (ts: T[]): number[] => ts.flatMap((t) => t.p.map((p) => p[1]));
const span = (v: number[]): number => Math.max(...v) - Math.min(...v);

describe("the Airbus H145", () => {
  const all = tris(airbusH145());
  const solid = all.filter((t) => t.material !== "blur");

  it("glazes an egg-shaped nose with two windscreens, chin windows and a black brow between them", () => {
    const glass = all.filter((t) => t.material === "glass" && within(t, 0, 1.6, 1.4, 2.5));
    for (const side of [-1, 1]) {
      const screen = ys(own(glass, side));
      expect(Math.min(...screen)).toBeLessThan(1.6);
      expect(Math.max(...screen)).toBeGreaterThan(2.25);
      expect(own(all.filter((t) => t.material === "chinGlass" && within(t, 0.2, 1, 1, 1.5)), side).length, "chin window").toBeGreaterThan(3);
    }
    // the centre post stands clear of both panes
    expect(glass.filter((t) => t.p.some((p) => Math.abs(p[2]) < 0.03))).toEqual([]);
    // rounded: half a metre behind the tip the nose is already most of the cabin's width
    const half = (at: number): number => Math.max(...solid.filter((t) => t.material === "canopy" || t.material === "glass").flatMap((t) => t.p).filter((p) => Math.abs(d(p[0]) - at) < 0.03).map((p) => Math.abs(p[2])));
    expect(half(0.47)).toBeGreaterThan(0.55);
    expect(half(0.47)).toBeLessThan(0.75);
  });

  it("stands on its skids, no fitting below them", () => {
    for (const livery of LIVERIES) expect(Math.min(...ys(tris(airbusH145({ livery })))), livery).toBeCloseTo(0, 5);
  });

  it("has four windows a side and one more in the starboard clamshell door", () => {
    const pane = (d0: number, d1: number, side: number): number => own(all.filter((t) => t.material === "glass" && within(t, d0, d1, 1.1, 2.13)), side).length;
    for (const side of [-1, 1]) for (const [a, b] of [[1.1, 1.92], [2.04, 3.08], [3.35, 4.03], [4.25, 4.7]] as const) expect(pane(a, b, side), `${side} ${a}`).toBeGreaterThan(0);
    expect(pane(5.25, 6.24, 1)).toBeGreaterThan(0);
    expect(pane(5.25, 6.24, -1)).toBe(0);
  });

  it("closes the cabin under a slim boom that tapers to the fenestron", () => {
    const boom = (at0: number, at1: number): number => span(ys(solid.filter((t) => t.material === "h145Red").flatMap((t) => (t.p.every((p) => d(p[0]) > 6.1 && d(p[0]) < 9.8 && Math.abs(p[2]) < 0.28) ? [t] : []))
      .filter((t) => t.p.some((p) => d(p[0]) > at0 && d(p[0]) < at1))));
    expect(boom(7.25, 7.35)).toBeLessThan(0.75);
    const belly = (at: number): number => Math.min(...solid.filter((t) => t.material === "white").flatMap((t) => t.p).filter((p) => Math.abs(d(p[0]) - at) < 0.05 && Math.abs(p[2]) < 0.6 && p[1] < 2).map((p) => p[1]));
    expect(belly(4.55)).toBeLessThan(0.5);
    expect(belly(5.8)).toBeGreaterThan(0.95);
  });

  it("turns its ten-blade fan inside the shroud, under a swept fin and over a bumper", () => {
    const fan = all.filter((t) => t.material === "prop").flatMap((t) => t.p);
    expect(fan.length).toBeGreaterThan(0);
    const reach = Math.max(...fan.map((p) => Math.hypot(d(p[0]) - 10.57, p[1] - 1.89)));
    expect(reach).toBeGreaterThan(0.55);
    expect(reach).toBeLessThan(0.615);
    expect(Math.max(...fan.map((p) => Math.abs(p[2])))).toBeLessThan(0.18);
    // the duct stays open: no painted skin within the fan's circle
    const skin = all.filter((t) => t.material === "h145Red" && t.p.every((p) => Math.hypot(d(p[0]) - 10.57, p[1] - 1.89) < 0.6 && Math.hypot(d(p[0]) - 10.57, p[1] - 1.89) > 0.2));
    expect(skin.filter((t) => t.p.every((p) => d(p[0]) > 10.6))).toEqual([]);
    const white = all.filter((t) => t.material === "white" && t.p.every((p) => d(p[0]) > 9.5));
    expect(Math.max(...ys(white))).toBeGreaterThan(3.6);
    expect(Math.min(...ys(white))).toBeLessThan(0.85);
  });

  it("sweeps five blades back from an anticlockwise turn, under the domed cap", () => {
    expect(airbusH145Spec().main).toMatchObject({ blades: 5, dir: 1, r: 5.4 });
    const nodes = parseGlb(airbusH145().toGlb("t")).json.nodes!.filter((n) => /^rotor-blade-\d$/.test(n.name ?? ""));
    expect(nodes.length).toBe(5);
    const tips = all.filter((t) => t.material === "tipPaint").flatMap((t) => t.p);
    const r = (p: readonly number[]): number => Math.hypot(d(p[0]!) - MAST_D, p[2]!);
    expect(Math.max(...tips.map(r))).toBeCloseTo(5.4, 1);
    // seen from above an anticlockwise turn lowers the angle toward +Z: the tip trails at a larger one
    for (let i = 0; i < 5; i++) {
      const axis = (i * 2 * Math.PI) / 5 + Math.PI / 5 + 0.19;
      const off = (p: readonly number[]): number => { const a = Math.atan2(p[2]!, p[0]! - (11.69 / 2 - MAST_D)) - axis; return Math.atan2(Math.sin(a), Math.cos(a)); };
      const end = tips.filter((p) => r(p) > 5.38 && Math.abs(off(p)) < 0.3).map(off);
      expect(end.length, `blade ${i + 1}`).toBeGreaterThan(0);
      expect(Math.min(...end)).toBeGreaterThan(0.015);
    }
    const cap = solid.filter((t) => t.material === "h145Red" && Math.min(...ys([t])) > 3.38 && t.p.every((p) => r(p) < 0.4));
    expect(Math.max(...ys(cap))).toBeCloseTo(3.594, 2);
  });

  it("stands on two skids with cross tubes and turns its exhausts out of the cowling", () => {
    expect(Math.min(...ys(solid))).toBeGreaterThan(-0.011);
    for (const side of [-1, 1]) {
      const skid = own(all.filter((t) => t.material === "skid"), side);
      const ground = skid.filter((t) => Math.max(...ys([t])) < 0.1).flatMap((t) => t.p.map((p) => d(p[0])));
      expect(span(ground)).toBeGreaterThan(2.8);
      const pipe = own(all.filter((t) => t.material === "pipe" && within(t, 5.3, 6, 2.2, 2.8)), side).flatMap((t) => t.p.map((p) => Math.abs(p[2])));
      expect(Math.max(...pipe)).toBeGreaterThan(0.75);
    }
  });

  it("wears the photographed liveries", () => {
    const count = (ts: T[], mat: string, d0: number, d1: number, y0: number, y1: number): number[] => [-1, 1].map((s) => own(ts.filter((t) => t.material === mat && within(t, d0, d1, y0, y1)), s).length);
    // red over white with the lettering on both sides
    for (const n of count(all, "h145Mark", 3.85, 4.95, 0.7, 1.2)) expect(n, "DRF").toBeGreaterThan(20);
    for (const n of count(all, "white", 6.45, 8.5, 1.75, 2.12)) expect(n, "NOTARZT").toBeGreaterThan(40);
    for (const n of count(all, "white", 4.1, 5.03, 2.3, 2.62)) expect(n, "D-HXFA").toBeGreaterThan(30);
    for (const n of count(all, "flagGold", 3.4, 3.8, 2.3, 2.7)) expect(n, "flag").toBeGreaterThan(0);
    const police = tris(airbusH145({ livery: "police" }));
    for (const n of count(police, "h145Dark", 2.6, 4.4, 0.8, 1.25)) expect(n, "POLIZEI").toBeGreaterThan(40);
    expect(police.some((t) => t.material === "h145Blue" && within(t, 7, 9.5, 1.9, 2.4))).toBe(true);
    expect(police.some((t) => t.material === "flagGold")).toBe(false);
  });

  it.each(LIVERIES)("stays in budget without flicker or stray points in %s", (livery) => {
    for (const m of [airbusH145({ livery }), airbusH145Lod({ livery })]) {
      expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
      expect(tris(m).every((t) => t.p.every((p) => p.every(Number.isFinite)))).toBe(true);
    }
    expect(airbusH145({ livery }).triangleCount()).toBeLessThanOrEqual(10_000);
    expect(airbusH145Lod({ livery }).triangleCount()).toBeLessThanOrEqual(200);
  });
});
