// What makes the FS Treno Azzurro recognisable (docs/models/fs-treno-azzurro.md; generator/fsTrenoAzzurro.ts): the
// E.646's face with the blue sweeping down to the emblem, its two halves and hoods, and the coaches' roof over the
// narrower entrances.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS, designGlb } from "../generator/generate";
import { COACH_LENGTH, TIPO_1959, windowsOf } from "../generator/fsTipo1959";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-fs-treno-azzurro";
const UNITS = ["locomotive", "coach", "firstClass"] as const;
type Unit = (typeof UNITS)[number];
type P = readonly [number, number, number];
const d = DESIGNS.get(ID)!;
const glbs = new Map(UNITS.map((unit) => [unit, designGlb(ID, { unit })]));
const tris = new Map(UNITS.map((unit) => [unit, readTriangles(glbs.get(unit)!)]));
const of = (unit: Unit, mat?: string): P[] => tris.get(unit)!.filter((t) => !mat || t.material === mat).flatMap((t) => t.p.map((p): P => [p[0]!, p[1]!, p[2]!]));
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((a, p) => Math.max(a, p[k]), -Infinity);

describe("the Treno Azzurro's E.646", () => {
  it("has the drawing's length, rides three bogies and bends over the middle one", () => {
    expect(max(of("locomotive"), 0) * 2).toBeCloseTo(18.29, 2);
    const rig = d.build().rig!;
    expect(rig.sections).toHaveLength(2);
    expect(rig.supports!.map((s) => s.sections)).toEqual([[1], [0, 1], [0]]);
  });

  it("sweeps the screens' blue down to the emblem", () => {
    // the celeste on the face's front plane reaches lower in the middle than at the corner
    const face = of("locomotive", "celeste").filter((p) => p[0] > 7.9 && p[1] > 2.1);
    const top = (z0: number, z1: number): number => max(face.filter((p) => Math.abs(p[2]) >= z0 && Math.abs(p[2]) <= z1), 1);
    expect(top(0, 0.35)).toBeCloseTo(2.165, 2);
    expect(top(0.7, 0.8)).toBeCloseTo(2.42, 2);
    expect(top(1.45, 1.5)).toBeGreaterThan(2.77);
  });

  it("carries the red beam ahead of the face and tall hoods on both halves", () => {
    expect(max(of("locomotive", "red").filter((p) => p[1] > 1.2), 0)).toBeGreaterThan(max(of("locomotive", "glass"), 0) + 0.1);
    for (const e of [1, -1]) expect(max(of("locomotive", "roof").filter((p) => p[0] * e > 0.2 && p[0] * e < 3.9), 1)).toBeCloseTo(4.27, 2);
  });

  it("raises the rear pantograph only", () => {
    expect(max(of("locomotive").filter((p) => p[1] > 5), 0)).toBeLessThan(0);
    expect(max(of("locomotive", "armRed"), 0)).toBeGreaterThan(7);
  });
});

describe("the Treno Azzurro's coaches", () => {
  it("run the roof on over entrances narrower than the body", () => {
    for (const unit of ["coach", "firstClass"] as const) {
      expect(max(of(unit), 0) * 2).toBeCloseTo(COACH_LENGTH, 2);
      const end = (mat: string): P[] => of(unit, mat).filter((p) => p[0] > 10.4);
      expect(max(end("roof"), 2)).toBeCloseTo(1.45, 1);
      expect(max(end("celeste"), 2)).toBeLessThan(1.12);
    }
  });

  it("have eleven windows a side, the outer ones narrow, wider ones in first class", () => {
    const w = (unit: string): number[] => windowsOf(TIPO_1959[unit]!).map(([a, b]) => b - a);
    for (const unit of ["coach", "firstClass"]) {
      expect(w(unit)).toHaveLength(11);
      expect(w(unit)[0]).toBeLessThan(w(unit)[1]!);
    }
    expect(w("firstClass")[5]).toBeGreaterThan(w("coach")[5]!);
  });

  it("marks the first class alone with a yellow line under the roof", () => {
    const line = (unit: Unit): number => of(unit, "yellow").filter((p) => p[1] > 3.1).length;
    expect(line("firstClass")).toBeGreaterThan(0);
    expect(line("coach")).toBe(0);
  });

  it("open their doors on both sides", () => {
    expect(d.build({ unit: "coach" }).animations().filter((c) => c.name.startsWith("doors-")).map((c) => c.name).sort()).toEqual(["doors-left", "doors-right"]);
  });
});

it.each(UNITS)("%s: in budget, no face on another, its distant model too", (unit) => {
  const m = d.build({ unit });
  expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(unit === "locomotive" ? 20_000 : 16_000);
  expect(findCoplanarOverlaps(glbs.get(unit)!)).toEqual([]);
  expect(d.buildLod({ unit }).triangleCount()).toBeLessThanOrEqual(200);
});
