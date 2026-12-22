// The four horse buses (generator/animalBuses.ts, concordCoach.ts, coachKit.ts; docs/models/recognisable-buses.md):
// what makes each recognisable stays on it - the curved bodies, the lettering, the ways up to the roof.

import { describe, expect, it } from "vitest";
import { ANIMAL_BUSES } from "../generator/animalBuses";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { proceduralId } from "../generator/modelId";

const built = (name: string) => {
  // the catalog renames the designs in place once any suite of the worker loads it
  const d = ANIMAL_BUSES.find((x) => proceduralId(x.id) === `proc-vehicle-animal-bus-${name}`)!;
  const m = d.build();
  const glb = m.toGlb(d.id);
  const g = parseGlb(glb);
  return { m, glb, ts: collectTriangles(g.json, g.bin) };
};

/** How far out (z, right side) `mat` reaches at x and y. */
function reach(ts: readonly Tri[], mats: readonly string[], x: number, y: number): number {
  let best = -Infinity;
  for (const t of ts) {
    if (!mats.includes(t.material)) continue;
    const [a, b, c] = t.p as [number[], number[], number[]];
    const area = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
    if (Math.abs(area) < 1e-10) continue;
    const u = ((x - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (y - a[1]!)) / area;
    const v = ((b[0]! - a[0]!) * (y - a[1]!) - (x - a[0]!) * (b[1]! - a[1]!)) / area;
    if (u < 0 || v < 0 || u + v > 1) continue;
    best = Math.max(best, a[2]! + u * (b[2]! - a[2]!) + v * (c[2]! - a[2]!));
  }
  return best;
}

/** The x range of `mat` between two heights on the right side. */
function run(ts: readonly Tri[], mat: string, y0: number, y1: number): [number, number] {
  const xs = ts.filter((t) => t.material === mat && t.p.every((p) => p[1]! >= y0 && p[1]! <= y1 && p[2]! > 0)).flatMap((t) => t.p.map((p) => p[0]!));
  return [Math.min(...xs), Math.max(...xs)];
}

describe("the horse buses", () => {
  it("the Concord coach's body is an egg: bellied up and along its sides, its bottom rising to both ends", () => {
    const { ts, glb } = built("stagecoach");
    const skin = ["body", "panel"];
    const at = (x: number, y: number): number => reach(ts, skin, x, y);
    expect(at(0.38, 1.55)).toBeGreaterThan(at(0.38, 1.03) + 0.08);
    expect(at(0.38, 1.4)).toBeGreaterThan(at(1.15, 1.5) + 0.03);
    // nothing of the body below the curve at the ends, but the belly's bottom under the door
    for (const x of [-1.12, 1.08]) expect(at(x, 1.1)).toBe(-Infinity);
    expect(at(0, 1.05)).toBeGreaterThan(0.5);
    // the name board, a leather boot at either end
    expect(run(ts, "lining", 2.17, 2.28)[1]).toBeGreaterThan(0.7);
    expect(reach(ts, ["leather"], -1.6, 1.5)).toBeGreaterThan(0.55);
    expect(reach(ts, ["leather"], 1.6, 1.7)).toBeGreaterThan(0.55);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("the knifeboard omnibus has curved rockers and front quarters and no platform, its boards lettered", () => {
    const { ts, glb } = built("knifeboard-omnibus");
    const at = (x: number, y: number): number => reach(ts, ["body"], x, y);
    expect(at(0.4, 1.58)).toBeGreaterThan(at(0.4, 1.2) + 0.15);
    expect(at(0.4, 1.6)).toBeGreaterThan(at(1.17, 1.6) + 0.1);
    expect(ts.some((t) => t.material === "boards" && t.p.some((p) => p[0]! < -2.25))).toBe(false);
    const [a, b] = run(ts, "advert", 2.39, 2.56);
    expect(b - a).toBeGreaterThan(1.8);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("the Paris omnibus has its belly, a rail rising to the rear and a stair round the platform's left corner", () => {
    const { ts, glb } = built("paris-omnibus");
    const at = (x: number, y: number): number => reach(ts, ["body", "panel"], x, y);
    expect(at(0, 1.3)).toBeGreaterThan(at(0, 0.97) + 0.1);
    expect(at(0, 1.66)).toBeGreaterThan(at(0, 1.5) + 0.1);
    const rail = (x0: number, x1: number): number => Math.max(...ts.filter((t) => t.material === "iron" && t.p.every((p) => p[0]! >= x0 && p[0]! <= x1 && p[2]! > 0.8)).flatMap((t) => t.p.map((p) => p[1]!)));
    expect(rail(-2, -1.1)).toBeGreaterThan(rail(0.9, 1.6) + 0.25);
    // the treads climb leftward and forward
    const tread = (y: number): number[] => ts.filter((t) => t.material === "iron" && t.p.every((p) => Math.abs(p[1]! - y) < 1e-3 && p[0]! < -1.8 && p[2]! < 0.1)).flatMap((t) => t.p.map((p) => p[2]!));
    expect(Math.min(...tread(0.94))).toBeGreaterThan(-0.3);
    expect(Math.min(...tread(2.34))).toBeLessThan(-0.8);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("the wagonette's varnished seat ends are waisted and climb to the rear under a thin fringed canopy", () => {
    const { ts, glb } = built("wagonette");
    const solid = (x: number, y: number): boolean => reach(ts, ["panel"], x, y) > 0.7;
    // each seat end, front first: whole at its waist, open either side of it
    [0.53, -0.07, -0.67, -1.27].forEach((x, i) => {
      const y = 1.31 + 0.09 * i;
      expect(solid(x, y)).toBe(true);
      expect(solid(x - 0.27, y)).toBe(false);
      expect(solid(x, y + 0.24)).toBe(false);
    });
    expect(ts.filter((t) => t.material === "fringe").length).toBeGreaterThan(200);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it("all keep their rolling wheels, their lamps and the body's budget", () => {
    for (const n of ["stagecoach", "knifeboard-omnibus", "paris-omnibus", "wagonette"]) {
      const { m, ts } = built(n);
      expect(m.animations().map((c) => c.name)).toContain("rolling");
      expect(ts.some((t) => t.material === "lampHead")).toBe(true);
      expect(m.triangleCount()).toBeLessThanOrEqual(18_600);
    }
  });
});
