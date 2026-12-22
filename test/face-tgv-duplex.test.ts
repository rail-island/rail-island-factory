// What makes the TGV Duplex recognisable (docs/models/recognisable-trains.md "tgv-duplex").

import { describe, expect, it } from "vitest";
import { DUPLEX_LENGTH, tgvDuplex, tgvDuplexLod } from "../generator/tgvDuplex";
import { NOSE_PROFILE } from "../generator/tgvDuplexFace";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { triBounds } from "../generator/glbTriangles";
import { insideSeen } from "./collision";

const built = (p: Record<string, string> = {}) => {
  const m = tgvDuplex(p);
  const glb = toGlb("proc-vehicle-tgv-duplex", m);
  return { m, glb, tris: readTriangles(glb) };
};
const TIP = DUPLEX_LENGTH.powerCar / 2;
type Tris = ReturnType<typeof readTriangles>;
const of = (tris: Tris, mat: string, keep: (p: number[]) => boolean = () => true) => tris.filter((t) => t.material === mat && t.p.every(keep));

describe("the TGV Duplex's nose", () => {
  const { m, glb, tris } = built();
  const nose = tris.filter((t) => t.p.every((q) => q[0] > TIP - 6.3));

  it("rises from a round beak in one long convex line of about 38 degrees", () => {
    const at = (y: number) => {
      const i = NOSE_PROFILE.findIndex(([v]) => v >= y);
      const [[y0, d0], [y1, d1]] = [NOSE_PROFILE[i - 1]!, NOSE_PROFILE[i]!];
      return d0 + ((d1 - d0) * (y - y0)) / (y1 - y0);
    };
    const slope = (Math.atan2(3.2 - 1.9, at(3.2) - at(1.9)) * 180) / Math.PI;
    expect(slope).toBeGreaterThan(32);
    expect(slope).toBeLessThan(42);
    // no step at the windscreen's foot: each stretch lies further back than the last
    for (let i = 4; i < NOSE_PROFILE.length; i++) expect(NOSE_PROFILE[i]![1]).toBeGreaterThan(NOSE_PROFILE[i - 1]![1]);
  });

  it("stands the coupler hatch up as a tall blunt bulge over a short plough, broad in plan", () => {
    const skinAt = (y0: number, y1: number, z0: number, z1: number) =>
      Math.max(...nose.filter((t) => ["blue", "white", "silver"].includes(t.material)).flatMap((t) => t.p).filter((q) => q[1] >= y0 && q[1] <= y1 && Math.abs(q[2]) >= z0 && Math.abs(q[2]) <= z1).map((q) => q[0]));
    expect(NOSE_PROFILE[0]![0]).toBeLessThanOrEqual(0.6);
    // half a metre of it is upright within 6 cm, and its top still stands within 30 cm of the tip
    for (const [y, d] of NOSE_PROFILE) if (y >= 0.75 && y <= 1.25) expect(d).toBeLessThan(0.06);
    expect(TIP - skinAt(1.4, 1.5, 0, 0.3)).toBeLessThan(0.3);
    // tucked in under the chin
    expect(TIP - skinAt(0.5, 0.6, 0, 0.3)).toBeGreaterThan(0.2);
    // 0.7 m out from the centre it is still less than 0.4 m back
    expect(TIP - skinAt(0.8, 1.2, 0.65, 0.8)).toBeLessThan(0.4);
    // the plough shows no more than 0.4 m below it, behind it
    const plough = triBounds(of(nose, "skirt", (q) => q[1]! < 0.55 && q[0]! > TIP - 2));
    expect(plough.min[1]).toBeGreaterThan(0.2);
    expect(plough.max[0]).toBeLessThan(TIP - 0.2);
  });

  it("sets the lamps flush in slanting glasses either side of the grille, well under the windscreen", () => {
    const glass = triBounds(of(nose, "lampGlass"));
    const grille = triBounds(of(nose, "grille"));
    const screen = triBounds(of(nose, "screenDark", (q) => q[1]! < 3.3));
    expect(glass.max[2]).toBeCloseTo(0.94, 1);
    expect(glass.min[2]).toBeCloseTo(-glass.max[2], 3);
    expect(grille.max[2]).toBeLessThan(0.36);
    expect(screen.min[1] - glass.max[1]).toBeGreaterThan(0.35);
    // the lenses stand no more than 2 cm off the glass, on both sides
    for (const s of [-1, 1]) {
      const lens = triBounds(of(nose, "lampWhite", (q) => q[1]! < 2 && q[2]! * s > 0));
      expect(lens.min[1]).toBeGreaterThan(glass.min[1]);
      expect(lens.max[1]).toBeLessThan(glass.max[1]);
    }
  });

  it("frames a flat windscreen in a dark trapezoid, with a pointed side window behind it", () => {
    const pane = triBounds(of(nose, "cabGlass", (q) => Math.abs(q[2]!) < 0.8));
    const recess = triBounds(of(nose, "screenDark", (q) => q[1]! < 3.3));
    expect(recess.max[2] - recess.min[2]).toBeGreaterThan(pane.max[2] - pane.min[2] + 0.4);
    for (const s of [-1, 1]) {
      const side = triBounds(of(nose, "cabGlass", (q) => q[2]! * s > 0.9));
      expect(side.max[0]).toBeLessThan(pane.min[0]);
      expect(side.max[0] - side.min[0]).toBeCloseTo(0.72, 1);
    }
  });

  it("sweeps the blue from the beak up to the cab door", () => {
    const top = (x: number) => Math.max(...nose.filter((t) => t.material === "blue").flatMap((t) => t.p).filter((q) => Math.abs(q[0] - x) < 0.35).map((q) => q[1]));
    expect(top(TIP - 0.3)).toBeLessThan(1.3);
    expect(top(TIP - 5.5)).toBeGreaterThan(2.6);
  });

  it("draws the dark canopy on inOui and Ouigo only, the carmine edge on inOui, the disc on Ouigo", () => {
    const mats = (livery: string) => new Set(built({ livery }).tris.map((t) => t.material));
    const [inoui, ouigo, blue] = [mats("inoui"), mats("ouigo"), mats("carmillon")];
    expect([inoui.has("canopy"), ouigo.has("canopy"), blue.has("canopy")]).toEqual([true, true, false]);
    expect([inoui.has("carmine"), ouigo.has("magenta"), blue.has("blue")]).toEqual([true, true, true]);
  });

  it("stays within the budget, without overlaps or a hole in its skin", () => {
    for (const livery of ["carmillon", "original", "inoui", "ouigo"]) expect(tgvDuplex({ livery }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(m.exteriorTriangleCount()).toBeGreaterThan(9000);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p) as never, dir, 0.05).filter((q) => q[1] > 1.1 && q[1] < 4.0)).toEqual([]);
    expect(tgvDuplexLod({}).triangleCount()).toBeLessThanOrEqual(100);
  });
});

describe("the TGV Duplex's trailers", () => {
  it("stand the door in a leaning field, red in first class and green in second", () => {
    for (const [unit, mat, other] of [["endTrailer", "rose", "mint"], ["trailer", "mint", "rose"]] as const) {
      const { tris } = built({ unit });
      const field = triBounds(of(tris, mat));
      expect(field.max[0] - field.min[0]).toBeGreaterThan(2.4);
      expect(of(tris, other)).toEqual([]);
    }
  });

  it("runs the end trailer's roof down to the power car's", () => {
    const { tris } = built({ unit: "endTrailer" });
    const x = DUPLEX_LENGTH.endTrailer / 2;
    const top = (a: number, b: number) => Math.max(...tris.flatMap((t) => t.p).filter((q) => q[0] > a && q[0] < b).map((q) => q[1]));
    expect(top(x - 0.5, x)).toBeLessThan(4.15);
    expect(top(-x, x - 2)).toBeGreaterThan(4.3);
  });
});
