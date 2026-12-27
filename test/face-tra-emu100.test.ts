// What names the TRA EMU100 at a glance (docs/models/tra-emu100.md; generator/traEmu100Nose.ts,
// traEmu100Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-emu100";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const pointsOf = (tris: readonly Tri[], mat: string): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [p[0], p[1], p[2]]));
/** The runs of a material's triangles along x on one side: how many separate shapes. */
function shapes(tris: readonly Tri[], mat: string, y: readonly [number, number], s: 1 | -1): Array<[number, number]> {
  const on = tris.filter((t) => t.material === mat && t.p.every((p) => p[2] * s > 1.2 && p[1] > y[0] && p[1] < y[1])).map((t): [number, number] => span(t.p as unknown as P[], 0)).sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const q of on) { const l = out[out.length - 1]; if (l && q[0] < l[1] + 0.05) l[1] = Math.max(l[1], q[1]); else out.push([q[0], q[1]]); }
  return out;
}

describe("the EMU100's front", () => {
  for (const unit of ["endCar", "drivingTrailer"]) {
    // the front wall stands 0.225 m behind the gangway's frame
    const ahead = exterior({ unit }).filter((t) => t.p.every((p) => p[0] > 9.3));

    it(`${unit}: frames a yellow gangway door proud of the front`, () => {
      const yellow = pointsOf(ahead, "yellow"), x = span(yellow.filter((p) => p[1] > 1.2), 0)[1];
      const frame = yellow.filter((p) => p[0] > x - 0.05 && p[1] > 0.7);
      expect(span(frame, 2)[1]).toBeCloseTo(0.6, 1);
      expect(span(frame, 1)[1]).toBeGreaterThan(2.9);
      const wall = span(pointsOf(ahead, "orange").filter((p) => p[1] < 2.2 && Math.abs(p[2]) < 1.1), 0)[1];
      expect(x - wall).toBeGreaterThan(0.18);
    });

    it(`${unit}: drops its orange stripes toward the gangway`, () => {
      const orange = pointsOf(ahead, "orange").filter((p) => p[0] > 9.7 && p[1] > 1.6 && p[1] < 2.3);
      for (const s of [1, -1]) {
        const at = (a: number, b: number): number => Math.max(...orange.filter((p) => p[2] * s > a && p[2] * s < b).map((p) => p[1]));
        expect(at(1.1, 1.5)).toBeGreaterThan(at(0.5, 0.75) + 0.15);
      }
    });

    it(`${unit}: has two headlamps together in the hood, and a plough low ahead`, () => {
      const lamps = pointsOf(ahead, "lampHead").filter((p) => p[1] > 3.4);
      expect(lamps.length).toBeGreaterThan(0);
      expect(span(lamps, 2)[1]).toBeLessThan(0.25);
      expect(span(pointsOf(ahead, "plough"), 1)[1]).toBeLessThan(0.95);
    });
  }
});

describe("the EMU100's cars", () => {
  it("have five saloon windows beside a cab and six without", () => {
    const count = (unit: string): number => shapes(exterior({ unit }), "glass", [1.9, 2.8], -1).filter((s) => s[1] - s[0] > 1.5).length;
    expect(count("endCar")).toBe(5);
    expect(count("drivingTrailer")).toBe(5);
    expect(count("motorCar")).toBe(6);
    expect(count("middleCar")).toBe(6);
  });

  it("lower the roof for the pantograph behind the power trailer's cab alone", () => {
    const roof = (unit: string): number => {
      const over = pointsOf(exterior({ unit }), "roofGrey").filter((p) => p[0] > 5.5 && p[0] < 9 && Math.abs(p[2]) < 0.05);
      return over.length ? span(over, 1)[0] : Infinity;
    };
    expect(roof("endCar")).toBeLessThan(3.55);
    expect(roof("drivingTrailer")).toBeGreaterThan(3.7);
  });

  it("carry the pantograph on the end car, not on the motor car", () => {
    const [x0, x1] = span(pointsOf(exterior({ unit: "endCar" }), "carbon"), 0);
    expect((x0 + x1) / 2).toBeGreaterThan(5);
    for (const unit of ["motorCar", "middleCar", "drivingTrailer"]) expect(pointsOf(exterior({ unit }), "carbon").length, unit).toBe(0);
  });

  it("mark every pane as glass and name no opaque paint after one", () => {
    for (const unit of ["endCar", "motorCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      expect(model.groups.has("glass"), unit).toBe(true);
    }
  });
});

describe("the EMU100's train", () => {
  it("has one pantograph, on its first car, at any length", () => {
    for (const cars of ["3", "5"]) {
      const tris = exterior({ unit: "train", cars }), [x0, x1] = span(pointsOf(tris, "carbon"), 0);
      expect(x1 - x0, cars).toBeLessThan(1.5);
      expect((Number(cars) * 20.09) / 2 - x1, cars).toBeLessThan(8);
    }
  });

  it("is never longer than the real set", () => {
    const p = DESIGNS.get(ID)!.params!.find((q) => q.name === "cars") as unknown as { values?: unknown[]; max?: number };
    expect(p.max ?? Math.max(...(p.values as Array<string | { value: string }>).map((v) => Number(typeof v === "string" ? v : v.value)))).toBe(5);
  });
});
