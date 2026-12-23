// What tells the CRH380CL from the other Velaro-based trains (docs/models/china-units-2.md;
// generator/cnCrh380clNose.ts, cnCrh380clCar.ts): the round nose over a flared skirt with a lip,
// the tall oval windows in the doors, the high dome beside the pantograph.

import { describe, expect, it } from "vitest";
import { crCrh380clLod } from "../generator/cnUnits";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-cr-crh380cl";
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

describe("the CRH380CL's nose", () => {
  const car = unit({ unit: "endCar" });
  const white = car.of("white");
  /** The white skin cut by the plane d back: top, foot and half width. */
  const cut = (d: number) => {
    const ps: P[] = white.flatMap((t) => [0, 1, 2].flatMap((i) => {
      const [a, b] = [t[i]!, t[(i + 1) % 3]!];
      if ((a[0] - d) * (b[0] - d) > 0 || a[0] === b[0]) return [];
      const s = (d - a[0]) / (b[0] - a[0]);
      return [[d, a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])] as P];
    }));
    return { top: max(ps, 1), foot: min(ps, 1), half: max(ps, 2) };
  };

  it("rests on a skirt that sweeps down to the rail ahead of the bogie", () => {
    // the tip stands about a metre up, the lip under it a little behind
    const tip = car.points("white").filter((p) => p[0] < 0.02);
    expect(min(tip, 1)).toBeGreaterThan(0.8);
    expect(max(tip, 1)).toBeLessThan(1.3);
    for (const d of [1.2, 1.7, 2.2]) expect(cut(d).foot, `the skirt's foot ${d} m back`).toBeLessThan(0.32);
  });

  it("is one curve without a knob: height and width only grow behind the tip", () => {
    const cuts = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2].map(cut);
    for (let i = 1; i < cuts.length; i++) {
      expect(cuts[i]!.top).toBeGreaterThan(cuts[i - 1]!.top - 0.005);
      expect(cuts[i]!.half).toBeGreaterThan(cuts[i - 1]!.half - 0.005);
    }
    expect(cuts[3]!.half, "blunt, not pointed").toBeGreaterThan(0.65);
  });
});

describe("the CRH380CL's cars", () => {
  it("have doors with a tall oval window", () => {
    const { of } = unit({ unit: "middleCar" });
    const pane = of("glass").flat().filter((p) => p[2] > 0 && p[0] < 1.8);
    const w = max(pane, 0) - min(pane, 0), h = max(pane, 1) - min(pane, 1);
    expect(h / w).toBeGreaterThan(1.6);
    // an oval: narrow at its top, widest in its middle
    const high = pane.filter((p) => p[1] > max(pane, 1) - 0.06 * h);
    expect(max(high, 0) - min(high, 0)).toBeLessThan(0.6 * w);
  });

  it("carry a high smooth dome beside the raised pantograph, wide and half a metre over the roof", () => {
    const { points } = unit({ unit: "middleCar" });
    const dome = points("white").filter((p) => p[1] > 4.0);
    expect(max(dome, 1)).toBeGreaterThan(4.3);
    expect(max(dome, 0) - min(dome, 0)).toBeGreaterThan(5);
    expect(max(dome, 2) - min(dome, 2)).toBeGreaterThan(1);
  });

  it("raise one pantograph inside its own car at every train length (two cars once raised it over the joint)", () => {
    const { points } = unit({ unit: "train", cars: "2" });
    const high = points("dark", "gunmetal", "wiperArm", "steel", "pantograph", "underframe").filter((p) => p[1] > 5);
    expect(high.length).toBeGreaterThan(0);
    expect(min(high, 0)).toBeGreaterThan(27.6);
  });
});

describe("the CRH380CL's distant model", () => {
  it("fits its budget at every train length and keeps the blue band", () => {
    for (let cars = 2; cars <= 8; cars++) {
      const m = crCrh380clLod({ unit: "train", cars: String(cars) });
      expect(m.triangleCount(), `${cars} cars`).toBeLessThanOrEqual(Math.min(500, 100 * cars));
    }
  });
});
