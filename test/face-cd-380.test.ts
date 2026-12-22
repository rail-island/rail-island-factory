// What makes the CD 380 recognisable (docs/models/recognisable-trains.md "cd-380").

import { describe, expect, it } from "vitest";
import { cd380, cd380Lod, CD380_RAKE } from "../generator/cd380";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { insideSeen } from "./collision";

const built = (livery: string) => {
  const m = cd380({ livery });
  const glb = toGlb("proc-vehicle-cd-380", m);
  return { m, glb, tris: readTriangles(glb) };
};

describe("the CD 380's face", () => {
  const { tris } = built("cd");
  const glass = tris.filter((t) => t.material === "screen" && t.p.every((q) => q[0] > 7));
  const tip = (y0: number, y1: number, z0: number, z1: number) =>
    Math.max(...glass.flatMap((t) => t.p).filter(([, y, z]) => y >= y0 && y <= y1 && Math.abs(z) >= z0 && Math.abs(z) <= z1).map((q) => q[0]));

  it("wraps one windscreen, wider at its head, round both corners", () => {
    const width = (y0: number, y1: number) => { const b = triBounds(glass.filter((t) => t.p.some((q) => q[1] >= y0 && q[1] <= y1))); return b.max[2] - b.min[2]; };
    expect(width(3.7, 3.8)).toBeGreaterThan(2.1);
    const foot = glass.flatMap((t) => t.p).filter((q) => q[1] < 3.0).map((q) => Math.abs(q[2]));
    expect(Math.max(...foot)).toBeLessThan(0.95);
    expect(tip(3.3, 3.8, 0, 0.3) - tip(3.3, 3.8, 0.95, 1.2)).toBeGreaterThan(0.1);
  });

  it("marks its windscreen and its cab doors' windows as glass in every livery", () => {
    for (const livery of ["cd", "zssk"]) {
      const { m, tris: all } = built(livery);
      expect((m as unknown as { palette: Record<string, { glass?: boolean }> }).palette.screen!.glass, livery).toBe(true);
      expect(all.some((t) => t.material === "screen" && t.p.every((q) => q[0] > 7)), livery).toBe(true);
      expect(all.some((t) => t.material === "screen" && t.p.every((q) => Math.abs(q[2]) > 1.3 && Math.abs(q[0]) < 7.5)), livery).toBe(true);
    }
  });

  it("leans the face and the windscreen back in one line under a domed brow", () => {
    const at = (mat: string, y: number) => Math.max(...tris.filter((t) => t.material === mat).flatMap((t) => t.p).filter((q) => q[0] > 7 && Math.abs(q[1] - y) < 0.01 && Math.abs(q[2]) < 0.05).map((q) => q[0]));
    expect(at("silver", 1.5) - at("silver", 2.88)).toBeCloseTo(CD380_RAKE * 1.38, 1);
    const { max } = triBounds(glass);
    const crest = triBounds(tris.filter((t) => t.material === "blue" && t.p.every((q) => Math.abs(q[0]) > 6.9 && Math.abs(q[2]) < 0.3)));
    expect(crest.max[1] - max[1]).toBeGreaterThan(0.35);
  });

  it("stands a ledge out ahead of the face over wide buffers, a plough under them", () => {
    const tread = triBounds(tris.filter((t) => t.material === "tread" && t.p.every((q) => q[0] > 7)));
    expect(tread.max[0]).toBeGreaterThan(8.4);
    expect(tread.max[1]).toBeCloseTo(1.5, 1);
    const buffer = triBounds(tris.filter((t) => t.material === "bufferPlate" && t.p.every((q) => q[0] > 8 && q[2] > 0)));
    expect(buffer.max[2] - buffer.min[2]).toBeGreaterThan(1.5 * (buffer.max[1] - buffer.min[1]));
    expect(triBounds(tris.filter((t) => t.material === "plough")).min[1]).toBeLessThan(0.2);
  });
});

describe("the CD 380's sides and roof", () => {
  const { tris } = built("cd");

  it("leans each louvre out to its lip and slants the panel's ends with the nose", () => {
    const slats = tris.filter((t) => t.material === "slatSilver").flatMap((t) => t.p).filter((q) => q[2] > 0);
    const lips = [...new Set(slats.filter((q) => q[2] > 1.505 && q[1] < 2.88).map((q) => q[1].toFixed(3)))];
    expect(lips.length).toBeGreaterThanOrEqual(6);
    const end = (lo: number, hi: number) => Math.max(...slats.filter((q) => q[1] > lo && q[1] < hi).map((q) => q[0]));
    expect(end(2.1, 2.3)).toBeGreaterThan(end(3.4, 3.6) + 0.2);
  });

  it("raises the row of five roof lights over the others, turned about from side to side", () => {
    const lights = tris.filter((t) => t.material === "roofGloss").flatMap((t) => t.p);
    const mean = (s: number) => { const x = lights.filter((q) => q[2] * s > 0 && q[1] > 4.35).map((q) => q[0]); return (Math.min(...x) + Math.max(...x)) / 2; };
    expect(mean(-1)).toBeGreaterThan(0.4);
    expect(mean(1)).toBeCloseTo(-mean(-1), 3);
  });
});

describe("the CD 380 in each livery", () => {
  for (const livery of ["cd", "zssk"])
    it(`${livery}: closed, without overlaps, within its budget`, () => {
      const { m, glb, tris } = built(livery);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(cd380Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
      // the earlier model's shell was open at the cabs; above 4.5 m only the pantographs stand
      const body = tris.map((t) => t.p).filter((p) => p.every((q) => q[1] < 4.7));
      for (const dir of [[0, 0.4, 1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05]] as const)
        expect(insideSeen(body, [...dir], 0.05).filter((q) => q[1] < 4.5), dir.join(",")).toEqual([]);
    });
});
