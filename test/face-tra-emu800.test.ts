// What tells the EMU800 from other commuter units, and its cars from one another
// (docs/models/tra-emu800.md; generator/traEmu800.ts, traEmu800Nose.ts, traEmu800Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-emu800";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const corners = (tris: readonly Tri[]): P[] => tris.flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));

describe("the EMU800's end car", () => {
  const tris = exterior({ unit: "endCar" });
  const tip = span(corners(tris), 0)[1];
  /** The points of a material as [d behind the front, height, side], over the first `to` metres. */
  const points = (mat: string, to = 99): P[] => corners(tris.filter((t) => t.material === mat)).map((p): P => [tip - p[0], p[1], p[2]]).filter((p) => p[0] < to);
  const outward = (ps: readonly P[]): P[] => ps.map((p): P => [p[0], p[1], Math.abs(p[2])]);

  it("smiles: a blue face ending in a curve low on the nose, a yellow crescent under it", () => {
    const blue = points("blue"), yellow = points("yellow", 1.6);
    const lowest = (ps: readonly P[], z0: number, z1: number): number => span(outward(ps).filter((p) => p[2] >= z0 && p[2] <= z1), 1)[0];
    expect(lowest(blue, 0, 0.1)).toBeCloseTo(1.49, 1);
    expect(lowest(yellow, 0, 0.1)).toBeCloseTo(1.17, 1);
    // both climb toward the corners
    expect(lowest(blue, 0.95, 1.1)).toBeGreaterThan(1.8);
    expect(lowest(yellow, 1.15, 1.25)).toBeGreaterThan(1.7);
    // and the blue goes on over the crown
    expect(span(blue, 1)[1]).toBeGreaterThan(3.7);
  });

  it("sets two pairs of round lamps under the windscreen, the red ones outside, and two lamps beside the sign over it", () => {
    const pane = span(points("screenGlass"), 1), head = points("lampHead"), red = points("lampRed");
    for (const s of [1, -1]) {
      const low = head.filter((p) => p[2] * s > 0 && p[1] < pane[0]), high = head.filter((p) => p[2] * s > 0 && p[1] > pane[1]);
      expect(low.length).toBeGreaterThan(0);
      expect(high.length).toBeGreaterThan(0);
      expect(span(outward(red.filter((p) => p[2] * s > 0)), 2)[0]).toBeGreaterThan(span(outward(low), 2)[1]);
    }
    expect(span(points("signAmber"), 1)[0]).toBeGreaterThan(pane[1]);
  });

  it("carries the 800 with its cyclist on both sides of the nose, the right way round on each", () => {
    for (const s of [1, -1]) {
      const mark = points("markBlue", 2.2).filter((p) => p[2] * s > 0), [d0, d1] = span(mark, 0);
      expect(span(mark, 1)[0]).toBeLessThan(1.5);
      // the cyclist's head, the mark's highest point, is at the reader's right
      const top = mark.reduce((a, p) => (p[1] > a[1] ? p : a));
      expect(top[1]).toBeGreaterThan(2.0);
      expect(Math.abs(top[0] - (s < 0 ? d1 : d0))).toBeLessThan(0.15);
    }
  });

  it("runs a yellow stripe over a blue one along the steel below the windows, not over the nose", () => {
    const yellow = points("stripeYellow"), blue = points("stripeBlue");
    expect(span(yellow, 1)[0]).toBeCloseTo(span(blue, 1)[1], 2);
    expect(span(yellow, 0)[0]).toBeGreaterThan(2.1);
    expect(span(yellow, 0)[1]).toBeGreaterThan(20);
  });
});

describe("the EMU800's intermediate cars", () => {
  const of = (unit: string): Tri[] => exterior({ unit });
  const top = (unit: string): number => span(corners(of(unit)), 1)[1];
  it("raises a pantograph on the pantograph car, none on the motor car", () => {
    expect(top("pantographCar")).toBeGreaterThan(5.5);
    expect(top("middleCar")).toBeLessThan(4.2);
  });

  it("hangs the deep plate of the motors on the motor car's bogies alone", () => {
    const low = (unit: string): number => corners(of(unit).filter((t) => t.material === "bogieLight")).filter((p) => p[1] < 0.35).length;
    expect(low("middleCar")).toBeGreaterThan(low("pantographCar"));
  });

  it("stands every wheel on a flat of its tread, over the game's rails", () => {
    for (const unit of ["endCar", "middleCar", "pantographCar"]) {
      const tread = corners(of(unit).filter((t) => t.material === "tread"));
      expect(span(tread, 1)[0], unit).toBeCloseTo(0, 3);
      const foot = tread.filter((p) => p[1] < 0.001);
      // two ends of a flat on each of four axles
      expect(new Set(foot.map((p) => p[0].toFixed(2))).size, unit).toBe(8);
      const z = span(foot.map((p): P => [p[0], p[1], Math.abs(p[2])]), 2);
      expect(z[0], unit).toBeCloseTo(0.665, 3);
      expect(z[1], unit).toBeCloseTo(0.8, 3);
    }
  });

  it("drives the motor cars alone", () => {
    const g = DESIGNS.get(ID)!.game!;
    expect(g.power).toBe(0);
    const at = (params: Record<string, string>) => g.variants!.find((v) => JSON.stringify(v.params) === JSON.stringify(params));
    expect(at({ unit: "middleCar" })!.power).toBe(880);
    expect(at({ unit: "train", cars: "8" })!.power).toBe(3520);
  });
});

describe("the EMU800's train", () => {
  it("couples two units of ED, EMA, EP and EMB, the second turned round", () => {
    const pts = corners(exterior({ unit: "train", cars: "8" }));
    const [x0, x1] = span(pts, 0);
    expect(x1 - x0).toBeGreaterThan(164);
    const heads = pts.filter((p) => p[1] > 5.5).map((p) => p[0]);
    const cars = new Set(heads.map((x) => Math.floor((x1 - x - 21.2) / 20.3) + 2));
    expect([...cars].sort()).toEqual([3, 6]);
    expect(Math.max(...heads) + Math.min(...heads)).toBeCloseTo(0, 1);
  });
});

it("marks every pane as glass and names no opaque paint after one", () => {
  for (const unit of ["endCar", "middleCar", "pantographCar"]) {
    const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
    for (const mat of model.groups.keys()) if (/glass|windscreen|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
  }
});
