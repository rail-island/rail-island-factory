// The first-generation Citaro's and the O 345 G's own shapes (generator/mercedesCity.ts,
// docs/models/recognisable-buses.md): the mask, the lamps, the driver's window, the tail, the paint.

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { streetBudgetOf } from "../generator/triangleBudget";
import { insideSeen, type Tri, type V3 } from "./collision";

const load = (id: string) => {
  const m = DESIGNS.get(id)!.build();
  const glb = toGlb(id, m);
  const g = parseGlb(glb);
  const tris = collectTriangles(g.json, g.bin);
  /** What a ray along x from beyond an end (+1 the front) meets first at height y, z metres to the right. */
  const from = (end: 1 | -1, y: number, z: number): string | undefined => {
    let best: { x: number; mat: string } | undefined;
    for (const t of tris) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const det = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
      if (Math.abs(det) < 1e-12) continue;
      const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / det;
      const v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]);
      if (!best || x * end > best.x * end) best = { x, mat: t.material };
    }
    return best?.mat;
  };
  return { m, glb, tris, from };
};

const teal = load("proc-vehicle-mb-citaro");
const blue = load("proc-vehicle-mb-citaro-blue");
const g = load("proc-vehicle-mb-o345-g");

describe.each([["Citaro", teal], ["Citaro (blue)", blue], ["O 345 G", g]] as const)("%s", (_n, b) => {
  it("closes, does not flicker and keeps the budget", () => {
    for (const d of [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as V3[]) expect(insideSeen(b.tris.map((t) => t.p as Tri), d, 0.06), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(b.glb)).toEqual([]);
    expect(b.m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(b.m));
  });
});

describe("the Citaro", () => {
  it("dips the windscreen's black foot under each wiper only", () => {
    for (const z of [-0.93, 0.93]) expect(["band", "black", "frame"]).toContain(blue.from(1, 1.03, z));
    expect(blue.from(1, 1.03, 0.2)).toBe("body");
  });

  it("draws the lamps out to a point over the bumper", () => {
    expect(teal.from(1, 0.57, 0.76)).toBe("lens");
    expect(teal.from(1, 0.7, 0.76)).not.toBe("lens");
  });

  it("has a rear window as wide as the tail between posts, amber over red on the corners", () => {
    expect([teal.from(-1, 2.3, 0.98), teal.from(-1, 2.3, 1.17)]).toEqual(["glassDark", "body"]);
    for (const s of [1, -1]) expect([teal.from(-1, 1.28, 1.18 * s), teal.from(-1, 1.13, 1.18 * s)]).toEqual(["lampAmber", "lampRed"]);
  });

  it("carries the roof cover on the blue one only", () => {
    const top = (b: typeof teal) => Math.max(...b.tris.flatMap((t) => t.p.map((p) => p[1]!)));
    expect(top(blue)).toBeGreaterThan(3.05);
    expect(top(teal)).toBeLessThan(3);
  });
});

describe("the O 345 G", () => {
  it("hangs its yellow panel into the red bumper between the lamps", () => {
    expect([g.from(1, 0.72, 0.3), g.from(1, 0.58, 0.3), g.from(1, 0.72, 1.15)]).toEqual(["body", "skirt", "skirt"]);
  });

  it("wraps the windscreen round the corners under rounded upper corners", () => {
    expect([g.from(1, 1.9, 1.1), g.from(1, 1.9, -1.1)]).toEqual(["glass", "glass"]);
    expect([g.from(1, 2.8, 0), g.from(1, 2.8, 1.19)]).toEqual(["sign", "body"]);
  });

  it("stacks four lamps on each rear corner: white, red, red, amber", () => {
    for (const s of [1, -1]) expect([0.91, 1.06, 1.21, 1.36].map((y) => g.from(-1, y, 1.13 * s))).toEqual(["lampHead", "lampRed", "lampRed", "lampAmber"]);
  });
});
