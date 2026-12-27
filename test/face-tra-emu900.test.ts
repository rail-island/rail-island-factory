// What tells the TRA EMU900 from other commuter trains, and its cars from one another
// (docs/models/tra-emu900.md; generator/traEmu900.ts, traEmu900Nose.ts, traEmu900Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-emu900";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const corners = (tris: readonly Tri[]): P[] => tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
interface Built { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> }

describe("the EMU900's end car", () => {
  const tris = exterior({ unit: "endCar" });
  // the coupler stands 0.38 m ahead of the nose's tip
  const tip = span(corners(tris), 0)[1] - 0.38;
  /** A material's points as [d behind the tip, height, side]. */
  const points = (mat: string): P[] => corners(tris.filter((t) => t.material === mat)).map((p): P => [tip - p[0], p[1], p[2]]);
  const width = (ps: readonly P[], y0: number, y1: number): number => { const z = span(ps.filter((p) => p[1] >= y0 && p[1] <= y1), 2); return z[1] - z[0]; };

  it("draws a black mask with a waist between the windscreen and the lamps' horns", () => {
    const screen = points("mask"), bonnet = points("bonnet");
    expect(width(screen, 2.5, 2.85)).toBeCloseTo(2.2, 1);
    expect(width(screen, 2.19, 2.21)).toBeCloseTo(1.85, 1);
    expect(width(bonnet, 1.95, 2.05)).toBeCloseTo(2.2, 1);
    expect(width(bonnet, 1.33, 1.38)).toBeLessThan(1.4);
    expect(span(screen, 1)[1]).toBeCloseTo(3.48, 1);
  });

  it("smiles: a white strip, its ends higher than its middle, the ends the tail lights", () => {
    const white = points("stripWhite"), tail = points("stripTail"), all = [...white, ...tail];
    expect(width(all, 1, 2)).toBeCloseTo(1.12, 1);
    expect(span(tail, 1)[1]).toBeGreaterThan(span(white.filter((p) => Math.abs(p[2]) < 0.05), 1)[1] + 0.03);
    expect(Math.min(...tail.map((p) => Math.abs(p[2])))).toBeGreaterThan(0.25);
    const { palette } = DESIGNS.get(ID)!.build({ unit: "endCar" }) as unknown as Built;
    expect(palette.stripWhite!.lamp!.role).toBe("head");
    expect(palette.stripTail!.lamp!.role).toBe("tail");
  });

  it("turns the green stripe up to the horns on both sides", () => {
    for (const s of [1, -1]) {
      const own = points("green").filter((p) => p[2] * s > 0);
      expect(span(own.filter((p) => p[0] > 2), 1)[0]).toBeCloseTo(1.447, 2);
      expect(span(own.filter((p) => p[0] > 2), 1)[1]).toBeCloseTo(1.747, 2);
      expect(span(own.filter((p) => p[0] < 1), 1)[1]).toBeCloseTo(2.0, 1);
    }
  });

  it("leaves the skirt open round the coupler", () => {
    const skirt = points("silver").filter((p) => p[1] < 1.2 && p[1] > 0.6 && p[0] < 0.4);
    expect(Math.min(...skirt.map((p) => Math.abs(p[2])))).toBeGreaterThan(0.6);
    expect(points("couplerGrey").length).toBeGreaterThan(0);
  });

  it("has three double doors a side, and stands on flats of its wheels, not corners", () => {
    for (const s of [1, -1]) {
      const sills = points("sill").filter((p) => p[2] * s > 0).map((p) => p[0]);
      expect(new Set(sills.map((d) => Math.round((d - 5.64) / 5.41))).size).toBe(3);
    }
    const tread = points("tread"), foot = span(tread, 1)[0];
    expect(foot).toBeCloseTo(0, 3);
    const low = new Set(tread.filter((p) => p[1] < foot + 1e-3).map((p) => p[0].toFixed(2)));
    // four axles, two corners of a flat each
    expect(low.size).toBe(8);
  });
});

describe("the EMU900's cars and trains", () => {
  const top = (unit: string): number => span(corners(exterior({ unit })), 1)[1];
  it("raises a pantograph on the pantograph car, none on the motor car", () => {
    expect(top("pantographCar")).toBeGreaterThan(5.5);
    expect(top("middleCar")).toBeLessThan(4.05);
  });

  it("gives the motor car a small toilet window at its front end alone", () => {
    const glass = (unit: string): number => span(corners(exterior({ unit }).filter((t) => t.material === "glass")).filter((p) => p[0] > 7), 1)[0];
    expect(glass("middleCar")).toBeCloseTo(2.33, 1);
    expect(glass("pantographCar")).toBeLessThan(2.2);
  });

  it("keeps the set's order: the pantographs on cars 3 and 6", () => {
    const at = (cars: string): number[] => {
      const pts = corners(exterior({ unit: "train", cars })), x1 = span(pts, 0)[1];
      return [...new Set(pts.filter((p) => p[1] > 5.6).map((p) => Math.floor((x1 - p[0] - 21.58) / 20.3) + 2))].sort();
    };
    expect(at("3")).toEqual([2]);
    expect(at("4")).toEqual([3]);
    expect(at("8")).toEqual([3, 6]);
  });
});

it("keeps the green stripe in the distant model of every car and train", () => {
  const all: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "pantographCar" }, { unit: "train", cars: "4" }, { unit: "train", cars: "6" }, { unit: "train", cars: "8" }];
  for (const params of all) {
    const lod = DESIGNS.get(ID)!.buildLod!(params) as unknown as Built;
    expect([...lod.groups.keys()], JSON.stringify(params)).toContain("green");
  }
});

it("carries each door leaf's notice and handle on the leaf, so they slide with it", () => {
  interface Parts { groups: Map<string, { pos: number[]; part: number[] }>; parts: Array<{ name: string }> }
  const m = DESIGNS.get(ID)!.build({ unit: "endCar" }) as unknown as Parts;
  const riders = (mat: string, y0: number, y1: number): string[] => {
    const g = m.groups.get(mat)!, out: string[] = [];
    g.part.forEach((p, t) => { const y = [1, 4, 7].map((k) => g.pos[t * 9 + k]!); if (Math.min(...y) > y0 && Math.max(...y) < y1) out.push(p < 0 ? "body" : m.parts[p]!.name); });
    return out;
  };
  for (const names of [riders("white", 2.89, 2.92), riders("signBlue", 2.87, 2.94)]) {
    expect(new Set(names).size).toBe(12);
    for (const n of names) expect(n).toMatch(/door\d+-\d+$/);
  }
});
