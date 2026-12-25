// What tells the Renfe 592 "camello" and its two builds apart (docs/models/spain-trains.md; generator/es592Nose.ts,
// es592Car.ts): the 592.0's creased flat face with a gangway door and square lamps, the 592.2's one-piece raked
// windscreen under a hood over a bulging panel, the short boxy humps with grilles in their sides.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { renfe592, renfe592Lod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-592";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A motor car's triangles, points as [d behind the face, height, side]. */
function car(livery: string) {
  const tris = readTriangles(designGlb(ID, { unit: "endCar", livery })).filter((t) => !t.interior);
  const front = tris.reduce((x, t) => Math.max(x, ...t.p.map((p) => p[0])), -Infinity) - 0.35;
  const faces = (...mats: string[]): P[][] => tris.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** What shows at (z, y) from ahead: its material and how far it lies behind the crease. */
  const ahead = (z: number, y: number): { mat: string; d: number } => {
    let best = { mat: "", d: Infinity };
    for (const t of tris) {
      const [p, q, r] = t.p as [P, P, P], det = (q[2] - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((z - p[2]) * (r[1] - p[1]) - (r[2] - p[2]) * (y - p[1])) / det, v = ((q[2] - p[2]) * (y - p[1]) - (z - p[2]) * (q[1] - p[1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = front - (p[0] + u * (q[0] - p[0]) + v * (r[0] - p[0]));
      if (d < best.d) best = { mat: t.material, d };
    }
    return best;
  };
  return { faces, ahead };
}
const OLD = car("regional"), NEW = car("mediaDistancia");

describe("the 592.0's front", () => {
  it("is creased over the coupler and leans back above it, flat across", () => {
    expect(OLD.ahead(0.9, 1.75).d).toBeLessThan(0.05);
    expect(OLD.ahead(1.38, 3.05).d).toBeGreaterThan(0.2);
    expect(OLD.ahead(0.35, 0.8).d).toBeGreaterThan(-0.4);
    expect(Math.abs(OLD.ahead(1.2, 2.12).d - OLD.ahead(0.5, 2.12).d)).toBeLessThan(0.01);
  });
  it("has a window in its gangway door between two in pale frames, slate round them", () => {
    for (const z of [0, 0.7, -0.7]) expect(OLD.ahead(z, 2.75).mat, `${z}`).toBe("cabGlass");
    for (const z of [0.46, -0.46]) expect(OLD.ahead(z, 2.6).mat).toBe("frame");
    expect(OLD.ahead(0.6, 2.0).mat).toBe("slate");
    expect(OLD.ahead(0.9, 3.45).mat).toBe("dome");
  });
  it("has wide square lamps: white alone on the viewer's left, red beside white on the right", () => {
    // the viewer's left is the car's right (+Z)
    expect(OLD.ahead(1.13, 1.56).mat).toBe("lampHead");
    expect(OLD.ahead(0.8, 1.6).mat).not.toBe("lampRed");
    expect(OLD.ahead(-0.8, 1.56).mat).toBe("lampRed");
    expect(OLD.ahead(-1.13, 1.56).mat).toBe("lampHead");
  });
});

describe("the 592.2's front", () => {
  it("bulges below a raked screen under a jutting hood", () => {
    expect(NEW.ahead(0.7, 1.75).d).toBeLessThan(NEW.ahead(0.7, 2.2).d - 0.1);
    expect(NEW.ahead(0.1, 3.05).d).toBeGreaterThan(NEW.ahead(0.1, 2.25).d + 0.1);
    expect(NEW.ahead(1.25, 3.2).d).toBeLessThan(NEW.ahead(1.25, 3.13).d - 0.03);
  });
  it("has one black screen from side to side, no gangway door, lamps sunk in the panel", () => {
    for (let z = -1.3; z <= 1.31; z += 0.1) expect(["cabMask", "cabGlass", "paneRim", "rubber"], z.toFixed(1)).toContain(NEW.ahead(z, 2.7).mat);
    expect(NEW.faces("seam").flat().every((p) => p[0] > 0.5)).toBe(true);
    expect(NEW.ahead(1.12, 1.59).mat).toBe("lampHead");
    expect(NEW.ahead(-0.98, 1.59).mat).toBe("lampRed");
  });
  it("runs orange over purple up to the coupler's opening and reads renfe on the panel", () => {
    for (const z of [1.25, -1.25]) { expect(NEW.ahead(z, 1.41).mat).toBe("orange"); expect(NEW.ahead(z, 1.25).mat).toBe("purple"); }
    const word = NEW.faces("purple").filter((t) => t.every((p) => p[0] < 0.1 && p[1] > 1.6 && p[1] < 2)).flat();
    expect(span(word, 2)[1] - span(word, 2)[0]).toBeGreaterThan(0.7);
  });
});

describe("the 592's cars", () => {
  it("carry two short boxy humps with steep ends and black grilles in both sides, not on their ends", () => {
    for (const c of [OLD, NEW]) {
      const ends = c.faces("hump"), d = [...new Set(ends.flat().map((p) => Math.round(p[0] * 100) / 100))].sort((a, b) => a - b);
      expect(d).toHaveLength(8);
      // each under 2.7 m long, its ends leaning less than 0.2 m over 0.6 m
      for (const k of [0, 4]) { expect(d[k + 3]! - d[k]!).toBeLessThan(2.7); expect(d[k + 1]! - d[k]!).toBeLessThan(0.2); expect(d[k + 3]! - d[k + 2]!).toBeLessThan(0.2); }
      for (const s of [1, -1]) expect(c.faces("louvre").filter((t) => t.every((p) => p[1] > 3.35 && p[2] * s > 1.1)).length).toBeGreaterThan(30);
    }
  });
  it("smoke from the exhaust's edge behind the first hump on the right", () => {
    for (const livery of ["regional", "mediaDistancia"]) {
      const m = renfe592({ unit: "endCar", livery }), [e] = m.emitters();
      expect(m.emitters()).toHaveLength(1);
      const lid = car(livery).faces("exhaust").flat();
      expect(e!.at[1]).toBeCloseTo(span(lid, 1)[1], 3);
      expect(e!.at[2]).toBeCloseTo(span(lid, 2)[1], 3);
      expect(e!.at[2]).toBeGreaterThan(1);
    }
  });
  const UNITS = ["regional", "mediaDistancia"].flatMap((livery) => [[{ unit: "endCar", livery }, 1], [{ unit: "middleCar", livery }, 1], [{ unit: "train", cars: "3", livery }, 3]] as Array<[Record<string, string>, number]>);
  it.each(UNITS)("have no faces on one plane and stay in the budget: %o", (v, n) => {
    expect(findCoplanarOverlaps(designGlb(ID, v))).toEqual([]);
    expect(renfe592(v).exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * n);
    expect(renfe592Lod(v).triangleCount()).toBeLessThanOrEqual(100 * n);
  });
});
