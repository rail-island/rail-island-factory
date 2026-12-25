// The first CRH2E's face and cars (generator/cnCrh2eNose.ts, cnCrh2eCar.ts; docs/models/china-units-3.md "The CRH2E's
// body"). Regression: its nose was a smooth cone without the canopy's bubble and the hollow flanks, the CRH mark and
// the Chinese lettering were missing, and its bogies stood open under a high body edge.
import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { triBounds } from "../generator/glbTriangles";

const ID = "proc-vehicle-cr-crh2e";
type V = readonly [number, number, number];
const span = (ps: readonly V[], k: 0 | 1 | 2) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))] as const;

describe("the CRH2E's seat car", () => {
  const all = readTriangles(designGlb(ID, { unit: "endCar" })), tip = triBounds(all).max[0];
  /** The [d, y, z] points of a material on one side between two places behind the tip. */
  const points = (mat: string, side = 1, from = -1, to = 26): V[] => all.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): V => [tip - p[0]!, p[1]!, p[2]! * side])).filter((p) => p[0] >= from && p[0] <= to && p[2] > -1e-6);

  it("has the canopy's bubble narrower than the body over a hollow flank, and the wide cover", () => {
    // the shell's half width 4 m behind the tip by height: the glass's side stands well inside the shoulder below it
    const glass = span(points("screenGlass", 1, 3.6, 4.4), 2)[1], waist = span(points("white", 1, 3.9, 4.1).filter((p) => p[1] < 1.6), 2)[1];
    expect(glass).toBeLessThan(1.2);
    expect(waist - glass).toBeGreaterThan(0.35);
    expect(span(points("joint", 1, 0.4, 0.6), 2)[1]).toBeGreaterThan(0.85);
  });

  it("carries an eye on each flank and a crew door in place of the cab's side window", () => {
    for (const s of [1, -1]) {
      const eye = points("eyeLens", s);
      expect(span(eye, 0)[0]).toBeGreaterThan(0.9);
      expect(span(eye, 0)[1]).toBeLessThan(2.1);
      expect(span(eye, 1)[1] - span(eye, 1)[0]).toBeGreaterThan(0.15);
      const pane = points("cabGlass", s);
      expect(span(pane, 0)[0]).toBeGreaterThan(7.2);
      expect(span(pane, 0)[1]).toBeLessThan(7.65);
      expect(span(pane, 1)[0]).toBeGreaterThan(2.3);
      expect(points("rail", s, 7, 7.9).length).toBeGreaterThan(50);
    }
  });

  it("carries the CRH mark, the number and the lettering on both sides and the bonnet", () => {
    for (const s of [1, -1]) {
      const crh = points("lettering", s, 5.7, 7.1).filter((p) => p[1] > 2.1), swirl = points("stripe", s, 4.8, 5.9).filter((p) => p[1] > 2.05);
      expect(crh.length).toBeGreaterThan(60);
      expect(swirl.length).toBeGreaterThan(100);
      expect(span(swirl, 0)[1]).toBeLessThan(span(crh, 0)[0]);
      expect(points("lettering", s, 5.5, 6.7).filter((p) => p[1] < 1.6).length).toBeGreaterThan(60);
      expect(points("lettering", s, 1.5, 2.6).length).toBeGreaterThan(60);
      // the emblem leads toward the nose on both sides
      const side = points("lettering", s, 15, 19).filter((p) => p[1] > 2.8);
      expect(span(side, 0)[0]).toBeLessThan(15.5);
      expect(span(side, 0)[1]).toBeLessThan(18.4);
    }
  });

  it("covers its bogies with skirts down to 0.32 m", () => {
    /** The lowest place of the white body on a side at d behind the tip. */
    const foot = (d: number, s: number): number => {
      let low = Infinity;
      for (const t of all) if (t.material === "white") for (let k = 0; k < 3; k++) {
        const [p, q] = [t.p[k]!, t.p[(k + 1) % 3]!], [a, b] = [tip - p[0]!, tip - q[0]!];
        if ((a - d) * (b - d) > 0 || a === b) continue;
        const f = (d - a) / (b - a);
        if ((p[2]! + (q[2]! - p[2]!) * f) * s > 1.3) low = Math.min(low, p[1]! + (q[1]! - p[1]!) * f);
      }
      return low;
    };
    for (const s of [1, -1]) {
      for (const d of [7, 8.5, 12, 16, 19, 25]) expect(foot(d, s)).toBeLessThan(0.33);
      // over the bogies the opening's upper edge
      for (const d of [4.5, 21.95]) expect(foot(d, s)).toBeLessThan(0.75);
    }
  });

  it("has no louvre in the skirt ahead of 8.3 m, as the CRH2A does", () => {
    for (const s of [1, -1]) expect(points("louvre", s, 5, 8.25)).toEqual([]);
  });

  it("carries the long equipment cover on its roof", () => {
    const cover = points("cover");
    expect(Math.abs(span(cover, 0)[0] - 6.28)).toBeLessThan(0.1);
    expect(Math.abs(span(cover, 0)[1] - 22.2)).toBeLessThan(0.1);
    expect(span(cover, 1)[1]).toBeGreaterThan(3.84);
  });
});

describe("the CRH2E's sleeper and train", () => {
  it("shows ten compartment windows and a short one on each side", () => {
    const panes = readTriangles(designGlb(ID, { unit: "middleCar" })).filter((t) => t.material === "glass");
    for (const s of [1, -1]) {
      const row = panes.filter((t) => t.p.every((p) => p[2]! * s > 1.4 && p[1]! < 2.72)).map((t) => [Math.min(...t.p.map((p) => p[0]!)), Math.max(...t.p.map((p) => p[0]!))] as const).sort((a, b) => a[0] - b[0]);
      let n = 0, end = -Infinity;
      for (const [a, b] of row) { if (a > end + 0.1) n++; end = Math.max(end, b); }
      expect(n).toBe(11);
    }
  });

  it("raises the leading one of its two pantographs, on the fourth car", () => {
    const t = readTriangles(designGlb(ID, { unit: "train", cars: "8" })), front = triBounds(t).max[0];
    const ds = (y: number) => t.filter((q) => q.material === "pantograph" && q.p.some((p) => p[1]! > y)).map((q) => front - q.p[0]![0]!);
    expect(Math.min(...ds(4.6))).toBeGreaterThan(75.7);
    expect(Math.max(...ds(4.6))).toBeLessThan(82);
    expect(Math.max(...ds(3.9))).toBeGreaterThan(110);
  });

  it("has no overlapping faces", () => {
    for (const p of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "5" }] as Array<Record<string, string>>) expect(findCoplanarOverlaps(designGlb(ID, p))).toEqual([]);
  });
});
