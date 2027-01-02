// The SBB IC 2000's sides, ends and bogies (generator/sbbIc2000.ts and its modules): what names the type,
// measured from the photographs in assets/sbb-ic2000. See docs/models/switzerland-trains.md.
import { describe, expect, it } from "vitest";
import { sbbIc2000, sbbIc2000Lod } from "../generator/worldCoaches";
import { IC2000_NUMBERS } from "../generator/sbbIc2000";
import { IC_LENGTH, IC_LOWER, IC_UPPER, ic2000Side, icSkin, type Ic2000Unit } from "../generator/sbbIc2000Shell";
import { readTriangles } from "../generator/renderGlbThumb";
import { insideSeen } from "./collision";
import { findCoplanarOverlaps } from "../generator/coplanar";

const UNITS: readonly Ic2000Unit[] = ["a", "b"];
const GLB = new Map(UNITS.map((unit) => [unit, sbbIc2000({ unit }).toGlb("s")]));
const TRIS = new Map(UNITS.map((unit) => [unit, readTriangles(GLB.get(unit)!)]));

/** The first surface a ray along axis `k` toward the centre meets, coming from the side `e`, at the other two coordinates. */
function look(unit: Ic2000Unit, k: 0 | 2, e: number, a: number, y: number): { mat: string; at: number } {
  const o = k === 0 ? 2 : 0;
  let best = -Infinity, mat = "";
  for (const { p: [p, q, r], material } of TRIS.get(unit)!) {
    const D = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
    if (Math.abs(D) < 1e-12) continue;
    const u = ((a - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / D;
    const v = ((q[o] - p[o]) * (y - p[1]) - (a - p[o]) * (q[1] - p[1])) / D;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
    if (at > best) [best, mat] = [at, material];
  }
  return { mat, at: best };
}
/** The side s at the reader's u, metres to the right of the car's middle. */
const side = (unit: Ic2000Unit, s: number, u: number, y: number) => look(unit, 2, s, s * u, y);

describe("the IC 2000's sides", () => {
  it("has thirteen or fourteen upper windows and five lower ones, glazed on both sides", () => {
    expect(UNITS.map((unit) => ic2000Side(unit).upper.length)).toEqual([13, 14]);
    for (const unit of UNITS) for (const s of [1, -1]) {
      const l = ic2000Side(unit);
      expect(l.lower).toHaveLength(5);
      for (const [a, b] of l.upper) expect(side(unit, s, (a + b) / 2, 3.45).mat).toBe("glass");
      for (const [a, b] of l.lower) expect(side(unit, s, (a + b) / 2, 1.5).mat).toBe("glass");
    }
  });

  it("bends the upper windows into the roof, their corners round", () => {
    for (const s of [1, -1]) {
      const [a, b] = ic2000Side("b").upper[7]!;
      const c = (a + b) / 2;
      const [foot, head] = [side("b", s, c, IC_UPPER[0] + 0.09), side("b", s, c, IC_UPPER[1] - 0.09)];
      expect([foot.mat, head.mat]).toEqual(["glass", "glass"]);
      expect(foot.at - head.at).toBeGreaterThan(0.1);
      // at the very corner the side still shows
      for (const [u, y] of [[a + 0.015, IC_UPPER[1] - 0.015], [b - 0.015, IC_UPPER[0] + 0.015]] as const) expect(side("b", s, u, y).mat).toMatch(/icDark|icWhite/);
    }
    expect(icSkin(4.08).z).toBeCloseTo(1.12, 2);
  });

  it("keeps white up to 3.58 m between the windows, the dark line under it and the dark foot", () => {
    for (const unit of UNITS) for (const s of [1, -1]) {
      const [p, q] = [ic2000Side(unit).upper[5]!, ic2000Side(unit).upper[6]!];
      const u = (p[1] + q[0]) / 2;
      for (const [y, mat] of [[1.1, "icDark"], [2.2, "icWhite"], [2.56, "icLine"], [3.0, "icWhite"], [3.55, "icWhite"], [3.62, "icDark"], [4.2, "icDark"], [4.3, "icRoof"]] as const) expect(side(unit, s, u, y).mat, `${unit} ${s} ${y}`).toBe(mat);
    }
  });

  it("puts the emblem at the reader's left and the two grilles at the right of either side", () => {
    for (const unit of UNITS) for (const s of [1, -1]) {
      expect(side(unit, s, -12.1, 2.94).mat).toBe("icRed");
      expect(side(unit, s, 12.1, 2.94).mat).toBe("icWhite");
      const near = (u: number, y: number) => Array.from({ length: 20 }, (_, i) => side(unit, s, u, y + i * 0.01).mat);
      for (const y of [1.84, 1.43]) { expect(near(12.05, y)).toContain("icSlot"); expect(near(-11.3, y)).not.toContain("icSlot"); }
      // the service openings over the bogies: a dark pane and an upright louvre on the right, a louvre on the left
      const l = ic2000Side(unit);
      for (const d of l.displays) expect(side(unit, s, (d.u[0] + d.u[1]) / 2, (d.y[0] + d.y[1]) / 2).mat).toBe("icDusk");
      for (const d of l.louvres) expect(Array.from({ length: 24 }, (_, i) => side(unit, s, d.u[0] + 0.02 + i * 0.01, (d.y[0] + d.y[1]) / 2).mat)).toContain("icSlot");
      for (const k of [1, -1]) expect(Array.from({ length: 20 }, (_, i) => side(unit, s, k * 12.71 - 0.1 + i * 0.01, 3.5).mat)).toContain("icSlot");
    }
  });

  it("marks first class with a yellow line across the doors, second with red", () => {
    for (const s of [1, -1]) for (const k of [1, -1]) {
      expect(side("a", s, k * 6.4, 2.56).mat).toBe("icYellow");
      expect(side("b", s, k * 6.4, 2.56).mat).toBe("icRed");
      expect(side("b", s, k * 5.42, 3.0).mat).toBe("icBlue");
      expect(side("b", s, k * 6.4, 4.12).mat).toBe("icRed");
    }
  });

  it("carries a photographed car's number with a valid check digit", () => {
    for (const unit of UNITS) {
      const d = IC2000_NUMBERS[unit].replace(/\D/g, "");
      expect(d).toHaveLength(12);
      const sum = [...d.slice(0, 11)].map(Number).flatMap((n, i) => [...String(i % 2 === 0 ? n * 2 : n)].map(Number)).reduce((a, b) => a + b, 0);
      expect(Number(d[11])).toBe((10 - (sum % 10)) % 10);
    }
  });
});

describe("the IC 2000's ends", () => {
  it("stand the gangway with its door and small window at the upper deck, past the wall", () => {
    for (const e of [1, -1]) {
      expect(look("a", 0, e, 0, 3.85).mat).toBe("glass");
      expect(look("a", 0, e, 0.5, 2.8).mat).toBe("icEndDoor");
      for (const v of [0.95, -0.95]) expect(look("a", 0, e, v, 3.0).mat).toMatch(/icRoll/);
      for (const k of [1, -1]) {
        expect(look("a", 0, e, k * 1.18, 1.5).mat).toBe("icTail");
        expect(look("a", 0, e, k * 0.875, 0.95).at).toBeCloseTo(IC_LENGTH / 2, 3);
      }
    }
  });
});

describe("the IC 2000's bogies", () => {
  it("show plain wheel discs outside and a trough between them", () => {
    for (const s of [1, -1]) for (const e of [1, -1]) {
      for (const k of [1, -1]) expect(look("b", 2, s, e * 10 + k * 1.25, 0.25).mat).toBe("icWheel");
      expect(look("b", 2, s, e * 10, 0.3).mat).toBe("icTrough");
      // the sheet over the bogie hides the wheel's top
      expect(look("b", 2, s, e * 10, 0.9).mat).toMatch(/icDark|icSlot/);
    }
  });
});

describe("the IC 2000's meshes", () => {
  it.each(UNITS)("%s keeps its budgets and its length and lies flat on nothing", (unit) => {
    expect(sbbIc2000({ unit }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    const low = sbbIc2000Lod({ unit });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(GLB.get(unit)!)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("s"))).toEqual([]);
    const x = TRIS.get(unit)!.flatMap((t) => t.p.map((p) => p[0]!));
    expect(x.reduce((a, b) => Math.max(a, b)) - x.reduce((a, b) => Math.min(a, b))).toBeCloseTo(IC_LENGTH, 2);
    expect(IC_LOWER[1]).toBeLessThan(IC_UPPER[0]);
  });

  it("shows no inside from any eye-level view", () => {
    // a ray sighting along the side may pass under a decal's 3 mm: that is outside the skin, no hole
    for (const unit of UNITS) {
      const tris = TRIS.get(unit)!.map((t) => t.p);
      for (const dir of [[0.02, -0.05, 1], [0.02, -0.05, -1], [1, -0.05, 0.02], [-1, -0.05, 0.02], [0.7, -0.05, 0.7], [-0.7, -0.05, 0.7]] as const) expect(insideSeen(tris, [...dir], 0.05).filter((p) => p[1]! > 1.3 && Math.abs(p[2]!) < icSkin(p[1]!).z + 1e-3), dir.join(",")).toEqual([]);
    }
  });
});
