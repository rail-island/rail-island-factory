// What tells the ICE 2 from the ICE 1 (docs/models/germany-trains.md; generator/deIce2Nose.ts,
// deIce2Car.ts): one smoothly rounded head for the power car and the driving trailer, a short two-pane
// windscreen over its own lamp, the triangular cab side window, the full split coupler flap, the stripe
// that dips to the front, and the trailer's unbroken window band.

import { describe, expect, it } from "vitest";
import { dbIce2, dbIce2Lod } from "../generator/deUnits";
import { designGlb } from "../generator/generate";
import type { Tri } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";

const ID = "proc-vehicle-db-ice2";
type P = readonly [number, number, number];

/** A unit's triangles, points as [d behind the tip, height, side]. */
function unit(params: Record<string, string>, length: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = length / 2;
  const faces = (...mats: string[]): P[][] => tris.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** What shows at the point (a, b) seen along axis k from its positive side (`flip` the negative): its material and place. */
  const seen = (k: 0 | 1 | 2, a: number, b: number, flip = false): { mat: string; at: number } => {
    const [i, j] = k === 0 ? [2, 1] as const : k === 1 ? [0, 2] as const : [0, 1] as const, e = flip ? -1 : 1;
    let best = { mat: "", at: -Infinity };
    for (const t of tris) {
      const [p, q, r] = t.p.map((v): P => [k === 0 ? v[0] : front - v[0], v[1], v[2]]) as [P, P, P];
      const det = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / det, v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
      if (at > best.at) best = { mat: t.material, at };
    }
    return best;
  };
  return { faces, seen, ahead: (y: number, z: number): number => front - seen(0, z, y).at };
}
const power = unit({ unit: "powerCar" }, 20.56), trailer = unit({ unit: "drivingTrailer" }, 26.4);

describe.each([["power car", power], ["driving trailer", trailer]] as const)("the ICE 2's %s", (_, { faces, seen, ahead }) => {
  it("has a rounded head, not a wedge: a blunt, full tip turning into the flanks", () => {
    // upright over half a metre of height, 5 cm back at most
    for (const y of [0.85, 1.0, 1.25]) expect(ahead(y, 0.3), `${y} m up`).toBeLessThan(0.06);
    // seen from above: flat in the middle, falling away faster and faster to the side
    const plan = [0.2, 0.5, 0.8, 1.0, 1.1].map((z) => ahead(1.3, z));
    expect(plan[1]! - plan[0]!).toBeLessThan(0.05);
    for (let i = 2; i < plan.length; i++) expect(plan[i]! - plan[i - 1]!).toBeGreaterThan(plan[i - 1]! - plan[i - 2]!);
    expect(plan[4]!).toBeGreaterThan(0.2);
    // the roof reaches its height only behind the windows
    expect(seen(1, 1.3, 0.05).at).toBeLessThan(2.6);
    expect(seen(1, 2.6, 0.05).at).toBeGreaterThan(3.3);
    expect(seen(1, 4.3, 0.3).at).toBeGreaterThan(3.7);
  });

  it("has a two-pane windscreen from 2.5 to 3.2 m with a dark centre bar and its lamp below", () => {
    const panes = faces("cabGlass").flat().filter((p) => Math.abs(p[2]) < 1.1);
    expect(Math.min(...panes.map((p) => p[1]))).toBeGreaterThan(2.48);
    expect(Math.max(...panes.map((p) => p[1]))).toBeLessThan(3.2);
    for (const z of [-0.8, 0.8]) expect(seen(0, z, 3.05).mat).toBe("cabGlass");
    expect(seen(0, 0, 3.1).mat).toBe("screenRim");
    expect(seen(0, 0.01, 2.33).mat).toBe("lampYellow");
    // lamps, slats and the flap's notch under it
    for (const s of [1, -1]) {
      expect(seen(0, s * 0.845, 1.7).mat).toBe("lampYellow");
      expect(seen(0, s * 0.65, 1.7).mat).toBe("lampRed");
      expect(seen(0, s * 0.1, 1.662).mat).toBe("slot");
    }
  });

  it("has a triangular cab side window along the windscreen's slope", () => {
    for (const flip of [false, true]) {
      const at = (d: number, y: number) => seen(2, d, y, flip).mat;
      expect(at(2.3, 2.6)).toBe("cabGlass");
      expect(at(2.3, 2.95)).toBe("white");
      expect(at(2.7, 2.8)).toBe("cabGlass");
      expect(at(2.95, 3.08)).toBe("cabGlass");
      expect(at(3.15, 2.8)).toBe("white");
    }
  });

  it("wears one red stripe that dips and narrows towards the flap, and the scoop on the left only", () => {
    const red = (d: number): [number, number] => {
      const ys = Array.from({ length: 90 }, (_, i) => 0.95 + i * 0.01).filter((y) => seen(2, d, y).mat === "red");
      return [Math.min(...ys), Math.max(...ys)];
    };
    const [far, mid, near] = [red(5.2), red(1.7), red(0.7)];
    expect(far[0]).toBeCloseTo(1.36, 1);
    expect(far[1]).toBeCloseTo(1.67, 1);
    expect(mid[1]).toBeLessThan(far[1] - 0.1);
    expect(near[1] - near[0]).toBeLessThan(0.22);
    expect(near[1]).toBeLessThan(1.32);
    expect(seen(2, 1.9, 1.48, true).mat).toBe("slot");
    expect(seen(2, 1.9, 1.48).mat).toBe("red");
  });
});

describe("the ICE 2's cars", () => {
  it("share one head", () => {
    for (const y of [0.5, 0.9, 1.3, 1.85, 2.3, 2.7, 3.3])
      for (const z of [0.2, 0.7, 1.05]) expect(power.ahead(y, z), `${y} m up, ${z} m out`).toBeCloseTo(trailer.ahead(y, z), 3);
  });

  it("run one dark window band through the driving trailer and the coach", () => {
    for (const [car, d0, d1] of [[trailer, 9.2, 24.45], [unit({ unit: "coach" }, 26.4), 2.15, 24.25]] as const)
      for (let d = d0; d <= d1; d += 0.35) expect(["glass", "rubberRim", "classMark"], `${d.toFixed(2)} m back`).toContain(car.seen(2, d, 2.4).mat);
    // white between the band and the door ahead of it, the door's own light in it
    expect(trailer.seen(2, 8.7, 2.4).mat).toBe("white");
    expect(trailer.seen(2, 7.71, 2.4).mat).toBe("glass");
  });

  it("keep the head in the distant model, 100 triangles a car", () => {
    for (const u of ["powerCar", "coach", "drivingTrailer"]) expect(dbIce2Lod({ unit: u }).triangleCount()).toBeLessThanOrEqual(100);
    expect(dbIce2({ unit: "powerCar" }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
  });
});
