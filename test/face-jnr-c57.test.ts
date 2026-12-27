// What tells the JNR C57 from the C62 and the D51 (docs/models/jnr-locos.md, "The C57"): the 4-6-2 axles at the
// photographed places, the slim boiler with one dome casing, the heater's drum in brass straps on the front deck,
// deflectors whose foot follows the white-edged board, and the board broken off for the pump.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { jnrC57, jnrC57Lod, jnrSteamSpec } from "../generator/jpLocos";
import { C57_BOARD, C57_ENGINE, C57_HALF, C57_LENGTH, C57_RB, GAP } from "../generator/jnrC57Parts";

const ID = "proc-vehicle-jnr-c57";
const load = (v: Record<string, string>) => {
  const m = jnrC57(v);
  const bytes = m.toGlb("t", "vehicle");
  const { json, bin } = parseGlb(bytes);
  return { m, bytes, tris: collectTriangles(json, bin) as Tri[] };
};
const engine = load({ unit: "locomotive" });
const red = load({ unit: "locomotive", engine: "c1" });
const tender = load({ unit: "tender" });
const X = (x: number) => C57_ENGINE / 2 - x;
const points = (tris: Tri[], mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);

describe("the JNR C57", () => {
  it("is 20.28 m with its tender, 3.945 m high, within the budgets", () => {
    const [e, t] = [jnrSteamSpec(ID), jnrSteamSpec(ID, { unit: "tender" })];
    expect(e.heads[1] + t.heads[1]).toBeCloseTo(C57_LENGTH, 5);
    expect(max(engine.tris.flatMap((q) => q.p.map((p) => p[1])))).toBeCloseTo(3.945, 2);
    for (const u of [engine, red, tender]) expect(u.m.triangleCount()).toBeLessThanOrEqual(16000);
    for (const unit of ["locomotive", "tender"]) expect(jnrC57Lod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
  });

  it("runs as a 4-6-2: three box drivers of 1,750 mm at 1.9 m, two carrying axles ahead and one behind", () => {
    const g = jnrSteamSpec(ID).gear;
    const coupled = g.engines[0]!.coupled;
    expect(coupled).toEqual([2, 3, 4]);
    expect(coupled.map((i) => [g.wheels[i]!.d, g.wheels[i]!.box])).toEqual([[1.75, true], [1.75, true], [1.75, true]]);
    expect(g.wheels[3]!.x - g.wheels[2]!.x).toBeCloseTo(1.9, 5);
    expect(g.wheels[4]!.x - g.wheels[3]!.x).toBeCloseTo(1.9, 5);
    expect(g.wheels).toHaveLength(6);
    expect(engine.m.rig!.supports).toHaveLength(3);
    expect(tender.m.rig!.supports).toHaveLength(2);
  });

  it("carries the white edge from the beam up the slope to the board, and breaks the board off for the pump", () => {
    const edge = points(engine.tris, "lining");
    for (const [x, y] of C57_BOARD) expect(edge.some((p) => Math.abs(p[0] - X(x)) < 0.01 && Math.abs(p[1] - y) < 0.01), `${x}`).toBe(true);
    const inGap = edge.filter((p) => p[0] < X(GAP[0]) - 0.01 && p[0] > X(GAP[1]) + 0.01);
    expect(inGap).toEqual([]);
    // the pump on the right stands up through the gap
    const pump = points(engine.tris, "fitting").filter((p) => p[2] > 1 && p[0] < X(GAP[0]) && p[0] > X(GAP[1]));
    expect(max(pump.map((p) => p[1]))).toBeGreaterThan(C57_RB + 0.2);
  });

  it("keeps the deflectors over the running board, clear of the cylinder block", () => {
    const plate = engine.tris.filter((t) => t.material === "sheet" && t.p.every((p) => Math.abs(p[2]) > C57_HALF + 0.015)).flatMap((t) => t.p);
    expect(plate.length).toBeGreaterThan(20);
    for (const p of plate.filter((q) => q[0] < X(1.62))) expect(p[1]).toBeGreaterThan(C57_RB - 0.01);
  });

  it("lays the feedwater heater across the deck in two brass straps", () => {
    const straps = points(engine.tris, "brass").filter((p) => p[0] > X(1.0) && p[1] < 1.7);
    expect(min(straps.map((p) => Math.abs(p[2])))).toBeCloseTo(0.62, 2);
    expect(max(straps.map((p) => p[0])) - min(straps.map((p) => p[0]))).toBeCloseTo(0.446, 1);
  });

  it("tells its two engines apart by the plates and pipes", () => {
    expect(jnrSteamSpec(ID, { engine: "c1" }).palette.plate!.color).toBe("#b0252a");
    expect(jnrSteamSpec(ID).palette.plate!.color).toBe("#17181a");
    expect(points(engine.tris, "copper").length).toBeGreaterThan(points(red.tris, "copper").length);
  });

  it("shows no face lying on another", () => {
    for (const u of [engine, red, tender]) expect(findCoplanarOverlaps(u.bytes)).toEqual([]);
  });
});
