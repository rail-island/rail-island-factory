// What tells the Vande Bharat from the other high-speed trains (docs/models/india-trains.md;
// generator/inVandeBharatNose.ts, inVandeBharatCar.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-ir-vande-bharat";
type P = readonly [number, number, number];

for (const livery of ["whiteBlue", "saffron"]) describe(`the Vande Bharat's end car, ${livery}`, () => {
  const tris = readTriangles(designGlb(ID, { unit: "endCar", livery })).filter((t) => !t.interior);
  const tip = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  /** The points of a material as [d behind the tip, height, side], over the first `to` metres. */
  const points = (mat: string, to = 3.5): P[] => tris.filter((t: Tri) => t.material === mat).flatMap((t) => t.p.map((p): P => [tip - p[0], p[1], p[2]])).filter((p) => p[0] < to);
  const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];
  const widthAt = (ps: readonly P[], y: number): number => Math.max(...ps.filter((p) => Math.abs(p[1] - y) < 0.05).map((p) => Math.abs(p[2])));

  it("rakes a tall trapezoid pane under a deep black forehead", () => {
    const pane = points("screenGlass");
    const [y0, y1] = span(pane, 1), [d0, d1] = span(pane, 0);
    expect(y1 - y0).toBeGreaterThan(0.7);
    // no flatter than 1.4 along to 1 up (once 1.97 to 1, on a long wedge)
    expect((d1 - d0) / (y1 - y0)).toBeLessThan(1.7);
    expect(widthAt(pane, y1)).toBeGreaterThan(widthAt(pane, y0) + 0.08);
    // the black runs on up from the pane to the crown, holding the display and the dome lamp
    const black = points("noseBlack").filter((p) => Math.abs(p[2]) < 1.15 && p[0] < 3.1);
    expect(span(black, 1)[1]).toBeGreaterThan(y1 + 0.75);
    for (const mat of ["display", "domeLens"]) {
      expect(span(points(mat), 1)[0], mat).toBeGreaterThan(y1);
      expect(span(points(mat), 0)[1], mat).toBeLessThan(3.1);
    }
  });

  it("has broad pointed lamp units beside the pane's lower corners", () => {
    const unit = [...points("lampGlass"), ...points("lampHead"), ...points("lampTail"), ...points("lampRing")].filter((p) => p[2] > 0);
    const [y0, y1] = span(unit, 1);
    expect(y0).toBeCloseTo(1.57, 1);
    expect(y1).toBeCloseTo(2.44, 1);
    // broad at the lamps, a point at either end: across the skin at a height
    const broad = (y: number): number => { const r = unit.filter((p) => Math.abs(p[1] - y) < 0.05); return Math.hypot(span(r, 0)[1] - span(r, 0)[0], span(r, 2)[1] - span(r, 2)[0]); };
    expect(broad(1.95)).toBeGreaterThan(0.35);
    expect(broad(2.4)).toBeLessThan(0.2);
    expect(broad(1.6)).toBeLessThan(0.25);
  });

  it("sweeps a slim band from the crown beside the lamps round to the cover's foot", () => {
    const band = tris.filter((t) => t.material === (livery === "whiteBlue" ? "blue" : "orange") && t.p.every((p) => p[2] > 0));
    const at = (y: number): [number, number] => {
      // where the plane at height y cuts the band's triangles
      const ds = band.flatMap((t) => [0, 1, 2].flatMap((i) => { const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!]; return (a[1] - y) * (b[1] - y) < 0 ? [tip - (a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]))] : []; })).filter((d) => d < 2.9);
      return [Math.min(...ds), Math.max(...ds)];
    };
    let last: number | undefined;
    for (let y = 2.55; y <= 3.2; y += 0.05) {
      const [front, back] = at(y);
      expect(back - front, `band at ${y}`).toBeGreaterThan(0.2);
      expect(back - front, `band at ${y}`).toBeLessThan(0.75);
      // a smooth edge: no step
      if (last !== undefined) expect(Math.abs(back - last), `edge at ${y}`).toBeLessThan(0.1);
      last = back;
    }
  });

  it("carries its photographed number and stands inside 3.3 m", () => {
    expect(points("lettering", 99).length).toBeGreaterThan(100);
    const zs = tris.flatMap((t) => t.p.map((p) => Math.abs(p[2])));
    expect(Math.max(...zs)).toBeLessThanOrEqual(1.65);
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      for (const mat of unit === "endCar" ? ["screenGlass", "cabGlass", "lampGlass", "glass"] : ["glass"]) expect(model.groups.has(mat), `${unit} ${mat}`).toBe(true);
    }
  });
});

describe("the Vande Bharat's saffron side", () => {
  it("arches its stripe over the train's name in one smooth curve", () => {
    const tris = readTriangles(designGlb(ID, { unit: "endCar", livery: "saffron" }));
    const tip = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
    // the stripe's lower edge is the taupe field's top: once a stair of steps
    const taupe = tris.filter((t) => t.material === "taupe" && t.p.every((p) => p[2] > 1.3 && p[1] < 1.95));
    let last: number | undefined, top = 0;
    for (let d = 1.0; d < 3.4; d += 0.05) {
      const ys = taupe.flatMap((t) => [0, 1, 2].flatMap((i) => { const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!], [f, g] = [tip - a[0] - d, tip - b[0] - d]; return f * g < 0 ? [a[1] + ((b[1] - a[1]) * f) / (f - g)] : []; }));
      const y = Math.max(...ys);
      if (last !== undefined) expect(Math.abs(y - last), `at ${d}`).toBeLessThan(0.05);
      last = y;
      top = Math.max(top, y);
    }
    expect(top).toBeCloseTo(1.9, 1);
  });
});
