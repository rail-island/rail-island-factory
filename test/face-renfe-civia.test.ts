// What tells the Renfe Civia from the other Spanish units (docs/models/spain-trains.md; generator/esCiviaNose.ts,
// esCiviaCar.ts): the round oval shield in a red hood over the roof's edge, the narrow crew door and quarter
// pane, one flush band of dark glass from door to door, the A3 car's low door.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { renfeCivia, renfeCiviaLod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-civia";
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

const END = car({}, 22.4, 0.12), A3 = car({ unit: "middleCar" }, 17.75, 0);
const GLASS = ["glass", "sideGlass", "slot", "bandG"];

describe("the Civia's front", () => {
  it("wears a wide oval grey shield, widest beside the windscreen", () => {
    const shield = END.faces("shield").flat();
    expect(span(shield, 2)[1]).toBeGreaterThan(1.15);
    expect(span(shield, 2)[0]).toBeLessThan(-1.15);
    const wide = (y: number): number => { let z = 0; while (z < 1.4 && END.seen(0, z, y).mat !== "red") z += 0.01; return z; };
    expect(wide(2.75)).toBeGreaterThan(wide(2.1) + 0.15);
    expect(wide(2.75)).toBeGreaterThan(wide(3.6) + 0.1);
    expect(END.seen(0, 0.6, 2.8).mat).toBe("cabGlass");
  });

  it("carries the red over the roof's edge and round the cover's top, white below", () => {
    expect(span(END.faces("red").flat(), 1)[1]).toBeGreaterThan(3.8);
    for (const s of [1, -1]) {
      expect(END.seen(0, s * 0.4, 1.6).mat).toBe("red");
      expect(END.seen(0, s * 0.6, 1.1).mat).toBe("white");
      expect(END.seen(0, s * 1.0, 1.2).mat).toBe("white");
    }
  });

  it("is round in plan and leans back evenly, without a jutting foot", () => {
    expect(END.ahead(1.1, 0.3)).toBeLessThan(0.08);
    expect(END.ahead(1.1, 0.8) - END.ahead(1.1, 0.3)).toBeGreaterThan(0.1);
    const rake = (END.ahead(3.2, 0.3) - END.ahead(2.0, 0.3)) / 1.2;
    expect(rake).toBeGreaterThan(0.75);
    expect(rake).toBeLessThan(1.15);
  });

  it("has two almond lamps at each corner, white over red", () => {
    for (const s of [1, -1]) {
      expect(END.seen(0, s * 1.14, 2.07).mat).toBe("lampHead");
      expect(END.seen(0, s * 0.897, 1.78).mat).toBe("lampRed");
    }
  });
});

describe("the Civia's sides", () => {
  it("have a narrow crew door on white with its window and a small quarter pane, no black wedge", () => {
    for (const y of [1.75, 2.0, 2.2]) expect(END.seen(2, 2.9, y).mat, `${y} up`).toBe("white");
    expect(END.seen(2, 3.1, 2.95).mat).toBe("sideGlass");
    expect(END.seen(2, 2.32, 2.5).mat).toBe("sideGlass");
    expect(END.seen(2, 3.55, 2.4).mat).toMatch(/white|recess/);
  });

  it("carry one dark band of glass from the crew door to the joint, broken only by the doors", () => {
    for (let d = 4.0; d < 21.9; d += 0.1) if (Math.abs(d - 9.72) > 0.85 && Math.abs(d - 17.85) > 0.85) expect(GLASS, `${d.toFixed(1)} back`).toContain(END.seen(2, d, 2.45).mat);
  });

  it("step the A3's band down round its low door, the red line cut by the door", () => {
    for (const d of [2.5, 7.5]) expect(GLASS).toContain(A3.seen(2, d, 1.8).mat);
    for (const d of [1.2, 9.5, 15]) expect(A3.seen(2, d, 1.8).mat).toBe("white");
    expect(A3.seen(2, 4.5, 0.95).mat).toBe("white");
  });

  it("read renfe and the set's number on both sides", () => {
    for (const mat of ["logo", "numRed"]) for (const s of [1, -1]) expect(END.faces(mat).some((t) => t.every((p) => p[2] * s > 1.2 && p[0] > 3)), `${mat} ${s}`).toBe(true);
  });
});

describe("the Civia's units", () => {
  const units: Array<Record<string, string>> = [{ unit: "endCar" }, { unit: "middleCar" }, ...["3", "4", "5"].map((cars) => ({ unit: "train", cars }))];

  it.each(units)("have no faces on one plane and stay in the budget: %o", (v) => {
    const n = v["unit"] === "train" ? Number(v["cars"]) : 1;
    expect(findCoplanarOverlaps(designGlb(ID, v))).toEqual([]);
    expect(renfeCivia(v).exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * n);
    expect(renfeCiviaLod(v).triangleCount()).toBeLessThanOrEqual(100 * n);
  });

  it("carry both pantographs on the A3 alone", () => {
    const at = (cars: string): number[] => readTriangles(designGlb(ID, { unit: "train", cars })).filter((t) => t.material === "pantograph").map((t) => t.p[0]![0]);
    // the middle car of three, the third of four
    for (const x of at("3")) expect(Math.abs(x)).toBeLessThan(17.75 / 2);
    for (const x of at("4")) { expect(x).toBeLessThan(0); expect(x).toBeGreaterThan(-17.75); }
  });
});
