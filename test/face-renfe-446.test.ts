// What tells the Renfe 446 from the other Cercanias units (docs/models/spain-trains.md; generator/es446Nose.ts,
// es446Car.ts): the flat face leaning back over an upright white wedge, black glass round its corners, the cab
// side's one window in a slanted grey field, the purple lettering and the white mark on red.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { renfe446, renfe446Lod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-446";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

/** A car's triangles, points as [d behind the nose's tip (or the joint ahead), height, side]. */
function car(params: Record<string, string>, length: number, reach: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = length / 2 - reach;
  const faces = (...mats: string[]): P[][] => tris.filter((t: Tri) => mats.includes(t.material)).map((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** What shows at the point (a, b) seen along axis k from its positive side: 0 ahead [z, y], 1 above [d, z], 2 the side [d, y]. */
  const seen = (k: 0 | 1 | 2, a: number, b: number): { mat: string; at: number } => {
    const [i, j] = k === 0 ? [2, 1] as const : k === 1 ? [0, 2] as const : [0, 1] as const;
    let best = { mat: "", at: -Infinity };
    for (const t of tris) {
      const [p, q, r] = t.p.map((v): P => [k === 0 ? v[0] : front - v[0], v[1], v[2]]) as [P, P, P];
      const det = (q[i] - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (q[j] - p[j]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]) * (r[j] - p[j]) - (r[i] - p[i]) * (b - p[j])) / det, v = ((q[i] - p[i]) * (b - p[j]) - (a - p[i]) * (q[j] - p[j])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]);
      if (at > best.at) best = { mat: t.material, at };
    }
    return best;
  };
  return { faces, seen, ahead: (y: number, z: number): number => front - seen(0, z, y).at };
}

const END = car({}, 25.6, 0.12);

describe("the 446's front", () => {
  it("leans back in one plane over an upright white wedge, the bumper standing out at its foot", () => {
    // a quarter of a metre a metre up from the crease to the display
    for (const [y0, y1] of [[1.65, 2.25], [2.4, 3.1], [3.15, 3.4]] as const) {
      const rake = (END.ahead(y1, 0.62) - END.ahead(y0, 0.62)) / (y1 - y0);
      expect(rake, `${y0}`).toBeGreaterThan(0.2);
      expect(rake, `${y0}`).toBeLessThan(0.36);
    }
    expect(Math.abs(END.ahead(1.5, 0.75) - END.ahead(1.28, 0.75))).toBeLessThan(0.02);
    expect(END.ahead(1.1, 0.75)).toBeLessThan(END.ahead(1.4, 0.75) - 0.04);
    // the chin runs back under it
    expect(END.ahead(0.55, 0.3)).toBeGreaterThan(END.ahead(0.85, 0.8) + 0.3);
  });

  it("is flat across with tight corners", () => {
    expect(END.ahead(2.0, 1.1) - END.ahead(2.0, 0.1)).toBeLessThan(0.07);
    expect(END.ahead(2.0, 1.33) - END.ahead(2.0, 1.1)).toBeGreaterThan(0.05);
  });

  it("has black glass round the corners and red only as a thin line below it", () => {
    for (const z of [0.6, -0.6]) expect(END.seen(0, z, 2.8).mat).toBe("cabGlass");
    for (const y of [2.33, 2.7, 3.1]) expect(["cabMask", "sideGlass"]).toContain(END.seen(2, 0.75, y).mat);
    for (const y of [2.24, 2.28]) expect(END.seen(0, 0.5, y).mat).toBe("red");
    for (const y of [2.2, 1.6]) for (const z of [1.0, -1.0]) expect(END.seen(0, z, y).mat).toBe("white");
    expect(END.seen(0, 0.8, 3.3).mat).toBe("red");
  });

  it("reads renfe in purple over the red disc with its white hook", () => {
    const front = END.faces("logo").filter((t) => t.every((p) => p[0] < 0.4 && Math.abs(p[2]) < 0.6)).flat();
    expect(span(front, 2)[1] - span(front, 2)[0]).toBeGreaterThan(0.7);
    for (const s of [1, -1]) expect(END.seen(0, s * 0.1, 1.7).mat).toBe("red");
    const mark = END.faces("white").filter((t) => t.every((p) => Math.hypot(p[1] - 1.7, p[2]) < 0.1 && p[0] < 0.2));
    expect(mark.length).toBeGreaterThan(10);
  });
});

describe("the 446's cab side", () => {
  it("has the crew's window alone in a slanted grey field, no second door", () => {
    expect(END.seen(2, 1.7, 2.7).mat).toBe("sideGlass");
    expect(END.seen(2, 2.05, 2.7).mat).toBe("panelG");
    // the field's rear edge slants back upward
    expect(END.seen(2, 2.3, 2.4).mat).toBe("white");
    expect(END.seen(2, 2.3, 3.0).mat).toBe("panelG");
    for (let d = 2.15; d < 2.9; d += 0.05) for (const y of [2.4, 2.7]) expect(["white", "panelG", "grille", "rib"], `${d.toFixed(2)} ${y}`).toContain(END.seen(2, d, y).mat);
  });

  it("drops the red and the purple band to the skirt and reads renfe low and high on both sides", () => {
    expect(END.seen(2, 1.8, 1.05).mat).toBe("red");
    expect(END.seen(2, 2.35, 1.05).mat).toBe("purple");
    for (const s of [1, -1]) {
      const words = END.faces("logo").filter((t) => t.every((p) => p[2] * s > 1.1)).flat();
      expect(words.some((p) => p[0] < 1.2 && p[1] < 2)).toBe(true);
      expect(words.some((p) => p[0] > 2.9 && p[1] > 3)).toBe(true);
    }
  });
});

describe("the 446's units", () => {
  it.each([[{ unit: "endCar" }, 1], [{ unit: "middleCar" }, 1], [{ unit: "train", cars: "3" }, 3]] as const)("have no faces on one plane and stay in the budget: %o", (v, n) => {
    expect(findCoplanarOverlaps(designGlb(ID, v))).toEqual([]);
    expect(renfe446(v).exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * n);
    expect(renfe446Lod(v).triangleCount()).toBeLessThanOrEqual(100 * n);
  });

  it("carry the fairing on the motor cars and both pantographs on the trailer", () => {
    const at = (mat: string): number[] => readTriangles(designGlb(ID, { unit: "train", cars: "3" })).filter((t) => t.material === mat).map((t) => t.p[0]![0]);
    for (const x of at("pantograph")) expect(Math.abs(x)).toBeLessThan(12.4);
    for (const x of at("fairing")) expect(Math.abs(x)).toBeGreaterThan(12.4);
  });
});
