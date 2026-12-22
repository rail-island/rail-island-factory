// What makes the DB 628 recognisable (docs/models/recognisable-trains.md "db-628").

import { describe, expect, it } from "vitest";
import { db628, db628Cars, db628Lod } from "../generator/db628";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { insideSeen, type V3 } from "./collision";

const built = (p: Record<string, string> = {}) => {
  const m = db628(p);
  const glb = toGlb("proc-vehicle-db-628", m);
  return { m, glb, tris: readTriangles(glb) };
};
const LIVERIES = ["mint", "red"] as const;

describe("the DB 628's face", () => {
  const mint = built();
  const red = built({ livery: "red" });
  /** Triangles of the cab end's skin and fittings of a material. */
  const front = (b: typeof mint, mat: string) => triBounds(b.tris.filter((t) => t.material === mat && t.p.every((q) => q[0] > 10)));

  it("has one wide windscreen raked back, the destination display behind its top edge", () => {
    for (const b of [mint, red]) {
      const glass = b.tris.filter((t) => t.material === "glass" && t.p.every((q) => q[0] > 10.1 && Math.abs(q[2]) < 1.2));
      const { min, max } = triBounds(glass);
      expect(max[2] - min[2]).toBeGreaterThan(2.1);
      const xAt = (y: number) => Math.max(...glass.flatMap((t) => t.p).filter((q) => Math.abs(q[1] - y) < 0.12).map((q) => q[0]));
      expect(xAt(2.3) - xAt(3.05)).toBeGreaterThan(0.12);
      const display = front(b, "display");
      expect(display.min[1]).toBeGreaterThan(3.05);
      expect(display.max[1]).toBeGreaterThanOrEqual(max[1]);
      expect(display.max[2] - display.min[2]).toBeGreaterThan(2);
    }
  });

  it("carries a round lamp at each corner over the buffers and a third under the windscreen", () => {
    const head = mint.tris.filter((t) => t.material === "lampWhite" && t.p.every((q) => q[0] > 10));
    const top = triBounds(head.filter((t) => t.p.every((q) => Math.abs(q[2]) < 0.3)));
    expect((top.min[1] + top.max[1]) / 2).toBeCloseTo(2.08, 1);
    for (const s of [-1, 1]) {
      const { min, max } = triBounds(head.filter((t) => t.p.every((q) => q[2] * s > 0.5)));
      expect(max[1]).toBeLessThan(1.65);
      expect(min[1]).toBeGreaterThan(1.3);
      expect(Math.abs(min[2] + max[2]) / 2).toBeCloseTo(0.9, 1);
    }
  });

  it("stands big rectangular buffers in a hollow under the lip, no apron between them", () => {
    const pads = front(mint, "bufferHead");
    expect(pads.max[1] - pads.min[1]).toBeCloseTo(0.38, 2);
    const one = triBounds(mint.tris.filter((t) => t.material === "bufferHead" && t.p.every((q) => q[2] > 0)));
    expect(one.max[2] - one.min[2]).toBeCloseTo(0.6, 2);
    // nothing painted between the corners under the lip
    const skin = mint.tris.filter((t) => t.material === "lightGrey" && t.p.every((q) => q[0] > 10.65 && Math.abs(q[2]) < 0.6));
    expect(triBounds(skin).min[1]).toBeGreaterThan(1.2);
  });

  it("wears a grey mask up into the roof in red, a white field in mint", () => {
    const mask = front(red, "maskGrey");
    expect(mask.min[1]).toBeCloseTo(1.8, 1);
    expect(mask.max[1]).toBeGreaterThan(3.6);
    const mats = new Set(mint.tris.map((t) => t.material));
    expect(mats.has("maskGrey")).toBe(false);
    expect(front(mint, "white").min[1]).toBeCloseTo(2.21, 1);
  });

  it("has the inner door on the left side only, the frosted lavatory window on the right", () => {
    const ids: string[] = [];
    const walk = (n: { id?: string; children?: unknown[] }): void => { if (n.children) n.children.forEach((c) => walk(c as typeof n)); else ids.push(n.id!); };
    walk(mint.m.sourceTree("x", "x").root as never);
    const has = (p: string) => ids.some((i) => i.startsWith(p));
    expect([has("body/left-side/doors/door-1/"), has("body/left-side/doors/door-2/")]).toEqual([true, true]);
    expect([has("body/right-side/doors/door-1/"), has("body/right-side/doors/door-2/")]).toEqual([true, false]);
    expect([has("body/right-side/lavatory-window/"), has("body/left-side/lavatory-window/")]).toEqual([true, false]);
  });

  it("pairs the motor car with its own partner: a driving trailer in mint, a second motor car in red", () => {
    expect(db628Cars("mint").map((c) => [c.number, c.powered, c.firstClass])).toEqual([["628 289-1", true, false], ["928 289-8", false, true]]);
    expect(db628Cars("red").map((c) => [c.number.slice(0, 7), c.powered, c.firstClass])).toEqual([["628 305", true, false], ["629 305", true, true]]);
    // an exhaust on each motor car, none on the trailer
    expect(db628({ unit: "train" }).emitters()).toHaveLength(1);
    expect(db628({ unit: "train", livery: "red" }).emitters()).toHaveLength(2);
    // the first-class line only on the partner
    expect(mint.tris.some((t) => t.material === "yellow")).toBe(false);
  });

  it("stays within the budget, without overlaps or holes in the body", () => {
    for (const livery of LIVERIES) {
      const b = livery === "mint" ? mint : red;
      expect(b.m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(b.glb)).toEqual([]);
      for (const d of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]] as V3[])
        expect(insideSeen(b.tris.map((t) => t.p as never), d, 0.08).filter((q) => q[1] > 1.1), `${livery} ${d.join()}`).toEqual([]);
      expect(db628Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
