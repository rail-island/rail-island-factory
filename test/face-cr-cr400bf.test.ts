// What makes the CR400BF itself (docs/models/china-units.md, "The CR400BF's body"; generator/cnCr400bfHull.ts,
// cnCr400bfNose.ts, cnCr400bfCar.ts): the blunt nose behind a tall upright hatch, the large drop-shaped
// cab window filling its coloured wing, the skirts down to the rail, and the cars' own details.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { crCr400bfLod } from "../generator/cnUnits";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-cr400bf";
type P = readonly [number, number, number];
const min = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.min(s, p[k]), Infinity);
const max = (ps: readonly P[], k: 0 | 1 | 2): number => ps.reduce((s, p) => Math.max(s, p[k]), -Infinity);

/** The outside of a unit: its materials' points as [d behind the front, height, side]. */
function unit(params: Record<string, string>) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
  const front = max(tris.flatMap((t) => t.p as unknown as P[]), 0);
  const of = (...mats: string[]) => tris.filter((t) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  return { of, points: (...mats: string[]): P[] => of(...mats).flat() };
}
/** The area of triangles seen from the right side. */
const sideArea = (tris: ReadonlyArray<readonly P[]>): number => tris.filter((t) => t.every((p) => p[2] > 0))
  .reduce((s, [a, b, c]) => s + Math.abs((b![0] - a![0]) * (c![1] - a![1]) - (c![0] - a![0]) * (b![1] - a![1])) / 2, 0);

const car = unit({ unit: "endCar" });

describe("the CR400BF's nose", () => {
  const skin = car.of("white", "cabMask", "screenBlack", "bfGlass", "ledge", "line", "line2", "band", "glass", "cabGlass");
  /** The outside cut by the plane d back: top and half width. */
  const cut = (d: number) => {
    const ps: P[] = skin.flatMap((t) => [0, 1, 2].flatMap((i) => {
      const [a, b] = [t[i]!, t[(i + 1) % 3]!];
      if ((a[0] - d) * (b[0] - d) > 0 || a[0] === b[0]) return [];
      const s = (d - a[0]) / (b[0] - a[0]);
      return [[d, a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])] as P];
    }));
    return { top: max(ps, 1), half: max(ps, 2) };
  };

  it("is blunt: a tall, nearly upright hatch, not a long low point", () => {
    // half a metre behind the tip the nose already stands 1.6 m up and 1.5 m wide
    expect(cut(0.5).top).toBeGreaterThan(1.55);
    expect(cut(0.5).half).toBeGreaterThan(0.7);
    // the hatch's seam: over a metre tall within half a metre of the tip
    const seam = car.points("hatchSeam").filter((p) => p[0] < 0.6);
    expect(max(seam, 1) - min(seam, 1)).toBeGreaterThan(1);
    // and the glass's roof line is up at 3.5 m by the roof lamp
    expect(cut(4.6).top).toBeGreaterThan(3.5);
  });

  it("only grows in height and width behind the tip", () => {
    const cuts = [0.05, 0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 6.5, 8].map(cut);
    for (let i = 1; i < cuts.length; i++) {
      expect(cuts[i]!.top).toBeGreaterThan(cuts[i - 1]!.top - 0.005);
      expect(cuts[i]!.half).toBeGreaterThan(cuts[i - 1]!.half - 0.005);
    }
  });

  it("has a large smooth cab side window that fills its coloured wing", () => {
    const pane = car.of("cabGlass").filter((t) => t.every((p) => p[2] > 0)), ps = pane.flat();
    expect(max(ps, 0) - min(ps, 0)).toBeGreaterThan(1.4);
    expect(max(ps, 1) - min(ps, 1)).toBeGreaterThan(0.55);
    const wing = sideArea(car.of("line").filter((t) => t.every((p) => p[0] < 7 && p[1] > 1.6 && p[2] > 1.05)));
    const black = sideArea([...pane, ...car.of("cabMask").filter((t) => t.every((p) => p[0] > 3 && p[0] < 5.6 && p[1] < 2.85 && p[2] > 1.2))]);
    expect(black / wing).toBeGreaterThan(0.6);
    // smooth: its outline is a hull of many short sides, no notch
    const hull: P[] = [];
    const sorted = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const pass of [sorted, [...sorted].reverse()]) {
      const start = hull.length;
      for (const p of pass) {
        while (hull.length >= start + 2 && (hull.at(-1)![0] - hull.at(-2)![0]) * (p[1] - hull.at(-2)![1]) - (hull.at(-1)![1] - hull.at(-2)![1]) * (p[0] - hull.at(-2)![0]) <= 1e-9) hull.pop();
        hull.push(p);
      }
      hull.pop();
    }
    const full = Math.abs(hull.reduce((s, a, i) => { const b = hull[(i + 1) % hull.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
    expect(sideArea(pane) / full, "no notch").toBeGreaterThan(0.96);
    expect(hull.length).toBeGreaterThan(12);
  });

  it("carries the livery's own number and colours on both sides", () => {
    for (const livery of ["gold", "red"]) {
      const u = unit({ unit: "endCar", livery }), number = u.points("lettering").filter((p) => p[0] < 11);
      expect(min(number, 2)).toBeLessThan(-1.4);
      expect(max(number, 2)).toBeGreaterThan(1.4);
    }
  });
});

describe("the CR400BF's skirts", () => {
  it("reach down to 0.3 m, open only round the bogies", () => {
    for (const params of [{ unit: "endCar" }, { unit: "middleCar" }] as Array<Record<string, string>>) {
      const u = unit(params), side = u.of("white").filter((t) => t.every((p) => p[2] > 1.12));
      const deep = (d: number): boolean => side.some((t) => min(t, 0) <= d && max(t, 0) >= d && min(t, 1) < 0.4);
      const wheels = u.points("tread").map((p) => p[0]);
      const L = params.unit === "endCar" ? 27 : 25.4;
      let open = 0;
      for (let d = 3.75; d < L; d += 0.1) if (!deep(d)) { open += 0.1; expect(Math.min(...wheels.map((w) => Math.abs(w - d))), `open at ${d.toFixed(1)} m`).toBeLessThan(1.3); }
      expect(open, "two openings of about 4 m").toBeLessThan(9);
      expect(open).toBeGreaterThan(5);
    }
  });
});

describe("the CR400BF's cars", () => {
  it("have doors with a tall oval window half over the dark band", () => {
    const pane = unit({ unit: "middleCar" }).of("glass").flat().filter((p) => p[2] > 0 && p[0] < 1.6);
    const w = max(pane, 0) - min(pane, 0);
    expect((max(pane, 1) - min(pane, 1)) / w).toBeGreaterThan(1.8);
    expect(max(pane, 1)).toBeGreaterThan(3.05);
    const high = pane.filter((p) => p[1] > max(pane, 1) - 0.05);
    expect(max(high, 0) - min(high, 0)).toBeLessThan(0.7 * w);
  });

  it("raise one pantograph at every train length, over its own car", () => {
    for (const cars of ["2", "3", "4", "8"]) {
      const high = unit({ unit: "train", cars }).points("pantograph", "carbon").filter((p) => p[1] > 5.4);
      expect(high.length, `${cars} cars`).toBeGreaterThan(0);
      expect(max(high, 0) - min(high, 0), `${cars} cars`).toBeLessThan(3);
      const from = 27.35 + (cars === "8" ? 25.7 : 0);
      expect(min(high, 0)).toBeGreaterThan(from + 0.5);
      expect(max(high, 0)).toBeLessThan(from + 26);
    }
  });

  it("have no faces lying in one plane over each other, near or far", () => {
    const sets: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "endCar", livery: "red" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "8" }];
    for (const p of sets) expect(findCoplanarOverlaps(designGlb(ID, p)), JSON.stringify(p)).toEqual([]);
  });
});

describe("the CR400BF's distant model", () => {
  it("fits its budget at every train length", () => {
    for (let cars = 2; cars <= 8; cars++) expect(crCr400bfLod({ unit: "train", cars: String(cars) }).triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
  });
});
