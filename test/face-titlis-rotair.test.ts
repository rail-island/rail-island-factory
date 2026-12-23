// The Titlis Rotair's first cabins (generator/titlisRotair.ts, docs/models/world-cabins.md):
// the features that name them in their photographs.

import { describe, expect, it } from "vitest";
import { cabinRopes } from "../generator/cabinKit";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { GUARD, LETTERS, MAST, MAST_X, WHEELS } from "../generator/titlisRotair";
import { rotairSpec, titlisRotair, titlisRotairLod } from "../generator/worldCabins";

const read = (glb: Uint8Array): Tri[] => { const { json, bin } = parseGlb(glb); return collectTriangles(json, bin); };
const glb = titlisRotair().toGlb("t");
const full = read(glb);
const low = read(titlisRotairLod().toGlb("t"));
const points = (ts: readonly Tri[]): number[][] => ts.flatMap((t) => t.p.map((p) => [...p]));
const inside = (t: Tri, ok: (p: readonly number[]) => boolean): boolean => t.p.every((p) => ok(p));

describe("the Titlis Rotair", () => {
  it("is round, 4.3 m across, as wide along the rope as across it", () => {
    const skin = points(full.filter((t) => t.material === "glass" || t.material === "white" || t.material === "blue")).filter((p) => p[1]! > 1.18 && p[1]! < 1.2 && Math.hypot(p[0]!, p[2]!) > 1.9);
    expect(skin.length).toBeGreaterThan(50);
    for (const p of skin) expect(Math.abs(Math.hypot(p[0]!, p[2]!) - 2.15)).toBeLessThan(0.03);
  });

  it("hangs by a parallel mast beside the ropes, bent to the roof's middle, with a ladder on it", () => {
    // straight and as wide at the bend as at the head, clear of the ropes on the platform side
    const [head, bend, foot] = [MAST[0]!, MAST[1]!, MAST[MAST.length - 1]!];
    expect(head[2] - head[1]).toBeCloseTo(bend[2] - bend[1], 1);
    expect(bend[1]).toBeGreaterThan(0.65);
    expect(foot[1]).toBeLessThan(0.1);
    const box = points(full.filter((t) => t.material === "mast" && inside(t, (p) => p[1] > 4.7 && p[1] < 7.7 && p[2] > 0.69 && p[2] < 1.3)));
    for (const x of [-MAST_X, MAST_X]) expect(box.some((p) => Math.abs(p[0]! - x) < 1e-3)).toBe(true);
    const rungs = full.filter((t) => t.material === "trim" && inside(t, (p) => p[1] > 3.7 && p[0] < -MAST_X - 0.1 && p[2] > 0.88 && p[2] < 1.22));
    expect(new Set(rungs.map((t) => Math.round((t.p[0][1] - 3.82) / 0.24))).size).toBe(16);
  });

  it("carries two groups of wheels apart on both track ropes, four wheels a rope each", () => {
    expect(WHEELS[2] - WHEELS[1]).toBeGreaterThan(1.4 * (WHEELS[1] - WHEELS[0]));
    for (const r of cabinRopes(rotairSpec()).filter((r) => r.kind === "track")) for (const k of [-1, 1]) for (const x of WHEELS) {
      const tread = full.filter((t) => t.material === "dark" && inside(t, (p) => Math.abs(p[2] - r.z) < 0.06 && Math.abs(Math.hypot(p[0] - k * x, p[1] - 7.39)) < 0.18));
      expect(tread.length, `wheel at ${k * x}, ${r.z}`).toBeGreaterThan(20);
    }
  });

  it("joins every guard loop to the roof's edge and to the belly", () => {
    const guard = points(full.filter((t) => t.material === "guard"));
    for (const end of [GUARD[0]!, GUARD[GUARD.length - 1]!]) for (const k of [-1, 1]) for (const s of [-1, 1]) {
      // drawn there, and inside the skin's outline
      expect(guard.some((p) => Math.hypot(p[0]! - k * end[0], p[1]! - end[1], p[2]! - s * end[2]) < 0.06)).toBe(true);
      expect(Math.hypot(end[0], end[2])).toBeLessThan(2.03);
    }
    expect(Math.max(...GUARD.map((p) => p[2]))).toBeGreaterThan(2.15);
  });

  it("reads TITLIS in red from left to right on both ends, near and far", () => {
    expect(LETTERS.map((l) => l[0]).join("")).toBe("TITLIS");
    for (const e of [-1, 1]) {
      const red = points(full.filter((t) => t.material === "red" && inside(t, (p) => p[0] * e > 0)));
      // the reader's right is +z at the -x end; the word climbs to the right
      const right = red.filter((p) => -e * p[2]! > 0.75), left = red.filter((p) => -e * p[2]! < -0.75);
      expect(Math.min(...right.map((p) => p[1]!)) - Math.min(...left.map((p) => p[1]!))).toBeGreaterThan(0.2);
      expect(low.some((t) => t.material === "red" && t.p[0][0] * e > 0)).toBe(true);
    }
  });

  it("has no two faces fighting in one plane", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});
