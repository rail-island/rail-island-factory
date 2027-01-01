// What makes the NS 3700 "Jumbo" recognisable (docs/models/netherlands-trains.md "3700").

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { NS3700_LENGTH, ns3700Spec } from "../generator/nl3700";
import { readTriangles } from "../generator/renderGlbThumb";
import { ns3700, ns3700Lod } from "../generator/worldSteamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const m = ns3700({ unit });
  const glb = toGlb("proc-vehicle-ns-3700", m);
  return { m, glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
const [EL, TL] = [12.18, 6.3];
/** Triangles of a material wholly inside a box of source metres: x behind the front buffer heads, y, z (the right side positive). */
const within = (tris: Tris, half: number, mat: string, x: [number, number], y: [number, number], z: [number, number] = [-9, 9]) =>
  tris.filter((t) => t.material === mat && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));

describe("the NS 3700", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const on = (mat: string, x: [number, number], y: [number, number], z?: [number, number]) => within(engine.tris, EL / 2, mat, x, y, z);

  it("has a black chimney on a flared foot with a wide flared copper cap", () => {
    const cap = on("copper", [2.3, 3.3], [4.2, 4.6]);
    expect(size(cap)[0]).toBeGreaterThan(0.6);
    expect(triBounds(cap).max[1]).toBeCloseTo(4.52, 2);
    const width = (y0: number, y1: number) => size(on("smokebox", [2.3, 3.3], [y0, y1]))[2];
    const stem = width(3.85, 4.3);
    expect(stem).toBeLessThan(0.45);
    expect(size(cap)[2] / stem).toBeGreaterThan(1.4);
    // the foot on the smokebox spreads past the stem
    expect(width(3.69, 3.95) / stem).toBeGreaterThan(1.3);
  });

  it("sweeps the smokebox's sides inward in a curve down to the board, without a square saddle", () => {
    const skin = engine.tris.filter((t) => t.material === "smokebox").flatMap((t) => t.p).filter((q) => EL / 2 - q[0] > 1.94 && EL / 2 - q[0] < 3.57);
    const half = (a: number, b: number) => Math.max(...skin.filter((q) => q[1] >= a && q[1] <= b).map((q) => q[2]));
    expect(half(2.6, 2.9)).toBeGreaterThan(0.92);
    expect(half(2.15, 2.25)).toBeLessThan(0.8);
    expect(half(1.95, 2.02)).toBeLessThan(0.67);
    expect(half(1.72, 1.9)).toBeLessThan(0.64);
  });

  it("drives the leading coupled axle and shows a lever, not a valve gear, by the crosshead", () => {
    const [e] = ns3700Spec("locomotive").gear.engines;
    expect(e!.main).toBe(2);
    expect(e!.valveGear).toBe(false);
    const names = engine.m.animations().flatMap((c) => c.tracks.map((t) => t.node));
    for (const s of ["right", "left"]) for (const part of ["coupling-rod", "main-rod", "crosshead", "swing-lever", "swing-link"]) expect(names).toContain(`${part}-${s}`);
    // the coupling rod is a fluted bar with big ends, reaching all three drivers
    const rod = engine.tris.filter((t) => t.material === "rod" && t.p.every((q) => q[2] > 0.88 && q[2] < 0.99 && q[1] > 0.5 && q[1] < 1.4));
    expect(size(rod)[0]).toBeGreaterThan(4.2);
  });

  it("keeps the lever's foot a link's length from the crosshead through a whole turn", () => {
    const [clip] = engine.m.animations();
    const swing = ns3700Spec("locomotive").gear.engines[0]!.swing!;
    const track = (node: string, path: string) => clip!.tracks.find((t) => t.node === node && t.path === path)!.values;
    const head = track("crosshead-right", "translation");
    const link = track("swing-link-right", "translation");
    expect(link).toEqual(head);
    const turn = track("swing-lever-right", "rotation");
    const angles = Array.from({ length: turn.length / 4 }, (_, i) => 2 * Math.asin(turn[i * 4 + 2]!));
    // it swings with the 660 mm stroke and comes back
    expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan((0.5 * 0.66) / swing.length);
    expect(angles[angles.length - 1]).toBeCloseTo(angles[0]!, 6);
  });

  it("carries the air pump and reversing rod on the right, the heater and feed pump on the left", () => {
    // the pump's ribbed cylinder outside the splashers
    expect(on("black", [6.95, 7.4], [1.7, 2.9], [0.97, 1.4]).length).toBeGreaterThan(60);
    expect(size(on("doorRing", [5, 8.7], [2.2, 2.7], [0.9, 1]))[0]).toBeGreaterThan(3.4);
    expect(size(on("paint", [5.2, 6.9], [1.8, 2.25], [-1.4, -0.96]))[0]).toBeGreaterThan(1.4);
    expect(on("paint", [7.4, 8.1], [1.7, 2.95], [-1.4, -0.96]).length).toBeGreaterThan(60);
    expect(on("paint", [5.2, 6.9], [1.8, 2.25], [1.0, 1.4])).toHaveLength(0);
  });

  it("wears polished brass on the dome, the valve casing, the lamps and two splashers a side", () => {
    expect(triBounds(on("brass", [5, 6.2], [3.3, 4.5])).max[1]).toBeCloseTo(4.36, 2);
    expect(on("brass", [8.9, 9.7], [3.6, 4.25]).length).toBeGreaterThan(100);
    for (const x of [6.258, 8.392]) expect(triBounds(on("brass", [x - 1, x + 1], [1.67, 2.15], [0.95, 0.965])).max[1]).toBeCloseTo(2.1, 1);
    expect(on("brass", [9.9, 11.5], [1.67, 2.15], [0.95, 0.965])).toHaveLength(0);
  });

  it("carries No 3737 on the red beam, its plate on the cab, NS 3737 on the tender's back", () => {
    expect(size(on("beam", [0.5, 0.9], [0.8, 1.45]))[2]).toBeCloseTo(2.56, 2);
    const digits = on("white", [0.55, 0.65], [1.1, 1.35], [-1, 0]);
    expect(digits.length).toBeGreaterThan(20);
    for (const s of [-1, 1]) expect(engine.tris.filter((t) => t.material === "plateText" && t.p.every((q) => q[2] * s > 1.43)).length).toBeGreaterThan(20);
    expect(within(tender.tris, TL / 2, "plateText", [5.4, 5.5], [1.8, 2.2]).length).toBeGreaterThan(20);
  });

  it("pulls a flat-sided tender whose coal plates stand inboard with curved ends", () => {
    const paint = tender.tris.filter((t) => t.material === "paint").flatMap((t) => t.p);
    const half = (a: number, b: number) => Math.max(...paint.filter((q) => q[1] >= a && q[1] <= b).map((q) => Math.abs(q[2])));
    expect(half(1.4, 2.7) - half(2.95, 3.4)).toBeGreaterThan(0.3);
    const top = (x: number) => Math.max(...paint.filter((q) => Math.abs(TL / 2 - q[0] - x) < 0.12).map((q) => q[1]));
    expect(top(4.4) - top(5.25)).toBeGreaterThan(0.5);
    expect(ns3700Spec("tender").gear.wheels.map((w) => w.d)).toEqual([1.22, 1.22, 1.22]);
  });

  it("stays in the budget, closed and free of flicker, with a distant model, 18.48 m long with its tender", () => {
    expect(NS3700_LENGTH).toBeCloseTo(18.48, 6);
    for (const [unit, b, length] of [["locomotive", engine, EL], ["tender", tender, TL]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 2);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      expect(readTriangles(toGlb("lod", ns3700Lod({ unit }))).length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0.6, 0.6, -1], [-1, 0.1, 0.05]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
