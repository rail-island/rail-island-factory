// What tells the E259 Narita Express from the other Japanese units (docs/models/jp-emus.md;
// generator/jrE259Nose.ts, jrE259Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-jr-e259";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];
/** The least and greatest x of all triangles (a train has too many for a spread). */
const ends = (tris: readonly Tri[]): [number, number] => tris.reduce((r: [number, number], t): [number, number] => [Math.min(r[0], ...t.p.map((p) => p[0])), Math.max(r[1], ...t.p.map((p) => p[0]))], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
/** The coupler's face stands 0.18 m ahead of the nose's tip. */
const TIP = 0.18;

for (const livery of ["nex", "original"]) describe(`the E259's end car, ${livery}`, () => {
  const tris = exterior({ unit: "endCar", livery });
  const front = ends(tris)[1] - TIP;
  /** The points of a material as [d behind the tip, height, side], over the first `to` metres. */
  const points = (mat: string, to = 5): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]])).filter((p) => p[0] < to);

  it("raises a tall raked windscreen over the gangway door into a dome above the roof", () => {
    const pane = points("screenGlass"), [y0, y1] = span(pane, 1), [d0, d1] = span(pane, 0);
    // once a strip 0.4 m high under a level roof
    expect(y1 - y0).toBeGreaterThan(0.5);
    expect((d1 - d0) / (y1 - y0)).toBeGreaterThan(0.7);
    expect(span(points("facePanel"), 1)[1]).toBeLessThan(y0 + 0.05);
    const crown = span(points("noseBlack"), 1)[1];
    expect(crown).toBeGreaterThan(y1);
    expect(crown).toBeGreaterThan(span(points("red", 99).filter((p) => p[0] > 7 && Math.abs(p[2]) > 0.6), 1)[1] + 0.15);
  });

  it("curves the side windows under a white arch", () => {
    const pane = points("cabGlass").filter((p) => p[2] > 0 && p[1] > 2.95);
    const [d0, d1] = span(pane, 0), top = (a: number, b: number): number => Math.max(...pane.filter((p) => p[0] >= a && p[0] <= b).map((p) => p[1]));
    expect(d1 - d0).toBeGreaterThan(1.8);
    // it falls to a point toward the lamps
    const w = d1 - d0, middle = top(d0 + w * 0.3, d0 + w * 0.7);
    expect(middle).toBeGreaterThan(top(d0, d0 + w * 0.1) + 0.2);
    // the arch is white over it
    expect(Math.max(...points("white", d0 + w * 0.6).map((p) => p[1]))).toBeGreaterThan(middle);
  });

  it("has large tapered lamps leaning on the corners", () => {
    const lamp = points("lampGlass").filter((p) => p[2] > 0), [y0, y1] = span(lamp, 1);
    expect(y1 - y0).toBeGreaterThan(0.5);
    const wide = (y: number): number => { const r = lamp.filter((p) => Math.abs(p[1] - y) < 0.1); return Math.hypot(span(r, 0)[1] - span(r, 0)[0], span(r, 2)[1] - span(r, 2)[0]); };
    expect(wide(y0 + 0.2)).toBeGreaterThan(wide(y1) + 0.04);
    expect(points("lampHead").length).toBeGreaterThan(0);
  });

  it("wears one livery's marks only", () => {
    const has = (mat: string): boolean => tris.some((t) => t.material === mat);
    // the renewed paint: silver shoulders and SERIES E259; the first one: N'EX, the aeroplane and the grey sign
    expect(has("shoulderSilver")).toBe(livery === "nex");
    expect(has("seriesInk")).toBe(livery === "nex");
    for (const mat of ["nexInk", "nexPlane", "signGrey"]) expect(has(mat), mat).toBe(livery === "original");
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      for (const mat of unit === "endCar" ? ["screenGlass", "cabGlass", "lampGlass", "glass"] : ["glass"]) expect(model.groups.has(mat), `${unit} ${mat}`).toBe(true);
    }
  });
});

describe("the E259's train", () => {
  it("ends in a driving trailer with a rear door, unlike the Green car in front", () => {
    const tris = exterior({ unit: "train", cars: "3", livery: "nex" });
    const [x0, x1] = ends(tris), front = x1 - TIP, back = x0 + TIP;
    // door treads by their place behind each end's tip
    const treads = tris.filter((t) => t.material === "stepGrey" && t.p.every((p) => p[2] > 1.3)).map((t) => (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3);
    expect(treads.some((x) => front - x > 17 && front - x < 20), "Kuro E259").toBe(false);
    expect(treads.some((x) => x - back > 17 && x - back < 20), "Kuha E258").toBe(true);
  });

  it("raises its pantographs on the Moha E259s alone", () => {
    const tris = exterior({ unit: "train", cars: "6", livery: "nex" });
    const front = ends(tris)[1] - TIP;
    const cars = new Set(tris.flatMap((t) => t.p).filter((p) => p[1] > 5.5).map((p) => Math.floor((front - p[0] - 21.43) / 20.5) + 1));
    expect([...cars].sort()).toEqual([2, 4]);
  });
});
