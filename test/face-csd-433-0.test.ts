// What makes the CSD 433.0 "Skaredy dablik" recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd433Number, csd433Spec } from "../generator/csd433";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd433, csd433Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

type Range = [number, number];
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);
const H = 12.12 / 2;

const model = (livery: string) => {
  const glb = toGlb("proc-vehicle-csd-433-0", csd433({ livery }));
  const tris = readTriangles(glb);
  /** Triangles of a material wholly inside a box of source metres: x behind the front buffers, y, z. */
  const on = (mat: string, x: Range, y: Range, z: Range = [-9, 9]) =>
    tris.filter((t) => t.material === mat && t.p.every((q) => H - q[0] >= x[0] && H - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
  return { glb, tris, on };
};
const box = (t: ReturnType<typeof readTriangles>) => { const { min, max } = triBounds(t); return { x0: H - max[0], x1: H - min[0], y0: min[1], y1: max[1], z0: min[2], z1: max[2] }; };

describe("the CSD 433.0", () => {
  const museum = model("black");
  const brno = model("redLining");

  it("tells 433.049 from 433.001 by star, headlight and plate", () => {
    expect([csd433Number("black"), csd433Number("redLining")]).toEqual(["433.049", "433.001"]);
    const star = box(museum.on("star", [0.6, 0.9], [2.2, 3.5]));
    expect(star.z1 - star.z0).toBeGreaterThan(0.8);
    expect(museum.on("wheelRed", [0.6, 0.8], [2.6, 3.1]).length).toBeGreaterThan(20);
    expect(museum.on("lampHead", [0.5, 1], [3.4, 3.9])).toEqual([]);
    expect(box(museum.on("plate", [0.6, 0.8], [2.2, 3.5])).y1).toBeLessThan(2.6);
    expect(brno.tris.filter((t) => /star/i.test(t.material))).toEqual([]);
    expect(brno.on("lampHead", [0.5, 1], [3.4, 3.9]).length).toBeGreaterThan(4);
    expect(box(brno.on("plate", [0.6, 0.8], [2.2, 3.5])).y0).toBeGreaterThan(3.1);
    for (const m of [museum, brno]) for (const s of [-1, 1]) expect(m.on("lampHead", [0.5, 0.7], [1.3, 1.7], side(s, [0.4, 0.9])).length).toBeGreaterThan(4);
  });

  it("wears a flat flared chimney or a round one", () => {
    const top = (m: typeof museum, y: Range) => box(m.on("smokebox", [1, 2.3], y, [-0.4, 0.4]));
    const flat = top(museum, [4.29, 4.4]);
    expect(flat.y1).toBeCloseTo(4.34, 2);
    expect(flat.x1 - flat.x0).toBeGreaterThan(2 * (flat.z1 - flat.z0));
    const round = top(brno, [4.1, 4.4]);
    expect(round.y1).toBeCloseTo(4.2, 2);
    expect(round.x1 - round.x0).toBeCloseTo(round.z1 - round.z0, 1);
  });

  it("carries three round domes of one size", () => {
    for (const x of [3.18, 4.6, 6.02]) {
      const d = box(museum.on("paint", [x - 0.62, x + 0.62], [3.65, 4.2], [-0.6, 0.6]));
      expect((d.x0 + d.x1) / 2).toBeCloseTo(x, 1);
      expect(d.y1).toBeCloseTo(4.1, 1);
      expect(d.z1 - d.z0).toBeCloseTo(0.99, 1);
    }
  });

  it("steps the side tanks up over the motion", () => {
    for (const s of [-1, 1]) {
      const ahead = box(museum.on("paint", [2.05, 5.51], [1.4, 2.74], side(s, [0.8, 1.53])));
      expect(ahead.x0).toBeCloseTo(2.1, 2);
      expect(ahead.y1).toBeCloseTo(2.73, 2);
      expect(box(museum.on("black", [2.05, 5.51], [1.75, 1.8], side(s, [0.8, 1.53]))).y0).toBeCloseTo(1.785, 2);
      const behind = box(museum.on("paint", [5.45, 7.79], [1.4, 2.74], side(s, [0.8, 1.53])));
      expect(behind.y0).toBeCloseTo(1.47, 2);
      // the line turns the front corner on 433.049 only
      expect(museum.on("lining", [2.05, 2.15], [1.8, 2.7], side(s, [0.8, 1.53])).length).toBeGreaterThan(4);
      expect(brno.on("lining", [2.05, 2.15], [1.8, 2.7], side(s, [0.8, 1.53]))).toEqual([]);
    }
  });

  it("edges the running board red on 433.001, and reddens the wheels on 433.049", () => {
    expect(museum.tris.filter((t) => t.material === "boardRed")).toEqual([]);
    for (const s of [-1, 1]) {
      expect(brno.on("boardRed", [0.6, 2.3], [1.1, 1.8], side(s, [0.9, 1.5])).length).toBeGreaterThan(20);
      expect(brno.on("boardRed", [5.2, 11.4], [1.3, 1.5], side(s, [1.3, 1.5])).length).toBeGreaterThan(12);
    }
    const red = (livery: string) => { const c = csd433Spec(livery).palette!.wheel!.color as string; return parseInt(c.slice(1, 3), 16) > 2 * parseInt(c.slice(3, 5), 16); };
    expect([red("black"), red("redLining")]).toEqual([true, false]);
  });

  it("undercuts the bunker and stands a narrow coal box on it", () => {
    expect(box(museum.on("paint", [9.8, 11.75], [1.4, 2.0])).x1).toBeCloseTo(11.45, 1);
    expect(box(museum.on("paint", [9.8, 11.75], [2.05, 2.85])).x1).toBeCloseTo(11.7, 2);
    const boards = box(museum.on("board", [10.4, 11.75], [3.6, 4]));
    expect(boards.y1).toBeCloseTo(3.9, 2);
    expect(boards.z1 - boards.z0).toBeCloseTo(1.8, 1);
    expect(museum.on("plate", [11.6, 11.8], [2.3, 2.6]).length).toBeGreaterThan(0);
    // the great hood reaches back over the place of a lamp that is not there
    expect(box(museum.on("smokebox", [11.69, 12.2], [3.1, 3.6])).x1).toBeCloseTo(12.03, 1);
    expect(museum.on("lampHead", [11.3, 12.3], [1, 4])).toEqual([]);
  });

  it("stands on its measured wheelbase, 1'D1'", () => {
    const { wheels } = csd433Spec("black").gear;
    expect(wheels.map((w) => w.x)).toEqual([1.61, 3.92, 5.32, 6.72, 8.12, 10.59]);
    expect(wheels.map((w) => w.d)).toEqual([0.88, 1.15, 1.15, 1.15, 1.15, 0.88]);
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [livery, { glb, tris }] of [["black", museum], ["redLining", brno]] as const) {
      expect(tris.length).toBeLessThanOrEqual(16000);
      const b = box(tris);
      expect(b.x1 - b.x0).toBeCloseTo(12.12, 2);
      expect(b.z1 - b.z0).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const lod = readTriangles(toGlb("lod", csd433Lod({ livery })));
      expect(lod.length).toBeGreaterThanOrEqual(50);
      expect(lod.length).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${livery} ${dir}`).toEqual([]);
    }
  });
});
