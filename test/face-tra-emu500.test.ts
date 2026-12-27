// What names the TRA EMU500 at a glance (docs/models/tra-emu500.md; generator/traEmu500Nose.ts,
// traEmu500Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-tra-emu500";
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

describe("the EMU500's front", () => {
  const car = exterior({ unit: "endCar" }), ahead = car.filter((t) => t.p.every((p) => p[0] > 9.3));

  it("stands the gangway's frame well ahead of a blue face", () => {
    const frame = pointsOf(ahead, "frameBrown"), face = pointsOf(ahead, "white").filter((p) => p[1] > 1.8 && p[1] < 2.2 && Math.abs(p[2]) > 0.7);
    expect(span(frame, 0)[1] - span(face, 0)[1]).toBeGreaterThan(0.3);
    expect(span(frame.filter((p) => p[1] > 1.5), 2)[1]).toBeCloseTo(0.61, 1);
    expect(span(frame, 1)[1]).toBeCloseTo(3.35, 1);
    expect(pointsOf(ahead, "bellows").length).toBeGreaterThan(0);
  });

  it("turns a white line down beside the gangway to the hem", () => {
    const low = pointsOf(ahead, "white").filter((p) => p[1] < 1.3 && Math.abs(p[2]) < 1.2);
    for (const s of [1, -1]) {
      const line = low.filter((p) => p[2] * s > 0);
      expect(span(line, 1)[0]).toBeLessThan(1.1);
      expect(span(line, 2)[1] - span(line, 2)[0]).toBeLessThan(0.08);
    }
  });

  it("has two headlamps on the roof and one low at each side", () => {
    const lamps = pointsOf(ahead, "lampHead");
    expect(span(lamps.filter((p) => p[1] > 3), 2)[1]).toBeLessThan(0.3);
    expect(span(lamps.filter((p) => p[1] < 2), 2)[1]).toBeGreaterThan(0.7);
    expect(span(pointsOf(ahead, "tailLens"), 2)[1]).toBeGreaterThan(1.05);
  });

  it("folds the striped plough back at its sides", () => {
    const plough = pointsOf(ahead, "stripeYellow").filter((p) => p[1] < 1.03);
    const at = (a: number, b: number): number => span(plough.filter((p) => Math.abs(p[2]) >= a && Math.abs(p[2]) <= b), 0)[1];
    expect(at(0, 0.5) - at(1.35, 1.5)).toBeGreaterThan(0.15);
  });

  it("has the crew door on the left alone", () => {
    const rails = (s: number): number => pointsOf(car, "handrail").filter((p) => p[2] * s > 1.4 && p[1] > 1.4 && p[1] < 2.6 && p[0] > 7).length;
    expect(rails(-1)).toBeGreaterThan(0);
    expect(rails(1)).toBe(0);
  });
});

describe("the EMU500's cars", () => {
  it("have five saloon windows and six door leaves a side", () => {
    for (const unit of ["endCar", "pantographCar", "middleCar"]) for (const s of [1, -1] as const) {
      const panes = shapes(exterior({ unit }), "glass", [2.1, 2.95], s);
      expect(panes.filter((p) => p[1] - p[0] > 1).length, unit).toBe(5);
      expect(panes.filter((p) => p[1] - p[0] < 0.35).length, unit).toBe(6);
    }
  });

  it("have the oval window ahead on the pantograph car and behind on the other trailer", () => {
    const at = (unit: string): number => { const x = span(pointsOf(exterior({ unit }), "paleGlass"), 0); return (x[0] + x[1]) / 2; };
    expect(at("pantographCar")).toBeGreaterThan(7);
    expect(at("middleCar")).toBeLessThan(-7);
    expect(pointsOf(exterior({ unit: "endCar" }), "paleGlass").length).toBe(0);
  });

  it("carry the pantograph on the pantograph car alone, over its leading end", () => {
    const [x0, x1] = span(pointsOf(exterior({ unit: "pantographCar" }), "carbon"), 0);
    expect((x0 + x1) / 2).toBeGreaterThan(5);
    for (const unit of ["endCar", "middleCar"]) expect(pointsOf(exterior({ unit }), "carbon").length, unit).toBe(0);
  });

  it("mark every pane as glass and name no opaque paint after one", () => {
    for (const unit of ["endCar", "pantographCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      expect(model.groups.has("glass"), unit).toBe(true);
    }
  });
});

describe("the EMU500's train", () => {
  it("has one pantograph, on its second car, at any length", () => {
    for (const cars of ["3", "4"]) {
      const tris = exterior({ unit: "train", cars }), [x0, x1] = span(pointsOf(tris, "carbon"), 0), front = (Number(cars) * 20.33) / 2;
      expect(x1 - x0, cars).toBeLessThan(1.5);
      expect(front - x1, cars).toBeGreaterThan(20.33);
      expect(front - x0, cars).toBeLessThan(30);
    }
  });

  it("is never longer than the real set", () => {
    const p = DESIGNS.get(ID)!.params!.find((q) => q.name === "cars") as unknown as { values?: unknown[]; max?: number };
    expect(p.max ?? Math.max(...(p.values as Array<string | { value: string }>).map((v) => Number(typeof v === "string" ? v : v.value)))).toBe(4);
  });
});
