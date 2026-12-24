// What tells the Indian WP from any other Pacific (docs/models/india-trains.md): the deep bullet nose with the lamp
// in its point, valances that stay narrow and fall steeply past the cylinders, the piston valve over the cylinder
// in one casing, full valve gear, the crowned chimney, the tender's roof; and both liveries' photographed numbers.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { sweepEdges } from "../generator/inWpNose";
import { WP, WP_LIVERIES } from "../generator/inWpParts";
import { irWp, irWpLod } from "../generator/worldSteamLocos";
import { insideSeen } from "./collision";

const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
const X = (x: number) => WP.end / 2 - x;

const model = (unit: string, livery: string) => {
  const built = irWp({ unit, livery });
  const bytes = built.toGlb("t", "vehicle");
  const { json, bin } = parseGlb(bytes);
  const tris: Tri[] = collectTriangles(json, bin);
  return { built, bytes, json, tris, of: (mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p) };
};

describe.each(["black", "greenYellow"])("the WP class, %s", (livery) => {
  const engine = model("locomotive", livery);
  const tender = model("tender", livery);

  it("keeps its length, is centred across and within its triangle budget", () => {
    for (const [m, length, unit] of [[engine, WP.end, "locomotive"], [tender, WP.tenderEnd, "tender"]] as const) {
      const all = m.tris.flatMap((t) => t.p);
      expect(max(all.map((p) => p[0]))).toBeCloseTo(length / 2, 2);
      expect(min(all.map((p) => p[0]))).toBeCloseTo(-length / 2, 2);
      expect(max(all.map((p) => p[2]))).toBeCloseTo(-min(all.map((p) => p[2])), 3);
      expect(m.tris.length).toBeLessThanOrEqual(16000);
      expect(irWpLod({ unit, livery }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });

  it("has a nose nearly as deep as its radius, full at the ring, the lamp sunk in its point", () => {
    const nose = engine.of("jacket").filter((p) => p[0] > X(WP.boiler.ring));
    expect(max(nose.map((p) => p[0])) - X(WP.boiler.ring)).toBeGreaterThan(0.8 * WP.boiler.r);
    // at half its depth it still has most of its radius: a bullet, no cone
    const half = nose.filter((p) => p[0] > X(WP.boiler.ring) + 0.5);
    expect(max(half.map((p) => Math.hypot(p[1] - WP.boiler.y, p[2])))).toBeGreaterThan(0.8 * WP.boiler.r);
    const lens = engine.of("lampHead").filter((p) => Math.hypot(p[1] - WP.nose.lampY, p[2]) < 0.3);
    const rim = engine.of("chrome").filter((p) => Math.hypot(p[1] - WP.nose.lampY, p[2]) < 0.3);
    expect(max(rim.map((p) => p[0])) - max(lens.map((p) => p[0]))).toBeGreaterThan(0.05);
    expect(max(lens.map((p) => p[0]))).toBeGreaterThan(max(nose.map((p) => p[0])));
  });

  it("falls from the level board to the beam ahead of the cylinders, on narrow valances", () => {
    const { outer } = sweepEdges(livery === "black");
    expect(outer[0]![0]).toBeLessThan(WP.cylinder.x0);
    for (let i = 1; i < outer.length; i++) expect(outer[i]![1]).toBeLessThanOrEqual(outer[i - 1]![1] + 0.011);
    expect(outer[0]![1] - outer[outer.length - 1]![1]).toBeGreaterThan(0.9);
    const zs = engine.of("trim").filter((p) => p[0] > X(1.5) && p[0] < X(1.0) && p[1] < 2 && Math.abs(p[2]) > 1.2).map((p) => Math.abs(p[2]));
    expect(max(zs) - min(zs)).toBeLessThan(0.05);
  });

  it("carries the valve over the cylinder in one casing and the whole valve gear on both sides", () => {
    const clad = engine.of("clad").filter((p) => p[0] < X(WP.cylinder.x0) + 0.01 && p[0] > X(WP.cylinder.x1) - 0.01);
    expect(max(clad.map((p) => p[1])) - min(clad.map((p) => p[1]))).toBeGreaterThan(1.3);
    const names = JSON.stringify(engine.json.nodes);
    for (const side of ["left", "right"]) for (const rod of ["coupling-rod", "main-rod", "crosshead", "eccentric-rod", "expansion-link", "radius-rod", "combination-lever", "union-link"]) expect(names).toContain(`${rod}-${side}`);
  });

  it("blows its smoke out of the crowned chimney", () => {
    const smoke = engine.built.emitters().find((e) => e.kind === "smoke")!;
    expect(smoke.at[0]).toBeCloseTo(X(WP.chimney.x), 3);
    expect(smoke.at[2]).toBe(0);
    const crown = engine.of("crown").filter((p) => p[0] > X(3.3));
    expect(max(crown.map((p) => p[1]))).toBeGreaterThan(max(engine.of("casing").map((p) => p[1])) + 0.2);
  });

  it("wears its photographed number on beam and cab, and a tail lamp on the tender", () => {
    expect(WP_LIVERIES[livery]!.number).toBe(livery === "black" ? "7200" : "7161");
    const text = engine.of("numberYellow");
    expect(text.some((p) => p[0] > X(0.7))).toBe(true);
    const plate = livery === "black" ? text : engine.of("dark");
    for (const s of [1, -1]) expect(plate.some((p) => s * p[2] > WP.cab.half && p[0] < X(WP.cab.x0))).toBe(true);
    expect(Object.values(tender.built.lamps()?.materials ?? {}).map((l) => l.role)).toContain("tail");
    expect(Object.values(engine.built.lamps()?.materials ?? {}).map((l) => l.role)).toContain("head");
  });

  it("shows no face lying on another and no open body", () => {
    for (const [m, unit] of [[engine, "locomotive"], [tender, "tender"]] as const) {
      expect(findCoplanarOverlaps(m.bytes)).toEqual([]);
      expect(findCoplanarOverlaps(irWpLod({ unit, livery }).toGlb("t", "vehicle"))).toEqual([]);
      const at = m.tris.map((t) => t.p);
      for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [0, -0.4, 1], [0.6, -0.4, 1], [-0.6, -0.4, -1], [-1, -0.1, 0.05]] as Array<[number, number, number]>) {
        expect(insideSeen(at, dir, 0.04).filter((p) => p[1] > 2.1).length).toBeLessThanOrEqual(5);
      }
    }
  });
});
