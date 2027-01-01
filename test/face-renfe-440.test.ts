// What tells the unrebuilt Renfe 440 from the other Cercanias units (docs/models/spain-trains.md; generator/es440Nose.ts,
// es440Car.ts): two cab halves with the gangway door standing back between them, open down to the coupler, the square
// bumper pads, the skirt stepping up over the bogies and down round the doors, and the motor car's roof.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { designGlb } from "../generator/generate";
import { at, END_LENGTH, JOIN, MID_LENGTH, REACH } from "../generator/es440Shape";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-renfe-440";
type P = readonly [number, number, number];

/** A car's triangles, points as [d behind the face's tip (or the joint ahead), height, side]. */
function car(params: Record<string, string>, length: number, reach: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior), front = length / 2 - reach;
  const points = (...mats: string[]): P[] => tris.filter((t: Tri) => mats.includes(t.material)).flatMap((t) => t.p.map((p): P => [front - p[0], p[1], p[2]]));
  /** What shows at (a, b) seen along axis k from its positive side: 0 ahead [z, y], 2 the side [d, y]. */
  const seen = (k: 0 | 2, a: number, b: number): { mat: string; at: number } => {
    const i = k === 0 ? 2 : 0;
    let best = { mat: "", at: -Infinity };
    for (const t of tris) {
      const [p, q, r] = t.p.map((v): P => [k === 0 ? v[0] : front - v[0], v[1], v[2]]) as [P, P, P];
      const det = (q[i] - p[i]) * (r[1] - p[1]) - (r[i] - p[i]) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]) * (r[1] - p[1]) - (r[i] - p[i]) * (b - p[1])) / det, v = ((q[i] - p[i]) * (b - p[1]) - (a - p[i]) * (q[1] - p[1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const e = p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]);
      if (e > best.at) best = { mat: t.material, at: e };
    }
    return best;
  };
  return { points, seen, ahead: (y: number, z: number): number => front - seen(0, z, y).at };
}
const along = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p) => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);

const END = car({ livery: "cercanias" }, END_LENGTH, REACH);
const MID = car({ unit: "middleCar", livery: "cercanias" }, MID_LENGTH, 0.25);

describe("the 440's front", () => {
  it("stands the gangway door back between the two cab halves", () => {
    for (const y of [1.95, 2.7, 3.3]) expect(END.ahead(y, 0) - END.ahead(y, 0.38), `${y}`).toBeGreaterThan(0.12);
    expect(END.seen(0, 0, 2.7).mat).toBe("cabGlass");
  });
  it("is open under the door down to the coupler", () => {
    // the dark pocket over the bridge plate, and beside the coupler
    expect(END.ahead(1.83, 0)).toBeGreaterThan(0.4);
    for (const z of [-0.42, 0.42]) expect(END.ahead(1.06, z), `${z}`).toBeGreaterThan(0.4);
    expect(along(END.points("couplerIron"), 0)[0]).toBeCloseTo(-REACH, 2);
  });
  it("carries square pads, a screen in each half and no brow over them", () => {
    for (const s of [-1, 1]) {
      expect(END.seen(0, s * 0.97, 1.3).mat).toBe("pad");
      expect(END.seen(0, s * 0.95, 2.6).mat).toBe("cabGlass");
      expect(END.ahead(3.3, s * 0.9)).toBeGreaterThan(END.ahead(2.1, s * 0.9));
    }
  });
});

describe("the 440's sides and roof", () => {
  it("steps the skirt up over the bogies and down round the doors", () => {
    // the body paint's foot by length
    const foot = (c: typeof END, d: number): number => { for (let y = 0.6; y < 1.5; y += 0.02) if (c.seen(2, d, y).mat === "navy") return y; return 9; };
    for (const p of [3.6, 13, 22]) expect(foot(END, at(p) + JOIN), `${p}`).toBeGreaterThan(1.05);
    for (const p of [0.8, 6.8, 20.1, 26.3]) expect(foot(END, at(p) + JOIN), `${p}`).toBeLessThan(0.8);
    expect(foot(MID, MID_LENGTH / 2)).toBeGreaterThan(1.05);
  });
  it("gives the motor car its cowls, resistors and two pantographs, the middle car a plain roof", () => {
    for (const s of [-1, 1]) expect(END.points("cowl").filter((p) => s * p[2] > 1.1 && p[1] > 3.9).length).toBeGreaterThan(0);
    const [a, b] = along(END.points("resistor"), 0);
    expect(b - a).toBeGreaterThan(9);
    expect(MID.points("cowl", "resistor", "pantograph")).toHaveLength(0);
  });
  it("keeps cab door and rails to the driving trailer", () => {
    expect(END.points("rail").every((p) => p[0] < 0.4)).toBe(true);
  });
  it.each(["regional", "cercanias"])("lays nothing on another face: %s", (livery) => {
    for (const unit of ["endCar", "middleCar"]) expect(findCoplanarOverlaps(designGlb(ID, { unit, livery }))).toHaveLength(0);
  });
});
