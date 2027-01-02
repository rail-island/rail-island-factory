// The CRH2G's face, skirts and paint (generator/cnCrh2gNose.ts, cnCrh2gCar.ts; docs/models/china-units-3.md "The
// CRH2G's body"). Regression: the windscreen was a wide flat-bottomed band lost in the dark mask, the skirt
// under the nose a separate angular box set back, the bogies stood exposed under a high skirt, and the
// "Hexie hao" characters over the windows and the unit's number behind the nose were missing.
import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { flat, FOOT_Y, JOIN, K, nosePoint } from "../generator/cnCrh2gHull";

type V = readonly [number, number, number];

describe("the CRH2G's face", () => {
  const all = readTriangles(designGlb("proc-vehicle-cr-crh2g", { unit: "endCar" })), tipX = triBounds(all).max[0];
  /** The [d, y, z] points of a material on one side between two distances behind the tip. */
  const points = (mat: string, side = 1, from = 0, to = JOIN + 1e-3): V[] => all.filter((t) => t.material === mat).flatMap((t) => (t.p as readonly V[]).map((p): V => [tipX - p[0], p[1], p[2] * side])).filter((p) => p[0] >= from && p[0] < to && p[2] > -1e-6);
  const span = (ps: readonly V[], k: 0 | 1 | 2): readonly [number, number] => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))];

  it("has an oval windscreen with a dark frame all round it, clear of the mask's edge", () => {
    for (const side of [1, -1]) {
      const pane = points("screenGlass", side), frame = points("frame", side).filter((p) => p[0] > 2.5 && p[2] < 0.93 && !(p[0] < 3 && p[1] < 2.44));
      expect(span(pane, 0)[0] - span(frame, 0)[0]).toBeGreaterThan(0.05);
      expect(span(frame, 0)[1] - span(pane, 0)[1]).toBeGreaterThan(0.1);
      expect(span(frame, 2)[1] - span(pane, 2)[1]).toBeGreaterThan(0.06);
      // rounded: narrower at its foot and its head than at the middle
      const width = (a: number, b: number): number => span(pane.filter((p) => p[0] > a && p[0] < b), 2)[1];
      expect(width(2.6, 2.8)).toBeLessThan(0.6 * width(3.6, 4.4));
      expect(width(4.6, 4.8)).toBeLessThan(0.75 * width(3.6, 4.4));
      // the grey mask goes on outside it
      expect(span(points("mask", side, 3.5, 4.5), 2)[1]).toBeGreaterThan(span(frame, 2)[1] + 0.1);
    }
  });

  it("flows down into a low lip: the neck right under the hull, the foot 0.14 m over the rail", () => {
    const lip = points("grey", 1, 0.9, 2.9).filter((p) => p[1] < 0.2);
    expect(Math.abs(span(lip, 1)[0] - 0.14)).toBeLessThan(0.005);
    expect(span(lip, 0)[0]).toBeLessThan(1.1);
    expect(span(lip, 2)[1]).toBeGreaterThan(1.05);
    // the lip starts where the hull ends, all along
    for (const d of [1.35, 1.8, 2.3, 2.6]) { const [, y, z] = flat(7, d); expect(points("grey", 1, d - 0.01, d + 0.01).some((p) => Math.abs(p[1] - y) < 0.02 && Math.abs(p[2] - z) < 0.03), `${d} m back`).toBe(true); }
  });

  it("hangs its skirts low over the wheels, closed against the body's foot", () => {
    // a 3 mm step between the two let the light through along the whole car
    const joint = all.filter((t) => t.material === "grey").flatMap((t) => t.p as readonly V[]).filter((p) => tipX - p[0] > JOIN + 0.01 && Math.abs(p[1] - 0.87) < 1e-4 && Math.abs(p[2]) > 1);
    expect(joint.length).toBeGreaterThan(40);
    expect(Math.max(...joint.map((p) => Math.abs(p[2]))) - Math.min(...joint.map((p) => Math.abs(p[2])))).toBeLessThan(1e-5);
    const skirt = all.filter((t) => t.material === "grey").flatMap((t) => t.p as readonly V[]).filter((p) => tipX - p[0] > JOIN);
    expect(Math.abs(Math.min(...skirt.map((p) => p[1])) - FOOT_Y)).toBeLessThan(1e-3);
    // over a bogie the opening stays under 0.64 m: the wheels' upper third is covered
    for (const c of [4.53, 22.03]) expect(all.some((t) => t.material === "grey" && (t.p as readonly V[]).some((p) => Math.abs(tipX - p[0] - c) < 2.3 && p[1] > 0.55 && p[1] < 0.64))).toBe(true);
  });

  it("carries the characters over the windows, the number behind the nose and the mark in the band", () => {
    for (const side of [1, -1]) {
      const over = points("lettering", side, 12, 15).filter((p) => p[1] > 2.7);
      expect(over.length).toBeGreaterThan(150);
      expect(span(over, 1)[1] - span(over, 1)[0]).toBeGreaterThan(0.3);
      const number = points("lettering", side, 5.9, 7.2);
      expect(number.length).toBeGreaterThan(150);
      expect(span(number, 1)[0]).toBeGreaterThan(1.3);
      expect(points("pale", side, 23, 25.5).length).toBeGreaterThan(60);
      expect(points("whiteInk", side, 1.8, 2.4).length).toBeGreaterThan(30);
      // three strokes and the band's end: dark paint ahead of the door, the first 5.3 m back
      expect(Math.abs(span(points("band", side), 0)[0] - 5.32)).toBeLessThan(0.05);
    }
  });

  it("closes the door frames and leaves to the skin: no edge left open to look under", () => {
    // regression: the frame stood 5 mm and the leaf 12 mm off the side without returns, the car's inside showing along them
    for (const unit of ["endCar", "middleCar"]) {
      const tris = readTriangles(designGlb("proc-vehicle-cr-crh2g", { unit })).filter((t) => t.material === "doorEdge"), key = (p: V): string => p.map((v) => Math.round(v * 2000)).join();
      // triangles standing across the side, facing along the car: the frame's outer and inner returns and the leaf's rim, both ways, on both sides
      for (const side of [1, -1]) for (const way of [1, -1]) {
        const across = tris.filter((t) => {
          const [a, b, c] = t.p as readonly V[], u = b!.map((v, k) => v - a![k]!), w = c!.map((v, k) => v - a![k]!);
          const n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!], l = Math.hypot(...n);
          return a![2] * side > 1 && l > 0 && (n[0]! * way) / l > 0.99;
        });
        const columns = new Set(across.flatMap((t) => (t.p as readonly V[]).map((p) => Math.round(p[0] * 200))));
        expect(columns.size, `${unit} side ${side} way ${way}`).toBe(unit === "endCar" ? 3 : 6);
        expect(new Set(across.flatMap((t) => (t.p as readonly V[]).map(key))).size).toBeGreaterThan(20);
      }
    }
  });

  it("widens without a ridge into the cars' section", () => {
    for (const u of [0, 1, 2, 3, 4, 5, 6]) {
      const line = Array.from({ length: 40 }, (_, i) => nosePoint(u, 4.4 + (i * (JOIN - 4.4)) / 39));
      for (let i = 2; i < line.length; i++) for (const k of [1, 2] as const) expect(Math.abs(line[i]![k] - 2 * line[i - 1]![k] + line[i - 2]![k]), `line ${u}, step ${i}`).toBeLessThan(0.03);
    }
    expect(Math.abs(nosePoint(6, JOIN)[2] - 1.69 * K)).toBeLessThan(1e-6);
  });

  it("puts a roof unit on every car and pantographs on cars 4 and 6 of eight, the first raised", () => {
    const train = readTriangles(designGlb("proc-vehicle-cr-crh2g", { unit: "train", cars: "8" })), box = triBounds(train);
    const cars = new Set(train.filter((t) => t.material === "grille").map((t) => Math.floor((box.max[0] - t.p[0]![0] - 0.7) / 25)));
    expect(cars.size).toBe(8);
    const heads = train.filter((t) => t.material === "pantograph"), car = (d: number): number => Math.floor((d - 0.7) / 25) + 1;
    expect([...new Set(heads.map((t) => car(box.max[0] - t.p[0]![0])))].sort()).toEqual([4, 6]);
    expect([...new Set(heads.filter((t) => t.p.some((p) => p[1] > 4.8)).map((t) => car(box.max[0] - t.p[0]![0])))]).toEqual([4]);
  });
});
