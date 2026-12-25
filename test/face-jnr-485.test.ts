// What tells the bonnet KuHa 481 of the 485 series from other trains (docs/models/jp-emus.md; generator/jnr485Nose.ts,
// jnr485Cab.ts, jnr485Marks.ts, jnr485Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-jnr-485";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
/** The coupler cover stands 0.24 m ahead of the hood's lip. */
const REACH = 0.24;

for (const livery of ["jnr", "kyushu"]) describe(`the 485's bonnet, ${livery}`, () => {
  const tris = exterior({ unit: "endCar", livery });
  const front = tris.reduce((x, t) => Math.max(x, ...t.p.map((p) => p[0])), -Infinity) - REACH;
  /** The points of materials as [d behind the lip, height, side], over the first `to` metres. */
  const points = (mats: readonly string[], to = 4.4): P[] => tris.filter((t) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]])).filter((p) => p[0] < to);

  it("bulges: its lip hangs over a face that falls back, round in plan and section", () => {
    const hood = points(["shell"], 3).filter((p) => p[1] > 1.2);
    const ahead = (y0: number, y1: number, z: number): number => Math.min(...hood.filter((p) => p[1] > y0 && p[1] < y1 && Math.abs(Math.abs(p[2]) - z) < 0.12).map((p) => p[0]));
    // once one flat upright plane from the bumper to 2.43 m
    expect(ahead(1.17, 1.4, 0.1)).toBeGreaterThan(ahead(2.2, 2.5, 0.1) + 0.12);
    expect(ahead(2.2, 2.5, 0.75)).toBeGreaterThan(ahead(2.2, 2.5, 0.05) + 0.12);
    // no edge along the hood's top: it falls off evenly to the sides
    const top = (z: number): number => Math.max(...hood.filter((p) => p[0] > 0.9 && p[0] < 1.6 && Math.abs(Math.abs(p[2]) - z) < 0.12).map((p) => p[1]));
    expect(top(0) - top(0.6)).toBeGreaterThan(0.04);
    expect(top(0.6) - top(1.05)).toBeGreaterThan(0.12);
  });

  it("carries a crisp winged emblem upright on the hood's front", () => {
    const e = points(["emblemDark", "emblemWing"], 1);
    expect(span(e, 1)[0]).toBeGreaterThan(2.3);
    expect(span(e, 1)[1] - span(e, 1)[0]).toBeGreaterThan(0.24);
    expect(span(e, 2)[1] - span(e, 2)[0]).toBeGreaterThan(0.7);
    // with its mounting edges; once laid flat over a metre of the hood's top
    expect(span(e, 0)[1]).toBeLessThan(0.5);
    // it runs down to a point
    const foot = e.filter((p) => p[1] < 2.4);
    expect(Math.max(...foot.map((p) => Math.abs(p[2])))).toBeLessThan(0.08);
  });

  it("shows a train's name on the headboard", () => {
    const frame = points(["boardFrame"]), ink = points(livery === "jnr" ? ["boardInk", "boardRed"] : ["mark"], 0.3).filter((p) => p[1] > 1.6 && p[1] < 2.0 && Math.abs(p[2]) < 0.45);
    expect(span(frame, 2)[1]).toBeGreaterThan(0.5);
    expect(ink.length).toBeGreaterThan(100);
  });

  it("wears its own livery's marks and no other's", () => {
    const has = (mat: string): boolean => tris.some((t) => t.material === mat);
    // the whiskers and eyebrows are JNR's: the Red Express is plain red there, once striped white
    expect(has("whisker")).toBe(livery === "jnr");
    expect(points(["red"], 1).some((p) => p[1] > 2)).toBe(livery === "jnr");
    // the Red Express letters its front from corner to corner over the headboard, and both sides by the crew's door
    const over = points(["mark"], 1.2).filter((p) => p[1] > 2.05 && p[1] < 2.25);
    if (livery === "kyushu") expect(span(over, 2)[1] - span(over, 2)[0]).toBeGreaterThan(1.8);
    else expect(over).toEqual([]);
    for (const s of [1, -1]) expect(points(["mark"]).filter((p) => p[0] > 2.8 && p[2] * s > 1).length).toBeGreaterThan(30);
  });

  it("stands its head lamp in a rounded pod on the cab", () => {
    const pod = points(["podGrey"]), lens = points(["lampHead"]).filter((p) => p[1] > 3.5);
    expect(Math.abs((span(lens, 1)[0] + span(lens, 1)[1]) / 2 - 3.99)).toBeLessThan(0.03);
    // an oval in every section, drawn out to a tail: once a box
    const hw = (d0: number, d1: number): number => Math.max(...pod.filter((p) => p[0] >= d0 && p[0] <= d1).map((p) => p[2]));
    expect(hw(3.1, 3.2)).toBeGreaterThan(0.4);
    expect(hw(3.6, 3.7)).toBeLessThan(0.3);
    expect(Math.max(...pod.filter((p) => p[2] > 0.35).map((p) => p[1]))).toBeLessThan(span(pod, 1)[1] - 0.03);
  });
});

describe("the 485's cars", () => {
  it("lay no paint on paint", () => {
    for (const unit of ["endCar", "middleCar"]) for (const livery of ["jnr", "kyushu"]) expect(findCoplanarOverlaps(designGlb(ID, { unit, livery })), `${unit} ${livery}`).toEqual([]);
  });

  it("raise one of the MoHa 484's two pantographs", () => {
    const tris = exterior({ unit: "middleCar" }), x = tris.flatMap((t) => t.p).filter((p) => p[1] > 3.9).map((p) => p[0]);
    expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(12);
    const high = tris.flatMap((t) => t.p).filter((p) => p[1] > 5.5).map((p) => p[0]);
    expect(Math.max(...high) - Math.min(...high)).toBeLessThan(1.5);
  });

  it("letter no number on the red MoHa, which no photograph shows", () => {
    const numbered = (livery: string): boolean => exterior({ unit: "middleCar", livery }).some((t) => t.material === "number485");
    expect(numbered("jnr")).toBe(true);
    expect(numbered("kyushu")).toBe(false);
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      for (const mat of unit === "endCar" ? ["cabGlass", "glass"] : ["glass"]) expect(model.groups.has(mat), `${unit} ${mat}`).toBe(true);
    }
  });
});
