// The NS 2200 (nl2200.ts, ns2200Body.ts, ns2200Under.ts) against its photographs (assets/ns-2200).
import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate.ts";
import type { MeshBuilder } from "../generator/meshBuilder.ts";
import { collectTriangles, parseGlb, triBounds, type Tri } from "../generator/glbTriangles.ts";
import { CAB_LOWER, HOOD_LOWER, HOOD_UPPER } from "../generator/ns2200Body.ts";

const ID = "proc-vehicle-ns-2200";
const build = (livery: string): MeshBuilder => DESIGNS.get(ID)!.build({ livery });
const soup = (m: MeshBuilder): Tri[] => { const g = parseGlb(m.toGlb(ID)); return collectTriangles(g.json, g.bin); };
const LIVERIES = ["brown", "yellowGrey"] as const;
const model = { brown: build("brown"), yellowGrey: build("yellowGrey") };
const tris = { brown: soup(model.brown), yellowGrey: soup(model.yellowGrey) };
/** The bounds of one material's triangles whose corners all pass `on`. */
const bounds = (t: Tri[], mat: string, on: (p: readonly number[]) => boolean = () => true) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let n = 0;
  for (const { p: c, material } of t) {
    if (material !== mat || !c.every(on)) continue;
    n++;
    for (const p of c) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k]!, p[k]!); hi[k] = Math.max(hi[k]!, p[k]!); }
  }
  return { lo, hi, n };
};

describe("NS 2200", () => {
  it.each(LIVERIES)("%s stands exactly centred across, at its published length, in budget", (l) => {
    const { min, max } = triBounds(tris[l]);
    expect(Math.abs(max[2] + min[2])).toBeLessThan(1e-5);
    expect(max[0] - min[0]).toBeCloseTo(14.01, 2);
    expect(model[l].exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
  });

  it.each(LIVERIES)("%s has big headlamps in drums on the hood's front, set in from its edges, close over the beam", (l) => {
    const lens = bounds(tris[l], "lampHead", (p) => p[0]! > 6 && p[1]! < 2 && p[2]! > 0);
    const rim = bounds(tris[l], "lampRim", (p) => p[0]! > 6 && p[1]! < 2 && p[2]! > 0);
    expect(rim.hi[2]! - rim.lo[2]!).toBeGreaterThan(0.29);
    expect((rim.hi[2]! + rim.lo[2]!) / 2).toBeCloseTo(0.6, 1);
    expect(rim.lo[1]! - 1.42).toBeLessThan(0.1);
    // the rim stands off the front (6.34 there) and the lens lies back in it
    expect(rim.hi[0]! - 6.34).toBeGreaterThan(0.12);
    expect(rim.hi[0]! - lens.hi[0]!).toBeGreaterThan(0.04);
  });

  it("draws the cream wings as curves: level at the corners, ever steeper to a point in the middle", () => {
    for (const rows of [HOOD_LOWER, HOOD_UPPER, CAB_LOWER]) {
      const slope = rows.slice(1).map((r, i) => (r[2] - rows[i]![2]) / (r[0] - rows[i]![0])); // the lower edge, from the middle out
      expect(slope[slope.length - 1]!).toBeLessThan(0.12);
      expect(slope[0]!).toBeGreaterThan(1);
      for (let i = 1; i < slope.length; i++) expect(slope[i]!, `step ${i}`).toBeLessThan(slope[i - 1]! + 0.02);
    }
    expect(bounds(tris.brown, "cream", (p) => p[0]! > 6.2 && p[1]! < 2.3).lo[1]!).toBeCloseTo(1.405, 2);
    expect(bounds(tris.brown, "cream", (p) => p[0]! < -6.2 && p[1]! < 2.3).lo[1]!).toBeCloseTo(1.4, 2);
  });

  it("keeps the yellow of the hood's front a panel inside the dark hood", () => {
    const y = bounds(tris.yellowGrey, "nsYellow", (p) => p[0]! > 6.13 && p[1]! > 1.37);
    expect(y.hi[2]!).toBeLessThan(0.81);
    expect(y.hi[1]!).toBeLessThan(3.46);
    expect(bounds(tris.yellowGrey, "nsGrey", (p) => p[0]! > 5.9).hi[2]!).toBeGreaterThan(0.88);
  });

  it("stands on heavy bogies: a deep trough outside the wheels under four coils a side, round box covers", () => {
    const x = (p: readonly number[]) => Math.abs(p[0]! - 3.37) < 1.1 && p[2]! > 1.08;
    const trough = bounds(tris.brown, "bogie", x), coil = bounds(tris.brown, "coil", x);
    expect(trough.lo[1]!).toBeLessThan(0.15);
    expect(trough.hi[2]!).toBeGreaterThan(1.24);
    expect(coil.hi[0]! - coil.lo[0]!).toBeGreaterThan(1.4);
    expect(coil.hi[1]! - coil.lo[1]!).toBeGreaterThan(0.33);
    expect(bounds(tris.brown, "boxCover").hi[2]!).toBeGreaterThan(1.25);
  });

  it("has the driver's door and its steps on the right only", () => {
    const well = (s: number) => bounds(tris.brown, "well", (p) => p[0]! < -5.5 && p[2]! * s > 1.3).n;
    expect(well(1)).toBeGreaterThan(0);
    expect(well(-1)).toBe(0);
  });

  it.each(LIVERIES)("%s lights white and red lamps at both ends", (l) => {
    for (const e of [1, -1]) for (const mat of ["lampHead", "markerRed"]) expect(bounds(tris[l], mat, (p) => p[0]! * e > 6).n, `${mat} ${e}`).toBeGreaterThan(0);
  });
});
