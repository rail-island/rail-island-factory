// What tells JNR's 103 series, and its two faces from each other (docs/models/jp-emus.md, "The 103 series";
// generator/jnr103Nose.ts, jnr103Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-jnr-103";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);

/** What each livery's photographed car has: the windscreen's foot and head, the steel band, the pocket windows. */
const CARS = [
  { livery: "chuo", pane: [2.175, 2.795], band: false, pockets: 0 },
  { livery: "yamanote", pane: [2.457, 3.002], band: true, pockets: 7 },
];

for (const car of CARS) describe(`the 103's driving end, ${car.livery}`, () => {
  const tris = exterior({ unit: "endCar", livery: car.livery });
  // the coupler stands 0.25 m ahead of the face
  const face = span(tris.flatMap((t) => t.p as unknown as P[]), 0)[1] - 0.25;
  /** A material's triangles as points [d behind the face, height, side], over the first `to` metres. */
  const points = (mat: string, to = 1.2): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [face - p[0], p[1], p[2]])).filter((p) => p[0] < to);

  it("sinks the windscreen in a deep surround with wide pillars at its sides", () => {
    const pane = points("screenGlass"), [y0, y1] = span(pane, 1), [z0, z1] = span(pane, 2);
    // once it lay flush and nearly the full width
    expect(span(pane, 0)[0]).toBeGreaterThan(0.08);
    expect(y0).toBeCloseTo(car.pane[0]!, 2);
    expect(y1).toBeCloseTo(car.pane[1]!, 2);
    expect(z1 - z0).toBeLessThan(2.5);
    expect(span(pane.filter((p) => p[1] > y1 - 0.005), 2)[1]).toBeLessThan(z1 - 0.04);
  });

  it("keeps to one face: the steel band and the pocket windows belong to the high cab", () => {
    expect(points("steelBand").length > 0).toBe(car.band);
    // the panes on the skin behind the crew door as spans along the side; a pocket window is under half a sash's width
    const spans: Array<[number, number]> = [];
    for (const t of tris.filter((q) => q.material === "glass" && q.p.every((p) => p[2] > 1.395 && face - p[0] > 1.2)).sort((a, b) => Math.max(...b.p.map((p) => p[0])) - Math.max(...a.p.map((p) => p[0])))) {
      const d = t.p.map((p) => face - p[0]), a = Math.min(...d), b = Math.max(...d), last = spans[spans.length - 1];
      if (last && a < last[1] + 0.01) last[1] = Math.max(last[1], b); else spans.push([a, b]);
    }
    const n = spans.filter((q) => q[1] - q[0] < 0.4).length;
    // three pairs of sashes and the one at the rear end
    expect(spans.length - n).toBe(4);
    expect(n).toBe(car.pockets);
  });

  it("carries a coupler, pipes with their cocks and hoses in front of the bogie", () => {
    const head = points("coupler"), [y0, y1] = span(head, 1);
    expect(span(head, 0)[0]).toBeLessThan(-0.18);
    expect((y0 + y1) / 2).toBeGreaterThan(0.75);
    expect((y0 + y1) / 2).toBeLessThan(0.95);
    for (const mat of ["cockRed", "cockWhite", "cockYellow"]) {
      const at = points(mat);
      expect(span(at, 2)[0], mat).toBeLessThan(-1.0);
      expect(span(at, 2)[1], mat).toBeGreaterThan(1.0);
    }
    expect(span(points("hose", 0.5), 1)[0]).toBeLessThan(0.45);
    // the cross member hides the bogie's top from the front
    expect(span(points("under", 0.52).filter((p) => p[0] > 0.33), 2)[1]).toBeGreaterThan(1.2);
  });

  it("gives every door leaf a tall window with round corners", () => {
    // the first door on the right: 1.93 - 3.23 m behind the face
    const leaf = points("glass", 2.58).filter((p) => p[2] > 1.2 && p[2] < 1.4 && p[0] > 1.93);
    const [d0, d1] = span(leaf, 0), [y0, y1] = span(leaf, 1);
    expect(y1 - y0).toBeGreaterThan(1.9 * (d1 - d0));
    const top = span(leaf.filter((p) => p[1] > y1 - 0.003), 0);
    expect(top[1] - top[0]).toBeLessThan(0.75 * (d1 - d0));
  });
});

describe("the 103 series' cars", () => {
  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const livery of ["chuo", "yamanote"]) for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat) && !mat.startsWith("interior")) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      for (const mat of unit === "endCar" ? ["screenGlass", "glass"] : ["glass"]) expect(model.groups.has(mat), `${unit} ${mat}`).toBe(true);
    }
  });

  it("puts both faces on the train, each livery with its own", () => {
    for (const car of CARS) {
      const tris = exterior({ unit: "train", cars: "4", livery: car.livery });
      const x = tris.filter((t) => t.material === "screenGlass").flatMap((t) => t.p);
      expect(span(x as unknown as P[], 0)[1] - span(x as unknown as P[], 0)[0]).toBeGreaterThan(79);
      expect(span(x as unknown as P[], 1)[0]).toBeCloseTo(car.pane[0]!, 2);
      expect(tris.some((t) => t.material === "steelBand")).toBe(car.band);
    }
  });
});
