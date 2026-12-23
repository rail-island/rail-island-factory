// What makes the SBB Re 460 recognisable (docs/models/recognisable-trains.md "sbb-re460"): regression checks of the tall
// emblem close behind the cab, the black band, the lettering and the number, and the raked one-piece windscreen.
import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { triBounds } from "../generator/glbTriangles";
import { sbbRe460, sbbRe460Lod } from "../generator/re460";
import { BAND, HW } from "../generator/re460Body";
import { readTriangles } from "../generator/renderGlbThumb";

const model = sbbRe460();
const glb = toGlb("proc-vehicle-sbb-re460", model);
const tris = readTriangles(glb);
type V = readonly number[];
/** The triangles of a material every corner of which passes. */
const of = (mats: readonly string[], keep: (p: V) => boolean) => tris.filter((t) => mats.includes(t.material!) && t.p.every(keep));

describe("the SBB Re 460", () => {
  it("carries the white emblem tall over the ribbed side, close behind the cab at the reader's right of each side", () => {
    for (const s of [1, -1]) {
      // the reader's right is +x on the +z side
      const b = triBounds(of(["white"], (p) => s * p[2]! > HW + 0.01 && s * p[0]! > 0));
      expect(b.max[1] - b.min[1]).toBeGreaterThan(1.6);
      const [near, far] = s > 0 ? [b.max[0], b.min[0]] : [-b.min[0], -b.max[0]];
      expect(near).toBeGreaterThan(4.9);
      expect(far).toBeGreaterThan(1.5);
    }
  });

  it("writes SBB CFF FFS low at the other end of each side, and the number between the lamps on each face", () => {
    for (const s of [1, -1]) {
      const b = triBounds(of(["white"], (p) => s * p[2]! > HW + 0.01 && s * p[0]! < 0));
      expect(b.max[0] - b.min[0]).toBeGreaterThan(2.2);
      expect(b.max[1]).toBeLessThan(1.8);
      const n = triBounds(of(["white"], (p) => s * p[0]! > 8.6 && Math.abs(p[2]!) < 0.6));
      expect(n.max[2] - n.min[2]).toBeGreaterThan(0.5);
      expect(Math.abs(n.max[2] + n.min[2])).toBeLessThan(0.1);
      expect(n.min[1]).toBeGreaterThan(1.45);
    }
  });

  it("joins the windscreen, the side windows and the door in one black band", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      // walk back from the windscreen's edge along the band's height: black or glass all the way, red behind the door
      const at = (x: number): string[] => tris.filter((t) => t.p.every((p) => s * p[2]! > 0.95 && p[1]! > BAND[0] - 0.02 && p[1]! < BAND[1] + 0.02) && Math.min(...t.p.map((p) => e * p[0]!)) <= x && Math.max(...t.p.map((p) => e * p[0]!)) >= x).map((t) => t.material!);
      for (let x = 6.5; x < 8.2; x += 0.1) {
        const m = at(x);
        expect(m.includes("band") || m.includes("glass"), `x ${x.toFixed(1)}`).toBe(true);
        expect(m.includes("red"), `x ${x.toFixed(1)}`).toBe(false);
      }
      expect(at(6.42)).not.toContain("band");
    }
  });

  it("has one windscreen without a pillar, wider at its foot, raked back", () => {
    for (const e of [1, -1]) {
      const pane = of(["glass"], (p) => e * p[0]! > 7.6 && Math.abs(p[2]!) < 1.2 && p[1]! > 2.3).flatMap((t) => t.p);
      const width = (y0: number, y1: number) => 2 * Math.max(...pane.filter((p) => p[1] > y0 && p[1] < y1).map((p) => Math.abs(p[2])));
      expect(width(2.3, 2.45)).toBeGreaterThan(width(3.2, 3.3) + 0.05);
      expect(pane.some((p) => Math.abs(p[2]) < 0.3)).toBe(true);
      const x = (y0: number, y1: number) => Math.max(...pane.filter((p) => p[1] > y0 && p[1] < y1).map((p) => e * p[0]));
      expect(x(2.3, 2.45) - x(3.2, 3.3)).toBeGreaterThan(0.45);
    }
  });

  it("raises the rear pantograph only, its knee toward the middle", () => {
    const high = tris.filter((t) => t.p.some((p) => p[1] > 5)).flatMap((t) => t.p);
    expect(Math.max(...high.map((p) => p[0]))).toBeLessThan(0);
    const knee = high.filter((p) => p[1] < 5.05).map((p) => p[0]), head = high.filter((p) => p[1] > 5.8).map((p) => p[0]);
    expect(Math.max(...knee)).toBeGreaterThan(Math.max(...head));
  });

  it("keeps the budget, the gauge and the published length without overlapping faces", () => {
    expect(model.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(sbbRe460Lod().triangleCount()).toBeLessThanOrEqual(100);
    const b = triBounds(tris);
    expect(b.max[0] - b.min[0]).toBeCloseTo(18.5, 2);
    expect(b.max[2] - b.min[2]).toBeLessThanOrEqual(3.105);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});
