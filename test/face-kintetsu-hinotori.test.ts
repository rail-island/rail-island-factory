// What tells Kintetsu's Hinotori (docs/models/jp-emus.md, "Kintetsu Hinotori"; generator/kintetsuHinotoriNose.ts,
// kintetsuHinotoriCar.ts): figures measured on its photographs (assets/kintetsu-hinotori/SOURCES.md).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-kintetsu-hinotori";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
const END_LENGTH = 21.6, REACH = 0.02;

describe("the Hinotori's premium end", () => {
  const tris = exterior({ unit: "endCar" });
  const rear = span(tris.flatMap((t) => t.p as unknown as P[]), 0)[0];
  const tip = Math.max(...tris.filter((t) => t.material === "faceDark" || t.material === "frame").flatMap((t) => t.p.map((p) => p[0])));
  /** A material's points as [d behind the tip, height, side]. */
  const points = (mat: string): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [tip - p[0], p[1], p[2]]));

  it("keeps its length, the tip at the lamp bar's height", () => {
    expect(tip - rear).toBeCloseTo(END_LENGTH - REACH, 1);
    const front = [...points("faceDark"), ...points("frame")].filter((p) => p[0] < 0.005);
    expect(span(front, 1)[0]).toBeGreaterThan(1.55);
    expect(span(front, 1)[1]).toBeLessThan(1.85);
  });

  it("drops almost upright below the lamps: no bowl for a chin", () => {
    const low = points("frame").filter((p) => p[1] < 1.5 && p[1] > 0.87 && Math.abs(p[2]) < 0.45);
    expect(span(low, 0)[0]).toBeGreaterThan(0.04);
    expect(span(low, 0)[1]).toBeLessThan(0.35);
    // the lip and the cheeks stand behind the face
    const apron = points("frame").filter((p) => p[1] < 0.86);
    expect(span(apron, 0)[0]).toBeGreaterThan(0.3);
  });

  it("opens a wide recess between the apron's cheeks, the coupler over a red lip", () => {
    const cheeks = points("frame").filter((p) => p[1] > 0.6 && p[1] < 0.865).map((p) => Math.abs(p[2]));
    expect(Math.min(...cheeks)).toBeGreaterThan(0.65);
    const head = points("couplerFace"), lip = points("frame").filter((p) => p[1] < 0.6 && Math.abs(p[2]) < 0.63);
    expect(span(head, 2)[1]).toBeLessThan(0.16);
    expect(span(head, 1)[0]).toBeGreaterThan(span(lip, 1)[1]);
    expect(span(lip, 2)[1] - span(lip, 2)[0]).toBeGreaterThan(1.1);
  });

  it("carries two rows of twenty LEDs and the upright marker lamps inside the screen's corners", () => {
    const leds = points("lampHead"), marks = points("lampRed");
    expect(span(leds, 1)[1] - span(leds, 1)[0]).toBeLessThan(0.12);
    expect(span(leds, 2)[1]).toBeCloseTo(0.593, 1);
    expect(span(marks, 1)[1] - span(marks, 1)[0]).toBeGreaterThan(0.2);
    for (const s of [1, -1]) expect(span(marks.filter((p) => p[2] * s > 0).map((p): P => [p[0], p[1], p[2] * s]), 2)[0]).toBeGreaterThan(0.65);
  });

  it("raises a narrower roof over the premium saloon with the upper glass in its front", () => {
    const hump = points("raised");
    expect(span(hump, 1)[1]).toBeGreaterThan(4.05);
    expect(span(hump, 2)[1]).toBeLessThan(1.1);
    expect(span(hump, 0)[1]).toBeCloseTo(19.98, 1);
    expect(span(points("cabGlass").filter((p) => Math.abs(p[2]) < 0.5), 1)[1]).toBeGreaterThan(3.68);
  });

  it("has seven high premium panes, the deck's tall one lower down", () => {
    const glass = points("glass").filter((p) => p[2] > 1.2), high = glass.filter((p) => p[1] > 3.2);
    expect(new Set(high.map((p) => Math.floor((p[0] - 4.9) / 1.299))).size).toBe(7);
    const deck = glass.filter((p) => p[0] > 16 && p[0] < 17.3);
    expect(span(deck, 1)[0]).toBeLessThan(1.75);
    expect(span(deck, 1)[1]).toBeLessThan(2.9);
  });

  it("stands the equipment cases apart under the floor, down to the axles' height and lower", () => {
    const cases = points("caseGrey").filter((p) => p[2] > 1.2), ds = [...new Set(cases.map((p) => Math.round(p[0] * 50) / 50))].sort((a, b) => a - b);
    expect(span(cases, 1)[0]).toBeLessThan(0.25);
    expect(ds.length).toBeGreaterThan(16);
  });
});

describe("the Hinotori's cars", () => {
  it("seats the regular cars' long band lower than the premium panes, under a black housing", () => {
    const tris = exterior({ unit: "middleCar" }), of = (mat: string): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p as unknown as P[]);
    const glass = of("glass").filter((p) => p[2] > 1.2);
    expect(span(glass, 1)[1]).toBeLessThan(2.8);
    expect(span(glass.filter((p) => p[1] < 1.8), 0)[1] - span(glass, 0)[0]).toBeGreaterThan(14);
    expect(span(of("housing").filter((p) => p[1] > 4), 0)[1] - span(of("housing").filter((p) => p[1] > 4), 0)[0]).toBeGreaterThan(7);
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const livery of ["hinotori", "ace"]) for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat) && !mat.startsWith("interior")) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
    }
  });
});
