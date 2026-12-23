// What makes the CSD 636.0 Mallet recognisable (docs/models/recognisable-steam.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { csd636Engine, CSD636_NUMBER } from "../generator/csd636";
import { csd636TenderSpec, CSD636_TENDER_NUMBER } from "../generator/csd636Tender";
import { toGlb } from "../generator/generate";
import { parseGlb } from "../generator/glbParse";
import { triBounds } from "../generator/glbTriangles";
import { readTriangles } from "../generator/renderGlbThumb";
import { csd636, csd636Lod } from "../generator/steamLocos";
import { insideSeen, type V3 } from "./collision";

const built = (unit: string) => {
  const glb = toGlb("proc-vehicle-csd-636", csd636({ unit }));
  return { glb, tris: readTriangles(glb) };
};
type Tris = ReturnType<typeof built>["tris"];
type Range = [number, number];
const size = (tris: Tris) => { const { min, max } = triBounds(tris); return max.map((v, i) => v - min[i]!) as V3; };
/** Triangles (of a material, when named) wholly inside a box of source metres: x behind the front of the unit, y, z. */
const within = (tris: Tris, half: number, mat: string | null, x: Range, y: Range, z: Range = [-9, 9]) =>
  tris.filter((t) => (mat === null || t.material === mat) && t.p.every((q) => half - q[0] >= x[0] && half - q[0] <= x[1] && q[1] >= y[0] && q[1] <= y[1] && q[2] >= z[0] && q[2] <= z[1]));
const side = (s: number, r: Range): Range => (s > 0 ? r : [-r[1], -r[0]]);

describe("the CSD 636.0", () => {
  const engine = built("locomotive");
  const tender = built("tender");
  const [E, T] = [15.2 / 2, 7.37 / 2];
  const on = (mat: string | null, x: Range, y: Range, z?: Range) => within(engine.tris, E, mat, x, y, z);
  const behind = (mat: string | null, x: Range, y: Range, z?: Range) => within(tender.tris, T, mat, x, y, z);

  it("stands on a leading axle and two engines of three, the tender on four even axles", () => {
    const wheels = csd636Engine().gear.wheels;
    expect(wheels.map((w) => w.x)).toEqual([1.624, 4.074, 5.774, 7.474, 10.124, 11.824, 13.524]);
    expect(wheels.map((w) => w.d)).toEqual([0.95, 1.44, 1.44, 1.44, 1.44, 1.44, 1.44]);
    const back = csd636TenderSpec().gear.wheels.map((w) => w.x);
    // the published wheelbase with the tender
    expect(15.2 + back.at(-1)! - 1.624).toBeCloseTo(19.182, 2);
    for (let i = 1; i < back.length; i++) expect(back[i]! - back[i - 1]!).toBeCloseTo(1.62, 2);
  });

  it("carries far larger low-pressure cylinders in front than high-pressure ones behind", () => {
    const [lp, hp] = csd636Engine().gear.engines.map((e) => e.cylinder!);
    expect(lp!.r).toBeGreaterThan(1.3 * hp!.r);
    // the casings about the cylinders, outside the frames
    for (const s of [-1, 1]) {
      const [front, rear] = [2.24, 8.29].map((x) => size(on("paint", [x, x + 1.05], [0.2, 1.85], side(s, [0.54, 1.55]))));
      expect(front![1]).toBeGreaterThan(1.2 * rear![1]);
    }
  });

  it("turns the front cylinders, motion and exhaust column with the front engine", () => {
    type Gltf = { nodes: Array<{ name?: string; mesh?: number }>; meshes: Array<{ primitives: Array<{ attributes: { POSITION: number } }> }>; accessors: Array<{ min: V3; max: V3 }> };
    const g = parseGlb(engine.glb).json as unknown as Gltf;
    const own = g.nodes.find((n) => n.name === "bogie1")!;
    const boxes = g.meshes[own.mesh!]!.primitives.map((p) => g.accessors[p.attributes.POSITION]!);
    const reach = (k: number) => Math.max(...boxes.map((b) => b.max[k]!)) - Math.min(...boxes.map((b) => b.min[k]!));
    // as wide as the low-pressure casings, as high as the foot of the smokebox
    expect(reach(2)).toBeGreaterThan(2.8);
    expect(reach(1)).toBeGreaterThan(1.5);
  });

  it("lines up chimney, two domes and the twin-drum purifier at one height", () => {
    const tops = ([[2.2, 3.25], [3.3, 4.3], [4.7, 6.0]] as Range[]).map((x) => triBounds(on(null, x, [4.1, 4.8], [-0.6, 0.6])).max[1]);
    for (const y of tops) expect(y).toBeCloseTo(4.62, 1);
    // two drums side by side: metal either side of the middle, none on it, behind the hood
    for (const s of [-1, 1]) expect(on(null, [6.7, 7.9], [3.8, 4.7], side(s, [0.05, 0.75])).length).toBeGreaterThan(10);
    expect(on("star", [0, 15], [0, 5])).toEqual([]);
  });

  it("stands two lamps on a platform far ahead of the door and its red plate", () => {
    for (const s of [-1, 1]) expect(on("lampHead", [0.4, 1.2], [1.3, 1.9], side(s, [0.6, 1.2])).length).toBeGreaterThan(4);
    const plate = triBounds(on("plate", [1.4, 1.9], [2.7, 3.4]));
    expect((plate.min[2] + plate.max[2]) / 2).toBeCloseTo(0, 0);
    expect(CSD636_NUMBER).toBe("636.001");
    for (const s of [-1, 1]) expect(on("plateText", [12.6, 13.5], [1.9, 2.4], side(s, [1.4, 1.55])).length).toBeGreaterThan(20);
  });

  it("wears no red but its number plates, as no photograph shows any", () => {
    for (const mat of ["wheel", "beam", "rodRed"]) {
      const c = csd636Engine().palette![mat]!.color;
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(Math.max(r!, g!, b!) - Math.min(r!, g!, b!), mat).toBeLessThan(16);
    }
  });

  it("raises the tender's coal walls behind sloping shelves, with a chest, steps and two high lamps at the rear", () => {
    for (const s of [-1, 1]) {
      expect(behind("shelf", [0.5, 2.7], [2.8, 3.25], side(s, [0.9, 1.45])).length).toBeGreaterThan(1);
      expect(behind("lampHead", [6.4, 6.8], [2.7, 3.2], side(s, [1, 1.4])).length).toBeGreaterThan(4);
      expect(behind("plateText", [3.6, 4.4], [2, 2.5], side(s, [1.4, 1.55])).length).toBeGreaterThan(20);
    }
    expect(size(behind("paint", [6.2, 6.75], [1.1, 2]))[2]).toBeGreaterThan(2.2);
    expect(behind("strap", [6.2, 6.5], [2.2, 2.8], [-0.9, 0.9]).length).toBeGreaterThan(20);
    expect(CSD636_TENDER_NUMBER).toBe("526.001");
  });

  it("stays in the budget, closed and free of flicker, with a distant model", () => {
    for (const [unit, b, length] of [["locomotive", engine, 15.2], ["tender", tender, 7.3]] as const) {
      expect(b.tris.length, unit).toBeLessThanOrEqual(16000);
      expect(size(b.tris)[0], unit).toBeCloseTo(length, 1);
      expect(size(b.tris)[2], unit).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(b.glb), unit).toEqual([]);
      const lod = readTriangles(toGlb("lod", csd636Lod({ unit })));
      expect(lod.length, unit).toBeGreaterThanOrEqual(50);
      expect(lod.length, unit).toBeLessThanOrEqual(100);
      for (const dir of [[0, 0.4, 1], [0, 0.4, -1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as [V3, V3, V3]), dir, 0.04).filter((p) => p[1] > 1.1), `${unit} ${dir}`).toEqual([]);
    }
  });
});
