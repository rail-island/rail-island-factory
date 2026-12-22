// What tells the CRH380A from the other Chinese high-speed trains
// (docs/models/recognisable-trains.md, "cr-crh380a"; generator/cnCrh380aNose.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-cr-crh380a";
type P = readonly [number, number, number];

describe("the CRH380A's end car", () => {
  const tris = readTriangles(designGlb(ID, { unit: "endCar" })).filter((t) => !t.interior);
  const tip = Math.max(...tris.flatMap((t) => t.p.map((p) => p[0])));
  /** The points of a material as [d behind the tip, height, side], over the first `to` metres. */
  const points = (mat: string, to = 99): P[] => tris.filter((t: Tri) => t.material === mat).flatMap((t) => t.p.map((p): P => [tip - p[0], p[1], p[2]])).filter((p) => p[0] < to);
  const span = (ps: P[], k: 0 | 1 | 2): [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

  it("has a compact oval canopy on top of the nose, not a visor round its sides", () => {
    const canopy = [...points("cabMask"), ...points("screenGlass")];
    const [d0, d1] = span(canopy, 0), [z0, z1] = span(canopy, 2);
    expect(d0).toBeGreaterThan(3.4);
    expect(d1).toBeLessThan(7.8);
    expect(z1 - z0).toBeLessThan(2.2);
    expect(z1 - z0).toBeGreaterThan(1.9);
    expect(span(canopy, 1)[0]).toBeGreaterThan(2.45);
    // the oval closes at both ends: narrow at its foot and its back
    for (const at of [d0, d1]) expect(Math.max(...canopy.filter((p) => Math.abs(p[0] - at) < 0.03).map((p) => Math.abs(p[2])))).toBeLessThan(0.3);
  });

  it("carries the skirt under the nose down to near the rail, open only over the bogie", () => {
    const skirt = points("skirtG", 10);
    const [d0] = span(skirt, 0);
    expect(d0).toBeGreaterThan(0.6);
    expect(d0).toBeLessThan(1.1);
    // ahead of the bogie and behind it the skirt hangs to 0.3 m or lower; over it to 0.53 m
    for (const [a, b] of [[1, 3.7], [7.3, 10]] as const) expect(span(skirt.filter((p) => p[0] > a && p[0] < b), 1)[0]).toBeLessThan(0.3);
    const over = skirt.filter((p) => p[0] > 4.02 && p[0] < 7);
    expect(span(over, 1)[0]).toBeCloseTo(0.53, 2);
    expect(span(over, 1)[1]).toBeGreaterThan(0.78);
  });

  it("has a silver field from the cover to the windscreen between white sides", () => {
    const silver = points("silver", 5), white = points("white", 5);
    expect(span(silver, 0)[0]).toBeCloseTo(0, 2);
    expect(span(white, 0)[0]).toBeGreaterThan(0.6);
    // on every ring the white lies below the silver's edge
    for (const [d, y] of [[1.33, 1.28], [2.78, 1.62], [3.98, 1.96]] as const) {
      const at = (ps: P[]) => ps.filter((p) => Math.abs(p[0] - d) < 0.16);
      expect(Math.min(...at(silver).map((p) => p[1]))).toBeGreaterThan(y - 0.15);
      expect(Math.max(...at(white).map((p) => p[1]))).toBeLessThan(y + 0.15);
    }
  });

  it("sweeps one unbroken blue stripe from the car's rear to a point on the flank", () => {
    const blue = points("blue").filter((p) => p[2] > 0);
    const ds = [...new Set(blue.map((p) => Math.round(p[0] * 100) / 100))].sort((a, b) => a - b);
    expect(ds[0]).toBeGreaterThan(3);
    expect(ds[0]).toBeLessThan(3.5);
    // the triangles cover every d from the point back to the join without a break or a step in height
    const on = (d: number) => tris.filter((t) => t.material === "blue" && t.p[0][2] > 0 && Math.min(...t.p.map((p) => tip - p[0])) <= d && Math.max(...t.p.map((p) => tip - p[0])) >= d);
    let last: number | undefined;
    for (let d = ds[0]! + 0.15; d < 25; d += 0.25) {
      const here = on(d);
      expect(here.length, `stripe at ${d}`).toBeGreaterThan(0);
      const ys = here.flatMap((t) => t.p.map((p) => p[1])), mid = (Math.min(...ys) + Math.max(...ys)) / 2;
      if (last !== undefined) expect(Math.abs(mid - last), `step at ${d}`).toBeLessThan(0.09);
      last = mid;
    }
  });

  it("shows the almond lamps, the CRH mark behind the front door and the running number", () => {
    const lamp = points("lampCover");
    expect(span(lamp, 0)[0]).toBeCloseTo(2.56, 1);
    expect(span(lamp, 0)[1]).toBeCloseTo(4.89, 1);
    const mark = points("mark");
    expect(span(mark, 0)[0]).toBeGreaterThan(13.8);
    expect(span(mark, 0)[1]).toBeLessThan(16.6);
    expect(points("lettering").length).toBeGreaterThan(100);
  });
});

describe("the CRH380A's cars", () => {
  it("stands the pantograph between two long fairings on the roof's edges", () => {
    const tris = readTriangles(designGlb(ID, { unit: "middleCar" }));
    const plates = tris.filter((t) => t.material === "roofG" && t.p.some((p) => p[1] > 4.2)).flatMap((t) => t.p);
    for (const s of [1, -1]) {
      const xs = plates.filter((p) => p[2] * s > 1).map((p) => p[0]);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(4.5);
    }
    expect(plates.filter((p) => Math.abs(p[2]) < 1)).toEqual([]);
  });

  it("has a distant model within the budget at every train length", () => {
    // once the bellows' outline had so many points that seven and eight cars did not fit
    for (const cars of ["2", "3", "4", "5", "6", "7", "8"]) expect(DESIGNS.get(ID)!.buildLod({ unit: "train", cars }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(500);
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const unit of ["endCar", "middleCar", "train"]) {
      const model = DESIGNS.get(ID)!.build({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat)) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      if (unit !== "middleCar") for (const mat of ["screenGlass", "cabMask", "glass", "lampCover"]) expect(model.palette[mat]!.glass, mat).toBe(true);
    }
  });
});
